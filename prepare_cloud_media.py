"""
Prepare and upload all 1,025 catalog media files (9.68 GB) to a free 24/7 public cloud host
(Hugging Face Dataset, Internet Archive, or Cloudflare R2) so APK users can stream & download
even when your PC is completely turned off.

Usage examples:
  1. Export structured flat folder to upload anywhere (Cloudflare R2 / Archive.org / Hugging Face):
       python prepare_cloud_media.py --export-dir ./cloud_media_export

  2. Upload directly to a free public Hugging Face Dataset (pip install huggingface_hub):
       python prepare_cloud_media.py --hf-repo YOUR_USERNAME/sehletmo-media --token hf_xxx

  3. Update media_config.json with any already-uploaded public base URL:
       python prepare_cloud_media.py --set-cdn-url https://huggingface.co/datasets/YOUR_USERNAME/sehletmo-media/resolve/main
"""

import argparse
import json
import os
import re
import shutil
import zipfile
import local_stream_proxy as lsp


def build_manifest():
    catalog_txt = open("src/data/initialCatalog.js", encoding="utf-8").read()
    msg_ids = sorted(set(re.findall(r"msg_id=(\d+)", catalog_txt)), key=lambda x: int(x))
    manifest = {}
    sources = {}

    for mid in msg_ids:
        if mid in lsp.apk_audio_entries:
            apk_p, entry, _ = lsp.apk_audio_entries[mid]
            rel = f"tafsir/{mid}.amr"
            manifest[mid] = rel
            sources[mid] = ("zip", apk_p, entry, rel)
        elif mid in lsp.msg_to_file:
            fname = lsp.msg_to_file[mid]
            fp = os.path.join(lsp.FILES_DIR, fname)
            if not os.path.exists(fp):
                continue
            ext = os.path.splitext(fname)[1].lower()
            if not ext:
                mime = lsp.msg_to_mime.get(mid, "")
                ext = ".pdf" if "pdf" in mime else ".mp3"
            folder = "pdfs" if ext == ".pdf" else "audio"
            rel = f"{folder}/{mid}{ext}"
            manifest[mid] = rel
            sources[mid] = ("file", fp, rel)

    return manifest, sources


def write_manifest_json(manifest, out_path="src/data/mediaFilesMap.json"):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"Wrote {len(manifest)} entries to {out_path}")


def export_media(sources, export_dir):
    os.makedirs(export_dir, exist_ok=True)
    copied = 0
    skipped = 0
    for mid, src in sources.items():
        if src[0] == "zip":
            _, apk_p, entry, rel = src
            dest = os.path.join(export_dir, rel)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            if os.path.exists(dest) and os.path.getsize(dest) > 0:
                skipped += 1
                continue
            with zipfile.ZipFile(apk_p, "r") as zf:
                with zf.open(entry) as zin, open(dest, "wb") as zout:
                    shutil.copyfileobj(zin, zout)
            copied += 1
        else:
            _, fp, rel = src
            dest = os.path.join(export_dir, rel)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            if os.path.exists(dest) and os.path.getsize(dest) == os.path.getsize(fp):
                skipped += 1
                continue
            shutil.copy2(fp, dest)
            copied += 1
    print(f"Export complete in {export_dir}: {copied} copied, {skipped} already up-to-date.")


def update_media_config(cdn_url="", proxy_url=""):
    cfg_path = "media_config.json"
    data = {}
    if os.path.exists(cfg_path):
        with open(cfg_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    if cdn_url:
        data["cdnBaseUrl"] = cdn_url.rstrip("/")
    if proxy_url:
        data["proxyBaseUrl"] = proxy_url.rstrip("/")
    with open(cfg_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"Updated {cfg_path}: {data}")


def upload_to_huggingface(export_dir, hf_repo, token):
    # Use api.upload_file() — this routes through XET storage automatically (hf_xet 1.8.0)
    # create_commit() + CommitOperationAdd bypasses XET and is rejected by HF for binary files.
    try:
        from huggingface_hub import HfApi
    except ImportError:
        print("Install huggingface_hub first in .venv: .venv\\Scripts\\pip.exe install huggingface_hub")
        raise SystemExit(1)

    if not token:
        print("Missing Hugging Face write token. Pass --token hf_xxx or set HF_TOKEN env var.")
        raise SystemExit(1)

    api = HfApi(token=token)
    if not hf_repo:
        who = api.whoami()
        username = who.get("name") or who.get("orgs", [{}])[0].get("name")
        if not username:
            raise RuntimeError("Could not determine Hugging Face username from token.")
        hf_repo = f"{username}/sehletmo-media"
    elif "/" not in hf_repo:
        who = api.whoami()
        username = who.get("name")
        hf_repo = f"{username}/{hf_repo}"

    api.create_repo(repo_id=hf_repo, repo_type="dataset", private=False, exist_ok=True)
    cdn_url = f"https://huggingface.co/datasets/{hf_repo}/resolve/main"
    update_media_config(cdn_url=cdn_url)

    try:
        existing_files = set(api.list_repo_files(repo_id=hf_repo, repo_type="dataset"))
    except Exception:
        existing_files = set()

    # Upload pdfs/ first, then tafsir/, then audio/ (smallest → largest for rapid early progress)
    ordered_dirs = ["pdfs", "tafsir", "audio"]
    pending = []
    for sub in ordered_dirs:
        sub_path = os.path.join(export_dir, sub)
        if not os.path.isdir(sub_path):
            continue
        sub_entries = []
        for fname in os.listdir(sub_path):
            fpath = os.path.join(sub_path, fname)
            if not os.path.isfile(fpath):
                continue
            repo_rel = f"{sub}/{fname}"
            if repo_rel not in existing_files:
                sub_entries.append((fpath, repo_rel, os.path.getsize(fpath)))
        sub_entries.sort(key=lambda item: (item[2], item[1]))
        pending.extend(sub_entries)

    total = len(pending)
    print(f"Target dataset: {hf_repo} | already remote: {len(existing_files)} | remaining: {total}")
    if not total:
        print(f"All files already uploaded! Public CDN URL: {cdn_url}")
        return

    done = 0
    errors = []
    for fp, rel, sz in pending:
        for attempt in range(1, 4):
            try:
                api.upload_file(
                    path_or_fileobj=fp,
                    path_in_repo=rel,
                    repo_id=hf_repo,
                    repo_type="dataset",
                    token=token,
                )
                done += 1
                pct = done * 100 // total
                mb = sz / 1024 / 1024
                print(f"[{done}/{total} {pct}%] OK  {rel}  ({mb:.1f} MB)", flush=True)
                break
            except Exception as exc:
                if attempt >= 3:
                    print(f"[{done}/{total}] FAILED {rel}: {exc}", flush=True)
                    errors.append((rel, str(exc)))
                    break
                print(f"[{done}/{total}] retry {attempt} for {rel}: {exc}", flush=True)
                import time; time.sleep(5 * attempt)

    if errors:
        print(f"\n{len(errors)} file(s) failed to upload:")
        for rel, err in errors:
            print(f"  FAIL: {rel}: {err}")
        raise SystemExit(1)

    print(f"\nSUCCESS! All {total} remaining files uploaded. Public 24/7 CDN URL: {cdn_url}")


def main():
    parser = argparse.ArgumentParser(description="Prepare and publish SeHletmo cloud media")
    parser.add_argument("--manifest-only", action="store_true", help="Write src/data/mediaFilesMap.json only")
    parser.add_argument("--export-dir", default="./cloud_media_export", help="Destination export directory")
    parser.add_argument("--hf-repo", default="", help="Hugging Face dataset repo ID (defaults to <username>/sehletmo-media)")
    parser.add_argument("--token", default="", help="Hugging Face write access token")
    parser.add_argument("--upload-hf", action="store_true", help="Upload exported files to Hugging Face Dataset")
    parser.add_argument("--set-cdn-url", default="", help="Write public cdnBaseUrl into media_config.json")
    args = parser.parse_args()

    manifest, sources = build_manifest()
    write_manifest_json(manifest)

    if args.set_cdn_url:
        update_media_config(cdn_url=args.set_cdn_url)

    if args.manifest_only or (args.set_cdn_url and not args.hf_repo and not args.upload_hf):
        return

    token = args.token or os.environ.get("HF_TOKEN", "")
    if args.hf_repo or args.upload_hf:
        export_media(sources, args.export_dir)
        upload_to_huggingface(args.export_dir, args.hf_repo, token)
    elif "--export-dir" in os.sys.argv:
        export_media(sources, args.export_dir)


if __name__ == "__main__":
    main()

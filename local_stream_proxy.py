import os
import json
import re
import mimetypes
import zipfile
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import urllib.parse

PORT = 8000
FILES_DIR = r"C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\files"
RESULT_JSON = r"C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\result.json"
TEFSIR_APK1_PATH = os.path.join(FILES_DIR, "tefsir01abdulhamid (1).apk")

AUDIO_EXTS = ('.mp3', '.m4a', '.ogg', '.opus', '.amr', '.wav', '.aac', '.3gpp')

SURAH_MUSHAF_PDF_MAP = {
    '91001': 'ተፍሲር_01_ሱረቱል_ፋቲሓ_ሙስሐፍ.pdf',
    '91002': 'ተፍሲር_02_ሱረቱል_በቀራህ_ሙስሐፍ.pdf',
    '91003': 'ተፍሲር_03_ሱረቱ_አሊ_ዒምራን_ሙስሐፍ.pdf',
    '91004': 'ተፍሲር_04_ሱረቱ_አን_ኒሳእ_ሙስሐፍ.pdf',
    '91005': 'ተፍሲር_05_ሱረቱል_ማኢዳህ_ሙስሐፍ.pdf',
    '91006': 'ተፍሲር_06_ሱረቱል_አንዓም_ሙስሐፍ.pdf',
}

def is_audio_message(m):
    media_type = (m.get('media_type') or '').lower()
    mime = (m.get('mime_type') or '').lower()
    f_path = (m.get('file') or '').lower()
    return (
        media_type == 'audio_file'
        or media_type == 'voice_message'
        or 'audio' in mime
        or f_path.endswith(AUDIO_EXTS)
    )

def guess_audio_mime(filename, fallback_mime='audio/mpeg', sniff_path=None):
    low = filename.lower()
    if low.endswith('.m4a') or low.endswith('.aac'):
        return 'audio/mp4'
    if low.endswith('.ogg'):
        return 'audio/ogg'
    if low.endswith('.opus'):
        return 'audio/opus'
    if low.endswith('.amr'):
        return 'audio/amr'
    if low.endswith('.3gpp'):
        return 'audio/3gpp'
    if low.endswith('.wav'):
        return 'audio/wav'
    if low.endswith('.mp3'):
        return 'audio/mpeg'
    if sniff_path and os.path.exists(sniff_path):
        try:
            with open(sniff_path, 'rb') as fp:
                hdr = fp.read(16)
            if hdr.startswith(b'%PDF'):
                return 'application/pdf'
            if hdr.startswith(b'ID3') or hdr[:2] in (b'\xff\xfb', b'\xff\xf3', b'\xff\xf2'):
                return 'audio/mpeg'
            if hdr.startswith(b'OggS'):
                return 'audio/ogg'
            if hdr.startswith(b'#!AMR'):
                return 'audio/amr'
            if b'ftyp' in hdr:
                return 'audio/mp4'
            if hdr.startswith(b'RIFF'):
                return 'audio/wav'
        except Exception:
            pass
    return fallback_mime or 'audio/mpeg'

# Build mapping of msg_id -> { filename, mime }, virtual APK Tafsir entries, and Mushaf PDFs
msg_to_file = {}
msg_to_mime = {}
apk_audio_entries = {}
all_messages = []

if os.path.exists(TEFSIR_APK1_PATH):
    try:
        with zipfile.ZipFile(TEFSIR_APK1_PATH, 'r') as zf:
            names_set = set(zf.namelist())
        for idx in range(1, 99):
            entry = f"res/raw/a{idx:03d}.mp3"
            if entry in names_set:
                apk_audio_entries[str(90000 + idx)] = (TEFSIR_APK1_PATH, entry, 'audio/amr')
        print(f"Indexed {len(apk_audio_entries)} Tafsir Part 1 audio tracks from tefsir01 APK.")
    except Exception as e:
        print(f"Warning indexing Tafsir Part 1 APK: {e}")

for pdf_mid, pdf_fname in SURAH_MUSHAF_PDF_MAP.items():
    if os.path.exists(os.path.join(FILES_DIR, pdf_fname)):
        msg_to_file[pdf_mid] = pdf_fname
        msg_to_mime[pdf_mid] = 'application/pdf'

if os.path.exists(RESULT_JSON):
    try:
        with open(RESULT_JSON, 'r', encoding='utf-8', errors='ignore') as f:
            content = f.read().rstrip()
        if not content.endswith('}'):
            content += '\n}'
        if not content.endswith(']\n}') and not content.endswith(']}'):
            content += '\n ]\n}'
        data = json.loads(content)
        all_messages = data.get('messages', [])
        for m in all_messages:
            f_path = m.get('file', '')
            if not f_path:
                continue
            mid = str(m.get('id'))
            fname = os.path.basename(f_path)
            if is_audio_message(m):
                msg_to_file[mid] = fname
                msg_to_mime[mid] = guess_audio_mime(fname, m.get('mime_type'))
            elif fname.lower().endswith('.pdf'):
                msg_to_file[mid] = fname
                msg_to_mime[mid] = 'application/pdf'
        print(f"Loaded {len(msg_to_file)} media/PDF mappings out of {len(all_messages)} messages.")
    except Exception as e:
        print(f"Warning loading result.json: {e}")


class AudioStreamHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        try:
            super().log_message(format, *args)
        except Exception:
            pass

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Range, Content-Type, Accept, Origin, User-Agent')
        self.send_header('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_HEAD(self):
        self._handle_request(send_body=False)

    def do_GET(self):
        self._handle_request(send_body=True)

    def _handle_request(self, send_body=True):
        parsed = urllib.parse.urlparse(self.path)
        params = urllib.parse.parse_qs(parsed.query)
        path = parsed.path

        if path == '/' or path == '/health':
            resp = json.dumps({
                "status": "online",
                "service": "Local Telegram Audio Stream Proxy & Sync Engine",
                "mapped_lessons": len(msg_to_file),
                "total_messages": len(all_messages),
                "port": PORT
            }).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(resp)))
            self.end_headers()
            if send_body:
                self.wfile.write(resp)
            return

        # Live channel sync endpoint
        if path == '/api/sync' or path == '/sync':
            last_id_str = params.get('last_id', [None])[0] or params.get('since', [None])[0]
            last_id = int(last_id_str) if last_id_str and last_id_str.isdigit() else 0

            new_audios = []
            for m in all_messages:
                mid = m.get('id', 0)
                if mid > last_id and is_audio_message(m):
                    f_path = m.get('file', '')
                    text = m.get('text', '')
                    if isinstance(text, list):
                        text = "".join([x if isinstance(x, str) else x.get('text', '') for x in text])

                    fname = os.path.basename(f_path) if f_path else f"audio_{mid}.mp3"
                    new_audios.append({
                        "id": f"les_{mid}",
                        "telegram_msg_id": mid,
                        "file_name": fname,
                        "date": m.get('date', '').split('T')[0],
                        "duration_sec": m.get('duration_seconds', 1800),
                        "text": text
                    })

            sync_resp = json.dumps({
                "latest_id": all_messages[-1].get('id') if all_messages else last_id,
                "count": len(new_audios),
                "new_lessons": new_audios[:50]
            }, ensure_ascii=False).encode('utf-8')

            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(sync_resp)))
            self.end_headers()
            if send_body:
                self.wfile.write(sync_resp)
            return

        # Extract msg_id
        msg_id = params.get('msg_id', [None])[0] or params.get('id', [None])[0]
        if not msg_id and (path.startswith('/stream/') or path.startswith('/pdf/')):
            msg_id = path.split('/')[-1].strip()

        # Serve embedded APK Tafsir audio entries (msg_id 90001..90098) with HTTP 206 Range support
        if msg_id and str(msg_id) in apk_audio_entries:
            apk_path, entry_name, content_type = apk_audio_entries[str(msg_id)]
            try:
                with zipfile.ZipFile(apk_path, 'r') as zf:
                    info = zf.getinfo(entry_name)
                    file_size = info.file_size
                    data_bytes = zf.read(entry_name) if send_body else b''
            except Exception as e:
                resp = json.dumps({"error": f"Failed reading APK entry: {e}", "msg_id": msg_id}).encode('utf-8')
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(resp)))
                self.end_headers()
                if send_body:
                    self.wfile.write(resp)
                return

            range_header = self.headers.get('Range')
            start = 0
            end = file_size - 1
            if range_header:
                m = re.match(r'bytes=(\d+)-(\d*)', range_header)
                if m:
                    start = int(m.group(1))
                    if m.group(2):
                        end = int(m.group(2))
            if start >= file_size:
                start = max(0, file_size - 1)
            if end >= file_size:
                end = file_size - 1
            chunk_size = (end - start) + 1

            if range_header:
                self.send_response(206)
                self.send_header('Content-Range', f'bytes {start}-{end}/{file_size}')
            else:
                self.send_response(200)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', str(chunk_size))
            self.send_header('Accept-Ranges', 'bytes')
            self.send_header('Cache-Control', 'public, max-age=86400')
            self.end_headers()
            if send_body and data_bytes:
                try:
                    self.wfile.write(data_bytes[start : end + 1])
                except (ConnectionResetError, BrokenPipeError):
                    pass
            return

        filename = params.get('file', [None])[0]
        if not filename and msg_id:
            filename = msg_to_file.get(str(msg_id))

        if not filename and not msg_id:
            resp = b'{"error": "Please specify msg_id or file parameter."}'
            self.send_response(400)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(resp)))
            self.end_headers()
            if send_body:
                self.wfile.write(resp)
            return

        # Locate file on disk
        target_path = None
        if filename:
            candidate = os.path.join(FILES_DIR, filename)
            if os.path.exists(candidate):
                target_path = candidate
            else:
                low_fn = filename.lower()
                for f in os.listdir(FILES_DIR):
                    if f.lower() == low_fn:
                        target_path = os.path.join(FILES_DIR, f)
                        break

        if not target_path or not os.path.exists(target_path):
            resp = json.dumps({"error": f"File not found for msg_id {msg_id}", "msg_id": msg_id}).encode('utf-8')
            self.send_response(404)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(resp)))
            self.end_headers()
            if send_body:
                self.wfile.write(resp)
            return

        content_type = msg_to_mime.get(str(msg_id)) if msg_id else None
        if not content_type or content_type == 'audio/mpeg':
            content_type = guess_audio_mime(target_path, content_type, sniff_path=target_path)

        # Serve with Range headers (206 Partial Content) and HEAD support
        file_size = os.path.getsize(target_path)
        range_header = self.headers.get('Range')

        start = 0
        end = file_size - 1

        if range_header:
            m = re.match(r'bytes=(\d+)-(\d*)', range_header)
            if m:
                start = int(m.group(1))
                if m.group(2):
                    end = int(m.group(2))

        if end >= file_size:
            end = file_size - 1

        chunk_size = (end - start) + 1

        if range_header:
            self.send_response(206)
            self.send_header('Content-Range', f'bytes {start}-{end}/{file_size}')
        else:
            self.send_response(200)

        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(chunk_size))
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Cache-Control', 'public, max-age=86400')
        self.end_headers()

        if send_body:
            with open(target_path, 'rb') as f:
                f.seek(start)
                bytes_left = chunk_size
                while bytes_left > 0:
                    read_len = min(65536, bytes_left)
                    data = f.read(read_len)
                    if not data:
                        break
                    try:
                        self.wfile.write(data)
                    except (ConnectionResetError, BrokenPipeError):
                        break
                    bytes_left -= len(data)


def run():
    server_address = ('0.0.0.0', PORT)
    httpd = ThreadingHTTPServer(server_address, AudioStreamHandler)
    print(f"Multi-threaded Audio Stream Proxy & Sync running on http://localhost:{PORT}")
    print(f"Network accessible on http://10.144.58.157:{PORT}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("Stopping server.")


if __name__ == '__main__':
    run()

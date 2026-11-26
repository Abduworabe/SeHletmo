import json, os, re, urllib.request

# 1. Inspect t.me/s/abdulham response
try:
    req = urllib.request.Request(
        'https://t.me/s/abdulham',
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36'}
    )
    html = urllib.request.urlopen(req, timeout=12).read().decode('utf-8', 'ignore')
    txt = re.sub(r'<[^>]+>', ' ', html)
    txt = re.sub(r'\s+', ' ', txt).strip()
    print("=== t.me/s/abdulham text snippet ===")
    print(txt[:600])
except Exception as e:
    print("Fetch err:", e)

# 2. Check all generic filenames & non-series messages in result.json around books
RESULT_JSON = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\result.json'
with open(RESULT_JSON, 'r', encoding='utf-8', errors='ignore') as f:
    content = f.read().rstrip()
if not content.endswith('}'): content += '\n}'
if not content.endswith(']\n}') and not content.endswith(']}'): content += '\n ]\n}'
msgs = json.loads(content).get('messages', [])

# Inspect messages around key series IDs: 1005-1035, 1085-1108, 1610-1625, 2130-2145, 2220-2235, 2305-2345, 2375-2390, 2745-2760, 2800-2981
ranges = [(1005, 1035), (1085, 1108), (1610, 1625), (2130, 2145), (2220, 2235), (2305, 2345), (2375, 2390), (2745, 2760)]
print("\n=== ADJACENT MESSAGES AROUND KITAB RANGES ===")
for a, b in ranges:
    print(f"\n--- Range {a}..{b} ---")
    for m in msgs:
        mid = m.get('id') or 0
        if a <= mid <= b:
            f = os.path.basename(m.get('file', '') or '')
            txt = m.get('text', '')
            if isinstance(txt, list):
                txt = "".join([x if isinstance(x, str) else x.get('text', '') for x in txt])
            txt = txt.replace('\n', ' ')[:100]
            if f or len(txt) > 5:
                print(f"  {mid} | {m.get('media_type')} | file={f} | txt={txt}")

# 3. Also check ALL audio messages with generic numeric filenames (4_59..., audio_..., voice, PTT) or missing from 23 series that might belong to Siyanat, Qawlul Mufid, Kashf, Bulugh, Shurut, Tafsir
print("\n=== ALL GENERIC / NUMERIC-NAMED AUDIO FILES ===")
for m in msgs:
    f = os.path.basename(m.get('file', '') or '')
    mt = m.get('media_type')
    mime = m.get('mime_type', '')
    if not (mt in ('audio_file', 'voice_message') or 'audio' in mime or f.lower().endswith(('.mp3','.m4a','.ogg','.amr','.opus'))):
        continue
    if re.match(r'^(\d+_[\d_]+|audio|voice|record|PTT)', f, re.I):
        txt = m.get('text', '')
        if isinstance(txt, list):
            txt = "".join([x if isinstance(x, str) else x.get('text', '') for x in txt])
        print(f"  {m.get('id')} | {f} | dur={m.get('duration_seconds')} | txt={txt.replace(chr(10),' ')[:100]}")

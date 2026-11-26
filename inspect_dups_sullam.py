import json, os

RESULT_JSON = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\result.json'
FILES_DIR = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\files'

with open(RESULT_JSON, 'r', encoding='utf-8', errors='ignore') as f:
    content = f.read().rstrip()
if not content.endswith('}'): content += '\n}'
if not content.endswith(']\n}') and not content.endswith(']}') : content += '\n ]\n}'
msgs = json.loads(content).get('messages', [])

print("=== SULLAM AL-WUSUL 1571-1585 ===")
for m in msgs:
    if 1571 <= (m.get('id') or 0) <= 1585 and m.get('file'):
        fn = os.path.basename(m.get('file', ''))
        full = os.path.join(FILES_DIR, fn)
        sz = os.path.getsize(full) if os.path.exists(full) else -1
        print(m.get('id'), m.get('date'), m.get('duration_seconds'), sz, fn)

print("\n=== CHECK DUPLICATE FILE SIZES + NAMES IN AUDIO ===")
seen = {}
dups = []
for m in msgs:
    media = m.get('media_type')
    mime = m.get('mime_type', '')
    f_path = m.get('file', '')
    if not (media == 'audio_file' or 'audio' in mime or f_path.lower().endswith(('.mp3', '.m4a', '.ogg', '.wav', '.aac', '.opus', '.amr'))):
        continue
    fn = os.path.basename(f_path)
    full = os.path.join(FILES_DIR, fn)
    if os.path.exists(full):
        key = (os.path.getsize(full), m.get('duration_seconds'))
        if key in seen and key[0] > 50000:
            dups.append((seen[key], (m.get('id'), fn)))
        else:
            seen[key] = (m.get('id'), fn)

print(f"Exact same-size+duration duplicate audio reposts: {len(dups)}")
for d1, d2 in dups[:25]:
    print("  DUP:", d1, "<-->", d2)

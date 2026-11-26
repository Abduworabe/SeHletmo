import json
import os
import re

RESULT_JSON = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\result.json'
FILES_DIR = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\files'

with open(RESULT_JSON, 'r', encoding='utf-8', errors='ignore') as f:
    content = f.read().rstrip()
if not content.endswith('}'):
    content += '\n}'
if not content.endswith(']\n}') and not content.endswith(']}'):
    content += '\n ]\n}'

data = json.loads(content)
messages = data.get('messages', [])
print(f"Total messages: {len(messages)}")
print(f"First msg: {messages[0].get('id')} ({messages[0].get('date')})")
print(f"Last msg: {messages[-1].get('id')} ({messages[-1].get('date')})")

# Find all audio messages and check extensions / mime / existence on disk
audio_msgs = []
missing_on_disk = []
proxy_missed = []

for m in messages:
    media = m.get('media_type')
    mime = m.get('mime_type', '')
    f_path = m.get('file', '')
    if media == 'audio_file' or 'audio' in mime or f_path.lower().endswith(('.mp3', '.m4a', '.ogg', '.wav', '.aac', '.opus')):
        audio_msgs.append(m)
        fname = os.path.basename(f_path)
        full = os.path.join(FILES_DIR, fname)
        if not os.path.exists(full):
            missing_on_disk.append((m.get('id'), fname))
        if not (f_path and (f_path.endswith('.mp3') or media == 'audio_file')):
            proxy_missed.append((m.get('id'), media, mime, fname))

print(f"Total audio_msgs (all formats): {len(audio_msgs)}")
print(f"Missing on disk: {len(missing_on_disk)} -> {missing_on_disk[:10]}")
print(f"Missed by current proxy rule: {len(proxy_missed)}")
for pm in proxy_missed[:15]:
    print("  PROXY MISS:", pm)

# Check what current initialCatalog.js has in each series & in cat_tafsir
with open(r'c:\Users\STUDENT\Desktop\let\src\data\initialCatalog.js', 'r', encoding='utf-8') as f:
    cat_js = f.read()

# Parse INITIAL_SERIES and INITIAL_LESSONS from JS
ser_m = re.search(r'export const INITIAL_SERIES = (\[.*?\]);\n\nexport const INITIAL_LESSONS', cat_js, re.S)
les_m = re.search(r'export const INITIAL_LESSONS = (\[.*?\]);\n\nexport const INITIAL_FATWAS', cat_js, re.S)
series_list = json.loads(ser_m.group(1))
lessons_list = json.loads(les_m.group(1))

print("\n=== ALL 11 CURRENT SERIES AUDIT ===")
for s in series_list:
    sid = s['id']
    s_lessons = [l for l in lessons_list if l.get('seriesId') == sid]
    print(f"\n[{sid}] {s['title_am']} ({len(s_lessons)} lessons)")
    for l in s_lessons[:8]:
        print(f"   Part {l['part']} | msg {l['telegram_msg_id']} | file={l['file_name']} | title={l['title_am']}")
    if len(s_lessons) > 8:
        print(f"   ... ({len(s_lessons) - 8} more) ... last: Part {s_lessons[-1]['part']} | file={s_lessons[-1]['file_name']}")

print("\n=== ALL CAT_TAFSIR (QURAN) LESSONS ===")
tafsir_lessons = [l for l in lessons_list if l.get('categoryId') == 'cat_tafsir']
print(f"Total cat_tafsir lessons: {len(tafsir_lessons)}")
for l in tafsir_lessons:
    print(f"   msg {l['telegram_msg_id']} | series={l['seriesId']} | file={l['file_name']} | title={l['title_am']} | text={l.get('telegram_text','')[:80].replace(chr(10),' ')}")

print("\n=== POTENTIAL OTHER KITAB / MULTI-PART SERIES IN RESULT.JSON ===")
# Group audio messages by normalized filename prefix or Arabic book keywords
for m in audio_msgs:
    txt = m.get('text', '')
    if isinstance(txt, list):
        txt = "".join([x if isinstance(x, str) else x.get('text', '') for x in txt])
    fn = os.path.basename(m.get('file', ''))
    # Check if not already in one of the 11 series
    mid = m.get('id')
    matched_les = next((l for l in lessons_list if l['telegram_msg_id'] == mid), None)
    if matched_les and not matched_les['seriesId']:
        # Check if it mentions kitab/ders/surah/part
        if any(k in (fn + ' ' + txt) for k in ['ኪታብ', 'ደርስ', 'ክፍል', 'ሸርህ', 'شرح', 'كتاب', 'سورة', 'ሱራ', 'ሱረቱ', 'ኡሱል', 'الأصول', 'القواعد', 'نواقض', 'ከሽፍ', 'ተውሒድ', 'ነሲሓ']):
            clean_t = txt[:100].replace('\n', ' ')
            print(f"   Standalone book/quran candidate: msg {mid} | cat={matched_les['categoryId']} | file={fn} | title={matched_les['title_am']} | text={clean_t}")

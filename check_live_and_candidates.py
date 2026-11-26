import json, os, re, shutil, urllib.request

RESULT_JSON = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\result.json'
FILES_DIR = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\files'

print("ffmpeg path:", shutil.which('ffmpeg'))

# Test fetching https://t.me/s/abdulham with browser User-Agent
try:
    req = urllib.request.Request(
        'https://t.me/s/abdulham',
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36'}
    )
    html = urllib.request.urlopen(req, timeout=12).read().decode('utf-8', 'ignore')
    posts = re.findall(r'data-post="abdulham/(\d+)"', html)
    print(f"Live t.me/s/abdulham fetched! HTML len={len(html)}, post IDs={posts[-15:]}")
    if posts:
        # Show titles/snippets of any posts > 2981
        for pid in posts:
            if int(pid) > 2981:
                idx = html.find(f'data-post="abdulham/{pid}"')
                snippet = re.sub(r'<[^>]+>', ' ', html[idx:idx+1800])
                snippet = re.sub(r'\s+', ' ', snippet).strip()
                print(f"  NEW LIVE POST {pid}: {snippet[:220]}")
except Exception as e:
    print("Live Telegram fetch error:", e)

with open(RESULT_JSON, 'r', encoding='utf-8', errors='ignore') as f:
    content = f.read().rstrip()
if not content.endswith('}'): content += '\n}'
if not content.endswith(']\n}') and not content.endswith(']}'): content += '\n ]\n}'
data = json.loads(content)
messages = data.get('messages', [])

# Check any files missed by proxy rule and verify disk presence
disk_files = set(os.listdir(FILES_DIR))
missing_files = []
no_ext_samples = []
for m in messages:
    media = m.get('media_type')
    mime = m.get('mime_type', '')
    f_path = m.get('file', '')
    if media == 'audio_file' or 'audio' in mime or f_path.lower().endswith(('.mp3', '.m4a', '.ogg', '.wav', '.aac', '.opus', '.amr')):
        fname = os.path.basename(f_path)
        if fname not in disk_files:
            missing_files.append((m.get('id'), fname))
        if not os.path.splitext(fname)[1]:
            no_ext_samples.append((m.get('id'), mime, fname, fname in disk_files))

print(f"\nMissing audio files on disk: {len(missing_files)} -> {missing_files}")
print(f"No-extension audio files ({len(no_ext_samples)}): sample={no_ext_samples[:5]}")

# Find ANY other multi-part courses or Quran/Aqeedah/Manhaj series in all 937 audios
print("\n=== SCANNING FOR OTHER COURSES / QURAN / HADITH / AQEEDAH / MANHAJ ===")
for m in messages:
    media = m.get('media_type')
    mime = m.get('mime_type', '')
    f_path = m.get('file', '')
    if not (media == 'audio_file' or 'audio' in mime or f_path.lower().endswith(('.mp3', '.m4a', '.ogg', '.wav', '.aac', '.opus', '.amr'))):
        continue
    txt = m.get('text', '')
    if isinstance(txt, list):
        txt = "".join([x if isinstance(x, str) else x.get('text', '') for x in txt])
    comb = os.path.basename(f_path) + ' ' + txt
    if any(k in comb for k in ['ኮርስ', 'ቁርአን', 'ቁርዓን', 'قرآن', 'ሱራ', 'سورة', 'حديث', 'الأصول', 'القواعد', 'نواقض', 'የአቂዳ', 'የዐቂዳ', 'سلم الوصول', 'الحائية', 'المنظومة', 'الأرجوزة', 'الرحبي', 'الورقات', 'العقيدة']):
        print(f"  msg {m.get('id')} | {os.path.basename(f_path)[:45]} | {txt[:90].replace(chr(10),' ')}")

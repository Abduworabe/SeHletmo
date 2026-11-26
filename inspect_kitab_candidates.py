import json, os, re, urllib.request
from collections import defaultdict

RESULT_JSON = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\result.json'
FILES_DIR = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\files'

with open(RESULT_JSON, 'r', encoding='utf-8', errors='ignore') as f:
    content = f.read().rstrip()
if not content.endswith('}'): content += '\n}'
if not content.endswith(']\n}') and not content.endswith(']}'): content += '\n ]\n}'
data = json.loads(content)
messages = data.get('messages', [])

# 1. Inspect extensions of all audio files
ext_counts = defaultdict(int)
amr_or_non_mp3 = []
for m in messages:
    media = m.get('media_type')
    mime = m.get('mime_type', '')
    f_path = m.get('file', '')
    if media == 'audio_file' or 'audio' in mime or f_path.lower().endswith(('.mp3', '.m4a', '.ogg', '.wav', '.aac', '.opus', '.amr')):
        ext = os.path.splitext(f_path)[1].lower()
        ext_counts[ext] += 1
        if ext != '.mp3':
            amr_or_non_mp3.append((m.get('id'), ext, mime, os.path.basename(f_path)))

print("Audio extensions:", dict(ext_counts))
for x in amr_or_non_mp3[:20]:
    print("  Non-MP3:", x)

# 2. List ALL 45 PDFs
print("\n=== ALL PDF FILES IN EXPORT ===")
for m in messages:
    f_path = m.get('file', '')
    if f_path.lower().endswith('.pdf'):
        txt = m.get('text', '')
        if isinstance(txt, list):
            txt = "".join([x if isinstance(x, str) else x.get('text', '') for x in txt])
        print(f"  PDF msg {m.get('id')} | {os.path.basename(f_path)} | text={txt[:80].replace(chr(10),' ')}")

# 3. Inspect Haqq Awkad, Arbain, Qawlul Mufid, Kashf Shubuhat, Ajwibat Mufidah, Tafsir Quran, Siyanat, Barahin, Hadi Arwah
print("\n=== DETAILED FILE LISTS FOR KNOWN KITABS ===")
keywords = {
    'haqq_awkad': r'الحَقُ_الأَوكَد|الحق الأوكد|الحق_الأوكد|alhakul awked|አልሀቁል አዉከድ|አል-ሐቁል አውከድ',
    'arbain': r'አርበዒን|الأَربَعُونَ|الأربعون|ሸርህአርበዒን|ሸርሁአርበዒን',
    'ajwibat': r'Ajubetil|الأجوبة المفيدة|አጁበቱል',
    'alaa_allah': r'آلاءُ_الله|ኣላኡላህ',
    'iqtisad': r'الإقتصاد في الإعتقاد',
    'shurut_salah': r'شُرُوْطِ_الصَّلَاةِ|شروط الصلاة|ሹሩጡ ሶላቲ',
    'ilam_duat': r'إعلام_الدعاة|ኢእላሙ ዱአት',
    'irshad_berya': r'Irshadul berya|ኢርሻዱል በሪያ',
    'tafsir': r'تَفسِيِرُ_القُرآن|ተፍሲር ሱረቱ|وقفات مع سورة|የሱረቱል_ፋቲሃ|የሱረቱል ፋቲሃ|ከሱረቱል ዩኑስ|ከሱረቱ_ሷፋት|ከሱረቱል ሷድ|ሱረቱ_ረሕማን|ሱረቱ ኑሕ',
}
for k, pat in keywords.items():
    matches = []
    for m in messages:
        media = m.get('media_type')
        mime = m.get('mime_type', '')
        f_path = m.get('file', '')
        if not (media == 'audio_file' or 'audio' in mime or f_path.lower().endswith(('.mp3', '.m4a', '.ogg', '.wav', '.aac', '.opus', '.amr'))):
            continue
        txt = m.get('text', '')
        if isinstance(txt, list):
            txt = "".join([x if isinstance(x, str) else x.get('text', '') for x in txt])
        if re.search(pat, os.path.basename(f_path) + ' ' + txt, re.I):
            matches.append((m.get('id'), os.path.basename(f_path), m.get('date','')[:10], txt[:60].replace('\n',' ')))
    print(f"\n[{k}] ({len(matches)} matches):")
    for mm in matches:
        print("   ", mm)

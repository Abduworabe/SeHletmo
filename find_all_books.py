import json
import re

path = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\result.json'
with open(path, 'r', encoding='utf-8', errors='ignore') as f:
    c = f.read().rstrip()
if not c.endswith('}'): c += '\n}'
if not c.endswith(']\n}') and not c.endswith(']}'): c += '\n ]\n}'
d = json.loads(c)

all_lessons = []
for m in d.get('messages', []):
    f = m.get('file', '')
    if f.endswith('.mp3') or m.get('media_type') == 'audio_file':
        t = m.get('text', '')
        if isinstance(t, list): t = ''.join(x if isinstance(x, str) else x.get('text', '') for x in t)
        all_lessons.append((m.get('id'), f, t))

print(f"Total audio messages: {len(all_lessons)}")

# Find all series / book patterns
patterns = [
    ('كشف الشبهات / Kashf Shubuhat', r'كشف_الشبهات|ከሽፉ ሹብ|ከሽፍ ሹብ|كشف الشبهات'),
    ('القول المفيد / Qawlul Mufid', r'qewelul|ቀውሉል|القول المفيد'),
    ('الحق الأوكد / Haqq Awkad', r'الحَقُ_الأَوكَد|الحق الأوكد|ሐቁል አውከድ|አልሀቁል አዉከድ'),
    ('الأصول الثلاثة / Usul Thalatha', r'الأصول الثلاثة|ثلاثة الأصول|ኡሱሉስ ሠላሠህ|ኡሱለ ሠላሠህ|ኡሱሉ ሠላሠህ|usul'),
    ('صيانة السلفي / Siyanat Salafi', r'صِيَانَةُ_السَّلَفِيِّ|صيانة السلفي|ሲያነቱ ሰለፊይ'),
    ('البراهين العتيدة / Barahin Atida', r'البَرَهَين_العَتِيدَة|البراهين|በራሂኑል|በራሂን'),
    ('الأربعون اللتمية / Arbain Latamiyyah', r'አርበዒን|الأربعون'),
    ('حادي الأرواح / Hadi Arwah', r'حَادِى_الأَروَاح|حادي الأرواح|ሓዲል አርዋሕ'),
    ('بلوغ المرام (الصيام) / Bulugh Maram', r'ቡሉጊል መራም|ቡሉጉል መራም|ኪታቡ ሲያም'),
    ('لمعة الاعتقاد / Lum\'at al-I\'tiqad', r'لمعة|ሉምዐት|ሉምዓት'),
    ('الواسطية / Aqeedah Wasitiyyah', r'الواسطية|ዋሲጢይያ|ዋሲጢያ'),
    ('القواعد الأربع / Qawaid Arba\'', r'القواعد الأربع|ቀዋዒዱል አርበዕ|ቀዋዒደል አርበዕ'),
    ('الأجوبة المفيدة / Ajwibat al-Mufidah', r'الأجوبة المفيدة|አጁበቱል ሙፊዳ|አጅዊበቱል'),
]

for name, pat in patterns:
    matches = [x for x in all_lessons if re.search(pat, f"{x[1]} {x[2]}", re.I)]
    print(f"\nBook: {name} -> {len(matches)} audios found:")
    for mid, f, t in matches[:4]:
        t_clean = t.replace('\n', ' ')[:70]
        print(f"   [{mid}] {f.split('/')[-1]} | {t_clean}")

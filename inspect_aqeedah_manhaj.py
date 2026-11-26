import json
import re

text = open('src/data/initialCatalog.js', encoding='utf-8').read()
lessons = json.loads(re.search(r'export const INITIAL_LESSONS = (\[.*?\]);', text, re.DOTALL).group(1))

print("=== MANHAJ LESSONS SAMPLE ===")
manhaj_lessons = [l for l in lessons if l.get('categoryId') == 'cat_manhaj']
print(f"Total Manhaj lessons: {len(manhaj_lessons)}")
for l in manhaj_lessons[:15]:
    print(f"ID={l['id']} | Series={l['seriesId']} | Part={l['part']} | Title={l['title_am']}")
    print(f"   File: {l['file_name']}")
    print(f"   Text: {l.get('telegram_text', '')[:100].replace(chr(10), ' ')}")

print("\n=== AQEEDAH LESSONS SAMPLE ===")
aqeedah_lessons = [l for l in lessons if l.get('categoryId') == 'cat_aqeedah']
print(f"Total Aqeedah lessons: {len(aqeedah_lessons)}")
for l in aqeedah_lessons[:15]:
    print(f"ID={l['id']} | Series={l['seriesId']} | Part={l['part']} | Title={l['title_am']}")
    print(f"   File: {l['file_name']}")
    print(f"   Text: {l.get('telegram_text', '')[:100].replace(chr(10), ' ')}")

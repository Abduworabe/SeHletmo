import json
import re

text = open('src/data/initialCatalog.js', encoding='utf-8').read()
lessons = json.loads(re.search(r'export const INITIAL_LESSONS = (\[.*?\]);', text, re.DOTALL).group(1))

print('=== SIYANAT AL-SALAFI LESSONS ===')
siy = [l for l in lessons if l.get('seriesId') == 'ser_siyanat_salafi']
for l in siy:
    p = l.get('part')
    lid = l['id']
    fn = l.get('file_name')
    t = l['title_am']
    print(f"Part {p}: {lid} | File: {fn} | Title: {t}")

print('\n=== AL-BARAHIN AL-ATIDA LESSONS ===')
bar = [l for l in lessons if l.get('seriesId') == 'ser_barahin']
for l in bar[:25]:
    p = l.get('part')
    lid = l['id']
    fn = l.get('file_name')
    t = l['title_am']
    print(f"Part {p}: {lid} | File: {fn} | Title: {t}")

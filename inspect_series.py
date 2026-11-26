import json
import re

text = open('src/data/initialCatalog.js', encoding='utf-8').read()
series = json.loads(re.search(r'export const INITIAL_SERIES = (\[.*?\]);', text, re.DOTALL).group(1))
lessons = json.loads(re.search(r'export const INITIAL_LESSONS = (\[.*?\]);', text, re.DOTALL).group(1))

print('Total series:', len(series))
for s in series:
    s_lessons = [l for l in lessons if l.get('seriesId') == s['id']]
    print(f"\n=== {s['id']} ({s['title_am']}) ===")
    print(f"Total lessons: {len(s_lessons)}")
    for l in s_lessons[:6]:
        print(f"  {l['id']} | Part {l.get('part')} | {l['title_am']} | File: {l.get('file_name')} | Msg: {l.get('telegram_msg_id')}")

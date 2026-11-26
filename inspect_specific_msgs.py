import json

path = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\result.json'
with open(path, 'r', encoding='utf-8', errors='ignore') as f:
    c = f.read().rstrip()
if not c.endswith('}'): c += '\n}'
if not c.endswith(']\n}') and not c.endswith(']}'): c += '\n ]\n}'
d = json.loads(c)

msgs = {m.get('id'): m for m in d.get('messages', [])}
for mid in [2135, 2137, 2138, 2139, 2806, 2807, 2808, 1613, 1616, 1775, 1089, 1093, 1097, 1098]:
    m = msgs.get(mid)
    if m:
        t = m.get('text', '')
        if isinstance(t, list): t = ''.join(x if isinstance(x, str) else x.get('text', '') for x in t)
        print(f"Msg {mid}: file={m.get('file')} | text={repr(t)[:90]}")

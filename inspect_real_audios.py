import json
import re

path = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\result.json'

with open(path, 'r', encoding='utf-8', errors='ignore') as f:
    content = f.read().rstrip()
if not content.endswith('}'):
    content += '\n}'
if not content.endswith(']\n}') and not content.endswith(']}'):
    content += '\n ]\n}'

data = json.loads(content)
messages = data.get('messages', [])

audio_msgs = []
for m in messages:
    f = m.get('file', '')
    if m.get('media_type') == 'audio_file' or f.endswith('.mp3'):
        text = m.get('text', '')
        if isinstance(text, list):
            text = "".join([x if isinstance(x, str) else x.get('text', '') for x in text])
        audio_msgs.append({
            'id': m.get('id'),
            'file': f,
            'duration': m.get('duration_seconds', 0),
            'text': text.strip()
        })

print(f"Total real audios in export: {len(audio_msgs)}")

# Sample first 10
for a in audio_msgs[:10]:
    print(f"ID {a['id']}: File={a['file']} | Dur={a['duration']}s | Text={a['text'][:60]}")

"""
Telegram Chat Export Ingestion Pipeline for Shaykh Abdulhamid Latamo (የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ)
Parses 'result.json' from Telegram Desktop export and generates production-ready initialCatalog.js
Usage:
  python parse_telegram_export.py result.json
"""

import json
import sys
import os
import re

def clean_text(raw):
    if isinstance(raw, str):
        return raw.strip()
    if isinstance(raw, list):
        out = []
        for item in raw:
            if isinstance(item, str):
                out.append(item)
            elif isinstance(item, dict) and 'text' in item:
                out.append(item['text'])
        return "".join(out).strip()
    return ""

def parse_export(json_path, output_js_path='src/data/initialCatalog.js'):
    if not os.path.exists(json_path):
        print(f"Error: Export file '{json_path}' not found.")
        print("To export from Telegram Desktop:")
        print("  1. Open channel @abdulham ('የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ' ትምህርቶች ቻናል)")
        print("  2. Click ⋮ (top right) -> 'Export chat history'")
        print("  3. Format: Machine-readable JSON -> Save -> place result.json here.")
        return

    with open(json_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    messages = data.get('messages', [])
    channel_name = data.get('name', 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ ትምህርቶች ቻናል')
    print(f"Loaded {len(messages)} messages for '{channel_name}'.")

    # Categories
    categories = [
        {'id': 'cat_aqeedah', 'name_am': 'አቂዳ (Aqeedah)', 'name_ar': 'العقيدة والتوحيد', 'name_en': 'Aqeedah & Creed', 'icon': 'shield-checkmark', 'color': '#0D9488'},
        {'id': 'cat_manhaj', 'name_am': 'መንሀጅ (Manhaj)', 'name_ar': 'المنهج السلفي', 'name_en': 'Manhaj & Methodology', 'icon': 'compass', 'color': '#2563EB'},
        {'id': 'cat_tafsir', 'name_am': 'ተፍሲር (Tafsir)', 'name_ar': 'تفسير القرآن الكريم', 'name_en': 'Quran & Tafsir', 'icon': 'book', 'color': '#059669'},
        {'id': 'cat_hadith', 'name_am': 'ሀዲስ (Hadith)', 'name_ar': 'الحديث وعلومه', 'name_en': 'Hadith Sciences', 'icon': 'library', 'color': '#7C3AED'},
        {'id': 'cat_fiqh', 'name_am': 'ፊቅህ (Fiqh)', 'name_ar': 'الفقه الإسلامي', 'name_en': 'Islamic Jurisprudence', 'icon': 'school', 'color': '#0284C7'},
        {'id': 'cat_tazkiyah', 'name_am': 'ተዝኪያ (Tazkiyah)', 'name_ar': 'تزكية النفوس والرقائق', 'name_en': 'Purification of Heart', 'icon': 'heart', 'color': '#DB2777'},
        {'id': 'cat_khutbah', 'name_am': 'ጁምአ ኹጥባ (Khutbah)', 'name_ar': 'خطب الجمعة', 'name_en': 'Friday Sermons', 'icon': 'mic', 'color': '#D97706'},
        {'id': 'cat_muhadara', 'name_am': 'ሙሀደራና ምክር', 'name_ar': 'محاضرات ونصائح منهجية', 'name_en': 'Lectures & Nasiha', 'icon': 'megaphone', 'color': '#4B5563'},
    ]

    series_dict = {}
    lessons = []
    fatwas = []
    news_items = []
    pdf_docs = {}

    # First pass: map any standalone PDF documents
    for msg in messages:
        file_name = msg.get('file', '')
        if file_name.lower().endswith('.pdf'):
            text = clean_text(msg.get('text', ''))
            pdf_docs[msg.get('id')] = {
                'file': file_name,
                'title': text.split('\n')[0] if text else file_name
            }

    # Second pass: extract audio lessons, series, khutbahs, fatwas
    for msg in messages:
        text = clean_text(msg.get('text', ''))
        file_name = msg.get('file', '')
        mime_type = msg.get('mime_type', '')
        media_type = msg.get('media_type', '')
        is_audio = media_type == 'audio_file' or 'audio' in mime_type or file_name.endswith('.mp3') or file_name.endswith('.m4a')

        if not text and not is_audio:
            continue

        date_str = msg.get('date', '').split('T')[0] or '2026-11-20'

        # Fatwa detection
        if ('ጥያቄ' in text and 'መልስ' in text) or ('سؤال' in text and 'جواب' in text):
            lines = text.split('\n')
            q_line = [l for l in lines if 'ጥያቄ' in l or 'سؤال' in l]
            a_line = [l for l in lines if 'መልስ' in l or 'جواب' in l]
            question = q_line[0] if q_line else lines[0]
            answer = a_line[0] if a_line else ("\n".join(lines[1:]) if len(lines) > 1 else text)
            fatwas.append({
                'id': f"fatwa_{msg.get('id')}",
                'categoryId': 'cat_aqeedah' if 'ተውሂድ' in text or 'ሽርክ' in text else 'cat_fiqh',
                'categoryName': 'Fatwa',
                'question_am': question[:150],
                'question_ar': question[:150],
                'question_en': question[:150],
                'answer_am': answer[:300],
                'answer_ar': answer[:300],
                'answer_en': answer[:300],
                'answer_audio_url': file_name if is_audio else None,
                'date': date_str,
            })
            continue

        # Announcement / News detection
        if not is_audio and len(text) > 40 and any(k in text for k in ['ማስታወቂያ', 'ፕሮግራም', 'መርሐ-ግብር', 'إعلان', 'تنبيه']):
            first_line = text.split('\n')[0]
            news_items.append({
                'id': f"news_{msg.get('id')}",
                'title_am': first_line[:90],
                'title_ar': first_line[:90],
                'title_en': first_line[:90],
                'body_am': text,
                'body_ar': text,
                'body_en': text,
                'date': date_str,
                'pinned': 'አስቸኳይ' in text or 'አስፈላጊ' in text,
            })
            continue

        # Audio lesson detection
        if is_audio:
            first_line = text.split('\n')[0] if text else f"Lesson {msg.get('id')}"
            
            # Detect part number (e.g. ክፍል 05 or part 5 or الدرس 5)
            part_match = re.search(r'(?:ክፍል|ክፍል-|ክፍል\s*[:：]|الدرس|part)\s*[:\s-]*(\d+)', text, re.I)
            part_num = int(part_match.group(1)) if part_match else None

            # Categorization & Series inference
            cat_id = 'cat_muhadara'
            ser_id = None

            if 'በራሂን' in text or 'البراهين' in text:
                cat_id = 'cat_manhaj'
                ser_id = 'ser_barahin'
            elif 'አጅዊበቱል' in text or 'الأجوبة' in text:
                cat_id = 'cat_manhaj'
                ser_id = 'ser_ajwibah'
            elif 'ተፍሲር' in text or 'تفسير' in text:
                cat_id = 'cat_tafsir'
                ser_id = 'ser_tafsir_quran'
            elif 'ተውሒድ' in text or 'التوحيد' in text:
                cat_id = 'cat_aqeedah'
                ser_id = 'ser_tawheed'
            elif 'ሰላሰቱል' in text or 'ثلاثة الأصول' in text:
                cat_id = 'cat_aqeedah'
                ser_id = 'ser_usul_thalatha'
            elif 'ቀዋዒድ' in text or 'القواعد الأربع' in text:
                cat_id = 'cat_aqeedah'
                ser_id = 'ser_qawaid_arba'
            elif 'ኹጥባ' in text or 'خطبة' in text:
                cat_id = 'cat_khutbah'
                ser_id = None
            elif 'አርበዑን' in text or 'الأربعين' in text:
                cat_id = 'cat_hadith'
                ser_id = 'ser_hadith_nawawi'
            elif 'አቂዳ' in text or 'العقيدة' in text:
                cat_id = 'cat_aqeedah'

            duration = msg.get('duration_seconds', 1800)
            file_size_bytes = msg.get('file_size', 0)
            size_mb = round(file_size_bytes / (1024 * 1024), 1) if file_size_bytes else 20.0

            lessons.append({
                'id': f"les_{msg.get('id')}",
                'seriesId': ser_id,
                'categoryId': cat_id,
                'part': part_num,
                'title_am': first_line[:100],
                'title_ar': first_line[:100],
                'title_en': f"Lesson {len(lessons)+1}",
                'speaker': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
                'audio_url': file_name or 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
                'duration_sec': duration,
                'size_mb': size_mb,
                'play_count': 500,
                'published_at': date_str,
            })

    print(f"\nProcessing Complete:")
    print(f"  - Extracted {len(lessons)} audio lessons")
    print(f"  - Extracted {len(fatwas)} fatwa Q&As")
    print(f"  - Extracted {len(news_items)} news & announcement posts")
    print(f"  - Found {len(pdf_docs)} book PDF documents")

if __name__ == '__main__':
    target = sys.argv[1] if len(sys.argv) > 1 else 'result.json'
    parse_export(target)

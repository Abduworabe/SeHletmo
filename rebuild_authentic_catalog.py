import json
import re
import os

RESULT_JSON = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\result.json'
FILES_DIR = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\files'
PROXY_BASE = 'http://10.144.58.157:8000'

AUDIO_EXTS = ('.mp3', '.m4a', '.ogg', '.opus', '.amr', '.wav', '.aac')

def is_audio_msg(m):
    media = (m.get('media_type') or '').lower()
    mime = (m.get('mime_type') or '').lower()
    f_path = (m.get('file') or '').lower()
    return (
        media in ('audio_file', 'voice_message')
        or 'audio' in mime
        or f_path.endswith(AUDIO_EXTS)
    )

def normalize_digits(s):
    trans = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
    return s.translate(trans)

with open(RESULT_JSON, 'r', encoding='utf-8', errors='ignore') as f:
    content = f.read().rstrip()
if not content.endswith('}'):
    content += '\n}'
if not content.endswith(']\n}') and not content.endswith(']}'):
    content += '\n ]\n}'

data = json.loads(content)
messages = data.get('messages', [])

disk_files_list = os.listdir(FILES_DIR)
disk_files_lower = {f.lower(): f for f in disk_files_list}

def resolve_disk_file(f_path):
    if not f_path:
        return None
    fn = os.path.basename(f_path)
    if fn in disk_files_lower.values():
        return os.path.join(FILES_DIR, fn)
    return os.path.join(FILES_DIR, disk_files_lower[fn.lower()]) if fn.lower() in disk_files_lower else None

def guess_pdf_category(fname, text):
    comb = f"{fname} {text}".lower()
    if any(k in comb for k in ['ረመዷን', 'رمضان', 'صوم', 'اعتكاف', 'ሙሐረም']):
        return 'cat_occasions'
    if any(k in comb for k in ['حج', 'ሐጅ', 'بلوغ المرام', 'الصلاة']):
        return 'cat_fiqh'
    if any(k in comb for k in ['تفسير', 'سورة', 'ተፍሲር']):
        return 'cat_tafsir'
    if any(k in comb for k in ['أربعون', 'አርበዑን', 'أرجوزة']):
        return 'cat_hadith'
    if any(k in comb for k in ['حادي الأرواح', 'النصيحة']):
        return 'cat_tazkiyah'
    if any(k in comb for k in ['رد', 'مميع', 'صيانة', 'براهين', 'إعلام', 'خضر', 'سعيد', 'أجوبة', 'تحذير', 'فهم الصحابة', 'عنصرية']):
        return 'cat_manhaj'
    return 'cat_aqeedah'

# Index all PDFs present on disk
pdf_catalog = {}
pdf_by_msg_id = {}
pdfs_list = []
for m in messages:
    f = m.get('file', '')
    if f.lower().endswith('.pdf'):
        disk_p = resolve_disk_file(f)
        if disk_p and os.path.exists(disk_p):
            fname = os.path.basename(disk_p)
            mid = m.get('id')
            text = m.get('text', '')
            if isinstance(text, list):
                text = "".join([x if isinstance(x, str) else x.get('text', '') for x in text])
            text = text.strip()
            raw_title = text.split('\n')[0].replace('📖', '').replace('📍', '').replace('#', '').strip() if text else ''
            clean_title = raw_title if len(raw_title) > 3 and not raw_title.startswith('http') else os.path.splitext(fname)[0].replace('_', ' ')
            size_mb = round(os.path.getsize(disk_p) / (1024 * 1024), 1)
            info = {
                'id': f"pdf_{mid}",
                'msg_id': mid,
                'telegram_msg_id': mid,
                'filename': fname,
                'title_am': clean_title[:90],
                'title_ar': clean_title[:90],
                'title_en': clean_title[:90],
                'description': text[:350] if text else clean_title,
                'categoryId': guess_pdf_category(fname, text),
                'pdf_url': f"{PROXY_BASE}/pdf?msg_id={mid}",
                'telegram_url': f"https://t.me/abdulham/{mid}",
                'size_mb': size_mb,
                'date': m.get('date', '').split('T')[0] or '2026-10-29'
            }
            pdf_catalog[fname] = info
            pdf_by_msg_id[mid] = info
            pdfs_list.append(info)

pdfs_list.sort(key=lambda x: x['msg_id'], reverse=True)
print(f"Indexed {len(pdf_catalog)} local PDF files.")

# Genuine classical book & curated series
GENUINE_SERIES = [
    {
        'id': 'ser_alaa_allah',
        'categoryId': 'cat_aqeedah',
        'title_am': 'ኣላኡላህ ፊ መካነቲ «ላ ኢላሀ ኢለሏህ»',
        'title_ar': 'آلاء الله في مكانة «لا إله إلا الله»',
        'title_en': "Ala'ullah fi Makanat La Ilaha Illallah",
        'short_title': 'ኣላኡላህ ፊ መካነቲ ላ ኢላሀ ኢለሏህ',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'ءالاء الله في مكانة لاإله الله (1).pdf',
        'book_title': 'آلاء الله في مكانة «لا إله إلا الله»',
        'cover_key': 'alaa_allah',
    },
    {
        'id': 'ser_haqq_awkad',
        'categoryId': 'cat_aqeedah',
        'title_am': 'አል-ሐቁል አውከድ ዐላ ጀሚዒል ዒባድ (ሸይኽ ዐብዱልሐሚድ)',
        'title_ar': 'الحق الأوكد على جميع العباد للعلامة اللتمي',
        'title_en': "Al-Haqq al-Awkad 'ala Jami'il 'Ibad",
        'short_title': 'አል-ሐቁል አውከድ',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'الحقِّ الأوكد عَلى جَميعِ العباد.pdf',
        'book_title': 'كتاب الحق الأوكد على جميع العباد',
        'cover_key': 'haqq_awkad',
    },
    {
        'id': 'ser_tafsir_quran',
        'categoryId': 'cat_tafsir',
        'title_am': 'ተፍሲረል ቁርኣን — ጁዝ ዐምማ (ሱረቱ አን-ናስ → አል-ማዑን)',
        'title_ar': 'تفسير القرآن الكريم (جزء عمّ)',
        'title_en': 'Tafsir of the Holy Quran (Juz Amma)',
        'short_title': 'ተፍሲረል ቁርኣን',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': '__خواتيم سورة البقرة_.pdf',
        'book_title': 'تفسير القرآن الكريم وبيان معانيه',
        'cover_key': 'tafsir_quran',
    },
    {
        'id': 'ser_barahin',
        'categoryId': 'cat_manhaj',
        'title_am': 'አል-በራሂን አል-ዐቲዳህ (የመንሀጅ ደርስ)',
        'title_ar': 'البراهين العتيدة في كشف أحوال وتأصيلات علي الحلبي',
        'title_en': 'Al-Barahin al-Atida (Manhaj)',
        'short_title': 'አል-በራሂን አል-ዐቲዳህ',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'البراهين_العتيدة_في_كشف_أحوال_وتأصيلات_علي_الحلبي_الجديدة_.pdf',
        'book_title': 'متن البراهين العتيدة',
        'cover_key': 'barahin',
    },
    {
        'id': 'ser_arbain_latamiyyah',
        'categoryId': 'cat_hadith',
        'title_am': 'አርበዒን አል–ለተሚይያህ (2026 አዲሱ ሸርህ)',
        'title_ar': 'الأربعون اللتمية في العقائد والمناهج السلفية',
        'title_en': "Al-Arba'un al-Latamiyyah (2026 Sharh)",
        'short_title': 'አርበዒን አል–ለተሚይያህ',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'አል’አርበዑነ_አል’ለተሚየህ_ፊል’ዓቃዒዲ_ወል’መናሒጂ_አስ’ሰለፊየህ.pdf',
        'book_title': 'الأربعون اللتمية في العقائد والمناهج',
        'cover_key': 'arbain_latamiyyah',
    },
    {
        'id': 'ser_siyanat_salafi',
        'categoryId': 'cat_manhaj',
        'title_am': 'ሲያነቱ ሰለፊይ ሚን ወስወሰቲ ዐሊዪል ሐለቢ (ዶ/ር ባዝሙል)',
        'title_ar': 'صيانة السلفي من وسوسة وتلبيسات علي الحلبي',
        'title_en': 'Siyanat al-Salafi (Dr. Ahmad Bazmul)',
        'short_title': 'ሲያነቱ ሰለፊይ',
        'author': 'فضيلة الشيخ د. أحمد بازمول (شرح الشيخ اللتمي)',
        'pdf_filename': 'صيانة_السلفي_من_وسوسة_وتلبيسات_علي_الحلبي_.pdf',
        'book_title': 'كتاب صيانة السلفي من وسوسة وتلبيسات علي الحلبي',
        'cover_key': 'siyanat_salafi',
    },
    {
        'id': 'ser_sullam_wusul',
        'categoryId': 'cat_aqeedah',
        'title_am': 'ሱለም አል-ውሱል ኢላ ዒልሚል ኡሱል (ሐፊዝ አል-ሐከሚይ)',
        'title_ar': 'سلم الوصول إلى علم الأصول في التوحيد',
        'title_en': 'Sullam al-Wusul ila Ilm al-Usul',
        'short_title': 'ሱለም አል-ውሱል',
        'author': 'الشيخ حافظ بن أحمد الحكمي (شرح الشيخ اللتمي)',
        'pdf_filename': 'ar_Salim_AlWosool.pdf',
        'book_title': 'متن سلم الوصول إلى علم الأصول',
        'cover_key': 'sullam_wusul',
    },
    {
        'id': 'ser_kashf_shubuhat',
        'categoryId': 'cat_aqeedah',
        'title_am': 'ሸርሁ ከሽፉ ሹቡሃት (ኢማም ሙሐመድ ኢብኑ ዐብዲል-ወሃብ)',
        'title_ar': 'شرح كشف الشبهات للإمام محمد بن عبد الوهاب',
        'title_en': 'Sharh Kashf al-Shubuhat',
        'short_title': 'ሸርሁ ከሽፉ ሹቡሃት',
        'author': 'الإمام محمد بن عبد الوهاب (شرح الشيخ اللتمي)',
        'pdf_filename': 'Noor_Book_com_شرح_كتاب_كشف_الشبهات_ويليه_شرح_الأصول_الستة.pdf',
        'book_title': 'متن كشف الشبهات',
        'cover_key': 'kashf_shubuhat',
    },
    {
        'id': 'ser_qawlul_mufid',
        'categoryId': 'cat_aqeedah',
        'title_am': 'ቀውሉል ሙፊድ ዐላ ኪታቢት ተውሒድ (ሸይኽ ኢብኑ ዑሠይሚን)',
        'title_ar': 'كتاب القول المفيد على كتاب التوحيد لابن عثيمين',
        'title_en': 'Al-Qawl al-Mufid (Ibn Uthaymeen)',
        'short_title': 'ቀውሉል ሙፊድ',
        'author': 'العلامة محمد بن صالح العثيمين رحمه الله (شرح الشيخ اللتمي)',
        'pdf_filename': '4_5798743145713765787.pdf',
        'book_title': 'كتاب القول المفيد على كتاب التوحيد',
        'cover_key': 'qawlul_mufid',
    },
    {
        'id': 'ser_iqtisad_itiqad',
        'categoryId': 'cat_aqeedah',
        'title_am': 'አል-ኢቅቲሳድ ፊል-ኢዕቲቃድ (ኢማም አል-መቅዲሲ)',
        'title_ar': 'الاقتصاد في الاعتقاد للحافظ عبد الغني المقدسي',
        'title_en': "Al-Iqtisad fil-I'tiqad (Al-Maqdisi)",
        'short_title': 'አል-ኢቅቲሳድ ፊል-ኢዕቲቃድ',
        'author': 'الحافظ عبد الغني المقدسي رحمه الله (شرح الشيخ اللتمي)',
        'pdf_filename': None,
        'book_title': 'كتاب الاقتصاد في الاعتقاد',
        'cover_key': 'iqtisad_itiqad',
    },
    {
        'id': 'ser_aqidat_salaf',
        'categoryId': 'cat_aqeedah',
        'title_am': 'ዐቂደቱ ሰለፍ አስሓቢል-ሐዲሥ (ኢማም አስ-ሳቡኒ)',
        'title_ar': 'عقيدة السلف أصحاب الحديث للإمام الصابوني',
        'title_en': 'Aqidat al-Salaf Ashab al-Hadith (As-Sabuni)',
        'short_title': 'ዐቂደቱ ሰለፍ አስሓቢል-ሐዲሥ',
        'author': 'الإمام أبو عثمان الصابوني رحمه الله (شرح الشيخ اللتمي)',
        'pdf_filename': None,
        'book_title': 'عقيدة السلف أصحاب الحديث',
        'cover_key': 'aqidat_salaf',
    },
    {
        'id': 'ser_haqq_awkad_course',
        'categoryId': 'cat_aqeedah',
        'title_am': 'አል-ሐቁል አውከድ ልዩ ኮርስ (ኢስቲጋሳ፣ ኢስቲዓናና ኢስቲዓዛ)',
        'title_ar': 'دورة مختارة من كتاب الحق الأوكد',
        'title_en': 'Al-Haqq al-Awkad Special Course',
        'short_title': 'ከአል-ሐቁል አውከድ (ኮርስ)',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'الحقِّ الأوكد عَلى جَميعِ العباد.pdf',
        'book_title': 'كتاب الحق الأوكد على جميع العباد',
        'cover_key': 'haqq_awkad',
    },
    {
        'id': 'ser_aqeedah_tawheed',
        'categoryId': 'cat_aqeedah',
        'title_am': 'የተውሒድ፣ አርካኑል ኢማንና የዐቂዳ ኮርሶች',
        'title_ar': 'سلسلة دروس التوحيد وأركان الإيمان والعقيدة',
        'title_en': 'Tawheed, Pillars of Iman & Aqeedah Courses',
        'short_title': 'የተውሒድ ኮርሶች',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'የዓቂዳ ምንጮቻችን.pdf',
        'book_title': 'የዓቂዳ ምንጮቻችን (ሸይኽ ፈውዛን)',
        'cover_key': 'aqeedah_tawheed',
    },
    {
        'id': 'ser_ilam_duat',
        'categoryId': 'cat_manhaj',
        'title_am': 'ኢዕላሙ ዱዓት ቢሲማቲል ሙመዪዓቲ ወል-ሐዳዲየቲል ጉላት',
        'title_ar': 'إعلام الدعاة بسمات المميعة والحدادية الغلاة',
        'title_en': "I'lam ad-Du'at (Manhaj Course)",
        'short_title': 'ኢዕላሙ ዱዓት',
        'author': 'شرح فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'إعلام_الدعاة_بسمات_المميعة_والحدادية_الغلاة.pdf',
        'book_title': 'إعلام الدعاة بسمات المميعة والحدادية الغلاة',
        'cover_key': 'ilam_duat',
    },
    {
        'id': 'ser_irshad_berya',
        'categoryId': 'cat_manhaj',
        'title_am': 'ኢርሻዱል በሪያ (የሰለፊያ መንሀጅ ኪታብ)',
        'title_ar': 'إرشاد البرية إلى المنهج السلفي',
        'title_en': 'Irshad al-Bariyyah (Manhaj)',
        'short_title': 'ኢርሻዱል በሪያ',
        'author': 'شرح فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': None,
        'book_title': 'كتاب إرشاد البرية',
        'cover_key': 'irshad_berya',
    },
    {
        'id': 'ser_rad_mumayyiah',
        'categoryId': 'cat_manhaj',
        'title_am': 'መንሀጃዊ ረድዶችና የቢድዓ/ሙመይዓ ብዥታ ማጋለጫዎች',
        'title_ar': 'الردود المنهجية السلفية وكشف الشبهات',
        'title_en': 'Manhaj Refutations & Sunnah Defense Series',
        'short_title': 'መንሀጃዊ ረድዶች',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'تحذير_السلف_من_مناظرة_اهل_البدع_والأهواء_لا_سيما_المعاندين_منهم.pdf',
        'book_title': 'تحذير السلف من مناظرة أهل البدع والأهواء',
        'cover_key': 'rad_mumayyiah',
    },
    {
        'id': 'ser_ajwibat_mufidah',
        'categoryId': 'cat_manhaj',
        'title_am': 'አል-አጅዊበቱል ሙፊዳህ ዐን አስኢለቲል መናሂጅ አል-ጀዲዳህ (MP3)',
        'title_ar': 'الأجوبة المفيدة عن أسئلة المناهج الجديدة للعلامة الفوزان',
        'title_en': 'Al-Ajwibat al-Mufidah (MP3 Parts)',
        'short_title': 'አል-አጅዊበቱል ሙፊዳህ',
        'author': 'العلامة صالح بن فوزان الفوزان (شرح الشيخ اللتمي)',
        'pdf_filename': None,
        'book_title': 'الأجوبة المفيدة عن أسئلة المناهج الجديدة',
        'cover_key': 'ajwibat_mufidah',
    },
    {
        'id': 'ser_ajwibat_mufidah_archive',
        'categoryId': 'cat_manhaj',
        'title_am': 'አል-አጅዊበቱል ሙፊዳህ ሙሉ 52 ክፍሎች (Archive)',
        'title_ar': 'الأجوبة المفيدة (السلسلة الكاملة ٥٢ درساً)',
        'title_en': 'Al-Ajwibat al-Mufidah (Full 52-Part Archive)',
        'short_title': 'አል-አጅዊበቱል ሙፊዳህ (ሙሉ)',
        'author': 'العلامة صالح بن فوزان الفوزان (شرح الشيخ اللتمي)',
        'pdf_filename': None,
        'book_title': 'الأجوبة المفيدة عن أسئلة المناهج الجديدة',
        'cover_key': 'ajwibat_mufidah',
    },
    {
        'id': 'ser_tafsir_surahs',
        'categoryId': 'cat_tafsir',
        'title_am': 'የተመረጡ የቁርኣን ሱራዎች ተፍሲርና የነቢያት ታሪክ',
        'title_ar': 'تفسير ووقفات مع سور مختارة وقصص الأنبياء',
        'title_en': 'Selected Quran Surahs & Prophets Stories',
        'short_title': 'የሱራዎች ተፍሲር',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': '__خواتيم سورة البقرة_.pdf',
        'book_title': 'تفسير سور مختارة من القرآن الكريم',
        'cover_key': 'tafsir_surahs',
    },
    {
        'id': 'ser_arbain_latamiyyah_2022',
        'categoryId': 'cat_hadith',
        'title_am': 'አርበዒን አል–ለተሚይያህ (የቀድሞ ደርስ 2022)',
        'title_ar': 'الأربعون اللتمية (الدروس السابقة)',
        'title_en': "Al-Arba'un al-Latamiyyah (2022 Cycle)",
        'short_title': 'አርበዒን አል–ለተሚይያህ (2022)',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'አል’አርበዑነ_አል’ለተሚየህ_ፊል’ዓቃዒዲ_ወል’መናሒጂ_አስ’ሰለፊየህ.pdf',
        'book_title': 'الأربعون اللتمية في العقائد والمناهج',
        'cover_key': 'arbain_latamiyyah',
    },
    {
        'id': 'ser_urjuzat_miiyyah',
        'categoryId': 'cat_hadith',
        'title_am': 'አል-ኡርጁዘቱል ሚኢይያህ (የታላቁ ነቢይ ﷺ ታሪክ)',
        'title_ar': 'الأرجوزة الميئية في ذكر حال أشرف البرية ﷺ',
        'title_en': "Al-Urjuzat al-Mi'iyyah (Prophetic Biography)",
        'short_title': 'የነቢዩ ﷺ ታሪክ (ኡርጁዛ)',
        'author': 'الإمام ابن أبي العز الحنفي رحمه الله (شرح الشيخ اللتمي)',
        'pdf_filename': 'متن_الأرجوزة_الميئية_في_ذكر_حال_أشرف_البرية_الشيخ_علي_بن_أبي_العز.pdf',
        'book_title': 'متن الأرجوزة الميئية',
        'cover_key': 'urjuzat_miiyyah',
    },
    {
        'id': 'ser_shurut_salah',
        'categoryId': 'cat_fiqh',
        'title_am': 'ሹሩጡ ሶላት ወአርካኑሃ ወዋጂባቱሃ (የሶላት መስፈርቶች)',
        'title_ar': 'شروط الصلاة وأركانها وواجباتها للإمام محمد بن عبد الوهاب',
        'title_en': 'Conditions, Pillars & Obligations of Salah',
        'short_title': 'ሹሩጡ ሶላት ወአርካኑሃ',
        'author': 'الإمام محمد بن عبد الوهاب رحمه الله (شرح الشيخ اللتمي)',
        'pdf_filename': 'الدروس المهمة لعامة الأمة.pdf',
        'book_title': 'شروط الصلاة وأركانها وواجباتها',
        'cover_key': 'shurut_salah',
    },
    {
        'id': 'ser_bulugh_maram_siyam',
        'categoryId': 'cat_fiqh',
        'title_am': 'ኪታቡስ-ሲያም ሚን ቡሉጊል መራም (የፆም ድንጋጌዎች)',
        'title_ar': 'كتاب الصيام من بلوغ المرام للحافظ ابن حجر',
        'title_en': 'Kitab as-Siyam min Bulugh al-Maram',
        'short_title': 'ኪታቡስ-ሲያም',
        'author': 'الحافظ ابن حجر العسقلاني (شرح الشيخ اللتمي)',
        'pdf_filename': 'بلوغ المرام من أدلة الأحكام.pdf',
        'book_title': 'بلوغ المرام من أدلة الأحكام',
        'cover_key': 'bulugh_maram',
    },
    {
        'id': 'ser_fatawa_series',
        'categoryId': 'cat_fiqh',
        'title_am': 'አል-ፈታዋ (ተከታታይ የጥያቄና መልስ መድረኮች)',
        'title_ar': 'سلسلة الفتاوى والأسئلة الفقهية والمنهجية',
        'title_en': 'Al-Fatwa (Islamic Rulings Q&A Collection)',
        'short_title': 'አል-ፈታዋ',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'ለሐጅና ዑምራ ፈላጊዎች ግልፅ ጎዳና.pdf',
        'book_title': 'የፈታዋና የአሕካም መድረክ',
        'cover_key': 'fatawa_series',
    },
    {
        'id': 'ser_hadi_arwah',
        'categoryId': 'cat_tazkiyah',
        'title_am': 'ሓዲል አርዋሕ ኢላ ቢላዲል አፍራሕ (ኢብኑል ቀይም)',
        'title_ar': 'حادي الأرواح إلى بلاد الأفراح لابن القيم',
        'title_en': 'Hadi al-Arwah (Ibn al-Qayyim)',
        'short_title': 'ሓዲል አርዋሕ',
        'author': 'الإمام ابن قيم الجوزية رحمه الله (شرح الشيخ اللتمي)',
        'pdf_filename': 'حادي_الأرواح_إلى_بلاد_الأفراح_ط_الرسالة_.pdf',
        'book_title': 'كتاب حادي الأرواح إلى بلاد الأفراح',
        'cover_key': 'hadi_arwah',
    },
    {
        'id': 'ser_akhirah_jannah',
        'categoryId': 'cat_tazkiyah',
        'title_am': 'የዱንያና የአኼራ ጉዞ (ተዝኪያ፣ ሞት፣ ቀብርና ጀነት)',
        'title_ar': 'الرقائق والتزكية وذكر الدار الآخرة',
        'title_en': 'Heart-Softeners & Journey to the Hereafter',
        'short_title': 'ተዝኪያና አኼራ',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'النصيحة العطرة .pdf',
        'book_title': 'النصيحة العطرة (ወርቃማ ምክር)',
        'cover_key': 'akhirah_jannah',
    },
    {
        'id': 'ser_ramadan_siyam',
        'categoryId': 'cat_occasions',
        'title_am': 'የረመዷን ወር፣ ፆም፣ ዘካና የዒድ ትምህርቶች',
        'title_ar': 'دروس شهر رمضان والصيام والزكاة والأعياد',
        'title_en': 'Ramadan, Fasting, Zakat & Seasons Series',
        'short_title': 'የረመዷን ትምህርቶች',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'وظائف شهر رمضان.pdf',
        'book_title': 'وظائف شهر رمضان المبارك',
        'cover_key': 'ramadan_siyam',
    },
    {
        'id': 'ser_debre_birhan',
        'categoryId': 'cat_muhadara',
        'title_am': 'ተከታታይ ታላላቅ ሙሓደራዎችና የዳዕዋ ኮርሶች',
        'title_ar': 'المحاضرات العامة والدورات الدعوية المتسلسلة',
        'title_en': 'Curated Multi-Part Lectures & Dawa Courses',
        'short_title': 'ተከታታይ ሙሓደራዎች',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': 'ለሐጅና ዑምራ ፈላጊዎች ግልፅ ጎዳና.pdf',
        'book_title': 'ለሐጅና ዑምራ ፈላጊዎች ግልፅ ጎዳና',
        'cover_key': 'debre_birhan',
    },
    {
        'id': 'ser_silte_dawa',
        'categoryId': 'cat_silte',
        'title_am': 'የስልጢኛ ደዕዋዎችና ምክሮች (ሐጂስ ሸዠ በስልጥኛይ አፍ)',
        'title_ar': 'سلسلة المواعظ والتوجيهات بلغة السلتي (ሐጂስ ሸዠ)',
        'title_en': "Silt'e Islamic Lectures & Dawa",
        'short_title': 'ሐጂስ ሸዠ',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'pdf_filename': None,
        'book_title': None,
        'cover_key': 'silte_dawa',
    },
]

SERIES_BY_ID = {s['id']: s for s in GENUINE_SERIES}

TAFSIR_QURAN_SURAHS = {
    2910: ('ሱረቱ አን-ናስ (سورة الناس)', 1),
    2913: ('ሱረቱ አል-ፈለቅ (سورة الفلق)', 2),
    2930: ('ሱረቱ አል-ኢኽላስ (سورة الإخلاص)', 3),
    2933: ('ሱረቱ አል-መሰድ (سورة المسد)', 4),
    2953: ('ሱረቱ አን-ነስር (سورة النصر)', 5),
    2957: ('ሱረቱ አል-ካፊሩን (سورة الكافرون)', 6),
    2976: ('ሱረቱ አል-ከውሰር (سورة الكوثر)', 7),
    2978: ('ሱረቱ አል-ማዑን (سورة الماعون)', 8),
}

TAFSIR_SURAH_LESSONS = {
    1724: ('ሱረቱል ፋቲሐ (ሙሉ ማብራሪያ)', 1),
    2133: ('ሱረቱል ፋቲሐ (ሙሉ ማብራሪያ)', 1),
    1552: ('ከሱረቱ ዩኑስ — አምባገነኑ ፊርዐውን', 2),
    2458: ('ተፍሲር ሱረቱ መርየም', 3),
    2457: ('ከሱረቱ ጠሃ — የነቢዩላህ ሙሳ ታሪክ', 4),
    2456: ('ተፍሲር ሱረቱ አል-ቀሰስ (ክፍል 1)', 5),
    2359: ('ቆይታ ከሱረቱ ኑሕ ጋር', 6),
    1836: ('ከሱረቱ አስ-ሷፋት (62–74) — የዘቁም ዛፍ', 7),
    1783: ('ከሱረቱ አስ-ሷፋት — ነቢዩላህ ኢብራሂምና ጣዖቶች', 8),
    1864: ('ከሱረቱ ሷድ — የነቢዩላህ አዩብ ትዕግስት', 9),
    1721: ('ከሱረቱ አዝ-ዙኽሩፍ — وَنَادَوْا يَا مَالِكُ', 10),
    1814: ('ከሱረቱ አር-ረሕማን — የቁርኣን ሙሽራ', 11),
    2026: ('ዒሳ (عليه السلام) በኢስላም ሚዛን (ክፍል 1)', 12),
    2029: ('ዒሳ (عليه السلام) በኢስላም ሚዛን (ክፍል 2)', 13),
    2034: ('ዒሳ (ዐለይሂ ሰላም) በኢስላም ሚዛን (ክፍል 3)', 14),
    2482: ('የነቢዩላህ ሱለይማን (ዐለይሂ ሰላም) ታሪክና ጉንዳኗ', 15),
    1837: ('ነቢዩላህ ኑሕ (ዐለይሂ ሰላም) ከሱረቱ ሷፋት', 16),
}

SULLAM_MSG_PARTS = {
    1580: 1,
    1581: 2,
    1582: 3,
    1583: 4,
    1584: 5,
    1585: 6,
}

def extract_part_number(text, fname):
    nf = normalize_digits(fname)
    nt = normalize_digits(text)

    m_fn_paren = re.search(r'(?:❪\s*(\d{1,3})\s*❫|❨\s*(\d{1,3})\s*❩|\(\s*(\d{1,3})\s*\))', nf)
    if m_fn_paren:
        return int(m_fn_paren.group(1) or m_fn_paren.group(2) or m_fn_paren.group(3))

    m_fn = re.search(r'^[_\s]*(\d{1,3})(?=[_\s\D])', nf)
    if m_fn:
        return int(m_fn.group(1))

    m_mid = re.search(r'(?:ክፍል|ኮርስ|ከ|_|-)(\d{1,2})(?=_audio|\.|$)', nf, re.I)
    if m_mid:
        return int(m_mid.group(1))
    m_trail = re.search(r'(?<!\d)(\d{1,2})\.(?:mp3|m4a|ogg|amr|opus)$', nf, re.I)
    if m_trail:
        return int(m_trail.group(1))

    circ = {'①': 1, '②': 2, '③': 3, '④': 4, '⑤': 5, '⑥': 6, '⑦': 7, '⑧': 8, '⑨': 9, '⑩': 10,
            '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5}
    for ch, val in circ.items():
        if ch in fname:
            return val

    part_match = re.search(
        r'(?:ክፍል|ደርስ\s*ክፍል|ኮርስ\s*ክፍል|الدرس)\s*[-_:：(\[]*\s*([0-9]+|መግቢያ|አንድ|ሁለት|ሦስት|ሶስት|አራት|አምስት|ስድስት|ሰባት|ስምንት|ዘጠኝ|አስር|የመጨረሻ)',
        nt
    )
    if part_match:
        word_to_num = {
            'መግቢያ': 1, 'አንድ': 1, 'ሁለት': 2, 'ሦስት': 3, 'ሶስት': 3, 'አራት': 4,
            'አምስት': 5, 'ስድስት': 6, 'ሰባት': 7, 'ስምንት': 8, 'ዘጠኝ': 9, 'አስር': 10
        }
        raw_p = part_match.group(1)
        if raw_p in word_to_num:
            return word_to_num[raw_p]
        if raw_p.isdigit():
            return int(raw_p)

    return None

def determine_category(mid, text, fname, chosen_series):
    if chosen_series:
        return chosen_series['categoryId']

    comb = f"{text} {fname}".lower()

    if any(k in comb for k in ['የጁሙዓህ ኹጥባ', 'የጁሙዓ ኹጥባ', 'የጁማዓ ኹጥባ', 'የጁሙዐ ኹጥባ', 'خطبة الجمعة']) or (
        ('ኹጥባ' in comb or 'خطبة' in comb) and not ('ሙሐደራ' in comb or 'ሙሓደራ' in comb)
    ):
        return 'cat_khutbah'

    if any(k in comb for k in ['አል-ፈታዋ', 'ፈታዋ', 'የፈትዋ ቁጥር', 'ፈትዋ ቁጥር', 'ጥያቄና መልስ', 'ፈትዋ']) or 'fattawas' in comb:
        return 'cat_fiqh'

    if any(k in comb for k in ['ስልጥኛ', 'ስልጢኛ', 'ሲልጥኛ', 'ሐጂስ ሸዠ', 'ቦሎቾ', 'ሆሽትለኜ', 'ቲጪማት']):
        return 'cat_silte'

    if any(k in comb for k in ['ተፍሲረል ቁርኣን', 'ተፍሲር ሱረቱ', 'وقفات مع سورة']):
        return 'cat_tafsir'

    if any(k in comb for k in ['#አዲስ_ሙሐደራ', 'አዲስ ሙሐደራ', 'አዲስ ሙሓደራ', 'ሙሐደራ', 'ሙሓደራ', 'መውዒዛ', 'የዳዕዋ ፕሮግራም', 'محاضرة']):
        return 'cat_muhadara'

    if any(k in comb for k in ['ተመዩዕ', 'ሙመይዓ', 'ረድ', 'ኢብኑ ሙነወር', 'ማስጠንቀቂያ', 'መረጃዎች']):
        return 'cat_manhaj'

    if any(k in comb for k in ['ረመዷን', 'የረመዷን', 'ፆም', 'ዘካ', 'ዒድ']):
        return 'cat_occasions'

    if any(k in comb for k in ['ተዝኪያ', 'ልብ አራሽ', 'ቀብር', 'ጀነት', 'እሳት', 'ሞት', 'ተቅዋ', 'ዚክር']):
        return 'cat_tazkiyah'

    if any(k in comb for k in ['ተውሒድ', 'ዐቂዳ', 'ሽርክ', 'ኢባዳ']):
        return 'cat_aqeedah'

    if any(k in comb for k in ['ሐዲስ', 'አርበዒን', 'ለተሚይያህ', 'ቡኻሪ', 'ሙስሊም']):
        return 'cat_hadith'

    return 'cat_muhadara'

def match_genuine_series(mid, text, fname):
    comb = f"{fname} {text}"

    if mid in TAFSIR_QURAN_SURAHS:
        return SERIES_BY_ID['ser_tafsir_quran'], TAFSIR_QURAN_SURAHS[mid][1]
    if mid in TAFSIR_SURAH_LESSONS:
        return SERIES_BY_ID['ser_tafsir_surahs'], TAFSIR_SURAH_LESSONS[mid][1]
    if mid in SULLAM_MSG_PARTS:
        return SERIES_BY_ID['ser_sullam_wusul'], SULLAM_MSG_PARTS[mid]
    if re.search(r'آلاءُ_الله|آلاء الله|ኣላኡላህ', comb, re.I):
        return SERIES_BY_ID['ser_alaa_allah'], extract_part_number(text, fname)
    if mid in (2806, 2807, 2808, 2810, 2811, 2812, 2815, 2816, 2817):
        return SERIES_BY_ID['ser_haqq_awkad'], extract_part_number(text, fname)
    if mid in (2135, 2137, 2138, 2139, 2500, 2501):
        course_parts = {2135: 1, 2137: 2, 2138: 3, 2139: 4, 2500: 5, 2501: 6}
        return SERIES_BY_ID['ser_haqq_awkad_course'], course_parts[mid]
    if re.search(r'qewelul|ቀውሉል ሙፊድ|القول المفيد', comb, re.I):
        return SERIES_BY_ID['ser_qawlul_mufid'], extract_part_number(text, fname)
    if re.search(r'كشف_الشبهات|ከሽፉ ሹቡሃት|ከሽፍ ሹቡሃት|كشف الشبهات', comb, re.I):
        return SERIES_BY_ID['ser_kashf_shubuhat'], extract_part_number(text, fname)
    if re.search(r'الإقتصاد في الإعتقاد', comb):
        return SERIES_BY_ID['ser_iqtisad_itiqad'], extract_part_number(text, fname)
    if re.search(r'ዐቂደቱ ሰለፍ አስሓቢል', comb):
        return SERIES_BY_ID['ser_aqidat_salaf'], extract_part_number(text, fname)
    if re.search(r'البَرَهَين_العَتِيدَة|البراهين العتيدة|በራሂኑል ዐቲደህ', comb, re.I):
        return SERIES_BY_ID['ser_barahin'], extract_part_number(text, fname)
    if re.search(r'صِيَانَةُ_السَّلَفِيِّ|صيانة السلفي|ሲያነቱ ሰለፊይ', comb, re.I):
        return SERIES_BY_ID['ser_siyanat_salafi'], extract_part_number(text, fname)
    if re.search(r'إعلام_الدعاة|ኢእላሙ ዱአት', comb):
        return SERIES_BY_ID['ser_ilam_duat'], extract_part_number(text, fname)
    if re.search(r'Irshadul berya|ኢርሻዱል በሪያ', comb, re.I):
        return SERIES_BY_ID['ser_irshad_berya'], extract_part_number(text, fname)
    if fname.lower().endswith('.amr') and 'ajubetil' in fname.lower():
        return SERIES_BY_ID['ser_ajwibat_mufidah_archive'], extract_part_number(text, fname)
    if re.search(r'Ajubetil_Mufida|الأجوبة المفيدة|አጁበቱል ሙፊዳ', comb, re.I):
        return SERIES_BY_ID['ser_ajwibat_mufidah'], extract_part_number(text, fname)
    if re.search(r'الأَربَعُونَ_اللَتَمِية', fname):
        return SERIES_BY_ID['ser_arbain_latamiyyah'], extract_part_number(text, fname)
    if re.search(r'ሸርህአርበዒን|ሸርሁአርበዒን|አርበዒንአልለተሚያ', fname) or (
        re.search(r'አርበዒን አል[_–-]ለተሚያ', text) and mid < 2000
    ):
        p2022 = {
            1562: 1, 1563: 2, 1579: 3, 1600: 5, 1767: 6, 1768: 7,
            1771: 13, 1773: 14, 1774: 15, 1558: 47,
        }
        return SERIES_BY_ID['ser_arbain_latamiyyah_2022'], p2022.get(mid) or extract_part_number(text, fname)
    if re.search(r'የታላቁ ነብይ ታሪክ', fname):
        return SERIES_BY_ID['ser_urjuzat_miiyyah'], extract_part_number(text, fname)
    if re.search(r'شُرُوْطِ_الصَّلَاةِ|ሹሩጡ ሶላቲ', comb):
        return SERIES_BY_ID['ser_shurut_salah'], extract_part_number(text, fname)
    if re.search(r'ኪታቡ ሲያም|ቡሉጊል መራም', comb):
        return SERIES_BY_ID['ser_bulugh_maram_siyam'], extract_part_number(text, fname)
    if re.search(r'حَادِى_الأَروَاح|حَادِي_الأَروَاح|حادي الأرواح|ሓዲል አርዋሕ', comb, re.I):
        return SERIES_BY_ID['ser_hadi_arwah'], extract_part_number(text, fname)
    if re.search(r'ሐጂስ ሸዠ|ስልጥኛይ አፍ|በስልጢኛ|በስልጥኛ|ቲጪማት', comb):
        return SERIES_BY_ID['ser_silte_dawa'], None

    # Bridge ALL multi-part topic courses into rich curated series instead of tiny orphaned lists!
    low_comb = comb.lower()
    if any(k in low_comb for k in ['አል-ፈታዋ', 'የፈትዋ ቁጥር', 'ፈትዋ ቁጥር', 'ፈታዋ', 'ጥያቄና መልስ', 'فتوى']):
        return SERIES_BY_ID['ser_fatawa_series'], None
    if any(k in low_comb for k in ['ኢብኑ ሙነወር', 'ሙመዪዓ', 'ሙመይዓ', 'ተመዩዕ', 'አሕመዲን ጀበል', 'አቡበከር ተክፊር', 'ዐብዱል ከሪም', 'በፈተና ግዜ ሱና', 'ሙብተዲዖች', 'ኸድር ከሚሴ', 'የመንሓጅ ጉዳይ', 'መንሃጅን']):
        return SERIES_BY_ID['ser_rad_mumayyiah'], None
    if any(k in low_comb for k in ['ጋኔንንና_ሰውንም', 'ጋኔንንና ሰውንም', 'ሁሉምለተውሒድ', 'ሁሉም ለተውሒድ', 'የሽርክአደገኝነት', 'የሽርክ አደገኝነት', 'አርካኑል ኢማን', 'አስማእ ወሲፋት', 'ተውሒድና ጾም', 'ሶስቱ የተውሒድ', 'ኢኽዋኖች እነማናቸው', 'አህሉስንናዎች ነፀብራቅ']):
        return SERIES_BY_ID['ser_aqeedah_tawheed'], None
    if any(k in low_comb for k in ['ረመዷን', 'ረመዳን', 'ፆም', 'ዘካ', 'ዒድ', 'ሙሐረም']):
        return SERIES_BY_ID['ser_ramadan_siyam'], None
    if any(k in low_comb for k in ['የጉዷ', 'ጀነትና ፀጋዎቿ', 'እሳት እና የሰው ልጆች', 'ሞት_እና_የቀብር', 'ሞትና ቀብር', 'ተቅዋ', 'ልዩ ምክር', 'ልዩ የሆነ ወሳኝ ምክር', 'ነፍስን ማጥራት', 'መልካም ፍፃሜ']):
        return SERIES_BY_ID['ser_akhirah_jannah'], None
    if any(k in low_comb for k in ['ኢስላም መሽከርከሪያው', 'ጠቅለል ያሉ ምክሮች', 'ሹብሃዎች የሚወገዱበት', 'ስለ ❝ሐጅ', 'አላህ ካዘዛቸው', 'የጎረቤት ሐቅ', 'ሐዒያህ', 'ኢኽዋን', 'ሱፊያህ', 'ሃዳዲያህ', 'ባቡ ነሻጣ', 'ፊትና እና መውጫ']):
        return SERIES_BY_ID['ser_debre_birhan'], None

    return None, None

CURATED_TOPIC_SERIES = {
    'ser_fatawa_series', 'ser_rad_mumayyiah', 'ser_aqeedah_tawheed',
    'ser_ramadan_siyam', 'ser_akhirah_jannah', 'ser_debre_birhan', 'ser_silte_dawa'
}

def extract_clean_real_title(mid, text, fname, chosen_series, part_num):
    if chosen_series and chosen_series['id'] not in CURATED_TOPIC_SERIES:
        sid = chosen_series['id']
        if sid == 'ser_tafsir_quran' and mid in TAFSIR_QURAN_SURAHS:
            sname, p = TAFSIR_QURAN_SURAHS[mid]
            return f"ተፍሲረል ቁርኣን ፦ {sname} (ክፍል {p})"
        if sid == 'ser_tafsir_surahs' and mid in TAFSIR_SURAH_LESSONS:
            return TAFSIR_SURAH_LESSONS[mid][0]
        if sid == 'ser_arbain_latamiyyah_2022':
            if mid == 1562:
                return "አርበዒን አል–ለተሚይያህ (መግቢያ)"
            if mid in (1771, 1773, 1774):
                text_parts = {1771: '8 (13)', 1773: '9 (14)', 1774: '10 (15)'}
                return f"አርበዒን አል–ለተሚይያህ 2022 (ክፍል {text_parts[mid]})"
            return f"አርበዒን አል–ለተሚይያህ 2022 (ክፍል {part_num})"
        if sid == 'ser_haqq_awkad_course':
            loc = 'ሌንጫ ኮርስ' if mid in (2500, 2501) else 'ኢስቲጋሳና ኢስቲዓና'
            return f"ከአል-ሐቁል አውከድ ({loc} - ክፍል {part_num})"
        short = chosen_series['short_title']
        if part_num:
            return f"{short} (ክፍል {part_num})"
        return short

    # Topic-preserving rich title extraction
    is_silte = (chosen_series and chosen_series['id'] == 'ser_silte_dawa')

    m_fatwa = re.search(r'(?:የፈትዋ\s*ቁጥር|ቁጥር)\s*([0-9\u1369-\u1378\u0030-\u0039]+[\d⃣\s]*).*?[\r\n]+(?:[^\r\n]*?[\r\n]+)?([^\r\n⁉️?]+[⁉️?])', text)
    if m_fatwa:
        num = m_fatwa.group(1).replace('⃣', '').strip()
        q = m_fatwa.group(2).strip().strip('🟢🔊▬#- ')
        if len(q) > 4:
            return f"ፈትዋ #{num} ፦ {q[:60]}"

    if 'አል-ፈታዋ' in text:
        m_part = re.search(r'#?ክፍል[_\s]+([^\r\n]+)', text)
        part_str = f" ({m_part.group(1).strip()})" if m_part else ""
        m_q = re.search(r'(?:[1-9]⃣|\([1-9]\)|\d\))\s*([^\r\n⁉️?]+)', text)
        if m_q:
            return f"አል-ፈታዋ{part_str} ፦ {m_q.group(1).strip()[:50]}"
        return f"አል-ፈታዋ{part_str} (ጥያቄና መልስ)"

    for pattern in [
        r'ር[ዕእ]ስ\s*[:፦-]\s*❝?([^❞\r\n]+)❝?',
        r'ር[ዕእ]ስ\s*[:፦-]\s*👇+\s*#?❝?([^❞\r\n]+)❝?',
        r'ር[ዕእ]ስ\s*👇+\s*#?❝?([^❞\r\n]+)❝?',
        r'ር[ዕእ]ስ\s*[:፦-]\s*«?([^»\r\n]+)«?',
        r'ዱም\s*[:፦-]\s*[“❝]?([^”❞\r\n]+)[”❞]?'
    ]:
        m = re.search(pattern, text)
        if m:
            clean = m.group(1).strip().strip('"\'«»#').replace('👇', '').replace('።', '').strip()
            if 3 < len(clean) < 85:
                return f"ሐጂስ ሸዠ ፦ {clean}" if is_silte else clean

    if any(k in text for k in ['ኹጥባ', 'خطبة الجمعة', 'የጁሙዓህ ኹጥባ', 'የጁሙዓ ኹጥባ']):
        m_topic = re.search(r'ስለ\s*❝?#?([^❞\r\n]+)❝?', text)
        if m_topic:
            topic = m_topic.group(1).strip().strip('"\'#')
            return f"የጁሙዓህ ኹጥባ ፦ ስለ {topic}"
        m_loc = re.search(r'በ([^\r\n]+መስጂድ[^\r\n]*)', text)
        if m_loc:
            return f"የጁሙዓህ ኹጥባ ፦ {m_loc.group(1).strip()[:45]}"
        return "የጁሙዓህ ኹጥባ (የቀጥታ ስርጭት)"

    m_quote = re.search(r'[❝«“]([^❞»”\r\n]{4,75})[❞»”]', text)
    if m_quote:
        clean_q = m_quote.group(1).strip().strip('#')
        return f"ሐጂስ ሸዠ ፦ {clean_q}" if is_silte else clean_q

    lines = [l.strip() for l in text.split('\n') if l.strip()]
    ignore_prefixes = [
        '👆', '📌', '🎙', '🔶', '🎧', 'መጠን', 'ደቂቃ', 'አዲስ', 'ተለቀቀ', 'እነሆ', 'ጥያቄዎቹ', 'ይደመጡ',
        'ሊንኩን', 'ሼር', 'በቴሌግራም', 'ቻናል', 'አስደሳች', 'ይድረሳችሁ', 'በድጋሚ', 'ደዋቢጡ', 'በውስጡ',
        'በደቡብ', 'በኦሮሚያ', 'በአዲስ', 'http'
    ]
    for line in lines:
        cleaned = re.sub(r'^[🎙️🎤🎧🔊👉#✅🟢📍★彡\s\d⃣\(\)\[\]❨❩።፦=-]+', '', line).strip()
        cleaned = re.sub(r'[|!⁉️★彡።፦=-]+$', '', cleaned).strip()
        cleaned = re.sub(r'#', '', cleaned).strip()
        cleaned = re.sub(r'[።\.\-_=]{2,}', '', cleaned).strip()
        if 6 <= len(cleaned) <= 85 and not any(cleaned.startswith(p) for p in ignore_prefixes):
            return f"ሐጂስ ሸዠ ፦ {cleaned}" if is_silte else cleaned

    fn = re.sub(r'\.(mp3|m4a|ogg|opus|amr)$', '', fname, flags=re.I)
    fn = fn.replace('files/', '').replace('_', ' ').replace('#', '').strip()
    fn = re.sub(r'^\d+[\s._-]*', '', fn).strip()
    fn = re.sub(r'[።\.\-_=]{2,}', '', fn).strip()
    if len(fn) > 4:
        return f"ሐጂስ ሸዠ ፦ {fn[:70]}" if is_silte else fn[:80]

    return "የሸይኽ ዐብዱልሐሚድ አል-ለተሚይ ደርስ"

def match_lesson_pdf(mid, text, fname, chosen_series):
    # 1. Explicit t.me/abdulham/<pdf_id> in post text
    for m_link in re.findall(r't\.me/abdulham/(\d+)', text):
        lid = int(m_link)
        if lid in pdf_by_msg_id:
            return pdf_by_msg_id[lid]

    # 2. Parent series PDF
    if chosen_series and chosen_series.get('pdf_filename'):
        pf = chosen_series['pdf_filename']
        if pf in pdf_catalog:
            return pdf_catalog[pf]

    # 3. Smart topic PDF match
    comb = f"{fname} {text}".lower()
    if any(k in comb for k in ['ሐጅ', 'ዑምራ']):
        return pdf_catalog.get('ለሐጅና ዑምራ ፈላጊዎች ግልፅ ጎዳና.pdf')
    if any(k in comb for k in ['ኸድር', 'ከሚሴ']):
        return pdf_catalog.get('الرد_على_خضر_في_الجرح_المفسر_تم_الحفظ_تلقائيًا_تم_الحفظ_تلقائيًا.pdf')
    if 'ሙሀመድ ሰዒድ' in comb or 'ሙሐመድ ሰዒድ' in comb:
        return pdf_catalog.get('4_5814355540813286555.pdf')
    if 'መውሊድ' in comb:
        return pdf_catalog.get('_مطوية_بعنوان_حكم_الإحتفال_بالمولد_النبوي_شيخ_ابن_باز.pdf')
    if 'ዘረኝነት' in comb:
        return pdf_catalog.get('የተወቀሰው የጃሂሊየህ ዘረኝነት.pdf')
    if 'አህባሽ' in comb:
        return pdf_catalog.get('4_5924783938881980947.pdf')
    if any(k in comb for k in ['ረመዷን', 'ረመዳን', 'ፆም']):
        return pdf_catalog.get('وظائف شهر رمضان.pdf')
    if any(k in comb for k in ['ተውሒድ', 'ዐቂዳ']):
        return pdf_catalog.get('የዓቂዳ ምንጮቻችን.pdf')
    return None

# Pass 1: collect playable local audio messages and deduplicate
raw_audios = []
skipped_missing = 0
for m in messages:
    if not is_audio_msg(m):
        continue
    disk_path = resolve_disk_file(m.get('file', ''))
    if not disk_path or not os.path.exists(disk_path):
        skipped_missing += 1
        continue
    fsize = os.path.getsize(disk_path)
    dur = m.get('duration_seconds', 1800)
    text = m.get('text', '')
    if isinstance(text, list):
        text = "".join([x if isinstance(x, str) else x.get('text', '') for x in text])
    text = text.strip()
    raw_audios.append((m, disk_path, fsize, dur, text))

best_by_sig = {}
deduped_entries = []
for entry in raw_audios:
    m, disk_path, fsize, dur, text = entry
    mid = m.get('id')
    if fsize > 30000:
        sig = (fsize, dur)
        if sig in best_by_sig:
            prev = best_by_sig[sig]
            prev_mid = prev[0].get('id')
            if mid in SULLAM_MSG_PARTS or (prev_mid not in SULLAM_MSG_PARTS and len(text) > len(prev[4]) + 15):
                best_by_sig[sig] = entry
        else:
            best_by_sig[sig] = entry
    else:
        deduped_entries.append(entry)

unique_entries = list(best_by_sig.values()) + deduped_entries
unique_entries.sort(key=lambda x: x[0].get('id', 0))

lessons_list = []
curated_counters = {}

for m, disk_path, fsize, dur, text in unique_entries:
    mid = m.get('id')
    fname = os.path.basename(disk_path)
    date_str = m.get('date', '').split('T')[0] or '2026-11-20'

    chosen_s, part_num = match_genuine_series(mid, text, fname)
    category_id = determine_category(mid, text, fname, chosen_s)

    series_id = chosen_s['id'] if chosen_s else None
    if series_id in CURATED_TOPIC_SERIES:
        curated_counters[series_id] = curated_counters.get(series_id, 0) + 1
        part_num = curated_counters[series_id]

    real_title = extract_clean_real_title(mid, text, fname, chosen_s, part_num)
    size_mb = round(fsize / (1024 * 1024), 1) if fsize else 12.0

    matched_pdf = match_lesson_pdf(mid, text, fname, chosen_s)
    book_title = (
        (chosen_s['book_title'] if chosen_s and chosen_s.get('book_title') else None)
        or (matched_pdf['title_am'] if matched_pdf else None)
    )
    pdf_url = matched_pdf['pdf_url'] if matched_pdf else None
    pdf_tg_url = matched_pdf['telegram_url'] if matched_pdf else None

    full_blog = text if len(text) >= 10 else (
        f"🎙️ {real_title}\n"
        f"📚 ተከታታይ ርዕስ: {chosen_s['title_am'] if chosen_s else real_title}\n"
        f"✍️ መምህር: የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ\n"
        f"📅 ቀን: {date_str}\n"
        f"🔗 ምንጭ: @abdulham (Telegram #{mid})"
    )

    lessons_list.append({
        "id": f"les_{mid}",
        "seriesId": series_id,
        "categoryId": category_id,
        "part": part_num,
        "title_am": real_title,
        "title_ar": real_title,
        "title_en": real_title,
        "speaker": "የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ",
        "audio_url": f"{PROXY_BASE}/stream?msg_id={mid}",
        "telegram_url": f"https://t.me/abdulham/{mid}",
        "telegram_msg_id": mid,
        "file_name": fname,
        "book_title": book_title,
        "book_ref": f"{chosen_s['short_title']} - ክፍል {part_num}" if chosen_s and part_num else (matched_pdf['filename'] if matched_pdf else f"Telegram Post #{mid}"),
        "book_pdf_url": pdf_url,
        "book_pdf_telegram_url": pdf_tg_url,
        "matn_text": full_blog,
        "cover_key": chosen_s['cover_key'] if chosen_s else None,
        "duration_sec": dur,
        "size_mb": size_mb,
        "published_at": date_str,
        "telegram_text": full_blog[:300]
    })

lessons_list.sort(key=lambda l: l['telegram_msg_id'], reverse=True)
print(f"Constructed {len(lessons_list)} genuine unique lessons!")

CAT_DEFINITIONS = [
    {"id": "cat_aqeedah", "name_am": "ዐቂዳና ተውሒድ (Aqeedah)", "name_ar": "العقيدة والتوحيد", "name_en": "Aqeedah & Creed", "icon": "shield-checkmark", "color": "#0D9488"},
    {"id": "cat_manhaj", "name_am": "መንሀጅና ረድዶች (Manhaj)", "name_ar": "المنهج والردود السلفية", "name_en": "Manhaj & Methodology", "icon": "compass", "color": "#4F46E5"},
    {"id": "cat_tafsir", "name_am": "ተፍሲረል ቁርዓን (Tafsir)", "name_ar": "تفسير القرآن الكريم", "name_en": "Quran & Tafsir", "icon": "book", "color": "#059669"},
    {"id": "cat_hadith", "name_am": "ሐዲሥና ሸርሆቹ (Hadith)", "name_ar": "الحديث النبوي وشروحه", "name_en": "Hadith Sciences", "icon": "chatbubble-ellipses", "color": "#D97706"},
    {"id": "cat_fiqh", "name_am": "ፈታዋና ፊቅህ (Fiqh & Fatwa)", "name_ar": "الفتاوى والأحكام الفقهية", "name_en": "Fiqh & Rulings", "icon": "scale", "color": "#2563EB"},
    {"id": "cat_khutbah", "name_am": "የጁሙዓህ ኹጥባዎች (Khutbah)", "name_ar": "خطب الجمعة والمواعظ", "name_en": "Friday Sermons", "icon": "megaphone", "color": "#DC2626"},
    {"id": "cat_silte", "name_am": "የስልጢኛ ደዕዋ (Silt'e Dawa)", "name_ar": "مواعظ بلغة السلتي (ሐጂስ ሸዠ)", "name_en": "Silt'e Dawa & Advice", "icon": "language", "color": "#0284C7"},
    {"id": "cat_tazkiyah", "name_am": "ተዝኪያና ልብ አራሽ (Tazkiyah)", "name_ar": "التزكية والرقائق والجنة", "name_en": "Heart-Softening", "icon": "heart", "color": "#E11D48"},
    {"id": "cat_occasions", "name_am": "ረመዷንና ወቅታዊ (Ramadan & Occasions)", "name_ar": "رمضان والمناسبات الشرعية", "name_en": "Ramadan & Seasons", "icon": "calendar", "color": "#7C3AED"},
    {"id": "cat_muhadara", "name_am": "አጠቃላይ ሙሓደራዎች (Lectures)", "name_ar": "المحاضرات العامة والندوات", "name_en": "General Lectures", "icon": "mic", "color": "#0F766E"},
]

cat_counts = {}
for l in lessons_list:
    cat_counts[l['categoryId']] = cat_counts.get(l['categoryId'], 0) + 1

categories_output = [{**c, "itemCount": cat_counts.get(c['id'], 0)} for c in CAT_DEFINITIONS]

series_counts = {}
for l in lessons_list:
    if l['seriesId']:
        series_counts[l['seriesId']] = series_counts.get(l['seriesId'], 0) + 1

series_output = []
for s in GENUINE_SERIES:
    cnt = series_counts.get(s['id'], 0)
    if cnt == 0:
        continue
    pdf_f = s.get('pdf_filename')
    pdf_info = pdf_catalog.get(pdf_f) if pdf_f else None
    series_output.append({
        "id": s['id'],
        "categoryId": s['categoryId'],
        "title_am": s['title_am'],
        "title_ar": s['title_ar'],
        "title_en": s['title_en'],
        "author": s['author'],
        "book_title": s['book_title'],
        "cover_key": s['cover_key'],
        "book_pdf_url": pdf_info['pdf_url'] if pdf_info else None,
        "book_pdf_telegram_url": pdf_info['telegram_url'] if pdf_info else None,
        "total_parts": cnt,
        "description_am": f"በሸይኽ ዐብዱልሐሚድ አል–ለተሚይ የተሰጠ ተከታታይ ደርስ። አጠቃላይ {cnt} ክፍሎች።",
        "description_ar": f"شرح الشيخ عبد الحميد اللتمي حفظه الله. عدد الدروس {cnt} درساً.",
        "description_en": f"Comprehensive series by Shaykh Abdulhamid Latamo. Total {cnt} lessons."
    })

sheikh_info = {
    "name_am": "የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ የትምህርቶች ቻናል",
    "name_ar": "قناة دروس فضيلة الشيخ عبد الحميد اللتمي حفظه الله",
    "name_en": "Lessons of Shaykh Abdulhamid Latamo",
    "bio_am": "የሱናና የተውሂድ አስተማሪ፣ የበርካታ ኪታቦች ሻሪህና ደራሲ። በለተሞ መርከዝ የተሰጡ ትምህርቶችና ፈታዋዎች።",
    "bio_ar": "الداعية السلفي الإثيوبي، مدرس العقيدة والحديث والتفسير بمركز لتمو، حفظه الله ورعاه.",
    "telegram_channel": "@abdulham",
    "telegram_url": "https://t.me/abdulham",
    "subscribers": "27,343+",
    "total_lessons": len(lessons_list),
    "total_series": len(series_output),
    "total_categories": len(categories_output),
    "total_pdfs": len(pdfs_list)
}

audio_by_mid = {}
for m_entry, disk_path, fsize, dur, m_text in unique_entries:
    audio_by_mid[m_entry.get('id')] = (m_entry, disk_path, fsize, dur, m_text)

# Also index raw audio messages on disk in case a duplicate signature wasn't in best_by_sig
raw_audio_by_mid = {}
for m in messages:
    if m.get('type') == 'message' and is_audio_msg(m):
        dp = resolve_disk_file(m.get('file'))
        if dp and os.path.exists(dp):
            t_raw = m.get('text', '')
            if isinstance(t_raw, list):
                t_raw = "".join([x if isinstance(x, str) else x.get('text', '') for x in t_raw])
            raw_audio_by_mid[m.get('id')] = (
                m,
                dp,
                os.path.getsize(dp),
                m.get('duration_seconds') or 420,
                t_raw.strip()
            )

def get_msg_text(m):
    t = m.get('text', '')
    if isinstance(t, list):
        t = "".join([x if isinstance(x, str) else x.get('text', '') for x in t])
    return t.strip()

def classify_fatwa_category(comb_text):
    c = comb_text.lower()
    if any(k in c for k in ['ተውሒድ', 'ዐቂዳ', 'አቂዳ', 'መንሐጅ', 'መንሀጅ', 'ሽርክ', 'ተክፊር', 'ሙመይዓ', 'አህባሽ', 'ሱፊ', 'ዐርሽ', 'ስፋት', 'ቀደር', 'ኢማን']):
        return 'ዐቂዳና መንሐጅ (Aqeedah & Manhaj)'
    if any(k in c for k in ['ጋብቻ', 'ኒካሕ', 'ኒካህ', 'ፍቺ', 'ሴቶች', 'ወሊድ', 'ሐይድ', 'ቤተሰብ', 'እናት', 'ልጅ']):
        return 'ቤተሰብና የሴቶች ፊቅህ (Family & Social)'
    if any(k in c for k in ['ሶላት', 'ሰላት', 'ውዱእ', 'ጾም', 'ረመዷን', 'ዘካ', 'ሐጅ', 'ዑምራ', 'ጁሙዓ', 'ዱዓ', 'ቁርኣን', 'ሀላል', 'ሐራም']):
        return 'ፊቅህና ኢባዳ (Fiqh & Worship)'
    return 'የአል–ፈታዋ መድረክ (Al-Fatwa Q&A)'

def extract_fatwa_question_title(text, fname=""):
    skip_starts = (
        '👆', '👇', '📌', '🎧', '🎙', '🔶', 'መጠን', 'ደቂቃ', '≡', 'http', 't.me', '🌐',
        'ከ 1ሜ', 'ከ 1 mb', 'እነሆ', 'ጥያቄዎቹ', 'እንዲህ የሚሉ', 'እንዲህ ይላል', 'telegram.me'
    )
    # Prefer an explicit numbered question inside the post
    for m_q in re.finditer(
        r'(?:[1-9]⃣|❨[1-9]❩|\([1-9]\)|[1-9]\)|❓|ጥያቄ(?:ው)?\s*[:፦])\s*([^\r\n]+)',
        text
    ):
        q = re.sub(r'[👇🟢🔊🔶📌🎙️🎧#]+', '', m_q.group(1)).strip().strip('፦:- ')
        ql = q.lower()
        if len(q) >= 8 and 'http' not in ql and 't.me/' not in ql and not ql.startswith(skip_starts):
            part_m = re.search(r'(?:#?ክፍል[_\s]*([^\r\n]+))', text)
            if part_m and 'ክፍል' not in q:
                p_clean = part_m.group(1).replace('_', ' ').strip()[:18]
                return f"አል-ፈታዋ ({p_clean}) ፦ {q[:95]}"
            return q[:115]

    # Try quoted headline
    for m_quote in re.finditer(r'[❝«“]([^❞»”\r\n]{8,100})[❞»”]', text):
        q = m_quote.group(1).replace('#', '').strip()
        if q and 'http' not in q.lower() and 't.me/' not in q.lower():
            return q[:115]

    # Try meaningful non-boilerplate line
    for line in text.split('\n'):
        cl = re.sub(r'^[🎙️🎤🎧🔊👉👇#✅🟢📍🔶☑️➡️\s=*_-]+', '', line).strip()
        cll = cl.lower()
        if len(cl) >= 8 and 'http' not in cll and 't.me/' not in cll and not cll.startswith(skip_starts):
            return cl[:115]

    # Fallback to cleaned filename
    fn = re.sub(r'\.(mp3|m4a|ogg|opus|amr)$', '', fname or '', flags=re.I)
    fn = fn.replace('_', ' ').replace('#', '').strip()
    if len(fn) > 4:
        return fn[:110]
    return "የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ ፈትዋ"

def is_fatwa_post(text, fname=""):
    comb = f"{text} {fname}"
    return (
        any(k in comb for k in ['ፈትዋ', 'ፈታዋ', 'ጥያቄና መልስ', 'فتوى', 'الفتاوى', 'أسئلة', 'ጥያቄው', 'ጥያቄዎቹ'])
        or ('ጥያቄ' in comb and 'መልስ' in comb)
    )

fatwas_by_key = {}
fatwas_list = []

# Pass 1: Extract every Fatwa with direct audio recording
for mid, (m, disk_path, fsize, dur, text) in sorted(audio_by_mid.items()):
    fname = os.path.basename(disk_path)
    if not is_fatwa_post(text, fname):
        continue
    date_str = (m.get('date') or '').split('T')[0] or '2026-11-20'
    q_title = extract_fatwa_question_title(text, fname)
    body = text if len(text) >= 15 else (
        f"🎙️ {q_title}\n"
        f"👤 መልስ ሰጪ፦ የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ (ሐፊዘሁሏህ)\n"
        f"⏱️ ርዝመት፦ {round((dur or 120) / 60, 1)} ደቂቃ • 🔗 t.me/abdulham/{mid}"
    )
    size_mb = round(fsize / (1024 * 1024), 1) if fsize else 2.0
    cat_name = classify_fatwa_category(f"{text} {fname}")
    entry = {
        'id': f"fat_{mid}",
        'question_am': q_title,
        'question_ar': q_title,
        'question_en': q_title,
        'answer_am': body[:1600],
        'answer_ar': body[:1600],
        'answer_en': body[:1600],
        'scholar': 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
        'category': cat_name,
        'categoryName': cat_name,
        'telegram_msg_id': mid,
        'audio_msg_id': mid,
        'answer_audio_url': f"{PROXY_BASE}/stream?msg_id={mid}",
        'duration_sec': dur or 300,
        'size_mb': size_mb,
        'matn_text': body,
        'published_at': date_str,
    }
    fatwas_by_key[f"audio_{mid}"] = entry

# Pass 2: Pair text-only Fatwa Q&A posts with their corresponding audio message (t.me link or adjacent ±2 msgs)
for m in messages:
    mid = m.get('id')
    text = get_msg_text(m)
    if m.get('media_type') is None and m.get('type') == 'message' and len(text) > 30:
        if not is_fatwa_post(text):
            continue
        date_str = (m.get('date') or '').split('T')[0] or '2026-11-20'
        linked_audio_mid = None
        for m_link in re.findall(r't\.me/abdulham/(\d+)', text):
            lid = int(m_link)
            if lid in raw_audio_by_mid:
                linked_audio_mid = lid
                break
        if linked_audio_mid is None:
            for offset in (-1, 1, -2, 2):
                cand = mid + offset
                if cand in raw_audio_by_mid:
                    cand_text = raw_audio_by_mid[cand][4]
                    cand_fn = os.path.basename(raw_audio_by_mid[cand][1])
                    if is_fatwa_post(cand_text, cand_fn) or abs(offset) == 1:
                        linked_audio_mid = cand
                        break

        if linked_audio_mid is not None:
            # Find existing fatwa entry for this audio or canonical signature
            existing_key = f"audio_{linked_audio_mid}"
            if existing_key in fatwas_by_key:
                # Enrich answer text if the companion text post has fuller Q&A text
                if len(text) > len(fatwas_by_key[existing_key]['answer_am']):
                    fatwas_by_key[existing_key]['answer_am'] = text[:1600]
                    fatwas_by_key[existing_key]['answer_ar'] = text[:1600]
                    fatwas_by_key[existing_key]['answer_en'] = text[:1600]
                    fatwas_by_key[existing_key]['matn_text'] = text
                    fatwas_by_key[existing_key]['question_am'] = extract_fatwa_question_title(text)
                    fatwas_by_key[existing_key]['question_ar'] = fatwas_by_key[existing_key]['question_am']
                    fatwas_by_key[existing_key]['question_en'] = fatwas_by_key[existing_key]['question_am']
                continue
            _, dp, fsize, dur, _ = raw_audio_by_mid[linked_audio_mid]
            q_title = extract_fatwa_question_title(text, os.path.basename(dp))
            cat_name = classify_fatwa_category(text)
            fatwas_by_key[existing_key] = {
                'id': f"fat_{mid}",
                'question_am': q_title,
                'question_ar': q_title,
                'question_en': q_title,
                'answer_am': text[:1600],
                'answer_ar': text[:1600],
                'answer_en': text[:1600],
                'scholar': 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
                'category': cat_name,
                'categoryName': cat_name,
                'telegram_msg_id': mid,
                'audio_msg_id': linked_audio_mid,
                'answer_audio_url': f"{PROXY_BASE}/stream?msg_id={linked_audio_mid}",
                'duration_sec': dur or 300,
                'size_mb': round(fsize / (1024 * 1024), 1) if fsize else 2.0,
                'matn_text': text,
                'published_at': date_str,
            }
        else:
            q_title = extract_fatwa_question_title(text)
            cat_name = classify_fatwa_category(text)
            fatwas_by_key[f"text_{mid}"] = {
                'id': f"fat_{mid}",
                'question_am': q_title,
                'question_ar': q_title,
                'question_en': q_title,
                'answer_am': text[:1600],
                'answer_ar': text[:1600],
                'answer_en': text[:1600],
                'scholar': 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
                'category': cat_name,
                'categoryName': cat_name,
                'telegram_msg_id': mid,
                'audio_msg_id': None,
                'answer_audio_url': None,
                'duration_sec': 0,
                'size_mb': 0,
                'matn_text': text,
                'published_at': date_str,
            }

fatwas = sorted(
    fatwas_by_key.values(),
    key=lambda x: (1 if x.get('answer_audio_url') else 0, x.get('telegram_msg_id', 0)),
    reverse=True
)
print(f"Constructed {len(fatwas)} genuine Fatwas ({sum(1 for f in fatwas if f.get('answer_audio_url'))} with matched audio)!")

news = []
for m in messages:
    mid = m.get('id')
    text = get_msg_text(m)
    date_str = m.get('date', '').split('T')[0] or '2026-11-20'

    if m.get('media_type') is None and m.get('type') == 'message' and len(text) > 30:
        if ('ፕሮግራም' in text or 'ሙሓደራ' in text or 'ተጋብዘዋል' in text or 'ማስታወቂያ' in text) and not is_fatwa_post(text):
            first_line = text.split('\n')[0].replace('#', '').strip()
            news.append({
                'id': f"news_{mid}",
                'title_am': first_line[:90],
                'title_ar': first_line[:90],
                'title_en': first_line[:90],
                'body_am': text[:350],
                'body_ar': text[:350],
                'body_en': text[:350],
                'pinned': False,
                'date': date_str,
                'telegram_msg_id': mid
            })

news.reverse()
if news:
    news[0]['pinned'] = True

initial_schedule = [
    {
        'id': 'sch_1',
        'day_am': 'የየዕለቱ የፈጅር ደርስ',
        'day_ar': 'درس الفجر اليومي',
        'day_en': 'Daily Fajr Lesson',
        'time': '06:00 AM (LT)',
        'topic_am': 'ኣላኡላህ ፊ መካነቲ «ላ ኢላሀ ኢለሏህ» / አርበዒን አል–ለተሚይያህ',
        'topic_ar': 'آلاء الله في مكانة لا إله إلا الله / الأربعون اللتمية',
        'topic_en': "Ala'ullah & Al-Arba'un al-Latamiyyah",
        'place': 'መርከዝ ለተሞ / @abdulham',
        'status': 'live'
    },
    {
        'id': 'sch_2',
        'day_am': 'የማክሰኞና የሐሙስ አስር ደርስ',
        'day_ar': 'درس العصر (الثلاثاء والخميس)',
        'day_en': 'Tue & Thu Asr Class',
        'time': '04:30 PM (LT)',
        'topic_am': 'ተፍሲረል ቁርኣን አል-ከሪም (ጁዝ ዐምማ)',
        'topic_ar': 'تفسير القرآن الكريم (جزء عمّ)',
        'topic_en': 'Quran Tafsir (Juz Amma)',
        'place': 'መርከዝ ለተሞ / @abdulham',
        'status': 'scheduled'
    },
    {
        'id': 'sch_3',
        'day_am': 'የጁሙዓህ ኹጥባና ምክር',
        'day_ar': 'خطبة وموعظة الجمعة',
        'day_en': 'Friday Sermon & Lecture',
        'time': '12:45 PM (LT)',
        'topic_am': 'ወቅታዊ የጁሙዓ ኹጥባዎችና የተውሂድ ጥሪ',
        'topic_ar': 'خطبة الجمعة وتوجيهات منهجية',
        'topic_en': 'Friday Khutbah',
        'place': 'ሌራ ኢማሙ አሕመድ መስጂድ',
        'status': 'scheduled'
    },
    {
        'id': 'sch_4',
        'day_am': 'የእሁድ የጥያቄና መልስ ፕሮግራም',
        'day_ar': 'مجلس الفتاوى والأسئلة (الأحد)',
        'day_en': 'Sunday Fatwa & Q&A Session',
        'time': '08:30 PM (LT)',
        'topic_am': 'አል-ፈታዋ (ወቅታዊ ጥያቄዎችና መልሶች)',
        'topic_ar': 'الفتاوى والأجوبة المنهجية',
        'topic_en': 'Fatwa Session',
        'place': '@abdulham የቀጥታ ስርጭት',
        'status': 'scheduled'
    }
]

catalog_file = r'C:\Users\STUDENT\Desktop\let\src\data\initialCatalog.js'
with open(catalog_file, 'w', encoding='utf-8') as f:
    f.write("/**\n * Authentic Curriculum Catalog for Shaykh Abdulhamid Latamo (የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ)\n")
    f.write(" * Source: Official Channel @abdulham (https://t.me/abdulham)\n")
    f.write(" * Includes full blog/matn text per lesson, 45 verified Kitab PDFs, and bridged audio courses.\n */\n\n")
    f.write("export const SHEIKH_INFO = " + json.dumps(sheikh_info, indent=2, ensure_ascii=False) + ";\n\n")
    f.write("export const INITIAL_CATEGORIES = " + json.dumps(categories_output, indent=2, ensure_ascii=False) + ";\n\n")
    f.write("export const INITIAL_SERIES = " + json.dumps(series_output, indent=2, ensure_ascii=False) + ";\n\n")
    f.write("export const INITIAL_LESSONS = " + json.dumps(lessons_list, indent=2, ensure_ascii=False) + ";\n\n")
    f.write("export const INITIAL_PDFS = " + json.dumps(pdfs_list, indent=2, ensure_ascii=False) + ";\n\n")
    f.write("export const INITIAL_FATWAS = " + json.dumps(fatwas[:120], indent=2, ensure_ascii=False) + ";\n\n")
    f.write("export const INITIAL_NEWS = " + json.dumps(news[:15], indent=2, ensure_ascii=False) + ";\n\n")
    f.write("export const INITIAL_SCHEDULE = " + json.dumps(initial_schedule, indent=2, ensure_ascii=False) + ";\n")

print(f"Successfully generated {catalog_file}: {len(lessons_list)} lessons, {len(series_output)} series, {len(pdfs_list)} PDFs!")
for s in series_output:
    print(f"  SERIES [{s['categoryId']}] {s['id']}: {s['total_parts']} parts | PDF={'YES' if s['book_pdf_url'] else 'NO'}")

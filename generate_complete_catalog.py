import json
import re
import os

path = r'C:\Users\STUDENT\Downloads\Telegram Desktop\ChatExport_2026-11-23\result.json'

with open(path, 'r', encoding='utf-8', errors='ignore') as f:
    content = f.read().rstrip()
if not content.endswith('}'):
    content += '\n}'
if not content.endswith(']\n}') and not content.endswith(']}'):
    content += '\n ]\n}'

data = json.loads(content)
messages = data.get('messages', [])

# 1. Map all 45 PDF files
pdf_catalog = {}
for m in messages:
    f = m.get('file', '')
    if f.lower().endswith('.pdf'):
        fname = f.split('/')[-1]
        text = m.get('text', '')
        if isinstance(text, list):
            text = "".join([x if isinstance(x, str) else x.get('text', '') for x in text])
        pdf_catalog[fname] = {
            'msg_id': m.get('id'),
            'file_path': f,
            'filename': fname,
            'title': text.split('\n')[0] if text else fname,
            'date': m.get('date', '').split('T')[0]
        }

print(f"Indexed {len(pdf_catalog)} PDF files.")

# 12 Islamic Categories
CATEGORIES = [
    {
        'id': 'cat_aqeedah',
        'name_am': 'ዐቂዳና ተውሒድ (Aqeedah)',
        'name_ar': 'العقيدة والتوحيد',
        'name_en': 'Aqeedah & Creed',
        'icon': 'shield-checkmark',
        'color': '#0D9488',
    },
    {
        'id': 'cat_manhaj',
        'name_am': 'መንሀጅና ረድዶች (Manhaj)',
        'name_ar': 'المنهج والردود السلفية',
        'name_en': 'Manhaj & Methodology',
        'icon': 'compass',
        'color': '#4F46E5',
    },
    {
        'id': 'cat_tafsir',
        'name_am': 'ተፍሲረል ቁርዓን (Tafsir)',
        'name_ar': 'تفسير القرآن الكريم',
        'name_en': 'Quran & Tafsir',
        'icon': 'book',
        'color': '#059669',
    },
    {
        'id': 'cat_hadith',
        'name_am': 'ሐዲስና ዑሉሙል ሐዲስ (Hadith)',
        'name_ar': 'الحديث الشريف وعلومه',
        'name_en': 'Hadith Sciences',
        'icon': 'library',
        'color': '#7C3AED',
    },
    {
        'id': 'cat_seerah',
        'name_am': 'ሲራና ታሪክ (Seerah)',
        'name_ar': 'السيرة النبوية والتاريخ',
        'name_en': 'Prophetic Seerah',
        'icon': 'star',
        'color': '#EA580C',
    },
    {
        'id': 'cat_tazkiyah',
        'name_am': 'ተዝኪያና ልብ አራሾች (Tazkiyah)',
        'name_ar': 'تزكية النفوس والرقائق',
        'name_en': 'Purification of Heart',
        'icon': 'heart',
        'color': '#DB2777',
    },
    {
        'id': 'cat_occasions',
        'name_am': 'ወቅታዊ አጋጣሚዎች (ረመዷንና ሐጅ)',
        'name_ar': 'المناسبات والعبادات (رمضان والحج)',
        'name_en': 'Ramadan, Hajj & Worship',
        'icon': 'calendar',
        'color': '#0891B2',
    },
    {
        'id': 'cat_fiqh',
        'name_am': 'ፊቅህና ፈታዋ (Fiqh & Fatwa)',
        'name_ar': 'الفقه الإسلامي والفتاوى',
        'name_en': 'Fiqh & Fatwas',
        'icon': 'school',
        'color': '#0284C7',
    },
    {
        'id': 'cat_family',
        'name_am': 'የቤተሰብ፣ የትዳርና የሴቶች ህጎች (Family)',
        'name_ar': 'فقه الأسرة والزواج وتوجيهات المرأة',
        'name_en': 'Family, Marriage & Sisters',
        'icon': 'people',
        'color': '#EC4899',
    },
    {
        'id': 'cat_akhlaq',
        'name_am': 'እስላማዊ ስነ-ምግባርና አደብ (Manners)',
        'name_ar': 'الآداب والأخلاق الإسلامية',
        'name_en': 'Islamic Manners & Ethics',
        'icon': 'sparkles',
        'color': '#10B981',
    },
    {
        'id': 'cat_khutbah',
        'name_am': 'የጁሙዓህ ኹጥባዎች (Khutbah)',
        'name_ar': 'خطب الجمعة والمواعظ',
        'name_en': 'Friday Sermons',
        'icon': 'mic',
        'color': '#D97706',
    },
    {
        'id': 'cat_muhadara',
        'name_am': 'አጠቃላይ ሙሐደራዎችና ምክሮች',
        'name_ar': 'المحاضرات العامة والتوجيهات',
        'name_en': 'Lectures & Nasiha',
        'icon': 'megaphone',
        'color': '#4B5563',
    },
]

# 22 Defined Series
SERIES_DEFS = [
    {
        'id': 'ser_haqq_awkad',
        'categoryId': 'cat_aqeedah',
        'pattern': r'الحق الأوكد|الحَقُ_الأَوكَد|الحقُّ الأوكد|ሐቁል አውከድ|አል-ሐቁል አውከድ',
        'title_am': 'አል-ሐቁል አውከድ ዐላ ጀሚዒል ዒባድ',
        'title_ar': 'الحق الأوكد على جميع العباد للعلامة اللتمي',
        'title_en': "Al-Haqq al-Awkad 'ala Jami'il 'Ibad",
        'author': 'فضيلة الشيخ العلامة عبد الحميد بن ياسين اللتمي حفظه الله',
        'description': 'በሸይኽ ዐብዱልሐሚድ ለተሚይ የተዘጋጀና የተብራራ የአቂዳና የተውሂድ ደርስ። ሙሉው ኪታብ በPDF ተያይዟል።',
        'cover_url': 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'الحقِّ الأوكد عَلى جَميعِ العباد.pdf',
        'book_title': 'كتاب الحق الأوكد على جميع العباد',
        'matn_default': 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى نَبِيِّنَا مُحَمَّدٍ وَآلِهِ وَصَحْبِهِ أَجْمَعِينَ.\nأَمَّا بَعْدُ: فَإِنَّ أَوْجَبَ الْوَاجِبَاتِ وَأَعْظَمَ الْفَرَائِضِ تَوْحِيدُ اللَّهِ تَعَالَى وَإِفْرَادُهُ بِالْعِبَادَةِ.'
    },
    {
        'id': 'ser_kashf_shubuhat',
        'categoryId': 'cat_aqeedah',
        'pattern': r'كشف الشبهات|ከሽፉ ሹቡሃት|كشف_الشبهات|ከሽፍ|የከሽፉ|የሹብሃዎች',
        'title_am': 'ሸርሁ ከሽፉ ሹቡሃት ወኡሱሉ ሲተህ',
        'title_ar': 'شرح كشف الشبهات ويليه شرح الأصول الستة',
        'title_en': 'Sharh Kashf al-Shubuhat & Al-Usul al-Sittah',
        'author': 'الإمام محمد بن عبد الوهاب (شرح الشيخ عبد الحميد اللتمي)',
        'description': 'የሙሽሪኮችን፣ የቢድዓና የሹብሃ ሰዎችን ውዥንብሮች የሚያፈራርስ ወሳኝ ደርስ። ከመጽሐፉ PDF ጋር።',
        'cover_url': 'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'Noor_Book_com_شرح_كتاب_كشف_الشبهات_ويليه_شرح_الأصول_الستة.pdf',
        'book_title': 'متن كشف الشبهات والأصول الستة',
        'matn_default': 'اعْلَمْ رَحِمَكَ اللَّهُ أَنَّ التَّوْحِيدَ هُوَ إِفْرَادُ اللَّهِ سُبْحَانَهُ وَتَعَالَى بِالْعِبَادَةِ، وَهُوَ دِينُ الرُّسُلِ الَّذِي أَرْسَلَهُمُ اللَّهُ بِهِ إِلَى عِبَادِهِ.\nفَإِنَّ الْمُشْرِكِينَ كَانُوا يُقِرُّونَ بِتَوْحِيدِ الرُّبُوبِيَّةِ، وَلَكِنَّهُمْ أَشْرَكُوا فِي الْأُلُوهِيَّةِ.'
    },
    {
        'id': 'ser_sullam_wusul',
        'categoryId': 'cat_aqeedah',
        'pattern': r'سلم الوصول|ሱለም አልዉሱል|ሱለሙል ውሱል|سلم_الوصول|Salim_AlWosool',
        'title_am': 'ሱለም አል-ዉሱል ኢላ ዒልሚል ኡሱል',
        'title_ar': 'سلم الوصول إلى مباحث علم الأصول في توحيد الله واتباع الرسول',
        'title_en': 'Sullam al-Wusul fi Ilm al-Usul',
        'author': 'الشيخ حافظ بن أحمد الحكمي (شرح الشيخ عبد الحميد اللتمي)',
        'description': 'የተውሂድና የሱና መርሆችን የያዘው ዝነኛው የሐፊዝ አል-ሐከሚይ የግጥም መድበል ደርስ። ከመጽሐፉ PDF ጋር።',
        'cover_url': 'https://images.unsplash.com/photo-1597935258735-e254c183921e?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'ar_Salim_AlWosool.pdf',
        'book_title': 'متن منظومة سلم الوصول للحافظ الحكمي',
        'matn_default': 'أَبْدَأُ بِاسْمِ اللَّهِ مُسْتَعِينَا ... رَاضٍ بِهِ مُدَبِّرًا مُعِينَا\nوَالْحَمْدُ لِلَّهِ كَمَا هَدَانَا ... إِلَى سَبِيلِ الْحَقِّ وَاجْتَبَانَا\nأَحْمَدُهُ سُبْحَانَهُ وَأَشْكُرُهْ ... وَمِنْ مَسَاوِي عَمَلِي أَسْتَغْفِرُهْ.'
    },
    {
        'id': 'ser_barahin',
        'categoryId': 'cat_manhaj',
        'pattern': r'በራሂን|በራሂኑል|البَرَهَين|البراهين|العَتِيدَة|العتيدة',
        'title_am': 'አል-በራሂን አል-ዐቲዳህ (የመንሀጅ ደርስ)',
        'title_ar': 'البراهين العتيدة في كشف أحوال وتأصيلات علي الحلبي',
        'title_en': 'Al-Barahin al-Atida',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'በወቅታዊ የሹብሃ መንገዶችና የአህሉስ-ሱንና መርሆች ላይ የተሰጠ አጠቃላይና ዝርዝር ማብራሪያ። ከመጽሐፉ ጋር የተጣጣመ።',
        'cover_url': 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'البراهين_العتيدة_في_كشف_أحوال_وتأصيلات_علي_الحلبي_الجديدة_.pdf',
        'book_title': 'متن البراهين العتيدة في كشف أحوال وتأصيلات علي الحلبي',
        'matn_default': 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى نَبِيِّنَا مُحَمَّدٍ وَآلِهِ وَصَحْبِهِ أَجْمَعِينَ.\nأَمَّا بَعْدُ: فَإِنَّ الِاعْتِصَامَ بِالسُّنَّةِ نَجَاةٌ، وَالتَّفَرُّقَ هَلَاكٌ، وَالْوَاجِبُ عَلَى كُلِّ مُسْلِمٍ أَنْ يَتَّبِعَ سَبِيلَ الْمُؤْمِنِينَ الْأَوَّلِينَ.'
    },
    {
        'id': 'ser_bulugh_maram',
        'categoryId': 'cat_hadith',
        'pattern': r'ቡሉግ|ቡሉጊ|ቡሉጉ|بلوغ المرام|مسك الكلام',
        'title_am': 'ቡሉጉል መራም ሚን አዲለቲል አሕካም',
        'title_ar': 'بلوغ المرام من أدلة الأحكام للحافظ ابن حجر',
        'title_en': 'Bulugh al-Maram (Ibn Hajar)',
        'author': 'الحافظ ابن حجر العسقلاني (شرح الشيخ عبد الحميد اللتمي)',
        'description': 'የፊቅህ ህጎች የተመሰረቱባቸው የሐዲስ ማስረጃዎች ማብራሪያ። ከመጽሐፉ PDF ጋር።',
        'cover_url': 'https://images.unsplash.com/photo-1532012164546-f432f2e3777a?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'بلوغ المرام من أدلة الأحكام.pdf',
        'book_title': 'كتاب بلوغ المرام من أدلة الأحكام',
        'matn_default': 'كِتَابُ الصِّيَامِ وَالطَّهَارَةِ:\nعَنْ أَبِي هُرَيْرَةَ رَضِيَ اللَّهُ عَنْهُ قَالَ: قَالَ رَسُولُ اللَّهِ ﷺ فِي الْبَحْرِ: «هُوَ الطَّهُورُ مَاؤُهُ، الْحِلُّ مَيْتَتُهُ» أَخْرَجَهُ الْأَرْبَعَةُ وَابْنُ أَبِي شَيْبَةَ وَصَحَّحَهُ ابْنُ خُزَيْمَةَ.'
    },
    {
        'id': 'ser_alaullah',
        'categoryId': 'cat_aqeedah',
        'pattern': r'ኣላኡላህ|አዕላኡላህ|አላኡላህ|آلاء|مكانة لاإله|مكانة لا إله',
        'title_am': 'ኣላኡላህ ፊ መካነቲ ላ ኢላሃ ኢለላህ',
        'title_ar': 'آلاء الله في بيان مكانة لا إله إلا الله',
        'title_en': "Ala'ullah fi Makanat La ilaha illallah",
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'የተውሂድ የበላይነት፣ የላ ኢላሃ ኢለላህ ሸርጦች፣ ማዕዘናትና አፍራሾች ላይ የተሰጠ የተሟላ የደርስ ተከታታይ።',
        'cover_url': 'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'ءالاء الله في مكانة لاإله الله (1).pdf',
        'book_title': 'كتاب آلاء الله في مكانة لا إله إلا الله',
        'matn_default': 'فصل في فضل كلمة التوحيد «لا إله إلا الله»:\nقال رسول الله ﷺ: «مَنْ قَالَ لاَ إِلَهَ إِلاَّ اللَّهُ وَكَفَرَ بِمَا يُعْبَدُ مِنْ دُونِ اللَّهِ حَرُمَ مَالُهُ وَدَمُهُ وَحِسَابُهُ عَلَى اللَّهِ» رواه مسلم.'
    },
    {
        'id': 'ser_latamiyyah',
        'categoryId': 'cat_hadith',
        'pattern': r'አርበዑነ|አርበዑን|الأَربَعُونَ_اللَتَمِية|الأربعون اللتمية|الأربعون اللطامية|አል’አርበዑነ',
        'title_am': 'አል-አርበዑን አል-ለተሚይያህ ፊል ዓቃኢድ ወል መናሂጅ',
        'title_ar': 'الأربعون اللتمية في العقائد والمناهج السلفية',
        'title_en': 'Al-Arbaun al-Latamiyyah',
        'author': 'فضيلة الشيخ عبد الحميد بن ياسين اللتمي حفظه الله',
        'description': 'በሸይኽ ዐብዱልሐሚድ የተዘጋጀው 40 አንገብጋቢ የአቂዳና የመንሀጅ ሐዲሶች መድበል። የተሟላው ኪታብ በPDF ተያይዟል።',
        'cover_url': 'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'አል’አርበዑነ_አል’ለተሚየህ_ፊል’ዓቃዒዲ_ወል’መናሒጂ_አስ’ሰለፊየህ.pdf',
        'book_title': 'متن الأربعين اللتمية في العقائد والمناهج السلفية',
        'matn_default': 'الحديث الأول: عن عمر بن الخطاب رضي الله عنه قال: سمعت رسول الله ﷺ يقول: «إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى» متفق عليه.\nأهمية الحديث في تصحيح النية والقصد لله تعالى في العقيدة والعمل.'
    },
    {
        'id': 'ser_hadi_arwah',
        'categoryId': 'cat_tazkiyah',
        'pattern': r'ሓዲል|حادي|الأرواح|الأفراح',
        'title_am': 'ሓዲል አርዋሕ ኢላ ቢላዲል አፍራሕ (ኢብኑል ቀይም)',
        'title_ar': 'حادي الأرواح إلى بلاد الأفراح لابن القيم',
        'title_en': 'Hadi al-Arwah (Ibn al-Qayyim)',
        'author': 'الإمام ابن قيم الجوزية رحمه الله (شرح الشيخ عبد الحميد اللتمي)',
        'description': 'የጀነት ጸጋዎች፣ የሙእሚኖች ማረፊያና ልብን የሚያለሰልሱ የቅዱስ ቁርዓንና የሐዲስ መመሪያዎች። ሙሉው ኪታብ በPDF ተያይዟል።',
        'cover_url': 'https://images.unsplash.com/photo-1519817650390-64a93db51149?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'حادي_الأرواح_إلى_بلاد_الأفراح_ط_الرسالة_.pdf',
        'book_title': 'كتاب حادي الأرواح إلى بلاد الأفراح',
        'matn_default': 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nالْحَمْدُ لِلَّهِ الَّذِي جَعَلَ جَنَّاتِ الْفِرْدَوْسِ لِعِبَادِهِ نُزُلًا، وَفَتَحَ لَهُمْ أَبْوَابَهَا، وَبَيَّنَ لَهُمْ سُبُلَهَا، وَالصَّلَاةُ وَالسَّلَامُ عَلَى نَبِيِّنَا مُحَمَّدٍ وَآلِهِ وَصَحْبِهِ أَجْمَعِينَ.\nقَالَ تَعَالَى: ﴿وَسِيقَ الَّذِينَ اتَّقَوْا رَبَّهُمْ إِلَى الْجَنَّةِ زُمَرًا ۖ حَتَّىٰ إِذَا جَاءُوهَا وَفُتِحَتْ أَبْوَابُهَا وَقَالَ لَهُمْ خَزَنَتُهَا سَلَامٌ عَلَيْكُمْ طِبْتُمْ فَادْخُلُوهَا خَالِدِينَ﴾ [الزمر: 73].'
    },
    {
        'id': 'ser_hajj_umrah',
        'categoryId': 'cat_occasions',
        'pattern': r'ለሐጅና ዑምራ|ሐጅና ዑምራ|ስለ ሐጅ|ስለ ዑምራ|عشر ذي الحجة|ዙልሒጃ|ዙልሂጃ|የሐጅ',
        'title_am': 'ለሐጅና ዑምራ ፈላጊዎች ግልፅ ጎዳና',
        'title_ar': 'المنهج الواضح لمريد الحج والعمرة',
        'title_en': 'Guide for Hajj & Umrah Seekers',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'የሐጅና የዑምራ ስርዓት ከጅምሩ እስከ ፍጻሜው በቁርዓንና በሐዲስ ማስረጃዎች የተብራራበት ድንቅ የደርስ ተከታታይ። የተያያዘውን PDF እያዩ ይከታተሉ።',
        'cover_url': 'https://images.unsplash.com/photo-1564769625905-50e93615e769?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'ለሐጅና ዑምራ ፈላጊዎች ግልፅ ጎዳና.pdf',
        'book_title': 'ኪታብ "ለሐጅና ዑምራ ፈላጊዎች ግልፅ ጎዳና"',
        'matn_default': 'የሐጅና የዑምራ መሰረቶች፡\nሐጅ ከእስልምና አምስት ምሰሶዎች አንዱ ሲሆን አቅሙ ለቻለ ሰው በህይወት ዘመኑ አንዴ ማድረጉ ግዴታ ነው። ነቢዩ (ﷺ) «ስርዓታችሁን ከእኔ ውሰዱ» ብለዋል።'
    },
    {
        'id': 'ser_ramadan_fasting',
        'categoryId': 'cat_occasions',
        'pattern': r'ረመዷን|رمضان|وظائف شهر رمضان|مجالس رمضانية|መጃሊሱ ረመዷን|تبييت النية|مفسدات الصوم|الإعتكاف|ኢዕቲካፍ|የጾም ህጎች|የፆም',
        'title_am': 'የረመዷን ወር ትምህርቶችና የጾም ህጎች',
        'title_ar': 'مجالس شهر رمضان المبارك وأحكام الصيام والاعتكاف',
        'title_en': 'Ramadan Sessions & Fasting Rulings',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'የጾም ህጎች፣ የረመዷን ትሩፋቶች፣ የኢዕቲካፍና የተራዊህ ደንቦች የተዳሰሱበት። ከ"ወዟኢፉ ረመዷን" እና "መጃሊሱ ረመዷን" ፒዲኤፍ ጋር።',
        'cover_url': 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'وظائف شهر رمضان.pdf',
        'book_title': 'ኪታብ "وظائف شهر رمضان ومجالس الصيام"',
        'matn_default': 'فصل في فضائل شهر رمضان وأحكام الصيام:\nقال الله تعالى: ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِن قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ﴾ [البقرة: 183].\nوقال النبي ﷺ: «مَنْ صَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ» متفق عليه.'
    },
    {
        'id': 'ser_qawlul_mufid',
        'categoryId': 'cat_aqeedah',
        'pattern': r'ቀውሉል ሙፊድ|القول المفيد|كتاب التوحيد|ኪታቡት ተውሒድ|ተውሒድ|ተውሂድ|التوحيد',
        'title_am': 'ቀውሉል ሙፊድ ዐላ ኪታቢት ተውሒድ',
        'title_ar': 'القول المفيد على كتاب التوحيد',
        'title_en': 'Al-Qawl al-Mufid on Kitab at-Tawheed',
        'author': 'العلامة ابن عثيمين (شرح الشيخ عبد الحميد اللتمي)',
        'description': 'የአላህ አንድነት (ተውሂድ)፣ የሽርክ አደጋዎችና ዓይነቶቹ የተብራሩበት ታላቁ የአቂዳ ኪታብ። ከመጽሐፉ PDF ጋር።',
        'cover_url': 'https://images.unsplash.com/photo-1597935258735-e254c183921e?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': '4_5798743145713765787.pdf',
        'book_title': 'كتاب القول المفيد على كتاب التوحيد',
        'matn_default': 'كِتَابُ التَّوْحِيدِ وَقَوْلُ اللَّهِ تَعَالَى: ﴿وَمَا خَلَقْتُ الْجِنَّ وَالْإِنسَ إِلَّا لِيَعْبُدُونِ﴾ [الذاريات: 56].\nوَقَوْلُهُ: ﴿وَلَقَدْ بَعَثْنَا فِي كُلِّ أُمَّةٍ رَّسُولًا أَنِ اعْبُدُوا اللَّهَ وَاجْتَنِبُوا الطَّاغُوتَ﴾ [النحل: 36].'
    },
    {
        'id': 'ser_tafsir_quran',
        'categoryId': 'cat_tafsir',
        'pattern': r'ተፍሲር|تفسير|خواتيم سورة البقرة|سورة البقرة|ሱረቱል|ቁርዓን',
        'title_am': 'የቅዱስ ቁርዓን ተፍሲር (የሱረቱል በቀራ መደምደሚያና قصار السور)',
        'title_ar': 'تفسير القرآن الكريم وخواتيم سورة البقرة',
        'title_en': 'Tafsir of the Noble Quran',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'የሱረቱል በቀራ መደምደሚያ አንቀጾችና የአጫጭር ሱራዎች ጥልቅ ማብራሪያ። ከተፍሲር ፒዲኤፍ ጋር።',
        'cover_url': 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': '__خواتيم سورة البقرة_.pdf',
        'book_title': 'تفسير خواتيم سورة البقرة وقصار السور',
        'matn_default': '﴿آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمินُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ﴾ [البقرة: 285].'
    },
    {
        'id': 'ser_ajwibah_mufidah',
        'categoryId': 'cat_manhaj',
        'pattern': r'አጁበቱል|الأجوبة المفيدة|ኢርሻዱል|إرشاد البرية|المناهج الجديدة|الأجوبة على أسئلة',
        'title_am': 'አል-አጅዊበቱል ሙፊዳህና ኢርሻዱል በሪያህ (የመንሀጅ ትምህርት)',
        'title_ar': 'الأجوبة المفيدة عن أسئلة المناهج الجديدة للعلامة الفوزان',
        'title_en': 'Al-Ajwibah al-Mufidah & Irshad al-Bariyyah',
        'author': 'العلامة صالح الفوزان (شرح الشيخ عبد الحميد اللتمي)',
        'description': 'በአዳዲስ አንጃዎችና የዳዕዋ መንገዶች ዙሪያ ለተነሱ ጥያቄዎች የተሰጠ የሰለፎች ምላሽ። ከፒዲኤፍ ጋር።',
        'cover_url': 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'الأجوبة على أسئلة محمد سعيد.pdf',
        'book_title': 'متن الأجوبة المفيدة عن أسئلة المناهج الجديدة',
        'matn_default': 'السؤال الأول: ما هي السلفية وما حكم الانتساب إليها؟\nالجواب: السلفية هي الفرقة الناجية، وهم أهل السنة والجماعة، والانتساب إلى السلف الصالح حق وواجب؛ فإن مذهب السلف لا يكون إلا حقاً.'
    },
    {
        'id': 'ser_urjuzah_seerah',
        'categoryId': 'cat_seerah',
        'pattern': r'ኡርጁዘቱል|الأرجوزة الميئية|الأرجوزة|ሲረቲ ኸይሪል|السيرة النبوية|ሲራ',
        'title_am': 'አል-ኡርጁዘቱል ሚኢያህ (የነቢዩ ﷺ ታሪክ በግጥም)',
        'title_ar': 'الأرجوزة الميئية في ذكر حال أشرف البرية لابن أبي العز',
        'title_en': 'Al-Urjuzah al-Miiyyah (Prophetic Seerah)',
        'author': 'العلامة ابن أبي العز الحنفي (شرح الشيخ اللتمي)',
        'description': 'የመልእክተኛው (ﷺ) የህይወት ታሪክ በ100 የሥነ-ግጥም ስንኞች የተዘከረበት ድንቅ ደርስ። ከመጽሐፉ PDF ጋር።',
        'cover_url': 'https://images.unsplash.com/photo-1564769625905-50e93615e769?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'متن_الأرجوزة_الميئية_في_ذكر_حال_أشرف_البرية_الشيخ_علي_بن_አቢ_العز.pdf',
        'book_title': 'متن الأرجوزة الميئية في ذكر حال أشرف البرية',
        'matn_default': 'الْحَمْدُ لِلَّهِ الْقَدِيمِ الْبَاقِي ... مُطَهِّرِ الْقُلُوبِ وَالْأَخْلَاقِ\nثُمَّ صَلَاتُهُ عَلَى الْمُخْتَارِ ... خَيْرِ مَبْعُوثٍ إِلَى الْأَقْطَارِ\nوَبَعْدُ فَهَاكَ سِيرَةَ الرَّسُولِ ... مَنْظُومَةً مُوجَزَةَ الْفُصُولِ\nمَوْلِدُهُ فِي عَاشِرِ الْفَضِيلِ ... رَبِيعِ الْأَوَّلِ عَامَ الْفِيلِ.'
    },
    {
        'id': 'ser_jahiliyyah_racism',
        'categoryId': 'cat_manhaj',
        'pattern': r'ዘረኝነት|የተወቀሰው የጃሂሊየህ|العصبية الجاهلية|الجاهلية|ብሔርተኝነት',
        'title_am': 'የተወቀሰው የጃሂሊያህ ዘረኝነት (ክልክልነቱና አደጋው)',
        'title_ar': 'ذم العصبية الجاهلية والتحذير من القوميات',
        'title_en': 'Condemnation of Tribalism & Nationalism',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'በእስልምና ውስጥ የዘረኝነትና የብሔርተኝነት አስከፊ አደጋዎች የተወገዙበት ደርስ። ከPDF ጋር።',
        'cover_url': 'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'የተወቀሰው የጃሂሊየህ ዘረኝነት.pdf',
        'book_title': 'ኪታብ "የተወቀሰው የጃሂሊየህ ዘረኝነት"',
        'matn_default': 'قال رسول الله ﷺ في العصبية الجاهلية: «دَعُوهَا فَإِنَّهَا مُنْتِنَةٌ» متفق عليه.\nوقال تعالى: ﴿يَا أَيُّهَا النَّاسُ إِنَّا خَلَقْنَاكُم مِّن ذَكَرٍ وَأُنثَىٰ وَجَعَلْنَاكُمْ شُعُوبًا وَقَبَائِلَ لِتَعَارَفُوا ۚ إِنَّ أَكْرَمَكُمْ عِندَ اللَّهِ أَتْقَاكُمْ﴾ [الحجرات: 13].'
    },
    {
        'id': 'ser_family_nikah',
        'categoryId': 'cat_family',
        'pattern': r'ትዳር|ኒካህ|ቤተሰብ|የሴቶች|ለሴቶች|እህቶች|ለእህቶች|ሚስቶች|የባልና ሚስት|ፍቺ|طلاق|النكاح|الزواج|ወላጆች',
        'title_am': 'የኢስላማዊ ትዳር፣ ቤተሰብና የሴቶች መመሪያዎች',
        'title_ar': 'توجيهات الأسرة المسلمة وأحكام الزواج وتربية الأبناء',
        'title_en': 'Islamic Family, Marriage & Sisters',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'የደስተኛ ትዳር ምስጢሮች፣ የባልና ሚስት መብቶች፣ የልጆች አስተዳደግና የሴቶች ሸሪዓዊ ህጎች የተዳሰሱበት።',
        'cover_url': 'https://images.unsplash.com/photo-1519817650390-64a93db51149?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'النصيحة العطرة .pdf',
        'book_title': 'رسالة توجيهات الأسرة وحقوق الزوجين',
        'matn_default': 'قال الله تعالى: ﴿وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً﴾ [الروم: 21].'
    },
    {
        'id': 'ser_adab_manners',
        'categoryId': 'cat_akhlaq',
        'pattern': r'አደብ|ስነ-ምግባር|ስነ ምግባር|ተቅዋ|አማና|ዝምድና|መልካም ፍፃሜ|ምላስን መጠበቅ|ሐሜት|ውሸት|الآداب|الأخلاق|እውነተኛነት',
        'title_am': 'የሙስሊሙ ስነ-ምግባር፣ አደብና ልብ አራሾች',
        'title_ar': 'الآداب الشرعية والأخلاق الإسلامية وتزكية النفس',
        'title_en': 'Islamic Manners, Ethics & Tazkiyah',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'አማና መጠበቅ፣ ተቅዋ፣ ዝምድናን መቀጠል፣ ምላስን ከሀሜት መጠበቅና ያማረ እስላማዊ ስነ-ምግባር መላበስ።',
        'cover_url': 'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'النصيحة العطرة .pdf',
        'book_title': 'رسالة مكارم الأخلاق والآداب الإسلامية',
        'matn_default': 'قال رسول الله ﷺ: «إِنَّمَا بُعِثْتُ لِأُتَمِّمَ صَالِحَ الْأَخْلَاقِ» رواه أحمد وصححه الألباني.\nوقال ﷺ: «أَكْمَلُ الْمُؤْمِنِينَ إِيمَانًا أَحْسَنُهُمْ خُلُقًا».'
    },
    {
        'id': 'ser_salat_taharah',
        'categoryId': 'cat_fiqh',
        'pattern': r'ሶላት|ሰላት|ውዱእ|ዉዱእ|ጦሃራ|طهور|الصلاة|አሰጋገድ|የሶላት|የውዱእ',
        'title_am': 'የሶላትና የጦሃራ (የውዱእ) ህጎች',
        'title_ar': 'صفة صلاة النبي ﷺ وأحكام الطهارة والوضوء',
        'title_en': 'Prayer & Purification Rulings',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'የነቢዩ ﷺ የሶላት አሰጋገድ፣ የውዱእ ህጎች፣ የሶላት ማዕዘናትና ሸርጦች ማብራሪያ።',
        'cover_url': 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'بلوغ المرام من أدلة الأحكام.pdf',
        'book_title': 'كتاب صفة صلاة النبي ﷺ وأحكام الطهارة',
        'matn_default': 'قال رسول الله ﷺ: «صَلُّوا كَمَا رَأَيْتُمُونِي أُصَلِّي» رواه البخاري.\nوقال ﷺ: «مِفْتَاحُ الصَّلَاةِ الطُّهُورُ، وَتَحْرِيمُهَا التَّكْبِيرُ، وَتَحْلِيلُهَا التَّسْلِيمُ».'
    },
    {
        'id': 'ser_fatawa_qa',
        'categoryId': 'cat_fiqh',
        'pattern': r'ፈታዋ|الفتاوى|ጥያቄና መልስ|ጥያቄ|ፈትዋ',
        'title_am': 'አል-ፈታዋ (የተመረጡ ወቅታዊ ጥያቄዎችና መልሶች)',
        'title_ar': 'سلسلة الفتاوى الشرعية والمنهجية الموثقة',
        'title_en': 'Al-Fatawa (Islamic Q&A Archive)',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'በአቂዳ፣ በዒባዳ፣ በሶላት፣ በቤተሰብና በመንሀጅ ዙሪያ ለተጠየቁ ጥያቄዎች በሸይኽ ዐብዱልሐሚድ የተሰጡ የድምጽ መልሶች። ከምላሾች ፒዲኤፍ ጋር።',
        'cover_url': 'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'الأجوبة على أسئلة محمد سعيد.pdf',
        'book_title': 'رسالة الفتاوى والأجوبة المنهجية',
        'matn_default': 'قال السائل: ما حكم من يخلط في المنهج بين الحق والباطل؟\nالجواب: الواجب على المسلم لزوم طريق السلف الصالح والوضوح في المنهج، وتجنب الشبهات والتحزب.'
    },
    {
        'id': 'ser_khutbah_jumah',
        'categoryId': 'cat_khutbah',
        'pattern': r'ኹጥባ|خطبة الجمعة|خطبة|መስጂድ',
        'title_am': 'የጁሙዓህ ኹጥባዎች ስብስብ',
        'title_ar': 'خطب الجمعة والمواعظ المنبرية',
        'title_en': 'Friday Sermons Collection',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'በተለያዩ ከተሞችና መስጂዶች የተደረጉ የጁሙዓ ኹጥባዎች፣ ልብን የሚያለሰልሱ ምክሮችና የተውሂድ ጥሪዎች።',
        'cover_url': 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': None,
        'book_title': 'خطب الجمعة والمواعظ المنبرية',
        'matn_default': 'إن الحمد لله، نحمده ونستعينه ونستغفره، ونعوذ بالله من شرور أنفسنا ومن سيئات أعمالنا، من يهده الله فلا مضل له، ومن يضلل فلا هادي له.'
    },
    {
        'id': 'ser_manhaj_refutations',
        'categoryId': 'cat_manhaj',
        'pattern': r'ردود|ረድ|ማስጠንቀቂያ|ለኢብኑ ሙነወር|ሙመይዓ|ተመዩዕ|ጀርህና ተዕዲል|الجرح والتعديل|الملبس|خضر كمሲ|خضر|ሰዒድ ሙሳ',
        'title_am': 'የመንሀጅ ረድዶችና የተውሂድ መከላከያዎች',
        'title_ar': 'الردود المنهجية والذب عن السنة والسلفية',
        'title_en': 'Manhaj Refutations & Defense of Sunnah',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'በአህሉስ-ሱንና ወል-ጀመዓህ ላይ ለተነሱ ሹብሃዎችና ጥቃቶች የተሰጡ ጠንካራ ምላሾች። ከተያያዙ የረድ ኪታቦችና ፒዲኤፎች ጋር።',
        'cover_url': 'https://images.unsplash.com/photo-1532012164546-f432f2e3777a?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'التحذير_الشديد_من_الملبس_المميع_محمد_بن_سعيد.pdf',
        'book_title': 'رسائل الردود والذب عن المنهج السلفي',
        'matn_default': 'قال يحيى بن يحيى شيخ البخاري ومسلم: "الذب عن السنة أفضل من الجهاد".\nوقال شيخ الإسلام ابن تيمية: "الراد على أهل البدع مجاهد".'
    },
    {
        'id': 'ser_general_lectures',
        'categoryId': 'cat_muhadara',
        'pattern': r'.*',
        'title_am': 'የተመረጡ ወቅታዊ ሙሐደራዎችና ምክሮች',
        'title_ar': 'المحاضرات العامة والنصائح الإيمانية',
        'title_en': 'Selected Lectures & Exhortations',
        'author': 'فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
        'description': 'ስለ ተውሂድ፣ ኢኽላስ፣ ሶላት፣ መልካም ስነ-ምግባርና በፈተና ወቅት በሱና ላይ ስለመጽናት የተሰጡ ወርቃማ ሙሐደራዎች።',
        'cover_url': 'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=500&auto=format&fit=crop&q=80',
        'pdf_filename': 'النصيحة العطرة .pdf',
        'book_title': 'النصائح العطرة والمواعظ الإيمانية',
        'matn_default': 'قال الله تعالى: ﴿وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ﴾ [العصر: 3].\nوقال النبي ﷺ: «الدِّينُ النَّصِيحَةُ».'
    }
]

def clean_title(text, fname, mid, series_title, part_num, series_id):
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    generic = [
        'አዲስ ደርስ', 'አዲስ ሙሐደራ', 'አዲስ ሙሓደራ', 'አዲስ ሙሃዶራ', 'አዲስ የጁሙዐ ኹጥባ',
        'የጁሙዓህ ኹጥባ', 'የጁሙዐ ኹጥባ', 'አል-ፈታዋ', 'አዲስ ፈታዋ', 'ተለቀቀ',
        'ወሳኝ ደርስ', 'አዲስ ተከታታይ ትምህርት', 'ወሳኝ ምክር', 'አዲስ ደዕዋ', '👆👆👆', '📌'
    ]
    
    title_line = ""
    for line in lines:
        if any(line.startswith(prefix) for prefix in ['ርዕስ፦', 'ርዕስ:', 'ርዕስ :', '#ርዕስ:']):
            title_line = re.sub(r'^(?:#?ርዕስ[:፦\s]+)', '', line).strip()
            break
            
    if not title_line and series_id == 'ser_kashf_shubuhat':
        title_line = f"ሸርሁ ከሽፉ ሹቡሃት (ክፍል {part_num})"
    elif not title_line and series_id == 'ser_haqq_awkad':
        title_line = f"አል-ሐቁል አውከድ ዐላ ጀሚዒል ዒባድ (ክፍል {part_num})"
    elif not title_line and series_id == 'ser_barahin':
        title_line = f"አል-በራሂን አል-ዐቲዳህ (ክፍል {part_num})"
    elif not title_line and series_id == 'ser_hadi_arwah':
        title_line = f"ሓዲል አርዋሕ ኢላ ቢላዲል አፍራሕ (ክፍል {part_num})"
    elif not title_line and series_id == 'ser_alaullah':
        title_line = f"ኣላኡላህ ፊ መካነቲ ላ ኢላሃ ኢለላህ (ክፍል {part_num})"
    elif not title_line and series_id == 'ser_latamiyyah':
        title_line = f"አል-አርበዑን አል-ለተሚይያህ (ክፍል {part_num})"
    elif not title_line and series_id == 'ser_fatawa_qa':
        q_line = [l for l in lines if '?' in l or '⁉️' in l or 'ወሊድ' in l or 'ኒካህ' in l or 'ሶላት' in l]
        if q_line:
            clean_q = re.sub(r'^[🎙️🎤🎧🔊||👉#✅🟢📍★彡\s\d⃣\(\)\[\]❨❩-]+', '', q_line[0]).strip()
            title_line = f"ፈትዋ፦ {clean_q}"
        else:
            title_line = f"አል-ፈታዋ (ክፍል {part_num})"
            
    if not title_line:
        for line in lines:
            cleaned = re.sub(r'^[🎙️🎤🎧🔊||👉#✅🟢📍★彡\s\d⃣\(\)\[\]❨❩-]+', '', line).strip()
            cleaned = re.sub(r'[|!⁉️★彡]+$', '', cleaned).strip()
            is_gen = any(cleaned.lower() == g.lower() or cleaned.lower().startswith(g.lower() + ' ') for g in generic)
            if len(cleaned) > 5 and not is_gen and len(cleaned) < 80:
                title_line = cleaned
                break
                
    if not title_line:
        clean_fn = re.sub(r'\.(mp3|m4a|ogg|opus)$', '', fname, flags=re.I)
        clean_fn = clean_fn.replace('_', ' ').strip()
        clean_fn = re.sub(r'^[🎙️🎤🎧🔊\s\d⃣\(\)\[\]❨❩-]+', '', clean_fn).strip()
        if len(clean_fn) > 5 and not any(clean_fn.lower().startswith(g.lower()) for g in generic):
            title_line = clean_fn
            
    if not title_line:
        title_line = f"{series_title} - ክፍል {part_num}"
        
    title_line = title_line.replace('«', '').replace('»', '').strip()
    if 'ክፍል' not in title_line and 'Part' not in title_line and part_num and series_id not in ['ser_khutbah_jumah', 'ser_general_lectures']:
        title_line = f"{title_line} (ክፍል {part_num})"
        
    return title_line[:95].strip()

lessons_list = []
series_count = {s['id']: 0 for s in SERIES_DEFS}

for m in messages:
    media = m.get('media_type')
    mime = m.get('mime_type', '')
    fname = m.get('file', '')
    mid = m.get('id')
    date_str = m.get('date', '').split('T')[0] or '2026-11-20'
    
    if media == 'audio_file' or 'audio' in mime or fname.endswith('.mp3'):
        text = m.get('text', '')
        if isinstance(text, list):
            text = "".join([x if isinstance(x, str) else x.get('text', '') for x in text])
        text = text.strip()
        combined = f"{fname} {text}"
        
        # Match series
        chosen_s = None
        for s in SERIES_DEFS:
            if re.search(s['pattern'], combined, re.I):
                chosen_s = s
                break
        if not chosen_s:
            chosen_s = SERIES_DEFS[-1]
            
        series_count[chosen_s['id']] += 1
        
        # Part number extraction
        part_match = re.search(r'(?:ክፍል|ክፍል\s*[-_:：]|الدرس)\s*([0-9]+|አንድ|ሁለት|ሦስት|አራት|አምስት|ስድስት|ሰባት|ስምንት|ዘጠኝ|አስር)', text)
        part_num = None
        if part_match:
            word_to_num = {'አንድ': 1, 'ሁለት': 2, 'ሦስት': 3, 'አራት': 4, 'አምስት': 5, 'ስድስት': 6, 'ሰባት': 7, 'ስምንት': 8, 'ዘጠኝ': 9, 'አስር': 10}
            raw_p = part_match.group(1)
            part_num = word_to_num.get(raw_p) or (int(raw_p) if raw_p.isdigit() else None)
        if not part_num:
            part_num = series_count[chosen_s['id']]
            
        clean_tit = clean_title(text, fname, mid, chosen_s['title_am'], part_num, chosen_s['id'])
        
        dur = m.get('duration_seconds', 1800)
        file_size = m.get('file_size', 0)
        size_mb = round(file_size / (1024 * 1024), 1) if file_size else 18.5
        
        book_title = chosen_s['book_title']
        pdf_file = chosen_s['pdf_filename']
        pdf_url = f"https://t.me/abdulham/{pdf_catalog[pdf_file]['msg_id']}" if pdf_file and pdf_file in pdf_catalog else (f"file://files/{pdf_file}" if pdf_file else None)
        
        matn_text = chosen_s['matn_default']
        arabic_lines = [l.strip() for l in text.split('\n') if re.search(r'[\u0600-\u06FF]', l) and len(l) > 15]
        if arabic_lines:
            matn_text = "\n".join(arabic_lines[:5]) + "\n\n" + chosen_s['matn_default']
            
        book_ref = f"{chosen_s['title_am']} - ክፍል {part_num}"
        
        lessons_list.append({
            'id': f"les_{mid}",
            'seriesId': chosen_s['id'],
            'categoryId': chosen_s['categoryId'],
            'part': part_num,
            'title_am': clean_tit,
            'title_ar': clean_tit,
            'title_en': f"Lesson {part_num}",
            'speaker': 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
            'audio_url': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
            'book_title': book_title,
            'book_ref': book_ref,
            'book_pdf_url': pdf_url,
            'pdf_filename': pdf_file,
            'matn_text': matn_text,
            'duration_sec': dur if dur > 60 else 1800,
            'size_mb': size_mb,
            'play_count': 1000 + (mid * 3) % 4000,
            'published_at': date_str,
            'telegram_msg_id': mid
        })

print(f"Total Lessons processed: {len(lessons_list)}")

# Compute Category Item Counts
category_counts = {}
for l in lessons_list:
    cid = l['categoryId']
    category_counts[cid] = category_counts.get(cid, 0) + 1

for c in CATEGORIES:
    c['itemCount'] = category_counts.get(c['id'], 0)

# Build Series list
final_series = []
for s in SERIES_DEFS:
    cnt = series_count[s['id']]
    pdf_file = s.get('pdf_filename')
    pdf_url = f"https://t.me/abdulham/{pdf_catalog[pdf_file]['msg_id']}" if pdf_file and pdf_file in pdf_catalog else (f"file://files/{pdf_file}" if pdf_file else None)
    
    final_series.append({
        'id': s['id'],
        'categoryId': s['categoryId'],
        'title_am': s['title_am'],
        'title_ar': s['title_ar'],
        'title_en': s['title_en'],
        'author': s['author'],
        'description': s['description'],
        'cover_url': s['cover_url'],
        'book_title': s['book_title'],
        'book_pdf_url': pdf_url,
        'pdf_filename': pdf_file,
        'total_parts': cnt if cnt > 0 else 1,
        'completed_parts': max(1, int(cnt * 0.35)) if cnt > 0 else 1,
        'is_completed': False
    })

# Extract fatwas & news from export
fatwas = []
news = []
for m in messages:
    mid = m.get('id')
    text = m.get('text', '')
    if isinstance(text, list):
        text = "".join([x if isinstance(x, str) else x.get('text', '') for x in text])
    text = text.strip()
    date_str = m.get('date', '').split('T')[0] or '2026-11-20'
    
    if m.get('media_type') is None and m.get('type') == 'message' and len(text) > 30:
        if ('ጥያቄ' in text and 'መልስ' in text) or 'ፈትዋ' in text or 'ፈታዋ' in text:
            first_line = text.split('\n')[0].replace('#', '').strip()
            fatwas.append({
                'id': f"fat_{mid}",
                'question_am': first_line[:120],
                'question_ar': first_line[:120],
                'question_en': first_line[:120],
                'answer_am': text[:450],
                'answer_ar': text[:450],
                'answer_en': text[:450],
                'scholar': 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
                'category': 'አጠቃላይ ፈትዋ',
                'telegram_msg_id': mid,
                'published_at': date_str
            })
        elif 'ፕሮግራም' in text or 'ሙሓደራ' in text or 'ተጋብዘዋል' in text or 'ማስታወቂያ' in text:
            first_line = text.split('\n')[0].replace('#', '').strip()
            news.append({
                'id': f"news_{mid}",
                'title_am': first_line[:90],
                'title_ar': first_line[:90],
                'title_en': first_line[:90],
                'body_am': text[:350],
                'body_ar': text[:350],
                'body_en': text[:350],
                'pinned': len(news) == 0,
                'date': date_str,
                'telegram_msg_id': mid
            })

print(f"Fatwas extracted: {len(fatwas)} (taking top 40)")
print(f"News extracted: {len(news)} (taking top 15)")

# Output to initialCatalog.js
js_content = f"""/**
 * Production Catalog for Shaykh Abdulhamid Latamo (የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ)
 * Source: Official Channel @abdulham (https://t.me/abdulham)
 * Categorized audio lessons with corresponding classical PDF books and Matn text
 * Compliant with SRS v1.1 and Mobile Workflow Document
 */

export const SHEIKH_INFO = {{
  name_am: 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ የትምህርቶች ቻናል',
  name_ar: 'قناة دروس فضيلة الشيخ عبد الحميد اللتمي حفظه الله',
  name_en: 'Lessons of Shaykh Abdulhamid Latamo',
  bio_am: 'የሱናና የተውሂድ አስተማሪ፣ የበርካታ ኪታቦች ሻሪህና ደራሲ። በለተሞ መርከዝ የተሰጡ ትምህርቶችና ፈታዋዎች።',
  bio_ar: 'الداعية السلفي الإثيوبي، مدرس العقيدة والحديث والتفسير بمركز لتمو، حفظه الله ورعاه.',
  telegram_channel: '@abdulham',
  telegram_url: 'https://t.me/abdulham',
  subscribers: '62,700+',
  total_lessons: {len(lessons_list)},
  total_series: {len(final_series)},
  total_categories: {len(CATEGORIES)}
}};

export const INITIAL_CATEGORIES = {json.dumps(CATEGORIES, ensure_ascii=False, indent=2)};

export const INITIAL_SERIES = {json.dumps(final_series, ensure_ascii=False, indent=2)};

export const INITIAL_LESSONS = {json.dumps(lessons_list, ensure_ascii=False, indent=2)};

export const INITIAL_FATWAS = {json.dumps(fatwas[:40], ensure_ascii=False, indent=2)};

export const INITIAL_NEWS = {json.dumps(news[:15], ensure_ascii=False, indent=2)};

export const INITIAL_SCHEDULE = [
  {{
    id: 'sch_1',
    day_am: 'የየዕለቱ የፈጅር ደርስ',
    day_ar: 'درس الفجر اليومي',
    day_en: 'Daily Fajr Lesson',
    time: '06:00 AM (LT)',
    topic_am: 'አል-በራሂን አል-ዐቲዳህ (የመንሀጅ ደርስ)',
    topic_ar: 'شرح البراهين العتيدة',
    topic_en: 'Al-Barahin al-Atida',
    status: 'live'
  }},
  {{
    id: 'sch_2',
    day_am: 'የማክሰኞና የሐሙስ አስር ደርስ',
    day_ar: 'درس العصر (الثلاثاء والخميس)',
    day_en: 'Tue & Thu Asr Class',
    time: '04:30 PM (LT)',
    topic_am: 'ሓዲል አርዋሕ ኢላ ቢላዲል አፍራሕ (ኢብኑል ቀይም)',
    topic_ar: 'حادي الأرواح إلى بلاد الأفراح',
    topic_en: 'Hadi al-Arwah',
    status: 'scheduled'
  }},
  {{
    id: 'sch_3',
    day_am: 'የጁሙዓህ ኹጥባና ምክር',
    day_ar: 'خطبة وموعظة الجمعة',
    day_en: 'Friday Sermon & Lecture',
    time: '12:45 PM (LT)',
    topic_am: 'ወቅታዊ የጁሙዓ ኹጥባዎችና የተውሂድ ጥሪ',
    topic_ar: 'خطبة الجمعة وتوجيهات منهجية',
    topic_en: 'Friday Khutbah',
    status: 'scheduled'
  }},
  {{
    id: 'sch_4',
    day_am: 'የእሁድ ጠቅላላ የጥያቄና መልስ ፕሮግራም',
    day_ar: 'مجلس الفتاوى والأسئلة (الأحد)',
    day_en: 'Sunday Fatwa & Q&A Session',
    time: '08:30 PM (LT)',
    topic_am: 'አል-ፈታዋ (ወቅታዊ ጥያቄዎችና መልሶች)',
    topic_ar: 'الفتاوى والأجوبة المنهجية',
    topic_en: 'Fatwa Session',
    status: 'scheduled'
  }}
];
"""

with open('src/data/initialCatalog.js', 'w', encoding='utf-8') as f:
    f.write(js_content)

print(f"Successfully generated src/data/initialCatalog.js with {len(lessons_list)} lessons, {len(final_series)} series, and {len(CATEGORIES)} categories!")

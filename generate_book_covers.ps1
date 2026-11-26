Add-Type -AssemblyName System.Drawing

$coversDir = "assets/covers"
if (-not (Test-Path $coversDir)) {
    New-Item -ItemType Directory -Force -Path $coversDir | Out-Null
}

$books = @(
    @{
        id = "haqq_awkad";
        bg = [System.Drawing.Color]::FromArgb(4, 47, 46);
        gold = [System.Drawing.Color]::FromArgb(245, 158, 11);
        title_ar = "الحَقُّ الأَوكَد";
        title_sub_ar = "عَلَى جَمِيعِ العِبَاد";
        title_am = "አል-ሐቁል አውከድ ዐላ ጀሚዒል ዒባድ";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "العقيدة والتوحيد • ዐቂዳ";
    },
    @{
        id = "barahin";
        bg = [System.Drawing.Color]::FromArgb(15, 23, 42);
        gold = [System.Drawing.Color]::FromArgb(234, 179, 8);
        title_ar = "البَرَاهِينُ العَتِيدَة";
        title_sub_ar = "فِي كَشفِ أَحوَالِ عَلِيِّ الحَلَبِيِّ";
        title_am = "አል-በራሂን አል-ዐቲዳህ (የመንሀጅ ደርስ)";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "المنهج والردود • መንሀጅ";
    },
    @{
        id = "siyanat_salafi";
        bg = [System.Drawing.Color]::FromArgb(17, 94, 89);
        gold = [System.Drawing.Color]::FromArgb(251, 191, 36);
        title_ar = "صِيَانَةُ السَّلَفِيّ";
        title_sub_ar = "مِن وَسوَسَةِ عَلِيِّ الحَلَبِيّ";
        title_am = "ሲያነቱ ሰለፊይ ሚን ወስወሰቲ ዐሊዪል ሐለቢ";
        author = "فضيلة الشيخ د. أحمد بازمول (شرح الشيخ اللتمي)";
        category = "المنهج والردود • መንሀጅ";
    },
    @{
        id = "qawlul_mufid";
        bg = [System.Drawing.Color]::FromArgb(6, 78, 59);
        gold = [System.Drawing.Color]::FromArgb(245, 158, 11);
        title_ar = "القَولُ المُفِيد";
        title_sub_ar = "عَلَى كِتَابِ التَّوحِيدِ";
        title_am = "ቀውሉል ሙፊድ ዐላ ኪታቢት ተውሒድ";
        author = "العلامة محمد بن صالح العثيمين رحمه الله";
        category = "العقيدة والتوحيد • ዐቂዳ";
    },
    @{
        id = "kashf_shubuhat";
        bg = [System.Drawing.Color]::FromArgb(136, 19, 55);
        gold = [System.Drawing.Color]::FromArgb(251, 191, 36);
        title_ar = "كَشفُ الشُّبُهَات";
        title_sub_ar = "فِي بَيَانِ التَّوحِيدِ الخَالِصِ";
        title_am = "ሸርሁ ከሽፉ ሹቡሃት (ኢማም ሙሐመድ)";
        author = "الإمام المجدد محمد بن عبد الوهاب رحمه الله";
        category = "العقيدة والتوحيد • ዐቂዳ";
    },
    @{
        id = "arbain_latamiyyah";
        bg = [System.Drawing.Color]::FromArgb(120, 53, 15);
        gold = [System.Drawing.Color]::FromArgb(253, 230, 138);
        title_ar = "الأَربَعُونَ اللَّتَمِيَّة";
        title_sub_ar = "فِي العَقَائِدِ وَالمَنَاهِجِ السَّلَفِيَّةِ";
        title_am = "አርበዒን አል–ለተሚይያህ ፊል-ዐቃኢዲ ወል-መናሂጅ";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "الحديث الشريف • ሐዲሥ";
    },
    @{
        id = "hadi_arwah";
        bg = [System.Drawing.Color]::FromArgb(6, 95, 70);
        gold = [System.Drawing.Color]::FromArgb(245, 158, 11);
        title_ar = "حَادِي الأَروَاح";
        title_sub_ar = "إِلَى بِلادِ الأَفرَاحِ (صِفَةُ الجَنَّةِ)";
        title_am = "ሓዲል አርዋሕ ኢላ ቢላዲል አፍራሕ";
        author = "الإمام ابن قيم الجوزية رحمه الله";
        category = "التزكية والرقائق • ተዝኪያ";
    },
    @{
        id = "bulugh_maram";
        bg = [System.Drawing.Color]::FromArgb(30, 58, 138);
        gold = [System.Drawing.Color]::FromArgb(252, 211, 77);
        title_ar = "بُلُوغُ المَرَامِ";
        title_sub_ar = "كِتَابُ الصِّيَامِ وَأَحكَامُهُ";
        title_am = "ኪታቡስ-ሲያም ሚን ቡሉጊል መራም";
        author = "الحافظ ابن حجر العسقلاني رحمه الله";
        category = "الفقه وأدلته • ፊቅህ";
    },
    @{
        id = "ajwibat_mufidah";
        bg = [System.Drawing.Color]::FromArgb(30, 41, 59);
        gold = [System.Drawing.Color]::FromArgb(56, 189, 248);
        title_ar = "الأَجوِبَةُ المُفِيدَة";
        title_sub_ar = "عَن أَسئِلَةِ المَنَاهِجِ الجَدِيدَةِ";
        title_am = "አል-አጅዊበቱል ሙፊዳህ ዐን አስኢለቲል መናሂጅ";
        author = "العلامة صالح بن فوزان الفوزان حفظه الله";
        category = "المنهج السلفي • መንሀጅ";
    },
    @{
        id = "tafsir_quran";
        bg = [System.Drawing.Color]::FromArgb(2, 44, 34);
        gold = [System.Drawing.Color]::FromArgb(245, 158, 11);
        title_ar = "تَفسِيرُ القُرآنِ الكَرِيم";
        title_sub_ar = "بَيَانُ مَعَانِي السُّوَرِ وَالآيَاتِ";
        title_am = "ተፍሲረል ቁርኣን አል-ከሪም";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "تفسير القرآن • ተፍሲር";
    },
    @{
        id = "silte_dawa";
        bg = [System.Drawing.Color]::FromArgb(14, 116, 144);
        gold = [System.Drawing.Color]::FromArgb(254, 240, 138);
        title_ar = "مَوَاعِظُ بِلُغَةِ السِّلتِي";
        title_sub_ar = "ሐጂስ ሸዠ በስልጥኛይ አፍ";
        title_am = "የስልጢኛ ደዕዋዎችና ምክሮች (ሐጂስ ሸዠ)";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "መዋዒዝ በስልጥኛ • Silt'e Dawa";
    },
    @{
        id = "alaa_allah";
        bg = [System.Drawing.Color]::FromArgb(7, 89, 133);
        gold = [System.Drawing.Color]::FromArgb(251, 191, 36);
        title_ar = "آلاءُ اللَّهِ فِي مَكَانَةِ";
        title_sub_ar = "لا إِلَهَ إِلاَّ اللَّهُ";
        title_am = "ኣላኡላህ ፊ መካነቲ ላ ኢላሀ ኢለሏህ";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "العقيدة والتوحيد • ዐቂዳ";
    },
    @{
        id = "sullam_wusul";
        bg = [System.Drawing.Color]::FromArgb(49, 46, 129);
        gold = [System.Drawing.Color]::FromArgb(253, 224, 71);
        title_ar = "سُلَّمُ الوُصُولِ";
        title_sub_ar = "إِلَى عِلمِ الأُصُولِ فِي التَّوحِيدِ";
        title_am = "ሱለም አል-ውሱል ኢላ ዒልሚል ኡሱል";
        author = "الشيخ حافظ بن أحمد الحكمي رحمه الله";
        category = "العقيدة والتوحيد • ዐቂዳ";
    },
    @{
        id = "iqtisad_itiqad";
        bg = [System.Drawing.Color]::FromArgb(88, 28, 135);
        gold = [System.Drawing.Color]::FromArgb(251, 191, 36);
        title_ar = "الاِقتِصَادُ فِي الاِعتِقَادِ";
        title_sub_ar = "فِي عَقِيدَةِ أَهلِ السُّنَّةِ";
        title_am = "አል-ኢቅቲሳድ ፊል-ኢዕቲቃድ (አል-መቅዲሲ)";
        author = "الحافظ عبد الغني المقدسي رحمه الله";
        category = "العقيدة والتوحيد • ዐቂዳ";
    },
    @{
        id = "aqidat_salaf";
        bg = [System.Drawing.Color]::FromArgb(19, 78, 74);
        gold = [System.Drawing.Color]::FromArgb(250, 204, 21);
        title_ar = "عَقِيدَةُ السَّلَفِ";
        title_sub_ar = "أَصحَابِ الحَدِيثِ";
        title_am = "ዐቂደቱ ሰለፍ አስሓቢል-ሐዲሥ";
        author = "الإمام أبو عثمان الصابوني رحمه الله";
        category = "العقيدة والتوحيد • ዐቂዳ";
    },
    @{
        id = "ilam_duat";
        bg = [System.Drawing.Color]::FromArgb(127, 29, 29);
        gold = [System.Drawing.Color]::FromArgb(253, 224, 71);
        title_ar = "إِعلَامُ الدُّعَاةِ";
        title_sub_ar = "بِسِمَاتِ المُمَيِّعَةِ وَالحَدَّادِيَّةِ الغُلَاةِ";
        title_am = "ኢዕላሙ ዱዓት (የመንሀጅ ኮርስ)";
        author = "شرح فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "المنهج والردود • መንሀጅ";
    },
    @{
        id = "irshad_berya";
        bg = [System.Drawing.Color]::FromArgb(51, 65, 85);
        gold = [System.Drawing.Color]::FromArgb(245, 158, 11);
        title_ar = "إِرشَادُ البَرِيَّةِ";
        title_sub_ar = "إِلَى المَنهَجِ السَّلَفِيِّ الصَّافِي";
        title_am = "ኢርሻዱል በሪያ (የሰለፊያ መንሀጅ)";
        author = "شرح فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "المنهج السلفي • መንሀጅ";
    },
    @{
        id = "shurut_salah";
        bg = [System.Drawing.Color]::FromArgb(21, 94, 117);
        gold = [System.Drawing.Color]::FromArgb(251, 191, 36);
        title_ar = "شُرُوطُ الصَّلَاةِ";
        title_sub_ar = "وَأَركَانُهَا وَوَاجِبَاتُهَا";
        title_am = "ሹሩጡ ሶላት ወአርካኑሃ";
        author = "الإمام محمد بن عبد الوهاب رحمه الله";
        category = "الفقه وأدلته • ፊቅህ";
    },
    @{
        id = "urjuzat_miiyyah";
        bg = [System.Drawing.Color]::FromArgb(113, 63, 18);
        gold = [System.Drawing.Color]::FromArgb(254, 240, 138);
        title_ar = "الأُرجُوزَةُ المِيئِيَّةُ";
        title_sub_ar = "فِي ذِكرِ حَالِ أَشرَفِ البَرِيَّةِ ﷺ";
        title_am = "አል-ኡርጁዘቱል ሚኢይያህ (የነቢዩ ﷺ ታሪክ)";
        author = "الإمام ابن أبي العز الحنفي رحمه الله";
        category = "السيرة والحديث • ሐዲሥና ሲራ";
    },
    @{
        id = "tafsir_surahs";
        bg = [System.Drawing.Color]::FromArgb(6, 78, 59);
        gold = [System.Drawing.Color]::FromArgb(253, 224, 71);
        title_ar = "تَفسِيرُ سُوَرٍ مُختَارَةٍ";
        title_sub_ar = "الفَاتِحَةُ • القَصَصُ • مَريَمُ • الرَّحمَنُ";
        title_am = "የተመረጡ ሱራዎች ተፍሲርና አስተንትኖ";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "تفسير القرآن • ተፍሲር";
    },
    @{
        id = "fatawa_series";
        bg = [System.Drawing.Color]::FromArgb(30, 64, 175);
        gold = [System.Drawing.Color]::FromArgb(253, 224, 71);
        title_ar = "الفَتَاوَى وَالمَسَائِلُ";
        title_sub_ar = "أَسئِلَةٌ وَأَجوِبَةٌ شَرعِيَّةٌ";
        title_am = "አል-ፈታዋ (ተከታታይ ጥያቄና መልሶች)";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "الفتاوى والفقه • ፈታዋና ፊቅህ";
    },
    @{
        id = "aqeedah_tawheed";
        bg = [System.Drawing.Color]::FromArgb(15, 118, 110);
        gold = [System.Drawing.Color]::FromArgb(251, 191, 36);
        title_ar = "دُرُوسُ التَّوحِيدِ وَالعَقِيدَةِ";
        title_sub_ar = "أَركَانُ الإِيمَانِ وَتَحقِيقُ التَّوحِيدِ";
        title_am = "የተውሒድና የዐቂዳ ኮርሶች";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "العقيدة والتوحيد • ዐቂዳ";
    },
    @{
        id = "rad_mumayyiah";
        bg = [System.Drawing.Color]::FromArgb(67, 56, 202);
        gold = [System.Drawing.Color]::FromArgb(253, 224, 71);
        title_ar = "الرُّدُودُ المَنهَجِيَّةُ السَّلَفِيَّةُ";
        title_sub_ar = "كَشفُ الشُّبُهَاتِ وَبَيَانُ المَنهَجِ";
        title_am = "መንሀጃዊ ረድዶችና የሱና መከላከያ";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "المنهج السلفي • መንሀጅ";
    },
    @{
        id = "ramadan_siyam";
        bg = [System.Drawing.Color]::FromArgb(91, 33, 182);
        gold = [System.Drawing.Color]::FromArgb(252, 211, 77);
        title_ar = "مَجَالِسُ رَمَضَانَ وَالصِّيَامِ";
        title_sub_ar = "أَحكَامُ الصِّيَامِ وَالزَّكَاةِ وَالعِيدِ";
        title_am = "የረመዷን፣ ፆምና ወቅታዊ ትምህርቶች";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "رمضان والمناسبات • ረመዷን";
    },
    @{
        id = "akhirah_jannah";
        bg = [System.Drawing.Color]::FromArgb(159, 18, 57);
        gold = [System.Drawing.Color]::FromArgb(253, 230, 138);
        title_ar = "الرَّقَائِقُ وَذِكرُ الدَّارِ الآخِرَةِ";
        title_sub_ar = "البَرزَخُ وَالصِّرَاطُ وَالجَنَّةُ وَالنَّارُ";
        title_am = "የዱንያና የአኼራ ጉዞ — ተዝኪያ";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "التزكية والرقائق • ተዝኪያ";
    },
    @{
        id = "debre_birhan";
        bg = [System.Drawing.Color]::FromArgb(17, 24, 39);
        gold = [System.Drawing.Color]::FromArgb(52, 211, 153);
        title_ar = "المُحَاضَرَاتُ وَالدَّورَاتُ العَامَّةُ";
        title_sub_ar = "مَوَاعِظُ وَتَوجِيهَاتٌ شَامِلَةٌ";
        title_am = "ተከታታይ የዳዕዋ ኮርሶችና ምክሮች";
        author = "فضيلة الشيخ عبد الحميد اللتمي حفظه الله";
        category = "المحاضرات العامة • ሙሓደራ";
    }
)

foreach ($b in $books) {
    $bmp = New-Object System.Drawing.Bitmap 600, 800
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    # Background
    $g.Clear($b.bg)

    # Outer Gold Border
    $penOuter = New-Object System.Drawing.Pen($b.gold, 8)
    $g.DrawRectangle($penOuter, 20, 20, 560, 760)
    $penOuter.Dispose()

    # Inner Gold Border
    $penInner = New-Object System.Drawing.Pen($b.gold, 2)
    $g.DrawRectangle($penInner, 35, 35, 530, 730)
    $penInner.Dispose()

    # Corner Ornaments
    $brushGold = New-Object System.Drawing.SolidBrush($b.gold)
    $g.FillEllipse($brushGold, 28, 28, 16, 16)
    $g.FillEllipse($brushGold, 556, 28, 16, 16)
    $g.FillEllipse($brushGold, 28, 756, 16, 16)
    $g.FillEllipse($brushGold, 556, 756, 16, 16)

    # Decorative Arch / Mihrab in Center
    $penArch = New-Object System.Drawing.Pen($b.gold, 3)
    $g.DrawRectangle($penArch, 60, 200, 480, 360)
    $penArch.Dispose()

    # Center Medallion
    $brushMed = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(50, 255, 255, 255))
    $g.FillEllipse($brushMed, 250, 215, 100, 100)
    $brushMed.Dispose()

    $penCircle = New-Object System.Drawing.Pen($b.gold, 3)
    $g.DrawEllipse($penCircle, 250, 215, 100, 100)
    $penCircle.Dispose()

    # String Formats
    $sfCenter = New-Object System.Drawing.StringFormat
    $sfCenter.Alignment = [System.Drawing.StringAlignment]::Center
    $sfCenter.LineAlignment = [System.Drawing.StringAlignment]::Center

    # Top Bismillah
    $fontBism = New-Object System.Drawing.Font("Arial", 16, [System.Drawing.FontStyle]::Bold)
    $g.DrawString("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", $fontBism, $brushGold, 300, 75, $sfCenter)
    $fontBism.Dispose()

    # Center Seal Star
    $fontStar = New-Object System.Drawing.Font("Arial", 28, [System.Drawing.FontStyle]::Bold)
    $g.DrawString("۞", $fontStar, $brushGold, 300, 265, $sfCenter)
    $fontStar.Dispose()

    # Arabic Main Title
    $fontTitleAr = New-Object System.Drawing.Font("Arial", 30, [System.Drawing.FontStyle]::Bold)
    $brushWhite = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $g.DrawString($b.title_ar, $fontTitleAr, $brushWhite, 300, 355, $sfCenter)
    $fontTitleAr.Dispose()

    # Arabic Subtitle
    $fontSubAr = New-Object System.Drawing.Font("Arial", 18, [System.Drawing.FontStyle]::Bold)
    $g.DrawString($b.title_sub_ar, $fontSubAr, $brushGold, 300, 415, $sfCenter)
    $fontSubAr.Dispose()

    # Amharic Title
    $fontAm = New-Object System.Drawing.Font("Segoe UI", 16, [System.Drawing.FontStyle]::Bold)
    $g.DrawString($b.title_am, $fontAm, $brushWhite, 300, 480, $sfCenter)
    $fontAm.Dispose()

    # Category Banner
    $fontCat = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)
    $brushMuted = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 255, 255, 255))
    $g.DrawString($b.category, $fontCat, $brushMuted, 300, 130, $sfCenter)
    $fontCat.Dispose()

    # Author Footer
    $fontAuth = New-Object System.Drawing.Font("Arial", 14, [System.Drawing.FontStyle]::Bold)
    $g.DrawString($b.author, $fontAuth, $brushGold, 300, 640, $sfCenter)
    $fontAuth.Dispose()

    # Institution
    $fontInst = New-Object System.Drawing.Font("Segoe UI", 11, [System.Drawing.FontStyle]::Regular)
    $g.DrawString("የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ የትምህርቶች ማዕከል • @abdulham", $fontInst, $brushMuted, 300, 680, $sfCenter)
    $fontInst.Dispose()

    $brushGold.Dispose()
    $brushWhite.Dispose()
    $brushMuted.Dispose()
    $sfCenter.Dispose()
    $g.Dispose()

    $outPath = "assets/covers/$($b.id).png"
    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "Generated: $outPath"
}

Write-Host "All 11 Book Covers generated successfully!"

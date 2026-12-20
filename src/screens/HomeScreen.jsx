import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { normalizeSearchText, formatDuration } from '../utils/textUtils';
import { BookReaderModal } from '../components/BookReaderModal';
import { AppLogo } from '../components/AppLogo';
import { getBookCover } from '../data/bookCovers';
import { useResponsiveLayout } from '../utils/responsive';
import { PALETTE, getCategoryColor, hexToRgba, getThemeTokens } from '../theme/palette';
import {
  FloatingIslamicSparkles,
  IslamicMosaicRibbon,
  LiveWaveBars,
  PulsingHaloRing,
  RubAlHizbStar,
} from '../components/IslamicGeometricArt';

const EDUCATIONAL_INSIGHTS = [
  {
    id: 'ins_knowledge',
    badge_am: 'የዕለቱ የዒልም መልዕክት',
    badge_ar: 'فائدة اليوم في طلب العلم',
    badge_en: 'Daily Knowledge Gem',
    arabic: '«مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا، سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ»',
    body_am: 'እውቀትን (ሸሪዓዊ ዒልምን) ለመፈለግ መንገድ የሄደ ሰው አላህ ወደ ጀነት የሚወስደውን መንገድ ያገራለታል። (ሶሒሕ ሙስሊም)',
    body_en: 'Whoever follows a path in pursuit of sacred knowledge, Allah will make easy for him a path to Paradise. (Sahih Muslim)',
    cta_am: 'የሐዲሥ ደርሶችን ክፈት',
    cta_ar: 'تصفح دروس الحديث',
    cta_en: 'Explore Hadith',
    categoryId: 'cat_hadith',
  },
  {
    id: 'ins_tawheed',
    badge_am: 'የተውሒድ መሠረት',
    badge_ar: 'أصل التوحيد والعقيدة',
    badge_en: 'Foundation of Tawheed',
    arabic: '«فَاعْلَمْ أَنَّهُ لَا إِلَٰهَ إِلَّا اللَّهُ وَاسْتَغْفِرْ لِذَنبِكَ»',
    body_am: 'ከማንኛውም ዒባዳ በፊት የተውሒድንና የዐቂዳን ትክክለኛ ትርጉም በቁርኣንና በሐዲሥ መማር የመጀመሪያው ግዴታ ነው።',
    body_en: 'Knowing the true meaning of La ilaha illallah with sound Aqeedah comes before every word and deed.',
    cta_am: 'የዐቂዳ ኪታቦችን ተማር',
    cta_ar: 'ابدأ بدروس العقيدة',
    cta_en: 'Study Aqeedah',
    categoryId: 'cat_aqeedah',
  },
  {
    id: 'ins_tafsir',
    badge_am: 'የቁርኣን ተደብቡር',
    badge_ar: 'تدبر القرآن الكريم',
    badge_en: 'Reflecting on the Quran',
    arabic: '«كِتَابٌ أَنزَلْنَاهُ إِلَيْكَ مُبَارَكٌ لِّيَدَّبَّرُوا آيَاتِهِ»',
    body_am: 'ቁርኣንን ከትክክለኛ ሰለፊያዊ ተፍሲር ጋር ማዳመጥና ማስተንተን የልብ ብርሃንና የኢማን ጥንካሬ ይሰጣል።',
    body_en: 'Listening to authentic Quran Tafsir illuminates the heart and deepens faith and practice.',
    cta_am: 'ተፍሲረል ቁርኣን አዳምጥ',
    cta_ar: 'استمع لتفسير القرآن',
    cta_en: 'Open Quran Tafsir',
    categoryId: 'cat_tafsir',
  },
];

export const HomeScreen = ({ onOpenProfile }) => {
  const {
    t,
    language,
    isRTL,
    theme,
    categories,
    series,
    lessons,
    pdfs,
    fatwas,
    continueListeningLesson,
    playbackPositions,
    recentlyPlayedLessons,
    setActiveTab,
    setLibraryTab,
    setSelectedLibraryCategoryId,
    setSelectedLibrarySeriesId,
    navigateToCategory,
    navigateToSeries,
    toggleFavorite,
    favoriteIds,
    downloadedIds,
    downloadProgress,
    startDownload,
    completedLessonIds,
    unlockedAchievementIds,
    getSeriesProgress,
    listeningStats,
    user,
    userXP,
    getStudentRank,
    isOffline,
    refreshNetworkStatus,
    isSyncing,
    lastSyncResult,
    syncWithTelegram,
    setIsUserDashboardVisible,
    reopenWelcomeSplash,
  } = useApp();

  const { playLesson, currentLesson, isPlaying } = useAudioPlayer();
  const isDark = theme === 'dark';
  const T = getThemeTokens(isDark);
  const {
    isSmallPhone,
    isTablet,
    horizontalPadding,
    contentWidth,
    innerWidth,
    gridGap,
    gridItemWidth,
  } = useResponsiveLayout(880);

  const kpiItemStyle = isSmallPhone
    ? { flexBasis: '47%', flexGrow: 1, minWidth: 110 }
    : { minWidth: 68 };
  const categoryCardWidth = Math.max(
    112,
    Math.min(165, Math.round(innerWidth * (isTablet ? 0.22 : 0.36)))
  );
  const historyCardWidth = Math.max(
    176,
    Math.min(250, Math.round(innerWidth * (isTablet ? 0.32 : 0.56)))
  );
  const seriesCoverSize = isSmallPhone ? 64 : isTablet ? 92 : 80;

  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [readingLesson, setReadingLesson] = useState(null);
  const [insightIndex, setInsightIndex] = useState(0);

  // Ambient hero & live status animations
  const [heroEntrance] = useState(() => new Animated.Value(0));
  const [orbBreath] = useState(() => new Animated.Value(0));
  const [livePulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.spring(heroEntrance, {
      toValue: 1,
      friction: 7,
      tension: 50,
      useNativeDriver: true,
    }).start();

    const orbLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(orbBreath, { toValue: 1, duration: 3400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(orbBreath, { toValue: 0, duration: 3400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    const dotLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(livePulse, { toValue: 1.45, duration: 1000, useNativeDriver: true }),
        Animated.timing(livePulse, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    );
    orbLoop.start();
    dotLoop.start();
    return () => {
      orbLoop.stop();
      dotLoop.stop();
    };
  }, [heroEntrance, orbBreath, livePulse]);

  const orbScale = orbBreath.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.12] });
  const orbShiftY = orbBreath.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });

  const salafiGreetingLine = React.useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) {
      return language === 'ar'
        ? 'طاب صباحكم بذكر الله والعلم النافع'
        : language === 'am'
          ? 'መልካም ጠዋት — አላህ በጠቃሚ ዒልም ይባርክዎ'
          : 'Blessed Morning • Seeking Beneficial Knowledge';
    }
    if (hr < 18) {
      return language === 'ar'
        ? 'طاب يومكم على الكتاب والسنة وفهم السلف'
        : language === 'am'
          ? 'መልካም ቀን — በቁርኣንና በሱና ጎዳና'
          : 'Blessed Day Upon the Quran & Sunnah';
    }
    return language === 'ar'
      ? 'طابت ليلتكم بالعلم والذكر والطمأنينة'
      : language === 'am'
        ? 'መልካም ምሽት — በዚክርና በዒልም የበራ ልብ'
        : 'Peaceful Evening in Remembrance & Study';
  }, [language]);

  const getTitle = (item) => {
    if (!item) return '';
    if (language === 'ar') return item.title_ar || item.name_ar;
    if (language === 'am') return item.title_am || item.name_am;
    return item.title_en || item.name_en;
  };

  const getDesc = (item) => {
    if (!item) return '';
    if (language === 'ar') return item.description_ar || item.description || '';
    if (language === 'am') return item.description_am || item.description || '';
    return item.description_en || item.description || '';
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await syncWithTelegram(true);
    setRefreshing(false);
  };

  const normalizedQuery = normalizeSearchText(searchQuery);
  const safeLessons = lessons || [];
  const filteredLessons = normalizedQuery
    ? safeLessons.filter((l) => {
      const titleAm = normalizeSearchText(l.title_am);
      const titleAr = normalizeSearchText(l.title_ar);
      const titleEn = normalizeSearchText(l.title_en);
      const speaker = normalizeSearchText(l.speaker);
      const book = normalizeSearchText(l.book_title);
      return (
        titleAm.includes(normalizedQuery) ||
        titleAr.includes(normalizedQuery) ||
        titleEn.includes(normalizedQuery) ||
        speaker.includes(normalizedQuery) ||
        book.includes(normalizedQuery)
      );
    })
    : safeLessons;

  const filteredSeries = normalizedQuery
    ? (series || []).filter(
      (s) =>
        normalizeSearchText(s.title_am).includes(normalizedQuery) ||
        normalizeSearchText(s.title_ar).includes(normalizedQuery) ||
        normalizeSearchText(s.title_en).includes(normalizedQuery) ||
        normalizeSearchText(s.author).includes(normalizedQuery)
    )
    : [];

  const filteredPdfs = normalizedQuery
    ? (pdfs || []).filter(
      (p) =>
        normalizeSearchText(p.title_am).includes(normalizedQuery) ||
        normalizeSearchText(p.description).includes(normalizedQuery) ||
        normalizeSearchText(p.filename).includes(normalizedQuery)
    )
    : [];

  const filteredFatwas = normalizedQuery
    ? (fatwas || []).filter(
      (f) =>
        normalizeSearchText(f.question_am).includes(normalizedQuery) ||
        normalizeSearchText(f.answer_am).includes(normalizedQuery) ||
        normalizeSearchText(f.categoryName).includes(normalizedQuery)
    )
    : [];

  const displayedLessons = searchQuery
    ? filteredLessons.slice(0, 25)
    : filteredLessons.slice(0, 15);
  const featuredSeriesList = (series || []).slice(0, 6);

  const continuePos = continueListeningLesson
    ? playbackPositions[continueListeningLesson.id] || 0
    : 0;
  const continueTotal = continueListeningLesson?.duration_sec || 1800;
  const continuePercent = Math.min(100, Math.round((continuePos / continueTotal) * 100));
  const currentRank = getStudentRank ? getStudentRank(userXP || 0) : null;
  const activeInsight = EDUCATIONAL_INSIGHTS[insightIndex % EDUCATIONAL_INSIGHTS.length];

  const openLibraryCategories = () => {
    setSelectedLibraryCategoryId(null);
    setSelectedLibrarySeriesId(null);
    setLibraryTab('categories');
    setActiveTab('library');
  };

  const openLibrarySeries = () => {
    setSelectedLibraryCategoryId(null);
    setSelectedLibrarySeriesId(null);
    setLibraryTab('series');
    setActiveTab('library');
  };

  const openLibraryPdfs = () => {
    setSelectedLibraryCategoryId(null);
    setSelectedLibrarySeriesId(null);
    setLibraryTab('pdfs');
    setActiveTab('library');
  };

  const aqeedahCount = categories.find((c) => c.id === 'cat_aqeedah')?.itemCount || 0;
  const manhajCount = categories.find((c) => c.id === 'cat_manhaj')?.itemCount || 0;
  const tafsirCount = categories.find((c) => c.id === 'cat_tafsir')?.itemCount || 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: T.bg }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingHorizontal: horizontalPadding,
          maxWidth: contentWidth,
          width: '100%',
          alignSelf: 'center',
        },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={PALETTE.teal}
          colors={[PALETTE.teal, PALETTE.goldBright]}
        />
      }
    >
      {/* Welcoming Hero Banner Card */}
      {!searchQuery && (
        <Animated.View
          style={[
            styles.welcomeBanner,
            isSmallPhone && { padding: 14, borderRadius: 20 },
            isTablet && { padding: 24 },
            isDark && styles.welcomeBannerDark,
            {
              opacity: heroEntrance,
              transform: [
                {
                  translateY: heroEntrance.interpolate({
                    inputRange: [0, 1],
                    outputRange: [12, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <IslamicMosaicRibbon height={4} style={styles.heroTopMosaic} />

          {/* Decorative animated Islamic jewel-toned ambient orbs & geometric sparkles */}
          <Animated.View
            pointerEvents="none"
            style={[styles.heroGlowOrbTop, { transform: [{ scale: orbScale }, { translateY: orbShiftY }] }]}
          />
          <Animated.View
            pointerEvents="none"
            style={[styles.heroGlowOrbBottom, { transform: [{ scale: orbScale }] }]}
          />
          <View pointerEvents="none" style={styles.heroGlowOrbIndigo} />
          <View pointerEvents="none" style={styles.heroGlowOrbRose} />
          <FloatingIslamicSparkles />

          {/* Top Bismillah + Replay Welcome Sparkle Row */}
          <View style={[styles.bismillahHeroRow, isRTL && styles.rtlRow]}>
            <View style={styles.bismillahHeroPill}>
              <Ionicons name="moon" size={11} color="#FDE68A" />
              <Text style={styles.bismillahHeroText}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Text>
            </View>
            {reopenWelcomeSplash && (
              <TouchableOpacity
                onPress={reopenWelcomeSplash}
                style={styles.replaySplashBtn}
                activeOpacity={0.8}
              >
                <Ionicons name="sparkles" size={12} color="#FDE68A" />
                <Text style={styles.replaySplashText}>
                  {language === 'ar' ? 'الترحيب' : language === 'am' ? 'መግቢያ' : 'Welcome'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={[styles.welcomeTopRow, isRTL && styles.rtlRow]}>
            <View style={[styles.welcomeTextCol, isRTL && { alignItems: 'flex-end' }]}>
              <View style={styles.salamBadge}>
                <Ionicons name="heart" size={11} color="#FDA4AF" />
                <Text style={[styles.salamText, isSmallPhone && { fontSize: 10 }]} numberOfLines={1}>
                  {language === 'ar'
                    ? 'السلام عليكم ورحمة الله وبركاته'
                    : language === 'am'
                      ? 'አሰላሙ ዐለይኩም ወራሕመቱላሂ ወበረካቱሁ'
                      : 'Assalamu Alaikum wa Rahmatullah'}
                </Text>
              </View>
              <Text
                style={[
                  styles.welcomeTitle,
                  isSmallPhone && { fontSize: 17.5 },
                  isTablet && { fontSize: 23 },
                ]}
                numberOfLines={2}
              >
                {language === 'ar'
                  ? `أهلاً بك، ${user?.name || 'طالب العلم'}`
                  : language === 'am'
                    ? `እንኳን በደህና መጡ፣ ${user?.name || 'ተማሪ'}`
                    : `Welcome, ${user?.name || 'Student'}`}
              </Text>
              <Text style={styles.timeBlessingText} numberOfLines={1}>
                {salafiGreetingLine}
              </Text>
              <Text style={[styles.welcomeSubtitle, isSmallPhone && { fontSize: 11.5 }]} numberOfLines={2}>
                {language === 'ar'
                  ? 'أكاديمية دروس الشيخ عبد الحميد اللتمي — علم نافع ومنهج سلف'
                  : language === 'am'
                    ? 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ ትምህርቶች፣ ኪታቦችና ፈታዋዎች'
                    : 'Authentic Salafi Lectures, Kitab Series & Audio Fatwas'}
              </Text>
            </View>

            <View style={styles.heroStarWrap}>
              <RubAlHizbStar
                size={isSmallPhone ? 78 : 92}
                primaryColor="#FDE68A"
                secondaryColor="#2DD4BF"
                opacity={0.55}
                speedMs={26000}
                style={{ position: 'absolute' }}
              />
              <PulsingHaloRing size={isSmallPhone ? 62 : 74} color="#FDE68A" duration={2400}>
                <TouchableOpacity onPress={onOpenProfile} activeOpacity={0.85} style={styles.heroLogoRing}>
                  <AppLogo size={isSmallPhone ? 46 : isTablet ? 60 : 54} showText={false} />
                </TouchableOpacity>
              </PulsingHaloRing>
            </View>
          </View>

          {/* Colorful Salafi Manhaj Pillars */}
          <View style={[styles.salafiPillarRow, isRTL && styles.rtlRow]}>
            {[
              {
                label: language === 'ar' ? 'الكتاب' : language === 'am' ? 'ቁርኣን' : 'Quran',
                color: '#34D399',
                bg: 'rgba(16, 185, 129, 0.2)',
                icon: 'book',
              },
              {
                label: language === 'ar' ? 'السنة' : language === 'am' ? 'ሐዲሥ' : 'Sunnah',
                color: '#FCD34D',
                bg: 'rgba(245, 158, 11, 0.22)',
                icon: 'sparkles',
              },
              {
                label: language === 'ar' ? 'منهج السلف' : language === 'am' ? 'መንሐጀ ሰለፍ' : 'Salaf Manhaj',
                color: '#A5B4FC',
                bg: 'rgba(99, 102, 241, 0.24)',
                icon: 'compass',
              },
            ].map((p, idx) => (
              <View key={idx} style={[styles.salafiPillarChip, { backgroundColor: p.bg, borderColor: p.color }]}>
                <Ionicons name={p.icon} size={11} color={p.color} />
                <Text style={styles.salafiPillarText}>{p.label}</Text>
              </View>
            ))}
          </View>

          {/* Live Indicative Curriculum Stats Grid inside Welcome Banner */}
          <View style={[styles.kpiGrid, { gap: isSmallPhone ? 6 : 8 }, isRTL && styles.rtlRow]}>
            <TouchableOpacity
              style={[styles.kpiItem, kpiItemStyle, { borderColor: 'rgba(45, 212, 191, 0.35)' }]}
              onPress={openLibraryCategories}
              activeOpacity={0.8}
            >
              <View style={[styles.kpiIconDot, { backgroundColor: 'rgba(45, 212, 191, 0.22)' }]}>
                <Ionicons name="headset" size={13} color="#5EEAD4" />
              </View>
              <Text style={[styles.kpiNum, isSmallPhone && { fontSize: 15 }]}>{safeLessons.length}</Text>
              <Text style={styles.kpiLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {language === 'ar' ? 'درساً' : language === 'am' ? 'ደርሶች' : 'Lessons'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.kpiItem, kpiItemStyle, { borderColor: 'rgba(253, 230, 138, 0.38)' }]}
              onPress={openLibrarySeries}
              activeOpacity={0.8}
            >
              <View style={[styles.kpiIconDot, { backgroundColor: 'rgba(251, 191, 36, 0.22)' }]}>
                <Ionicons name="library" size={13} color="#FDE68A" />
              </View>
              <Text style={[styles.kpiNum, isSmallPhone && { fontSize: 15 }]}>{(series || []).length}</Text>
              <Text style={styles.kpiLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {language === 'ar' ? 'سلاسل' : language === 'am' ? 'ኪታቦች' : 'Series'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.kpiItem, kpiItemStyle, { borderColor: 'rgba(96, 165, 250, 0.38)' }]}
              onPress={() => setActiveTab('newsFatwa')}
              activeOpacity={0.8}
            >
              <View style={[styles.kpiIconDot, { backgroundColor: 'rgba(96, 165, 250, 0.22)' }]}>
                <Ionicons name="help-buoy" size={13} color="#93C5FD" />
              </View>
              <Text style={[styles.kpiNum, isSmallPhone && { fontSize: 15 }]}>{(fatwas || []).length}</Text>
              <Text style={styles.kpiLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {language === 'ar' ? 'فتوى' : language === 'am' ? 'ፈታዋ' : 'Fatwas'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.kpiItem, kpiItemStyle, { borderColor: 'rgba(251, 113, 133, 0.38)' }]}
              onPress={openLibraryPdfs}
              activeOpacity={0.8}
            >
              <View style={[styles.kpiIconDot, { backgroundColor: 'rgba(251, 113, 133, 0.22)' }]}>
                <Ionicons name="document-text" size={13} color="#FDA4AF" />
              </View>
              <Text style={[styles.kpiNum, isSmallPhone && { fontSize: 15 }]}>{(pdfs || []).length}</Text>
              <Text style={styles.kpiLabel} numberOfLines={1}>PDF</Text>
            </TouchableOpacity>
          </View>

          {/* Primary Welcome Action Buttons */}
          <View style={[styles.welcomeCtaRow, isRTL && styles.rtlRow, { gap: isSmallPhone ? 8 : 10 }]}>
            <TouchableOpacity
              style={[styles.welcomePrimaryBtn, isSmallPhone && { flexBasis: '100%' }]}
              onPress={() =>
                continueListeningLesson
                  ? playLesson(continueListeningLesson, continuePos)
                  : setActiveTab('library')
              }
              activeOpacity={0.85}
            >
              {isPlaying && currentLesson ? (
                <LiveWaveBars active color="#047857" height={16} />
              ) : (
                <Ionicons name="play-circle" size={19} color="#022C22" />
              )}
              <Text style={styles.welcomePrimaryBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                {language === 'ar'
                  ? 'ابدأ الاستماع الآن'
                  : language === 'am'
                    ? 'ደርስ መከታተል ጀምር'
                    : 'Start Learning'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.welcomeSecondaryBtn, isSmallPhone && { flexBasis: '100%' }]}
              onPress={() => setActiveTab('downloads')}
              activeOpacity={0.85}
            >
              <Ionicons name="cloud-done" size={16} color="#5EEAD4" />
              <Text style={styles.welcomeSecondaryBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                {language === 'ar'
                  ? `أوفلاين (${downloadedIds.size})`
                  : language === 'am'
                    ? `ከመስመር ውጭ (${downloadedIds.size})`
                    : `Offline (${downloadedIds.size})`}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}

      {/* Search Input Bar (FR-APP-40 & FR-APP-41) */}
      <View
        style={[
          styles.searchBar,
          { backgroundColor: T.bgElevated, borderColor: T.border },
          T.cardShadow,
          isRTL && styles.rtlRow,
        ]}
      >
        <View style={[styles.searchIconPill, { backgroundColor: isDark ? '#134E4A' : '#CCFBF1' }]}>
          <Ionicons name="search" size={17} color={T.primary} />
        </View>
        <TextInput
          style={[styles.searchInput, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
          placeholder={t.searchPlaceholder}
          placeholderTextColor={T.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={19} color={T.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Live Channel Sync & Offline Mode Status Strip */}
      <View
        style={[
          styles.syncBar,
          isDark && styles.syncBarDark,
          isOffline && styles.syncBarOffline,
          isOffline && isDark && styles.syncBarOfflineDark,
        ]}
      >
        <View style={styles.syncLeft}>
          <Animated.View
            style={[
              styles.liveDot,
              isSyncing && styles.liveDotSyncing,
              isOffline && { backgroundColor: '#D97706' },
              !isOffline && { transform: [{ scale: livePulse }] },
            ]}
          />
          <Text
            style={[
              styles.syncText,
              isDark && styles.syncTextDark,
              isOffline && { color: isDark ? '#FCD34D' : '#B45309' },
            ]}
            numberOfLines={1}
          >
            {isOffline
              ? language === 'ar'
                ? `وضع عدم الاتصال • ${downloadedIds.size} دروس جاهزة أوفلاين`
                : language === 'am'
                  ? `ከመስመር ውጭ (Offline) • ${downloadedIds.size} የወረዱ ደርሶች ይሰራሉ`
                  : `Offline Mode • ${downloadedIds.size} audio lessons ready offline`
              : isSyncing
                ? 'ከቴሌግራም ቻናል ጋር በማመሳሰል ላይ...'
                : lastSyncResult?.message || '@abdulham ይፋዊ ቻናል ቀጥታ ግንኙነት'}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.syncBtn, isDark && styles.syncBtnDark, isSyncing && { opacity: 0.6 }]}
          onPress={() => (isOffline ? refreshNetworkStatus() : syncWithTelegram(true))}
          disabled={isSyncing}
        >
          <Ionicons
            name={isOffline ? 'refresh' : isSyncing ? 'sync' : 'cloud-download-outline'}
            size={13}
            color={isDark ? '#5EEAD4' : '#0D9488'}
          />
          <Text style={[styles.syncBtnText, isDark && { color: '#5EEAD4' }]}>
            {isSyncing
              ? '...'
              : isOffline
                ? language === 'ar'
                  ? 'إعادة الاتصال'
                  : language === 'am'
                    ? 'እንደገና ሞክር'
                    : 'Reconnect'
                : language === 'ar'
                  ? 'تحديث'
                  : language === 'am'
                    ? 'አድስ (Sync)'
                    : 'Sync'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Quick Student Dashboard & Goals Card */}
      <TouchableOpacity
        style={[
          styles.dashboardCard,
          {
            flexDirection: isRTL ? 'row-reverse' : 'row',
            backgroundColor: isDark ? '#14213D' : '#EEF2FF',
            borderColor: isDark ? '#312E81' : '#C7D2FE',
          },
          T.cardShadow,
        ]}
        onPress={() => setIsUserDashboardVisible(true)}
        activeOpacity={0.85}
      >
        <View
          style={[
            styles.dashboardIconBox,
            { backgroundColor: isDark ? '#312E81' : '#4F46E5' },
          ]}
        >
          <Ionicons name="stats-chart" size={18} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: T.text, fontSize: 13.5, fontWeight: '800' }} numberOfLines={1}>
            {language === 'am' ? 'ግቦች፣ እድገት & Activity Graph' : language === 'ar' ? 'لوحتي وأهدافي' : 'Student Dashboard & Goals'}
          </Text>
          <Text style={{ color: isDark ? '#A5B4FC' : '#4338CA', fontSize: 11.5, marginTop: 2, fontWeight: '600' }} numberOfLines={1}>
            {language === 'am' ? 'የጥናት ሰዓት፣ ሜዳሊያዎች እና ዕለታዊ ግቦች' : 'Track daily goals, streaks & 16-week heatmap'}
          </Text>
        </View>
        <View style={[styles.dashboardArrowPill, { backgroundColor: isDark ? '#1E1B4B' : '#FFFFFF' }]}>
          <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color={isDark ? '#A5B4FC' : '#4F46E5'} />
        </View>
      </TouchableOpacity>

      {/* Educational Daily Knowledge & Hadith Benefit Card */}
      {!searchQuery && (
        <View style={[styles.insightCard, isDark && styles.insightCardDark, T.cardShadow]}>
          <View style={styles.insightAccentBar} />
          <View style={[styles.insightHeaderRow, isRTL && styles.rtlRow]}>
            <View style={[styles.insightBadge, isDark && { backgroundColor: '#451A03' }]}>
              <Ionicons name="sparkles" size={13} color="#F59E0B" />
              <Text style={[styles.insightBadgeText, isDark && { color: '#FDE68A' }]}>
                {language === 'ar'
                  ? activeInsight.badge_ar
                  : language === 'am'
                    ? activeInsight.badge_am
                    : activeInsight.badge_en}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setInsightIndex((prev) => prev + 1)}
              style={[styles.insightNextBtn, { backgroundColor: isDark ? '#16273A' : '#FFFFFF' }]}
            >
              <Text style={[styles.insightNextText, isDark && { color: '#5EEAD4' }]}>
                {language === 'ar' ? 'التالي' : language === 'am' ? 'ቀጣይ' : 'Next'}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={isDark ? '#5EEAD4' : '#0D9488'} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.insightArabic, isDark && { color: '#FDE68A' }]}>
            {activeInsight.arabic}
          </Text>
          <Text style={[styles.insightBody, isDark && styles.textMutedDark, isRTL && { textAlign: 'right' }]}>
            {language === 'en' ? activeInsight.body_en : activeInsight.body_am}
          </Text>

          <TouchableOpacity
            style={[styles.insightCtaBtn, isDark && styles.insightCtaBtnDark, isRTL && styles.rtlRow, isRTL && { alignSelf: 'flex-end' }]}
            onPress={() => navigateToCategory(activeInsight.categoryId)}
            activeOpacity={0.8}
          >
            <Text style={styles.insightCtaText}>
              {language === 'ar'
                ? activeInsight.cta_ar
                : language === 'am'
                  ? activeInsight.cta_am
                  : activeInsight.cta_en}
            </Text>
            <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={14} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}

      {/* Indicative 2x2 Learning Tracks Guide */}
      {!searchQuery && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? 'مسارات التعلّم السريعة'
              : language === 'am'
                ? 'ፈጣን የትምህርት መምሪያ'
                : 'Guided Learning Tracks'}
          </Text>
          <View style={[styles.trackGrid, { gap: gridGap }]}>
            {[
              {
                key: 'aqeedah',
                color: '#0D9488',
                bgLight: '#F0FDFA',
                bgDark: '#0C2927',
                borderLight: '#99F6E4',
                icon: 'shield-checkmark',
                title: language === 'ar' ? 'العقيدة والتوحيد' : language === 'am' ? 'ዐቂዳና ተውሒድ' : 'Aqeedah & Creed',
                sub: `${aqeedahCount} ${t.lessonCount} • ${language === 'am' ? 'መሠረታዊ' : 'Foundations'}`,
                onPress: () => navigateToCategory('cat_aqeedah'),
              },
              {
                key: 'manhaj',
                color: '#4F46E5',
                bgLight: '#EEF2FF',
                bgDark: '#171C3B',
                borderLight: '#C7D2FE',
                icon: 'compass',
                title: language === 'ar' ? 'المنهج والردود' : language === 'am' ? 'መንሐጅና ረድዶች' : 'Manhaj & Clarity',
                sub: `${manhajCount} ${t.lessonCount} • ${language === 'am' ? 'የሱና መንገድ' : 'Salafi Manhaj'}`,
                onPress: () => navigateToCategory('cat_manhaj'),
              },
              {
                key: 'fatwa',
                color: '#2563EB',
                bgLight: '#EFF6FF',
                bgDark: '#11223F',
                borderLight: '#BFDBFE',
                icon: 'volume-high',
                title: language === 'ar' ? 'الفتاوى الصوتية' : language === 'am' ? 'የድምፅ ፈታዋዎች' : 'Audio Fatwa Q&A',
                sub: `${(fatwas || []).length} ${language === 'am' ? 'ጥያቄና መልስ' : 'Audio Q&As'}`,
                onPress: () => setActiveTab('newsFatwa'),
              },
              {
                key: 'pdfs',
                color: '#D97706',
                bgLight: '#FFFBEB',
                bgDark: '#2A1E0A',
                borderLight: '#FDE68A',
                icon: 'document-text',
                title: language === 'ar' ? 'كتب الـ PDF' : language === 'am' ? 'የPDF ኪታቦች' : 'Kitab PDF Library',
                sub: `${(pdfs || []).length} ${language === 'am' ? 'መጽሐፍት • Offline' : 'Books • Any Reader'}`,
                onPress: openLibraryPdfs,
              },
            ].map((track) => (
              <TouchableOpacity
                key={track.key}
                style={[
                  styles.trackCard,
                  {
                    width: gridItemWidth,
                    padding: isSmallPhone ? 11 : 13,
                    backgroundColor: isDark ? track.bgDark : track.bgLight,
                    borderColor: isDark ? hexToRgba(track.color, 0.4) : track.borderLight,
                  },
                  T.cardShadow,
                ]}
                onPress={track.onPress}
                activeOpacity={0.82}
              >
                <View style={styles.trackTopRow}>
                  <View style={[styles.trackIcon, { backgroundColor: track.color }]}>
                    <Ionicons name={track.icon} size={19} color="#FFFFFF" />
                  </View>
                  <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={15} color={track.color} />
                </View>
                <Text style={[styles.trackTitle, isDark && styles.textLight]} numberOfLines={1}>
                  {track.title}
                </Text>
                <Text style={[styles.trackSub, { color: isDark ? hexToRgba(track.color, 0.95) : track.color }]} numberOfLines={1}>
                  {track.sub}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Featured Full Quran Tafsir Highlight Card */}
          <TouchableOpacity
            style={[styles.tafsirFeatureCard, isDark && styles.tafsirFeatureCardDark, T.cardShadow, isRTL && styles.rtlRow]}
            onPress={() => navigateToCategory('cat_tafsir')}
            activeOpacity={0.85}
          >
            <View style={styles.tafsirFeatureIcon}>
              <Ionicons name="book" size={22} color="#FFFFFF" />
            </View>
            <View style={[styles.tafsirFeatureBody, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.tafsirFeatureTitle, isDark && styles.textLight]} numberOfLines={1}>
                {language === 'ar'
                  ? 'التفسير الكامل للقرآن الكريم (الفاتحة ← الأنعام + عمّ)'
                  : language === 'am'
                    ? 'ሙሉ የቁርአን ተፍሲር (ፋቲሓ → አንዓም + ጁዝ ዐምማ)'
                    : 'Full Quran Tafsir (Al-Fatihah → Al-An\'am + Juz Amma)'}
              </Text>
              <Text style={[styles.tafsirFeatureSub, isDark && { color: '#6EE7B7' }]} numberOfLines={1}>
                {tafsirCount} {t.lessonCount} • {language === 'ar' ? 'مع صفحات المصحف PDF' : language === 'am' ? 'ከሙስሐፍ PDF ጋር • Offline Ready' : 'Includes Surah Mushaf PDFs'}
              </Text>
            </View>
            <View style={styles.tafsirChevronPill}>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={17} color="#059669" />
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Daily Progress & Achievement Tracker Strip */}
      {!searchQuery && onOpenProfile && (
        <TouchableOpacity
          style={[styles.progressStrip, isDark && styles.progressStripDark, T.cardShadow]}
          onPress={onOpenProfile}
          activeOpacity={0.85}
        >
          <View style={[styles.progressStripRow, isRTL && styles.rtlRow]}>
            <View style={[styles.progressFlameBadge, isDark && { backgroundColor: '#451A03' }]}>
              <Text style={{ fontSize: 19 }}>{currentRank?.badge || '🔥'}</Text>
            </View>

            <View style={[styles.progressStripInfo, isRTL && { alignItems: 'flex-end' }]}>
              <View style={[styles.progressStripHeader, isRTL && styles.rtlRow]}>
                <Text style={[styles.progressStripTitle, isDark && styles.textLight]}>
                  {currentRank ? (language === 'ar' ? currentRank.name_ar : currentRank.name_am) : (language === 'ar' ? 'هدف الاستماع اليومي' : 'የዛሬ የደርስ ግብ')} • {userXP || 0} XP
                </Text>
                <View style={styles.streakBadgeMini}>
                  <Text style={styles.progressStreakText}>
                    🔥 {listeningStats.streakDays} {language === 'ar' ? 'أيام' : 'ቀናት'}
                  </Text>
                </View>
              </View>

              <View style={[styles.progressMiniTrack, isDark && { backgroundColor: '#203247' }]}>
                <View
                  style={[
                    styles.progressMiniFill,
                    {
                      width: `${Math.min(
                        100,
                        Math.round((listeningStats.todayMinutes / (user.dailyGoalMinutes || 30)) * 100)
                      )}%`,
                    },
                  ]}
                />
              </View>

              <View style={[styles.progressFooterRow, isRTL && styles.rtlRow]}>
                <Text style={[styles.progressMinsText, isDark && styles.textMutedDark]}>
                  {listeningStats.todayMinutes}/{user.dailyGoalMinutes} {language === 'ar' ? 'دقيقة' : 'ደቂቃ'} • {completedLessonIds.size} {language === 'am' ? 'ተጠናቀዋል' : 'done'} • {unlockedAchievementIds.size} 🏆
                </Text>
                <Text style={styles.viewProfilePill}>
                  {language === 'ar' ? 'الإنجازات ←' : 'ፕሮፋይል →'}
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      )}

      {/* Continue Listening Card (FR-APP-02 & FR-APP-23) */}
      {continueListeningLesson && !searchQuery && (
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
          >
            {t.continueListening}
          </Text>

          <View style={[styles.continueCard, isDark && styles.continueCardDark, T.cardShadow]}>
            <View style={[styles.continueTopRow, isRTL && styles.rtlRow]}>
              <Image
                source={getBookCover(continueListeningLesson.seriesId)}
                style={styles.continueCoverImg}
                resizeMode="cover"
              />

              <View style={[styles.continueInfo, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.continueTitle, isDark && styles.textLight]} numberOfLines={1}>
                  {getTitle(continueListeningLesson)}
                </Text>
                <Text style={[styles.continueSpeaker, isDark && styles.textMutedDark]}>
                  {continueListeningLesson.speaker}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.continuePlayBtn}
                onPress={() => playLesson(continueListeningLesson, continuePos)}
              >
                <Ionicons
                  name={
                    currentLesson?.id === continueListeningLesson.id && isPlaying
                      ? 'pause'
                      : 'play'
                  }
                  size={20}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            </View>

            {/* Progress track */}
            <View style={[styles.progressTrack, isDark && { backgroundColor: '#203247' }]}>
              <View style={[styles.progressFill, { width: `${continuePercent}%` }]} />
            </View>
            <View style={[styles.continueMetaRow, isRTL && styles.rtlRow]}>
              <Text style={[styles.metaText, { color: T.primary, fontWeight: '700' }]}>
                {continuePercent}% completed
              </Text>
              <Text style={[styles.metaText, isDark && styles.textMutedDark]}>
                {formatDuration(continueTotal - continuePos)} remaining
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Recently Played / Listening History (FR-APP-43) */}
      {!searchQuery && recentlyPlayedLessons.length > 0 && (
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
          >
            {language === 'ar' ? 'سجل الاستماع الحديث' : language === 'am' ? 'በቅርብ የተደመጡ' : 'Recently Played'}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.historyRow, isRTL && { flexDirection: 'row-reverse' }]}
          >
            {recentlyPlayedLessons.map((rec) => {
              const recColor = getCategoryColor(rec.categoryId, PALETTE.teal);
              return (
                <TouchableOpacity
                  key={rec.id}
                  style={[
                    styles.historyPill,
                    { width: historyCardWidth, borderColor: isDark ? hexToRgba(recColor, 0.35) : hexToRgba(recColor, 0.25) },
                    isDark && styles.historyPillDark,
                    T.cardShadow,
                  ]}
                  onPress={() => playLesson(rec)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.historyIconBox, { backgroundColor: hexToRgba(recColor, 0.16) }]}>
                    <Ionicons name="play" size={16} color={recColor} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.historyTitle, isDark && styles.textLight]} numberOfLines={1}>
                      {getTitle(rec)}
                    </Text>
                    <Text style={[styles.historySub, isDark && styles.textMutedDark]}>
                      {formatDuration(rec.duration_sec)}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Global Search Matched Series, Fatwas & PDFs */}
      {Boolean(normalizedQuery) && (
        <View style={styles.section}>
          {filteredSeries.length > 0 && (
            <View style={{ marginBottom: 14 }}>
              <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                {language === 'ar' ? `السلاسل المطابقة (${filteredSeries.length})` : language === 'am' ? `የተገኙ ኪታቦች (${filteredSeries.length})` : `Matching Series (${filteredSeries.length})`}
              </Text>
              {filteredSeries.slice(0, 6).map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.seriesCard, isDark && styles.seriesCardDark, T.cardShadow, isRTL && styles.rtlRow]}
                  onPress={() => navigateToSeries(s.id)}
                  activeOpacity={0.8}
                >
                  <Image
                    source={getBookCover(s.id)}
                    style={[styles.seriesCover, { width: seriesCoverSize, height: seriesCoverSize }]}
                    resizeMode="cover"
                  />
                  <View style={[styles.seriesInfo, isRTL && { alignItems: 'flex-end' }]}>
                    <Text style={[styles.seriesTitle, isDark && styles.textLight]} numberOfLines={1}>{getTitle(s)}</Text>
                    <Text style={[styles.seriesAuthor, isDark && { color: '#5EEAD4' }]} numberOfLines={1}>{s.author}</Text>
                    <Text style={[styles.seriesPartsText, isDark && styles.textMutedDark]}>{s.total_parts} {t.lessonCount}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {filteredFatwas.length > 0 && (
            <View style={{ marginBottom: 14 }}>
              <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                {language === 'ar' ? `الفتاوى المطابقة (${filteredFatwas.length})` : language === 'am' ? `የተገኙ ፈታዋዎች (${filteredFatwas.length})` : `Matching Fatwas (${filteredFatwas.length})`}
              </Text>
              {filteredFatwas.slice(0, 5).map((fw) => (
                <TouchableOpacity
                  key={fw.id}
                  style={[styles.lessonCard, isDark && styles.lessonCardDark, T.cardShadow, isRTL && styles.rtlRow]}
                  onPress={() => {
                    if (fw.answer_audio_url) {
                      playLesson({
                        id: fw.id,
                        categoryId: 'cat_fiqh',
                        title_am: fw.question_am,
                        title_ar: fw.question_ar,
                        title_en: fw.question_en,
                        speaker: fw.scholar,
                        audio_url: fw.answer_audio_url,
                        telegram_msg_id: fw.audio_msg_id || fw.telegram_msg_id,
                        duration_sec: fw.duration_sec || 300,
                        size_mb: fw.size_mb || 2.0,
                        matn_text: fw.matn_text || fw.answer_am,
                        published_at: fw.published_at,
                      });
                    } else {
                      setActiveTab('newsFatwa');
                    }
                  }}
                >
                  <View style={[styles.lessonPlayBadge, { backgroundColor: hexToRgba('#2563EB', 0.14) }]}>
                    <Ionicons name={fw.answer_audio_url ? 'volume-high' : 'help-circle-outline'} size={22} color="#2563EB" />
                  </View>
                  <View style={[styles.lessonDetails, isRTL && { alignItems: 'flex-end' }]}>
                    <Text style={[styles.lessonTitle, isDark && styles.textLight]} numberOfLines={2}>{fw.question_am}</Text>
                    <Text style={[styles.metaSmall, isDark && styles.textMutedDark]}>{fw.categoryName}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {filteredPdfs.length > 0 && (
            <View style={{ marginBottom: 10 }}>
              <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                {language === 'ar' ? `كتب PDF (${filteredPdfs.length})` : language === 'am' ? `የተገኙ PDF ኪታቦች (${filteredPdfs.length})` : `Matching PDF Books (${filteredPdfs.length})`}
              </Text>
              {filteredPdfs.slice(0, 5).map((pdf) => (
                <TouchableOpacity
                  key={pdf.id}
                  style={[styles.lessonCard, isDark && styles.lessonCardDark, T.cardShadow, isRTL && styles.rtlRow]}
                  onPress={openLibraryPdfs}
                >
                  <View style={[styles.lessonPlayBadge, { backgroundColor: hexToRgba('#DC2626', 0.14) }]}>
                    <Ionicons name="document-text" size={22} color="#DC2626" />
                  </View>
                  <View style={[styles.lessonDetails, isRTL && { alignItems: 'flex-end' }]}>
                    <Text style={[styles.lessonTitle, isDark && styles.textLight]} numberOfLines={1}>{getTitle(pdf)}</Text>
                    <Text style={[styles.metaSmall, isDark && styles.textMutedDark]}>PDF • {pdf.size_mb} MB</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Category Shortcuts Row */}
      {!searchQuery && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, isRTL && styles.rtlRow]}>
            <Text style={[styles.sectionTitle, { marginBottom: 0 }, isDark && styles.textLight]}>{t.categories}</Text>
            <TouchableOpacity style={styles.seeAllPill} onPress={openLibraryCategories}>
              <Text style={styles.seeAllText}>{t.all} →</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.categoryRow, isRTL && { flexDirection: 'row-reverse' }]}
          >
            {categories.map((cat) => {
              const catCol = cat.color || getCategoryColor(cat.id);
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryPill,
                    {
                      width: categoryCardWidth,
                      backgroundColor: isDark ? hexToRgba(catCol, 0.13) : hexToRgba(catCol, 0.07),
                      borderColor: isDark ? hexToRgba(catCol, 0.35) : hexToRgba(catCol, 0.28),
                    },
                  ]}
                  onPress={() => navigateToCategory(cat.id)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.categoryIconCircle, { backgroundColor: catCol }]}>
                    <Ionicons name={cat.icon || 'book'} size={18} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.categoryName, isDark && styles.textLight]} numberOfLines={1}>
                    {getTitle(cat)}
                  </Text>
                  <Text style={[styles.categoryCount, { color: catCol, fontWeight: '700' }]} numberOfLines={1}>
                    {cat.itemCount} {t.lessonCount}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Latest Lessons List */}
      <View style={styles.section}>
        <Text
          style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
        >
          {searchQuery ? `Search Results (${filteredLessons.length})` : t.latestLessons}
        </Text>

        {displayedLessons.map((item) => {
          const isCurrent = currentLesson?.id === item.id;
          const isDownloaded = downloadedIds.has(item.id);
          const dlProgress = downloadProgress[item.id];
          const catColor = getCategoryColor(item.categoryId, PALETTE.teal);

          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.lessonCard,
                { borderLeftWidth: isRTL ? 1 : 4, borderRightWidth: isRTL ? 4 : 1 },
                { borderLeftColor: isRTL ? T.border : catColor, borderRightColor: isRTL ? catColor : T.border },
                isSmallPhone && { padding: 10, gap: 8 },
                isDark && styles.lessonCardDark,
                isCurrent && (isDark ? styles.lessonCardCurrentDark : styles.lessonCardCurrent),
                T.cardShadow,
                isRTL && styles.rtlRow,
              ]}
              onPress={() => playLesson(item)}
              activeOpacity={0.82}
            >
              <View
                style={[
                  styles.lessonPlayBadge,
                  {
                    backgroundColor: isCurrent ? catColor : hexToRgba(catColor, isDark ? 0.22 : 0.13),
                  },
                ]}
              >
                {isCurrent && isPlaying ? (
                  <LiveWaveBars active color="#FFFFFF" height={15} />
                ) : (
                  <Ionicons
                    name={isCurrent && isPlaying ? 'pause' : 'play'}
                    size={isSmallPhone ? 17 : 19}
                    color={isCurrent ? '#FFFFFF' : catColor}
                  />
                )}
              </View>

              <View style={[styles.lessonDetails, isRTL && { alignItems: 'flex-end' }]}>
                <Text
                  style={[
                    styles.lessonTitle,
                    isDark && styles.textLight,
                    isCurrent && { color: catColor },
                  ]}
                  numberOfLines={1}
                >
                  {getTitle(item)}
                </Text>
                <Text style={[styles.lessonSpeaker, isDark && styles.textMutedDark]}>
                  {item.speaker} {item.part ? `• ${t.part} ${item.part}` : ''}
                </Text>
                <View style={[styles.lessonMeta, isRTL && styles.rtlRow]}>
                  {completedLessonIds.has(item.id) && (
                    <View style={styles.completedLessonBadge}>
                      <Ionicons name="checkmark-circle" size={11} color="#059669" />
                      <Text style={styles.completedLessonBadgeText}>
                        {language === 'ar' ? 'مكتمل' : 'ተጠናቋል'}
                      </Text>
                    </View>
                  )}
                  {(item.book_title || item.book_pdf_url || item.matn_text) && (
                    <TouchableOpacity
                      style={styles.bookBadge}
                      onPress={(e) => {
                        e.stopPropagation();
                        setReadingLesson(item);
                      }}
                    >
                      <Ionicons name={item.book_pdf_url ? 'document-text-outline' : 'book-outline'} size={11} color="#B45309" />
                      <Text style={styles.bookBadgeText}>
                        {item.book_pdf_url
                          ? language === 'ar'
                            ? 'PDF + نص'
                            : language === 'am'
                              ? 'PDF እና ፅሁፍ'
                              : 'PDF + Blog'
                          : language === 'ar'
                            ? 'نص الدرس'
                            : language === 'am'
                              ? 'ፅሁፍ (Blog)'
                              : 'Blog'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {item.categoryId && (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        navigateToCategory(item.categoryId);
                      }}
                      style={[
                        styles.catMetaBadge,
                        {
                          backgroundColor: hexToRgba(catColor, isDark ? 0.22 : 0.12),
                          borderColor: hexToRgba(catColor, 0.35),
                        },
                      ]}
                    >
                      <Text style={[styles.catMetaBadgeText, { color: isDark ? '#F8FAFC' : catColor }]}>
                        {getTitle(categories.find((c) => c.id === item.categoryId)) || 'Category'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <Text style={[styles.metaSmall, isDark && styles.textMutedDark]}>
                    <Ionicons name="time-outline" size={12} /> {formatDuration(item.duration_sec)}
                  </Text>
                  <Text style={[styles.metaSmall, isDark && styles.textMutedDark]}>
                    <Ionicons name="file-tray-outline" size={12} /> {item.size_mb} MB
                  </Text>
                </View>
              </View>

              {/* Download Action with Live Progress (FR-APP-30) */}
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => startDownload(item.id)}
              >
                {dlProgress !== undefined ? (
                  <View style={styles.dlProgressCircle}>
                    <Text style={styles.dlProgressText}>{dlProgress}%</Text>
                  </View>
                ) : (
                  <Ionicons
                    name={isDownloaded ? 'checkmark-circle' : 'arrow-down-circle-outline'}
                    size={22}
                    color={isDownloaded ? '#059669' : T.textMuted}
                  />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.favBtn}
                onPress={() => toggleFavorite(item.id)}
              >
                <Ionicons
                  name={favoriteIds.has(item.id) ? 'heart' : 'heart-outline'}
                  size={20}
                  color={favoriteIds.has(item.id) ? '#E11D48' : T.textMuted}
                />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })}

        {filteredLessons.length > displayedLessons.length && (
          <TouchableOpacity
            style={[styles.viewAllLessonsBtn, isDark && styles.viewAllLessonsBtnDark, isRTL && styles.rtlRow]}
            onPress={openLibraryCategories}
            activeOpacity={0.8}
          >
            <Text style={styles.viewAllLessonsText}>
              {language === 'ar'
                ? `عرض جميع الدروس في المكتبة (${filteredLessons.length})`
                : language === 'am'
                  ? `ሁሉንም ${filteredLessons.length} ደርሶች በቤተ-መጽሐፍት ይመልከቱ`
                  : `View all ${filteredLessons.length} lessons in Library`}
            </Text>
            <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={16} color="#FFFFFF" />
          </TouchableOpacity>
        )}
      </View>

      {/* Featured Series */}
      {!searchQuery && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, isRTL && styles.rtlRow]}>
            <Text
              style={[styles.sectionTitle, { marginBottom: 0 }, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
            >
              {t.featuredSeries}
            </Text>
            <TouchableOpacity style={styles.seeAllPill} onPress={openLibrarySeries}>
              <Text style={styles.seeAllText}>{t.all} →</Text>
            </TouchableOpacity>
          </View>

          {featuredSeriesList.map((s) => {
            const prog = getSeriesProgress ? getSeriesProgress(s.id) : { completed: 0, total: s.total_parts || 0, percent: 0 };
            const sColor = getCategoryColor(s.categoryId, PALETTE.teal);
            return (
              <TouchableOpacity
                key={s.id}
                style={[styles.seriesCard, isDark && styles.seriesCardDark, T.cardShadow, isRTL && styles.rtlRow]}
                onPress={() => navigateToSeries(s.id)}
                activeOpacity={0.82}
              >
                <Image
                  source={getBookCover(s.id)}
                  style={[styles.seriesCover, { width: seriesCoverSize, height: seriesCoverSize }]}
                  resizeMode="cover"
                />
                <View style={[styles.seriesInfo, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.seriesTitle, isDark && styles.textLight]} numberOfLines={1}>
                    {getTitle(s)}
                  </Text>
                  <Text style={[styles.seriesAuthor, { color: isDark ? '#5EEAD4' : sColor }]} numberOfLines={1}>
                    {s.author}
                  </Text>
                  <Text style={[styles.seriesDesc, isDark && styles.textMutedDark]} numberOfLines={2}>
                    {getDesc(s)}
                  </Text>
                  <View style={styles.seriesBadgeRow}>
                    <View style={[styles.seriesPartsPill, { backgroundColor: hexToRgba(sColor, isDark ? 0.22 : 0.12) }]}>
                      <Text style={[styles.seriesPartsText, { color: isDark ? '#F8FAFC' : sColor }]}>
                        {prog.completed} / {s.total_parts || prog.total} {t.lessonCount} ({prog.percent}%)
                      </Text>
                    </View>
                    {s.book_pdf_url && (
                      <View style={styles.seriesPdfPill}>
                        <Ionicons name="document-text-outline" size={11} color="#B45309" />
                        <Text style={styles.seriesPdfPillText}>PDF</Text>
                      </View>
                    )}
                  </View>
                  <View style={[styles.seriesProgressMiniTrack, isDark && { backgroundColor: '#203247' }]}>
                    <View style={[styles.seriesProgressMiniFill, { width: `${prog.percent}%`, backgroundColor: sColor }]} />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Book & PDF Reader Modal (FR-ADM-17) */}
      <BookReaderModal
        visible={!!readingLesson}
        onClose={() => setReadingLesson(null)}
        lesson={readingLesson}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F7F6',
  },
  containerDark: {
    backgroundColor: '#08111B',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 10,
    height: 50,
    borderWidth: 1,
    borderColor: '#DCE7E4',
    marginBottom: 12,
    gap: 10,
  },
  searchIconPill: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  textLight: {
    color: '#F8FAFC',
  },
  textMutedDark: {
    color: '#94A3B8',
  },
  dashboardCard: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 18,
    marginBottom: 16,
    borderWidth: 1.2,
  },
  dashboardIconBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashboardArrowPill: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginBottom: 22,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  seeAllPill: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  seeAllText: {
    fontSize: 12,
    color: '#047857',
    fontWeight: '800',
  },
  continueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.2,
    borderColor: '#99F6E4',
  },
  continueCardDark: {
    backgroundColor: '#101D2C',
    borderColor: '#115E59',
  },
  continueTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  continueCoverImg: {
    width: 48,
    height: 48,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: '#F59E0B',
  },
  continueInfo: {
    flex: 1,
  },
  continueTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  continueSpeaker: {
    fontSize: 12,
    color: '#64748B',
  },
  continuePlayBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  progressTrack: {
    width: '100%',
    height: 7,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0D9488',
    borderRadius: 4,
  },
  continueMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    fontSize: 11,
    color: '#64748B',
  },
  historyRow: {
    gap: 10,
    paddingVertical: 2,
  },
  historyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 200,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: '#DCE7E4',
    gap: 10,
  },
  historyPillDark: {
    backgroundColor: '#101D2C',
  },
  historyIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  historySub: {
    fontSize: 11,
    color: '#64748B',
  },
  categoryRow: {
    gap: 10,
    paddingVertical: 4,
  },
  categoryPill: {
    width: 130,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1.2,
  },
  categoryIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 9,
  },
  categoryName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  categoryCount: {
    fontSize: 11,
  },
  lessonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#DCE7E4',
    gap: 12,
  },
  lessonCardDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  lessonCardCurrent: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
  },
  lessonCardCurrentDark: {
    borderColor: '#14B8A6',
    backgroundColor: '#0C2927',
  },
  lessonPlayBadge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lessonDetails: {
    flex: 1,
    minWidth: 0,
  },
  lessonTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  lessonSpeaker: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 5,
  },
  lessonMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    rowGap: 4,
    columnGap: 7,
  },
  metaSmall: {
    fontSize: 11,
    color: '#64748B',
  },
  actionBtn: {
    padding: 5,
  },
  dlProgressCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F0FDFA',
    borderWidth: 1.5,
    borderColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dlProgressText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#0D9488',
  },
  favBtn: {
    padding: 5,
  },
  seriesCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DCE7E4',
    gap: 12,
  },
  seriesCardDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  seriesCover: {
    width: 80,
    height: 80,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  seriesInfo: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  seriesTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  seriesAuthor: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '700',
    marginBottom: 4,
  },
  seriesDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 6,
  },
  seriesBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  seriesPartsPill: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  seriesPartsText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  bookBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 7,
    borderWidth: 0.8,
    borderColor: '#FDE68A',
    gap: 3,
  },
  bookBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  catMetaBadge: {
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 7,
    borderWidth: 0.8,
  },
  catMetaBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  viewAllLessonsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginTop: 6,
    marginBottom: 6,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  viewAllLessonsBtnDark: {
    backgroundColor: '#0F766E',
  },
  viewAllLessonsText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  progressStrip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  progressStripDark: {
    backgroundColor: '#101D2C',
    borderColor: '#78350F',
  },
  progressStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressFlameBadge: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressStripInfo: {
    flex: 1,
    minWidth: 0,
  },
  progressStripHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  progressStripTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    flexShrink: 1,
  },
  streakBadgeMini: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  progressStreakText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
  },
  progressMiniTrack: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressMiniFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: 4,
  },
  progressFooterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
  },
  progressMinsText: {
    fontSize: 11,
    color: '#64748B',
    flexShrink: 1,
  },
  viewProfilePill: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0D9488',
  },
  completedLessonBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ECFDF5',
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 7,
    borderWidth: 0.8,
    borderColor: '#A7F3D0',
  },
  completedLessonBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#047857',
  },
  syncBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 13,
    paddingVertical: 8,
    paddingHorizontal: 11,
    marginBottom: 12,
  },
  syncBarDark: {
    backgroundColor: '#0B2B29',
    borderColor: '#115E59',
  },
  syncLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    minWidth: 160,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  liveDotSyncing: {
    backgroundColor: '#F59E0B',
  },
  syncText: {
    fontSize: 11.5,
    color: '#065F46',
    fontWeight: '700',
    flex: 1,
  },
  syncTextDark: {
    color: '#5EEAD4',
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#10B981',
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 9,
  },
  syncBtnDark: {
    backgroundColor: '#101D2C',
    borderColor: '#14B8A6',
  },
  syncBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#047857',
  },
  syncBarOffline: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  syncBarOfflineDark: {
    backgroundColor: '#272015',
    borderColor: '#78350F',
  },
  welcomeBanner: {
    backgroundColor: '#033429',
    borderRadius: 26,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#14B8A6',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#022C22',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 9,
  },
  welcomeBannerDark: {
    backgroundColor: '#042B24',
    borderColor: '#2DD4BF',
  },
  heroTopMosaic: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  heroGlowOrbTop: {
    position: 'absolute',
    top: -45,
    right: -35,
    width: 155,
    height: 155,
    borderRadius: 78,
    backgroundColor: 'rgba(20, 184, 166, 0.26)',
  },
  heroGlowOrbBottom: {
    position: 'absolute',
    bottom: -55,
    left: -30,
    width: 145,
    height: 145,
    borderRadius: 72,
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
  },
  heroGlowOrbIndigo: {
    position: 'absolute',
    top: 35,
    left: -55,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(99, 102, 241, 0.16)',
  },
  heroGlowOrbRose: {
    position: 'absolute',
    bottom: -35,
    right: 30,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(225, 29, 72, 0.13)',
  },
  bismillahHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  bismillahHeroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(253, 230, 138, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.42)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  bismillahHeroText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FDE68A',
  },
  replaySplashBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(99, 102, 241, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(165, 180, 252, 0.45)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  replaySplashText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  timeBlessingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FDE68A',
    marginBottom: 4,
  },
  heroStarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 86,
    height: 86,
  },
  salafiPillarRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  salafiPillarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  salafiPillarText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  welcomeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  welcomeTextCol: {
    flex: 1,
    minWidth: 0,
  },
  salamBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(253, 230, 138, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.3)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 12,
    marginBottom: 6,
  },
  salamText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FDE68A',
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  welcomeSubtitle: {
    fontSize: 12,
    color: '#CCFBF1',
    lineHeight: 17,
  },
  heroLogoRing: {
    padding: 3,
    borderRadius: 20,
    backgroundColor: 'rgba(253, 230, 138, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.45)',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  kpiItem: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 15,
    paddingVertical: 9,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
  },
  kpiIconDot: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  kpiNum: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E2E8F0',
    marginTop: 1,
  },
  welcomeCtaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  welcomePrimaryBtn: {
    flex: 1.4,
    minWidth: 140,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FDE68A',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  welcomePrimaryBtnText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#022C22',
  },
  welcomeSecondaryBtn: {
    flex: 1,
    minWidth: 115,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(20, 184, 166, 0.22)',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.45)',
  },
  welcomeSecondaryBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  insightCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 20,
    padding: 16,
    paddingLeft: 18,
    marginBottom: 18,
    borderWidth: 1.2,
    borderColor: '#FDE68A',
    overflow: 'hidden',
    position: 'relative',
  },
  insightCardDark: {
    backgroundColor: '#1E1A11',
    borderColor: '#78350F',
  },
  insightAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 5,
    backgroundColor: '#F59E0B',
  },
  insightHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  insightBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 11,
  },
  insightBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
  },
  insightNextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  insightNextText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0D9488',
  },
  insightArabic: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#0F766E',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 8,
  },
  insightBody: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 19,
    marginBottom: 12,
  },
  insightCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: '#0D9488',
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 11,
  },
  insightCtaBtnDark: {
    backgroundColor: '#0F766E',
  },
  insightCtaText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  trackGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  trackCard: {
    minWidth: 0,
    borderRadius: 18,
    padding: 13,
    borderWidth: 1.2,
  },
  trackTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  trackIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  trackSub: {
    fontSize: 11,
    fontWeight: '700',
  },
  seriesPdfPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: 8,
  },
  seriesPdfPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  seriesProgressMiniTrack: {
    width: '100%',
    height: 5,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    marginTop: 7,
    overflow: 'hidden',
  },
  seriesProgressMiniFill: {
    height: '100%',
    backgroundColor: '#0D9488',
    borderRadius: 3,
  },
  tafsirFeatureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: 18,
    padding: 14,
    marginTop: 12,
    borderWidth: 1.3,
    borderColor: '#6EE7B7',
    gap: 12,
  },
  tafsirFeatureCardDark: {
    backgroundColor: '#0B2B23',
    borderColor: '#059669',
  },
  tafsirFeatureIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tafsirFeatureBody: {
    flex: 1,
  },
  tafsirFeatureTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#064E3B',
    marginBottom: 2,
  },
  tafsirFeatureSub: {
    fontSize: 11,
    color: '#047857',
    fontWeight: '700',
  },
  tafsirChevronPill: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

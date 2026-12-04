import React, { useState } from 'react';
import {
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
    setIsQuranMushafVisible,
    setIsUserDashboardVisible,
    setIsAdminDashboardVisible,
  } = useApp();

  const { playLesson, currentLesson, isPlaying } = useAudioPlayer();
  const isDark = theme === 'dark';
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
      style={[styles.container, isDark && styles.containerDark]}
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
          tintColor="#0D9488"
          colors={['#0D9488']}
        />
      }
    >
      {/* Welcoming Hero Banner Card */}
      {!searchQuery && (
        <View
          style={[
            styles.welcomeBanner,
            isSmallPhone && { padding: 14, borderRadius: 18 },
            isTablet && { padding: 22 },
            isDark && styles.welcomeBannerDark,
          ]}
        >
          <View style={[styles.welcomeTopRow, isRTL && styles.rtlRow]}>
            <View style={[styles.welcomeTextCol, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.salamText, isSmallPhone && { fontSize: 10 }]}>
                {language === 'ar'
                  ? 'السلام عليكم ورحمة الله وبركاته'
                  : language === 'am'
                    ? 'አሰላሙ ዐለይኩም ወራሕመቱላሂ ወበረካቱሁ'
                    : 'Assalamu Alaikum wa Rahmatullah'}
              </Text>
              <Text
                style={[
                  styles.welcomeTitle,
                  isSmallPhone && { fontSize: 17 },
                  isTablet && { fontSize: 22 },
                ]}
                numberOfLines={2}
              >
                {language === 'ar'
                  ? `أهلاً بك، ${user?.name || 'طالب العلم'}`
                  : language === 'am'
                    ? `እንኳን በደህና መጡ፣ ${user?.name || 'ተማሪ'}`
                    : `Welcome, ${user?.name || 'Student'}`}
              </Text>
              <Text style={[styles.welcomeSubtitle, isSmallPhone && { fontSize: 11.5 }]} numberOfLines={3}>
                {language === 'ar'
                  ? 'أكاديمية دروس الشيخ عبد الحميد اللتمي — علم نافع ومنهج سلف'
                  : language === 'am'
                    ? 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ ትምህርቶች፣ ኪታቦችና ፈታዋዎች'
                    : 'Authentic Islamic Lectures, Classical Kitab Series & Audio Fatwas'}
              </Text>
            </View>

            <TouchableOpacity onPress={onOpenProfile} activeOpacity={0.85}>
              <AppLogo size={isSmallPhone ? 44 : isTablet ? 62 : 54} showText={false} />
            </TouchableOpacity>
          </View>

          {/* Live Indicative Curriculum Stats Grid inside Welcome Banner */}
          <View style={[styles.kpiGrid, { gap: isSmallPhone ? 6 : 8 }, isRTL && styles.rtlRow]}>
            <TouchableOpacity
              style={[styles.kpiItem, kpiItemStyle]}
              onPress={openLibraryCategories}
              activeOpacity={0.8}
            >
              <Text style={[styles.kpiNum, isSmallPhone && { fontSize: 15 }]}>{safeLessons.length}</Text>
              <Text style={styles.kpiLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {language === 'ar' ? 'درساً' : language === 'am' ? 'ደርሶች' : 'Lessons'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.kpiItem, kpiItemStyle]}
              onPress={openLibrarySeries}
              activeOpacity={0.8}
            >
              <Text style={[styles.kpiNum, isSmallPhone && { fontSize: 15 }]}>{(series || []).length}</Text>
              <Text style={styles.kpiLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {language === 'ar' ? 'سلاسل' : language === 'am' ? 'ኪታቦች' : 'Series'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.kpiItem, kpiItemStyle]}
              onPress={() => setActiveTab('newsFatwa')}
              activeOpacity={0.8}
            >
              <Text style={[styles.kpiNum, isSmallPhone && { fontSize: 15 }]}>{(fatwas || []).length}</Text>
              <Text style={styles.kpiLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {language === 'ar' ? 'فتوى' : language === 'am' ? 'ፈታዋ' : 'Fatwas'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.kpiItem, kpiItemStyle]}
              onPress={openLibraryPdfs}
              activeOpacity={0.8}
            >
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
              <Ionicons name="play-circle" size={18} color="#064E3B" />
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
              <Ionicons name="cloud-done-outline" size={16} color="#FFFFFF" />
              <Text style={styles.welcomeSecondaryBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                {language === 'ar'
                  ? `أوفلاين (${downloadedIds.size})`
                  : language === 'am'
                    ? `ከመስመር ውጭ (${downloadedIds.size})`
                    : `Offline (${downloadedIds.size})`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Search Input Bar (FR-APP-40 & FR-APP-41) */}
      <View style={[styles.searchBar, isDark && styles.searchBarDark, isRTL && styles.rtlRow]}>
        <Ionicons name="search" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
        <TextInput
          style={[styles.searchInput, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
          placeholder={t.searchPlaceholder}
          placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color="#94A3B8" />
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
          <View
            style={[
              styles.liveDot,
              isSyncing && styles.liveDotSyncing,
              isOffline && { backgroundColor: '#D97706' },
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
          style={[styles.syncBtn, isSyncing && { opacity: 0.6 }]}
          onPress={() => (isOffline ? refreshNetworkStatus() : syncWithTelegram(true))}
          disabled={isSyncing}
        >
          <Ionicons
            name={isOffline ? 'refresh' : isSyncing ? 'sync' : 'cloud-download-outline'}
            size={13}
            color="#0D9488"
          />
          <Text style={styles.syncBtnText}>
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

      {/* Quick Feature Hub: Quran Mushaf, Student Dashboard & Admin */}
      <View
        style={{
          flexDirection: isRTL ? 'row-reverse' : 'row',
          gap: 8,
          marginBottom: 14,
        }}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            paddingVertical: 11,
            paddingHorizontal: 8,
            borderRadius: 12,
            backgroundColor: '#0D9488',
          }}
          onPress={() => setIsQuranMushafVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="book" size={16} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' }} numberOfLines={1}>
            {language === 'am' ? 'ሙስሐፍ (Quran)' : language === 'ar' ? 'المصحف' : 'Quran Mushaf'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            paddingVertical: 11,
            paddingHorizontal: 8,
            borderRadius: 12,
            backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
            borderWidth: 1,
            borderColor: isDark ? '#334155' : '#CBD5E1',
          }}
          onPress={() => setIsUserDashboardVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="stats-chart" size={16} color="#0D9488" />
          <Text style={{ color: isDark ? '#F8FAFC' : '#0F172A', fontSize: 12.5, fontWeight: '700' }} numberOfLines={1}>
            {language === 'am' ? 'ግቦች & እድገት' : language === 'ar' ? 'لوحتي' : 'Dashboard'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
            paddingVertical: 11,
            paddingHorizontal: 12,
            borderRadius: 12,
            backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
            borderWidth: 1,
            borderColor: isDark ? '#334155' : '#CBD5E1',
          }}
          onPress={() => setIsAdminDashboardVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="shield-checkmark-outline" size={16} color="#0D9488" />
          <Text style={{ color: isDark ? '#F8FAFC' : '#0F172A', fontSize: 12, fontWeight: '700' }}>
            Admin
          </Text>
        </TouchableOpacity>
      </View>

      {/* Educational Daily Knowledge & Hadith Benefit Card */}
      {!searchQuery && (
        <View style={[styles.insightCard, isDark && styles.insightCardDark]}>
          <View style={[styles.insightHeaderRow, isRTL && styles.rtlRow]}>
            <View style={styles.insightBadge}>
              <Ionicons name="sparkles" size={13} color="#D97706" />
              <Text style={styles.insightBadgeText}>
                {language === 'ar'
                  ? activeInsight.badge_ar
                  : language === 'am'
                    ? activeInsight.badge_am
                    : activeInsight.badge_en}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setInsightIndex((prev) => prev + 1)}
              style={styles.insightNextBtn}
            >
              <Text style={styles.insightNextText}>
                {language === 'ar' ? 'التالي' : language === 'am' ? 'ቀጣይ' : 'Next'}
              </Text>
              <Ionicons name="chevron-forward" size={14} color="#0D9488" />
            </TouchableOpacity>
          </View>

          <Text style={[styles.insightArabic, isDark && { color: '#5EEAD4' }]}>
            {activeInsight.arabic}
          </Text>
          <Text style={[styles.insightBody, isDark && styles.textMutedDark, isRTL && { textAlign: 'right' }]}>
            {language === 'en' ? activeInsight.body_en : activeInsight.body_am}
          </Text>

          <TouchableOpacity
            style={[styles.insightCtaBtn, isRTL && styles.rtlRow, isRTL && { alignSelf: 'flex-end' }]}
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
            <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={14} color="#0D9488" />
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
            <TouchableOpacity
              style={[styles.trackCard, { width: gridItemWidth, padding: isSmallPhone ? 11 : 13 }, isDark && styles.trackCardDark]}
              onPress={() => navigateToCategory('cat_aqeedah')}
              activeOpacity={0.8}
            >
              <View style={[styles.trackIcon, { backgroundColor: '#CCFBF1' }]}>
                <Ionicons name="shield-checkmark" size={20} color="#0D9488" />
              </View>
              <Text style={[styles.trackTitle, isDark && styles.textLight]} numberOfLines={1}>
                {language === 'ar' ? 'العقيدة والتوحيد' : language === 'am' ? 'ዐቂዳና ተውሒድ' : 'Aqeedah & Creed'}
              </Text>
              <Text style={[styles.trackSub, isDark && styles.textMutedDark]} numberOfLines={1}>
                {aqeedahCount} {t.lessonCount} • {language === 'am' ? 'መሠረታዊ' : 'Foundations'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.trackCard, { width: gridItemWidth, padding: isSmallPhone ? 11 : 13 }, isDark && styles.trackCardDark]}
              onPress={() => navigateToCategory('cat_manhaj')}
              activeOpacity={0.8}
            >
              <View style={[styles.trackIcon, { backgroundColor: '#E0E7FF' }]}>
                <Ionicons name="compass" size={20} color="#4F46E5" />
              </View>
              <Text style={[styles.trackTitle, isDark && styles.textLight]} numberOfLines={1}>
                {language === 'ar' ? 'المنهج والردود' : language === 'am' ? 'መንሐጅና ረድዶች' : 'Manhaj & Clarity'}
              </Text>
              <Text style={[styles.trackSub, isDark && styles.textMutedDark]} numberOfLines={1}>
                {manhajCount} {t.lessonCount} • {language === 'am' ? 'የሱና መንገድ' : 'Salafi Manhaj'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.trackCard, { width: gridItemWidth, padding: isSmallPhone ? 11 : 13 }, isDark && styles.trackCardDark]}
              onPress={() => setActiveTab('newsFatwa')}
              activeOpacity={0.8}
            >
              <View style={[styles.trackIcon, { backgroundColor: '#DBEAFE' }]}>
                <Ionicons name="volume-high" size={20} color="#2563EB" />
              </View>
              <Text style={[styles.trackTitle, isDark && styles.textLight]} numberOfLines={1}>
                {language === 'ar' ? 'الفتاوى الصوتية' : language === 'am' ? 'የድምፅ ፈታዋዎች' : 'Audio Fatwa Q&A'}
              </Text>
              <Text style={[styles.trackSub, isDark && styles.textMutedDark]} numberOfLines={1}>
                {(fatwas || []).length} {language === 'am' ? 'ጥያቄና መልስ' : 'Audio Q&As'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.trackCard, { width: gridItemWidth, padding: isSmallPhone ? 11 : 13 }, isDark && styles.trackCardDark]}
              onPress={openLibraryPdfs}
              activeOpacity={0.8}
            >
              <View style={[styles.trackIcon, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="document-text" size={20} color="#D97706" />
              </View>
              <Text style={[styles.trackTitle, isDark && styles.textLight]} numberOfLines={1}>
                {language === 'ar' ? 'كتب الـ PDF' : language === 'am' ? 'የPDF ኪታቦች' : 'Kitab PDF Library'}
              </Text>
              <Text style={[styles.trackSub, isDark && styles.textMutedDark]} numberOfLines={1}>
                {(pdfs || []).length} {language === 'am' ? 'መጽሐፍት • Offline' : 'Books • Any Reader'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Featured Full Quran Tafsir Highlight Card */}
          <TouchableOpacity
            style={[styles.tafsirFeatureCard, isDark && styles.tafsirFeatureCardDark, isRTL && styles.rtlRow]}
            onPress={() => navigateToCategory('cat_tafsir')}
            activeOpacity={0.85}
          >
            <View style={[styles.tafsirFeatureIcon, isDark && { backgroundColor: '#064E3B' }]}>
              <Ionicons name="book" size={22} color="#059669" />
            </View>
            <View style={[styles.tafsirFeatureBody, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.tafsirFeatureTitle, isDark && styles.textLight]} numberOfLines={1}>
                {language === 'ar'
                  ? 'التفسير الكامل للقرآن الكريم (الفاتحة ← الأنعام + عمّ)'
                  : language === 'am'
                    ? 'ሙሉ የቁርአን ተፍሲር (ፋቲሓ → አንዓም + ጁዝ ዐምማ)'
                    : 'Full Quran Tafsir (Al-Fatihah → Al-An\'am + Juz Amma)'}
              </Text>
              <Text style={[styles.tafsirFeatureSub, isDark && styles.textMutedDark]} numberOfLines={1}>
                {tafsirCount} {t.lessonCount} • {language === 'ar' ? 'مع صفحات المصحف PDF' : language === 'am' ? 'ከሙስሐፍ PDF ጋር • Offline Ready' : 'Includes Surah Mushaf PDFs'}
              </Text>
            </View>
            <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={20} color="#059669" />
          </TouchableOpacity>
        </View>
      )}

      {/* Daily Progress & Achievement Tracker Strip */}
      {!searchQuery && onOpenProfile && (
        <TouchableOpacity
          style={[styles.progressStrip, isDark && styles.progressStripDark]}
          onPress={onOpenProfile}
          activeOpacity={0.85}
        >
          <View style={[styles.progressStripRow, isRTL && styles.rtlRow]}>
            <View style={styles.progressFlameBadge}>
              <Text style={{ fontSize: 18 }}>{currentRank?.badge || '🔥'}</Text>
            </View>

            <View style={[styles.progressStripInfo, isRTL && { alignItems: 'flex-end' }]}>
              <View style={[styles.progressStripHeader, isRTL && styles.rtlRow]}>
                <Text style={[styles.progressStripTitle, isDark && styles.textLight]}>
                  {currentRank ? (language === 'ar' ? currentRank.name_ar : currentRank.name_am) : (language === 'ar' ? 'هدف الاستماع اليومي' : 'የዛሬ የደርስ ግብ')} • {userXP || 0} XP
                </Text>
                <Text style={styles.progressStreakText}>
                  🔥 {listeningStats.streakDays} {language === 'ar' ? 'أيام' : 'ቀናት'}
                </Text>
              </View>

              <View style={styles.progressMiniTrack}>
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

          <View style={[styles.continueCard, isDark && styles.continueCardDark]}>
            <View style={[styles.continueTopRow, isRTL && styles.rtlRow]}>
              <View style={styles.continueThumb}>
                <Ionicons name="headset" size={24} color="#0D9488" />
              </View>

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
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${continuePercent}%` }]} />
            </View>
            <View style={[styles.continueMetaRow, isRTL && styles.rtlRow]}>
              <Text style={[styles.metaText, isDark && styles.textMutedDark]}>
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
            {recentlyPlayedLessons.map((rec) => (
              <TouchableOpacity
                key={rec.id}
                style={[styles.historyPill, { width: historyCardWidth }, isDark && styles.historyPillDark]}
                onPress={() => playLesson(rec)}
                activeOpacity={0.8}
              >
                <Ionicons name="play-circle" size={24} color="#0D9488" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.historyTitle, isDark && styles.textLight]} numberOfLines={1}>
                    {getTitle(rec)}
                  </Text>
                  <Text style={[styles.historySub, isDark && styles.textMutedDark]}>
                    {formatDuration(rec.duration_sec)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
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
                  style={[styles.seriesCard, isDark && styles.seriesCardDark, isRTL && styles.rtlRow]}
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
                    <Text style={[styles.seriesAuthor, isDark && styles.textMutedDark]} numberOfLines={1}>{s.author}</Text>
                    <Text style={styles.seriesPartsText}>{s.total_parts} {t.lessonCount}</Text>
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
                  style={[styles.lessonCard, isDark && styles.lessonCardDark, isRTL && styles.rtlRow]}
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
                  <Ionicons name={fw.answer_audio_url ? 'volume-high' : 'help-circle-outline'} size={24} color="#2563EB" />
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
                  style={[styles.lessonCard, isDark && styles.lessonCardDark, isRTL && styles.rtlRow]}
                  onPress={openLibraryPdfs}
                >
                  <Ionicons name="document-text" size={24} color="#DC2626" />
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
            <Text style={[styles.sectionTitle, isDark && styles.textLight]}>{t.categories}</Text>
            <TouchableOpacity onPress={openLibraryCategories}>
              <Text style={styles.seeAllText}>{t.all} →</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.categoryRow, isRTL && { flexDirection: 'row-reverse' }]}
          >
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryPill, { width: categoryCardWidth }, isDark && styles.categoryPillDark]}
                onPress={() => navigateToCategory(cat.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.categoryIconCircle, { backgroundColor: `${cat.color}20` }]}>
                  <Ionicons name={cat.icon || 'book'} size={18} color={cat.color} />
                </View>
                <Text style={[styles.categoryName, isDark && styles.textLight]} numberOfLines={1}>
                  {getTitle(cat)}
                </Text>
                <Text style={[styles.categoryCount, isDark && styles.textMutedDark]} numberOfLines={1}>
                  {cat.itemCount} {t.lessonCount}
                </Text>
              </TouchableOpacity>
            ))}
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

          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.lessonCard,
                isSmallPhone && { padding: 10, gap: 8 },
                isDark && styles.lessonCardDark,
                isCurrent && (isDark ? styles.lessonCardCurrentDark : styles.lessonCardCurrent),
                isRTL && styles.rtlRow,
              ]}
              onPress={() => playLesson(item)}
              activeOpacity={0.8}
            >
              <View style={styles.playIconContainer}>
                <Ionicons
                  name={isCurrent && isPlaying ? 'pause-circle' : 'play-circle'}
                  size={isSmallPhone ? 32 : 36}
                  color={isCurrent ? '#0D9488' : '#0F766E'}
                />
              </View>

              <View style={[styles.lessonDetails, isRTL && { alignItems: 'flex-end' }]}>
                <Text
                  style={[
                    styles.lessonTitle,
                    isDark && styles.textLight,
                    isCurrent && { color: '#0D9488' },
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
                      <Ionicons name={item.book_pdf_url ? 'document-text-outline' : 'book-outline'} size={11} color="#0D9488" />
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
                      style={styles.catMetaBadge}
                    >
                      <Text style={styles.catMetaBadgeText}>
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
                    color={isDownloaded ? '#0D9488' : isDark ? '#64748B' : '#94A3B8'}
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
                  color={favoriteIds.has(item.id) ? '#EF4444' : isDark ? '#64748B' : '#94A3B8'}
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
            <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={16} color="#0D9488" />
          </TouchableOpacity>
        )}
      </View>

      {/* Featured Series */}
      {!searchQuery && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, isRTL && styles.rtlRow]}>
            <Text
              style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
            >
              {t.featuredSeries}
            </Text>
            <TouchableOpacity onPress={openLibrarySeries}>
              <Text style={styles.seeAllText}>{t.all} →</Text>
            </TouchableOpacity>
          </View>

          {featuredSeriesList.map((s) => {
            const prog = getSeriesProgress ? getSeriesProgress(s.id) : { completed: 0, total: s.total_parts || 0, percent: 0 };
            return (
              <TouchableOpacity
                key={s.id}
                style={[styles.seriesCard, isDark && styles.seriesCardDark, isRTL && styles.rtlRow]}
                onPress={() => navigateToSeries(s.id)}
                activeOpacity={0.8}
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
                  <Text style={[styles.seriesAuthor, isDark && styles.textMutedDark]} numberOfLines={1}>
                    {s.author}
                  </Text>
                  <Text style={[styles.seriesDesc, isDark && styles.textMutedDark]} numberOfLines={2}>
                    {getDesc(s)}
                  </Text>
                  <View style={styles.seriesBadgeRow}>
                    <View style={styles.seriesPartsPill}>
                      <Text style={styles.seriesPartsText}>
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
                  <View style={styles.seriesProgressMiniTrack}>
                    <View style={[styles.seriesProgressMiniFill, { width: `${prog.percent}%` }]} />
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
    backgroundColor: '#F8FAFC',
  },
  containerDark: {
    backgroundColor: '#0F172A',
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
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    gap: 8,
  },
  searchBarDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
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
  heroCard: {
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  heroCardDark: {
    backgroundColor: '#042F2E',
    borderColor: '#115E59',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  heroAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTexts: {
    flex: 1,
  },
  heroScholarName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  heroSubText: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '600',
  },
  quickChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 4,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  quickChipDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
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
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  seeAllText: {
    fontSize: 13,
    color: '#0D9488',
    fontWeight: '700',
  },
  continueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  continueCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  continueTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  continueThumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueInfo: {
    flex: 1,
  },
  continueTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  continueSpeaker: {
    fontSize: 12,
    color: '#64748B',
  },
  continuePlayBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0D9488',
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
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  historyPillDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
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
    gap: 12,
    paddingVertical: 4,
  },
  categoryPill: {
    width: 130,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryPillDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  categoryIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  categoryCount: {
    fontSize: 11,
    color: '#64748B',
  },
  lessonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  lessonCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  lessonCardCurrent: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
  },
  lessonCardCurrentDark: {
    borderColor: '#14B8A6',
    backgroundColor: '#0F2926',
  },
  playIconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  lessonDetails: {
    flex: 1,
    minWidth: 0,
  },
  lessonTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  lessonSpeaker: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  lessonMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    rowGap: 4,
    columnGap: 8,
  },
  metaSmall: {
    fontSize: 11,
    color: '#64748B',
  },
  actionBtn: {
    padding: 6,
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
    padding: 6,
  },
  seriesCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  seriesCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  seriesCover: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  seriesInfo: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  seriesTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  seriesAuthor: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '600',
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
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  seriesPartsText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  bookBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: '#99F6E4',
    gap: 3,
  },
  bookBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0D9488',
  },
  catMetaBadge: {
    backgroundColor: '#ECFDF5',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: '#A7F3D0',
  },
  catMetaBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#047857',
  },
  viewAllLessonsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    marginTop: 6,
    marginBottom: 6,
  },
  viewAllLessonsBtnDark: {
    backgroundColor: '#042F2E',
    borderColor: '#115E59',
  },
  viewAllLessonsText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D9488',
  },
  progressStrip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  progressStripDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  progressStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressFlameBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
  progressStreakText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D97706',
  },
  progressMiniTrack: {
    height: 5,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressMiniFill: {
    height: '100%',
    backgroundColor: '#0D9488',
    borderRadius: 3,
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
    fontWeight: '700',
    color: '#0D9488',
  },
  completedLessonBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ECFDF5',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: '#A7F3D0',
  },
  completedLessonBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#047857',
  },
  syncBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 12,
  },
  syncBarDark: {
    backgroundColor: '#0F2926',
    borderColor: '#115E59',
  },
  syncLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 160,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  liveDotSyncing: {
    backgroundColor: '#F59E0B',
  },
  syncText: {
    fontSize: 11,
    color: '#0F766E',
    fontWeight: '600',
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
    borderColor: '#0D9488',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  syncBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0D9488',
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
    backgroundColor: '#064E3B',
    borderRadius: 22,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#0D9488',
    shadowColor: '#064E3B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 6,
  },
  welcomeBannerDark: {
    backgroundColor: '#042F2E',
    borderColor: '#14B8A6',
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
  salamText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FDE68A',
    marginBottom: 4,
  },
  welcomeTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  welcomeSubtitle: {
    fontSize: 12,
    color: '#A7F3D0',
    lineHeight: 17,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  kpiItem: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  kpiNum: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#CCFBF1',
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
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  welcomePrimaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#064E3B',
  },
  welcomeSecondaryBtn: {
    flex: 1,
    minWidth: 115,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  welcomeSecondaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  insightCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 18,
    padding: 15,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  insightCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#475569',
  },
  insightHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  insightBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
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
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  insightNextText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0D9488',
  },
  insightArabic: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F766E',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 6,
  },
  insightBody: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 10,
  },
  insightCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  insightCtaText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0D9488',
  },
  trackGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  trackCard: {
    minWidth: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  trackCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  trackIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  trackTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  trackSub: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  seriesPdfPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 6,
  },
  seriesPdfPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  seriesProgressMiniTrack: {
    width: '100%',
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    marginTop: 6,
    overflow: 'hidden',
  },
  seriesProgressMiniFill: {
    height: '100%',
    backgroundColor: '#0D9488',
    borderRadius: 2,
  },
  tafsirFeatureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: 16,
    padding: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 12,
  },
  tafsirFeatureCardDark: {
    backgroundColor: '#0F2922',
    borderColor: '#065F46',
  },
  tafsirFeatureIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tafsirFeatureBody: {
    flex: 1,
  },
  tafsirFeatureTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#064E3B',
    marginBottom: 2,
  },
  tafsirFeatureSub: {
    fontSize: 11,
    color: '#047857',
    fontWeight: '600',
  },
});

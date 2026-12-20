import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { BookReaderModal } from '../components/BookReaderModal';
import { getBookCover } from '../data/bookCovers';
import { normalizeSearchText } from '../utils/textUtils';
import { PALETTE, getCategoryColor, hexToRgba, getThemeTokens } from '../theme/palette';

export const LibraryScreen = () => {
  const {
    t,
    language,
    isRTL,
    theme,
    categories,
    series,
    lessons,
    pdfs,
    downloadedIds,
    downloadProgress,
    activeSeriesDownloadId,
    startDownload,
    downloadWholeSeries,
    completedLessonIds,
    getSeriesProgress,
    libraryTab,
    setLibraryTab,
    selectedLibraryCategoryId,
    setSelectedLibraryCategoryId,
    selectedLibrarySeriesId,
    setSelectedLibrarySeriesId,
    isPdfOfflineSaved,
    savePdfOffline,
    downloadingPdfUrls,
    openPdfInApp,
  } = useApp();

  const { playLesson, currentLesson, isPlaying } = useAudioPlayer();
  const isDark = theme === 'dark';
  const T = getThemeTokens(isDark);

  const [readingLesson, setReadingLesson] = useState(null);
  const [libraryQuery, setLibraryQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(true);

  const selectedCategory = selectedLibraryCategoryId
    ? (categories || []).find((c) => c.id === selectedLibraryCategoryId) || null
    : null;
  const selectedSeries = selectedLibrarySeriesId
    ? (series || []).find((s) => s.id === selectedLibrarySeriesId) || null
    : null;

  const setSelectedCategory = (cat) => setSelectedLibraryCategoryId(cat ? cat.id : null);
  const setSelectedSeries = (ser) => setSelectedLibrarySeriesId(ser ? ser.id : null);
  const activeTab = libraryTab;
  const setActiveTab = setLibraryTab;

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

  // If a series is selected, show series detail page
  if (selectedSeries) {
    const seriesLessons = (lessons || [])
      .filter((l) => l.seriesId === selectedSeries.id)
      .sort((a, b) =>
        sortAsc
          ? (a.part || 0) - (b.part || 0)
          : (b.part || 0) - (a.part || 0)
      );
    const isDownloadingThisSeries = activeSeriesDownloadId === selectedSeries.id;
    const seriesProg = getSeriesProgress
      ? getSeriesProgress(selectedSeries.id)
      : { completed: 0, total: selectedSeries.total_parts || seriesLessons.length, percent: 0 };
    const isSeriesCompleted = seriesProg.total > 0 && seriesProg.completed >= seriesProg.total;

    const seriesColor = getCategoryColor(selectedSeries.categoryId, PALETTE.teal);

    return (
      <ScrollView
        style={[styles.container, { backgroundColor: T.bg }]}
        contentContainerStyle={styles.content}
      >
        <TouchableOpacity
          style={[styles.backButton, isRTL && styles.rtlRow]}
          onPress={() => setSelectedSeries(null)}
        >
          <View style={[styles.backIconPill, { backgroundColor: hexToRgba(seriesColor, 0.14) }]}>
            <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={18} color={seriesColor} />
          </View>
          <Text style={[styles.backText, { color: seriesColor }]}>{t.series}</Text>
        </TouchableOpacity>

        {/* Series Header Card */}
        <View
          style={[
            styles.detailHero,
            { borderColor: isDark ? hexToRgba(seriesColor, 0.4) : hexToRgba(seriesColor, 0.3) },
            isDark && styles.detailHeroDark,
            T.cardShadow,
          ]}
        >
          <View style={[styles.detailAccentStrip, { backgroundColor: seriesColor }]} />
          <Image source={getBookCover(selectedSeries.id)} style={styles.detailCover} resizeMode="cover" />
          <Text style={[styles.detailTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
            {getTitle(selectedSeries)}
          </Text>
          <Text style={[styles.detailAuthor, { color: isDark ? '#5EEAD4' : seriesColor }]}>{selectedSeries.author}</Text>
          <Text style={[styles.detailDesc, isDark && styles.textMutedDark, isRTL && { textAlign: 'right' }]}>
            {getDesc(selectedSeries)}
          </Text>

          <View style={[styles.seriesProgressRow, isRTL && styles.rtlRow]}>
            <View style={[styles.badgePill, { backgroundColor: hexToRgba(seriesColor, isDark ? 0.24 : 0.12) }]}>
              <Text style={[styles.badgeText, { color: isDark ? '#F8FAFC' : seriesColor }]}>
                {seriesProg.completed} / {selectedSeries.total_parts || seriesProg.total} {t.lessonCount} ({seriesProg.percent}%)
              </Text>
            </View>
            {isSeriesCompleted && (
              <View style={[styles.badgePill, { backgroundColor: '#ECFDF5' }]}>
                <Text style={[styles.badgeText, { color: '#047857' }]}>Completed ✓</Text>
              </View>
            )}
          </View>

          {/* Series Progress Bar (FR-APP-13) */}
          <View style={[styles.progressTrackWide, isDark && { backgroundColor: '#203247' }]}>
            <View
              style={[
                styles.progressFillWide,
                {
                  width: `${Math.min(100, Math.max(0, seriesProg.percent || 0))}%`,
                  backgroundColor: seriesColor,
                },
              ]}
            />
          </View>

          {/* Download Whole Series & Open Kitab PDF Buttons */}
          <View style={[styles.heroActionRow, isRTL && styles.rtlRow]}>
            <TouchableOpacity
              style={[styles.downloadSeriesBtn, { backgroundColor: seriesColor }, isDownloadingThisSeries && { opacity: 0.8 }]}
              onPress={() => downloadWholeSeries(selectedSeries.id)}
              disabled={isDownloadingThisSeries}
              activeOpacity={0.8}
            >
              {isDownloadingThisSeries ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="cloud-download-outline" size={18} color="#FFFFFF" />
              )}
              <Text style={styles.downloadSeriesText}>
                {isDownloadingThisSeries
                  ? language === 'am' ? 'በማውረድ ላይ...' : 'Downloading...'
                  : language === 'ar'
                    ? 'تحميل السلسلة'
                    : language === 'am'
                      ? 'ሁሉንም አውርድ'
                      : 'Download All'}
              </Text>
            </TouchableOpacity>

            {selectedSeries.book_pdf_url && (
              <TouchableOpacity
                style={[styles.downloadSeriesBtn, { backgroundColor: '#D97706' }]}
                onPress={() => {
                  openPdfInApp(
                    selectedSeries.book_pdf_url,
                    getTitle(selectedSeries),
                    selectedSeries.book_pdf_telegram_url
                  );
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="document-text-outline" size={18} color="#FFFFFF" />
                <Text style={styles.downloadSeriesText}>
                  {language === 'ar' ? 'فتح PDF' : language === 'am' ? 'ኪታብ (PDF)' : 'Open PDF'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Lessons List Header + Sort Toggle */}
        <View style={[styles.lessonListHeaderRow, isRTL && styles.rtlRow]}>
          <Text style={[styles.sectionHeading, { marginBottom: 0 }, isDark && styles.textLight]}>
            {t.lessonCount} ({seriesLessons.length})
          </Text>
          <TouchableOpacity
            style={[styles.sortPill, isDark && styles.filterBarDark]}
            onPress={() => setSortAsc((prev) => !prev)}
          >
            <Ionicons name={sortAsc ? 'arrow-up' : 'arrow-down'} size={13} color={seriesColor} />
            <Text style={[styles.sortPillText, { color: isDark ? '#5EEAD4' : seriesColor }]}>
              {sortAsc ? (language === 'am' ? 'ከ 1 → መጨረሻ' : '1 → N') : (language === 'am' ? 'የቅርብ መጀመሪያ' : 'N → 1')}
            </Text>
          </TouchableOpacity>
        </View>

        {seriesLessons.map((lesson) => {
          const isCurrent = currentLesson?.id === lesson.id;
          const isDownloaded = downloadedIds.has(lesson.id);
          const isCompleted = completedLessonIds?.has(lesson.id);

          return (
            <TouchableOpacity
              key={lesson.id}
              style={[
                styles.lessonItem,
                isDark && styles.lessonItemDark,
                isCurrent && (isDark ? styles.lessonItemCurrentDark : styles.lessonItemCurrent),
                T.cardShadow,
                isRTL && styles.rtlRow,
              ]}
              onPress={() => playLesson(lesson)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.partBadge,
                  {
                    backgroundColor: isCurrent ? seriesColor : hexToRgba(seriesColor, isDark ? 0.24 : 0.14),
                  },
                ]}
              >
                {isCurrent ? (
                  <Ionicons name={isPlaying ? 'pause' : 'play'} size={15} color="#FFFFFF" />
                ) : (
                  <Text style={[styles.partNumber, { color: isDark ? '#F8FAFC' : seriesColor }]}>{lesson.part || 1}</Text>
                )}
              </View>

              <View style={[styles.lessonDetails, isRTL && { alignItems: 'flex-end' }]}>
                <Text
                  style={[
                    styles.lessonTitle,
                    isDark && styles.textLight,
                    isCurrent && { color: seriesColor },
                  ]}
                  numberOfLines={1}
                >
                  {getTitle(lesson)} {isCompleted ? '✔️' : ''}
                </Text>
                <View style={[styles.metaRow, isRTL && styles.rtlRow]}>
                  {(lesson.book_title || lesson.book_pdf_url || lesson.matn_text || selectedSeries.book_title) && (
                    <TouchableOpacity
                      style={styles.bookBadge}
                      onPress={(e) => {
                        e.stopPropagation();
                        setReadingLesson({
                          ...lesson,
                          book_title: lesson.book_title || selectedSeries.book_title,
                          book_pdf_url: lesson.book_pdf_url || selectedSeries.book_pdf_url,
                          book_pdf_telegram_url: lesson.book_pdf_telegram_url || selectedSeries.book_pdf_telegram_url,
                        });
                      }}
                    >
                      <Ionicons name={(lesson.book_pdf_url || selectedSeries.book_pdf_url) ? 'document-text-outline' : 'book-outline'} size={12} color="#B45309" />
                      <Text style={styles.bookBadgeText}>
                        {(lesson.book_pdf_url || selectedSeries.book_pdf_url) ? 'PDF + Blog' : 'Blog'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <Text style={[styles.metaText, isDark && styles.textMutedDark]}>
                    {Math.round((lesson.duration_sec || 1800) / 60)} min • {lesson.size_mb || 12} MB
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => startDownload(lesson.id)}
              >
                {downloadProgress[lesson.id] !== undefined ? (
                  <View style={styles.dlProgressBadge}>
                    <Text style={styles.dlProgressBadgeText}>
                      {downloadProgress[lesson.id]}%
                    </Text>
                  </View>
                ) : (
                  <Ionicons
                    name={isDownloaded ? 'checkmark-circle' : 'arrow-down-circle-outline'}
                    size={24}
                    color={isDownloaded ? '#059669' : T.textMuted}
                  />
                )}
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })}

        {/* Book / PDF Reader Modal */}
        <BookReaderModal
          visible={!!readingLesson}
          onClose={() => setReadingLesson(null)}
          lesson={readingLesson}
        />
      </ScrollView>
    );
  }

  // Filtered series & PDFs with search support
  const nq = normalizeSearchText(libraryQuery);
  const displaySeries = (selectedCategory
    ? (series || []).filter((s) => s.categoryId === selectedCategory.id)
    : (series || [])
  ).filter(
    (s) =>
      !nq ||
      normalizeSearchText(s.title_am).includes(nq) ||
      normalizeSearchText(s.title_ar).includes(nq) ||
      normalizeSearchText(s.title_en).includes(nq) ||
      normalizeSearchText(s.author).includes(nq)
  );

  const standaloneLessons = selectedCategory
    ? (lessons || []).filter(
        (l) =>
          l.categoryId === selectedCategory.id &&
          !l.seriesId &&
          (!nq || normalizeSearchText(l.title_am).includes(nq))
      )
    : [];

  const filteredPdfs = (pdfs || []).filter(
    (p) =>
      !nq ||
      normalizeSearchText(p.title_am).includes(nq) ||
      normalizeSearchText(p.description).includes(nq) ||
      normalizeSearchText(p.filename).includes(nq)
  );

  return (
    <View style={[styles.container, { backgroundColor: T.bg }]}>
      {/* Top Segmented Controls */}
      <View style={[styles.segmentContainer, isDark && styles.segmentDark, isRTL && styles.rtlRow]}>
        {[
          { key: 'categories', label: t.categories, icon: 'grid', color: '#0D9488' },
          { key: 'series', label: t.series, icon: 'library', color: '#4F46E5' },
          { key: 'pdfs', label: `PDF (${(pdfs || []).length})`, icon: 'document-text', color: '#D97706' },
        ].map((tabItem) => {
          const isAct = activeTab === tabItem.key;
          return (
            <TouchableOpacity
              key={tabItem.key}
              style={[
                styles.segmentBtn,
                isAct && { backgroundColor: tabItem.color },
              ]}
              onPress={() => {
                setActiveTab(tabItem.key);
                setSelectedCategory(null);
              }}
            >
              <Ionicons
                name={tabItem.icon}
                size={14}
                color={isAct ? '#FFFFFF' : T.textMuted}
              />
              <Text
                style={[
                  styles.segmentText,
                  isDark && !isAct && styles.textMutedDark,
                  isAct && { color: '#FFFFFF' },
                ]}
                numberOfLines={1}
              >
                {tabItem.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Library Filter Search Bar */}
      {(activeTab === 'series' || activeTab === 'pdfs' || selectedCategory) && (
        <View style={[styles.librarySearchBar, isDark && styles.segmentDark, isRTL && styles.rtlRow]}>
          <Ionicons name="search" size={17} color="#0D9488" />
          <TextInput
            style={[styles.librarySearchInput, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
            placeholder={
              activeTab === 'pdfs'
                ? language === 'am' ? 'PDF ኪታብ ይፈልጉ...' : 'Filter PDFs...'
                : language === 'am' ? 'ኪታብ ወይም ደርስ ይፈልጉ...' : 'Filter series or lessons...'
            }
            placeholderTextColor={T.textMuted}
            value={libraryQuery}
            onChangeText={setLibraryQuery}
          />
          {libraryQuery.length > 0 && (
            <TouchableOpacity onPress={() => setLibraryQuery('')}>
              <Ionicons name="close-circle" size={17} color={T.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      )}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Selected Category Filter Indicator */}
        {selectedCategory && (
          <View
            style={[
              styles.filterBar,
              {
                backgroundColor: hexToRgba(selectedCategory.color || PALETTE.teal, isDark ? 0.16 : 0.10),
                borderColor: hexToRgba(selectedCategory.color || PALETTE.teal, 0.35),
              },
              isRTL && styles.rtlRow,
            ]}
          >
            <Text style={[styles.filterText, isDark && styles.textLight]}>
              {language === 'am' ? 'ምድብ፡ ' : 'Category: '}
              <Text style={{ color: selectedCategory.color || '#0D9488', fontWeight: '800' }}>{getTitle(selectedCategory)}</Text>
            </Text>
            <TouchableOpacity onPress={() => setSelectedCategory(null)}>
              <Ionicons name="close-circle" size={20} color={selectedCategory.color || '#0D9488'} />
            </TouchableOpacity>
          </View>
        )}

        {/* Categories Tab (FR-APP-16) */}
        {activeTab === 'categories' && !selectedCategory && (
          <View style={styles.categoryGrid}>
            {categories.map((cat) => {
              const catCol = cat.color || getCategoryColor(cat.id);
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryCard,
                    {
                      backgroundColor: isDark ? hexToRgba(catCol, 0.13) : hexToRgba(catCol, 0.07),
                      borderColor: isDark ? hexToRgba(catCol, 0.38) : hexToRgba(catCol, 0.28),
                    },
                    T.cardShadow,
                  ]}
                  onPress={() => setSelectedCategory(cat)}
                  activeOpacity={0.82}
                >
                  <View style={styles.catTopRow}>
                    <View style={[styles.catIconWrap, { backgroundColor: catCol }]}>
                      <Ionicons name={cat.icon || 'book'} size={22} color="#FFFFFF" />
                    </View>
                    <View style={[styles.catCountPill, { backgroundColor: isDark ? '#101D2C' : '#FFFFFF' }]}>
                      <Text style={[styles.catCountPillText, { color: catCol }]}>{cat.itemCount}</Text>
                    </View>
                  </View>
                  <Text style={[styles.catName, isDark && styles.textLight]} numberOfLines={2}>
                    {getTitle(cat)}
                  </Text>
                  <Text style={[styles.catItemCount, { color: catCol, fontWeight: '700' }]}>
                    {cat.itemCount} {t.lessonCount} →
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Series List (FR-APP-10) */}
        {(activeTab === 'series' || (activeTab === 'categories' && selectedCategory)) && (
          <View>
            {displaySeries.map((s) => {
              const prog = getSeriesProgress ? getSeriesProgress(s.id) : { completed: 0, total: s.total_parts || 0, percent: 0 };
              const sCol = getCategoryColor(s.categoryId, PALETTE.teal);
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[
                    styles.seriesListItem,
                    { borderLeftWidth: isRTL ? 1 : 4, borderRightWidth: isRTL ? 4 : 1 },
                    { borderLeftColor: isRTL ? T.border : sCol, borderRightColor: isRTL ? sCol : T.border },
                    isDark && styles.seriesCardDark,
                    T.cardShadow,
                    isRTL && styles.rtlRow,
                  ]}
                  onPress={() => setSelectedSeries(s)}
                  activeOpacity={0.82}
                >
                  <Image source={getBookCover(s.id)} style={styles.seriesListCover} resizeMode="cover" />
                  <View style={[styles.seriesListInfo, isRTL && { alignItems: 'flex-end' }]}>
                    <Text style={[styles.seriesListTitle, isDark && styles.textLight]} numberOfLines={1}>
                      {getTitle(s)}
                    </Text>
                    <Text style={[styles.seriesListAuthor, { color: isDark ? '#5EEAD4' : sCol }]} numberOfLines={1}>{s.author}</Text>
                    <Text style={[styles.seriesListDesc, isDark && styles.textMutedDark]} numberOfLines={2}>
                      {getDesc(s)}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={[styles.seriesListPill, { backgroundColor: hexToRgba(sCol, isDark ? 0.22 : 0.12) }]}>
                        <Text style={[styles.seriesListParts, { color: isDark ? '#F8FAFC' : sCol }]}>
                          {prog.completed} / {s.total_parts || prog.total} {t.lessonCount}
                        </Text>
                      </View>
                      {s.book_pdf_url && (
                        <View style={styles.seriesPdfTag}>
                          <Text style={styles.seriesPdfTagText}>PDF</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Ionicons
                    name={isRTL ? 'chevron-back' : 'chevron-forward'}
                    size={20}
                    color={sCol}
                  />
                </TouchableOpacity>
              );
            })}

            {/* Standalone lessons if any (FR-APP-14) */}
            {standaloneLessons.length > 0 && (
              <View style={{ marginTop: 16 }}>
                <Text style={[styles.sectionHeading, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'دروس ومحاضرات مستقلة' : language === 'am' ? 'ተጨማሪ ደርሶችና ሙሓደራዎች' : 'Standalone Lessons'} ({standaloneLessons.length})
                </Text>
                {standaloneLessons.map((lesson) => {
                  const isCurrent = currentLesson?.id === lesson.id;
                  const isCompleted = completedLessonIds?.has(lesson.id);
                  return (
                    <TouchableOpacity
                      key={lesson.id}
                      style={[
                        styles.lessonItem,
                        isDark && styles.lessonItemDark,
                        isCurrent && (isDark ? styles.lessonItemCurrentDark : styles.lessonItemCurrent),
                        isRTL && styles.rtlRow,
                      ]}
                      onPress={() => playLesson(lesson)}
                    >
                      <Ionicons
                        name={isCurrent && isPlaying ? 'pause-circle' : 'play-circle'}
                        size={28}
                        color="#0D9488"
                      />
                      <View style={[styles.lessonDetails, isRTL && { alignItems: 'flex-end' }]}>
                        <Text style={[styles.lessonTitle, isDark && styles.textLight, isCurrent && { color: '#0D9488' }]}>
                          {getTitle(lesson)} {isCompleted ? '✔️' : ''}
                        </Text>
                        <View style={[styles.metaRow, isRTL && styles.rtlRow]}>
                          {(lesson.book_title || lesson.book_pdf_url || lesson.matn_text) && (
                            <TouchableOpacity
                              style={styles.bookBadge}
                              onPress={(e) => {
                                e.stopPropagation();
                                setReadingLesson(lesson);
                              }}
                            >
                              <Ionicons name={lesson.book_pdf_url ? 'document-text-outline' : 'book-outline'} size={12} color="#0D9488" />
                              <Text style={styles.bookBadgeText}>
                                {lesson.book_pdf_url ? 'PDF' : 'Blog'}
                              </Text>
                            </TouchableOpacity>
                          )}
                          <Text style={[styles.metaText, isDark && styles.textMutedDark]}>
                            {Math.round((lesson.duration_sec || 1800) / 60)} min • {lesson.size_mb || 12} MB
                          </Text>
                        </View>
                      </View>

                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={(e) => {
                          e.stopPropagation();
                          startDownload(lesson.id);
                        }}
                      >
                        {downloadProgress[lesson.id] !== undefined ? (
                          <View style={styles.dlProgressBadge}>
                            <Text style={styles.dlProgressBadgeText}>
                              {downloadProgress[lesson.id]}%
                            </Text>
                          </View>
                        ) : (
                          <Ionicons
                            name={downloadedIds.has(lesson.id) ? 'checkmark-circle' : 'arrow-down-circle-outline'}
                            size={24}
                            color={downloadedIds.has(lesson.id) ? '#0D9488' : isDark ? '#94A3B8' : '#64748B'}
                          />
                        )}
                      </TouchableOpacity>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Authentic PDF Kitabs Library Tab */}
        {activeTab === 'pdfs' && (
          <View>
            <Text style={[styles.sectionHeading, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
              {language === 'ar' ? 'الكتب والرسائل المتاحة (PDF)' : language === 'am' ? 'የሸይኹ ኪታቦችና ረድዶች (PDF)' : 'Authentic Kitab & Treatise PDFs'} ({filteredPdfs.length})
            </Text>
            {filteredPdfs.map((pdf) => {
              const title = getTitle(pdf);
              const isSaved = isPdfOfflineSaved(pdf.pdf_url, title);
              const isSaving = Boolean(downloadingPdfUrls?.[pdf.pdf_url]);
              return (
                <View
                  key={pdf.id}
                  style={[styles.pdfCard, isDark && styles.seriesCardDark]}
                >
                  <View style={[styles.pdfCardTop, isRTL && styles.rtlRow]}>
                    <View style={styles.pdfIconBox}>
                      <Ionicons name="document-text" size={26} color="#DC2626" />
                    </View>
                    <View style={[styles.seriesListInfo, isRTL && { alignItems: 'flex-end' }]}>
                      <Text style={[styles.seriesListTitle, isDark && styles.textLight]} numberOfLines={2}>
                        {title}
                      </Text>
                      <Text style={[styles.seriesListDesc, isDark && styles.textMutedDark]} numberOfLines={2}>
                        {pdf.description}
                      </Text>
                      <Text style={styles.seriesListParts}>
                        📄 {pdf.size_mb} MB • 📅 {pdf.date}
                        {isSaved ? ' • ✅ Offline' : ''}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.pdfActionRow, isRTL && styles.rtlRow]}>
                    <TouchableOpacity
                      style={styles.pdfOpenBtn}
                      onPress={() => {
                        openPdfInApp(pdf.pdf_url, title, pdf.telegram_url);
                      }}
                    >
                      <Ionicons name="open-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.pdfOpenBtnText}>
                        {language === 'ar' ? 'فتح PDF' : language === 'am' ? 'PDF ክፈት' : 'Open PDF'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.pdfTgBtn,
                        isDark && styles.filterBarDark,
                        isSaved && { backgroundColor: '#ECFDF5', borderColor: '#10B981' },
                      ]}
                      onPress={() => savePdfOffline(pdf)}
                      disabled={isSaved || isSaving}
                    >
                      <Ionicons
                        name={isSaved ? 'checkmark-circle' : 'cloud-download-outline'}
                        size={16}
                        color={isSaved ? '#10B981' : '#0D9488'}
                      />
                      <Text style={[styles.pdfTgBtnText, isSaved && { color: '#10B981' }]}>
                        {isSaving
                          ? '...'
                          : isSaved
                            ? language === 'am' ? 'ወርዷል' : 'Saved'
                            : language === 'am' ? 'አውርድ' : 'Save Offline'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Book / PDF Reader Modal */}
      <BookReaderModal
        visible={!!readingLesson}
        onClose={() => setReadingLesson(null)}
        lesson={readingLesson}
      />
    </View>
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
  segmentContainer: {
    flexDirection: 'row',
    margin: 16,
    marginBottom: 8,
    backgroundColor: '#E2ECE9',
    borderRadius: 15,
    padding: 4,
    gap: 4,
  },
  segmentDark: {
    backgroundColor: '#101D2C',
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 11,
  },
  segmentBtnActive: {
    backgroundColor: '#0D9488',
  },
  segmentBtnActiveDark: {
    backgroundColor: '#0F766E',
  },
  librarySearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: '#DCE7E4',
    gap: 8,
  },
  librarySearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  lessonListHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDFA',
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  sortPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0D9488',
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#64748B',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  textLight: {
    color: '#F8FAFC',
  },
  textMutedDark: {
    color: '#94A3B8',
  },
  filterBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    padding: 12,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  filterBarDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  filterText: {
    fontSize: 13,
    color: '#334155',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 15,
    borderWidth: 1.3,
    borderColor: '#DCE7E4',
    alignItems: 'flex-start',
  },
  categoryCardDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  catTopRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  catIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catCountPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  catCountPillText: {
    fontSize: 11,
    fontWeight: '900',
  },
  catName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  catItemCount: {
    fontSize: 11.5,
    color: '#64748B',
  },
  seriesListItem: {
    flexDirection: 'row',
    alignItems: 'center',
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
  seriesListCover: {
    width: 72,
    height: 72,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  seriesListInfo: {
    flex: 1,
  },
  seriesListTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  seriesListAuthor: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '700',
    marginBottom: 4,
  },
  seriesListDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 6,
  },
  seriesListPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  seriesListParts: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  seriesPdfTag: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  seriesPdfTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  backIconPill: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0D9488',
  },
  detailHero: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1.3,
    borderColor: '#DCE7E4',
    overflow: 'hidden',
    position: 'relative',
  },
  detailHeroDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  detailAccentStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 5,
  },
  detailCover: {
    width: 124,
    height: 124,
    borderRadius: 18,
    marginTop: 6,
    marginBottom: 14,
    borderWidth: 2,
    borderColor: '#FDE68A',
  },
  detailTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 4,
  },
  detailAuthor: {
    fontSize: 13,
    color: '#0D9488',
    fontWeight: '700',
    marginBottom: 8,
  },
  detailDesc: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 12,
  },
  seriesProgressRow: {
    flexDirection: 'row',
    gap: 8,
  },
  badgePill: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  lessonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: '#DCE7E4',
    gap: 12,
  },
  lessonItemDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  lessonItemCurrent: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
  },
  lessonItemCurrentDark: {
    borderColor: '#14B8A6',
    backgroundColor: '#0C2927',
  },
  partBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  partNumber: {
    fontSize: 13,
    fontWeight: '800',
    color: '#047857',
  },
  lessonDetails: {
    flex: 1,
  },
  lessonTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  metaRow: {
    flexDirection: 'row',
  },
  metaText: {
    fontSize: 11,
    color: '#64748B',
  },
  actionBtn: {
    padding: 6,
  },
  progressTrackWide: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    marginTop: 12,
  },
  progressFillWide: {
    height: '100%',
    backgroundColor: '#0D9488',
  },
  downloadSeriesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 14,
  },
  heroActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  pdfCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  pdfCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  pdfIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  pdfActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pdfOpenBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#D97706',
    paddingVertical: 10,
    borderRadius: 12,
  },
  pdfOpenBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  pdfTgBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  pdfTgBtnText: {
    color: '#0D9488',
    fontWeight: '700',
    fontSize: 12,
  },
  downloadSeriesText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  dlProgressBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dlProgressBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#0D9488',
  },
  bookBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFBEB',
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 7,
    borderWidth: 0.8,
    borderColor: '#FDE68A',
    marginRight: 6,
  },
  bookBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
});

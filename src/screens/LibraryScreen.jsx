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
import { openPdfWithExternalReader } from '../utils/pdfOpener';
import { normalizeSearchText } from '../utils/textUtils';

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
    refreshOfflineStorage,
  } = useApp();

  const { playLesson, currentLesson, isPlaying } = useAudioPlayer();
  const isDark = theme === 'dark';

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

    return (
      <ScrollView
        style={[styles.container, isDark && styles.containerDark]}
        contentContainerStyle={styles.content}
      >
        <TouchableOpacity
          style={[styles.backButton, isRTL && styles.rtlRow]}
          onPress={() => setSelectedSeries(null)}
        >
          <Ionicons name="arrow-back" size={20} color="#0D9488" />
          <Text style={styles.backText}>{t.series}</Text>
        </TouchableOpacity>

        {/* Series Header Card */}
        <View style={[styles.detailHero, isDark && styles.detailHeroDark]}>
          <Image source={getBookCover(selectedSeries.id)} style={styles.detailCover} resizeMode="cover" />
          <Text style={[styles.detailTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
            {getTitle(selectedSeries)}
          </Text>
          <Text style={styles.detailAuthor}>{selectedSeries.author}</Text>
          <Text style={[styles.detailDesc, isDark && styles.textMutedDark, isRTL && { textAlign: 'right' }]}>
            {getDesc(selectedSeries)}
          </Text>

          <View style={[styles.seriesProgressRow, isRTL && styles.rtlRow]}>
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>
                {seriesProg.completed} / {selectedSeries.total_parts || seriesProg.total} {t.lessonCount}
              </Text>
            </View>
            {isSeriesCompleted && (
              <View style={[styles.badgePill, { backgroundColor: '#ECFDF5' }]}>
                <Text style={[styles.badgeText, { color: '#047857' }]}>Completed</Text>
              </View>
            )}
          </View>

          {/* Series Progress Bar (FR-APP-13) */}
          <View style={styles.progressTrackWide}>
            <View
              style={[
                styles.progressFillWide,
                {
                  width: `${Math.min(100, Math.max(0, seriesProg.percent || 0))}%`,
                },
              ]}
            />
          </View>

          {/* Download Whole Series & Open Kitab PDF Buttons */}
          <View style={[styles.heroActionRow, isRTL && styles.rtlRow]}>
            <TouchableOpacity
              style={[styles.downloadSeriesBtn, isDownloadingThisSeries && { opacity: 0.8 }]}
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
                style={[styles.downloadSeriesBtn, { backgroundColor: '#F59E0B' }]}
                onPress={async () => {
                  await openPdfWithExternalReader(
                    selectedSeries.book_pdf_url,
                    getTitle(selectedSeries),
                    selectedSeries.book_pdf_telegram_url
                  );
                  refreshOfflineStorage();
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
            <Ionicons name={sortAsc ? 'arrow-up' : 'arrow-down'} size={13} color="#0D9488" />
            <Text style={styles.sortPillText}>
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
                isRTL && styles.rtlRow,
              ]}
              onPress={() => playLesson(lesson)}
              activeOpacity={0.8}
            >
              <View style={styles.partBadge}>
                {isCurrent ? (
                  <Ionicons name={isPlaying ? 'pause' : 'play'} size={15} color="#0D9488" />
                ) : (
                  <Text style={styles.partNumber}>{lesson.part || 1}</Text>
                )}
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
                      <Ionicons name={(lesson.book_pdf_url || selectedSeries.book_pdf_url) ? 'document-text-outline' : 'book-outline'} size={12} color="#0D9488" />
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
                    color={isDownloaded ? '#0D9488' : isDark ? '#94A3B8' : '#64748B'}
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
    <View style={[styles.container, isDark && styles.containerDark]}>
      {/* Top Segmented Controls */}
      <View style={[styles.segmentContainer, isDark && styles.segmentDark, isRTL && styles.rtlRow]}>
        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'categories' && (isDark ? styles.segmentBtnActiveDark : styles.segmentBtnActive)]}
          onPress={() => {
            setActiveTab('categories');
            setSelectedCategory(null);
          }}
        >
          <Text
            style={[
              styles.segmentText,
              activeTab === 'categories' && styles.segmentTextActive,
              isDark && activeTab !== 'categories' && styles.textMutedDark,
            ]}
          >
            {t.categories}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'series' && (isDark ? styles.segmentBtnActiveDark : styles.segmentBtnActive)]}
          onPress={() => {
            setActiveTab('series');
            setSelectedCategory(null);
          }}
        >
          <Text
            style={[
              styles.segmentText,
              activeTab === 'series' && styles.segmentTextActive,
              isDark && activeTab !== 'series' && styles.textMutedDark,
            ]}
          >
            {t.series}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'pdfs' && (isDark ? styles.segmentBtnActiveDark : styles.segmentBtnActive)]}
          onPress={() => {
            setActiveTab('pdfs');
            setSelectedCategory(null);
          }}
        >
          <Text
            style={[
              styles.segmentText,
              activeTab === 'pdfs' && styles.segmentTextActive,
              isDark && activeTab !== 'pdfs' && styles.textMutedDark,
            ]}
          >
            PDF ({(pdfs || []).length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Library Filter Search Bar */}
      {(activeTab === 'series' || activeTab === 'pdfs' || selectedCategory) && (
        <View style={[styles.librarySearchBar, isDark && styles.segmentDark, isRTL && styles.rtlRow]}>
          <Ionicons name="search" size={17} color="#94A3B8" />
          <TextInput
            style={[styles.librarySearchInput, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
            placeholder={
              activeTab === 'pdfs'
                ? language === 'am' ? 'PDF ኪታብ ይፈልጉ...' : 'Filter PDFs...'
                : language === 'am' ? 'ኪታብ ወይም ደርስ ይፈልጉ...' : 'Filter series or lessons...'
            }
            placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
            value={libraryQuery}
            onChangeText={setLibraryQuery}
          />
          {libraryQuery.length > 0 && (
            <TouchableOpacity onPress={() => setLibraryQuery('')}>
              <Ionicons name="close-circle" size={17} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
      )}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Selected Category Filter Indicator */}
        {selectedCategory && (
          <View style={[styles.filterBar, isDark && styles.filterBarDark, isRTL && styles.rtlRow]}>
            <Text style={[styles.filterText, isDark && styles.textLight]}>
              Filtered by: <Text style={{ color: '#0D9488', fontWeight: '800' }}>{getTitle(selectedCategory)}</Text>
            </Text>
            <TouchableOpacity onPress={() => setSelectedCategory(null)}>
              <Ionicons name="close-circle" size={20} color="#0D9488" />
            </TouchableOpacity>
          </View>
        )}

        {/* Categories Tab (FR-APP-16) */}
        {activeTab === 'categories' && !selectedCategory && (
          <View style={styles.categoryGrid}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryCard, isDark && styles.categoryCardDark]}
                onPress={() => setSelectedCategory(cat)}
                activeOpacity={0.8}
              >
                <View style={[styles.catIconWrap, { backgroundColor: `${cat.color}20` }]}>
                  <Ionicons name={cat.icon || 'book'} size={24} color={cat.color} />
                </View>
                <Text style={[styles.catName, isDark && styles.textLight]} numberOfLines={2}>
                  {getTitle(cat)}
                </Text>
                <Text style={[styles.catItemCount, isDark && styles.textMutedDark]}>
                  {cat.itemCount} {t.lessonCount}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Series List (FR-APP-10) */}
        {(activeTab === 'series' || (activeTab === 'categories' && selectedCategory)) && (
          <View>
            {displaySeries.map((s) => {
              const prog = getSeriesProgress ? getSeriesProgress(s.id) : { completed: 0, total: s.total_parts || 0, percent: 0 };
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.seriesListItem, isDark && styles.seriesCardDark, isRTL && styles.rtlRow]}
                  onPress={() => setSelectedSeries(s)}
                  activeOpacity={0.8}
                >
                  <Image source={getBookCover(s.id)} style={styles.seriesListCover} resizeMode="cover" />
                  <View style={[styles.seriesListInfo, isRTL && { alignItems: 'flex-end' }]}>
                    <Text style={[styles.seriesListTitle, isDark && styles.textLight]} numberOfLines={1}>
                      {getTitle(s)}
                    </Text>
                    <Text style={styles.seriesListAuthor} numberOfLines={1}>{s.author}</Text>
                    <Text style={[styles.seriesListDesc, isDark && styles.textMutedDark]} numberOfLines={2}>
                      {getDesc(s)}
                    </Text>
                    <Text style={styles.seriesListParts}>
                      {prog.completed} / {s.total_parts || prog.total} {t.lessonCount}
                    </Text>
                  </View>
                  <Ionicons
                    name={isRTL ? 'chevron-back' : 'chevron-forward'}
                    size={20}
                    color={isDark ? '#64748B' : '#94A3B8'}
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
                      onPress={async () => {
                        await openPdfWithExternalReader(pdf.pdf_url, title, pdf.telegram_url);
                        refreshOfflineStorage();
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
  segmentContainer: {
    flexDirection: 'row',
    margin: 16,
    marginBottom: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
  },
  segmentDark: {
    backgroundColor: '#1E293B',
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentBtnActiveDark: {
    backgroundColor: '#0F2926',
    borderWidth: 1,
    borderColor: '#0D9488',
  },
  librarySearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 40,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  sortPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0D9488',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  segmentTextActive: {
    color: '#0D9488',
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
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  filterBarDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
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
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'flex-start',
  },
  categoryCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  catIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  catName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  catItemCount: {
    fontSize: 12,
    color: '#64748B',
  },
  seriesListItem: {
    flexDirection: 'row',
    alignItems: 'center',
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
  seriesListCover: {
    width: 70,
    height: 70,
    borderRadius: 12,
  },
  seriesListInfo: {
    flex: 1,
  },
  seriesListTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  seriesListAuthor: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '600',
    marginBottom: 4,
  },
  seriesListDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 4,
  },
  seriesListParts: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  backText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0D9488',
  },
  detailHero: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  detailHeroDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  detailCover: {
    width: 120,
    height: 120,
    borderRadius: 16,
    marginBottom: 14,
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
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  lessonItemDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  lessonItemCurrent: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
  },
  lessonItemCurrentDark: {
    borderColor: '#14B8A6',
    backgroundColor: '#0F2926',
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
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    borderRadius: 12,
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
    backgroundColor: '#0D9488',
    paddingVertical: 9,
    borderRadius: 10,
  },
  pdfOpenBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  pdfTgBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CCFBF1',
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
    backgroundColor: '#ECFDF5',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: '#A7F3D0',
    marginRight: 6,
  },
  bookBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#047857',
  },
});

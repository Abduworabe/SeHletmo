import React, { useState, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
  Image,
  Share,
  Linking,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { useApp } from '../context/AppContext';
import { BookReaderModal } from './BookReaderModal';
import { getBookCover } from '../data/bookCovers';
import { saveAndExportBlogNote } from '../utils/offlineStorage';

const { width, height } = Dimensions.get('window');
const ARTWORK_SIZE = Math.min(width - 96, Math.max(175, Math.round(height * 0.26)));

const formatTime = (secs) => {
  if (isNaN(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

export const FullPlayerModal = () => {
  const {
    currentLesson,
    isPlaying,
    isLoading,
    togglePlayPause,
    playNextPart,
    playPreviousPart,
    playLesson,
    positionSec,
    durationSec,
    seekTo,
    skipBy,
    speed,
    changeSpeed,
    sleepTimerRemaining,
    setSleepTimer,
    isFullPlayerVisible,
    setIsFullPlayerVisible,
    closePlayer,
    audioError,
    isPlayingOfflineFile,
  } = useAudioPlayer();

  const {
    language,
    t,
    isRTL,
    theme,
    series,
    toggleFavorite,
    favoriteIds,
    downloadedIds,
    downloadProgress,
    toggleDownload,
    exportLessonAudio,
    exportingAudioId,
    completedLessonIds,
    toggleLessonComplete,
    isPdfOfflineSaved,
    savePdfOffline,
    downloadingPdfUrls,
    openPdfInApp,
  } = useApp();
  const isDark = theme === 'dark';

  const [showSpeedModal, setShowSpeedModal] = useState(false);
  const [showSleepModal, setShowSleepModal] = useState(false);
  const [showBookModal, setShowBookModal] = useState(false);
  const [playerViewMode, setPlayerViewMode] = useState('cover'); // 'cover' | 'blog' | 'pdf'
  const [isSavingBlog, setIsSavingBlog] = useState(false);
  const [scrubSec, setScrubSec] = useState(null);

  const trackWidthRef = useRef(Math.max(200, width - 36));
  const dragStartRef = useRef({ locX: 0, startPageX: 0 });
  const scrubSecRef = useRef(null);

  const effectiveDuration = durationSec > 0 ? durationSec : currentLesson?.duration_sec || 0;

  const updateScrubFromLocalX = (localX) => {
    const trackW = trackWidthRef.current;
    if (!trackW || !effectiveDuration || localX == null || Number.isNaN(localX)) return null;
    const ratio = Math.max(0, Math.min(1, localX / trackW));
    const sec = Math.floor(ratio * effectiveDuration);
    scrubSecRef.current = sec;
    setScrubSec(sec);
    return sec;
  };

  const handleScrubGrant = (evt) => {
    const { locationX, pageX } = evt.nativeEvent;
    const safeLocX = typeof locationX === 'number' ? locationX : 0;
    const safePageX = typeof pageX === 'number' ? pageX : 0;
    dragStartRef.current = { locX: safeLocX, startPageX: safePageX };
    updateScrubFromLocalX(safeLocX);
  };

  const handleScrubMove = (evt) => {
    const { pageX, locationX } = evt.nativeEvent;
    const { locX, startPageX } = dragStartRef.current;
    if (typeof pageX === 'number' && startPageX > 0) {
      updateScrubFromLocalX(locX + (pageX - startPageX));
    } else if (typeof locationX === 'number') {
      updateScrubFromLocalX(locationX);
    }
  };

  const handleScrubRelease = (evt) => {
    const { pageX, locationX } = evt.nativeEvent;
    const { locX, startPageX } = dragStartRef.current;
    let finalSec = scrubSecRef.current;
    if (typeof pageX === 'number' && startPageX > 0) {
      finalSec = updateScrubFromLocalX(locX + (pageX - startPageX));
    } else if (typeof locationX === 'number') {
      finalSec = updateScrubFromLocalX(locationX);
    }
    const target = finalSec !== null && finalSec !== undefined ? finalSec : scrubSecRef.current;
    scrubSecRef.current = null;
    setScrubSec(null);
    if (target !== null && target !== undefined) {
      seekTo(target);
    }
  };

  const handleScrubTerminate = () => {
    const target = scrubSecRef.current;
    scrubSecRef.current = null;
    setScrubSec(null);
    if (target !== null && target !== undefined) {
      seekTo(target);
    }
  };

  if (!currentLesson) return null;

  const isFavorited = favoriteIds.has(currentLesson.id);
  const isDownloaded = downloadedIds.has(currentLesson.id);
  const dlPct = downloadProgress?.[currentLesson.id];
  const matchedSeries = currentLesson.seriesId
    ? (series || []).find((s) => s.id === currentLesson.seriesId)
    : null;
  const coverSeriesId =
    currentLesson.seriesId || (String(currentLesson.id || '').startsWith('fat_') ? 'ser_fatawa_series' : null);
  const blogContent =
    currentLesson.matn_text ||
    currentLesson.telegram_text ||
    `${currentLesson.title_am || ''}\n\n🔗 ${currentLesson.telegram_url || `https://t.me/abdulham/${currentLesson.telegram_msg_id || ''}`}`;
  const attachedPdfUrl = currentLesson.book_pdf_url || matchedSeries?.book_pdf_url || null;
  const effectiveBookTitle = currentLesson.book_title || matchedSeries?.book_title || null;
  const isPdfSaved = attachedPdfUrl
    ? isPdfOfflineSaved(attachedPdfUrl, effectiveBookTitle || currentLesson.title_am)
    : false;
  const isSavingPdf = attachedPdfUrl ? Boolean(downloadingPdfUrls?.[attachedPdfUrl]) : false;

  const handleSaveBlog = async () => {
    if (isSavingBlog) return;
    setIsSavingBlog(true);
    try {
      await saveAndExportBlogNote(lessonTitle, blogContent, currentLesson.id);
    } catch (e) {
      console.warn('Could not export blog note:', e);
    } finally {
      setIsSavingBlog(false);
    }
  };

  const lessonTitle =
    language === 'ar'
      ? currentLesson.title_ar
      : language === 'am'
        ? currentLesson.title_am
        : currentLesson.title_en;

  const displayedPositionSec = scrubSec !== null ? scrubSec : positionSec;
  const progressPercent = effectiveDuration > 0 ? Math.min(100, Math.max(0, (displayedPositionSec / effectiveDuration) * 100)) : 0;

  const onShare = async () => {
    try {
      await Share.share({
        title: lessonTitle,
        message: `${lessonTitle} - ${currentLesson.speaker}\n${t.appTitle}`,
      });
    } catch (e) {
      console.warn(e);
    }
  };

  return (
    <Modal
      visible={isFullPlayerVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setIsFullPlayerVisible(false)}
    >
      <SafeAreaView style={[styles.container, isDark && styles.containerDark]}>
        {/* Top Header */}
        <View style={[styles.header, isRTL && styles.rtlRow]}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => setIsFullPlayerVisible(false)}
          >
            <Ionicons name="chevron-down" size={26} color={isDark ? '#F8FAFC' : '#0F172A'} />
          </TouchableOpacity>

          <Text style={[styles.headerTitle, isDark && styles.textLight]} numberOfLines={1}>
            {t.playing}
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <TouchableOpacity style={styles.iconButton} onPress={onShare}>
              <Ionicons name="share-social-outline" size={22} color={isDark ? '#F8FAFC' : '#0F172A'} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.iconButton,
                {
                  borderRadius: 18,
                  backgroundColor: isDark ? 'rgba(225, 29, 72, 0.16)' : '#FFF1F2',
                },
              ]}
              onPress={closePlayer}
              accessibilityLabel="Close audio player"
              accessibilityRole="button"
            >
              <Ionicons name="close" size={21} color={isDark ? '#FDA4AF' : '#E11D48'} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={scrubSec === null}
          bounces={false}
        >
          {/* Inline Mode Switcher: Cover vs Live Blog Notes vs Attached PDF */}
          <View style={[styles.modeSwitcher, isDark && styles.modeSwitcherDark, isRTL && styles.rtlRow]}>
            <TouchableOpacity
              style={[styles.modeBtn, playerViewMode === 'cover' && styles.modeBtnActive]}
              onPress={() => setPlayerViewMode('cover')}
            >
              <Ionicons name="musical-notes" size={14} color={playerViewMode === 'cover' ? '#0D9488' : '#64748B'} />
              <Text style={[styles.modeBtnText, playerViewMode === 'cover' && styles.modeBtnTextActive]}>
                {language === 'ar' ? 'الصوت' : language === 'am' ? 'ማጫወቻ' : 'Audio'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeBtn, playerViewMode === 'blog' && styles.modeBtnActive]}
              onPress={() => setPlayerViewMode('blog')}
            >
              <Ionicons name="reader-outline" size={14} color={playerViewMode === 'blog' ? '#0D9488' : '#64748B'} />
              <Text style={[styles.modeBtnText, playerViewMode === 'blog' && styles.modeBtnTextActive]}>
                {language === 'ar' ? 'نص الدرس' : language === 'am' ? 'ፅሁፍ (Blog)' : 'Blog'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeBtn, playerViewMode === 'pdf' && styles.modeBtnActive]}
              onPress={() => setPlayerViewMode('pdf')}
            >
              <Ionicons name="document-text-outline" size={14} color={playerViewMode === 'pdf' ? '#0D9488' : '#64748B'} />
              <Text style={[styles.modeBtnText, playerViewMode === 'pdf' && styles.modeBtnTextActive]}>
                {attachedPdfUrl ? 'PDF ✓' : 'PDF'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Artwork / Live Blog / Attached PDF Card */}
          <View style={styles.artworkContainer}>
            {playerViewMode === 'cover' ? (
              <View style={[styles.artworkBox, isDark && styles.artworkBoxDark]}>
                <Image
                  source={getBookCover(coverSeriesId)}
                  style={styles.artworkCoverImage}
                  resizeMode="cover"
                />
              </View>
            ) : playerViewMode === 'blog' ? (
              <View style={[styles.inlineReaderBox, isDark && styles.artworkBoxDark]}>
                <View style={[styles.inlineBlogTopBar, isRTL && styles.rtlRow]}>
                  <Text style={styles.inlineBlogBadge} numberOfLines={1}>
                    @abdulham • #{currentLesson.telegram_msg_id || ''}
                  </Text>
                  <TouchableOpacity
                    style={styles.inlineBlogSaveBtn}
                    onPress={handleSaveBlog}
                    disabled={isSavingBlog}
                  >
                    <Ionicons name="download-outline" size={13} color="#0D9488" />
                    <Text style={styles.inlineBlogSaveText}>
                      {isSavingBlog
                        ? '...'
                        : language === 'ar'
                          ? 'حفظ النص'
                          : language === 'am'
                            ? 'ፅሁፉን አውርድ'
                            : 'Download Blog'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <ScrollView showsVerticalScrollIndicator={true} nestedScrollEnabled contentContainerStyle={{ padding: 12 }}>
                  <Text style={[styles.inlineBlogText, isDark && styles.textLight]}>
                    {blogContent}
                  </Text>
                </ScrollView>
              </View>
            ) : (
              <View style={[styles.inlineReaderBox, isDark && styles.artworkBoxDark, { justifyContent: 'center', alignItems: 'center', padding: 14 }]}>
                <Ionicons name="document-text" size={40} color={attachedPdfUrl ? '#0D9488' : '#94A3B8'} />
                <Text style={[styles.inlinePdfTitle, isDark && styles.textLight]} numberOfLines={2}>
                  {effectiveBookTitle || currentLesson.book_ref || lessonTitle}
                </Text>
                <Text style={[styles.inlinePdfSub, isDark && styles.speakerDark]} numberOfLines={2}>
                  {attachedPdfUrl
                    ? language === 'ar'
                      ? 'ملف PDF مرفق لهذا الدرس جاهز للفتح'
                      : language === 'am'
                        ? 'ከደርሱ ጋር የተያያዘ የPDF ኪታብ አለ'
                        : 'Kitab PDF attached and ready'
                    : language === 'ar'
                      ? 'لا يوجد PDF منفصل لهذا التسجيل — افتح المنشور الأصلي'
                      : language === 'am'
                        ? 'ለዚህ ደርስ የተለየ PDF የለም — የቴሌግራም መልዕክቱን ይክፈቱ'
                        : 'No standalone PDF — open original @abdulham post'}
                </Text>
                <View style={[styles.inlinePdfBtnRow, isRTL && styles.rtlRow]}>
                  <TouchableOpacity
                    style={styles.inlinePdfBtn}
                    onPress={() => {
                      const tgFallback =
                        currentLesson.book_pdf_telegram_url ||
                        currentLesson.telegram_url ||
                        `https://t.me/abdulham/${currentLesson.telegram_msg_id || ''}`;
                      if (!attachedPdfUrl) {
                        Linking.openURL(tgFallback).catch(() => { });
                        return;
                      }
                      setIsFullPlayerVisible(false);
                      openPdfInApp(attachedPdfUrl, effectiveBookTitle || lessonTitle, tgFallback);
                    }}
                  >
                    <Ionicons name={attachedPdfUrl ? 'open-outline' : 'paper-plane-outline'} size={15} color="#FFFFFF" />
                    <Text style={styles.inlinePdfBtnText}>
                      {attachedPdfUrl
                        ? language === 'ar'
                          ? 'فتح PDF'
                          : language === 'am'
                            ? 'PDF ክፈት'
                            : 'Open PDF'
                        : '@abdulham'}
                    </Text>
                  </TouchableOpacity>

                  {attachedPdfUrl && (
                    <TouchableOpacity
                      style={[
                        styles.inlinePdfSaveBtn,
                        isPdfSaved && { backgroundColor: '#ECFDF5', borderColor: '#10B981' },
                      ]}
                      onPress={() =>
                        savePdfOffline({
                          pdf_url: attachedPdfUrl,
                          title_am: effectiveBookTitle || lessonTitle,
                        })
                      }
                      disabled={isPdfSaved || isSavingPdf}
                    >
                      <Ionicons
                        name={isPdfSaved ? 'checkmark-circle' : 'cloud-download-outline'}
                        size={15}
                        color={isPdfSaved ? '#10B981' : '#0D9488'}
                      />
                      <Text style={[styles.inlinePdfSaveText, isPdfSaved && { color: '#10B981' }]}>
                        {isSavingPdf ? '...' : isPdfSaved ? 'Offline ✓' : language === 'am' ? 'አውርድ' : 'Save PDF'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
          </View>

          {/* Lesson Info */}
          <View style={[styles.infoSection, isRTL && { alignItems: 'center' }]}>
            <Text style={[styles.lessonTitle, isDark && styles.textLight]} numberOfLines={2}>
              {lessonTitle}
            </Text>
            <Text style={[styles.speakerName, isDark && styles.speakerDark]}>
              {currentLesson.speaker} {currentLesson.part ? `• ${t.part} ${currentLesson.part}` : ''}
              {isPlayingOfflineFile ? ' • Offline ✓' : ''}
            </Text>

            {audioError && (
              <TouchableOpacity
                style={styles.audioErrorWrap}
                onPress={() => playLesson(currentLesson, positionSec)}
                activeOpacity={0.8}
              >
                <Text style={styles.audioErrorBanner} numberOfLines={2}>
                  {audioError}
                </Text>
                <Text style={styles.retryInlineText}>
                  {language === 'ar' ? 'إعادة المحاولة' : language === 'am' ? 'እንደገና ሞክር' : 'Tap to Retry'}
                </Text>
              </TouchableOpacity>
            )}

            {/* Mark Complete Checkbox Pill */}
            <TouchableOpacity
              style={[
                styles.completionPill,
                completedLessonIds.has(currentLesson.id) && styles.completionPillDone,
                isDark && styles.completionPillDark,
                isRTL && styles.rtlRow,
              ]}
              onPress={() => toggleLessonComplete(currentLesson.id)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={
                  completedLessonIds.has(currentLesson.id)
                    ? 'checkmark-circle'
                    : 'checkmark-circle-outline'
                }
                size={16}
                color={completedLessonIds.has(currentLesson.id) ? '#10B981' : '#64748B'}
              />
              <Text
                style={[
                  styles.completionPillText,
                  completedLessonIds.has(currentLesson.id) && styles.completionPillTextDone,
                ]}
              >
                {completedLessonIds.has(currentLesson.id)
                  ? language === 'ar'
                    ? 'تم إكمال الدرس ✔️'
                    : 'ደርሱን አጠናቅቀዋል ✔️'
                  : language === 'ar'
                    ? 'تحديد كمكتمل'
                    : 'ደርሱን አጠናቅቄያለሁ'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Fixed Player Dock (Scrubber + Controls + Utility Chips) outside ScrollView so dragging never conflicts */}
        <View style={styles.playerDock}>
          {/* Scrubber / Progress Bar (supports both tap and drag) */}
          <View style={styles.progressContainer}>
            <View
              pointerEvents="box-only"
              style={styles.scrubberHitArea}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0) {
                  trackWidthRef.current = w;
                }
              }}
              onStartShouldSetResponder={() => true}
              onStartShouldSetResponderCapture={() => true}
              onMoveShouldSetResponder={() => true}
              onMoveShouldSetResponderCapture={() => true}
              onResponderTerminationRequest={() => false}
              onResponderGrant={handleScrubGrant}
              onResponderMove={handleScrubMove}
              onResponderRelease={handleScrubRelease}
              onResponderTerminate={handleScrubTerminate}
            >
              <View pointerEvents="none" style={[styles.progressBarBackground, isDark && { backgroundColor: '#203247' }]}>
                <View style={[styles.progressBarActive, { width: `${progressPercent}%` }]} />
                <View
                  style={[
                    styles.sliderThumb,
                    scrubSec !== null && styles.sliderThumbActive,
                    { left: `${progressPercent}%` },
                  ]}
                />
              </View>
            </View>

            <View style={styles.timeRow}>
              <Text style={[styles.timeText, scrubSec !== null && { color: '#0D9488', fontWeight: '800' }, isDark && styles.timeTextDark]}>
                {formatTime(displayedPositionSec)}
              </Text>
              <Text style={[styles.timeText, isDark && styles.timeTextDark]}>
                {formatTime(effectiveDuration)}
              </Text>
            </View>
          </View>

          {/* Main Controls */}
          <View style={[styles.controlsRow, isRTL && styles.rtlRow]}>
            <TouchableOpacity
              style={styles.sideControlBtn}
              onPress={() => toggleFavorite(currentLesson.id)}
            >
              <Ionicons
                name={isFavorited ? 'heart' : 'heart-outline'}
                size={22}
                color={isFavorited ? '#EF4444' : isDark ? '#94A3B8' : '#64748B'}
              />
            </TouchableOpacity>

            <TouchableOpacity style={styles.sideControlBtn} onPress={playPreviousPart}>
              <Ionicons name="play-skip-back" size={21} color={isDark ? '#F8FAFC' : '#1E293B'} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.skipBtn} onPress={() => skipBy(-15)}>
              <Ionicons name="play-back-outline" size={22} color={isDark ? '#F8FAFC' : '#1E293B'} />
              <Text style={[styles.skipLabel, isDark && styles.timeTextDark]}>15s</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.mainPlayBtn} onPress={togglePlayPause}>
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name={isPlaying ? 'pause' : 'play'} size={30} color="#FFFFFF" />
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.skipBtn} onPress={() => skipBy(15)}>
              <Ionicons name="play-forward-outline" size={22} color={isDark ? '#F8FAFC' : '#1E293B'} />
              <Text style={[styles.skipLabel, isDark && styles.timeTextDark]}>15s</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.sideControlBtn} onPress={playNextPart}>
              <Ionicons name="play-skip-forward" size={21} color={isDark ? '#F8FAFC' : '#1E293B'} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sideControlBtn}
              onPress={() => toggleDownload(currentLesson.id)}
            >
              {dlPct !== undefined ? (
                <View style={styles.dlPctBadge}>
                  <Text style={styles.dlPctText}>{dlPct}%</Text>
                </View>
              ) : (
                <Ionicons
                  name={isDownloaded ? 'checkmark-circle' : 'arrow-down-circle-outline'}
                  size={22}
                  color={isDownloaded ? '#0D9488' : isDark ? '#94A3B8' : '#64748B'}
                />
              )}
            </TouchableOpacity>
          </View>

          {/* Bottom Utility Actions: Speed, Sleep Timer, Attached Book/PDF & Download Blog */}
          <View style={[styles.bottomBar, isRTL && styles.rtlRow]}>
            <TouchableOpacity
              style={[styles.utilityChip, { backgroundColor: isDark ? '#2B200B' : '#FFFBEB', borderColor: isDark ? '#92400E' : '#FDE68A' }]}
              onPress={() => setShowBookModal(true)}
            >
              <Ionicons name="book" size={15} color="#D97706" />
              <Text style={[styles.utilityText, { color: isDark ? '#FDE68A' : '#B45309' }]}>
                {language === 'ar' ? 'الكتاب / PDF' : language === 'am' ? 'ኪታቡ (PDF)' : 'Book / PDF'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.utilityChip, { backgroundColor: isDark ? '#0B2B29' : '#F0FDFA', borderColor: isDark ? '#115E59' : '#99F6E4' }]}
              onPress={() => exportLessonAudio(currentLesson)}
              disabled={exportingAudioId === currentLesson.id}
            >
              <Ionicons name="share-outline" size={15} color="#0D9488" />
              <Text style={[styles.utilityText, isDark && styles.utilityTextDark]}>
                {exportingAudioId === currentLesson.id
                  ? `${dlPct ?? 0}%`
                  : language === 'ar'
                    ? 'حفظ الصوت'
                    : language === 'am'
                      ? 'ድምፁን ወደ ውጭ አውርድ'
                      : 'Save Audio'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.utilityChip, { backgroundColor: isDark ? '#171C3B' : '#EEF2FF', borderColor: isDark ? '#312E81' : '#C7D2FE' }]}
              onPress={handleSaveBlog}
              disabled={isSavingBlog}
            >
              <Ionicons name="download-outline" size={15} color="#4F46E5" />
              <Text style={[styles.utilityText, { color: isDark ? '#A5B4FC' : '#4338CA' }]}>
                {isSavingBlog ? '...' : language === 'ar' ? 'تنزيل النص' : language === 'am' ? 'ፅሁፉን አውርድ' : 'Download Blog'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.utilityChip, { backgroundColor: isDark ? '#064E3B' : '#ECFDF5', borderColor: isDark ? '#059669' : '#A7F3D0' }]}
              onPress={() => setShowSpeedModal(true)}
            >
              <Ionicons name="speedometer-outline" size={15} color="#059669" />
              <Text style={[styles.utilityText, { color: isDark ? '#6EE7B7' : '#047857' }]}>
                {speed}x
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.utilityChip, { backgroundColor: isDark ? '#2E1065' : '#F5F3FF', borderColor: isDark ? '#5B21B6' : '#DDD6FE' }]}
              onPress={() => setShowSleepModal(true)}
            >
              <Ionicons
                name={sleepTimerRemaining ? 'moon' : 'moon-outline'}
                size={15}
                color={sleepTimerRemaining ? '#F59E0B' : '#7C3AED'}
              />
              <Text style={[styles.utilityText, { color: isDark ? '#DDD6FE' : '#6D28D9' }]}>
                {sleepTimerRemaining ? `${sleepTimerRemaining}m` : t.sleepTimer}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.utilityChip, { backgroundColor: isDark ? '#0C4A6E' : '#E0F2FE', borderColor: isDark ? '#0369A1' : '#BAE6FD' }]}
              onPress={() => {
                const tgUrl =
                  currentLesson.telegram_url ||
                  `https://t.me/abdulham/${currentLesson.telegram_msg_id || ''}`;
                Linking.openURL(tgUrl).catch(() => { });
              }}
            >
              <Ionicons name="paper-plane-outline" size={14} color="#0284C7" />
              <Text style={[styles.utilityText, { color: isDark ? '#7DD3FC' : '#0369A1' }]}>Telegram</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Speed Selector Modal */}
        {showSpeedModal && (
          <View style={styles.overlaySheet}>
            <View style={[styles.modalCard, isDark && styles.modalCardDark]}>
              <Text style={[styles.modalTitle, isDark && styles.textLight]}>{t.speed}</Text>
              <View style={styles.optionsGrid}>
                {[0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => (
                  <TouchableOpacity
                    key={rate}
                    style={[
                      styles.optionItem,
                      speed === rate && styles.optionItemActive,
                      isDark && styles.optionItemDark,
                    ]}
                    onPress={() => {
                      changeSpeed(rate);
                      setShowSpeedModal(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        speed === rate && styles.optionTextActive,
                        isDark && styles.textLight,
                      ]}
                    >
                      {rate}x
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setShowSpeedModal(false)}
              >
                <Text style={styles.closeModalText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Sleep Timer Modal */}
        {showSleepModal && (
          <View style={styles.overlaySheet}>
            <View style={[styles.modalCard, isDark && styles.modalCardDark]}>
              <Text style={[styles.modalTitle, isDark && styles.textLight]}>{t.sleepTimer}</Text>
              <View style={styles.optionsGrid}>
                {[
                  { label: t.off, value: null },
                  { label: `15 ${t.minutes}`, value: 15 },
                  { label: `30 ${t.minutes}`, value: 30 },
                  { label: `45 ${t.minutes}`, value: 45 },
                  { label: `60 ${t.minutes}`, value: 60 },
                ].map((item, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.optionItem,
                      sleepTimerRemaining === item.value && styles.optionItemActive,
                      isDark && styles.optionItemDark,
                    ]}
                    onPress={() => {
                      setSleepTimer(item.value);
                      setShowSleepModal(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        sleepTimerRemaining === item.value && styles.optionTextActive,
                        isDark && styles.textLight,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setShowSleepModal(false)}
              >
                <Text style={styles.closeModalText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Simultaneous Book/PDF Reader (FR-ADM-17) */}
        <BookReaderModal
          visible={showBookModal}
          onClose={() => setShowBookModal(false)}
          lesson={currentLesson}
        />
      </SafeAreaView>
    </Modal>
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
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 8,
    flexGrow: 1,
    justifyContent: 'center',
  },
  playerDock: {
    paddingHorizontal: 18,
    paddingBottom: 20,
    paddingTop: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 4,
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  iconButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  textLight: {
    color: '#F8FAFC',
  },
  artworkContainer: {
    alignItems: 'center',
    marginVertical: 10,
  },
  artworkBox: {
    width: ARTWORK_SIZE,
    height: ARTWORK_SIZE,
    borderRadius: 26,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#F59E0B',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 7,
    overflow: 'hidden',
  },
  artworkBoxDark: {
    backgroundColor: '#101D2C',
    borderColor: '#FBBF24',
  },
  artworkCoverImage: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  modeSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 3,
    marginTop: 4,
    marginBottom: 4,
    gap: 4,
  },
  modeSwitcherDark: {
    backgroundColor: '#1E293B',
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    borderRadius: 9,
  },
  modeBtnActive: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
  },
  modeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  modeBtnTextActive: {
    color: '#0D9488',
  },
  inlineReaderBox: {
    width: '100%',
    height: ARTWORK_SIZE + 20,
    maxHeight: 250,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CCFBF1',
    overflow: 'hidden',
  },
  inlineBlogTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 8,
  },
  inlineBlogBadge: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#0D9488',
  },
  inlineBlogSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  inlineBlogSaveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0D9488',
  },
  inlineBlogText: {
    fontSize: 13.5,
    lineHeight: 21,
    color: '#1E293B',
    fontWeight: '500',
  },
  inlinePdfTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  inlinePdfSub: {
    fontSize: 11.5,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 12,
  },
  inlinePdfBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  inlinePdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0D9488',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  inlinePdfBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  inlinePdfSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  inlinePdfSaveText: {
    color: '#0D9488',
    fontWeight: '700',
    fontSize: 12,
  },
  audioErrorWrap: {
    marginTop: 6,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    alignItems: 'center',
  },
  audioErrorBanner: {
    fontSize: 11,
    fontWeight: '700',
    color: '#DC2626',
    textAlign: 'center',
  },
  retryInlineText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0D9488',
    marginTop: 2,
  },
  arabicCalligraphy: {
    marginTop: 14,
    fontSize: 14,
    color: '#0D9488',
    fontWeight: '700',
  },
  infoSection: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  lessonTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 6,
  },
  speakerName: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center',
  },
  speakerDark: {
    color: '#94A3B8',
  },
  completionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  completionPillDone: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  completionPillDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  completionPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  completionPillTextDone: {
    color: '#047857',
  },
  progressContainer: {
    width: '100%',
    paddingVertical: 6,
  },
  scrubberHitArea: {
    width: '100%',
    height: 36,
    justifyContent: 'center',
  },
  progressBarBackground: {
    width: '100%',
    height: 7,
    backgroundColor: '#DCE7E4',
    borderRadius: 4,
    position: 'relative',
    justifyContent: 'center',
  },
  progressBarActive: {
    height: '100%',
    backgroundColor: '#0D9488',
    borderRadius: 4,
  },
  sliderThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -9,
    backgroundColor: '#0D9488',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    top: -5.5,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 4,
  },
  sliderThumbActive: {
    width: 22,
    height: 22,
    borderRadius: 11,
    marginLeft: -11,
    top: -7.5,
    backgroundColor: '#F59E0B',
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  timeText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  timeTextDark: {
    color: '#94A3B8',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginVertical: 6,
  },
  sideControlBtn: {
    padding: 8,
  },
  dlPctBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dlPctText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#0D9488',
  },
  skipBtn: {
    alignItems: 'center',
    padding: 6,
  },
  skipLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 2,
  },
  mainPlayBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 5,
  },
  bottomBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 8,
    paddingBottom: 6,
  },
  utilityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  utilityChipDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  bookUtilityChip: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  utilityText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  utilityTextDark: {
    color: '#2DD4BF',
  },
  overlaySheet: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
  },
  modalCardDark: {
    backgroundColor: '#1E293B',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 16,
  },
  optionsGrid: {
    width: '100%',
    gap: 8,
  },
  optionItem: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  optionItemDark: {
    backgroundColor: '#334155',
  },
  optionItemActive: {
    backgroundColor: '#CCFBF1',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  optionTextActive: {
    color: '#0D9488',
  },
  closeModalBtn: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#0D9488',
  },
  closeModalText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Linking,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { useApp } from '../context/AppContext';
import { formatTimeSeconds } from '../utils/textUtils';
import { openPdfWithExternalReader } from '../utils/pdfOpener';
import { saveAndExportBlogNote } from '../utils/offlineStorage';

export const BookReaderModal = ({ visible, onClose, lesson }) => {
  const {
    isPlaying,
    togglePlayPause,
    positionSec,
    durationSec,
    skipBy,
  } = useAudioPlayer();

  const {
    language,
    isRTL,
    theme,
    series,
    refreshOfflineStorage,
    downloadedIds,
    downloadProgress,
    startDownload,
    isPdfOfflineSaved,
    savePdfOffline,
    downloadingPdfUrls,
  } = useApp();
  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState('matn'); // 'matn' | 'pdf'
  const [fontSizeOffset, setFontSizeOffset] = useState(0);
  const [isOpeningPdf, setIsOpeningPdf] = useState(false);
  const [isSavingBlog, setIsSavingBlog] = useState(false);

  if (!lesson) return null;

  const matchedSeries = lesson.seriesId ? (series || []).find((s) => s.id === lesson.seriesId) : null;
  const bookTitle = lesson.book_title || matchedSeries?.book_title || lesson.title_am || 'የደርሱ ፅሁፍና መረጃ';
  const bookRef = lesson.book_ref || matchedSeries?.author || `@abdulham • #${lesson.telegram_msg_id || ''}`;
  const pdfUrl = lesson.book_pdf_url || matchedSeries?.book_pdf_url || null;
  const pdfTelegramUrl =
    lesson.book_pdf_telegram_url ||
    matchedSeries?.book_pdf_telegram_url ||
    lesson.telegram_url ||
    `https://t.me/abdulham/${lesson.telegram_msg_id || ''}`;
  const matnText =
    lesson.matn_text ||
    lesson.telegram_text ||
    `${lesson.title_am || ''}\n\n📅 ${lesson.published_at || ''}\n🔗 ${lesson.telegram_url || `https://t.me/abdulham/${lesson.telegram_msg_id || ''}`}`;
  const arabicCharsCount = (matnText.match(/[\u0600-\u06FF]/g) || []).length;
  const ethiopicCharsCount = (matnText.match(/[\u1200-\u137F]/g) || []).length;
  const isPredominantlyArabic = arabicCharsCount > ethiopicCharsCount && arabicCharsCount > 15;

  const openPdfDocument = async () => {
    if (isOpeningPdf) return;
    setIsOpeningPdf(true);
    try {
      await openPdfWithExternalReader(pdfUrl, bookTitle, pdfTelegramUrl);
      refreshOfflineStorage();
    } finally {
      setIsOpeningPdf(false);
    }
  };

  const openPdfInTelegram = async () => {
    try {
      await Linking.openURL(pdfTelegramUrl);
    } catch (e) {
      console.warn('Could not open Telegram link:', e);
    }
  };

  const shareMatnText = async () => {
    try {
      await Share.share({
        title: bookTitle,
        message: `${bookTitle}\n${bookRef}\n\n${matnText}\n\n— تطبيق الدروس الإسلامية`,
      });
    } catch (e) {
      console.warn(e);
    }
  };

  const handleDownloadBlog = async () => {
    if (isSavingBlog) return;
    setIsSavingBlog(true);
    try {
      await saveAndExportBlogNote(bookTitle, matnText, lesson.id);
    } catch (e) {
      console.warn('Could not save blog note:', e);
    } finally {
      setIsSavingBlog(false);
    }
  };

  const isAudioDownloaded = downloadedIds?.has(lesson.id);
  const audioDlPct = downloadProgress?.[lesson.id];
  const isPdfSaved = pdfUrl ? isPdfOfflineSaved(pdfUrl, bookTitle) : false;
  const isSavingPdf = pdfUrl ? Boolean(downloadingPdfUrls?.[pdfUrl]) : false;
  const progressPercent = durationSec > 0 ? (positionSec / durationSec) * 100 : 0;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={[styles.container, isDark && styles.containerDark]}>
        {/* Top Header */}
        <View style={[styles.header, isDark && styles.headerDark, isRTL && styles.rtlRow]}>
          <TouchableOpacity style={styles.iconBtn} onPress={onClose}>
            <Ionicons name="close" size={26} color={isDark ? '#F8FAFC' : '#0F172A'} />
          </TouchableOpacity>

          <View style={[styles.headerTitles, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={[styles.headerBookTitle, isDark && styles.textLight]} numberOfLines={1}>
              {bookTitle}
            </Text>
            <Text style={styles.headerBookRef} numberOfLines={1}>
              {bookRef}
            </Text>
          </View>

          <TouchableOpacity style={styles.iconBtn} onPress={shareMatnText}>
            <Ionicons name="share-outline" size={22} color={isDark ? '#F8FAFC' : '#0F172A'} />
          </TouchableOpacity>
        </View>

        {/* View Switcher: Matn vs PDF */}
        <View style={[styles.segmentWrap, isDark && styles.segmentWrapDark, isRTL && styles.rtlRow]}>
          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'matn' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('matn')}
          >
            <Ionicons
              name="book-outline"
              size={16}
              color={activeTab === 'matn' ? '#0D9488' : '#64748B'}
            />
            <Text
              style={[
                styles.segmentText,
                activeTab === 'matn' && styles.segmentTextActive,
                isDark && activeTab !== 'matn' && styles.textMutedDark,
              ]}
            >
              {language === 'ar' ? 'نص المتن والشرح' : language === 'am' ? 'የኪታቡ ፅሁፍ (መትን)' : 'Book Text (Matn)'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'pdf' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('pdf')}
          >
            <Ionicons
              name="document-text-outline"
              size={16}
              color={activeTab === 'pdf' ? '#0D9488' : '#64748B'}
            />
            <Text
              style={[
                styles.segmentText,
                activeTab === 'pdf' && styles.segmentTextActive,
                isDark && activeTab !== 'pdf' && styles.textMutedDark,
              ]}
            >
              {language === 'ar' ? 'ملف الـ PDF' : language === 'am' ? 'የPDF ፋይል' : 'PDF Document'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Reader Content Body */}
        <View style={styles.bodyContainer}>
          {activeTab === 'matn' ? (
            <ScrollView
              style={styles.textScrollView}
              contentContainerStyle={styles.textContent}
              showsVerticalScrollIndicator={true}
            >
              {/* Font & Download controls bar */}
              <View style={[styles.fontToolbar, isRTL && styles.rtlRow]}>
                <TouchableOpacity
                  style={styles.downloadBlogBtn}
                  onPress={handleDownloadBlog}
                  disabled={isSavingBlog}
                >
                  <Ionicons name="download-outline" size={14} color="#FFFFFF" />
                  <Text style={styles.downloadBlogBtnText}>
                    {isSavingBlog
                      ? '...'
                      : language === 'ar'
                        ? 'تنزيل النص (.txt)'
                        : language === 'am'
                          ? 'ፅሁፉን አውርድ'
                          : 'Download Blog'}
                  </Text>
                </TouchableOpacity>
                <View style={styles.fontBtnsGroup}>
                  <TouchableOpacity
                    style={styles.fontAdjustBtn}
                    onPress={() => setFontSizeOffset((prev) => Math.max(-4, prev - 2))}
                  >
                    <Text style={styles.fontAdjustText}>A-</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.fontAdjustBtn}
                    onPress={() => setFontSizeOffset((prev) => Math.min(8, prev + 2))}
                  >
                    <Text style={styles.fontAdjustText}>A+</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Islamic Matn Passages */}
              <View style={[styles.matnCard, isDark && styles.matnCardDark]}>
                <Text
                  style={[
                    styles.matnBodyText,
                    { fontSize: 17 + fontSizeOffset, textAlign: isPredominantlyArabic ? 'right' : 'left' },
                    isDark && styles.matnBodyDark,
                  ]}
                >
                  {matnText}
                </Text>
              </View>
            </ScrollView>
          ) : (
            <ScrollView
              style={styles.textScrollView}
              contentContainerStyle={styles.pdfInfoContainer}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.pdfHeroIcon}>
                <Ionicons name="document-text" size={64} color="#0D9488" />
              </View>

              <Text style={[styles.pdfTitle, isDark && styles.textLight]}>{bookTitle}</Text>
              <Text style={[styles.pdfRef, isDark && styles.textMutedDark]}>{bookRef}</Text>

              <View style={[styles.pdfMetaBox, isDark && styles.matnCardDark]}>
                <View style={styles.pdfMetaRow}>
                  <Text style={styles.pdfMetaKey}>Format:</Text>
                  <Text style={[styles.pdfMetaVal, isDark && styles.textLight]}>PDF Document</Text>
                </View>
                <View style={styles.pdfMetaRow}>
                  <Text style={styles.pdfMetaKey}>Attached to:</Text>
                  <Text style={[styles.pdfMetaVal, isDark && styles.textLight]}>{lesson.title_ar || lesson.title_en}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.openPdfBtn, isOpeningPdf && { opacity: 0.7 }]}
                onPress={openPdfDocument}
                activeOpacity={0.8}
                disabled={isOpeningPdf}
              >
                <Ionicons name={pdfUrl ? 'document-text-outline' : 'paper-plane-outline'} size={20} color="#FFFFFF" />
                <Text style={styles.openPdfBtnText}>
                  {isOpeningPdf
                    ? language === 'ar'
                      ? 'جاري فتح ملف الـ PDF...'
                      : language === 'am'
                        ? 'PDF በመክፈት ላይ...'
                        : 'Opening PDF Reader...'
                    : pdfUrl
                      ? language === 'ar'
                        ? 'فتح باستخدام أي قارئ PDF'
                        : language === 'am'
                          ? 'በማንኛውም PDF አንባቢ ክፈት'
                          : 'Open in Any PDF Reader'
                      : language === 'ar'
                        ? 'عرض المنشور في تيليجرام (@abdulham)'
                        : language === 'am'
                          ? 'በቴሌግራም ቻናል ክፈት (@abdulham)'
                          : 'View Original Post on @abdulham'}
                </Text>
              </TouchableOpacity>

              {pdfUrl && (
                <TouchableOpacity
                  style={[
                    styles.openPdfBtn,
                    {
                      marginTop: 10,
                      backgroundColor: isPdfSaved ? '#ECFDF5' : '#0F172A',
                      borderWidth: isPdfSaved ? 1 : 0,
                      borderColor: '#10B981',
                    },
                  ]}
                  onPress={() => savePdfOffline({ pdf_url: pdfUrl, title_am: bookTitle })}
                  disabled={isPdfSaved || isSavingPdf}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={isPdfSaved ? 'checkmark-circle' : 'cloud-download-outline'}
                    size={18}
                    color={isPdfSaved ? '#10B981' : '#FFFFFF'}
                  />
                  <Text style={[styles.openPdfBtnText, isPdfSaved && { color: '#10B981' }]}>
                    {isSavingPdf
                      ? '...'
                      : isPdfSaved
                        ? language === 'am' ? 'ያለ ኢንተርኔት ዝግጁ (Saved Offline)' : 'Saved Offline ✓'
                        : language === 'ar'
                          ? 'حفظ PDF للأوفلاين'
                          : language === 'am'
                            ? 'PDF ለOffline አውርድ'
                            : 'Download PDF Offline'}
                  </Text>
                </TouchableOpacity>
              )}

              {pdfUrl && (
                <TouchableOpacity
                  style={[styles.openPdfBtn, { marginTop: 10, backgroundColor: '#1E293B' }]}
                  onPress={openPdfInTelegram}
                  activeOpacity={0.8}
                >
                  <Ionicons name="paper-plane-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.openPdfBtnText}>
                    {language === 'ar' ? 'رابط التليجرام (@abdulham)' : language === 'am' ? 'በቴሌግራም ይመልከቱ (@abdulham)' : 'Open in Telegram (@abdulham)'}
                  </Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          )}
        </View>

        {/* Persistent Synchronous Audio Player Bar at Bottom */}
        <View style={[styles.bottomAudioBar, isDark && styles.bottomAudioBarDark]}>
          <View style={styles.miniProgressTrack}>
            <View style={[styles.miniProgressFill, { width: `${progressPercent}%` }]} />
          </View>

          <View style={[styles.audioBarInner, isRTL && styles.rtlRow]}>
            <TouchableOpacity style={styles.audioBarSkip} onPress={() => skipBy(-15)}>
              <Ionicons name="refresh" size={18} color="#64748B" />
              <Text style={styles.audioBarSkipText}>-15</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.audioBarPlayBtn} onPress={togglePlayPause}>
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={24} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.audioBarSkip} onPress={() => skipBy(15)}>
              <Ionicons name="play-forward" size={18} color="#64748B" />
              <Text style={styles.audioBarSkipText}>+15</Text>
            </TouchableOpacity>

            <View style={[styles.audioBarInfo, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.audioBarTitle, isDark && styles.textLight]} numberOfLines={1}>
                {lesson.title_ar || lesson.title_en || lesson.title_am}
              </Text>
              <Text style={styles.audioBarTime}>
                {formatTimeSeconds(positionSec)} / {formatTimeSeconds(durationSec)}
              </Text>
            </View>

            <TouchableOpacity
              style={{ padding: 6 }}
              onPress={() => startDownload(lesson.id)}
            >
              {audioDlPct !== undefined ? (
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#0D9488' }}>{audioDlPct}%</Text>
              ) : (
                <Ionicons
                  name={isAudioDownloaded ? 'checkmark-circle' : 'arrow-down-circle-outline'}
                  size={24}
                  color={isAudioDownloaded ? '#10B981' : '#0D9488'}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  containerDark: {
    backgroundColor: '#0F172A',
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerDark: {
    borderBottomColor: '#1E293B',
  },
  iconBtn: {
    padding: 6,
  },
  headerTitles: {
    flex: 1,
    paddingHorizontal: 12,
  },
  headerBookTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerBookRef: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '600',
    marginTop: 2,
  },
  textLight: {
    color: '#F8FAFC',
  },
  textMutedDark: {
    color: '#94A3B8',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    marginHorizontal: 16,
    marginVertical: 10,
    borderRadius: 12,
    padding: 4,
  },
  segmentWrapDark: {
    backgroundColor: '#1E293B',
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  segmentTextActive: {
    color: '#0D9488',
  },
  bodyContainer: {
    flex: 1,
  },
  textScrollView: {
    flex: 1,
  },
  textContent: {
    padding: 16,
    paddingBottom: 24,
  },
  fontToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  downloadBlogBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0D9488',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  downloadBlogBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  fontToolbarLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  fontBtnsGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  fontAdjustBtn: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: '#F0FDFA',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  fontAdjustText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0D9488',
  },
  matnCard: {
    backgroundColor: '#FAFAF9',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  matnCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  matnBodyText: {
    color: '#1C1917',
    lineHeight: 34,
    textAlign: 'right',
    fontFamily: 'System',
    fontWeight: '500',
  },
  matnBodyDark: {
    color: '#E2E8F0',
  },
  pdfInfoContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  pdfHeroIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  pdfTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 4,
  },
  pdfRef: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 20,
  },
  pdfMetaBox: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pdfMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  pdfMetaKey: {
    fontSize: 13,
    color: '#64748B',
  },
  pdfMetaVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  openPdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 14,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  openPdfBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  bottomAudioBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  bottomAudioBarDark: {
    backgroundColor: '#1E293B',
    borderTopColor: '#334155',
  },
  miniProgressTrack: {
    width: '100%',
    height: 3,
    backgroundColor: '#E2E8F0',
  },
  miniProgressFill: {
    height: '100%',
    backgroundColor: '#0D9488',
  },
  audioBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  audioBarSkip: {
    alignItems: 'center',
    padding: 4,
  },
  audioBarSkipText: {
    fontSize: 9,
    color: '#64748B',
    fontWeight: '700',
  },
  audioBarPlayBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
  },
  audioBarInfo: {
    flex: 1,
  },
  audioBarTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  audioBarTime: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
});

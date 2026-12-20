import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { PALETTE, getCategoryColor, hexToRgba, getThemeTokens } from '../theme/palette';

export const DownloadsScreen = () => {
  const {
    t,
    language,
    isRTL,
    theme,
    categories,
    lessons,
    fatwas,
    pdfs,
    downloadedIds,
    downloadedSizeMap,
    deleteDownload,
    exportLessonAudio,
    exportingAudioId,
    clearAllDownloads,
    clearAllOfflinePdfs,
    totalStorageMB,
    isWifiOnly,
    setIsWifiOnly,
    setActiveTab,
    isOffline,
    isPdfOfflineSaved,
    removeOfflinePdf,
    openPdfInApp,
  } = useApp();

  const { playLesson, currentLesson, isPlaying } = useAudioPlayer();
  const isDark = theme === 'dark';
  const T = getThemeTokens(isDark);

  const [selectedCatFilter, setSelectedCatFilter] = useState(null);
  const [offlineTab, setOfflineTab] = useState('audio'); // 'audio' | 'pdfs'

  const allDownloadableAudio = [...(lessons || []), ...(fatwas || []).filter((f) => f.answer_audio_url)];
  const downloadedLessons = allDownloadableAudio.filter((l) => {
    const isDl = downloadedIds.has(l.id);
    if (!isDl) return false;
    if (selectedCatFilter) return (l.categoryId || 'cat_fiqh') === selectedCatFilter;
    return true;
  });

  const savedOfflinePdfs = (pdfs || []).filter((pdf) => {
    const saved = isPdfOfflineSaved(pdf.pdf_url, pdf.title_am || pdf.title_en);
    if (!saved) return false;
    if (selectedCatFilter) return pdf.categoryId === selectedCatFilter;
    return true;
  });

  const getTitle = (item) => {
    if (language === 'ar') return item.title_ar || item.question_ar;
    if (language === 'am') return item.title_am || item.question_am;
    return item.title_en || item.question_en;
  };

  const toPlayableAudio = (item) => {
    if (!item || !String(item.id || '').startsWith('fat_')) return item;
    const title = item.question_am || item.title_am || 'Fatwa Audio';
    return {
      ...item,
      categoryId: item.categoryId || 'cat_fiqh',
      title_am: item.question_am || item.title_am || title,
      title_ar: item.question_ar || item.title_ar || title,
      title_en: item.question_en || item.title_en || title,
      speaker: item.scholar || item.speaker || 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
      audio_url: item.answer_audio_url || item.audio_url,
      telegram_msg_id: item.audio_msg_id || item.telegram_msg_id,
      duration_sec: item.duration_sec || 300,
      size_mb: item.size_mb || 2.0,
      matn_text: item.matn_text || item.answer_am || title,
    };
  };

  const getFormattedSize = (item) => {
    const bytes = downloadedSizeMap?.[item.id];
    if (bytes && bytes > 0) {
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }
    return `${item.size_mb || 2} MB`;
  };

  const handleClearAll = () => {
    const isPdfMode = offlineTab === 'pdfs';
    Alert.alert(
      t.deleteAll,
      isPdfMode
        ? language === 'am'
          ? 'ሁሉንም የወረዱ PDF ኪታቦችን ማጥፋት ይፈልጋሉ?'
          : 'Remove all offline saved PDF books?'
        : language === 'am'
          ? 'ሁሉንም የወረዱ የድምፅ ደርሶችን ማጥፋት ይፈልጋሉ?'
          : 'Are you sure you want to remove all offline downloaded audio files?',
      [
        { text: language === 'am' ? 'ተው' : 'Cancel', style: 'cancel' },
        {
          text: t.deleteAll,
          style: 'destructive',
          onPress: isPdfMode ? clearAllOfflinePdfs : clearAllDownloads,
        },
      ]
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: T.bg }]}
      contentContainerStyle={styles.content}
    >
      {/* Storage Hero Card (FR-APP-33) */}
      <View style={[styles.storageCard, isDark && styles.storageCardDark, T.cardShadow]}>
        <View pointerEvents="none" style={styles.storageGlowOrb} />
        <View style={[styles.storageTopRow, isRTL && styles.rtlRow]}>
          <View>
            <Text style={styles.storageLabel}>
              {t.storageUsed}
            </Text>
            <Text style={styles.storageValue}>
              {totalStorageMB} <Text style={{ fontSize: 16, fontWeight: '700', color: '#FDE68A' }}>MB</Text>
            </Text>
          </View>

          {(offlineTab === 'pdfs' ? savedOfflinePdfs.length > 0 : downloadedLessons.length > 0) && (
            <TouchableOpacity style={styles.clearBtn} onPress={handleClearAll}>
              <Ionicons name="trash-outline" size={16} color="#FECACA" />
              <Text style={styles.clearBtnText}>{t.deleteAll}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Visual Storage Bar */}
        <View style={styles.storageBarTrack}>
          <View
            style={[
              styles.storageBarFill,
              { width: `${Math.min(100, Math.max(6, (parseFloat(totalStorageMB) / 200) * 100))}%` },
            ]}
          />
        </View>
        <Text style={styles.storageSubtext}>
          {downloadedLessons.length} {t.lessonCount} • {savedOfflinePdfs.length} PDF{' '}
          {language === 'ar'
            ? 'متاحة بدون إنترنت'
            : language === 'am'
              ? 'ያለ ኢንተርኔት (Offline) ዝግጁ ናቸው'
              : 'ready for offline use'}
          {isOffline ? ' • 📴 Offline' : ''}
        </Text>
      </View>

      {/* Audio vs Saved PDFs Segmented Switch */}
      <View style={[styles.segmentBar, isDark && styles.prefBannerDark, T.cardShadow, isRTL && styles.rtlRow]}>
        <TouchableOpacity
          style={[styles.segmentBtn, offlineTab === 'audio' && { backgroundColor: '#0D9488' }]}
          onPress={() => setOfflineTab('audio')}
        >
          <Ionicons
            name="musical-notes"
            size={15}
            color={offlineTab === 'audio' ? '#FFFFFF' : T.textMuted}
          />
          <Text style={[styles.segmentBtnText, offlineTab === 'audio' && styles.segmentBtnTextActive]}>
            {language === 'ar' ? 'الصوتيات' : language === 'am' ? 'የወረዱ ድምፆች' : 'Audio'} ({downloadedLessons.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, offlineTab === 'pdfs' && { backgroundColor: '#D97706' }]}
          onPress={() => setOfflineTab('pdfs')}
        >
          <Ionicons
            name="document-text"
            size={15}
            color={offlineTab === 'pdfs' ? '#FFFFFF' : T.textMuted}
          />
          <Text style={[styles.segmentBtnText, offlineTab === 'pdfs' && styles.segmentBtnTextActive]}>
            {language === 'ar' ? 'كتب PDF' : language === 'am' ? 'የወረዱ ኪታቦች (PDF)' : 'PDF Books'} ({savedOfflinePdfs.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Wi-Fi Only Preference Banner (FR-APP-32) */}
      <View style={[styles.prefBanner, isDark && styles.prefBannerDark, T.cardShadow, isRTL && styles.rtlRow]}>
        <View style={[styles.wifiIconBox, { backgroundColor: isDark ? '#0C4A6E' : '#E0F2FE' }]}>
          <Ionicons name="wifi" size={19} color="#0284C7" />
        </View>
        <View style={[styles.prefInfo, isRTL && { alignItems: 'flex-end' }]}>
          <Text style={[styles.prefTitle, isDark && styles.textLight]}>{t.wifiOnly}</Text>
          <Text style={[styles.prefDesc, isDark && styles.textMutedDark]}>
            {isWifiOnly ? 'Enabled: saves mobile data' : 'Disabled: allows cellular download'}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.togglePill, isWifiOnly && styles.togglePillActive]}
          onPress={() => setIsWifiOnly(!isWifiOnly)}
        >
          <Text style={[styles.toggleText, isWifiOnly && styles.toggleTextActive]}>
            {isWifiOnly ? 'ON' : 'OFF'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Category Filter Chips (FR-APP-19) */}
      <View style={styles.filterSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.filterScroll, isRTL && { flexDirection: 'row-reverse' }]}
        >
          <TouchableOpacity
            style={[
              styles.filterChip,
              isDark && styles.filterChipDark,
              selectedCatFilter === null && styles.filterChipActive,
            ]}
            onPress={() => setSelectedCatFilter(null)}
          >
            <Text
              style={[
                styles.filterChipText,
                isDark && styles.textLight,
                selectedCatFilter === null && styles.filterChipTextActive,
              ]}
            >
              {t.all}
            </Text>
          </TouchableOpacity>

          {categories.map((cat) => {
            const isSel = selectedCatFilter === cat.id;
            const catCol = cat.color || getCategoryColor(cat.id);
            const catName =
              language === 'ar' ? cat.name_ar : language === 'am' ? cat.name_am : cat.name_en;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.filterChip,
                  isDark && styles.filterChipDark,
                  isSel && { backgroundColor: catCol, borderColor: catCol },
                ]}
                onPress={() => setSelectedCatFilter(isSel ? null : cat.id)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isDark && styles.textLight,
                    isSel && styles.filterChipTextActive,
                  ]}
                >
                  {catName}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Downloaded List or Offline PDFs */}
      {offlineTab === 'pdfs' ? (
        <View>
          <Text style={[styles.sectionHeading, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
            {language === 'ar' ? 'الكتب المحفوظة للقراءة بدون إنترنت' : language === 'am' ? 'ያለ ኢንተርኔት የሚነበቡ ኪታቦች (PDF)' : 'Offline PDF Books'} ({savedOfflinePdfs.length})
          </Text>
          {savedOfflinePdfs.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="document-text-outline" size={60} color="#94A3B8" />
              <Text style={[styles.emptyTitle, isDark && styles.textLight]}>
                {language === 'ar' ? 'لا توجد ملفات PDF محفوظة بعد' : language === 'am' ? 'ምንም የወረደ PDF ኪታብ የለም' : 'No Offline PDFs Yet'}
              </Text>
              <Text style={[styles.emptySubtitle, isDark && styles.textMutedDark]}>
                {language === 'ar'
                  ? 'افتح أو احفظ أي كتاب PDF من المكتبة ليتم حفظه تلقائياً هنا للقراءة بدون إنترنت.'
                  : language === 'am'
                    ? 'ከቤተ-መጽሐፍት ውስጥ ማንኛውንም PDF ኪታብ ሲከፍቱ ወይም ሲያወርዱ እዚህ ያለ ኢንተርኔት ይቀመጣል።'
                    : 'Open or save any Kitab PDF in the Library to read it anytime offline.'}
              </Text>
              <TouchableOpacity style={styles.browseBtn} onPress={() => setActiveTab('library')}>
                <Text style={styles.browseBtnText}>{t.library}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            savedOfflinePdfs.map((pdf) => (
              <View key={pdf.id} style={[styles.itemCard, isDark && styles.itemCardDark, isRTL && styles.rtlRow]}>
                <TouchableOpacity
                  style={[styles.itemPlayBtn, { backgroundColor: '#DC2626' }]}
                  onPress={() => {
                    openPdfInApp(pdf.pdf_url, getTitle(pdf), pdf.telegram_url);
                  }}
                >
                  <Ionicons name="document-text" size={20} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={[styles.itemDetails, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.itemTitle, isDark && styles.textLight]} numberOfLines={1}>
                    {getTitle(pdf)}
                  </Text>
                  <Text style={[styles.itemMeta, isDark && styles.textMutedDark]}>
                    📄 {pdf.size_mb} MB • Offline Ready
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => removeOfflinePdf(pdf.pdf_url, getTitle(pdf))}
                >
                  <Ionicons name="trash-outline" size={20} color="#94A3B8" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      ) : (
        <>
          <Text style={[styles.sectionHeading, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
            {t.downloads} ({downloadedLessons.length})
          </Text>

          {downloadedLessons.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="cloud-download-outline" size={64} color="#94A3B8" />
              <Text style={[styles.emptyTitle, isDark && styles.textLight]}>{t.noDownloads}</Text>
              <Text style={[styles.emptySubtitle, isDark && styles.textMutedDark]}>
                {language === 'ar'
                  ? 'حمّل الدروس من المكتبة للاستماع في أي وقت بدون إنترنت.'
                  : language === 'am'
                    ? 'ያለ ኢንተርኔት ለማዳመጥ ከቤተ-መጽሐፍት ወይም ከዋናው ገጽ ደርሶችን ያውርዱ።'
                    : 'Download lessons from the library to listen anywhere without internet.'}
              </Text>
              <TouchableOpacity style={styles.browseBtn} onPress={() => setActiveTab('library')}>
                <Text style={styles.browseBtnText}>{t.library}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            downloadedLessons.map((item) => {
              const isCurrent = currentLesson?.id === item.id;
              const itemCol = getCategoryColor(item.categoryId, PALETTE.teal);
              return (
                <View
                  key={item.id}
                  style={[
                    styles.itemCard,
                    { borderLeftWidth: isRTL ? 1 : 4, borderRightWidth: isRTL ? 4 : 1 },
                    { borderLeftColor: isRTL ? T.border : itemCol, borderRightColor: isRTL ? itemCol : T.border },
                    isDark && styles.itemCardDark,
                    isCurrent && (isDark ? styles.itemCardCurrentDark : styles.itemCardCurrent),
                    T.cardShadow,
                    isRTL && styles.rtlRow,
                  ]}
                >
                  <TouchableOpacity
                    style={[styles.itemPlayBtn, { backgroundColor: itemCol }]}
                    onPress={() => playLesson(toPlayableAudio(item))}
                  >
                    <Ionicons
                      name={isCurrent && isPlaying ? 'pause' : 'play'}
                      size={20}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>

                  <View style={[styles.itemDetails, isRTL && { alignItems: 'flex-end' }]}>
                    <Text
                      style={[
                        styles.itemTitle,
                        isDark && styles.textLight,
                        isCurrent && { color: itemCol },
                      ]}
                      numberOfLines={1}
                    >
                      {getTitle(item)}
                    </Text>
                    <Text style={[styles.itemMeta, isDark && styles.textMutedDark]}>
                      {item.speaker || item.scholar} • {getFormattedSize(item)} • Offline ✓
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.actionIconPill, { backgroundColor: hexToRgba(itemCol, 0.12) }]}
                    onPress={() => exportLessonAudio(toPlayableAudio(item))}
                    disabled={exportingAudioId === item.id}
                    accessibilityLabel="Export audio to device"
                  >
                    <Ionicons
                      name={exportingAudioId === item.id ? 'hourglass-outline' : 'share-outline'}
                      size={18}
                      color={itemCol}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => deleteDownload(item.id)}
                  >
                    <Ionicons name="trash-outline" size={19} color="#94A3B8" />
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </>
      )}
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
  storageCard: {
    backgroundColor: '#064E3B',
    borderRadius: 22,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#14B8A6',
    overflow: 'hidden',
    position: 'relative',
  },
  storageCardDark: {
    backgroundColor: '#042B24',
    borderColor: '#2DD4BF',
  },
  storageGlowOrb: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(20, 184, 166, 0.22)',
  },
  storageTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  storageLabel: {
    fontSize: 12,
    color: '#A7F3D0',
    fontWeight: '700',
    marginBottom: 4,
  },
  storageValue: {
    fontSize: 30,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(220, 38, 38, 0.28)',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(254, 202, 202, 0.45)',
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  storageBarTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    overflow: 'hidden',
    marginBottom: 8,
  },
  storageBarFill: {
    height: '100%',
    backgroundColor: '#FDE68A',
    borderRadius: 4,
  },
  storageSubtext: {
    fontSize: 11.5,
    color: '#CCFBF1',
    fontWeight: '600',
  },
  prefBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 13,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#DCE7E4',
    gap: 12,
  },
  prefBannerDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  wifiIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefInfo: {
    flex: 1,
  },
  prefTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  prefDesc: {
    fontSize: 11,
    color: '#64748B',
  },
  togglePill: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  togglePillActive: {
    backgroundColor: '#0D9488',
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  textLight: {
    color: '#F8FAFC',
  },
  textMutedDark: {
    color: '#94A3B8',
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#DCE7E4',
    gap: 11,
  },
  itemCardDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  itemCardCurrent: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
  },
  itemCardCurrentDark: {
    borderColor: '#14B8A6',
    backgroundColor: '#0C2927',
  },
  actionIconPill: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemPlayBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemDetails: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  itemMeta: {
    fontSize: 11,
    color: '#64748B',
  },
  deleteBtn: {
    padding: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 16,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  browseBtn: {
    backgroundColor: '#0D9488',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  browseBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  filterSection: {
    marginBottom: 16,
  },
  filterScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  filterChipActive: {
    backgroundColor: '#0D9488',
    borderColor: '#0D9488',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  segmentBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  segmentBtnActive: {
    backgroundColor: '#0D9488',
  },
  segmentBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  segmentBtnTextActive: {
    color: '#FFFFFF',
  },
});

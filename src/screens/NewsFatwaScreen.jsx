import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Share,
  Modal,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { normalizeSearchText } from '../utils/textUtils';
import { PALETTE, hexToRgba, getThemeTokens } from '../theme/palette';

export const NewsFatwaScreen = () => {
  const {
    t,
    language,
    isRTL,
    theme,
    fatwas,
    schedule,
    downloadedIds,
    downloadProgress,
    startDownload,
    syncWithTelegram,
  } = useApp();

  const { playLesson, currentLesson, isPlaying, togglePlayPause } = useAudioPlayer();
  const isDark = theme === 'dark';
  const T = getThemeTokens(isDark);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFatwaFilter, setSelectedFatwaFilter] = useState('all');
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [expandedFatwaId, setExpandedFatwaId] = useState(fatwas?.[0]?.id || null);

  const getTitle = (item) => {
    if (language === 'ar') return item.question_ar || item.title_ar;
    if (language === 'am') return item.question_am || item.title_am;
    return item.question_en || item.title_en;
  };

  const getBody = (item) => {
    if (language === 'ar') return item.answer_ar || item.body_ar;
    if (language === 'am') return item.answer_am || item.body_am;
    return item.answer_en || item.body_en;
  };

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await syncWithTelegram(true);
    setRefreshing(false);
  };

  const shareItem = async (title, content) => {
    try {
      const attribution =
        language === 'ar'
          ? 'المصدر: تطبيق الدروس الإسلامية (مكتب الشيخ)'
          : language === 'am'
            ? 'ምንጭ፡ የኢስላማዊ ትምህርቶች መተግበሪያ (የሸይኹ ቢሮ)'
            : 'Source: Islamic Lessons App (Office of the Sheikh)';

      await Share.share({
        title,
        message: `${title}\n\n${content}\n\n— ${attribution}`,
      });
    } catch (e) {
      console.warn(e);
    }
  };

  const fatwaFilters = [
    { key: 'all', color: '#0D9488', label: language === 'ar' ? 'الكل' : language === 'am' ? 'ሁሉም' : 'All' },
    { key: 'audio', color: '#2563EB', label: language === 'ar' ? 'صوتي' : language === 'am' ? '🎧 በድምፅ' : '🎧 Audio' },
    { key: 'aqeedah', color: '#059669', label: language === 'ar' ? 'العقيدة والمنهج' : language === 'am' ? 'ዐቂዳና መንሐጅ' : 'Aqeedah' },
    { key: 'fiqh', color: '#4F46E5', label: language === 'ar' ? 'الفقه والعبادات' : language === 'am' ? 'ፊቅህና ኢባዳ' : 'Fiqh' },
    { key: 'family', color: '#E11D48', label: language === 'ar' ? 'الأسرة والمرأة' : language === 'am' ? 'ቤተሰብና ሴቶች' : 'Family' },
  ];

  const normalizedQ = normalizeSearchText(searchQuery);
  const filteredFatwas = (fatwas || []).filter((f) => {
    if (selectedFatwaFilter === 'audio' && !f.answer_audio_url) return false;
    if (selectedFatwaFilter === 'aqeedah' && !String(f.categoryName || '').includes('ዐቂዳና መንሐጅ')) return false;
    if (selectedFatwaFilter === 'fiqh' && !String(f.categoryName || '').includes('ፊቅህና ኢባዳ')) return false;
    if (selectedFatwaFilter === 'family' && !String(f.categoryName || '').includes('ቤተሰብ')) return false;

    if (!normalizedQ) return true;
    return (
      normalizeSearchText(f.question_am).includes(normalizedQ) ||
      normalizeSearchText(f.question_ar).includes(normalizedQ) ||
      normalizeSearchText(f.question_en).includes(normalizedQ) ||
      normalizeSearchText(f.answer_am).includes(normalizedQ) ||
      normalizeSearchText(f.answer_ar).includes(normalizedQ)
    );
  });

  return (
    <View style={[styles.container, { backgroundColor: T.bg }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={PALETTE.teal}
            colors={[PALETTE.teal, PALETTE.sapphire]}
          />
        }
      >
        {/* Fatwa Header & Weekly Schedule Quick Access */}
        <View style={[styles.fatwaTopRow, isRTL && styles.rtlRow]}>
          <Text style={[styles.fatwaHeading, isDark && styles.textLight]}>
            {t.fatwaList} ({filteredFatwas.length})
          </Text>
          <TouchableOpacity
            style={[styles.scheduleChipBtn, isDark && styles.scheduleBtnDark, isRTL && styles.rtlRow]}
            onPress={() => setShowScheduleModal(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar" size={15} color="#FFFFFF" />
            <Text style={styles.scheduleChipText}>{t.weeklySchedule}</Text>
          </TouchableOpacity>
        </View>

        <View>
          {/* Search Input */}
          <View style={[styles.searchBar, isDark && styles.searchBarDark, T.cardShadow, isRTL && styles.rtlRow]}>
            <View style={[styles.searchIconPill, { backgroundColor: isDark ? '#1E3A8A' : '#DBEAFE' }]}>
              <Ionicons name="search" size={16} color="#2563EB" />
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
                <Ionicons name="close-circle" size={18} color={T.textMuted} />
              </TouchableOpacity>
            )}
          </View>

            {/* Category Filter Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.fatwaChipRow, isRTL && { flexDirection: 'row-reverse' }]}
            >
              {fatwaFilters.map((flt) => {
                const isActive = selectedFatwaFilter === flt.key;
                return (
                  <TouchableOpacity
                    key={flt.key}
                    style={[
                      styles.fatwaFilterChip,
                      isDark && styles.searchBarDark,
                      isActive && { backgroundColor: flt.color, borderColor: flt.color },
                    ]}
                    onPress={() => setSelectedFatwaFilter(flt.key)}
                  >
                    <Text
                      style={[
                        styles.fatwaFilterText,
                        isDark && styles.textMutedDark,
                        isActive && styles.fatwaFilterTextActive,
                      ]}
                    >
                      {flt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {filteredFatwas.map((fatwa) => {
              const isExpanded = expandedFatwaId === fatwa.id;
              const title = getTitle(fatwa);
              const answer = getBody(fatwa);
              const isThisPlaying = currentLesson?.id === fatwa.id;
              const durMins = fatwa.duration_sec ? Math.max(1, Math.round(fatwa.duration_sec / 60)) : null;
              const cardAccent = fatwa.answer_audio_url ? '#2563EB' : '#0D9488';

              const handlePlayFatwaAudio = () => {
                if (!fatwa.answer_audio_url) return;
                if (isThisPlaying) {
                  togglePlayPause();
                  return;
                }
                playLesson({
                  id: fatwa.id,
                  categoryId: 'cat_fiqh',
                  title_am: title,
                  title_ar: title,
                  title_en: title,
                  speaker: fatwa.scholar || 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
                  audio_url: fatwa.answer_audio_url,
                  telegram_msg_id: fatwa.audio_msg_id || fatwa.telegram_msg_id,
                  duration_sec: fatwa.duration_sec || 300,
                  size_mb: fatwa.size_mb || 2.0,
                  matn_text: fatwa.matn_text || answer,
                  published_at: fatwa.published_at,
                });
              };

              return (
                <View
                  key={fatwa.id}
                  style={[
                    styles.fatwaCard,
                    { borderLeftWidth: isRTL ? 1 : 4, borderRightWidth: isRTL ? 4 : 1 },
                    { borderLeftColor: isRTL ? T.border : cardAccent, borderRightColor: isRTL ? cardAccent : T.border },
                    isDark && styles.fatwaCardDark,
                    isThisPlaying && { borderColor: cardAccent, borderWidth: 1.5 },
                    T.cardShadow,
                  ]}
                >
                  <TouchableOpacity
                    style={[styles.fatwaHeader, isRTL && styles.rtlRow]}
                    onPress={() => setExpandedFatwaId(isExpanded ? null : fatwa.id)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.fatwaIconWrap, { backgroundColor: hexToRgba(cardAccent, isDark ? 0.22 : 0.12) }]}>
                      <Ionicons
                        name={fatwa.answer_audio_url ? 'volume-high' : 'help-circle'}
                        size={20}
                        color={cardAccent}
                      />
                    </View>
                    <View style={[styles.fatwaTitleWrap, isRTL && { alignItems: 'flex-end' }]}>
                      <Text style={[styles.fatwaQuestion, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                        {title}
                      </Text>
                      <Text style={[styles.fatwaCategoryTag, { color: isDark ? '#93C5FD' : cardAccent }]}>
                        {fatwa.categoryName || fatwa.category}
                        {fatwa.answer_audio_url
                          ? ` • 🎧 ${durMins || 5} ${language === 'ar' ? 'د' : language === 'am' ? 'ደቂቃ' : 'min'}`
                          : ''}
                      </Text>
                    </View>
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color={T.textMuted}
                    />
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={styles.fatwaBodyContainer}>
                      <View style={styles.divider} />
                      <Text style={[styles.answerLabel, isRTL && { textAlign: 'right' }]}>
                        {t.answer}:
                      </Text>
                      <Text style={[styles.answerText, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                        {answer}
                      </Text>

                      <View style={[styles.fatwaActions, isRTL && styles.rtlRow]}>
                        {fatwa.answer_audio_url && (
                          <TouchableOpacity
                            style={[
                              styles.audioAnswerBtn,
                              isThisPlaying && isPlaying && { backgroundColor: '#0F766E' },
                            ]}
                            onPress={handlePlayFatwaAudio}
                          >
                            <Ionicons
                              name={isThisPlaying && isPlaying ? 'pause' : 'volume-high'}
                              size={16}
                              color="#FFFFFF"
                            />
                            <Text style={styles.audioAnswerText}>
                              {isThisPlaying && isPlaying
                                ? language === 'ar'
                                  ? 'إيقاف مؤقت'
                                  : language === 'am'
                                    ? 'ለጊዜው አቁም'
                                    : 'Pause Audio'
                                : t.listenAnswer}
                            </Text>
                          </TouchableOpacity>
                        )}

                        {fatwa.answer_audio_url && (
                          <TouchableOpacity
                            style={[
                              styles.shareMiniBtn,
                              downloadedIds?.has(fatwa.id) && { backgroundColor: '#ECFDF5', borderRadius: 8 },
                            ]}
                            onPress={() => startDownload(fatwa.id)}
                          >
                            <Ionicons
                              name={
                                downloadedIds?.has(fatwa.id)
                                  ? 'checkmark-circle'
                                  : 'cloud-download-outline'
                              }
                              size={16}
                              color={downloadedIds?.has(fatwa.id) ? '#10B981' : '#0D9488'}
                            />
                            <Text
                              style={[
                                styles.shareMiniText,
                                downloadedIds?.has(fatwa.id) && { color: '#10B981' },
                              ]}
                            >
                              {downloadProgress?.[fatwa.id]
                                ? `${downloadProgress[fatwa.id]}%`
                                : downloadedIds?.has(fatwa.id)
                                  ? 'Offline'
                                  : t.download}
                            </Text>
                          </TouchableOpacity>
                        )}

                        <TouchableOpacity
                          style={styles.shareMiniBtn}
                          onPress={() => shareItem(title, answer)}
                        >
                          <Ionicons name="copy-outline" size={16} color="#0D9488" />
                          <Text style={styles.shareMiniText}>{t.copyShare}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
        </View>
      </ScrollView>

      {/* Weekly Schedule Modal (FR-APP-52) */}
      <Modal
        visible={showScheduleModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowScheduleModal(false)}
      >
        <View style={[styles.modalContent, isDark && styles.containerDark]}>
          <View style={[styles.modalHeader, isRTL && styles.rtlRow]}>
            <Text style={[styles.modalTitle, isDark && styles.textLight]}>{t.weeklySchedule}</Text>
            <TouchableOpacity onPress={() => setShowScheduleModal(false)}>
              <Ionicons name="close" size={24} color={isDark ? '#F8FAFC' : '#0F172A'} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16 }}>
            {(schedule || []).map((item, idx) => (
              <View
                key={item.id || idx}
                style={[styles.scheduleItemCard, isDark && styles.cardSurfaceDark]}
              >
                <View style={[styles.scheduleTop, isRTL && styles.rtlRow]}>
                  <Text style={styles.scheduleDay}>
                    {language === 'ar'
                      ? item.day_ar || item.day
                      : language === 'am'
                        ? item.day_am || item.day
                        : item.day_en || item.day}
                  </Text>
                  <Text style={styles.scheduleTime}>{item.time}</Text>
                </View>
                <Text style={[styles.scheduleSubject, isDark && styles.textLight]}>
                  {language === 'ar'
                    ? item.topic_ar || item.subject
                    : language === 'am'
                      ? item.topic_am || item.subject
                      : item.topic_en || item.subject}
                </Text>
                <Text style={[styles.schedulePlace, isDark && styles.textMutedDark]}>
                  📍 {item.place || 'መርከዝ ለተሞ / @abdulham'}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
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
  fatwaTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  fatwaHeading: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
    flex: 1,
  },
  scheduleChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0D9488',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 13,
  },
  scheduleChipText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  fatwaChipRow: {
    gap: 8,
    marginBottom: 14,
    paddingVertical: 2,
  },
  fatwaFilterChip: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DCE7E4',
  },
  fatwaFilterChipActive: {
    backgroundColor: '#0D9488',
    borderColor: '#0D9488',
  },
  fatwaFilterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  fatwaFilterTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  scheduleBtnDark: {
    backgroundColor: '#0F766E',
  },
  cardSurfaceDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 10,
    height: 46,
    borderWidth: 1,
    borderColor: '#DCE7E4',
    marginBottom: 14,
    gap: 10,
  },
  searchIconPill: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBarDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: '#0F172A',
  },
  fatwaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DCE7E4',
  },
  fatwaCardDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  fatwaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fatwaIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fatwaTitleWrap: {
    flex: 1,
  },
  fatwaQuestion: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  fatwaCategoryTag: {
    fontSize: 11,
    color: '#0D9488',
    fontWeight: '600',
  },
  fatwaBodyContainer: {
    marginTop: 10,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: 10,
  },
  answerLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0D9488',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  answerText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 19,
    marginBottom: 12,
  },
  fatwaActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  audioAnswerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0D9488',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  audioAnswerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  shareMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 6,
  },
  shareMiniText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0D9488',
  },
  modalContent: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  scheduleItemCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  scheduleTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  scheduleDay: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0D9488',
  },
  scheduleTime: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  scheduleSubject: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  schedulePlace: {
    fontSize: 12,
    color: '#64748B',
  },
  textLight: {
    color: '#F8FAFC',
  },
  textMutedDark: {
    color: '#94A3B8',
  },
});

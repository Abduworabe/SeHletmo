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
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { normalizeSearchText } from '../utils/textUtils';

export const NewsFatwaScreen = () => {
  const {
    t,
    language,
    isRTL,
    theme,
    news,
    fatwas,
    schedule,
    downloadedIds,
    downloadProgress,
    startDownload,
    syncWithTelegram,
  } = useApp();

  const { playLesson, currentLesson, isPlaying, togglePlayPause } = useAudioPlayer();
  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState('news'); // 'news' | 'fatwa'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFatwaFilter, setSelectedFatwaFilter] = useState('all');
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedNewsDetail, setSelectedNewsDetail] = useState(null);
  const [expandedFatwaId, setExpandedFatwaId] = useState(fatwas?.[0]?.id || null);

  const getTitle = (item) => {
    if (language === 'ar') return item.title_ar || item.question_ar;
    if (language === 'am') return item.title_am || item.question_am;
    return item.title_en || item.question_en;
  };

  const getBody = (item) => {
    if (language === 'ar') return item.body_ar || item.answer_ar;
    if (language === 'am') return item.body_am || item.answer_am;
    return item.body_en || item.answer_en;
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
    { key: 'all', label: language === 'ar' ? 'الكل' : language === 'am' ? 'ሁሉም' : 'All' },
    { key: 'audio', label: language === 'ar' ? 'صوتي' : language === 'am' ? '🎧 በድምፅ' : '🎧 Audio' },
    { key: 'aqeedah', label: language === 'ar' ? 'العقيدة والمنهج' : language === 'am' ? 'ዐቂዳና መንሐጅ' : 'Aqeedah' },
    { key: 'fiqh', label: language === 'ar' ? 'الفقه والعبادات' : language === 'am' ? 'ፊቅህና ኢባዳ' : 'Fiqh' },
    { key: 'family', label: language === 'ar' ? 'الأسرة والمرأة' : language === 'am' ? 'ቤተሰብና ሴቶች' : 'Family' },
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
    <View style={[styles.container, isDark && styles.containerDark]}>
      {/* Top Segmented Tabs */}
      <View style={[styles.segmentContainer, isDark && styles.segmentDark, isRTL && styles.rtlRow]}>
        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'news' && (isDark ? styles.segmentBtnActiveDark : styles.segmentBtnActive)]}
          onPress={() => setActiveTab('news')}
        >
          <Text
            style={[
              styles.segmentText,
              activeTab === 'news' && styles.segmentTextActive,
              isDark && activeTab !== 'news' && styles.textMutedDark,
            ]}
          >
            {t.newsList}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'fatwa' && (isDark ? styles.segmentBtnActiveDark : styles.segmentBtnActive)]}
          onPress={() => setActiveTab('fatwa')}
        >
          <Text
            style={[
              styles.segmentText,
              activeTab === 'fatwa' && styles.segmentTextActive,
              isDark && activeTab !== 'fatwa' && styles.textMutedDark,
            ]}
          >
            {t.fatwaList}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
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
        {/* News Tab Content */}
        {activeTab === 'news' && (
          <View>
            {/* Weekly Schedule Button (FR-APP-52) */}
            <TouchableOpacity
              style={[styles.scheduleBtn, isDark && styles.scheduleBtnDark, isRTL && styles.rtlRow]}
              onPress={() => setShowScheduleModal(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="calendar-outline" size={22} color="#0D9488" />
              <View style={[styles.scheduleBtnInfo, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.scheduleBtnTitle, isDark && styles.textLight]}>
                  {t.weeklySchedule}
                </Text>
                <Text style={[styles.scheduleBtnSub, isDark && styles.textMutedDark]}>
                  View prayer times, lecture venues and class days
                </Text>
              </View>
              <Ionicons
                name={isRTL ? 'chevron-back' : 'chevron-forward'}
                size={20}
                color="#0D9488"
              />
            </TouchableOpacity>

            {(news || []).map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.newsCard,
                  isDark && styles.newsCardDark,
                  item.pinned && styles.newsCardPinned,
                ]}
                onPress={() => setSelectedNewsDetail(item)}
                activeOpacity={0.8}
              >
                <View style={[styles.newsHeader, isRTL && styles.rtlRow]}>
                  {item.pinned && (
                    <View style={styles.pinnedTag}>
                      <Ionicons name="pin" size={12} color="#D97706" />
                      <Text style={styles.pinnedTagText}>PINNED</Text>
                    </View>
                  )}
                  <Text style={styles.newsDate}>{item.date}</Text>
                </View>

                <Text style={[styles.newsTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                  {getTitle(item)}
                </Text>
                <Text style={[styles.newsBody, isDark && styles.newsBodyDark, isRTL && { textAlign: 'right' }]}>
                  {getBody(item)}
                </Text>

                <View style={[styles.newsFooter, isRTL && styles.rtlRow]}>
                  <TouchableOpacity
                    style={[styles.shareBtn, isRTL && styles.rtlRow]}
                    onPress={(e) => {
                      e.stopPropagation();
                      shareItem(getTitle(item), getBody(item));
                    }}
                  >
                    <Ionicons name="share-outline" size={16} color="#0D9488" />
                    <Text style={styles.shareBtnText}>{t.copyShare}</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Fatwa Tab Content */}
        {activeTab === 'fatwa' && (
          <View>
            {/* Search Input */}
            <View style={[styles.searchBar, isDark && styles.searchBarDark, isRTL && styles.rtlRow]}>
              <Ionicons name="search" size={18} color="#94A3B8" />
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
                      isActive && styles.fatwaFilterChipActive,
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
                    isDark && styles.fatwaCardDark,
                    isThisPlaying && { borderColor: '#0D9488', borderWidth: 1.5 },
                  ]}
                >
                  <TouchableOpacity
                    style={[styles.fatwaHeader, isRTL && styles.rtlRow]}
                    onPress={() => setExpandedFatwaId(isExpanded ? null : fatwa.id)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.fatwaIconWrap}>
                      <Ionicons
                        name={fatwa.answer_audio_url ? 'volume-high-outline' : 'help-circle-outline'}
                        size={20}
                        color="#0D9488"
                      />
                    </View>
                    <View style={[styles.fatwaTitleWrap, isRTL && { alignItems: 'flex-end' }]}>
                      <Text style={[styles.fatwaQuestion, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                        {title}
                      </Text>
                      <Text style={styles.fatwaCategoryTag}>
                        {fatwa.categoryName || fatwa.category}
                        {fatwa.answer_audio_url
                          ? ` • 🎧 ${durMins || 5} ${language === 'ar' ? 'د' : language === 'am' ? 'ደቂቃ' : 'min'}`
                          : ''}
                      </Text>
                    </View>
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color="#64748B"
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
        )}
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
                style={[styles.scheduleItemCard, isDark && styles.newsCardDark]}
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

      {/* Full News Reader Modal (FR-APP-50) */}
      <Modal
        visible={!!selectedNewsDetail}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedNewsDetail(null)}
      >
        {selectedNewsDetail && (
          <View style={[styles.modalContent, isDark && styles.containerDark]}>
            <View style={[styles.modalHeader, isRTL && styles.rtlRow]}>
              <View style={[styles.newsHeader, isRTL && styles.rtlRow]}>
                {selectedNewsDetail.pinned && (
                  <View style={styles.pinnedTag}>
                    <Ionicons name="pin" size={12} color="#D97706" />
                    <Text style={styles.pinnedTagText}>PINNED</Text>
                  </View>
                )}
                <Text style={styles.newsDate}>{selectedNewsDetail.date}</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedNewsDetail(null)}>
                <Ionicons name="close" size={24} color={isDark ? '#F8FAFC' : '#0F172A'} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20 }}>
              <View style={[styles.detailBannerBox, isDark && styles.newsCardDark]}>
                <Ionicons name="newspaper-outline" size={48} color="#0D9488" />
              </View>

              <Text
                style={[
                  styles.newsDetailHeading,
                  isDark && styles.textLight,
                  isRTL && { textAlign: 'right' },
                ]}
              >
                {getTitle(selectedNewsDetail)}
              </Text>

              <Text
                style={[
                  styles.newsDetailBody,
                  isDark && styles.newsBodyDark,
                  isRTL && { textAlign: 'right' },
                ]}
              >
                {getBody(selectedNewsDetail)}
              </Text>

              <View style={{ marginTop: 24, flexDirection: 'row', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                <TouchableOpacity
                  style={styles.detailShareBtn}
                  onPress={() =>
                    shareItem(getTitle(selectedNewsDetail), getBody(selectedNewsDetail))
                  }
                >
                  <Ionicons name="share-social-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.detailShareBtnText}>{t.copyShare}</Text>
                </TouchableOpacity>

                {selectedNewsDetail.telegram_msg_id && (
                  <TouchableOpacity
                    style={[styles.detailShareBtn, { backgroundColor: '#0284C7' }]}
                    onPress={() =>
                      Linking.openURL(`https://t.me/abdulham/${selectedNewsDetail.telegram_msg_id}`).catch(() => { })
                    }
                  >
                    <Ionicons name="paper-plane-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.detailShareBtnText}>@abdulham</Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>
          </View>
        )}
      </Modal>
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
    elevation: 2,
  },
  segmentBtnActiveDark: {
    backgroundColor: '#0F2926',
    borderWidth: 1,
    borderColor: '#0D9488',
  },
  fatwaChipRow: {
    gap: 8,
    marginBottom: 14,
    paddingVertical: 2,
  },
  fatwaFilterChip: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  fatwaFilterChipActive: {
    backgroundColor: '#0D9488',
    borderColor: '#0D9488',
  },
  fatwaFilterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  fatwaFilterTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  segmentTextActive: {
    color: '#0D9488',
  },
  scheduleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    gap: 12,
  },
  scheduleBtnDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  scheduleBtnInfo: {
    flex: 1,
  },
  scheduleBtnTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  scheduleBtnSub: {
    fontSize: 11,
    color: '#64748B',
  },
  newsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  newsCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  newsCardPinned: {
    borderLeftWidth: 4,
    borderLeftColor: '#D97706',
  },
  newsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  pinnedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFBEB',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  pinnedTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#D97706',
  },
  newsDate: {
    fontSize: 11,
    color: '#94A3B8',
  },
  newsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  newsBody: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 12,
  },
  newsBodyDark: {
    color: '#CBD5E1',
  },
  newsFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  shareBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0D9488',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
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
    fontSize: 13,
  },
  fatwaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  fatwaCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  fatwaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fatwaIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
  detailBannerBox: {
    height: 120,
    backgroundColor: '#F0FDFA',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  newsDetailHeading: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
    lineHeight: 26,
  },
  newsDetailBody: {
    fontSize: 15,
    color: '#334155',
    lineHeight: 24,
  },
  detailShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 14,
  },
  detailShareBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { useApp } from '../context/AppContext';
import { SURAHS_META } from '../data/surahsMeta';

const QARIS = [
  { id: 'ar.alafasy', label: 'Alafasy' },
  { id: 'ar.husary', label: 'Al-Husary' },
  { id: 'ar.abdulbasitmurattal', label: 'Abdul Basit' },
  { id: 'ar.minshawi', label: 'Minshawi' },
];

const MUSHAF_THEMES = {
  paper: { bg: '#FFFBEB', card: '#FEF3C7', text: '#1C1917', sub: '#78716C', border: '#FDE68A' },
  light: { bg: '#FFFFFF', card: '#F8FAFC', text: '#0F172A', sub: '#64748B', border: '#E2E8F0' },
  night: { bg: '#0F172A', card: '#1E293B', text: '#F8FAFC', sub: '#94A3B8', border: '#334155' },
};

const toArabicIndic = (n) =>
  String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

async function loadSurahWithCache(surahNumber) {
  const cacheDir = new Directory(Paths.document, 'quran_cache');
  if (!cacheDir.exists) {
    cacheDir.create({ idempotent: true, intermediates: true });
  }
  const cacheFile = new File(cacheDir, `surah_${surahNumber}.json`);
  if (cacheFile.exists && cacheFile.size > 100) {
    try {
      const raw = await cacheFile.text();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.ayahs) && parsed.ayahs.length > 0) {
        return { ...parsed, fromCache: true };
      }
    } catch {
      // re-fetch
    }
  }

  const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,en.sahih`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const arEd = json?.data?.[0];
  const enEd = json?.data?.[1];
  const ayahs = (arEd?.ayahs || []).map((a, idx) => ({
    numberInSurah: a.numberInSurah,
    textAr: a.text,
    textEn: enEd?.ayahs?.[idx]?.text || '',
    juz: a.juz,
    page: a.page,
  }));
  const payload = { surahNumber, ayahs };
  try {
    await cacheFile.write(JSON.stringify(payload));
  } catch {
    // ignore
  }
  return { ...payload, fromCache: false };
}

async function loadMushafPageWithCache(pageNumber) {
  const safePage = Math.max(1, Math.min(604, Number(pageNumber) || 1));
  const cacheDir = new Directory(Paths.document, 'quran_cache');
  if (!cacheDir.exists) {
    cacheDir.create({ idempotent: true, intermediates: true });
  }
  const cacheFile = new File(cacheDir, `page_${safePage}.json`);
  if (cacheFile.exists && cacheFile.size > 80) {
    try {
      const raw = await cacheFile.text();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.ayahs) && parsed.ayahs.length > 0) {
        return parsed;
      }
    } catch {
      // re-fetch
    }
  }

  const url = `https://api.alquran.cloud/v1/page/${safePage}/quran-uthmani`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const rawAyahs = json?.data?.ayahs || [];
  const ayahs = rawAyahs.map((a) => ({
    numberInSurah: a.numberInSurah,
    textAr: a.text,
    juz: a.juz,
    surahNumber: a.surah?.number,
    surahNameAr: a.surah?.name,
    surahNameEn: a.surah?.englishName,
  }));
  const payload = { pageNumber: safePage, ayahs };
  try {
    await cacheFile.write(JSON.stringify(payload));
  } catch {
    // ignore
  }
  return payload;
}

export const QuranMushafModal = () => {
  const {
    isQuranMushafVisible,
    setIsQuranMushafVisible,
    theme,
    language,
    quranLastRead,
    quranLastPage,
    setQuranLastPage,
    quranBookmarks,
    updateQuranLastRead,
    toggleQuranBookmark,
    addKnowledgeXP,
  } = useApp();

  const [readerMode, setReaderMode] = useState('directory'); // 'directory' | 'surah' | 'page'
  const [selectedSurah, setSelectedSurah] = useState(null);
  const [currentPageNum, setCurrentPageNum] = useState(quranLastPage || 1);
  const [pageAyahs, setPageAyahs] = useState([]);
  const [jumpPageInput, setJumpPageInput] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [dirFilter, setDirFilter] = useState('all'); // 'all' | 'bookmarks' | 'meccan' | 'medinan'
  const [ayahs, setAyahs] = useState([]);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [mushafTheme, setMushafTheme] = useState(theme === 'dark' ? 'night' : 'paper');
  const [arabicFontSize, setArabicFontSize] = useState(25);
  const [showTranslation, setShowTranslation] = useState(true);
  const [hifzHideMode, setHifzHideMode] = useState(false);
  const [revealedAyahs, setRevealedAyahs] = useState({});
  const [selectedQari, setSelectedQari] = useState(QARIS[0].id);
  const [isLooping, setIsLooping] = useState(false);

  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    if (!isQuranMushafVisible && status?.playing) {
      try {
        player.pause();
      } catch {
        // ignore
      }
    }
  }, [isQuranMushafVisible, player, status?.playing]);

  useEffect(() => {
    if (status?.didJustFinish && isLooping && selectedSurah) {
      try {
        player.seekTo(0);
        player.play();
      } catch {
        // ignore
      }
    }
  }, [status?.didJustFinish, isLooping, selectedSurah, player]);

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SURAHS_META.filter((s) => {
      if (dirFilter === 'meccan' && s.type !== 'Meccan') return false;
      if (dirFilter === 'medinan' && s.type !== 'Medinan') return false;
      if (!q) return true;
      return (
        String(s.number) === q ||
        s.name_en.toLowerCase().includes(q) ||
        s.name_am.toLowerCase().includes(q) ||
        s.name_ar.includes(q)
      );
    });
  }, [searchQuery, dirFilter]);

  const openSurah = async (surahMeta) => {
    setSelectedSurah(surahMeta);
    setReaderMode('surah');
    setLoadingSurah(true);
    setLoadError('');
    setRevealedAyahs({});
    try {
      const data = await loadSurahWithCache(surahMeta.number);
      setAyahs(data.ayahs || []);
      updateQuranLastRead({
        surahNumber: surahMeta.number,
        ayahNumber: 1,
        surahName: surahMeta.name_en,
      });
    } catch {
      setLoadError('Could not load Surah text. Connect to internet once to cache it offline.');
    } finally {
      setLoadingSurah(false);
    }
  };

  const openMushafPage = async (pageNum) => {
    const target = Math.max(1, Math.min(604, Number(pageNum) || 1));
    setCurrentPageNum(target);
    setQuranLastPage(target);
    setReaderMode('page');
    setLoadingSurah(true);
    setLoadError('');
    setRevealedAyahs({});
    try {
      const data = await loadMushafPageWithCache(target);
      setPageAyahs(data.ayahs || []);
    } catch {
      setLoadError('Could not load Mushaf page. Connect to internet once to cache offline.');
    } finally {
      setLoadingSurah(false);
    }
  };

  const toggleSurahAudio = () => {
    if (!selectedSurah) return;
    if (status?.playing) {
      player.pause();
      return;
    }
    const audioUrl = `https://cdn.islamic.network/quran/audio-surah/128/${selectedQari}/${selectedSurah.number}.mp3`;
    player.replace({ uri: audioUrl });
    player.play();
  };

  const handleClose = () => {
    try {
      if (status?.playing) player.pause();
    } catch {
      // ignore
    }
    setIsQuranMushafVisible(false);
  };

  if (!isQuranMushafVisible) return null;

  const palette = MUSHAF_THEMES[mushafTheme] || MUSHAF_THEMES.paper;
  const pageSurahHeader = pageAyahs?.[0]?.surahNameAr || '';
  const pageJuz = pageAyahs?.[0]?.juz || 1;

  return (
    <Modal visible={isQuranMushafVisible} animationType="slide" onRequestClose={handleClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: palette.bg }]} edges={['top', 'left', 'right', 'bottom']}>
        {/* Top Navigation Bar */}
        <View style={[styles.header, { backgroundColor: palette.card, borderBottomColor: palette.border }]}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              if (readerMode !== 'directory') {
                try {
                  if (status?.playing) player.pause();
                } catch {
                  // ignore
                }
                setSelectedSurah(null);
                setReaderMode('directory');
              } else {
                handleClose();
              }
            }}
          >
            <Ionicons name="arrow-back" size={22} color={palette.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: palette.text }]} numberOfLines={1}>
              {readerMode === 'page'
                ? `${pageSurahHeader || 'المصحف الشريف'} • Page ${currentPageNum}/604`
                : readerMode === 'surah' && selectedSurah
                  ? `${selectedSurah.number}. ${selectedSurah.name_ar} • ${selectedSurah.name_en}`
                  : language === 'am'
                    ? 'ቅዱስ ቁርኣን (Mushaf)'
                    : 'Al-Quran Mushaf'}
            </Text>
            <Text style={[styles.headerSub, { color: palette.sub }]}>
              {readerMode === 'page'
                ? `Juz ${pageJuz} • Traditional Madani Page-by-Page`
                : readerMode === 'surah' && selectedSurah
                  ? `${selectedSurah.ayahs} Ayahs • ${selectedSurah.type} • Tarteel Hifz`
                  : 'Traditional 604 Pages • 114 Surahs • Audio & Hifz'}
            </Text>
          </View>
          {readerMode !== 'directory' && (
            <TouchableOpacity style={styles.closeIconBtn} onPress={handleClose}>
              <Ionicons name="close" size={20} color={palette.sub} />
            </TouchableOpacity>
          )}
        </View>

        {readerMode === 'directory' ? (
          <ScrollView contentContainerStyle={styles.dirScroll}>
            {/* Traditional Page-by-Page Mushaf Quick Card */}
            <TouchableOpacity
              style={styles.mushafPageBanner}
              onPress={() => openMushafPage(quranLastPage || 1)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.continueTag}>TRADITIONAL MUSHAF (604 PAGES)</Text>
                <Text style={styles.continueTitle}>
                  Open Page-by-Page Mushaf • Page {quranLastPage || 1}
                </Text>
              </View>
              <Ionicons name="book-outline" size={26} color="#FFFFFF" />
            </TouchableOpacity>

            {/* Jump to Page # */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={[
                  styles.searchInput,
                  { flex: 1, backgroundColor: palette.card, color: palette.text, borderColor: palette.border },
                ]}
                value={jumpPageInput}
                onChangeText={setJumpPageInput}
                keyboardType="number-pad"
                placeholder="Jump to Mushaf page (1 - 604)..."
                placeholderTextColor={palette.sub}
              />
              <TouchableOpacity
                style={styles.playSurahBtn}
                onPress={() => {
                  const p = Number(jumpPageInput);
                  if (p >= 1 && p <= 604) {
                    setJumpPageInput('');
                    openMushafPage(p);
                  }
                }}
              >
                <Text style={styles.playSurahText}>Go Page</Text>
              </TouchableOpacity>
            </View>

            {/* Continue Reading Surah */}
            {quranLastRead && (
              <TouchableOpacity
                style={[styles.continueCard, { backgroundColor: '#0F766E' }]}
                onPress={() => {
                  const found = SURAHS_META.find((s) => s.number === quranLastRead.surahNumber);
                  if (found) openSurah(found);
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.continueTag}>CONTINUE SURAH</Text>
                  <Text style={styles.continueTitle}>
                    Surah {quranLastRead.surahName} • Ayah {quranLastRead.ayahNumber}
                  </Text>
                </View>
                <Ionicons name="headset" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            )}

            {/* Search & Filter Surahs */}
            <TextInput
              style={[styles.searchInput, { backgroundColor: palette.card, color: palette.text, borderColor: palette.border }]}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search Surah by name or number (e.g. 18, Kahf)..."
              placeholderTextColor={palette.sub}
            />

            <View style={styles.filterRow}>
              {[
                { key: 'all', label: 'All (114)' },
                { key: 'bookmarks', label: `Bookmarks (${quranBookmarks.length})` },
                { key: 'meccan', label: 'Meccan' },
                { key: 'medinan', label: 'Medinan' },
              ].map((f) => (
                <TouchableOpacity
                  key={f.key}
                  style={[styles.filterChip, dirFilter === f.key && styles.filterChipActive]}
                  onPress={() => setDirFilter(f.key)}
                >
                  <Text style={[styles.filterText, dirFilter === f.key && { color: '#FFFFFF' }]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {dirFilter === 'bookmarks' ? (
              quranBookmarks.length === 0 ? (
                <Text style={[styles.emptyText, { color: palette.sub }]}>
                  No bookmarked Ayahs yet. Tap the bookmark icon on any Ayah while reading.
                </Text>
              ) : (
                quranBookmarks.map((bm, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.surahRow, { backgroundColor: palette.card, borderColor: palette.border }]}
                    onPress={() => {
                      const found = SURAHS_META.find((s) => s.number === bm.surahNumber);
                      if (found) openSurah(found);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.surahEn, { color: palette.text }]}>
                        {bm.surahName} • Ayah {bm.ayahNumber}
                      </Text>
                      <Text style={[styles.surahMeta, { color: palette.sub }]} numberOfLines={1}>
                        {bm.textAr}
                      </Text>
                    </View>
                    <Ionicons name="bookmark" size={18} color="#0D9488" />
                  </TouchableOpacity>
                ))
              )
            ) : (
              filteredSurahs.map((s) => (
                <TouchableOpacity
                  key={s.number}
                  style={[styles.surahRow, { backgroundColor: palette.card, borderColor: palette.border }]}
                  onPress={() => openSurah(s)}
                >
                  <View style={styles.numBadge}>
                    <Text style={styles.numText}>{s.number}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.surahEn, { color: palette.text }]}>
                      {s.name_en} ({s.name_am})
                    </Text>
                    <Text style={[styles.surahMeta, { color: palette.sub }]}>
                      {s.type} • {s.ayahs} Ayahs
                    </Text>
                  </View>
                  <Text style={[styles.surahAr, { color: '#0D9488' }]}>{s.name_ar}</Text>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        ) : (
          /* Reader Controls Bar (Shared by Page & Surah Mode) */
          <>
            <View style={[styles.controlsBar, { backgroundColor: palette.card, borderBottomColor: palette.border }]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, alignItems: 'center' }}>
                <TouchableOpacity
                  style={[styles.toolChip, hifzHideMode && styles.toolChipActive]}
                  onPress={() => setHifzHideMode((p) => !p)}
                >
                  <Ionicons name={hifzHideMode ? 'eye-off' : 'eye'} size={14} color={hifzHideMode ? '#FFFFFF' : '#0D9488'} />
                  <Text style={[styles.toolChipText, hifzHideMode && { color: '#FFFFFF' }]}>Hifz Hide</Text>
                </TouchableOpacity>

                {readerMode === 'surah' && (
                  <TouchableOpacity
                    style={[styles.toolChip, showTranslation && styles.toolChipActive]}
                    onPress={() => setShowTranslation((p) => !p)}
                  >
                    <Text style={[styles.toolChipText, showTranslation && { color: '#FFFFFF' }]}>Translation</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity style={styles.toolChip} onPress={() => setArabicFontSize((s) => Math.max(18, s - 2))}>
                  <Text style={styles.toolChipText}>A-</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.toolChip} onPress={() => setArabicFontSize((s) => Math.min(38, s + 2))}>
                  <Text style={styles.toolChipText}>A+</Text>
                </TouchableOpacity>

                {['paper', 'light', 'night'].map((th) => (
                  <TouchableOpacity
                    key={th}
                    style={[styles.toolChip, mushafTheme === th && styles.toolChipActive]}
                    onPress={() => setMushafTheme(th)}
                  >
                    <Text style={[styles.toolChipText, mushafTheme === th && { color: '#FFFFFF' }]}>
                      {th.charAt(0).toUpperCase() + th.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {readerMode === 'surah' && (
              <View style={[styles.audioBar, { backgroundColor: palette.card, borderBottomColor: palette.border }]}>
                <TouchableOpacity style={styles.playSurahBtn} onPress={toggleSurahAudio}>
                  <Ionicons name={status?.playing ? 'pause' : 'play'} size={18} color="#FFFFFF" />
                  <Text style={styles.playSurahText}>{status?.playing ? 'Pause' : 'Listen'}</Text>
                </TouchableOpacity>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, alignItems: 'center' }}>
                  {QARIS.map((q) => (
                    <TouchableOpacity
                      key={q.id}
                      style={[styles.qariChip, selectedQari === q.id && styles.qariChipActive]}
                      onPress={() => setSelectedQari(q.id)}
                    >
                      <Text style={[styles.qariText, selectedQari === q.id && { color: '#FFFFFF' }]}>{q.label}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <TouchableOpacity
                  style={[styles.loopBtn, isLooping && styles.loopBtnActive]}
                  onPress={() => setIsLooping((p) => !p)}
                >
                  <Ionicons name="repeat" size={16} color={isLooping ? '#FFFFFF' : '#0D9488'} />
                </TouchableOpacity>
              </View>
            )}

            {loadingSurah ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color="#0D9488" />
                <Text style={[styles.surahMeta, { color: palette.sub, marginTop: 10 }]}>Loading Mushaf...</Text>
              </View>
            ) : loadError ? (
              <View style={styles.centerBox}>
                <Ionicons name="cloud-offline-outline" size={44} color="#94A3B8" />
                <Text style={[styles.emptyText, { color: palette.sub }]}>{loadError}</Text>
                <TouchableOpacity
                  style={styles.playSurahBtn}
                  onPress={() => (readerMode === 'page' ? openMushafPage(currentPageNum) : openSurah(selectedSurah))}
                >
                  <Text style={styles.playSurahText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : readerMode === 'page' ? (
              /* Traditional Printed Mushaf Page-by-Page View */
              <>
                <ScrollView contentContainerStyle={styles.mushafPageScroll}>
                  <View style={[styles.mushafFrame, { backgroundColor: palette.card, borderColor: '#0D9488' }]}>
                    <View style={[styles.mushafTopMeta, { borderBottomColor: palette.border }]}>
                      <Text style={[styles.mushafMetaText, { color: '#0D9488' }]}>الجزء {toArabicIndic(pageJuz)}</Text>
                      <Text style={[styles.mushafMetaText, { color: palette.text }]}>{pageSurahHeader}</Text>
                      <Text style={[styles.mushafMetaText, { color: palette.sub }]}>صفحة {toArabicIndic(currentPageNum)}</Text>
                    </View>

                    {pageAyahs.map((ayah, idx) => {
                      const showBanner = ayah.numberInSurah === 1;
                      const isHidden = hifzHideMode && !revealedAyahs[`${ayah.surahNumber}_${ayah.numberInSurah}`];
                      return (
                        <View key={`${ayah.surahNumber}_${ayah.numberInSurah}_${idx}`}>
                          {showBanner && (
                            <View style={[styles.surahBannerBox, { borderColor: '#0D9488' }]}>
                              <Text style={[styles.surahBannerText, { color: '#0D9488' }]}>
                                {ayah.surahNameAr}
                              </Text>
                              {ayah.surahNumber !== 9 && ayah.surahNumber !== 1 && (
                                <Text style={[styles.bismillah, { color: palette.text, fontSize: arabicFontSize - 2 }]}>
                                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                                </Text>
                              )}
                            </View>
                          )}
                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => {
                              if (hifzHideMode) {
                                const k = `${ayah.surahNumber}_${ayah.numberInSurah}`;
                                setRevealedAyahs((prev) => ({ ...prev, [k]: !prev[k] }));
                              }
                            }}
                          >
                            <Text
                              style={[
                                styles.mushafFlowText,
                                {
                                  color: isHidden ? 'transparent' : palette.text,
                                  fontSize: arabicFontSize,
                                  lineHeight: arabicFontSize * 1.85,
                                },
                                isHidden && { backgroundColor: palette.border, borderRadius: 6, marginVertical: 2 },
                              ]}
                            >
                              {ayah.textAr}{' '}
                              <Text style={{ color: '#0D9488', fontSize: arabicFontSize * 0.8 }}>
                                ﴿{toArabicIndic(ayah.numberInSurah)}﴾
                              </Text>
                            </Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}

                    <Text style={[styles.pageFooterNum, { color: palette.sub }]}>
                      — {currentPageNum} / 604 —
                    </Text>
                  </View>
                </ScrollView>

                {/* Page Turn Controls (RTL: Next Page is Left, Prev Page is Right, or clear labeled buttons) */}
                <View style={[styles.pageTurnBar, { backgroundColor: palette.card, borderTopColor: palette.border }]}>
                  <TouchableOpacity
                    style={[styles.pageTurnBtn, currentPageNum <= 1 && { opacity: 0.4 }]}
                    disabled={currentPageNum <= 1}
                    onPress={() => openMushafPage(currentPageNum - 1)}
                  >
                    <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
                    <Text style={styles.playSurahText}>Prev ({currentPageNum - 1})</Text>
                  </TouchableOpacity>

                  <Text style={[styles.pageTurnCenter, { color: palette.text }]}>
                    Page {currentPageNum} / 604
                  </Text>

                  <TouchableOpacity
                    style={[styles.pageTurnBtn, currentPageNum >= 604 && { opacity: 0.4 }]}
                    disabled={currentPageNum >= 604}
                    onPress={() => openMushafPage(currentPageNum + 1)}
                  >
                    <Text style={styles.playSurahText}>Next ({currentPageNum + 1})</Text>
                    <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              /* Surah Ayah-by-Ayah Reader */
              <ScrollView contentContainerStyle={styles.readerScroll}>
                {selectedSurah?.number !== 9 && selectedSurah?.number !== 1 && (
                  <Text style={[styles.bismillah, { color: palette.text }]}>
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </Text>
                )}

                {ayahs.map((ayah) => {
                  const isHidden = hifzHideMode && !revealedAyahs[ayah.numberInSurah];
                  const isBookmarked = quranBookmarks.some(
                    (b) => b.surahNumber === selectedSurah.number && b.ayahNumber === ayah.numberInSurah
                  );

                  return (
                    <TouchableOpacity
                      key={ayah.numberInSurah}
                      activeOpacity={0.85}
                      onPress={() => {
                        if (hifzHideMode) {
                          setRevealedAyahs((prev) => ({
                            ...prev,
                            [ayah.numberInSurah]: !prev[ayah.numberInSurah],
                          }));
                        }
                        updateQuranLastRead({
                          surahNumber: selectedSurah.number,
                          ayahNumber: ayah.numberInSurah,
                          surahName: selectedSurah.name_en,
                        });
                      }}
                      style={[styles.ayahCard, { backgroundColor: palette.card, borderColor: palette.border }]}
                    >
                      <View style={styles.ayahTopRow}>
                        <View style={styles.ayahNumPill}>
                          <Text style={styles.ayahNumText}>
                            {selectedSurah.number}:{ayah.numberInSurah}
                          </Text>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 12 }}>
                          <TouchableOpacity
                            onPress={() =>
                              toggleQuranBookmark({
                                surahNumber: selectedSurah.number,
                                ayahNumber: ayah.numberInSurah,
                                surahName: selectedSurah.name_en,
                                textAr: ayah.textAr,
                              })
                            }
                          >
                            <Ionicons
                              name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                              size={18}
                              color={isBookmarked ? '#0D9488' : palette.sub}
                            />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() =>
                              Share.share({
                                message: `${ayah.textAr}\n\n"${ayah.textEn}"\n— Surah ${selectedSurah.name_en} (${selectedSurah.number}:${ayah.numberInSurah})`,
                              })
                            }
                          >
                            <Ionicons name="share-social-outline" size={18} color={palette.sub} />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <Text
                        style={[
                          styles.arabicText,
                          { color: isHidden ? 'transparent' : palette.text, fontSize: arabicFontSize, lineHeight: arabicFontSize * 1.75 },
                          isHidden && { backgroundColor: palette.border, borderRadius: 8 },
                        ]}
                      >
                        {ayah.textAr}
                      </Text>

                      {isHidden && (
                        <Text style={[styles.hifzHint, { color: '#0D9488' }]}>
                          Tap to reveal Ayah (Hifz Test)
                        </Text>
                      )}

                      {showTranslation && (
                        <Text style={[styles.enText, { color: palette.sub }]}>{ayah.textEn}</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  style={styles.finishSurahBtn}
                  onPress={() => {
                    addKnowledgeXP(50);
                    setReaderMode('directory');
                    setSelectedSurah(null);
                  }}
                >
                  <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.playSurahText}>Complete Surah (+50 XP)</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 6 },
  closeIconBtn: { padding: 6 },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  headerSub: { fontSize: 11.5 },
  dirScroll: { padding: 14, gap: 10, paddingBottom: 32 },
  mushafPageBanner: {
    backgroundColor: '#0D9488',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  continueCard: {
    backgroundColor: '#0F766E',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  continueTag: { fontSize: 10, fontWeight: '800', color: '#CCFBF1', letterSpacing: 1 },
  continueTitle: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
  searchInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filterChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 16, backgroundColor: '#E2E8F0' },
  filterChipActive: { backgroundColor: '#0D9488' },
  filterText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  surahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  numBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { fontSize: 13, fontWeight: '800', color: '#0F766E' },
  surahEn: { fontSize: 14, fontWeight: '700' },
  surahMeta: { fontSize: 11.5, marginTop: 2 },
  surahAr: { fontSize: 18, fontWeight: '700' },
  controlsBar: { paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  toolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#CCFBF1',
  },
  toolChipActive: { backgroundColor: '#0D9488' },
  toolChipText: { fontSize: 12, fontWeight: '700', color: '#0F766E' },
  audioBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  playSurahBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0D9488',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  playSurahText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  qariChip: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10, backgroundColor: '#E2E8F0' },
  qariChipActive: { backgroundColor: '#0F766E' },
  qariText: { fontSize: 11.5, fontWeight: '700', color: '#334155' },
  loopBtn: { padding: 7, borderRadius: 10, backgroundColor: '#CCFBF1' },
  loopBtnActive: { backgroundColor: '#0D9488' },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  emptyText: { textAlign: 'center', fontSize: 13.5, lineHeight: 20, marginVertical: 12 },
  mushafPageScroll: { padding: 12, paddingBottom: 24 },
  mushafFrame: {
    borderWidth: 2,
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  mushafTopMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 8,
    marginBottom: 6,
    borderBottomWidth: 1,
  },
  mushafMetaText: { fontSize: 12.5, fontWeight: '700' },
  surahBannerBox: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginVertical: 8,
    alignItems: 'center',
  },
  surahBannerText: { fontSize: 19, fontWeight: '800' },
  mushafFlowText: {
    textAlign: 'right',
    writingDirection: 'rtl',
    fontWeight: '600',
    marginBottom: 6,
  },
  pageFooterNum: { textAlign: 'center', fontSize: 12, fontWeight: '700', marginTop: 10 },
  pageTurnBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  pageTurnBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0D9488',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  pageTurnCenter: { fontSize: 13, fontWeight: '800' },
  readerScroll: { padding: 14, gap: 12, paddingBottom: 36 },
  bismillah: { fontSize: 24, textAlign: 'center', fontWeight: '700', marginVertical: 6 },
  ayahCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 10 },
  ayahTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ayahNumPill: { backgroundColor: '#CCFBF1', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  ayahNumText: { fontSize: 11.5, fontWeight: '800', color: '#0F766E' },
  arabicText: { textAlign: 'right', writingDirection: 'rtl', fontWeight: '600' },
  hifzHint: { fontSize: 11.5, textAlign: 'center', fontWeight: '700' },
  enText: { fontSize: 13.5, lineHeight: 20 },
  finishSurahBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 6,
  },
});

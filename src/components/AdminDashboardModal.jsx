import React, { useMemo, useState } from 'react';
import {
  Alert,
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
import { useApp } from '../context/AppContext';
import { useAudioPlayer } from '../context/AudioPlayerContext';

const ADMIN_PASSCODE = '2026';

const ICON_OPTIONS = [
  'book',
  'mic',
  'library',
  'sparkles',
  'school',
  'shield-checkmark',
  'heart',
  'compass',
];

const COLOR_OPTIONS = ['#0D9488', '#0284C7', '#7C3AED', '#D97706', '#DC2626', '#059669'];

export const AdminDashboardModal = () => {
  const {
    isAdminDashboardVisible,
    setIsAdminDashboardVisible,
    theme,
    language,
    categories,
    series,
    lessons,
    pdfs,
    appVersionInfo,
    adminGithubToken,
    setAdminGithubToken,
    adminAddCategory,
    adminUpdateCategory,
    adminRemoveCategory,
    adminAddSeries,
    adminUpdateSeries,
    adminRemoveSeries,
    adminAddLesson,
    adminUpdateLesson,
    adminMoveLessonOrder,
    adminRemoveLesson,
    adminAddPdf,
    adminRemovePdf,
    getAdminUsersList,
    fetchAdminAnalytics,
    adminDeleteRegisteredUser,
    adminResetRegisteredUser,
    adminAuthorizedList,
    adminGrantAccess,
    adminRevokeAccess,
    adminPasscode,
    adminChangePasscode,
    adminRecoverPasscodeByOwner,
    currentUserRole,
    buildAdminCatalogPayload,
    syncWithTelegram,
  } = useApp();

  const { playLesson } = useAudioPlayer();
  const isDark = theme === 'dark';

  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showChangeAdminPin, setShowChangeAdminPin] = useState(false);
  const [showRecoverBox, setShowRecoverBox] = useState(false);
  const [ownerVerifyInput, setOwnerVerifyInput] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'lessons' | 'series' | 'categories' | 'books' | 'quality' | 'users'
  const [usersRefreshTick, setUsersRefreshTick] = useState(0);
  const [isPublishing, setIsPublishing] = useState(false);
  const [realDownloads, setRealDownloads] = useState(null);
  const [cloudUsers, setCloudUsers] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const loadAnalytics = React.useCallback(async () => {
    if (!fetchAdminAnalytics) return;
    setLoadingAnalytics(true);
    try {
      const res = await fetchAdminAnalytics();
      if (res?.downloads) setRealDownloads(res.downloads);
      if (res?.cloudUsers) setCloudUsers(res.cloudUsers);
    } finally {
      setLoadingAnalytics(false);
    }
  }, [fetchAdminAnalytics]);

  // Category Form (Create / Edit)
  const [editingCatId, setEditingCatId] = useState(null);
  const [catNameAm, setCatNameAm] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catIcon, setCatIcon] = useState('book');
  const [catColor, setCatColor] = useState('#0D9488');

  // Series Form (Create / Edit / Order)
  const [selectedCatId, setSelectedCatId] = useState(categories?.[0]?.id || 'cat_muhadara');
  const [editingSeriesId, setEditingSeriesId] = useState(null);
  const [seriesTitle, setSeriesTitle] = useState('');
  const [seriesTeacher, setSeriesTeacher] = useState('የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ');
  const [seriesPdfUrl, setSeriesPdfUrl] = useState('');
  const [orderingSeriesId, setOrderingSeriesId] = useState(series?.[0]?.id || '');

  // Lesson Form (Create / Edit)
  const [editingLessonId, setEditingLessonId] = useState(null);
  const [selectedSeriesId, setSelectedSeriesId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonTeacher, setLessonTeacher] = useState('የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ');
  const [lessonPart, setLessonPart] = useState('');
  const [lessonAudioUrl, setLessonAudioUrl] = useState('');
  const [lessonPdfUrl, setLessonPdfUrl] = useState('');
  const [lessonSearch, setLessonSearch] = useState('');

  // Books (PDF) Form
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfLinkSeriesId, setPdfLinkSeriesId] = useState('');
  const [newAdminInput, setNewAdminInput] = useState('');
  const [currAdminPin, setCurrAdminPin] = useState('');
  const [newAdminPin, setNewAdminPin] = useState('');

  const registeredUsers = useMemo(() => {
    void usersRefreshTick;
    return getAdminUsersList ? getAdminUsersList() : [];
  }, [getAdminUsersList, usersRefreshTick]);

  const seriesInSelectedCat = useMemo(
    () => (series || []).filter((s) => !selectedCatId || s.categoryId === selectedCatId),
    [series, selectedCatId]
  );

  const filteredLessons = useMemo(() => {
    const q = lessonSearch.trim().toLowerCase();
    return (lessons || [])
      .filter((l) => !selectedCatId || l.categoryId === selectedCatId)
      .filter((l) => {
        if (!q) return true;
        return (
          String(l.title_am || '').toLowerCase().includes(q) ||
          String(l.title_en || '').toLowerCase().includes(q) ||
          String(l.speaker || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [lessons, selectedCatId, lessonSearch]);

  const orderingLessons = useMemo(() => {
    if (!orderingSeriesId) return [];
    return (lessons || [])
      .filter((l) => l.seriesId === orderingSeriesId)
      .sort((a, b) => (a.part || 9999) - (b.part || 9999));
  }, [lessons, orderingSeriesId]);

  const qualityReport = useMemo(() => {
    const seenTitles = new Map();
    const duplicates = [];
    const badAudio = [];
    const unlinkedSeries = [];

    for (const l of lessons || []) {
      const key = String(l.title_am || l.title_en || '').trim().toLowerCase();
      if (key) {
        if (seenTitles.has(key)) {
          duplicates.push({ duplicate: l, original: seenTitles.get(key) });
        } else {
          seenTitles.set(key, l);
        }
      }
      if (!l.audio_url || !String(l.audio_url).startsWith('http')) {
        badAudio.push(l);
      }
      if (!l.seriesId && !String(l.id || '').startsWith('fat_')) {
        unlinkedSeries.push(l);
      }
    }
    return {
      duplicates: duplicates.slice(0, 30),
      badAudio: badAudio.slice(0, 30),
      unlinkedCount: unlinkedSeries.length,
    };
  }, [lessons]);

  if (!isAdminDashboardVisible) return null;

  const handleUnlock = () => {
    const entered = pinInput.trim();
    const expected = String(adminPasscode || ADMIN_PASSCODE).trim();
    if (entered && entered === expected) {
      setUnlocked(true);
      setPinInput('');
      loadAnalytics();
    } else {
      Alert.alert(
        language === 'am' ? 'የተሳሳተ የይለፍ ቃል' : 'Invalid Password',
        language === 'am'
          ? 'ትክክለኛውን የአድሚን የይለፍ ቃል ያስገቡ'
          : 'Please enter your current Admin password (or default 2026).'
      );
    }
  };

  const handleRecoverPasscode = () => {
    const res = adminRecoverPasscodeByOwner(ownerVerifyInput);
    if (res?.ok) {
      setOwnerVerifyInput('');
      setShowRecoverBox(false);
      setPinInput(res.resetTo || ADMIN_PASSCODE);
      Alert.alert(
        language === 'am' ? 'የይለፍ ቃል ታድሷል' : 'Passcode Restored',
        language === 'am'
          ? `የአድሚን የይለፍ ቃል ወደ ${res.resetTo || ADMIN_PASSCODE} ተመልሷል። አሁን መክፈት ይችላሉ።`
          : `Admin passcode has been reset to ${res.resetTo || ADMIN_PASSCODE}. You can unlock now.`
      );
    } else {
      Alert.alert(
        language === 'am' ? 'ማረጋገጫ አልተሳካም' : 'Verification Failed',
        res?.error || 'Owner email or phone did not match.'
      );
    }
  };

  const resetCategoryForm = () => {
    setEditingCatId(null);
    setCatNameAm('');
    setCatNameEn('');
    setCatIcon('book');
    setCatColor('#0D9488');
  };

  const handleSaveCategory = () => {
    if (!catNameAm.trim() && !catNameEn.trim()) {
      Alert.alert('Required', 'Enter at least one category name.');
      return;
    }
    const payload = {
      name_am: catNameAm.trim() || catNameEn.trim(),
      name_ar: catNameAm.trim() || catNameEn.trim(),
      name_en: catNameEn.trim() || catNameAm.trim(),
      icon: catIcon,
      color: catColor,
    };
    if (editingCatId) {
      adminUpdateCategory(editingCatId, payload);
      Alert.alert('Category Updated', `${payload.name_en} updated.`);
    } else {
      const created = adminAddCategory(payload);
      setSelectedCatId(created.id);
      Alert.alert('Category Added', `${created.name_en} is now live.`);
    }
    resetCategoryForm();
  };

  const resetSeriesForm = () => {
    setEditingSeriesId(null);
    setSeriesTitle('');
    setSeriesTeacher('የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ');
    setSeriesPdfUrl('');
  };

  const handleSaveSeries = () => {
    if (!seriesTitle.trim()) {
      Alert.alert('Required', 'Enter a series / silsila title.');
      return;
    }
    const payload = {
      categoryId: selectedCatId,
      title_am: seriesTitle.trim(),
      title_ar: seriesTitle.trim(),
      title_en: seriesTitle.trim(),
      speaker: seriesTeacher.trim() || 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
      book_pdf_url: seriesPdfUrl.trim() || null,
    };
    if (editingSeriesId) {
      adminUpdateSeries(editingSeriesId, payload);
      Alert.alert('Series Updated', `${payload.title_en} saved.`);
    } else {
      const created = adminAddSeries(payload);
      setSelectedSeriesId(created.id);
      setOrderingSeriesId(created.id);
      Alert.alert('Series Created', `${created.title_en} added.`);
    }
    resetSeriesForm();
  };

  const resetLessonForm = () => {
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonTeacher('የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ');
    setLessonPart('');
    setLessonAudioUrl('');
    setLessonPdfUrl('');
  };

  const handleSaveLesson = () => {
    if (!lessonTitle.trim() || !lessonAudioUrl.trim()) {
      Alert.alert('Required', 'Enter both lesson title and direct audio URL.');
      return;
    }
    const payload = {
      categoryId: selectedCatId,
      seriesId: selectedSeriesId || null,
      part: lessonPart ? Number(lessonPart) : null,
      title_am: lessonTitle.trim(),
      title_ar: lessonTitle.trim(),
      title_en: lessonTitle.trim(),
      speaker: lessonTeacher.trim() || 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
      audio_url: lessonAudioUrl.trim(),
      book_pdf_url: lessonPdfUrl.trim() || null,
    };
    if (editingLessonId) {
      adminUpdateLesson(editingLessonId, payload);
      Alert.alert('Lesson Updated', 'Changes saved.');
    } else {
      adminAddLesson(payload);
      Alert.alert('Lesson Added', 'Lesson added! Publish live to push to all users.');
    }
    resetLessonForm();
  };

  const startEditLesson = (les) => {
    setEditingLessonId(les.id);
    setSelectedCatId(les.categoryId || 'cat_muhadara');
    setSelectedSeriesId(les.seriesId || '');
    setLessonTitle(les.title_am || les.title_en || '');
    setLessonTeacher(les.speaker || 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ');
    setLessonPart(les.part ? String(les.part) : '');
    setLessonAudioUrl(les.audio_url || '');
    setLessonPdfUrl(les.book_pdf_url || '');
    setActiveTab('lessons');
  };

  const handleAddPdf = () => {
    if (!pdfTitle.trim() || !pdfUrl.trim()) {
      Alert.alert('Required', 'Enter PDF book title and URL.');
      return;
    }
    adminAddPdf({
      title_am: pdfTitle.trim(),
      title_en: pdfTitle.trim(),
      categoryId: selectedCatId,
      pdf_url: pdfUrl.trim(),
      linkedSeriesId: pdfLinkSeriesId || null,
    });
    setPdfTitle('');
    setPdfUrl('');
    setPdfLinkSeriesId('');
    Alert.alert('Book Added', 'PDF book added and linked.');
  };

  const handlePublishLive = async () => {
    const payload = buildAdminCatalogPayload();
    const jsonStr = JSON.stringify(payload, null, 2);

    if (!adminGithubToken.trim()) {
      await Share.share({ message: jsonStr, title: 'catalog_updates.json' });
      return;
    }

    setIsPublishing(true);
    try {
      const repo = appVersionInfo?.repo || 'Abduworabe/SeHletmo';
      const apiUrl = `https://api.github.com/repos/${repo}/contents/catalog_updates.json`;
      const headers = {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${adminGithubToken.trim()}`,
        'Content-Type': 'application/json',
      };

      let sha = undefined;
      const getRes = await fetch(apiUrl, { headers });
      if (getRes.ok) {
        const meta = await getRes.json();
        sha = meta?.sha;
      }

      const bytes = new TextEncoder().encode(jsonStr);
      let bin = '';
      bytes.forEach((b) => {
        bin += String.fromCharCode(b);
      });
      const b64 = typeof btoa === 'function' ? btoa(bin) : '';

      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `Admin update: ${payload.lessons.length} lessons (${new Date().toISOString()})`,
          content: b64,
          sha,
          branch: 'main',
        }),
      });

      if (!putRes.ok) {
        const errText = await putRes.text();
        throw new Error(errText || `HTTP ${putRes.status}`);
      }

      await syncWithTelegram(true);
      Alert.alert('Published Live!', 'All users will receive your latest updates automatically.');
    } catch (err) {
      Alert.alert('Publish Error', err?.message || 'Could not push catalog_updates.json to GitHub.');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <Modal visible={isAdminDashboardVisible} animationType="slide" onRequestClose={() => setIsAdminDashboardVisible(false)}>
      <SafeAreaView style={[styles.root, isDark && styles.rootDark]} edges={['top', 'left', 'right', 'bottom']}>
        {/* Top Bar */}
        <View style={[styles.header, isDark && styles.headerDark]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setIsAdminDashboardVisible(false)}>
            <Ionicons name="arrow-back" size={22} color={isDark ? '#F8FAFC' : '#0F172A'} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[styles.headerTitle, isDark && styles.textLight]}>Admin Control Center</Text>
              {unlocked && (
                <View
                  style={[
                    styles.roleBadge,
                    currentUserRole === 'super_admin' ? styles.roleBadgeSuper : styles.roleBadgeAdmin,
                  ]}
                >
                  <Text
                    style={[
                      styles.roleBadgeText,
                      currentUserRole === 'super_admin' ? styles.roleBadgeTextSuper : styles.roleBadgeTextAdmin,
                    ]}
                  >
                    {currentUserRole === 'super_admin' ? 'SUPER ADMIN' : 'ADMIN'}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.headerSub, isDark && styles.textMutedDark]}>
              Durus, Silsilas, Categories, Kutub, Quality & Users
            </Text>
          </View>
          {unlocked && (
            <TouchableOpacity style={styles.lockBtn} onPress={() => setUnlocked(false)}>
              <Ionicons name="lock-closed" size={16} color="#0D9488" />
            </TouchableOpacity>
          )}
        </View>

        {!unlocked ? (
          <View style={styles.lockContainer}>
            <View style={[styles.lockCard, isDark && styles.lockCardDark]}>
              <View style={styles.lockIconCircle}>
                <Ionicons name="shield-checkmark" size={34} color="#FFFFFF" />
              </View>
              <Text style={[styles.lockTitle, isDark && styles.textLight]}>Admin Control Center</Text>
              <Text style={[styles.lockDesc, isDark && styles.textMutedDark]}>
                Enter your Admin password to manage durus, series, categories, PDF books, quality & users.
              </Text>
              <View style={[styles.passInputWrap, isDark && styles.passInputWrapDark]}>
                <Ionicons name="lock-closed-outline" size={18} color="#0D9488" />
                <TextInput
                  style={[styles.passInputField, isDark && styles.textLight]}
                  value={pinInput}
                  onChangeText={setPinInput}
                  placeholder="Enter Admin password..."
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry={!showPin}
                  onSubmitEditing={handleUnlock}
                />
                <TouchableOpacity onPress={() => setShowPin((p) => !p)} style={{ padding: 6 }}>
                  <Ionicons name={showPin ? 'eye-off-outline' : 'eye-outline'} size={19} color="#64748B" />
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleUnlock} activeOpacity={0.85}>
                <Ionicons name="lock-open-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Unlock Admin Panel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.forgotBtn}
                onPress={() => setShowRecoverBox((v) => !v)}
              >
                <Text style={styles.forgotBtnText}>
                  {language === 'am' ? 'የአድሚን የይለፍ ቃል ረሱ?' : 'Forgot Admin Password?'}
                </Text>
              </TouchableOpacity>
              {showRecoverBox && (
                <View style={[styles.recoverBox, isDark && styles.recoverBoxDark]}>
                  <Text style={[styles.recoverHint, isDark && styles.textMutedDark]}>
                    {language === 'am'
                      ? 'የባለቤቱን ኢሜይል ወይም ስልክ ቁጥር ያስገቡ (ወደ 2026 ይመለሳል):'
                      : 'Verify owner email or phone to restore default passcode (2026):'}
                  </Text>
                  <TextInput
                    style={[styles.input, isDark && styles.inputDark, { width: '100%', marginBottom: 8 }]}
                    value={ownerVerifyInput}
                    onChangeText={setOwnerVerifyInput}
                    placeholder="Owner email or phone..."
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    style={[styles.primaryBtn, { marginTop: 0, backgroundColor: '#F59E0B' }]}
                    onPress={handleRecoverPasscode}
                  >
                    <Ionicons name="key-outline" size={16} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>Restore Passcode</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        ) : (
          <>
            {/* Scrollable Admin Tabs */}
            <View style={[styles.tabWrap, isDark && styles.tabRowDark]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
                {[
                  { key: 'overview', label: 'Overview', icon: 'stats-chart' },
                  { key: 'lessons', label: 'Durus', icon: 'musical-notes' },
                  { key: 'series', label: 'Silsilas', icon: 'albums' },
                  { key: 'categories', label: 'Categories', icon: 'grid' },
                  { key: 'books', label: 'Kutub (PDF)', icon: 'book' },
                  { key: 'quality', label: `Quality (${qualityReport.duplicates.length + qualityReport.badAudio.length})`, icon: 'checkmark-done' },
                  { key: 'users', label: `Users (${registeredUsers.length})`, icon: 'people' },
                ].map((tb) => {
                  const active = activeTab === tb.key;
                  return (
                    <TouchableOpacity
                      key={tb.key}
                      style={[styles.tabChip, active && styles.tabChipActive]}
                      onPress={() => setActiveTab(tb.key)}
                    >
                      <Ionicons name={tb.icon} size={14} color={active ? '#FFFFFF' : isDark ? '#94A3B8' : '#475569'} />
                      <Text style={[styles.tabChipText, active && styles.tabChipTextActive]}>{tb.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
              {activeTab === 'overview' && (
                <>
                  <View style={styles.statsGrid}>
                    {[
                      {
                        label: 'APK Downloads (Real)',
                        val: realDownloads ? realDownloads.totalDownloads : '...',
                        icon: 'cloud-download',
                        color: '#059669',
                      },
                      {
                        label: cloudUsers ? 'Cloud Active Users' : 'Device Accounts',
                        val: cloudUsers ? cloudUsers.length : registeredUsers.length,
                        icon: 'people',
                        color: '#0284C7',
                      },
                      { label: 'Categories', val: categories.length, icon: 'grid', color: '#0D9488' },
                      { label: 'Series', val: series.length, icon: 'albums', color: '#7C3AED' },
                      { label: 'Lessons', val: lessons.length, icon: 'headset', color: '#D97706' },
                      { label: 'PDF Books', val: pdfs.length, icon: 'document-text', color: '#DC2626' },
                    ].map((st) => (
                      <View key={st.label} style={[styles.statCard, isDark && styles.cardDark]}>
                        <View style={[styles.statIcon, { backgroundColor: `${st.color}18` }]}>
                          <Ionicons name={st.icon} size={18} color={st.color} />
                        </View>
                        <Text style={[styles.statVal, isDark && styles.textLight]}>{st.val}</Text>
                        <Text style={[styles.statLabel, isDark && styles.textMutedDark]}>{st.label}</Text>
                      </View>
                    ))}
                  </View>

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                        Real User & Download Telemetry
                      </Text>
                      <TouchableOpacity onPress={loadAnalytics} disabled={loadingAnalytics}>
                        <Text style={{ color: '#0D9488', fontWeight: '700', fontSize: 12 }}>
                          {loadingAnalytics ? 'Refreshing...' : 'Refresh'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    {realDownloads?.assetsBreakdown?.slice(0, 6).map((a) => (
                      <View key={a.name} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                        <Ionicons name="logo-android" size={16} color="#0D9488" />
                        <Text style={[styles.rowTitle, isDark && styles.textLight, { flex: 1 }]}>{a.name}</Text>
                        <Text style={{ fontWeight: '800', color: '#0D9488', fontSize: 13 }}>
                          {a.downloads} downloads
                        </Text>
                      </View>
                    ))}
                    {!cloudUsers && (
                      <Text style={[styles.helperText, isDark && styles.textMutedDark, { marginTop: 8, marginBottom: 0 }]}>
                        Note: Above counts show real GitHub APK downloads across all phones. To see a live per-phone user list, set analyticsEndpointUrl in media_config.json (e.g. a free Supabase REST table).
                      </Text>
                    )}
                  </View>

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      Publish Live Updates to All Users
                    </Text>
                    <Text style={[styles.helperText, isDark && styles.textMutedDark]}>
                      Enter a GitHub Token (repo contents write) to push catalog_updates.json to main so all APK users receive new lessons automatically, or leave blank to export/share JSON.
                    </Text>
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={adminGithubToken}
                      onChangeText={setAdminGithubToken}
                      placeholder="GitHub Token (optional: ghp_...)"
                      placeholderTextColor="#94A3B8"
                      secureTextEntry
                    />
                    <TouchableOpacity
                      style={[styles.primaryBtn, isPublishing && { opacity: 0.7 }]}
                      onPress={handlePublishLive}
                      disabled={isPublishing}
                    >
                      <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>
                        {isPublishing ? 'Publishing...' : adminGithubToken ? 'Publish Live to GitHub' : 'Export / Share Update JSON'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}

              {activeTab === 'lessons' && (
                <>
                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                        {editingLessonId ? 'Edit Audio Lesson' : 'Add Audio Lesson (Durus)'}
                      </Text>
                      {editingLessonId && (
                        <TouchableOpacity onPress={resetLessonForm}>
                          <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 12 }}>Cancel Edit</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    <Text style={[styles.subLabel, isDark && styles.textMutedDark]}>Category</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                      {categories.map((c) => {
                        const sel = selectedCatId === c.id;
                        return (
                          <TouchableOpacity
                            key={c.id}
                            style={[styles.catPill, sel && styles.catPillActive]}
                            onPress={() => {
                              setSelectedCatId(c.id);
                              setSelectedSeriesId('');
                            }}
                          >
                            <Text style={[styles.catPillText, sel && { color: '#FFFFFF' }]}>
                              {language === 'am' ? c.name_am : c.name_en}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>

                    <Text style={[styles.subLabel, isDark && styles.textMutedDark]}>Series (Silsila)</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                      <TouchableOpacity
                        style={[styles.catPill, !selectedSeriesId && styles.catPillActive]}
                        onPress={() => setSelectedSeriesId('')}
                      >
                        <Text style={[styles.catPillText, !selectedSeriesId && { color: '#FFFFFF' }]}>Single Lesson</Text>
                      </TouchableOpacity>
                      {seriesInSelectedCat.map((s) => {
                        const sel = selectedSeriesId === s.id;
                        return (
                          <TouchableOpacity
                            key={s.id}
                            style={[styles.catPill, sel && styles.catPillActive]}
                            onPress={() => setSelectedSeriesId(s.id)}
                          >
                            <Text style={[styles.catPillText, sel && { color: '#FFFFFF' }]}>
                              {s.title_am || s.title_en}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>

                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={lessonTitle}
                      onChangeText={setLessonTitle}
                      placeholder="Lesson Title (Amharic / Arabic / English)"
                      placeholderTextColor="#94A3B8"
                    />
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TextInput
                        style={[styles.input, isDark && styles.inputDark, { flex: 1 }]}
                        value={lessonTeacher}
                        onChangeText={setLessonTeacher}
                        placeholder="Teacher (Ustaz / Shaykh)"
                        placeholderTextColor="#94A3B8"
                      />
                      <TextInput
                        style={[styles.input, isDark && styles.inputDark, { width: 80 }]}
                        value={lessonPart}
                        onChangeText={setLessonPart}
                        placeholder="Part #"
                        placeholderTextColor="#94A3B8"
                        keyboardType="number-pad"
                      />
                    </View>
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={lessonAudioUrl}
                      onChangeText={setLessonAudioUrl}
                      placeholder="Direct Audio URL (https://...mp3)"
                      placeholderTextColor="#94A3B8"
                      autoCapitalize="none"
                    />
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={lessonPdfUrl}
                      onChangeText={setLessonPdfUrl}
                      placeholder="Linked Matn / PDF URL (optional)"
                      placeholderTextColor="#94A3B8"
                      autoCapitalize="none"
                    />
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveLesson}>
                      <Ionicons name={editingLessonId ? 'save-outline' : 'add-circle-outline'} size={18} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>
                        {editingLessonId ? 'Save Lesson Changes' : 'Add Lesson'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      Manage & Test Lessons ({filteredLessons.length})
                    </Text>
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={lessonSearch}
                      onChangeText={setLessonSearch}
                      placeholder="Search lessons or teacher..."
                      placeholderTextColor="#94A3B8"
                    />
                    {filteredLessons.map((les) => (
                      <View key={les.id} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                        <TouchableOpacity style={styles.testPlayBtn} onPress={() => playLesson(les)}>
                          <Ionicons name="play" size={14} color="#FFFFFF" />
                        </TouchableOpacity>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.rowTitle, isDark && styles.textLight]} numberOfLines={1}>
                            {les.part ? `#${les.part} ` : ''}{les.title_am || les.title_en}
                          </Text>
                          <Text style={[styles.rowSub, isDark && styles.textMutedDark]} numberOfLines={1}>
                            {les.speaker || 'Shaykh'} • {les.categoryId}
                          </Text>
                        </View>
                        <TouchableOpacity style={styles.deleteIconBtn} onPress={() => startEditLesson(les)}>
                          <Ionicons name="create-outline" size={18} color="#0284C7" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.deleteIconBtn}
                          onPress={() =>
                            Alert.alert('Remove Lesson?', les.title_am || les.title_en, [
                              { text: 'Cancel', style: 'cancel' },
                              { text: 'Remove', style: 'destructive', onPress: () => adminRemoveLesson(les.id) },
                            ])
                          }
                        >
                          <Ionicons name="trash-outline" size={18} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {activeTab === 'series' && (
                <>
                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                        {editingSeriesId ? 'Edit Series (Silsila)' : 'Create New Series (Silsila)'}
                      </Text>
                      {editingSeriesId && (
                        <TouchableOpacity onPress={resetSeriesForm}>
                          <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 12 }}>Cancel</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                      {categories.map((c) => {
                        const sel = selectedCatId === c.id;
                        return (
                          <TouchableOpacity
                            key={c.id}
                            style={[styles.catPill, sel && styles.catPillActive]}
                            onPress={() => setSelectedCatId(c.id)}
                          >
                            <Text style={[styles.catPillText, sel && { color: '#FFFFFF' }]}>
                              {language === 'am' ? c.name_am : c.name_en}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={seriesTitle}
                      onChangeText={setSeriesTitle}
                      placeholder="Series / Kitab Title"
                      placeholderTextColor="#94A3B8"
                    />
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={seriesTeacher}
                      onChangeText={setSeriesTeacher}
                      placeholder="Teacher Name"
                      placeholderTextColor="#94A3B8"
                    />
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={seriesPdfUrl}
                      onChangeText={setSeriesPdfUrl}
                      placeholder="Linked Kitab PDF URL (optional)"
                      placeholderTextColor="#94A3B8"
                      autoCapitalize="none"
                    />
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveSeries}>
                      <Ionicons name={editingSeriesId ? 'save-outline' : 'add-circle-outline'} size={18} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>{editingSeriesId ? 'Save Series' : 'Create Series'}</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      Order Lessons Inside a Series
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                      {series.slice(0, 25).map((s) => {
                        const sel = orderingSeriesId === s.id;
                        return (
                          <TouchableOpacity
                            key={s.id}
                            style={[styles.catPill, sel && styles.catPillActive]}
                            onPress={() => setOrderingSeriesId(s.id)}
                          >
                            <Text style={[styles.catPillText, sel && { color: '#FFFFFF' }]}>
                              {s.title_am || s.title_en}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>

                    {orderingLessons.map((les, idx) => (
                      <View key={les.id} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                        <Text style={[styles.partBadge]}>{les.part || idx + 1}</Text>
                        <Text style={[styles.rowTitle, isDark && styles.textLight, { flex: 1 }]} numberOfLines={1}>
                          {les.title_am || les.title_en}
                        </Text>
                        <TouchableOpacity
                          style={styles.deleteIconBtn}
                          onPress={() => adminMoveLessonOrder(orderingSeriesId, les.id, 'up')}
                        >
                          <Ionicons name="arrow-up" size={16} color="#0D9488" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.deleteIconBtn}
                          onPress={() => adminMoveLessonOrder(orderingSeriesId, les.id, 'down')}
                        >
                          <Ionicons name="arrow-down" size={16} color="#0D9488" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      All Series ({series.length})
                    </Text>
                    {series.map((s) => (
                      <View key={s.id} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.rowTitle, isDark && styles.textLight]} numberOfLines={1}>
                            {s.title_am || s.title_en}
                          </Text>
                          <Text style={[styles.rowSub, isDark && styles.textMutedDark]}>
                            {s.categoryId} • {s.book_pdf_url ? 'PDF Linked' : 'No PDF'}
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.deleteIconBtn}
                          onPress={() => {
                            setEditingSeriesId(s.id);
                            setSelectedCatId(s.categoryId || 'cat_muhadara');
                            setSeriesTitle(s.title_am || s.title_en || '');
                            setSeriesTeacher(s.speaker || 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ');
                            setSeriesPdfUrl(s.book_pdf_url || '');
                          }}
                        >
                          <Ionicons name="create-outline" size={18} color="#0284C7" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.deleteIconBtn}
                          onPress={() =>
                            Alert.alert('Remove Series?', s.title_am || s.title_en, [
                              { text: 'Cancel', style: 'cancel' },
                              { text: 'Remove', style: 'destructive', onPress: () => adminRemoveSeries(s.id) },
                            ])
                          }
                        >
                          <Ionicons name="trash-outline" size={18} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {activeTab === 'categories' && (
                <>
                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                        {editingCatId ? 'Edit Category' : 'Add New Category'}
                      </Text>
                      {editingCatId && (
                        <TouchableOpacity onPress={resetCategoryForm}>
                          <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 12 }}>Cancel</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={catNameAm}
                      onChangeText={setCatNameAm}
                      placeholder="Category Name (Amharic / Arabic)"
                      placeholderTextColor="#94A3B8"
                    />
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={catNameEn}
                      onChangeText={setCatNameEn}
                      placeholder="Category Name (English)"
                      placeholderTextColor="#94A3B8"
                    />
                    <Text style={[styles.subLabel, isDark && styles.textMutedDark]}>Pick Icon</Text>
                    <View style={styles.pickerRow}>
                      {ICON_OPTIONS.map((ic) => (
                        <TouchableOpacity
                          key={ic}
                          style={[styles.iconChoice, catIcon === ic && styles.iconChoiceActive]}
                          onPress={() => setCatIcon(ic)}
                        >
                          <Ionicons name={ic} size={18} color={catIcon === ic ? '#FFFFFF' : '#0D9488'} />
                        </TouchableOpacity>
                      ))}
                    </View>
                    <Text style={[styles.subLabel, isDark && styles.textMutedDark]}>Pick Color</Text>
                    <View style={styles.pickerRow}>
                      {COLOR_OPTIONS.map((col) => (
                        <TouchableOpacity
                          key={col}
                          style={[styles.colorChoice, { backgroundColor: col }, catColor === col && styles.colorChoiceActive]}
                          onPress={() => setCatColor(col)}
                        />
                      ))}
                    </View>
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveCategory}>
                      <Ionicons name={editingCatId ? 'save-outline' : 'add-circle-outline'} size={18} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>{editingCatId ? 'Save Category' : 'Create Category'}</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      Manage Categories ({categories.length})
                    </Text>
                    {categories.map((cat) => (
                      <View key={cat.id} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                        <View style={[styles.catBadge, { backgroundColor: `${cat.color || '#0D9488'}20` }]}>
                          <Ionicons name={cat.icon || 'book'} size={16} color={cat.color || '#0D9488'} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.rowTitle, isDark && styles.textLight]}>{cat.name_am || cat.name_en}</Text>
                          <Text style={[styles.rowSub, isDark && styles.textMutedDark]}>{cat.name_en}</Text>
                        </View>
                        <TouchableOpacity
                          style={styles.deleteIconBtn}
                          onPress={() => {
                            setEditingCatId(cat.id);
                            setCatNameAm(cat.name_am || '');
                            setCatNameEn(cat.name_en || '');
                            setCatIcon(cat.icon || 'book');
                            setCatColor(cat.color || '#0D9488');
                          }}
                        >
                          <Ionicons name="create-outline" size={18} color="#0284C7" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.deleteIconBtn}
                          onPress={() =>
                            Alert.alert('Remove Category?', cat.name_en || cat.name_am, [
                              { text: 'Cancel', style: 'cancel' },
                              { text: 'Remove', style: 'destructive', onPress: () => adminRemoveCategory(cat.id) },
                            ])
                          }
                        >
                          <Ionicons name="trash-outline" size={18} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {activeTab === 'books' && (
                <>
                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>Add & Link PDF Book (Kitab)</Text>
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={pdfTitle}
                      onChangeText={setPdfTitle}
                      placeholder="Book / Mushaf Title"
                      placeholderTextColor="#94A3B8"
                    />
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={pdfUrl}
                      onChangeText={setPdfUrl}
                      placeholder="Direct PDF URL (https://...pdf)"
                      placeholderTextColor="#94A3B8"
                      autoCapitalize="none"
                    />
                    <Text style={[styles.subLabel, isDark && styles.textMutedDark]}>Link to Series (optional)</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                      <TouchableOpacity
                        style={[styles.catPill, !pdfLinkSeriesId && styles.catPillActive]}
                        onPress={() => setPdfLinkSeriesId('')}
                      >
                        <Text style={[styles.catPillText, !pdfLinkSeriesId && { color: '#FFFFFF' }]}>Standalone Book</Text>
                      </TouchableOpacity>
                      {series.slice(0, 20).map((s) => {
                        const sel = pdfLinkSeriesId === s.id;
                        return (
                          <TouchableOpacity
                            key={s.id}
                            style={[styles.catPill, sel && styles.catPillActive]}
                            onPress={() => setPdfLinkSeriesId(s.id)}
                          >
                            <Text style={[styles.catPillText, sel && { color: '#FFFFFF' }]}>
                              {s.title_am || s.title_en}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleAddPdf}>
                      <Ionicons name="document-attach-outline" size={18} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>Add & Link PDF Book</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      All PDF Books ({pdfs.length})
                    </Text>
                    {pdfs.slice(0, 50).map((pdf) => (
                      <View key={pdf.id} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                        <Ionicons name="document-text" size={20} color="#DC2626" />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.rowTitle, isDark && styles.textLight]} numberOfLines={1}>
                            {pdf.title_am || pdf.title_en}
                          </Text>
                          <Text style={[styles.rowSub, isDark && styles.textMutedDark]} numberOfLines={1}>
                            {pdf.categoryId} • {pdf.size_mb || 2} MB
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.deleteIconBtn}
                          onPress={() =>
                            Alert.alert('Remove PDF?', pdf.title_am || pdf.title_en, [
                              { text: 'Cancel', style: 'cancel' },
                              { text: 'Remove', style: 'destructive', onPress: () => adminRemovePdf(pdf.id) },
                            ])
                          }
                        >
                          <Ionicons name="trash-outline" size={18} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {activeTab === 'quality' && (
                <>
                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>Catalog Quality Check</Text>
                    <Text style={[styles.helperText, isDark && styles.textMutedDark]}>
                      Duplicate titles: {qualityReport.duplicates.length} • Missing/broken audio URLs: {qualityReport.badAudio.length} • Standalone lessons (no series): {qualityReport.unlinkedCount}
                    </Text>
                  </View>

                  {qualityReport.duplicates.length > 0 && (
                    <View style={[styles.card, isDark && styles.cardDark]}>
                      <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                        Duplicate Titles ({qualityReport.duplicates.length})
                      </Text>
                      {qualityReport.duplicates.map(({ duplicate }) => (
                        <View key={duplicate.id} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.rowTitle, isDark && styles.textLight]} numberOfLines={1}>
                              {duplicate.title_am || duplicate.title_en}
                            </Text>
                            <Text style={[styles.rowSub, isDark && styles.textMutedDark]}>{duplicate.id}</Text>
                          </View>
                          <TouchableOpacity style={styles.deleteIconBtn} onPress={() => startEditLesson(duplicate)}>
                            <Ionicons name="create-outline" size={18} color="#0284C7" />
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.deleteIconBtn} onPress={() => adminRemoveLesson(duplicate.id)}>
                            <Ionicons name="trash-outline" size={18} color="#EF4444" />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}

                  {qualityReport.badAudio.length > 0 && (
                    <View style={[styles.card, isDark && styles.cardDark]}>
                      <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                        Broken / Missing Audio ({qualityReport.badAudio.length})
                      </Text>
                      {qualityReport.badAudio.map((les) => (
                        <View key={les.id} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.rowTitle, isDark && styles.textLight]} numberOfLines={1}>
                              {les.title_am || les.title_en}
                            </Text>
                            <Text style={[styles.rowSub, isDark && styles.textMutedDark]}>No valid HTTP audio URL</Text>
                          </View>
                          <TouchableOpacity style={styles.deleteIconBtn} onPress={() => startEditLesson(les)}>
                            <Ionicons name="create-outline" size={18} color="#0284C7" />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}

                  {qualityReport.duplicates.length === 0 && qualityReport.badAudio.length === 0 && (
                    <View style={[styles.card, isDark && styles.cardDark, { alignItems: 'center' }]}>
                      <Ionicons name="checkmark-circle" size={44} color="#0D9488" />
                      <Text style={[styles.sectionTitle, isDark && styles.textLight, { marginTop: 8 }]}>
                        All Audio Links & Titles Look Clean!
                      </Text>
                    </View>
                  )}
                </>
              )}

              {activeTab === 'users' && (
                <>
                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      Change Admin Passcode
                    </Text>
                    <View style={[styles.passInputWrap, isDark && styles.passInputWrapDark]}>
                      <Ionicons name="lock-closed-outline" size={18} color="#0D9488" />
                      <TextInput
                        style={[styles.passInputField, isDark && styles.textLight]}
                        value={currAdminPin}
                        onChangeText={setCurrAdminPin}
                        placeholder="Current Admin Passcode"
                        placeholderTextColor="#94A3B8"
                        autoCapitalize="none"
                        autoCorrect={false}
                        secureTextEntry={!showChangeAdminPin}
                      />
                      <TouchableOpacity onPress={() => setShowChangeAdminPin((p) => !p)} style={{ padding: 6 }}>
                        <Ionicons name={showChangeAdminPin ? 'eye-off-outline' : 'eye-outline'} size={19} color="#64748B" />
                      </TouchableOpacity>
                    </View>
                    <View style={[styles.passInputWrap, isDark && styles.passInputWrapDark, { marginTop: 10 }]}>
                      <Ionicons name="key-outline" size={18} color="#0D9488" />
                      <TextInput
                        style={[styles.passInputField, isDark && styles.textLight]}
                        value={newAdminPin}
                        onChangeText={setNewAdminPin}
                        placeholder="New Admin Passcode (min 4 chars)"
                        placeholderTextColor="#94A3B8"
                        autoCapitalize="none"
                        autoCorrect={false}
                        secureTextEntry={!showChangeAdminPin}
                      />
                    </View>
                    <TouchableOpacity
                      style={styles.primaryBtn}
                      onPress={() => {
                        const res = adminChangePasscode(currAdminPin, newAdminPin);
                        if (res?.ok) {
                          setCurrAdminPin('');
                          setNewAdminPin('');
                          Alert.alert('Passcode Updated', 'Your Admin passcode has been changed.');
                        } else {
                          Alert.alert('Error', res?.error || 'Could not change passcode.');
                        }
                      }}
                    >
                      <Ionicons name="key-outline" size={18} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>Save New Admin Passcode</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      Role-Based Access Control (RBAC)
                    </Text>
                    <Text style={[styles.helperText, isDark && styles.textMutedDark]}>
                      {currentUserRole === 'super_admin'
                        ? 'You are signed in as Super Admin (Owner). You can grant or revoke Admin access for other users.'
                        : 'You are signed in as Admin. Only the Super Admin (Owner) can grant or revoke Admin roles.'}
                    </Text>
                    {currentUserRole === 'super_admin' && (
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TextInput
                          style={[styles.input, isDark && styles.inputDark, { flex: 1, marginBottom: 0 }]}
                          value={newAdminInput}
                          onChangeText={setNewAdminInput}
                          placeholder="User email or phone..."
                          placeholderTextColor="#94A3B8"
                          autoCapitalize="none"
                        />
                        <TouchableOpacity
                          style={[styles.primaryBtn, { width: 'auto', paddingHorizontal: 14, marginTop: 0 }]}
                          onPress={() => {
                            if (!newAdminInput.trim()) return;
                            adminGrantAccess(newAdminInput.trim());
                            setNewAdminInput('');
                            Alert.alert('Admin Granted', 'User now has Admin access.');
                          }}
                        >
                          <Text style={styles.primaryBtnText}>Grant</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    {(adminAuthorizedList || []).map((idStr) => {
                      const isOwnerEntry = idStr === 'abdilkerimjuhar@gmail.com' || idStr === '0982580952';
                      return (
                        <View key={idStr} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                          <Ionicons name="shield-checkmark" size={16} color={isOwnerEntry ? '#D97706' : '#0D9488'} />
                          <Text style={[styles.rowTitle, isDark && styles.textLight, { flex: 1 }]}>
                            {idStr} {isOwnerEntry ? '(Super Admin)' : '(Admin)'}
                          </Text>
                          {currentUserRole === 'super_admin' && !isOwnerEntry && (
                            <TouchableOpacity onPress={() => adminRevokeAccess(idStr)} style={styles.deleteIconBtn}>
                              <Ionicons name="close-circle-outline" size={18} color="#EF4444" />
                            </TouchableOpacity>
                          )}
                        </View>
                      );
                    })}
                  </View>

                  {cloudUsers && (
                    <View style={[styles.card, isDark && styles.cardDark]}>
                      <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                        Cloud Active Devices ({cloudUsers.length})
                      </Text>
                      {cloudUsers.map((cu, idx) => (
                        <View key={cu.device_id || idx} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.rowTitle, isDark && styles.textLight]}>
                              {cu.user_name || 'Student'} ({cu.app_version || '1.0.6'})
                            </Text>
                            <Text style={[styles.rowSub, isDark && styles.textMutedDark]}>
                              {cu.contact} • {cu.total_minutes || 0}m • {cu.completed_lessons || 0} lessons
                            </Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      Local Device Accounts ({registeredUsers.length})
                    </Text>
                    <Text style={[styles.helperText, isDark && styles.textMutedDark]}>
                      Manage student accounts, study XP, progress, and Admin privileges.
                    </Text>
                    {registeredUsers.length === 0 ? (
                      <Text style={[styles.helperText, isDark && styles.textMutedDark]}>
                        No registered accounts yet (currently using Guest Student mode).
                      </Text>
                    ) : (
                      registeredUsers.map((u) => {
                        const ident = String(u.email || u.phone || '').toLowerCase();
                        const isAdm = ident && (adminAuthorizedList || []).includes(ident);
                        return (
                          <View key={u.id} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.rowTitle, isDark && styles.textLight]}>
                                {u.name} {isAdm ? '🛡️' : ''}
                              </Text>
                              <Text style={[styles.rowSub, isDark && styles.textMutedDark]}>
                                {u.email || u.phone || u.id} • {u.xp} XP • {u.totalMinutes}m • {u.completedCount} lessons
                              </Text>
                            </View>
                            {Boolean(ident) && currentUserRole === 'super_admin' && (
                              <TouchableOpacity
                                style={styles.deleteIconBtn}
                                onPress={() => (isAdm ? adminRevokeAccess(ident) : adminGrantAccess(ident))}
                              >
                                <Ionicons
                                  name={isAdm ? 'shield-checkmark' : 'shield-outline'}
                                  size={18}
                                  color={isAdm ? '#0D9488' : '#64748B'}
                                />
                              </TouchableOpacity>
                            )}
                            <TouchableOpacity
                              style={styles.deleteIconBtn}
                              onPress={async () => {
                                await adminResetRegisteredUser(u.id);
                                setUsersRefreshTick((x) => x + 1);
                              }}
                            >
                              <Ionicons name="refresh-outline" size={18} color="#F59E0B" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.deleteIconBtn}
                              onPress={() =>
                                Alert.alert('Delete User?', u.name, [
                                  { text: 'Cancel', style: 'cancel' },
                                  {
                                    text: 'Delete',
                                    style: 'destructive',
                                    onPress: async () => {
                                      await adminDeleteRegisteredUser(u.id);
                                      setUsersRefreshTick((x) => x + 1);
                                    },
                                  },
                                ])
                              }
                            >
                              <Ionicons name="trash-outline" size={18} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        );
                      })
                    )}
                  </View>
                </>
              )}
            </ScrollView>
          </>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  rootDark: { backgroundColor: '#0F172A' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerDark: { backgroundColor: '#1E293B', borderBottomColor: '#334155' },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  headerSub: { fontSize: 12, color: '#64748B' },
  lockBtn: { padding: 8, backgroundColor: '#CCFBF1', borderRadius: 10 },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  roleBadgeSuper: { backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#F59E0B' },
  roleBadgeAdmin: { backgroundColor: '#CCFBF1', borderWidth: 1, borderColor: '#0D9488' },
  roleBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  roleBadgeTextSuper: { color: '#B45309' },
  roleBadgeTextAdmin: { color: '#0F766E' },
  forgotBtn: { marginTop: 12, paddingVertical: 6 },
  forgotBtnText: { color: '#0D9488', fontSize: 13, fontWeight: '700' },
  recoverBox: {
    width: '100%',
    marginTop: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  recoverBoxDark: { backgroundColor: '#0F172A', borderColor: '#334155' },
  recoverHint: { fontSize: 12, color: '#475569', marginBottom: 8, fontWeight: '600' },
  textLight: { color: '#F8FAFC' },
  textMutedDark: { color: '#94A3B8' },
  lockContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  lockCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 8,
  },
  lockCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  lockIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: '#0D9488',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  lockTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A', marginBottom: 6 },
  lockDesc: { fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 18, lineHeight: 19 },
  passInputWrap: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 14,
  },
  passInputWrapDark: {
    backgroundColor: '#0F172A',
    borderColor: '#334155',
  },
  passInputField: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
    paddingVertical: 10,
  },
  tabWrap: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  tabRowDark: { backgroundColor: '#1E293B', borderBottomColor: '#334155' },
  tabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  tabChipActive: { backgroundColor: '#0D9488' },
  tabChipText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  tabChipTextActive: { color: '#FFFFFF' },
  scrollContent: { padding: 14, gap: 14, paddingBottom: 36 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statIcon: { padding: 8, borderRadius: 10, marginBottom: 8 },
  statVal: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  statLabel: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardDark: { backgroundColor: '#1E293B', borderColor: '#334155' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 15.5, fontWeight: '800', color: '#0F172A', marginBottom: 8 },
  helperText: { fontSize: 12.5, color: '#64748B', marginBottom: 12, lineHeight: 18 },
  subLabel: { fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 6, marginTop: 4 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 10,
  },
  inputDark: { backgroundColor: '#0F172A', borderColor: '#334155', color: '#F8FAFC' },
  primaryBtn: {
    width: '100%',
    backgroundColor: '#0D9488',
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    marginRight: 8,
  },
  catPillActive: { backgroundColor: '#0D9488' },
  catPillText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rowItemDark: { borderBottomColor: '#334155' },
  rowTitle: { fontSize: 13.5, fontWeight: '700', color: '#0F172A' },
  rowSub: { fontSize: 11.5, color: '#64748B', marginTop: 2 },
  deleteIconBtn: { padding: 6 },
  testPlayBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#0D9488',
    alignItems: 'center',
    justifyContent: 'center',
  },
  partBadge: {
    minWidth: 26,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '800',
    color: '#0F766E',
    backgroundColor: '#CCFBF1',
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  catBadge: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pickerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  iconChoice: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  iconChoiceActive: { backgroundColor: '#0D9488', borderColor: '#0D9488' },
  colorChoice: { width: 28, height: 28, borderRadius: 14 },
  colorChoiceActive: { borderWidth: 3, borderColor: '#0F172A' },
});

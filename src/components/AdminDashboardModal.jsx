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
    adminRemoveCategory,
    adminAddSeries,
    adminAddLesson,
    adminRemoveLesson,
    getAdminUsersList,
    adminDeleteRegisteredUser,
    adminResetRegisteredUser,
    buildAdminCatalogPayload,
    syncWithTelegram,
  } = useApp();

  const isDark = theme === 'dark';
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'content' | 'categories' | 'users'
  const [usersRefreshTick, setUsersRefreshTick] = useState(0);

  // Add Category Form
  const [catNameAm, setCatNameAm] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catIcon, setCatIcon] = useState('book');
  const [catColor, setCatColor] = useState('#0D9488');

  // Add Series Form
  const [selectedCatId, setSelectedCatId] = useState(categories?.[0]?.id || 'cat_muhadara');
  const [seriesTitle, setSeriesTitle] = useState('');

  // Add Lesson Form
  const [selectedSeriesId, setSelectedSeriesId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonAudioUrl, setLessonAudioUrl] = useState('');
  const [lessonPdfUrl, setLessonPdfUrl] = useState('');
  const [lessonSearch, setLessonSearch] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);

  const registeredUsers = useMemo(() => {
    void usersRefreshTick;
    return getAdminUsersList ? getAdminUsersList() : [];
  }, [getAdminUsersList, usersRefreshTick]);

  const filteredLessons = useMemo(() => {
    const q = lessonSearch.trim().toLowerCase();
    return (lessons || [])
      .filter((l) => !selectedCatId || l.categoryId === selectedCatId)
      .filter((l) => {
        if (!q) return true;
        return (
          String(l.title_am || '').toLowerCase().includes(q) ||
          String(l.title_en || '').toLowerCase().includes(q) ||
          String(l.title_ar || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [lessons, selectedCatId, lessonSearch]);

  if (!isAdminDashboardVisible) return null;

  const handleUnlock = () => {
    if (pinInput.trim() === ADMIN_PASSCODE) {
      setUnlocked(true);
      setPinInput('');
    } else {
      Alert.alert(
        language === 'am' ? 'የተሳሳተ ኮድ' : 'Invalid Passcode',
        language === 'am' ? 'ትክክለኛውን የአድሚን ኮድ ያስገቡ (2026)' : 'Please enter the admin passcode (default: 2026).'
      );
    }
  };

  const handleAddCategory = () => {
    if (!catNameAm.trim() && !catNameEn.trim()) {
      Alert.alert('Required', 'Enter at least one category name.');
      return;
    }
    const created = adminAddCategory({
      name_am: catNameAm.trim() || catNameEn.trim(),
      name_ar: catNameAm.trim() || catNameEn.trim(),
      name_en: catNameEn.trim() || catNameAm.trim(),
      icon: catIcon,
      color: catColor,
    });
    setCatNameAm('');
    setCatNameEn('');
    setSelectedCatId(created.id);
    Alert.alert('Category Added', `${created.name_en} is now live in the Library.`);
  };

  const handleAddSeries = () => {
    if (!seriesTitle.trim()) {
      Alert.alert('Required', 'Enter a series / kitab title.');
      return;
    }
    const created = adminAddSeries({
      categoryId: selectedCatId,
      title_am: seriesTitle.trim(),
      title_ar: seriesTitle.trim(),
      title_en: seriesTitle.trim(),
    });
    setSeriesTitle('');
    setSelectedSeriesId(created.id);
    Alert.alert('Series Created', `${created.title_en} added.`);
  };

  const handleAddLesson = () => {
    if (!lessonTitle.trim() || !lessonAudioUrl.trim()) {
      Alert.alert('Required', 'Enter both lesson title and direct audio URL.');
      return;
    }
    adminAddLesson({
      categoryId: selectedCatId,
      seriesId: selectedSeriesId || null,
      title_am: lessonTitle.trim(),
      title_ar: lessonTitle.trim(),
      title_en: lessonTitle.trim(),
      audio_url: lessonAudioUrl.trim(),
      book_pdf_url: lessonPdfUrl.trim() || null,
    });
    setLessonTitle('');
    setLessonAudioUrl('');
    setLessonPdfUrl('');
    Alert.alert('Lesson Added', 'Lesson added immediately. Publish live to push to all users!');
  };

  const handlePublishLive = async () => {
    const payload = buildAdminCatalogPayload();
    const jsonStr = JSON.stringify(payload, null, 2);

    if (!adminGithubToken.trim()) {
      await Share.share({
        message: jsonStr,
        title: 'catalog_updates.json',
      });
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

      // UTF-8 safe base64 encode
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
            <Text style={[styles.headerTitle, isDark && styles.textLight]}>Admin Control Center</Text>
            <Text style={[styles.headerSub, isDark && styles.textMutedDark]}>
              Manage categories, lessons, live updates & users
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
            <View style={[styles.lockCard, isDark && styles.cardDark]}>
              <View style={styles.lockIconCircle}>
                <Ionicons name="shield-checkmark" size={34} color="#0D9488" />
              </View>
              <Text style={[styles.lockTitle, isDark && styles.textLight]}>Admin Verification</Text>
              <Text style={[styles.lockDesc, isDark && styles.textMutedDark]}>
                Enter Admin Passcode (2026) to manage categories, audio lessons, and users.
              </Text>
              <TextInput
                style={[styles.input, isDark && styles.inputDark, { width: '100%', textAlign: 'center', fontSize: 18, letterSpacing: 6 }]}
                value={pinInput}
                onChangeText={setPinInput}
                placeholder="••••"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                secureTextEntry
                maxLength={8}
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleUnlock}>
                <Ionicons name="lock-open-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Unlock Admin Panel</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            {/* Admin Tab Bar */}
            <View style={[styles.tabRow, isDark && styles.tabRowDark]}>
              {[
                { key: 'overview', label: 'Overview', icon: 'stats-chart' },
                { key: 'content', label: 'Lessons', icon: 'musical-notes' },
                { key: 'categories', label: 'Categories', icon: 'grid' },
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
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
              {activeTab === 'overview' && (
                <>
                  <View style={styles.statsGrid}>
                    {[
                      { label: 'Users', val: registeredUsers.length + 1, icon: 'people', color: '#0284C7' },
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
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      Publish Live Updates to All Users
                    </Text>
                    <Text style={[styles.helperText, isDark && styles.textMutedDark]}>
                      Enter a GitHub Token (repo contents write) to push catalog_updates.json directly to main so all APK users receive new lessons automatically, or leave blank to export/share JSON.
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

              {activeTab === 'content' && (
                <>
                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>Select Category</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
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

                    <Text style={[styles.subLabel, isDark && styles.textMutedDark]}>Optional: Create New Series Here</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TextInput
                        style={[styles.input, isDark && styles.inputDark, { flex: 1, marginBottom: 0 }]}
                        value={seriesTitle}
                        onChangeText={setSeriesTitle}
                        placeholder="New series / Kitab title..."
                        placeholderTextColor="#94A3B8"
                      />
                      <TouchableOpacity style={styles.smallAddBtn} onPress={handleAddSeries}>
                        <Ionicons name="add" size={20} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>Add New Lesson</Text>
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={lessonTitle}
                      onChangeText={setLessonTitle}
                      placeholder="Lesson Title (Amharic / Arabic / English)"
                      placeholderTextColor="#94A3B8"
                    />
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
                      placeholder="Optional PDF URL (https://...pdf)"
                      placeholderTextColor="#94A3B8"
                      autoCapitalize="none"
                    />
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleAddLesson}>
                      <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>Add Lesson to Category</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      Manage Lessons ({filteredLessons.length})
                    </Text>
                    <TextInput
                      style={[styles.input, isDark && styles.inputDark]}
                      value={lessonSearch}
                      onChangeText={setLessonSearch}
                      placeholder="Search lessons in this category..."
                      placeholderTextColor="#94A3B8"
                    />
                    {filteredLessons.map((les) => (
                      <View key={les.id} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.rowTitle, isDark && styles.textLight]} numberOfLines={1}>
                            {les.title_am || les.title_en}
                          </Text>
                          <Text style={[styles.rowSub, isDark && styles.textMutedDark]} numberOfLines={1}>
                            {les.categoryId} • {les.id}
                          </Text>
                        </View>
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

              {activeTab === 'categories' && (
                <>
                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>Add New Category</Text>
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
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleAddCategory}>
                      <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>Create Category</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.card, isDark && styles.cardDark]}>
                    <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                      All Categories ({categories.length})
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

              {activeTab === 'users' && (
                <View style={[styles.card, isDark && styles.cardDark]}>
                  <Text style={[styles.sectionTitle, isDark && styles.textLight]}>
                    Registered Users ({registeredUsers.length})
                  </Text>
                  <Text style={[styles.helperText, isDark && styles.textMutedDark]}>
                    Manage student accounts, study XP, and progress on this device.
                  </Text>
                  {registeredUsers.length === 0 ? (
                    <Text style={[styles.helperText, isDark && styles.textMutedDark]}>
                      No registered accounts yet (currently using Guest Student mode).
                    </Text>
                  ) : (
                    registeredUsers.map((u) => (
                      <View key={u.id} style={[styles.rowItem, isDark && styles.rowItemDark]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.rowTitle, isDark && styles.textLight]}>{u.name}</Text>
                          <Text style={[styles.rowSub, isDark && styles.textMutedDark]}>
                            {u.email || u.phone || u.id} • {u.xp} XP • {u.totalMinutes}m • {u.completedCount} lessons
                          </Text>
                        </View>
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
                    ))
                  )}
                </View>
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
  textLight: { color: '#F8FAFC' },
  textMutedDark: { color: '#94A3B8' },
  lockContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  lockCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    elevation: 6,
  },
  lockIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  lockTitle: { fontSize: 19, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  lockDesc: { fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 16 },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tabRowDark: { backgroundColor: '#1E293B', borderBottomColor: '#334155' },
  tabChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  tabChipActive: { backgroundColor: '#0D9488' },
  tabChipText: { fontSize: 11.5, fontWeight: '700', color: '#475569' },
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
  smallAddBtn: {
    backgroundColor: '#0D9488',
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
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
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rowItemDark: { borderBottomColor: '#334155' },
  rowTitle: { fontSize: 13.5, fontWeight: '700', color: '#0F172A' },
  rowSub: { fontSize: 11.5, color: '#64748B', marginTop: 2 },
  deleteIconBtn: { padding: 8 },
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

import React, { useMemo, useState } from 'react';
import {
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { toLocalDateKey, shiftDateKey } from '../utils/offlineAuth';

const HELP_ITEMS = [
  {
    q: 'How do I download lessons & PDFs offline?',
    q_am: 'ደርሶችንና PDF ኪታቦችን ያለ ኢንተርኔት እንዴት ማውረድ እችላለሁ?',
    a: 'Tap the download icon on any lesson or PDF. Once saved, it plays anytime without internet from the Downloads tab.',
  },
  {
    q: 'How do I save audio outside the app to my phone?',
    q_am: 'ድምፁን ከመተግበሪያው ውጭ ወደ ስልኬ ማውረድ እችላለሁ?',
    a: 'Open the audio player or Downloads tab and tap the Share/Save Audio button to save to Files/Downloads or share.',
  },
  {
    q: 'How does Quran Mushaf Hifz & Page-by-Page mode work?',
    q_am: 'የቁርኣን ሙስሐፍ Hifz እና ገጽ-በ-ገጽ ንባብ እንዴት ይሰራል?',
    a: 'Inside Quran Mushaf, switch between Traditional Page-by-Page (1–604) or Surah Mode, and toggle Hifz Mode to blur/reveal verses while memorizing.',
  },
  {
    q: 'How do new ongoing lessons appear?',
    q_am: 'አዳዲስ የሚቀሩ ደርሶች እንዴት ይገባሉ?',
    a: 'The app automatically checks for new lessons on startup and whenever you return to the app.',
  },
];

export const UserDashboardModal = () => {
  const {
    isUserDashboardVisible,
    setIsUserDashboardVisible,
    theme,
    language,
    isRTL,
    user,
    userXP,
    getStudentRank,
    listeningStats,
    completedLessonIds,
    downloadedIds,
    savedPdfNames,
    categories,
    series,
    getCategoryProgress,
    getSeriesProgress,
    achievementsList,
    unlockedAchievementIds,
    customGoals,
    addCustomGoal,
    incrementGoalProgress,
    toggleGoalComplete,
    deleteCustomGoal,
    studyReminders,
    updateStudyReminder,
    setIsQuranMushafVisible,
  } = useApp();

  const isDark = theme === 'dark';
  const [showAllGoals, setShowAllGoals] = useState(false);
  const [showAllAchievements, setShowAllAchievements] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('1');
  const [isAddingGoal, setIsAddingGoal] = useState(false);
  const [selectedHeatmapDay, setSelectedHeatmapDay] = useState(null);
  const [expandedHelpIdx, setExpandedHelpIdx] = useState(0);

  const rank = getStudentRank();

  // Build 16 weeks (112 days) GitHub-style activity heatmap
  const heatmapWeeks = useMemo(() => {
    const todayKey = toLocalDateKey();
    const map = listeningStats?.dailyMinutesMap || {};
    const activeSet = new Set(listeningStats?.activeDates || []);
    const weeks = [];
    const totalDays = 16 * 7;
    const startDelta = -(totalDays - 1);

    let currentWeek = [];
    for (let i = 0; i < totalDays; i++) {
      const dateKey = shiftDateKey(todayKey, startDelta + i);
      const mins = Number(map[dateKey] || (activeSet.has(dateKey) ? 5 : 0));
      let level = 0;
      if (mins >= 45) level = 4;
      else if (mins >= 25) level = 3;
      else if (mins >= 10) level = 2;
      else if (mins > 0) level = 1;
      currentWeek.push({ dateKey, mins, level });
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }
    return weeks;
  }, [listeningStats]);

  const completedSeriesList = useMemo(
    () => (series || []).filter((s) => getSeriesProgress(s.id).percentage >= 100),
    [series, getSeriesProgress]
  );

  if (!isUserDashboardVisible) return null;

  const dailyGoalMins = user?.dailyGoalMinutes || 30;
  const todayMins = listeningStats?.todayMinutes || 0;
  const todayPct = Math.min(100, Math.round((todayMins / Math.max(1, dailyGoalMins)) * 100));

  const visibleGoals = showAllGoals ? customGoals : (customGoals || []).slice(0, 3);
  const visibleAchievements = showAllAchievements
    ? achievementsList
    : (achievementsList || []).slice(0, 4);

  const handleCreateGoal = () => {
    if (!newGoalTitle.trim()) return;
    addCustomGoal({
      title: newGoalTitle.trim(),
      target: Math.max(1, Number(newGoalTarget) || 1),
      unit: 'step',
    });
    setNewGoalTitle('');
    setNewGoalTarget('1');
    setIsAddingGoal(false);
  };

  const getHeatColor = (level) => {
    if (level === 4) return '#115E59';
    if (level === 3) return '#0D9488';
    if (level === 2) return '#2DD4BF';
    if (level === 1) return '#99F6E4';
    return isDark ? '#1E293B' : '#E2E8F0';
  };

  return (
    <Modal visible={isUserDashboardVisible} animationType="slide" onRequestClose={() => setIsUserDashboardVisible(false)}>
      <SafeAreaView style={[styles.root, isDark && styles.rootDark]} edges={['top', 'left', 'right', 'bottom']}>
        {/* Header */}
        <View style={[styles.header, isDark && styles.headerDark, isRTL && styles.rtlRow]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setIsUserDashboardVisible(false)}>
            <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={22} color={isDark ? '#F8FAFC' : '#0F172A'} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, isDark && styles.textLight]}>
              {language === 'am' ? 'የተማሪ ዳሽቦርድ' : language === 'ar' ? 'لوحة إنجاز الطالب' : 'Student Dashboard'}
            </Text>
            <Text style={[styles.headerSub, isDark && styles.textMutedDark]}>
              {user?.name} • {rank?.title_en || 'Student'} ({userXP} XP)
            </Text>
          </View>
          <TouchableOpacity
            style={styles.quranQuickBtn}
            onPress={() => {
              setIsUserDashboardVisible(false);
              setIsQuranMushafVisible(true);
            }}
          >
            <Ionicons name="book-outline" size={16} color="#0D9488" />
            <Text style={styles.quranQuickText}>Quran</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Highlights */}
          <Text style={[styles.sectionHeader, isDark && styles.textLight]}>
            {language === 'am' ? 'ዋና ዋና ማጠቃለያ (Highlights)' : language === 'ar' ? 'أبرز الإنجازات' : 'Highlights'}
          </Text>
          <View style={styles.highlightsGrid}>
            {[
              { label: 'Streak', value: `${listeningStats?.streakDays || 0}d`, icon: 'flame', color: '#F97316' },
              { label: 'Study Time', value: `${listeningStats?.totalMinutes || 0}m`, icon: 'time', color: '#0284C7' },
              { label: 'Completed', value: completedLessonIds.size, icon: 'checkmark-done', color: '#0D9488' },
              { label: 'Offline Saved', value: downloadedIds.size + savedPdfNames.size, icon: 'cloud-done', color: '#7C3AED' },
            ].map((h) => (
              <View key={h.label} style={[styles.highlightCard, isDark && styles.cardDark]}>
                <View style={[styles.highlightIcon, { backgroundColor: `${h.color}18` }]}>
                  <Ionicons name={h.icon} size={18} color={h.color} />
                </View>
                <Text style={[styles.highlightVal, isDark && styles.textLight]}>{h.value}</Text>
                <Text style={[styles.highlightLabel, isDark && styles.textMutedDark]}>{h.label}</Text>
              </View>
            ))}
          </View>

          {/* GitHub-Style Activity Graph */}
          <View style={[styles.card, isDark && styles.cardDark]}>
            <View style={[styles.rowBetween, isRTL && styles.rtlRow]}>
              <Text style={[styles.cardTitle, isDark && styles.textLight]}>
                {language === 'am' ? 'የጥናት እንቅስቃሴ (Activity Graph)' : 'Study Activity Graph (16 Weeks)'}
              </Text>
              <Text style={styles.accentBadge}>{(listeningStats?.activeDates || []).length} active days</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {heatmapWeeks.map((week, wIdx) => (
                  <View key={wIdx} style={{ gap: 4 }}>
                    {week.map((day) => (
                      <TouchableOpacity
                        key={day.dateKey}
                        onPress={() => setSelectedHeatmapDay(day)}
                        style={[
                          styles.heatCell,
                          { backgroundColor: getHeatColor(day.level) },
                          selectedHeatmapDay?.dateKey === day.dateKey && styles.heatCellSelected,
                        ]}
                      />
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>
            <View style={[styles.rowBetween, { marginTop: 10 }]}>
              <Text style={[styles.smallMeta, isDark && styles.textMutedDark]}>
                {selectedHeatmapDay
                  ? `${selectedHeatmapDay.dateKey}: ${selectedHeatmapDay.mins} min studied`
                  : 'Tap any square to inspect daily minutes'}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Text style={[styles.smallMeta, isDark && styles.textMutedDark]}>Less</Text>
                {[0, 1, 2, 3, 4].map((lv) => (
                  <View key={lv} style={[styles.heatLegendCell, { backgroundColor: getHeatColor(lv) }]} />
                ))}
                <Text style={[styles.smallMeta, isDark && styles.textMutedDark]}>More</Text>
              </View>
            </View>
          </View>

          {/* Today's Goals + See All + Start New Goal */}
          <View style={[styles.card, isDark && styles.cardDark]}>
            <View style={[styles.rowBetween, isRTL && styles.rtlRow]}>
              <Text style={[styles.cardTitle, isDark && styles.textLight]}>
                {language === 'am' ? 'የዛሬ ግቦች (Today’s Goals)' : "Today's Goals"}
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity onPress={() => setShowAllGoals((p) => !p)}>
                  <Text style={styles.linkText}>{showAllGoals ? 'Show Less' : `See All (${customGoals.length})`}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setIsAddingGoal((p) => !p)}>
                  <Text style={styles.linkText}>+ Start New Goal</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Daily Minutes Bar */}
            <View style={styles.dailyGoalBox}>
              <View style={styles.rowBetween}>
                <Text style={[styles.smallMeta, isDark && styles.textLight]}>
                  Daily Study Target: {todayMins} / {dailyGoalMins} min
                </Text>
                <Text style={[styles.smallMeta, { color: '#0D9488', fontWeight: '800' }]}>{todayPct}%</Text>
              </View>
              <View style={[styles.progressTrack, isDark && styles.progressTrackDark]}>
                <View style={[styles.progressFill, { width: `${todayPct}%` }]} />
              </View>
            </View>

            {isAddingGoal && (
              <View style={[styles.newGoalForm, isDark && styles.newGoalFormDark]}>
                <TextInput
                  style={[styles.input, isDark && styles.inputDark]}
                  value={newGoalTitle}
                  onChangeText={setNewGoalTitle}
                  placeholder="New goal (e.g., Memorize Surah Al-Mulk)"
                  placeholderTextColor="#94A3B8"
                />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    style={[styles.input, isDark && styles.inputDark, { width: 90, marginBottom: 0 }]}
                    value={newGoalTarget}
                    onChangeText={setNewGoalTarget}
                    keyboardType="number-pad"
                    placeholder="Target"
                    placeholderTextColor="#94A3B8"
                  />
                  <TouchableOpacity style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]} onPress={handleCreateGoal}>
                    <Text style={styles.primaryBtnText}>Start Goal</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {visibleGoals.map((goal) => (
              <View key={goal.id} style={[styles.goalRow, isDark && styles.rowDark]}>
                <TouchableOpacity onPress={() => toggleGoalComplete(goal.id)}>
                  <Ionicons
                    name={goal.completed ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={goal.completed ? '#0D9488' : '#94A3B8'}
                  />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.goalTitle,
                      isDark && styles.textLight,
                      goal.completed && styles.goalTitleDone,
                    ]}
                  >
                    {language === 'am' ? goal.title_am : language === 'ar' ? goal.title_ar : goal.title_en}
                  </Text>
                  <Text style={[styles.smallMeta, isDark && styles.textMutedDark]}>
                    Progress: {goal.progress || 0} / {goal.target} {goal.unit}
                  </Text>
                </View>
                <TouchableOpacity style={styles.stepBtn} onPress={() => incrementGoalProgress(goal.id, 1)}>
                  <Text style={styles.stepBtnText}>+1</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteCustomGoal(goal.id)} style={{ padding: 4 }}>
                  <Ionicons name="close" size={16} color="#94A3B8" />
                </TouchableOpacity>
              </View>
            ))}
          </View>

          {/* Progress All Categories */}
          <View style={[styles.card, isDark && styles.cardDark]}>
            <Text style={[styles.cardTitle, isDark && styles.textLight]}>
              {language === 'am' ? 'የሁሉም ዘርፎች እድገት' : 'Progress Across All Categories'}
            </Text>
            {categories.map((cat) => {
              const prog = getCategoryProgress(cat.id);
              return (
                <View key={cat.id} style={{ marginTop: 10 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.catName, isDark && styles.textLight]} numberOfLines={1}>
                      {language === 'am' ? cat.name_am : language === 'ar' ? cat.name_ar : cat.name_en}
                    </Text>
                    <Text style={[styles.smallMeta, isDark && styles.textMutedDark]}>
                      {prog.completed}/{prog.total} ({prog.percentage}%)
                    </Text>
                  </View>
                  <View style={[styles.progressTrack, isDark && styles.progressTrackDark]}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${prog.percentage}%`, backgroundColor: cat.color || '#0D9488' },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>

          {/* Achievement Tracker & Accomplishments */}
          <View style={[styles.card, isDark && styles.cardDark]}>
            <View style={[styles.rowBetween, isRTL && styles.rtlRow]}>
              <Text style={[styles.cardTitle, isDark && styles.textLight]}>
                Achievements ({unlockedAchievementIds.size}/{achievementsList.length})
              </Text>
              <TouchableOpacity onPress={() => setShowAllAchievements((p) => !p)}>
                <Text style={styles.linkText}>{showAllAchievements ? 'Collapse' : 'See All'}</Text>
              </TouchableOpacity>
            </View>
            {completedSeriesList.length > 0 && (
              <View style={styles.accomplishmentBanner}>
                <Ionicons name="trophy" size={16} color="#D97706" />
                <Text style={styles.accomplishmentText}>
                  Accomplishments: {completedSeriesList.length} full Kitab series completed!
                </Text>
              </View>
            )}
            <View style={styles.achGrid}>
              {visibleAchievements.map((ach) => {
                const earned = unlockedAchievementIds.has(ach.id);
                return (
                  <View
                    key={ach.id}
                    style={[
                      styles.achItem,
                      isDark && styles.achItemDark,
                      earned && styles.achItemEarned,
                    ]}
                  >
                    <Ionicons
                      name={ach.icon || 'ribbon'}
                      size={20}
                      color={earned ? '#0D9488' : '#94A3B8'}
                    />
                    <Text style={[styles.achTitle, isDark && styles.textLight]} numberOfLines={1}>
                      {language === 'am' ? ach.title_am : ach.title_en}
                    </Text>
                    <Text style={[styles.smallMeta, isDark && styles.textMutedDark]} numberOfLines={2}>
                      {earned ? `Unlocked (+${ach.points} XP)` : ach.desc_en}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Study & Quran Reminders */}
          <View style={[styles.card, isDark && styles.cardDark]}>
            <Text style={[styles.cardTitle, isDark && styles.textLight]}>
              {language === 'am' ? 'ማስታወሻዎች (Reminders)' : 'Daily Reminders'}
            </Text>
            {[
              { key: 'dailyStudy', label: 'Daily Lesson Reminder', icon: 'alarm-outline' },
              { key: 'quranMorning', label: 'Morning Quran Reading', icon: 'book-outline' },
              { key: 'fridayKahf', label: 'Friday Surah Al-Kahf', icon: 'sunny-outline' },
            ].map((r) => {
              const cfg = studyReminders?.[r.key] || { enabled: false, time: '08:00' };
              return (
                <View key={r.key} style={[styles.goalRow, isDark && styles.rowDark]}>
                  <Ionicons name={r.icon} size={20} color="#0D9488" />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.goalTitle, isDark && styles.textLight]}>{r.label}</Text>
                    <Text style={[styles.smallMeta, isDark && styles.textMutedDark]}>Scheduled: {cfg.time}</Text>
                  </View>
                  <Switch
                    value={Boolean(cfg.enabled)}
                    onValueChange={(val) => updateStudyReminder(r.key, { enabled: val })}
                    trackColor={{ false: '#CBD5E1', true: '#5EEAD4' }}
                    thumbColor={cfg.enabled ? '#0D9488' : '#F8FAFC'}
                  />
                </View>
              );
            })}
          </View>

          {/* Help Center (Developer Direct Support Only) */}
          <View style={[styles.card, isDark && styles.cardDark]}>
            <Text style={[styles.cardTitle, isDark && styles.textLight]}>Help Center & Direct Support</Text>
            <Text style={[styles.smallMeta, isDark && styles.textMutedDark, { marginTop: 4, marginBottom: 6 }]}>
              App Support & Feedback: Abdilkerim Juhar (AI Engineer)
            </Text>
            {HELP_ITEMS.map((item, idx) => {
              const open = expandedHelpIdx === idx;
              return (
                <TouchableOpacity
                  key={idx}
                  style={[styles.helpItem, isDark && styles.rowDark]}
                  onPress={() => setExpandedHelpIdx(open ? -1 : idx)}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.goalTitle, isDark && styles.textLight, { flex: 1 }]}>
                      {language === 'am' ? item.q_am : item.q}
                    </Text>
                    <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color="#64748B" />
                  </View>
                  {open && <Text style={[styles.helperBody, isDark && styles.textMutedDark]}>{item.a}</Text>}
                </TouchableOpacity>
              );
            })}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1 }]}
                onPress={() => Linking.openURL('mailto:abdilkerimjuhar@gmail.com?subject=SeHletmo%20App%20Support').catch(() => {})}
              >
                <Ionicons name="mail-outline" size={17} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Email Support</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1, backgroundColor: '#0284C7' }]}
                onPress={() => Linking.openURL('tel:0982580952').catch(() => {})}
              >
                <Ionicons name="call-outline" size={17} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>0982580952</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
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
  rtlRow: { flexDirection: 'row-reverse' },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  headerSub: { fontSize: 12, color: '#64748B' },
  quranQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#CCFBF1',
  },
  quranQuickText: { fontSize: 12, fontWeight: '700', color: '#0F766E' },
  textLight: { color: '#F8FAFC' },
  textMutedDark: { color: '#94A3B8' },
  scrollContent: { padding: 14, gap: 14, paddingBottom: 36 },
  sectionHeader: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  highlightsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  highlightCard: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  highlightIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  highlightVal: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  highlightLabel: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardDark: { backgroundColor: '#1E293B', borderColor: '#334155' },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  accentBadge: { fontSize: 11.5, fontWeight: '700', color: '#0D9488' },
  heatCell: { width: 14, height: 14, borderRadius: 3 },
  heatCellSelected: { borderWidth: 1.5, borderColor: '#F59E0B' },
  heatLegendCell: { width: 10, height: 10, borderRadius: 2 },
  smallMeta: { fontSize: 11.5, color: '#64748B' },
  linkText: { fontSize: 12, fontWeight: '700', color: '#0D9488' },
  dailyGoalBox: { marginTop: 10, marginBottom: 8 },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: '#E2E8F0', overflow: 'hidden', marginTop: 6 },
  progressTrackDark: { backgroundColor: '#334155' },
  progressFill: { height: '100%', backgroundColor: '#0D9488', borderRadius: 4 },
  newGoalForm: { backgroundColor: '#F8FAFC', padding: 10, borderRadius: 12, marginBottom: 10 },
  newGoalFormDark: { backgroundColor: '#0F172A' },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13.5,
    color: '#0F172A',
    marginBottom: 8,
  },
  inputDark: { backgroundColor: '#1E293B', borderColor: '#334155', color: '#F8FAFC' },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rowDark: { borderBottomColor: '#334155' },
  goalTitle: { fontSize: 13.5, fontWeight: '700', color: '#0F172A' },
  goalTitleDone: { textDecorationLine: 'line-through', color: '#94A3B8' },
  stepBtn: { backgroundColor: '#CCFBF1', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  stepBtnText: { fontSize: 12, fontWeight: '800', color: '#0F766E' },
  catName: { fontSize: 13, fontWeight: '700', color: '#0F172A', flex: 1 },
  accomplishmentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    padding: 10,
    borderRadius: 10,
    marginTop: 8,
  },
  accomplishmentText: { fontSize: 12.5, fontWeight: '700', color: '#92400E', flex: 1 },
  achGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  achItem: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  achItemDark: { backgroundColor: '#0F172A', borderColor: '#334155' },
  achItemEarned: { borderColor: '#0D9488', backgroundColor: '#F0FDFA' },
  achTitle: { fontSize: 12.5, fontWeight: '700', color: '#0F172A' },
  helpItem: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  helperBody: { fontSize: 12.5, color: '#475569', marginTop: 6, lineHeight: 18 },
  primaryBtn: {
    backgroundColor: '#0D9488',
    borderRadius: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },
});

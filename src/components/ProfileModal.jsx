import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Share,
  TextInput,
  Switch,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { shiftDateKey, toLocalDateKey } from '../utils/offlineAuth';

export const ProfileModal = ({ visible, onClose }) => {
  const {
    user,
    userXP,
    getStudentRank,
    logoutUser,
    setIsAuthModalVisible,
    setAuthModalMode,
    completedLessonIds,
    unlockedAchievementIds,
    listeningStats,
    achievementsList,
    setDailyGoal,
    updateUserProfile,
    categories,
    series,
    lessons,
    downloadedIds,
    savedPdfNames,
    getSeriesProgress,
    getCategoryProgress,
    navigateToCategory,
    navigateToSeries,
    language,
    theme,
    isRTL,
    isUserDashboardVisible,
    setIsUserDashboardVisible,
    customGoals,
    addCustomGoal,
    incrementGoalProgress,
    toggleGoalComplete,
    deleteCustomGoal,
    studyReminders,
    updateStudyReminder,
    changeUserPassword,
  } = useApp();

  const isDark = theme === 'dark';
  const [activeTab, setActiveTab] = useState('goals'); // 'goals' | 'achievements' | 'categories' | 'series' | 'help'
  const [showCertificate, setShowCertificate] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(user?.name || '');
  const [showChangePass, setShowChangePass] = useState(false);
  const [currPassInput, setCurrPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [showAllGoals, setShowAllGoals] = useState(false);
  const [isAddingGoal, setIsAddingGoal] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('1');
  const [selectedHeatmapDay, setSelectedHeatmapDay] = useState(null);

  const isModalVisible = Boolean(visible || isUserDashboardVisible);
  const handleClose = () => {
    if (onClose) onClose();
    if (setIsUserDashboardVisible) setIsUserDashboardVisible(false);
  };

  if (!isModalVisible) return null;

  const currentRank = getStudentRank ? getStudentRank(userXP || 0) : { level: 1, name_am: 'ጀማሪ ጧሊብ', color: '#0D9488', minXp: 0, nextXp: 200, badge: '🥉' };
  const currentMinXp = currentRank.minXp || 0;
  const nextRankXp = currentRank.nextXp || 200;
  const xpPercent = Math.min(100, Math.round((((userXP || 0) - currentMinXp) / Math.max(1, nextRankXp - currentMinXp)) * 100));

  const goalPercent = Math.min(
    100,
    Math.round(((listeningStats?.todayMinutes || 0) / Math.max(1, user?.dailyGoalMinutes || 30)) * 100)
  );

  const totalHours = ((listeningStats?.totalMinutes || 0) / 60).toFixed(1);
  const totalLessonsCount = (lessons || []).length;
  const offlineReadyCount = (downloadedIds?.size || 0) + (savedPdfNames?.size || 0);
  const overallCompletionPct = totalLessonsCount > 0
    ? Math.round((completedLessonIds.size / totalLessonsCount) * 100)
    : 0;

  // Real Last 7 Days Study Activity Chart derived strictly from dailyMinutesMap
  const todayKey = toLocalDateKey();
  const dailyMap = listeningStats?.dailyMinutesMap || {};
  const last7Days = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dk = shiftDateKey(todayKey, offset);
    const dtParts = dk.split('-').map(Number);
    const dtObj = new Date(dtParts[0], (dtParts[1] || 1) - 1, dtParts[2] || 1);
    const shortLabel = dtObj.toLocaleDateString(
      language === 'ar' ? 'ar' : 'en-US',
      { weekday: 'short' }
    ).slice(0, 3);
    last7Days.push({
      key: dk,
      label: offset === 0 ? (language === 'ar' ? 'اليوم' : language === 'am' ? 'ዛሬ' : 'Today') : shortLabel,
      minutes: Number(dailyMap[dk] || 0),
      isToday: offset === 0,
    });
  }
  const maxWeekMinutes = Math.max(
    user?.dailyGoalMinutes || 30,
    ...last7Days.map((d) => d.minutes),
    10
  );
  const totalWeekMinutes = last7Days.reduce((acc, d) => acc + d.minutes, 0);

  // Real progress value per achievement badge
  const getAchievementProgress = (ach) => {
    const target = ach.target || 1;
    let current = 0;
    if (ach.id === 'ach_first_lesson') {
      current = Math.min(target, completedLessonIds.size);
    } else if (ach.id === 'ach_streak_3') {
      current = Math.min(target, listeningStats?.streakDays || 0);
    } else if (ach.id === 'ach_aqeedah_5') {
      current = Math.min(
        target,
        (lessons || []).filter((l) => l.categoryId === 'cat_aqeedah' && completedLessonIds.has(l.id)).length
      );
    } else if (ach.id === 'ach_series_1') {
      const doneSeries = (series || []).filter((s) => {
        const sp = getSeriesProgress(s.id);
        return sp.total > 0 && sp.completed >= sp.total;
      }).length;
      current = Math.min(target, doneSeries);
    } else if (ach.id === 'ach_hours_5') {
      current = Math.min(target, listeningStats?.totalMinutes || 0);
    } else if (ach.id === 'ach_silte_dawa') {
      current = Math.min(
        target,
        (lessons || []).filter((l) => l.categoryId === 'cat_silte' && completedLessonIds.has(l.id)).length
      );
    } else if (ach.id === 'ach_download_3') {
      current = Math.min(target, downloadedIds?.size || 0);
    }
    if (unlockedAchievementIds.has(ach.id)) {
      current = Math.max(current, target);
    }
    const percent = Math.min(100, Math.round((current / Math.max(1, target)) * 100));
    return { current, target, percent };
  };

  const onShareCertificate = async () => {
    try {
      await Share.share({
        title: 'የተሳትፎና የትምህርት ማጠናቀቂያ የምስክር ወረቀት',
        message: `🎓 የዒልም ምስክር ወረቀት\n\nተማሪ፦ ${user.name}\nደረጃ፦ ${currentRank.name_am} (${currentRank.badge})\nየአዳመጠበት ሰዓት፦ ${totalHours} ሰዓት (${listeningStats.totalMinutes} ደቂቃ)\nየተጠናቀቁ ደርሶች፦ ${completedLessonIds.size}\n\nየሸይኽ ዐብዱልሐሚድ አል–ለተሚይ የትምህርቶች ማዕከል\n@abdulham`,
      });
    } catch (e) {
      console.log('Share error:', e);
    }
  };

  return (
    <Modal
      visible={isModalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={[styles.container, isDark && styles.containerDark]}>
        {/* Top Header */}
        <View style={[styles.header, isDark && styles.headerDark, isRTL && styles.rtlRow]}>
          <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
            <Ionicons name="close" size={24} color={isDark ? '#F8FAFC' : '#0F172A'} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, isDark && styles.textLight]}>
            {language === 'ar' ? 'الملف الشخصي والإنجازات' : 'የተጠቃሚ መለያና ውጤቶች'}
          </Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {/* User Profile Card */}
          <View style={[styles.userCard, isDark && styles.userCardDark]}>
            <View style={[styles.userTopRow, isRTL && styles.rtlRow]}>
              <View style={styles.avatarCircle}>
                <Ionicons name="person" size={32} color="#0D9488" />
                <View style={styles.onlineDot} />
              </View>

              <View style={[styles.userInfo, isRTL && { alignItems: 'flex-end' }]}>
                {isEditingName ? (
                  <View style={styles.editNameRow}>
                    <TextInput
                      style={[styles.editNameInput, isDark && styles.textLight]}
                      value={draftName}
                      onChangeText={setDraftName}
                      placeholder={language === 'am' ? 'ስምዎን ያስገቡ' : 'Enter name'}
                      placeholderTextColor="#94A3B8"
                      autoFocus
                    />
                    <TouchableOpacity
                      style={styles.saveNameBtn}
                      onPress={() => {
                        if (draftName.trim()) {
                          updateUserProfile({ name: draftName.trim() });
                        }
                        setIsEditingName(false);
                      }}
                    >
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={[styles.nameRow, isRTL && styles.rtlRow]}>
                    <Text style={[styles.userName, isDark && styles.textLight]} numberOfLines={1}>
                      {user.name}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        setDraftName(user.name);
                        setIsEditingName(true);
                      }}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Ionicons name="create-outline" size={15} color="#0D9488" />
                    </TouchableOpacity>
                    <View style={styles.roleBadge}>
                      <Text style={styles.roleBadgeText}>
                        {user.isLoggedIn
                          ? language === 'ar'
                            ? 'طالب مسجل'
                            : 'ቋሚ ተማሪ'
                          : language === 'ar'
                            ? 'ضيف'
                            : 'እንግዳ'}
                      </Text>
                    </View>
                  </View>
                )}

                <Text style={[styles.userEmail, isDark && styles.textMutedDark]}>
                  {user.email
                    ? `${user.email}${user.phone ? ` • ${user.phone}` : ''}`
                    : language === 'ar'
                      ? 'حساب محلي يعمل دون إنترنت'
                      : language === 'am'
                        ? 'የእንግዳ መለያ (ያለ ኢንተርኔት የሚሰራ)'
                        : 'Guest profile (local offline progress)'}
                </Text>

                <Text style={styles.streakLabel}>
                  🔥 {listeningStats.streakDays} {language === 'ar' ? 'أيام متتالية' : 'ቀናት ተከታታይ'}
                  {user.joinedDate ? ` • 📅 ${user.joinedDate}` : ''}
                </Text>
              </View>
            </View>

            {/* Auth CTA */}
            {!user.isLoggedIn ? (
              <View style={[styles.authBtnRow, isRTL && styles.rtlRow]}>
                <TouchableOpacity
                  style={[styles.loginCtaBtn, { flex: 1 }]}
                  onPress={() => {
                    onClose();
                    setAuthModalMode('login');
                    setIsAuthModalVisible(true);
                  }}
                >
                  <Ionicons name="log-in-outline" size={17} color="#FFFFFF" />
                  <Text style={styles.loginCtaText}>
                    {language === 'ar' ? 'دخول' : language === 'am' ? 'ግባ (Sign In)' : 'Sign In'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.signupCtaBtn, isDark && styles.signupCtaBtnDark, { flex: 1 }]}
                  onPress={() => {
                    onClose();
                    setAuthModalMode('signup');
                    setIsAuthModalVisible(true);
                  }}
                >
                  <Ionicons name="person-add-outline" size={16} color="#0D9488" />
                  <Text style={styles.signupCtaText}>
                    {language === 'ar' ? 'حساب جديد' : language === 'am' ? 'ተመዝገብ (Sign Up)' : 'Sign Up'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={[styles.authBtnRow, isRTL && styles.rtlRow]}>
                <TouchableOpacity
                  style={[styles.switchAccountBtn, isDark && styles.switchAccountBtnDark]}
                  onPress={() => {
                    onClose();
                    setAuthModalMode('login');
                    setIsAuthModalVisible(true);
                  }}
                >
                  <Ionicons name="swap-horizontal-outline" size={16} color="#0D9488" />
                  <Text style={styles.switchAccountText}>
                    {language === 'ar' ? 'تبديل الحساب' : language === 'am' ? 'መለያ ቀይር' : 'Switch Account'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.logoutBtn} onPress={logoutUser}>
                  <Ionicons name="log-out-outline" size={16} color="#EF4444" />
                  <Text style={styles.logoutText}>
                    {language === 'ar' ? 'تسجيل الخروج' : 'ውጣ (Sign Out)'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {user.isLoggedIn && (
              <View style={{ marginTop: 10 }}>
                <TouchableOpacity
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}
                  onPress={() => setShowChangePass((p) => !p)}
                >
                  <Ionicons name="key-outline" size={15} color="#0D9488" />
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0D9488' }}>
                    {language === 'am' ? 'የይለፍ ቃል ቀይር (Change Password)' : language === 'ar' ? 'تغيير كلمة المرور' : 'Change Password'}
                  </Text>
                </TouchableOpacity>

                {showChangePass && (
                  <View style={{ gap: 8, marginTop: 6 }}>
                    <TextInput
                      style={[
                        styles.editNameInput,
                        isDark && styles.textLight,
                        { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
                      ]}
                      value={currPassInput}
                      onChangeText={setCurrPassInput}
                      placeholder={language === 'am' ? 'የአሁኑ የይለፍ ቃል' : 'Current Password'}
                      placeholderTextColor="#94A3B8"
                      secureTextEntry
                    />
                    <TextInput
                      style={[
                        styles.editNameInput,
                        isDark && styles.textLight,
                        { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
                      ]}
                      value={newPassInput}
                      onChangeText={setNewPassInput}
                      placeholder={language === 'am' ? 'አዲስ የይለፍ ቃል (ቢያንስ 6 ፊደል)' : 'New Password (min 6 chars)'}
                      placeholderTextColor="#94A3B8"
                      secureTextEntry
                    />
                    <TextInput
                      style={[
                        styles.editNameInput,
                        isDark && styles.textLight,
                        { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
                      ]}
                      value={confirmPassInput}
                      onChangeText={setConfirmPassInput}
                      placeholder={language === 'am' ? 'አዲሱን የይለፍ ቃል ያረጋግጡ' : 'Confirm New Password'}
                      placeholderTextColor="#94A3B8"
                      secureTextEntry
                    />
                    <TouchableOpacity
                      style={[styles.loginCtaBtn, { paddingVertical: 9 }]}
                      onPress={async () => {
                        if (newPassInput !== confirmPassInput) {
                          Alert.alert('Mismatch', 'New password and confirmation do not match.');
                          return;
                        }
                        const res = await changeUserPassword(currPassInput, newPassInput);
                        if (res?.ok) {
                          setCurrPassInput('');
                          setNewPassInput('');
                          setConfirmPassInput('');
                          setShowChangePass(false);
                          Alert.alert('Success', 'Your password has been updated.');
                        } else {
                          Alert.alert('Error', res?.error || 'Could not update password.');
                        }
                      }}
                    >
                      <Text style={styles.loginCtaText}>Save New Password</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Student Rank & Knowledge XP Card */}
          <View style={[styles.rankCard, isDark && styles.rankCardDark]}>
            <View style={[styles.rankTopRow, isRTL && styles.rtlRow]}>
              <View style={[styles.rankBadgeBox, { borderColor: currentRank.color }]}>
                <Text style={styles.rankBadgeEmoji}>{currentRank.badge}</Text>
              </View>
              <View style={[styles.rankInfo, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.rankLevelLabel, { color: currentRank.color }]}>
                  {language === 'ar' ? `المستوى ${currentRank.level}` : `የዒልም ደረጃ ${currentRank.level} • Rank`}
                </Text>
                <Text style={[styles.rankTitle, isDark && styles.textLight]}>
                  {language === 'ar' ? currentRank.name_ar : currentRank.name_am}
                </Text>
                <Text style={[styles.rankXpText, isDark && styles.textMutedDark]}>
                  {userXP} / {currentRank.nextXp} XP ({xpPercent}%)
                </Text>
              </View>
              <TouchableOpacity
                style={styles.certificateBtn}
                onPress={() => setShowCertificate(true)}
              >
                <Ionicons name="ribbon" size={16} color="#B45309" />
                <Text style={styles.certificateBtnText}>
                  {language === 'ar' ? 'الشهادة' : 'ሰርተፊኬት'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Rank Level Progress Bar */}
            <View style={styles.rankTrack}>
              <View
                style={[
                  styles.rankFill,
                  { width: `${xpPercent}%`, backgroundColor: currentRank.color },
                ]}
              />
            </View>
          </View>

          {/* Daily Goal & Streak Card */}
          <View style={[styles.goalCard, isDark && styles.goalCardDark]}>
            <View style={[styles.goalHeaderRow, isRTL && styles.rtlRow]}>
              <View>
                <Text style={[styles.goalTitle, isDark && styles.textLight]}>
                  {language === 'ar' ? 'الهدف اليومي للاستماع' : 'የዛሬ የደርስ ግብ (Daily Goal)'}
                </Text>
                <Text style={[styles.goalSub, isDark && styles.textMutedDark]}>
                  {listeningStats.todayMinutes} / {user.dailyGoalMinutes} {language === 'ar' ? 'دقيقة' : 'ደቂቃ'} ({goalPercent}%)
                </Text>
              </View>
              <View style={styles.percentBadge}>
                <Text style={styles.percentText}>{goalPercent}%</Text>
              </View>
            </View>

            {/* Progress Bar */}
            <View style={styles.goalBarBackground}>
              <View style={[styles.goalBarFill, { width: `${goalPercent}%` }]} />
            </View>

            {/* Quick Goal Presets */}
            <View style={[styles.goalPresetsRow, isRTL && styles.rtlRow]}>
              {[15, 30, 45, 60].map((mins) => (
                <TouchableOpacity
                  key={mins}
                  style={[
                    styles.goalPresetChip,
                    user.dailyGoalMinutes === mins && styles.goalPresetChipActive,
                    isDark && styles.goalPresetChipDark,
                  ]}
                  onPress={() => setDailyGoal(mins)}
                >
                  <Text
                    style={[
                      styles.goalPresetText,
                      user.dailyGoalMinutes === mins && styles.goalPresetTextActive,
                    ]}
                  >
                    {mins}m
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Real Lifetime Statistics Grid */}
          <View style={[styles.statsRow, isRTL && styles.rtlRow]}>
            <View style={[styles.statBox, isDark && styles.statBoxDark]}>
              <Ionicons name="time" size={20} color="#0D9488" />
              <Text style={[styles.statNumber, isDark && styles.textLight]}>{totalHours}h</Text>
              <Text style={[styles.statLabel, isDark && styles.textMutedDark]}>
                {listeningStats.totalMinutes} {language === 'ar' ? 'د' : 'm'}
              </Text>
            </View>

            <View style={[styles.statBox, isDark && styles.statBoxDark]}>
              <Ionicons name="checkmark-done-circle" size={20} color="#10B981" />
              <Text style={[styles.statNumber, isDark && styles.textLight]}>
                {completedLessonIds.size}
              </Text>
              <Text style={[styles.statLabel, isDark && styles.textMutedDark]}>
                /{totalLessonsCount} ({overallCompletionPct}%)
              </Text>
            </View>

            <View style={[styles.statBox, isDark && styles.statBoxDark]}>
              <Ionicons name="cloud-done" size={20} color="#0284C7" />
              <Text style={[styles.statNumber, isDark && styles.textLight]}>
                {offlineReadyCount}
              </Text>
              <Text style={[styles.statLabel, isDark && styles.textMutedDark]}>
                {language === 'ar' ? 'أوفلاين' : language === 'am' ? 'ከመስመር ውጭ' : 'Offline'}
              </Text>
            </View>

            <View style={[styles.statBox, isDark && styles.statBoxDark]}>
              <Ionicons name="trophy" size={20} color="#F59E0B" />
              <Text style={[styles.statNumber, isDark && styles.textLight]}>
                {unlockedAchievementIds.size}/{achievementsList.length}
              </Text>
              <Text style={[styles.statLabel, isDark && styles.textMutedDark]}>
                {language === 'ar' ? 'إنجازات' : 'ሜዳሊያ'}
              </Text>
            </View>
          </View>

          {/* Real Last 7 Days Study Activity Chart */}
          <View style={[styles.goalCard, isDark && styles.goalCardDark]}>
            <View style={[styles.goalHeaderRow, isRTL && styles.rtlRow]}>
              <Text style={[styles.goalTitle, isDark && styles.textLight]}>
                {language === 'ar' ? 'نشاط آخر ٧ أيام' : language === 'am' ? 'የሳምንቱ የጥናት እንቅስቃሴ (7 ቀናት)' : 'Last 7 Days Study Activity'}
              </Text>
              <Text style={styles.weekTotalBadge}>
                {totalWeekMinutes} {language === 'ar' ? 'دقيقة' : language === 'am' ? 'ደቂቃ' : 'min'}
              </Text>
            </View>

            <View style={[styles.weekBarsRow, isRTL && styles.rtlRow]}>
              {last7Days.map((day) => {
                const heightPct = day.minutes > 0 ? Math.max(12, Math.round((day.minutes / maxWeekMinutes) * 100)) : 5;
                return (
                  <View key={day.key} style={styles.weekBarCol}>
                    <Text style={[styles.weekBarMin, isDark && styles.textMutedDark]}>
                      {day.minutes > 0 ? `${day.minutes}m` : ''}
                    </Text>
                    <View style={[styles.weekBarTrack, isDark && styles.weekBarTrackDark]}>
                      <View
                        style={[
                          styles.weekBarFill,
                          {
                            height: `${heightPct}%`,
                            backgroundColor: day.minutes > 0 ? (day.isToday ? '#0D9488' : '#14B8A6') : (isDark ? '#334155' : '#E2E8F0'),
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.weekBarLabel,
                        isDark && styles.textMutedDark,
                        day.isToday && { color: '#0D9488', fontWeight: '800' },
                      ]}
                      numberOfLines={1}
                    >
                      {day.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Unified Tab Selector: Goals & Graph | Badges | Subjects | Series | Help & Alerts */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 14 }}
            contentContainerStyle={[styles.segmentedTabBar, isDark && styles.segmentedTabBarDark, { marginBottom: 0, gap: 6 }]}
          >
            {[
              { key: 'goals', label: language === 'am' ? '🎯 ግቦች & Graph' : '🎯 Goals & Graph' },
              { key: 'achievements', label: `🏆 ${language === 'ar' ? 'الإنجازات' : language === 'am' ? 'ሜዳሊያዎች' : 'Badges'}` },
              { key: 'categories', label: `📊 ${language === 'ar' ? 'الأقسام' : language === 'am' ? 'ምድቦች' : 'Subjects'}` },
              { key: 'series', label: `📚 ${language === 'ar' ? 'السلاسل' : language === 'am' ? 'ኪታቦች' : 'Series'}` },
              { key: 'help', label: language === 'am' ? '🔔 ማስታወሻ & Help' : '🔔 Reminders & Help' },
            ].map((tb) => (
              <TouchableOpacity
                key={tb.key}
                style={[styles.segmentItem, { paddingHorizontal: 12 }, activeTab === tb.key && styles.segmentItemActive]}
                onPress={() => setActiveTab(tb.key)}
              >
                <Text
                  style={[styles.segmentText, activeTab === tb.key && styles.segmentTextActive]}
                  numberOfLines={1}
                >
                  {tb.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Section 0: Today's Goals, Start New Goal & 16-Week GitHub Activity Heatmap */}
          {activeTab === 'goals' && (
            <View style={{ gap: 12, marginBottom: 18 }}>
              <View style={[styles.seriesProgCard, isDark && styles.seriesProgCardDark]}>
                <View style={[styles.seriesProgHeader, isRTL && styles.rtlRow]}>
                  <Text style={[styles.seriesProgTitle, isDark && styles.textLight]}>
                    {language === 'am' ? 'የ16 ሳምንት እንቅስቃሴ (Activity Graph)' : '16-Week Study Activity Graph'}
                  </Text>
                  <Text style={styles.seriesProgPercent}>
                    {(listeningStats?.activeDates || []).length}d
                  </Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    {Array.from({ length: 16 }).map((_, wIdx) => (
                      <View key={wIdx} style={{ gap: 4 }}>
                        {Array.from({ length: 7 }).map((__, dIdx) => {
                          const delta = -(16 * 7 - 1) + (wIdx * 7 + dIdx);
                          const dk = shiftDateKey(todayKey, delta);
                          const mins = Number(dailyMap[dk] || 0);
                          const bg =
                            mins >= 45
                              ? '#115E59'
                              : mins >= 25
                                ? '#0D9488'
                                : mins >= 10
                                  ? '#2DD4BF'
                                  : mins > 0
                                    ? '#99F6E4'
                                    : isDark
                                      ? '#0F172A'
                                      : '#E2E8F0';
                          return (
                            <TouchableOpacity
                              key={dk}
                              onPress={() => setSelectedHeatmapDay({ dk, mins })}
                              style={{
                                width: 13,
                                height: 13,
                                borderRadius: 3,
                                backgroundColor: bg,
                                borderWidth: selectedHeatmapDay?.dk === dk ? 1.5 : 0,
                                borderColor: '#F59E0B',
                              }}
                            />
                          );
                        })}
                      </View>
                    ))}
                  </View>
                </ScrollView>
                <Text style={[styles.seriesProgCount, isDark && styles.textMutedDark, { marginTop: 8 }]}>
                  {selectedHeatmapDay
                    ? `${selectedHeatmapDay.dk}: ${selectedHeatmapDay.mins} min studied`
                    : 'Tap any square to inspect daily study minutes'}
                </Text>
              </View>

              <View style={[styles.seriesProgCard, isDark && styles.seriesProgCardDark]}>
                <View style={[styles.seriesProgHeader, { marginBottom: 8 }]}>
                  <Text style={[styles.seriesProgTitle, isDark && styles.textLight, { flex: 1 }]}>
                    {language === 'am' ? 'የዛሬ ግቦች (Today’s Goals)' : "Today's Goals"}
                  </Text>
                  <TouchableOpacity onPress={() => setShowAllGoals((p) => !p)} style={{ marginRight: 10 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#0D9488' }}>
                      {showAllGoals ? 'Less' : `See All (${(customGoals || []).length})`}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setIsAddingGoal((p) => !p)}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#0D9488' }}>+ New Goal</Text>
                  </TouchableOpacity>
                </View>

                {isAddingGoal && (
                  <View style={{ marginBottom: 10, gap: 6 }}>
                    <TextInput
                      style={[
                        styles.editNameInput,
                        isDark && styles.textLight,
                        { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
                      ]}
                      value={newGoalTitle}
                      onChangeText={setNewGoalTitle}
                      placeholder="New goal (e.g., Memorize Surah Al-Mulk)"
                      placeholderTextColor="#94A3B8"
                    />
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TextInput
                        style={[
                          styles.editNameInput,
                          isDark && styles.textLight,
                          { width: 80, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
                        ]}
                        value={newGoalTarget}
                        onChangeText={setNewGoalTarget}
                        keyboardType="number-pad"
                        placeholder="Target"
                        placeholderTextColor="#94A3B8"
                      />
                      <TouchableOpacity
                        style={[styles.loginCtaBtn, { flex: 1, paddingVertical: 8 }]}
                        onPress={() => {
                          if (!newGoalTitle.trim()) return;
                          addCustomGoal({ title: newGoalTitle.trim(), target: Number(newGoalTarget) || 1, unit: 'step' });
                          setNewGoalTitle('');
                          setNewGoalTarget('1');
                          setIsAddingGoal(false);
                        }}
                      >
                        <Text style={styles.loginCtaText}>Start Goal</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {(showAllGoals ? customGoals || [] : (customGoals || []).slice(0, 3)).map((g) => (
                  <View
                    key={g.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      paddingVertical: 8,
                      borderTopWidth: 1,
                      borderTopColor: isDark ? '#334155' : '#F1F5F9',
                    }}
                  >
                    <TouchableOpacity onPress={() => toggleGoalComplete(g.id)}>
                      <Ionicons
                        name={g.completed ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={g.completed ? '#0D9488' : '#94A3B8'}
                      />
                    </TouchableOpacity>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.seriesProgTitle,
                          isDark && styles.textLight,
                          g.completed && { textDecorationLine: 'line-through', color: '#94A3B8' },
                        ]}
                      >
                        {language === 'am' ? g.title_am : language === 'ar' ? g.title_ar : g.title_en}
                      </Text>
                      <Text style={[styles.seriesProgCount, isDark && styles.textMutedDark]}>
                        {g.progress || 0} / {g.target} {g.unit}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={{ backgroundColor: '#CCFBF1', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}
                      onPress={() => incrementGoalProgress(g.id, 1)}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0F766E' }}>+1</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => deleteCustomGoal(g.id)} style={{ padding: 4 }}>
                      <Ionicons name="close" size={16} color="#94A3B8" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Section A: Achievements Gallery with Live Progress Bars */}
          {activeTab === 'achievements' && (
            <View style={styles.achievementsGrid}>
              {achievementsList.map((ach) => {
                const isUnlocked = unlockedAchievementIds.has(ach.id);
                const prog = getAchievementProgress(ach);
                const title =
                  language === 'ar' ? ach.title_ar : language === 'am' ? ach.title_am : ach.title_en;
                const desc =
                  language === 'ar' ? ach.desc_ar : language === 'am' ? ach.desc_am : ach.desc_en;

                return (
                  <View
                    key={ach.id}
                    style={[
                      styles.achCard,
                      isUnlocked && styles.achCardUnlocked,
                      isDark && styles.achCardDark,
                    ]}
                  >
                    <View
                      style={[
                        styles.achIconWrapper,
                        isUnlocked ? styles.achIconUnlocked : styles.achIconLocked,
                      ]}
                    >
                      <Ionicons
                        name={isUnlocked ? ach.icon : 'lock-closed'}
                        size={22}
                        color={isUnlocked ? '#F59E0B' : '#94A3B8'}
                      />
                    </View>

                    <View style={styles.achInfo}>
                      <View style={styles.achHeaderRow}>
                        <Text
                          style={[
                            styles.achTitle,
                            isDark && styles.textLight,
                            !isUnlocked && styles.textLocked,
                          ]}
                          numberOfLines={1}
                        >
                          {title}
                        </Text>
                        <Text style={[styles.achPoints, isUnlocked && styles.achPointsUnlocked]}>
                          +{ach.points} pts
                        </Text>
                      </View>

                      <Text style={[styles.achDesc, isDark && styles.textMutedDark]} numberOfLines={2}>
                        {desc}
                      </Text>

                      <View style={styles.achBarRow}>
                        <View style={styles.achBarBg}>
                          <View
                            style={[
                              styles.achBarFill,
                              {
                                width: `${prog.percent}%`,
                                backgroundColor: isUnlocked ? '#10B981' : '#0D9488',
                              },
                            ]}
                          />
                        </View>
                        <Text style={styles.achRatioText}>
                          {prog.current}/{prog.target}
                        </Text>
                      </View>

                      {isUnlocked ? (
                        <View style={styles.unlockedTag}>
                          <Ionicons name="checkmark-circle" size={13} color="#10B981" />
                          <Text style={styles.unlockedTagText}>
                            {language === 'ar' ? 'تم الفتح' : 'ተከፍቷል'}
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.lockedTag}>
                          <Ionicons name="hourglass-outline" size={11} color="#94A3B8" />
                          <Text style={styles.lockedTagText}>
                            {prog.percent}% • {language === 'ar' ? 'قيد الإنجاز' : language === 'am' ? 'በሂደት ላይ' : 'In Progress'}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Section B: Subject Category Progress Breakdown (Tappable) */}
          {activeTab === 'categories' && (
            <View style={styles.seriesProgressList}>
              {(categories || []).map((cat) => {
                const prog = getCategoryProgress(cat.id);
                const cTitle =
                  language === 'ar' ? cat.name_ar : language === 'am' ? cat.name_am : cat.name_en;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.seriesProgCard, isDark && styles.seriesProgCardDark]}
                    activeOpacity={0.8}
                    onPress={() => {
                      onClose();
                      navigateToCategory(cat.id);
                    }}
                  >
                    <View style={[styles.seriesProgHeader, isRTL && styles.rtlRow]}>
                      <View style={[styles.catDotIcon, { backgroundColor: `${cat.color || '#0D9488'}18` }]}>
                        <Ionicons name={cat.icon || 'book'} size={18} color={cat.color || '#0D9488'} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.seriesProgTitle, isDark && styles.textLight]} numberOfLines={1}>
                          {cTitle}
                        </Text>
                        <Text style={[styles.seriesProgCount, isDark && styles.textMutedDark]}>
                          {prog.completed} / {prog.total} {language === 'ar' ? 'دروس' : language === 'am' ? 'ደርሶች' : 'lessons'}
                        </Text>
                      </View>
                      <Text style={styles.seriesProgPercent}>{prog.percent}%</Text>
                    </View>
                    <View style={styles.seriesProgBarBg}>
                      <View
                        style={[
                          styles.seriesProgBarFill,
                          { width: `${prog.percent}%`, backgroundColor: cat.color || '#0D9488' },
                        ]}
                      />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Section C: Series Progress Tracker (Tappable to resume studying) */}
          {activeTab === 'series' && (
            <View style={styles.seriesProgressList}>
              {[...series]
                .sort((a, b) => getSeriesProgress(b.id).completed - getSeriesProgress(a.id).completed)
                .map((s) => {
                  const prog = getSeriesProgress(s.id);
                  const sTitle =
                    language === 'ar' ? s.title_ar : language === 'am' ? s.title_am : s.title_en;

                  return (
                    <TouchableOpacity
                      key={s.id}
                      style={[styles.seriesProgCard, isDark && styles.seriesProgCardDark]}
                      activeOpacity={0.8}
                      onPress={() => {
                        onClose();
                        navigateToSeries(s.id);
                      }}
                    >
                      <View style={[styles.seriesProgHeader, isRTL && styles.rtlRow]}>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[styles.seriesProgTitle, isDark && styles.textLight]}
                            numberOfLines={1}
                          >
                            {sTitle}
                          </Text>
                          <Text style={[styles.seriesProgAuthor, isDark && styles.textMutedDark]}>
                            {s.author}
                          </Text>
                        </View>
                        <Text style={styles.seriesProgPercent}>{prog.percent}%</Text>
                      </View>

                      <View style={styles.seriesProgBarBg}>
                        <View style={[styles.seriesProgBarFill, { width: `${prog.percent}%` }]} />
                      </View>

                      <View style={[styles.seriesProgFooter, isRTL && styles.rtlRow]}>
                        <Text style={[styles.seriesProgCount, isDark && styles.textMutedDark]}>
                          {prog.completed} / {prog.total} {language === 'ar' ? 'دروس مكتملة' : 'ደርሶች ተጠናቀዋል'}
                        </Text>
                        {prog.percent === 100 && (
                          <View style={styles.completedPill}>
                            <Ionicons name="shield-checkmark" size={12} color="#047857" />
                            <Text style={styles.completedPillText}>
                              {language === 'ar' ? 'مكتمل' : 'ተጠናቋል'}
                            </Text>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
            </View>
          )}

          {/* Section D: Reminders & Developer-Only Help Center */}
          {activeTab === 'help' && (
            <View style={{ gap: 12, marginBottom: 18 }}>
              <View style={[styles.seriesProgCard, isDark && styles.seriesProgCardDark]}>
                <Text style={[styles.seriesProgTitle, isDark && styles.textLight, { marginBottom: 8 }]}>
                  {language === 'am' ? 'ማስታወሻዎች (Reminders)' : 'Daily Study & Quran Reminders'}
                </Text>
                {[
                  { key: 'dailyStudy', label: 'Daily Lesson Reminder', icon: 'alarm-outline' },
                  { key: 'quranMorning', label: 'Morning Quran Reading', icon: 'book-outline' },
                  { key: 'fridayKahf', label: 'Friday Surah Al-Kahf', icon: 'sunny-outline' },
                ].map((r) => {
                  const cfg = studyReminders?.[r.key] || { enabled: false, time: '08:00' };
                  return (
                    <View
                      key={r.key}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 10,
                        paddingVertical: 8,
                        borderTopWidth: 1,
                        borderTopColor: isDark ? '#334155' : '#F1F5F9',
                      }}
                    >
                      <Ionicons name={r.icon} size={18} color="#0D9488" />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.seriesProgTitle, isDark && styles.textLight]}>{r.label}</Text>
                        <Text style={[styles.seriesProgCount, isDark && styles.textMutedDark]}>Time: {cfg.time}</Text>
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

              <View style={[styles.seriesProgCard, isDark && styles.seriesProgCardDark]}>
                <Text style={[styles.seriesProgTitle, isDark && styles.textLight]}>
                  Help Center & Direct Support
                </Text>
                <Text style={[styles.seriesProgCount, isDark && styles.textMutedDark, { marginTop: 4, marginBottom: 10 }]}>
                  Developer & Support: Abdilkerim Juhar (AI Engineer)
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                  <TouchableOpacity
                    style={[styles.loginCtaBtn, { flex: 1 }]}
                    onPress={() => Linking.openURL('https://t.me/Abdu_1_dev').catch(() => { })}
                  >
                    <Ionicons name="paper-plane-outline" size={16} color="#FFFFFF" />
                    <Text style={styles.loginCtaText}>Telegram @Abdu_1_dev</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    style={[styles.loginCtaBtn, { flex: 1 }]}
                    onPress={() => Linking.openURL('mailto:abdilkerimjuhar@gmail.com?subject=SeHletmo%20App%20Support').catch(() => { })}
                  >
                    <Ionicons name="mail-outline" size={16} color="#FFFFFF" />
                    <Text style={styles.loginCtaText}>Email Support</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.loginCtaBtn, { flex: 1, backgroundColor: '#0284C7' }]}
                    onPress={() => Linking.openURL('tel:0982580952').catch(() => { })}
                  >
                    <Ionicons name="call-outline" size={16} color="#FFFFFF" />
                    <Text style={styles.loginCtaText}>0982580952</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Islamic Certificate of Completion Modal */}
        <Modal
          visible={showCertificate}
          animationType="fade"
          transparent
          onRequestClose={() => setShowCertificate(false)}
        >
          <View style={styles.certOverlay}>
            <View style={[styles.certBox, isDark && styles.certBoxDark]}>
              <View style={styles.certBorderOuter}>
                <View style={styles.certBorderInner}>
                  {/* Close button */}
                  <TouchableOpacity
                    style={styles.certCloseBtn}
                    onPress={() => setShowCertificate(false)}
                  >
                    <Ionicons name="close-circle" size={24} color="#B45309" />
                  </TouchableOpacity>

                  {/* Bismillah Header */}
                  <Text style={[styles.certBismillah, isDark && { color: '#FDE68A' }]}>
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </Text>
                  <Text style={styles.certCenterName}>
                    የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ የትምህርት ማዕከል
                  </Text>
                  <Text style={[styles.certArabicCenter, isDark && { color: '#5EEAD4' }]}>
                    مركز الشيخ عبد الحميد اللتمي للدروس العلمية
                  </Text>

                  <View style={styles.certDivider} />

                  <Text style={[styles.certMainTitle, isDark && { color: '#FDE68A' }]}>
                    {language === 'ar'
                      ? 'شهادة حضور ومواظبة علمية'
                      : language === 'en'
                        ? 'Certificate of Islamic Study'
                        : 'የተሳትፎና የትምህርት ማጠናቀቂያ የምስክር ወረቀት'}
                  </Text>
                  <Text style={styles.certArabicTitle}>
                    شهادة حضور ومواظبة علمية
                  </Text>

                  <Text style={[styles.certPresentedTo, isDark && styles.textMutedDark]}>
                    {language === 'ar'
                      ? 'تُمنح هذه الشهادة لطالب العلم:'
                      : language === 'en'
                        ? 'Presented to Student of Knowledge:'
                        : 'ይህ የምስክር ወረቀት የተበረከተው ለተማሪ፦'}
                  </Text>
                  <Text style={[styles.certStudentName, isDark && styles.textLight]}>{user.name}</Text>

                  <Text style={[styles.certBody, isDark && styles.textMutedDark]}>
                    {language === 'ar'
                      ? `لمثابرته في الاستماع للدروس العلمية بواقع ${totalHours} ساعة (${listeningStats.totalMinutes} دقيقة) وإتمام ${completedLessonIds.size} درساً، مع نيل مرتبة «${currentRank.name_ar}».`
                      : language === 'en'
                        ? `For dedicated study of authentic Tawheed, Aqeedah, Fiqh & Hadith lessons totaling ${totalHours} hours (${listeningStats.totalMinutes} min) and completing ${completedLessonIds.size} lessons (${currentRank.name_en}).`
                        : `በመርከዙ የተሰጡ የተውሒድ፣ የዐቂዳ፣ የፊቅህና የሐዲስ ደርሶችን በታማኝነትና በጽናት ለ${totalHours} ሰዓታት (${listeningStats.totalMinutes} ደቂቃ) በማዳመጥና ${completedLessonIds.size} ደርሶችን በማጠናቀቅ የ「${currentRank.name_am}」የዒልም ማዕረግ በማግኘታቸው ይህ ይፋዊ ምስክር ወረቀት ተበርክቷል።`}
                  </Text>

                  {/* Golden Seal & Rank */}
                  <View style={styles.certSealRow}>
                    <View style={styles.certSeal}>
                      <Ionicons name="ribbon" size={24} color="#D97706" />
                      <Text style={styles.certSealText}>የተረጋገጠ ማህተም</Text>
                    </View>
                    <View style={styles.certRankBadge}>
                      <Text style={styles.certRankEmoji}>{currentRank.badge}</Text>
                      <Text style={styles.certRankName}>{currentRank.name_am}</Text>
                    </View>
                  </View>

                  {/* Action Buttons */}
                  <View style={styles.certActionRow}>
                    <TouchableOpacity
                      style={styles.certShareBtn}
                      onPress={onShareCertificate}
                    >
                      <Ionicons name="share-social" size={16} color="#FFFFFF" />
                      <Text style={styles.certShareBtnText}>
                        {language === 'ar' ? 'مشاركة الشهادة' : 'ሰርተፊኬቱን አጋራ (Share)'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </Modal>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  headerDark: {
    backgroundColor: '#0F172A',
    borderBottomColor: '#1E293B',
  },
  editNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  editNameInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#0D9488',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 14,
    color: '#0F172A',
  },
  saveNameBtn: {
    backgroundColor: '#0D9488',
    padding: 6,
    borderRadius: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  closeBtn: {
    padding: 6,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  userCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  userCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  userTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 14,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 2,
    borderColor: '#0D9488',
  },
  onlineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#10B981',
    position: 'absolute',
    bottom: 2,
    right: 2,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  userInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  userName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  roleBadge: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: '#99F6E4',
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0D9488',
  },
  userEmail: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  streakLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F59E0B',
  },
  loginCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 4,
  },
  loginCtaText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },
  goalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  goalCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  goalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  goalTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  goalSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  percentBadge: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  percentText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0D9488',
  },
  goalBarBackground: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  goalBarFill: {
    height: '100%',
    backgroundColor: '#0D9488',
    borderRadius: 4,
  },
  goalPresetsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  goalPresetChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  goalPresetChipActive: {
    backgroundColor: '#0D9488',
  },
  goalPresetChipDark: {
    backgroundColor: '#334155',
  },
  goalPresetText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  goalPresetTextActive: {
    color: '#FFFFFF',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statBoxDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  statNumber: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 4,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 10,
    color: '#64748B',
    textAlign: 'center',
  },
  segmentedTabBar: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  segmentedTabBarDark: {
    backgroundColor: '#1E293B',
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 10,
  },
  segmentItemActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  segmentTextActive: {
    color: '#0D9488',
  },
  achievementsGrid: {
    gap: 10,
  },
  achCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  achCardUnlocked: {
    borderColor: '#FDE68A',
    backgroundColor: '#FFFDF5',
  },
  achCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  achIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  achIconUnlocked: {
    backgroundColor: '#FEF3C7',
  },
  achIconLocked: {
    backgroundColor: '#F1F5F9',
  },
  achInfo: {
    flex: 1,
  },
  achHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  achTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  textLocked: {
    color: '#64748B',
  },
  achPoints: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
  },
  achPointsUnlocked: {
    color: '#D97706',
  },
  achDesc: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 6,
    lineHeight: 15,
  },
  unlockedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  unlockedTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10B981',
  },
  lockedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lockedTagText: {
    fontSize: 10,
    color: '#94A3B8',
  },
  seriesProgressList: {
    gap: 10,
  },
  seriesProgCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  seriesProgCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  seriesProgHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  seriesProgTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  seriesProgAuthor: {
    fontSize: 11,
    color: '#0D9488',
    marginTop: 2,
  },
  seriesProgPercent: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0D9488',
  },
  seriesProgBarBg: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  seriesProgBarFill: {
    height: '100%',
    backgroundColor: '#0D9488',
    borderRadius: 3,
  },
  seriesProgFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seriesProgCount: {
    fontSize: 11,
    color: '#64748B',
  },
  completedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  completedPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#047857',
  },
  textLight: {
    color: '#F8FAFC',
  },
  textMutedDark: {
    color: '#94A3B8',
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  // Student Rank & Knowledge XP Styles
  rankCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  rankCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  rankTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  rankBadgeBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rankBadgeEmoji: {
    fontSize: 22,
  },
  rankInfo: {
    flex: 1,
  },
  rankLevelLabel: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  rankTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginVertical: 1,
  },
  rankXpText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  certificateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 8,
  },
  certificateBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
  },
  rankTrack: {
    height: 7,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  rankFill: {
    height: '100%',
    borderRadius: 4,
  },
  // Certificate Modal Styles
  certOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  certBox: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  certBoxDark: {
    backgroundColor: '#1E293B',
  },
  certBorderOuter: {
    borderWidth: 3,
    borderColor: '#B45309',
    borderRadius: 14,
    margin: 8,
    padding: 4,
  },
  certBorderInner: {
    borderWidth: 1,
    borderColor: '#D97706',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    position: 'relative',
  },
  certCloseBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
  },
  certBismillah: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#78350F',
    marginBottom: 4,
    textAlign: 'center',
  },
  certCenterName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0D9488',
    textAlign: 'center',
  },
  certArabicCenter: {
    fontSize: 10,
    color: '#0F766E',
    textAlign: 'center',
    marginBottom: 8,
  },
  certDivider: {
    width: '60%',
    height: 1,
    backgroundColor: '#D97706',
    marginVertical: 8,
  },
  certMainTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#78350F',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  certArabicTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
    textAlign: 'center',
    marginBottom: 10,
  },
  certPresentedTo: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  certStudentName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#042F2E',
    marginVertical: 4,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  certBody: {
    fontSize: 11,
    color: '#334155',
    textAlign: 'center',
    lineHeight: 18,
    marginVertical: 10,
    paddingHorizontal: 8,
  },
  certSealRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    width: '100%',
    marginVertical: 10,
    paddingTop: 8,
    borderTopWidth: 0.5,
    borderTopColor: '#E2E8F0',
  },
  certSeal: {
    alignItems: 'center',
  },
  certSealText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#B45309',
    marginTop: 2,
  },
  certRankBadge: {
    alignItems: 'center',
  },
  certRankEmoji: {
    fontSize: 22,
  },
  certRankName: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0D9488',
    marginTop: 2,
  },
  certActionRow: {
    width: '100%',
    marginTop: 8,
  },
  certShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0D9488',
    paddingVertical: 10,
    borderRadius: 10,
  },
  certShareBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  authBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  signupCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#99F6E4',
    marginTop: 4,
  },
  signupCtaBtnDark: {
    backgroundColor: '#134E4A',
    borderColor: '#0F766E',
  },
  signupCtaText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D9488',
  },
  switchAccountBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  switchAccountBtnDark: {
    backgroundColor: '#134E4A',
    borderColor: '#0F766E',
  },
  switchAccountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0D9488',
  },
  weekTotalBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0D9488',
  },
  weekBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
    height: 105,
    paddingTop: 6,
  },
  weekBarCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  weekBarMin: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 4,
    minHeight: 12,
  },
  weekBarTrack: {
    width: '72%',
    height: 58,
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  weekBarTrackDark: {
    backgroundColor: '#0F172A',
  },
  weekBarFill: {
    width: '100%',
    borderRadius: 6,
  },
  weekBarLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 5,
  },
  achBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    marginBottom: 4,
  },
  achBarBg: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  achBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  achRatioText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  catDotIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
});

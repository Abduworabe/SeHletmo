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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';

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
    series,
    getSeriesProgress,
    language,
    theme,
    isRTL,
  } = useApp();

  const isDark = theme === 'dark';
  const [activeTab, setActiveTab] = useState('achievements'); // 'achievements' | 'series'
  const [showCertificate, setShowCertificate] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(user?.name || '');

  if (!visible) return null;

  const currentRank = getStudentRank ? getStudentRank(userXP || 0) : { level: 1, name_am: 'ጀማሪ ጧሊብ', color: '#0D9488', minXp: 0, nextXp: 200, badge: '🥉' };
  const currentMinXp = currentRank.minXp || 0;
  const nextRankXp = currentRank.nextXp || 200;
  const xpPercent = Math.min(100, Math.round((((userXP || 0) - currentMinXp) / Math.max(1, nextRankXp - currentMinXp)) * 100));

  const goalPercent = Math.min(
    100,
    Math.round((listeningStats.todayMinutes / (user.dailyGoalMinutes || 30)) * 100)
  );

  const totalHours = (listeningStats.totalMinutes / 60).toFixed(1);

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
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, isDark && styles.containerDark]}>
        {/* Top Header */}
        <View style={[styles.header, isDark && styles.headerDark, isRTL && styles.rtlRow]}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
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
                  {user.email || (language === 'ar' ? 'حساب محلي بدون مزامنة' : 'ያልተመዘገበ አካውንት')}
                </Text>

                <Text style={styles.streakLabel}>
                  🔥 {listeningStats.streakDays} {language === 'ar' ? 'أيام متتالية' : 'ቀናት ተከታታይ'}
                </Text>
              </View>
            </View>

            {/* Auth CTA */}
            {!user.isLoggedIn ? (
              <TouchableOpacity
                style={styles.loginCtaBtn}
                onPress={() => {
                  onClose();
                  setAuthModalMode('login');
                  setIsAuthModalVisible(true);
                }}
              >
                <Ionicons name="log-in-outline" size={18} color="#FFFFFF" />
                <Text style={styles.loginCtaText}>
                  {language === 'ar' ? 'تسجيل الدخول للمزامنة' : 'ውጤቶችዎን ለማስቀመጥ ይግቡ (Sign In)'}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.logoutBtn} onPress={logoutUser}>
                <Ionicons name="log-out-outline" size={16} color="#EF4444" />
                <Text style={styles.logoutText}>
                  {language === 'ar' ? 'تسجيل الخروج' : 'ውጣ (Sign Out)'}
                </Text>
              </TouchableOpacity>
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

          {/* Lifetime Statistics Counters */}
          <View style={[styles.statsRow, isRTL && styles.rtlRow]}>
            <View style={[styles.statBox, isDark && styles.statBoxDark]}>
              <Ionicons name="time" size={20} color="#0D9488" />
              <Text style={[styles.statNumber, isDark && styles.textLight]}>{totalHours}h</Text>
              <Text style={[styles.statLabel, isDark && styles.textMutedDark]}>
                {language === 'ar' ? 'ساعات الاستماع' : 'ጠቅላላ ሰዓት'}
              </Text>
            </View>

            <View style={[styles.statBox, isDark && styles.statBoxDark]}>
              <Ionicons name="checkmark-done-circle" size={20} color="#10B981" />
              <Text style={[styles.statNumber, isDark && styles.textLight]}>
                {completedLessonIds.size}
              </Text>
              <Text style={[styles.statLabel, isDark && styles.textMutedDark]}>
                {language === 'ar' ? 'دروس مكتملة' : 'የተጠናቀቁ ደርሶች'}
              </Text>
            </View>

            <View style={[styles.statBox, isDark && styles.statBoxDark]}>
              <Ionicons name="trophy" size={20} color="#F59E0B" />
              <Text style={[styles.statNumber, isDark && styles.textLight]}>
                {unlockedAchievementIds.size} / {achievementsList.length}
              </Text>
              <Text style={[styles.statLabel, isDark && styles.textMutedDark]}>
                {language === 'ar' ? 'إنجازات' : 'ሜዳሊያዎች'}
              </Text>
            </View>
          </View>

          {/* Tab Selector: Achievements vs Series Progress */}
          <View style={[styles.segmentedTabBar, isDark && styles.segmentedTabBarDark]}>
            <TouchableOpacity
              style={[
                styles.segmentItem,
                activeTab === 'achievements' && styles.segmentItemActive,
              ]}
              onPress={() => setActiveTab('achievements')}
            >
              <Text
                style={[
                  styles.segmentText,
                  activeTab === 'achievements' && styles.segmentTextActive,
                ]}
              >
                🏆 {language === 'ar' ? 'الميداليات والإنجازات' : 'የተገኙ ሜዳሊያዎች'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.segmentItem, activeTab === 'series' && styles.segmentItemActive]}
              onPress={() => setActiveTab('series')}
            >
              <Text
                style={[
                  styles.segmentText,
                  activeTab === 'series' && styles.segmentTextActive,
                ]}
              >
                📚 {language === 'ar' ? 'تقدم السلاسل' : 'የኪታቦች ሂደት'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Section A: Achievements Gallery */}
          {activeTab === 'achievements' && (
            <View style={styles.achievementsGrid}>
              {achievementsList.map((ach) => {
                const isUnlocked = unlockedAchievementIds.has(ach.id);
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

                      {isUnlocked ? (
                        <View style={styles.unlockedTag}>
                          <Ionicons name="checkmark-circle" size={13} color="#10B981" />
                          <Text style={styles.unlockedTagText}>
                            {language === 'ar' ? 'تم الفتح' : 'ተከፍቷል'}
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.lockedTag}>
                          <Ionicons name="lock-closed" size={11} color="#94A3B8" />
                          <Text style={styles.lockedTagText}>
                            {language === 'ar' ? 'قيد الإنجاز' : 'በሂደት ላይ'}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Section B: Series Progress Tracker */}
          {activeTab === 'series' && (
            <View style={styles.seriesProgressList}>
              {[...series]
                .sort((a, b) => getSeriesProgress(b.id).completed - getSeriesProgress(a.id).completed)
                .map((s) => {
                  const prog = getSeriesProgress(s.id);
                  const sTitle =
                    language === 'ar' ? s.title_ar : language === 'am' ? s.title_am : s.title_en;

                  return (
                    <View
                      key={s.id}
                      style={[styles.seriesProgCard, isDark && styles.seriesProgCardDark]}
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
                    </View>
                  );
                })}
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
});

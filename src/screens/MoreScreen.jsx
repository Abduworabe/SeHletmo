import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Share,
  Linking,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { SHEIKH_INFO } from '../data/initialCatalog';
import { AppLogo } from '../components/AppLogo';
import {
  DEFAULT_PROXY_PRESETS,
  getProxyOrigin,
} from '../config/streamConfig';
import { GITHUB_RELEASES_PAGE } from '../services/appUpdateService';
import { getThemeTokens } from '../theme/palette';

const DEVELOPER_INFO = {
  name: 'Abdilkerim Juhar',
  role_en: 'AI Engineer',
  role_am: 'AI Engineer (የአርቲፊሻል ኢንተለጀንስ መሐንዲስ)',
  role_ar: 'مهندس ذكاء اصطناعي (AI Engineer)',
  email: 'abdilkerimjuhar@gmail.com',
  phone: '0982580952',
};

export const MoreScreen = ({ onOpenProfile }) => {
  const {
    t,
    language,
    setLanguage,
    isRTL,
    theme,
    setTheme,
    fontSize,
    setFontSize,
    notificationTopics,
    toggleNotificationTopic,
    syncWithTelegram,
    isSyncing,
    resetOnboarding,
    user,
    listeningStats,
    unlockedAchievementIds,
    setIsAuthModalVisible,
    setAuthModalMode,
    customProxyOrigin,
    updateCustomProxyOrigin,
    appVersionInfo,
    appUpdateInfo,
    isCheckingAppUpdate,
    apkDownloadProgress,
    checkForAppUpdates,
    installPendingAppUpdate,
    setIsAdminDashboardVisible,
    setIsUserDashboardVisible,
    isCurrentUserAdmin,
    setIsSuperAdminMode,
  } = useApp();

  const isDark = theme === 'dark';
  const T = getThemeTokens(isDark);
  const [isProxyEditorOpen, setIsProxyEditorOpen] = useState(false);
  const [proxyInput, setProxyInput] = useState(customProxyOrigin || getProxyOrigin());
  const [versionTapCount, setVersionTapCount] = useState(0);

  const toggleProxyEditor = () => {
    setProxyInput(customProxyOrigin || getProxyOrigin());
    setIsProxyEditorOpen((prev) => !prev);
  };

  const handleSaveProxyOrigin = (overrideValue) => {
    const nextRaw = typeof overrideValue === 'string' ? overrideValue : proxyInput;
    const savedOrigin = updateCustomProxyOrigin(nextRaw);
    setProxyInput(savedOrigin || getProxyOrigin());
    setIsProxyEditorOpen(false);
    Alert.alert(
      language === 'am' ? 'የሰርቨር አድራሻ ተቀምጧል' : language === 'ar' ? 'تم حفظ عنوان الخادم' : 'Server URL Updated',
      savedOrigin || (language === 'am' ? 'ራስ-ሰር (Auto LAN)' : `Auto (${getProxyOrigin()})`)
    );
  };

  const languages = [
    { code: 'am', label: 'አማርኛ (Amharic)' },
    { code: 'ar', label: 'العربية (Arabic)' },
    { code: 'en', label: 'English' },
  ];

  const onShareApp = async () => {
    try {
      await Share.share({
        title: t.appTitle,
        message: `${t.appTitle}\n${SHEIKH_INFO.name_am}\n${SHEIKH_INFO.telegram_url || 'https://t.me/abdulham'}`,
      });
    } catch (e) {
      console.warn(e);
    }
  };

  const openDeveloperUrl = async (url, fallbackValue) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        t.developer || 'Developer & Support',
        fallbackValue,
        [{ text: 'OK' }]
      );
    }
  };

  const onRateApp = () => {
    Alert.alert(
      language === 'ar' ? 'تقييم التطبيق' : language === 'am' ? 'መተግበሪያውን ይገምግሙ' : 'Rate Islamic Lessons',
      language === 'ar'
        ? 'جزاكم الله خيراً لدعمكم ونشركم للعلم النافع.'
        : language === 'am'
          ? 'ስለ ድጋፍዎ እና ጠቃሚ እውቀትን ስላሰራጩ ጀዛኩሙላሁ ኸይረን!'
          : 'Thank you for supporting and sharing beneficial knowledge! ★★★★★',
      [{ text: 'OK' }]
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: T.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile, Account & Achievements Quick Tile */}
      {onOpenProfile && (
        <View style={[styles.profileBannerWrap, T.cardShadow]}>
          <View pointerEvents="none" style={styles.profileBannerGlow} />
          <TouchableOpacity
            style={[styles.profileBannerInner, isRTL && styles.rtlRow]}
            onPress={onOpenProfile}
            activeOpacity={0.8}
          >
            <View style={styles.profileAvatarMini}>
              <Ionicons name="person" size={24} color="#022C22" />
            </View>
            <View style={[styles.profileBannerInfo, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={styles.profileBannerName}>{user.name}</Text>
              <Text style={styles.profileAccountSub} numberOfLines={1}>
                {user.isLoggedIn && user.email
                  ? user.email
                  : language === 'ar'
                    ? 'ضيف • قم بتسجيل الدخول أو إنشاء حساب'
                    : language === 'am'
                      ? 'እንግዳ • ለመመዝገብ ወይም ለመግባት ይንኩ'
                      : 'Guest • Sign In or Create Offline Account'}
              </Text>
              <Text style={styles.profileBannerStats}>
                🔥 {listeningStats.streakDays}{' '}
                {language === 'ar' ? 'أيام متتالية' : language === 'am' ? 'ቀን ተከታታይ' : 'day streak'} • 🏆{' '}
                {unlockedAchievementIds.size}{' '}
                {language === 'ar' ? 'إنجازات' : language === 'am' ? 'ሜዳሊያዎች' : 'badges'}
              </Text>
            </View>
            <Ionicons
              name={isRTL ? 'chevron-back' : 'chevron-forward'}
              size={20}
              color="#FDE68A"
            />
          </TouchableOpacity>

          {!user.isLoggedIn && (
            <View style={[styles.moreAuthRow, isRTL && styles.rtlRow]}>
              <TouchableOpacity
                style={styles.moreSignInBtn}
                onPress={() => {
                  setAuthModalMode('login');
                  setIsAuthModalVisible(true);
                }}
              >
                <Ionicons name="log-in-outline" size={15} color="#022C22" />
                <Text style={styles.moreSignInText}>
                  {language === 'ar' ? 'تسجيل الدخول' : language === 'am' ? 'ግባ (Sign In)' : 'Sign In'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.moreSignUpBtn}
                onPress={() => {
                  setAuthModalMode('signup');
                  setIsAuthModalVisible(true);
                }}
              >
                <Ionicons name="person-add-outline" size={15} color="#FFFFFF" />
                <Text style={styles.moreSignUpText}>
                  {language === 'ar' ? 'حساب جديد' : language === 'am' ? 'ተመዝገብ (Sign Up)' : 'Sign Up'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Quick Dashboards Card */}
      <View style={[styles.channelCard, isDark && styles.cardDark, T.cardShadow, { gap: 10 }]}>
        <TouchableOpacity
          style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 12, paddingVertical: 4 }}
          onPress={() => setIsUserDashboardVisible(true)}
        >
          <View style={[styles.rowIconBox, { backgroundColor: isDark ? '#312E81' : '#EEF2FF' }]}>
            <Ionicons name="stats-chart" size={18} color="#4F46E5" />
          </View>
          <Text style={[{ flex: 1, fontSize: 14, fontWeight: '800', color: T.text }]}>
            {language === 'am' ? 'የተማሪ ዳሽቦርድ፣ ግቦች & Activity Graph' : 'Student Dashboard, Goals & Activity Graph'}
          </Text>
          <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color="#4F46E5" />
        </TouchableOpacity>
        {isCurrentUserAdmin && (
          <TouchableOpacity
            style={{
              flexDirection: isRTL ? 'row-reverse' : 'row',
              alignItems: 'center',
              gap: 12,
              paddingTop: 10,
              borderTopWidth: 1,
              borderTopColor: T.border,
            }}
            onPress={() => setIsAdminDashboardVisible(true)}
          >
            <View style={[styles.rowIconBox, { backgroundColor: isDark ? '#451A03' : '#FEF3C7' }]}>
              <Ionicons name="shield-checkmark" size={18} color="#D97706" />
            </View>
            <Text style={[{ flex: 1, fontSize: 14, fontWeight: '800', color: T.text }]}>
              {language === 'am' ? 'አድሚን ዳሽቦርድ (Admin Control Panel)' : 'Admin Dashboard (Manage Content & Users)'}
            </Text>
            <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color="#D97706" />
          </TouchableOpacity>
        )}
      </View>

      {/* Official Telegram Channel Card */}
      <View style={[styles.channelCard, { borderColor: isDark ? '#0369A1' : '#BAE6FD' }, isDark && styles.cardDark, T.cardShadow]}>
        <View style={[styles.channelRow, isRTL && styles.rtlRow]}>
          <AppLogo size={52} showText={false} />
          <View style={[styles.channelInfo, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={[styles.channelTitle, isDark && styles.textLight]} numberOfLines={2}>
              {language === 'ar'
                ? SHEIKH_INFO.name_ar
                : language === 'am'
                  ? SHEIKH_INFO.name_am
                  : SHEIKH_INFO.name_en}
            </Text>
            <Text style={styles.channelSubscribers}>
              {SHEIKH_INFO.subscribers} Subscribers • {SHEIKH_INFO.telegram_channel || '@abdulham'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.openTelegramBtn}
          onPress={() => Linking.openURL(SHEIKH_INFO.telegram_url || 'https://t.me/abdulham').catch(() => { })}
          activeOpacity={0.8}
        >
          <Ionicons name="paper-plane" size={16} color="#FFFFFF" />
          <Text style={styles.openTelegramBtnText}>
            {language === 'ar' ? 'فتح قناة التليجرام الرسمية' : language === 'am' ? 'ይፋዊ የቴሌግራም ቻናል ክፈት' : 'Open Telegram Channel'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Language Section (FR-APP-70) */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
          {t.language}
        </Text>
        <View style={[styles.card, isDark && styles.cardDark]}>
          {languages.map((item, idx) => (
            <TouchableOpacity
              key={item.code}
              style={[
                styles.langOption,
                isRTL && styles.rtlRow,
                idx > 0 && styles.borderTop,
                isDark && styles.borderDark,
              ]}
              onPress={() => setLanguage(item.code)}
            >
              <Text
                style={[
                  styles.optionLabel,
                  isDark && styles.textLight,
                  language === item.code && styles.activeOptionLabel,
                ]}
              >
                {item.label}
              </Text>
              {language === item.code && (
                <Ionicons name="checkmark-circle" size={20} color="#0D9488" />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Appearance & Font Size */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
          {t.theme}
        </Text>
        <View style={[styles.card, isDark && styles.cardDark]}>
          <View style={[styles.switchRow, isRTL && styles.rtlRow]}>
            <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
              <Ionicons
                name={isDark ? 'moon' : 'sunny'}
                size={20}
                color={isDark ? '#FBBF24' : '#0F766E'}
              />
              <Text style={[styles.rowLabel, isDark && styles.textLight]}>
                {isDark ? t.dark : t.light}
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={(val) => setTheme(val ? 'dark' : 'light')}
              trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.switchRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}>
            <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
              <Ionicons name="text-outline" size={20} color="#0D9488" />
              <Text style={[styles.rowLabel, isDark && styles.textLight]}>
                {language === 'ar' ? 'تكبير حجم الخط' : language === 'am' ? 'ትልቅ የጽሑፍ መጠን' : 'Large Text Font'}
              </Text>
            </View>
            <Switch
              value={fontSize === 'large'}
              onValueChange={(val) => setFontSize(val ? 'large' : 'normal')}
              trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>
      </View>

      {/* Channel Sync & Setup Tools */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
          {language === 'ar' ? 'المزامنة والإعداد' : language === 'am' ? 'ማመሳሰልና ማስተካከያ' : 'Sync & Setup'}
        </Text>
        <View style={[styles.card, isDark && styles.cardDark]}>
          <TouchableOpacity
            style={[styles.actionRow, isRTL && styles.rtlRow]}
            onPress={() => syncWithTelegram(true)}
            disabled={isSyncing}
          >
            <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
              <Ionicons name="sync-outline" size={20} color="#0D9488" />
              <View>
                <Text style={[styles.rowLabel, isDark && styles.textLight]}>
                  {language === 'ar'
                    ? 'تحديث الدروس من @abdulham'
                    : language === 'am'
                      ? 'አዳዲስ ደርሶችን ከ@abdulham አምጣ'
                      : 'Check for New Lessons (@abdulham)'}
                </Text>
                <Text style={[styles.actionSub, isDark && styles.textMutedDark]}>
                  {isSyncing
                    ? language === 'am' ? 'በማመሳሰል ላይ...' : 'Syncing...'
                    : language === 'am' ? 'የቅርብ ጊዜ ትምህርቶችን ይፈትሻል' : 'Fetches newly posted channel audio lessons'}
                </Text>
              </View>
            </View>
            <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}
            onPress={() => checkForAppUpdates(false)}
            disabled={isCheckingAppUpdate || apkDownloadProgress !== null}
          >
            <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
              <Ionicons name="cloud-download-outline" size={20} color="#0D9488" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowLabel, isDark && styles.textLight]}>
                  {language === 'ar'
                    ? 'تحديث التطبيق'
                    : language === 'am'
                      ? 'የመተግበሪያ ማሻሻያ'
                      : 'App Updates'}
                </Text>
                <Text style={[styles.actionSub, isDark && styles.textMutedDark]}>
                  {apkDownloadProgress !== null
                    ? `${language === 'am' ? 'ማሻሻያ በመውረድ ላይ' : 'Downloading Update'}: ${apkDownloadProgress}%`
                    : isCheckingAppUpdate
                      ? language === 'am'
                        ? 'አዲስ ማሻሻያ በመፈለግ ላይ...'
                        : 'Checking for updates...'
                      : appUpdateInfo?.hasUpdate
                        ? `v${appUpdateInfo.remoteVersion} ${language === 'am' ? 'ዝግጁ ነው!' : 'available!'}`
                        : `${language === 'am' ? 'አሁን ያለው' : 'Current'}: v${appVersionInfo?.version || '1.0.0'}${isCurrentUserAdmin && appVersionInfo?.repo ? ` • ${appVersionInfo.repo}` : ''}`}
                </Text>
              </View>
            </View>
            {isCheckingAppUpdate || apkDownloadProgress !== null ? (
              <ActivityIndicator size="small" color="#0D9488" />
            ) : (
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color="#94A3B8" />
            )}
          </TouchableOpacity>

          {appUpdateInfo?.apkUrl && (
            <TouchableOpacity
              style={[styles.updateBannerBtn, isDark && styles.updateBannerBtnDark]}
              onPress={() => installPendingAppUpdate(appUpdateInfo.apkUrl)}
              disabled={apkDownloadProgress !== null}
            >
              <Ionicons name="download-outline" size={16} color="#FFFFFF" />
              <Text style={styles.updateBannerBtnText}>
                {apkDownloadProgress !== null
                  ? `${apkDownloadProgress}%`
                  : `${language === 'am' ? 'አዲሱን APK ጫን' : 'Install APK'} (v${appUpdateInfo.remoteVersion}${appUpdateInfo.apkSizeMB ? ` • ${appUpdateInfo.apkSizeMB} MB` : ''})`}
              </Text>
            </TouchableOpacity>
          )}

          {isCurrentUserAdmin && (
            <>
              <TouchableOpacity
                style={[styles.actionRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}
                onPress={toggleProxyEditor}
              >
                <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
                  <Ionicons name="server-outline" size={20} color="#0D9488" />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowLabel, isDark && styles.textLight]}>
                      {language === 'ar'
                        ? 'عنوان خادم البث'
                        : language === 'am'
                          ? 'የድምፅ እና PDF ሰርቨር አድራሻ'
                          : 'Audio & PDF Server URL'}
                    </Text>
                    <Text style={[styles.actionSub, isDark && styles.textMutedDark]} numberOfLines={1}>
                      {customProxyOrigin || `Auto (${getProxyOrigin()})`}
                    </Text>
                  </View>
                </View>
                <Ionicons name={isProxyEditorOpen ? 'chevron-up' : 'chevron-down'} size={18} color="#94A3B8" />
              </TouchableOpacity>

              {isProxyEditorOpen && (
                <View style={[styles.proxyEditorWrap, isDark && styles.borderDark]}>
                  <TextInput
                    style={[styles.proxyInput, isDark && styles.proxyInputDark]}
                    value={proxyInput}
                    onChangeText={setProxyInput}
                    placeholder="http://192.168.137.1:8000"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <View style={styles.proxyPresetRow}>
                    {DEFAULT_PROXY_PRESETS.map((preset) => (
                      <TouchableOpacity
                        key={preset.id}
                        style={[styles.proxyChip, isDark && styles.proxyChipDark]}
                        onPress={() => handleSaveProxyOrigin(preset.origin)}
                      >
                        <Text style={styles.proxyChipText}>{preset.label}</Text>
                      </TouchableOpacity>
                    ))}
                    <TouchableOpacity
                      style={[styles.proxyChip, isDark && styles.proxyChipDark]}
                      onPress={() => handleSaveProxyOrigin('')}
                    >
                      <Text style={styles.proxyChipText}>Auto</Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity style={styles.proxySaveBtn} onPress={() => handleSaveProxyOrigin()}>
                    <Text style={styles.proxySaveText}>
                      {language === 'ar' ? 'حفظ العنوان' : language === 'am' ? 'አስቀምጥ (Save URL)' : 'Save Server URL'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}

          <TouchableOpacity
            style={[styles.actionRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}
            onPress={() => resetOnboarding()}
          >
            <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
              <Ionicons name="sparkles-outline" size={20} color="#0D9488" />
              <View>
                <Text style={[styles.rowLabel, isDark && styles.textLight]}>
                  {language === 'ar'
                    ? 'دليل اللغة والإعداد الأولي'
                    : language === 'am'
                      ? 'የመጀመሪያ ቋንቋና አጠቃቀም መምሪያ'
                      : 'Language & Setup Guide'}
                </Text>
                <Text style={[styles.actionSub, isDark && styles.textMutedDark]}>
                  {language === 'am' ? 'የቋንቋ ምርጫና መግቢያ ገጽን ይከፍታል' : 'Opens welcome language and offline overview'}
                </Text>
              </View>
            </View>
            <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color="#94A3B8" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Notifications Preferences */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
          {t.notifications}
        </Text>
        <View style={[styles.card, isDark && styles.cardDark]}>
          {[
            {
              key: 'lessons',
              label:
                language === 'ar'
                  ? 'الدروس والسلاسل الجديدة'
                  : language === 'am'
                    ? 'አዳዲስ ደርሶችና ተከታታይ ኪታቦች'
                    : 'New Lessons & Series',
            },
            {
              key: 'fatwa',
              label:
                language === 'ar'
                  ? 'الفتاوى والأسئلة'
                  : language === 'am'
                    ? 'ፈታዋዎችና መልሶች'
                    : 'Fatwas & Answers',
            },
            {
              key: 'khutbah',
              label:
                language === 'ar'
                  ? 'تنبيهات خطبة الجمعة'
                  : language === 'am'
                    ? 'የጁሙዓ ኹጥባ ማስታወሻዎች'
                    : 'Friday Khutbah Reminders',
            },
          ].map((topic, idx) => (
            <View
              key={topic.key}
              style={[
                styles.switchRow,
                isRTL && styles.rtlRow,
                idx > 0 && styles.borderTop,
                isDark && styles.borderDark,
              ]}
            >
              <Text style={[styles.rowLabel, isDark && styles.textLight]}>{topic.label}</Text>
              <Switch
                value={notificationTopics[topic.key]}
                onValueChange={() => toggleNotificationTopic(topic.key)}
                trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
                thumbColor="#FFFFFF"
              />
            </View>
          ))}
        </View>
      </View>

      {/* Share & Feedback (FR-APP-75) */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
          {language === 'ar' ? 'المشاركة والتقييم' : language === 'am' ? 'ማጋራትና አስተያየት' : 'Share & Support'}
        </Text>
        <View style={[styles.card, isDark && styles.cardDark]}>
          <TouchableOpacity
            style={[styles.actionRow, isRTL && styles.rtlRow]}
            onPress={onShareApp}
          >
            <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
              <Ionicons name="share-social-outline" size={20} color="#0D9488" />
              <Text style={[styles.rowLabel, isDark && styles.textLight]}>
                {language === 'ar' ? 'مشاركة رابط التطبيق' : language === 'am' ? 'የመተግበሪያውን ሊንክ አጋራ' : 'Share App Link'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}
            onPress={onRateApp}
          >
            <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
              <Ionicons name="star-outline" size={20} color="#F59E0B" />
              <Text style={[styles.rowLabel, isDark && styles.textLight]}>
                {language === 'ar' ? 'تقييم التطبيق في المتجر' : language === 'am' ? 'መተግበሪያውን ደረጃ ይስጡ' : 'Rate App'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </TouchableOpacity>
        </View>
      </View>

      {/* About & General Information (FR-APP-73) */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
          {t.about}
        </Text>
        <View style={[styles.card, isDark && styles.cardDark]}>
          <TouchableOpacity
            style={[styles.infoRow, isRTL && styles.rtlRow]}
            activeOpacity={0.8}
            onPress={() => {
              const next = versionTapCount + 1;
              if (next >= 5) {
                setVersionTapCount(0);
                setIsSuperAdminMode(true);
                setIsAdminDashboardVisible(true);
              } else {
                setVersionTapCount(next);
              }
            }}
          >
            <Text style={[styles.rowLabel, isDark && styles.textLight]}>{t.version}</Text>
            <Text style={[styles.infoValue, isDark && styles.textMutedDark]}>
              v{appVersionInfo?.version || '1.0.0'} (Build {appVersionInfo?.versionCode || 1})
            </Text>
          </TouchableOpacity>

          {isCurrentUserAdmin && (
            <TouchableOpacity
              style={[styles.infoRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}
              onPress={() => Linking.openURL(GITHUB_RELEASES_PAGE).catch(() => { })}
            >
              <Text style={[styles.rowLabel, isDark && styles.textLight]}>
                {language === 'ar' ? 'مستودع التحديثات' : language === 'am' ? 'GitHub ማሻሻያ (Releases)' : 'GitHub Updates'}
              </Text>
              <Text style={[styles.infoValue, { color: '#0D9488' }]}>
                {appVersionInfo?.repo || 'Abduworabe/SeHletmo'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.infoRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}
            onPress={() => Linking.openURL('https://t.me/Abdu_1_dev').catch(() => { })}
          >
            <Text style={[styles.rowLabel, isDark && styles.textLight]}>{t.contact}</Text>
            <Text style={[styles.infoValue, { color: '#0D9488' }]}>
              @Abdu_1_dev
            </Text>
          </TouchableOpacity>

          <View style={[styles.infoRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}>
            <Text style={[styles.rowLabel, isDark && styles.textLight]}>{t.privacyPolicy}</Text>
            <Text style={[styles.infoValue, isDark && styles.textMutedDark]}>
              {language === 'ar'
                ? 'تخزين محلي خاص'
                : language === 'am'
                  ? 'በስልክዎ ላይ የሚቀመጥ (Private)'
                  : 'Offline & Private Local Storage'}
            </Text>
          </View>
        </View>
      </View>

      {/* Developer Info & Direct Support */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
          {t.developer}
        </Text>
        <View style={[styles.devCard, isDark && styles.cardDark]}>
          <View style={[styles.devHeaderRow, isRTL && styles.rtlRow]}>
            <View style={[styles.devAvatar, isDark && styles.devAvatarDark]}>
              <Ionicons name="code-slash" size={22} color="#0D9488" />
            </View>
            <View style={[styles.devInfoCol, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.devName, isDark && styles.textLight]}>{DEVELOPER_INFO.name}</Text>
              <View style={[styles.devRoleBadge, isDark && styles.devRoleBadgeDark]}>
                <Ionicons name="hardware-chip-outline" size={12} color="#0D9488" />
                <Text style={styles.devRoleText}>
                  {language === 'ar'
                    ? DEVELOPER_INFO.role_ar
                    : language === 'am'
                      ? DEVELOPER_INFO.role_am
                      : DEVELOPER_INFO.role_en}
                </Text>
              </View>
            </View>
          </View>

          <Text style={[styles.devSubtitle, isDark && styles.textMutedDark, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? 'للاستفسارات التقنية، الاقتراحات، أو الإبلاغ عن أي مشكلة يمكنك التواصل في أي وقت:'
              : language === 'am'
                ? 'ለቴክኒክ እገዛ፣ ለአስተያየት ወይም ማንኛውንም ጥያቄ ለማቅረብ በማንኛውም ጊዜ ያግኙኝ፦'
                : 'Have feedback, feature requests, or need support? Reach out anytime:'}
          </Text>

          <TouchableOpacity
            style={[styles.actionRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}
            onPress={() =>
              openDeveloperUrl(
                `mailto:${DEVELOPER_INFO.email}?subject=${encodeURIComponent('SeHletmo Islamic App Inquiry')}`,
                DEVELOPER_INFO.email
              )
            }
            activeOpacity={0.75}
          >
            <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
              <Ionicons name="mail-outline" size={20} color="#0D9488" />
              <View style={isRTL ? { alignItems: 'flex-end' } : undefined}>
                <Text style={[styles.actionSub, isDark && styles.textMutedDark]}>
                  {language === 'ar' ? 'البريد الإلكتروني' : language === 'am' ? 'ኢሜይል (Email)' : 'Email'}
                </Text>
                <Text style={[styles.rowLabel, isDark && styles.textLight]} selectable>
                  {DEVELOPER_INFO.email}
                </Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={18} color="#0D9488" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}
            onPress={() => openDeveloperUrl(`tel:${DEVELOPER_INFO.phone}`, DEVELOPER_INFO.phone)}
            activeOpacity={0.75}
          >
            <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
              <Ionicons name="call-outline" size={20} color="#0D9488" />
              <View style={isRTL ? { alignItems: 'flex-end' } : undefined}>
                <Text style={[styles.actionSub, isDark && styles.textMutedDark]}>
                  {language === 'ar' ? 'رقم الهاتف' : language === 'am' ? 'ስልክ ቁጥር (Phone)' : 'Phone'}
                </Text>
                <Text style={[styles.rowLabel, isDark && styles.textLight]} selectable>
                  {DEVELOPER_INFO.phone}
                </Text>
              </View>
            </View>
            <Ionicons name="call" size={18} color="#0D9488" />
          </TouchableOpacity>
        </View>
      </View>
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
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 9,
  },
  textLight: {
    color: '#F8FAFC',
  },
  textMutedDark: {
    color: '#94A3B8',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#DCE7E4',
  },
  cardDark: {
    backgroundColor: '#101D2C',
    borderColor: '#203247',
  },
  rowIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  optionLabel: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '600',
  },
  activeOptionLabel: {
    color: '#0D9488',
    fontWeight: '800',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  actionSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  rowLabel: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  infoValue: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  borderTop: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  borderDark: {
    borderTopColor: '#334155',
  },
  channelCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  channelAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: '#0D9488',
  },
  channelInfo: {
    flex: 1,
  },
  channelTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  channelSubscribers: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '600',
  },
  openTelegramBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0284C7',
    paddingVertical: 10,
    borderRadius: 12,
  },
  openTelegramBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  profileBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  profileBannerWrap: {
    backgroundColor: '#033429',
    borderRadius: 22,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#14B8A6',
    overflow: 'hidden',
    position: 'relative',
  },
  profileBannerGlow: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(20, 184, 166, 0.22)',
  },
  profileBannerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileAccountSub: {
    fontSize: 11.5,
    color: '#CCFBF1',
    marginBottom: 3,
  },
  moreAuthRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.16)',
  },
  moreSignInBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FDE68A',
    paddingVertical: 10,
    borderRadius: 12,
  },
  moreSignInText: {
    color: '#022C22',
    fontSize: 12.5,
    fontWeight: '800',
  },
  moreSignUpBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(20, 184, 166, 0.24)',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.45)',
  },
  moreSignUpBtnDark: {
    backgroundColor: 'rgba(20, 184, 166, 0.24)',
    borderColor: 'rgba(94, 234, 212, 0.45)',
  },
  moreSignUpText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  profileAvatarMini: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  profileBannerInfo: {
    flex: 1,
  },
  profileBannerName: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  profileBannerStats: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FDE68A',
  },
  devCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  devHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  devAvatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  devAvatarDark: {
    backgroundColor: '#134E4A',
    borderColor: '#0F766E',
  },
  devInfoCol: {
    flex: 1,
    gap: 4,
  },
  devName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  devRoleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#F0FDFA',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  devRoleBadgeDark: {
    backgroundColor: '#0F2928',
    borderColor: '#115E59',
  },
  devRoleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0D9488',
  },
  devSubtitle: {
    fontSize: 12,
    lineHeight: 18,
    color: '#64748B',
    marginBottom: 12,
  },
  updateBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  updateBannerBtnDark: {
    backgroundColor: '#0F766E',
  },
  updateBannerBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  proxyEditorWrap: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingVertical: 12,
    gap: 10,
  },
  proxyInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
  },
  proxyInputDark: {
    backgroundColor: '#0F172A',
    borderColor: '#475569',
    color: '#F8FAFC',
  },
  proxyPresetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  proxyChip: {
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  proxyChipDark: {
    backgroundColor: '#134E4A',
    borderColor: '#0F766E',
  },
  proxyChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0D9488',
  },
  proxySaveBtn: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  proxySaveText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

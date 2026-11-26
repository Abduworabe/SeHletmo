import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, Share, Image, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { SHEIKH_INFO } from '../data/initialCatalog';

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
    triggerMockPush,
    resetOnboarding,
    user,
    listeningStats,
    unlockedAchievementIds,
  } = useApp();

  const isDark = theme === 'dark';

  const languages = [
    { code: 'am', label: 'አማርኛ (Amharic)' },
    { code: 'ar', label: 'العربية (Arabic)' },
    { code: 'en', label: 'English' },
  ];

  const onShareApp = async () => {
    try {
      await Share.share({
        title: t.appTitle,
        message: `${t.appTitle} - Islamic Lessons Mobile App\nListen to lessons, read fatwas and news offline.\nDownload link: https://play.google.com/store/apps/details?id=com.islamiclessons.app`,
      });
    } catch (e) {
      console.warn(e);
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
      style={[styles.container, isDark && styles.containerDark]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile & Achievements Quick Tile */}
      {onOpenProfile && (
        <TouchableOpacity
          style={[styles.profileBanner, isDark && styles.cardDark, isRTL && styles.rtlRow]}
          onPress={onOpenProfile}
          activeOpacity={0.8}
        >
          <View style={styles.profileAvatarMini}>
            <Ionicons name="person" size={24} color="#0D9488" />
          </View>
          <View style={[styles.profileBannerInfo, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={[styles.profileBannerName, isDark && styles.textLight]}>{user.name}</Text>
            <Text style={styles.profileBannerStats}>
              🔥 {listeningStats.streakDays} ቀን ተከታታይ • 🏆 {unlockedAchievementIds.size} ሜዳሊያዎች
            </Text>
          </View>
          <Ionicons
            name={isRTL ? 'chevron-back' : 'chevron-forward'}
            size={20}
            color={isDark ? '#64748B' : '#94A3B8'}
          />
        </TouchableOpacity>
      )}

      {/* Official Telegram Channel Card */}
      <View style={[styles.channelCard, isDark && styles.cardDark]}>
        <View style={[styles.channelRow, isRTL && styles.rtlRow]}>
          <Image source={{ uri: SHEIKH_INFO.avatar_url }} style={styles.channelAvatar} />
          <View style={[styles.channelInfo, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={[styles.channelTitle, isDark && styles.textLight]} numberOfLines={2}>
              {SHEIKH_INFO.name_am}
            </Text>
            <Text style={styles.channelSubscribers}>
              {SHEIKH_INFO.subscribers} Subscribers • @{SHEIKH_INFO.channel_username}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.openTelegramBtn}
          onPress={() => Linking.openURL(SHEIKH_INFO.channel_url)}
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

      {/* Appearance & Font Size (FR-APP-70) */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
          {t.theme} & Display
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
              <Text style={[styles.rowLabel, isDark && styles.textLight]}>Large Text Font</Text>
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

      {/* Interactive Workflow Tools (W7 & W8) */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
          Workflow Simulation Tools
        </Text>
        <View style={[styles.card, isDark && styles.cardDark]}>
          <TouchableOpacity
            style={[styles.actionRow, isRTL && styles.rtlRow]}
            onPress={() => triggerMockPush()}
          >
            <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
              <Ionicons name="paper-plane-outline" size={20} color="#0D9488" />
              <View>
                <Text style={[styles.rowLabel, isDark && styles.textLight]}>
                  Test Push Notification (W7)
                </Text>
                <Text style={[styles.actionSub, isDark && styles.textMutedDark]}>
                  Triggers realistic incoming FCM new lesson alert
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}
            onPress={() => resetOnboarding()}
          >
            <View style={[styles.rowLeft, isRTL && styles.rtlRow]}>
              <Ionicons name="sparkles-outline" size={20} color="#0D9488" />
              <View>
                <Text style={[styles.rowLabel, isDark && styles.textLight]}>
                  Show First-Launch Setup (W8)
                </Text>
                <Text style={[styles.actionSub, isDark && styles.textMutedDark]}>
                  Re-test initial language & permission modal
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Notifications Preferences (FR-NOT-01 to 04) */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
          {t.notifications}
        </Text>
        <View style={[styles.card, isDark && styles.cardDark]}>
          {[
            { key: 'lessons', label: 'New Lessons & Series' },
            { key: 'news', label: 'News & Announcements' },
            { key: 'fatwa', label: 'Fatwas & Answers' },
            { key: 'khutbah', label: 'Friday Khutbah Reminders' },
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
          <View style={[styles.infoRow, isRTL && styles.rtlRow]}>
            <Text style={[styles.rowLabel, isDark && styles.textLight]}>{t.version}</Text>
            <Text style={[styles.infoValue, isDark && styles.textMutedDark]}>1.1 (Draft SRS)</Text>
          </View>

          <View style={[styles.infoRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}>
            <Text style={[styles.rowLabel, isDark && styles.textLight]}>{t.contact}</Text>
            <Text style={[styles.infoValue, { color: '#0D9488' }]}>office@sheikh-lessons.org</Text>
          </View>

          <View style={[styles.infoRow, styles.borderTop, isDark && styles.borderDark, isRTL && styles.rtlRow]}>
            <Text style={[styles.rowLabel, isDark && styles.textLight]}>{t.privacyPolicy}</Text>
            <Text style={[styles.infoValue, isDark && styles.textMutedDark]}>Standard Local Storage</Text>
          </View>
        </View>
      </View>
    </ScrollView>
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
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  textLight: {
    color: '#F8FAFC',
  },
  textMutedDark: {
    color: '#94A3B8',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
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
  profileAvatarMini: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#0D9488',
  },
  profileBannerInfo: {
    flex: 1,
  },
  profileBannerName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  profileBannerStats: {
    fontSize: 12,
    fontWeight: '600',
    color: '#D97706',
  },
});

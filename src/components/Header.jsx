import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { AppLogo } from './AppLogo';

export const Header = ({ onOpenProfile }) => {
  const {
    language,
    setLanguage,
    isRTL,
    theme,
    setTheme,
    listeningStats,
    isOffline,
    refreshNetworkStatus,
  } = useApp();
  const isDark = theme === 'dark';

  // Dynamic Hijri + Gregorian date display
  const hijriString = React.useMemo(() => {
    const now = new Date();
    const gregMonthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const gregMonthsAm = ['ጃን', 'ፌብ', 'ማር', 'ኤፕ', 'ሜይ', 'ጁን', 'ጁላ', 'ኦገ', 'ሴፕ', 'ኦክ', 'ኖቬ', 'ዲሴ'];
    const gregPart =
      language === 'am'
        ? `${now.getDate()} ${gregMonthsAm[now.getMonth()]}`
        : `${now.getDate()} ${gregMonthsEn[now.getMonth()]}`;
    try {
      const locale = language === 'ar' ? 'ar-SA-u-ca-islamic-umalqura' : 'en-u-ca-islamic-umalqura';
      const hijriFmt = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'long',
      }).format(now);
      if (hijriFmt && hijriFmt !== 'Invalid Date') {
        return `${hijriFmt} • ${gregPart}`;
      }
    } catch {
      // Fallback cleanly if Hermes Intl calendar isn't compiled
    }
    return now.toLocaleDateString(language === 'ar' ? 'ar' : 'en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }, [language]);

  const cycleLanguage = () => {
    if (language === 'am') setLanguage('ar');
    else if (language === 'ar') setLanguage('en');
    else setLanguage('am');
  };

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  return (
    <View style={[styles.headerContainer, isDark && styles.headerDark, isRTL && styles.rtlRow]}>
      {/* Brand & Scholar identity with App Logo */}
      <View style={[styles.leftSection, isRTL && styles.rtlRow]}>
        <TouchableOpacity
          style={styles.logoBtn}
          onPress={onOpenProfile}
          activeOpacity={0.8}
        >
          <AppLogo size={36} showText={false} />
        </TouchableOpacity>

        <View style={[styles.titleColumn, isRTL && { alignItems: 'flex-end' }]}>
          <Text style={[styles.appTitle, isDark && styles.textLight]} numberOfLines={1}>
            {language === 'ar' ? 'الشيخ عبد الحميد اللتمي' : 'ሸይኽ ዐብዱልሐሚድ አል–ለተሚይ'}
          </Text>
          <Text style={[styles.hijriText, isDark && styles.textMutedDark]}>{hijriString}</Text>
        </View>
      </View>

      {/* Action Controls: Offline Indicator, Streak, Profile, Language, Theme */}
      <View style={[styles.rightSection, isRTL && styles.rtlRow]}>
        {isOffline && (
          <TouchableOpacity
            onPress={refreshNetworkStatus}
            style={[styles.offlinePill, isDark && styles.offlinePillDark]}
            activeOpacity={0.7}
          >
            <Ionicons name="cloud-offline-outline" size={12} color="#D97706" />
            <Text style={styles.offlinePillText}>
              {language === 'ar' ? 'أوفلاين' : language === 'am' ? 'ከመስመር ውጭ' : 'Offline'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Streak Pill */}
        <TouchableOpacity
          onPress={onOpenProfile}
          style={[styles.streakPill, isDark && styles.streakPillDark]}
          activeOpacity={0.7}
        >
          <Text style={styles.streakFire}>🔥</Text>
          <Text style={styles.streakCount}>{listeningStats.streakDays}</Text>
        </TouchableOpacity>

        {/* Profile Avatar Button */}
        <TouchableOpacity
          onPress={onOpenProfile}
          style={[styles.profileAvatarBtn, isDark && styles.profileAvatarBtnDark]}
          activeOpacity={0.7}
        >
          <Ionicons name="person" size={15} color="#0D9488" />
        </TouchableOpacity>

        {/* Language Switch */}
        <TouchableOpacity
          onPress={cycleLanguage}
          style={[styles.langPill, isDark && styles.langPillDark]}
          activeOpacity={0.7}
        >
          <Ionicons name="globe-outline" size={13} color={isDark ? '#93C5FD' : '#047857'} />
          <Text style={[styles.langText, isDark && styles.langTextDark]}>
            {language === 'am' ? 'አማ' : language === 'ar' ? 'عربي' : 'EN'}
          </Text>
        </TouchableOpacity>

        {/* Theme Toggle */}
        <TouchableOpacity
          onPress={toggleTheme}
          style={[styles.iconButton, isDark && styles.iconButtonDark]}
          activeOpacity={0.7}
        >
          <Ionicons
            name={isDark ? 'sunny' : 'moon'}
            size={16}
            color={isDark ? '#FBBF24' : '#0F766E'}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    paddingHorizontal: 14,
    paddingTop: Platform.OS === 'android' ? 10 : 8,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerDark: {
    backgroundColor: '#0F172A',
    borderBottomColor: '#1E293B',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  logoBtn: {
    padding: 2,
  },
  titleColumn: {
    justifyContent: 'center',
    flex: 1,
  },
  appTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  hijriText: {
    fontSize: 10,
    color: '#0D9488',
    fontWeight: '600',
    marginTop: 1,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: '#FDE68A',
  },
  streakPillDark: {
    backgroundColor: '#272015',
    borderColor: '#78350F',
  },
  streakFire: {
    fontSize: 12,
  },
  streakCount: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D97706',
  },
  profileAvatarBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarBtnDark: {
    backgroundColor: '#134E4A',
    borderColor: '#0D9488',
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: '#A7F3D0',
  },
  langPillDark: {
    backgroundColor: '#064E3B',
    borderColor: '#047857',
  },
  langText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  langTextDark: {
    color: '#A7F3D0',
  },
  iconButton: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
  },
  iconButtonDark: {
    backgroundColor: '#1E293B',
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  offlinePillDark: {
    backgroundColor: '#272015',
    borderColor: '#78350F',
  },
  offlinePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#D97706',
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
});

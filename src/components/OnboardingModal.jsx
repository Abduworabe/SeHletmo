import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { AppLogo } from './AppLogo';

export const OnboardingModal = () => {
  const { hasCompletedOnboarding, completeOnboarding, language, setLanguage, t, isRTL, theme } =
    useApp();
  const isDark = theme === 'dark';

  const [step, setStep] = useState(1);

  if (hasCompletedOnboarding) return null;

  const languages = [
    { code: 'am', name: 'አማርኛ', sub: 'Amharic' },
    { code: 'ar', name: 'العربية', sub: 'Arabic (RTL)' },
    { code: 'en', name: 'English', sub: 'English' },
  ];

  return (
    <Modal visible={!hasCompletedOnboarding} animationType="fade" transparent={false}>
      <SafeAreaView style={[styles.container, isDark && styles.containerDark]}>
        <View style={styles.header}>
          <View style={styles.logoCircle}>
            <AppLogo size={68} showText={false} />
          </View>
          <Text style={[styles.welcomeTitle, isDark && styles.textLight]}>
            {language === 'ar'
              ? 'مرحباً بكم في تطبيق الدروس الإسلامية'
              : language === 'am'
              ? 'እንኳን ወደ ኢስላማዊ ትምህርቶች መተግበሪያ በደህና መጡ'
              : 'Welcome to Islamic Lessons'}
          </Text>
          <Text style={[styles.welcomeSub, isDark && styles.textMutedDark]}>
            {language === 'ar'
              ? 'دروس وفتاوى فضيلة الشيخ عبد الحميد اللتمي'
              : language === 'am'
              ? 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ ትምህርቶችና ፈታዋዎች'
              : 'Shaykh Abdulhamid Al-Latamiyy • @abdulham'}
          </Text>
        </View>

        {step === 1 && (
          <View style={styles.stepContent}>
            <Text style={[styles.stepTitle, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
              {t.language} / Choose Language:
            </Text>

            <View style={styles.langList}>
              {languages.map((l) => (
                <TouchableOpacity
                  key={l.code}
                  style={[
                    styles.langCard,
                    isDark && styles.langCardDark,
                    language === l.code && (isDark ? styles.langCardSelectedDark : styles.langCardSelected),
                    isRTL && styles.rtlRow,
                  ]}
                  onPress={() => setLanguage(l.code)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.radioOuter, language === l.code && styles.radioOuterActive]}>
                    {language === l.code && <View style={styles.radioInner} />}
                  </View>
                  <View style={[styles.langTextWrap, isRTL && { alignItems: 'flex-end' }]}>
                    <Text style={[styles.langName, isDark && styles.textLight]}>{l.name}</Text>
                    <Text style={[styles.langSub, isDark && styles.textMutedDark]}>{l.sub}</Text>
                  </View>
                  {language === l.code && (
                    <Ionicons name="checkmark" size={20} color="#0D9488" />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => setStep(2)}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryBtnText}>
                {language === 'ar' ? 'التالي ←' : language === 'am' ? 'ቀጣይ →' : 'Next →'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {step === 2 && (
          <View style={styles.stepContent}>
            <View style={[styles.featureBox, isDark && styles.langCardDark]}>
              <View style={styles.featureRow}>
                <Ionicons name="notifications-outline" size={26} color="#0D9488" />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.featureHeading, isDark && styles.textLight]}>
                    {t.notifications}
                  </Text>
                  <Text style={[styles.featureDesc, isDark && styles.textMutedDark]}>
                    {language === 'ar'
                      ? 'إشعارات فورية عند صدور الدروس والخطب والفتاوى الجديدة.'
                      : language === 'am'
                      ? 'አዳዲስ ደርሶች፣ ኹጥባዎችና ፈታዋዎች ሲለቀቁ ወዲያውኑ መልዕክት ይድረስዎ።'
                      : 'Receive timely updates when new lessons, Friday Khutbahs, or fatwas are published.'}
                  </Text>
                </View>
              </View>

              <View style={[styles.featureRow, { marginTop: 18 }]}>
                <Ionicons name="cloud-offline-outline" size={26} color="#0D9488" />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.featureHeading, isDark && styles.textLight]}>
                    {t.offlineMode}
                  </Text>
                  <Text style={[styles.featureDesc, isDark && styles.textMutedDark]}>
                    {language === 'ar'
                      ? 'حمّل الدروس والكتب للاستماع والقراءة بدون إنترنت في أي وقت.'
                      : language === 'am'
                      ? 'ደርሶችንና ኪታቦችን አውርደው ያለ ኢንተርኔት በማንኛውም ጊዜ ይጠቀሙ።'
                      : 'Download audio lessons and Kitab PDFs to listen and read anytime offline.'}
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => completeOnboarding()}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryBtnText}>
                {language === 'ar' ? 'ابدأ الآن' : language === 'am' ? 'ጀምር' : 'Get Started'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.backStepBtn}
              onPress={() => setStep(1)}
            >
              <Text style={styles.backStepText}>
                {language === 'ar' ? '→ رجوع' : language === 'am' ? '← ተመለስ' : '← Back'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'space-between',
    padding: 24,
  },
  containerDark: {
    backgroundColor: '#0F172A',
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  header: {
    alignItems: 'center',
    paddingTop: 40,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  welcomeSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0D9488',
    letterSpacing: 0.5,
  },
  textLight: {
    color: '#F8FAFC',
  },
  textMutedDark: {
    color: '#94A3B8',
  },
  stepContent: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 40,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 16,
  },
  langList: {
    gap: 12,
    marginBottom: 28,
  },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    gap: 14,
  },
  langCardDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  langCardSelected: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
  },
  langCardSelectedDark: {
    borderColor: '#14B8A6',
    backgroundColor: '#0F2926',
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterActive: {
    borderColor: '#0D9488',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0D9488',
  },
  langTextWrap: {
    flex: 1,
  },
  langName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  langSub: {
    fontSize: 12,
    color: '#64748B',
  },
  featureBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 28,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  featureHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  primaryBtn: {
    backgroundColor: '#0D9488',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  backStepBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 8,
  },
  backStepText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
});

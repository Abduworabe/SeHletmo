import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { AppLogo } from './AppLogo';

export const AuthModal = () => {
  const {
    isAuthModalVisible,
    setIsAuthModalVisible,
    authModalMode,
    setAuthModalMode,
    loginUser,
    signupUser,
    language,
    theme,
    isRTL,
  } = useApp();

  const isDark = theme === 'dark';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  if (!isAuthModalVisible) return null;

  const handleSubmit = () => {
    setErrorMessage('');
    if (authModalMode === 'signup') {
      if (!name.trim()) {
        setErrorMessage(
          language === 'ar'
            ? 'يرجى إدخال الاسم'
            : language === 'am'
            ? 'እባክዎ ሙሉ ስምዎን ያስገቡ'
            : 'Please enter your full name'
        );
        return;
      }
      if (!email.trim() && !phone.trim()) {
        setErrorMessage(
          language === 'ar'
            ? 'يرجى إدخال البريد الإلكتروني أو الهاتف'
            : language === 'am'
            ? 'እባክዎ ኢሜይል ወይም ስልክ ቁጥር ያስገቡ'
            : 'Please enter your email or phone number'
        );
        return;
      }
      signupUser(name.trim(), email.trim(), phone.trim());
    } else {
      if (!email.trim()) {
        setErrorMessage(
          language === 'ar'
            ? 'يرجى إدخال البريد الإلكتروني'
            : language === 'am'
            ? 'እባክዎ ኢሜይልዎን ያስገቡ'
            : 'Please enter your email address'
        );
        return;
      }
      loginUser(name.trim() || (language === 'am' ? 'ተማሪ (Student)' : 'Student'), email.trim());
    }
  };

  return (
    <Modal
      visible={isAuthModalVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setIsAuthModalVisible(false)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={[styles.modalCard, isDark && styles.modalCardDark]}>
          {/* Header */}
          <View style={[styles.headerRow, isRTL && styles.rtlRow]}>
            <AppLogo size={36} showText={false} />
            <Text style={[styles.modalHeaderTitle, isDark && styles.textLight]}>
              {authModalMode === 'login'
                ? language === 'ar'
                  ? 'تسجيل الدخول'
                  : language === 'am'
                  ? 'መግቢያ (Sign In)'
                  : 'Sign In'
                : language === 'ar'
                ? 'إنشاء حساب جديد'
                : language === 'am'
                ? 'አዲስ መለያ ይክፈቱ (Sign Up)'
                : 'Create Account'}
            </Text>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setIsAuthModalVisible(false)}
            >
              <Ionicons name="close" size={22} color={isDark ? '#94A3B8' : '#64748B'} />
            </TouchableOpacity>
          </View>

          {/* Subtitle */}
          <Text style={[styles.subNote, isDark && styles.textMutedDark]}>
            {language === 'ar'
              ? 'سجّل دخولك لحفظ تقدمك ومزامنة إنجازاتك في الدروس'
              : 'የደርስ ጉዞዎን እና የተገኙ ሜዳሊያዎችን ለመከታተል መለያዎን ይጠቀሙ'}
          </Text>

          {/* Mode Switch Tabs */}
          <View style={[styles.tabBar, isDark && styles.tabBarDark]}>
            <TouchableOpacity
              style={[styles.tabItem, authModalMode === 'login' && styles.tabItemActive]}
              onPress={() => {
                setAuthModalMode('login');
                setErrorMessage('');
              }}
            >
              <Text
                style={[
                  styles.tabText,
                  authModalMode === 'login' && styles.tabTextActive,
                  isDark && styles.textMutedDark,
                ]}
              >
                {language === 'ar' ? 'تسجيل الدخول' : 'መግቢያ (Sign In)'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabItem, authModalMode === 'signup' && styles.tabItemActive]}
              onPress={() => {
                setAuthModalMode('signup');
                setErrorMessage('');
              }}
            >
              <Text
                style={[
                  styles.tabText,
                  authModalMode === 'signup' && styles.tabTextActive,
                  isDark && styles.textMutedDark,
                ]}
              >
                {language === 'ar' ? 'حساب جديد' : 'ምዝገባ (Sign Up)'}
              </Text>
            </TouchableOpacity>
          </View>

          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color="#DC2626" />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Form Fields */}
          <ScrollView showsVerticalScrollIndicator={false}>
            {authModalMode === 'signup' && (
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, isDark && styles.textLight]}>
                  {language === 'ar' ? 'الاسم الكامل' : 'ሙሉ ስም (Full Name)'}
                </Text>
                <View style={[styles.inputWrapper, isDark && styles.inputWrapperDark]}>
                  <Ionicons name="person-outline" size={18} color="#0D9488" />
                  <TextInput
                    style={[styles.input, isDark && styles.textLight]}
                    placeholder={language === 'ar' ? 'مثال: أحمد عبد الله' : 'ለምሳሌ፦ አሕመድ ሙሐመድ'}
                    placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                    value={name}
                    onChangeText={setName}
                  />
                </View>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, isDark && styles.textLight]}>
                {language === 'ar' ? 'البريد الإلكتروني' : 'ኢሜይል (Email)'}
              </Text>
              <View style={[styles.inputWrapper, isDark && styles.inputWrapperDark]}>
                <Ionicons name="mail-outline" size={18} color="#0D9488" />
                <TextInput
                  style={[styles.input, isDark && styles.textLight]}
                  placeholder="student@example.com"
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </View>

            {authModalMode === 'signup' && (
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, isDark && styles.textLight]}>
                  {language === 'ar' ? 'رقم الهاتف (اختياري)' : 'ስልክ ቁጥር (አማራጭ)'}
                </Text>
                <View style={[styles.inputWrapper, isDark && styles.inputWrapperDark]}>
                  <Ionicons name="call-outline" size={18} color="#0D9488" />
                  <TextInput
                    style={[styles.input, isDark && styles.textLight]}
                    placeholder="+251 9..."
                    placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                    keyboardType="phone-pad"
                    value={phone}
                    onChangeText={setPhone}
                  />
                </View>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, isDark && styles.textLight]}>
                {language === 'ar' ? 'كلمة المرور' : 'የይለፍ ቃል (Password)'}
              </Text>
              <View style={[styles.inputWrapper, isDark && styles.inputWrapperDark]}>
                <Ionicons name="lock-closed-outline" size={18} color="#0D9488" />
                <TextInput
                  style={[styles.input, isDark && styles.textLight]}
                  placeholder="••••••••"
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />
              </View>
            </View>

            {/* Action Buttons */}
            <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} activeOpacity={0.8}>
              <Text style={styles.submitBtnText}>
                {authModalMode === 'login'
                  ? language === 'ar'
                    ? 'تسجيل الدخول'
                    : language === 'am'
                    ? 'ግባ (Log In)'
                    : 'Log In'
                  : language === 'ar'
                  ? 'إنشاء الحساب'
                  : language === 'am'
                  ? 'መለያ ፍጠር (Create Account)'
                  : 'Create Account'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.guestBtn}
              onPress={() => setIsAuthModalVisible(false)}
            >
              <Text style={styles.guestBtnText}>
                {language === 'ar'
                  ? 'المتابعة كضيف'
                  : language === 'am'
                  ? 'እንደ እንግዳ ቀጥል'
                  : 'Continue as Guest'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    maxHeight: '85%',
  },
  modalCardDark: {
    backgroundColor: '#0F172A',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modalHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  closeBtn: {
    padding: 4,
  },
  subNote: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    marginBottom: 16,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 18,
  },
  tabBarDark: {
    backgroundColor: '#1E293B',
  },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabItemActive: {
    backgroundColor: '#0D9488',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  inputWrapperDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  submitBtn: {
    backgroundColor: '#0D9488',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 10,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  guestBtn: {
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 16,
  },
  guestBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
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

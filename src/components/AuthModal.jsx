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
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { AppLogo } from './AppLogo';
import { isValidEmail } from '../utils/offlineAuth';

export const AuthModal = () => {
  const {
    isAuthModalVisible,
    setIsAuthModalVisible,
    authModalMode,
    setAuthModalMode,
    loginUser,
    signupUser,
    resetPasswordOffline,
    language,
    theme,
    isRTL,
  } = useApp();

  if (!isAuthModalVisible) return null;

  return (
    <AuthModalBody
      isAuthModalVisible={isAuthModalVisible}
      setIsAuthModalVisible={setIsAuthModalVisible}
      authModalMode={authModalMode}
      setAuthModalMode={setAuthModalMode}
      loginUser={loginUser}
      signupUser={signupUser}
      resetPasswordOffline={resetPasswordOffline}
      language={language}
      theme={theme}
      isRTL={isRTL}
    />
  );
};

const AuthModalBody = ({
  isAuthModalVisible,
  setIsAuthModalVisible,
  authModalMode,
  setAuthModalMode,
  loginUser,
  signupUser,
  resetPasswordOffline,
  language,
  theme,
  isRTL,
}) => {
  const isDark = theme === 'dark';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verifyText, setVerifyText] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const switchMode = (nextMode) => {
    setAuthModalMode(nextMode);
    setErrorMessage('');
    setSuccessMessage('');
    setPassword('');
    setConfirmPassword('');
    setVerifyText('');
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setErrorMessage('');
    setSuccessMessage('');

    if (authModalMode === 'signup') {
      if (name.trim().length < 2) {
        setErrorMessage(
          language === 'ar'
            ? 'يرجى إدخال الاسم الكامل (حرفين على الأقل)'
            : language === 'am'
              ? 'እባክዎ ትክክለኛ ሙሉ ስምዎን ያስገቡ'
              : 'Please enter your full name (at least 2 characters).'
        );
        return;
      }
      if (!isValidEmail(email)) {
        setErrorMessage(
          language === 'ar'
            ? 'يرجى إدخال بريد إلكتروني صحيح'
            : language === 'am'
              ? 'እባክዎ ትክክለኛ የኢሜይል አድራሻ ያስገቡ'
              : 'Please enter a valid email address.'
        );
        return;
      }
      if (password.length < 6) {
        setErrorMessage(
          language === 'ar'
            ? 'كلمة المرور يجب أن لا تقل عن 6 أحرف'
            : language === 'am'
              ? 'የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት'
              : 'Password must be at least 6 characters.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage(
          language === 'ar'
            ? 'كلمتا المرور غير متطابقتين'
            : language === 'am'
              ? 'ያስገቧቸው የይለፍ ቃላት አይመሳሰሉም'
              : 'Passwords do not match.'
        );
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await signupUser({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
        if (!res?.ok) {
          setErrorMessage(res?.error || 'Could not create account.');
        }
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (authModalMode === 'reset') {
      if (!isValidEmail(email)) {
        setErrorMessage(
          language === 'ar'
            ? 'يرجى إدخال البريد الإلكتروني المسجل'
            : language === 'am'
              ? 'እባክዎ የተመዘገበውን ኢሜይል ያስገቡ'
              : 'Please enter your registered email address.'
        );
        return;
      }
      if (!verifyText.trim()) {
        setErrorMessage(
          language === 'ar'
            ? 'يرجى إدخال الاسم أو رقم الهاتف المسجل'
            : language === 'am'
              ? 'ለማረጋገጥ የተመዘገበ ስምዎን ወይም ስልክዎን ያስገቡ'
              : 'Enter your registered full name or phone number.'
        );
        return;
      }
      if (password.length < 6) {
        setErrorMessage(
          language === 'ar'
            ? 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل'
            : language === 'am'
              ? 'አዲሱ የይለፍ ቃል ቢያንስ 6 ፊደላት መሆን አለበት'
              : 'New password must be at least 6 characters.'
        );
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await resetPasswordOffline({
          email: email.trim(),
          verifyText: verifyText.trim(),
          newPassword: password,
        });
        if (!res?.ok) {
          setErrorMessage(res?.error || 'Could not reset password.');
          return;
        }
        setSuccessMessage(
          language === 'ar'
            ? 'تم تحديث كلمة المرور بنجاح! يمكنك تسجيل الدخول الآن'
            : language === 'am'
              ? 'የይለፍ ቃሉ በተሳካ ሁኔታ ተቀይሯል! አሁን መግባት ይችላሉ'
              : 'Password updated! You can now sign in.'
        );
        setAuthModalMode('login');
        setPassword('');
        setVerifyText('');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Login Mode
    if (!email.trim()) {
      setErrorMessage(
        language === 'ar'
          ? 'يرجى إدخال البريد الإلكتروني أو الهاتف'
          : language === 'am'
            ? 'እባክዎ ኢሜይል ወይም ስልክ ቁጥርዎን ያስገቡ'
            : 'Please enter your email or phone number.'
      );
      return;
    }
    if (!password) {
      setErrorMessage(
        language === 'ar'
          ? 'يرجى إدخال كلمة المرور'
          : language === 'am'
            ? 'እባክዎ የይለፍ ቃልዎን ያስገቡ'
            : 'Please enter your password.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await loginUser({
        identifier: email.trim(),
        password,
      });
      if (!res?.ok) {
        setErrorMessage(res?.error || 'Sign in failed.');
      }
    } finally {
      setIsSubmitting(false);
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
                : authModalMode === 'signup'
                  ? language === 'ar'
                    ? 'إنشاء حساب جديد'
                    : language === 'am'
                      ? 'አዲስ መለያ ይክፈቱ (Sign Up)'
                      : 'Create Account'
                  : language === 'ar'
                    ? 'استعادة كلمة المرور'
                    : language === 'am'
                      ? 'የይለፍ ቃል ቀይር (Reset)'
                      : 'Reset Password'}
            </Text>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setIsAuthModalVisible(false)}
            >
              <Ionicons name="close" size={22} color={isDark ? '#94A3B8' : '#64748B'} />
            </TouchableOpacity>
          </View>

          {/* Offline Vault Info Pill */}
          <View style={[styles.offlineVaultPill, isDark && styles.offlineVaultPillDark, isRTL && styles.rtlRow]}>
            <Ionicons name="shield-checkmark" size={14} color="#0D9488" />
            <Text style={[styles.offlineVaultText, isDark && styles.textMutedDark]}>
              {language === 'ar'
                ? 'حسابك وتقدمك محفوظان بأمان ويعملان دون إنترنت (Offline)'
                : language === 'am'
                  ? 'መለያዎና ውጤትዎ ያለ ኢንተርኔት በስልክዎ ደህንነቱ ተጠብቆ ይቀመጣል (Offline Ready)'
                  : 'Verified offline account storage — works 100% without internet'}
            </Text>
          </View>

          {/* Mode Switch Tabs */}
          {authModalMode !== 'reset' && (
            <View style={[styles.tabBar, isDark && styles.tabBarDark, isRTL && styles.rtlRow]}>
              <TouchableOpacity
                style={[styles.tabItem, authModalMode === 'login' && styles.tabItemActive]}
                onPress={() => switchMode('login')}
              >
                <Text
                  style={[
                    styles.tabText,
                    isDark && styles.textMutedDark,
                    authModalMode === 'login' && styles.tabTextActive,
                  ]}
                >
                  {language === 'ar' ? 'تسجيل الدخول' : language === 'am' ? 'መግቢያ (Sign In)' : 'Sign In'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabItem, authModalMode === 'signup' && styles.tabItemActive]}
                onPress={() => switchMode('signup')}
              >
                <Text
                  style={[
                    styles.tabText,
                    isDark && styles.textMutedDark,
                    authModalMode === 'signup' && styles.tabTextActive,
                  ]}
                >
                  {language === 'ar' ? 'حساب جديد' : language === 'am' ? 'ምዝገባ (Sign Up)' : 'Sign Up'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {errorMessage ? (
            <View style={[styles.errorBanner, isRTL && styles.rtlRow]}>
              <Ionicons name="alert-circle" size={16} color="#DC2626" />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {successMessage ? (
            <View style={[styles.successBanner, isRTL && styles.rtlRow]}>
              <Ionicons name="checkmark-circle" size={16} color="#059669" />
              <Text style={styles.successText}>{successMessage}</Text>
            </View>
          ) : null}

          {/* Form Fields */}
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {authModalMode === 'signup' && (
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'الاسم الكامل *' : language === 'am' ? 'ሙሉ ስም (Full Name) *' : 'Full Name *'}
                </Text>
                <View style={[styles.inputWrapper, isDark && styles.inputWrapperDark, isRTL && styles.rtlRow]}>
                  <Ionicons name="person-outline" size={18} color="#0D9488" />
                  <TextInput
                    style={[styles.input, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
                    placeholder={language === 'ar' ? 'مثال: عبد الكريم جوهر' : 'ለምሳሌ፦ አሕመድ ሙሐመድ'}
                    placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                    value={name}
                    onChangeText={setName}
                  />
                </View>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                {authModalMode === 'login'
                  ? language === 'ar'
                    ? 'البريد الإلكتروني أو الهاتف *'
                    : language === 'am'
                      ? 'ኢሜይል ወይም ስልክ ቁጥር *'
                      : 'Email or Phone *'
                  : language === 'ar'
                    ? 'البريد الإلكتروني *'
                    : language === 'am'
                      ? 'ኢሜይል (Email) *'
                      : 'Email Address *'}
              </Text>
              <View style={[styles.inputWrapper, isDark && styles.inputWrapperDark, isRTL && styles.rtlRow]}>
                <Ionicons name="mail-outline" size={18} color="#0D9488" />
                <TextInput
                  style={[styles.input, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
                  placeholder={authModalMode === 'login' ? 'student@example.com / 09...' : 'student@example.com'}
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  keyboardType={authModalMode === 'login' ? 'default' : 'email-address'}
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </View>

            {authModalMode === 'signup' && (
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'رقم الهاتف (اختياري للاستعادة)' : language === 'am' ? 'ስልክ ቁጥር (አማራጭ)' : 'Phone Number (Optional)'}
                </Text>
                <View style={[styles.inputWrapper, isDark && styles.inputWrapperDark, isRTL && styles.rtlRow]}>
                  <Ionicons name="call-outline" size={18} color="#0D9488" />
                  <TextInput
                    style={[styles.input, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
                    placeholder="09..."
                    placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                    keyboardType="phone-pad"
                    value={phone}
                    onChangeText={setPhone}
                  />
                </View>
              </View>
            )}

            {authModalMode === 'reset' && (
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar'
                    ? 'الاسم الكامل أو الهاتف المسجل للتحقق *'
                    : language === 'am'
                      ? 'የተመዘገበ ሙሉ ስም ወይም ስልክ ቁጥር *'
                      : 'Registered Name or Phone *'}
                </Text>
                <View style={[styles.inputWrapper, isDark && styles.inputWrapperDark, isRTL && styles.rtlRow]}>
                  <Ionicons name="key-outline" size={18} color="#0D9488" />
                  <TextInput
                    style={[styles.input, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
                    placeholder={language === 'am' ? 'ስምዎን ወይም ስልክዎን ያስገቡ' : 'Registered name or phone'}
                    placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                    value={verifyText}
                    onChangeText={setVerifyText}
                  />
                </View>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                {authModalMode === 'reset'
                  ? language === 'ar'
                    ? 'كلمة المرور الجديدة (6 أحرف+) *'
                    : language === 'am'
                      ? 'አዲስ የይለፍ ቃል (ቢያንስ 6 ፊደላት) *'
                      : 'New Password (6+ chars) *'
                  : language === 'ar'
                    ? 'كلمة المرور *'
                    : language === 'am'
                      ? 'የይለፍ ቃል (Password) *'
                      : 'Password *'}
              </Text>
              <View style={[styles.inputWrapper, isDark && styles.inputWrapperDark, isRTL && styles.rtlRow]}>
                <Ionicons name="lock-closed-outline" size={18} color="#0D9488" />
                <TextInput
                  style={[styles.input, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
                  placeholder="••••••••"
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {authModalMode === 'signup' && (
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'تأكيد كلمة المرور *' : language === 'am' ? 'የይለፍ ቃሉን ያረጋግጡ *' : 'Confirm Password *'}
                </Text>
                <View style={[styles.inputWrapper, isDark && styles.inputWrapperDark, isRTL && styles.rtlRow]}>
                  <Ionicons name="shield-checkmark-outline" size={18} color="#0D9488" />
                  <TextInput
                    style={[styles.input, isDark && styles.textLight, isRTL && { textAlign: 'right' }]}
                    placeholder="••••••••"
                    placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                    secureTextEntry={!showPassword}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                  />
                </View>
              </View>
            )}

            {authModalMode === 'login' && (
              <TouchableOpacity
                style={styles.forgotLink}
                onPress={() => switchMode('reset')}
              >
                <Text style={styles.forgotLinkText}>
                  {language === 'ar'
                    ? 'هل نسيت كلمة المرور؟'
                    : language === 'am'
                      ? 'የይለፍ ቃል ረስተዋል?'
                      : 'Forgot password?'}
                </Text>
              </TouchableOpacity>
            )}

            {/* Primary Submit Button */}
            <TouchableOpacity
              style={[styles.submitBtn, isSubmitting && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.submitBtnText}>
                  {authModalMode === 'login'
                    ? language === 'ar'
                      ? 'تسجيل الدخول'
                      : language === 'am'
                        ? 'ግባ (Sign In)'
                        : 'Sign In'
                    : authModalMode === 'signup'
                      ? language === 'ar'
                        ? 'إنشاء الحساب'
                        : language === 'am'
                          ? 'መለያ ፍጠር (Create Account)'
                          : 'Create Account'
                      : language === 'ar'
                        ? 'تحديث كلمة المرور'
                        : language === 'am'
                          ? 'የይለፍ ቃል አድስ'
                          : 'Update Password'}
                </Text>
              )}
            </TouchableOpacity>

            {authModalMode === 'reset' && (
              <TouchableOpacity
                style={styles.guestBtn}
                onPress={() => switchMode('login')}
              >
                <Text style={styles.backToLoginText}>
                  {language === 'ar'
                    ? 'العودة لتسجيل الدخول'
                    : language === 'am'
                      ? 'ወደ መግቢያ ተመለስ'
                      : 'Back to Sign In'}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.guestBtn}
              onPress={() => setIsAuthModalVisible(false)}
            >
              <Text style={styles.guestBtnText}>
                {language === 'ar'
                  ? 'المتابعة كضيف (بدون حساب)'
                  : language === 'am'
                    ? 'እንደ እንግዳ ቀጥል (Continue as Guest)'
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
    maxHeight: '90%',
  },
  modalCardDark: {
    backgroundColor: '#0F172A',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  closeBtn: {
    padding: 4,
  },
  offlineVaultPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    marginBottom: 14,
  },
  offlineVaultPillDark: {
    backgroundColor: '#134E4A',
    borderColor: '#0F766E',
  },
  offlineVaultText: {
    flex: 1,
    fontSize: 11,
    color: '#0F766E',
    fontWeight: '600',
    lineHeight: 16,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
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
    flex: 1,
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  successText: {
    flex: 1,
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 12,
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
    height: 46,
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
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: 8,
    paddingVertical: 2,
  },
  forgotLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0D9488',
  },
  submitBtn: {
    backgroundColor: '#0D9488',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 10,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  guestBtn: {
    paddingVertical: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  backToLoginText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D9488',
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

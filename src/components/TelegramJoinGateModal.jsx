import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { SHEIKH_INFO } from '../data/initialCatalog';
import {
  FloatingIslamicSparkles,
  IslamicMosaicRibbon,
  PulsingHaloRing,
  RubAlHizbStar,
} from './IslamicGeometricArt';

const TELEGRAM_HANDLE = SHEIKH_INFO?.telegram_channel || '@abdulham';
const TELEGRAM_DOMAIN = TELEGRAM_HANDLE.replace(/^@/, '');
const TELEGRAM_WEB_URL = SHEIKH_INFO?.telegram_url || `https://t.me/${TELEGRAM_DOMAIN}`;
const TELEGRAM_APP_URL = `tg://resolve?domain=${TELEGRAM_DOMAIN}`;

const COPY = {
  am: {
    badge: 'ግዴታ የሆነ እርምጃ • REQUIRED',
    title: 'ይፋዊውን የቴሌግራም ቻናል ይቀላቀሉ',
    subtitle:
      'መተግበሪያውን ለመጠቀምና አዳዲስ ደርሶች፣ ኹጥባዎች፣ ፈታዋዎችና ኪታቦች እንዲደርስዎ መጀመሪያ የሸይኽ ዐብዱልሐሚድ አል–ለተሚይን ይፋዊ ቻናል (@abdulham) ይቀላቀሉ።',
    step1Title: '1. የቴሌግራም ቻናሉን ይክፈቱና Join ይበሉ',
    step1Done: 'ቻናሉ ተከፍቷል — Join ማለትዎን ያረጋግጡ',
    step2Title: '2. ወደ መተግበሪያው ተመልሰው ያረጋግጡ',
    joinBtn: 'ይፋዊ ቻናሉን ተቀላቀል (@abdulham)',
    reopenBtn: 'ቻናሉን እንደገና ክፈት (@abdulham)',
    waitingHint: 'መጀመሪያ ከላይ ያለውን «ተቀላቀል» ቁልፍ በመጫን @abdulham ን ይቀላቀሉ።',
    confirmBtn: 'ተቀላቅያለሁ — ወደ መተግበሪያው ግባ ✓',
    confirmLocked: 'በመጀመሪያ @abdulham ን ይክፈቱ',
    offlineNote: 'ኢንተርኔት አልተገኘም። እባክዎ ቴሌግራምን ለመክፈት ኢንተርኔት ያብሩ።',
    verifyNote: 'አንዴ Join ካሉ በኋላ ይህ መልዕክት ድጋሚ አይመጣም።',
  },
  ar: {
    badge: 'خطوة مطلوبة • REQUIRED',
    title: 'انضم إلى القناة الرسمية على تيليجرام',
    subtitle:
      'للمتابعة واستخدام التطبيق والوصول إلى جميع الدروس والخطب والفتاوى والكتب، يرجى الانضمام أولاً إلى القناة الرسمية للشيخ عبد الحميد اللتمي (@abdulham).',
    step1Title: '١. افتح القناة واضغط انضمام (Join)',
    step1Done: 'تم فتح القناة — تأكد من الضغط على انضمام (Join)',
    step2Title: '٢. عُد إلى التطبيق وأكد انضمامك',
    joinBtn: 'انضم إلى القناة الرسمية (@abdulham)',
    reopenBtn: 'افتح القناة مرة أخرى (@abdulham)',
    waitingHint: 'يرجى الضغط على زر الانضمام أعلاه أولاً لفتح @abdulham.',
    confirmBtn: 'لقد انضممت — دخول إلى التطبيق ✓',
    confirmLocked: 'افتح @abdulham أولاً للمتابعة',
    offlineNote: 'لا يوجد اتصال بالإنترنت. يرجى الاتصال لفتح تيليجرام.',
    verifyNote: 'بعد الانضمام وتأكيد ذلك لن تظهر هذه الرسالة مرة أخرى.',
  },
  en: {
    badge: 'REQUIRED STEP',
    title: 'Join the Official Telegram Channel',
    subtitle:
      'To use the app and stay updated with all new lessons, Friday Khutbahs, fatwas, and PDFs, please join Shaykh Abdulhamid Al-Latamiyy’s official channel (@abdulham) first.',
    step1Title: '1. Open @abdulham in Telegram & tap Join',
    step1Done: 'Channel opened — make sure you tapped Join',
    step2Title: '2. Return here & confirm to unlock the app',
    joinBtn: 'Join Official Channel (@abdulham)',
    reopenBtn: 'Open Channel Again (@abdulham)',
    waitingHint: 'Tap the button above first to open and join @abdulham.',
    confirmBtn: 'I Have Joined — Enter App ✓',
    confirmLocked: 'Open @abdulham first to unlock',
    offlineNote: 'You appear to be offline. Connect to the internet to open Telegram.',
    verifyNote: 'Once confirmed, this gate will not appear again.',
  },
};

export const TelegramJoinGateModal = () => {
  const {
    hasJoinedTelegramChannel,
    markTelegramChannelJoined,
    hasCompletedOnboarding,
    hasSeenWelcomeSplash,
    appUpdateInfo,
    isOffline,
    language,
    isRTL,
    theme,
  } = useApp();

  const [hasOpenedChannel, setHasOpenedChannel] = useState(false);
  const [canConfirmJoin, setCanConfirmJoin] = useState(false);
  const [offlineWarning, setOfflineWarning] = useState(false);
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(20));
  const [btnPulse] = useState(() => new Animated.Value(1));

  const awaitingReturnRef = useRef(false);
  const fallbackTimerRef = useRef(null);

  const visible =
    !hasJoinedTelegramChannel &&
    hasCompletedOnboarding &&
    hasSeenWelcomeSplash &&
    !appUpdateInfo?.isForced;

  useEffect(() => {
    if (!visible) return;
    fadeAnim.setValue(0);
    slideAnim.setValue(20);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 7, tension: 55, useNativeDriver: true }),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(btnPulse, { toValue: 1.03, duration: 1100, useNativeDriver: true }),
        Animated.timing(btnPulse, { toValue: 1, duration: 1100, useNativeDriver: true }),
      ])
    );
    pulseLoop.start();
    return () => {
      pulseLoop.stop();
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, [visible, fadeAnim, slideAnim, btnPulse]);

  // Unlock the confirmation button when the user returns from Telegram/browser
  useEffect(() => {
    if (!visible) return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && awaitingReturnRef.current) {
        awaitingReturnRef.current = false;
        setCanConfirmJoin(true);
      }
    });
    return () => sub.remove();
  }, [visible]);

  if (!visible) return null;

  const isDark = theme === 'dark';
  const copy = COPY[language] || COPY.am;

  const handleOpenTelegram = async () => {
    if (isOffline) {
      setOfflineWarning(true);
    } else {
      setOfflineWarning(false);
    }

    setHasOpenedChannel(true);
    awaitingReturnRef.current = true;

    // Fallback unlock after 3.5s in case an in-app browser doesn't background the app
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    fallbackTimerRef.current = setTimeout(() => {
      setCanConfirmJoin(true);
    }, 3500);

    try {
      const canOpenTg = await Linking.canOpenURL(TELEGRAM_APP_URL);
      if (canOpenTg) {
        await Linking.openURL(TELEGRAM_APP_URL);
        return;
      }
    } catch {
      // Fallback to HTTPS Telegram link
    }

    Linking.openURL(TELEGRAM_WEB_URL).catch(() => {});
  };

  const handleConfirmJoined = () => {
    if (!canConfirmJoin) return;
    markTelegramChannelJoined();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={() => {}}>
      <SafeAreaView
        style={[styles.root, isDark ? styles.rootDark : styles.rootLight]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <IslamicMosaicRibbon height={4} />
        <View pointerEvents="none" style={styles.orbTopRight} />
        <View pointerEvents="none" style={styles.orbBottomLeft} />
        <FloatingIslamicSparkles />

        <Animated.View
          style={[
            styles.cardWrap,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          <View style={[styles.card, isDark && styles.cardDark]}>
            <IslamicMosaicRibbon height={3} style={styles.cardTopRibbon} />

            {/* Required badge */}
            <View style={styles.requiredBadge}>
              <Ionicons name="shield-checkmark" size={13} color="#FDE68A" />
              <Text style={styles.requiredBadgeText}>{copy.badge}</Text>
            </View>

            {/* Animated Telegram emblem over Islamic geometric star */}
            <View style={styles.emblemStage}>
              <RubAlHizbStar
                size={128}
                primaryColor="#38BDF8"
                secondaryColor="#2DD4BF"
                opacity={0.42}
                speedMs={24000}
                style={{ position: 'absolute' }}
              />
              <PulsingHaloRing size={92} color="#0EA5E9" duration={2200}>
                <View style={styles.tgCircle}>
                  <Ionicons name="paper-plane" size={38} color="#FFFFFF" />
                </View>
              </PulsingHaloRing>
            </View>

            <Text style={[styles.handleText, isDark && { color: '#7DD3FC' }]}>
              {TELEGRAM_HANDLE} • {SHEIKH_INFO?.subscribers || '27,343+'}
            </Text>

            <Text style={[styles.title, isDark && styles.textLight, isRTL && styles.rtlText]}>
              {copy.title}
            </Text>

            <Text style={[styles.subtitle, isDark && styles.subtextDark, isRTL && styles.rtlText]}>
              {copy.subtitle}
            </Text>

            {/* 2-Step Guided Checklist */}
            <View style={[styles.stepsBox, isDark && styles.stepsBoxDark]}>
              <View style={[styles.stepRow, isRTL && styles.rtlRow]}>
                <View
                  style={[
                    styles.stepIcon,
                    hasOpenedChannel ? styles.stepIconDone : styles.stepIconPending,
                  ]}
                >
                  <Ionicons
                    name={hasOpenedChannel ? 'checkmark' : 'paper-plane-outline'}
                    size={14}
                    color={hasOpenedChannel ? '#FFFFFF' : '#0284C7'}
                  />
                </View>
                <Text
                  style={[
                    styles.stepText,
                    isDark && styles.textLight,
                    isRTL && styles.rtlText,
                    hasOpenedChannel && { color: isDark ? '#6EE7B7' : '#047857' },
                  ]}
                >
                  {hasOpenedChannel ? copy.step1Done : copy.step1Title}
                </Text>
              </View>

              <View style={[styles.stepDivider, isDark && { backgroundColor: '#203247' }]} />

              <View style={[styles.stepRow, isRTL && styles.rtlRow]}>
                <View
                  style={[
                    styles.stepIcon,
                    canConfirmJoin ? styles.stepIconReady : styles.stepIconMuted,
                  ]}
                >
                  <Ionicons
                    name={canConfirmJoin ? 'lock-open-outline' : 'lock-closed-outline'}
                    size={14}
                    color={canConfirmJoin ? '#FFFFFF' : '#94A3B8'}
                  />
                </View>
                <Text
                  style={[
                    styles.stepText,
                    isDark && styles.subtextDark,
                    isRTL && styles.rtlText,
                    canConfirmJoin && { color: isDark ? '#FDE68A' : '#0F766E', fontWeight: '800' },
                  ]}
                >
                  {copy.step2Title}
                </Text>
              </View>
            </View>

            {offlineWarning && (
              <View style={styles.offlineBanner}>
                <Ionicons name="cloud-offline-outline" size={14} color="#D97706" />
                <Text style={styles.offlineBannerText}>{copy.offlineNote}</Text>
              </View>
            )}

            {/* Step 1 Action: Open Official Telegram Channel */}
            <Animated.View
              style={[
                styles.fullWidth,
                !hasOpenedChannel && { transform: [{ scale: btnPulse }] },
              ]}
            >
              <TouchableOpacity
                style={styles.joinBtn}
                activeOpacity={0.85}
                onPress={handleOpenTelegram}
              >
                <Ionicons name="paper-plane" size={19} color="#FFFFFF" />
                <Text style={styles.joinBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
                  {hasOpenedChannel ? copy.reopenBtn : copy.joinBtn}
                </Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Step 2 Action: Locked Confirmation Button */}
            <TouchableOpacity
              style={[
                styles.confirmBtn,
                canConfirmJoin ? styles.confirmBtnEnabled : isDark ? styles.confirmBtnDisabledDark : styles.confirmBtnDisabled,
              ]}
              activeOpacity={canConfirmJoin ? 0.85 : 1}
              disabled={!canConfirmJoin}
              onPress={handleConfirmJoined}
            >
              <Ionicons
                name={canConfirmJoin ? 'checkmark-circle' : 'lock-closed'}
                size={18}
                color={canConfirmJoin ? '#022C22' : '#94A3B8'}
              />
              <Text
                style={[
                  styles.confirmBtnText,
                  !canConfirmJoin && styles.confirmBtnTextDisabled,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                {canConfirmJoin ? copy.confirmBtn : copy.confirmLocked}
              </Text>
            </TouchableOpacity>

            <Text style={[styles.footerNote, isDark && styles.subtextDark]}>
              {canConfirmJoin ? copy.verifyNote : copy.waitingHint}
            </Text>
          </View>
        </Animated.View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  rootLight: {
    backgroundColor: '#022C22',
  },
  rootDark: {
    backgroundColor: '#04111A',
  },
  orbTopRight: {
    position: 'absolute',
    top: -60,
    right: -50,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(14, 165, 233, 0.22)',
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -70,
    left: -50,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
  },
  cardWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 20,
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#99F6E4',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 22,
    elevation: 12,
  },
  cardDark: {
    backgroundColor: '#0D1E2C',
    borderColor: '#14B8A6',
  },
  cardTopRibbon: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  requiredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#064E3B',
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    marginBottom: 8,
  },
  requiredBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#FDE68A',
    letterSpacing: 0.3,
  },
  emblemStage: {
    width: 128,
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  tgCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#BAE6FD',
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  handleText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0284C7',
    marginBottom: 6,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 12.5,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 14,
  },
  textLight: {
    color: '#F8FAFC',
  },
  subtextDark: {
    color: '#CBD5E1',
  },
  rtlText: {
    textAlign: 'center',
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  stepsBox: {
    width: '100%',
    backgroundColor: '#F0FDFA',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    marginBottom: 14,
  },
  stepsBoxDark: {
    backgroundColor: '#132638',
    borderColor: '#20384E',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepDivider: {
    height: 1,
    backgroundColor: '#CCFBF1',
    marginVertical: 9,
  },
  stepIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIconPending: {
    backgroundColor: '#E0F2FE',
    borderWidth: 1,
    borderColor: '#7DD3FC',
  },
  stepIconDone: {
    backgroundColor: '#059669',
  },
  stepIconReady: {
    backgroundColor: '#D97706',
  },
  stepIconMuted: {
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
  },
  stepText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 11,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 10,
    width: '100%',
  },
  offlineBannerText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#B45309',
  },
  fullWidth: {
    width: '100%',
  },
  joinBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0284C7',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 15,
    marginBottom: 10,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
  joinBtnText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  confirmBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12.5,
    paddingHorizontal: 16,
    borderRadius: 15,
    marginBottom: 10,
  },
  confirmBtnEnabled: {
    backgroundColor: '#FDE68A',
    borderWidth: 1.2,
    borderColor: '#F59E0B',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  confirmBtnDisabled: {
    backgroundColor: '#E2E8F0',
  },
  confirmBtnDisabledDark: {
    backgroundColor: '#1E293B',
  },
  confirmBtnText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#022C22',
  },
  confirmBtnTextDisabled: {
    color: '#94A3B8',
  },
  footerNote: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 16,
  },
});

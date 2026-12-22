import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { getVerifyConfig, refreshRemoteMediaConfig } from '../config/streamConfig';
import {
  FloatingIslamicSparkles,
  IslamicMosaicRibbon,
  PulsingHaloRing,
  RubAlHizbStar,
} from './IslamicGeometricArt';

const COPY = {
  am: {
    badge: 'ግዴታ የሆነ እርምጃ • REQUIRED',
    title: 'የአዘጋጁን ቴሌግራም ቻናል ይቀላቀሉ',
    subtitle: (ch, bot) =>
      `መተግበሪያውን ለመጠቀም መጀመሪያ የአዘጋጁን ቻናል (@${ch}) ይቀላቀሉና በ @${bot} ያረጋግጡ።`,
    step1Title: (ch) => `1. @${ch} ን ይክፈቱና Join ይበሉ`,
    step1Done: 'ቻናሉ ተከፍቷል — Join ማለትዎን ያረጋግጡ',
    step2Title: (bot) => `2. በ @${bot} ላይ Start ብለው ያረጋግጡ`,
    step2Done: 'ማረጋገጫ ዝግጁ ነው — ወደ መተግበሪያው ይግቡ',
    joinBtn: (ch) => `1. ቻናሉን ተቀላቀል (@${ch})`,
    botBtn: (bot) => `2. በ @${bot} አረጋግጥ`,
    checking: 'በማረጋገጥ ላይ...',
    verifyBtnStrict: 'ማረጋገጫውን ፈትሽ — ግባ ✓',
    verifyBtnFallback: 'ተቀላቅያለሁ — ወደ መተግበሪያው ግባ ✓',
    verifyLocked: (ch) => `በመጀመሪያ @${ch} ን ይክፈቱ`,
    notJoinedErr: (ch, bot) =>
      `እስካሁን አልተረጋገጠም። @${ch} ን Join ብለው በ @${bot} ላይ Start ይጫኑና ድጋሚ ይሞክሩ።`,
    networkErr: 'ከማረጋገጫ ሰርቨር ጋር መገናኘት አልተቻለም። ኢንተርኔትዎን ያረጋግጡ።',
    offlineNote: 'ኢንተርኔት አልተገኘም። እባክዎ ኢንተርኔት ያብሩ።',
    waitingHint: (ch, bot) =>
      `መጀመሪያ @${ch} ን Join ይበሉ፣ ከዚያ በ @${bot} Start ብለው ይመለሱ።`,
    verifyNote: 'አንዴ ከተረጋገጠ በኋላ ይህ መልዕክት ድጋሚ አይመጣም።',
  },
  ar: {
    badge: 'خطوة مطلوبة • REQUIRED',
    title: 'انضم إلى قناة المطور على تيليجرام',
    subtitle: (ch, bot) =>
      `لاستخدام التطبيق، يرجى الانضمام أولاً إلى قناة المطور (@${ch}) ثم التحقق عبر البوت @${bot}.`,
    step1Title: (ch) => `١. افتح @${ch} واضغط انضمام (Join)`,
    step1Done: 'تم فتح القناة — تأكد من الضغط على انضمام (Join)',
    step2Title: (bot) => `٢. اضغط Start في @${bot} للتحقق`,
    step2Done: 'جاهز للتحقق — أدخل التطبيق الآن',
    joinBtn: (ch) => `١. انضم إلى القناة (@${ch})`,
    botBtn: (bot) => `٢. التحقق عبر @${bot}`,
    checking: 'جاري التحقق...',
    verifyBtnStrict: 'تحقق من الانضمام — دخول ✓',
    verifyBtnFallback: 'لقد انضممت — دخول إلى التطبيق ✓',
    verifyLocked: (ch) => `افتح @${ch} أولاً`,
    notJoinedErr: (ch, bot) =>
      `لم يتم التحقق بعد. تأكد من الانضمام إلى @${ch} ثم الضغط على Start في @${bot}.`,
    networkErr: 'تعذر الاتصال بخادم التحقق. تحقق من الإنترنت وحاول مجدداً.',
    offlineNote: 'لا يوجد اتصال بالإنترنت. يرجى الاتصال للمتابعة.',
    waitingHint: (ch, bot) =>
      `انضم إلى @${ch} أولاً، ثم افتح @${bot} واضغط Start للتحقق.`,
    verifyNote: 'بعد التحقق لن تظهر هذه الرسالة مرة أخرى.',
  },
  en: {
    badge: 'REQUIRED STEP',
    title: 'Join & Verify Developer Channel',
    subtitle: (ch, bot) =>
      `To unlock and use the app, please join the developer channel (@${ch}) and verify your membership via @${bot}.`,
    step1Title: (ch) => `1. Open @${ch} & tap Join`,
    step1Done: 'Channel opened — make sure you tapped Join',
    step2Title: (bot) => `2. Tap Start in @${bot} to verify`,
    step2Done: 'Ready to verify membership',
    joinBtn: (ch) => `1. Join Channel (@${ch})`,
    botBtn: (bot) => `2. Verify via @${bot}`,
    checking: 'Verifying membership...',
    verifyBtnStrict: 'Check Verification — Enter App ✓',
    verifyBtnFallback: 'I Have Joined — Enter App ✓',
    verifyLocked: (ch) => `Open @${ch} first to unlock`,
    notJoinedErr: (ch, bot) =>
      `Not verified yet. Make sure you joined @${ch} and tapped Start in @${bot}, then try again.`,
    networkErr: 'Could not reach the verification server. Check your connection and retry.',
    offlineNote: 'You appear to be offline. Connect to the internet to verify.',
    waitingHint: (ch, bot) =>
      `Join @${ch} first, then tap Start in @${bot} and return here.`,
    verifyNote: 'Once verified, this gate will not appear again.',
  },
};

export const TelegramJoinGateModal = () => {
  const {
    hasJoinedTelegramChannel,
    telegramVerifyCode,
    markTelegramChannelJoined,
    hasCompletedOnboarding,
    hasSeenWelcomeSplash,
    appUpdateInfo,
    isOffline,
    language,
    isRTL,
    theme,
  } = useApp();

  const [verifyCfg, setVerifyCfg] = useState(() => getVerifyConfig());
  const [hasOpenedChannel, setHasOpenedChannel] = useState(false);
  const [hasOpenedBot, setHasOpenedBot] = useState(false);
  const [canConfirmFallback, setCanConfirmFallback] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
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

  const verifyWorkerUrl = verifyCfg?.verifyWorkerUrl || '';
  const isStrictMode = Boolean(verifyWorkerUrl);
  const channelUsername = verifyCfg?.verifyChannelUsername || 'UmmahTechEthiopia';
  const botUsername = verifyCfg?.verifyBotUsername || 'UmmahTechEthiopiaBot';
  const channelWebUrl = `https://t.me/${channelUsername}`;
  const channelAppUrl = `tg://resolve?domain=${channelUsername}`;

  // Refresh live media_config.json so verifyWorkerUrl activates immediately once deployed
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    refreshRemoteMediaConfig(4500).then((res) => {
      if (cancelled || !res) return;
      setVerifyCfg({
        verifyWorkerUrl: res.verifyWorkerUrl || '',
        verifyChannelUsername: res.verifyChannelUsername || 'UmmahTechEthiopia',
        verifyBotUsername: res.verifyBotUsername || 'UmmahTechEthiopiaBot',
      });
    });
    return () => {
      cancelled = true;
    };
  }, [visible]);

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

  const checkServerVerification = useCallback(
    async (silentIfPending = false) => {
      if (!verifyWorkerUrl) return false;
      setIsChecking(true);
      setErrorMsg('');
      try {
        const checkUrl = `${verifyWorkerUrl}/verify-status?code=${encodeURIComponent(
          telegramVerifyCode
        )}&t=${Date.now()}`;
        const res = await fetch(checkUrl, { method: 'GET' });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.verified === true) {
          markTelegramChannelJoined(data.userId || null);
          return true;
        }
        if (!silentIfPending) {
          const copy = COPY[language] || COPY.am;
          setErrorMsg(copy.notJoinedErr(channelUsername, botUsername));
        }
        return false;
      } catch {
        if (!silentIfPending) {
          const copy = COPY[language] || COPY.am;
          setErrorMsg(copy.networkErr);
        }
        return false;
      } finally {
        setIsChecking(false);
      }
    },
    [verifyWorkerUrl, telegramVerifyCode, markTelegramChannelJoined, language, channelUsername, botUsername]
  );

  // Auto-check server or unlock fallback button when returning from Telegram
  useEffect(() => {
    if (!visible) return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && awaitingReturnRef.current) {
        awaitingReturnRef.current = false;
        setCanConfirmFallback(true);
        if (isStrictMode && hasOpenedBot) {
          checkServerVerification(false);
        }
      }
    });
    return () => sub.remove();
  }, [visible, isStrictMode, hasOpenedBot, checkServerVerification]);

  if (!visible) return null;

  const isDark = theme === 'dark';
  const copy = COPY[language] || COPY.am;

  const openTelegramUrl = async (appUrl, webUrl) => {
    setOfflineWarning(Boolean(isOffline));
    awaitingReturnRef.current = true;
    try {
      const canOpen = await Linking.canOpenURL(appUrl);
      if (canOpen) {
        await Linking.openURL(appUrl);
        return;
      }
    } catch {
      // Fallback to HTTPS Telegram link
    }
    Linking.openURL(webUrl).catch(() => {});
  };

  const handleOpenChannel = async () => {
    setHasOpenedChannel(true);
    setErrorMsg('');
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    fallbackTimerRef.current = setTimeout(() => {
      setCanConfirmFallback(true);
    }, 3500);
    await openTelegramUrl(channelAppUrl, channelWebUrl);
  };

  const handleOpenBot = async () => {
    setHasOpenedBot(true);
    setErrorMsg('');
    const botAppUrl = `tg://resolve?domain=${botUsername}&start=${encodeURIComponent(telegramVerifyCode)}`;
    const botWebUrl = `https://t.me/${botUsername}?start=${encodeURIComponent(telegramVerifyCode)}`;
    await openTelegramUrl(botAppUrl, botWebUrl);
  };

  const handleConfirmPressed = async () => {
    if (isStrictMode) {
      await checkServerVerification(false);
      return;
    }
    if (!canConfirmFallback) return;
    markTelegramChannelJoined();
  };

  const confirmEnabled = isStrictMode ? hasOpenedBot && !isChecking : canConfirmFallback;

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
          style={[styles.cardWrap, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
        >
          <View style={[styles.card, isDark && styles.cardDark]}>
            <IslamicMosaicRibbon height={3} style={styles.cardTopRibbon} />

            <View style={styles.requiredBadge}>
              <Ionicons name="shield-checkmark" size={13} color="#FDE68A" />
              <Text style={styles.requiredBadgeText}>{copy.badge}</Text>
            </View>

            <View style={styles.emblemStage}>
              <RubAlHizbStar
                size={122}
                primaryColor="#38BDF8"
                secondaryColor="#2DD4BF"
                opacity={0.42}
                speedMs={24000}
                style={{ position: 'absolute' }}
              />
              <PulsingHaloRing size={86} color="#0EA5E9" duration={2200}>
                <View style={styles.tgCircle}>
                  <Ionicons name="paper-plane" size={34} color="#FFFFFF" />
                </View>
              </PulsingHaloRing>
            </View>

            <Text style={[styles.handleText, isDark && { color: '#7DD3FC' }]}>
              @{channelUsername} • @{botUsername}
            </Text>

            <Text style={[styles.title, isDark && styles.textLight, isRTL && styles.rtlText]}>
              {copy.title}
            </Text>

            <Text style={[styles.subtitle, isDark && styles.subtextDark, isRTL && styles.rtlText]}>
              {copy.subtitle(channelUsername, botUsername)}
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
                  {hasOpenedChannel ? copy.step1Done : copy.step1Title(channelUsername)}
                </Text>
              </View>

              <View style={[styles.stepDivider, isDark && { backgroundColor: '#203247' }]} />

              <View style={[styles.stepRow, isRTL && styles.rtlRow]}>
                <View
                  style={[
                    styles.stepIcon,
                    hasOpenedBot ? styles.stepIconReady : styles.stepIconMuted,
                  ]}
                >
                  <Ionicons
                    name={hasOpenedBot ? 'shield-checkmark-outline' : 'lock-closed-outline'}
                    size={14}
                    color={hasOpenedBot ? '#FFFFFF' : '#94A3B8'}
                  />
                </View>
                <Text
                  style={[
                    styles.stepText,
                    isDark && styles.subtextDark,
                    isRTL && styles.rtlText,
                    hasOpenedBot && { color: isDark ? '#FDE68A' : '#0F766E', fontWeight: '800' },
                  ]}
                >
                  {hasOpenedBot ? copy.step2Done : copy.step2Title(botUsername)}
                </Text>
              </View>
            </View>

            {offlineWarning && (
              <View style={styles.offlineBanner}>
                <Ionicons name="cloud-offline-outline" size={14} color="#D97706" />
                <Text style={styles.offlineBannerText}>{copy.offlineNote}</Text>
              </View>
            )}

            {Boolean(errorMsg) && (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle-outline" size={15} color="#E11D48" />
                <Text style={styles.errorBannerText}>{errorMsg}</Text>
              </View>
            )}

            {/* Step 1: Join Official Channel */}
            <Animated.View
              style={[styles.fullWidth, !hasOpenedChannel && { transform: [{ scale: btnPulse }] }]}
            >
              <TouchableOpacity
                style={styles.joinBtn}
                activeOpacity={0.85}
                onPress={handleOpenChannel}
              >
                <Ionicons name="paper-plane" size={18} color="#FFFFFF" />
                <Text style={styles.joinBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {copy.joinBtn(channelUsername)}
                </Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Step 2: Verify with @UmmahTechEthiopiaBot */}
            <TouchableOpacity
              style={[styles.botBtn, !hasOpenedChannel && styles.botBtnSoft]}
              activeOpacity={0.85}
              onPress={handleOpenBot}
            >
              <Ionicons name="shield-checkmark" size={17} color="#FFFFFF" />
              <Text style={styles.botBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {copy.botBtn(botUsername)}
              </Text>
            </TouchableOpacity>

            {/* Final Action: Check Verification / Enter App */}
            <TouchableOpacity
              style={[
                styles.confirmBtn,
                confirmEnabled
                  ? styles.confirmBtnEnabled
                  : isDark
                    ? styles.confirmBtnDisabledDark
                    : styles.confirmBtnDisabled,
              ]}
              activeOpacity={confirmEnabled ? 0.85 : 1}
              disabled={!confirmEnabled}
              onPress={handleConfirmPressed}
            >
              {isChecking ? (
                <ActivityIndicator size="small" color="#022C22" />
              ) : (
                <Ionicons
                  name={confirmEnabled ? 'checkmark-circle' : 'lock-closed'}
                  size={17}
                  color={confirmEnabled ? '#022C22' : '#94A3B8'}
                />
              )}
              <Text
                style={[styles.confirmBtnText, !confirmEnabled && styles.confirmBtnTextDisabled]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {isChecking
                  ? copy.checking
                  : isStrictMode
                    ? copy.verifyBtnStrict
                    : canConfirmFallback
                      ? copy.verifyBtnFallback
                      : copy.verifyLocked(channelUsername)}
              </Text>
            </TouchableOpacity>

            <Text style={[styles.footerNote, isDark && styles.subtextDark]}>
              {confirmEnabled ? copy.verifyNote : copy.waitingHint(channelUsername, botUsername)}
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 18,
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
    paddingVertical: 4,
    borderRadius: 14,
    marginBottom: 6,
  },
  requiredBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#FDE68A',
    letterSpacing: 0.3,
  },
  emblemStage: {
    width: 122,
    height: 106,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tgCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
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
    fontSize: 12,
    fontWeight: '800',
    color: '#0284C7',
    marginBottom: 4,
  },
  title: {
    fontSize: 19,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 12,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 12,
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
    borderRadius: 15,
    padding: 11,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    marginBottom: 12,
  },
  stepsBoxDark: {
    backgroundColor: '#132638',
    borderColor: '#20384E',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  stepDivider: {
    height: 1,
    backgroundColor: '#CCFBF1',
    marginVertical: 8,
  },
  stepIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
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
    backgroundColor: '#4F46E5',
  },
  stepIconMuted: {
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
  },
  stepText: {
    flex: 1,
    fontSize: 12,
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
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 8,
    width: '100%',
  },
  offlineBannerText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 11,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 9,
    width: '100%',
  },
  errorBannerText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#BE123C',
  },
  fullWidth: {
    width: '100%',
  },
  joinBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#0284C7',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 8,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 7,
    elevation: 4,
  },
  joinBtnText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  botBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#4F46E5',
    paddingVertical: 11.5,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 8,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 4,
  },
  botBtnSoft: {
    opacity: 0.9,
  },
  botBtnText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  confirmBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 8,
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
    fontSize: 13,
    fontWeight: '900',
    color: '#022C22',
  },
  confirmBtnTextDisabled: {
    color: '#94A3B8',
  },
  footerNote: {
    fontSize: 10.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 15,
  },
});

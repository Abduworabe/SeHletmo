import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  Easing,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { AppLogo } from './AppLogo';
import { getVerifyConfig, refreshRemoteMediaConfig } from '../config/streamConfig';
import {
  FloatingIslamicSparkles,
  IslamicMosaicRibbon,
  PulsingHaloRing,
  RubAlHizbStar,
} from './IslamicGeometricArt';

const COPY = {
  am: {
    salam: 'አሰላሙ ዐለይኩም ወራሕመቱላሂ ወበረካቱሁ',
    scholarName: 'ሸይኽ ዐብዱልሐሚድ ኢብኑ ያሲን አል–ለተሚይ',
    scholarHonorific: '(ሐፊዘሁሏህ)',
    appLine: 'ትምህርቶች፣ ኪታቦችና ፈታዋዎች',
    badge: 'በበጎ ሥራና በተቅዋ እንተባበር',
    rejoinedNotice:
      'እንኳን በደህና ተመለሱ! ትምህርቶችዎን ለመቀጠል እባክዎ @UmmahTechEthiopia ን ድጋሚ ይቀላቀሉ።',
    ayahMeaning: '«በበጎ ሥራና አላህን በመፍራትም ተረዳዱ» — አል-ማኢዳህ 5:2',
    subtitle: (ch) =>
      `በአንድ ንኪኪ ቴሌግራምን ከፍተው @${ch} ን ይቀላቀሉና ወደ መተግበሪያው ይመለሱ — በራስ-ሰር ይከፈታል!`,
    primaryBtn: (bot) => `በቴሌግራም ተቀላቀልና አረጋግጥ (@${bot})`,
    secondaryCheck: 'አባልነቴን ፈትሽ / ክፈት ✓',
    directChannelLink: (ch) => `ወይም ቻናሉን በቀጥታ ክፈት (@${ch})`,
    noTelegramBtn: 'ቴሌግራም አካውንት የለኝም — በቀጥታ ግባ',
    checking: 'በማረጋገጥ ላይ...',
    notJoinedErr: (ch, bot) =>
      `እስካሁን አልተረጋገጠም። @${ch} ን Join ብለው በ @${bot} ላይ Confirm ይጫኑና ይመለሱ።`,
    networkErr: 'ኢንተርኔትዎን ያረጋግጡና ድጋሚ ይሞክሩ።',
    offlineNote: 'ኢንተርኔት አልተገኘም። ለማረጋገጥ እባክዎ ኢንተርኔት ያብሩ።',
    hopefulFooter: 'ባረከላሁ ፊኩም — አላህ በጠቃሚ ዒልምና በመልካም ሥራ ይባርክዎ።',
  },
  ar: {
    salam: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
    scholarName: 'فضيلة الشيخ عبد الحميد بن ياسين اللتمي',
    scholarHonorific: '(حفظه الله)',
    appLine: 'الدروس والكتب والفتاوى الصوتية',
    badge: 'التعاون على البر والتقوى',
    rejoinedNotice:
      'أهلاً بعودتك! لمواصلة الاستفادة من الدروس يرجى إعادة الانضمام إلى قناة @UmmahTechEthiopia.',
    ayahMeaning: '«وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ» — سورة المائدة: ٢',
    subtitle: (ch) =>
      `بضغطة واحدة فقط: افتح البوت، انضم إلى @${ch} ثم اضغط تأكيد وعُد — سيُفتح التطبيق تلقائياً!`,
    primaryBtn: (bot) => `انضم وتحقق عبر تيليجرام (@${bot})`,
    secondaryCheck: 'تحقق من العضوية الآن ✓',
    directChannelLink: (ch) => `أو افتح القناة مباشرة (@${ch})`,
    noTelegramBtn: 'ليس لدي حساب تيليجرام — دخول مباشر',
    checking: 'جاري التحقق...',
    notJoinedErr: (ch, bot) =>
      `لم يتم التحقق بعد. تأكد من الانضمام إلى @${ch} والضغط على زر التأكيد في @${bot}.`,
    networkErr: 'يرجى التحقق من الاتصال بالإنترنت وإعادة المحاولة.',
    offlineNote: 'لا يوجد اتصال بالإنترنت. يرجى الاتصال للمتابعة.',
    hopefulFooter: 'بارك الله فيكم ونفعكم بالعلم النافع والعمل الصالح.',
  },
  en: {
    salam: 'Assalamu Alaikum wa Rahmatullahi wa Barakatuh',
    scholarName: 'Shaykh Abdulhamid ibn Yasin Al-Latamiyy',
    scholarHonorific: '(may Allah preserve him)',
    appLine: 'Authentic Lectures, Kitab Series & Fatwas',
    badge: 'COOPERATING IN GOODNESS & TAQWA',
    rejoinedNotice:
      'Welcome back! Please rejoin @UmmahTechEthiopia to continue accessing the lessons.',
    ayahMeaning: '“And cooperate in righteousness and piety.” — Al-Ma’idah 5:2',
    subtitle: (ch) =>
      `One quick step: tap below to open Telegram, join @${ch}, confirm once, and return — the app unlocks automatically!`,
    primaryBtn: (bot) => `Join & Verify in Telegram (@${bot})`,
    secondaryCheck: 'Check Status & Enter ✓',
    directChannelLink: (ch) => `Or open @${ch} directly`,
    noTelegramBtn: "I don't have a Telegram account — Continue",
    checking: 'Checking membership...',
    notJoinedErr: (ch, bot) =>
      `Not verified yet. Join @${ch} and tap Confirm inside @${bot}, then return here.`,
    networkErr: 'Please check your internet connection and retry.',
    offlineNote: 'You are offline. Connect to the internet to verify.',
    hopefulFooter: 'BarakAllahu feekum — may Allah bless your pursuit of beneficial knowledge.',
  },
};

export const TelegramJoinGateModal = () => {
  const {
    hasJoinedTelegramChannel,
    noTelegramBypass,
    telegramAuthChecked,
    telegramVerifyCode,
    telegramVerifiedUserId,
    telegramWasRevoked,
    markTelegramChannelJoined,
    continueWithoutTelegram,
    hasCompletedOnboarding,
    hasSeenWelcomeSplash,
    appUpdateInfo,
    isOffline,
    language,
    isRTL,
    theme,
  } = useApp();

  const [verifyCfg, setVerifyCfg] = useState(() => getVerifyConfig());
  const [hasLaunchedTg, setHasLaunchedTg] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [offlineWarning, setOfflineWarning] = useState(false);

  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(20));
  const [btnPulse] = useState(() => new Animated.Value(1));
  const [orbBreath] = useState(() => new Animated.Value(0));

  const awaitingReturnRef = useRef(false);

  // Only show the gate AFTER the fast startup background check confirms user hasn't joined
  const visible =
    telegramAuthChecked &&
    !hasJoinedTelegramChannel &&
    !noTelegramBypass &&
    hasCompletedOnboarding &&
    hasSeenWelcomeSplash &&
    !appUpdateInfo?.isForced;

  const verifyWorkerUrl = verifyCfg?.verifyWorkerUrl || '';
  const isStrictMode = Boolean(verifyWorkerUrl);
  const channelUsername = verifyCfg?.verifyChannelUsername || 'UmmahTechEthiopia';
  const botUsername = verifyCfg?.verifyBotUsername || 'UmmahTechEthiopiaBot';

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
      Animated.timing(fadeAnim, { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 7, tension: 48, useNativeDriver: true }),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(btnPulse, { toValue: 1.03, duration: 1150, useNativeDriver: true }),
        Animated.timing(btnPulse, { toValue: 1, duration: 1150, useNativeDriver: true }),
      ])
    );
    const orbLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(orbBreath, { toValue: 1, duration: 3600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(orbBreath, { toValue: 0, duration: 3600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    pulseLoop.start();
    orbLoop.start();
    return () => {
      pulseLoop.stop();
      orbLoop.stop();
    };
  }, [visible, fadeAnim, slideAnim, btnPulse, orbBreath]);

  const checkServerVerification = useCallback(
    async (silentIfPending = false) => {
      if (!verifyWorkerUrl) return false;
      if (!silentIfPending) {
        setIsChecking(true);
        setErrorMsg('');
      }
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      try {
        const userParam = telegramVerifiedUserId
          ? `&user_id=${encodeURIComponent(telegramVerifiedUserId)}`
          : '';
        const checkUrl = `${verifyWorkerUrl}/verify-status?code=${encodeURIComponent(
          telegramVerifyCode
        )}${userParam}&t=${Date.now()}`;
        const res = await fetch(checkUrl, { method: 'GET', signal: controller.signal });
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
        clearTimeout(timeoutId);
        if (!silentIfPending) setIsChecking(false);
      }
    },
    [verifyWorkerUrl, telegramVerifyCode, telegramVerifiedUserId, markTelegramChannelJoined, language, channelUsername, botUsername]
  );

  // Instant check whenever the modal opens OR user returns to app (even after OS reload!)
  useEffect(() => {
    if (!visible || !isStrictMode) return;
    const initTimer = setTimeout(() => {
      checkServerVerification(true);
    }, 0);
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        awaitingReturnRef.current = false;
        checkServerVerification(false);
      }
    });
    const id = setInterval(() => {
      checkServerVerification(true);
    }, 1800);
    return () => {
      clearTimeout(initTimer);
      sub.remove();
      clearInterval(id);
    };
  }, [visible, isStrictMode, checkServerVerification]);

  if (!visible) return null;

  const isDark = theme === 'dark';
  const copy = COPY[language] || COPY.am;
  const orbScale = orbBreath.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.12] });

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

  const handleOneTapJoinAndVerify = async () => {
    setHasLaunchedTg(true);
    setErrorMsg('');
    const botAppUrl = `tg://resolve?domain=${botUsername}&start=${encodeURIComponent(telegramVerifyCode)}`;
    const botWebUrl = `https://t.me/${botUsername}?start=${encodeURIComponent(telegramVerifyCode)}`;
    await openTelegramUrl(botAppUrl, botWebUrl);
  };

  const handleOpenChannelDirectly = async () => {
    setHasLaunchedTg(true);
    await openTelegramUrl(`tg://resolve?domain=${channelUsername}`, `https://t.me/${channelUsername}`);
  };

  const handleManualCheck = async () => {
    if (isStrictMode) {
      await checkServerVerification(false);
    } else if (hasLaunchedTg) {
      markTelegramChannelJoined();
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={() => {}}>
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
        <IslamicMosaicRibbon height={4} />
        <Animated.View pointerEvents="none" style={[styles.orbTopRight, { transform: [{ scale: orbScale }] }]} />
        <Animated.View pointerEvents="none" style={[styles.orbBottomLeft, { transform: [{ scale: orbScale }] }]} />
        <View pointerEvents="none" style={styles.orbIndigo} />
        <FloatingIslamicSparkles dense />

        <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false} bounces={false}>
          <Animated.View style={[styles.cardWrap, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.bismillahPill}>
              <Ionicons name="moon" size={13} color="#FDE68A" />
              <Text style={styles.bismillahText}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Text>
              <Ionicons name="sparkles" size={13} color="#5EEAD4" />
            </View>

            <View style={[styles.card, isDark && styles.cardDark]}>
              <IslamicMosaicRibbon height={3.5} style={styles.cardTopRibbon} />

              <Text style={[styles.salamText, isDark && { color: '#FDE68A' }]}>{copy.salam}</Text>

              <View style={styles.requiredBadge}>
                <Ionicons name="sparkles" size={11} color="#FDE68A" />
                <Text style={styles.requiredBadgeText}>{copy.badge}</Text>
              </View>

              <View style={styles.emblemStage}>
                <RubAlHizbStar
                  size={132}
                  primaryColor="#FDE68A"
                  secondaryColor="#2DD4BF"
                  opacity={0.5}
                  speedMs={26000}
                  style={{ position: 'absolute' }}
                />
                <PulsingHaloRing size={96} color="#14B8A6" duration={2300}>
                  <View style={styles.logoRing}>
                    <AppLogo size={68} showText={false} />
                    <View style={styles.tgCornerBadge}>
                      <Ionicons name="paper-plane" size={13} color="#FFFFFF" />
                    </View>
                  </View>
                </PulsingHaloRing>
              </View>

              {/* Full Professional Scholarly Name */}
              <Text style={[styles.scholarName, isDark && styles.textLight, isRTL && styles.rtlText]}>
                {copy.scholarName}
              </Text>
              <Text style={[styles.scholarHonorific, isDark && { color: '#5EEAD4' }]}>
                {copy.scholarHonorific} • {copy.appLine}
              </Text>

              {telegramWasRevoked && (
                <View style={styles.rejoinNoticeBanner}>
                  <Ionicons name="heart-outline" size={15} color="#B45309" />
                  <Text style={styles.rejoinNoticeText}>{copy.rejoinedNotice}</Text>
                </View>
              )}

              <View style={[styles.ayahBox, isDark && styles.ayahBoxDark]}>
                <Text style={[styles.ayahArabic, isDark && { color: '#FDE68A' }]}>
                  «وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ»
                </Text>
                <Text style={[styles.ayahMeaning, isDark && { color: '#A7F3D0' }]}>
                  {copy.ayahMeaning}
                </Text>
              </View>

              <Text style={[styles.subtitle, isDark && styles.subtextDark, isRTL && styles.rtlText]}>
                {copy.subtitle(channelUsername)}
              </Text>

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

              {/* Single 1-Tap Action Button -> Direct to @UmmahTechEthiopiaBot */}
              <Animated.View style={[styles.fullWidth, { transform: [{ scale: btnPulse }] }]}>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  activeOpacity={0.85}
                  onPress={handleOneTapJoinAndVerify}
                >
                  <Ionicons name="paper-plane" size={19} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                    {copy.primaryBtn(botUsername)}
                  </Text>
                </TouchableOpacity>
              </Animated.View>

              {/* Optional manual status check (auto-checks on return too) */}
              {hasLaunchedTg && (
                <TouchableOpacity
                  style={[styles.checkBtn, isDark && styles.checkBtnDark]}
                  activeOpacity={0.85}
                  disabled={isChecking}
                  onPress={handleManualCheck}
                >
                  {isChecking ? (
                    <ActivityIndicator size="small" color={isDark ? '#FDE68A' : '#0F766E'} />
                  ) : (
                    <Ionicons name="checkmark-circle" size={17} color={isDark ? '#FDE68A' : '#059669'} />
                  )}
                  <Text style={[styles.checkBtnText, isDark && { color: '#FDE68A' }]}>
                    {isChecking ? copy.checking : copy.secondaryCheck}
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.directLinkBtn}
                onPress={handleOpenChannelDirectly}
                activeOpacity={0.75}
              >
                <Ionicons name="open-outline" size={13} color={isDark ? '#7DD3FC' : '#0284C7'} />
                <Text style={[styles.directLinkText, isDark && { color: '#7DD3FC' }]}>
                  {copy.directChannelLink(channelUsername)}
                </Text>
              </TouchableOpacity>

              <View style={[styles.noTgDivider, isDark && { backgroundColor: '#1E3A4C' }]} />

              <TouchableOpacity
                style={[styles.noTgBtn, isDark && styles.noTgBtnDark]}
                onPress={continueWithoutTelegram}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={copy.noTelegramBtn}
              >
                <Ionicons name="arrow-forward-circle-outline" size={15} color={isDark ? '#CBD5E1' : '#475569'} />
                <Text style={[styles.noTgBtnText, isDark && { color: '#CBD5E1' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {copy.noTelegramBtn}
                </Text>
              </TouchableOpacity>

              <Text style={[styles.footerNote, isDark && styles.subtextDark]}>
                {copy.hopefulFooter}
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#022C22',
    overflow: 'hidden',
  },
  orbTopRight: {
    position: 'absolute',
    top: -70,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(20, 184, 166, 0.25)',
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -80,
    left: -60,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
  },
  orbIndigo: {
    position: 'absolute',
    top: '34%',
    left: -80,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(99, 102, 241, 0.16)',
  },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 20,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    alignItems: 'center',
    gap: 12,
  },
  bismillahPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 22,
    backgroundColor: 'rgba(20, 184, 166, 0.2)',
    borderWidth: 1.2,
    borderColor: 'rgba(253, 230, 138, 0.45)',
  },
  bismillahText: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#FDE68A',
    textAlign: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    paddingHorizontal: 20,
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
    backgroundColor: '#0B1D2C',
    borderColor: '#14B8A6',
  },
  cardTopRibbon: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  salamText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F766E',
    textAlign: 'center',
    marginBottom: 6,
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
  },
  emblemStage: {
    width: 132,
    height: 114,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  logoRing: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#042F2E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FDE68A',
    position: 'relative',
  },
  tgCornerBadge: {
    position: 'absolute',
    bottom: -5,
    right: -5,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  scholarName: {
    fontSize: 17.5,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    lineHeight: 24,
    marginTop: 2,
  },
  scholarHonorific: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0D9488',
    textAlign: 'center',
    marginBottom: 10,
  },
  rejoinNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FFFBEB',
    borderWidth: 1.2,
    borderColor: '#FCD34D',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
    width: '100%',
  },
  rejoinNoticeText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#92400E',
    lineHeight: 16,
  },
  ayahBox: {
    width: '100%',
    backgroundColor: '#ECFDF5',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    marginBottom: 10,
  },
  ayahBoxDark: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderColor: 'rgba(52, 211, 153, 0.35)',
  },
  ayahArabic: {
    fontSize: 16,
    fontWeight: '800',
    color: '#065F46',
    textAlign: 'center',
    marginBottom: 3,
  },
  ayahMeaning: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#047857',
    textAlign: 'center',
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
    marginBottom: 10,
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
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0284C7',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 10,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.35,
    shadowRadius: 9,
    elevation: 6,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  checkBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#ECFDF5',
    borderWidth: 1.2,
    borderColor: '#10B981',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 8,
  },
  checkBtnDark: {
    backgroundColor: 'rgba(20, 184, 166, 0.16)',
    borderColor: '#2DD4BF',
  },
  checkBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065F46',
  },
  directLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    marginBottom: 6,
  },
  directLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284C7',
    textDecorationLine: 'underline',
  },
  noTgDivider: {
    width: '85%',
    height: 1,
    backgroundColor: '#E2E8F0',
    marginTop: 2,
    marginBottom: 8,
  },
  noTgBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    marginBottom: 8,
  },
  noTgBtnDark: {
    borderColor: '#334155',
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
  },
  noTgBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  footerNote: {
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 16,
    fontWeight: '600',
  },
});

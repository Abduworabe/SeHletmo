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
    badge: 'በበጎ ሥራና በተቅዋ እንተባበር',
    rejoinedNotice:
      'እንኳን በደህና ተመለሱ! ከቻናሉ መውጣትዎ ተስተውሏል። ትምህርቶችዎን ለመቀጠል እባክዎ ድጋሚ ይቀላቀሉ።',
    title: 'ከእኛ ጋር በዒልም ጎዳና ይቀላቀሉ',
    subtitle: (ch) =>
      `በቁርኣንና በሐዲሥ — በሰለፎች ግንዛቤ የተዘጋጁ ነፃ ኢስላማዊ መተግበሪያዎችና ጠቃሚ ትምህርቶች እንዲቀጥሉ፣ የአዘጋጁን ቻናል (@${ch}) ይቀላቀሉ።`,
    ayahMeaning: '«በበጎ ሥራና አላህን በመፍራትም ተረዳዱ» — ሱረቱል ማኢዳህ 5:2',
    pillars: [
      { icon: 'book', label: 'ጠቃሚ ዒልም', color: '#34D399' },
      { icon: 'heart', label: 'የደዕዋ ድጋፍ', color: '#FCD34D' },
      { icon: 'notifications', label: 'አዳዲስ ማሻሻያ', color: '#A5B4FC' },
    ],
    step1Title: (ch) => `1. ቻናሉን (@${ch}) ይክፈቱና Join ይበሉ`,
    step1Done: 'በጣም ጥሩ! Join ማለትዎን ያረጋግጡ',
    step2Title: (bot) => `2. በ @${bot} ላይ Start ብለው ያረጋግጡ`,
    step2Done: 'ዝግጁ ነው — አሁን ማረጋገጫውን ይፈትሹ',
    joinBtn: (ch) => `1. ቻናሉን ተቀላቀል (@${ch})`,
    botBtn: (bot) => `2. በ @${bot} አረጋግጥ`,
    checking: 'በማረጋገጥ ላይ...',
    verifyBtnStrict: 'ማረጋገጫውን አረጋግጥ — ግባ ✓',
    verifyBtnFallback: 'ተቀላቅያለሁ — ወደ መተግበሪያው ግባ ✓',
    verifyLocked: (ch) => `መጀመሪያ @${ch} ን ይቀላቀሉ`,
    notJoinedErr: (ch, bot) =>
      `አልተረጋገጠም። በእርግጥ @${ch} ን Join ብለው በ @${bot} ላይ Start መጫንዎን ያረጋግጡና ድጋሚ ይሞክሩ።`,
    networkErr: 'ከማረጋገጫ ሰርቨር ጋር መገናኘት አልተቻለም። ኢንተርኔትዎን ያረጋግጡ።',
    offlineNote: 'ኢንተርኔት አልተገኘም። ለማረጋገጥ እባክዎ ኢንተርኔት ያብሩ።',
    hopefulFooter: 'አላህ በዒልምዎና በመልካም ሥራዎ ይባርክ። አንዴ ከተረጋገጠ በቀጥታ ይከፈታል።',
    backgroundNote: 'የአባልነት ሁኔታ በራስ-ሰር ይረጋገጣል — ባረከላሁ ፊኩም።',
  },
  ar: {
    salam: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
    badge: 'التعاون على البر والتقوى',
    rejoinedNotice:
      'أهلاً بعودتك! لاحظنا مغادرتك القناة، يرجى إعادة الانضمام لمواصلة الاستفادة من الدروس.',
    title: 'انضم إلينا في طريق العلم النافع',
    subtitle: (ch) =>
      `دعماً لنشر التطبيقات الإسلامية المجانية والدروس السلفية على الكتاب والسنة بفهم سلف الأمة، يرجى الانضمام إلى قناة المطور (@${ch}).`,
    ayahMeaning: '«وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ» — سورة المائدة: ٢',
    pillars: [
      { icon: 'book', label: 'علم نافع', color: '#34D399' },
      { icon: 'heart', label: 'دعم الدعوة', color: '#FCD34D' },
      { icon: 'notifications', label: 'تحديثات مباشرة', color: '#A5B4FC' },
    ],
    step1Title: (ch) => `١. افتح @${ch} واضغط انضمام (Join)`,
    step1Done: 'أحسنت! تأكد من الضغط على انضمام (Join)',
    step2Title: (bot) => `٢. اضغط Start في @${bot} للتحقق`,
    step2Done: 'جاهز للتحقق والدخول إلى التطبيق',
    joinBtn: (ch) => `١. انضم إلى القناة (@${ch})`,
    botBtn: (bot) => `٢. التحقق عبر @${bot}`,
    checking: 'جاري التحقق...',
    verifyBtnStrict: 'تحقق من العضوية — دخول ✓',
    verifyBtnFallback: 'لقد انضممت — دخول إلى التطبيق ✓',
    verifyLocked: (ch) => `انضم إلى @${ch} أولاً`,
    notJoinedErr: (ch, bot) =>
      `لم يتم التحقق بعد. تأكد من الانضمام إلى @${ch} والضغط على Start في @${bot} ثم أعد المحاولة.`,
    networkErr: 'تعذر الاتصال بخادم التحقق. تحقق من الإنترنت وحاول مجدداً.',
    offlineNote: 'لا يوجد اتصال بالإنترنت. يرجى الاتصال لإتمام التحقق.',
    hopefulFooter: 'بارك الله في علمك وعملك. بعد التحقق يُفتح التطبيق لك مباشرة.',
    backgroundNote: 'يتم التحقق من العضوية تلقائياً لضمان استمرار الخير — بارك الله فيكم.',
  },
  en: {
    salam: 'Assalamu Alaikum wa Rahmatullahi wa Barakatuh',
    badge: 'UNITING UPON GOODNESS & TAQWA',
    rejoinedNotice:
      'Welcome back! It looks like you left the channel. Please rejoin to continue benefiting from the lessons.',
    title: 'Join Our Beneficial Knowledge Community',
    subtitle: (ch) =>
      `To keep free Salafi apps and authentic lessons grounded in the Quran, Sunnah, and understanding of the Salaf growing, please join the developer channel (@${ch}).`,
    ayahMeaning: '“And cooperate in righteousness and piety.” — Surah Al-Ma’idah 5:2',
    pillars: [
      { icon: 'book', label: 'Sound Knowledge', color: '#34D399' },
      { icon: 'heart', label: 'Support Da’wah', color: '#FCD34D' },
      { icon: 'notifications', label: 'Live Updates', color: '#A5B4FC' },
    ],
    step1Title: (ch) => `1. Open @${ch} & tap Join`,
    step1Done: 'Great! Make sure you tapped Join',
    step2Title: (bot) => `2. Tap Start in @${bot} to verify`,
    step2Done: 'Ready to verify & unlock access',
    joinBtn: (ch) => `1. Join Channel (@${ch})`,
    botBtn: (bot) => `2. Verify via @${bot}`,
    checking: 'Verifying membership...',
    verifyBtnStrict: 'Verify Membership — Enter App ✓',
    verifyBtnFallback: 'I Have Joined — Enter App ✓',
    verifyLocked: (ch) => `Join @${ch} first to continue`,
    notJoinedErr: (ch, bot) =>
      `Not verified yet. Please make sure you joined @${ch} and tapped Start in @${bot}, then try again.`,
    networkErr: 'Could not reach the verification server. Please check your connection.',
    offlineNote: 'You are currently offline. Connect to the internet to verify.',
    hopefulFooter: 'May Allah bless your pursuit of beneficial knowledge. Once verified, access opens immediately.',
    backgroundNote: 'Membership is checked automatically in the background — BarakAllahu feekum.',
  },
};

export const TelegramJoinGateModal = () => {
  const {
    hasJoinedTelegramChannel,
    telegramVerifyCode,
    telegramWasRevoked,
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
  const [slideAnim] = useState(() => new Animated.Value(22));
  const [btnPulse] = useState(() => new Animated.Value(1));
  const [orbBreath] = useState(() => new Animated.Value(0));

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
    slideAnim.setValue(22);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 480, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 7, tension: 48, useNativeDriver: true }),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(btnPulse, { toValue: 1.03, duration: 1200, useNativeDriver: true }),
        Animated.timing(btnPulse, { toValue: 1, duration: 1200, useNativeDriver: true }),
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
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, [visible, fadeAnim, slideAnim, btnPulse, orbBreath]);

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
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
        <IslamicMosaicRibbon height={4} />

        {/* Animated Islamic jewel ambient orbs */}
        <Animated.View pointerEvents="none" style={[styles.orbTopRight, { transform: [{ scale: orbScale }] }]} />
        <Animated.View pointerEvents="none" style={[styles.orbBottomLeft, { transform: [{ scale: orbScale }] }]} />
        <View pointerEvents="none" style={styles.orbIndigo} />
        <View pointerEvents="none" style={styles.orbRose} />
        <FloatingIslamicSparkles dense />

        <ScrollView
          contentContainerStyle={styles.scrollCenter}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Animated.View
            style={[styles.cardWrap, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
          >
            {/* Top Sacred Bismillah Header */}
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

              {/* Animated Geometric Medallion + Verified Telegram Emblem */}
              <View style={styles.emblemStage}>
                <RubAlHizbStar
                  size={130}
                  primaryColor="#FDE68A"
                  secondaryColor="#2DD4BF"
                  opacity={0.5}
                  speedMs={26000}
                  style={{ position: 'absolute' }}
                />
                <PulsingHaloRing size={94} color="#14B8A6" duration={2300}>
                  <View style={styles.logoRing}>
                    <AppLogo size={66} showText={false} />
                    <View style={styles.tgCornerBadge}>
                      <Ionicons name="paper-plane" size={13} color="#FFFFFF" />
                    </View>
                  </View>
                </PulsingHaloRing>
              </View>

              {telegramWasRevoked && (
                <View style={styles.rejoinNoticeBanner}>
                  <Ionicons name="heart-outline" size={15} color="#B45309" />
                  <Text style={styles.rejoinNoticeText}>{copy.rejoinedNotice}</Text>
                </View>
              )}

              <Text style={[styles.title, isDark && styles.textLight, isRTL && styles.rtlText]}>
                {copy.title}
              </Text>

              <Text style={[styles.subtitle, isDark && styles.subtextDark, isRTL && styles.rtlText]}>
                {copy.subtitle(channelUsername)}
              </Text>

              {/* Hopeful Quranic Ayah Encouragement Card */}
              <View style={[styles.ayahBox, isDark && styles.ayahBoxDark]}>
                <Text style={[styles.ayahArabic, isDark && { color: '#FDE68A' }]}>
                  «وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ»
                </Text>
                <Text style={[styles.ayahMeaning, isDark && { color: '#A7F3D0' }]}>
                  {copy.ayahMeaning}
                </Text>
              </View>

              {/* 3 Colorful Salafi Values */}
              <View style={styles.pillarsRow}>
                {copy.pillars.map((p, i) => (
                  <View
                    key={i}
                    style={[
                      styles.pillarChip,
                      {
                        borderColor: p.color,
                        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F8FAFC',
                      },
                    ]}
                  >
                    <Ionicons name={p.icon} size={11} color={p.color} />
                    <Text style={[styles.pillarText, isDark && styles.textLight]}>{p.label}</Text>
                  </View>
                ))}
              </View>

              {/* 2-Step Verification Checklist */}
              <View style={[styles.stepsBox, isDark && styles.stepsBoxDark]}>
                <View style={[styles.stepRow, isRTL && styles.rtlRow]}>
                  <View style={[styles.stepIcon, hasOpenedChannel ? styles.stepIconDone : styles.stepIconPending]}>
                    <Ionicons
                      name={hasOpenedChannel ? 'checkmark' : 'paper-plane-outline'}
                      size={13}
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
                  <View style={[styles.stepIcon, hasOpenedBot ? styles.stepIconReady : styles.stepIconMuted]}>
                    <Ionicons
                      name={hasOpenedBot ? 'shield-checkmark-outline' : 'lock-closed-outline'}
                      size={13}
                      color={hasOpenedBot ? '#FFFFFF' : '#94A3B8'}
                    />
                  </View>
                  <Text
                    style={[
                      styles.stepText,
                      isDark && styles.subtextDark,
                      isRTL && styles.rtlText,
                      hasOpenedBot && { color: isDark ? '#FDE68A' : '#4338CA', fontWeight: '800' },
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

              {/* Step 1 Action: Join @UmmahTechEthiopia */}
              <Animated.View
                style={[styles.fullWidth, !hasOpenedChannel && { transform: [{ scale: btnPulse }] }]}
              >
                <TouchableOpacity style={styles.joinBtn} activeOpacity={0.85} onPress={handleOpenChannel}>
                  <Ionicons name="paper-plane" size={18} color="#FFFFFF" />
                  <Text style={styles.joinBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {copy.joinBtn(channelUsername)}
                  </Text>
                </TouchableOpacity>
              </Animated.View>

              {/* Step 2 Action: Verify via @UmmahTechEthiopiaBot */}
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

              {/* Final Action: Verify / Unlock */}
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
                {copy.hopefulFooter}
              </Text>
              <Text style={[styles.bgCheckNote, isDark && { color: '#64748B' }]}>
                {copy.backgroundNote}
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
    top: '32%',
    left: -80,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(99, 102, 241, 0.16)',
  },
  orbRose: {
    position: 'absolute',
    bottom: '22%',
    right: -70,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(225, 29, 72, 0.12)',
  },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 18,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 430,
    alignSelf: 'center',
    alignItems: 'center',
    gap: 10,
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
    fontSize: 16,
    fontWeight: '800',
    color: '#FDE68A',
    textAlign: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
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
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F766E',
    textAlign: 'center',
    marginBottom: 5,
  },
  requiredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#064E3B',
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 14,
    marginBottom: 4,
  },
  requiredBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#FDE68A',
    letterSpacing: 0.2,
  },
  emblemStage: {
    width: 132,
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoRing: {
    width: 78,
    height: 78,
    borderRadius: 24,
    backgroundColor: '#042F2E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FDE68A',
    position: 'relative',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 7,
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
  rejoinNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FFFBEB',
    borderWidth: 1.2,
    borderColor: '#FCD34D',
    borderRadius: 12,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 6,
    width: '100%',
  },
  rejoinNoticeText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#92400E',
    lineHeight: 16,
  },
  title: {
    fontSize: 19,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 10,
  },
  ayahBox: {
    width: '100%',
    backgroundColor: '#ECFDF5',
    borderRadius: 14,
    paddingVertical: 9,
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
    fontSize: 15.5,
    fontWeight: '800',
    color: '#065F46',
    textAlign: 'center',
    marginBottom: 2,
  },
  ayahMeaning: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
    textAlign: 'center',
  },
  pillarsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 10,
  },
  pillarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  pillarText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#0F172A',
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
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    marginBottom: 10,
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
    marginVertical: 7,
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
    marginBottom: 8,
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
    opacity: 0.92,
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
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 16,
    fontWeight: '600',
  },
  bgCheckNote: {
    fontSize: 10,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 3,
  },
});

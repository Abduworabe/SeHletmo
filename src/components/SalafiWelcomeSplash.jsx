import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppLogo } from './AppLogo';
import { useApp } from '../context/AppContext';
import {
  FloatingIslamicSparkles,
  IslamicMosaicRibbon,
  PulsingHaloRing,
  RubAlHizbStar,
} from './IslamicGeometricArt';

export const SalafiWelcomeSplash = () => {
  const { hasSeenWelcomeSplash, markWelcomeSplashSeen, language } = useApp();
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [scaleAnim] = useState(() => new Animated.Value(0.9));
  const [contentSlide] = useState(() => new Animated.Value(18));
  const [progressAnim] = useState(() => new Animated.Value(0));
  const dismissedRef = useRef(false);

  const visible = !hasSeenWelcomeSplash;

  useEffect(() => {
    if (!visible) return;
    dismissedRef.current = false;
    fadeAnim.setValue(0);
    scaleAnim.setValue(0.9);
    contentSlide.setValue(18);
    progressAnim.setValue(0);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 48,
        useNativeDriver: true,
      }),
      Animated.spring(contentSlide, {
        toValue: 0,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 5500,
        useNativeDriver: false,
      }),
    ]).start();

    const timer = setTimeout(() => {
      if (dismissedRef.current) return;
      dismissedRef.current = true;
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 420,
        useNativeDriver: true,
      }).start(() => {
        markWelcomeSplashSeen();
      });
    }, 5500);

    return () => clearTimeout(timer);
  }, [visible, fadeAnim, scaleAnim, contentSlide, progressAnim, markWelcomeSplashSeen]);

  if (!visible) return null;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const triadPillars = [
    {
      label: language === 'ar' ? 'الكتاب' : language === 'am' ? 'ቁርኣን' : 'Quran',
      color: '#10B981',
      bg: 'rgba(16, 185, 129, 0.2)',
      icon: 'book',
    },
    {
      label: language === 'ar' ? 'السنة' : language === 'am' ? 'ሐዲሥ' : 'Sunnah',
      color: '#FBBF24',
      bg: 'rgba(245, 158, 11, 0.22)',
      icon: 'sparkles',
    },
    {
      label: language === 'ar' ? 'منهج السلف' : language === 'am' ? 'መንሐጀ ሰለፍ' : 'Salaf Manhaj',
      color: '#A5B4FC',
      bg: 'rgba(99, 102, 241, 0.24)',
      icon: 'compass',
    },
  ];

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={markWelcomeSplashSeen}>
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
        <IslamicMosaicRibbon height={4} />

        {/* Colorful ambient Islamic jewel glow orbs */}
        <View pointerEvents="none" style={styles.orbTopRight} />
        <View pointerEvents="none" style={styles.orbBottomLeft} />
        <View pointerEvents="none" style={styles.orbCenterIndigo} />
        <FloatingIslamicSparkles dense />

        <Animated.View
          style={[
            styles.inner,
            { opacity: fadeAnim, transform: [{ scale: scaleAnim }, { translateY: contentSlide }] },
          ]}
        >
          {/* Top Bismillah */}
          <View style={styles.bismillahPill}>
            <Ionicons name="moon" size={14} color="#FDE68A" />
            <Text style={styles.bismillahText}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Text>
            <Ionicons name="sparkles" size={14} color="#5EEAD4" />
          </View>

          {/* Animated Rotating 8-Point Islamic Star & Pulsing Medallion */}
          <View style={styles.starStage}>
            <RubAlHizbStar
              size={172}
              primaryColor="#FDE68A"
              secondaryColor="#2DD4BF"
              opacity={0.5}
              speedMs={24000}
              style={{ position: 'absolute' }}
            />
            <PulsingHaloRing size={132} color="#14B8A6" minScale={0.95} maxScale={1.08} duration={2200}>
              <View style={styles.medallionOuter}>
                <View style={styles.medallionInner}>
                  <AppLogo size={90} showText={false} />
                </View>
              </View>
            </PulsingHaloRing>
          </View>

          {/* Warm Islamic Greeting */}
          <Text style={styles.salamAr}>السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ</Text>
          <Text style={styles.salamAm}>
            {language === 'en'
              ? 'Warmly Welcoming You — May Allah Bless Your Knowledge'
              : 'አሰላሙ ዐለይኩም ወራሕመቱላሂ ወበረካቱሁ — እንኳን በደህና መጡ'}
          </Text>

          <Text style={styles.appTitle}>የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ</Text>

          {/* Colorful Salafi Triad Pillars */}
          <View style={styles.triadRow}>
            {triadPillars.map((p, idx) => (
              <View
                key={idx}
                style={[
                  styles.triadPill,
                  { backgroundColor: p.bg, borderColor: p.color },
                ]}
              >
                <Ionicons name={p.icon} size={12} color={p.color} />
                <Text style={[styles.triadText, { color: '#F8FAFC' }]}>{p.label}</Text>
              </View>
            ))}
          </View>

          {/* Authentic Salafi Quote Card */}
          <View style={styles.quoteCard}>
            <IslamicMosaicRibbon height={2.5} style={{ position: 'absolute', top: 0, left: 0, right: 0 }} />
            <Ionicons name="sparkles" size={16} color="#FDE68A" />
            <Text style={styles.quoteAr}>
              «إِنَّ هَٰذَا الْعِلْمَ دِينٌ فَانْظُرُوا عَمَّنْ تَأْخُذُونَ دِينَكُمْ»
            </Text>
            <Text style={styles.quoteSub}>
              {language === 'en'
                ? '"Indeed this knowledge is religion, so look from whom you take your religion." — Ibn Sirin'
                : '«ይህ ዕውቀት ዲን ነው፤ ስለዚህ ዲናችሁን ከማን እንደምትወስዱ ተመልከቱ።» — ኢብኑ ሲሪን'}
            </Text>
          </View>

          {/* Smooth Progress Bar & Enter Button */}
          <View style={styles.progressSection}>
            <View style={styles.progressTrack}>
              <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
            </View>
            <TouchableOpacity
              style={styles.skipBtn}
              activeOpacity={0.85}
              onPress={() => {
                dismissedRef.current = true;
                markWelcomeSplashSeen();
              }}
            >
              <Ionicons name="play-circle" size={18} color="#022C22" />
              <Text style={styles.skipText}>
                {language === 'ar'
                  ? 'ابدأ التعلم الآن ←'
                  : language === 'am'
                    ? 'ወደ ትምህርት ግባ →'
                    : 'Begin Learning →'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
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
    backgroundColor: 'rgba(20, 184, 166, 0.22)',
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -80,
    left: -60,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
  },
  orbCenterIndigo: {
    position: 'absolute',
    top: '36%',
    right: -90,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(99, 102, 241, 0.14)',
  },
  inner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    gap: 10,
  },
  bismillahPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 24,
    backgroundColor: 'rgba(20, 184, 166, 0.18)',
    borderWidth: 1.2,
    borderColor: 'rgba(253, 230, 138, 0.45)',
    marginBottom: 4,
  },
  bismillahText: {
    fontSize: 17.5,
    fontWeight: '800',
    color: '#FDE68A',
    textAlign: 'center',
  },
  starStage: {
    width: 174,
    height: 158,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallionOuter: {
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: 'rgba(20, 184, 166, 0.2)',
    borderWidth: 2,
    borderColor: '#2DD4BF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#14B8A6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 9,
  },
  medallionInner: {
    width: 102,
    height: 102,
    borderRadius: 51,
    backgroundColor: '#042F2E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(253, 230, 138, 0.6)',
  },
  salamAr: {
    fontSize: 17.5,
    fontWeight: '900',
    color: '#FDE68A',
    textAlign: 'center',
  },
  salamAm: {
    fontSize: 13,
    fontWeight: '700',
    color: '#CCFBF1',
    textAlign: 'center',
  },
  appTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 2,
  },
  triadRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  triadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
  },
  triadText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  quoteCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderRadius: 20,
    padding: 16,
    paddingTop: 18,
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.35)',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    overflow: 'hidden',
  },
  quoteAr: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 24,
  },
  quoteSub: {
    fontSize: 12,
    color: '#A7F3D0',
    textAlign: 'center',
    lineHeight: 18,
  },
  progressSection: {
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    marginTop: 14,
    gap: 12,
  },
  progressTrack: {
    width: '100%',
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FDE68A',
    borderRadius: 3,
  },
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 26,
    backgroundColor: '#FDE68A',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#022C22',
  },
});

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

export const SalafiWelcomeSplash = () => {
  const { hasSeenWelcomeSplash, markWelcomeSplashSeen, language } = useApp();
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [scaleAnim] = useState(() => new Animated.Value(0.94));
  const [progressAnim] = useState(() => new Animated.Value(0));
  const dismissedRef = useRef(false);

  const visible = !hasSeenWelcomeSplash;

  useEffect(() => {
    if (!visible) return;
    dismissedRef.current = false;

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 650,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 7000,
        useNativeDriver: false,
      }),
    ]).start();

    const timer = setTimeout(() => {
      if (dismissedRef.current) return;
      dismissedRef.current = true;
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }).start(() => {
        markWelcomeSplashSeen();
      });
    }, 7000);

    return () => clearTimeout(timer);
  }, [visible, fadeAnim, scaleAnim, progressAnim, markWelcomeSplashSeen]);

  if (!visible) return null;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={markWelcomeSplashSeen}>
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
        <Animated.View style={[styles.inner, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
          {/* Top Bismillah */}
          <View style={styles.bismillahPill}>
            <Text style={styles.bismillahText}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Text>
          </View>

          {/* Glowing Medallion & Scholar Logo */}
          <View style={styles.medallionOuter}>
            <View style={styles.medallionInner}>
              <AppLogo size={92} showText={false} />
            </View>
          </View>

          {/* Warm Islamic Greeting */}
          <Text style={styles.salamAr}>السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ</Text>
          <Text style={styles.salamAm}>
            {language === 'en'
              ? 'Peace & Blessings of Allah Be Upon You'
              : 'አሰላሙ ዐለይኩም ወራሕመቱላሂ ወበረካቱሁ'}
          </Text>

          <Text style={styles.appTitle}>የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ</Text>
          <Text style={styles.appSub}>
            {language === 'ar'
              ? 'الكتاب والسنة بفهم سلف الأمة'
              : language === 'en'
                ? 'Quran & Sunnah Upon the Understanding of the Salaf'
                : 'በቁርኣንና በሐዲሥ — በሰለፎች ግንዛቤ'}
          </Text>

          {/* Authentic Salafi Quote Card */}
          <View style={styles.quoteCard}>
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

          {/* 7-Second Progress Bar & Pro Enter Button */}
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
              <Text style={styles.skipText}>
                {language === 'ar' ? 'ابدأ التعلم الآن ←' : language === 'en' ? 'Begin Learning →' : 'ወደ መተግበሪያው ግባ →'}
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
  },
  inner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  bismillahPill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(20, 184, 166, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.35)',
    marginBottom: 8,
  },
  bismillahText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FDE68A',
    textAlign: 'center',
  },
  medallionOuter: {
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundColor: 'rgba(20, 184, 166, 0.16)',
    borderWidth: 2,
    borderColor: '#14B8A6',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
    shadowColor: '#14B8A6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  medallionInner: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: '#042F2E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.45)',
  },
  salamAr: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FDE68A',
    textAlign: 'center',
    marginTop: 4,
  },
  salamAm: {
    fontSize: 14,
    fontWeight: '700',
    color: '#CCFBF1',
    textAlign: 'center',
  },
  appTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 6,
  },
  appSub: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5EEAD4',
    textAlign: 'center',
  },
  quoteCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.35)',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  quoteAr: {
    fontSize: 15,
    fontWeight: '700',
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
    marginTop: 18,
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
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: 'rgba(20, 184, 166, 0.22)',
    borderWidth: 1,
    borderColor: '#14B8A6',
  },
  skipText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FDE68A',
  },
});

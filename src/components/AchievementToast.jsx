import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';

export const AchievementToast = () => {
  const { recentAchievementToast, language } = useApp();
  const [slideAnim] = useState(() => new Animated.Value(-100));

  useEffect(() => {
    if (recentAchievementToast) {
      Animated.sequence([
        Animated.spring(slideAnim, {
          toValue: 20,
          useNativeDriver: true,
          tension: 80,
          friction: 8,
        }),
        Animated.delay(3000),
        Animated.timing(slideAnim, {
          toValue: -120,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [recentAchievementToast, slideAnim]);

  if (!recentAchievementToast) return null;

  const title =
    language === 'ar'
      ? recentAchievementToast.title_ar
      : language === 'am'
      ? recentAchievementToast.title_am
      : recentAchievementToast.title_en;

  const desc =
    language === 'ar'
      ? recentAchievementToast.desc_ar
      : language === 'am'
      ? recentAchievementToast.desc_am
      : recentAchievementToast.desc_en;

  return (
    <Animated.View style={[styles.container, { transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.badgeBox}>
        <Ionicons name="trophy" size={26} color="#F59E0B" />
      </View>
      <View style={styles.textContainer}>
        <View style={styles.headerRow}>
          <Text style={styles.congratsLabel}>
            {language === 'ar' ? '🎉 إنجاز جديد!' : '🎉 አዲስ ሜዳሊያ ተከፍቷል!'}
          </Text>
          <Text style={styles.pointsLabel}>+{recentAchievementToast.points} pts</Text>
        </View>
        <Text style={styles.achievementTitle}>{title}</Text>
        <Text style={styles.achievementDesc}>{desc}</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 40,
    left: 16,
    right: 16,
    zIndex: 9999,
    backgroundColor: '#042F2E',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 10,
  },
  badgeBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  textContainer: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  congratsLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F59E0B',
    textTransform: 'uppercase',
  },
  pointsLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#34D399',
  },
  achievementTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  achievementDesc: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
});

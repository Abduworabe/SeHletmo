import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useAudioPlayer } from '../context/AudioPlayerContext';

export const PushNotificationToast = () => {
  const { currentPushNotification, dismissPushNotification, isRTL, theme } = useApp();
  const { playLesson } = useAudioPlayer();
  const isDark = theme === 'dark';

  const [translateY] = useState(() => new Animated.Value(-120));

  const handleDismiss = useCallback(() => {
    Animated.timing(translateY, {
      toValue: -120,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      dismissPushNotification();
    });
  }, [translateY, dismissPushNotification]);

  useEffect(() => {
    if (currentPushNotification) {
      Animated.spring(translateY, {
        toValue: 10,
        useNativeDriver: true,
        bounciness: 6,
      }).start();

      const timer = setTimeout(() => {
        handleDismiss();
      }, 7000);

      return () => clearTimeout(timer);
    }
  }, [currentPushNotification, translateY, handleDismiss]);

  const handleTap = () => {
    if (currentPushNotification?.lesson) {
      playLesson(currentPushNotification.lesson);
    }
    handleDismiss();
  };

  if (!currentPushNotification) return null;

  return (
    <Animated.View
      style={[
        styles.toastWrapper,
        { transform: [{ translateY }] },
      ]}
    >
      <TouchableOpacity
        style={[styles.toastContainer, isDark && styles.toastDark, isRTL && styles.rtlRow]}
        onPress={handleTap}
        activeOpacity={0.9}
      >
        <View style={styles.iconCircle}>
          <Ionicons name="notifications" size={18} color="#FFFFFF" />
        </View>

        <View style={[styles.textWrap, isRTL && { alignItems: 'flex-end' }]}>
          <View style={[styles.topRow, isRTL && styles.rtlRow]}>
            <Text style={styles.topicBadge}>
              #{currentPushNotification.topic || 'lessons'}
            </Text>
            <Text style={styles.timeText}>Just now</Text>
          </View>
          <Text style={[styles.title, isDark && styles.textLight]} numberOfLines={1}>
            {currentPushNotification.title}
          </Text>
          <Text style={[styles.body, isDark && styles.textMutedDark]} numberOfLines={2}>
            {currentPushNotification.body}
          </Text>
        </View>

        <TouchableOpacity onPress={handleDismiss} style={styles.closeBtn}>
          <Ionicons name="close" size={16} color="#94A3B8" />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toastWrapper: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    zIndex: 9999,
  },
  toastContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 8,
    gap: 12,
  },
  toastDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textWrap: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  topicBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0D9488',
    textTransform: 'uppercase',
  },
  timeText: {
    fontSize: 10,
    color: '#94A3B8',
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  body: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  textLight: {
    color: '#F8FAFC',
  },
  textMutedDark: {
    color: '#94A3B8',
  },
  closeBtn: {
    padding: 6,
  },
});

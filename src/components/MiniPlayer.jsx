import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { useApp } from '../context/AppContext';
import { BookReaderModal } from './BookReaderModal';
import { getBookCover } from '../data/bookCovers';

export const MiniPlayer = () => {
  const { currentLesson, isPlaying, togglePlayPause, setIsFullPlayerVisible, positionSec, durationSec, skipBy } =
    useAudioPlayer();
  const { language, isRTL, theme } = useApp();
  const isDark = theme === 'dark';

  const [showBookModal, setShowBookModal] = useState(false);

  if (!currentLesson) return null;

  const lessonTitle =
    language === 'ar'
      ? currentLesson.title_ar
      : language === 'am'
      ? currentLesson.title_am
      : currentLesson.title_en;

  const progressPercent = durationSec > 0 ? (positionSec / durationSec) * 100 : 0;

  return (
    <View style={[styles.wrapper, isDark && styles.wrapperDark]}>
      {/* Progress Bar Header */}
      <View style={styles.progressBarTrack}>
        <View style={[styles.progressBarFill, { width: `${Math.min(100, Math.max(0, progressPercent))}%` }]} />
      </View>

      <TouchableOpacity
        style={[styles.container, isRTL && styles.rtlRow]}
        onPress={() => setIsFullPlayerVisible(true)}
        activeOpacity={0.9}
      >
        <View style={styles.artworkContainer}>
          <Image
            source={getBookCover(
              currentLesson?.seriesId || (String(currentLesson?.id || '').startsWith('fat_') ? 'ser_fatawa_series' : null)
            )}
            style={styles.artworkImage}
            resizeMode="cover"
          />
        </View>

        <View style={[styles.infoSection, isRTL && { alignItems: 'flex-end' }]}>
          <Text style={[styles.title, isDark && styles.textLight]} numberOfLines={1}>
            {lessonTitle}
          </Text>
          <Text style={[styles.speaker, isDark && styles.speakerDark]} numberOfLines={1}>
            {currentLesson.speaker}
          </Text>
        </View>

        <View style={[styles.controls, isRTL && styles.rtlRow]}>
          <TouchableOpacity
            style={styles.controlBtn}
            onPress={(e) => {
              e.stopPropagation();
              setShowBookModal(true);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="book-outline" size={20} color="#0D9488" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlBtn}
            onPress={() => skipBy(-15)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="refresh" size={18} color={isDark ? '#E2E8F0' : '#475569'} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.playPauseBtn}
            onPress={togglePlayPause}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {/* Book/PDF Reader Modal while audio plays */}
      <BookReaderModal
        visible={showBookModal}
        onClose={() => setShowBookModal(false)}
        lesson={currentLesson}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  wrapperDark: {
    backgroundColor: '#1E293B',
    borderTopColor: '#334155',
  },
  progressBarTrack: {
    width: '100%',
    height: 3,
    backgroundColor: '#E2E8F0',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#0D9488',
  },
  container: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  artworkContainer: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    overflow: 'hidden',
  },
  artworkImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  infoSection: {
    flex: 1,
    flexShrink: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  textLight: {
    color: '#F8FAFC',
  },
  speaker: {
    fontSize: 11,
    color: '#64748B',
  },
  speakerDark: {
    color: '#94A3B8',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  controlBtn: {
    padding: 6,
  },
  playPauseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { useApp } from '../context/AppContext';
import { BookReaderModal } from './BookReaderModal';
import { getBookCover } from '../data/bookCovers';
import { useResponsiveLayout } from '../utils/responsive';

export const MiniPlayer = () => {
  const { currentLesson, isPlaying, togglePlayPause, closePlayer, setIsFullPlayerVisible, positionSec, durationSec, skipBy } =
    useAudioPlayer();
  const { language, isRTL, theme } = useApp();
  const isDark = theme === 'dark';
  const { isSmallPhone, isTablet, horizontalPadding } = useResponsiveLayout(960);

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
        style={[
          styles.container,
          isRTL && styles.rtlRow,
          {
            maxWidth: isTablet ? 960 : '100%',
            paddingHorizontal: horizontalPadding,
            gap: isSmallPhone ? 8 : 10,
            minHeight: isSmallPhone ? 56 : 60,
          },
        ]}
        onPress={() => setIsFullPlayerVisible(true)}
        activeOpacity={0.9}
      >
        <View
          style={[
            styles.artworkContainer,
            isSmallPhone && { width: 38, height: 38, borderRadius: 9 },
          ]}
        >
          <Image
            source={getBookCover(
              currentLesson?.seriesId || (String(currentLesson?.id || '').startsWith('fat_') ? 'ser_fatawa_series' : null)
            )}
            style={styles.artworkImage}
            resizeMode="cover"
          />
        </View>

        <View style={[styles.infoSection, isRTL && { alignItems: 'flex-end' }]}>
          <Text
            style={[styles.title, isSmallPhone && { fontSize: 12.5 }, isDark && styles.textLight]}
            numberOfLines={1}
          >
            {lessonTitle}
          </Text>
          <Text style={[styles.speaker, isDark && styles.speakerDark]} numberOfLines={1}>
            {currentLesson.speaker}
          </Text>
        </View>

        <View style={[styles.controls, isRTL && styles.rtlRow, isSmallPhone && { gap: 6 }]}>
          <TouchableOpacity
            style={styles.controlBtn}
            onPress={(e) => {
              e.stopPropagation();
              setShowBookModal(true);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="book-outline" size={isSmallPhone ? 18 : 20} color="#0D9488" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlBtn}
            onPress={(e) => {
              e.stopPropagation();
              skipBy(-15);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="refresh" size={isSmallPhone ? 17 : 18} color={isDark ? '#E2E8F0' : '#475569'} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.playPauseBtn,
              isSmallPhone && { width: 34, height: 34, borderRadius: 17 },
            ]}
            onPress={(e) => {
              e.stopPropagation();
              togglePlayPause();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          >
            <Ionicons name={isPlaying ? 'pause' : 'play'} size={isSmallPhone ? 18 : 20} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.closeBtn,
              isDark && styles.closeBtnDark,
              isSmallPhone && { width: 28, height: 28, borderRadius: 14 },
            ]}
            onPress={(e) => {
              e.stopPropagation();
              closePlayer();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
            accessibilityLabel="Close audio player"
            accessibilityRole="button"
          >
            <Ionicons name="close" size={isSmallPhone ? 16 : 18} color={isDark ? '#FDA4AF' : '#E11D48'} />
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
    borderTopWidth: 1.5,
    borderTopColor: '#99F6E4',
    elevation: 12,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
  },
  wrapperDark: {
    backgroundColor: '#0B1D26',
    borderTopColor: '#14B8A6',
  },
  progressBarTrack: {
    width: '100%',
    height: 3.5,
    backgroundColor: '#DCE7E4',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
  },
  container: {
    width: '100%',
    alignSelf: 'center',
    minHeight: 60,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  artworkContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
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
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnDark: {
    backgroundColor: 'rgba(225, 29, 72, 0.16)',
    borderColor: 'rgba(253, 164, 175, 0.35)',
  },
});

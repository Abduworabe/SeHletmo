import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const AppLogo = ({
  size = 46,
  showText = false,
  subtitle = null,
  isDark = false,
  useImage = true,
}) => {
  return (
    <View style={styles.container}>
      {useImage ? (
        <Image
          source={require('../../assets/logo.png')}
          style={{
            width: size,
            height: size,
            borderRadius: Math.round(size * 0.24),
            borderWidth: 1.5,
            borderColor: '#F59E0B',
          }}
          resizeMode="cover"
        />
      ) : (
        <View
          style={[
            styles.logoBadge,
            {
              width: size,
              height: size,
              borderRadius: Math.round(size * 0.28),
            },
          ]}
        >
          <View
            style={[
              styles.innerRing,
              {
                width: size - 8,
                height: size - 8,
                borderRadius: Math.round((size - 8) * 0.26),
              },
            ]}
          >
            <Ionicons name="book" size={Math.round(size * 0.52)} color="#F59E0B" />
          </View>
        </View>
      )}

      {showText && (
        <View style={styles.textColumn}>
          <Text style={[styles.titleText, isDark && styles.textLight]}>
            አል-ለተሚይ <Text style={styles.goldAccent}>•</Text> LATAMO
          </Text>
          {subtitle && (
            <Text style={[styles.subText, isDark && styles.textMutedDark]}>
              {subtitle}
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoBadge: {
    backgroundColor: '#042F2E',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  innerRing: {
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F766E',
  },
  textColumn: {
    justifyContent: 'center',
  },
  titleText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  goldAccent: {
    color: '#F59E0B',
    fontWeight: '900',
  },
  subText: {
    fontSize: 11,
    color: '#0D9488',
    fontWeight: '700',
    marginTop: 1,
  },
  textLight: {
    color: '#F8FAFC',
  },
  textMutedDark: {
    color: '#94A3B8',
  },
});

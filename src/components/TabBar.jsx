import React, { useEffect, useState } from 'react';
import { Animated, View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useResponsiveLayout } from '../utils/responsive';
import { hexToRgba } from '../theme/palette';

const AnimatedTabButton = ({ tab, isActive, isDark, iconSize, labelSize, onPress }) => {
  const [scale] = useState(() => new Animated.Value(isActive ? 1.1 : 1));

  useEffect(() => {
    Animated.spring(scale, {
      toValue: isActive ? 1.12 : 1,
      friction: 5,
      tension: 140,
      useNativeDriver: true,
    }).start();
  }, [isActive, scale]);

  return (
    <TouchableOpacity
      style={[
        styles.tabItem,
        isActive && { backgroundColor: hexToRgba(tab.color, isDark ? 0.2 : 0.12) },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={tab.label}
    >
      {isActive && <View style={[styles.activeTopIndicator, { backgroundColor: tab.color }]} />}
      <Animated.View style={[styles.iconWrap, { transform: [{ scale }] }]}>
        <Ionicons
          name={isActive ? tab.iconActive : tab.icon}
          size={iconSize}
          color={isActive ? tab.color : isDark ? '#64748B' : '#94A3B8'}
        />
        {tab.badge > 0 && (
          <View style={[styles.badge, { backgroundColor: isActive ? tab.color : '#0D9488' }]}>
            <Text style={styles.badgeText}>{tab.badge > 99 ? '99+' : tab.badge}</Text>
          </View>
        )}
      </Animated.View>
      <Text
        style={[
          styles.tabLabel,
          { fontSize: labelSize },
          isDark && styles.tabLabelDark,
          isActive && { color: isDark ? '#F8FAFC' : tab.color, fontWeight: '800' },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.76}
      >
        {tab.label}
      </Text>
    </TouchableOpacity>
  );
};

export const TabBar = () => {
  const { activeTab, setActiveTab, t, isRTL, theme, downloadedIds, savedPdfNames } = useApp();
  const insets = useSafeAreaInsets();
  const { isSmallPhone, isTablet } = useResponsiveLayout(760);
  const isDark = theme === 'dark';
  const offlineTotalCount = (downloadedIds?.size || 0) + (savedPdfNames?.size || 0);
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 14 : 8);
  const iconSize = isSmallPhone ? 20 : isTablet ? 24 : 22;
  const labelSize = isSmallPhone ? 9.5 : isTablet ? 11.5 : 10.5;

  const tabs = [
    { key: 'home', label: t.home, icon: 'home-outline', iconActive: 'home', color: '#0D9488' },
    { key: 'library', label: t.library, icon: 'library-outline', iconActive: 'library', color: '#4F46E5' },
    { key: 'downloads', label: t.downloads, icon: 'arrow-down-circle-outline', iconActive: 'arrow-down-circle', badge: offlineTotalCount, color: '#0284C7' },
    { key: 'newsFatwa', label: t.newsFatwa, icon: 'help-circle-outline', iconActive: 'help-circle', color: '#2563EB' },
    { key: 'more', label: t.more, icon: 'ellipsis-horizontal-circle-outline', iconActive: 'ellipsis-horizontal-circle', color: '#D97706' },
  ];

  return (
    <View
      style={[
        styles.tabBarOuter,
        isDark && styles.tabBarDark,
        { paddingBottom: bottomInset },
      ]}
    >
      <View
        style={[
          styles.tabBarInner,
          isRTL && styles.rtlRow,
          {
            maxWidth: isTablet ? 760 : '100%',
            paddingHorizontal: isSmallPhone ? 4 : isTablet ? 16 : 6,
            minHeight: isSmallPhone ? 52 : 56,
          },
        ]}
      >
        {tabs.map((tab) => (
          <AnimatedTabButton
            key={tab.key}
            tab={tab}
            isActive={activeTab === tab.key}
            isDark={isDark}
            iconSize={iconSize}
            labelSize={labelSize}
            onPress={() => setActiveTab(tab.key)}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  tabBarOuter: {
    width: '100%',
    paddingTop: 6,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#DCE7E4',
    elevation: 10,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  tabBarDark: {
    backgroundColor: '#08111B',
    borderTopColor: '#18283B',
  },
  tabBarInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 2,
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  tabItem: {
    flex: 1,
    minWidth: 0,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 3,
    borderRadius: 12,
    gap: 3,
    position: 'relative',
  },
  tabItemActive: {
    backgroundColor: '#F0FDFA',
  },
  tabItemActiveDark: {
    backgroundColor: 'rgba(20, 184, 166, 0.14)',
  },
  activeTopIndicator: {
    position: 'absolute',
    top: -6,
    width: 24,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: '#0D9488',
  },
  iconWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#0D9488',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  tabLabel: {
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
  },
  tabLabelDark: {
    color: '#94A3B8',
  },
  tabLabelActive: {
    color: '#0D9488',
    fontWeight: '700',
  },
});

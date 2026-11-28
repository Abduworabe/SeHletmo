import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useResponsiveLayout } from '../utils/responsive';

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
    { key: 'home', label: t.home, icon: 'home-outline', iconActive: 'home' },
    { key: 'library', label: t.library, icon: 'library-outline', iconActive: 'library' },
    { key: 'downloads', label: t.downloads, icon: 'arrow-down-circle-outline', iconActive: 'arrow-down-circle', badge: offlineTotalCount },
    { key: 'newsFatwa', label: t.newsFatwa, icon: 'help-circle-outline', iconActive: 'help-circle' },
    { key: 'more', label: t.more, icon: 'ellipsis-horizontal-circle-outline', iconActive: 'ellipsis-horizontal-circle' },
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
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabItem,
                isActive && (isDark ? styles.tabItemActiveDark : styles.tabItemActive),
              ]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.75}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
            >
              {isActive && <View style={styles.activeTopIndicator} />}
              <View style={styles.iconWrap}>
                <Ionicons
                  name={isActive ? tab.iconActive : tab.icon}
                  size={iconSize}
                  color={isActive ? '#0D9488' : isDark ? '#64748B' : '#94A3B8'}
                />
                {tab.badge > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{tab.badge > 99 ? '99+' : tab.badge}</Text>
                  </View>
                )}
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  { fontSize: labelSize },
                  isDark && styles.tabLabelDark,
                  isActive && styles.tabLabelActive,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.76}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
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
    borderTopColor: '#E2E8F0',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  tabBarDark: {
    backgroundColor: '#0F172A',
    borderTopColor: '#1E293B',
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

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';

export const TabBar = () => {
  const { activeTab, setActiveTab, t, isRTL, theme } = useApp();
  const isDark = theme === 'dark';

  const tabs = [
    { key: 'home', label: t.home, icon: 'home-outline', iconActive: 'home' },
    { key: 'library', label: t.library, icon: 'library-outline', iconActive: 'library' },
    { key: 'downloads', label: t.downloads, icon: 'arrow-down-circle-outline', iconActive: 'arrow-down-circle' },
    { key: 'newsFatwa', label: t.newsFatwa, icon: 'newspaper-outline', iconActive: 'newspaper' },
    { key: 'more', label: t.more, icon: 'ellipsis-horizontal-circle-outline', iconActive: 'ellipsis-horizontal-circle' },
  ];

  return (
    <View style={[styles.tabBar, isDark && styles.tabBarDark, isRTL && styles.rtlRow]}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tabItem}
            onPress={() => setActiveTab(tab.key)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isActive ? tab.iconActive : tab.icon}
              size={22}
              color={isActive ? '#0D9488' : isDark ? '#64748B' : '#94A3B8'}
            />
            <Text
              style={[
                styles.tabLabel,
                isDark && styles.tabLabelDark,
                isActive && styles.tabLabelActive,
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    height: Platform.OS === 'ios' ? 76 : 64,
    paddingBottom: Platform.OS === 'ios' ? 16 : 8,
    paddingTop: 8,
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
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
  },
  tabLabelDark: {
    color: '#94A3B8',
  },
  tabLabelActive: {
    color: '#0D9488',
    fontWeight: '700',
  },
});

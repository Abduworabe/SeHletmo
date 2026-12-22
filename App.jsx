import React, { useState } from 'react';
import { StyleSheet, View, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/context/AppContext';
import { AudioPlayerProvider } from './src/context/AudioPlayerContext';
import { Header } from './src/components/Header';
import { TabBar } from './src/components/TabBar';
import { MiniPlayer } from './src/components/MiniPlayer';
import { FullPlayerModal } from './src/components/FullPlayerModal';
import { OnboardingModal } from './src/components/OnboardingModal';
import { PushNotificationToast } from './src/components/PushNotificationToast';
import { AchievementToast } from './src/components/AchievementToast';
import { AuthModal } from './src/components/AuthModal';
import { ProfileModal } from './src/components/ProfileModal';
import ForceUpdateModal from './src/components/ForceUpdateModal';
import { AdminDashboardModal } from './src/components/AdminDashboardModal';
import { SalafiWelcomeSplash } from './src/components/SalafiWelcomeSplash';
import { TelegramJoinGateModal } from './src/components/TelegramJoinGateModal';
import { InAppPdfViewerModal } from './src/components/InAppPdfViewerModal';
import { HomeScreen } from './src/screens/HomeScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { DownloadsScreen } from './src/screens/DownloadsScreen';
import { NewsFatwaScreen } from './src/screens/NewsFatwaScreen';
import { MoreScreen } from './src/screens/MoreScreen';

const MainApp = () => {
  const { activeTab, theme } = useApp();
  const isDark = theme === 'dark';
  const [isProfileVisible, setIsProfileVisible] = useState(false);

  const renderScreen = () => {
    switch (activeTab) {
      case 'home':
        return <HomeScreen onOpenProfile={() => setIsProfileVisible(true)} />;
      case 'library':
        return <LibraryScreen />;
      case 'downloads':
        return <DownloadsScreen />;
      case 'newsFatwa':
        return <NewsFatwaScreen />;
      case 'more':
        return <MoreScreen onOpenProfile={() => setIsProfileVisible(true)} />;
      default:
        return <HomeScreen onOpenProfile={() => setIsProfileVisible(true)} />;
    }
  };

  return (
    <SafeAreaView style={[styles.root, isDark && styles.rootDark]} edges={['top', 'left', 'right']}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={isDark ? '#08111B' : '#FFFFFF'}
        translucent={false}
      />
      <PushNotificationToast />
      <AchievementToast />
      <Header onOpenProfile={() => setIsProfileVisible(true)} />
      <View style={styles.screenContainer}>{renderScreen()}</View>
      <MiniPlayer />
      <TabBar />
      <FullPlayerModal />
      <OnboardingModal />
      <ProfileModal visible={isProfileVisible} onClose={() => setIsProfileVisible(false)} />
      <AuthModal />
      <ForceUpdateModal />
      <AdminDashboardModal />
      <SalafiWelcomeSplash />
      <TelegramJoinGateModal />
      <InAppPdfViewerModal />
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <AudioPlayerProvider>
          <MainApp />
        </AudioPlayerProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  rootDark: {
    backgroundColor: '#08111B',
  },
  screenContainer: {
    flex: 1,
  },
});

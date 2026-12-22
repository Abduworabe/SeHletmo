import React, { createContext, useContext, useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Alert, AppState, BackHandler, Linking } from 'react-native';
import { TRANSLATIONS } from '../data/translations';
import { INITIAL_ACHIEVEMENTS, STUDENT_RANKS, getStudentRank } from '../data/achievementsData';
import { checkTelegramChannelUpdates } from '../services/telegramSyncService';
import {
  setCustomProxyOrigin as applyCustomProxyOrigin,
  probeReachableProxyOrigin,
  refreshRemoteMediaConfig,
  getVerifyConfig,
} from '../config/streamConfig';
import {
  getInstalledAppVersion,
  checkGitHubAppUpdate,
  checkAndApplyExpoOtaUpdate,
  downloadAndInstallApkUpdate,
  GITHUB_RELEASES_PAGE,
} from '../services/appUpdateService';
import {
  fetchRealAppDownloads,
  sendDeviceHeartbeat,
  fetchCloudActiveUsers,
} from '../services/analyticsService';
import {
  downloadLessonAudioToDisk,
  exportAudioToDevice,
  deleteOfflineAudioFile,
  clearAllOfflineAudioFiles,
  scanOfflineAudioDirectory,
  downloadPdfToOfflineStorage,
  deleteOfflinePdfFile,
  clearAllOfflinePdfFiles,
  scanOfflinePdfDirectory,
  buildPdfFilename,
  loadPersistedAppState,
  savePersistedAppState,
  checkNetworkConnectivity,
  checkProxyConnectivity,
} from '../utils/offlineStorage';
import {
  INITIAL_CATEGORIES,
  INITIAL_SERIES,
  INITIAL_LESSONS,
  INITIAL_PDFS,
  INITIAL_FATWAS,
  INITIAL_SCHEDULE,
} from '../data/initialCatalog';
import {
  toLocalDateKey,
  computeCurrentStreak,
  normalizeListeningStats,
  createEmptyProgress,
  registerOfflineAccount,
  authenticateOfflineAccount,
  resetOfflineAccountPassword,
  updateOfflineAccountData,
  saveGuestProgressSnapshot,
  loadGuestProgressSnapshot,
  loadAccountsRegistry,
  saveAccountsRegistry,
  sanitizePublicUser,
  changeOfflineAccountPassword,
  adminSetAccountPassword,
} from '../utils/offlineAuth';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  // Hydrate persisted state and real offline files once on startup
  const initialHydration = useMemo(() => {
    const saved = loadPersistedAppState() || {};
    applyCustomProxyOrigin(saved.customProxyOrigin || '');
    const audioScan = scanOfflineAudioDirectory();
    const pdfScan = scanOfflinePdfDirectory();
    return { saved, audioScan, pdfScan };
  }, []);

  const saved = initialHydration.saved;
  const isLegacySeed =
    !saved.progressSchemaV2 &&
    (!saved.completedLessonIds || saved.completedLessonIds.length === 0) &&
    saved.userXP === 320 &&
    saved.listeningStats?.totalMinutes === 185;

  const [language, setLanguage] = useState(saved.language || 'am'); // 'am' | 'ar' | 'en'
  const [theme, setTheme] = useState(saved.theme || 'light'); // 'light' | 'dark'
  const [fontSize, setFontSize] = useState(saved.fontSize || 'normal'); // 'normal' | 'large'
  const [customProxyOrigin, setCustomProxyOriginState] = useState(saved.customProxyOrigin || '');
  const [activeTab, setActiveTab] = useState('home');
  const [selectedCategoryNav, setSelectedCategoryNav] = useState(null);
  const [libraryTab, setLibraryTab] = useState('categories'); // 'categories' | 'series'
  const [selectedLibraryCategoryId, setSelectedLibraryCategoryId] = useState(null);
  const [selectedLibrarySeriesId, setSelectedLibrarySeriesId] = useState(null);
  const [isWifiOnly, setIsWifiOnly] = useState(
    typeof saved.isWifiOnly === 'boolean' ? saved.isWifiOnly : true
  );
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(
    typeof saved.hasCompletedOnboarding === 'boolean' ? saved.hasCompletedOnboarding : true
  );
  const [hasSeenWelcomeSplash, setHasSeenWelcomeSplash] = useState(
    Boolean(saved.hasSeenWelcomeSplash && saved.welcomeSplashVersion === '1.0.12')
  );
  const [hasJoinedTelegramChannel, setHasJoinedTelegramChannel] = useState(
    Boolean(saved.hasJoinedTelegramChannel && saved.telegramJoinGateVersion === 'UmmahTechEthiopia_v1')
  );
  const [noTelegramBypass, setNoTelegramBypass] = useState(
    Boolean(saved.noTelegramBypass)
  );
  const [telegramAuthChecked, setTelegramAuthChecked] = useState(() =>
    Boolean(
      saved.noTelegramBypass ||
        (saved.hasJoinedTelegramChannel && saved.telegramJoinGateVersion === 'UmmahTechEthiopia_v1')
    )
  );
  const [telegramVerifyCode] = useState(() => {
    if (saved.telegramVerifyCode && /^[a-zA-Z0-9_-]{6,32}$/.test(saved.telegramVerifyCode)) {
      return saved.telegramVerifyCode;
    }
    const rand = Math.random().toString(36).slice(2, 10);
    const ts = Date.now().toString(36).slice(-4);
    return `chk_${ts}${rand}`;
  });
  const [telegramVerifiedUserId, setTelegramVerifiedUserId] = useState(
    saved.telegramVerifiedUserId || null
  );
  const [telegramWasRevoked, setTelegramWasRevoked] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  // User Profile & Authentication (Offline Local Accounts + Guest Profile)
  const [user, setUser] = useState(
    saved.user || {
      id: 'usr_guest',
      name: 'ተማሪ (Guest Student)',
      email: '',
      phone: '',
      avatar: 'scholar',
      isLoggedIn: false,
      joinedDate: toLocalDateKey(),
      dailyGoalMinutes: 30,
    }
  );
  const [isAuthModalVisible, setIsAuthModalVisible] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'signup' | 'reset'

  // Progress, XP & Achievements Tracking (strictly real earned metrics)
  const [completedLessonIds, setCompletedLessonIds] = useState(
    () => new Set(isLegacySeed ? [] : saved.completedLessonIds || [])
  );
  const [unlockedAchievementIds, setUnlockedAchievementIds] = useState(() => {
    const initialSet = new Set(isLegacySeed ? [] : saved.unlockedAchievementIds || []);
    if (initialHydration.audioScan.downloadedIds.length >= 3) {
      initialSet.add('ach_download_3');
    }
    return initialSet;
  });
  const [userXP, setUserXP] = useState(
    isLegacySeed ? 0 : typeof saved.userXP === 'number' ? saved.userXP : 0
  );
  const [listeningStats, setListeningStats] = useState(() =>
    normalizeListeningStats(isLegacySeed ? null : saved.listeningStats, toLocalDateKey())
  );
  const [recentAchievementToast, setRecentAchievementToast] = useState(null);

  // Catalog data (include any previously synced offline-persisted lessons)
  const [syncedLessons, setSyncedLessons] = useState(saved.syncedLessons || []);
  const [adminCategories, setAdminCategories] = useState(saved.adminCategories || []);
  const [adminCategoryOverrides, setAdminCategoryOverrides] = useState(saved.adminCategoryOverrides || {});
  const [removedCategoryIds, setRemovedCategoryIds] = useState(saved.removedCategoryIds || []);
  const [adminSeries, setAdminSeries] = useState(saved.adminSeries || []);
  const [adminSeriesOverrides, setAdminSeriesOverrides] = useState(saved.adminSeriesOverrides || {});
  const [removedSeriesIds, setRemovedSeriesIds] = useState(saved.removedSeriesIds || []);
  const [adminLessonOverrides, setAdminLessonOverrides] = useState(saved.adminLessonOverrides || {});
  const [removedLessonIds, setRemovedLessonIds] = useState(saved.removedLessonIds || []);
  const [adminPdfs, setAdminPdfs] = useState(saved.adminPdfs || []);
  const [removedPdfIds, setRemovedPdfIds] = useState(saved.removedPdfIds || []);
  const [adminGithubToken, setAdminGithubToken] = useState(saved.adminGithubToken || '');
  const [adminAuthorizedList, setAdminAuthorizedList] = useState(() =>
    Array.isArray(saved.adminAuthorizedList) && saved.adminAuthorizedList.length > 0
      ? saved.adminAuthorizedList
      : ['abdilkerimjuhar@gmail.com', '0982580952']
  );
  const [isSuperAdminMode, setIsSuperAdminMode] = useState(Boolean(saved.isSuperAdminMode));
  const [adminPasscode, setAdminPasscode] = useState(String(saved.adminPasscode || '2026'));
  const [deviceInstallId] = useState(
    () => saved.deviceInstallId || `dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );
  const [isAdminDashboardVisible, setIsAdminDashboardVisible] = useState(false);
  const [isUserDashboardVisible, setIsUserDashboardVisible] = useState(false);
  const [activeInAppPdf, setActiveInAppPdf] = useState(null);

  const [customGoals, setCustomGoals] = useState(() =>
    Array.isArray(saved.customGoals) && saved.customGoals.length > 0
      ? saved.customGoals
      : [
        {
          id: 'goal_daily_listen',
          title_am: 'በቀን 30 ደቂቃ ደርስ ማዳመጥ',
          title_ar: 'الاستماع للدرس ٣٠ دقيقة يومياً',
          title_en: 'Listen to 30 mins of lessons',
          target: 30,
          progress: 0,
          unit: 'min',
          completed: false,
          category: 'audio',
        },
        {
          id: 'goal_quran_ayahs',
          title_am: '10 የቁርኣን አያዎችን መቅራት',
          title_ar: 'قراءة ١٠ آيات من القرآن',
          title_en: 'Read 10 Quran Ayahs',
          target: 10,
          progress: 0,
          unit: 'ayah',
          completed: false,
          category: 'quran',
        },
        {
          id: 'goal_complete_lesson',
          title_am: '1 ተከታታይ ደርስ ማጠናቀቅ',
          title_ar: 'إتمام درس علمي واحد',
          title_en: 'Complete 1 lesson today',
          target: 1,
          progress: 0,
          unit: 'lesson',
          completed: false,
          category: 'lesson',
        },
      ]
  );

  const [studyReminders, setStudyReminders] = useState(() => ({
    dailyStudy: { enabled: true, time: '20:00' },
    quranMorning: { enabled: true, time: '06:00' },
    fridayKahf: { enabled: true, time: '09:00' },
    ...(saved.studyReminders || {}),
  }));

  const [categories, setCategories] = useState(() => {
    const extra = saved.syncedLessons || [];
    const admCats = saved.adminCategories || [];
    const catOv = saved.adminCategoryOverrides || {};
    const rmSet = new Set(saved.removedCategoryIds || []);
    const base = [...INITIAL_CATEGORIES, ...admCats]
      .filter((c) => !rmSet.has(c.id))
      .map((c) => (catOv[c.id] ? { ...c, ...catOv[c.id] } : c));
    if (!extra.length) return base;
    return base.map((cat) => ({
      ...cat,
      itemCount: (cat.itemCount || 0) + extra.filter((l) => l.categoryId === cat.id).length,
    }));
  });
  const [series, setSeries] = useState(() => {
    const rmSet = new Set(saved.removedSeriesIds || []);
    const serOv = saved.adminSeriesOverrides || {};
    return [...(saved.adminSeries || []), ...INITIAL_SERIES]
      .filter((s) => !rmSet.has(s.id))
      .map((s) => (serOv[s.id] ? { ...s, ...serOv[s.id] } : s));
  });
  const [lessons, setLessons] = useState(() => {
    const extra = saved.syncedLessons || [];
    const lesOv = saved.adminLessonOverrides || {};
    const rmSet = new Set(saved.removedLessonIds || []);
    const baseIds = new Set(INITIAL_LESSONS.map((l) => l.id));
    const uniqueExtra = extra.filter((l) => !baseIds.has(l.id));
    return [...uniqueExtra, ...INITIAL_LESSONS]
      .filter((l) => !rmSet.has(l.id))
      .map((l) => (lesOv[l.id] ? { ...l, ...lesOv[l.id] } : l));
  });
  const [pdfs, setPdfs] = useState(() => {
    const rmSet = new Set(saved.removedPdfIds || []);
    return [...(saved.adminPdfs || []), ...INITIAL_PDFS].filter((p) => !rmSet.has(p.id));
  });
  const [fatwas] = useState(INITIAL_FATWAS);
  const [schedule] = useState(INITIAL_SCHEDULE);

  // Real persistent offline downloads backed by Paths.document/offline_audio & offline_pdfs
  const [downloadedIds, setDownloadedIds] = useState(
    () => new Set(initialHydration.audioScan.downloadedIds)
  );
  const [downloadedFileMap, setDownloadedFileMap] = useState(
    () => initialHydration.audioScan.downloadedMap
  );
  const [downloadedSizeMap, setDownloadedSizeMap] = useState(
    () => initialHydration.audioScan.sizeMap
  );
  const [downloadProgress, setDownloadProgress] = useState({}); // { [lessonId]: 0..100 }
  const activeDownloadsRef = useRef(new Set());
  const [activeSeriesDownloadId, setActiveSeriesDownloadId] = useState(null);

  const [savedPdfNames, setSavedPdfNames] = useState(
    () => new Set(initialHydration.pdfScan.savedNames)
  );
  const [offlinePdfBytes, setOfflinePdfBytes] = useState(
    () => initialHydration.pdfScan.totalBytes
  );
  const [downloadingPdfUrls, setDownloadingPdfUrls] = useState({});

  const completedLessonIdsRef = useRef(completedLessonIds);
  const listeningStatsRef = useRef(listeningStats);
  const lessonsRef = useRef(lessons);
  const userRef = useRef(user);
  const userXPRef = useRef(userXP);
  const unlockedAchievementIdsRef = useRef(unlockedAchievementIds);

  useEffect(() => { completedLessonIdsRef.current = completedLessonIds; }, [completedLessonIds]);
  useEffect(() => { listeningStatsRef.current = listeningStats; }, [listeningStats]);
  useEffect(() => { lessonsRef.current = lessons; }, [lessons]);
  useEffect(() => { userRef.current = user; }, [user]);
  useEffect(() => { userXPRef.current = userXP; }, [userXP]);
  useEffect(() => { unlockedAchievementIdsRef.current = unlockedAchievementIds; }, [unlockedAchievementIds]);

  // Favorites & History (FR-APP-42, FR-APP-43)
  const [favoriteIds, setFavoriteIds] = useState(
    () => new Set(isLegacySeed ? [] : saved.favoriteIds || [])
  );
  const [recentlyPlayedIds, setRecentlyPlayedIds] = useState(
    isLegacySeed ? [] : saved.recentlyPlayedIds || []
  );
  const [playbackPositions, setPlaybackPositions] = useState(
    isLegacySeed ? {} : saved.playbackPositions || {}
  );
  const [lastPlayedLessonId, setLastPlayedLessonId] = useState(
    isLegacySeed ? null : saved.lastPlayedLessonId || null
  );

  // Notification Preferences (FR-NOT-01 to 04)
  const [notificationTopics, setNotificationTopics] = useState(
    saved.notificationTopics || {
      lessons: true,
      fatwa: true,
      khutbah: true,
    }
  );
  const [currentPushNotification, setCurrentPushNotification] = useState(null);

  const t = useMemo(() => TRANSLATIONS[language] || TRANSLATIONS.en, [language]);
  const isRTL = language === 'ar';

  const refreshOfflineStorage = useCallback(() => {
    const audioScan = scanOfflineAudioDirectory();
    const pdfScan = scanOfflinePdfDirectory();
    setDownloadedIds(new Set(audioScan.downloadedIds));
    setDownloadedFileMap(audioScan.downloadedMap);
    setDownloadedSizeMap(audioScan.sizeMap);
    setSavedPdfNames(new Set(pdfScan.savedNames));
    setOfflinePdfBytes(pdfScan.totalBytes);
  }, []);

  const refreshNetworkStatus = useCallback(async () => {
    const online = await checkNetworkConnectivity();
    setIsOffline(!online);
    return online;
  }, []);

  // Persist user progress, preferences, playback state & synced lessons automatically offline
  useEffect(() => {
    const timer = setTimeout(() => {
      const progressSnapshot = {
        completedLessonIds: Array.from(completedLessonIds),
        unlockedAchievementIds: Array.from(unlockedAchievementIds),
        userXP,
        listeningStats,
        favoriteIds: Array.from(favoriteIds),
        recentlyPlayedIds,
        playbackPositions,
        lastPlayedLessonId,
        dailyGoalMinutes: user?.dailyGoalMinutes || 30,
      };
      savePersistedAppState({
        progressSchemaV2: 2,
        language,
        theme,
        fontSize,
        customProxyOrigin,
        isWifiOnly,
        hasCompletedOnboarding,
        hasSeenWelcomeSplash,
        welcomeSplashVersion: hasSeenWelcomeSplash ? '1.0.12' : saved.welcomeSplashVersion || '',
        hasJoinedTelegramChannel,
        noTelegramBypass,
        telegramJoinGateVersion: hasJoinedTelegramChannel ? 'UmmahTechEthiopia_v1' : '',
        telegramVerifyCode,
        telegramVerifiedUserId,
        user,
        ...progressSnapshot,
        notificationTopics,
        syncedLessons,
        adminCategories,
        adminCategoryOverrides,
        removedCategoryIds,
        adminSeries,
        adminSeriesOverrides,
        removedSeriesIds,
        adminLessonOverrides,
        removedLessonIds,
        adminPdfs,
        removedPdfIds,
        adminGithubToken,
        adminAuthorizedList,
        isSuperAdminMode,
        adminPasscode,
        deviceInstallId,
        customGoals,
        studyReminders,
      });
      if (user?.isLoggedIn && user?.id && user.id !== 'usr_guest') {
        updateOfflineAccountData(user.id, { userUpdates: user, progress: progressSnapshot });
      } else {
        saveGuestProgressSnapshot(progressSnapshot);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [
    language,
    theme,
    fontSize,
    customProxyOrigin,
    isWifiOnly,
    hasCompletedOnboarding,
    hasSeenWelcomeSplash,
    hasJoinedTelegramChannel,
    noTelegramBypass,
    telegramVerifyCode,
    telegramVerifiedUserId,
    user,
    completedLessonIds,
    unlockedAchievementIds,
    userXP,
    listeningStats,
    favoriteIds,
    recentlyPlayedIds,
    playbackPositions,
    lastPlayedLessonId,
    notificationTopics,
    syncedLessons,
    adminCategories,
    adminCategoryOverrides,
    removedCategoryIds,
    adminSeries,
    adminSeriesOverrides,
    removedSeriesIds,
    adminLessonOverrides,
    removedLessonIds,
    adminPdfs,
    removedPdfIds,
    adminGithubToken,
    adminAuthorizedList,
    isSuperAdminMode,
    adminPasscode,
    deviceInstallId,
    customGoals,
    studyReminders,
  ]);

  const navHistoryRef = useRef([]);
  const [navHistoryCount, setNavHistoryCount] = useState(0);

  const pushNavHistory = useCallback(() => {
    const snap = {
      activeTab,
      libraryTab,
      selectedLibraryCategoryId,
      selectedLibrarySeriesId,
    };
    const prev = navHistoryRef.current[navHistoryRef.current.length - 1];
    if (
      prev &&
      prev.activeTab === snap.activeTab &&
      prev.libraryTab === snap.libraryTab &&
      prev.selectedLibraryCategoryId === snap.selectedLibraryCategoryId &&
      prev.selectedLibrarySeriesId === snap.selectedLibrarySeriesId
    ) {
      return;
    }
    navHistoryRef.current = [...navHistoryRef.current.slice(-24), snap];
    setNavHistoryCount(navHistoryRef.current.length);
  }, [activeTab, libraryTab, selectedLibraryCategoryId, selectedLibrarySeriesId]);

  const handleSetActiveTab = useCallback(
    (nextTab) => {
      if (nextTab === activeTab) return;
      pushNavHistory();
      setActiveTab(nextTab);
    },
    [activeTab, pushNavHistory]
  );

  const navigateToCategory = useCallback(
    (catId) => {
      pushNavHistory();
      setSelectedCategoryNav(catId);
      setSelectedLibraryCategoryId(catId);
      setSelectedLibrarySeriesId(null);
      setLibraryTab('categories');
      setActiveTab('library');
    },
    [pushNavHistory]
  );

  const navigateToSeries = useCallback(
    (seriesId) => {
      pushNavHistory();
      setSelectedLibrarySeriesId(seriesId);
      setLibraryTab('series');
      setActiveTab('library');
    },
    [pushNavHistory]
  );

  const canGoBack =
    navHistoryCount > 0 ||
    activeTab !== 'home' ||
    selectedLibraryCategoryId !== null ||
    selectedLibrarySeriesId !== null;

  const goBack = useCallback(() => {
    if (activeTab === 'library' && selectedLibrarySeriesId) {
      const prev = navHistoryRef.current[navHistoryRef.current.length - 1];
      if (prev && prev.activeTab !== 'library') {
        navHistoryRef.current = navHistoryRef.current.slice(0, -1);
        setNavHistoryCount(navHistoryRef.current.length);
        setActiveTab(prev.activeTab);
        setLibraryTab(prev.libraryTab);
        setSelectedLibraryCategoryId(prev.selectedLibraryCategoryId);
        setSelectedLibrarySeriesId(prev.selectedLibrarySeriesId);
        return true;
      }
      setSelectedLibrarySeriesId(null);
      return true;
    }
    if (activeTab === 'library' && selectedLibraryCategoryId) {
      const prev = navHistoryRef.current[navHistoryRef.current.length - 1];
      if (prev && prev.activeTab !== 'library') {
        navHistoryRef.current = navHistoryRef.current.slice(0, -1);
        setNavHistoryCount(navHistoryRef.current.length);
        setActiveTab(prev.activeTab);
        setLibraryTab(prev.libraryTab);
        setSelectedLibraryCategoryId(prev.selectedLibraryCategoryId);
        setSelectedLibrarySeriesId(prev.selectedLibrarySeriesId);
        return true;
      }
      setSelectedLibraryCategoryId(null);
      return true;
    }
    if (navHistoryRef.current.length > 0) {
      const prev = navHistoryRef.current[navHistoryRef.current.length - 1];
      navHistoryRef.current = navHistoryRef.current.slice(0, -1);
      setNavHistoryCount(navHistoryRef.current.length);
      setActiveTab(prev.activeTab);
      setLibraryTab(prev.libraryTab);
      setSelectedLibraryCategoryId(prev.selectedLibraryCategoryId);
      setSelectedLibrarySeriesId(prev.selectedLibrarySeriesId);
      return true;
    }
    if (activeTab !== 'home') {
      setActiveTab('home');
      return true;
    }
    return false;
  }, [activeTab, selectedLibraryCategoryId, selectedLibrarySeriesId]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => goBack());
    return () => sub.remove();
  }, [goBack]);

  const completeOnboarding = () => {
    setHasCompletedOnboarding(true);
  };

  const resetOnboarding = () => {
    setHasCompletedOnboarding(false);
  };

  const markWelcomeSplashSeen = useCallback(() => {
    setHasSeenWelcomeSplash(true);
  }, []);

  const reopenWelcomeSplash = useCallback(() => {
    setHasSeenWelcomeSplash(false);
  }, []);

  const markTelegramChannelJoined = useCallback((verifiedUserId = null) => {
    if (verifiedUserId) {
      setTelegramVerifiedUserId(String(verifiedUserId));
    }
    setNoTelegramBypass(false);
    setTelegramWasRevoked(false);
    setTelegramAuthChecked(true);
    setHasJoinedTelegramChannel(true);
  }, []);

  const continueWithoutTelegram = useCallback(() => {
    setNoTelegramBypass(true);
    setTelegramWasRevoked(false);
    setTelegramAuthChecked(true);
  }, []);

  // Fast background membership check against @UmmahTechEthiopia via Cloudflare Worker.
  // Runs FIRST before showing the gate modal so already-joined users are never blocked,
  // and continues checking periodically in the background.
  // Users who explicitly indicated they have no Telegram account are never blocked.
  useEffect(() => {
    if (noTelegramBypass) return;
    let cancelled = false;
    let isCheckingNow = false;

    const runBgCheck = async () => {
      if (cancelled || isCheckingNow) return;
      isCheckingNow = true;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      try {
        let cfg = getVerifyConfig();
        if (!cfg?.verifyWorkerUrl) {
          const fresh = await refreshRemoteMediaConfig(3000);
          if (fresh?.verifyWorkerUrl) cfg = fresh;
        }
        if (cancelled) return;
        if (!cfg?.verifyWorkerUrl) {
          setTelegramAuthChecked(true);
          return;
        }

        const userParam = telegramVerifiedUserId
          ? `&user_id=${encodeURIComponent(telegramVerifiedUserId)}`
          : '';
        const url = `${cfg.verifyWorkerUrl}/verify-status?code=${encodeURIComponent(
          telegramVerifyCode
        )}${userParam}&t=${Date.now()}`;
        const res = await fetch(url, { method: 'GET', signal: controller.signal });
        if (!res.ok) {
          if (!hasJoinedTelegramChannel) setTelegramAuthChecked(true);
          return;
        }
        const data = await res.json().catch(() => null);
        if (cancelled || !data || data.ok !== true) {
          if (!hasJoinedTelegramChannel) setTelegramAuthChecked(true);
          return;
        }

        if (data.verified === true) {
          if (data.userId && String(data.userId) !== String(telegramVerifiedUserId || '')) {
            setTelegramVerifiedUserId(String(data.userId));
          }
          setTelegramWasRevoked(false);
          setHasJoinedTelegramChannel(true);
          setTelegramAuthChecked(true);
          return;
        }

        // Explicitly confirmed not a member (or KV code never verified)
        const confirmedLeft = data.recheckSource === 'live_telegram';
        const unverifiedLegacy = data.recheckSource === 'kv_missing' && !telegramVerifiedUserId;
        if (!hasJoinedTelegramChannel) {
          setTelegramAuthChecked(true);
        } else if (confirmedLeft || unverifiedLegacy) {
          setTelegramWasRevoked(confirmedLeft);
          setHasJoinedTelegramChannel(false);
          setTelegramAuthChecked(true);
        }
      } catch {
        // On network timeout/offline: don't revoke already-verified users;
        // if not yet verified, allow the gate to render after the fast timeout.
        if (!hasJoinedTelegramChannel) setTelegramAuthChecked(true);
      } finally {
        clearTimeout(timeoutId);
        isCheckingNow = false;
      }
    };

    // Immediate startup check (0ms delay for fast unlock!)
    runBgCheck();
    const interval = setInterval(runBgCheck, hasJoinedTelegramChannel ? 90000 : 2500);
    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') runBgCheck();
    });

    return () => {
      cancelled = true;
      clearInterval(interval);
      appSub.remove();
    };
  }, [hasJoinedTelegramChannel, noTelegramBypass, telegramVerifyCode, telegramVerifiedUserId]);

  const toggleFavorite = (id) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Real Offline Download Workflow using expo-file-system Paths.document
  const deleteDownload = useCallback(
    (lessonId) => {
      const targetItem =
        lessons.find((l) => l.id === lessonId) || fatwas.find((f) => f.id === lessonId);
      if (targetItem) {
        deleteOfflineAudioFile(targetItem);
      } else {
        deleteOfflineAudioFile({ id: lessonId });
      }
      setDownloadedIds((prev) => {
        const next = new Set(prev);
        next.delete(lessonId);
        return next;
      });
      setDownloadedFileMap((prev) => {
        const next = { ...prev };
        delete next[lessonId];
        return next;
      });
      setDownloadedSizeMap((prev) => {
        const next = { ...prev };
        delete next[lessonId];
        return next;
      });
      setDownloadProgress((prev) => {
        const next = { ...prev };
        delete next[lessonId];
        return next;
      });
    },
    [lessons, fatwas]
  );

  const showDownloadFallbackAlert = useCallback(
    (item, status, err, isPdf = false) => {
      const tgLink =
        item?.telegram_url ||
        (item?.telegram_msg_id ? `https://t.me/abdulham/${item.telegram_msg_id}` : 'https://t.me/abdulham');
      const title = !status?.proxyReachable
        ? language === 'am'
          ? isPdf ? 'ቀጥታ PDF ማውረድ አልተቻለም' : 'ቀጥታ ሰርቨሩ አልተገኘም'
          : isPdf ? 'PDF Server Offline' : 'Audio Server Offline'
        : isPdf ? 'PDF Download Failed' : 'Download Failed';
      const body = !status?.proxyReachable
        ? language === 'am'
          ? `የ${isPdf ? 'PDF ' : ''}ሰርቨሩ አሁን ዝግ ስለሆነ በቀጥታ ማውረድ አልተቻለም።\n\nይህንን ከቴሌግራም ቻናል (@abdulham) በቀጥታ መክፈት ይችላሉ።`
          : `The ${isPdf ? 'PDF' : 'audio'} download server is currently offline or unreachable.\n\nYou can still open and download this directly from @abdulham on Telegram.`
        : err?.message || `Could not download this ${isPdf ? 'PDF' : 'audio'} right now. You can also open it on @abdulham Telegram.`;

      Alert.alert(title, body, [
        { text: language === 'am' ? 'ዝጋ' : 'Close', style: 'cancel' },
        {
          text: language === 'am' ? 'Telegram ላይ ክፈት' : 'Open in Telegram',
          onPress: () => Linking.openURL(tgLink).catch(() => { }),
        },
      ]);
    },
    [language]
  );

  const startDownload = useCallback(
    async (lessonId, { silent = false } = {}) => {
      if (downloadedIds.has(lessonId)) {
        if (!silent) deleteDownload(lessonId);
        return true;
      }
      if (activeDownloadsRef.current.has(lessonId)) return false;

      const targetItem =
        lessons.find((l) => l.id === lessonId) || fatwas.find((f) => f.id === lessonId);
      if (!targetItem) return false;

      activeDownloadsRef.current.add(lessonId);
      setDownloadProgress((prev) => ({ ...prev, [lessonId]: 5 }));

      try {
        const { uri, sizeBytes } = await downloadLessonAudioToDisk(targetItem, (pct) => {
          setDownloadProgress((prev) => ({ ...prev, [lessonId]: pct }));
        });
        setDownloadedIds((prev) => {
          const next = new Set(prev).add(lessonId);
          if (next.size >= 3 && !unlockedAchievementIdsRef.current.has('ach_download_3')) {
            const ach = INITIAL_ACHIEVEMENTS.find((a) => a.id === 'ach_download_3');
            unlockedAchievementIdsRef.current = new Set(unlockedAchievementIdsRef.current).add('ach_download_3');
            setUnlockedAchievementIds(unlockedAchievementIdsRef.current);
            if (ach) {
              setRecentAchievementToast(ach);
              setTimeout(() => setRecentAchievementToast(null), 4000);
            }
          }
          return next;
        });
        setDownloadedFileMap((prev) => ({ ...prev, [lessonId]: uri }));
        setDownloadedSizeMap((prev) => ({ ...prev, [lessonId]: sizeBytes }));
        setDownloadProgress((prev) => {
          const next = { ...prev };
          delete next[lessonId];
          return next;
        });
        setUserXP((prev) => prev + 15);
        setIsOffline(false);
        return true;
      } catch (err) {
        console.warn('Offline audio download error:', err);
        setDownloadProgress((prev) => {
          const next = { ...prev };
          delete next[lessonId];
          return next;
        });
        const status = await checkProxyConnectivity();
        setIsOffline(!status.proxyReachable && !status.internetReachable);
        if (!silent) {
          showDownloadFallbackAlert(targetItem, status, err, false);
        }
        return false;
      } finally {
        activeDownloadsRef.current.delete(lessonId);
      }
    },
    [downloadedIds, lessons, fatwas, deleteDownload, showDownloadFallbackAlert]
  );

  // Sequential queue for downloading an entire series cleanly
  const downloadWholeSeries = useCallback(
    async (seriesId) => {
      if (activeSeriesDownloadId) return;
      const seriesLessons = (lessons || [])
        .filter((l) => l.seriesId === seriesId && !downloadedIds.has(l.id))
        .sort((a, b) => (a.part || 0) - (b.part || 0));

      if (!seriesLessons.length) {
        Alert.alert(
          language === 'ar' ? 'جاهز للأوفلاين' : language === 'am' ? 'ሁሉም ወርዷል' : 'Already Offline',
          language === 'ar'
            ? 'جميع دروس هذه السلسلة محمّلة بالفعل على جهازك.'
            : language === 'am'
              ? 'በዚህ ኪታብ ውስጥ ያሉት ሁሉም ደርሶች ቀድመው በስልክዎ ላይ ወርደዋል።'
              : 'All lessons in this series are already downloaded on your device.'
        );
        return;
      }

      setActiveSeriesDownloadId(seriesId);
      let downloadedCount = 0;
      try {
        for (const l of seriesLessons) {
          const ok = await startDownload(l.id, { silent: true });
          if (ok) {
            downloadedCount += 1;
          } else {
            const status = await checkProxyConnectivity();
            if (!status.proxyReachable) {
              setIsOffline(!status.internetReachable);
              Alert.alert(
                language === 'am' ? 'የሰርቨር ግንኙነት ተቋርጧል' : 'Media Server Unreachable',
                `Could not reach ${status.activeOrigin}. Check Wi-Fi/Hotspot or Server URL in More -> Sync & Setup.`
              );
              break;
            }
          }
        }
        if (downloadedCount > 0) {
          setCurrentPushNotification({
            topic: 'lessons',
            title: language === 'am' ? 'የኪታቡ ደርሶች ወርደዋል ✓' : 'Series Downloaded ✓',
            body:
              language === 'am'
                ? `${downloadedCount} ደርሶች ያለ ኢንተርኔት ለማዳመጥ ተቀምጠዋል።`
                : `${downloadedCount} lessons saved for offline listening.`,
          });
        }
      } finally {
        setActiveSeriesDownloadId(null);
      }
    },
    [lessons, downloadedIds, startDownload, activeSeriesDownloadId, language]
  );

  const clearAllDownloads = useCallback(() => {
    clearAllOfflineAudioFiles();
    setDownloadedIds(new Set());
    setDownloadedFileMap({});
    setDownloadedSizeMap({});
    setDownloadProgress({});
  }, []);

  const clearAllOfflinePdfs = useCallback(() => {
    clearAllOfflinePdfFiles();
    setSavedPdfNames(new Set());
    setOfflinePdfBytes(0);
  }, []);

  const isPdfOfflineSaved = useCallback(
    (pdfUrl, fallbackTitle = '') => {
      if (!pdfUrl) return false;
      const fn = buildPdfFilename(pdfUrl, fallbackTitle);
      return savedPdfNames.has(fn);
    },
    [savedPdfNames]
  );

  const savePdfOffline = useCallback(async (pdfItem) => {
    const pdfUrl = pdfItem?.pdf_url || pdfItem?.book_pdf_url;
    const title = pdfItem?.title_am || pdfItem?.book_title || 'Kitab PDF';
    if (!pdfUrl) return false;

    setDownloadingPdfUrls((prev) => ({ ...prev, [pdfUrl]: true }));
    try {
      await downloadPdfToOfflineStorage(pdfUrl, title);
      const pdfScan = scanOfflinePdfDirectory();
      setSavedPdfNames(new Set(pdfScan.savedNames));
      setOfflinePdfBytes(pdfScan.totalBytes);
      setIsOffline(false);
      return true;
    } catch (err) {
      console.warn('PDF offline download failed:', err);
      const status = await checkProxyConnectivity();
      setIsOffline(!status.proxyReachable && !status.internetReachable);
      showDownloadFallbackAlert(pdfItem, status, err, true);
      return false;
    } finally {
      setDownloadingPdfUrls((prev) => {
        const next = { ...prev };
        delete next[pdfUrl];
        return next;
      });
    }
  }, [showDownloadFallbackAlert]);

  const removeOfflinePdf = useCallback((pdfUrl, title = '') => {
    deleteOfflinePdfFile(pdfUrl, title);
    const pdfScan = scanOfflinePdfDirectory();
    setSavedPdfNames(new Set(pdfScan.savedNames));
    setOfflinePdfBytes(pdfScan.totalBytes);
  }, []);

  const recordPlayHistory = (lesson) => {
    setRecentlyPlayedIds((prev) => {
      const filtered = prev.filter((id) => id !== lesson.id);
      return [lesson.id, ...filtered].slice(0, 15);
    });
  };

  const savePlaybackPosition = (lessonId, sec) => {
    setPlaybackPositions((prev) => ({
      ...prev,
      [lessonId]: Math.floor(sec),
    }));
    setLastPlayedLessonId(lessonId);
  };

  const toggleNotificationTopic = (topicKey) => {
    setNotificationTopics((prev) => ({
      ...prev,
      [topicKey]: !prev[topicKey],
    }));
  };

  // In-App Push Simulation Trigger (W7)
  const triggerMockPush = (customPayload) => {
    const payload = customPayload || {
      topic: 'lessons',
      title: 'ትምህርት ተለቋል • New Lesson',
      body: (lessons || [])[0]?.title_am || 'አዲስ ትምህርት ዝግጁ ነው',
      lesson: (lessons || [])[0],
    };
    setCurrentPushNotification(payload);
  };

  const dismissPushNotification = () => {
    setCurrentPushNotification(null);
  };

  // Calculate real total downloaded storage in MB (Audio + Offline PDFs)
  const totalStorageMB = useMemo(() => {
    const audioBytes = Object.values(downloadedSizeMap || {}).reduce(
      (sum, bytes) => sum + (bytes || 0),
      0
    );
    const totalBytes = audioBytes + (offlinePdfBytes || 0);
    if (totalBytes > 0) {
      return (totalBytes / (1024 * 1024)).toFixed(1);
    }
    return lessons
      .filter((l) => downloadedIds.has(l.id))
      .reduce((sum, l) => sum + (l.size_mb || 0), 0)
      .toFixed(1);
  }, [lessons, downloadedIds, downloadedSizeMap, offlinePdfBytes]);

  const continueListeningLesson = useMemo(() => {
    return lessons.find((l) => l.id === lastPlayedLessonId) || lessons[0];
  }, [lessons, lastPlayedLessonId]);

  const recentlyPlayedLessons = useMemo(() => {
    return recentlyPlayedIds
      .map((id) => lessons.find((l) => l.id === id))
      .filter(Boolean);
  }, [recentlyPlayedIds, lessons]);

  const toggleDownload = (lessonId) => {
    if (downloadedIds.has(lessonId)) {
      deleteDownload(lessonId);
    } else {
      startDownload(lessonId);
    }
  };

  const buildProgressSnapshot = useCallback(
    () => ({
      completedLessonIds: Array.from(completedLessonIdsRef.current || []),
      unlockedAchievementIds: Array.from(unlockedAchievementIdsRef.current || []),
      userXP: userXPRef.current || 0,
      listeningStats: normalizeListeningStats(listeningStatsRef.current, toLocalDateKey()),
      favoriteIds: Array.from(favoriteIds || []),
      recentlyPlayedIds,
      playbackPositions,
      lastPlayedLessonId,
      dailyGoalMinutes: userRef.current?.dailyGoalMinutes || 30,
    }),
    [favoriteIds, recentlyPlayedIds, playbackPositions, lastPlayedLessonId]
  );

  const applyProgressSnapshot = useCallback((progress) => {
    const safe = progress || createEmptyProgress();
    const nextComp = new Set(safe.completedLessonIds || []);
    const nextAch = new Set(safe.unlockedAchievementIds || []);
    if ((downloadedIds?.size || 0) >= 3) {
      nextAch.add('ach_download_3');
    }
    const nextXP = typeof safe.userXP === 'number' ? safe.userXP : 0;
    const nextStats = normalizeListeningStats(safe.listeningStats, toLocalDateKey());

    completedLessonIdsRef.current = nextComp;
    unlockedAchievementIdsRef.current = nextAch;
    userXPRef.current = nextXP;
    listeningStatsRef.current = nextStats;

    setCompletedLessonIds(nextComp);
    setUnlockedAchievementIds(nextAch);
    setUserXP(nextXP);
    setListeningStats(nextStats);
    setFavoriteIds(new Set(safe.favoriteIds || []));
    setRecentlyPlayedIds(safe.recentlyPlayedIds || []);
    setPlaybackPositions(safe.playbackPositions || {});
    setLastPlayedLessonId(safe.lastPlayedLessonId || null);
  }, [downloadedIds]);

  const getLocalizedAuthError = (code) => {
    const msgs = {
      INVALID_NAME: {
        ar: 'يرجى إدخال الاسم الكامل (حرفين على الأقل)',
        am: 'እባክዎ ትክክለኛ ሙሉ ስም ያስገቡ (ቢያንስ 2 ፊደላት)',
        en: 'Please enter your full name (at least 2 characters).',
      },
      INVALID_EMAIL: {
        ar: 'يرجى إدخال بريد إلكتروني صحيح',
        am: 'እባክዎ ትክክለኛ የኢሜይል አድራሻ ያስገቡ',
        en: 'Please enter a valid email address.',
      },
      WEAK_PASSWORD: {
        ar: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل',
        am: 'የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት',
        en: 'Password must be at least 6 characters long.',
      },
      EMAIL_EXISTS: {
        ar: 'هذا البريد الإلكتروني مسجل مسبقاً، يرجى تسجيل الدخول',
        am: 'ይህ ኢሜይል ቀድሞ ተመዝግቧል! እባክዎ በመግቢያ (Sign In) ይግቡ',
        en: 'An account with this email already exists. Please Sign In.',
      },
      PHONE_EXISTS: {
        ar: 'رقم الهاتف هذا مسجل في حساب آخر',
        am: 'ይህ ስልክ ቁጥር በሌላ መለያ ተመዝግቧል',
        en: 'This phone number is already linked to another account.',
      },
      MISSING_IDENTIFIER: {
        ar: 'يرجى إدخال البريد الإلكتروني أو رقم الهاتف',
        am: 'እባክዎ ኢሜይል ወይም ስልክ ቁጥርዎን ያስገቡ',
        en: 'Please enter your email or phone number.',
      },
      MISSING_PASSWORD: {
        ar: 'يرجى إدخال كلمة المرور',
        am: 'እባክዎ የይለፍ ቃልዎን ያስገቡ',
        en: 'Please enter your password.',
      },
      ACCOUNT_NOT_FOUND: {
        ar: 'لا يوجد حساب مسجل بهذه البيانات. أنشئ حساباً جديداً أولاً',
        am: 'በዚህ ኢሜይል/ስልክ የተመዘገበ መለያ አልተገኘም። መጀመሪያ ይመዝገቡ (Sign Up)',
        en: 'No offline account found with those details. Please Sign Up first.',
      },
      WRONG_PASSWORD: {
        ar: 'كلمة المرور غير صحيحة',
        am: 'የይለፍ ቃሉ ትክክል አይደለም! እባክዎ ደግመው ይሞክሩ',
        en: 'Incorrect password. Please try again.',
      },
      MISSING_VERIFICATION: {
        ar: 'أدخل رقم الهاتف أو الاسم المسجل للتحقق',
        am: 'ማንነትዎን ለማረጋገጥ ስምዎን ወይም የተመዘገበ ስልክ ቁጥርዎን ያስገቡ',
        en: 'Enter your registered phone number or full name to verify.',
      },
      VERIFICATION_FAILED: {
        ar: 'تعذر التحقق من الاسم أو رقم الهاتف المسجل',
        am: 'ያስገቡት ስም ወይም ስልክ ቁጥር ከተመዘገበው መለያ ጋር አልተገናኘም',
        en: 'Verification details did not match our stored account record.',
      },
    };
    const item = msgs[code] || msgs.ACCOUNT_NOT_FOUND;
    return item[language] || item.en;
  };

  const loginUser = async ({ identifier, password }) => {
    const res = authenticateOfflineAccount({ identifier, password });
    if (!res.ok) {
      return { ok: false, code: res.code, error: getLocalizedAuthError(res.code) };
    }
    const currentSnap = buildProgressSnapshot();
    if (userRef.current?.isLoggedIn && userRef.current.id !== res.user.id) {
      await updateOfflineAccountData(userRef.current.id, {
        userUpdates: userRef.current,
        progress: currentSnap,
      });
    } else if (!userRef.current?.isLoggedIn) {
      await saveGuestProgressSnapshot(currentSnap);
    }

    userRef.current = res.user;
    setUser(res.user);
    applyProgressSnapshot(res.progress);
    setIsAuthModalVisible(false);
    setCurrentPushNotification({
      topic: 'lessons',
      title: language === 'ar' ? `أهلاً بعودتك، ${res.user.name}` : language === 'am' ? `እንኳን በደህና ተመለሱ፣ ${res.user.name}` : `Welcome back, ${res.user.name}`,
      body: language === 'ar' ? 'تم استرجاع تقدمك وإحصائياتك بنجاح' : language === 'am' ? 'የትምህርት ሂደትዎ እና ነጥቦችዎ ተመልሰዋል' : 'Your saved learning progress has been restored.',
    });
    return { ok: true, user: res.user };
  };

  const signupUser = async ({ name, email, phone, password }) => {
    const currentSnap = buildProgressSnapshot();
    const hasGuestEarnedProgress =
      !userRef.current?.isLoggedIn &&
      (currentSnap.completedLessonIds.length > 0 ||
        currentSnap.userXP > 0 ||
        (currentSnap.listeningStats?.totalMinutes || 0) > 0);

    const res = await registerOfflineAccount({
      name,
      email,
      phone,
      password,
      seedProgress: hasGuestEarnedProgress ? currentSnap : null,
    });

    if (!res.ok) {
      return { ok: false, code: res.code, error: getLocalizedAuthError(res.code) };
    }

    if (hasGuestEarnedProgress) {
      await saveGuestProgressSnapshot(createEmptyProgress());
    } else if (userRef.current?.isLoggedIn) {
      await updateOfflineAccountData(userRef.current.id, {
        userUpdates: userRef.current,
        progress: currentSnap,
      });
    }

    userRef.current = res.user;
    setUser(res.user);
    applyProgressSnapshot(res.progress);
    setIsAuthModalVisible(false);
    setCurrentPushNotification({
      topic: 'lessons',
      title: language === 'ar' ? `تم إنشاء الحساب، ${res.user.name}` : language === 'am' ? `መለያዎ ተከፍቷል፣ ${res.user.name}` : `Account created, ${res.user.name}`,
      body: language === 'ar' ? 'حسابك وتقدمك محفوظان للعمل أوفلاين بالكامل' : language === 'am' ? 'መለያዎ እና የትምህርት ሂደትዎ ያለ ኢንተርኔት በስልክዎ ተቀምጠዋል' : 'Your offline profile and study progress are saved locally.',
    });
    return { ok: true, user: res.user };
  };

  const resetPasswordOffline = async ({ email, verifyText, newPassword }) => {
    const res = await resetOfflineAccountPassword({ email, verifyText, newPassword });
    if (!res.ok) {
      return { ok: false, code: res.code, error: getLocalizedAuthError(res.code) };
    }
    return { ok: true };
  };

  const logoutUser = async () => {
    const currentSnap = buildProgressSnapshot();
    if (userRef.current?.isLoggedIn && userRef.current.id !== 'usr_guest') {
      await updateOfflineAccountData(userRef.current.id, {
        userUpdates: userRef.current,
        progress: currentSnap,
      });
    }
    const guestSnap = loadGuestProgressSnapshot() || createEmptyProgress();
    const guestUser = {
      id: 'usr_guest',
      name: 'ተማሪ (Guest Student)',
      email: '',
      phone: '',
      avatar: 'scholar',
      isLoggedIn: false,
      joinedDate: toLocalDateKey(),
      dailyGoalMinutes: guestSnap.dailyGoalMinutes || 30,
    };
    userRef.current = guestUser;
    setUser(guestUser);
    applyProgressSnapshot(guestSnap);
  };

  const updateUserProfile = (updates) => {
    setUser((prev) => {
      const next = { ...prev, ...updates };
      userRef.current = next;
      return next;
    });
  };

  const setDailyGoal = (minutes) => {
    setUser((prev) => {
      const next = { ...prev, dailyGoalMinutes: minutes };
      userRef.current = next;
      return next;
    });
  };

  const unlockAchievement = useCallback((achId) => {
    if (unlockedAchievementIdsRef.current.has(achId)) return;
    const ach = INITIAL_ACHIEVEMENTS.find((a) => a.id === achId);
    const next = new Set(unlockedAchievementIdsRef.current).add(achId);
    unlockedAchievementIdsRef.current = next;
    setUnlockedAchievementIds(next);
    if (ach) {
      setRecentAchievementToast(ach);
      setTimeout(() => setRecentAchievementToast(null), 4000);
    }
  }, []);

  const addKnowledgeXP = useCallback((amount) => {
    const prev = userXPRef.current || 0;
    const nextXP = prev + amount;
    userXPRef.current = nextXP;
    setUserXP(nextXP);
    const oldRank = getStudentRank(prev);
    const newRank = getStudentRank(nextXP);
    if (newRank.level > oldRank.level) {
      setCurrentPushNotification({
        topic: 'lessons',
        title: `ደረጃዎ ከፍ ብሏል! 🎖 (${newRank.name_am})`,
        body: `እንኳን ደስ አለዎት! ${nextXP} ነጥብ በማግኘት አዲስ የዒልም ማዕረግ አግኝተዋል።`,
      });
    }
  }, []);

  const recordDailyStudyActivity = useCallback(
    (extraMins = 0) => {
      const todayKey = toLocalDateKey();
      const prev = normalizeListeningStats(listeningStatsRef.current, todayKey);
      const nextTotal = prev.totalMinutes + extraMins;
      const nextToday = prev.todayMinutes + extraMins;

      const rawMap = { ...prev.dailyMinutesMap, [todayKey]: nextToday };
      const sortedMapKeys = Object.keys(rawMap).sort();
      const trimmedMap = {};
      for (const k of sortedMapKeys.slice(-30)) {
        trimmedMap[k] = rawMap[k];
      }

      const activeSet = new Set(prev.activeDates || []);
      activeSet.add(todayKey);
      const nextActiveDates = Array.from(activeSet).sort().slice(-120);
      const nextStreak = computeCurrentStreak(nextActiveDates, todayKey);

      const updated = {
        totalMinutes: nextTotal,
        todayMinutes: nextToday,
        streakDays: nextStreak,
        lastActiveDate: todayKey,
        activeDates: nextActiveDates,
        dailyMinutesMap: trimmedMap,
      };
      listeningStatsRef.current = updated;
      setListeningStats(updated);

      if (nextStreak >= 3) {
        unlockAchievement('ach_streak_3');
      }
      if (nextTotal >= 300) {
        unlockAchievement('ach_hours_5');
      }

      const goal = userRef.current?.dailyGoalMinutes || 30;
      if (extraMins > 0 && prev.todayMinutes < goal && nextToday >= goal) {
        setCurrentPushNotification({
          topic: 'lessons',
          title: 'የዕለቱ ግብ ተጠናቋል! 🎉',
          body: `የዛሬውን የ${goal} ደቂቃ የትምህርት ግብዎን በተሳካ ሁኔታ አጠናቀዋል! (+100 XP)`,
        });
        addKnowledgeXP(100);
      }

      if (extraMins > 0) {
        addKnowledgeXP(extraMins * 2);
      }
    },
    [unlockAchievement, addKnowledgeXP]
  );

  const markLessonComplete = useCallback(
    (lessonId) => {
      if (completedLessonIdsRef.current.has(lessonId)) return;
      const next = new Set(completedLessonIdsRef.current).add(lessonId);
      completedLessonIdsRef.current = next;
      setCompletedLessonIds(next);

      unlockAchievement('ach_first_lesson');
      recordDailyStudyActivity(0);

      const allLessons = lessonsRef.current || [];
      const aqeedahCompleted = allLessons.filter(
        (l) => l.categoryId === 'cat_aqeedah' && next.has(l.id)
      ).length;
      if (aqeedahCompleted >= 5) {
        unlockAchievement('ach_aqeedah_5');
      }

      const silteCompleted = allLessons.filter(
        (l) => l.categoryId === 'cat_silte' && next.has(l.id)
      ).length;
      if (silteCompleted >= 2) {
        unlockAchievement('ach_silte_dawa');
      }

      addKnowledgeXP(50);

      const targetLesson = allLessons.find((l) => l.id === lessonId);
      if (targetLesson && targetLesson.seriesId) {
        const seriesLessons = allLessons.filter((l) => l.seriesId === targetLesson.seriesId);
        const allDone = seriesLessons.every((l) => next.has(l.id));
        if (allDone && seriesLessons.length > 0) {
          unlockAchievement('ach_series_1');
          addKnowledgeXP(200);
          setCurrentPushNotification({
            topic: 'lessons',
            title: 'ኪታብ አጠናቀቁ! 🏆',
            body: 'እንኳን ደስ አለዎት! ሙሉውን ተከታታይ ደርስ አጠናቀዋል። (+200 XP)',
          });
        }
      }
    },
    [unlockAchievement, addKnowledgeXP, recordDailyStudyActivity]
  );

  const toggleLessonComplete = useCallback(
    (lessonId) => {
      if (completedLessonIdsRef.current.has(lessonId)) {
        const next = new Set(completedLessonIdsRef.current);
        next.delete(lessonId);
        completedLessonIdsRef.current = next;
        setCompletedLessonIds(next);
      } else {
        markLessonComplete(lessonId);
      }
    },
    [markLessonComplete]
  );

  const addListeningMinutes = useCallback(
    (mins = 1) => {
      recordDailyStudyActivity(Math.max(1, mins));
    },
    [recordDailyStudyActivity]
  );

  const getSeriesProgress = (seriesId) => {
    const seriesLessons = (lessons || []).filter((l) => l.seriesId === seriesId);
    if (!seriesLessons.length) return { completed: 0, total: 0, percent: 0 };
    const completed = seriesLessons.filter((l) => completedLessonIds.has(l.id)).length;
    const percent = Math.round((completed / seriesLessons.length) * 100);
    return { completed, total: seriesLessons.length, percent };
  };

  const getCategoryProgress = (categoryId) => {
    const catLessons = (lessons || []).filter((l) => l.categoryId === categoryId);
    if (!catLessons.length) return { completed: 0, total: 0, percent: 0 };
    const completed = catLessons.filter((l) => completedLessonIds.has(l.id)).length;
    const percent = Math.round((completed / catLessons.length) * 100);
    return { completed, total: catLessons.length, percent };
  };

  // Telegram Auto-Sync State & Controls
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncResult, setLastSyncResult] = useState(null);

  const addNewLessons = useCallback((newLessonsList) => {
    if (!newLessonsList || !newLessonsList.length) return 0;

    const currentLessons = lessonsRef.current || [];
    const existingIds = new Set(currentLessons.map((l) => l.id));
    const existingMsgIds = new Set(
      currentLessons.map((l) => l.telegram_msg_id).filter(Boolean)
    );

    const uniqueNew = newLessonsList.filter(
      (l) => !existingIds.has(l.id) && !existingMsgIds.has(l.telegram_msg_id)
    );

    if (!uniqueNew.length) return 0;

    const mergedLessons = [...uniqueNew, ...currentLessons];
    lessonsRef.current = mergedLessons;
    setLessons(mergedLessons);

    setSyncedLessons((prevSynced) => {
      const seen = new Set(prevSynced.map((l) => l.id));
      const toAdd = uniqueNew.filter((l) => !seen.has(l.id));
      return toAdd.length ? [...toAdd, ...prevSynced] : prevSynced;
    });

    setCategories((prevCats) =>
      prevCats.map((cat) => {
        const matchingAdded = uniqueNew.filter((l) => l.categoryId === cat.id).length;
        return matchingAdded > 0
          ? { ...cat, itemCount: (cat.itemCount || 0) + matchingAdded }
          : cat;
      })
    );

    const latest = uniqueNew[0];
    triggerMockPush({
      topic: 'lessons',
      title: 'አዲስ ደርስ ተለቋል • New Lesson',
      body: latest.title_am,
    });

    return uniqueNew.length;
  }, []);

  const syncWithTelegram = async (manual = false) => {
    setIsSyncing(true);
    try {
      const online = await checkNetworkConnectivity();
      setIsOffline(!online);
      if (!online) {
        setLastSyncResult({
          time: new Date().toLocaleTimeString(),
          count: 0,
          message: 'ከመስመር ውጭ (Offline Mode) — የወረዱ ፋይሎች ይሰራሉ',
        });
        return;
      }

      const maxMsgId = lessons.reduce((max, l) => {
        const mid = Number(l.telegram_msg_id || 0);
        return mid > max && mid < 90000 ? mid : max;
      }, 0);

      const res = await checkTelegramChannelUpdates(maxMsgId);
      if (res && res.success) {
        setIsOffline(false);
        if (Array.isArray(res.newSeries) && res.newSeries.length > 0) {
          setSeries((prev) => {
            const existing = new Set(prev.map((s) => s.id));
            const uniqueNewSeries = res.newSeries.filter((s) => s?.id && !existing.has(s.id));
            return uniqueNewSeries.length ? [...uniqueNewSeries, ...prev] : prev;
          });
        }
        if (res.newLessons.length > 0) {
          const count = addNewLessons(res.newLessons);
          setLastSyncResult({
            time: new Date().toLocaleTimeString(),
            count,
            message: `${count} አዳዲስ ደርሶች በተሳካ ሁኔታ ተጨመሩ!`,
          });
        } else {
          setLastSyncResult({
            time: new Date().toLocaleTimeString(),
            count: 0,
            message: manual ? 'አዳዲስ ደርሶች የሉም (ቻናሉ ወቅታዊ ነው)' : 'ቻናሉ ወቅታዊ ነው',
          });
        }
      } else {
        setLastSyncResult({
          time: new Date().toLocaleTimeString(),
          count: 0,
          message: 'ከመስመር ውጭ (Offline)',
        });
      }
    } catch (err) {
      console.log('Sync error:', err);
      setIsOffline(true);
      setLastSyncResult({
        time: new Date().toLocaleTimeString(),
        count: 0,
        message: 'ከመስመር ውጭ (Offline)',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const appVersionInfo = useMemo(() => getInstalledAppVersion(), []);
  const [appUpdateInfo, setAppUpdateInfo] = useState(null);
  const [isCheckingAppUpdate, setIsCheckingAppUpdate] = useState(false);
  const [apkDownloadProgress, setApkDownloadProgress] = useState(null);

  const updateCustomProxyOrigin = useCallback((nextOrigin) => {
    const normalized = applyCustomProxyOrigin(nextOrigin);
    setCustomProxyOriginState(normalized);
    return normalized;
  }, []);

  const installPendingAppUpdate = useCallback(
    async (overrideUrl = null) => {
      const targetUrl = overrideUrl || appUpdateInfo?.apkUrl;
      if (!targetUrl) {
        Alert.alert(
          language === 'am' ? 'የAPK አድራሻ አልተገኘም' : 'No APK Release Found',
          `${language === 'am' ? 'እባክዎ GitHub Releases ይመልከቱ፦' : 'Please check GitHub Releases:'}\n${GITHUB_RELEASES_PAGE}`
        );
        return false;
      }
      setApkDownloadProgress(1);
      try {
        const res = await downloadAndInstallApkUpdate(
          targetUrl,
          appUpdateInfo?.remoteVersion || 'latest',
          (pct) => setApkDownloadProgress(pct)
        );
        if (res?.mode === 'browser-fallback') {
          Alert.alert(
            language === 'am' ? 'በብራውዘር በማውረድ ላይ' : 'Downloading in Browser',
            language === 'am'
              ? 'በብራውዘር (Chrome) በኩል በፍጥነት እየወረደ ነው። ሲጨርስ Install ይንኩ።'
              : 'Your browser is downloading the APK using Android Download Manager. Tap the downloaded file when finished to install.'
          );
        }
        return true;
      } catch (err) {
        Alert.alert(
          language === 'am' ? 'APK ማውረድ አልተቻለም' : 'APK Update Error',
          err?.message || 'Could not download the APK release package.',
          [
            { text: language === 'am' ? 'ዝጋ' : 'Cancel', style: 'cancel' },
            {
              text: language === 'am' ? 'በብራውዘር አውርድ' : 'Download in Browser',
              onPress: () => Linking.openURL(targetUrl).catch(() => {}),
            },
          ]
        );
        return false;
      } finally {
        setApkDownloadProgress(null);
      }
    },
    [appUpdateInfo, language]
  );

  const checkForAppUpdates = useCallback(
    async (silent = false) => {
      setIsCheckingAppUpdate(true);
      try {
        // First check lightweight ~3 MB EAS Over-The-Air update
        const otaRes = await checkAndApplyExpoOtaUpdate();
        if (otaRes?.updated) {
          return { hasUpdate: false, otaApplied: true };
        }
        const info = await checkGitHubAppUpdate();
        setAppUpdateInfo(info);
        if (!silent) {
          if (info.hasUpdate && info.apkUrl) {
            Alert.alert(
              language === 'am'
                ? `አዲስ መተግበሪያ v${info.remoteVersion} ተገኝቷል`
                : `Update Available (v${info.remoteVersion})`,
              `${language === 'am' ? 'አሁን ያለው' : 'Installed'}: v${info.installedVersion}\n${info.apkSizeMB ? `${language === 'am' ? 'መጠን' : 'Size'}: ${info.apkSizeMB} MB` : ''
              }`,
              [
                { text: language === 'am' ? 'በኋላ' : 'Later', style: 'cancel' },
                {
                  text: language === 'am' ? 'አውርድና ጫን' : 'Download & Install',
                  onPress: () => installPendingAppUpdate(info.apkUrl),
                },
              ]
            );
          } else if (info.apkUrl) {
            Alert.alert(
              language === 'am' ? 'መተግበሪያው ወቅታዊ ነው' : 'App Is Up to Date',
              `${language === 'am' ? 'አሁን ያለው ሥሪት' : 'Installed'}: v${info.installedVersion} (Build ${info.installedVersionCode})${info.commitShort ? `\nGitHub Build: ${info.commitShort}` : ''
              }`,
              [
                {
                  text: language === 'am' ? 'የቅርቡን APK ጫን' : 'Re-download APK',
                  onPress: () => installPendingAppUpdate(info.apkUrl),
                },
                { text: 'OK', style: 'cancel' },
              ]
            );
          } else {
            Alert.alert(
              language === 'am' ? 'መተግበሪያው ወቅታዊ ነው' : 'GitHub Repo Connected',
              `v${info.installedVersion} • ${appVersionInfo.repo}\n${language === 'am'
                ? 'የGitHub Release APK ሲዘጋጅ እዚህ በነፃ ማውረድ ይችላሉ።'
                : 'New pushed releases on main will appear here automatically.'
              }`
            );
          }
        }
        return info;
      } catch (err) {
        if (!silent) {
          Alert.alert(
            language === 'am' ? 'GitHub ማረጋገጥ አልተቻለም' : 'Update Check Offline',
            err?.message || 'Check your internet connection and try again.'
          );
        }
        return null;
      } finally {
        setIsCheckingAppUpdate(false);
      }
    },
    [appVersionInfo.repo, installPendingAppUpdate, language]
  );

  const [exportingAudioId, setExportingAudioId] = useState(null);

  const exportLessonAudio = useCallback(
    async (lessonOrId) => {
      const targetItem =
        typeof lessonOrId === 'object' && lessonOrId
          ? lessonOrId
          : lessons.find((l) => l.id === lessonOrId) || fatwas.find((f) => f.id === lessonOrId);
      if (!targetItem) return false;
      const targetId = targetItem.id;
      setExportingAudioId(targetId);
      try {
        await exportAudioToDevice(targetItem, (pct) => {
          setDownloadProgress((prev) => ({ ...prev, [targetId]: pct }));
        });
        refreshOfflineStorage();
        return true;
      } catch (err) {
        const status = await checkProxyConnectivity();
        showDownloadFallbackAlert(targetItem, status, err, false);
        return false;
      } finally {
        setExportingAudioId(null);
        setDownloadProgress((prev) => {
          const next = { ...prev };
          delete next[targetId];
          return next;
        });
      }
    },
    [lessons, fatwas, refreshOfflineStorage, showDownloadFallbackAlert]
  );

  // Immediate multi-host proxy + cloud CDN discovery, offline check & auto-sync on startup + foreground
  const startupSyncDoneRef = React.useRef(false);
  const lastForegroundSyncRef = React.useRef(0);
  useEffect(() => {
    if (startupSyncDoneRef.current) return;
    startupSyncDoneRef.current = true;
    lastForegroundSyncRef.current = Date.now();
    Promise.allSettled([
      refreshRemoteMediaConfig(4000),
      probeReachableProxyOrigin(2200),
    ]).finally(() => {
      refreshNetworkStatus();
    });
    const timer = setTimeout(() => {
      syncWithTelegram(false);
    }, 2500);
    const heartbeatTimer = setTimeout(() => {
      sendDeviceHeartbeat({
        deviceId: deviceInstallId,
        user: userRef.current,
        appVersion: appVersionInfo?.version || '1.0.6',
        totalMinutes: listeningStatsRef.current?.totalMinutes || 0,
        completedCount: completedLessonIdsRef.current?.size || 0,
      });
    }, 4500);
    const updateTimer = setTimeout(() => {
      checkAndApplyExpoOtaUpdate().finally(() => {
        checkForAppUpdates(true);
      });
    }, 1800);

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const now = Date.now();
        if (now - lastForegroundSyncRef.current > 5 * 60 * 1000) {
          lastForegroundSyncRef.current = now;
          refreshRemoteMediaConfig(4000).finally(() => {
            syncWithTelegram(false);
          });
        }
      }
    });

    return () => {
      clearTimeout(timer);
      clearTimeout(heartbeatTimer);
      clearTimeout(updateTimer);
      appStateSub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Goals, Reminders, Quran & Admin Controls ---
  const addCustomGoal = useCallback(({ title, target = 1, unit = 'task', category = 'study' }) => {
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) return;
    const goal = {
      id: `goal_${Date.now()}`,
      title_am: cleanTitle,
      title_ar: cleanTitle,
      title_en: cleanTitle,
      target: Math.max(1, Number(target) || 1),
      progress: 0,
      unit,
      completed: false,
      category,
    };
    setCustomGoals((prev) => [goal, ...prev]);
  }, []);

  const incrementGoalProgress = useCallback(
    (goalId, delta = 1) => {
      setCustomGoals((prev) =>
        prev.map((g) => {
          if (g.id !== goalId) return g;
          const nextProg = Math.max(0, Math.min(g.target, (g.progress || 0) + delta));
          const nowDone = nextProg >= g.target;
          if (nowDone && !g.completed) {
            addKnowledgeXP(30);
          }
          return { ...g, progress: nextProg, completed: nowDone };
        })
      );
    },
    [addKnowledgeXP]
  );

  const toggleGoalComplete = useCallback(
    (goalId) => {
      setCustomGoals((prev) =>
        prev.map((g) => {
          if (g.id !== goalId) return g;
          const nextDone = !g.completed;
          if (nextDone) addKnowledgeXP(30);
          return { ...g, completed: nextDone, progress: nextDone ? g.target : 0 };
        })
      );
    },
    [addKnowledgeXP]
  );

  const deleteCustomGoal = useCallback((goalId) => {
    setCustomGoals((prev) => prev.filter((g) => g.id !== goalId));
  }, []);

  const updateStudyReminder = useCallback((key, updates) => {
    setStudyReminders((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || { enabled: false, time: '08:00' }), ...updates },
    }));
  }, []);

  const adminAddCategory = useCallback(({ name_am, name_ar, name_en, icon = 'book', color = '#0D9488' }) => {
    const newCat = {
      id: `cat_custom_${Date.now()}`,
      name_am: name_am || name_en || 'New Category',
      name_ar: name_ar || name_en || 'قسم جديد',
      name_en: name_en || name_am || 'New Category',
      icon,
      color,
      itemCount: 0,
      isCustom: true,
    };
    setAdminCategories((prev) => [...prev, newCat]);
    setCategories((prev) => [...prev, newCat]);
    return newCat;
  }, []);

  const adminUpdateCategory = useCallback((catId, updates) => {
    setAdminCategoryOverrides((prev) => ({ ...prev, [catId]: { ...(prev[catId] || {}), ...updates } }));
    setAdminCategories((prev) => prev.map((c) => (c.id === catId ? { ...c, ...updates } : c)));
    setCategories((prev) => prev.map((c) => (c.id === catId ? { ...c, ...updates } : c)));
  }, []);

  const adminRemoveCategory = useCallback((catId) => {
    setRemovedCategoryIds((prev) => (prev.includes(catId) ? prev : [...prev, catId]));
    setAdminCategories((prev) => prev.filter((c) => c.id !== catId));
    setCategories((prev) => prev.filter((c) => c.id !== catId));
  }, []);

  const adminAddSeries = useCallback(
    ({ categoryId, title_am, title_ar, title_en, speaker, book_pdf_url = null, book_title = null }) => {
      const newSer = {
        id: `ser_custom_${Date.now()}`,
        categoryId: categoryId || 'cat_muhadara',
        title_am: title_am || title_en || 'New Series',
        title_ar: title_ar || title_am || 'سلسلة جديدة',
        title_en: title_en || title_am || 'New Series',
        speaker: speaker || 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
        total_parts: 0,
        book_pdf_url,
        book_title,
        isCustom: true,
      };
      setAdminSeries((prev) => [newSer, ...prev]);
      setSeries((prev) => [newSer, ...prev]);
      return newSer;
    },
    []
  );

  const adminUpdateSeries = useCallback((seriesId, updates) => {
    setAdminSeriesOverrides((prev) => ({ ...prev, [seriesId]: { ...(prev[seriesId] || {}), ...updates } }));
    setAdminSeries((prev) => prev.map((s) => (s.id === seriesId ? { ...s, ...updates } : s)));
    setSeries((prev) => prev.map((s) => (s.id === seriesId ? { ...s, ...updates } : s)));
  }, []);

  const adminRemoveSeries = useCallback((seriesId) => {
    setRemovedSeriesIds((prev) => (prev.includes(seriesId) ? prev : [...prev, seriesId]));
    setAdminSeries((prev) => prev.filter((s) => s.id !== seriesId));
    setSeries((prev) => prev.filter((s) => s.id !== seriesId));
  }, []);

  const adminAddLesson = useCallback(
    ({
      categoryId,
      seriesId = null,
      part = null,
      title_am,
      title_ar,
      title_en,
      speaker,
      audio_url,
      book_pdf_url = null,
      book_title = null,
      duration_sec = 1800,
    }) => {
      const msgId = Math.floor(100000 + Math.random() * 800000);
      const newLesson = {
        id: `les_adm_${Date.now()}`,
        seriesId: seriesId || null,
        categoryId: categoryId || 'cat_muhadara',
        part: part ? Number(part) : null,
        title_am: title_am || title_en || 'New Lesson',
        title_ar: title_ar || title_am || 'درس جديد',
        title_en: title_en || title_am || 'New Lesson',
        speaker: speaker || 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
        audio_url: audio_url || '',
        telegram_msg_id: msgId,
        book_pdf_url,
        book_title,
        duration_sec: Number(duration_sec) || 1800,
        size_mb: 12.0,
        published_at: new Date().toISOString().split('T')[0],
        is_new: true,
        isAdminAdded: true,
      };
      addNewLessons([newLesson]);
      return newLesson;
    },
    [addNewLessons]
  );

  const adminUpdateLesson = useCallback((lessonId, updates) => {
    setAdminLessonOverrides((prev) => ({ ...prev, [lessonId]: { ...(prev[lessonId] || {}), ...updates } }));
    setSyncedLessons((prev) => prev.map((l) => (l.id === lessonId ? { ...l, ...updates } : l)));
    setLessons((prev) => {
      const next = prev.map((l) => (l.id === lessonId ? { ...l, ...updates } : l));
      lessonsRef.current = next;
      return next;
    });
  }, []);

  const adminMoveLessonOrder = useCallback((seriesId, lessonId, direction = 'up') => {
    const serLessons = (lessonsRef.current || [])
      .filter((l) => l.seriesId === seriesId)
      .sort((a, b) => (a.part || 9999) - (b.part || 9999));
    const idx = serLessons.findIndex((l) => l.id === lessonId);
    if (idx < 0) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= serLessons.length) return;

    const curr = serLessons[idx];
    const target = serLessons[swapIdx];
    const currPart = curr.part || idx + 1;
    const targetPart = target.part || swapIdx + 1;

    setAdminLessonOverrides((prev) => ({
      ...prev,
      [curr.id]: { ...(prev[curr.id] || {}), part: targetPart },
      [target.id]: { ...(prev[target.id] || {}), part: currPart },
    }));
    setLessons((prev) => {
      const next = prev.map((l) => {
        if (l.id === curr.id) return { ...l, part: targetPart };
        if (l.id === target.id) return { ...l, part: currPart };
        return l;
      });
      lessonsRef.current = next;
      return next;
    });
  }, []);

  const adminRemoveLesson = useCallback((lessonId) => {
    setRemovedLessonIds((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
    setSyncedLessons((prev) => prev.filter((l) => l.id !== lessonId));
    setLessons((prev) => {
      const next = prev.filter((l) => l.id !== lessonId);
      lessonsRef.current = next;
      return next;
    });
  }, []);

  const adminAddPdf = useCallback(
    ({ title_am, title_en, categoryId = 'cat_muhadara', pdf_url, linkedSeriesId = null, linkedLessonId = null }) => {
      const newPdf = {
        id: `pdf_adm_${Date.now()}`,
        categoryId,
        title_am: title_am || title_en || 'New Kitab PDF',
        title_ar: title_am || title_en || 'كتاب جديد',
        title_en: title_en || title_am || 'New Kitab PDF',
        pdf_url,
        size_mb: 2.5,
        isAdminAdded: true,
      };
      setAdminPdfs((prev) => [newPdf, ...prev]);
      setPdfs((prev) => [newPdf, ...prev]);
      if (linkedSeriesId) {
        adminUpdateSeries(linkedSeriesId, { book_pdf_url: pdf_url, book_title: newPdf.title_am });
      }
      if (linkedLessonId) {
        adminUpdateLesson(linkedLessonId, { book_pdf_url: pdf_url, book_title: newPdf.title_am });
      }
      return newPdf;
    },
    [adminUpdateLesson, adminUpdateSeries]
  );

  const adminRemovePdf = useCallback((pdfId) => {
    setRemovedPdfIds((prev) => (prev.includes(pdfId) ? prev : [...prev, pdfId]));
    setAdminPdfs((prev) => prev.filter((p) => p.id !== pdfId));
    setPdfs((prev) => prev.filter((p) => p.id !== pdfId));
  }, []);

  const getAdminUsersList = useCallback(() => {
    const reg = loadAccountsRegistry();
    const arr = Array.isArray(reg) ? reg : Object.values(reg || {});
    return arr.map((acc) => ({
      ...sanitizePublicUser(acc),
      xp: acc?.progress?.userXP || 0,
      totalMinutes: acc?.progress?.listeningStats?.totalMinutes || 0,
      completedCount: (acc?.progress?.completedLessonIds || []).length,
    }));
  }, []);

  const adminDeleteRegisteredUser = useCallback(async (userId) => {
    const reg = loadAccountsRegistry();
    const arr = Array.isArray(reg) ? reg : Object.values(reg || {});
    const filtered = arr.filter((acc) => acc?.id !== userId);
    if (filtered.length !== arr.length) {
      await saveAccountsRegistry(filtered);
      return true;
    }
    return false;
  }, []);

  const adminResetRegisteredUser = useCallback(async (userId) => {
    const reg = loadAccountsRegistry();
    const arr = Array.isArray(reg) ? reg : Object.values(reg || {});
    let found = false;
    const updated = arr.map((acc) => {
      if (acc?.id === userId) {
        found = true;
        return { ...acc, progress: createEmptyProgress() };
      }
      return acc;
    });
    if (found) {
      await saveAccountsRegistry(updated);
      return true;
    }
    return false;
  }, []);

  const fetchAdminAnalytics = useCallback(async () => {
    const [downloads, cloudUsers] = await Promise.all([
      fetchRealAppDownloads(),
      fetchCloudActiveUsers(),
    ]);
    return { downloads, cloudUsers };
  }, []);

  const currentUserRole = useMemo(() => {
    const email = String(user?.email || '').trim().toLowerCase();
    const phone = String(user?.phone || '').trim();
    if (isSuperAdminMode || email === 'abdilkerimjuhar@gmail.com' || phone === '0982580952') {
      return 'super_admin';
    }
    if ((email && adminAuthorizedList.includes(email)) || (phone && adminAuthorizedList.includes(phone))) {
      return 'admin';
    }
    return 'student';
  }, [isSuperAdminMode, user, adminAuthorizedList]);

  const isCurrentUserAdmin = currentUserRole === 'super_admin' || currentUserRole === 'admin';

  const adminRecoverPasscodeByOwner = useCallback((ownerVerify) => {
    const clean = String(ownerVerify || '').trim().toLowerCase();
    if (clean === 'abdilkerimjuhar@gmail.com' || clean === '0982580952') {
      setAdminPasscode('2026');
      return { ok: true };
    }
    return { ok: false, error: 'Owner email or phone verification failed.' };
  }, []);

  const openPdfInApp = useCallback((pdfUrl, title = 'Kitab PDF', telegramUrl = null) => {
    if (!pdfUrl) return;
    setActiveInAppPdf({ pdfUrl, title, telegramUrl });
  }, []);

  const closeInAppPdf = useCallback(() => {
    setActiveInAppPdf(null);
  }, []);

  const changeUserPassword = useCallback(
    async (currentPassword, newPassword) => {
      return await changeOfflineAccountPassword({
        userId: userRef.current?.id,
        currentPassword,
        newPassword,
      });
    },
    []
  );

  const adminChangePasscode = useCallback(
    (currentCode, nextCode) => {
      const activePasscode = String(adminPasscode || '2026').trim();
      if (String(currentCode || '').trim() !== activePasscode) {
        return { ok: false, error: 'Current admin passcode is incorrect.' };
      }
      const cleanNext = String(nextCode || '').trim();
      if (cleanNext.length < 4) {
        return { ok: false, error: 'New passcode must be at least 4 characters.' };
      }
      setAdminPasscode(cleanNext);
      return { ok: true };
    },
    [adminPasscode]
  );

  const adminResetUserPassword = useCallback(async (userId, newPassword) => {
    return await adminSetAccountPassword({ userId, newPassword });
  }, []);

  const adminGrantAccess = useCallback((identifier) => {
    const clean = String(identifier || '').trim().toLowerCase();
    if (!clean) return;
    setAdminAuthorizedList((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
  }, []);

  const adminRevokeAccess = useCallback((identifier) => {
    const clean = String(identifier || '').trim().toLowerCase();
    if (!clean || clean === 'abdilkerimjuhar@gmail.com' || clean === '0982580952') return;
    setAdminAuthorizedList((prev) => prev.filter((item) => item !== clean));
  }, []);

  const buildAdminCatalogPayload = useCallback(() => {
    return {
      updatedAt: new Date().toISOString(),
      notes: 'Published from SeHletmo Admin Dashboard',
      mediaFilesMap: {},
      adminAuthorizedList,
      series: adminSeries,
      lessons: syncedLessons,
    };
  }, [adminAuthorizedList, adminSeries, syncedLessons]);

  const value = {
    language,
    setLanguage,
    t,
    isRTL,
    theme,
    setTheme,
    fontSize,
    setFontSize,
    activeTab,
    setActiveTab: handleSetActiveTab,
    canGoBack,
    goBack,
    selectedCategoryNav,
    setSelectedCategoryNav,
    navigateToCategory,
    navigateToSeries,
    libraryTab,
    setLibraryTab,
    selectedLibraryCategoryId,
    setSelectedLibraryCategoryId,
    selectedLibrarySeriesId,
    setSelectedLibrarySeriesId,
    isWifiOnly,
    setIsWifiOnly,
    hasCompletedOnboarding,
    completeOnboarding,
    resetOnboarding,
    hasSeenWelcomeSplash,
    markWelcomeSplashSeen,
    reopenWelcomeSplash,
    hasJoinedTelegramChannel,
    noTelegramBypass,
    telegramAuthChecked,
    telegramVerifyCode,
    telegramVerifiedUserId,
    telegramWasRevoked,
    markTelegramChannelJoined,
    continueWithoutTelegram,
    categories,
    series,
    lessons,
    pdfs,
    fatwas,
    schedule,
    downloadedIds,
    downloadedFileMap,
    downloadedSizeMap,
    downloadProgress,
    activeSeriesDownloadId,
    startDownload,
    toggleDownload,
    downloadWholeSeries,
    deleteDownload,
    exportLessonAudio,
    exportingAudioId,
    clearAllDownloads,
    clearAllOfflinePdfs,
    totalStorageMB,
    savedPdfNames,
    offlinePdfBytes,
    downloadingPdfUrls,
    isPdfOfflineSaved,
    savePdfOffline,
    removeOfflinePdf,
    refreshOfflineStorage,
    isOffline,
    refreshNetworkStatus,
    favoriteIds,
    toggleFavorite,
    recentlyPlayedLessons,
    playbackPositions,
    savePlaybackPosition,
    recordPlayHistory,
    continueListeningLesson,
    notificationTopics,
    toggleNotificationTopic,
    currentPushNotification,
    triggerMockPush,
    dismissPushNotification,
    // User Profile, Auth, Achievements & Progress
    user,
    userXP,
    addKnowledgeXP,
    getStudentRank,
    studentRanks: STUDENT_RANKS,
    isAuthModalVisible,
    setIsAuthModalVisible,
    authModalMode,
    setAuthModalMode,
    loginUser,
    signupUser,
    logoutUser,
    resetPasswordOffline,
    updateUserProfile,
    setDailyGoal,
    completedLessonIds,
    markLessonComplete,
    toggleLessonComplete,
    unlockedAchievementIds,
    unlockAchievement,
    listeningStats,
    addListeningMinutes,
    getSeriesProgress,
    getCategoryProgress,
    recentAchievementToast,
    achievementsList: INITIAL_ACHIEVEMENTS,
    // Telegram Live Sync, Custom Server & GitHub Self-Updater
    isSyncing,
    lastSyncResult,
    syncWithTelegram,
    addNewLessons,
    customProxyOrigin,
    updateCustomProxyOrigin,
    appVersionInfo,
    appUpdateInfo,
    isCheckingAppUpdate,
    apkDownloadProgress,
    checkForAppUpdates,
    installPendingAppUpdate,
    // Goals, Reminders, Quran Mushaf & Admin Dashboard
    isAdminDashboardVisible,
    setIsAdminDashboardVisible,
    isUserDashboardVisible,
    setIsUserDashboardVisible,
    activeInAppPdf,
    openPdfInApp,
    closeInAppPdf,
    currentUserRole,
    adminRecoverPasscodeByOwner,
    customGoals,
    addCustomGoal,
    incrementGoalProgress,
    toggleGoalComplete,
    deleteCustomGoal,
    studyReminders,
    updateStudyReminder,
    adminGithubToken,
    setAdminGithubToken,
    isCurrentUserAdmin,
    isSuperAdminMode,
    setIsSuperAdminMode,
    adminPasscode,
    adminChangePasscode,
    changeUserPassword,
    adminResetUserPassword,
    adminAuthorizedList,
    adminGrantAccess,
    adminRevokeAccess,
    adminAddCategory,
    adminUpdateCategory,
    adminRemoveCategory,
    adminAddSeries,
    adminUpdateSeries,
    adminRemoveSeries,
    adminAddLesson,
    adminUpdateLesson,
    adminMoveLessonOrder,
    adminRemoveLesson,
    adminAddPdf,
    adminRemovePdf,
    getAdminUsersList,
    fetchAdminAnalytics,
    adminDeleteRegisteredUser,
    adminResetRegisteredUser,
    buildAdminCatalogPayload,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => useContext(AppContext);

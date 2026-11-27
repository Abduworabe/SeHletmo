import React, { createContext, useContext, useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Alert } from 'react-native';
import { TRANSLATIONS } from '../data/translations';
import { INITIAL_ACHIEVEMENTS, STUDENT_RANKS, getStudentRank } from '../data/achievementsData';
import { checkTelegramChannelUpdates } from '../services/telegramSyncService';
import {
  downloadLessonAudioToDisk,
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
} from '../utils/offlineStorage';
import {
  INITIAL_CATEGORIES,
  INITIAL_SERIES,
  INITIAL_LESSONS,
  INITIAL_PDFS,
  INITIAL_NEWS,
  INITIAL_FATWAS,
  INITIAL_SCHEDULE,
} from '../data/initialCatalog';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  // Hydrate persisted state and real offline files once on startup
  const initialHydration = useMemo(() => {
    const saved = loadPersistedAppState() || {};
    const audioScan = scanOfflineAudioDirectory();
    const pdfScan = scanOfflinePdfDirectory();
    return { saved, audioScan, pdfScan };
  }, []);

  const saved = initialHydration.saved;

  const [language, setLanguage] = useState(saved.language || 'am'); // 'am' | 'ar' | 'en'
  const [theme, setTheme] = useState(saved.theme || 'light'); // 'light' | 'dark'
  const [fontSize, setFontSize] = useState(saved.fontSize || 'normal'); // 'normal' | 'large'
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
  const [isOffline, setIsOffline] = useState(false);

  // User Profile & Authentication (User Track Progress & Profile)
  const [user, setUser] = useState(
    saved.user || {
      id: 'usr_guest',
      name: 'ተማሪ (Guest Student)',
      email: '',
      phone: '',
      avatar: 'scholar',
      isLoggedIn: false,
      joinedDate: '2026-11-23',
      dailyGoalMinutes: 30,
    }
  );
  const [isAuthModalVisible, setIsAuthModalVisible] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'signup'

  // Progress, XP & Achievements Tracking
  const [completedLessonIds, setCompletedLessonIds] = useState(
    new Set(saved.completedLessonIds || [])
  );
  const [unlockedAchievementIds, setUnlockedAchievementIds] = useState(
    new Set(saved.unlockedAchievementIds || ['ach_first_lesson', 'ach_streak_3'])
  );
  const [userXP, setUserXP] = useState(typeof saved.userXP === 'number' ? saved.userXP : 320);
  const [listeningStats, setListeningStats] = useState(
    saved.listeningStats || {
      totalMinutes: 185,
      streakDays: 3,
      todayMinutes: 25,
      lastActiveDate: '2026-11-23',
    }
  );
  const [recentAchievementToast, setRecentAchievementToast] = useState(null);

  // Catalog data (include any previously synced offline-persisted lessons)
  const [syncedLessons, setSyncedLessons] = useState(saved.syncedLessons || []);
  const [categories, setCategories] = useState(() => {
    const extra = saved.syncedLessons || [];
    if (!extra.length) return INITIAL_CATEGORIES;
    return INITIAL_CATEGORIES.map((cat) => ({
      ...cat,
      itemCount: (cat.itemCount || 0) + extra.filter((l) => l.categoryId === cat.id).length,
    }));
  });
  const [series] = useState(INITIAL_SERIES);
  const [lessons, setLessons] = useState(() => {
    const extra = saved.syncedLessons || [];
    if (!extra.length) return INITIAL_LESSONS;
    const baseIds = new Set(INITIAL_LESSONS.map((l) => l.id));
    const uniqueExtra = extra.filter((l) => !baseIds.has(l.id));
    return [...uniqueExtra, ...INITIAL_LESSONS];
  });
  const [pdfs] = useState(INITIAL_PDFS);
  const [news] = useState(INITIAL_NEWS);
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
    new Set(saved.favoriteIds || ['ser_haqq_awkad', 'les_2806'])
  );
  const [recentlyPlayedIds, setRecentlyPlayedIds] = useState(
    saved.recentlyPlayedIds || ['les_2806', 'les_2726']
  );
  const [playbackPositions, setPlaybackPositions] = useState(
    saved.playbackPositions || { les_2806: 420 }
  );
  const [lastPlayedLessonId, setLastPlayedLessonId] = useState(
    saved.lastPlayedLessonId || 'les_2806'
  );

  // Notification Preferences (FR-NOT-01 to 04)
  const [notificationTopics, setNotificationTopics] = useState(
    saved.notificationTopics || {
      lessons: true,
      news: true,
      fatwa: true,
      khutbah: true,
      announcements: true,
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

  // Persist user progress, preferences, playback state & synced lessons automatically
  useEffect(() => {
    const timer = setTimeout(() => {
      savePersistedAppState({
        language,
        theme,
        fontSize,
        isWifiOnly,
        hasCompletedOnboarding,
        user,
        completedLessonIds: Array.from(completedLessonIds),
        unlockedAchievementIds: Array.from(unlockedAchievementIds),
        userXP,
        listeningStats,
        favoriteIds: Array.from(favoriteIds),
        recentlyPlayedIds,
        playbackPositions,
        lastPlayedLessonId,
        notificationTopics,
        syncedLessons,
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [
    language,
    theme,
    fontSize,
    isWifiOnly,
    hasCompletedOnboarding,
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
  ]);

  const navigateToCategory = (catId) => {
    setSelectedCategoryNav(catId);
    setSelectedLibraryCategoryId(catId);
    setSelectedLibrarySeriesId(null);
    setLibraryTab('categories');
    setActiveTab('library');
  };

  const navigateToSeries = (seriesId) => {
    setSelectedLibrarySeriesId(seriesId);
    setLibraryTab('series');
    setActiveTab('library');
  };

  const completeOnboarding = () => {
    setHasCompletedOnboarding(true);
  };

  const resetOnboarding = () => {
    setHasCompletedOnboarding(false);
  };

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
        const online = await checkNetworkConnectivity();
        setIsOffline(!online);
        if (!silent) {
          Alert.alert(
            online ? 'Download Failed' : 'Offline Mode',
            online
              ? 'Could not download this audio file right now. Please try again.'
              : 'No internet/server connection detected. Connect once to download lessons for offline listening.'
          );
        }
        return false;
      } finally {
        activeDownloadsRef.current.delete(lessonId);
      }
    },
    [downloadedIds, lessons, fatwas, deleteDownload]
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
            const online = await checkNetworkConnectivity();
            if (!online) {
              setIsOffline(true);
              Alert.alert(
                'Offline Mode',
                'Series download paused because connection to the audio server was lost.'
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
      const online = await checkNetworkConnectivity();
      setIsOffline(!online);
      Alert.alert(
        'PDF Download Failed',
        online
          ? 'Could not download this PDF right now.'
          : 'You are currently offline. Connect to download this PDF book.'
      );
      return false;
    } finally {
      setDownloadingPdfUrls((prev) => {
        const next = { ...prev };
        delete next[pdfUrl];
        return next;
      });
    }
  }, []);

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
      body: 'አል-በራሂን አል-ዐቲዳህ ክፍል 03 አሁን ይገኛል • Al-Barahin Lesson 03 is now available',
      lesson: lessons.find((l) => l.id === 'les_barahin_03') || lessons[0],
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

  const loginUser = (name, email) => {
    setUser({
      id: `usr_${Date.now()}`,
      name: name || 'አሕመድ (Ahmed)',
      email: email || 'student@latamo.org',
      phone: '',
      avatar: 'scholar',
      isLoggedIn: true,
      joinedDate: '2026-11-23',
      dailyGoalMinutes: 30,
    });
    setIsAuthModalVisible(false);
  };

  const signupUser = (name, email, phone) => {
    setUser({
      id: `usr_${Date.now()}`,
      name: name,
      email: email,
      phone: phone || '',
      avatar: 'scholar',
      isLoggedIn: true,
      joinedDate: new Date().toISOString().slice(0, 10),
      dailyGoalMinutes: 30,
    });
    setIsAuthModalVisible(false);
  };

  const logoutUser = () => {
    setUser({
      id: 'usr_guest',
      name: 'ተማሪ (Guest Student)',
      email: '',
      phone: '',
      avatar: 'scholar',
      isLoggedIn: false,
      joinedDate: '2026-11-23',
      dailyGoalMinutes: 30,
    });
  };

  const updateUserProfile = (updates) => {
    setUser((prev) => ({ ...prev, ...updates }));
  };

  const setDailyGoal = (minutes) => {
    setUser((prev) => ({ ...prev, dailyGoalMinutes: minutes }));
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

  const markLessonComplete = useCallback(
    (lessonId) => {
      if (completedLessonIdsRef.current.has(lessonId)) return;
      const next = new Set(completedLessonIdsRef.current).add(lessonId);
      completedLessonIdsRef.current = next;
      setCompletedLessonIds(next);

      unlockAchievement('ach_first_lesson');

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
    [unlockAchievement, addKnowledgeXP]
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
      const prev = listeningStatsRef.current;
      const newTotal = prev.totalMinutes + mins;
      const newToday = prev.todayMinutes + mins;
      const updated = {
        ...prev,
        totalMinutes: newTotal,
        todayMinutes: newToday,
      };
      listeningStatsRef.current = updated;
      setListeningStats(updated);

      if (newTotal >= 300) {
        unlockAchievement('ach_hours_5');
      }

      const goal = userRef.current?.dailyGoalMinutes || 30;
      if (prev.todayMinutes < goal && newToday >= goal) {
        setCurrentPushNotification({
          topic: 'lessons',
          title: 'የዕለቱ ግብ ተጠናቋል! 🎉',
          body: `የዛሬውን የ${goal} ደቂቃ የትምህርት ግብዎን በተሳካ ሁኔታ አጠናቀዋል! (+100 XP)`,
        });
        addKnowledgeXP(100);
      }

      addKnowledgeXP(mins * 2);
    },
    [unlockAchievement, addKnowledgeXP]
  );

  const getSeriesProgress = (seriesId) => {
    const seriesLessons = (lessons || []).filter((l) => l.seriesId === seriesId);
    if (!seriesLessons.length) return { completed: 0, total: 0, percent: 0 };
    const completed = seriesLessons.filter((l) => completedLessonIds.has(l.id)).length;
    const percent = Math.round((completed / seriesLessons.length) * 100);
    return { completed, total: seriesLessons.length, percent };
  };

  // Telegram Auto-Sync State & Controls
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncResult, setLastSyncResult] = useState(null);

  const addNewLessons = (newLessonsList) => {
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
  };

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
        const mid = l.telegram_msg_id || 0;
        return mid > max ? mid : max;
      }, 0);

      const res = await checkTelegramChannelUpdates(maxMsgId);
      if (res && res.success) {
        setIsOffline(false);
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

  // Auto-sync on startup
  const startupSyncDoneRef = React.useRef(false);
  useEffect(() => {
    if (startupSyncDoneRef.current) return;
    startupSyncDoneRef.current = true;
    const timer = setTimeout(() => {
      syncWithTelegram(false);
    }, 3500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    setActiveTab,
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
    categories,
    series,
    lessons,
    pdfs,
    news,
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
    recentAchievementToast,
    achievementsList: INITIAL_ACHIEVEMENTS,
    // Telegram Live Sync
    isSyncing,
    lastSyncResult,
    syncWithTelegram,
    addNewLessons,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => useContext(AppContext);

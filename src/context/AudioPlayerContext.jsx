import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useApp } from './AppContext';
import { getLessonAudioUrl } from '../config/streamConfig';
import { getLocalAudioUriIfExists } from '../utils/offlineStorage';

// Android lock-screen controls require the AudioControlsService declared via app.json's
// expo-audio config plugin, which is only compiled into development/production builds (not Expo Go).
const supportsLockScreenControls = () =>
  Platform.OS === 'ios' || (Platform.OS === 'android' && !isRunningInExpoGo());

const AudioPlayerContext = createContext(null);

export const AudioPlayerProvider = ({ children }) => {
  const {
    savePlaybackPosition,
    playbackPositions,
    recordPlayHistory,
    lessons,
    fatwas,
    addListeningMinutes,
    markLessonComplete,
    completedLessonIds,
    downloadedFileMap,
    isOffline,
    language,
  } = useApp();

  const [currentLesson, setCurrentLesson] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [speed, setSpeed] = useState(1.0);
  const [autoPlayNext, setAutoPlayNext] = useState(true);
  const [sleepTimerRemaining, setSleepTimerRemaining] = useState(null);
  const [isFullPlayerVisible, setIsFullPlayerVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [audioError, setAudioError] = useState(null);
  const [isPlayingOfflineFile, setIsPlayingOfflineFile] = useState(false);

  const playerRef = useRef(null);
  const statusSubRef = useRef(null);
  const sleepTimerRef = useRef(null);
  const currentLessonRef = useRef(null);
  const positionSecRef = useRef(0);
  const durationSecRef = useRef(0);
  const seekingHoldUntilRef = useRef(0);
  const seekTargetRef = useRef(null);
  const pendingSeekSecRef = useRef(null);
  const isTrackLoadedRef = useRef(false);
  const listeningSecondsAccumulatorRef = useRef(0);
  const lastAccrualSecondRef = useRef(-1);
  const lastSavedSecondRef = useRef(-1);
  const didFinishCurrentTrackRef = useRef(false);
  const playNextPartRef = useRef(() => { });
  const audioModeReadyRef = useRef(Promise.resolve());

  // Keep latest state in refs to avoid recreating playLesson on every tick/progress update
  const playbackPositionsRef = useRef(playbackPositions);
  const completedLessonIdsRef = useRef(completedLessonIds);
  const downloadedFileMapRef = useRef(downloadedFileMap);
  const isOfflineRef = useRef(isOffline);
  const autoPlayNextRef = useRef(autoPlayNext);
  const speedRef = useRef(speed);
  const lessonsRef = useRef(lessons);
  const fatwasRef = useRef(fatwas);
  const languageRef = useRef(language);

  useEffect(() => { playbackPositionsRef.current = playbackPositions; }, [playbackPositions]);
  useEffect(() => { completedLessonIdsRef.current = completedLessonIds; }, [completedLessonIds]);
  useEffect(() => { downloadedFileMapRef.current = downloadedFileMap; }, [downloadedFileMap]);
  useEffect(() => { isOfflineRef.current = isOffline; }, [isOffline]);
  useEffect(() => { autoPlayNextRef.current = autoPlayNext; }, [autoPlayNext]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { lessonsRef.current = lessons; }, [lessons]);
  useEffect(() => { fatwasRef.current = fatwas; }, [fatwas]);
  useEffect(() => { languageRef.current = language; }, [language]);

  useEffect(() => {
    currentLessonRef.current = currentLesson;
  }, [currentLesson]);

  useEffect(() => {
    positionSecRef.current = positionSec;
  }, [positionSec]);

  useEffect(() => {
    durationSecRef.current = durationSec;
  }, [durationSec]);

  // Configure background audio & exclusive focus before any playback starts
  useEffect(() => {
    const configure = async () => {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: true,
          interruptionMode: 'doNotMix',
          allowsRecording: false,
        });
      } catch (_err) {
        try {
          await setAudioModeAsync({ playsInSilentMode: true });
        } catch {
          // ignore on unsupported platforms
        }
      }
    };
    audioModeReadyRef.current = configure();
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (_nextState) => {
      // Background playback remains active via audio mode and lock screen controls
    });
    return () => {
      subscription.remove();
    };
  }, []);

  const cleanupNativePlayer = useCallback(() => {
    if (statusSubRef.current) {
      try {
        statusSubRef.current.remove();
      } catch {
        // ignore
      }
      statusSubRef.current = null;
    }
    if (playerRef.current) {
      try {
        if (
          supportsLockScreenControls() &&
          typeof playerRef.current.clearLockScreenControls === 'function'
        ) {
          playerRef.current.clearLockScreenControls();
        }
        playerRef.current.pause();
        if (typeof playerRef.current.remove === 'function') {
          playerRef.current.remove();
        } else if (typeof playerRef.current.release === 'function') {
          playerRef.current.release();
        }
      } catch {
        // ignore
      }
      playerRef.current = null;
    }
  }, []);

  const pauseAudio = useCallback(() => {
    if (playerRef.current) {
      try {
        playerRef.current.pause();
      } catch {
        // ignore
      }
    }
    setIsPlaying(false);
  }, []);

  /**
   * Stops playback, saves the current position, clears lock-screen controls,
   * and dismisses both the mini player and full player modal.
   */
  const closePlayer = useCallback(() => {
    if (currentLessonRef.current && positionSecRef.current > 0) {
      savePlaybackPosition(currentLessonRef.current.id, Math.floor(positionSecRef.current));
    }
    cleanupNativePlayer();
    isTrackLoadedRef.current = false;
    pendingSeekSecRef.current = null;
    seekTargetRef.current = null;
    seekingHoldUntilRef.current = 0;
    didFinishCurrentTrackRef.current = false;
    currentLessonRef.current = null;
    positionSecRef.current = 0;
    durationSecRef.current = 0;
    setIsPlaying(false);
    setIsLoading(false);
    setAudioError(null);
    setPositionSec(0);
    setDurationSec(0);
    setIsFullPlayerVisible(false);
    setSleepTimerRemaining(null);
    setCurrentLesson(null);
  }, [cleanupNativePlayer, savePlaybackPosition]);

  const playLesson = useCallback(
    async (lesson, initialSeekSec = null) => {
      if (!lesson) return;
      setIsLoading(true);
      setAudioError(null);
      setCurrentLesson(lesson);
      currentLessonRef.current = lesson;
      lastAccrualSecondRef.current = -1;
      lastSavedSecondRef.current = -1;
      didFinishCurrentTrackRef.current = false;
      recordPlayHistory(lesson);

      const savedPos = playbackPositionsRef.current?.[lesson.id] || 0;
      const initialPos = initialSeekSec !== null ? initialSeekSec : savedPos;

      isTrackLoadedRef.current = false;
      pendingSeekSecRef.current = initialPos > 0 ? initialPos : null;
      seekTargetRef.current = initialPos > 0 ? initialPos : null;
      seekingHoldUntilRef.current = initialPos > 0 ? Date.now() + 2500 : 0;

      setPositionSec(initialPos);
      positionSecRef.current = initialPos;
      const estDur = lesson.duration_sec || 1800;
      setDurationSec(estDur);
      durationSecRef.current = estDur;

      // Local-first offline check
      const localUri = downloadedFileMapRef.current?.[lesson.id] || getLocalAudioUriIfExists(lesson);
      const audioUrl = localUri || getLessonAudioUrl(lesson);
      setIsPlayingOfflineFile(Boolean(localUri));

      cleanupNativePlayer();

      if (!localUri && isOfflineRef.current) {
        const msg =
          languageRef.current === 'ar'
            ? 'أنت غير متصل بالإنترنت: قم بتنزيل الدرس أولاً أو تحقق من الاتصال.'
            : languageRef.current === 'am'
              ? 'ከመስመር ውጭ (Offline): ይህንን ደርስ ለማዳመጥ መጀመሪያ ያውርዱ ወይም ኢንተርኔት ያብሩ።'
              : 'Offline Mode: Connect or download this lesson first to listen offline.';
        setAudioError(msg);
        setIsPlaying(false);
        setIsLoading(false);
        return;
      }

      if (!audioUrl) {
        setAudioError('Audio source is not available for this entry.');
        setIsPlaying(false);
        setIsLoading(false);
        return;
      }

      try {
        await audioModeReadyRef.current;

        const player = createAudioPlayer(audioUrl, {
          updateInterval: 500,
          keepAudioSessionActive: true,
        });
        playerRef.current = player;

        // Register Lock Screen controls where native AudioControlsService / MediaSession is available
        if (supportsLockScreenControls()) {
          try {
            if (typeof player.setActiveForLockScreen === 'function') {
              player.setActiveForLockScreen(
                true,
                {
                  title: lesson.title_am || lesson.title_ar || lesson.title_en || 'Islamic Lesson',
                  artist: lesson.speaker || 'Shaykh Abdulhamid Al-Latamiyy',
                  albumTitle: lesson.book_title || 'Shaykh Latamo Lessons (@abdulham)',
                },
                {
                  showSeekBackward: true,
                  showSeekForward: true,
                }
              );
            }
          } catch {
            // Ignore lockscreen control registration failures on unsupported runtimes
          }
        }

        const sub = player.addListener('playbackStatusUpdate', (status) => {
          if (!status) return;

          if (status.error) {
            setAudioError(status.error);
            setIsPlaying(false);
            setIsLoading(false);
            return;
          }

          if (status.isLoaded || status.playing) {
            setIsLoading(false);
            if (!isTrackLoadedRef.current) {
              isTrackLoadedRef.current = true;
              if (pendingSeekSecRef.current !== null && pendingSeekSecRef.current > 0) {
                const target = pendingSeekSecRef.current;
                pendingSeekSecRef.current = null;
                seekingHoldUntilRef.current = Date.now() + 2500;
                seekTargetRef.current = target;
                Promise.resolve(player.seekTo(target)).catch(() => {});
              }
            }
          }

          if (status.duration && status.duration > 0) {
            const dur = Math.floor(status.duration);
            durationSecRef.current = dur;
            setDurationSec(dur);
          }

          if (status.currentTime !== undefined && !isNaN(status.currentTime)) {
            const cur = Math.floor(status.currentTime);
            const isWithinSeekHold = Date.now() < seekingHoldUntilRef.current;
            const target = seekTargetRef.current;
            const isStalePreSeekTick = isWithinSeekHold && target !== null && Math.abs(cur - target) > 3;

            // Prevent stale pre-seek status ticks from snapping the progress bar back
            if (!isStalePreSeekTick) {
              if (target !== null && Math.abs(cur - target) <= 3) {
                seekingHoldUntilRef.current = 0;
                seekTargetRef.current = null;
              }
              positionSecRef.current = cur;
              setPositionSec(cur);

              if (cur > 0 && cur % 5 === 0 && cur !== lastSavedSecondRef.current && currentLessonRef.current) {
                lastSavedSecondRef.current = cur;
                savePlaybackPosition(currentLessonRef.current.id, cur);
              }

              if (cur !== lastAccrualSecondRef.current) {
                lastAccrualSecondRef.current = cur;
                listeningSecondsAccumulatorRef.current += 1;
                if (listeningSecondsAccumulatorRef.current >= 60) {
                  listeningSecondsAccumulatorRef.current = 0;
                  addListeningMinutes(1);
                }
              }

              const totalDur = status.duration || currentLessonRef.current?.duration_sec || 0;
              if (totalDur > 60 && cur >= Math.floor(totalDur * 0.9)) {
                const cid = currentLessonRef.current?.id;
                if (cid && !completedLessonIdsRef.current?.has(cid)) {
                  markLessonComplete(cid);
                }
              }
            }
          }

          if (status.playing !== undefined) {
            setIsPlaying(status.playing);
          }

          const hasEnded = status.didJustFinish === true || status.playbackState === 'ended';
          if (hasEnded && !didFinishCurrentTrackRef.current) {
            didFinishCurrentTrackRef.current = true;
            setIsPlaying(false);
            setIsLoading(false);
            if (currentLessonRef.current) {
              markLessonComplete(currentLessonRef.current.id);
              savePlaybackPosition(currentLessonRef.current.id, 0);
            }
            if (autoPlayNextRef.current) {
              setTimeout(() => playNextPartRef.current(), 600);
            }
          }
        });
        statusSubRef.current = sub;

        if (initialPos > 0) {
          try {
            await player.seekTo(initialPos);
          } catch {
            // ignore seek error before initial load
          }
        }

        const currentSpeed = speedRef.current;
        if (currentSpeed !== 1.0) {
          try {
            if (typeof player.setPlaybackRate === 'function') {
              player.setPlaybackRate(currentSpeed);
            } else {
              player.playbackRate = currentSpeed;
            }
          } catch {
            // ignore speed error
          }
        }

        player.play();
        setIsPlaying(true);
      } catch (err) {
        console.warn('Native expo-audio error:', err);
        setAudioError(
          localUri
            ? err?.message || 'Could not play downloaded audio file'
            : 'Audio stream unavailable right now. Connect to the server or download the lesson for offline use.'
        );
        setIsPlaying(false);
        setIsLoading(false);
      }
    },
    [cleanupNativePlayer, recordPlayHistory, savePlaybackPosition, addListeningMinutes, markLessonComplete]
  );

  const normalizeFatwaAsLesson = (f) => ({
    id: f.id,
    categoryId: 'cat_fiqh',
    title_am: f.question_am,
    title_ar: f.question_ar,
    title_en: f.question_en,
    speaker: f.scholar || 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
    audio_url: f.answer_audio_url,
    telegram_msg_id: f.audio_msg_id || f.telegram_msg_id,
    duration_sec: f.duration_sec || 300,
    size_mb: f.size_mb || 2.0,
    matn_text: f.matn_text || f.answer_am,
    published_at: f.published_at,
  });

  const playNextPart = useCallback(() => {
    const active = currentLessonRef.current;
    if (!active) return;

    if (String(active.id || '').startsWith('fat_')) {
      const audioFatwas = (fatwasRef.current || []).filter((f) => f.answer_audio_url);
      const idx = audioFatwas.findIndex((f) => f.id === active.id);
      if (idx !== -1 && idx < audioFatwas.length - 1) {
        playLesson(normalizeFatwaAsLesson(audioFatwas[idx + 1]), 0);
      }
      return;
    }

    const allLessons = lessonsRef.current || [];
    if (active.seriesId) {
      const seriesLessons = allLessons
        .filter((l) => l.seriesId === active.seriesId)
        .sort((a, b) => (a.part || 0) - (b.part || 0));
      const currentIndex = seriesLessons.findIndex((l) => l.id === active.id);
      if (currentIndex !== -1 && currentIndex < seriesLessons.length - 1) {
        playLesson(seriesLessons[currentIndex + 1], 0);
        return;
      }
    }

    const sameCategory = active.categoryId
      ? allLessons.filter((l) => l.categoryId === active.categoryId)
      : allLessons;
    const curIdx = sameCategory.findIndex((l) => l.id === active.id);
    if (curIdx !== -1 && curIdx < sameCategory.length - 1) {
      playLesson(sameCategory[curIdx + 1], 0);
    }
  }, [playLesson]);

  useEffect(() => {
    playNextPartRef.current = playNextPart;
  }, [playNextPart]);

  const playPreviousPart = useCallback(() => {
    const active = currentLessonRef.current;
    if (!active) return;

    if (String(active.id || '').startsWith('fat_')) {
      const audioFatwas = (fatwasRef.current || []).filter((f) => f.answer_audio_url);
      const idx = audioFatwas.findIndex((f) => f.id === active.id);
      if (idx > 0) {
        playLesson(normalizeFatwaAsLesson(audioFatwas[idx - 1]), 0);
      }
      return;
    }

    const allLessons = lessonsRef.current || [];
    if (active.seriesId) {
      const seriesLessons = allLessons
        .filter((l) => l.seriesId === active.seriesId)
        .sort((a, b) => (a.part || 0) - (b.part || 0));
      const currentIndex = seriesLessons.findIndex((l) => l.id === active.id);
      if (currentIndex > 0) {
        playLesson(seriesLessons[currentIndex - 1], 0);
        return;
      }
    }

    const sameCategory = active.categoryId
      ? allLessons.filter((l) => l.categoryId === active.categoryId)
      : allLessons;
    const curIdx = sameCategory.findIndex((l) => l.id === active.id);
    if (curIdx > 0) {
      playLesson(sameCategory[curIdx - 1], 0);
    }
  }, [playLesson]);

  // Sleep timer ticker
  useEffect(() => {
    if (sleepTimerRemaining !== null && sleepTimerRemaining > 0 && isPlaying) {
      sleepTimerRef.current = setTimeout(() => {
        setSleepTimerRemaining((prev) => {
          if (prev <= 1) {
            pauseAudio();
            return null;
          }
          return prev - 1;
        });
      }, 60000);
    } else if (sleepTimerRef.current) {
      clearTimeout(sleepTimerRef.current);
    }

    return () => {
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    };
  }, [sleepTimerRemaining, isPlaying, pauseAudio]);

  // Clean up native player on unmount
  useEffect(() => {
    return () => {
      cleanupNativePlayer();
    };
  }, [cleanupNativePlayer]);

  const togglePlayPause = () => {
    if (!currentLesson) return;
    if (audioError && !playerRef.current) {
      playLesson(currentLesson, positionSec);
      return;
    }
    if (playerRef.current) {
      try {
        if (isPlaying) {
          playerRef.current.pause();
          setIsPlaying(false);
        } else {
          didFinishCurrentTrackRef.current = false;
          playerRef.current.play();
          setIsPlaying(true);
        }
        return;
      } catch (e) {
        console.warn('togglePlayPause error:', e);
      }
    }
    setIsPlaying((prev) => !prev);
  };

  const seekTo = useCallback(
    (targetSec) => {
      const maxDur = durationSecRef.current || currentLessonRef.current?.duration_sec || 7200;
      const clamped = Math.max(0, Math.min(Math.round(targetSec), maxDur));
      didFinishCurrentTrackRef.current = false;
      seekingHoldUntilRef.current = Date.now() + 2500;
      seekTargetRef.current = clamped;
      setPositionSec(clamped);
      positionSecRef.current = clamped;

      if (playerRef.current) {
        if (!isTrackLoadedRef.current) {
          pendingSeekSecRef.current = clamped;
        }
        try {
          Promise.resolve(playerRef.current.seekTo(clamped)).catch(() => {});
        } catch {
          // ignore seek error
        }
      } else {
        pendingSeekSecRef.current = clamped;
      }
      if (currentLessonRef.current) {
        savePlaybackPosition(currentLessonRef.current.id, clamped);
      }
    },
    [savePlaybackPosition]
  );

  const skipBy = useCallback(
    (deltaSec) => {
      seekTo(positionSecRef.current + deltaSec);
    },
    [seekTo]
  );

  const changeSpeed = (newSpeed) => {
    setSpeed(newSpeed);
    if (playerRef.current) {
      try {
        if (typeof playerRef.current.setPlaybackRate === 'function') {
          playerRef.current.setPlaybackRate(newSpeed);
        } else {
          playerRef.current.playbackRate = newSpeed;
        }
      } catch {
        // ignore speed error
      }
    }
  };

  const setSleepTimer = (minutes) => {
    setSleepTimerRemaining(minutes);
  };

  const openInTelegram = () => {
    if (!currentLesson) return;
    const msgId = currentLesson.telegram_msg_id || String(currentLesson.id || '').replace(/^(les_|fat_)/, '');
    const tgUrl = currentLesson.telegram_url || `https://t.me/abdulham/${msgId || ''}`;
    Linking.openURL(tgUrl).catch((err) => console.log('Telegram open error:', err));
  };

  const value = {
    currentLesson,
    isPlaying,
    isLoading,
    positionSec,
    durationSec,
    speed,
    audioError,
    isPlayingOfflineFile,
    autoPlayNext,
    setAutoPlayNext,
    sleepTimerRemaining,
    isFullPlayerVisible,
    setIsFullPlayerVisible,
    playLesson,
    playNextPart,
    playPreviousPart,
    togglePlayPause,
    pauseAudio,
    closePlayer,
    seekTo,
    skipBy,
    changeSpeed,
    setSleepTimer,
    openInTelegram,
  };

  return <AudioPlayerContext.Provider value={value}>{children}</AudioPlayerContext.Provider>;
};

export const useAudioPlayer = () => useContext(AudioPlayerContext);

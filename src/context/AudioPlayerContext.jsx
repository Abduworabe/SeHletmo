import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { AppState, Linking } from 'react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useApp } from './AppContext';
import { getLessonAudioUrl } from '../config/streamConfig';
import { getLocalAudioUriIfExists } from '../utils/offlineStorage';

const AudioPlayerContext = createContext(null);

export const AudioPlayerProvider = ({ children }) => {
  const {
    savePlaybackPosition,
    playbackPositions,
    recordPlayHistory,
    lessons,
    addListeningMinutes,
    markLessonComplete,
    completedLessonIds,
    downloadedFileMap,
    isOffline,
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
  const playbackTimerRef = useRef(null);
  const sleepTimerRef = useRef(null);
  const currentLessonRef = useRef(null);
  const positionSecRef = useRef(0);
  const listeningSecondsAccumulatorRef = useRef(0);
  const lastAccrualSecondRef = useRef(-1);
  const playNextPartRef = useRef(() => {});

  useEffect(() => {
    currentLessonRef.current = currentLesson;
  }, [currentLesson]);

  useEffect(() => {
    positionSecRef.current = positionSec;
  }, [positionSec]);

  // Initialize audio session mode on launch
  useEffect(() => {
    (async () => {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
        });
      } catch (_err) {
        // Fallback if platform does not support
      }
    })();
  }, []);

  // Handle app background/foreground state
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (_nextState) => {
      // Keep audio running smoothly
    });
    return () => {
      subscription.remove();
    };
  }, []);

  const pauseAudio = useCallback(() => {
    if (playerRef.current) {
      try {
        playerRef.current.pause();
      } catch (_e) {
        // ignore
      }
    }
    setIsPlaying(false);
  }, []);

  const playLesson = useCallback(async (lesson, initialSeekSec = null) => {
    if (!lesson) return;
    setIsLoading(true);
    setAudioError(null);
    setCurrentLesson(lesson);
    currentLessonRef.current = lesson;
    lastAccrualSecondRef.current = -1;
    recordPlayHistory(lesson);

    const initialPos =
      initialSeekSec !== null ? initialSeekSec : playbackPositions[lesson.id] || 0;

    setPositionSec(initialPos);
    positionSecRef.current = initialPos;
    setDurationSec(lesson.duration_sec || 2400);

    // Prefer genuine locally downloaded offline audio file first
    const localUri = downloadedFileMap?.[lesson.id] || getLocalAudioUriIfExists(lesson);
    const audioUrl = localUri || getLessonAudioUrl(lesson);
    setIsPlayingOfflineFile(Boolean(localUri));

    // Stop and clean previous native player
    if (playerRef.current) {
      try {
        if (statusSubRef.current) {
          statusSubRef.current.remove();
          statusSubRef.current = null;
        }
        playerRef.current.pause();
        if (typeof playerRef.current.remove === 'function') {
          playerRef.current.remove();
        } else if (typeof playerRef.current.release === 'function') {
          playerRef.current.release();
        }
      } catch (_e) {
        // ignore
      }
      playerRef.current = null;
    }

    if (!localUri && isOffline) {
      setAudioError('ከመስመር ውጭ (Offline): ይህንን ደርስ ለማዳመጥ መጀመሪያ ያውርዱ ወይም ኢንተርኔት ያብሩ።');
      setIsPlaying(false);
      setIsLoading(false);
      return;
    }

    try {
      // Create native audio player using expo-audio for audible sound (offline file or remote stream)
      const player = createAudioPlayer(audioUrl);
      playerRef.current = player;

      const sub = player.addListener('playbackStatusUpdate', (status) => {
        if (status.currentTime !== undefined && !isNaN(status.currentTime)) {
          const cur = Math.floor(status.currentTime);
          positionSecRef.current = cur;
          setPositionSec(cur);

          if (cur > 0 && cur % 5 === 0 && currentLessonRef.current) {
            savePlaybackPosition(currentLessonRef.current.id, cur);
          }

          // Accumulate exact real listening seconds (once per unique second)
          if (cur !== lastAccrualSecondRef.current) {
            lastAccrualSecondRef.current = cur;
            listeningSecondsAccumulatorRef.current += 1;
            if (listeningSecondsAccumulatorRef.current >= 60) {
              listeningSecondsAccumulatorRef.current = 0;
              addListeningMinutes(1);
            }
          }

          // Auto-mark complete at 90% of duration
          if (status.duration && status.duration > 60 && cur >= Math.floor(status.duration * 0.9)) {
            if (currentLessonRef.current && !completedLessonIds.has(currentLessonRef.current.id)) {
              markLessonComplete(currentLessonRef.current.id);
            }
          }
        }

        if (status.duration && status.duration > 0) {
          setDurationSec(Math.floor(status.duration));
        }

        if (status.playing !== undefined) {
          setIsPlaying(status.playing);
        }

        if (
          status.playbackState === 'ended' ||
          (status.duration > 0 && status.currentTime >= status.duration - 0.5)
        ) {
          setIsPlaying(false);
          if (currentLessonRef.current) {
            markLessonComplete(currentLessonRef.current.id);
          }
          if (autoPlayNext) {
            setTimeout(() => playNextPartRef.current(), 500);
          }
        }
      });
      statusSubRef.current = sub;

      if (initialPos > 0) {
        try {
          await player.seekTo(initialPos);
        } catch (_e) {
          // ignore initial seek error
        }
      }

      if (speed !== 1.0) {
        try {
          if (typeof player.setPlaybackRate === 'function') {
            player.setPlaybackRate(speed);
          } else {
            player.playbackRate = speed;
          }
        } catch (_e) {
          // ignore speed error
        }
      }

      player.play();
      setIsPlaying(true);
      setIsLoading(false);
    } catch (err) {
      console.warn('Native expo-audio error:', err);
      setAudioError(
        localUri
          ? err?.message || 'Could not play offline audio file'
          : 'Audio stream unavailable offline. Download the lesson first or check connection.'
      );
      setIsPlaying(false);
      setIsLoading(false);
    }
  }, [
    playbackPositions,
    recordPlayHistory,
    savePlaybackPosition,
    addListeningMinutes,
    markLessonComplete,
    completedLessonIds,
    downloadedFileMap,
    isOffline,
    autoPlayNext,
    speed,
  ]);

  const playNextPart = useCallback(() => {
    const active = currentLessonRef.current;
    if (!active) return;
    const allLessons = lessons || [];
    if (active.seriesId) {
      const seriesLessons = allLessons
        .filter((l) => l.seriesId === active.seriesId)
        .sort((a, b) => (a.part || 0) - (b.part || 0));
      const currentIndex = seriesLessons.findIndex((l) => l.id === active.id);
      if (currentIndex !== -1 && currentIndex < seriesLessons.length - 1) {
        playLesson(seriesLessons[currentIndex + 1]);
        return;
      }
    }
    const curIdx = allLessons.findIndex((l) => l.id === active.id);
    if (curIdx !== -1 && curIdx < allLessons.length - 1) {
      playLesson(allLessons[curIdx + 1]);
    }
  }, [lessons, playLesson]);

  useEffect(() => {
    playNextPartRef.current = playNextPart;
  }, [playNextPart]);

  const playPreviousPart = useCallback(() => {
    const active = currentLessonRef.current;
    if (!active) return;
    const allLessons = lessons || [];
    if (active.seriesId) {
      const seriesLessons = allLessons
        .filter((l) => l.seriesId === active.seriesId)
        .sort((a, b) => (a.part || 0) - (b.part || 0));
      const currentIndex = seriesLessons.findIndex((l) => l.id === active.id);
      if (currentIndex > 0) {
        playLesson(seriesLessons[currentIndex - 1]);
        return;
      }
    }
    const curIdx = allLessons.findIndex((l) => l.id === active.id);
    if (curIdx > 0) {
      playLesson(allLessons[curIdx - 1]);
    }
  }, [lessons, playLesson]);

  // Fallback ticker only when native player is not active
  useEffect(() => {
    if (isPlaying && currentLesson && !playerRef.current) {
      const intervalMs = Math.floor(1000 / speed);
      playbackTimerRef.current = setInterval(() => {
        const next = positionSecRef.current + 1;
        positionSecRef.current = next;
        setPositionSec(next);

        if (next % 5 === 0 && currentLessonRef.current) {
          savePlaybackPosition(currentLessonRef.current.id, next);
        }

        // Track real listening time
        listeningSecondsAccumulatorRef.current += 1;
        if (listeningSecondsAccumulatorRef.current >= 60) {
          listeningSecondsAccumulatorRef.current = 0;
          addListeningMinutes(1);
        }

        // Auto-complete at 90%
        if (durationSec > 60 && next >= Math.floor(durationSec * 0.9)) {
          if (currentLessonRef.current && !completedLessonIds.has(currentLessonRef.current.id)) {
            markLessonComplete(currentLessonRef.current.id);
          }
        }

        if (durationSec > 0 && next >= durationSec) {
          setIsPlaying(false);
          if (currentLessonRef.current) {
            markLessonComplete(currentLessonRef.current.id);
          }
          if (autoPlayNext) {
            setTimeout(() => playNextPartRef.current(), 500);
          }
        }
      }, intervalMs);
    } else if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
    }

    return () => {
      if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
    };
  }, [
    isPlaying,
    currentLesson,
    speed,
    durationSec,
    autoPlayNext,
    completedLessonIds,
    savePlaybackPosition,
    addListeningMinutes,
    markLessonComplete,
  ]);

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
      if (statusSubRef.current) {
        try {
          statusSubRef.current.remove();
        } catch (_e) {
          // ignore
        }
      }
      if (playerRef.current) {
        try {
          if (typeof playerRef.current.remove === 'function') {
            playerRef.current.remove();
          } else if (typeof playerRef.current.release === 'function') {
            playerRef.current.release();
          }
        } catch (_e) {
          // ignore
        }
      }
    };
  }, []);

  const togglePlayPause = () => {
    if (!currentLesson) return;
    if (playerRef.current) {
      try {
        if (isPlaying) {
          playerRef.current.pause();
          setIsPlaying(false);
        } else {
          playerRef.current.play();
          setIsPlaying(true);
        }
        return;
      } catch (_e) {
        console.warn('togglePlayPause error:', _e);
      }
    }
    setIsPlaying((prev) => !prev);
  };

  const seekTo = (targetSec) => {
    const clamped = Math.max(0, Math.min(targetSec, durationSec || 7200));
    setPositionSec(clamped);
    positionSecRef.current = clamped;
    if (playerRef.current) {
      try {
        playerRef.current.seekTo(clamped);
      } catch (_e) {
        // ignore seek error
      }
    }
    if (currentLesson) {
      savePlaybackPosition(currentLesson.id, clamped);
    }
  };

  const skipBy = (deltaSec) => {
    seekTo(positionSec + deltaSec);
  };

  const changeSpeed = (newSpeed) => {
    setSpeed(newSpeed);
    if (playerRef.current) {
      try {
        if (typeof playerRef.current.setPlaybackRate === 'function') {
          playerRef.current.setPlaybackRate(newSpeed);
        } else {
          playerRef.current.playbackRate = newSpeed;
        }
      } catch (_e) {
        // ignore speed error
      }
    }
  };

  const setSleepTimer = (minutes) => {
    setSleepTimerRemaining(minutes);
  };

  const openInTelegram = () => {
    if (!currentLesson) return;
    const msgId = currentLesson.telegram_msg_id || currentLesson.id?.replace('les_', '');
    const tgUrl = `https://t.me/abdulham/${msgId || ''}`;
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
    seekTo,
    skipBy,
    changeSpeed,
    setSleepTimer,
    openInTelegram,
  };

  return <AudioPlayerContext.Provider value={value}>{children}</AudioPlayerContext.Provider>;
};

export const useAudioPlayer = () => useContext(AudioPlayerContext);

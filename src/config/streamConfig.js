/**
 * Audio & PDF Streaming Configuration
 *
 * Dynamically resolves the active development host from Metro's scriptURL so the app
 * connects cleanly across LAN IP changes, emulators (10.0.2.2), simulators (localhost),
 * or production worker proxies.
 */

import { NativeModules, Platform } from 'react-native';

const FALLBACK_LAN_HOST = '10.144.58.157';
const PROXY_PORT = 8000;

export const DEFAULT_PROXY_PRESETS = [
  { id: 'hotspot', label: 'Hotspot (192.168.137.1)', origin: 'http://192.168.137.1:8000' },
  { id: 'lan', label: 'Wi-Fi LAN (10.144.58.157)', origin: 'http://10.144.58.157:8000' },
];

let customProxyOrigin = '';

export function normalizeProxyOrigin(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `http://${trimmed}`;
  }
  trimmed = trimmed.replace(/\/stream\/?$/i, '').replace(/\/+$/, '');
  return trimmed;
}

export function setCustomProxyOrigin(rawUrl) {
  customProxyOrigin = normalizeProxyOrigin(rawUrl);
  return customProxyOrigin;
}

export function getCustomProxyOrigin() {
  return customProxyOrigin;
}

export const STREAM_CONFIG = {
  LOCAL_PROXY_URL: `http://${FALLBACK_LAN_HOST}:${PROXY_PORT}/stream`,
  PRODUCTION_PROXY_URL: 'https://telegram-audio-stream.workers.dev/stream',
  // Active mode: 'local' for local dev proxy, 'production' for Cloudflare Worker, 'direct' for direct fallback
  ACTIVE_MODE: 'local',
  CHANNEL: 'abdulham',
};

/**
 * Extracts the active host IP/hostname that Metro bundler is running on.
 */
export function getDynamicProxyHost() {
  try {
    const scriptUrl = NativeModules?.SourceCode?.getConstants?.()?.scriptURL || NativeModules?.SourceCode?.scriptURL;
    if (typeof scriptUrl === 'string' && scriptUrl.startsWith('http')) {
      const match = scriptUrl.match(/^https?:\/\/([^/:]+)(?::\d+)?/);
      if (match && match[1]) {
        const host = match[1];
        if ((host === 'localhost' || host === '127.0.0.1') && Platform.OS === 'android') {
          return '10.0.2.2';
        }
        return host;
      }
    }
  } catch {
    // fallback below
  }
  if (Platform.OS === 'web') {
    return 'localhost';
  }
  return FALLBACK_LAN_HOST;
}

export function getProxyOrigin() {
  if (customProxyOrigin) {
    return customProxyOrigin;
  }
  if (STREAM_CONFIG.ACTIVE_MODE === 'production') {
    return STREAM_CONFIG.PRODUCTION_PROXY_URL.replace(/\/stream\/?$/, '');
  }
  return `http://${getDynamicProxyHost()}:${PROXY_PORT}`;
}

/**
 * Rewrites hardcoded static local proxy origins (e.g. from generated JSON catalog)
 * to the currently active reachable proxy host/origin.
 */
export function resolveMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  if (rawUrl.startsWith('file://') || rawUrl.startsWith('content://')) {
    return rawUrl;
  }
  const activeOrigin = getProxyOrigin();
  const localMatch = rawUrl.match(/^https?:\/\/(?:\d{1,3}(?:\.\d{1,3}){3}|localhost|127\.0\.0\.1|10\.0\.2\.2):\d{2,5}(\/.*)$/i);
  if (localMatch && localMatch[1]) {
    return `${activeOrigin}${localMatch[1]}`;
  }
  return rawUrl;
}

export const getLessonAudioUrl = (lesson) => {
  if (!lesson) return '';
  const msgId = lesson.telegram_msg_id || (lesson.id ? String(lesson.id).replace(/^(les_|fat_)/, '') : null);

  if (lesson.answer_audio_url) {
    return resolveMediaUrl(lesson.answer_audio_url);
  }

  if (STREAM_CONFIG.ACTIVE_MODE === 'local' && msgId) {
    return `${getProxyOrigin()}/stream?msg_id=${msgId}`;
  }

  if (STREAM_CONFIG.ACTIVE_MODE === 'production' && msgId) {
    return `${STREAM_CONFIG.PRODUCTION_PROXY_URL}?msg_id=${msgId}`;
  }

  return resolveMediaUrl(lesson.audio_url) || `https://t.me/${STREAM_CONFIG.CHANNEL}/${msgId}`;
};

export const getPdfUrl = (pdfUrlOrItem, fallbackMsgId = null) => {
  const raw = typeof pdfUrlOrItem === 'string' ? pdfUrlOrItem : (pdfUrlOrItem?.pdf_url || pdfUrlOrItem?.book_pdf_url);
  if (raw) return resolveMediaUrl(raw);
  if (fallbackMsgId) return `${getProxyOrigin()}/pdf?msg_id=${fallbackMsgId}`;
  return '';
};

export const getSyncApiUrl = (latestKnownMsgId = 0) => {
  return `${getProxyOrigin()}/api/sync?last_id=${latestKnownMsgId}`;
};

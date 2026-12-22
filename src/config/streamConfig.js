/**
 * Audio & PDF Streaming Configuration
 *
 * Dynamically resolves the active development host from Metro's scriptURL so the app
 * connects cleanly across LAN IP changes, emulators (10.0.2.2), simulators (localhost),
 * or production worker proxies.
 */

import { NativeModules, Platform } from 'react-native';
import appConfig from '../../app.json';
import mediaConfig from '../../media_config.json';
import mediaFilesMap from '../data/mediaFilesMap.json';

const FALLBACK_LAN_HOST = '10.144.58.157';
const HOTSPOT_HOST = '192.168.137.1';
const PROXY_PORT = 8000;
const GITHUB_REPO = appConfig?.expo?.extra?.githubRepo || 'Abduworabe/SeHletmo';
const REMOTE_MEDIA_CONFIG_URL = `https://raw.githubusercontent.com/${GITHUB_REPO}/main/media_config.json`;
const REMOTE_CATALOG_UPDATES_URL = `https://raw.githubusercontent.com/${GITHUB_REPO}/main/catalog_updates.json`;

export function getRemoteCatalogUpdatesUrl() {
  return REMOTE_CATALOG_UPDATES_URL;
}

let dynamicMediaFilesMap = { ...(mediaFilesMap || {}) };

export function mergeDynamicMediaFilesMap(extraMap) {
  if (!extraMap || typeof extraMap !== 'object') return;
  dynamicMediaFilesMap = { ...dynamicMediaFilesMap, ...extraMap };
}

export const DEFAULT_PROXY_PRESETS = [
  { id: 'hotspot', label: 'Hotspot (192.168.137.1)', origin: `http://${HOTSPOT_HOST}:${PROXY_PORT}` },
  { id: 'lan', label: 'Wi-Fi LAN (10.144.58.157)', origin: `http://${FALLBACK_LAN_HOST}:${PROXY_PORT}` },
];

let customProxyOrigin = '';
let resolvedProxyOrigin = '';
let remoteCdnBaseUrl = '';
let remoteProxyBaseUrl = '';
let remoteVerifyWorkerUrl = '';
let remoteVerifyChannelUsername = 'UmmahTechEthiopia';
let remoteVerifyBotUsername = 'UmmahTechEthiopiaBot';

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

remoteCdnBaseUrl = normalizeProxyOrigin(mediaConfig?.cdnBaseUrl || '');
remoteProxyBaseUrl = normalizeProxyOrigin(mediaConfig?.proxyBaseUrl || '');
remoteVerifyWorkerUrl = normalizeProxyOrigin(mediaConfig?.verifyWorkerUrl || '');
remoteVerifyChannelUsername =
  String(mediaConfig?.verifyChannelUsername || 'UmmahTechEthiopia')
    .trim()
    .replace(/^@/, '') || 'UmmahTechEthiopia';
remoteVerifyBotUsername =
  String(mediaConfig?.verifyBotUsername || 'UmmahTechEthiopiaBot')
    .trim()
    .replace(/^@/, '') || 'UmmahTechEthiopiaBot';

export function getVerifyConfig() {
  return {
    verifyWorkerUrl: remoteVerifyWorkerUrl,
    verifyChannelUsername: remoteVerifyChannelUsername,
    verifyBotUsername: remoteVerifyBotUsername,
  };
}

export function getCloudCdnBaseUrl() {
  return remoteCdnBaseUrl;
}

export function isStaticCdnUrl(origin) {
  if (!origin) return false;
  return /huggingface\.co\/datasets|archive\.org\/download|\.r2\.dev/i.test(origin);
}

export function getCloudMediaUrl(msgId, overrideCdn = null) {
  if (!msgId) return '';
  const base = normalizeProxyOrigin(overrideCdn) || remoteCdnBaseUrl;
  if (!base) return '';
  const relPath = dynamicMediaFilesMap?.[String(msgId)];
  if (!relPath) return '';
  const encodedPath = String(relPath)
    .split('/')
    .map((seg) => {
      try {
        return encodeURIComponent(decodeURIComponent(seg));
      } catch {
        return encodeURIComponent(seg);
      }
    })
    .join('/');
  return `${base}/${encodedPath}`;
}

/**
 * Fetches optional live cloud CDN configuration from GitHub main/media_config.json
 * so installed APKs automatically discover uploaded cloud audio/PDF mirrors.
 */
export async function refreshRemoteMediaConfig(timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${REMOTE_MEDIA_CONFIG_URL}?t=${Date.now()}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.cdnBaseUrl) {
      remoteCdnBaseUrl = normalizeProxyOrigin(data.cdnBaseUrl);
    }
    if (data?.proxyBaseUrl) {
      remoteProxyBaseUrl = normalizeProxyOrigin(data.proxyBaseUrl);
    }
    if (typeof data?.verifyWorkerUrl === 'string') {
      remoteVerifyWorkerUrl = normalizeProxyOrigin(data.verifyWorkerUrl);
    }
    if (data?.verifyChannelUsername) {
      remoteVerifyChannelUsername =
        String(data.verifyChannelUsername).trim().replace(/^@/, '') || 'UmmahTechEthiopia';
    }
    if (data?.verifyBotUsername) {
      remoteVerifyBotUsername =
        String(data.verifyBotUsername).trim().replace(/^@/, '') || 'UmmahTechEthiopiaBot';
    }
    return {
      cdnBaseUrl: remoteCdnBaseUrl,
      proxyBaseUrl: remoteProxyBaseUrl,
      verifyWorkerUrl: remoteVerifyWorkerUrl,
      verifyChannelUsername: remoteVerifyChannelUsername,
      verifyBotUsername: remoteVerifyBotUsername,
    };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

export function setCustomProxyOrigin(rawUrl) {
  customProxyOrigin = normalizeProxyOrigin(rawUrl);
  return customProxyOrigin;
}

export function getCustomProxyOrigin() {
  return customProxyOrigin;
}

export function setResolvedProxyOrigin(origin) {
  resolvedProxyOrigin = normalizeProxyOrigin(origin);
  return resolvedProxyOrigin;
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
  if (resolvedProxyOrigin) {
    return resolvedProxyOrigin;
  }
  if (remoteProxyBaseUrl) {
    return remoteProxyBaseUrl;
  }
  if (STREAM_CONFIG.ACTIVE_MODE === 'production') {
    return STREAM_CONFIG.PRODUCTION_PROXY_URL.replace(/\/stream\/?$/, '');
  }
  return `http://${getDynamicProxyHost()}:${PROXY_PORT}`;
}

/**
 * Returns prioritized unique proxy origins for automatic LAN / Hotspot / Emulator discovery.
 */
export function getCandidateProxyOrigins() {
  const raw = [];
  if (customProxyOrigin && !isStaticCdnUrl(customProxyOrigin)) raw.push(customProxyOrigin);
  if (resolvedProxyOrigin) raw.push(resolvedProxyOrigin);
  if (remoteProxyBaseUrl) raw.push(remoteProxyBaseUrl);
  raw.push(`http://${getDynamicProxyHost()}:${PROXY_PORT}`);
  raw.push(`http://${HOTSPOT_HOST}:${PROXY_PORT}`);
  raw.push(`http://${FALLBACK_LAN_HOST}:${PROXY_PORT}`);
  if (Platform.OS === 'android') {
    raw.push(`http://10.0.2.2:${PROXY_PORT}`);
  }
  return Array.from(new Set(raw.filter(Boolean)));
}

/**
 * Probes candidate proxy origins for `/health` and remembers the first reachable host.
 */
export async function probeReachableProxyOrigin(timeoutMs = 2200) {
  const candidates = getCandidateProxyOrigins();
  if (!candidates.length) return null;

  const checkOne = async (origin) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${origin}/health`, {
        method: 'GET',
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        return origin;
      }
      throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  };

  try {
    const winner = await new Promise((resolve) => {
      let remaining = candidates.length;
      let settled = false;
      candidates.forEach((origin) => {
        checkOne(origin)
          .then((okOrigin) => {
            if (!settled) {
              settled = true;
              resolve(okOrigin);
            }
          })
          .catch(() => {
            remaining -= 1;
            if (!settled && remaining <= 0) {
              resolve(null);
            }
          });
      });
    });
    if (winner) {
      resolvedProxyOrigin = winner;
      return winner;
    }
  } catch {
    // none responded within timeout
  }
  return null;
}

export function extractMsgId(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const match = rawUrl.match(/msg_id=(\d+)/i);
  return match ? match[1] : null;
}

/**
 * Rewrites hardcoded static local proxy origins (e.g. from generated JSON catalog)
 * to the currently active reachable proxy host/origin or 24/7 cloud CDN mirror.
 */
export function resolveMediaUrl(rawUrl, overrideOrigin = null) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  if (rawUrl.startsWith('file://') || rawUrl.startsWith('content://')) {
    return rawUrl;
  }
  const msgId = extractMsgId(rawUrl);
  if (!overrideOrigin) {
    if (customProxyOrigin && isStaticCdnUrl(customProxyOrigin) && msgId) {
      const customCloudUrl = getCloudMediaUrl(msgId, customProxyOrigin);
      if (customCloudUrl) return customCloudUrl;
    }
    if (!customProxyOrigin && !resolvedProxyOrigin && remoteCdnBaseUrl && msgId) {
      const cloudUrl = getCloudMediaUrl(msgId);
      if (cloudUrl) return cloudUrl;
    }
  }
  const activeOrigin = normalizeProxyOrigin(overrideOrigin) || getProxyOrigin();
  const localMatch = rawUrl.match(/^https?:\/\/(?:\d{1,3}(?:\.\d{1,3}){3}|localhost|127\.0\.0\.1|10\.0\.2\.2):\d{2,5}(\/.*)$/i);
  if (localMatch && localMatch[1]) {
    return `${activeOrigin}${localMatch[1]}`;
  }
  return rawUrl;
}

export const getLessonAudioUrl = (lesson, overrideOrigin = null) => {
  if (!lesson) return '';
  const msgId = lesson.telegram_msg_id || (lesson.id ? String(lesson.id).replace(/^(les_|fat_)/, '') : null);

  if (lesson.answer_audio_url) {
    return resolveMediaUrl(lesson.answer_audio_url, overrideOrigin);
  }

  if (!overrideOrigin) {
    if (customProxyOrigin && isStaticCdnUrl(customProxyOrigin) && msgId) {
      const customCloudUrl = getCloudMediaUrl(msgId, customProxyOrigin);
      if (customCloudUrl) return customCloudUrl;
    }
    if (!customProxyOrigin && !resolvedProxyOrigin && remoteCdnBaseUrl && msgId) {
      const cloudUrl = getCloudMediaUrl(msgId);
      if (cloudUrl) return cloudUrl;
    }
  }

  const origin = normalizeProxyOrigin(overrideOrigin) || getProxyOrigin();
  if (STREAM_CONFIG.ACTIVE_MODE === 'local' && msgId) {
    return `${origin}/stream?msg_id=${msgId}`;
  }

  if (STREAM_CONFIG.ACTIVE_MODE === 'production' && msgId) {
    return `${STREAM_CONFIG.PRODUCTION_PROXY_URL}?msg_id=${msgId}`;
  }

  return resolveMediaUrl(lesson.audio_url, overrideOrigin) || `https://t.me/${STREAM_CONFIG.CHANNEL}/${msgId}`;
};

export const getPdfUrl = (pdfUrlOrItem, fallbackMsgId = null, overrideOrigin = null) => {
  const raw = typeof pdfUrlOrItem === 'string' ? pdfUrlOrItem : (pdfUrlOrItem?.pdf_url || pdfUrlOrItem?.book_pdf_url);
  const msgId = extractMsgId(raw) || fallbackMsgId || pdfUrlOrItem?.telegram_msg_id || pdfUrlOrItem?.msg_id || null;
  if (!overrideOrigin) {
    if (customProxyOrigin && isStaticCdnUrl(customProxyOrigin) && msgId) {
      const customCloudUrl = getCloudMediaUrl(msgId, customProxyOrigin);
      if (customCloudUrl) return customCloudUrl;
    }
    if (!customProxyOrigin && !resolvedProxyOrigin && remoteCdnBaseUrl && msgId) {
      const cloudUrl = getCloudMediaUrl(msgId);
      if (cloudUrl) return cloudUrl;
    }
  }
  if (raw) return resolveMediaUrl(raw, overrideOrigin);
  const origin = normalizeProxyOrigin(overrideOrigin) || getProxyOrigin();
  if (msgId) return `${origin}/pdf?msg_id=${msgId}`;
  return '';
};

export const getSyncApiUrl = (latestKnownMsgId = 0) => {
  return `${getProxyOrigin()}/api/sync?last_id=${latestKnownMsgId}`;
};

import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  getCloudCdnBaseUrl,
  getCloudMediaUrl,
  getLessonAudioUrl,
  getPdfUrl,
  getProxyOrigin,
  probeReachableProxyOrigin,
  STREAM_CONFIG,
} from '../config/streamConfig';

const STATE_FILENAME = 'app_state_v1.json';
const WEB_STATE_KEY = 'sehletmo_app_state_v1';
const AUDIO_DIR_NAME = 'offline_audio';
const PDF_DIR_NAME = 'offline_pdfs';
const KNOWN_AUDIO_EXTS = ['.mp3', '.m4a', '.ogg', '.opus', '.amr', '.3gpp', '.wav', '.aac'];

function getAudioDirectory() {
  return new Directory(Paths.document, AUDIO_DIR_NAME);
}

function getPdfDirectory() {
  return new Directory(Paths.document, PDF_DIR_NAME);
}

function ensureDirectory(dir) {
  if (!dir.exists) {
    dir.create({ idempotent: true, intermediates: true });
  }
}

export function getAudioFilenameForLesson(lesson) {
  const safeId = String(lesson?.id || lesson?.telegram_msg_id || 'lesson').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const extMatch = String(lesson?.file_name || '').match(/\.(mp3|m4a|ogg|opus|amr|3gpp|wav|aac)$/i);
  const ext = extMatch ? extMatch[0].toLowerCase() : '.mp3';
  return `${safeId}${ext}`;
}

export function getOfflineAudioFile(lesson) {
  return new File(getAudioDirectory(), getAudioFilenameForLesson(lesson));
}

export function getLocalAudioUriIfExists(lesson) {
  if (!lesson) return null;
  try {
    const dir = getAudioDirectory();
    if (!dir.exists) return null;
    const f = getOfflineAudioFile(lesson);
    if (f.exists && f.size > 1024) {
      return f.uri;
    }
    const safeId = String(lesson.id || lesson.telegram_msg_id || 'lesson').replace(/[^a-zA-Z0-9_-]+/g, '_');
    for (const ext of KNOWN_AUDIO_EXTS) {
      const candidate = new File(dir, `${safeId}${ext}`);
      if (candidate.exists && candidate.size > 1024) {
        return candidate.uri;
      }
    }
  } catch {
    return null;
  }
  return null;
}

async function downloadWithAutoFailover(buildUrl, destFile, options = {}, cloudFallbackMsgId = null) {
  const primaryUrl = buildUrl(null);
  if (!primaryUrl || !primaryUrl.startsWith('http')) {
    throw new Error('No remote server URL configured for this item.');
  }

  try {
    return await File.downloadFileAsync(primaryUrl, destFile, {
      idempotent: true,
      ...options,
    });
  } catch (primaryErr) {
    // Retry primary CDN once on transient mobile network drop
    try {
      return await File.downloadFileAsync(primaryUrl, destFile, {
        idempotent: true,
        ...options,
      });
    } catch {
      // fall through to backup mirrors
    }

    const cloudUrl = cloudFallbackMsgId ? getCloudMediaUrl(cloudFallbackMsgId) : '';
    if (cloudUrl && cloudUrl !== primaryUrl) {
      try {
        return await File.downloadFileAsync(cloudUrl, destFile, {
          idempotent: true,
          ...options,
        });
      } catch {
        // continue to local proxy discovery retry
      }
    }

    const discoveredOrigin = await probeReachableProxyOrigin(2500);
    if (discoveredOrigin) {
      const retryUrl = buildUrl(discoveredOrigin);
      if (retryUrl && retryUrl !== primaryUrl) {
        return await File.downloadFileAsync(retryUrl, destFile, {
          idempotent: true,
          ...options,
        });
      }
    }
    throw primaryErr;
  }
}

export async function downloadLessonAudioToDisk(lesson, onProgress) {
  if (!lesson) throw new Error('Lesson missing');
  const remoteUrl = getLessonAudioUrl(lesson);
  if (!remoteUrl || !remoteUrl.startsWith('http')) {
    throw new Error('No remote audio URL available');
  }

  const dir = getAudioDirectory();
  ensureDirectory(dir);
  const destFile = getOfflineAudioFile(lesson);
  const msgId = lesson.telegram_msg_id || (lesson.id ? String(lesson.id).replace(/^(les_|fat_)/, '') : null);

  let lastReportedPct = 0;
  const resultFile = await downloadWithAutoFailover(
    (overrideOrigin) => getLessonAudioUrl(lesson, overrideOrigin),
    destFile,
    {
      headers: { Accept: 'audio/*,*/*' },
      onProgress: ({ bytesWritten, totalBytes }) => {
        if (!onProgress) return;
        const estTotal =
          totalBytes && totalBytes > 0
            ? totalBytes
            : Math.max((lesson.size_mb || 8) * 1024 * 1024, bytesWritten + 1024);
        const pct = Math.min(99, Math.max(2, Math.round((bytesWritten / estTotal) * 100)));
        if (pct - lastReportedPct >= 4 || pct >= 98) {
          lastReportedPct = pct;
          onProgress(pct);
        }
      },
    },
    msgId
  );

  if (!resultFile.exists || resultFile.size <= 1024) {
    try {
      if (resultFile.exists) resultFile.delete();
    } catch {
      // ignore cleanup error
    }
    throw new Error('Downloaded audio file was empty or invalid');
  }

  return {
    uri: resultFile.uri,
    sizeBytes: resultFile.size,
  };
}

export function deleteOfflineAudioFile(lesson) {
  if (!lesson) return;
  try {
    const f = getOfflineAudioFile(lesson);
    if (f.exists) f.delete();
    const dir = getAudioDirectory();
    if (dir.exists) {
      const safeId = String(lesson?.id || lesson?.telegram_msg_id || 'lesson').replace(/[^a-zA-Z0-9_-]+/g, '_');
      for (const ext of KNOWN_AUDIO_EXTS) {
        const candidate = new File(dir, `${safeId}${ext}`);
        if (candidate.exists) candidate.delete();
      }
    }
  } catch {
    // ignore
  }
}

export function clearAllOfflineAudioFiles() {
  try {
    const dir = getAudioDirectory();
    if (dir.exists) {
      dir.delete();
    }
    ensureDirectory(dir);
  } catch {
    // ignore
  }
}

export function scanOfflineAudioDirectory() {
  const downloadedMap = {};
  const sizeMap = {};
  let totalBytes = 0;

  try {
    const dir = getAudioDirectory();
    if (!dir.exists) {
      return { downloadedIds: [], downloadedMap, sizeMap, totalBytes: 0 };
    }
    const items = dir.list();
    for (const item of items) {
      if (item && 'size' in item && item.exists && item.size > 1024) {
        const baseId = item.name.replace(/\.(mp3|m4a|ogg|opus|amr|3gpp|wav|aac)$/i, '');
        downloadedMap[baseId] = item.uri;
        sizeMap[baseId] = item.size;
        totalBytes += item.size;
      }
    }
  } catch {
    // ignore scan error
  }

  return {
    downloadedIds: Object.keys(downloadedMap),
    downloadedMap,
    sizeMap,
    totalBytes,
  };
}

// --- Persistent Offline PDF Helpers ---

export function buildPdfFilename(pdfUrl, fallbackTitle = 'document') {
  const msgMatch = String(pdfUrl || '').match(/msg_id=(\d+)/);
  if (msgMatch) {
    return `kitab_v1_${msgMatch[1]}.pdf`;
  }
  const clean = String(fallbackTitle || 'document')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  let hash = 0;
  for (let i = 0; i < String(pdfUrl || '').length; i += 1) {
    hash = ((hash << 5) - hash + String(pdfUrl).charCodeAt(i)) | 0;
  }
  return `kitab_v1_${clean || 'doc'}_${Math.abs(hash)}.pdf`;
}

export function getLocalPdfFileIfExists(pdfUrl, fallbackTitle = 'document') {
  if (!pdfUrl) return null;
  try {
    const filename = buildPdfFilename(pdfUrl, fallbackTitle);
    const docDir = getPdfDirectory();
    if (docDir.exists) {
      const docFile = new File(docDir, filename);
      if (docFile.exists && docFile.size > 1024) return docFile;
    }
    // Check legacy cache location as well
    const cacheFile = new File(Paths.cache, filename);
    if (cacheFile.exists && cacheFile.size > 1024) return cacheFile;
  } catch {
    return null;
  }
  return null;
}

export async function downloadPdfToOfflineStorage(pdfUrl, fallbackTitle = 'Kitab PDF') {
  if (!pdfUrl) throw new Error('PDF URL missing');
  const existing = getLocalPdfFileIfExists(pdfUrl, fallbackTitle);
  const dir = getPdfDirectory();
  ensureDirectory(dir);
  const filename = buildPdfFilename(pdfUrl, fallbackTitle);
  const targetFile = new File(dir, filename);

  if (existing && existing.uri === targetFile.uri) {
    return targetFile;
  }

  const msgMatch = String(pdfUrl || '').match(/msg_id=(\d+)/i);
  const msgId = msgMatch ? msgMatch[1] : null;
  const downloaded = await downloadWithAutoFailover(
    (overrideOrigin) => getPdfUrl(pdfUrl, null, overrideOrigin),
    targetFile,
    {},
    msgId
  );
  if (!downloaded.exists || downloaded.size <= 1024) {
    try {
      if (downloaded.exists) downloaded.delete();
    } catch {
      // ignore
    }
    throw new Error('Failed to download valid PDF file');
  }
  return downloaded;
}

export function clearAllOfflinePdfFiles() {
  try {
    const dir = getPdfDirectory();
    if (dir.exists) {
      dir.delete();
    }
    ensureDirectory(dir);
  } catch {
    // ignore
  }
}

export function deleteOfflinePdfFile(pdfUrl, fallbackTitle = 'document') {
  try {
    const filename = buildPdfFilename(pdfUrl, fallbackTitle);
    const docFile = new File(getPdfDirectory(), filename);
    if (docFile.exists) docFile.delete();
  } catch {
    // ignore
  }
}

export function scanOfflinePdfDirectory() {
  const savedNames = new Set();
  let totalBytes = 0;
  try {
    const dir = getPdfDirectory();
    if (dir.exists) {
      for (const item of dir.list()) {
        if (item && 'size' in item && item.exists && item.size > 1024) {
          savedNames.add(item.name);
          totalBytes += item.size;
        }
      }
    }
  } catch {
    // ignore
  }
  return { savedNames, totalBytes };
}

// --- Persistent App State (JSON in Paths.document) ---

export function loadPersistedAppState() {
  try {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        const raw = globalThis.localStorage.getItem(WEB_STATE_KEY);
        return raw ? JSON.parse(raw) : null;
      }
      return null;
    }
    const file = new File(Paths.document, STATE_FILENAME);
    if (!file.exists || file.size === 0) return null;
    const raw = file.textSync();
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Could not load persisted app state:', err);
    return null;
  }
}

export async function savePersistedAppState(stateObj) {
  try {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(WEB_STATE_KEY, JSON.stringify(stateObj));
      }
      return;
    }
    const file = new File(Paths.document, STATE_FILENAME);
    await file.write(JSON.stringify(stateObj));
  } catch (err) {
    console.warn('Could not persist app state:', err);
  }
}

// --- Lightweight Network / Proxy / Cloud CDN Reachability Check ---

export async function checkProxyConnectivity() {
  const discovered = await probeReachableProxyOrigin(2200);
  if (discovered) {
    return {
      proxyReachable: true,
      internetReachable: true,
      activeOrigin: discovered,
    };
  }

  const cdnBase = getCloudCdnBaseUrl();
  if (cdnBase) {
    const cdnController = new AbortController();
    const cdnTimeout = setTimeout(() => cdnController.abort(), 3000);
    try {
      const cdnRes = await fetch(`${cdnBase}/pdfs/91001.pdf`, {
        method: 'HEAD',
        signal: cdnController.signal,
      });
      clearTimeout(cdnTimeout);
      if (cdnRes.ok || cdnRes.status === 206) {
        return {
          proxyReachable: true,
          internetReachable: true,
          activeOrigin: cdnBase,
        };
      }
    } catch {
      clearTimeout(cdnTimeout);
    }
  }

  // Check general public internet separately so UI can report if only PC proxy is unreachable
  const webController = new AbortController();
  const webTimeout = setTimeout(() => webController.abort(), 3000);
  try {
    const res = await fetch(`https://t.me/${STREAM_CONFIG.CHANNEL}`, {
      method: 'HEAD',
      signal: webController.signal,
    });
    clearTimeout(webTimeout);
    return {
      proxyReachable: false,
      internetReachable: res.status > 0,
      activeOrigin: getProxyOrigin(),
    };
  } catch {
    clearTimeout(webTimeout);
    return {
      proxyReachable: false,
      internetReachable: false,
      activeOrigin: getProxyOrigin(),
    };
  }
}

export async function checkNetworkConnectivity() {
  const status = await checkProxyConnectivity();
  return status.proxyReachable || status.internetReachable;
}

// --- Persistent Offline Blog / Matn Text Save & Export ---

export async function saveAndExportBlogNote(title, content, idHint = 'note') {
  const safeId = String(idHint || 'note').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 48);
  const notesDir = new Directory(Paths.document, 'offline_notes');
  ensureDirectory(notesDir);

  const noteFile = new File(notesDir, `blog_${safeId}.txt`);
  const formattedText = `${title || 'Islamic Lesson Notes'}\n${'='.repeat(40)}\n\n${content || ''}\n\n— @abdulham\n`;
  await noteFile.write(formattedText);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(noteFile.uri, {
      mimeType: 'text/plain',
      dialogTitle: title || 'Save Blog / Notes',
    });
  }

  return noteFile.uri;
}

/**
 * Exports / shares an audio lesson outside the app (Phone Storage / Files / Downloads / Telegram)
 */
export async function exportAudioToDevice(lesson, onProgress = null) {
  if (!lesson) throw new Error('Lesson missing');

  let localUri = getLocalAudioUriIfExists(lesson);
  if (!localUri) {
    const dl = await downloadLessonAudioToDisk(lesson, onProgress);
    localUri = dl?.uri;
  }
  if (!localUri) {
    throw new Error('Could not prepare audio file for export.');
  }

  const extMatch = String(localUri).match(/\.(mp3|m4a|ogg|opus|amr|3gpp|wav|aac)$/i);
  const ext = extMatch ? extMatch[0].toLowerCase() : '.mp3';
  const mimeMap = {
    '.mp3': 'audio/mpeg',
    '.m4a': 'audio/mp4',
    '.ogg': 'audio/ogg',
    '.opus': 'audio/opus',
    '.amr': 'audio/amr',
    '.3gpp': 'audio/3gpp',
    '.wav': 'audio/wav',
    '.aac': 'audio/aac',
  };

  const rawTitle = lesson.title_en || lesson.title_am || lesson.file_name || lesson.id || 'SeHletmo_Lesson';
  const safeName = String(rawTitle)
    .replace(/\.(mp3|m4a|ogg|opus|amr|3gpp|wav|aac)$/i, '')
    .replace(/[\\/:*?"<>|#]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60) || 'SeHletmo_Lesson';

  const exportDir = new Directory(Paths.cache, 'exported_audio');
  ensureDirectory(exportDir);
  const exportFile = new File(exportDir, `${safeName}${ext}`);

  try {
    if (exportFile.exists) exportFile.delete();
    const srcFile = new File(localUri);
    srcFile.copy(exportFile);
  } catch {
    // Fallback directly to original localUri if copy fails
  }

  const shareTargetUri = exportFile.exists ? exportFile.uri : localUri;

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(shareTargetUri, {
      mimeType: mimeMap[ext] || 'audio/mpeg',
      dialogTitle: lesson.title_am || lesson.title_en || 'Save Audio',
      UTI: 'public.audio',
    });
  }

  return shareTargetUri;
}

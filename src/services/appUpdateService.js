import { Platform, Linking } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as LegacyFileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Updates from 'expo-updates';
import appConfig from '../../app.json';

export const GITHUB_REPO = appConfig?.expo?.extra?.githubRepo || 'Abduworabe/SeHletmo';
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO}`;
export const GITHUB_RELEASES_PAGE = `${GITHUB_REPO_URL}/releases`;
export const GITHUB_LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
export const GITHUB_RAW_APP_JSON = `https://raw.githubusercontent.com/${GITHUB_REPO}/main/app.json`;
const GITHUB_RAW_MEDIA_CONFIG = `https://raw.githubusercontent.com/${GITHUB_REPO}/main/media_config.json`;

/**
 * Returns version metadata embedded in the installed app bundle.
 */
export function getInstalledAppVersion() {
  return {
    version: String(appConfig?.expo?.version || '1.0.0'),
    versionCode: Number(appConfig?.expo?.android?.versionCode || 1),
    packageName: String(appConfig?.expo?.android?.package || 'com.abdilkerim.sehletmo'),
    repo: GITHUB_REPO,
  };
}

/**
 * Compares two semantic version strings (e.g. "v1.0.2" vs "1.0.0").
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemver(a, b) {
  const parse = (v) =>
    String(v || '0.0.0')
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((part) => {
        const num = parseInt(part, 10);
        return Number.isFinite(num) ? num : 0;
      });

  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, status: res.status, data: null };
    }
    const data = await res.json();
    return { ok: true, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, error: err?.message || 'Network error', data: null };
  } finally {
    clearTimeout(timer);
  }
}

function parseReleaseMetadata(release, rawManifest, mediaCfg = null) {
  const installed = getInstalledAppVersion();
  const body = String(release?.body || '');
  const tagName = String(release?.tag_name || '');

  const semverFromTag = tagName.match(/^v?(\d+\.\d+\.\d+)/i)?.[1];
  const semverFromBody = body.match(/Version:\s*v?(\d+\.\d+\.\d+)/i)?.[1];
  const semverFromName = String(release?.name || '').match(/v?(\d+\.\d+\.\d+)/i)?.[1];
  const semverFromRaw = rawManifest?.expo?.version ? String(rawManifest.expo.version) : null;

  const remoteVersion = semverFromTag || semverFromBody || semverFromName || semverFromRaw || installed.version;

  const vcBody = body.match(/VersionCode:\s*(\d+)/i)?.[1];
  const vcRaw = rawManifest?.expo?.android?.versionCode;
  const remoteVersionCode = Number(vcBody || vcRaw || installed.versionCode || 1);

  const commitSha =
    body.match(/Commit:\s*([0-9a-f]{7,40})/i)?.[1] ||
    (typeof release?.target_commitish === 'string' ? release.target_commitish : '');

  const assets = Array.isArray(release?.assets) ? release.assets : [];
  const apkAsset =
    assets.find((a) => String(a?.name || '').toLowerCase() === 'sehletmo-latest.apk') ||
    assets.find((a) => String(a?.name || '').toLowerCase().endsWith('.apk')) ||
    null;

  const hasNewerVersion =
    compareSemver(remoteVersion, installed.version) > 0 || remoteVersionCode > installed.versionCode;
  const minReq = mediaCfg?.minRequiredVersion ? String(mediaCfg.minRequiredVersion) : '';
  const isForced = minReq ? compareSemver(minReq, installed.version) > 0 : false;

  const fallbackApkUrl = `https://github.com/${GITHUB_REPO}/releases/download/latest/SeHletmo-latest.apk`;

  return {
    installedVersion: installed.version,
    installedVersionCode: installed.versionCode,
    remoteVersion,
    remoteVersionCode,
    hasUpdate: hasNewerVersion,
    isForced,
    tagName: tagName || null,
    releaseName: release?.name || null,
    releasePageUrl: release?.html_url || GITHUB_RELEASES_PAGE,
    apkUrl: apkAsset?.browser_download_url || (hasNewerVersion ? fallbackApkUrl : null),
    apkName: apkAsset?.name || null,
    apkSizeMB: apkAsset?.size ? Number((apkAsset.size / (1024 * 1024)).toFixed(1)) : null,
    publishedAt: release?.published_at || null,
    commitShort: commitSha ? commitSha.slice(0, 7) : null,
    releaseNotes: body,
  };
}

/**
 * Checks GitHub Releases and main/app.json for newer free APK releases.
 */
export async function checkGitHubAppUpdate() {
  const ts = Date.now();
  const [releaseRes, rawManifestRes, mediaCfgRes] = await Promise.all([
    fetchJsonWithTimeout(`${GITHUB_LATEST_RELEASE_API}?t=${ts}`, {
      headers: { Accept: 'application/vnd.github+json' },
    }),
    fetchJsonWithTimeout(`${GITHUB_RAW_APP_JSON}?t=${ts}`),
    fetchJsonWithTimeout(`${GITHUB_RAW_MEDIA_CONFIG}?t=${ts}`),
  ]);

  if (!releaseRes.ok && !rawManifestRes.ok) {
    throw new Error('Could not reach GitHub repository right now.');
  }

  const parsed = parseReleaseMetadata(releaseRes.data, rawManifestRes.data, mediaCfgRes.data);
  return {
    ...parsed,
    checkedAt: new Date().toISOString(),
  };
}

/**
 * Checks for lightweight (~1-3 MB) Expo EAS Over-The-Air JS updates.
 * Automatically downloads and reloads if a newer OTA bundle is available.
 */
export async function checkAndApplyExpoOtaUpdate() {
  try {
    if (__DEV__ || !Updates.isEnabled) {
      return { updated: false, reason: 'disabled-in-dev' };
    }
    const check = await Updates.checkForUpdateAsync();
    if (!check?.isAvailable) {
      return { updated: false, reason: 'up-to-date' };
    }
    const fetched = await Updates.fetchUpdateAsync();
    if (fetched?.isNew) {
      await Updates.reloadAsync();
      return { updated: true };
    }
  } catch (err) {
    console.log('OTA update check note:', err?.message || err);
  }
  return { updated: false };
}

/**
 * Downloads the release APK into cache and opens the native Android package installer.
 */
export async function downloadAndInstallApkUpdate(apkUrl, versionLabel = 'latest', onProgress = null) {
  if (!apkUrl || !apkUrl.startsWith('http')) {
    throw new Error('No downloadable APK URL found in GitHub Release.');
  }

  if (Platform.OS !== 'android') {
    await Linking.openURL(apkUrl);
    return { launched: true, mode: 'browser' };
  }

  const updatesDir = new Directory(Paths.cache, 'app_updates');
  if (!updatesDir.exists) {
    updatesDir.create({ idempotent: true, intermediates: true });
  } else {
    try {
      for (const item of updatesDir.list()) {
        if (item && item.exists && String(item.name || '').toLowerCase().endsWith('.apk')) {
          item.delete();
        }
      }
    } catch {
      // ignore cleanup failure
    }
  }

  const safeTag = String(versionLabel || 'latest').replace(/[^a-zA-Z0-9._-]+/g, '_');
  const destFile = new File(updatesDir, `SeHletmo-${safeTag}.apk`);

  let lastReportedPct = 0;
  let lastBytesTime = Date.now();
  let lastBytesSeen = 0;
  let stalled = false;

  const downloadResumable = LegacyFileSystem.createDownloadResumable(
    apkUrl,
    destFile.uri,
    {
      headers: { Accept: 'application/vnd.android.package-archive,*/*' },
    },
    ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
      if (totalBytesWritten > lastBytesSeen) {
        lastBytesSeen = totalBytesWritten;
        lastBytesTime = Date.now();
      }
      if (!onProgress) return;
      const estTotal =
        totalBytesExpectedToWrite && totalBytesExpectedToWrite > 0
          ? totalBytesExpectedToWrite
          : Math.max(82 * 1024 * 1024, totalBytesWritten + 1024);
      const pct = Math.min(99, Math.max(1, Math.round((totalBytesWritten / estTotal) * 100)));
      if (pct - lastReportedPct >= 1 || pct >= 98) {
        lastReportedPct = pct;
        onProgress(pct);
      }
    }
  );

  // Watchdog: if no progress for 25s (e.g. stuck at 1%), cancel and hand off to browser Download Manager
  const stallInterval = setInterval(() => {
    if (Date.now() - lastBytesTime > 25000 && lastBytesSeen < 512 * 1024) {
      stalled = true;
      downloadResumable.cancelAsync().catch(() => {});
    }
  }, 5000);

  let dlResult = null;
  try {
    dlResult = await downloadResumable.downloadAsync();
  } catch (err) {
    clearInterval(stallInterval);
    // Hand off to Android's native browser Download Manager instead of failing with "Call to function..."
    await Linking.openURL(apkUrl).catch(() => {});
    return {
      launched: true,
      mode: 'browser-fallback',
      reason: stalled ? 'stalled' : err?.message || 'download-failed',
    };
  } finally {
    clearInterval(stallInterval);
  }

  const downloadedFile = dlResult?.uri ? new File(dlResult.uri) : destFile;
  if (!downloadedFile.exists || downloadedFile.size < 100 * 1024) {
    try {
      if (downloadedFile.exists) downloadedFile.delete();
    } catch {
      // ignore cleanup
    }
    await Linking.openURL(apkUrl).catch(() => {});
    return { launched: true, mode: 'browser-fallback', reason: 'incomplete' };
  }

  if (onProgress) onProgress(100);

  try {
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: downloadedFile.contentUri,
      type: 'application/vnd.android.package-archive',
      flags: 1, // Intent.FLAG_GRANT_READ_URI_PERMISSION
    });
    return { launched: true, mode: 'installer', uri: downloadedFile.uri };
  } catch {
    await Linking.openURL(apkUrl);
    return { launched: true, mode: 'browser-fallback', uri: downloadedFile.uri };
  }
}

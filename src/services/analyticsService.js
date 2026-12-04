import appConfig from '../../app.json';
import mediaConfig from '../../media_config.json';

const GITHUB_REPO = appConfig?.expo?.extra?.githubRepo || 'Abduworabe/SeHletmo';
const GITHUB_RELEASES_API = `https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=10`;

/**
 * Fetches real APK download counts from GitHub Releases API across all published APKs.
 */
export async function fetchRealAppDownloads() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`${GITHUB_RELEASES_API}&t=${Date.now()}`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const releases = await res.json();
    if (!Array.isArray(releases)) return null;

    let totalDownloads = 0;
    const assetsBreakdown = [];
    for (const rel of releases) {
      for (const asset of rel?.assets || []) {
        if (String(asset?.name || '').toLowerCase().endsWith('.apk')) {
          const count = Number(asset?.download_count || 0);
          totalDownloads += count;
          assetsBreakdown.push({
            name: asset.name,
            downloads: count,
            updatedAt: asset.updated_at || rel.published_at || null,
          });
        }
      }
    }
    return {
      totalDownloads,
      assetsBreakdown,
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

/**
 * Optional 24/7 per-device telemetry (when analyticsEndpointUrl is set in media_config.json, e.g. Supabase REST).
 */
export async function sendDeviceHeartbeat({
  deviceId,
  user,
  appVersion,
  totalMinutes = 0,
  completedCount = 0,
}) {
  const endpoint = String(mediaConfig?.analyticsEndpointUrl || '').trim();
  const apiKey = String(mediaConfig?.analyticsApiKey || '').trim();
  if (!endpoint || !deviceId) return false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const headers = {
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    };
    if (apiKey) {
      headers.apikey = apiKey;
      headers.Authorization = `Bearer ${apiKey}`;
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        device_id: deviceId,
        user_name: user?.name || 'Guest Student',
        contact: user?.email || user?.phone || 'guest',
        is_logged_in: Boolean(user?.isLoggedIn),
        app_version: appVersion || '1.0.6',
        total_minutes: Number(totalMinutes) || 0,
        completed_lessons: Number(completedCount) || 0,
        last_seen_at: new Date().toISOString(),
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    clearTimeout(timer);
    return false;
  }
}

export async function fetchCloudActiveUsers() {
  const endpoint = String(mediaConfig?.analyticsEndpointUrl || '').trim();
  const apiKey = String(mediaConfig?.analyticsApiKey || '').trim();
  if (!endpoint) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const headers = { Accept: 'application/json' };
    if (apiKey) {
      headers.apikey = apiKey;
      headers.Authorization = `Bearer ${apiKey}`;
    }
    const sep = endpoint.includes('?') ? '&' : '?';
    const res = await fetch(`${endpoint}${sep}order=last_seen_at.desc&limit=200`, {
      headers,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) ? rows : null;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

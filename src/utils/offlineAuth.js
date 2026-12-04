import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';

const ACCOUNTS_FILENAME = 'offline_accounts_v1.json';
const GUEST_PROGRESS_FILENAME = 'guest_progress_v1.json';
const WEB_ACCOUNTS_KEY = 'sehletmo_offline_accounts_v1';
const WEB_GUEST_KEY = 'sehletmo_guest_progress_v1';

/**
 * Pure-JS RFC 6234 SHA-256 implementation (works 100% offline in Hermes/JSC/Web
 * without requiring WebCrypto or extra native dependencies).
 */
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr(value, bits) {
  return (value >>> bits) | (value << (32 - bits));
}

function utf8ToBytes(str) {
  const utf8 = unescape(encodeURIComponent(String(str)));
  const bytes = new Array(utf8.length);
  for (let i = 0; i < utf8.length; i += 1) {
    bytes[i] = utf8.charCodeAt(i);
  }
  return bytes;
}

export function sha256Hex(input) {
  const bytes = utf8ToBytes(input);
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) {
    bytes.push(0);
  }
  const hi = Math.floor(bitLen / 0x100000000);
  const lo = bitLen >>> 0;
  bytes.push((hi >>> 24) & 0xff, (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff);
  bytes.push((lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Array(64);
  for (let offset = 0; offset < bytes.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      const idx = offset + i * 4;
      w[i] =
        ((bytes[idx] << 24) |
          (bytes[idx + 1] << 16) |
          (bytes[idx + 2] << 8) |
          bytes[idx + 3]) >>>
        0;
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
      const s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((val) => val.toString(16).padStart(8, '0'))
    .join('');
}

export function generateSalt() {
  const rnd = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
  return sha256Hex(rnd).slice(0, 24);
}

export function hashPasswordWithSalt(password, salt) {
  let acc = `${salt}:${password}:sehletmo_v1`;
  for (let round = 0; round < 64; round += 1) {
    acc = sha256Hex(`${acc}:${round}:${salt}`);
  }
  return acc;
}

// --- Real Date & Streak Computation Helpers ---

export function toLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return toLocalDateKey(dt);
}

export function computeCurrentStreak(activeDates = [], todayKey = toLocalDateKey()) {
  const valid = new Set(
    (activeDates || []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(String(k)))
  );
  if (valid.size === 0) return 0;

  const yesterdayKey = shiftDateKey(todayKey, -1);
  let cursor = valid.has(todayKey) ? todayKey : valid.has(yesterdayKey) ? yesterdayKey : null;
  if (!cursor) return 0;

  let streak = 0;
  while (valid.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function createEmptyProgress(todayKey = toLocalDateKey()) {
  return {
    completedLessonIds: [],
    unlockedAchievementIds: [],
    userXP: 0,
    listeningStats: {
      totalMinutes: 0,
      streakDays: 0,
      todayMinutes: 0,
      lastActiveDate: todayKey,
      activeDates: [],
      dailyMinutesMap: {},
    },
    favoriteIds: [],
    recentlyPlayedIds: [],
    playbackPositions: {},
    lastPlayedLessonId: null,
    dailyGoalMinutes: 30,
  };
}

export function normalizeListeningStats(stats, todayKey = toLocalDateKey()) {
  const safe = stats && typeof stats === 'object' ? stats : {};
  const dailyMap =
    safe.dailyMinutesMap && typeof safe.dailyMinutesMap === 'object'
      ? { ...safe.dailyMinutesMap }
      : {};
  const rawDates = Array.isArray(safe.activeDates) ? safe.activeDates : [];
  const activeDatesSet = new Set(rawDates.filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(String(k))));

  // Keep today's minutes tied strictly to today's calendar key
  const todayFromMap = typeof dailyMap[todayKey] === 'number' ? dailyMap[todayKey] : null;
  const todayMinutes =
    todayFromMap !== null
      ? todayFromMap
      : safe.lastActiveDate === todayKey
        ? Number(safe.todayMinutes) || 0
        : 0;

  const activeDates = Array.from(activeDatesSet).sort();
  const streakDays = computeCurrentStreak(activeDates, todayKey);

  return {
    totalMinutes: Math.max(0, Number(safe.totalMinutes) || 0),
    todayMinutes: Math.max(0, todayMinutes),
    streakDays,
    lastActiveDate: safe.lastActiveDate || null,
    activeDates,
    dailyMinutesMap: dailyMap,
  };
}

// --- Offline File Persistence for Accounts & Guest Snapshots ---

function readJsonStore(filename, webKey, fallback) {
  try {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        const raw = globalThis.localStorage.getItem(webKey);
        return raw ? JSON.parse(raw) : fallback;
      }
      return fallback;
    }
    const file = new File(Paths.document, filename);
    if (!file.exists || file.size === 0) return fallback;
    const raw = file.textSync();
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

async function writeJsonStore(filename, webKey, data) {
  try {
    const serialized = JSON.stringify(data);
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(webKey, serialized);
      }
      return;
    }
    const file = new File(Paths.document, filename);
    await file.write(serialized);
  } catch (err) {
    console.warn(`Could not persist ${filename}:`, err);
  }
}

export function loadAccountsRegistry() {
  const data = readJsonStore(ACCOUNTS_FILENAME, WEB_ACCOUNTS_KEY, { accounts: [] });
  return Array.isArray(data?.accounts) ? data.accounts : [];
}

export async function saveAccountsRegistry(accounts) {
  await writeJsonStore(ACCOUNTS_FILENAME, WEB_ACCOUNTS_KEY, { accounts });
}

export function loadGuestProgressSnapshot() {
  return readJsonStore(GUEST_PROGRESS_FILENAME, WEB_GUEST_KEY, null);
}

export async function saveGuestProgressSnapshot(progress) {
  await writeJsonStore(GUEST_PROGRESS_FILENAME, WEB_GUEST_KEY, progress);
}

// --- Offline Validation & Account Lifecycle Operations ---

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizePhone(phone) {
  return String(phone || '').replace(/[^\d+]/g, '').trim();
}

export function sanitizePublicUser(account) {
  if (!account) return null;
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    phone: account.phone || '',
    avatar: account.avatar || 'scholar',
    isLoggedIn: true,
    joinedDate: account.joinedDate,
    dailyGoalMinutes: account.dailyGoalMinutes || 30,
  };
}

export async function registerOfflineAccount({ name, email, phone, password, seedProgress = null }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  const cleanPhone = normalizePhone(phone);
  const rawPass = String(password || '');

  if (cleanName.length < 2) {
    return { ok: false, code: 'INVALID_NAME' };
  }
  if (!isValidEmail(cleanEmail)) {
    return { ok: false, code: 'INVALID_EMAIL' };
  }
  if (rawPass.length < 6) {
    return { ok: false, code: 'WEAK_PASSWORD' };
  }

  const accounts = loadAccountsRegistry();
  if (accounts.some((acc) => normalizeEmail(acc.email) === cleanEmail)) {
    return { ok: false, code: 'EMAIL_EXISTS' };
  }
  if (cleanPhone && accounts.some((acc) => acc.phone && normalizePhone(acc.phone) === cleanPhone)) {
    return { ok: false, code: 'PHONE_EXISTS' };
  }

  const salt = generateSalt();
  const passwordHash = hashPasswordWithSalt(rawPass, salt);
  const todayKey = toLocalDateKey();

  const progress = seedProgress || createEmptyProgress(todayKey);
  const newAccount = {
    id: `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    salt,
    passwordHash,
    avatar: 'scholar',
    joinedDate: todayKey,
    dailyGoalMinutes: progress.dailyGoalMinutes || 30,
    progress,
  };

  await saveAccountsRegistry([...accounts, newAccount]);
  return {
    ok: true,
    user: sanitizePublicUser(newAccount),
    progress,
  };
}

export function authenticateOfflineAccount({ identifier, password }) {
  const rawId = String(identifier || '').trim();
  const cleanEmail = normalizeEmail(rawId);
  const cleanPhone = normalizePhone(rawId);
  const rawPass = String(password || '');

  if (!rawId) {
    return { ok: false, code: 'MISSING_IDENTIFIER' };
  }
  if (!rawPass) {
    return { ok: false, code: 'MISSING_PASSWORD' };
  }

  const accounts = loadAccountsRegistry();
  const matched = accounts.find(
    (acc) =>
      normalizeEmail(acc.email) === cleanEmail ||
      (cleanPhone.length >= 6 && acc.phone && normalizePhone(acc.phone) === cleanPhone)
  );

  if (!matched) {
    return { ok: false, code: 'ACCOUNT_NOT_FOUND' };
  }

  const candidateHash = hashPasswordWithSalt(rawPass, matched.salt);
  if (candidateHash !== matched.passwordHash) {
    return { ok: false, code: 'WRONG_PASSWORD' };
  }

  return {
    ok: true,
    user: sanitizePublicUser(matched),
    progress: matched.progress || createEmptyProgress(),
  };
}

export async function resetOfflineAccountPassword({ email, verifyText, newPassword }) {
  const cleanEmail = normalizeEmail(email);
  const cleanVerify = String(verifyText || '').trim();
  const rawPass = String(newPassword || '');

  if (!isValidEmail(cleanEmail)) {
    return { ok: false, code: 'INVALID_EMAIL' };
  }
  if (!cleanVerify) {
    return { ok: false, code: 'MISSING_VERIFICATION' };
  }
  if (rawPass.length < 6) {
    return { ok: false, code: 'WEAK_PASSWORD' };
  }

  const accounts = loadAccountsRegistry();
  const idx = accounts.findIndex((acc) => normalizeEmail(acc.email) === cleanEmail);
  if (idx === -1) {
    return { ok: false, code: 'ACCOUNT_NOT_FOUND' };
  }

  const target = accounts[idx];
  const verifyPhone = normalizePhone(cleanVerify);
  const matchesPhone = Boolean(target.phone && verifyPhone && normalizePhone(target.phone) === verifyPhone);
  const matchesName = target.name.trim().toLowerCase() === cleanVerify.toLowerCase();

  if (!matchesPhone && !matchesName) {
    return { ok: false, code: 'VERIFICATION_FAILED' };
  }

  const newSalt = generateSalt();
  const newHash = hashPasswordWithSalt(rawPass, newSalt);
  const updatedAccounts = [...accounts];
  updatedAccounts[idx] = {
    ...target,
    salt: newSalt,
    passwordHash: newHash,
  };
  await saveAccountsRegistry(updatedAccounts);
  return { ok: true };
}

export async function changeOfflineAccountPassword({ userId, currentPassword, newPassword }) {
  const rawCurr = String(currentPassword || '');
  const rawNew = String(newPassword || '');
  if (!userId || userId === 'usr_guest') {
    return { ok: false, error: 'Please sign in to an account first.' };
  }
  if (rawNew.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }

  const accounts = loadAccountsRegistry();
  const idx = accounts.findIndex((acc) => acc.id === userId);
  if (idx === -1) {
    return { ok: false, error: 'Account not found.' };
  }

  const target = accounts[idx];
  const currHash = hashPasswordWithSalt(rawCurr, target.salt);
  if (currHash !== target.passwordHash) {
    return { ok: false, error: 'Current password is incorrect.' };
  }

  const newSalt = generateSalt();
  const newHash = hashPasswordWithSalt(rawNew, newSalt);
  const updated = [...accounts];
  updated[idx] = { ...target, salt: newSalt, passwordHash: newHash };
  await saveAccountsRegistry(updated);
  return { ok: true };
}

export async function adminSetAccountPassword({ userId, newPassword }) {
  const rawNew = String(newPassword || '');
  if (rawNew.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  const accounts = loadAccountsRegistry();
  const idx = accounts.findIndex((acc) => acc.id === userId);
  if (idx === -1) {
    return { ok: false, error: 'Account not found.' };
  }
  const newSalt = generateSalt();
  const newHash = hashPasswordWithSalt(rawNew, newSalt);
  const updated = [...accounts];
  updated[idx] = { ...accounts[idx], salt: newSalt, passwordHash: newHash };
  await saveAccountsRegistry(updated);
  return { ok: true };
}

export async function updateOfflineAccountData(userId, { userUpdates = null, progress = null } = {}) {
  if (!userId || userId === 'usr_guest') return;
  const accounts = loadAccountsRegistry();
  const idx = accounts.findIndex((acc) => acc.id === userId);
  if (idx === -1) return;

  const updated = { ...accounts[idx] };
  if (userUpdates) {
    if (userUpdates.name) updated.name = userUpdates.name;
    if (typeof userUpdates.dailyGoalMinutes === 'number') {
      updated.dailyGoalMinutes = userUpdates.dailyGoalMinutes;
    }
    if (userUpdates.phone !== undefined) updated.phone = normalizePhone(userUpdates.phone);
  }
  if (progress) {
    updated.progress = progress;
  }

  const nextAccounts = [...accounts];
  nextAccounts[idx] = updated;
  await saveAccountsRegistry(nextAccounts);
}

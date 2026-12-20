/**
 * Optional cloud sync with the LelapTrack API (server/, run with docker-compose.yml).
 * Active only when VITE_API_URL is set (for local development: /api, which Vite forwards
 * to the API); otherwise the app runs fully on this device.
 * The session lives in an httpOnly cookie the API sets, so this file never sees a token.
 */
import { ActivityEntry, ActivityKind, SleepLogEntry, UserProfile } from '../types/index.ts';
import { isSampleEntry, normalizeProfile } from './entries.ts';
import { sanitizeEntry } from './backup.ts';

const env = ((import.meta as any).env ?? {}) as Record<string, string | undefined>;
const base = (env.VITE_API_URL ?? '').replace(/\/$/, '');

export const cloudEnabled = Boolean(base);

export type Role = 'user' | 'admin';

export interface Session {
  user: { id: string; username: string; displayName: string; role: Role };
}

export const USERNAME_PATTERN = /^[a-z0-9._]{3,20}$/;

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

/** An error from the API; `code` matches the keys of the error texts in AuthView. */
export class ApiError extends Error {
  constructor(
    public code: string,
    message: string
  ) {
    super(message);
  }
}

let current: Session | null = null;
const listeners = new Set<(session: Session | null) => void>();

/**
 * The last session the API confirmed, so a reload while the server is unreachable keeps the
 * app usable (changes wait and sync later). Holds no token: the cookie stays httpOnly, and the
 * API still checks every request. Cleared on sign-out and whenever the API says "not signed in".
 */
const SESSION_CACHE = 'lelaptrack_session';
function cacheSession(session: Session | null) {
  try {
    if (session) localStorage.setItem(SESSION_CACHE, JSON.stringify(session));
    else localStorage.removeItem(SESSION_CACHE);
  } catch {
    /* private mode */
  }
}
function cachedSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_CACHE) ?? 'null');
    return s && typeof s.user?.id === 'string' && typeof s.user?.username === 'string' ? (s as Session) : null;
  } catch {
    return null;
  }
}
/** The server could not answer (down, restarting, or the device is offline), as opposed to saying no. */
const unreachable = (err: unknown) => err instanceof ApiError && (err.code === 'network' || /^http_5\d\d$/.test(err.code));

/** A sign-out that has not reached the server yet; until it has, this device stays signed out. */
const LOGOUT_PENDING = 'lelaptrack_logout_pending';
function setLogoutPending(on: boolean) {
  try {
    if (on) localStorage.setItem(LOGOUT_PENDING, '1');
    else localStorage.removeItem(LOGOUT_PENDING);
  } catch {
    /* private mode */
  }
}
const logoutPending = () => {
  try {
    return localStorage.getItem(LOGOUT_PENDING) === '1';
  } catch {
    return false;
  }
};
/** Sends a sign-out that was left over; true once the server has ended that session. */
async function finishPendingLogout(): Promise<boolean> {
  try {
    await api('/auth/logout', 'POST', {});
    setLogoutPending(false);
    return true;
  } catch {
    return false;
  }
}

function setSession(session: Session | null) {
  current = session;
  cacheSession(session);
  listeners.forEach((cb) => cb(session));
}

async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  if (!cloudEnabled) throw new ApiError('cloud_disabled', 'Cloud sync is not configured');
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method,
      credentials: 'same-origin',
      // The API refuses changes without this header (see requireAppHeader in server/index.ts).
      headers: body === undefined ? { 'X-LelapTrack': '1' } : { 'X-LelapTrack': '1', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('network', 'The server cannot be reached');
  }
  const data = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
  if (!res.ok) {
    // The session expired or was removed on the server.
    if (res.status === 401 && data.code === 'not_signed_in' && current) setSession(null);
    throw new ApiError(data.code ?? `http_${res.status}`, data.message ?? `HTTP ${res.status}`);
  }
  return data as T;
}

// ---------- Auth ----------

export async function getSession(): Promise<Session | null> {
  if (!cloudEnabled) return null;
  if (logoutPending()) {
    await finishPendingLogout();
    current = null;
    cacheSession(null);
    return null;
  }
  try {
    const { user } = await api<{ user: Session['user'] | null }>('/auth/session');
    current = user ? { user } : null;
  } catch (err) {
    // Unreachable: carry on with the last confirmed session; anything else counts as signed out.
    current = unreachable(err) ? cachedSession() : null;
  }
  cacheSession(current);
  return current;
}

/** Asks the API again; a network failure keeps the session this tab already has. */
export async function recheckSession(): Promise<Session | null> {
  if (!cloudEnabled) return null;
  if (logoutPending()) {
    await finishPendingLogout();
    return current;
  }
  try {
    const { user } = await api<{ user: Session['user'] | null }>('/auth/session');
    current = user ? { user } : null;
    cacheSession(current);
  } catch (err) {
    // Offline for a moment: nothing to conclude. A definite "no" from the API ends the session.
    if (!unreachable(err)) {
      current = null;
      cacheSession(null);
    }
  }
  return current;
}

export function onAuthChange(cb: (session: Session | null) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export async function signIn(username: string, password: string) {
  const { user } = await api<{ user: Session['user'] }>('/auth/login', 'POST', { username: normalizeUsername(username), password });
  setLogoutPending(false);
  setSession({ user });
}

export async function signUp(username: string, password: string, displayName: string) {
  const { user } = await api<{ user: Session['user'] }>('/auth/signup', 'POST', {
    username: normalizeUsername(username),
    password,
    displayName,
  });
  setLogoutPending(false);
  setSession({ user });
}

export async function signOut() {
  if (!cloudEnabled) return;
  try {
    await api('/auth/logout', 'POST', {});
    setLogoutPending(false);
  } catch {
    // The server did not get it, so its cookie still works: finish the sign-out once it answers.
    setLogoutPending(true);
  } finally {
    setSession(null);
  }
}

/** Changes the password; the API signs out every other device. */
export async function changePassword(currentPassword: string, newPassword: string) {
  await api('/auth/password', 'POST', { currentPassword, newPassword });
}

/** Deletes the signed-in user's account and all their data. */
export async function deleteAccount() {
  await api('/account', 'DELETE', {});
  setSession(null);
}

// ---------- Data ----------
// The user id parameters are kept for the callers in App.tsx; the API only ever uses the signed-in user.

const BATCH = 500; // the API accepts at most this many logs or ids per request

export async function fetchCloudData(_userId: string): Promise<{ profile: UserProfile | null; logs: SleepLogEntry[] }> {
  const data = await api<{ profile: UserProfile | null; logs: SleepLogEntry[] }>('/data');
  return {
    profile: data.profile ? normalizeProfile(data.profile) : null, // A broken row (edited by hand, or from an older app) is skipped instead of breaking the pages.
    logs: (Array.isArray(data.logs) ? data.logs : []).map(sanitizeEntry).filter((l): l is SleepLogEntry => l !== null),
  };
}

/** Sample entries never leave the device. */
export async function upsertLogs(_userId: string, logs: SleepLogEntry[]) {
  const rows = logs.filter((l) => !isSampleEntry(l));
  for (let i = 0; i < rows.length; i += BATCH) await api('/logs', 'PUT', { logs: rows.slice(i, i + BATCH) });
}

export async function deleteLogs(_userId: string, ids: string[]) {
  for (let i = 0; i < ids.length; i += BATCH) await api('/logs/delete', 'POST', { ids: ids.slice(i, i + BATCH) });
}

export async function deleteAllLogs(_userId: string) {
  await api('/logs', 'DELETE', {});
}

export async function upsertProfile(_userId: string, profile: UserProfile) {
  await api('/profile', 'PUT', { profile });
}

// ---------- Activities ----------

export async function fetchActivities(): Promise<ActivityEntry[]> {
  const { activities } = await api<{ activities: Array<{ id: string; kind: ActivityKind; at: string }> }>('/activities');
  return activities.map((a) => ({ id: a.id, kind: a.kind, at: a.at, synced: true }));
}

export async function sendActivity(activity: ActivityEntry) {
  await api('/activities', 'POST', { id: activity.id, kind: activity.kind, at: activity.at });
}

export async function deleteActivity(id: string) {
  await api('/activities/delete', 'POST', { ids: [id] });
}

// ---------- Admin (the API refuses these unless the signed-in user is an admin) ----------

export type AdminActivityKind = ActivityKind | 'sleep_log';

export interface AdminOverview {
  stats: { users: number; active: number; activities: number; journals: number };
  activities: Array<{ id: string; username: string; kind: AdminActivityKind; detail: string; at: string }>;
  users: Array<{ username: string; displayName: string; role: Role; createdAt: string; lastActive: string | null }>;
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  return api<AdminOverview>('/admin/overview');
}

export async function setUserRole(username: string, role: Role) {
  await api('/admin/role', 'POST', { username, role });
}

/** Returns a one-time password to hand to the user; they are signed out everywhere. */
export async function resetUserPassword(username: string): Promise<string> {
  const { temporaryPassword } = await api<{ temporaryPassword: string }>('/admin/reset-password', 'POST', { username });
  return temporaryPassword;
}

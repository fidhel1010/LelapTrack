/**
 * Optional cloud sync with the LelapTrack API (server/, run with docker-compose.yml).
 * Active only when VITE_API_URL is set (for local development: /api, which Vite forwards
 * to the API); otherwise the app runs fully on this device.
 * The session lives in an httpOnly cookie the API sets, so this file never sees a token.
 */
import { SleepLogEntry, UserProfile } from '../types/index.ts';
import { isSampleEntry, normalizeProfile, withComputedMetrics } from './entries.ts';

const env = ((import.meta as any).env ?? {}) as Record<string, string | undefined>;
const base = (env.VITE_API_URL ?? '').replace(/\/$/, '');

export const cloudEnabled = Boolean(base);

export interface Session {
  user: { id: string; username: string; displayName: string };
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

function setSession(session: Session | null) {
  current = session;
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
  try {
    const { user } = await api<{ user: Session['user'] | null }>('/auth/session');
    current = user ? { user } : null;
  } catch {
    current = null; // the API is not running: the app keeps working on this device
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
  setSession({ user });
}

export async function signUp(username: string, password: string, displayName: string) {
  const { user } = await api<{ user: Session['user'] }>('/auth/signup', 'POST', {
    username: normalizeUsername(username),
    password,
    displayName,
  });
  setSession({ user });
}

export async function signOut() {
  if (!cloudEnabled) return;
  try {
    await api('/auth/logout', 'POST', {});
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
  return { profile: data.profile ? normalizeProfile(data.profile) : null, logs: data.logs.map(withComputedMetrics) };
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

/** Checks request bodies before they reach the database. */

export const USERNAME_PATTERN = /^[a-z0-9._]{3,20}$/;
export const MAX_LOGS_PER_REQUEST = 500;
/** A real entry or profile is a few hundred bytes; anything far bigger is junk. */
export const MAX_ITEM_CHARS = 20_000;

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message = code
  ) {
    super(message);
  }
}

const bad = (message: string) => new HttpError(400, 'bad_request', message);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export interface Credentials {
  username: string;
  password: string;
  displayName: string;
}

export function parseCredentials(body: unknown, signup: boolean): Credentials {
  if (!isObject(body)) throw bad('Expected a JSON object');
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const displayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 60) : '';
  if (password.length > 200) throw bad('Password is too long');
  if (signup) {
    if (!USERNAME_PATTERN.test(username)) throw new HttpError(400, 'invalid_username');
    if (password.length < 8) throw new HttpError(400, 'weak_password');
  } else if (!username || !password) {
    throw new HttpError(401, 'invalid_credentials');
  }
  return { username, password, displayName };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

function isId(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0 && v.length <= 100;
}

/** A sleep log is stored as JSON; only the fields the database indexes on are checked. */
export function parseLogs(body: unknown): Array<Record<string, unknown> & { id: string; date: string }> {
  if (!isObject(body) || !Array.isArray(body.logs)) throw bad('Expected { logs: [...] }');
  if (body.logs.length > MAX_LOGS_PER_REQUEST) throw bad(`At most ${MAX_LOGS_PER_REQUEST} logs per request`);
  return body.logs.map((log, i) => {
    if (!isObject(log) || !isId(log.id)) throw bad(`logs[${i}].id is missing or too long`);
    if (typeof log.date !== 'string' || !isRealDate(log.date)) throw bad(`logs[${i}].date must be YYYY-MM-DD`);
    if (JSON.stringify(log).length > MAX_ITEM_CHARS) throw bad(`logs[${i}] is too large`);
    return log as Record<string, unknown> & { id: string; date: string };
  });
}

export function parseIds(body: unknown): string[] {
  if (!isObject(body) || !Array.isArray(body.ids)) throw bad('Expected { ids: [...] }');
  if (body.ids.length > MAX_LOGS_PER_REQUEST) throw bad(`At most ${MAX_LOGS_PER_REQUEST} ids per request`);
  if (!body.ids.every(isId)) throw bad('Every id must be a non-empty string of at most 100 characters');
  return body.ids as string[];
}

export function parseProfile(body: unknown): Record<string, unknown> {
  if (!isObject(body) || !isObject(body.profile)) throw bad('Expected { profile: {...} }');
  if (JSON.stringify(body.profile).length > MAX_ITEM_CHARS) throw bad('profile is too large');
  return body.profile;
}

export function parsePasswordChange(body: unknown): { currentPassword: string; newPassword: string } {
  if (!isObject(body)) throw bad('Expected a JSON object');
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
  if (!currentPassword) throw new HttpError(403, 'wrong_password');
  if (newPassword.length < 8 || newPassword.length > 200) throw new HttpError(400, 'weak_password');
  if (newPassword === currentPassword) throw new HttpError(400, 'same_password');
  return { currentPassword, newPassword };
}

/** Activities the app can log with one tap; 'sleep_log' rows are written by the API itself. */
export const ACTIVITY_KINDS = ['coffee', 'exercise', 'screen', 'dark_room'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];
/** An activity may be sent late (it waited offline), but not from the future or long ago. */
const MAX_ACTIVITY_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const CLOCK_SKEW_MS = 5 * 60 * 1000;

export function parseActivity(body: unknown, now = Date.now()): { id: string; kind: ActivityKind; detail: string; at: string | null } {
  if (!isObject(body)) throw bad('Expected a JSON object');
  if (!isId(body.id) || body.id.startsWith('log:')) throw bad('id is missing, too long or reserved');
  if (typeof body.kind !== 'string' || !(ACTIVITY_KINDS as readonly string[]).includes(body.kind)) throw bad('Unknown activity kind');
  const detail = typeof body.detail === 'string' ? body.detail.trim().slice(0, 120) : '';
  let at: string | null = null;
  if (typeof body.at === 'string') {
    const time = Date.parse(body.at);
    if (!Number.isNaN(time) && time <= now + CLOCK_SKEW_MS && time >= now - MAX_ACTIVITY_AGE_MS) at = new Date(time).toISOString();
  }
  return { id: body.id, kind: body.kind as ActivityKind, detail, at };
}

export function parseRoleChange(body: unknown): { username: string; role: 'user' | 'admin' } {
  if (!isObject(body)) throw bad('Expected a JSON object');
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  if (!USERNAME_PATTERN.test(username)) throw new HttpError(400, 'invalid_username');
  if (body.role !== 'user' && body.role !== 'admin') throw bad('role must be user or admin');
  return { username, role: body.role };
}

export function parseUsername(body: unknown): string {
  if (!isObject(body)) throw bad('Expected a JSON object');
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  if (!USERNAME_PATTERN.test(username)) throw new HttpError(400, 'invalid_username');
  return username;
}

/** ADMIN_USERNAMES: comma-separated usernames that are made admin at start-up and at sign-up. */
export function parseAdminList(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((u) => u.trim().toLowerCase())
    .filter((u) => USERNAME_PATTERN.test(u));
}

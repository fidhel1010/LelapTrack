/** Checks request bodies before they reach the database. */

export const USERNAME_PATTERN = /^[a-z0-9._]{3,20}$/;
export const MAX_LOGS_PER_REQUEST = 500;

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

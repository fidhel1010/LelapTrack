import { describe, expect, test } from 'bun:test';
import { clearFailures, hashToken, isLockedOut, readToken, recordFailure, sessionCookie } from './auth.ts';
import { loadConfig } from './config.ts';
import { apiRoleStatements } from './migrate.ts';
import { HttpError, MAX_LOGS_PER_REQUEST, parseCredentials, parseIds, parseLogs, parsePasswordChange } from './validate.ts';

const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (err) {
    return (err as HttpError).code;
  }
  return 'no error';
};

describe('config', () => {
  test('accepts a postgres URL and fills in defaults', () => {
    expect(loadConfig({ DATABASE_URL: 'postgres://u:p@db:5432/x' })).toEqual({
      databaseUrl: 'postgres://u:p@db:5432/x',
      port: 8787,
      cookieSecure: false,
      sessionDays: 30,
    });
  });

  test('lists every problem at once', () => {
    expect(() => loadConfig({ PORT: 'abc', COOKIE_SECURE: 'yes' })).toThrow(/DATABASE_URL[\s\S]*PORT[\s\S]*COOKIE_SECURE/);
  });
});

describe('credentials', () => {
  test('sign-up lower-cases the username', () => {
    expect(parseCredentials({ username: ' Budi.Tidur ', password: '12345678' }, true).username).toBe('budi.tidur');
  });

  test('sign-up rejects bad usernames and short passwords', () => {
    expect(code(() => parseCredentials({ username: 'a!', password: '12345678' }, true))).toBe('invalid_username');
    expect(code(() => parseCredentials({ username: 'budi', password: 'short' }, true))).toBe('weak_password');
  });

  test('an empty login is treated as wrong credentials', () => {
    expect(code(() => parseCredentials({ username: '', password: '' }, false))).toBe('invalid_credentials');
  });
});

describe('logs', () => {
  test('needs an id and a real date', () => {
    expect(parseLogs({ logs: [{ id: 'a', date: '2026-12-01', note: 'x' }] })).toHaveLength(1);
    expect(code(() => parseLogs({ logs: [{ date: '2026-12-01' }] }))).toBe('bad_request');
    expect(code(() => parseLogs({ logs: [{ id: 'a', date: '2026-02-30' }] }))).toBe('bad_request');
  });

  test('limits the batch size', () => {
    const ids = Array.from({ length: MAX_LOGS_PER_REQUEST + 1 }, (_, i) => `id${i}`);
    expect(code(() => parseIds({ ids }))).toBe('bad_request');
  });
});

describe('auth helpers', () => {
  test('reads the session cookie among others', () => {
    // A stub, because the test DOM's Request drops cookie headers the way a browser does.
    const req = { headers: new Map([['cookie', 'a=1; lt_session=tok-en; b=2']]) } as unknown as Request;
    expect(readToken(req)).toBe('tok-en');
  });

  test('cookie is httpOnly and only Secure when asked', () => {
    expect(sessionCookie('t', 60, false)).toContain('HttpOnly');
    expect(sessionCookie('t', 60, false)).not.toContain('Secure');
    expect(sessionCookie('t', 60, true)).toContain('Secure');
  });

  test('token hash is stable and not the token', () => {
    expect(hashToken('abc')).toBe(hashToken('abc'));
    expect(hashToken('abc')).not.toBe('abc');
  });

  test('locks a username after ten wrong passwords', () => {
    for (let i = 0; i < 10; i++) recordFailure('tester', 0);
    expect(isLockedOut('tester', 1)).toBe(true);
    expect(isLockedOut('tester', 16 * 60 * 1000)).toBe(false);
    clearFailures('tester');
  });
});

describe('password change', () => {
  test('needs the current password and a different, long enough new one', () => {
    expect(parsePasswordChange({ currentPassword: 'old-password', newPassword: 'new-password' })).toEqual({
      currentPassword: 'old-password',
      newPassword: 'new-password',
    });
    expect(code(() => parsePasswordChange({ currentPassword: '', newPassword: 'new-password' }))).toBe('wrong_password');
    expect(code(() => parsePasswordChange({ currentPassword: 'old-password', newPassword: 'short' }))).toBe('weak_password');
    expect(code(() => parsePasswordChange({ currentPassword: 'same-password', newPassword: 'same-password' }))).toBe('same_password');
  });
});

describe('API database role', () => {
  test('only gets row access, never schema changes', () => {
    const sql = apiRoleStatements('a'.repeat(32), 'lelaptrack').join('\n');
    expect(sql).toContain('grant select, insert, update, delete on all tables in schema public to lelaptrack_api');
    expect(sql).toContain('nosuperuser nocreatedb nocreaterole');
    expect(sql).toContain('revoke create on schema public');
    expect(sql).toContain('revoke all on schema_migrations');
  });

  test('refuses a password that could break out of the SQL string', () => {
    expect(() => apiRoleStatements("short'; drop table users; --", 'lelaptrack')).toThrow();
    expect(() => apiRoleStatements('tooshort', 'lelaptrack')).toThrow();
  });
});

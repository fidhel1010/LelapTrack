import { expect, test } from 'bun:test';
import { USERNAME_PATTERN, cloudEnabled, getSession, normalizeUsername, signIn } from './cloud.ts';

test('cloud sync is off when VITE_API_URL is not set', async () => {
  expect(cloudEnabled).toBe(false);
  expect(await getSession()).toBeNull();
  await expect(signIn('budi', '12345678')).rejects.toMatchObject({ code: 'cloud_disabled' });
});

test('usernames are trimmed and lower-cased before checking', () => {
  expect(normalizeUsername('  Budi.Tidur ')).toBe('budi.tidur');
  expect(USERNAME_PATTERN.test('budi.tidur')).toBe(true);
  expect(USERNAME_PATTERN.test('ab')).toBe(false);
  expect(USERNAME_PATTERN.test('budi tidur')).toBe(false);
});

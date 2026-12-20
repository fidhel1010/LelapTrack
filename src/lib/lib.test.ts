import test from 'node:test';
import assert from 'node:assert/strict';
import { SleepLogEntry } from '../types/index.ts';
import { createEntry, isSampleEntry, normalizeProfile } from './entries.ts';
import {
  addDays,
  bedtimeDeviation,
  consistencyScore,
  currentStreak,
  cyclesForTarget,
  hygieneImpact,
  logsBetween,
  longestStreak,
  positionOnWindow,
  readinessIndex,
  recommendedSchedule,
  summarize,
} from './insights.ts';
import { badgeVault } from './achievements.ts';
import { BackupError, buildBackup, mergeLogs, parseBackup } from './backup.ts';
import { buildIcsEvent } from './ics.ts';
import { logsToCsv } from './csv.ts';
import { msUntilNextClockTime, timezoneLabel, todayInTimezone } from './timezone.ts';
import { buildNotices } from './notices.ts';
import { generateSampleLogs } from '../data/sampleData.ts';
import { habitsForNight } from './activities.ts';

const hygiene = { caffeineLimit: true, screenOffMinutes: 30, physicalActivity: false, coolDarkRoom: true };
const entry = (date: string, bedtime: string, wakeTime: string, freshness = 4, h = hygiene): SleepLogEntry =>
  createEntry({ id: `e-${date}`, date, bedtime, wakeTime, latencyMinutes: 15, freshnessScore: freshness, hygieneFactors: h });

test('addDays crosses month and year boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('logsBetween is inclusive', () => {
  const logs = [entry('2026-12-01', '23:00', '07:00'), entry('2026-12-05', '23:00', '07:00'), entry('2026-12-10', '23:00', '07:00')];
  assert.deepEqual(logsBetween(logs, '2026-12-01', '2026-12-05').map((l) => l.date), ['2026-12-01', '2026-12-05']);
});

test('consistencyScore is 100 for identical schedules and drops with variation', () => {
  const same = [entry('2026-12-01', '23:00', '07:00'), entry('2026-12-02', '23:00', '07:00')];
  assert.equal(consistencyScore(same), 100);
  const varied = [entry('2026-12-01', '22:00', '06:00'), entry('2026-12-02', '00:30', '08:30')];
  assert.ok(consistencyScore(varied)! < 50);
  assert.equal(consistencyScore([same[0]]), null);
});

test('consistencyScore treats bedtimes across midnight as close', () => {
  const logs = [entry('2026-12-01', '23:50', '07:00'), entry('2026-12-02', '00:10', '07:00')];
  assert.ok(consistencyScore(logs)! >= 90);
});

test('summarize computes averages, debt and optimal rate', () => {
  const logs = [entry('2026-12-01', '23:00', '07:00'), entry('2026-12-02', '23:00', '06:00')];
  const s = summarize(logs, 8);
  assert.equal(s.count, 2);
  assert.equal(s.avgDurationMin, 450);
  assert.equal(s.sleepDebtMin, -30);
  assert.equal(Math.round(s.targetPercent), 94);
  assert.equal(summarize([], 8).count, 0);
});

test('recommendedSchedule picks whole cycles closest to the target', () => {
  assert.equal(cyclesForTarget(8), 5);
  assert.equal(cyclesForTarget(9), 6);
  const rec = recommendedSchedule('06:15', 8);
  assert.equal(rec.cycles, 5);
  assert.equal(rec.bedtime, '22:30'); // 06:15 - 450 - 15
  assert.equal(recommendedSchedule('07:00', 8).bedtime, '23:15'); // :00 anchors are respected
});

test('hygieneImpact compares freshness with and without each habit', () => {
  const logs = [
    entry('2026-12-01', '23:00', '07:00', 5, hygiene),
    entry('2026-12-02', '23:00', '07:00', 2, { ...hygiene, caffeineLimit: false }),
  ];
  const caffeine = hygieneImpact(logs).find((h) => h.key === 'noCaffeine')!;
  assert.equal(caffeine.withAvg, 5);
  assert.equal(caffeine.withoutAvg, 2);
  const room = hygieneImpact(logs).find((h) => h.key === 'coolDarkRoom')!;
  assert.equal(room.withoutAvg, null);
});

test('positionOnWindow and bedtimeDeviation wrap around midnight', () => {
  assert.equal(positionOnWindow('20:00', '20:00', 840), 0);
  assert.equal(positionOnWindow('03:00', '20:00', 840), 0.5);
  assert.equal(bedtimeDeviation('00:15', '23:45'), 30);
  assert.equal(bedtimeDeviation('23:15', '23:45'), -30);
});

test('sample data is recent, marked as sample and consistent', () => {
  const logs = generateSampleLogs('2026-12-13', 'en');
  assert.equal(logs.length, 28);
  assert.equal(logs[0].date, '2026-12-12');
  assert.ok(logs.every(isSampleEntry));
  assert.ok(!isSampleEntry({ id: 'entry-1234' }));
  assert.ok(isSampleEntry({ id: 'log-3' })); // legacy seed ids
});

test('normalizeProfile fills defaults for old saved profiles', () => {
  const p = normalizeProfile({ displayName: 'Ana', targetSleepHours: 99 } as any);
  assert.equal(p.displayName, 'Ana');
  assert.equal(p.targetSleepHours, 8);
  assert.ok(p.language === 'id' || p.language === 'en');
  assert.equal(p.theme, 'system');
  assert.equal(normalizeProfile({ wakeTimeAnchor: 'xx' } as any).wakeTimeAnchor, '06:15');
});

test('backup round trip keeps entries and recomputes derived fields', () => {
  const logs = [entry('2026-12-01', '23:00', '07:00')];
  const backup = buildBackup(normalizeProfile({ displayName: 'Ana' } as any), logs);
  const tampered = JSON.parse(JSON.stringify(backup));
  tampered.logs[0].durationMinutes = 1;
  tampered.logs.push({ date: 'bad', bedtime: '23:00', wakeTime: '07:00' });
  const parsed = parseBackup(JSON.stringify(tampered));
  assert.equal(parsed.logs.length, 1);
  assert.equal(parsed.skipped, 1);
  assert.equal(parsed.logs[0].durationMinutes, 480);
  assert.equal(parsed.profile?.displayName, 'Ana');
});

test('parseBackup rejects foreign files and accepts legacy profile JSON', () => {
  assert.throws(() => parseBackup('nope'), (e: unknown) => e instanceof BackupError && e.code === 'invalid-json');
  assert.throws(() => parseBackup('{"a":1}'), (e: unknown) => e instanceof BackupError && e.code === 'not-lelaptrack');
  const legacy = parseBackup(JSON.stringify({ displayName: 'Dimas', targetSleepHours: 7.5, wakeTimeAnchor: '06:00' }));
  assert.equal(legacy.profile?.targetSleepHours, 7.5);
  assert.equal(legacy.logs.length, 0);
});

test('mergeLogs lets imported entries win on equal id', () => {
  const a = entry('2026-12-01', '23:00', '07:00', 2);
  const b = { ...a, freshnessScore: 5 };
  const merged = mergeLogs([a], [b, entry('2026-12-02', '23:00', '07:00')]);
  assert.equal(merged.length, 2);
  assert.equal(merged.find((m) => m.id === a.id)!.freshnessScore, 5);
});

test('CSV escapes quotes and starts with a BOM', () => {
  const e = createEntry({ date: '2026-12-01', bedtime: '23:00', wakeTime: '07:00', latencyMinutes: 15, freshnessScore: 4, hygieneFactors: hygiene, subjectiveNotes: 'kata "kutip", koma' });
  const csv = logsToCsv([e], ['a', 'b']);
  assert.ok(csv.startsWith('﻿'));
  assert.ok(csv.includes('"kata ""kutip"", koma"'));
});

test('ICS event has timezone, daily rule and alarm', () => {
  const ics = buildIcsEvent({
    uid: 'x@y', title: 'Tidur; sekarang', description: 'a,b', date: '2026-12-13', time: '22:30',
    timezone: 'Asia/Jakarta', daily: true, alarmMinutesBefore: 45, now: new Date('2026-12-13T00:00:00Z'),
  });
  assert.ok(ics.includes('DTSTART;TZID=Asia/Jakarta:20261213T223000'));
  assert.ok(ics.includes('RRULE:FREQ=DAILY'));
  assert.ok(ics.includes('TRIGGER:-PT45M'));
  assert.ok(ics.includes('SUMMARY:Tidur\\; sekarang'));
});

test('timezone helpers', () => {
  assert.equal(timezoneLabel('Asia/Jakarta'), 'WIB');
  assert.equal(timezoneLabel('Asia/Makassar'), 'WITA');
  assert.equal(timezoneLabel('Asia/Jayapura'), 'WIT');
  const instant = new Date('2026-12-13T20:00:00Z'); // 03:00 next day in Jakarta
  assert.equal(todayInTimezone('Asia/Jakarta', instant), '2026-12-14');
  assert.equal(todayInTimezone('America/New_York', instant), '2026-12-13');
  assert.equal(msUntilNextClockTime('04:00', 'Asia/Jakarta', instant), 60 * 60 * 1000);
  assert.equal(msUntilNextClockTime('03:00', 'Asia/Jakarta', instant), 24 * 60 * 60 * 1000);
});

test('notices: missing journal, bedtime and sleep debt', () => {
  const user = normalizeProfile({ wakeTimeAnchor: '06:15', targetSleepHours: 8 } as any);
  const short = ['2026-12-10', '2026-12-11', '2026-12-12'].map((d) => entry(d, '00:30', '06:00'));
  const notices = buildNotices(short, user, '2026-12-13', 9 * 60);
  const kinds = notices.map((n) => n.kind);
  assert.ok(kinds.includes('missing-today'));
  assert.ok(kinds.includes('bedtime'));
  assert.ok(kinds.includes('sleep-debt'));
  assert.ok(kinds.includes('consistency'));
  // Before the usual wake time there is no "missing" notice yet
  assert.ok(!buildNotices(short, user, '2026-12-13', 5 * 60).some((n) => n.kind === 'missing-today'));
});

test('streaks count consecutive journal days and survive until the end of today', () => {
  const logs = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-06'].map((d) => entry(d, '23:00', '07:00'));
  assert.equal(longestStreak(logs), 3);
  assert.equal(longestStreak([]), 0);
  assert.equal(currentStreak(logs, '2026-12-06'), 2);
  assert.equal(currentStreak(logs, '2026-12-07'), 2, 'no entry yet today keeps yesterday’s run');
  assert.equal(currentStreak(logs, '2026-12-08'), 0);
  // Two entries on the same date count once
  assert.equal(longestStreak([...logs, { ...entry('2026-12-06', '22:00', '06:00'), id: 'dup' }]), 3);
});

test('readinessIndex needs 3 recent nights and rewards on-target, fresh, steady sleep', () => {
  const today = '2026-12-10';
  assert.equal(readinessIndex([entry('2026-12-09', '23:00', '07:00'), entry('2026-12-10', '23:00', '07:00')], 8, today), null);
  // Old entries outside the 7-day window do not count
  assert.equal(readinessIndex(['2026-11-01', '2026-11-02', '2026-11-03'].map((d) => entry(d, '23:00', '07:00')), 8, today), null);

  const ideal = readinessIndex(['2026-12-08', '2026-12-09', '2026-12-10'].map((d) => entry(d, '23:00', '07:00', 5)), 8, today)!;
  assert.equal(ideal.score, 100);
  assert.deepEqual(ideal.parts, { duration: 100, freshness: 100, consistency: 100, latency: 100 });
  assert.equal(ideal.nights, 3);

  const rough = readinessIndex(
    [entry('2026-12-08', '01:30', '06:00', 2), entry('2026-12-09', '23:00', '05:30', 2), entry('2026-12-10', '02:00', '07:00', 1)],
    8,
    today
  )!;
  assert.ok(rough.score >= 0 && rough.score < 50, `rough week scored ${rough.score}`);
  assert.ok(rough.parts.duration < ideal.parts.duration);
});

test('badgeVault unlocks from journal data only and reports progress', () => {
  const user = { targetSleepHours: 8, wakeTimeAnchor: '07:00', notifications: { circadianBedtimeWindow: true, caffeineCutoff: false, weeklyReport: false } };
  const empty = badgeVault([], user, 'default', '2026-12-10');
  assert.ok(empty.every((b) => !b.unlocked));
  assert.deepEqual(
    empty.find((b) => b.id === 'steady'),
    { id: 'steady', current: 0, goal: 5, unit: 'nights', unlocked: false }
  );

  // A week of identical nights in the suggested window (bedtime 23:15 for 07:00 / 8 h)
  const week = Array.from({ length: 7 }, (_, i) => entry(addDays('2026-12-04', i), '23:00', '07:00'));
  const vault = Object.fromEntries(badgeVault(week, user, 'granted', '2026-12-10').map((b) => [b.id, b]));
  for (const id of ['first-entry', 'streak-7', 'steady', 'on-target', 'in-window', 'reminders']) {
    assert.equal(vault[id].unlocked, true, id);
  }
  assert.equal(vault.steady.unit, 'points');

  // Reminders need both the browser permission and a reminder switched on
  const blocked = badgeVault(week, user, 'denied', '2026-12-10').find((b) => b.id === 'reminders')!;
  assert.equal(blocked.unlocked, false);
  const partial = badgeVault(week.slice(0, 3), user, 'default', '2026-12-10').find((b) => b.id === 'streak-7')!;
  assert.deepEqual([partial.current, partial.goal, partial.unlocked], [3, 7, false]);
});

test('habitsForNight picks the habits tapped in during the night an entry describes', () => {
  // Asia/Jakarta is UTC+7: 13:00Z = 20:00 WIB, 06:00Z = 13:00 WIB, 22:00Z (19th) = 05:00 WIB on the 20th.
  const list = [
    { id: 'a', kind: 'coffee' as const, at: '2026-12-19T13:00:00Z' }, // 20:00 the evening before: counts
    { id: 'b', kind: 'exercise' as const, at: '2026-12-19T22:00:00Z' }, // 05:00 before waking: counts
    { id: 'c', kind: 'dark_room' as const, at: '2026-12-20T05:00:00Z' }, // 12:00 after waking: next night
  ];
  const night = habitsForNight(list, '2026-12-20', '06:15', 'Asia/Jakarta');
  assert.deepEqual([...night].sort(), ['coffee', 'exercise']);
  // Morning coffee (before 14:00) is not "afternoon/evening caffeine".
  const early = habitsForNight([{ id: 'd', kind: 'coffee', at: '2026-12-19T05:00:00Z' }], '2026-12-20', '06:15', 'Asia/Jakarta');
  assert.equal(early.size, 0);
});

test('sleep recap: animal type, verdict and recommendations from the last 14 days', async () => {
  const { sleepRecap } = await import('./sleepRecap.ts');
  const nights = (bed: string, wake: string, freshness = 4, n = 7) =>
    Array.from({ length: n }, (_, i) => entry(addDays('2026-12-20', -i), bed, wake, freshness));

  assert.equal(sleepRecap(nights('22:30', '06:30', 4, 2), 8, '2026-12-20'), null, 'needs 3 nights');

  const bear = sleepRecap(nights('22:45', '06:45', 5), 8, '2026-12-20')!;
  assert.equal(bear.animal, 'bear');
  assert.equal(bear.verdict, 'optimal');
  assert.deepEqual(bear.tips.map((t) => t.id), ['animal', 'keepGoing']);

  assert.equal(sleepRecap(nights('21:00', '05:00'), 8, '2026-12-20')!.animal, 'lion');
  assert.equal(sleepRecap(nights('01:30', '09:30'), 8, '2026-12-20')!.animal, 'wolf');

  const short = sleepRecap(nights('01:00', '05:30', 2), 8, '2026-12-20')!;
  assert.equal(short.verdict, 'notYet');
  assert.equal(short.tips[0].id, 'bedEarlier');

  const mixed = [entry('2026-12-20', '21:00', '05:00'), entry('2026-12-19', '02:00', '10:00'), entry('2026-12-18', '22:00', '06:00'), entry('2026-12-17', '01:30', '09:30')];
  assert.equal(sleepRecap(mixed, 8, '2026-12-20')!.animal, 'dolphin');
});

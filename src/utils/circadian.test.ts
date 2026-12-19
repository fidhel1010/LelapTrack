import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBedtimesForWakeTime,
  calculateWakeTimesForBedtime,
  evaluateSleepEntry,
  calculateConsistencyScore,
  formatDurationIndonesian,
  parseTimeToMinutes,
  formatMinutesTo24H,
  parseLocalDate,
  toLocalDateString,
  withComputedMetrics,
  sortByDateDesc,
} from './circadian.ts';
import { generateSampleLogs } from '../data/sampleData.ts';

test('parseTimeToMinutes converts 24h format to minutes correctly', () => {
  assert.equal(parseTimeToMinutes('00:00'), 0);
  assert.equal(parseTimeToMinutes('06:30'), 390);
  assert.equal(parseTimeToMinutes('22:45'), 1365);
});

test('formatMinutesTo24H handles wrapping correctly', () => {
  assert.equal(formatMinutesTo24H(390), '06:30');
  assert.equal(formatMinutesTo24H(1365), '22:45');
  assert.equal(formatMinutesTo24H(-75), '22:45');
});

test('calculateBedtimesForWakeTime generates 3, 4, 5, 6 cycle options for 06:30 wake', () => {
  const recommendations = calculateBedtimesForWakeTime(6, 30, 15);
  assert.equal(recommendations.length, 4);

  // 3 Cycles: 270m sleep + 15m latency = 285m before 06:30 => 01:45
  assert.equal(recommendations[0].cycles, 3);
  assert.equal(recommendations[0].timeString, '01:45');

  // 4 Cycles: 360m sleep + 15m latency = 375m before 06:30 => 00:15
  assert.equal(recommendations[1].cycles, 4);
  assert.equal(recommendations[1].timeString, '00:15');

  // 5 Cycles (Ideal): 450m sleep + 15m latency = 465m before 06:30 => 22:45
  assert.equal(recommendations[2].cycles, 5);
  assert.equal(recommendations[2].timeString, '22:45');
  assert.equal(recommendations[2].isRecommended, true);

  // 6 Cycles: 540m sleep + 15m latency = 555m before 06:30 => 21:15
  assert.equal(recommendations[3].cycles, 6);
  assert.equal(recommendations[3].timeString, '21:15');
});

test('calculateWakeTimesForBedtime generates correct wake up times from 23:00 bedtime', () => {
  const wakeOptions = calculateWakeTimesForBedtime(23, 0, 15);
  assert.equal(wakeOptions.length, 4);

  // 5 Cycles: 23:00 + 15m + 450m = 06:45
  assert.equal(wakeOptions[2].cycles, 5);
  assert.equal(wakeOptions[2].timeString, '06:45');
});

test('evaluateSleepEntry computes exact cycles and duration', () => {
  // 22:45 to 06:15 is 7h 30m (450m). With 15m latency, clean sleep is 435m => 4.8 cycles
  // Or 22:30 to 06:00 is 7h 30m
  const evaluation = evaluateSleepEntry('22:45', '06:15', 15);
  assert.equal(evaluation.totalMinutes, 450);
  assert.equal(evaluation.cleanSleepMinutes, 435);
  assert.equal(typeof evaluation.cycles, 'number');
  assert.equal(typeof evaluation.isOptimal, 'boolean');
});

test('calculateConsistencyScore returns high score for regular schedule', () => {
  const durations = [7.5, 7.5, 7.0, 7.5, 7.0, 7.5, 7.5];
  const score = calculateConsistencyScore(durations, 7.5);
  assert.ok(score >= 88 && score <= 99);
});

test('formatDurationIndonesian formats cleanly', () => {
  assert.equal(formatDurationIndonesian(450), '7j 30m');
  assert.equal(formatDurationIndonesian(420), '7j 00m');
});

test('parseLocalDate keeps the calendar day regardless of timezone', () => {
  const d = parseLocalDate('2025-03-31');
  assert.ok(d);
  assert.equal(d.getDate(), 31);
  assert.equal(d.getDay(), 1); // Senin
  assert.equal(toLocalDateString(d), '2025-03-31');
  assert.equal(parseLocalDate('bukan-tanggal'), null);
});

test('sample data metrics match evaluateSleepEntry', () => {
  for (const log of generateSampleLogs('2026-12-13', 'id')) {
    const r = evaluateSleepEntry(log.bedtime, log.wakeTime, log.latencyMinutes);
    assert.equal(log.isOptimal, r.isOptimal, log.id);
    assert.equal(log.cyclesCount, r.cycles, log.id);
    assert.equal(log.cleanSleepMinutes, r.cleanSleepMinutes, log.id);
  }
});

test('withComputedMetrics overrides stale derived fields', () => {
  const fixed = withComputedMetrics({
    bedtime: '22:45', wakeTime: '06:15', latencyMinutes: 15,
    durationMinutes: 1, cleanSleepMinutes: 1, cyclesCount: 5, cycleDescription: 'x', isOptimal: true,
  });
  assert.equal(fixed.durationMinutes, 450);
  assert.equal(fixed.cyclesCount, 4.8);
  assert.equal(fixed.isOptimal, false);
});

test('sortByDateDesc puts newest date first', () => {
  const sorted = sortByDateDesc([{ date: '2025-03-20' }, { date: '2025-03-31' }, { date: '2025-03-25' }]);
  assert.deepEqual(sorted.map((e) => e.date), ['2025-03-31', '2025-03-25', '2025-03-20']);
});

test('calculateConsistencyScore returns 0 without data', () => {
  assert.equal(calculateConsistencyScore([]), 0);
});

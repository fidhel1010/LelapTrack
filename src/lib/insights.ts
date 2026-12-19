/**
 * Pure analytics over sleep journal entries. Everything shown as a statistic in the
 * UI is computed here, so it can be unit tested and never drifts from the data.
 */
import { SleepLogEntry } from '../types/index.ts';
import {
  calculateBedtimesForWakeTime,
  formatMinutesTo24H,
  parseLocalDate,
  parseTimeToMinutes,
  toLocalDateString,
} from '../utils/circadian.ts';

export const DEFAULT_LATENCY = 15;

export function addDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr) ?? new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateString(d);
}

/** Entries whose date is within [start, end] (inclusive, "YYYY-MM-DD"). */
export function logsBetween(logs: SleepLogEntry[], start: string, end: string): SleepLogEntry[] {
  return logs.filter((l) => l.date >= start && l.date <= end);
}

const mean = (values: number[]) =>
  values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0;

const stdDev = (values: number[]) => {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(mean(values.map((v) => (v - m) ** 2)));
};

/** Bedtimes after noon stay as is; early-morning bedtimes are moved past midnight. */
const bedtimeOnNightAxis = (hhmm: string) => {
  const m = parseTimeToMinutes(hhmm);
  return m < 12 * 60 ? m + 24 * 60 : m;
};

/** Wake times in the evening are treated as "before midnight" (shift workers). */
const wakeOnMorningAxis = (hhmm: string) => {
  const m = parseTimeToMinutes(hhmm);
  return m >= 18 * 60 ? m - 24 * 60 : m;
};

/**
 * Schedule consistency 0-100 from the variability of bed and wake times.
 * 0 minutes of spread = 100; every minute of average standard deviation costs a point.
 * Needs at least two entries.
 */
export function consistencyScore(logs: SleepLogEntry[]): number | null {
  if (logs.length < 2) return null;
  const sdBed = stdDev(logs.map((l) => bedtimeOnNightAxis(l.bedtime)));
  const sdWake = stdDev(logs.map((l) => wakeOnMorningAxis(l.wakeTime)));
  const avgSd = (sdBed + sdWake) / 2;
  return Math.round(Math.max(0, Math.min(100, 100 - avgSd)));
}

export type SleepSummary = {
  count: number;
  avgDurationMin: number;
  avgCleanMin: number;
  avgCycles: number;
  avgFreshness: number;
  avgLatency: number;
  optimalCount: number;
  optimalRate: number; // 0-1
  targetPercent: number; // avg duration vs target, %
  sleepDebtMin: number; // avg duration - target (negative = deficit)
  consistency: number | null;
  bedtimeSdMin: number;
  wakeSdMin: number;
};

export function summarize(logs: SleepLogEntry[], targetHours: number): SleepSummary {
  const count = logs.length;
  const avgDurationMin = Math.round(mean(logs.map((l) => l.durationMinutes)));
  const targetMin = Math.round(targetHours * 60);
  const optimalCount = logs.filter((l) => l.isOptimal).length;
  return {
    count,
    avgDurationMin,
    avgCleanMin: Math.round(mean(logs.map((l) => l.cleanSleepMinutes))),
    avgCycles: Math.round(mean(logs.map((l) => l.cyclesCount)) * 10) / 10,
    avgFreshness: Math.round(mean(logs.map((l) => l.freshnessScore)) * 10) / 10,
    avgLatency: Math.round(mean(logs.map((l) => l.latencyMinutes))),
    optimalCount,
    optimalRate: count ? optimalCount / count : 0,
    targetPercent: count && targetMin > 0 ? (avgDurationMin / targetMin) * 100 : 0,
    sleepDebtMin: count ? avgDurationMin - targetMin : 0,
    consistency: consistencyScore(logs),
    bedtimeSdMin: Math.round(stdDev(logs.map((l) => bedtimeOnNightAxis(l.bedtime)))),
    wakeSdMin: Math.round(stdDev(logs.map((l) => wakeOnMorningAxis(l.wakeTime)))),
  };
}

export type QualityLevel = 'excellent' | 'good' | 'fair' | 'poor';

export function qualityLevel(avgFreshness: number): QualityLevel {
  if (avgFreshness >= 4.5) return 'excellent';
  if (avgFreshness >= 3.5) return 'good';
  if (avgFreshness >= 2.5) return 'fair';
  return 'poor';
}

/** Number of whole 90-minute cycles closest to the target sleep duration (3-6). */
export function cyclesForTarget(targetHours: number): number {
  return Math.max(3, Math.min(6, Math.round((targetHours * 60) / 90)));
}

export type RecommendedSchedule = {
  bedtime: string; // "HH:MM" to get into bed
  wakeTime: string;
  cycles: number;
  sleepMinutes: number;
  latencyMinutes: number;
};

/** Bedtime that gives whole cycles closest to the target and wakes at the anchor. */
export function recommendedSchedule(
  wakeAnchor: string,
  targetHours: number,
  latencyMinutes: number = DEFAULT_LATENCY
): RecommendedSchedule {
  const wakeM = parseTimeToMinutes(wakeAnchor);
  const cycles = cyclesForTarget(targetHours);
  const rec = calculateBedtimesForWakeTime(Math.floor(wakeM / 60), wakeM % 60, latencyMinutes).find(
    (r) => r.cycles === cycles
  )!;
  return {
    bedtime: rec.timeString,
    wakeTime: formatMinutesTo24H(wakeM),
    cycles,
    sleepMinutes: rec.totalDurationMinutes,
    latencyMinutes,
  };
}

/** Clock time `minutesBefore` minutes before "HH:MM" (wraps around midnight). */
export function clockMinus(hhmm: string, minutesBefore: number): string {
  return formatMinutesTo24H(parseTimeToMinutes(hhmm) - minutesBefore);
}

export type HygieneKey = 'noCaffeine' | 'screenOff' | 'coolDarkRoom' | 'noLateExercise';

export type HygieneImpact = {
  key: HygieneKey;
  withAvg: number | null; // avg freshness when the healthy habit was kept
  withCount: number;
  withoutAvg: number | null;
  withoutCount: number;
};

const HYGIENE_TESTS: { key: HygieneKey; kept: (l: SleepLogEntry) => boolean }[] = [
  { key: 'noCaffeine', kept: (l) => l.hygieneFactors.caffeineLimit },
  { key: 'screenOff', kept: (l) => l.hygieneFactors.screenOffMinutes >= 30 },
  { key: 'coolDarkRoom', kept: (l) => l.hygieneFactors.coolDarkRoom },
  { key: 'noLateExercise', kept: (l) => !l.hygieneFactors.physicalActivity },
];

/** Average morning freshness with vs. without each healthy habit. */
export function hygieneImpact(logs: SleepLogEntry[]): HygieneImpact[] {
  return HYGIENE_TESTS.map(({ key, kept }) => {
    const withLogs = logs.filter(kept);
    const withoutLogs = logs.filter((l) => !kept(l));
    const avg = (ls: SleepLogEntry[]) =>
      ls.length ? Math.round(mean(ls.map((l) => l.freshnessScore)) * 10) / 10 : null;
    return {
      key,
      withAvg: avg(withLogs),
      withCount: withLogs.length,
      withoutAvg: avg(withoutLogs),
      withoutCount: withoutLogs.length,
    };
  });
}

/** Signed minutes between a time and a reference, on the night axis (bedtimes). */
export function bedtimeDeviation(bedtime: string, reference: string): number {
  return bedtimeOnNightAxis(bedtime) - bedtimeOnNightAxis(reference);
}

/**
 * Position (0-1) of a clock time on a window starting at `startHHMM` and lasting
 * `spanMinutes` (e.g. 20:00 + 14h). Values outside the window are clamped.
 */
export function positionOnWindow(hhmm: string, startHHMM: string, spanMinutes: number): number {
  let delta = parseTimeToMinutes(hhmm) - parseTimeToMinutes(startHHMM);
  if (delta < 0) delta += 24 * 60;
  return Math.max(0, Math.min(1, delta / spanMinutes));
}

export function hasEntryForDate(logs: SleepLogEntry[], date: string, exceptId?: string): boolean {
  return logs.some((l) => l.date === date && l.id !== exceptId);
}

/**
 * Consecutive journal days ending today. A streak stays alive until the end of today,
 * so a missing entry for today still counts the run that ended yesterday.
 */
export function currentStreak(logs: SleepLogEntry[], today: string): number {
  const dates = new Set(logs.map((l) => l.date));
  let day = dates.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (dates.has(day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

/** Longest run of consecutive journal days ever recorded. */
export function longestStreak(logs: SleepLogEntry[]): number {
  const dates = [...new Set(logs.map((l) => l.date))].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const date of dates) {
    run = prev !== null && addDays(prev, 1) === date ? run + 1 : 1;
    best = Math.max(best, run);
    prev = date;
  }
  return best;
}

export const READINESS_MIN_NIGHTS = 3;

export type ReadinessIndex = {
  score: number; // 0-100
  nights: number;
  parts: { duration: number; freshness: number; consistency: number; latency: number }; // each 0-100
};

const clamp100 = (v: number) => Math.round(Math.max(0, Math.min(100, v)));

/**
 * Sleep readiness 0-100 from the last 7 days of the journal (not a biometric measurement):
 * duration vs target 40%, morning freshness 30%, schedule consistency 20%, sleep latency 10%.
 * Short sleep costs twice as much as the same amount of oversleep. Needs READINESS_MIN_NIGHTS entries.
 */
export function readinessIndex(logs: SleepLogEntry[], targetHours: number, today: string): ReadinessIndex | null {
  const week = logsBetween(logs, addDays(today, -6), today);
  if (week.length < READINESS_MIN_NIGHTS) return null;
  const s = summarize(week, targetHours);
  const targetMin = targetHours * 60;
  const gap = targetMin - s.avgDurationMin;
  const parts = {
    duration: clamp100(100 - (Math.abs(gap) / targetMin) * (gap > 0 ? 200 : 100)),
    freshness: clamp100(((s.avgFreshness - 1) / 4) * 100),
    consistency: clamp100(s.consistency ?? 0),
    latency: clamp100(100 - (Math.max(0, s.avgLatency - DEFAULT_LATENCY) / 45) * 100),
  };
  const score = clamp100(parts.duration * 0.4 + parts.freshness * 0.3 + parts.consistency * 0.2 + parts.latency * 0.1);
  return { score, nights: week.length, parts };
}

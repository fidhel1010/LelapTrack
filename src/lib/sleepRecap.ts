import { SleepLogEntry } from '../types/index.ts';
import { DEFAULT_LATENCY, addDays, logsBetween, summarize } from './insights.ts';
import { parseTimeToMinutes } from '../utils/circadian.ts';

/**
 * A plain-language recap of the last two weeks of the journal: which animal the sleep
 * pattern resembles, how close it is to optimal, and what to try next. Everything is
 * worked out from the user's own entries; it is a journaling aid, not a diagnosis.
 */

export const RECAP_DAYS = 14;
export const RECAP_MIN_NIGHTS = 3;

/** lion: early riser · bear: follows the sun · wolf: late night · dolphin: light, restless sleep */
export type SleepAnimal = 'lion' | 'bear' | 'wolf' | 'dolphin';
export type RecapVerdict = 'optimal' | 'almost' | 'notYet';
export type RecapTip =
  | { id: 'bedEarlier'; gapMin: number }
  | { id: 'tooLong'; extraMin: number }
  | { id: 'regular'; spreadMin: number }
  | { id: 'windDown'; latencyMin: number }
  | { id: 'cycleWake'; share: number }
  | { id: 'caffeine'; share: number }
  | { id: 'screen'; share: number }
  | { id: 'room'; share: number }
  | { id: 'animal'; animal: SleepAnimal }
  | { id: 'keepGoing' };

export interface SleepRecap {
  nights: number;
  animal: SleepAnimal;
  verdict: RecapVerdict;
  /** 0-100: duration vs target 40%, freshness 30%, consistency 20%, latency 10%. */
  score: number;
  avgCleanMin: number;
  targetMin: number;
  /** Positive = short of the target. */
  gapMin: number;
  consistency: number | null;
  avgLatency: number;
  avgFreshness: number;
  optimalRate: number;
  /** Middle of the night as clock minutes (0-1439). */
  midpointMin: number;
  tips: RecapTip[];
}

const DAY = 24 * 60;
const clamp100 = (v: number) => Math.round(Math.max(0, Math.min(100, v)));
const share = (logs: SleepLogEntry[], test: (l: SleepLogEntry) => boolean) => logs.filter(test).length / logs.length;

/** Midpoint of one night, as minutes from midnight on a -12h..+12h axis (so 23:30 is -30). */
function midpoint(l: SleepLogEntry): number {
  let m = (parseTimeToMinutes(l.bedtime) + l.durationMinutes / 2) % DAY;
  if (m > DAY / 2) m -= DAY;
  return m;
}

/** Thresholds on the sleep midpoint: before 02:15 lion, after 04:00 wolf, in between bear. */
const LION_BEFORE = 2 * 60 + 15;
const WOLF_AFTER = 4 * 60;

export function sleepRecap(logs: SleepLogEntry[], targetHours: number, today: string): SleepRecap | null {
  const recent = logsBetween(logs, addDays(today, -(RECAP_DAYS - 1)), today);
  if (recent.length < RECAP_MIN_NIGHTS) return null;
  const s = summarize(recent, targetHours);
  const targetMin = Math.round(targetHours * 60);
  const gapMin = targetMin - s.avgCleanMin;

  const mids = recent.map(midpoint);
  const mid = mids.reduce((a, b) => a + b, 0) / mids.length;
  const restless = (s.consistency !== null && s.consistency < 55) || s.avgLatency > 30 || s.avgFreshness < 2.5;
  const animal: SleepAnimal = restless ? 'dolphin' : mid < LION_BEFORE ? 'lion' : mid > WOLF_AFTER ? 'wolf' : 'bear';

  const parts = {
    duration: clamp100(100 - (Math.abs(gapMin) / targetMin) * (gapMin > 0 ? 200 : 100)),
    freshness: clamp100(((s.avgFreshness - 1) / 4) * 100),
    consistency: clamp100(s.consistency ?? 0),
    latency: clamp100(100 - (Math.max(0, s.avgLatency - DEFAULT_LATENCY) / 45) * 100),
  };
  const score = clamp100(parts.duration * 0.4 + parts.freshness * 0.3 + parts.consistency * 0.2 + parts.latency * 0.1);
  const verdict: RecapVerdict = score >= 80 && gapMin <= 30 ? 'optimal' : score >= 60 ? 'almost' : 'notYet';

  // Most useful first; three at most, the animal's own tip fills a free place.
  const tips: RecapTip[] = [];
  if (gapMin > 30) tips.push({ id: 'bedEarlier', gapMin });
  if (gapMin < -90) tips.push({ id: 'tooLong', extraMin: -gapMin });
  if (s.consistency !== null && s.consistency < 70) tips.push({ id: 'regular', spreadMin: s.bedtimeSdMin });
  if (s.avgLatency > 20) tips.push({ id: 'windDown', latencyMin: s.avgLatency });
  const midCycle = share(recent, (l) => {
    const r = l.cleanSleepMinutes % 90;
    return r > 20 && r < 70;
  });
  if (midCycle >= 0.5) tips.push({ id: 'cycleWake', share: midCycle });
  const caffeine = share(recent, (l) => !l.hygieneFactors.caffeineLimit);
  if (caffeine >= 0.4) tips.push({ id: 'caffeine', share: caffeine });
  const screen = share(recent, (l) => l.hygieneFactors.screenOffMinutes < 30);
  if (screen >= 0.5) tips.push({ id: 'screen', share: screen });
  const room = share(recent, (l) => !l.hygieneFactors.coolDarkRoom);
  if (room >= 0.5) tips.push({ id: 'room', share: room });
  const picked = tips.slice(0, 2);
  picked.push(tips[2] ?? { id: 'animal', animal });
  if (picked.length < 3 && verdict === 'optimal') picked.push({ id: 'keepGoing' });

  return {
    nights: recent.length,
    animal,
    verdict,
    score,
    avgCleanMin: s.avgCleanMin,
    targetMin,
    gapMin,
    consistency: s.consistency,
    avgLatency: s.avgLatency,
    avgFreshness: s.avgFreshness,
    optimalRate: s.optimalRate,
    midpointMin: Math.round((mid + DAY) % DAY),
    tips: picked,
  };
}

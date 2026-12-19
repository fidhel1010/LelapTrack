import { SleepLogEntry, UserProfile } from '../types/index.ts';
import { addDays, logsBetween, recommendedSchedule, summarize } from './insights.ts';
import { parseTimeToMinutes } from '../utils/circadian.ts';

export type Notice =
  | { id: string; kind: 'missing-today' }
  | { id: string; kind: 'bedtime'; bedtime: string; wakeTime: string; cycles: number }
  | { id: string; kind: 'consistency'; score: number }
  | { id: string; kind: 'sleep-debt'; minutes: number };

/** In-app notices derived from the journal; ids include the date so they renew daily. */
export function buildNotices(
  logs: SleepLogEntry[],
  user: UserProfile,
  today: string,
  nowMinutes: number
): Notice[] {
  const notices: Notice[] = [];
  const rec = recommendedSchedule(user.wakeTimeAnchor, user.targetSleepHours);

  const hasToday = logs.some((l) => l.date === today);
  if (!hasToday && nowMinutes >= parseTimeToMinutes(user.wakeTimeAnchor)) {
    notices.push({ id: `missing-${today}`, kind: 'missing-today' });
  }

  notices.push({
    id: `bedtime-${today}-${rec.bedtime}`,
    kind: 'bedtime',
    bedtime: rec.bedtime,
    wakeTime: rec.wakeTime,
    cycles: rec.cycles,
  });

  const week = logsBetween(logs, addDays(today, -6), today);
  const summary = summarize(week, user.targetSleepHours);
  if (summary.count >= 3 && summary.consistency !== null) {
    notices.push({ id: `consistency-${today}`, kind: 'consistency', score: summary.consistency });
  }
  if (summary.count >= 3 && summary.sleepDebtMin <= -30) {
    notices.push({ id: `debt-${today}`, kind: 'sleep-debt', minutes: summary.sleepDebtMin });
  }
  return notices;
}

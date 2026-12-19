/**
 * Light gamification for the profile page. Every badge is derived from data the app
 * already has (journal entries, profile, notification permission): nothing new is stored.
 */
import { SleepLogEntry, UserProfile } from '../types/index.ts';
import type { ReminderPermission } from './reminders.ts';
import { addDays, bedtimeDeviation, consistencyScore, logsBetween, longestStreak, recommendedSchedule } from './insights.ts';

export type BadgeId = 'first-entry' | 'streak-7' | 'steady' | 'on-target' | 'in-window' | 'reminders';

export type BadgeState = {
  id: BadgeId;
  unlocked: boolean;
  current: number;
  goal: number;
  unit: 'nights' | 'points' | 'steps';
};

/** Minutes a bedtime may differ from the suggested bedtime and still count as "in the window". */
export const WINDOW_TOLERANCE_MIN = 30;
const STEADY_MIN_NIGHTS = 5;
const STEADY_MIN_SCORE = 80;

const badge = (id: BadgeId, current: number, goal: number, unit: BadgeState['unit']): BadgeState => ({
  id,
  current: Math.min(current, goal),
  goal,
  unit,
  unlocked: current >= goal,
});

export function badgeVault(
  logs: SleepLogEntry[],
  user: Pick<UserProfile, 'targetSleepHours' | 'wakeTimeAnchor' | 'notifications'>,
  permission: ReminderPermission,
  today: string
): BadgeState[] {
  const recent14 = logsBetween(logs, addDays(today, -13), today);
  const week = logsBetween(logs, addDays(today, -6), today);
  const targetMin = user.targetSleepHours * 60;
  const { bedtime } = recommendedSchedule(user.wakeTimeAnchor, user.targetSleepHours);

  const steadyScore = consistencyScore(recent14) ?? 0;
  const steady =
    recent14.length < STEADY_MIN_NIGHTS
      ? { ...badge('steady', recent14.length, STEADY_MIN_NIGHTS, 'nights'), unlocked: false }
      : badge('steady', steadyScore, STEADY_MIN_SCORE, 'points');

  const remindersOn =
    permission === 'granted' && Object.values(user.notifications).some(Boolean) ? 1 : 0;

  return [
    badge('first-entry', logs.length, 1, 'nights'),
    badge('streak-7', longestStreak(logs), 7, 'nights'),
    steady,
    badge('on-target', week.filter((l) => l.durationMinutes >= targetMin - 15).length, 5, 'nights'),
    badge(
      'in-window',
      logs.filter((l) => Math.abs(bedtimeDeviation(l.bedtime, bedtime)) <= WINDOW_TOLERANCE_MIN).length,
      5,
      'nights'
    ),
    badge('reminders', remindersOn, 1, 'steps'),
  ];
}

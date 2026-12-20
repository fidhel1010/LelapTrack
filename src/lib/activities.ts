/**
 * Quick activities (coffee, exercise, screen time, a dark room): logged with one tap on the
 * Dashboard, kept on this device and, while signed in, sent to the server so admins see them.
 */
import { ActivityEntry, ActivityKind, Language } from '../types/index.ts';
import { newId } from './entries.ts';
import { todayInTimezone } from './timezone.ts';

export const ACTIVITY_KINDS: ActivityKind[] = ['coffee', 'exercise', 'screen', 'dark_room'];

/** Kept on the device; older activities are dropped. */
export const MAX_ACTIVITIES = 100;

export const ACTIVITY_META: Record<ActivityKind | 'sleep_log', { icon: string; tone: string; label: Record<Language, string> }> = {
  coffee: { icon: 'local_cafe', tone: 'text-streak bg-streak-2/15', label: { id: 'Kopi', en: 'Coffee' } },
  exercise: { icon: 'fitness_center', tone: 'text-bio bg-bio-2/15', label: { id: 'Olahraga', en: 'Exercise' } },
  screen: { icon: 'smartphone', tone: 'text-brand bg-brand/15', label: { id: 'Layar HP', en: 'Phone screen' } },
  dark_room: { icon: 'dark_mode', tone: 'text-circadian bg-circadian/15', label: { id: 'Kamar gelap', en: 'Dark room' } },
  sleep_log: { icon: 'edit_note', tone: 'text-ink bg-soft-2', label: { id: 'Jurnal Harian', en: 'Daily Journal' } },
};

export function createActivity(kind: ActivityKind, now = new Date()): ActivityEntry {
  return { id: newId('act'), kind, at: now.toISOString(), synced: false };
}

/** Newest first, without duplicates, at most MAX_ACTIVITIES. */
export function mergeActivities(...lists: ActivityEntry[][]): ActivityEntry[] {
  const byId = new Map<string, ActivityEntry>();
  for (const list of lists) {
    for (const a of list) {
      const prev = byId.get(a.id);
      byId.set(a.id, prev ? { ...prev, ...a, synced: prev.synced || a.synced } : a);
    }
  }
  return [...byId.values()].sort((a, b) => b.at.localeCompare(a.at)).slice(0, MAX_ACTIVITIES);
}

/** Activities whose time falls on `today` in the user's timezone. */
export function activitiesOn(list: ActivityEntry[], today: string, timezone: string): ActivityEntry[] {
  return list.filter((a) => todayInTimezone(timezone, new Date(a.at)) === today);
}

/** "HH:MM" in the user's timezone. */
export function activityClock(at: string, timezone: string): string {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: timezone }).format(new Date(at));
}

export function isActivityList(value: unknown): value is ActivityEntry[] {
  return (
    Array.isArray(value) &&
    value.every(
      (a) => a && typeof a.id === 'string' && typeof a.at === 'string' && (ACTIVITY_KINDS as string[]).includes(a.kind)
    )
  );
}

export const ACTIVITY_TOAST: Record<Language, { logged: (what: string, time: string) => string; body: string; offline: string; offlineBody: string }> = {
  id: {
    logged: (w, t) => `${w} tercatat pukul ${t}`,
    body: 'Lihat di "Aktivitas hari ini". Ketuk × kalau salah catat.',
    offline: 'Aktivitas belum terkirim',
    offlineBody: 'Tersimpan di perangkat ini dan akan dikirim otomatis saat server terhubung.',
  },
  en: {
    logged: (w, t) => `${w} logged at ${t}`,
    body: 'See it under "Today\'s activity". Tap × if it was a mistake.',
    offline: 'Activity not sent yet',
    offlineBody: 'Saved on this device; it is sent automatically once the server is reachable.',
  },
};

function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

function dayBefore(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Habits tapped in on the Dashboard during the night a journal entry describes: from noon of the
 * day before `wakeDate` up to `wakeTime`. Caffeine only counts from 14:00, as the journal's hint says.
 */
export function habitsForNight(list: ActivityEntry[], wakeDate: string, wakeTime: string, timezone: string): Set<ActivityKind> {
  const evening = dayBefore(wakeDate);
  const wakeAt = minutesOf(wakeTime);
  const found = new Set<ActivityKind>();
  for (const a of list) {
    const when = new Date(a.at);
    const day = todayInTimezone(timezone, when);
    const at = minutesOf(activityClock(a.at, timezone));
    const inNight = (day === evening && at >= 12 * 60) || (day === wakeDate && at < wakeAt);
    if (!inNight) continue;
    if (a.kind === 'coffee' && day === evening && at < 14 * 60) continue;
    found.add(a.kind);
  }
  return found;
}

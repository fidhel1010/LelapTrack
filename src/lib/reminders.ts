/**
 * Browser reminders. They use the Notification API (through the service worker when
 * available, which mobile browsers require) and fire only while the app is open in a
 * tab. For reminders that work with the app closed, use the .ics calendar export.
 */
import { msUntilNextClockTime, zonedParts } from './timezone.ts';

export type ReminderPermission = NotificationPermission | 'unsupported';

export function notificationSupport(): ReminderPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<ReminderPermission> {
  if (notificationSupport() === 'unsupported') return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function showNotification(title: string, body: string, tag: string) {
  if (notificationSupport() !== 'granted') return;
  const options: NotificationOptions = { body, tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png' };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.showNotification(title, options);
      return;
    }
  } catch {
    // fall through to the page-level API
  }
  try {
    new Notification(title, options);
  } catch {
    // Some mobile browsers only allow notifications from a service worker.
  }
}

export type ReminderSpec = {
  id: string;
  time: string; // "HH:MM" in `timezone`
  timezone: string;
  title: string;
  body: string;
  repeat: 'daily' | 'once';
  weekday?: number; // 0 = Sunday; only fire on this weekday (daily repeat)
};

const timers = new Map<string, ReturnType<typeof setTimeout>>();

export function cancelReminder(id: string) {
  const t = timers.get(id);
  if (t) clearTimeout(t);
  timers.delete(id);
}

export function cancelAllReminders(prefix = '') {
  for (const id of [...timers.keys()]) if (id.startsWith(prefix)) cancelReminder(id);
}

export function scheduleReminder(spec: ReminderSpec, now: () => Date = () => new Date()) {
  cancelReminder(spec.id);
  const delay = msUntilNextClockTime(spec.time, spec.timezone, now());
  const timer = setTimeout(() => {
    timers.delete(spec.id);
    const fireDay = zonedParts(spec.timezone, now()).weekday;
    if (spec.weekday === undefined || spec.weekday === fireDay) {
      void showNotification(spec.title, spec.body, spec.id);
    }
    if (spec.repeat === 'daily') scheduleReminder(spec, now);
  }, Math.max(1000, delay));
  timers.set(spec.id, timer);
}

export function activeReminderIds(): string[] {
  return [...timers.keys()];
}

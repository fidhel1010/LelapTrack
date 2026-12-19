/**
 * Timezone helpers. Bedtime and wake time are stored as wall-clock "HH:MM" in the
 * user's chosen timezone; these helpers label and read "now" in that timezone.
 */

export const TIMEZONE_OPTIONS: { value: string; label: string }[] = [
  { value: 'Asia/Jakarta', label: 'Asia/Jakarta (WIB, UTC+07:00)' },
  { value: 'Asia/Makassar', label: 'Asia/Makassar (WITA, UTC+08:00)' },
  { value: 'Asia/Jayapura', label: 'Asia/Jayapura (WIT, UTC+09:00)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (UTC+08:00)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (UTC+09:00)' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney' },
  { value: 'Europe/London', label: 'Europe/London' },
  { value: 'Europe/Amsterdam', label: 'Europe/Amsterdam' },
  { value: 'America/New_York', label: 'America/New_York' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles' },
  { value: 'UTC', label: 'UTC' },
];

const INDONESIAN_ZONES: Record<string, string> = {
  'Asia/Jakarta': 'WIB',
  'Asia/Pontianak': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
};

export function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function deviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
  } catch {
    return 'Asia/Jakarta';
  }
}

/** Short label shown after times, e.g. "WIB", "WITA", "GMT+1". */
export function timezoneLabel(tz: string): string {
  if (INDONESIAN_ZONES[tz]) return INDONESIAN_ZONES[tz];
  if (!isValidTimezone(tz)) return '';
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' })
      .formatToParts(new Date())
      .find((p) => p.type === 'timeZoneName');
    return part?.value ?? tz;
  } catch {
    return tz;
  }
}

/** Wall-clock parts of `now` in the given timezone. */
export function zonedParts(tz: string, now: Date = new Date()) {
  const safeTz = isValidTimezone(tz) ? tz : deviceTimezone();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '0';
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour: Number(get('hour')),
    minute: Number(get('minute')),
    second: Number(get('second')),
    weekday: weekdays.indexOf(get('weekday')),
  };
}

/** Today's date ("YYYY-MM-DD") in the given timezone. */
export function todayInTimezone(tz: string, now: Date = new Date()): string {
  const p = zonedParts(tz, now);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

/** Minutes since midnight in the given timezone. */
export function minutesNowInTimezone(tz: string, now: Date = new Date()): number {
  const p = zonedParts(tz, now);
  return p.hour * 60 + p.minute + p.second / 60;
}

/** "HH:MM" of `now` in the given timezone. */
export function clockInTimezone(tz: string, now: Date = new Date()): string {
  const p = zonedParts(tz, now);
  return `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
}

/** Milliseconds from `now` until the next occurrence of "HH:MM" in the timezone. */
export function msUntilNextClockTime(hhmm: string, tz: string, now: Date = new Date()): number {
  const [h, m] = hhmm.split(':').map((v) => parseInt(v, 10) || 0);
  const target = h * 60 + m;
  const current = minutesNowInTimezone(tz, now);
  let diff = target - current;
  if (diff <= 0) diff += 24 * 60;
  return Math.round(diff * 60 * 1000);
}

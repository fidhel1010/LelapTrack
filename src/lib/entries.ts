import { SleepHygieneFactors, SleepLogEntry, UserProfile } from '../types/index.ts';
import { evaluateSleepEntry, parseLocalDate, withComputedMetrics } from '../utils/circadian.ts';
import { deviceTimezone, isValidTimezone } from './timezone.ts';

const DAY_NAMES_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS_ID_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const FRESHNESS_LABELS_ID: Record<number, string> = {
  1: 'Sangat Lelah',
  2: 'Mengantuk',
  3: 'Cukup',
  4: 'Segar & Fokus',
  5: 'Sangat Prima',
};

export type EntryInput = {
  id?: string;
  date: string;
  bedtime: string;
  wakeTime: string;
  latencyMinutes: number;
  freshnessScore: number;
  hygieneFactors: SleepHygieneFactors;
  subjectiveNotes?: string;
};

export function newId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

/** Builds a complete entry; all derived fields come from evaluateSleepEntry. */
export function createEntry(input: EntryInput): SleepLogEntry {
  const d = parseLocalDate(input.date);
  const r = evaluateSleepEntry(input.bedtime, input.wakeTime, input.latencyMinutes);
  const dayName = d ? DAY_NAMES_ID[d.getDay()] : '-';
  return {
    id: input.id ?? newId('entry'),
    date: input.date,
    dayName,
    formattedDate: d
      ? `${dayName.slice(0, 3)}, ${d.getDate()} ${MONTHS_ID_SHORT[d.getMonth()]} ${d.getFullYear()}`
      : input.date,
    bedtime: input.bedtime,
    wakeTime: input.wakeTime,
    durationMinutes: r.totalMinutes,
    cleanSleepMinutes: r.cleanSleepMinutes,
    latencyMinutes: input.latencyMinutes,
    cyclesCount: r.cycles,
    cycleDescription: r.cycleLabel,
    isOptimal: r.isOptimal,
    freshnessScore: input.freshnessScore,
    freshnessLabel: FRESHNESS_LABELS_ID[input.freshnessScore] ?? '',
    hygieneFactors: input.hygieneFactors,
    subjectiveNotes: input.subjectiveNotes,
  };
}

/** Example entries are marked by id; legacy seed ids were "log-1" .. "log-99". */
export function isSampleEntry(entry: Pick<SleepLogEntry, 'id'>): boolean {
  return entry.id.startsWith('sample-') || /^log-\d{1,2}$/.test(entry.id);
}

export function defaultProfile(): UserProfile {
  const tz = deviceTimezone();
  const now = new Date();
  return {
    id: newId('user'),
    displayName: '',
    email: '',
    timezone: isValidTimezone(tz) ? tz : 'Asia/Jakarta',
    targetSleepHours: 8,
    wakeTimeAnchor: '06:15',
    joinedDate: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    // LelapTrack is made for Indonesian users; English stays one tap away in the header.
    language: 'id',
    theme: 'system',
    notifications: {
      circadianBedtimeWindow: false,
      caffeineCutoff: false,
      weeklyReport: false,
    },
  };
}

/** Fills fields missing from profiles saved by older versions. */
export function normalizeProfile(raw: Partial<UserProfile> | null | undefined): UserProfile {
  const base = defaultProfile();
  if (!raw || typeof raw !== 'object') return base;
  const target = Number(raw.targetSleepHours);
  return {
    ...base,
    ...raw,
    id: typeof raw.id === 'string' && raw.id ? raw.id : base.id,
    displayName: typeof raw.displayName === 'string' ? raw.displayName.slice(0, 60) : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    timezone: raw.timezone && isValidTimezone(raw.timezone) ? raw.timezone : base.timezone,
    targetSleepHours: target >= 4 && target <= 12 ? target : base.targetSleepHours,
    wakeTimeAnchor:
      typeof raw.wakeTimeAnchor === 'string' && /^\d{1,2}:\d{2}$/.test(raw.wakeTimeAnchor)
        ? raw.wakeTimeAnchor
        : base.wakeTimeAnchor,
    language: raw.language === 'en' || raw.language === 'id' ? raw.language : base.language,
    theme: raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system' ? raw.theme : 'system',
    notifications: { ...base.notifications, ...(raw.notifications ?? {}) },
  };
}

export { withComputedMetrics };

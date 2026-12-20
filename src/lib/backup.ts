import { SleepLogEntry, UserProfile } from '../types/index.ts';
import { createEntry, normalizeProfile } from './entries.ts';

export const BACKUP_APP_ID = 'lelaptrack';
export const BACKUP_VERSION = 1;

export type BackupFile = {
  app: typeof BACKUP_APP_ID;
  version: number;
  exportedAt: string;
  profile: UserProfile;
  logs: SleepLogEntry[];
};

export function buildBackup(profile: UserProfile, logs: SleepLogEntry[], now = new Date()): BackupFile {
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    profile,
    logs,
  };
}

export class BackupError extends Error {
  constructor(public code: 'invalid-json' | 'not-lelaptrack' | 'no-valid-entries') {
    super(code);
  }
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Rebuilds an entry from untrusted JSON, or returns null if it is unusable. */
export function sanitizeEntry(raw: unknown): SleepLogEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const e = raw as Record<string, any>;
  if (typeof e.date !== 'string' || !DATE_RE.test(e.date)) return null;
  if (typeof e.bedtime !== 'string' || !TIME_RE.test(e.bedtime)) return null;
  if (typeof e.wakeTime !== 'string' || !TIME_RE.test(e.wakeTime)) return null;
  if (e.bedtime === e.wakeTime) return null;
  const latency = Number(e.latencyMinutes);
  const freshness = Math.round(Number(e.freshnessScore));
  const h = e.hygieneFactors && typeof e.hygieneFactors === 'object' ? e.hygieneFactors : {};
  return createEntry({
    id: typeof e.id === 'string' && e.id.length <= 100 ? e.id : undefined,
    date: e.date,
    bedtime: e.bedtime,
    wakeTime: e.wakeTime,
    latencyMinutes: Number.isFinite(latency) ? Math.max(0, Math.min(180, Math.round(latency))) : 15,
    freshnessScore: freshness >= 1 && freshness <= 5 ? freshness : 3,
    hygieneFactors: {
      caffeineLimit: Boolean(h.caffeineLimit),
      screenOffMinutes: Math.max(0, Math.min(240, Number(h.screenOffMinutes) || 0)),
      physicalActivity: Boolean(h.physicalActivity),
      coolDarkRoom: Boolean(h.coolDarkRoom),
    },
    subjectiveNotes: typeof e.subjectiveNotes === 'string' ? e.subjectiveNotes.slice(0, 2000) : undefined,
  });
}

export type ParsedBackup = {
  profile: UserProfile | null;
  logs: SleepLogEntry[];
  skipped: number;
};

/**
 * Parses a backup file. Also accepts the profile-only JSON exported by older
 * versions of the app.
 */
export function parseBackup(text: string): ParsedBackup {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError('invalid-json');
  }
  if (!data || typeof data !== 'object') throw new BackupError('not-lelaptrack');

  if (data.app === BACKUP_APP_ID && Array.isArray(data.logs)) {
    const logs = data.logs.map(sanitizeEntry).filter((e: SleepLogEntry | null): e is SleepLogEntry => !!e);
    if (data.logs.length > 0 && logs.length === 0) throw new BackupError('no-valid-entries');
    return {
      profile: data.profile ? normalizeProfile(data.profile) : null,
      logs,
      skipped: data.logs.length - logs.length,
    };
  }

  // Legacy profile-only export
  if (typeof data.displayName === 'string' && 'targetSleepHours' in data) {
    return { profile: normalizeProfile(data), logs: [], skipped: 0 };
  }
  throw new BackupError('not-lelaptrack');
}

/** Merges imported entries into existing ones; imported entries win on equal id. */
export function mergeLogs(existing: SleepLogEntry[], imported: SleepLogEntry[]): SleepLogEntry[] {
  const byId = new Map(existing.map((e) => [e.id, e]));
  for (const e of imported) byId.set(e.id, e);
  return [...byId.values()];
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

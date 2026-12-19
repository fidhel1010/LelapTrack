/**
 * Bookkeeping for cloud sync: which local changes the cloud has not received yet.
 * It is stored on the device, so changes made offline survive a reload.
 */
import { SleepLogEntry } from '../types/index.ts';
import { isSampleEntry } from './entries.ts';

export interface PendingSync {
  /** Account this state belongs to; null until the first sign-in. */
  userId: string | null;
  /** Counter that tells a change apart from a newer change to the same entry. */
  rev: number;
  /** Entry ids the cloud is known to have. */
  known: string[];
  dirty: Record<string, number>;
  deleted: Record<string, number>;
  /** Revision of an unsent profile change / "delete everything"; 0 when there is none. */
  profile: number;
  wipe: number;
}

export const emptyPending = (userId: string | null = null): PendingSync => ({
  userId,
  rev: 0,
  known: [],
  dirty: {},
  deleted: {},
  profile: 0,
  wipe: 0,
});

export const hasPending = (p: PendingSync) =>
  p.profile > 0 || p.wipe > 0 || Object.keys(p.dirty).length > 0 || Object.keys(p.deleted).length > 0;

export function markSaved(p: PendingSync, ids: string[]): PendingSync {
  const rev = p.rev + 1;
  const dirty = { ...p.dirty };
  const deleted = { ...p.deleted };
  for (const id of ids) {
    dirty[id] = rev;
    delete deleted[id];
  }
  return { ...p, rev, dirty, deleted };
}

export function markDeleted(p: PendingSync, ids: string[]): PendingSync {
  const rev = p.rev + 1;
  const dirty = { ...p.dirty };
  const deleted = { ...p.deleted };
  for (const id of ids) {
    deleted[id] = rev;
    delete dirty[id];
  }
  return { ...p, rev, dirty, deleted };
}

export const markProfile = (p: PendingSync): PendingSync => ({ ...p, rev: p.rev + 1, profile: p.rev + 1 });

export const markWiped = (p: PendingSync): PendingSync => ({
  ...p,
  rev: p.rev + 1,
  wipe: p.rev + 1,
  dirty: {},
  deleted: {},
});

/** Forgets what `sent` contained, but keeps anything changed again while it was being sent. */
export function settle(current: PendingSync, sent: PendingSync, known: string[]): PendingSync {
  const remaining = (now: Record<string, number>, before: Record<string, number>) =>
    Object.fromEntries(Object.entries(now).filter(([id, rev]) => before[id] !== rev));
  return {
    ...current,
    known,
    dirty: remaining(current.dirty, sent.dirty),
    deleted: remaining(current.deleted, sent.deleted),
    profile: current.profile === sent.profile ? 0 : current.profile,
    wipe: current.wipe === sent.wipe ? 0 : current.wipe,
  };
}

/**
 * Combines this device's entries with the cloud's. Unsent local changes win, otherwise
 * the cloud wins; an entry the cloud used to have but no longer has was deleted elsewhere.
 */
export function mergeWithCloud(p: PendingSync, local: SleepLogEntry[], remote: SleepLogEntry[]) {
  const cloud = new Map((p.wipe ? [] : remote).filter((l) => !(l.id in p.deleted)).map((l) => [l.id, l]));
  const known = new Set(p.known);
  const upload: SleepLogEntry[] = [];
  for (const entry of local) {
    if (isSampleEntry(entry) || entry.id in p.deleted) continue;
    const changedHere = entry.id in p.dirty;
    if (changedHere || (!cloud.has(entry.id) && !known.has(entry.id))) {
      upload.push(entry);
      cloud.set(entry.id, entry);
    }
  }
  return { logs: [...cloud.values()], upload };
}

/**
 * Entries to show after a download finished, including edits made while it was running.
 * `knownBefore` is needed so entries deleted elsewhere are still recognised as such.
 */
export function logsAfterPull(
  current: PendingSync,
  knownBefore: string[],
  local: SleepLogEntry[],
  pulled: SleepLogEntry[]
): SleepLogEntry[] {
  const known = [...knownBefore, ...current.known];
  return [...mergeWithCloud({ ...current, known }, local, pulled).logs, ...local.filter(isSampleEntry)];
}

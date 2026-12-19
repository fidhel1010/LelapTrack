import { expect, test } from 'bun:test';
import { SleepLogEntry } from '../types/index.ts';
import { emptyPending, hasPending, logsAfterPull, markDeleted, markSaved, markWiped, mergeWithCloud, settle } from './sync.ts';

const log = (id: string, subjectiveNotes = '') => ({ id, date: '2026-12-01', subjectiveNotes }) as SleepLogEntry;
const base = { ...emptyPending('u'), known: ['a', 'b'] };
const ids = (l: SleepLogEntry[]) => l.map((x) => x.id).sort();

test('an unsent local edit wins over the cloud copy', () => {
  const r = mergeWithCloud(markSaved(base, ['a']), [log('a', 'new'), log('b')], [log('a', 'old'), log('b')]);
  expect(r.logs.find((l) => l.id === 'a')?.subjectiveNotes).toBe('new');
  expect(ids(r.upload)).toEqual(['a']);
});
test('without a local edit the cloud copy wins', () => {
  const r = mergeWithCloud(base, [log('a', 'old')], [log('a', 'new')]);
  expect(r.logs[0].subjectiveNotes).toBe('new');
  expect(r.upload).toEqual([]);
});
test('an entry deleted on another device does not come back', () => {
  const r = mergeWithCloud(base, [log('a'), log('b')], [log('b')]);
  expect(ids(r.logs)).toEqual(['b']);
  expect(r.upload).toEqual([]);
});
test('an entry deleted offline stays deleted', () => {
  expect(ids(mergeWithCloud(markDeleted(base, ['a']), [log('b')], [log('a'), log('b')]).logs)).toEqual(['b']);
});
test('entries made before signing in are uploaded, samples are not', () => {
  expect(ids(mergeWithCloud(emptyPending('u'), [log('x'), log('sample-1')], [log('a')]).upload)).toEqual(['x']);
});
test('delete everything ignores the cloud copy but keeps later entries', () => {
  const r = mergeWithCloud(markSaved(markWiped(base), ['c']), [log('c')], [log('a'), log('b')]);
  expect(ids(r.logs)).toEqual(['c']);
});
test('a change made while sending stays pending', () => {
  const sent = markSaved(base, ['a']);
  expect(hasPending(settle(sent, sent, []))).toBe(false);
  expect(Object.keys(settle(markSaved(sent, ['a']), sent, []).dirty)).toEqual(['a']);
});
test('a full download drops entries deleted elsewhere and keeps edits made meanwhile', () => {
  const merged = mergeWithCloud(base, [log('a'), log('b')], [log('b')]);
  const now = markSaved(settle(base, base, ids(merged.logs)), ['c']);
  expect(ids(logsAfterPull(now, base.known, [log('a'), log('b'), log('c')], merged.logs))).toEqual(['b', 'c']);
});

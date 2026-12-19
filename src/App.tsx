import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SleepLogEntry, ToastType, UserProfile } from './types/index.ts';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { BackdropScene, BackdropSky } from './components/illustrations/Backdrops.tsx';
import { ToastContainer, ToastMessage } from './components/Toast.tsx';
import { LocaleProvider, formatDate, formatDuration } from './i18n/context.tsx';
import { appText } from './i18n/app.ts';
import { common } from './i18n/common.ts';
import { useTabRoute } from './hooks/useTabRoute.ts';
import { useTheme } from './hooks/useTheme.ts';
import { useNow } from './hooks/useNow.ts';
import { sortByDateDesc } from './utils/circadian.ts';
import { isSampleEntry, normalizeProfile, withComputedMetrics } from './lib/entries.ts';
import { generateSampleLogs } from './data/sampleData.ts';
import { minutesNowInTimezone, timezoneLabel, todayInTimezone } from './lib/timezone.ts';
import { buildNotices } from './lib/notices.ts';
import { clockMinus, recommendedSchedule } from './lib/insights.ts';
import {
  cancelAllReminders,
  notificationSupport,
  requestNotificationPermission,
  scheduleReminder,
  type ReminderPermission,
} from './lib/reminders.ts';
import { mergeLogs, type ParsedBackup } from './lib/backup.ts';
import * as cloud from './lib/cloud.ts';
import {
  emptyPending,
  hasPending,
  logsAfterPull,
  markDeleted,
  markProfile,
  markSaved,
  markWiped,
  mergeWithCloud,
  settle,
  type PendingSync,
} from './lib/sync.ts';
import type { StorageStatus } from './components/StorageChip.tsx';

const lazyView = <K extends string>(loader: () => Promise<Record<K, React.ComponentType<any>>>, name: K) =>
  lazy(() => loader().then((m) => ({ default: m[name] })));

const DashboardView = lazyView(() => import('./components/views/DashboardView.tsx'), 'DashboardView');
const LogEntryView = lazyView(() => import('./components/views/LogEntryView.tsx'), 'LogEntryView');
const CalculatorView = lazyView(() => import('./components/views/CalculatorView.tsx'), 'CalculatorView');
const HistoryView = lazyView(() => import('./components/views/HistoryView.tsx'), 'HistoryView');
const ProfileView = lazyView(() => import('./components/views/ProfileView.tsx'), 'ProfileView');
const AuthView = lazyView(() => import('./components/views/AuthView.tsx'), 'AuthView');

const LOGS_KEY = 'lelaptrack_logs';
const USER_KEY = 'lelaptrack_user';
const SEEN_KEY = 'lelaptrack_seen_notices';
const SYNC_KEY = 'lelaptrack_sync';

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage quota or private mode
  }
}

export type ReminderKind = 'circadianBedtimeWindow' | 'caffeineCutoff' | 'weeklyReport';

export default function App() {
  const { tab, editId, navigate } = useTabRoute();

  const [user, setUser] = useState<UserProfile>(() => normalizeProfile(readJson<UserProfile>(USER_KEY)));
  const [logs, setLogs] = useState<SleepLogEntry[]>(() => {
    const stored = readJson<SleepLogEntry[]>(LOGS_KEY);
    return Array.isArray(stored) ? sortByDateDesc(stored.map(withComputedMetrics)) : [];
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [seenNotices, setSeenNotices] = useState<string[]>(() => readJson<string[]>(SEEN_KEY) ?? []);
  const [session, setSession] = useState<cloud.Session | null>(null);
  const [syncState, setSyncState] = useState<StorageStatus>('local');
  const [permission, setPermission] = useState<ReminderPermission>(() => notificationSupport());

  const lang = user.language;
  const t = appText[lang];
  const tzLabel = timezoneLabel(user.timezone);
  const now = useNow(60_000);
  const today = todayInTimezone(user.timezone, now);
  const dark = useTheme(user.theme);

  useEffect(() => writeJson(USER_KEY, user), [user]);
  useEffect(() => writeJson(LOGS_KEY, logs), [logs]);
  useEffect(() => writeJson(SEEN_KEY, seenNotices.slice(-50)), [seenNotices]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toast = useCallback((title: string, description: string, type: ToastType = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, title, description, type }]);
  }, []);
  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((x) => x.id !== id)), []);

  // ---------- Cloud sync (optional) ----------
  const userRef = useRef(user);
  const logsRef = useRef(logs);
  userRef.current = user;
  logsRef.current = logs;
  const textRef = useRef(t);
  textRef.current = t;

  useEffect(() => {
    if (!cloud.cloudEnabled) return;
    let cancelled = false;
    void cloud.getSession().then((s) => !cancelled && setSession(s));
    const unsubscribe = cloud.onAuthChange(setSession);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const userId = session?.user.id ?? null;
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const pendingRef = useRef<PendingSync>({ ...emptyPending(), ...readJson<PendingSync>(SYNC_KEY) });
  const pulledFor = useRef<string | null>(null);
  const syncQueue = useRef<Promise<void>>(Promise.resolve());
  const [changeCount, setChangeCount] = useState(0);

  const setPending = useCallback((next: PendingSync) => {
    pendingRef.current = next;
    writeJson(SYNC_KEY, next);
  }, []);

  /** Sends unsent changes; the first run for an account also downloads its data. */
  const syncOnce = useCallback(
    async (uid: string) => {
      const active = () => sessionRef.current?.user.id === uid;
      if (!active()) return;
      setSyncState('syncing');
      try {
        if (pulledFor.current !== uid) {
          const firstSignIn = pendingRef.current.userId !== uid;
          if (firstSignIn) {
            // Entries that belong to a previous account must not end up in this one.
            const foreign = new Set(pendingRef.current.known);
            logsRef.current = logsRef.current.filter((l) => !foreign.has(l.id) && !isSampleEntry(l));
            setPending(emptyPending(uid));
          }
          const remote = await cloud.fetchCloudData(uid);
          if (!active()) return;
          const sent = pendingRef.current;
          const merged = mergeWithCloud(sent, logsRef.current, remote.logs);
          // The profile's email field shows the account's username while signed in.
          const email = sessionRef.current?.user.username ?? '';
          const metaName = sessionRef.current?.user.displayName ?? '';
          const keepLocalProfile = sent.profile > 0 || !remote.profile;
          const profile: UserProfile = keepLocalProfile
            ? { ...userRef.current, email, displayName: userRef.current.displayName || metaName }
            : { ...remote.profile!, email };
          if (sent.wipe) await cloud.deleteAllLogs(uid);
          await cloud.deleteLogs(uid, Object.keys(sent.deleted));
          await cloud.upsertLogs(uid, merged.upload);
          if (keepLocalProfile) await cloud.upsertProfile(uid, profile);
          if (!active()) return;
          setPending(settle(pendingRef.current, sent, merged.logs.map((l) => l.id)));
          pulledFor.current = uid;
          // Merge again: the user may have edited something while the requests were running.
          setLogs(sortByDateDesc(logsAfterPull(pendingRef.current, sent.known, logsRef.current, merged.logs)));
          if (!pendingRef.current.profile) setUser(profile);
        }
        const sent = pendingRef.current;
        if (hasPending(sent)) {
          const upload = logsRef.current.filter((l) => l.id in sent.dirty);
          if (sent.wipe) await cloud.deleteAllLogs(uid);
          await cloud.deleteLogs(uid, Object.keys(sent.deleted));
          await cloud.upsertLogs(uid, upload);
          if (sent.profile) await cloud.upsertProfile(uid, userRef.current);
          if (!active()) return;
          const known = new Set(sent.wipe ? [] : pendingRef.current.known);
          Object.keys(sent.deleted).forEach((id) => known.delete(id));
          upload.forEach((l) => known.add(l.id));
          setPending(settle(pendingRef.current, sent, [...known]));
        }
        setSyncState('synced');
      } catch {
        if (!active()) return;
        setSyncState('error');
        toast(textRef.current.syncErrorTitle, textRef.current.syncErrorBody, 'error');
      }
    },
    [setPending, toast]
  );

  const requestSync = useCallback(
    (uid: string) => {
      syncQueue.current = syncQueue.current.then(() => syncOnce(uid));
      return syncQueue.current;
    },
    [syncOnce]
  );

  // Runs after sign-in and after every change, once the new state has been rendered.
  useEffect(() => {
    if (userId) void requestSync(userId);
    else setSyncState('local');
  }, [userId, changeCount, requestSync]);

  useEffect(() => {
    if (!userId) return;
    const onOnline = () => void requestSync(userId);
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [userId, requestSync]);

  /** Notes a change for the cloud; does nothing until the user has signed in once. */
  const recordChange = useCallback(
    (mark: (p: PendingSync) => PendingSync) => {
      if (!pendingRef.current.userId) return;
      setPending(mark(pendingRef.current));
      setChangeCount((n) => n + 1);
    },
    [setPending]
  );

  /** Removes account data from this device. */
  const resetDevice = useCallback(() => {
    sessionRef.current = null;
    pulledFor.current = null;
    setPending(emptyPending());
    setSession(null);
    setLogs([]);
    setUser((prev) => ({ ...normalizeProfile(null), language: prev.language, theme: prev.theme }));
    navigate('dashboard');
  }, [navigate, setPending]);

  // ---------- Reminders ----------
  useEffect(() => {
    cancelAllReminders('lt-');
    if (permission !== 'granted') return;
    const rec = recommendedSchedule(user.wakeTimeAnchor, user.targetSleepHours);
    const base = { timezone: user.timezone, repeat: 'daily' as const };
    if (user.notifications.circadianBedtimeWindow) {
      scheduleReminder({
        ...base,
        id: 'lt-bedtime',
        time: clockMinus(rec.bedtime, 45),
        title: t.reminderBedtimeTitle,
        body: t.reminderBedtimeBody(rec.bedtime, tzLabel),
      });
    }
    if (user.notifications.caffeineCutoff) {
      scheduleReminder({
        ...base,
        id: 'lt-caffeine',
        time: clockMinus(rec.bedtime, 8 * 60),
        title: t.reminderCaffeineTitle,
        body: t.reminderCaffeineBody(rec.bedtime, tzLabel),
      });
    }
    if (user.notifications.weeklyReport) {
      scheduleReminder({
        ...base,
        id: 'lt-weekly',
        time: '19:00',
        weekday: 0,
        title: t.reminderWeeklyTitle,
        body: t.reminderWeeklyBody,
      });
    }
    return () => cancelAllReminders('lt-');
  }, [permission, user.notifications, user.wakeTimeAnchor, user.targetSleepHours, user.timezone, t, tzLabel]);

  /** Turns a reminder on or off; asks for notification permission when needed. */
  const setReminder = useCallback(
    async (kind: ReminderKind, enabled: boolean): Promise<boolean> => {
      if (enabled) {
        const result = await requestNotificationPermission();
        setPermission(result);
        if (result !== 'granted') {
          toast(
            t.permissionDeniedTitle,
            result === 'unsupported' ? t.permissionUnsupportedBody : t.permissionDeniedBody,
            'warning'
          );
          return false;
        }
      }
      const next = { ...userRef.current, notifications: { ...userRef.current.notifications, [kind]: enabled } };
      setUser(next);
      recordChange(markProfile);
      if (enabled && kind === 'circadianBedtimeWindow') {
        const rec = recommendedSchedule(next.wakeTimeAnchor, next.targetSleepHours);
        toast(t.reminderOnTitle, t.reminderOnBody(clockMinus(rec.bedtime, 45), tzLabel), 'success');
      }
      return true;
    },
    [recordChange, t, toast, tzLabel]
  );

  // ---------- Data actions ----------
  const saveLog = useCallback(
    (entry: SleepLogEntry) => {
      setLogs((prev) => {
        const exists = prev.some((p) => p.id === entry.id);
        return sortByDateDesc(exists ? prev.map((p) => (p.id === entry.id ? entry : p)) : [entry, ...prev]);
      });
      recordChange((p) => markSaved(p, [entry.id]));
      toast(t.savedTitle, t.savedBody(formatDate(entry.date, lang, 'medium'), formatDuration(entry.durationMinutes, lang)), 'success');
      navigate('dashboard');
    },
    [recordChange, lang, navigate, t, toast]
  );

  const deleteLog = useCallback(
    (id: string) => {
      setLogs((prev) => prev.filter((p) => p.id !== id));
      recordChange((p) => markDeleted(p, [id]));
      toast(common[lang].entryDeleted, common[lang].entryDeletedBody);
    },
    [recordChange, lang, toast]
  );

  const loadSample = useCallback(() => {
    setLogs((prev) =>
      sortByDateDesc([...prev.filter((l) => !isSampleEntry(l)), ...generateSampleLogs(today, lang)])
    );
    toast(t.sampleLoadedTitle, t.sampleLoadedBody, 'success');
  }, [lang, t, toast, today]);

  const removeSample = useCallback(() => {
    setLogs((prev) => prev.filter((l) => !isSampleEntry(l)));
    toast(t.sampleRemovedTitle, t.sampleRemovedBody);
  }, [t, toast]);

  const updateUser = useCallback(
    (next: UserProfile) => {
      setUser(next);
      recordChange(markProfile);
      toast(t.profileSavedTitle, t.profileSavedBody, 'success');
    },
    [recordChange, t, toast]
  );

  /** Quick preference change (language, theme) without a toast. */
  const patchUser = useCallback(
    (patch: Partial<UserProfile>) => {
      const next = { ...userRef.current, ...patch };
      setUser(next);
      recordChange(markProfile);
    },
    [recordChange]
  );

  const importBackup = useCallback(
    (parsed: ParsedBackup, mode: 'merge' | 'replace') => {
      const nextLogs = sortByDateDesc(mode === 'replace' ? parsed.logs : mergeLogs(logsRef.current, parsed.logs));
      const removedIds =
        mode === 'replace' ? logsRef.current.filter((l) => !parsed.logs.some((p) => p.id === l.id)).map((l) => l.id) : [];
      setLogs(nextLogs);
      if (parsed.profile) {
        const profile = { ...parsed.profile, id: userRef.current.id, email: userRef.current.email || parsed.profile.email };
        setUser(profile);
        recordChange(markProfile);
      }
      recordChange((p) => markSaved(markDeleted(p, removedIds), parsed.logs.map((l) => l.id)));
      toast(t.importDoneTitle, t.importDoneBody(parsed.logs.length, parsed.skipped), 'success');
    },
    [recordChange, t, toast]
  );

  const clearAllLogs = useCallback(() => {
    setLogs([]);
    recordChange(markWiped);
    toast(t.dataClearedTitle, t.dataClearedBody);
  }, [recordChange, t, toast]);

  const handleSignOut = useCallback(async () => {
    const uid = sessionRef.current?.user.id;
    if (uid && hasPending(pendingRef.current)) {
      await requestSync(uid);
      if (hasPending(pendingRef.current) && !window.confirm(textRef.current.unsyncedSignOut)) return;
    }
    await cloud.signOut();
    // Account data lives in the cloud; don't leave it on a possibly shared device.
    resetDevice();
    toast(t.signedOutTitle, t.signedOutBody);
  }, [requestSync, resetDevice, t, toast]);

  const handleDeleteAccount = useCallback(async () => {
    await cloud.deleteAccount();
    resetDevice();
  }, [resetDevice]);

  // ---------- Derived ----------
  const notices = useMemo(
    () => buildNotices(logs, user, today, minutesNowInTimezone(user.timezone, now)),
    [logs, user, today, now]
  );
  const storage: StorageStatus = session ? syncState : 'local';
  const editingEntry = editId ? logs.find((l) => l.id === editId) ?? null : null;
  const hasSample = logs.some(isSampleEntry);

  const shared = { user, logs, today, storage, onNavigate: navigate, onToast: toast };

  return (
    <LocaleProvider value={{ lang, timezone: user.timezone, tzLabel }}>
      <div className="min-h-screen flex flex-col bg-page text-ink font-sans antialiased">
        <a
          href="#main"
          className="sr-only-focusable fixed top-2 left-2 z-[60] bg-brand-2 text-white px-4 py-2 text-sm font-semibold"
        >
          {common[lang].skipToContent}
        </a>

        <Navbar
          activeTab={tab}
          onSelectTab={(next) => navigate(next)}
          user={user}
          notices={notices}
          seenNotices={seenNotices}
          onMarkSeen={(ids) => setSeenNotices((prev) => [...new Set([...prev, ...ids])])}
          signedIn={!!session}
          cloudAvailable={cloud.cloudEnabled}
          onSignOut={handleSignOut}
          onPatchUser={patchUser}
          dark={dark}
        />

        {/* Content column: clears the xl sidebar and, on phones, the bottom tab bar. */}
        <div className="flex-1 flex flex-col xl:pl-72 print:pl-0 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
          <main id="main" tabIndex={-1} className="relative isolate w-full pt-16 sm:pt-20 flex-1 flex flex-col">
            <BackdropSky tab={tab} />
            <Suspense
              fallback={
                <div className="flex-1 flex items-center justify-center py-24 text-sm text-muted" role="status">
                  {common[lang].loading}
                </div>
              }
            >
              {tab === 'dashboard' && (
                <DashboardView
                  {...shared}
                  hasSample={hasSample}
                  now={now}
                  permission={permission}
                  onOpenLog={(entry?: SleepLogEntry) => navigate('jurnal-harian', entry?.id ?? null)}
                  onLoadSample={loadSample}
                  onRemoveSample={removeSample}
                  onSetReminder={setReminder}
                />
              )}
              {tab === 'jurnal-harian' && (
                <LogEntryView
                  key={editingEntry?.id ?? 'new'}
                  {...shared}
                  initialEntry={editingEntry}
                  onSave={saveLog}
                  onCancel={() => navigate('dashboard')}
                />
              )}
              {tab === 'kalkulator-siklus' && <CalculatorView {...shared} />}
              {tab === 'histori' && (
                <HistoryView
                  {...shared}
                  onOpenLog={(entry?: SleepLogEntry) => navigate('jurnal-harian', entry?.id ?? null)}
                  onDeleteLog={deleteLog}
                />
              )}
              {tab === 'profil' && (
                <ProfileView
                  key={`${user.displayName}|${user.email}|${user.timezone}|${user.targetSleepHours}|${user.wakeTimeAnchor}`}
                  {...shared}
                  hasSample={hasSample}
                  permission={permission}
                  signedIn={!!session}
                  cloudAvailable={cloud.cloudEnabled}
                  onUpdateUser={updateUser}
                  onPatchUser={patchUser}
                  onSetReminder={setReminder}
                  onImport={importBackup}
                  onLoadSample={loadSample}
                  onRemoveSample={removeSample}
                  onClearAll={clearAllLogs}
                  onSignOut={handleSignOut}
                />
              )}
              {tab === 'portal' && (
                <AuthView
                  {...shared}
                  session={session}
                  onSignOut={handleSignOut}
                  onDeleteAccount={handleDeleteAccount}
                  onSignedIn={(username: string) => {
                    toast(t.signedInTitle, t.signedInBody(username), 'success');
                    navigate('dashboard');
                  }}
                />
              )}
            </Suspense>
            <BackdropScene tab={tab} />
          </main>

          <Footer />
        </div>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} closeLabel={common[lang].close} />
      </div>
    </LocaleProvider>
  );
}

import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityEntry, ActivityKind, SleepLogEntry, ToastType, UserProfile } from './types/index.ts';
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
import { isSampleEntry, normalizeProfile } from './lib/entries.ts';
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
import { mergeLogs, sanitizeEntry, type ParsedBackup } from './lib/backup.ts';
import * as cloud from './lib/cloud.ts';
import {
  ACTIVITY_META,
  ACTIVITY_TOAST,
  activitiesOn,
  activityClock,
  createActivity,
  isActivityList,
  mergeActivities,
} from './lib/activities.ts';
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
import type { ActiveTab } from './types/index.ts';

const lazyView = <K extends string>(loader: () => Promise<Record<K, React.ComponentType<any>>>, name: K) =>
  lazy(() => loader().then((m) => ({ default: m[name] })));

const DashboardView = lazyView(() => import('./components/views/DashboardView.tsx'), 'DashboardView');
const LogEntryView = lazyView(() => import('./components/views/LogEntryView.tsx'), 'LogEntryView');
const CalculatorView = lazyView(() => import('./components/views/CalculatorView.tsx'), 'CalculatorView');
const HistoryView = lazyView(() => import('./components/views/HistoryView.tsx'), 'HistoryView');
const ProfileView = lazyView(() => import('./components/views/ProfileView.tsx'), 'ProfileView');
const AuthView = lazyView(() => import('./components/views/AuthView.tsx'), 'AuthView');
const AdminView = lazyView(() => import('./components/views/AdminView.tsx'), 'AdminView');
import { Icon } from './components/ui.tsx';
import { NightSky } from './components/auth/NightSky.tsx';
import { flyMoon, flyToDashboard } from './lib/moonFlight.ts';
import { withViewTransition } from './lib/viewTransition.ts';
import { Brand } from './components/shell/Sidebar.tsx';
const LandingView = lazyView(() => import('./components/views/LandingView.tsx'), 'LandingView');

const LOGS_KEY = 'lelaptrack_logs';
const USER_KEY = 'lelaptrack_user';
const SEEN_KEY = 'lelaptrack_seen_notices';
const SYNC_KEY = 'lelaptrack_sync';
const ACTIVITIES_KEY = 'lelaptrack_activities';
/** Small flags for the guidance: the front page was seen, the profile was saved once, the checklist was hidden. */
const WELCOME_KEY = 'lelaptrack_welcome_seen';
const GUEST_KEY = 'lelaptrack_guest';
const PROFILE_SET_KEY = 'lelaptrack_profile_set';
const GUIDE_HIDDEN_KEY = 'lelaptrack_guide_hidden';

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

const WELCOME = {
  id: { signedIn: (n: string) => `Berhasil masuk, ${n}!`, created: (n: string) => `Akun dibuat, ${n}!` },
  en: { signedIn: (n: string) => `Signed in, ${n}!`, created: (n: string) => `Account created, ${n}!` },
} as const;

export default function App() {
  const { tab, editId, navigate } = useTabRoute();

  const [user, setUser] = useState<UserProfile>(() => normalizeProfile(readJson<UserProfile>(USER_KEY)));
  const [logs, setLogs] = useState<SleepLogEntry[]>(() => {
    const stored = readJson<SleepLogEntry[]>(LOGS_KEY);
    return Array.isArray(stored) ? sortByDateDesc(stored.map(sanitizeEntry).filter((l): l is SleepLogEntry => l !== null)) : [];
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [seenNotices, setSeenNotices] = useState<string[]>(() => readJson<string[]>(SEEN_KEY) ?? []);
  const [session, setSession] = useState<cloud.Session | null>(null);
  // With the cloud on, the app waits for the session check before showing anything account-bound.
  const [sessionChecked, setSessionChecked] = useState(!cloud.cloudEnabled);
  // Name shown in the "going to bed" animation right after signing in.
  const [syncState, setSyncState] = useState<StorageStatus>('local');
  const [permission, setPermission] = useState<ReminderPermission>(() => notificationSupport());
  const [activities, setActivities] = useState<ActivityEntry[]>(() => {
    const stored = readJson<unknown>(ACTIVITIES_KEY);
    return isActivityList(stored) ? mergeActivities(stored) : [];
  });
  const [welcomeSeen, setWelcomeSeen] = useState(() => readJson<boolean>(WELCOME_KEY) === true);
  // Opening the bare link (no ?tab=) always starts on the front page, signed in or not.
  const [atFront, setAtFront] = useState(() => !new URLSearchParams(window.location.search).has('tab'));
  // Guest mode: the visitor chose "try without an account"; data stays in this browser only.
  const [guest, setGuestState] = useState(() => {
    try {
      return localStorage.getItem(GUEST_KEY) === '1';
    } catch {
      return false;
    }
  });
  const setGuest = useCallback((on: boolean) => {
    setGuestState(on);
    try {
      if (on) localStorage.setItem(GUEST_KEY, '1');
      else localStorage.removeItem(GUEST_KEY);
    } catch {
      /* private mode */
    }
  }, []);
  // Coming from the front page the sign-in page always shows, even with a live session.
  const [gate, setGate] = useState(false);
  useEffect(() => {
    const onPop = () => setAtFront(!new URLSearchParams(window.location.search).has('tab'));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [profileSet, setProfileSet] = useState(() => readJson<boolean>(PROFILE_SET_KEY) === true);
  const [guideHidden, setGuideHidden] = useState(() => readJson<boolean>(GUIDE_HIDDEN_KEY) === true);

  const lang = user.language;
  const t = appText[lang];
  const tzLabel = timezoneLabel(user.timezone);
  const now = useNow(60_000);
  const today = todayInTimezone(user.timezone, now);
  const dark = useTheme(user.theme);
  // The xl sidebar can be tucked away; the choice is remembered on this device.
  const [railOpen, setRailOpen] = useState(() => {
    try {
      return localStorage.getItem('lt-rail') !== 'closed';
    } catch {
      return true;
    }
  });
  const toggleRail = () =>
    setRailOpen((open) => {
      try {
        localStorage.setItem('lt-rail', open ? 'closed' : 'open');
      } catch {
        /* private mode: the choice just isn't remembered */
      }
      return !open;
    });

  useEffect(() => writeJson(USER_KEY, user), [user]);
  useEffect(() => writeJson(LOGS_KEY, logs), [logs]);
  useEffect(() => writeJson(SEEN_KEY, seenNotices.slice(-50)), [seenNotices]);
  useEffect(() => writeJson(ACTIVITIES_KEY, activities), [activities]);
  useEffect(() => writeJson(WELCOME_KEY, welcomeSeen), [welcomeSeen]);
  useEffect(() => writeJson(PROFILE_SET_KEY, profileSet), [profileSet]);
  useEffect(() => writeJson(GUIDE_HIDDEN_KEY, guideHidden), [guideHidden]);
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
    void cloud.getSession().then((s) => {
      if (cancelled) return;
      setSession(s);
      setSessionChecked(true);
    });
    const unsubscribe = cloud.onAuthChange(setSession);
    // Signed out in another tab (or the session ran out): notice it as soon as this tab is looked at again.
    const recheck = () => {
      if (document.visibilityState === 'visible') void cloud.recheckSession().then((s) => !cancelled && setSession(s));
    };
    document.addEventListener('visibilitychange', recheck);
    window.addEventListener('focus', recheck);
    return () => {
      cancelled = true;
      unsubscribe();
      document.removeEventListener('visibilitychange', recheck);
      window.removeEventListener('focus', recheck);
    };
  }, []);

  const userId = session?.user.id ?? null;
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const pendingRef = useRef<PendingSync>({ ...emptyPending(), ...readJson<PendingSync>(SYNC_KEY) });
  const pulledFor = useRef<string | null>(null);
  const syncQueue = useRef<Promise<void>>(Promise.resolve());
  const syncFailed = useRef(false);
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
          // Another account used this browser before: its name must not carry over to this one.
          const switchedAccount = firstSignIn && pendingRef.current.userId !== null;
          if (switchedAccount) {
            const prev = userRef.current;
            userRef.current = { ...normalizeProfile(null), language: prev.language, theme: prev.theme, timezone: prev.timezone };
          }
          if (firstSignIn) {
            // Entries that belong to a previous account must not end up in this one, not even
            // ones it never got to send (pages need a session, so nothing here is this account's).
            const foreign = new Set(pendingRef.current.known);
            logsRef.current = switchedAccount ? [] : logsRef.current.filter((l) => !foreign.has(l.id) && !isSampleEntry(l));
            if (switchedAccount) {
              activitiesRef.current = [];
              setActivities([]);
              // The start guide and read notifications were the other account's too.
              setSeenNotices([]);
              setProfileSet(false);
              setGuideHidden(false);
            }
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
            ? // On an account's first sign-in here, the name comes from the account, never from whoever used this browser before.
              { ...userRef.current, email, displayName: firstSignIn ? metaName : userRef.current.displayName || metaName }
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
        syncFailed.current = false;
        setSyncState('synced');
      } catch {
        if (!active()) return;
        // One toast per outage, not one per retry.
        if (!syncFailed.current) toast(textRef.current.syncErrorTitle, textRef.current.syncErrorBody, 'error');
        syncFailed.current = true;
        setSyncState('error');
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

  // A failed sync (server down or restarting) is retried every 30 s until it goes through.
  useEffect(() => {
    if (!userId || syncState !== 'error') return;
    const timer = window.setInterval(() => void requestSync(userId), 30_000);
    return () => window.clearInterval(timer);
  }, [userId, syncState, requestSync]);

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

  // ---------- Quick activities ----------
  // Kept on the device; while signed in each one is also sent to the server, where admins see it.
  const activitiesRef = useRef(activities);
  activitiesRef.current = activities;
  const sending = useRef(new Set<string>());
  const activitiesPulledFor = useRef<string | null>(null);

  /** Sends activities the server does not have yet; failures stay marked and are retried later. */
  const sendActivities = useCallback(async (uid: string) => {
    const unsent = activitiesRef.current.filter((a) => a.synced === false && !sending.current.has(a.id));
    let failedOnce = false;
    for (const a of unsent) {
      if (sessionRef.current?.user.id !== uid) return;
      sending.current.add(a.id);
      try {
        await cloud.sendActivity(a);
        setActivities((prev) => prev.map((p) => (p.id === a.id ? { ...p, synced: true } : p)));
      } catch {
        failedOnce = true;
      } finally {
        sending.current.delete(a.id);
      }
    }
    if (failedOnce) {
      const tt = ACTIVITY_TOAST[userRef.current.language];
      toast(tt.offline, tt.offlineBody, 'warning');
    }
  }, [toast]);

  // After sign-in: download the account's activities once, then send what is still unsent.
  useEffect(() => {
    if (!userId) {
      activitiesPulledFor.current = null;
      return;
    }
    if (activitiesPulledFor.current === userId) return;
    activitiesPulledFor.current = userId;
    void cloud
      .fetchActivities()
      .then((remote) => {
        if (sessionRef.current?.user.id === userId) setActivities((prev) => mergeActivities(prev, remote));
      })
      .catch(() => {})
      .finally(() => void sendActivities(userId));
  }, [userId, sendActivities]);

  useEffect(() => {
    if (!userId) return;
    const onOnline = () => void sendActivities(userId);
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [userId, sendActivities]);

  const logActivity = useCallback(
    (kind: ActivityKind) => {
      const entry = createActivity(kind);
      setActivities((prev) => mergeActivities([entry], prev));
      const tt = ACTIVITY_TOAST[userRef.current.language];
      toast(tt.logged(ACTIVITY_META[kind].label[userRef.current.language], activityClock(entry.at, userRef.current.timezone)), tt.body, 'success');
      const uid = sessionRef.current?.user.id;
      if (uid) {
        activitiesRef.current = mergeActivities([entry], activitiesRef.current);
        void sendActivities(uid);
      }
    },
    [sendActivities, toast]
  );

  const removeActivity = useCallback((id: string) => {
    const entry = activitiesRef.current.find((a) => a.id === id);
    setActivities((prev) => prev.filter((a) => a.id !== id));
    if (entry?.synced && sessionRef.current) void cloud.deleteActivity(id).catch(() => {});
  }, []);

  /** Removes account data from this device. */
  const resetDevice = useCallback(() => {
    sessionRef.current = null;
    pulledFor.current = null;
    setPending(emptyPending());
    setSession(null);
    setLogs([]);
    setActivities([]);
    setSeenNotices([]);
    setProfileSet(false);
    setGuideHidden(false);
    setGuest(false);
    try {
      localStorage.removeItem('lelaptrack_profile_view');
    } catch {
      /* private mode */
    }
    setUser((prev) => ({ ...normalizeProfile(null), language: prev.language, theme: prev.theme }));
    // Signed out: back to the sign-in page, replacing the history entry so Back can't reopen the app.
    navigate('portal', null, true, false);
  }, [navigate, setPending, setGuest]);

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
      setProfileSet(true);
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
    try {
      await cloud.signOut();
    } catch {
      /* server unreachable: still sign out here, the device must not keep the account's data */
    }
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
  const isAdmin = session?.user.role === 'admin';
  const todayActivities = useMemo(() => activitiesOn(activities, today, user.timezone), [activities, today, user.timezone]);
  // Every visit to the bare link shows the front page first; it stays reachable at ?tab=tentang.
  const showLanding = tab === 'tentang' || (tab === 'dashboard' && atFront);
  const enterApp = (next: ActiveTab) => {
    if (next === 'portal') setGate(true);
    if (next === 'dashboard' && cloud.cloudEnabled && !session) setGuest(true);
    const go = () => {
      setWelcomeSeen(true);
      setAtFront(false);
      navigate(next, null, false, false);
    };
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (next === 'portal' && !reduced) {
      // The moon lifts off the front page and flies into the sign-in window; the camera follows it.
      const el = document.querySelector('.ln-moon') as HTMLElement | null;
      const r = el?.getBoundingClientRect();
      const visible = el && r && r.width > 0 && Number(getComputedStyle(el).opacity) > 0.2;
      if (visible) el.style.visibility = 'hidden';
      flyMoon(visible ? { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width } : { x: window.innerWidth * 0.7, y: 110, size: 80 }, go);
      return;
    }
    withViewTransition(go);
  };

  // After a successful sign-in the moon flies like a superhero to the Dashboard's sky (the sun
  // in light mode); the Dashboard's items come in once it has landed.
  const handleSignedIn = (username: string, isNew = false) => {
    setGuest(false);
    setGate(false);
    setWelcomeSeen(true);
    setAtFront(false);
    const go = () => navigate('dashboard', null, false, false);
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      go();
      toast(isNew ? WELCOME[lang].created(username) : WELCOME[lang].signedIn(username), '', 'success');
      return;
    }
    const seat = document.querySelector('.aw-moon circle')?.getBoundingClientRect();
    void flyToDashboard({
      from: seat && seat.width > 0 ? { x: seat.left + seat.width / 2, y: seat.top + seat.height / 2, size: seat.width } : null,
      dark,
      caption: isNew ? WELCOME[lang].created(username) : WELCOME[lang].signedIn(username),
      onSwitch: go,
    });
  };
  const authProps = {
    ...shared,
    session,
    onSignOut: handleSignOut,
    onDeleteAccount: handleDeleteAccount,
    onSignedIn: handleSignedIn,
  };

  // With cloud accounts on, every app page needs a signed-in session; the front page stays public.
  const needsLogin = cloud.cloudEnabled && !session && !guest && tab !== 'portal' && !showLanding;
  useEffect(() => {
    if (tab !== 'portal') setGate(false);
  }, [tab]);
  useEffect(() => {
    if (sessionChecked && needsLogin) navigate('portal', null, true, false);
  }, [sessionChecked, needsLogin, navigate]);
  if (cloud.cloudEnabled && !sessionChecked && !showLanding) {
    return <div className="dark min-h-screen bg-page" role="status" aria-label={common[lang].loading}></div>;
  }

  // Signing in is its own page: no sidebar, header or tab bar, only the brand and a way back.
  if ((tab === 'portal' && (!session || gate)) || (needsLogin && !session)) {
    return (
      <LocaleProvider value={{ lang, timezone: user.timezone, tzLabel }}>
        <div className="dark relative min-h-screen flex flex-col text-ink font-sans antialiased overflow-x-hidden">
          <NightSky />
          <header className="no-print relative z-[1]">
            <div className="max-w-6xl mx-auto w-full h-16 sm:h-20 px-4 sm:px-8 flex items-center justify-between gap-4">
              <Brand onHome={() => navigate('tentang')} />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => patchUser({ language: lang === 'id' ? 'en' : 'id' })}
                  aria-label={lang === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia'}
                  className="min-h-11 px-3 rounded-xl border border-line text-xs font-bold hover:bg-soft"
                >
                  {lang === 'id' ? 'EN' : 'ID'}
                </button>
                <button
                  type="button"
                  // With accounts on, the app pages behind this one need a session, so go to the front page;
                  // without them, back to wherever the visitor came from.
                  onClick={() => (!cloud.cloudEnabled && window.history.length > 1 ? window.history.back() : navigate('tentang'))}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-soft"
                >
                  <Icon name="arrow_back" className="text-[18px]" />
                  <span className="max-[359px]:sr-only">{common[lang].back}</span>
                </button>
              </div>
            </div>
          </header>
          <main id="main" tabIndex={-1} className="flex-1 flex flex-col">
            <Suspense fallback={<div className="flex-1" role="status"></div>}>
              <AuthView
                {...authProps}
                bare
                onContinue={() => {
                  setGate(false);
                  navigate('dashboard', null, false, false);
                }}
                onGuest={() => {
                  setGuest(true);
                  setGate(false);
                  navigate('dashboard', null, false, false);
                }}
              />
            </Suspense>
          </main>
          <ToastContainer toasts={toasts} onDismiss={dismissToast} closeLabel={common[lang].close} />
        </div>
      </LocaleProvider>
    );
  }

  if (showLanding) {
    return (
      <LocaleProvider value={{ lang, timezone: user.timezone, tzLabel }}>
        <Suspense fallback={<div className="min-h-screen bg-page" role="status"></div>}>
          <LandingView
            cloudAvailable={cloud.cloudEnabled}
            signedIn={!!session}
            onEnter={enterApp}
            onLanguage={(language: UserProfile['language']) => patchUser({ language })}
          />
        </Suspense>
      </LocaleProvider>
    );
  }

  return (
    <LocaleProvider value={{ lang, timezone: user.timezone, tzLabel }}>
      <div data-app-root className="min-h-screen flex flex-col bg-page text-ink font-sans antialiased" style={{ '--rail-w': railOpen ? '18rem' : '0rem' } as React.CSSProperties}>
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
          isAdmin={isAdmin}
          cloudAvailable={cloud.cloudEnabled}
          onSignOut={handleSignOut}
          onPatchUser={patchUser}
          dark={dark}
          railOpen={railOpen}
          onToggleRail={toggleRail}
        />

        {/* Content column: clears the xl sidebar and, on phones, the bottom tab bar. */}
        <div className="flex-1 flex flex-col xl:pl-[var(--rail-w)] transition-[padding] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none print:pl-0 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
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
                  todayActivities={todayActivities}
                  hasActivity={activities.length > 0}
                  signedIn={!!session}
                  onLogActivity={logActivity}
                  onRemoveActivity={removeActivity}
                  profileSet={profileSet}
                  guideHidden={guideHidden}
                  onHideGuide={() => setGuideHidden(true)}
                />
              )}
              {tab === 'jurnal-harian' && (
                <LogEntryView
                  key={editingEntry?.id ?? 'new'}
                  {...shared}
                  initialEntry={editingEntry}
                  onSave={saveLog}
                  onCancel={() => navigate('dashboard')}
                  activities={activities}
                  onOpenLog={(entry: SleepLogEntry) => navigate('jurnal-harian', entry.id)}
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
                <AuthView {...authProps} />
              )}
              {tab === 'admin' && <AdminView session={session} onNavigate={navigate} onToast={toast} />}
            </Suspense>
            <BackdropScene tab={tab} />
          </main>

          <Footer onAbout={() => navigate('tentang')} />
        </div>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} closeLabel={common[lang].close} />
      </div>
    </LocaleProvider>
  );
}

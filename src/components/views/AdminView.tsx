import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActiveTab, TriggerToast } from '../../types/index.ts';
import { Dict, intlLocale, useLocale } from '../../i18n/context.tsx';
import * as cloud from '../../lib/cloud.ts';
import { ACTIVITY_META } from '../../lib/activities.ts';
import { csvCell } from '../../lib/csv.ts';
import { downloadFile } from '../../lib/backup.ts';
import { Badge, Button, Card, Icon, PageHeader, PageTitle, inputClass } from '../ui.tsx';

/** How often the panel asks the server for new activity while it is on screen. */
const POLL_MS = 5000;
/** How long a newly arrived row keeps its "new" mark. */
const NEW_MARK_MS = 60_000;

type Filter = 'all' | cloud.AdminActivityKind;
const FILTERS: Filter[] = ['all', 'coffee', 'exercise', 'screen', 'dark_room', 'sleep_log'];

const id = {
  trail: 'Panel admin',
  kicker: 'Khusus admin',
  title: 'Panel admin',
  description: 'Isi database LelapTrack: aktivitas yang baru dicatat pengguna muncul di sini dalam beberapa detik.',
  live: (s: number) => `Live · diperbarui tiap ${s} detik`,
  offline: 'Gagal memuat, mencoba lagi',
  refresh: 'Muat ulang',
  csv: 'Unduh CSV',
  stats: { users: 'Total pengguna', active: 'Aktif 24 jam terakhir', activities: 'Aktivitas 24 jam terakhir', journals: 'Jurnal Harian 24 jam terakhir' },
  feed: 'Aktivitas terbaru',
  newMark: 'Baru',
  table: 'Tabel activity_logs',
  tableHint: 'Isi database, terbaru di atas',
  search: 'Cari username',
  searchPlaceholder: 'Cari username…',
  filterLabel: 'Filter jenis aktivitas',
  all: 'Semua',
  cols: { user: 'Pengguna', kind: 'Jenis', detail: 'Detail', time: 'Waktu' },
  empty: 'Tidak ada data yang cocok.',
  noData: 'Belum ada aktivitas. Aktivitas muncul di sini saat pengguna mencatat kopi, olahraga, atau mengisi Jurnal Harian.',
  clear: 'Hapus filter',
  showing: (n: number, total: number) => `Menampilkan ${n} dari ${total} baris terbaru`,
  usersTitle: 'Pengguna & peran',
  usersHint: 'Admin melihat menu Panel admin setelah masuk. Peran akunmu sendiri tidak bisa diubah dari sini.',
  ucols: { username: 'Username', role: 'Peran', joined: 'Bergabung', seen: 'Terakhir aktif', actions: 'Tindakan' },
  role: { admin: 'Admin', user: 'Pengguna' },
  you: 'kamu',
  makeAdmin: 'Jadikan admin',
  makeUser: 'Jadikan pengguna',
  reset: 'Atur ulang sandi',
  resetConfirm: (u: string) => `Atur ulang kata sandi ${u}? Kata sandi lama tidak berlaku dan ${u} keluar dari semua perangkat.`,
  tempTitle: (u: string) => `Kata sandi sementara untuk ${u}`,
  tempBody: 'Berikan ke pengguna secara langsung. Kata sandi ini hanya ditampilkan sekali; minta pengguna menggantinya di halaman Akun setelah masuk.',
  copy: 'Salin',
  copied: 'Tersalin',
  dismiss: 'Tutup',
  roleChanged: 'Peran diubah',
  roleChangedBody: (u: string, r: string) => `${u} sekarang ${r}.`,
  failed: 'Gagal',
  never: 'belum pernah',
  disabledTitle: 'Panel admin butuh server',
  disabledBody: 'Instalasi ini berjalan tanpa server, jadi tidak ada database bersama untuk dilihat. Jalankan server (docker compose up) dan isi VITE_API_URL.',
  signInTitle: 'Masuk sebagai admin',
  signInBody: 'Panel admin hanya untuk akun dengan peran admin. Masuk dari halaman Akun, sama seperti pengguna lain.',
  toAccount: 'Buka halaman Akun',
  notAdminTitle: 'Khusus admin',
  notAdminBody: 'Akun ini bukan admin. Minta admin mengubah peranmu, atau masuk dengan akun admin.',
  toDashboard: 'Kembali ke Dashboard',
  errors: {
    own_role: 'Peran akunmu sendiri tidak bisa diubah.',
    own_account: 'Ubah kata sandimu sendiri dari halaman Akun.',
    user_not_found: 'Pengguna tidak ditemukan.',
    not_admin: 'Akun ini bukan admin lagi.',
    network: 'Server tidak dapat dihubungi.',
  } as Record<string, string>,
};

const TEXT: Dict<typeof id> = {
  id,
  en: {
    trail: 'Admin panel',
    kicker: 'Admins only',
    title: 'Admin panel',
    description: "LelapTrack's database: activity users have just logged shows up here within seconds.",
    live: (s) => `Live · refreshes every ${s} seconds`,
    offline: 'Could not load, retrying',
    refresh: 'Refresh',
    csv: 'Download CSV',
    stats: { users: 'Total users', active: 'Active in the last 24 hours', activities: 'Activity in the last 24 hours', journals: 'Daily Journal in the last 24 hours' },
    feed: 'Latest activity',
    newMark: 'New',
    table: 'activity_logs table',
    tableHint: 'Database rows, newest first',
    search: 'Search username',
    searchPlaceholder: 'Search username…',
    filterLabel: 'Filter by activity',
    all: 'All',
    cols: { user: 'User', kind: 'Type', detail: 'Detail', time: 'Time' },
    empty: 'No matching rows.',
    noData: 'No activity yet. It shows up here when users log a coffee, exercise or a Daily Journal entry.',
    clear: 'Clear filters',
    showing: (n, total) => `Showing ${n} of the latest ${total} rows`,
    usersTitle: 'Users & roles',
    usersHint: 'Admins see the Admin panel in the menu after signing in. Your own role cannot be changed here.',
    ucols: { username: 'Username', role: 'Role', joined: 'Joined', seen: 'Last active', actions: 'Actions' },
    role: { admin: 'Admin', user: 'User' },
    you: 'you',
    makeAdmin: 'Make admin',
    makeUser: 'Make user',
    reset: 'Reset password',
    resetConfirm: (u) => `Reset ${u}'s password? The old password stops working and ${u} is signed out everywhere.`,
    tempTitle: (u) => `Temporary password for ${u}`,
    tempBody: 'Give it to the user in person. It is shown only once; ask them to change it on the Account page after signing in.',
    copy: 'Copy',
    copied: 'Copied',
    dismiss: 'Close',
    roleChanged: 'Role changed',
    roleChangedBody: (u, r) => `${u} is now ${r}.`,
    failed: 'Failed',
    never: 'never',
    disabledTitle: 'The admin panel needs the server',
    disabledBody: 'This installation runs without a server, so there is no shared database to show. Run the server (docker compose up) and set VITE_API_URL.',
    signInTitle: 'Sign in as an admin',
    signInBody: 'The admin panel is for accounts with the admin role. Sign in on the Account page, like any other user.',
    toAccount: 'Open the Account page',
    notAdminTitle: 'Admins only',
    notAdminBody: 'This account is not an admin. Ask an admin to change your role, or sign in with an admin account.',
    toDashboard: 'Back to Dashboard',
    errors: {
      own_role: 'You cannot change your own role.',
      own_account: 'Change your own password on the Account page.',
      user_not_found: 'User not found.',
      not_admin: 'This account is no longer an admin.',
      network: 'The server cannot be reached.',
    },
  },
};

interface AdminViewProps {
  session: cloud.Session | null;
  onNavigate: (tab: ActiveTab) => void;
  onToast: TriggerToast;
}

export const AdminView: React.FC<AdminViewProps> = ({ session, onNavigate, onToast }) => {
  const { lang, timezone } = useLocale();
  const t = TEXT[lang];
  const isAdmin = session?.user.role === 'admin';
  const [data, setData] = useState<cloud.AdminOverview | null>(null);
  const [failed, setFailed] = useState(false);
  const [denied, setDenied] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [fresh, setFresh] = useState<Record<string, number>>({});
  const [busyUser, setBusyUser] = useState<string | null>(null);
  const [temp, setTemp] = useState<{ username: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const seen = useRef<Set<string> | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await cloud.fetchAdminOverview();
      const now = Date.now();
      // Rows that were not there on the previous load are marked as new for a minute.
      if (seen.current) {
        const arrived = next.activities.filter((a) => !seen.current!.has(a.id + a.username)).map((a) => a.id + a.username);
        if (arrived.length) setFresh((prev) => ({ ...prev, ...Object.fromEntries(arrived.map((k) => [k, now])) }));
      }
      seen.current = new Set(next.activities.map((a) => a.id + a.username));
      setData(next);
      setFailed(false);
    } catch (err) {
      if ((err as { code?: string }).code === 'not_admin') setDenied(true);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!cloud.cloudEnabled || !isAdmin) return;
    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [isAdmin, load]);

  // Drops "new" marks once they are older than NEW_MARK_MS.
  useEffect(() => {
    if (!Object.keys(fresh).length) return;
    const timer = window.setTimeout(() => {
      const cutoff = Date.now() - NEW_MARK_MS;
      setFresh((prev) => Object.fromEntries(Object.entries(prev).filter(([, at]) => at > cutoff)));
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [fresh]);

  const errorText = (err: unknown) => t.errors[(err as { code?: string }).code ?? ''] ?? (err instanceof Error ? err.message : String(err));

  const when = (iso: string | null) =>
    iso
      ? new Intl.DateTimeFormat(intlLocale(lang), {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          timeZone: timezone,
        }).format(new Date(iso))
      : t.never;

  const kindLabel = (kind: cloud.AdminActivityKind) => ACTIVITY_META[kind]?.label[lang] ?? kind;

  const header = (status: React.ReactNode) => (
    <>
      <PageHeader icon="admin_panel_settings" trail={['LelapTrack', t.trail]} status={status} />
      <PageTitle
        kicker={t.kicker}
        title={t.title}
        description={t.description}
        actions={
          data && (
            <>
              <Button icon="refresh" onClick={() => void load()}>
                {t.refresh}
              </Button>
              <Button variant="primary" icon="download" onClick={() => downloadCsv()}>
                {t.csv}
              </Button>
            </>
          )
        }
      />
    </>
  );

  const gate = (icon: string, title: string, body: string, action: React.ReactNode) => (
    <div className="flex flex-col w-full pb-16">
      {header(null)}
      <div className="max-w-xl mx-auto w-full px-4 py-8">
        <Card className="p-8 space-y-4">
          <div className="flex items-center gap-3">
            <Icon name={icon} className="text-[28px] text-brand" />
            <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
          </div>
          <p className="text-sm text-muted leading-relaxed">{body}</p>
          {action}
        </Card>
      </div>
    </div>
  );

  if (!cloud.cloudEnabled) return gate('cloud_off', t.disabledTitle, t.disabledBody, null);
  if (!session)
    return gate(
      'login',
      t.signInTitle,
      t.signInBody,
      <Button variant="primary" icon="login" onClick={() => onNavigate('portal')}>
        {t.toAccount}
      </Button>
    );
  if (!isAdmin || denied)
    return gate(
      'lock',
      t.notAdminTitle,
      t.notAdminBody,
      <Button icon="space_dashboard" onClick={() => onNavigate('dashboard')}>
        {t.toDashboard}
      </Button>
    );

  const activities = data?.activities ?? [];
  const q = query.trim().toLowerCase();
  const rows = activities.filter((a) => (filter === 'all' || a.kind === filter) && (!q || a.username.includes(q)));

  function downloadCsv() {
    const lines = [
      ['id', 'username', 'kind', 'detail', 'created_at'].join(','),
      ...rows.map((a) => [a.id, a.username, a.kind, a.detail, a.at].map((v) => csvCell(v)).join(',')),
    ];
    downloadFile('lelaptrack-activity_logs.csv', `\uFEFF${lines.join('\r\n')}`, 'text/csv;charset=utf-8');
  }

  const changeRole = async (username: string, role: cloud.Role) => {
    setBusyUser(username);
    try {
      await cloud.setUserRole(username, role);
      onToast(t.roleChanged, t.roleChangedBody(username, t.role[role]), 'success');
      await load();
    } catch (err) {
      onToast(t.failed, errorText(err), 'error');
    } finally {
      setBusyUser(null);
    }
  };

  const resetPassword = async (username: string) => {
    if (!window.confirm(t.resetConfirm(username))) return;
    setBusyUser(username);
    try {
      const password = await cloud.resetUserPassword(username);
      setCopied(false);
      setTemp({ username, password });
    } catch (err) {
      onToast(t.failed, errorText(err), 'error');
    } finally {
      setBusyUser(null);
    }
  };

  const status = (
    <div
      role="status"
      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-soft/80 border border-line ${failed ? 'text-danger' : 'text-ok'}`}
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        {!failed && <span className="absolute inset-0 rounded-full bg-ok opacity-70 motion-safe:animate-ping"></span>}
        <span className={`relative h-2 w-2 rounded-full ${failed ? 'bg-danger' : 'bg-ok'}`}></span>
      </span>
      <span className="text-[11px] uppercase tracking-wider font-semibold">{failed ? t.offline : t.live(POLL_MS / 1000)}</span>
    </div>
  );

  const stats = data?.stats;

  return (
    <div className="flex flex-col w-full pb-16 motion-safe:animate-page">
      {header(status)}
      <div className="max-w-[1440px] mx-auto w-full px-4 md:px-8 lg:px-12 pb-6 space-y-6">
        {temp && (
          <div role="alert" className="rounded-2xl border border-streak-2/50 bg-warn-bg p-5 flex flex-col gap-3">
            <h2 className="font-display text-base font-bold text-ink">{t.tempTitle(temp.username)}</h2>
            <div className="flex flex-wrap items-center gap-3">
              <code className="rounded-xl bg-card border border-line px-4 py-2.5 font-mono text-lg tracking-wider text-ink select-all">{temp.password}</code>
              <Button
                icon={copied ? 'check' : 'content_copy'}
                onClick={() => void navigator.clipboard?.writeText(temp.password).then(() => setCopied(true))}
              >
                {copied ? t.copied : t.copy}
              </Button>
              <Button variant="ghost" onClick={() => setTemp(null)}>
                {t.dismiss}
              </Button>
            </div>
            <p className="text-xs text-muted">{t.tempBody}</p>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {(['users', 'active', 'activities', 'journals'] as const).map((key) => (
            <Card key={key} className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{t.stats[key]}</p>
              <p className={`mt-2 font-display text-3xl font-extrabold tabular-nums ${key === 'activities' ? 'text-streak' : 'text-ink'}`}>
                {stats ? stats[key] : '—'}
              </p>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <Card as="section" aria-labelledby="feed-title" className="xl:col-span-4 p-5 sm:p-6">
            <h2 id="feed-title" className="font-display text-lg font-bold text-ink">
              {t.feed}
            </h2>
            {activities.length === 0 ? (
              <p className="mt-3 text-sm text-muted leading-relaxed">{data ? t.noData : '…'}</p>
            ) : (
              <ul className="mt-3 space-y-1">
                {activities.slice(0, 8).map((a) => {
                  const meta = ACTIVITY_META[a.kind];
                  const isNew = fresh[a.id + a.username] !== undefined;
                  return (
                    <li key={a.id + a.username} className={`flex items-center gap-3 rounded-xl px-2.5 py-2.5 -mx-2.5 ${isNew ? 'bg-ok-bg' : ''}`}>
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta?.tone ?? ''}`}>
                        <Icon name={meta?.icon ?? 'bolt'} className="text-[18px]" />
                      </span>
                      <div className="flex-1 min-w-0 text-sm">
                        <p className="text-ink">
                          <b>{a.username}</b> · {kindLabel(a.kind)}
                          {a.detail ? ` · ${a.detail}` : ''}
                        </p>
                        <p className="text-xs text-subtle">{when(a.at)}</p>
                      </div>
                      {isNew && <Badge tone="ok">{t.newMark}</Badge>}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card as="section" aria-labelledby="table-title" className="xl:col-span-8 p-5 sm:p-6 min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="table-title" className="font-display text-lg font-bold text-ink">
                  {t.table}
                </h2>
                <p className="text-xs text-muted">{t.tableHint}</p>
              </div>
              <div className="w-full sm:w-56">
                <label htmlFor="admin-search" className="sr-only">
                  {t.search}
                </label>
                <input
                  id="admin-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className={inputClass}
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </div>
            </div>
            <div role="group" aria-label={t.filterLabel} className="mt-4 flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                  className={`min-h-9 px-3.5 rounded-full border text-sm font-semibold transition-colors ${
                    filter === f ? 'bg-brand-2 border-brand-2 text-white' : 'border-line text-muted hover:text-ink hover:border-line-strong'
                  }`}
                >
                  {f === 'all' ? t.all : kindLabel(f)}
                </button>
              ))}
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-subtle">
                    <th scope="col" className="py-2.5 pr-3 font-bold">ID</th>
                    <th scope="col" className="py-2.5 pr-3 font-bold">{t.cols.user}</th>
                    <th scope="col" className="py-2.5 pr-3 font-bold">{t.cols.kind}</th>
                    <th scope="col" className="py-2.5 pr-3 font-bold">{t.cols.detail}</th>
                    <th scope="col" className="py-2.5 font-bold">{t.cols.time}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => {
                    const meta = ACTIVITY_META[a.kind];
                    const isNew = fresh[a.id + a.username] !== undefined;
                    return (
                      <tr key={a.id + a.username} className={`border-b border-line/60 last:border-0 ${isNew ? 'bg-ok-bg' : ''}`}>
                        <td className="py-2.5 pr-3 font-mono text-xs text-subtle" title={a.id}>
                          {a.id.length > 14 ? `${a.id.slice(0, 12)}…` : a.id}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-ink">{a.username}</td>
                        <td className="py-2.5 pr-3">
                          <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${meta?.tone ?? ''}`}>
                            {kindLabel(a.kind)}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-muted">{a.detail || '—'}</td>
                        <td className="py-2.5 font-mono text-xs text-muted whitespace-nowrap">{when(a.at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {data && rows.length === 0 && (
                <div className="py-8 text-center text-sm text-muted">
                  <p>{activities.length ? t.empty : t.noData}</p>
                  {activities.length > 0 && (
                    <Button
                      className="mt-3"
                      onClick={() => {
                        setFilter('all');
                        setQuery('');
                      }}
                    >
                      {t.clear}
                    </Button>
                  )}
                </div>
              )}
            </div>
            <p className="mt-3 text-xs text-subtle tabular-nums">{t.showing(rows.length, activities.length)}</p>
          </Card>
        </div>

        <Card as="section" aria-labelledby="users-title" className="p-5 sm:p-6">
          <h2 id="users-title" className="font-display text-lg font-bold text-ink">
            {t.usersTitle}
          </h2>
          <p className="text-xs text-muted">{t.usersHint}</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-subtle">
                  <th scope="col" className="py-2.5 pr-3 font-bold">{t.ucols.username}</th>
                  <th scope="col" className="py-2.5 pr-3 font-bold">{t.ucols.role}</th>
                  <th scope="col" className="py-2.5 pr-3 font-bold">{t.ucols.joined}</th>
                  <th scope="col" className="py-2.5 pr-3 font-bold">{t.ucols.seen}</th>
                  <th scope="col" className="py-2.5 font-bold">{t.ucols.actions}</th>
                </tr>
              </thead>
              <tbody>
                {(data?.users ?? []).map((u) => {
                  const self = u.username === session.user.username;
                  return (
                    <tr key={u.username} className="border-b border-line/60 last:border-0">
                      <td className="py-3 pr-3">
                        <span className="font-semibold text-ink">{u.username}</span>
                        {self && <span className="ml-1.5 text-xs text-subtle">({t.you})</span>}
                        {u.displayName && u.displayName !== u.username && <p className="text-xs text-subtle">{u.displayName}</p>}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge tone={u.role === 'admin' ? 'streak' : 'brand'}>{t.role[u.role]}</Badge>
                      </td>
                      <td className="py-3 pr-3 text-muted whitespace-nowrap">{when(u.createdAt)}</td>
                      <td className="py-3 pr-3 text-muted whitespace-nowrap">{when(u.lastActive)}</td>
                      <td className="py-3">
                        {!self && (
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              disabled={busyUser === u.username}
                              onClick={() => void changeRole(u.username, u.role === 'admin' ? 'user' : 'admin')}
                            >
                              {u.role === 'admin' ? t.makeUser : t.makeAdmin}
                            </Button>
                            <Button size="sm" variant="ghost" icon="lock_reset" disabled={busyUser === u.username} onClick={() => void resetPassword(u.username)}>
                              {t.reset}
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { ActiveTab, SleepLogEntry, ThemePreference, TriggerToast, UserProfile } from '../../types/index.ts';
import { Dict, formatDate, formatDuration, formatNumber, useLocale } from '../../i18n/context.tsx';
import { common } from '../../i18n/common.ts';
import { clockMinus, cyclesForTarget, recommendedSchedule } from '../../lib/insights.ts';
import { TIMEZONE_OPTIONS, timezoneLabel } from '../../lib/timezone.ts';
import { BackupError, buildBackup, downloadFile, parseBackup, type ParsedBackup } from '../../lib/backup.ts';
import type { ReminderPermission } from '../../lib/reminders.ts';
import type { ReminderKind } from '../../App.tsx';
import { StorageChip, type StorageStatus } from '../StorageChip.tsx';
import { Badge, Button, Card, Field, Icon, PageHeader, PageTitle, Toggle, inputClass } from '../ui.tsx';
import { NurseCartoon, SleepClinicScene } from '../illustrations/HealthIllustrations.tsx';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.ts';
import { ProfileHero } from '../profile/ProfileHero.tsx';
import { ReadinessCard } from '../profile/ReadinessCard.tsx';
import { StreakVault } from '../profile/StreakVault.tsx';

const VIEW_KEY = 'lelaptrack_profile_view';
type ProfileTab = 'summary' | 'settings';

const id = {
  trail: 'Profil & Pengaturan',
  kicker: 'Pengaturan',
  title: 'Profil & pengaturan',
  description: 'Atur target tidur, pengingat, tampilan, dan data Anda.',
  sectionProfile: 'Profil & target tidur',
  name: 'Nama panggilan',
  namePlaceholder: 'Opsional',
  email: 'Email',
  emailHint: 'Hanya dipakai bila Anda masuk ke akun cloud.',
  emailLocked: 'Dikelola oleh akun Anda.',
  username: 'Nama pengguna',
  timezone: 'Zona waktu',
  target: 'Target tidur per malam',
  targetValue: (h: string) => `${h} jam`,
  anchor: 'Jam bangun biasa',
  anchorHint: 'Dipakai untuk saran jam tidur dan pengingat.',
  derived: 'Turunan dari pengaturan ini',
  derivedCycles: (n: number) => `${n} siklus 90 menit`,
  derivedBed: (bed: string, tz: string) => `Saran jam tidur ${bed} ${tz}`,
  unsaved: 'Ada perubahan yang belum disimpan.',
  save: 'Simpan perubahan',
  reset: 'Batalkan',
  sectionAppearance: 'Tampilan & bahasa',
  language: 'Bahasa',
  theme: 'Tema',
  themes: { light: 'Terang', dark: 'Gelap', system: 'Ikuti sistem' } as Record<ThemePreference, string>,
  sectionReminders: 'Pengingat',
  remindersNote:
    'Pengingat memakai notifikasi browser dan hanya muncul selama LelapTrack terbuka di sebuah tab (atau terpasang sebagai aplikasi dan masih berjalan). Untuk alarm yang selalu berbunyi, gunakan "Tambah ke kalender" di Dashboard.',
  permission: {
    granted: 'Notifikasi diizinkan',
    denied: 'Notifikasi diblokir di browser',
    default: 'Belum meminta izin notifikasi',
    unsupported: 'Browser tidak mendukung notifikasi',
  } as Record<ReminderPermission, string>,
  remindBedtime: 'Pengingat jam tidur',
  remindBedtimeDesc: (time: string, tz: string) => `Setiap hari pukul ${time} ${tz} (45 menit sebelum jam tidur).`,
  remindCaffeine: 'Batas kafein',
  remindCaffeineDesc: (time: string, tz: string) => `Setiap hari pukul ${time} ${tz} (8 jam sebelum jam tidur).`,
  remindWeekly: 'Ringkasan mingguan',
  remindWeeklyDesc: (tz: string) => `Setiap Minggu pukul 19:00 ${tz}.`,
  sectionData: 'Data & cadangan',
  dataSummary: (n: number, since: string) => (n ? `${n} entri tersimpan, sejak ${since}.` : 'Belum ada entri tersimpan.'),
  exportJson: 'Unduh cadangan (JSON)',
  importJson: 'Pulihkan dari cadangan',
  importHint: 'Pilih file cadangan LelapTrack (.json).',
  importMode: (n: number) =>
    `File berisi ${n} entri. Klik OK untuk MENGGABUNGKAN dengan data sekarang, atau Batal untuk memilih penggantian.`,
  importReplace: 'Ganti SEMUA data sekarang dengan isi file? Tindakan ini tidak bisa dibatalkan.',
  importErrors: {
    'invalid-json': 'File bukan JSON yang valid.',
    'not-lelaptrack': 'File ini bukan cadangan LelapTrack.',
    'no-valid-entries': 'Tidak ada entri valid di dalam file.',
  } as Record<BackupError['code'], string>,
  importFailed: 'Impor gagal',
  exportDone: 'Cadangan diunduh',
  exportDoneBody: 'Simpan file ini di tempat aman. Anda bisa memulihkannya di perangkat mana pun.',
  sample: 'Data contoh',
  loadSample: 'Muat data contoh',
  removeSample: 'Hapus data contoh',
  clearAll: 'Hapus semua entri',
  clearWord: 'HAPUS',
  clearHint: (w: string) => `Menghapus SEMUA entri jurnal dan tidak bisa dibatalkan. Unduh cadangan dulu bila perlu. Ketik ${w} untuk mengaktifkan tombol.`,
  clearInput: (w: string) => `Ketik ${w} untuk konfirmasi`,
  sectionAccount: 'Akun & privasi',
  localOnly:
    'Data Anda disimpan di penyimpanan lokal browser ini (localStorage), tanpa enkripsi, dan tidak dikirim ke server mana pun. Data hilang bila data situs dibersihkan, jadi unduh cadangan secara berkala.',
  cloudSignedIn: (email: string) =>
    `Masuk sebagai ${email}. Jurnal disimpan di database cloud yang hanya bisa diakses akun Anda, dan salinannya disimpan di browser ini.`,
  cloudSignedOut: 'Masuk atau buat akun untuk menyinkronkan jurnal antarperangkat.',
  goToAccount: 'Kelola akun',
  signIn: 'Masuk / daftar',
  signOut: 'Keluar',
  disclaimer: 'LelapTrack adalah alat bantu pencatatan, bukan perangkat medis. Konsultasikan gangguan tidur kepada tenaga kesehatan.',
  sectionSettings: 'Pengaturan',
  sectionSettingsHint: 'Target, pengingat, tampilan, dan data Anda.',
  startKicker: 'Mulai di sini',
  startTitle: 'Mulai rekam malam pertamamu',
  startBody:
    'Tren 7 malam, skor konsistensi, dan indeks kesiapan akan muncul di sini setelah Anda mencatat tidur. Atau coba dulu dengan data contoh.',
  startLog: 'Catat tidur',
  groupBackup: 'Cadangan',
  groupDanger: 'Zona berbahaya',
  savebarAria: 'Perubahan profil',
  tabs: { summary: 'Ringkasan', settings: 'Pengaturan' } as Record<ProfileTab, string>,
  tabsAria: 'Bagian profil',
};

const TEXT: Dict<typeof id> = {
  id,
  en: {
    trail: 'Profile & Settings',
    kicker: 'Settings',
    title: 'Profile & settings',
    description: 'Set your sleep target, reminders, appearance and data.',
    sectionProfile: 'Profile & sleep target',
    name: 'Display name',
    namePlaceholder: 'Optional',
    email: 'Email',
    emailHint: 'Only used if you sign in to a cloud account.',
    emailLocked: 'Managed by your account.',
    username: 'Username',
    timezone: 'Timezone',
    target: 'Nightly sleep target',
    targetValue: (h) => `${h} hours`,
    anchor: 'Usual wake time',
    anchorHint: 'Used for bedtime suggestions and reminders.',
    derived: 'Derived from these settings',
    derivedCycles: (n) => `${n} 90-minute cycles`,
    derivedBed: (bed, tz) => `Suggested bedtime ${bed} ${tz}`,
    unsaved: 'You have unsaved changes.',
    save: 'Save changes',
    reset: 'Discard',
    sectionAppearance: 'Appearance & language',
    language: 'Language',
    theme: 'Theme',
    themes: { light: 'Light', dark: 'Dark', system: 'Match system' },
    sectionReminders: 'Reminders',
    remindersNote:
      'Reminders use browser notifications and only appear while LelapTrack is open in a tab (or installed as an app and still running). For an alarm that always rings, use "Add to calendar" on the Dashboard.',
    permission: {
      granted: 'Notifications allowed',
      denied: 'Notifications blocked in the browser',
      default: 'Notification permission not requested yet',
      unsupported: 'This browser does not support notifications',
    },
    remindBedtime: 'Bedtime reminder',
    remindBedtimeDesc: (time, tz) => `Daily at ${time} ${tz} (45 minutes before bedtime).`,
    remindCaffeine: 'Caffeine cut-off',
    remindCaffeineDesc: (time, tz) => `Daily at ${time} ${tz} (8 hours before bedtime).`,
    remindWeekly: 'Weekly summary',
    remindWeeklyDesc: (tz) => `Every Sunday at 19:00 ${tz}.`,
    sectionData: 'Data & backup',
    dataSummary: (n, since) => (n ? `${n} entries stored, since ${since}.` : 'No entries stored yet.'),
    exportJson: 'Download backup (JSON)',
    importJson: 'Restore from backup',
    importHint: 'Choose a LelapTrack backup file (.json).',
    importMode: (n) => `The file contains ${n} entries. Click OK to MERGE with your current data, or Cancel to choose replacing.`,
    importReplace: 'Replace ALL current data with the file contents? This cannot be undone.',
    importErrors: {
      'invalid-json': 'The file is not valid JSON.',
      'not-lelaptrack': 'This is not a LelapTrack backup.',
      'no-valid-entries': 'The file has no valid entries.',
    },
    importFailed: 'Import failed',
    exportDone: 'Backup downloaded',
    exportDoneBody: 'Keep this file somewhere safe. You can restore it on any device.',
    sample: 'Sample data',
    loadSample: 'Load sample data',
    removeSample: 'Remove sample data',
    clearAll: 'Delete all entries',
    clearWord: 'DELETE',
    clearHint: (w) => `Deletes ALL journal entries and cannot be undone. Download a backup first if needed. Type ${w} to enable the button.`,
    clearInput: (w) => `Type ${w} to confirm`,
    sectionAccount: 'Account & privacy',
    localOnly:
      "Your data is kept in this browser's local storage (localStorage), unencrypted, and is not sent to any server. It is lost if site data is cleared, so download a backup regularly.",
    cloudSignedIn: (email) =>
      `Signed in as ${email}. Your journal is stored in a cloud database only your account can access, with a copy in this browser.`,
    cloudSignedOut: 'Sign in or create an account to sync your journal across devices.',
    goToAccount: 'Manage account',
    signIn: 'Sign in / sign up',
    signOut: 'Sign out',
    disclaimer: 'LelapTrack is a journaling aid, not a medical device. Talk to a health professional about sleep problems.',
    sectionSettings: 'Settings',
    sectionSettingsHint: 'Your target, reminders, appearance and data.',
    startKicker: 'Start here',
    startTitle: 'Record your first night',
    startBody:
      'Your 7-night trend, consistency score and readiness index appear here once you log your sleep. Or try it first with sample data.',
    startLog: 'Log sleep',
    groupBackup: 'Backup',
    groupDanger: 'Danger zone',
    savebarAria: 'Profile changes',
    tabs: { summary: 'Summary', settings: 'Settings' },
    tabsAria: 'Profile sections',
  },
};

interface ProfileViewProps {
  user: UserProfile;
  logs: SleepLogEntry[];
  today: string;
  storage: StorageStatus;
  hasSample: boolean;
  permission: ReminderPermission;
  signedIn: boolean;
  cloudAvailable: boolean;
  onUpdateUser: (user: UserProfile) => void;
  onPatchUser: (patch: Partial<UserProfile>) => void;
  onSetReminder: (kind: ReminderKind, enabled: boolean) => Promise<boolean>;
  onImport: (parsed: ParsedBackup, mode: 'merge' | 'replace') => void;
  onLoadSample: () => void;
  onRemoveSample: () => void;
  onClearAll: () => void;
  onSignOut: () => void;
  onNavigate: (tab: ActiveTab) => void;
  onToast: TriggerToast;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  logs,
  today,
  storage,
  hasSample,
  permission,
  signedIn,
  cloudAvailable,
  onUpdateUser,
  onPatchUser,
  onSetReminder,
  onImport,
  onLoadSample,
  onRemoveSample,
  onClearAll,
  onSignOut,
  onNavigate,
  onToast,
}) => {
  const { lang } = useLocale();
  const t = TEXT[lang];
  const c = common[lang];
  const fileRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<ProfileTab>(() => (localStorage.getItem(VIEW_KEY) === 'settings' ? 'settings' : 'summary'));
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);
  const [clearText, setClearText] = useState('');
  const pickView = (v: ProfileTab) => {
    setView(v);
    localStorage.setItem(VIEW_KEY, v);
  };

  const [form, setForm] = useState({
    displayName: user.displayName,
    email: user.email,
    timezone: user.timezone,
    targetSleepHours: user.targetSleepHours,
    wakeTimeAnchor: user.wakeTimeAnchor,
  });
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== user[k]);
  const formTz = timezoneLabel(form.timezone);
  const formRec = recommendedSchedule(form.wakeTimeAnchor || user.wakeTimeAnchor, form.targetSleepHours);
  const savedRec = recommendedSchedule(user.wakeTimeAnchor, user.targetSleepHours);
  const savedTz = timezoneLabel(user.timezone);
  const oldest = logs.length ? logs[logs.length - 1].date : today;

  const timezoneOptions = TIMEZONE_OPTIONS.some((o) => o.value === form.timezone)
    ? TIMEZONE_OPTIONS
    : [{ value: form.timezone, label: form.timezone }, ...TIMEZONE_OPTIONS];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({ ...user, ...form, displayName: form.displayName.trim(), email: signedIn ? user.email : form.email.trim() });
  };

  const handleExport = () => {
    downloadFile(`lelaptrack-cadangan-${today}.json`, JSON.stringify(buildBackup(user, logs), null, 2), 'application/json');
    onToast(t.exportDone, t.exportDoneBody, 'success');
  };

  const handleImportFile = async (file: File) => {
    try {
      const parsed = parseBackup(await file.text());
      if (window.confirm(t.importMode(parsed.logs.length))) {
        onImport(parsed, 'merge');
      } else if (window.confirm(t.importReplace)) {
        onImport(parsed, 'replace');
      }
    } catch (err) {
      const code = err instanceof BackupError ? err.code : 'invalid-json';
      onToast(t.importFailed, t.importErrors[code], 'error');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const reduced = usePrefersReducedMotion();
  const resetForm = () =>
    setForm({
      displayName: user.displayName,
      email: user.email,
      timezone: user.timezone,
      targetSleepHours: user.targetSleepHours,
      wakeTimeAnchor: user.wakeTimeAnchor,
    });

  /** Opens the settings tab, then brings a field or section into view and moves keyboard focus to it. */
  const focusTarget = (elementId: string) => {
    pickView('settings');
    setPendingFocus(elementId);
  };
  useEffect(() => {
    if (!pendingFocus || view !== 'settings') return;
    const el = document.getElementById(pendingFocus);
    el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    el?.focus({ preventScroll: true });
    setPendingFocus(null);
  }, [pendingFocus, view, reduced]);

  const sectionTitle = (icon: string, title: string, headingId?: string) => (
    <h2 id={headingId} className="font-sans text-base font-bold text-ink border-b border-line pb-3 mb-5 flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-linear-to-br from-bio-2/15 to-circadian/15">
        <Icon name={icon} className="text-[18px] text-bio" />
      </span>
      {title}
    </h2>
  );

  const groupLabel = (text: string) => (
    <span className="block text-[11px] uppercase tracking-wider font-bold text-subtle">{text}</span>
  );

  const targetFill = `${((form.targetSleepHours - 6) / 4) * 100}%`;

  return (
    <div className={`flex flex-col w-full ${dirty ? 'pb-36' : 'pb-16'}`}>
      <PageHeader
        icon="account_circle"
        trail={['LelapTrack', t.trail]}
        status={<StorageChip status={storage} />}
        onBack={() => onNavigate('dashboard')}
        backLabel={c.back}
      />
      <PageTitle
        kicker={t.kicker}
        title={t.title}
        description={t.description}
        art={<NurseCartoon className="h-36 w-auto" />}
      />

      <div className="max-w-[1440px] mx-auto w-full px-4 md:px-8 lg:px-12 pb-5">
        <div role="tablist" aria-label={t.tabsAria} className="inline-flex w-full sm:w-auto gap-1 p-1 rounded-full border border-line bg-soft/80 backdrop-blur">
          {(['summary', 'settings'] as ProfileTab[]).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              id={`profile-tab-${v}`}
              aria-selected={view === v}
              aria-controls={`profile-panel-${v}`}
              onClick={() => pickView(v)}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                view === v ? 'bg-brand-2 text-white shadow-sm' : 'text-muted hover:text-ink hover:bg-soft-2'
              }`}
            >
              <Icon name={v === 'summary' ? 'insights' : 'tune'} className="text-[18px]" />
              {t.tabs[v]}
            </button>
          ))}
        </div>
      </div>

      {view === 'summary' ? (
        <div
          role="tabpanel"
          id="profile-panel-summary"
          aria-labelledby="profile-tab-summary"
          className="max-w-[1440px] mx-auto w-full px-4 md:px-8 lg:px-12 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6"
        >
          {logs.length > 0 ? (
            <>
              <div className="lg:col-span-8 motion-safe:animate-rise">
                <ProfileHero user={user} logs={logs} today={today} onEdit={() => focusTarget('profile-name')} />
              </div>
              <div className="lg:col-span-4 motion-safe:animate-rise [animation-delay:60ms]">
                <ReadinessCard logs={logs} targetHours={user.targetSleepHours} today={today} onNavigate={onNavigate} />
              </div>
            </>
          ) : (
            <>
              {/* no entries yet: one invitation only */}
              <div className="lg:col-span-12 motion-safe:animate-rise">
                <ProfileHero user={user} logs={logs} today={today} onEdit={() => focusTarget('profile-name')} />
              </div>
            <Card as="section" className="lg:col-span-12 relative overflow-hidden p-6 sm:p-8" aria-labelledby="profile-start-title">
              <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-bio-2/15 blur-3xl"></div>
              <div className="relative grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:items-center">
                <div className="flex flex-col gap-5 max-w-2xl">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-bio">{t.startKicker}</p>
                    <h2 id="profile-start-title" className="font-display text-xl sm:text-2xl font-bold text-ink">
                      {t.startTitle}
                    </h2>
                    <p className="mt-1 text-sm text-muted leading-relaxed">{t.startBody}</p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button variant="primary" icon="edit_note" onClick={() => onNavigate('jurnal-harian')}>
                      {t.startLog}
                    </Button>
                    <Button icon="science" onClick={onLoadSample}>
                      {t.loadSample}
                    </Button>
                  </div>
                </div>
                <SleepClinicScene className="order-first md:order-none w-full max-w-xs sm:max-w-sm md:max-w-none mx-auto" />
              </div>
            </Card>
            </>
          )}
          <div className="lg:col-span-12">
            <StreakVault
              logs={logs}
              user={user}
              permission={permission}
              today={today}
              onNavigate={onNavigate}
              onShowReminders={() => focusTarget('profile-reminders')}
            />
          </div>
        </div>
      ) : (
        <div
          role="tabpanel"
          id="profile-panel-settings"
          aria-labelledby="profile-tab-settings"
          className="max-w-[1440px] mx-auto w-full px-4 md:px-8 lg:px-12 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start"
        >
          <div className="lg:col-span-7 flex flex-col gap-5 lg:gap-6">
          <Card as="section" className="p-6" aria-labelledby="profile-section-profile">
            {sectionTitle('person', t.sectionProfile, 'profile-section-profile')}
            <form id="profile-form" onSubmit={handleSave} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field id="profile-name" label={t.name}>
                  <input
                    id="profile-name"
                    value={form.displayName}
                    maxLength={60}
                    placeholder={t.namePlaceholder}
                    onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field id="profile-email" label={signedIn ? t.username : t.email} hint={signedIn ? t.emailLocked : t.emailHint}>
                  <input
                    id="profile-email"
                    type={signedIn ? 'text' : 'email'}
                    value={signedIn ? user.email : form.email}
                    disabled={signedIn}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={inputClass}
                    aria-describedby="profile-email-hint"
                  />
                </Field>
                <Field id="profile-tz" label={t.timezone}>
                  <select
                    id="profile-tz"
                    value={form.timezone}
                    onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                    className={inputClass}
                  >
                    {timezoneOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="profile-anchor" label={`${t.anchor} (${formTz})`} hint={t.anchorHint}>
                  <input
                    id="profile-anchor"
                    type="time"
                    value={form.wakeTimeAnchor}
                    onChange={(e) => e.target.value && setForm({ ...form, wakeTimeAnchor: e.target.value })}
                    className={inputClass}
                    aria-describedby="profile-anchor-hint"
                  />
                </Field>
              </div>
              <div>
                <label htmlFor="profile-target" className="text-xs uppercase font-semibold text-ink tracking-wider flex justify-between">
                  <span>{t.target}</span>
                  <span className="text-bio tabular-nums">{t.targetValue(formatNumber(form.targetSleepHours, lang))}</span>
                </label>
                <input
                  id="profile-target"
                  type="range"
                  min={6}
                  max={10}
                  step={0.5}
                  value={form.targetSleepHours}
                  onChange={(e) => setForm({ ...form, targetSleepHours: parseFloat(e.target.value) })}
                  className="lt-range mt-2"
                  style={{ '--fill': targetFill } as React.CSSProperties}
                />
              </div>
              <div className="flex items-start gap-3 p-4 rounded-2xl border border-line bg-soft/60 text-sm">
                <Icon name="auto_awesome" className="text-[20px] text-bio mt-0.5" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-bold text-subtle mb-1">{t.derived}</p>
                  <p className="text-ink tabular-nums">
                    {t.derivedCycles(cyclesForTarget(form.targetSleepHours))} ({formatDuration(formRec.sleepMinutes, lang)}) ·{' '}
                    {t.derivedBed(formRec.bedtime, formTz)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" variant="primary" icon="save" disabled={!dirty}>
                  {t.save}
                </Button>
                {dirty && <Button onClick={resetForm}>{t.reset}</Button>}
              </div>
            </form>
          </Card>

          <Card
            as="section"
            id="profile-reminders"
            tabIndex={-1}
            className="p-6 scroll-mt-28 focus:outline-none"
            aria-labelledby="profile-section-reminders"
          >
            {sectionTitle('notifications', t.sectionReminders, 'profile-section-reminders')}
            <div className="mb-4">
              <Badge tone={permission === 'granted' ? 'ok' : permission === 'denied' ? 'danger' : 'neutral'}>{t.permission[permission]}</Badge>
            </div>
            <div className="space-y-3">
              <Toggle
                id="remind-bedtime"
                checked={user.notifications.circadianBedtimeWindow && permission === 'granted'}
                onChange={(v) => onSetReminder('circadianBedtimeWindow', v)}
                label={t.remindBedtime}
                description={t.remindBedtimeDesc(clockMinus(savedRec.bedtime, 45), savedTz)}
              />
              <Toggle
                id="remind-caffeine"
                checked={user.notifications.caffeineCutoff && permission === 'granted'}
                onChange={(v) => onSetReminder('caffeineCutoff', v)}
                label={t.remindCaffeine}
                description={t.remindCaffeineDesc(clockMinus(savedRec.bedtime, 8 * 60), savedTz)}
              />
              <Toggle
                id="remind-weekly"
                checked={user.notifications.weeklyReport && permission === 'granted'}
                onChange={(v) => onSetReminder('weeklyReport', v)}
                label={t.remindWeekly}
                description={t.remindWeeklyDesc(savedTz)}
              />
            </div>
            <p className="text-xs text-muted mt-4 leading-relaxed">{t.remindersNote}</p>
          </Card>
          </div>
          <div className="lg:col-span-5 flex flex-col gap-5 lg:gap-6">
          <Card as="section" className="p-6" aria-labelledby="profile-section-appearance">
            {sectionTitle('palette', t.sectionAppearance, 'profile-section-appearance')}
            <div className="space-y-5">
              <fieldset>
                <legend className="text-xs uppercase font-semibold text-ink tracking-wider mb-2">{t.language}</legend>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-full border border-line bg-soft">
                  {([
                    ['id', 'Indonesia'],
                    ['en', 'English'],
                  ] as const).map(([code, label]) => (
                    <label
                      key={code}
                      className={`inline-flex items-center justify-center gap-2 rounded-full px-2 py-2.5 text-[12px] font-semibold cursor-pointer transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-2 ${
                        user.language === code ? 'bg-brand-2 text-white shadow-sm' : 'text-muted hover:text-ink hover:bg-soft-2'
                      }`}
                    >
                      <input
                        type="radio"
                        name="language"
                        value={code}
                        checked={user.language === code}
                        onChange={() => onPatchUser({ language: code })}
                        className="sr-only"
                      />
                      <span className="text-[10px] font-bold tracking-wider opacity-70">{code.toUpperCase()}</span>
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="text-xs uppercase font-semibold text-ink tracking-wider mb-2">{t.theme}</legend>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-full border border-line bg-soft">
                  {(['light', 'dark', 'system'] as ThemePreference[]).map((th) => (
                    <label
                      key={th}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider cursor-pointer transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-2 ${
                        user.theme === th ? 'bg-brand-2 text-white shadow-sm' : 'text-muted hover:text-ink hover:bg-soft-2'
                      }`}
                    >
                      <input
                        type="radio"
                        name="theme"
                        value={th}
                        checked={user.theme === th}
                        onChange={() => onPatchUser({ theme: th })}
                        className="sr-only"
                      />
                      <Icon name={th === 'light' ? 'light_mode' : th === 'dark' ? 'dark_mode' : 'contrast'} className="text-[16px]" />
                      {t.themes[th]}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </Card>

          <Card as="section" className="p-6" aria-labelledby="profile-section-data">
            {sectionTitle('database', t.sectionData, 'profile-section-data')}
            <p className="text-sm text-muted mb-5 tabular-nums">{t.dataSummary(logs.length, formatDate(oldest, lang, 'medium'))}</p>
            <div className="space-y-5">
              <div className="space-y-2">
                {groupLabel(t.groupBackup)}
                <div className="flex flex-col gap-2">
                  <Button icon="download" onClick={handleExport}>
                    {t.exportJson}
                  </Button>
                  <Button icon="upload" onClick={() => fileRef.current?.click()}>
                    {t.importJson}
                  </Button>
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  aria-label={t.importHint}
                  tabIndex={-1}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleImportFile(file);
                  }}
                />
              </div>
              <div className="space-y-2">
                {groupLabel(t.sample)}
                {hasSample ? (
                  <Button icon="delete_sweep" onClick={onRemoveSample} className="w-full">
                    {t.removeSample}
                  </Button>
                ) : (
                  <Button icon="science" onClick={onLoadSample} className="w-full">
                    {t.loadSample}
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card as="section" className="p-6" aria-labelledby="profile-section-account">
            {sectionTitle('shield_person', t.sectionAccount, 'profile-section-account')}
            <div className="space-y-4 text-sm text-muted leading-relaxed">
              {cloudAvailable && signedIn ? (
                <>
                  <p>{t.cloudSignedIn(user.email)}</p>
                  <div className="flex flex-wrap gap-3">
                    <Button icon="manage_accounts" onClick={() => onNavigate('portal')}>
                      {t.goToAccount}
                    </Button>
                    <Button variant="danger" icon="logout" onClick={onSignOut}>
                      {t.signOut}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p>{t.localOnly}</p>
                  {cloudAvailable && (
                    <>
                      <p>{t.cloudSignedOut}</p>
                      <Button variant="primary" icon="login" onClick={() => onNavigate('portal')}>
                        {t.signIn}
                      </Button>
                    </>
                  )}
                </>
              )}
              <p className="text-xs border-t border-line pt-4">{t.disclaimer}</p>
              <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-bg/40 p-4">
                {groupLabel(t.groupDanger)}
                <p className="text-xs leading-relaxed">{t.clearHint(t.clearWord)}</p>
                <input
                  value={clearText}
                  onChange={(e) => setClearText(e.target.value)}
                  placeholder={t.clearWord}
                  aria-label={t.clearInput(t.clearWord)}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={logs.length === 0}
                  className={`${inputClass} uppercase tracking-widest`}
                />
                <Button
                  variant="danger"
                  icon="delete_forever"
                  disabled={logs.length === 0 || clearText.trim().toUpperCase() !== t.clearWord}
                  onClick={() => {
                    onClearAll();
                    setClearText('');
                  }}
                  className="w-full"
                >
                  {t.clearAll}
                </Button>
              </div>
            </div>
          </Card>
          </div>
        </div>
      )}

      {dirty && (
        <div role="region" aria-label={t.savebarAria} className="no-print fixed inset-x-0 xl:left-[var(--rail-w)] transition-[left] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] bottom-24 md:bottom-4 z-40 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3 rounded-2xl sm:rounded-full border border-line bg-card/90 backdrop-blur-xl shadow-2xl px-4 sm:pl-5 sm:pr-2 py-2 motion-safe:animate-rise">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-warn" role="status">
              <span className="h-2 w-2 rounded-full bg-streak-2 motion-safe:animate-pulse-soft" aria-hidden="true"></span>
              {t.unsaved}
            </span>
            <Button size="sm" variant="ghost" onClick={resetForm}>
              {t.reset}
            </Button>
            <Button size="sm" type="submit" form="profile-form" variant="primary" icon="save">
              {t.save}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

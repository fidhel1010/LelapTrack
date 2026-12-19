import React from 'react';
import { ActiveTab, SleepLogEntry, UserProfile } from '../../types/index.ts';
import { Dict, useText } from '../../i18n/context.tsx';
import { currentStreak, longestStreak } from '../../lib/insights.ts';
import { BadgeId, BadgeState, badgeVault } from '../../lib/achievements.ts';
import type { ReminderPermission } from '../../lib/reminders.ts';
import { Card, Icon } from '../ui.tsx';

type BadgeCopy = { title: string; hint: string; done: string; action: string };

const TEXT: Dict<{
  kicker: string;
  title: string;
  current: string;
  best: string;
  nights: (n: number) => string;
  unlocked: (n: number, total: number) => string;
  locked: string;
  progress: (current: number, goal: number, unit: BadgeState['unit']) => string;
  badges: Record<BadgeId, BadgeCopy>;
}> = {
  id: {
    kicker: 'Streak & badge',
    title: 'Vault pencapaian',
    current: 'Streak sekarang',
    best: 'Terpanjang',
    nights: (n) => `${n} malam`,
    unlocked: (n, total) => `${n}/${total} terbuka`,
    locked: 'Terkunci',
    progress: (c, g, unit) => (unit === 'points' ? `skor ${c}/${g}` : unit === 'steps' ? `${c}/${g}` : `${c}/${g} malam`),
    badges: {
      'first-entry': { title: 'Catatan pertama', hint: 'Catat satu malam di Jurnal Harian.', done: 'Jurnal tidurmu sudah dimulai.', action: 'Buka jurnal' },
      'streak-7': { title: 'Tujuh malam beruntun', hint: 'Catat jurnal 7 hari berturut-turut.', done: 'Seminggu penuh tercatat.', action: 'Catat malam ini' },
      steady: { title: 'Ritme stabil', hint: 'Skor konsistensi ≥ 80 dari minimal 5 malam dalam 14 hari.', done: 'Jam tidurmu stabil.', action: 'Lihat histori' },
      'on-target': { title: 'Sepekan sesuai target', hint: '5 malam dalam 7 hari terakhir mencapai target durasi.', done: 'Target tidur terpenuhi.', action: 'Buka jurnal' },
      'in-window': { title: 'Tepat di jendela', hint: 'Tidur ±30 menit dari jam saran sebanyak 5 malam.', done: 'Kamu tidur tepat waktu.', action: 'Buka kalkulator' },
      reminders: { title: 'Pengingat aktif', hint: 'Izinkan notifikasi dan nyalakan satu pengingat di bawah.', done: 'Pengingat siap membantumu.', action: 'Atur pengingat' },
    },
  },
  en: {
    kicker: 'Streak & badges',
    title: 'Achievement vault',
    current: 'Current streak',
    best: 'Longest',
    nights: (n) => `${n} ${n === 1 ? 'night' : 'nights'}`,
    unlocked: (n, total) => `${n}/${total} unlocked`,
    locked: 'Locked',
    progress: (c, g, unit) => (unit === 'points' ? `score ${c}/${g}` : unit === 'steps' ? `${c}/${g}` : `${c}/${g} nights`),
    badges: {
      'first-entry': { title: 'First entry', hint: 'Log one night in the Daily Journal.', done: 'Your sleep journal has begun.', action: 'Open journal' },
      'streak-7': { title: 'Seven in a row', hint: 'Log your journal 7 days in a row.', done: 'A full week logged.', action: 'Log tonight' },
      steady: { title: 'Steady rhythm', hint: 'Consistency score ≥ 80 from at least 5 nights in 14 days.', done: 'Your sleep times are steady.', action: 'See history' },
      'on-target': { title: 'On-target week', hint: '5 nights in the last 7 days reach your duration target.', done: 'Sleep target met.', action: 'Open journal' },
      'in-window': { title: 'In the window', hint: 'Go to bed within ±30 minutes of the suggested time on 5 nights.', done: 'You sleep right on time.', action: 'Open calculator' },
      reminders: { title: 'Reminders on', hint: 'Allow notifications and switch on a reminder below.', done: 'Reminders have your back.', action: 'Set reminders' },
    },
  },
};

const ICONS: Record<BadgeId, string> = {
  'first-entry': 'edit_note',
  'streak-7': 'local_fire_department',
  steady: 'graphic_eq',
  'on-target': 'target',
  'in-window': 'bedtime',
  reminders: 'notifications_active',
};

/** Where a locked badge sends the user to make progress. */
const ACTIONS: Record<BadgeId, ActiveTab | 'reminders'> = {
  'first-entry': 'jurnal-harian',
  'streak-7': 'jurnal-harian',
  steady: 'histori',
  'on-target': 'jurnal-harian',
  'in-window': 'kalkulator-siklus',
  reminders: 'reminders',
};

export const StreakVault: React.FC<{
  logs: SleepLogEntry[];
  user: UserProfile;
  permission: ReminderPermission;
  today: string;
  onNavigate: (tab: ActiveTab) => void;
  onShowReminders: () => void;
}> = ({ logs, user, permission, today, onNavigate, onShowReminders }) => {
  const t = useText(TEXT);
  const vault = badgeVault(logs, user, permission, today);
  const unlockedCount = vault.filter((b) => b.unlocked).length;
  const now = currentStreak(logs, today);
  const best = longestStreak(logs);

  const go = (id: BadgeId) => {
    const target = ACTIONS[id];
    if (target === 'reminders') onShowReminders();
    else onNavigate(target);
  };

  return (
    <Card as="section" className="p-6 h-full flex flex-col gap-5" aria-labelledby="vault-title">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-streak">{t.kicker}</p>
          <h2 id="vault-title" className="font-display text-lg font-bold text-ink">
            {t.title}
          </h2>
        </div>
        <span className="rounded-full border border-line bg-soft/70 px-2.5 py-0.5 text-[11px] font-semibold text-muted tabular-nums">
          {t.unlocked(unlockedCount, vault.length)}
        </span>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <div className="relative overflow-hidden rounded-2xl border border-streak-2/35 bg-streak-2/10 p-4">
          <div aria-hidden="true" className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-streak-2/25 blur-2xl"></div>
          <Icon name="local_fire_department" filled className={`relative text-[26px] text-streak ${now > 0 ? 'motion-safe:animate-pulse-soft' : ''}`} />
          <p className="relative mt-1 font-display text-3xl font-extrabold text-ink tabular-nums leading-none">{now}</p>
          <p className="relative mt-1 text-[11px] uppercase tracking-wider font-semibold text-streak">{t.current}</p>
        </div>
        <div className="rounded-2xl border border-line bg-soft/60 p-4">
          <Icon name="military_tech" className="text-[26px] text-brand" />
          <p className="mt-1 font-display text-3xl font-extrabold text-ink tabular-nums leading-none">{best}</p>
          <p className="mt-1 text-[11px] uppercase tracking-wider font-semibold text-muted">{t.best}</p>
        </div>
      </div>
      <p className="sr-only">
        {t.current}: {t.nights(now)}. {t.best}: {t.nights(best)}.
      </p>

      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
        {vault.map((b) => {
          const copy = t.badges[b.id];
          return (
            <li
              key={b.id}
              className={`group relative flex flex-col gap-2 rounded-2xl border p-3.5 transition-colors ${
                b.unlocked ? 'border-bio-2/35 bg-linear-to-br from-bio-2/10 to-circadian/10' : 'border-line bg-soft/40'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    b.unlocked
                      ? 'bg-linear-to-br from-bio-2 to-circadian text-white shadow-[0_0_18px_-4px_var(--lt-bio-2)]'
                      : 'bg-soft-2 text-subtle'
                  }`}
                >
                  <Icon name={ICONS[b.id]} filled={b.unlocked} className="text-[20px]" />
                  {!b.unlocked && (
                    <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-card border border-line">
                      <Icon name="lock" className="text-[11px] text-subtle" />
                    </span>
                  )}
                </span>
                <div className="min-w-0">
                  <p className={`text-sm font-semibold leading-tight ${b.unlocked ? 'text-ink' : 'text-muted'}`}>{copy.title}</p>
                  {!b.unlocked && <p className="text-[10px] uppercase tracking-wider text-subtle font-semibold">{t.locked}</p>}
                </div>
              </div>
              <p className="text-[11px] text-muted leading-relaxed">{b.unlocked ? copy.done : copy.hint}</p>
              {!b.unlocked && (
                <>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-soft-2 overflow-hidden" aria-hidden="true">
                      <div
                        className="h-full rounded-full bg-linear-to-r from-streak-2 to-bio-2"
                        style={{ width: `${(b.current / b.goal) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-[10px] text-subtle tabular-nums">{t.progress(b.current, b.goal, b.unit)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => go(b.id)}
                    className="self-start inline-flex items-center gap-1 rounded-full text-[11px] font-semibold text-brand hover:underline"
                    aria-label={`${copy.action}: ${copy.title}`}
                  >
                    {copy.action}
                    <Icon name="arrow_forward" className="text-[14px]" />
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
};

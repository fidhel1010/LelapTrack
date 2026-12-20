import React, { useState } from 'react';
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
  unlockedTag: string;
  pick: string;
  close: string;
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
    unlockedTag: 'Terbuka',
    pick: 'Ketuk lencana untuk melihat syarat dan cara membukanya.',
    close: 'Tutup',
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
    unlockedTag: 'Unlocked',
    pick: 'Tap a badge to see what unlocks it.',
    close: 'Close',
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
  const [open, setOpen] = useState<BadgeId | null>(null);
  const sel = vault.find((b) => b.id === open) ?? null;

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

      <div className="grid gap-4 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:items-start">
        <div className="grid grid-cols-2 gap-3">
          <div className="relative overflow-hidden rounded-2xl border border-streak-2/35 bg-streak-2/10 p-4">
            <div aria-hidden="true" className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-streak-2/25 blur-2xl"></div>
            <Icon name="local_fire_department" filled className={`relative text-[24px] text-streak ${now > 0 ? 'motion-safe:animate-pulse-soft' : ''}`} />
            <p className="relative mt-1 font-display text-3xl font-extrabold text-ink tabular-nums leading-none">{now}</p>
            <p className="relative mt-1 text-[10px] uppercase tracking-wider font-semibold text-streak">{t.current}</p>
          </div>
          <div className="rounded-2xl border border-line bg-soft/60 p-4">
            <Icon name="military_tech" className="text-[24px] text-brand" />
            <p className="mt-1 font-display text-3xl font-extrabold text-ink tabular-nums leading-none">{best}</p>
            <p className="mt-1 text-[10px] uppercase tracking-wider font-semibold text-muted">{t.best}</p>
          </div>
          <p className="sr-only">
            {t.current}: {t.nights(now)}. {t.best}: {t.nights(best)}.
          </p>
        </div>

        <div className="space-y-3">
          <ul className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {vault.map((b) => {
              const copy = t.badges[b.id];
              const active = open === b.id;
              return (
                <li key={b.id}>
                  <button
                    type="button"
                    aria-expanded={active}
                    aria-controls="vault-detail"
                    onClick={() => setOpen(active ? null : b.id)}
                    className={`flex h-full w-full flex-col items-center gap-1.5 rounded-2xl border px-1.5 py-3 text-center transition-colors ${
                      active
                        ? 'border-brand-3 bg-brand-3/15'
                        : b.unlocked
                          ? 'border-bio-2/35 bg-linear-to-br from-bio-2/10 to-circadian/10 hover:border-bio-2/60'
                          : 'border-line bg-soft/40 hover:border-line-strong'
                    }`}
                  >
                    <span
                      className={`relative flex h-10 w-10 items-center justify-center rounded-xl ${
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
                    <span className={`text-[11px] font-semibold leading-tight ${b.unlocked ? 'text-ink' : 'text-muted'}`}>{copy.title}</span>
                    <span className="sr-only">{b.unlocked ? t.unlockedTag : t.locked}</span>
                    {!b.unlocked && (
                      <span className="h-1 w-10 rounded-full bg-soft-2 overflow-hidden" aria-hidden="true">
                        <span
                          className="block h-full rounded-full bg-linear-to-r from-streak-2 to-bio-2"
                          style={{ width: `${(b.current / b.goal) * 100}%` }}
                        ></span>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          <div id="vault-detail" aria-live="polite" className="rounded-2xl border border-line bg-soft/50 px-4 py-3 text-xs text-muted leading-relaxed">
            {sel ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 basis-48">
                  <span className="font-semibold text-ink">{t.badges[sel.id].title}</span>
                  {' · '}
                  {sel.unlocked ? t.badges[sel.id].done : t.badges[sel.id].hint}
                  {!sel.unlocked && <span className="ml-1 text-subtle tabular-nums">({t.progress(sel.current, sel.goal, sel.unit)})</span>}
                </p>
                {!sel.unlocked && (
                  <button
                    type="button"
                    onClick={() => go(sel.id)}
                    className="inline-flex items-center gap-1 rounded-full text-[11px] font-semibold text-brand hover:underline"
                    aria-label={`${t.badges[sel.id].action}: ${t.badges[sel.id].title}`}
                  >
                    {t.badges[sel.id].action}
                    <Icon name="arrow_forward" className="text-[14px]" />
                  </button>
                )}
              </div>
            ) : (
              <p className="flex items-center gap-2">
                <Icon name="touch_app" className="text-[16px] text-brand" />
                {t.pick}
              </p>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

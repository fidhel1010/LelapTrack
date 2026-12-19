import React, { useEffect, useRef, useState } from 'react';
import { ActiveTab, ActivityEntry, ActivityKind } from '../../types/index.ts';
import { Dict, useLocale, useText } from '../../i18n/context.tsx';
import { ACTIVITY_KINDS, ACTIVITY_META, activityClock } from '../../lib/activities.ts';
import { Badge, Card, Icon } from '../ui.tsx';

/*
 * Guidance and quick logging on the Dashboard, for users who do not yet know where to start:
 * - StartChecklist: three first steps, ticked off from the user's own data;
 * - QuickActivity: one tap to log a coffee, exercise, screen time or a dark room;
 * - GuidedTour: a short tour that highlights each part of the page;
 * - TargetHelp: explains the sleep target card.
 */

const TEXT: Dict<{
  newBadge: string;
  guide: string;
  startTitle: string;
  progress: (done: number, total: number) => string;
  steps: { profile: string; activity: string; journal: string };
  hide: string;
  quickTitle: string;
  quickBody: string;
  logged: (what: string) => string;
  todayTitle: string;
  todayEmpty: string;
  toHistory: string;
  remove: (what: string, time: string) => string;
  pending: string;
  tour: string;
  tourStep: (i: number, n: number) => string;
  next: string;
  back: string;
  finish: string;
  close: string;
  tourSteps: Record<TourTarget, { title: string; body: string }>;
  helpOpen: string;
  helpBody: (hours: string, cycles: number, wake: string, latency: number) => string;
}> = {
  id: {
    newBadge: 'Baru',
    guide: 'Panduan',
    startTitle: 'Mulai di sini',
    progress: (d, n) => `${d} dari ${n} selesai`,
    steps: {
      profile: 'Atur target tidur di Profil',
      activity: 'Catat satu aktivitas (coba Kopi)',
      journal: 'Isi Jurnal Harian semalam',
    },
    hide: 'Sembunyikan panduan',
    quickTitle: 'Catat aktivitas cepat',
    quickBody: 'Satu ketukan, waktunya tercatat otomatis.',
    logged: (w) => `Catat ${w}`,
    todayTitle: 'Aktivitas hari ini',
    todayEmpty: 'Belum ada aktivitas hari ini. Ketuk salah satu tombol di samping untuk mencatat.',
    toHistory: 'Lihat di Histori',
    remove: (w, t) => `Hapus ${w} pukul ${t}`,
    pending: 'Belum terkirim',
    tour: 'Mulai tur 1 menit',
    tourStep: (i, n) => `Tur · langkah ${i} dari ${n}`,
    next: 'Berikutnya',
    back: 'Kembali',
    finish: 'Selesai',
    close: 'Tutup tur',
    tourSteps: {
      checklist: { title: 'Mulai di sini', body: 'Checklist ini menunjukkan langkah pertama. Centangnya terisi sendiri saat langkahnya kamu lakukan.' },
      quick: { title: 'Catat aktivitas cepat', body: 'Minum kopi atau main HP sebelum tidur? Ketuk tombolnya, jamnya tercatat otomatis.' },
      target: { title: 'Target tidur harian', body: 'Jam tidur yang disarankan malam ini, dihitung dari jam bangun dan target di Profil.' },
      nav: { title: 'Menu', body: 'Jurnal Harian untuk mencatat tidur, Kalkulator Siklus untuk merencanakan jam tidur, Histori untuk melihat grafik.' },
    },
    helpOpen: 'Apa arti target tidur?',
    helpBody: (h, c, w, l) =>
      `Target ${h} jam dibulatkan ke ${c} siklus tidur utuh (1 siklus ≈ 90 menit). Saran jam tidur dihitung mundur dari jam bangun ${w}, ditambah sekitar ${l} menit untuk terlelap. Ubah target dan jam bangun di Profil.`,
  },
  en: {
    newBadge: 'New',
    guide: 'Guide',
    startTitle: 'Start here',
    progress: (d, n) => `${d} of ${n} done`,
    steps: {
      profile: 'Set your sleep target in Profile',
      activity: 'Log one activity (try Coffee)',
      journal: "Fill in last night's Daily Journal",
    },
    hide: 'Hide guide',
    quickTitle: 'Quick activity log',
    quickBody: 'One tap; the time is recorded for you.',
    logged: (w) => `Log ${w}`,
    todayTitle: "Today's activity",
    todayEmpty: 'No activity yet today. Tap one of the buttons to log it.',
    toHistory: 'See in History',
    remove: (w, t) => `Remove ${w} at ${t}`,
    pending: 'Not sent yet',
    tour: 'Take the 1-minute tour',
    tourStep: (i, n) => `Tour · step ${i} of ${n}`,
    next: 'Next',
    back: 'Back',
    finish: 'Done',
    close: 'Close tour',
    tourSteps: {
      checklist: { title: 'Start here', body: 'This checklist shows your first steps. Each one ticks itself once you have done it.' },
      quick: { title: 'Quick activity log', body: 'Had coffee or used your phone before bed? Tap the button; the time is recorded for you.' },
      target: { title: 'Daily sleep target', body: "Tonight's suggested bedtime, worked out from the wake time and target in Profile." },
      nav: { title: 'Menu', body: 'Daily Journal to log your sleep, Cycle Calculator to plan bedtimes, History to see the charts.' },
    },
    helpOpen: 'What does the sleep target mean?',
    helpBody: (h, c, w, l) =>
      `A ${h}-hour target is rounded to ${c} full sleep cycles (1 cycle ≈ 90 minutes). The suggested bedtime counts back from your ${w} wake time, plus about ${l} minutes to fall asleep. Change the target and wake time in Profile.`,
  },
};

// ---------- Start checklist ----------

export const StartChecklist: React.FC<{
  done: { profile: boolean; activity: boolean; journal: boolean };
  onNavigate: (tab: ActiveTab) => void;
  onOpenLog: () => void;
  onDismiss: () => void;
}> = ({ done, onNavigate, onOpenLog, onDismiss }) => {
  const t = useText(TEXT);
  const items = [
    { key: 'profile', label: t.steps.profile, done: done.profile, go: () => onNavigate('profil') },
    {
      key: 'activity',
      label: t.steps.activity,
      done: done.activity,
      go: () => document.getElementById('quick-activity')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    },
    { key: 'journal', label: t.steps.journal, done: done.journal, go: onOpenLog },
  ];
  const count = items.filter((i) => i.done).length;

  return (
    <Card as="section" data-tour="checklist" aria-labelledby="start-title" className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-bio">
            {t.newBadge} · {t.guide}
          </p>
          <h2 id="start-title" className="mt-1 font-display text-lg font-bold text-ink">
            {t.startTitle}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-brand tabular-nums">{t.progress(count, items.length)}</span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t.hide}
            title={t.hide}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-ink hover:bg-soft"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        </div>
      </div>
      <div
        className="mt-4 h-1.5 rounded-full bg-soft-2 overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={items.length}
        aria-valuenow={count}
        aria-label={t.progress(count, items.length)}
      >
        <div
          className="h-full rounded-full bg-linear-to-r from-bio-2 to-circadian transition-[width] duration-500"
          style={{ width: `${(count / items.length) * 100}%` }}
        ></div>
      </div>
      <ol className="mt-4 grid gap-2.5 md:grid-cols-3">
        {items.map((item) => (
          <li key={item.key}>
            <button
              type="button"
              onClick={item.go}
              className="w-full min-h-12 flex items-center gap-3 rounded-xl bg-soft/70 border border-line px-3.5 py-3 text-left text-sm transition-colors hover:border-line-strong"
            >
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  item.done ? 'bg-ok text-page' : 'border-2 border-bio-2'
                }`}
              >
                {item.done && <Icon name="check" className="text-[16px]" />}
              </span>
              <span className={item.done ? 'text-muted line-through' : 'text-ink font-medium'}>{item.label}</span>
              <span className="sr-only">{item.done ? ' ✓' : ''}</span>
            </button>
          </li>
        ))}
      </ol>
    </Card>
  );
};

// ---------- Quick activity log ----------

export const QuickActivity: React.FC<{
  today: ActivityEntry[];
  signedIn: boolean;
  onLog: (kind: ActivityKind) => void;
  onRemove: (id: string) => void;
  onNavigate: (tab: ActiveTab) => void;
}> = ({ today, signedIn, onLog, onRemove, onNavigate }) => {
  const t = useText(TEXT);
  const { lang, timezone } = useLocale();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
      <Card as="section" id="quick-activity" data-tour="quick" aria-labelledby="quick-title" className="lg:col-span-7 p-5 sm:p-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-bio">{t.newBadge}</p>
        <h2 id="quick-title" className="mt-1 font-display text-lg font-bold text-ink">
          {t.quickTitle}
        </h2>
        <p className="text-sm text-muted">{t.quickBody}</p>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {ACTIVITY_KINDS.map((kind) => {
            const meta = ACTIVITY_META[kind];
            const label = meta.label[lang];
            return (
              <button
                key={kind}
                type="button"
                onClick={() => onLog(kind)}
                aria-label={t.logged(label)}
                className="group min-h-24 flex flex-col items-center justify-center gap-2 rounded-2xl bg-soft/70 border border-line px-2 py-3 text-sm font-semibold text-ink transition-[border-color,translate] hover:border-line-strong motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-95"
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${meta.tone}`}>
                  <Icon name={meta.icon} className="text-[21px]" />
                </span>
                {label}
              </button>
            );
          })}
        </div>
      </Card>

      <Card as="section" aria-labelledby="today-title" className="lg:col-span-5 p-5 sm:p-6 flex flex-col">
        <div className="flex items-center justify-between gap-3">
          <h2 id="today-title" className="font-display text-lg font-bold text-ink">
            {t.todayTitle}
          </h2>
          <button type="button" onClick={() => onNavigate('histori')} className="text-sm font-semibold text-brand hover:underline">
            {t.toHistory}
          </button>
        </div>
        {today.length === 0 ? (
          <p className="mt-3 text-sm text-muted leading-relaxed">{t.todayEmpty}</p>
        ) : (
          <ul className="mt-3 space-y-1" aria-live="polite">
            {today.map((a) => {
              const meta = ACTIVITY_META[a.kind];
              const label = meta.label[lang];
              const time = activityClock(a.at, timezone);
              return (
                <li key={a.id} className="flex items-center gap-3 rounded-xl px-2 py-2 -mx-2 hover:bg-soft/60">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}>
                    <Icon name={meta.icon} className="text-[18px]" />
                  </span>
                  <span className="flex-1 min-w-0 text-sm font-semibold text-ink">{label}</span>
                  {signedIn && a.synced === false && <Badge tone="warn">{t.pending}</Badge>}
                  <span className="font-mono text-sm text-muted tabular-nums">{time}</span>
                  <button
                    type="button"
                    onClick={() => onRemove(a.id)}
                    aria-label={t.remove(label, time)}
                    title={t.remove(label, time)}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-subtle hover:text-danger hover:bg-danger-bg"
                  >
                    <Icon name="close" className="text-[17px]" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
};

// ---------- Guided tour ----------

type TourTarget = 'checklist' | 'quick' | 'target' | 'nav';
const TOUR_ORDER: TourTarget[] = ['checklist', 'quick', 'target', 'nav'];

/** The first visible element for a tour step (the menu lives in the sidebar or the bottom bar). */
function findTarget(target: TourTarget): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`));
  return all.find((el) => el.getClientRects().length > 0) ?? null;
}

export const TourButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const t = useText(TEXT);
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-bio-2/50 bg-bio-2/10 px-4 text-[11px] font-bold uppercase tracking-wider text-bio hover:bg-bio-2/20"
    >
      <Icon name="explore" className="text-[17px]" />
      {t.tour}
    </button>
  );
};

/**
 * Highlights one part of the page at a time with an outline and explains it in a small dialog.
 * Steps whose part is not on screen (a hidden checklist) are skipped. Escape closes the tour.
 */
export const GuidedTour: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const t = useText(TEXT);
  const [steps] = useState(() => TOUR_ORDER.filter((s) => findTarget(s)));
  const [index, setIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const step = steps[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (!step) return;
    const el = findTarget(step);
    if (!el) return;
    const prev = { outline: el.style.outline, offset: el.style.outlineOffset };
    el.style.outline = '3px solid var(--lt-streak-2)';
    el.style.outlineOffset = '4px';
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    dialogRef.current?.focus();
    return () => {
      el.style.outline = prev.outline;
      el.style.outlineOffset = prev.offset;
    };
  }, [step]);

  if (!step) return null;
  const last = index === steps.length - 1;
  const copy = t.tourSteps[step];

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="false"
      aria-labelledby="tour-title"
      className="no-print fixed z-[70] bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-6 right-4 left-4 sm:left-auto sm:w-[22rem] rounded-2xl border border-streak-2/50 bg-card p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] outline-none motion-safe:animate-rise"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-streak">{t.tourStep(index + 1, steps.length)}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="-mt-1.5 -mr-1.5 flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-ink hover:bg-soft"
        >
          <Icon name="close" className="text-[18px]" />
        </button>
      </div>
      <h2 id="tour-title" className="mt-1 font-display text-lg font-bold text-ink">
        {copy.title}
      </h2>
      <p className="mt-1 text-sm text-muted leading-relaxed">{copy.body}</p>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIndex(index - 1)}
          disabled={index === 0}
          className="min-h-10 px-3 rounded-full text-sm font-semibold text-muted hover:text-ink disabled:invisible"
        >
          {t.back}
        </button>
        <button
          type="button"
          onClick={() => (last ? onClose() : setIndex(index + 1))}
          className="min-h-10 px-5 rounded-full bg-streak-2 text-sm font-bold text-[#1f1500] hover:brightness-110"
        >
          {last ? t.finish : t.next}
        </button>
      </div>
    </div>
  );
};

// ---------- Sleep target help ----------

export const TargetHelp: React.FC<{ hours: string; cycles: number; wake: string; latency: number }> = ({ hours, cycles, wake, latency }) => {
  const t = useText(TEXT);
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="target-help"
        aria-label={t.helpOpen}
        title={t.helpOpen}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted hover:text-ink hover:border-line-strong"
      >
        <Icon name="help" className="text-[18px]" />
      </button>
      {open && (
        <p
          id="target-help"
          role="note"
          className="absolute right-0 top-11 z-10 w-72 rounded-xl border border-line bg-card p-3.5 text-xs leading-relaxed text-muted shadow-[0_20px_40px_-20px_rgba(0,0,0,0.7)]"
        >
          {t.helpBody(hours, cycles, wake, latency)}
        </p>
      )}
    </div>
  );
};

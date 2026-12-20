import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ActiveTab, ActivityEntry, SleepLogEntry, TriggerToast, UserProfile } from '../../types/index.ts';
import { habitsForNight } from '../../lib/activities.ts';
import { setLeaveGuard } from '../../lib/leaveGuard.ts';
import { Dict, formatDate, formatDuration, useLocale } from '../../i18n/context.tsx';
import { common, cycleLabel } from '../../i18n/common.ts';
import { evaluateSleepEntry } from '../../utils/circadian.ts';
import { createEntry } from '../../lib/entries.ts';
import { DEFAULT_LATENCY, addDays, hasEntryForDate } from '../../lib/insights.ts';
import { StorageChip, type StorageStatus } from '../StorageChip.tsx';
import { Badge, Button, Card, Field, Icon, PageHeader, PageTitle, inputClass } from '../ui.tsx';
import { DoctorCartoon } from '../illustrations/HealthIllustrations.tsx';
import { BiometricRing } from '../profile/BiometricRing.tsx';

const id = {
  trail: 'Jurnal Harian',
  newKicker: 'Entri baru',
  editKicker: 'Edit entri',
  newTitle: 'Tambah jurnal tidur',
  editTitle: 'Edit jurnal tidur',
  description: 'Catat jam tidur dan kebiasaan malam Anda. Durasi, siklus, dan status dihitung otomatis.',
  back: 'Kembali ke Dashboard',
  sectionSleep: 'Tidur semalam',
  sectionWake: 'Saat bangun',
  date: 'Tanggal bangun',
  dateHint: 'Tanggal Anda bangun tidur.',
  latency: 'Latensi tidur (menit)',
  latencyHint: 'Perkiraan waktu dari memejamkan mata sampai terlelap.',
  bedtime: 'Jam mulai tidur',
  bedtimeHint: 'Saat Anda berbaring dan mematikan lampu.',
  wake: 'Jam bangun',
  wakeHint: 'Saat Anda benar-benar bangun.',
  sameTime: 'Jam tidur dan jam bangun tidak boleh sama.',
  futureDate: 'Tanggal tidak boleh di masa depan.',
  tooOld: 'Tanggal paling lama satu tahun yang lalu.',
  tooLong: 'Durasinya lebih dari 16 jam. Periksa lagi jam tidur dan jam bangun.',
  duplicate: 'Sudah ada entri untuk tanggal ini. Menyimpan akan menambah entri kedua.',
  freshness: 'Tingkat kesegaran saat bangun (1–5)',
  sectionHygiene: 'Kebiasaan malam',
  caffeine: 'Minum kafein sore/malam',
  caffeineHint: 'Kopi, teh, atau minuman berenergi setelah sekitar pukul 14:00.',
  screen: 'Bebas layar sebelum tidur',
  screenValue: (m: number) => `${m} menit`,
  exercise: 'Olahraga berat malam hari',
  exerciseHint: 'Latihan intens kurang dari 2 jam sebelum tidur.',
  room: 'Kamar sejuk & gelap',
  roomHint: 'Sekitar 19–21°C dengan cahaya minimal.',
  sectionNotes: 'Catatan (opsional)',
  notesPlaceholder: 'Mis. terbangun sekali tengah malam, mimpi, suasana hati pagi ini…',
  summary: 'Hasil perhitungan',
  totalInBed: 'Total di tempat tidur',
  cleanSleep: 'Tidur bersih (tanpa latensi)',
  cycles: 'Siklus 90 menit',
  status: 'Status',
  optimalExplain: 'Optimal = minimal 7 jam tidur bersih dan berakhir dekat ujung siklus (±12 menit).',
  save: 'Simpan jurnal',
  update: 'Simpan perubahan',
  step: (n: number) => `Langkah ${n}`,
  live: 'Langsung',
  ofTarget: 'dari target',
  ringLabel: (pct: number, dur: string) => `Tidur bersih ${dur}, ${pct}% dari target harian.`,
  notesCount: (n: number) => `${n}/2000`,
  latencyCustom: 'Lainnya',
  latencyChip: (m: number) => (m >= 45 ? `${m}+ mnt` : `${m} mnt`),
  openExisting: 'Buka entri tanggal ini',
  fromActivity: 'Dari catatan aktivitas',
  leave: 'Isian jurnal belum disimpan. Buang isian dan pindah halaman?',
  tipTitle: 'Saran',
  tipOptimal: (n: number) => `Pas! Tidurmu berakhir di ujung siklus ke-${n}. Pertahankan jam ini.`,
  tipBed: (n: number, wake: string, bed: string) => `Supaya genap ${n} siklus penuh dengan bangun pukul ${wake}, mulailah tidur pukul ${bed}.`,
};

const TEXT: Dict<typeof id> = {
  id,
  en: {
    trail: 'Daily Journal',
    newKicker: 'New entry',
    editKicker: 'Edit entry',
    newTitle: 'Add sleep entry',
    editTitle: 'Edit sleep entry',
    description: 'Log your sleep times and evening habits. Duration, cycles and status are calculated automatically.',
    back: 'Back to Dashboard',
    sectionSleep: "Last night's sleep",
    sectionWake: 'When you woke up',
    date: 'Wake-up date',
    dateHint: 'The date you woke up.',
    latency: 'Sleep latency (minutes)',
    latencyHint: 'Roughly how long it took to fall asleep.',
    bedtime: 'Bedtime',
    bedtimeHint: 'When you lay down and turned off the lights.',
    wake: 'Wake time',
    wakeHint: 'When you were fully awake.',
    sameTime: 'Bedtime and wake time cannot be the same.',
    futureDate: 'The date cannot be in the future.',
    tooOld: 'The date can be at most one year ago.',
    tooLong: 'That is more than 16 hours. Check the bedtime and wake time again.',
    duplicate: 'There is already an entry for this date. Saving will add a second one.',
    freshness: 'How refreshed you felt on waking (1–5)',
    sectionHygiene: 'Evening habits',
    caffeine: 'Had afternoon/evening caffeine',
    caffeineHint: 'Coffee, tea or energy drinks after roughly 2 pm.',
    screen: 'Screen-free time before bed',
    screenValue: (m) => `${m} minutes`,
    exercise: 'Intense exercise in the evening',
    exerciseHint: 'Hard training less than 2 hours before bed.',
    room: 'Cool & dark room',
    roomHint: 'Around 19–21°C with minimal light.',
    sectionNotes: 'Notes (optional)',
    notesPlaceholder: 'E.g. woke up once at night, dreams, mood this morning…',
    summary: 'Calculated result',
    totalInBed: 'Total in bed',
    cleanSleep: 'Actual sleep (minus latency)',
    cycles: '90-minute cycles',
    status: 'Status',
    optimalExplain: 'Optimal = at least 7 hours of actual sleep, ending close to a cycle boundary (±12 min).',
    save: 'Save entry',
    update: 'Save changes',
    step: (n) => `Step ${n}`,
    live: 'Live',
    ofTarget: 'of target',
    ringLabel: (pct, dur) => `Actual sleep ${dur}, ${pct}% of your daily target.`,
    notesCount: (n) => `${n}/2000`,
    latencyCustom: 'Other',
    latencyChip: (m) => (m >= 45 ? `${m}+ min` : `${m} min`),
    openExisting: 'Open the entry for this date',
    fromActivity: 'From your activity log',
    leave: 'Your journal entry is not saved. Discard it and leave this page?',
    tipTitle: 'Tip',
    tipOptimal: (n) => `Spot on! Your sleep ends at the edge of cycle ${n}. Keep these times.`,
    tipBed: (n, wake, bed) => `To get ${n} full cycles waking at ${wake}, start sleeping at ${bed}.`,
  },
};

const LATENCY_CHIPS = [5, 15, 30, 45];

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
};
const toClock = (minutes: number) => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

const FRESH_ICON = ['', 'sentiment_very_dissatisfied', 'sentiment_dissatisfied', 'sentiment_neutral', 'sentiment_satisfied', 'sentiment_very_satisfied'];

/** Numbered step heading used by the three form cards. */
const StepHeading: React.FC<{ n: number; icon: string; stepLabel: string; children: React.ReactNode }> = ({ n, icon, stepLabel, children }) => (
  <div className="flex items-center gap-3 border-b border-line pb-4 mb-6">
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-2 font-display text-sm font-bold text-white shadow-[0_8px_18px_-10px_var(--lt-brand-2)]"
      aria-hidden="true"
    >
      {n}
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-subtle" aria-hidden="true">
        {stepLabel}
      </p>
      {children}
    </div>
    <Icon name={icon} className="text-[20px] text-subtle" />
  </div>
);

interface LogEntryViewProps {
  user: UserProfile;
  logs: SleepLogEntry[];
  today: string;
  storage: StorageStatus;
  initialEntry: SleepLogEntry | null;
  onSave: (entry: SleepLogEntry) => void;
  onCancel: () => void;
  onNavigate: (tab: ActiveTab) => void;
  onToast: TriggerToast;
  /** One-tap habits from the Dashboard; they tick the evening habits of a new entry. */
  activities?: ActivityEntry[];
  /** Opens another entry (used when one already exists for the chosen date). */
  onOpenLog?: (entry: SleepLogEntry) => void;
}

export const LogEntryView: React.FC<LogEntryViewProps> = ({ user, logs, today, storage, initialEntry, onSave, onCancel, activities = [], onOpenLog }) => {
  const { lang, tzLabel } = useLocale();
  const t = TEXT[lang];
  const c = common[lang];
  const previous = logs[0];

  const [date, setDate] = useState(initialEntry?.date ?? today);
  const [latency, setLatency] = useState(initialEntry?.latencyMinutes ?? previous?.latencyMinutes ?? DEFAULT_LATENCY);
  const [bedtime, setBedtime] = useState(initialEntry?.bedtime ?? previous?.bedtime ?? '22:45');
  const [wakeTime, setWakeTime] = useState(initialEntry?.wakeTime ?? user.wakeTimeAnchor);
  const [freshness, setFreshness] = useState(initialEntry?.freshnessScore ?? 3);
  const [notes, setNotes] = useState(initialEntry?.subjectiveNotes ?? '');
  const [caffeineLimit, setCaffeineLimit] = useState(initialEntry?.hygieneFactors.caffeineLimit ?? true);
  const [screenOff, setScreenOff] = useState(initialEntry?.hygieneFactors.screenOffMinutes ?? 30);
  const [exercise, setExercise] = useState(initialEntry?.hygieneFactors.physicalActivity ?? false);
  const [room, setRoom] = useState(initialEntry?.hygieneFactors.coolDarkRoom ?? true);
  const [submitted, setSubmitted] = useState(false);
  const [customLatency, setCustomLatency] = useState(!LATENCY_CHIPS.includes(latency));
  // Habits the user ticked by hand are theirs; the rest follow the activity log for the chosen night.
  const touched = useRef(new Set<string>());
  const [auto, setAuto] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (initialEntry) return;
    const night = habitsForNight(activities, date, wakeTime, user.timezone);
    const next = new Set<string>();
    if (!touched.current.has('caffeine') && night.has('coffee')) {
      setCaffeineLimit(false);
      next.add('caffeine');
    }
    if (!touched.current.has('exercise') && night.has('exercise')) {
      setExercise(true);
      next.add('exercise');
    }
    if (!touched.current.has('room') && night.has('dark_room')) {
      setRoom(true);
      next.add('room');
    }
    setAuto(next);
  }, [activities, date, wakeTime, user.timezone, initialEntry]);

  const touch = (key: string, apply: (v: boolean) => void) => (v: boolean) => {
    touched.current.add(key);
    setAuto((prev) => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
    apply(v);
  };

  // Ask before leaving with unsaved input.
  const values = JSON.stringify([date, latency, bedtime, wakeTime, freshness, notes, caffeineLimit, screenOff, exercise, room]);
  const initialValues = useRef(values);
  // Ticks made from the activity log are not the user's input, so only count after they touch the form.
  const [edited, setEdited] = useState(false);
  const dirty = edited && values !== initialValues.current;
  const markEdited = (e: React.SyntheticEvent) => {
    const el = e.target as HTMLElement;
    if (e.type === 'change' || el.closest('[role="radio"],[aria-pressed]')) setEdited(true);
  };
  const leaveText = t.leave;
  useEffect(() => {
    setLeaveGuard(dirty ? () => leaveText : null);
  }, [dirty, leaveText]);
  useEffect(() => () => setLeaveGuard(null), []);
  // Room under the footer for the pinned Save bar on phones and tablets.
  useEffect(() => {
    document.documentElement.classList.add('lt-has-savebar');
    return () => document.documentElement.classList.remove('lt-has-savebar');
  }, []);

  const result = useMemo(() => evaluateSleepEntry(bedtime, wakeTime, latency), [bedtime, wakeTime, latency]);
  const sameTime = bedtime === wakeTime;
  const futureDate = date > today;
  const minDate = addDays(today, -365);
  const tooOld = !!date && date < minDate;
  const tooLong = !sameTime && result.totalMinutes > 16 * 60;
  const duplicate = hasEntryForDate(logs, date, initialEntry?.id);
  const existing = duplicate ? logs.find((l) => l.date === date && l.id !== initialEntry?.id) : undefined;
  const invalid = sameTime || futureDate || tooOld || tooLong || !date || !bedtime || !wakeTime;
  // A quick double click must not save the same night twice.
  const saving = useRef(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (invalid || saving.current) return;
    saving.current = true;
    setLeaveGuard(null);
    onSave(
      createEntry({
        id: initialEntry?.id,
        date,
        bedtime,
        wakeTime,
        latencyMinutes: latency,
        freshnessScore: freshness,
        hygieneFactors: { caffeineLimit, screenOffMinutes: screenOff, physicalActivity: exercise, coolDarkRoom: room },
        subjectiveNotes: notes.trim().slice(0, 2000) || undefined,
      })
    );
  };

  const target = user.targetSleepHours * 60;
  const ratio = target > 0 ? result.cleanSleepMinutes / target : 0;
  const pct = Math.round(ratio * 100);
  // Tip from the numbers above: how to land on whole cycles (at least 5, the 7½-hour night).
  const goalCycles = Math.max(5, Math.round(target / 90));
  const tip = result.isOptimal
    ? t.tipOptimal(Math.round(result.cycles))
    : t.tipBed(goalCycles, wakeTime, toClock(toMinutes(wakeTime) - goalCycles * 90 - latency));

  const checkbox = (idAttr: string, checked: boolean, onChange: (v: boolean) => void, label: string, hint: string, icon: string, fromLog = false) => (
    <label
      htmlFor={idAttr}
      className={`flex cursor-pointer items-start gap-3 p-4 rounded-2xl border transition-colors ${
        checked ? 'border-brand-2/40 bg-brand-2/5' : 'border-line bg-soft/40 hover:border-line-strong'
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
          checked ? 'bg-brand-2 text-white' : 'bg-card text-subtle border border-line'
        }`}
      >
        <Icon name={icon} className="text-[18px]" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="text-sm font-semibold text-ink block">{label}</span>
        <span id={`${idAttr}-hint`} className="text-xs text-muted block mt-0.5">
          {hint}
        </span>
        {fromLog && (
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-bio-2/15 px-2 py-0.5 text-[10px] font-semibold text-bio motion-safe:animate-pop">
            <Icon name="bolt" className="text-[12px]" />
            {t.fromActivity}
          </span>
        )}
      </span>
      <input
        id={idAttr}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 w-4 h-4 shrink-0 accent-[var(--lt-brand-2)]"
        aria-describedby={`${idAttr}-hint`}
      />
    </label>
  );

  return (
    <div className="flex flex-col w-full pb-32 lg:pb-16 motion-safe:animate-page">
      <PageHeader
        icon="edit_note"
        trail={['LelapTrack', t.trail]}
        status={<StorageChip status={storage} />}
        onBack={onCancel}
        backLabel={t.back}
      />
      <PageTitle
        art={<DoctorCartoon className="h-36 w-auto" />}
        kicker={initialEntry ? t.editKicker : t.newKicker}
        title={initialEntry ? t.editTitle : t.newTitle}
        description={t.description}
      />

      <section className="w-full pb-8">
        <form id="entry-form" onSubmit={handleSubmit} onChangeCapture={markEdited} onClickCapture={markEdited} noValidate className="max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6 lg:gap-8">
              <Card className="p-5 sm:p-6 motion-safe:animate-rise">
                <StepHeading n={1} icon="bedtime" stepLabel={t.step(1)}>
                  <h2 className="font-sans text-base font-bold text-ink">{t.sectionSleep}</h2>
                </StepHeading>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Field id="entry-bedtime" label={`${t.bedtime} (${tzLabel})`} hint={t.bedtimeHint} required>
                    <input
                      id="entry-bedtime"
                      type="time"
                      required
                      value={bedtime}
                      onChange={(e) => setBedtime(e.target.value)}
                      className={`${inputClass} font-semibold`}
                      aria-invalid={sameTime}
                      aria-describedby="entry-bedtime-hint"
                    />
                  </Field>
                  <div className="hidden md:block" aria-hidden="true"></div>
                  <fieldset className="md:col-span-2">
                    <legend className="text-xs uppercase font-semibold text-ink tracking-wider mb-2">
                      {t.latency} <span className="text-danger">*</span>
                    </legend>
                    <div className="flex flex-wrap items-center gap-2">
                      {LATENCY_CHIPS.map((m) => {
                        const on = !customLatency && latency === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            aria-pressed={on}
                            onClick={() => {
                              setCustomLatency(false);
                              setLatency(m);
                            }}
                            className={`rounded-full border px-4 py-2 text-sm font-semibold tabular-nums transition-[background-color,border-color,color,translate] duration-200 ${
                              on ? 'bg-brand-2 border-brand-2 text-white motion-safe:-translate-y-px' : 'bg-card border-line text-ink hover:bg-soft hover:border-line-strong'
                            }`}
                          >
                            {t.latencyChip(m)}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        aria-pressed={customLatency}
                        onClick={() => setCustomLatency(true)}
                        className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                          customLatency ? 'bg-brand-2 border-brand-2 text-white' : 'bg-card border-line text-ink hover:bg-soft hover:border-line-strong'
                        }`}
                      >
                        {t.latencyCustom}
                      </button>
                      {customLatency && (
                        <div className="w-28 motion-safe:animate-pop">
                        <input
                          id="entry-latency"
                          type="number"
                          min={0}
                          max={180}
                          value={latency}
                          onChange={(e) => setLatency(Math.max(0, Math.min(180, parseInt(e.target.value, 10) || 0)))}
                          className={inputClass}
                          aria-label={t.latency}
                          aria-describedby="entry-latency-hint"
                          autoFocus
                        />
                        </div>
                      )}
                    </div>
                    <p id="entry-latency-hint" className="mt-2 text-xs text-muted">
                      {t.latencyHint}
                    </p>
                  </fieldset>
                </div>
              </Card>

              <Card className="p-5 sm:p-6 motion-safe:animate-rise [animation-delay:70ms]">
                <StepHeading n={2} icon="wb_twilight" stepLabel={t.step(2)}>
                  <h2 className="font-sans text-base font-bold text-ink">{t.sectionWake}</h2>
                </StepHeading>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                  <Field id="entry-date" label={t.date} hint={t.dateHint} required>
                    <input
                      id="entry-date"
                      type="date"
                      required
                      max={today}
                      min={minDate}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className={inputClass}
                      aria-invalid={futureDate || tooOld}
                      aria-describedby="entry-date-hint"
                    />
                  </Field>
                  <Field id="entry-waketime" label={`${t.wake} (${tzLabel})`} hint={t.wakeHint} required>
                    <input
                      id="entry-waketime"
                      type="time"
                      required
                      value={wakeTime}
                      onChange={(e) => setWakeTime(e.target.value)}
                      className={`${inputClass} font-semibold`}
                      aria-invalid={sameTime}
                      aria-describedby="entry-waketime-hint"
                    />
                  </Field>
                </div>

                <div role="alert" className="space-y-2 mb-4">
                  {sameTime && <p className="text-xs font-semibold text-danger">{t.sameTime}</p>}
                  {futureDate && <p className="text-xs font-semibold text-danger">{t.futureDate}</p>}
                  {tooOld && <p className="text-xs font-semibold text-danger">{t.tooOld}</p>}
                  {tooLong && <p className="text-xs font-semibold text-danger">{t.tooLong}</p>}
                  {duplicate && !futureDate && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-warn/30 bg-warn/10 px-3 py-2.5">
                      <Icon name="warning" className="text-[18px] text-warn" />
                      <p className="flex-1 min-w-[12rem] text-xs font-semibold text-warn">{t.duplicate}</p>
                      {existing && onOpenLog && (
                        <button
                          type="button"
                          onClick={() => onOpenLog(existing)}
                          className="min-h-10 rounded-full bg-warn/15 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-warn hover:bg-warn/25"
                        >
                          {t.openExisting}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <fieldset className="pt-5 border-t border-line">
                  <legend className="text-xs uppercase font-semibold text-ink tracking-wider mb-3">{t.freshness}</legend>
                  <div className="grid grid-cols-5 gap-1.5 sm:gap-2" role="radiogroup" aria-label={t.freshness}>
                    {[1, 2, 3, 4, 5].map((score) => {
                      const selected = freshness === score;
                      return (
                        <button
                          key={score}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`${score} · ${c.freshness[score].title}`}
                          onClick={() => setFreshness(score)}
                          className={`py-2.5 sm:py-3 rounded-2xl text-center border flex flex-col items-center gap-0.5 transition-[background-color,border-color,color,translate,box-shadow] duration-200 ${
                            selected
                              ? 'bg-brand-2 border-brand-2 text-white shadow-[0_14px_28px_-16px_var(--lt-brand-2)] motion-safe:-translate-y-0.5'
                              : 'bg-card border-line text-ink hover:bg-soft hover:border-line-strong'
                          }`}
                        >
                          <Icon
                            name={FRESH_ICON[score]}
                            filled={selected}
                            className={`text-[26px] sm:text-[30px] transition-transform duration-300 ${selected ? 'text-white motion-safe:scale-110' : 'text-subtle'}`}
                          />
                          <span className="font-display text-sm font-bold leading-none">{score}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p key={freshness} className="mt-3 text-center text-sm motion-safe:animate-fade" aria-live="polite">
                    <span className="font-bold text-ink">{c.freshness[freshness].title}</span>
                    <span className="text-muted"> · {c.freshness[freshness].subtitle}</span>
                  </p>
                </fieldset>
              </Card>

              <Card className="p-5 sm:p-6 reveal">
                <StepHeading n={3} icon="nights_stay" stepLabel={t.step(3)}>
                  <h2 className="font-sans text-base font-bold text-ink">{t.sectionHygiene}</h2>
                </StepHeading>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {checkbox('caffeine-check', !caffeineLimit, touch('caffeine', (v) => setCaffeineLimit(!v)), t.caffeine, t.caffeineHint, 'coffee', auto.has('caffeine'))}
                  <div className="p-4 rounded-2xl border border-line bg-soft/40">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card text-subtle border border-line"
                      >
                        <Icon name="phonelink_off" className="text-[18px]" />
                      </span>
                      <label htmlFor="screen-range" className="flex-1 text-sm font-semibold text-ink flex flex-wrap justify-between gap-x-2">
                        <span>{t.screen}</span>
                        <span className="text-brand tabular-nums">{t.screenValue(screenOff)}</span>
                      </label>
                    </div>
                    <input
                      id="screen-range"
                      type="range"
                      min={0}
                      max={120}
                      step={5}
                      value={screenOff}
                      onChange={(e) => setScreenOff(parseInt(e.target.value, 10))}
                      className="w-full mt-4 accent-[var(--lt-brand-2)]"
                    />
                  </div>
                  {checkbox('activity-check', exercise, touch('exercise', setExercise), t.exercise, t.exerciseHint, 'fitness_center', auto.has('exercise'))}
                  {checkbox('room-check', room, touch('room', setRoom), t.room, t.roomHint, 'ac_unit', auto.has('room'))}
                </div>
              </Card>

              <Card className="p-5 sm:p-6 reveal">
                <StepHeading n={4} icon="edit_note" stepLabel={t.step(4)}>
                  <label htmlFor="entry-notes" className="font-sans text-base font-bold text-ink block">
                    {t.sectionNotes}
                  </label>
                </StepHeading>
                <textarea
                  id="entry-notes"
                  rows={4}
                  maxLength={2000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.notesPlaceholder}
                  className="w-full p-3 rounded-control bg-soft/70 border border-line text-sm text-ink focus:outline-none focus:border-brand-2 focus:bg-card"
                />
                <p className="mt-1.5 text-right text-[11px] text-subtle tabular-nums" aria-hidden="true">
                  {t.notesCount(notes.length)}
                </p>
              </Card>
            </div>

            <aside className="lg:col-span-4 lg:sticky lg:top-28">
              <Card className="relative overflow-hidden p-5 sm:p-6 space-y-5 motion-safe:animate-rise [animation-delay:90ms]">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-circadian/15 blur-3xl"></div>
                <div className="relative flex items-center justify-between gap-3 border-b border-line pb-3">
                  <h2 className="text-xs uppercase tracking-wider font-bold text-subtle">{t.summary}</h2>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-bio" aria-hidden="true">
                    <span className="h-1.5 w-1.5 rounded-full bg-bio-2 motion-safe:animate-pulse-soft"></span>
                    {t.live}
                  </span>
                </div>
                <div className="relative flex justify-center">
                  <BiometricRing value={ratio} label={t.ringLabel(pct, formatDuration(result.cleanSleepMinutes, lang))} size={176}>
                    <span className="font-display text-3xl font-extrabold text-ink tabular-nums leading-none">
                      {formatDuration(result.cleanSleepMinutes, lang)}
                    </span>
                    <span className="mt-1.5 text-[11px] uppercase tracking-wider font-semibold text-muted tabular-nums">
                      {pct}% {t.ofTarget}
                    </span>
                  </BiometricRing>
                </div>
                <dl className="relative space-y-3 text-sm" aria-live="polite">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">{t.totalInBed}</dt>
                    <dd className="font-bold text-ink tabular-nums">{formatDuration(result.totalMinutes, lang)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">{t.cleanSleep}</dt>
                    <dd className="font-bold text-ink tabular-nums">{formatDuration(result.cleanSleepMinutes, lang)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">{t.cycles}</dt>
                    <dd className="font-bold text-ink text-right">{cycleLabel(result.cycles, result.cleanSleepMinutes, lang)}</dd>
                  </div>
                  <div className="flex justify-between items-center gap-3">
                    <dt className="text-muted">{t.status}</dt>
                    <dd>
                      <Badge tone={result.isOptimal ? 'ok' : 'warn'}>{result.isOptimal ? c.optimal : c.partial}</Badge>
                    </dd>
                  </div>
                </dl>
                <div className="relative flex gap-1.5 h-2.5" aria-hidden="true">
                  {Array.from({ length: Math.max(5, Math.ceil(result.cycles)) }, (_, i) => (
                    <div key={i} className="flex-1 rounded-full bg-soft-2 relative overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-linear-to-r from-bio-2 to-circadian transition-[width] duration-500"
                        style={{ width: `${Math.max(0, Math.min(1, result.cycles - i)) * 100}%` }}
                      ></div>
                    </div>
                  ))}
                </div>
                <div key={tip} className="relative flex gap-2.5 rounded-xl border border-bio-2/25 bg-bio-2/10 p-3 motion-safe:animate-fade" aria-live="polite">
                  <Icon name={result.isOptimal ? 'verified' : 'tips_and_updates'} filled className="text-[18px] text-bio shrink-0" />
                  <p className="text-xs leading-relaxed text-ink">
                    <span className="font-bold">{t.tipTitle}: </span>
                    {tip}
                  </p>
                </div>
                <p className="relative text-[11px] text-muted leading-relaxed">{t.optimalExplain}</p>
                <p className="relative text-[11px] text-muted">{formatDate(date, lang, 'long')}</p>
                <div className="relative hidden lg:flex flex-col gap-2 pt-1">
                  <Button type="submit" variant="primary" icon="save" disabled={submitted && invalid}>
                    {initialEntry ? t.update : t.save}
                  </Button>
                  <Button onClick={onCancel}>{c.cancel}</Button>
                </div>
              </Card>
            </aside>
          </div>

        </form>
      </section>
      {typeof document !== 'undefined' &&
        createPortal(
          <>
          {/* Phones and tablets: the result and Save always within reach, above the tab bar. Rendered
          into <body> so the footer never covers it at the end of the page. */}
          <div className="no-print lg:hidden fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-0 z-30 px-3 pb-2 pt-1 motion-safe:animate-rise">
            <div className="mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-line bg-card/95 p-2.5 pl-4 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.75)] backdrop-blur-md">
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-extrabold leading-none text-ink tabular-nums">{formatDuration(result.cleanSleepMinutes, lang)}</p>
                <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
                  <Badge tone={result.isOptimal ? 'ok' : 'warn'}>{result.isOptimal ? c.optimal : c.partial}</Badge>
                  <span className="truncate">{cycleLabel(result.cycles, result.cleanSleepMinutes, lang)}</span>
                </p>
              </div>
              <Button type="submit" form="entry-form" variant="primary" icon="save" disabled={submitted && invalid}>
                {initialEntry ? t.update : t.save}
              </Button>
            </div>
          </div>
          </>,
          document.body
        )}
    </div>
  );
};

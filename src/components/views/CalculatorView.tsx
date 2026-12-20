import React, { useMemo, useRef, useState } from 'react';
import { ActiveTab, SleepLogEntry, TriggerToast, UserProfile } from '../../types/index.ts';
import { Dict, formatDuration, formatNumber, useLocale } from '../../i18n/context.tsx';
import { common } from '../../i18n/common.ts';
import { calculateBedtimesForWakeTime, calculateWakeTimesForBedtime, parseTimeToMinutes } from '../../utils/circadian.ts';
import { DEFAULT_LATENCY, cyclesForTarget } from '../../lib/insights.ts';
import { clockInTimezone } from '../../lib/timezone.ts';
import { requestNotificationPermission, scheduleReminder } from '../../lib/reminders.ts';
import { buildIcsEvent } from '../../lib/ics.ts';
import { downloadFile } from '../../lib/backup.ts';
import { StorageChip, type StorageStatus } from '../StorageChip.tsx';
import { Badge, Button, Card, Icon, PageHeader, PageTitle, inputClass } from '../ui.tsx';
import { SleepingChildScene } from '../illustrations/Characters.tsx';

const id = {
  trail: 'Kalkulator Siklus',
  kicker: 'Siklus 90 menit',
  title: 'Kalkulator siklus tidur',
  description:
    'Tidur berlangsung dalam siklus sekitar 90 menit. Bangun di akhir siklus biasanya terasa lebih segar daripada bangun di tengah tidur nyenyak.',
  modeWake: 'Saya ingin bangun pukul…',
  modeSleep: 'Saya akan tidur pukul…',
  wakeLabel: 'Jam bangun',
  sleepLabel: 'Jam tidur',
  latency: 'Waktu untuk terlelap (menit)',
  latencyHint: 'Rata-rata orang dewasa butuh 10–20 menit.',
  useNow: 'Tidur sekarang',
  useAnchor: 'Pakai jam bangun profil',
  resultsWake: (time: string, tz: string) => `Jam tidur untuk bangun pukul ${time} ${tz}`,
  resultsSleep: (time: string, tz: string) => `Jam bangun jika tidur pukul ${time} ${tz}`,
  goToBed: 'Masuk tempat tidur',
  wakeUp: 'Bangun',
  sleepFor: (d: string) => `Tidur ${d}`,
  recommended: 'Sesuai target Anda',
  levels: {
    3: { tag: 'Darurat', body: 'Hanya bila waktu sangat terbatas. Cukup untuk bertahan, tetapi kurang untuk pemulihan penuh.' },
    4: { tag: 'Minimum', body: 'Batas bawah yang wajar untuk aktivitas sehari-hari.' },
    5: { tag: 'Ideal dewasa', body: 'Sekitar 7,5 jam tidur — cocok untuk sebagian besar orang dewasa.' },
    6: { tag: 'Pemulihan ekstra', body: 'Sekitar 9 jam — berguna setelah aktivitas fisik berat, sakit, atau kurang tidur.' },
  } as Record<number, { tag: string; body: string }>,
  remind: 'Ingatkan saya',
  calendar: 'Kalender',
  reminderSetTitle: 'Pengingat dipasang',
  reminderSetBody: (time: string, tz: string) => `Notifikasi muncul pukul ${time} ${tz} selama LelapTrack terbuka.`,
  reminderBlockedTitle: 'Notifikasi tidak tersedia',
  reminderBlockedBody: 'Izinkan notifikasi di browser, atau gunakan tombol Kalender.',
  calendarBedTitle: 'Waktunya tidur (LelapTrack)',
  calendarWakeTitle: 'Waktunya bangun (LelapTrack)',
  howTitle: 'Cara menghitung',
  howWake: 'Jam tidur = jam bangun − (siklus × 90 menit) − waktu terlelap',
  howSleep: 'Jam bangun = jam tidur + waktu terlelap + (siklus × 90 menit)',
  howNote:
    'Panjang siklus tiap orang bervariasi (sekitar 80–110 menit), jadi anggap hasil ini sebagai titik awal dan sesuaikan dengan jurnal Anda.',
  howToggle: 'Bagaimana cara menghitungnya?',
  latencyCustom: 'Lainnya',
  latencyChip: (m: number) => (m >= 45 ? `${m}+ mnt` : `${m} mnt`),
  earlier: 'Mundurkan 15 menit',
  later: 'Majukan 15 menit',
  dialHint: 'Geser titik di lingkaran, atau tekan − / +',
  suggestedBed: 'Jam tidur yang disarankan',
  suggestedWake: 'Jam bangun yang disarankan',
  otherOptions: 'Pilihan lain',
  pickHint: 'Pilih salah satu untuk melihat malamnya dan memasang pengingat.',
  night: 'Malam Anda',
  fallAsleep: 'Terlelap',
  cycleN: (n: number) => `Siklus ${n}`,
  bedAt: 'Tidur',
  wakeAt: 'Bangun',
  rem: 'REM',
  light: 'Tidur ringan',
  deep: 'Tidur dalam',
  phaseModel: 'Pola fase adalah perkiraan model umum, bukan hasil pengukuran.',
};

const TEXT: Dict<typeof id> = {
  id,
  en: {
    trail: 'Cycle Calculator',
    kicker: '90-minute cycles',
    title: 'Sleep cycle calculator',
    description:
      'Sleep runs in cycles of roughly 90 minutes. Waking at the end of a cycle usually feels better than waking in the middle of deep sleep.',
    modeWake: 'I want to wake up at…',
    modeSleep: 'I am going to bed at…',
    wakeLabel: 'Wake time',
    sleepLabel: 'Bedtime',
    latency: 'Time to fall asleep (minutes)',
    latencyHint: 'Most adults need 10–20 minutes.',
    useNow: 'Sleep now',
    useAnchor: 'Use profile wake time',
    resultsWake: (time, tz) => `Bedtimes for waking at ${time} ${tz}`,
    resultsSleep: (time, tz) => `Wake times if you go to bed at ${time} ${tz}`,
    goToBed: 'Go to bed',
    wakeUp: 'Wake up',
    sleepFor: (d) => `Sleep ${d}`,
    recommended: 'Matches your target',
    levels: {
      3: { tag: 'Emergency', body: 'Only when time is very short. Enough to get by, not for full recovery.' },
      4: { tag: 'Minimum', body: 'A reasonable lower limit for everyday activities.' },
      5: { tag: 'Adult ideal', body: 'About 7.5 hours of sleep — right for most adults.' },
      6: { tag: 'Extra recovery', body: 'About 9 hours — useful after hard exercise, illness or a short week.' },
    },
    remind: 'Remind me',
    calendar: 'Calendar',
    reminderSetTitle: 'Reminder set',
    reminderSetBody: (time, tz) => `You will get a notification at ${time} ${tz} while LelapTrack is open.`,
    reminderBlockedTitle: 'Notifications unavailable',
    reminderBlockedBody: 'Allow notifications in your browser, or use the Calendar button.',
    calendarBedTitle: 'Bedtime (LelapTrack)',
    calendarWakeTitle: 'Wake up (LelapTrack)',
    howTitle: 'How it is calculated',
    howWake: 'Bedtime = wake time − (cycles × 90 min) − time to fall asleep',
    howSleep: 'Wake time = bedtime + time to fall asleep + (cycles × 90 min)',
    howNote:
      'Cycle length varies from person to person (about 80–110 minutes), so treat these as a starting point and adjust using your journal.',
    howToggle: 'How is this calculated?',
    latencyCustom: 'Other',
    latencyChip: (m) => (m >= 45 ? `${m}+ min` : `${m} min`),
    earlier: '15 minutes earlier',
    later: '15 minutes later',
    dialHint: 'Drag the dot around the ring, or press − / +',
    suggestedBed: 'Suggested bedtime',
    suggestedWake: 'Suggested wake time',
    otherOptions: 'Other options',
    pickHint: 'Pick one to see the night and set a reminder.',
    night: 'Your night',
    fallAsleep: 'Falling asleep',
    cycleN: (n) => `Cycle ${n}`,
    bedAt: 'Bed',
    wakeAt: 'Wake',
    rem: 'REM',
    light: 'Light sleep',
    deep: 'Deep sleep',
    phaseModel: 'Phase pattern is a general model estimate, not a measurement.',
  },
};

interface CalculatorViewProps {
  user: UserProfile;
  logs: SleepLogEntry[];
  today: string;
  storage: StorageStatus;
  onNavigate: (tab: ActiveTab) => void;
  onToast: TriggerToast;
}

const LATENCY_CHIPS = [5, 15, 30, 45];
/**
 * Illustrative stage mix of one 90-minute cycle: deep sleep dominates early cycles,
 * REM grows towards morning. A general model, labelled as such in the UI.
 */
const cycleMix = (index: number) => {
  const deep = Math.max(0.06, 0.38 - index * 0.08);
  const rem = Math.min(0.42, 0.12 + index * 0.07);
  return { light: 1 - deep - rem, deep, rem };
};
const PHASE_SWATCH = { rem: 'bg-bio-2/85', light: 'bg-brand-3/50', deep: 'bg-circadian' };
const DAY = 24 * 60;
const pad = (n: number) => String(n).padStart(2, '0');
const toClock = (m: number) => {
  const v = ((Math.round(m) % DAY) + DAY) % DAY;
  return `${pad(Math.floor(v / 60))}:${pad(v % 60)}`;
};

/** A 24-hour ring like the one on the landing page: the dot marks the time and can be dragged. */
const TimeDial: React.FC<{ minutes: number; label: string; hint: string; onChange: (m: number) => void }> = ({
  minutes,
  label,
  hint,
  onChange,
}) => {
  const ref = useRef<SVGSVGElement>(null);
  const angle = (minutes / DAY) * Math.PI * 2;
  const fromPointer = (e: React.PointerEvent) => {
    const box = ref.current!.getBoundingClientRect();
    const x = e.clientX - (box.left + box.width / 2);
    const y = e.clientY - (box.top + box.height / 2);
    let a = Math.atan2(x, -y);
    if (a < 0) a += Math.PI * 2;
    onChange(Math.round(((a / (Math.PI * 2)) * DAY) / 5) * 5 % DAY);
  };
  return (
    <div className="relative mx-auto w-full max-w-[240px] aspect-square select-none">
      <svg
        ref={ref}
        viewBox="0 0 200 200"
        className="w-full h-full overflow-visible touch-none cursor-pointer"
        aria-hidden="true"
        onPointerDown={(e) => {
          (e.currentTarget as Element).setPointerCapture(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => e.buttons === 1 && fromPointer(e)}
      >
        <circle cx="100" cy="100" r="88" className="fill-soft stroke-line" strokeWidth="2" />
        <circle
          cx="100"
          cy="100"
          r="88"
          fill="none"
          className="stroke-circadian transition-[stroke-dasharray] duration-300"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(minutes / DAY) * 2 * Math.PI * 88} 999`}
          transform="rotate(-90 100 100)"
          opacity="0.55"
        />
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          const major = i % 6 === 0;
          const r1 = major ? 72 : 79;
          return (
            <line
              key={i}
              x1={100 + Math.sin(a) * r1}
              y1={100 - Math.cos(a) * r1}
              x2={100 + Math.sin(a) * 84}
              y2={100 - Math.cos(a) * 84}
              className={major ? 'stroke-muted' : 'stroke-line-strong'}
              strokeWidth={major ? 2.5 : 1.5}
              strokeLinecap="round"
            />
          );
        })}
        {[0, 12].map((h) => {
          const a = (h / 24) * Math.PI * 2;
          return (
            <text key={h} x={100 + Math.sin(a) * 60} y={104 - Math.cos(a) * 60} textAnchor="middle" className="fill-subtle" fontSize="9" fontWeight="700">
              {pad(h)}
            </text>
          );
        })}
        <circle cx={100 + Math.sin(angle) * 88} cy={100 - Math.cos(angle) * 88} r="12" fill="#FDBA74" opacity="0.25" />
        <circle cx={100 + Math.sin(angle) * 88} cy={100 - Math.cos(angle) * 88} r="7.5" fill="#FDBA74" stroke="#fff" strokeWidth="2" />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-subtle">{label}</span>
        <output className="font-display text-5xl font-extrabold tabular-nums text-ink" aria-live="polite">
          {toClock(minutes)}
        </output>
        <span className="sr-only">{hint}</span>
      </div>
    </div>
  );
};

export const CalculatorView: React.FC<CalculatorViewProps> = ({ user, today, storage, onNavigate, onToast }) => {
  const { lang, tzLabel, timezone } = useLocale();
  const t = TEXT[lang];
  const c = common[lang];
  const [mode, setMode] = useState<'wake' | 'sleep'>('wake');
  const [time, setTime] = useState(user.wakeTimeAnchor);
  const [latency, setLatency] = useState(DEFAULT_LATENCY);
  const [customLatency, setCustomLatency] = useState(false);
  const targetCycles = cyclesForTarget(user.targetSleepHours);
  const [picked, setPicked] = useState(targetCycles >= 3 && targetCycles <= 6 ? targetCycles : 5);
  const minutes = parseTimeToMinutes(time);

  const results = useMemo(() => {
    const h = Math.floor(minutes / 60);
    const min = minutes % 60;
    const list = mode === 'wake' ? calculateBedtimesForWakeTime(h, min, latency) : calculateWakeTimesForBedtime(h, min, latency);
    // In time order: for a wake time the earliest bedtime (most cycles) first.
    return mode === 'wake' ? [...list].reverse() : list;
  }, [mode, minutes, latency]);
  const chosen = results.find((r) => r.cycles === picked) ?? results[0];
  const bedtime = mode === 'wake' ? chosen.timeString : time;
  const waketime = mode === 'wake' ? time : chosen.timeString;

  const switchMode = (next: 'wake' | 'sleep') => {
    setMode(next);
    setTime(next === 'wake' ? user.wakeTimeAnchor : clockInTimezone(timezone));
  };
  const remind = async (at: string) => {
    const permission = await requestNotificationPermission();
    if (permission !== 'granted') {
      onToast(t.reminderBlockedTitle, t.reminderBlockedBody, 'warning');
      return;
    }
    scheduleReminder({
      id: `calc-${at}`,
      time: at,
      timezone,
      repeat: 'once',
      title: mode === 'wake' ? t.calendarBedTitle : t.calendarWakeTitle,
      body: mode === 'wake' ? t.resultsWake(time, tzLabel) : t.resultsSleep(time, tzLabel),
    });
    onToast(t.reminderSetTitle, t.reminderSetBody(at, tzLabel), 'success');
  };

  const calendar = (at: string, cycles: number) => {
    const ics = buildIcsEvent({
      uid: `lelaptrack-calc-${at.replace(':', '')}-${Date.now()}@lelaptrack`,
      title: mode === 'wake' ? t.calendarBedTitle : t.calendarWakeTitle,
      description: `${c.cycles(String(cycles))} · ${mode === 'wake' ? t.resultsWake(time, tzLabel) : t.resultsSleep(time, tzLabel)}`,
      date: today,
      time: at,
      timezone,
      alarmMinutesBefore: 0,
    });
    downloadFile(`lelaptrack-${at.replace(':', '')}.ics`, ics, 'text/calendar;charset=utf-8');
  };

  const levelTone = (n: number): 'danger' | 'warn' | 'brand' => (n === 3 ? 'danger' : n === 4 ? 'warn' : 'brand');

  return (
    <div className="flex flex-col w-full pb-16 motion-safe:animate-page">
      <PageHeader
        icon="calculate"
        trail={['LelapTrack', t.trail]}
        status={<StorageChip status={storage} />}
        onBack={() => onNavigate('dashboard')}
        backLabel={c.back}
      />
      <PageTitle
        kicker={t.kicker}
        title={t.title}
        description={t.description}
        art={<SleepingChildScene className="h-36 w-auto" />}
      />

      <div className="max-w-[1440px] mx-auto w-full px-4 md:px-8 lg:px-12 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <Card className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-28 p-5 sm:p-6 space-y-6 motion-safe:animate-rise">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-soft border border-line" role="tablist">
            {(['wake', 'sleep'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={`p-3 rounded-xl text-xs leading-tight font-bold uppercase tracking-wider transition-[background-color,color,box-shadow] duration-200 flex flex-col items-center gap-1.5 ${
                  mode === m ? 'bg-brand-2 text-white shadow-[0_10px_22px_-14px_var(--lt-brand-2)]' : 'text-muted hover:text-ink hover:bg-soft-2'
                }`}
              >
                <Icon name={m === 'wake' ? 'alarm' : 'bedtime'} filled={mode === m} className="text-[20px]" />
                {m === 'wake' ? t.modeWake : t.modeSleep}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <TimeDial
              minutes={minutes}
              label={mode === 'wake' ? t.wakeLabel : t.sleepLabel}
              hint={t.dialHint}
              onChange={(m) => setTime(toClock(m))}
            />
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                aria-label={t.earlier}
                onClick={() => setTime(toClock(minutes - 15))}
                className="grid h-12 w-12 place-items-center rounded-full border border-line bg-card text-ink hover:bg-soft active:scale-95 transition"
              >
                <Icon name="remove" className="text-[22px]" />
              </button>
              <div>
                <label htmlFor="calc-time" className="sr-only">{`${mode === 'wake' ? t.wakeLabel : t.sleepLabel} (${tzLabel})`}</label>
                <input
                  id="calc-time"
                  type="time"
                  value={time}
                  onChange={(e) => e.target.value && setTime(e.target.value)}
                  className={`${inputClass} w-32 text-center font-bold tabular-nums`}
                />
              </div>
              <button
                type="button"
                aria-label={t.later}
                onClick={() => setTime(toClock(minutes + 15))}
                className="grid h-12 w-12 place-items-center rounded-full border border-line bg-card text-ink hover:bg-soft active:scale-95 transition"
              >
                <Icon name="add" className="text-[22px]" />
              </button>
            </div>
            <div className="flex justify-center">
              {mode === 'sleep' ? (
                <Button size="sm" icon="schedule" onClick={() => setTime(clockInTimezone(timezone))}>
                  {t.useNow}
                </Button>
              ) : (
                <Button size="sm" icon="alarm" onClick={() => setTime(user.wakeTimeAnchor)}>
                  {t.useAnchor}
                </Button>
              )}
            </div>
          </div>

          <fieldset>
            <legend className="text-xs uppercase font-semibold text-ink tracking-wider mb-2">{t.latency}</legend>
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
                    className={`rounded-full border px-3.5 py-2 text-sm font-semibold tabular-nums transition-[background-color,border-color,color,translate] duration-200 ${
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
                className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${
                  customLatency ? 'bg-brand-2 border-brand-2 text-white' : 'bg-card border-line text-ink hover:bg-soft hover:border-line-strong'
                }`}
              >
                {t.latencyCustom}
              </button>
              {customLatency && (
                <div className="w-24 motion-safe:animate-pop">
                  <input
                    id="calc-latency"
                    type="number"
                    min={0}
                    max={90}
                    value={latency}
                    onChange={(e) => setLatency(Math.max(0, Math.min(90, parseInt(e.target.value, 10) || 0)))}
                    className={inputClass}
                    aria-label={t.latency}
                    aria-describedby="calc-latency-hint"
                    autoFocus
                  />
                </div>
              )}
            </div>
            <p id="calc-latency-hint" className="mt-2 text-xs text-muted">
              {t.latencyHint}
            </p>
          </fieldset>

          <details className="group rounded-2xl bg-soft border border-line text-xs text-muted">
            <summary className="flex cursor-pointer list-none items-center gap-2 p-4 font-bold text-ink uppercase tracking-wider [&::-webkit-details-marker]:hidden">
              <Icon name="function" className="text-[16px] text-brand" />
              <span className="flex-1">{t.howToggle}</span>
              <Icon name="expand_more" className="text-[18px] transition-transform duration-300 group-open:rotate-180" />
            </summary>
            <div className="px-4 pb-4 space-y-2 motion-safe:animate-rise">
              <p className="font-mono text-[11px] text-ink">{mode === 'wake' ? t.howWake : t.howSleep}</p>
              <p className="leading-relaxed">{t.howNote}</p>
            </div>
          </details>
        </Card>

        <section className="lg:col-span-7 xl:col-span-8 space-y-5" aria-live="polite">
          <h2 className="font-display text-lg sm:text-xl font-bold text-ink flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-soft border border-line text-brand" aria-hidden="true">
              <Icon name={mode === 'wake' ? 'bedtime' : 'wb_twilight'} className="text-[18px]" />
            </span>
            {mode === 'wake' ? t.resultsWake(time, tzLabel) : t.resultsSleep(time, tzLabel)}
          </h2>

          {/* The answer first: one big card for the chosen option, with its night drawn out. */}
          <Card className={`relative overflow-hidden p-5 sm:p-7 motion-safe:animate-rise ${chosen.cycles === targetCycles ? 'beam border-brand-2/40' : ''}`}>
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-circadian/15 blur-3xl"></div>
            <div className="relative flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-wider text-subtle font-semibold mr-auto">
                {mode === 'wake' ? t.suggestedBed : t.suggestedWake}
              </span>
              <Badge tone={levelTone(chosen.cycles)}>{t.levels[chosen.cycles].tag}</Badge>
              {chosen.cycles === targetCycles && (
                <Badge tone="ok">
                  <Icon name="star" filled className="text-[14px]" />
                  {t.recommended}
                </Badge>
              )}
            </div>
            <div key={`${chosen.timeString}-${chosen.cycles}`} className="relative mt-2 motion-safe:animate-pop">
              <div className="font-display text-6xl sm:text-7xl font-extrabold text-ink tabular-nums leading-none">
                {chosen.timeString} <span className="text-base font-medium text-muted">{tzLabel}</span>
              </div>
              <p className="mt-3 text-sm font-semibold text-brand">
                {c.cycles(String(chosen.cycles))} · {t.sleepFor(formatDuration(chosen.totalDurationMinutes, lang))} (
                {formatNumber(chosen.durationHours, lang)} {c.hoursShort})
              </p>
              <p className="mt-1 text-sm text-muted leading-relaxed">{t.levels[chosen.cycles].body}</p>
            </div>

            {/* the night: falling asleep, then each 90-minute cycle, from bedtime to waking */}
            <div className="relative mt-6">
              <p className="text-[11px] uppercase tracking-wider text-subtle font-semibold mb-2">{t.night}</p>
              <div key={`${chosen.cycles}-${latency}`} className="flex items-stretch gap-1 h-12" role="img"
                aria-label={`${t.bedAt} ${bedtime}, ${t.fallAsleep} ${latency} min, ${c.cycles(String(chosen.cycles))}, ${t.wakeAt} ${waketime}`}>
                {latency > 0 && (
                  <span className="lt-seg rounded-lg bg-line-strong/70 grid place-items-center overflow-hidden" style={{ flex: `${latency} 0 0` }}>
                    <Icon name="hourglass_top" className="text-[14px] text-muted" />
                  </span>
                )}
                {Array.from({ length: chosen.cycles }, (_, i) => {
                  const mix = cycleMix(i);
                  return (
                    <span
                      key={i}
                      className="lt-seg relative flex flex-col overflow-hidden rounded-lg"
                      style={{ flex: '90 0 0', animationDelay: `${0.06 * (i + 1)}s` }}
                      title={t.cycleN(i + 1)}
                    >
                      <span className={PHASE_SWATCH.rem} style={{ height: `${mix.rem * 100}%` }}></span>
                      <span className={PHASE_SWATCH.light} style={{ height: `${mix.light * 100}%` }}></span>
                      <span className={PHASE_SWATCH.deep} style={{ height: `${mix.deep * 100}%` }}></span>
                      <span className="absolute inset-0 grid place-items-center text-[11px] font-bold text-white [text-shadow:0_1px_2px_rgb(0_0_0/.45)]">
                        {i + 1}
                      </span>
                    </span>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs font-semibold text-muted tabular-nums">
                <span className="flex items-center gap-1.5">
                  <Icon name="bedtime" className="text-[16px] text-brand" />
                  {t.bedAt} {bedtime}
                </span>
                <span className="hidden sm:inline text-subtle">{latency > 0 ? `${t.fallAsleep} ${latency}′ · ` : ''}{c.cycles(String(chosen.cycles))} × 90′</span>
                <span className="flex items-center gap-1.5">
                  {t.wakeAt} {waketime}
                  <Icon name="wb_sunny" className="text-[16px] text-amber-400" />
                </span>
              </div>
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                {(['rem', 'light', 'deep'] as const).map((k) => (
                  <span key={k} className="inline-flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-sm ${PHASE_SWATCH[k]}`} aria-hidden="true"></span>
                    {t[k]}
                  </span>
                ))}
                <span className="basis-full text-subtle">{t.phaseModel}</span>
              </p>
            </div>

            <div className="relative mt-6 flex flex-wrap gap-2 pt-4 border-t border-line">
              <Button size="sm" variant="primary" icon="notifications" onClick={() => remind(chosen.timeString)}>
                {t.remind}
              </Button>
              <Button size="sm" icon="event" onClick={() => calendar(chosen.timeString, chosen.cycles)}>
                {t.calendar}
              </Button>
            </div>
          </Card>

          <div>
            <h3 className="text-xs uppercase tracking-wider font-semibold text-ink">{t.otherOptions}</h3>
            <p className="mt-1 mb-3 text-xs text-muted">{t.pickHint}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" role="radiogroup" aria-label={t.otherOptions}>
              {results.map((rec) => {
                const on = rec.cycles === chosen.cycles;
                return (
                  <button
                    key={rec.cycles}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPicked(rec.cycles)}
                    className={`relative rounded-2xl border p-3.5 text-left transition-[background-color,border-color,box-shadow,translate] duration-200 ${
                      on
                        ? 'border-brand-2 bg-brand-2/15 shadow-[0_12px_26px_-18px_var(--lt-brand-2)] motion-safe:-translate-y-0.5'
                        : 'border-line bg-card hover:border-line-strong hover:bg-soft'
                    }`}
                  >
                    {rec.cycles === targetCycles && (
                      <Icon name="star" filled className="absolute right-3 top-3 text-[15px] text-ok" />
                    )}
                    <span className="block font-display text-2xl font-extrabold tabular-nums text-ink">{rec.timeString}</span>
                    <span className="block text-xs font-semibold text-brand">{c.cycles(String(rec.cycles))}</span>
                    <span className="mt-1 block text-[11px] text-muted">{t.levels[rec.cycles].tag}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Dict, formatDuration, formatNumber, useLocale, useText } from '../../i18n/context.tsx';
import { DEFAULT_LATENCY } from '../../lib/insights.ts';
import { calculateWakeTimesForBedtime, formatMinutesTo24H, parseTimeToMinutes } from '../../utils/circadian.ts';
import { Button, Card, Icon } from '../ui.tsx';

const TEXT: Dict<{
  kicker: string;
  title: string;
  body: string;
  bed: string;
  wake: string;
  sleep: string;
  inBed: string;
  cycles: string;
  alignment: string;
  aligned: string;
  midCycle: (m: number) => string;
  tooShort: string;
  suggestions: string;
  suggestionAria: (time: string, cycles: number) => string;
  cyclesShort: (n: number) => string;
  use: (time: string) => string;
  inUse: string;
  reset: string;
  timelineLabel: (bed: string, wake: string, cycles: string) => string;
  latency: string;
  light: string;
  deep: string;
  rem: string;
  partial: string;
  model: string;
}> = {
  id: {
    kicker: 'Simulator',
    title: 'Sleep Window Simulator',
    body: 'Geser jam tidur dan bangun untuk melihat durasi, siklus 90 menit, dan jam bangun terbaik secara langsung.',
    bed: 'Jam tidur',
    wake: 'Jam bangun',
    sleep: 'Durasi tidur',
    inBed: 'Di kasur',
    cycles: 'Siklus',
    alignment: 'Akhir siklus',
    aligned: 'Bangun di akhir siklus',
    midCycle: (m) => `Terpotong ${m} mnt ke siklus baru`,
    tooShort: 'Terlalu singkat',
    suggestions: 'Jam bangun yang disarankan',
    suggestionAria: (time, n) => `Bangun ${time}, ${n} siklus`,
    cyclesShort: (n) => `${n} siklus`,
    use: (time) => `Jadikan jam bangun biasa (${time})`,
    inUse: 'Sudah jadi jam bangun biasa',
    reset: 'Kembali ke jadwal saran',
    timelineLabel: (bed, wake, cycles) => `Linimasa tidur ${bed} sampai ${wake}: ${cycles} siklus.`,
    latency: 'Latensi',
    light: 'Tidur ringan',
    deep: 'Tidur dalam',
    rem: 'REM',
    partial: 'Siklus terpotong',
    model: 'Pola fase adalah perkiraan model umum, bukan hasil pengukuran.',
  },
  en: {
    kicker: 'Simulator',
    title: 'Sleep Window Simulator',
    body: 'Slide your bedtime and wake time to see duration, 90-minute cycles and the best wake times in real time.',
    bed: 'Bedtime',
    wake: 'Wake time',
    sleep: 'Sleep',
    inBed: 'In bed',
    cycles: 'Cycles',
    alignment: 'Cycle end',
    aligned: 'Wakes at a cycle end',
    midCycle: (m) => `Cuts ${m} min into a new cycle`,
    tooShort: 'Too short',
    suggestions: 'Suggested wake times',
    suggestionAria: (time, n) => `Wake ${time}, ${n} cycles`,
    cyclesShort: (n) => `${n} cycles`,
    use: (time) => `Use as usual wake time (${time})`,
    inUse: 'Already your usual wake time',
    reset: 'Back to suggested schedule',
    timelineLabel: (bed, wake, cycles) => `Sleep timeline ${bed} to ${wake}: ${cycles} cycles.`,
    latency: 'Latency',
    light: 'Light sleep',
    deep: 'Deep sleep',
    rem: 'REM',
    partial: 'Cut-off cycle',
    model: 'Phase pattern is a general model estimate, not a measurement.',
  },
};

const DAY = 24 * 60;
const BED_MIN = 18 * 60; // 18:00
const BED_MAX = 28 * 60; // 04:00 next day
const WAKE_MIN = 3 * 60;
const WAKE_MAX = 12 * 60;
const STEP = 15;
/** Minutes past a cycle end that still count as waking "at the end" of it. */
const ALIGN_TOLERANCE = 15;

const snap = (m: number) => Math.round(m / STEP) * STEP;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const toBedAxis = (hhmm: string) => {
  const m = parseTimeToMinutes(hhmm);
  return clamp(snap(m < 12 * 60 ? m + DAY : m), BED_MIN, BED_MAX);
};
const toWakeAxis = (hhmm: string) => clamp(snap(parseTimeToMinutes(hhmm)), WAKE_MIN, WAKE_MAX);
const fill = (v: number, lo: number, hi: number) => `${((v - lo) / (hi - lo)) * 100}%`;

/**
 * Illustrative stage mix of one 90-minute cycle: deep sleep dominates early cycles,
 * REM grows towards morning. A general model, labelled as such in the UI.
 */
const cycleMix = (index: number) => {
  const deep = Math.max(0.06, 0.38 - index * 0.08);
  const rem = Math.min(0.42, 0.12 + index * 0.07);
  return { light: 1 - deep - rem, deep, rem };
};

export const SleepWindowSimulator: React.FC<{
  suggestedBedtime: string;
  suggestedWake: string;
  usualWake: string;
  tzLabel: string;
  onUseWake: (hhmm: string) => void;
}> = ({ suggestedBedtime, suggestedWake, usualWake, tzLabel, onUseWake }) => {
  const t = useText(TEXT);
  const { lang } = useLocale();
  const [bed, setBed] = useState(() => toBedAxis(suggestedBedtime));
  const [wake, setWake] = useState(() => toWakeAxis(usualWake));

  const bedClock = formatMinutesTo24H(bed);
  const wakeClock = formatMinutesTo24H(wake);
  const inBed = wake + DAY - bed;
  const sleepMin = Math.max(0, inBed - DEFAULT_LATENCY);
  const fullCycles = Math.floor(sleepMin / 90);
  const remainder = sleepMin - fullCycles * 90;
  const aligned = fullCycles > 0 && remainder <= ALIGN_TOLERANCE;
  const cyclesText = formatNumber(sleepMin / 90, lang);
  const suggestions = calculateWakeTimesForBedtime(Math.floor((bed % DAY) / 60), bed % 60, DEFAULT_LATENCY).filter((s) => {
    const m = parseTimeToMinutes(s.timeString);
    return m >= WAKE_MIN && m <= WAKE_MAX;
  });
  const isUsual = wakeClock === usualWake;

  // Timeline segments, as fractions of the time in bed
  const segments = [
    { key: 'latency', width: DEFAULT_LATENCY / inBed, kind: 'latency' as const },
    ...Array.from({ length: fullCycles }, (_, i) => ({ key: `c${i}`, width: 90 / inBed, kind: 'cycle' as const, index: i })),
    ...(remainder > 0 ? [{ key: 'partial', width: remainder / inBed, kind: 'partial' as const }] : []),
  ];

  const slider = (
    id: string,
    label: string,
    value: number,
    min: number,
    max: number,
    onChange: (v: number) => void
  ) => (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs uppercase font-semibold text-ink tracking-wider">
          {label}
        </label>
        <span className="font-display text-2xl font-bold text-ink tabular-nums">
          {formatMinutesTo24H(value)}
          <span className="ml-1 text-xs font-semibold text-muted">{tzLabel}</span>
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={STEP}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={`${formatMinutesTo24H(value)} ${tzLabel}`}
        className="lt-range"
        style={{ '--fill': fill(value, min, max) } as React.CSSProperties}
      />
      <div className="flex justify-between text-[10px] text-subtle tabular-nums" aria-hidden="true">
        <span>{formatMinutesTo24H(min)}</span>
        <span>{formatMinutesTo24H((min + max) / 2)}</span>
        <span>{formatMinutesTo24H(max)}</span>
      </div>
    </div>
  );

  return (
    <Card as="section" className="relative overflow-hidden p-6 h-full flex flex-col gap-6" aria-labelledby="simulator-title">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-circadian/15 blur-3xl"></div>
      <header className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-xl">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-bio">{t.kicker}</p>
          <h2 id="simulator-title" className="font-display text-lg font-bold text-ink">
            {t.title}
          </h2>
          <p className="mt-1 text-sm text-muted leading-relaxed">{t.body}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          icon="restart_alt"
          onClick={() => {
            setBed(toBedAxis(suggestedBedtime));
            setWake(toWakeAxis(suggestedWake));
          }}
        >
          {t.reset}
        </Button>
      </header>

      <div className="relative grid grid-cols-1 md:grid-cols-2 gap-6">
        {slider('sim-bed', t.bed, bed, BED_MIN, BED_MAX, setBed)}
        {slider('sim-wake', t.wake, wake, WAKE_MIN, WAKE_MAX, setWake)}
      </div>

      <dl className="relative grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: t.sleep, value: formatDuration(sleepMin, lang), tone: 'text-ink' },
          { label: t.inBed, value: formatDuration(inBed, lang), tone: 'text-ink' },
          { label: t.cycles, value: cyclesText, tone: 'text-bio' },
          {
            label: t.alignment,
            value: fullCycles === 0 ? t.tooShort : aligned ? t.aligned : t.midCycle(remainder),
            tone: fullCycles === 0 ? 'text-danger' : aligned ? 'text-bio' : 'text-streak',
            small: true,
          },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-line bg-soft/50 p-3">
            <dt className="text-[10px] uppercase tracking-wider font-semibold text-subtle">{item.label}</dt>
            <dd className={`mt-1 font-semibold tabular-nums ${item.tone} ${item.small ? 'text-xs leading-snug' : 'font-display text-xl'}`}>
              {item.value}
            </dd>
          </div>
        ))}
      </dl>

      <figure className="relative">
        <div
          className="flex h-12 w-full overflow-hidden rounded-xl border border-line bg-soft"
          role="img"
          aria-label={t.timelineLabel(`${bedClock} ${tzLabel}`, `${wakeClock} ${tzLabel}`, cyclesText)}
        >
          {segments.map((seg) =>
            seg.kind === 'latency' ? (
              <div
                key={seg.key}
                className="h-full bg-[repeating-linear-gradient(135deg,var(--lt-soft-2)_0_4px,transparent_4px_8px)] border-r border-line"
                style={{ width: `${seg.width * 100}%` }}
              ></div>
            ) : seg.kind === 'partial' ? (
              <div
                key={seg.key}
                className="h-full bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--lt-streak-2)_45%,transparent)_0_4px,transparent_4px_8px)]"
                style={{ width: `${seg.width * 100}%` }}
              ></div>
            ) : (
              <div key={seg.key} className="flex h-full flex-col border-r border-page/60 last:border-r-0" style={{ width: `${seg.width * 100}%` }}>
                {(() => {
                  const mix = cycleMix(seg.index);
                  return (
                    <>
                      <span className="bg-bio-2/85" style={{ height: `${mix.rem * 100}%` }}></span>
                      <span className="bg-brand-3/45" style={{ height: `${mix.light * 100}%` }}></span>
                      <span className="bg-circadian" style={{ height: `${mix.deep * 100}%` }}></span>
                    </>
                  );
                })()}
              </div>
            )
          )}
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-muted tabular-nums" aria-hidden="true">
          <span>{bedClock}</span>
          <span>{wakeClock}</span>
        </div>
        <figcaption className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
          {[
            { label: t.rem, swatch: 'bg-bio-2/85' },
            { label: t.light, swatch: 'bg-brand-3/45' },
            { label: t.deep, swatch: 'bg-circadian' },
            { label: t.latency, swatch: 'bg-[repeating-linear-gradient(135deg,var(--lt-soft-2)_0_3px,transparent_3px_6px)] border border-line' },
            { label: t.partial, swatch: 'bg-[repeating-linear-gradient(135deg,var(--lt-streak-2)_0_3px,transparent_3px_6px)]' },
          ].map((l) => (
            <span key={l.label} className="inline-flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-sm ${l.swatch}`} aria-hidden="true"></span>
              {l.label}
            </span>
          ))}
          <span className="basis-full text-subtle">{t.model}</span>
        </figcaption>
      </figure>

      <div className="relative space-y-3">
        <p className="text-xs uppercase tracking-wider font-semibold text-ink">{t.suggestions}</p>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => {
            const active = s.timeString === wakeClock;
            return (
              <button
                key={s.cycles}
                type="button"
                aria-pressed={active}
                aria-label={t.suggestionAria(`${s.timeString} ${tzLabel}`, s.cycles)}
                onClick={() => setWake(toWakeAxis(s.timeString))}
                className={`group inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm transition-[color,background-color,border-color,transform] duration-200 motion-safe:hover:-translate-y-px ${
                  active
                    ? 'border-bio-2 bg-bio-2/15 text-ink'
                    : 'border-line bg-soft/60 text-muted hover:border-bio-2/60 hover:text-ink'
                }`}
              >
                <span className="font-display font-bold tabular-nums">{s.timeString}</span>
                <span className={`text-[11px] ${s.isRecommended ? 'text-bio font-semibold' : ''}`}>
                  {t.cyclesShort(s.cycles)}
                  {s.isRecommended && <Icon name="star" filled className="ml-0.5 text-[12px] align-[-1px]" />}
                </span>
              </button>
            );
          })}
        </div>
        <Button variant="primary" icon={isUsual ? 'check' : 'alarm_add'} disabled={isUsual} onClick={() => onUseWake(wakeClock)}>
          {isUsual ? t.inUse : t.use(`${wakeClock} ${tzLabel}`)}
        </Button>
      </div>
    </Card>
  );
};

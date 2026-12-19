import React from 'react';
import { SleepLogEntry } from '../../types/index.ts';
import { Dict, formatDate, useLocale, useText } from '../../i18n/context.tsx';
import { addDays, bedtimeDeviation, logsBetween, summarize } from '../../lib/insights.ts';
import { Card, Icon } from '../ui.tsx';

const TEXT: Dict<{
  kicker: string;
  title: string;
  spread: (bed: number, wake: number) => string;
  needTwo: string;
  later: string;
  earlier: string;
  chartLabel: (bedtime: string, tz: string) => string;
  bar: (day: string, minutes: number) => string;
  noEntry: (day: string) => string;
}> = {
  id: {
    kicker: 'Ritme sirkadian',
    title: 'Skor konsistensi',
    spread: (bed, wake) => `Jam tidur ±${bed} mnt · jam bangun ±${wake} mnt`,
    needTwo: 'Butuh minimal 2 malam dalam 7 hari terakhir.',
    later: 'lebih larut',
    earlier: 'lebih awal',
    chartLabel: (bedtime, tz) => `Selisih jam tidur 7 malam terakhir dari jam saran ${bedtime} ${tz}.`,
    bar: (day, m) => `${day}: ${m === 0 ? 'tepat' : `${Math.abs(m)} mnt ${m > 0 ? 'lebih larut' : 'lebih awal'}`}`,
    noEntry: (day) => `${day}: belum dicatat`,
  },
  en: {
    kicker: 'Circadian rhythm',
    title: 'Consistency score',
    spread: (bed, wake) => `Bedtime ±${bed} min · wake time ±${wake} min`,
    needTwo: 'Needs at least 2 nights in the last 7 days.',
    later: 'later',
    earlier: 'earlier',
    chartLabel: (bedtime, tz) => `Bedtime difference from the suggested ${bedtime} ${tz} over the last 7 nights.`,
    bar: (day, m) => `${day}: ${m === 0 ? 'on time' : `${Math.abs(m)} min ${m > 0 ? 'later' : 'earlier'}`}`,
    noEntry: (day) => `${day}: not logged`,
  },
};

/** Largest deviation the bars show; beyond it they are capped. */
const CAP_MIN = 90;

const barTone = (m: number) =>
  Math.abs(m) <= 15 ? 'bg-bio-2' : Math.abs(m) <= 45 ? 'bg-circadian' : 'bg-streak-2';

export const ConsistencyCard: React.FC<{
  logs: SleepLogEntry[];
  targetHours: number;
  suggestedBedtime: string;
  tzLabel: string;
  today: string;
}> = ({ logs, targetHours, suggestedBedtime, tzLabel, today }) => {
  const t = useText(TEXT);
  const { lang } = useLocale();
  const week = logsBetween(logs, addDays(today, -6), today);
  const s = summarize(week, targetHours);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const entry = week.find((l) => l.date === date);
    return {
      date,
      label: formatDate(date, lang, 'weekday').slice(0, 1).toUpperCase(),
      name: formatDate(date, lang, 'weekday'),
      deviation: entry ? bedtimeDeviation(entry.bedtime, suggestedBedtime) : null,
    };
  });

  return (
    <Card as="section" interactive className="p-6 h-full flex flex-col gap-4" aria-labelledby="consistency-title">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-bio">{t.kicker}</p>
          <h2 id="consistency-title" className="font-display text-lg font-bold text-ink">
            {t.title}
          </h2>
        </div>
        <Icon name="graphic_eq" className="text-[22px] text-bio" />
      </header>

      {s.consistency !== null ? (
        <div>
          <p className="font-display text-5xl font-extrabold text-ink tabular-nums leading-none">
            {s.consistency}
            <span className="text-lg text-muted font-semibold">/100</span>
          </p>
          <p className="mt-2 text-xs text-muted tabular-nums">{t.spread(s.bedtimeSdMin, s.wakeSdMin)}</p>
        </div>
      ) : (
        <p className="text-sm text-muted">{t.needTwo}</p>
      )}

      <figure className="mt-auto">
        <div className="relative h-24" role="img" aria-label={t.chartLabel(suggestedBedtime, tzLabel)}>
          <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-line-strong" aria-hidden="true"></div>
          <div className="absolute inset-0 grid grid-cols-7 gap-2">
            {days.map((d) => {
              const m = d.deviation;
              const h = m === null ? 0 : Math.max(6, (Math.min(Math.abs(m), CAP_MIN) / CAP_MIN) * 50);
              return (
                <div key={d.date} className="relative" title={m === null ? t.noEntry(d.name) : t.bar(d.name, m)}>
                  {m === null ? (
                    <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-line-strong"></span>
                  ) : (
                    <span
                      className={`absolute inset-x-1 rounded-full ${barTone(m)} transition-[height] duration-500`}
                      style={m > 0 ? { bottom: '50%', height: `${h}%` } : { top: '50%', height: `${h}%` }}
                    ></span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-2 grid grid-cols-7 gap-2 text-center text-[11px] text-subtle" aria-hidden="true">
          {days.map((d) => (
            <span key={d.date}>{d.label}</span>
          ))}
        </div>
        <figcaption className="mt-2 flex justify-between text-[11px] text-subtle">
          <span>↑ {t.later}</span>
          <span className="tabular-nums">
            {suggestedBedtime} {tzLabel}
          </span>
          <span>↓ {t.earlier}</span>
        </figcaption>
      </figure>
    </Card>
  );
};

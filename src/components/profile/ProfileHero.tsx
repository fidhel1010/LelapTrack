import React from 'react';
import { SleepLogEntry, UserProfile } from '../../types/index.ts';
import { Dict, formatDate, formatDuration, formatNumber, useLocale, useText } from '../../i18n/context.tsx';
import { addDays, logsBetween, recommendedSchedule, summarize } from '../../lib/insights.ts';
import { minutesNowInTimezone, timezoneLabel } from '../../lib/timezone.ts';
import { parseTimeToMinutes } from '../../utils/circadian.ts';
import { useNow } from '../../hooks/useNow.ts';
import { Button, Card, Icon } from '../ui.tsx';
import { BiometricRing } from './BiometricRing.tsx';

type Phase = 'sleep' | 'winddown' | 'morning' | 'active';

const TEXT: Dict<{
  hello: (name: string) => string;
  helloAnon: string;
  joined: (date: string) => string;
  edit: string;
  ofTarget: string;
  avg7: (d: string) => string;
  ringLabel: (pct: number, avg: string, target: string) => string;
  ringEmpty: string;
  target: (h: string) => string;
  wake: (t: string) => string;
  cycles: (n: number) => string;
  phase: Record<Phase, (detail: string) => string>;
  phaseAria: string;
}> = {
  id: {
    hello: (name) => `Halo, ${name}`,
    helloAnon: 'Halo, penjaga ritme',
    joined: (date) => `Bergabung ${date}`,
    edit: 'Edit profil',
    ofTarget: 'dari target',
    avg7: (d) => `rata-rata ${d}`,
    ringLabel: (pct, avg, target) => `Rata-rata 7 malam ${avg}, ${pct}% dari target ${target}.`,
    ringEmpty: 'Belum ada catatan tidur dalam 7 hari terakhir.',
    target: (h) => `Target ${h} jam`,
    wake: (t) => `Bangun ${t}`,
    cycles: (n) => `${n} siklus`,
    phase: {
      sleep: (d) => `Waktunya tidur · bangun ${d}`,
      winddown: (d) => `Jendela tidur dalam ${d}`,
      morning: (d) => `Fase bangun · tidur lagi ${d}`,
      active: (d) => `Fase aktif · jam tidur ${d}`,
    },
    phaseAria: 'Status sirkadian sekarang',
  },
  en: {
    hello: (name) => `Hi, ${name}`,
    helloAnon: 'Hi, rhythm keeper',
    joined: (date) => `Joined ${date}`,
    edit: 'Edit profile',
    ofTarget: 'of target',
    avg7: (d) => `${d} average`,
    ringLabel: (pct, avg, target) => `7-night average ${avg}, ${pct}% of the ${target} target.`,
    ringEmpty: 'No sleep entries in the last 7 days.',
    target: (h) => `${h} h target`,
    wake: (t) => `Wake ${t}`,
    cycles: (n) => `${n} cycles`,
    phase: {
      sleep: (d) => `Sleep time · wake ${d}`,
      winddown: (d) => `Sleep window in ${d}`,
      morning: (d) => `Wake phase · bed again ${d}`,
      active: (d) => `Active phase · bedtime ${d}`,
    },
    phaseAria: 'Current circadian status',
  },
};

const PHASE_STYLE: Record<Phase, { icon: string; tone: string; dot: string }> = {
  sleep: { icon: 'bedtime', tone: 'text-brand border-circadian/40 bg-circadian/10', dot: 'bg-circadian' },
  winddown: { icon: 'nights_stay', tone: 'text-streak border-streak-2/40 bg-streak-2/10', dot: 'bg-streak-2' },
  morning: { icon: 'wb_twilight', tone: 'text-bio border-bio-2/40 bg-bio-2/10', dot: 'bg-bio-2' },
  active: { icon: 'bolt', tone: 'text-bio border-bio-2/40 bg-bio-2/10', dot: 'bg-bio-2' },
};

const WIND_DOWN_MIN = 90;
const MORNING_MIN = 3 * 60;

/** Where "now" sits relative to the saved sleep window (all in the profile's timezone). */
export function circadianPhase(now: number, bedtime: string, wakeTime: string): { phase: Phase; untilBed: number } {
  const day = 24 * 60;
  const bed = parseTimeToMinutes(bedtime);
  const wake = parseTimeToMinutes(wakeTime);
  const sinceBed = (now - bed + day) % day;
  const window = (wake - bed + day) % day;
  const untilBed = (bed - now + day) % day;
  if (sinceBed < window) return { phase: 'sleep', untilBed };
  if (untilBed <= WIND_DOWN_MIN) return { phase: 'winddown', untilBed };
  if ((now - wake + day) % day < MORNING_MIN) return { phase: 'morning', untilBed };
  return { phase: 'active', untilBed };
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

export const ProfileHero: React.FC<{
  user: UserProfile;
  logs: SleepLogEntry[];
  today: string;
  onEdit: () => void;
}> = ({ user, logs, today, onEdit }) => {
  const t = useText(TEXT);
  const { lang } = useLocale();
  const now = useNow();
  const tz = timezoneLabel(user.timezone);
  const rec = recommendedSchedule(user.wakeTimeAnchor, user.targetSleepHours);
  const week = logsBetween(logs, addDays(today, -6), today);
  const s = summarize(week, user.targetSleepHours);
  const pct = week.length ? Math.round(s.targetPercent) : 0;
  const targetText = formatDuration(user.targetSleepHours * 60, lang);
  const avgText = formatDuration(s.avgDurationMin, lang);

  const { phase, untilBed } = circadianPhase(minutesNowInTimezone(user.timezone, now), rec.bedtime, rec.wakeTime);
  const phaseDetail = phase === 'winddown' ? formatDuration(untilBed, lang) : phase === 'sleep' ? `${rec.wakeTime} ${tz}` : `${rec.bedtime} ${tz}`;
  const style = PHASE_STYLE[phase];
  const name = user.displayName.trim();

  return (
    <Card as="section" className="relative overflow-hidden p-6 sm:p-8 h-full" aria-labelledby="profile-hero-title">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-bio-2/20 blur-3xl motion-safe:animate-aura-drift"></div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-0 h-72 w-96 rounded-full bg-circadian/20 blur-3xl motion-safe:animate-aura-drift [animation-delay:-9s]"
      ></div>

      <div className="relative flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-8">
        {week.length ? (
          <BiometricRing value={pct / 100} label={t.ringLabel(pct, avgText, targetText)}>
            <span className="font-display text-4xl font-extrabold text-ink tabular-nums leading-none">{`${pct}%`}</span>
            <span className="mt-1 text-[11px] uppercase tracking-wider font-semibold text-muted">{t.ofTarget}</span>
            <span className="mt-1 text-xs text-bio font-semibold tabular-nums">{t.avg7(avgText)}</span>
          </BiometricRing>
        ) : (
          // no nights this week: a big avatar instead of an empty ring
          <div className="relative shrink-0 self-center sm:self-auto p-[3px] rounded-full bg-linear-to-br from-bio-2 via-circadian to-streak-2 shadow-[0_0_40px_-8px_var(--lt-circadian)]">
            <div className="w-28 h-28 rounded-full bg-card flex items-center justify-center font-display text-4xl font-extrabold text-ink">
              {name ? initials(name) : <Icon name="bedtime" className="text-[44px] text-bio" />}
            </div>
            <span className="sr-only">{t.ringEmpty}</span>
          </div>
        )}

        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1 basis-56">
              <div className={`relative shrink-0 p-[2px] rounded-full bg-linear-to-br from-bio-2 via-circadian to-streak-2 ${week.length ? '' : 'hidden'}`}>
                <div className="w-12 h-12 rounded-full bg-card flex items-center justify-center font-display font-bold text-ink">
                  {name ? initials(name) : <Icon name="bedtime" className="text-[22px] text-bio" />}
                </div>
              </div>
              <div className="min-w-0">
                <h2 id="profile-hero-title" className="font-display text-xl sm:text-2xl font-bold text-ink leading-tight break-words">
                  {name ? t.hello(name) : t.helloAnon}
                </h2>
                <p className="text-xs text-muted">
                  {t.joined(formatDate(user.joinedDate, lang, 'short'))} · {tz}
                </p>
              </div>
            </div>
            <Button size="sm" icon="edit" onClick={onEdit} className="shrink-0">
              <span className="sr-only sm:not-sr-only">{t.edit}</span>
            </Button>
          </div>

          <p className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${style.tone}`}>
            <span className="sr-only">{t.phaseAria}: </span>
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className={`absolute inset-0 rounded-full ${style.dot} motion-safe:animate-ping opacity-60`}></span>
              <span className={`relative h-2 w-2 rounded-full ${style.dot}`}></span>
            </span>
            <Icon name={style.icon} className="text-[16px]" />
            <span className="tabular-nums">{t.phase[phase](phaseDetail)}</span>
          </p>

          <ul className="flex flex-wrap gap-2 text-xs">
            {[
              { icon: 'flag', text: t.target(formatNumber(user.targetSleepHours, lang)) },
              { icon: 'alarm', text: t.wake(`${rec.wakeTime} ${tz}`) },
              { icon: 'cycle', text: t.cycles(rec.cycles) },
            ].map((chip) => (
              <li key={chip.icon} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-soft/70 px-3 py-1 text-muted tabular-nums">
                <Icon name={chip.icon} className="text-[15px] text-brand" />
                {chip.text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
};

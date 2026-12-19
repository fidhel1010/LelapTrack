import React from 'react';
import { ActiveTab, SleepLogEntry } from '../../types/index.ts';
import { Dict, useText } from '../../i18n/context.tsx';
import { READINESS_MIN_NIGHTS, addDays, logsBetween, readinessIndex } from '../../lib/insights.ts';
import { Badge, BadgeTone, Button, Card, Icon } from '../ui.tsx';
import { BiometricRing } from './BiometricRing.tsx';

type Tier = 'peak' | 'ready' | 'recover' | 'rest';
type Part = 'duration' | 'freshness' | 'consistency' | 'latency';

const TEXT: Dict<{
  title: string;
  kicker: string;
  tiers: Record<Tier, string>;
  parts: Record<Part, string>;
  ringLabel: (score: number, tier: string) => string;
  note: string;
  needMore: (n: number) => string;
  needBody: string;
  progress: (have: number, need: number) => string;
  log: string;
}> = {
  id: {
    title: 'Sleep Readiness',
    kicker: 'Indeks pemulihan',
    tiers: { peak: 'Siap optimal', ready: 'Cukup siap', recover: 'Perlu pemulihan', rest: 'Prioritaskan istirahat' },
    parts: { duration: 'Durasi vs target', freshness: 'Kesegaran pagi', consistency: 'Konsistensi', latency: 'Latensi tidur' },
    ringLabel: (score, tier) => `Indeks kesiapan ${score} dari 100, ${tier}.`,
    note: 'Dihitung dari jurnal 7 hari terakhir, bukan pengukuran biometrik.',
    needMore: (n) => `Catat ${n} malam lagi`,
    needBody: 'Indeks kesiapan butuh minimal 3 malam dalam 7 hari terakhir.',
    progress: (have, need) => `${have}/${need} malam`,
    log: 'Catat tidur',
  },
  en: {
    title: 'Sleep Readiness',
    kicker: 'Recovery index',
    tiers: { peak: 'Primed', ready: 'Ready', recover: 'Needs recovery', rest: 'Prioritise rest' },
    parts: { duration: 'Duration vs target', freshness: 'Morning freshness', consistency: 'Consistency', latency: 'Sleep latency' },
    ringLabel: (score, tier) => `Readiness index ${score} out of 100, ${tier}.`,
    note: 'Computed from the last 7 days of your journal, not a biometric measurement.',
    needMore: (n) => `Log ${n} more ${n === 1 ? 'night' : 'nights'}`,
    needBody: 'The readiness index needs at least 3 nights in the last 7 days.',
    progress: (have, need) => `${have}/${need} nights`,
    log: 'Log sleep',
  },
};

const tierOf = (score: number): Tier => (score >= 80 ? 'peak' : score >= 60 ? 'ready' : score >= 40 ? 'recover' : 'rest');
const TIER_TONE: Record<Tier, BadgeTone> = { peak: 'bio', ready: 'brand', recover: 'streak', rest: 'danger' };

export const ReadinessCard: React.FC<{
  logs: SleepLogEntry[];
  targetHours: number;
  today: string;
  onNavigate: (tab: ActiveTab) => void;
}> = ({ logs, targetHours, today, onNavigate }) => {
  const t = useText(TEXT);
  const r = readinessIndex(logs, targetHours, today);

  return (
    <Card as="section" interactive className="p-6 h-full flex flex-col gap-5" aria-labelledby="readiness-title">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-bio">{t.kicker}</p>
          <h2 id="readiness-title" className="font-display text-lg font-bold text-ink">
            {t.title}
          </h2>
        </div>
        <Icon name="monitor_heart" className="text-[22px] text-bio" />
      </header>

      {r ? (
        <>
          <div className="flex items-center gap-5">
            <BiometricRing value={r.score / 100} size={112} stroke={9} label={t.ringLabel(r.score, t.tiers[tierOf(r.score)])}>
              <span className="font-display text-3xl font-extrabold text-ink tabular-nums leading-none">{r.score}</span>
              <span className="text-[10px] uppercase tracking-wider text-muted font-semibold">/100</span>
            </BiometricRing>
            <div className="space-y-2">
              <Badge tone={TIER_TONE[tierOf(r.score)]}>{t.tiers[tierOf(r.score)]}</Badge>
              <p className="text-xs text-muted leading-relaxed">{t.note}</p>
            </div>
          </div>
          <ul className="space-y-2.5">
            {(Object.keys(r.parts) as Part[]).map((part) => (
              <li key={part} className="space-y-1">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-muted">{t.parts[part]}</span>
                  <span className="font-semibold text-ink tabular-nums">{r.parts[part]}</span>
                </div>
                <div className="h-1.5 rounded-full bg-soft-2 overflow-hidden" aria-hidden="true">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-bio-2 to-circadian transition-[width] duration-700"
                    style={{ width: `${r.parts[part]}%` }}
                  ></div>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <ReadinessPending logs={logs} today={today} onLog={() => onNavigate('jurnal-harian')} />
      )}
    </Card>
  );
};

const ReadinessPending: React.FC<{ logs: SleepLogEntry[]; today: string; onLog: () => void }> = ({ logs, today, onLog }) => {
  const t = useText(TEXT);
  const have = logsBetween(logs, addDays(today, -6), today).length;
  const missing = READINESS_MIN_NIGHTS - have;
  return (
    <div className="flex-1 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <p className="font-display text-2xl font-bold text-ink">{t.needMore(missing)}</p>
        <p className="text-sm text-muted leading-relaxed">{t.needBody}</p>
        <div className="flex gap-1.5" role="img" aria-label={t.progress(have, READINESS_MIN_NIGHTS)}>
          {Array.from({ length: READINESS_MIN_NIGHTS }, (_, i) => (
            <span
              key={i}
              className={`h-2 flex-1 rounded-full ${i < have ? 'bg-linear-to-r from-bio-2 to-circadian' : 'bg-soft-2'}`}
            ></span>
          ))}
        </div>
        <p className="text-xs text-subtle tabular-nums" aria-hidden="true">
          {t.progress(have, READINESS_MIN_NIGHTS)}
        </p>
      </div>
      <Button variant="primary" icon="edit_note" onClick={onLog} className="self-start">
        {t.log}
      </Button>
    </div>
  );
};

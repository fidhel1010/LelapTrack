import React, { useId } from 'react';
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ActiveTab, SleepLogEntry } from '../../types/index.ts';
import { Dict, formatDate, formatDuration, useLocale, useText } from '../../i18n/context.tsx';
import { addDays, logsBetween, summarize } from '../../lib/insights.ts';
import { useCssColors } from '../../hooks/useCssColors.ts';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.ts';
import { Badge, Button, Card, Icon } from '../ui.tsx';

const TEXT: Dict<{
  kicker: string;
  title: string;
  avg: string;
  vsTarget: (d: string) => string;
  onTarget: string;
  empty: string;
  target: string;
  series: string;
  more: string;
  chartLabel: (avg: string, nights: number) => string;
}> = {
  id: {
    kicker: 'Tren 7 malam',
    title: 'Durasi tidur',
    avg: 'Rata-rata',
    vsTarget: (d) => `${d} dari target`,
    onTarget: 'Sesuai target',
    empty: 'Belum ada catatan dalam 7 hari terakhir.',
    target: 'Target',
    series: 'Durasi',
    more: 'Lihat tren lengkap',
    chartLabel: (avg, nights) => `Grafik durasi tidur 7 malam terakhir: ${nights} malam tercatat, rata-rata ${avg}.`,
  },
  en: {
    kicker: '7-night trend',
    title: 'Sleep duration',
    avg: 'Average',
    vsTarget: (d) => `${d} vs target`,
    onTarget: 'On target',
    empty: 'No entries in the last 7 days.',
    target: 'Target',
    series: 'Duration',
    more: 'See full trends',
    chartLabel: (avg, nights) => `Sleep duration over the last 7 nights: ${nights} nights logged, ${avg} average.`,
  },
};

export const TrendCard: React.FC<{
  logs: SleepLogEntry[];
  targetHours: number;
  today: string;
  onNavigate: (tab: ActiveTab) => void;
}> = ({ logs, targetHours, today, onNavigate }) => {
  const t = useText(TEXT);
  const { lang } = useLocale();
  const reduced = usePrefersReducedMotion();
  const gradientId = useId();
  const colors = useCssColors({ bio: '--lt-bio-2', brand: '--lt-brand', muted: '--lt-muted', grid: '--lt-chart-grid', card: '--lt-card', ink: '--lt-ink' });

  const week = logsBetween(logs, addDays(today, -6), today);
  const s = summarize(week, targetHours);
  const data = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const entry = week.find((l) => l.date === date);
    return {
      date,
      label: formatDate(date, lang, 'weekday').slice(0, 3),
      hours: entry ? Math.round((entry.durationMinutes / 60) * 10) / 10 : null,
    };
  });
  const debt = s.sleepDebtMin;
  const yMax = Math.max(10, Math.ceil(Math.max(targetHours, ...data.map((d) => d.hours ?? 0)) + 1));

  return (
    <Card as="section" interactive className="p-6 h-full flex flex-col gap-4" aria-labelledby="trend-title">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-bio">{t.kicker}</p>
          <h2 id="trend-title" className="font-display text-lg font-bold text-ink">
            {t.title}
          </h2>
        </div>
        {week.length > 0 && (
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-muted">{t.avg}</p>
            <p className="font-display text-2xl font-bold text-ink tabular-nums">{formatDuration(s.avgDurationMin, lang)}</p>
            <Badge tone={Math.abs(debt) <= 15 ? 'bio' : debt < 0 ? 'streak' : 'brand'} className="mt-1">
              {Math.abs(debt) <= 15 ? t.onTarget : t.vsTarget(`${debt > 0 ? '+' : ''}${formatDuration(debt, lang)}`)}
            </Badge>
          </div>
        )}
      </header>

      <div className="relative flex-1 min-h-[180px]" role="img" aria-label={week.length ? t.chartLabel(formatDuration(s.avgDurationMin, lang), week.length) : t.empty}>
        {week.length === 0 && (
          <p className="absolute inset-0 z-10 flex items-center justify-center text-sm text-muted text-center px-6">{t.empty}</p>
        )}
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={data} margin={{ top: 12, right: 8, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colors.bio} stopOpacity={0.45} />
                <stop offset="100%" stopColor={colors.bio} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="label" tick={{ fill: colors.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis
              domain={[0, yMax]}
              ticks={[0, Math.round(yMax / 2), yMax]}
              tickFormatter={(v: number) => `${v}${lang === 'en' ? 'h' : 'j'}`}
              tick={{ fill: colors.muted, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ stroke: colors.grid }}
              contentStyle={{ background: colors.card, border: `1px solid ${colors.grid}`, borderRadius: 12, color: colors.ink, fontSize: 12 }}
              labelStyle={{ color: colors.ink, fontWeight: 700 }}
              formatter={(v) => [formatDuration(Number(v) * 60, lang), t.series]}
            />
            <ReferenceLine
              y={targetHours}
              stroke={colors.brand}
              strokeDasharray="4 4"
              label={{ value: t.target, fill: colors.brand, fontSize: 11, position: 'insideTopRight' }}
            />
            <Area
              type="monotone"
              dataKey="hours"
              name={t.series}
              stroke={colors.bio}
              strokeWidth={2.5}
              fill={`url(#${gradientId})`}
              connectNulls
              dot={{ r: 3, fill: colors.bio, strokeWidth: 0 }}
              activeDot={{ r: 5, fill: colors.bio, stroke: colors.card, strokeWidth: 2 }}
              isAnimationActive={!reduced}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <Button variant="ghost" size="sm" onClick={() => onNavigate('histori')} className="self-start -ml-3">
        {t.more}
        <Icon name="arrow_forward" className="text-[16px]" />
      </Button>
    </Card>
  );
};

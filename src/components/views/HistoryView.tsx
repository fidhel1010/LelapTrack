import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ActiveTab, SleepLogEntry, TriggerToast, UserProfile } from '../../types/index.ts';
import { Dict, formatDate, formatDuration, formatNumber, useLocale } from '../../i18n/context.tsx';
import { common, cycleLabel } from '../../i18n/common.ts';
import {
  addDays,
  bedtimeDeviation,
  hygieneImpact,
  logsBetween,
  positionOnWindow,
  recommendedSchedule,
  summarize,
} from '../../lib/insights.ts';
import { parseLocalDate, toLocalDateString } from '../../utils/circadian.ts';
import { downloadFile } from '../../lib/backup.ts';
import { logsToCsv } from '../../lib/csv.ts';
import { useCssColors } from '../../hooks/useCssColors.ts';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.ts';
import { StorageChip, type StorageStatus } from '../StorageChip.tsx';
import { Badge, Button, Card, EmptyState, Icon, PageHeader, PageTitle, StatCard, inputClass } from '../ui.tsx';
import { DoctorCartoon } from '../illustrations/HealthIllustrations.tsx';

export type FilterPeriod = '7d' | '30d' | '90d' | 'this_week' | 'month' | 'all';

/** Earliest date (inclusive) for a period relative to `today`, or null for no limit. */
export function periodStart(period: FilterPeriod, today: string): string | null {
  switch (period) {
    case '7d':
      return addDays(today, -6);
    case '30d':
      return addDays(today, -29);
    case '90d':
      return addDays(today, -89);
    case 'this_week': {
      const d = parseLocalDate(today)!;
      const offset = (d.getDay() + 6) % 7; // week starts Monday
      return addDays(today, -offset);
    }
    case 'month': {
      const d = parseLocalDate(today)!;
      return toLocalDateString(new Date(d.getFullYear(), d.getMonth(), 1));
    }
    default:
      return null;
  }
}

const id = {
  trail: 'Histori & Analisis',
  kicker: 'Tren tidur',
  title: 'Histori & analisis',
  description: 'Tren durasi, konsistensi jadwal, dan pengaruh kebiasaan malam terhadap rasa segar Anda.',
  period: 'Periode',
  periods: {
    '7d': '7 hari terakhir',
    '30d': '30 hari terakhir',
    '90d': '90 hari terakhir',
    this_week: 'Minggu ini',
    month: (label: string) => `Bulan ini (${label})`,
    all: 'Semua entri',
  },
  exportCsv: 'Ekspor CSV',
  addEntry: 'Tambah entri',
  exportDone: 'Ekspor selesai',
  exportBody: (n: number) => `${n} entri diekspor ke CSV.`,
  emptyTitle: 'Belum ada histori',
  emptyBody: 'Entri jurnal yang Anda simpan akan muncul di sini beserta grafik tren dan analisis kebiasaan.',
  emptyPeriodTitle: 'Tidak ada entri pada periode ini',
  emptyPeriodBody: 'Pilih periode yang lebih panjang atau tambahkan entri baru.',
  showAll: 'Tampilkan semua',
  consistency: 'Skor konsistensi',
  consistencyNote: (bed: number, wake: number) => `Variasi tidur ±${bed} mnt, bangun ±${wake} mnt`,
  avgDuration: 'Rata-rata durasi',
  avgLatency: 'Rata-rata latensi',
  latencyIdeal: 'Ideal 10–20 menit',
  optimalRate: 'Malam optimal',
  optimalNote: (a: number, b: number) => `${a} dari ${b} malam`,
  trendTitle: 'Tren durasi tidur bersih',
  trendDesc: (target: string) => `Durasi tidur tanpa latensi per malam, dibanding target ${target} jam.`,
  trendTarget: 'Target',
  trendSeries: 'Tidur bersih (jam)',
  trendAvg: 'Rata-rata 7 entri',
  windowTitle: 'Jendela tidur & bangun',
  windowDesc: (bed: string, tz: string) =>
    `10 entri terakhir pada periode ini. Garis vertikal = saran jam tidur ${bed} ${tz}.`,
  windowDev: (m: number) => (m === 0 ? 'tepat' : `${m > 0 ? '+' : '−'}${Math.abs(m)} mnt`),
  hygieneTitle: 'Pengaruh kebiasaan terhadap rasa segar',
  hygieneDesc: 'Rata-rata skor kesegaran (1–5) saat kebiasaan baik dijalankan vs tidak. Butuh data di kedua sisi.',
  withHabit: 'Dijalankan',
  withoutHabit: 'Tidak dijalankan',
  notEnough: 'Belum cukup data',
  tableTitle: 'Log jurnal',
  tableCount: (n: number) => `${n} entri`,
  search: 'Cari tanggal atau catatan',
  colDate: 'Tanggal',
  colTimes: 'Tidur – Bangun',
  colDuration: 'Durasi',
  colCycles: 'Siklus',
  colFresh: 'Kesegaran',
  colNotes: 'Catatan',
  colActions: 'Aksi',
  noMatch: 'Tidak ada entri yang cocok dengan pencarian.',
  pageInfo: (from: number, to: number, total: number) => `Menampilkan ${from}–${to} dari ${total}`,
  prev: 'Sebelumnya',
  next: 'Berikutnya',
  page: (n: number) => `Halaman ${n}`,
  csvHeaders: [
    'tanggal', 'jam_tidur', 'jam_bangun', 'durasi_menit', 'tidur_bersih_menit', 'latensi_menit', 'siklus',
    'optimal', 'kesegaran', 'tanpa_kafein', 'bebas_layar_menit', 'olahraga_malam', 'kamar_sejuk_gelap', 'catatan',
  ],
};

const TEXT: Dict<typeof id> = {
  id,
  en: {
    trail: 'History & Analysis',
    kicker: 'Sleep trends',
    title: 'History & analysis',
    description: 'Trends in duration, schedule consistency, and how evening habits affect how refreshed you feel.',
    period: 'Period',
    periods: {
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      '90d': 'Last 90 days',
      this_week: 'This week',
      month: (label) => `This month (${label})`,
      all: 'All entries',
    },
    exportCsv: 'Export CSV',
    addEntry: 'Add entry',
    exportDone: 'Export complete',
    exportBody: (n) => `${n} entries exported to CSV.`,
    emptyTitle: 'No history yet',
    emptyBody: 'Journal entries you save will appear here, with trend charts and habit analysis.',
    emptyPeriodTitle: 'No entries in this period',
    emptyPeriodBody: 'Choose a longer period or add a new entry.',
    showAll: 'Show all',
    consistency: 'Consistency score',
    consistencyNote: (bed, wake) => `Bedtime ±${bed} min, wake ±${wake} min`,
    avgDuration: 'Average duration',
    avgLatency: 'Average latency',
    latencyIdeal: 'Ideal 10–20 minutes',
    optimalRate: 'Optimal nights',
    optimalNote: (a, b) => `${a} of ${b} nights`,
    trendTitle: 'Actual sleep trend',
    trendDesc: (target) => `Sleep minus latency per night, compared with your ${target}-hour target.`,
    trendTarget: 'Target',
    trendSeries: 'Actual sleep (h)',
    trendAvg: '7-entry average',
    windowTitle: 'Bed & wake window',
    windowDesc: (bed, tz) => `Last 10 entries in this period. Vertical line = suggested bedtime ${bed} ${tz}.`,
    windowDev: (m) => (m === 0 ? 'on time' : `${m > 0 ? '+' : '−'}${Math.abs(m)} min`),
    hygieneTitle: 'How habits affect freshness',
    hygieneDesc: 'Average freshness score (1–5) with vs without each healthy habit. Needs data on both sides.',
    withHabit: 'Kept',
    withoutHabit: 'Not kept',
    notEnough: 'Not enough data',
    tableTitle: 'Journal log',
    tableCount: (n) => `${n} entries`,
    search: 'Search date or notes',
    colDate: 'Date',
    colTimes: 'Bed – Wake',
    colDuration: 'Duration',
    colCycles: 'Cycles',
    colFresh: 'Freshness',
    colNotes: 'Notes',
    colActions: 'Actions',
    noMatch: 'No entries match your search.',
    pageInfo: (from, to, total) => `Showing ${from}–${to} of ${total}`,
    prev: 'Previous',
    next: 'Next',
    page: (n) => `Page ${n}`,
    csvHeaders: [
      'date', 'bedtime', 'wake_time', 'duration_min', 'actual_sleep_min', 'latency_min', 'cycles',
      'optimal', 'freshness', 'no_caffeine', 'screen_free_min', 'late_exercise', 'cool_dark_room', 'notes',
    ],
  },
};

const ITEMS_PER_PAGE = 10;

interface HistoryViewProps {
  user: UserProfile;
  logs: SleepLogEntry[];
  today: string;
  storage: StorageStatus;
  onNavigate: (tab: ActiveTab) => void;
  onOpenLog: (entry?: SleepLogEntry) => void;
  onDeleteLog: (id: string) => void;
  onToast: TriggerToast;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ user, logs, today, storage, onNavigate, onOpenLog, onDeleteLog, onToast }) => {
  const { lang, tzLabel } = useLocale();
  const t = TEXT[lang];
  const c = common[lang];
  const colors = useCssColors({
    brand: '--lt-brand',
    brand2: '--lt-brand-2',
    brand3: '--lt-brand-3',
    ink: '--lt-ink',
    muted: '--lt-muted',
    grid: '--lt-chart-grid',
    card: '--lt-card',
    bio2: '--lt-bio-2',
  });
  const reduced = usePrefersReducedMotion();

  const [period, setPeriod] = useState<FilterPeriod>('30d');
  const [query, setQuery] = useState('');
  const [requestedPage, setPage] = useState(1);

  const start = periodStart(period, today);
  const periodLogs = useMemo(() => (start ? logsBetween(logs, start, today) : logs), [logs, start, today]);
  const s = summarize(periodLogs, user.targetSleepHours);
  const rec = recommendedSchedule(user.wakeTimeAnchor, user.targetSleepHours);
  const monthLabel = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'id-ID', { month: 'long', year: 'numeric' }).format(
    parseLocalDate(today)!
  );

  const chartData = useMemo(() => {
    const chrono = [...periodLogs].sort((a, b) => a.date.localeCompare(b.date));
    return chrono.map((l, i) => {
      const window = chrono.slice(Math.max(0, i - 6), i + 1);
      const avg = window.reduce((sum, w) => sum + w.cleanSleepMinutes, 0) / window.length / 60;
      return {
        id: l.id,
        label: formatDate(l.date, lang, 'short'),
        clean: Math.round((l.cleanSleepMinutes / 60) * 10) / 10,
        avg: Math.round(avg * 10) / 10,
        optimal: l.isOptimal,
      };
    });
  }, [periodLogs, lang]);

  const yMax = Math.max(10, Math.ceil(Math.max(user.targetSleepHours, ...chartData.map((d) => d.clean)) + 1));
  const windowRows = useMemo(() => periodLogs.slice(0, 10), [periodLogs]);
  const impact = useMemo(() => hygieneImpact(periodLogs), [periodLogs]);
  const impactData = impact.map((h) => ({
    name: c.hygiene[h.key],
    with: h.withCount && h.withoutCount ? h.withAvg : null,
    without: h.withCount && h.withoutCount ? h.withoutAvg : null,
    withCount: h.withCount,
    withoutCount: h.withoutCount,
  }));
  const hasImpact = impactData.some((d) => d.with !== null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return periodLogs;
    return periodLogs.filter(
      (e) =>
        e.date.includes(q) ||
        formatDate(e.date, lang, 'long').toLowerCase().includes(q) ||
        (e.subjectiveNotes ?? '').toLowerCase().includes(q) ||
        c.freshness[e.freshnessScore]?.title.toLowerCase().includes(q)
    );
  }, [periodLogs, query, lang, c]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  // Clamp so deleting the last entry of the last page never shows an empty page.
  const page = Math.min(requestedPage, totalPages);
  const pageLogs = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const handleExport = () => {
    downloadFile(`lelaptrack-histori-${today}.csv`, logsToCsv(periodLogs, t.csvHeaders), 'text/csv;charset=utf-8');
    onToast(t.exportDone, t.exportBody(periodLogs.length), 'success');
  };

  const header = (
    <>
      <PageHeader
        icon="insights"
        trail={['LelapTrack', t.trail]}
        status={<StorageChip status={storage} />}
        onBack={() => onNavigate('dashboard')}
        backLabel={c.back}
      />
      <PageTitle
        kicker={t.kicker}
        title={t.title}
        description={t.description}
        actions={
          logs.length > 0 && (
            <>
              <label className="sr-only" htmlFor="period-select">
                {t.period}
              </label>
              <select
                id="period-select"
                value={period}
                onChange={(e) => {
                  setPeriod(e.target.value as FilterPeriod);
                  setPage(1);
                }}
                className={`${inputClass} w-full sm:w-auto sm:min-w-[210px] text-xs uppercase tracking-wider font-semibold`}
              >
                {(Object.keys(t.periods) as FilterPeriod[]).map((p) => (
                  <option key={p} value={p}>
                    {p === 'month' ? t.periods.month(monthLabel) : t.periods[p]}
                  </option>
                ))}
              </select>
              <Button icon="download" onClick={handleExport} disabled={periodLogs.length === 0}>
                {t.exportCsv}
              </Button>
              <Button variant="primary" icon="add" onClick={() => onOpenLog()}>
                {t.addEntry}
              </Button>
            </>
          )
        }
      />
    </>
  );

  if (logs.length === 0) {
    return (
      <div className="flex flex-col w-full pb-16 motion-safe:animate-page">
        {header}
        <div className="max-w-[1440px] mx-auto w-full px-4 md:px-8 lg:px-12 pb-8">
          <EmptyState
            icon="history"
            art={<DoctorCartoon className="w-full h-auto max-h-56" />}
            title={t.emptyTitle}
            body={t.emptyBody}
            actions={
              <Button variant="primary" icon="add" onClick={() => onOpenLog()}>
                {t.addEntry}
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full pb-16 motion-safe:animate-page">
      {header}
      <div className="max-w-[1440px] mx-auto w-full px-4 md:px-8 lg:px-12 pb-8 space-y-6 lg:space-y-8">
        {periodLogs.length === 0 ? (
          <EmptyState
            icon="event_busy"
            title={t.emptyPeriodTitle}
            body={t.emptyPeriodBody}
            actions={
              <Button onClick={() => setPeriod('all')} icon="all_inclusive">
                {t.showAll}
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              <div className="reveal *:h-full">
                <StatCard label={t.consistency} value={s.consistency !== null ? `${s.consistency}/100` : '—'}>
                  <p className="text-xs text-muted">
                    {s.consistency !== null ? t.consistencyNote(s.bedtimeSdMin, s.wakeSdMin) : c.needTwoEntries}
                  </p>
                </StatCard>
              </div>
              <div className="reveal *:h-full">
                <StatCard label={t.avgDuration} accent="bg-brand-3" value={formatDuration(s.avgDurationMin, lang)}>
                  <p className="text-xs text-muted">{c.cycles(formatNumber(s.avgCycles, lang))}</p>
                </StatCard>
              </div>
              <div className="reveal *:h-full">
                <StatCard label={t.avgLatency} accent="bg-bio-2" value={`${s.avgLatency} ${c.minutes}`}>
                  <p className={`text-xs ${s.avgLatency <= 20 ? 'text-ok' : 'text-warn'}`}>{t.latencyIdeal}</p>
                </StatCard>
              </div>
              <div className="reveal *:h-full">
                <StatCard label={t.optimalRate} accent="bg-circadian" value={`${Math.round(s.optimalRate * 100)}%`}>
                  <p className="text-xs text-muted">{t.optimalNote(s.optimalCount, s.count)}</p>
                </StatCard>
              </div>
            </div>

            <Card className="reveal p-5 sm:p-6">
              <div className="flex items-start gap-3 mb-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-soft border border-line text-brand" aria-hidden="true">
                  <Icon name="bar_chart" className="text-[18px]" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-sans text-lg font-bold text-ink leading-tight">{t.trendTitle}</h2>
                  <p className="text-xs text-muted mt-0.5">{t.trendDesc(formatNumber(user.targetSleepHours, lang))}</p>
                </div>
              </div>
              <div className="h-72 sm:h-80 w-full" role="img" aria-label={`${t.trendTitle}: ${chartData.length}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ top: 20, right: 10, left: -15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: colors.muted, fontSize: 11 }} stroke={colors.grid} minTickGap={12} />
                    <YAxis
                      domain={[0, yMax]}
                      ticks={Array.from({ length: Math.floor(yMax / 2) + 1 }, (_, i) => i * 2)}
                      tickFormatter={(v: number) => `${v}${lang === 'en' ? 'h' : 'j'}`}
                      tick={{ fill: colors.muted, fontSize: 11 }}
                      stroke={colors.grid}
                    />
                    <Tooltip
                      contentStyle={{ background: colors.card, border: `1px solid ${colors.grid}`, color: colors.ink, fontSize: 12 }}
                      labelStyle={{ color: colors.ink, fontWeight: 700 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, color: colors.muted }} />
                    <ReferenceLine
                      y={user.targetSleepHours}
                      stroke={colors.brand}
                      strokeDasharray="4 4"
                      label={{ value: `${t.trendTarget} ${user.targetSleepHours}${c.hoursShort}`, fill: colors.brand, fontSize: 11, position: 'insideTopLeft' }}
                    />
                    <Bar dataKey="clean" name={t.trendSeries} maxBarSize={40} radius={[6, 6, 0, 0]} fill={colors.brand2} isAnimationActive={!reduced} animationDuration={700}>
                      {chartData.map((d) => (
                        <Cell key={d.id} fill={d.optimal ? colors.brand2 : colors.brand3} fillOpacity={d.optimal ? 1 : 0.6} />
                      ))}
                    </Bar>
                    <Line type="monotone" dataKey="avg" name={t.trendAvg} stroke={colors.ink} strokeWidth={2} dot={false} isAnimationActive={!reduced} animationDuration={900} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="reveal p-5 sm:p-6">
                <div className="flex items-start gap-3 mb-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-soft border border-line text-brand" aria-hidden="true">
                    <Icon name="bedtime" className="text-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-sans text-lg font-bold text-ink leading-tight">{t.windowTitle}</h2>
                    <p className="text-xs text-muted mt-0.5">{t.windowDesc(rec.bedtime, tzLabel)}</p>
                  </div>
                </div>
                {/* --d: date column, --v: deviation column; the target line and the axis use the same widths */}
                <div className="relative [--d:4.75rem] [--v:3.25rem] sm:[--d:6rem] sm:[--v:4rem]">
                  <div
                    className="absolute top-0 bottom-6 w-0.5 rounded-full bg-circadian/70 z-10"
                    style={{
                      left: `calc(var(--d) + 0.5rem + (100% - var(--d) - var(--v) - 1rem) * ${positionOnWindow(rec.bedtime, '20:00', 14 * 60)})`,
                    }}
                    aria-hidden="true"
                  ></div>
                  <ul className="space-y-2">
                    {windowRows.map((row) => {
                      const left = positionOnWindow(row.bedtime, '20:00', 14 * 60);
                      const right = positionOnWindow(row.wakeTime, '20:00', 14 * 60);
                      const dev = bedtimeDeviation(row.bedtime, rec.bedtime);
                      return (
                        <li key={row.id} className="flex items-center gap-2">
                          <span className="w-(--d) text-xs text-muted shrink-0 truncate">{formatDate(row.date, lang, 'dayMonth')}</span>
                          <div className="flex-1 min-w-0 h-7 rounded-lg overflow-hidden bg-soft relative">
                            <div
                              className={`absolute inset-y-0 rounded-md border flex items-center justify-between px-1.5 text-[10px] font-semibold tabular-nums ${
                                Math.abs(dev) <= 30 ? 'bg-brand-2/20 border-brand-2 text-ink' : 'bg-warn-bg border-warn text-ink'
                              }`}
                              style={{ left: `${left * 100}%`, width: `${Math.max(0.05, right - left) * 100}%` }}
                            >
                              <span className="hidden sm:inline">{row.bedtime}</span>
                              <span className="hidden sm:inline">{row.wakeTime}</span>
                            </div>
                          </div>
                          <span className={`w-(--v) text-right text-xs shrink-0 tabular-nums ${Math.abs(dev) <= 30 ? 'text-ink' : 'text-warn font-semibold'}`}>
                            {t.windowDev(dev)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="flex justify-between text-[10px] text-subtle font-mono mt-2 ml-[calc(var(--d)+0.5rem)] mr-[calc(var(--v)+0.5rem)]" aria-hidden="true">
                    <span>20:00</span>
                    <span>00:00</span>
                    <span>04:00</span>
                    <span>10:00</span>
                  </div>
                </div>
              </Card>

              <Card className="reveal p-5 sm:p-6">
                <div className="flex items-start gap-3 mb-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-soft border border-line text-brand" aria-hidden="true">
                    <Icon name="nights_stay" className="text-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-sans text-lg font-bold text-ink leading-tight">{t.hygieneTitle}</h2>
                    <p className="text-xs text-muted mt-0.5">{t.hygieneDesc}</p>
                  </div>
                </div>
                {hasImpact ? (
                  <div className="h-72 w-full" role="img" aria-label={t.hygieneTitle}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={impactData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} horizontal={false} />
                        <XAxis type="number" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fill: colors.muted, fontSize: 11 }} stroke={colors.grid} />
                        <YAxis type="category" dataKey="name" width={130} tick={{ fill: colors.ink, fontSize: 11 }} stroke={colors.grid} />
                        <Tooltip
                          contentStyle={{ background: colors.card, border: `1px solid ${colors.grid}`, color: colors.ink, fontSize: 12 }}
                          formatter={(value: any, name: any, item: any) => {
                            const n = name === t.withHabit ? item.payload.withCount : item.payload.withoutCount;
                            return [value === null ? t.notEnough : `${value} / 5 (n=${n})`, name];
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: 12, color: colors.muted }} />
                        <Bar dataKey="with" name={t.withHabit} fill={colors.bio2} maxBarSize={14} radius={[0, 4, 4, 0]} isAnimationActive={!reduced} animationDuration={700} />
                        <Bar dataKey="without" name={t.withoutHabit} fill={colors.brand3} maxBarSize={14} radius={[0, 4, 4, 0]} isAnimationActive={!reduced} animationDuration={700} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-sm text-muted p-6 rounded-xl bg-soft text-center">{t.notEnough}</p>
                )}
              </Card>
            </div>
          </>
        )}

        <Card className="overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-line flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-soft border border-line text-brand" aria-hidden="true">
                <Icon name="table_rows" className="text-[18px]" />
              </span>
              <div className="min-w-0">
                <h2 className="font-sans text-lg font-bold text-ink leading-tight">{t.tableTitle}</h2>
                <p className="text-xs text-muted mt-0.5">{t.tableCount(filtered.length)}</p>
              </div>
            </div>
            <div className="relative w-full md:w-80">
              <label htmlFor="history-search" className="sr-only">
                {t.search}
              </label>
              <Icon name="search" className="absolute left-3 top-3 text-[18px] text-subtle" />
              <input
                id="history-search"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={t.search}
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>
          <div className="md:overflow-x-auto">
            <table role="table" className="rtable w-full text-left border-collapse">
              <thead role="rowgroup">
                <tr role="row" className="bg-soft border-b border-line text-xs uppercase tracking-wider text-subtle">
                  <th role="columnheader" scope="col" className="py-3 px-6">{t.colDate}</th>
                  <th role="columnheader" scope="col" className="py-3 px-6">{t.colTimes}</th>
                  <th role="columnheader" scope="col" className="py-3 px-6">{t.colDuration}</th>
                  <th role="columnheader" scope="col" className="py-3 px-6">{t.colCycles}</th>
                  <th role="columnheader" scope="col" className="py-3 px-6">{t.colFresh}</th>
                  <th role="columnheader" scope="col" className="py-3 px-6">{t.colNotes}</th>
                  <th role="columnheader" scope="col" className="py-3 px-6 text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-line text-xs">
                {pageLogs.map((entry) => {
                  const dateLabel = formatDate(entry.date, lang, 'medium');
                  return (
                    <tr role="row" key={entry.id} className="hover:bg-soft/50 align-top transition-colors">
                      <td role="cell" data-label={t.colDate} className="rtable-title py-4 px-6 font-semibold text-ink whitespace-nowrap">
                        {dateLabel}
                      </td>
                      <td role="cell" data-label={t.colTimes} className="py-4 px-6 font-mono text-muted whitespace-nowrap">
                        {entry.bedtime} – {entry.wakeTime}
                      </td>
                      <td role="cell" data-label={t.colDuration} className="py-4 px-6 font-bold text-ink whitespace-nowrap tabular-nums">
                        {formatDuration(entry.durationMinutes, lang)}
                      </td>
                      <td role="cell" data-label={t.colCycles} className="py-4 px-6 whitespace-nowrap">
                        <Badge tone={entry.isOptimal ? 'brand' : 'warn'}>{cycleLabel(entry.cyclesCount, entry.cleanSleepMinutes, lang)}</Badge>
                      </td>
                      <td role="cell" data-label={t.colFresh} className="py-4 px-6 text-ink whitespace-nowrap">
                        {entry.freshnessScore}/5 · {c.freshness[entry.freshnessScore]?.title}
                      </td>
                      <td role="cell" data-label={t.colNotes} className="rtable-wide py-4 px-6 text-muted max-w-xs">
                        {entry.subjectiveNotes || '—'}
                      </td>
                      <td role="cell" className="rtable-actions py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenLog(entry)}
                            className="p-2 rounded-lg border border-line text-brand hover:bg-soft"
                            aria-label={`${c.edit} ${dateLabel}`}
                          >
                            <Icon name="edit" className="text-[16px]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(c.confirmDelete(dateLabel))) onDeleteLog(entry.id);
                            }}
                            className="p-2 rounded-lg border border-line text-danger hover:bg-danger-bg"
                            aria-label={`${c.delete} ${dateLabel}`}
                          >
                            <Icon name="delete" className="text-[16px]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {pageLogs.length === 0 && (
                  <tr role="row">
                    <td role="cell" colSpan={7} className="rtable-wide py-12 text-center text-muted">
                      {t.noMatch}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {filtered.length > 0 && (
            <nav className="p-4 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted" aria-label="Pagination">
              <span>
                {t.pageInfo((page - 1) * ITEMS_PER_PAGE + 1, Math.min(page * ITEMS_PER_PAGE, filtered.length), filtered.length)}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-3 py-2 rounded-lg border border-line hover:bg-soft disabled:opacity-40"
                  aria-label={t.prev}
                >
                  <Icon name="chevron_left" className="text-[16px]" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                  .map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      aria-label={t.page(p)}
                      aria-current={p === page ? 'page' : undefined}
                      className={`min-w-9 px-3 py-2 rounded-lg border ${p === page ? 'bg-brand-2 text-white border-brand-2' : 'border-line hover:bg-soft'}`}
                    >
                      {p}
                    </button>
                  ))}
                <button
                  type="button"
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-2 rounded-lg border border-line hover:bg-soft disabled:opacity-40"
                  aria-label={t.next}
                >
                  <Icon name="chevron_right" className="text-[16px]" />
                </button>
              </div>
            </nav>
          )}
        </Card>
      </div>
    </div>
  );
};

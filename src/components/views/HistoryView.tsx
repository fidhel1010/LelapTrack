import React, { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ActiveTab, SleepLogEntry, TriggerToast, UserProfile } from '../../types/index.ts';
import { Dict, formatDate, formatDuration, formatNumber, useLocale } from '../../i18n/context.tsx';
import { common } from '../../i18n/common.ts';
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
import { Button, Card, EmptyState, Icon, PageHeader, PageTitle, inputClass } from '../ui.tsx';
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
  periodsShort: { '7d': '7 hari', '30d': '30 hari', '90d': '90 hari', all: 'Semua' } as Record<string, string>,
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
  summaryTitle: 'Ringkasan',
  summaryNeedMore: (n: number) => `Catat ${n} malam lagi untuk melihat ringkasan otomatis.`,
  sumOnTarget: (avg: string, target: string) => `Rata-rata tidur bersihmu ${avg}, sudah memenuhi target ${target} jam.`,
  sumBelow: (avg: string, gap: string, target: string) => `Rata-rata tidur bersihmu ${avg}, sekitar ${gap} di bawah target ${target} jam.`,
  sumLate: (day: string, n: number, bed: string) => `Kamu paling sering tidur terlambat (lebih dari 30 mnt dari saran ${bed}) pada malam ${day}: ${n} kali.`,
  sumOnTime: (bed: string) => `Jam tidurmu hampir selalu dekat saran ${bed}. Pertahankan.`,
  sumHabit: (habit: string, a: string, b: string) => `Pengaruh terbesar: saat "${habit}", rasa segarmu rata-rata ${a} dibanding ${b} saat tidak.`,
  legendOptimal: 'Optimal',
  legendPartial: 'Sebagian',
  legendShort: 'Kurang dari 6 jam',
  legendNear: 'Dekat saran (±30 mnt)',
  legendLate: 'Lebih dari 30 mnt dari saran',
  habitBetter: (d: string) => `+${d} lebih segar`,
  habitWorse: (d: string) => `−${d} kurang segar`,
  habitSame: 'Tidak terlihat beda',
  habitCompare: (a: string, b: string, n1: number, n2: number) => `${a} vs ${b} · ${n1}/${n2} malam`,
  cycleWhole: (n: string) => `${n} siklus utuh`,
  cycleEarly: (m: number) => `bangun ${m} mnt sebelum siklus selesai`,
  cycleLate: (m: number) => `bangun ${m} mnt setelah siklus selesai`,
  details: 'Lihat detail',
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
    periodsShort: { '7d': '7 days', '30d': '30 days', '90d': '90 days', all: 'All' },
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
    summaryTitle: 'Summary',
    summaryNeedMore: (n) => `Log ${n} more nights to see an automatic summary.`,
    sumOnTarget: (avg, target) => `Your average actual sleep is ${avg}, meeting your ${target}-hour target.`,
    sumBelow: (avg, gap, target) => `Your average actual sleep is ${avg}, about ${gap} below your ${target}-hour target.`,
    sumLate: (day, n, bed) => `You most often go to bed late (over 30 min past the suggested ${bed}) on ${day} nights: ${n} times.`,
    sumOnTime: (bed) => `Your bedtime is almost always close to the suggested ${bed}. Keep it up.`,
    sumHabit: (habit, a, b) => `Biggest effect: with "${habit}", your freshness averages ${a} versus ${b} without it.`,
    legendOptimal: 'Optimal',
    legendPartial: 'Partial',
    legendShort: 'Under 6 hours',
    legendNear: 'Near suggestion (±30 min)',
    legendLate: 'Over 30 min off',
    habitBetter: (d) => `+${d} fresher`,
    habitWorse: (d) => `−${d} less fresh`,
    habitSame: 'No clear difference',
    habitCompare: (a, b, n1, n2) => `${a} vs ${b} · ${n1}/${n2} nights`,
    cycleWhole: (n) => `${n} full cycles`,
    cycleEarly: (m) => `woke ${m} min before a cycle ended`,
    cycleLate: (m) => `woke ${m} min after a cycle ended`,
    details: 'Show details',
    csvHeaders: [
      'date', 'bedtime', 'wake_time', 'duration_min', 'actual_sleep_min', 'latency_min', 'cycles',
      'optimal', 'freshness', 'no_caffeine', 'screen_free_min', 'late_exercise', 'cool_dark_room', 'notes',
    ],
  },
};

const ITEMS_PER_PAGE = 10;
const PERIOD_PILLS: FilterPeriod[] = ['7d', '30d', '90d', 'all'];
const FRESH_ICON = ['', 'sentiment_very_dissatisfied', 'sentiment_dissatisfied', 'sentiment_neutral', 'sentiment_satisfied', 'sentiment_very_satisfied'];
type NightStatus = 'optimal' | 'partial' | 'short';
const nightStatus = (l: SleepLogEntry): NightStatus => (l.isOptimal ? 'optimal' : l.cleanSleepMinutes >= 360 ? 'partial' : 'short');
const STATUS_DOT: Record<NightStatus, string> = { optimal: 'bg-bio-2', partial: 'bg-brand-3', short: 'bg-streak-2' };
const STATUS_CHIP: Record<NightStatus, string> = {
  optimal: 'bg-bio-2/15 text-bio border-bio-2/40',
  partial: 'bg-brand-3/15 text-brand border-brand-3/40',
  short: 'bg-streak-2/15 text-streak border-streak-2/40',
};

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
    streak2: '--lt-streak-2',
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
        status: nightStatus(l),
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
  const num = (n: number) => formatNumber(n, lang);
  // Habits, biggest difference first; only where both sides have entries.
  const habitRows = impact
    .map((h) => ({ ...h, name: c.hygiene[h.key], delta: h.withAvg !== null && h.withoutAvg !== null && h.withCount && h.withoutCount ? Math.round((h.withAvg - h.withoutAvg) * 10) / 10 : null }))
    .sort((a, b) => Math.abs(b.delta ?? -1) - Math.abs(a.delta ?? -1));

  // Plain-language summary, computed from the entries in this period only.
  const summary = useMemo(() => {
    if (periodLogs.length < 3) return null;
    const lines: { icon: string; text: string }[] = [];
    const gap = Math.round(user.targetSleepHours * 60) - s.avgCleanMin;
    lines.push({
      icon: gap <= 0 ? 'task_alt' : 'hourglass_bottom',
      text: gap <= 0
        ? t.sumOnTarget(formatDuration(s.avgCleanMin, lang), num(user.targetSleepHours))
        : t.sumBelow(formatDuration(s.avgCleanMin, lang), formatDuration(gap, lang), num(user.targetSleepHours)),
    });
    const lateByDay = new Map<number, number>();
    for (const l of periodLogs) {
      if (bedtimeDeviation(l.bedtime, rec.bedtime) > 30) {
        const night = parseLocalDate(addDays(l.date, -1))!.getDay();
        lateByDay.set(night, (lateByDay.get(night) ?? 0) + 1);
      }
    }
    const worst = [...lateByDay.entries()].sort((a, b) => b[1] - a[1])[0];
    if (worst && worst[1] >= 2) {
      const day = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'id-ID', { weekday: 'long' }).format(new Date(2024, 0, 7 + worst[0]));
      lines.push({ icon: 'schedule', text: t.sumLate(day, worst[1], rec.bedtime) });
    } else if (lateByDay.size === 0) {
      lines.push({ icon: 'schedule', text: t.sumOnTime(rec.bedtime) });
    }
    const top = habitRows.find((h) => h.delta !== null && Math.abs(h.delta) >= 0.3 && h.withCount >= 2 && h.withoutCount >= 2);
    if (top) lines.push({ icon: 'psychology', text: t.sumHabit(top.name, num(top.withAvg!), num(top.withoutAvg!)) });
    return lines;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodLogs, lang, user.targetSleepHours, rec.bedtime]);

  /** Cycle count for the chip, plus how far from a cycle boundary the wake-up fell. */
  const cycleNote = (l: SleepLogEntry): { main: string; detail: string | null } => {
    const n = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'id-ID', { maximumFractionDigits: 1 }).format(l.cyclesCount);
    const r = l.cleanSleepMinutes % 90;
    if (r <= 12 || r >= 78) return { main: t.cycleWhole(String(Math.round(l.cyclesCount))), detail: null };
    return { main: c.cycles(n), detail: r > 45 ? t.cycleEarly(90 - r) : t.cycleLate(r) };
  };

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
              <div role="radiogroup" aria-label={t.period} className="flex w-full sm:w-auto gap-1 p-1 rounded-full bg-soft border border-line">
                {PERIOD_PILLS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    role="radio"
                    aria-checked={period === p}
                    aria-label={t.periods[p] as string}
                    onClick={() => {
                      setPeriod(p);
                      setPage(1);
                    }}
                    className={`flex-1 sm:flex-none min-h-10 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-[background-color,color,box-shadow] duration-200 ${
                      period === p ? 'bg-brand-2 text-white shadow-[0_8px_18px_-12px_var(--lt-brand-2)]' : 'text-muted hover:text-ink hover:bg-soft-2'
                    }`}
                  >
                    <span className="sm:hidden">{t.periodsShort[p]}</span>
                    <span className="hidden sm:inline">{t.periods[p] as string}</span>
                  </button>
                ))}
              </div>
              {/* phones already have the + button in the tab bar */}
              <div className="hidden sm:block">
                <Button variant="primary" icon="add" onClick={() => onOpenLog()}>
                  {t.addEntry}
                </Button>
              </div>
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
            <Card className="reveal relative overflow-hidden p-5 sm:p-6">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-circadian/15 blur-3xl"></div>
              <h2 className="relative flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-muted mb-3">
                <Icon name="auto_awesome" className="text-[16px] text-brand" />
                {t.summaryTitle}
              </h2>
              {summary ? (
                <ul className="relative space-y-2.5">
                  {summary.map((line, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm sm:text-base text-ink leading-relaxed motion-safe:animate-rise" style={{ animationDelay: `${i * 80}ms` }}>
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-soft border border-line text-brand" aria-hidden="true">
                        <Icon name={line.icon} className="text-[16px]" />
                      </span>
                      {line.text}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="relative text-sm text-muted">{t.summaryNeedMore(3 - periodLogs.length)}</p>
              )}
            </Card>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-6">
              {[
                { label: t.consistency, dot: 'bg-brand-2', value: s.consistency !== null ? `${s.consistency}/100` : '—', note: s.consistency !== null ? t.consistencyNote(s.bedtimeSdMin, s.wakeSdMin) : c.needTwoEntries, tone: 'text-muted' },
                { label: t.avgDuration, dot: 'bg-brand-3', value: formatDuration(s.avgDurationMin, lang), note: c.cycles(formatNumber(s.avgCycles, lang)), tone: 'text-muted' },
                { label: t.avgLatency, dot: 'bg-bio-2', value: `${s.avgLatency} ${c.minutes}`, note: t.latencyIdeal, tone: s.avgLatency <= 20 ? 'text-ok' : 'text-warn' },
                { label: t.optimalRate, dot: 'bg-circadian', value: `${Math.round(s.optimalRate * 100)}%`, note: t.optimalNote(s.optimalCount, s.count), tone: 'text-muted' },
              ].map((tile) => (
                <Card key={tile.label} interactive className="reveal p-4 sm:p-6 flex flex-col gap-1.5">
                  <h2 className="flex items-center gap-2 font-sans text-[10px] sm:text-xs uppercase tracking-wider text-muted font-bold">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${tile.dot}`} aria-hidden="true"></span>
                    {tile.label}
                  </h2>
                  <div className="font-display text-2xl sm:text-4xl font-extrabold text-ink tabular-nums">{tile.value}</div>
                  <p className={`text-[11px] sm:text-xs leading-snug ${tile.tone}`}>{tile.note}</p>
                </Card>
              ))}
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
              <div className="h-64 sm:h-80 w-full" role="img" aria-label={`${t.trendTitle}: ${chartData.length}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ top: 22, right: 10, left: -15, bottom: 5 }}>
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
                    <ReferenceLine
                      y={user.targetSleepHours}
                      stroke={colors.brand}
                      strokeDasharray="4 4"
                      label={{ value: `${t.trendTarget} ${user.targetSleepHours}${c.hoursShort}`, fill: colors.brand, fontSize: 11, fontWeight: 700, position: 'insideTopRight', dy: -16 }}
                    />
                    <Bar dataKey="clean" name={t.trendSeries} maxBarSize={40} radius={[6, 6, 0, 0]} isAnimationActive={!reduced} animationDuration={700}>
                      {chartData.map((d) => (
                        <Cell key={d.id} fill={d.status === 'optimal' ? colors.bio2 : d.status === 'partial' ? colors.brand3 : colors.streak2} fillOpacity={0.9} />
                      ))}
                    </Bar>
                    <Line type="monotone" dataKey="avg" name={t.trendAvg} stroke={colors.ink} strokeWidth={2} dot={false} isAnimationActive={!reduced} animationDuration={900} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-muted">
                {([['optimal', t.legendOptimal], ['partial', t.legendPartial], ['short', t.legendShort]] as const).map(([k, label]) => (
                  <li key={k} className="flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-sm ${STATUS_DOT[k]}`} aria-hidden="true"></span>
                    {label}
                  </li>
                ))}
                <li className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded-full bg-ink" aria-hidden="true"></span>
                  {t.trendAvg}
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="w-4 border-t-2 border-dashed border-brand" aria-hidden="true"></span>
                  {t.trendTarget}
                </li>
              </ul>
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
                <div className="relative [--d:5.5rem] [--v:3.25rem] sm:[--d:6rem] sm:[--v:4rem]">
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
                          <span className="w-(--d) shrink-0 leading-tight">
                            <span className="block text-xs text-muted truncate">{formatDate(row.date, lang, 'dayMonth')}</span>
                            {/* on phones the bar is too narrow for the times, so they sit under the date */}
                            <span className="block sm:hidden text-[10px] font-mono text-subtle tabular-nums">{row.bedtime}–{row.wakeTime}</span>
                          </span>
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
                <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                  <li className="flex items-center gap-1.5">
                    <span className="h-2.5 w-4 rounded-sm border border-brand-2 bg-brand-2/20" aria-hidden="true"></span>
                    {t.legendNear}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="h-2.5 w-4 rounded-sm border border-warn bg-warn-bg" aria-hidden="true"></span>
                    {t.legendLate}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="h-3 w-0.5 rounded-full bg-circadian" aria-hidden="true"></span>
                    {rec.bedtime}
                  </li>
                </ul>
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
                  <ul className="space-y-4" aria-label={t.hygieneTitle}>
                    {habitRows.map((h) => {
                      const d = h.delta;
                      const width = d === null ? 0 : Math.min(1, Math.abs(d) / 2) * 50;
                      return (
                        <li key={h.key}>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-sm font-semibold text-ink">{h.name}</span>
                            <span className={`text-xs font-bold tabular-nums whitespace-nowrap ${d === null ? 'text-subtle' : d >= 0.3 ? 'text-ok' : d <= -0.3 ? 'text-warn' : 'text-muted'}`}>
                              {d === null ? t.notEnough : d >= 0.3 ? t.habitBetter(num(d)) : d <= -0.3 ? t.habitWorse(num(-d)) : t.habitSame}
                            </span>
                          </div>
                          {/* centred bar: right = fresher when the habit is kept, left = less fresh */}
                          <div className="relative mt-1.5 h-2.5 rounded-full bg-soft" aria-hidden="true">
                            <span className="absolute inset-y-[-3px] left-1/2 w-px bg-line-strong"></span>
                            {d !== null && (
                              <span
                                className={`absolute inset-y-0 rounded-full transition-[width] duration-700 ${d >= 0 ? 'left-1/2 bg-linear-to-r from-bio-2/70 to-bio-2' : 'right-1/2 bg-linear-to-l from-streak-2/70 to-streak-2'}`}
                                style={{ width: `${Math.max(width, 1.5)}%` }}
                              ></span>
                            )}
                          </div>
                          {d !== null && (
                            <p className="mt-1 text-[11px] text-subtle tabular-nums">
                              {t.habitCompare(num(h.withAvg!), num(h.withoutAvg!), h.withCount, h.withoutCount)}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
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
            <div className="flex w-full md:w-auto items-center gap-2">
            <div className="relative flex-1 md:w-80">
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
            <Button icon="download" onClick={handleExport} disabled={periodLogs.length === 0} aria-label={t.exportCsv} title={t.exportCsv}>
              <span className="hidden sm:inline">{t.exportCsv}</span>
            </Button>
            </div>
          </div>
          {/* Phones: one compact line per night; tap to see the details and edit or delete. */}
          <ul className="md:hidden divide-y divide-line">
            {pageLogs.map((entry) => {
              const dateLabel = formatDate(entry.date, lang, 'medium');
              const st = nightStatus(entry);
              return (
                <li key={entry.id}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden" aria-label={`${t.details}: ${dateLabel}`}>
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_DOT[st]}`} aria-hidden="true"></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-ink">{formatDate(entry.date, lang, 'dayMonth')}</span>
                        <span className="block text-[11px] font-mono text-subtle tabular-nums">{entry.bedtime}–{entry.wakeTime}</span>
                      </span>
                      <span className="text-sm font-bold text-ink tabular-nums">{formatDuration(entry.durationMinutes, lang)}</span>
                      <Icon name={FRESH_ICON[entry.freshnessScore] || 'sentiment_neutral'} className="text-[20px] text-brand" />
                      <Icon name="expand_more" className="text-[18px] text-subtle transition-transform duration-300 group-open:rotate-180" />
                    </summary>
                    <div className="px-4 pb-4 pl-[2.375rem] space-y-2 text-xs motion-safe:animate-rise">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 font-semibold ${STATUS_CHIP[st]}`}>{cycleNote(entry).main}</span>
                        {cycleNote(entry).detail && <span className="text-muted">{cycleNote(entry).detail}</span>}
                      </p>
                      <p className="text-ink">
                        {entry.freshnessScore}/5 · {c.freshness[entry.freshnessScore]?.title}
                      </p>
                      {entry.subjectiveNotes && <p className="text-muted leading-relaxed">{entry.subjectiveNotes}</p>}
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" icon="edit" onClick={() => onOpenLog(entry)}>
                          {c.edit}
                        </Button>
                        <Button
                          size="sm"
                          icon="delete"
                          className="text-danger!"
                          onClick={() => {
                            if (window.confirm(c.confirmDelete(dateLabel))) onDeleteLog(entry.id);
                          }}
                        >
                          {c.delete}
                        </Button>
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
            {pageLogs.length === 0 && <li className="py-12 text-center text-sm text-muted">{t.noMatch}</li>}
          </ul>
          <div className="hidden md:block md:overflow-x-auto">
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
                      <td role="cell" data-label={t.colCycles} className="py-4 px-6 min-w-[11rem] max-w-[14rem]">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 font-semibold whitespace-nowrap ${STATUS_CHIP[nightStatus(entry)]}`}>
                          {cycleNote(entry).main}
                        </span>
                        {cycleNote(entry).detail && <p className="mt-1.5 text-[11px] leading-snug text-muted">{cycleNote(entry).detail}</p>}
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
                  className="min-h-11 min-w-11 px-3 py-2 rounded-lg border border-line hover:bg-soft disabled:opacity-40"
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
                      className={`min-h-11 min-w-11 px-3 py-2 rounded-lg border ${p === page ? 'bg-brand-2 text-white border-brand-2' : 'border-line hover:bg-soft'}`}
                    >
                      {p}
                    </button>
                  ))}
                <button
                  type="button"
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="min-h-11 min-w-11 px-3 py-2 rounded-lg border border-line hover:bg-soft disabled:opacity-40"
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

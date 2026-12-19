import React from 'react';
import { ActiveTab, SleepLogEntry, TriggerToast, UserProfile } from '../../types/index.ts';
import { Dict, formatDate, formatDuration, formatNumber, useLocale } from '../../i18n/context.tsx';
import { common, cycleLabel } from '../../i18n/common.ts';
import {
  addDays,
  cyclesForTarget,
  logsBetween,
  positionOnWindow,
  qualityLevel,
  recommendedSchedule,
  summarize,
} from '../../lib/insights.ts';
import { buildWeeklyReportHtml, printHtml } from '../../lib/report.ts';
import { buildIcsEvent } from '../../lib/ics.ts';
import { downloadFile } from '../../lib/backup.ts';
import { clockInTimezone } from '../../lib/timezone.ts';
import type { ReminderPermission } from '../../lib/reminders.ts';
import type { ReminderKind } from '../../App.tsx';
import { StorageChip, type StorageStatus } from '../StorageChip.tsx';
import { Badge, Button, Card, EmptyState, Icon, PageHeader, StatCard } from '../ui.tsx';
import { DoctorSariCartoon, NurseCartoon, SleepClinicScene } from '../illustrations/HealthIllustrations.tsx';
import { BiometricRing } from '../profile/BiometricRing.tsx';
import { circadianPhase } from '../profile/ProfileHero.tsx';
import { Marquee } from '../Marquee.tsx';
import { minutesNowInTimezone } from '../../lib/timezone.ts';

const id = {
  trail: 'Ringkasan',
  week: (from: string, to: string) => `7 hari terakhir: ${from} – ${to}`,
  welcome: (name: string) => (name ? `Selamat datang kembali, ${name}` : 'Selamat datang di LelapTrack'),
  intro: (n: number, dur: string) =>
    n
      ? `Dalam 7 hari terakhir Anda mencatat ${n} malam dengan rata-rata durasi ${dur}.`
      : 'Belum ada catatan dalam 7 hari terakhir. Catat tidur semalam untuk mulai melihat pola Anda.',
  target: 'Target tidur harian',
  targetCycles: (n: number) => `≈ ${n} siklus 90 menit`,
  suggestedBed: 'Saran jam tidur',
  addJournal: 'Tambah jurnal',
  openCalculator: 'Kalkulator siklus',
  printReport: 'Cetak / simpan laporan PDF',
  emptyTitle: 'Mulai jurnal tidur Anda',
  emptyBody:
    'Catat jam tidur, jam bangun, dan rasa segar Anda setiap pagi. LelapTrack akan menghitung siklus, konsistensi, dan pola kebiasaan dari data Anda sendiri.',
  firstEntry: 'Catat tidur pertama',
  loadSample: 'Coba dengan data contoh',
  consistency: 'Skor konsistensi',
  last7: '7 hari terakhir',
  vsPrev: (d: string) => `${d} vs pekan lalu`,
  consistencyNote: (bed: number, wake: number) => `Variasi jam tidur ±${bed} mnt, jam bangun ±${wake} mnt.`,
  dailyDuration: 'Durasi per malam vs target',
  noEntry: 'Tidak ada entri',
  avgDuration: 'Rata-rata durasi tidur',
  ofTarget: (p: string, target: string) => `${p}% dari target ${target} jam per malam.`,
  avgCycles: 'Rata-rata siklus',
  quality: 'Kualitas pemulihan',
  freshnessNote: 'Rata-rata rasa segar saat bangun (1–5).',
  latency: 'Latensi rata-rata',
  latencyIdeal: 'Ideal (< 20 mnt)',
  latencyHigh: 'Di atas ideal',
  debt: 'Selisih vs target',
  debtOk: 'Target tercapai',
  debtNear: 'Hampir seimbang',
  debtLow: 'Kurang tidur',
  latest: 'Entri terakhir',
  bedtime: 'Jam tidur',
  wakeTime: 'Jam bangun',
  duration: 'Durasi tidur',
  latencyShort: (m: number) => `Latensi ${m} menit`,
  freshness: 'Tingkat kesegaran',
  hygieneTitle: 'Kebiasaan malam itu',
  caffeineYes: 'Tanpa kafein sore/malam',
  caffeineNo: 'Minum kafein sore/malam',
  screen: (m: number) => (m > 0 ? `Bebas layar ${m} menit sebelum tidur` : 'Memakai layar hingga tidur'),
  exerciseYes: 'Olahraga berat malam hari',
  exerciseNo: 'Tanpa olahraga berat malam',
  roomYes: 'Kamar sejuk & gelap',
  roomNo: 'Kamar tidak sejuk/gelap',
  notes: 'Catatan',
  tonight: 'Malam ini',
  tonightTitle: 'Jadwal tidur yang disarankan',
  tonightBody: (bed: string, wake: string, cycles: number, tz: string, latency: number) =>
    `Masuk tempat tidur pukul ${bed} ${tz}. Dengan latensi ${latency} menit, Anda mendapat ${cycles} siklus utuh dan bangun pukul ${wake} ${tz}.`,
  nowLabel: (time: string) => `Sekarang ${time}`,
  sleepWindow: 'Jendela tidur',
  remindOn: 'Pengingat aktif',
  remindMe: 'Ingatkan 45 menit sebelumnya',
  addCalendar: 'Tambah ke kalender',
  calendarTitle: 'Waktunya tidur (LelapTrack)',
  calendarBody: (wake: string, cycles: number) => `Tidur sekarang untuk ${cycles} siklus utuh dan bangun pukul ${wake}.`,
  reminderHint: 'Pengingat browser hanya muncul selama LelapTrack terbuka. Kalender bekerja meski aplikasi ditutup.',
  remindBlocked: 'Notifikasi diblokir di browser ini.',
  tipsTitle: 'Tips kebiasaan tidur',
  tips: [
    { icon: 'light_mode', title: 'Cahaya pagi', body: 'Paparan cahaya alami 10–15 menit setelah bangun membantu menstabilkan jam biologis.' },
    { icon: 'coffee', title: 'Batasi kafein', body: 'Kafein bertahan 5–7 jam di tubuh. Hindari sekitar 8 jam sebelum tidur.' },
    { icon: 'thermostat', title: 'Kamar sejuk & gelap', body: 'Suhu kamar yang sejuk dan gelap memudahkan tubuh masuk tidur nyenyak.' },
  ],
  learnMore: 'Pelajari rumus 90 menit',
  recent: 'Entri terbaru',
  recentDesc: 'Lima catatan tidur terakhir Anda.',
  viewAll: 'Lihat histori lengkap',
  colDate: 'Tanggal',
  colBed: 'Tidur',
  colWake: 'Bangun',
  colDuration: 'Durasi',
  colCycles: 'Siklus',
  colFresh: 'Kesegaran',
  colStatus: 'Status',
  ringOf: 'dari target',
  ringLabel: (pct: number, avg: string) => `Rata-rata 7 malam ${avg}, ${pct}% dari target.`,
  ringEmpty: 'Belum ada catatan dalam 7 hari terakhir.',
  liveTitle: 'Menuju jam tidur',
  phase: { sleep: 'Waktunya tidur', winddown: 'Bersiap tidur', morning: 'Fase bangun', active: 'Fase aktif' },
  countdown: (d: string) => `${d} lagi`,
  countdownSleep: (wake: string) => `Selamat tidur, bangun ${wake}`,
  tickerLabel: 'Tips',
  tickerAria: 'Tips tidur berjalan',
  ticker: [
    { icon: 'wb_sunny', text: 'Cahaya pagi 10–15 menit membantu menyetel jam biologis.' },
    { icon: 'coffee', text: 'Hindari kafein sekitar 8 jam sebelum tidur.' },
    { icon: 'ac_unit', text: 'Kamar sejuk, gelap, dan tenang memudahkan tidur nyenyak.' },
    { icon: 'cycle', text: 'Satu siklus tidur berlangsung sekitar 90 menit.' },
    { icon: 'schedule', text: 'Jam tidur dan bangun yang konsisten menjaga ritme sirkadian.' },
    { icon: 'phonelink_off', text: 'Jauhkan layar 30 menit sebelum tidur.' },
    { icon: 'self_improvement', text: 'Rutinitas tenang sebelum tidur membantu tubuh rileks.' },
  ],
  tickerPause: 'Jeda tips berjalan',
  tickerPlay: 'Putar tips berjalan',
};

const TEXT: Dict<typeof id> = {
  id,
  en: {
    trail: 'Overview',
    week: (from, to) => `Last 7 days: ${from} – ${to}`,
    welcome: (name) => (name ? `Welcome back, ${name}` : 'Welcome to LelapTrack'),
    intro: (n, dur) =>
      n
        ? `You logged ${n} nights in the last 7 days, averaging ${dur}.`
        : 'No entries in the last 7 days. Log last night to start seeing your patterns.',
    target: 'Daily sleep target',
    targetCycles: (n) => `≈ ${n} 90-minute cycles`,
    suggestedBed: 'Suggested bedtime',
    addJournal: 'Add journal',
    openCalculator: 'Cycle calculator',
    printReport: 'Print / save PDF report',
    emptyTitle: 'Start your sleep journal',
    emptyBody:
      'Log your bedtime, wake time and how refreshed you feel each morning. LelapTrack computes cycles, consistency and habit patterns from your own data.',
    firstEntry: 'Log your first night',
    loadSample: 'Try it with sample data',
    consistency: 'Consistency score',
    last7: 'Last 7 days',
    vsPrev: (d) => `${d} vs last week`,
    consistencyNote: (bed, wake) => `Bedtime varies ±${bed} min, wake time ±${wake} min.`,
    dailyDuration: 'Nightly duration vs target',
    noEntry: 'No entry',
    avgDuration: 'Average sleep duration',
    ofTarget: (p, target) => `${p}% of your ${target}-hour nightly target.`,
    avgCycles: 'Average cycles',
    quality: 'Recovery quality',
    freshnessNote: 'Average morning freshness (1–5).',
    latency: 'Average latency',
    latencyIdeal: 'Ideal (< 20 min)',
    latencyHigh: 'Above ideal',
    debt: 'Difference vs target',
    debtOk: 'Target met',
    debtNear: 'Nearly balanced',
    debtLow: 'Short on sleep',
    latest: 'Latest entry',
    bedtime: 'Bedtime',
    wakeTime: 'Wake time',
    duration: 'Sleep duration',
    latencyShort: (m) => `Latency ${m} min`,
    freshness: 'Freshness',
    hygieneTitle: 'Habits that evening',
    caffeineYes: 'No afternoon/evening caffeine',
    caffeineNo: 'Had afternoon/evening caffeine',
    screen: (m) => (m > 0 ? `Screen-free for ${m} min before bed` : 'Used screens until bedtime'),
    exerciseYes: 'Intense exercise in the evening',
    exerciseNo: 'No intense evening exercise',
    roomYes: 'Cool & dark room',
    roomNo: 'Room not cool/dark',
    notes: 'Notes',
    tonight: 'Tonight',
    tonightTitle: 'Suggested sleep schedule',
    tonightBody: (bed, wake, cycles, tz, latency) =>
      `Get into bed at ${bed} ${tz}. With ${latency} minutes to fall asleep you get ${cycles} complete cycles and wake at ${wake} ${tz}.`,
    nowLabel: (time) => `Now ${time}`,
    sleepWindow: 'Sleep window',
    remindOn: 'Reminder on',
    remindMe: 'Remind me 45 min before',
    addCalendar: 'Add to calendar',
    calendarTitle: 'Bedtime (LelapTrack)',
    calendarBody: (wake, cycles) => `Go to sleep now for ${cycles} complete cycles and wake at ${wake}.`,
    reminderHint: 'Browser reminders only appear while LelapTrack is open. Calendar events work even when it is closed.',
    remindBlocked: 'Notifications are blocked in this browser.',
    tipsTitle: 'Sleep habit tips',
    tips: [
      { icon: 'light_mode', title: 'Morning light', body: '10–15 minutes of daylight after waking helps stabilise your body clock.' },
      { icon: 'coffee', title: 'Limit caffeine', body: 'Caffeine lasts 5–7 hours. Avoid it about 8 hours before bed.' },
      { icon: 'thermostat', title: 'Cool, dark room', body: 'A cool, dark bedroom makes it easier to reach deep sleep.' },
    ],
    learnMore: 'Learn the 90-minute formula',
    recent: 'Recent entries',
    recentDesc: 'Your five most recent sleep entries.',
    viewAll: 'View full history',
    colDate: 'Date',
    colBed: 'Bed',
    colWake: 'Wake',
    colDuration: 'Duration',
    colCycles: 'Cycles',
    colFresh: 'Freshness',
    colStatus: 'Status',
    ringOf: 'of target',
    ringLabel: (pct: number, avg: string) => `7-night average ${avg}, ${pct}% of target.`,
    ringEmpty: 'No entries in the last 7 days.',
    liveTitle: 'Toward bedtime',
    phase: { sleep: 'Sleep time', winddown: 'Wind down', morning: 'Wake phase', active: 'Active phase' },
    countdown: (d: string) => `${d} to go`,
    countdownSleep: (wake: string) => `Sleep well, wake at ${wake}`,
    tickerLabel: 'Tips',
    tickerAria: 'Running sleep tips',
    ticker: [
      { icon: 'wb_sunny', text: '10–15 minutes of morning light helps set your body clock.' },
      { icon: 'coffee', text: 'Skip caffeine for about 8 hours before bed.' },
      { icon: 'ac_unit', text: 'A cool, dark, quiet room makes deep sleep easier.' },
      { icon: 'cycle', text: 'One sleep cycle lasts about 90 minutes.' },
      { icon: 'schedule', text: 'Regular bed and wake times keep your circadian rhythm steady.' },
      { icon: 'phonelink_off', text: 'Put screens away 30 minutes before bed.' },
      { icon: 'self_improvement', text: 'A calm wind-down routine helps your body relax.' },
    ],
    tickerPause: 'Pause running tips',
    tickerPlay: 'Play running tips',
  },
};

interface DashboardViewProps {
  user: UserProfile;
  logs: SleepLogEntry[];
  today: string;
  now: Date;
  storage: StorageStatus;
  hasSample: boolean;
  permission: ReminderPermission;
  onNavigate: (tab: ActiveTab) => void;
  onOpenLog: (entry?: SleepLogEntry) => void;
  onToast: TriggerToast;
  onLoadSample: () => void;
  onRemoveSample: () => void;
  onSetReminder: (kind: ReminderKind, enabled: boolean) => Promise<boolean>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  logs,
  today,
  now,
  storage,
  hasSample,
  permission,
  onNavigate,
  onOpenLog,
  onLoadSample,
  onRemoveSample,
  onSetReminder,
}) => {
  const { lang, tzLabel, timezone } = useLocale();
  const t = TEXT[lang];
  const c = common[lang];

  const weekStart = addDays(today, -6);
  const week = logsBetween(logs, weekStart, today);
  const prevWeek = logsBetween(logs, addDays(today, -13), addDays(today, -7));
  const s = summarize(week, user.targetSleepHours);
  const prev = summarize(prevWeek, user.targetSleepHours);
  const rec = recommendedSchedule(user.wakeTimeAnchor, user.targetSleepHours);
  const latest = logs[0];
  const targetCycles = cyclesForTarget(user.targetSleepHours);
  const reminderOn = user.notifications.circadianBedtimeWindow && permission === 'granted';

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    const entry = week.find((l) => l.date === date);
    return {
      date,
      label: formatDate(date, lang, 'weekday').slice(0, 3),
      entry,
      percent: entry ? Math.min(100, (entry.durationMinutes / (user.targetSleepHours * 60)) * 100) : 0,
    };
  });

  const consistencyDelta = s.consistency !== null && prev.consistency !== null ? s.consistency - prev.consistency : null;

  // 24h timeline from 12:00 to 12:00 next day
  const nowClock = clockInTimezone(timezone, now);
  const nowPos = positionOnWindow(nowClock, '12:00', 24 * 60);
  const bedPos = positionOnWindow(rec.bedtime, '12:00', 24 * 60);
  const wakePos = positionOnWindow(rec.wakeTime, '12:00', 24 * 60);

  const handlePrint = () => printHtml(buildWeeklyReportHtml(logs, user, today, lang, tzLabel));

  const handleCalendar = () => {
    const ics = buildIcsEvent({
      uid: `lelaptrack-bedtime-${user.id}@lelaptrack`,
      title: t.calendarTitle,
      description: t.calendarBody(rec.wakeTime, rec.cycles),
      date: today,
      time: rec.bedtime,
      timezone,
      daily: true,
      alarmMinutesBefore: 45,
    });
    downloadFile('lelaptrack-jam-tidur.ics', ics, 'text/calendar;charset=utf-8');
  };

  const { phase, untilBed } = circadianPhase(minutesNowInTimezone(timezone, now), rec.bedtime, rec.wakeTime);
  const towardBed = phase === 'sleep' ? 1 : Math.max(0.03, 1 - untilBed / (24 * 60));
  const ringPct = s.count ? Math.round(s.targetPercent) : 0;

  const tonightCard = (
    <Card className="p-6 flex flex-col gap-5 h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-line">
        <div>
          <span className="text-xs uppercase tracking-wider text-bio font-bold">{t.tonight}</span>
          <h2 className="font-sans text-lg font-bold text-ink">{t.tonightTitle}</h2>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-soft/70 px-3 py-1 font-mono text-xs text-muted">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inset-0 rounded-full bg-danger opacity-70 motion-safe:animate-ping"></span>
            <span className="relative h-2 w-2 rounded-full bg-danger"></span>
          </span>
          {t.nowLabel(`${nowClock} ${tzLabel}`)}
        </span>
      </div>

      <div>
        <div
          className="relative h-12 rounded-2xl overflow-hidden bg-linear-to-r from-circadian/10 via-soft to-bio-2/10 border border-line"
          role="img"
          aria-label={`${t.sleepWindow}: ${rec.bedtime}–${rec.wakeTime} ${tzLabel}`}
        >
          <div
            className="absolute inset-y-1 rounded-xl night-panel shadow-[0_0_24px_-6px_var(--lt-circadian)] flex items-center justify-center gap-1 text-[10px] font-bold text-white/90 overflow-hidden"
            style={{ left: `${bedPos * 100}%`, width: `${Math.max(0, wakePos - bedPos) * 100}%` }}
          >
            <Icon name="bedtime" filled className="text-[14px] text-indigo-100" />
            <span className="hidden sm:inline">{rec.cycles}×90</span>
          </div>
          <div className="absolute inset-y-0 w-0.5 bg-danger" style={{ left: `${nowPos * 100}%` }}>
            <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-card motion-safe:animate-pulse-soft"></span>
          </div>
        </div>
        <div className="flex justify-between text-[11px] text-subtle pt-1.5 font-mono" aria-hidden="true">
          <span>12:00</span>
          <span>18:00</span>
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-linear-to-br from-brand-2 to-circadian text-white shadow-[0_16px_40px_-22px_var(--lt-circadian)] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3 flex-[1_1_16rem] min-w-0">
          <Icon name="bedtime" className="text-[28px]" />
          <div>
            <span className="font-display text-2xl font-bold tabular-nums">
              {rec.bedtime} – {rec.wakeTime} {tzLabel}
            </span>
            <p className="text-xs opacity-90 mt-1 max-w-xl">
              {t.tonightBody(rec.bedtime, rec.wakeTime, rec.cycles, tzLabel, rec.latencyMinutes)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 max-w-full">
          <button
            type="button"
            onClick={() => onSetReminder('circadianBedtimeWindow', !reminderOn)}
            aria-pressed={reminderOn}
            className="px-3 py-2 rounded-control bg-white text-brand-2 text-[11px] font-bold uppercase tracking-wider hover:bg-white/90 inline-flex items-center gap-1.5"
          >
            <Icon name={reminderOn ? 'notifications_active' : 'notifications'} className="text-[16px]" />
            {reminderOn ? t.remindOn : t.remindMe}
          </button>
          <button
            type="button"
            onClick={handleCalendar}
            className="px-3 py-2 rounded-control border border-white/70 text-[11px] font-bold uppercase tracking-wider hover:bg-white/10 inline-flex items-center gap-1.5"
          >
            <Icon name="event" className="text-[16px]" />
            {t.addCalendar}
          </button>
        </div>
      </div>
      <p className="text-[11px] text-muted">
        {permission === 'denied' ? `${t.remindBlocked} ` : ''}
        {t.reminderHint}
      </p>
    </Card>
  );

  const tipsCard = (
    <Card className="p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3 mb-4">
          <h2 className="font-sans text-lg font-bold text-ink">{t.tipsTitle}</h2>
          <DoctorSariCartoon className="h-20 w-auto -my-4 shrink-0" />
        </div>
        <ul className="space-y-3">
          {t.tips.map((tip) => (
            <li
              key={tip.title}
              className="group p-4 rounded-xl bg-soft border border-transparent border-l-bio-2 border-l-2 space-y-1 transition-[border-color,translate] hover:border-line-strong motion-safe:hover:translate-x-0.5"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-bio-2/15 text-bio">
                  <Icon name={tip.icon} className="text-[17px]" />
                </span>
                <h3 className="text-xs font-bold text-ink uppercase">{tip.title}</h3>
              </div>
              <p className="text-xs text-muted leading-relaxed">{tip.body}</p>
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={() => onNavigate('kalkulator-siklus')}
        className="group pt-6 mt-4 border-t border-line w-full flex items-center justify-between text-xs uppercase tracking-wider text-brand font-bold"
      >
        <span className="group-hover:underline">{t.learnMore}</span>
        <Icon name="arrow_forward" className="text-[16px] transition-[translate] motion-safe:group-hover:translate-x-1" />
      </button>
    </Card>
  );

  return (
    <div className="flex flex-col w-full pb-16 motion-safe:animate-page">
      <PageHeader icon="space_dashboard" trail={['LelapTrack', t.trail]} status={<StorageChip status={storage} />} />

      <div className="max-w-[1440px] mx-auto w-full px-4 md:px-8 lg:px-12 py-6 sm:py-8 space-y-6 lg:space-y-8">
        {/* Hero bento: greeting + ring, live countdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
          <Card as="section" className="beam lg:col-span-8 relative overflow-hidden p-6 sm:p-8 motion-safe:animate-rise" aria-labelledby="dashboard-title">
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-bio-2/20 blur-3xl motion-safe:animate-aura-drift"></div>
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 right-0 h-72 w-96 rounded-full bg-circadian/20 blur-3xl motion-safe:animate-aura-drift [animation-delay:-9s]"></div>
            <div className="relative flex flex-col-reverse md:flex-row md:items-center gap-6 md:gap-8">
              <div className="flex-1 min-w-0 space-y-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-soft/80 px-2.5 py-1 border border-line font-sans text-[11px] uppercase tracking-widest text-muted font-semibold">
                  <Icon name="calendar_month" className="text-[14px] text-bio" />
                  {t.week(formatDate(weekStart, lang, 'short'), formatDate(today, lang, 'short'))}
                </span>
                <h1 id="dashboard-title" className="font-display text-3xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.1] text-shimmer break-words">
                  {t.welcome(user.displayName)}
                </h1>
                <p className="font-sans text-sm text-muted max-w-2xl leading-relaxed">
                  {t.intro(s.count, formatDuration(s.avgDurationMin, lang))}
                </p>
                {logs.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <Button variant="primary" icon="add_circle" onClick={() => onOpenLog()}>
                      {t.addJournal}
                    </Button>
                    <Button icon="calculate" onClick={() => onNavigate('kalkulator-siklus')}>
                      {t.openCalculator}
                    </Button>
                    <Button variant="ghost" icon="print" onClick={handlePrint}>
                      {t.printReport}
                    </Button>
                  </div>
                )}
              </div>
              <div className="shrink-0 self-center">
                {logs.length > 0 ? (
                  <BiometricRing value={ringPct / 100} label={s.count ? t.ringLabel(ringPct, formatDuration(s.avgDurationMin, lang)) : t.ringEmpty}>
                    <span className="font-display text-4xl font-extrabold text-ink tabular-nums leading-none">{s.count ? `${ringPct}%` : '—'}</span>
                    <span className="mt-1 text-[11px] uppercase tracking-wider font-semibold text-muted">{t.ringOf}</span>
                    <span className="mt-1 text-xs font-semibold text-bio tabular-nums">{s.count ? formatDuration(s.avgDurationMin, lang) : ''}</span>
                  </BiometricRing>
                ) : (
                  <NurseCartoon className="h-40 sm:h-44 w-auto motion-safe:animate-float" />
                )}
              </div>
            </div>
          </Card>

          <Card as="section" className="lg:col-span-4 relative overflow-hidden p-6 flex flex-col gap-4 motion-safe:animate-rise [animation-delay:90ms]" aria-labelledby="dashboard-target">
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-circadian/20 blur-3xl"></div>
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <h2 id="dashboard-target" className="font-sans text-[11px] text-muted uppercase tracking-wider font-semibold">
                  {t.target}
                </h2>
                <div className="flex items-baseline gap-2 mt-2 flex-wrap">
                  <span className="font-display text-4xl font-extrabold text-ink tabular-nums">
                    {formatNumber(user.targetSleepHours, lang)} {c.hoursShort}
                  </span>
                  <span className="font-sans text-xs text-muted font-medium">{t.targetCycles(targetCycles)}</span>
                </div>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-bio-2 to-circadian text-white shadow-[0_0_24px_-6px_var(--lt-bio-2)]">
                <Icon name="nightlight" filled className="text-[22px]" />
              </span>
            </div>
            <div className="relative rounded-2xl bg-soft/70 border border-line p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted">{t.suggestedBed}</span>
                <span className="font-bold text-ink font-mono">
                  {rec.bedtime} {tzLabel}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] font-semibold">
                <span className="text-bio uppercase tracking-wider">{t.phase[phase]}</span>
                <span className="text-muted tabular-nums">
                  {phase === 'sleep' ? t.countdownSleep(rec.wakeTime) : t.countdown(formatDuration(untilBed, lang))}
                </span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-soft-2 overflow-hidden" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-linear-to-r from-bio-2 to-circadian transition-[width] duration-700"
                  style={{ width: `${towardBed * 100}%` }}
                ></div>
              </div>
              <p className="mt-2 text-[11px] text-subtle">{t.liveTitle}</p>
            </div>
          </Card>
        </div>

        {hasSample && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-warn-bg border border-warn/40 text-sm text-ink">
            <span className="flex items-center gap-2">
              <Icon name="science" className="text-warn" />
              {c.sampleBanner}
            </span>
            <Button size="sm" variant="secondary" icon="delete_sweep" onClick={onRemoveSample}>
              {c.removeSample}
            </Button>
          </div>
        )}

        <Marquee label={t.tickerLabel} ariaLabel={t.tickerAria} items={t.ticker} pauseLabel={t.tickerPause} playLabel={t.tickerPlay} />

        {logs.length === 0 ? (
          <>
            <div className="reveal">
              <EmptyState
                icon="bedtime"
                art={<SleepClinicScene className="w-full h-auto" />}
                title={t.emptyTitle}
                body={t.emptyBody}
                actions={
                  <>
                    <Button variant="primary" icon="add_circle" onClick={() => onOpenLog()}>
                      {t.firstEntry}
                    </Button>
                    <Button icon="science" onClick={onLoadSample}>
                      {t.loadSample}
                    </Button>
                  </>
                }
              />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 reveal">{tonightCard}</div>
              <div className="lg:col-span-5 reveal">{tipsCard}</div>
            </div>
          </>
        ) : (
          <>
            {/* Metric cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
              <div className="reveal">
              <StatCard
                label={t.consistency}
                aside={<span className="text-[11px] text-muted">{t.last7}</span>}
                value={
                  s.consistency !== null ? (
                    <span className="flex items-baseline gap-3 flex-wrap">
                      {s.consistency}
                      <span className="text-lg text-subtle">/100</span>
                      {consistencyDelta !== null && consistencyDelta !== 0 && (
                        <Badge tone={consistencyDelta > 0 ? 'ok' : 'warn'}>
                          <Icon name={consistencyDelta > 0 ? 'trending_up' : 'trending_down'} className="text-[14px]" />
                          {t.vsPrev(`${consistencyDelta > 0 ? '+' : ''}${consistencyDelta}`)}
                        </Badge>
                      )}
                    </span>
                  ) : (
                    <span className="text-2xl text-subtle">—</span>
                  )
                }
                footer={
                  <>
                    <p className="text-[10px] uppercase text-subtle mb-2">{t.dailyDuration}</p>
                    <div className="h-20 flex items-end justify-between gap-1.5">
                      {days.map((d, i) => (
                        <div key={d.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                          <div
                            className={`w-full rounded-t-md origin-bottom motion-safe:animate-[lt-grow_0.7s_cubic-bezier(0.22,1,0.36,1)_both] ${
                              d.entry ? (d.entry.isOptimal ? 'bg-linear-to-t from-brand-2 to-circadian' : 'bg-brand-3/70') : 'border border-dashed border-line-strong'
                            }`}
                            style={{ height: d.entry ? `${Math.max(8, d.percent)}%` : '8%', animationDelay: `${i * 60}ms` }}
                            title={
                              d.entry
                                ? `${formatDate(d.date, lang, 'dayMonth')}: ${formatDuration(d.entry.durationMinutes, lang)}`
                                : `${formatDate(d.date, lang, 'dayMonth')}: ${t.noEntry}`
                            }
                          ></div>
                          <span className={`text-[10px] ${d.date === today ? 'font-bold text-brand' : 'text-subtle'}`}>{d.label}</span>
                        </div>
                      ))}
                    </div>
                  </>
                }
              >
                <p className="text-xs text-muted">
                  {s.consistency !== null ? t.consistencyNote(s.bedtimeSdMin, s.wakeSdMin) : c.needTwoEntries}
                </p>
              </StatCard>
              </div>

              <div className="reveal">
              <StatCard
                label={t.avgDuration}
                accent="bg-brand-3"
                value={s.count ? formatDuration(s.avgDurationMin, lang) : <span className="text-2xl text-subtle">—</span>}
                footer={
                  <>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="text-muted uppercase">{t.avgCycles}</span>
                      <span className="font-bold text-ink">{s.count ? c.cycles(formatNumber(s.avgCycles, lang)) : '—'}</span>
                    </div>
                    <div className="flex gap-1.5 h-3" aria-hidden="true">
                      {Array.from({ length: targetCycles }, (_, i) => (
                        <div key={i} className="flex-1 rounded-full bg-line relative overflow-hidden">
                          <div
                            className="absolute inset-y-0 left-0 rounded-full bg-linear-to-r from-bio-2 to-circadian"
                            style={{ width: `${Math.max(0, Math.min(1, s.avgCycles - i)) * 100}%` }}
                          ></div>
                        </div>
                      ))}
                    </div>
                  </>
                }
              >
                {s.count > 0 && (
                  <p className="text-xs text-muted">
                    {t.ofTarget(formatNumber(s.targetPercent, lang), formatNumber(user.targetSleepHours, lang))}
                  </p>
                )}
              </StatCard>
              </div>

              <div className="reveal md:col-span-2 lg:col-span-1">
              <StatCard
                label={t.quality}
                accent="bg-ok"
                aside={s.count ? <Badge tone="ok">{c.quality[qualityLevel(s.avgFreshness)]}</Badge> : undefined}
                value={
                  s.count ? (
                    <span className="flex items-baseline gap-2">
                      {formatNumber(s.avgFreshness, lang)}
                      <span className="text-lg text-subtle">/ 5</span>
                    </span>
                  ) : (
                    <span className="text-2xl text-subtle">—</span>
                  )
                }
                footer={
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border-r border-line pr-2">
                      <span className="text-[11px] text-subtle uppercase block">{t.latency}</span>
                      <span className="text-base font-bold text-ink block">{s.count ? `${s.avgLatency} ${c.minutes}` : '—'}</span>
                      {s.count > 0 && (
                        <span className={`text-[11px] ${s.avgLatency < 20 ? 'text-ok' : 'text-warn'}`}>
                          {s.avgLatency < 20 ? t.latencyIdeal : t.latencyHigh}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-[11px] text-subtle uppercase block">{t.debt}</span>
                      <span className="text-base font-bold text-ink block">
                        {s.count ? `${s.sleepDebtMin > 0 ? '+' : ''}${formatDuration(s.sleepDebtMin, lang)}` : '—'}
                      </span>
                      {s.count > 0 && (
                        <span className={`text-[11px] ${s.sleepDebtMin >= -30 ? 'text-ok' : 'text-warn'}`}>
                          {s.sleepDebtMin >= 0 ? t.debtOk : s.sleepDebtMin >= -30 ? t.debtNear : t.debtLow}
                        </span>
                      )}
                    </div>
                  </div>
                }
              >
                <div className="flex items-center gap-0.5 text-streak-2" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Icon
                      key={i}
                      name={s.avgFreshness >= i - 0.25 ? 'star' : s.avgFreshness >= i - 0.75 ? 'star_half' : 'star'}
                      filled={s.avgFreshness >= i - 0.25}
                      className={`text-[20px] ${s.avgFreshness < i - 0.75 ? 'opacity-30' : ''}`}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted">{t.freshnessNote}</p>
              </StatCard>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Latest entry */}
              {latest && (
                <div className="lg:col-span-7 reveal">
                  <Card className="h-full overflow-hidden">
                    <div className="p-6 border-b border-line flex flex-wrap items-center justify-between gap-4 bg-soft/40">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-linear-to-br from-brand-2 to-circadian text-white shadow-[0_10px_24px_-12px_var(--lt-circadian)]">
                          <Icon name="bedtime" className="text-[24px]" />
                        </div>
                        <div>
                          <h2 className="font-sans text-base sm:text-lg font-bold text-ink">{t.latest}</h2>
                          <p className="text-xs text-muted">{formatDate(latest.date, lang, 'long')}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge tone={latest.isOptimal ? 'ok' : 'warn'}>{latest.isOptimal ? c.optimal : c.partial}</Badge>
                        <Button size="sm" icon="edit_note" onClick={() => onOpenLog(latest)}>
                          {c.edit}
                        </Button>
                      </div>
                    </div>

                    <dl className="grid grid-cols-2 border-b border-line">
                      <div className="p-5 sm:p-6 space-y-2 border-r border-b border-line">
                        <dt className="text-xs uppercase tracking-wider font-semibold text-subtle">{t.bedtime}</dt>
                        <dd className="font-display text-2xl font-bold text-ink tabular-nums">
                          {latest.bedtime} <span className="text-xs font-medium text-muted">{tzLabel}</span>
                        </dd>
                        <dd className="text-xs text-muted">{t.latencyShort(latest.latencyMinutes)}</dd>
                      </div>
                      <div className="p-5 sm:p-6 space-y-2 border-b border-line">
                        <dt className="text-xs uppercase tracking-wider font-semibold text-subtle">{t.wakeTime}</dt>
                        <dd className="font-display text-2xl font-bold text-ink tabular-nums">
                          {latest.wakeTime} <span className="text-xs font-medium text-muted">{tzLabel}</span>
                        </dd>
                      </div>
                      <div className="p-5 sm:p-6 space-y-2 border-r border-line">
                        <dt className="text-xs uppercase tracking-wider font-semibold text-subtle">{t.duration}</dt>
                        <dd className="font-display text-2xl font-bold text-ink">{formatDuration(latest.durationMinutes, lang)}</dd>
                        <dd className={`text-xs font-semibold ${latest.isOptimal ? 'text-brand' : 'text-warn'}`}>
                          {cycleLabel(latest.cyclesCount, latest.cleanSleepMinutes, lang)}
                        </dd>
                      </div>
                      <div className="p-5 sm:p-6 space-y-2">
                        <dt className="text-xs uppercase tracking-wider font-semibold text-subtle">{t.freshness}</dt>
                        <dd className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-2xl font-bold text-ink">{latest.freshnessScore} / 5</span>
                          <Badge tone="ok">{c.freshness[latest.freshnessScore]?.title}</Badge>
                        </dd>
                      </div>
                    </dl>

                    <div className="p-6 bg-soft/30">
                      <h3 className="text-xs uppercase tracking-wider text-subtle font-bold mb-4">{t.hygieneTitle}</h3>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[
                          { ok: latest.hygieneFactors.caffeineLimit, icon: 'coffee', text: latest.hygieneFactors.caffeineLimit ? t.caffeineYes : t.caffeineNo },
                          { ok: latest.hygieneFactors.screenOffMinutes >= 30, icon: 'phonelink_off', text: t.screen(latest.hygieneFactors.screenOffMinutes) },
                          { ok: !latest.hygieneFactors.physicalActivity, icon: 'fitness_center', text: latest.hygieneFactors.physicalActivity ? t.exerciseYes : t.exerciseNo },
                          { ok: latest.hygieneFactors.coolDarkRoom, icon: 'ac_unit', text: latest.hygieneFactors.coolDarkRoom ? t.roomYes : t.roomNo },
                        ].map((h) => (
                          <li key={h.icon} className="flex items-start gap-3 p-3 rounded-xl bg-card border border-line">
                            <Icon name={h.ok ? 'check_circle' : 'cancel'} className={`text-[18px] ${h.ok ? 'text-ok' : 'text-warn'}`} />
                            <span className="text-xs text-ink">{h.text}</span>
                          </li>
                        ))}
                      </ul>
                      {latest.subjectiveNotes && (
                        <p className="mt-4 text-xs text-muted">
                          <strong className="text-ink">{t.notes}:</strong> {latest.subjectiveNotes}
                        </p>
                      )}
                    </div>
                  </Card>
                </div>
              )}
              <div className={`${latest ? 'lg:col-span-5' : 'lg:col-span-12'} reveal`}>{tonightCard}</div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Recent entries */}
              <div className="lg:col-span-8 reveal">
                <Card className="h-full overflow-hidden">
                  <div className="p-6 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h2 className="font-sans text-lg font-bold text-ink">{t.recent}</h2>
                      <p className="text-xs text-muted">{t.recentDesc}</p>
                    </div>
                    <Button size="sm" onClick={() => onNavigate('histori')}>
                      {t.viewAll}
                    </Button>
                  </div>
                  <div className="md:overflow-x-auto">
                    <table role="table" className="rtable w-full text-left border-collapse">
                      <thead role="rowgroup">
                        <tr role="row" className="bg-soft border-b border-line text-xs uppercase tracking-wider text-subtle">
                          <th role="columnheader" scope="col" className="py-3 px-6">{t.colDate}</th>
                          <th role="columnheader" scope="col" className="py-3 px-6">{t.colBed}</th>
                          <th role="columnheader" scope="col" className="py-3 px-6">{t.colWake}</th>
                          <th role="columnheader" scope="col" className="py-3 px-6">{t.colDuration}</th>
                          <th role="columnheader" scope="col" className="py-3 px-6">{t.colCycles}</th>
                          <th role="columnheader" scope="col" className="py-3 px-6">{t.colFresh}</th>
                          <th role="columnheader" scope="col" className="py-3 px-6 text-right">{t.colStatus}</th>
                        </tr>
                      </thead>
                      <tbody role="rowgroup" className="divide-y divide-line text-xs">
                        {logs.slice(0, 5).map((entry) => (
                          <tr role="row" key={entry.id} className="hover:bg-soft/50 transition-colors">
                            <td role="cell" data-label={t.colDate} className="rtable-title py-4 px-6 font-semibold text-ink whitespace-nowrap">{formatDate(entry.date, lang, 'medium')}</td>
                            <td role="cell" data-label={t.colBed} className="py-4 px-6 text-muted font-mono">{entry.bedtime}</td>
                            <td role="cell" data-label={t.colWake} className="py-4 px-6 text-muted font-mono">{entry.wakeTime}</td>
                            <td role="cell" data-label={t.colDuration} className="py-4 px-6 font-bold text-ink">{formatDuration(entry.durationMinutes, lang)}</td>
                            <td role="cell" data-label={t.colCycles} className="py-4 px-6 text-muted">{cycleLabel(entry.cyclesCount, entry.cleanSleepMinutes, lang)}</td>
                            <td role="cell" data-label={t.colFresh} className="py-4 px-6 text-ink">
                              {entry.freshnessScore}/5 · {c.freshness[entry.freshnessScore]?.title}
                            </td>
                            <td role="cell" data-label={t.colStatus} className="py-4 px-6 text-right">
                              <Badge tone={entry.isOptimal ? 'brand' : 'warn'}>{entry.isOptimal ? c.optimal : c.partial}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
              <div className="lg:col-span-4 reveal">{tipsCard}</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};


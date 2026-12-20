import React, { useState } from 'react';
import { ActiveTab, ActivityEntry, ActivityKind, SleepLogEntry, TriggerToast, UserProfile } from '../../types/index.ts';
import { Dict, formatDate, formatDuration, formatNumber, useLocale } from '../../i18n/context.tsx';
import { common, cycleLabel } from '../../i18n/common.ts';
import { addDays, cyclesForTarget, recommendedSchedule } from '../../lib/insights.ts';
import { buildWeeklyReportHtml, printHtml } from '../../lib/report.ts';
import { isSampleEntry } from '../../lib/entries.ts';
import { buildIcsEvent } from '../../lib/ics.ts';
import { downloadFile } from '../../lib/backup.ts';
import { clockInTimezone } from '../../lib/timezone.ts';
import type { ReminderPermission } from '../../lib/reminders.ts';
import type { ReminderKind } from '../../App.tsx';
import { StorageChip, type StorageStatus } from '../StorageChip.tsx';
import { Badge, Button, Card, EmptyState, Icon, PageHeader } from '../ui.tsx';
import { SkyBody } from '../illustrations/SkyBody.tsx';
import { SleepClinicScene } from '../illustrations/HealthIllustrations.tsx';
import { SleepRecapCard, SleepTypeBadge } from '../dashboard/SleepRecapCard.tsx';
import { circadianPhase } from '../profile/ProfileHero.tsx';
import { Marquee } from '../Marquee.tsx';
import { GuidedTour, QuickActivity, StartChecklist, TargetHelp, TourButton } from '../dashboard/DashboardGuide.tsx';
import { minutesNowInTimezone } from '../../lib/timezone.ts';

const id = {
  trail: 'Ringkasan',
  welcome: (name: string) => (name ? `Selamat datang kembali, ${name}` : 'Selamat datang di LelapTrack'),
  targetCycles: (n: number) => `≈ ${n} siklus 90 menit`,
  addJournal: 'Tambah jurnal',
  openCalculator: 'Kalkulator siklus',
  printReport: 'Cetak / simpan laporan PDF',
  emptyTitle: 'Mulai jurnal tidur Anda',
  emptyBody:
    'Catat jam tidur, jam bangun, dan rasa segar Anda setiap pagi. LelapTrack akan menghitung siklus, konsistensi, dan pola kebiasaan dari data Anda sendiri.',
  firstEntry: 'Catat tidur pertama',
  loadSample: 'Coba dengan data contoh',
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
  lastNight: 'Semalam',
  lastNightMissing: 'Belum dicatat',
  lastNightAsk: 'Tidur semalam belum dicatat. Catat sekarang selagi masih ingat, supaya rekap dan rekomendasimu tetap akurat.',
  logLastNight: 'Catat tidur semalam',
  lastLogged: (d: string) => `Catatan terakhir: ${d}`,
  vsTarget: 'Dari target',
  ofTargetShort: (h: string) => `target ${h} jam`,
  chipBed: 'Tidur',
  chipWake: 'Bangun',
  untilBed: 'Jam tidur dalam',
  tonightBody: (bed: string, wake: string, cycles: number, tz: string, latency: number) =>
    `Masuk tempat tidur pukul ${bed} ${tz}. Dengan latensi ${latency} menit, Anda mendapat ${cycles} siklus utuh dan bangun pukul ${wake} ${tz}.`,
  nowLabel: (time: string) => `Sekarang ${time}`,
  remindOn: 'Pengingat aktif',
  remindMe: 'Ingatkan 45 menit sebelumnya',
  addCalendar: 'Tambah ke kalender',
  calendarTitle: 'Waktunya tidur (LelapTrack)',
  calendarBody: (wake: string, cycles: number) => `Tidur sekarang untuk ${cycles} siklus utuh dan bangun pukul ${wake}.`,
  reminderHint: 'Pengingat browser hanya muncul selama LelapTrack terbuka. Kalender bekerja meski aplikasi ditutup.',
  remindBlocked: 'Notifikasi diblokir di browser ini.',
  colBed: 'Tidur',
  liveTitle: 'Menuju jam tidur',
  phase: { sleep: 'Waktunya tidur', winddown: 'Bersiap tidur', morning: 'Fase bangun', active: 'Fase aktif' },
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
    welcome: (name) => (name ? `Welcome back, ${name}` : 'Welcome to LelapTrack'),
    targetCycles: (n) => `≈ ${n} 90-minute cycles`,
    addJournal: 'Add journal',
    openCalculator: 'Cycle calculator',
    printReport: 'Print / save PDF report',
    emptyTitle: 'Start your sleep journal',
    emptyBody:
      'Log your bedtime, wake time and how refreshed you feel each morning. LelapTrack computes cycles, consistency and habit patterns from your own data.',
    firstEntry: 'Log your first night',
    loadSample: 'Try it with sample data',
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
    lastNight: 'Last night',
    lastNightMissing: 'Not logged yet',
    lastNightAsk: "Last night isn't logged yet. Log it now while you still remember, so your recap and suggestions stay accurate.",
    logLastNight: 'Log last night',
    lastLogged: (d) => `Last entry: ${d}`,
    vsTarget: 'Of target',
    ofTargetShort: (h) => `target ${h} h`,
    chipBed: 'Bed',
    chipWake: 'Wake',
    untilBed: 'Bedtime in',
    tonightBody: (bed, wake, cycles, tz, latency) =>
      `Get into bed at ${bed} ${tz}. With ${latency} minutes to fall asleep you get ${cycles} complete cycles and wake at ${wake} ${tz}.`,
    nowLabel: (time) => `Now ${time}`,
    remindOn: 'Reminder on',
    remindMe: 'Remind me 45 min before',
    addCalendar: 'Add to calendar',
    calendarTitle: 'Bedtime (LelapTrack)',
    calendarBody: (wake, cycles) => `Go to sleep now for ${cycles} complete cycles and wake at ${wake}.`,
    reminderHint: 'Browser reminders only appear while LelapTrack is open. Calendar events work even when it is closed.',
    remindBlocked: 'Notifications are blocked in this browser.',
    colBed: 'Bed',
    liveTitle: 'Toward bedtime',
    phase: { sleep: 'Sleep time', winddown: 'Wind down', morning: 'Wake phase', active: 'Active phase' },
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
  /** Quick activities logged today, newest first. */
  todayActivities: ActivityEntry[];
  /** Whether any quick activity was ever logged on this device. */
  hasActivity: boolean;
  signedIn: boolean;
  onLogActivity: (kind: ActivityKind) => void;
  onRemoveActivity: (id: string) => void;
  /** First-steps checklist: whether the profile was set up and whether the guide was hidden. */
  profileSet: boolean;
  guideHidden: boolean;
  onHideGuide: () => void;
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
  todayActivities,
  hasActivity,
  signedIn,
  onLogActivity,
  onRemoveActivity,
  profileSet,
  guideHidden,
  onHideGuide,
}) => {
  const { lang, tzLabel, timezone } = useLocale();
  const [touring, setTouring] = useState(false);
  const t = TEXT[lang];
  const c = common[lang];

  const rec = recommendedSchedule(user.wakeTimeAnchor, user.targetSleepHours);
  const latest = logs[0];
  const targetCycles = cyclesForTarget(user.targetSleepHours);
  const reminderOn = user.notifications.circadianBedtimeWindow && permission === 'granted';

  const nowClock = clockInTimezone(timezone, now);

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
  const firstSteps = {
    profile: profileSet,
    activity: hasActivity,
    journal: logs.some((l) => !isSampleEntry(l)),
  };
  const showChecklist = !guideHidden && !(firstSteps.profile && firstSteps.activity && firstSteps.journal);

  const lastNightLog = latest && latest.date >= addDays(today, -1) ? latest : null;
  const habits = lastNightLog
    ? [
        { ok: lastNightLog.hygieneFactors.caffeineLimit, icon: 'coffee', text: lastNightLog.hygieneFactors.caffeineLimit ? t.caffeineYes : t.caffeineNo },
        { ok: lastNightLog.hygieneFactors.screenOffMinutes >= 30, icon: 'phonelink_off', text: t.screen(lastNightLog.hygieneFactors.screenOffMinutes) },
        { ok: !lastNightLog.hygieneFactors.physicalActivity, icon: 'fitness_center', text: lastNightLog.hygieneFactors.physicalActivity ? t.exerciseYes : t.exerciseNo },
        { ok: lastNightLog.hygieneFactors.coolDarkRoom, icon: 'ac_unit', text: lastNightLog.hygieneFactors.coolDarkRoom ? t.roomYes : t.roomNo },
      ]
    : [];

  const lastNightCard = (
    <Card as="section" className="h-full overflow-hidden flex flex-col" aria-labelledby="last-night-title">
      <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-soft/40">
        <div className="flex items-center gap-3">
          <span className="p-2.5 rounded-xl bg-linear-to-br from-brand-2 to-circadian text-white shadow-[0_10px_24px_-12px_var(--lt-circadian)]">
            <Icon name="bedtime" className="text-[22px]" />
          </span>
          <div>
            <h2 id="last-night-title" className="font-display text-lg font-bold text-ink">{t.lastNight}</h2>
            <p className="text-xs text-muted">{lastNightLog ? formatDate(lastNightLog.date, lang, 'long') : t.lastNightMissing}</p>
          </div>
        </div>
        {lastNightLog && (
          <div className="flex items-center gap-2">
            <Badge tone={lastNightLog.isOptimal ? 'ok' : 'warn'}>{lastNightLog.isOptimal ? c.optimal : c.partial}</Badge>
            <Button size="sm" icon="edit_note" onClick={() => onOpenLog(lastNightLog)}>
              {c.edit}
            </Button>
          </div>
        )}
      </div>
      {lastNightLog ? (
        <>
          <dl className="grid grid-cols-2 gap-px bg-line border-b border-line">
            {[
              { k: t.colBed, v: `${lastNightLog.bedtime} – ${lastNightLog.wakeTime}`, sub: t.latencyShort(lastNightLog.latencyMinutes) },
              { k: t.duration, v: formatDuration(lastNightLog.durationMinutes, lang), sub: cycleLabel(lastNightLog.cyclesCount, lastNightLog.cleanSleepMinutes, lang) },
              { k: t.freshness, v: `${lastNightLog.freshnessScore} / 5`, sub: c.freshness[lastNightLog.freshnessScore]?.title ?? '' },
              { k: t.vsTarget, v: `${Math.round((lastNightLog.durationMinutes / (user.targetSleepHours * 60)) * 100)}%`, sub: t.ofTargetShort(formatNumber(user.targetSleepHours, lang)) },
            ].map((m) => (
              <div key={m.k} className="bg-card p-4 sm:p-5">
                <dt className="text-[11px] uppercase tracking-wider font-semibold text-subtle">{m.k}</dt>
                <dd className="mt-1 font-display text-xl sm:text-2xl font-bold text-ink tabular-nums">{m.v}</dd>
                <dd className="text-xs text-muted">{m.sub}</dd>
              </div>
            ))}
          </dl>
          <div className="p-5 sm:p-6 flex-1">
            <h3 className="text-xs uppercase tracking-wider text-subtle font-bold mb-3">{t.hygieneTitle}</h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {habits.map((h) => (
                <li key={h.icon} className="flex items-start gap-2 text-xs text-ink">
                  <Icon name={h.ok ? 'check_circle' : 'cancel'} className={`text-[17px] ${h.ok ? 'text-ok' : 'text-warn'}`} />
                  {h.text}
                </li>
              ))}
            </ul>
            {lastNightLog.subjectiveNotes && (
              <p className="mt-3 text-xs text-muted break-words">
                <strong className="text-ink">{t.notes}:</strong> {lastNightLog.subjectiveNotes}
              </p>
            )}
          </div>
        </>
      ) : (
        <div className="p-6 flex-1 flex flex-col items-start justify-center gap-4">
          <p className="text-sm text-muted leading-relaxed max-w-md">{t.lastNightAsk}</p>
          <Button variant="primary" icon="add_circle" onClick={() => onOpenLog()}>
            {t.logLastNight}
          </Button>
          {latest && <p className="text-xs text-subtle">{t.lastLogged(formatDate(latest.date, lang, 'medium'))}</p>}
        </div>
      )}
    </Card>
  );

  return (
    <div className="flex flex-col w-full pb-16 motion-safe:animate-page">
      <PageHeader icon="space_dashboard" trail={['LelapTrack', t.trail]} status={<StorageChip status={storage} />} />

      <div className="max-w-[1440px] mx-auto w-full px-4 md:px-8 lg:px-12 py-6 sm:py-8 space-y-6 lg:space-y-8">
        {/* Tonight: greeting, suggested schedule, countdown and reminder in one card. */}
        <Card as="section" className="beam relative overflow-hidden p-6 sm:p-8 motion-safe:animate-rise" aria-labelledby="dashboard-title">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-bio-2/20 blur-3xl motion-safe:animate-aura-drift"></div>
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 right-0 h-72 w-96 rounded-full bg-circadian/20 blur-3xl motion-safe:animate-aura-drift [animation-delay:-9s]"></div>
          <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-center">
            <div className="relative min-w-0 space-y-3">
              {/* The moon (the sun in light mode) that flies here after signing in. */}
              <SkyBody className="lt-keep pointer-events-none absolute right-0 -top-2 w-12 sm:w-16" />
              <span className="inline-flex items-center gap-2 rounded-full bg-soft/80 px-2.5 py-1 border border-line font-sans text-[11px] uppercase tracking-widest text-muted font-semibold">
                <Icon name="calendar_month" className="text-[14px] text-bio" />
                {formatDate(today, lang, 'long')}
              </span>
              <h1 id="dashboard-title" className="pr-14 font-display text-3xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.1] text-shimmer break-words">
                {t.welcome(user.displayName)}
              </h1>
              <p className="font-sans text-sm text-muted max-w-2xl leading-relaxed">
                {t.tonightBody(rec.bedtime, rec.wakeTime, rec.cycles, tzLabel, rec.latencyMinutes)}
              </p>
              <SleepTypeBadge logs={logs} targetHours={user.targetSleepHours} today={today} onOpenLog={() => onOpenLog()} />
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { icon: 'bedtime', text: `${t.chipBed} ${rec.bedtime}` },
                  { icon: 'wb_sunny', text: `${t.chipWake} ${rec.wakeTime}` },
                  { icon: 'cycle', text: t.targetCycles(targetCycles) },
                ].map((chip) => (
                  <span key={chip.icon} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card/70 px-3 py-1 text-xs font-semibold text-ink tabular-nums">
                    <Icon name={chip.icon} className="text-[15px] text-bio" />
                    {chip.text}
                  </span>
                ))}
                <TargetHelp
                  hours={formatNumber(user.targetSleepHours, lang)}
                  cycles={targetCycles}
                  wake={`${rec.wakeTime} ${tzLabel}`}
                  latency={rec.latencyMinutes}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <Button variant="primary" icon="add_circle" onClick={() => onOpenLog()}>
                  {t.addJournal}
                </Button>
                <Button icon="calculate" onClick={() => onNavigate('kalkulator-siklus')}>
                  {t.openCalculator}
                </Button>
                {logs.length > 0 && (
                  <Button variant="ghost" icon="print" onClick={handlePrint}>
                    {t.printReport}
                  </Button>
                )}
                <TourButton onClick={() => setTouring(true)} />
              </div>
            </div>

            <div data-tour="target" className="relative rounded-2xl border border-line bg-soft/70 p-5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                <span className="text-bio uppercase tracking-wider">{t.phase[phase]}</span>
                <span className="font-mono text-muted">{t.nowLabel(`${nowClock} ${tzLabel}`)}</span>
              </div>
              <p className="mt-3 text-xs text-muted">{phase === 'sleep' ? t.liveTitle : t.untilBed}</p>
              <p className="font-display text-4xl font-extrabold text-ink tabular-nums leading-tight">
                {phase === 'sleep' ? t.countdownSleep(rec.wakeTime) : formatDuration(untilBed, lang)}
              </p>
              <div className="mt-3 h-2 rounded-full bg-soft-2 overflow-hidden" aria-hidden="true">
                <div className="h-full rounded-full bg-linear-to-r from-bio-2 to-circadian transition-[width] duration-700" style={{ width: `${towardBed * 100}%` }}></div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={reminderOn ? 'secondary' : 'primary'}
                  icon={reminderOn ? 'notifications_active' : 'notifications'}
                  aria-pressed={reminderOn}
                  onClick={() => onSetReminder('circadianBedtimeWindow', !reminderOn)}
                >
                  {reminderOn ? t.remindOn : t.remindMe}
                </Button>
                <Button size="sm" variant="ghost" icon="event" onClick={handleCalendar}>
                  {t.addCalendar}
                </Button>
              </div>
              <p className="mt-3 text-[11px] text-subtle">
                {permission === 'denied' ? `${t.remindBlocked} ` : ''}
                {t.reminderHint}
              </p>
            </div>
          </div>
        </Card>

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

        {showChecklist && (
          <StartChecklist done={firstSteps} onNavigate={onNavigate} onOpenLog={() => onOpenLog()} onDismiss={onHideGuide} />
        )}

        {logs.length === 0 ? (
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
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 lg:items-start">
            <div className="lg:col-span-5 reveal">{lastNightCard}</div>
            <div className="lg:col-span-7 reveal">
              <SleepRecapCard
                logs={logs}
                targetHours={user.targetSleepHours}
                today={today}
                bedtime={rec.bedtime}
                cycles={rec.cycles}
                onNavigate={onNavigate}
                onOpenLog={() => onOpenLog()}
                onRemind={() => onSetReminder('circadianBedtimeWindow', true)}
              />
            </div>
          </div>
        )}

        <QuickActivity
          today={todayActivities}
          signedIn={signedIn}
          onLog={onLogActivity}
          onRemove={onRemoveActivity}
          onNavigate={onNavigate}
        />
        {touring && <GuidedTour onClose={() => setTouring(false)} />}
      </div>
    </div>
  );
};

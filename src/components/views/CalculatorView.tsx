import React, { useMemo, useState } from 'react';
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
import { Badge, Button, Card, Field, Icon, PageHeader, PageTitle, inputClass } from '../ui.tsx';
import { SleepingPatientCartoon } from '../illustrations/HealthIllustrations.tsx';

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

export const CalculatorView: React.FC<CalculatorViewProps> = ({ user, today, storage, onNavigate, onToast }) => {
  const { lang, tzLabel, timezone } = useLocale();
  const t = TEXT[lang];
  const c = common[lang];
  const [mode, setMode] = useState<'wake' | 'sleep'>('wake');
  const [time, setTime] = useState(user.wakeTimeAnchor);
  const [latency, setLatency] = useState(DEFAULT_LATENCY);
  const targetCycles = cyclesForTarget(user.targetSleepHours);

  const results = useMemo(() => {
    const m = parseTimeToMinutes(time);
    const h = Math.floor(m / 60);
    const min = m % 60;
    return mode === 'wake' ? calculateBedtimesForWakeTime(h, min, latency) : calculateWakeTimesForBedtime(h, min, latency);
  }, [mode, time, latency]);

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
        art={<SleepingPatientCartoon className="h-36 w-auto" />}
      />

      <div className="max-w-[1440px] mx-auto w-full px-4 md:px-8 lg:px-12 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <Card className="lg:col-span-4 lg:sticky lg:top-28 p-5 sm:p-6 space-y-6 motion-safe:animate-rise">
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

          <Field id="calc-time" label={`${mode === 'wake' ? t.wakeLabel : t.sleepLabel} (${tzLabel})`}>
            <input
              id="calc-time"
              type="time"
              value={time}
              onChange={(e) => e.target.value && setTime(e.target.value)}
              className={`${inputClass} h-14 text-2xl font-display font-bold tabular-nums`}
            />
          </Field>

          <div className="flex flex-wrap gap-2">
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

          <Field id="calc-latency" label={t.latency} hint={t.latencyHint}>
            <input
              id="calc-latency"
              type="number"
              min={0}
              max={90}
              value={latency}
              onChange={(e) => setLatency(Math.max(0, Math.min(90, parseInt(e.target.value, 10) || 0)))}
              className={inputClass}
              aria-describedby="calc-latency-hint"
            />
          </Field>

          <div className="p-4 rounded-2xl bg-soft border border-line text-xs text-muted space-y-2">
            <h2 className="font-bold text-ink uppercase tracking-wider flex items-center gap-2">
              <Icon name="function" className="text-[16px] text-brand" />
              {t.howTitle}
            </h2>
            <p className="font-mono text-[11px] text-ink">{mode === 'wake' ? t.howWake : t.howSleep}</p>
            <p className="leading-relaxed">{t.howNote}</p>
          </div>
        </Card>

        <section className="lg:col-span-8 space-y-4" aria-live="polite">
          <h2 className="font-display text-lg sm:text-xl font-bold text-ink flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-soft border border-line text-brand" aria-hidden="true">
              <Icon name={mode === 'wake' ? 'bedtime' : 'wb_twilight'} className="text-[18px]" />
            </span>
            {mode === 'wake' ? t.resultsWake(time, tzLabel) : t.resultsSleep(time, tzLabel)}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...results].reverse().map((rec) => {
              const highlighted = rec.cycles === targetCycles;
              const level = t.levels[rec.cycles];
              return (
                <Card
                  key={rec.cycles}
                  interactive
                  className={`reveal relative overflow-hidden p-5 sm:p-6 flex flex-col gap-3 ${highlighted ? 'beam border-brand-2/40' : ''}`}
                >
                  {highlighted && (
                    <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-circadian/15 blur-3xl"></div>
                  )}
                  <div className="relative flex items-center justify-between gap-2">
                    <Badge tone={rec.cycles === 3 ? 'danger' : rec.cycles === 4 ? 'warn' : 'brand'}>{level.tag}</Badge>
                    {highlighted && (
                      <Badge tone="ok">
                        <Icon name="star" filled className="text-[14px]" />
                        {t.recommended}
                      </Badge>
                    )}
                  </div>
                  <div className="relative">
                    <span className="text-[11px] uppercase tracking-wider text-subtle font-semibold">
                      {mode === 'wake' ? t.goToBed : t.wakeUp}
                    </span>
                    <div className="font-display text-4xl font-extrabold text-ink tabular-nums">
                      {rec.timeString} <span className="text-sm font-medium text-muted">{tzLabel}</span>
                    </div>
                  </div>
                  {/* time to fall asleep, then one segment per 90-minute cycle */}
                  <div className="relative flex items-center gap-1 h-2.5" aria-hidden="true">
                    {latency > 0 && <span className="h-full rounded-full bg-line-strong" style={{ flex: `${latency} 0 0` }}></span>}
                    {Array.from({ length: rec.cycles }, (_, i) => (
                      <span
                        key={i}
                        className="h-full rounded-full bg-linear-to-r from-bio-2 to-circadian"
                        style={{ flex: '90 0 0', opacity: 0.55 + ((i + 1) / rec.cycles) * 0.45 }}
                      ></span>
                    ))}
                  </div>
                  <p className="relative text-sm font-semibold text-brand">
                    {c.cycles(String(rec.cycles))} · {t.sleepFor(formatDuration(rec.totalDurationMinutes, lang))} (
                    {formatNumber(rec.durationHours, lang)} {c.hoursShort})
                  </p>
                  <p className="relative text-xs text-muted leading-relaxed flex-1">{level.body}</p>
                  <div className="relative flex flex-wrap gap-2 pt-3 border-t border-line">
                    <Button size="sm" icon="notifications" onClick={() => remind(rec.timeString)}>
                      {t.remind}
                    </Button>
                    <Button size="sm" icon="event" onClick={() => calendar(rec.timeString, rec.cycles)}>
                      {t.calendar}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

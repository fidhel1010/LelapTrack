import React from 'react';
import { ActiveTab, SleepLogEntry } from '../../types/index.ts';
import { Dict, formatDuration, formatNumber, useLocale, useText } from '../../i18n/context.tsx';
import { RECAP_DAYS, RECAP_MIN_NIGHTS, RecapTip, RecapVerdict, SleepAnimal, sleepRecap } from '../../lib/sleepRecap.ts';
import { addDays, logsBetween } from '../../lib/insights.ts';
import { formatMinutesTo24H } from '../../utils/circadian.ts';
import { Badge, Button, Card, Icon } from '../ui.tsx';
import { SleepAnimalArt } from '../illustrations/SleepAnimals.tsx';

type TipCopy = { icon: string; title: string; body: string; action?: string };

const TEXT: Dict<{
  kicker: (days: number) => string;
  title: string;
  typeLabel: string;
  animals: Record<SleepAnimal, { name: string; body: string }>;
  midpoint: (time: string) => string;
  verdicts: Record<RecapVerdict, { label: string; body: string }>;
  score: string;
  metrics: { sleep: string; consistency: string; latency: string; fresh: string };
  ofTarget: (t: string) => string;
  minutes: (m: number) => string;
  tipsTitle: string;
  tip: (tip: RecapTip, ctx: { bedtime: string; cycles: number; lang: 'id' | 'en'; animal: SleepAnimal }) => TipCopy;
  history: string;
  note: string;
  wait: (left: number) => string;
  waitBody: string;
  logNow: string;
  seeRecap: string;
  mystery: string;
  mysteryHint: (have: number, need: number) => string;
}> = {
  id: {
    kicker: (d) => `Rekap ${d} hari`,
    title: 'Rekap tidurmu',
    typeLabel: 'Tipe tidurmu',
    animals: {
      lion: { name: 'Singa', body: 'Tidur dan bangun lebih awal, paling segar di pagi hari.' },
      bear: { name: 'Beruang', body: 'Ritmemu mengikuti matahari: tidur sekitar 22–23, bangun 6–7.' },
      wolf: { name: 'Serigala', body: 'Cenderung tidur larut dan bangun siang, paling segar sore hingga malam.' },
      dolphin: { name: 'Lumba-lumba', body: 'Tidurmu ringan dan mudah terganggu: jam tidur berubah-ubah, lama terlelap, atau bangun kurang segar.' },
    },
    midpoint: (time) => `Titik tengah tidurmu rata-rata pukul ${time}.`,
    verdicts: {
      optimal: { label: 'Optimal', body: 'Tidurmu cukup, teratur, dan kamu bangun segar.' },
      almost: { label: 'Hampir optimal', body: 'Sudah cukup baik, tinggal beberapa hal kecil.' },
      notYet: { label: 'Belum optimal', body: 'Tidurmu belum cukup memulihkan. Mulai dari rekomendasi pertama.' },
    },
    score: 'Skor rekap',
    metrics: { sleep: 'Tidur bersih', consistency: 'Konsistensi', latency: 'Waktu terlelap', fresh: 'Rasa segar' },
    ofTarget: (t) => `target ${t}`,
    minutes: (m) => `${m} mnt`,
    tipsTitle: 'Yang bisa kamu lakukan',
    tip: (tip, { bedtime, cycles, lang, animal }) => {
      const pct = 'share' in tip ? Math.round(tip.share * 100) : 0;
      switch (tip.id) {
        case 'bedEarlier':
          return { icon: 'bedtime', title: 'Tambah waktu tidur', body: animal === 'wolf' ? `Rata-rata kurang ${formatDuration(tip.gapMin, lang)} dari target. Majukan jam tidur 15 menit setiap beberapa hari sampai sekitar pukul ${bedtime} (${cycles} siklus utuh); jangan langsung.` : `Rata-rata kurang ${formatDuration(tip.gapMin, lang)} dari target. Coba mulai tidur pukul ${bedtime} agar dapat ${cycles} siklus utuh.`, action: 'Nyalakan pengingat' };
        case 'tooLong':
          return { icon: 'hotel', title: 'Jangan tidur terlalu lama', body: `Rata-rata ${formatDuration(tip.extraMin, lang)} di atas target. Tidur berlebih bisa membuat lemas; bangun di jam yang sama setiap hari.` };
        case 'regular':
          return { icon: 'schedule', title: 'Jaga jam tidur tetap', body: `Jam tidurmu berubah ±${tip.spreadMin} menit. Usahakan selisihnya di bawah 30 menit, termasuk akhir pekan.`, action: 'Nyalakan pengingat' };
        case 'windDown':
          return { icon: 'self_improvement', title: 'Lebih cepat terlelap', body: `Kamu butuh sekitar ${tip.latencyMin} menit untuk terlelap. Buat rutinitas tenang 30 menit sebelum tidur: lampu redup, tanpa layar.` };
        case 'cycleWake':
          return { icon: 'cycle', title: 'Bangun di akhir siklus', body: `${pct}% malammu berakhir di tengah siklus, jadi bangun terasa berat. Pilih jam bangun yang pas dengan Kalkulator Siklus.`, action: 'Buka Kalkulator Siklus' };
        case 'caffeine':
          return { icon: 'coffee', title: 'Batasi kafein sore', body: `${pct}% malam masih ada kafein sore atau malam. Berhenti sekitar 8 jam sebelum tidur.` };
        case 'screen':
          return { icon: 'phonelink_off', title: 'Jauhkan layar lebih awal', body: `${pct}% malam kamu memakai layar sampai kurang dari 30 menit sebelum tidur. Coba simpan ponsel 30–60 menit sebelumnya.` };
        case 'room':
          return { icon: 'ac_unit', title: 'Kamar sejuk dan gelap', body: `${pct}% malam kamarmu belum sejuk atau gelap. Redupkan lampu dan atur suhu sedikit lebih dingin.` };
        case 'animal':
          return {
            lion: { icon: 'wb_sunny', title: 'Manfaatkan pagimu', body: 'Kerjakan tugas berat di pagi hari dan hindari begadang; tubuhmu lelah lebih awal.' },
            bear: { icon: 'light_mode', title: 'Ikuti matahari', body: 'Cahaya pagi 10–15 menit setelah bangun menjaga ritmemu tetap stabil.' },
            wolf: { icon: 'wb_twilight', title: 'Majukan jam tubuh perlahan', body: 'Majukan jam tidur 15 menit setiap beberapa hari dan cari cahaya pagi supaya tidak kesiangan.' },
            dolphin: { icon: 'nights_stay', title: 'Tenangkan malammu', body: 'Kamar gelap, sejuk, dan sunyi serta jam tidur yang sama setiap hari membantu tidur lebih nyenyak.' },
          }[tip.animal];
        case 'keepGoing':
          return { icon: 'verified', title: 'Pertahankan', body: 'Polamu sudah baik. Terus catat supaya perubahan kecil cepat terlihat.' };
      }
    },
    history: 'Lihat polanya di Histori',
    note: 'Tipe hewan adalah gambaran pola dari jurnalmu, bukan diagnosis medis.',
    wait: (n) => `Catat ${n} malam lagi untuk melihat rekapmu`,
    waitBody: 'Dari minimal 3 malam dalam 14 hari terakhir, LelapTrack menunjukkan tipe tidurmu, hasilnya, dan apa yang bisa dicoba.',
    logNow: 'Catat tidur',
    seeRecap: 'Lihat rekap & saran',
    mystery: 'Singa, beruang, serigala, atau lumba-lumba?',
    mysteryHint: (have, need) => `${have}/${need} malam · catat untuk tahu`,
  },
  en: {
    kicker: (d) => `${d}-day recap`,
    title: 'Your sleep recap',
    typeLabel: 'Your sleep type',
    animals: {
      lion: { name: 'Lion', body: 'Early to bed, early to rise, at your best in the morning.' },
      bear: { name: 'Bear', body: 'Your rhythm follows the sun: asleep around 22–23, up around 6–7.' },
      wolf: { name: 'Wolf', body: 'You tend to sleep late and wake late, at your best from afternoon into the evening.' },
      dolphin: { name: 'Dolphin', body: 'Light, easily disturbed sleep: changing bedtimes, a long time to fall asleep, or waking unrefreshed.' },
    },
    midpoint: (time) => `The middle of your sleep is around ${time} on average.`,
    verdicts: {
      optimal: { label: 'Optimal', body: 'Your sleep is long enough, regular, and you wake refreshed.' },
      almost: { label: 'Nearly optimal', body: 'Pretty good already, a few small things left.' },
      notYet: { label: 'Not optimal yet', body: "Your sleep isn't restoring you enough yet. Start with the first suggestion." },
    },
    score: 'Recap score',
    metrics: { sleep: 'Actual sleep', consistency: 'Consistency', latency: 'Falling asleep', fresh: 'Freshness' },
    ofTarget: (t) => `target ${t}`,
    minutes: (m) => `${m} min`,
    tipsTitle: 'What you can do',
    tip: (tip, { bedtime, cycles, lang, animal }) => {
      const pct = 'share' in tip ? Math.round(tip.share * 100) : 0;
      switch (tip.id) {
        case 'bedEarlier':
          return { icon: 'bedtime', title: 'Sleep a little longer', body: animal === 'wolf' ? `You're ${formatDuration(tip.gapMin, lang)} short of your target on average. Move bedtime 15 minutes earlier every few days until it's around ${bedtime} (${cycles} complete cycles); not all at once.` : `You're ${formatDuration(tip.gapMin, lang)} short of your target on average. Try going to bed at ${bedtime} for ${cycles} complete cycles.`, action: 'Turn on reminder' };
        case 'tooLong':
          return { icon: 'hotel', title: "Don't oversleep", body: `You sleep ${formatDuration(tip.extraMin, lang)} over your target on average. Too much sleep can leave you sluggish; wake at the same time every day.` };
        case 'regular':
          return { icon: 'schedule', title: 'Keep a steady bedtime', body: `Your bedtime moves by ±${tip.spreadMin} minutes. Aim for less than 30 minutes, weekends included.`, action: 'Turn on reminder' };
        case 'windDown':
          return { icon: 'self_improvement', title: 'Fall asleep faster', body: `It takes you about ${tip.latencyMin} minutes to fall asleep. Wind down for 30 minutes before bed: dim lights, no screens.` };
        case 'cycleWake':
          return { icon: 'cycle', title: 'Wake at the end of a cycle', body: `${pct}% of your nights end mid-cycle, which makes waking up hard. Pick a better wake time with the Cycle Calculator.`, action: 'Open Cycle Calculator' };
        case 'caffeine':
          return { icon: 'coffee', title: 'Cut afternoon caffeine', body: `${pct}% of nights still had afternoon or evening caffeine. Stop about 8 hours before bed.` };
        case 'screen':
          return { icon: 'phonelink_off', title: 'Put screens away earlier', body: `On ${pct}% of nights you used screens until less than 30 minutes before bed. Try putting your phone away 30–60 minutes before.` };
        case 'room':
          return { icon: 'ac_unit', title: 'Cool, dark room', body: `On ${pct}% of nights your room wasn't cool or dark. Dim the lights and set it a little cooler.` };
        case 'animal':
          return {
            lion: { icon: 'wb_sunny', title: 'Use your mornings', body: 'Do demanding work in the morning and avoid late nights; your body tires early.' },
            bear: { icon: 'light_mode', title: 'Follow the sun', body: '10–15 minutes of morning light after waking keeps your rhythm steady.' },
            wolf: { icon: 'wb_twilight', title: 'Shift your clock gently', body: 'Move bedtime 15 minutes earlier every few days and get morning light so you don’t oversleep.' },
            dolphin: { icon: 'nights_stay', title: 'Calm your nights', body: 'A dark, cool, quiet room and the same bedtime every day help you sleep more deeply.' },
          }[tip.animal];
        case 'keepGoing':
          return { icon: 'verified', title: 'Keep it up', body: 'Your pattern is good. Keep logging so small changes show up quickly.' };
      }
    },
    history: 'See the pattern in History',
    note: 'The animal type describes the pattern in your journal; it is not a medical diagnosis.',
    wait: (n) => `Log ${n} more ${n === 1 ? 'night' : 'nights'} to see your recap`,
    waitBody: 'From at least 3 nights in the last 14 days, LelapTrack shows your sleep type, how it went and what to try.',
    logNow: 'Log sleep',
    seeRecap: 'See recap & tips',
    mystery: 'Lion, bear, wolf or dolphin?',
    mysteryHint: (have, need) => `${have}/${need} nights · log to find out`,
  },
};

const VERDICT_TONE: Record<RecapVerdict, 'ok' | 'brand' | 'warn'> = { optimal: 'ok', almost: 'brand', notYet: 'warn' };
const ANIMAL_RING: Record<SleepAnimal, string> = {
  lion: 'from-amber-300/40 to-orange-400/20',
  bear: 'from-amber-700/30 to-rose-400/20',
  wolf: 'from-slate-300/35 to-violet-400/25',
  dolphin: 'from-sky-300/40 to-cyan-400/20',
};

export const SleepRecapCard: React.FC<{
  logs: SleepLogEntry[];
  targetHours: number;
  today: string;
  bedtime: string;
  cycles: number;
  onNavigate: (tab: ActiveTab) => void;
  onOpenLog: () => void;
  onRemind: () => void;
}> = ({ logs, targetHours, today, bedtime, cycles, onNavigate, onOpenLog, onRemind }) => {
  const t = useText(TEXT);
  const { lang } = useLocale();
  const recap = sleepRecap(logs, targetHours, today);

  if (!recap) {
    const have = logsBetween(logs, addDays(today, -(RECAP_DAYS - 1)), today).length;
    return (
      <Card as="section" className="p-6 h-full flex flex-col gap-4" aria-labelledby="recap-title">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-bio">{t.kicker(RECAP_DAYS)}</p>
          <h2 id="recap-title" className="font-display text-lg font-bold text-ink">{t.title}</h2>
        </div>
        <div className="flex justify-center gap-1 sm:gap-3">
          {(['lion', 'bear', 'wolf', 'dolphin'] as SleepAnimal[]).map((a) => (
            <SleepAnimalArt key={a} animal={a} dim className="h-16 w-16 sm:h-20 sm:w-20" />
          ))}
        </div>
        <div>
          <p className="font-semibold text-ink">{t.wait(RECAP_MIN_NIGHTS - have)}</p>
          <p className="mt-1 text-sm text-muted leading-relaxed">{t.waitBody}</p>
        </div>
        <div className="mt-auto">
          <Button variant="primary" icon="edit_note" onClick={onOpenLog}>{t.logNow}</Button>
        </div>
      </Card>
    );
  }

  const animal = t.animals[recap.animal];
  const verdict = t.verdicts[recap.verdict];
  const metrics = [
    { label: t.metrics.sleep, value: formatDuration(recap.avgCleanMin, lang), sub: t.ofTarget(formatDuration(recap.targetMin, lang)), ok: recap.gapMin <= 30 },
    { label: t.metrics.consistency, value: recap.consistency !== null ? `${recap.consistency}/100` : '—', sub: '', ok: (recap.consistency ?? 0) >= 70 },
    { label: t.metrics.latency, value: t.minutes(recap.avgLatency), sub: '', ok: recap.avgLatency <= 20 },
    { label: t.metrics.fresh, value: `${formatNumber(recap.avgFreshness, lang)}/5`, sub: '', ok: recap.avgFreshness >= 3.5 },
  ];
  const act = (tip: RecapTip) => {
    if (tip.id === 'cycleWake') onNavigate('kalkulator-siklus');
    else onRemind();
  };

  return (
    <Card as="section" className="relative overflow-hidden p-6 h-full flex flex-col gap-5" aria-labelledby="recap-title">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-circadian/15 blur-3xl"></div>
      <header className="relative flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-bio">{t.kicker(RECAP_DAYS)}</p>
          <h2 id="recap-title" className="font-display text-lg font-bold text-ink">{t.title}</h2>
        </div>
        <Badge tone={VERDICT_TONE[recap.verdict]}>{verdict.label}</Badge>
      </header>

      <div className="relative flex items-center gap-4 sm:gap-5">
        <div className={`shrink-0 rounded-full bg-linear-to-br ${ANIMAL_RING[recap.animal]} p-1.5 sm:p-2 ring-1 ring-line`}>
          <SleepAnimalArt animal={recap.animal} className="h-20 w-20 sm:h-28 sm:w-28" />
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-subtle">{t.typeLabel}</p>
          <p className="font-display text-2xl font-extrabold text-ink">{animal.name}</p>
          <p className="text-sm text-muted leading-relaxed">{animal.body}</p>
          <p className="text-xs text-subtle tabular-nums">{t.midpoint(formatMinutesTo24H(recap.midpointMin))}</p>
        </div>
      </div>

      <div className="relative rounded-2xl border border-line bg-soft/50 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-sm text-ink font-semibold">{verdict.body}</p>
          <p className="text-xs text-muted tabular-nums">
            {t.score} <span className="font-display text-xl font-extrabold text-ink">{recap.score}</span>/100
          </p>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-soft-2 overflow-hidden" aria-hidden="true">
          <div className="h-full rounded-full bg-linear-to-r from-bio-2 to-circadian" style={{ width: `${recap.score}%` }}></div>
        </div>
        <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {metrics.map((m) => (
            <div key={m.label}>
              <dt className="text-[10px] uppercase tracking-wider font-semibold text-subtle">{m.label}</dt>
              <dd className="mt-0.5 flex items-center gap-1 font-display text-base font-bold text-ink tabular-nums">
                <Icon name={m.ok ? 'check_circle' : 'error'} className={`text-[15px] ${m.ok ? 'text-ok' : 'text-warn'}`} />
                {m.value}
              </dd>
              {m.sub && <dd className="text-[11px] text-muted">{m.sub}</dd>}
            </div>
          ))}
        </dl>
      </div>

      <div className="relative">
        <h3 className="text-xs uppercase tracking-wider font-bold text-subtle mb-3">{t.tipsTitle}</h3>
        <ol className="space-y-2.5">
          {recap.tips.map((tip, i) => {
            const copy = t.tip(tip, { bedtime, cycles, lang, animal: recap.animal });
            return (
              <li key={`${tip.id}-${i}`} className="flex items-start gap-3 rounded-2xl border border-line bg-card/60 p-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-bio-2/20 to-circadian/20 text-brand">
                  <Icon name={copy.icon} className="text-[19px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">
                    <span className="mr-1.5 text-subtle tabular-nums">{i + 1}.</span>
                    {copy.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted leading-relaxed">{copy.body}</p>
                  {copy.action && (
                    <button type="button" onClick={() => act(tip)} className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline">
                      {copy.action}
                      <Icon name="arrow_forward" className="text-[14px]" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <footer className="relative mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <p className="text-[11px] text-subtle">{t.note}</p>
        <button type="button" onClick={() => onNavigate('histori')} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
          {t.history}
          <Icon name="arrow_forward" className="text-[15px]" />
        </button>
      </footer>
    </Card>
  );
};

/** Compact sleep-type badge for the top of the Dashboard; jumps to the full recap. */
export const SleepTypeBadge: React.FC<{ logs: SleepLogEntry[]; targetHours: number; today: string; onOpenLog: () => void }> = ({
  logs,
  targetHours,
  today,
  onOpenLog,
}) => {
  const t = useText(TEXT);
  const recap = sleepRecap(logs, targetHours, today);
  if (!recap) {
    // Not enough nights yet: a mystery type that fills up night by night.
    const have = Math.min(RECAP_MIN_NIGHTS, logsBetween(logs, addDays(today, -(RECAP_DAYS - 1)), today).length);
    return (
      <button
        type="button"
        onClick={onOpenLog}
        className="group inline-flex max-w-full items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-card/60 py-2 pl-2 pr-4 text-left transition-colors hover:border-brand/60"
      >
        <span className="relative flex h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 items-center justify-center rounded-full bg-soft-2 ring-1 ring-line overflow-hidden">
          <span className="grid grid-cols-2 gap-0.5 p-1.5 opacity-50 grayscale" aria-hidden="true">
            {(['lion', 'bear', 'wolf', 'dolphin'] as SleepAnimal[]).map((a) => (
              <SleepAnimalArt key={a} animal={a} className="h-6 w-6 sm:h-7 sm:w-7" />
            ))}
          </span>
          <span className="absolute inset-0 m-auto flex h-8 w-8 items-center justify-center rounded-full bg-card ring-1 ring-line-strong font-display text-lg font-extrabold text-brand shadow-sm" aria-hidden="true">?</span>
        </span>
        <span className="min-w-0">
          <span className="block text-[11px] uppercase tracking-wider font-semibold text-subtle">{t.typeLabel}</span>
          <span className="block font-display text-base sm:text-lg font-extrabold leading-snug text-ink">{t.mystery}</span>
          <span className="mt-1 flex items-center gap-2">
            <span className="flex gap-1" aria-hidden="true">
              {Array.from({ length: RECAP_MIN_NIGHTS }, (_, i) => (
                <span key={i} className={`h-1.5 w-6 rounded-full ${i < have ? 'bg-linear-to-r from-bio-2 to-circadian' : 'bg-soft-2 ring-1 ring-line'}`}></span>
              ))}
            </span>
            <span className="text-xs font-semibold text-brand">{t.mysteryHint(have, RECAP_MIN_NIGHTS)}</span>
          </span>
        </span>
      </button>
    );
  }
  const animal = t.animals[recap.animal];
  return (
    <button
      type="button"
      onClick={() => document.getElementById('recap-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
      className="group inline-flex max-w-full items-center gap-3 rounded-2xl border border-line bg-card/70 py-2 pl-2 pr-4 text-left transition-colors hover:border-line-strong"
      aria-label={`${t.typeLabel}: ${animal.name}, ${t.verdicts[recap.verdict].label}. ${t.seeRecap}`}
    >
      <span className={`shrink-0 rounded-full bg-linear-to-br ${ANIMAL_RING[recap.animal]} p-1 ring-1 ring-line`}>
        <SleepAnimalArt animal={recap.animal} className="h-14 w-14 sm:h-16 sm:w-16" />
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-wider font-semibold text-subtle">{t.typeLabel}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-display text-xl font-extrabold text-ink">{animal.name}</span>
          <Badge tone={VERDICT_TONE[recap.verdict]}>{t.verdicts[recap.verdict].label}</Badge>
        </span>
        <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-brand">
          {t.seeRecap}
          <Icon name="south" className="text-[14px] transition-[translate] motion-safe:group-hover:translate-y-0.5" />
        </span>
      </span>
    </button>
  );
};

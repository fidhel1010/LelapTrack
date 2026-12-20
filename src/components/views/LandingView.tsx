import { MoonBody } from '../illustrations/SkyBody.tsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActiveTab, Language } from '../../types/index.ts';
import { appText } from '../../i18n/app.ts';
import { common } from '../../i18n/common.ts';
import { Dict, useLocale, useText } from '../../i18n/context.tsx';
import { Icon } from '../ui.tsx';
import { Brand } from '../shell/Sidebar.tsx';
import { Footer } from '../Footer.tsx';
import { calculateBedtimesForWakeTime } from '../../utils/circadian.ts';
import { DEFAULT_LATENCY } from '../../lib/insights.ts';
import { ACTIVITY_KINDS, ACTIVITY_META } from '../../lib/activities.ts';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.ts';
import { LANDING_CSS } from './landingStyles.ts';
import { INTRO_CSS, LandingIntro } from './LandingIntro.tsx';
import { PencilFilter, SKETCH_CSS, Sketch } from './LandingSketch.tsx';

// The opening animation plays on every page load (opening the link or reloading), but not
// again when coming back to the front page from inside the app without reloading.
let introPlayed = false;

/*
 * Front page for new visitors, told as one night: scrolling moves the sky from dusk to morning,
 * and each hour lets the visitor try one part of the app (Kalkulator Siklus, the 90-minute
 * cycle, the quick activity log, the morning freshness question). Menu names are the app's own.
 * Shown whenever the bare link is opened, and at ?tab=tentang. Nothing tried here is saved.
 */

type Tool = 'dashboard' | 'jurnal-harian' | 'kalkulator-siklus' | 'histori' | 'profil';
const TOOLS: Tool[] = ['kalkulator-siklus', 'dashboard', 'jurnal-harian', 'histori', 'profil'];
const TOOL_ICONS: Record<Tool, string> = {
  dashboard: 'space_dashboard',
  'jurnal-harian': 'edit_note',
  'kalkulator-siklus': 'calculate',
  histori: 'insights',
  profil: 'account_circle',
};
const MOOD_ICONS = ['sentiment_very_dissatisfied', 'sentiment_dissatisfied', 'sentiment_neutral', 'sentiment_satisfied', 'sentiment_very_satisfied'];
/** Example freshness values for the past six days, shown only as an illustration. */
const SAMPLE_WEEK = [3, 2, 4, 3, 2, 4];
const CHAPTERS = ['senja', 'malam', 'kebiasaan', 'fajar', 'mulai'] as const;

const TEXT: Dict<{
  signIn: string;
  tryFree: string;
  langSwitch: string;
  railLabel: string;
  rail: string[];
  duskHour: string;
  title1: string;
  title2: string;
  duskLead: string;
  duskTry: [string, string];
  wakeLabel: string;
  earlier: string;
  later: string;
  tryBed: string;
  cycles: (n: number, hours: string) => string;
  best: string;
  latency: (m: number) => string;
  scrollCue: string;
  nightHour: string;
  nightTitle: [string, string];
  nightLead: string;
  waveAria: string;
  awake: string;
  light: string;
  deep: string;
  cycle: string;
  wakeUp: string;
  nightNote: [string, string, string];
  habitHour: string;
  habitTitle: [string, string];
  habitLead: string;
  habitEmpty: string;
  logged: string;
  habitDemo: string;
  dawnHour: string;
  dawnTitle: [string, string];
  dawnLead: string;
  moodGroup: string;
  sample: string;
  today: string;
  moodSaid: (name: string) => string;
  ctaHour: string;
  ctaTitle: string;
  ctaLead: string;
  ctaSignUp: string;
  ctaTry: string;
  ctaStart: string;
  facts: string[];
  toolsTitle: string;
  tools: Record<Tool, string>;
  faqTitle: string;
  faq: { q: string; a: string }[];
  sk: { calc: string; press: string; cycle: string; wake: string; tap: string; pick: string; today: string; start: string };
}> = {
  id: {
    signIn: 'Masuk',
    tryFree: 'Coba gratis',
    langSwitch: 'Switch to English',
    railLabel: 'Lompat ke bagian malam',
    rail: ['21:00 · Atur jam bangun', '00:00 · Siklus tidur', 'Sebelum tidur · Aktivitas', '06:00 · Rasa segar', 'Mulai'],
    duskHour: '21:00 · Senja',
    title1: 'Tidur lebih teratur,',
    title2: 'mulai malam ini.',
    duskLead: 'Tentukan jam bangunmu besok. LelapTrack menghitung jam tidur yang pas dengan siklus 90 menit, supaya kamu bangun di akhir siklus, bukan di tengahnya.',
    duskTry: ['Coba langsung di sini, tanpa daftar. Ini menu ', '.'],
    wakeLabel: 'Besok bangun jam',
    earlier: 'Bangun 15 menit lebih awal',
    later: 'Bangun 15 menit lebih siang',
    tryBed: 'Coba tidur jam',
    cycles: (n, h) => `${n} siklus · ${h} jam`,
    best: 'pas',
    latency: (m) => `Sudah termasuk ±${m} menit untuk terlelap.`,
    scrollCue: 'Gulir untuk melewati satu malam',
    nightHour: '00:00 · Saat kamu terlelap',
    nightTitle: ['Tidur berjalan dalam ', 'gelombang ±90 menit.'],
    nightLead: 'Dalam satu malam kamu melewati beberapa siklus: dari tidur ringan, ke tidur dalam, lalu naik lagi. Alarm di akhir gelombang terasa lebih ringan.',
    waveAria: 'Ilustrasi lima siklus tidur yang naik turun antara tidur ringan dan tidur dalam, dengan alarm di akhir siklus kelima',
    awake: 'Terjaga',
    light: 'Ringan',
    deep: 'Dalam',
    cycle: 'Siklus',
    wakeUp: 'Bangun',
    nightNote: ['5 siklus ≈ 7,5 jam', '6 siklus ≈ 9 jam', 'Ilustrasi sederhana, bukan alat ukur medis.'],
    habitHour: 'Sebelum tidur',
    habitTitle: ['Apa yang kamu lakukan ', 'malam ini?'],
    habitLead: 'Ketuk benda di ruangan. Begitulah cara mencatat aktivitas di Dashboard: satu ketukan, tercatat dengan jamnya. Nanti Histori menunjukkan kebiasaan mana yang membuat tidurmu nyenyak.',
    habitEmpty: 'Belum ada catatan. Coba ketuk Kopi.',
    logged: 'tercatat',
    habitDemo: 'Contoh saja, tidak disimpan.',
    dawnHour: '06:00 · Fajar',
    dawnTitle: ['Selamat pagi. ', 'Seberapa segar kamu?'],
    dawnLead: 'Satu pertanyaan setiap pagi di Jurnal Harian. Jawabanmu masuk ke grafik minggu ini, jadi kamu bisa melihat polanya sendiri.',
    moodGroup: 'Rasa segar pagi ini',
    sample: 'Contoh tampilan Histori · data contoh',
    today: 'Hari ini',
    moodSaid: (n) => `Tercatat: ${n}. Begini rasa segarmu muncul di Histori.`,
    ctaHour: 'Pagi ini',
    ctaTitle: 'Malam ini, mulai dengan satu catatan.',
    ctaLead: 'Semua yang barusan kamu coba ada di LelapTrack, dengan nama menu yang sama.',
    ctaSignUp: 'Daftar & langsung masuk',
    ctaTry: 'Coba tanpa akun',
    ctaStart: 'Mulai sekarang',
    facts: ['Tanpa verifikasi email', 'Bisa dipakai tanpa akun', 'Bukan perangkat medis'],
    toolsTitle: 'Setiap menu, dijelaskan singkat',
    tools: {
      'kalkulator-siklus': 'Jam tidur yang pas dengan siklus 90 menit. Dipakai sebelum tidur.',
      dashboard: 'Jam tidur malam ini, catatan semalam, rekap tipe tidurmu, dan catat aktivitas cepat.',
      'jurnal-harian': 'Catatan tidur semalam dan rasa segar. Diisi setiap pagi.',
      histori: 'Grafik tren dan dampak kebiasaan. Dilihat seminggu sekali.',
      profil: 'Target tidur, jam bangun, bahasa, tema, dan pengingat.',
    },
    sk: {
      calc: 'ini kalkulatornya!',
      press: 'coba tekan!',
      cycle: '1 siklus ≈ 90 menit',
      wake: 'bangun di sini = segar',
      tap: 'ketuk aku!',
      pick: 'pilih satu',
      today: 'ini kamu hari ini',
      start: 'mulai di sini!',
    },
    faqTitle: 'Pertanyaan umum',
    faq: [
      { q: 'Perlu email atau verifikasi?', a: 'Tidak. Buat username dan kata sandi, akun langsung aktif.' },
      { q: 'Bisa dipakai tanpa akun?', a: 'Bisa. Data disimpan di browser ini saja. Buat akun kapan pun untuk menyimpannya di server dan membukanya dari perangkat lain.' },
      { q: 'Siapa yang bisa melihat dataku?', a: 'Kamu sendiri. Admin LelapTrack dapat melihat catatan aktivitas untuk mengelola layanan, dan bisa mengatur ulang kata sandi jika kamu lupa.' },
      { q: 'Bisa dibuka di HP?', a: 'Bisa. Tampilannya menyesuaikan layar HP, dan ada tombol catat di bagian bawah.' },
    ],
  },
  en: {
    signIn: 'Sign in',
    tryFree: 'Try it free',
    langSwitch: 'Ganti ke Bahasa Indonesia',
    railLabel: 'Jump to a part of the night',
    rail: ['21:00 · Set your wake time', '00:00 · Sleep cycles', 'Before bed · Activities', '06:00 · Freshness', 'Start'],
    duskHour: '21:00 · Dusk',
    title1: 'Sleep more regularly,',
    title2: 'starting tonight.',
    duskLead: 'Pick when you want to wake up tomorrow. LelapTrack finds bedtimes that fit 90-minute cycles, so you wake at the end of a cycle, not in the middle of one.',
    duskTry: ['Try it right here, no sign-up. This is the ', ' menu.'],
    wakeLabel: 'Wake up tomorrow at',
    earlier: 'Wake 15 minutes earlier',
    later: 'Wake 15 minutes later',
    tryBed: 'Try going to bed at',
    cycles: (n, h) => `${n} cycles · ${h} h`,
    best: 'best',
    latency: (m) => `Includes about ${m} minutes to fall asleep.`,
    scrollCue: 'Scroll through one night',
    nightHour: '00:00 · While you sleep',
    nightTitle: ['Sleep runs in ', 'waves of about 90 minutes.'],
    nightLead: 'In one night you pass through several cycles: from light sleep, down to deep sleep, then back up. An alarm at the end of a wave feels lighter.',
    waveAria: 'Illustration of five sleep cycles moving between light and deep sleep, with an alarm at the end of the fifth',
    awake: 'Awake',
    light: 'Light',
    deep: 'Deep',
    cycle: 'Cycle',
    wakeUp: 'Wake',
    nightNote: ['5 cycles ≈ 7.5 h', '6 cycles ≈ 9 h', 'A simple illustration, not a medical measurement.'],
    habitHour: 'Before bed',
    habitTitle: ['What are you doing ', 'tonight?'],
    habitLead: 'Tap the things in the room. That is how the Dashboard logs an activity: one tap, saved with the time. Later, History shows which habits help you sleep well.',
    habitEmpty: 'Nothing logged yet. Try tapping Coffee.',
    logged: 'logged',
    habitDemo: 'Just an example, nothing is saved.',
    dawnHour: '06:00 · Dawn',
    dawnTitle: ['Good morning. ', 'How fresh do you feel?'],
    dawnLead: 'One question every morning in the Daily Journal. Your answer joins this week’s chart, so you can see the pattern yourself.',
    moodGroup: 'How fresh you feel this morning',
    sample: 'Example of History · sample data',
    today: 'Today',
    moodSaid: (n) => `Logged: ${n}. This is how it shows up in History.`,
    ctaHour: 'This morning',
    ctaTitle: 'Tonight, start with one entry.',
    ctaLead: 'Everything you just tried is in LelapTrack, under the same menu names.',
    ctaSignUp: 'Sign up & start',
    ctaTry: 'Try without an account',
    ctaStart: 'Start now',
    facts: ['No email verification', 'Works without an account', 'Not a medical device'],
    toolsTitle: 'Every menu, briefly explained',
    tools: {
      'kalkulator-siklus': 'Bedtimes that fit 90-minute cycles. Use it before bed.',
      dashboard: "Tonight's bedtime, last night's entry, your sleep-type recap and the quick activity log.",
      'jurnal-harian': "Last night's sleep and how fresh you feel. Filled in each morning.",
      histori: 'Trend charts and the effect of habits. Check it weekly.',
      profil: 'Sleep target, wake time, language, theme and reminders.',
    },
    sk: {
      calc: 'this is the calculator!',
      press: 'try it!',
      cycle: '1 cycle ≈ 90 min',
      wake: 'wake here = fresh',
      tap: 'tap me!',
      pick: 'pick one',
      today: 'this is you today',
      start: 'start here!',
    },
    faqTitle: 'FAQ',
    faq: [
      { q: 'Do I need an email or verification?', a: 'No. Pick a username and password and the account is ready.' },
      { q: 'Can I use it without an account?', a: 'Yes. Your data stays in this browser. Create an account any time to keep it on the server and open it on other devices.' },
      { q: 'Who can see my data?', a: 'You. LelapTrack admins can see the activity log to run the service, and can reset your password if you forget it.' },
      { q: 'Does it work on a phone?', a: 'Yes. The layout fits phone screens, with a log button at the bottom.' },
    ],
  },
};

const pad = (n: number) => String(n).padStart(2, '0');
const clock = (m: number) => {
  const v = ((m % 1440) + 1440) % 1440;
  return `${pad(Math.floor(v / 60))}:${pad(v % 60)}`;
};

/** Small deterministic random source, so stars and lit windows look the same on every render. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const BUILDINGS: [number, number, number, number][] = [
  [90, 150, 70, 110], [170, 120, 54, 140], [236, 165, 80, 95], [520, 140, 60, 120], [590, 105, 46, 155],
  [648, 150, 90, 110], [980, 130, 64, 130], [1054, 160, 84, 100], [1150, 112, 50, 148], [1290, 150, 70, 110],
];

/** Sky colours through the night: dusk, night, deep night, dawn, morning. */
const SKY_KEYS: [number, [string, string, string]][] = [
  [0.0, ['#241a52', '#4a2b6e', '#e07a5f']],
  [0.22, ['#0b0f2b', '#1a1f4d', '#3a2d6b']],
  [0.55, ['#03050d', '#070b1e', '#111a3a']],
  [0.8, ['#15204a', '#3b3f7a', '#e79a7a']],
  [1.0, ['#8fb4e8', '#ffd9b0', '#ffe9cf']],
];
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
};

/** A five-cycle hypnogram: each wave drops to deep sleep, rises, and the last ends awake. */
function hypnogram(width: number) {
  const x0 = 80;
  const x1 = width - 40;
  const w = (x1 - x0) / 5;
  const depth = [200, 200, 175, 150, 130];
  let d = `M${x0} 40`;
  for (let i = 0; i < 5; i++) {
    const x = x0 + i * w;
    const end = i === 4 ? 40 : 70;
    d += ` C${x + w * 0.15} 120 ${x + w * 0.2} ${depth[i]} ${x + w * 0.38} ${depth[i]}`;
    d += ` S${x + w * 0.62} ${depth[i]} ${x + w * 0.75} 110`;
    d += ` S${x + w * 0.92} ${end} ${x + w} ${end}`;
  }
  return { d, x0, w, alarmX: x1 + 6 };
}

export const LandingView: React.FC<{
  /** Accounts exist only when the API is configured. */
  cloudAvailable: boolean;
  /** Signed-in visitors get one way back into the app instead of sign-up buttons. */
  signedIn?: boolean;
  onEnter: (tab: ActiveTab) => void;
  onLanguage: (lang: Language) => void;
}> = ({ cloudAvailable, signedIn = false, onEnter, onLanguage }) => {
  const t = useText(TEXT);
  const app = useText(appText);
  const { lang } = useLocale();
  const reduced = usePrefersReducedMotion();

  const rootRef = useRef<HTMLDivElement>(null);
  const nightRef = useRef<HTMLElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const alarmRef = useRef<SVGGElement>(null);
  const cycleRefs = useRef<(SVGTextElement | null)[]>([]);
  const winRefs = useRef<(SVGRectElement | null)[]>([]);

  const [wake, setWake] = useState(6 * 60);
  const [chapter, setChapter] = useState(0);
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < 640);
  const [logged, setLogged] = useState<{ kind: string; time: string }[]>([]);
  const [mood, setMood] = useState<number | null>(null);
  // Never with reduced motion.
  const [intro, setIntro] = useState(() => !reduced && !introPlayed);
  const [reached, setReached] = useState(0);
  const bracketRef = useRef<SVGGElement>(null);
  const wakeNoteRef = useRef<SVGGElement>(null);

  const endIntro = () => {
    introPlayed = true;
    setIntro(false);
  };
  useEffect(() => {
    if (!intro) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [intro]);

  const stars = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: 90 }, () => ({ left: r() * 100, top: r() * 70, delay: -r() * 3, big: r() < 0.2 }));
  }, []);
  const windows = useMemo(() => {
    const r = seeded(11);
    const out: { x: number; y: number; r: number }[] = [];
    BUILDINGS.forEach(([x, y, w, h]) => {
      for (let yy = y + 14; yy < y + h - 14; yy += 22)
        for (let xx = x + 10; xx < x + w - 12; xx += 18) {
          if (r() < 0.55) continue;
          out.push({ x: xx, y: yy, r: r() });
        }
    });
    return out;
  }, []);

  const waveWidth = narrow ? 560 : 1000;
  const wave = useMemo(() => hypnogram(waveWidth), [waveWidth]);

  const bedtimes = useMemo(
    () =>
      calculateBedtimesForWakeTime(Math.floor(wake / 60), wake % 60, DEFAULT_LATENCY)
        .filter((r) => r.cycles >= 4)
        .sort((a, b) => b.cycles - a.cycles),
    [wake],
  );

  const weekDays = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', { weekday: 'short' });
    return Array.from({ length: 6 }, (_, i) => fmt.format(new Date(Date.now() - (6 - i) * 864e5)));
  }, [lang]);

  // One scroll position drives the sky, the time rail and the sleep wave.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      let i = 0;
      while (i < SKY_KEYS.length - 2 && p > SKY_KEYS[i + 1][0]) i++;
      const [p0, c0] = SKY_KEYS[i];
      const [p1, c1] = SKY_KEYS[i + 1];
      const k = Math.min(1, Math.max(0, (p - p0) / (p1 - p0)));
      const small = window.innerWidth < 640;
      const mp = Math.min(1, p / 0.8);
      const sp = Math.max(0, (p - 0.74) / 0.26);
      const vars: Record<string, string> = {
        '--sky-top': mix(c0[0], c1[0], k),
        '--sky-mid': mix(c0[1], c1[1], k),
        '--sky-bottom': mix(c0[2], c1[2], k),
        '--stars': Math.max(0, Math.sin(Math.min(1, p / 0.82) * Math.PI)).toFixed(3),
        '--moon-x': `${44 + mp * 46}%`,
        '--moon-y': `${(small ? 9 : 17) - Math.sin(mp * Math.PI) * (small ? 3 : 7)}%`,
        '--moon-o': String(p < 0.78 ? 1 : Math.max(0, 1 - (p - 0.78) / 0.1)),
        '--sun-y': `${112 - sp * 80}%`,
        '--sun-o': String(Math.min(1, sp * 2)),
        '--p': p.toFixed(4),
      };
      for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
      // Morning: the town fades into daylight and the header turns dark-on-light.
      root.classList.toggle('day', p > 0.86);

      // Windows go dark as the town falls asleep; a few light up again at dawn.
      winRefs.current.forEach((w, n) => {
        if (!w) return;
        const r = windows[n].r;
        const on = p < 0.18 ? r < 0.9 - p * 3 : p > 0.82 ? r < (p - 0.82) * 2.5 : r < 0.04;
        w.classList.toggle('off', !on);
      });

      const night = nightRef.current;
      if (night) {
        const box = night.getBoundingClientRect();
        const span = box.height - window.innerHeight;
        const drawn = reduced ? 1 : span > 0 ? Math.min(1, Math.max(0, -box.top / span)) : 1;
        const path = pathRef.current;
        if (path) {
          path.style.strokeDashoffset = String(1 - drawn);
          if (typeof path.getTotalLength === 'function' && dotRef.current) {
            const len = path.getTotalLength();
            const pt = path.getPointAtLength(Math.max(1, len * drawn));
            dotRef.current.setAttribute('cx', String(pt.x));
            dotRef.current.setAttribute('cy', String(pt.y));
          }
        }
        cycleRefs.current.forEach((c, n) => c?.classList.toggle('on', drawn * 5 > n + 0.15));
        alarmRef.current?.classList.toggle('on', drawn > 0.97);
        bracketRef.current?.classList.toggle('on', drawn > 0.22);
        wakeNoteRef.current?.classList.toggle('on', drawn > 0.97);
      }

      let current = 0;
      CHAPTERS.forEach((id, n) => {
        const el = document.getElementById(`ln-${id}`);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.5) current = n;
      });
      setChapter(current);
      setReached((r) => Math.max(r, current));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      setNarrow(window.innerWidth < 640);
      onScroll();
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [reduced, windows, waveWidth]);

  const go = (id: string) => document.getElementById(`ln-${id}`)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  const signUpTarget: ActiveTab = cloudAvailable ? 'portal' : 'dashboard';

  const toggleHabit = (kind: string) => {
    setLogged((list) => {
      if (list.some((x) => x.kind === kind)) return list.filter((x) => x.kind !== kind);
      const now = new Date();
      return [...list, { kind, time: `${pad(now.getHours())}:${pad(now.getMinutes())}` }];
    });
  };

  const angle = (wake / 1440) * Math.PI * 2;
  const freshness = common[lang].freshness;
  const habitLabel = (kind: string) => ACTIVITY_META[kind as keyof typeof ACTIVITY_META].label[lang];
  const ROOM_SPOTS: React.CSSProperties[] = [
    { left: '6%', top: '8%' },
    { right: '6%', top: '2%' },
    { left: '12%', bottom: '6%' },
    { right: '10%', bottom: '10%' },
  ];

  return (
    <div ref={rootRef} className="ln">
      <style>{LANDING_CSS + INTRO_CSS + SKETCH_CSS}</style>
      <PencilFilter />
      {intro && <LandingIntro onDone={endIntro} />}

      <div className="ln-sky" aria-hidden="true">
        <div className="ln-stars">
          {stars.map((s, i) => (
            <i key={i} className={s.big ? 'big' : undefined} style={{ left: `${s.left}%`, top: `${s.top}%`, animationDelay: `${s.delay}s` }}></i>
          ))}
        </div>
        <div className="ln-moon">
          <MoonBody />
        </div>
        <div className="ln-sun"></div>
        <svg className="ln-town" viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice">
          <path d="M0 260V170q120-50 240-20t260-10q140-40 300 0t320-10q160-40 320 20v110z" fill="#0E1430" />
          <g fill="#080C1F">
            {BUILDINGS.map(([x, y, w, h]) => (
              <rect key={x} x={x} y={y} width={w} height={h} />
            ))}
          </g>
          {windows.map((w, i) => (
            <rect
              key={i}
              ref={(el) => {
                winRefs.current[i] = el;
              }}
              className="win"
              x={w.x}
              y={w.y}
              width={7}
              height={9}
            />
          ))}
        </svg>
      </div>

      <header className="ln-head no-print">
        <span className="ln-brand">
          <Brand tone="onDark" onHome={() => go('senja')} />
        </span>
        <div className="ln-head-actions">
          <button type="button" className="ln-lang" onClick={() => onLanguage(lang === 'id' ? 'en' : 'id')} aria-label={t.langSwitch}>
            {lang === 'id' ? 'EN' : 'ID'}
          </button>
          {signedIn ? (
            <button type="button" className="ln-btn ln-btn-light" onClick={() => onEnter('portal')}>
              {t.signIn}
            </button>
          ) : (
            <>
              {cloudAvailable && (
                <button type="button" className="ln-btn ln-btn-ghost" onClick={() => onEnter('portal')}>
                  {t.signIn}
                </button>
              )}
              <button type="button" className="ln-btn ln-btn-light" onClick={() => onEnter(signUpTarget)}>
                {t.tryFree}
              </button>
            </>
          )}
        </div>
      </header>

      <nav className="ln-rail no-print" aria-label={t.railLabel}>
        {CHAPTERS.map((id, i) => (
          <button key={id} type="button" onClick={() => go(id)} aria-current={chapter === i ? 'step' : undefined}>
            <i aria-hidden="true"></i>
            <span>{t.rail[i]}</span>
          </button>
        ))}
      </nav>

      <main id="main" tabIndex={-1} className="ln-main">
        {/* 21:00 · the cycle calculator, right in the hero */}
        <section id="ln-senja" className="ln-ch ln-split" aria-labelledby="ln-h-senja">
          <div>
            <span className="ln-hour">{t.duskHour}</span>
            <h1 id="ln-h-senja">
              {t.title1}
              <br />
              <span className="ln-grad">{t.title2}</span>
            </h1>
            <p className="ln-lead">{t.duskLead}</p>
            <p className="ln-small" style={{ marginTop: 14 }}>
              {t.duskTry[0]}
              <b>{app.nav['kalkulator-siklus']}</b>
              {t.duskTry[1]}
            </p>
          </div>
          <div className="ln-wake">
            <Sketch
              show={!intro}
              className="ln-sk-dial-m"
              w={260}
              h={64}
              labels={[{ x: 120, y: 30, text: t.sk.calc, rotate: -3, size: 30, anchor: 'middle' }]}
              paths={['M44 40 C 90 46, 160 46, 214 38', 'M222 22 C 240 30, 244 44, 232 62', 'M224 54 L232 63 L240 52']}
            />
            <div className="ln-dial">
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <circle cx="100" cy="100" r="88" fill="rgba(10,14,34,.35)" stroke="rgba(255,255,255,.14)" strokeWidth="2" />
                {Array.from({ length: 24 }, (_, i) => {
                  const a = (i / 24) * Math.PI * 2;
                  const major = i % 6 === 0;
                  const r1 = major ? 74 : 80;
                  return (
                    <line
                      key={i}
                      x1={100 + Math.sin(a) * r1}
                      y1={100 - Math.cos(a) * r1}
                      x2={100 + Math.sin(a) * 86}
                      y2={100 - Math.cos(a) * 86}
                      stroke={major ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.2)'}
                      strokeWidth={major ? 2.5 : 1.5}
                    />
                  );
                })}
                <circle cx={100 + Math.sin(angle) * 88} cy={100 - Math.cos(angle) * 88} r="7" fill="#FDBA74" />
              </svg>
              <div className="ln-dial-time">
                <small id="ln-wake-label">{t.wakeLabel}</small>
                <output aria-labelledby="ln-wake-label" aria-live="polite">
                  {clock(wake)}
                </output>
              </div>
            </div>
            <div className="ln-steps">
              <Sketch
                show={!intro}
                delay={0.9}
                className="ln-sk-steps"
                w={150}
                h={70}
                labels={[{ x: 42, y: 30, text: t.sk.press, rotate: -4, size: 26 }]}
                paths={['M44 42 C 30 52, 18 48, 6 36', 'M15 31 L5 36 L11 46']}
              />
              <button type="button" className="ln-round" aria-label={t.earlier} onClick={() => setWake((w) => w - 15)}>
                <Icon name="remove" className="text-[24px]" />
              </button>
              <button type="button" className="ln-round" aria-label={t.later} onClick={() => setWake((w) => w + 15)}>
                <Icon name="add" className="text-[24px]" />
              </button>
            </div>
            <p className="ln-cap">{t.tryBed}</p>
            <ul className="ln-chips" aria-live="polite">
              {bedtimes.map((r) => (
                <li key={r.cycles} className={`ln-chip${r.isRecommended ? ' best' : ''}`}>
                  {r.isRecommended && (
                    <Sketch
                      show={!intro}
                      delay={1.6}
                      stretch
                      className="ln-sk-ring"
                      w={170}
                      h={70}
                      paths={['M24 12 C 70 -2, 150 2, 162 30 C 170 58, 60 70, 16 52 C -6 40, 6 18, 44 7']}
                    />
                  )}
                  <strong>{r.timeString}</strong>
                  <span>
                    {t.cycles(r.cycles, String(r.durationHours).replace('.', lang === 'id' ? ',' : '.'))}
                    {r.isRecommended ? ` · ${t.best}` : ''}
                  </span>
                </li>
              ))}
            </ul>
            <p className="ln-small" style={{ marginTop: 12 }}>
              {t.latency(DEFAULT_LATENCY)}
            </p>
          </div>
          <button type="button" className="ln-cue" onClick={() => go('malam')}>
            <i aria-hidden="true"></i>
            {t.scrollCue}
          </button>
        </section>

        {/* 00:00 · the hypnogram draws itself while scrolling */}
        <section id="ln-malam" ref={nightRef} className="ln-ch ln-night" aria-labelledby="ln-h-malam">
          <div className="ln-stage">
            <span className="ln-hour">{t.nightHour}</span>
            <h2 id="ln-h-malam">
              {t.nightTitle[0]}
              <span className="ln-grad">{t.nightTitle[1]}</span>
            </h2>
            <p className="ln-lead">{t.nightLead}</p>
            <div className={`ln-wave${narrow ? ' narrow' : ''}`}>
              <svg viewBox={`0 0 ${waveWidth} 250`} role="img" aria-label={t.waveAria}>
                <defs>
                  <linearGradient id="ln-wg" x1="0" x2="1">
                    <stop offset="0" stopColor="#5EEAD4" />
                    <stop offset=".6" stopColor="#A5B4FC" />
                    <stop offset="1" stopColor="#FDBA74" />
                  </linearGradient>
                </defs>
                <g className="grid">
                  {[40, 120, 200].map((y) => (
                    <line key={y} x1="70" x2={waveWidth} y1={y} y2={y} />
                  ))}
                </g>
                <text className="lvl" x="0" y="44">{t.awake}</text>
                <text className="lvl" x="0" y="124">{t.light}</text>
                <text className="lvl" x="0" y="204">{t.deep}</text>
                <path className="ghost" d={wave.d} />
                <path ref={pathRef} className="path" d={wave.d} pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: reduced ? 0 : 1 }} />
                <circle ref={dotRef} cx={wave.x0} cy="40" r="9" fill="#FDE68A" />
                {Array.from({ length: 5 }, (_, i) => (
                  <text
                    key={i}
                    ref={(el) => {
                      cycleRefs.current[i] = el;
                    }}
                    className="cyc"
                    x={wave.x0 + wave.w * (i + 0.5)}
                    y="240"
                    textAnchor="middle"
                  >
                    {narrow ? i + 1 : `${t.cycle} ${i + 1}`}
                  </text>
                ))}
                <g ref={bracketRef} className="ln-sk">
                  <path pathLength={1} d={`M${wave.x0 + 4} 28 q2 -10 10 -10 L${wave.x0 + wave.w - 14} 18 q8 0 10 10 M${wave.x0 + wave.w / 2} 18 l0 -7`} />
                  <text x={wave.x0 + wave.w / 2} y="2" textAnchor="middle" fontSize={narrow ? 28 : 24}>
                    {t.sk.cycle}
                  </text>
                </g>
                <g ref={wakeNoteRef} className="ln-sk">
                  <path
                    pathLength={1}
                    d={`M${wave.alarmX - 150} 150 C ${wave.alarmX - 90} 140, ${wave.alarmX - 40} 112, ${wave.alarmX - 22} 62 M${wave.alarmX - 34} 72 L${wave.alarmX - 22} 60 L${wave.alarmX - 13} 75`}
                  />
                  <text x={wave.alarmX - 150} y="176" textAnchor="middle" fontSize={narrow ? 28 : 24}>
                    {t.sk.wake}
                  </text>
                </g>
                <g ref={alarmRef} className="alarm">
                  <circle cx={wave.alarmX} cy="40" r="16" fill="#FDBA74" />
                  <path d={`M${wave.alarmX - 8} 40h16M${wave.alarmX} 32v8`} stroke="#1E1B4B" strokeWidth="3" strokeLinecap="round" />
                  <text x={wave.alarmX} y="14" textAnchor="end" fill="#FDE68A" fontWeight="700" fontSize="14">
                    {t.wakeUp}
                  </text>
                </g>
              </svg>
            </div>
            <div className="ln-note">
              <span>
                <b>{t.nightNote[0]}</b>
              </span>
              <span>
                <b>{t.nightNote[1]}</b>
              </span>
              <span>{t.nightNote[2]}</span>
            </div>
          </div>
        </section>

        {/* Before bed · tap the things in the room, like the Dashboard's quick log */}
        <section id="ln-kebiasaan" className="ln-ch ln-split" aria-labelledby="ln-h-kebiasaan">
          <div>
            <span className="ln-hour">{t.habitHour}</span>
            <h2 id="ln-h-kebiasaan">
              {t.habitTitle[0]}
              <span className="ln-grad">{t.habitTitle[1]}</span>
            </h2>
            <p className="ln-lead">{t.habitLead}</p>
            <div className="ln-tape" aria-live="polite">
              {logged.length ? (
                <ol>
                  {logged.map((x) => (
                    <li key={x.kind}>
                      <time>{x.time}</time>
                      {habitLabel(x.kind)} {t.logged}
                    </li>
                  ))}
                </ol>
              ) : (
                <p>{t.habitEmpty}</p>
              )}
            </div>
            <p className="ln-small" style={{ marginTop: 8 }}>
              {t.habitDemo}
            </p>
          </div>
          <div className="ln-room">
            <Sketch
              show={reached >= 2 && logged.length === 0}
              className="ln-sk-tap"
              w={170}
              h={90}
              labels={[{ x: 42, y: 28, text: t.sk.tap, rotate: -6, size: 30 }]}
              paths={['M44 42 C 30 58, 16 62, 3 68', 'M11 59 L2 68 L13 72']}
            />
            {ACTIVITY_KINDS.map((kind, i) => {
              const on = logged.some((x) => x.kind === kind);
              return (
                <button key={kind} type="button" className="ln-thing" style={ROOM_SPOTS[i]} aria-pressed={on} onClick={() => toggleHabit(kind)}>
                  <span className="ln-orb">
                    <Icon name={ACTIVITY_META[kind].icon} />
                  </span>
                  <b>{habitLabel(kind)}</b>
                </button>
              );
            })}
          </div>
        </section>

        {/* 06:00 · the morning question and the week chart */}
        <section id="ln-fajar" className="ln-ch ln-split" aria-labelledby="ln-h-fajar">
          <div>
            <span className="ln-hour">{t.dawnHour}</span>
            <h2 id="ln-h-fajar">
              {t.dawnTitle[0]}
              <span className="ln-grad">{t.dawnTitle[1]}</span>
            </h2>
            <p className="ln-lead">{t.dawnLead}</p>
            <div className="ln-faces-wrap">
            <Sketch
              show={reached >= 3 && mood === null}
              className="ln-sk-pick"
              w={170}
              h={64}
              labels={[{ x: 40, y: 26, text: t.sk.pick, rotate: -5, size: 28 }]}
              paths={['M38 34 C 22 40, 14 48, 10 62', 'M5 52 L10 63 L18 55']}
            />
            <div className="ln-faces" role="group" aria-label={t.moodGroup}>
              {[1, 2, 3, 4, 5].map((v) => (
                <button key={v} type="button" className="ln-face" aria-pressed={mood === v} onClick={() => setMood(v)}>
                  <Icon name={MOOD_ICONS[v - 1]} />
                  <span>{freshness[v].title}</span>
                </button>
              ))}
            </div>
            </div>
            <p className="ln-said" aria-live="polite">
              {mood ? t.moodSaid(freshness[mood].title) : ''}
            </p>
          </div>
          <div className="ln-week">
            <span className="tag">{t.sample}</span>
            <Sketch
              show={mood !== null}
              className="ln-sk-today"
              w={190}
              h={72}
              labels={[{ x: 0, y: 26, text: t.sk.today, rotate: -4, size: 26 }]}
              paths={['M128 36 C 150 42, 162 50, 172 66', 'M161 63 L173 67 L173 55']}
            />
            <ul className="ln-bars">
              {SAMPLE_WEEK.map((v, i) => (
                <li key={i}>
                  <i style={{ height: `${v * 20}%` }}></i>
                  <span>{weekDays[i]}</span>
                </li>
              ))}
              <li className="today">
                <i style={{ height: `${mood ? mood * 20 : 3}%` }}></i>
                <span>{t.today}</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Morning · the invitation, the menus and the FAQ */}
        <section id="ln-mulai" className="ln-ch ln-cta" aria-labelledby="ln-h-mulai">
          <span className="ln-hour">{t.ctaHour}</span>
          <h2 id="ln-h-mulai">{t.ctaTitle}</h2>
          <p className="ln-lead">{t.ctaLead}</p>
          <div className="ln-row">
            <Sketch
              show={reached >= 4}
              className="ln-sk-start dark"
              w={170}
              h={70}
              labels={[{ x: 0, y: 26, text: t.sk.start, rotate: -6, size: 28 }]}
              paths={['M84 34 C 112 42, 140 46, 166 42', 'M155 34 L167 42 L156 50']}
            />
            {signedIn ? (
              <button type="button" className="ln-btn ln-btn-dark" onClick={() => onEnter('portal')}>
                {t.signIn}
                <Icon name="arrow_forward" className="text-[18px]" />
              </button>
            ) : cloudAvailable ? (
              <>
                <button type="button" className="ln-btn ln-btn-dark" onClick={() => onEnter('portal')}>
                  {t.ctaSignUp}
                  <Icon name="arrow_forward" className="text-[18px]" />
                </button>
                <button type="button" className="ln-btn ln-btn-soft" onClick={() => onEnter('dashboard')}>
                  {t.ctaTry}
                </button>
              </>
            ) : (
              <button type="button" className="ln-btn ln-btn-dark" onClick={() => onEnter('dashboard')}>
                {t.ctaStart}
                <Icon name="arrow_forward" className="text-[18px]" />
              </button>
            )}
          </div>
          <div className="ln-facts">
            {t.facts.map((f) => (
              <span key={f}>{f}</span>
            ))}
          </div>

          <div className="ln-menus">
            <h2>{t.toolsTitle}</h2>
            <ul>
              {TOOLS.map((tool) => (
                <li key={tool}>
                  <h3>
                    <Icon name={TOOL_ICONS[tool]} />
                    {app.nav[tool]}
                  </h3>
                  <p>{t.tools[tool]}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="ln-faq">
            <h2 style={{ fontSize: 'clamp(22px,2.4vw,30px)', margin: '0 0 14px' }}>{t.faqTitle}</h2>
            {t.faq.map((item) => (
              <details key={item.q}>
                <summary>
                  {item.q}
                  <Icon name="expand_more" className="text-[20px]" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <div className="ln-foot">
        <Footer />
      </div>
    </div>
  );
};

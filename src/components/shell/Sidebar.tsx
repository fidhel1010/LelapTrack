import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActiveTab, UserProfile } from '../../types/index.ts';
import { appText } from '../../i18n/app.ts';
import { Dict, formatDuration, useLocale, useText } from '../../i18n/context.tsx';
import { recommendedSchedule } from '../../lib/insights.ts';
import { clockInTimezone, minutesNowInTimezone, timezoneLabel } from '../../lib/timezone.ts';
import { useNow } from '../../hooks/useNow.ts';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.ts';
import { Icon } from '../ui.tsx';
import { circadianPhase } from '../profile/ProfileHero.tsx';
import { GrandpaNapScene, HospitalNightScene, KidPatientCartoon } from '../illustrations/HealthIllustrations.tsx';

/*
 * App navigation chrome around the views:
 * - Sidebar: fixed left rail from xl up (menu, live clock, illustrated banner);
 * - MobileDrawer: the same content as a slide-over below xl;
 * - MobileTabBar: thumb-reachable bottom bar below md.
 * Routing stays in App (onSelect = navigate), so `?tab=` behaves exactly as before.
 */

export const NAV_IDS = ['dashboard', 'jurnal-harian', 'kalkulator-siklus', 'histori', 'profil'] as const;
type NavId = (typeof NAV_IDS)[number];
type Phase = ReturnType<typeof circadianPhase>['phase'];

const NAV_ICONS: Record<NavId, string> = {
  dashboard: 'space_dashboard',
  'jurnal-harian': 'edit_note',
  'kalkulator-siklus': 'calculate',
  histori: 'insights',
  profil: 'account_circle',
};

type Slide = { kicker: string; title: string; body: string; cta: string };

const TEXT: Dict<{
  menu: string;
  short: Record<NavId, string>;
  live: string;
  phase: Record<Phase, string>;
  windowLine: (bed: string, wake: string) => string;
  untilBed: (d: string) => string;
  restWell: string;
  banner: string;
  slides: Slide[];
  slideOf: (i: number, n: number) => string;
  goTo: (i: number) => string;
  pause: string;
  play: string;
  quick: string;
  tabbar: string;
  adminGroup: string;
  adminPanel: string;
}> = {
  id: {
    menu: 'Menu',
    short: { dashboard: 'Beranda', 'jurnal-harian': 'Catat', 'kalkulator-siklus': 'Siklus', histori: 'Histori', profil: 'Profil' },
    live: 'Sekarang',
    phase: { sleep: 'Waktunya tidur', winddown: 'Bersiap tidur', morning: 'Fase bangun', active: 'Fase aktif' },
    windowLine: (bed, wake) => `Tidur ${bed} · bangun ${wake}`,
    untilBed: (d) => `${d} lagi menuju jam tidur`,
    restWell: 'Selamat beristirahat, jaga lampu tetap redup.',
    banner: 'Sorotan kesehatan tidur',
    slides: [
      {
        kicker: 'Tidur sehat sejak kecil',
        title: 'Tidur cukup, tubuh pulih',
        body: 'Orang dewasa umumnya butuh 7–9 jam tidur, anak-anak lebih lama. Catat malammu agar polanya terlihat.',
        cta: 'Catat tidur malam ini',
      },
      {
        kicker: 'Klinik tidur malam',
        title: 'Ritme stabil, pagi lebih segar',
        body: 'Bangun di akhir siklus 90 menit bisa membuat pagi terasa lebih ringan.',
        cta: 'Hitung siklus',
      },
      {
        kicker: 'Nyenyak di segala usia',
        title: 'Lihat perkembanganmu',
        body: 'Grafik tren membantu menemukan kebiasaan yang membuat tidurmu lebih nyenyak.',
        cta: 'Buka histori',
      },
    ],
    slideOf: (i, n) => `${i} dari ${n}`,
    goTo: (i) => `Tampilkan sorotan ${i}`,
    pause: 'Jeda sorotan',
    play: 'Putar sorotan',
    quick: 'Pengaturan cepat',
    tabbar: 'Navigasi cepat',
    adminGroup: 'Admin',
    adminPanel: 'Panel admin',
  },
  en: {
    menu: 'Menu',
    short: { dashboard: 'Home', 'jurnal-harian': 'Log', 'kalkulator-siklus': 'Cycles', histori: 'History', profil: 'Profile' },
    live: 'Now',
    phase: { sleep: 'Sleep time', winddown: 'Wind down', morning: 'Wake phase', active: 'Active phase' },
    windowLine: (bed, wake) => `Bed ${bed} · wake ${wake}`,
    untilBed: (d) => `${d} until bedtime`,
    restWell: 'Rest well, keep the lights low.',
    banner: 'Sleep health highlights',
    slides: [
      {
        kicker: 'Healthy sleep from day one',
        title: 'Enough sleep, full recovery',
        body: 'Most adults need 7–9 hours of sleep, and children need more. Log your nights so the pattern shows.',
        cta: 'Log tonight',
      },
      {
        kicker: 'Night clinic',
        title: 'Steady rhythm, fresher mornings',
        body: 'Waking at the end of a 90-minute cycle can make mornings feel lighter.',
        cta: 'Plan cycles',
      },
      {
        kicker: 'Restful at every age',
        title: 'See your progress',
        body: 'Trend charts help you spot the habits that make your sleep deeper.',
        cta: 'Open history',
      },
    ],
    slideOf: (i, n) => `${i} of ${n}`,
    goTo: (i) => `Show highlight ${i}`,
    pause: 'Pause highlights',
    play: 'Play highlights',
    quick: 'Quick settings',
    tabbar: 'Quick navigation',
    adminGroup: 'Admin',
    adminPanel: 'Admin panel',
  },
};

const SLIDE_ART = [KidPatientCartoon, HospitalNightScene, GrandpaNapScene];
const SLIDE_TARGET: ActiveTab[] = ['jurnal-harian', 'kalkulator-siklus', 'histori'];
const SLIDE_ICON = ['edit_note', 'calculate', 'insights'];
const SLIDE_MS = 7000;

/** Logo button (pulsing dot + wordmark) that leads home. */
export const Brand: React.FC<{ onHome: () => void; className?: string; tone?: 'default' | 'onDark' }> = ({
  onHome,
  className = '',
  tone = 'default',
}) => {
  const app = useText(appText);
  return (
    <button type="button" onClick={onHome} className={`flex items-center gap-2 text-left ${className}`} aria-label={app.homeAria}>
      <span className="relative flex w-3 h-3" aria-hidden="true">
        <span className="absolute -inset-1 rounded-full bg-bio-2/35 motion-safe:animate-pulse-soft"></span>
        <span className="relative w-3 h-3 rounded-full bg-linear-to-br from-bio-2 to-circadian"></span>
      </span>
      <span className={`font-display font-bold text-lg sm:text-xl tracking-tight uppercase ${tone === 'onDark' ? 'text-white' : 'text-ink'}`}>
        Lelap
        <span
          className={`bg-linear-to-r bg-clip-text text-transparent ${tone === 'onDark' ? 'from-teal-300 to-indigo-300' : 'from-bio to-brand'}`}
        >
          Track
        </span>
      </span>
    </button>
  );
};

/** Vertical menu with a gradient pill that slides to the active item. */
const SidebarNav: React.FC<{ activeTab: ActiveTab; onSelect: (tab: ActiveTab) => void; isAdmin?: boolean }> = ({
  activeTab,
  onSelect,
  isAdmin,
}) => {
  const t = useText(TEXT);
  const app = useText(appText);
  const { lang } = useLocale();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ top: number; height: number } | null>(null);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const measure = () => {
      const el = wrap?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!wrap || !el || !el.offsetHeight) return setPill(null);
      const a = wrap.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      setPill({ top: b.top - a.top, height: b.height });
    };
    measure();
    const frame = requestAnimationFrame(() => setReady(true));
    const observer = typeof ResizeObserver !== 'undefined' && wrap ? new ResizeObserver(measure) : null;
    if (wrap) observer?.observe(wrap);
    void document.fonts?.ready.then(measure);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [activeTab, lang]);

  return (
    <nav aria-label={app.mainNav} data-tour="nav">
      <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-200/70">{t.menu}</p>
      <div ref={wrapRef} className="relative">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 rounded-xl bg-white/[0.11] ring-1 ring-white/15 shadow-[0_12px_28px_-16px_rgba(0,0,0,0.7)] ${
            ready ? 'transition-[transform,height,opacity] duration-300 ease-out' : ''
          } ${pill ? 'opacity-100' : 'opacity-0'}`}
          style={{ height: pill?.height ?? 0, transform: `translateY(${pill?.top ?? 0}px)` }}
        >
          <span className="absolute left-0 inset-y-2.5 w-1 rounded-r-full bg-teal-300"></span>
        </span>
        <ul className="relative space-y-1">
          {NAV_IDS.map((id) => {
            const active = activeTab === id;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onSelect(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`group w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                    active ? 'text-white' : 'text-indigo-100/80 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      active ? 'bg-teal-300/15 text-teal-200' : 'bg-white/[0.06] text-indigo-200 group-hover:text-white'
                    }`}
                  >
                    <Icon name={NAV_ICONS[id]} filled={active} className="text-[19px]" />
                  </span>
                  <span className="flex-1 text-left">{app.nav[id]}</span>
                  {active && <Icon name="chevron_right" className="text-[18px] opacity-80" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {isAdmin && <AdminNavItem active={activeTab === 'admin'} onSelect={() => onSelect('admin')} />}
    </nav>
  );
};

/** Shown only to admins: the same sign-in and the same menu, plus the admin panel. */
const AdminNavItem: React.FC<{ active: boolean; onSelect: () => void }> = ({ active, onSelect }) => {
  const t = useText(TEXT);
  return (
    <div className="mt-5">
      <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300/90">{t.adminGroup}</p>
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? 'page' : undefined}
        className={`group relative w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium transition-colors ${
          active
            ? 'text-white bg-white/[0.11] ring-1 ring-white/15 shadow-[0_12px_28px_-16px_rgba(0,0,0,0.7)]'
            : 'text-indigo-100/80 hover:text-white hover:bg-white/[0.06]'
        }`}
      >
        {active && <span aria-hidden="true" className="absolute left-0 inset-y-2.5 w-1 rounded-r-full bg-amber-300"></span>}
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
            active ? 'bg-amber-300/15 text-amber-200' : 'bg-white/[0.06] text-amber-200/80 group-hover:text-white'
          }`}
        >
          <Icon name="admin_panel_settings" filled={active} className="text-[19px]" />
        </span>
        <span className="flex-1 text-left">{t.adminPanel}</span>
        {active && <Icon name="chevron_right" className="text-[18px] opacity-80" />}
      </button>
    </div>
  );
};

/** Live clock with the circadian phase and a bar that fills toward bedtime. */
const LiveCard: React.FC<{ user: UserProfile }> = ({ user }) => {
  const t = useText(TEXT);
  const { lang } = useLocale();
  const now = useNow(15_000);
  const tz = timezoneLabel(user.timezone);
  const rec = recommendedSchedule(user.wakeTimeAnchor, user.targetSleepHours);
  const { phase, untilBed } = circadianPhase(minutesNowInTimezone(user.timezone, now), rec.bedtime, rec.wakeTime);
  const towardBed = Math.max(0.02, 1 - untilBed / (24 * 60));

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
      <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-teal-400/20 blur-2xl"></div>
      <div className="relative flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inset-0 rounded-full bg-teal-300 opacity-70 motion-safe:animate-ping"></span>
            <span className="relative h-2 w-2 rounded-full bg-teal-300"></span>
          </span>
          {t.live}
        </span>
        <span className="text-[11px] font-semibold text-teal-200">{t.phase[phase]}</span>
      </div>
      <p className="relative mt-1.5 font-display text-3xl font-bold text-white tabular-nums">
        {clockInTimezone(user.timezone, now)} <span className="text-xs font-semibold text-indigo-200">{tz}</span>
      </p>
      <p className="relative text-xs text-indigo-100/90">{t.windowLine(rec.bedtime, rec.wakeTime)}</p>
      <div className="relative mt-3 h-1.5 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
        <div
          className="h-full rounded-full bg-linear-to-r from-teal-300 to-indigo-300 transition-[width] duration-700"
          style={{ width: `${(phase === 'sleep' ? 1 : towardBed) * 100}%` }}
        ></div>
      </div>
      <p className="relative mt-1.5 text-[11px] text-indigo-200/90">
        {phase === 'sleep' ? t.restWell : t.untilBed(formatDuration(untilBed, lang))}
      </p>
    </div>
  );
};

/**
 * Illustrated highlights (a sleepy child, the hospital at night, grandpa's nap) that rotate
 * every few seconds. Rotation pauses on hover/focus, via the pause button, and is off under
 * prefers-reduced-motion; the dots always work.
 */
export const SidebarBanner: React.FC<{ onNavigate: (tab: ActiveTab) => void }> = ({ onNavigate }) => {
  const t = useText(TEXT);
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const count = t.slides.length;
  const autoplay = !reduced && !paused;

  useEffect(() => {
    if (!autoplay || holding) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => window.clearInterval(id);
  }, [autoplay, holding, count]);

  const slide = t.slides[index];
  const Art = SLIDE_ART[index];

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.banner}
      onMouseEnter={() => setHolding(true)}
      onMouseLeave={() => setHolding(false)}
      onFocus={() => setHolding(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHolding(false);
      }}
      className="relative overflow-hidden rounded-2xl night-panel text-white ring-1 ring-white/15 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.12)]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(1px_1px_at_20px_30px,#fff,transparent),radial-gradient(1px_1px_at_120px_70px,#fff,transparent),radial-gradient(1.5px_1.5px_at_200px_20px,#c4b5fd,transparent)]"></div>
      <div aria-live={autoplay ? 'off' : 'polite'} className="relative">
        <div key={index} role="group" aria-roledescription="slide" aria-label={t.slideOf(index + 1, count)} className="motion-safe:animate-slide-in">
          <div className="h-36 px-3 pt-3">
            <Art className="h-full w-full motion-safe:animate-float" />
          </div>
          <div className="min-h-[9.5rem] px-4 pt-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-200">{slide.kicker}</p>
            <h3 className="mt-1 font-display text-base font-bold leading-snug">{slide.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-indigo-100">{slide.body}</p>
            <button
              type="button"
              onClick={() => onNavigate(SLIDE_TARGET[index])}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-indigo-700 shadow-lg shadow-indigo-950/30 transition-[background-color,translate] hover:bg-indigo-50 motion-safe:hover:-translate-y-px"
            >
              <Icon name={SLIDE_ICON[index]} className="text-[16px]" />
              {slide.cta}
            </button>
          </div>
        </div>
      </div>
      <div className="relative flex items-center justify-between px-3 pb-2 pt-1">
        <div className="flex items-center">
          {t.slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={t.goTo(i + 1)}
              aria-current={i === index ? 'true' : undefined}
              className="group flex h-7 items-center px-1"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ${
                  i === index ? 'w-6 bg-white' : 'w-1.5 bg-white/40 group-hover:bg-white/70'
                }`}
              ></span>
            </button>
          ))}
        </div>
        {!reduced && (
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? t.play : t.pause}
            aria-pressed={paused}
            className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 hover:text-white hover:bg-white/10"
          >
            <Icon name={paused ? 'play_arrow' : 'pause'} className="text-[16px]" />
          </button>
        )}
      </div>
    </section>
  );
};

/**
 * Menu, optional live card and the banner. Children never shrink: the body scrolls instead.
 * The xl rail leaves the live card out because the header already shows the clock and phase.
 */
const SidebarBody: React.FC<{
  activeTab: ActiveTab;
  onSelect: (tab: ActiveTab) => void;
  user: UserProfile;
  live?: boolean;
  extra?: React.ReactNode;
  isAdmin?: boolean;
}> = ({ activeTab, onSelect, user, live = true, extra, isAdmin }) => (
  <div className="relative flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-5 flex flex-col gap-5 *:shrink-0 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent]">
    <SidebarNav activeTab={activeTab} onSelect={onSelect} isAdmin={isAdmin} />
    {live && <LiveCard user={user} />}
    {extra}
    <div className="mt-auto">
      <SidebarBanner onNavigate={onSelect} />
    </div>
  </div>
);

/** Fixed left rail from xl up, below the header band (which carries the logo). */
export const Sidebar: React.FC<{ activeTab: ActiveTab; onSelect: (tab: ActiveTab) => void; user: UserProfile; isAdmin?: boolean; open?: boolean }> = ({
  open = true,
  ...props
}) => (
  <div
    id="lt-rail"
    inert={!open}
    aria-hidden={!open || undefined}
    className={`lt-rail no-print hidden xl:flex fixed top-20 bottom-0 left-0 z-40 w-72 flex-col night-rail text-white border-r border-white/10 transition-[translate,opacity,box-shadow] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none ${
      open ? 'translate-x-0 opacity-100 shadow-[18px_0_40px_-30px_rgba(15,23,42,0.9)] lt-rail-open' : '-translate-x-full opacity-0 shadow-none'
    }`}
  >
    <div aria-hidden="true" className="rail-stars pointer-events-none absolute inset-0"></div>
    <SidebarBody {...props} live={false} />
  </div>
);

/** Slide-over version of the sidebar below xl. Rendered only while open. */
export const MobileDrawer: React.FC<{
  activeTab: ActiveTab;
  onSelect: (tab: ActiveTab) => void;
  user: UserProfile;
  onClose: () => void;
  quickSettings?: React.ReactNode;
  isAdmin?: boolean;
}> = ({ activeTab, onSelect, user, onClose, quickSettings, isAdmin }) => {
  const t = useText(TEXT);
  const app = useText(appText);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div id="mobile-menu" className="no-print fixed inset-0 z-[60] xl:hidden" role="dialog" aria-modal="true" aria-label={app.mainNav}>
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm motion-safe:animate-fade" onClick={onClose} aria-hidden="true"></div>
      <div className="absolute inset-y-0 left-0 w-[19.5rem] max-w-[88vw] flex flex-col night-rail text-white border-r border-white/10 shadow-2xl motion-safe:animate-drawer">
        <div aria-hidden="true" className="rail-stars pointer-events-none absolute inset-0"></div>
        <div className="relative h-16 sm:h-20 shrink-0 flex items-center justify-between px-5 border-b border-white/10">
          <Brand onHome={() => onSelect('dashboard')} tone="onDark" />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={app.closeMenu}
            className="p-2 rounded-control text-indigo-100 hover:text-white bg-white/5 hover:bg-white/15 border border-white/15"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>
        <SidebarBody
          activeTab={activeTab}
          onSelect={onSelect}
          user={user}
          isAdmin={isAdmin}
          extra={
            quickSettings && (
              <div className="sm:hidden">
                <p className="px-1 mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-200/70">{t.quick}</p>
                {quickSettings}
              </div>
            )
          }
        />
      </div>
    </div>
  );
};

/** Bottom navigation for phones, with a raised "log sleep" button in the middle. */
export const MobileTabBar: React.FC<{ activeTab: ActiveTab; onSelect: (tab: ActiveTab) => void }> = ({ activeTab, onSelect }) => {
  const t = useText(TEXT);
  const app = useText(appText);
  return (
    <nav
      aria-label={t.tabbar}
      data-tour="nav"
      className="lt-vt-tabbar no-print md:hidden fixed inset-x-0 bottom-0 z-40 night-band text-white border-t border-white/10 shadow-[0_-12px_30px_-18px_rgba(15,23,42,0.7)] pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5 h-16">
        {NAV_IDS.map((id) => {
          const active = activeTab === id;
          if (id === 'jurnal-harian') {
            return (
              <li key={id} className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => onSelect(id)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={app.nav[id]}
                  className="-mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-indigo-700 ring-4 ring-[#5e3470] dark:ring-[#172554] shadow-[0_14px_30px_-12px_rgba(15,23,42,0.8)] transition-transform motion-safe:active:scale-95"
                >
                  <Icon name="add" className="text-[30px]" />
                </button>
                <span className={`mt-0.5 text-[10px] font-semibold ${active ? 'text-white' : 'text-indigo-200'}`} aria-hidden="true">
                  {t.short[id]}
                </span>
              </li>
            );
          }
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onSelect(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative h-full w-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                  active ? 'text-white' : 'text-indigo-200 hover:text-white'
                }`}
              >
                {active && (
                  <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-teal-300 motion-safe:animate-pop"></span>
                )}
                <Icon name={NAV_ICONS[id]} filled={active} className="text-[22px]" />
                {t.short[id]}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

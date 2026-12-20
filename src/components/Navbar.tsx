import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActiveTab, UserProfile } from '../types/index.ts';
import { appText } from '../i18n/app.ts';
import { Dict, formatDuration, useLocale, useText } from '../i18n/context.tsx';
import { Notice } from '../lib/notices.ts';
import { recommendedSchedule } from '../lib/insights.ts';
import { clockInTimezone, minutesNowInTimezone } from '../lib/timezone.ts';
import { useNow } from '../hooks/useNow.ts';
import { Icon } from './ui.tsx';
import { circadianPhase } from './profile/ProfileHero.tsx';
import { Brand, MobileDrawer, MobileTabBar, Sidebar } from './shell/Sidebar.tsx';

type DayPart = 'morning' | 'noon' | 'afternoon' | 'night';
type Phase = ReturnType<typeof circadianPhase>['phase'];

const HEADER: Dict<{
  part: Record<DayPart, string>;
  hello: (part: string, name: string) => string;
  phase: Record<Phase, string>;
  bedIn: (d: string) => string;
  wakeAt: (time: string) => string;
  logCta: string;
  live: string;
}> = {
  id: {
    part: { morning: 'Selamat pagi', noon: 'Selamat siang', afternoon: 'Selamat sore', night: 'Selamat malam' },
    hello: (part, name) => (name ? `${part}, ${name}` : part),
    phase: { sleep: 'Waktunya tidur', winddown: 'Bersiap tidur', morning: 'Fase bangun', active: 'Fase aktif' },
    bedIn: (d) => `tidur dalam ${d}`,
    wakeAt: (time) => `bangun ${time}`,
    logCta: 'Catat tidur',
    live: 'Status sirkadian',
  },
  en: {
    part: { morning: 'Good morning', noon: 'Good afternoon', afternoon: 'Good afternoon', night: 'Good evening' },
    hello: (part, name) => (name ? `${part}, ${name}` : part),
    phase: { sleep: 'Sleep time', winddown: 'Wind down', morning: 'Wake phase', active: 'Active phase' },
    bedIn: (d) => `bed in ${d}`,
    wakeAt: (time) => `wake ${time}`,
    logCta: 'Log sleep',
    live: 'Circadian status',
  },
};

const PART_ICON: Record<DayPart, string> = {
  morning: 'wb_twilight',
  noon: 'light_mode',
  afternoon: 'partly_cloudy_day',
  night: 'bedtime',
};

function dayPart(minutes: number): DayPart {
  const h = minutes / 60;
  if (h >= 4 && h < 10) return 'morning';
  if (h >= 10 && h < 15) return 'noon';
  if (h >= 15 && h < 18) return 'afternoon';
  return 'night';
}

interface NavbarProps {
  /** xl sidebar shown (true) or tucked away. */
  railOpen?: boolean;
  onToggleRail?: () => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  user: UserProfile;
  notices: Notice[];
  seenNotices: string[];
  onMarkSeen: (ids: string[]) => void;
  signedIn: boolean;
  /** Shows the admin panel in the menu (the API checks the role again on every request). */
  isAdmin?: boolean;
  cloudAvailable: boolean;
  onSignOut: () => void;
  onPatchUser: (patch: Partial<UserProfile>) => void;
  dark: boolean;
}

/** Closes a popover on outside click or Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);
  return ref;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  user,
  notices,
  seenNotices,
  onMarkSeen,
  signedIn,
  isAdmin = false,
  cloudAvailable,
  onSignOut,
  onPatchUser,
  dark: darkNow,
  railOpen = true,
  onToggleRail,
}) => {
  const t = useText(appText);
  const h = useText(HEADER);
  const { lang, tzLabel } = useLocale();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const noticesRef = useDismiss(noticesOpen, () => setNoticesOpen(false));
  const userRef = useDismiss(userMenuOpen, () => setUserMenuOpen(false));
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const now = useNow(15_000);

  const unseen = notices.filter((n) => !seenNotices.includes(n.id));
  const firstName = user.displayName.trim().split(/\s+/)[0] ?? '';
  const minutesNow = minutesNowInTimezone(user.timezone, now);
  const part = dayPart(minutesNow);
  const greeting = h.hello(h.part[part], firstName);
  const rec = recommendedSchedule(user.wakeTimeAnchor, user.targetSleepHours);
  const { phase, untilBed } = circadianPhase(minutesNow, rec.bedtime, rec.wakeTime);
  const phaseDetail = phase === 'sleep' ? h.wakeAt(rec.wakeTime) : h.bedIn(formatDuration(untilBed, lang));
  const dateLine = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: user.timezone,
  }).format(now);

  const go = (tab: ActiveTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    setNoticesOpen(false);
  };

  const closeDrawer = useCallback(() => {
    setMobileMenuOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  const renderNotice = (n: Notice) => {
    switch (n.kind) {
      case 'missing-today':
        return (
          <div className="p-2.5 rounded-lg bg-warn-bg border-l-2 border-warn text-xs">
            <p className="font-semibold text-ink">{t.noticeMissingTitle}</p>
            <p className="text-muted text-[11px] mt-0.5">{t.noticeMissingBody}</p>
            <button type="button" onClick={() => go('jurnal-harian')} className="mt-1 text-[11px] font-bold text-brand underline">
              {t.noticeMissingAction}
            </button>
          </div>
        );
      case 'bedtime':
        return (
          <div className="p-2.5 rounded-lg bg-soft border-l-2 border-brand-2 text-xs">
            <p className="font-semibold text-ink">{t.noticeBedtimeTitle}</p>
            <p className="text-muted text-[11px] mt-0.5">{t.noticeBedtimeBody(n.bedtime, n.wakeTime, n.cycles, tzLabel)}</p>
          </div>
        );
      case 'consistency':
        return (
          <div className="p-2.5 rounded-lg bg-ok-bg border-l-2 border-ok text-xs">
            <p className="font-semibold text-ink">{t.noticeConsistencyTitle(n.score)}</p>
            <p className="text-muted text-[11px] mt-0.5">{t.noticeConsistencyBody}</p>
          </div>
        );
      case 'sleep-debt':
        return (
          <div className="p-2.5 rounded-lg bg-warn-bg border-l-2 border-warn text-xs">
            <p className="font-semibold text-ink">{t.noticeDebtTitle}</p>
            <p className="text-muted text-[11px] mt-0.5">{t.noticeDebtBody(formatDuration(Math.abs(n.minutes), lang))}</p>
          </div>
        );
    }
  };

  // Icon buttons sit on the night-sky header band in both themes.
  const iconButton =
    'p-2 rounded-control text-indigo-100 hover:text-white bg-white/5 hover:bg-white/15 border border-white/15 hover:border-white/30 transition-colors relative';

  const quickSettings = (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={() => onPatchUser({ language: lang === 'id' ? 'en' : 'id' })}
        className="py-2 px-3 rounded-xl text-sm font-semibold border border-white/15 bg-white/5 text-white hover:bg-white/15"
      >
        {lang === 'id' ? 'English' : 'Bahasa Indonesia'}
      </button>
      <button
        type="button"
        onClick={() => onPatchUser({ theme: darkNow ? 'light' : 'dark' })}
        className="py-2 px-3 rounded-xl text-sm font-semibold border border-white/15 bg-white/5 text-white hover:bg-white/15 inline-flex items-center justify-center gap-2"
      >
        <Icon name={darkNow ? 'light_mode' : 'dark_mode'} />
        {darkNow ? (lang === 'id' ? 'Mode terang' : 'Light mode') : lang === 'id' ? 'Mode gelap' : 'Dark mode'}
      </button>
    </div>
  );

  return (
    <>
      <Sidebar activeTab={activeTab} onSelect={go} user={user} isAdmin={isAdmin} open={railOpen} />
      <header className="lt-vt-header no-print fixed top-0 inset-x-0 z-50 night-band text-white shadow-[0_16px_36px_-18px_rgba(15,23,42,0.75)]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="header-stars absolute inset-0 motion-safe:animate-twinkle"></div>
          <div className="absolute -top-24 left-[34%] h-44 w-80 rounded-full bg-indigo-400/25 blur-3xl motion-safe:animate-aura-drift"></div>
          <div className="absolute -top-24 right-[8%] h-44 w-56 rounded-full bg-teal-400/20 blur-3xl motion-safe:animate-aura-drift [animation-delay:-7s]"></div>
        </div>
        <span aria-hidden="true" className="beam-line pointer-events-none absolute inset-x-0 bottom-0 h-0.5"></span>
        <div className="relative h-16 sm:h-20 flex">
          {/* Logo column above the xl sidebar */}
          <div
            className={`hidden xl:flex shrink-0 items-center gap-2 pl-6 pr-3 border-r transition-[width,border-color] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none ${
              railOpen ? 'w-72 border-white/10' : 'w-60 border-transparent'
            }`}
          >
            <Brand onHome={() => go('dashboard')} tone="onDark" className="min-w-0" />
            {onToggleRail && (
              <button
                type="button"
                onClick={onToggleRail}
                aria-expanded={railOpen}
                aria-controls="lt-rail"
                aria-label={lang === 'id' ? (railOpen ? 'Sembunyikan menu samping' : 'Tampilkan menu samping') : railOpen ? 'Hide side menu' : 'Show side menu'}
                title={lang === 'id' ? (railOpen ? 'Sembunyikan menu' : 'Tampilkan menu') : railOpen ? 'Hide menu' : 'Show menu'}
                className={`ml-auto ${iconButton} group`}
              >
                <Icon
                  name={railOpen ? 'left_panel_close' : 'left_panel_open'}
                  className="text-[20px] transition-transform duration-300 motion-safe:group-hover:scale-110"
                />
              </button>
            )}
          </div>
          <div className="flex-1 min-w-0 max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`xl:hidden ${iconButton}`}
              aria-label={mobileMenuOpen ? t.closeMenu : t.openMenu}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
            >
              <Icon name={mobileMenuOpen ? 'close' : 'menu'} className="text-[20px]" />
            </button>
            <Brand onHome={() => go('dashboard')} tone="onDark" className="xl:hidden" />
            <div className="hidden xl:flex items-center gap-3 min-w-0">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20 text-indigo-50"
              >
                <Icon name={PART_ICON[part]} filled className="text-[22px] motion-safe:animate-float" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-lg font-bold text-white truncate max-w-[18rem]">{greeting}</p>
                <p className="text-xs text-indigo-100/90 first-letter:uppercase">{dateLine}</p>
              </div>
            </div>
          </div>

          <div
            className="hidden lg:flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 pl-2.5 pr-3.5 py-1.5 text-xs text-indigo-50 backdrop-blur-md"
            title={h.live}
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inset-0 rounded-full bg-teal-300 opacity-75 motion-safe:animate-ping"></span>
              <span className="relative h-2 w-2 rounded-full bg-teal-300"></span>
            </span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {clockInTimezone(user.timezone, now)} <span className="text-indigo-200 text-[10px]">{tzLabel}</span>
            </span>
            <span className="h-3.5 w-px bg-white/25" aria-hidden="true"></span>
            <span className="font-semibold text-teal-200">{h.phase[phase]}</span>
            <span className="hidden 2xl:inline text-indigo-100">· {phaseDetail}</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => go('jurnal-harian')}
              aria-label={h.logCta}
              className={`${activeTab === 'jurnal-harian' ? 'hidden' : 'hidden md:inline-flex'} items-center gap-1.5 rounded-full bg-white px-2.5 lg:pl-3 lg:pr-4 py-2 text-[11px] font-bold uppercase tracking-wider text-indigo-950 shadow-[0_10px_24px_-14px_rgba(255,255,255,0.7)] transition-[background-color,translate] hover:bg-indigo-50 motion-safe:hover:-translate-y-px`}
            >
              <Icon name="add" className="text-[18px]" />
              <span className="hidden lg:inline">{h.logCta}</span>
            </button>
            <button
              type="button"
              onClick={() => onPatchUser({ language: lang === 'id' ? 'en' : 'id' })}
              className={`${iconButton} hidden sm:block text-[11px] font-bold w-10`}
              aria-label={lang === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia'}
            >
              {lang === 'id' ? 'EN' : 'ID'}
            </button>
            <button
              type="button"
              onClick={() => onPatchUser({ theme: darkNow ? 'light' : 'dark' })}
              className={`${iconButton} hidden sm:block`}
              aria-label={darkNow ? (lang === 'id' ? 'Mode terang' : 'Light mode') : lang === 'id' ? 'Mode gelap' : 'Dark mode'}
            >
              <Icon name={darkNow ? 'light_mode' : 'dark_mode'} className="text-[20px]" />
            </button>

            <div className="relative" ref={noticesRef}>
              <button
                type="button"
                onClick={() => {
                  const opening = !noticesOpen;
                  setNoticesOpen(opening);
                  setUserMenuOpen(false);
                  if (opening) onMarkSeen(notices.map((n) => n.id));
                }}
                aria-label={`${t.notifications}${unseen.length ? ` (${unseen.length})` : ''}`}
                aria-expanded={noticesOpen}
                aria-haspopup="true"
                className={iconButton}
              >
                <Icon name="notifications" className="text-[20px]" />
                {unseen.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white ring-2 ring-[#5e3470] dark:ring-[#172554] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unseen.length}
                  </span>
                )}
              </button>

              {noticesOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-card border border-line shadow-2xl z-50 p-4 motion-safe:animate-rise">
                  <div className="flex items-center justify-between border-b border-line pb-2 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink">{t.notifications}</span>
                    <span className="text-[10px] rounded-full bg-soft text-brand px-2 py-0.5 font-bold tabular-nums">{notices.length}</span>
                  </div>
                  {notices.length === 0 ? (
                    <p className="text-xs text-muted">{t.notificationsEmpty}</p>
                  ) : (
                    <ul className="space-y-3">
                      {notices.map((n) => (
                        <li key={n.id}>{renderNotice(n)}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="relative" ref={userRef}>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(!userMenuOpen);
                  setNoticesOpen(false);
                }}
                className="flex items-center gap-2 p-1 pr-1.5 rounded-full group hover:bg-white/10 transition-colors border border-transparent hover:border-white/20"
                aria-label={t.userMenu}
                aria-expanded={userMenuOpen}
                aria-haspopup="true"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-500 text-white ring-2 ring-white/25 flex items-center justify-center font-bold text-xs">
                  {user.displayName ? user.displayName.trim().charAt(0).toUpperCase() : <Icon name="person" />}
                </div>
                <span className="hidden 2xl:block font-sans text-xs text-white font-semibold">{user.displayName || t.guest}</span>
                <Icon name="expand_more" className="text-[16px] text-indigo-200 hidden sm:inline" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl overflow-hidden bg-card border border-line shadow-2xl z-50 py-2 motion-safe:animate-rise">
                  <div className="px-4 py-2 border-b border-line">
                    <p className="text-xs font-bold text-ink">{user.displayName || t.guest}</p>
                    {user.email && <p className="text-[11px] text-muted break-all">{user.email}</p>}
                  </div>
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => go('profil')}
                      className="w-full text-left px-4 py-2.5 text-xs font-medium text-ink hover:bg-soft flex items-center gap-2.5"
                    >
                      <Icon name="manage_accounts" className="text-[16px] text-brand" />
                      {t.profileSettings}
                    </button>
                    {cloudAvailable && (
                      <button
                        type="button"
                        onClick={() => go('portal')}
                        className="w-full text-left px-4 py-2.5 text-xs font-medium text-ink hover:bg-soft flex items-center gap-2.5"
                      >
                        <Icon name={signedIn ? 'cloud_done' : 'login'} className="text-[16px] text-brand" />
                        {signedIn ? t.account : t.signIn}
                      </button>
                    )}
                    {signedIn && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          onSignOut();
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs font-medium text-danger hover:bg-danger-bg flex items-center gap-2.5"
                      >
                        <Icon name="logout" className="text-[16px]" />
                        {t.signOut}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <MobileDrawer activeTab={activeTab} onSelect={go} user={user} onClose={closeDrawer} quickSettings={quickSettings} isAdmin={isAdmin} />
      )}
      <MobileTabBar activeTab={activeTab} onSelect={go} />
    </>
  );
};

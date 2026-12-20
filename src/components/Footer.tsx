import React from 'react';
import { appText } from '../i18n/app.ts';
import { useLocale, useText } from '../i18n/context.tsx';
import { Icon } from './ui.tsx';

/**
 * Night-sky footer band: closes the dark frame that the header and the sidebar rail open.
 * `onAbout` adds a link to the front page (left out on the front page itself).
 */
export const Footer: React.FC<{ onAbout?: () => void }> = ({ onAbout }) => {
  const t = useText(appText);
  const { lang } = useLocale();
  return (
    <footer className="no-print relative w-full overflow-hidden night-band text-white border-t border-white/10 mt-auto">
      <div aria-hidden="true" className="header-stars pointer-events-none absolute inset-0"></div>
      <div className="relative max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12 py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-indigo-100/80">
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
          <span className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-linear-to-br from-teal-300 to-indigo-300" aria-hidden="true"></span>
            <span className="font-display text-sm font-bold uppercase tracking-tight text-white">
              Lelap<span className="bg-linear-to-r from-teal-300 to-indigo-300 bg-clip-text text-transparent">Track</span>
            </span>
          </span>
          <span className="hidden sm:inline text-white/25" aria-hidden="true">
            |
          </span>
          <span>{t.footerTagline}</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          {onAbout && (
            <button type="button" onClick={onAbout} className="font-semibold text-teal-200 hover:text-white hover:underline">
              {lang === 'id' ? 'Tentang LelapTrack' : 'About LelapTrack'}
            </button>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Icon name="health_and_safety" className="text-[15px] text-teal-200" />
            {t.footerDisclaimer}
          </span>
          <span>© {new Date().getFullYear()} LelapTrack</span>
        </div>
      </div>
    </footer>
  );
};

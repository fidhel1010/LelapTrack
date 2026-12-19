import React from 'react';
import { appText } from '../i18n/app.ts';
import { useText } from '../i18n/context.tsx';

export const Footer: React.FC = () => {
  const t = useText(appText);
  return (
    <footer className="no-print w-full bg-footer/80 backdrop-blur-md border-t border-line py-6 mt-auto">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-linear-to-br from-bio-2 to-circadian" aria-hidden="true"></div>
          <span className="font-display text-sm font-bold uppercase tracking-tight text-ink">LelapTrack</span>
          <span>| {t.footerTagline}</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span>{t.footerDisclaimer}</span>
          <span>© {new Date().getFullYear()} LelapTrack</span>
        </div>
      </div>
    </footer>
  );
};

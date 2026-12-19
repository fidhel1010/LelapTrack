import React, { useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.ts';
import { Icon } from './ui.tsx';

/**
 * Running ticker ("teks berjalan"). The list is rendered twice so the track can loop
 * seamlessly; the copy is hidden from assistive tech. It pauses on hover, on focus and with
 * its pause button (WCAG 2.2.2); under prefers-reduced-motion it stands still and scrolls.
 */
export const Marquee: React.FC<{
  label: string;
  ariaLabel: string;
  items: { icon: string; text: string }[];
  pauseLabel: string;
  playLabel: string;
  seconds?: number;
}> = ({ label, ariaLabel, items, pauseLabel, playLabel, seconds = 70 }) => {
  const reduced = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);
  return (
    <section
      aria-label={ariaLabel}
      className="relative flex items-center gap-2 rounded-full border border-line bg-card/60 backdrop-blur-md py-1.5 pl-1.5 pr-1.5 sm:pr-2 shadow-[inset_0_1px_0_var(--lt-surface-hi)]"
    >
      <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-linear-to-r from-bio-2 to-circadian px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
        <Icon name="tips_and_updates" filled className="text-[16px]" />
        <span className="hidden sm:inline">{label}</span>
      </span>
      <div className="marquee flex-1 min-w-0" data-paused={paused || undefined}>
        <div className="marquee-track" style={{ '--marquee-duration': `${seconds}s` } as React.CSSProperties}>
          {[0, 1].map((copy) => (
            <ul
              key={copy}
              className={`flex shrink-0 items-center gap-8 pr-8 ${copy ? 'motion-reduce:hidden' : ''}`}
              aria-hidden={copy ? true : undefined}
            >
              {items.map((item) => (
                <li key={item.text} className="flex items-center gap-2 whitespace-nowrap text-sm text-muted">
                  <Icon name={item.icon} className="text-[18px] text-bio" />
                  {item.text}
                  <span className="ml-6 h-1 w-1 rounded-full bg-line-strong" aria-hidden="true"></span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      {!reduced && (
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? playLabel : pauseLabel}
          aria-pressed={paused}
          className="shrink-0 flex h-8 w-8 items-center justify-center rounded-full text-muted hover:text-ink hover:bg-soft transition-colors"
        >
          <Icon name={paused ? 'play_arrow' : 'pause'} className="text-[18px]" />
        </button>
      )}
    </section>
  );
};

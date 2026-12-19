import React, { useEffect, useRef } from 'react';
import { Dict, useText } from '../i18n/context.tsx';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.ts';

/**
 * Shown right after signing in: someone walks to bed, lies down, pulls up the blanket, the
 * lamp dims and "zZ" floats up. Continues to the Dashboard on its own, or with the button.
 * Under prefers-reduced-motion the scene shows its end state at once.
 */

const DURATION_MS = 4800;

const TEXT: Dict<{ title: (name: string) => string; body: string; go: string; scene: string }> = {
  id: {
    title: (n) => `Berhasil masuk, ${n}!`,
    body: 'Saatnya bersiap tidur. Dashboard-mu sedang disiapkan.',
    go: 'Lanjut ke Dashboard',
    scene: 'Animasi: seseorang berjalan ke tempat tidur, berbaring, berselimut, lalu lampu meredup',
  },
  en: {
    title: (n) => `Signed in, ${n}!`,
    body: 'Time to get ready for bed. Your Dashboard is being prepared.',
    go: 'Go to Dashboard',
    scene: 'Animation: someone walks to bed, lies down, pulls up the blanket and the lamp dims',
  },
};

/* Scoped keyframes; everything is skipped under prefers-reduced-motion. */
const CSS = `
.lt-sleep .who{transform-box:fill-box;transform-origin:center;animation:lt-walk 3s cubic-bezier(.45,.05,.4,1) .3s both}
.lt-sleep .leg{transform-box:fill-box;transform-origin:top center;animation:lt-swing .3s ease-in-out .3s 6 alternate both}
.lt-sleep .leg2{animation-direction:alternate-reverse}
.lt-sleep .arm{transform-box:fill-box;transform-origin:top center;animation:lt-swing .3s ease-in-out .3s 6 alternate-reverse both}
.lt-sleep .blanket{transform-box:fill-box;transform-origin:left center;animation:lt-cover .6s ease-out 3.3s both}
.lt-sleep .glow{animation:lt-off .5s ease 3.9s both}
.lt-sleep .dark{animation:lt-dim .8s ease 3.9s both}
.lt-sleep .z{opacity:0;animation:lt-zz 2.4s ease-out infinite}
.lt-sleep .z1{animation-delay:4.4s}.lt-sleep .z2{animation-delay:5.2s}.lt-sleep .z3{animation-delay:6s}
.lt-sleep-bar{transform-origin:left;animation:lt-load ${DURATION_MS}ms linear both}
.lt-sleep-in{animation:lt-fade .35s ease both}
@keyframes lt-fade{from{opacity:0}to{opacity:1}}
@keyframes lt-walk{0%{transform:translate(0,0) rotate(0)}58%{transform:translate(132px,0) rotate(0)}74%{transform:translate(158px,-16px) rotate(0)}90%,100%{transform:translate(170px,3px) rotate(90deg)}}
@keyframes lt-swing{from{transform:rotate(-18deg)}to{transform:rotate(18deg)}}
@keyframes lt-cover{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes lt-off{to{opacity:0}}
@keyframes lt-dim{from{opacity:0}to{opacity:.42}}
@keyframes lt-zz{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(14px,-34px)}}
@keyframes lt-load{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media (prefers-reduced-motion: reduce){
  .lt-sleep *,.lt-sleep-bar,.lt-sleep-in{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}
  .lt-sleep .z{opacity:1}
}`;

export const SleepTransition: React.FC<{ name: string; onDone: () => void }> = ({ name, onDone }) => {
  const t = useText(TEXT);
  const reduced = usePrefersReducedMotion();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    buttonRef.current?.focus();
    const timer = window.setTimeout(() => doneRef.current(), reduced ? 2500 : DURATION_MS + 400);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && doneRef.current();
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
    };
  }, [reduced]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sleep-title"
      className="lt-sleep-in no-print fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#050810]/80 backdrop-blur-md"
    >
      <style>{CSS}</style>
      <div className="surface w-full max-w-[32rem] rounded-[1.75rem] border border-line p-6 sm:p-7 text-center shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]">
        <svg
          className="lt-sleep block w-full rounded-2xl"
          viewBox="0 0 360 220"
          role="img"
          aria-label={t.scene}
          style={{ background: 'linear-gradient(180deg,#151C38,#0D1322)' }}
        >
          <rect x="230" y="26" width="70" height="56" rx="8" fill="#1E2A55" stroke="#C7D2FE" strokeWidth="3" />
          <line x1="265" y1="26" x2="265" y2="82" stroke="#C7D2FE" strokeWidth="2" />
          <line x1="230" y1="54" x2="300" y2="54" stroke="#C7D2FE" strokeWidth="2" />
          <circle cx="284" cy="41" r="9" fill="#FDE68A" />
          <circle cx="288" cy="38" r="8" fill="#1E2A55" />
          <circle cx="246" cy="70" r="1.6" fill="#fff" />
          <circle cx="252" cy="36" r="1.2" fill="#fff" />
          <line x1="0" y1="186" x2="360" y2="186" stroke="rgba(255,255,255,.12)" strokeWidth="2" />
          <line x1="42" y1="186" x2="42" y2="118" stroke="#8A93AB" strokeWidth="3" />
          <path d="M30 118h24l-6-16H36z" fill="#FBBF24" />
          <circle className="glow" cx="42" cy="124" r="34" fill="rgba(251,191,36,.18)" />
          <rect x="196" y="140" width="10" height="46" rx="3" fill="#6366F1" />
          <rect x="330" y="128" width="10" height="58" rx="3" fill="#6366F1" />
          <rect x="200" y="148" width="136" height="20" rx="8" fill="#E8ECF7" />
          <rect x="200" y="164" width="136" height="10" rx="4" fill="#818CF8" />
          <rect x="300" y="134" width="30" height="16" rx="7" fill="#fff" />
          <g className="who">
            <line className="leg" x1="102" y1="156" x2="102" y2="186" stroke="#2DD4BF" strokeWidth="7" strokeLinecap="round" />
            <line className="leg leg2" x1="110" y1="156" x2="110" y2="186" stroke="#14B8A6" strokeWidth="7" strokeLinecap="round" />
            <rect x="96" y="120" width="20" height="40" rx="9" fill="#4F46E5" />
            <line className="arm" x1="106" y1="126" x2="106" y2="152" stroke="#818CF8" strokeWidth="6" strokeLinecap="round" />
            <circle cx="106" cy="108" r="11" fill="#F5C9A6" />
            <path d="M95 106a11 11 0 0 1 22 0c-4-4-14-5-22 0z" fill="#3B2A20" />
          </g>
          <rect className="blanket" x="226" y="137" width="74" height="19" rx="8" fill="#A5B4FC" />
          <rect className="dark" x="0" y="0" width="360" height="220" fill="#03050C" />
          <text className="z z1" x="300" y="122" fill="#C7D2FE" fontFamily="Montserrat,Inter,sans-serif" fontWeight="800" fontSize="14">z</text>
          <text className="z z2" x="308" y="114" fill="#C7D2FE" fontFamily="Montserrat,Inter,sans-serif" fontWeight="800" fontSize="18">z</text>
          <text className="z z3" x="318" y="104" fill="#C7D2FE" fontFamily="Montserrat,Inter,sans-serif" fontWeight="800" fontSize="22">Z</text>
        </svg>
        <h2 id="sleep-title" className="mt-6 font-display text-2xl font-extrabold text-ink break-words">
          {t.title(name)}
        </h2>
        <p className="mt-1.5 text-sm text-muted leading-relaxed">{t.body}</p>
        <div className="mt-5 h-1.5 rounded-full bg-soft-2 overflow-hidden" aria-hidden="true">
          <div className="lt-sleep-bar h-full rounded-full bg-linear-to-r from-bio-2 to-circadian"></div>
        </div>
        <button
          ref={buttonRef}
          type="button"
          onClick={() => onDone()}
          className="mt-5 w-full min-h-12 rounded-full bg-white text-indigo-900 text-xs font-bold uppercase tracking-wider hover:bg-indigo-50"
        >
          {t.go}
        </button>
      </div>
    </div>
  );
};

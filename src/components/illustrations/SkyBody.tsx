import React from 'react';

/*
 * The moon (dark theme) or the sun (light theme) that lives in the top-right corner of the page
 * sky. After signing in, the flying moon lands exactly here (see lib/moonFlight.ts, which finds it
 * through [data-sky-body]). The moon dozes in its nightcap; the sun smiles while its rays turn.
 */

export const SKY_CSS = `
.sb-bob{animation:sb-bob 5s ease-in-out infinite}
@keyframes sb-bob{50%{transform:translateY(-5px)}}
.sb-rays{transform-box:fill-box;transform-origin:center;animation:sb-spin 26s linear infinite}
@keyframes sb-spin{to{transform:rotate(360deg)}}
.sb-z{opacity:0;animation:sb-z 3.4s ease-out infinite}
.sb-z2{animation-delay:1.1s}
@keyframes sb-z{0%{opacity:0;transform:translate(0,0)}25%{opacity:1}100%{opacity:0;transform:translate(10px,-22px)}}
@media (prefers-reduced-motion:reduce){.sb-bob,.sb-rays,.sb-z{animation:none}.sb-z{opacity:1}}
`;

/** Sleeping moon in a nightcap. The moon disc is the first circle (centre 60,66, radius 50). */
/** The moon's drawing, in a 120×130 frame. */
export const MoonFace: React.FC = () => (
  <g className="sb-bob">
    <circle cx="60" cy="66" r="50" fill="#FDE68A" />
    <circle cx="36" cy="46" r="6" fill="#F5C451" opacity=".55" />
    <circle cx="86" cy="90" r="5" fill="#F5C451" opacity=".5" />
    <path d="M30 34 Q60 -4 96 28 Q70 20 46 36 Z" fill="#6366F1" />
    <path d="M94 28 Q110 40 106 58" stroke="#6366F1" strokeWidth="7" fill="none" strokeLinecap="round" />
    <circle cx="106" cy="60" r="7" fill="#fff" />
    <path d="M28 36 Q60 14 98 30" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />
    <circle cx="38" cy="80" r="7" fill="#FB923C" opacity=".35" />
    <circle cx="84" cy="80" r="7" fill="#FB923C" opacity=".35" />
    <path d="M39 64 q7 5 14 0 M67 64 q7 5 14 0" stroke="#3B2A20" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    {/* same face as the moon in the sign-in window and in flight, dozing */}
    <path d="M52 84 q8 6 16 0" stroke="#3B2A20" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <text className="sb-z" x="104" y="22" fill="#C7D2FE" fontFamily="Montserrat,Inter,sans-serif" fontWeight="800" fontSize="16">z</text>
    <text className="sb-z sb-z2" x="114" y="10" fill="#C7D2FE" fontFamily="Montserrat,Inter,sans-serif" fontWeight="800" fontSize="20">z</text>
  </g>
);

export const MoonBody: React.FC = () => (
  <svg viewBox="0 0 120 130" className="block w-full h-auto overflow-visible drop-shadow-[0_0_18px_rgba(253,230,138,0.45)]" aria-hidden="true" focusable="false">
    <MoonFace />
  </svg>
);

/** Smiling sun with turning rays. Same frame as the moon, so both land on the same spot. */
/** The sun's drawing, in the same 120×130 frame. */
export const SunFace: React.FC = () => (
  <g className="sb-bob">
    <circle cx="60" cy="66" r="50" fill="#FCD34D" />
    <g className="sb-rays" fill="#FBBF24">
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M60 -4 L66 10 L54 10 Z" transform={`rotate(${i * 30} 60 66)`} />
      ))}
    </g>
    <circle cx="60" cy="66" r="44" fill="#FDE047" />
    <circle cx="40" cy="78" r="7" fill="#FB923C" opacity=".4" />
    <circle cx="80" cy="78" r="7" fill="#FB923C" opacity=".4" />
    <g fill="#3B2A20">
      <ellipse cx="47" cy="62" rx="4.5" ry="6" />
      <ellipse cx="73" cy="62" rx="4.5" ry="6" />
    </g>
    <path d="M48 80 Q60 92 72 80" stroke="#3B2A20" strokeWidth="3.5" fill="none" strokeLinecap="round" />
  </g>
);

export const SunBody: React.FC = () => (
  <svg viewBox="0 0 120 130" className="block w-full h-auto overflow-visible" aria-hidden="true" focusable="false">
    <SunFace />
  </svg>
);

/** Corner of the Dashboard's welcome card: moon in dark mode, sun in light mode. */
export const SkyBody: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div data-sky-body className={className}>
    <style>{SKY_CSS}</style>
    <div className="hidden dark:block">
      <MoonBody />
    </div>
    <div className="dark:hidden">
      <SunBody />
    </div>
  </div>
);

/**
 * The same moon (or, in the light theme, the sun) placed inside another illustration's <svg>:
 * cx/cy/r are the disc's centre and radius in that drawing's units.
 */
export const SkyGlyph: React.FC<{ cx: number; cy: number; r: number; themed?: boolean }> = ({ cx, cy, r, themed = true }) => {
  const k = r / 50;
  const box = { x: cx - 60 * k, y: cy - 66 * k, width: 120 * k, height: 130 * k, viewBox: '0 0 120 130', overflow: 'visible' as const };
  return (
    <g aria-hidden="true">
      <style>{SKY_CSS}</style>
      <svg {...box} className={themed ? 'hidden dark:inline' : undefined}>
        <MoonFace />
      </svg>
      {themed && (
        <svg {...box} className="dark:hidden">
          <SunFace />
        </svg>
      )}
    </g>
  );
};

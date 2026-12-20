import React, { useId } from 'react';
import { Dict, useText } from '../../i18n/context.tsx';
import { DoctorSariFigure } from '../illustrations/HealthIllustrations.tsx';
import { LelapFigure } from '../illustrations/Characters.tsx';

/*
 * Left half of the sign-in page: a bedroom window at night. Dr. Sari stands in the room and the
 * sleepy moon from the front page hangs in the sky outside. The moon reacts to the form:
 * it covers its eyes while a password is typed, peeks when the password is shown, and smiles
 * while signing in.
 */

export type MoonMood = 'open' | 'closed' | 'peek' | 'happy' | 'sad';

const TEXT: Dict<{ title: string; body: string }> = {
  id: { title: 'Jurnalmu, di perangkat mana pun.', body: 'Masuk sekali, catatan tidurmu ikut ke HP dan laptop.' },
  en: { title: 'Your journal, on any device.', body: 'Sign in once and your sleep notes follow you to phone and laptop.' },
};

const STARS: [number, number, number][] = [
  [92, 70, 1.6], [130, 118, 1.2], [236, 62, 1.4], [292, 96, 1.8], [318, 150, 1.2], [104, 170, 1.4], [270, 190, 1.1], [160, 52, 1.1], [210, 140, 1],
];

/** The sleepy moon with its nightcap; `mood` picks the face. */
const SleepyMoon: React.FC<{ mood: MoonMood }> = ({ mood }) => (
  <g className={`aw-moon aw-${mood}`}>
    <circle cx="60" cy="66" r="50" fill="#FDE68A" />
    <circle cx="36" cy="46" r="6" fill="#F5C451" opacity=".55" />
    <circle cx="86" cy="90" r="5" fill="#F5C451" opacity=".5" />
    <path d="M30 34 Q60 -4 96 28 Q70 20 46 36 Z" fill="#6366F1" />
    <path d="M94 28 Q110 40 106 58" stroke="#6366F1" strokeWidth="7" fill="none" strokeLinecap="round" />
    <circle cx="106" cy="60" r="7" fill="#fff" />
    <path d="M28 36 Q60 14 98 30" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />
    <circle cx="38" cy="80" r="7" fill="#FB923C" opacity=".35" />
    <circle cx="84" cy="80" r="7" fill="#FB923C" opacity=".35" />
    <g className="aw-eyes-open" fill="#3B2A20">
      <ellipse cx="46" cy="64" rx="5" ry="6.5" />
      <ellipse cx="74" cy="64" rx="5" ry="6.5" />
      <circle cx="48" cy="62" r="1.8" fill="#fff" />
      <circle cx="76" cy="62" r="1.8" fill="#fff" />
    </g>
    <g className="aw-eyes-closed" stroke="#3B2A20" strokeWidth="3.5" fill="none" strokeLinecap="round">
      <path d="M39 64 q7 5 14 0" />
      <path d="M67 64 q7 5 14 0" />
    </g>
    <g className="aw-eyes-peek">
      <ellipse cx="46" cy="64" rx="5" ry="6.5" fill="#3B2A20" />
      <path d="M67 64 q7 5 14 0" stroke="#3B2A20" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </g>
    <g className="aw-eyes-happy" stroke="#3B2A20" strokeWidth="3.5" fill="none" strokeLinecap="round">
      <path d="M39 67 q7 -7 14 0" />
      <path d="M67 67 q7 -7 14 0" />
    </g>
    <g className="aw-eyes-sad" stroke="#3B2A20" strokeWidth="3.5" fill="none" strokeLinecap="round">
      <path d="M39 60 l12 4" />
      <path d="M81 60 l-12 4" />
      <path d="M41 70 q5 3 10 0" />
      <path d="M69 70 q5 3 10 0" />
    </g>
    <path className="aw-tear" d="M44 76 q-3 6 0 8 q3 -2 0 -8 Z" fill="#7DD3FC" />
    <path className="aw-frown" d="M52 88 q8 -6 16 0" stroke="#3B2A20" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <path className="aw-mouth" d="M52 84 q8 6 16 0" stroke="#3B2A20" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <path className="aw-grin" d="M49 82 Q60 96 71 82 Z" fill="#7C2D12" />
    <g className="aw-hands" fill="#F5C451" stroke="#E0A93A" strokeWidth="2">
      <ellipse cx="44" cy="66" rx="13" ry="10" />
      <ellipse cx="76" cy="66" rx="13" ry="10" />
    </g>
  </g>
);

export const AuthWindowScene: React.FC<{ mood: MoonMood; className?: string }> = ({ mood, className = '' }) => {
  const t = useText(TEXT);
  const uid = useId();
  const sky = `${uid}-sky`;
  const clip = `${uid}-win`;
  // Arched window: a semicircle on top of a rectangle.
  const arch = 'M80 300 V150 A120 120 0 0 1 320 150 V300 Z';
  return (
    <div className={`aw ${className}`}>
      <style>{AW_CSS}</style>
      <svg className="aw-art" viewBox="0 0 400 470" role="img" aria-label={t.title}>
        <defs>
          <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b0f2b" />
            <stop offset=".65" stopColor="#2a2160" />
            <stop offset="1" stopColor="#6d3b6e" />
          </linearGradient>
          <clipPath id={clip}>
            <path d={arch} />
          </clipPath>
        </defs>

        {/* the night outside */}
        <g clipPath={`url(#${clip})`}>
          <rect x="70" y="20" width="260" height="290" fill={`url(#${sky})`} />
          {STARS.map(([x, y, r], i) => (
            <circle key={i} className="aw-star" cx={x} cy={y} r={r} fill="#fff" style={{ animationDelay: `${-i * 0.4}s` }} />
          ))}
          <path d="M70 300 V262 q40 -26 80 -8 t90 -6 q40 -16 90 6 V300 Z" fill="#141a3f" />
          <g fill="#0c1130">
            <rect x="96" y="250" width="26" height="50" />
            <rect x="128" y="236" width="20" height="64" />
            <rect x="250" y="244" width="24" height="56" />
            <rect x="280" y="230" width="18" height="70" />
          </g>
          <g fill="#FCD34D" opacity=".85">
            <rect x="102" y="260" width="5" height="6" />
            <rect x="133" y="248" width="5" height="6" />
            <rect x="256" y="256" width="5" height="6" />
            <rect x="284" y="262" width="5" height="6" />
          </g>
          <path className="aw-meteor" d="M300 40 L250 64" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          {/* the sleepy moon, high in the sky */}
          <svg x="208" y="78" width="84" height="91" viewBox="0 0 120 130" overflow="visible">
            <g className="aw-bob">
              <SleepyMoon mood={mood} />
            </g>
          </svg>
        </g>

        {/* frame, bars and sill */}
        <path d={arch} fill="none" stroke="#3B3F7A" strokeWidth="14" strokeLinejoin="round" />
        <path d="M200 32 V300 M80 190 H320" stroke="#3B3F7A" strokeWidth="9" />
        <rect x="58" y="296" width="284" height="18" rx="6" fill="#2a2a5e" />

        {/* curtains */}
        <path d="M44 20 H92 C84 120 96 220 76 330 H44 Z" fill="#4338CA" opacity=".85" />
        <path d="M356 20 H308 C316 120 304 220 324 330 H356 Z" fill="#4338CA" opacity=".85" />
        <path d="M40 18 H360" stroke="#818CF8" strokeWidth="6" strokeLinecap="round" />

        {/* dr. Sari and dr. Lelap in the room, in front of the window */}
        <g className="aw-sari">
          <DoctorSariFigure x={26} y={184} width={196} height={235} />
        </g>
        <LelapFigure x={172} y={180} width={194} height={233} />
      </svg>
      <div className="aw-cap">
        <h2>{t.title}</h2>
        <p>{t.body}</p>
      </div>
    </div>
  );
};

const AW_CSS = `
.aw{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:28px 24px 32px;color:#fff}
.aw::before{content:"";position:absolute;left:50%;top:44%;width:min(80%,440px);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;
  background:radial-gradient(circle,rgba(253,230,138,.16),transparent 65%);pointer-events:none}
.aw-art{width:min(100%,400px);height:auto;display:block}
.aw-cap{max-width:400px;text-align:center}
.aw-cap h2{margin:0 0 6px;font:800 clamp(20px,2.2vw,26px) var(--font-display);letter-spacing:-.01em}
.aw-cap p{margin:0;font-size:14px;line-height:1.5;color:#C7D2FE}
.aw-star{animation:aw-tw 3s ease-in-out infinite}
@keyframes aw-tw{50%{opacity:.25}}
.aw-bob{animation:aw-bob 4s ease-in-out infinite;transform-origin:60px 110px}
@keyframes aw-bob{50%{transform:translateY(-4px)}}
.aw-moon .aw-eyes-closed,.aw-moon .aw-eyes-peek,.aw-moon .aw-eyes-happy,.aw-moon .aw-grin,.aw-moon .aw-eyes-sad,.aw-moon .aw-tear,.aw-moon .aw-frown{opacity:0}
.aw-moon .aw-hands{opacity:0;transform:translateY(46px);transition:transform .35s cubic-bezier(.3,1.4,.5,1),opacity .2s}
.aw-closed .aw-eyes-open,.aw-peek .aw-eyes-open,.aw-happy .aw-eyes-open,.aw-sad .aw-eyes-open,.aw-sad .aw-mouth{opacity:0}
.aw-sad .aw-eyes-sad,.aw-sad .aw-frown{opacity:1}
.aw-sad .aw-tear{opacity:1;animation:aw-drip 1.2s ease-in infinite}
@keyframes aw-drip{0%{transform:translateY(0);opacity:1}100%{transform:translateY(14px);opacity:0}}
.aw-meteor{stroke-dasharray:60;stroke-dashoffset:60;opacity:0;animation:aw-shoot 6s ease-out 2s infinite}
@keyframes aw-shoot{0%{stroke-dashoffset:60;opacity:1}12%{stroke-dashoffset:-60;opacity:1}13%,100%{opacity:0}}
.aw-closed .aw-eyes-closed{opacity:1}
.aw-closed .aw-hands{opacity:1;transform:none}
.aw-peek .aw-eyes-peek{opacity:1}
.aw-peek .aw-hands{opacity:1;transform:translateY(10px)}
.aw-happy .aw-eyes-happy,.aw-happy .aw-grin{opacity:1}
.aw-happy .aw-mouth{opacity:0}
@media (max-width:1023px){.aw{flex-direction:row;gap:14px;padding:8px 20px 4px;justify-content:center}.aw-art{width:132px;flex:none}.aw-cap{text-align:left;max-width:220px}.aw-cap h2{font-size:17px}.aw-cap p{font-size:12.5px}}
@media (max-height:500px){.aw{display:none}}
@media (prefers-reduced-motion:reduce){.aw-star,.aw-bob,.aw-meteor,.aw-sad .aw-tear{animation:none}.aw-moon .aw-hands{transition:none}}
`;

import React, { useId } from 'react';

/*
 * Original cartoon illustrations for LelapTrack's health theme, drawn as inline SVG.
 * The cast is varied on purpose: Dr. Lelap and Dr. Sari (doctors), Ners Bima (nurse), a
 * sleepy child, a grandpa napping and a patient asleep in bed, plus two scenes (sleep clinic,
 * hospital at night). The palette stays small: indigo and teal accents, neutrals, skin tones,
 * and pale yellow only for the moon, stars and lamplight.
 * Character tones are fixed; UI accents (scrubs, bed, Zzz) follow the theme tokens, so the
 * drawings work in light and dark mode. All motion is wrapped in motion-safe.
 * Decorative only: every export is aria-hidden.
 */

const INK = '#1e293b';
const DOC_SKIN = '#8d5a3b';
const DOC_SKIN_SHADE = '#74472d';
const DOC_HAIR = '#231815';
const PT_SKIN = '#f3c6a0';
const PT_HAIR = '#6b4226';
const WHITE = '#ffffff';
const COAT_SHADE = '#dce3ee';
const MOON = '#fde68a';
const CHEEK = 'rgba(248, 113, 113, 0.38)';
const HEART = '#818cf8';
/** Stars and sparkles share the moon's pale yellow. */
const STAR = 'fill-amber-200';

/** Transform from the element's own box (for Zzz, sparkles). */
const fillBox: React.CSSProperties = { transformBox: 'fill-box', transformOrigin: 'center' };

const Sparkle: React.FC<{ x: number; y: number; size?: number; className?: string; delay?: string }> = ({
  x,
  y,
  size = 6,
  className = 'fill-bio-2',
  delay = '0s',
}) => (
  <path
    d={`M${x} ${y - size} L${x + size * 0.28} ${y - size * 0.28} L${x + size} ${y} L${x + size * 0.28} ${y + size * 0.28} L${x} ${y + size} L${x - size * 0.28} ${y + size * 0.28} L${x - size} ${y} L${x - size * 0.28} ${y - size * 0.28} Z`}
    className={`${className} motion-safe:animate-sparkle`}
    style={{ ...fillBox, animationDelay: delay }}
  />
);

const Heart: React.FC<{ x: number; y: number; scale?: number; delay?: string }> = ({ x, y, scale = 1, delay = '0s' }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path
      d="M0 3 C0 -1 -5 -2 -5 1.6 C-5 4.6 0 7 0 8.4 C0 7 5 4.6 5 1.6 C5 -2 0 -1 0 3 Z"
      fill={HEART}
      className="motion-safe:animate-sparkle"
      style={{ ...fillBox, animationDelay: delay }}
    />
  </g>
);

const HealthCross: React.FC<{ x: number; y: number; size?: number; delay?: string }> = ({ x, y, size = 12, delay = '0s' }) => {
  const a = size / 3;
  return (
    <path
      d={`M${x - a / 2} ${y - size / 2} h${a} v${a} h${a} v${a} h-${a} v${a} h-${a} v-${a} h-${a} v-${a} h${a} Z`}
      className="fill-bio-2 motion-safe:animate-sparkle"
      opacity="0.75"
      style={{ ...fillBox, animationDelay: delay }}
    />
  );
};

/** Dr. Lelap, waist up, waving. Nested <svg> so its animations use its own coordinates. */
const DoctorFigure: React.FC<{ x?: number; y?: number; width?: number; height?: number; clipboard?: boolean }> = ({
  x = 0,
  y = 0,
  width = 200,
  height = 240,
  clipboard = true,
}) => (
  <svg x={x} y={y} width={width} height={height} viewBox="0 0 200 240" overflow="visible">
    {/* scrubs + open white coat */}
    <path d="M42 242 C42 190 64 160 100 160 C136 160 158 190 158 242 Z" className="fill-bio-2" />
    <path d="M42 242 C42 190 64 160 92 159 L100 204 L95 242 Z" fill={WHITE} />
    <path d="M158 242 C158 190 136 160 108 159 L100 204 L105 242 Z" fill={WHITE} />
    <path d="M92 159 L100 204 L86 184 Z" fill={COAT_SHADE} />
    <path d="M108 159 L100 204 L114 184 Z" fill={COAT_SHADE} />
    {/* pocket with pen, badge with a health cross */}
    <rect x="56" y="200" width="24" height="18" rx="4" fill={COAT_SHADE} />
    <rect x="72" y="189" width="4" height="16" rx="2" className="fill-circadian" />
    <rect x="120" y="196" width="24" height="16" rx="4" className="fill-bio-2" />
    <path d="M130 199h4v3h3v4h-3v3h-4v-3h-3v-4h3z" fill={WHITE} />
    {/* neck, ears, head */}
    <rect x="89" y="134" width="22" height="30" rx="9" fill={DOC_SKIN_SHADE} />
    <circle cx="62" cy="108" r="8" fill={DOC_SKIN_SHADE} />
    <circle cx="138" cy="108" r="8" fill={DOC_SKIN_SHADE} />
    <circle cx="100" cy="104" r="38" fill={DOC_SKIN} />
    {/* stethoscope */}
    <path d="M84 162 C79 186 84 206 100 210 C116 206 121 186 116 162" fill="none" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
    <circle cx="100" cy="214" r="7" fill="#cbd5e1" stroke="#334155" strokeWidth="3" />
    {/* hair */}
    <path d="M61 102 C56 72 76 55 100 55 C126 55 146 72 139 102 C134 88 122 79 106 80 C92 81 84 75 80 70 C76 82 70 93 61 102 Z" fill={DOC_HAIR} />
    {/* glasses, eyes, cheeks, smile */}
    <g fill="none" stroke={INK} strokeWidth="2.5">
      <circle cx="86" cy="106" r="10" />
      <circle cx="114" cy="106" r="10" />
      <path d="M96 106h8" />
    </g>
    <circle cx="86" cy="106" r="3.3" fill={INK} />
    <circle cx="114" cy="106" r="3.3" fill={INK} />
    <circle cx="75" cy="123" r="6" fill={CHEEK} />
    <circle cx="125" cy="123" r="6" fill={CHEEK} />
    <path d="M89 123 Q100 134 111 123" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    {/* waving arm (pivots at the shoulder) */}
    <g className="motion-safe:animate-wave" style={{ transformBox: 'view-box', transformOrigin: '146px 182px' }}>
      <path d="M142 184 L168 128" stroke={WHITE} strokeWidth="24" strokeLinecap="round" />
      <path d="M164 136 L168 128" stroke={COAT_SHADE} strokeWidth="24" />
      <ellipse cx="160" cy="117" rx="4.5" ry="7.5" transform="rotate(-32 160 117)" fill={DOC_SKIN} />
      <circle cx="172" cy="114" r="13" fill={DOC_SKIN} />
    </g>
    {/* clipboard with a calm pulse line */}
    {clipboard && (
      <g>
        <rect x="46" y="176" width="48" height="60" rx="7" fill="#475569" />
        <rect x="51" y="184" width="38" height="47" rx="3" fill={WHITE} />
        <rect x="61" y="171" width="18" height="9" rx="3" fill="#64748b" />
        <path d="M56 194h28M56 201h20" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M55 218h7l3-7 4 13 3-6h12" fill="none" className="stroke-bio-2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="94" cy="207" r="9" fill={DOC_SKIN} />
      </g>
    )}
  </svg>
);

/** A patient asleep in bed: breathing blanket, rising Zzz. */
const PatientBed: React.FC<{ x?: number; y?: number; width?: number; height?: number }> = ({ x = 0, y = 0, width = 260, height = 180 }) => {
  const id = useId();
  return (
    <svg x={x} y={y} width={width} height={height} viewBox="0 0 260 180" overflow="visible">
      <defs>
        <linearGradient id={`${id}-blanket`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--lt-circadian)' }} />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>
      </defs>
      <ellipse cx="130" cy="171" rx="112" ry="7" fill="#0f172a" opacity="0.14" />
      <rect x="30" y="150" width="8" height="20" rx="3" className="fill-circadian" />
      <rect x="224" y="150" width="8" height="20" rx="3" className="fill-circadian" />
      <rect x="14" y="44" width="20" height="124" rx="10" className="fill-circadian" />
      <rect x="18" y="52" width="12" height="40" rx="6" fill={WHITE} opacity="0.2" />
      {/* mattress */}
      <rect x="26" y="112" width="210" height="40" rx="12" fill={WHITE} />
      <rect x="26" y="138" width="210" height="14" rx="7" fill={COAT_SHADE} />
      {/* pillow + sleeping face */}
      <ellipse cx="64" cy="106" rx="34" ry="15" fill="#e0e7ff" />
      <circle cx="70" cy="92" r="21" fill={PT_SKIN} />
      <path d="M49 92 C46 72 62 64 74 66 C86 68 92 77 91 86 C84 79 74 77 66 80 C58 83 54 89 49 92 Z" fill={PT_HAIR} />
      <path d="M60 94 q4 3.5 8 0 M74 94 q4 3.5 8 0" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="60" cy="102" r="4" fill={CHEEK} />
      <circle cx="83" cy="102" r="4" fill={CHEEK} />
      <path d="M67 104 q4 3 8 0" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      {/* blanket (gently breathing) */}
      <g className="motion-safe:animate-breathe" style={{ transformBox: 'view-box', transformOrigin: '160px 142px' }}>
        <path d="M84 104 C120 92 180 92 232 100 L236 140 C176 148 118 148 82 140 Z" fill={`url(#${id}-blanket)`} />
        <path d="M84 104 C120 92 180 92 232 100 L232 110 C180 102 120 102 84 114 Z" fill={WHITE} opacity="0.92" />
        <circle cx="124" cy="124" r="2.2" fill={WHITE} opacity="0.55" />
        <circle cx="158" cy="132" r="1.8" fill={WHITE} opacity="0.5" />
        <circle cx="192" cy="122" r="2.4" fill={WHITE} opacity="0.55" />
        <circle cx="214" cy="134" r="1.6" fill={WHITE} opacity="0.5" />
        <path d="M146 118 a6 6 0 1 0 6 8 a4.6 4.6 0 1 1 -6 -8 z" fill={MOON} opacity="0.85" />
      </g>
      <rect x="226" y="88" width="18" height="80" rx="9" className="fill-circadian" />
      {/* Zzz */}
      <g className="fill-brand" fontFamily="Montserrat, Inter, sans-serif" fontWeight="800">
        <text x="96" y="72" fontSize="13" className="motion-safe:animate-zzz" style={fillBox}>
          z
        </text>
        <text x="108" y="54" fontSize="17" className="motion-safe:animate-zzz" style={{ ...fillBox, animationDelay: '0.9s' }}>
          z
        </text>
        <text x="122" y="33" fontSize="22" className="motion-safe:animate-zzz" style={{ ...fillBox, animationDelay: '1.8s' }}>
          Z
        </text>
      </g>
    </svg>
  );
};

const Moon: React.FC<{ cx: number; cy: number; r: number }> = ({ cx, cy, r }) => (
  <g>
    <circle cx={cx} cy={cy} r={r * 1.9} fill={MOON} opacity="0.12" />
    <path
      d={`M${cx + r * 0.3} ${cy - r} a${r} ${r} 0 1 0 ${r * 0.7} ${r * 1.72} a${r * 0.78} ${r * 0.78} 0 1 1 ${-r * 0.7} ${-r * 1.72} z`}
      fill={MOON}
    />
  </g>
);

/** A character rising out of a soft disc: the head above it, the body rounded off by it. */
const Portrait: React.FC<{ className: string; decor?: React.ReactNode; children: React.ReactNode }> = ({ className, decor, children }) => {
  const clipId = `${useId()}-disc`;
  return (
    <svg viewBox="0 0 220 236" className={className} aria-hidden="true" focusable="false">
      <circle cx="110" cy="136" r="96" className="fill-bio-2" opacity="0.14" />
      <circle cx="110" cy="136" r="72" className="fill-circadian" opacity="0.1" />
      {decor}
      <defs>
        <clipPath id={clipId}>
          <circle cx="110" cy="136" r="96" />
          <rect x="0" y="0" width="220" height="136" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>{children}</g>
    </svg>
  );
};

/** Dr. Lelap waving, with hearts and crosses around him. */
export const DoctorCartoon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <Portrait
    className={className}
    decor={
      <>
        <HealthCross x={30} y={70} size={14} />
        <HealthCross x={200} y={190} size={10} delay="1.2s" />
        <Heart x={190} y={52} scale={1.4} delay="0.6s" />
        <Heart x={22} y={180} scale={1.1} delay="1.6s" />
        <Sparkle x={56} y={30} size={5} className={STAR} delay="0.3s" />
      </>
    }
  >
    <DoctorFigure x={10} y={14} width={200} height={240} />
  </Portrait>
);

/** A patient sleeping under the moon. */
export const SleepingPatientCartoon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 280 210" className={className} aria-hidden="true" focusable="false">
    <ellipse cx="146" cy="128" rx="132" ry="76" className="fill-circadian" opacity="0.1" />
    <Moon cx={238} cy={36} r={15} />
    <Sparkle x={192} y={22} size={5} className={STAR} />
    <Sparkle x={262} y={84} size={4} className={STAR} delay="1s" />
    <Sparkle x={168} y={52} size={3.5} className="fill-bio-2" delay="1.8s" />
    <PatientBed x={10} y={24} />
  </svg>
);

/** Dr. Lelap checking on a sleeping patient: window with the moon, heart-rate monitor, bed. */
export const SleepClinicScene: React.FC<{ className?: string }> = ({ className = '' }) => {
  const id = useId();
  return (
    <svg viewBox="0 0 440 270" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#3730a3" />
        </linearGradient>
        <clipPath id={`${id}-frame`}>
          <rect x="0" y="0" width="440" height="270" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-frame)`}>
        <ellipse cx="236" cy="168" rx="210" ry="98" className="fill-bio-2" opacity="0.09" />
        <ellipse cx="150" cy="118" rx="128" ry="82" className="fill-circadian" opacity="0.09" />

        {/* night window */}
        <rect x="40" y="18" width="104" height="88" rx="16" fill={`url(#${id}-sky)`} />
        <Moon cx={121} cy={41} r={11} />
        <Sparkle x={60} y={36} size={3.5} className={STAR} />
        <Sparkle x={74} y={84} size={3} className={STAR} delay="0.8s" />
        <Sparkle x={124} y={86} size={3.5} className="fill-bio-2" delay="1.4s" />
        <rect x="40" y="18" width="104" height="88" rx="16" fill="none" stroke="#e0e7ff" strokeWidth="5" />
        <path d="M92 21V103M43 62H141" stroke="#e0e7ff" strokeWidth="4" />

        {/* heart-rate monitor */}
        <rect x="44" y="162" width="4" height="80" rx="2" fill="#94a3b8" />
        <ellipse cx="46" cy="244" rx="20" ry="4.5" fill="#94a3b8" />
        <rect x="12" y="118" width="70" height="46" rx="9" fill="#0f172a" stroke="#94a3b8" strokeWidth="3" />
        <path
          d="M19 146h12l4-10 5 20 5-16 4 6h22"
          fill="none"
          stroke="#2dd4bf"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="100 100"
          className="motion-safe:animate-ecg"
        />
        <path d="M70 127 C70 124.5 66.5 124 66.5 126.3 C66.5 128.3 70 130 70 131 C70 130 73.5 128.3 73.5 126.3 C73.5 124 70 124.5 70 127 Z" fill={HEART} />
        <text x="20" y="131" fontSize="9" fontWeight="700" fill="#cbd5e1" fontFamily="Inter, sans-serif">
          58 bpm
        </text>

        <HealthCross x={420} y={40} size={12} delay="0.4s" />
        <Heart x={396} y={92} scale={1.2} delay="1.2s" />

        <DoctorFigure x={282} y={80} width={160} height={192} />
        <PatientBed x={84} y={88} />
      </g>
    </svg>
  );
};

const Tree: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-2.5" y="0" width="5" height="16" rx="2" fill="#4c3a2b" />
    <circle cx="0" cy="-8" r="13" fill="#0f766e" />
    <circle cx="-6" cy="-2" r="8" fill="#14b8a6" opacity="0.55" />
    <circle cx="5" cy="-13" r="5" fill="#5eead4" opacity="0.35" />
  </g>
);

const Window: React.FC<{ x: number; y: number; w?: number; h?: number; lit?: boolean; delay?: string }> = ({
  x,
  y,
  w = 14,
  h = 12,
  lit = true,
  delay,
}) => (
  <rect
    x={x}
    y={y}
    width={w}
    height={h}
    rx="2.5"
    fill={lit ? '#fde68a' : '#6366f1'}
    opacity={lit ? 1 : 0.55}
    className={delay ? 'motion-safe:animate-twinkle' : undefined}
    style={delay ? { animationDelay: delay } : undefined}
  />
);

/** A small hospital under the night sky: glowing health cross, lit windows, trees. */
export const HospitalNightScene: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 280 190" className={className} aria-hidden="true" focusable="false">
    <Moon cx={238} cy={34} r={14} />
    <ellipse cx="206" cy="46" rx="22" ry="6" fill={WHITE} opacity="0.12" />
    <ellipse cx="60" cy="40" rx="26" ry="6" fill={WHITE} opacity="0.08" />
    <Sparkle x={34} y={26} size={4} className={STAR} />
    <Sparkle x={96} y={16} size={3.5} className={STAR} delay="0.9s" />
    <Sparkle x={176} y={22} size={4.5} className="fill-bio-2" delay="1.6s" />
    <Sparkle x={262} y={78} size={3} className={STAR} delay="2.2s" />
    <Sparkle x={18} y={88} size={3} className="fill-bio-2" delay="0.4s" />

    {/* hills */}
    <path d="M0 158 C44 144 86 148 126 154 C176 162 222 146 280 152 V190 H0 Z" fill="#312e81" opacity="0.85" />
    <path d="M0 170 C60 160 120 168 160 172 C210 177 246 166 280 168 V190 H0 Z" fill="#1e1b4b" />

    {/* side wings */}
    <rect x="48" y="98" width="44" height="64" rx="6" fill="#e0e7ff" />
    <rect x="188" y="98" width="44" height="64" rx="6" fill="#e0e7ff" />
    <rect x="46" y="94" width="48" height="8" rx="3" fill="#c7d2fe" />
    <rect x="186" y="94" width="48" height="8" rx="3" fill="#c7d2fe" />
    <Window x={56} y={110} w={12} h={10} />
    <Window x={73} y={110} w={12} h={10} lit={false} />
    <Window x={56} y={132} w={12} h={10} lit={false} />
    <Window x={73} y={132} w={12} h={10} delay="1.1s" />
    <Window x={196} y={110} w={12} h={10} delay="0.3s" />
    <Window x={213} y={110} w={12} h={10} />
    <Window x={196} y={132} w={12} h={10} />
    <Window x={213} y={132} w={12} h={10} lit={false} />

    {/* main block */}
    <rect x="90" y="70" width="100" height="92" rx="7" fill="#eef2ff" />
    <rect x="86" y="64" width="108" height="10" rx="4" fill="#c7d2fe" />
    <Window x={101} y={84} />
    <Window x={133} y={84} delay="0.6s" />
    <Window x={165} y={84} lit={false} />
    <Window x={101} y={106} lit={false} />
    <Window x={133} y={106} />
    <Window x={165} y={106} delay="1.8s" />
    <Window x={101} y={128} />
    <Window x={165} y={128} />

    {/* entrance */}
    <rect x="120" y="131" width="40" height="7" rx="3" className="fill-bio-2" />
    <rect x="128" y="138" width="24" height="24" rx="3" fill="#a5b4fc" />
    <path d="M140 138v24" stroke="#818cf8" strokeWidth="1.5" />
    <path d="M128 162 L120 190 H160 L152 162 Z" fill={WHITE} opacity="0.12" />

    {/* glowing health cross on the roof */}
    <circle cx="140" cy="48" r="22" className="fill-bio-2 motion-safe:animate-pulse-soft" opacity="0.28" style={fillBox} />
    <rect x="124" y="34" width="32" height="28" rx="7" fill={WHITE} />
    <path d="M136 39h8v7h7v8h-7v7h-8v-7h-7v-8h7z" className="fill-bio-2" />
    <rect x="138" y="62" width="4" height="4" fill="#c7d2fe" />

    <Tree x={30} y={150} s={1.05} />
    <Tree x={252} y={148} s={1.15} />
    <Tree x={232} y={158} s={0.75} />
    <HealthCross x={22} y={122} size={10} delay="1.4s" />
    <Heart x={258} y={112} scale={1} delay="0.7s" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* More of the cast                                                    */
/* ------------------------------------------------------------------ */

const SARI_SKIN = '#e0a47c';
const SARI_SKIN_SHADE = '#c48760';
const HIJAB = '#4338ca';
const HIJAB_SHADE = '#3730a3';

/** Dr. Sari, waist up: hijab, white coat, a sleep chart on her tablet, one finger raised for a tip. */
const DoctorSariFigure: React.FC<{ x?: number; y?: number; width?: number; height?: number }> = ({
  x = 0,
  y = 0,
  width = 200,
  height = 240,
}) => (
  <svg x={x} y={y} width={width} height={height} viewBox="0 0 200 240" overflow="visible">
    {/* white coat */}
    <path d="M40 242 C40 190 62 158 100 158 C138 158 160 190 160 242 Z" fill={WHITE} />
    <path d="M100 206 V242" stroke={COAT_SHADE} strokeWidth="3" />
    <rect x="120" y="212" width="22" height="16" rx="4" fill={COAT_SHADE} />
    <rect x="126" y="202" width="4" height="14" rx="2" className="fill-bio-2" />
    {/* hijab: hood behind the face and a drape over the chest */}
    <path d="M100 50 C62 50 50 84 52 114 C54 142 66 160 82 168 L118 168 C134 160 146 142 148 114 C150 84 138 50 100 50 Z" fill={HIJAB} />
    <path d="M60 134 C66 160 84 172 100 172 C116 172 134 160 140 134 C150 156 152 180 144 206 C124 216 76 216 56 206 C48 180 50 156 60 134 Z" fill={HIJAB} />
    <path d="M70 188 C84 198 116 198 130 188" fill="none" stroke={HIJAB_SHADE} strokeWidth="3" strokeLinecap="round" />
    {/* face, framed by the front edge of the hijab */}
    <ellipse cx="100" cy="112" rx="31" ry="34" fill={SARI_SKIN} />
    <path d="M66 106 C64 74 82 62 100 62 C118 62 136 74 134 106 C128 88 116 80 100 80 C84 80 72 88 66 106 Z" fill={HIJAB} />
    <path d="M71 99 C77 86 88 81 100 81 C112 81 123 86 129 99" fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M81 101 q7 -4 14 0 M105 101 q7 -4 14 0" fill="none" stroke="#3b2418" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="88" cy="111" r="3.6" fill={INK} />
    <circle cx="112" cy="111" r="3.6" fill={INK} />
    <circle cx="89.2" cy="109.8" r="1.1" fill={WHITE} />
    <circle cx="113.2" cy="109.8" r="1.1" fill={WHITE} />
    <circle cx="78" cy="125" r="5.5" fill={CHEEK} />
    <circle cx="122" cy="125" r="5.5" fill={CHEEK} />
    <path d="M91 127 Q100 135 109 127" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    {/* stethoscope over the drape */}
    <path d="M80 172 C74 196 84 214 100 218 C116 214 126 196 120 172" fill="none" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
    <circle cx="100" cy="222" r="7" fill="#cbd5e1" stroke="#334155" strokeWidth="3" />
    {/* tablet with a sleep-stage chart */}
    <g transform="rotate(-10 70 206)">
      <rect x="40" y="184" width="60" height="44" rx="7" fill="#1e1b4b" />
      <rect x="45" y="189" width="50" height="34" rx="3" fill="#312e81" />
      <rect x="50" y="205" width="6" height="13" rx="2" className="fill-bio-2" />
      <rect x="59" y="199" width="6" height="19" rx="2" className="fill-bio-2" opacity="0.75" />
      <rect x="68" y="208" width="6" height="10" rx="2" fill="#a5b4fc" />
      <rect x="77" y="196" width="6" height="22" rx="2" fill="#a5b4fc" opacity="0.85" />
      <path d="M87 194 a4.5 4.5 0 1 0 4.5 6 a3.5 3.5 0 1 1 -4.5 -6 z" fill={MOON} />
    </g>
    <circle cx="97" cy="215" r="8.5" fill={SARI_SKIN} />
    {/* raised hand: "here's a tip" */}
    <g className="motion-safe:animate-float">
      <path d="M144 186 L164 134" stroke={WHITE} strokeWidth="22" strokeLinecap="round" />
      <path d="M161 141 L164 134" stroke={COAT_SHADE} strokeWidth="22" />
      <circle cx="166" cy="122" r="11" fill={SARI_SKIN} />
      <rect x="163" y="98" width="7" height="20" rx="3.5" fill={SARI_SKIN} />
      <path d="M158 124 q4 4 10 2" fill="none" stroke={SARI_SKIN_SHADE} strokeWidth="2" strokeLinecap="round" />
    </g>
  </svg>
);

/** Dr. Sari sharing a sleep tip, with a moon in her speech bubble. */
export const DoctorSariCartoon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <Portrait
    className={className}
    decor={
      <>
        <g className="motion-safe:animate-float" style={{ animationDelay: '-2s' }}>
          <rect x="146" y="14" width="56" height="36" rx="13" fill={WHITE} stroke="#c7d2fe" strokeWidth="2" />
          <path d="M160 48 L154 62 L172 49 Z" fill={WHITE} />
          <path d="M159 48.5 L172 48.5" stroke={WHITE} strokeWidth="3" />
          <path d="M170 23 a8 8 0 1 0 8 11 a6.2 6.2 0 1 1 -8 -11 z" className="fill-circadian" />
          <Sparkle x={188} y={27} size={3.5} className="fill-bio-2" delay="0.6s" />
          <Sparkle x={192} y={39} size={2.5} className="fill-bio-2" delay="1.4s" />
        </g>
        <HealthCross x={26} y={88} size={12} delay="0.8s" />
        <Sparkle x={38} y={40} size={4.5} className={STAR} delay="1.4s" />
        <Heart x={200} y={168} scale={1.1} delay="0.4s" />
      </>
    }
  >
    <DoctorSariFigure x={10} y={14} />
  </Portrait>
);

const NURSE_SKIN = '#c98d63';
const NURSE_SKIN_SHADE = '#ad7350';
const NURSE_HAIR = '#1c1917';

/** Ners Bima, waist up: scrub cap, scrubs, ID lanyard and a steaming mug of warm milk. */
const NurseFigure: React.FC<{ x?: number; y?: number; width?: number; height?: number }> = ({
  x = 0,
  y = 0,
  width = 200,
  height = 240,
}) => (
  <svg x={x} y={y} width={width} height={height} viewBox="0 0 200 240" overflow="visible">
    {/* scrubs with a V-neck */}
    <path d="M40 242 C40 192 64 160 100 160 C136 160 160 192 160 242 Z" className="fill-bio-2" />
    <path d="M84 161 L100 190 L116 161 Z" fill={NURSE_SKIN_SHADE} />
    <path d="M82 160 L100 193 L118 160" fill="none" stroke="#0f766e" strokeWidth="4" strokeLinejoin="round" />
    <path d="M62 242 L66 208 M138 242 L134 208" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
    {/* neck, ears, head */}
    <rect x="89" y="134" width="22" height="30" rx="9" fill={NURSE_SKIN_SHADE} />
    <circle cx="62" cy="110" r="8" fill={NURSE_SKIN_SHADE} />
    <circle cx="138" cy="110" r="8" fill={NURSE_SKIN_SHADE} />
    <circle cx="100" cy="106" r="38" fill={NURSE_SKIN} />
    {/* sideburns and a dotted scrub cap */}
    <path d="M63 106 C62 98 64 92 68 88 L71 106 Z M137 106 C138 98 136 92 132 88 L129 106 Z" fill={NURSE_HAIR} />
    <path d="M60 98 C56 66 78 48 100 48 C122 48 144 66 140 98 C128 88 114 84 100 84 C86 84 72 88 60 98 Z" className="fill-bio-2" />
    <path d="M60 98 C72 88 86 84 100 84 C114 84 128 88 140 98" fill="none" stroke="#0f766e" strokeWidth="4" strokeLinecap="round" />
    <g fill={WHITE} opacity="0.85">
      <circle cx="82" cy="66" r="2.6" />
      <circle cx="100" cy="60" r="2.6" />
      <circle cx="118" cy="66" r="2.6" />
      <circle cx="91" cy="76" r="2.2" />
      <circle cx="109" cy="76" r="2.2" />
    </g>
    {/* happy closed eyes, cheeks, grin */}
    <path d="M80 106 q8 -8 16 0 M104 106 q8 -8 16 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    <circle cx="76" cy="121" r="6" fill={CHEEK} />
    <circle cx="124" cy="121" r="6" fill={CHEEK} />
    <path d="M87 119 Q100 136 113 119 Q100 125 87 119 Z" fill={INK} />
    {/* lanyard and ID card */}
    <path d="M86 166 C88 186 94 200 98 208 M114 166 C112 186 106 200 102 208" fill="none" className="stroke-circadian" strokeWidth="3" strokeLinecap="round" />
    <rect x="88" y="206" width="24" height="30" rx="4" fill={WHITE} stroke="#cbd5e1" strokeWidth="1.5" />
    <rect x="93" y="211" width="14" height="9" rx="2" className="fill-circadian" opacity="0.8" />
    <path d="M93 226h14M93 231h9" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
    {/* warm milk: steam rises */}
    <g fill="none" stroke="#a5b4fc" strokeWidth="3" strokeLinecap="round">
      <path d="M136 180 q-5 -7 0 -14 q5 -7 0 -14" className="motion-safe:animate-zzz" style={fillBox} />
      <path d="M148 182 q-5 -7 0 -14 q5 -7 0 -14" className="motion-safe:animate-zzz" style={{ ...fillBox, animationDelay: '1.1s' }} />
    </g>
    <rect x="126" y="186" width="32" height="36" rx="7" fill={WHITE} />
    <ellipse cx="142" cy="189" rx="13" ry="3.5" fill="#e0e7ff" />
    <path d="M158 195 c10 0 10 18 0 18" fill="none" stroke={WHITE} strokeWidth="5" strokeLinecap="round" />
    <path d="M139 199 a6 6 0 1 0 6 8.4 a4.6 4.6 0 1 1 -6 -8.4 z" className="fill-circadian" />
    <circle cx="127" cy="211" r="9" fill={NURSE_SKIN} />
  </svg>
);

/** Ners Bima with a mug of warm milk before bed. */
export const NurseCartoon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <Portrait
    className={className}
    decor={
      <>
        <HealthCross x={196} y={66} size={13} delay="0.5s" />
        <Heart x={26} y={92} scale={1.2} delay="1.1s" />
        <Sparkle x={44} y={34} size={4.5} className={STAR} delay="0.2s" />
        <Sparkle x={200} y={178} size={3.5} className={STAR} delay="1.7s" />
      </>
    }
  >
    <NurseFigure x={10} y={14} />
  </Portrait>
);

const KID_SKIN = '#a8714d';
const KID_SKIN_SHADE = '#8e5b3b';
const KID_HAIR = '#2a1a12';
const PLUSH = '#c7d2fe';
const PLUSH_SHADE = '#a5b4fc';

/** A sleepy child in starry pyjamas, yawning and hugging a plush bear. */
const KidFigure: React.FC<{ x?: number; y?: number; width?: number; height?: number }> = ({ x = 0, y = 0, width = 200, height = 240 }) => (
  <svg x={x} y={y} width={width} height={height} viewBox="0 0 200 240" overflow="visible">
    {/* pyjamas */}
    <path d="M46 242 C46 196 68 166 100 166 C132 166 154 196 154 242 Z" className="fill-circadian" />
    <path d="M84 168 Q100 184 116 168" fill="none" stroke="#c7d2fe" strokeWidth="4" strokeLinecap="round" />
    <Sparkle x={62} y={206} size={4} className={STAR} delay="0.4s" />
    <Sparkle x={142} y={200} size={3.5} className={STAR} delay="1.3s" />
    <Sparkle x={58} y={234} size={3} className={STAR} delay="2s" />
    {/* neck, hair puffs, ears, head */}
    <rect x="91" y="140" width="18" height="30" rx="8" fill={KID_SKIN_SHADE} />
    <circle cx="60" cy="72" r="19" fill={KID_HAIR} />
    <circle cx="140" cy="72" r="19" fill={KID_HAIR} />
    <rect x="68" y="80" width="11" height="7" rx="3" className="fill-bio-2" transform="rotate(-35 73 83)" />
    <rect x="121" y="80" width="11" height="7" rx="3" className="fill-bio-2" transform="rotate(35 127 83)" />
    <circle cx="63" cy="112" r="7" fill={KID_SKIN_SHADE} />
    <circle cx="137" cy="112" r="7" fill={KID_SKIN_SHADE} />
    <circle cx="100" cy="108" r="37" fill={KID_SKIN} />
    <path d="M64 104 C60 76 80 64 100 64 C120 64 140 76 136 104 C128 90 116 84 104 86 C96 80 84 82 78 88 C72 92 68 98 64 104 Z" fill={KID_HAIR} />
    {/* sleepy eyes, yawn */}
    <path d="M80 110 q7 4 14 0 M106 110 q7 4 14 0" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="78" cy="122" r="5.5" fill={CHEEK} />
    <circle cx="122" cy="122" r="5.5" fill={CHEEK} />
    <ellipse cx="100" cy="128" rx="5.5" ry="6.5" fill="#3b1d14" className="motion-safe:animate-breathe" style={fillBox} />
    {/* plush bear */}
    <circle cx="82" cy="176" r="7.5" fill={PLUSH_SHADE} />
    <circle cx="118" cy="176" r="7.5" fill={PLUSH_SHADE} />
    <ellipse cx="100" cy="224" rx="25" ry="22" fill={PLUSH} />
    <circle cx="100" cy="190" r="19" fill={PLUSH} />
    <ellipse cx="100" cy="196" rx="8.5" ry="6.5" fill="#e0e7ff" />
    <ellipse cx="100" cy="193.5" rx="3" ry="2.2" fill={INK} />
    <circle cx="93" cy="186" r="2.2" fill={INK} />
    <circle cx="107" cy="186" r="2.2" fill={INK} />
    {/* arms around the bear */}
    <path d="M56 204 C66 222 80 228 92 224" fill="none" stroke="#4f46e5" strokeWidth="15" strokeLinecap="round" />
    <path d="M144 204 C134 222 120 228 108 224" fill="none" stroke="#4f46e5" strokeWidth="15" strokeLinecap="round" />
    <circle cx="94" cy="222" r="7" fill={KID_SKIN} />
    <circle cx="106" cy="222" r="7" fill={KID_SKIN} />
  </svg>
);

/** A sleepy child with a plush bear; Zzz drift up beside the moon. */
export const KidPatientCartoon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <Portrait
    className={className}
    decor={
      <>
        <Moon cx={40} cy={46} r={13} />
        <Sparkle x={200} y={128} size={3.5} className={STAR} delay="1.6s" />
        <Sparkle x={24} y={110} size={3} className={STAR} delay="0.7s" />
        <g className="fill-brand" fontFamily="Montserrat, Inter, sans-serif" fontWeight="800">
          <text x="172" y="80" fontSize="12" className="motion-safe:animate-zzz" style={fillBox}>
            z
          </text>
          <text x="182" y="61" fontSize="16" className="motion-safe:animate-zzz" style={{ ...fillBox, animationDelay: '0.9s' }}>
            z
          </text>
          <text x="194" y="40" fontSize="20" className="motion-safe:animate-zzz" style={{ ...fillBox, animationDelay: '1.8s' }}>
            Z
          </text>
        </g>
      </>
    }
  >
    <KidFigure x={10} y={14} />
  </Portrait>
);

const OPA_SKIN = '#ecbc98';
const OPA_SKIN_SHADE = '#d39f7a';
const SILVER = '#e2e8f0';

/** Grandpa dozing in an armchair under a reading lamp, a blanket on his lap. */
export const GrandpaNapScene: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 280 200" className={className} aria-hidden="true" focusable="false">
    <ellipse cx="146" cy="124" rx="128" ry="72" className="fill-circadian" opacity="0.1" />
    <Moon cx={36} cy={34} r={12} />
    <Sparkle x={72} y={18} size={4} className={STAR} delay="0.5s" />
    <Sparkle x={16} y={80} size={3} className={STAR} delay="1.5s" />

    {/* floor lamp with a warm glow */}
    <circle cx="240" cy="62" r="34" fill={MOON} opacity="0.2" className="motion-safe:animate-pulse-soft" style={fillBox} />
    <rect x="238" y="68" width="4" height="114" rx="2" fill="#94a3b8" />
    <ellipse cx="240" cy="184" rx="16" ry="4" fill="#94a3b8" />
    <path d="M222 70 L258 70 L250 42 L230 42 Z" fill="#e0e7ff" />
    <ellipse cx="140" cy="191" rx="104" ry="7" fill="#0f172a" opacity="0.14" />

    {/* armchair back */}
    <rect x="64" y="60" width="152" height="116" rx="34" className="fill-circadian" />
    <rect x="76" y="70" width="128" height="72" rx="26" fill="#818cf8" opacity="0.4" />
    <rect x="74" y="176" width="10" height="14" rx="3" fill="#3730a3" />
    <rect x="196" y="176" width="10" height="14" rx="3" fill="#3730a3" />

    {/* grandpa, breathing slowly */}
    <g className="motion-safe:animate-breathe" style={{ transformBox: 'view-box', transformOrigin: '140px 176px' }}>
      <path d="M98 178 C98 138 116 118 140 118 C164 118 182 138 182 178 Z" fill="#334155" />
      <path d="M128 119 L140 142 L152 119 Z" fill={WHITE} />
      <circle cx="140" cy="152" r="2.2" fill={WHITE} opacity="0.8" />
      <circle cx="140" cy="164" r="2.2" fill={WHITE} opacity="0.8" />
      <rect x="132" y="104" width="16" height="18" rx="6" fill={OPA_SKIN_SHADE} />
      <g transform="rotate(12 140 100)">
        <circle cx="117" cy="92" r="5" fill={OPA_SKIN_SHADE} />
        <circle cx="163" cy="92" r="5" fill={OPA_SKIN_SHADE} />
        <circle cx="140" cy="88" r="24" fill={OPA_SKIN} />
        <ellipse cx="119" cy="82" rx="6" ry="9" fill={SILVER} />
        <ellipse cx="161" cy="82" rx="6" ry="9" fill={SILVER} />
        <path d="M132 66 q8 -7 16 0" fill="none" stroke={SILVER} strokeWidth="3" strokeLinecap="round" />
        <g fill="none" stroke="#475569" strokeWidth="2">
          <circle cx="131" cy="74" r="6" />
          <circle cx="149" cy="74" r="6" />
          <path d="M137 74h6" />
        </g>
        <path d="M127 89 q5 3 10 0 M143 89 q5 3 10 0" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="124" cy="97" r="4" fill={CHEEK} />
        <circle cx="156" cy="97" r="4" fill={CHEEK} />
        <path d="M126 99 q7 -6 14 0 q7 -6 14 0 q-7 7 -14 2 q-7 5 -14 -2 Z" fill={SILVER} />
        <path d="M135 105 q5 2.5 10 0" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </g>

    {/* armrests and a blanket on his lap */}
    <rect x="48" y="124" width="42" height="60" rx="18" fill="#4f46e5" />
    <rect x="190" y="124" width="42" height="60" rx="18" fill="#4f46e5" />
    <path d="M86 160 C112 150 168 150 194 158 L198 188 C160 196 120 196 82 188 Z" className="fill-bio-2" />
    <path d="M102 158 L100 190 M126 155 L126 192 M152 155 L154 192 M176 157 L180 190" stroke={WHITE} strokeWidth="3" opacity="0.3" />

    <g className="fill-brand" fontFamily="Montserrat, Inter, sans-serif" fontWeight="800">
      <text x="176" y="62" fontSize="12" className="motion-safe:animate-zzz" style={fillBox}>
        z
      </text>
      <text x="188" y="44" fontSize="16" className="motion-safe:animate-zzz" style={{ ...fillBox, animationDelay: '0.9s' }}>
        z
      </text>
      <text x="202" y="24" fontSize="20" className="motion-safe:animate-zzz" style={{ ...fillBox, animationDelay: '1.8s' }}>
        Z
      </text>
    </g>
  </svg>
);

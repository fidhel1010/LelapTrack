import React, { useId } from 'react';
import type { ActiveTab } from '../../types/index.ts';

/*
 * Illustrated backdrops for the main content, a different picture on every page, in two
 * layers that sit behind the glass cards:
 *
 * - BackdropSky: a fixed layer under the header and beside the sidebar with twinkling
 *   stars, drifting clouds and small doodles floating in the side margins (lg and up).
 * - BackdropScene: a panorama per page (a sleeping town with a clinic, a bedroom, sheep
 *   jumping a fence, moon phases over the mountains, a cat asleep on the moon above a sea
 *   of clouds, a heartbeat running over the hills). It sticks to the bottom of the screen
 *   while scrolling and rests, in full, on top of the footer at the end of the page, its
 *   ground fading into the footer's navy.
 *
 * Colors come from the --lt-scene-* tokens. They are opaque, so overlapping hills and
 * buildings never darken each other: soft lavender in light mode, deep indigo silhouettes
 * in dark mode, teal for trees and health marks, pale yellow only for the moon, stars and
 * lamplight. Decorative only: aria-hidden, hidden in print, every animation motion-safe.
 */

const fillBox: React.CSSProperties = { transformBox: 'fill-box', transformOrigin: 'center' };
const wait = (s: number): React.CSSProperties => ({ ...fillBox, animationDelay: `${s}s` });

/** Points of a five-point star centred on (cx, cy). */
const star5 = (cx: number, cy: number, R: number, r = R * 0.46) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const d = i % 2 ? r : R;
    return `${i ? 'L' : 'M'}${(cx + d * Math.cos(a)).toFixed(1)} ${(cy + d * Math.sin(a)).toFixed(1)}`;
  }).join('') + 'Z';

/* ------------------------------------------------------------------ */
/* Shared pieces                                                        */
/* ------------------------------------------------------------------ */

/** Four-point sparkle with concave sides, centred on (x, y). */
const Sparkle: React.FC<{ x: number; y: number; s?: number; d?: number }> = ({ x, y, s = 6, d = 0 }) => (
  <path
    d={`M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`}
    className="fill-scene-star motion-safe:animate-sparkle"
    style={wait(d)}
  />
);

type Spot = readonly [x: number, y: number, size: number];

const Sparkles: React.FC<{ list: readonly Spot[] }> = ({ list }) => (
  <>
    {list.map(([x, y, s], i) => (
      <Sparkle key={`${x}-${y}`} x={x} y={y} s={s} d={(i % 4) * 0.8} />
    ))}
  </>
);

/** Crescent moon with a soft halo. */
const Moon: React.FC<{ cx: number; cy: number; r: number }> = ({ cx, cy, r }) => {
  const id = useId();
  return (
    <g>
      <circle cx={cx} cy={cy} r={r * 2.1} className="fill-scene-glow" opacity="0.5" />
      <circle cx={cx} cy={cy} r={r * 1.5} className="fill-scene-glow" />
      <mask id={id}>
        <rect x={cx - r * 2} y={cy - r * 2} width={r * 4} height={r * 4} fill="#fff" />
        <circle cx={cx + r * 0.52} cy={cy - r * 0.4} r={r * 0.88} fill="#000" />
      </mask>
      <g mask={`url(#${id})`}>
        <circle cx={cx} cy={cy} r={r} className="fill-scene-lamp" />
        <circle cx={cx - r * 0.45} cy={cy + r * 0.36} r={r * 0.13} className="fill-scene-crater" />
        <circle cx={cx - r * 0.18} cy={cy + r * 0.68} r={r * 0.08} className="fill-scene-crater" />
        <circle cx={cx - r * 0.66} cy={cy - r * 0.08} r={r * 0.09} className="fill-scene-crater" />
      </g>
    </g>
  );
};

const CLOUD = (
  <>
    <rect x="-102" y="-6" width="204" height="44" rx="22" />
    <circle cx="-46" cy="-6" r="32" />
    <circle cx="8" cy="-20" r="42" />
    <circle cx="62" cy="-2" r="26" />
  </>
);

/** Puffy cloud; drawn opaque, then faded as one group so the puffs never show seams. */
const CloudShape: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} style={{ opacity: 'var(--lt-scene-cloud-alpha)' }}>
    <g className="fill-scene-cloud-shade" transform="translate(0 7)">
      {CLOUD}
    </g>
    <g className="fill-scene-cloud">{CLOUD}</g>
  </g>
);

const CloudArt: React.FC<{ className: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg viewBox="-110 -66 220 112" className={className} style={style} aria-hidden="true" focusable="false">
    <CloudShape x={0} y={0} />
  </svg>
);

/** Little "z z Z" that rises and fades. */
const Zzz: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g
    transform={`translate(${x} ${y}) scale(${s})`}
    className="fill-none stroke-scene-ink"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M0 0h8l-8 9h8" className="motion-safe:animate-zzz" style={wait(0)} />
    <path d="M12 -14h10l-10 11h10" className="motion-safe:animate-zzz" style={wait(1.2)} />
    <path d="M27 -32h12l-12 14h12" className="motion-safe:animate-zzz" style={wait(2.4)} />
  </g>
);

const Tree: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-3" y="-14" width="6" height="22" rx="3" className="fill-scene-ink" />
    <circle cx="0" cy="-28" r="18" className="fill-scene-tree" />
    <circle cx="-7" cy="-22" r="10" className="fill-scene-tree-2" />
  </g>
);

const Pine: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-2.5" y="-8" width="5" height="12" rx="1.5" className="fill-scene-ink" />
    <path d="M0 -58L15 -30H8L21 -8H-21L-8 -30H-15Z" className="fill-scene-tree" />
    <path d="M0 -58L15 -30H8L21 -8H4L4 -50Z" className="fill-scene-tree-2" />
  </g>
);

/**
 * Panorama frame: 1440 × 360, anchored to the bottom and cropped at the sides on phones.
 * `ground` is a fill that fades from the scene's near color into the footer navy.
 */
const Panorama: React.FC<{ children: (ground: string) => React.ReactNode }> = ({ children }) => {
  const id = useId();
  return (
    <svg
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-x-0 bottom-0 w-full aspect-[4/1] min-h-40 max-h-[19rem] motion-safe:animate-fade"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-ground`} x1="0" y1="280" x2="0" y2="360" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: 'var(--lt-scene-near)' }} />
          <stop offset="1" style={{ stopColor: 'var(--lt-scene-base)' }} />
        </linearGradient>
      </defs>
      {children(`url(#${id}-ground)`)}
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* Dashboard: a sleeping town around a small clinic                     */
/* ------------------------------------------------------------------ */

type Win = readonly [dx: number, dy: number, lit?: 1];
type Building = { x: number; w: number; top: number; roof?: number; win: readonly Win[] };

const TOWN: readonly Building[] = [
  { x: 190, w: 56, top: 266, roof: 242, win: [[23, 12, 1]] },
  { x: 256, w: 46, top: 246, win: [[8, 12, 1], [28, 12]] },
  { x: 318, w: 60, top: 262, roof: 236, win: [[10, 12, 1], [40, 12]] },
  { x: 388, w: 44, top: 238, win: [[8, 12], [26, 12, 1], [8, 34, 1], [26, 34]] },
  { x: 442, w: 72, top: 256, roof: 224, win: [[12, 14, 1], [50, 14, 1]] },
  { x: 548, w: 50, top: 212, win: [[8, 12, 1], [32, 12], [8, 36], [32, 36, 1], [8, 60, 1], [32, 60]] },
  { x: 880, w: 70, top: 256, roof: 226, win: [[12, 14, 1], [48, 14]] },
  { x: 960, w: 48, top: 224, win: [[8, 12, 1], [30, 12, 1], [8, 36], [30, 36, 1]] },
  { x: 1018, w: 62, top: 262, roof: 238, win: [[26, 12, 1]] },
  { x: 1122, w: 76, top: 250, roof: 220, win: [[13, 14], [53, 14, 1]] },
  { x: 1212, w: 46, top: 262, win: [[8, 12], [28, 12, 1]] },
  { x: 1270, w: 66, top: 268, roof: 244, win: [[28, 12, 1]] },
];

const House: React.FC<Building> = ({ x, w, top, roof, win }) => (
  <g>
    <path
      className="fill-scene-near"
      d={
        roof
          ? `M${x} 360V${top}H${x - 5}L${x + w / 2} ${roof}L${x + w + 5} ${top}H${x + w}V360Z`
          : `M${x} 360V${top + 5}Q${x} ${top} ${x + 5} ${top}H${x + w - 5}Q${x + w} ${top} ${x + w} ${top + 5}V360Z`
      }
    />
    {win.map(([dx, dy, lit]) => (
      <rect
        key={`${dx}-${dy}`}
        x={x + dx}
        y={top + dy}
        width="10"
        height="12"
        rx="2"
        className={lit ? 'fill-scene-lamp' : 'fill-scene-mid'}
      />
    ))}
  </g>
);

/** Small hospital with a glowing health cross on the roof. */
const Clinic: React.FC<{ x: number }> = ({ x }) => (
  <g>
    <rect x={x - 116} y={244} width="58" height="116" rx="6" className="fill-scene-near" />
    <rect x={x + 58} y={244} width="58" height="116" rx="6" className="fill-scene-near" />
    <rect x={x - 68} y={198} width="136" height="162" rx="8" className="fill-scene-near" />
    <rect x={x - 74} y={192} width="148" height="12" rx="5" className="fill-scene-ink" />
    <circle cx={x} cy={166} r="38" className="fill-scene-teal-glow motion-safe:animate-pulse-soft" style={fillBox} />
    <rect x={x - 22} y={146} width="44" height="40" rx="11" className="fill-scene-soft" />
    <path d={`M${x - 5} 152h10v9h9v10h-9v9h-10v-9h-9v-10h9z`} className="fill-scene-teal" />
    <rect x={x - 3} y={186} width="6" height="7" className="fill-scene-ink" />
    {[216, 242, 268].flatMap((wy, r) =>
      [-50, -24, 12, 38].map((dx, c) => (
        <rect
          key={`${wy}${dx}`}
          x={x + dx}
          y={wy}
          width="12"
          height="14"
          rx="2.5"
          className={(r * 4 + c) % 3 === 1 ? 'fill-scene-mid' : 'fill-scene-lamp'}
        />
      ))
    )}
    {[-106, -82, 70, 94].flatMap((dx) =>
      [258, 284].map((wy) => (
        <rect
          key={`w${dx}${wy}`}
          x={x + dx}
          y={wy}
          width="12"
          height="14"
          rx="2.5"
          className={(dx + wy) % 3 ? 'fill-scene-lamp' : 'fill-scene-mid'}
        />
      ))
    )}
    <rect x={x - 26} y={292} width="52" height="8" rx="3" className="fill-scene-teal" />
    <rect x={x - 18} y={300} width="36" height="24" rx="3" className="fill-scene-lamp" />
    <path d={`M${x} 300v24`} className="stroke-scene-near" strokeWidth="2" />
  </g>
);

const StreetLamp: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <circle cx={x} cy={y - 56} r="22" className="fill-scene-glow motion-safe:animate-pulse-soft" style={fillBox} />
    <rect x={x - 2} y={y - 52} width="4" height="52" rx="2" className="fill-scene-ink" />
    <rect x={x - 6} y={y - 62} width="12" height="11" rx="4" className="fill-scene-lamp" />
    <rect x={x - 9} y={y - 66} width="18" height="5" rx="2.5" className="fill-scene-ink" />
  </g>
);

const TownScene: React.FC = () => (
  <Panorama>
    {(ground) => (
      <>
        <Sparkles list={[[150, 92, 5], [420, 70, 4], [620, 118, 4.5], [860, 84, 4], [1290, 120, 5], [1380, 76, 4]]} />
        <Moon cx={1060} cy={112} r={30} />
        <CloudShape x={300} y={142} s={0.45} />
        <CloudShape x={1240} y={186} s={0.32} />
        <path
          className="fill-scene-far"
          d="M0 222C130 194 250 188 380 204C520 222 620 196 760 184C900 174 1010 202 1150 200C1270 198 1360 182 1440 188V360H0Z"
        />
        <path
          className="fill-scene-mid"
          d="M0 276C150 254 300 260 450 272C600 284 730 260 880 254C1040 248 1200 272 1440 260V360H0Z"
        />
        {TOWN.map((b) => (
          <House key={b.x} {...b} />
        ))}
        <Clinic x={720} />
        <Tree x={306} y={304} s={0.8} />
        <Tree x={528} y={300} />
        <Tree x={858} y={298} />
        <Tree x={1102} y={302} s={0.9} />
        <Zzz x={486} y={208} />
        <path fill={ground} d="M0 316C190 300 370 308 560 316C750 324 920 302 1100 306C1250 310 1360 320 1440 314V360H0Z" />
        <StreetLamp x={250} y={306} />
        <StreetLamp x={640} y={320} />
        <StreetLamp x={1180} y={308} />
      </>
    )}
  </Panorama>
);

/* ------------------------------------------------------------------ */
/* Journal: a cozy bedroom at night                                     */
/* ------------------------------------------------------------------ */

const MoonWindow: React.FC = () => {
  const id = useId();
  const glass = 'M440 250V150a50 50 0 0 1 100 0V250Z';
  return (
    <g>
      <path d={glass} className="fill-scene-night" />
      <clipPath id={id}>
        <path d={glass} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <circle cx="514" cy="140" r="26" className="fill-scene-glow" />
        <circle cx="514" cy="140" r="14" className="fill-scene-lamp" />
        <Sparkle x={464} y={132} s={4} />
        <Sparkle x={524} y={196} s={3.5} d={1.2} />
        <Sparkle x={470} y={212} s={3} d={2} />
        <path d="M440 236C460 224 480 226 500 232C520 238 530 230 540 226V250H440Z" className="fill-scene-far" />
      </g>
      <path d={glass} className="fill-none stroke-scene-ink" strokeWidth="7" strokeLinejoin="round" />
      <path d="M490 100V250M440 176H540" className="stroke-scene-ink" strokeWidth="4" />
      <rect x="428" y="246" width="124" height="10" rx="4" className="fill-scene-ink" />
      {/* curtains on a rod */}
      <path d="M416 98C434 138 424 206 436 262H404C398 206 408 142 416 98Z" className="fill-scene-accent" />
      <path d="M564 98C546 138 556 206 544 262H576C582 206 572 142 564 98Z" className="fill-scene-accent" />
      <rect x="398" y="92" width="184" height="7" rx="3.5" className="fill-scene-ink" />
      <circle cx="398" cy="95.5" r="5" className="fill-scene-ink" />
      <circle cx="582" cy="95.5" r="5" className="fill-scene-ink" />
    </g>
  );
};

const Bed: React.FC = () => (
  <g>
    <rect x="720" y="196" width="38" height="122" rx="16" className="fill-scene-near" />
    <rect x="728" y="206" width="22" height="40" rx="10" className="fill-scene-mid" />
    <rect x="746" y="284" width="436" height="26" rx="10" className="fill-scene-near" />
    <rect x="760" y="306" width="12" height="12" rx="3" className="fill-scene-near" />
    <rect x="1154" y="306" width="12" height="12" rx="3" className="fill-scene-near" />
    <rect x="754" y="258" width="420" height="32" rx="14" className="fill-scene-soft" />
    <rect x="754" y="278" width="420" height="12" rx="6" className="fill-scene-soft-2" />
    <rect x="766" y="232" width="96" height="36" rx="18" className="fill-scene-soft" />
    <path d="M782 262c20 4 46 4 66 0" className="fill-none stroke-scene-soft-2" strokeWidth="4" strokeLinecap="round" />
    <path d="M846 252C916 234 1056 232 1174 244L1180 300C1060 308 930 308 842 300Z" className="fill-scene-accent" />
    <path d="M846 252C916 234 1056 232 1174 244L1175 258C1056 248 922 250 848 266Z" className="fill-scene-soft" />
    <path
      d="M940 252L934 304M1040 248L1036 306M1124 250L1122 302"
      className="stroke-scene-soft-2"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <rect x="1168" y="248" width="30" height="70" rx="12" className="fill-scene-near" />
  </g>
);

const BedroomScene: React.FC = () => (
  <Panorama>
    {(ground) => (
      <>
        <MoonWindow />
        {/* framed picture above the bed */}
        <rect x="930" y="118" width="84" height="62" rx="6" className="fill-scene-soft-2 stroke-scene-ink" strokeWidth="5" />
        <path d="M936 172C956 156 972 160 986 166C998 172 1004 164 1008 160V176H936Z" className="fill-scene-tree" />
        <circle cx="992" cy="138" r="7" className="fill-scene-lamp" />
        {/* floor and rug */}
        <rect x="0" y="316" width="1440" height="44" fill={ground} />
        <rect x="0" y="313" width="1440" height="4" className="fill-scene-ink" />
        <ellipse cx="960" cy="336" rx="300" ry="14" className="fill-scene-accent" />
        {/* plant */}
        <path d="M340 276C300 250 292 214 310 196C322 226 332 250 340 276Z" className="fill-scene-tree" />
        <path d="M340 276C378 246 392 208 370 186C360 220 348 246 340 276Z" className="fill-scene-tree-2" />
        <path d="M340 278C334 240 340 200 348 168C354 206 350 244 340 278Z" className="fill-scene-tree" />
        <path d="M314 274H366L360 318H320Z" className="fill-scene-near" />
        <rect x="310" y="268" width="60" height="10" rx="4" className="fill-scene-ink" />
        {/* nightstand with a lamp and the sleep journal */}
        <circle cx="630" cy="214" r="46" className="fill-scene-glow motion-safe:animate-pulse-soft" style={fillBox} />
        <rect x="600" y="254" width="96" height="64" rx="8" className="fill-scene-near" />
        <rect x="608" y="266" width="80" height="20" rx="4" className="fill-scene-mid" />
        <circle cx="648" cy="276" r="3" className="fill-scene-lamp" />
        <rect x="627" y="222" width="6" height="32" rx="3" className="fill-scene-ink" />
        <rect x="616" y="249" width="28" height="6" rx="3" className="fill-scene-ink" />
        <path d="M612 224L620 194H640L648 224Z" className="fill-scene-lamp" />
        <rect x="656" y="246" width="34" height="8" rx="2" className="fill-scene-accent" />
        <path d="M660 242L686 237" className="stroke-scene-ink" strokeWidth="3" strokeLinecap="round" />
        <Bed />
        <Zzz x={806} y={214} s={1.1} />
        {/* stool with the alarm clock */}
        <rect x="1224" y="278" width="52" height="10" rx="4" className="fill-scene-near" />
        <path d="M1230 288L1224 318M1270 288L1276 318" className="stroke-scene-near" strokeWidth="6" strokeLinecap="round" />
        <circle cx="1234" cy="232" r="7" className="fill-scene-ink" />
        <circle cx="1266" cy="232" r="7" className="fill-scene-ink" />
        <path d="M1236 272L1232 278M1264 272L1268 278" className="stroke-scene-ink" strokeWidth="4" strokeLinecap="round" />
        <circle cx="1250" cy="252" r="22" className="fill-scene-soft stroke-scene-ink" strokeWidth="4" />
        <path d="M1250 238V252L1259 258" className="fill-none stroke-scene-ink" strokeWidth="3" strokeLinecap="round" />
      </>
    )}
  </Panorama>
);

/* ------------------------------------------------------------------ */
/* Cycle calculator: counting sheep over a fence                        */
/* ------------------------------------------------------------------ */

/** Sleepy sheep, feet at (x, y), facing right unless flipped. */
const Sheep: React.FC<{ x: number; y: number; s?: number; flip?: boolean }> = ({ x, y, s = 1, flip }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <g className="fill-scene-face">
      <rect x="-24" y="-20" width="7" height="20" rx="3.5" />
      <rect x="-10" y="-20" width="7" height="20" rx="3.5" />
      <rect x="8" y="-20" width="7" height="20" rx="3.5" />
      <rect x="22" y="-20" width="7" height="20" rx="3.5" />
    </g>
    <g className="fill-scene-soft">
      <circle cx="-30" cy="-28" r="9" />
      <circle cx="-20" cy="-36" r="14" />
      <circle cx="-4" cy="-44" r="17" />
      <circle cx="14" cy="-42" r="15" />
      <circle cx="24" cy="-30" r="12" />
      <circle cx="-12" cy="-24" r="13" />
      <circle cx="8" cy="-24" r="14" />
    </g>
    <ellipse cx="34" cy="-40" rx="11" ry="13" transform="rotate(-18 34 -40)" className="fill-scene-face" />
    <ellipse cx="25" cy="-50" rx="7" ry="3.6" transform="rotate(-30 25 -50)" className="fill-scene-face" />
    <circle cx="30" cy="-53" r="5" className="fill-scene-soft" />
    <path d="M33 -41q3.5 3 7 0" className="fill-none stroke-scene-soft" strokeWidth="2" strokeLinecap="round" />
  </g>
);

const Fence: React.FC<{ x: number }> = ({ x }) => (
  <g className="fill-scene-ink">
    {[0, 66, 132, 198].map((dx) => (
      <rect key={dx} x={x + dx} y="236" width="12" height="82" rx="6" />
    ))}
    <rect x={x - 8} y="252" width="230" height="9" rx="4.5" />
    <rect x={x - 8} y="280" width="230" height="9" rx="4.5" />
  </g>
);

const TUFTS: readonly (readonly [number, number])[] = [
  [214, 304],
  [470, 306],
  [536, 312],
  [1046, 306],
  [1164, 300],
  [1322, 304],
];

const MeadowScene: React.FC = () => (
  <Panorama>
    {(ground) => (
      <>
        <Sparkles list={[[180, 100, 4.5], [610, 88, 4], [930, 120, 5], [1290, 96, 4.5], [1390, 150, 3.5]]} />
        <Moon cx={420} cy={124} r={28} />
        <CloudShape x={1120} y={132} s={0.42} />
        <CloudShape x={170} y={176} s={0.3} />
        <path
          className="fill-scene-far"
          d="M0 214C170 180 350 184 530 204C710 224 860 190 1040 182C1220 174 1340 198 1440 192V360H0Z"
        />
        <Sheep x={330} y={202} s={0.34} />
        <Sheep x={1214} y={188} s={0.3} flip />
        <path
          className="fill-scene-mid"
          d="M0 264C200 240 400 248 600 262C800 276 960 244 1160 242C1300 240 1380 254 1440 250V360H0Z"
        />
        <path fill={ground} d="M0 306C220 292 440 300 660 308C880 316 1060 294 1260 298C1360 300 1410 306 1440 304V360H0Z" />
        <Fence x={670} />
        <Sheep x={588} y={314} s={0.9} />
        {/* the one in the air: drawn at the top of its jump, so a still frame still reads */}
        <g className="motion-safe:animate-hop" style={fillBox}>
          <Sheep x={775} y={212} s={0.9} />
        </g>
        <Sheep x={978} y={312} s={0.84} />
        {TUFTS.map(([x, y]) => (
          <path
            key={x}
            d={`M${x} ${y}q2-10 4 0q2-13 4 0q2-9 4 0`}
            className="fill-none stroke-scene-tree-2"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </>
    )}
  </Panorama>
);

/* ------------------------------------------------------------------ */
/* History: a row of moon phases over the mountains                     */
/* ------------------------------------------------------------------ */

/** One phase: k = lit fraction (0 to 1), lit from the right while waxing. */
const Phase: React.FC<{ cx: number; cy: number; r: number; k: number; waning?: boolean }> = ({ cx, cy, r, k, waning }) => {
  const rx = Math.abs(1 - 2 * k) * r;
  const outer = waning ? 0 : 1;
  const inner = waning ? (k < 0.5 ? 1 : 0) : k < 0.5 ? 0 : 1;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 8} className="fill-scene-glow" opacity={k} />
      <circle cx={cx} cy={cy} r={r} className="fill-scene-far stroke-scene-doodle" strokeWidth="1.5" />
      <path
        d={`M${cx} ${cy - r}A${r} ${r} 0 0 ${outer} ${cx} ${cy + r}A${rx} ${r} 0 0 ${inner} ${cx} ${cy - r}Z`}
        className="fill-scene-lamp"
      />
    </g>
  );
};

const PHASES = [0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25];

const Peak: React.FC<{ cx: number; top: number; w: number; flag?: boolean }> = ({ cx, top, w, flag }) => {
  const half = w / 2;
  const tip = `L${cx - 9} ${top + 8}Q${cx} ${top - 3} ${cx + 9} ${top + 8}`;
  const capY = top + (360 - top) * 0.26;
  const capW = half * 0.26;
  return (
    <g>
      <path d={`M${cx - half} 360${tip}L${cx + half} 360Z`} className="fill-scene-mid" />
      <path d={`M${cx + 3} ${top + 2}L${cx + half} 360H${cx + w * 0.1}Z`} className="fill-scene-near" />
      <path
        d={`M${cx - capW} ${capY}${tip}L${cx + capW} ${capY}L${cx + capW * 0.45} ${capY - 9}L${cx + capW * 0.05} ${capY + 5}L${cx - capW * 0.4} ${capY - 7}Z`}
        className="fill-scene-soft"
      />
      <path
        d={`M${cx + 3} ${top + 4}L${cx + capW} ${capY}L${cx + capW * 0.45} ${capY - 9}L${cx + capW * 0.2} ${capY - 2}Z`}
        className="fill-scene-soft-2"
      />
      {flag && (
        <g>
          <path d={`M${cx} ${top + 2}V${top - 34}`} className="stroke-scene-ink" strokeWidth="3" strokeLinecap="round" />
          <path d={`M${cx + 1} ${top - 33}L${cx + 30} ${top - 25}L${cx + 1} ${top - 16}Z`} className="fill-scene-teal" />
        </g>
      )}
    </g>
  );
};

const PINES: readonly Spot[] = [
  [100, 296, 0.9],
  [136, 294, 1.1],
  [330, 296, 0.95],
  [612, 308, 1],
  [648, 309, 0.8],
  [1180, 294, 1.05],
  [1218, 296, 0.85],
  [1346, 302, 0.95],
];

const MountainScene: React.FC = () => (
  <Panorama>
    {(ground) => (
      <>
        <Sparkles list={[[150, 112, 4.5], [1300, 100, 5], [1400, 164, 3.5], [70, 176, 3.5]]} />
        <path d="M300 132Q720 72 1140 132" className="fill-none stroke-scene-doodle" strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round" />
        {PHASES.map((k, i) => (
          <Phase key={i} cx={300 + i * 140} cy={132 - 30 * Math.sin((Math.PI * i) / 6)} r={14} k={k} waning={i > 3} />
        ))}
        <path
          className="fill-scene-far"
          d="M0 244L100 212Q118 204 136 212L240 252L350 196Q368 186 386 196L500 246L610 206Q628 198 646 208L770 254L880 190Q898 180 916 190L1040 246L1160 210Q1178 202 1196 212L1320 250L1400 224L1440 230V360H0Z"
        />
        <Peak cx={160} top={226} w={300} />
        <Peak cx={470} top={186} w={380} />
        <Peak cx={1260} top={208} w={320} />
        <Peak cx={905} top={162} w={460} flag />
        <path fill={ground} d="M0 300C160 282 320 288 480 298C640 308 800 290 960 286C1120 282 1300 300 1440 292V360H0Z" />
        {/* the trail so far, then the way up to the flag */}
        <path
          d="M742 360C748 344 800 336 806 322C812 306 772 302 786 290C798 280 836 282 850 272"
          className="fill-none stroke-scene-soft"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M850 272L868 236L858 214L882 186L900 166"
          className="fill-none stroke-scene-soft"
          strokeWidth="3"
          strokeDasharray="3 8"
          strokeLinecap="round"
        />
        {[
          [748, 344],
          [806, 322],
          [786, 290],
          [850, 272],
        ].map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r="5" className="fill-scene-lamp motion-safe:animate-twinkle" style={wait(i * 0.5)} />
        ))}
        {PINES.map(([x, y, s]) => (
          <Pine key={x} x={x} y={y} s={s} />
        ))}
      </>
    )}
  </Panorama>
);

/* ------------------------------------------------------------------ */
/* Profile: a cat asleep on the moon above a sea of clouds              */
/* ------------------------------------------------------------------ */

const MoonCat: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => {
  const id = useId();
  return (
    <g transform={`translate(${x - 104 * s} ${y - 112 * s}) scale(${s})`}>
      <circle cx="104" cy="112" r="104" className="fill-scene-glow" opacity="0.45" />
      <circle cx="104" cy="112" r="84" className="fill-scene-glow" />
      <mask id={id}>
        <rect x="-10" y="-10" width="240" height="240" fill="#fff" />
        <circle cx="136" cy="84" r="58" fill="#000" />
      </mask>
      <g mask={`url(#${id})`}>
        <circle cx="104" cy="112" r="66" className="fill-scene-lamp" />
        <circle cx="70" cy="128" r="7" className="fill-scene-crater" />
        <circle cx="88" cy="156" r="5" className="fill-scene-crater" />
        <circle cx="56" cy="100" r="5" className="fill-scene-crater" />
      </g>
      {/* curled up in the crescent's bowl */}
      <path
        d="M156 128C170 132 168 147 150 145C136 144 124 143 115 141"
        className="fill-none stroke-scene-face"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <g className="fill-scene-face">
        <ellipse cx="134" cy="126" rx="25" ry="14" />
        <circle cx="110" cy="127" r="11.5" />
        <path d="M101 120L101 107L109 116Z" />
        <path d="M112 116L119 107L120 120Z" />
      </g>
      <path d="M103 128q3.5 3 7 0" className="fill-none stroke-scene-lamp" strokeWidth="1.8" strokeLinecap="round" />
      <Zzz x={84} y={96} s={0.7} />
    </g>
  );
};

type Circle = readonly [cx: number, cy: number, r: number];

const CLOUD_BACK: readonly Circle[] = [
  [-20, 236, 74], [110, 222, 70], [236, 240, 64], [360, 218, 78], [500, 236, 66], [624, 214, 80],
  [770, 232, 70], [900, 220, 76], [1040, 240, 66], [1170, 218, 78], [1310, 236, 70], [1450, 224, 74],
];
const CLOUD_MID: readonly Circle[] = [
  [40, 282, 62], [170, 270, 66], [300, 288, 58], [430, 268, 70], [570, 286, 60], [700, 270, 66],
  [840, 290, 58], [980, 272, 70], [1120, 288, 60], [1250, 268, 66], [1390, 284, 62],
];
const CLOUD_FRONT: readonly Circle[] = [
  [-10, 326, 54], [110, 314, 58], [236, 330, 50], [360, 312, 60], [490, 328, 52], [620, 314, 58],
  [750, 330, 50], [880, 312, 60], [1010, 328, 52], [1140, 314, 58], [1270, 330, 50], [1400, 316, 58],
];

const CloudBank: React.FC<{ circles: readonly Circle[]; base: number; className?: string; fill?: string }> = ({
  circles,
  base,
  className,
  fill,
}) => (
  <g className={className} fill={fill}>
    {circles.map(([cx, cy, r]) => (
      <circle key={cx} cx={cx} cy={cy} r={r} />
    ))}
    <rect x="-20" y={base} width="1480" height={360 - base} />
  </g>
);

const CloudSeaScene: React.FC = () => (
  <Panorama>
    {(ground) => (
      <>
        <Sparkles list={[[140, 112, 5], [330, 150, 4], [600, 104, 4.5], [780, 142, 3.5], [1250, 104, 5], [1380, 162, 4]]} />
        <MoonCat x={1010} y={140} s={0.85} />
        <CloudBank circles={CLOUD_BACK} base={236} className="fill-scene-far" />
        {/* a pillow drifting on the clouds */}
        <g className="motion-safe:animate-float" style={fillBox}>
          <g transform="translate(430 198) rotate(-6)">
            <path d="M-46 -14C-20 -24 20 -24 46 -14C52 -2 52 8 46 18C20 28 -20 28 -46 18C-52 8 -52 -2 -46 -14Z" className="fill-scene-soft" />
            <path d="M-30 6C-10 10 10 10 30 6" className="fill-none stroke-scene-soft-2" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>
        <CloudBank circles={CLOUD_MID} base={282} className="fill-scene-mid" />
        <CloudBank circles={CLOUD_FRONT} base={326} fill={ground} />
      </>
    )}
  </Panorama>
);

/* ------------------------------------------------------------------ */
/* Portal: a heartbeat running over calm hills, a cloud keeping data safe */
/* ------------------------------------------------------------------ */

const ECG = (() => {
  let d = 'M0 232';
  for (const b of [150, 510, 870, 1230]) d += `H${b}l10-6l8 6l8 0l8-44l10 72l8-40l8 12l12 0l10-10l10 10`;
  return `${d}H1440`;
})();

const CloudShield: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x - 120 * s} ${y - 100 * s}) scale(${s})`}>
    <g className="motion-safe:animate-orbit" style={fillBox}>
      <circle cx="120" cy="100" r="78" className="fill-none stroke-scene-doodle" strokeWidth="2" strokeDasharray="3 9" />
      <circle cx="198" cy="100" r="6" className="fill-scene-teal" />
      <circle cx="42" cy="100" r="5" className="fill-scene-lamp" />
    </g>
    <CloudShape x={120} y={112} s={0.95} />
    <path d="M120 54l40 15v30c0 27-17 46-40 56-23-10-40-29-40-56V69z" className="fill-scene-accent" />
    <path d="M120 66l30 11v23c0 20-12 34-30 42-18-8-30-22-30-42V77z" className="fill-scene-soft" />
    <path d="M104 104l11 11 22-24" className="fill-none stroke-scene-teal" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const Balloon: React.FC<{ kind: 'heart' | 'cross' | 'pill'; x: number; y: number; d?: number }> = ({ kind, x, y, d = 0 }) => (
  <g className="motion-safe:animate-float" style={wait(d)}>
    <g transform={`translate(${x} ${y})`}>
      {kind === 'heart' && (
        <path d="M0 10C-14 1-18-6-18-12a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 6-4 13-18 22z" className="fill-scene-accent" />
      )}
      {kind === 'cross' && <path d="M-6-18h12v12h12v12H6v12H-6V6h-12V-6h12z" className="fill-scene-tree" />}
      {kind === 'pill' && (
        <g transform="rotate(-35)">
          <rect x="-20" y="-8" width="40" height="16" rx="8" className="fill-scene-soft" />
          <path d="M0-8h-12a8 8 0 0 0 0 16H0z" className="fill-scene-accent" />
        </g>
      )}
    </g>
  </g>
);

const HealthScene: React.FC = () => (
  <Panorama>
    {(ground) => (
      <>
        <Sparkles list={[[160, 104, 4.5], [520, 140, 4], [1300, 104, 5], [1410, 172, 3.5]]} />
        <CloudShield x={1010} y={150} s={0.8} />
        <Balloon kind="heart" x={390} y={156} />
        <Balloon kind="cross" x={610} y={124} d={-2} />
        <Balloon kind="pill" x={1262} y={180} d={-4} />
        <path
          className="fill-scene-far"
          d="M0 214C120 194 240 194 360 208S600 226 720 208 960 190 1080 204 1320 224 1440 206V360H0Z"
        />
        <path
          className="fill-scene-mid"
          d="M0 270C140 250 280 254 420 268S700 288 840 268 1120 246 1260 260 1400 278 1440 272V360H0Z"
        />
        <Tree x={250} y={272} s={0.8} />
        <Tree x={1160} y={262} s={0.9} />
        <path d={ECG} className="fill-none stroke-scene-ink" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path
          d={ECG}
          pathLength={1000}
          className="fill-none stroke-scene-teal motion-safe:animate-trace motion-reduce:hidden"
          strokeWidth="4"
          strokeDasharray="70 930"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path fill={ground} d="M0 312C160 296 320 302 480 312S800 326 960 310 1280 296 1440 306V360H0Z" />
      </>
    )}
  </Panorama>
);

/* ------------------------------------------------------------------ */
/* Sky layer: stars, clouds and doodles in the margins                  */
/* ------------------------------------------------------------------ */

/* Line doodles in a 48 × 48 box (stroke = scene-doodle; teal marks where noted). */
const DOODLES = {
  zzz: <path d="M9 30h10L9 41h10M24 15h8l-8 9h8M35 4h6l-6 7h6" />,
  pill: (
    <g transform="rotate(-38 24 24)">
      <path d="M24 16h-9a8 8 0 0 0 0 16h9z" className="fill-scene-tree" stroke="none" />
      <rect x="7" y="16" width="34" height="16" rx="8" />
      <path d="M24 16v16" />
    </g>
  ),
  cross: <path d="M19 7h10v12h12v10H29v12H19V29H7V19h12z" />,
  heart: (
    <>
      <path d="M24 41C11 32 6 24 6 17a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 7-5 15-18 24z" />
      <path d="M12 24h7l3-5 4 9 3-4h7" className="stroke-scene-tree-2" />
    </>
  ),
  clock: (
    <>
      <circle cx="24" cy="27" r="14" />
      <path d="M24 20v7l5 4M9 13l6-6M39 13l-6-6M15 40l-3 4M33 40l3 4" />
    </>
  ),
  star: <path d="M24 7l4.8 11.5 12.3.9-9.4 8.1 2.9 12.1L24 33.1l-10.6 6.5 2.9-12.1-9.4-8.1 12.3-.9z" />,
  moon: <path d="M26.8 8a16 16 0 1 0 11.2 27.5 12.5 12.5 0 1 1-11.2-27.5z" />,
  cup: (
    <>
      <path d="M9 22h24v7a10 10 0 0 1-10 10h-4A10 10 0 0 1 9 29z" />
      <path d="M33 24h3a5 5 0 0 1 0 10h-3M17 8c-2 3 2 6 0 9M25 8c-2 3 2 6 0 9" />
    </>
  ),
  book: <path d="M24 13v28M24 13c-4-3-10-4-17-3v28c7-1 13 0 17 3 4-3 10-4 17-3V10c-7-1-13 0-17 3z" />,
  pillow: (
    <>
      <path d="M9 14c9-4 21-4 30 0 4 7 4 13 0 20-9 4-21 4-30 0-4-7-4-13 0-20z" />
      <path d="M17 24h14" />
    </>
  ),
  stetho: (
    <>
      <path d="M13 7v9a9 9 0 0 0 18 0V7" />
      <path d="M22 25v5a8 8 0 0 0 16 0v-3" />
      <circle cx="38" cy="23" r="4" />
    </>
  ),
  shield: (
    <>
      <path d="M24 5l15 6v11c0 10-6 17-15 21-9-4-15-11-15-21V11z" />
      <path d="M17 24l5 5 9-10" className="stroke-scene-tree-2" />
    </>
  ),
  lock: (
    <>
      <rect x="11" y="21" width="26" height="20" rx="5" />
      <path d="M17 21v-5a7 7 0 0 1 14 0v5M24 29v4" />
    </>
  ),
  bars: <path d="M7 41h34M13 35v-8M21 35V17M29 35V24M37 35V10" />,
  calendar: (
    <>
      <rect x="7" y="10" width="34" height="31" rx="5" />
      <path d="M7 19h34M16 6v8M32 6v8" />
      <path d="M16 29l5 5 10-10" className="stroke-scene-tree-2" />
    </>
  ),
  bed: <path d="M6 37V13M6 29h36v8M42 37v-8M6 23h11a4 4 0 0 1 4 4v2M21 29v-4h17a4 4 0 0 1 4 4" />,
} satisfies Record<string, React.ReactNode>;

type DoodleKind = keyof typeof DOODLES;
/** [doodle, margin side, top in %, tilt in degrees] */
type Float = readonly [kind: DoodleKind, side: 'l' | 'r', top: number, tilt: number];

const MarginDoodles: React.FC<{ items: readonly Float[] }> = ({ items }) => (
  <>
    {items.map(([kind, side, top, tilt], i) => (
      <svg
        key={`${kind}-${side}-${top}`}
        viewBox="0 0 48 48"
        className="absolute hidden lg:block w-9 motion-safe:animate-float"
        style={{ top: `${top}%`, [side === 'l' ? 'left' : 'right']: 6, rotate: `${tilt}deg`, animationDelay: `${-i * 1.4}s` }}
        aria-hidden="true"
        focusable="false"
      >
        <g className="fill-none stroke-scene-doodle" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          {DOODLES[kind]}
        </g>
      </svg>
    ))}
  </>
);

const CONSTELLATION: readonly Spot[] = [
  [18, 16, 6],
  [8, 74, 4.5],
  [27, 130, 5.5],
  [11, 196, 4],
  [28, 258, 6],
  [10, 322, 4.5],
  [21, 394, 5],
];

/** Dotted constellation down the left margin (history). */
const Constellation: React.FC = () => (
  <svg viewBox="0 0 36 410" className="absolute hidden lg:block left-1.5 top-[12%] w-9" aria-hidden="true" focusable="false">
    <polyline
      points={CONSTELLATION.map(([x, y]) => `${x},${y}`).join(' ')}
      className="fill-none stroke-scene-doodle"
      strokeWidth="1.5"
      strokeDasharray="3 6"
      strokeLinecap="round"
    />
    {CONSTELLATION.map(([x, y, s], i) => (
      <Sparkle key={y} x={x} y={y} s={s} d={i * 0.6} />
    ))}
  </svg>
);

/** A star hanging on a thread from the top of the margin (profile). */
const HangingStar: React.FC<{ len: number; style: React.CSSProperties }> = ({ len, style }) => (
  <svg
    viewBox={`0 0 28 ${len + 28}`}
    className="absolute top-0 hidden lg:block w-7 origin-top motion-safe:animate-swing"
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d={`M14 0V${len}`} className="stroke-scene-doodle" strokeWidth="1.5" strokeLinecap="round" />
    <path d={star5(14, len + 13, 12)} className="fill-scene-lamp stroke-scene-crater" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

type Sky = { doodles: readonly Float[]; extra?: React.ReactNode };

const SKIES: Record<ActiveTab, Sky> = {
  dashboard: {
    doodles: [
      ['zzz', 'l', 18, -8],
      ['heart', 'l', 44, 6],
      ['pill', 'l', 70, 0],
      ['star', 'r', 24, 10],
      ['cross', 'r', 50, -6],
      ['clock', 'r', 76, 8],
    ],
  },
  'jurnal-harian': {
    doodles: [
      ['book', 'l', 18, -6],
      ['cup', 'l', 44, 4],
      ['zzz', 'l', 70, -8],
      ['pillow', 'r', 26, 6],
      ['clock', 'r', 52, -8],
      ['star', 'r', 76, 10],
    ],
  },
  'kalkulator-siklus': {
    doodles: [
      ['clock', 'l', 18, -8],
      ['zzz', 'l', 44, 6],
      ['moon', 'l', 70, -10],
      ['star', 'r', 24, 8],
      ['pill', 'r', 50, 0],
      ['bed', 'r', 76, -4],
    ],
  },
  histori: {
    doodles: [
      ['bars', 'r', 22, 0],
      ['calendar', 'r', 48, -6],
      ['star', 'r', 74, 8],
    ],
    extra: <Constellation />,
  },
  profil: {
    doodles: [
      ['heart', 'l', 54, -6],
      ['pillow', 'l', 78, 6],
      ['zzz', 'r', 56, 8],
      ['star', 'r', 80, -8],
    ],
    extra: (
      <>
        <HangingStar len={92} style={{ left: 10 }} />
        <HangingStar len={150} style={{ right: 10, animationDelay: '-2.6s' }} />
      </>
    ),
  },
  portal: {
    doodles: [
      ['shield', 'l', 18, -6],
      ['stetho', 'l', 44, 6],
      ['pill', 'l', 70, 0],
      ['lock', 'r', 24, 8],
      ['heart', 'r', 50, -6],
      ['cross', 'r', 76, 6],
    ],
  },
};

/** Stars of the sky layer, kept out of the page title's corner (top left). */
const SKY_STARS: readonly Spot[] = [
  [1010, 70, 5], [1190, 150, 4], [1370, 96, 6], [1290, 320, 4], [930, 250, 3.5], [70, 430, 5], [190, 590, 4],
  [44, 780, 4.5], [1404, 540, 5], [1330, 720, 4], [560, 520, 3.5], [820, 660, 4], [690, 400, 3], [330, 860, 3.5],
];

/** Fixed layer behind the page: stars, drifting clouds and the page's margin doodles. */
export const BackdropSky: React.FC<{ tab: ActiveTab }> = ({ tab }) => {
  const sky = SKIES[tab];
  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-x-0 top-16 sm:top-20 bottom-0 xl:left-72 -z-10 overflow-hidden"
    >
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true" focusable="false">
        <Sparkles list={SKY_STARS} />
      </svg>
      <CloudArt className="absolute top-[12%] right-[24%] w-[clamp(110px,12vw,190px)] motion-safe:animate-drift" />
      <CloudArt
        className="absolute top-[50%] -left-10 w-[clamp(120px,14vw,220px)] motion-safe:animate-drift"
        style={{ animationDelay: '-6s' }}
      />
      <CloudArt
        className="absolute top-[30%] -right-14 w-[clamp(110px,12vw,200px)] motion-safe:animate-drift"
        style={{ animationDelay: '-11s' }}
      />
      <div key={tab} className="motion-safe:animate-fade">
        <MarginDoodles items={sky.doodles} />
        {sky.extra}
      </div>
    </div>
  );
};

const PANORAMAS: Record<ActiveTab, React.FC> = {
  dashboard: TownScene,
  'jurnal-harian': BedroomScene,
  'kalkulator-siklus': MeadowScene,
  histori: MountainScene,
  profil: CloudSeaScene,
  portal: HealthScene,
};

/**
 * The page's panorama, placed last in <main>: a spacer opens room for it above the footer,
 * and a zero-height sticky box keeps it on the bottom edge of the screen while scrolling.
 */
export const BackdropScene: React.FC<{ tab: ActiveTab }> = ({ tab }) => {
  const Scene = PANORAMAS[tab];
  return (
    <>
      <div aria-hidden="true" className="no-print flex-1 min-h-[clamp(8rem,17vw,15rem)]"></div>
      <div
        aria-hidden="true"
        className="no-print pointer-events-none sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-0 -z-10 h-0"
      >
        <Scene />
      </div>
    </>
  );
};

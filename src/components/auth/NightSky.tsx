import React from 'react';

/*
 * One continuous night sky behind the whole sign-in page (header, window scene and form),
 * so the page reads as a single picture instead of two halves. Twinkling stars, a few
 * shooting stars on staggered loops, soft aurora glows and a hill line at the bottom.
 */

// Fixed positions keep the sky identical on every render: [left %, top %, size px, delay s].
const STARS: [number, number, number, number][] = [
  [4, 12, 2, 0], [9, 34, 1.5, 1.2], [14, 8, 1, 2.1], [19, 58, 1.5, 0.4], [23, 22, 2, 1.8], [28, 70, 1, 2.6],
  [33, 14, 1.5, 0.9], [37, 44, 1, 1.5], [42, 6, 2, 2.3], [46, 30, 1, 0.2], [51, 62, 1.5, 1.1], [55, 18, 1, 2.8],
  [59, 48, 2, 0.6], [63, 9, 1.5, 1.9], [67, 36, 1, 2.4], [71, 66, 1.5, 0.3], [75, 20, 2, 1.4], [79, 52, 1, 2.2],
  [83, 11, 1.5, 0.7], [87, 40, 1, 1.6], [91, 26, 2, 2.9], [95, 60, 1.5, 0.5], [97, 8, 1, 1.3], [2, 78, 1, 2],
  [48, 82, 1, 1.7], [88, 80, 1, 0.8], [30, 90, 1, 2.5], [65, 86, 1, 1],
];

// [left %, top %, delay s, duration s, length px]
const METEORS: [number, number, number, number, number][] = [
  [18, 6, 0.8, 7, 150],
  [62, 4, 3.6, 9, 190],
  [86, 14, 6.2, 8, 130],
  [40, 2, 9.4, 11, 170],
];

export const NightSky: React.FC = () => (
  <div className="ns" aria-hidden="true">
    <style>{NS_CSS}</style>
    <div className="ns-glow ns-glow-a"></div>
    <div className="ns-glow ns-glow-b"></div>
    {STARS.map(([x, y, s, d], i) => (
      <i key={i} className="ns-star" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${-d}s` }} />
    ))}
    {METEORS.map(([x, y, d, dur, len], i) => (
      <span
        key={i}
        className="ns-meteor"
        style={{ left: `${x}%`, top: `${y}%`, width: len, animationDelay: `${d}s`, animationDuration: `${dur}s` }}
      />
    ))}
    <svg className="ns-hills" viewBox="0 0 1440 160" preserveAspectRatio="none">
      <path d="M0 160V96q160-52 340-18t330-8q170-40 360 4t410-14v100z" fill="#141a3f" opacity=".7" />
      <path d="M0 160v-36q200-36 420-6t420-4q220-26 600 10v36z" fill="#0d1233" />
    </svg>
  </div>
);

const NS_CSS = `
.ns{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;
  background:linear-gradient(180deg,#0a0e28 0%,#141a45 45%,#251f55 78%,#3a2a63 100%)}
.ns-glow{position:absolute;border-radius:50%;filter:blur(70px);opacity:.45}
.ns-glow-a{width:46vw;height:46vw;left:-12vw;top:-14vw;background:#3730a3}
.ns-glow-b{width:40vw;height:40vw;right:-10vw;bottom:-12vw;background:#0f766e;opacity:.3}
.ns-star{position:absolute;border-radius:50%;background:#fff;opacity:.8;animation:ns-tw 3.4s ease-in-out infinite}
@keyframes ns-tw{50%{opacity:.2;transform:scale(.7)}}
.ns-meteor{position:absolute;height:2px;border-radius:2px;opacity:0;transform-origin:left center;
  background:linear-gradient(90deg,#fff,rgba(165,180,252,.6) 30%,transparent);
  animation:ns-fall 8s ease-in infinite}
.ns-meteor::before{content:"";position:absolute;left:-2px;top:-2px;width:6px;height:6px;border-radius:50%;background:#fff;box-shadow:0 0 10px 3px rgba(255,255,255,.7)}
@keyframes ns-fall{
  0%{opacity:0;transform:rotate(-25deg) translateX(0)}
  2%{opacity:1}
  10%{opacity:0;transform:rotate(-25deg) translateX(-320px)}
  100%{opacity:0;transform:rotate(-25deg) translateX(-320px)}}
.ns-hills{position:absolute;left:0;right:0;bottom:0;width:100%;height:120px}
@media (prefers-reduced-motion:reduce){.ns-star{animation:none}.ns-meteor{display:none}}
`;

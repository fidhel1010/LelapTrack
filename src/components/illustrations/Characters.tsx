import React from 'react';
import { SkyGlyph } from './SkyBody.tsx';

/*
 * The app's people, drawn after the reference art: dr. Sari (purple hijab, tablet with a sleep
 * chart, ID card), dr. Lelap (round glasses, teal scrubs, clipboard, waving) and a child asleep
 * under a moon-and-star blanket. Each moves a little: blinking, breathing, waving, a heartbeat.
 * Every figure is an <svg> fragment placed with x/y/width/height inside a parent <svg>.
 */

const SARI_SKIN = '#e8a47c';
const HIJAB = '#7c5cd6';
const HIJAB_SHADE = '#6346c0';
const HIJAB_LIGHT = '#a996f0';
const COAT = '#f8fafc';
const COAT_LINE = '#e2e8f0';
const LELAP_SKIN = '#c68a5e';
const LELAP_SHADE = '#a86f47';
const HAIR = '#3b2416';
const INK = '#2b1d14';
const TEAL = '#14b8a6';
const STEEL = '#475569';

export const CHARACTER_CSS = `
.ch-blink{transform-box:fill-box;transform-origin:center;animation:ch-blink 4.8s infinite}
@keyframes ch-blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
.ch-breathe{animation:ch-breathe 4.2s ease-in-out infinite}
@keyframes ch-breathe{50%{transform:translateY(-1.6px)}}
.ch-wave{transform-box:view-box;transform-origin:148px 190px;animation:ch-wave 1.7s ease-in-out infinite}
@keyframes ch-wave{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(9deg)}}
.ch-bar{transform-box:fill-box;transform-origin:bottom;animation:ch-bar 2.6s ease-in-out infinite}
.ch-bar2{animation-delay:-.7s}.ch-bar3{animation-delay:-1.3s}.ch-bar4{animation-delay:-1.9s}
@keyframes ch-bar{50%{transform:scaleY(.55)}}
.ch-ecg{stroke-dasharray:46 46;animation:ch-ecg 1.8s linear infinite}
@keyframes ch-ecg{from{stroke-dashoffset:92}to{stroke-dashoffset:0}}
.ch-pulse{transform-box:fill-box;transform-origin:center;animation:ch-pulse 1s ease-in-out infinite}
@keyframes ch-pulse{50%{transform:scale(1.25)}}
.ch-breath{transform-box:fill-box;transform-origin:bottom;animation:ch-breath 3.8s ease-in-out infinite}
@keyframes ch-breath{50%{transform:scaleY(1.07)}}
.ch-z{opacity:0;animation:ch-z 3.2s ease-out infinite}
.ch-z2{animation-delay:1.05s}.ch-z3{animation-delay:2.1s}
@keyframes ch-z{0%{opacity:0;transform:translate(0,0)}25%{opacity:1}100%{opacity:0;transform:translate(12px,-28px)}}
.ch-twinkle{animation:ch-twinkle 2.6s ease-in-out infinite}
@keyframes ch-twinkle{50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){
  .ch-blink,.ch-breathe,.ch-wave,.ch-bar,.ch-ecg,.ch-pulse,.ch-breath,.ch-twinkle{animation:none!important}
  .ch-z{animation:none!important;opacity:1}
}`;

type Place = { x?: number; y?: number; width?: number; height?: number };

/** dr. Sari, waist up (viewBox 200×240). */
export const SariFigure: React.FC<Place> = ({ x = 0, y = 0, width = 200, height = 240 }) => (
  <svg x={x} y={y} width={width} height={height} viewBox="0 0 200 240" overflow="visible">
    <style>{CHARACTER_CSS}</style>
    <g className="ch-breathe">
      {/* white coat */}
      <path d="M34 242 C34 192 60 166 100 166 C140 166 166 192 166 242 Z" fill={COAT} />
      <path d="M100 200 V242" stroke={COAT_LINE} strokeWidth="2.5" />
      {/* hijab: hood behind the face, then the drape over the chest */}
      <path d="M100 34 C60 34 46 70 48 104 C50 138 64 158 80 168 L120 168 C136 158 150 138 152 104 C154 70 140 34 100 34 Z" fill={HIJAB} />
      <path d="M58 128 C62 160 80 176 100 178 C120 176 138 160 142 128 C154 152 156 182 146 206 C126 216 74 216 54 206 C44 182 46 152 58 128 Z" fill={HIJAB} />
      <path d="M70 190 C86 200 114 200 130 190" fill="none" stroke={HIJAB_SHADE} strokeWidth="3" strokeLinecap="round" />
      <path d="M60 150 C58 170 60 186 66 198" fill="none" stroke={HIJAB_SHADE} strokeWidth="2.5" strokeLinecap="round" opacity=".7" />
      {/* face, framed by the front of the hijab */}
      <ellipse cx="100" cy="102" rx="30" ry="34" fill={SARI_SKIN} />
      <path d="M66 98 C64 68 82 54 100 54 C118 54 136 68 134 98 C128 80 116 72 100 72 C84 72 72 80 66 98 Z" fill={HIJAB} />
      <path d="M70 92 C76 79 88 73 100 73 C112 73 124 79 130 92" fill="none" stroke={HIJAB_LIGHT} strokeWidth="3" strokeLinecap="round" />
      <path d="M80 91 q7 -4 13 -1 M107 90 q6 -3 13 1" fill="none" stroke="#4a2c1a" strokeWidth="2.4" strokeLinecap="round" />
      <g className="ch-blink">
        <ellipse cx="87" cy="104" rx="5.5" ry="6.5" fill="#3b2416" />
        <ellipse cx="113" cy="104" rx="5.5" ry="6.5" fill="#3b2416" />
        <circle cx="89" cy="102" r="1.8" fill="#fff" />
        <circle cx="115" cy="102" r="1.8" fill="#fff" />
        <path d="M81.5 100.5 l-3 -2 M118.5 100.5 l3 -2" stroke="#3b2416" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <path d="M100 108 q-2.5 5 1 6" fill="none" stroke="#c98660" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="79" cy="116" r="5.5" fill="#f49a9a" opacity=".55" />
      <circle cx="121" cy="116" r="5.5" fill="#f49a9a" opacity=".55" />
      <path d="M91 120 Q100 127 109 120" fill="none" stroke="#7a3b2e" strokeWidth="2.6" strokeLinecap="round" />
      {/* stethoscope around the neck */}
      <path d="M82 170 C80 188 88 200 100 204" fill="none" stroke={STEEL} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M118 170 C124 186 136 194 142 204" fill="none" stroke={STEEL} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="143" cy="209" r="6" fill="#cbd5e1" stroke={STEEL} strokeWidth="3" />
      {/* ID card */}
      <rect x="116" y="216" width="26" height="18" rx="3" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" />
      <rect x="126" y="211" width="6" height="7" rx="2" fill={TEAL} />
      <rect x="120" y="220" width="7" height="9" rx="1.5" fill="#93c5fd" />
      <path d="M130 222 h8 M130 227 h6" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" />
      {/* tablet with a sleep chart */}
      <g transform="rotate(-8 70 214)">
        <rect x="38" y="186" width="58" height="62" rx="8" fill="#1e1b4b" />
        <rect x="43" y="191" width="48" height="52" rx="4" fill="#312e81" />
        <rect className="ch-bar" x="49" y="223" width="7" height="14" rx="2" fill="#2dd4bf" />
        <rect className="ch-bar ch-bar2" x="59" y="217" width="7" height="20" rx="2" fill="#5eead4" />
        <rect className="ch-bar ch-bar3" x="69" y="226" width="7" height="11" rx="2" fill="#a5b4fc" />
        <rect className="ch-bar ch-bar4" x="79" y="213" width="7" height="24" rx="2" fill="#818cf8" />
        <path d="M82 197 a5 5 0 1 0 5 7 a4 4 0 1 1 -5 -7 z" fill="#fde68a" />
      </g>
      <ellipse cx="95" cy="224" rx="8.5" ry="10" fill={SARI_SKIN} />
    </g>
  </svg>
);

/** dr. Lelap, waist up (viewBox 200×240): glasses, teal scrubs, clipboard, waving. */
export const LelapFigure: React.FC<Place> = ({ x = 0, y = 0, width = 200, height = 240 }) => (
  <svg x={x} y={y} width={width} height={height} viewBox="0 0 200 240" overflow="visible">
    <style>{CHARACTER_CSS}</style>
    {/* waving arm behind the body */}
    <g className="ch-wave">
      <path d="M142 194 L166 134" stroke={COAT} strokeWidth="23" strokeLinecap="round" />
      <path d="M162 144 L166 134" stroke={COAT_LINE} strokeWidth="23" />
      <g fill={LELAP_SKIN}>
        <ellipse cx="170" cy="120" rx="12" ry="13" />
        <rect x="159" y="98" width="6" height="18" rx="3" transform="rotate(-14 162 107)" />
        <rect x="165.5" y="94" width="6" height="20" rx="3" transform="rotate(-4 168 104)" />
        <rect x="172" y="95" width="6" height="19" rx="3" transform="rotate(6 175 104)" />
        <rect x="178" y="100" width="5.5" height="16" rx="2.8" transform="rotate(16 181 108)" />
        <rect x="153" y="116" width="14" height="6" rx="3" transform="rotate(-30 160 119)" />
      </g>
    </g>
    <g className="ch-breathe">
      {/* coat over teal scrubs */}
      <path d="M30 242 C30 188 58 150 100 150 C142 150 170 188 170 242 Z" fill={COAT} />
      <path d="M80 152 L100 200 L120 152 Z" fill={TEAL} />
      <path d="M88 152 L100 176 L112 152 Z" fill={LELAP_SHADE} />
      <path d="M80 152 L92 216 M120 152 L108 216" stroke={COAT_LINE} strokeWidth="4" strokeLinecap="round" />
      <rect x="89" y="128" width="22" height="26" rx="8" fill={LELAP_SHADE} />
      {/* head */}
      <circle cx="63" cy="104" r="8" fill={LELAP_SHADE} />
      <circle cx="137" cy="104" r="8" fill={LELAP_SHADE} />
      <ellipse cx="100" cy="100" rx="36" ry="38" fill={LELAP_SKIN} />
      <path d="M62 96 C58 62 80 46 104 48 C128 50 142 66 138 96 C134 82 126 74 116 72 C106 80 90 82 74 78 C68 82 64 88 62 96 Z" fill={HAIR} />
      <path d="M84 54 C94 40 118 41 128 54 C116 49 100 51 90 60 Z" fill={HAIR} />
      <path d="M80 87 q8 -4 15 -1 M105 86 q7 -3 15 1" fill="none" stroke={HAIR} strokeWidth="3" strokeLinecap="round" />
      <g className="ch-blink">
        <circle cx="87" cy="103" r="3.3" fill="#1f2937" />
        <circle cx="113" cy="103" r="3.3" fill="#1f2937" />
      </g>
      {/* round glasses */}
      <g fill="rgba(255,255,255,.12)" stroke="#1f2937" strokeWidth="3">
        <circle cx="87" cy="102" r="11.5" />
        <circle cx="113" cy="102" r="11.5" />
      </g>
      <path d="M98.5 100 q1.5 -2 3 0 M75.5 99 L64 96 M124.5 99 L136 96" fill="none" stroke="#1f2937" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M100 107 q-3 6 1 7" fill="none" stroke={LELAP_SHADE} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="75" cy="116" r="5" fill="#f19c8b" opacity=".45" />
      <circle cx="125" cy="116" r="5" fill="#f19c8b" opacity=".45" />
      <path d="M89 121 Q100 130 111 121" fill="none" stroke="#5b2b1c" strokeWidth="2.8" strokeLinecap="round" />
      {/* stethoscope and pocket badge */}
      <path d="M84 156 C80 184 86 202 98 208" fill="none" stroke={STEEL} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M116 156 C122 180 128 194 132 204" fill="none" stroke={STEEL} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="133" cy="209" r="6" fill="#cbd5e1" stroke={STEEL} strokeWidth="3" />
      <rect x="120" y="214" width="26" height="19" rx="3" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" />
      <path d="M133 217 v13 M126.5 223.5 h13" stroke={TEAL} strokeWidth="3.4" strokeLinecap="round" />
      {/* clipboard with a heartbeat line */}
      <rect x="42" y="186" width="54" height="66" rx="6" fill="#64748b" />
      <rect x="47" y="194" width="44" height="54" rx="2" fill="#fff" />
      <rect x="59" y="181" width="20" height="9" rx="3" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1.2" />
      <path d="M53 203 h30 M53 209 h22" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
      <path className="ch-ecg" d="M51 228 h9 l3 -9 l4 16 l3 -11 l2 4 h17" fill="none" stroke={TEAL} strokeWidth="2.2" strokeLinejoin="round" />
      <ellipse cx="47" cy="226" rx="8" ry="9.5" fill={LELAP_SKIN} />
    </g>
  </svg>
);

/** A child asleep under a moon-and-star blanket that rises with each breath (clinic-scene units). */
const ChildInBed: React.FC = () => (
  <>
    {/* bed */}
    <rect x="128" y="146" width="16" height="92" rx="8" fill="#8b93d8" />
    <rect x="366" y="170" width="14" height="68" rx="7" fill="#8b93d8" />
    <rect x="138" y="196" width="234" height="20" rx="6" fill="#e8ecf7" />
    <rect x="138" y="214" width="234" height="10" rx="4" fill="#a5b4fc" />
    {/* child asleep on the pillow */}
    <ellipse cx="180" cy="188" rx="32" ry="12" fill="#fff" />
    <circle cx="190" cy="172" r="18" fill="#f2c4a0" />
    <path d="M172 170 C170 152 188 146 202 152 C210 156 210 164 206 166 C198 160 186 160 178 170 Z" fill="#8b5a3c" />
    <path d="M182 175 q4 3 8 0 M195 174 q4 3 8 0" fill="none" stroke="#5b3a29" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M188 182 q4 3 8 0" fill="none" stroke="#a0522d" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="181" cy="180" r="3.5" fill="#f49a9a" opacity=".6" />
    {/* blanket with moons and stars: rises and falls with each breath */}
    <g className="ch-breath">
      <path d="M200 180 C236 170 330 168 366 182 L366 206 L200 206 Z" fill="#7c83db" />
      <path d="M200 180 C206 178 214 177 222 176 C226 186 226 196 222 206 L200 206 Z" fill="#eef2ff" />
      <g fill="#fde68a">
        <path d="M250 186 a5 5 0 1 0 5 7 a4 4 0 1 1 -5 -7 z" />
        <path d="M300 182 a5 5 0 1 0 5 7 a4 4 0 1 1 -5 -7 z" />
        <path d="M336 192 a4.5 4.5 0 1 0 4.5 6 a3.5 3.5 0 1 1 -4.5 -6 z" />
        <circle cx="276" cy="194" r="1.8" />
        <circle cx="322" cy="198" r="1.6" />
        <circle cx="236" cy="198" r="1.6" />
      </g>
    </g>
    <g fill="#c7d2fe" fontFamily="Montserrat,Inter,sans-serif" fontWeight="800">
      <text className="ch-z" x="212" y="150" fontSize="13">z</text>
      <text className="ch-z ch-z2" x="222" y="138" fontSize="17">z</text>
      <text className="ch-z ch-z3" x="234" y="124" fontSize="22">Z</text>
    </g>
  </>
);

/** Header art for the Cycle Calculator: the child asleep, the sleepy moon keeping watch. */
export const SleepingChildScene: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="112 52 286 196" className={className} aria-hidden="true" focusable="false">
    <style>{CHARACTER_CSS}</style>
    <ellipse cx="258" cy="200" rx="150" ry="56" fill="#6366f1" opacity=".12" />
    <g fill="#fde68a">
      <path className="ch-twinkle" d="M150 92 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" />
      <path className="ch-twinkle" style={{ animationDelay: '-1.4s' }} d="M290 78 l1.6 4 l4 1.6 l-4 1.6 l-1.6 4 l-1.6 -4 l-4 -1.6 l4 -1.6 z" />
      <path className="ch-twinkle" style={{ animationDelay: '-.6s' }} d="M392 150 l1.4 3.5 l3.5 1.4 l-3.5 1.4 l-1.4 3.5 l-1.4 -3.5 l-3.5 -1.4 l3.5 -1.4 z" />
    </g>
    <SkyGlyph cx={350} cy={96} r={30} />
    <ChildInBed />
  </svg>
);

/** Clinic room at night (viewBox 440×260): window and moon, heart monitor, a child asleep, dr. Lelap waving. */
export const ClinicNightScene: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 440 260" className={className} aria-hidden="true" focusable="false">
    <style>{CHARACTER_CSS}</style>
    <ellipse cx="240" cy="160" rx="210" ry="96" fill="#6366f1" opacity=".1" />
    {/* window with moon, stars and clouds; its light falls on the bed */}
    <path d="M190 40 L330 150 L250 190 L176 110 Z" fill="#c7d2fe" opacity=".06" />
    <rect x="80" y="18" width="118" height="96" rx="14" fill="#1e2a5a" stroke="#a5b4fc" strokeWidth="5" />
    <path d="M139 18 V114 M80 66 H198" stroke="#a5b4fc" strokeWidth="4" />
    <SkyGlyph cx={170} cy={42} r={13} themed={false} />
    <g fill="#fde68a">
      <path className="ch-twinkle" d="M100 34 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" />
      <path className="ch-twinkle" style={{ animationDelay: '-1.2s' }} d="M112 88 l1.6 4 l4 1.6 l-4 1.6 l-1.6 4 l-1.6 -4 l-4 -1.6 l4 -1.6 z" />
    </g>
    <path d="M150 104 q4 -9 13 -7 q4 -7 12 -3 q8 0 8 8 h-33 z" fill="#3b4a86" opacity=".8" />
    {/* heart monitor on a stand */}
    <path d="M58 146 V232" stroke="#94a3b8" strokeWidth="4" />
    <ellipse cx="58" cy="234" rx="22" ry="5" fill="#64748b" />
    <rect x="16" y="92" width="84" height="56" rx="9" fill="#0f172a" stroke="#94a3b8" strokeWidth="3.5" />
    <text x="25" y="113" fill="#fff" fontFamily="Inter,sans-serif" fontWeight="700" fontSize="13">58 bpm</text>
    <path className="ch-pulse" d="M88 104 c-2 -3 -7 -2 -7 2 c0 3 4 5 7 8 c3 -3 7 -5 7 -8 c0 -4 -5 -5 -7 -2 z" fill="#5eead4" />
    <path className="ch-ecg" d="M22 132 h14 l4 -9 l5 16 l4 -12 l3 5 h12 l3 -6 l3 6 h18" fill="none" stroke="#5eead4" strokeWidth="2" strokeLinejoin="round" />
    <ChildInBed />
    {/* dr. Lelap in front, waving */}
    <LelapFigure x={300} y={84} width={150} height={180} />
  </svg>
);

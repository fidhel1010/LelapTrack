import React from 'react';

/*
 * Hand-drawn pencil notes for the front page: wobbly arrows, circles and handwritten labels
 * that draw themselves when their part of the night comes into view.
 */

export type SketchLabel = { x: number; y: number; text: string; rotate?: number; size?: number; anchor?: 'start' | 'middle' | 'end' };

export const Sketch: React.FC<{
  show: boolean;
  /** viewBox width and height */
  w: number;
  h: number;
  paths: string[];
  labels?: SketchLabel[];
  className?: string;
  style?: React.CSSProperties;
  /** Stretch the drawing to the box (for circles around things of any size). */
  stretch?: boolean;
  /** Seconds to wait before drawing, to stagger several notes. */
  delay?: number;
}> = ({ show, w, h, paths, labels = [], className = '', style, stretch, delay = 0 }) => (
  <svg
    className={`ln-sk${show ? ' on' : ''} ${className}`}
    style={style}
    viewBox={`0 0 ${w} ${h}`}
    preserveAspectRatio={stretch ? 'none' : 'xMidYMid meet'}
    aria-hidden="true"
    focusable="false"
  >
    {paths.map((d, i) => (
      <path key={i} d={d} pathLength={1} vectorEffect={stretch ? 'non-scaling-stroke' : undefined} style={{ transitionDelay: `${delay + 0.15 + i * 0.35}s` }} />
    ))}
    {labels.map((l, i) => (
      <text
        key={i}
        x={l.x}
        y={l.y}
        textAnchor={l.anchor ?? 'start'}
        fontSize={l.size ?? 24}
        transform={l.rotate ? `rotate(${l.rotate} ${l.x} ${l.y})` : undefined}
        style={{ transitionDelay: `${delay + 0.35 + i * 0.3}s` }}
      >
        {l.text}
      </text>
    ))}
  </svg>
);

/** The roughening filter that makes strokes look like graphite. Render once per page. */
export const PencilFilter: React.FC = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
    <filter id="ln-pencil" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </svg>
);

export const SKETCH_CSS = `
.ln-sk{position:absolute;overflow:visible;pointer-events:none;filter:url(#ln-pencil);--ink:rgba(255,248,230,.92)}
.ln-sk path{fill:none;stroke:var(--ink);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .8s cubic-bezier(.6,.1,.3,1)}
.ln-sk text{font-family:Caveat,'Comic Sans MS',cursive;font-weight:700;fill:var(--ink);opacity:0;transition:opacity .5s}
.ln-sk.on path{stroke-dashoffset:0}
.ln-sk.on text{opacity:1}
.ln-sk.dark{--ink:#2E2A5C}
@media (prefers-reduced-motion:reduce){.ln-sk path,.ln-sk text{transition:none!important}}
`;

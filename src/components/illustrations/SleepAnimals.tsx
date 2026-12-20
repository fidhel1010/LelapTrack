import React from 'react';
import type { SleepAnimal } from '../../lib/sleepRecap.ts';

/** Sleeping animal faces for the sleep recap, in the app's soft cartoon style. */

const Zzz: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g fill="#c4b5fd" fontFamily="Montserrat, Inter, sans-serif" fontWeight={800} className="motion-safe:animate-float">
    <text x={x} y={y} fontSize="13">z</text>
    <text x={x + 9} y={y - 10} fontSize="10">z</text>
  </g>
);

/** Closed, smiling eyes. */
const SleepyEyes: React.FC<{ cx: number; cy: number; gap: number; color?: string }> = ({ cx, cy, gap, color = '#3b2a1a' }) => (
  <g fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round">
    <path d={`M${cx - gap - 6} ${cy} q6 5 12 0`} />
    <path d={`M${cx + gap - 6} ${cy} q6 5 12 0`} />
  </g>
);

const Lion = () => (
  <>
    {Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return <circle key={i} cx={60 + Math.cos(a) * 34} cy={64 + Math.sin(a) * 34} r="14" fill={i % 2 ? '#d97706' : '#f59e0b'} />;
    })}
    <circle cx="60" cy="64" r="34" fill="#f59e0b" />
    <circle cx="40" cy="40" r="8" fill="#fbbf24" />
    <circle cx="80" cy="40" r="8" fill="#fbbf24" />
    <circle cx="60" cy="66" r="27" fill="#fcd34d" />
    <SleepyEyes cx={60} cy={62} gap={10} />
    <ellipse cx="60" cy="76" rx="9" ry="6.5" fill="#fef3c7" />
    <path d="M56 73 h8 l-4 4 z" fill="#7c2d12" />
    <circle cx="44" cy="72" r="3.5" fill="#fb7185" opacity=".45" />
    <circle cx="76" cy="72" r="3.5" fill="#fb7185" opacity=".45" />
  </>
);

const Bear = () => (
  <>
    <circle cx="34" cy="38" r="13" fill="#92400e" />
    <circle cx="86" cy="38" r="13" fill="#92400e" />
    <circle cx="34" cy="38" r="6.5" fill="#fcd9b6" />
    <circle cx="86" cy="38" r="6.5" fill="#fcd9b6" />
    <circle cx="60" cy="66" r="34" fill="#b45309" />
    <SleepyEyes cx={60} cy={60} gap={12} color="#2b1708" />
    <ellipse cx="60" cy="78" rx="15" ry="11" fill="#fcd9b6" />
    <ellipse cx="60" cy="73" rx="5.5" ry="4" fill="#2b1708" />
    <path d="M60 77 v4 M55 82 q5 3 10 0" stroke="#2b1708" strokeWidth="2" fill="none" strokeLinecap="round" />
    <circle cx="40" cy="72" r="4" fill="#fb7185" opacity=".35" />
    <circle cx="80" cy="72" r="4" fill="#fb7185" opacity=".35" />
  </>
);

const Wolf = () => (
  <>
    <path d="M30 52 L34 16 L56 40 Z" fill="#64748b" />
    <path d="M90 52 L86 16 L64 40 Z" fill="#64748b" />
    <path d="M35 44 L37 26 L49 39 Z" fill="#cbd5e1" />
    <path d="M85 44 L83 26 L71 39 Z" fill="#cbd5e1" />
    <path d="M60 30 C84 30 96 50 94 70 C92 90 76 100 60 100 C44 100 28 90 26 70 C24 50 36 30 60 30 Z" fill="#94a3b8" />
    <path d="M60 58 C72 58 80 72 78 84 C76 94 68 98 60 98 C52 98 44 94 42 84 C40 72 48 58 60 58 Z" fill="#f1f5f9" />
    <SleepyEyes cx={60} cy={60} gap={13} color="#1e293b" />
    <ellipse cx="60" cy="76" rx="6" ry="4.5" fill="#1e293b" />
    <path d="M60 80 v4 M55 86 q5 3 10 0" stroke="#1e293b" strokeWidth="2" fill="none" strokeLinecap="round" />
    {/* nightcap */}
    <path d="M44 34 C50 18 76 14 86 26 L98 20 C94 30 90 34 80 36 Z" fill="#7c3aed" />
    <circle cx="99" cy="19" r="5" fill="#f5f3ff" />
  </>
);

const Dolphin = () => (
  <>
    <path d="M18 78 C24 50 50 36 78 40 C94 42 104 52 106 62 C96 58 90 60 86 64 C80 72 66 80 48 82 C36 84 26 84 18 78 Z" fill="#38bdf8" />
    <path d="M58 40 C60 28 68 22 76 22 C70 30 70 36 72 41 Z" fill="#0ea5e9" />
    <path d="M24 80 C30 74 42 72 54 76 C44 82 32 84 24 80 Z" fill="#e0f2fe" />
    <path d="M18 78 C10 74 6 66 8 60 C14 66 18 70 24 72 Z" fill="#0ea5e9" />
    <path d="M86 52 q5 4 10 0" fill="none" stroke="#0c4a6e" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="80" cy="60" r="3" fill="#fb7185" opacity=".45" />
    <circle cx="44" cy="100" r="4" fill="none" stroke="#7dd3fc" strokeWidth="2" />
    <circle cx="56" cy="106" r="2.5" fill="none" stroke="#7dd3fc" strokeWidth="2" />
    <path d="M10 98 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" opacity=".7" />
  </>
);

const ZZZ_AT: Record<SleepAnimal, { x: number; y: number }> = { lion: { x: 96, y: 22 }, bear: { x: 96, y: 22 }, wolf: { x: 8, y: 34 }, dolphin: { x: 100, y: 36 } };
const ART: Record<SleepAnimal, React.FC> = { lion: Lion, bear: Bear, wolf: Wolf, dolphin: Dolphin };

export const SleepAnimalArt: React.FC<{ animal: SleepAnimal; className?: string; dim?: boolean }> = ({ animal, className = '', dim = false }) => {
  const Art = ART[animal];
  return (
    <svg viewBox="0 0 120 120" className={`${className} ${dim ? 'opacity-40 grayscale' : ''}`} aria-hidden="true">
      <Art />
      {!dim && <Zzz {...ZZZ_AT[animal]} />}
    </svg>
  );
};

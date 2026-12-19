import React, { useId } from 'react';

type RingTone = 'bio' | 'streak';

const STOPS: Record<RingTone, [string, string]> = {
  bio: ['var(--lt-bio-2)', 'var(--lt-circadian)'],
  streak: ['var(--lt-streak-2)', 'var(--lt-bio-2)'],
};

/**
 * Progress ring with a gradient stroke that draws itself in on mount (skipped under
 * prefers-reduced-motion) and a faint tick bezel. `value` is a 0-1 fraction; values
 * above 1 show a full ring. Screen readers get `label` only.
 */
export const BiometricRing: React.FC<{
  value: number;
  label: string;
  size?: number;
  stroke?: number;
  tone?: RingTone;
  children?: React.ReactNode;
}> = ({ value, label, size = 168, stroke = 12, tone = 'bio', children }) => {
  const gradientId = useId();
  const r = (size - stroke) / 2 - 6;
  const length = 2 * Math.PI * r;
  const fraction = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const offset = length * (1 - fraction);
  const c = size / 2;
  const [from, to] = STOPS[tone];

  return (
    <div role="img" aria-label={label} className="relative shrink-0" style={{ width: size, height: size }}>
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-full blur-2xl opacity-60"
        style={{ background: `radial-gradient(circle, ${from} 0%, transparent 70%)` }}
      ></div>
      <svg aria-hidden="true" viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="relative -rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: from }} />
            <stop offset="100%" style={{ stopColor: to }} />
          </linearGradient>
        </defs>
        <circle
          cx={c}
          cy={c}
          r={r + stroke / 2 + 4}
          fill="none"
          strokeWidth={1.5}
          strokeDasharray="1.5 6"
          style={{ stroke: 'var(--lt-line-strong)' }}
        />
        <circle cx={c} cy={c} r={r} fill="none" strokeWidth={stroke} style={{ stroke: 'var(--lt-soft-2)' }} />
        {fraction > 0 && (
          <circle
            cx={c}
            cy={c}
            r={r}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={length}
            className="motion-safe:animate-ring-draw transition-[stroke-dashoffset] duration-700 ease-out"
            style={
              {
                strokeDashoffset: `${offset}px`,
                '--ring-length': `${length}px`,
                filter: `drop-shadow(0 0 6px color-mix(in oklab, ${from} 55%, transparent))`,
              } as React.CSSProperties
            }
          />
        )}
      </svg>
      <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
};

import React from 'react';

/** Decorative Material Symbol; hidden from screen readers. */
export const Icon: React.FC<{ name: string; className?: string; filled?: boolean }> = ({
  name,
  className = 'text-[18px]',
  filled,
}) => (
  <span aria-hidden="true" className={`material-symbols-outlined ${filled ? 'material-symbols-filled' : ''} ${className}`}>
    {name}
  </span>
);

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-linear-to-r from-brand-2 via-brand-2 to-circadian text-white border-transparent shadow-[0_10px_28px_-12px_var(--lt-circadian)] hover:brightness-110 motion-safe:hover:-translate-y-px',
  secondary: 'bg-soft/70 text-brand border-line hover:border-brand-2/60 hover:bg-soft-2',
  ghost: 'bg-transparent text-brand border-transparent hover:bg-soft',
  danger: 'bg-transparent text-danger border-danger/40 hover:bg-danger-bg hover:border-danger',
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; icon?: string; size?: 'sm' | 'md' }
> = ({ variant = 'secondary', icon, size = 'md', className = '', children, type = 'button', ...rest }) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center gap-2 border rounded-control font-sans uppercase tracking-wider font-semibold transition-[color,background-color,border-color,box-shadow,transform,filter] duration-200 disabled:opacity-50 disabled:pointer-events-none ${
      size === 'sm' ? 'min-h-10 px-3 py-2 text-[11px]' : 'min-h-11 px-4 py-3 text-xs'
    } ${VARIANTS[variant]} ${className}`}
    {...rest}
  >
    {icon && <Icon name={icon} className="text-[18px]" />}
    {children}
  </button>
);

/**
 * Layered glass card. `interactive` adds a gentle hover lift and a border sheen
 * (both switched off under prefers-reduced-motion).
 */
export const Card: React.FC<
  { className?: string; children: React.ReactNode; as?: 'section' | 'div' | 'article'; interactive?: boolean } & React.HTMLAttributes<HTMLElement>
> = ({ className = '', children, as = 'div', interactive, ...rest }) => {
  const Tag = as;
  const motion = interactive
    ? 'sheen transition-[translate,border-color] duration-300 motion-safe:hover:-translate-y-0.5 hover:border-line-strong'
    : '';
  return (
    <Tag className={`surface border border-line rounded-card ${motion} ${className}`} {...rest}>
      {children}
    </Tag>
  );
};

export type BadgeTone = 'brand' | 'ok' | 'warn' | 'danger' | 'neutral' | 'bio' | 'streak';

export const Badge: React.FC<{ tone?: BadgeTone; children: React.ReactNode; className?: string }> = ({
  tone = 'neutral',
  children,
  className = '',
}) => {
  const tones: Record<BadgeTone, string> = {
    brand: 'bg-brand/10 text-brand border-brand/30',
    ok: 'bg-ok-bg text-ok border-ok/30',
    warn: 'bg-warn-bg text-warn border-warn/30',
    danger: 'bg-danger-bg text-danger border-danger/30',
    neutral: 'bg-soft-2 text-muted border-line',
    bio: 'bg-bio-2/10 text-bio border-bio-2/35',
    streak: 'bg-streak-2/10 text-streak border-streak-2/40',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] uppercase font-bold tracking-wide ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

/** Breadcrumb strip at the top of each page, with an honest storage status chip. */
export const PageHeader: React.FC<{
  trail: string[];
  status: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  /** Material Symbols name for the page badge at the start of the bar. */
  icon?: string;
}> = ({ trail, status, onBack, backLabel, icon = 'bedtime' }) => (
  <section className="w-full pt-4 sm:pt-6">
    <div className="max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-2xl border border-line bg-card/90 backdrop-blur-xl py-2 pl-2 pr-2 sm:pr-3 text-xs shadow-[0_14px_34px_-24px_rgba(15,23,42,0.5)]">
        <div className="flex items-center gap-3 min-w-0">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-2 text-white shadow-[0_8px_18px_-10px_var(--lt-brand-2)]"
          >
            <Icon name={icon} filled className="text-[18px]" />
          </span>
          {onBack && (
            <>
              <button
                type="button"
                onClick={onBack}
                aria-label={backLabel}
                title={backLabel}
                className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1 rounded-full px-2 py-1 -mx-1 text-brand hover:bg-soft font-semibold uppercase tracking-wider whitespace-nowrap transition-colors"
              >
                <Icon name="arrow_back" className="text-[16px]" />
                {/* Phones show just the arrow, so the page name keeps its room. */}
                <span className="hidden sm:inline">{backLabel}</span>
              </button>
              <span className="h-4 w-px bg-line-strong" aria-hidden="true"></span>
            </>
          )}
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex items-center gap-1.5 text-muted uppercase tracking-wider">
              {trail.map((item, i) => (
                <li key={item} className={`items-center gap-1.5 min-w-0 ${i === trail.length - 1 ? 'flex' : 'hidden sm:flex'}`}>
                  {i > 0 && (
                    <span className="hidden sm:inline-flex text-subtle" aria-hidden="true">
                      <Icon name="chevron_right" className="text-[16px]" />
                    </span>
                  )}
                  <span
                    className={i === trail.length - 1 ? 'text-ink font-bold truncate' : ''}
                    aria-current={i === trail.length - 1 ? 'page' : undefined}
                  >
                    {item}
                  </span>
                </li>
              ))}
            </ol>
          </nav>
        </div>
        {status}
      </div>
    </div>
  </section>
);

export const PageTitle: React.FC<{
  kicker?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  /** Decorative illustration shown beside the title from md up. */
  art?: React.ReactNode;
}> = ({ kicker, title, description, actions, art }) => (
  <section className="relative w-full overflow-hidden py-8">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 left-1/4 h-64 w-[40rem] max-w-full rounded-full bg-circadian/15 blur-3xl motion-safe:animate-aura-drift"
    ></div>
    <div
      className={`relative max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12 flex flex-col justify-between gap-4 ${art ? 'md:flex-row md:items-center' : 'lg:flex-row lg:items-end'}`}
    >
      <div className="flex flex-col gap-2">
        {kicker && (
          <span className="self-start inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-bio-2/10 border border-bio-2/35 text-bio text-[11px] tracking-wider uppercase font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-bio-2" aria-hidden="true"></span>
            {kicker}
          </span>
        )}
        <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl text-ink font-bold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted max-w-3xl leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      {art && (
        <div aria-hidden="true" className="hidden md:block shrink-0 -my-5 motion-safe:animate-rise">
          {art}
        </div>
      )}
    </div>
  </section>
);

export const StatCard: React.FC<{
  label: string;
  value: React.ReactNode;
  accent?: string;
  aside?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ label, value, accent = 'bg-brand-2', aside, footer, children }) => (
  <Card interactive className="p-6 flex flex-col justify-between">
    <div className="border-b border-line pb-4 mb-4 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className={`w-2.5 h-2.5 rounded-full ${accent}`} aria-hidden="true"></span>
        <h2 className="font-sans text-xs uppercase tracking-wider text-muted font-bold">{label}</h2>
      </div>
      {aside}
    </div>
    <div className="space-y-1">
      <div className="font-display text-4xl font-extrabold text-ink tabular-nums">{value}</div>
      {children}
    </div>
    {footer && <div className="mt-6 pt-4 border-t border-line">{footer}</div>}
  </Card>
);

export const EmptyState: React.FC<{
  icon: string;
  title: string;
  body: string;
  actions?: React.ReactNode;
  /** Decorative illustration shown in place of the icon. */
  art?: React.ReactNode;
}> = ({ icon, title, body, actions, art }) => (
  <Card className="p-8 sm:p-12 flex flex-col items-center text-center gap-3">
    {art ? (
      <div aria-hidden="true" className="w-full max-w-xs sm:max-w-sm mb-2">
        {art}
      </div>
    ) : (
      <div className="p-3 rounded-2xl bg-linear-to-br from-bio-2/15 to-circadian/15 border border-line text-bio">
        <Icon name={icon} className="text-[32px]" />
      </div>
    )}
    <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
    <p className="text-sm text-muted max-w-xl leading-relaxed">{body}</p>
    {actions && <div className="flex flex-wrap justify-center gap-3 pt-2">{actions}</div>}
  </Card>
);

export const Field: React.FC<{ id: string; label: string; hint?: string; error?: string; required?: boolean; children: React.ReactNode }> = ({
  id,
  label,
  hint,
  error,
  required,
  children,
}) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={id} className="text-xs uppercase font-semibold text-ink tracking-wider">
      {label} {required && <span className="text-danger" aria-hidden="true">*</span>}
    </label>
    {children}
    {error && (
      <span id={`${id}-error`} className="flex items-center gap-1 text-xs font-semibold text-danger">
        <Icon name="error" className="text-[16px]" />
        {error}
      </span>
    )}
    {hint && (
      <span id={`${id}-hint`} className="text-[11px] text-muted">
        {hint}
      </span>
    )}
  </div>
);

export const inputClass =
  'w-full h-11 px-3 rounded-control bg-soft/70 border border-line text-sm text-ink tabular-nums transition-colors hover:border-line-strong focus:outline-none focus:border-brand-2 focus:bg-card disabled:opacity-60';

export const Toggle: React.FC<{
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}> = ({ id, checked, onChange, label, description }) => (
  <div className="flex items-start justify-between gap-4 p-4 rounded-2xl border border-line bg-soft/40">
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-ink block">
        {label}
      </label>
      {description && <p className="text-xs text-muted mt-1 leading-relaxed">{description}</p>}
    </div>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`shrink-0 w-11 h-6 rounded-full border relative transition-colors duration-200 before:absolute before:-inset-x-1 before:-inset-y-2.5 before:content-[''] ${
        checked ? 'bg-linear-to-r from-bio-2 to-circadian border-transparent' : 'bg-soft-2 border-line-strong'
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute top-0.5 rounded-full bg-white shadow transition-[left] duration-200 ${checked ? 'left-[22px]' : 'left-0.5'}`}
        style={{ width: 18, height: 18 }}
      ></span>
    </button>
  </div>
);

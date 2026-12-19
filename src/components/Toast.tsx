import React, { useEffect, useRef } from 'react';
import { ToastType } from '../types/index.ts';
import { Icon } from './ui.tsx';

export interface ToastMessage {
  id: string;
  title: string;
  description: string;
  type?: ToastType;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  closeLabel: string;
}

const ICONS: Record<ToastType, { icon: string; tone: string }> = {
  success: { icon: 'task_alt', tone: 'text-ok border-ok/50' },
  info: { icon: 'info', tone: 'text-brand border-brand/50' },
  warning: { icon: 'warning', tone: 'text-warn border-warn/50' },
  error: { icon: 'error', tone: 'text-danger border-danger/50' },
};

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss, closeLabel }) => {
  // One timer per toast: a new toast or a parent re-render must not
  // restart the countdown of toasts that are already showing.
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const active = new Set(toasts.map((t) => t.id));
    for (const toast of toasts) {
      if (!timers.current.has(toast.id)) {
        const ms = toast.type === 'error' || toast.type === 'warning' ? 8000 : 4500;
        timers.current.set(
          toast.id,
          setTimeout(() => {
            timers.current.delete(toast.id);
            onDismiss(toast.id);
          }, ms)
        );
      }
    }
    for (const [id, timer] of timers.current) {
      if (!active.has(id)) {
        clearTimeout(timer);
        timers.current.delete(id);
      }
    }
  }, [toasts, onDismiss]);

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach(clearTimeout);
      map.clear();
    };
  }, []);

  return (
    <div
      className="no-print fixed bottom-24 right-0 sm:right-6 md:bottom-6 z-50 flex flex-col gap-2 max-w-md w-full px-4 sm:px-0"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const style = ICONS[toast.type ?? 'info'];
        return (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={`bg-card/95 backdrop-blur-xl rounded-2xl border p-4 shadow-2xl flex items-start gap-3 motion-safe:animate-rise ${style.tone}`}
          >
            <Icon name={style.icon} className="text-[24px] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-sans font-bold text-sm text-ink leading-tight">{toast.title}</p>
              <p className="font-sans text-xs text-muted mt-1 leading-normal">{toast.description}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-subtle hover:text-ink hover:bg-soft rounded-full p-1 transition-colors"
              aria-label={closeLabel}
            >
              <Icon name="close" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

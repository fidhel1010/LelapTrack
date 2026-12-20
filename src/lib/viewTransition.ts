import { flushSync } from 'react-dom';

type DocWithVT = Document & { startViewTransition?: (cb: () => void) => unknown };

/**
 * Runs a state change inside a View Transition, so the old page fades into the new one.
 * Falls back to a plain update where the browser has no View Transitions or the user prefers
 * reduced motion.
 */
export function withViewTransition(update: () => void) {
  const doc = document as DocWithVT;
  const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (typeof doc.startViewTransition !== 'function' || reduced) {
    update();
    return;
  }
  doc.startViewTransition(() => flushSync(update));
}

/*
 * A page with unsaved input (the Daily Journal form) registers a guard here. Moving to another
 * page through the app's own navigation asks first; closing or reloading the tab uses the
 * browser's own "leave site?" prompt.
 */

let guard: (() => string | null) | null = null;

const onBeforeUnload = (e: BeforeUnloadEvent) => {
  if (guard?.()) {
    e.preventDefault();
    e.returnValue = '';
  }
};

/** Register (or with null, remove) the guard. It returns the question to ask, or null when nothing is unsaved. */
export function setLeaveGuard(next: (() => string | null) | null) {
  guard = next;
  if (typeof window === 'undefined') return;
  window.removeEventListener('beforeunload', onBeforeUnload);
  if (next) window.addEventListener('beforeunload', onBeforeUnload);
}

/** True when leaving is fine: nothing unsaved, or the user agreed to discard it. */
export function confirmLeave(): boolean {
  const question = guard?.();
  if (!question) return true;
  const ok = typeof window.confirm === 'function' ? window.confirm(question) : true;
  if (ok) setLeaveGuard(null);
  return ok;
}

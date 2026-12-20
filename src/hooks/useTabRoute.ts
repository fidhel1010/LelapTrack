import { useCallback, useEffect, useRef, useState } from 'react';
import { ACTIVE_TABS, ActiveTab } from '../types/index.ts';
import { withViewTransition } from '../lib/viewTransition.ts';
import { confirmLeave } from '../lib/leaveGuard.ts';

/** Menu order: moving down the menu slides the page in from the right, up from the left. */
const ORDER: ActiveTab[] = ['dashboard', 'jurnal-harian', 'kalkulator-siklus', 'histori', 'profil', 'portal', 'admin', 'tentang'];
function setDirection(from: ActiveTab, to: ActiveTab) {
  const a = ORDER.indexOf(from);
  const b = ORDER.indexOf(to);
  document.documentElement.dataset.navDir = b === a ? 'same' : b > a ? 'forward' : 'back';
}

type Route = { tab: ActiveTab; editId: string | null };

function readRoute(): Route {
  const params = new URLSearchParams(window.location.search);
  const tab = params.get('tab') as ActiveTab | null;
  return {
    tab: tab && ACTIVE_TABS.includes(tab) ? tab : 'dashboard',
    editId: params.get('edit'),
  };
}

/**
 * Keeps the active tab (and the entry being edited) in the URL, so reload, links
 * and the browser Back/Forward buttons work.
 */
export function useTabRoute() {
  const [route, setRoute] = useState<Route>(readRoute);
  const current = useRef(route);
  current.current = route;
  const lastUrl = useRef(typeof window === 'undefined' ? '' : window.location.href);

  useEffect(() => {
    const onPop = () => {
      // Unsaved journal input: stay (put the address back) unless the user agrees to discard it.
      if (!confirmLeave()) {
        window.history.pushState(null, '', lastUrl.current);
        return;
      }
      lastUrl.current = window.location.href;
      const next = readRoute();
      setDirection(current.current.tab, next.tab);
      withViewTransition(() => {
        setRoute(next);
      });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  /** `animate: false` skips the cross-fade, for callers that run their own transition. */
  const navigate = useCallback((tab: ActiveTab, editId: string | null = null, replace = false, animate = true) => {
    if (!confirmLeave()) return;
    const params = new URLSearchParams(window.location.search);
    // The bare link is the front page, so the Dashboard keeps ?tab=dashboard in the URL.
    params.set('tab', tab);
    if (editId) params.set('edit', editId);
    else params.delete('edit');
    const query = params.toString();
    const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
    lastUrl.current = window.location.href;
    setDirection(current.current.tab, tab);
    const apply = () => {
      setRoute({ tab, editId });
      window.scrollTo({ top: 0 });
    };
    if (animate) withViewTransition(apply);
    else apply();
  }, []);

  return { ...route, navigate };
}

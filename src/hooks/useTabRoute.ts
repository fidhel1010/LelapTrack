import { useCallback, useEffect, useState } from 'react';
import { ACTIVE_TABS, ActiveTab } from '../types/index.ts';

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

  useEffect(() => {
    const onPop = () => setRoute(readRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((tab: ActiveTab, editId: string | null = null, replace = false) => {
    const params = new URLSearchParams(window.location.search);
    if (tab === 'dashboard') params.delete('tab');
    else params.set('tab', tab);
    if (editId) params.set('edit', editId);
    else params.delete('edit');
    const query = params.toString();
    const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
    setRoute({ tab, editId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { ...route, navigate };
}

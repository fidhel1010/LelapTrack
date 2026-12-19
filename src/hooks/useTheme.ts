import { useEffect, useState } from 'react';
import { ThemePreference } from '../types/index.ts';

const query = '(prefers-color-scheme: dark)';

/** Applies the theme to <html> and returns whether dark mode is active. */
export function useTheme(pref: ThemePreference): boolean {
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches
  );

  useEffect(() => {
    const mql = window.matchMedia?.(query);
    if (!mql) return;
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const dark = pref === 'dark' || (pref === 'system' && systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#070b14' : '#f5f7fc');
  }, [dark]);

  return dark;
}

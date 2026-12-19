import { useEffect, useState } from 'react';

/**
 * Resolves CSS custom properties (e.g. "--lt-brand-2") to concrete colors and
 * re-reads them when the theme class on <html> changes. Needed for SVG charts,
 * whose presentation attributes cannot use var().
 */
export function useCssColors<K extends string>(vars: Record<K, string>): Record<K, string> {
  const read = () => {
    const style = getComputedStyle(document.documentElement);
    return Object.fromEntries(
      Object.entries(vars).map(([k, v]) => [k, style.getPropertyValue(v as string).trim() || '#888'])
    ) as Record<K, string>;
  };
  const [colors, setColors] = useState(read);
  useEffect(() => {
    const observer = new MutationObserver(() => setColors(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
    // vars is a static literal at call sites
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return colors;
}

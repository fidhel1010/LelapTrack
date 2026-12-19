import React, { createContext, useContext } from 'react';
import { Language } from '../types/index.ts';
import { parseLocalDate } from '../utils/circadian.ts';

export type Dict<T> = { id: T; en: T };

type AppLocale = {
  lang: Language;
  timezone: string;
  tzLabel: string;
};

const LocaleContext = createContext<AppLocale>({ lang: 'id', timezone: 'Asia/Jakarta', tzLabel: 'WIB' });

export const LocaleProvider: React.FC<{ value: AppLocale; children: React.ReactNode }> = ({ value, children }) => (
  <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
);

export function useLocale(): AppLocale {
  return useContext(LocaleContext);
}

/** Picks the dictionary for the active language. */
export function useText<T>(dict: Dict<T>): T {
  return dict[useLocale().lang];
}

export const intlLocale = (lang: Language) => (lang === 'en' ? 'en-US' : 'id-ID');

/** Formats a "YYYY-MM-DD" date. */
export function formatDate(
  dateStr: string,
  lang: Language,
  style: 'short' | 'medium' | 'long' | 'weekday' | 'dayMonth' = 'medium'
): string {
  const d = parseLocalDate(dateStr);
  if (!d) return dateStr;
  const opts: Record<typeof style, Intl.DateTimeFormatOptions> = {
    short: { day: 'numeric', month: 'short' },
    dayMonth: { weekday: 'short', day: 'numeric', month: 'short' },
    medium: { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' },
    long: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
    weekday: { weekday: 'long' },
  };
  return new Intl.DateTimeFormat(intlLocale(lang), opts[style]).format(d);
}

export function formatDuration(minutes: number, lang: Language): string {
  const sign = minutes < 0 ? '-' : '';
  const abs = Math.abs(Math.round(minutes));
  const h = Math.floor(abs / 60);
  if (h === 0) return `${sign}${abs % 60}m`;
  const m = String(abs % 60).padStart(2, '0');
  return lang === 'en' ? `${sign}${h}h ${m}m` : `${sign}${h}j ${m}m`;
}

export function formatNumber(value: number, lang: Language, digits = 1): string {
  return new Intl.NumberFormat(intlLocale(lang), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

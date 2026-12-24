export const locales = ['en', 'ar'] as const;
export type Locale = (typeof locales)[number];
export type T = { en: string; ar: string };
export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);
export const tr = (t: T, l: Locale) => t[l];
export const T = (en: string, ar: string): T => ({ en, ar });

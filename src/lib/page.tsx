import type { Metadata } from 'next';
import type { Locale } from './i18n';
import { tr } from './i18n';
type X = { en: string; ar: string };
export type LP = { params: Promise<{ locale: Locale }> };
/** Title, description, canonical and language alternates for one page. */
export function meta(locale: Locale, path: string, t: X, d: X, extra: Metadata = {}): Metadata {
  const title = `${tr(t, locale)} | OMNEX`;
  return { title, description: tr(d, locale), alternates: { canonical: `/${locale}${path}`, languages: { en: `/en${path}`, ar: `/ar${path}`, 'x-default': `/en${path}` } }, openGraph: { title, description: tr(d, locale), locale: locale === 'ar' ? 'ar_AE' : 'en_AE', type: 'website', siteName: 'OMNEX Gulf Solutions', images: [{ url: '/og.png', width: 1200, height: 630 }] }, twitter: { card: 'summary_large_image' }, ...extra };
}

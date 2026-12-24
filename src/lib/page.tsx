import type { Metadata } from 'next';
import type { Locale } from './i18n';
import { tr } from './i18n';
import { seo } from '@/content/seo';
type X = { en: string; ar: string };
export type LP = { params: Promise<{ locale: Locale }> };
/** For pages about something we do not offer yet, or that only repeat another page: open to visitors, left out of search results. */
export const quiet: Metadata = { robots: { index: false, follow: true } };
/** Title, description, canonical and language alternates for one page. */
export function meta(locale: Locale, path: string, t: X, d: X, extra: Metadata = {}): Metadata {
  if (seo[path]) ({ t, d } = seo[path]); // written for search; the arguments are the fallback
  const title = `${tr(t, locale)} | OMNEX`;
  return { title, description: tr(d, locale), alternates: { canonical: `/${locale}${path}`, languages: { en: `/en${path}`, ar: `/ar${path}`, 'x-default': `/en${path}` } }, openGraph: { title, description: tr(d, locale), locale: locale === 'ar' ? 'ar_AE' : 'en_AE', type: 'website', siteName: 'OMNEX Gulf Solutions', images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'OMNEX Gulf Solutions' }] }, twitter: { card: 'summary_large_image' }, ...extra };
}

import Link from 'next/link';
import { company, home, ui } from '@/content/site';
import { areas } from '@/content/services';
import { tr, type Locale } from '@/lib/i18n';
import { Wordmark } from './Mark';
import { SocialLinks } from './SocialLinks';

export function ContactLines({ locale }: { locale: Locale }) {
  const none = !company.email && !company.phone && !company.whatsapp && !company.address;
  if (none) return <Link prefetch={false} className="link inline-flex min-h-11 items-center text-ink" href={`/${locale}/contact`}>{locale === 'en' ? 'Send us a message' : 'أرسل لنا رسالة'}</Link>;
  return (
    <ul className="grid gap-2" dir="auto">
      {company.email && <li><a className="link" href={`mailto:${company.email}`}>{company.email}</a></li>}
      {company.phone && <li><a className="link" dir="ltr" href={`tel:${company.phone.replace(/\s/g, '')}`}>{company.phone}</a></li>}
      {company.whatsapp && <li><a className="link" href={`https://wa.me/${company.whatsapp.replace(/\D/g, '')}`}>WhatsApp</a></li>}
      {company.address && <li>{company.address}</li>}
    </ul>
  );
}
export function Footer({ locale }: { locale: Locale }) {
  const L = (h: string, t: { en: string; ar: string }) => <li key={h}><Link prefetch={false} className="link text-soft hover:text-ink max-lg:inline-flex max-lg:min-h-11 max-lg:items-center" href={`/${locale}${h}`}>{tr(t, locale)}</Link></li>;
  return (
    <footer className="border-t border-line">
      <div className="shell grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_.8fr_.9fr]">
        <div><Wordmark sub /><p className="mt-6 max-w-[34ch] text-soft">{tr(home.brandline, locale)}<br />{tr(ui.tagline, locale)}</p><div className="mt-6 text-base"><ContactLines locale={locale} /></div><SocialLinks locale={locale} className="mt-4" /></div>
        <nav aria-label={tr(ui.activities, locale)}><h2 className="mb-4 text-base">{tr(ui.activities, locale)}</h2><ul className="gap-x-8 text-base lg:*:mb-2">{[L('/services', ui.all), ...areas.map((a) => L(`/services#${a.id}`, a.t))]}</ul></nav>
        <nav aria-label={tr(ui.company, locale)}><h2 className="mb-4 text-base">{tr(ui.company, locale)}</h2><ul className="grid text-base lg:gap-2">{[L('/about', ui.about), L('/industries', ui.industries), L('/parts', ui.parts), L('/software', ui.software), L('/partners', ui.partners), L('/guides', ui.guides), L('/contact', ui.contact)]}</ul></nav>
        <nav aria-label={tr(ui.legal, locale)}><h2 className="mb-4 text-base">{tr(ui.legal, locale)}</h2><ul className="grid text-base lg:gap-2">{[L('/legal/privacy', ui.privacy), L('/legal/terms', ui.terms), L('/legal/warranty', ui.warranty)]}</ul></nav>
      </div>
      <div className="shell"><p className="border-t border-line py-6 text-sm text-soft">© {company.legalName}</p></div>
    </footer>
  );
}

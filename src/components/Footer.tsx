import Link from 'next/link';
import { company, home, ui } from '@/content/site';
import { divisions } from '@/content/services';
import { tr, type Locale } from '@/lib/i18n';
import { Wordmark } from './Mark';

export function ContactLines({ locale }: { locale: Locale }) {
  const none = !company.email && !company.phone && !company.address;
  if (none) return <Link className="link text-ink" href={`/${locale}/contact`}>{locale === 'en' ? 'Send us a message' : 'أرسل لنا رسالة'}</Link>;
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
  const L = (h: string, t: { en: string; ar: string }) => <li key={h}><Link className="link text-soft hover:text-ink" href={`/${locale}${h}`}>{tr(t, locale)}</Link></li>;
  return (
    <footer className="night">
      <div className="shell grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div><Wordmark sub /><p className="mt-6 max-w-[34ch] text-soft">{tr(home.brandline, locale)}<br />{tr(ui.tagline, locale)}</p><div className="mt-6 text-[16px]"><ContactLines locale={locale} /></div></div>
        <nav aria-label={tr(ui.divisions, locale)}><h2 className="mb-4 text-[17px]">{tr(ui.divisions, locale)}</h2><ul className="grid gap-2.5 text-[16px]">{divisions.map((d) => L(`/divisions/${d.id}`, d.name))}</ul></nav>
        <nav aria-label={tr(ui.company, locale)}><h2 className="mb-4 text-[17px]">{tr(ui.company, locale)}</h2><ul className="grid gap-2.5 text-[16px]">{[L('/about', ui.about), L('/industries', ui.industries), L('/parts', ui.parts), L('/software', ui.software), L('/partners', ui.partners), L('/contact', ui.contact)]}</ul></nav>
        <nav aria-label={tr(ui.legal, locale)}><h2 className="mb-4 text-[17px]">{tr(ui.legal, locale)}</h2><ul className="grid gap-2.5 text-[16px]">{[L('/legal/privacy', ui.privacy), L('/legal/terms', ui.terms), L('/legal/warranty', ui.warranty)]}</ul></nav>
      </div>
      <div className="shell"><p className="border-t border-line py-6 text-[15px] text-soft">© {company.legalName}</p></div>
    </footer>
  );
}

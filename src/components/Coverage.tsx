import Link from 'next/link';
import { areas, inArea } from '@/content/services';
import { T, tr, type Locale } from '@/lib/i18n';

const h = T('Parts, devices and software. We’ve got you covered.', 'قطع وأجهزة وبرمجيات. كل ما يحتاجه عملك.');
const Mark = ({ left, right }: { left: string; right: string }) => <svg aria-hidden viewBox="7 6 106 108" fill="none" strokeWidth="20"><polyline points="15.43,18 47.43,60 15.43,102" stroke={left} /><polyline points="104.57,18 72.57,60 104.57,102" stroke={right} /></svg>;
/** What a visitor can come to us for, in four panels, instead of the licence list. Lines that are not open yet are left to their own pages. */
export function Coverage({ locale }: { locale: Locale }) {
  return <><h2 className="big mb-10 max-w-[18ch] md:mb-14">{tr(h, locale)}</h2>
    <ul className="cover">{areas.map((a) => <li key={a.id} data-id={a.id} data-pic={a.photo ? '' : undefined}>
      {a.photo ? <i aria-hidden style={{ backgroundImage: `url(/${a.photo}.webp)` }} /> : a.id === 'systems' ? <Mark left="#fff" right="#0b192f" /> : <Mark left="#00b8a9" right="#0077ff" />}
      <h3>{tr(a.t, locale)}</h3><p>{tr(a.p, locale)}</p>
      <ul>{inArea(a.id).filter((s) => s.open).map((s) => <li key={s.slug}><Link href={`/${locale}/services/${s.slug}`}>{tr(s.t, locale)}</Link></li>)}</ul></li>)}</ul></>;
}

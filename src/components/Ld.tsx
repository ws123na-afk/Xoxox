import { company } from '@/content/site';
import { social } from '@/content/social';
import { tr, type Locale } from '@/lib/i18n';
type TT = { en: string; ar: string };
/** Structured data for search engines. It repeats what the page already says and nothing more. */
export const Ld = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c') }} />;
export const Trail = ({ locale, items }: { locale: Locale; items: [string, TT][] }) => <Ld data={{ '@type': 'BreadcrumbList', itemListElement: [['', { en: 'OMNEX', ar: 'أومنيكس' }] as [string, TT], ...items].map(([p, t], i) => ({ '@type': 'ListItem', position: i + 1, name: tr(t, locale), item: `${company.url}/${locale}${p}` })) }} />;
export const org = { '@type': 'Organization', '@id': `${company.url}/#organization`, name: company.legalName, alternateName: ['OMNEX', 'أومنيكس الخليج للحلول'], url: company.url, logo: `${company.url}/apple-icon.png`, areaServed: { '@type': 'Country', name: 'United Arab Emirates' }, address: { '@type': 'PostalAddress', ...(company.address && { streetAddress: company.address }), addressRegion: 'Ajman', addressCountry: 'AE' }, ...(company.email && { email: company.email }), ...(company.phone && { telephone: company.phone }), ...(social.length && { sameAs: social.map((s) => s.url) }) };

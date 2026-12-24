import { notFound } from 'next/navigation';
import { LegalView } from '@/views';
import { meta } from '@/lib/page';
import type { Locale } from '@/lib/i18n';
import { legal, reviewed } from '@/content/legal';
type P = { params: Promise<{ locale: Locale; id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(legal).map((id) => ({ id }));
export async function generateMetadata({ params }: P) { const { locale, id } = await params; const x = legal[id as keyof typeof legal]; return x ? meta(locale, `/legal/${id}`, x.t, x.s[0].p, reviewed ? {} : { robots: { index: false } }) : {}; }
export default async function Page({ params }: P) { const { locale, id } = await params; if (!(legal[id as keyof typeof legal])) notFound(); return <LegalView locale={locale} id={id as keyof typeof legal} />; }

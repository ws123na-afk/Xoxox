import { notFound } from 'next/navigation';
import { DivisionView } from '@/views';
import { meta, quiet } from '@/lib/page';
import type { Locale } from '@/lib/i18n';
import { divisions, divisionById, inSearch } from '@/content/services';
type P = { params: Promise<{ locale: Locale; id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => divisions.map((d) => d.id as string).map((id) => ({ id }));
export async function generateMetadata({ params }: P) { const { locale, id } = await params; const x = divisionById(id); return x ? meta(locale, `/divisions/${id}`, x.name, x.p, inSearch(x.id) ? {} : quiet) : {}; }
export default async function Page({ params }: P) { const { locale, id } = await params; if (!(divisionById(id))) notFound(); return <DivisionView locale={locale} id={id} />; }

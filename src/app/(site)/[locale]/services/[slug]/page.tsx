import { notFound } from 'next/navigation';
import { ServiceView } from '@/views';
import { meta, quiet } from '@/lib/page';
import type { Locale } from '@/lib/i18n';
import { services, serviceBySlug } from '@/content/services';
type P = { params: Promise<{ locale: Locale; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => services.map((s) => s.slug).map((slug) => ({ slug }));
export async function generateMetadata({ params }: P) { const { locale, slug } = await params; const x = serviceBySlug(slug); return x ? meta(locale, `/services/${slug}`, x.t, x.lead, x.open ? {} : quiet) : {}; }
export default async function Page({ params }: P) { const { locale, slug } = await params; if (!(serviceBySlug(slug))) notFound(); return <ServiceView locale={locale} slug={slug} />; }

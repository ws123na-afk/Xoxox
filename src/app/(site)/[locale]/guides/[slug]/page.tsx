import { notFound } from 'next/navigation';
import { GuideView } from '@/views';
import { meta } from '@/lib/page';
import type { Locale } from '@/lib/i18n';
import { guideBySlug, guides } from '@/content/guides';
type P = { params: Promise<{ locale: Locale; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => guides.map((g) => ({ slug: g.slug }));
export async function generateMetadata({ params }: P) { const { locale, slug } = await params; const x = guideBySlug(slug); return x ? meta(locale, `/guides/${slug}`, x.t, x.lead) : {}; }
export default async function Page({ params }: P) { const { locale, slug } = await params; if (!guideBySlug(slug)) notFound(); return <GuideView locale={locale} slug={slug} />; }

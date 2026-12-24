import '@fontsource-variable/geist/index.css';
import '@fontsource-variable/sora/index.css';
import '@fontsource-variable/manrope/index.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import '../../globals.css';
import './industrial.css';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { isLocale, locales } from '@/lib/i18n';
import { company } from '@/content/site';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Curtain, SmoothScroll } from '@/components/Motion';

export const dynamicParams = false;
export const generateStaticParams = () => locales.map((locale) => ({ locale }));
export const metadata: Metadata = { metadataBase: new URL(company.url) };
export const viewport: Viewport = { themeColor: '#f5f7fa' };

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const org = { '@context': 'https://schema.org', '@type': 'Organization', name: company.legalName, url: company.url, areaServed: 'AE', ...(company.email && { email: company.email }) };
  return (
    <html className="public-site" lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add('js');try{var t=localStorage.getItem('omnex-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}` }} /></head>
      <body>
        <Header locale={locale} /><main id="main">{children}</main><Footer locale={locale} /><SmoothScroll /><Curtain />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org).replace(/</g, '\\u003c') }} />
      </body>
    </html>
  );
}

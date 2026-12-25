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
import { Ld, org } from '@/components/Ld';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Assistant } from '@/components/Assistant';
import { Curtain, SmoothScroll } from '@/components/Motion';

export const dynamicParams = false;
export const generateStaticParams = () => locales.map((locale) => ({ locale }));
export const metadata: Metadata = { metadataBase: new URL(company.url), ...(process.env.GOOGLE_SITE_VERIFICATION && { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }) };
export const viewport: Viewport = { themeColor: '#f5f7fa' };

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  return (
    <html className="public-site" lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add('js');try{var t=localStorage.getItem('omnex-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}` }} /></head>
      <body>
        <Header locale={locale} /><main id="main">{children}</main><Footer locale={locale} /><Assistant locale={locale} /><SmoothScroll /><Curtain />
        <Ld data={{ '@graph': [org, { '@type': 'WebSite', '@id': `${company.url}/#website`, url: company.url, name: 'OMNEX', inLanguage: ['en', 'ar'], publisher: { '@id': org['@id'] } }] }} />
      </body>
    </html>
  );
}

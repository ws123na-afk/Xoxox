import '@fontsource-variable/geist/index.css';
import '@fontsource-variable/sora/index.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'; import '@fontsource/ibm-plex-sans-arabic/arabic-500.css'; import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import { useLayoutEffect } from 'react'; import { createRoot } from 'react-dom/client';
import * as V from '../src/views'; import { Header } from '../src/components/Header'; import { Footer } from '../src/components/Footer'; import { Assistant } from '../src/components/Assistant'; import { Curtain, SmoothScroll } from '../src/components/Motion';
import { usePathname, useSearchParams } from './shims/nav'; import { divisionById, serviceBySlug } from '../src/content/services'; import { legal } from '../src/content/legal'; import type { Locale } from '../src/lib/i18n';
const pages: Record<string, (p: { locale: Locale }) => React.ReactNode> = { '': V.HomeView, services: V.ServicesView, divisions: V.ServicesView, parts: V.PartsView, software: V.SoftwareView, industries: V.IndustriesView, about: V.AboutView, partners: V.PartnersView, quote: V.QuoteView, contact: V.ContactView };
function App() {
  const path = usePathname(); const sp = useSearchParams(); const [, l, a = '', b = ''] = path.split('/'); const locale = l as Locale;
  useLayoutEffect(() => { const h = document.documentElement; h.lang = locale; h.dir = locale === 'ar' ? 'rtl' : 'ltr'; }, [locale]); useLayoutEffect(() => { scrollTo(0, 0); }, [path]);
  const P = pages[a] ?? pages['']; const view = a === 'divisions' && divisionById(b) ? <V.DivisionView locale={locale} id={b} /> : a === 'services' && serviceBySlug(b) ? <V.ServiceView locale={locale} slug={b} /> : a === 'legal' && b in legal ? <V.LegalView locale={locale} id={b as keyof typeof legal} /> : <P locale={locale} />;
  return <><Header locale={locale} /><main id="main" key={path + sp}>{view}</main><Footer locale={locale} /><Assistant locale={locale} /><SmoothScroll /><Curtain /></>;
}
createRoot(document.getElementById('root')!).render(<App />);

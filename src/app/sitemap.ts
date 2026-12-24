import type { MetadataRoute } from 'next';
import { company } from '@/content/site'; import { divisions, services } from '@/content/services'; import { legal, reviewed } from '@/content/legal'; import { guides } from '@/content/guides';
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['', '/divisions', '/parts', '/software', '/industries', '/about', '/partners', '/quote', '/contact', '/guides', ...guides.map((g) => `/guides/${g.slug}`), ...divisions.map((d) => `/divisions/${d.id}`), ...services.map((s) => `/services/${s.slug}`), ...(reviewed ? Object.keys(legal).map((l) => `/legal/${l}`) : [])];
  return paths.flatMap((p) => ['en', 'ar'].map((l) => ({ url: `${company.url}/${l}${p}`, alternates: { languages: { en: `${company.url}/en${p}`, ar: `${company.url}/ar${p}` } } })));
}

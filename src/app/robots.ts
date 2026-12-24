import type { MetadataRoute } from 'next'; import { company } from '@/content/site';
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: '*', allow: '/', disallow: ['/dashboard', '/api', '/login'] }, sitemap: `${company.url}/sitemap.xml` }; }

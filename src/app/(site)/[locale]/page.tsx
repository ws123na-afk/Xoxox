import { HomeView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { landing } from '@/content/landing';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '', T('Spare parts, electronic devices and software, UAE', 'قطع الغيار والأجهزة الإلكترونية والبرمجيات في الإمارات'), landing.sub);
export default async function Page({ params }: LP) { return <HomeView locale={(await params).locale} />; }

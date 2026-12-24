import { HomeView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { landing } from '@/content/landing';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '', T('Truck and heavy machinery parts in the Gulf', 'قطع غيار الشاحنات والمعدات الثقيلة في الخليج'), landing.sub);
export default async function Page({ params }: LP) { return <HomeView locale={(await params).locale} />; }

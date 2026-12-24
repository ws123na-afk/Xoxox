import { PartsView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '/parts', ui.parts, T('Truck and heavy machinery spare parts sourced to order by OEM number, VIN or serial.', 'قطع غيار الشاحنات والمعدات الثقيلة حسب الطلب برقم القطعة أو الهيكل.'));
export default async function Page({ params }: LP) { return <PartsView locale={(await params).locale} />; }

import { QuoteView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '/quote', ui.quote, T('Send a part number, VIN, photo or software request.', 'أرسل رقم قطعة أو هيكل أو صورة أو طلب برمجيات.'));
export default async function Page({ params }: LP) { return <QuoteView locale={(await params).locale} />; }

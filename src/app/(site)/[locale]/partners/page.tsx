import { PartnersView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '/partners', ui.partners, T('Supplier registration and distribution enquiries.', 'تسجيل المورّدين وطلبات التوزيع.'));
export default async function Page({ params }: LP) { return <PartnersView locale={(await params).locale} />; }

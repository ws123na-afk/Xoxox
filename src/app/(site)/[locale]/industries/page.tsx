import { IndustriesView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '/industries', ui.industries, T('Ready-mix, transport, construction, oil and gas, workshops and small business.', 'الخرسانة الجاهزة والنقل والمقاولات والنفط والغاز والورش والشركات الصغيرة.'));
export default async function Page({ params }: LP) { return <IndustriesView locale={(await params).locale} />; }

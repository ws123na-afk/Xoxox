import { DivisionsView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '/divisions', ui.divisions, T('Ten activities: spare parts, electronic devices, IT, AI, software, design, brokerage and ecommerce.', 'عشرة أنشطة: قطع الغيار والأجهزة الإلكترونية وتقنية المعلومات والذكاء الاصطناعي والبرمجيات والتصميم والوساطة والتجارة الإلكترونية.'));
export default async function Page({ params }: LP) { return <DivisionsView locale={(await params).locale} />; }

import { ServicesView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { ui } from '@/content/site';
import { T } from '@/lib/i18n';
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '/services', ui.services, T('Spare parts, electronic devices, IT consultancy, AI, software, design and commercial brokerage.', 'قطع غيار وأجهزة إلكترونية واستشارات تقنية وذكاء اصطناعي وبرمجيات وتصميم ووساطة تجارية.'));
export default async function Page({ params }: LP) { return <ServicesView locale={(await params).locale} />; }

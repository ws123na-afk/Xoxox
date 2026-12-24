import { GuidesView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { ui } from '@/content/site';
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '/guides', ui.guides, ui.guides);
export default async function Page({ params }: LP) { return <GuidesView locale={(await params).locale} />; }

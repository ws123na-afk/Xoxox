import { AboutView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '/about', ui.about, about.p);
export default async function Page({ params }: LP) { return <AboutView locale={(await params).locale} />; }

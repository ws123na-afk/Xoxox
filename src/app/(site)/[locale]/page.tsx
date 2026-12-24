import { HomeView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '', T('Technology, mobility and industrial solutions', 'تقنية وتنقّل وحلول صناعية'), home.body);
export default async function Page({ params }: LP) { return <HomeView locale={(await params).locale} />; }

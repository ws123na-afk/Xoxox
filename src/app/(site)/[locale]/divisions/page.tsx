import { DivisionsView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '/divisions', ui.divisions, home.divisionsH);
export default async function Page({ params }: LP) { return <DivisionsView locale={(await params).locale} />; }

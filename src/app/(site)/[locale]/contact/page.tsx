import { ContactView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '/contact', ui.contact, T('Contact OMNEX Gulf Solutions.', 'تواصل مع أومنيكس الخليج للحلول.'));
export default async function Page({ params }: LP) { return <ContactView locale={(await params).locale} />; }

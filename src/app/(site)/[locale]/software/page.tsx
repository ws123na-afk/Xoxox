import { SoftwareView } from '@/views';
import { meta, type LP } from '@/lib/page';
import { home, ui, about } from '@/content/site';
import { T } from '@/lib/i18n';
void [home, ui, about, T];
export const generateMetadata = async ({ params }: LP) => meta((await params).locale, '/software', ui.software, T('Tyre Pulse, EasyVoiceQuote, LoadPulse and ANUM360 OS, plus custom software.', 'Tyre Pulse وEasyVoiceQuote وLoadPulse وANUM360 OS وبرمجيات مخصصة.'));
export default async function Page({ params }: LP) { return <SoftwareView locale={(await params).locale} />; }

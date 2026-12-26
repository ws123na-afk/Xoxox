import { FacebookLogo, InstagramLogo, LinkedinLogo, SnapchatLogo, TiktokLogo, WhatsappLogo, XLogo, YoutubeLogo } from '@phosphor-icons/react/dist/ssr';
import { company } from '@/content/site';
import { whatsappLink } from '@/content/assistant';
import { social, type Social } from '@/content/social';
import { T, tr, type Locale } from '@/lib/i18n';
const icon: Record<Social, typeof XLogo> = { linkedin: LinkedinLogo, instagram: InstagramLogo, facebook: FacebookLogo, x: XLogo, tiktok: TiktokLogo, youtube: YoutubeLogo, snapchat: SnapchatLogo };
/** WhatsApp first, from the company number, then the company's own profiles. A network is shown only once the owners add its link. */
export function SocialLinks({ locale, className = '' }: { locale: Locale; className?: string }) {
  const wa = whatsappLink(company.whatsapp, tr(T('Hello OMNEX', 'مرحباً OMNEX'), locale));
  if (!social.length && !wa) return null;
  const cls = 'grid size-11 place-items-center text-soft transition-colors hover:text-accent-text focus-visible:text-accent-text';
  return <ul className={`-ms-2.5 flex flex-wrap items-center ${className}`}>
    {wa && <li><a className="inline-flex min-h-11 items-center gap-2 px-2.5 font-semibold text-accent-text underline-offset-4 hover:underline focus-visible:underline" href={wa} rel="noopener" aria-label={tr(T('WhatsApp: message OMNEX', 'واتساب: راسل OMNEX'), locale)}><WhatsappLogo size={28} weight="fill" aria-hidden />{tr(T('WhatsApp', 'واتساب'), locale)}</a></li>}
    {social.map(({ id, t, url }) => { const I = icon[id]; return <li key={id}><a className={cls} href={url} rel="me noopener" aria-label={`OMNEX ${tr(t, locale)}`}><I size={24} aria-hidden /></a></li>; })}
  </ul>;
}

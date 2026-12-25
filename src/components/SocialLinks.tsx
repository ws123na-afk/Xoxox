import { FacebookLogo, InstagramLogo, LinkedinLogo, SnapchatLogo, TiktokLogo, XLogo, YoutubeLogo } from '@phosphor-icons/react/dist/ssr';
import { social, type Social } from '@/content/social';
import { tr, type Locale } from '@/lib/i18n';
const icon: Record<Social, typeof XLogo> = { linkedin: LinkedinLogo, instagram: InstagramLogo, facebook: FacebookLogo, x: XLogo, tiktok: TiktokLogo, youtube: YoutubeLogo, snapchat: SnapchatLogo };
/** The company's own profiles. Nothing is shown until the owners add their links. */
export function SocialLinks({ locale, className = '' }: { locale: Locale; className?: string }) {
  if (!social.length) return null;
  return <ul className={`-ms-2.5 flex flex-wrap ${className}`}>{social.map(({ id, t, url }) => { const I = icon[id]; return <li key={id}><a className="grid size-11 place-items-center text-soft hover:text-accent-text" href={url} rel="me noopener" aria-label={`OMNEX ${tr(t, locale)}`}><I size={24} aria-hidden /></a></li>; })}</ul>;
}

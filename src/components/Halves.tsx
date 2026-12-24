import { areas } from '@/content/services';
import { tr, type Locale } from '@/lib/i18n';
import { FigureArt } from './Figures';
import { Scrub } from './Scrub';

/** The two sides of the company as the two halves of the logo. They close as the visitor scrolls. */
export function Halves({ locale }: { locale: Locale }) {
  const [parts, , systems] = areas;
  return <Scrub className="halves" end={0.12}><div className="half half-a night"><i aria-hidden style={{ backgroundImage: `url(/${parts.photo}.webp)` }} /><h2>{tr(parts.t, locale)}</h2></div>
    <div className="half half-b night"><FigureArt id="code" className="half-art" /><h2>{tr(systems.t, locale)}</h2></div></Scrub>;
}

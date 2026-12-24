import type { CSSProperties } from 'react';
/** The OMNEX logo: "B. Convergence X" from the owners' own design board. Two chevrons meet to form an X, then the name arrives.
 *  Letters are outlines of Sora Bold, so no extra font is downloaded. Colours are the --logo tokens in globals.css.
 *  The icon alone is src/app/icon.svg and src/app/apple-icon.png. The entrance plays once per page load and never with reduced motion. */
const letters: [number, string][] = [
  [0, 'M432 -19Q333 -19 260 16Q186 50 138 106Q90 163 66 229Q43 295 43 356V378Q43 446 68 512Q92 579 141 633Q190 687 263 720Q336 752 432 752Q528 752 601 720Q674 687 723 633Q772 579 797 512Q822 446 822 378V356Q822 295 798 229Q774 163 726 106Q678 50 604 16Q531 -19 432 -19ZM432 134Q484 134 526 152Q567 170 596 202Q626 234 641 276Q656 318 656 366Q656 417 640 460Q625 502 596 534Q566 565 525 582Q484 599 432 599Q380 599 339 582Q298 565 268 534Q239 502 224 460Q209 417 209 366Q209 318 224 276Q239 234 268 202Q298 170 339 152Q380 134 432 134Z'],
  [939, 'M82 0V730H308L475 320H494L659 730H889V0H727V623L750 621L557 148H401L207 621L232 623V0Z'],
  [1985, 'M82 0V730H351L626 133H660L640 115V730H794V0H523L248 597H214L234 615V0Z'],
  [2936, 'M82 0V730H242V0ZM222 0V136H541V0ZM222 303V439H518V303ZM222 594V730H534V594Z'],
  [3605, 'M9 0 258 389 260 372 30 730H210L352 502H375L515 730H690L459 370L456 386L713 0H532L366 258H342L184 0Z'],
];
const Chevrons = () => <>
  <polyline className="logo-chev" style={{ '--dx': '-60px' } as CSSProperties} points="4,18 36,60 4,102" stroke="var(--logo-start)" strokeWidth="20" />
  <polyline className="logo-chev" style={{ '--dx': '60px', animationDelay: '.1s' } as CSSProperties} points="116,18 84,60 116,102" stroke="var(--logo-end)" strokeWidth="20" />
  <polygon className="logo-pop" points="60,52 68,60 60,68 52,60" fill="var(--logo-core)" />
</>;
export function Wordmark({ sub }: { sub?: boolean }) {
  return (
    <span dir="ltr" className="logo inline-block">
      <svg viewBox="-6 6 440 108" role="img" aria-label="OMNEX" fill="none" className="logo-art">
        <Chevrons />
        <g transform="translate(155 83.4) scale(.064 -.064)">{letters.map(([x, d], i) => <g key={x} transform={`translate(${x} 0)`}><path className="logo-letter" style={{ animationDelay: `${(0.5 + i * 0.07).toFixed(2)}s` }} d={d} fill={'var(--logo-ink)'} /></g>)}</g>
      </svg>
      {sub && <span className="logo-sub">GULF SOLUTIONS F.Z.C</span>}
    </span>
  );
}

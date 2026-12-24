'use client';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr';
import { inArea } from '@/content/services';
import { T, type Locale } from '@/lib/i18n';
import { Rise } from './Rise';
import { useMedia, useReduced } from './hooks';

const open = { h: T('We find parts. We build software.', 'نوفّر القطع. ونطوّر البرمجيات.'), p: T('Send a part number, a VIN or a short brief. You get a written quotation before you pay anything.', 'أرسل رقم قطعة أو رقم هيكل أو وصفاً موجزاً. يصلك عرض سعر مكتوب قبل أن تدفع أي شيء.'),
  field: T('Part number or VIN', 'رقم القطعة أو الهيكل'), go: T('Get a quote', 'احصل على عرض سعر'), other: T('Start a technology or design project', 'ابدأ مشروعاً تقنياً أو تصميمياً') };
const chapters = [
  { image: 'turbo', tab: T('Vehicle parts', 'قطع المركبات'), h: T('New vehicle parts, checked against your VIN.', 'قطع مركبات جديدة نطابقها مع رقم الهيكل.'), p: T('We quote the grades we can source, genuine, OEM or aftermarket, side by side and priced separately.', 'نسعّر لك الدرجات التي يمكننا توفيرها، أصلية أو OEM أو بديلة، جنباً إلى جنب ولكل منها سعرها.'), a: T('Find a part', 'ابحث عن قطعة'), to: 'parts' },
  { image: 'gear', tab: T('Heavy equipment parts', 'قطع المعدات الثقيلة'), h: T('Heavy equipment parts, matched to the data plate.', 'قطع معدات ثقيلة مطابقة للوحة البيانات.'), p: T('From earthmovers to concrete pumps. No part number? Send a photo of the plate.', 'من معدات الحفر إلى مضخات الخرسانة. لا تملك رقم القطعة؟ أرسل صورة اللوحة.'), a: T('See equipment parts', 'اطّلع على قطع المعدات'), to: 'services/heavy-machinery-spare-parts' },
  { image: 'gps', tab: T('Electronic devices', 'الأجهزة الإلكترونية'), h: T('Electronic devices, priced by quantity.', 'أجهزة إلكترونية يُحدَّد سعرها حسب الكمية.'), p: T('Specialist devices for workshops, sites and resellers. Send the model number and the quantity.', 'أجهزة متخصصة للورش والمواقع والموزّعين. أرسل رقم الموديل والكمية.'), a: T('See electronic devices', 'اطّلع على الأجهزة'), to: 'services/electronic-devices' },
  { image: null, tab: T('Technology and design', 'التقنية والتصميم'), h: T('Software, AI and design for your company.', 'برمجيات وذكاء اصطناعي وتصميم لشركتك.'), p: T('Tell us what slows you down. You get the scope, the price and the milestones in writing before work begins.', 'أخبرنا بما يبطئ عملك. يصلك النطاق والسعر والمراحل كتابياً قبل بدء العمل.'), a: T('Find where to start', 'اعرف من أين تبدأ'), to: 'services/it-consultancy#advisor' },
] as const;
/** The -m files are the part of the photograph a narrow screen shows, at the same height. */
const pic = (n: string) => ({ '--pic': `url(/${n}.webp)`, '--pic-m': `url(/${n}-m.webp)` }) as CSSProperties;
const ease = (x: number) => { const t = Math.min(Math.max(x, 0), 1); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** The two arrows of the logo (Mark.tsx) as one outline, joined by a line without width. `t` widens them from the logo to the whole screen; `gap` holds them apart while they arrive. */
function arrows(w: number, h: number, t: number, gap: number, rtl: boolean) {
  const wide = w > 900, small = !wide && h < 720; const cx = w * (wide ? (rtl ? 0.26 : 0.74) : 0.5), cy = h * (wide ? 0.5 : small ? 0.735 : 0.715), k = (wide ? Math.min(h * 0.68, w * 0.42) : Math.min(w * 0.8, h * (small ? 0.3 : 0.36))) / 120;
  const mid = mix(cx, w / 2, t); const side = (d: 1 | -1) => {
    const p = (x: number, y: number, ex: number, ey: number) => `${mix(cx + d * ((x - 60) * k - gap), ex, t).toFixed(1)}px ${mix(cy + (y - 60) * k, ey, t).toFixed(1)}px`;
    const edge = d > 0 ? -w * 0.1 : w * 1.1, c = mid + d;
    return { o0: p(11.95, 11.94, c, -h * 0.05), o1: p(48.57, 60, c, h / 2), o2: p(11.95, 108.06, c, h * 1.05), i0: p(-3.95, 24.06, edge, -h * 0.05), i1: p(23.43, 60, edge, h / 2), i2: p(-3.95, 95.94, edge, h * 1.05) };
  };
  const a = side(1), b = side(-1); return { clip: `polygon(${[a.i0, a.i1, a.i2, a.o2, a.o1, b.o1, b.o2, b.i2, b.i1, b.i0, b.o0, b.o1, a.o1, a.o0].join(',')})`, cx, cy, k };
}

/** The opening of the home page. The logo's arrows are windows onto a photograph; scrolling widens them until it fills the screen, then each chapter wipes in along the edge of an arrow.
 *  Without script, with reduced motion or on a very short screen it is five ordinary stacked panels with the same words and links. */
export function Film({ locale: l }: { locale: Locale }) {
  const root = useRef<HTMLElement>(null); const reduced = useReduced(); const tall = useMedia('(min-height: 500px)'); const rtl = l === 'ar';
  const [live, setLive] = useState(false); const [at, setAt] = useState(0); const [tone, setTone] = useState<'light' | 'dark' | 'blue'>('light');
  useEffect(() => setLive(!reduced && tall), [reduced, tall]);
  useEffect(() => { dispatchEvent(new CustomEvent('omnex:film', { detail: tone })); }, [tone]);
  useLayoutEffect(() => { // before the first paint of the live layout, or all panels flash on top of each other
    const el = root.current; if (!live || !el) return; gsap.registerPlugin(ScrollTrigger);
    const shots = [...el.querySelectorAll<HTMLElement>('.film-shot')], words = [...el.querySelectorAll<HTMLElement>('.film-words')], core = el.querySelector<HTMLElement>('.film-core')!; const o = { v: 0, gap: 1 };
    const draw = () => {
      const v = o.v; setAt(Math.round(Math.max(v - 0.2, 0))); setTone(v > 3.75 ? 'blue' : v > 0.38 ? 'dark' : 'light');
      el.style.setProperty('--wash', String(ease((v - 0.28) / 0.14))); el.style.setProperty('--join', String(ease((v - 3.5) / 0.45)));
      shots.forEach((n, i) => {
        const t = ease((v - i - (i ? 0.4 : 0.12)) / (i ? 0.6 : 0.55)); n.style.visibility = (t > 0 || i === 0) && ease((v - i - 1.4) / 0.6) < 1 ? 'visible' : 'hidden';
        if (i === 0) {
          const w = el.clientWidth, h = innerHeight, x = arrows(w, h, t, o.gap * w * 0.16, rtl), c = x.k * 9.5 * (1 - o.gap) * Math.max(1 - t * 4, 0); n.style.clipPath = t === 1 ? 'none' : x.clip; n.style.setProperty('--shade', String(ease((v - 0.28) / 0.24)));
          n.style.opacity = String(Math.min((1 - o.gap) * 3, 1)); core.style.cssText = `width:${c}px;height:${c}px;transform:translate(${x.cx - c / 2}px,${x.cy - c / 2}px) rotate(45deg)`;
        } else { const e = 125 - t * 125, m = (x: number) => `${rtl ? 100 - x : x}%`; n.style.clipPath = t === 1 ? 'none' : `polygon(${m(e)} 0,${m(125)} 0,${m(125)} 100%,${m(e)} 100%,${m(e - 25)} 50%)`; }
        const pic = n.querySelector<HTMLElement>('.film-pic'); if (pic) pic.style.scale = String(1.12 - 0.12 * ease((v - i - 0.1) / 1.3));
      });
      words.forEach((n, i) => { const d = v - i; const k = Math.min(Math.max(((!i ? 0.3 : d > 0 ? 0.44 : 0.36) - Math.abs(d)) / 0.16, 0), 1); n.style.opacity = String(k); n.style.setProperty('--in', String(d > 0 ? 1 : k)); n.style.translate = `0 ${d > 0 ? d * -110 : 0}px`; n.style.pointerEvents = k > 0.5 ? '' : 'none'; });
    };
    const tw = gsap.to(o, { v: 4, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5 } }); const enter = gsap.to(o, { gap: 0, duration: 1.1, ease: 'expo.out', onUpdate: draw }); draw(); addEventListener('resize', draw);
    // a link reached with the keyboard brings its chapter with it
    let last = 0; const focus = (e: FocusEvent) => { const n = e.target as Element, i = words.findIndex((x) => x.contains(n)); if (i < 0 || !n.matches(':focus-visible')) return;
      const top = el.getBoundingClientRect().top + scrollY, span = el.offsetHeight - innerHeight; if (i !== last || Math.abs(((scrollY - top) / span) * 4 - i) > 0.25) scrollTo({ top: top + (span * i) / 4 }); last = i; };
    el.addEventListener('focusin', focus);
    return () => { removeEventListener('resize', draw); el.removeEventListener('focusin', focus); setTone('light'); setAt(0); el.style.removeProperty('--join'); el.style.removeProperty('--wash'); core.style.cssText = ''; el.querySelectorAll<HTMLElement>('.film-pic').forEach((n) => n.style.removeProperty('scale')); enter.kill(); tw.scrollTrigger?.kill(); tw.kill(); [...shots, ...words].forEach((n) => ['visibility', 'clip-path', 'opacity', 'translate', 'pointer-events', '--in', '--shade'].forEach((k) => n.style.removeProperty(k))); };
  }, [live, rtl]);
  const go = (i: number) => { const el = root.current; if (!el) return; const top = el.getBoundingClientRect().top + scrollY; scrollTo({ top: top + ((el.offsetHeight - innerHeight) * i) / 4 }); };
  return <section ref={root} className="film" data-live={live || undefined} aria-label="OMNEX">
    <link rel="preload" as="image" href="/turbo-m.webp" media="(max-width: 900px) and (min-height: 500px)" fetchPriority="high" /><link rel="preload" as="image" href="/turbo.webp" media="(min-width: 901px)" fetchPriority="high" />
    <div className="film-pin">
      <div aria-hidden className="film-x"><div className="film-pic" style={pic('turbo')} /></div>
      {chapters.map((c, i) => <div key={c.to} aria-hidden className={`film-shot ${c.image ? '' : 'film-plain'}`} style={{ '--n': i + 2 } as CSSProperties}>{c.image ? <div className="film-pic" style={pic(c.image)} /> : <svg viewBox="-6 6 132 108" fill="none" strokeWidth="20" className="film-mark"><polygon className="mk-c" points="60,52 68,60 60,68 52,60" fill="#fff" /><polyline className="mk-l" points="4,18 36,60 4,102" stroke="#fff" /><polyline className="mk-r" points="116,18 84,60 116,102" stroke="#0b192f" /></svg>}</div>)}
      <div aria-hidden className="film-core" />
      <div className="film-words film-open" style={{ '--n': 1 } as CSSProperties}><div className="shell"><div className="film-copy">
        <h1><Rise lines>{open.h[l]}</Rise></h1><p>{open.p[l]}</p>
        <form action={`/${l}/quote`} className="lookup"><MagnifyingGlass size={22} aria-hidden /><input name="kind" type="hidden" value="parts" /><input name="number" dir="auto" maxLength={60} aria-label={open.field[l]} placeholder={open.field[l]} /><button>{open.go[l]}</button></form>
        <Link className="film-alt" href={`/${l}/quote?activity=it-consultancy`}>{open.other[l]}</Link>
      </div></div></div>
      {chapters.map((c, i) => <div key={c.to} className={`film-words night ${c.image ? '' : 'film-plain-words'}`} style={{ '--n': i + 2 } as CSSProperties}><div className="shell"><div className="film-copy"><h2><Rise>{c.h[l]}</Rise></h2><p>{c.p[l]}</p>{!c.image && <ul className="film-list">{inArea('systems').map((x, n) => <li key={x.slug} style={{ '--i': n } as CSSProperties}><Link href={`/${l}/services/${x.slug}`}>{x.t[l]}</Link></li>)}</ul>}<Link className="route" href={`/${l}/${c.to}`}>{c.a[l]}</Link></div></div></div>)}
      <div className={`film-nav shell ${tone !== 'light' ? 'night' : ''} ${tone === 'blue' ? 'film-nav-blue' : ''}`} role="group" aria-label={T('What we supply', 'ما نقدمه')[l]}>{chapters.map((c, i) => <button key={c.to} type="button" aria-pressed={at === i + 1} onClick={() => go(i + 1)}><span>{c.tab[l]}</span></button>)}</div>
    </div>
  </section>;
}

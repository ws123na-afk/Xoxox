'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { ui } from '@/content/site';
import { areas, inArea, photos } from '@/content/services';
import { T, tr, type Locale } from '@/lib/i18n';
import { keepInView, keyboardInside } from './hooks';

const h = T('What do you need today?', 'ماذا تحتاج اليوم؟');

/** The opening of the services page: four panels that fit into each other like the logo's arrows. One is always open. Only a real mouse movement counts, so a page that scrolls under a resting mouse changes nothing, and never while the keyboard is in use inside the open panel. Pointing, tapping or reaching a panel with the keyboard opens it, and pointing at a service changes the picture to that service. Every link is in the page from the start. */
export function ServiceGate({ locale }: { locale: Locale }) {
  const [on, set] = useState(0); const [slug, pick] = useState<string | null>(null);
  const open = (i: number) => { if (i !== on) { set(i); pick(null); } };
  useEffect(() => { // links such as /services#systems open that panel, also when the visitor is already here
    const go = (hash: string) => { const i = areas.findIndex((a) => `#${a.id}` === hash); if (i >= 0) { set(i); pick(null); } };
    go(location.hash); const change = () => go(location.hash); const click = (e: MouseEvent) => { const a = (e.target as Element).closest?.('a'); if (a && a.pathname === location.pathname && a.hash) go(a.hash); };
    addEventListener('hashchange', change); document.addEventListener('click', click); return () => { removeEventListener('hashchange', change); document.removeEventListener('click', click); };
  }, []);
  const root = useRef<HTMLElement>(null); const moved = useRef(false);
  useEffect(() => { if (!moved.current) { moved.current = true; return; } return keepInView(document.getElementById(areas[on].id), '(max-width:899px)', 560); }, [on]); // a panel that closes above must not push the open one off the screen
  const picture = (name?: string) => name ? <i key={name} className="gate-photo" style={{ backgroundImage: `url(/${name}.webp)` }} /> : <i className="gate-world" />;
  return <header ref={root} className="gate night"><noscript><style>{'.gate>ol{display:block!important;height:auto!important}.gate>ol>li{position:relative!important;transform:none!important;clip-path:none!important}.gate-in{position:relative!important;padding-block:130px 40px!important}.gate-more,.gate-full{visibility:visible!important;opacity:1!important;grid-template-rows:1fr!important}.gate-short{display:none!important}'}</style></noscript>
    <h1 className="mega gate-h">{tr(h, locale)}</h1>
    <ol>{areas.map((a, i) => { const list = inArea(a.id); return <li key={a.id} id={a.id} data-id={a.id} data-on={i === on || undefined} style={{ '--i': i, '--x': i <= on ? i : `calc(1/var(--shut) - ${areas.length - i})` } as CSSProperties} onPointerMove={(e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && !keyboardInside(root.current?.querySelector('.gate>ol>li[data-on]'))) open(i); }}>
      <div className="gate-pic" aria-hidden>{picture((i === on && slug && photos[slug]) || a.photo)}</div>
      <div className="gate-in"><h2><button type="button" aria-expanded={i === on} aria-controls={`gate-${a.id}`} onClick={() => open(i)} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) open(i); }}><span className="gate-full">{tr(a.t, locale)}</span><span className="gate-short">{tr(a.short, locale)}</span></button></h2>
        <div id={`gate-${a.id}`} className="gate-more"><div><p>{tr(a.p, locale)}</p><ul data-many={list.length > 3 || undefined} onPointerLeave={() => pick(null)}>{list.map((s) => <li key={s.slug}><Link href={`/${locale}/services/${s.slug}`} onPointerEnter={(e) => { if (e.pointerType === 'mouse') pick(s.slug); }} onFocus={() => pick(s.slug)}><span>{tr(s.t, locale)}{!s.open && <small>{tr(ui.later, locale)}</small>}</span><ArrowRight size={20} className="rtl:-scale-x-100" aria-hidden /></Link></li>)}</ul></div></div></div></li>; })}</ol></header>;
}

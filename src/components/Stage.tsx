'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { home } from '@/content/site';
import { tr, type Locale } from '@/lib/i18n';
import { hasWebGL, useInView, useLight, useReduced } from './hooks';
import { NumberSearch } from './NumberSearch';
import { Mark } from './Mark';

const LogoScene = dynamic(() => import('./three/LogoScene'), { ssr: false });

export function Stage({ locale }: { locale: Locale }) {
  const wrap = useRef<HTMLElement>(null); const progress = useRef(0); const near = useInView(wrap, '0px');
  const reduced = useReduced(); const light = useLight(); const [gl, setGl] = useState(false); const [ready, setReady] = useState(false);
  useEffect(() => { // let the headline paint before the 3D bundle is requested
    if (reduced || !hasWebGL()) return; const id = setTimeout(() => setGl(true), 60); return () => clearTimeout(id);
  }, [reduced]);
  useEffect(() => {
    if (reduced || !wrap.current) return; gsap.registerPlugin(ScrollTrigger);
    const panels = gsap.utils.toArray<HTMLElement>('.stage-panel', wrap.current);
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: wrap.current, start: 'top top', end: 'bottom bottom', scrub: 0.4, onUpdate: (s) => { progress.current = s.progress * 0.86; } } });
    panels.forEach((p, i) => {
      const inner = p.firstElementChild!;
      if (i > 0) tl.fromTo(p, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.22 }, i - 0.3).fromTo(inner, { y: 70 }, { y: 0, duration: 0.3, ease: 'power2.out' }, i - 0.3);
      if (i < panels.length - 1) tl.to(p, { autoAlpha: 0, duration: 0.22 }, i + 0.38).to(inner, { y: -70, duration: 0.25, ease: 'power2.in' }, i + 0.36);
    });
    tl.to({}, { duration: 0.35 }, panels.length - 1);
    return () => { tl.scrollTrigger?.kill(); tl.kill(); gsap.set(panels, { clearProps: 'all' }); };
  }, [reduced, locale]);
  return (
    <section ref={wrap} className="stage relative" aria-label="OMNEX">
      <div className="stage-pin">
        <div className="absolute inset-0">
          {gl && <LogoScene progress={progress} active={near} light={light} rtl={locale === 'ar'} onReady={() => setReady(true)} />}
          <div aria-hidden className={`absolute inset-x-0 top-[6svh] grid place-items-center transition-opacity duration-300 md:inset-y-0 md:start-auto md:end-0 md:top-0 md:w-[52%] ${ready ? 'opacity-0' : 'opacity-100'}`}><Mark size={260} className="max-w-[56vw]" /></div>
        </div>
        <div className="stage-panel min-h-[calc(100svh-65px)]"><div className="shell pt-[38svh] pb-8 md:pt-0">
          <h1 className="mega max-w-[14ch]"><span className="mask-line"><span>{tr(home.h1, locale)}</span></span></h1>
          <p className="mt-6 hidden max-w-[46ch] text-[20px] text-soft sm:block">{tr(home.body, locale)}</p>
          <div className="mt-6 md:mt-9"><NumberSearch locale={locale} id="hero-number" /></div>
          <p className="mt-4 text-soft">{tr(home.noNumber, locale)} <Link className="font-semibold text-accent-text underline underline-offset-4" href={`/${locale}/quote`}>{tr(home.sendPhoto, locale)}</Link></p>
        </div></div>
        {home.stages.map((s) => (
          <div className="stage-panel" key={s.href}><div className="shell md:pt-0 motion-safe:pt-[40svh] motion-safe:md:pt-0">
            <h2 className="big">{tr(s.t, locale)}</h2>
            <p className="mt-5 max-w-[38ch] text-[18px] text-soft md:text-[20px]">{tr(s.p, locale)}</p>
            <Link href={`/${locale}${s.href}`} className="btn btn-sec mt-8">{tr(s.a, locale)}</Link>
          </div></div>
        ))}
      </div>
    </section>
  );
}

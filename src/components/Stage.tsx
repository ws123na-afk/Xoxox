'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { home, ui } from '@/content/site';
import { tr, type Locale } from '@/lib/i18n';
import { hasWebGL, useInView, useReduced } from './hooks';
import { MixerDrawing } from './Blueprint';

const MixerScene = dynamic(() => import('./three/MixerScene'), { ssr: false });

export function Stage({ locale }: { locale: Locale }) {
  const wrap = useRef<HTMLElement>(null); const progress = useRef(0); const near = useInView(wrap, '200px');
  const reduced = useReduced(); const [gl, setGl] = useState(false); const [ready, setReady] = useState(false);
  useEffect(() => { // the 3D bundle loads only when the section is on its way in
    if (reduced || !hasWebGL()) return; if (near) setGl(true);
  }, [reduced, near]);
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
    return () => { tl.scrollTrigger?.kill(); tl.kill(); gsap.set([...panels, ...panels.map((p) => p.firstElementChild!)], { clearProps: 'all' }); };
  }, [reduced, locale]);
  return (
    <section ref={wrap} className="stage relative bg-surface" aria-label="OMNEX">
      <div className="stage-pin">
        <div className="absolute inset-0">
          {gl && <MixerScene progress={progress} active={near} rtl={locale === 'ar'} onReady={() => setReady(true)} />}
          <div aria-hidden className={`absolute inset-x-0 top-[6svh] grid place-items-center transition-opacity duration-300 md:inset-y-0 md:start-auto md:end-0 md:top-0 md:w-[52%] ${ready ? 'opacity-0' : 'opacity-100'}`}><MixerDrawing className="w-[80%]" /></div>
        </div>
        <div className="stage-panel motion-safe:min-h-svh"><div className="shell pt-[46svh] pb-8 md:pt-0">
          <h2 className="mega max-w-[9ch]">{tr(home.brandline, locale)}</h2><p className="mt-6 text-lg font-medium">{tr(ui.tagline, locale)}</p>
        </div></div>
        {home.stages.map((s) => (
          <div className="stage-panel" key={s.href}><div className="shell md:pt-0 motion-safe:pt-[40svh] motion-safe:md:pt-0">
            <h3 className="mega">{tr(s.t, locale)}</h3>
            <p className="mt-6 max-w-[38ch] text-lg text-soft md:text-xl">{tr(s.p, locale)}</p>
            <Link href={`/${locale}${s.href}`} className="btn btn-sec mt-8">{tr(s.a, locale)}</Link>
          </div></div>
        ))}
      </div>
    </section>
  );
}

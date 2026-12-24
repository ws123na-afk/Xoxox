'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { categories, makes } from '@/content/parts';
import { T, tr, type Locale } from '@/lib/i18n';

type Hit = { id: string; name: string; oem_number: string; manufacturer: string; grade: string; fits: string | null; spec: string | null };
const L = {
  h: T('Search by OEM number', 'ابحث برقم القطعة'), go: T('Search', 'بحث'), busy: T('Searching…', 'جارٍ البحث…'), min: T('Type at least 3 characters.', 'اكتب 3 أحرف على الأقل.'), none: T('is not in our published catalogue. That does not mean we cannot source it.', 'غير موجود في الكتالوج المنشور. هذا لا يعني أننا لا نستطيع توفيره.'),
  ask: T('Request this number', 'اطلب هذا الرقم'), fail: T('Search is not available right now. You can still send the number.', 'البحث غير متاح الآن. ما زال بإمكانك إرسال الرقم.'), fits: T('Fits', 'يناسب'), noprice: T('Price and availability are confirmed by quotation.', 'يُؤكد السعر والتوفر عبر عرض السعر.'),
  build: T('Browse by category', 'تصفح حسب الفئة'), find: T('Filter, for example bearing or hydraulic', 'تصفية، مثل رمان بلي أو هيدروليك'), parts: T('Typical parts', 'قطع شائعة'), needs: T('What we need from you', 'ما نحتاجه منك'), req: T('Request', 'اطلب'), empty: T('No category matches. Send us the part details and we will tell you if we can source it.', 'لا توجد فئة مطابقة. أرسل بيانات القطعة وسنخبرك إن كان بإمكاننا توريدها.'), num: T('Part number', 'رقم القطعة'), nm: T('Part', 'القطعة'), maker: T('Maker', 'الصانع'), grade: T('Grade', 'الدرجة'), type: T('Type', 'النوع'), truck: T('Cars and commercial vehicles', 'السيارات والمركبات التجارية'), machine: T('Heavy machinery', 'المعدات الثقيلة'), make: T('Make', 'الماركة'), cat: T('Category', 'الفئة'), all: T('All makes', 'كل الماركات'), send: T('Request a quotation', 'اطلب عرض سعر'),
  ask2: T('Makes you can ask us about:', 'ماركات يمكنك سؤالنا عنها:'),
  indep: T('Makers’ names show compatibility only. OMNEX is an independent supplier, not an authorised dealer.', 'أسماء المصنّعين لبيان التوافق فقط. أومنيكس مورّد مستقل وليس وكيلاً معتمداً.'),
};
/** The number box in the opening of the parts page. Results show in PartFinder below, from the ?q= in the address. */
export function PartSearch({ locale }: { locale: Locale }) {
  const router = useRouter(); const given = useSearchParams()?.get('q')?.slice(0, 60) ?? ''; const name = tr(L.h, locale);
  return <form role="search" action={`/${locale}/parts`} className="lookup !mt-0" onSubmit={(e) => { e.preventDefault(); router.push(`/${locale}/parts?q=${encodeURIComponent(String(new FormData(e.currentTarget).get('q')).trim())}#results`); }}>
    <input key={given} name="q" defaultValue={given} dir="auto" aria-label={name} placeholder={name} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={60} /><button>{tr(L.go, locale)}</button></form>;
}
/** Reads ?q= on its own, so the categories below it are in the page before any script runs. */
function Asked({ look }: { look: (s: string) => Promise<void> }) { const given = useSearchParams()?.get('q')?.slice(0, 60); useEffect(() => { if (given != null) void look(given); }, [given, look]); return null; }
export function PartFinder({ locale }: { locale: Locale }) {
  const t = (x: { en: string; ar: string }) => tr(x, locale); const [asked, setAsked] = useState(''); const [hits, setHits] = useState<Hit[] | null>(null); const [st, setSt] = useState<'idle' | 'busy' | 'min' | 'fail'>('idle');
  const [group, setGroup] = useState<'truck' | 'machine'>('truck'); const [make, setMake] = useState('');
  const [find, setFind] = useState('');
  const look = useCallback(async (raw: string) => {
    const s = raw.trim(); setHits(null); if (s.length < 3) return setSt('min'); setAsked(s); setSt('busy');
    if (process.env.NEXT_PUBLIC_PREVIEW) { setHits([]); return setSt('idle'); }
    try { const r = await fetch(`/api/search?q=${encodeURIComponent(s)}`); if (!r.ok) throw 0; setHits((await r.json()).items); setSt('idle'); } catch { setSt('fail'); }
  }, []);
  const f = find.trim().toLowerCase(); const list = categories.filter((c) => !f || `${c.t.en} ${c.items.en} ${c.t.ar} ${c.items.ar}`.toLowerCase().includes(f));
  const req = `/${locale}/quote?kind=parts&number=${encodeURIComponent(asked)}`;
  return (
    <div>
      <Suspense fallback={null}><Asked look={look} /></Suspense>
      <div id="results" aria-live="polite" className={` text-soft ${asked || st !== 'idle' ? 'pb-14' : ''}`}>
        {st === 'min' && t(L.min)}{st === 'busy' && t(L.busy)}
        {st === 'fail' && <p className="flex flex-wrap items-center gap-4">{t(L.fail)} <Link className="btn btn-sec" href={req}>{t(L.ask)}</Link></p>}
        {hits?.length === 0 && <p className="flex flex-wrap items-center gap-4"><span><bdi className="font-semibold text-ink">{asked}</bdi> {t(L.none)}</span><Link className="btn btn-pri" href={req}>{t(L.ask)}</Link></p>}
        {!!hits?.length && <><table className="tbl text-ink"><thead><tr>{[L.num, L.nm, L.maker, L.grade, L.fits].map((h) => <th key={h.en} scope="col">{t(h)}</th>)}<th><span className="sr-only">{t(L.ask)}</span></th></tr></thead><tbody>{hits.map((h) => <tr key={h.id}><td className="font-semibold tabular-nums"><bdi>{h.oem_number}</bdi></td><td>{h.name}{h.spec && <span className="block text-sm text-soft">{h.spec}</span>}</td><td data-l={t(L.maker)}>{h.manufacturer}</td><td data-l={t(L.grade)}>{h.grade}</td><td data-l={t(L.fits)}>{h.fits}</td><td><Link className="font-semibold text-accent-text underline underline-offset-4" href={`/${locale}/quote?kind=parts&number=${encodeURIComponent(h.oem_number)}&make=${encodeURIComponent(h.manufacturer)}`}>{t(L.ask)}</Link></td></tr>)}</tbody></table><p className="mt-3">{t(L.noprice)}</p></>}
      </div>
      <h2 className="big">{t(L.build)}</h2>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:flex lg:items-end">
        <div role="group" aria-label={t(L.type)} className="flex rounded-xl bg-surface p-1 sm:col-span-2">{(['truck', 'machine'] as const).map((g) => <button key={g} type="button" aria-pressed={!f && g === group} onClick={() => { setGroup(g); setMake(''); setFind(''); }} className={`min-h-11 flex-1 rounded px-4 py-1 text-base leading-tight lg:whitespace-nowrap ${!f && g === group ? 'bg-accent-fill font-semibold text-white' : 'text-soft hover:text-ink'}`}>{t(L[g])}</button>)}</div>
        <label className="field lg:min-w-48"><span className="sr-only">{t(L.make)}</span><select id="finder-make" value={make} onChange={(e) => setMake(e.target.value)}><option value="">{t(L.all)}</option>{makes[group].map((m) => <option key={m}>{m}</option>)}</select></label>
        <label className="field lg:flex-1"><span className="sr-only">{t(L.find)}</span><input id="finder-filter" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder={t(L.find)} /></label>
      </div>
      <table className="tbl mt-6"><thead><tr><th scope="col">{t(L.cat)}</th><th scope="col">{t(L.parts)}</th><th scope="col">{t(L.needs)}</th><th><span className="sr-only">{t(L.req)}</span></th></tr></thead>
        <tbody>{list.map((c) => <tr key={c.id} hidden={!f && c.group !== group}><td className="text-lg font-semibold md:whitespace-nowrap">{t(c.t)}</td><td className="text-soft">{t(c.items)}</td><td data-l={t(L.needs)}>{t(c.need)}</td><td className="md:text-end"><Link aria-label={`${t(L.req)}: ${t(c.t)}`} href={`/${locale}/quote?kind=parts&category=${c.id}${make && c.group === group ? `&make=${encodeURIComponent(make)}` : ''}`} className="inline-flex min-h-11 items-center font-semibold text-accent-text underline underline-offset-4 md:-mt-2.5">{t(L.req)}</Link></td></tr>)}</tbody></table>
      {!list.length && <p className="border-b border-line py-6 text-soft">{t(L.empty)}</p>}
      <p className="mt-8 max-w-[80ch] text-soft"><span className="font-semibold text-ink">{t(L.ask2)}</span> <bdi>{[...new Set([...makes.truck, ...makes.machine])].join(locale === 'ar' ? '، ' : ', ')}</bdi>.</p>
      <p className="mt-3 max-w-[70ch] text-sm text-soft">{t(L.indep)}</p>
    </div>
  );
}

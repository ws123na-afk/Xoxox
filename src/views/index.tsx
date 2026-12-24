import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { Check } from '@phosphor-icons/react/dist/ssr';
import { about, home, industries, products, ui, company } from '@/content/site';
import { serviceBySlug, services, activities, divisionById, kindFor, groups, type Figure } from '@/content/services';
import { legal, reviewed, draftNote } from '@/content/legal';
import { T, tr, type Locale } from '@/lib/i18n';
import type { Kind } from '@/lib/enquiry';
import { Showcase } from '@/components/Showcase';
import { Faq, FinalCta } from '@/components/Landing';
import { HowTracks } from '@/components/HowTracks';
import { ActivityBoard } from '@/components/ActivityBoard';
import { ActivityBands, ActivityRow, Siblings } from '@/components/ActivityBands';
import { FigureArt } from '@/components/Figures';
import { NumberSearch } from '@/components/NumberSearch';
import { Stage } from '@/components/Stage';
import { DivisionIndex } from '@/components/DivisionIndex';
import { TyreBoard } from '@/components/TyreBoard';
import { DataPlate, Grades, WhereNumber } from '@/components/WhereNumber';
import { Reveal } from '@/components/Motion';
import { Explorer } from '@/components/Explorer';
import { Blueprint } from '@/components/Blueprint';
import { GulfMap } from '@/components/GulfMap';
import { EnquiryForm } from '@/components/EnquiryForm';
import { PartFinder } from '@/components/PartFinder';
import { ContactLines } from '@/components/Footer';

type P = { locale: Locale };
/** The dark opening shared by every inner page. Give it a figure only when one drawing stands for the whole page. */
const Hero = ({ h, p, figure, crumbs, children }: { h: string; p?: string; figure?: Figure; crumbs?: ReactNode; children?: ReactNode }) => (
  <header className="night redraw pt-[68px] md:pt-[82px]"><div className={`shell grid items-center gap-x-16 gap-y-6 py-12 md:py-16 ${figure ? 'md:grid-cols-[1.35fr_1fr] lg:min-h-[600px]' : 'lg:min-h-[380px]'}`}>
    <div>{crumbs}<h1 className="mega max-w-[18ch]">{h}</h1>{p && <p className={`mt-6 text-xl text-soft ${figure ? 'max-w-[42ch]' : 'max-w-[60ch]'}`}>{p}</p>}{children && <div className="mt-8">{children}</div>}</div>
    {figure && <FigureArt id={figure} className="mx-auto w-full max-w-[220px] md:max-w-[420px]" />}</div></header>
);
const Section = ({ children, id }: { children: ReactNode; id?: string }) => <section id={id} className="shell py-16 md:py-24"><Reveal>{children}</Reveal></section>;
const Form = (p: { locale: Locale; fixed?: Kind; service?: string }) => <Suspense fallback={<div className="min-h-[600px] border border-line bg-surface" />}><EnquiryForm {...p} /></Suspense>;
const Night = ({ children }: { children: ReactNode }) => <section className="shell py-8"><div className="night rounded-3xl p-6 md:p-12"><Reveal>{children}</Reveal></div></section>;

const Closing = FinalCta;
const TyreDemo = ({ locale }: P) => <><h2 className="big max-w-[22ch]">{tr(home.tyreH, locale)}</h2><p className="mb-8 mt-4 max-w-[60ch] text-lg text-soft">{tr(home.tyreP, locale)}</p><TyreBoard locale={locale} /></>;
const gradesH = T('Genuine, OEM or aftermarket', 'أصلية أم OEM أم بديلة');

const Order = ({ locale }: P) => <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1.3fr_1fr]">
  <div><h2 className="big mb-8">{tr(home.orderH, locale)}</h2><ol className="border-t border-line-strong">{home.order.map((o, i) => <li key={o.t.en} className="flex gap-6 border-b border-line py-6"><span className="mid w-6 shrink-0 tabular-nums text-accent-text" aria-hidden>{i + 1}</span><div><h3 className="mid">{tr(o.t, locale)}</h3><p className="mt-1 max-w-[56ch] text-soft">{tr(o.p, locale)}</p></div></li>)}</ol></div>
  <div><h2 className="big mb-8">{tr(whereH, locale)}</h2><WhereNumber locale={locale} /><div className="mt-8"><DataPlate locale={locale} /></div></div></div>;

export function HomeView({ locale }: P) {
  return <>
    <Showcase locale={locale} />
    <section className="shell py-16 md:py-24"><ActivityBoard locale={locale} /></section>
    <section className="bg-surface"><div className="shell py-16 md:py-24"><Reveal><HowTracks locale={locale} /></Reveal></div></section>
    <div className="pt-8" />
    <Night><h2 className="sr-only">{tr(home.explodeH, locale)}</h2><Explorer locale={locale} /></Night>
    <Stage locale={locale} />
    <Section><TyreDemo locale={locale} /></Section>

    <Section><h2 className="big">{tr(home.mapH, locale)}</h2><p className="mb-10 mt-4 max-w-[60ch] text-lg text-soft">{tr(home.mapP, locale)}</p><GulfMap locale={locale} /></Section>
    <Section><Faq locale={locale} /></Section>
    <FinalCta locale={locale} />
  </>;
}
const whereH = T('Where to find the number', 'أين تجد الرقم');

export function DivisionsView({ locale }: P) { return <><Hero h={tr(home.divisionsH, locale)} p={tr(T('Ten activities in three groups. Each page lists what we do and what to send us.', 'عشرة أنشطة في ثلاث مجموعات. توضح كل صفحة ما نقدمه وما ترسله لنا.'), locale)} /><div className="shell pb-8 pt-8"><ActivityBands locale={locale} /></div>
  <section className="bg-surface"><div className="shell py-16 md:py-24"><h2 className="big mb-10">{tr(T('The divisions behind them', 'الأقسام التي تنفذها'), locale)}</h2><DivisionIndex locale={locale} /></div></section><div className="pt-16" /><Closing locale={locale} /></>; }

export function DivisionView({ locale, id }: P & { id: string }) {
  const d = divisionById(id)!; const own = services.filter((s) => s.division === id);
  const figure: Figure = id === 'technology' ? 'code' : own[0].figure; const tech = id === 'technology';
  return <><Hero h={tr(d.name, locale)} p={tr(d.p, locale)} figure={figure} />
    <div className="shell py-12 md:py-16">{own.length > 1 ? <ul>{own.map((s) => <ActivityRow key={s.slug} locale={locale} s={s} />)}</ul>
      : own.map((s) => <div key={s.slug} className="grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.4fr]"><div><h2 className="big">{tr(s.t, locale)}</h2><p className="mt-4 max-w-[42ch] text-lg text-soft">{tr(s.lead, locale)}</p><Link className="btn btn-pri mt-8" href={`/${locale}/services/${s.slug}`}>{tr(T('What to send us', 'ما ترسله لنا'), locale)}</Link></div><ul className="border-t border-line-strong">{s.does.map((x) => <li key={x.en} className="border-b border-line py-5 text-xl font-medium">{tr(x, locale)}</li>)}</ul></div>)}</div>
    {(id === 'automotive' || id === 'industrial') && <div className="shell pb-24"><Blueprint locale={locale} /></div>}{(id === 'technology' || id === 'connect') && <div className="shell pb-24"><TyreDemo locale={locale} /></div>}<Closing locale={locale} work={tech} /></>;
}

export function ServiceView({ locale, slug }: P & { slug: string }) {
  const s = serviceBySlug(slug)!; const d = divisionById(s.division)!; const physical = s.division === 'automotive' || s.division === 'industrial'; const g = groups.find((x) => x.id === s.group);
  return <>
    <Hero h={tr(s.t, locale)} p={tr(s.lead, locale)} figure={s.figure} crumbs={<nav aria-label={tr(ui.activities, locale)} className="mb-3 flex flex-wrap items-center gap-x-3 text-soft"><Link className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink" href={`/${locale}/divisions${g ? `#${g.id}` : ''}`}>{tr(g ? g.t : home.divisionsH, locale)}</Link><span aria-hidden>/</span><Link className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink" href={`/${locale}/divisions/${d.id}`}>{tr(d.name, locale)}</Link></nav>}>
      {physical ? <NumberSearch locale={locale} id="service-number" /> : <a href="#request" className="btn btn-pri">{tr(s.open ? ui.quote : ui.later, locale)}</a>}</Hero>
    <div className="shell grid gap-x-16 gap-y-12 py-16 lg:grid-cols-[1.5fr_1fr] md:py-24"><div><h2 className="big mb-8">{tr(T('What we do', 'ما نقدمه'), locale)}</h2><ul className="border-t border-line-strong">{s.does.map((x) => <li key={x.en} className="border-b border-line py-5 text-xl font-medium">{tr(x, locale)}</li>)}</ul>
        {s.note && <p className="mt-6 max-w-[64ch] text-soft">{tr(s.note, locale)}</p>}</div>
      <aside className="self-start rounded-2xl bg-surface p-6 md:p-8 lg:sticky lg:top-28"><h2 className="mid">{tr(T('What to send us', 'ما ترسله لنا'), locale)}</h2><ul className="mt-6 grid gap-4">{s.send.map((x) => <li key={x.en} className="flex gap-3"><Check size={20} weight="bold" className="mt-0.5 shrink-0 text-accent-text" aria-hidden />{tr(x, locale)}</li>)}</ul><a href="#request" className="btn btn-sec mt-8 w-full">{tr(s.open ? T('Start your request', 'ابدأ طلبك') : ui.later, locale)}</a></aside></div>
    {physical && <><Section><h2 className="big mb-6">{tr(gradesH, locale)}</h2><Grades locale={locale} /></Section><Night><Explorer locale={locale} /></Night></>}
    {slug === 'software-licensing-saas' && <Section><Products locale={locale} /></Section>}{slug === 'gps-tpms-iot' && <Section><TyreDemo locale={locale} /></Section>}
    <section id="request" className="shell scroll-mt-24 py-16 md:py-24"><h2 className="big mb-8">{tr(s.open ? ui.quote : ui.later, locale)}</h2><Form locale={locale} fixed={kindFor(s)} service={s.slug} /></section>
    <section className="shell pb-16 md:pb-24"><h2 className="big mb-8">{tr(T('Other activities', 'أنشطة أخرى'), locale)}</h2><Siblings locale={locale} of={s} /></section>
  </>;
}

export function PartsView({ locale }: P) {
  return <><Hero figure="heavy" h={tr(ui.parts, locale)} p={tr(T('Search a number, or find the category and see what we need to quote it.', 'ابحث برقم، أو اختر الفئة واعرف ما نحتاجه لتسعيرها.'), locale)} /><div className="shell py-16 md:py-20"><Suspense fallback={<div className="min-h-[900px]" />}><PartFinder locale={locale} /></Suspense></div>
    <section className="bg-surface"><div className="shell py-16 md:py-24"><Order locale={locale} /></div></section>
    <Section><h2 className="big mb-6">{tr(gradesH, locale)}</h2><Grades locale={locale} /></Section>
    <div className="shell pb-20"><h2 className="big mb-8">{tr(T('Point at the machine', 'أشر إلى المعدة'), locale)}</h2><Blueprint locale={locale} /></div>
    <Night><h2 className="big mb-6">{tr(home.explodeH, locale)}</h2><Explorer locale={locale} /></Night></>;
}
function Products({ locale }: P) {
  return <ul className="border-t border-line-strong">{products.map((p) => <li key={p.id} className="grid gap-x-16 gap-y-3 border-b border-line py-8 md:grid-cols-[1fr_1.6fr]"><div><h3 className="text-2xl lg:text-4xl"><bdi dir="ltr">{p.name}</bdi></h3><p className="mt-1 text-soft">{tr(p.k, locale)}</p></div><div><p className="max-w-[56ch] text-lg">{tr(p.p, locale)}</p><p className="mt-2 max-w-[56ch] text-soft">{tr(p.who, locale)}</p></div></li>)}</ul>;
}
export function SoftwareView({ locale }: P) {
  return <><Hero figure="saas" h={tr(T('Software that starts in the yard', 'برمجيات تبدأ من الساحة'), locale)} p={tr(T('Our own products, and a team that builds what they do not cover.', 'منتجاتنا الخاصة، وفريق يبني ما لا تغطيه.'), locale)}><Link href={`/${locale}/quote?kind=software`} className="btn btn-pri">{tr(T('Ask for a demonstration', 'اطلب عرضاً توضيحياً'), locale)}</Link></Hero>
    <Section><h2 className="big mb-8">{tr(T('Our products', 'منتجاتنا'), locale)}</h2><Products locale={locale} /></Section>
    <section className="bg-surface"><div className="shell py-16 md:py-24"><TyreDemo locale={locale} /></div></section><div className="shell py-16 md:py-24"><h2 className="big mb-6">{tr(T('Work we do for you', 'أعمال ننفذها لك'), locale)}</h2><ul className="border-t border-line-strong">{[...activities, ...services.filter((s) => !s.official)].filter((s) => s.division === 'technology').map((s) => <li key={s.slug}><Link className="grid gap-x-12 gap-y-1 border-b border-line py-6 hover:text-accent-text md:grid-cols-[1fr_1.4fr]" href={`/${locale}/services/${s.slug}`}><span className="mid font-semibold">{tr(s.t, locale)}</span><span className="text-soft">{tr(s.lead, locale)}</span></Link></li>)}</ul></div><Closing locale={locale} work /></>;
}
export function IndustriesView({ locale }: P) {
  return <><Hero h={tr(T('Who we work for', 'لمن نعمل'), locale)} p={tr(T('Find your line of work, then go straight to the activity that serves it.', 'اختر مجال عملك وانتقل مباشرة إلى النشاط الذي يخدمه.'), locale)} /><ul className="shell py-12 md:py-16">{industries.map((x) => <li key={x.t.en} className="grid gap-x-12 gap-y-3 border-b border-line py-8 last:border-0 md:grid-cols-2 lg:grid-cols-[1fr_1.2fr_1fr]"><h2 className="!text-2xl lg:!text-3xl">{tr(x.t, locale)}</h2><p className="max-w-[46ch] text-lg text-soft">{tr(x.p, locale)}</p><ul className="md:col-start-2 lg:col-start-3">{x.s.map((k) => { const v = serviceBySlug(k)!; return <li key={k}><Link className="inline-flex min-h-11 items-center font-semibold text-accent-text underline underline-offset-4" href={`/${locale}/services/${k}`}>{tr(v.t, locale)}</Link></li>; })}</ul></li>)}</ul><Closing locale={locale} /></>;
}
export function AboutView({ locale }: P) {
  return <><Hero h={tr(about.h, locale)} p={tr(about.p, locale)} /><dl className="shell py-12 md:py-16">{about.blocks.map((b) => <div key={b.t.en} className="grid gap-x-12 gap-y-2 border-b border-line py-8 last:border-0 md:grid-cols-[1fr_2fr]"><dt className="mid font-semibold">{tr(b.t, locale)}</dt><dd className="max-w-[60ch] text-xl text-soft">{tr(b.p, locale)}</dd></div>)}</dl>
    <section className="bg-surface"><div className="shell grid gap-x-12 gap-y-6 py-16 md:grid-cols-[1fr_2fr] md:py-20"><h2 className="big">{tr(about.rulesH, locale)}</h2><ol className="border-t border-line-strong">{about.rules.map((r) => <li key={r.en} className="border-b border-line py-6 text-lg">{tr(r, locale)}</li>)}</ol></div></section>
    <Section><h2 className="big mb-10">{tr(home.mapH, locale)}</h2><GulfMap locale={locale} /></Section></>;
}
export function PartnersView({ locale }: P) {
  const b = [
    { id: 'supplier', t: T('Supply through us', 'ورّد من خلالنا'), p: T('We ask every supplier for a trade licence, bank details in the company name, and proof of where genuine parts come from. One of us prepares the file and another verifies it.', 'نطلب من كل مورّد رخصة تجارية وحساباً بنكياً باسم الشركة وإثبات مصدر القطع الأصلية. يُعد أحدنا الملف ويتحقق منه آخر.') },
    { id: 'distributor', t: T('Represent or distribute', 'مثّل أو وزّع'), p: T('Manufacturers looking for Gulf representation and local companies that want to distribute both start here. Terms are written before any introduction.', 'للمصنّعين الباحثين عن تمثيل في الخليج والشركات المحلية الراغبة في التوزيع. تُكتب الشروط قبل أي تعريف.') },
  ] as const;
  return <><Hero figure="broker" h={tr(T('Work with us', 'اعمل معنا'), locale)}><div className="flex flex-wrap gap-3">{b.map((x) => <a key={x.id} href={`#${x.id}`} className="btn btn-sec">{tr(x.t, locale)}</a>)}</div></Hero>{b.map((x) => <section key={x.id} id={x.id} className="scroll-mt-24 border-t border-line"><div className="shell grid gap-10 py-12 md:py-20 lg:grid-cols-[1fr_1.4fr]"><div><h2 className="big">{tr(x.t, locale)}</h2><p className="mt-6 max-w-[46ch] text-lg text-soft">{tr(x.p, locale)}</p></div><Form locale={locale} fixed={x.id} /></div></section>)}</>;
}
export function QuoteView({ locale }: P) {
  return <div className="shell grid gap-12 pb-24 pt-32 lg:grid-cols-[1fr_1.5fr] md:pt-40"><div><h1 className="mega grad">{tr(ui.quote, locale)}</h1><p className="mt-6 max-w-[42ch] text-lg text-soft">{tr(T('Pick what you need, then tell us about it. For a part, the exact number gets the fastest answer, and a clear photo of the part and its data plate is the next best thing.', 'اختر ما تحتاجه ثم أخبرنا عنه. وللقطع، الرقم الدقيق يسرّع الرد، وإن لم يتوفر فأرسل صورة واضحة للقطعة ولوحة بياناتها.'), locale)}</p><div className="mt-8 hidden lg:block"><DataPlate locale={locale} /></div></div><Form locale={locale} /></div>;
}
export function ContactView({ locale }: P) {
  const has = company.email || company.phone || company.address;
  return <div className="shell grid gap-12 pb-24 pt-32 lg:grid-cols-[1fr_1.5fr] md:pt-40"><div><h1 className="mega grad">{tr(ui.contact, locale)}</h1><p className="mt-6 max-w-[42ch] text-lg text-soft">{tr(T('Write to us here and one of the founders will answer.', 'اكتب لنا هنا وسيرد عليك أحد المؤسسين.'), locale)}</p>{has && <div className="mt-8 text-lg"><ContactLines locale={locale} /></div>}
    <ul className="mt-10 border-t border-line-strong">{[[ui.quote, 'quote'], [T('Supply or represent', 'التوريد أو التمثيل'), 'partners']].map(([t, h]) => <li key={h as string} className="border-b border-line"><Link className="flex min-h-14 items-center text-lg font-semibold hover:text-accent-text" href={`/${locale}/${h as string}`}>{tr(t as { en: string; ar: string }, locale)}</Link></li>)}</ul></div><Form locale={locale} fixed="general" /></div>;
}
export function LegalView({ locale, id }: P & { id: keyof typeof legal }) {
  const d = legal[id]; return <article className="shell max-w-[860px]! pb-24 pt-32 md:pt-40"><h1 className="mega grad">{tr(d.t, locale)}</h1>{!reviewed && <p className="mt-8 border border-warn p-4 text-warn">{tr(draftNote, locale)}</p>}{d.s.map((s) => <section key={s.t.en} className="mt-12"><h2 className="mid">{tr(s.t, locale)}</h2><p className="mt-3 text-lg text-soft">{tr(s.p, locale)}</p></section>)}</article>;
}

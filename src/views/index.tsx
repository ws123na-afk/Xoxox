import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { about, home, industries, products, ui, company } from '@/content/site';
import { serviceBySlug, services, divisionById, type Service } from '@/content/services';
import { legal, reviewed, draftNote } from '@/content/legal';
import { T, tr, type Locale } from '@/lib/i18n';
import type { Kind } from '@/lib/enquiry';
import { Benefits, Faq, FinalCta, Hero, How, Problem, Proof, TaglineSection } from '@/components/Landing';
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
const Top = ({ h, p, children }: { h: string; p?: string; children?: ReactNode }) => (
  <header className="shell pb-10 pt-32 md:pb-12 md:pt-40"><h1 className="mega grad max-w-[680px]">{h}</h1>{p && <p className="mt-6 max-w-[60ch] text-lg text-soft md:text-xl">{p}</p>}{children}</header>
);
const Section = ({ children, id }: { children: ReactNode; id?: string }) => <section id={id} className="shell py-16 md:py-24"><Reveal>{children}</Reveal></section>;
export const kindFor = (s: Service): Kind => (s.division === 'technology' ? 'software' : s.division === 'connect' ? 'iot' : s.division === 'commerce' ? 'commerce' : s.division === 'global' ? 'brokerage' : 'parts');
const Form = (p: { locale: Locale; fixed?: Kind }) => <Suspense fallback={<div className="min-h-[600px] border border-line bg-surface" />}><EnquiryForm {...p} /></Suspense>;
const Night = ({ children }: { children: ReactNode }) => <section className="shell py-8"><div className="night rounded-3xl p-6 md:p-12"><Reveal>{children}</Reveal></div></section>;

const Closing = FinalCta;
const TyreDemo = ({ locale }: P) => <><h2 className="big max-w-[22ch]">{tr(home.tyreH, locale)}</h2><p className="mb-8 mt-4 max-w-[60ch] text-lg text-soft">{tr(home.tyreP, locale)}</p><TyreBoard locale={locale} /></>;
const gradesH = T('Genuine, OEM or aftermarket', 'أصلية أم OEM أم بديلة');

const Order = ({ locale }: P) => <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1.3fr_1fr]">
  <div><h2 className="big mb-8">{tr(home.orderH, locale)}</h2><ol className="grid gap-3">{home.order.map((o, i) => <li key={o.t.en} className="flex gap-4 rounded-2xl bg-bg p-6"><span className="mid tabular-nums text-accent-text" aria-hidden>{i + 1}</span><div><h3 className="mid">{tr(o.t, locale)}</h3><p className="mt-1 max-w-[56ch] text-soft">{tr(o.p, locale)}</p></div></li>)}</ol></div>
  <div><h2 className="big mb-8">{tr(whereH, locale)}</h2><WhereNumber locale={locale} /><div className="mt-8"><DataPlate locale={locale} /></div></div></div>;

export function HomeView({ locale }: P) {
  return <>
    <Hero locale={locale} />
    <section className="shell pb-16"><div className="night rounded-3xl p-4 md:p-8"><h2 className="sr-only">{tr(home.explodeH, locale)}</h2><Explorer locale={locale} /></div></section>
    <Section><Problem locale={locale} /></Section>
    <Section><Benefits locale={locale} /></Section>
    <TaglineSection locale={locale} />
    <Section><How locale={locale} /></Section>
    <Stage locale={locale} />
    <Section><h2 className="big mb-12 text-center">{tr(home.divisionsH, locale)}</h2><DivisionIndex locale={locale} /></Section>
    <Section><TyreDemo locale={locale} /></Section>
    <Section><Proof locale={locale} /></Section>
    <Section><h2 className="big">{tr(home.mapH, locale)}</h2><p className="mb-10 mt-4 max-w-[60ch] text-lg text-soft">{tr(home.mapP, locale)}</p><GulfMap locale={locale} /></Section>
    <Section><Faq locale={locale} /></Section>
    <FinalCta locale={locale} />
  </>;
}
const whereH = T('Where to find the number', 'أين تجد الرقم');

export function DivisionsView({ locale }: P) { return <><Top h={tr(home.divisionsH, locale)} /><div className="shell pb-24"><DivisionIndex locale={locale} /></div><Closing locale={locale} /></>; }

export function DivisionView({ locale, id }: P & { id: string }) {
  const d = divisionById(id)!; const own = services.filter((s) => s.division === id);
  return <><Top h={tr(d.name, locale)} p={tr(d.p, locale)} />
    <ul className="shell grid gap-4 pb-20">{own.map((s) => <li key={s.slug} className="grid gap-x-12 gap-y-4 rounded-3xl bg-surface p-6 md:grid-cols-[1fr_1.2fr] md:p-10">
      <div><h2 className="!text-2xl lg:!text-4xl"><Link className="hover:text-accent-text hover:underline hover:decoration-2 hover:underline-offset-6" href={`/${locale}/services/${s.slug}`}>{tr(s.t, locale)}</Link></h2><p className={`mt-2 ${s.open ? 'text-good' : 'text-warn'}`}>{tr(s.open ? ui.now : ui.later, locale)}</p></div>
      <div><p className="text-lg">{tr(s.lead, locale)}</p><ul className="mt-3 list-disc ps-6 text-soft">{s.does.map((x) => <li key={x.en}>{tr(x, locale)}</li>)}</ul></div></li>)}</ul>
    {(id === 'automotive' || id === 'industrial') && <div className="shell pb-24"><Blueprint locale={locale} /></div>}{(id === 'technology' || id === 'connect') && <div className="shell pb-24"><TyreDemo locale={locale} /></div>}<Closing locale={locale} /></>;
}

export function ServiceView({ locale, slug }: P & { slug: string }) {
  const s = serviceBySlug(slug)!; const d = divisionById(s.division)!; const physical = s.division === 'automotive' || s.division === 'industrial';
  return <>
    <header className="shell grid gap-x-16 gap-y-10 pb-16 pt-32 md:grid-cols-[1.3fr_1fr] md:pb-20 md:pt-40">
      <div><p className="mb-4 text-soft">{tr(ui.partOf, locale)} <Link className="text-ink underline underline-offset-4" href={`/${locale}/divisions/${d.id}`}>{tr(d.name, locale)}</Link></p><h1 className="mega grad">{tr(s.t, locale)}</h1><p className="mt-6 max-w-[46ch] text-xl text-soft">{tr(s.lead, locale)}</p>
        <a href="#request" className="btn btn-pri mt-8">{tr(s.open ? ui.quote : ui.later, locale)}</a></div>
      <div className="self-end"><h2 className="mid mb-3">{tr(T('What to send us', 'ما ترسله لنا'), locale)}</h2><ul className="border-t border-line-strong">{s.send.map((x) => <li key={x.en} className="border-b border-line py-3 text-lg">{tr(x, locale)}</li>)}</ul></div></header>
    <div className="bg-surface"><div className="shell grid gap-x-16 gap-y-6 py-12 md:grid-cols-[1fr_1.6fr] md:py-20"><h2 className="big">{tr(T('What we do', 'ما نقدمه'), locale)}</h2><div><ul className="border-t border-line-strong">{s.does.map((x) => <li key={x.en} className="border-b border-line py-3 text-lg">{tr(x, locale)}</li>)}</ul>
      {s.note && <p className="mt-6 max-w-[64ch] text-soft">{tr(s.note, locale)}</p>}</div></div></div>
    {physical && <><Section><h2 className="big mb-6">{tr(gradesH, locale)}</h2><Grades locale={locale} /></Section><Night><Explorer locale={locale} /></Night></>}
    {slug === 'software-licensing-saas' && <Section><Products locale={locale} /></Section>}{slug === 'gps-tpms-iot' && <Section><TyreDemo locale={locale} /></Section>}
    <section id="request" className="shell scroll-mt-24 py-16 md:py-24"><h2 className="big mb-8">{tr(s.open ? ui.quote : ui.later, locale)}</h2><Form locale={locale} fixed={kindFor(s)} /></section>
  </>;
}

export function PartsView({ locale }: P) {
  return <><Top h={tr(ui.parts, locale)} p={tr(T('Search a number, or find the category and see what we need to quote it.', 'ابحث برقم، أو اختر الفئة واعرف ما نحتاجه لتسعيرها.'), locale)} /><div className="shell pb-20"><Suspense fallback={<div className="min-h-[900px]" />}><PartFinder locale={locale} /></Suspense></div>
    <section className="bg-surface"><div className="shell py-16 md:py-24"><Order locale={locale} /></div></section>
    <Section><h2 className="big mb-6">{tr(gradesH, locale)}</h2><Grades locale={locale} /></Section>
    <div className="shell pb-20"><h2 className="big mb-8">{tr(T('Point at the machine', 'أشر إلى المعدة'), locale)}</h2><Blueprint locale={locale} /></div>
    <Night><h2 className="big mb-6">{tr(home.explodeH, locale)}</h2><Explorer locale={locale} /></Night></>;
}
function Products({ locale }: P) {
  return <ul className="grid gap-4 md:grid-cols-2">{products.map((p) => <li key={p.id} className="flex flex-col gap-6 rounded-3xl bg-surface p-6 md:p-8"><div><h2 className="text-2xl lg:text-4xl"><bdi dir="ltr">{p.name}</bdi></h2><p className="mt-1 text-soft">{tr(p.k, locale)}</p></div><div><p className="text-lg">{tr(p.p, locale)}</p><p className="mt-2 text-soft">{tr(p.who, locale)}</p></div></li>)}</ul>;
}
export function SoftwareView({ locale }: P) {
  return <><Top h={tr(T('Software that starts in the yard', 'برمجيات تبدأ من الساحة'), locale)} p={tr(T('Four products, and a team that builds what they do not cover.', 'أربعة منتجات، وفريق يبني ما لا تغطيه.'), locale)}><Link href={`/${locale}/quote?kind=software`} className="btn btn-pri mt-6">{tr(T('Ask for a demonstration', 'اطلب عرضاً توضيحياً'), locale)}</Link></Top>
    <div className="shell pb-16"><TyreDemo locale={locale} /></div>
    <Section><Products locale={locale} /></Section><div className="shell pb-24"><h2 className="big mb-6">{tr(T('Built to order', 'حسب الطلب'), locale)}</h2><ul className="border-t border-line-strong">{services.filter((s) => s.division === 'technology').map((s) => <li key={s.slug}><Link className="grid gap-x-12 gap-y-1 border-b border-line py-6 hover:text-accent-text md:grid-cols-[1fr_1.4fr]" href={`/${locale}/services/${s.slug}`}><span className="mid font-semibold">{tr(s.t, locale)}</span><span className="text-soft">{tr(s.lead, locale)}</span></Link></li>)}</ul></div></>;
}
export function IndustriesView({ locale }: P) {
  return <><Top h={tr(T('Who we work for', 'لمن نعمل'), locale)} /><ul className="shell grid gap-4 pb-20 md:grid-cols-2 lg:grid-cols-3">{industries.map((x) => <li key={x.t.en} className="flex flex-col gap-3 rounded-3xl bg-surface p-6 md:p-8"><h2 className="text-xl lg:text-3xl">{tr(x.t, locale)}</h2><p className="mb-4 text-soft">{tr(x.p, locale)}</p><ul className="mt-auto">{x.s.map((k) => { const v = serviceBySlug(k)!; return <li key={k}><Link className="inline-flex min-h-9 items-center font-semibold text-accent-text underline underline-offset-4" href={`/${locale}/services/${k}`}>{tr(v.t, locale)}</Link></li>; })}</ul></li>)}</ul><Closing locale={locale} /></>;
}
export function AboutView({ locale }: P) {
  return <><Top h={tr(about.h, locale)} p={tr(about.p, locale)} /><dl className="shell grid gap-4 pb-20 md:grid-cols-3">{about.blocks.map((b) => <div key={b.t.en} className="rounded-3xl bg-surface p-6 md:p-8"><dt className="mid font-semibold">{tr(b.t, locale)}</dt><dd className="mt-3 text-soft">{tr(b.p, locale)}</dd></div>)}</dl>
    <section className="bg-surface"><div className="shell grid gap-x-12 gap-y-6 py-16 md:grid-cols-[1fr_2fr] md:py-20"><h2 className="big">{tr(about.rulesH, locale)}</h2><ol className="border-t border-line-strong">{about.rules.map((r) => <li key={r.en} className="border-b border-line py-6 text-lg">{tr(r, locale)}</li>)}</ol></div></section>
    <Section><h2 className="big mb-10">{tr(home.mapH, locale)}</h2><GulfMap locale={locale} /></Section></>;
}
export function PartnersView({ locale }: P) {
  const b = [
    { id: 'supplier', t: T('Supply through us', 'ورّد من خلالنا'), p: T('We ask every supplier for a trade licence, bank details in the company name, and proof of where genuine parts come from. One of us prepares the file and another verifies it.', 'نطلب من كل مورّد رخصة تجارية وحساباً بنكياً باسم الشركة وإثبات مصدر القطع الأصلية. يُعد أحدنا الملف ويتحقق منه آخر.') },
    { id: 'distributor', t: T('Represent or distribute', 'مثّل أو وزّع'), p: T('Manufacturers looking for Gulf representation and local companies that want to distribute both start here. Terms are written before any introduction.', 'للمصنّعين الباحثين عن تمثيل في الخليج والشركات المحلية الراغبة في التوزيع. تُكتب الشروط قبل أي تعريف.') },
  ] as const;
  return <><Top h={tr(T('Work with us', 'اعمل معنا'), locale)} />{b.map((x) => <section key={x.id} id={x.id} className="scroll-mt-24 border-t border-line"><div className="shell grid gap-10 py-12 md:py-20 lg:grid-cols-[1fr_1.4fr]"><div><h2 className="big">{tr(x.t, locale)}</h2><p className="mt-6 max-w-[46ch] text-lg text-soft">{tr(x.p, locale)}</p></div><Form locale={locale} fixed={x.id} /></div></section>)}</>;
}
export function QuoteView({ locale }: P) {
  return <div className="shell grid gap-12 pb-24 pt-32 lg:grid-cols-[1fr_1.5fr] md:pt-40"><div><h1 className="mega grad">{tr(ui.quote, locale)}</h1><p className="mt-6 max-w-[42ch] text-lg text-soft">{tr(T('The exact number gets the fastest answer. If you do not have it, a clear photo of the part and the data plate is the next best thing.', 'الرقم الدقيق يحصل على أسرع رد. وإن لم يكن لديك، فصورة واضحة للقطعة ولوحة البيانات هي البديل الأفضل.'), locale)}</p><div className="mt-8 hidden lg:block"><DataPlate locale={locale} /></div></div><Form locale={locale} /></div>;
}
export function ContactView({ locale }: P) {
  const has = company.email || company.phone || company.address;
  return <div className="shell grid gap-12 pb-24 pt-32 lg:grid-cols-[1fr_1.5fr] md:pt-40"><div><h1 className="mega grad">{tr(ui.contact, locale)}</h1><p className="mt-6 max-w-[42ch] text-lg text-soft">{tr(T('Write to us here and one of the founders will answer.', 'اكتب لنا هنا وسيرد عليك أحد المؤسسين.'), locale)}</p>{has && <div className="mt-8 text-lg"><ContactLines locale={locale} /></div>}</div><Form locale={locale} fixed="general" /></div>;
}
export function LegalView({ locale, id }: P & { id: keyof typeof legal }) {
  const d = legal[id]; return <article className="shell max-w-[860px]! pb-24 pt-32 md:pt-40"><h1 className="mega grad">{tr(d.t, locale)}</h1>{!reviewed && <p className="mt-8 border border-warn p-4 text-warn">{tr(draftNote, locale)}</p>}{d.s.map((s) => <section key={s.t.en} className="mt-12"><h2 className="mid">{tr(s.t, locale)}</h2><p className="mt-3 text-lg text-soft">{tr(s.p, locale)}</p></section>)}</article>;
}

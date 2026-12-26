import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { Check } from '@phosphor-icons/react/dist/ssr';
import { about, home, products, ui, company } from '@/content/site';
import { serviceBySlug, services, activities, divisionById, kindFor, areaOf, photos, type Figure } from '@/content/services';
import { legal, reviewed, draftNote, contactNote, versionNote } from '@/content/legal';
import { T, tr, type Locale } from '@/lib/i18n';
import type { Kind } from '@/lib/enquiry';
import { Rise } from '@/components/Rise';
import { Film } from '@/components/Film';
import { Assurances } from '@/components/Assurances';
import { Faq, FinalCta } from '@/components/Landing';
import { HowTracks } from '@/components/HowTracks';
import { Coverage } from '@/components/Coverage';
import { Advisor } from '@/components/Advisor';
import { ActivityRow, Siblings } from '@/components/ActivityBands';
import { FigureArt } from '@/components/Figures';
import { NumberSearch } from '@/components/NumberSearch';
import { DataPlate, Grades, WhereNumber } from '@/components/WhereNumber';
import { Reveal } from '@/components/Motion';
import { Tagline } from '@/components/Tagline';
import { ServiceGate } from '@/components/ServiceGate';
import { SendGuide } from '@/components/SendGuide';
import { WorldMap } from '@/components/WorldMap';
import { EnquiryForm } from '@/components/EnquiryForm';
import { PartFinder, PartSearch } from '@/components/PartFinder';
import { IndustryBoard } from '@/components/IndustryBoard';
import { PartnerForm } from '@/components/PartnerForm';
import { Ld, org, Trail } from '@/components/Ld';
import { guideBySlug, guideFor, guides, updated } from '@/content/guides';
import { whatsappLink } from '@/content/assistant';
import { seo } from '@/content/seo';
import { Halves } from '@/components/Halves';
import { ContactLines } from '@/components/Footer';
import { SocialLinks } from '@/components/SocialLinks';

type P = { locale: Locale };
/** The dark opening shared by every inner page: a photograph of the goods, or an arrow edge of the logo holding the page's drawing (the logo itself when there is none). */
const Hero = ({ h, p, figure, photo, low, crumbs, children }: { h: string; p?: string; figure?: Figure; photo?: string; low?: boolean; crumbs?: ReactNode; children?: ReactNode }) => (
  <header className={`night redraw hero ${photo ? 'hero-photo' : ''} ${low ? 'hero-low' : ''}`}>{photo && <div aria-hidden className="film-pic" style={{ backgroundImage: `url(/${photo}.webp)` }} />}
    <div className="shell hero-copy"><div>{crumbs}<h1 className="mega max-w-[16ch]"><Rise>{h}</Rise></h1>{p && <p className="mt-6 max-w-[36ch] text-xl text-soft">{p}</p>}{children && <div className="mt-8">{children}</div>}</div></div>
    {!photo && <div aria-hidden className="hero-edge">{figure ? <FigureArt id={figure} className="w-full" /> : <svg viewBox="-6 6 132 108" fill="none" strokeWidth="20"><polyline points="4,18 36,60 4,102" stroke="#fff" /><polyline points="116,18 84,60 116,102" stroke="#0b192f" /><polygon points="60,52 68,60 60,68 52,60" fill="#fff" /></svg>}</div>}</header>
);
const Section = ({ children, id }: { children: ReactNode; id?: string }) => <section id={id} className="shell py-16 md:py-24"><Reveal>{children}</Reveal></section>;
const Form = (p: { locale: Locale; fixed?: Kind; service?: string }) => <Suspense fallback={<div className={`${p.service ? 'min-h-[66px] max-md:min-h-[122px]' : p.fixed ? 'min-h-[674px] max-md:min-h-[920px]' : 'min-h-[1390px] max-md:min-h-[2075px]'} border border-line bg-surface p-6`}><noscript>{tr(T('This form needs JavaScript. Turn it on in your browser and reload the page.', 'يحتاج هذا النموذج إلى JavaScript. فعّله في المتصفح ثم أعد تحميل الصفحة.'), p.locale)}</noscript></div>}><EnquiryForm {...p} /></Suspense>;

const Closing = FinalCta;
const gradesH = T('Genuine, OEM or aftermarket', 'أصلية أم OEM أم بديلة');

const Order = ({ locale }: P) => <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1.3fr_1fr]">
  <div><h2 className="big mb-8">{tr(home.orderH, locale)}</h2><ol className="border-t border-line-strong">{home.order.map((o, i) => <li key={o.t.en} className="flex gap-6 border-b border-line py-6"><span className="mid w-6 shrink-0 tabular-nums text-accent-text" aria-hidden>{i + 1}</span><div><h3 className="mid">{tr(o.t, locale)}</h3><p className="mt-1 max-w-[56ch] text-soft">{tr(o.p, locale)}</p></div></li>)}</ol></div>
  <div><h2 className="big mb-8">{tr(whereH, locale)}</h2><WhereNumber locale={locale} /><div className="mt-8"><DataPlate locale={locale} /></div></div></div>;

export function HomeView({ locale }: P) {
  return <>
    <Film locale={locale} />
    <Assurances locale={locale} />
    <section className="shell py-16 md:py-24"><Coverage locale={locale} /></section>
    <section className="bg-surface"><HowTracks locale={locale} /></section>
    <section className="shell py-16 md:py-24"><Advisor locale={locale} /></section>
    <section className="band night"><i aria-hidden /><i aria-hidden /><div className="shell"><Tagline text={tr(home.brandline, locale)} /><p className="mt-6 text-center text-xl text-soft">{tr(ui.tagline, locale)}</p></div></section>
    <WorldMap locale={locale} />
    <Section><Faq locale={locale} /></Section>
    <FinalCta locale={locale} />
  </>;
}
const whereH = T('Where to find the number', 'أين تجد الرقم');

export function ServicesView({ locale }: P) { return <><ServiceGate locale={locale} /><SendGuide locale={locale} /><Closing locale={locale} /></>; }

export function DivisionView({ locale, id }: P & { id: string }) {
  const d = divisionById(id)!; const own = services.filter((s) => s.division === id);
  const figure: Figure = id === 'technology' ? 'code' : own[0].figure; const tech = id === 'technology';
  return <><Trail locale={locale} items={[['/services', home.servicesH], [`/divisions/${id}`, d.name]]} /><Hero h={tr(d.name, locale)} p={tr(d.p, locale)} figure={figure} photo={photos[id]} />
    <div className="shell py-12 md:py-16">{own.length > 1 ? <ul>{own.map((s) => <ActivityRow key={s.slug} locale={locale} s={s} />)}</ul>
      : own.map((s) => <div key={s.slug} className="grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.4fr]"><div><h2 className="big">{tr(s.t, locale)}</h2><p className="mt-4 max-w-[42ch] text-lg text-soft">{tr(s.lead, locale)}</p><Link className="btn btn-pri mt-8" href={`/${locale}/services/${s.slug}`}>{tr(T('What to send us', 'ما ترسله لنا'), locale)}</Link></div><ul className="border-t border-line-strong">{s.does.map((x) => <li key={x.en} className="border-b border-line py-5 text-xl font-medium">{tr(x, locale)}</li>)}</ul></div>)}</div>
    <Closing locale={locale} work={tech} /></>;
}

export function ServiceView({ locale, slug }: P & { slug: string }) {
  const s = serviceBySlug(slug)!; const d = divisionById(s.division)!; const physical = s.division === 'automotive' || s.division === 'industrial'; const g = areaOf(slug); const help = (guideFor[slug] ?? []).map((x) => guideBySlug(x)!);
  return <><Trail locale={locale} items={[['/services', home.servicesH], [`/services/${slug}`, s.t]]} />{s.open && <Ld data={{ '@type': 'Service', name: tr(s.t, locale), description: tr(seo[`/services/${slug}`]?.d ?? s.lead, locale), url: `${company.url}/${locale}/services/${slug}`, areaServed: { '@type': 'Country', name: 'United Arab Emirates' }, provider: { '@id': org['@id'] } }} />}
    <Hero h={tr(s.t, locale)} p={tr(s.lead, locale)} figure={s.figure} photo={photos[slug]} crumbs={<nav aria-label={tr(T('You are here', 'موقعك في الموقع'), locale)} className="mb-3 flex flex-wrap items-center gap-x-3 text-soft"><Link className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink" href={`/${locale}/services#${g.id}`}>{tr(g.t, locale)}</Link><span aria-hidden>/</span><Link className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink" href={`/${locale}/divisions/${d.id}`}>{tr(d.name, locale)}</Link></nav>}>
      {physical ? <NumberSearch locale={locale} id="service-number" /> : <a href="#request" className="btn btn-pri">{tr(s.open ? ui.quote : ui.later, locale)}</a>}</Hero>
    <div className="shell grid gap-x-16 gap-y-12 py-16 lg:grid-cols-[1.5fr_1fr] md:py-24"><Reveal><h2 className="big mb-8">{tr(s.open ? T('What we do', 'ما نقدمه') : T('What we plan to offer', 'ما نخطط لتقديمه'), locale)}</h2><ul className="border-t border-line-strong">{s.does.map((x) => <li key={x.en} className="border-b border-line py-5 text-xl font-medium">{tr(x, locale)}</li>)}</ul>
        {s.note && <p className="mt-6 max-w-[64ch] text-soft">{tr(s.note, locale)}</p>}</Reveal>
      <aside className="self-start rounded-2xl bg-surface p-6 md:p-8 lg:sticky lg:top-28"><h2 className="mid">{tr(T('What to send us', 'ما ترسله لنا'), locale)}</h2><ul className="mt-6 grid gap-4">{s.send.map((x) => <li key={x.en} className="flex gap-3"><Check size={20} weight="bold" className="mt-0.5 shrink-0 text-accent-text" aria-hidden />{tr(x, locale)}</li>)}</ul><a href="#request" className="btn btn-sec mt-8 w-full">{tr(s.open ? T('Start your request', 'ابدأ طلبك') : ui.later, locale)}</a></aside></div>
    {slug === 'it-consultancy' && <section className="shell pb-16 md:pb-24"><Advisor locale={locale} /></section>}
    {physical && <><Section><h2 className="big mb-6">{tr(gradesH, locale)}</h2><Grades locale={locale} /></Section></>}
    {slug === 'software-licensing-saas' && <Section><Products locale={locale} /></Section>}
    {!!help.length && <section className="shell pb-16 md:pb-24"><h2 className="big mb-8">{tr(T('Before you order', 'قبل أن تطلب'), locale)}</h2><GuideRows locale={locale} list={help} /></section>}
    <section id="request" className="shell pb-16 pt-8 md:py-24"><h2 className="big mb-8">{tr(s.open ? ui.quote : ui.later, locale)}</h2><Form locale={locale} fixed={kindFor(s)} service={s.slug} /></section>
    <section className="shell pb-16 md:pb-24"><h2 className="big mb-8">{tr(T('You may also need', 'قد تحتاج أيضاً'), locale)}</h2><Siblings locale={locale} of={s} /></section>
  </>;
}

export function PartsView({ locale }: P) {
  return <><Hero photo="gear" h={tr(ui.parts, locale)} p={tr(T('Search a number, or find the category and see what we need to quote it.', 'ابحث برقم، أو اختر الفئة واعرف ما نحتاجه لتسعيرها.'), locale)}><Suspense fallback={<div className="h-16" />}><PartSearch locale={locale} /></Suspense></Hero><div className="shell py-16 md:py-20"><PartFinder locale={locale} /></div>
    <section className="bg-surface"><div className="shell py-16 md:py-24"><Order locale={locale} /></div></section>
    <Section><h2 className="big mb-6">{tr(gradesH, locale)}</h2><Grades locale={locale} /></Section>
    <section className="shell pb-16 md:pb-24"><h2 className="big mb-8">{tr(ui.guides, locale)}</h2><GuideRows locale={locale} list={guides} /></section>
    <Closing locale={locale} /></>;
}
function Products({ locale }: P) {
  return <ul className="border-t border-line-strong">{products.map((p) => <li key={p.id} className="grid gap-x-16 gap-y-3 border-b border-line py-8 md:grid-cols-[1fr_1.6fr]"><div><h3 className="text-2xl lg:text-4xl"><bdi dir="ltr">{p.name}</bdi></h3><p className="mt-1 text-soft">{tr(p.k, locale)}</p></div><div><p className="max-w-[56ch] text-lg">{tr(p.p, locale)}</p><p className="mt-2 max-w-[56ch] text-soft">{tr(p.who, locale)}</p></div></li>)}</ul>;
}
export function SoftwareView({ locale }: P) {
  return <><Hero photo="software" h={tr(T('Software for fleets, workshops and growing companies', 'برمجيات للأساطيل والورش والشركات النامية'), locale)} p={tr(T('Our own products, and a team that builds what they do not cover.', 'منتجاتنا الخاصة، وفريق يبني ما لا تغطيه.'), locale)}><Link href={`/${locale}/quote?kind=software`} className="btn btn-pri">{tr(T('Ask for a demonstration', 'اطلب عرضاً توضيحياً'), locale)}</Link></Hero>
    <Section><h2 className="big mb-8">{tr(T('Our products', 'منتجاتنا'), locale)}</h2><Products locale={locale} /></Section>
    <div className="shell py-16 md:py-24"><h2 className="big mb-6">{tr(T('Work we do for you', 'أعمال ننفذها لك'), locale)}</h2><ul className="border-t border-line-strong">{[...activities, ...services.filter((s) => !s.official)].filter((s) => s.division === 'technology').map((s) => <li key={s.slug}><Link className="grid gap-x-12 gap-y-1 border-b border-line py-6 hover:text-accent-text md:grid-cols-[1fr_1.4fr]" href={`/${locale}/services/${s.slug}`}><span className="mid font-semibold">{tr(s.t, locale)}</span><span className="text-soft">{tr(s.lead, locale)}</span></Link></li>)}</ul></div><Closing locale={locale} work /></>;
}
export function IndustriesView({ locale }: P) {
  return <><Hero photo="gear" h={tr(T('Parts and software by industry', 'القطع والبرمجيات حسب القطاع'), locale)} p={tr(T('Find your line of work, then go straight to the activity that serves it.', 'اختر مجال عملك وانتقل مباشرة إلى النشاط الذي يخدمه.'), locale)} /><div className="shell py-16 md:py-24"><IndustryBoard locale={locale} /></div><Closing locale={locale} /></>;
}
export function AboutView({ locale }: P) {
  return <><Hero photo="turbo" h={tr(about.h, locale)} p={tr(about.p, locale)} /><Halves locale={locale} /><div className="shell py-12 md:py-20"><Reveal><dl className="grid gap-x-12 gap-y-10 md:grid-cols-3">{about.blocks.map((b) => <div key={b.t.en}><dt className="mid font-semibold">{tr(b.t, locale)}</dt><dd className="mt-3 text-lg text-soft">{tr(b.p, locale)}</dd></div>)}</dl></Reveal></div>
    <section className="bg-surface"><div className="shell grid gap-x-12 gap-y-6 py-16 md:grid-cols-[1fr_2fr] md:py-20"><h2 className="big">{tr(about.rulesH, locale)}</h2><ol className="border-t border-line-strong">{about.rules.map((r) => <li key={r.en} className="border-b border-line py-6 text-lg">{tr(r, locale)}</li>)}</ol></div></section>
    <WorldMap locale={locale} /></>;
}
export function PartnersView({ locale }: P) {
  const b = [
    { id: 'supplier', t: T('Become a supplier', 'سجّل كمورّد'), p: T('We ask every supplier for a trade licence, bank details in the company name, and proof of where genuine parts come from. One of us prepares the file and another verifies it.', 'نطلب من كل مورّد رخصة تجارية وحساباً بنكياً باسم الشركة وإثبات مصدر القطع الأصلية. يُعد أحدنا الملف ويتحقق منه آخر.') },
    { id: 'distributor', t: T('I make products and want Gulf buyers, or I want to distribute', 'أصنع منتجات وأبحث عن مشترين في الخليج، أو أرغب في التوزيع'), p: T('Manufacturers looking for Gulf representation and local companies that want to distribute both start here. Terms are written before any introduction.', 'للمصنّعين الباحثين عن تمثيل في الخليج والشركات المحلية الراغبة في التوزيع. تُكتب الشروط قبل تعريف الأطراف ببعضها.') },
  ] as const;
  return <><Hero low figure="broker" h={tr(T('Supply or represent', 'التوريد والتمثيل التجاري'), locale)} p={tr(T('For companies that sell to us and makers that want a route into the Gulf.', 'للشركات التي تورّد لنا، وللمصنّعين الباحثين عن طريق إلى أسواق الخليج.'), locale)} /><div className="shell py-16 md:py-24"><PartnerForm locale={locale} options={b} /></div></>;
}
export function QuoteView({ locale }: P) {
  return <div className="shell quote-page"><div className="lg:sticky lg:top-28 lg:self-start"><h1 className="mega"><Rise>{tr(ui.quote, locale)}</Rise></h1><p className="mt-4 max-w-[36ch] text-lg text-soft md:text-xl">{tr(T('Tell us what you need. For parts, a number or a clear photo helps most.', 'أخبرنا بما تحتاجه. وللقطع، يفيدنا الرقم أو صورة واضحة.'), locale)}</p><div className="quote-plate mt-10 hidden lg:block"><DataPlate locale={locale} /></div><QuoteNext locale={locale} /></div><Form locale={locale} /></div>;
}
/** What a visitor can expect after sending, and a faster way in for those who would rather message. Every line is a fact of the process, nothing promised beyond it. */
function QuoteNext({ locale }: P) {
  const chat = whatsappLink(company.whatsapp, tr(T('Hello OMNEX, I would like a quote.', 'مرحباً OMNEX، أود الحصول على عرض سعر.'), locale));
  const steps = [T('We read your request and ask if anything is missing.', 'نقرأ طلبك ونسألك إن نقصت أي معلومة.'), T('For parts, we check the fit for your machine first.', 'وللقطع، نتحقق أولاً من ملاءمتها لمعدتك.'), T('You get a written quotation by email. Nothing is ordered until you accept it.', 'يصلك عرض سعر مكتوب عبر البريد الإلكتروني، ولا يُطلب شيء قبل موافقتك.')];
  return <div className="quote-next mt-10"><h2 className="hidden text-sm font-semibold lg:block">{tr(T('What happens next', 'ماذا يحدث بعد الإرسال'), locale)}</h2><ol className="mt-4 hidden gap-3 lg:grid">{steps.map((s, i) => <li key={s.en} className="grid grid-cols-[28px_1fr] items-baseline gap-3 text-soft"><span aria-hidden className="font-semibold text-accent-text">{i + 1}</span>{tr(s, locale)}</li>)}</ol>
    {chat && <a className="quote-chat mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-accent-text underline underline-offset-4" href={chat} target="_blank" rel="noopener noreferrer">{tr(T('Prefer WhatsApp? Send the number or photo there.', 'تفضّل واتساب؟ أرسل الرقم أو الصورة هناك.'), locale)}</a>}</div>;
}
export function ContactView({ locale }: P) {
  const has = company.email || company.phone || company.address;
  return <><Hero low h={tr(ui.contact, locale)} p={tr(T('Write to us here and one of the founders will answer.', 'اكتب لنا هنا وسيرد عليك أحد المؤسسين.'), locale)} /><div className="shell grid gap-12 py-16 lg:grid-cols-[1fr_1.7fr] md:py-24"><div>{has && <div className="mb-8 text-lg"><ContactLines locale={locale} /></div>}<SocialLinks locale={locale} className="mb-6" />
    <ul className="border-t border-line-strong">{[[ui.quote, 'quote'], [T('Supply or represent', 'التوريد والتمثيل التجاري'), 'partners']].map(([t, h]) => <li key={h as string} className="border-b border-line"><Link className="flex min-h-14 items-center text-lg font-semibold hover:text-accent-text" href={`/${locale}/${h as string}`}>{tr(t as { en: string; ar: string }, locale)}</Link></li>)}</ul></div><Form locale={locale} fixed="general" /></div></>;
}
export function LegalView({ locale, id }: P & { id: keyof typeof legal }) {
  const d = legal[id], wa = whatsappLink(company.whatsapp, tr(T('Hello OMNEX', 'مرحباً OMNEX'), locale));
  return <article className="shell max-w-[860px]! pb-24 pt-32 md:pt-40"><h1 className="mega grad">{tr(d.t, locale)}</h1>{!reviewed && <p className="mt-8 border border-warn p-4 text-warn">{tr(draftNote, locale)} {tr(versionNote, locale)}</p>}
    {d.s.map((s) => <section key={s.t.en} className="mt-12"><h2 className="mid">{tr(s.t, locale)}</h2>{[s.p, ...(s.more ?? [])].map((x) => <p key={x.en} className="mt-3 text-lg text-soft">{tr(x, locale)}</p>)}</section>)}
    {(company.email || wa) && <section className="mt-12"><h2 className="mid">{tr(contactNote.t, locale)}</h2><p className="mt-3 text-lg text-soft">{tr(contactNote.p, locale)}</p><ul className="mt-3 grid gap-1 text-lg">{company.email && <li><a className="link" href={`mailto:${company.email}`}>{company.email}</a></li>}{wa && <li><a className="link" href={wa} rel="noopener">{tr(T('WhatsApp', 'واتساب'), locale)}</a></li>}</ul></section>}</article>;
}

function GuideRows({ locale, list }: P & { list: typeof guides }) {
  return <ul className="border-t border-line-strong">{list.map((g) => <li key={g.slug} className="border-b border-line"><Link className="act-row grid gap-x-16 gap-y-2 py-7 md:grid-cols-[1fr_1.2fr]" href={`/${locale}/guides/${g.slug}`}><span className="act-name text-2xl font-semibold leading-snug tracking-tight">{tr(g.t, locale)}</span><span className="max-w-[56ch] text-lg text-soft">{tr(g.lead, locale)}</span></Link></li>)}</ul>;
}
export function GuidesView({ locale }: P) {
  return <><Trail locale={locale} items={[['/guides', ui.guides]]} /><Hero photo="turbo" h={tr(T('Buy the right part the first time', 'اشترِ القطعة الصحيحة من المرة الأولى'), locale)} p={tr(T('Short, practical guides for workshops, fleets and importers.', 'أدلة قصيرة وعملية للورش والأساطيل والمستوردين.'), locale)} /><div className="shell py-12 md:py-20"><Reveal><GuideRows locale={locale} list={guides} /></Reveal></div><Closing locale={locale} /></>;
}
export function GuideView({ locale, slug }: P & { slug: string }) {
  const g = guideBySlug(slug)!; const url = `${company.url}/${locale}/guides/${slug}`;
  return <article><Trail locale={locale} items={[['/guides', ui.guides], [`/guides/${slug}`, g.t]]} /><Ld data={{ '@type': 'Article', headline: tr(g.t, locale), description: tr(g.lead, locale), inLanguage: locale, datePublished: updated, dateModified: updated, image: `${company.url}/og.jpg`, mainEntityOfPage: url, author: { '@id': org['@id'] }, publisher: { '@id': org['@id'] } }} />
    <header className="shell pb-10 pt-32 md:pb-16 md:pt-44"><nav aria-label={tr(T('You are here', 'موقعك في الموقع'), locale)} className="mb-3 text-soft"><Link className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink" href={`/${locale}/guides`}>{tr(ui.guides, locale)}</Link></nav><h1 className="mega max-w-[20ch]"><Rise>{tr(g.t, locale)}</Rise></h1><p className="mt-6 max-w-[48ch] text-xl text-soft">{tr(g.lead, locale)}</p></header>
    <div className="shell grid gap-x-16 gap-y-12 pb-20 lg:grid-cols-[1.7fr_1fr] md:pb-28"><div className="border-t border-line-strong">{g.parts.map((x) => <section key={x.h.en} className="border-b border-line py-8 md:py-10"><h2 className="mid font-semibold">{tr(x.h, locale)}</h2>{x.p && <p className="mt-3 max-w-[62ch] text-lg leading-relaxed">{tr(x.p, locale)}</p>}{x.li && <ul className="mt-4 grid max-w-[62ch] gap-3 text-lg">{x.li.map((y) => <li key={y.en} className="flex gap-3"><Check size={20} weight="bold" className="mt-1 shrink-0 text-accent-text" aria-hidden />{tr(y, locale)}</li>)}</ul>}</section>)}
      {g.sources && <p className="mt-6 text-soft">{tr(T('Sources', 'المصادر'), locale)}: {g.sources.map((x, i) => <span key={x.u}>{i > 0 && ', '}<a className="underline underline-offset-4 hover:text-ink" href={x.u} rel="noopener">{x.t}</a></span>)}</p>}</div>
      <aside className="self-start lg:sticky lg:top-28"><div className="answer !min-h-0"><p className="first !mt-0">{tr(T('Rather have us check it?', 'تفضّل أن نتحقق نحن؟'), locale)}</p><p>{tr(T('Send the number or a photo. The quotation is free.', 'أرسل الرقم أو صورة. عرض السعر مجاني.'), locale)}</p><Link className="btn btn-pri" href={`/${locale}/${g.to}`}>{tr(g.go, locale)}</Link></div>
        <h2 className="mb-2 mt-10 text-lg">{tr(T('More guides', 'أدلة أخرى'), locale)}</h2><ul>{guides.filter((x) => x.slug !== slug).map((x) => <li key={x.slug} className="border-b border-line"><Link className="flex min-h-12 items-center py-3 font-semibold hover:text-accent-text" href={`/${locale}/guides/${x.slug}`}>{tr(x.t, locale)}</Link></li>)}</ul></aside></div></article>;
}

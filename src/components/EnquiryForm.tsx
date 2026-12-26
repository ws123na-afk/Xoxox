'use client';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { categories, makes } from '@/content/parts';
import { FILE_TYPES, kinds, MAX_BYTES, MAX_FILES, type Kind } from '@/lib/enquiry';
import { activities, groups, kindFor, serviceBySlug, type Group } from '@/content/services';
import { advisor } from '@/content/advisor';
import { T, tr, type Locale } from '@/lib/i18n';

/** What a visitor can pick. Both spare parts activities share one entry, because a number alone does not say which one it is. */
type Topic = { id: string; kind: Kind; g: Group | 'with' | 'other'; t: { en: string; ar: string } };
const topics: Topic[] = [
  { id: 'parts', kind: 'parts', g: 'trade', t: T('Vehicle or equipment parts', 'قطع مركبات أو معدات') },
  ...activities.filter((s) => kindFor(s) !== 'parts').map((s) => ({ id: s.slug, kind: kindFor(s), g: s.group!, t: s.t })),
  ...['software-development', 'mobile-app-development'].map((x) => serviceBySlug(x)!).map((s) => ({ id: s.slug, kind: kindFor(s), g: 'services' as Group, t: s.t })),
  { id: 'supplier', kind: 'supplier', g: 'with', t: T('Register as a supplier', 'التسجيل كمورّد') }, { id: 'distributor', kind: 'distributor', g: 'with', t: T('Become a distributor', 'طلب الانضمام كموزّع') }, { id: 'general', kind: 'general', g: 'other', t: T('Something else', 'أمر آخر') },
];
/** Old links carry only a kind. */
const byKind: Partial<Record<Kind, string>> = { software: 'software-licensing-saas', iot: 'electronic-devices' };
const L = {
  s1: T('Your request', 'طلبك'), s2: T('Your details', 'بياناتك'), next: T('Continue to your details', 'متابعة إلى بياناتك'), back: T('Back to your request', 'العودة إلى طلبك'), step: T('Step', 'الخطوة'), of: T('of', 'من'), helps: T('It helps to include', 'يفيدنا أن تذكر'), change: T('Change topic', 'تغيير الموضوع'), otherG: T('Anything else', 'غير ذلك'), opt: T('(optional)', '(اختياري)'), pick: T('Choose files', 'اختر الملفات'), lost: T('Please attach your files again.', 'يرجى إرفاق الملفات مرة أخرى.'), withUs: T('Supply or represent', 'التوريد والتمثيل التجاري'), 
  kind: T('What is this about?', 'ما موضوع الطلب؟'), name: T('Your name', 'الاسم'), email: T('Email', 'البريد الإلكتروني'), company: T('Company', 'الشركة'), phone: T('Phone or WhatsApp', 'الهاتف أو واتساب'), country: T('Country', 'الدولة'),
  category: T('Category', 'الفئة'), any: T('Not sure', 'غير متأكد'), make: T('Make', 'الماركة'), model: T('Model', 'الموديل'), pn: T('Part number', 'رقم القطعة'), vin: T('VIN or machine serial', 'رقم الهيكل أو التسلسلي'), qty: T('Quantity', 'الكمية'),
  msg: T('Details', 'التفاصيل'), files: T('Photos or documents', 'صور أو مستندات'), fh: T('Up to 5 files, 10 MB in total. JPG, PNG, WebP or PDF.', 'حتى 5 ملفات بحجم إجمالي 10 ميغابايت. JPG أو PNG أو WebP أو PDF.'),
  send: T('Send request', 'إرسال الطلب'), sending: T('Sending…', 'جارٍ الإرسال…'), consent: T('I acknowledge the', 'أقرّ بأنني اطّلعت على'), pp: T('Privacy Policy', 'سياسة الخصوصية'), consent2: T('and understand that my personal information will be processed to respond to my enquiry, prepare quotations and fulfil any resulting contractual obligations.', '، وأفهم أن بياناتي الشخصية ستُعالج للرد على استفساري وإعداد عروض الأسعار وتنفيذ أي التزامات تعاقدية تترتب على ذلك.'),
  many: T('Several parts? Write one per line, with the quantity.', 'أكثر من قطعة؟ اكتب كل قطعة في سطر مع الكمية.'),
  okH: T('Request received', 'تم استلام الطلب'), okP: T('Keep this reference and quote it if you contact us:', 'احتفظ بهذا الرقم المرجعي واذكره عند التواصل معنا:'), after: T('We will read your request and reply to the email you gave, with questions or a written offer. You pay nothing now.', 'سنقرأ طلبك ونرد على بريدك بأسئلة أو بعرض مكتوب. لا تدفع شيئاً الآن.'), again: T('Send another request', 'إرسال طلب آخر'),
  eName: T('Enter your name.', 'أدخل اسمك.'), eMail: T('Enter an email address we can reply to.', 'أدخل بريداً إلكترونياً صحيحاً للرد عليك.'), eCons: T('Tick the box to confirm you have read the Privacy Policy.', 'ضع علامة لتأكيد اطلاعك على سياسة الخصوصية.'), eFile: T('Remove a file: at most 5, 10 MB in total, JPG, PNG, WebP or PDF.', 'احذف ملفاً: بحد أقصى 5 ملفات و10 ميغابايت، JPG أو PNG أو WebP أو PDF.'),
  eParts: T('Give a part number, a VIN or serial, a photo, or describe the part.', 'أدخل رقم القطعة أو الهيكل، أو أرفق صورة، أو صف القطعة.'),
  eMsg: T('Tell us what you need, or attach a file.', 'أخبرنا بما تحتاجه أو أرفق ملفاً.'), eType: T('cannot be used. Choose JPG, PNG, WebP or PDF.', 'لا يمكن استخدامه. اختر JPG أو PNG أو WebP أو PDF.'),
  eRate: T('Too many requests from this connection. Try again in an hour.', 'طلبات كثيرة من هذا الاتصال. حاول بعد ساعة.'), eSrv: T('We could not save your request. Your text is still here, so please try again.', 'تعذّر حفظ طلبك. ما كتبته ما زال هنا، حاول مرة أخرى.'),
  prev: T('This is a design preview, so nothing was sent. The form saves requests when the site runs on its own server.', 'هذه معاينة للتصميم ولم يُرسل شيء. يحفظ النموذج الطلبات عند تشغيل الموقع على خادمه.'),
};
type Errs = Partial<Record<'name' | 'email' | 'consent' | 'files' | 'parts' | 'message' | 'form', string>>;

/** The same test the server uses (zod), so an address is never accepted here and refused there. */
const EMAIL = /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;
const MAX: Record<string, number> = { name: 120, email: 200, company: 160, phone: 40, country: 60, make: 80, model: 120, part_number: 120, vin: 60, quantity: 40 };

export function EnquiryForm({ locale, fixed, service }: { locale: Locale; fixed?: Kind; service?: string }) {
  const uid = useId();
  const t = (x: { en: string; ar: string }) => tr(x, locale); const sp = useSearchParams();
  const [topic, setTopic] = useState('parts'); const kind = fixed ?? topics.find((x) => x.id === topic)!.kind; const about = serviceBySlug(service ?? topic);
  const short = fixed === 'general' || fixed === 'supplier' || fixed === 'distributor'; const [step, setStep] = useState(1); const head = useRef<HTMLHeadingElement>(null); const moved = useRef(false); const [cat, setCat] = useState(''); const [err, setErr] = useState<Errs>({}); const [busy, setBusy] = useState(false); const [ref, setRef] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null); const done = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const k = sp?.get('kind') as Kind | null; const a = sp?.get('activity'); const to = topics.find((x) => x.id === a) ?? (k && kinds.includes(k) ? topics.find((x) => x.id === byKind[k]) ?? topics.find((x) => x.kind === k) : undefined); if (!fixed && to) { setTopic(to.id); setStep(1); setBrief(to.id === 'parts' && !!sp?.get('number')); } const c = sp?.get('category'); if (c && categories.some((x) => x.id === c)) setCat(c);
    const f = form.current; const put = (n: string, v: string | null | undefined) => { const el = f?.elements.namedItem(n); if (v && el instanceof HTMLElement && 'value' in el) (el as HTMLInputElement).value = v; };
    const no = sp?.get('number')?.trim(); put(no && /^[A-HJ-NPR-Z0-9]{17}$/i.test(no) && /\d/.test(no) && /[a-z]/i.test(no) ? 'vin' : 'part_number', no); // a 17 character mix is a VIN
    put('make', sp?.get('make')); put('message', sp?.get('part') ?? advisor.items[Number(sp?.get('ask') ?? -1)]?.q[locale]);
  }, [sp, fixed, locale]);
  useEffect(() => { if (moved.current) { moved.current = false; head.current?.focus({ preventScroll: true }); head.current?.scrollIntoView({ block: 'nearest' }); } }, [step]);
  const go = (n: number) => { if (n === 1 && history.state?.omnexStep === 2) { history.back(); return; } if (n === 2) history.pushState({ omnexStep: 2 }, ''); moved.current = true; setStep(n); };
  useEffect(() => { const pop = () => { moved.current = true; setStep(history.state?.omnexStep === 2 ? 2 : 1); }; addEventListener('popstate', pop); return () => removeEventListener('popstate', pop); }, []); // the browser's Back returns to the first half
  const back = useRef(false); const [brief, setBrief] = useState(false); const slot = `omnex-draft-${service ?? (short && fixed !== 'general' ? 'partner' : fixed) ?? 'quote'}`;
  const [names, setNames] = useState<string[]>([]);
  const fresh = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  const key = useRef(''), sent = useRef(''); // one key per unchanged request: a retry after a dropped connection sends the same key, so the server returns the first reference; any edit gets a new key
  const sign = (fd: FormData) => JSON.stringify([...fd].map(([k, v]) => [k, typeof v === 'string' ? v : `${v.name}:${v.size}:${v.lastModified}`])); // the whole request, compared exactly, so no edit can pass for a retry
  const keep = () => { const f = form.current; if (!f) return; const d: Record<string, string> = {}; new FormData(f).forEach((v, k) => { if (typeof v === 'string' && v && !['locale', 'kind', 'website', 'consent'].includes(k)) d[k] = v; }); if ((f.elements.namedItem('files') as HTMLInputElement | null)?.files?.length) d._files = '1'; if (history.state?.omnexStep === 2) d._step = '2'; if (key.current) { d._key = key.current; d._sig = sent.current; } try { sessionStorage.setItem(slot, JSON.stringify(d)); } catch {} };
  const forget = () => { try { sessionStorage.removeItem(slot); } catch {} };
  useEffect(() => { // what was typed is kept in this tab only, until the request is sent, so following a link or changing language loses nothing
    try {
      const d = JSON.parse(sessionStorage.getItem(slot) ?? '{}') as Record<string, string>; const asked = new URLSearchParams(location.search);
      if (!fixed && !asked.has('activity') && !asked.has('kind') && topics.some((x) => x.id === d.topic)) setTopic(d.topic); if (d.category && !asked.has('category')) setCat(d.category);
      for (const [k, v] of Object.entries(d)) { const el = form.current?.elements.namedItem(k); if (k !== 'topic' && k !== 'category' && el instanceof HTMLElement && 'value' in el && !(el as HTMLInputElement).value) (el as HTMLInputElement).value = v; }
      if (d._key && /^[A-Za-z0-9-]{16,64}$/.test(d._key)) { key.current = d._key; sent.current = d._sig ?? ''; } if (d._files) setErr({ files: tr(L.lost, locale) }); if (d._step && history.state?.omnexStep === 2) setStep(2);
    } catch {}
  }, [slot, fixed, locale]);
  useEffect(() => { if (ref) done.current?.focus(); else if (back.current) { back.current = false; (head.current ?? (form.current?.elements.namedItem('name') as HTMLElement | null))?.focus(); } }, [ref]);

  const who = useRef<Record<string, string>>({}); // kept for a second request
  const wrong = (files: File[]) => { const f = files.find((x) => !FILE_TYPES.includes(x.type)); return f ? `${f.name} ${t(L.eType)}` : null; };
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return; const fd = new FormData(e.currentTarget); const v = (k: string) => String(fd.get(k) ?? '').trim();
    const files = (fd.getAll('files') as File[]).filter((f) => f.size); fd.delete('files'); files.forEach((f) => fd.append('files', f)); const x: Errs = {}; const focus = (n: string) => requestAnimationFrame(() => (form.current?.elements.namedItem(n) as HTMLElement | null)?.focus());
    const check = (x: Errs) => {
      if (files.length > MAX_FILES || files.reduce((s, f) => s + f.size, 0) > MAX_BYTES || files.some((f) => !FILE_TYPES.includes(f.type))) x.files = wrong(files) ?? t(L.eFile);
      if (kind !== 'parts' && !v('message') && !files.length) x.message = t(L.eMsg);
      if (kind === 'parts' && !v('part_number') && !v('vin') && !v('message') && !files.length) x.parts = t(L.eParts);
    };
    if (!v('category') && about) fd.set('category', about.slug);
    if (!short && step === 1) { // the first half checks only what it shows, then hands over
      check(x); setErr(x); const bad = x.parts ? 'part_number' : x.message ? 'message' : x.files ? 'files' : ''; if (bad) focus(bad); else go(2); return;
    }
    if (v('name').length < 2) x.name = t(L.eName); if (!EMAIL.test(v('email'))) x.email = t(L.eMail); if (!fd.get('consent')) x.consent = t(L.eCons);
    check(x);
    setErr(x); const first = (short ? ['name', 'email', 'message', 'files', 'consent'] as const : ['parts', 'message', 'files', 'name', 'email', 'consent'] as const).find((k) => x[k]);
    if (first) { if (!short && ['parts', 'files', 'message'].includes(first)) go(1); focus(first === 'parts' ? 'part_number' : first); return; }
    if (process.env.NEXT_PUBLIC_PREVIEW) { setErr({ form: t(L.prev) }); return; }
    fd.delete('key'); const s = sign(fd); if (!key.current || s !== sent.current) { key.current = fresh(); sent.current = s; } fd.set('key', key.current); keep();
    setBusy(true); who.current = Object.fromEntries(['name', 'email', 'company', 'phone', 'country'].map((k) => [k, v(k)]));
    try {
      const r = await fetch('/api/enquiries', { method: 'POST', body: fd }); const j = await r.json().catch(() => ({}));
      if (r.ok && j.reference) { setRef(j.reference); setStep(1); setNames([]); forget(); key.current = ''; sent.current = ''; if (history.state?.omnexStep) history.replaceState({ omnexStep: 1 }, ''); }
      else if (j.error === 'fields') { setErr({ email: t(L.eMail) }); focus('email'); } else setErr({ form: t(r.status === 429 ? L.eRate : j.error === 'files' ? L.eFile : L.eSrv) });
    } catch { setErr({ form: t(L.eSrv) }); } finally { setBusy(false); }
  }
  if (ref) return (
    <div className="rounded-3xl bg-surface p-8"><h2 ref={done} tabIndex={-1} className="mid outline-none">{t(L.okH)}</h2><p className="mt-4 text-soft">{t(L.okP)}</p><p dir="ltr" className="mt-2 text-2xl font-semibold tracking-tight">{ref}</p><p className="mt-5 max-w-[48ch] text-lg">{t(L.after)}</p>
      <button type="button" className="btn btn-sec mt-6" onClick={() => { back.current = true; setRef(null); requestAnimationFrame(() => { for (const [k, v] of Object.entries(who.current)) { const el = form.current?.elements.namedItem(k); if (el instanceof HTMLInputElement) el.value = v; } }); }}>{t(L.again)}</button></div>
  );
  const F = ({ n, l, e: er, ...p }: { n: string; l: { en: string; ar: string }; e?: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="field"><span>{t(l)}{['company', 'phone', 'country', 'make', 'model', 'quantity'].includes(n) && <span className="font-normal text-soft"> {t(L.opt)}</span>}</span><input maxLength={MAX[n]} id={`${uid}-${n}`} name={n} aria-invalid={!!er} aria-describedby={er ? `${uid}-e-${n}` : undefined} {...p} />{er && <span id={`${uid}-e-${n}`} className="text-bad">{er}</span>}</label>
  );
  const only = service === 'automotive-spare-parts' ? 'truck' : service === 'heavy-machinery-spare-parts' ? 'machine' : null; const cats = categories.filter((c) => !only || c.group === only); const truck = only ?? categories.find((c) => c.id === cat)?.group; const list = truck ? makes[truck] : [...makes.truck, ...makes.machine];
  const Details = <>
    <label className="field sm:col-span-2"><span>{t(L.msg)}</span>{about ? <span className="font-normal text-soft">{t(L.helps)}:{about.send.map((x) => <span key={x.en} className="block">{t(x)}</span>)}</span> : null}{kind === 'parts' && <span className="font-normal text-soft">{t(L.many)}</span>}<textarea name="message" maxLength={4000} aria-invalid={!!err.message} aria-describedby={err.message ? `${uid}-e-message` : undefined} />{err.message && <span id={`${uid}-e-message`} className="text-bad">{err.message}</span>}</label>
    <label className="field sm:col-span-2"><span>{t(L.files)} <span className="font-normal text-soft">{t(L.opt)}</span></span><span className="picker"><b aria-hidden>{t(L.pick)}</b><span dir="auto" className="min-w-0 truncate font-normal text-soft">{names.join(', ')}</span>
      <input name="files" type="file" multiple accept={FILE_TYPES.join(',')} aria-describedby={`${uid}-files`} aria-invalid={!!err.files} onChange={(e) => { const f = [...(e.target.files ?? [])]; setNames(f.map((x) => x.name)); setErr((x) => ({ ...x, files: wrong(f) ?? (f.length > MAX_FILES || f.reduce((n, y) => n + y.size, 0) > MAX_BYTES ? t(L.eFile) : undefined), message: undefined, parts: undefined })); }} /></span><span id={`${uid}-files`} aria-live="polite" className={err.files ? 'break-words text-bad' : 'font-normal text-soft'}>{err.files ?? t(L.fh)}</span></label></>;
  return (
    <form ref={form} onSubmit={submit} onInput={keep} noValidate className="grid gap-6 rounded-3xl bg-surface p-6 sm:grid-cols-2 sm:p-8">
      <input type="hidden" name="locale" value={locale} />
      <div aria-hidden className="absolute -start-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <input type="hidden" name="kind" value={kind} />
      {!short && <div className="sm:col-span-2"><h2 ref={head} tabIndex={-1} className="mid outline-none"><span className="sr-only">{t(L.step)} {step} {t(L.of)} 2: </span>{t(step === 1 ? L.s1 : L.s2)}</h2><div aria-hidden className="mt-4 grid grid-cols-2 gap-2"><span className="h-1 bg-accent-fill" /><span className={`h-1 transition-colors ${step === 2 ? 'bg-accent-fill' : 'bg-line'}`} /></div></div>}
      {!short && <div hidden={step !== 1} className={step === 1 ? 'grid gap-6 sm:col-span-2 sm:grid-cols-2' : ''}>
        {!fixed && brief && <p className="flex flex-wrap items-center gap-x-4 sm:col-span-2"><span className="font-semibold">{t(topics[0].t)}</span><button type="button" className="min-h-11 font-semibold text-accent-text underline underline-offset-4" onClick={() => { setBrief(false); requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('[name=topic]:checked')?.focus()); }}>{t(L.change)}</button></p>}
        {!fixed && !brief && <fieldset className="sm:col-span-2"><legend className="mb-4 text-sm font-semibold">{t(L.kind)}</legend><div className="grid gap-5">{[...groups.map((g) => ({ id: g.id as Topic['g'], t: g.t })), { id: 'with' as const, t: L.withUs }, { id: 'other' as const, t: L.otherG }].map((g) => <div key={g.id} role="group" aria-label={t(g.t)} className="grid gap-2 md:grid-cols-[120px_1fr] md:items-baseline"><span aria-hidden className="text-sm text-soft">{t(g.t)}</span><div className="flex flex-wrap gap-2">{topics.filter((x) => x.g === g.id).map((x) => <label key={x.id} className="choice"><input type="radio" name="topic" value={x.id} checked={topic === x.id} onChange={() => { setTopic(x.id); setCat(''); setErr({}); }} className="sr-only" />{t(x.t)}</label>)}</div></div>)}</div></fieldset>}
        {/* Stays mounted while another topic is picked, so typed details survive. Disabled fields are not sent. */}
        {(!fixed || kind === 'parts') && <fieldset hidden={kind !== 'parts'} disabled={kind !== 'parts'} className="grid min-w-0 gap-6 sm:col-span-2 sm:grid-cols-2">
          {F({ n: 'part_number', l: L.pn, dir: 'ltr', e: err.parts })}{F({ n: 'vin', l: L.vin, dir: 'ltr' })}
          <label className="field"><span>{t(L.category)}</span><select name="category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">{t(L.any)}</option>{cats.map((c) => <option key={c.id} value={c.id}>{t(c.t)}</option>)}</select></label>
          {F({ n: 'make', l: L.make, list: `${uid}-makes` })}<datalist id={`${uid}-makes`}>{list.map((m) => <option key={m} value={m} />)}</datalist>
          {F({ n: 'model', l: L.model })}{F({ n: 'quantity', l: L.qty, inputMode: 'numeric' })}
        </fieldset>}
        {kind === 'electronics' && F({ n: 'quantity', l: L.qty, inputMode: 'numeric' })}
        {Details}
      </div>}
      <div hidden={!short && step !== 2} className={short || step === 2 ? 'grid gap-6 sm:col-span-2 sm:grid-cols-2' : ''}>
        {F({ n: 'name', l: L.name, autoComplete: 'name', required: true, e: err.name })}{F({ n: 'email', l: L.email, type: 'email', autoComplete: 'email', dir: 'ltr', required: true, e: err.email })}
        {F({ n: 'company', l: L.company, autoComplete: 'organization' })}{F({ n: 'phone', l: L.phone, type: 'tel', autoComplete: 'tel', dir: 'ltr' })}
        {fixed !== 'general' && F({ n: 'country', l: L.country, autoComplete: 'country-name' })}
        {short && Details}
        <div className="sm:col-span-2"><label className="flex items-start gap-3 text-sm text-soft"><input name="consent" type="checkbox" aria-invalid={!!err.consent} aria-describedby={err.consent ? `${uid}-e-consent` : undefined} className="mt-1 size-5 shrink-0 accent-[var(--accent-fill)]" /><span>{t(L.consent)} <Link className="text-accent-text underline underline-offset-4" href={`/${locale}/legal/privacy`} target="_blank">{t(L.pp)}</Link>{locale === 'ar' ? '' : ' '}{t(L.consent2)}</span></label>{err.consent && <p id={`${uid}-e-consent`} className="mt-2 text-sm text-bad">{err.consent}</p>}</div>
      </div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2"><button className="btn btn-pri min-w-44" disabled={busy}>{t(!short && step === 1 ? L.next : busy ? L.sending : L.send)}</button>{!short && step === 2 && <button type="button" className="btn btn-sec" onClick={() => go(1)}>{t(L.back)}</button>}<p role="alert" className="max-w-[48ch] text-sm text-bad">{err.form}</p></div>
    </form>
  );
}

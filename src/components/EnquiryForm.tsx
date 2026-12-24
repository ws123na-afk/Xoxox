'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { categories, makes } from '@/content/parts';
import { FILE_TYPES, kinds, MAX_BYTES, MAX_FILES, type Kind } from '@/lib/enquiry';
import { T, tr, type Locale } from '@/lib/i18n';

const KT: Record<Kind, { en: string; ar: string }> = {
  parts: T('Spare parts', 'قطع غيار'), software: T('Software, app or website', 'برمجيات أو تطبيق أو موقع'), iot: T('GPS, TPMS or sensors (register interest)', 'أجهزة تتبع وحساسات (تسجيل اهتمام)'), brokerage: T('Brokerage or sourcing', 'وساطة أو توريد'),
  supplier: T('Register as a supplier', 'التسجيل كمورّد'), distributor: T('Become a distributor', 'طلب توزيع'), commerce: T('Online store or marketplace (register interest)', 'متجر أو سوق إلكتروني (تسجيل اهتمام)'), general: T('Something else', 'أمر آخر'),
};
const L = {
  gPart: T('The part', 'القطعة'), gYou: T('You', 'بياناتك'),
  kind: T('What is this about?', 'ما موضوع الطلب؟'), name: T('Your name', 'الاسم'), email: T('Email', 'البريد الإلكتروني'), company: T('Company', 'الشركة'), phone: T('Phone or WhatsApp', 'الهاتف أو واتساب'), country: T('Country', 'الدولة'),
  category: T('Category', 'الفئة'), any: T('Not sure', 'غير متأكد'), make: T('Make', 'الماركة'), model: T('Model', 'الموديل'), pn: T('Part number', 'رقم القطعة'), vin: T('VIN or machine serial', 'رقم الهيكل أو التسلسلي'), qty: T('Quantity', 'الكمية'),
  msg: T('Details', 'التفاصيل'), files: T('Photos or documents', 'صور أو مستندات'), fh: T('Up to 5 files, 10 MB in total. JPG, PNG, WebP or PDF.', 'حتى 5 ملفات بحجم إجمالي 10 ميغابايت. JPG أو PNG أو WebP أو PDF.'),
  send: T('Send request', 'إرسال الطلب'), sending: T('Sending…', 'جارٍ الإرسال…'), consent: T('OMNEX may use these details to answer this request, as described in the', 'أوافق على استخدام أومنيكس لهذه البيانات للرد على طلبي وفق'), pp: T('privacy policy', 'سياسة الخصوصية'),
  okH: T('Request received', 'تم استلام الطلب'), okP: T('Keep this reference and quote it if you contact us:', 'احتفظ بهذا الرقم المرجعي واذكره عند التواصل معنا:'), again: T('Send another request', 'إرسال طلب آخر'),
  eName: T('Enter your name.', 'أدخل اسمك.'), eMail: T('Enter an email address we can reply to.', 'أدخل بريداً إلكترونياً صحيحاً للرد عليك.'), eCons: T('Tick the box so we may use your details to reply.', 'ضع علامة الموافقة لنتمكن من الرد عليك.'), eFile: T('Remove a file: at most 5, 10 MB in total, JPG, PNG, WebP or PDF.', 'احذف ملفاً: بحد أقصى 5 ملفات و10 ميغابايت، JPG أو PNG أو WebP أو PDF.'),
  eParts: T('Give a part number, a VIN or serial, a photo, or describe the part.', 'أدخل رقم القطعة أو الهيكل، أو أرفق صورة، أو صف القطعة.'),
  eRate: T('Too many requests from this connection. Try again in an hour.', 'طلبات كثيرة من هذا الاتصال. حاول بعد ساعة.'), eSrv: T('We could not save your request. Your text is still here, so please try again.', 'تعذّر حفظ طلبك. ما كتبته ما زال هنا، حاول مرة أخرى.'),
  prev: T('This is a design preview, so nothing was sent. The form saves requests when the site runs on its own server.', 'هذه معاينة للتصميم ولم يُرسل شيء. يحفظ النموذج الطلبات عند تشغيل الموقع على خادمه.'),
};
type Errs = Partial<Record<'name' | 'email' | 'consent' | 'files' | 'parts' | 'form', string>>;

export function EnquiryForm({ locale, fixed }: { locale: Locale; fixed?: Kind }) {
  const t = (x: { en: string; ar: string }) => tr(x, locale); const sp = useSearchParams();
  const [kind, setKind] = useState<Kind>(fixed ?? 'parts'); const [cat, setCat] = useState(''); const [err, setErr] = useState<Errs>({}); const [busy, setBusy] = useState(false); const [ref, setRef] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null); const done = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const k = sp?.get('kind') as Kind | null; if (!fixed && k && kinds.includes(k)) setKind(k); const c = sp?.get('category'); if (c && categories.some((x) => x.id === c)) setCat(c);
    const f = form.current; const put = (n: string, v: string | null | undefined) => { const el = f?.elements.namedItem(n); if (v && el instanceof HTMLElement && 'value' in el) (el as HTMLInputElement).value = v; };
    put('part_number', sp?.get('number')); put('make', sp?.get('make')); put('message', sp?.get('part'));
  }, [sp, fixed]);
  useEffect(() => { if (ref) done.current?.focus(); }, [ref]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return; const fd = new FormData(e.currentTarget); const v = (k: string) => String(fd.get(k) ?? '').trim();
    const files = (fd.getAll('files') as File[]).filter((f) => f.size); fd.delete('files'); files.forEach((f) => fd.append('files', f)); const x: Errs = {};
    if (v('name').length < 2) x.name = t(L.eName); if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v('email'))) x.email = t(L.eMail); if (!fd.get('consent')) x.consent = t(L.eCons);
    if (files.length > MAX_FILES || files.reduce((s, f) => s + f.size, 0) > MAX_BYTES || files.some((f) => !FILE_TYPES.includes(f.type))) x.files = t(L.eFile);
    if (kind === 'parts' && !v('part_number') && !v('vin') && !v('message') && !files.length) x.parts = t(L.eParts);
    setErr(x); const first = (['parts', 'name', 'email', 'files', 'consent'] as const).find((k) => x[k]);
    if (first) { (form.current?.elements.namedItem(first === 'parts' ? 'part_number' : first) as HTMLElement | null)?.focus(); return; }
    if (process.env.NEXT_PUBLIC_PREVIEW) { setErr({ form: t(L.prev) }); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/enquiries', { method: 'POST', body: fd }); const j = await r.json().catch(() => ({}));
      if (r.ok && j.reference) setRef(j.reference); else setErr({ form: t(r.status === 429 ? L.eRate : j.error === 'files' ? L.eFile : L.eSrv) });
    } catch { setErr({ form: t(L.eSrv) }); } finally { setBusy(false); }
  }
  if (ref) return (
    <div className="border border-line bg-surface p-8"><h2 ref={done} tabIndex={-1} className="mid outline-none">{t(L.okH)}</h2><p className="mt-4 text-soft">{t(L.okP)}</p><p dir="ltr" className="mt-2 text-[28px] font-semibold tracking-tight">{ref}</p>
      <button type="button" className="btn btn-sec mt-7" onClick={() => setRef(null)}>{t(L.again)}</button></div>
  );
  const F = ({ n, l, e: er, ...p }: { n: string; l: { en: string; ar: string }; e?: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="field"><span>{t(l)}</span><input id={`q-${n}`} name={n} aria-invalid={!!er} aria-describedby={er ? `e-${n}` : undefined} {...p} />{er && <span id={`e-${n}`} className="text-bad">{er}</span>}</label>
  );
  const truck = categories.find((c) => c.id === cat)?.group; const list = truck ? makes[truck] : [...makes.truck, ...makes.machine];
  return (
    <form ref={form} onSubmit={submit} noValidate className="grid gap-5 border border-line bg-surface p-5 sm:grid-cols-2 sm:p-8">
      <input type="hidden" name="locale" value={locale} />
      <div aria-hidden className="absolute -start-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {fixed ? <input type="hidden" name="kind" value={fixed} /> : <label className="field sm:col-span-2"><span>{t(L.kind)}</span><select id="q-kind" name="kind" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>{kinds.map((k) => <option key={k} value={k}>{t(KT[k])}</option>)}</select></label>}
      {kind === 'parts' && <><p className="mid font-semibold sm:col-span-2">{t(L.gPart)}</p>
        <label className="field"><span>{t(L.category)}</span><select id="q-category" name="category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">{t(L.any)}</option>{categories.map((c) => <option key={c.id} value={c.id}>{t(c.t)}</option>)}</select></label>
        {F({ n: 'make', l: L.make, list: 'makes' })}<datalist id="makes">{list.map((m) => <option key={m} value={m} />)}</datalist>
        {F({ n: 'model', l: L.model })}{F({ n: 'part_number', l: L.pn, dir: 'ltr', e: err.parts })}{F({ n: 'vin', l: L.vin, dir: 'ltr' })}{F({ n: 'quantity', l: L.qty, inputMode: 'numeric' })}
      </>}
      <p className="mid border-t border-line pt-5 font-semibold sm:col-span-2">{t(L.gYou)}</p>
      {F({ n: 'name', l: L.name, autoComplete: 'name', required: true, e: err.name })}{F({ n: 'email', l: L.email, type: 'email', autoComplete: 'email', dir: 'ltr', required: true, e: err.email })}
      {F({ n: 'company', l: L.company, autoComplete: 'organization' })}{F({ n: 'phone', l: L.phone, type: 'tel', autoComplete: 'tel', dir: 'ltr' })}
      <label className="field sm:col-span-2"><span>{t(L.msg)}</span><textarea id="q-message" name="message" maxLength={4000} /></label>
      <label className="field sm:col-span-2"><span>{t(L.files)}</span><input id="q-files" name="files" type="file" multiple accept={FILE_TYPES.join(',')} aria-describedby="files-help" aria-invalid={!!err.files} className="!py-2.5" /><span id="files-help" className={err.files ? 'text-bad' : 'font-normal text-soft'}>{err.files ?? t(L.fh)}</span></label>
      <div className="sm:col-span-2"><label className="flex items-start gap-3 text-[15px] text-soft"><input id="q-consent" name="consent" type="checkbox" aria-invalid={!!err.consent} className="mt-1 size-5 shrink-0 accent-[var(--accent)]" /><span>{t(L.consent)} <Link className="text-accent-text underline underline-offset-4" href={`/${locale}/legal/privacy`}>{t(L.pp)}</Link>.</span></label>{err.consent && <p className="mt-2 text-[14.5px] text-bad">{err.consent}</p>}</div>
      <div className="flex flex-wrap items-center gap-5 sm:col-span-2"><button className="btn btn-pri min-w-44" disabled={busy}>{t(busy ? L.sending : L.send)}</button><p role="alert" className="max-w-[48ch] text-[15px] text-bad">{err.form}</p></div>
    </form>
  );
}

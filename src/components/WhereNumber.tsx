import { grades, plates } from '@/content/parts';
import { T, tr, type Locale } from '@/lib/i18n';

/** Generic machine data plate. The two marked fields are the ones we need. */
export function DataPlate({ locale }: { locale: Locale }) {
  const f = [['MODEL', 0], ['SERIAL NO.', 1], ['YEAR', 0], ['ENGINE NO.', 1]] as const;
  return (
    <figure>
      <div dir="ltr" className="relative max-w-[420px] rounded-[6px] border border-[#7d8a9d] bg-[#c4cdd8] p-7 text-[#0a1322]">
        {['start-2 top-2', 'end-2 top-2', 'start-2 bottom-2', 'end-2 bottom-2'].map((c) => <span key={c} aria-hidden className={`absolute size-3 rounded-full border border-[#5b6a80] bg-[#e6eaf0] ${c}`} />)}
        <dl className="grid gap-2">{f.map(([k, need]) => <div key={k} className="grid grid-cols-[108px_1fr] items-center gap-3"><dt className="text-[14px] font-semibold">{k}</dt><dd className={`h-10 border bg-[#e6eaf0] ${need ? 'border-[3px] border-[#1668ec]' : 'border-[#7d8a9d]'}`} /></div>)}</dl>
      </div>
      <figcaption className="mt-3 max-w-[44ch] text-[15.5px] text-soft">{tr(T('Photograph the whole plate. We need the two fields marked in blue.', 'صوّر اللوحة كاملة. نحتاج الحقلين المحددين بالأزرق.'), locale)}</figcaption>
    </figure>
  );
}
export function WhereNumber({ locale }: { locale: Locale }) {
  return <dl className="border-t-2 border-ink">{plates.map((x) => <div key={x.t.en} className="border-b border-line py-3.5"><dt className="font-semibold">{tr(x.t, locale)}</dt><dd className="text-soft">{tr(x.p, locale)}</dd></div>)}</dl>;
}
export function Grades({ locale }: { locale: Locale }) {
  const h = [T('Grade', 'الدرجة'), T('Who makes it', 'من يصنعها'), T('When it makes sense', 'متى تناسبك')];
  return <table className="tbl"><thead><tr>{h.map((x) => <th key={x.en} scope="col">{tr(x, locale)}</th>)}</tr></thead><tbody>{grades.map((g) => <tr key={g.t.en}><td className="text-[20px] font-semibold">{tr(g.t, locale)}</td><td data-l={tr(h[1], locale)}>{tr(g.by, locale)}</td><td data-l={tr(h[2], locale)}>{tr(g.when, locale)}</td></tr>)}</tbody></table>;
}

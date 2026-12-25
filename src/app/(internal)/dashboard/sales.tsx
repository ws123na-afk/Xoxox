import Link from 'next/link';
import { asMember } from '@/lib/auth';
import type { Q } from '@/lib/db';
import { day, Panel, Status, today } from '../parts';
import { ActionForm } from '../ui';
import { taxSettingsAction, voidAction } from '../sales-actions';

type Rec = Record<string, unknown>;
/** Two decimals always: these are documents, not summaries. */
export const aed = (v: unknown) => `AED ${Number(v ?? 0).toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const n = (v: unknown) => Number(v ?? 0);
const gross = (amount: unknown, rate: unknown) => Math.round(n(amount) * (100 + n(rate))) / 100;

/** Status moves and locks for these modules, merged into the record page. Paid, shipped and invoiced are set by the database, never by a button. */
export const SALES = {
  next: {
    'sales-orders': { open: ['cancelled'], partly_shipped: [], shipped: [], invoiced: ['closed'], closed: [], cancelled: [] },
    shipments: { preparing: ['shipped'], shipped: ['delivered'], delivered: [] },
    invoices: { draft: ['issued'], issued: [], partly_paid: [], paid: [], void: [] }, bills: { draft: ['issued'], issued: [], partly_paid: [], paid: [], void: [] },
    payments: { recorded: [], submitted: ['approved', 'rejected'], approved: [], rejected: [], void: [] },
  } as Record<string, Record<string, string[]>>,
  verb: { 'sales-orders': { cancelled: 'Cancel order', closed: 'Close order' }, shipments: { shipped: 'Mark as shipped', delivered: 'Mark as delivered' }, invoices: { issued: 'Issue' }, bills: { issued: 'Record bill' }, payments: { approved: 'Approve', rejected: 'Reject' } } as Record<string, Record<string, string>>,
  locked: (slug: string, st: string) => ((slug === 'invoices' || slug === 'bills') && st !== 'draft') || slug === 'payments' || (slug === 'sales-orders' && ['cancelled', 'closed'].includes(st)) || (slug === 'shipments' && st === 'delivered'),
};

export async function salesData(q: Q, slug: string, id: string) {
  switch (slug) {
    case 'quotations': return { so: (await q<{ id: string; number: string }>('select id, number from sales_orders where quotation_id=$1', [id]))[0] ?? null };
    case 'sales-orders': return { ship: await q('select id, number, status, carrier, tracking, shipped_on, complete from shipments where sales_order_id=$1 and archived_at is null order by created_at', [id]), inv: await q("select id, number, kind, status, subtotal, total, paid_amount from invoices where sales_order_id=$1 and archived_at is null order by created_at", [id]), issues: await q("select m.id, m.product_name, m.quantity, m.moved_on::text moved_on from stock_movements_read m join sales_orders o on o.quotation_id=m.quotation_id where o.id=$1 and m.kind='issue' order by m.moved_on, m.created_at", [id]) };
    case 'invoices': return { pay: await q("select id, number, amount, paid_on, method, status from payments where invoice_id=$1 order by created_at", [id]), cn: await q('select id, number, status, total from invoices where credits_invoice_id=$1 and archived_at is null order by created_at', [id]), of: (await q<{ id: string; number: string }>('select o.id, o.number from invoices i join invoices o on o.id=i.credits_invoice_id where i.id=$1', [id]))[0] ?? null, s: (await q<Rec>('select vat_registered, company_trn, company_address from settings'))[0] };
    case 'bills': return { pay: await q("select id, number, amount, paid_on, method, status from payments where bill_id=$1 order by created_at", [id]) };
    case 'payments': return { doc: (await q<{ href: string; number: string | null }>("select '/dashboard/invoices/'||i.id href, i.number from payments p join invoices i on i.id=p.invoice_id where p.id=$1 union all select '/dashboard/bills/'||b.id, b.number from payments p join bills b on b.id=p.bill_id where p.id=$1", [id]))[0] ?? null };
    default: return null;
  }
}

const Rows = ({ items }: { items: [string, string, boolean?][] }) => <dl className="grid gap-2 tabular-nums">{items.map(([k, v, strong]) => <div key={k} className={`flex justify-between gap-4 ${strong ? 'border-t border-line pt-2 font-semibold' : ''}`}><dt className={strong ? '' : 'text-soft'}>{k}</dt><dd>{v}</dd></div>)}</dl>;
const List = ({ rows, base, empty }: { rows: Rec[]; base: string; empty: string }) => rows.length ? <ul className="divide-y divide-line">{rows.map((x) => <li key={String(x.id)}><Link href={`/dashboard/${base}/${x.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 hover:text-accent-text"><span>{String(x.number ?? 'Draft')}{x.kind === 'credit_note' ? ' (credit note)' : ''}{x.amount ? `, ${aed(x.amount)}` : x.total ? `, ${aed(x.total)}` : ''}{x.carrier ? `, ${x.carrier}` : ''}</span><Status v={x.status} /></Link></li>)}</ul> : <p className="text-soft">{empty}</p>;
function Void({ slug, id, what }: { slug: string; id: string; what: string }) {
  return <ActionForm action={voidAction.bind(null, slug, id)} className="mt-5 grid gap-3 border-t border-line pt-5"><label className="field">Void this {what}<textarea id="void-reason" name="reason" required className="!min-h-20" placeholder="Why" /><span className="font-normal text-soft">It stays on record with the reason. This cannot be undone.</span></label><button className="btn btn-sec justify-self-start">Void</button></ActionForm>;
}

/** Side panels for quotations, sales orders, invoices, bills and payments. Shareholders only: staff never see these amounts. */
export function SalesPanels({ slug, id, row, data, share }: { slug: string; id: string; row: Rec; data: NonNullable<Awaited<ReturnType<typeof salesData>>>; share: boolean }) {
  if (!share) return null; const st = String(row.status); const d = data as Rec & { ship?: Rec[]; inv?: Rec[]; pay?: Rec[]; cn?: Rec[] };
  if (slug === 'quotations') { const so = d.so as { id: string; number: string } | null; return <Panel t="Order and printout">{so ? <p>Sales order <Link className="text-accent-text underline underline-offset-4" href={`/dashboard/sales-orders/${so.id}`}>{so.number}</Link></p> : st === 'accepted' ? <Link className="btn btn-pri" href={`/dashboard/sales-orders/new?quotation_id=${id}&vat_rate=5`}>Make sales order</Link> : <p className="text-soft">Once the quotation is accepted, make the sales order from here.</p>}<Link className="btn btn-sec mt-4" href={`/dashboard/quotations/${id}/print`}>Print or save as PDF</Link></Panel>; }
  if (slug === 'sales-orders') {
    const total = gross(row.amount, row.vat_rate), inv = d.inv!.filter((x) => ['issued', 'partly_paid', 'paid'].includes(String(x.status))); const sign = (x: Rec) => (x.kind === 'credit_note' ? -1 : 1);
    const invoiced = inv.reduce((s, x) => s + sign(x) * n(x.total), 0), invSub = inv.reduce((s, x) => s + sign(x) * n(x.subtotal), 0), paid = inv.reduce((s, x) => s + n(x.paid_amount), 0); const shipped = d.ship!.filter((x) => x.status !== 'preparing').length; const open = !['cancelled', 'closed'].includes(st); const rest = Math.max(0, n(row.amount) - invSub);
    return <><Panel t="Order"><Rows items={[['Before VAT', aed(row.amount)], [`VAT at ${row.vat_rate}%`, aed(total - n(row.amount))], ['Total', aed(total), true], ['Invoiced', aed(invoiced)], ['Paid', aed(paid)], ['Shipments sent', `${shipped} of ${d.ship!.length}`]]} />
      {open && <div className="mt-5 flex flex-wrap gap-2"><Link className="btn btn-sec !min-h-11 !px-4" href={`/dashboard/shipments/new?sales_order_id=${id}`}>Add shipment</Link>{invSub < n(row.amount) && <Link className="btn btn-pri !min-h-11 !px-4" href={`/dashboard/invoices/new?${new URLSearchParams({ kind: 'invoice', sales_order_id: id, description: String(row.description ?? ''), subtotal: rest.toFixed(2), vat_rate: String(row.vat_rate) })}`}>Prepare invoice</Link>}</div>}</Panel>
      <Panel t="Shipments"><List rows={d.ship!} base="shipments" empty="Nothing shipped yet." /></Panel>
      <Panel t="Parts taken from stock">{(d.issues as Rec[]).length ? <ul className="divide-y divide-line">{(d.issues as Rec[]).map((x) => <li key={String(x.id)}><Link href={`/dashboard/stock-movements/${x.id}`} className="flex flex-wrap justify-between gap-2 py-2.5 hover:text-accent-text"><span>{String(x.product_name)}, {Math.abs(n(x.quantity))} units</span><span className="text-soft">{day(x.moved_on)}</span></Link></li>)}</ul> : <p className="text-soft">None recorded. The order has one amount, not part lines, so record each part you send as an issue against its quotation.</p>}{open && <Link className="btn btn-sec mt-4 !min-h-11 !px-4" href={`/dashboard/stock-movements/new?${new URLSearchParams({ kind: 'issue', quotation_id: String(row.quotation_id) })}`}>Record parts issued</Link>}</Panel><Panel t="Invoices"><List rows={d.inv!} base="invoices" empty="Not invoiced yet." /></Panel></>;
  }
  if (slug === 'invoices') {
    const credit = row.kind === 'credit_note', s = d.s as Rec, issued = ['issued', 'partly_paid', 'paid'].includes(st); const bal = n(row.total) - n(row.paid_amount) - n(row.credited_amount); const of = d.of as { id: string; number: string } | null;
    const warn = st === 'draft' ? [s.vat_registered === null && 'VAT registration is not set in People and settings, so the printout says Invoice, not Tax Invoice.', s.vat_registered === true && !s.company_trn && 'Issuing is blocked until the company TRN is added in People and settings.', s.vat_registered === false && n(row.vat) > 0 && 'The company is set as not VAT registered, so an invoice with VAT cannot be issued.', !s.company_address && 'The company address is not set in People and settings.'].filter(Boolean) as string[] : [];
    return <><Panel t={credit ? 'Credit note' : 'Amounts'}><Rows items={[['Before VAT', aed(row.subtotal)], [`VAT at ${row.vat_rate}%`, aed(row.vat)], ['Total', aed(row.total), true], ...(credit ? [] : [['Credited', aed(row.credited_amount)], ['Paid', aed(row.paid_amount)], ['Balance due', aed(issued ? bal : row.total), true]] as [string, string, boolean?][])]} />
      {credit && of && <p className="mt-3">Corrects <Link className="text-accent-text underline underline-offset-4" href={`/dashboard/invoices/${of.id}`}>{of.number}</Link></p>}
      {!!warn.length && <ul className="mt-4 grid gap-2 text-[15px] text-warn">{warn.map((w) => <li key={w}>{w}</li>)}</ul>}
      {st === 'void' && <p className="mt-4 text-[15px] text-bad">Void: {String(row.void_reason ?? '')}</p>}
      <div className="mt-5 flex flex-wrap gap-2">{!credit && ['issued', 'partly_paid'].includes(st) && bal > 0 && <Link className="btn btn-pri !min-h-11 !px-4" href={`/dashboard/payments/new?invoice_id=${id}&amount=${bal.toFixed(2)}&paid_on=${today()}&method=bank_transfer`}>Record payment</Link>}<Link className="btn btn-sec !min-h-11 !px-4" href={`/dashboard/invoices/${id}/print`}>Print or save as PDF</Link>{!credit && issued && bal > 0 && <Link className="btn btn-sec !min-h-11 !px-4" href={`/dashboard/invoices/new?${new URLSearchParams({ kind: 'credit_note', credits_invoice_id: id, division: String(row.division), description: `Correction to ${row.number}`, vat_rate: String(row.vat_rate) })}`}>Raise credit note</Link>}</div>
      {issued && !n(row.paid_amount) && !n(row.credited_amount) && <Void slug="invoices" id={id} what={credit ? 'credit note' : 'invoice'} />}</Panel>
      {!credit && <Panel t="Payments received"><List rows={d.pay!} base="payments" empty="None yet." /></Panel>}{!credit && !!d.cn!.length && <Panel t="Credit notes"><List rows={d.cn!} base="invoices" empty="" /></Panel>}</>;
  }
  if (slug === 'bills') {
    const bal = n(row.total) - n(row.paid_amount);
    return <><Panel t="Amounts"><Rows items={[['Before VAT', aed(row.subtotal)], [`VAT at ${row.vat_rate}%`, aed(row.vat)], ['Total', aed(row.total), true], ['Paid', aed(row.paid_amount)], ['Balance due', aed(bal), true]]} />{st === 'void' && <p className="mt-4 text-[15px] text-bad">Void: {String(row.void_reason ?? '')}</p>}
      {['issued', 'partly_paid'].includes(st) && bal > 0 && <Link className="btn btn-pri mt-5 !min-h-11 !px-4" href={`/dashboard/payments/new?bill_id=${id}&amount=${bal.toFixed(2)}&paid_on=${today()}&method=bank_transfer`}>Record payment out</Link>}
      {['issued', 'partly_paid', 'paid'].includes(st) && !n(row.paid_amount) && <Void slug="bills" id={id} what="bill" />}</Panel><Panel t="Payments out"><List rows={d.pay!} base="payments" empty="None yet. A payment counts once another shareholder approves it." /></Panel></>;
  }
  if (slug === 'payments') { const doc = d.doc as { href: string; number: string | null } | null; return <Panel t={row.direction === 'out' ? 'Money out' : 'Money in'}>{doc && <p>For <Link className="text-accent-text underline underline-offset-4" href={doc.href}>{doc.number ?? 'the document'}</Link></p>}{st === 'void' && <p className="mt-3 text-[15px] text-bad">Void: {String(row.void_reason ?? '')}</p>}{['recorded', 'submitted', 'approved'].includes(st) && <Void slug="payments" id={id} what="payment" />}</Panel>; }
  return null;
}

/** Tax details on People and settings. Empty until the owners fill them in. */
export async function TaxSettings() {
  const s = (await asMember((q) => q<{ company_trn: string | null; company_address: string | null; vat_registered: boolean | null }>('select company_trn, company_address, vat_registered from settings')))[0];
  return <Panel t="Tax details for invoices"><ActionForm action={taxSettingsAction} className="grid gap-5"><label className="field">Registered for VAT<select id="vat_registered" name="vat_registered" defaultValue={s.vat_registered === null ? '' : s.vat_registered ? 'yes' : 'no'}><option value="">Not decided yet</option><option value="yes">Yes</option><option value="no">No</option></select><span className="font-normal text-soft">Your accountant confirms this. While it is Yes, a tax invoice cannot be issued without the TRN. While it is No, no VAT can be charged.</span></label>
    <label className="field">Company TRN<input id="company_trn" name="company_trn" inputMode="numeric" defaultValue={s.company_trn ?? ''} /><span className="font-normal text-soft">15 digits, from the FTA registration certificate.</span></label><label className="field">Company address on invoices<textarea id="company_address" name="company_address" defaultValue={s.company_address ?? ''} /></label><button className="btn btn-pri justify-self-start">Save</button></ActionForm>
    <p className="mt-4 text-[15px] text-soft">Issued invoices keep the details they were issued with. Changes apply to the next invoice.</p></Panel>;
}

const BUCKETS = [['not_due', 'Not yet due'], ['d1_30', '1 to 30 days overdue'], ['d31_60', '31 to 60 days'], ['d61_90', '61 to 90 days'], ['d90_plus', 'More than 90 days']] as const;
/** What customers owe and what we owe suppliers, by how late it is (buckets as in Stripe's collections report). */
export async function Ageing() {
  const x = await asMember(async (q) => ({ b: await q<{ side: string; bucket: string; n: number; s: string }>('select side, bucket, count(*)::int n, sum(balance)::text s from ageing group by 1, 2'), late: await q<{ side: string; id: string; number: string; party: string; due: string; balance: string; late: number }>('select side, id, number, party, due::text due, balance::text balance, late from ageing where late > 0 order by late desc limit 10') }));
  const cell = (side: string, b: string) => x.b.find((r) => r.side === side && r.bucket === b); const sum = (side: string) => x.b.filter((r) => r.side === side).reduce((a, r) => a + n(r.s), 0);
  return <Panel t="Money owed, by age" className="xl:col-span-2"><div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Receivables and payables by age"><table className="tbl tabular-nums md:[&_:is(th,td):not(:first-child)]:text-end"><thead><tr><th scope="col">Age</th><th scope="col">Customers owe us</th><th scope="col">We owe suppliers</th></tr></thead>
    <tbody>{BUCKETS.map(([b, l]) => <tr key={b}><td>{l}</td>{['receivable', 'payable'].map((side) => { const c = cell(side, b); return <td key={side} data-l={side === 'receivable' ? 'Customers owe us' : 'We owe suppliers'}>{c ? `${aed(c.s)} (${c.n})` : '-'}</td>; })}</tr>)}<tr className="font-semibold"><td>Total</td><td data-l="Customers owe us">{aed(sum('receivable'))}</td><td data-l="We owe suppliers">{aed(sum('payable'))}</td></tr></tbody></table></div>
    {x.late.length ? <><h3 className="mt-6 text-[17px]">Most overdue</h3><ul className="mt-2 divide-y divide-line">{x.late.map((r) => <li key={r.id}><Link className="flex flex-wrap justify-between gap-2 py-2.5 hover:text-accent-text" href={`/dashboard/${r.side === 'receivable' ? 'invoices' : 'bills'}/${r.id}`}><span>{r.number}, {r.party}{r.side === 'payable' ? ' (supplier)' : ''}</span><span className="tabular-nums text-soft">{aed(r.balance)}, due {day(r.due)}, {r.late} days late</span></Link></li>)}</ul></> : <p className="mt-4 text-soft">{x.b.length ? 'Nothing is overdue.' : 'Nothing is owed either way. Amounts appear here once invoices or supplier bills are issued.'}</p>}
    <p className="mt-4 text-[15px] text-soft">An invoice without a due date counts as due on its issue date. Void invoices and drafts are not included.</p></Panel>;
}

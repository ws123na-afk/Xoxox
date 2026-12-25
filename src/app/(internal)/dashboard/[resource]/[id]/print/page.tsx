import Link from 'next/link';
import { notFound } from 'next/navigation';
import { asMember } from '@/lib/auth';
import { requestDataReady } from '../../../requests-sync';
import { company } from '@/content/site';
import { day } from '../../../../parts';
import { PrintButton } from '../../../../ui';
import { aed } from '../../../sales';

type Rec = Record<string, unknown>;
const num = (v: unknown) => Number(v ?? 0);
const amt = (v: number) => v.toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** A printable invoice, credit note or quotation. The browser saves it as PDF, so no paid service or PDF library is needed.
 *  Shows the UAE tax invoice particulars (Executive Regulation Art. 59): the words Tax Invoice, supplier name, address and TRN,
 *  buyer, number, dates, description, VAT rate and amount in AED, and the total. Missing company facts are flagged, never filled in. */
export default async function Print({ params }: { params: Promise<{ resource: string; id: string }> }) {
  await requestDataReady(); // erased requests are erased before anything is read; nothing is shown if that fails
  const { resource, id } = await params; if (!['invoices', 'quotations'].includes(resource) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = await asMember(async (q, m) => {
    if (m.role !== 'shareholder') return null; // prices are owner-only
    const [row] = await q<Rec>(`select * from public.${resource === 'quotations' ? 'quotations_read' : 'invoices'} where id=$1`, [id]); if (!row) return null;
    const [s] = await q<Rec>('select company_trn, company_address, vat_registered from settings');
    const [c] = row.customer_id ? await q<Rec>('select name, address, trn from customers where id=$1', [row.customer_id]) : [null];
    const [of] = row.credits_invoice_id ? await q<Rec>('select number, issue_date::text issue_date from invoices where id=$1', [row.credits_invoice_id]) : [null];
    return { row, s, c, of };
  }); if (!d) notFound(); const { row, s, c, of } = d;
  const quote = resource === 'quotations', issued = !quote && row.status !== 'draft', credit = row.kind === 'credit_note', sign = credit ? -1 : 1;
  // an issued invoice prints what it was issued with; a draft or quotation prints today's settings
  const seller = issued ? { address: row.seller_address, trn: row.seller_trn, reg: row.seller_vat_registered } : { address: s.company_address, trn: s.company_trn, reg: s.vat_registered };
  const buyer = issued ? { name: row.buyer_name, address: row.buyer_address, trn: row.buyer_trn } : { name: c?.name, address: c?.address, trn: c?.trn };
  const title = quote ? 'Quotation' : seller.reg === true ? (credit ? 'Tax Credit Note' : 'Tax Invoice') : credit ? 'Credit Note' : 'Invoice';
  const rate = quote ? (seller.reg === true ? 5 : 0) : num(row.vat_rate); const sub = num(quote ? row.price : row.subtotal); const vat = quote ? Math.round(sub * rate) / 100 : num(row.vat); const total = quote ? sub + vat : num(row.total);
  const warn = [
    !quote && row.status === 'draft' && 'Draft. It has no number yet and must not be sent. Issue it first.',
    row.status === 'void' && `Void: ${row.void_reason ?? ''}`,
    seller.reg === null && (quote ? 'VAT registration is not set in People and settings, so no VAT is shown.' : 'VAT registration is not set in People and settings, so this is not titled Tax Invoice.'),
    seller.reg === true && !seller.trn && 'TRN not set.', !seller.address && 'Company address not set.', !buyer.address && 'Customer address not set.',
  ].filter(Boolean) as string[];
  const back = `/dashboard/${resource}/${id}`;
  return <article className="mx-auto max-w-[820px] bg-surface p-6 text-ink md:p-10 print:max-w-none print:p-0 print:text-[12px]">
    <style>{'@page { size: A4; margin: 16mm } @media print { body { background: #fff } }'}</style>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden"><Link href={back} className="inline-flex min-h-11 items-center text-[15px] text-soft underline underline-offset-4 hover:text-ink">Back to the record</Link><PrintButton /></div>
    {!!warn.length && <ul role="status" className="mb-6 grid gap-1 rounded-[4px] border border-current p-4 text-[15px] text-bad print:text-[12px]">{warn.map((w) => <li key={w}>{w}</li>)}</ul>}
    <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6"><div><h1 className="text-[clamp(26px,4vw,34px)] print:text-[24px]">{title}</h1><p className="mt-1 text-soft">{quote ? String(row.number) : String(row.number ?? 'Not issued')}</p></div>
      <div className="max-w-[44ch] text-end"><p className="font-semibold">{company.legalName}</p>{!!seller.address && <p className="whitespace-pre-line">{String(seller.address)}</p>}{seller.reg === true && <p>TRN {seller.trn ? String(seller.trn) : 'not set'}</p>}</div></header>
    <section className="grid gap-6 border-b border-line py-6 sm:grid-cols-2"><div><h2 className="text-[13px] uppercase tracking-wide text-soft">{quote ? 'Prepared for' : 'Bill to'}</h2><p className="mt-1 font-semibold">{String(buyer.name ?? 'Customer not set')}</p>{!!buyer.address && <p className="whitespace-pre-line">{String(buyer.address)}</p>}{!!buyer.trn && <p>TRN {String(buyer.trn)}</p>}</div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 sm:justify-self-end">{(quote ? [['Date', day(row.created_at)], ['Valid until', day(row.valid_until)], ['Lead time', row.lead_time], ['Warranty', row.warranty]] : [['Issue date', issued ? day(row.issue_date) : 'Not issued'], ['Date of supply', day(row.supply_date ?? row.issue_date)], ['Payment due', day(row.due_date)], ...(credit && of ? [['Corrects invoice', `${of.number}, ${day(of.issue_date)}`]] : [])]).filter(([, v]) => v).map(([k, v]) => <div key={String(k)} className="contents"><dt className="text-soft">{String(k)}</dt><dd>{String(v)}</dd></div>)}</dl></section>
    <div className="overflow-x-auto py-6" tabIndex={0} role="region" aria-label="Lines"><table className="w-full min-w-[560px] tabular-nums print:min-w-0"><thead><tr className="border-b border-line text-start text-[13px] text-soft">{['Description', 'Quantity', 'Unit price (AED)', 'VAT rate', 'VAT (AED)', 'Amount incl. VAT (AED)'].map((h, i) => <th key={h} scope="col" className={`py-2 font-medium ${i ? 'ps-4 text-end' : 'text-start'}`}>{h}</th>)}</tr></thead>
      <tbody><tr className="border-b border-line align-top"><td className="whitespace-pre-line py-3 pe-4">{String(row.description ?? '')}</td><td className="py-3 ps-4 text-end">1</td><td className="py-3 ps-4 text-end">{amt(sign * sub)}</td><td className="py-3 ps-4 text-end">{rate}%</td><td className="py-3 ps-4 text-end">{amt(sign * vat)}</td><td className="py-3 ps-4 text-end">{amt(sign * total)}</td></tr></tbody></table></div>
    <dl className="ms-auto grid max-w-sm gap-2 tabular-nums">{[['Total before VAT', aed(sign * sub)], [`VAT at ${rate}%`, aed(sign * vat)], ['Total including VAT', aed(sign * total), true], ...(!quote && !credit && issued ? [['Paid', aed(row.paid_amount)], ['Credited', aed(row.credited_amount)], ['Balance due', aed(total - num(row.paid_amount) - num(row.credited_amount)), true]] : [])].map(([k, v, b]) => <div key={String(k)} className={`flex justify-between gap-6 ${b ? 'border-t border-line pt-2 font-semibold' : ''}`}><dt>{String(k)}</dt><dd>{String(v)}</dd></div>)}</dl>
    <footer className="mt-10 border-t border-line pt-4 text-[14px] text-soft print:text-[11px]"><p>All amounts in UAE dirhams (AED).{quote && seller.reg !== true ? ' VAT, if it applies, is shown on the invoice.' : ''}{quote ? ' This quotation is not a tax invoice.' : ''}</p></footer>
  </article>;
}

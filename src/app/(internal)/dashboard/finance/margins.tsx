import Link from 'next/link';
import { asMember } from '@/lib/auth';
import { money, Panel } from '../../parts';
import { ActionForm } from '../../ui';
import { minMarginAction } from '../inventory-actions';
type Rec = Record<string, string | number | null>;
const pct = (v: unknown) => (v === null || v === undefined ? 'Not known' : `${Number(v).toFixed(1)}%`);

/** Owners only. Totals are weighted by revenue: total profit divided by total price, never an average of percentages. All figures before VAT. */
export async function Margins() {
  const x = await asMember(async (q, m) => m.role !== 'shareholder' ? null : ({ s: (await q<Rec>('select * from public.margin_summary'))[0], p: await q<Rec>('select id, sku, name, stock, avg_cost, price, margin_pct, markup_pct, stock_value from public.product_margins where avg_cost is not null or price is not null order by stock_value desc nulls last, name limit 20') }));
  if (!x?.s) return null; const s = x.s;
  return <div className="mt-6 grid gap-6 xl:grid-cols-2">
    <Panel t="Margins">
      <dl className="grid gap-3 tabular-nums">{([['Won quotations', `${s.won}, ${money(s.revenue)} revenue`], ['Cost of won quotations', money(s.cost)], ['Profit on won quotations', money(s.profit)], ['Margin on price', pct(s.margin_pct)], ['Markup on cost', pct(s.markup_pct)], ['Margin on everything quoted', `${pct(s.quoted_margin_pct)} over ${s.quoted}`], ['Win rate', s.win_rate === null ? 'No decided quotations yet' : `${pct(s.win_rate)} of accepted, declined and expired`], ['Stock value at average cost', money(s.stock_value)], ['Drafts below the minimum', String(s.drafts_below_min)]] as [string, string][]).map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-x-4"><dt className="text-soft">{k}</dt><dd className="text-end">{v}</dd></div>)}</dl>
      <p className="mt-4 text-[14px] text-soft">Before VAT, all time. Margin is profit divided by price; markup is profit divided by cost. Totals divide total profit by total revenue.</p>
      <ActionForm action={minMarginAction} className="mt-5 grid gap-3 border-t border-line pt-5"><label className="field">Minimum margin (%)<input id="min-margin" name="min_margin" inputMode="decimal" defaultValue={s.min_margin === null ? '' : String(s.min_margin)} /><span className="font-normal text-soft">A quotation below it needs an approved decision before it is sent. Empty means no minimum. This is an owners&apos; decision; the change is kept in the history.</span></label><button className="btn btn-sec justify-self-start !min-h-11">Save minimum</button></ActionForm>
    </Panel>
    <Panel t="Parts by stock value">{x.p.length ? <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Part margins"><table className="tbl tabular-nums"><thead><tr><th scope="col">Part</th><th scope="col">Stock</th><th scope="col">Value</th><th scope="col">Margin</th><th scope="col">Markup</th></tr></thead>
      <tbody>{x.p.map((r) => <tr key={String(r.id)}><td><Link className="text-accent-text underline underline-offset-4" href={`/dashboard/parts/${r.id}`}>{String(r.name)}</Link></td><td data-l="Stock">{String(r.stock)}</td><td data-l="Value">{money(r.stock_value)}</td><td data-l="Margin">{pct(r.margin_pct)}</td><td data-l="Markup">{pct(r.markup_pct)}</td></tr>)}</tbody></table></div>
      : <p className="text-soft">No part has a cost or price yet. Record a receipt to set the average cost.</p>}<Link className="btn btn-sec mt-4" href="/dashboard/parts?low=1">Parts at or below reorder level</Link></Panel>
  </div>;
}

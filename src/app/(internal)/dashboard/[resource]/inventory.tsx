import Link from 'next/link';
import { asMember } from '@/lib/auth';
import { COST_KINDS, label } from '@/lib/resources';
import { day, money, Panel } from '../../parts';
import { ActionForm } from '../../ui';
import { costLineAction, removeCostLineAction, reverseMovementAction } from '../inventory-actions';
type Rec = Record<string, unknown>;
const pct = (v: unknown) => (v === null || v === undefined || v === '' ? 'Not known' : `${Number(v).toFixed(1)}%`);
const Facts = ({ items }: { items: [string, React.ReactNode][] }) => <dl className="grid gap-3">{items.map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-x-4"><dt className="text-soft">{k}</dt><dd className="break-words text-end tabular-nums">{v}</dd></div>)}</dl>;

/** Stock and money panels for parts, stock movements and quotations. Money comes from views that return it to shareholders only. */
export async function InventoryPanels({ slug, id, row, share }: { slug: string; id: string; row: Rec; share: boolean }) {
  if (slug === 'parts') return <PartStock id={id} row={row} share={share} />;
  if (slug === 'stock-movements') return <Movement id={id} row={row} share={share} />;
  if (slug === 'quotations' && share) return <QuotationMoney id={id} row={row} />;
  return null;
}

async function PartStock({ id, row, share }: { id: string; row: Rec; share: boolean }) {
  const moves = await asMember((q) => q<Rec>('select id, moved_on, kind, reason, quantity, stock_after, unit_cost, reverses_id, reversed_by from public.stock_movements_read where product_id=$1 order by created_at desc limit 50', [id]));
  const p = +(row.price as string), c = +(row.avg_cost as string); const has = row.price !== null && row.avg_cost !== null;
  return <Panel t="Stock">
    <Facts items={[['On hand', String(row.stock)], ['Reorder at', row.reorder_level === null ? 'No alert set' : String(row.reorder_level)], ...(row.low ? [['Status', <span key="l" className="text-warn">At or below reorder level</span>] as [string, React.ReactNode]] : []),
      ...(share ? [['Average cost', row.avg_cost === null ? 'No receipt yet' : money(row.avg_cost)], ['Stock value', row.stock_value === null ? 'Not known' : money(row.stock_value)], ['Selling price', row.price === null ? 'Not set' : money(row.price)],
        ['Margin on price', has && p ? pct(((p - c) / p) * 100) : 'Not known'], ['Markup on cost', has && c ? pct(((p - c) / c) * 100) : 'Not known']] as [string, React.ReactNode][] : [])]} />
    {share && <p className="mt-3 text-[14px] text-soft">Before VAT. Margin is profit divided by price; markup is profit divided by the average cost.</p>}
    <Link className="btn btn-sec mt-5" href={`/dashboard/stock-movements/new?product_id=${id}`}>Record a movement</Link>
    <h3 className="mb-2 mt-6 text-[17px]">Movements</h3>
    {moves.length ? <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Stock movements of this part"><table className="tbl tabular-nums"><thead><tr><th scope="col">Date</th><th scope="col">Type</th><th scope="col">Quantity</th><th scope="col">Stock after</th>{share && <th scope="col">Unit cost</th>}</tr></thead>
      <tbody>{moves.map((m) => <tr key={String(m.id)}><td><Link className="text-accent-text underline underline-offset-4" href={`/dashboard/stock-movements/${m.id}`}>{day(m.moved_on)}</Link></td><td data-l="Type">{label(m.kind)}{m.reason ? `, ${label(m.reason).toLowerCase()}` : ''}{m.reverses_id ? ' (reversal)' : m.reversed_by ? ' (reversed)' : ''}</td><td data-l="Quantity">{Number(m.quantity) > 0 ? `+${m.quantity}` : String(m.quantity)}</td><td data-l="Stock after">{String(m.stock_after)}</td>{share && <td data-l="Unit cost">{money(m.unit_cost)}</td>}</tr>)}</tbody></table></div>
      : <p className="text-soft">No movements yet. Stock is {String(row.stock)}.</p>}
  </Panel>;
}

function Movement({ id, row, share }: { id: string; row: Rec; share: boolean }) {
  return <Panel t="Movement">
    <Facts items={[['Part', <Link key="p" className="text-accent-text underline underline-offset-4" href={`/dashboard/parts/${row.product_id}`}>{String(row.product_name)}</Link>], ['Quantity', Number(row.quantity) > 0 ? `+${row.quantity}` : String(row.quantity)], ['Stock after', String(row.stock_after)],
      ...(share ? [['Unit cost', row.unit_cost === null ? 'Not known' : money(row.unit_cost)], ['Average cost after', row.avg_cost_after === null ? 'Not known' : money(row.avg_cost_after)]] as [string, React.ReactNode][] : [])]} />
    {row.reverses_id ? <p className="mt-4 text-soft">This reverses <Link className="text-accent-text underline underline-offset-4" href={`/dashboard/stock-movements/${row.reverses_id}`}>an earlier movement</Link>.</p>
      : row.reversed_by ? <p className="mt-4 text-soft">This movement was <Link className="text-accent-text underline underline-offset-4" href={`/dashboard/stock-movements/${row.reversed_by}`}>reversed</Link>.</p>
      : share && <ActionForm action={reverseMovementAction.bind(null, id)} className="mt-5 grid gap-3"><label className="field">Why is it being reversed?<textarea id="reverse-note" name="note" required className="!min-h-20" /></label><button className="btn btn-sec justify-self-start !min-h-11">Reverse this movement</button></ActionForm>}
  </Panel>;
}

async function QuotationMoney({ id, row }: { id: string; row: Rec }) {
  const { lines, min } = await asMember(async (q) => ({ lines: await q<Rec>('select id, kind, amount, currency, fx_rate, amount_aed, note from public.cost_lines where quotation_id=$1 and archived_at is null order by created_at', [id]), min: (await q<{ m: string | null }>('select min_margin m from public.settings'))[0]?.m ?? null }));
  const draft = row.status === 'draft';
  return <Panel t="Cost and margin">
    <Facts items={[['Landed cost', money(row.landed_cost)], ['Selling price before VAT', money(row.price)], ['Profit', money(row.profit)], ['Margin on price', pct(row.margin_pct)], ['Markup on cost', pct(row.markup_pct)], ['Agreed minimum margin', min === null ? 'Not agreed yet' : pct(min)]]} />
    {!!row.below_min && <p className="mt-4 text-warn">Below the agreed minimum. {draft ? 'Link an approved decision before sending it.' : ''}</p>}
    <h3 className="mb-2 mt-6 text-[17px]">Cost lines</h3>
    {lines.length ? <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Cost lines"><table className="tbl tabular-nums"><thead><tr><th scope="col">Cost</th><th scope="col">Amount</th><th scope="col">AED</th>{draft && <th scope="col"><span className="sr-only">Remove</span></th>}</tr></thead>
      <tbody>{lines.map((l) => <tr key={String(l.id)}><td>{label(l.kind)}{l.note ? <span className="block text-[14px] text-soft">{String(l.note)}</span> : null}</td><td data-l="Amount">{l.currency === 'AED' ? money(l.amount) : `${l.currency} ${Number(l.amount).toLocaleString('en-AE')} at ${Number(l.fx_rate)}`}</td><td data-l="AED">{money(l.amount_aed)}</td>{draft && <td><ActionForm action={removeCostLineAction.bind(null, String(l.id))}><button className="min-h-11 text-[15px] text-soft underline underline-offset-4 hover:text-ink">Remove</button></ActionForm></td>}</tr>)}</tbody></table></div>
      : <p className="text-soft">{row.costed ? 'All lines were removed, so the landed cost is zero.' : 'No cost lines. The landed cost is the figure typed in the form.'}</p>}
    {draft ? <ActionForm action={costLineAction.bind(null, id)} className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className="field">Cost<select id="cl-kind" name="kind" required defaultValue=""><option value="">Choose</option>{COST_KINDS.map((k) => <option key={k} value={k}>{label(k)}</option>)}</select></label>
      <label className="field">Amount<input id="cl-amount" name="amount" required inputMode="decimal" /></label>
      <label className="field">Currency<input id="cl-cur" name="currency" defaultValue="AED" maxLength={3} autoCapitalize="characters" /><span className="font-normal text-soft">Three letters, such as USD.</span></label>
      <label className="field">Rate to AED<input id="cl-rate" name="fx_rate" defaultValue="1" inputMode="decimal" /><span className="font-normal text-soft">AED for one unit of that currency. 1 for AED.</span></label>
      <label className="field sm:col-span-2">Note<input id="cl-note" name="note" maxLength={500} /></label>
      <button className="btn btn-sec justify-self-start !min-h-11">Add cost line</button></ActionForm>
      : <p className="mt-4 text-[15px] text-soft">This quotation has been sent, so its price and costs are frozen.</p>}
  </Panel>;
}

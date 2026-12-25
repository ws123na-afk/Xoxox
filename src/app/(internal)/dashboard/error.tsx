'use client';
import { RetryButton } from '../retry-button';
// Shown inside the dashboard frame when a page fails. Pages with website requests fail on purpose when the dashboard cannot check
// which requests were erased (requestDataReady in requests-sync.ts), so a restored backup never shows erased details.
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  const ref = error instanceof Error && 'digest' in error ? String((error as { digest?: string }).digest ?? '') : '';
  return (
    <section role="alert" className="max-w-2xl rounded-[4px] border border-line bg-surface p-5 md:p-6">
      <h1 className="text-[clamp(26px,3.4vw,36px)]">This page could not be shown just now</h1>
      <p className="mt-3 text-[15px]">Nothing was changed. Pages with website requests stay hidden while the dashboard cannot check which requests were erased, so erased details are never shown. This usually passes within a minute.</p>
      <div className="mt-5 flex flex-wrap items-center gap-4"><RetryButton retry={retry} />{ref && <span className="text-[13px] text-muted">Reference {ref}</span>}</div>
    </section>
  );
}

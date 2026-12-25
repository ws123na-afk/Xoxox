'use client';
import { RetryButton } from './retry-button';
// Shown when the dashboard frame itself cannot load, for example while the database is unreachable. Errors inside a page are shown
// in the frame by dashboard/error.tsx instead.
export default function InternalError({ error, retry }: { error: unknown; retry: () => void }) {
  const ref = error instanceof Error && 'digest' in error ? String((error as { digest?: string }).digest ?? '') : '';
  return (
    <main className="mx-auto grid min-h-[70vh] max-w-2xl place-content-center p-4 md:p-10">
      <section role="alert" className="rounded-[4px] border border-line bg-surface p-5 md:p-6">
        <h1 className="text-[clamp(26px,3.4vw,36px)]">The dashboard could not be reached just now</h1>
        <p className="mt-3 text-[15px]">Nothing was changed. Its database did not answer, so no records are shown. This usually passes within a minute.</p>
        <div className="mt-5 flex flex-wrap items-center gap-4"><RetryButton retry={retry} />{ref && <span className="text-[13px] text-muted">Reference {ref}</span>}</div>
      </section>
    </main>
  );
}

'use client';
import { useEffect, useState } from 'react';

// Try again for the error screens. retry() asks the server for the page again; offline, Next.js answers a failed request by
// loading the address as a whole page, which leaves the browser's own error page in place of this screen. So it checks first
// that the site answers, stays on this screen while it does not, and tries again by itself once the connection is back.
export function RetryButton({ retry }: { retry: () => void }) {
  const [state, setState] = useState<'idle' | 'checking' | 'offline'>('idle');
  const attempt = async () => {
    setState('checking');
    const answers = navigator.onLine && (await fetch('/favicon.ico', { method: 'HEAD', cache: 'no-store' }).then(() => true, () => false));
    if (!answers) { setState('offline'); return; }
    setState('idle'); retry();
  };
  useEffect(() => {
    if (state !== 'offline') return;
    const back = () => { void attempt(); };
    window.addEventListener('online', back);
    return () => window.removeEventListener('online', back);
  });
  return (
    <>
      <button type="button" className="btn btn-pri" disabled={state === 'checking'} onClick={() => void attempt()}>{state === 'checking' ? 'Checking…' : 'Try again'}</button>
      <span role="status" className="basis-full text-[14px]">{state === 'offline' ? 'No connection to the dashboard. Nothing was lost: try again once you are back online.' : ''}</span>
    </>
  );
}

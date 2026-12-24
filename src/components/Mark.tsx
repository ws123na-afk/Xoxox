/** The OMNEX symbol: a ring and two crossing bars, woven. Bars pass over the ring on the left and under it on the right, exactly like the 3D version. */
export function Mark({ size = 34, title, className }: { size?: number; title?: string; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} fill="none" strokeWidth="17">
      <mask id="omx-ring"><rect width="200" height="200" fill="#fff" /><path d="M100 100 34 166M100 100 34 34" stroke="#000" strokeWidth="29" /></mask>
      <circle cx="100" cy="100" r="62" stroke="var(--metal)" mask="url(#omx-ring)" />
      <path d="M34 34 85 85M115 115 131 131M156 156 166 166" stroke="var(--ink)" />
      <path d="M166 34 156 44M131 69 34 166" stroke="var(--accent)" />
    </svg>
  );
}
export function Wordmark({ sub }: { sub?: boolean }) {
  return (
    <span dir="ltr" className="inline-flex items-center gap-3" style={{ fontFamily: "'Geist Variable', sans-serif" }}>
      <Mark />
      <span className="leading-none">
        <span className="block text-[19px] font-[680] tracking-[.13em]">OMNEX</span>
        {sub && <span className="mt-1.5 block text-[10.5px] font-medium tracking-[.2em] text-soft">GULF SOLUTIONS</span>}
      </span>
    </span>
  );
}

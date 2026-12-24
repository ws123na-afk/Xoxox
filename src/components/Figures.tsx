import type { Figure } from '@/content/services';
const D = ({ d, a, w = 3 }: { d: string; a?: boolean; w?: number }) => <path className="draw" pathLength={1} d={d} stroke={a ? 'var(--accent)' : 'var(--metal)'} strokeWidth={a ? w + 3 : w} />;
const C = ({ x, y, r, a }: { x: number; y: number; r: number; a?: boolean }) => <circle className="draw" pathLength={1} cx={x} cy={y} r={r} stroke={a ? 'var(--accent)' : 'var(--metal)'} strokeWidth={a ? 6 : 3} />;
/** One line drawing per activity. Every figure is built from the ring and bars of the symbol; blue marks the point of it. */
const f: Record<Figure, React.ReactNode> = {
  code: <><D d="M60 90H340V310H60Z" /><D d="M60 130H340" /><D d="M150 180 110 220 150 260M250 180 290 220 250 260" /><D a d="M218 170 182 270" /></>,
  mobile: <><D d="M130 50H270V350H130Z" /><D d="M178 74H222M160 270H240" /><D a d="M160 170 190 200 244 140" /><D d="M300 150q24 50 0 100M326 130q36 70 0 140M100 150q-24 50 0 100M74 130q-36 70 0 140" w={2} /></>,
  web: <><C x={200} y={200} r={140} /><D d="M200 60q-90 140 0 280M200 60q90 140 0 280M72 150H328M72 250H328" w={2} /><D a d="M200 200 330 230 276 256 250 312Z" /></>,
  saas: <><D d="M60 120 200 60 340 120 200 180Z" /><D d="M60 190 200 250 340 190" /><D a d="M60 260 200 320 340 260" /></>,
  iot: <><C x={200} y={230} r={110} /><C x={200} y={230} r={62} /><C x={200} y={230} r={16} /><D d="M150 80q50-34 100 0M126 48q74-50 148 0" /><D a d="M200 120V150" w={8} /></>,
  auto: <><D d="M50 270V130H230V270M230 170H300L350 220V270H50" /><D d="M250 190H292L320 220H250Z" w={2} /><C x={110} y={280} r={34} /><C x={290} y={280} r={34} /><D a d="M80 160 200 240" /></>,
  heavy: <><D d="M60 290H230a26 26 0 0 1 0 52H60a26 26 0 0 1 0-52Z" /><D d="M80 290V210H170V160H220V290" /><D a d="M210 230 270 90 340 180" /><D d="M340 180 356 236 300 250" /></>,
  shop: <><D d="M70 150H330L310 340H90Z" /><D d="M140 180V120a60 60 0 0 1 120 0V180" /><D a d="M150 240H250" /></>,
  broker: <><C x={140} y={200} r={86} /><C x={260} y={200} r={86} /><D a d="M200 140V260" /></>,
  market: <><C x={200} y={200} r={40} /><C x={80} y={90} r={28} /><C x={320} y={90} r={28} /><C x={80} y={310} r={28} /><C x={320} y={310} r={28} /><D d="M102 110 170 172M298 110 230 172M102 290 170 228" /><D a d="M230 228 298 290" /></>,
};
export function FigureArt({ id, className }: { id: Figure; className?: string }) {
  return <svg viewBox="0 0 400 400" fill="none" strokeLinejoin="round" aria-hidden className={className}>{f[id]}</svg>;
}

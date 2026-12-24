import { Fragment, type CSSProperties } from 'react';
/** Splits a headline into words that rise in order. Words stay whole, so Arabic keeps its joined letters. `lines` starts each sentence on its own line. */
export const Rise = ({ children, lines }: { children: string; lines?: boolean }) => <>{children.split(' ').map((w, i, all) => <Fragment key={i}>{i > 0 && ' '}{lines && i > 0 && all[i - 1].endsWith('.') && <br />}<span className="rise"><span style={{ '--i': i } as CSSProperties}>{w}</span></span></Fragment>)}</>;

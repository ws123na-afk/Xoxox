import { T } from '@/lib/i18n';
/** Sample vehicle for the Tyre Pulse demonstration. Invented numbers, labelled as sample data on screen. */
export type Tyre = { id: string; axle: 1 | 2 | 3 | 4; side: 'L' | 'R'; slot: 'S' | 'O' | 'I'; tread: number; psi: number; run: number; price: number };
export const fleetNo = 'TM-000, 8x4';
export const LIMITS = { steer: 4, drive: 3, psi: 105 }; // stop below tread limit, plan within 3 mm of it
const y = (id: string, tread: number, psi: number, run: number, price = 1150): Tyre => ({ id, axle: +id[0] as Tyre['axle'], side: id[1] as 'L' | 'R', slot: (id[2] ?? 'S') as Tyre['slot'], tread, psi, run, price });
export const tyres: Tyre[] = [
  y('1L', 11, 120, 31400), y('1R', 6, 118, 58200), y('2L', 12, 121, 28800), y('2R', 12, 119, 28800),
  y('3LO', 13, 115, 24100), y('3LI', 13, 114, 24100), y('3RI', 9, 88, 40300), y('3RO', 9, 116, 40300),
  y('4LO', 2, 113, 71600), y('4LI', 3, 114, 71600), y('4RI', 14, 116, 18900), y('4RO', 14, 115, 18900),
];
export const km = (n: number) => n.toLocaleString('en-US');
export function advice(x: Tyre) {
  const min = x.slot === 'S' ? LIMITS.steer : LIMITS.drive;
  if (x.tread < min) return { level: 'stop' as const, s: T('Below limit', 'تحت الحد'), t: T('Below the tread limit. Take it off before the next trip.', 'تحت حد المداس. يُنزع قبل الرحلة القادمة.') };
  if (x.psi < LIMITS.psi) return { level: 'plan' as const, s: T('Low pressure', 'ضغط منخفض'), t: T('Pressure is low. Its twin is carrying the extra load, so check for a leak today.', 'الضغط منخفض والإطار المجاور يحمل الفرق. افحص التسريب اليوم.') };
  if (x.tread < min + 3) return { level: 'plan' as const, s: T('Near limit', 'قرب الحد'), t: T('Close to the tread limit. Plan the replacement now.', 'قريب من حد المداس. خطط للاستبدال الآن.') };
  return { level: 'ok' as const, s: T('Good', 'جيد'), t: T('Within limits.', 'ضمن الحدود.') };
}

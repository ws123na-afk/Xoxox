export const kinds = ['parts', 'software', 'iot', 'brokerage', 'supplier', 'distributor', 'commerce', 'consulting', 'ai', 'design', 'electronics', 'general'] as const;
export type Kind = (typeof kinds)[number];
export const MAX_FILES = 5, MAX_BYTES = 10 * 1024 * 1024;
export const FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
/** File signatures, so a renamed executable is not accepted as a photo. */
export function sniff(b: Uint8Array): string | null {
  const h = (...x: number[]) => x.every((v, i) => b[i] === v);
  if (h(0xff, 0xd8, 0xff)) return 'image/jpeg'; if (h(0x89, 0x50, 0x4e, 0x47)) return 'image/png'; if (h(0x25, 0x50, 0x44, 0x46)) return 'application/pdf';
  if (h(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp'; return null;
}

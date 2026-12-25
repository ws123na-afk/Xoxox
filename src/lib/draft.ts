/** Hands a number to the quote form through the draft the form already keeps in this tab, so it never appears in an address. */
export const QUOTE_DRAFT = 'omnex-draft-quote';
type Store = Pick<Storage, 'getItem' | 'setItem'>;
/** Fills one empty field and leaves every other value alone. `kept`: the field already holds something else. `blocked`: storage is off or unreadable, and was not touched. */
export function addToDraft(store: () => Store, field: 'part_number' | 'vin', value: string): 'written' | 'kept' | 'blocked' {
  try {
    const s = store(); const d: unknown = JSON.parse(s.getItem(QUOTE_DRAFT) ?? '{}'); if (!d || typeof d !== 'object' || Array.isArray(d)) return 'blocked';
    const now = (d as Record<string, unknown>)[field]; if (now === value) return 'written'; if (now) return 'kept';
    s.setItem(QUOTE_DRAFT, JSON.stringify({ ...d, [field]: value })); return 'written';
  } catch { return 'blocked'; }
}

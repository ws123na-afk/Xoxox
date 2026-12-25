import { z } from 'zod';
import { kinds } from './enquiry';
/** Server-side validation. Kept apart so the validator is not shipped to visitors. */
const opt = (n: number) => z.string().trim().max(n).optional().default('');
export const enquirySchema = z.object({
  kind: z.enum(kinds), name: z.string().trim().min(2).max(120), email: z.email().max(200), company: opt(160), phone: opt(40), country: opt(60),
  category: opt(60), make: opt(80), model: opt(120), part_number: opt(120), vin: opt(60), quantity: opt(40), message: opt(4000), locale: z.enum(['en', 'ar']).default('en'),
  consent: z.literal('on'), key: z.string().regex(/^[A-Za-z0-9-]{16,64}$/).optional(),
});
export type Enquiry = z.infer<typeof enquirySchema>;

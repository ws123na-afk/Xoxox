// Writes docs/legal/lawyer-review-pack.md from src/content/legal.ts, so the pack is always the exact text on the website.
import { writeFileSync } from 'node:fs';
import { legal, versions, current, reviewed, contactNote } from '../src/content/legal';
import { services } from '../src/content/services';

const out: string[] = [];
out.push(`# OMNEX Gulf Solutions F.Z.C: legal pages for independent review`, '',
  `Version **${current.id}** of ${current.date}. Status: draft, not reviewed by a UAE-licensed lawyer, not approved by the owners, not in force (reviewed = ${reviewed}).`, '',
  'Generated from `src/content/legal.ts` by `npx tsx scripts/legal-pack.ts`. Do not edit by hand.', '',
  '## What the website offers today (from src/content/services.ts)',
  ...services.map((x) => `- ${x.open ? 'Open' : 'Not open yet (interest only)'}: ${x.t.en}`),
  '- Online payments are switched off. No marketing messages are sent. Requests come through the website form (stored on Cloudflare in Europe), email, phone and WhatsApp; an automated help assistant answers questions.', '',
  '**Gap for the reviewer and the owners:** the terms and warranty were written for parts supply by quotation. The software, IT, AI, design and SaaS services listed as open are covered only by the general quotation and liability terms. The owner\'s first review advised a separate SaaS subscription agreement before SaaS sales; none is drafted here.', '',
  '## Questions for the reviewer',
  '1. Federal Decree-Law No. 45 of 2021: applicability to an Ajman Free Zone company, registration or DPO needs once the executive regulations issue, and the transfer basis (Articles 22 and 23) for storage in Europe (Cloudflare) and India (Supabase, not yet used for customer requests).',
  '2. The form acknowledgement wording, kept apart from any optional consent (none collected today).',
  '3. Retention: 12 months after the last meaningful contact for requests without an order; VAT 5 years and corporate tax 7 years where they apply.',
  '4. Terms: precedence order, quotations not binding unless they say so, contract formed on express acceptance, advance refunds and earnest money (Civil Transactions Law, Federal Decree-Law No. 25 of 2025), Incoterms and import duties, retention of title.',
  '5. Liability: cap and indirect-loss exclusion for business customers only, subject to mandatory law; consumer rights under Federal Law No. 15 of 2020.',
  '6. Ajman courts, electronic documents (Federal Decree-Law No. 46 of 2021), Arabic prevailing.',
  '7. Whether the English and Arabic texts below carry the same legal meaning.', '');
for (const [key, doc] of Object.entries(legal)) {
  out.push(`## ${doc.t.en} / ${doc.t.ar}`, '');
  doc.s.forEach((s, i) => {
    out.push(`### ${key}.${i + 1} ${s.t.en} / ${s.t.ar}`, '');
    for (const p of [s.p, ...(s.more ?? [])]) out.push(`**EN** ${p.en}`, '', `<div dir="rtl" lang="ar"><b>AR</b> ${p.ar}</div>`, '');
  });
}
out.push(`## ${contactNote.t.en} / ${contactNote.t.ar}`, '', `**EN** ${contactNote.p.en}`, '', `<div dir="rtl" lang="ar"><b>AR</b> ${contactNote.p.ar}</div>`, '');
out.push('## Version history', '', '| Version | Date | Change | Reviewed by | Approved by | In force from |', '|---|---|---|---|---|---|');
for (const v of versions) out.push(`| ${v.id} | ${v.date} | ${v.change.replace(/\|/g, '/')} | ${v.reviewedBy ?? 'not yet'} | ${v.approvedBy ?? 'not yet'} | ${v.effective ?? 'not in force'} |`);
writeFileSync('docs/legal/lawyer-review-pack.md', out.join('\n') + '\n');
console.log('sections', Object.values(legal).reduce((n, d) => n + d.s.length, 0));

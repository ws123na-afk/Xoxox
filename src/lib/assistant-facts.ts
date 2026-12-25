import { landing } from '@/content/landing';
import { categories, grades, makes, plates } from '@/content/parts';
import { services } from '@/content/services';
import { guides } from '@/content/guides';
import { home, products } from '@/content/site';
/** What the AI helper knows: only copy that is already published on this site, in English to keep it short. Change the site copy and this follows. */
export const facts = [
  'COMPANY', 'OMNEX Gulf Solutions F.Z.C, founder run, licensed in Ajman Free Zone, UAE. A new company and an independent supplier.', landing.sub.en, home.mapP.en,
  'QUESTIONS AND ANSWERS', ...landing.faq.map((x) => `Q: ${x.q.en} A: ${x.a.en}`),
  'QUOTATIONS', landing.finalP.en, ...landing.benefits.map((x) => `${x.t.en}: ${x.p.en}`),
  'HOW A PARTS ORDER RUNS', ...home.order.map((x, i) => `${i + 1}. ${x.t.en}: ${x.p.en}`),
  'HOW A PROJECT RUNS', ...landing.howService.map((x, i) => `${i + 1}. ${x.t.en}: ${x.p.en}`),
  'GRADES', ...grades.map((x) => `${x.t.en}: ${x.by.en} Suits: ${x.when.en}`),
  'WHERE TO FIND THE NUMBER', ...plates.map((x) => `${x.t.en}: ${x.p.en}`),
  'PARTS WE TAKE REQUESTS FOR (what to send in brackets)', ...categories.map((x) => `${x.t.en}: ${x.items.en} (${x.need.en})`),
  `Makes we take requests for, as fitment only, not dealerships. Trucks: ${makes.truck.join(', ')}. Machines: ${makes.machine.join(', ')}.`,
  'SERVICES', ...services.map((s) => `${s.t.en} [${s.open ? 'taking requests' : 'NOT OPEN YET, interest only'}]: ${s.lead.en} Covers: ${s.does.map((d) => d.en).join('; ')}.${s.note ? ` ${s.note.en}` : ''}`),
  'OUR SOFTWARE PRODUCTS', ...products.map((x) => `${x.name}: ${x.k.en}. ${x.p.en}`),
  `Guides on this site: ${guides.map((g) => g.t.en).join('; ')}.`,
].join('\n');

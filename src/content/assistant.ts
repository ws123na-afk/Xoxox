import { T, type T as Text } from '@/lib/i18n';
import { landing } from './landing';
/** Anum, the help panel. These answers are copy already published on the site. They show at once for the common questions, and whenever the AI is off, busy or unsure. */
export const anum = {
  name: T('Anum', 'أنوم'), role: T('AI helper', 'مساعدة بالذكاء الاصطناعي'), open: T('Ask Anum', 'اسأل أنوم'), close: T('Close help', 'إغلاق المساعدة'), hide: T('Dismiss', 'إخفاء'),
  hello: T('Hi, I’m Anum. Looking for a part, or have a question?', 'مرحباً، أنا أنوم. هل تبحث عن قطعة أو لديك سؤال؟'),
  number: T('Part number or VIN', 'رقم القطعة أو الهيكل'), asPart: T('Quote as part number', 'تسعير كرقم قطعة'), asVin: T('Quote as VIN', 'تسعير كرقم هيكل'),
  empty: T('Type the number first.', 'اكتب الرقم أولاً.'),
  kept: T('Your request already has a different number in that field, so I left it alone. Open the form to change it.', 'يحتوي طلبك على رقم آخر في هذه الخانة، لذلك لم أغيّره. افتح النموذج لتعديله.'),
  blocked: T('I could not carry the number over. Open the form and type it there.', 'تعذّر نقل الرقم. افتح النموذج واكتبه هناك.'),
  here: T('The request form is open on this page. Type the number there.', 'نموذج الطلب مفتوح في هذه الصفحة. اكتب الرقم فيه.'),
  common: T('Common questions', 'أسئلة شائعة'), ask: T('Ask something else', 'اسأل سؤالاً آخر'), send: T('Ask', 'اسأل'), back: T('More questions', 'أسئلة أخرى'),
  unknown: T('I do not have a published answer to that. Send it as a request and a person will reply.', 'لا توجد لدي إجابة منشورة عن ذلك. أرسله كطلب وسيرد عليك شخص من الفريق.'),
  thinking: T('Looking that up', 'أبحث عن الإجابة'), ai: T('AI answer. Only the written quotation is binding.', 'إجابة بالذكاء الاصطناعي. الملزم هو عرض السعر المكتوب فقط.'),
  closest: T('Closest published answer', 'أقرب إجابة منشورة'),
  form: T('Open the request form', 'افتح نموذج الطلب'), whatsapp: T('Chat on WhatsApp', 'تحدث عبر واتساب'),
  private: T('AI answers typed questions from this website’s content. We do not store them. Leave out personal details.', 'يجيب الذكاء الاصطناعي عن الأسئلة المكتوبة من محتوى هذا الموقع، ولا نحفظها. لا تكتب بيانات شخصية.'),
  message: T('Hello OMNEX, I would like help with a request.', 'مرحباً أومنيكس، أحتاج إلى مساعدة في طلب.'),
};
export type Answer = { id: string; q: Text; a: Text; keys: string[] };
const faq = (id: string, i: number, keys: string[]): Answer => ({ id, ...landing.faq[i], keys });
const steps = (l: 'en' | 'ar') => landing.how.map((s, i) => `${i + 1}. ${s.t[l]}: ${s.p[l]}`).join('\n');
/** Words that point at one answer. `a & b` needs both, so a sentence about something else is not answered by accident. Order settles a tie, so the general entries come last. */
const none = ['do not have', 'don t have', 'dont have', 'haven t got', 'have no', 'without', 'lost', 'do not know', 'don t know', 'dont know', 'no part', 'ليس لدي', 'ليس عندي', 'لا أملك', 'لا أعرف', 'لم يكن لدي', 'بدون', 'ما عندي']; const id = ['number', 'vin', 'serial', 'رقم'];
export const answers: Answer[] = [
  { id: 'contact', q: T('How do I reach you?', 'كيف أتواصل معكم؟'), a: T('Use the buttons below. A person will reply.', 'استخدم الأزرار أدناه وسيرد عليك شخص من الفريق.'), keys: ['phone number', 'your phone', 'your number', 'your email', 'your address', 'contact you', 'call you', 'reach you', 'whatsapp', 'speak to', 'talk to', 'رقم الهاتف', 'رقم الجوال', 'رقمكم', 'واتساب', 'أتواصل', 'التواصل', 'أتصل', 'عنوانكم'] },
  faq('no-number', 0, ['no number', 'no vin', 'photo', 'picture', 'صورة', ...none.flatMap((n) => id.map((x) => `${n} & ${x}`))]),
  faq('genuine', 1, ['genuine', 'original', 'oem', 'aftermarket', 'fake', 'copy', 'أصلي', 'بديلة', 'مقلد', 'تقليد']),
  faq('dealer', 2, ['dealer', 'authorised', 'authorized', 'وكيل', 'وكالة', 'معتمد']),
  faq('pay', 3, ['pay', 'payment', 'paying', 'deposit', 'أدفع', 'ندفع', 'الدفع', 'دفعة']),
  faq('damaged', 4, ['damage', 'wrong part', 'part & wrong', 'broken part', 'does not fit', 'return', 'refund', 'warranty', 'guarantee', 'تالف', 'خاطئة', 'إرجاع', 'ضمان']),
  { id: 'time', q: T('How long does it take?', 'كم تستغرق المدة؟'), a: landing.benefits[3].p, keys: ['how long', 'lead time', 'delivery time', 'how fast', 'when will', 'when & arrive', 'when & deliver', 'كم يوم', 'كم يستغرق', 'كم تستغرق', 'مدة التوريد', 'مدة التوصيل', 'متى تصل', 'متى يصل'] },
  faq('countries', 5, ['countr', 'deliver to', 'delivery to', 'ship to', 'shipping to', 'export', 'saudi', 'uae', 'dubai', 'oman', 'qatar', 'kuwait', 'bahrain', 'دولة', 'الدول', 'توصيل إلى', 'السعودية', 'الإمارات', 'سلطنة عمان', 'إلى عمان', 'إلى قطر', 'الكويت', 'البحرين']),
  faq('software', 6, ['software', 'app', 'website', 'erp', 'برمجي', 'تطبيق', 'مواقع إلكترونية', 'موقع إلكتروني']),
  faq('online', 7, ['buy online', 'order online', 'online store', 'online shop', 'pay online & store', 'checkout', 'عبر الإنترنت', 'أونلاين', 'متجر']),
  { id: 'price', q: T('How do I get a price?', 'كيف أحصل على سعر؟'), a: T(`${landing.how[1].p.en} ${landing.finalP.en}`, `${landing.how[1].p.ar} ${landing.finalP.ar}`), keys: ['price', 'cost', 'quote', 'quotation', 'how much', 'سعر', 'أسعار', 'تكلفة', 'يكلف', 'تكلف', 'بكم'] },
  { id: 'how', q: landing.howH, a: T(steps('en'), steps('ar')), keys: ['how it works', 'how does it work', 'how does this work', 'how do you work', 'how do i order', 'ordering process', 'كيف تعمل', 'كيف يعمل', 'كيف أطلب', 'خطوات الطلب'] },
];
export const featured = ['no-number', 'genuine', 'pay', 'countries'];
const plain = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ');
const hit = (text: string, key: string) => { const k = plain(key); return /[a-z]/.test(k) ? new RegExp(`(^| )${k}${k.length <= 4 ? 's?( |$)' : ''}`).test(text) : text.includes(k); };
/** The published answer that shares most words with the question, or null. */
export function match(question: string): Answer | null {
  const t = ` ${plain(question.slice(0, 300))} `; let best: Answer | null = null, top = 0;
  for (const a of answers) { const n = a.keys.filter((k) => k.split(' & ').every((x) => hit(t, x))).length; if (n > top) { top = n; best = a; } }
  return best;
}
/** Null until a real number is configured. The message is fixed, so nothing a visitor typed is ever put in the address. */
export function whatsappLink(number: string, message: string) { const d = number.replace(/\D/g, '').replace(/^00/, ''); return /^[1-9]\d{7,14}$/.test(d) ? `https://wa.me/${d}?text=${encodeURIComponent(message)}` : null; }

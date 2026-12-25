import { T } from '@/lib/i18n';
/** Set reviewed:true only after a UAE lawyer has approved the text. Until then the page shows a draft notice and is hidden from search engines. */
export const reviewed = false;
export const draftNote = T('Draft for legal review. These terms are not yet in force.', 'مسودة للمراجعة القانونية. هذه الشروط غير سارية بعد.');
type Sec = { t: { en: string; ar: string }; p: { en: string; ar: string } };
export const legal: Record<'privacy' | 'terms' | 'warranty', { t: { en: string; ar: string }; s: Sec[] }> = {
  privacy: { t: T('Privacy policy', 'سياسة الخصوصية'), s: [
    { t: T('What we collect', 'ما نجمعه'), p: T('When you send a form we store what you typed, the files you attached and the time you sent it. We also store a scrambled form of your network address to stop spam. When you type a question in the help panel, an AI model run by Cloudflare answers it. We do not store the question or the answer, only the time, the cost of the call and a scrambled network address, which are deleted once they are more than two days old and the panel is next used. Please leave personal details out of it. This site sets no advertising or tracking cookies.', 'عند إرسال نموذج نحفظ ما كتبته والملفات المرفقة ووقت الإرسال. ونحفظ أيضاً صيغة مشفّرة من عنوان شبكتك لمنع الرسائل المزعجة. وعندما تكتب سؤالاً في نافذة المساعدة يجيب عنه نموذج ذكاء اصطناعي تشغّله شركة Cloudflare. لا نحفظ السؤال ولا الإجابة، بل وقت الطلب وتكلفته وصيغة مشفّرة من عنوان الشبكة، وتُحذف بعد مرور أكثر من يومين عند استخدام النافذة مجدداً. يُرجى عدم كتابة بيانات شخصية فيها. لا يستخدم هذا الموقع ملفات تتبع أو إعلانات.') },
    { t: T('Why we use it', 'لماذا نستخدمه'), p: T('To answer you, prepare a quotation and verify that a part fits. We pass a part number, VIN or serial to a supplier only to obtain a price for you.', 'للرد عليك وإعداد عرض السعر والتحقق من توافق القطعة. ولا نرسل رقم القطعة أو الهيكل إلى مورّد إلا للحصول على سعر لك.') },
    { t: T('Who sees it', 'من يطّلع عليه'), p: T('Only the OMNEX team, through individual accounts, and the providers that host this site. We do not sell contact data.', 'فريق أومنيكس فقط عبر حسابات فردية، ومزوّدو استضافة الموقع. ولا نبيع بيانات الاتصال.') },
    { t: T('Your choices', 'خياراتك'), p: T('Ask us for a copy of your data, a correction or deletion, and we will act on it unless the law requires us to keep a record.', 'اطلب نسخة من بياناتك أو تصحيحها أو حذفها وسننفذ ذلك ما لم يلزمنا القانون بالاحتفاظ بسجل.') },
  ] },
  terms: { t: T('Terms and conditions', 'الشروط والأحكام'), s: [
    { t: T('Quotations', 'عروض الأسعار'), p: T('A quotation is valid until the expiry date printed on it. Nothing on this website is an offer to sell at a stated price.', 'يسري عرض السعر حتى تاريخ الانتهاء المكتوب عليه. ولا يعد أي محتوى في الموقع عرض بيع بسعر محدد.') },
    { t: T('Orders', 'الطلبات'), p: T('An order starts when we have your written purchase order and the agreed advance payment.', 'يبدأ الطلب عند استلام أمر الشراء المكتوب والدفعة المقدمة المتفق عليها.') },
    { t: T('Fit and identification', 'التوافق وتحديد القطعة'), p: T('We match parts to the number, VIN or serial you provide. Please make sure it is correct.', 'نطابق القطع مع الرقم أو الهيكل أو التسلسلي الذي تزودنا به، فيرجى التأكد من صحته.') },
    { t: T('Brand names', 'أسماء الماركات'), p: T('Makers’ names are used to describe compatibility. OMNEX is an independent supplier and not an authorised dealer unless a document says so.', 'تُستخدم أسماء المصنّعين لبيان التوافق. وأومنيكس مورّد مستقل وليس وكيلاً معتمداً ما لم ينص مستند على ذلك.') },
  ] },
  warranty: { t: T('Warranty and returns', 'الضمان والإرجاع'), s: [
    { t: T('Warranty', 'الضمان'), p: T('The warranty period and conditions are written on each quotation, because they differ between genuine, OEM and aftermarket parts.', 'تُكتب مدة الضمان وشروطه في كل عرض سعر لأنها تختلف بين القطع الأصلية وOEM والبديلة.') },
    { t: T('Making a claim', 'تقديم مطالبة'), p: T('Send the invoice number, photographs of the part and its markings, and a short description of the fault. Keep the part until we have answered.', 'أرسل رقم الفاتورة وصور القطعة وعلاماتها ووصفاً قصيراً للعطل. واحتفظ بالقطعة حتى نرد عليك.') },
    { t: T('Returns', 'الإرجاع'), p: T('Return terms are agreed in writing before the order. Parts bought specially for you may not be returnable, and the quotation will say so.', 'يُتفق على شروط الإرجاع كتابة قبل الطلب. وقد لا يمكن إرجاع القطع المشتراة خصيصاً لك، وسيُذكر ذلك في العرض.') },
  ] },
};

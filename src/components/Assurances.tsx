import { T, type Locale } from '@/lib/i18n';

const items = [
  [T('Fitment check', 'التحقق من التوافق'), T('VIN or serial number', 'رقم الهيكل أو الرقم التسلسلي')],
  [T('Compare grades', 'مقارنة الدرجات'), T('Genuine, OEM & aftermarket', 'أصلية وOEM وبديلة')],
  [T('Written quotation', 'عرض سعر مكتوب'), T('Price, lead time & warranty', 'السعر ومدة التوريد والضمان')],
  [T('Delivered cost', 'التكلفة عند التسليم'), T('Freight & duty shown', 'مع بيان الشحن والجمارك')],
] as const;
export const Assurances = ({ locale: l }: { locale: Locale }) => <ul className="shell assurances">{items.map(([name, detail]) => <li key={name.en}><div><strong>{name[l]}</strong><p>{detail[l]}</p></div></li>)}</ul>;

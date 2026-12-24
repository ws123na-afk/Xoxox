import { T } from '@/lib/i18n';

export type DivisionId = 'technology' | 'automotive' | 'industrial' | 'connect' | 'commerce' | 'global';
export type Figure = 'code' | 'mobile' | 'web' | 'saas' | 'iot' | 'auto' | 'heavy' | 'shop' | 'broker' | 'market';
type TT = { en: string; ar: string };
export type Service = { slug: string; division: DivisionId; figure: Figure; open: boolean; t: TT; lead: TT; does: TT[]; send: TT[]; note?: TT };

export const divisions: { id: DivisionId; name: TT; line: TT; p: TT }[] = [
  { id: 'technology', name: T('OMNEX Technology', 'أومنيكس للتقنية'), line: T('Software, apps, websites and subscriptions', 'برمجيات وتطبيقات ومواقع واشتراكات'), p: T('We build software for operations that happen in yards, workshops and plants, where the person using it may be wearing gloves.', 'نبني برمجيات للعمليات التي تجري في الساحات والورش والمصانع، حيث قد يستخدمها شخص يرتدي قفازات.') },
  { id: 'automotive', name: T('OMNEX Automotive', 'أومنيكس للسيارات'), line: T('Commercial vehicle spare parts', 'قطع غيار المركبات التجارية'), p: T('Parts for commercial vehicles, sourced against a confirmed number rather than pushed from a shelf.', 'قطع غيار للمركبات التجارية تُورَّد برقم مؤكد لا من رف المخزون.') },
  { id: 'industrial', name: T('OMNEX Industrial', 'أومنيكس للصناعة'), line: T('Heavy machinery and concrete equipment', 'المعدات الثقيلة ومعدات الخرسانة'), p: T('Components for earthmoving, lifting, power and concrete equipment, where the wrong seal costs a day.', 'مكونات لمعدات الحفر والرفع والطاقة والخرسانة، حيث تكلّفك الجلبة الخاطئة يوم عمل.') },
  { id: 'connect', name: T('OMNEX Connect', 'أومنيكس للاتصال'), line: T('GPS, tyre pressure and sensors', 'التتبع وضغط الإطارات والحساسات'), p: T('Hardware that reports back: where the vehicle is, how the tyre is holding, what the tank contains.', 'أجهزة ترسل البيانات: أين المركبة، وكيف حال الإطار، وماذا في الخزان.') },
  { id: 'commerce', name: T('OMNEX Commerce', 'أومنيكس للتجارة'), line: T('Online sales and marketplace', 'البيع الإلكتروني والأسواق'), p: T('Selling online, and later a verified place for others to do the same.', 'البيع عبر الإنترنت، ولاحقاً سوق موثّق يبيع فيه الآخرون.') },
  { id: 'global', name: T('OMNEX Global', 'أومنيكس العالمية'), line: T('Brokerage and representation', 'الوساطة والتمثيل التجاري'), p: T('Introductions between manufacturers abroad and buyers in the Gulf, on terms both sides have signed.', 'تعريف بين المصنّعين في الخارج والمشترين في الخليج بشروط وقّعها الطرفان.') },
];

export const services: Service[] = [
  { slug: 'software-development', division: 'technology', figure: 'code', open: true, t: T('Software development', 'تطوير البرمجيات'),
    lead: T('Custom systems for work that spreadsheets have stopped coping with.', 'أنظمة مخصصة لأعمال لم تعد الجداول تكفيها.'),
    does: [T('ERP, maintenance and stock systems', 'أنظمة ERP والصيانة والمخزون'), T('Connections between the systems you already run', 'ربط الأنظمة التي تستخدمها حالياً'), T('Automation of reports, checks and approvals', 'أتمتة التقارير والفحوصات والموافقات'), T('Hosting on shared cloud, dedicated cloud or your own servers', 'استضافة سحابية مشتركة أو مخصصة أو على خوادمك')],
    send: [T('The process as it works today, even as a photo of the whiteboard', 'سير العمل الحالي ولو صورة للسبورة'), T('Who uses it and where', 'من يستخدمه وأين'), T('Any export or sample file', 'أي ملف تصدير أو نموذج')],
    note: T('Work is billed by milestone, with support agreed separately.', 'تُحتسب الأعمال على مراحل، ويُتفق على الدعم بشكل منفصل.') },
  { slug: 'mobile-app-development', division: 'technology', figure: 'mobile', open: true, t: T('Mobile app development', 'تطوير تطبيقات الجوال'),
    lead: T('Android and iPhone apps that keep working when the signal does not.', 'تطبيقات أندرويد وآيفون تعمل حتى عند انقطاع الشبكة.'),
    does: [T('Inspection, delivery and field service apps', 'تطبيقات الفحص والتوصيل والخدمة الميدانية'), T('Offline capture with later sync', 'إدخال دون اتصال ومزامنة لاحقة'), T('Photo, barcode and signature capture', 'التقاط الصور والباركود والتوقيع'), T('Arabic and English in one app', 'العربية والإنجليزية في تطبيق واحد')],
    send: [T('The job the app replaces', 'العمل الذي سيحل التطبيق محله'), T('Phones your team carries', 'الهواتف التي يحملها فريقك'), T('Systems it has to talk to', 'الأنظمة التي يجب أن يتصل بها')] },
  { slug: 'website-development', division: 'technology', figure: 'web', open: true, t: T('Website development', 'تطوير المواقع الإلكترونية'),
    lead: T('Fast bilingual websites that bring enquiries, not only visits.', 'مواقع سريعة بلغتين تجلب طلبات لا زيارات فقط.'),
    does: [T('Company websites and landing pages', 'مواقع الشركات وصفحات الهبوط'), T('Online stores and quotation portals', 'متاجر إلكترونية وبوابات عروض أسعار'), T('Arabic layouts designed right to left', 'تصميم عربي من اليمين إلى اليسار'), T('Search setup and care after launch', 'تهيئة محركات البحث والمتابعة بعد الإطلاق')],
    send: [T('Your logo and current site, if any', 'شعارك وموقعك الحالي إن وجد'), T('The three things a visitor should do', 'ثلاثة أمور تريد من الزائر فعلها'), T('Two or three sites you like', 'موقعان أو ثلاثة تعجبك')] },
  { slug: 'software-licensing-saas', division: 'technology', figure: 'saas', open: true, t: T('Software licensing and SaaS', 'تراخيص البرمجيات والاشتراكات'),
    lead: T('Subscribe to a product that already works, and have it set up with your data.', 'اشترك في منتج جاهز ونهيّئه لك ببياناتك.'),
    does: [T('Tyre Pulse, EasyVoiceQuote and ANUM360 OS', 'Tyre Pulse وEasyVoiceQuote وANUM360 OS'), T('Monthly or annual licences', 'تراخيص شهرية أو سنوية'), T('Data migration, setup and training', 'نقل البيانات والتهيئة والتدريب'), T('Private or white-label deployment', 'تشغيل خاص أو بعلامتك التجارية')],
    send: [T('Number of vehicles, sites or users', 'عدد المركبات أو المواقع أو المستخدمين'), T('How you record it now', 'طريقة التسجيل الحالية'), T('When you want to start', 'موعد البدء المطلوب')],
    note: T('Migration, integration, training and support are quoted separately.', 'يُسعّر النقل والربط والتدريب والدعم بشكل منفصل.') },
  { slug: 'gps-tpms-iot', division: 'connect', figure: 'iot', open: false, t: T('GPS, TPMS and IoT equipment', 'أجهزة GPS وTPMS وإنترنت الأشياء'),
    lead: T('Trackers, tyre-pressure sensors and tank probes, fitted and connected.', 'أجهزة تتبع وحساسات ضغط الإطارات ومجسات الخزانات، مركّبة ومتصلة.'),
    does: [T('GPS trackers and CAN bus devices', 'أجهزة تتبع GPS وأجهزة CAN bus'), T('Tyre-pressure and temperature monitoring', 'مراقبة ضغط الإطارات وحرارتها'), T('Fuel and cold-chain sensors', 'حساسات الوقود وسلسلة التبريد'), T('Dash cameras, RFID and BLE tags', 'كاميرات القيادة وبطاقات RFID وBLE')],
    send: [T('Vehicle types and count', 'أنواع المركبات وعددها'), T('What you want to be alerted about', 'ما الذي تريد التنبيه عنه'), T('Countries the vehicles drive in', 'الدول التي تسير فيها المركبات')],
    note: T('This line opens once telecom dealer registration and device approvals are confirmed. Until then we record your interest and do not take orders.', 'يُفتح هذا النشاط بعد تأكيد تسجيل موزّع الاتصالات واعتماد الأجهزة. حتى ذلك الحين نسجّل اهتمامك ولا نستقبل طلبات شراء.') },
  { slug: 'automotive-spare-parts', division: 'automotive', figure: 'auto', open: true, t: T('Automotive spare parts', 'قطع غيار السيارات والشاحنات'),
    lead: T('From an injector to a leaf spring, sourced to your VIN.', 'من البخاخ إلى الياي، نورّدها حسب رقم الهيكل.'),
    does: [T('Engine, filtration, cooling and fuel', 'المحرك والفلاتر والتبريد والوقود'), T('Transmission, braking and suspension', 'ناقل الحركة والفرامل والتعليق'), T('Electrical parts and sensors', 'الكهرباء والحساسات'), T('Wheel-end parts, belts, seals and body', 'قطع العجلات والسيور والجلب والبدي')],
    send: [T('OEM number or VIN', 'رقم القطعة أو رقم الهيكل'), T('Quantity and where to deliver', 'الكمية وموقع التسليم'), T('Whether you accept aftermarket', 'هل تقبل البديل')],
    note: T('Tyres, batteries, lubricants and tools need separate licence checks, so ask before you order.', 'الإطارات والبطاريات والزيوت والعدد تحتاج تحققاً منفصلاً من الترخيص، فاسأل قبل الطلب.') },
  { slug: 'heavy-machinery-spare-parts', division: 'industrial', figure: 'heavy', open: true, t: T('Heavy machinery spare parts', 'قطع غيار المعدات الثقيلة'),
    lead: T('Hydraulics, undercarriage and concrete equipment, matched to the serial plate.', 'هيدروليك وجنزير ومعدات خرسانة، نطابقها مع لوحة الرقم التسلسلي.'),
    does: [T('Excavators, loaders, dozers and cranes', 'حفارات ولوادر وبلدوزرات ورافعات'), T('Concrete pumps, transit mixers and batching plants', 'مضخات خرسانة وخلاطات ومحطات خلط'), T('Generators, compressors and road equipment', 'مولدات وضواغط ومعدات طرق'), T('Trailers and workshop equipment', 'مقطورات ومعدات ورش')],
    send: [T('Make, model and machine serial', 'الماركة والموديل والرقم التسلسلي'), T('Part number or a photo of the old part', 'رقم القطعة أو صورة القطعة القديمة'), T('How urgent it is', 'درجة الاستعجال')] },
  { slug: 'e-commerce', division: 'commerce', figure: 'shop', open: false, t: T('E-commerce', 'التجارة الإلكترونية'),
    lead: T('Direct online sales, starting with products we can stand behind.', 'بيع مباشر عبر الإنترنت، نبدأ بمنتجات نضمنها.'),
    does: [T('An OMNEX online store', 'متجر أومنيكس الإلكتروني'), T('Listings on regional marketplaces where eligible', 'عرض المنتجات في الأسواق الإقليمية عند الأهلية'), T('Order-based fulfilment rather than bulk stock', 'تنفيذ حسب الطلب بدل المخزون الكبير')],
    send: [T('Products you would buy online', 'المنتجات التي تفضّل شراءها إلكترونياً'), T('Your country', 'دولتك')],
    note: T('The store is not open and this site takes no payments.', 'المتجر غير مفتوح بعد، ولا يستقبل هذا الموقع أي مدفوعات.') },
  { slug: 'commercial-brokerage', division: 'global', figure: 'broker', open: true, t: T('Commercial brokerage', 'الوساطة التجارية'),
    lead: T('We introduce buyers and manufacturers, and the commission is agreed before the introduction.', 'نعرّف المشترين بالمصنّعين، ونتفق على العمولة قبل التعريف.'),
    does: [T('Sourcing for Gulf buyers', 'البحث عن مورّدين للمشترين في الخليج'), T('Gulf representation for manufacturers', 'تمثيل المصنّعين في الخليج'), T('Written commission and introduction terms', 'شروط عمولة وتعريف مكتوبة')],
    send: [T('What you want to buy or sell', 'ما تريد شراءه أو بيعه'), T('Quantity and target countries', 'الكمية والدول المستهدفة'), T('Company profile', 'الملف التعريفي للشركة')] },
  { slug: 'online-marketplace', division: 'commerce', figure: 'market', open: false, t: T('Online marketplace operations', 'تشغيل الأسواق الإلكترونية'),
    lead: T('A marketplace where every seller has been checked before the first listing.', 'سوق يُتحقق فيه من كل بائع قبل أول إعلان.'),
    does: [T('Verified sellers and transporters', 'بائعون وناقلون موثّقون'), T('Quotation requests sent to several suppliers', 'طلبات أسعار تُرسل إلى عدة مورّدين'), T('Clear dispute and return terms', 'شروط واضحة للنزاعات والإرجاع')],
    send: [T('Whether you buy, sell or transport', 'هل تشتري أم تبيع أم تنقل'), T('Categories and countries', 'الفئات والدول')],
    note: T('Planned for a later phase. We will not hold customer money without the licence for it.', 'مخطط لمرحلة لاحقة. لن نحتفظ بأموال العملاء دون الترخيص اللازم.') },
];
export const serviceBySlug = (s: string) => services.find((x) => x.slug === s);
export const divisionById = (s: string) => divisions.find((x) => x.id === s);

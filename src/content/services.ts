import { T } from '@/lib/i18n';
import type { Kind } from '@/lib/enquiry';

export type DivisionId = 'technology' | 'automotive' | 'industrial' | 'connect' | 'commerce' | 'global';
export type Figure = 'code' | 'mobile' | 'web' | 'saas' | 'iot' | 'auto' | 'heavy' | 'shop' | 'broker' | 'market' | 'consult' | 'design' | 'ai' | 'chip';
type TT = { en: string; ar: string };
/** How the licensing authority files the activity. `official` is the exact name chosen on the application, so keep it word for word. */
export type Group = 'trade' | 'services' | 'commerce';
export const groups: { id: Group; t: TT; p: TT }[] = [
  { id: 'trade', t: T('Trading', 'التجارة'), p: T('Goods we source, import and export.', 'بضائع نبحث عن مصادرها ونستوردها ونصدّرها.') },
  { id: 'services', t: T('Services', 'الخدمات'), p: T('Work our team does for you.', 'أعمال ينفذها فريقنا لك.') },
  { id: 'commerce', t: T('Ecommerce', 'التجارة الإلكترونية'), p: T('Our online store. Not open yet.', 'متجرنا الإلكتروني، ولم يُفتح بعد.') },
];
export type Service = { group?: Group; official?: string; slug: string; division: DivisionId; figure: Figure; open: boolean; t: TT; lead: TT; does: TT[]; send: TT[]; note?: TT };

export const divisions: { id: DivisionId; name: TT; line: TT; p: TT }[] = [
  { id: 'technology', name: T('OMNEX Technology', 'أومنيكس للتقنية'), line: T('Consultancy, AI, software, portals and design', 'استشارات وذكاء اصطناعي وبرمجيات وبوابات وتصميم'), p: T('We advise, design and build for operations in yards, workshops and plants, where the person using the screen may be wearing gloves.', 'نقدم الاستشارات والتصميم والبرمجيات للعمليات في الساحات والورش والمصانع، حيث قد يستخدم الشاشة شخص يرتدي قفازات.') },
  { id: 'automotive', name: T('OMNEX Automotive', 'أومنيكس للسيارات'), line: T('Car and commercial vehicle spare parts', 'قطع غيار السيارات والمركبات التجارية'), p: T('New parts for cars and commercial vehicles, sourced against a confirmed number rather than pushed from a shelf.', 'قطع غيار جديدة للسيارات والمركبات التجارية نورّدها بناءً على رقم مؤكد، لا لمجرد توفرها في المخزون.') },
  { id: 'industrial', name: T('OMNEX Industrial', 'أومنيكس للصناعة'), line: T('Heavy machinery and concrete equipment', 'المعدات الثقيلة ومعدات الخرسانة'), p: T('Components for earthmoving, lifting, power and concrete equipment, where the wrong seal costs a day.', 'مكونات لمعدات الحفر والرفع والطاقة والخرسانة، حيث يكلّفك مانع التسرب الخاطئ يوم عمل.') },
  { id: 'connect', name: T('OMNEX Connect', 'أومنيكس للاتصال'), line: T('Electronic devices, GPS and sensors', 'الأجهزة الإلكترونية والتتبع والحساسات'), p: T('Electronic devices in quantity today. Tracking and sensor equipment once approvals are in place.', 'أجهزة إلكترونية بالجملة اليوم، وأجهزة تتبع وحساسات بعد اكتمال الموافقات.') },
  { id: 'commerce', name: T('OMNEX Commerce', 'أومنيكس للتجارة'), line: T('Online sales and marketplace', 'البيع الإلكتروني والأسواق'), p: T('An online store in preparation, then a marketplace for verified sellers.', 'متجر إلكتروني قيد الإعداد، يليه سوق للبائعين الموثّقين.') },
  { id: 'global', name: T('OMNEX Global', 'أومنيكس العالمية'), line: T('Brokerage and representation', 'الوساطة والتمثيل التجاري'), p: T('Introductions between manufacturers abroad and buyers in the Gulf, on terms both sides have signed.', 'تعريف بين المصنّعين في الخارج والمشترين في الخليج بشروط وقّعها الطرفان.') },
];

export const services: Service[] = [
  { group: 'services', official: 'Information Technology Consultancy', slug: 'it-consultancy', division: 'technology', figure: 'consult', open: true, t: T('IT consultancy', 'استشارات تقنية المعلومات'),
    lead: T('A clear look at your systems before you spend on new ones.', 'نظرة واضحة على أنظمتك قبل أن تنفق على أنظمة جديدة.'),
    does: [T('Review of the systems, data and licences you have', 'مراجعة الأنظمة والبيانات والتراخيص لديك'), T('Requirements and scope written so suppliers can quote on them', 'كتابة المتطلبات والنطاق ليتمكن المورّدون من التسعير'), T('Software selection and comparison', 'اختيار البرامج ومقارنتها'), T('Cloud, backup and access planning', 'تخطيط السحابة والنسخ الاحتياطي والصلاحيات'), T('Checking quotations you received from software suppliers', 'مراجعة عروض الأسعار التي وصلتك من مورّدي البرمجيات'), T('A reporting plan: which numbers you need, and where they come from', 'خطة تقارير: الأرقام التي تحتاجها ومصدر كل منها'), T('Finding the first tasks worth giving to AI', 'تحديد أول المهام التي تستحق الذكاء الاصطناعي')],
    send: [T('A list of the systems you use', 'قائمة بالأنظمة التي تستخدمها'), T('What slows your team down', 'ما الذي يبطئ فريقك'), T('The decision you need to make, and by when', 'القرار المطلوب وموعده')],
    note: T('You receive written findings that you can take to any supplier.', 'تستلم نتائج مكتوبة يمكنك تقديمها لأي مورّد.') },
  { group: 'services', official: 'Artificial Intelligence Developing Services', slug: 'ai-development', division: 'technology', figure: 'ai', open: true, t: T('AI development', 'تطوير الذكاء الاصطناعي'),
    lead: T('AI for one clear task, with a person checking what matters.', 'ذكاء اصطناعي لمهمة محددة، مع مراجعة بشرية للنتائج المهمة.'),
    does: [T('Reading invoices, forms and job cards into your system', 'قراءة الفواتير والنماذج وأوامر العمل وإدخالها في نظامك'), T('Assistants that answer from your own documents', 'مساعدون يجيبون من مستنداتك'), T('Voice and photo input in Arabic and English', 'إدخال بالصوت والصورة بالعربية والإنجليزية'), T('A small pilot on your data before a full build', 'تجربة صغيرة على بياناتك قبل البناء الكامل')],
    send: [T('The task, and how long it takes today', 'المهمة والوقت الذي تستغرقه اليوم'), T('A few real examples with private details removed', 'أمثلة حقيقية بعد حذف التفاصيل الخاصة'), T('What happens when the answer is wrong', 'ما الذي يحدث عندما تكون الإجابة خاطئة')],
    note: T('AI makes mistakes. We agree the checks and the limits in writing before anything goes live.', 'الذكاء الاصطناعي يخطئ. نتفق كتابياً على الفحوصات والحدود قبل التشغيل.') },
  { group: 'services', official: 'Specialized design activities', slug: 'specialized-design', division: 'technology', figure: 'design', open: true, t: T('Specialized design', 'التصميم المتخصص'),
    lead: T('Identity, interface and print design that works in Arabic and English from the first sketch.', 'تصميم الهوية والواجهات والمطبوعات، يعمل بالعربية والإنجليزية من أول مسودة.'),
    does: [T('Logo and visual identity', 'الشعار والهوية البصرية'), T('Screen design for apps, websites and dashboards', 'تصميم شاشات التطبيقات والمواقع ولوحات التحكم'), T('Catalogues, data sheets and packaging', 'الكتالوجات ونشرات البيانات والتغليف'), T('Vehicle and site signage artwork', 'تصاميم المركبات ولوحات المواقع')],
    send: [T('What the design is for and who will see it', 'الغرض من التصميم ومن سيراه'), T('Your current logo and files, if any', 'شعارك وملفاتك الحالية إن وجدت'), T('Sizes, languages and the date you need it', 'المقاسات واللغات والموعد المطلوب')] },
  { slug: 'software-development', division: 'technology', figure: 'code', open: true, t: T('Software development', 'تطوير البرمجيات'),
    lead: T('Custom systems for work that spreadsheets have stopped coping with.', 'أنظمة مخصصة لأعمال لم تعد الجداول تكفيها.'),
    does: [T('ERP, maintenance and stock systems', 'أنظمة ERP والصيانة والمخزون'), T('Connections between the systems you already run', 'ربط الأنظمة التي تستخدمها حالياً'), T('Automation of reports, checks and approvals', 'أتمتة التقارير والفحوصات والموافقات'), T('Hosting on shared cloud, dedicated cloud or your own servers', 'استضافة سحابية مشتركة أو مخصصة أو على خوادمك')],
    send: [T('The process as it works today, even as a photo of the whiteboard', 'سير العمل الحالي ولو صورة للسبورة'), T('Who uses it and where', 'من يستخدمه وأين'), T('Any export or sample file', 'أي ملف تصدير أو نموذج')],
    note: T('Work is billed by milestone, with support agreed separately.', 'تُصدر الفواتير حسب مراحل العمل، ويُتفق على الدعم بشكل منفصل.') },
  { slug: 'mobile-app-development', division: 'technology', figure: 'mobile', open: true, t: T('Mobile app development', 'تطوير تطبيقات الجوال'),
    lead: T('Android and iPhone apps that keep working when the signal does not.', 'تطبيقات أندرويد وآيفون تعمل حتى عند انقطاع الشبكة.'),
    does: [T('Inspection, delivery and field service apps', 'تطبيقات الفحص والتوصيل والخدمة الميدانية'), T('Offline capture with later sync', 'إدخال دون اتصال ومزامنة لاحقة'), T('Photo, barcode and signature capture', 'التقاط الصور والباركود والتوقيع'), T('Arabic and English in one app', 'العربية والإنجليزية في تطبيق واحد')],
    send: [T('The job the app replaces', 'العمل الذي سيحل التطبيق محله'), T('Phones your team carries', 'الهواتف التي يحملها فريقك'), T('Systems it has to talk to', 'الأنظمة التي يجب أن يتصل بها')] },
  { group: 'services', official: 'Web portals', slug: 'website-development', division: 'technology', figure: 'web', open: true, t: T('Web portals and websites', 'البوابات والمواقع الإلكترونية'),
    lead: T('Portals and websites in Arabic and English, built around what the visitor came to do.', 'بوابات ومواقع بالعربية والإنجليزية، مصممة حول ما جاء الزائر لإنجازه.'),
    does: [T('Customer, supplier and staff portals', 'بوابات للعملاء والمورّدين والموظفين'), T('Company websites and landing pages', 'مواقع الشركات وصفحات الهبوط'), T('Online stores and quotation portals', 'متاجر إلكترونية وبوابات عروض أسعار'), T('Arabic layouts designed right to left', 'تصميم عربي من اليمين إلى اليسار'), T('Search setup and care after launch', 'تهيئة الموقع لمحركات البحث والمتابعة بعد الإطلاق')],
    send: [T('Your logo and current site, if any', 'شعارك وموقعك الحالي إن وجد'), T('The three things a visitor should do', 'ثلاثة أمور تريد من الزائر فعلها'), T('Two or three sites you like', 'موقعان أو ثلاثة تعجبك')] },
  { group: 'services', official: 'Software publishing', slug: 'software-licensing-saas', division: 'technology', figure: 'saas', open: true, t: T('Software publishing and SaaS', 'نشر البرمجيات وخدمات SaaS'),
    lead: T('License our software by written quotation and have it set up with your data.', 'احصل على ترخيص برمجياتنا بعرض سعر مكتوب، ونهيّئها لك ببياناتك.'),
    does: [T('Tyre Pulse and EasyVoiceQuote', 'Tyre Pulse وEasyVoiceQuote'), T('Licence terms agreed in writing', 'شروط ترخيص متفق عليها كتابةً'), T('Data migration, setup and training', 'نقل البيانات والتهيئة والتدريب'), T('Private or white label deployment', 'تشغيل خاص أو بعلامتك التجارية')],
    send: [T('Number of vehicles, sites or users', 'عدد المركبات أو المواقع أو المستخدمين'), T('How you record it now', 'طريقة التسجيل الحالية'), T('When you want to start', 'موعد البدء المطلوب')],
    note: T('Migration, integration, training and support are quoted separately.', 'يُسعَّر نقل البيانات والربط والتدريب والدعم كلٌّ على حدة.') },
  { group: 'trade', official: 'Wholesale of Electronic Devices Trading For Specializations', slug: 'electronic-devices', division: 'connect', figure: 'chip', open: true, t: T('Electronic devices wholesale', 'تجارة الأجهزة الإلكترونية بالجملة'),
    lead: T('Specialist devices in quantity for workshops, sites and resellers, quoted by model number.', 'أجهزة متخصصة بالكميات للورش والمواقع والموزّعين، نسعّرها حسب رقم الموديل.'),
    does: [T('Diagnostic and measuring devices', 'أجهزة الفحص والقياس'), T('Displays, controllers and industrial electronics', 'الشاشات ووحدات التحكم والإلكترونيات الصناعية'), T('Barcode scanners and rugged handhelds', 'قارئات الباركود والأجهزة المحمولة المتينة'), T('Bulk quotations with landed price and lead time', 'عروض بالجملة مع السعر شاملاً الشحن والجمارك ومدة التوريد')],
    send: [T('Brand and model number, or the specification', 'الماركة ورقم الموديل أو المواصفات'), T('Quantity and delivery country', 'الكمية ودولة التسليم'), T('Any approval or certificate you need', 'أي اعتماد أو شهادة مطلوبة')],
    note: T('Devices that send a radio signal need approval before import, so we confirm that first.', 'الأجهزة التي تبث إشارة لاسلكية تحتاج إلى اعتماد قبل الاستيراد، لذلك نتأكد من ذلك أولاً.') },
  { slug: 'gps-tpms-iot', division: 'connect', figure: 'iot', open: false, t: T('GPS, TPMS and IoT equipment', 'أجهزة GPS وTPMS وإنترنت الأشياء'),
    lead: T('Planned: trackers, tyre pressure sensors and tank probes for fleets.', 'قريباً بعد الموافقات: أجهزة تتبع وحساسات ضغط الإطارات ومجسات خزانات للأساطيل.'),
    does: [T('GPS trackers and CAN bus devices', 'أجهزة تتبع GPS وأجهزة CAN bus'), T('Tyre pressure and temperature monitoring', 'مراقبة ضغط الإطارات وحرارتها'), T('Fuel and cold chain sensors', 'حساسات الوقود وسلسلة التبريد'), T('Dash cameras, RFID and BLE tags', 'كاميرات القيادة وبطاقات RFID وBLE')],
    send: [T('Vehicle types and count', 'أنواع المركبات وعددها'), T('What you want to be alerted about', 'ما الذي تريد التنبيه عنه'), T('Countries the vehicles drive in', 'الدول التي تسير فيها المركبات')],
    note: T('This line opens once telecom dealer registration and device approvals are confirmed. Until then we record your interest and do not take orders.', 'يُفتح هذا النشاط بعد تأكيد تسجيل موزّع الاتصالات واعتماد الأجهزة. حتى ذلك الحين نسجّل اهتمامك ولا نستقبل طلبات شراء.') },
  { group: 'trade', official: 'Cars New Spare Parts Trading - Import & Export', slug: 'automotive-spare-parts', division: 'automotive', figure: 'auto', open: true, t: T('Automotive spare parts', 'قطع غيار السيارات والشاحنات'),
    lead: T('From an injector to a leaf spring, sourced to your VIN.', 'من البخاخ إلى الياي، نورّدها حسب رقم الهيكل.'),
    does: [T('New parts for cars, vans and commercial vehicles', 'قطع جديدة للسيارات والحافلات الصغيرة والمركبات التجارية'), T('Engine, filtration, cooling and fuel', 'المحرك والفلاتر والتبريد والوقود'), T('Transmission, braking and suspension', 'ناقل الحركة والفرامل والتعليق'), T('Electrical parts and sensors', 'الكهرباء والحساسات'), T('Wheel end parts, belts, seals and body', 'قطع العجلات والسيور وموانع التسرب وأجزاء الهيكل')],
    send: [T('OEM number or VIN', 'رقم القطعة أو رقم الهيكل'), T('Quantity and where to deliver', 'الكمية وموقع التسليم'), T('Whether you accept aftermarket', 'هل تقبل البديل')],
    note: T('Tyres, batteries, lubricants and tools need separate licence checks, so ask before you order.', 'الإطارات والبطاريات والزيوت والعدد تحتاج تحققاً منفصلاً من الترخيص، فاسأل قبل الطلب.') },
  { group: 'trade', official: 'Heavy Equipment & Machinery Spare Parts Trading Import & Export', slug: 'heavy-machinery-spare-parts', division: 'industrial', figure: 'heavy', open: true, t: T('Heavy machinery spare parts', 'قطع غيار المعدات الثقيلة'),
    lead: T('Hydraulics, undercarriage and concrete equipment, matched to the serial plate.', 'هيدروليك وجنزير ومعدات خرسانة، نطابقها مع لوحة الرقم التسلسلي.'),
    does: [T('Excavators, loaders, dozers and cranes', 'حفارات ولوادر وبلدوزرات ورافعات'), T('Concrete pumps, transit mixers and batching plants', 'مضخات خرسانة وخلاطات ومحطات خلط'), T('Generators, compressors and road equipment', 'مولدات وضواغط ومعدات طرق'), T('Trailers and workshop equipment', 'مقطورات ومعدات ورش')],
    send: [T('Make, model and machine serial', 'الماركة والموديل والرقم التسلسلي'), T('Part number or a photo of the old part', 'رقم القطعة أو صورة القطعة القديمة'), T('How urgent it is', 'درجة الاستعجال')] },
  { group: 'commerce', official: 'E-Commerce', slug: 'e-commerce', division: 'commerce', figure: 'shop', open: false, t: T('Ecommerce', 'التجارة الإلكترونية'),
    lead: T('Our online store is in preparation. Tell us what you would buy from it.', 'متجرنا الإلكتروني قيد الإعداد. أخبرنا بما تود شراءه منه.'),
    does: [T('An OMNEX online store', 'متجر أومنيكس الإلكتروني'), T('Listings on regional marketplaces where eligible', 'عرض المنتجات في الأسواق الإقليمية المتاحة لنا'), T('Order based fulfilment rather than bulk stock', 'تنفيذ حسب الطلب بدل المخزون الكبير')],
    send: [T('Products you would buy online', 'المنتجات التي تفضّل شراءها إلكترونياً'), T('Your country', 'دولتك')],
    note: T('The store is not open and this site takes no payments.', 'المتجر غير مفتوح بعد، ولا يستقبل هذا الموقع أي مدفوعات.') },
  { group: 'services', official: 'Commercial Brokers', slug: 'commercial-brokerage', division: 'global', figure: 'broker', open: true, t: T('Commercial brokerage', 'الوساطة التجارية'),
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
/** A division page earns its place in search only when it gathers more than one open service. */
export const inSearch = (id: string) => services.filter((s) => s.division === id && s.open).length > 1;
export const divisionById = (s: string) => divisions.find((x) => x.id === s);
/** The ten activities on the licence application, in the order visitors see them. Everything else in `services` is a page that sits under one of these. */
export const activities = ['heavy-machinery-spare-parts', 'automotive-spare-parts', 'electronic-devices', 'it-consultancy', 'ai-development', 'software-licensing-saas', 'website-development', 'specialized-design', 'commercial-brokerage', 'e-commerce'].map((s) => serviceBySlug(s)!);
/** What visitors see: four needs instead of the licence list. Every page belongs to exactly one. */
export const areas: { id: string; short: TT; t: TT; p: TT; photo?: string; s: string[] }[] = [
  { id: 'parts', short: T('Parts', 'قطع غيار'), t: T('Parts for vehicles and machines', 'قطع للمركبات والمعدات'), p: T('Send the number or a photo of the data plate. We check the fit before we quote.', 'أرسل الرقم أو صورة لوحة البيانات. نتحقق من التوافق قبل التسعير.'), photo: 'gear', s: ['heavy-machinery-spare-parts', 'automotive-spare-parts'] },
  { id: 'devices', short: T('Devices', 'أجهزة'), t: T('Devices in quantity', 'أجهزة بالكميات'), p: T('Scanners, displays, controllers and diagnostic tools, priced by model and quantity.', 'قارئات باركود وشاشات ووحدات تحكم وأجهزة فحص، نسعّرها حسب الموديل والكمية.'), photo: 'gps', s: ['electronic-devices', 'gps-tpms-iot'] },
  { id: 'systems', short: T('Software', 'برمجيات'), t: T('Consultancy, software and design', 'استشارات وبرمجيات وتصميم'), p: T('We find what slows you down, then plan, design and build the fix.', 'نحدد ما يبطئ عملك، ثم نخطط الحل ونصممه ونبنيه.'), photo: 'robot', s: ['it-consultancy', 'ai-development', 'software-development', 'software-licensing-saas', 'website-development', 'mobile-app-development', 'specialized-design'] },
  { id: 'sourcing', short: T('Sourcing', 'وساطة'), t: T('Suppliers and buyers', 'المورّدون والمشترون'), p: T('Looking for a maker, or for buyers? We introduce both sides on written terms.', 'تبحث عن مصنّع أو عن مشترين؟ نعرّف كل طرف بالآخر وفق شروط مكتوبة.'), s: ['commercial-brokerage', 'e-commerce', 'online-marketplace'] },
];
export const areaOf = (slug: string) => areas.find((a) => a.s.includes(slug))!;
export const inArea = (id: string) => areas.find((a) => a.id === id)!.s.map((x) => serviceBySlug(x)!);
export const inGroup = (g: Group) => activities.filter((a) => a.group === g);
const kindOf: Partial<Record<string, Kind>> = { 'it-consultancy': 'consulting', 'ai-development': 'ai', 'specialized-design': 'design', 'electronic-devices': 'electronics' };
/** The label a request carries in the dashboard. */
export const kindFor = (s: Service): Kind => kindOf[s.slug] ?? (s.division === 'technology' ? 'software' : s.division === 'connect' ? 'iot' : s.division === 'commerce' ? 'commerce' : s.division === 'global' ? 'brokerage' : 'parts');

/** Every service has a photograph (public/<name>.webp): the goods themselves, or the kind of work. The work pictures are free library photographs (sources in docs/PHOTO_CREDITS.md), so none may be described as our office, stock, staff or a finished project. To use your own picture, replace the file and keep its name. AI is always shown by the robot. Keys are activity or division ids. */
export const photos: Partial<Record<string, string>> = { 'automotive-spare-parts': 'turbo', automotive: 'turbo', 'heavy-machinery-spare-parts': 'gear', industrial: 'gear', 'electronic-devices': 'gps', 'gps-tpms-iot': 'gps', technology: 'robot', 'it-consultancy': 'consult', 'ai-development': 'robot', 'software-development': 'software', 'software-licensing-saas': 'servers', 'website-development': 'web', 'mobile-app-development': 'phone', 'specialized-design': 'design', 'commercial-brokerage': 'trade', 'e-commerce': 'shop', 'online-marketplace': 'market' };

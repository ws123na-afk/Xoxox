import { T } from '@/lib/i18n';

/** Fill these in when confirmed. Empty values are never shown on the site. */
export const company = {
  legalName: 'OMNEX Gulf Solutions F.Z.C',
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '',
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE ?? '',
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP ?? '',
  address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS ?? '',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
};

export const ui = {
  menu: T('Menu', 'القائمة'), close: T('Close', 'إغلاق'),
  theme: T('Switch between dark and light', 'التبديل بين الداكن والفاتح'),
  skip: T('Skip to content', 'تخطَّ إلى المحتوى'),
  divisions: T('Divisions', 'الأقسام'), activities: T('Activities', 'الأنشطة'), unsure: T('Not sure? Describe what you need', 'غير متأكد؟ صف ما تحتاجه'), all: T('See all activities', 'عرض كل الأنشطة'), services: T('Services', 'الخدمات'), parts: T('Spare parts', 'قطع الغيار'),
  software: T('Software', 'البرمجيات'), industries: T('Industries', 'القطاعات'), about: T('About', 'عن الشركة'),
  partners: T('Partners', 'الشركاء'), contact: T('Contact', 'اتصل بنا'), quote: T('Get a quote', 'احصل على عرض سعر'),
  privacy: T('Privacy policy', 'سياسة الخصوصية'), terms: T('Terms and conditions', 'الشروط والأحكام'), warranty: T('Warranty and returns', 'الضمان والإرجاع'),
  company: T('Company', 'الشركة'), legal: T('Legal', 'قانوني'),
  now: T('Taking requests', 'نستقبل الطلبات'), later: T('Register interest', 'سجّل اهتمامك'),
  tagline: T('Connecting Industries. Powering Progress.', 'نربط الصناعات. ندعم التقدّم.'),
  partOf: T('Part of', 'ضمن'),
};

export const home = {
  h1: T('Truck and machinery parts, and the software to run a fleet.', 'قطع الشاحنات والمعدات، والبرنامج الذي يدير الأسطول.'),
  body: T('Send a part number, VIN or machine serial. We check that it fits, then quote genuine, OEM and aftermarket options side by side.', 'أرسل رقم القطعة أو الهيكل أو الرقم التسلسلي. نتحقق من التوافق ثم نسعّر الخيارات الأصلية وOEM والبديلة جنباً إلى جنب.'),
  noNumber: T('No number?', 'لا تعرف الرقم؟'), sendPhoto: T('Send a photo or describe the part', 'أرسل صورة أو صف القطعة'),
  brandline: T('One Vision. Infinite Possibilities.', 'رؤية واحدة. إمكانات بلا حدود.'),
  explore: T('See everything we do', 'اطّلع على كل ما نقدمه'),
  stages: [
    { t: T('Technology', 'التقنية'), p: T('Fleet, quotation and business software, plus websites and apps built to order. Tyre Pulse tracks every tyre from store to scrap.', 'برمجيات للأساطيل وعروض الأسعار وإدارة الأعمال، ومواقع وتطبيقات حسب الطلب. يتابع Tyre Pulse كل إطار من المستودع حتى الإتلاف.'), href: '/divisions/technology', a: T('OMNEX Technology', 'أومنيكس للتقنية') },
    { t: T('Mobility', 'التنقّل'), p: T('Parts for the trucks and trailers that move the Gulf. Send a VIN or an OEM number and we source genuine, OEM or aftermarket options.', 'قطع غيار للشاحنات والمقطورات التي تحرّك الخليج. أرسل رقم الهيكل أو رقم القطعة ونوفّر لك خيارات أصلية أو OEM أو بديلة.'), href: '/divisions/automotive', a: T('OMNEX Automotive', 'أومنيكس للسيارات') },
    { t: T('Industrial', 'الصناعة'), p: T('Hydraulics, undercarriage, pump and mixer components for the machines that build it, matched to the serial number before we buy.', 'مكونات الهيدروليك والجنزير والمضخات والخلاطات للمعدات التي تبنيه، نطابقها مع الرقم التسلسلي قبل الشراء.'), href: '/divisions/industrial', a: T('OMNEX Industrial', 'أومنيكس للصناعة') },
  ],
  divisionsH: T('What we do', 'ماذا نقدم'),
  explodeH: T('Take the machine apart', 'فكّك المعدة'),
  explodeP: T('Drag to turn it. Pull the slider to open the assembly, then pick a component to see what we need from you to quote it.', 'اسحب لتدويرها. حرّك المؤشر لتفكيك المجموعة، ثم اختر قطعة لتعرف ما نحتاجه منك لتسعيرها.'),
  tyreH: T('Every tyre has a position, a history and a cost', 'لكل إطار موضع وسجل وتكلفة'),
  tyreP: T('This is how Tyre Pulse looks at an 8x4 transit mixer. Pick a tyre to see what the fleet manager sees.', 'هكذا يعرض Tyre Pulse خلاطة 8x4. اختر إطاراً لترى ما يراه مدير الأسطول.'),
  orderH: T('How a parts order runs', 'كيف يسير طلب القطع'),
  order: [
    { t: T('You send the number', 'ترسل الرقم'), p: T('OEM number, VIN or machine serial, with quantity. A photo of the data plate works too.', 'رقم القطعة أو الهيكل أو الرقم التسلسلي مع الكمية. وصورة لوحة البيانات تكفي أيضاً.') },
    { t: T('We verify the fit', 'نتحقق من التوافق'), p: T('The number is checked against your equipment configuration before anyone quotes.', 'نطابق الرقم مع مواصفات معدتك قبل أي تسعير.') },
    { t: T('You compare options', 'تقارن الخيارات'), p: T('Each line is labelled genuine, OEM or aftermarket, with landed price, lead time, expiry and warranty.', 'كل بند موضّح: أصلي أو OEM أو بديل، مع السعر الواصل ومدة التوريد والصلاحية والضمان.') },
    { t: T('You confirm, we buy', 'تؤكد فنشتري'), p: T('Purchase order and advance payment release the order to the supplier.', 'أمر الشراء والدفعة المقدمة يطلقان الطلب لدى المورّد.') },
    { t: T('Inspected, then delivered', 'فحص ثم تسليم'), p: T('Parts are photographed and checked on arrival, then delivered with invoice and warranty.', 'تُصوَّر القطع وتُفحص عند الوصول ثم تُسلَّم مع الفاتورة والضمان.') },
  ],
  mapH: T('Where we work', 'أين نعمل'),
  mapP: T('We start in the UAE and take enquiries from any country. For each request we confirm what we can supply, and how, under our licence and your local rules. We open in a market only when permissions and partners are in place.', 'نبدأ من الإمارات ونستقبل الطلبات من أي دولة. ونؤكد لكل طلب ما يمكننا توريده وكيف، وفق رخصتنا والأنظمة المحلية لديك. ولا نفتح في أي سوق إلا بعد اكتمال التصاريح والشركاء.'),
  closeH: T('Send us the part number.', 'أرسل لنا رقم القطعة.'),
  closeP: T('Or the software idea, or the machine that is standing still.', 'أو فكرة البرنامج، أو المعدة المتوقفة.'),
};

export const markets = [
  { id: 'ae', name: T('United Arab Emirates', 'الإمارات العربية المتحدة'), status: 'home', note: T('Company registration in Ajman Free Zone is being completed.', 'يجري استكمال تسجيل الشركة في المنطقة الحرة بعجمان.') },
  { id: 'sa', name: T('Saudi Arabia', 'المملكة العربية السعودية'), status: 'next', note: T('Next market, through compliant local partners. No office there yet.', 'السوق التالي عبر شركاء محليين ملتزمين بالأنظمة. لا يوجد مكتب هناك بعد.') },
  { id: 'om', name: T('Oman', 'عُمان'), status: 'planned', note: T('Planned after Saudi Arabia.', 'مخطط له بعد السعودية.') },
  { id: 'qa', name: T('Qatar', 'قطر'), status: 'planned', note: T('Planned after Saudi Arabia.', 'مخطط له بعد السعودية.') },
  { id: 'bh', name: T('Bahrain', 'البحرين'), status: 'planned', note: T('Planned after Saudi Arabia.', 'مخطط له بعد السعودية.') },
  { id: 'kw', name: T('Kuwait', 'الكويت'), status: 'planned', note: T('Planned after Saudi Arabia.', 'مخطط له بعد السعودية.') },
] as const;
export const marketStatus = { home: T('Home market', 'السوق الأم'), next: T('Next', 'التالي'), planned: T('Planned', 'مخطط') };

export const products = [
  { id: 'tyre-pulse', name: 'Tyre Pulse', k: T('Fleet and tyre management', 'إدارة الأسطول والإطارات'), p: T('Tyre stock, fitment history, cost per kilometre and failure patterns, by vehicle and by site.', 'مخزون الإطارات وسجل التركيب وتكلفة الكيلومتر وأنماط الأعطال، لكل مركبة وموقع.'), who: T('For fleets, ready mix producers and workshops', 'للأساطيل ومصانع الخرسانة الجاهزة والورش') },
  { id: 'easyvoicequote', name: 'EasyVoiceQuote', k: T('Quotations', 'عروض الأسعار'), p: T('Describe the job out loud and get a structured quotation to check and send.', 'صف العمل بصوتك واحصل على عرض سعر منظّم لمراجعته وإرساله.'), who: T('For contractors and service teams', 'للمقاولين وفرق الخدمة') },
  { id: 'loadpulse', name: 'LoadPulse', k: T('Transport marketplace', 'سوق النقل'), p: T('Matches verified transporters with loads. In preparation, with a pilot planned.', 'يربط الناقلين الموثّقين بالحمولات. قيد الإعداد مع مرحلة تجريبية مخططة.'), who: T('For shippers and transporters', 'للشاحنين والناقلين') },
  { id: 'anum360-os', name: 'ANUM360 OS', k: T('Business management', 'إدارة الأعمال'), p: T('Sales, stock, customers and daily operations in one system.', 'المبيعات والمخزون والعملاء والعمليات اليومية في نظام واحد.'), who: T('For small and mid sized businesses', 'للشركات الصغيرة والمتوسطة') },
];

export const industries = [
{ t: T('Ready mix concrete', 'الخرسانة الجاهزة'), p: T('Mixer gearboxes, drum rollers, pump pipes and seals, batching plant sensors, and tyre control across the fleet.', 'جيربوكسات الخلاطات ورولات الدرم ومواسير المضخات وجلبها وحساسات محطات الخلط، ومتابعة إطارات الأسطول.'), s: ['heavy-machinery-spare-parts', 'software-licensing-saas'] },
  { t: T('Transport and logistics', 'النقل والخدمات اللوجستية'), p: T('Truck and trailer parts, electronic devices and fleet software.', 'قطع الشاحنات والمقطورات والأجهزة الإلكترونية وبرمجيات الأسطول.'), s: ['automotive-spare-parts', 'electronic-devices', 'software-licensing-saas'] },
  { t: T('Construction, rental and mining', 'المقاولات والتأجير والتعدين'), p: T('Hydraulic, undercarriage and service parts for earthmoving and lifting equipment.', 'قطع الهيدروليك والجنزير والصيانة لمعدات الحفر والرفع.'), s: ['heavy-machinery-spare-parts'] },
  { t: T('Oil, gas and manufacturing', 'النفط والغاز والتصنيع'), p: T('Equipment parts and devices, plus ERP and maintenance systems.', 'قطع المعدات والأجهزة وأنظمة ERP والصيانة.'), s: ['heavy-machinery-spare-parts', 'electronic-devices', 'software-development'] },
  { t: T('Workshops', 'الورش'), p: T('Parts supply against job cards, and software to run the workshop.', 'توريد القطع حسب أوامر العمل وبرمجيات لإدارة الورشة.'), s: ['automotive-spare-parts', 'software-development'] },
  { t: T('Retail and small business', 'التجزئة والشركات الصغيرة'), p: T('Websites, apps, online stores and automation of the repetitive work.', 'مواقع وتطبيقات ومتاجر إلكترونية وأتمتة الأعمال المتكررة.'), s: ['website-development', 'specialized-design', 'ai-development'] },
];

export const about = {
  h: T('Built to be useful to people who run machines.', 'أُسست لتخدم من يشغّلون المعدات.'),
  p: T('OMNEX Gulf Solutions is a founder run company being established in Ajman Free Zone. It joins two things that usually sit in different companies: trading in parts and devices, and the consultancy, design and software that run the work around them.', 'أومنيكس الخليج للحلول شركة يديرها مؤسسوها ويجري تأسيسها في المنطقة الحرة بعجمان. تجمع بين أمرين يوجدان عادة في شركتين مختلفتين: تجارة القطع والأجهزة، والاستشارات والتصميم والبرمجيات التي تدير العمل من حولها.'),
  blocks: [
    { t: T('Vision', 'الرؤية'), p: T('A Gulf company that fleets and industrial operators rely on for the part, the data and the software behind it.', 'شركة خليجية تعتمد عليها الأساطيل والمشغّلون الصناعيون في القطعة والبيانات والبرنامج.') },
    { t: T('Mission', 'الرسالة'), p: T('Source confirmed orders carefully, build software that earns its fee, and put every promise in writing.', 'نورّد الطلبات المؤكدة بعناية، ونبني برمجيات تستحق رسومها، ونكتب كل وعد نقطعه.') },
    { t: T('Leadership', 'القيادة'), p: T('Three founders run the company, each accountable for one side of it: technology and product, commercial and supply chain, finance and administration.', 'يدير الشركة ثلاثة مؤسسين، كل منهم مسؤول عن جانب: التقنية والمنتج، والتجارة والتوريد، والمالية والإدارة.') },
  ],
  rulesH: T('Rules we hold ourselves to', 'قواعد نلتزم بها'),
  rules: [
    T('We say whether a part is genuine, OEM or aftermarket, on every line.', 'نوضح في كل بند هل القطعة أصلية أو OEM أو بديلة.'),
    T('We are an independent supplier. We do not claim a dealership without a written agreement.', 'نحن مورّد مستقل، ولا ندّعي وكالة دون اتفاق مكتوب.'),
    T('We buy after you confirm. We do not sell you stock you did not ask for.', 'نشتري بعد تأكيدك، ولا نبيعك مخزوناً لم تطلبه.'),
    T('We do not publish customer names, numbers or certifications we cannot prove.', 'لا ننشر أسماء عملاء أو أرقاماً أو شهادات لا يمكننا إثباتها.'),
  ],
};

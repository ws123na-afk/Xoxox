import { T } from '@/lib/i18n';
type TT = { en: string; ar: string };
export type Category = { id: string; group: 'truck' | 'machine'; t: TT; items: TT; need: TT };

export const categories: Category[] = [
  { id: 'engine', group: 'truck', t: T('Engine', 'المحرك'), items: T('Pistons, liners, bearings, gaskets, valves', 'مكابس، قمصان، كراسي، جوانات، صمامات'), need: T('Engine model and serial number', 'موديل المحرك ورقمه') },
  { id: 'filtration', group: 'truck', t: T('Filtration', 'الفلاتر'), items: T('Oil, air, fuel and hydraulic filters', 'فلاتر زيت وهواء ووقود وهيدروليك'), need: T('Number on the old filter, or engine model', 'الرقم على الفلتر القديم أو موديل المحرك') },
  { id: 'cooling', group: 'truck', t: T('Cooling', 'التبريد'), items: T('Radiators, water pumps, thermostats', 'رديترات، مضخات ماء، ثرموستات'), need: T('VIN and engine model', 'رقم الهيكل وموديل المحرك') },
  { id: 'transmission', group: 'truck', t: T('Transmission', 'ناقل الحركة'), items: T('Clutches, gearboxes, bearings', 'كلتشات، جيربوكسات، رمان بلي'), need: T('Number on the gearbox plate', 'الرقم على لوحة الجيربوكس') },
  { id: 'braking', group: 'truck', t: T('Braking', 'الفرامل'), items: T('Pads, drums, discs, chambers', 'فحمات، طنابير، أقراص، غرف هواء'), need: T('Axle make, drum or disc diameter', 'ماركة المحور وقطر الطنبورة أو القرص') },
  { id: 'suspension', group: 'truck', t: T('Suspension and steering', 'التعليق والتوجيه'), items: T('Leaf springs, shocks, air springs, steering pumps, tie rods, kingpins', 'يايات، مساعدات، وسائد هوائية، مضخات توجيه، أذرع، كنج بن'), need: T('VIN and axle position', 'رقم الهيكل وموضع المحور') },
  { id: 'electrical', group: 'truck', t: T('Electrical and fuel', 'الكهرباء والوقود'), items: T('Alternators, starters, sensors, injectors, pumps, lines', 'دينموهات، سلفات، حساسات، بخاخات، مضخات، خطوط'), need: T('Part number, 12 V or 24 V', 'رقم القطعة، 12 أو 24 فولت') },
  { id: 'wheel-end', group: 'truck', t: T('Wheel end', 'العجلات'), items: T('Hubs, bearings, studs, nuts, valves, TPMS sensors', 'صرر، رمان بلي، مسامير، صواميل، صمامات، حساسات TPMS'), need: T('Axle plate number, stud count', 'رقم لوحة المحور وعدد المسامير') },
  { id: 'consumables', group: 'truck', t: T('Consumables', 'المستهلكات'), items: T('Belts, seals, hoses, fittings', 'سيور، جلب، خراطيم، وصلات'), need: T('Dimensions, or a photo of the old part', 'القياسات أو صورة القطعة القديمة') },
  { id: 'body', group: 'truck', t: T('Body', 'البدي'), items: T('Mirrors, lamps, bumpers, panels', 'مرايا، مصابيح، صدامات، ألواح'), need: T('VIN, left or right side', 'رقم الهيكل، يمين أو يسار') },
  { id: 'excavators', group: 'machine', t: T('Excavators', 'الحفارات'), items: T('Hydraulic pumps, cylinders, undercarriage', 'مضخات هيدروليك، أسطوانات، جنزير'), need: T('Machine serial (PIN)', 'الرقم التسلسلي للمعدة (PIN)') },
  { id: 'wheel-loaders', group: 'machine', t: T('Wheel loaders', 'اللوادر'), items: T('Transmission, buckets, hydraulic components', 'ناقل الحركة، جرادل، مكونات هيدروليك'), need: T('Machine serial (PIN)', 'الرقم التسلسلي للمعدة (PIN)') },
  { id: 'bulldozers', group: 'machine', t: T('Bulldozers', 'البلدوزرات'), items: T('Track chains, rollers, sprockets', 'سلاسل جنزير، رولات، تروس'), need: T('Machine serial, track pitch', 'الرقم التسلسلي وخطوة الجنزير') },
  { id: 'cranes', group: 'machine', t: T('Cranes', 'الرافعات'), items: T('Hydraulics, cables, sensors', 'هيدروليك، كابلات، حساسات'), need: T('Crane serial, rope diameter', 'رقم الرافعة وقطر الحبل') },
  { id: 'forklifts', group: 'machine', t: T('Forklifts', 'الرافعات الشوكية'), items: T('Mast components, bearings, filters', 'مكونات الصاري، رمان بلي، فلاتر'), need: T('Truck serial, mast type', 'رقم الرافعة ونوع الصاري') },
  { id: 'generators', group: 'machine', t: T('Generators', 'المولدات'), items: T('Engine parts, controllers, filters', 'قطع المحرك، لوحات تحكم، فلاتر'), need: T('Engine and alternator plate numbers', 'أرقام لوحتي المحرك والمولد') },
  { id: 'concrete-pumps', group: 'machine', t: T('Concrete pumps', 'مضخات الخرسانة'), items: T('Delivery pipes, elbows, pistons, seals', 'مواسير، أكواع، مكابس، جلب'), need: T('Pipe diameter, wall thickness, flange type', 'قطر الماسورة وسماكتها ونوع الفلنجة') },
  { id: 'transit-mixers', group: 'machine', t: T('Transit mixers', 'الخلاطات'), items: T('Gearboxes, rollers, hydraulic pumps', 'جيربوكسات، رولات، مضخات هيدروليك'), need: T('Gearbox plate number, drum volume', 'رقم لوحة الجيربوكس وسعة الدرم') },
  { id: 'batching-plants', group: 'machine', t: T('Batching plants', 'محطات الخلط'), items: T('Load cells, valves, sensors, mixer blades', 'خلايا وزن، صمامات، حساسات، ريش خلط'), need: T('Mixer model, load cell capacity', 'موديل الخلاط وسعة خلية الوزن') },
  { id: 'compressors', group: 'machine', t: T('Compressors', 'الضواغط'), items: T('Filters, valves, service kits', 'فلاتر، صمامات، أطقم صيانة'), need: T('Model and serial number', 'الموديل والرقم التسلسلي') },
  { id: 'road-equipment', group: 'machine', t: T('Road equipment', 'معدات الطرق'), items: T('Bearings, hydraulic and vibration parts', 'رمان بلي، قطع هيدروليك واهتزاز'), need: T('Machine serial, drum width', 'الرقم التسلسلي وعرض الدرم') },
  { id: 'trailers', group: 'machine', t: T('Trailers', 'المقطورات'), items: T('Axles, brakes, suspension', 'محاور، فرامل، تعليق'), need: T('Axle plate number', 'رقم لوحة المحور') },
];

export const makes: Record<'truck' | 'machine', string[]> = {
  truck: ['Mercedes-Benz', 'MAN', 'Volvo', 'Scania', 'DAF', 'Iveco', 'Hino', 'Isuzu', 'Fuso', 'Sinotruk', 'Shacman'],
  machine: ['Caterpillar', 'Komatsu', 'Hitachi', 'Volvo CE', 'JCB', 'Liebherr', 'SANY', 'XCMG', 'Zoomlion', 'Hyundai', 'Develon', 'Putzmeister', 'Schwing', 'CIFA', 'SICOMA'],
};

export const grades = [
  { t: T('Genuine', 'أصلية'), by: T('Supplied in the vehicle or machine maker’s own box.', 'تأتي في علبة الشركة المصنّعة للمركبة أو المعدة.'), when: T('Machines under warranty, engine internals, safety parts.', 'المعدات تحت الضمان وأجزاء المحرك الداخلية وقطع السلامة.') },
  { t: T('OEM', 'OEM'), by: T('A factory that supplies the vehicle or machine maker, sold under the factory’s own name.', 'مصنع يورّد للشركة المصنّعة ويبيع باسمه الخاص.'), when: T('You want the same source without the machine maker’s box.', 'عندما تريد المصدر نفسه دون علبة الشركة المصنّعة.') },
  { t: T('Aftermarket', 'بديلة'), by: T('Another manufacturer, made to fit the same number.', 'مصنّع آخر ينتجها لتناسب الرقم نفسه.'), when: T('Older machines and wear parts, when price decides. Quality differs by brand, so we name the brand.', 'المعدات القديمة وقطع الاستهلاك حين يحسم السعر. تختلف الجودة حسب العلامة، لذلك نذكر اسمها.') },
];
export const plates = [
  { t: T('Truck: VIN, 17 characters', 'شاحنة: رقم الهيكل، 17 خانة'), p: T('Registration card, the plate in the door frame, or stamped on the chassis rail.', 'الاستمارة، أو اللوحة في إطار الباب، أو محفور على الشاسيه.') },
  { t: T('Machine: serial number or PIN', 'معدة: الرقم التسلسلي أو PIN'), p: T('Metal plate on the main frame, usually near the cab or the boom.', 'لوحة معدنية على الهيكل، غالباً قرب الكابينة أو الذراع.') },
  { t: T('Part: OEM number', 'قطعة: رقم OEM'), p: T('Cast, etched or printed on the part itself. Clean it and take a straight photo.', 'مسبوك أو محفور أو مطبوع على القطعة. نظّفها وصوّرها بشكل مستقيم.') },
];

/** Procedural exploded assemblies. Generic engineering geometry, not a copy of any maker's part. */
export type Shape =
  | { k: 'lathe'; pts: [number, number][] }           // [radius, x] profile, closed
  | { k: 'ringOf'; n: number; r: number; rad: number; len: number } // studs / rollers
  | { k: 'rod'; w: number; len: number };
export type Comp = { id: string; cat: string; x: number; ex: number; tone: 'steel' | 'dark' | 'blue' | 'rubber' | 'light'; s: Shape[]; t: TT; p: TT; ask: TT };
export type Assembly = { id: string; t: TT; comps: Comp[] };

const tube = (ri: number, ro: number, a: number, b: number, c = 0.02): [number, number][] => [[ri, a], [ro - c, a], [ro, a + c], [ro, b - c], [ro - c, b], [ri, b], [ri, a]];

export const assemblies: Assembly[] = [
  { id: 'wheel-end', t: T('Truck wheel end', 'مجموعة عجلة شاحنة'), comps: [
    { id: 'axle', cat: 'trailers', x: -0.55, ex: -2.5, tone: 'dark', s: [{ k: 'lathe', pts: [[0, -0.7], [0.26, -0.7], [0.26, -0.1], [0.19, 0], [0.19, 0.45], [0.14, 0.5], [0.14, 0.85], [0, 0.85], [0, -0.7]] }], t: T('Axle spindle', 'رأس المحور'), p: T('Carries both bearings. Wear here ruins new bearings quickly.', 'يحمل الرمان بلي. وتآكله يتلف الرمان الجديد بسرعة.'), ask: T('Axle make and plate number', 'ماركة المحور ورقم اللوحة') },
    { id: 'seal', cat: 'consumables', x: -0.42, ex: -1.62, tone: 'rubber', s: [{ k: 'lathe', pts: tube(0.27, 0.42, -0.04, 0.04) }], t: T('Hub oil seal', 'جلبة زيت الصرة'), p: T('Keeps oil in and grit out. Replaced whenever the hub comes off.', 'تحبس الزيت وتمنع الأتربة. تُستبدل كلما فُكت الصرة.'), ask: T('Inner and outer diameter, width', 'القطر الداخلي والخارجي والعرض') },
    { id: 'inner-bearing', cat: 'wheel-end', x: -0.3, ex: -1.12, tone: 'light', s: [{ k: 'lathe', pts: tube(0.2, 0.27, -0.07, 0.07) }, { k: 'lathe', pts: tube(0.35, 0.42, -0.07, 0.07) }, { k: 'ringOf', n: 18, r: 0.31, rad: 0.036, len: 0.12 }], t: T('Inner bearing', 'رمان بلي داخلي'), p: T('Tapered roller bearing, the larger of the pair.', 'رمان بلي مخروطي وهو الأكبر بين الاثنين.'), ask: T('Bearing number from the race', 'الرقم المحفور على الرمان') },
    { id: 'drum', cat: 'braking', x: -0.05, ex: -0.42, tone: 'dark', s: [{ k: 'lathe', pts: [[0.44, 0.22], [0.44, 0.28], [1.0, 0.28], [1.04, 0.22], [1.04, -0.5], [0.94, -0.5], [0.94, 0.18], [0.44, 0.22]] }], t: T('Brake drum', 'طنبورة الفرامل'), p: T('Has a wear limit cast into it. Below that, it is scrap.', 'لها حد تآكل مسبوك عليها، وبعده تُعد تالفة.'), ask: T('Drum diameter, width and OEM number', 'القطر والعرض ورقم القطعة') },
    { id: 'hub', cat: 'wheel-end', x: 0, ex: 0.42, tone: 'steel', s: [{ k: 'lathe', pts: [[0.42, -0.38], [0.5, -0.38], [0.5, 0.18], [0.78, 0.2], [0.78, 0.3], [0.5, 0.32], [0.42, 0.55], [0.34, 0.55], [0.34, 0.1], [0.42, -0.1], [0.42, -0.38]] }], t: T('Wheel hub', 'صرة العجلة'), p: T('Holds the bearings and the studs. Check it for cracks at the flange.', 'تحمل الرمان والمسامير. افحص الشقوق عند الحافة.'), ask: T('Stud count, circle diameter, OEM number', 'عدد المسامير وقطر الدائرة ورقم القطعة') },
    { id: 'studs', cat: 'wheel-end', x: 0.34, ex: 1.12, tone: 'light', s: [{ k: 'ringOf', n: 10, r: 0.66, rad: 0.035, len: 0.42 }], t: T('Wheel studs and nuts', 'مسامير وصواميل العجلة'), p: T('Always replaced as a full set, never one at a time.', 'تُستبدل طقماً كاملاً لا واحداً واحداً.'), ask: T('Thread, length and nut type', 'السن والطول ونوع الصامولة') },
    { id: 'outer-bearing', cat: 'wheel-end', x: 0.38, ex: 1.62, tone: 'light', s: [{ k: 'lathe', pts: tube(0.145, 0.2, -0.06, 0.06) }, { k: 'lathe', pts: tube(0.28, 0.34, -0.06, 0.06) }, { k: 'ringOf', n: 16, r: 0.24, rad: 0.03, len: 0.1 }], t: T('Outer bearing', 'رمان بلي خارجي'), p: T('Sets the hub end float together with the axle nut.', 'يضبط خلوص الصرة مع صامولة المحور.'), ask: T('Bearing number from the race', 'الرقم المحفور على الرمان') },
    { id: 'cap', cat: 'wheel-end', x: 0.66, ex: 2.3, tone: 'blue', s: [{ k: 'lathe', pts: [[0, 0.24], [0.2, 0.24], [0.3, 0.18], [0.34, -0.04], [0.42, -0.04], [0.42, -0.1], [0, -0.1], [0, 0.24]] }], t: T('Hub cap', 'غطاء الصرة'), p: T('Closes the oil bath. A cracked cap is the usual cause of a dry bearing.', 'يغلق حوض الزيت. وتشققه سبب شائع لجفاف الرمان.'), ask: T('Thread or bolt pattern', 'نوع السن أو توزيع البراغي') },
  ] },
  { id: 'hydraulic-cylinder', t: T('Hydraulic cylinder', 'أسطوانة هيدروليك'), comps: [
    { id: 'eye', cat: 'excavators', x: -1.55, ex: -2.9, tone: 'dark', s: [{ k: 'lathe', pts: [[0, -0.16], [0.36, -0.16], [0.4, -0.1], [0.4, 0.14], [0, 0.14], [0, -0.16]] }], t: T('Base end cap', 'غطاء القاعدة'), p: T('Welded or bolted end that carries the mounting eye.', 'طرف ملحوم أو مثبت بالبراغي يحمل عين التثبيت.'), ask: T('Pin diameter and mounting type', 'قطر البنز ونوع التثبيت') },
    { id: 'barrel', cat: 'excavators', x: -0.4, ex: -1.4, tone: 'blue', s: [{ k: 'lathe', pts: tube(0.33, 0.42, -1.0, 1.0) }], t: T('Barrel', 'جسم الأسطوانة'), p: T('Honed tube. Scoring inside means it needs honing or replacing.', 'أنبوب مصقول. والخدوش داخله تعني تجليخه أو استبداله.'), ask: T('Bore and closed length', 'القطر الداخلي والطول المغلق') },
    { id: 'piston', cat: 'excavators', x: -0.9, ex: 0.05, tone: 'steel', s: [{ k: 'lathe', pts: tube(0.15, 0.325, -0.14, 0.14) }], t: T('Piston', 'المكبس'), p: T('Threads on to the rod and carries the main pressure seal.', 'يُثبت على العمود ويحمل جلبة الضغط الرئيسية.'), ask: T('Bore, rod thread and OEM number', 'القطر وسن العمود ورقم القطعة') },
    { id: 'piston-seal', cat: 'consumables', x: -0.72, ex: 0.42, tone: 'rubber', s: [{ k: 'lathe', pts: tube(0.27, 0.332, -0.035, 0.035, 0.01) }], t: T('Piston seal', 'جلبة المكبس'), p: T('When it fails, the cylinder drifts under load.', 'عند تلفها تهبط الأسطوانة تحت الحمل.'), ask: T('Seal kit number or cylinder part number', 'رقم طقم الجلب أو رقم الأسطوانة') },
    { id: 'gland', cat: 'excavators', x: 0.68, ex: 0.86, tone: 'dark', s: [{ k: 'lathe', pts: [[0.155, -0.16], [0.325, -0.16], [0.325, 0.04], [0.46, 0.04], [0.46, 0.16], [0.155, 0.16], [0.155, -0.16]] }], t: T('Gland', 'رأس الأسطوانة'), p: T('Closes the barrel and guides the rod.', 'يغلق الجسم ويوجّه العمود.'), ask: T('Outer thread and rod diameter', 'السن الخارجي وقطر العمود') },
    { id: 'wiper', cat: 'consumables', x: 0.88, ex: 1.24, tone: 'rubber', s: [{ k: 'lathe', pts: tube(0.155, 0.24, -0.03, 0.03, 0.01) }], t: T('Wiper seal', 'ماسحة الأتربة'), p: T('Scrapes sand off the rod. The cheapest part, and the one that saves the rest.', 'تزيل الرمل عن العمود. أرخص قطعة وهي التي تحمي الباقي.'), ask: T('Rod diameter and groove width', 'قطر العمود وعرض المجرى') },
    { id: 'rod', cat: 'excavators', x: 0.35, ex: 2.35, tone: 'light', s: [{ k: 'lathe', pts: [[0, -1.2], [0.1, -1.2], [0.15, -1.1], [0.15, 1.0], [0.1, 1.05], [0, 1.05], [0, -1.2]] }], t: T('Chromed rod', 'عمود مطلي بالكروم'), p: T('Pitting in the chrome cuts every new seal you fit.', 'التنقر في الكروم يقطع كل جلبة جديدة تركبها.'), ask: T('Diameter, stroke and end type', 'القطر والشوط ونوع الطرف') },
  ] },
  { id: 'engine-cylinder', t: T('Diesel cylinder kit', 'طقم أسطوانة ديزل'), comps: [
    { id: 'rod', cat: 'engine', x: -0.85, ex: -2.5, tone: 'dark', s: [{ k: 'rod', w: 0.17, len: 1.3 }], t: T('Connecting rod', 'ذراع التوصيل'), p: T('Checked for bend and twist before it goes back in.', 'يُفحص للانحناء والالتواء قبل إعادته.'), ask: T('Engine model and serial', 'موديل المحرك ورقمه') },
    { id: 'big-end', cat: 'engine', x: -1.5, ex: -3.3, tone: 'light', s: [{ k: 'ringOf', n: 2, r: 0.12, rad: 0.05, len: 0.3 }], t: T('Rod bolts', 'براغي الذراع'), p: T('Stretch bolts. Used once, then thrown away.', 'براغي شد تُستخدم مرة واحدة ثم تُرمى.'), ask: T('Engine model and thread', 'موديل المحرك والسن') },
    { id: 'pin', cat: 'engine', x: -0.12, ex: -1.25, tone: 'light', s: [{ k: 'lathe', pts: tube(0.07, 0.14, -0.2, 0.2) }], t: T('Piston pin', 'بنز المكبس'), p: T('Joins piston and rod, held by two circlips.', 'يصل المكبس بالذراع ويثبته حابسان.'), ask: T('Supplied with the piston in most kits', 'يأتي مع المكبس في معظم الأطقم') },
    { id: 'piston', cat: 'engine', x: 0.1, ex: -0.45, tone: 'steel', s: [{ k: 'lathe', pts: [[0.3, -0.42], [0.47, -0.42], [0.47, 0.12], [0.44, 0.12], [0.44, 0.17], [0.47, 0.17], [0.47, 0.22], [0.44, 0.22], [0.44, 0.27], [0.47, 0.27], [0.47, 0.38], [0.36, 0.38], [0.2, 0.3], [0, 0.34], [0, 0.1], [0.3, 0.1], [0.3, -0.42]] }], t: T('Piston', 'المكبس'), p: T('Standard or oversize. The bore must be measured first.', 'قياس عادي أو أكبر. ويجب قياس الأسطوانة أولاً.'), ask: T('Engine serial and bore size', 'رقم المحرك وقياس الأسطوانة') },
    { id: 'rings', cat: 'engine', x: 0.3, ex: 0.32, tone: 'light', s: [{ k: 'lathe', pts: tube(0.45, 0.485, -0.16, -0.12, 0.005) }, { k: 'lathe', pts: tube(0.45, 0.485, -0.02, 0.02, 0.005) }, { k: 'lathe', pts: tube(0.45, 0.485, 0.12, 0.16, 0.005) }], t: T('Ring set', 'طقم شنابر'), p: T('Two compression rings and one oil ring.', 'شنبران للضغط وشنبر للزيت.'), ask: T('Same size as the piston', 'بنفس قياس المكبس') },
    { id: 'liner', cat: 'engine', x: 0, ex: 1.35, tone: 'blue', s: [{ k: 'lathe', pts: [[0.49, -0.8], [0.56, -0.8], [0.56, 0.52], [0.64, 0.52], [0.64, 0.6], [0.49, 0.6], [0.49, -0.8]] }], t: T('Cylinder liner', 'قميص الأسطوانة'), p: T('Wet or dry type. Flange height decides whether the head gasket holds.', 'رطب أو جاف. وارتفاع الحافة يحدد ثبات جوان الرأس.'), ask: T('Engine serial, wet or dry', 'رقم المحرك، رطب أو جاف') },
    { id: 'gasket', cat: 'engine', x: 0.63, ex: 2.35, tone: 'rubber', s: [{ k: 'lathe', pts: tube(0.5, 0.82, -0.018, 0.018, 0.005) }], t: T('Head gasket section', 'جوان الرأس'), p: T('Comes in thickness grades that match the piston height.', 'يأتي بسماكات تناسب بروز المكبس.'), ask: T('Engine serial and thickness mark', 'رقم المحرك وعلامة السماكة') },
  ] },
];

/** Hotspot drawings: percentage positions on the 1000x420 blueprints in components/Blueprint.tsx */
export const blueprints = [
  { id: 'mixer', t: T('Transit mixer', 'خلاطة خرسانة'), spots: [
    { x: 100, y: 235, cat: 'cooling' }, { x: 205, y: 262, cat: 'engine' }, { x: 330, y: 245, cat: 'transit-mixers' }, { x: 170, y: 338, cat: 'wheel-end' }, { x: 690, y: 338, cat: 'braking' }, { x: 470, y: 300, cat: 'suspension' }, { x: 800, y: 225, cat: 'consumables' },
  ] },
  { id: 'excavator', t: T('Excavator', 'حفارة'), spots: [
    { x: 300, y: 338, cat: 'bulldozers' }, { x: 215, y: 210, cat: 'filtration' }, { x: 300, y: 235, cat: 'excavators' }, { x: 520, y: 112, cat: 'excavators' }, { x: 395, y: 165, cat: 'electrical' }, { x: 742, y: 205, cat: 'consumables' },
  ] },
] as const;

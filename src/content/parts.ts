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
  { id: 'wheel-end', group: 'truck', t: T('Wheel end', 'العجلات'), items: T('Hubs, bearings, studs, nuts, valves', 'صرر، رمان بلي، مسامير، صواميل، صمامات'), need: T('Axle plate number, stud count', 'رقم لوحة المحور وعدد المسامير') },
  { id: 'consumables', group: 'truck', t: T('Consumables', 'المستهلكات'), items: T('Belts, seals, hoses, fittings', 'سيور، موانع تسرب، خراطيم، وصلات'), need: T('Dimensions, or a photo of the old part', 'القياسات أو صورة القطعة القديمة') },
  { id: 'body', group: 'truck', t: T('Body', 'البدي'), items: T('Mirrors, lamps, bumpers, panels', 'مرايا، مصابيح، صدامات، ألواح'), need: T('VIN, left or right side', 'رقم الهيكل، يمين أو يسار') },
  { id: 'excavators', group: 'machine', t: T('Excavators', 'الحفارات'), items: T('Hydraulic pumps, cylinders, undercarriage', 'مضخات هيدروليك، أسطوانات، جنزير'), need: T('Machine serial (PIN)', 'الرقم التسلسلي للمعدة (PIN)') },
  { id: 'wheel-loaders', group: 'machine', t: T('Wheel loaders', 'اللوادر'), items: T('Transmission, buckets, hydraulic components', 'ناقل الحركة، جرادل، مكونات هيدروليك'), need: T('Machine serial (PIN)', 'الرقم التسلسلي للمعدة (PIN)') },
  { id: 'bulldozers', group: 'machine', t: T('Bulldozers', 'البلدوزرات'), items: T('Track chains, rollers, sprockets', 'سلاسل جنزير، رولات، تروس'), need: T('Machine serial, track pitch', 'الرقم التسلسلي وخطوة الجنزير') },
  { id: 'cranes', group: 'machine', t: T('Cranes', 'الرافعات'), items: T('Hydraulics, cables, sensors', 'هيدروليك، كابلات، حساسات'), need: T('Crane serial, rope diameter', 'رقم الرافعة وقطر الحبل') },
  { id: 'forklifts', group: 'machine', t: T('Forklifts', 'الرافعات الشوكية'), items: T('Mast components, bearings, filters', 'مكونات الصاري، رمان بلي، فلاتر'), need: T('Truck serial, mast type', 'رقم الرافعة ونوع الصاري') },
  { id: 'generators', group: 'machine', t: T('Generators', 'المولدات'), items: T('Engine parts, controllers, filters', 'قطع المحرك، لوحات تحكم، فلاتر'), need: T('Engine and alternator plate numbers', 'أرقام لوحتي المحرك والمولد') },
  { id: 'concrete-pumps', group: 'machine', t: T('Concrete pumps', 'مضخات الخرسانة'), items: T('Delivery pipes, elbows, pistons, seals', 'مواسير، أكواع، مكابس، موانع تسرب'), need: T('Pipe diameter, wall thickness, flange type', 'قطر الماسورة وسماكتها ونوع الفلنجة') },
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
  { t: T('Truck: VIN, 17 characters', 'شاحنة: رقم الهيكل، 17 خانة'), p: T('Registration card, the plate in the door frame, or stamped on the chassis rail.', 'بطاقة ملكية المركبة (الاستمارة)، أو اللوحة في إطار الباب، أو محفور على الشاسيه.') },
  { t: T('Machine: serial number or PIN', 'معدة: الرقم التسلسلي أو PIN'), p: T('Metal plate on the main frame, usually near the cab or the boom.', 'لوحة معدنية على الهيكل، غالباً قرب الكابينة أو الذراع.') },
  { t: T('Part: OEM number', 'قطعة: رقم OEM'), p: T('Cast, etched or printed on the part itself. Clean it and take a straight photo.', 'مسبوك أو محفور أو مطبوع على القطعة. نظّفها وصوّرها بشكل مستقيم.') },
];

// البيانات المرجعية الأولية للمنصة — تُستكمل وتُدار من لوحة الإدارة

export type SeedCategory = { slug: string; name: string; nameEn: string; illustration: string; description: string };
export type SeedPart = {
  slug: string;
  category: string;
  name: string;
  nameEn: string;
  synonyms: string[];
  illustration: string;
  position?: string;
  popular?: boolean;
  description?: string;
};

export const categories: SeedCategory[] = [
  { slug: "engine", name: "المحرك وملحقاته", nameEn: "Engine", illustration: "piston", description: "بواجي، كويلات، سيور، بخاخات، كراسي مكينة" },
  { slug: "brakes", name: "الفرامل", nameEn: "Brakes", illustration: "brake-disc", description: "فحمات، هوبات، كاليبرات وحساسات ABS" },
  { slug: "suspension", name: "التعليق والتوجيه", nameEn: "Suspension & Steering", illustration: "shock", description: "مساعدات، سست، مقصات وأذرعة دركسون" },
  { slug: "electrical", name: "الكهرباء والبطارية", nameEn: "Electrical", illustration: "battery", description: "بطاريات، دينمو، سلف وحساسات" },
  { slug: "cooling", name: "التبريد والمكيف", nameEn: "Cooling & A/C", illustration: "radiator", description: "رديترات، طرمبات ماء، مراوح وكمبروسرات" },
  { slug: "transmission", name: "ناقل الحركة", nameEn: "Transmission", illustration: "gearbox", description: "جيرات، كلتشات، تروس وقواعد" },
  { slug: "body", name: "الهيكل والصاج", nameEn: "Body", illustration: "bumper", description: "صدامات، مرايات، أبواب ومساحات" },
  { slug: "filters-oils", name: "الفلاتر والزيوت", nameEn: "Filters & Oils", illustration: "oil-filter", description: "فلاتر زيت وهواء ومكيف، زيوت وسوائل" },
  { slug: "lighting", name: "الإضاءة", nameEn: "Lighting", illustration: "headlight", description: "شمعات أمامية وخلفية، لمبات وكشافات" },
  { slug: "wheels", name: "الإطارات والجنوط", nameEn: "Tires & Wheels", illustration: "wheel", description: "إطارات بجميع المقاسات وجنوط" },
];

export const parts: SeedPart[] = [
  // المحرك
  { slug: "spark-plugs", category: "engine", name: "بواجي", nameEn: "Spark Plugs", synonyms: ["بوجي", "شمعات الاحتراق", "بلاكات"], illustration: "spark-plug", popular: true },
  { slug: "ignition-coil", category: "engine", name: "كويل الإشعال", nameEn: "Ignition Coil", synonyms: ["كويل", "ملف الإشعال", "كويلات"], illustration: "ignition-coil" },
  { slug: "piston", category: "engine", name: "بستم", nameEn: "Piston", synonyms: ["مكبس", "بساتم", "بستون"], illustration: "piston" },
  { slug: "timing-belt", category: "engine", name: "سير التايمنق", nameEn: "Timing Belt", synonyms: ["سير الكاتينة", "تايمنق بلت", "سير الكام"], illustration: "belt" },
  { slug: "drive-belt", category: "engine", name: "سير المكينة", nameEn: "Drive Belt", synonyms: ["سير الدينمو", "سير المروحة", "سير المكيف"], illustration: "belt" },
  { slug: "engine-mount", category: "engine", name: "كرسي المكينة", nameEn: "Engine Mount", synonyms: ["قاعدة المحرك", "كراسي مكينة", "كرسي محرك"], illustration: "engine-mount" },
  { slug: "fuel-injector", category: "engine", name: "بخاخ الوقود", nameEn: "Fuel Injector", synonyms: ["بخاخات", "انجكتر", "رشاش بنزين"], illustration: "injector" },
  { slug: "turbocharger", category: "engine", name: "تيربو", nameEn: "Turbocharger", synonyms: ["شاحن توربيني", "توربو"], illustration: "turbo" },
  { slug: "head-gasket", category: "engine", name: "وجه رأس المكينة", nameEn: "Head Gasket", synonyms: ["جوان", "قسكيت", "وجه سلندر"], illustration: "gasket" },
  { slug: "fuel-pump", category: "engine", name: "طرمبة البنزين", nameEn: "Fuel Pump", synonyms: ["مضخة الوقود", "طرمبة وقود"], illustration: "water-pump" },
  // الفرامل
  { slug: "front-brake-pads", category: "brakes", name: "فحمات أمامية", nameEn: "Front Brake Pads", synonyms: ["بريك باد", "تيل فرامل", "قماشات", "فحمات"], illustration: "brake-pads", position: "أمامي", popular: true },
  { slug: "rear-brake-pads", category: "brakes", name: "فحمات خلفية", nameEn: "Rear Brake Pads", synonyms: ["بريك باد خلفي", "تيل فرامل خلفي", "فحمات"], illustration: "brake-pads", position: "خلفي" },
  { slug: "front-brake-disc", category: "brakes", name: "هوب أمامي", nameEn: "Front Brake Disc", synonyms: ["ديسك", "قرص فرامل", "هوبات"], illustration: "brake-disc", position: "أمامي", popular: true },
  { slug: "rear-brake-disc", category: "brakes", name: "هوب خلفي", nameEn: "Rear Brake Disc", synonyms: ["ديسك خلفي", "قرص فرامل خلفي", "هوبات"], illustration: "brake-disc", position: "خلفي" },
  { slug: "brake-caliper", category: "brakes", name: "كاليبر الفرامل", nameEn: "Brake Caliper", synonyms: ["فك الفرامل", "ماسك الفرامل", "كليبر"], illustration: "caliper" },
  { slug: "abs-sensor", category: "brakes", name: "حساس ABS", nameEn: "ABS Sensor", synonyms: ["حساس السرعة", "حساس عجلة", "حساس اي بي اس"], illustration: "sensor" },
  // التعليق
  { slug: "front-shock-absorbers", category: "suspension", name: "مساعدات أمامية", nameEn: "Front Shock Absorbers", synonyms: ["مساعد", "ممتص صدمات", "شوك", "مساعدات"], illustration: "shock", position: "أمامي", popular: true },
  { slug: "rear-shock-absorbers", category: "suspension", name: "مساعدات خلفية", nameEn: "Rear Shock Absorbers", synonyms: ["مساعد خلفي", "ممتص صدمات", "مساعدات"], illustration: "shock", position: "خلفي" },
  { slug: "coil-spring", category: "suspension", name: "سست", nameEn: "Coil Spring", synonyms: ["يايات", "نوابض", "سوست"], illustration: "spring" },
  { slug: "control-arm", category: "suspension", name: "مقص أمامي", nameEn: "Control Arm", synonyms: ["ذراع التحكم", "مقصات", "مقص"], illustration: "control-arm", position: "أمامي" },
  { slug: "cv-axle", category: "suspension", name: "عكس", nameEn: "CV Axle", synonyms: ["عمود الدفرنس", "محور", "عكوس", "صليبة"], illustration: "cv-axle" },
  { slug: "ball-joint", category: "suspension", name: "مسمار مقص", nameEn: "Ball Joint", synonyms: ["بول جوينت", "مسمار مقصات"], illustration: "control-arm" },
  { slug: "tie-rod-end", category: "suspension", name: "طرف دركسون", nameEn: "Tie Rod End", synonyms: ["بيضة دركسون", "ذراع دركسون", "رأس دركسون"], illustration: "control-arm" },
  // الكهرباء
  { slug: "car-battery", category: "electrical", name: "بطارية", nameEn: "Car Battery", synonyms: ["بطارية سيارة", "مركم", "بطاريات"], illustration: "battery", popular: true },
  { slug: "alternator", category: "electrical", name: "دينمو", nameEn: "Alternator", synonyms: ["مولد كهرباء", "دينمو شحن", "دينامو"], illustration: "alternator", popular: true },
  { slug: "starter-motor", category: "electrical", name: "سلف", nameEn: "Starter Motor", synonyms: ["مارش", "محرك بدء التشغيل", "سلف تشغيل"], illustration: "starter" },
  { slug: "oxygen-sensor", category: "electrical", name: "حساس أكسجين", nameEn: "Oxygen Sensor", synonyms: ["حساس O2", "لامدا", "حساس شكمان"], illustration: "sensor" },
  { slug: "temperature-sensor", category: "electrical", name: "حساس حرارة", nameEn: "Temperature Sensor", synonyms: ["حساس الحرارة", "حساس ماء"], illustration: "sensor" },
  { slug: "crankshaft-sensor", category: "electrical", name: "حساس الكرنك", nameEn: "Crankshaft Sensor", synonyms: ["حساس كرنك", "حساس عمود المرفق"], illustration: "sensor" },
  // التبريد
  { slug: "radiator", category: "cooling", name: "رديتر", nameEn: "Radiator", synonyms: ["مبرد", "ردياتير", "راديتر"], illustration: "radiator", popular: true },
  { slug: "water-pump", category: "cooling", name: "طرمبة ماء", nameEn: "Water Pump", synonyms: ["مضخة الماء", "طرمبة الماي"], illustration: "water-pump" },
  { slug: "thermostat", category: "cooling", name: "بلف حرارة", nameEn: "Thermostat", synonyms: ["ثرموستات", "بلف الحرارة"], illustration: "thermostat" },
  { slug: "radiator-fan", category: "cooling", name: "مروحة الرديتر", nameEn: "Radiator Fan", synonyms: ["مروحة تبريد", "مراوح", "مروحة"], illustration: "fan" },
  { slug: "ac-compressor", category: "cooling", name: "كمبروسر المكيف", nameEn: "A/C Compressor", synonyms: ["كمبروسر", "ضاغط المكيف", "كمبرسر"], illustration: "ac-compressor", popular: true },
  { slug: "ac-condenser", category: "cooling", name: "رديتر المكيف", nameEn: "A/C Condenser", synonyms: ["مكثف", "كوندنسر", "مكثف المكيف"], illustration: "radiator" },
  // ناقل الحركة
  { slug: "clutch-kit", category: "transmission", name: "طقم كلتش", nameEn: "Clutch Kit", synonyms: ["دبرياج", "كلتش", "اسطوانة كلتش"], illustration: "clutch" },
  { slug: "gearbox", category: "transmission", name: "جير كامل", nameEn: "Gearbox", synonyms: ["قير", "ناقل حركة", "قربكس", "جير"], illustration: "gearbox" },
  { slug: "transmission-gear", category: "transmission", name: "ترس جير", nameEn: "Transmission Gear", synonyms: ["ترس", "تروس", "عمود جير"], illustration: "gear" },
  { slug: "transmission-filter", category: "transmission", name: "فلتر جير", nameEn: "Transmission Filter", synonyms: ["فلتر قير", "فلتر زيت الجير"], illustration: "oil-filter" },
  { slug: "transmission-mount", category: "transmission", name: "قاعدة جير", nameEn: "Transmission Mount", synonyms: ["كرسي جير", "كرسي قير"], illustration: "engine-mount" },
  // الهيكل
  { slug: "side-mirror", category: "body", name: "مراية جانبية", nameEn: "Side Mirror", synonyms: ["مرآة", "مرايه", "مراية"], illustration: "mirror", popular: true },
  { slug: "front-bumper", category: "body", name: "صدام أمامي", nameEn: "Front Bumper", synonyms: ["صدام", "دعامية", "بمبر"], illustration: "bumper", position: "أمامي" },
  { slug: "rear-bumper", category: "body", name: "صدام خلفي", nameEn: "Rear Bumper", synonyms: ["صدام", "دعامية خلفية", "بمبر خلفي"], illustration: "bumper", position: "خلفي" },
  { slug: "car-door", category: "body", name: "باب", nameEn: "Door", synonyms: ["باب أمامي", "باب خلفي", "أبواب"], illustration: "door" },
  { slug: "wiper-blades", category: "body", name: "مساحات", nameEn: "Wiper Blades", synonyms: ["ماسحات", "مساحة زجاج", "مساحات زجاج"], illustration: "wiper" },
  // الفلاتر والزيوت
  { slug: "oil-filter", category: "filters-oils", name: "فلتر زيت", nameEn: "Oil Filter", synonyms: ["فلتر مكينة", "فلتر الزيت"], illustration: "oil-filter", popular: true },
  { slug: "air-filter", category: "filters-oils", name: "فلتر هواء", nameEn: "Air Filter", synonyms: ["فلتر المكينة هواء", "فلتر الهواء"], illustration: "air-filter", popular: true },
  { slug: "cabin-filter", category: "filters-oils", name: "فلتر مكيف", nameEn: "Cabin Filter", synonyms: ["فلتر المكيف", "فلتر كابينة"], illustration: "air-filter" },
  { slug: "fuel-filter", category: "filters-oils", name: "فلتر بنزين", nameEn: "Fuel Filter", synonyms: ["فلتر وقود", "فلتر البنزين"], illustration: "oil-filter" },
  { slug: "engine-oil", category: "filters-oils", name: "زيت محرك", nameEn: "Engine Oil", synonyms: ["زيت مكينة", "زيت"], illustration: "oil-can" },
  { slug: "transmission-fluid", category: "filters-oils", name: "زيت جير", nameEn: "Transmission Fluid", synonyms: ["زيت قير", "ATF", "زيت ناقل الحركة"], illustration: "oil-can" },
  { slug: "coolant", category: "filters-oils", name: "ماء رديتر", nameEn: "Coolant", synonyms: ["كولنت", "سائل تبريد", "ماء الرديتر"], illustration: "oil-can" },
  // الإضاءة
  { slug: "headlight", category: "lighting", name: "شمعة أمامية", nameEn: "Headlight", synonyms: ["كشاف أمامي", "اسطب أمامي", "فانوس أمامي"], illustration: "headlight", position: "أمامي", popular: true },
  { slug: "tail-light", category: "lighting", name: "شمعة خلفية", nameEn: "Tail Light", synonyms: ["اسطب خلفي", "فانوس خلفي", "شمعة"], illustration: "taillight", position: "خلفي" },
  { slug: "headlight-bulb", category: "lighting", name: "لمبة شمعة", nameEn: "Headlight Bulb", synonyms: ["لمبة زينون", "لمبة LED", "لمبة"], illustration: "bulb" },
  { slug: "fog-light", category: "lighting", name: "كشاف ضباب", nameEn: "Fog Light", synonyms: ["كشافات", "ضباب", "فوق لايت"], illustration: "headlight" },
  // الإطارات
  { slug: "tire", category: "wheels", name: "إطار", nameEn: "Tire", synonyms: ["كفر", "تاير", "كفرات", "إطارات"], illustration: "wheel", popular: true },
  { slug: "alloy-rim", category: "wheels", name: "جنط", nameEn: "Alloy Rim", synonyms: ["رنج", "جنوط", "جنط ألمنيوم"], illustration: "rim" },
];

export const cities = [
  { slug: "riyadh", name: "الرياض", nameEn: "Riyadh" },
  { slug: "jeddah", name: "جدة", nameEn: "Jeddah" },
  { slug: "dammam", name: "الدمام", nameEn: "Dammam" },
  { slug: "makkah", name: "مكة المكرمة", nameEn: "Makkah" },
  { slug: "madinah", name: "المدينة المنورة", nameEn: "Madinah" },
  { slug: "khobar", name: "الخبر", nameEn: "Khobar" },
  { slug: "taif", name: "الطائف", nameEn: "Taif" },
  { slug: "buraydah", name: "بريدة", nameEn: "Buraydah" },
  { slug: "tabuk", name: "تبوك", nameEn: "Tabuk" },
  { slug: "abha", name: "أبها", nameEn: "Abha" },
  { slug: "hail", name: "حائل", nameEn: "Hail" },
  { slug: "ahsa", name: "الأحساء", nameEn: "Al-Ahsa" },
  { slug: "jazan", name: "جازان", nameEn: "Jazan" },
  { slug: "khamis", name: "خميس مشيط", nameEn: "Khamis Mushait" },
];

type SeedModel = { slug: string; name: string; nameEn: string; from: number; to: number; engines: string[] };
export const makes: { slug: string; name: string; nameEn: string; country: string; models: SeedModel[] }[] = [
  {
    slug: "toyota", name: "تويوتا", nameEn: "Toyota", country: "اليابان",
    models: [
      { slug: "camry", name: "كامري", nameEn: "Camry", from: 2005, to: 2026, engines: ["2.5L 4 سلندر", "3.5L V6", "هايبرد 2.5L"] },
      { slug: "corolla", name: "كورولا", nameEn: "Corolla", from: 2005, to: 2026, engines: ["1.6L", "1.8L", "2.0L"] },
      { slug: "hilux", name: "هايلكس", nameEn: "Hilux", from: 2005, to: 2026, engines: ["2.7L بنزين", "2.4L ديزل", "2.8L ديزل", "4.0L V6"] },
      { slug: "land-cruiser", name: "لاندكروزر", nameEn: "Land Cruiser", from: 2008, to: 2026, engines: ["4.0L V6", "4.6L V8", "5.7L V8", "3.5L توين تيربو"] },
      { slug: "yaris", name: "يارس", nameEn: "Yaris", from: 2008, to: 2026, engines: ["1.3L", "1.5L"] },
      { slug: "rav4", name: "راف فور", nameEn: "RAV4", from: 2010, to: 2026, engines: ["2.5L", "هايبرد 2.5L"] },
      { slug: "fortuner", name: "فورتشنر", nameEn: "Fortuner", from: 2010, to: 2026, engines: ["2.7L", "4.0L V6"] },
      { slug: "avalon", name: "أفالون", nameEn: "Avalon", from: 2008, to: 2022, engines: ["3.5L V6"] },
    ],
  },
  {
    slug: "hyundai", name: "هيونداي", nameEn: "Hyundai", country: "كوريا",
    models: [
      { slug: "elantra", name: "إلنترا", nameEn: "Elantra", from: 2007, to: 2026, engines: ["1.6L", "2.0L"] },
      { slug: "sonata", name: "سوناتا", nameEn: "Sonata", from: 2008, to: 2026, engines: ["2.4L", "2.5L", "1.6L تيربو"] },
      { slug: "accent", name: "أكسنت", nameEn: "Accent", from: 2008, to: 2026, engines: ["1.4L", "1.6L"] },
      { slug: "tucson", name: "توسان", nameEn: "Tucson", from: 2010, to: 2026, engines: ["2.0L", "2.4L", "1.6L تيربو"] },
      { slug: "santa-fe", name: "سنتافي", nameEn: "Santa Fe", from: 2010, to: 2026, engines: ["2.4L", "3.3L V6", "2.5L تيربو"] },
      { slug: "azera", name: "أزيرا", nameEn: "Azera", from: 2010, to: 2024, engines: ["3.0L V6", "3.3L V6"] },
    ],
  },
  {
    slug: "nissan", name: "نيسان", nameEn: "Nissan", country: "اليابان",
    models: [
      { slug: "patrol", name: "باترول", nameEn: "Patrol", from: 2005, to: 2026, engines: ["4.0L V6", "5.6L V8", "3.5L توين تيربو"] },
      { slug: "sunny", name: "صني", nameEn: "Sunny", from: 2008, to: 2026, engines: ["1.5L", "1.6L"] },
      { slug: "altima", name: "ألتيما", nameEn: "Altima", from: 2008, to: 2026, engines: ["2.5L", "3.5L V6"] },
      { slug: "maxima", name: "ماكسيما", nameEn: "Maxima", from: 2008, to: 2023, engines: ["3.5L V6"] },
      { slug: "navara", name: "نافارا", nameEn: "Navara", from: 2008, to: 2026, engines: ["2.5L ديزل", "2.5L بنزين"] },
      { slug: "x-trail", name: "إكس تريل", nameEn: "X-Trail", from: 2010, to: 2026, engines: ["2.5L", "1.5L تيربو"] },
    ],
  },
  {
    slug: "kia", name: "كيا", nameEn: "Kia", country: "كوريا",
    models: [
      { slug: "cerato", name: "سيراتو", nameEn: "Cerato", from: 2008, to: 2026, engines: ["1.6L", "2.0L"] },
      { slug: "k5", name: "أوبتيما / K5", nameEn: "Optima / K5", from: 2010, to: 2026, engines: ["2.4L", "2.5L", "1.6L تيربو"] },
      { slug: "sportage", name: "سبورتاج", nameEn: "Sportage", from: 2010, to: 2026, engines: ["2.0L", "2.4L", "1.6L تيربو"] },
      { slug: "sorento", name: "سورينتو", nameEn: "Sorento", from: 2010, to: 2026, engines: ["2.4L", "3.3L V6", "2.5L تيربو"] },
      { slug: "pegas", name: "بيجاس", nameEn: "Pegas", from: 2018, to: 2026, engines: ["1.4L"] },
      { slug: "rio", name: "ريو", nameEn: "Rio", from: 2008, to: 2023, engines: ["1.4L", "1.6L"] },
    ],
  },
  {
    slug: "ford", name: "فورد", nameEn: "Ford", country: "أمريكا",
    models: [
      { slug: "taurus", name: "تورس", nameEn: "Taurus", from: 2010, to: 2026, engines: ["3.5L V6", "2.0L تيربو"] },
      { slug: "explorer", name: "إكسبلورر", nameEn: "Explorer", from: 2010, to: 2026, engines: ["3.5L V6", "2.3L تيربو"] },
      { slug: "expedition", name: "إكسبديشن", nameEn: "Expedition", from: 2008, to: 2026, engines: ["5.4L V8", "3.5L إيكوبوست"] },
      { slug: "f-150", name: "F-150", nameEn: "F-150", from: 2008, to: 2026, engines: ["5.0L V8", "3.5L إيكوبوست", "2.7L إيكوبوست"] },
    ],
  },
  {
    slug: "chevrolet", name: "شيفروليه", nameEn: "Chevrolet", country: "أمريكا",
    models: [
      { slug: "tahoe", name: "تاهو", nameEn: "Tahoe", from: 2007, to: 2026, engines: ["5.3L V8", "6.2L V8"] },
      { slug: "silverado", name: "سلفرادو", nameEn: "Silverado", from: 2007, to: 2026, engines: ["5.3L V8", "6.2L V8", "2.7L تيربو"] },
      { slug: "malibu", name: "ماليبو", nameEn: "Malibu", from: 2008, to: 2024, engines: ["2.4L", "1.5L تيربو"] },
      { slug: "caprice", name: "كابرس", nameEn: "Caprice", from: 2007, to: 2017, engines: ["3.6L V6", "5.7L V8", "6.0L V8"] },
    ],
  },
  {
    slug: "gmc", name: "جي إم سي", nameEn: "GMC", country: "أمريكا",
    models: [
      { slug: "yukon", name: "يوكن", nameEn: "Yukon", from: 2007, to: 2026, engines: ["5.3L V8", "6.2L V8"] },
      { slug: "sierra", name: "سييرا", nameEn: "Sierra", from: 2007, to: 2026, engines: ["5.3L V8", "6.2L V8"] },
    ],
  },
  {
    slug: "honda", name: "هوندا", nameEn: "Honda", country: "اليابان",
    models: [
      { slug: "accord", name: "أكورد", nameEn: "Accord", from: 2008, to: 2026, engines: ["2.4L", "1.5L تيربو", "2.0L تيربو"] },
      { slug: "civic", name: "سيفيك", nameEn: "Civic", from: 2008, to: 2026, engines: ["1.8L", "2.0L", "1.5L تيربو"] },
      { slug: "cr-v", name: "CR-V", nameEn: "CR-V", from: 2010, to: 2026, engines: ["2.4L", "1.5L تيربو"] },
      { slug: "pilot", name: "بايلوت", nameEn: "Pilot", from: 2010, to: 2026, engines: ["3.5L V6"] },
    ],
  },
  {
    slug: "lexus", name: "لكزس", nameEn: "Lexus", country: "اليابان",
    models: [
      { slug: "es", name: "ES", nameEn: "ES", from: 2008, to: 2026, engines: ["2.5L", "3.5L V6", "هايبرد"] },
      { slug: "lx", name: "LX", nameEn: "LX", from: 2008, to: 2026, engines: ["5.7L V8", "3.5L توين تيربو"] },
      { slug: "rx", name: "RX", nameEn: "RX", from: 2010, to: 2026, engines: ["3.5L V6", "2.4L تيربو", "هايبرد"] },
    ],
  },
  {
    slug: "mazda", name: "مازدا", nameEn: "Mazda", country: "اليابان",
    models: [
      { slug: "mazda6", name: "مازدا 6", nameEn: "Mazda 6", from: 2008, to: 2024, engines: ["2.5L"] },
      { slug: "cx-5", name: "CX-5", nameEn: "CX-5", from: 2012, to: 2026, engines: ["2.0L", "2.5L"] },
      { slug: "cx-9", name: "CX-9", nameEn: "CX-9", from: 2010, to: 2024, engines: ["3.7L V6", "2.5L تيربو"] },
    ],
  },
  {
    slug: "mitsubishi", name: "ميتسوبيشي", nameEn: "Mitsubishi", country: "اليابان",
    models: [
      { slug: "lancer", name: "لانسر", nameEn: "Lancer", from: 2008, to: 2018, engines: ["1.6L", "2.0L"] },
      { slug: "pajero", name: "باجيرو", nameEn: "Pajero", from: 2008, to: 2021, engines: ["3.0L V6", "3.8L V6"] },
      { slug: "attrage", name: "أتراج", nameEn: "Attrage", from: 2014, to: 2026, engines: ["1.2L"] },
    ],
  },
  {
    slug: "changan", name: "شانجان", nameEn: "Changan", country: "الصين",
    models: [
      { slug: "cs35", name: "CS35 بلس", nameEn: "CS35 Plus", from: 2018, to: 2026, engines: ["1.6L", "1.4L تيربو"] },
      { slug: "cs85", name: "CS85", nameEn: "CS85", from: 2020, to: 2026, engines: ["2.0L تيربو"] },
      { slug: "alsvin", name: "ألسفن", nameEn: "Alsvin", from: 2019, to: 2026, engines: ["1.5L"] },
    ],
  },
  {
    slug: "geely", name: "جيلي", nameEn: "Geely", country: "الصين",
    models: [
      { slug: "emgrand", name: "إمجراند", nameEn: "Emgrand", from: 2015, to: 2026, engines: ["1.5L"] },
      { slug: "coolray", name: "كولراي", nameEn: "Coolray", from: 2020, to: 2026, engines: ["1.5L تيربو"] },
    ],
  },
  {
    slug: "mg", name: "إم جي", nameEn: "MG", country: "الصين",
    models: [
      { slug: "mg5", name: "MG5", nameEn: "MG5", from: 2019, to: 2026, engines: ["1.5L"] },
      { slug: "zs", name: "ZS", nameEn: "ZS", from: 2018, to: 2026, engines: ["1.5L"] },
      { slug: "rx5", name: "RX5", nameEn: "RX5", from: 2018, to: 2026, engines: ["1.5L تيربو", "2.0L تيربو"] },
    ],
  },
];

export const banners = [
  {
    eyebrow: "قطع غيار لكل السيارات",
    title: "اطلب قطعتك.. والموردون يتنافسون",
    subtitle: "طلب واحد يصل لأفضل محلات قطع الغيار في مدينتك وتصلك العروض خلال دقائق",
    ctaLabel: "ابدأ طلبك",
    ctaHref: "/parts",
    illustration: "brake-disc",
    theme: "navy",
  },
  {
    eyebrow: "أصلي • تجاري • مستعمل",
    title: "قارن الأسعار بدون ما تلف المحلات",
    subtitle: "عروض واضحة بالسعر الإجمالي والضمان والتوصيل — اختر الأنسب لك",
    ctaLabel: "تصفح القطع",
    ctaHref: "/parts",
    illustration: "turbo",
    theme: "amber",
  },
  {
    eyebrow: "موردون موثوقون",
    title: "شبكة موردين معتمدين في مدن المملكة",
    subtitle: "كل مورد مضاف ومراجَع من فريق المنصة",
    ctaLabel: "اطلب الآن",
    ctaHref: "/request",
    illustration: "gearbox",
    theme: "dark",
  },
];

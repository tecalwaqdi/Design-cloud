import type { L } from "../types";
import type { Category, CountryPrice, CountryShipping, Gateway, GatewayId, Product, ShopCountry, ShopSettings } from "./types";

const l = (ar: string, en: string): L => ({ ar, en });

const bank = { name: "", holder: "", iban: "" };
const pay = { cod: true, bank: true, online: false };

/** One standard delivery method built from the old flat-fee fields. */
export function stdShipping(fee: number, freeOver: number, days: L): CountryShipping {
  return {
    methods: [{ id: "std", name: l("توصيل عادي", "Standard delivery"), days, fee, freeOver, enabled: true, pickup: false, address: l("", "") }],
    zones: [],
    heavyOverKg: 0,
    heavyFee: 0,
  };
}
const gcc = (fee: number, freeOver: number, days: L) => ({ shippingFee: fee, freeShippingOver: freeOver, deliveryDays: days, shipping: stdShipping(fee, freeOver, days), gateways: ["tap", "moyasar"] as GatewayId[] });

export const defaultCountries: ShopCountry[] = [
  {
    id: "sa", flag: "SA", name: l("السعودية", "Saudi Arabia"), enabled: true, currency: "SAR", symbol: l("ر.س", "SAR"), decimals: 2, vat: 15,
    ...gcc(25, 300, l("2–4 أيام عمل", "2–4 business days")),
    cities: ["الرياض", "جدة", "مكة المكرمة", "المدينة المنورة", "الدمام", "الخبر", "القصيم", "أبها", "تبوك", "حائل", "جازان", "نجران"],
    phoneCode: "+966", whatsapp: "", payments: { ...pay }, bank: { ...bank }, externalUrl: "https://store.mediatrixglobal.com",
  },
  {
    id: "ae", flag: "AE", name: l("الإمارات", "United Arab Emirates"), enabled: true, currency: "AED", symbol: l("د.إ", "AED"), decimals: 2, vat: 5,
    ...gcc(20, 250, l("1–3 أيام عمل", "1–3 business days")),
    cities: ["دبي", "أبوظبي", "الشارقة", "عجمان", "رأس الخيمة", "الفجيرة", "أم القيوين", "العين"],
    phoneCode: "+971", whatsapp: "", payments: { ...pay }, bank: { ...bank },
  },
  {
    id: "kw", flag: "KW", name: l("الكويت", "Kuwait"), enabled: true, currency: "KWD", symbol: l("د.ك", "KWD"), decimals: 3, vat: 0,
    ...gcc(2, 25, l("1–3 أيام عمل", "1–3 business days")),
    cities: ["العاصمة", "حولي", "الفروانية", "الأحمدي", "الجهراء", "مبارك الكبير"],
    phoneCode: "+965", whatsapp: "", payments: { ...pay }, bank: { ...bank },
  },
  {
    id: "qa", flag: "QA", name: l("قطر", "Qatar"), enabled: true, currency: "QAR", symbol: l("ر.ق", "QAR"), decimals: 2, vat: 0,
    ...gcc(20, 250, l("1–3 أيام عمل", "1–3 business days")),
    cities: ["الدوحة", "الريان", "الوكرة", "الخور", "أم صلال", "الشمال"],
    phoneCode: "+974", whatsapp: "", payments: { ...pay }, bank: { ...bank },
  },
  {
    id: "bh", flag: "BH", name: l("البحرين", "Bahrain"), enabled: true, currency: "BHD", symbol: l("د.ب", "BHD"), decimals: 3, vat: 10,
    ...gcc(2, 25, l("1–3 أيام عمل", "1–3 business days")),
    cities: ["المنامة", "المحرق", "الرفاع", "مدينة حمد", "مدينة عيسى", "سترة"],
    phoneCode: "+973", whatsapp: "", payments: { ...pay }, bank: { ...bank },
  },
  {
    id: "om", flag: "OM", name: l("عُمان", "Oman"), enabled: false, currency: "OMR", symbol: l("ر.ع", "OMR"), decimals: 3, vat: 5,
    shippingFee: 2, freeShippingOver: 25, deliveryDays: l("2–4 أيام عمل", "2–4 business days"),
    shipping: {
      methods: [
        { id: "std", name: l("توصيل عادي", "Standard delivery"), days: l("2–4 أيام عمل", "2–4 business days"), fee: 2, freeOver: 25, enabled: true, pickup: false, address: l("", "") },
        { id: "pickup", name: l("استلام من مكتب مسقط", "Collect from our Muscat office"), days: l("جاهز خلال يوم عمل", "Ready within 1 business day"), fee: 0, freeOver: 0, enabled: true, pickup: true, address: l("مكتب ميدياتركس، مسقط", "Mediatrix office, Muscat") },
      ],
      zones: [
        { id: "muscat", name: l("محافظة مسقط", "Muscat Governorate"), extra: 0 },
        { id: "other", name: l("باقي المحافظات", "Other governorates"), extra: 1 },
      ],
      heavyOverKg: 10,
      heavyFee: 3,
    },
    cities: ["مسقط", "السيب", "بوشر", "مطرح", "صلالة", "صحار", "نزوى", "صور", "البريمي", "عبري", "الرستاق", "بركاء"],
    phoneCode: "+968", whatsapp: "", payments: { cod: true, bank: true, online: true }, gateways: ["tap"], bank: { ...bank },
  },
  {
    id: "gb", flag: "GB", name: l("بريطانيا", "United Kingdom"), enabled: false, currency: "GBP", symbol: l("£", "£"), decimals: 2, vat: 20,
    shippingFee: 3.99, freeShippingOver: 50, deliveryDays: l("2–3 أيام عمل", "2–3 working days"),
    shipping: {
      methods: [
        { id: "std", name: l("توصيل عادي", "Standard (Royal Mail Tracked 48)"), days: l("2–3 أيام عمل عبر رويال ميل", "2–3 working days"), fee: 3.99, freeOver: 50, enabled: true, pickup: false, address: l("", "") },
        { id: "next", name: l("توصيل اليوم التالي", "Next day (Royal Mail Tracked 24)"), days: l("يوم العمل التالي عبر رويال ميل", "Next working day"), fee: 6.99, freeOver: 0, enabled: true, pickup: false, address: l("", "") },
        { id: "pickup", name: l("استلام من مكتب لندن", "Collect from our London office"), days: l("جاهز خلال يوم عمل", "Ready within 1 working day"), fee: 0, freeOver: 0, enabled: true, pickup: true, address: l("مكتب ميدياتركس، لندن", "Mediatrix office, London") },
      ],
      zones: [
        { id: "mainland", name: l("إنجلترا وويلز وجنوب اسكتلندا", "England, Wales & southern Scotland"), extra: 0 },
        { id: "remote", name: l("المرتفعات والجزر وأيرلندا الشمالية", "Highlands, Islands & Northern Ireland"), extra: 4.99 },
      ],
      heavyOverKg: 10,
      heavyFee: 9,
    },
    cities: ["London", "Manchester", "Birmingham", "Leeds", "Liverpool", "Bristol", "Sheffield", "Newcastle", "Nottingham", "Leicester", "Glasgow", "Edinburgh", "Cardiff", "Belfast"],
    phoneCode: "+44", whatsapp: "", payments: { cod: false, bank: false, online: true }, gateways: ["stripe", "paypal"], bank: { ...bank },
  },
  {
    id: "de", flag: "DE", name: l("ألمانيا", "Germany"), enabled: false, currency: "EUR", symbol: l("€", "€"), decimals: 2, vat: 19,
    shippingFee: 4.99, freeShippingOver: 60, deliveryDays: l("2–4 أيام عمل", "2–4 working days"),
    shipping: {
      methods: [
        { id: "std", name: l("توصيل عادي", "Standard (DHL Paket)"), days: l("2–4 أيام عمل عبر DHL", "2–4 working days"), fee: 4.99, freeOver: 60, enabled: true, pickup: false, address: l("", "") },
        { id: "express", name: l("توصيل سريع", "Express (DHL Express)"), days: l("يوم إلى يومي عمل", "1–2 working days"), fee: 9.99, freeOver: 0, enabled: true, pickup: false, address: l("", "") },
      ],
      zones: [{ id: "de", name: l("كل ألمانيا", "All of Germany"), extra: 0 }],
      heavyOverKg: 10,
      heavyFee: 12,
    },
    cities: ["Berlin", "Hamburg", "München", "Köln", "Frankfurt am Main", "Stuttgart", "Düsseldorf", "Leipzig", "Dortmund", "Essen", "Bremen", "Dresden", "Hannover", "Nürnberg"],
    phoneCode: "+49", whatsapp: "", payments: { cod: false, bank: false, online: true }, gateways: ["stripe", "paypal"], bank: { ...bank },
  },
  {
    id: "us", flag: "US", name: l("أمريكا", "United States"), enabled: false, currency: "USD", symbol: l("$", "$"), decimals: 2, vat: 0,
    shippingFee: 6.99, freeShippingOver: 75, deliveryDays: l("3–5 أيام عمل", "3–5 business days"),
    shipping: {
      methods: [
        { id: "std", name: l("توصيل عادي", "Standard (USPS Ground Advantage)"), days: l("3–5 أيام عمل عبر USPS", "3–5 business days"), fee: 6.99, freeOver: 75, enabled: true, pickup: false, address: l("", "") },
        { id: "express", name: l("توصيل سريع", "Express (USPS Priority Mail)"), days: l("يوم إلى 3 أيام عمل", "1–3 business days"), fee: 14.99, freeOver: 0, enabled: true, pickup: false, address: l("", "") },
      ],
      zones: [
        { id: "contiguous", name: l("الولايات الـ48", "Contiguous US (48 states)"), extra: 0 },
        { id: "ak-hi", name: l("ألاسكا وهاواي والأقاليم", "Alaska, Hawaii & territories"), extra: 12 },
      ],
      heavyOverKg: 10,
      heavyFee: 15,
    },
    cities: ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia", "San Antonio", "San Diego", "Dallas", "Miami", "Seattle", "Boston", "Atlanta", "Washington DC"],
    phoneCode: "+1", whatsapp: "", payments: { cod: false, bank: false, online: true }, gateways: ["stripe", "paypal"], bank: { ...bank },
  },
];

export const defaultCategories: Category[] = [
  { id: "c-syringes", slug: "syringes", name: l("الحقن والإبر", "Syringes & Needles"), desc: l("حقن معقّمة بمقاسات متعددة للاستخدام الواحد", "Sterile single-use syringes in every size"), icon: "syringe", enabled: true, sort: 1 },
  { id: "c-gloves", slug: "gloves", name: l("القفازات الطبية", "Medical Gloves"), desc: l("نيتريل ولاتكس وفينيل، معقّمة وغير معقّمة", "Nitrile, latex and vinyl, sterile and non-sterile"), icon: "glove", enabled: true, sort: 2 },
  { id: "c-disinfect", slug: "disinfectants", name: l("المعقّمات والتطهير", "Disinfection"), desc: l("معقّمات اليدين والأسطح والأدوات", "Hand, surface and instrument disinfectants"), icon: "flask", enabled: true, sort: 3 },
  { id: "c-monitor", slug: "monitoring", name: l("أجهزة القياس", "Monitoring Devices"), desc: l("ضغط وسكر وحرارة وأكسجين", "Blood pressure, glucose, temperature and SpO₂"), icon: "monitor", enabled: true, sort: 4 },
  { id: "c-oxygen", slug: "oxygen", name: l("الأكسجين والتنفّس", "Oxygen & Respiratory"), desc: l("مكثفات وأقنعة وأجهزة بخار", "Concentrators, masks and nebulizers"), icon: "oxygen", enabled: true, sort: 5 },
  { id: "c-firstaid", slug: "first-aid", name: l("الإسعافات الأولية", "First Aid"), desc: l("حقائب وضمادات ولوازم الطوارئ", "Kits, dressings and emergency supplies"), icon: "shieldplus", enabled: true, sort: 6 },
  { id: "c-ppe", slug: "protection", name: l("الحماية الشخصية", "Personal Protection"), desc: l("كمامات وأرواب وأغطية", "Masks, gowns and covers"), icon: "shield", enabled: true, sort: 7 },
  { id: "c-home", slug: "home-care", name: l("الرعاية المنزلية", "Home Care"), desc: l("كل ما يلزم للرعاية في المنزل", "Everything for care at home"), icon: "heart", enabled: true, sort: 8 },
];

/* Prices are entered in SAR and converted for the other four stores (rounded nicely). */
const FX: Record<string, { r: number; d: number; step: number }> = {
  sa: { r: 1, d: 2, step: 1 },
  ae: { r: 0.98, d: 2, step: 1 },
  kw: { r: 0.082, d: 3, step: 0.05 },
  qa: { r: 0.97, d: 2, step: 1 },
  bh: { r: 0.1, d: 3, step: 0.05 },
  om: { r: 0.1026, d: 3, step: 0.1 },
  gb: { r: 0.21, d: 2, step: 0.5 },
  de: { r: 0.245, d: 2, step: 0.5 },
  us: { r: 0.2667, d: 2, step: 0.5 },
};

/** Approximate price in another store, converted from the Saudi price. */
export function convertFromSar(sar: number, country: string): number | null {
  const f = FX[country];
  if (!f || !sar) return f ? 0 : null;
  return +Math.max(f.step, Math.round((sar * f.r) / f.step) * f.step).toFixed(f.d);
}

/** Shipping weight (kg) per unit for the starter catalogue. */
export const DEFAULT_WEIGHTS: Record<string, number> = {
  "syringe-5ml": 0.6, "syringe-10ml": 0.6, "insulin-syringe": 0.3, "nitrile-gloves": 0.6, "latex-gloves": 0.6, "sterile-surgical-gloves": 1.2,
  "hand-sanitizer": 0.6, "surface-disinfectant": 1.1, "bp-monitor": 0.8, "glucose-meter": 0.4, "pulse-oximeter": 0.2, thermometer: 0.3,
  "oxygen-concentrator": 18, nebulizer: 2, "first-aid-kit": 1.5, "gauze-pads": 0.5, "face-masks": 0.3, "isolation-gown": 1.5, "insulin-cooler": 0.4, wheelchair: 14,
};

const gw = (label: L): Gateway => ({ enabled: false, testMode: true, publishableKey: "", secretKey: "", label });
export const defaultGateways: Record<GatewayId, Gateway> = {
  stripe: gw(l("الدفع بالبطاقة أو Apple Pay", "Card · Apple Pay · Google Pay")),
  paypal: gw(l("الدفع عبر PayPal", "PayPal")),
  tap: gw(l("الدفع بالبطاقة · مدى · Apple Pay", "Card · mada · Apple Pay")),
  moyasar: gw(l("الدفع بالبطاقة · مدى · Apple Pay", "Card · mada · Apple Pay")),
};
function prices(sar: number, was = 0, stock = 250): Record<string, CountryPrice> {
  const out: Record<string, CountryPrice> = {};
  for (const [id, f] of Object.entries(FX)) {
    const conv = (v: number) => (v ? Math.max(f.step, Math.round((v * f.r) / f.step) * f.step) : 0);
    out[id] = { price: +conv(sar).toFixed(f.d), compareAt: +conv(was).toFixed(f.d), stock, enabled: true };
  }
  return out;
}

let n = 0;
const now = "2026-12-12T00:00:00.000Z";
function p(
  slug: string,
  cat: string,
  icon: string,
  name: L,
  short: L,
  unit: L,
  sar: number,
  opts: { was?: number; badges?: Product["badges"]; featured?: boolean; brand?: string; specs?: [string, string, string, string][]; desc?: L; minQty?: number; stock?: number } = {},
): Product {
  n++;
  return {
    id: `p-${slug}`,
    slug,
    sku: `MTX-${String(1000 + n)}`,
    name,
    short,
    desc: opts.desc ?? short,
    categoryId: cat,
    brand: opts.brand ?? "Mediatrix",
    icon,
    images: [],
    specs: (opts.specs ?? []).map(([ka, ke, va, ve]) => ({ k: l(ka, ke), v: l(va, ve) })),
    badges: opts.badges ?? [],
    unit,
    minQty: opts.minQty ?? 1,
    weightKg: DEFAULT_WEIGHTS[slug] ?? 0.5,
    featured: !!opts.featured,
    status: "active",
    prices: prices(sar, opts.was ?? 0, opts.stock ?? 250),
    sort: n,
    createdAt: now,
    updatedAt: now,
  };
}

export const defaultProducts: Product[] = [
  p("syringe-5ml", "c-syringes", "syringe", l("حقنة معقّمة 5 مل", "Sterile Syringe 5 ml"), l("حقنة بلاستيكية للاستخدام الواحد مع إبرة 21G", "Single-use syringe with 21G needle"), l("علبة 100 حقنة", "Box of 100"), 45, {
    badges: ["best"], featured: true,
    specs: [["السعة", "Capacity", "5 مل", "5 ml"], ["الإبرة", "Needle", "21G × 1.5 بوصة", "21G × 1.5 in"], ["التعقيم", "Sterilisation", "أكسيد الإيثيلين", "Ethylene oxide"], ["الاستخدام", "Use", "مرة واحدة", "Single use"]],
    desc: l("حقن معقّمة عالية الدقة بتدريج واضح ومكبس سلس، مناسبة للعيادات والمستشفيات والصيدليات. كل حقنة مغلّفة بشكل منفرد.", "High-precision sterile syringes with clear graduation and a smooth plunger — for clinics, hospitals and pharmacies. Each syringe is individually wrapped."),
  }),
  p("syringe-10ml", "c-syringes", "syringe", l("حقنة معقّمة 10 مل", "Sterile Syringe 10 ml"), l("حقنة 10 مل مع إبرة 21G مغلّفة منفردة", "10 ml syringe with 21G needle, individually wrapped"), l("علبة 100 حقنة", "Box of 100"), 55),
  p("insulin-syringe", "c-syringes", "syringe", l("حقنة إنسولين 1 مل", "Insulin Syringe 1 ml"), l("إبرة دقيقة 30G لحقن مريحة", "Fine 30G needle for comfortable injections"), l("علبة 100 حقنة", "Box of 100"), 39, { badges: ["new"] }),
  p("nitrile-gloves", "c-gloves", "glove", l("قفازات نيتريل زرقاء", "Blue Nitrile Gloves"), l("خالية من البودرة واللاتكس، مقاومة للتمزّق", "Powder-free and latex-free, tear-resistant"), l("علبة 100 قفاز", "Box of 100"), 32, {
    was: 39, badges: ["offer", "best"], featured: true,
    specs: [["المادة", "Material", "نيتريل", "Nitrile"], ["المقاسات", "Sizes", "S · M · L · XL", "S · M · L · XL"], ["البودرة", "Powder", "خالية", "Powder-free"]],
  }),
  p("latex-gloves", "c-gloves", "glove", l("قفازات لاتكس طبية", "Latex Examination Gloves"), l("مرونة عالية وحساسية لمس ممتازة", "High elasticity and excellent touch sensitivity"), l("علبة 100 قفاز", "Box of 100"), 27),
  p("sterile-surgical-gloves", "c-gloves", "glove", l("قفازات جراحية معقّمة", "Sterile Surgical Gloves"), l("زوج معقّم مغلّف منفرداً للعمليات", "Individually packed sterile pairs for procedures"), l("علبة 50 زوج", "Box of 50 pairs"), 120),
  p("hand-sanitizer", "c-disinfect", "flask", l("معقّم يدين كحولي 70%", "Hand Sanitizer 70% Alcohol"), l("جل سريع الجفاف بلطف على البشرة", "Fast-drying gel, gentle on skin"), l("عبوة 500 مل", "500 ml bottle"), 18, { featured: true, badges: ["best"] }),
  p("surface-disinfectant", "c-disinfect", "flask", l("مطهّر أسطح طبي", "Medical Surface Disinfectant"), l("يقضي على 99.9% من الجراثيم خلال دقيقة", "Kills 99.9% of germs within a minute"), l("عبوة 1 لتر", "1 L bottle"), 29),
  p("bp-monitor", "c-monitor", "monitor", l("جهاز قياس ضغط الدم الرقمي", "Digital Blood Pressure Monitor"), l("قياس على الذراع بشاشة كبيرة وذاكرة لمستخدمَين", "Upper-arm monitor, large display, memory for two users"), l("جهاز واحد", "1 unit"), 189, {
    was: 229, badges: ["offer"], featured: true,
    specs: [["طريقة القياس", "Method", "أوسيلومتري", "Oscillometric"], ["الذاكرة", "Memory", "2 × 120 قراءة", "2 × 120 readings"], ["الكفّة", "Cuff", "22–42 سم", "22–42 cm"], ["الضمان", "Warranty", "سنتان", "2 years"]],
    desc: l("جهاز دقيق وسهل الاستخدام بضغطة زر واحدة، يكشف عدم انتظام ضربات القلب ويعرض متوسط آخر ثلاث قراءات.", "Accurate one-button monitor that detects irregular heartbeat and shows the average of the last three readings."),
  }),
  p("glucose-meter", "c-monitor", "drop", l("جهاز قياس السكر مع 50 شريط", "Glucose Meter + 50 Strips"), l("نتيجة خلال 5 ثوانٍ بعيّنة صغيرة", "Result in 5 seconds from a tiny sample"), l("طقم كامل", "Complete kit"), 145, { featured: true, badges: ["new"] }),
  p("pulse-oximeter", "c-monitor", "pulse", l("جهاز قياس الأكسجين في الدم", "Fingertip Pulse Oximeter"), l("يقيس نسبة الأكسجين ونبض القلب", "Measures SpO₂ and pulse rate"), l("جهاز واحد", "1 unit"), 79),
  p("thermometer", "c-monitor", "monitor", l("ميزان حرارة بالأشعة تحت الحمراء", "Infrared Thermometer"), l("قياس بدون لمس خلال ثانية", "Contactless reading in one second"), l("جهاز واحد", "1 unit"), 99),
  p("oxygen-concentrator", "c-oxygen", "oxygen", l("مكثّف أكسجين منزلي 5 لتر", "Home Oxygen Concentrator 5 L"), l("تدفق ثابت حتى 5 لتر/دقيقة بصوت هادئ", "Steady flow up to 5 L/min, quiet operation"), l("جهاز واحد", "1 unit"), 2450, {
    featured: true, badges: ["cold"], stock: 12,
    specs: [["التدفق", "Flow", "0.5–5 لتر/دقيقة", "0.5–5 L/min"], ["النقاء", "Purity", "93% ± 3%", "93% ± 3%"], ["مستوى الصوت", "Noise", "≤ 45 ديسيبل", "≤ 45 dB"]],
  }),
  p("nebulizer", "c-oxygen", "oxygen", l("جهاز بخار (نيبولايزر)", "Compressor Nebulizer"), l("للكبار والأطفال مع قناعين", "For adults and children, with two masks"), l("جهاز واحد", "1 unit"), 169),
  p("first-aid-kit", "c-firstaid", "shieldplus", l("حقيبة إسعافات أولية متكاملة", "Complete First Aid Kit"), l("أكثر من 100 قطعة للمنزل والسيارة والمكتب", "100+ pieces for home, car and office"), l("حقيبة واحدة", "1 kit"), 85, { featured: true, badges: ["best"] }),
  p("gauze-pads", "c-firstaid", "shieldplus", l("شاش طبي معقّم 10×10", "Sterile Gauze Pads 10×10"), l("قطن عالي الامتصاص مغلّف منفرداً", "Highly absorbent, individually wrapped"), l("علبة 100 قطعة", "Box of 100"), 24),
  p("face-masks", "c-ppe", "shield", l("كمامات طبية ثلاث طبقات", "3-Ply Medical Face Masks"), l("فلترة بكتيرية ≥ 98% مع سلك للأنف", "BFE ≥ 98% with nose wire"), l("علبة 50 كمامة", "Box of 50"), 15, { badges: ["best"] }),
  p("isolation-gown", "c-ppe", "shield", l("روب عزل طبي", "Medical Isolation Gown"), l("مقاوم للسوائل بأكمام مطاطية", "Fluid-resistant with elastic cuffs"), l("كرتون 10 قطع", "Pack of 10"), 65),
  p("insulin-cooler", "c-home", "drop", l("حافظة إنسولين مبرّدة", "Insulin Cooling Case"), l("تحافظ على 2–8°م حتى 36 ساعة", "Keeps 2–8°C for up to 36 hours"), l("حافظة واحدة", "1 case"), 119, { badges: ["cold", "new"], featured: true }),
  p("wheelchair", "c-home", "heart", l("كرسي متحرك قابل للطي", "Foldable Wheelchair"), l("خفيف الوزن بإطار ألمنيوم", "Lightweight aluminium frame"), l("كرسي واحد", "1 chair"), 690, { stock: 20 }),
];

export const defaultSettings: ShopSettings = {
  enabled: true,
  name: l("متجر ميدياتركس", "Mediatrix Store"),
  announcement: l("شحن مجاني للطلبات فوق الحد المحدد لكل دولة · منتجات أصلية ومعتمدة", "Free shipping over each country's threshold · Genuine, certified products"),
  countries: defaultCountries,
  banners: [
    { id: "b1", title: l("مستلزماتك الطبية، بثقة", "Your medical supplies, with confidence"), sub: l("منتجات أصلية ومعتمدة تصلك بسرعة", "Genuine, certified products delivered fast"), cta: l("تسوّق الآن", "Shop now"), href: "products", tone: "gold", enabled: true },
    { id: "b2", title: l("سلسلة تبريد لا تنقطع", "An unbroken cold chain"), sub: l("منتجات حساسة للحرارة محفوظة بين 2–8°م", "Temperature-sensitive products kept at 2–8°C"), cta: l("اكتشف المبرّدات", "Explore cold-chain"), href: "products?badge=cold", tone: "ice", enabled: true },
    { id: "b3", title: l("أجهزة القياس المنزلية", "Home monitoring devices"), sub: l("ضغط وسكر وأكسجين بدقة عالية", "Accurate pressure, glucose and SpO₂"), cta: l("تصفّح الأجهزة", "Browse devices"), href: "products?cat=monitoring", tone: "sky", enabled: true },
  ],
  coupons: [
    { id: "cp1", code: "WELCOME10", type: "percent", value: 10, minSubtotal: 0, countries: [], expiresAt: "", maxUses: 0, used: 0, enabled: true },
  ],
  gateways: defaultGateways,
  orderEmail: "",
  policies: {
    shipping: l(
      "نشحن داخل الدولة المختارة فقط. مدة التوصيل المذكورة تبدأ من تأكيد الطلب. المنتجات المبرّدة تُشحن في حافظات حرارية خاصة.",
      "We ship within the selected country only. Delivery times start once the order is confirmed. Cold-chain products ship in insulated packaging.",
    ),
    returns: l(
      "يمكن إرجاع المنتجات غير المفتوحة خلال 7 أيام من الاستلام. لا تُرجع المنتجات المعقّمة بعد فتحها أو المنتجات المبرّدة لأسباب صحية.",
      "Unopened products can be returned within 7 days of delivery. For hygiene reasons, opened sterile items and cold-chain products cannot be returned.",
    ),
    terms: l("باستخدامك للمتجر فأنت توافق على شروط البيع وسياسة الخصوصية.", "By using the store you agree to the terms of sale and the privacy policy."),
  },
  lowStock: 10,
  updatedAt: now,
};

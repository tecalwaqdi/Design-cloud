import type { L, Lang } from "./types";

/* Content of the Saudi corporate site (phase 1 — moves into the dashboard in phase 3). */

export const sa = {
  name: { ar: "ميدياتركس السعودية", en: "Mediatrix Saudi Arabia" },
  seoTitle: { ar: "ميدياتركس السعودية | مستلزمات وأجهزة طبية في المملكة", en: "Mediatrix Saudi Arabia | Medical Supplies & Devices in the Kingdom" },
  seoDesc: {
    ar: "ميدياتركس السعودية: توريد مستلزمات وأجهزة طبية موثوقة للمستشفيات والعيادات والصيدليات والأفراد في المملكة — إبر ومحاقن، قفازات، مطهرات، أدوات سلامة، أجهزة السكر والضغط والأكسجين.",
    en: "Mediatrix Saudi Arabia supplies trusted medical consumables and devices to hospitals, clinics, pharmacies and individuals across the Kingdom.",
  },

  gate: {
    hello: { ar: "أهلاً بكم في", en: "Welcome to" },
    sub: { ar: "مستلزمات وأجهزة طبية موثوقة — تسوّق مباشرة من متجرنا أو تابع ملفنا التعريفي", en: "Trusted medical supplies and devices — shop our store or continue to our company profile" },
    store: { ar: "تسوّق من متجرنا", en: "Shop Our Store" },
    explore: { ar: "متابعة في الملف التعريفي", en: "Continue to Company Profile" },
    country: { ar: "المملكة العربية السعودية", en: "Kingdom of Saudi Arabia" },
  },

  nav: [
    { id: "about", t: { ar: "من نحن", en: "About" } },
    { id: "products", t: { ar: "منتجاتنا", en: "Products" } },
    { id: "business", t: { ar: "قطاع الأعمال", en: "Business" } },
    { id: "quality", t: { ar: "الجودة", en: "Quality" } },
    { id: "contact", t: { ar: "تواصل معنا", en: "Contact" } },
  ],
  storeBtn: { ar: "المتجر", en: "Store" },

  hero: {
    eyebrow: { ar: "ميدياتركس · المملكة العربية السعودية", en: "Mediatrix · Kingdom of Saudi Arabia" },
    title1: { ar: "شريككم الموثوق", en: "Your trusted partner" },
    title2: { ar: "في التوريد الطبي بالمملكة", en: "in medical supply across the Kingdom" },
    text: {
      ar: "مستلزمات وأجهزة طبية معتمدة للمستشفيات والعيادات والصيدليات والأفراد — بجودة عالمية، وتوصيل داخل المملكة، وخدمة قريبة منكم.",
      en: "Certified medical supplies and devices for hospitals, clinics, pharmacies and individuals — world-class quality, delivery across the Kingdom and service close to you.",
    },
    shop: { ar: "تسوّق من متجرنا", en: "Shop Our Store" },
    quote: { ar: "اطلب عرض سعر", en: "Request a Quote" },
  },

  stats: [
    { v: "6", t: { ar: "فئات رئيسية من المنتجات", en: "core product categories" } },
    { v: "2–8°C", t: { ar: "نقل مبرّد للمنتجات الحساسة", en: "cold-chain for sensitive items" } },
    { v: "KSA", t: { ar: "توصيل لمختلف مناطق المملكة", en: "delivery across the Kingdom" } },
    { v: "B2B · B2C", t: { ar: "للمنشآت الصحية والأفراد", en: "for providers and individuals" } },
  ],

  products: {
    kicker: { ar: "منتجاتنا", en: "Our Products" },
    title: { ar: "كل ما تحتاجه الرعاية الصحية، في مكان واحد", en: "Everything healthcare needs, in one place" },
    shop: { ar: "تسوّق الفئة", en: "Shop category" },
    items: [
      { icon: "syringe", t: { ar: "الإبر والمحاقن", en: "Needles & Syringes" }, d: { ar: "محاقن وإبر معقّمة بمقاسات متعددة للاستخدام الطبي اليومي.", en: "Sterile syringes and needles in multiple sizes for daily clinical use." } },
      { icon: "glove", t: { ar: "القفازات الطبية", en: "Medical Gloves" }, d: { ar: "قفازات نيتريل ولاتكس للفحص والإجراءات بجودة عالية.", en: "High-quality nitrile and latex gloves for examination and procedures." } },
      { icon: "spray", t: { ar: "المطهرات والمعقّمات", en: "Disinfectants" }, d: { ar: "مطهرات للأيدي والأسطح والأدوات وفق المعايير الصحية.", en: "Hand, surface and instrument disinfectants to health standards." } },
      { icon: "shield", t: { ar: "أدوات السلامة والوقاية", en: "Safety & Protection" }, d: { ar: "كمامات وواقيات ومستلزمات حماية للكوادر والمرضى.", en: "Masks, shields and protective gear for staff and patients." } },
      { icon: "meter", t: { ar: "أجهزة السكر والضغط", en: "Glucose & BP Monitors" }, d: { ar: "أجهزة قياس منزلية ومهنية دقيقة وسهلة الاستخدام.", en: "Accurate, easy-to-use home and professional monitors." } },
      { icon: "oxygen", t: { ar: "أجهزة الأكسجين", en: "Oxygen Equipment" }, d: { ar: "أسطوانات ومكثّفات ومستلزمات الأكسجين الطبي.", en: "Medical oxygen cylinders, concentrators and accessories." } },
    ],
  },

  about: {
    kicker: { ar: "من نحن", en: "About Us" },
    title: { ar: "نبض الرعاية… بمعايير عالمية", en: "The pulse of care — to global standards" },
    text: {
      ar: "ميدياتركس السعودية جزء من شبكة Mediatrix العالمية للتوريد الطبي. نوفّر للمستشفيات والعيادات والصيدليات والأفراد في المملكة مستلزمات وأجهزة طبية موثوقة، بتجربة شراء سهلة وخدمة قريبة.",
      en: "Mediatrix Saudi Arabia is part of the global Mediatrix medical-supply network. We provide hospitals, clinics, pharmacies and individuals across the Kingdom with trusted medical supplies and devices, an easy buying experience and close service.",
    },
    vision2030: {
      ar: "نسهم في مستهدفات رؤية المملكة 2030 لتطوير القطاع الصحي عبر سلسلة إمداد موثوقة وسريعة.",
      en: "We support Saudi Vision 2030's healthcare goals with a reliable, fast supply chain.",
    },
    cards: [
      { t: { ar: "رؤيتنا", en: "Vision" }, d: { ar: "أن نكون الخيار الأول للتوريد الطبي في المملكة.", en: "To be the Kingdom's first choice in medical supply." } },
      { t: { ar: "رسالتنا", en: "Mission" }, d: { ar: "إيصال منتجات طبية موثوقة بسرعة وأمان لكل من يقدّم الرعاية.", en: "Deliver trusted medical products quickly and safely to every caregiver." } },
      { t: { ar: "قيمنا", en: "Values" }, d: { ar: "الجودة · الأمانة · السرعة · القرب من العميل", en: "Quality · Integrity · Speed · Closeness" } },
    ],
  },

  why: {
    kicker: { ar: "لماذا ميدياتركس", en: "Why Mediatrix" },
    title: { ar: "ثقة تُبنى في كل شحنة", en: "Trust built into every shipment" },
    items: [
      { icon: "badge", t: { ar: "منتجات موثوقة المصدر", en: "Trusted sources" }, d: { ar: "نختار مورّدينا بعناية ونتحقق من كل منتج قبل وصوله إليكم.", en: "Carefully chosen suppliers; every product checked before it reaches you." } },
      { icon: "snow", t: { ar: "سلسلة تبريد متكاملة", en: "Full cold chain" }, d: { ar: "تخزين ونقل يحافظان على درجات الحرارة للمنتجات الحساسة.", en: "Storage and transport that keep sensitive products in range." } },
      { icon: "truck", t: { ar: "توصيل داخل المملكة", en: "Delivery in KSA" }, d: { ar: "نصل إليكم في مختلف مناطق المملكة بسرعة واحترافية.", en: "Fast, professional delivery across the Kingdom's regions." } },
      { icon: "building", t: { ar: "أسعار خاصة للمنشآت", en: "Business pricing" }, d: { ar: "عقود توريد وأسعار جملة للمستشفيات والعيادات والصيدليات.", en: "Supply contracts and wholesale pricing for providers." } },
    ],
  },

  cold: {
    kicker: { ar: "سلسلة التبريد", en: "Cold Chain" },
    title: { ar: "عناية خاصة بالمنتجات الحساسة للحرارة", en: "Special care for temperature-sensitive products" },
    text: { ar: "من المستودع حتى باب المنشأة، نراقب درجة الحرارة في كل مرحلة لتصلكم المنتجات كما خرجت من المصنع.", en: "From warehouse to your door, temperature is monitored at every step so products arrive as they left the factory." },
  },

  business: {
    kicker: { ar: "قطاع الأعمال", en: "For Business" },
    title: { ar: "حلول توريد للمنشآت الصحية", en: "Supply solutions for healthcare providers" },
    text: { ar: "نخدم المنشآت الصحية بعقود توريد مرنة، وأسعار جملة، ومتابعة مخصّصة لكل حساب.", en: "Flexible supply contracts, wholesale pricing and a dedicated account follow-up." },
    sectors: [
      { icon: "building", t: { ar: "المستشفيات", en: "Hospitals" } },
      { icon: "steth", t: { ar: "العيادات والمجمّعات الطبية", en: "Clinics & Medical Centers" } },
      { icon: "capsule", t: { ar: "الصيدليات", en: "Pharmacies" } },
      { icon: "flask", t: { ar: "المختبرات والرعاية المنزلية", en: "Labs & Home Care" } },
    ],
    points: [
      { ar: "عروض أسعار سريعة خلال يوم عمل", en: "Fast quotations within one business day" },
      { ar: "توريد بالجملة وعقود سنوية", en: "Wholesale and annual contracts" },
      { ar: "مدير حساب مخصّص لمنشأتكم", en: "A dedicated account manager" },
    ],
    cta: { ar: "اطلب عرض سعر", en: "Request a Quote" },
  },

  quality: {
    kicker: { ar: "الجودة", en: "Quality" },
    title: { ar: "رحلة المنتج… بعناية في كل خطوة", en: "The product journey — care at every step" },
    steps: [
      { t: { ar: "اختيار المورّد", en: "Supplier selection" }, d: { ar: "مصانع ومورّدون معتمدون فقط.", en: "Certified manufacturers and suppliers only." } },
      { t: { ar: "الفحص والاستلام", en: "Inspection" }, d: { ar: "فحص المستندات والصلاحية والتغليف.", en: "Documents, expiry and packaging checked." } },
      { t: { ar: "التخزين الآمن", en: "Safe storage" }, d: { ar: "مستودعات وفق الاشتراطات الصحية.", en: "Warehousing to health requirements." } },
      { t: { ar: "التوصيل والتتبّع", en: "Delivery & tracking" }, d: { ar: "شحن آمن ومتابعة حتى الاستلام.", en: "Safe shipping, tracked to delivery." } },
    ],
  },

  contact: {
    kicker: { ar: "تواصل معنا", en: "Contact" },
    title: { ar: "جاهزون لخدمتكم", en: "Ready to serve you" },
    text: { ar: "تسوّق مباشرة من متجرنا، أو راسلنا لطلبات المنشآت وعروض الأسعار.", en: "Shop our store directly, or write to us for business orders and quotations." },
    email: "info@mediatrixglobal.com",
    hours: { ar: "الأحد – الخميس، ٩ص – ٦م", en: "Sun – Thu, 9am – 6pm" },
  },

  footer: {
    tagline: { ar: "مستلزمات وأجهزة طبية موثوقة في المملكة العربية السعودية", en: "Trusted medical supplies and devices in Saudi Arabia" },
    global: { ar: "شبكة Mediatrix العالمية", en: "Mediatrix Global Network" },
    rights: { ar: "جميع الحقوق محفوظة", en: "All rights reserved" },
    privacy: { ar: "سياسة الخصوصية", en: "Privacy Policy" },
  },

  bar: {
    store: { ar: "المتجر", en: "Store" },
    quote: { ar: "عرض سعر", en: "Quote" },
    contact: { ar: "تواصل", en: "Contact" },
    top: { ar: "الأعلى", en: "Top" },
  },
};

export const s = (v: L, lang: Lang) => v[lang];

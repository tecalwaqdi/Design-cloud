/* eslint-disable no-console */
import { PrismaClient, type RequestStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { categories, parts, cities, makes, banners } from "../src/data/catalog";

const db = new PrismaClient();

// مولد أرقام شبه عشوائية ثابت لنتائج متكررة
let seed = 20261212;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const between = (a: number, b: number) => Math.round(a + rand() * (b - a));
const round2 = (n: number) => Math.round(n * 100) / 100;
const token = () => randomBytes(24).toString("base64url");

const priceRange: Record<string, [number, number]> = {
  "spark-plug": [25, 70], "ignition-coil": [140, 420], piston: [180, 520], belt: [90, 380], "engine-mount": [120, 420],
  injector: [220, 650], turbo: [1800, 4800], gasket: [120, 380], "brake-pads": [120, 380], "brake-disc": [180, 520],
  caliper: [320, 950], sensor: [90, 380], shock: [220, 650], spring: [160, 420], "control-arm": [180, 560],
  "cv-axle": [380, 1100], battery: [280, 650], alternator: [450, 1400], starter: [380, 1200], radiator: [380, 1100],
  "water-pump": [180, 650], thermostat: [60, 180], fan: [280, 850], "ac-compressor": [850, 2400], clutch: [650, 1800],
  gearbox: [3500, 9000], gear: [220, 750], mirror: [180, 700], bumper: [450, 1600], door: [900, 2800], wiper: [35, 120],
  "oil-filter": [20, 60], "air-filter": [35, 110], "oil-can": [90, 260], headlight: [350, 1800], taillight: [250, 950],
  bulb: [40, 220], wheel: [280, 900], rim: [450, 1500],
};

const supplierSeeds = [
  { name: "قطع غيار النخبة", owner: "فهد العتيبي", city: "riyadh", address: "حي السلي، شارع الصناعية 12", all: true },
  { name: "مؤسسة الصقر لقطع الغيار", owner: "خالد الشهري", city: "riyadh", address: "حي العزيزية، طريق الخرج", makes: ["toyota", "lexus", "nissan"] },
  { name: "الوكيل الذهبي", owner: "سعد القحطاني", city: "riyadh", address: "حي الشفا، شارع ديراب", makes: ["hyundai", "kia", "changan", "geely", "mg"] },
  { name: "مركز الريادة للقطع", owner: "ماجد الدوسري", city: "riyadh", address: "حي المصانع، شارع الأمير سعد", makes: ["ford", "chevrolet", "gmc"] },
  { name: "تشليح الأمان", owner: "ناصر المطيري", city: "riyadh", address: "تشليح السلي، بوابة 3", all: true },
  { name: "قطع غيار الجزيرة", owner: "عبدالله الحربي", city: "riyadh", address: "حي النسيم، طريق الأمير محمد", makes: ["toyota", "honda", "mazda", "mitsubishi"] },
  { name: "الأفق لقطع الغيار", owner: "عمر باوزير", city: "jeddah", address: "حي الصناعية، شارع الميناء", all: true },
  { name: "مؤسسة البحر الأحمر", owner: "أحمد الغامدي", city: "jeddah", address: "حي الرويس، شارع فلسطين", makes: ["toyota", "lexus", "hyundai", "kia"] },
  { name: "قطع غيار الحجاز", owner: "ياسر الزهراني", city: "jeddah", address: "حي الكندرة، شارع المطار القديم", makes: ["nissan", "ford", "chevrolet", "gmc"] },
  { name: "ستار بارتس", owner: "حسن بخش", city: "jeddah", address: "حي السلامة، طريق الأمير سلطان", makes: ["honda", "mazda", "mg", "geely", "changan"] },
  { name: "الخليج لقطع الغيار", owner: "علي البوعينين", city: "dammam", address: "الصناعية الثانية، شارع 28", all: true },
  { name: "مؤسسة الشرقية للقطع", owner: "محمد الخالدي", city: "dammam", address: "حي البادية، طريق الملك فهد", makes: ["toyota", "lexus", "nissan", "hyundai", "kia"] },
  { name: "قطع غيار الواحة", owner: "حسين النمر", city: "dammam", address: "حي الأثير، شارع 11", makes: ["ford", "chevrolet", "gmc", "honda"] },
  { name: "النجم الساطع", owner: "إبراهيم الشمري", city: "khobar", address: "حي الثقبة، شارع الأمير حمود", all: true, extraCities: ["dammam"] },
];

const customerNames = [
  "محمد العمري", "عبدالرحمن السبيعي", "سلطان القرني", "تركي الرشيدي", "نواف الحارثي", "مشعل العنزي", "ريان الجهني", "بندر الزهراني",
  "فيصل الدوسري", "يوسف الشهراني", "أنس المالكي", "زياد البقمي", "راكان العتيبي", "هشام الأحمدي", "سارة القحطاني", "نورة الشمري",
  "عبدالعزيز الغامدي", "صالح المطيري", "وليد الخالدي", "حمد السهلي",
];

async function main() {
  console.log("⏳ تهيئة البيانات...");
  await db.$transaction([
    db.auditLog.deleteMany(), db.job.deleteMany(), db.message.deleteMany(), db.requestEvent.deleteMany(), db.dispute.deleteMany(),
    db.commission.deleteMany(), db.gatewayCharge.deleteMany(), db.payment.deleteMany(), db.offerItem.deleteMany(),
  ]);
  await db.request.updateMany({ data: { selectedOfferId: null } });
  await db.$transaction([
    db.offer.deleteMany(), db.requestRouting.deleteMany(), db.requestItem.deleteMany(), db.request.deleteMany(),
    db.customer.deleteMany(), db.supplierCity.deleteMany(), db.supplierMake.deleteMany(), db.supplierCategory.deleteMany(),
    db.supplier.deleteMany(), db.part.deleteMany(), db.category.deleteMany(), db.carModel.deleteMany(), db.make.deleteMany(),
    db.city.deleteMany(), db.otpCode.deleteMany(), db.banner.deleteMany(), db.counter.deleteMany(), db.admin.deleteMany(), db.setting.deleteMany(),
  ]);

  // المدن
  const cityRows = await Promise.all(
    cities.map((c, i) => db.city.create({ data: { ...c, sortOrder: i, active: i < 8 } })),
  );
  const cityBySlug = new Map(cityRows.map((c) => [c.slug, c]));

  // الشركات والموديلات
  for (const [i, m] of makes.entries()) {
    await db.make.create({
      data: {
        slug: m.slug, name: m.name, nameEn: m.nameEn, country: m.country, sortOrder: i,
        models: { create: m.models.map((mo) => ({ slug: mo.slug, name: mo.name, nameEn: mo.nameEn, yearFrom: mo.from, yearTo: mo.to, engines: mo.engines })) },
      },
    });
  }
  const makeRows = await db.make.findMany({ include: { models: true } });
  const makeBySlug = new Map(makeRows.map((m) => [m.slug, m]));

  // التصنيفات والقطع
  for (const [i, c] of categories.entries()) await db.category.create({ data: { ...c, sortOrder: i } });
  const catRows = await db.category.findMany();
  const catBySlug = new Map(catRows.map((c) => [c.slug, c]));
  for (const [i, p] of parts.entries()) {
    await db.part.create({
      data: {
        slug: p.slug, name: p.name, nameEn: p.nameEn, synonyms: p.synonyms, illustration: p.illustration,
        position: p.position ?? null, popular: p.popular ?? false, sortOrder: i, categoryId: catBySlug.get(p.category)!.id,
        description: p.description ?? null,
      },
    });
  }
  const partRows = await db.part.findMany();

  // البنرات
  for (const [i, b] of banners.entries()) await db.banner.create({ data: { ...b, sortOrder: i } });

  // فريق الإدارة
  const pass = await bcrypt.hash("Admin@12345", 10);
  await db.admin.createMany({
    data: [
      { name: "أسامة الواقدي", email: "admin@wasla.sa", passwordHash: pass, role: "SUPER_ADMIN" },
      { name: "مشرف العمليات", email: "ops@wasla.sa", passwordHash: pass, role: "OPERATIONS" },
      { name: "المالية", email: "finance@wasla.sa", passwordHash: pass, role: "FINANCE" },
      { name: "خدمة العملاء", email: "support@wasla.sa", passwordHash: pass, role: "SUPPORT" },
    ],
  });
  const superAdmin = await db.admin.findUniqueOrThrow({ where: { email: "admin@wasla.sa" } });

  // الموردون
  const suppliers = [];
  for (const [i, s] of supplierSeeds.entries()) {
    const city = cityBySlug.get(s.city)!;
    const sup = await db.supplier.create({
      data: {
        code: `S-${101 + i}`,
        name: s.name,
        ownerName: s.owner,
        phone: `9665500001${String(i + 10).padStart(2, "0")}`,
        address: s.address,
        cityId: city.id,
        mapUrl: `https://maps.google.com/?q=${encodeURIComponent(`${s.name} ${city.name}`)}`,
        vatRegistered: i % 3 !== 2,
        vatNumber: i % 3 !== 2 ? `3${String(10000000000000 + i * 7919).slice(0, 14)}` : null,
        crNumber: `10${String(10000000 + i * 3571).slice(0, 8)}`,
        workingHours: "8:00 ص – 11:00 م",
        allMakes: Boolean(s.all),
        allCategories: true,
        status: "ACTIVE",
        createdAt: new Date(Date.now() - (60 - i) * 86400_000),
        makes: s.makes ? { create: s.makes.map((m) => ({ makeId: makeBySlug.get(m)!.id })) } : undefined,
        cities: s.extraCities ? { create: s.extraCities.map((c) => ({ cityId: cityBySlug.get(c)!.id })) } : undefined,
      },
    });
    suppliers.push(sup);
  }

  // العملاء
  const customers = [];
  customers.push(await db.customer.create({ data: { phone: "966500000001", name: "عميل تجريبي", cityId: cityBySlug.get("riyadh")!.id } }));
  for (const [i, n] of customerNames.entries()) {
    customers.push(
      await db.customer.create({
        data: { phone: `9665010000${String(i + 10).padStart(2, "0")}`, name: n, cityId: pick(["riyadh", "jeddah", "dammam"].map((c) => cityBySlug.get(c)!.id)), createdAt: new Date(Date.now() - between(5, 40) * 86400_000) },
      }),
    );
  }

  // الطلبات التجريبية
  const statusPlan: RequestStatus[] = [
    ...Array(6).fill("OPEN"), ...Array(8).fill("HAS_OFFERS"), ...Array(3).fill("OFFER_SELECTED"), ...Array(6).fill("REVEALED"),
    ...Array(16).fill("COMPLETED"), ...Array(4).fill("NOT_SOLD"), ...Array(2).fill("DISPUTED"), ...Array(3).fill("EXPIRED"),
  ];
  let reqNo = 24000;
  let offerNo = 1000;
  let payNo = 8000;

  for (const [idx, status] of statusPlan.entries()) {
    const ageHours =
      status === "OPEN" ? between(1, 5) : status === "HAS_OFFERS" ? between(2, 30) : status === "OFFER_SELECTED" ? between(1, 3) : status === "REVEALED" ? between(6, 40) : between(48, 29 * 24);
    const createdAt = new Date(Date.now() - ageHours * 3600_000);
    const citySlug = pick(["riyadh", "riyadh", "jeddah", "dammam"]);
    const city = cityBySlug.get(citySlug)!;
    const make = pick(makeRows);
    const model = pick(make.models);
    const year = between(Math.max(model.yearFrom, 2012), model.yearTo);
    const customer = idx === 0 || idx === 7 || idx === 24 ? customers[0] : pick(customers.slice(1));
    const chosenParts = [...new Set(Array.from({ length: between(1, 3) }, () => pick(partRows)))];
    reqNo++;
    const request = await db.request.create({
      data: {
        code: `R-${reqNo}`,
        customerId: customer.id,
        cityId: city.id,
        makeId: make.id,
        modelId: model.id,
        year,
        engine: pick(model.engines),
        vin: rand() > 0.6 ? `JTD${token().replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 14)}` : null,
        status: "OPEN",
        createdAt,
        expiresAt: status === "EXPIRED" ? new Date(createdAt.getTime() + 72 * 3600_000) : new Date(Math.max(Date.now() + 24 * 3600_000, createdAt.getTime() + 72 * 3600_000)),
        items: { create: chosenParts.map((p) => ({ partId: p.id, name: p.name, quantity: p.illustration === "spark-plug" ? 4 : between(1, 2) })) },
      },
      include: { items: { include: { part: true } } },
    });
    await db.requestEvent.create({ data: { requestId: request.id, type: "created", message: "تم إنشاء الطلب", actor: "العميل", createdAt } });

    const pool = suppliers.filter((s) => {
      const sc = cityRows.find((c) => c.id === s.cityId)!.slug;
      const coversCity = sc === citySlug || (citySlug === "dammam" && sc === "khobar");
      return coversCity;
    });
    const routedSuppliers = pool.slice(0, 5);
    const routings = [];
    for (const s of routedSuppliers) {
      routings.push(
        await db.requestRouting.create({
          data: { requestId: request.id, supplierId: s.id, token: token(), tokenExpiresAt: request.expiresAt, notifiedAt: new Date(createdAt.getTime() + 60_000) },
        }),
      );
    }
    await db.requestEvent.create({ data: { requestId: request.id, type: "routed", message: `تم توجيه الطلب إلى ${routings.length} موردين`, actor: "النظام", createdAt: new Date(createdAt.getTime() + 60_000) } });
    if (status === "OPEN" || routings.length === 0) continue;

    const offerCount = Math.min(routings.length, between(2, 4));
    const offers = [];
    for (let k = 0; k < offerCount; k++) {
      const r = routings[k];
      offerNo++;
      const lines = request.items.map((it) => {
        const [lo, hi] = priceRange[it.part?.illustration ?? ""] ?? [150, 600];
        const unit = between(lo, hi);
        return { requestItemId: it.id, available: true, condition: pick(["ORIGINAL", "ORIGINAL", "AFTERMARKET", "USED"] as const), quantity: it.quantity, unitPrice: unit, lineTotal: unit * it.quantity };
      });
      const deliveryAvailable = rand() > 0.4;
      const deliveryFee = deliveryAvailable ? pick([0, 15, 25, 35]) : 0;
      const subtotal = lines.reduce((a, l) => a + l.lineTotal, 0);
      const offeredAt = new Date(createdAt.getTime() + between(10, 180) * 60_000);
      const offer = await db.offer.create({
        data: {
          code: `Q-${offerNo}`,
          requestId: request.id,
          supplierId: r.supplierId,
          subtotal,
          deliveryAvailable,
          deliveryFee,
          deliveryDays: deliveryAvailable ? between(0, 2) : null,
          preparationHours: between(1, 24),
          warrantyMonths: pick([0, 1, 3, 3, 6, 12]),
          validUntil: status === "EXPIRED" ? new Date(createdAt.getTime() + 48 * 3600_000) : new Date(Math.max(Date.now() + between(18, 46) * 3600_000, offeredAt.getTime() + 48 * 3600_000)),
          vatRegistered: suppliers.find((s) => s.id === r.supplierId)!.vatRegistered,
          total: round2(subtotal + deliveryFee),
          createdAt: offeredAt,
          items: { create: lines },
        },
      });
      offers.push(offer);
      await db.requestRouting.update({ where: { id: r.id }, data: { status: "OFFERED", viewedAt: offeredAt, respondedAt: offeredAt } });
      await db.requestEvent.create({ data: { requestId: request.id, type: "offer", message: `قدّم مورد العرض ${offer.code} بإجمالي ${offer.total} ر.س`, actor: suppliers.find((s) => s.id === r.supplierId)!.code, createdAt: offeredAt } });
    }
    if (routings[offerCount]) {
      await db.requestRouting.update({ where: { id: routings[offerCount].id }, data: { status: "DECLINED", respondedAt: new Date(createdAt.getTime() + 3600_000), declineReason: "غير متوفر" } });
    }

    if (status === "HAS_OFFERS") {
      await db.request.update({ where: { id: request.id }, data: { status: "HAS_OFFERS" } });
      continue;
    }
    if (status === "EXPIRED") {
      await db.request.update({ where: { id: request.id }, data: { status: "EXPIRED", closedAt: request.expiresAt } });
      await db.offer.updateMany({ where: { requestId: request.id }, data: { status: "EXPIRED" } });
      continue;
    }

    const chosen = offers.reduce((a, b) => (Number(a.total) <= Number(b.total) ? a : b));
    payNo++;
    const selectedAt = new Date(createdAt.getTime() + between(200, 400) * 60_000);
    if (status === "OFFER_SELECTED") {
      await db.offer.update({ where: { id: chosen.id }, data: { status: "SELECTED" } });
      await db.request.update({ where: { id: request.id }, data: { status: "OFFER_SELECTED", selectedOfferId: chosen.id } });
      await db.payment.create({
        data: { reference: `P-${payNo}`, purpose: "OPENING_FEE", amount: 19, provider: "sandbox", customerId: customer.id, requestId: request.id, offerId: chosen.id, expiresAt: new Date(Date.now() + 25 * 60_000) },
      });
      continue;
    }

    const paidAt = selectedAt;
    const payment = await db.payment.create({
      data: {
        reference: `P-${payNo}`, purpose: "OPENING_FEE", status: "PAID", amount: 19, provider: "sandbox", method: pick(["مدى", "مدى", "Visa", "Apple Pay"]),
        customerId: customer.id, requestId: request.id, offerId: chosen.id, expiresAt: paidAt, paidAt, createdAt: paidAt,
      },
    });
    await db.gatewayCharge.create({ data: { paymentId: payment.id, status: "captured", method: payment.method ?? "مدى", createdAt: paidAt } });
    await db.offer.update({ where: { id: chosen.id }, data: { status: "WON" } });
    await db.offer.updateMany({ where: { requestId: request.id, id: { not: chosen.id } }, data: { status: "LOST" } });
    const commissionAmount = round2(Number(chosen.total) * 0.05);
    const closedAt = new Date(paidAt.getTime() + between(20, 60) * 3600_000);
    const base = { requestId: request.id, offerId: chosen.id, supplierId: chosen.supplierId, amount: commissionAmount, baseAmount: chosen.total, rate: 5, createdAt: paidAt };
    await db.requestEvent.create({ data: { requestId: request.id, type: "paid", message: "تم دفع رسوم الفتح 19.00 ر.س وكشف بيانات المورد", actor: "البوابة", createdAt: paidAt } });

    if (status === "REVEALED") {
      await db.request.update({ where: { id: request.id }, data: { status: "REVEALED", selectedOfferId: chosen.id, revealedAt: paidAt } });
      await db.commission.create({ data: { ...base, status: "ACCRUED" } });
    } else if (status === "COMPLETED") {
      const rating = pick([4, 5, 5, 5, 3]);
      await db.request.update({
        where: { id: request.id },
        data: { status: "COMPLETED", selectedOfferId: chosen.id, revealedAt: paidAt, customerAnswer: "YES", supplierAnswer: "YES", customerAnsweredAt: closedAt, supplierAnsweredAt: closedAt, closedAt, rating, ratingComment: pick([null, "تعامل ممتاز وسرعة في التجهيز", "القطعة مطابقة والسعر مناسب", "أنصح بالتعامل معهم"]) },
      });
      await db.supplier.update({ where: { id: chosen.supplierId }, data: { ratingSum: { increment: rating }, ratingCount: { increment: 1 } } });
      const paid = rand() > 0.45;
      await db.commission.create({ data: { ...base, status: paid ? "PAID" : "CONFIRMED", confirmedAt: closedAt, paidAt: paid ? new Date(closedAt.getTime() + 86400_000) : null } });
      await db.requestEvent.create({ data: { requestId: request.id, type: "completed", message: "اتفق الطرفان على إتمام البيع", actor: "النظام", createdAt: closedAt } });
    } else if (status === "NOT_SOLD") {
      await db.request.update({ where: { id: request.id }, data: { status: "NOT_SOLD", selectedOfferId: chosen.id, revealedAt: paidAt, customerAnswer: "NO", supplierAnswer: "NO", closedAt } });
      await db.commission.create({ data: { ...base, status: "CANCELLED", cancelledAt: closedAt } });
      await db.requestEvent.create({ data: { requestId: request.id, type: "not_sold", message: "اتفق الطرفان على عدم إتمام البيع", actor: "النظام", createdAt: closedAt } });
    } else if (status === "DISPUTED") {
      await db.request.update({ where: { id: request.id }, data: { status: "DISPUTED", selectedOfferId: chosen.id, revealedAt: paidAt, customerAnswer: "YES", supplierAnswer: "NO" } });
      await db.commission.create({ data: { ...base, status: "ACCRUED" } });
      await db.dispute.create({ data: { requestId: request.id, reason: "تعارض إجابات العميل والمورد", createdAt: closedAt } });
      await db.requestEvent.create({ data: { requestId: request.id, type: "dispute", message: "فتح نزاع تلقائي: تعارض إجابات العميل والمورد", actor: "النظام", createdAt: closedAt } });
    }
  }

  // مورد قريب من حد المديونية لعرض التنبيهات
  const nearLimit = suppliers[1];
  await db.supplier.update({ where: { id: nearLimit.id }, data: { creditLimit: 450 } });

  await db.counter.createMany({
    data: [
      { key: "request", value: reqNo },
      { key: "offer", value: offerNo },
      { key: "payment", value: payNo },
      { key: "supplier", value: 100 + suppliers.length },
    ],
  });

  // رسائل نموذجية في مركز واتساب
  const someReq = await db.request.findFirst({ where: { status: "HAS_OFFERS" }, include: { customer: true } });
  if (someReq) {
    await db.message.create({ data: { to: someReq.customer.phone, recipientType: "customer", template: "customer_new_offers", body: `وصلتك 3 عروض على طلبك ${someReq.code}. قارن واختر الأنسب.`, provider: "log", status: "SENT", sentAt: new Date(), requestId: someReq.id } });
  }

  await db.auditLog.create({ data: { actorType: "admin", actorId: superAdmin.id, actorName: superAdmin.name, action: "system.seed", entity: "System", details: { note: "تهيئة البيانات الأولية" } } });

  const counts = await Promise.all([db.part.count(), db.supplier.count(), db.request.count(), db.offer.count()]);
  console.log(`✅ تمت التهيئة: ${counts[0]} قطعة، ${counts[1]} مورد، ${counts[2]} طلب، ${counts[3]} عرض`);
  console.log("   دخول الإدارة: admin@wasla.sa / Admin@12345");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());

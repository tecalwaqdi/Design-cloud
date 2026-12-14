"use client";
import { Btn, Card, Field, LField, ListEditor, Text, Toggle, Upload, emptyL, inputCls, uid } from "../ui";
import { Flag, Num } from "./common";
import { allCountries, has, type MeView } from "@/lib/perms";
import { GATEWAY_IDS, type Banner, type Coupon, type CountryShipping, type GatewayId, type ShipMethod, type ShipZone, type ShopCountry, type ShopSettings } from "@/lib/shop/types";

type P = { s: ShopSettings; set: (s: ShopSettings) => void; me: MeView };

const GW: Record<GatewayId, { t: string; d: string; where: string; pub: string; sec: string; hint: string }> = {
  stripe: { t: "Stripe", d: "بطاقات · Apple Pay · Google Pay · Klarna", where: "بريطانيا وأوروبا", pub: "Publishable key (pk_…)", sec: "Secret key (sk_…)", hint: "من لوحة Stripe ← Developers ← API keys" },
  paypal: { t: "PayPal", d: "محفظة PayPal والدفع لاحقاً", where: "بريطانيا ودول كثيرة", pub: "Client ID", sec: "Secret", hint: "من developer.paypal.com ← Apps & Credentials" },
  tap: { t: "Tap Payments", d: "كي نت · بنفت · مدى · بطاقات · Apple Pay", where: "الخليج وعُمان", pub: "Publishable key (pk_…)", sec: "Secret key (sk_…)", hint: "من لوحة تاب ← goSell ← API Credentials" },
  moyasar: { t: "Moyasar ميسّر", d: "مدى · فيزا · ماستر · Apple Pay · STC Pay", where: "السعودية", pub: "Publishable key (pk_…)", sec: "Secret key (sk_…)", hint: "من لوحة ميسّر ← Settings ← API Keys" },
};

function ShippingEditor({ c, u, sym }: { c: ShopCountry; u: (patch: Partial<ShopCountry>) => void; sym: string }) {
  const sh = c.shipping;
  const set = (patch: Partial<CountryShipping>) => u({ shipping: { ...sh, ...patch } });
  return (
    <div className="space-y-4 rounded-xl border border-ice-200 bg-white p-3">
      <p className="text-xs font-bold text-gold-deep">طرق التوصيل ({sym})</p>
      <ListEditor<ShipMethod>
        items={sh.methods}
        onChange={(methods) => set({ methods })}
        make={() => ({ id: `m${uid().slice(0, 4)}`, name: { ar: "توصيل سريع", en: "Express delivery" }, days: { ar: "1–2 أيام عمل", en: "1–2 business days" }, fee: 0, freeOver: 0, enabled: true, pickup: false, address: emptyL() })}
        addLabel="إضافة طريقة توصيل"
        title={(m) => `${m.name.ar}${m.pickup ? " · استلام" : ""} · ${m.fee ? `${m.fee} ${sym}` : "مجاني"}${m.enabled ? "" : " · متوقف"}`}
        render={(m, um) => (
          <>
            <div className="flex flex-wrap gap-5">
              <Toggle checked={m.enabled} onChange={(enabled) => um({ enabled })} label="مفعّلة" />
              <Toggle checked={m.pickup} onChange={(pickup) => um({ pickup })} label="استلام من المكتب (بدون عنوان توصيل)" />
            </div>
            <LField label="الاسم كما يراه العميل" value={m.name} onChange={(name) => um({ name })} />
            <LField label="المدة" value={m.days} onChange={(days) => um({ days })} />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={`الرسوم (${sym})`} hint="0 = مجاني">
                <Num value={m.fee} onChange={(fee) => um({ fee })} />
              </Field>
              <Field label="مجاني للطلبات فوق" hint="0 = بدون">
                <Num value={m.freeOver} onChange={(freeOver) => um({ freeOver })} />
              </Field>
            </div>
            {m.pickup && <LField label="عنوان المكتب وأوقات الاستلام" value={m.address} onChange={(address) => um({ address })} />}
          </>
        )}
      />
      <p className="pt-2 text-xs font-bold text-gold-deep">المناطق (رسوم إضافية حسب المنطقة)</p>
      <ListEditor<ShipZone>
        items={sh.zones}
        onChange={(zones) => set({ zones })}
        make={() => ({ id: `z${uid().slice(0, 4)}`, name: { ar: "منطقة جديدة", en: "New area" }, extra: 0 })}
        addLabel="إضافة منطقة"
        title={(z) => `${z.name.ar}${z.extra ? ` · +${z.extra} ${sym}` : ""}`}
        render={(z, uz) => (
          <>
            <LField label="اسم المنطقة" value={z.name} onChange={(name) => uz({ name })} />
            <Field label={`رسوم إضافية (${sym})`} hint="تُضاف فوق رسوم طريقة التوصيل، حتى لو كان الشحن مجاني">
              <Num value={z.extra} onChange={(extra) => uz({ extra })} />
            </Field>
          </>
        )}
      />
      <p className="text-[0.7rem] text-mist">بدون مناطق = سعر واحد لكل الدولة. العميل يختار منطقته في صفحة الدفع.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="الشحنات الثقيلة: إذا تجاوز وزن الطلب (كجم)" hint="0 = بدون رسوم وزن. وزن كل منتج من صفحة المنتج">
          <Num value={sh.heavyOverKg} onChange={(heavyOverKg) => set({ heavyOverKg })} />
        </Field>
        <Field label={`تُضاف رسوم (${sym})`}>
          <Num value={sh.heavyFee} onChange={(heavyFee) => set({ heavyFee })} />
        </Field>
      </div>
    </div>
  );
}

export function CountriesTab({ s, set, me }: P) {
  const cfg = has(me, "countries.manage");
  const ship = has(me, "shipping.manage");
  const full = cfg && allCountries(me);
  return (
    <Card title="الدول والعملات والشحن" desc="كل دولة متجر مستقل بعملتها وضريبتها وشحنها وطرق الدفع ومخزونها. أي دولة تفعّلها تظهر تلقائياً في صفحة اختيار الدولة.">
      {!full && <p className="rounded-xl bg-ice-100 p-3 text-xs text-navy-soft">تظهر لك الدول المسموحة لك فقط{cfg ? "" : "، وتقدر تعدّل الشحن فقط"}{ship ? "" : "، وتقدر تعدّل إعدادات الدولة فقط"}.</p>}
      <ListEditor<ShopCountry>
        items={s.countries}
        onChange={(countries) => set({ ...s, countries })}
        make={() => ({
          id: uid().slice(0, 2),
          flag: "OM",
          name: { ar: "دولة جديدة", en: "New country" },
          enabled: false,
          currency: "OMR",
          symbol: { ar: "ر.ع", en: "OMR" },
          decimals: 3,
          vat: 5,
          shippingFee: 2,
          freeShippingOver: 25,
          deliveryDays: { ar: "2–4 أيام عمل", en: "2–4 business days" },
          cities: [],
          phoneCode: "+968",
          whatsapp: "",
          payments: { cod: true, bank: true, online: false },
          gateways: [],
          shipping: { methods: [{ id: "std", name: { ar: "توصيل عادي", en: "Standard delivery" }, days: { ar: "2–4 أيام عمل", en: "2–4 business days" }, fee: 2, freeOver: 25, enabled: true, pickup: false, address: emptyL() }], zones: [], heavyOverKg: 0, heavyFee: 0 },
          bank: { name: "", holder: "", iban: "" },
        })}
        addLabel="إضافة دولة"
        fixed={!full}
        title={(c) => (
          <span className="flex items-center gap-2">
            <Flag code={c.flag} className="h-4 w-6" />
            {c.name.ar}
            <span className="font-sans text-xs text-mist">{c.currency}</span>
            {c.enabled ? <span className="text-[0.65rem] text-green-700">● مفعّل</span> : <span className="text-[0.65rem] text-mist">● متوقف</span>}
          </span>
        )}
        render={(c, u) => (
          <>
            {cfg && (
            <>
            <Toggle checked={c.enabled} onChange={(enabled) => u({ enabled })} label="المتجر مفعّل في هذه الدولة" />
            <LField label="اسم الدولة" value={c.name} onChange={(name) => u({ name })} />
            <div className="grid gap-4 md:grid-cols-4">
              <Field label="المعرّف (في الرابط)" hint="مثال: sa">
                <Text ltr value={c.id} onChange={(id) => full && u({ id })} />
              </Field>
              <Field label="رمز العلم" hint="ISO مثل SA">
                <Text ltr value={c.flag} onChange={(flag) => u({ flag: flag.toUpperCase() })} />
              </Field>
              <Field label="رمز العملة" hint="SAR / AED / KWD">
                <Text ltr value={c.currency} onChange={(currency) => u({ currency: currency.toUpperCase() })} />
              </Field>
              <Field label="الخانات العشرية" hint="2 أو 3 (الكويت والبحرين وعُمان 3)">
                <Num value={c.decimals} onChange={(decimals) => u({ decimals })} step="1" min={0} />
              </Field>
            </div>
            <LField label="رمز العملة الظاهر" value={c.symbol} onChange={(symbol) => u({ symbol })} />
            <div className="grid gap-4 md:grid-cols-4">
              <Field label="ضريبة القيمة المضافة %" hint="الأسعار شاملة الضريبة">
                <Num value={c.vat} onChange={(vat) => u({ vat })} />
              </Field>
              <Field label="مفتاح الدولة">
                <Text ltr value={c.phoneCode} onChange={(phoneCode) => u({ phoneCode })} />
              </Field>
            </div>
            <Field label="المدن (اقتراحات في صفحة الدفع)" hint="مدينة في كل سطر">
              <textarea rows={4} className={inputCls} value={c.cities.join("\n")} onChange={(e) => u({ cities: e.target.value.split("\n") })} />
            </Field>
            <Field label="رابط متجر خارجي (اختياري)" hint="مثل متجر سلة. إذا كتبته، يُحوَّل عملاء هذه الدولة إليه بدل المتجر هنا. فارغ = المتجر هنا">
              <Text ltr value={c.externalUrl ?? ""} onChange={(externalUrl) => u({ externalUrl })} />
            </Field>
            <Field label="واتساب خدمة العملاء لهذه الدولة" hint="أرقام فقط مع مفتاح الدولة، مثال 9665xxxxxxxx. فارغ = رقم الموقع الرئيسي">
              <Text ltr value={c.whatsapp} onChange={(whatsapp) => u({ whatsapp })} />
            </Field>
            <div className="rounded-xl border border-ice-200 bg-white p-3">
              <p className="mb-2 text-xs font-bold text-gold-deep">طرق الدفع</p>
              <div className="flex flex-wrap gap-5">
                <Toggle checked={c.payments.cod} onChange={(cod) => u({ payments: { ...c.payments, cod } })} label="الدفع عند الاستلام" />
                <Toggle checked={c.payments.bank} onChange={(bank) => u({ payments: { ...c.payments, bank } })} label="تحويل بنكي" />
              </div>
              <p className="mt-2 text-[0.7rem] text-mist">الدفع الإلكتروني وبواباته لكل دولة من تبويب «بوابات الدفع».</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="اسم البنك">
                <Text value={c.bank.name} onChange={(name) => u({ bank: { ...c.bank, name } })} />
              </Field>
              <Field label="اسم صاحب الحساب">
                <Text value={c.bank.holder} onChange={(holder) => u({ bank: { ...c.bank, holder } })} />
              </Field>
              <Field label="IBAN">
                <Text ltr value={c.bank.iban} onChange={(iban) => u({ bank: { ...c.bank, iban } })} />
              </Field>
            </div>
            </>
            )}
            {ship && <ShippingEditor c={c} u={u} sym={c.symbol.ar || c.currency} />}
          </>
        )}
      />
    </Card>
  );
}

export function CouponsTab({ s, set }: P) {
  return (
    <Card title="أكواد الخصم" desc="نسبة مئوية أو مبلغ ثابت، لكل الدول أو دول محددة، مع حد أدنى وتاريخ انتهاء وعدد استخدامات.">
      <ListEditor<Coupon>
        items={s.coupons}
        onChange={(coupons) => set({ ...s, coupons })}
        make={() => ({ id: uid(), code: "NEW10", type: "percent", value: 10, minSubtotal: 0, countries: [], expiresAt: "", maxUses: 0, used: 0, enabled: true })}
        addLabel="إضافة كود"
        title={(c) => (
          <span className="flex items-center gap-2 font-sans">
            {c.code}
            <span className="font-arabic text-xs font-normal text-mist">
              {c.type === "percent" ? `${c.value}%` : `${c.value} مبلغ ثابت`} · استُخدم {c.used}
              {c.maxUses ? `/${c.maxUses}` : ""}
            </span>
            {!c.enabled && <span className="text-xs text-mist">· متوقف</span>}
          </span>
        )}
        render={(c, u) => (
          <>
            <Toggle checked={c.enabled} onChange={(enabled) => u({ enabled })} label="مفعّل" />
            <div className="grid gap-4 md:grid-cols-4">
              <Field label="الكود">
                <Text ltr value={c.code} onChange={(code) => u({ code: code.toUpperCase().replace(/\s/g, "") })} />
              </Field>
              <Field label="النوع">
                <select className={inputCls} value={c.type} onChange={(e) => u({ type: e.target.value as Coupon["type"] })}>
                  <option value="percent">نسبة %</option>
                  <option value="fixed">مبلغ ثابت</option>
                </select>
              </Field>
              <Field label="القيمة">
                <Num value={c.value} onChange={(value) => u({ value })} />
              </Field>
              <Field label="حد أدنى للطلب">
                <Num value={c.minSubtotal} onChange={(minSubtotal) => u({ minSubtotal })} />
              </Field>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="ينتهي في" hint="فارغ = بدون انتهاء">
                <input type="date" className={inputCls} value={c.expiresAt} onChange={(e) => u({ expiresAt: e.target.value })} />
              </Field>
              <Field label="أقصى عدد استخدامات" hint="0 = غير محدود">
                <Num value={c.maxUses} onChange={(maxUses) => u({ maxUses })} step="1" />
              </Field>
              <Field label="مرات الاستخدام">
                <Num value={c.used} onChange={(used) => u({ used })} step="1" />
              </Field>
            </div>
            <Field label="الدول" hint="بدون اختيار = كل الدول">
              <div className="flex flex-wrap gap-2">
                {s.countries.map((x) => (
                  <button key={x.id} type="button" onClick={() => u({ countries: c.countries.includes(x.id) ? c.countries.filter((y) => y !== x.id) : [...c.countries, x.id] })} className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${c.countries.includes(x.id) ? "bg-gold text-white ring-gold" : "bg-white text-navy-soft ring-ice-300"}`}>
                    <Flag code={x.flag} className="h-3 w-4" />
                    {x.name.ar}
                  </button>
                ))}
              </div>
            </Field>
          </>
        )}
      />
    </Card>
  );
}

export function AppearanceTab({ s, set }: P) {
  return (
    <>
      <Card title="المتجر">
        <Toggle checked={s.enabled} onChange={(enabled) => set({ ...s, enabled })} label={s.enabled ? "المتجر مفتوح للعملاء" : "المتجر مغلق (يظهر للزوار رسالة «غير متاح»)"} />
        <LField label="اسم المتجر" value={s.name} onChange={(name) => set({ ...s, name })} />
        <LField label="شريط الإعلان العلوي (فارغ = مخفي)" value={s.announcement} onChange={(announcement) => set({ ...s, announcement })} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="تنبيه المخزون المنخفض عند" hint="عدد القطع">
            <Num value={s.lowStock} onChange={(lowStock) => set({ ...s, lowStock })} step="1" />
          </Field>
          <Field label="بريد استقبال إشعارات الطلبات (للمرجع)">
            <Text ltr value={s.orderEmail} onChange={(orderEmail) => set({ ...s, orderEmail })} />
          </Field>
        </div>
      </Card>
      <Card title="بنرات الصفحة الرئيسية" desc="شرائح متحركة تُسحب باليد على الجوال. الرابط داخل المتجر مثل: products أو products?cat=gloves أو p/اسم-المنتج">
        <ListEditor<Banner>
          items={s.banners}
          onChange={(banners) => set({ ...s, banners })}
          make={() => ({ id: uid(), title: emptyL(), sub: emptyL(), cta: { ar: "تسوّق الآن", en: "Shop now" }, href: "products", tone: "gold", enabled: true })}
          addLabel="إضافة بنر"
          title={(b) => `${b.title.ar || "بنر"}${b.enabled ? "" : " · مخفي"}`}
          render={(b, u) => (
            <>
              <Toggle checked={b.enabled} onChange={(enabled) => u({ enabled })} label="ظاهر" />
              <LField label="العنوان" value={b.title} onChange={(title) => u({ title })} />
              <LField label="النص" value={b.sub} onChange={(sub) => u({ sub })} />
              <LField label="نص الزر" value={b.cta} onChange={(cta) => u({ cta })} />
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="الرابط">
                  <Text ltr value={b.href} onChange={(href) => u({ href })} />
                </Field>
                <Field label="لون الخلفية">
                  <select className={inputCls} value={b.tone} onChange={(e) => u({ tone: e.target.value as Banner["tone"] })}>
                    <option value="gold">ذهبي</option>
                    <option value="ice">ثلجي</option>
                    <option value="sky">سماوي</option>
                    <option value="mint">نعناعي</option>
                    <option value="rose">وردي</option>
                  </select>
                </Field>
              </div>
              <Field label="صورة البنر (اختياري)" hint="عرضية 1600×700 تقريباً. بدون صورة يظهر رسم ملوّن متحرك بلون الخلفية.">
                <Upload value={b.imageUrl} onChange={(imageUrl) => u({ imageUrl })} />
              </Field>
            </>
          )}
        />
      </Card>
    </>
  );
}

export function PaymentTab({ s, set }: P) {
  const up = (id: GatewayId, patch: Partial<ShopSettings["gateways"][GatewayId]>) => set({ ...s, gateways: { ...s.gateways, [id]: { ...s.gateways[id], ...patch } } });
  const ready = (id: GatewayId) => {
    const g = s.gateways[id];
    return g.enabled && !!g.secretKey && (id !== "paypal" || !!g.publishableKey);
  };
  const setCountry = (cid: string, patch: Partial<ShopCountry>) => set({ ...s, countries: s.countries.map((c) => (c.id === cid ? { ...c, ...patch } : c)) });
  return (
    <>
      <Card title="بوابات الدفع الإلكتروني" desc="فعّل البوابة، والصق مفاتيحها من حسابك لديها، ثم اختر من الجدول تحت أي بوابة تظهر في أي دولة. المفتاح السري يُحفظ في الخادم فقط ولا يظهر لأي زائر.">
        <div className="grid gap-4 lg:grid-cols-2">
          {GATEWAY_IDS.map((id) => {
            const g = s.gateways[id];
            const m = GW[id];
            return (
              <div key={id} className={`space-y-3 rounded-2xl border-2 bg-white p-4 ${g.enabled ? "border-gold" : "border-ice-200"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-navy">{m.t}</p>
                    <p className="text-[0.7rem] text-mist">{m.d}</p>
                    <p className="text-[0.7rem] text-mist">مناسبة لـ: {m.where}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.65rem] font-bold ${ready(id) ? "bg-emerald-50 text-emerald-800" : "bg-ice-100 text-mist"}`}>
                    {ready(id) ? (g.testMode ? "● مربوطة · تجربة" : "● مربوطة") : "● غير مربوطة"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-5">
                  <Toggle checked={g.enabled} onChange={(enabled) => up(id, { enabled })} label="مفعّلة" />
                  <Toggle checked={g.testMode} onChange={(testMode) => up(id, { testMode })} label="وضع التجربة (مفاتيح test / sandbox)" />
                </div>
                {g.enabled && (
                  <>
                    <Field label={m.pub} hint={m.hint}>
                      <Text ltr value={g.publishableKey} onChange={(publishableKey) => up(id, { publishableKey })} />
                    </Field>
                    <Field label={m.sec} hint="لتغييره امسح النقاط والصق الجديد">
                      <Text ltr type="password" autoComplete="off" value={g.secretKey} onChange={(secretKey) => up(id, { secretKey })} />
                    </Field>
                    <LField label="الاسم كما يراه العميل" value={g.label} onChange={(label) => up(id, { label })} />
                  </>
                )}
              </div>
            );
          })}
        </div>
      </Card>
      <Card title="البوابات حسب الدولة" desc="الدفع الإلكتروني يظهر في الدولة فقط إذا كان مفعّلاً لها وفيه بوابة واحدة على الأقل مربوطة.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-xs text-mist">
              <tr>
                <th className="p-2 text-start">الدولة</th>
                <th className="p-2 text-start">دفع إلكتروني</th>
                {GATEWAY_IDS.map((id) => (
                  <th key={id} className="p-2 text-start">
                    {GW[id].t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.countries.map((c) => (
                <tr key={c.id} className="border-t border-ice-200">
                  <td className="p-2">
                    <span className="flex items-center gap-2 whitespace-nowrap font-semibold text-navy">
                      <Flag code={c.flag} /> {c.name.ar}
                    </span>
                  </td>
                  <td className="p-2">
                    <Toggle checked={c.payments.online} onChange={(online) => setCountry(c.id, { payments: { ...c.payments, online } })} />
                  </td>
                  {GATEWAY_IDS.map((id) => (
                    <td key={id} className="p-2">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[var(--gold)]"
                        checked={c.gateways.includes(id)}
                        onChange={(e) => setCountry(c.id, { gateways: e.target.checked ? [...c.gateways, id] : c.gateways.filter((x) => x !== id) })}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="كيف يعمل؟">
        <ol className="list-decimal space-y-1.5 ps-5 text-sm leading-7 text-navy-soft">
          <li>العميل يختار البوابة في صفحة الدفع ويؤكد الطلب.</li>
          <li>يُنقل لصفحة الدفع الآمنة لدى الشركة (Stripe أو PayPal أو تاب أو ميسّر).</li>
          <li>بعد الدفع يرجع للمتجر، والنظام يسأل الشركة مباشرة هل وصل المبلغ، ثم يصير الطلب «مدفوع» و«مؤكَّد» تلقائياً.</li>
          <li>إذا فشل الدفع أو ألغاه العميل، يظهر له زر «إعادة المحاولة» ويبقى الطلب عندك «بانتظار الدفع».</li>
        </ol>
        <p className="text-xs text-mist">
          رابط العودة إذا طلبته الشركة: <span dir="ltr" className="font-sans">https://mediatrixglobal.com/api/shop/pay/return</span>
        </p>
      </Card>
    </>
  );
}

export function PoliciesTab({ s, set }: P) {
  return (
    <Card title="السياسات" desc="تظهر في صفحة المنتج وصفحة السياسات وأسفل صفحة الدفع.">
      <LField label="سياسة الشحن" area rows={4} value={s.policies.shipping} onChange={(shipping) => set({ ...s, policies: { ...s.policies, shipping } })} />
      <LField label="سياسة الإرجاع والاستبدال" area rows={4} value={s.policies.returns} onChange={(returns) => set({ ...s, policies: { ...s.policies, returns } })} />
      <LField label="الشروط والأحكام" area rows={5} value={s.policies.terms} onChange={(terms) => set({ ...s, policies: { ...s.policies, terms } })} />
    </Card>
  );
}

export function SaveBar({ dirty, busy, onSave }: { dirty: boolean; busy: boolean; onSave: () => void }) {
  return (
    <Btn variant="gold" onClick={onSave} disabled={!dirty || busy}>
      {busy ? "جارٍ الحفظ…" : "حفظ ونشر"}
    </Btn>
  );
}

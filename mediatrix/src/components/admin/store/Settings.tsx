"use client";
import { Btn, Card, Field, LField, ListEditor, Text, Toggle, Upload, emptyL, inputCls, uid } from "../ui";
import { Flag, Num } from "./common";
import type { Banner, Coupon, ShopCountry, ShopSettings } from "@/lib/shop/types";

type P = { s: ShopSettings; set: (s: ShopSettings) => void };

export function CountriesTab({ s, set }: P) {
  return (
    <Card title="الدول والعملات والشحن" desc="كل دولة متجر مستقل بعملتها وضريبتها وشحنها وطرق الدفع. أي دولة جديدة تظهر تلقائياً في صفحة اختيار الدولة.">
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
          bank: { name: "", holder: "", iban: "" },
        })}
        addLabel="إضافة دولة"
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
            <Toggle checked={c.enabled} onChange={(enabled) => u({ enabled })} label="المتجر مفعّل في هذه الدولة" />
            <LField label="اسم الدولة" value={c.name} onChange={(name) => u({ name })} />
            <div className="grid gap-4 md:grid-cols-4">
              <Field label="المعرّف (في الرابط)" hint="مثال: sa">
                <Text ltr value={c.id} onChange={(id) => u({ id })} />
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
              <Field label="رسوم الشحن">
                <Num value={c.shippingFee} onChange={(shippingFee) => u({ shippingFee })} />
              </Field>
              <Field label="شحن مجاني فوق" hint="0 = بدون">
                <Num value={c.freeShippingOver} onChange={(freeShippingOver) => u({ freeShippingOver })} />
              </Field>
              <Field label="مفتاح الدولة">
                <Text ltr value={c.phoneCode} onChange={(phoneCode) => u({ phoneCode })} />
              </Field>
            </div>
            <LField label="مدة التوصيل" value={c.deliveryDays} onChange={(deliveryDays) => u({ deliveryDays })} />
            <Field label="المدن (اقتراحات في صفحة الدفع)" hint="مدينة في كل سطر">
              <textarea rows={4} className={inputCls} value={c.cities.join("\n")} onChange={(e) => u({ cities: e.target.value.split("\n") })} />
            </Field>
            <Field label="واتساب خدمة العملاء لهذه الدولة" hint="أرقام فقط مع مفتاح الدولة، مثال 9665xxxxxxxx. فارغ = رقم الموقع الرئيسي">
              <Text ltr value={c.whatsapp} onChange={(whatsapp) => u({ whatsapp })} />
            </Field>
            <div className="rounded-xl border border-ice-200 bg-white p-3">
              <p className="mb-2 text-xs font-bold text-gold-deep">طرق الدفع</p>
              <div className="flex flex-wrap gap-5">
                <Toggle checked={c.payments.cod} onChange={(cod) => u({ payments: { ...c.payments, cod } })} label="الدفع عند الاستلام" />
                <Toggle checked={c.payments.bank} onChange={(bank) => u({ payments: { ...c.payments, bank } })} label="تحويل بنكي" />
                <Toggle checked={c.payments.online} onChange={(online) => u({ payments: { ...c.payments, online } })} label="دفع إلكتروني" />
              </div>
              <p className="mt-2 text-[0.7rem] text-mist">الدفع الإلكتروني يظهر للعملاء فقط بعد ربط بوابة الدفع من تبويب «بوابة الدفع».</p>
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
  const p = s.payment;
  const up = (patch: Partial<ShopSettings["payment"]>) => set({ ...s, payment: { ...p, ...patch } });
  const ready = p.provider !== "none" && !!p.secretKey;
  return (
    <>
      <Card title="بوابة الدفع الإلكتروني" desc="المتجر جاهز للربط. اختر الشركة، والصق المفاتيح من حسابك لديها، ثم فعّل «دفع إلكتروني» للدول التي تريدها من تبويب «الدول».">
        <div className={`rounded-xl p-3 text-sm font-semibold ${ready ? "bg-emerald-50 text-emerald-800" : "bg-gold-pale/50 text-gold-deep"}`}>
          {ready ? `● البوابة مربوطة (${p.provider === "moyasar" ? "ميسّر" : "تاب"})${p.testMode ? " — وضع التجربة" : ""}` : "● لم تُربط بوابة دفع بعد — العملاء يدفعون عند الاستلام أو بالتحويل البنكي"}
        </div>
        <Field label="شركة الدفع">
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              { k: "none", t: "بدون (لاحقاً)", d: "استلام + تحويل بنكي" },
              { k: "moyasar", t: "Moyasar ميسّر", d: "مدى · فيزا · ماستر · Apple Pay · STC Pay" },
              { k: "tap", t: "Tap Payments", d: "كي نت · بنفت · مدى · بطاقات · Apple Pay" },
            ].map((x) => (
              <button key={x.k} type="button" onClick={() => up({ provider: x.k as ShopSettings["payment"]["provider"] })} className={`rounded-2xl border-2 p-3 text-start transition ${p.provider === x.k ? "border-gold bg-white" : "border-ice-200 bg-white/60"}`}>
                <span className="block font-bold text-navy">{x.t}</span>
                <span className="block text-[0.7rem] text-mist">{x.d}</span>
              </button>
            ))}
          </div>
        </Field>
        {p.provider !== "none" && (
          <>
            <Toggle checked={p.testMode} onChange={(testMode) => up({ testMode })} label="وضع التجربة (استخدم مفاتيح test)" />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="المفتاح العام (Publishable key)" hint={p.provider === "moyasar" ? "pk_test_… أو pk_live_…" : "pk_test_… أو pk_live_…"}>
                <Text ltr value={p.publishableKey} onChange={(publishableKey) => up({ publishableKey })} />
              </Field>
              <Field label="المفتاح السري (Secret key)" hint="يُحفظ في الخادم فقط ولا يظهر للزوار. لتغييره امسح النقاط والصق الجديد.">
                <Text ltr type="password" autoComplete="off" value={p.secretKey} onChange={(secretKey) => up({ secretKey })} />
              </Field>
            </div>
          </>
        )}
        <LField label="اسم طريقة الدفع كما يراها العميل" value={p.label} onChange={(label) => up({ label })} />
      </Card>
      <Card title="كيف يعمل؟">
        <ol className="list-decimal space-y-1.5 ps-5 text-sm leading-7 text-navy-soft">
          <li>العميل يختار «الدفع الإلكتروني» ويؤكد الطلب.</li>
          <li>يُنقل لصفحة الدفع الآمنة لدى الشركة (ميسّر أو تاب).</li>
          <li>بعد الدفع يعود للمتجر، ويتحقق النظام من الشركة مباشرة أن المبلغ وصل، ثم يصبح الطلب «مدفوع» و«مؤكَّد» تلقائياً.</li>
          <li>إذا فشل الدفع يظهر له زر «إعادة المحاولة»، ويبقى الطلب عندك «بانتظار الدفع».</li>
        </ol>
        <p className="text-xs text-mist">رابط العودة الذي قد تطلبه الشركة: <span dir="ltr" className="font-sans">https://mediatrixglobal.com/api/shop/pay/return</span></p>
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

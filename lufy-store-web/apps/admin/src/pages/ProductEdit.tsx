import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, uploadImage } from "../api";
import { mediaSrc } from "../components/ImageUpload";
import { useAuth } from "../auth";
import { ErrorBox, Field, PageHeader, useLoad } from "../components/ui";
import { STATUS, TYPE_LABEL } from "./Products";
import { CodesCard } from "../components/CodesCard";

const EMPTY = {
  type: "digital_code", status: "draft", nameAr: "", nameEn: "", slug: "", shortDescription: "", description: "", sku: "",
  price: 0, compareAtPrice: "" as number | "", cost: "" as number | "", deliveryMode: "automatic", durationDays: "" as number | "",
  maxPerCustomer: "" as number | "", lowStockAt: "" as number | "", images: [] as { url: string; alt?: string }[], tags: [] as string[],
  categoryIds: [] as string[], seoTitle: "", seoDescription: "", sortOrder: 0,
  optionName: "", options: [] as { id?: string; label: string; price: number | ""; compareAtPrice?: number | "" | null }[],
  inputFields: [] as { id?: string; label: string; required: boolean; placeholder?: string }[],
};

const numOrNull = (v: number | "") => (v === "" || v == null ? null : Number(v));

export function ProductEditPage() {
  const { id } = useParams();
  const isNew = id === "new";
  const nav = useNavigate();
  const { can } = useAuth();
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [imgUrl, setImgUrl] = useState("");
  const [upBusy, setUpBusy] = useState("");
  const [upErr, setUpErr] = useState<string | null>(null);
  const cats = useLoad(() => api("/categories"));
  const prod = useLoad(() => (isNew ? Promise.resolve(null) : api(`/products/${id}`)), [id]);

  useEffect(() => {
    if (prod.data) {
      const p = prod.data;
      setF({ ...EMPTY, ...p, sku: p.sku ?? "", compareAtPrice: p.compareAtPrice ?? "", cost: p.cost ?? "", durationDays: p.durationDays ?? "", maxPerCustomer: p.maxPerCustomer ?? "", lowStockAt: p.lowStockAt ?? "" });
    }
  }, [prod.data]);

  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setSaved(false);
    const body = {
      type: f.type, status: f.status, nameAr: f.nameAr, nameEn: f.nameEn, slug: f.slug || undefined,
      shortDescription: f.shortDescription, description: f.description, sku: f.sku || null,
      price: Number(f.price), compareAtPrice: numOrNull(f.compareAtPrice), cost: numOrNull(f.cost),
      deliveryMode: f.deliveryMode, durationDays: numOrNull(f.durationDays), maxPerCustomer: numOrNull(f.maxPerCustomer), lowStockAt: numOrNull(f.lowStockAt),
      images: f.images, tags: f.tags, categoryIds: f.categoryIds, seoTitle: f.seoTitle, seoDescription: f.seoDescription, sortOrder: Number(f.sortOrder),
      optionName: f.optionName,
      options: f.options.filter((o) => o.label.trim()).map((o) => ({ id: o.id, label: o.label.trim(), price: Number(o.price || 0), compareAtPrice: o.compareAtPrice === "" || o.compareAtPrice == null ? null : Number(o.compareAtPrice) })),
      inputFields: f.inputFields.filter((x) => x.label.trim()),
    };
    try {
      if (isNew) {
        const r = await api("/products", { body });
        nav(`/products/${r.id}`, { replace: true });
      } else {
        await api(`/products/${id}`, { method: "PUT", body });
        prod.reload();
      }
      setSaved(true);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  const ro = !can("products.edit");
  const margin = f.cost !== "" && Number(f.price) > 0 ? Math.round(((Number(f.price) - Number(f.cost)) / Number(f.price)) * 100) : null;

  return (
    <form onSubmit={save}>
      <PageHeader title={isNew ? "منتج جديد" : f.nameAr || "تعديل منتج"} actions={<>
        <button type="button" className="btn-ghost" onClick={() => nav("/products")}>رجوع</button>
        {!ro && <button className="btn-primary" disabled={busy}>{busy ? "جارٍ الحفظ…" : "حفظ"}</button>}
      </>} />
      <ErrorBox error={err ?? prod.error} />
      {saved && <div className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">تم الحفظ</div>}
      <fieldset disabled={ro} className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card space-y-4">
            <Field label="اسم المنتج (عربي)"><input className="input" value={f.nameAr} onChange={set("nameAr")} required /></Field>
            <Field label="اسم المنتج (إنجليزي)"><input className="input" dir="ltr" value={f.nameEn} onChange={set("nameEn")} /></Field>
            <Field label="وصف مختصر"><input className="input" value={f.shortDescription} onChange={set("shortDescription")} maxLength={500} /></Field>
            <Field label="الوصف الكامل" hint="يدعم أسطرًا متعددة"><textarea className="input min-h-40" value={f.description} onChange={set("description")} /></Field>
          </div>
          <div className="card space-y-3">
            <div className="label">الصور</div>
            <div className="flex flex-wrap gap-3">
              {f.images.map((im, i) => (
                <div key={im.url + i} className="relative">
                  <img src={mediaSrc(im.url)} className="h-24 w-24 rounded-lg border object-cover" alt="" />
                  <button type="button" className="absolute -end-2 -top-2 h-6 w-6 rounded-full bg-red-600 text-xs text-white" onClick={() => setF({ ...f, images: f.images.filter((_, j) => j !== i) })}>✕</button>
                  {i > 0 && <button type="button" className="absolute bottom-1 start-1 rounded bg-white/90 px-1 text-xs" onClick={() => { const a = [...f.images]; [a[i - 1], a[i]] = [a[i]!, a[i - 1]!]; setF({ ...f, images: a }); }}>→</button>}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className={`btn-primary cursor-pointer ${upBusy || f.images.length >= 20 ? "pointer-events-none opacity-60" : ""}`}>
                {upBusy ? `جارٍ الرفع… ${upBusy}` : "📷 رفع صور من جهازك"}
                <input type="file" accept="image/png,image/jpeg,image/webp" multiple className="hidden" onChange={async (e) => {
                  const files = [...(e.target.files ?? [])].slice(0, 20 - f.images.length);
                  e.target.value = "";
                  if (!files.length) return;
                  setUpErr(null);
                  const added: { url: string }[] = [];
                  for (const [i, file] of files.entries()) {
                    setUpBusy(`${i + 1}/${files.length}`);
                    try { added.push({ url: await uploadImage(file, 1200) }); } catch (x: any) { setUpErr(`${file.name}: ${x.message}`); }
                  }
                  setUpBusy("");
                  if (added.length) setF((cur) => ({ ...cur, images: [...cur.images, ...added] }));
                }} />
              </label>
              <span className="text-xs text-slate-500">أو أضف برابط:</span>
            </div>
            {upErr && <div className="text-xs text-red-600">{upErr}</div>}
            <div className="flex gap-2">
              <input className="input" dir="ltr" placeholder="https://… رابط الصورة" value={imgUrl} onChange={(e) => setImgUrl(e.target.value)} />
              <button type="button" className="btn-ghost" onClick={() => { if (/^https:\/\//.test(imgUrl)) { setF({ ...f, images: [...f.images, { url: imgUrl }] }); setImgUrl(""); } }}>إضافة</button>
            </div>
            <p className="text-xs text-slate-500">تقدر تختار أكثر من صورة مرة وحدة (حتى 20). تُصغَّر تلقائيًا وتُحفظ في متجرك. الصورة الأولى هي الرئيسية، وزر → يقدّم الصورة. لا تنسَ <b>حفظ</b> المنتج بعد الرفع.</p>
          </div>
          <div className="card space-y-3">
            <div className="font-semibold">خيارات المنتج (باقات بأسعار مختلفة)</div>
            <p className="text-xs text-slate-500">مثل «1000 لايك / 5000 لايك». عند إضافة خيارات يصبح سعر المنتج هو أقل سعر بينها.</p>
            <Field label="اسم الخيار"><input className="input" placeholder="اختر العدد المطلوب" value={f.optionName} onChange={set("optionName")} /></Field>
            {f.options.map((o, i) => (
              <div key={i} className="flex gap-2">
                <input className="input" placeholder="اسم الباقة" value={o.label} onChange={(e) => setF({ ...f, options: f.options.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                <input className="input w-28" type="number" step="0.01" min="0" placeholder="السعر" value={o.price} onChange={(e) => setF({ ...f, options: f.options.map((x, j) => (j === i ? { ...x, price: e.target.value === "" ? "" : Number(e.target.value) } : x)) })} />
                <button type="button" className="btn-ghost px-3" onClick={() => setF({ ...f, options: f.options.filter((_, j) => j !== i) })}>✕</button>
              </div>
            ))}
            <button type="button" className="btn-ghost" onClick={() => setF({ ...f, options: [...f.options, { label: "", price: "" }] })}>+ إضافة خيار</button>
          </div>
          <div className="card space-y-3">
            <div className="font-semibold">بيانات يطلبها المنتج من العميل</div>
            <p className="text-xs text-slate-500">مثل «رابط المنشور» أو «اسم المستخدم»، وتظهر في الطلب لتنفيذ الخدمة.</p>
            {f.inputFields.map((x, i) => (
              <div key={i} className="flex items-center gap-2">
                <input className="input" placeholder="اسم الحقل" value={x.label} onChange={(e) => setF({ ...f, inputFields: f.inputFields.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)) })} />
                <label className="flex items-center gap-1 whitespace-nowrap text-xs"><input type="checkbox" checked={x.required} onChange={(e) => setF({ ...f, inputFields: f.inputFields.map((y, j) => (j === i ? { ...y, required: e.target.checked } : y)) })} /> إلزامي</label>
                <button type="button" className="btn-ghost px-3" onClick={() => setF({ ...f, inputFields: f.inputFields.filter((_, j) => j !== i) })}>✕</button>
              </div>
            ))}
            <button type="button" className="btn-ghost" onClick={() => setF({ ...f, inputFields: [...f.inputFields, { label: "", required: true }] })}>+ إضافة حقل</button>
          </div>
          {!isNew && f.deliveryMode === "automatic" && <CodesCard productId={id!} />}
          <div className="card space-y-4">
            <div className="font-semibold">تحسين محركات البحث (SEO)</div>
            <Field label="رابط المنتج" hint="يتغيّر تلقائيًا من الاسم إن تُرك فارغًا. تغييره لاحقًا يُنشئ تحويل 301 من الرابط القديم"><input className="input" dir="ltr" value={f.slug} onChange={set("slug")} /></Field>
            <Field label="عنوان الصفحة"><input className="input" value={f.seoTitle} onChange={set("seoTitle")} maxLength={120} /></Field>
            <Field label="وصف الصفحة"><textarea className="input" value={f.seoDescription} onChange={set("seoDescription")} maxLength={320} /></Field>
          </div>
        </div>
        <div className="space-y-6">
          <div className="card space-y-4">
            <Field label="الحالة"><select className="input" value={f.status} onChange={set("status")}>{Object.entries(STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            <Field label="نوع المنتج"><select className="input" value={f.type} onChange={set("type")}>{Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            <Field label="طريقة التسليم" hint="آلي: يُسلَّم الكود فور تأكيد الدفع. يدوي: يظهر الطلب لك لإدخال بيانات التسليم">
              <select className="input" value={f.deliveryMode} onChange={set("deliveryMode")}>
                <option value="automatic">آلي</option><option value="manual">يدوي</option><option value="none">بدون تسليم رقمي</option>
              </select>
            </Field>
          </div>
          <div className="card space-y-4">
            <Field label="السعر (ر.س)"><input className="input" type="number" step="0.01" min="0" value={f.price} onChange={set("price")} required /></Field>
            <Field label="السعر قبل الخصم"><input className="input" type="number" step="0.01" min="0" value={f.compareAtPrice} onChange={set("compareAtPrice")} /></Field>
            <Field label="التكلفة" hint={margin != null ? `هامش الربح: ${margin}%` : "لحساب صافي الربح في التقارير"}><input className="input" type="number" step="0.01" min="0" value={f.cost} onChange={set("cost")} /></Field>
            <Field label="SKU"><input className="input" dir="ltr" value={f.sku} onChange={set("sku")} /></Field>
          </div>
          <div className="card space-y-4">
            <Field label="مدة الاشتراك (أيام)"><input className="input" type="number" min="1" value={f.durationDays} onChange={set("durationDays")} /></Field>
            <Field label="الحد الأقصى لكل عميل"><input className="input" type="number" min="1" value={f.maxPerCustomer} onChange={set("maxPerCustomer")} /></Field>
            <Field label="تنبيه عند انخفاض المخزون إلى"><input className="input" type="number" min="0" value={f.lowStockAt} onChange={set("lowStockAt")} /></Field>
            <Field label="ترتيب العرض"><input className="input" type="number" value={f.sortOrder} onChange={set("sortOrder")} /></Field>
          </div>
          <div className="card space-y-2">
            <div className="label">الأقسام</div>
            {cats.data?.map((c: any) => (
              <label key={c.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={f.categoryIds.includes(c.id)} onChange={(e) => setF({ ...f, categoryIds: e.target.checked ? [...f.categoryIds, c.id] : f.categoryIds.filter((x) => x !== c.id) })} />
                {c.nameAr}
              </label>
            ))}
            {cats.data?.length === 0 && <p className="text-xs text-slate-500">لا توجد أقسام بعد</p>}
            <Field label="الوسوم (مفصولة بفاصلة)"><input className="input" value={f.tags.join("، ")} onChange={(e) => setF({ ...f, tags: e.target.value.split(/[,،]/).map((t) => t.trim()).filter(Boolean) })} /></Field>
          </div>
        </div>
      </fieldset>
    </form>
  );
}

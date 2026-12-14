"use client";
import { useMemo, useRef, useState } from "react";
import { Icon, iconKeys } from "../../site/Icons";
import { ProductArt } from "../../shop/ProductArt";
import { Btn, Card, Field, LField, ListEditor, Text, Toggle, Upload, emptyL, inputCls, uid } from "../ui";
import { Empty, Flag, Num, moneyAr } from "./common";
import type { Category, CountryPrice, Product, ShopCountry } from "@/lib/shop/types";

const BADGES: { k: Product["badges"][number]; label: string }[] = [
  { k: "new", label: "جديد" },
  { k: "best", label: "الأكثر مبيعاً" },
  { k: "offer", label: "عرض" },
  { k: "cold", label: "مبرّد ❄" },
];

export function newProduct(countries: ShopCountry[], categoryId = ""): Product {
  const now = new Date().toISOString();
  const prices: Record<string, CountryPrice> = {};
  for (const c of countries) prices[c.id] = { price: 0, compareAt: 0, stock: -1, enabled: true };
  return {
    id: `p-${uid()}${uid()}`,
    slug: "",
    sku: `MTX-${Math.floor(2000 + Math.random() * 7000)}`,
    name: emptyL(),
    short: emptyL(),
    desc: emptyL(),
    categoryId,
    brand: "Mediatrix",
    icon: "shieldplus",
    images: [],
    specs: [],
    badges: [],
    unit: emptyL(),
    minQty: 1,
    weightKg: 0.5,
    featured: false,
    status: "draft",
    prices,
    sort: 999,
    createdAt: now,
    updatedAt: now,
  };
}

function Images({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState("");
  async function upload(files: FileList) {
    setErr("");
    const out: string[] = [];
    setBusy(files.length);
    for (const f of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", f);
      const r = await fetch("/api/admin/upload", { method: "POST", body: fd }).catch(() => null);
      const j = await r?.json().catch(() => null);
      if (r?.ok && j?.url) out.push(j.url);
      else setErr(j?.error || "فشل رفع صورة");
      setBusy((b) => b - 1);
    }
    onChange([...value, ...out]);
  }
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const n = [...value];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {value.map((u, i) => (
          <div key={u + i} className="group relative h-28 w-28 overflow-hidden rounded-2xl border border-ice-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="h-full w-full object-contain" />
            {i === 0 && <span className="absolute start-1 top-1 rounded-full bg-gold px-1.5 text-[0.6rem] font-bold text-white">الرئيسية</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-white/90 p-1 opacity-0 transition group-hover:opacity-100">
              <button type="button" className="px-1 text-xs" onClick={() => move(i, -1)}>
                →
              </button>
              <button type="button" className="px-1 text-xs text-red-700" onClick={() => onChange(value.filter((_, k) => k !== i))}>
                حذف
              </button>
              <button type="button" className="px-1 text-xs" onClick={() => move(i, 1)}>
                ←
              </button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => ref.current?.click()} className="flex h-28 w-28 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-gold/40 bg-gold-pale/20 text-xs font-semibold text-gold-deep hover:bg-gold-pale/40">
          <span className="text-2xl">+</span>
          {busy ? `جارٍ الرفع (${busy})` : "رفع صور"}
        </button>
      </div>
      {err && <p className="mt-1 text-xs text-red-700">{err}</p>}
      <p className="mt-2 text-[0.7rem] text-mist">يفضّل صور مربعة بخلفية بيضاء أو شفافة (1200×1200). الصورة الأولى هي الرئيسية، والثانية تظهر عند مرور الماوس. بدون صور يُعرض رسم ذهبي للمنتج.</p>
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && upload(e.target.files).then(() => (e.target.value = ""))} />
    </div>
  );
}

function Editor({ p0, countries, categories, onClose, onSaved, notify, content = true }: { p0: Product; countries: ShopCountry[]; categories: Category[]; onClose: () => void; onSaved: (p: Product) => void; notify: (ok: boolean, m: string) => void; content?: boolean }) {
  const [p, setP] = useState<Product>(() => {
    const prices = { ...p0.prices };
    for (const c of countries) prices[c.id] ??= { price: 0, compareAt: 0, stock: -1, enabled: true };
    return { ...p0, prices };
  });
  const [busy, setBusy] = useState(false);
  const up = (patch: Partial<Product>) => setP((x) => ({ ...x, ...patch }));
  const upPrice = (cid: string, patch: Partial<CountryPrice>) => setP((x) => ({ ...x, prices: { ...x.prices, [cid]: { ...x.prices[cid], ...patch } } }));

  async function save() {
    if (!p.name.ar.trim() && !p.name.en.trim()) return notify(false, "اكتب اسم المنتج");
    setBusy(true);
    const r = await fetch("/api/admin/shop/products", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(p) }).catch(() => null);
    setBusy(false);
    if (!r?.ok) return notify(false, "تعذّر حفظ المنتج");
    onSaved(await r.json());
    notify(true, "تم حفظ المنتج ونشره ✓");
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy/20 backdrop-blur-sm" onClick={onClose}>
      <div className="mx-auto my-6 max-w-4xl rounded-3xl bg-ice-50 p-5 shadow-2xl md:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-navy">{p.name.ar || p.name.en || "منتج جديد"}</h2>
          <div className="flex gap-2">
            <Btn onClick={onClose}>إلغاء</Btn>
            <Btn variant="gold" onClick={save} disabled={busy}>
              {busy ? "جارٍ الحفظ…" : "حفظ ونشر"}
            </Btn>
          </div>
        </div>
        <div className="space-y-5">
          {content && (
          <>
          <Card title="الأساسيات">
            <div className="flex flex-wrap items-center gap-6">
              <Toggle checked={p.status === "active"} onChange={(v) => up({ status: v ? "active" : "draft" })} label={p.status === "active" ? "ظاهر في المتجر" : "مسودة (مخفي)"} />
              <Toggle checked={p.featured} onChange={(featured) => up({ featured })} label="مميّز في الرئيسية" />
            </div>
            <LField label="اسم المنتج" value={p.name} onChange={(name) => up({ name })} />
            <LField label="وصف مختصر (يظهر تحت الاسم)" value={p.short} onChange={(short) => up({ short })} />
            <LField label="الوصف الكامل" value={p.desc} onChange={(desc) => up({ desc })} area rows={4} />
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="القسم">
                <select className={inputCls} value={p.categoryId} onChange={(e) => up({ categoryId: e.target.value })}>
                  <option value="">— بدون —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name.ar}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="رمز المنتج SKU">
                <Text ltr value={p.sku} onChange={(sku) => up({ sku })} />
              </Field>
              <Field label="العلامة التجارية">
                <Text ltr value={p.brand} onChange={(brand) => up({ brand })} />
              </Field>
            </div>
            <LField label="الوحدة / العبوة" value={p.unit} onChange={(unit) => up({ unit })} />
            <div className="grid gap-4 md:grid-cols-4">
              <Field label="أقل كمية للطلب">
                <Num value={p.minQty} onChange={(minQty) => up({ minQty })} step="1" min={1} />
              </Field>
              <Field label="الوزن للشحن (كجم)" hint="للقطعة الواحدة مع التغليف">
                <Num value={p.weightKg ?? 0} onChange={(weightKg) => up({ weightKg })} />
              </Field>
              <Field label="رابط المنتج (slug)" hint="يُولَّد تلقائياً من الاسم الإنجليزي">
                <Text ltr value={p.slug} onChange={(slug) => up({ slug })} />
              </Field>
              <Field label="الشارات">
                <div className="flex flex-wrap gap-1.5">
                  {BADGES.map((b) => (
                    <button key={b.k} type="button" onClick={() => up({ badges: p.badges.includes(b.k) ? p.badges.filter((x) => x !== b.k) : [...p.badges, b.k] })} className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${p.badges.includes(b.k) ? "bg-gold text-white ring-gold" : "bg-white text-navy-soft ring-ice-300"}`}>
                      {b.label}
                    </button>
                  ))}
                </div>
              </Field>
            </div>
          </Card>

          <Card title="الصور">
            <Images value={p.images} onChange={(images) => up({ images })} />
            <Field label="الرسم البديل (عند عدم وجود صور)">
              <div className="flex flex-wrap items-center gap-2">
                <ProductArt icon={p.icon} seed={p.id} cat={p.categoryId} size="sm" className="h-16 w-16 rounded-xl" />
                {iconKeys.map((k) => (
                  <button key={k} type="button" onClick={() => up({ icon: k })} className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${p.icon === k ? "bg-gold text-white ring-gold" : "bg-white text-gold-deep ring-ice-300"}`}>
                    <Icon name={k} className="h-5 w-5" />
                  </button>
                ))}
              </div>
            </Field>
          </Card>

          </>
          )}
          <Card title="الأسعار والمخزون حسب الدولة" desc="الأسعار شاملة الضريبة. المخزون: اكتب -1 لكمية غير محدودة. «السعر قبل الخصم» يُظهر شطب السعر ونسبة الخصم.">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="text-xs text-mist">
                  <tr>
                    <th className="p-2 text-start">الدولة</th>
                    <th className="p-2 text-start">السعر</th>
                    <th className="p-2 text-start">السعر قبل الخصم</th>
                    <th className="p-2 text-start">المخزون</th>
                    <th className="p-2 text-start">متاح</th>
                  </tr>
                </thead>
                <tbody>
                  {countries.map((c) => {
                    const x = p.prices[c.id];
                    return (
                      <tr key={c.id} className="border-t border-ice-200">
                        <td className="p-2">
                          <span className="flex items-center gap-2 whitespace-nowrap font-semibold text-navy">
                            <Flag code={c.flag} /> {c.name.ar} <span className="text-xs text-mist">{c.currency}</span>
                          </span>
                        </td>
                        <td className="p-2"><Num value={x.price} onChange={(price) => upPrice(c.id, { price })} /></td>
                        <td className="p-2"><Num value={x.compareAt} onChange={(compareAt) => upPrice(c.id, { compareAt })} /></td>
                        <td className="p-2"><Num value={x.stock} onChange={(stock) => upPrice(c.id, { stock })} step="1" /></td>
                        <td className="p-2"><Toggle checked={x.enabled} onChange={(enabled) => upPrice(c.id, { enabled })} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {content && (
          <Card title="المواصفات">
            <ListEditor
              items={p.specs.map((s, i) => ({ ...s, id: String(i) }))}
              onChange={(items) => up({ specs: items.map(({ k, v }) => ({ k, v })) })}
              make={() => ({ id: uid(), k: emptyL(), v: emptyL() })}
              addLabel="إضافة مواصفة"
              title={(s) => s.k.ar || s.k.en || "مواصفة"}
              render={(s, u) => (
                <>
                  <LField label="الخاصية" value={s.k} onChange={(k) => u({ k })} />
                  <LField label="القيمة" value={s.v} onChange={(v) => u({ v })} />
                </>
              )}
            />
          </Card>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProductsTab({ products, setProducts, categories, countries, lowStock, notify, content = true, canDelete = true }: { products: Product[]; setProducts: (p: Product[]) => void; categories: Category[]; countries: ShopCountry[]; lowStock: number; notify: (ok: boolean, m: string) => void; content?: boolean; canDelete?: boolean }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [edit, setEdit] = useState<Product | null>(null);
  const main = countries[0];
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return products.filter((p) => (!cat || p.categoryId === cat) && (!s || [p.name.ar, p.name.en, p.sku].some((v) => v.toLowerCase().includes(s))));
  }, [products, q, cat]);

  async function remove(p: Product) {
    if (!confirm(`حذف «${p.name.ar || p.name.en}»؟ (تُحفظ نسخة احتياطية)`)) return;
    const r = await fetch(`/api/admin/shop/products?id=${p.id}`, { method: "DELETE" }).catch(() => null);
    if (!r?.ok) return notify(false, "تعذّر الحذف");
    setProducts(products.filter((x) => x.id !== p.id));
    notify(true, "تم حذف المنتج");
  }
  async function quick(p: Product, patch: Partial<Product>) {
    const n = { ...p, ...patch };
    const r = await fetch("/api/admin/shop/products", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(n) }).catch(() => null);
    if (!r?.ok) return notify(false, "تعذّر الحفظ");
    const saved = await r.json();
    setProducts(products.map((x) => (x.id === p.id ? saved : x)));
  }

  return (
    <>
      <Card
        title="المنتجات"
        desc={`${products.length} منتج · ${products.filter((p) => p.status === "active").length} ظاهر`}
        actions={
          content ? (
            <Btn variant="gold" onClick={() => setEdit(newProduct(countries, cat || categories[0]?.id))}>
              + منتج جديد
            </Btn>
          ) : undefined
        }
      >
        <div className="grid gap-2 md:grid-cols-[1fr_220px]">
          <input className={inputCls} placeholder="بحث بالاسم أو SKU…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">كل الأقسام</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name.ar}
              </option>
            ))}
          </select>
        </div>
        {list.length === 0 ? (
          <Empty text="لا توجد منتجات." />
        ) : (
          <div className="grid gap-3">
            {list.map((p) => {
              const x = main && p.prices[main.id];
              const low = countries.filter((c) => {
                const y = p.prices[c.id];
                return y && y.enabled && y.stock >= 0 && y.stock <= lowStock;
              });
              return (
                <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-ice-200 bg-white p-3">
                  {p.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.images[0]} alt="" className="h-16 w-16 rounded-xl object-contain ring-1 ring-ice-200" />
                  ) : (
                    <ProductArt icon={p.icon} seed={p.id} cat={p.categoryId} size="sm" className="h-16 w-16 rounded-xl" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-navy">{p.name.ar || p.name.en}</p>
                    <p className="text-xs text-mist">
                      {p.sku} · {categories.find((c) => c.id === p.categoryId)?.name.ar || "بدون قسم"}
                      {x && ` · ${moneyAr(x.price, main)}`}
                    </p>
                    {low.length > 0 && <p className="mt-0.5 text-[0.7rem] font-semibold text-amber-700">⚠ مخزون منخفض في: {low.map((c) => c.name.ar).join("، ")}</p>}
                  </div>
                  {content && <Toggle checked={p.status === "active"} onChange={(v) => quick(p, { status: v ? "active" : "draft" })} label={p.status === "active" ? "ظاهر" : "مسودة"} />}
                  <Btn onClick={() => setEdit(p)}>{content ? "تعديل" : "الأسعار والمخزون"}</Btn>
                  {content && (
                  <Btn
                    onClick={() =>
                      setEdit({ ...structuredClone(p), id: `p-${uid()}${uid()}`, slug: "", sku: `${p.sku}-C`, status: "draft", name: { ar: `${p.name.ar} (نسخة)`, en: `${p.name.en} (copy)` }, createdAt: "" })
                    }
                  >
                    نسخ
                  </Btn>
                  )}
                  {canDelete && (
                  <Btn variant="danger" onClick={() => remove(p)}>
                    حذف
                  </Btn>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
      {edit && (
        <Editor
          p0={edit}
          content={content}
          countries={countries}
          categories={categories}
          onClose={() => setEdit(null)}
          notify={notify}
          onSaved={(saved) => {
            setProducts(products.some((x) => x.id === saved.id) ? products.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...products]);
            setEdit(null);
          }}
        />
      )}
    </>
  );
}

export function CategoriesTab({ categories, setCategories, products, notify }: { categories: Category[]; setCategories: (c: Category[]) => void; products: Product[]; notify: (ok: boolean, m: string) => void }) {
  const [list, setList] = useState(categories);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(list) !== JSON.stringify(categories);
  async function save() {
    setBusy(true);
    const r = await fetch("/api/admin/shop/categories", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(list) }).catch(() => null);
    setBusy(false);
    if (!r?.ok) return notify(false, "تعذّر الحفظ");
    const saved = await r.json();
    setCategories(saved);
    setList(saved);
    notify(true, "تم حفظ الأقسام ✓");
  }
  return (
    <Card
      title="الأقسام"
      desc="رتّب الأقسام كما تريد ظهورها في المتجر والقائمة."
      actions={
        <Btn variant="gold" onClick={save} disabled={!dirty || busy}>
          {busy ? "جارٍ الحفظ…" : "حفظ الأقسام"}
        </Btn>
      }
    >
      <ListEditor<Category>
        items={list}
        onChange={setList}
        make={(): Category => ({ id: `c-${uid()}`, slug: "", name: { ar: "قسم جديد", en: "New category" }, desc: emptyL(), icon: "shieldplus", enabled: true, sort: list.length + 1 })}
        addLabel="إضافة قسم"
        title={(c) => (
          <span className="flex items-center gap-2">
            <Icon name={c.icon} className="h-5 w-5 text-gold" />
            {c.name.ar}
            <span className="text-xs font-normal text-mist">({products.filter((p) => p.categoryId === c.id).length} منتج)</span>
            {!c.enabled && <span className="text-xs text-mist">· مخفي</span>}
          </span>
        )}
        render={(c, u) => (
          <>
            <Toggle checked={c.enabled} onChange={(enabled) => u({ enabled })} label="ظاهر" />
            <LField label="الاسم" value={c.name} onChange={(name) => u({ name })} />
            <LField label="وصف قصير" value={c.desc} onChange={(desc) => u({ desc })} />
            <Field label="الرابط (slug)">
              <Text ltr value={c.slug} onChange={(slug) => u({ slug })} />
            </Field>
            <Field label="الأيقونة">
              <div className="flex flex-wrap gap-2">
                {iconKeys.map((k) => (
                  <button key={k} type="button" onClick={() => u({ icon: k })} className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${c.icon === k ? "bg-gold text-white ring-gold" : "bg-white text-gold-deep ring-ice-300"}`}>
                    <Icon name={k} className="h-5 w-5" />
                  </button>
                ))}
              </div>
            </Field>
            <Field label="صورة القسم (اختياري)">
              <Upload value={c.imageUrl} onChange={(imageUrl) => u({ imageUrl })} />
            </Field>
          </>
        )}
      />
    </Card>
  );
}

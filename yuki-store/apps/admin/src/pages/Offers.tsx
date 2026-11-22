import { useMemo, useState, type FormEvent } from "react";
import { api, fmtDate, fmtSar } from "../api";
import { ErrorBox, Field, Modal, PageHeader, useLoad } from "../components/ui";

type Kind = "sale" | "qty" | "cart";
type Offer = {
  id: string; name: string; kind: Kind; discountType: "percent" | "fixed"; value: number; minQty: number | null; minSubtotal: number | null; maxDiscount: number | null;
  productIds: string[]; categoryIds: string[]; groupIds: string[]; startsAt: number | null; endsAt: number | null; stackWithCoupon: boolean; badge: string; label: string; isActive: boolean;
  state: "live" | "scheduled" | "ended" | "paused"; orders: number; discountGiven: number; revenue: number;
};

const KINDS: Record<Kind, { title: string; desc: string; icon: string; example: string }> = {
  sale: { title: "تخفيض على منتجات", desc: "خصم مباشر على منتجات أو أقسام محددة لفترة", icon: "🏷️", example: "مثال: خصم 15% على اشتراكات هولك طوال الأسبوع" },
  qty: { title: "اشترِ أكثر ووفّر", desc: "خصم عندما يشتري العميل كمية معيّنة أو أكثر", icon: "🛍️", example: "مثال: اشترِ 2 أو أكثر وخذ خصم 10%" },
  cart: { title: "خصم على السلة", desc: "خصم عندما تتجاوز السلة مبلغًا معيّنًا", icon: "🧺", example: "مثال: خصم 20 ر.س للطلبات فوق 200 ر.س" },
};
const STATE: Record<Offer["state"], [string, string]> = {
  live: ["فعّال الآن", "bg-emerald-50 text-emerald-700"],
  scheduled: ["مجدول", "bg-sky-50 text-sky-700"],
  ended: ["منتهي", "bg-slate-100 text-slate-500"],
  paused: ["موقوف", "bg-amber-50 text-amber-700"],
};

const EMPTY = { id: "", name: "", kind: "sale" as Kind, discountType: "percent" as "percent" | "fixed", value: 10 as number | "", minQty: 2 as number | "", minSubtotal: "" as number | "", maxDiscount: "" as number | "", productIds: [] as string[], categoryIds: [] as string[], groupIds: [] as string[], startsAt: "", endsAt: "", stackWithCoupon: true, badge: "", isActive: true };
const num = (v: number | "") => (v === "" ? null : Number(v));
const toLocal = (ms: number | null) => (ms ? new Date(ms - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "");

function preview(e: typeof EMPTY) {
  const v = e.discountType === "percent" ? `${e.value || 0}%` : `${e.value || 0} ر.س`;
  if (e.badge.trim()) return e.badge.trim();
  if (e.kind === "sale") return `خصم ${v}`;
  if (e.kind === "qty") return `اشترِ ${e.minQty || 2} ووفّر ${v}`;
  return `خصم ${v} للطلبات فوق ${e.minSubtotal || 0} ر.س`;
}

export function OffersPage() {
  const { data, error, reload } = useLoad<Offer[]>(() => api("/offers"));
  const cats = useLoad<any[]>(() => api("/categories"));
  const prods = useLoad<{ items: any[] }>(() => api("/products?perPage=100&status=active"));
  const groups = useLoad<any[]>(() => api("/customer-groups"));
  const [edit, setEdit] = useState<typeof EMPTY | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pq, setPq] = useState("");
  const set = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => edit && setEdit({ ...edit, [k]: v });

  const open = (o?: Offer) => {
    setErr(null);
    setPq("");
    setEdit(o ? { ...EMPTY, ...o, minQty: o.minQty ?? 2, minSubtotal: o.minSubtotal ?? "", maxDiscount: o.maxDiscount ?? "", startsAt: toLocal(o.startsAt), endsAt: toLocal(o.endsAt) } : { ...EMPTY });
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    setErr(null);
    const body = {
      name: edit.name, kind: edit.kind, discountType: edit.discountType, value: Number(edit.value),
      minQty: edit.kind === "qty" ? num(edit.minQty) : null, minSubtotal: edit.kind === "cart" ? num(edit.minSubtotal) : null, maxDiscount: num(edit.maxDiscount),
      productIds: edit.productIds, categoryIds: edit.categoryIds, groupIds: edit.groupIds,
      startsAt: edit.startsAt ? new Date(edit.startsAt).getTime() : null, endsAt: edit.endsAt ? new Date(edit.endsAt).getTime() : null,
      stackWithCoupon: edit.stackWithCoupon, badge: edit.badge, isActive: edit.isActive,
    };
    try {
      if (edit.id) await api(`/offers/${edit.id}`, { method: "PUT", body });
      else await api("/offers", { body });
      setEdit(null);
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const toggle = async (o: Offer) => {
    await api(`/offers/${o.id}`, { method: "PUT", body: { ...o, isActive: !o.isActive } });
    reload();
  };
  const remove = async (o: Offer) => {
    if (!confirm(`حذف العرض «${o.name}»؟ تبقى الطلبات السابقة محفوظة باسمه.`)) return;
    await api(`/offers/${o.id}`, { method: "DELETE" });
    reload();
  };

  const scopeText = (o: { productIds: string[]; categoryIds: string[] }) => {
    if (!o.productIds.length && !o.categoryIds.length) return "كل المنتجات";
    const c = o.categoryIds.map((id) => cats.data?.find((x) => x.id === id)?.nameAr).filter(Boolean);
    const p = o.productIds.length ? [`${o.productIds.length} منتج`] : [];
    return [...c, ...p].join("، ");
  };
  const filtered = useMemo(() => (prods.data?.items ?? []).filter((p) => !pq || p.nameAr.includes(pq)), [prods.data, pq]);
  const live = data?.filter((o) => o.state === "live").length ?? 0;

  return (
    <>
      <PageHeader title="العروض التلقائية" subtitle="خصومات تُطبَّق تلقائيًا في السلة بدون كود" actions={<button className="btn-primary" onClick={() => open()}>+ عرض جديد</button>} />
      <ErrorBox error={error} />
      <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-600">
        يُطبَّق <b>أفضل عرض واحد</b> للعميل تلقائيًا، ويظهر في السلة باسمه. المنتجات المشمولة تظهر عليها شارة خضراء في المتجر.
        يمكن جمع العرض مع كود الخصم إلا إذا منعت ذلك في إعدادات العرض.
        {data && <> حاليًا: <b>{live}</b> عرض فعّال.</>}
      </div>
      {!data ? (
        <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
      ) : data.length === 0 ? (
        <div className="grid gap-4 md:grid-cols-3">
          {(Object.keys(KINDS) as Kind[]).map((k) => (
            <button key={k} type="button" onClick={() => { open(); setEdit({ ...EMPTY, kind: k }); }} className="card text-right transition hover:border-brand-500 hover:shadow">
              <div className="text-3xl">{KINDS[k].icon}</div>
              <div className="mt-2 font-semibold">{KINDS[k].title}</div>
              <div className="mt-1 text-sm text-slate-500">{KINDS[k].desc}</div>
              <div className="mt-3 text-xs text-slate-400">{KINDS[k].example}</div>
            </button>
          ))}
        </div>
      ) : (
        <div className="grid gap-3">
          {data.map((o) => (
            <div key={o.id} className="card flex flex-wrap items-center gap-4">
              <div className="text-3xl">{KINDS[o.kind].icon}</div>
              <div className="min-w-48 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <b>{o.name}</b>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${STATE[o.state][1]}`}>{STATE[o.state][0]}</span>
                  <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs text-white">{o.label}</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {KINDS[o.kind].title} · {scopeText(o)}{o.groupIds?.length > 0 && <> · 👑 خاص بـ {o.groupIds.map((g) => groups.data?.find((x) => x.id === g)?.name).filter(Boolean).join("، ") || "مجموعة محذوفة"}</>}{!o.stackWithCoupon && " · لا يُجمع مع الكوبونات"}
                  {(o.startsAt || o.endsAt) && <> · {o.startsAt ? `من ${fmtDate(o.startsAt)}` : ""} {o.endsAt ? `حتى ${fmtDate(o.endsAt)}` : ""}</>}
                </div>
              </div>
              <div className="flex gap-6 text-center text-xs text-slate-500">
                <div><b className="block text-base text-slate-900">{o.orders}</b>طلب</div>
                <div><b className="block text-base text-slate-900">{fmtSar(o.revenue)}</b>مبيعات</div>
                <div><b className="block text-base text-slate-900">{fmtSar(o.discountGiven)}</b>خصومات</div>
              </div>
              <div className="flex gap-2">
                <button className="btn-ghost" onClick={() => toggle(o)}>{o.isActive ? "إيقاف" : "تشغيل"}</button>
                <button className="btn-ghost" onClick={() => open(o)}>تعديل</button>
                <button className="btn-ghost text-red-600" onClick={() => remove(o)}>حذف</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "تعديل عرض" : "عرض جديد"}>
        {edit && (
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(KINDS) as Kind[]).map((k) => (
                <button key={k} type="button" onClick={() => set("kind", k)} className={`rounded-lg border p-2 text-center text-xs ${edit.kind === k ? "border-brand-600 bg-brand-50 font-semibold" : "border-slate-200"}`}>
                  <div className="text-xl">{KINDS[k].icon}</div>{KINDS[k].title}
                </button>
              ))}
            </div>
            <Field label="اسم العرض (يظهر للعميل في السلة)"><input className="input" required value={edit.name} onChange={(e) => set("name", e.target.value)} placeholder="مثل: عروض نهاية الأسبوع" /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="نوع الخصم">
                <select className="input" value={edit.discountType} onChange={(e) => set("discountType", e.target.value as "percent" | "fixed")}>
                  <option value="percent">نسبة مئوية %</option>
                  <option value="fixed">{edit.kind === "sale" ? "مبلغ ثابت لكل قطعة (ر.س)" : "مبلغ ثابت (ر.س)"}</option>
                </select>
              </Field>
              <Field label={edit.discountType === "percent" ? "النسبة %" : "المبلغ ر.س"}><input className="input" type="number" min="0.01" step="0.01" required value={edit.value} onChange={(e) => set("value", e.target.value === "" ? "" : Number(e.target.value))} /></Field>
              {edit.kind === "qty" && <Field label="أقل كمية لتفعيل العرض"><input className="input" type="number" min="2" required value={edit.minQty} onChange={(e) => set("minQty", e.target.value === "" ? "" : Number(e.target.value))} /></Field>}
              {edit.kind === "cart" && <Field label="الحد الأدنى للسلة ر.س"><input className="input" type="number" min="1" required value={edit.minSubtotal} onChange={(e) => set("minSubtotal", e.target.value === "" ? "" : Number(e.target.value))} /></Field>}
              {edit.discountType === "percent" && <Field label="أقصى مبلغ خصم ر.س (اختياري)"><input className="input" type="number" min="1" value={edit.maxDiscount} onChange={(e) => set("maxDiscount", e.target.value === "" ? "" : Number(e.target.value))} /></Field>}
            </div>

            <div className="rounded-lg border p-3">
              <div className="mb-2 text-sm font-medium">يشمل <span className="font-normal text-slate-500">(اتركها فارغة لتشمل كل المنتجات)</span></div>
              <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                {cats.data?.map((c) => (
                  <label key={c.id} className="flex items-center gap-1 text-sm"><input type="checkbox" checked={edit.categoryIds.includes(c.id)} onChange={(e) => set("categoryIds", e.target.checked ? [...edit.categoryIds, c.id] : edit.categoryIds.filter((x) => x !== c.id))} />{c.parentId ? "↳ " : ""}{c.nameAr}</label>
                ))}
              </div>
              <details>
                <summary className="cursor-pointer text-sm text-brand-600">اختيار منتجات محددة {edit.productIds.length > 0 && `(${edit.productIds.length})`}</summary>
                <input className="input mt-2" placeholder="ابحث عن منتج…" value={pq} onChange={(e) => setPq(e.target.value)} />
                <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">
                  {filtered.map((p) => (
                    <label key={p.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.productIds.includes(p.id)} onChange={(e) => set("productIds", e.target.checked ? [...edit.productIds, p.id] : edit.productIds.filter((x) => x !== p.id))} />{p.nameAr}</label>
                  ))}
                </div>
              </details>
            </div>

            {(groups.data?.length ?? 0) > 0 && (
              <div className="rounded-lg border p-3">
                <div className="mb-2 text-sm font-medium">لمن العرض؟ <span className="font-normal text-slate-500">(اتركها فارغة ليكون لكل العملاء)</span></div>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {groups.data!.map((g) => (
                    <label key={g.id} className="flex items-center gap-1 text-sm"><input type="checkbox" checked={edit.groupIds.includes(g.id)} onChange={(e) => set("groupIds", e.target.checked ? [...edit.groupIds, g.id] : edit.groupIds.filter((x) => x !== g.id))} />{g.name}</label>
                  ))}
                </div>
                {edit.groupIds.length > 0 && <p className="mt-2 text-xs text-slate-500">العرض الخاص لا تظهر شارته للعامة، ويُطبَّق فقط لأعضاء المجموعة في السلة.</p>}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="يبدأ (اختياري)"><input className="input" type="datetime-local" value={edit.startsAt} onChange={(e) => set("startsAt", e.target.value)} /></Field>
              <Field label="ينتهي (اختياري)"><input className="input" type="datetime-local" value={edit.endsAt} onChange={(e) => set("endsAt", e.target.value)} /></Field>
            </div>
            <Field label="نص الشارة في المتجر (اختياري)"><input className="input" maxLength={40} value={edit.badge} onChange={(e) => set("badge", e.target.value)} placeholder={preview({ ...edit, badge: "" })} /></Field>
            <div className="flex items-center gap-2 text-sm"><span className="text-slate-500">معاينة الشارة:</span><span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs text-white">{preview(edit)}</span></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.stackWithCoupon} onChange={(e) => set("stackWithCoupon", e.target.checked)} /> يُجمع مع كوبونات الخصم</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={(e) => set("isActive", e.target.checked)} /> مفعّل</label>
            <ErrorBox error={err} />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setEdit(null)}>إلغاء</button>
              <button className="btn-primary">حفظ العرض</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}

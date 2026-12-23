import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, fmtDate, fmtSar } from "../api";
import { useAuth } from "../auth";
import { ErrorBox, Modal, PageHeader, useLoad } from "../components/ui";
import { ORDER_STATUS } from "./Orders";
import { storeOrigin } from "../components/ImageUpload";
import { CustomerName, WaButton, waNumber } from "../components/Wa";


type Coupon = { id: string; code: string; kind: string; value: number; isActive: boolean };

function reviewWhatsappUrl(o: any, coupon?: Coupon) {
  const link = `${storeOrigin().replace(/\/+$/, "")}/account/orders/${o.number}#review-form`;
  let text = `ممكن تقييم وتعليق على الرابط لاهنت\nالله يعطيك الصحة والعافية 🌟..\n\n${link}`;
  if (coupon) {
    const off = coupon.kind === "percent" ? `${coupon.value}%` : `${coupon.value} ريال`;
    text += `\n\n🎁 وهذا كود خصم ${off} لطلبك الجاي: ${coupon.code}`;
  }
  return `https://wa.me/${waNumber(o.customer?.phone)}?text=${encodeURIComponent(text)}`;
}

/** Owner sends the review link from their own WhatsApp; a coupon is optional, chosen per customer. */
function ReviewWhatsapp({ o, canCoupons }: { o: any; canCoupons: boolean }) {
  const coupons = useLoad<Coupon[]>(() => (canCoupons ? api("/coupons").catch(() => []) : Promise.resolve([])));
  const [cid, setCid] = useState("");
  const active = (coupons.data ?? []).filter((c) => c.isActive);
  const coupon = active.find((c) => c.id === cid);
  return (
    <div className="space-y-2 border-t pt-2">
      {active.length > 0 && (
        <label className="block text-xs text-slate-500">
          كوبون مع الرسالة (اختياري)
          <select className="input mt-1" value={cid} onChange={(e) => setCid(e.target.value)}>
            <option value="">بدون كوبون</option>
            {active.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.kind === "percent" ? `${c.value}%` : `${c.value} ر.س`}</option>)}
          </select>
        </label>
      )}
      <a className="btn-ghost w-full justify-center" target="_blank" rel="noopener noreferrer" href={reviewWhatsappUrl(o, coupon)}>💬 إرسال رابط التقييم عبر واتساب{coupon ? " + الكوبون" : ""}</a>
    </div>
  );
}

const PAY_STATUS: Record<string, string> = { pending: "بانتظار الدفع", paid: "مدفوع", failed: "فشل", expired: "منتهي", mismatch: "مبلغ غير مطابق — راجع", refunded: "مسترد" };

export function OrderDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { can } = useAuth();
  const { data: o, error, reload } = useLoad(() => api(`/orders/${id}`), [id]);
  const [err, setErr] = useState<string | null>(null);
  const [deliver, setDeliver] = useState<{ unitId: string; name: string; data: string } | null>(null);
  const [revealed, setRevealed] = useState<Record<string, string>>({});

  const act = async (fn: () => Promise<unknown>) => {
    setErr(null);
    try {
      await fn();
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  if (!o) return <ErrorBox error={error} />;
  const st = ORDER_STATUS[o.status];
  const pay = o.payments[0];

  return (
    <>
      <PageHeader title={`طلب #${o.number}`} subtitle={fmtDate(o.createdAt)} actions={<>
        <button className="btn-ghost" onClick={() => nav("/orders")}>رجوع</button>
        {o.invoicePath && <a className="btn-ghost" target="_blank" rel="noopener noreferrer" href={storeOrigin().replace(/\/+$/, "") + o.invoicePath}>🧾 الفاتورة (PDF)</a>}
        {o.invoicePath && o.customer?.phone && (
          <a className="btn-ghost" target="_blank" rel="noopener noreferrer"
            href={`https://wa.me/${waNumber(o.customer.phone)}?text=${encodeURIComponent(`مرحبًا${o.customer?.name ? ` ${o.customer.name}` : ""} 🌟\nهذه فاتورة طلبك رقم #${o.number}:\n${storeOrigin().replace(/\/+$/, "")}${o.invoicePath}`)}`}>
            💬 إرسال الفاتورة واتساب
          </a>
        )}
        {o.status === "pending_payment" && <button className="btn-ghost" onClick={() => act(() => api(`/orders/${o.id}/check-payment`, { body: {} }))}>تحقق من الدفع الآن</button>}
        {o.status === "processing" && can("orders.edit") && <button className="btn-ghost" onClick={() => act(() => api(`/orders/${o.id}/retry-delivery`, { body: {} }))}>إعادة محاولة التسليم الآلي</button>}
        {["pending_payment", "expired"].includes(o.status) && can("orders.edit") && <button className="btn-danger" onClick={() => { const r = prompt("سبب الإلغاء (اختياري)"); if (r !== null) act(() => api(`/orders/${o.id}/cancel`, { body: { reason: r } })); }}>إلغاء الطلب</button>}
        {["paid", "processing", "delivered"].includes(o.status) && can("orders.refund") && <button className="btn-danger" onClick={() => { const r = prompt("نفّذ الاسترداد من لوحة Zero أولًا، ثم اكتب السبب لتسجيله هنا:"); if (r) act(() => api(`/orders/${o.id}/mark-refunded`, { body: { reason: r } })); }}>تسجيل استرداد</button>}
      </>} />
      <ErrorBox error={err ?? error} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card space-y-4">
            <div className="flex items-center justify-between"><h2 className="font-semibold">المنتجات والتسليم</h2><span className={`badge ${st?.[1]}`}>{st?.[0]}</span></div>
            {o.items.map((i: any) => (
              <div key={i.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex justify-between gap-3">
                  <div className="font-medium">{i.name} <span className="text-sm text-slate-500">× {i.qty}</span></div>
                  <div>{fmtSar(i.total)}</div>
                </div>
                {i.optionLabel && <div className="mt-1 text-sm">الخيار: <b>{i.optionLabel}</b></div>}
                {(i.fields ?? []).map((fl: any, k: number) => <div key={k} className="mt-1 rounded bg-amber-50 px-2 py-1 text-sm" dir="auto">{fl.label}: <b className="select-all">{fl.value}</b></div>)}
                <div className="mt-1 text-xs text-slate-500">التسليم: {i.deliveryMode === "automatic" ? "آلي من مخزون الأكواد" : i.deliveryMode === "manual" ? "يدوي" : "بدون"}</div>
                {i.units.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {i.units.map((u: any) => (
                      <div key={u.id} className="flex flex-wrap items-center gap-2 rounded bg-slate-50 px-3 py-2 text-sm">
                        <span className="text-slate-500">#{u.idx + 1}</span>
                        {u.status === "delivered" ? <span className="badge bg-green-100 text-green-700">مُسلَّم {u.source === "stock" ? "(آلي)" : `(${u.deliveredBy})`}</span> : <span className="badge bg-amber-100 text-amber-700">بانتظار التسليم</span>}
                        {revealed[u.id] && <code className="whitespace-pre-wrap rounded bg-white px-2 py-1 text-xs" dir="ltr">{revealed[u.id]}</code>}
                        <span className="ms-auto flex gap-3 text-xs">
                          {u.hasData && can("codes.reveal") && !revealed[u.id] && <button className="text-brand-600" onClick={() => act(async () => { const r = await api(`/orders/${o.id}/units/${u.id}/reveal`, { body: {} }); setRevealed((x) => ({ ...x, [u.id]: r.data })); })}>عرض البيانات</button>}
                          {can("orders.edit") && ["paid", "processing", "delivered"].includes(o.status) && <button className="text-brand-600" onClick={() => setDeliver({ unitId: u.id, name: i.name, data: "" })}>{u.status === "delivered" ? "تعديل التسليم" : "تسليم يدوي"}</button>}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div className="flex justify-between border-t pt-3 font-bold"><span>الإجمالي</span><span>{fmtSar(o.total)}</span></div>
            {o.vat > 0 && <div className="text-xs text-slate-500">يشمل ضريبة {fmtSar(o.vat)}</div>}
          </div>
          <div className="card">
            <h2 className="mb-3 font-semibold">سجل الطلب</h2>
            <ol className="space-y-2 border-s-2 border-slate-200 ps-4 text-sm">
              {o.events.map((e: any) => (
                <li key={e.id}><span className="text-slate-400">{fmtDate(e.createdAt)}</span> — {e.message} {e.actorName && <span className="text-xs text-slate-500">({e.actorName})</span>}</li>
              ))}
            </ol>
          </div>
        </div>
        <div className="space-y-6">
          <div className="card space-y-2 text-sm">
            <h2 className="font-semibold">العميل</h2>
            <div><CustomerName id={o.customer?.id} name={o.customer?.name} editable={can("customers.edit")} onSaved={reload} /></div>
            <div className="flex items-center justify-between gap-2"><WaButton phone={o.customer?.phone} label="مراسلة واتساب" /><span dir="ltr">{o.customer?.phone}</span></div>
            {o.status === "delivered" && o.customer?.phone && <ReviewWhatsapp o={o} canCoupons={can("marketing.edit")} />}
            {o.customerNote && <div className="rounded bg-amber-50 p-2">ملاحظة العميل: {o.customerNote}</div>}
          </div>
          {pay && (
            <div className="card space-y-1 text-sm">
              <h2 className="mb-2 font-semibold">الدفع</h2>
              <div>البوابة: {pay.provider === "ngenius" ? "N-Genius (Network International)" : pay.provider === "zero" ? "Zero (00pays)" : "تجريبية"}</div>
              <div>الحالة: <b>{PAY_STATUS[pay.status] ?? pay.status}</b></div>
              <div>المبلغ: {fmtSar(pay.amount)}</div>
              {pay.method && <div>الوسيلة: {payMethodLabel(pay.method)}</div>}
              {pay.fee != null && <div>رسوم البوابة: {fmtSar(pay.fee)} · الصافي: {fmtSar(pay.amount - pay.fee)}</div>}
              {pay.ref && <div className="text-xs text-slate-500" dir="ltr">ref: {pay.ref}</div>}
              <div className="text-xs text-slate-500">عدد مرات التحقق: {pay.checks} · آخر تحقق: {fmtDate(pay.lastCheckedAt)}</div>
            </div>
          )}
          <div className="card text-sm">
            <h2 className="mb-2 font-semibold">ملاحظة داخلية</h2>
            <textarea className="input" defaultValue={o.internalNote ?? ""} onBlur={(e) => act(() => api(`/orders/${o.id}/note`, { body: { note: e.target.value } }))} />
          </div>
        </div>
      </div>
      <Modal open={!!deliver} onClose={() => setDeliver(null)} title={`تسليم: ${deliver?.name ?? ""}`}>
        {deliver && (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); act(async () => { await api(`/orders/${o.id}/units/${deliver.unitId}/deliver`, { body: { data: deliver.data } }); setDeliver(null); }); }}>
            <p className="text-sm text-slate-500">اكتب بيانات التسليم (كود، حساب، رابط تفعيل…). تُشفَّر وتظهر للعميل في صفحة طلبه.</p>
            <textarea className="input min-h-32" dir="ltr" value={deliver.data} onChange={(e) => setDeliver({ ...deliver, data: e.target.value })} required />
            <div className="flex justify-end"><button className="btn-primary">تأكيد التسليم</button></div>
          </form>
        )}
      </Modal>
    </>
  );
}

function payMethodLabel(m: string) {
  const v = m.toLowerCase();
  const wallet = v.includes("apple") ? "Apple Pay" : v.includes("samsung") ? "Samsung Pay" : v.includes("google") ? "Google Pay" : "";
  const card = v.includes("mada") ? "مدى" : v.includes("visa") ? "فيزا" : v.includes("master") ? "ماستركارد" : v.includes("amex") ? "أمريكان إكسبريس" : "";
  return [wallet, card].filter(Boolean).join(" — ") || m;
}

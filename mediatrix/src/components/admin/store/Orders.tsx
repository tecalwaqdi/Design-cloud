"use client";
import { useMemo, useState } from "react";
import { Btn, Card, Field, inputCls } from "../ui";
import { Empty, Flag, METHOD, PAY, Pill, STATUS, fmtDate, moneyAr } from "./common";
import type { Order, OrderStatus, PaymentStatus, ShopCountry } from "@/lib/shop/types";

export function OrdersTab({ orders, setOrders, countries, notify, canManage = true, canDelete = true }: { orders: Order[]; setOrders: (o: Order[]) => void; countries: ShopCountry[]; notify: (ok: boolean, msg: string) => void; canManage?: boolean; canDelete?: boolean }) {
  const [q, setQ] = useState("");
  const [cc, setCc] = useState("");
  const [stt, setStt] = useState<"" | OrderStatus>("");
  const [open, setOpen] = useState<string | null>(null);
  const byC = (id: string) => countries.find((c) => c.id === id);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return orders.filter(
      (o) => (!cc || o.country === cc) && (!stt || o.status === stt) && (!s || [o.number, o.customer.name, o.customer.phone, o.customer.email, o.customer.city].some((v) => v.toLowerCase().includes(s))),
    );
  }, [orders, q, cc, stt]);

  function csv() {
    const head = ["رقم الطلب", "التاريخ", "الدولة", "العميل", "الجوال", "المدينة", "العنوان", "الحالة", "الدفع", "حالة الدفع", "المجموع", "الخصم", "الشحن", "الإجمالي", "العملة", "المنتجات"];
    const rows = list.map((o) => [
      o.number, o.createdAt, o.country.toUpperCase(), o.customer.name, o.customer.phone, o.customer.city, `${o.customer.district} ${o.customer.address}`, STATUS[o.status].label, METHOD[o.method], PAY[o.payStatus].label,
      o.subtotal, o.discount, o.shipping, o.total, o.currency, o.items.map((i) => `${i.name.ar} × ${i.qty}`).join(" | "),
    ]);
    const text = "﻿" + [head, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  async function patch(id: string, body: Record<string, unknown>) {
    const res = await fetch("/api/admin/shop/orders", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...body }) }).catch(() => null);
    if (!res?.ok) return notify(false, "تعذّر التحديث");
    const o = (await res.json()) as Order;
    setOrders(orders.map((x) => (x.id === o.id ? o : x)));
    notify(true, "تم تحديث الطلب ✓");
  }

  const o = orders.find((x) => x.id === open);

  return (
    <>
      <Card
        title="الطلبات"
        desc={`${list.length} طلب`}
        actions={
          <div className="flex gap-2">
            <Btn onClick={csv}>تصدير Excel (CSV)</Btn>
            <Btn onClick={() => location.reload()}>تحديث ↻</Btn>
          </div>
        }
      >
        <div className="grid gap-2 md:grid-cols-[1fr_180px_180px]">
          <input className={inputCls} placeholder="بحث برقم الطلب أو الاسم أو الجوال…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={inputCls} value={cc} onChange={(e) => setCc(e.target.value)}>
            <option value="">كل الدول</option>
            {countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name.ar}
              </option>
            ))}
          </select>
          <select className={inputCls} value={stt} onChange={(e) => setStt(e.target.value as OrderStatus | "")}>
            <option value="">كل الحالات</option>
            {Object.entries(STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
        {list.length === 0 ? (
          <Empty text="لا توجد طلبات بعد. ستظهر هنا فور وصول أول طلب من المتجر." />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-ice-200 bg-white">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-ice-50 text-xs text-mist">
                <tr>
                  {["الطلب", "التاريخ", "العميل", "الدولة", "الإجمالي", "الدفع", "الحالة"].map((h) => (
                    <th key={h} className="px-3 py-2.5 text-start font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((x) => (
                  <tr key={x.id} onClick={() => setOpen(x.id)} className="cursor-pointer border-t border-ice-100 transition hover:bg-gold-pale/30">
                    <td className="px-3 py-3 font-sans font-bold text-navy" dir="ltr">
                      {x.number}
                    </td>
                    <td className="px-3 py-3 text-xs text-mist">{fmtDate(x.createdAt)}</td>
                    <td className="px-3 py-3">
                      <span className="block font-semibold text-navy">{x.customer.name}</span>
                      <span className="block text-xs text-mist" dir="ltr">
                        {x.customer.phone}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-1.5">
                        <Flag code={byC(x.country)?.flag || x.country.toUpperCase()} />
                        {x.customer.city}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-bold text-navy">{moneyAr(x.total, byC(x.country))}</td>
                    <td className="px-3 py-3 text-xs">
                      <span className="block text-navy-soft">{METHOD[x.method]}</span>
                      <span className={`font-semibold ${PAY[x.payStatus].cls}`}>{PAY[x.payStatus].label}</span>
                    </td>
                    <td className="px-3 py-3">
                      <Pill s={x.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {o && <OrderDrawer o={o} country={byC(o.country)} canManage={canManage} canDelete={canDelete} onClose={() => setOpen(null)} patch={patch} onDelete={async () => {
        if (!confirm(`حذف الطلب ${o.number} نهائياً؟`)) return;
        await fetch(`/api/admin/shop/orders?id=${o.id}`, { method: "DELETE" });
        setOrders(orders.filter((x) => x.id !== o.id));
        setOpen(null);
        notify(true, "تم حذف الطلب");
      }} />}
    </>
  );
}

function OrderDrawer({ o, country, onClose, patch, onDelete, canManage, canDelete }: { o: Order; country?: ShopCountry; onClose: () => void; patch: (id: string, b: Record<string, unknown>) => Promise<void>; onDelete: () => void; canManage: boolean; canDelete: boolean }) {
  const [note, setNote] = useState("");
  const [tr, setTr] = useState(o.tracking);
  const m = (n: number) => moneyAr(n, country);
  const wa = o.customer.phone.replace(/\D/g, "");
  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-navy/20 backdrop-blur-sm" onClick={onClose}>
      <aside className="h-full w-full max-w-xl overflow-y-auto bg-ice-50 p-5 shadow-2xl md:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <p className="font-sans text-xl font-bold text-navy" dir="ltr">
              {o.number}
            </p>
            <p className="text-xs text-mist">{fmtDate(o.createdAt)}</p>
          </div>
          <div className="flex items-center gap-2">
            <Pill s={o.status} />
            <Btn onClick={onClose}>إغلاق ✕</Btn>
          </div>
        </div>

        <div className="space-y-4">
          <Card title="الحالة والدفع">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="حالة الطلب">
                <select disabled={!canManage} className={inputCls} value={o.status} onChange={(e) => patch(o.id, { status: e.target.value as OrderStatus })}>
                  {Object.entries(STATUS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={`حالة الدفع (${METHOD[o.method]})`}>
                <select disabled={!canManage} className={inputCls} value={o.payStatus} onChange={(e) => patch(o.id, { payStatus: e.target.value as PaymentStatus })}>
                  {Object.entries(PAY).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <p className="text-[0.7rem] text-mist">عند الإلغاء أو الإرجاع تعود الكميات للمخزون تلقائياً.</p>
            {o.gateway && <p className="text-xs text-navy-soft">البوابة: {o.gateway === "stripe" ? "Stripe" : o.gateway === "paypal" ? "PayPal" : o.gateway === "tap" ? "تاب" : "ميسّر"}{o.payRef ? ` · ${o.payRef}` : ""}</p>}
          </Card>

          <Card title="العميل">
            <div className="space-y-1 text-sm text-navy-soft">
              <p className="font-bold text-navy">{o.customer.name}</p>
              <p dir="ltr" className="text-end font-sans">
                {o.customer.phone}
              </p>
              {o.customer.email && <p dir="ltr" className="text-end">{o.customer.email}</p>}
              {o.ship && (
                <p className="font-semibold text-gold-deep">
                  🚚 {o.ship.name.ar}
                  {o.ship.zoneName?.ar ? ` · ${o.ship.zoneName.ar}` : ""}
                  {o.ship.weightKg ? ` · ${o.ship.weightKg} كجم` : ""}
                </p>
              )}
              {o.ship?.pickup ? (
                <p>استلام من المكتب</p>
              ) : (
                <p>
                  <Flag code={country?.flag || ""} className="me-1 inline h-3 w-4" /> {o.customer.city} {o.customer.district && `· ${o.customer.district}`} · {o.customer.address}
                </p>
              )}
              {o.customer.company && (
                <p>
                  المنشأة: {o.customer.company} {o.customer.vatNo && `· الرقم الضريبي ${o.customer.vatNo}`}
                </p>
              )}
              {o.customer.notes && <p className="rounded-xl bg-gold-pale/40 p-2 text-xs">ملاحظة العميل: {o.customer.notes}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {wa && (
                <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`مرحباً ${o.customer.name}، بخصوص طلبك ${o.number} من ميدياتركس`)}`} target="_blank" rel="noopener" className="rounded-xl bg-[#25D366] px-3 py-2 text-sm font-semibold text-white">
                  واتساب العميل
                </a>
              )}
              <a href={`tel:${o.customer.phone}`} className="rounded-xl border border-ice-300 bg-white px-3 py-2 text-sm text-navy-soft">
                اتصال
              </a>
              <a href={`/${o.lang}/shop/${o.country}/order/${o.id}`} target="_blank" className="rounded-xl border border-ice-300 bg-white px-3 py-2 text-sm text-navy-soft">
                صفحة الطلب / الفاتورة ↗
              </a>
            </div>
          </Card>

          <Card title="المنتجات">
            <ul className="divide-y divide-ice-100 text-sm">
              {o.items.map((i) => (
                <li key={i.productId} className="flex items-center justify-between gap-2 py-2">
                  <span>
                    <span className="block font-semibold text-navy">{i.name.ar}</span>
                    <span className="text-xs text-mist">
                      {i.sku} · {i.qty} × {m(i.price)}
                    </span>
                  </span>
                  <span className="font-bold">{m(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 rounded-xl bg-white p-3 text-sm">
              <div className="flex justify-between"><dt>المجموع</dt><dd>{m(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>خصم ({o.coupon})</dt><dd>- {m(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt>الشحن</dt><dd>{o.shipping ? m(o.shipping) : "مجاني"}</dd></div>
              <div className="flex justify-between text-base font-bold text-navy"><dt>الإجمالي</dt><dd>{m(o.total)}</dd></div>
              {o.vat > 0 && <div className="flex justify-between text-xs text-mist"><dt>منها ضريبة</dt><dd>{m(o.vat)}</dd></div>}
            </dl>
          </Card>

          {canManage && (
          <Card title="الشحن والتتبّع">
            <div className="grid gap-2 sm:grid-cols-3">
              <input className={inputCls} placeholder="شركة الشحن" value={tr.carrier} onChange={(e) => setTr({ ...tr, carrier: e.target.value })} />
              <input className={inputCls} dir="ltr" placeholder="رقم الشحنة" value={tr.number} onChange={(e) => setTr({ ...tr, number: e.target.value })} />
              <input className={inputCls} dir="ltr" placeholder="رابط التتبّع https://" value={tr.url} onChange={(e) => setTr({ ...tr, url: e.target.value })} />
            </div>
            <Btn variant="gold" onClick={() => patch(o.id, { tracking: tr, ...(o.status !== "shipped" && tr.number ? { status: "shipped" } : {}) })}>
              حفظ بيانات الشحن
            </Btn>
          </Card>
          )}

          <Card title="السجل والملاحظات الداخلية">
            {canManage && (
            <div className="flex gap-2">
              <input className={inputCls} placeholder="أضف ملاحظة داخلية…" value={note} onChange={(e) => setNote(e.target.value)} />
              <Btn
                onClick={async () => {
                  await patch(o.id, { note });
                  setNote("");
                }}
                disabled={!note.trim()}
              >
                إضافة
              </Btn>
            </div>
            )}
            <ol className="space-y-2 text-xs">
              {[...o.history].reverse().map((h, i) => (
                <li key={i} className="flex gap-2 rounded-xl bg-white p-2.5">
                  <span className="shrink-0 text-mist">{fmtDate(h.at)}</span>
                  <span className="text-navy">
                    {h.status === "note" ? "📝 " : h.status === "payment" ? "💳 " : "● "}
                    {h.status in STATUS ? STATUS[h.status as OrderStatus].label : ""} {h.note}
                    {h.by && <span className="text-mist"> — {h.by}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </Card>

          {canDelete && (
            <Btn variant="danger" onClick={onDelete} className="w-full">
              حذف الطلب نهائياً
            </Btn>
          )}
        </div>
      </aside>
    </div>
  );
}

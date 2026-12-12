"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, MapPin, PackageX, Pencil, Send } from "lucide-react";
import { PartArt } from "@/components/illustrations/part-art";
import { cn } from "@/lib/utils";
import { money } from "@/lib/format";
import { saveOffer, declineRequest } from "@/app/supplier/actions";

type Item = { id: string; name: string; quantity: number; partNumber: string | null; note: string | null; illustration: string };
type Line = { requestItemId: string; available: boolean; condition: "ORIGINAL" | "AFTERMARKET" | "USED"; quantity: number; unitPrice: string; note: string };
export type ExistingOffer = {
  items: { requestItemId: string; available: boolean; condition: "ORIGINAL" | "AFTERMARKET" | "USED"; quantity: number; unitPrice: number; note: string | null }[];
  deliveryAvailable: boolean;
  deliveryFee: number;
  deliveryDays: number | null;
  preparationHours: number | null;
  warrantyMonths: number;
  notes: string | null;
} | null;

const conditions = [
  { v: "ORIGINAL", l: "أصلي" },
  { v: "AFTERMARKET", l: "تجاري" },
  { v: "USED", l: "مستعمل" },
] as const;

export function OfferForm({
  refKey,
  request,
  existing,
  open,
  vatRegistered,
  defaultValidity,
  alreadyDeclined,
}: {
  refKey: { token?: string; routingId?: string };
  request: { code: string; city: string; car: string; vin: string | null; notes: string | null; imageUrls: string[]; items: Item[] };
  existing: ExistingOffer;
  open: boolean;
  vatRegistered: boolean;
  defaultValidity: number;
  alreadyDeclined: boolean;
}) {
  const router = useRouter();
  const n = request.items.length;
  const [screen, setScreen] = useState(0); // 0 ملخص، 1..n أصناف، n+1 شروط، n+2 ملخص نهائي
  const [lines, setLines] = useState<Line[]>(() =>
    request.items.map((it) => {
      const ex = existing?.items.find((e) => e.requestItemId === it.id);
      return {
        requestItemId: it.id,
        available: ex ? ex.available : true,
        condition: ex?.condition ?? "ORIGINAL",
        quantity: ex ? Math.max(1, ex.quantity) : it.quantity,
        unitPrice: ex && ex.available ? String(ex.unitPrice) : "",
        note: ex?.note ?? "",
      };
    }),
  );
  const [delivery, setDelivery] = useState(existing?.deliveryAvailable ?? false);
  const [deliveryFee, setDeliveryFee] = useState(existing ? String(existing.deliveryFee) : "0");
  const [deliveryDays, setDeliveryDays] = useState(existing?.deliveryDays !== null && existing?.deliveryDays !== undefined ? String(existing.deliveryDays) : "1");
  const [prep, setPrep] = useState(existing?.preparationHours !== null && existing?.preparationHours !== undefined ? String(existing.preparationHours) : "2");
  const [warranty, setWarranty] = useState(String(existing?.warrantyMonths ?? 0));
  const [validity, setValidity] = useState(String(defaultValidity));
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("القطعة غير متوفرة");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(alreadyDeclined ? "سجّلت اعتذارك عن هذا الطلب" : null);
  const [pending, start] = useTransition();

  const totals = useMemo(() => {
    const sub = lines.reduce((a, l) => a + (l.available ? (Number(l.unitPrice) || 0) * l.quantity : 0), 0);
    const fee = delivery ? Number(deliveryFee) || 0 : 0;
    return { sub, fee, total: sub + fee };
  }, [lines, delivery, deliveryFee]);

  const setLine = (i: number, patch: Partial<Line>) => setLines((prev) => prev.map((l, k) => (k === i ? { ...l, ...patch } : l)));

  const lineValid = (l: Line) => !l.available || (Number(l.unitPrice) > 0 && l.quantity >= 1);
  const canNext = screen >= 1 && screen <= n ? lineValid(lines[screen - 1]) : true;
  const anyAvailable = lines.some((l) => l.available);

  const submit = () =>
    start(async () => {
      setError(null);
      const r = await saveOffer(refKey, {
        items: lines.map((l) => ({
          requestItemId: l.requestItemId,
          available: l.available,
          condition: l.condition,
          quantity: l.available ? l.quantity : 0,
          unitPrice: l.available ? Number(l.unitPrice) : 0,
          note: l.note || null,
        })),
        deliveryAvailable: delivery,
        deliveryFee: delivery ? Number(deliveryFee) || 0 : 0,
        deliveryDays: delivery ? Number(deliveryDays) : null,
        preparationHours: Number(prep),
        warrantyMonths: Number(warranty),
        validityHours: Number(validity),
        notes: notes || null,
      });
      if (r.error) setError(r.error);
      else {
        setDone(r.ok ?? "تم");
        router.refresh();
      }
    });

  const decline = () =>
    start(async () => {
      const r = await declineRequest(refKey, reason);
      if (r.error) setError(r.error);
      else {
        setDone(r.ok ?? "تم");
        router.refresh();
      }
    });

  const header = (
    <div className="flex items-center justify-between bg-[#075e54] px-4 py-3 text-white">
      <span className="text-sm font-bold">وصلة ✓ — طلب {request.code}</span>
      {screen > 0 && !done && <span className="text-xs text-emerald-100">{screen <= n ? `الصنف ${screen} من ${n}` : screen === n + 1 ? "شروط العرض" : "ملخص العرض"}</span>}
    </div>
  );

  if (done) {
    return (
      <Shell header={header}>
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }}>
            <CheckCircle2 className="size-16 text-emerald-500" />
          </motion.div>
          <p className="text-lg font-extrabold text-navy-950">{done}</p>
          {open && !alreadyDeclined && <button onClick={() => { setDone(null); setScreen(n + 2); }} className="text-sm font-semibold text-navy-500 underline">تعديل العرض</button>}
        </div>
      </Shell>
    );
  }

  if (!open) {
    return (
      <Shell header={header}>
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <Clock className="size-12 text-navy-300" />
          <p className="font-bold text-navy-900">انتهت مهلة تقديم العروض على هذا الطلب</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell header={header}>
      <AnimatePresence mode="wait">
        <motion.div key={screen} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.22 }} className="p-4">
          {screen === 0 && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#e7f6ee] p-4 text-sm leading-7 text-navy-900">
                <p className="text-base font-extrabold">طلب عرض سعر {request.code}</p>
                <p className="flex items-center gap-1.5"><MapPin className="size-4" /> {request.city}</p>
                <p>السيارة: <b>{request.car}</b></p>
                {request.vin && <p>VIN: <span dir="ltr" className="font-mono">{request.vin}</span></p>}
                {request.notes && <p>ملاحظة العميل: {request.notes}</p>}
              </div>
              <ul className="space-y-2">
                {request.items.map((it) => (
                  <li key={it.id} className="flex items-center gap-3 rounded-2xl border border-navy-100 p-2.5">
                    <span className="grid size-12 place-items-center rounded-xl bg-surface"><PartArt name={it.illustration} className="size-10" /></span>
                    <span className="flex-1 text-sm font-bold text-navy-900">{it.name}{it.note && <span className="block text-xs font-normal text-navy-400">{it.note}</span>}</span>
                    <span className="text-sm font-bold text-navy-500">×{it.quantity}</span>
                  </li>
                ))}
              </ul>
              {request.imageUrls.length > 0 && (
                <div className="flex gap-2">
                  {request.imageUrls.map((u) => (
                    <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="" className="size-16 rounded-xl object-cover ring-1 ring-navy-100" /></a>
                  ))}
                </div>
              )}
              <p className="text-xs text-navy-400">بيانات العميل تُكشف بعد اختياره عرضك وسداده رسوم المنصة.</p>
              {!declining ? (
                <div className="grid gap-2">
                  <button onClick={() => setScreen(1)} className="h-12 rounded-full bg-[#075e54] font-bold text-white hover:bg-[#0a6d62]">{existing ? "تعديل عرضك" : "قدّم عرضك"}</button>
                  <button onClick={() => setDeclining(true)} className="h-12 rounded-full border border-navy-200 font-bold text-navy-600 hover:bg-navy-50">غير متوفر</button>
                </div>
              ) : (
                <div className="space-y-2 rounded-2xl border border-navy-100 p-3">
                  <p className="text-sm font-bold">سبب الاعتذار</p>
                  {["القطعة غير متوفرة", "غير متوفر لهذا الموديل", "خارج نطاق التخصص", "أخرى"].map((r) => (
                    <label key={r} className="flex items-center gap-2 text-sm">
                      <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-[#075e54]" /> {r}
                    </label>
                  ))}
                  <div className="flex gap-2 pt-2">
                    <button onClick={decline} disabled={pending} className="h-11 flex-1 rounded-full bg-navy-900 text-sm font-bold text-white disabled:opacity-50"><PackageX className="ml-1 inline size-4" /> تأكيد الاعتذار</button>
                    <button onClick={() => setDeclining(false)} className="h-11 rounded-full px-4 text-sm font-bold text-navy-500">رجوع</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {screen >= 1 && screen <= n && (() => {
            const i = screen - 1;
            const it = request.items[i];
            const l = lines[i];
            return (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-14 place-items-center rounded-2xl bg-surface"><PartArt name={it.illustration} className="size-12" /></span>
                  <div>
                    <p className="text-lg font-extrabold text-navy-950">{it.name}</p>
                    <p className="text-xs text-navy-400">الكمية المطلوبة: {it.quantity}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Pill active={l.available} onClick={() => setLine(i, { available: true })}>متوفر</Pill>
                  <Pill active={!l.available} onClick={() => setLine(i, { available: false })}>غير متوفر</Pill>
                </div>
                {l.available && (
                  <>
                    <div>
                      <p className="mb-2 text-sm font-semibold text-navy-700">نوع القطعة</p>
                      <div className="grid grid-cols-3 gap-2">
                        {conditions.map((c) => (
                          <Pill key={c.v} active={l.condition === c.v} onClick={() => setLine(i, { condition: c.v })}>{c.l}</Pill>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-sm font-semibold text-navy-700">الكمية المتوفرة</span>
                        <select value={l.quantity} onChange={(e) => setLine(i, { quantity: Number(e.target.value) })} className="h-12 w-full rounded-2xl border border-navy-200 px-3 outline-none focus:border-[#075e54]">
                          {Array.from({ length: it.quantity }, (_, k) => k + 1).map((q) => (
                            <option key={q} value={q}>{q}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-sm font-semibold text-navy-700">سعر الوحدة{vatRegistered ? " شامل الضريبة" : ""}</span>
                        <input inputMode="decimal" dir="ltr" value={l.unitPrice} onChange={(e) => setLine(i, { unitPrice: e.target.value.replace(/[^\d.]/g, "") })} placeholder="0.00" className="h-12 w-full rounded-2xl border border-navy-200 px-3 text-left text-lg font-bold outline-none focus:border-[#075e54]" />
                      </label>
                    </div>
                    <input value={l.note} maxLength={200} onChange={(e) => setLine(i, { note: e.target.value })} placeholder="ملاحظة (اختياري): بلد الصنع، الماركة..." className="h-12 w-full rounded-2xl border border-navy-200 px-3 text-sm outline-none focus:border-[#075e54]" />
                  </>
                )}
              </div>
            );
          })()}

          {screen === n + 1 && (
            <div className="space-y-4">
              <p className="text-lg font-extrabold text-navy-950">شروط العرض</p>
              <div>
                <p className="mb-2 text-sm font-semibold text-navy-700">التوصيل</p>
                <div className="grid grid-cols-2 gap-2">
                  <Pill active={delivery} onClick={() => setDelivery(true)}>متوفر</Pill>
                  <Pill active={!delivery} onClick={() => setDelivery(false)}>استلام من المحل</Pill>
                </div>
              </div>
              {delivery && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-sm font-semibold text-navy-700">تكلفة التوصيل</span>
                    <input inputMode="decimal" dir="ltr" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value.replace(/[^\d.]/g, ""))} className="h-12 w-full rounded-2xl border border-navy-200 px-3 text-left font-bold outline-none focus:border-[#075e54]" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-sm font-semibold text-navy-700">مدة التوصيل</span>
                    <select value={deliveryDays} onChange={(e) => setDeliveryDays(e.target.value)} className="h-12 w-full rounded-2xl border border-navy-200 px-3 outline-none">
                      <option value="0">نفس اليوم</option>
                      {[1, 2, 3, 5, 7].map((d) => <option key={d} value={d}>{d} يوم</option>)}
                    </select>
                  </label>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-sm font-semibold text-navy-700">مدة التجهيز</span>
                  <select value={prep} onChange={(e) => setPrep(e.target.value)} className="h-12 w-full rounded-2xl border border-navy-200 px-3 outline-none">
                    {[0, 1, 2, 4, 12, 24, 48, 72].map((h) => <option key={h} value={h}>{h === 0 ? "جاهز فورًا" : `${h} ساعة`}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-sm font-semibold text-navy-700">الضمان</span>
                  <select value={warranty} onChange={(e) => setWarranty(e.target.value)} className="h-12 w-full rounded-2xl border border-navy-200 px-3 outline-none">
                    <option value="0">بدون ضمان</option>
                    <option value="1">شهر</option>
                    <option value="3">3 أشهر</option>
                    <option value="6">6 أشهر</option>
                    <option value="12">سنة</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-sm font-semibold text-navy-700">صلاحية العرض</span>
                <select value={validity} onChange={(e) => setValidity(e.target.value)} className="h-12 w-full rounded-2xl border border-navy-200 px-3 outline-none">
                  {[6, 12, 24, 48, 72].map((h) => <option key={h} value={h}>{h} ساعة</option>)}
                </select>
              </label>
              <p className="rounded-xl bg-surface px-3 py-2 text-xs text-navy-500">الحالة الضريبية: {vatRegistered ? "مسجل في ضريبة القيمة المضافة" : "غير مسجل في ضريبة القيمة المضافة"}</p>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} placeholder="ملاحظات للعميل (اختياري)" className="min-h-20 w-full rounded-2xl border border-navy-200 p-3 text-sm outline-none focus:border-[#075e54]" />
            </div>
          )}

          {screen === n + 2 && (
            <div className="space-y-3">
              <p className="text-lg font-extrabold text-navy-950">ملخص العرض</p>
              <p className="text-xs text-navy-400">محسوب من النظام — راجع قبل الإرسال</p>
              <div className="divide-y divide-navy-50 rounded-2xl border border-navy-100">
                {lines.map((l, i) => (
                  <div key={l.requestItemId} className="flex items-center justify-between px-3 py-2.5 text-sm">
                    <span>
                      {request.items[i].name}{" "}
                      {l.available ? <span className="text-navy-400">({conditions.find((c) => c.v === l.condition)?.l}) ×{l.quantity}</span> : <span className="text-red-500">غير متوفر</span>}
                    </span>
                    <span className="font-bold">{l.available ? money((Number(l.unitPrice) || 0) * l.quantity) : "—"}</span>
                  </div>
                ))}
                {delivery && (
                  <div className="flex justify-between px-3 py-2.5 text-sm"><span>التوصيل</span><span className="font-bold">{money(totals.fee)}</span></div>
                )}
                <div className="flex justify-between bg-surface px-3 py-3"><span className="font-bold">الإجمالي{vatRegistered ? " شامل الضريبة" : ""}</span><span className="text-lg font-extrabold">{money(totals.total)}</span></div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-navy-600">
                <span className="rounded-xl bg-surface p-2.5">الضمان: {warranty === "0" ? "بدون" : `${warranty} شهر`}</span>
                <span className="rounded-xl bg-surface p-2.5">الصلاحية: {validity} ساعة</span>
              </div>
              <button onClick={() => setScreen(1)} className="flex items-center gap-1 text-sm font-semibold text-navy-500"><Pencil className="size-3.5" /> تعديل</button>
            </div>
          )}

          {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        </motion.div>
      </AnimatePresence>

      {screen > 0 && (
        <div className="flex gap-2 border-t border-navy-100 p-4">
          <button onClick={() => setScreen((s) => s - 1)} className="grid size-12 place-items-center rounded-full border border-navy-200 text-navy-600" aria-label="السابق"><ArrowRight className="size-5" /></button>
          {screen < n + 2 ? (
            <button
              onClick={() => {
                if (screen === n && !anyAvailable) {
                  setError("كل الأصناف غير متوفرة — ارجع واختر «غير متوفر» للاعتذار");
                  return;
                }
                setError(null);
                setScreen((s) => s + 1);
              }}
              disabled={!canNext}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#075e54] font-bold text-white disabled:opacity-40"
            >
              التالي <ArrowLeft className="size-4.5" />
            </button>
          ) : (
            <button onClick={submit} disabled={pending || !anyAvailable} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#075e54] font-bold text-white disabled:opacity-40">
              <Send className="size-4.5" /> {pending ? "جارٍ الإرسال..." : "إرسال العرض"}
            </button>
          )}
        </div>
      )}
    </Shell>
  );
}

function Shell({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md overflow-hidden rounded-[2rem] border-[6px] border-navy-900 bg-white shadow-lift">
      {header}
      <div className="min-h-[420px]">{children}</div>
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={cn("h-11 rounded-full border text-sm font-bold transition", active ? "border-[#075e54] bg-[#e7f6ee] text-[#075e54]" : "border-navy-200 text-navy-600 hover:border-navy-400")}>
      {children}
    </button>
  );
}

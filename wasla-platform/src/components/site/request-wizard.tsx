"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, Car, CheckCircle2, ImagePlus, MapPin, Minus, PackagePlus, Plus, Send, Trash2, X } from "lucide-react";
import { PartArt } from "@/components/illustrations/part-art";
import { Field, Input, Select, Textarea, Checkbox } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCart } from "./cart";
import { VehiclePicker, type MakeOption, type VehicleValue } from "./vehicle-picker";
import { PhoneOtp } from "./phone-otp";
import { sendCustomerOtp, verifyCustomerOtp, submitRequest } from "@/app/(site)/actions";

type City = { id: string; name: string };

export function RequestWizard({
  makes,
  cities,
  signedInPhone,
  defaultCityId,
  customPrefill,
}: {
  makes: MakeOption[];
  cities: City[];
  signedInPhone: string | null;
  defaultCityId?: string | null;
  customPrefill?: string;
}) {
  const router = useRouter();
  const { items, ready, setQty, remove, add, setNote, vehicle, setVehicle, clear } = useCart();
  const [draft, setDraft] = useState<Partial<VehicleValue>>({});
  const [cityId, setCityId] = useState(defaultCityId ?? "");
  const [vin, setVin] = useState("");
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [agree, setAgree] = useState(false);
  const [custom, setCustom] = useState(customPrefill ?? "");
  const [verified, setVerified] = useState(Boolean(signedInPhone));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (vehicle) setDraft(vehicle);
  }, [vehicle]);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const vehicleOk = Boolean(draft.makeId && draft.modelId && draft.year);
  const vinOk = vin === "" || /^[A-HJ-NPR-Z0-9]{17}$/i.test(vin);
  const step1 = items.length > 0;
  const step2 = vehicleOk && Boolean(cityId) && vinOk;

  const addCustom = () => {
    const name = custom.trim();
    if (name.length < 2) return;
    add({ partId: `custom-${Date.now()}`, slug: "", name, illustration: "gear" });
    setCustom("");
  };

  const submit = () => {
    setError(null);
    if (!step1 || !step2) return setError("أكمل بيانات الطلب أولًا");
    if (!agree) return setError("يجب الموافقة على الشروط والأحكام");
    setVehicle(draft as VehicleValue);
    const fd = new FormData();
    fd.set(
      "payload",
      JSON.stringify({
        cityId,
        makeId: draft.makeId,
        modelId: draft.modelId,
        year: draft.year,
        engine: draft.engine ?? null,
        vin: vin.trim(),
        notes: notes.trim(),
        agree,
        items: items.map((i) => ({ partId: i.partId, name: i.name, quantity: i.quantity, note: i.note ?? null })),
      }),
    );
    files.forEach((f) => fd.append("images", f));
    start(async () => {
      const r = await submitRequest(fd);
      if (r.error) {
        setError(r.error);
        return;
      }
      clear();
      router.push(`/my/requests/${r.code}?new=1`);
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        {/* 1 — القطع */}
        <StepCard n={1} title="القطع المطلوبة" done={step1}>
          {!ready ? (
            <div className="skeleton h-24 rounded-2xl" />
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-navy-200 py-8 text-center">
              <PartArt name="brake-disc" className="size-20 opacity-80" />
              <p className="font-semibold text-navy-700">لم تضف قطعًا بعد</p>
              <Link href="/parts" className="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-white">تصفح دليل القطع</Link>
            </div>
          ) : (
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {items.map((it) => (
                  <motion.li key={it.partId} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} className="flex flex-wrap items-center gap-3 rounded-2xl border border-navy-100 bg-surface/60 p-3">
                    <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-white">
                      <PartArt name={it.illustration} imageUrl={it.imageUrl} className="size-14" />
                    </span>
                    <div className="min-w-40 flex-1">
                      <p className="font-bold text-navy-950">{it.name}</p>
                      {it.partId.startsWith("custom-") && <span className="text-xs text-gold-700">قطعة خاصة</span>}
                      <input
                        value={it.note ?? ""}
                        onChange={(e) => setNote(it.partId, e.target.value)}
                        placeholder="ملاحظة أو رقم القطعة (اختياري)"
                        className="mt-1.5 h-9 w-full rounded-lg border border-navy-100 bg-white px-3 text-sm outline-none focus:border-gold-500"
                      />
                    </div>
                    <div className="flex h-10 items-center rounded-xl border border-navy-200 bg-white">
                      <button className="grid size-9 place-items-center" onClick={() => setQty(it.partId, it.quantity + 1)} aria-label="زيادة"><Plus className="size-4" /></button>
                      <span className="w-7 text-center font-bold">{it.quantity}</span>
                      <button className="grid size-9 place-items-center" onClick={() => setQty(it.partId, it.quantity - 1)} aria-label="إنقاص"><Minus className="size-4" /></button>
                    </div>
                    <button onClick={() => remove(it.partId)} className="grid size-10 place-items-center rounded-xl text-red-500 hover:bg-red-50" aria-label="حذف">
                      <Trash2 className="size-4.5" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Input value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustom())} placeholder="قطعة غير موجودة في الدليل؟ اكتب اسمها" />
            <Button variant="outline" onClick={addCustom} type="button" disabled={custom.trim().length < 2}>
              <PackagePlus className="size-4.5" /> إضافة
            </Button>
            <Link href="/parts" className="flex h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold text-navy-600 hover:bg-navy-50">+ من الدليل</Link>
          </div>
        </StepCard>

        {/* 2 — السيارة */}
        <StepCard n={2} title="السيارة والمدينة" done={step2} disabled={!step1}>
          <div className="space-y-4">
            <VehiclePicker makes={makes} value={draft} onChange={setDraft} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="المدينة" required>
                <Select value={cityId} onChange={(e) => setCityId(e.target.value)}>
                  <option value="">اختر المدينة</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="رقم الهيكل VIN" hint="اختياري — يزيد دقة المطابقة" error={!vinOk ? "17 خانة بالأحرف الإنجليزية والأرقام" : undefined}>
                <Input dir="ltr" value={vin} maxLength={17} onChange={(e) => setVin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} placeholder="JTDKB20U..." className="text-left tracking-wider" />
              </Field>
            </div>
            <Field label="ملاحظات للمورد">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="مثال: أفضّل أصلي، أحتاج توصيل..." />
            </Field>
            <div>
              <p className="mb-2 text-sm font-semibold text-navy-800">صور القطعة القديمة (حتى 3)</p>
              <div className="flex flex-wrap gap-3">
                {previews.map((u, i) => (
                  <div key={u} className="relative size-24 overflow-hidden rounded-2xl ring-1 ring-navy-100">
                    <img src={u} alt="" className="size-full object-cover" />
                    <button type="button" onClick={() => setFiles((f) => f.filter((_, k) => k !== i))} className="absolute left-1 top-1 grid size-6 place-items-center rounded-full bg-navy-950/70 text-white" aria-label="حذف الصورة">
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
                {files.length < 3 && (
                  <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-navy-200 text-xs font-semibold text-navy-400 transition hover:border-gold-500 hover:text-navy-700">
                    <ImagePlus className="size-6" /> إضافة
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      multiple
                      onChange={(e) => {
                        const list = Array.from(e.target.files ?? []).filter((f) => f.size <= 5 * 1024 * 1024);
                        setFiles((prev) => [...prev, ...list].slice(0, 3));
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
        </StepCard>

        {/* 3 — الإرسال */}
        <StepCard n={3} title={verified ? "مراجعة وإرسال" : "التحقق من الجوال"} done={false} disabled={!step1 || !step2}>
          {!verified ? (
            <div className="max-w-md">
              <PhoneOtp send={sendCustomerOtp} verify={verifyCustomerOtp} onVerified={() => { setVerified(true); router.refresh(); }} askName cta="تحقق" />
            </div>
          ) : (
            <div className="space-y-4">
              {signedInPhone && (
                <p className="flex items-center gap-2 text-sm text-navy-600">
                  <CheckCircle2 className="size-4.5 text-emerald-600" /> الجوال الموثق: <b dir="ltr">{signedInPhone}</b>
                </p>
              )}
              <Checkbox
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                label={
                  <>
                    أوافق على <Link href="/terms" target="_blank" className="font-semibold text-navy-900 underline">الشروط والأحكام</Link> واستقبال الإشعارات على واتساب
                  </>
                }
              />
              <Button size="lg" className="w-full sm:w-auto" onClick={submit} disabled={pending || !step1 || !step2}>
                <Send className="size-5" /> {pending ? "جارٍ الإرسال..." : "إرسال الطلب للموردين"}
              </Button>
            </div>
          )}
          {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
        </StepCard>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="overflow-hidden rounded-3xl bg-navy-950 text-white shadow-lift">
          <div className="relative p-5">
            <div className="bg-grid absolute inset-0" />
            <p className="relative text-sm font-bold text-gold-400">ملخص الطلب</p>
            <div className="relative mt-4 space-y-3 text-sm">
              <Row icon={<PackagePlus className="size-4" />} label="الأصناف" value={`${items.length} صنف • ${items.reduce((a, i) => a + i.quantity, 0)} قطعة`} />
              <Row icon={<Car className="size-4" />} label="السيارة" value={vehicleOk ? `${makes.find((m) => m.id === draft.makeId)?.name ?? ""} ${makes.find((m) => m.id === draft.makeId)?.models.find((m) => m.id === draft.modelId)?.name ?? ""} ${draft.year}` : "—"} />
              <Row icon={<MapPin className="size-4" />} label="المدينة" value={cities.find((c) => c.id === cityId)?.name ?? "—"} />
              <Row icon={<Camera className="size-4" />} label="الصور" value={`${files.length}`} />
            </div>
          </div>
          <div className="relative h-36 border-t border-white/10 bg-white/5">
            <div className="absolute inset-0 flex items-center justify-center gap-2">
              {(items.length ? items.slice(0, 3) : [{ illustration: "gear", partId: "x" }]).map((i, k) => (
                <motion.div key={i.partId} animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, delay: k * 0.4 }} className="size-24">
                  <PartArt name={i.illustration} className="size-full" />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3 last:border-0">
      <span className="flex items-center gap-2 text-navy-300">{icon}{label}</span>
      <span className="text-left font-semibold">{value}</span>
    </div>
  );
}

function StepCard({ n, title, done, disabled, children }: { n: number; title: string; done: boolean; disabled?: boolean; children: React.ReactNode }) {
  return (
    <section className={cn("rounded-3xl border bg-white p-5 shadow-soft transition md:p-6", disabled ? "pointer-events-none border-navy-100 opacity-50" : "border-navy-100")} inert={disabled || undefined}>
      <h2 className="mb-5 flex items-center gap-3 text-lg font-bold text-navy-950">
        <span className={cn("grid size-9 place-items-center rounded-xl text-sm font-extrabold transition", done ? "bg-emerald-500 text-white" : "bg-gold-500 text-navy-950")}>
          {done ? <CheckCircle2 className="size-5" /> : n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

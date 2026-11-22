import { useEffect, useState } from "react";
import { api, fmtDate, fmtSar } from "../api";
import { ErrorBox, Field, Notice, PageHeader, useLoad } from "../components/ui";

type Settings = { enabled: boolean; earnPerSar: number; pointValueHalalas: number; minRedeem: number; maxRedeemPercent: number; referral: { enabled: boolean; referrerPoints: number; refereePoints: number } };
type Data = { settings: Settings; stats: { issued: number; redeemed: number; outstanding: number; referred: number; referralsConverted: number; liability: number; discount: number }; top: { id: string; name: string | null; phone: string; points: number }[] };
type Cust = { id: string; name: string | null; points: number; referralCode: string; ledger: { delta: number; label: string; note: string | null; createdAt: number }[] };

export function LoyaltyPage() {
  const { data, error, reload } = useLoad<Data>(() => api("/loyalty"));
  const [s, setS] = useState<Settings | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [cust, setCust] = useState<Cust | null>(null);
  const [delta, setDelta] = useState<number | "">("");
  const [note, setNote] = useState("");
  useEffect(() => { if (data) setS(data.settings); }, [data]);

  const save = async () => {
    if (!s) return;
    setErr(null);
    setMsg(null);
    try {
      await api("/loyalty", { method: "PUT", body: s });
      setMsg("تم الحفظ");
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const find = async (p = phone) => {
    setErr(null);
    try {
      setCust(await api(`/loyalty/customer?phone=${encodeURIComponent(p)}`));
    } catch (e: any) {
      setCust(null);
      setErr(e.message);
    }
  };
  const adjust = async () => {
    if (!cust || !delta) return;
    setErr(null);
    try {
      await api("/loyalty/adjust", { body: { customerId: cust.id, delta: Number(delta), note } });
      setDelta("");
      setNote("");
      find();
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const n = (k: keyof Settings) => (e: { target: { value: string } }) => s && setS({ ...s, [k]: Number(e.target.value) });
  const value100 = s ? (s.minRedeem * s.pointValueHalalas) / 100 : 0;
  const per100sar = s ? Math.round(100 * s.earnPerSar) : 0;
  const returnPct = s ? Math.round(s.earnPerSar * s.pointValueHalalas * 10) / 10 : 0;

  return (
    <>
      <PageHeader title="الولاء والإحالة" subtitle="نقاط على كل طلب تُستبدل بخصم، ومكافآت لدعوة الأصدقاء" actions={<button className="btn-primary" disabled={!s} onClick={save}>حفظ الإعدادات</button>} />
      <ErrorBox error={error ?? err} />
      {msg && <Notice>{msg}</Notice>}

      {data && (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            ["نقاط مُنحت", data.stats.issued.toLocaleString("en-US")],
            ["نقاط استُخدمت", data.stats.redeemed.toLocaleString("en-US")],
            ["رصيد العملاء الحالي", `${data.stats.outstanding.toLocaleString("en-US")} (${fmtSar(data.stats.liability)})`],
            ["خصومات النقاط", fmtSar(data.stats.discount)],
            ["دعوات ناجحة", `${data.stats.referralsConverted} من ${data.stats.referred}`],
          ].map(([l, v]) => (
            <div key={l} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">{l}</div>
              <div className="mt-1 text-lg font-bold">{v}</div>
            </div>
          ))}
        </div>
      )}

      {s && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card space-y-4">
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={s.enabled} onChange={(e) => setS({ ...s, enabled: e.target.checked })} /> تفعيل نقاط الولاء</label>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="نقاط لكل 1 ريال مدفوع"><input className="input" type="number" min="0" step="0.1" value={s.earnPerSar} onChange={n("earnPerSar")} /></Field>
              <Field label="قيمة النقطة (هللة)" hint="5 هللات = 0.05 ريال"><input className="input" type="number" min="1" value={s.pointValueHalalas} onChange={n("pointValueHalalas")} /></Field>
              <Field label="أقل عدد نقاط للاستخدام"><input className="input" type="number" min="1" value={s.minRedeem} onChange={n("minRedeem")} /></Field>
              <Field label="أقصى نسبة من الطلب تُدفع بالنقاط %"><input className="input" type="number" min="1" max="100" value={s.maxRedeemPercent} onChange={n("maxRedeemPercent")} /></Field>
            </div>
            <div className="rounded-lg bg-amber-50 p-3 text-sm leading-7 text-amber-900">
              العميل الذي يشتري بـ 100 ر.س يكسب <b>{per100sar}</b> نقطة. كل <b>{s.minRedeem}</b> نقطة = <b>{fmtSar(value100)}</b>.
              أي أن العميل يسترجع <b>{returnPct}%</b> من مشترياته تقريبًا.
            </div>
          </div>
          <div className="card space-y-4">
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={s.referral.enabled} onChange={(e) => setS({ ...s, referral: { ...s.referral, enabled: e.target.checked } })} /> تفعيل دعوة الأصدقاء</label>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="نقاط صاحب الدعوة"><input className="input" type="number" min="0" value={s.referral.referrerPoints} onChange={(e) => setS({ ...s, referral: { ...s.referral, referrerPoints: Number(e.target.value) } })} /></Field>
              <Field label="نقاط الصديق الجديد"><input className="input" type="number" min="0" value={s.referral.refereePoints} onChange={(e) => setS({ ...s, referral: { ...s.referral, refereePoints: Number(e.target.value) } })} /></Field>
            </div>
            <p className="text-sm leading-7 text-slate-600">
              لكل عميل رابط دعوة خاص في صفحة «نقاطي». تُمنح النقاط للطرفين <b>بعد أول طلب مدفوع</b> للصديق فقط، فلا تُستغل الحسابات الوهمية.
              قيمة المكافأة: صاحب الدعوة {fmtSar((s.referral.referrerPoints * s.pointValueHalalas) / 100)}، الصديق {fmtSar((s.referral.refereePoints * s.pointValueHalalas) / 100)}.
            </p>
            {!s.enabled && s.referral.enabled && <p className="text-xs text-red-600">الدعوات تعمل فقط عند تفعيل نقاط الولاء.</p>}
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card">
          <div className="mb-3 font-semibold">رصيد عميل وتعديله</div>
          <div className="flex gap-2">
            <input className="input" dir="ltr" placeholder="05xxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === "Enter" && find()} />
            <button className="btn-ghost" onClick={() => find()}>بحث</button>
          </div>
          {cust && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                <span><b>{cust.name || "عميل"}</b> <span className="text-xs text-slate-500">رمز الدعوة: {cust.referralCode}</span></span>
                <span className="text-xl font-bold text-amber-600">{cust.points.toLocaleString("en-US")} نقطة</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <input className="input w-28" type="number" placeholder="+100 أو -50" value={delta} onChange={(e) => setDelta(e.target.value === "" ? "" : Number(e.target.value))} />
                <input className="input min-w-40 flex-1" placeholder="السبب (يظهر في السجل)" value={note} onChange={(e) => setNote(e.target.value)} />
                <button className="btn-primary" disabled={!delta || note.trim().length < 2} onClick={adjust}>تطبيق</button>
              </div>
              <div className="max-h-56 divide-y overflow-y-auto text-sm">
                {cust.ledger.map((l, i) => (
                  <div key={i} className="flex items-center gap-3 py-2">
                    <b className={`w-16 text-left ${l.delta > 0 ? "text-emerald-600" : "text-red-600"}`} dir="ltr">{l.delta > 0 ? "+" : ""}{l.delta}</b>
                    <span className="flex-1">{l.label}{l.note && <span className="text-xs text-slate-400"> · {l.note}</span>}</span>
                    <span className="text-xs text-slate-400">{fmtDate(l.createdAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="card">
          <div className="mb-3 font-semibold">أعلى العملاء نقاطًا</div>
          {!data?.top.length ? <div className="py-8 text-center text-sm text-slate-400">لا توجد نقاط بعد</div> : (
            <div className="divide-y text-sm">
              {data.top.map((t, i) => (
                <button key={t.id} type="button" className="flex w-full items-center gap-3 py-2 text-right hover:bg-slate-50" onClick={() => { setPhone(t.phone); }}>
                  <span className="w-5 text-xs text-slate-400">{i + 1}</span>
                  <span className="flex-1">{t.name || "عميل"} <span className="text-xs text-slate-400" dir="ltr">{t.phone}</span></span>
                  <b className="text-amber-600">{t.points.toLocaleString("en-US")}</b>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

import { useEffect, useRef, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { api, fmtDate, fmtSar } from "../api";
import { ErrorBox, PageHeader, useLoad } from "../components/ui";
import { ORDER_STATUS } from "./Orders";

type Row = { id: string; number: number; subject: string; categoryLabel: string; status: "open" | "answered" | "closed"; statusLabel: string; priority: "normal" | "high"; unread: boolean; lastMessageAt: number; customer: { name: string | null; phone: string } };
type Detail = {
  id: string; number: number; subject: string; categoryLabel: string; status: Row["status"]; statusLabel: string; priority: Row["priority"]; createdAt: number;
  customer: { id: string; name: string | null; phone: string; orders: number } | null;
  order: { id: string; number: number; status: string; total: number } | null;
  messages: { id: string; authorType: "customer" | "staff" | "system"; authorName: string | null; body: string; internal: boolean; createdAt: number }[];
};

const TABS = [["active", "المفتوحة"], ["open", "بانتظار ردنا"], ["answered", "تم الرد"], ["closed", "المغلقة"], ["", "الكل"]] as const;
const TONE: Record<Row["status"], string> = { open: "bg-amber-50 text-amber-700", answered: "bg-emerald-50 text-emerald-700", closed: "bg-slate-100 text-slate-500" };
const REPLIES = ["أهلًا بك، تم استلام طلبك وجارٍ التحقق منه.", "أرسلنا لك بيانات بديلة في صفحة الطلب، جرّبها وأبلغنا.", "نرجو إرسال صورة لرسالة الخطأ حتى نساعدك بشكل أسرع.", "تمت معالجة المشكلة، نتمنى لك تجربة ممتعة 🌟"];

const ago = (ms: number) => {
  const m = Math.round((Date.now() - ms) / 60_000);
  if (m < 1) return "الآن";
  if (m < 60) return `${m} د`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} س` : `${Math.round(h / 24)} يوم`;
};

function Thread({ id, onChanged }: { id: string; onChanged: () => void }) {
  const { data: t, error, reload } = useLoad<Detail>(() => api(`/support/${id}`), [id]);
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [t?.messages.length]);
  useEffect(() => { if (t) onChanged(); /* refresh unread in list */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t?.id]);

  const send = async (close = false) => {
    if (!body.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      await api(`/support/${id}/messages`, { body: { body, internal, close: !internal && close } });
      setBody("");
      setInternal(false);
      reload();
      onChanged();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  const patch = async (b: object) => { await api(`/support/${id}`, { method: "PATCH", body: b }); reload(); onChanged(); };

  if (error) return <ErrorBox error={error} />;
  if (!t) return <div className="h-96 animate-pulse rounded-xl bg-slate-100" />;
  return (
    <div className="card flex h-full flex-col gap-3 p-0">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <b className="text-lg">{t.subject}</b>
            <span className={`rounded-full px-2 py-0.5 text-xs ${TONE[t.status]}`}>{t.statusLabel}</span>
            {t.priority === "high" && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-600">عاجلة</span>}
          </div>
          <div className="mt-1 text-xs text-slate-500">#{t.number} · {t.categoryLabel} · {fmtDate(t.createdAt)}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => patch({ priority: t.priority === "high" ? "normal" : "high" })}>{t.priority === "high" ? "إلغاء العجلة" : "🔥 عاجلة"}</button>
          {t.status === "closed" ? <button className="btn-ghost" onClick={() => patch({ status: "open" })}>إعادة فتح</button> : <button className="btn-ghost" onClick={() => patch({ status: "closed" })}>إغلاق</button>}
        </div>
      </div>
      <div className="flex flex-wrap gap-3 px-4 text-sm">
        {t.customer && (
          <div className="rounded-lg bg-slate-50 px-3 py-2">👤 <b>{t.customer.name || "عميل"}</b> <span dir="ltr" className="text-slate-500">{t.customer.phone}</span> · {t.customer.orders} طلب مدفوع</div>
        )}
        {t.order && (
          <Link to={`/orders/${t.order.id}`} className="rounded-lg bg-slate-50 px-3 py-2 hover:bg-slate-100">🧾 طلب <b className="text-brand-600">#{t.order.number}</b> · {ORDER_STATUS[t.order.status]?.[0] ?? t.order.status} · {fmtSar(t.order.total)}</Link>
        )}
      </div>
      <div className="flex max-h-[52vh] min-h-48 flex-col gap-3 overflow-y-auto bg-slate-50/60 px-4 py-3">
        {t.messages.map((m) =>
          m.authorType === "system" ? (
            <div key={m.id} className="self-center rounded-full bg-slate-100 px-3 py-0.5 text-xs text-slate-500">{m.body} · {fmtDate(m.createdAt)}</div>
          ) : (
            <div key={m.id} className={`flex max-w-[80%] flex-col gap-1 ${m.authorType === "customer" ? "self-start" : "items-end self-end"}`}>
              <div className="text-xs text-slate-400">{m.authorType === "customer" ? t.customer?.name || "العميل" : m.authorName}{m.internal && " · ملاحظة داخلية 🔒"}</div>
              <div className={`whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-7 ${m.internal ? "border border-dashed border-amber-300 bg-amber-50" : m.authorType === "customer" ? "bg-white shadow-sm" : "bg-brand-600 text-white"}`}>{m.body}</div>
              <div className="text-[11px] text-slate-400">{fmtDate(m.createdAt)}</div>
            </div>
          ),
        )}
        <div ref={end} />
      </div>
      <div className="space-y-2 border-t p-4">
        <div className="flex flex-wrap gap-1.5">
          {REPLIES.map((r) => <button key={r} type="button" className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs text-slate-600 hover:bg-slate-50" onClick={() => setBody(r)}>{r.slice(0, 28)}…</button>)}
        </div>
        <textarea className={`input min-h-24 ${internal ? "border-amber-300 bg-amber-50" : ""}`} placeholder={internal ? "ملاحظة داخلية — لا يراها العميل" : "اكتب ردك للعميل…"} value={body} onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) send(); }} />
        <ErrorBox error={err} />
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-primary" disabled={busy || !body.trim()} onClick={() => send()}>{internal ? "حفظ الملاحظة" : "إرسال الرد"}</button>
          {!internal && <button className="btn-ghost" disabled={busy || !body.trim()} onClick={() => send(true)}>رد وإغلاق</button>}
          <label className="mr-auto flex items-center gap-1.5 text-sm text-slate-600"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} /> ملاحظة داخلية 🔒</label>
        </div>
        <p className="text-xs text-slate-400">يظهر الرد للعميل في صفحة التذكرة، ويصله تنبيه واتساب إذا راسلك خلال آخر 24 ساعة. Ctrl+Enter للإرسال.</p>
      </div>
    </div>
  );
}

export function SupportPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [tab, setTab] = useState<string>("active");
  const [q, setQ] = useState("");
  const { data, error, reload } = useLoad<{ counts: Record<string, { total: number; unread: number }>; items: Row[] }>(() => api(`/support?${new URLSearchParams({ status: tab, q })}`), [tab, q]);
  const cnt = (k: string) => (k === "active" ? (data?.counts.open?.total ?? 0) + (data?.counts.answered?.total ?? 0) : k ? data?.counts[k]?.total ?? 0 : Object.values(data?.counts ?? {}).reduce((s, x) => s + x.total, 0));

  return (
    <>
      <PageHeader title="الدعم الفني" subtitle={data ? `${data.counts.open?.total ?? 0} تذكرة بانتظار ردك` : ""} />
      <ErrorBox error={error} />
      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <div className={`card p-0 ${id ? "hidden lg:block" : ""}`}>
          <div className="space-y-2 border-b p-3">
            <input className="input" placeholder="بحث برقم التذكرة أو العنوان أو الجوال" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="flex flex-wrap gap-1">
              {TABS.map(([k, l]) => (
                <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-full px-2.5 py-1 text-xs ${tab === k ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"}`}>{l} {data && <span className="opacity-60">{cnt(k)}</span>}</button>
              ))}
            </div>
          </div>
          <div className="max-h-[70vh] divide-y overflow-y-auto">
            {!data ? <div className="m-3 h-40 animate-pulse rounded bg-slate-100" /> : data.items.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">لا توجد تذاكر هنا 🎉</div>
            ) : data.items.map((t) => (
              <button key={t.id} type="button" onClick={() => nav(`/support/${t.id}`)} className={`block w-full p-3 text-right hover:bg-slate-50 ${id === t.id ? "bg-brand-50" : ""}`}>
                <div className="flex items-center gap-2">
                  {t.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" />}
                  <span className={`min-w-0 flex-1 truncate text-sm ${t.unread ? "font-bold" : "font-medium"}`}>{t.subject}</span>
                  <span className="text-[11px] text-slate-400">{ago(t.lastMessageAt)}</span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                  <span>#{t.number}</span><span>·</span><span className="truncate">{t.customer.name || t.customer.phone}</span>
                  <span className={`mr-auto rounded-full px-1.5 ${TONE[t.status]}`}>{t.statusLabel}</span>
                  {t.priority === "high" && <span className="text-red-500">🔥</span>}
                </div>
              </button>
            ))}
          </div>
        </div>
        <div>
          {id ? (
            <>
              <button className="mb-2 text-sm text-brand-600 lg:hidden" onClick={() => nav("/support")}>→ كل التذاكر</button>
              <Thread id={id} onChanged={reload} />
            </>
          ) : (
            <div className="card hidden h-full min-h-80 items-center justify-center text-sm text-slate-400 lg:flex">اختر تذكرة من القائمة</div>
          )}
        </div>
      </div>
    </>
  );
}

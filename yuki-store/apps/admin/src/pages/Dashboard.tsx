import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, fmtSar } from "../api";
import { useAuth } from "../auth";
import { ErrorBox, PageHeader, useLoad } from "../components/ui";
import { ORDER_STATUS } from "./Orders";
import { PushCard } from "../components/PushCard";

type Kpi = { value: number; change: number };
type Overview = {
  days: number;
  kpis: { revenue: Kpi; orders: Kpi; avgOrder: Kpi; newCustomers: Kpi };
  today: { revenue: number; orders: number };
  series: { day: string; orders: number; revenue: number }[];
  topProducts: { id: string; name: string; image: string | null; qty: number; revenue: number }[];
  lowStock: { id: string; name: string; threshold: number; available: number }[];
  recentOrders: { id: string; number: number; status: string; total: number; createdAt: number; customer: string | null }[];
  attention: { awaiting: number; unpaid: number; reviews: number; tickets: number; carts: number };
};

const PERIODS = [
  [7, "7 أيام"],
  [30, "30 يومًا"],
  [90, "90 يومًا"],
] as const;

const ago = (ms: number) => {
  const m = Math.round((Date.now() - ms) / 60_000);
  if (m < 1) return "الآن";
  if (m < 60) return `قبل ${m} د`;
  const h = Math.round(m / 60);
  if (h < 24) return `قبل ${h} س`;
  return `قبل ${Math.round(h / 24)} يوم`;
};

function Change({ v }: { v: number }) {
  if (!v) return <span className="text-xs text-slate-400">— بدون تغيير</span>;
  const up = v > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold ${up ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`} dir="ltr">
      {up ? "▲" : "▼"} {Math.abs(v)}%
    </span>
  );
}

/** Dependency-free SVG area chart with hover tooltip. */
function AreaChart({ data, metric }: { data: Overview["series"]; metric: "revenue" | "orders" }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = 220, P = { t: 14, r: 8, b: 26, l: 8 };
  const vals = data.map((d) => d[metric]);
  const max = Math.max(1, ...vals);
  const x = (i: number) => P.l + (data.length <= 1 ? 0 : (i / (data.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  // RTL reading: newest on the left like the rest of the Arabic UI
  const xi = (i: number) => W - x(i);
  const pts = vals.map((v, i) => [xi(i), y(v)] as const);
  const line = pts.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join(" ");
  const area = `${line} L${xi(vals.length - 1).toFixed(1)},${H - P.b} L${xi(0).toFixed(1)},${H - P.b} Z`;
  const ticks = data.length <= 7 ? data.map((_, i) => i) : [0, Math.floor(data.length / 3), Math.floor((2 * data.length) / 3), data.length - 1];
  const fmtDay = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "short" });
  const h = hover != null ? data[hover] : null;
  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-56 w-full"
        preserveAspectRatio="none"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          let best = 0;
          pts.forEach(([a], i) => { if (Math.abs(a - px) < Math.abs(pts[best]![0] - px)) best = i; });
          setHover(best);
        }}
      >
        <defs>
          <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C9A04A" stopOpacity=".35" />
            <stop offset="100%" stopColor="#C9A04A" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={P.l} x2={W - P.r} y1={y(max * f)} y2={y(max * f)} stroke="#e2e8f0" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />)}
        <path d={area} fill="url(#ga)" />
        <path d={line} fill="none" stroke="#B8892E" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {hover != null && (
          <>
            <line x1={pts[hover]![0]} x2={pts[hover]![0]} y1={P.t} y2={H - P.b} stroke="#94a3b8" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
            <circle cx={pts[hover]![0]} cy={pts[hover]![1]} r="5" fill="#fff" stroke="#B8892E" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          </>
        )}
      </svg>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5">
        {ticks.map((i) => (
          <span key={i} className="absolute -translate-x-1/2 text-[11px] text-slate-400" style={{ left: `${(xi(i) / W) * 100}%` }}>{fmtDay(data[i]!.day)}</span>
        ))}
      </div>
      {h && hover != null && (
        <div className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-lg" style={{ left: `${Math.min(88, Math.max(12, (pts[hover]![0] / W) * 100))}%` }}>
          <div className="font-semibold">{fmtDay(h.day)}</div>
          <div>{fmtSar(h.revenue)} · {h.orders} طلب</div>
        </div>
      )}
    </div>
  );
}

export function DashboardPage() {
  const { me } = useAuth();
  const [days, setDays] = useState(30);
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const ov = useLoad<Overview>(() => api(`/dashboard/overview?days=${days}`), [days]);
  const base = useLoad(() => api("/dashboard"));
  const sales = useLoad(() => api("/sales-summary"));
  const d = ov.data;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "صباح الخير" : "مساء الخير";
  const empty = useMemo(() => !!d && d.series.every((s) => !s.orders), [d]);

  const kpis = d
    ? [
        { label: "المبيعات", value: fmtSar(d.kpis.revenue.value), change: d.kpis.revenue.change, icon: "💰" },
        { label: "الطلبات المدفوعة", value: d.kpis.orders.value.toLocaleString("en-US"), change: d.kpis.orders.change, icon: "🧾" },
        { label: "متوسط قيمة الطلب", value: fmtSar(d.kpis.avgOrder.value), change: d.kpis.avgOrder.change, icon: "📈" },
        { label: "عملاء جدد", value: d.kpis.newCustomers.value.toLocaleString("en-US"), change: d.kpis.newCustomers.change, icon: "👥" },
      ]
    : [];

  const tasks = d
    ? [
        { n: d.attention.awaiting, label: "طلب بانتظار التسليم", to: "/orders?status=processing", tone: "bg-amber-50 text-amber-800 border-amber-200" },
        { n: d.attention.unpaid, label: "طلب بانتظار الدفع", to: "/orders?status=pending_payment", tone: "bg-slate-50 text-slate-700 border-slate-200" },
        { n: d.attention.tickets, label: "تذكرة دعم بانتظار ردك", to: "/support", tone: "bg-rose-50 text-rose-700 border-rose-200" },
        { n: d.attention.carts, label: "سلة متروكة", to: "/carts", tone: "bg-violet-50 text-violet-800 border-violet-200" },
        { n: d.attention.reviews, label: "تقييم بانتظار المراجعة", to: "/reviews", tone: "bg-sky-50 text-sky-800 border-sky-200" },
        { n: d.lowStock.length, label: "منتج مخزونه منخفض", to: "#stock", tone: "bg-red-50 text-red-700 border-red-200" },
      ].filter((t) => t.n > 0)
    : [];

  return (
    <>
      <PageHeader
        title={`${greet} ${me?.name ?? ""} 👋`}
        subtitle={d ? `اليوم: ${fmtSar(d.today.revenue)} من ${d.today.orders} طلب` : "نظرة عامة على المتجر"}
        actions={
          <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
            {PERIODS.map(([v, l]) => (
              <button key={v} type="button" onClick={() => setDays(v)} className={`rounded-md px-3 py-1.5 text-sm ${days === v ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{l}</button>
            ))}
          </div>
        }
      />
      <ErrorBox error={ov.error} />
      <PushCard compact />

      {tasks.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {tasks.map((t) =>
            t.to.startsWith("#") ? (
              <a key={t.label} href={t.to} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${t.tone}`}><b>{t.n}</b> {t.label}</a>
            ) : (
              <Link key={t.label} to={t.to} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${t.tone}`}><b>{t.n}</b> {t.label} ←</Link>
            ),
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {(d ? kpis : Array.from({ length: 4 }, () => null)).map((k, i) => (
          <div key={i} className="card">
            {k ? (
              <>
                <div className="flex items-center justify-between text-sm text-slate-500"><span>{k.label}</span><span>{k.icon}</span></div>
                <div className="mt-2 text-xl font-bold sm:text-2xl">{k.value}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-400"><Change v={k.change} /> <span className="hidden sm:inline">عن الفترة السابقة</span></div>
              </>
            ) : (
              <div className="h-20 animate-pulse rounded bg-slate-100" />
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-semibold">أداء المبيعات</div>
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs">
              {(["revenue", "orders"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMetric(m)} className={`rounded-md px-2.5 py-1 ${metric === m ? "bg-white shadow-sm" : "text-slate-500"}`}>{m === "revenue" ? "المبيعات" : "الطلبات"}</button>
              ))}
            </div>
          </div>
          {d ? (
            empty ? <div className="flex h-56 items-center justify-center text-sm text-slate-400">لا توجد مبيعات في هذه الفترة بعد</div> : <AreaChart data={d.series} metric={metric} />
          ) : (
            <div className="h-56 animate-pulse rounded bg-slate-100" />
          )}
        </div>

        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-semibold">الأكثر مبيعًا</div>
            <Link to="/reports" className="text-xs text-brand-600">التقارير ←</Link>
          </div>
          {!d ? <div className="h-48 animate-pulse rounded bg-slate-100" /> : d.topProducts.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">لا توجد مبيعات بعد</div>
          ) : (
            <ol className="space-y-3">
              {d.topProducts.map((p, i) => {
                const pct = Math.round((p.revenue / (d.topProducts[0]!.revenue || 1)) * 100);
                return (
                  <li key={p.id}>
                    <Link to={`/products/${p.id}`} className="flex items-center gap-3">
                      <span className="w-4 text-center text-xs font-bold text-slate-400">{i + 1}</span>
                      {p.image ? <img src={p.image} alt="" className="h-9 w-9 rounded-lg bg-slate-100 object-cover" /> : <span className="h-9 w-9 rounded-lg bg-slate-100" />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{p.name}</span>
                        <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} /></span>
                      </span>
                      <span className="text-left text-xs"><b className="block">{fmtSar(p.revenue)}</b><span className="text-slate-400">{p.qty} مبيعة</span></span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-semibold">أحدث الطلبات</div>
            <Link to="/orders" className="text-xs text-brand-600">كل الطلبات ←</Link>
          </div>
          {!d ? <div className="h-40 animate-pulse rounded bg-slate-100" /> : d.recentOrders.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">لا توجد طلبات بعد</div>
          ) : (
            <div className="divide-y">
              {d.recentOrders.map((o) => (
                <Link key={o.id} to={`/orders/${o.id}`} className="flex items-center gap-3 py-2.5 hover:bg-slate-50">
                  <span className="w-14 font-semibold text-brand-600">#{o.number}</span>
                  <span className="min-w-0 flex-1 truncate text-sm">{o.customer || "عميل"}</span>
                  <span className={`badge ${ORDER_STATUS[o.status]?.[1] ?? ""}`}>{ORDER_STATUS[o.status]?.[0] ?? o.status}</span>
                  <span className="w-24 text-left text-sm font-semibold">{fmtSar(o.total)}</span>
                  <span className="hidden w-20 text-left text-xs text-slate-400 sm:block">{ago(o.createdAt)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card" id="stock">
          <div className="mb-3 font-semibold">مخزون الأكواد</div>
          {!d ? <div className="h-40 animate-pulse rounded bg-slate-100" /> : d.lowStock.length === 0 ? (
            <div className="py-8 text-center text-sm text-emerald-600">✓ جميع منتجات التسليم الفوري مخزونها جيد</div>
          ) : (
            <ul className="space-y-2">
              {d.lowStock.map((p) => (
                <li key={p.id}>
                  <Link to={`/products/${p.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-2.5 hover:border-slate-300">
                    <span className="truncate text-sm">{p.name}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${p.available === 0 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>{p.available === 0 ? "نفد" : `${p.available} متبقٍ`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-slate-400">يظهر هنا كل منتج تسليمه فوري وبقي منه {"≤"} حد التنبيه (الافتراضي 5 أكواد).</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          { label: "صافي الربح التقديري (30 يومًا)", value: sales.data ? fmtSar(sales.data.netProfit30d) : "…", sub: sales.data ? `بعد رسوم الدفع ${fmtSar(sales.data.fees30d)} والتكلفة ${fmtSar(sales.data.cost30d)}` : "" },
          { label: "إجمالي العملاء", value: base.data?.customers ?? "…", sub: "" },
          { label: "المنتجات المنشورة", value: base.data ? `${base.data.activeProducts} من ${base.data.products}` : "…", sub: "" },
          { label: "رسائل التحقق (30 يومًا)", value: base.data?.messages30d ?? "…", sub: "" },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs text-slate-500">{c.label}</div>
            <div className="mt-1 text-lg font-bold">{c.value}</div>
            {c.sub && <div className="text-[11px] text-slate-400">{c.sub}</div>}
          </div>
        ))}
      </div>
    </>
  );
}

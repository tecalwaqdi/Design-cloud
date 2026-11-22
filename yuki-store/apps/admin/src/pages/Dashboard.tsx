import { api, fmtSar } from "../api";
import { useAuth } from "../auth";
import { ErrorBox, PageHeader, useLoad } from "../components/ui";

export function DashboardPage() {
  const { me } = useAuth();
  const { data, error } = useLoad(() => api("/dashboard"));
  const sales = useLoad(() => api("/sales-summary"));
  const s = sales.data;
  const cards = [
    { label: "المنتجات", value: data?.products, sub: `${data?.activeProducts ?? 0} منشور` },
    { label: "العملاء", value: data?.customers, sub: `${data?.newCustomers30d ?? 0} جديد خلال 30 يومًا` },
    { label: "رسائل التحقق المرسلة (30 يومًا)", value: data?.messages30d },
    { label: "المبيعات (30 يومًا)", value: s ? fmtSar(s.revenue30d) : null, sub: s ? `${s.orders30d} طلب · متوسط ${fmtSar(s.avgOrder30d)}` : "" },
    { label: "صافي الربح التقديري (30 يومًا)", value: s ? fmtSar(s.netProfit30d) : null, sub: s ? `بعد رسوم الدفع ${fmtSar(s.fees30d)} والتكلفة ${fmtSar(s.cost30d)}` : "" },
    { label: "بانتظار التسليم", value: s?.awaitingDelivery, sub: s ? `${s.pendingPayment} طلب بانتظار الدفع` : "" },
  ];
  return (
    <>
      <PageHeader title={`أهلًا ${me?.name ?? ""}`} subtitle="نظرة عامة على المتجر" />
      <ErrorBox error={error} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card">
            <div className="text-sm text-slate-500">{c.label}</div>
            <div className="mt-2 text-3xl font-bold">{c.value ?? "…"}</div>
            {c.sub && <div className="mt-1 text-xs text-slate-500">{c.sub}</div>}
          </div>
        ))}
      </div>
    </>
  );
}

"use client";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "../../art/Logo";
import { Icon } from "../../site/Icons";
import { Card } from "../ui";
import { Empty, Flag, Pill, fmtDate, moneyAr } from "./common";
import { OrdersTab } from "./Orders";
import { CategoriesTab, ProductsTab } from "./Products";
import { AppearanceTab, CountriesTab, CouponsTab, PaymentTab, PoliciesTab, SaveBar } from "./Settings";
import { PasswordBox, UsersTab, type UserView } from "./Users";
import { allCountries, has, type MeView, type Perm } from "@/lib/perms";
import type { Category, Order, Product, ShopSettings } from "@/lib/shop/types";

const TABS = [
  { k: "overview", label: "نظرة عامة", icon: "pulse" },
  { k: "orders", label: "الطلبات", icon: "truck" },
  { k: "products", label: "المنتجات", icon: "syringe" },
  { k: "categories", label: "الأقسام", icon: "flask" },
  { k: "customers", label: "العملاء", icon: "heart" },
  { k: "countries", label: "الدول والشحن", icon: "globe" },
  { k: "coupons", label: "أكواد الخصم", icon: "star" },
  { k: "appearance", label: "الواجهة والبنرات", icon: "sparkle" },
  { k: "payment", label: "بوابات الدفع", icon: "shield" },
  { k: "policies", label: "السياسات", icon: "shieldplus" },
  { k: "users", label: "المستخدمون والصلاحيات", icon: "heart" },
  { k: "account", label: "حسابي", icon: "shieldplus" },
] as const;
type Tab = (typeof TABS)[number]["k"];
const SETTINGS_TABS: Tab[] = ["countries", "coupons", "appearance", "payment", "policies"];

/** Which tabs a person sees. */
const NEED: Partial<Record<Tab, Perm[]>> = {
  orders: ["orders.view"],
  products: ["products.manage", "stock.manage"],
  categories: ["categories.manage"],
  customers: ["customers.view"],
  countries: ["countries.manage", "shipping.manage"],
  coupons: ["coupons.manage"],
  appearance: ["appearance.manage"],
  payment: ["payments.manage"],
  policies: ["policies.manage"],
  users: ["users.manage"],
};

export function StoreAdmin(props: { me: MeView; users: UserView[] | null; settings: ShopSettings; products: Product[]; categories: Category[]; orders: Order[] }) {
  const { me } = props;
  const tabs = TABS.filter((t) => {
    const need = NEED[t.k];
    if (t.k === "users") return !!props.users;
    if (t.k === "account") return !me.owner;
    return !need || need.some((p) => has(me, p));
  });
  const [users, setUsers] = useState<UserView[]>(props.users ?? []);
  const [tab, setTab] = useState<Tab>("overview");
  const [s, setS] = useState(props.settings);
  const [savedS, setSavedS] = useState(JSON.stringify(props.settings));
  const [products, setProducts] = useState(props.products);
  const [categories, setCategories] = useState(props.categories);
  const [orders, setOrders] = useState(props.orders);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);
  const dirty = JSON.stringify(s) !== savedS;

  useEffect(() => {
    const h = location.hash.slice(1) as Tab;
    if (tabs.some((t) => t.k === h)) setTab(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => dirty && e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const notify = (ok: boolean, msg: string) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 3200);
  };
  const go = (k: Tab) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
    setMenu(false);
    window.scrollTo({ top: 0 });
  };

  async function saveSettings() {
    setBusy(true);
    const r = await fetch("/api/admin/shop/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(s) }).catch(() => null);
    setBusy(false);
    if (r?.ok) {
      const n = await r.json();
      setS(n);
      setSavedS(JSON.stringify(n));
      notify(true, "تم الحفظ ونشر التعديلات على المتجر ✓");
    } else notify(false, r?.status === 401 ? "انتهت الجلسة، سجّل الدخول مرة أخرى" : "تعذّر الحفظ");
  }

  const newOrders = orders.filter((o) => o.status === "new").length;

  return (
    <div className="bg-ice min-h-screen">
      <header className="glass sticky top-0 z-40 !border-x-0 !border-t-0">
        <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <button className="rounded-lg border border-ice-300 px-2.5 py-1.5 lg:hidden" onClick={() => setMenu((v) => !v)} aria-label="القائمة">
              ☰
            </button>
            <Logo size="sm" animated={false} name="Mediatrix" />
            <span className="hidden rounded-full bg-gold-pale px-2.5 py-0.5 text-[0.65rem] font-bold text-gold-deep sm:inline">لوحة تحكم المتجر</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-mist lg:inline">
              {me.owner ? "المالك · كل الصلاحيات" : `${me.name}${allCountries(me) ? " · كل الدول" : ` · ${s.countries.map((c) => c.name.ar).join("، ")}`}`}
            </span>
            {has(me, "site.manage") && (
              <a href="/admin" className="hidden rounded-xl border border-ice-300 bg-white px-3 py-2 text-sm text-navy-soft hover:border-gold md:inline-block">
                → لوحة الموقع
              </a>
            )}
            <button
              onClick={() => fetch("/api/admin/logout", { method: "POST" }).then(() => (location.href = "/admin/login"))}
              className="rounded-xl border border-ice-300 bg-white px-3 py-2 text-sm text-navy-soft hover:border-gold"
            >
              خروج
            </button>
            <a href="/ar/shop" target="_blank" className="hidden rounded-xl border border-ice-300 bg-white px-3 py-2 text-sm text-navy-soft hover:border-gold sm:inline-block">
              معاينة المتجر ↗
            </a>
            {SETTINGS_TABS.includes(tab) && <SaveBar dirty={dirty} busy={busy} onSave={saveSettings} />}
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px] gap-6 px-4 py-6 md:px-6">
        <aside className={`${menu ? "fixed inset-x-4 top-20 z-30 block" : "hidden"} lg:sticky lg:top-24 lg:block lg:h-fit lg:w-60 lg:shrink-0`}>
          <nav className="glass rounded-2xl p-2">
            {tabs.map((t) => (
              <button
                key={t.k}
                onClick={() => go(t.k)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition ${tab === t.k ? "bg-gradient-to-l from-gold-pale to-white font-bold text-navy shadow-sm ring-1 ring-gold/40" : "text-navy-soft hover:bg-white"}`}
              >
                <Icon name={t.icon} className="h-4 w-4 text-gold" />
                {t.label}
                {t.k === "orders" && newOrders > 0 && <span className="ms-auto rounded-full bg-gold px-2 text-[0.65rem] text-white">{newOrders}</span>}
              </button>
            ))}
            {dirty && <p className="px-3 pb-1 pt-3 text-[0.7rem] text-gold-deep">● تعديلات غير محفوظة في الإعدادات</p>}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 space-y-6">
          {tab === "overview" && <Overview s={s} orders={orders} products={products} go={go} me={me} />}
          {tab === "orders" && <OrdersTab orders={orders} setOrders={setOrders} countries={s.countries} notify={notify} canManage={has(me, "orders.manage")} canDelete={has(me, "orders.delete")} />}
          {tab === "products" && (
            <ProductsTab products={products} setProducts={setProducts} categories={categories} countries={s.countries} lowStock={s.lowStock} notify={notify} content={has(me, "products.manage")} canDelete={has(me, "products.manage") && allCountries(me)} />
          )}
          {tab === "categories" && <CategoriesTab categories={categories} setCategories={setCategories} products={products} notify={notify} />}
          {tab === "customers" && <Customers orders={orders} s={s} />}
          {tab === "countries" && <CountriesTab s={s} set={setS} me={me} />}
          {tab === "coupons" && <CouponsTab s={s} set={setS} me={me} />}
          {tab === "appearance" && <AppearanceTab s={s} set={setS} me={me} />}
          {tab === "payment" && <PaymentTab s={s} set={setS} me={me} />}
          {tab === "policies" && <PoliciesTab s={s} set={setS} me={me} />}
          {tab === "users" && <UsersTab me={me} users={users} setUsers={setUsers} countries={s.countries} notify={notify} />}
          {tab === "account" && <PasswordBox notify={notify} />}
        </main>
      </div>

      {toast && (
        <div className={`fixed bottom-6 start-1/2 z-[60] -translate-x-1/2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-lg rtl:translate-x-1/2 ${toast.ok ? "bg-navy" : "bg-red-700"}`}>{toast.msg}</div>
      )}
    </div>
  );
}

function Overview({ s, orders, products, go, me }: { s: ShopSettings; orders: Order[]; products: Product[]; go: (t: Tab) => void; me: MeView }) {
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const today = day(new Date());
  const since30 = day(new Date(Date.now() - 29 * 864e5));
  const live = orders.filter((o) => o.status !== "cancelled" && o.status !== "returned");
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = day(new Date(Date.now() - (13 - i) * 864e5));
    return { d, n: live.filter((o) => o.createdAt.slice(0, 10) === d).length };
  });
  const max = Math.max(1, ...days.map((x) => x.n));
  const perCountry = s.countries.filter((c) => c.enabled || orders.some((o) => o.country === c.id)).map((c) => {
    const os = live.filter((o) => o.country === c.id && o.createdAt.slice(0, 10) >= since30);
    return { c, n: os.length, sum: os.reduce((a, o) => a + o.total, 0) };
  });
  const low = useMemo(
    () =>
      products.flatMap((p) =>
        s.countries
          .filter((c) => {
            const x = p.prices[c.id];
            return p.status === "active" && x && x.enabled && x.stock >= 0 && x.stock <= s.lowStock;
          })
          .map((c) => ({ p, c, n: p.prices[c.id].stock })),
      ),
    [products, s],
  );
  const tiles = [
    { label: "طلبات اليوم", v: live.filter((o) => o.createdAt.slice(0, 10) === today).length },
    { label: "طلبات جديدة بانتظارك", v: orders.filter((o) => o.status === "new").length, go: "orders" as Tab },
    { label: "طلبات آخر ٣٠ يوماً", v: live.filter((o) => o.createdAt.slice(0, 10) >= since30).length },
    { label: "منتجات ظاهرة", v: products.filter((p) => p.status === "active").length, go: "products" as Tab },
  ];
  const onlineReady = !has(me, "payments.manage") || Object.values(s.gateways).some((g) => g.enabled && !!g.secretKey);

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <button key={t.label} onClick={() => t.go && go(t.go)} className="rounded-2xl border border-white bg-white/80 p-5 text-start shadow-[0_10px_30px_-20px_rgba(28,42,63,.35)]">
            <p className="text-xs text-mist">{t.label}</p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-navy">{t.v}</p>
          </button>
        ))}
      </div>

      {!onlineReady && (
        <button onClick={() => go("payment")} className="w-full rounded-2xl border border-gold/40 bg-gold-pale/40 p-4 text-start text-sm text-gold-deep">
          ⓘ الدفع الإلكتروني غير مربوط بعد — المتجر يستقبل الطلبات بالدفع عند الاستلام والتحويل البنكي. اضغط هنا لربط Stripe أو PayPal أو تاب أو ميسّر عندما تكون جاهزاً.
        </button>
      )}

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <Card title="الطلبات اليومية" desc="آخر ١٤ يوماً (بدون الملغية)">
            <div dir="ltr">
              <div className="flex h-40 items-end gap-1.5">
                {days.map((x) => (
                  <div key={x.d} className="group relative flex h-full flex-1 items-end" title={`${x.d}: ${x.n}`}>
                    <div className="w-full rounded-t-md bg-gradient-to-t from-gold-deep to-gold-light transition group-hover:opacity-80" style={{ height: `${Math.max(x.n ? 6 : 2, (x.n / max) * 100)}%` }} />
                    {x.n > 0 && <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[0.65rem] font-bold text-navy">{x.n}</span>}
                  </div>
                ))}
              </div>
              <div className="h-px bg-ice-300" />
              <div className="mt-1 flex justify-between text-[0.65rem] text-mist">
                <span>{days[0].d.slice(5)}</span>
                <span>{days[13].d.slice(5)}</span>
              </div>
            </div>
          </Card>
        </div>
        <div className="xl:col-span-2">
          <Card title="المبيعات حسب الدولة" desc="آخر ٣٠ يوماً">
            <div className="space-y-3">
              {perCountry.map(({ c, n, sum }) => (
                <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-ice-200">
                  <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                    <Flag code={c.flag} /> {c.name.ar}
                    {!c.enabled && <span className="text-[0.65rem] text-mist">(متوقف)</span>}
                  </span>
                  <span className="text-end">
                    <span className="block font-bold text-navy">{moneyAr(sum, c)}</span>
                    <span className="block text-[0.7rem] text-mist">{n} طلب</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="آخر الطلبات" actions={<button className="text-sm font-semibold text-gold-deep" onClick={() => go("orders")}>الكل ←</button>}>
          {orders.length === 0 ? (
            <Empty text="لا توجد طلبات بعد." />
          ) : (
            <ul className="divide-y divide-ice-100">
              {orders.slice(0, 6).map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    <span className="block font-sans font-bold text-navy" dir="ltr">{o.number}</span>
                    <span className="text-xs text-mist">{o.customer.name} · {fmtDate(o.createdAt)}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="font-semibold">{moneyAr(o.total, s.countries.find((c) => c.id === o.country))}</span>
                    <Pill s={o.status} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="تنبيهات المخزون" desc={`الكمية ≤ ${s.lowStock}`}>
          {low.length === 0 ? (
            <Empty text="المخزون جيد في كل الدول ✓" />
          ) : (
            <ul className="space-y-2">
              {low.slice(0, 10).map(({ p, c, n }) => (
                <li key={p.id + c.id} className="flex items-center justify-between rounded-xl bg-amber-50 p-2.5 text-sm">
                  <span className="flex items-center gap-2">
                    <Flag code={c.flag} /> {p.name.ar}
                  </span>
                  <span className={`font-bold ${n === 0 ? "text-rose-700" : "text-amber-700"}`}>{n === 0 ? "نفد" : n}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function Customers({ orders, s }: { orders: Order[]; s: ShopSettings }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const m = new Map<string, { name: string; phone: string; email: string; city: string; country: string; n: number; sums: Record<string, number>; last: string }>();
    for (const o of orders) {
      const k = o.customer.phone.replace(/\D/g, "").slice(-9);
      const cur = m.get(k) ?? { name: o.customer.name, phone: o.customer.phone, email: o.customer.email, city: o.customer.city, country: o.country, n: 0, sums: {}, last: o.createdAt };
      cur.n++;
      if (o.status !== "cancelled" && o.status !== "returned") cur.sums[o.country] = (cur.sums[o.country] || 0) + o.total;
      if (o.createdAt > cur.last) cur.last = o.createdAt;
      if (!cur.email && o.customer.email) cur.email = o.customer.email;
      m.set(k, cur);
    }
    const s2 = q.trim().toLowerCase();
    return [...m.values()].filter((c) => !s2 || [c.name, c.phone, c.email, c.city].some((v) => v.toLowerCase().includes(s2))).sort((a, b) => (a.last < b.last ? 1 : -1));
  }, [orders, q]);
  return (
    <Card title="العملاء" desc={`${list.length} عميل (من الطلبات)`}>
      <input className="w-full rounded-xl border border-ice-300 bg-white px-3.5 py-2.5 text-sm" placeholder="بحث…" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.length === 0 ? (
        <Empty text="سيظهر العملاء هنا بعد أول طلب." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-ice-200 bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-ice-50 text-xs text-mist">
              <tr>
                {["العميل", "الجوال", "المدينة", "الطلبات", "إجمالي المشتريات", "آخر طلب"].map((h) => (
                  <th key={h} className="px-3 py-2.5 text-start font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.phone} className="border-t border-ice-100">
                  <td className="px-3 py-2.5">
                    <span className="block font-semibold text-navy">{c.name}</span>
                    {c.email && <span className="text-xs text-mist">{c.email}</span>}
                  </td>
                  <td className="px-3 py-2.5 font-sans" dir="ltr">
                    <a href={`https://wa.me/${c.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener" className="text-emerald-700 hover:underline">{c.phone}</a>
                  </td>
                  <td className="px-3 py-2.5">{c.city}</td>
                  <td className="px-3 py-2.5 font-bold">{c.n}</td>
                  <td className="px-3 py-2.5">
                    {Object.entries(c.sums).map(([cc, v]) => (
                      <span key={cc} className="block">{moneyAr(v, s.countries.find((x) => x.id === cc))}</span>
                    ))}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-mist">{fmtDate(c.last, false)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

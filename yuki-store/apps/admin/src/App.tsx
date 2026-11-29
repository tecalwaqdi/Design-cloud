import { ChangePasswordModal } from "./components/ChangePassword";
import { useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { LoginPage } from "./pages/Login";
import { DashboardPage } from "./pages/Dashboard";
import { ProductsPage } from "./pages/Products";
import { ProductEditPage } from "./pages/ProductEdit";
import { CategoriesPage } from "./pages/Categories";
import { CustomersPage } from "./pages/Customers";
import { StaffPage } from "./pages/Staff";
import { AuditPage } from "./pages/Audit";
import { SettingsPage } from "./pages/Settings";
import { PagesPage } from "./pages/Pages";
import { OrdersPage } from "./pages/Orders";
import { OrderDetailPage } from "./pages/OrderDetail";
import { CouponsPage } from "./pages/Coupons";
import { ReviewsPage } from "./pages/Reviews";
import { CartsPage } from "./pages/Carts";
import { ReportsPage } from "./pages/Reports";
import { MarketingPage } from "./pages/Marketing";
import { OffersPage } from "./pages/Offers";
import { SupportPage } from "./pages/Support";
import { LoyaltyPage } from "./pages/Loyalty";
import { MenusPage } from "./pages/Menus";

const NAV = [
  { to: "/", label: "الرئيسية", icon: "◧", perm: "dashboard.view" },
  { to: "/orders", label: "الطلبات", icon: "▣", perm: "orders.view" },
  { to: "/products", label: "المنتجات", icon: "▦", perm: "products.view" },
  { to: "/categories", label: "الأقسام", icon: "☰", perm: "products.view" },
  { to: "/customers", label: "العملاء", icon: "☺", perm: "customers.view" },
  { to: "/carts", label: "السلات المتروكة", icon: "⛁", perm: "customers.view" },
  { to: "/coupons", label: "الكوبونات", icon: "%", perm: "marketing.edit" },
  { to: "/offers", label: "العروض التلقائية", icon: "🎁", perm: "marketing.edit" },
  { to: "/loyalty", label: "الولاء والإحالة", icon: "⭐", perm: "marketing.edit" },
  { to: "/marketing", label: "التسويق والإعلانات", icon: "◎", perm: "marketing.edit" },
  { to: "/support", label: "الدعم الفني", icon: "✉", perm: "support.edit" },
  { to: "/reviews", label: "التقييمات", icon: "★", perm: "reviews.edit" },
  { to: "/reports", label: "التقارير", icon: "▤", perm: "reports.view" },
  { to: "/staff", label: "الموظفون والصلاحيات", icon: "⚿", perm: "staff.manage" },
  { to: "/audit", label: "سجل الأنشطة", icon: "≡", perm: "audit.view" },
  { to: "/pages", label: "الصفحات والسياسات", icon: "▤", perm: "design.edit" },
  { to: "/menus", label: "القوائم", icon: "☷", perm: "design.edit" },
  { to: "/settings", label: "الإعدادات والهوية", icon: "⚙", perm: "design.edit" },
];

const SOON: string[] = [];

/** Sidebar content, shared by the desktop column and the mobile drawer. */
function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { me, can, logout } = useAuth();
  const [pwOpen, setPwOpen] = useState(false);
  return (
    <>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {NAV.filter((n) => can(n.perm)).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === "/"} onClick={onNavigate} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm md:py-2 ${isActive ? "bg-brand-600 text-white" : "hover:bg-slate-800"}`}>
            <span className="w-4 text-center">{n.icon}</span>
            {n.label}
          </NavLink>
        ))}
        {SOON.length > 0 && <div className="px-3 pb-1 pt-5 text-xs text-slate-500">قريبًا (المراحل القادمة)</div>}
        {SOON.map((s) => (
          <div key={s} className="cursor-not-allowed px-3 py-1.5 text-sm text-slate-500">{s}</div>
        ))}
      </nav>
      <div className="border-t border-slate-800 p-4 text-sm">
        <div className="font-medium text-white">{me?.name}</div>
        <div className="truncate text-xs text-slate-400">{me?.email}</div>
        <div className="mt-3 flex gap-4 text-xs"><button className="text-slate-300 underline" onClick={() => setPwOpen(true)}>🔑 تغيير كلمة المرور</button><button className="text-slate-300 underline" onClick={logout}>تسجيل الخروج</button></div>
        <ChangePasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
      </div>
    </>
  );
}

function Shell() {
  const { can } = useAuth();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const current = NAV.filter((n) => can(n.perm)).find((n) => (n.to === "/" ? loc.pathname === "/" : loc.pathname.startsWith(n.to)));
  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-slate-900 text-slate-200 md:flex">
        <div className="px-6 py-5 text-lg font-bold text-white">يوكي ستور <span className="text-xs font-normal text-slate-400">لوحة التحكم</span></div>
        <SideNav />
      </aside>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-40 bg-black/50 transition-opacity md:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={() => setOpen(false)} />
      <aside className={`fixed inset-y-0 right-0 z-50 flex w-72 max-w-[85vw] flex-col bg-slate-900 text-slate-200 shadow-2xl transition-transform duration-300 md:hidden ${open ? "translate-x-0" : "translate-x-full"}`} aria-hidden={!open}>
        <div className="flex items-center justify-between px-5 py-4">
          <div className="text-lg font-bold text-white">يوكي ستور <span className="text-xs font-normal text-slate-400">لوحة التحكم</span></div>
          <button type="button" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800" onClick={() => setOpen(false)} aria-label="إغلاق القائمة">✕</button>
        </div>
        <SideNav onNavigate={() => setOpen(false)} />
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-white/95 px-3 py-2.5 backdrop-blur md:hidden">
          <button type="button" className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 active:bg-slate-100" onClick={() => setOpen(true)} aria-label="فتح القائمة">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold">{current?.label ?? "لوحة التحكم"}</div>
            <div className="text-[11px] text-slate-400">يوكي ستور</div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-3 sm:p-4 md:p-8">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/coupons" element={<CouponsPage />} />
            <Route path="/marketing" element={<MarketingPage />} />
            <Route path="/offers" element={<OffersPage />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="/loyalty" element={<LoyaltyPage />} />
            <Route path="/menus" element={<MenusPage />} />
            <Route path="/support/:id" element={<SupportPage />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/carts" element={<CartsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:id" element={<ProductEditPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/staff" element={<StaffPage />} />
            <Route path="/audit" element={<AuditPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/pages" element={<PagesPage />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function Gate() {
  const { me, loading } = useAuth();
  if (loading) return <div className="p-10 text-center text-slate-500">جارٍ التحميل…</div>;
  return me ? <Shell /> : <LoginPage />;
}

export function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}

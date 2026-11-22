import { NavLink, Navigate, Route, Routes } from "react-router-dom";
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

function Shell() {
  const { me, can, logout } = useAuth();
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-900 text-slate-200 md:flex">
        <div className="px-6 py-5 text-lg font-bold text-white">يوكي ستور <span className="text-xs font-normal text-slate-400">لوحة التحكم</span></div>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.filter((n) => can(n.perm)).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === "/"} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${isActive ? "bg-brand-600 text-white" : "hover:bg-slate-800"}`}>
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
          <button className="mt-3 text-xs text-slate-300 underline" onClick={logout}>تسجيل الخروج</button>
        </div>
      </aside>
      <div className="flex-1">
        <header className="flex items-center justify-between border-b bg-white px-4 py-3 md:hidden">
          <span className="font-bold">يوكي ستور</span>
          <select className="input w-auto" onChange={(e) => (location.href = e.target.value)} value={location.pathname}>
            {NAV.filter((n) => can(n.perm)).map((n) => <option key={n.to} value={n.to}>{n.label}</option>)}
          </select>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8">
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

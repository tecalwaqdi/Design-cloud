import type { ReactNode } from "react";
import Link from "next/link";
import {
  BarChart3, Boxes, Car, ClipboardList, Cog, CreditCard, FileClock, Gauge, Gavel, Image as ImageIcon, LogOut, MapPin, MessageSquareText, Percent, Shapes, Store, UserCog, Users,
} from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin, can, type Permission } from "@/server/auth";
import { adminLogout } from "../actions";
import { Logo } from "@/components/brand/logo";
import { AdminMobileNav, AdminNav, Toaster, type NavGroup } from "@/components/admin/client";
import { adminRoleLabel } from "@/lib/status";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin("dashboard");
  const [openDisputes, attention] = await Promise.all([
    db.dispute.count({ where: { status: "OPEN" } }),
    db.request.count({ where: { status: "OPEN", createdAt: { lt: new Date(Date.now() - 6 * 3600_000) }, offers: { none: {} } } }),
  ]);
  const all: { title: string; items: { href: string; label: string; icon: ReactNode; p: Permission; badge?: number }[] }[] = [
    { title: "عام", items: [{ href: "/admin", label: "نظرة عامة", icon: <Gauge />, p: "dashboard" }, { href: "/admin/reports", label: "التقارير", icon: <BarChart3 />, p: "reports" }] },
    {
      title: "العمليات",
      items: [
        { href: "/admin/requests", label: "الطلبات", icon: <ClipboardList />, p: "requests", badge: attention },
        { href: "/admin/suppliers", label: "الموردون", icon: <Store />, p: "suppliers" },
        { href: "/admin/customers", label: "العملاء", icon: <Users />, p: "customers" },
        { href: "/admin/disputes", label: "النزاعات", icon: <Gavel />, p: "disputes", badge: openDisputes },
      ],
    },
    {
      title: "المالية",
      items: [
        { href: "/admin/payments", label: "المدفوعات", icon: <CreditCard />, p: "finance" },
        { href: "/admin/commissions", label: "العمولات", icon: <Percent />, p: "finance" },
      ],
    },
    {
      title: "الكتالوج والمحتوى",
      items: [
        { href: "/admin/catalog/parts", label: "القطع", icon: <Boxes />, p: "catalog" },
        { href: "/admin/catalog/categories", label: "الأقسام", icon: <Shapes />, p: "catalog" },
        { href: "/admin/catalog/vehicles", label: "الماركات والموديلات", icon: <Car />, p: "catalog" },
        { href: "/admin/catalog/cities", label: "المدن", icon: <MapPin />, p: "catalog" },
        { href: "/admin/banners", label: "البانرات", icon: <ImageIcon />, p: "content" },
      ],
    },
    {
      title: "النظام",
      items: [
        { href: "/admin/messages", label: "رسائل واتساب", icon: <MessageSquareText />, p: "messages" },
        { href: "/admin/settings", label: "الإعدادات", icon: <Cog />, p: "settings" },
        { href: "/admin/users", label: "المستخدمون", icon: <UserCog />, p: "users" },
        { href: "/admin/audit", label: "سجل التدقيق", icon: <FileClock />, p: "audit" },
      ],
    },
  ];
  const groups: NavGroup[] = all
    .map((g) => ({ title: g.title, items: g.items.filter((i) => can(admin.role, i.p)).map((i) => ({ href: i.href, label: i.label, icon: i.icon, badge: i.badge })) }))
    .filter((g) => g.items.length > 0);
  const user = (
    <div className="flex items-center gap-3">
      <span className="grid size-9 place-items-center rounded-full bg-gold-500 text-sm font-extrabold text-navy-950">{admin.name.slice(0, 1)}</span>
      <div className="leading-tight">
        <p className="text-sm font-bold">{admin.name}</p>
        <p className="text-[11px] opacity-60">{adminRoleLabel[admin.role]}</p>
      </div>
    </div>
  );
  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-navy-950 p-5 text-white lg:flex">
        <Link href="/admin" className="mb-7"><Logo light /></Link>
        <div className="flex-1"><AdminNav groups={groups} /></div>
        <div className="mt-6 flex items-center justify-between rounded-2xl bg-white/6 p-3">
          {user}
          <form action={adminLogout}>
            <button className="grid size-9 place-items-center rounded-xl text-navy-300 hover:bg-white/10 hover:text-white" aria-label="خروج"><LogOut className="size-4.5" /></button>
          </form>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-navy-100 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <Logo compact />
          <AdminMobileNav groups={groups} header={<div className="text-white">{user}</div>} />
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
      <Toaster />
    </div>
  );
}

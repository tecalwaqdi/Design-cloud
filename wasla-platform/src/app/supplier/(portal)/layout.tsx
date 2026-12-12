import type { ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, Ban } from "lucide-react";
import { db } from "@/server/db";
import { requireSupplier } from "@/server/auth";
import { supplierCredit } from "@/server/credit";
import { Logo } from "@/components/brand/logo";
import { SupplierMobileNav, SupplierNav } from "@/components/supplier/portal-client";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SupplierPortalLayout({ children }: { children: ReactNode }) {
  const supplier = await requireSupplier();
  const [credit, newCount, toConfirm] = await Promise.all([
    supplierCredit(supplier.id),
    db.requestRouting.count({
      where: { supplierId: supplier.id, status: { in: ["NOTIFIED", "VIEWED"] }, tokenExpiresAt: { gt: new Date() }, request: { status: { in: ["OPEN", "HAS_OFFERS"] } } },
    }),
    db.request.count({ where: { status: "REVEALED", supplierAnswer: null, selectedOffer: { supplierId: supplier.id } } }),
  ]);
  const badges = { "/supplier/requests": newCount, "/supplier/deals": toConfirm };
  const suspended = supplier.status === "SUSPENDED" || credit.blocked;
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col bg-navy-950 p-5 text-white lg:flex">
        <Link href="/supplier"><Logo light /></Link>
        <div className="my-6 rounded-2xl bg-white/6 p-4">
          <p className="text-xs text-navy-300">{supplier.code}</p>
          <p className="mt-0.5 font-bold">{supplier.name}</p>
          <p className="text-xs text-navy-300">{supplier.city.name}</p>
        </div>
        <SupplierNav badges={badges} />
      </aside>
      <div className="min-w-0 pb-24 lg:pb-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-navy-100 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <Logo />
          <span className="text-xs font-semibold text-navy-500">{supplier.name}</span>
        </header>
        {suspended ? (
          <div className="flex flex-wrap items-center gap-3 bg-red-600 px-5 py-3 text-sm font-semibold text-white">
            <Ban className="size-5" /> الحساب موقوف عن استقبال الطلبات — المستحقات {money(credit.outstanding)}
            <Link href="/supplier/dues" className="rounded-lg bg-white px-3 py-1 text-red-700">سداد الآن</Link>
          </div>
        ) : credit.warn ? (
          <div className="flex flex-wrap items-center gap-3 bg-gold-100 px-5 py-3 text-sm font-semibold text-gold-800">
            <AlertTriangle className="size-5" /> اقتربت من حد المديونية ({Math.round(credit.usage * 100)}٪)
            <Link href="/supplier/dues" className="rounded-lg bg-navy-950 px-3 py-1 text-white">سداد</Link>
          </div>
        ) : null}
        <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
      <SupplierMobileNav badges={badges} />
    </div>
  );
}

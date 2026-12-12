import type { Metadata } from "next";
import { db } from "@/server/db";
import { getCustomer } from "@/server/auth";
import { getMakeOptions } from "@/server/catalog";
import { RequestWizard } from "@/components/site/request-wizard";
import { displayPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "إنشاء طلب" };
export const dynamic = "force-dynamic";

export default async function RequestPage({ searchParams }: { searchParams: Promise<{ custom?: string }> }) {
  const sp = await searchParams;
  const [makes, cities, customer] = await Promise.all([
    getMakeOptions(),
    db.city.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    getCustomer(),
  ]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-navy-950">طلب عرض سعر</h1>
        <p className="mt-1 text-navy-400">يصل طلبك لموردي مدينتك وتصلك العروض على واتساب</p>
      </div>
      <RequestWizard makes={makes} cities={cities} signedInPhone={customer ? displayPhone(customer.phone) : null} defaultCityId={customer?.cityId} customPrefill={sp.custom?.slice(0, 80)} />
    </div>
  );
}

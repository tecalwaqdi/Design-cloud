import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { requireAdmin } from "@/server/auth";
import { PageTitle } from "@/components/ui/stat";
import { SupplierForm } from "@/components/admin/supplier-form";

export const metadata: Metadata = { title: "إضافة مورد — الإدارة" };

export default async function NewSupplier() {
  await requireAdmin("suppliers");
  return (
    <>
      <Link href="/admin/suppliers" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-500 hover:text-navy-900"><ArrowRight className="size-4" /> الموردون</Link>
      <PageTitle title="إضافة مورد" subtitle="سيتمكن المورد من الدخول برقم الجوال واستقبال الطلبات فور الحفظ" />
      <SupplierForm />
    </>
  );
}

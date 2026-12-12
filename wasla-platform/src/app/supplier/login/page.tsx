import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSupplier } from "@/server/auth";
import { SupplierLogin } from "@/components/supplier/portal-client";
import { Logo } from "@/components/brand/logo";
import { PartArt } from "@/components/illustrations/part-art";

export const metadata: Metadata = { title: "بوابة المورد", robots: { index: false } };

export default async function SupplierLoginPage() {
  if (await getSupplier()) redirect("/supplier");
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <Logo />
          <h1 className="mt-8 text-2xl font-extrabold text-navy-950">بوابة المورد</h1>
          <p className="mb-6 mt-1 text-sm text-navy-400">للموردين المعتمدين لدى المنصة</p>
          <SupplierLogin />
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-navy-950 lg:block">
        <div className="bg-grid absolute inset-0" />
        <div className="absolute -left-20 -top-20 size-96 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 size-96 rounded-full bg-navy-500/30 blur-3xl" />
        <div className="relative grid h-full place-items-center">
          <div className="relative size-[420px]">
            <div className="absolute inset-0 animate-spin-slow rounded-full border border-dashed border-white/15" />
            <PartArt name="brake-disc" float className="absolute inset-16" />
            <PartArt name="turbo" float className="absolute -right-4 top-6 size-28" />
            <PartArt name="spark-plug" float className="absolute bottom-6 left-0 size-24" />
          </div>
        </div>
      </div>
    </div>
  );
}

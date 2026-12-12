import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/server/auth";
import { Logo } from "@/components/brand/logo";
import { AdminLoginForm } from "./form";

export const metadata: Metadata = { title: "دخول الإدارة", robots: { index: false } };

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-navy-950 px-4">
      <div className="bg-grid absolute inset-0" />
      <div className="absolute -right-32 -top-32 size-[520px] rounded-full bg-gold-500/15 blur-3xl" />
      <div className="absolute -bottom-40 -left-24 size-[520px] rounded-full bg-navy-500/25 blur-3xl" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex justify-center"><Logo light /></div>
        <div className="rounded-3xl bg-white p-7 shadow-lift">
          <h1 className="text-xl font-extrabold text-navy-950">لوحة الإدارة</h1>
          <p className="mb-6 mt-1 text-sm text-navy-400">دخول فريق المنصة</p>
          <AdminLoginForm />
        </div>
      </div>
    </div>
  );
}

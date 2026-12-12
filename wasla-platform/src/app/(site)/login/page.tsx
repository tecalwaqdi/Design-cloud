import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCustomer } from "@/server/auth";
import { CustomerLogin } from "@/components/site/login-panel";
import { PartArt } from "@/components/illustrations/part-art";
import { LogoMark } from "@/components/brand/logo";

export const metadata: Metadata = { title: "تسجيل الدخول" };

function safeNext(n?: string) {
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/my";
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getCustomer()) redirect(next);
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:px-6">
      <div className="rounded-3xl border border-navy-100 bg-white p-7 shadow-lift md:p-9">
        <LogoMark className="size-12" />
        <h1 className="mt-5 text-2xl font-extrabold text-navy-950">تسجيل الدخول</h1>
        <p className="mb-6 mt-1 text-sm text-navy-400">بدون كلمة مرور — رمز تحقق على واتساب</p>
        <CustomerLogin next={next} />
      </div>
      <div className="relative hidden aspect-square md:block">
        <div className="absolute inset-8 rounded-full bg-gradient-to-br from-navy-100 to-gold-100" />
        <div className="absolute inset-0 animate-spin-slow rounded-full border border-dashed border-navy-200" />
        <PartArt name="wheel" float className="absolute inset-16" />
      </div>
    </div>
  );
}

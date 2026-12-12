"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CheckCircle2, CreditCard, Gauge, Handshake, Inbox, LogOut, Send, Store, Wallet, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { PhoneOtp } from "@/components/site/phone-otp";
import { Button } from "@/components/ui/button";
import { Input, Field } from "@/components/ui/form";
import { StatefulForm } from "@/components/ui/stateful-form";
import { SubmitButton } from "@/components/ui/submit";
import { sendSupplierOtp, verifySupplierOtp, answerSale, payDues, updateSupplierProfile, logoutSupplier } from "@/app/supplier/actions";

export const supplierNav = [
  { href: "/supplier", label: "الرئيسية", icon: Gauge },
  { href: "/supplier/requests", label: "الطلبات الواردة", icon: Inbox },
  { href: "/supplier/offers", label: "عروضي", icon: Send },
  { href: "/supplier/deals", label: "الصفقات", icon: Handshake },
  { href: "/supplier/dues", label: "المستحقات", icon: Wallet },
  { href: "/supplier/profile", label: "بيانات المتجر", icon: Store },
];

function isActive(path: string, href: string) {
  return href === "/supplier" ? path === href : path.startsWith(href);
}

export function SupplierNav({ badges }: { badges: Record<string, number> }) {
  const path = usePathname();
  return (
    <nav className="space-y-1">
      {supplierNav.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition",
            isActive(path, n.href) ? "bg-white/12 text-white shadow-inner" : "text-navy-200 hover:bg-white/6 hover:text-white",
          )}
        >
          <n.icon className="size-4.5" />
          <span className="flex-1">{n.label}</span>
          {badges[n.href] ? <span className="rounded-full bg-gold-500 px-2 py-0.5 text-[11px] font-bold text-navy-950">{badges[n.href]}</span> : null}
        </Link>
      ))}
      <form action={logoutSupplier}>
        <button className="mt-4 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-navy-300 hover:bg-white/6 hover:text-white">
          <LogOut className="size-4.5" /> خروج
        </button>
      </form>
    </nav>
  );
}

export function SupplierMobileNav({ badges }: { badges: Record<string, number> }) {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-navy-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      {supplierNav.map((n) => (
        <Link key={n.href} href={n.href} className={cn("relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold", isActive(path, n.href) ? "text-navy-950" : "text-navy-400")}>
          <n.icon className="size-5" />
          {n.label.split(" ")[0]}
          {badges[n.href] ? <span className="absolute right-1/4 top-1 size-2 rounded-full bg-gold-500" /> : null}
        </Link>
      ))}
    </nav>
  );
}

export function SupplierLogin() {
  const router = useRouter();
  return (
    <PhoneOtp
      send={sendSupplierOtp}
      verify={verifySupplierOtp}
      onVerified={() => {
        router.replace("/supplier");
        router.refresh();
      }}
      cta="دخول البوابة"
    />
  );
}

export function SaleAnswer({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const go = (a: "YES" | "NO") =>
    start(async () => {
      const r = await answerSale(requestId, a);
      setMsg(r);
      if (r.ok) router.refresh();
    });
  if (msg?.ok) return <p className="text-sm font-semibold text-emerald-700">{msg.ok}</p>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold text-navy-700">هل تمت عملية البيع؟</span>
      <Button size="sm" variant="success" disabled={pending} onClick={() => go("YES")}><CheckCircle2 className="size-4" /> نعم</Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => go("NO")}><XCircle className="size-4" /> لا</Button>
      {msg?.error && <span className="text-sm text-red-600">{msg.error}</span>}
    </div>
  );
}

export function PayDuesButton({ amount, disabled }: { amount: string; disabled?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  return (
    <div className="space-y-2">
      <Button
        size="lg"
        className="w-full"
        disabled={pending || disabled}
        onClick={() =>
          start(async () => {
            const r = await payDues();
            if (r.url) window.location.assign(r.url);
            else {
              setMsg(r);
              router.refresh();
            }
          })
        }
      >
        <CreditCard className="size-5" /> {pending ? "جارٍ التحويل..." : `سداد ${amount}`}
      </Button>
      {msg?.error && <p className="text-sm text-red-600">{msg.error}</p>}
      {msg?.ok && <p className="text-sm text-emerald-700">{msg.ok}</p>}
    </div>
  );
}

export function ProfileForm({ initial }: { initial: { workingHours: string; mapUrl: string; email: string } }) {
  const router = useRouter();
  return (
    <StatefulForm action={updateSupplierProfile} className="space-y-4" onSuccess={() => router.refresh()}>
      <Field label="ساعات العمل"><Input name="workingHours" defaultValue={initial.workingHours} placeholder="مثال: 8 ص – 11 م" maxLength={80} /></Field>
      <Field label="رابط الموقع على الخريطة"><Input name="mapUrl" dir="ltr" defaultValue={initial.mapUrl} placeholder="https://maps.google.com/..." /></Field>
      <Field label="البريد الإلكتروني"><Input name="email" dir="ltr" type="email" defaultValue={initial.email} /></Field>
      <SubmitButton>حفظ</SubmitButton>
    </StatefulForm>
  );
}

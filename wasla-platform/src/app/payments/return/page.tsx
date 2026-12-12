import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2, Hourglass, XCircle } from "lucide-react";
import { db } from "@/server/db";
import { verifyPayment } from "@/server/payments";
import { AutoRedirect } from "@/components/site/auto-redirect";
import { LogoMark } from "@/components/brand/logo";

export const metadata: Metadata = { title: "نتيجة الدفع", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PaymentReturn({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  const result = ref ? await verifyPayment(ref) : { state: "missing" as const };
  const payment = ref ? await db.payment.findUnique({ where: { reference: ref }, include: { request: { select: { code: true } } } }) : null;
  const back = payment?.purpose === "COMMISSION_SETTLEMENT" ? "/supplier/dues" : payment?.request ? `/my/requests/${payment.request.code}` : "/";
  const state = result.state;

  const view =
    state === "PAID"
      ? { icon: <CheckCircle2 className="size-16 text-emerald-500" />, title: "تم الدفع بنجاح", text: payment?.purpose === "OPENING_FEE" ? "تم فتح العرض — جارٍ عرض بيانات المورد" : "تم سداد المستحقات", tone: "bg-emerald-50" }
      : state === "PENDING"
        ? { icon: <Hourglass className="size-16 animate-pulse text-gold-500" />, title: "جارٍ التحقق من الدفع", text: "لن نكشف أي بيانات قبل تأكيد البوابة", tone: "bg-gold-50" }
        : { icon: <XCircle className="size-16 text-red-500" />, title: state === "EXPIRED" ? "انتهت مهلة الدفع" : state === "missing" ? "عملية غير موجودة" : "لم تكتمل عملية الدفع", text: "العرض متاح ويمكنك المحاولة مرة أخرى", tone: "bg-red-50" };

  return (
    <div className="grid min-h-dvh place-items-center bg-surface px-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-lift ring-1 ring-navy-100">
        <LogoMark className="mx-auto size-10" />
        <div className={`mx-auto mt-6 grid size-28 place-items-center rounded-full ${view.tone}`}>{view.icon}</div>
        <h1 className="mt-6 text-2xl font-extrabold text-navy-950">{view.title}</h1>
        <p className="mt-2 text-navy-500">{view.text}</p>
        <Link href={back} className="mt-8 inline-flex h-12 items-center rounded-2xl bg-navy-900 px-8 font-bold text-white hover:bg-navy-800">متابعة</Link>
        {state === "PAID" && <AutoRedirect to={back} />}
        {state === "PENDING" && <AutoRedirect refresh ms={3000} />}
      </div>
    </div>
  );
}

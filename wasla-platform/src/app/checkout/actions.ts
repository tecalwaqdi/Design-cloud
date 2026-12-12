"use server";
import { redirect } from "next/navigation";
import { db } from "@/server/db";

function luhn(num: string) {
  let sum = 0;
  let dbl = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = Number(num[i]);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

/** محاكاة معالجة البطاقة لدى بوابة الدفع (بيئة تجريبية) */
export async function sandboxCharge(ref: string, method: string, card: string): Promise<{ error?: string }> {
  const payment = await db.payment.findUnique({ where: { reference: ref } });
  if (!payment || payment.provider !== "sandbox") return { error: "عملية غير موجودة" };
  if (payment.status !== "PENDING") redirect(`/payments/return?ref=${encodeURIComponent(ref)}`);
  if (payment.expiresAt < new Date()) return { error: "انتهت مهلة الدفع لهذه العملية" };

  let status = "captured";
  let message: string | null = null;
  let last4: string | null = null;
  if (method !== "Apple Pay") {
    const digits = card.replace(/\D/g, "");
    if (digits.length < 15 || digits.length > 19 || !luhn(digits)) return { error: "رقم البطاقة غير صحيح" };
    last4 = digits.slice(-4);
    if (digits === "4000000000000002") {
      status = "failed";
      message = "رفض البنك المصدر العملية";
    }
  }
  await db.gatewayCharge.create({ data: { paymentId: payment.id, status, method, last4, message } });
  redirect(`/payments/return?ref=${encodeURIComponent(ref)}`);
}

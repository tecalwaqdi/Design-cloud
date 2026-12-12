import "server-only";
import type { Payment } from "@prisma/client";
import { db } from "./db";

export type GatewayStatus = { status: "paid" | "failed" | "pending"; method?: string; message?: string };

export interface PaymentGateway {
  name: string;
  checkoutUrl(payment: Payment): string;
  fetchStatus(payment: Payment): Promise<GatewayStatus>;
}

/**
 * بوابة تجريبية (Sandbox) تحاكي صفحة الدفع المستضافة لدى البوابة.
 * لربط بوابة حقيقية (مدى/فيزا/Apple Pay) يُضاف تنفيذ جديد لنفس الواجهة ويُختار عبر PAYMENT_PROVIDER.
 */
const sandbox: PaymentGateway = {
  name: "sandbox",
  checkoutUrl: (p) => `/checkout/${p.reference}`,
  async fetchStatus(p) {
    const charge = await db.gatewayCharge.findFirst({ where: { paymentId: p.id }, orderBy: { createdAt: "desc" } });
    if (!charge) return { status: "pending" };
    if (charge.status === "captured") return { status: "paid", method: charge.method };
    return { status: "failed", method: charge.method, message: charge.message ?? "رُفضت العملية" };
  },
};

const gateways: Record<string, PaymentGateway> = { sandbox };

export function gateway(name?: string): PaymentGateway {
  return gateways[name ?? process.env.PAYMENT_PROVIDER ?? "sandbox"] ?? sandbox;
}

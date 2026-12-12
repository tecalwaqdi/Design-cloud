import "server-only";
import { db } from "./db";
import { getSettings, type PlatformSettings } from "./settings";
import { toNumber, round2 } from "@/lib/utils";

export type CreditState = {
  outstanding: number;
  accrued: number;
  confirmed: number;
  count: number;
  balance: number;
  limitAmount: number;
  limitCount: number;
  usage: number;
  warn: boolean;
  blocked: boolean;
};

export async function supplierCredit(supplierId: string, settings?: PlatformSettings): Promise<CreditState> {
  const s = settings ?? (await getSettings());
  const [supplier, groups] = await Promise.all([
    db.supplier.findUniqueOrThrow({ where: { id: supplierId }, select: { creditLimit: true, creditCount: true, creditBalance: true } }),
    db.commission.groupBy({
      by: ["status"],
      where: { supplierId, status: { in: ["ACCRUED", "CONFIRMED"] } },
      _sum: { amount: true },
      _count: true,
    }),
  ]);
  const accrued = toNumber(groups.find((g) => g.status === "ACCRUED")?._sum.amount);
  const confirmed = toNumber(groups.find((g) => g.status === "CONFIRMED")?._sum.amount);
  const count = groups.reduce((a, g) => a + g._count, 0);
  const balance = toNumber(supplier.creditBalance);
  const outstanding = Math.max(0, round2(accrued + confirmed - balance));
  const limitAmount = supplier.creditLimit !== null ? toNumber(supplier.creditLimit) : s.credit.amount;
  const limitCount = supplier.creditCount ?? s.credit.count;
  const usageAmount = limitAmount > 0 ? outstanding / limitAmount : 0;
  const usageCount = limitCount > 0 ? count / limitCount : 0;
  const usage = Math.min(1.5, Math.max(usageAmount, usageCount));
  const blocked = (limitAmount > 0 && outstanding >= limitAmount) || (limitCount > 0 && count >= limitCount);
  return {
    outstanding,
    accrued,
    confirmed,
    count,
    balance,
    limitAmount,
    limitCount,
    usage,
    warn: !blocked && usage * 100 >= s.credit.warnPercent,
    blocked,
  };
}

/** يعيد معرفات الموردين المحجوبين بسبب حد المديونية من بين القائمة */
export async function blockedSupplierIds(ids: string[], settings: PlatformSettings) {
  if (ids.length === 0) return new Set<string>();
  const blocked = new Set<string>();
  const states = await Promise.all(ids.map((id) => supplierCredit(id, settings).then((c) => [id, c] as const)));
  for (const [id, c] of states) if (c.blocked) blocked.add(id);
  return blocked;
}

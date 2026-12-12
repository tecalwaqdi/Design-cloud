import "server-only";
import { db } from "./db";

export type PlatformSettings = {
  platformName: string;
  supportPhone: string;
  supportEmail: string;
  vatPercent: number;
  openingFee: { mode: "fixed" | "percent"; fixed: number; percent: number; min: number; max: number };
  commission: { mode: "fixed" | "percent"; fixed: number; percent: number };
  credit: { amount: number; count: number; warnPercent: number };
  routing: { maxSuppliers: number; extraWave: number };
  timing: {
    requestExpiryHours: number;
    supplierReminderHours: number;
    noOffersCheckHours: number;
    offerValidityHours: number;
    paymentWindowMinutes: number;
    confirmAfterHours: number;
    noReplyDefaultDays: number;
  };
  messaging: { quietStart: number; quietEnd: number; maxPerDay: number };
  launchCities: string[];
};

export const defaultSettings: PlatformSettings = {
  platformName: "وصلة",
  supportPhone: "920000000",
  supportEmail: "support@wasla.sa",
  vatPercent: 15,
  openingFee: { mode: "fixed", fixed: 19, percent: 3, min: 15, max: 60 },
  commission: { mode: "percent", fixed: 20, percent: 5 },
  credit: { amount: 500, count: 8, warnPercent: 80 },
  routing: { maxSuppliers: 8, extraWave: 5 },
  timing: {
    requestExpiryHours: 72,
    supplierReminderHours: 3,
    noOffersCheckHours: 6,
    offerValidityHours: 48,
    paymentWindowMinutes: 30,
    confirmAfterHours: 24,
    noReplyDefaultDays: 7,
  },
  messaging: { quietStart: 23, quietEnd: 7, maxPerDay: 15 },
  launchCities: [],
};

function merge<T extends Record<string, unknown>>(base: T, patch: unknown): T {
  if (!patch || typeof patch !== "object") return base;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(patch as Record<string, unknown>)) {
    const b = (base as Record<string, unknown>)[k];
    if (b && typeof b === "object" && !Array.isArray(b) && v && typeof v === "object" && !Array.isArray(v)) {
      out[k] = merge(b as Record<string, unknown>, v);
    } else if (v !== undefined && v !== null) {
      out[k] = v;
    }
  }
  return out as T;
}

export async function getSettings(): Promise<PlatformSettings> {
  const row = await db.setting.findUnique({ where: { key: "platform" } });
  return merge(defaultSettings as unknown as Record<string, unknown>, row?.value) as unknown as PlatformSettings;
}

export async function saveSettings(value: PlatformSettings) {
  await db.setting.upsert({
    where: { key: "platform" },
    create: { key: "platform", value: value as unknown as object },
    update: { value: value as unknown as object },
  });
}

export function computeOpeningFee(s: PlatformSettings, offerTotal: number) {
  const f = s.openingFee;
  if (f.mode === "fixed") return f.fixed;
  const v = (offerTotal * f.percent) / 100;
  return Math.round(Math.min(f.max, Math.max(f.min, v)) * 100) / 100;
}

export function computeCommission(s: PlatformSettings, offerTotal: number, supplierRate?: number | null) {
  if (supplierRate !== null && supplierRate !== undefined) {
    return { amount: Math.round(offerTotal * supplierRate) / 100, rate: supplierRate };
  }
  if (s.commission.mode === "fixed") return { amount: s.commission.fixed, rate: null };
  return { amount: Math.round(offerTotal * s.commission.percent) / 100, rate: s.commission.percent };
}

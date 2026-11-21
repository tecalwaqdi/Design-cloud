import { eq } from "drizzle-orm";
import { z, type ZodType, type ZodTypeDef } from "zod";
import { getDb, schema } from "./db";

export async function getSetting<T>(d1: D1Database, key: string, s: ZodType<T, ZodTypeDef, unknown>, fallback: T): Promise<T> {
  const row = await getDb(d1).select().from(schema.settings).where(eq(schema.settings.key, key)).get();
  if (!row) return fallback;
  const parsed = s.safeParse(row.value);
  return parsed.success ? parsed.data : fallback;
}

export async function putSetting(d1: D1Database, key: string, value: unknown) {
  await getDb(d1)
    .insert(schema.settings)
    .values({ key, value, updatedAt: Date.now() })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedAt: Date.now() } });
}

export const otpSettingsSchema = z.object({
  preferredChannel: z.enum(["whatsapp", "sms"]).default("whatsapp"),
  /** Country calling codes allowed to sign in (without "+"). */
  allowedCountryCodes: z.array(z.string().regex(/^\d{1,4}$/)).min(1).default(["966"]),
  codeTtlMinutes: z.number().int().min(2).max(15).default(5),
  maxSendsPerPhonePer15m: z.number().int().min(1).max(10).default(3),
  maxSendsPerIpPerHour: z.number().int().min(1).max(100).default(10),
});
export type OtpSettings = z.infer<typeof otpSettingsSchema>;
export const DEFAULT_OTP_SETTINGS: OtpSettings = otpSettingsSchema.parse({});

import type { Permission } from "@yuki/shared";

export interface Env {
  DB: D1Database;
  ENVIRONMENT: "development" | "staging" | "production";
  /** 32-byte base64 key for AES-GCM field encryption and HMAC of OTP codes. */
  DATA_KEY: string;
  /** One-time token required to create the first owner account. */
  SETUP_TOKEN?: string;
  /** When "true" (never in production) OTP codes are returned in the API response for testing. */
  DEV_OTP_ECHO?: string;
  WHATSAPP_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_OTP_TEMPLATE?: string;
  TAQNYAT_TOKEN?: string;
  TAQNYAT_SENDER?: string;
  /** Optional fallback; normally the Zero key is entered (encrypted) from the admin panel. */
  ZERO_API_KEY?: string;
}

export interface StaffCtx {
  id: string;
  name: string;
  email: string;
  roleId: string;
  isOwner: boolean;
  permissions: Set<Permission>;
  sessionId: string;
}

export interface CustomerCtx {
  id: string;
  phone: string;
  sessionId: string;
}

export type AppEnv = {
  Bindings: Env;
  Variables: { staff: StaffCtx; customer: CustomerCtx };
};

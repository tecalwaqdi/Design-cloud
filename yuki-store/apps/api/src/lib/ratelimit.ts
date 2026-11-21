import { ApiError } from "./http";

/** Atomic fixed-window counter in D1. Throws 429 when the limit is exceeded. */
export async function rateLimit(d1: D1Database, key: string, limit: number, windowMs: number): Promise<void> {
  const now = Date.now();
  const row = await d1
    .prepare(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?1, 1, ?2)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at <= ?3 THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= ?3 THEN ?2 ELSE rate_limits.reset_at END
       RETURNING count, reset_at`,
    )
    .bind(key, now + windowMs, now)
    .first<{ count: number; reset_at: number }>();
  if (row && row.count > limit) {
    const mins = Math.max(1, Math.ceil((row.reset_at - now) / 60000));
    throw new ApiError(429, "rate_limited", `محاولات كثيرة، حاول بعد ${mins} دقيقة`);
  }
}

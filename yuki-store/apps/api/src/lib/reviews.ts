import { z } from "zod";
import type { Env } from "../env";

export const reviewSettingsSchema = z.object({
  /** Publish automatically when rating ≥ threshold; otherwise reviews wait for moderation. */
  autoPublish: z.boolean().default(true),
  autoPublishMinRating: z.number().int().min(1).max(5).default(4),
  requestText: z.string().default("رأيك يهمنا ⭐ قيّم طلبك وساعد غيرك يختار بثقة"),
});
export const DEFAULT_REVIEW_SETTINGS = reviewSettingsSchema.parse({});

/** Recomputes the product's cached rating from published reviews. */
export async function refreshProductRating(env: Env, productId: string) {
  await env.DB.prepare(
    "UPDATE products SET rating_avg_x100 = coalesce((SELECT round(avg(rating)*100) FROM reviews WHERE product_id=?1 AND status='published'),0), rating_count = (SELECT count(*) FROM reviews WHERE product_id=?1 AND status='published') WHERE id=?1",
  ).bind(productId).run();
}

/** Once a customer has a real name, replace the placeholder author ("عميل 127") on their reviews. */
export async function syncReviewAuthor(d1: D1Database, customerId: string, name: string | null | undefined) {
  const n = name?.trim();
  if (!n) return;
  await d1.prepare("UPDATE reviews SET author_name = ? WHERE customer_id = ? AND author_name LIKE 'عميل %'").bind(n.slice(0, 80), customerId).run();
}

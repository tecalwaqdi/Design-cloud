import { z } from "zod";
import { getSetting } from "./settings";

/** Products and categories excluded from the ad-platform product feed (still sold in the store). */
export const feedExclusionsSchema = z.object({
  hiddenProducts: z.array(z.string().max(64)).max(2000).default([]),
  hiddenCategories: z.array(z.string().max(64)).max(500).default([]),
});
export type FeedExclusions = z.infer<typeof feedExclusionsSchema>;
export const getFeedExclusions = (d1: D1Database) => getSetting(d1, "feed_exclusions", feedExclusionsSchema, { hiddenProducts: [], hiddenCategories: [] });

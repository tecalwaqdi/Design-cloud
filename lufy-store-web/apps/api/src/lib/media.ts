import { eq, isNull } from "drizzle-orm";
import { z } from "zod";
import type { Env } from "../env";
import { toB64 } from "./crypto";
import { getDb, schema } from "./db";
import { getSetting, putSetting } from "./settings";

/**
 * Images stored inside the store's own database (served from /media/:id), so the store no longer depends on
 * images hosted elsewhere (e.g. the old Salla CDN). D1 values are capped at 2 MB, so images up to 1.4 MB.
 */
export const MAX_STORED_BYTES = 1_400_000;

export function sniffImage(bytes: Uint8Array): string | null {
  const h = [...bytes.slice(0, 12)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (h.startsWith("89504e47")) return "image/png";
  if (h.startsWith("ffd8ff")) return "image/jpeg";
  if (h.startsWith("47494638")) return "image/gif";
  if (h.startsWith("52494646") && h.slice(16, 24) === "57454250") return "image/webp";
  return null;
}

export async function storeImage(env: Env, bytes: Uint8Array, name = ""): Promise<string> {
  const mime = sniffImage(bytes);
  if (!mime) throw new Error("not an image");
  if (bytes.length > MAX_STORED_BYTES) throw new Error(`too large (${Math.round(bytes.length / 1024)} KB)`);
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  await env.DB.prepare("INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)").bind(`media:${id}`, JSON.stringify({ mime, b64: toB64(bytes), name }), Date.now()).run();
  return `/media/${id}`;
}

const jobSchema = z.object({
  status: z.enum(["idle", "running", "done"]).default("idle"),
  startedAt: z.number().nullable().default(null),
  finishedAt: z.number().nullable().default(null),
  moved: z.number().default(0),
  failed: z.array(z.object({ url: z.string(), error: z.string() })).default([]),
  /** external url → local /media path (dedupes repeated images) */
  map: z.record(z.string(), z.string()).default({}),
});
export type MediaJob = z.infer<typeof jobSchema>;
const getJob = (env: Env) => getSetting(env.DB, "media_import", jobSchema, jobSchema.parse({}));

const isExternal = (u: string | null | undefined) => !!u && /^https?:\/\//i.test(u);

/** All external image URLs still referenced by products and categories. */
export async function externalImageUrls(env: Env): Promise<string[]> {
  const db = getDb(env.DB);
  const [prods, cats] = await Promise.all([
    db.select({ images: schema.products.images }).from(schema.products).where(isNull(schema.products.deletedAt)),
    db.select({ url: schema.categories.imageUrl }).from(schema.categories),
  ]);
  const set = new Set<string>();
  for (const p of prods) for (const i of p.images) if (isExternal(i.url)) set.add(i.url);
  for (const c of cats) if (isExternal(c.url)) set.add(c.url);
  return [...set];
}

export async function startMediaImport(env: Env) {
  const job = await getJob(env);
  if (job.status === "running") return job;
  const next: MediaJob = { ...job, status: "running", startedAt: Date.now(), finishedAt: null, moved: 0, failed: [] };
  await putSetting(env.DB, "media_import", next);
  return next;
}

/** Rewrites every reference of `from` to `to` (products, categories, past order lines). */
async function rewrite(env: Env, from: string, to: string) {
  const db = getDb(env.DB);
  const rows = await db.select({ id: schema.products.id, images: schema.products.images }).from(schema.products);
  for (const r of rows) {
    if (!r.images.some((i) => i.url === from)) continue;
    await db.update(schema.products).set({ images: r.images.map((i) => (i.url === from ? { ...i, url: to } : i)) }).where(eq(schema.products.id, r.id));
  }
  await env.DB.batch([
    env.DB.prepare("UPDATE categories SET image_url=? WHERE image_url=?").bind(to, from),
    env.DB.prepare("UPDATE order_items SET image=? WHERE image=?").bind(to, from),
  ]);
}

/** Moves up to `limit` external images per call. Called by the cron while a job is running. */
export async function runMediaImport(env: Env, limit = 8): Promise<MediaJob | null> {
  const job = await getJob(env);
  if (job.status !== "running") return null;
  const failedUrls = new Set(job.failed.map((f) => f.url));
  const todo = (await externalImageUrls(env)).filter((u) => !failedUrls.has(u));
  for (const url of todo.slice(0, limit)) {
    try {
      let local = job.map[url];
      if (!local) {
        const res = await fetch(url, { headers: { accept: "image/avif,image/webp,image/jpeg,image/png,image/*" }, signal: AbortSignal.timeout(15_000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const len = Number(res.headers.get("content-length") || 0);
        if (len > MAX_STORED_BYTES) throw new Error(`too large (${Math.round(len / 1024)} KB)`);
        local = await storeImage(env, new Uint8Array(await res.arrayBuffer()), url.split("/").pop()?.slice(0, 80) ?? "");
        job.map[url] = local;
      }
      await rewrite(env, url, local);
      job.moved++;
    } catch (e) {
      job.failed.push({ url, error: String((e as Error).message ?? e).slice(0, 120) });
    }
  }
  const left = todo.length - Math.min(todo.length, limit);
  if (left <= 0) {
    job.status = "done";
    job.finishedAt = Date.now();
  }
  await putSetting(env.DB, "media_import", job);
  return job;
}

export async function mediaImportStatus(env: Env) {
  const [job, ext] = await Promise.all([getJob(env), externalImageUrls(env)]);
  return { status: job.status, startedAt: job.startedAt, finishedAt: job.finishedAt, moved: job.moved, failed: job.failed, external: ext.length };
}

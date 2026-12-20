import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { audit } from "../lib/audit";
import { fromB64 } from "../lib/crypto";
import { ApiError, parseJson } from "../lib/http";
import { requireStaff } from "../lib/session";
import { mediaImportStatus, runMediaImport, startMediaImport } from "../lib/media";

/**
 * Small images (logo, favicon, category images) stored in D1 until R2 is enabled.
 * Raster formats only (SVG can carry scripts). Served immutable under a versioned id.
 */
const MAX_BYTES = 450 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export const adminMedia = new Hono<AppEnv>().post("/media", requireStaff(["design.edit", "products.edit"]), async (c) => {
  const { dataUrl, name } = await parseJson(c, z.object({ dataUrl: z.string().max(700_000), name: z.string().max(80).default("") }));
  const m = dataUrl.match(/^data:([a-z/+.-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!m || !ALLOWED.includes(m[1]!)) throw new ApiError(422, "bad_image", "الصيغ المسموحة: PNG أو JPG أو WEBP");
  const bytes = fromB64(m[2]!);
  if (bytes.length > MAX_BYTES) throw new ApiError(422, "too_large", "حجم الصورة يتجاوز 450 كيلوبايت، صغّرها ثم أعد المحاولة");
  // magic-number check (don't trust the declared type)
  const sig = [...bytes.slice(0, 4)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const ok = sig.startsWith("89504e47") || sig.startsWith("ffd8ff") || sig === "52494646" || sig.startsWith("47494638");
  if (!ok) throw new ApiError(422, "bad_image", "الملف ليس صورة صالحة");
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  await c.env.DB.prepare("INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)").bind(`media:${id}`, JSON.stringify({ mime: m[1], b64: m[2], name }), Date.now()).run();
  await audit(c, "media.upload", "media", id, null, { name, bytes: bytes.length });
  return c.json({ id, url: `/media/${id}` }, 201);
});

/** Move product/category images hosted elsewhere (old Salla CDN) into the store's own storage. */
export const adminMediaImport = new Hono<AppEnv>()
  .get("/media/import", requireStaff("products.edit"), async (c) => c.json(await mediaImportStatus(c.env)))
  .post("/media/import", requireStaff("products.edit"), async (c) => {
    await startMediaImport(c.env);
    await runMediaImport(c.env, 6); // first batch right away; the cron continues every minute
    await audit(c, "media.import", "media", null);
    return c.json(await mediaImportStatus(c.env));
  });

/** Decoded images kept in memory (ids are immutable) — avoids re-decoding on every view. */
const MEDIA_CACHE = new Map<string, { mime: string; bytes: Uint8Array<ArrayBuffer> }>();

export const storeMedia = new Hono<AppEnv>().get("/media/:id", async (c) => {
  const id = c.req.param("id");
  if (!/^[a-f0-9]{16}$/.test(id)) throw new ApiError(404, "not_found", "غير موجود");
  let hit = MEDIA_CACHE.get(id);
  if (!hit) {
    const row = await c.env.DB.prepare("SELECT value FROM settings WHERE key = ?").bind(`media:${id}`).first<{ value: string }>();
    if (!row) throw new ApiError(404, "not_found", "غير موجود");
    const v = JSON.parse(row.value) as { mime: string; b64: string };
    hit = { mime: v.mime, bytes: fromB64(v.b64) };
    if (MEDIA_CACHE.size >= 80) MEDIA_CACHE.delete(MEDIA_CACHE.keys().next().value!);
    MEDIA_CACHE.set(id, hit);
  }
  return c.body(hit.bytes.slice(), 200, { "content-type": hit.mime, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" });
});

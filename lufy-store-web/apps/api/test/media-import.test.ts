import { env as testEnv } from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Env } from "../src/env";
import { runMediaImport } from "../src/lib/media";
import { client, setupOwner } from "./helpers";
const env = testEnv as unknown as Env;

afterEach(() => vi.restoreAllMocks());

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1]);

describe("external image import", () => {
  it("moves CDN images into the store, rewrites products/categories/orders, records failures", async () => {
    const { c: a } = await setupOwner();
    const ok1 = "https://cdn.example.com/a.jpg";
    const ok2 = "https://cdn.example.com/b.jpg";
    const bad = "https://cdn.example.com/missing.jpg";
    const html = "https://cdn.example.com/page.html";
    const cat = (await a.post("/v1/admin/categories", { nameAr: "قسم", imageUrl: ok1 })).json.id;
    const p1 = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "أ", price: 10, deliveryMode: "none", categoryIds: [cat], images: [{ url: ok1 }, { url: ok2 }] })).json.id;
    await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "ب", price: 10, deliveryMode: "none", images: [{ url: bad }, { url: html }, { url: ok1 }] });

    const real = globalThis.fetch;
    const hits: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (!url.startsWith("https://cdn.example.com/")) return real(input, init);
      hits.push(url);
      if (url === bad) return new Response("nope", { status: 404 });
      if (url === html) return new Response("<html></html>", { headers: { "content-type": "text/html" } });
      return new Response(JPEG, { headers: { "content-type": "image/jpeg" } });
    });

    expect((await a.get("/v1/admin/media/import")).json).toMatchObject({ status: "idle", external: 4 });
    const first = (await a.post("/v1/admin/media/import")).json; // processes the first batch
    expect(first.status).toBe("done");
    expect(first.moved).toBe(2);
    expect(first.failed.map((f: any) => f.url).sort()).toEqual([html, bad].sort());
    expect(hits.filter((h) => h === ok1)).toHaveLength(1); // deduped

    const prod = (await a.get(`/v1/admin/products/${p1}`)).json;
    expect(prod.images.every((i: any) => i.url.startsWith("/media/"))).toBe(true);
    const img = await client().get(prod.images[0].url.replace("/media/", "/v1/store/media/"));
    expect(img.status).toBe(200);
    const c = await env.DB.prepare("SELECT image_url u FROM categories WHERE id=?").bind(cat).first<{ u: string }>();
    expect(c!.u).toBe(prod.images[0].url);
    // Status keeps failures; running again does nothing until restarted
    expect((await a.get("/v1/admin/media/import")).json).toMatchObject({ status: "done", external: 2 });
    expect(await runMediaImport(env)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { setupOwner } from "./helpers";

// 1x1 PNG
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("product images", () => {
  it("uploads an image and saves it on a product as a /media path", async () => {
    const { c: a } = await setupOwner();
    const up = await a.post("/v1/admin/media", { dataUrl: PNG, name: "p.png" });
    expect(up.status).toBe(201);
    expect(up.json.url).toMatch(/^\/media\/[a-f0-9]{16}$/);
    const p = await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "منتج", price: 10, deliveryMode: "manual", images: [{ url: up.json.url }, { url: "https://example.com/x.png" }] });
    expect(p.status).toBe(201);
    expect((await a.post("/v1/admin/products", { type: "service", nameAr: "سيئ", price: 1, images: [{ url: "/etc/passwd" }] })).status).toBe(422);
  });
});

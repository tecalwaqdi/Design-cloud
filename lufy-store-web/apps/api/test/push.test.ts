import { env as testEnv } from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Env } from "../src/env";
import { b64u, unb64u } from "../src/lib/push";
import { client, setupOwner } from "./helpers";
const env = testEnv as unknown as Env;
const enc = new TextEncoder();

afterEach(() => vi.restoreAllMocks());

const bs = (u: Uint8Array) => u as unknown as BufferSource;
async function hmac(key: Uint8Array, data: Uint8Array) {
  const k = await crypto.subtle.importKey("raw", bs(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, bs(data)));
}
const cat = (...p: Uint8Array[]) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) (o.set(x, i), (i += x.length)); return o; };

/** Browser side of RFC 8291: decrypt what the server sent. */
async function decrypt(body: Uint8Array, ua: CryptoKeyPair, uaPublic: Uint8Array, auth: Uint8Array) {
  const salt = body.slice(0, 16);
  const idlen = body[20]!;
  const asPublic = body.slice(21, 21 + idlen);
  const cipher = body.slice(21 + idlen);
  const asKey = await crypto.subtle.importKey("raw", bs(asPublic), { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: asKey }, ua.privateKey, 256));
  const ikm = await hmac(await hmac(auth, shared), cat(enc.encode("WebPush: info\0"), uaPublic, asPublic, new Uint8Array([1])));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(enc.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(enc.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const key = await crypto.subtle.importKey("raw", bs(cek), "AES-GCM", false, ["decrypt"]);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bs(nonce) }, key, bs(cipher)));
  expect(plain.at(-1)).toBe(2); // last-record padding delimiter
  return JSON.parse(new TextDecoder().decode(plain.slice(0, -1)));
}

describe("admin web push", () => {
  it("registers a device and delivers an encrypted, VAPID-signed alert when an order is paid", async () => {
    const { c: a } = await setupOwner();
    await a.put("/v1/admin/settings/payments", { provider: "test" });
    const p = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "هولك سنة", price: 50, deliveryMode: "manual" })).json.id;

    const key = (await a.get("/v1/admin/push/key")).json.publicKey as string;
    expect(unb64u(key)).toHaveLength(65);
    expect((await a.get("/v1/admin/push/key")).json.publicKey).toBe(key); // stable

    const ua = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
    const uaPublic = new Uint8Array((await crypto.subtle.exportKey("raw", ua.publicKey)) as ArrayBuffer);
    const auth = crypto.getRandomValues(new Uint8Array(16));
    const endpoint = "https://push.example.com/send/abc123";
    expect((await a.post("/v1/admin/push/subscribe", { endpoint, keys: { p256dh: b64u(uaPublic), auth: b64u(auth) } })).status).toBe(201);
    expect((await client().post("/v1/admin/push/subscribe", { endpoint, keys: { p256dh: b64u(uaPublic), auth: b64u(auth) } })).status).toBe(401);

    const calls: { url: string; init: RequestInit }[] = [];
    const real = globalThis.fetch;
    let gone = false;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith("https://push.example.com/")) {
        calls.push({ url, init: init! });
        return new Response(null, { status: gone ? 410 : 201 });
      }
      return real(input, init);
    });

    // A customer pays an order → alert
    const cu = client();
    const r = await cu.post("/v1/store/auth/otp/request", { phone: "0553334444" });
    await cu.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode, name: "سارة" });
    const o = await cu.post("/v1/store/checkout", { items: [{ productId: p, qty: 2 }] });
    const ref = (await env.DB.prepare("SELECT p.provider_ref r FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.number=?").bind(o.json.number).first<{ r: string }>())!.r;
    await client().post(`/v1/store/test-pay/${ref}/complete`);
    await cu.get(`/v1/store/orders/${o.json.number}`);

    expect(calls).toHaveLength(1);
    const h = calls[0]!.init.headers as Record<string, string>;
    expect(h["Content-Encoding"]).toBe("aes128gcm");
    // VAPID: JWT signed by the server key for the push service origin
    const m = h.Authorization!.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/)!;
    expect(m[4]).toBe(key);
    expect(JSON.parse(new TextDecoder().decode(unb64u(m[2]!)))).toMatchObject({ aud: "https://push.example.com" });
    const vk = await crypto.subtle.importKey("raw", bs(unb64u(key)), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    expect(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, vk, bs(unb64u(m[3]!)), enc.encode(`${m[1]}.${m[2]}`))).toBe(true);
    // Payload decrypts on the device
    const msg = await decrypt(new Uint8Array(calls[0]!.init.body as Uint8Array), ua, uaPublic, auth);
    expect(msg.title).toContain(`#${o.json.number}`);
    expect(msg.body).toContain("سارة");
    expect(msg.body).toContain("هولك سنة ×2");
    expect(msg.url).toMatch(/^\/orders\//);

    // An expired device is cleaned up
    gone = true;
    await a.post("/v1/admin/push/test");
    expect((await a.get("/v1/admin/push/devices")).json).toHaveLength(0);
  });
});

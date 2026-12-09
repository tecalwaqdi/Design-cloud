import { sendPushover } from "./pushover";
import { z } from "zod";
import type { Env } from "../env";
import { decryptField, encryptField, newId } from "./crypto";
import { getSetting, putSetting } from "./settings";

/**
 * Web Push for the admin panel (RFC 8030 + VAPID RFC 8292 + aes128gcm payload encryption RFC 8291).
 * Free: delivered by the browser vendor's push service (Apple / Google / Mozilla) straight to staff phones.
 * The VAPID key pair is generated once and stored encrypted in settings.
 */
const enc = new TextEncoder();
export const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) (out.set(p, o), (o += p.length));
  return out;
};
/** TS lib types want ArrayBuffer-backed views; our Uint8Arrays always are. */
const bs = (u: Uint8Array) => u as unknown as BufferSource;
async function hmac(key: Uint8Array, data: Uint8Array) {
  const k = await crypto.subtle.importKey("raw", bs(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, bs(data)));
}

const vapidSchema = z.object({ publicKey: z.string(), privateJwkEnc: z.string() });

/** Public key (base64url, uncompressed P-256) for PushManager.subscribe; creates the pair on first use. */
export async function vapidKeys(env: Env): Promise<{ publicKey: string; privateKey: CryptoKey }> {
  let v = await getSetting(env.DB, "push_vapid", vapidSchema.nullable(), null);
  if (!v) {
    const kp = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
    const pub = new Uint8Array((await crypto.subtle.exportKey("raw", kp.publicKey)) as ArrayBuffer);
    const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
    v = { publicKey: b64u(pub), privateJwkEnc: await encryptField(env.DATA_KEY, JSON.stringify(jwk)) };
    await putSetting(env.DB, "push_vapid", v);
  }
  const jwk = JSON.parse(await decryptField(env.DATA_KEY, v.privateJwkEnc)) as JsonWebKey;
  const privateKey = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return { publicKey: v.publicKey, privateKey };
}

/** VAPID JWT (ES256) for the push service's origin. */
export async function vapidAuth(endpoint: string, publicKey: string, privateKey: CryptoKey, subject = "https://yuki-store.com") {
  const header = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, enc.encode(`${header}.${claims}`));
  return `vapid t=${header}.${claims}.${b64u(sig)}, k=${publicKey}`;
}

/** aes128gcm encryption of one payload for one subscription (RFC 8291). */
export async function encryptPayload(payload: string, p256dh: string, auth: string, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const uaPublic = unb64u(p256dh);
  const authSecret = unb64u(auth);
  const as = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const asPublic = new Uint8Array((await crypto.subtle.exportKey("raw", as.publicKey)) as ArrayBuffer);
  const uaKey = await crypto.subtle.importKey("raw", bs(uaPublic), { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const prkKey = await hmac(authSecret, shared);
  const ikm = await hmac(prkKey, concat(enc.encode("WebPush: info\0"), uaPublic, asPublic, new Uint8Array([1])));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(enc.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, concat(enc.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const key = await crypto.subtle.importKey("raw", bs(cek), "AES-GCM", false, ["encrypt"]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: bs(nonce) }, key, bs(concat(enc.encode(payload), new Uint8Array([2])))));
  const rs = new Uint8Array([0, 0, 16, 0]); // record size 4096
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cipher);
}

export type PushMessage = { title: string; body: string; url: string; tag?: string };

/** Sends to every active staff device; removes subscriptions the push service says are gone. */
/** Web push to staff devices + Pushover (custom sound) for the owner when configured. */
export async function pushToStaff(env: Env, msg: PushMessage, permission = "orders.view"): Promise<{ sent: number; removed: number }> {
  const [web] = await Promise.all([webPushToStaff(env, msg, permission), sendPushover(env, msg).catch((e) => console.error("pushover", e))]);
  return web;
}

async function webPushToStaff(env: Env, msg: PushMessage, permission: string): Promise<{ sent: number; removed: number }> {
  const subs = await env.DB.prepare(
    `SELECT p.id, p.endpoint, p.p256dh, p.auth, r.permissions, r.is_owner FROM push_subscriptions p
     JOIN staff s ON s.id=p.staff_id JOIN roles r ON r.id=s.role_id WHERE s.is_active=1`,
  ).all<{ id: string; endpoint: string; p256dh: string; auth: string; permissions: string; is_owner: number }>();
  const targets = subs.results.filter((s) => s.is_owner || (JSON.parse(s.permissions || "[]") as string[]).includes(permission));
  if (!targets.length) return { sent: 0, removed: 0 };
  const { publicKey, privateKey } = await vapidKeys(env);
  const payload = JSON.stringify(msg);
  let sent = 0, removed = 0;
  await Promise.all(
    targets.map(async (s) => {
      try {
        const res = await fetch(s.endpoint, {
          method: "POST",
          headers: { Authorization: await vapidAuth(s.endpoint, publicKey, privateKey), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high" },
          body: await encryptPayload(payload, s.p256dh, s.auth),
          signal: AbortSignal.timeout(8000),
        });
        if (res.status === 404 || res.status === 410) {
          await env.DB.prepare("DELETE FROM push_subscriptions WHERE id=?").bind(s.id).run();
          removed++;
        } else if (res.ok) {
          sent++;
          await env.DB.prepare("UPDATE push_subscriptions SET last_ok_at=? WHERE id=?").bind(Date.now(), s.id).run();
        } else console.error("push", res.status, (await res.text()).slice(0, 200));
      } catch (e) {
        console.error("push", e);
      }
    }),
  );
  return { sent, removed };
}

export async function saveSubscription(env: Env, staffId: string, sub: { endpoint: string; keys: { p256dh: string; auth: string } }, ua: string | null) {
  await env.DB.prepare(
    `INSERT INTO push_subscriptions (id, staff_id, endpoint, p256dh, auth, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET staff_id=excluded.staff_id, p256dh=excluded.p256dh, auth=excluded.auth, user_agent=excluded.user_agent`,
  ).bind(newId(), staffId, sub.endpoint, sub.keys.p256dh, sub.keys.auth, (ua ?? "").slice(0, 200), Date.now()).run();
}

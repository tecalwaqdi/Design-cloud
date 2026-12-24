// ZEGO "token04": "04" + base64(expire:int64 | ivLen:int16 | iv | ctLen:int16 | AES-256-CBC(json)), big-endian.
export async function generateToken04(appId, userId, secret, ttlSeconds) {
  const enc = new TextEncoder();
  const keyBytes = enc.encode(secret);
  if (keyBytes.length !== 32) throw new Error("ZEGO_SERVER_SECRET must be 32 characters");

  const ctime = Math.floor(Date.now() / 1000);
  const expire = ctime + ttlSeconds;
  const nonce = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;
  const json = JSON.stringify({ app_id: appId, user_id: userId, nonce, ctime, expire, payload: "" });

  const iv = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", keyBytes, "AES-CBC", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-CBC", iv }, key, enc.encode(json)));

  const out = new Uint8Array(28 + ct.length);
  const view = new DataView(out.buffer);
  view.setBigInt64(0, BigInt(expire));
  view.setUint16(8, iv.length);
  out.set(iv, 10);
  view.setUint16(26, ct.length);
  out.set(ct, 28);
  return "04" + btoa(String.fromCharCode(...out));
}

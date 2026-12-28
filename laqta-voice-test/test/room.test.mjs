// Runs the real page and Worker with two browser tabs. ZEGO's cloud is replaced by a fake engine
// (BroadcastChannel), so this checks our code, NOT the audio path. Audio needs two real phones.
import assert from "node:assert/strict";
import { createDecipheriv } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { generateToken04 } from "../src/token.js";

const SECRET = "0123456789abcdef0123456789abcdef";
const decode = (token) => {
  assert.equal(token.slice(0, 2), "04");
  const b = Buffer.from(token.slice(2), "base64");
  assert.equal(b.readUInt16BE(8), 16);
  assert.equal(b.readUInt16BE(26), b.length - 28);
  const d = createDecipheriv("aes-256-cbc", SECRET, b.subarray(10, 26));
  const body = JSON.parse(d.update(b.subarray(28)) + d.final("utf8"));
  assert.equal(Number(b.readBigInt64BE(0)), body.expire);
  return body;
};
assert.equal(decode(await generateToken04(7, "abc", SECRET, 60)).user_id, "abc");
console.log("ok token");

const PORT = 8799, BASE = `http://localhost:${PORT}`;
const vars = { ZEGO_APP_ID: "123", ZEGO_SERVER_URL: "wss://example.invalid/ws", ZEGO_SERVER_SECRET: SECRET, ACCESS_CODE: "test" };
const server = spawn("node_modules/.bin/wrangler", ["dev", "--port", PORT, ...Object.entries(vars).flatMap(([k, v]) => ["--var", `${k}:${v}`])], { stdio: "ignore", detached: true });

const FAKE = `window.ZegoExpressEngine = class {
  h = {}; bus = new BroadcastChannel("zego"); seen = new Set();
  on(n, f) { this.h[n] = f } emit(n, ...a) { this.h[n]?.(...a) }
  setLogConfig() {} setSoundLevelDelegate() {} destroyEngine() { this.bus.close() } stopPlayingStream() {} stopPublishingStream() {} destroyStream() {}
  async checkSystemRequirements() { return { result: true } }
  async createZegoStream() { if (window.denyMic) throw new Error("denied"); return {} }
  async loginRoom(r, t, user) { this.r = r; this.user = user;
    this.bus.onmessage = ({ data: d }) => {
      if (d.t === "hi") { if (!this.seen.has(d.pub)) { this.seen.add(d.pub); this.emit("roomUserUpdate", r, "ADD", [d.user]); if (this.pub) this.hi() }
        this.emit("roomStreamUpdate", r, "ADD", [{ streamID: d.pub, user: d.user }]) }
      if (d.t === "bye") { this.emit("roomStreamUpdate", r, "DELETE", [{ streamID: d.pub }]); this.emit("roomUserUpdate", r, "DELETE", [d.user]) }
      if (d.t === "mic") this.emit("remoteMicStatusUpdate", d.pub, d.mute ? "MUTE" : "OPEN");
      if (d.t === "msg") this.emit("IMRecvBroadcastMessage", r, [{ fromUser: d.user, message: d.m }]) };
    return true }
  hi() { this.bus.postMessage({ t: "hi", user: this.user, pub: this.pub }) }
  startPublishingStream(id) { this.pub = id; this.hi(); setTimeout(() => this.emit("publisherStateUpdate", { streamID: id, state: "PUBLISHING", errorCode: 0 })); return true }
  async startPlayingStream(id) { if (id.includes("dead")) return new Promise(() => {}); setTimeout(() => { this.emit("playerStateUpdate", { streamID: id, state: "PLAYING" }); this.emit("playQualityUpdate", id, { peerToPeerDelay: 184, peerToPeerPacketLostRate: 0.004 }); this.emit("soundLevelUpdate", [{ streamID: id, soundLevel: 30 }]) }, 50); return {} }
  createRemoteStreamView() { return { playAudio() {}, stop() {} } }
  mutePublishStreamAudio(s, mute) { this.bus.postMessage({ t: "mic", pub: this.pub, mute }); return true }
  async sendBroadcastMessage(r, m) { if (window.failSend) return { errorCode: 1 }; this.bus.postMessage({ t: "msg", user: this.user, m }); return { errorCode: 0 } }
  logoutRoom() { if (window.crash) return; this.bus.postMessage({ t: "bye", user: this.user, pub: this.pub }) }
};`;

let browser;
try {
  for (let i = 0; ; i++) {
    try { await fetch(BASE); break; } catch { if (i > 60) throw new Error("server did not start"); await new Promise((r) => setTimeout(r, 500)); }
  }
  const user = "a".repeat(16);
  assert.equal((await fetch(`${BASE}/api/session?k=wrong&user=${user}`)).status, 403);
  assert.equal((await fetch(`${BASE}/api/session?k=test&user=A!`)).status, 400);
  const s = await (await fetch(`${BASE}/api/session?k=test&user=${user}`)).json();
  assert.equal(decode(s.token).app_id, 123);
  assert.ok(!JSON.stringify(s).includes(SECRET));
  console.log("ok api");

  let pw;
  const require = createRequire(import.meta.url);
  try { pw = require("playwright"); } catch { pw = require(`${execSync("npm root -g").toString().trim()}/playwright`); }
  browser = await pw.chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });

  // The real SDK file must load and expose every method and class the page calls.
  const real = await browser.newPage();
  const errors = [];
  real.on("pageerror", (e) => errors.push(e.message));
  await real.goto(`${BASE}/?k=test`);
  const missing = await real.evaluate(() => {
    const zg = new ZegoExpressEngine(123, "wss://example.invalid/ws");
    return ["on", "setLogConfig", "setSoundLevelDelegate", "destroyEngine", "checkSystemRequirements", "createZegoStream", "destroyStream", "loginRoom", "logoutRoom", "renewToken", "startPublishingStream", "stopPublishingStream", "startPlayingStream", "stopPlayingStream", "createRemoteStreamView", "mutePublishStreamAudio", "sendBroadcastMessage"].filter((m) => typeof zg[m] !== "function");
  });
  assert.deepEqual(missing, []);
  // Real microphone capture with our settings, then the real SDK failing to reach a server.
  const tracks = await real.evaluate(async () => {
    const zg = new ZegoExpressEngine(123, "wss://example.invalid/ws");
    const s = await zg.createZegoStream({ camera: { video: false, audio: { AEC: true, ANS: true, AGC: true } }, audioBitrate: 64 });
    const out = { audio: s.getAudioTracks().length, video: s.getVideoTracks().length, muted: zg.mutePublishStreamAudio(s, true) };
    zg.destroyStream(s);
    return out;
  });
  console.log("   real capture", JSON.stringify(tracks));
  assert.equal(tracks.audio, 1);
  assert.equal(tracks.video, 0);
  await real.fill("#name", "سعد");
  await real.click("#enter");
  await real.getByText("تعذر دخول الغرفة").waitFor({ timeout: 25000 });
  assert.deepEqual(errors, []);
  await real.close();
  console.log("ok real sdk loads");

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.route("**/vendor/zego.js", (r) => r.fulfill({ contentType: "text/javascript", body: FAKE }));
  let phones = 0;
  const open = async (k = "test") => { const p = await ctx.newPage(); await p.addInitScript((who) => { // separate storage per tab, like separate phones
    const { getItem, setItem } = Storage.prototype;
    Storage.prototype.getItem = function (key) { return getItem.call(this, who + key); };
    Storage.prototype.setItem = function (key, v) { setItem.call(this, who + key, v); };
  }, `${++phones}:`); await p.goto(`${BASE}/?k=${k}`); return p; };
  const enter = async (p, name) => { await p.fill("#name", name); await p.click("#enter"); };
  mkdirSync("test/shots", { recursive: true });

  const bad = await open("nope");
  await enter(bad, "س");
  await bad.getByText("الرابط ناقص").waitFor();
  await bad.close();

  const a = await open(), b = await open();
  await a.bringToFront();
  await a.waitForTimeout(2200);
  await a.screenshot({ path: "test/shots/join.png" });
  await a.evaluate(() => { window.denyMic = true; });
  await enter(a, "سعد");
  await a.getByText("المتصفح منع المايك").waitFor();
  await a.evaluate(() => { window.denyMic = false; });
  await a.click("#enter");
  await a.locator("#alone").waitFor();
  await enter(b, "نورة");
  for (const [p, other] of [[a, "نورة"], [b, "سعد"]]) {
    await p.locator("li", { hasText: other }).getByText("متصل بالصوت").waitFor();
    assert.equal(await p.locator("li").count(), 2);
    assert.match(await p.textContent("#delay"), /184/);
    assert.equal(await p.textContent("#loss"), "0.4%");
  }
  console.log("ok two people");

  await a.click("#gift");
  await b.getByText("تاج من سعد").waitFor();
  await a.getByText("أرسلت تاجًا للغرفة").waitFor();
  await b.bringToFront();
  await b.waitForTimeout(1500);
  await b.screenshot({ path: "test/shots/gift.png" });
  await b.waitForTimeout(3800);
  await b.screenshot({ path: "test/shots/room.png" });
  await a.evaluate(() => { window.failSend = true; });
  await a.click("#gift");
  await a.getByText("لم تصل الهدية").waitFor();
  console.log("ok gift");

  // Close the page without saying goodbye, come back, and there must still be exactly two people.
  await a.evaluate(() => { window.crash = true; });
  await a.reload();
  assert.equal(await a.inputValue("#name"), "سعد");
  await a.click("#enter");
  for (const p of [a, b]) {
    await p.getByText("متصل بالصوت").waitFor();
    assert.equal(await p.locator("li").count(), 2);
  }
  // Our own leftover stream is ignored; a stranger's dead stream disappears by itself.
  await a.evaluate(() => {
    const bus = new BroadcastChannel("zego");
    bus.postMessage({ t: "hi", user: { userID: "dead", userName: "شبح" }, pub: "s-dead-1" });
    bus.postMessage({ t: "hi", user: { userID: localStorage.getItem("laqta-id"), userName: "أنا القديم" }, pub: `s-${localStorage.getItem("laqta-id")}-1` });
  });
  // Audio that never arrives: the person stays, with an honest status, until ZEGO says they left.
  for (const p of [a, b]) await p.locator("li", { hasText: "شبح" }).getByText("الصوت لا يصل").waitFor({ timeout: 15000 });
  assert.equal(await a.locator("li").count(), 3);
  await a.evaluate(() => new BroadcastChannel("zego").postMessage({ t: "bye", user: { userID: "dead", userName: "شبح" }, pub: "s-dead-1" }));
  for (const p of [a, b]) {
    await p.getByText("شبح").waitFor({ state: "detached" });
    assert.equal(await p.locator("li").count(), 2);
  }
  await a.click("#details");
  assert.match(await a.textContent("#report"), /play PLAYING/);
  await a.click("#closePanel");
  console.log("ok rejoin");

  await a.click("#mic");
  await b.getByText("المايك مكتوم").waitFor();
  await a.click("#leave");
  await b.locator("#alone").waitFor();
  assert.equal(await b.textContent("#delay"), "–");
  console.log("ok mute and leave");
} finally {
  await browser?.close();
  try { process.kill(-server.pid); } catch { /* already stopped */ }
}

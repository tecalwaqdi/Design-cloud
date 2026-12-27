import { foil, openMark, shutter, strands } from "./fx.js";

const $ = (id) => document.getElementById(id);
const code = new URLSearchParams(location.search).get("k") || "";
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* private browsing */ } },
};
// One lasting identity per phone: coming back replaces the old session instead of adding a second person.
let userID = store.get("laqta-id");
if (!/^[a-f0-9]{16}$/.test(userID || "")) {
  userID = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  store.set("laqta-id", userID);
}
let streamID; // new for every entry: s-<userID>-<time>
const GONE_AFTER = 10000; // a stream silent this long belongs to someone who closed the page

const ERRORS = {
  bad_link: "الرابط ناقص أو غير صحيح. اطلب الرابط الكامل.",
  not_configured: "بيانات Zego لم تُضف إلى الخادم بعد.",
  mic: "المتصفح منع المايك. اسمح به من إعدادات الموقع ثم حاول مرة ثانية.",
  unsupported: "هذا المتصفح لا يدعم الصوت المباشر. افتح الرابط من Safari أو Chrome.",
  replaced: "انقطع اتصالك بالغرفة، أو دخلت من صفحة ثانية. ادخل من جديد.",
  join: "تعذر دخول الغرفة. تأكد من الإنترنت وحاول مرة ثانية.",
};
const fail = (kind) => Object.assign(new Error(kind), { kind });

let zg, room, localStream, wakeLock;
let muted = false;
let joined = false;
const people = new Map(); // userID -> seat element
const views = new Map(); // remote streamID -> { name, view, timer }
const stats = new Map(); // remote streamID -> { delay, loss }

async function session() {
  const res = await fetch(`/api/session?${new URLSearchParams({ k: code, user: userID })}`);
  const data = await res.json();
  if (!res.ok) throw fail(ERRORS[data.error] ? data.error : "join");
  return data;
}

/* ---------- people ---------- */
function addPerson(id, name) {
  if (people.has(id)) return;
  const li = document.createElement("li");
  li.innerHTML = '<div class="avatar"><span></span></div><span class="name"></span><span class="state"></span>';
  li.querySelector(".avatar span").textContent = [...name][0] || "؟";
  li.querySelector(".name").textContent = name;
  if (id === userID) li.className = "me";
  people.set(id, li);
  $("seats").append(li);
  setState(id, id === userID ? "أنت" : "جاري توصيل الصوت");
  $("alone").hidden = people.size > 1;
}
function removePerson(id) {
  people.get(id)?.remove();
  people.delete(id);
  levels.delete(id);
  $("alone").hidden = people.size > 1;
}
function setState(id, text) {
  const li = people.get(id);
  if (li) li.querySelector(".state").textContent = text;
}
const levels = new Map(); // userID -> 0..1
function setLevel(id, raw) {
  if (!people.has(id)) return;
  const level = Math.min(1, raw / 50);
  levels.set(id, level);
  people.get(id).style.setProperty("--level", level.toFixed(2));
}
const ownerOf = (stream) => stream.split("-")[1];
const startOf = (stream) => Number(stream.split("-")[2]);

/* ---------- audio ---------- */
// Seats follow streams, not Zego's user list, which keeps people who closed the page for a while.
function addStream(stream, name) {
  const owner = ownerOf(stream);
  if (views.has(stream) || !owner || owner === userID) return; // our own previous session
  for (const other of [...views.keys()]) {
    if (ownerOf(other) !== owner) continue;
    if (startOf(other) > startOf(stream)) return;
    stopPlaying(other);
  }
  const entry = { name };
  views.set(stream, entry);
  addPerson(owner, name);
  waitFor(stream, entry);
  play(stream, entry);
}
function waitFor(stream, entry) {
  entry.timer ??= setTimeout(() => removePerson(ownerOf(stream)), GONE_AFTER);
}
async function play(stream, entry) {
  try {
    const media = await zg.startPlayingStream(stream, { video: false, audio: true });
    if (views.get(stream) !== entry) return;
    entry.view = zg.createRemoteStreamView(media);
    entry.view.playAudio();
  } catch (e) {
    console.error(e);
    setTimeout(() => { if (views.get(stream) === entry) play(stream, entry); }, 4000);
  }
}
function stopPlaying(stream) {
  const entry = views.get(stream);
  if (!entry) return;
  views.delete(stream);
  stats.delete(stream);
  clearTimeout(entry.timer);
  entry.view?.stop();
  zg.stopPlayingStream(stream);
  removePerson(ownerOf(stream));
  showStats();
}
function showStats() {
  const all = [...stats.values()];
  const delays = all.map((s) => s.delay).filter(Number.isFinite);
  const losses = all.map((s) => s.loss).filter(Number.isFinite);
  $("delay").textContent = delays.length ? `${Math.round(Math.max(...delays))} م.ث` : "–";
  $("loss").textContent = losses.length ? `${(Math.max(...losses) * 100).toFixed(1)}%` : "–";
}

/* ---------- gifts ---------- */
const queue = [];
let showing = false;
function showGift(from = null) { // null: sent from this phone
  queue.push(from);
  if (!showing) nextGift();
}
function nextGift() {
  const from = queue.shift();
  showing = from !== undefined;
  if (!showing) return;
  const el = document.createElement("div");
  el.className = "gift";
  el.append($("giftArt").content.cloneNode(true));
  const label = document.createElement("p");
  label.textContent = from === null ? "أرسلت تاجًا للغرفة" : `تاج من ${from}`;
  el.append(label);
  $("stage").append(el);
  setTimeout(() => { foil($("foil")); navigator.vibrate?.(60); }, 850); // the moment the lid opens
  setTimeout(() => { el.remove(); nextGift(); }, 3000);
}
$("gift").onclick = async () => {
  $("gift").disabled = true;
  $("notice").textContent = "";
  try {
    const res = await zg.sendBroadcastMessage(room, JSON.stringify({ type: "gift" }));
    if (res.errorCode) throw res;
    showGift(); // the server does not echo the message back to its sender
  } catch (e) {
    console.error(e);
    $("notice").textContent = "لم تصل الهدية. حاول مرة ثانية.";
  }
  setTimeout(() => { $("gift").disabled = false; }, 600);
};

/* ---------- room ---------- */
function listen() {
  zg.on("roomStreamUpdate", (_, type, list) => {
    for (const s of list) type === "ADD" ? addStream(s.streamID, s.user.userName || "ضيف") : stopPlaying(s.streamID);
  });
  zg.on("playerStateUpdate", (r) => {
    const entry = views.get(r.streamID);
    if (!entry) return;
    if (r.state === "PLAYING") {
      clearTimeout(entry.timer);
      entry.timer = undefined;
      addPerson(ownerOf(r.streamID), entry.name);
      setState(ownerOf(r.streamID), "متصل بالصوت");
    } else {
      setState(ownerOf(r.streamID), "جاري توصيل الصوت");
      stats.delete(r.streamID);
      showStats();
      waitFor(r.streamID, entry);
    }
  });
  zg.on("publisherStateUpdate", (r) => {
    if (r.state === "NO_PUBLISH" && r.errorCode) $("notice").textContent = "صوتك لا يصل للغرفة. اخرج وادخل مرة ثانية.";
  });
  zg.on("remoteMicStatusUpdate", (stream, status) =>
    setState(ownerOf(stream), status === "MUTE" ? "المايك مكتوم" : "متصل بالصوت"));
  zg.on("roomStateUpdate", (_, state) => {
    $("conn").textContent = { CONNECTED: "متصل", CONNECTING: "جاري إعادة الاتصال", DISCONNECTED: "انقطع الاتصال" }[state];
    $("conn").classList.toggle("bad", state !== "CONNECTED");
    if (state === "DISCONNECTED" && joined) {
      leave();
      openMark($("mark"));
      $("joinError").textContent = ERRORS.replaced;
    }
  });
  zg.on("playQualityUpdate", (stream, s) => {
    if (!views.has(stream)) return;
    stats.set(stream, { delay: s.peerToPeerDelay, loss: s.peerToPeerPacketLostRate });
    showStats();
  });
  zg.on("soundLevelUpdate", (list) => list.forEach((s) => setLevel(ownerOf(s.streamID), s.soundLevel)));
  zg.on("capturedSoundLevelUpdate", (level) => setLevel(userID, muted ? 0 : level));
  zg.on("IMRecvBroadcastMessage", (_, messages) => {
    for (const m of messages) {
      try {
        if (JSON.parse(m.message).type === "gift") showGift(m.fromUser.userName || "ضيف");
      } catch { /* not one of ours */ }
    }
  });
  zg.on("tokenWillExpire", async () => {
    try { zg.renewToken((await session()).token, room); } catch (e) { console.error(e); }
  });
}

async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request("screen"); } catch { /* optional */ }
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !$("room").hidden) keepAwake();
});

async function join(name) {
  const s = await session();
  room = s.roomId;
  zg = new ZegoExpressEngine(s.appId, s.server);
  zg.setLogConfig({ logLevel: "error", remoteLogLevel: "error" });
  if (!(await zg.checkSystemRequirements("webRTC")).result) throw fail("unsupported");
  listen();
  try {
    localStream = await zg.createZegoStream({
      camera: { video: false, audio: { AEC: true, ANS: true, AGC: true } },
      audioBitrate: 64,
    });
  } catch (e) {
    console.error(e);
    throw fail("mic");
  }
  addPerson(userID, name);
  // The SDK retries silently for a long time when its server is unreachable.
  await Promise.race([
    zg.loginRoom(room, s.token, { userID, userName: name }),
    new Promise((_, reject) => setTimeout(() => reject(fail("join")), 15000)),
  ]);
  joined = true;
  streamID = `s-${userID}-${Date.now()}`;
  zg.startPublishingStream(streamID, localStream);
  zg.setSoundLevelDelegate(true, 200);
}

function leave() {
  const wasJoined = joined;
  joined = false; // before logout, which also reports DISCONNECTED
  for (const id of [...views.keys()]) stopPlaying(id);
  if (zg) {
    if (localStream) {
      if (wasJoined) zg.stopPublishingStream(streamID);
      zg.destroyStream(localStream);
    }
    if (room) zg.logoutRoom(room);
    zg.destroyEngine();
  }
  zg = localStream = room = undefined;
  muted = false;
  $("mic").setAttribute("aria-pressed", "false");
  $("notice").textContent = "";
  for (const id of [...people.keys()]) removePerson(id);
  wakeLock?.release().catch(() => {});
  $("room").hidden = true;
  $("join").hidden = false;
}

$("join").onsubmit = async (e) => {
  e.preventDefault();
  const name = $("name").value.trim();
  if (!name) return;
  $("enter").disabled = true;
  $("enter").textContent = "جاري الدخول";
  $("joinError").textContent = "";
  try {
    await join(name);
    store.set("laqta-name", name);
    keepAwake();
    await shutter($("iris"), () => {
      if (!zg) return;
      $("join").hidden = true;
      $("room").hidden = false;
    });
  } catch (err) {
    console.error(err);
    leave();
    $("joinError").textContent = ERRORS[err.kind] || ERRORS.join;
  }
  $("enter").disabled = false;
  $("enter").textContent = "ادخل الغرفة";
};
$("mic").onclick = () => {
  if (!zg.mutePublishStreamAudio(localStream, !muted)) return;
  muted = !muted;
  $("mic").setAttribute("aria-pressed", String(muted));
  setState(userID, muted ? "المايك مكتوم" : "أنت");
  if (muted) setLevel(userID, 0);
};
$("leave").onclick = () => shutter($("iris"), () => {
  if (zg) leave();
  openMark($("mark"));
});
addEventListener("pagehide", () => { if (zg) leave(); });

$("name").value = store.get("laqta-name") || "";
strands($("strands"), () => Math.max(0, ...levels.values()));
openMark($("mark"));

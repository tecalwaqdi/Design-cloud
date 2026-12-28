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
const SLOW_AFTER = 12000; // one ZEGO attempt takes about 10 s before it tries another route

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
let publishing = false;
let country = "";
const members = new Map(); // userID -> name, as ZEGO reports the room
const people = new Map(); // userID -> seat element
const views = new Map(); // remote streamID -> { name, view, timer, playing, slow, muted }
const stats = new Map(); // remote streamID -> { delay, loss }

async function session() {
  const res = await fetch(`/api/session?${new URLSearchParams({ k: code, user: userID })}`);
  const data = await res.json();
  if (data.country) country = data.country;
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
// The one place that decides who has a seat and what it says. Nobody is hidden because audio is slow.
function refresh(id) {
  if (id === userID) {
    if (muted) return setState(id, "المايك مكتوم");
    return setState(id, publishing ? "أنت" : "جاري توصيل صوتك");
  }
  const entry = [...views].find(([stream]) => ownerOf(stream) === id)?.[1];
  const name = entry?.name || members.get(id);
  if (!name) return removePerson(id);
  addPerson(id, name);
  if (!entry) return setState(id, "صوته لم يصل بعد");
  if (entry.playing) return setState(id, entry.muted ? "المايك مكتوم" : "متصل بالصوت");
  setState(id, entry.slow ? "الصوت لا يصل، نعيد المحاولة" : "جاري توصيل الصوت");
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
  waitFor(entry, owner);
  refresh(owner);
  play(stream, entry);
}
function waitFor(entry, owner) {
  entry.playing = false;
  entry.timer ??= setTimeout(() => { entry.slow = true; refresh(owner); }, SLOW_AFTER);
}
async function play(stream, entry) {
  try {
    const media = await zg.startPlayingStream(stream);
    if (views.get(stream) !== entry) return;
    entry.view = zg.createRemoteStreamView(media);
    entry.view.playAudio();
  } catch (e) {
    console.error(e);
    laqtaDiag.add(`play failed ${e?.errorCode ?? e?.name ?? ""}`);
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
  refresh(ownerOf(stream));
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
// ZEGO puts its numeric reason inside a long English text; "err:3002" means a firewall blocked the audio.
const reason = (r) => String(r.extendedData || "").match(/reason:\s*\d+|err:\s*\d+/g)?.slice(0, 2).join(" ") || "";
function listen() {
  zg.on("roomUserUpdate", (_, type, users) => {
    for (const u of users) {
      if (u.userID === userID) continue;
      type === "ADD" ? members.set(u.userID, u.userName || "ضيف") : members.delete(u.userID);
      refresh(u.userID);
    }
  });
  zg.on("roomStreamUpdate", (_, type, list) => {
    for (const s of list) {
      if (ownerOf(s.streamID) !== userID) laqtaDiag.add(`their stream ${type}`);
      type === "ADD" ? addStream(s.streamID, s.user.userName || "ضيف") : stopPlaying(s.streamID);
    }
  });
  zg.on("playerStateUpdate", (r) => {
    laqtaDiag.add(`play ${r.state} ${r.errorCode || ""} ${reason(r)}`);
    const entry = views.get(r.streamID);
    if (!entry) return;
    if (r.state === "PLAYING") {
      clearTimeout(entry.timer);
      entry.timer = undefined;
      entry.playing = true;
      entry.slow = false;
    } else {
      stats.delete(r.streamID);
      showStats();
      waitFor(entry, ownerOf(r.streamID));
    }
    refresh(ownerOf(r.streamID));
  });
  zg.on("publisherStateUpdate", (r) => {
    laqtaDiag.add(`publish ${r.state} ${r.errorCode || ""} ${reason(r)}`);
    if (r.streamID !== streamID) return;
    publishing = r.state === "PUBLISHING";
    refresh(userID);
    if (publishing) $("notice").textContent = "";
    else if (r.errorCode) $("notice").textContent = r.state === "NO_PUBLISH"
      ? "صوتك لا يصل للغرفة. اخرج وادخل مرة ثانية."
      : "شبكتك تعطل الصوت، ونجرب طريقًا آخر.";
  });
  zg.on("remoteMicStatusUpdate", (stream, status) => {
    const entry = views.get(stream);
    if (!entry) return;
    entry.muted = status === "MUTE";
    refresh(ownerOf(stream));
  });
  zg.on("roomStateUpdate", (_, state) => {
    laqtaDiag.add(`room ${state}`);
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
  if (!zg) { // one engine for the life of the page: destroying it cuts off the goodbye to the room
    zg = new ZegoExpressEngine(s.appId, s.server);
    zg.setLogConfig({ logLevel: "error", remoteLogLevel: "error" });
    listen();
  }
  if (!(await zg.checkSystemRequirements("webRTC")).result) throw fail("unsupported");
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
  refresh(userID);
  // The SDK retries silently for a long time when its server is unreachable.
  await Promise.race([
    zg.loginRoom(room, s.token, { userID, userName: name }, { userUpdate: true }),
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
  }
  localStream = room = undefined;
  muted = publishing = false;
  members.clear();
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
      if (!joined) return;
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
  refresh(userID);
  if (muted) setLevel(userID, 0);
};
$("leave").onclick = () => shutter($("iris"), () => {
  if (joined) leave();
  openMark($("mark"));
});
function details() {
  return [`country ${country || "?"}`, navigator.userAgent.match(/\(([^)]*)\)/)?.[1] || "", laqtaDiag.text()].join("\n");
}
$("details").onclick = () => {
  $("report").textContent = details();
  $("copy").textContent = "نسخ";
  $("panel").showModal();
};
$("closePanel").onclick = () => $("panel").close();
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("report").textContent);
    $("copy").textContent = "تم النسخ";
  } catch { $("copy").textContent = "صوّر الشاشة بدل النسخ"; }
};
addEventListener("pagehide", () => { if (joined) leave(); });

$("name").value = store.get("laqta-name") || "";
strands($("strands"), () => Math.max(0, ...levels.values()));
openMark($("mark"));

import { foil, openMark, shutter, strands } from "./fx.js";

const $ = (id) => document.getElementById(id);
const code = new URLSearchParams(location.search).get("k") || "";
const userID = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
const streamID = `s-${userID}`;

const ERRORS = {
  bad_link: "الرابط ناقص أو غير صحيح. اطلب الرابط الكامل.",
  not_configured: "بيانات Zego لم تُضف إلى الخادم بعد.",
  mic: "المتصفح منع المايك. اسمح به من إعدادات الموقع ثم حاول مرة ثانية.",
  unsupported: "هذا المتصفح لا يدعم الصوت المباشر. افتح الرابط من Safari أو Chrome.",
  join: "تعذر دخول الغرفة. تأكد من الإنترنت وحاول مرة ثانية.",
};
const fail = (kind) => Object.assign(new Error(kind), { kind });

let zg, room, localStream, wakeLock;
let muted = false;
const people = new Map(); // userID -> seat element
const views = new Map(); // remote streamID -> player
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
const ownerOf = (stream) => stream.slice(2);

/* ---------- audio ---------- */
async function play(stream) {
  if (views.has(stream)) return;
  const entry = {};
  views.set(stream, entry);
  try {
    const media = await zg.startPlayingStream(stream, { video: false, audio: true });
    if (views.get(stream) !== entry) return;
    entry.view = zg.createRemoteStreamView(media);
    entry.view.playAudio();
  } catch (e) {
    console.error(e);
    stopPlaying(stream);
    setState(ownerOf(stream), "تعذر تشغيل الصوت");
  }
}
function stopPlaying(stream) {
  const entry = views.get(stream);
  if (!entry) return;
  views.delete(stream);
  stats.delete(stream);
  entry.view?.stop();
  zg.stopPlayingStream(stream);
  showStats();
}
function showStats() {
  const all = [...stats.values()];
  const delays = all.map((s) => s.delay).filter(Number.isFinite);
  const losses = all.map((s) => s.loss).filter(Number.isFinite);
  $("delay").textContent = delays.length ? `${Math.round(Math.max(...delays))} مللي ثانية` : "–";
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
  const who = document.createElement("b");
  who.textContent = from ?? "وصلت هديتك";
  label.append(...(from === null ? [who] : ["هدية من", who]));
  el.append(label);
  $("stage").append(el);
  setTimeout(() => { foil($("foil")); navigator.vibrate?.(60); }, 1280); // the moment the lid opens
  setTimeout(() => { el.remove(); nextGift(); }, 3800);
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
  zg.on("roomUserUpdate", (_, type, users) => {
    for (const u of users) {
      if (u.userID === userID) continue;
      type === "ADD" ? addPerson(u.userID, u.userName || "ضيف") : removePerson(u.userID);
    }
  });
  zg.on("roomStreamUpdate", (_, type, list) => {
    for (const s of list) {
      if (type === "ADD") {
        addPerson(s.user.userID, s.user.userName || "ضيف");
        play(s.streamID);
      } else stopPlaying(s.streamID);
    }
  });
  zg.on("playerStateUpdate", (r) => {
    if (r.state === "PLAYING") setState(ownerOf(r.streamID), "متصل بالصوت");
  });
  zg.on("publisherStateUpdate", (r) => {
    if (r.state === "NO_PUBLISH" && r.errorCode) $("notice").textContent = "صوتك لا يصل للغرفة. اخرج وادخل مرة ثانية.";
  });
  zg.on("remoteMicStatusUpdate", (stream, status) =>
    setState(ownerOf(stream), status === "MUTE" ? "المايك مكتوم" : "متصل بالصوت"));
  zg.on("roomStateUpdate", (_, state) => {
    $("conn").textContent = { CONNECTED: "متصل", CONNECTING: "جاري إعادة الاتصال", DISCONNECTED: "انقطع الاتصال" }[state];
    $("conn").classList.toggle("bad", state !== "CONNECTED");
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
    zg.loginRoom(room, s.token, { userID, userName: name }, { userUpdate: true }),
    new Promise((_, reject) => setTimeout(() => reject(fail("join")), 15000)),
  ]);
  zg.startPublishingStream(streamID, localStream);
  zg.setSoundLevelDelegate(true, 200);
}

function leave() {
  for (const id of [...views.keys()]) stopPlaying(id);
  if (zg) {
    if (localStream) {
      zg.stopPublishingStream(streamID);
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

strands($("strands"), () => Math.max(0, ...levels.values()));
openMark($("mark"));

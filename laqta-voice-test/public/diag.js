// Records how the audio connection is doing, for the "connection details" panel. Must load before the ZEGO SDK.
// Only connection states and candidate types are kept: no IP addresses, names or audio.
(() => {
  const start = Date.now();
  const lines = [];
  const add = (text) => {
    if (lines.at(-1)?.text === text) return;
    lines.push({ at: ((Date.now() - start) / 1000).toFixed(0), text });
    if (lines.length > 60) lines.splice(5, 1); // keep the beginning
  };
  window.laqtaDiag = { add, text: () => lines.map((l) => `${l.at}s ${l.text}`).join("\n") };

  const Native = window.RTCPeerConnection;
  if (!Native) return add("no WebRTC");
  let count = 0;
  window.RTCPeerConnection = class extends Native {
    constructor(...args) {
      super(...args);
      const id = `pc${++count}`;
      const seen = new Set();
      this.addEventListener("iceconnectionstatechange", () => add(`${id} ice ${this.iceConnectionState}`));
      this.addEventListener("icecandidate", ({ candidate: c }) => {
        if (!c?.candidate) return;
        const kind = `${c.type}/${c.protocol}${c.relayProtocol ? `/${c.relayProtocol}` : ""}`;
        if (!seen.has(kind)) { seen.add(kind); add(`${id} route ${kind}`); }
      });
    }
  };
})();

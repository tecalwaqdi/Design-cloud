// Copies the browser files that come from npm into public/vendor.
import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/vendor", { recursive: true });
cpSync("node_modules/zego-express-engine-webrtc/ZegoExpressWebRTC.js", "public/vendor/zego.js");
for (const [pkg, weights] of [["aref-ruqaa", [700]], ["ibm-plex-sans-arabic", [400, 600]]])
  for (const set of ["arabic", "latin"])
    for (const w of weights)
      cpSync(`node_modules/@fontsource/${pkg}/files/${pkg}-${set}-${w}-normal.woff2`, `public/vendor/${pkg}-${set}-${w}.woff2`);

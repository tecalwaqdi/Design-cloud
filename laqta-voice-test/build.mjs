// Copies the browser files that come from npm into public/vendor.
import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/vendor", { recursive: true });
cpSync("node_modules/zego-express-engine-webrtc/ZegoExpressWebRTC.js", "public/vendor/zego.js");
for (const s of ["arabic", "latin"])
  cpSync(`node_modules/@fontsource-variable/readex-pro/files/readex-pro-${s}-wght-normal.woff2`, `public/vendor/readex-${s}.woff2`);

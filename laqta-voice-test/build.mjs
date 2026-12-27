// Copies the browser files that come from npm into public/vendor.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
rmSync("public/vendor", { recursive: true, force: true });
mkdirSync("public/vendor", { recursive: true });
cpSync("node_modules/zego-express-engine-webrtc/ZegoExpressWebRTC.js", "public/vendor/zego.js");
for (const [pkg, weights] of [["el-messiri", [600]], ["tajawal", [400, 500]]])
  for (const set of ["arabic", "latin"])
    for (const w of weights)
      cpSync(`node_modules/@fontsource/${pkg}/files/${pkg}-${set}-${w}-normal.woff2`, `public/vendor/${pkg}-${set}-${w}.woff2`);

// The page is bundled into the Worker itself (src/pages) rather than uploaded as separate static assets.
const types = { html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", woff2: "font/woff2" };
rmSync("src/pages", { recursive: true, force: true });
mkdirSync("src/pages", { recursive: true });
const files = readdirSync("public", { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
  .map((f) => `${f.parentPath}/${f.name}`.replaceAll("\\", "/").slice("public/".length)).sort();
const imports = [], entries = [];
files.forEach((f, i) => {
  cpSync(`public/${f}`, `src/pages/${i}.bin`);
  imports.push(`import f${i} from "./${i}.bin";`);
  entries.push(`  ${JSON.stringify(f === "index.html" ? "/" : `/${f}`)}: { body: f${i}, type: ${JSON.stringify(types[f.split(".").pop()])} },`);
});
writeFileSync("src/pages/index.js", `${imports.join("\n")}\nexport default {\n${entries.join("\n")}\n};\n`);

/* Packs public/ into the Worker, for deploys where Cloudflare's asset upload is not reachable. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../public/', import.meta.url), out = {};
for (const f of readdirSync(root, { recursive: true, withFileTypes: true })) if (f.isFile()) {
  const p = (f.parentPath + '/' + f.name).split('/public/').pop().replace(/^\/+/, '');
  out['/' + p.replace(/\/+/g, '/')] = readFileSync(new URL(p.replace(/\/+/g, '/'), root)).toString('base64');
}
writeFileSync(new URL('files.gen.js', import.meta.url), 'export default ' + JSON.stringify(out) + ';\n');
console.log(Object.keys(out).join(' '));

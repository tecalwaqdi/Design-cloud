import app from './index.js';
import files from './files.gen.js';
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', jpg: 'image/jpeg', png: 'image/png', webmanifest: 'application/manifest+json' };
const ASSETS = {
  fetch(req) {
    let p = new URL(req.url).pathname; if (p === '/') p = '/index.html';
    if (!Object.hasOwn(files, p)) return new Response('غير موجود', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    const ext = p.split('.').pop();
    return new Response(Uint8Array.from(atob(files[p]), c => c.charCodeAt(0)), { headers: { 'content-type': TYPES[ext], 'x-content-type-options': 'nosniff', 'cache-control': ext === 'jpg' ? 'public, max-age=86400' : 'no-cache' } });
  }
};
export default { fetch: (req, env, ctx) => app.fetch(req, { ...env, ASSETS }, ctx) };

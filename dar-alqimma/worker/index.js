/* Hosted version. The app needs the owner's password; a customer reaches one apartment only, by its /s/<token> link. */
import { esc, publicUnit, shareView, ST, num, rooms, baths } from '../public/share.js';

const COLS = ['buildings', 'units', 'deals', 'shares', 'log', 'settings'], DAY = 86400, enc = new TextEncoder();
const json = (o, status = 200, h = {}) => Response.json(o, { status, headers: { 'cache-control': 'no-store', ...h } });
const bad = (error, status = 400) => json({ error }, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const hmac = async (key, s) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(s)));
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; };
const now = () => Math.floor(Date.now() / 1000);
/* The password set in the app (table auth) replaces ADMIN_PASSWORD. Only a keyed hash is stored.
   Forgotten? Delete the row in auth and ADMIN_PASSWORD works again. */
const clean = v => (typeof v === 'string' ? v : '').trim();
const pwHash = (env, salt, pw) => hmac(env.SESSION_SECRET, `pw|${salt}|${pw}`);
const stored = env => env.DB.prepare('SELECT salt, hash FROM auth WHERE id = 1').first();
async function rightPassword(env, pw) {
  const a = await stored(env);
  return a ? same(await pwHash(env, a.salt, pw), a.hash) : same(await pwHash(env, '', pw), await pwHash(env, '', clean(env.ADMIN_PASSWORD)));
}
/* Changing the password also ends every open session. */
const sessionKey = async env => env.SESSION_SECRET + '|' + ((await stored(env))?.hash ?? env.ADMIN_PASSWORD);
async function cookie(req, env) {
  const exp = now() + 30 * DAY, secure = new URL(req.url).protocol === 'https:' ? ' Secure;' : '';
  return { 'set-cookie': `s=${exp}.${await hmac(await sessionKey(env), 's' + exp)}; Path=/; HttpOnly;${secure} SameSite=Lax; Max-Age=${30 * DAY}` };
}

async function isAdmin(req, env) {
  const [exp, sig] = (/(?:^|; )s=([\w.]+)/.exec(req.headers.get('cookie') || '')?.[1] || '').split('.');
  return !!sig && +exp > now() && same(await hmac(await sessionKey(env), 's' + exp), sig);
}
async function limited(env, req, max, secs) {
  const slot = Math.floor(now() / secs), k = await hmac(env.SESSION_SECRET, `${req.headers.get('cf-connecting-ip') || ''}|${slot}`);
  const [, r] = await env.DB.batch([
    env.DB.prepare('DELETE FROM tries WHERE expires < ?').bind(now()),
    env.DB.prepare('INSERT INTO tries (k, n, expires) VALUES (?, 1, ?) ON CONFLICT (k) DO UPDATE SET n = n + 1 RETURNING n').bind(k, (slot + 1) * secs)]);
  return r.results[0].n > max;
}
const list = async (env, col, tail = '') => (await env.DB.prepare(`SELECT id, data FROM docs WHERE col = ? ${tail}`).bind(col).all()).results.map(r => ({ ...JSON.parse(r.data), id: r.id }));
const one = async (env, col, id) => { const r = await env.DB.prepare('SELECT data FROM docs WHERE col = ? AND id = ?').bind(col, String(id)).first(); return r && { ...JSON.parse(r.data), id }; };
const PHOTO = /^(img\/[\w-]+\.jpg|[\w-]{8,64})$/;

function check(o) {
  if (!o || !COLS.includes(o.col) || !/^[\w-]{1,60}$/.test(o.id || '')) return 'طلب غير صالح';
  if (o.data === null) return o.col === 'settings' ? 'لا يمكن حذف الإعدادات' : '';
  const d = o.data;
  if (typeof d !== 'object' || Array.isArray(d) || JSON.stringify(d).length > 12000) return 'بيانات غير صالحة';
  if (d.photos !== undefined && !(Array.isArray(d.photos) && d.photos.every(p => PHOTO.test(p)))) return 'صورة غير صالحة';
  if (o.col === 'units') {
    if (!ST[d.status]) return 'حالة الشقة غير معروفة';
    if (!d.no || !d.b) return 'رقم الشقة والمبنى مطلوبان';
    if (['area', 'price', 'rooms', 'baths', 'floor'].some(k => !(Number.isFinite(d[k]) && d[k] >= 0))) return 'المساحة والسعر والغرف يجب أن تكون أرقامًا';
  }
  if (o.col === 'buildings' && !d.name) return 'اسم المبنى مطلوب';
  if (o.col === 'shares' && (!d.unit || typeof d.price !== 'boolean' || o.id.length < 10)) return 'رابط غير صالح';
  return '';
}

async function api(req, env, path) {
  if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return bad('الخادم غير مهيأ: أضف ADMIN_PASSWORD و SESSION_SECRET', 500);
  const post = req.method === 'POST', type = req.headers.get('content-type') || '';
  if (post) { const o = req.headers.get('origin'); if (o && o !== new URL(req.url).origin) return bad('مرفوض', 403); }
  else if (req.method !== 'GET') return bad('مرفوض', 405);

  if (path === 'photo' && post) {
    if (!await isAdmin(req, env)) return bad('سجّل الدخول أولًا', 401);
    if (type !== 'image/jpeg') return bad('ارفع صورة JPG');
    const buf = await req.arrayBuffer(), h = new Uint8Array(buf.slice(0, 3));
    if (h[0] !== 0xff || h[1] !== 0xd8 || h[2] !== 0xff) return bad('الملف ليس صورة');
    if (buf.byteLength > 1.8e6) return bad('الصورة كبيرة جدًا', 413);
    const id = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO photos (id, data) VALUES (?, ?)').bind(id, buf).run();
    return json({ id });
  }
  let body = {};
  if (post) {
    if (!type.startsWith('application/json')) return bad('مرفوض', 403);
    body = await req.json().catch(() => null); if (!body || typeof body !== 'object') return bad('طلب غير صالح');
  }
  if (path === 'login' && post) {
    if (await limited(env, req, 8, 900)) return bad('محاولات كثيرة. حاول بعد ربع ساعة.', 429);
    if (!await rightPassword(env, clean(body.password))) return bad('كلمة المرور غير صحيحة', 403);
    return json({ ok: true }, 200, await cookie(req, env));
  }
  if (path === 'logout' && post) return json({ ok: true }, 200, { 'set-cookie': 's=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' });

  if (!await isAdmin(req, env)) return bad('سجّل الدخول أولًا', 401);
  if (path === 'all' && !post) {
    const [views, ...rows] = await Promise.all([env.DB.prepare('SELECT token, n FROM views').all(), ...COLS.map(c => list(env, c, c === 'log' ? 'ORDER BY at DESC LIMIT 100' : ''))]);
    const out = Object.fromEntries(COLS.map((c, i) => [c, rows[i]])), n = Object.fromEntries(views.results.map(v => [v.token, v.n]));
    for (const s of out.shares) s.views = n[s.id] || 0;
    return json(out);
  }
  if (path === 'commit' && post) {
    const ops = body.ops;
    if (!Array.isArray(ops) || !ops.length || ops.length > 900) return bad('طلب غير صالح');
    for (const o of ops) { const e = check(o); if (e) return bad(e); }
    await env.DB.batch(ops.map(o => o.data
      ? env.DB.prepare('INSERT INTO docs (col, id, data, at) VALUES (?, ?, ?, ?) ON CONFLICT (col, id) DO UPDATE SET data = excluded.data').bind(o.col, o.id, JSON.stringify(o.data), Date.now())
      : env.DB.prepare('DELETE FROM docs WHERE col = ? AND id = ?').bind(o.col, o.id)));
    return json({ ok: true });
  }
  if (path === 'password' && post) {
    const next = clean(body.next);
    if (next.length < 8 || next.length > 100) return bad('كلمة المرور الجديدة من 8 إلى 100 حرف');
    if (await limited(env, req, 8, 900)) return bad('محاولات كثيرة. حاول بعد ربع ساعة.', 429);
    if (!await rightPassword(env, clean(body.current))) return bad('كلمة المرور الحالية غير صحيحة', 403);
    const salt = crypto.randomUUID(), hash = await pwHash(env, salt, next), at = new Date();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO auth (id, salt, hash) VALUES (1, ?, ?) ON CONFLICT (id) DO UPDATE SET salt = excluded.salt, hash = excluded.hash').bind(salt, hash),
      env.DB.prepare("INSERT INTO docs (col, id, data, at) VALUES ('log', ?, ?, ?)").bind(crypto.randomUUID(), JSON.stringify({ at: at.toISOString(), text: 'تغيّرت كلمة المرور' }), +at)]);
    return json({ ok: true }, 200, await cookie(req, env));
  }
  if (path === 'photo-delete' && post) { await env.DB.prepare('DELETE FROM photos WHERE id = ?').bind(String(body.id)).run(); return json({ ok: true }); }
  return bad('غير موجود', 404);
}

const page = (title, head, body, status = 200) => new Response(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="robots" content="noindex">${head}<link rel="icon" href="/img/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;500;600&display=swap"><link rel="stylesheet" href="/app.css"><link rel="stylesheet" href="/share.css"></head><body>${body}</body></html>`,
  { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff' } });

async function share(req, env, t) {
  const s = /^\w{10,40}$/.test(t) && await one(env, 'shares', t), unit = s && await one(env, 'units', s.unit);
  if (!unit) return page('الرابط غير متاح', '', '<main class="svp"><div class="sheet"><h1>هذا الرابط لم يعد متاحًا</h1><p>اطلب رابطًا جديدًا ممن أرسله لك.</p></div></main>', 404);
  const [building, settings] = await Promise.all([one(env, 'buildings', unit.b), one(env, 'settings', 'main')]), origin = new URL(req.url).origin;
  const d = publicUnit({ unit, building, settings: settings || {}, showPrice: s.price === true, url: p => p.startsWith('img/') ? '/' + p : '/p/' + p });
  if (!/bot|crawl|facebookexternalhit|whatsapp|preview/i.test(req.headers.get('user-agent') || '')) await env.DB.prepare('INSERT INTO views (token, n) VALUES (?, 1) ON CONFLICT (token) DO UPDATE SET n = n + 1').bind(t).run();
  const desc = [d.floor, `${num(d.area)} م²`, rooms(d.rooms), baths(d.baths), d.price].filter(Boolean).join('، ');
  return page(d.title, `<meta property="og:type" content="website"><meta property="og:title" content="${esc(d.title)}"><meta property="og:description" content="${esc(desc)}"><meta name="description" content="${esc(desc)}">${d.photos[0] ? `<meta property="og:image" content="${esc(origin + d.photos[0])}">` : ''}`,
    `<main class="svp">${shareView(d)}</main><script type="module">import{shareInit}from"/share.js";shareInit(document)</script>`);
}

export default {
  async fetch(req, env) {
    const p = new URL(req.url).pathname;
    try {
      if (p.startsWith('/s/')) return await share(req, env, p.slice(3));
      if (p.startsWith('/p/')) {
        const r = await env.DB.prepare('SELECT data FROM photos WHERE id = ?').bind(p.slice(3)).first();
        return r ? new Response(new Uint8Array(r.data), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' } }) : new Response('', { status: 404 });
      }
      if (p.startsWith('/api/')) return await api(req, env, p.slice(5));
    } catch (e) { console.error(e); return bad('حدث خطأ في الخادم', 500); }
    return env.ASSETS.fetch(req);
  }
};

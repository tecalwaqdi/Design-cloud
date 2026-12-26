/* API for the hosted site. Public visitors see units and contact settings only;
   buyers, payments, requests and the log need the management session. */
const ADMIN = ['deals', 'leads', 'log'], COLS = ['units', 'settings', ...ADMIN];
const DAY = 86400, enc = new TextEncoder();
const json = (o, status = 200, h = {}) => Response.json(o, { status, headers: { 'cache-control': 'no-store', ...h } });
const bad = (error, status = 400) => json({ error }, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const hmac = async (key, s) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(s)));
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; };
const now = () => Math.floor(Date.now() / 1000);
/* Changing the password also ends every open session. */
const sessionKey = env => env.SESSION_SECRET + '|' + env.ADMIN_PASSWORD;

async function isAdmin(req, env) {
  const [exp, sig] = (/(?:^|; )s=([\w.]+)/.exec(req.headers.get('cookie') || '')?.[1] || '').split('.');
  return !!sig && +exp > now() && same(await hmac(sessionKey(env), 's' + exp), sig);
}
/* Counts this try and says whether the caller is over the limit. */
async function limited(env, req, kind, max, secs) {
  const slot = Math.floor(now() / secs), k = await hmac(env.SESSION_SECRET, `${kind}|${req.headers.get('cf-connecting-ip') || ''}|${slot}`);
  const [, r] = await env.DB.batch([
    env.DB.prepare('DELETE FROM tries WHERE expires < ?').bind(now()),
    env.DB.prepare('INSERT INTO tries (k, n, expires) VALUES (?, 1, ?) ON CONFLICT (k) DO UPDATE SET n = n + 1 RETURNING n').bind(k, (slot + 1) * secs)]);
  return r.results[0].n > max;
}
const read = async (env, col, tail = '') => (await env.DB.prepare(`SELECT id, data FROM docs WHERE col = ? ${tail}`).bind(col).all()).results.map(r => ({ ...JSON.parse(r.data), id: r.id }));
const text = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';

function check(o) {
  if (!o || !COLS.includes(o.col) || !/^[\w-]{1,40}$/.test(o.id || '')) return 'طلب غير صالح';
  if (o.data === null) return o.col === 'settings' ? 'لا يمكن حذف الإعدادات' : '';
  if (typeof o.data !== 'object' || Array.isArray(o.data) || JSON.stringify(o.data).length > 6000) return 'بيانات غير صالحة';
  if (o.col === 'units') {
    const u = o.data;
    if (!['available', 'reserved', 'sold'].includes(u.status)) return 'حالة الشقة غير معروفة';
    if (!u.no || ![1, 2, 3, 4, 5].includes(u.floor)) return 'رقم الشقة والدور مطلوبان';
    if (['area', 'price', 'rooms', 'baths'].some(k => !(Number.isFinite(u[k]) && u[k] >= 0))) return 'المساحة والسعر والغرف يجب أن تكون أرقامًا';
  }
  return '';
}

async function api(req, env, path) {
  if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return bad('الخادم غير مهيأ: أضف ADMIN_PASSWORD و SESSION_SECRET', 500);
  const post = req.method === 'POST';
  let body = {};
  if (post) {
    const o = req.headers.get('origin');
    if ((o && o !== new URL(req.url).origin) || !(req.headers.get('content-type') || '').startsWith('application/json')) return bad('مرفوض', 403);
    body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') return bad('طلب غير صالح');
  } else if (req.method !== 'GET') return bad('مرفوض', 405);

  if (path === 'me' && !post) return json({ admin: await isAdmin(req, env) });
  if (path === 'public' && !post) {
    const [units, set] = await Promise.all([read(env, 'units'), read(env, 'settings')]), settings = set.find(s => s.id === 'main') || {};
    if (settings.hidePrices) for (const u of units) u.price = 0;
    return json({ units, settings });
  }
  if (path === 'leads' && post) {
    const l = { name: text(body.name, 80), phone: text(body.phone, 20), unit: text(body.unit, 40), note: text(body.note, 500) };
    if (l.name.length < 2 || !/^\+?[\d\s-]{8,18}$/.test(l.phone)) return bad('تأكد من الاسم ورقم الجوال');
    if (await limited(env, req, 'lead', 6, 3600)) return bad('أرسلت عدة طلبات. حاول بعد ساعة.', 429);
    if (l.unit && !await env.DB.prepare("SELECT 1 FROM docs WHERE col = 'units' AND id = ?").bind(l.unit).first()) l.unit = '';
    await env.DB.prepare("INSERT INTO docs (col, id, data, at) VALUES ('leads', ?, ?, ?)").bind(crypto.randomUUID(), JSON.stringify({ ...l, status: 'new', at: new Date().toISOString() }), Date.now()).run();
    return json({ ok: true });
  }
  if (path === 'login' && post) {
    if (await limited(env, req, 'login', 8, 900)) return bad('محاولات كثيرة. حاول بعد ربع ساعة.', 429);
    const k = env.SESSION_SECRET;
    if (!same(await hmac(k, text(body.password, 200)), await hmac(k, env.ADMIN_PASSWORD.trim()))) return bad('كلمة المرور غير صحيحة', 401);
    const exp = now() + 7 * DAY, secure = new URL(req.url).protocol === 'https:' ? ' Secure;' : '';
    return json({ ok: true }, 200, { 'set-cookie': `s=${exp}.${await hmac(sessionKey(env), 's' + exp)}; Path=/; HttpOnly;${secure} SameSite=Strict; Max-Age=${7 * DAY}` });
  }
  if (path === 'logout' && post) return json({ ok: true }, 200, { 'set-cookie': 's=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0' });

  if (!path.startsWith('admin/')) return bad('غير موجود', 404);
  if (!await isAdmin(req, env)) return bad('سجّل الدخول أولًا', 401);
  if (path === 'admin/all' && !post) {
    const [units, set, deals, leads, log] = await Promise.all([read(env, 'units'), read(env, 'settings'), read(env, 'deals'), read(env, 'leads', 'ORDER BY at DESC LIMIT 500'), read(env, 'log', 'ORDER BY at DESC LIMIT 100')]);
    return json({ units, settings: set.find(s => s.id === 'main') || {}, deals, leads, log });
  }
  if (path === 'admin/commit' && post) {
    const ops = body.ops;
    if (!Array.isArray(ops) || !ops.length || ops.length > 60) return bad('طلب غير صالح');
    for (const o of ops) { const e = check(o); if (e) return bad(e); }
    await env.DB.batch(ops.map(o => o.data
      ? env.DB.prepare('INSERT INTO docs (col, id, data, at) VALUES (?, ?, ?, ?) ON CONFLICT (col, id) DO UPDATE SET data = excluded.data').bind(o.col, o.id, JSON.stringify(o.data), Date.now())
      : env.DB.prepare('DELETE FROM docs WHERE col = ? AND id = ?').bind(o.col, o.id)));
    return json({ ok: true });
  }
  return bad('غير موجود', 404);
}

export default {
  async fetch(req, env) {
    const p = new URL(req.url).pathname;
    if (p === '/admin') return Response.redirect(new URL('/#admin', req.url).href, 302);
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    try { return await api(req, env, p.slice(5)); }
    catch (e) { console.error(e); return bad('حدث خطأ في الخادم', 500); }
  }
};

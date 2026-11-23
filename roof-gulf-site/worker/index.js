// Worker موقع روف الخليج: يعرض الصفحات من المحتوى المخزّن في KV، ويقدّم لوحة التحكم على /admin
import DEFAULTS from './defaults.js';
import STATIC from './static.js';
import { renderPage, render404, PAGE_PATHS, ICON_NAMES, esc } from './render.js';
import ICONS from './icons.js';

const CONTENT_KEY = 'content';
const AUTH_KEY = 'auth';
const SESSION_HOURS = 12;
const MAX_STR = 6000, MAX_ITEMS = 60;
const enc = new TextEncoder();

/* ---------------- المحتوى ---------------- */
function sanitize(input, tpl) {
  if (Array.isArray(tpl)) {
    const itemTpl = tpl[0];
    if (!Array.isArray(input)) return tpl;
    return input.slice(0, MAX_ITEMS).filter((x) => x && typeof x === 'object').map((x) => sanitize(x, itemTpl));
  }
  if (tpl && typeof tpl === 'object') {
    const out = {};
    for (const k of Object.keys(tpl)) out[k] = sanitize(input && typeof input === 'object' ? input[k] : undefined, tpl[k]);
    if (out.icon !== undefined && !ICON_NAMES.includes(out.icon)) out.icon = tpl.icon && ICON_NAMES.includes(tpl.icon) ? tpl.icon : 'star';
    return out;
  }
  if (input === undefined || input === null) return typeof tpl === 'string' ? tpl : '';
  return String(input).slice(0, MAX_STR);
}
async function getContent(env) {
  let saved = null;
  try { saved = env.CONTENT ? await env.CONTENT.get(CONTENT_KEY, 'json') : null; } catch (e) { saved = null; }
  return saved ? sanitize(saved, DEFAULTS) : DEFAULTS;
}

/* ---------------- الأمان ---------------- */
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}
async function pbkdf2(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256));
}
function safeEq(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0;
}
async function checkPassword(env, pw) {
  if (!pw) return false;
  const stored = await env.CONTENT.get(AUTH_KEY, 'json');
  if (stored && stored.salt && stored.hash) return safeEq(await pbkdf2(pw, stored.salt), stored.hash);
  return !!env.ADMIN_PASSWORD && safeEq(await hmac(env.SESSION_SECRET, pw), await hmac(env.SESSION_SECRET, env.ADMIN_PASSWORD));
}
async function sessionVersion(env) {
  const stored = await env.CONTENT.get(AUTH_KEY, 'json');
  return stored && stored.v ? String(stored.v) : '0';
}
async function makeSession(env) {
  const exp = Date.now() + SESSION_HOURS * 3600e3, ver = await sessionVersion(env);
  const payload = `${exp}.${ver}`;
  return `${payload}.${await hmac(env.SESSION_SECRET, payload)}`;
}
async function isAuthed(req, env) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)rg_admin=([^;]+)/);
  if (!m || !env.SESSION_SECRET) return false;
  const [exp, ver, sig] = m[1].split('.');
  if (!exp || !sig || Date.now() > +exp) return false;
  if (!safeEq(sig, await hmac(env.SESSION_SECRET, `${exp}.${ver}`))) return false;
  return ver === (await sessionVersion(env));
}
const cookie = (val, maxAge) => `rg_admin=${val}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
function sameOrigin(req) {
  const o = req.headers.get('origin');
  return !o || o === new URL(req.url).origin;
}
async function rateLimited(env, ip) {
  const k = `rl:${ip}`, n = parseInt((await env.CONTENT.get(k)) || '0', 10);
  return n >= 8;
}
async function noteFailure(env, ip) {
  const k = `rl:${ip}`, n = parseInt((await env.CONTENT.get(k)) || '0', 10);
  await env.CONTENT.put(k, String(n + 1), { expirationTtl: 900 });
}

/* ---------------- الاستجابات ---------------- */
const SEC_HEADERS = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN' };
const html = (body, status = 200, extra = {}) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...SEC_HEADERS, ...extra } });
const json = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEC_HEADERS, ...extra } });
function asset(path, url) {
  const f = STATIC[path]; if (!f) return null;
  const bin = Uint8Array.from(atob(f[1]), (ch) => ch.charCodeAt(0));
  const immutable = url.searchParams.get('v') === f[2];
  return new Response(bin, { headers: { 'content-type': f[0], 'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=3600', ...SEC_HEADERS } });
}

function adminShell(title, body, extraHead = '') {
  const v = (p) => (STATIC[p] ? `${p}?v=${STATIC[p][2]}` : p);
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>${title} | لوحة تحكم روف الخليج</title><link rel="icon" type="image/png" href="/assets/img/favicon.png">
<link rel="stylesheet" href="${v('/assets/fonts.css')}"><link rel="stylesheet" href="${v('/assets/admin.css')}">${extraHead}</head><body>${body}</body></html>`;
}
function loginPage(msg = '') {
  return adminShell('تسجيل الدخول', `<main class="login"><form method="post" action="/admin/login" class="login-box">
<img src="/assets/img/logo.png" alt="" width="72" height="72"><h1>لوحة التحكم</h1><p>روف الخليج — إدارة محتوى الموقع</p>
${msg ? `<div class="alert">${esc(msg)}</div>` : ''}
<label>كلمة المرور<input type="password" name="password" autocomplete="current-password" required autofocus></label>
<button class="btn" type="submit">دخول</button><a class="back" href="/">← العودة للموقع</a></form></main>`);
}

/* ---------------- لوحة التحكم ---------------- */
async function handleAdmin(req, env, url) {
  const p = url.pathname.replace(/\/+$/, '') || '/admin';
  if (!env.CONTENT || !env.SESSION_SECRET) return html(adminShell('غير مهيأة', '<main class="login"><div class="login-box"><h1>لوحة التحكم غير مهيأة</h1><p>يلزم ربط KV وضبط الأسرار SESSION_SECRET و ADMIN_PASSWORD.</p></div></main>'), 503);
  const ip = req.headers.get('cf-connecting-ip') || 'x';

  if (p === '/admin/login' && req.method === 'POST') {
    if (!sameOrigin(req)) return html(loginPage('طلب غير صالح.'), 403);
    if (await rateLimited(env, ip)) return html(loginPage('محاولات كثيرة. حاول بعد 15 دقيقة.'), 429);
    const form = await req.formData();
    if (await checkPassword(env, String(form.get('password') || ''))) {
      return new Response(null, { status: 303, headers: { location: '/admin', 'set-cookie': cookie(await makeSession(env), SESSION_HOURS * 3600) } });
    }
    await noteFailure(env, ip);
    await new Promise((r) => setTimeout(r, 700));
    return html(loginPage('كلمة المرور غير صحيحة.'), 401);
  }
  if (p === '/admin/logout') {
    return new Response(null, { status: 303, headers: { location: '/admin', 'set-cookie': cookie('', 0) } });
  }

  const authed = await isAuthed(req, env);
  if (p === '/admin') {
    if (!authed) return html(loginPage());
    const v = (x) => `${x}?v=${STATIC[x] ? STATIC[x][2] : '0'}`;
    return html(adminShell('المحتوى', '<div id="app"><div class="loading">جارٍ التحميل…</div></div>', `<script src="${v('/assets/admin.js')}" defer></script>`));
  }

  if (!p.startsWith('/admin/api/')) return html(loginPage(), 404);
  if (!authed) return json({ error: 'انتهت الجلسة، سجّل الدخول من جديد.' }, 401);
  if (req.method !== 'GET' && (!sameOrigin(req) || !(req.headers.get('content-type') || '').includes('application/json'))) return json({ error: 'طلب غير صالح.' }, 403);

  if (p === '/admin/api/content' && req.method === 'GET') {
    const raw = await env.CONTENT.get(CONTENT_KEY, 'json');
    const meta = await env.CONTENT.get('content-meta', 'json');
    return json({ content: await getContent(env), defaults: DEFAULTS, icons: ICON_NAMES, iconSvgs: ICONS, customized: !!raw, meta });
  }
  if (p === '/admin/api/content' && req.method === 'PUT') {
    let body; try { body = await req.json(); } catch (e) { return json({ error: 'بيانات غير صالحة.' }, 400); }
    const clean = sanitize(body && body.content, DEFAULTS);
    if (!clean.company.name.trim()) return json({ error: 'اسم الشركة مطلوب.' }, 400);
    await env.CONTENT.put(CONTENT_KEY, JSON.stringify(clean));
    const meta = { saved_at: new Date().toISOString() };
    await env.CONTENT.put('content-meta', JSON.stringify(meta));
    return json({ ok: true, content: clean, meta });
  }
  if (p === '/admin/api/reset' && req.method === 'POST') {
    await env.CONTENT.delete(CONTENT_KEY);
    await env.CONTENT.put('content-meta', JSON.stringify({ saved_at: new Date().toISOString(), reset: true }));
    return json({ ok: true, content: DEFAULTS });
  }
  if (p === '/admin/api/password' && req.method === 'POST') {
    let body; try { body = await req.json(); } catch (e) { return json({ error: 'بيانات غير صالحة.' }, 400); }
    if (!(await checkPassword(env, String(body.current || '')))) return json({ error: 'كلمة المرور الحالية غير صحيحة.' }, 400);
    const pw = String(body.next || '');
    if (pw.length < 10) return json({ error: 'كلمة المرور الجديدة يجب أن تكون 10 أحرف على الأقل.' }, 400);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const old = await env.CONTENT.get(AUTH_KEY, 'json');
    const auth = { salt, hash: await pbkdf2(pw, salt), v: ((old && +old.v) || 0) + 1, changed_at: new Date().toISOString() };
    await env.CONTENT.put(AUTH_KEY, JSON.stringify(auth));
    return json({ ok: true }, 200, { 'set-cookie': cookie(await makeSession(env), SESSION_HOURS * 3600) });
  }
  return json({ error: 'غير موجود' }, 404);
}

/* ---------------- الموقع ---------------- */
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    let path;
    try { path = decodeURIComponent(url.pathname); } catch (e) { path = url.pathname; }

    if (path === '/admin' || path.startsWith('/admin/')) return handleAdmin(req, env, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, HEAD' } });

    if (path.startsWith('/assets/')) return asset(path, url) || html(render404(await getContent(env)), 404);
    if (path === '/robots.txt') return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: https://www.roofgulf.com/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (path === '/sitemap.xml') return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${PAGE_PATHS.map((p) => `<url><loc>https://www.roofgulf.com${p}</loc></url>`).join('')}</urlset>\n`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
    if (path === '/favicon.ico') return Response.redirect(new URL('/assets/img/favicon.png', url).toString(), 301);

    // روابط قديمة/بديلة: /about → /about/ ، /about/index.html → /about/ ، /about.html → /about/
    let target = null;
    if (path.endsWith('/index.html')) target = path.slice(0, -10);
    else if (path.endsWith('.html') && PAGE_PATHS.includes(path.slice(0, -5) + '/')) target = path.slice(0, -5) + '/';
    else if (!path.endsWith('/') && PAGE_PATHS.includes(path + '/')) target = path + '/';
    if (target !== null) { url.pathname = target; return Response.redirect(url.toString(), 301); }

    const c = await getContent(env);
    const page = renderPage(c, path);
    return page ? html(page) : html(render404(c), 404);
  },
};

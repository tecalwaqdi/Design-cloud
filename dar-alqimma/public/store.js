/* One data interface over two back ends:
   the Cloudflare Worker (/api, D1) when hosted, or the private claude.ai preview database.
   Everything here is the owner's; customers only ever reach /s/<token> on the Worker. */
export const S = { buildings: [], units: [], deals: {}, shares: [], log: [], settings: {}, ready: false, mode: '', need: '', error: '' };
const subs = [], emit = () => subs.forEach(f => f());
export const sub = f => subs.push(f);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const token = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => (x % 36).toString(36)).join('');
export const hosted = () => S.mode === 'server';
export const photoUrl = p => p.startsWith('img/') ? p : (hosted() ? 'p/' : '/_blob/') + p;
export const shareUrl = t => location.origin + '/s/' + t;
const COLS = ['buildings', 'units', 'deals', 'shares', 'log', 'settings'];
let db, assets;

/* Units saved before buildings existed belong to the first building. */
const FIRST = 'b107';
function put(col, rows) {
  if (col === 'units') S.units = rows.map(u => ({ ...u, b: u.b || FIRST }));
  else if (col === 'deals') S.deals = Object.fromEntries(rows.map(d => [d.id, d]));
  else if (col === 'settings') S.settings = rows.find(r => r.id === 'main') || {};
  else if (col === 'log') S.log = rows.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  else S[col] = rows;
}
async function call(path, body, raw) {
  const r = await fetch('api/' + path, body === undefined ? {} : { method: 'POST', headers: { 'content-type': raw ? body.type : 'application/json' }, body: raw ? body : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'تعذّر الاتصال بالخادم'), { status: r.status });
  return j;
}
export async function refresh() {
  try { const j = await call('all'); for (const c of COLS) put(c, j[c]); S.ready = true; S.need = S.error = ''; }
  catch (e) { if (e.status === 401) { S.need = 'login'; S.ready = false; } else if (!S.ready) S.error = e.message; else return; }
  emit();
}
export async function start() {
  if (!window.claude?.use) {
    S.mode = 'server'; await refresh();
    setInterval(() => document.visibilityState === 'visible' && S.ready && refresh(), 30000);
    return;
  }
  S.mode = 'preview';
  const stop = t => { clearTimeout(slow); if (!S.ready) { S.error = t; emit(); } };
  const slow = setTimeout(() => stop('تأخر تحميل البيانات. أعد فتح الصفحة.'), 12000);
  db = await claude.use('db');
  if (!db) return stop('سجّل الدخول لفتح بيانات الشقق.');
  const seen = new Set();
  for (const c of COLS) {
    let q = db.collection(c); if (c === 'log') q = q.orderBy('at', 'desc').limit(100);
    q.onSnapshot(s => { put(c, s.docs.map(d => ({ ...d.data(), id: d.id }))); seen.add(c); if (seen.size === COLS.length) { clearTimeout(slow); S.ready = true; S.error = ''; } if (S.ready) emit(); }, () => stop('هذه الصفحة خاصة بالإدارة.'));
  }
  assets = await claude.use('assets');
}
/* ops: [{col, id, data}], data null deletes */
export async function commit(ops, text) {
  ops = ops.map(({ col, id, data }) => { if (data) { const { id: _, views, ...d } = data; data = d; } return { col, id, data }; });
  if (text) ops.push({ col: 'log', id: uid(), data: { at: new Date().toISOString(), text } });
  if (hosted()) { await call('commit', { ops }); return refresh(); }
  for (const o of ops) { const r = db.doc(o.col + '/' + o.id); await (o.data ? r.set(o.data) : r.delete()); }
}
async function shrink(file) {
  let bmp; try { bmp = await createImageBitmap(file); } catch { throw new Error(`تعذّر فتح ${file.name}. استخدم صورة JPG أو PNG.`); }
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('تعذّر تجهيز الصورة')), 'image/jpeg', .82));
}
export async function upload(file) {
  const blob = await shrink(file);
  if (hosted()) return (await call('photo', blob, true)).id;
  if (!assets) throw new Error('رفع الصور غير متاح هنا');
  return (await assets.upload(blob)).id;
}
export async function dropPhoto(id) {
  if (id.startsWith('img/')) return;
  try { await (hosted() ? call('photo-delete', { id }) : assets?.delete(id)); } catch { /* the photo is already unlinked */ }
}
export async function login(password) { await call('login', { password }); await refresh(); }
export const changePassword = (current, next) => call('password', { current, next });
export async function logout() { await call('logout', {}); await refresh(); }

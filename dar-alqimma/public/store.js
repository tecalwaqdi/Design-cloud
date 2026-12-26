/* One data interface over two back ends:
   - the Cloudflare Worker (/api, D1) when the site is hosted
   - the artifact database when it is opened as a claude.ai preview
   Collections: units, settings (public) · deals, leads, log (management only) */
const Store = (() => {
  const S = { units: [], settings: {}, deals: {}, leads: [], log: [], ready: false, admin: false, mode: '', error: '' };
  const subs = new Set();
  const emit = () => subs.forEach(f => f(S));
  const inArtifact = !!window.claude?.use;
  let db = null, adminOn = false;
  const byNew = a => a.sort((x, y) => String(y.at).localeCompare(String(x.at)));
  const rows = s => s.docs.map(d => ({ ...d.data(), id: d.id }));

  async function call(path, body) {
    const r = await fetch('/api/' + path, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || 'تعذّر الاتصال بالخادم'), { status: r.status });
    return j;
  }
  function take(j) {
    S.units = j.units; S.settings = j.settings || {};
    if (j.deals) { S.deals = Object.fromEntries(j.deals.map(d => [d.id, d])); S.leads = byNew(j.leads); S.log = byNew(j.log); S.admin = true; }
    S.ready = true; S.error = ''; emit();
  }
  async function refresh() {
    try { take(await call(S.admin ? 'admin/all' : 'public')); }
    catch (e) {
      if (e.status === 401) { S.admin = false; return refresh(); }
      if (!S.ready) { S.error = e.message; emit(); }
    }
  }
  async function start() {
    if (!inArtifact) {
      S.mode = 'server';
      try { S.admin = (await call('me')).admin; } catch {}
      await refresh();
      setInterval(() => document.visibilityState === 'visible' && refresh(), 20000);
      return;
    }
    S.mode = 'artifact';
    const slow = setTimeout(() => { if (!S.ready) { S.error = 'تأخر تحميل البيانات. تأكد من تسجيل الدخول ثم أعد فتح الصفحة.'; emit(); } }, 10000);
    db = await claude.use('db');
    if (!db) { clearTimeout(slow); S.error = 'سجّل الدخول لعرض بيانات الشقق.'; return emit(); }
    const fail = () => { clearTimeout(slow); S.error = 'تعذّر تحميل البيانات.'; emit(); };
    db.collection('units').onSnapshot(s => { clearTimeout(slow); S.units = rows(s); S.ready = true; S.error = ''; emit(); }, fail);
    db.collection('settings').onSnapshot(s => { S.settings = rows(s).find(x => x.id === 'main') || {}; emit(); }, () => {});
  }
  /* Management data: the back end decides who may read it. */
  async function openAdmin() {
    if (S.mode === 'server') return S.admin;
    if (!db) return false;
    if (adminOn) return S.admin;
    try { if (!await (await claude.use('user'))?.canEdit()) return false; await db.collection('deals').get(); } catch { return false; }
    if (adminOn) return true;
    adminOn = S.admin = true;
    db.collection('deals').onSnapshot(s => { S.deals = Object.fromEntries(rows(s).map(d => [d.id, d])); emit(); }, () => {});
    db.collection('leads').onSnapshot(s => { S.leads = byNew(rows(s)); emit(); }, () => {});
    db.collection('log').orderBy('at', 'desc').limit(100).onSnapshot(s => { S.log = byNew(rows(s)); emit(); }, () => {});
    return true;
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const clean = d => { const { id, ...o } = d; return o; };
  /* ops: [{col, id, data}] — data null deletes */
  async function commit(ops, text) {
    ops = ops.map(o => ({ ...o, data: o.data && clean(o.data) }));
    if (text) ops.push({ col: 'log', id: uid(), data: { at: new Date().toISOString(), text } });
    if (S.mode === 'server') { await call('admin/commit', { ops }); await refresh(); }
    else for (const o of ops) { const ref = db.doc(o.col + '/' + o.id); await (o.data ? ref.set(o.data) : ref.delete()); }
  }
  async function addLead(l) {
    if (S.mode === 'server') return call('leads', l);
    if (!db) throw new Error('سجّل الدخول لإرسال الطلب');
    const doc = { ...l, at: new Date().toISOString(), status: 'new' };
    /* Preview rules: a visitor may write only the request under their own id (the latest one counts). */
    if (S.admin) return db.doc('leads/' + uid()).set(doc);
    const user = await claude.use('user'), me = user && await user.id();
    if (!me) throw new Error('سجّل الدخول لإرسال الطلب');
    await db.doc('leads/' + me).set(doc);
  }
  return { S, start, openAdmin, commit, addLead, refresh, uid, sub: f => subs.add(f),
    login: async password => { await call('login', { password }); S.admin = true; await refresh(); },
    logout: async () => { await call('logout', {}); S.admin = false; S.deals = {}; S.leads = []; S.log = []; await refresh(); } };
})();

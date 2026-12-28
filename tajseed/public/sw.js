/* يفتح التطبيق حتى مع ضعف الشبكة. الصفحة من الشبكة أولًا فيصل كل تحديث فورًا، وبيانات الطلاب (/api) لا تُحفظ هنا أبدًا. */
const C = 'tajseed-1', MAX = 80
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C), r = await fetch('/', { cache: 'no-cache' })
  if (r.ok && !r.redirected) { const h = await r.clone().text(); await c.put('/', r); await Promise.all([...h.matchAll(/\/assets\/[^"']+/g)].map(m => c.add(m[0]).catch(() => {}))) }
  await self.skipWaiting()
})()))
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== C) await caches.delete(k); await self.clients.claim() })()))
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url)
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api')) return
  if (r.mode === 'navigate') e.respondWith((async () => {
    const c = await caches.open(C)
    try { const x = await fetch(r); if (x.ok && !x.redirected && x.headers.get('content-type')?.includes('text/html')) e.waitUntil(c.put('/', x.clone())); return x }
    catch { return (await c.match('/')) ?? Response.error() }
  })())
  else if (u.pathname.startsWith('/assets/')) e.respondWith((async () => {
    const c = await caches.open(C), hit = await c.match(r.url); if (hit) return hit
    const x = await fetch(r)
    if (x.status === 200) e.waitUntil((async () => { await c.put(r.url, x.clone()); const k = (await c.keys()).filter(q => new URL(q.url).pathname !== '/'); for (const q of k.slice(0, Math.max(0, k.length - MAX))) await c.delete(q) })())
    return x
  })())
})

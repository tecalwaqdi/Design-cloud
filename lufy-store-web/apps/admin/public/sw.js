// Admin service worker: shows push notifications (new orders, support tickets) and opens the right page on tap.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let m = { title: "لوفي ستور", body: "", url: "/" };
  try { if (e.data) m = { ...m, ...e.data.json() }; } catch { if (e.data) m.body = e.data.text(); }
  e.waitUntil(self.registration.showNotification(m.title, {
    body: m.body,
    icon: "/icon-192.png",
    badge: "/badge-96.png",
    tag: m.tag || undefined,
    renotify: !!m.tag,
    dir: "rtl",
    lang: "ar",
    data: { url: m.url || "/" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/", self.location.origin).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) {
      if (new URL(w.url).origin === self.location.origin) { await w.focus(); return w.navigate(url); }
    }
    return self.clients.openWindow(url);
  })());
});

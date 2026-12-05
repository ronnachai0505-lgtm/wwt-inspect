const CACHE = "wwt-inspect-v17";
const SHELL = ["./","./index.html","./style.css","./app.js","./config.js","./icons.js","./i18n.js","./i18n2.js","./backend.js","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // เปิดจากแคชทันที แล้วอัปเดตเบื้องหลัง (เวอร์ชันใหม่ขึ้นตอนเปิดครั้งถัดไป)
  e.respondWith(caches.match(e.request).then(hit => { const net = fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; }); return hit ? (net.catch(() => {}), hit) : net; }));
});

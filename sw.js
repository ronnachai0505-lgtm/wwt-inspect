const CACHE = "wwt-inspect-v23";
const SHELL = ["./","./index.html","./style.css","./app.js","./scenes.js","./logo-dot.png","./config.js","./icons.js","./i18n.js","./i18n2.js","./backend.js","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // เปิดจากแคชทันที แล้วอัปเดตเบื้องหลัง (เวอร์ชันใหม่ขึ้นตอนเปิดครั้งถัดไป)
  e.respondWith(caches.match(e.request).then(hit => { const net = fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; }); return hit ? (net.catch(() => {}), hit) : net; }));
});
// ---------- แจ้งเตือนในแอป (Web Push แบบไม่มีข้อความ: ได้สัญญาณแล้วไปดึงข้อความจากเซิร์ฟเวอร์) ----------
const kvDb = () => new Promise((ok, no) => { const r = indexedDB.open("wwt-push", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kvGet = async k => { try { const d = await kvDb(); return await new Promise(ok => { const q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); } catch (e) { return null; } };
self.addEventListener("push", e => e.waitUntil((async () => {
  let items = [];
  try { const api = await kvGet("api"), dk = await kvGet("devKey"); if (api && dk) { const r = await fetch(api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "inbox", devKey: dk }) }); const j = await r.json(); items = j.items || []; } } catch (x) {}
  if (!items.length) items = [{ t: "แผนกระบบบำบัด", b: "มีการแจ้งเตือนใหม่ — เปิดแอปเพื่อดู", tag: "wwt-generic" }];
  await Promise.all(items.map(m => self.registration.showNotification(m.t, { body: m.b, tag: m.tag || "wwt", renotify: true, icon: "icon-192.png", badge: "icon-192.png" })));
})()));
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => { const c = cs.find(x => "focus" in x); return c ? c.focus() : self.clients.openWindow("./"); })); });

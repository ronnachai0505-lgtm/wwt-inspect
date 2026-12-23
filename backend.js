// ชั้นข้อมูล: Api (Apps Script จริง, ยืนยันตัวตนที่เซิร์ฟเวอร์) / Demo (ข้อมูลในเครื่อง ใช้ทดลอง — ล็อกอินเป็นแบบจำลองในเครื่องเท่านั้น)
// รายงาน R: {id, ts, emp, area, a:{itemKey:ค่า}, flags[], dist, note, tid:{p:ref}, fid:{p:ref}}
(() => {
const C = window.APP_CONFIG, DEMO = C.MODE === "demo";
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2));
window.uid = uid;
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
const fail = c => { const e = new Error(c); e.code = c; throw e; };

// ---------- IndexedDB (หรือหน่วยความจำถ้าใช้ไม่ได้) ----------
const STORES = { q: "clientId", reports: "id", imgs: "ref", users: "code", areas: "id" };
const dbp = new Promise((res, rej) => { const r = indexedDB.open(DEMO ? "wwt-demo" : "wwt", 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of Object.entries(STORES)) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const memStores = {};
const memStore = name => { const m = memStores[name] || (memStores[name] = new Map()), key = STORES[name];
  const req = v => { const r = { result: v }; setTimeout(() => r.onsuccess && r.onsuccess(), 0); return r; };
  return { put: o => { m.set(o[key], o); return req(); }, get: k => req(m.get(k)), delete: k => { m.delete(k); return req(); }, getAll: () => req([...m.values()]), count: () => req(m.size), clear: () => { m.clear(); return req(); } }; };
const op = async (store, mode, fn) => { const db = await dbp.catch(() => null); if (!db) return new Promise(res => { const r = fn(memStore(store)); r.onsuccess = () => res(r.result); });
  return new Promise((res, rej) => { const t = db.transaction(store, mode), s = t.objectStore(store), r = fn(s); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); };
const put = (s, o) => op(s, "readwrite", st => st.put(o)), get = (s, k) => op(s, "readonly", st => st.get(k)), all = s => op(s, "readonly", st => st.getAll()), del = (s, k) => op(s, "readwrite", st => st.delete(k)), count = s => op(s, "readonly", st => st.count()), clear = s => op(s, "readwrite", st => st.clear());
const clean = o => JSON.parse(JSON.stringify(o));
const WWT = () => clean(window.WWT_AREA);
const mergeWwt = ov => { const a = WWT(); if (ov) { if (ov.ref) a.ref = ov.ref; if (ov.target) a.target = ov.target; } return a; };

// ---------- Api (Apps Script) ----------
const cache = new Map();
const tok = () => ls.get("tok");
// หมดอายุตามบัตร: เซิร์ฟเวอร์ตั้งให้หมดทุก 06:00 (UTC+7) — อ่านเวลาจากบัตรเอง
const tokExp = () => { try { const t = tok(); return t ? Number(atob(t.split(".")[0].replace(/-/g, "+").replace(/_/g, "/")).split("|")[1]) : 0; } catch (e) { return 0; } };
const expired = () => !!tok() && tokExp() < Date.now();
const dropLocal = () => { ls.del("tok"); ls.del("usr"); ls.del("lat"); };
async function call(action, body, token) {
  if (!C.API_URL) fail("net");
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 120000); let j;
  try { const r = await fetch(C.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action, token: token === undefined ? tok() : token, ...body }), signal: ctl.signal }); j = await r.json(); }
  catch (e) { fail("net"); } finally { clearTimeout(to); }
  if (!j.ok) fail(j.error || "server"); return j;
}
// ---- แจ้งเตือนในแอป ----
const pdb = () => new Promise((ok, no) => { const r = indexedDB.open("wwt-push", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const pput = async (k, v) => { const d = await pdb(); return new Promise((ok, no) => { const q = d.transaction("kv", "readwrite").objectStore("kv").put(v, k); q.onsuccess = () => ok(); q.onerror = () => no(q.error); }); };
const u8 = s => { const p = "=".repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, c => c.charCodeAt(0)); };
const pushOk = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const regP = () => navigator.serviceWorker.ready;
let flushing = false, curCode = null;
const Api = {
  mode: "api",
  async init() {},
  expired, dropLocal,
  cached() { try { return tok() && !expired() ? JSON.parse(ls.get("usr") || "null") : null; } catch (e) { return null; } },
  async restore() { if (!tok()) return null; if (expired()) { dropLocal(); return null; } try { const j = await call("me", {}); curCode = j.user.code; ls.set("usr", JSON.stringify(j.user)); return j.user; } catch (e) { if (e.code === "auth") { ls.del("tok"); ls.del("usr"); return null; } throw e; } },
  async signup(code, name, password, adminCode) { const j = await call("signup", { code, name, password, adminCode }, ""); return { status: j.status }; },
  async login(code, password) { const j = await call("login", { code, password }, ""); ls.set("tok", j.token); ls.set("usr", JSON.stringify(j.user)); curCode = j.user.code; return j.user; },
  async logout() { try { await Api.pushDisable(); } catch (e) {} try { await call("logout", {}); } catch (e) {} ls.del("tok"); ls.del("usr"); ls.del("lat"); curCode = null; cache.clear(); clear("imgs").catch(() => {}); },
  async areas() { return (await call("areas", {})).areas; },
  async submit(p) {
    try { return await call("submit", p); }
    catch (e) { if (e.code === "net" || e.code === "auth" || e.code === "server") { await put("q", { clientId: p.clientId, code: curCode, payload: p }); return { ok: true, queued: true, authIssue: e.code === "auth" }; } throw e; }
  },
  async flush() {
    if (flushing || !navigator.onLine || !C.API_URL || !tok()) return; flushing = true;
    try { for (const o of await all("q")) { if (o.code !== curCode) continue; try { await call("submit", o.payload); await del("q", o.clientId); } catch (e) { if (e.code === "net" || e.code === "auth") break; if (e.code !== "server") await del("q", o.clientId); } } } finally { flushing = false; }
  },
  pending: () => count("q").catch(() => 0),
  async summary() { return (await call("summary", { days: 60 })).reports; },
  async imgs(refs, k) {
    const kk = k || "t", ck = r => kk + r, out = {};
    if (kk !== "f") await Promise.all(refs.filter(r => !cache.has(ck(r))).map(async r => { try { const o = await get("imgs", ck(r)); if (o && o.data) cache.set(ck(r), o.data); } catch (e) {} }));   // อ่าน IndexedDB พร้อมกัน
    const need = refs.filter(r => !cache.has(ck(r)));
    for (let i = 0; i < need.length; i += 8) { const j = await call("imgs", { ids: need.slice(i, i + 8), k: kk }); Object.entries(j.data).forEach(([a, b]) => { cache.set(ck(a), b); if (kk !== "f") { if (kk === "m") count("imgs").then(n => n > 150 ? clear("imgs") : 0).catch(() => {}); put("imgs", { ref: ck(a), data: b }).catch(() => {}); } }); }
    refs.forEach(r => { if (cache.has(ck(r))) out[r] = cache.get(ck(r)); }); return out;
  },
  peek: (r, k) => cache.get((k || "t") + r),
  async cachedImg(r, k) { const key = (k || "t") + r; try { const o = await get("imgs", key); if (o && o.data) { cache.set(key, o.data); return o.data; } } catch (e) {} return null; },
  async adminUsers() { return (await call("admin_users", {})).users; },
  async adminUserSet(o) { return (await call("admin_user_set", o)).user; },
  async adminUserDel(code) { await call("admin_user_del", { code }); return code; },
  async ghStatus() { return await call("gh_status", {}); },
  async ghSave(ghKey, exp) { return await call("gh_save", { ghKey, exp }); },
  async draftAdd(clientId, items, why, text) { return await call("draft_add", { kind: "hly", clientId, items, why, text }); },
  async oafAdd(o) { return await call("draft_add", o); },
  async payAdd(o) { return await call("draft_add", { kind: "pay", ...o }); },
  async taskItems() { return (await call("task_items", {})).items; },
  async taskList(sec) { return (await call("task_list", { sec })).tasks; },
  async taskAdd(sec, clientId, text, files) { return await call("task_add", { sec, clientId, text, files }); },
  async taskUpdate(o) { return await call("task_update", o); },
  async learn() { return await call("learn", {}); },
  async quizGet(lessonId) { return await call("quiz_get", { lessonId }); },
  async quizSubmit(lessonId, answers) { return await call("quiz_submit", { lessonId, answers }); },
  async setPassword(oldPw, newPw) { const j = await call("set_password", { oldPassword: oldPw, newPassword: newPw }); ls.set("tok", j.token); },
  async setAdminCode(password, newCode) { await call("set_admin_code", { password, newCode }); },
  async setEmail(email) { const j = await call("set_email", { email }); ls.set("usr", JSON.stringify(j.user)); return j.user; },
  pushSupported: pushOk,
  async pushOn() { if (!pushOk()) return false; try { const s = await (await regP()).pushManager.getSubscription(); return !!s && Notification.permission === "granted" && !!ls.get("pdk"); } catch (e) { return false; } },
  async pushEnable(lang) {
    if (!pushOk()) fail("nopush");
    if (await Notification.requestPermission() !== "granted") fail("pdenied");
    const reg = await regP(), key = (await call("push_key", {})).key; let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(key) });
    let dk = ls.get("pdk"); if (!dk) { dk = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); ls.set("pdk", dk); }
    await pput("api", C.API_URL); await pput("devKey", dk);
    await call("push_sub", { sub: sub.toJSON(), devKey: dk, lang });
  },
  async pushDisable() { try { const dk = ls.get("pdk"); if (dk) await call("push_unsub", { devKey: dk }); const s = await (await regP()).pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) {} ls.del("pdk"); },
  async pushTest() { return (await call("push_test", {})).sent; },
  async learnAdmin() { return await call("learn_admin", {}); },
  // ข้อมูลระบบบำบัด (ชีทบันทึกประจำวัน): อ่าน = ทุกคนที่ล็อกอิน, บันทึก = ผู้ดูแล; ไม่เข้าคิวออฟไลน์ (กันค่าเก่าทับค่าใหม่)
  async ehsPreview() { return await call("ehs_preview", {}); },
  async ehsStatus() { return await call("ehs_status", {}); },
  async ehsRequest(forms, mode, queue) { return await call("ehs_request", { forms, mode, queue: !!queue }); },
  async ehsCancel() { return await call("ehs_cancel", {}); },
  async ehsPairOk(code) { return await call("ehs_pair_ok", { code }); },
  async wwtDay(date, n) { const q = {}; if (date) q.date = date; if (n) q.n = n; return await call("wwt_day", q); },
  async wwtSave(date, v) { return await call("wwt_save", { date, v }); },
  async areaSave(a) { return (await call("area_save", { area: a })).area; },
  async reset() {}
};
window.Backend = Api;
window.BK = { ls, fail, put, get, all, del, count, clear, clean, WWT, mergeWwt };
})();

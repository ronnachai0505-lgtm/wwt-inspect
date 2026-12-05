// ข้อมูลทดลอง + ล็อกอินแบบจำลองในเครื่อง — ใช้เฉพาะ build โหมดทดลอง (ห้ามรวมในไฟล์ใช้งานจริง)
(() => {
const { ls, fail, put, get, all, del, count, clear, clean, mergeWwt } = window.BK;
// ---------- Demo ----------
async function sha(s) { try { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); } catch (e) { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return "x" + h; } }
function fakeImg(code, k, ts, emp, bad) {
  const cv = document.createElement("canvas"); cv.width = 480; cv.height = 360; const x = cv.getContext("2d");
  const hue = { P1: 200, P2: 190, P3: 180, P4: 170, P5: 150, P6: 30, P7: 210 }[code] || 220;
  const g = x.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, `hsl(${hue},45%,${bad ? 40 : 55}%)`); g.addColorStop(1, `hsl(${hue},55%,25%)`); x.fillStyle = g; x.fillRect(0, 0, 480, 360);
  x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 3;
  for (let r = 0; r < 5; r++) { x.beginPath(); for (let i = 0; i <= 480; i += 8) { const y = 120 + r * 34 + Math.sin(i / 35 + r + k) * 8; i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke(); }
  x.fillStyle = "rgba(255,255,255,.9)"; x.font = "bold 40px sans-serif"; x.fillText("DEMO " + code, 24, 70);
  const d = new Date(ts), p = n => String(n).padStart(2, "0");
  x.fillStyle = "rgba(0,0,0,.6)"; x.fillRect(0, 306, 480, 54); x.fillStyle = "#fff"; x.font = "bold 16px sans-serif";
  x.fillText(`${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}  ${code}`, 12, 328); x.fillText(`WWT · ${emp}`, 12, 350);
  return cv.toDataURL("image/jpeg", 0.6);
}
async function seedReports() {
  if ((await count("reports")) > 0) return;
  const emps = ["CH-1232 TIN KO KO", "CH-1093 Thet Paing Hmuee"], now = Date.now(), H = 3600e3, OKV = window.OK, PS = ["P1", "P2", "P3", "P4", "P5", "P6", "P7"]; let n = 0;
  const slots = [[8, 0], [11, 15], [20, 0], [26, 0]];
  for (let d = 5; d >= 0; d--) for (let s = 0; s < slots.length; s++) {
    const base = new Date(now - d * 24 * H); base.setHours(0, 0, 0, 0);
    const ts = base.getTime() + (slots[s][0] + (Math.sin(d * 7 + s) * 0.3)) * H;
    if (ts > now - 20 * 60e3) continue; if ((d * 4 + s) % 9 === 5) continue;
    const emp = emps[(s < 2) === (d % 2 === 0) ? 0 : 1], a = {}; Object.keys(OKV).forEach(q => a[q] = OKV[q]);
    const flags = []; if ((d * 4 + s) % 11 === 3) a.Q5 = (d % 2 ? "၉ ထက်နည်း" : "၁၁ ထက်များ"); if ((d + s) % 7 === 4) { a.Q1 = "ပြဿနာရှိ"; flags.push("GPS ไม่แม่น ±140m"); }
    const id = "demo-" + (n++), tid = {}, fid = {};
    for (const [i, p] of PS.entries()) { const ref = id + "|" + p, bad = (p === "P5" && a.Q5 !== OKV.Q5) || (p === "P1" && a.Q1 !== OKV.Q1); await put("imgs", { ref, data: fakeImg(p, i + d, ts, emp.split(" ")[0], bad) }); tid[p] = fid[p] = ref; }
    await put("reports", { id, ts, emp, area: "WWT", a, flags, dist: 20 + (d * 13 + s * 7) % 60, note: "", tid, fid });
  }
}
async function seedUsers() {
  if ((await count("users")) > 0) return;
  const mk = async (code, name, role, status, pw) => put("users", { code, name, role, status, hash: await sha(code + ":" + pw), created: Date.now() });
  await mk("ADMIN", "Demo Admin", "admin", "active", "admin1234"); await mk("CH-1232", "TIN KO KO", "staff", "active", "demo1234"); await mk("CH-1093", "Thet Paing Hmuee", "staff", "active", "demo1234"); await mk("CH-2001", "New Staff", "staff", "pending", "demo1234");
}
const pubUser = u => ({ code: u.code, name: u.name, role: u.role, status: u.status });
const lockMap = {};
const Demo = {
  mode: "demo", hints: [["ADMIN", "admin1234", "admin"], ["CH-1232", "demo1234", "staff"], ["CH-2001", "demo1234", "pending"]], adminCode: "DEMO-ADMIN",
  async init() { await seedReports(); await seedUsers(); },
  async restore() { const c = ls.get("demoUser"); if (!c) return null; const u = await get("users", c); return u && u.status === "active" ? pubUser(u) : null; },
  async signup(code, name, password, adminCode) {
    code = String(code || "").trim().toUpperCase(); name = String(name || "").trim(); if (!code || !name) fail("fill"); if (String(password || "").length < 6) fail("short");
    if (await get("users", code)) fail("exists");
    const first = adminCode && adminCode === "DEMO-ADMIN"; await put("users", { code, name, role: first ? "admin" : "staff", status: first ? "active" : "pending", hash: await sha(code + ":" + password), created: Date.now() });
    return { status: first ? "active" : "pending" };
  },
  async login(code, password) {
    code = String(code || "").trim().toUpperCase(); const lk = lockMap[code] || (lockMap[code] = { n: 0, t: 0 }); if (lk.n >= 5 && Date.now() - lk.t < 600e3) fail("locked");
    const u = await get("users", code); if (!u || u.hash !== await sha(code + ":" + password)) { lk.n++; lk.t = Date.now(); fail("bad"); }
    if (u.status === "pending") fail("pending"); if (u.status === "disabled") fail("disabled"); lk.n = 0; ls.set("demoUser", code); return pubUser(u);
  },
  async logout() { ls.del("demoUser"); },
  async areas() { const ov = await get("areas", "WWT"), custom = (await all("areas")).filter(a => a.id !== "WWT"); return [mergeWwt(ov), ...custom]; },
  async submit(p) {
    const code = ls.get("demoUser"), u = code && await get("users", code); if (!u) fail("auth");
    const id = p.clientId, tid = {}, fid = {};
    for (const k of Object.keys(p.photos || {})) { const ref = id + "|" + k; await put("imgs", { ref, data: p.photos[k] }); tid[k] = fid[k] = ref; }
    await put("reports", { id, ts: Date.now(), emp: u.code + " " + u.name, area: p.area, a: p.answers, flags: p.gps ? [] : ["ไม่มี GPS"], dist: null, note: p.note || "", tid, fid }); return { ok: true };
  },
  async summary() { return (await all("reports")).sort((a, b) => b.ts - a.ts).map(r => ({ ...r, area: r.area || "WWT" })); },
  async imgs(refs) { const out = {}; for (const r of refs) { const o = await get("imgs", r); if (o) out[r] = o.data; } return out; },
  async adminUsers() { return (await all("users")).map(pubUser); },
  async adminUserSet(o) {
    const code = String(o.code || "").trim().toUpperCase(); let u = await get("users", code);
    if (!u) { if (!o.create || !o.name || String(o.password || "").length < 6) fail("fill"); u = { code, name: o.name, role: "staff", status: "active", created: Date.now(), hash: await sha(code + ":" + o.password) }; }
    if (o.status) u.status = o.status; if (o.role) u.role = o.role; if (o.name) u.name = o.name; if (o.password) { if (o.password.length < 6) fail("short"); u.hash = await sha(code + ":" + o.password); }
    await put("users", u); return pubUser(u);
  },
  async adminUserDel(code) { await del("users", String(code).toUpperCase()); return code; },
  async learn() { return { ok: true, lessons: DL.map(l => ({ id: l.id, order: l.order, area: "WWT", title: l.title, url: "", passScore: 7 })), mine: JSON.parse(ls.get("demoLearn") || "{}") }; },
  async quizGet(id) { const qs = DQ.map((q, i) => ({ n: i + 1, q: { th: q[0] }, opts: q.slice(1).map((o, k) => ({ k: "abcd"[k], th: o })) })); return { ok: true, lessonId: id, passScore: 7, total: qs.length, questions: qs }; },
  async quizSubmit(id, ans) { let sc = 0; DQ.forEach((q, i) => { if (ans[i + 1] === "a") sc++; }); const m = JSON.parse(ls.get("demoLearn") || "{}"), a = m[id] || { best: 0, total: DQ.length, passed: false, attempts: 0 }; a.best = Math.max(a.best, sc); a.attempts++; if (sc >= 7) a.passed = true; m[id] = a; ls.set("demoLearn", JSON.stringify(m)); return { ok: true, score: sc, total: DQ.length, pass: sc >= 7, passScore: 7, attempt: a.attempts, wrong: [] }; },
  async setEmail(email) { return { code: "DEMO", name: "Demo", role: "admin", status: "active", email }; },
  pushSupported() { return false; }, async pushOn() { return false; }, async pushEnable() {}, async pushDisable() {}, async pushTest() { return []; },
  async learnAdmin() { return { ok: true, lessons: [], people: [] }; },
  async areaSave(a) { a = clean(a); await put("areas", a.id === "WWT" ? { id: "WWT", ref: a.ref, target: a.target } : a); return a; },
  async reset() { for (const s of ["reports", "imgs", "q", "users", "areas"]) await clear(s); ls.del("demoUser"); await seedReports(); await seedUsers(); },
  async flush() {}, async pending() { return 0; }
};

const DL = [{ id: "WWT-01", order: 1, title: { th: "ตัวอย่างบทเรียน" } }];
const DQ = Array.from({ length: 10 }, (_, i) => ["ข้อทดสอบ " + (i + 1), "ถูก", "ผิด", "ผิด", "ผิด"]);
window.Backend = Demo;
})();

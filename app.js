(() => {
const C = window.APP_CONFIG, B = window.Backend;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const S = { lang: ls.get("lang") || "th", theme: ls.get("theme") || "auto", user: null, authView: "login", f: {}, err: "", busy: false, tab: "check", areas: [], areaId: "WWT", reports: null, loadErr: false, loadedAt: 0, stream: null, W: null,
  F: { text: "", date: "", code: "all", bad: false, page: 1 }, lb: null, sheet: null, pending: 0, adm: { users: null, err: "" }, ed: null, us: null, ln: { data: null, err: "", quiz: null, res: null, ans: {}, adm: null } };
const tt = () => T[S.lang], t = k => tt()[k] || T.th[k] || k;
const LOCALE = { th: "th-TH", my: "my-MM", zh: "zh-CN" };
const p2 = n => String(n).padStart(2, "0");
const fmtD = ts => { const d = new Date(ts); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}`; };
const fmtT = ts => { const d = new Date(ts); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const fmtDT = ts => `${fmtD(ts)} ${fmtT(ts)}`;
const ago = ts => { const m = Math.max(0, Math.round((Date.now() - ts) / 60000)); if (m < 60) return `${m} ${t("minU")}`; const h = Math.floor(m / 60); if (h < 48) return `${h} ${t("hrU")}`; return `${Math.floor(h / 24)} ${t("dayU")}`; };
const ic = (n, c) => window.icon(n, c);
const L = o => (o && (o[S.lang] || o.th || o.my || o.zh)) || "";
const isAdmin = () => S.user && S.user.role === "admin";

// ---------- ธีม (iOS) ----------
function themeNow() { if (S.theme === "light" || S.theme === "dark") return S.theme; const h = new Date().getHours(); return h >= 6 && h < 18 ? "light" : "dark"; }
function applyTheme() {
  const th = themeNow(); document.documentElement.dataset.theme = th;
  let m = document.querySelector('meta[name="theme-color"]'); if (!m) { m = document.createElement("meta"); m.name = "theme-color"; document.head.appendChild(m); } m.content = th === "dark" ? "#000000" : "#F2F2F7";
}
setInterval(applyTheme, 60000);

// ---------- พื้นที่ ----------
const activeAreas = () => S.areas.filter(a => a.active !== false);
const areaById = id => S.areas.find(a => a.id === id) || (id === "WWT" ? window.WWT_AREA : null);
const curArea = () => areaById(S.areaId) || activeAreas()[0] || window.WWT_AREA;
const visItems = a => a.items.filter(i => !i.hidden);
const photoItems = a => a.items.filter(i => i.p);
const isBadV = (it, v) => v && v !== it.v[0];
const badItems = r => { const a = areaById(r.area || "WWT"); return a ? a.items.filter(i => isBadV(i, r.a[i.k])) : []; };
const optLabel = (it, v) => { const i = it.v.indexOf(v); return L(it.l[i < 0 ? 0 : i]); };
const repsOfArea = () => (S.reports || []).filter(r => (r.area || "WWT") === curArea().id);

function shiftNow() {
  const n = new Date(), h = n.getHours(), s = new Date(n); s.setMinutes(0, 0, 0);
  if (h >= 19) s.setHours(19); else if (h >= 7) s.setHours(7); else { s.setDate(s.getDate() - 1); s.setHours(19); }
  return { start: s.getTime(), end: s.getTime() + 12 * 3600e3, id: (h >= 7 && h < 19) ? "morning" : "night" };
}

// ---------- เครือข่าย ----------
function chipsHTML() {
  return (navigator.onLine ? `<span class="chip ok">${t("online")}</span>` : `<span class="chip bad">${ic("wifi-off")}${t("offline")}</span>`) + (S.pending ? `<span class="chip warn">${t("pending")} ${S.pending}</span>` : "");
}
function paintChips() { const r = document.getElementById("app"); if (r) r.__dirty = true; document.querySelectorAll(".chips").forEach(e => e.innerHTML = chipsHTML()); }

// ---------- โหลดข้อมูล ----------
const errMsg = c => ({ bad: "eBad", pending: "ePend", disabled: "eOff", locked: "eLock", short: "eShort", exists: "eExists", fill: "eFill", auth: "eAuth", net: "eNet", nopush: "eNoPush", pdenied: "ePDenied", ttype: "eTType", tbig: "eTBig", tstate: "eTState" }[c] ? t({ bad: "eBad", pending: "ePend", disabled: "eOff", locked: "eLock", short: "eShort", exists: "eExists", fill: "eFill", auth: "eAuth", net: "eNet", nopush: "eNoPush", pdenied: "ePDenied", ttype: "eTType", tbig: "eTBig", tstate: "eTState" }[c]) : t("eServer"));
async function loadAreas() {
  try { S.areas = (await B.areas()).map(x => x.id === "WWT" ? { ...clean(window.WWT_AREA), ref: x.ref || window.WWT_AREA.ref, target: x.target || 2 } : x); ls.set("areasCache", JSON.stringify(S.areas)); } catch (e) { if (e.code === "auth") return forceLogout(); try { S.areas = JSON.parse(ls.get("areasCache") || "[]"); } catch (x) { S.areas = []; } }
  if (!S.areas.length) S.areas = [window.WWT_AREA];
  if (!activeAreas().some(a => a.id === S.areaId)) S.areaId = (activeAreas()[0] || window.WWT_AREA).id;
}
async function load(force) {
  if (!S.user || (!force && S.reports && Date.now() - S.loadedAt < 45000)) return;
  try { S.reports = await B.summary(); S.loadErr = false; S.loadedAt = Date.now(); S.repStale = false; ls.set("repsCache", JSON.stringify(S.reports.slice(0, 150))); } catch (e) { if (e.code === "auth") return forceLogout(); S.loadErr = true; }
  S.pending = await B.pending(); if (!S.W) render();
}
function dailyCheck() { if (S.user && !S.W && B.expired && B.expired()) { B.dropLocal(); forceLogout(); } }
setInterval(dailyCheck, 60000); document.addEventListener("visibilitychange", () => { if (!document.hidden) dailyCheck(); });
function forceLogout() { cmdReset(); S.sys.pool = []; S.sys.date = null; S.sys.data = null; S.sys.stale = false; S.user = null; S.reports = null; S.W = null; S.authView = "login"; S.err = t("eAuth"); closeCam(); render(); }
// รายงานที่จำไว้: การ์ดภารกิจ/สรุปขึ้นทันที ระหว่างดึงของจริง (repStale = ยังไม่ยืนยันกับเซิร์ฟเวอร์)
function repsFromCache() { let c = null; try { c = JSON.parse(ls.get("repsCache") || "null"); } catch (e) {} S.reports = Array.isArray(c) ? c : null; S.repStale = true; }
// เข้าแอปทันทีด้วยพื้นที่ที่จำไว้ในเครื่อง แล้วโหลดของจริง (พื้นที่ + รายงาน) พร้อมกันเบื้องหลัง
function cachedAreas() { try { S.areas = JSON.parse(ls.get("areasCache") || "[]"); } catch (e) { S.areas = []; } if (!S.areas.length) S.areas = [window.WWT_AREA]; if (!activeAreas().some(a => a.id === S.areaId)) S.areaId = (activeAreas()[0] || window.WWT_AREA).id; }
async function afterLogin(keepTab) { S.F.date = ""; S.F.page = 1; if (!keepTab) S.tab = "home"; repsFromCache(); cachedAreas(); render(); sysPrefetch(); await Promise.all([loadAreas().then(() => { if (S.user && !S.W) render(); }), load(true)]); if (!S.user) return; B.flush(); if (isAdmin()) loadAdmin(); setTimeout(loadLearn, 800); }
async function loadAdmin() { try { S.adm.users = await B.adminUsers(); S.adm.err = ""; } catch (e) { S.adm.err = errMsg(e.code); } if (S.tab === "admin" && !S.W) render(); }


// ---------- เรียนรู้ (OPL) ----------
// โหลดเร็ว: โชว์ข้อมูลที่จำไว้ทันที (stale-while-revalidate), ดึงล่วงหน้าหลังล็อกอิน, เตรียมข้อสอบไว้ในเครื่อง
const quizCache = {}; let lnBusy = false, lnFor = "";
const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function lnCacheLoad() {
  if (!S.user) return; const c = S.user.code;
  if (lnFor !== c) { lnFor = c; S.ln.data = null; S.ln.adm = null; for (const k in quizCache) delete quizCache[k]; try { const d = JSON.parse(ls.get("ln:" + c) || "null"); if (d) S.ln.data = d; } catch (e) {} }
}
async function prefetchQuizzes() { const D = S.ln.data; if (!D || !navigator.onLine) return; for (const l of D.lessons) { if (quizCache[l.id] || !S.user) continue; try { quizCache[l.id] = await B.quizGet(l.id); } catch (e) { if (e.code === "auth") return; } } }
async function loadLearn() {
  lnCacheLoad(); if (lnBusy || !S.user) return; lnBusy = true;
  try { S.ln.data = await B.learn(); S.ln.err = ""; ls.set("ln:" + S.user.code, JSON.stringify(S.ln.data)); }
  catch (e) { if (e.code === "auth") { lnBusy = false; return forceLogout(); } if (!S.ln.data) S.ln.err = errMsg(e.code); }
  lnBusy = false;
  const show = () => { if (S.tab === "learn" && !S.W && !S.sheet && !S.ln.quiz && !S.ln.res) render(); };
  show(); prefetchQuizzes();
  if (isAdmin()) { try { S.ln.adm = await B.learnAdmin(); show(); } catch (e) {} }
}
function learnHTML() {
  const ln = S.ln, D = ln.data, err = ln.err ? `<div class="errbox">${esc(ln.err)}</div>` : "";
  if (ln.res) { const r = ln.res; return `<h2 class="vt">${esc(t("learnT"))}</h2><section class="card"><div class="lres ${r.pass ? "ok" : "bad"}">${ic(r.pass ? "award" : "circle-alert")}<b>${esc(t(r.pass ? "resPass" : "resFail"))}</b><span>${esc(t("youGot"))} ${r.score}/${r.total} · ${esc(t("passNeed"))} ${r.passScore}</span></div>
    ${r.wrong.length ? `<div class="lbl">${esc(t("wrongT"))}</div>${r.wrong.map(w => `<div class="qw"><b>${w.n}. ${esc(L(w.q))}</b>${w.correct ? `<small>✔ ${esc(L(w.correct))}</small>` : ""}</div>`).join("")}` : ""}
    <button class="cta" data-act="lback">${esc(t("back"))}</button></section>`; }
  if (ln.quiz) { const q = ln.quiz; if (q.loading) return `<h2 class="vt">${esc(t("learnT"))}</h2>${ldg("loading")}`;
    return `<h2 class="vt">${esc(t("learnT"))}</h2>${err}${q.questions.map((x, i) => `<section class="card"><b>${i + 1}. ${esc(L(x.q))}</b>${x.opts.map(o => `<button class="qopt ${ln.ans[x.n] === o.k ? "sel" : ""}" data-act="lans" data-n="${x.n}" data-k="${o.k}">${esc(L(o))}</button>`).join("")}</section>`).join("")}
    <button class="cta" data-act="lsubmit" ${S.busy ? "disabled" : ""}>${esc(t("submitQ"))}</button><button class="cta ghost" data-act="lback">${esc(t("back"))}</button>`; }
  if (!D) return `<h2 class="vt">${esc(t("learnT"))}</h2>${err}${ldg("loading")}`;
  const areaOf = a => { const x = areaById(a); return x ? L(x.name) : a; };
  const rows = D.lessons.filter(l => l.area === S.areaId || activeAreas().length < 2).map(l => { const m = D.mine[l.id];
    return `<section class="card"><div class="sech"><h3>${l.order}. ${esc(L(l.title))}</h3>${m ? `<span class="badge ${m.passed ? "ok" : "warn"}">${esc(t(m.passed ? "passed" : "notYet"))}</span>` : ""}</div>
    ${m ? `<small>${esc(t("bestSc"))} ${m.best}/${m.total}</small>` : ""}
    <div class="actgrid"><button data-act="lopen" data-url="${esc(l.url)}" ${l.url ? "" : "disabled"}>${ic("external-link")}${esc(t(l.url ? "openLesson" : "noUrl"))}</button><button class="ok" data-act="lquiz" data-v="${esc(l.id)}">${esc(t(m ? "retake" : "takeQuiz"))}</button></div></section>`; }).join("");
  let adm = ""; if (isAdmin() && S.ln.adm) { const A = S.ln.adm, ls2 = A.lessons.filter(l => l.area === S.areaId || activeAreas().length < 2);
    adm = `<section class="card"><h3>${esc(t("learnAdm"))}</h3>${A.people.filter(p => p.acc !== "disabled").map(p => { const n = ls2.filter(l => p.res[l.id] && p.res[l.id].passed).length; return `<div class="urow2"><div><b>${esc(p.name || p.code)}</b><small>${esc(p.code)}</small></div><span class="badge ${n === ls2.length && n ? "ok" : n ? "warn" : "bad"}">${n}/${ls2.length}</span></div>`; }).join("") || `<div class="empty">${esc(t("noRes"))}</div>`}</section>`; }
  return `<h2 class="vt">${esc(t("learnT"))}</h2>${err}${rows || `<div class="empty">${esc(t("noLessons"))}</div>`}${adm}`;
}


// ---------- หมวดงาน (เพิ่มหมวดใหม่ได้ที่นี่) ----------
const INSPECT_TABS = ["check", "photos", "dash"];
const MODS = [
  { id: "inspect", tab: "check", icon: "clipboard-check", l: "modInspect", d: "modInspectD", on: tb => INSPECT_TABS.includes(tb) },
  { id: "sys", tab: "sys", icon: "gauge", l: "modSys", d: "modSysD", on: tb => SYS_TABS.includes(tb) },
  { id: "learn", tab: "learn", icon: "graduation-cap", l: "modLearn", d: "modLearnD", on: tb => tb === "learn" },
  { id: "cmd", tab: "cmd", icon: "send", l: "modCmd", d: "modCmdD", on: tb => tb === "cmd", admin: true },
  { id: "admin", tab: "admin", icon: "settings", l: "modAdmin", d: "modAdminD", on: tb => tb === "admin", admin: true }
];
const mods = () => MODS.filter(m => !m.admin || isAdmin());
// ---------- แจ้งเตือนในแอป: กะเริ่มแล้ว 1 ชม. ยังไม่มีการตรวจ ----------
const SHIFT = { m: 7, n: 19 };   // ต้องตรงกับชีท ตั้งค่า!B18/B19
function shiftStartMs(now = Date.now()) { const l = now + 7 * 36e5, day = Math.floor(l / 864e5) * 864e5, hr = (l - day) / 36e5; const s = hr >= SHIFT.m && hr < SHIFT.n ? day + SHIFT.m * 36e5 : (hr >= SHIFT.n ? day : day - 864e5) + SHIFT.n * 36e5; return s - 7 * 36e5; }
let dueShown = false;
function dueStart() { if (!S.user || !S.reports || S.loadErr || S.repStale) return 0; const st = shiftStartMs(); return Date.now() >= st + 72e5 && !S.reports.some(r => r.ts >= st) ? st : 0; }
function dueHTML() {
  const st = dueStart(); dueShown = !!st; if (!st) return "";
  const hr = Math.floor((((st + 7 * 36e5) % 864e5) / 36e5)), isM = hr === SHIFT.m;
  return `<div class="dueBan" role="alert"><span class="dueic" aria-hidden="true">${ic("clock")}</span><div><b>${esc(t("dueTitle"))}</b><small>${esc(t("dueMsg").replace("{s}", t(isM ? "shiftM" : "shiftN")).replace("{h}", String(hr).padStart(2, "0") + ":00"))}</small></div>${S.tab === "check" ? "" : `<button class="cta sm" data-act="tab" data-v="check">${esc(t("dueGo"))}</button>`}</div>`;
}
setInterval(() => { if (!S.user || S.W || S.sheet) return; if (!!dueStart() !== dueShown) render(); }, 60000);
// ---------- ภารกิจกะ: ต้นไม้โตตามจำนวนครั้งที่ตรวจในกะนี้ (ข้อมูลจริงจาก S.reports) ----------
function missionHTML() {
  const sh = shiftNow(), tg = C.TARGET_PER_SHIFT || 2, n = S.reports ? S.reports.filter(r => r.ts >= sh.start && r.ts < sh.end).length : 0;
  const st = n >= tg ? "s2" : n > 0 ? "s1" : "s0", left = Math.max(0, tg - n), pct = Math.min(100, Math.round(n / tg * 100));
  return `<section class="msn" aria-label="${esc(t("misT"))}"><div class="msnp ${st}">${SCENE_PLANT}</div><div class="mt"><small>${esc(t(sh.id === "morning" ? "misM" : "misN"))}</small><b>${esc(S.reports ? t("misCnt").replace("{n}", n).replace("{t}", tg) : t("sLoading"))}</b><span>${esc(!S.reports ? "" : S.repStale && !S.loadErr ? t("sUpdating") : left ? t("misLeft").replace("{k}", left) : t("misDone"))}</span><div class="msbar"><i style="width:${pct}%"></i></div></div></section>`;
}
function hubHTML() {
  return `${dueHTML()}<section class="hero fh eh"><div class="hero-l"><div class="eyebrow">${esc(t("app"))}</div><h1>${esc(t("hello"))} ${esc(S.user.name.split(" ")[0])}</h1><div class="sub">${esc(t("envTag"))}</div><div class="chips">${chipsHTML()}</div></div>${SCENE_HOME}</section>
  ${missionHTML()}
  ${mods().map(m => `<button class="card modcard" data-act="tab" data-v="${m.tab}"><span class="qi">${ic(m.icon)}</span><div><b>${esc(t(m.l))}</b><small>${esc(t(m.d))}</small></div>${ic("chevron-right")}</button>`).join("")}`;
}
function subnavHTML() {
  if (SYS_TABS.includes(S.tab)) { const tb = [["sys", "sTabNow"], ...(isAdmin() ? [["sysin", "sTabIn"]] : []), ["systr", "sTabTr"], ["syschem", "sTabCh"]]; return `<div class="segc subnav s4">${tb.map(([k, l]) => `<button class="${S.tab === k ? "on" : ""}" data-act="tab" data-v="${k}">${esc(t(l))}</button>`).join("")}</div>`; }
  return INSPECT_TABS.includes(S.tab) ? `${dueHTML()}<div class="segc subnav">${[["check", "tabCheck"], ["photos", "tabPhotos"], ["dash", "tabDash"]].map(([k, l]) => `<button class="${S.tab === k ? "on" : ""}" data-act="tab" data-v="${k}">${esc(t(l))}</button>`).join("")}</div>` : ""; }

// ---------- ข้อมูลระบบบำบัด: อ่าน/กรอกชีทบันทึกประจำวัน (ภาพรวม / กรอก / แนวโน้ม / สารเคมี) ----------
const SYS_TABS = ["sys", "systr", "syschem", "sysin"];
S.sys = { data: null, at: 0, date: null, err: "", busy: false, inDate: null, inData: null, inAt: 0, v: null, ok: "", warn: [] };
const bkkToday = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Bangkok" }).format(new Date());
const shiftDate = (ymd, n) => { const d = new Date(ymd + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const fmtYmd = ymd => { const p = String(ymd || "").split("-"); return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : "–"; };
const fmtDM = ymd => { const p = String(ymd || "").split("-"); return p.length === 3 ? `${p[2]}/${p[1]}` : ""; };
const nz = v => v == null;
const numf = (v, dp = 0) => nz(v) ? "–" : Number(v).toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });
const sysErr = e => e.code === "net" ? t("eNet") : e.code === "fill" ? t("sErrFill") : t("eServer");
// ช่องกรอก (คีย์ตรงกับชีท/เซิร์ฟเวอร์): [ชนิด, min, max]  — ต้องตรงกับ W_FIELDS ใน Code.gs
const SYS_PH = ["H", "K", "N", "Q", "W", "Z"], SYS_TXT = ["AB", "cW"];
const SYS_KEYS = ["E", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z", "AA", "AB", "cE", "cF", "cG", "cH", "cI", "cO", "cP", "cQ", "cR", "cW", "od"];
const sysRange = k => k === "od" ? [0, 14] : k === "F" ? [-200, 200] : k === "E" ? [0, 1e7] : SYS_PH.includes(k) ? [0, 14] : k === "T" || k === "U" ? [0, 30] : k === "V" ? [0, 1000] : k.charAt(0) === "c" ? [0, 1e4] : [0, 1e6];
const SYS_LAB = { od: "sOdor", E: "sMeter", F: "sLvl", T: "sDo1", U: "sDo2", V: "sSv", cE: "sPac", cF: "sNaoh", cG: "sPamM", cH: "sPamP", cI: "sSludge", cO: "sRPac", cP: "sRNaoh", cQ: "sRPamM", cR: "sRPamP", AB: "sNoteLog", cW: "sNoteChem" };
const SYS_TANK_KEYS = [["H", "I", "J"], ["K", "L", "M"], ["N", "O", "P"], ["Q", "R", "S"], ["W", "X", "Y"]];
const sysLab = k => { if (SYS_LAB[k]) return t(SYS_LAB[k]); const i = SYS_TANK_KEYS.findIndex(r => r.includes(k)); if (i >= 0) return t("sTk" + i).split(" (")[0] + " " + ["pH", "COD", "TDS"][SYS_TANK_KEYS[i].indexOf(k)]; return t("sCool") + " " + (k === "Z" ? "pH" : "TDS"); };
function formFromDay(d, r) {
  const o = { od: r && !nz(r.odor) ? String(r.odor) : "" }, put = (k, x) => { o[k] = nz(x) ? "" : String(x); };
  put("E", d.m);
  SYS_TANK_KEYS.forEach((ks, i) => ks.forEach((k, j) => put(k, d.t[i][j])));
  put("T", d.o[0]); put("U", d.o[1]); put("V", d.sv); put("Z", d.cw[0]); put("AA", d.cw[1]); o.AB = d.n || "";
  ["cE", "cF", "cG", "cH", "cI"].forEach((k, i) => put(k, d.cu[i])); ["cO", "cP", "cQ", "cR"].forEach((k, i) => put(k, d.rc[i])); o.cW = d.cn || "";
  return o;
}
function sysPayload(f) {
  const v = {}, bad = [];
  SYS_KEYS.forEach(k => {
    const raw = String(f[k] == null ? "" : f[k]).trim();
    if (SYS_TXT.includes(k)) { v[k] = raw; return; }
    if (raw === "") { v[k] = null; return; }
    const x = Number(raw.replace(/,/g, "")), r = sysRange(k);
    if (!isFinite(x) || x < r[0] || x > r[1]) bad.push(sysLab(k)); else v[k] = x;
  });
  return { v, bad };
}
function sysWarn(r) {
  const d = r.days[r.days.length - 1], L = r.limits, w = [];
  [[1, "sTk1"], [2, "sTk2"], [3, "sTk3"]].forEach(([i, k]) => { if (nz(d.t[i][1])) w.push(t("sBlank").replace("{f}", "COD " + t(k).split(" (")[0])); });
  if (nz(d.t[4][0])) w.push(t("sBlank").replace("{f}", "pH " + t("sTk4").split(" (")[0]));
  if (!nz(d.t[4][1]) && !nz(L.cod) && d.t[4][1] > L.cod) w.push(t("sBadOut").replace("{f}", "COD"));
  if (!nz(d.t[4][2]) && !nz(L.tds) && d.t[4][2] > L.tds) w.push(t("sBadOut").replace("{f}", "TDS"));
  if (!nz(d.t[4][0]) && !nz(L.pHmin) && (d.t[4][0] < L.pHmin || d.t[4][0] > L.pHmax)) w.push(t("sBadOut").replace("{f}", "pH"));
  return w;
}
// จำค่าล่าสุดแยกตามผู้ใช้ (อยู่ข้ามการออกจากระบบ) จะได้เห็นทันทีระหว่างรอเซิร์ฟเวอร์
const sysCk = () => "wwtSys:" + (S.user ? S.user.code : "");
const sysKeep = r => { try { localStorage.setItem(sysCk(), JSON.stringify(Object.assign({ at: Date.now() }, r))); } catch (e) {} };
// เก็บคำตอบเซิร์ฟเวอร์ไว้ในหน่วยความจำ (ชุดละไม่เกิน 120 วัน) เปลี่ยนวันที่อยู่ในชุดได้ทันทีไม่ต้องรอ
const SYS_MIN = "2026-01-01", SYS_N = 120;
function sysPut(r, at) { const P = (S.sys.pool || []).filter(e => e.r.date !== r.date); P.push({ r, at: at == null ? Date.now() : at }); S.sys.pool = P.sort((a, b) => b.at - a.at).slice(0, 3); }
const sysLast = () => (S.sys.pool && S.sys.pool[0] ? S.sys.pool[0].r.last : null);
// มุมมองของวันที่ d (30 วันย้อนหลัง) จากชุดที่มีอยู่; full = ครบ 30 วันสำหรับกราฟ
function sysSlice(d) {
  let best = null;
  for (const e of S.sys.pool || []) {
    const i = e.r.days.findIndex(x => x.d === d); if (i < 0) continue;
    const full = i >= 29 || e.r.days[0].d <= SYS_MIN;
    if (!best || (full && !best.full)) best = { at: e.at, full, view: Object.assign({}, e.r, S.sys.pool[0].r.last ? { last: sysLast(), today: S.sys.pool[0].r.today } : {}, { date: d, days: e.r.days.slice(Math.max(0, i - 29), i + 1) }) };
  }
  return best;
}
function sysFromCache() { const Y = S.sys; if (Y.data) return; try { const c = JSON.parse(localStorage.getItem(sysCk()) || "null"); if (c && c.days && Date.now() - (c.at || 0) < 3 * 864e5) { sysPut(c, 0); const s = sysSlice(c.date); if (s) { Y.data = s.view; Y.date = null; Y.stale = true; } } } catch (e) {} }
let sysFlight = null;   // คำขอ "วันล่าสุด" ที่กำลังรออยู่ ใช้ร่วมกัน ไม่ยิงซ้ำ
const sysLatest = () => sysFlight || (sysFlight = B.wwtDay("", SYS_N).finally(() => { sysFlight = null; }));
async function sysPrefetch() { if (!S.user || SYS_TABS.includes(S.tab)) return; const u = S.user.code; try { const r = await sysLatest(); if (!S.user || S.user.code !== u) return; sysPut(r); if (S.sys.date == null && (!S.sys.data || S.sys.stale)) { S.sys.data = sysSlice(r.date).view; S.sys.stale = false; } sysKeep(r); } catch (e) {} }
// วาดใหม่ แต่ถ้าผู้ใช้กำลังเปิดตัวเลือกวันที่อยู่ ให้รอจนปิดก่อน (กันตัวเลือกบน iPhone หลุด)
// คอมพิวเตอร์ไม่บังคับปิดตามเวลา (กันปฏิทินปิดเองขณะกำลังเลือก) และวาดหลัง blur เล็กน้อย จะได้ไม่กลืนคลิกปุ่ม ‹ ›
function sysRender() { if (S.W || !SYS_TABS.includes(S.tab)) return; const a = document.activeElement; if (a && a.id === "sdp") { a.addEventListener("blur", sysLater, { once: true }); clearTimeout(sdpWait); if (!matchMedia("(pointer: fine)").matches) sdpWait = setTimeout(() => { if (document.activeElement === a) { a.blur(); } }, 8000); return; } clearTimeout(sdpWait); render(); }
const sysLater = () => setTimeout(sysRender, 250);
let sdpWait = null;
let sysSeq = 0;   // คำตอบที่มาช้ากว่าการเลือกครั้งใหม่จะไม่ทับหน้าจอ
async function loadSys(tab, force) {
  const Y = S.sys; if (!S.user) return;
  const entry = tab === "sysin"; let seq = 0, want = null, hit = null;
  if (entry) {
    const d = Y.inDate || (Y.inDate = bkkToday());
    if (!force && Y.inData && Y.inData.date === d && Date.now() - Y.inAt < 20000) return;
    Y.busy = !Y.data; Y.ok = "";
  } else {
    sysFromCache();   // โชว์ค่าที่จำไว้ทันที แล้วโหลดใหม่ตามหลัง
    seq = ++sysSeq; want = Y.date; hit = sysSlice(want || sysLast());
    if (hit) Y.data = hit.view;
    // วันย้อนหลังแทบไม่เปลี่ยน ใช้ของที่โหลดแล้วได้ 5 นาที (วันล่าสุด 30 วินาที)
    if (!force && hit && hit.full && Date.now() - hit.at < (want && want !== sysLast() ? 3e5 : 3e4)) { Y.busy = Y.stale = Y.slow = false; Y.err = ""; sysRender(); return; }
    Y.busy = !hit; Y.stale = !!hit;
  }
  Y.slow = false; Y.err = ""; sysRender();
  const slow = setTimeout(() => { if (S.user && (entry || seq === sysSeq) && (Y.busy || Y.stale)) { Y.slow = true; sysRender(); } }, 12000);
  try {
    if (entry) { const r = await B.wwtDay(Y.inDate); Y.inData = r; Y.inAt = Date.now(); Y.v = formFromDay(r.days[r.days.length - 1], r); Y.warn = []; }
    else {
      const last = sysLast(), user = S.user.code;
      // วันย้อนหลัง: ขอชุดที่มีวันนั้นอยู่กลางๆ จะได้กดต่อได้ทั้งสองทิศ
      const anchor = !want ? "" : !last || want >= last ? want : [shiftDate(want, 60), last].sort()[0];
      const r = await (anchor ? B.wwtDay(anchor, SYS_N) : sysLatest());
      if (!S.user || S.user.code !== user) return clearTimeout(slow);
      sysPut(r); if (r.date === r.last) sysKeep(r);
      if (seq !== sysSeq) return clearTimeout(slow);
      const s = sysSlice(want || r.date); if (s) Y.data = s.view;
    }
  } catch (e) { if (e.code === "auth") return forceLogout(); if (!entry && seq !== sysSeq) return clearTimeout(slow); Y.err = sysErr(e); }
  clearTimeout(slow); Y.busy = false; Y.stale = false; Y.slow = false; sysRender();
}
function sysGo(d) { const Y = S.sys; if (!d || d < SYS_MIN || d > bkkToday()) return; Y.date = d === sysLast() ? null : d; loadSys("sys"); }
const sysErrBox = () => S.sys.err ? `<div class="errbox">${esc(S.sys.err)}<button data-act="sysreload">${esc(t("sRetry"))}</button></div>` : "";
function ldg(k) { return `<div class="ldg" role="status"><i></i><span>${esc(t(k).replace(/(…|\.\.\.)$/, ""))}</span></div>`; }
const sysBusy = () => S.sys.slow ? `<div class="errbox">${esc(t("sSlow"))}<button data-act="sysreload">${esc(t("sRetry"))}</button></div>` : S.sys.busy ? ldg("sLoading") : S.sys.stale && !S.sys.err ? ldg("sUpdating") : "";
function sysDateBar(ymd, data) {
  const prev = ymd > SYS_MIN, next = ymd < data.today;
  return `<div class="sdate"><button class="iconbtn" data-act="sysday" data-v="-1" aria-label="${esc(t("sPrevDay"))}" ${prev ? "" : "disabled"}>${ic("chevron-left")}</button><label class="sdpick"><b>${esc(fmtYmd(ymd))}${ic("calendar")}</b><small>${esc(t("sLastDate"))}: ${esc(fmtYmd(data.last))}</small><input id="sdp" type="date" data-act="syspick" min="${SYS_MIN}" max="${esc(bkkToday())}" value="${esc(ymd)}" aria-label="${esc(t("sInDate"))}"></label><button class="iconbtn" data-act="sysday" data-v="1" aria-label="${esc(t("sNextDay"))}" ${next ? "" : "disabled"}>${ic("chevron-right")}</button></div>`;
}
const dayEmpty = d => d.w == null && d.t.every(r => r.every(nz)) && d.cu.every(nz);
function sysNowHTML() {
  const Y = S.sys, D = Y.data; if (!D) return `${sysErrBox()}${sysBusy()}`;
  if (Y.date && D.date !== Y.date) return `${sysDateBar(Y.date, D)}${sysErrBox()}${sysBusy()}`;   // วันที่เลือกยังโหลดไม่เสร็จ: ไม่โชว์ตัวเลขของวันอื่น
  const d = D.days[D.days.length - 1], L = D.limits, out = d.t[4];
  const kc = (v, bad) => nz(v) ? "" : bad ? "bad" : "ok";
  const kp = (ico, label, val, sub, cls) => `<div class="kpi ${cls || ""}"><div class="kh">${ic(ico)}<span>${esc(label)}</span></div><div class="kv2">${val}</div><div class="ks">${sub || ""}</div></div>`;
  const phBad = !nz(out[0]) && !nz(L.pHmin) && (out[0] < L.pHmin || out[0] > L.pHmax), codBad = !nz(out[1]) && !nz(L.cod) && out[1] > L.cod, tdsBad = !nz(out[2]) && !nz(L.tds) && out[2] > L.tds;
  const lim = (txt, bad, has) => !has ? "" : `${esc(t("sLimit"))} ${txt} · ${esc(t(bad ? "sOverLim" : "sInLim"))}`;
  const empty = dayEmpty(d), gap = D.last && d.d === D.last && D.last < D.today;
  const noNow = gap ? `<div class="dueBan"><span class="dueic" aria-hidden="true">${ic("clock")}</span><div><b>${esc(t("sNoData"))}</b><small>${esc(t("sNoDataD").replace("{d}", fmtYmd(D.today)))}</small></div>${isAdmin() ? `<button class="cta sm" data-act="tab" data-v="sysin">${esc(t("sGoIn"))}</button>` : ""}</div>` : "";
  const tank = i => { const r = d.t[i], bad = i === 4, c = [bad && phBad, bad && codBad, bad && tdsBad]; return `<div class="sr"><div class="sh"><span class="sn">${i + 1}</span><b>${esc(t("sTk" + i))}</b></div><div class="s3">${["pH", "COD", "TDS"].map((n, j) => `<div class="${c[j] ? "bad" : ""}"><small>${n}</small><b>${numf(r[j], j ? 0 : 1)}</b></div>`).join("")}</div></div>`; };
  const oth = (label, val) => `<div class="urow2"><div><b>${esc(label)}</b></div><span class="mono">${val}</span></div>`;
  return `${sysDateBar(d.d, D)}${sysErrBox()}${sysBusy()}${noNow}
  <div class="kpis">${kp("droplets", t("sWin"), numf(d.w, 1), esc(t("sUnitDay")), "")}
  ${kp("flask-conical", t("sCodOut"), numf(out[1]), lim(numf(L.cod), codBad, !nz(L.cod) && !nz(out[1])), kc(out[1], codBad))}
  ${kp("gauge", t("sPhOut"), numf(out[0], 1), lim(`${numf(L.pHmin, 1)}–${numf(L.pHmax, 1)}`, phBad, !nz(L.pHmin) && !nz(out[0])), kc(out[0], phBad))}
  ${kp("waves", t("sTdsOut"), numf(out[2]), lim(numf(L.tds), tdsBad, !nz(L.tds) && !nz(out[2])), kc(out[2], tdsBad))}</div>
  ${empty ? "" : `<section class="card sflow"><h3>${esc(t("sFlow"))}</h3>${[0, 1, 2, 3, 4].map(tank).join("")}</section>
  <section class="card"><h3>${esc(t("sOther"))}</h3>${oth(t("sRed"), nz(d.rd) ? "–" : numf(d.rd * 100, 1) + " %")}${oth(t("sDoAvg"), numf(d.oa, 1) + (d.o.some(x => !nz(x)) ? ` <small>(${d.o.map(x => numf(x, 1)).join(" / ")})</small>` : ""))}${oth(t("sSv"), numf(d.sv))}${oth(t("sMeter"), numf(d.m))}${oth(t("sLvl"), numf(d.lv, 1))}${oth(t("sCool") + " pH / TDS", `${numf(d.cw[0], 1)} / ${numf(d.cw[1])}`)}</section>`}
  ${d.n || d.cn ? `<section class="card"><h3>${esc(t("sNote"))}</h3>${d.n ? `<p>${esc(d.n)}</p>` : ""}${d.cn ? `<p>${esc(d.cn)}</p>` : ""}</section>` : ""}`;
}
// กราฟเส้น/แท่ง SVG เล็ก ๆ (30 วัน) — ไม่ต้องพึ่งไลบรารี
function sysChart(series, o) {
  o = o || {}; const W = 320, H = o.h || 120, pl = 34, pr = 8, pt = 8, pb = 18, n = series[0].v.length;
  const vals = series.flatMap(s => s.v).concat((o.refs || []).map(r => r.y)).filter(x => !nz(x));
  if (!vals.length) return `<div class="empty">–</div>`;
  let mn = o.min != null ? o.min : Math.min(0, ...vals), mx = o.max != null ? o.max : Math.max(...vals); if (mx <= mn) mx = mn + 1; mx += (mx - mn) * 0.06;
  const X = i => pl + (n < 2 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1)), Y = v => pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn)), bw = Math.max(2, (W - pl - pr) / n * 0.6);
  const grid = [0, 0.5, 1].map(f => { const v = mn + (mx - mn) * f, y = Y(v); return `<line class="gl" x1="${pl}" x2="${W - pr}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/><text x="${pl - 4}" y="${(y + 3).toFixed(1)}" text-anchor="end">${numf(v, mx - mn < 20 ? 1 : 0)}</text>`; }).join("");
  const refs = (o.refs || []).filter(r => !nz(r.y)).map(r => `<line class="ref" x1="${pl}" x2="${W - pr}" y1="${Y(r.y).toFixed(1)}" y2="${Y(r.y).toFixed(1)}"/>`).join("");
  const body = series.map(s => {
    if (o.bars) return s.v.map((v, i) => nz(v) ? "" : `<rect class="sbar ${s.c}" x="${(X(i) - bw / 2).toFixed(1)}" y="${Y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, Y(mn) - Y(v)).toFixed(1)}" rx="1.5"/>`).join("");
    let d = "", pen = false; s.v.forEach((v, i) => { if (nz(v)) { pen = false; return; } d += `${pen ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`; pen = true; });
    return `<path class="ln ${s.c}" d="${d}"/>${s.v.map((v, i) => nz(v) ? "" : `<circle class="pt ${s.c}" cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="2.2"/>`).join("")}`;
  }).join("");
  return `<svg class="sg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || "")}">${grid}${refs}${body}<text x="${pl}" y="${H - 4}">${esc(fmtDM(o.d0))}</text><text x="${W - pr}" y="${H - 4}" text-anchor="end">${esc(fmtDM(o.d1))}</text></svg>`;
}
function sysTrHTML() {
  const Y = S.sys, D = Y.data; if (!D) return `${sysErrBox()}${sysBusy()}`;
  const days = D.days, L = D.limits, d0 = days[0].d, d1 = days[days.length - 1].d, col = (f) => days.map(f);
  const card = (title, chart, leg) => `<section class="card"><h3>${esc(title)}</h3>${chart}${leg ? `<div class="leg">${leg}</div>` : ""}</section>`;
  const lg = (c, txt) => `<span><i class="lgi ${c}"></i>${esc(txt)}</span>`;
  return `<h2 class="vt">${esc(t("sTrT"))}</h2>${sysErrBox()}${sysBusy()}
  ${card(t("sTrIn"), sysChart([{ v: col(x => x.w), c: "c1" }], { bars: true, d0, d1, label: t("sTrIn") }))}
  ${card(t("sTrCod"), sysChart([{ v: col(x => x.t[0][1]), c: "c2" }, { v: col(x => x.t[4][1]), c: "c1" }], { refs: [{ y: L.cod }], d0, d1, label: t("sTrCod") }), lg("c2", t("sLgIn")) + lg("c1", t("sLgOut")) + (nz(L.cod) ? lg("rf", `${t("sLgLim")} ${numf(L.cod)}`) : ""))}
  ${card(t("sTrPh"), sysChart([{ v: col(x => x.t[4][0]), c: "c1" }], { refs: [{ y: L.pHmin }, { y: L.pHmax }], min: 0, max: 14, d0, d1, label: t("sTrPh") }), nz(L.pHmin) ? lg("rf", `${t("sLgLim")} ${numf(L.pHmin, 1)}–${numf(L.pHmax, 1)}`) : "")}
  ${card(t("sTrTds"), sysChart([{ v: col(x => x.t[4][2]), c: "c1" }], { refs: [{ y: L.tds }], d0, d1, label: t("sTrTds") }), nz(L.tds) ? lg("rf", `${t("sLgLim")} ${numf(L.tds)}`) : "")}`;
}
const CHEMS = [["sPac", "sUnitGal"], ["sNaoh", "sUnitGal"], ["sPamM", "sUnitBag"], ["sPamP", "sUnitBag"]];
function chemStats(days) {
  return CHEMS.map(([k, u], j) => {
    const sk = days.map(d => d.sk[j]), rc = days.map(d => d.rc[j]); let last = -1; for (let i = sk.length - 1; i >= 0; i--) if (!nz(sk[i])) { last = i; break; }
    const use = []; for (let i = 1; i <= last; i++) if (!nz(sk[i]) && !nz(sk[i - 1])) { const x = sk[i - 1] - sk[i] + (rc[i] || 0); if (x >= -1e-9) use.push(Math.max(0, x)); }
    const rec = use.slice(-14), avg = rec.length ? rec.reduce((a, b) => a + b, 0) / rec.length : null, stock = last < 0 ? null : sk[last];
    return { k, u, stock, avg, left: avg > 0 && !nz(stock) ? stock / avg : null, asOf: last < 0 ? null : days[last].d };
  });
}
function sysChemHTML() {
  const Y = S.sys, D = Y.data; if (!D) return `${sysErrBox()}${sysBusy()}`;
  const st = chemStats(D.days), last7 = D.days.slice(-7).reverse();
  const cards = st.map(s => { const cls = nz(s.left) ? "" : s.left < 7 ? "bad" : s.left < 14 ? "warn" : "ok"; return `<div class="cc ${cls}"><small>${esc(t(s.k).replace(/\s*\(.*\)/, ""))}</small><b>${numf(s.stock, 1)}<em> ${esc(t(s.u))}</em></b><span>${esc(nz(s.left) ? t("sNoUse") : t("sLeft").replace("{d}", numf(s.left, 0)))}</span><small>${esc(t("sAvg"))} ${numf(s.avg, 2)}</small></div>`; }).join("");
  const kg = x => nz(x) ? "" : `<small>(${numf(x, 2).replace(/\.?0+$/, "")})</small>`;
  const rows = last7.map(d => `<tr><td>${esc(fmtDM(d.d))}</td>${d.cu.map((x, i) => `<td>${numf(x, 1).replace(/\.0$/, "")}${kg((d.ck || [])[i])}</td>`).join("")}</tr>`).join("");
  return `<h2 class="vt">${esc(t("sChT"))}</h2>${sysErrBox()}${sysBusy()}
  <section class="card"><div class="cgrid">${cards}</div><p class="hint">${esc(t("sStockAsOf").replace("{d}", fmtYmd((st.find(s => s.asOf) || {}).asOf)))} · ${esc(t("sChNote"))}</p></section>
  <section class="card"><h3>${esc(t("sRec7"))}</h3><div class="tscroll"><table class="stbl use7"><thead><tr><th></th>${[["sPac", "sUnitGal"], ["sNaoh", "sUnitGal"], ["sPamM", "sUnitCup"], ["sPamP", "sUnitCup"], ["sSludge", "sUnitBag"]].map(([k, u]) => `<th>${esc(t(k).replace(/\s*\(.*\)/, ""))}<small>${esc(t(u))}</small></th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div><p class="hint">${esc(t("sKgNote"))}</p></section>`;
}
function sysInHTML() {
  const Y = S.sys, D = Y.inData, vv = Y.v || {};
  if (!isAdmin()) return `<h2 class="vt">${esc(t("sInT"))}</h2><div class="empty">${ic("circle-alert", "big")}<span>${esc(t("sInOnly"))}</span></div>`;
  const inp = (k, label, ph) => `<label class="sfl"><span>${esc(label)}</span><input class="inp" ${k === "F" ? "" : 'inputmode="decimal"'} autocomplete="off" data-bind="sys.v.${k}" value="${esc(vv[k] || "")}" placeholder="${esc(ph || "")}"></label>`;
  const txt = (k, label) => `<label class="sfl full"><span>${esc(label)}</span><input class="inp" maxlength="300" autocomplete="off" data-bind="sys.v.${k}" value="${esc(vv[k] || "")}"></label>`;
  const day = D ? D.days[D.days.length - 1] : null;
  const calc = day && (!nz(day.w) || !nz(day.rd)) ? `<div class="hint">${esc(t("sCalcIn"))}: <b>${numf(day.w, 1)}</b> ${esc(t("sUnitDay"))} · ${esc(t("sCalcRed"))}: <b>${nz(day.rd) ? "–" : numf(day.rd * 100, 1) + " %"}</b></div>` : "";
  const tanks = [0, 1, 2, 3, 4].map(i => `<div class="sgrp">${esc(t("sTk" + i))}</div><div class="sgrid3">${SYS_TANK_KEYS[i].map((k, j) => inp(k, ["pH", "COD", "TDS"][j])).join("")}</div>`).join("");
  return `<h2 class="vt">${esc(t("sInT"))}</h2>
  <section class="card"><label class="lbl" for="sdt">${esc(t("sInDate"))}</label><input id="sdt" class="inp" type="date" data-act="sysdate" min="2026-01-01" max="${esc(bkkToday())}" value="${esc(Y.inDate || bkkToday())}"><p class="hint">${esc(t("sInHint"))}</p>${calc}${sysErrBox()}${sysBusy()}</section>
  <section class="card"><h3>${esc(t("sSecWater"))}</h3>${inp("E", t("sMeter"), "m³")}</section>
  <section class="card">${inp("od", t("sOdor"), "pH")}<p class="hint">${esc(t("sOdorD"))}</p></section>
  <section class="card"><h3>${esc(t("sSecQual"))}</h3>${tanks}<div class="sgrp">${esc(t("sSecCool"))}</div><div class="sgrid2">${inp("Z", "pH")}${inp("AA", "TDS")}</div></section>
  <section class="card"><h3>${esc(t("sSecDo"))}</h3><div class="sgrid3">${inp("T", t("sDo1"), "ppm")}${inp("U", t("sDo2"), "ppm")}${inp("V", "SV30", "ml")}</div></section>
  <section class="card"><h3>${esc(t("sSecChem"))}</h3><div class="sgrid2">${["cE", "cF", "cG", "cH", "cI"].map(k => inp(k, t(SYS_LAB[k]))).join("")}</div>
  <h3 class="sub3">${esc(t("sSecRecv"))}</h3><div class="sgrid2">${["cO", "cP", "cQ", "cR"].map(k => inp(k, t(SYS_LAB[k]))).join("")}</div></section>
  <section class="card">${txt("AB", t("sNoteLog"))}${txt("cW", t("sNoteChem"))}
  ${Y.ok ? `<div class="okbox">${ic("circle-check")}<span>${esc(Y.ok)}</span></div>` : ""}
  ${Y.warn && Y.warn.length ? `<div class="warnbox"><b>${esc(t("sWarnT"))}</b><ul>${Y.warn.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
  <button class="cta" data-act="syssave" ${Y.busy ? "disabled" : ""}>${esc(t("sSave"))}</button></section>`;
}
// ---------- สั่งงาน (แอดมิน): EHS / HLY / OA — HLY/OA เป็นคิวรอ Claude มาอ่านและทำ ไม่มีตัวทำงานอัตโนมัติ ----------
const CMD_TON = ["480000567", "480001539"], CMD_KG = ["480001212", "480001209"];   // หน่วยบนเว็บ HLY ที่ยืนยันแล้ว: สองรหัสแรกเป็นตัน สองรหัสหลังเป็น KG
const cmdReqNew = () => ({ q: {}, info: {}, why: "", gen: 0 });
const CMD_SHORT = { "480000567": "NaOH", "480001539": "PAM+", "480001212": "PAM-", "480001209": "PAC" };
const cmdShort = x => CMD_SHORT[x.code] || x.name;
const CMD_USE = { "Sewage Discharge": "บำบัดน้ำเสีย", "Labour protection fee": "อุปกรณ์ป้องกัน", "Equipment repair": "ซ่อมอุปกรณ์", "Office usage": "ใช้ทั่วไป" };
S.cmd = { fn: "free", pay: null, req: cmdReqNew(), sec: "ehs", list: {}, d: {}, err: "", ok: "", busy: false, timer: 0 };
const CMD_SECS = [["ehs", "EHS"], ["HLY", "HLY"], ["OA", "OA"]];
const CMD_ST = { "ใหม่": "new", "กำลังทำ": "doing", "รอข้อมูลจากผู้ใช้": "wait", "บันทึกร่างแล้ว": "draft", "รอส่ง": "queue", "กำลังส่ง": "sending", "ส่งแล้ว": "sent", "ไม่สำเร็จ": "fail", "ยกเลิก": "cancel" };
const cmdDraft = k => S.cmd.d[k] || (S.cmd.d[k] = { text: "", files: [], gen: 0, cid: "" });
const cmdReset = () => { clearInterval(S.cmd.timer); S.cmd = { fn: "free", pay: payNew(0), req: cmdReqNew(), sec: "ehs", list: {}, d: {}, err: "", ok: "", busy: false, timer: 0 }; };
async function cmdLoad() {
  const C0 = S.cmd, sec = C0.sec; if (sec === "ehs" || sec === "key" || !isAdmin()) return;
  try { const tasks = await B.taskList(sec); if (S.cmd !== C0) return; const same = !C0.loadErr && JSON.stringify(tasks) === JSON.stringify(C0.list[sec]); C0.list[sec] = tasks; C0.loadErr = false; if (same) return; }
  catch (x) { if (x.code === "auth") return forceLogout(); C0.loadErr = true; }
  if (S.tab === "cmd" && !S.W && !S.sheet) render();
}
function cmdEnter() {
  S.cmd.err = S.cmd.ok = ""; clearInterval(S.cmd.timer);
  S.cmd.timer = setInterval(() => { if (S.tab !== "cmd" || !S.user) return clearInterval(S.cmd.timer); const busy = (S.cmd.list[S.cmd.sec] || []).some(x => x.job && ["ใหม่", "กำลังทำ", "รอส่ง", "กำลังส่ง"].includes(x.status)); S.cmd.tick = (S.cmd.tick || 0) + 1; if (!document.hidden && (busy || S.cmd.tick % 6 === 0)) cmdLoad(); }, 5000);
  cmdLoad();
}
const cmdBox = (k, label, ph) => { const d = cmdDraft(k); return `<textarea class="inp cmdta g${d.gen}" rows="3" data-bind="cmd.d.${esc(k)}.text" maxlength="2000" placeholder="${esc(ph)}" aria-label="${esc(label)}">${esc(d.text)}</textarea>
  <label class="ghost wide cmdpick">${ic("paperclip")}<span>${esc(t("cmdAttach"))}</span><input type="file" class="g${d.gen}" multiple accept="image/*,.pdf,.xlsx,.xls,.docx,.doc" data-act="cmdfile" data-k="${esc(k)}"></label>
  ${d.files.length ? `<div class="cmdfiles">${d.files.map((f, i) => `<button class="fchip on" data-act="cmdunfile" data-k="${esc(k)}" data-i="${i}">${esc(f.name)} ${ic("x", "s")}</button>`).join("")}</div>` : ""}`; };
function cmdReqHTML() {
  const r = S.cmd.req, items = S.cmd.items;
  if (!items) return `<p class="hint">${esc(S.cmd.itemsErr ? t("eNet") : t("sLoading"))}</p>`;
  const row = x => { const kg = CMD_TON.includes(x.code) || CMD_KG.includes(x.code), u = kg ? "KG" : x.unit.replace(/^1\s*/, "").replace(/\s*\(.*\)/, "") || t("cmdQty"), nm = cmdShort(x);
    return `<div class="cmdq"><button type="button" class="cmdnm" data-act="cmdinfo" data-code="${esc(x.code)}" aria-expanded="${!!r.info[x.code]}">${esc(nm)} ${ic("info", "s")}</button><input class="inp g${r.gen}" inputmode="decimal" data-bind="cmd.req.q.${esc(x.code)}" value="${esc(r.q[x.code] || "")}" placeholder="${esc(u)}" aria-label="${esc(nm + " " + u)}">${r.info[x.code] ? `<small>${esc(x.name)} · ${esc(x.code)}${x.size ? " · " + esc(x.size) : ""}${x.unit ? " · " + esc(x.unit) : ""}${CMD_TON.includes(x.code) ? " · " + esc(t("cmdTon")) : ""}</small>` : ""}</div>`; };
  return `${[["chem", "cmdG_chem"], ["supply", "cmdG_supply"], ["part", "cmdG_part"]].map(([g, l]) => { const xs = items.filter(x => x.g === g); return xs.length ? `<details class="ehsf" data-g="${g}" ${g === "chem" || xs.some(x => r.q[x.code]) ? "open" : ""}><summary><b>${esc(t(l))} (${xs.length})</b></summary>${xs.map(row).join("")}</details>` : ""; }).join("")}
    <input class="inp g${r.gen}" data-bind="cmd.req.why" maxlength="200" value="${esc(r.why)}" placeholder="${esc(t("cmdWhy"))}" aria-label="${esc(t("cmdWhy"))}">`;
}
function cmdReqText() {
  const r = S.cmd.req, by = {};
  for (const x of S.cmd.items || []) {
    const raw = String(r.q[x.code] || "").replace(/,/g, "").trim(); if (!raw) continue; const n = Number(raw); if (!(n > 0) || n > 100000) return null;
    const amt = CMD_TON.includes(x.code) ? `${n} KG = ${n / 1000} ตัน` : CMD_KG.includes(x.code) ? `${n} KG` : `${n} ${x.unit ? "× " + x.unit : "(หน่วยตามเว็บ)"}`;
    const use = x.use || "ไม่ระบุ"; (by[use] || (by[use] = [])).push(`- ${cmdShort(x)} ${amt} [${x.code}]`);
  }
  const uses = Object.keys(by); if (!uses.length) return null;
  const why = r.why.trim() || [...new Set((S.cmd.items || []).filter(x => String(r.q[x.code] || "").trim() && x.why).map(x => x.why))].join(" / ");
  return ["เบิกของโกดัง (บันทึกร่าง ยังไม่ส่ง)", ...uses.flatMap(u => [`${CMD_USE[u] || u} (${u})`, ...by[u]]), ...(why ? [`เหตุผล: ${why}`] : [])].join("\n");
}
// พิมพ์สั่งเบิก: จับชื่อของกับจำนวนจากข้อความ (ไม่ใช้ AI) — ไม่แน่ใจข้อไหนให้บอก ไม่เดา; ผู้ใช้ยืนยันก่อนส่ง
const CMD_ALIAS = { "480000567": ["naoh", "โซดาไฟ"], "480001539": ["pam+", "แพม+", "ประจุบวก", "cationic"], "480001212": ["pam-", "แพม-", "ประจุลบ", "anion"], "480001209": ["pac", "แพค"] };
function cmdParse(text, items) {
  const why = ((text.match(/(?:เพื่อ|เหตุผล\s*:?)\s*([^\n]+)$/) || [])[1] || "").trim();
  let s = (why ? text.slice(0, text.search(/(?:เพื่อ|เหตุผล)/)) : text).toLowerCase().replace(/(\d),(?=\d{3}\b)/g, "$1");
  const names = [];
  for (const x of items) for (const n of [x.code, x.name, ...(CMD_ALIAS[x.code] || [])]) { const k = String(n).toLowerCase().trim(); if (k.length > 1) names.push([k, x]); }
  names.sort((a, b) => b[0].length - a[0].length);
  const hits = [];
  for (const [k, x] of names) for (let i = s.indexOf(k); i >= 0; i = s.indexOf(k, i + 1)) {
    if (/^[a-z]/.test(k) && /[a-z]/.test(s[i - 1] || "")) continue;
    hits.push({ i, end: i + k.length, x }); s = s.slice(0, i) + "\u0001".repeat(k.length) + s.slice(i + k.length);
  }
  if (!hits.length) return { err: "cmdPNone" };
  hits.sort((a, b) => a.i - b.i);
  const lines = [];
  let rest = s.slice(0, hits[0].i);
  for (let n = 0; n < hits.length; n++) {
    const h = hits[n], seg = s.slice(h.end, n + 1 < hits.length ? hits[n + 1].i : s.length).replace(/\d+(?:\.\d+)?\s*%/g, " "), m = seg.match(/(\d+(?:\.\d+)?)\s*(ตัน|กก\.?|กิโล(?:กรัม)?|kg|ถุง|กระสอบ|แกลลอน|ถัง)?/);
    if (!m) { if (/[^\s\u0001()%,]/.test(seg) && n + 1 === hits.length) return { err: "cmdPQty", name: cmdShort(h.x) }; if (lines.some(l => l.x === h.x) || (hits[n + 1] && hits[n + 1].x === h.x)) continue; return { err: "cmdPQty", name: cmdShort(h.x) }; }
    const weighed = CMD_TON.includes(h.x.code) || CMD_KG.includes(h.x.code), u = m[2] || "";
    if (weighed && /ถุง|กระสอบ|แกลลอน|ถัง/.test(u)) return { err: "cmdPKg", name: cmdShort(h.x) };
    const q = Number(m[1]) * (weighed && u === "ตัน" ? 1000 : 1);
    if (!(q > 0) || q > 100000 || lines.some(l => l.x === h.x)) return { err: "cmdPQty", name: cmdShort(h.x) };
    lines.push({ x: h.x, qty: q }); rest += seg.replace(m[0], " ");
  }
  if (/\d/.test(rest.replace(/\d+(?:\.\d+)?\s*%/g, ""))) return { err: "cmdPExtra" };
  if (!lines.length) return { err: "cmdPNone" };
  if (lines.some(l => !l.x.use) || new Set(lines.map(l => l.x.use)).size > 1 || new Set(lines.map(l => l.x.g === "chem")).size > 1) return { err: "cmdOneKind" };
  const reason = why || [...new Set(lines.map(l => l.x.why).filter(Boolean))].join(" / ");
  if (!reason) return { err: "cmdPWhy" };
  return { lines, why: reason };
}
async function cmdSendTyped(d) {
  const C0 = S.cmd; C0.err = C0.ok = "";
  await cmdItems(); if (S.cmd !== C0) return;
  if (!C0.items) { C0.err = t("eNet"); return render(); }
  const p = cmdParse(d.text, C0.items);
  if (p.err) { C0.err = t(p.err).replace("{n}", p.name || ""); return render(); }
  const sum = [t("cmdPOk"), ...p.lines.map(l => `- ${cmdShort(l.x)} ${l.qty} ${CMD_TON.includes(l.x.code) || CMD_KG.includes(l.x.code) ? "KG" : l.x.unit} [${l.x.code}]`), `${p.lines[0].x.use} · ${p.lines[0].x.g === "chem" ? "3482" : "3481"}`, `${t("cmdPReason")}: ${p.why}`].join("\n");
  if (!confirm(sum)) return render();
  cmdRun("HLY", () => B.draftAdd(d.cid, p.lines.map(l => ({ code: l.x.code, qty: l.qty })), p.why, d.text.trim() + "\n" + sum.split("\n").slice(1).join("\n")));
}
async function cmdItems() {
  const C0 = S.cmd; if (C0.items) return; C0.itemsErr = false;
  try { const items = await B.taskItems(); if (S.cmd !== C0) return; C0.items = items; } catch (x) { if (x.code === "auth") return forceLogout(); C0.itemsErr = true; }
  if (S.tab === "cmd" && !S.W && !S.sheet) render();
}
// จ่ายซัพ (HLY Accounts Payable): แอปสั่งให้คลาวด์ "บันทึกร่าง" เท่านั้น ไม่มีปุ่มส่ง/อนุมัติ
const PAY_SUP = { om: ["OM TECNOS", "Invoice for hazardous waste disposal payment", false], tree: ["TREE ECO", "Transportation and sludge disposal costs, including sludge disposal fees - Wastewater Treatment Department", true], cem: ["C.E.M.", "Workplace environment inspection service fee", true] };   // [ชื่อ, เหตุผลตั้งต้น, หัก ณ ที่จ่าย 3%]
const payNew = gen => ({ sup: "om", amount: "", vat: "7", wht: "", inv: "", pay: "", why: "", again: false, invoice: null, files: [], gen, cid: "" });
const payNum = s => { const v = String(s).replace(/,/g, "").trim(); return /^\d+(\.\d{1,2})?$/.test(v) ? Number(v) : NaN; };
const payWht = p => { const a = payNum(p.amount); return p.wht.trim() ? payNum(p.wht) : PAY_SUP[p.sup][2] && a > 0 ? Math.round(a / (1 + p.vat / 100) * 3) / 100 : 0; };
function payHTML() {
  const p = S.cmd.pay, seg = (act, cur, opts) => `<div class="segc cmdfn">${opts.map(([v, l]) => `<button class="${cur === v ? "on" : ""}" data-act="${act}" data-v="${v}">${esc(l)}</button>`).join("")}</div>`;
  const field = (k, label, extra) => `<label class="sfl"><span>${esc(t(label))}</span><input class="inp g${p.gen}" data-bind="cmd.pay.${k}" value="${esc(p[k])}" autocomplete="off" ${extra}></label>`;
  const pick = (k, label, multi, accept) => `<label class="ghost wide cmdpick">${ic("paperclip")}<span>${esc(t(label))}</span><input type="file" class="g${p.gen}" ${multi ? "multiple" : ""} accept="${accept}" data-act="payfile" data-k="${k}"></label>`;
  const chip = (f, k, i) => `<button class="fchip on" data-act="payunfile" data-k="${k}" data-i="${i}">${esc(f.name)} ${ic("x", "s")}</button>`;
  return `${seg("paysup", p.sup, Object.entries(PAY_SUP).map(([k, v]) => [k, v[0]]))}
    <div class="sgrid2">${field("amount", "payAmount", 'inputmode="decimal"')}${field("wht", "payWht", `inputmode="decimal" placeholder="${PAY_SUP[p.sup][2] ? esc(t("payAuto")) : "0"}"`)}${field("inv", "payInv", 'type="date"')}${field("pay", "payDue", 'type="date"')}</div>
    ${seg("payvat", p.vat, [["7", "VAT 7%"], ["0", "VAT 0%"]])}
    <label class="sfl full"><span>${esc(t("payWhy"))}</span><input class="inp g${p.gen}" data-bind="cmd.pay.why" maxlength="200" value="${esc(p.why)}" placeholder="${esc(PAY_SUP[p.sup][1])}" autocomplete="off"></label>
    ${pick("invoice", "payInvoice", false, "image/*,.pdf")}${p.invoice ? `<div class="cmdfiles">${chip(p.invoice, "invoice", 0)}</div>` : ""}
    ${pick("files", "payMore", true, "image/*,.pdf,.xlsx,.xls,.docx,.doc")}${p.files.length ? `<div class="cmdfiles">${p.files.map((f, i) => chip(f, "files", i)).join("")}</div>` : ""}
    <label class="paydup"><input type="checkbox" data-act="payagain" ${p.again ? "checked" : ""}> ${esc(t("payAgain"))}</label>`;
}
async function payPickFiles(el) {
  const C0 = S.cmd, p = C0.pay, k = el.dataset.k; C0.err = C0.ok = "";
  try { for (const f of [...el.files]) { const x = await cmdRead(f);
    if (k === "invoice" && !/^data:(image\/(jpeg|png)|application\/pdf);/.test(x.data)) throw Object.assign(new Error("ttype"), { code: "ttype" });
    const rest = [...(k === "invoice" ? [] : p.invoice ? [p.invoice] : []), ...p.files];
    if (rest.length >= 8 || rest.reduce((n, y) => n + y.data.length, x.data.length) > 15e6) throw Object.assign(new Error("tbig"), { code: "tbig" });
    if (k === "invoice") p.invoice = x; else p.files.push(x); } }
  catch (x) { C0.err = errMsg(x.code); }
  el.value = ""; render();
}
function paySend() {
  const p = S.cmd.pay, [name, why0] = PAY_SUP[p.sup], amount = payNum(p.amount), wht = payWht(p), why = p.why.trim() || why0;
  if (!(amount > 0 && amount <= 5000000) || !(wht >= 0 && wht < amount) || !p.inv || !p.pay || !p.invoice) { S.cmd.err = t("payNeed"); return render(); }
  if (why.length < 3 || /[\u0E00-\u0E7F\u1000-\u109F]/.test(why)) { S.cmd.err = t("payLang"); return render(); }
  const money = n => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (!confirm([t("payConfirm"), name, `${t("payAmount")}: ${money(amount)} (VAT ${p.vat}%)`, `${t("payWht")}: ${money(wht)}`, `${t("payNet")}: ${money(amount - wht)}`, `${t("payInv")}: ${p.inv}`, `${t("payDue")}: ${p.pay}`, why, [p.invoice, ...p.files].map(f => f.name).join(", ")].join("\n"))) return;
  p.cid = p.cid || (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10));
  cmdRun("pay", () => B.payAdd({ clientId: p.cid, supplier: p.sup, amount, vat: Number(p.vat), wht, invDate: p.inv, payDate: p.pay, why, again: p.again, invoice: p.invoice, files: p.files }));
}
const OAF_COM = "孟宗恺, 张可, 李明兴";   // กรรมการตามใบ 定标 22 ธ.ค. 2026 (ค่าเดียวกับตัวกรอก)
const OAF_CAT = { env: "环保及消防类合同", test: "委托检测、认证合同" };
// ฟอร์ม OA ตามคู่มือ: 1 定标报告审批单 → 2 洽洽合同审批 (ขอลายน้ำ) แอปสั่งให้คลาวด์ "บันทึกร่าง" เท่านั้น ไม่มีปุ่มเสนอ
const oafNew = gen => ({ title: "", thb: "", cat: "env", method: "邀请招标", winner: "", committee: "", code: "", name: "", start: "", end: "", dbbg: "", contract: null, files: [], gen, cid: "" });
function oafHTML(k) {
  const p = S.cmd[k], field = (f, label, extra) => `<label class="sfl"><span>${esc(t(label))}</span><input class="inp g${p.gen}" data-bind="cmd.${k}.${f}" value="${esc(p[f])}" autocomplete="off" ${extra || ""}></label>`;
  const full = (f, label, ph) => `<label class="sfl full"><span>${esc(t(label))}</span><input class="inp g${p.gen}" data-bind="cmd.${k}.${f}" maxlength="120" value="${esc(p[f])}" placeholder="${esc(ph || "")}" autocomplete="off"></label>`;
  const pick = (slot, label, multi, accept) => `<label class="ghost wide cmdpick">${ic("paperclip")}<span>${esc(t(label))}</span><input type="file" class="g${p.gen}" ${multi ? "multiple" : ""} accept="${accept}" data-act="oaffile" data-k="${slot}"></label>`;
  const chip = (f, slot, i) => `<button class="fchip on" data-act="oafunfile" data-k="${slot}" data-i="${i}">${esc(f.name)} ${ic("x", "s")}</button>`;
  const more = (label) => `${pick("files", label, true, "image/*,.pdf,.xlsx,.xls,.docx,.doc")}${p.files.length ? `<div class="cmdfiles">${p.files.map((f, i) => chip(f, "files", i)).join("")}</div>` : ""}`;
  if (k === "bid") return `${full("title", "oafBidName")}
    <div class="segc cmdfn">${[["邀请招标", "oafNewBid"], ["商务谈判", "oafRenew"]].map(([v, l]) => `<button class="${p.method === v ? "on" : ""}" data-act="oafmethod" data-v="${v}">${esc(t(l))}</button>`).join("")}</div>
    <div class="sgrid2">${field("thb", "oafThb", 'inputmode="decimal"')}</div>${full("winner", "oafWinner")}${full("committee", "oafCom", OAF_COM)}${more("oafBidFiles")}`;
  return `${full("title", "oafConName")}
    <div class="segc cmdfn">${Object.entries(OAF_CAT).map(([v, l]) => `<button class="${p.cat === v ? "on" : ""}" data-act="oafcat" data-v="${v}">${esc(l)}</button>`).join("")}</div>
    <div class="sgrid2">${field("code", "oafCode", 'inputmode="numeric"')}${field("thb", "oafThb", 'inputmode="decimal"')}${field("start", "oafStart", 'type="date"')}${field("end", "oafEnd", 'type="date"')}</div>
    ${full("name", "oafSup", p.cat === "test" ? "C.E.M" : "TREE ECO")}${p.cat === "test" ? "" : full("dbbg", "oafDbbg", "DBBG-…")}
    ${pick("contract", "oafContract", false, ".pdf")}${p.contract ? `<div class="cmdfiles">${chip(p.contract, "contract", 0)}</div>` : ""}${more("oafSupport")}`;
}
async function oafPickFiles(el) {
  const C0 = S.cmd, p = C0[C0.fnOa], k = el.dataset.k; C0.err = C0.ok = "";
  try { for (const f of [...el.files]) { const x = await cmdRead(f);
    if (k === "contract" && !/^data:application\/pdf;/.test(x.data)) throw Object.assign(new Error("ttype"), { code: "ttype" });
    const rest = [...(k === "contract" ? [] : p.contract ? [p.contract] : []), ...p.files];
    if (rest.length >= 8 || rest.reduce((n, y) => n + y.data.length, x.data.length) > 15e6) throw Object.assign(new Error("tbig"), { code: "tbig" });
    if (k === "contract") p.contract = x; else p.files.push(x); p.cid = ""; } }
  catch (x) { C0.err = errMsg(x.code); }
  el.value = ""; render();
}
function oafSend() {
  const k = S.cmd.fnOa, p = S.cmd[k], thb = payNum(p.thb), title = p.title.trim(), now = new Date(), today = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const files = k === "bid" ? p.files : [...(p.contract ? [p.contract] : []), ...p.files];
  const ok = title.length >= 3 && thb > 0 && (k === "bid" ? p.winner.trim().length >= 3 && files.length : /^\d{5,10}$/.test(p.code.trim()) && p.name.trim().length >= 3 && (p.cat === "test" || /^DBBG-\d{8,14}$/i.test(p.dbbg.trim())) && p.start && p.end >= p.start && p.contract);
  if (!ok) { S.cmd.err = t("oafNeed"); return render(); }
  if (/[\u0E00-\u0E7F\u1000-\u109F]/.test(title)) { S.cmd.err = t("oafLang"); return render(); }
  const money = thb.toLocaleString("en-US", { minimumFractionDigits: 2 });
  const lines = k === "bid" ? [p.method, p.winner.trim(), `${t("oafCom")}: ${t("oafMe")}, ${p.committee.trim() || OAF_COM}`] : [`${p.code.trim()} ${p.name.trim()}`, OAF_CAT[p.cat], `${p.start} → ${p.end}`, ...(p.cat === "test" ? [] : [p.dbbg.trim().toUpperCase()]), t("oafWitness")];
  if (!confirm([t("oafConfirm"), title, `${money} THB`, ...lines, files.map(f => f.name).join(", ")].join("\n"))) return;
  p.cid = p.cid || (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10));
  const o = k === "bid" ? { method: p.method, winner: p.winner.trim(), committee: p.committee.trim(), date: today } : { category: p.cat, supplierCode: p.code.trim(), supplierName: p.name.trim(), dbbg: p.cat === "test" ? "" : p.dbbg.trim(), start: p.start, end: p.end };
  cmdRun(k, () => B.oafAdd({ clientId: p.cid, kind: k, title, thb, files, ...o }));
}
const CMD_ICON = { new: "clock", doing: "refresh-cw", wait: "info", draft: "clipboard-check", queue: "clock", sending: "send", sent: "circle-check", fail: "circle-alert", cancel: "x" };
function cmdTaskHTML(x) {
  const st = CMD_ST[String(x.status).trim()], j = x.job, id = esc(x.id), off = S.cmd.busy ? "disabled" : "";
  const btn = (act, cls, label) => `<button class="${cls}" data-act="${act}" data-id="${id}" ${off}>${esc(t(label))}</button>`;
  const run = j && (st === "new" || st === "doing"), send = j && (st === "queue" || st === "sending");
  const at = run ? (st === "new" ? 0 : j.step === "check" ? 2 : 1) : send ? (st === "queue" ? 0 : j.step === "check" ? 2 : 1) : -1;
  const steps = at < 0 ? "" : `<ol class="cmdsteps">${["cmdStepQ", "cmdStepW", send ? "cmdStepS" : "cmdStepC"].map((k, i) => `<li class="${i < at ? "sd" : i === at ? "sn" : ""}">${esc(t(k))}</li>`).join("")}</ol><small class="hint">${esc(t("cmdWaitAuto"))}</small>`;
  const note = x.note ? `<p class="cmdtext">${esc(x.note)}</p>` : "", bad = st === "fail" || /⚠|^ยังไม่ได้ส่ง/.test(x.note);
  const acts = st === "draft" ? (j && j.kind === "hly" && x.doc && j.lines ? btn("cmdapprove", "cta sm", "cmdApprove") : "") + btn("cmdsent", "ghost", "cmdMarkSent")
    : st === "queue" ? btn("cmdunapprove", "ghost", "cmdUnapprove") : st === "fail" || st === "cancel" ? btn("cmdremove", "ghost", "cmdRemove")
    : st === "new" || st === "wait" ? btn("cmdcancel", "ghost", "cmdCancel") : "";
  return `<section class="card cmdtask ${st || ""}"><div class="cmdhead"><span class="cmdst ${st || ""}">${st ? ic(CMD_ICON[st], "s") : ""}${esc(st ? t("cmdS_" + st) : x.status)}</span><small>${esc(x.at)}</small></div>${steps}
    <p class="cmdtext">${esc(x.text)}</p>${x.files.length ? `<small class="hint">${ic("paperclip", "s")} ${x.files.map(esc).join(", ")}</small>` : ""}
    ${x.doc || x.note ? `<div class="${bad ? "cmdbad" : "okbox"}"><div>${x.doc ? `<b>${esc(t("cmdDoc"))}: ${esc(x.doc)}</b>` : ""}${note}</div></div>` : ""}
    ${!j && (st === "new" || st === "wait" || st === "draft" || st === "fail") ? `<details class="ehsf"><summary><b>${esc(t("cmdMore"))}</b></summary>${cmdBox(x.id, t("cmdMore"), t("cmdMorePh"))}<div class="rowin">${btn("cmdreply", "cta sm", "cmdSendMore")}</div></details>` : ""}
    ${acts ? `<div class="cmdacts">${acts}</div>` : ""}</section>`;
}
const ghTone = g => !g ? "" : !g.set || g.fail || (g.days != null && g.days < 0) ? "bad" : g.days != null && g.days <= 30 ? "warn" : "ok";
function ghHTML() {
  const C0 = S.cmd, g = C0.gh;
  if (!g) return `<p class="hint">${esc(t("sLoading"))}</p>`;
  const tone = ghTone(g), bad = tone === "bad", warn = tone === "warn";
  const msg = !g.set ? t("ghNone") : g.days != null && g.days < 0 ? t("ghExpired") : g.fail ? t("ghFail") : t("ghOk") + (g.days != null ? " · " + t("ghLeft").replace("{n}", g.days) : "");
  return `<section class="card slim gh ${bad ? "bad" : warn ? "warn" : "ok"}"><div class="gh-h">${ic(bad || warn ? "triangle-alert" : "circle-check", "s")}<b>${esc(msg)}</b><button class="ghost sm" data-act="ghopen">${esc(t(g.set ? "ghRenew" : "ghSet"))}</button></div>${C0.ghOpen ? `
    <ol class="hint gh-s"><li>${esc(t(g.set ? "ghS1r" : "ghS1n"))}</li><li>${esc(t("ghS2"))}</li></ol>
    <a class="ghost wide" href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener noreferrer">${esc(t("ghGo"))}</a>
    <input class="inp" id="ghtok" type="password" autocomplete="off" spellcheck="false" placeholder="${esc(t("ghPaste"))}" aria-label="${esc(t("ghPaste"))}">
    <label class="sfl full"><span>${esc(t("ghDate"))}</span><input class="inp" id="ghexp" type="date"></label>
    <button class="cta" data-act="ghsave" ${C0.ghSaving ? "disabled" : ""}>${esc(t(C0.ghSaving ? "ghTrying" : "ghSaveBtn"))}</button>` : ""}${C0.ghMsg ? `<p class="hint" role="status">${esc(C0.ghMsg)}</p>` : ""}</section>`;
}
async function ghLoad() {
  const C0 = S.cmd;
  try { C0.gh = await B.ghStatus(); if (S.cmd === C0 && S.tab === "cmd" && !S.W && !S.sheet) render(); } catch (x) { if (x.code === "auth") forceLogout(); }
}
async function ghSave() {
  const C0 = S.cmd, el = $("ghtok"), token = el ? el.value.trim() : "", exp = $("ghexp") ? $("ghexp").value : "";
  if (!token || C0.ghSaving) return;
  C0.ghSaving = true; C0.ghMsg = ""; render();
  try {
    const r = await B.ghSave(token, exp);
    if (r.saved) { C0.gh = r; C0.ghOpen = false; C0.ghMsg = t("ghSaved"); if ($("ghtok")) $("ghtok").value = ""; }
    else C0.ghMsg = r.why === "format" ? t("ghBadFmt") : r.why === "net" ? t("ghNet") : t("ghReject").replace("{c}", r.why);
  } catch (x) { if (x.code === "auth") return forceLogout(); C0.ghMsg = errMsg(x.code); }
  C0.ghSaving = false; render();
}
function cmdHTML() {
  const C0 = S.cmd, sec = C0.sec;
  if (!C0.gh && !C0.ghBusy) { C0.ghBusy = true; setTimeout(ghLoad, 0); }
  const tone = ghTone(C0.gh), nav = `<div class="segc subnav s4">${[...CMD_SECS, ["key", esc(t("ghTab"))]].map(([k, l]) => `<button class="${sec === k ? "on" : ""}" data-act="cmdsec" data-v="${k}">${l}${k === "key" && tone && tone !== "ok" ? `<i class="ghdot ${tone}"></i>` : ""}</button>`).join("")}</div>`;
  if (sec === "key") return `${nav}${ghHTML()}`;
  if (sec === "ehs") return `${nav}<section class="card"><h3>${esc(t("ehsT"))}</h3>${ehsTrackHTML(ehsMini.st)}<p class="hint">${esc(t("ehsHint"))}</p><button class="cta sm" data-act="ehsopen">${esc(t("ehsOpen"))}</button></section>`;
  const list = C0.list[sec] && C0.list[sec].filter(x => !String(x.text).startsWith("บันทึกร่างทดสอบ ชื่อ TEST"));
  return `${nav}<section class="card"><h3>${esc(t("cmdT_" + sec))}</h3><p class="hint">${esc(t("cmdHint_" + sec))}</p>
    ${sec === "HLY" ? `<div class="segc cmdfn"><button class="${C0.fn === "free" ? "on" : ""}" data-act="cmdfn" data-v="free">${esc(t("cmdFnFree"))}</button><button class="${C0.fn === "req" ? "on" : ""}" data-act="cmdfn" data-v="req">${esc(t("cmdFnReq"))}</button><button class="${C0.fn === "pay" ? "on" : ""}" data-act="cmdfn" data-v="pay">${esc(t("cmdFnPay"))}</button></div>` : ""}
    ${sec === "OA" ? `<div class="segc cmdfn">${[["free", "cmdFnFree"], ["bid", "oafBid"], ["con", "oafCon"]].map(([v, l]) => `<button class="${(C0.fnOa || "free") === v ? "on" : ""}" data-act="oaffn" data-v="${v}">${esc(t(l))}</button>`).join("")}</div>` : ""}
    ${sec === "OA" && (C0.fnOa === "bid" || C0.fnOa === "con") ? (C0[C0.fnOa] || (C0[C0.fnOa] = oafNew(0)), oafHTML(C0.fnOa)) : sec === "HLY" && C0.fn === "pay" ? (C0.pay || (C0.pay = payNew(0)), payHTML()) : sec === "HLY" && C0.fn === "req" ? cmdReqHTML() : cmdBox(sec, t("cmdT_" + sec), t("cmdPh_" + sec))}
    ${C0.err ? `<p class="errTxt">${esc(C0.err)}</p>` : ""}${C0.ok ? `<p class="okTxt">${esc(C0.ok)}</p>` : ""}
    <button class="cta" data-act="cmdsend" ${C0.busy ? "disabled" : ""}>${esc(C0.busy ? t("wait") : t("cmdSend"))}</button>
    <p class="hint">${esc(t(sec === "HLY" && C0.fn === "pay" ? "payNote" : sec === "OA" && (C0.fnOa === "bid" || C0.fnOa === "con") ? "oafNote" : "cmdQueueNote"))}</p></section>
    <div class="cmdhead"><h3>${esc(t("cmdHistory"))}</h3><button class="iconbtn" data-act="cmdrefresh" aria-label="${esc(t("cmdRefresh"))}">${ic("refresh-cw")}</button></div>
    ${C0.loadErr ? `<p class="errTxt">${esc(t("eNet"))}</p>` : ""}${!list ? (C0.loadErr ? "" : `<p class="hint">${esc(t("sLoading"))}</p>`) : list.length ? list.map(cmdTaskHTML).join("") : `<p class="hint">${esc(t("cmdEmpty"))}</p>`}`;
}
const CMD_EXT = { pdf: "application/pdf", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xls: "application/vnd.ms-excel", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", doc: "application/msword" };
const cmdImage = f => new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, 1800 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok({ name: f.name.replace(/\.\w+$/, "") + ".jpg", data: c.toDataURL("image/jpeg", 0.85) }); }; im.onerror = () => { URL.revokeObjectURL(u); no(Object.assign(new Error("ttype"), { code: "ttype" })); }; im.src = u; });
const cmdRead = f => new Promise((ok, no) => { if (/^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)) return cmdImage(f).then(ok, no); const mime = CMD_EXT[(f.name.split(".").pop() || "").toLowerCase()]; const bad = c => no(Object.assign(new Error(c), { code: c })); if (!mime) return bad("ttype"); if (f.size > 5.8e6) return bad("tbig"); const r = new FileReader(); r.onload = () => ok({ name: f.name, data: "data:" + mime + ";base64," + String(r.result).split(",")[1] }); r.onerror = () => bad("ttype"); r.readAsDataURL(f); });
async function cmdPickFiles(el) {
  const d = cmdDraft(el.dataset.k), C0 = S.cmd; C0.err = C0.ok = "";
  try { for (const f of [...el.files]) { const x = await cmdRead(f); if (d.files.length >= 8 || d.files.reduce((n, y) => n + y.data.length, x.data.length) > 15e6) throw Object.assign(new Error("tbig"), { code: "tbig" }); d.files.push(x); } }
  catch (x) { C0.err = errMsg(x.code); }
  el.value = ""; render();
}
async function cmdRun(k, fn) {
  const C0 = S.cmd; C0.busy = true; C0.err = C0.ok = ""; render();
  try { const res = await fn(); if (k === "req") C0.req = { ...cmdReqNew(), gen: C0.req.gen + 1 }; else if (k === "pay") C0.pay = payNew(C0.pay.gen + 1); else if (k === "bid" || k === "con") C0[k] = oafNew(C0[k].gen + 1); else if (k) { const g = cmdDraft(k).gen + 1; C0.d[k] = { text: "", files: [], gen: g, cid: "" }; } C0.ok = t("cmdDone") + (res && res.kick ? " · " + t("cmdKick_" + res.kick) : ""); }
  catch (x) { if (x.code === "auth") return forceLogout(); C0.err = errMsg(x.code); }
  C0.busy = false; render(); cmdLoad();
}

// ---------- รายงานระบบโรงงาน (EHS): โหมดทดลองกรอก ----------
const ehsAgo = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + " " + t("ehsM") : Math.floor(m / 60) + " " + t("ehsH") + " " + (m % 60) + " " + t("ehsM"); };
const ehsBusy = st => !!(st && st.job && (st.job.status === "pending" || st.job.status === "running"));
// ---- แถบสถานะการส่งรายงาน EHS (การ์ดในหน้า "ข้อมูลระบบ" > กรอก): สั่งส่ง → รับงาน → กรอกเว็บ → ตรวจผล ----
const ehsMini = { st: null, sig: "", timer: 0, on: false };
const hhmm = ms => new Date(ms).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
function ehsTrackHTML(st) {
  if (!st) return `<div class="etk idle"><div class="etk-h"><span class="etk-dot"></span><b>${esc(t("ehsTkLoad"))}</b></div></div>`;
  const j0 = st.job, fresh = j0 && (j0.status === "pending" || j0.status === "running" || (j0.at && new Date(j0.at).toDateString() === new Date().toDateString()));
  const job = fresh ? j0 : null, sent = st.sent || {}, real = job && job.mode === "real";   // งานของวันก่อน ไม่นับเป็นสถานะวันนี้
  let done = 0, tone = "idle", head = "ehsHNone", sub = "";
  if (sent.all) { done = 4; tone = "ok"; head = "ehsHDone"; sub = t("ehsTkAt") + " " + hhmm(sent.at); }
  else if (real) {
    const sx = job.status;
    if (sx === "pending") { done = 1; tone = "run"; head = "ehsHQ"; sub = (job.exp ? t("ehsQUntil") + " " + hhmm(job.exp) : ""); }
    else if (sx === "running") { done = 2; tone = "run"; head = "ehsHRun"; }
    else if (sx === "done") { done = 3; tone = "warn"; head = "ehsHPart"; }
    else if (sx === "unknown") { done = 2; tone = "warn"; head = "ehsHUnk"; }
    else if (sx === "error" || sx === "login_needed") { done = (job.results || []).length ? 2 : 1; tone = "bad"; head = "ehsHBad"; }
    else if (sx === "expired") { done = 1; tone = "bad"; head = "ehsHExp"; }
    else if (sx === "changed") { done = 0; tone = "bad"; head = "ehsHChg"; }
    else { done = 0; tone = "idle"; head = "ehsHCancel"; }
  } else if (job) sub = t("ehsTkDry") + " · " + t("ehsS_" + job.status);
  const labels = ["ehsSt1", "ehsSt2", "ehsSt3", "ehsSt4"];
  const steps = labels.map((k, i) => { const c = i < done ? "ok" : i === done && tone !== "idle" ? (tone === "run" ? "run" : tone) : "todo"; return `<li class="${c}"><i>${c === "ok" ? ic("check", "s") : c === "bad" ? ic("x", "s") : c === "warn" ? ic("triangle-alert", "s") : i + 1}</i><span>${esc(t(k))}</span></li>`; }).join("");
  const res = (job && job.results) || [], sn = sent.n || [];
  const chips = [1, 2, 3].map(n => { const r = res.find(x => x.n === n); const c = sn.includes(n) || (r && r.ok && real) ? "ok" : r && !r.ok ? "bad" : "todo"; return `<span class="etc ${c}">${c === "ok" ? ic("circle-check", "s") : c === "bad" ? ic("triangle-alert", "s") : ic("clock", "s")}${esc(t("ehsFS" + n))}</span>`; }).join("");
  const who = real && job.status === "pending" ? `<div class="etk-w"><span class="${st.seen != null && st.seen <= 90 ? "on" : ""}">${esc(t("ehsWPc"))} ${esc(st.seen != null && st.seen <= 90 ? t("ehsWOn") : t("ehsWOff"))}</span><span class="${st.cloudSeen != null && st.cloudSeen <= 1500 ? "on" : ""}">${esc(t("ehsWCloud"))} ${esc(st.cloudSeen != null ? t("ehsWLast") + " " + ehsAgo(st.cloudSeen) : t("ehsWNone"))}</span></div>` : "";
  return `<div class="etk ${tone}" role="status"><div class="etk-h"><span class="etk-dot"></span><div><b>${esc(t(head))}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div></div><ol class="etk-s">${steps}</ol><div class="etk-c">${chips}</div>${who}</div>`;
}
async function ehsMiniGo() {
  ehsMini.timer = 0;
  if (!isAdmin() || S.tab !== "cmd" || S.cmd.sec !== "ehs") { ehsMini.on = false; return; }
  if (document.hidden) { ehsMini.timer = setTimeout(ehsMiniGo, 5000); return; }
  try {
    const st = await B.ehsStatus(), sig = JSON.stringify([st.job && [st.job.status, st.job.exp, (st.job.results || []).length], st.sent, st.seen == null ? -1 : st.seen > 90 ? 1 : 0, st.cloudSeen == null ? -1 : Math.floor(st.cloudSeen / 60)]);
    ehsMini.st = st; if (sig !== ehsMini.sig) { ehsMini.sig = sig; if (S.tab === "cmd" && !S.W && !S.sheet) render(); }
  } catch (x) { if (x && x.code === "auth") { ehsMini.on = false; return; } }
  ehsMini.timer = setTimeout(ehsMiniGo, ehsBusy(ehsMini.st) ? 6000 : 30000);
}
const ehsMiniKick = () => { if (!ehsMini.on && isAdmin() && S.tab === "cmd" && S.cmd.sec === "ehs" && !S.W) { ehsMini.on = true; ehsMiniGo(); } };
async function ehsLoad(full) {
  const E = S.ehs; if (!E) return;
  clearTimeout(E.timer);
  try {
    if (full) { E.pv = null; E.err = ""; render(); E.pv = await B.ehsPreview(); }
    const st = await B.ehsStatus(), sig = JSON.stringify([st.paired, st.pair, st.job, st.seen == null ? -1 : st.seen > 90 ? Math.floor(st.seen / 60) : 0, st.canReal, st.sent]);
    E.st = st; ehsMini.st = st; if (full || sig !== E.sig) { E.sig = sig; if (S.sheet === "ehs") render(); }
  } catch (x) { if (x.code === "auth") return forceLogout(); E.err = ehsErr(x.code); if (S.sheet === "ehs") render(); }
  // ถามต่อเฉพาะตอนยังมีอะไรเปลี่ยนได้: ส่งครบแล้วหยุด; จอดับ/สลับแอปให้ถามห่างขึ้น
  if (S.sheet === "ehs" && S.ehs === E && !(E.st && E.st.sent && E.st.sent.all)) E.timer = setTimeout(() => document.hidden ? ehsLoad.idle(E) : ehsLoad(false), 5000);
}
ehsLoad.idle = E => { if (S.sheet === "ehs" && S.ehs === E) E.timer = setTimeout(() => document.hidden ? ehsLoad.idle(E) : ehsLoad(false), 5000); };
const ehsErr = c => ({ ehsnopc: t("ehsPcOff"), ehschanged: t("ehsChanged"), ehsblocked: t("ehsBlocked"), ehsbusy: t("ehsBusyT") }[c] || errMsg(c));
function ehsHTML() {
  const E = S.ehs || {}, pv = E.pv, st = E.st, job = st && st.job;
  const pair = st && st.pair ? `<div class="warnbox"><b>${esc(t("ehsPairQ"))}</b><p class="mono ehscode">${esc(st.pair)}</p><small>${esc(t("ehsPairHint"))}</small><button class="cta sm" data-act="ehspair" data-v="${esc(st.pair)}">${esc(t("approve"))}</button></div>` : "";
  const pc = st ? `<p class="${st.seen != null && st.seen <= 90 ? "okTxt" : "hint"}">${esc(!st.paired ? t("ehsNoPc") : st.seen != null && st.seen <= 90 ? t("ehsPcOn") : st.seen != null ? t("ehsPcOffFor") + " " + ehsAgo(st.seen) : t("ehsPcOff"))}</p>` : "";
  const forms = pv ? ["form1", "form2", "form3"].filter(k => pv.forms[k]).map(k => `<details class="ehsf" ${pv.blocked[k] ? "open" : ""}><summary><b>${esc(t("ehs_" + k))}</b>${pv.blocked[k] ? ic("triangle-alert", "s") : ic("circle-check", "s")}</summary>${pv.blocked[k] ? `<p class="errTxt">${esc(pv.blocked[k])}</p>` : ""}<dl>${Object.entries(pv.forms[k]).map(([n, v]) => `<div><dt>${esc(n)}</dt><dd>${v === null ? "—" : esc(String(v))}</dd></div>`).join("")}</dl></details>`).join("") : "";
  const res = job ? `<div class="okbox ehsres"><div><b>${esc(t(job.status === "done" && job.mode === "real" ? "ehsS_sent" : job.status === "pending" && job.q ? "ehsS_queued" : "ehsS_" + job.status))}</b> · ${esc(job.date)}${job.status === "pending" && job.exp ? " · " + esc(t("ehsQUntil")) + " " + esc(new Date(job.exp).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })) : ""}${job.status === "pending" ? `<div><button class="ghost" data-act="ehscancel">${esc(t("ehsCancel"))}</button></div>` : ""}${(job.results || []).map(r => `<p>${r.n ? esc(t("ehs_form" + r.n)) + ": " : ""}${r.sent ? esc(t("ehsSent") + " " + (r.record || "")) : r.dup && job.mode === "real" ? esc(t("ehsDup") + " · " + t("ehsNotSent")) : r.ok ? esc(t("ehsMatch")) : esc(r.msg)}${r.dup && job.mode !== "real" ? " · " + esc(t("ehsDup")) : ""}${r.unchanged === false ? " · " + esc(t("ehsCheckWeb")) : ""}</p>`).join("")}</div></div>` : "";
  const can = pv && st && st.paired && !(st.sent && st.sent.all) && !ehsBusy(st) && !E.sending && ["form1", "form2", "form3"].some(k => pv.forms[k] && !pv.blocked[k]);
  const sent = st && st.sent && st.sent.all, done = sent ? `<div class="warnbox ehsres"><b class="okTxt">${esc(t("ehsSentT"))} · ${esc(new Date(st.sent.at).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }))}</b><p>${esc(t("ehsSentD"))}</p></div>` : "";
  return `<h3>${esc(t("ehsT"))}</h3><p class="hint">${esc(t("ehsModes"))}</p>${pair}${sent ? done : pc}
  ${pv ? `<p class="hint">${esc(t("ehsData"))} ${esc(pv.date)}</p>${pv.warnings.map(w => `<p class="hint">${esc(w)}</p>`).join("")}${forms}` : (E.err ? "" : `<p class="hint">…</p>`)}
  ${res}${E.err ? `<p class="errTxt">${esc(E.err)}</p>` : ""}
  ${E.confirm && can ? `<div class="warnbox ehsconf"><b>${esc(t("ehsConfT"))} ${esc(pv.date)}</b><ul>${["form1", "form2", "form3"].filter(k => pv.forms[k] && !pv.blocked[k]).map(k => `<li>${esc(t("ehs_" + k))}</li>`).join("")}</ul>${E.confirmQ ? `<p class="hint">${esc(t("ehsQNote"))}</p>` : ""}<p class="errTxt">${esc(t("ehsNoUndo"))}</p><div class="row"><button class="ghost" data-act="ehsconf" data-v="">${esc(t("cancel"))}</button><button class="cta bad" data-act="ehsrun" data-v="real">${esc(t("ehsConfYes"))}</button></div></div>`
  : `<div class="row"><button class="cta" data-act="ehsrun" data-v="dry" ${can ? "" : "disabled"}>${esc(t("ehsRun"))}</button><button class="cta bad" data-act="ehsconf" data-v="1" ${can ? "" : "disabled"}>${esc(t(st && st.canReal ? "ehsReal" : "ehsRealQ"))}</button></div>`}
  <button class="ghost wide" data-act="sheetclose">${esc(t("close"))}</button>`;
}
function sysView() { const T = S.tab; return T === "systr" ? sysTrHTML() : T === "syschem" ? sysChemHTML() : T === "sysin" ? sysInHTML() : sysNowHTML(); }

// ความสูงจอจริง (iOS/Android เก่า-ใหม่) สำหรับหน้าตรวจแบบไม่ต้องเลื่อน
const setVh = () => document.documentElement.style.setProperty("--vh", ((window.visualViewport ? visualViewport.height : innerHeight) * 0.01) + "px");
setVh(); addEventListener("resize", setVh); addEventListener("orientationchange", () => setTimeout(setVh, 200)); if (window.visualViewport) visualViewport.addEventListener("resize", setVh);
// หยุดแอนิเมชันตกแต่งเมื่อไม่มีการแตะ 30 วินาที (ลดการวาดซ้ำ/แบตเตอรี่); แตะ/พิมพ์แล้วเล่นต่อ
let calmT; const calm = on => { document.documentElement.classList.toggle("calm", on); document.querySelectorAll("#bg svg").forEach(v => { try { on ? v.pauseAnimations() : v.unpauseAnimations(); } catch (e) {} }); };
const wake = () => { calm(false); clearTimeout(calmT); calmT = setTimeout(() => calm(true), 30000); };
["pointerdown", "keydown", "touchstart"].forEach(ev => addEventListener(ev, wake, { passive: true })); document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); }); wake();
// ---------- วาดหน้า ----------
function render() {
  const old = document.querySelector(".sheet"), top = old ? old.scrollTop : 0, key = S.sheet;
  paint();
  const now = top && key === S.sheetKey && document.querySelector(".sheet"); if (now) now.scrollTop = top; S.sheetKey = key;
}
// แก้เฉพาะส่วนที่เปลี่ยน แทนการวาดทั้งหน้าใหม่ (ฉาก/ภาพ/แอนิเมชันที่ไม่เปลี่ยนจะไม่กะพริบหรือเริ่มใหม่); พังเมื่อไรให้ใช้ innerHTML เดิม
function morphInto(root, html) {
  try {
    const tpl = document.createElement("template"); tpl.innerHTML = html;
    const kind = n => n.nodeType === 1 ? n.nodeName + "." + (n.getAttribute("class") || "") : n.nodeType;
    const sync = (x, y) => {
      if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
      if (x.isEqualNode(y)) return;
      for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
      for (const at of y.attributes) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
      walk(x, y);
    };
    const walk = (a, b) => {
      const an = [...a.childNodes], bn = [...b.childNodes], m = Math.min(an.length, bn.length);
      let s = 0; while (s < m && kind(an[s]) === kind(bn[s])) s++;
      let e = 0; while (e < m - s && kind(an[an.length - 1 - e]) === kind(bn[bn.length - 1 - e])) e++;
      for (let i = 0; i < s; i++) sync(an[i], bn[i]);
      for (let k = 1; k <= e; k++) sync(an[an.length - k], bn[bn.length - k]);
      const om = an.slice(s, an.length - e), nm = bn.slice(s, bn.length - e);
      if (om.length || nm.length) {   // ส่วนกลางที่ไม่ตรงกัน (เช่นแบนเนอร์แทรกขึ้นมา) แทนเฉพาะช่วงนี้
        const ref = om.length ? om[om.length - 1].nextSibling : (e ? an[an.length - e] : null);
        om.forEach(n => n.remove()); nm.forEach(n => a.insertBefore(n.cloneNode(true), ref));
      }
    };
    walk(root, tpl.content); return true;
  } catch (e) { return false; }
}
function paint() {
  document.documentElement.lang = S.lang; applyTheme();
  const root = $("app"); document.body.classList.toggle("authpg", !S.user); document.body.classList.toggle("wiz", !!(S.user && S.W)); const bgEl = $("bg"); if (bgEl) { const m = S.user ? "" : "l"; if (bgEl.dataset.m !== m) { bgEl.dataset.m = m; bgEl.innerHTML = S.user ? "" : (matchMedia("(prefers-reduced-motion:reduce)").matches ? SCENE_LOGIN.replace(/<animateTransform[^>]*>/g, "").replace(/ transform="scale\(0\.02\)"/g, "") : SCENE_LOGIN); } }
  if (!S.user || S.W) delete document.body.dataset.pg;
  if (!S.user) { root.__h = null; root.innerHTML = authHTML() + sheetHTML(); return; }
  if (S.W) { root.__h = null; root.innerHTML = wizardHTML(); afterWizard(); return; }
  if ((S.tab === "cmd" || S.tab === "admin") && !isAdmin()) S.tab = "home";
  ls.set("tab", S.tab); document.body.dataset.pg = S.tab;
  const view = S.tab === "home" ? hubHTML() : S.tab === "check" ? subnavHTML() + homeHTML() : S.tab === "photos" ? subnavHTML() + photosHTML() : S.tab === "dash" ? subnavHTML() + dashHTML() : S.tab === "learn" ? learnHTML() : S.tab === "cmd" ? cmdHTML() : SYS_TABS.includes(S.tab) ? subnavHTML() + sysView() : adminHTML();
  const tabs = [["home", "droplets", "tabHome", () => S.tab === "home"], ...mods().map(m => [m.tab, m.icon, m.l, () => m.on(S.tab)])];
  const html = `<header class="top"><div class="brand"><span class="logo">${ic("droplets")}</span><span>${esc(t("app"))}</span></div><div class="tr"><button class="iconbtn" data-act="sheet" data-v="lang" aria-label="${esc(t("langT"))}">${ic("globe")}</button><button class="avatar" data-act="sheet" data-v="profile" aria-label="${esc(t("profile"))}">${esc((S.user.name || S.user.code).trim().charAt(0).toUpperCase())}</button></div></header>
  <main class="view">${view}</main>
  <nav class="tabbar" aria-label="${esc(t("app"))}">${tabs.map(([k, i, l, on]) => `<button class="${on() ? "on" : ""}"${on() ? ' aria-current="page"' : ""} data-act="tab" data-v="${k}">${ic(i)}<span>${esc(t(l))}</span></button>`).join("")}</nav>
  ${sheetHTML()}${S.lb ? lightboxHTML() : ""}`;
  // หน้าเหมือนเดิมทุกตัวอักษร = ไม่วาดใหม่ (กันภาพ/แอนิเมชันกะพริบตอนเปิดแอปที่ render ซ้ำหลายรอบ)
  ehsMiniKick();
  if (root.__h === html && !root.__dirty) return;
  const first = !root.__h; root.__h = html; root.__dirty = false;
  if (first || !morphInto(root, html)) root.innerHTML = html;
  if (S.tab === "photos") hydrateThumbs(); if (S.lb) hydrateLightbox();
}
function sheetHTML() {
  if (!S.sheet) return "";
  const sh = S.sheet, bg = c => `<div class="sheet-bg" data-act="sheetclose"><div class="sheet" data-stop>${c}</div></div>`;
  if (sh === "lang") return bg(LANGS.map(l => `<button class="lang ${l.id === S.lang ? "sel" : ""}" data-act="setlang" data-v="${l.id}">${langLbl(l)}${l.id === S.lang ? ic("check") : ""}</button>`).join(""));
  if (sh === "profile" && S.user) return bg(`<div class="pro"><div class="avatar big">${esc(S.user.name.charAt(0).toUpperCase())}</div><div><b>${esc(S.user.name)}</b><small>${esc(S.user.code)} · ${esc(t(S.user.role === "admin" ? "roleAdmin" : "roleStaff"))}</small></div></div>
    <div class="lbl">${esc(t("themeT"))}</div><div class="segc">${[["auto", "themeAuto"], ["light", "themeLight"], ["dark", "themeDark"]].map(([k, l]) => `<button class="${S.theme === k ? "on" : ""}" data-act="settheme" data-v="${k}">${esc(t(l))}</button>`).join("")}</div>
    <div class="lbl">${esc(t("langT"))}</div><div class="segc">${LANGS.map(l => `<button class="${S.lang === l.id ? "on" : ""}" data-act="setlang" data-v="${l.id}">${langLbl(l)}</button>`).join("")}</div>
    <div class="lbl">${esc(t("emailLbl"))}</div><div class="rowin"><input type="email" data-bind="f.myemail" placeholder="name@gmail.com" value="${esc(S.f.myemail != null ? S.f.myemail : (S.user.email || ""))}"><button class="cta sm" data-act="setmail">${esc(t("save"))}</button></div><small class="hint">${esc(t("emailHint"))}</small>${S.err ? `<p class="errTxt">${esc(S.err)}</p>` : ""}${S.note ? `<p class="okTxt">${esc(S.note)}</p>` : ""}
    <div class="lbl">${esc(t("notifT"))}</div>${B.pushSupported() ? (S.pOn ? `<p class="okTxt">✔ ${esc(t("notifOn"))}</p><div class="rowin"><button class="cta sm" data-act="pushtest">${esc(t("notifTest"))}</button><button class="cta sm" data-act="pushoff">${esc(t("notifOff"))}</button></div>` : `<button class="cta sm" data-act="pushon">${esc(t("notifEnable"))}</button>`) : `<small class="hint">${esc(t("notifNo"))}</small>`}
    ${S.user.role === "admin" ? pwHTML() : ""}
    <button class="cta bad" data-act="logout">${ic("x")}${esc(t("logout"))}</button>`);
  if (sh === "user" && S.us) { const u = S.us; return bg(`<div class="pro"><div class="avatar big">${esc(u.name.charAt(0).toUpperCase())}</div><div><b>${esc(u.name)}</b><small>${esc(u.code)} · ${esc(t(u.role === "admin" ? "roleAdmin" : "roleStaff"))} · ${esc(t({ pending: "sPending", active: "sActive", disabled: "sDisabled" }[u.status]))}</small></div></div>
    ${u.code === (S.user && S.user.code) ? `<p class="hint">${esc(t("selfNote"))}</p>` : `<div class="actgrid">${u.status !== "active" ? `<button class="ok" data-act="uset" data-s="active">${esc(t("approve"))}</button>` : `<button class="warn" data-act="uset" data-s="disabled">${esc(t("disable"))}</button>`}
    ${u.role === "admin" ? `<button data-act="uset" data-r="staff">${esc(t("makeStaff"))}</button>` : `<button data-act="uset" data-r="admin">${esc(t("makeAdmin"))}</button>`}</div>
    <button class="cta bad" data-act="udel">${esc(t("delUser"))}</button>`}<div class="lbl">${esc(t("emailLbl"))}</div><div class="rowin"><input type="email" data-bind="f.uemail" placeholder="name@gmail.com" value="${esc(S.f.uemail != null ? S.f.uemail : (u.email || ""))}"><button class="cta sm" data-act="uset" data-em="1">${esc(t("save"))}</button></div><div class="lbl">${esc(t("resetPwd"))}</div><div class="rowin"><input type="password" data-bind="f.newpwd" placeholder="${esc(t("newPwd"))}" value="${esc(S.f.newpwd || "")}"><button class="cta sm" data-act="uset" data-pw="1">${esc(t("save"))}</button></div>${S.err ? `<p class="errTxt">${esc(S.err)}</p>` : ""}`); }
  if (sh === "ehs" && isAdmin()) return bg(ehsHTML());
  if (sh === "adduser") return bg(`<h3>${esc(t("addUser"))}</h3>${field("f.code", t("code"), "text", t("codePh"))}${field("f.name", t("fullName"), "text")}${field("f.pwd", t("pwd"), "password")}${S.err ? `<p class="errTxt">${esc(S.err)}</p>` : ""}<div class="row"><button class="ghost" data-act="sheetclose">${esc(t("cancel"))}</button><button class="cta" data-act="newuser">${esc(t("save"))}</button></div>`);
  return "";
}
function pwHTML() {
  const msg = `${S.pwErr ? `<p class="errTxt">${esc(S.pwErr)}</p>` : ""}${S.pwOk ? `<p class="okTxt">${esc(S.pwOk)}</p>` : ""}`;
  if (!S.pw) return `${msg}<div class="lbl">${esc(t("secT"))}</div><div class="rowin"><button class="cta sm" data-act="pwopen" data-v="pw">${esc(t("pwT"))}</button><button class="cta sm" data-act="pwopen" data-v="code">${esc(t("codeT"))}</button></div>`;
  const f = (k, l) => `<label class="lbl">${esc(t(l))}</label><input class="inp" type="password" data-bind="f.${k}" value="${esc(S.f[k] || "")}" autocomplete="${k === "cur" ? "current-password" : "new-password"}">`;
  return `<div class="lbl"><b>${esc(t(S.pw === "pw" ? "pwT" : "codeT"))}</b></div>${f("cur", "curPwd")}${f("nw", S.pw === "pw" ? "newPwd" : "newCode")}${f("nw2", "pwd2")}<small class="hint">${esc(t(S.pw === "pw" ? "pwHint" : "codeHint"))}</small>${msg}<div class="rowin"><button class="ghost" data-act="pwopen" data-v="">${esc(t("cancel"))}</button><button class="cta sm" data-act="pwsave">${esc(t("save"))}</button></div>`;
}
const field = (path, label, type, ph, ac) => `<label class="lbl">${esc(label)}</label><input class="inp" type="${type}" data-bind="${path}" ${ac ? `name="${ac}"` : ""} placeholder="${esc(ph || "")}" value="${esc(getPath(S, path) || "")}" autocomplete="${ac || "off"}" autocapitalize="off">`;

// ---------- ล็อกอิน / สมัคร ----------
const langLbl = l => l.id === "th" ? l.name : `<span class="lngw lngw-${l.id}" role="img" aria-label="${l.name}"></span>`;
function authHTML() {
  const sv = S.authView, demo = B.mode === "demo";
  const head = `<div class="authtop"><button class="authbtn" data-act="sheet" data-v="lang" aria-label="${esc(t("langT"))}">${ic("globe")}</button><button class="authbtn" data-act="themetog" aria-label="${esc(t("themeT"))}">${ic(themeNow() === "dark" ? "moon" : "sun")}</button></div>`;
  if (sv === "pending") return `${head}<div class="auth"><div class="okc warn">${ic("clock")}</div><h2>${esc(t("pendTitle"))}</h2><p class="sub2">${esc(S.f.adminDone ? t("signedAdmin") : t("pendMsg"))}</p><button class="cta" data-act="authview" data-v="login">${esc(t("login"))}</button></div>`;
  const su = sv === "signup";
  return `${head}<div class="auth"><h1><span class="tt">${esc(t("app"))}</span><svg class="uw" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 5q12.5 -8 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0" fill="none" stroke="#5B9BE8" stroke-width="2.4" stroke-linecap="round"/></svg></h1><p class="sub2">${esc(su ? t("signup") : t("login"))}</p>
  <form class="card" action="#" autocomplete="on" novalidate>${field("f.code", t("code"), "text", t("codePh"), "username")}${su ? field("f.name", t("fullName"), "text", "", "name") : ""}
  <label class="lbl">${esc(t("pwd"))}</label><div class="pw"><input class="inp" type="${S.f.show ? "text" : "password"}" data-bind="f.pwd" value="${esc(S.f.pwd || "")}" name="password" autocomplete="${su ? "new-password" : "current-password"}"><button type="button" data-act="showpw">${esc(t("showPwd"))}</button></div>
  ${su ? `<label class="lbl">${esc(t("pwd2"))}</label><input class="inp" type="password" data-bind="f.pwd2" value="${esc(S.f.pwd2 || "")}" autocomplete="new-password">${field("f.adminCode", t("adminCode"), "password")}` : ""}
  ${S.err ? `<p class="errTxt">${esc(S.err)}</p>` : ""}
  <button type="submit" class="cta" data-act="${su ? "dosignup" : "dologin"}" ${S.busy ? "disabled" : ""}>${esc(S.busy ? t("wait") : su ? t("signup") : t("login"))}</button></form>
  <button class="link" data-act="authview" data-v="${su ? "login" : "signup"}">${esc(su ? t("haveAcc") : t("noAcc"))}</button>
  ${demo ? `<div class="demo">${esc(t("demo"))}<br><b>${esc(t("demoAcc"))}</b>: ${B.hints.map(h => `<span class="mono">${esc(h[0])} / ${esc(h[1])}</span>`).join(" · ")}<br><small>${esc(t("adminCode"))}: <span class="mono">${esc(B.adminCode)}</span></small></div>` : ""}</div>`;
}
function getPath(o, p) { return p.split(".").reduce((a, k) => a == null ? a : a[k], o); }
function setPath(o, p, v) { const ks = p.split("."), last = ks.pop(); const tgt = ks.reduce((a, k) => a[k], o); tgt[last] = v; }

// ---------- หน้าหลัก ----------
function ring(n, total) { const r = 34, c = 2 * Math.PI * r, f = Math.min(1, n / total); return `<svg class="ring" viewBox="0 0 80 80"><circle cx="40" cy="40" r="${r}" class="rb"/><circle cx="40" cy="40" r="${r}" class="rf" style="stroke-dasharray:${(c * f).toFixed(1)} ${c.toFixed(1)}"/><text x="40" y="46" text-anchor="middle">${n}/${total}</text></svg>`; }
function areaBar() { const A = activeAreas(); if (A.length < 2) return ""; return `<div class="fchips areas">${A.map(a => `<button class="fchip ${a.id === S.areaId ? "on" : ""}" data-act="area" data-v="${esc(a.id)}">${esc(L(a.name))}</button>`).join("")}</div>`; }
function homeHTML() {
  const sh = shiftNow(), a = curArea(), R = repsOfArea(), mine = R.filter(r => r.ts >= sh.start && r.ts < sh.end), last = R[0], tg = a.target || C.TARGET_PER_SHIFT;
  return `<section class="hero"><div class="hero-l"><div class="eyebrow">${esc(t("shift"))}${esc(t(sh.id))} · ${fmtT(sh.start)}–${fmtT(sh.end)}</div><h1>${esc(t("hello"))} ${esc(S.user.name.split(" ")[0])}</h1><div class="sub">${esc(t("shiftDone"))}</div><div class="chips">${chipsHTML()}</div></div>${ring(mine.length, tg)}</section>
  <section class="card"><label class="lbl">${ic("map-pin")}${esc(t("chooseArea"))}</label><div class="arealist">${activeAreas().map(x => `<button class="area ${x.id === a.id ? "sel" : ""}" data-act="area" data-v="${esc(x.id)}">${ic("waves")}<div><b>${esc(L(x.name))}</b><small>${visItems(x).length} · ${photoItems(x).filter(i => !i.hidden).length} ${ic("camera", "s")}</small></div>${x.id === a.id ? ic("circle-check", "ok") : ""}</button>`).join("")}</div>
    <button class="cta" data-act="start">${esc(t("start"))}${ic("arrow-right")}</button></section>
  <section class="card slim"><div class="kv"><span>${ic("clock")}${esc(t("lastRep"))}</span><b>${last ? `${fmtDT(last.ts)} · ${ago(last.ts)} ${esc(t("ago"))}` : esc(t("none"))}</b></div></section>
  ${B.mode === "demo" ? `<div class="demo">${esc(t("demo"))} <button data-act="reset">${esc(t("reset"))}</button></div>` : ""}`;
}

// ---------- แดชบอร์ด ----------
function dashHTML() {
  const a = curArea(), R = repsOfArea(), now = Date.now(), r7 = R.filter(r => r.ts >= now - 7 * 864e5), sh = shiftNow(), mine = R.filter(r => r.ts >= sh.start && r.ts < sh.end), tg = a.target || C.TARGET_PER_SHIFT, pit = photoItems(a);
  const bad7 = r7.filter(r => badItems(r).length), full7 = r7.length ? Math.round(100 * r7.filter(r => pit.every(i => r.tid && r.tid[i.p])).length / r7.length) : 0;
  const last = R[0], lastAge = last ? (now - last.ts) / 36e5 : 99, lcls = lastAge < 8 ? "ok" : lastAge < 14 ? "warn" : "bad";
  const kp = (ico, label, val, sub, cls) => `<div class="kpi ${cls || ""}"><div class="kh">${ic(ico)}<span>${esc(label)}</span></div><div class="kv2">${val}</div><div class="ks">${sub || ""}</div></div>`;
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i); days.push(d.getTime()); }
  const perDay = tg * 2, cnt = days.map(s => R.filter(r => r.ts >= s && r.ts < s + 864e5).length), wk = new Intl.DateTimeFormat(LOCALE[S.lang], { weekday: "short" });
  const bars = days.map((s, i) => { const h = Math.min(100, cnt[i] / perDay * 100), c = cnt[i] >= perDay ? "ok" : cnt[i] >= perDay - 1 ? "warn" : "bad"; return `<div class="bar"><div class="bv">${cnt[i]}</div><div class="bt"><div class="bf ${c}" style="height:${h}%"></div></div><div class="bl">${esc(wk.format(new Date(s)))}<small>${fmtD(s)}</small></div></div>`; }).join("");
  const tiles = visItems(a).map(it => { const v = last && last.a[it.k], bad = isBadV(it, v); return `<div class="tile ${!last ? "" : bad ? "bad" : "ok"}">${ic(it.ic || "circle-check")}<b>${esc(L(it.t))}</b><span>${!last ? "–" : esc(optLabel(it, v))}</span></div>`; }).join("");
  const ev = []; r7.forEach(r => badItems(r).forEach(it => ev.push({ r, it }))); ev.sort((x, y) => y.r.ts - x.r.ts);
  const evHTML = ev.length ? ev.slice(0, 6).map(({ r, it }) => `<button class="ev" data-act="evphoto" data-id="${esc(r.id)}" data-k="${esc(it.k)}"><span class="dot bad"></span><div><b>${esc(L(it.t))}</b> · ${esc(optLabel(it, r.a[it.k]))}<small>${fmtDT(r.ts)} · ${esc(r.emp.split(" ").slice(1).join(" "))}</small></div>${ic("chevron-right")}</button>`).join("") : `<div class="empty">${ic("circle-check", "big ok")}<span>${esc(t("noAlerts"))}</span></div>`;
  const fl = r7.filter(r => r.flags && r.flags.length).slice(0, 4);
  return `<h2 class="vt">${esc(t("dashTitle"))}</h2>${areaBar()}${S.loadErr ? errBox() : ""}
  <div class="kpis">${kp("clipboard-check", t("kReports"), `${mine.length}<small>/${tg}</small>`, `${esc(t("shift"))}${esc(t(sh.id))}`, mine.length >= tg ? "ok" : "")}
  ${kp("triangle-alert", t("kBad"), String(bad7.length), `${ev.length} ${esc(t("problems"))}`, bad7.length ? "bad" : "ok")}
  ${kp("clock", t("kLast"), last ? ago(last.ts) : "–", last ? fmtDT(last.ts) : "", lcls)}
  ${kp("camera", t("kPhoto"), `${full7}<small>%</small>`, `${r7.length} ${esc(t("kReports"))}`, full7 === 100 ? "ok" : "warn")}</div>
  <section class="card"><h3>${esc(t("plant"))}</h3><div class="tiles">${tiles}</div></section>
  <section class="card"><h3>${esc(t("last7"))}</h3><div class="bars">${bars}</div></section>
  <section class="card"><h3>${esc(t("alerts"))}</h3>${evHTML}</section>
  ${fl.length ? `<section class="card"><h3>${esc(t("flagsT"))}</h3>${fl.map(r => `<div class="flag">${ic("triangle-alert")}<div><b>${fmtDT(r.ts)}</b> · ${esc(r.emp.split(" ")[0])}<small>${esc(r.flags.join(" · "))}</small></div></div>`).join("")}</section>` : ""}`;
}
const errBox = () => `<div class="errbox">${esc(t("loadErr"))}<button data-act="reload">${esc(t("retry"))}</button></div>`;

// ---------- รูปภาพ ----------
function filtered() {
  const F = S.F, q = F.text.trim().toLowerCase();
  return repsOfArea().filter(r => {
    if (F.bad && !badItems(r).length) return false;
    if (F.date) { const d = new Date(r.ts); if (`${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}` !== F.date) return false; }
    if (F.code !== "all" && !(r.tid && r.tid[F.code])) return false;
    if (q) { const a = curArea(), hay = [r.emp, fmtDT(r.ts), fmtD(r.ts), ...a.items.map(i => Object.values(i.t).join(" ")), ...badItems(r).map(() => "bad")].join(" ").toLowerCase(); if (!q.split(/\s+/).every(w => hay.includes(w))) return false; }
    return true;
  });
}
function photosHTML() {
  const F = S.F, a = curArea(), list = filtered(), per = F.code === "all" ? 8 : 24, shown = list.slice(0, per * F.page), pit = photoItems(a);
  const chips = [["all", t("all")], ...pit.map(i => [i.p, L(i.t)])].map(([k, l]) => `<button class="fchip ${F.code === k ? "on" : ""}" data-act="fcode" data-v="${esc(k)}">${esc(l)}</button>`).join("");
  let body = "";
  if (!S.reports && !S.loadErr) body = ldg("loading");
  else if (S.loadErr && !S.reports) body = errBox();
  else if (!shown.length) body = `<div class="empty">${ic("image-off", "big")}<span>${esc(t("noData"))}</span></div>`;
  else if (F.code === "all") body = shown.map(r => { const nb = badItems(r).length; return `<article class="rep"><div class="rh"><div><b>${fmtDT(r.ts)}</b><small>${esc(r.emp)}</small></div><span class="badge ${nb ? "bad" : "ok"}">${nb ? `${nb} ${esc(t("problems"))}` : esc(t("ok"))}</span></div>
    <div class="strip">${pit.map(it => `<button class="th ${isBadV(it, r.a[it.k]) ? "bad" : ""}" data-act="open" data-id="${esc(r.id)}" data-p="${esc(it.p)}">${r.tid && r.tid[it.p] ? `<img data-ref="${esc(r.tid[it.p])}" alt="" decoding="async">` : ic("image-off")}<i>${esc(L(it.t))}</i></button>`).join("")}</div></article>`; }).join("");
  else { const it = pit.find(i => i.p === F.code); body = `<div class="grid">${shown.map(r => `<button class="th sq ${it && isBadV(it, r.a[it.k]) ? "bad" : ""}" data-act="open" data-id="${esc(r.id)}" data-p="${esc(F.code)}"><img data-ref="${esc(r.tid[F.code])}" alt="" decoding="async"><i>${fmtDT(r.ts)}</i></button>`).join("")}</div>`; }
  return `<h2 class="vt">${esc(t("photosTitle"))}</h2>${areaBar()}
  <div class="searchbar">${ic("search")}<input id="q" type="search" placeholder="${esc(t("searchPh"))}" value="${esc(F.text)}" data-act="ftext"><label class="datebtn">${ic("calendar")}<input id="dt" type="date" value="${esc(F.date)}" data-act="fdate"></label></div>
  <div class="fchips">${chips}</div>
  <label class="toggle"><input type="checkbox" data-act="fbad" ${F.bad ? "checked" : ""}><span class="sw"></span>${esc(t("onlyBad"))}<em>${list.length}</em></label>
  ${body}${shown.length < list.length ? `<button class="more" data-act="more">+</button>` : ""}`;
}
async function hydrateThumbs() {
  const byRef = {}; document.querySelectorAll("img[data-ref]").forEach(e => { (byRef[e.dataset.ref] = byRef[e.dataset.ref] || []).push(e); });
  const q = Object.keys(byRef), apply = m => Object.keys(m).forEach(r => (byRef[r] || []).forEach(e => { if (e.isConnected && m[r]) { e.src = m[r]; e.classList.add("in"); } }));
  // 1) รูปที่อยู่ในเครื่องแล้ว (หน่วยความจำ/IndexedDB) ขึ้นทันทีในรอบเดียว  2) ที่เหลือโหลดจากเซิร์ฟเวอร์ ชุดละ 6 รูป 3 สายพร้อมกัน
  try { const m0 = {}; await Promise.all(q.map(async r => { const v = B.peek && (B.peek(r, "t") || (await B.cachedImg(r, "t"))); if (v) m0[r] = v; })); apply(m0); } catch (e) {}
  const todo = q.filter(r => !(B.peek && B.peek(r, "t")));
  const worker = async () => { while (todo.length) { const part = todo.splice(0, 6); try { apply(await B.imgs(part, "t")); } catch (e) {} } };
  await Promise.all([worker(), worker(), worker()]);
  prefetchMed();
}
let pfBusy = false;
async function prefetchMed() {
  if (pfBusy || S.tab !== "photos") return; pfBusy = true;
  try { const q = lbList().slice(0, 10).map(x => x.r.fid[x.it.p] || x.r.tid[x.it.p]).filter(Boolean); const w = async () => { while (q.length && S.tab === "photos") { try { await B.imgs([q.shift()], "m"); } catch (e) {} } }; await Promise.all([w(), w()]); } finally { pfBusy = false; }
}
function lbList() { const a = curArea(), pit = photoItems(a), out = []; filtered().forEach(r => { (S.F.code === "all" ? pit : pit.filter(i => i.p === S.F.code)).forEach(it => { if (r.tid && r.tid[it.p]) out.push({ r, it }); }); }); return out; }
function lightboxHTML() {
  const Ls = lbList(), i = Math.max(0, Ls.findIndex(x => x.r.id === S.lb.id && x.it.p === S.lb.p)); if (!Ls.length) return ""; S.lb.i = i;
  const { r, it } = Ls[i], bad = isBadV(it, r.a[it.k]);
  return `<div class="lb" data-act="lbclose"><div class="lbc" data-stop><button class="x" data-act="lbclose">${ic("x")}</button><div class="lbimg"><img id="lbimg" alt=""><div class="spin" id="lbspin"></div></div>
    <div class="lbm"><span class="badge ${bad ? "bad" : "ok"}">${esc(optLabel(it, r.a[it.k]))}</span><b>${esc(L(it.t))}</b><div>${fmtDT(r.ts)} · ${esc(r.emp)}</div>${r.flags && r.flags.length ? `<small class="fl">${esc(r.flags.join(" · "))}</small>` : ""}</div>
    <div class="lbn"><button data-act="lbprev" ${i === 0 ? "disabled" : ""}>${ic("chevron-left")}</button><span>${i + 1} / ${Ls.length}</span><button data-act="lbnext" ${i === Ls.length - 1 ? "disabled" : ""}>${ic("chevron-right")}</button></div></div></div>`;
}
async function hydrateLightbox() {
  const Ls = lbList(), i0 = S.lb.i, it = Ls[i0]; if (!it || !$("lbimg")) return;
  const refOf = x => x.r.fid[x.it.p] || x.r.tid[x.it.p], ref = refOf(it), img = $("lbimg");
  const pk = B.peek && (B.peek(ref, "m") || B.peek(ref, "t")); if (pk) { img.src = pk; img.classList.toggle("blur", !B.peek(ref, "m")); }
  try { const m = await B.imgs([ref], "m"); if (S.lb && S.lb.i === i0 && $("lbimg") === img) { img.src = m[ref] || img.src; img.classList.remove("blur"); const s = $("lbspin"); if (s) s.remove(); } } catch (e) {}
  [Ls[i0 + 1], Ls[i0 - 1], Ls[i0 + 2], Ls[i0 + 3]].forEach(x => { if (x) B.imgs([refOf(x)], "m").catch(() => {}); });
}
function lbMove(d) { const Ls = lbList(), n = S.lb.i + d; if (n < 0 || n >= Ls.length) return; S.lb = { id: Ls[n].r.id, p: Ls[n].it.p, i: n }; render(); }

// ---------- แอดมิน ----------
function adminHTML() {
  const U = S.adm.users, pend = (U || []).filter(u => u.status === "pending"), rest = (U || []).filter(u => u.status !== "pending");
  const urow = u => `<button class="urow" data-act="user" data-code="${esc(u.code)}"><span class="avatar">${esc(u.name.charAt(0).toUpperCase())}</span><div><b>${esc(u.name)}</b><small>${esc(u.code)} · ${esc(t(u.role === "admin" ? "roleAdmin" : "roleStaff"))}</small></div><span class="badge ${u.status === "active" ? "ok" : u.status === "pending" ? "warn" : "bad"}">${esc(t({ pending: "sPending", active: "sActive", disabled: "sDisabled" }[u.status]))}</span></button>`;
  return `<h2 class="vt">${esc(t("tabAdmin"))}</h2>${S.adm.err ? `<div class="errbox">${esc(S.adm.err)}<button data-act="admreload">${esc(t("retry"))}</button></div>` : ""}
  ${pend.length ? `<section class="card"><h3>${esc(t("pendingT"))} (${pend.length})</h3>${pend.map(u => `<div class="urow2"><div><b>${esc(u.name)}</b><small>${esc(u.code)}</small></div><button class="pill ok" data-act="quick" data-code="${esc(u.code)}" data-s="active">${esc(t("approve"))}</button><button class="pill bad" data-act="quick" data-code="${esc(u.code)}" data-s="disabled">${esc(t("reject"))}</button></div>`).join("")}</section>` : ""}
  <section class="card"><div class="sech"><h3>${esc(t("usersT"))}</h3><button class="pill" data-act="addusersheet">${ic("user")}${esc(t("addUser"))}</button></div>${U ? (rest.length ? rest.map(urow).join("") : `<div class="empty">${esc(t("noUsers"))}</div>`) : ldg("loading")}</section>
  <section class="card"><div class="sech"><h3>${esc(t("areasT"))}</h3><button class="pill" data-act="newarea">${ic("waves")}${esc(t("addArea"))}</button></div>${S.areas.map(a => `<button class="urow" data-act="editarea" data-id="${esc(a.id)}"><span class="qi sm">${ic("waves")}</span><div><b>${esc(L(a.name))}</b><small>${visItems(a).length} · ${a.builtin ? esc(t("locked")) : (a.active === false ? esc(t("off")) : esc(t("on")))}</small></div>${ic("chevron-right")}</button>`).join("")}</section>
  ${S.ed ? areaEditorHTML() : ""}`;
}
function areaEditorHTML() {
  const e = S.ed, locked = e.builtin;
  const names = [["th", "nm"], ["my", "nmMy"], ["zh", "nmZh"]];
  return `<div class="sheet-bg"><div class="sheet tall" data-stop><h3>${esc(e.isNew ? t("addArea") : t("editArea"))}</h3>
  ${locked ? `<p class="hint">${ic("circle-alert", "s")}${esc(t("locked"))}</p>` : names.map(([l, k]) => `<label class="lbl">${esc(t(k))}</label><input class="inp" data-bind="ed.name.${l}" value="${esc(e.name[l] || "")}">`).join("")}
  <label class="lbl">${esc(t("targetPer"))}</label><input class="inp" type="number" min="1" max="12" data-bind="ed.target" value="${esc(e.target || 2)}">
  <h3 style="margin-top:14px">${esc(t("itemsT"))}</h3>
  ${e.items.map((it, i) => `<div class="itm ${it.hidden ? "off" : ""}"><div class="ith">${ic(it.ic || "circle-check")}<b>${esc(L(it.t) || "…")}</b>${locked ? "" : `<button class="pill" data-act="edhide" data-i="${i}">${esc(it.hidden ? t("showItem") : t("hideItem"))}</button>`}</div>
    ${locked || it.k.charAt(0) !== "I" ? `` : `${names.map(([l, k]) => `<input class="inp sm" placeholder="${esc(t("itemName"))} (${l})" data-bind="ed.items.${i}.t.${l}" value="${esc(it.t[l] || "")}">`).join("")}<label class="toggle sm"><input type="checkbox" data-act="edphoto" data-i="${i}" ${it.p ? "checked" : ""} ${it.fixedPhoto ? "disabled" : ""}><span class="sw"></span>${esc(t("needPhoto"))}</label>`}</div>`).join("")}
  ${locked ? "" : `<button class="pill add" data-act="eddditem">${ic("check")}${esc(t("addItem"))}</button>`}
  ${locked ? "" : `<label class="toggle"><input type="checkbox" data-act="edactive" ${e.active !== false ? "checked" : ""}><span class="sw"></span>${esc(t("on"))}</label>`}
  ${S.err ? `<p class="errTxt">${esc(S.err)}</p>` : ""}<div class="row"><button class="ghost" data-act="edcancel">${esc(t("cancel"))}</button><button class="cta" data-act="edsave">${esc(t("save"))}</button></div></div></div>`;
}
function newItem(e) { const n = e.items.length + 1; return { k: "I" + n, p: "P" + n, ic: "circle-check", t: { th: "", my: "", zh: "" }, sub: { th: "", my: "", zh: "" }, v: window.BIN_V.slice(), l: clean(window.BIN_L) }; }
const clean = o => JSON.parse(JSON.stringify(o));

// ---------- ตรวจ (wizard) ----------
function startWizard() {
  const a = curArea(); S.W = { area: a, items: visItems(a), i: 0, ans: {}, photos: {}, thumbs: {}, meta: {}, note: "", phase: "step", id: window.uid(), startedAt: Date.now(), busy: false, camErr: false, confirmLeave: false };
  render(); if (S.W.items.some(i => i.p)) openCam();
}
const camGet = v => navigator.mediaDevices.getUserMedia({ video: { ...v, width: { ideal: 1920 } }, audio: false });
const camCapsOf = s => { const tr = s && s.getVideoTracks()[0]; return tr && tr.getCapabilities ? tr.getCapabilities() : {}; };
const camStop = s => s.getTracks().forEach(x => x.stop());
const pause = ms => new Promise(r => setTimeout(r, ms));
// มือถือ Android หลายเลนส์บางรุ่นให้เลนส์ที่โฟกัสไม่ได้เป็นค่าเริ่มต้น → ลองเลนส์หลังตัวอื่นที่โฟกัสต่อเนื่องได้ แล้วจำไว้
async function camStream() {
  const back = { facingMode: { ideal: "environment" } }, saved = ls.get("camId"), hasAF = s => (camCapsOf(s).focusMode || []).includes("continuous");
  if (saved) { try { return await camGet({ deviceId: { exact: saved } }); } catch (e) { ls.set("camId", ""); } }
  let s = await camGet(back);
  if (!/Android/i.test(navigator.userAgent) || S.lensTried) return s;
  const keep = x => { try { ls.set("camId", x.getVideoTracks()[0].getSettings().deviceId || ""); } catch (e) {} return x; };   // ค้นเลนส์ครั้งเดียวต่อเครื่อง
  S.lensTried = true; await pause(400); if (hasAF(s)) return keep(s);
  let others = [];
  try { const cur = s.getVideoTracks()[0].getSettings().deviceId; others = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput" && d.deviceId !== cur && /back|rear|environment/i.test(d.label)); } catch (e) {}
  if (!others.length) return keep(s);
  for (const d of others) { camStop(s); try { s = await camGet({ deviceId: { exact: d.deviceId } }); await pause(400); if (hasAF(s)) { ls.set("camId", d.deviceId); return s; } } catch (e) {} }
  camStop(s); return keep(await camGet(back));
}
async function openCam() {
  if (S.stream || S.camOpening || !S.W) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { S.W.camErr = true; render(); return; }
  S.camOpening = true;
  try { const s = await camStream(); if (!S.W) camStop(s); else { S.stream = s; S.W.camErr = false; await camCaps(); render(); attachCam(); } }
  catch (e) { if (S.W) { S.W.camErr = true; render(); } }
  S.camOpening = false;
}
// ไฟฉาย (Android Chrome รองรับ; iOS Safari ไม่รองรับ → ใช้ปุ่ม "กล้องเครื่อง (แฟลช)" แทน) + โหมดกลางคืน (เร่งความสว่างซอฟต์แวร์ ทั้ง iPhone/Android)
// โฟกัส/แสง/สีให้กล้องปรับต่อเนื่องเอง — ไม่บังคับชดเชยแสง (ของเดิมดันเป็นบวกจนสว่างเกิน)
async function camTune(tr) {
  const c = tr.getCapabilities ? tr.getCapabilities() : {}, adv = [];
  ["focusMode", "exposureMode", "whiteBalanceMode"].forEach(k => { if ((c[k] || []).includes("continuous")) adv.push({ [k]: "continuous" }); });
  const x = c.exposureCompensation; if (x && x.min <= 0 && x.max >= 0) adv.push({ exposureCompensation: 0 });
  if (S.torch) adv.push({ torch: true });
  if (adv.length) await tr.applyConstraints({ advanced: adv });
}
async function camCaps() {
  const tr = S.stream && S.stream.getVideoTracks()[0]; S.torchOK = false; if (!tr) return;
  try { const c = camCapsOf(S.stream); S.torchOK = !!c.torch; S.tapOK = canTap(c); S.camInfo = "AF:" + ((c.focusMode || []).join("/") || "-") + " AE:" + ((c.exposureMode || []).join("/") || "-"); await camTune(tr); } catch (e) {}
}
async function restartCam() { closeCam(); await openCam(); }
// แตะภาพ = โฟกัส/วัดแสงใหม่ตรงจุดที่แตะ. เครื่องที่สั่งไม่ได้ (iPhone) ปล่อยให้กล้องโฟกัสเอง ห้ามปิดเปิดกล้องใหม่ (ภาพเด้งหาย)
// เปิดกล้องใหม่เฉพาะเมื่อสัญญาณกล้องตายจริง
const canTap = c => ["focusMode", "exposureMode"].some(k => (c[k] || []).includes("single-shot"));
async function refocus(el, ev) {
  const tr = S.stream && S.stream.getVideoTracks()[0], c = camCapsOf(S.stream), one = k => (c[k] || []).includes("single-shot");
  if (!tr || tr.readyState !== "live" || tr.muted) return restartCam();
  if (el.paused) el.play().catch(() => {});
  if (!canTap(c) || !el.videoWidth) return;
  const r = el.getBoundingClientRect(), k = Math.max(r.width / el.videoWidth, r.height / el.videoHeight), w = el.videoWidth * k, h = el.videoHeight * k, in01 = n => Math.min(1, Math.max(0, n));
  const adv = [{ pointsOfInterest: [{ x: in01((ev.clientX - r.left - (r.width - w) / 2) / w), y: in01((ev.clientY - r.top - (r.height - h) / 2) / h) }] }];
  if (one("focusMode")) adv.push({ focusMode: "single-shot" }); if (one("exposureMode")) adv.push({ exposureMode: "single-shot" }); if (S.torch) adv.push({ torch: true });
  const ring = document.createElement("i"); ring.className = "fring"; ring.style.left = (ev.clientX - r.left) + "px"; ring.style.top = (ev.clientY - r.top) + "px"; el.parentNode.appendChild(ring); setTimeout(() => ring.remove(), 900);
  try { await tr.applyConstraints({ advanced: adv }); } catch (e) {}
  clearTimeout(S.focusT); S.focusT = setTimeout(() => { if (tr.readyState === "live") camTune(tr).catch(() => {}); }, 3000);
}
async function setTorch(on) { const tr = S.stream && S.stream.getVideoTracks()[0]; if (!tr) return; try { await tr.applyConstraints({ advanced: [{ torch: !!on }] }); S.torch = !!on; } catch (e) { S.torch = false; S.torchOK = false; } }
const NIGHT_GAIN = 1.9;
function gainPixels(x, w, h) { const im = x.getImageData(0, 0, w, h), d = im.data, lut = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) lut[i] = 255 * Math.pow(i / 255, 1 / NIGHT_GAIN); for (let i = 0; i < d.length; i += 4) { d[i] = lut[d[i]]; d[i + 1] = lut[d[i + 1]]; d[i + 2] = lut[d[i + 2]]; } x.putImageData(im, 0, 0); }
// ใช้ <video> ตัวเดิมข้ามการ render (กดเลือกคำตอบแล้วภาพไม่กะพริบ/ไม่เริ่มใหม่)
function attachCam() { let v = $("cam"); if (!v || !S.stream) return; const old = S.vid; if (old && old !== v && old.srcObject === S.stream) { old.className = v.className; v.replaceWith(old); v = old; } else if (v.srcObject !== S.stream) v.srcObject = S.stream; S.vid = v; v.play().catch(() => {}); }
function closeCam() { clearTimeout(S.focusT); S.vid = null; if (S.stream) { camStop(S.stream); S.stream = null; } }
function wizardHTML() {
  const W = S.W, N = W.items.length;
  if (W.phase === "done") return `<div class="done"><div class="okc ${W.queued ? "warn" : ""}">${ic(W.queued ? "clock" : "check")}</div><h2>${esc(W.queued ? t("queued") : t("sentOk"))}</h2>${W.err ? `<p class="errTxt">${esc(W.err)}</p>` : ""}<button class="cta" data-act="finish">${esc(t("again"))}</button></div>`;
  const seg = `<div class="seg">${W.items.map((s, i) => `<i class="${(W.phase === "review" || i < W.i) ? "d" : i === W.i ? "c" : ""} ${isBadV(s, W.ans[s.k]) ? "b" : ""}"></i>`).join("")}</div>`;
  const dlg = W.confirmLeave ? `<div class="sheet-bg"><div class="sheet"><p>${esc(t("leaveAsk"))}</p><div class="row"><button class="ghost" data-act="leaveno">${esc(t("back"))}</button><button class="cta bad" data-act="leaveyes">${esc(t("close"))}</button></div></div></div>` : "";
  const head = dlg + `<header class="wh"><button class="iconbtn" data-act="leave" aria-label="${esc(t("close"))}">${ic("x")}</button><div class="wt">${W.phase === "review" ? esc(t("review")) : `${esc(t("step"))} ${W.i + 1} ${esc(t("of"))} ${N}`}</div><div class="chips">${chipsHTML()}</div></header>${seg}`;
  if (W.phase === "review") {
    const nb = W.items.filter(s => isBadV(s, W.ans[s.k])).length;
    return `${head}<main class="view wv"><div class="card">${nb ? `<div class="warnTxt">${ic("triangle-alert", "s")}${nb} ${esc(t("problems"))}</div>` : ""}<ul class="rv">${W.items.map(s => `<li class="${isBadV(s, W.ans[s.k]) ? "bad" : ""}"><span>${ic(s.ic || "circle-check")}${esc(L(s.t))}</span><b>${esc(optLabel(s, W.ans[s.k]))}${s.p ? ic("camera", "s") : ""}</b></li>`).join("")}</ul>
    <label class="lbl">${esc(t("note"))}</label><textarea id="note" rows="3" placeholder="${esc(t("notePh"))}">${esc(W.note)}</textarea></div></main>
    <footer class="wf"><button class="ghost" data-act="rback">${ic("chevron-left")}${esc(t("back"))}</button><button class="cta" data-act="send" ${W.busy ? "disabled" : ""}>${esc(W.busy ? t("sending") : t("send"))}</button></footer>`;
  }
  const st = W.items[W.i], has = st.p && W.photos[st.p], ok = !!W.ans[st.k] && (!st.p || has), sub = L(st.sub);
  const opts = st.v.map((v, k) => `<button class="opt ${W.ans[st.k] === v ? "sel" : ""} ${k > 0 ? "isbad" : ""}" data-act="ans" data-v="${k}"><span class="rd"></span>${esc(L(st.l[k]))}${k > 0 ? ic("triangle-alert", "s") : ""}</button>`).join("");
  let cam = "";
  if (st.p) cam = `<div class="cam ${has ? "has" : ""}">${has ? `<img src="${W.photos[st.p]}" alt="">` : (W.camErr ? `<div class="camerr">${ic("camera", "big")}<span>${esc(t("noCam"))}</span></div>` : `<video id="cam" class="${S.night ? "night" : ""}" data-act="focus" playsinline muted autoplay></video><div class="corners"></div><div class="camtools">${S.torchOK ? `<button class="ct ${S.torch ? "on" : ""}" data-act="torch" aria-label="${esc(t("torch"))}">${ic("zap")}</button>` : ""}<button class="ct ${S.night ? "on" : ""}" data-act="night" aria-label="${esc(t("night"))}">${ic("moon")}</button></div>`)}
    <div class="camact">${has ? `<button class="ghost light" data-act="retake">${ic("rotate-ccw")}${esc(t("retake"))}</button>` : (W.camErr ? (C.ALLOW_FILE_FALLBACK ? `<button class="shutter-t" data-act="file">${ic("camera")}${esc(t("pickPhoto"))}</button>` : `<button class="shutter-t" data-act="retrycam">${esc(t("retry"))}</button>`) : `<button class="shutter" data-act="snap" aria-label="${esc(t("snap"))}"></button>`)}</div></div>
    <p class="hint">${ic("camera", "s")}${esc(has ? "" : t("camHint") + (W.camErr || !S.tapOK ? "" : " · " + t("camTap")))}</p>${has ? "" : `<button class="ghost wide" data-act="native">${ic("zap")}${esc(t("nativeCam"))}</button>`}${W.nativeErr ? `<p class="errTxt">${esc(t(W.nativeErr === "bad" ? "nativeBad" : "nativeStale"))}</p>` : ""}<input type="file" id="file" accept="image/*" capture="environment" hidden>`;
  else cam = `<p class="hint">${esc(t("noPhotoStep"))}</p>`;
  return `${head}<main class="view wv"><div class="qh"><span class="qi">${ic(st.ic || "circle-check")}</span><div><h2>${esc(L(st.t))}</h2>${sub ? `<small>${esc(sub)}</small>` : ""}</div></div><div class="opts">${opts}</div>${cam}</main>
  <footer class="wf"><button class="ghost" data-act="wback" ${W.i === 0 ? "disabled" : ""}>${ic("chevron-left")}${esc(t("back"))}</button><button class="cta" data-act="wnext" ${ok ? "" : "disabled"}>${esc(W.i === N - 1 ? t("review") : t("next"))}${ic("chevron-right")}</button></footer>`;
}
function afterWizard() { attachCam(); const n = $("note"); if (n) n.oninput = () => { S.W.note = n.value; }; const f = $("file"); if (f) f.onchange = async () => { S.nativePick = false; const fl = f.files[0]; f.value = ""; if (!fl) return; if (!C.ALLOW_FILE_FALLBACK && (!fl.lastModified || Math.abs(Date.now() - fl.lastModified) > 180000)) { S.W.nativeErr = true; render(); return; } S.W.nativeErr = false; const bm = await createImageBitmap(fl, { imageOrientation: "from-image" }).catch(() => createImageBitmap(fl)).catch(() => null); if (!S.W) return; if (!bm) { S.W.nativeErr = "bad"; render(); return; } stampAndStore(bm, bm.width, bm.height, C.ALLOW_FILE_FALLBACK ? "file" : "live", "native"); }; }
function stampAndStore(src, sw, sh, source, via) {
  const W = S.W, st = W.items[W.i], w = Math.min(C.PHOTO.maxWidth, sw), h = Math.round(sh * w / sw), cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const x = cv.getContext("2d", { willReadFrequently: !!(S.night && !via) }); x.drawImage(src, 0, 0, w, h); if (S.night && !via) { try { gainPixels(x, w, h); } catch (e) {} }
  const now = new Date(), fs = Math.max(16, Math.round(w / 38)), lines = [`${p2(now.getDate())}/${p2(now.getMonth() + 1)}/${now.getFullYear()} ${p2(now.getHours())}:${p2(now.getMinutes())}:${p2(now.getSeconds())}  ${st.k}/${st.p}`, `${W.area.id} · ${S.user.code} ${S.user.name}`];
  x.font = `bold ${fs}px sans-serif`; x.textBaseline = "top"; const bh = lines.length * (fs + 6) + 12; x.fillStyle = "rgba(0,0,0,.62)"; x.fillRect(0, h - bh, w, bh); x.fillStyle = "#fff"; lines.forEach((l, i) => x.fillText(l, 12, h - bh + 7 + i * (fs + 6)));
  W.photos[st.p] = cv.toDataURL("image/jpeg", C.PHOTO.quality);
  const tw = 320, tc = document.createElement("canvas"); tc.width = tw; tc.height = Math.round(h * tw / w); tc.getContext("2d").drawImage(cv, 0, 0, tc.width, tc.height); W.thumbs[st.p] = tc.toDataURL("image/jpeg", 0.6);
  W.meta[st.p] = { t: now.toISOString(), src: source, via: via || "app", night: !!(S.night && !via), torch: !!S.torch, cam: via ? "native" : S.camInfo };
  render();
}
async function sendAll() {
  const W = S.W; W.busy = true; render();
  const payload = { clientId: W.id, area: W.area.id, startedAt: new Date(W.startedAt).toISOString(), deviceTime: new Date().toISOString(), answers: W.ans, photos: W.photos, thumbs: W.thumbs, photoMeta: W.meta, note: (W.note || "").trim(), ua: navigator.userAgent };
  let res; try { res = await B.submit(payload); } catch (e) { W.busy = false; W.err = errMsg(e.code); render(); return; }
  closeCam(); W.busy = false; W.phase = "done"; W.queued = !!res.queued; W.err = res.authIssue ? t("eAuth") : ""; S.loadedAt = 0; render(); load(true);
}

// ---------- เหตุการณ์ ----------
let tx = null;
const doAuth = async fn => { S.busy = true; S.err = ""; render(); try { await fn(); } catch (e) { S.err = errMsg(e.code); } S.busy = false; render(); };
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  // คอมพิวเตอร์: ช่องวันที่โปร่งใส คลิกตรงกลางเฉยๆ ปฏิทินไม่เปิดเอง ต้องสั่ง showPicker (ต้องอยู่ก่อนตัวกรอง input)
  if (el.id === "sdp" || el.id === "dt") { if (matchMedia("(pointer: fine)").matches) { try { el.showPicker(); if (el.id === "sdp") sdpByPicker = true; } catch (x) {} } return; }
  if (el.matches("input,select,textarea")) return;
  const a = el.dataset.act, v = el.dataset.v, W = S.W;
  switch (a) {
    case "sheet": S.sheet = v; S.err = ""; S.note = ""; S.f.myemail = null; S.pw = ""; S.pwErr = S.pwOk = ""; S.f.cur = S.f.nw = S.f.nw2 = ""; if (v === "profile") B.pushOn().then(o => { if (S.pOn !== o) { S.pOn = o; if (S.sheet === "profile") render(); } }); break;
    case "pushon": { try { await B.pushEnable(S.lang); S.pOn = true; S.err = ""; S.note = t("notifSaved"); } catch (x) { S.err = errMsg(x.code); S.note = ""; } break; }
    case "pushoff": { await B.pushDisable(); S.pOn = false; S.err = ""; S.note = ""; break; }
    case "pushtest": { try { const r = await B.pushTest(); S.err = ""; S.note = r.some(c => c === 201) ? t("notifSent") : t("notifFail"); } catch (x) { S.err = errMsg(x.code); S.note = ""; } break; }
    case "setmail": { try { const u = await B.setEmail((S.f.myemail != null ? S.f.myemail : (S.user.email || "")).trim()); S.user = { ...S.user, ...u }; S.f.myemail = u.email; S.err = ""; S.note = t("emailSaved"); } catch (x) { S.err = errMsg(x.code); S.note = ""; } break; }
    case "pwopen": S.pw = v; S.pwErr = S.pwOk = ""; S.f.cur = S.f.nw = S.f.nw2 = ""; break;
    case "pwsave": {
      const cur = S.f.cur || "", nw = S.f.nw || ""; S.pwOk = "";
      if (nw.length < 6) S.pwErr = t("eShort"); else if (nw !== (S.f.nw2 || "")) S.pwErr = t("pwNoMatch");
      else try { if (S.pw === "pw") await B.setPassword(cur, nw); else await B.setAdminCode(cur, nw); S.pwOk = t(S.pw === "pw" ? "pwSaved" : "codeSaved"); S.pwErr = ""; S.pw = ""; S.f.cur = S.f.nw = S.f.nw2 = ""; } catch (x) { S.pwErr = errMsg(x.code); }
      break; }
    case "sheetclose": if (el.classList.contains("sheet-bg") && e.target.closest("[data-stop]")) return; S.sheet = null; S.us = null; break;
    case "setlang": S.lang = v; ls.set("lang", v); S.sheet = null; break;
    case "themetog": S.theme = themeNow() === "dark" ? "light" : "dark"; ls.set("theme", S.theme); break;
    case "settheme": S.theme = v; ls.set("theme", v); break;
    case "authview": S.authView = v; S.err = ""; break;
    case "showpw": S.f.show = !S.f.show; break;
    case "dologin": { const { code, pwd } = S.f; if (!code || !pwd) { S.err = t("eFill"); break; } await doAuth(async () => { S.user = await B.login(code, pwd); S.f = {}; afterLogin(); }); return; }
    case "dosignup": { const f = S.f; if (!f.code || !f.name || !f.pwd) { S.err = t("eFill"); break; } if (f.pwd.length < 6) { S.err = t("eShort"); break; } if (f.pwd !== f.pwd2) { S.err = t("eMatch"); break; }
      await doAuth(async () => { const r = await B.signup(f.code, f.name, f.pwd, f.adminCode); S.f = { adminDone: r.status === "active" }; S.authView = "pending"; }); return; }
    case "logout": cmdReset(); S.sys.pool = []; S.sys.date = null; S.sys.data = null; S.sys.stale = false; await B.logout(); S.user = null; S.sheet = null; S.reports = null; S.authView = "login"; S.f = {}; break;
    case "cmdsec": S.cmd.sec = v; cmdEnter(); break;
    case "cmdfn": S.cmd.fn = v; S.cmd.err = S.cmd.ok = ""; if (v === "req") cmdItems(); break;
    case "ghopen": S.cmd.ghOpen = !S.cmd.ghOpen; S.cmd.ghMsg = ""; break;
    case "ghsave": ghSave(); return;
    case "cmdinfo": S.cmd.req.info[el.dataset.code] = !S.cmd.req.info[el.dataset.code]; break;
    case "cmdrefresh": S.cmd.err = S.cmd.ok = ""; cmdLoad(); return;
    case "oaffn": S.cmd.fnOa = v; S.cmd.err = S.cmd.ok = ""; break;
    case "oafcat": S.cmd.con.cat = v; S.cmd.con.cid = ""; break;
    case "oafmethod": S.cmd.bid.method = v; S.cmd.bid.cid = ""; break;
    case "oafunfile": { const p = S.cmd[S.cmd.fnOa]; if (el.dataset.k === "contract") p.contract = null; else p.files.splice(+el.dataset.i, 1); p.cid = ""; break; }
    case "paysup": S.cmd.pay.sup = v; S.cmd.pay.cid = ""; S.cmd.err = ""; break;
    case "payvat": S.cmd.pay.vat = v; S.cmd.pay.cid = ""; break;
    case "payunfile": if (el.dataset.k === "invoice") S.cmd.pay.invoice = null; else S.cmd.pay.files.splice(+el.dataset.i, 1); break;
    case "cmdunfile": cmdDraft(el.dataset.k).files.splice(+el.dataset.i, 1); break;
    case "cmdsend": { const k = S.cmd.sec; if (S.cmd.busy) return;
      if (k === "HLY" && S.cmd.fn === "pay") { paySend(); return; }
      if (k === "OA" && (S.cmd.fnOa === "bid" || S.cmd.fnOa === "con")) { oafSend(); return; }
      if (k === "HLY" && S.cmd.fn === "req") { const text = cmdReqText(), r = S.cmd.req; if (!text) { S.cmd.err = t("eFill"); break; } if (!confirm(text)) return; r.cid = r.cid || (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10)); const sel = (S.cmd.items || []).filter(x => String(r.q[x.code] || "").trim()), bad = !r.why.trim() && !sel.some(x => x.why) ? "cmdNeedWhy" : sel.some(x => !x.use) || new Set(sel.map(x => x.use)).size > 1 || new Set(sel.map(x => x.g === "chem")).size > 1 ? "cmdOneKind" : "";
        if (bad) { S.cmd.err = t(bad); break; } const lines = sel.map(x => ({ code: x.code, qty: Number(String(r.q[x.code]).replace(/,/g, "")) })); cmdRun("req", () => B.draftAdd(r.cid, lines, r.why.trim(), text)); return; }
      const d = cmdDraft(k); if (!d.text.trim() && !d.files.length) { S.cmd.err = t("eFill"); break; } d.cid = d.cid || (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10)); if (k === "HLY" && !d.files.length && /เบิก/.test(d.text)) { cmdSendTyped(d); return; } cmdRun(k, () => B.taskAdd(k, d.cid, d.text, d.files)); return; }
    case "cmdreply": { const id = el.dataset.id, d = cmdDraft(id); if (S.cmd.busy) return; if (!d.text.trim() && !d.files.length) { S.cmd.err = t("eFill"); break; } cmdRun(id, () => B.taskUpdate({ id, text: d.text, files: d.files })); return; }
    case "cmdapprove": { const x = (S.cmd.list[S.cmd.sec] || []).find(y => y.id === el.dataset.id); if (S.cmd.busy || !x || !confirm(t("cmdApproveQ").replace("{doc}", x.doc) + "\n\n" + x.text)) return; cmdRun("", () => B.taskUpdate({ id: x.id, op: "approve" })); return; }
    case "cmdsent": case "cmdunapprove": case "cmdremove": { if (S.cmd.busy || (a !== "cmdunapprove" && !confirm(t(a === "cmdsent" ? "cmdSentQ" : "cmdRemoveQ")))) return; cmdRun("", () => B.taskUpdate({ id: el.dataset.id, op: a.slice(3) })); return; }
    case "cmdcancel": { if (S.cmd.busy || !confirm(t("cmdCancelQ"))) return; cmdRun("", () => B.taskUpdate({ id: el.dataset.id, cancel: true })); return; }
    case "tab": S.tab = v; if (v === "admin") loadAdmin(); else if (v === "cmd") cmdEnter(); else if (v === "learn") { S.ln.quiz = null; S.ln.res = null; loadLearn(); } else if (SYS_TABS.includes(v)) loadSys(v); else if (v !== "check" && v !== "home") load(); break;
    case "lopen": if (el.dataset.url) window.open(el.dataset.url, "_blank", "noopener"); return;
    case "lquiz": { S.ln.res = null; S.ln.ans = {}; S.ln.err = ""; const qc = quizCache[v]; if (qc) { S.ln.quiz = { ...qc, questions: shuf(qc.questions.map(x => ({ ...x, opts: shuf(x.opts.slice()) }))) }; B.quizGet(v).then(q => { quizCache[v] = q; }).catch(() => {}); break; } S.ln.quiz = { id: v, loading: true }; render(); try { const q = await B.quizGet(v); quizCache[v] = q; S.ln.quiz = q; } catch (er) { S.ln.quiz = null; S.ln.err = errMsg(er.code); } break; }
    case "lans": S.ln.ans[el.dataset.n] = el.dataset.k; break;
    case "lsubmit": { const q = S.ln.quiz; if (!q || q.loading || S.busy) return; if (q.questions.some(x => !S.ln.ans[x.n])) { S.ln.err = t("answerAll"); break; } S.busy = true; S.ln.err = ""; render(); try { S.ln.res = await B.quizSubmit(q.lessonId, S.ln.ans); S.ln.quiz = null; loadLearn(); } catch (er) { S.ln.err = errMsg(er.code); } S.busy = false; break; }
    case "lback": S.ln.quiz = null; S.ln.res = null; S.ln.err = ""; break;
    case "area": S.areaId = v; S.F = { text: "", date: "", code: "all", bad: false, page: 1 }; break;
    case "start": startWizard(); return;
    case "reset": await B.reset(); S.reports = null; S.user = null; S.authView = "login"; render(); return;
    case "reload": await load(true); return;
    case "admreload": await loadAdmin(); return;
    case "fcode": S.F.code = v; S.F.page = 1; break;
    case "more": S.F.page++; break;
    case "open": S.lb = { id: el.dataset.id, p: el.dataset.p }; break;
    case "lbclose": if (e.target.closest(".lbc") && !e.target.closest(".x")) return; S.lb = null; break;
    case "lbprev": lbMove(-1); return; case "lbnext": lbMove(1); return;
    case "evphoto": { const r = (S.reports || []).find(x => x.id === el.dataset.id), ar = areaById((r && r.area) || "WWT"), it = ar && ar.items.find(i => i.k === el.dataset.k); S.tab = "photos"; S.areaId = ar.id; S.F = { text: "", date: "", code: "all", bad: false, page: 1 }; const p = it && it.p ? it.p : (photoItems(ar)[0] || {}).p; if (r && p) S.lb = { id: r.id, p }; break; }
    // wizard
    case "leave": W.confirmLeave = true; break; case "leaveno": W.confirmLeave = false; break; case "leaveyes": closeCam(); S.W = null; break;
    case "ans": W.ans[W.items[W.i].k] = W.items[W.i].v[+v]; break;
    case "snap": { const vd = $("cam"); if (!vd) { W.camErr = true; break; } if (!vd.videoWidth) return; stampAndStore(vd, vd.videoWidth, vd.videoHeight, "live"); return; }
    case "retake": { const p = W.items[W.i].p; delete W.photos[p]; delete W.thumbs[p]; delete W.meta[p]; if (!S.stream) openCam(); break; }
    case "retrycam": W.camErr = false; closeCam(); render(); openCam(); return;
    case "file": $("file").click(); return;
    case "native": S.nativePick = true; $("file").click(); return;
    case "focus": await refocus(el, e); return;
    case "torch": await setTorch(!S.torch); break;
    case "night": S.night = !S.night; break;
    case "wnext": if (W.i < W.items.length - 1) W.i++; else W.phase = "review"; break;
    case "wback": if (W.i > 0) W.i--; break; case "rback": W.phase = "step"; break;
    case "send": sendAll(); return;
    case "finish": closeCam(); S.W = null; S.tab = "check"; break;
    // ข้อมูลระบบ
    case "sysday": { const Y = S.sys, base = Y.date || (Y.data && Y.data.date); if (!base || el.disabled) return; sysGo(shiftDate(base, +v)); return; }
    case "sysreload": loadSys(S.tab, true); return;
    case "ehsopen": if (!isAdmin()) return; clearTimeout(S.ehs && S.ehs.timer); S.ehs = {}; S.sheet = "ehs"; ehsLoad(true); return;
    case "ehspair": { const E = S.ehs; try { await B.ehsPairOk(v); E.err = ""; } catch (x) { E.err = ehsErr(x.code); } E.sig = ""; ehsLoad(false); return; }
    case "ehscancel": { const E = S.ehs; if (!E) return; try { await B.ehsCancel(); E.err = ""; } catch (x) { E.err = ehsErr(x.code); } E.sig = ""; ehsLoad(false); return; }
    case "ehsconf": if (S.ehs) { S.ehs.confirm = !!v; S.ehs.confirmQ = !!v && !(S.ehs.st && S.ehs.st.canReal); render(); } return;
    case "ehsrun": { const E = S.ehs; if (!E || !E.pv || E.sending) return; const mode = v === "real" && E.confirm ? "real" : "dry", q = mode === "real" && !!E.confirmQ; E.confirm = false; E.confirmQ = false; E.sending = true; E.err = ""; render(); try { await B.ehsRequest(E.pv.forms, mode, q); } catch (x) { E.err = ehsErr(x.code); if (x.code === "ehschanged") { E.sending = false; await ehsLoad(true); E.err = ehsErr(x.code); render(); return; } } E.sending = false; E.sig = ""; render(); ehsLoad(false); return; }
    case "syssave": {
      const Y = S.sys; if (Y.busy || !isAdmin()) return;
      if (!navigator.onLine) { Y.err = t("sOffline"); Y.ok = ""; break; }
      const p = sysPayload(Y.v || {}); if (p.bad.length) { Y.err = t("sBadVal").replace("{f}", p.bad.join(", ")); Y.ok = ""; break; }
      Y.busy = true; Y.err = ""; Y.ok = ""; render();
      try { const r = await B.wwtSave(Y.inDate, p.v); Y.inData = r; Y.inAt = Date.now(); Y.v = formFromDay(r.days[r.days.length - 1], r); Y.warn = sysWarn(r); Y.ok = t("sSaved") + " " + fmtYmd(r.date); Y.data = null; Y.date = null; Y.pool = []; }
      catch (x) { if (x.code === "auth") return forceLogout(); Y.err = sysErr(x); }
      Y.busy = false; break;
    }
    // admin
    case "user": S.us = clean((S.adm.users || []).find(u => u.code === el.dataset.code)); S.sheet = "user"; S.f.newpwd = ""; S.f.uemail = null; S.err = ""; break;
    case "quick": await userSet({ code: el.dataset.code, status: el.dataset.s }); return;
    case "udel": { if (!confirm(t("delUserQ").replace("{n}", S.us.name + " (" + S.us.code + ")"))) return; try { await B.adminUserDel(S.us.code); S.adm.users = (S.adm.users || []).filter(x => x.code !== S.us.code); S.err = ""; S.sheet = null; S.us = null; } catch (e) { S.err = errMsg(e.code); } render(); return; }
    case "uset": { const o = { code: S.us.code }; if (el.dataset.s) o.status = el.dataset.s; if (el.dataset.r) o.role = el.dataset.r; if (el.dataset.em) { o.email = (S.f.uemail != null ? S.f.uemail : (S.us.email || "")).trim(); } if (el.dataset.pw) { if (!S.f.newpwd || S.f.newpwd.length < 6) { S.err = t("eShort"); break; } o.password = S.f.newpwd; } await userSet(o, true); return; }
    case "addusersheet": S.f = { code: "", name: "", pwd: "" }; S.sheet = "adduser"; S.err = ""; break;
    case "newuser": { const f = S.f; if (!f.code || !f.name || !f.pwd) { S.err = t("eFill"); break; } await userSet({ code: f.code, name: f.name, password: f.pwd, create: true, status: "active" }, true); return; }
    case "newarea": S.ed = { isNew: true, id: "A" + Date.now().toString(36), name: { th: "", my: "", zh: "" }, active: true, target: 2, ref: { lat: null, lng: null, radiusM: 150 }, items: [] }; S.ed.items.push(newItem(S.ed)); S.err = ""; break;
    case "editarea": { const ar = areaById(el.dataset.id); S.ed = { ...clean(ar), isNew: false }; S.err = ""; break; }
    case "eddditem": S.ed.items.push(newItem(S.ed)); break;
    case "edhide": S.ed.items[+el.dataset.i].hidden = !S.ed.items[+el.dataset.i].hidden; break;
    case "edcancel": S.ed = null; S.err = ""; break;
    case "edsave": await saveArea(); return;
  }
  render();
});
async function userSet(o, closeSheet) {
  try { const u = await B.adminUserSet(o); const arr = S.adm.users || (S.adm.users = []); const i = arr.findIndex(x => x.code === u.code); if (i < 0) arr.push(u); else arr[i] = u; S.err = ""; if (closeSheet) { S.sheet = null; S.us = null; } } catch (e) { S.err = errMsg(e.code); }
  render();
}
async function saveArea() {
  const e = S.ed; if (!e.builtin) { if (!(e.name.th || e.name.my || e.name.zh)) { S.err = t("eFill"); return render(); } e.items.forEach(it => { if (it.k.charAt(0) === "I" && !(it.t.th || it.t.my || it.t.zh)) it.hidden = true; }); if (!e.items.some(i => !i.hidden && i.k)) { S.err = t("eFill"); return render(); } }
  e.target = Math.max(1, Math.min(12, +e.target || 2));
  try { await B.areaSave(e); S.ed = null; S.err = ""; await loadAreas(); } catch (x) { S.err = errMsg(x.code); }
  render();
}
let sdpT = null, sdpByPicker = false;
document.addEventListener("keydown", e => { if (e.target.id === "sdp") sdpByPicker = false; });   // พิมพ์วันที่เองด้วยแป้น: ต้องรอให้พิมพ์จบ
document.addEventListener("change", e => {
  const el = e.target, a = el.dataset && el.dataset.act; if (!a) return;
  if (a === "cmdfile") cmdPickFiles(el);
  if (a === "payfile") payPickFiles(el);
  if (a === "oaffile") oafPickFiles(el);
  if (a === "payagain") S.cmd.pay.again = el.checked;
  if (a === "fdate") { S.F.date = el.value; S.F.page = 1; render(); }
  if (a === "syspick") { clearTimeout(sdpT); const d = el.value; sdpT = setTimeout(() => { if (S.tab !== "sys") return; if (document.activeElement === el) el.blur(); sysGo(d); }, sdpByPicker ? 0 : 300); sdpByPicker = false; }
  if (a === "sysdate") { if (el.value && el.value >= "2026-01-01" && el.value <= bkkToday()) { S.sys.inDate = el.value; loadSys("sysin", true); } }
  if (a === "fbad") { S.F.bad = el.checked; S.F.page = 1; render(); }
  if (a === "edphoto") { const it = S.ed.items[+el.dataset.i]; it.p = el.checked ? "P" + (+el.dataset.i + 1) : null; render(); }
  if (a === "edactive") { S.ed.active = el.checked; render(); }
});
let ft = null;
document.addEventListener("input", e => {
  const el = e.target;
  if (el.dataset && el.dataset.bind) { let v = el.value; if (el.dataset.bind === "ed.target") v = +v; setPath(S, el.dataset.bind, v); const m = /^cmd\.(bid|con|pay)\./.exec(el.dataset.bind); if (m && S.cmd[m[1]]) S.cmd[m[1]].cid = ""; return; }
  if (el.dataset && el.dataset.act === "ftext") { S.F.text = el.value; S.F.page = 1; clearTimeout(ft); ft = setTimeout(() => { render(); const i = $("q"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); }
});
document.addEventListener("submit", e => e.preventDefault());
document.addEventListener("keydown", e => { if (e.key === "Enter" && !S.user && e.target.dataset && e.target.dataset.bind) { const b = document.querySelector('[data-act=dologin],[data-act=dosignup]'); if (b) { e.preventDefault(); b.click(); } } if (!S.lb) return; if (e.key === "Escape") { S.lb = null; render(); } if (e.key === "ArrowRight") lbMove(1); if (e.key === "ArrowLeft") lbMove(-1); });
document.addEventListener("touchstart", e => { if (S.lb) tx = e.touches[0].clientX; }, { passive: true });
document.addEventListener("touchend", e => { if (S.lb && tx != null) { const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 60) lbMove(dx < 0 ? 1 : -1); } tx = null; }, { passive: true });
/* เดสก์ท็อป: ลากด้วยเมาส์เลื่อนแถบแนวนอน (รูป/ชิป/แท็บ) เหมือนปัดบนมือถือ */
(() => {
  const SEL = ".strip,.fchips,.segc.s4,.tscroll"; let d = null, moved = false;
  document.addEventListener("pointerdown", e => {
    moved = false; if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = e.target.closest && e.target.closest(SEL); if (!el || el.scrollWidth <= el.clientWidth + 1) return;
    d = { el, x: e.clientX, l: el.scrollLeft }; moved = false;
  });
  document.addEventListener("pointermove", e => {
    if (!d) return; const dx = e.clientX - d.x;
    if (!moved && Math.abs(dx) > 5) { moved = true; d.el.classList.add("dragging"); }
    if (moved) { d.el.scrollLeft = d.l - dx; e.preventDefault(); }
  });
  const end = () => { if (d) { d.el.classList.remove("dragging"); d = null; } };
  document.addEventListener("pointerup", end); document.addEventListener("pointercancel", end);
  document.addEventListener("click", e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  document.addEventListener("dragstart", e => { if (e.target.closest && e.target.closest(SEL)) e.preventDefault(); });
})();
addEventListener("online", () => { B.flush().then(() => load(true)); paintChips(); }); addEventListener("offline", paintChips);
// พับแอป → ปิดกล้อง, กลับมา → เปิดใหม่ (ไม่งั้นภาพ/โฟกัสค้าง) ยกเว้นตอนไปใช้กล้องเครื่อง
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (!S.nativePick) closeCam(); return; } if (S.W && S.W.phase === "step" && !S.stream && !S.W.camErr && S.W.items[S.W.i].p) openCam(); });
if ("serviceWorker" in navigator && B.mode !== "demo") {
  const hadCtl = !!navigator.serviceWorker.controller; let reloaded = false;
  // เวอร์ชันใหม่เข้าคุมแล้ว → รีโหลดให้เองหนึ่งครั้ง (ไม่รีโหลดถ้ากำลังตรวจ/เปิดหน้าต่างค้าง)
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!hadCtl || reloaded || S.W || S.sheet || document.querySelector("video")) return; reloaded = true; location.reload(); });
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

(async () => {
  applyTheme(); await B.init(); if (!(B.cached && B.cached())) render();
  const cu = B.cached && B.cached();
  if (cu) {   // ล็อกอินค้างไว้: แสดงหน้าเดิมทันที แล้วตรวจกับเซิร์ฟเวอร์เบื้องหลัง
    S.user = cu; const st = ls.get("tab"); S.tab = ["home", "check", "photos", "dash", "learn", "sys", "systr", "syschem"].includes(st) || (st === "admin" && isAdmin()) ? st : "home";
    try { const ac = JSON.parse(ls.get("areasCache") || "null"); if (ac && ac.length) S.areas = ac; } catch (e) {}
    repsFromCache();
    render();
    try { const u = await B.restore(); if (u) { S.user = u; const p = afterLogin(true); if (SYS_TABS.includes(S.tab)) loadSys(S.tab); if (S.tab === "cmd") cmdEnter(); await p; if (S.tab === "learn") loadLearn(); } else forceLogout(); }
    catch (e) { /* ออฟไลน์/เซิร์ฟเวอร์ช้า: ใช้ข้อมูลที่จำไว้ต่อ */ S.pending = await B.pending().catch(() => 0); render(); }
  } else { const u = await B.restore().catch(() => null); if (u) { S.user = u; await afterLogin(); } else render(); }
  setInterval(() => { if (S.user && !S.W) B.pending().then(n => { S.pending = n; paintChips(); }); }, 15000);
})();
window.__app = { S, load, render, startWizard, ehsMini, ehsTrackHTML };
})();

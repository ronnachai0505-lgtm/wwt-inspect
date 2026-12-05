(() => {
const C = window.APP_CONFIG, B = window.Backend;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const S = { lang: ls.get("lang") || "th", theme: ls.get("theme") || "auto", user: null, authView: "login", f: {}, err: "", busy: false, tab: "check", areas: [], areaId: "WWT", reports: null, loadErr: false, loadedAt: 0, gps: null, stream: null, W: null,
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
  if (h >= 18) s.setHours(18); else if (h >= 6) s.setHours(6); else { s.setDate(s.getDate() - 1); s.setHours(18); }
  return { start: s.getTime(), end: s.getTime() + 12 * 3600e3, id: (h >= 6 && h < 18) ? "morning" : "night" };
}

// ---------- GPS / เครือข่าย ----------
let wid = null;
function startGPS() {
  if (!navigator.geolocation || wid != null) return;
  try { wid = navigator.geolocation.watchPosition(p => { S.gps = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy), ts: Date.now() }; paintChips(); }, () => { S.gps = null; paintChips(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }); } catch (e) { wid = -1; }
}
function chipsHTML() {
  const g = S.gps, gc = g ? (g.acc <= C.GPS_MAX_ACCURACY_M ? "ok" : "warn") : "warn", gt = g ? `±${g.acc} m` : (wid == null || wid === -1 ? t("gpsNo") : t("gpsWait"));
  return `<span class="chip ${gc}">${ic("map-pin")}${esc(gt)}</span>` + (navigator.onLine ? `<span class="chip ok">${t("online")}</span>` : `<span class="chip bad">${ic("wifi-off")}${t("offline")}</span>`) + (S.pending ? `<span class="chip warn">${t("pending")} ${S.pending}</span>` : "");
}
function paintChips() { document.querySelectorAll(".chips").forEach(e => e.innerHTML = chipsHTML()); }

// ---------- โหลดข้อมูล ----------
const errMsg = c => ({ bad: "eBad", pending: "ePend", disabled: "eOff", locked: "eLock", short: "eShort", exists: "eExists", fill: "eFill", auth: "eAuth", net: "eNet", nopush: "eNoPush", pdenied: "ePDenied" }[c] ? t({ bad: "eBad", pending: "ePend", disabled: "eOff", locked: "eLock", short: "eShort", exists: "eExists", fill: "eFill", auth: "eAuth", net: "eNet", nopush: "eNoPush", pdenied: "ePDenied" }[c]) : t("eServer"));
async function loadAreas() {
  try { S.areas = (await B.areas()).map(x => x.id === "WWT" ? { ...clean(window.WWT_AREA), ref: x.ref || window.WWT_AREA.ref, target: x.target || 2 } : x); ls.set("areasCache", JSON.stringify(S.areas)); } catch (e) { if (e.code === "auth") return forceLogout(); try { S.areas = JSON.parse(ls.get("areasCache") || "[]"); } catch (x) { S.areas = []; } }
  if (!S.areas.length) S.areas = [window.WWT_AREA];
  if (!activeAreas().some(a => a.id === S.areaId)) S.areaId = (activeAreas()[0] || window.WWT_AREA).id;
}
async function load(force) {
  if (!S.user || (!force && S.reports && Date.now() - S.loadedAt < 45000)) return;
  try { S.reports = await B.summary(); S.loadErr = false; S.loadedAt = Date.now(); } catch (e) { if (e.code === "auth") return forceLogout(); S.loadErr = true; }
  S.pending = await B.pending(); if (!S.W) render();
}
function dailyCheck() { if (S.user && !S.W && B.expired && B.expired()) { B.dropLocal(); forceLogout(); } }
setInterval(dailyCheck, 60000); document.addEventListener("visibilitychange", () => { if (!document.hidden) dailyCheck(); });
function forceLogout() { S.user = null; S.reports = null; S.W = null; S.authView = "login"; S.err = t("eAuth"); closeCam(); render(); }
async function afterLogin(keepTab) { if (!keepTab) S.tab = "home"; S.reports = null; await loadAreas(); render(); await load(true); B.flush(); if (isAdmin()) loadAdmin(); }
async function loadAdmin() { try { S.adm.users = await B.adminUsers(); S.adm.err = ""; } catch (e) { S.adm.err = errMsg(e.code); } if (S.tab === "admin" && !S.W) render(); }


// ---------- เรียนรู้ (OPL) ----------
async function loadLearn() { try { S.ln.data = await B.learn(); S.ln.err = ""; } catch (e) { if (e.code === "auth") return forceLogout(); S.ln.err = errMsg(e.code); } if (isAdmin()) { try { S.ln.adm = await B.learnAdmin(); } catch (e) {} } if (S.tab === "learn" && !S.W) render(); }
function learnHTML() {
  const ln = S.ln, D = ln.data, err = ln.err ? `<div class="errbox">${esc(ln.err)}</div>` : "";
  if (ln.res) { const r = ln.res; return `<h2 class="vt">${esc(t("learnT"))}</h2><section class="card"><div class="lres ${r.pass ? "ok" : "bad"}">${ic(r.pass ? "award" : "circle-alert")}<b>${esc(t(r.pass ? "resPass" : "resFail"))}</b><span>${esc(t("youGot"))} ${r.score}/${r.total} · ${esc(t("passNeed"))} ${r.passScore}</span></div>
    ${r.wrong.length ? `<div class="lbl">${esc(t("wrongT"))}</div>${r.wrong.map(w => `<div class="qw"><b>${w.n}. ${esc(L(w.q))}</b>${w.correct ? `<small>✔ ${esc(L(w.correct))}</small>` : ""}</div>`).join("")}` : ""}
    <button class="cta" data-act="lback">${esc(t("back"))}</button></section>`; }
  if (ln.quiz) { const q = ln.quiz; if (q.loading) return `<h2 class="vt">${esc(t("learnT"))}</h2><div class="empty">${esc(t("loading"))}</div>`;
    return `<h2 class="vt">${esc(t("learnT"))}</h2>${err}${q.questions.map((x, i) => `<section class="card"><b>${i + 1}. ${esc(L(x.q))}</b>${x.opts.map(o => `<button class="qopt ${ln.ans[x.n] === o.k ? "sel" : ""}" data-act="lans" data-n="${x.n}" data-k="${o.k}">${esc(L(o))}</button>`).join("")}</section>`).join("")}
    <button class="cta" data-act="lsubmit" ${S.busy ? "disabled" : ""}>${esc(t("submitQ"))}</button><button class="cta ghost" data-act="lback">${esc(t("back"))}</button>`; }
  if (!D) return `<h2 class="vt">${esc(t("learnT"))}</h2>${err}<div class="empty">${esc(t("loading"))}</div>`;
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
  { id: "learn", tab: "learn", icon: "graduation-cap", l: "modLearn", d: "modLearnD", on: tb => tb === "learn" },
  { id: "admin", tab: "admin", icon: "settings", l: "modAdmin", d: "modAdminD", on: tb => tb === "admin", admin: true }
];
const mods = () => MODS.filter(m => !m.admin || isAdmin());
// ---------- แจ้งเตือนในแอป: กะเริ่มแล้ว 1 ชม. ยังไม่มีการตรวจ ----------
const SHIFT = { m: 6, n: 18 };   // ต้องตรงกับชีท ตั้งค่า!B18/B19
function shiftStartMs(now = Date.now()) { const l = now + 7 * 36e5, day = Math.floor(l / 864e5) * 864e5, hr = (l - day) / 36e5; const s = hr >= SHIFT.m && hr < SHIFT.n ? day + SHIFT.m * 36e5 : (hr >= SHIFT.n ? day : day - 864e5) + SHIFT.n * 36e5; return s - 7 * 36e5; }
let dueShown = false;
function dueStart() { if (!S.user || !S.reports || S.loadErr) return 0; const st = shiftStartMs(); return Date.now() >= st + 36e5 && !S.reports.some(r => r.ts >= st) ? st : 0; }
function dueHTML() {
  const st = dueStart(); dueShown = !!st; if (!st) return "";
  const hr = Math.floor((((st + 7 * 36e5) % 864e5) / 36e5)), isM = hr === SHIFT.m;
  return `<div class="dueBan" role="alert"><span>⏰</span><div><b>${esc(t("dueTitle"))}</b><small>${esc(t("dueMsg").replace("{s}", t(isM ? "shiftM" : "shiftN")).replace("{h}", String(hr).padStart(2, "0") + ":00"))}</small></div>${S.tab === "check" ? "" : `<button class="cta sm" data-act="tab" data-v="check">${esc(t("dueGo"))}</button>`}</div>`;
}
setInterval(() => { if (!S.user || S.W || S.sheet) return; if (!!dueStart() !== dueShown) render(); }, 60000);
// ---------- กราฟฟิกโรงงาน (SVG วาดเอง ใช้สีจากธีม) ----------
function factorySVG(cls = "") {
  const win = (x, y, n = 4) => Array.from({ length: n }, (_, i) => `<rect class="fw${(i + x) % 3}" x="${x + i * 14}" y="${y}" width="8" height="9" rx="1.5"/>`).join("");
  return `<svg class="fac ${cls}" viewBox="0 0 360 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <g class="smoke"><circle class="s1" cx="238" cy="38" r="7"/><circle class="s2" cx="244" cy="26" r="9"/><circle class="s3" cx="252" cy="12" r="11"/><circle class="s1 d" cx="276" cy="40" r="6"/><circle class="s2 d" cx="281" cy="29" r="8"/></g>
  <g class="fb2"><rect x="230" y="44" width="16" height="62" rx="2"/><rect x="226" y="40" width="24" height="7" rx="2"/><rect x="270" y="50" width="14" height="56" rx="2"/><rect x="266" y="46" width="22" height="6" rx="2"/></g>
  <g class="fb1"><path d="M96 106V58l30 -14v14l30 -14v14l30 -14v14l30 -14v62z"/><rect x="190" y="70" width="38" height="36"/></g>
  <g class="fw">${win(104, 72)}${win(104, 88)}<rect class="fw0" x="198" y="82" width="20" height="24" rx="2"/></g>
  <g class="tank"><rect x="14" y="70" width="62" height="36" rx="6"/><rect x="22" y="62" width="46" height="10" rx="4"/><rect x="300" y="74" width="44" height="32" rx="6"/><rect x="306" y="66" width="32" height="10" rx="4"/></g>
  <g class="pipe"><path d="M76 92h20M284 96h16" /><rect x="40" y="52" width="3" height="12"/><rect x="316" y="56" width="3" height="12"/></g>
  <path class="wv w1" d="M0 104 q15 -6 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0v16H0z"/>
  <path class="wv w2" d="M0 110 q15 -5 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0v10H0z"/>
</svg>`;
}
// ---------- ภาพพื้นหลัง: อาคารสำนักงานหน้าโรงงาน (อ้างอิงรูปถ่ายจริง: ผนังขาว วงแหวนทองแดง กระจกสองชั้น โกดังส้ม สระสะท้อนเงา) ----------
function plantSVG() {
  const mull = (x0, x1, y0, y1, step = 9) => { let d = ""; for (let x = x0; x <= x1; x += step) d += `M${x} ${y0}V${y1}`; for (const y of [y0 + (y1 - y0) * .38, y0 + (y1 - y0) * .72]) d += `M${x0} ${y}H${x1}`; return `<path d="${d}" stroke="#2E4A6B" stroke-width=".7" opacity=".7" fill="none"/>`; };
  const palm = (x, h) => `<g><path d="M${x} 186q1.5 ${-h / 2} 0 ${-h}" stroke="#7A5A3A" stroke-width="2.2" fill="none"/><g fill="#3F9D5E"><path d="M${x} ${186 - h}q-14 -4 -20 6q10 -4 20 -2z"/><path d="M${x} ${186 - h}q14 -4 20 6q-10 -4 -20 -2z"/><path d="M${x} ${186 - h}q-8 -12 -16 -10q10 0 16 8z"/><path d="M${x} ${186 - h}q8 -12 16 -10q-10 0 -16 8z"/><path d="M${x} ${186 - h}q0 -14 0 -14q3 6 0 14z"/></g></g>`;
  return `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
<defs><pattern id="pc-clad" width="4" height="3.2" patternUnits="userSpaceOnUse"><rect width="4" height="3.2" fill="#F2A93C"/><rect y="2" width="4" height="1.1" fill="#D68A1F"/></pattern>
<linearGradient id="pc-gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A9D6F3"/><stop offset="1" stop-color="#5B9AD0"/></linearGradient>
<linearGradient id="pc-wt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FC4EA"/><stop offset="1" stop-color="#4C8CC4"/></linearGradient>
<clipPath id="pc-pool"><rect x="0" y="190" width="400" height="50"/></clipPath>
<clipPath id="pc-ring"><circle cx="200" cy="118" r="21"/></clipPath>
<g id="pc-bld">
 <rect x="0" y="92" width="72" height="96" fill="url(#pc-clad)"/><rect x="-2" y="88" width="76" height="5" fill="#E7ECF3"/>
 <rect x="0" y="112" width="170" height="76" fill="url(#pc-gl)"/>${mull(0, 170, 112, 186)}
 <rect x="0" y="104" width="170" height="8" fill="#fff"/><rect x="0" y="111" width="170" height="1.4" fill="#C9D3E0"/>
 <rect x="232" y="112" width="168" height="76" fill="url(#pc-gl)"/>${mull(232, 400, 112, 186)}
 <rect x="232" y="104" width="168" height="8" fill="#fff"/><rect x="232" y="111" width="168" height="1.4" fill="#C9D3E0"/>
 <rect x="248" y="158" width="152" height="7" fill="#C8642E"/><rect x="292" y="158" width="38" height="28" fill="none" stroke="#C8642E" stroke-width="5"/><rect x="36" y="150" width="28" height="36" fill="none" stroke="#C8642E" stroke-width="4"/>
 <rect x="168" y="40" width="64" height="148" fill="#FBFBF8"/><path d="M232 40l16 14v134h-16z" fill="#D9D8D2"/><path d="M232 40l16 14h-16z" fill="#BDBCB5"/>
 <circle cx="200" cy="118" r="21" fill="url(#pc-gl)"/><g clip-path="url(#pc-ring)">${mull(180, 220, 96, 140, 7)}<rect x="176" y="126" width="48" height="4" fill="#C8642E"/></g><circle cx="200" cy="118" r="23" fill="none" stroke="#C8642E" stroke-width="5"/>
 <g transform="translate(214 62)"><path d="M0 -9c5 -3 11 2 9 8c3 1 4 6 1 9c-3 4 -9 5 -12 1c-4 -3 -6 -9 -3 -13c1 -3 3 -4 5 -5z" fill="#D8252B"/><circle cx="7" cy="2" r="2" fill="#fff"/></g>
 <rect x="168" y="186" width="64" height="2" fill="#E5E4DE"/>
 ${palm(84, 46)}${palm(96, 36)}<circle cx="16" cy="184" r="7" fill="#3F9D5E"/><circle cx="130" cy="185" r="6" fill="#4DAA67"/><circle cx="148" cy="185" r="5" fill="#3F9D5E"/><circle cx="270" cy="185" r="6" fill="#4DAA67"/><circle cx="360" cy="185" r="7" fill="#3F9D5E"/>
</g></defs>
<g class="cloud"><ellipse cx="60" cy="38" rx="32" ry="8" fill="#fff" opacity=".75"/><ellipse cx="84" cy="32" rx="19" ry="7" fill="#fff" opacity=".75"/><ellipse cx="310" cy="52" rx="36" ry="8" fill="#fff" opacity=".6"/><ellipse cx="334" cy="46" rx="20" ry="7" fill="#fff" opacity=".6"/></g>
<path d="M30 118A170 120 0 0 1 380 100" fill="none" stroke="#F6B26B" stroke-width="3" opacity=".22"/><path d="M36 118A164 114 0 0 1 374 102" fill="none" stroke="#9ED8A3" stroke-width="2.4" opacity=".2"/>
<use href="#pc-bld"/>
<rect x="0" y="186" width="400" height="5" fill="#74B876"/>
<g clip-path="url(#pc-pool)"><rect x="0" y="190" width="400" height="50" fill="url(#pc-wt)"/><use href="#pc-bld" transform="translate(0 378) scale(1 -1)" opacity=".42"/><g class="rip"><path d="M0 204h400M0 216h400M0 228h400" stroke="#fff" stroke-width="1.4" stroke-dasharray="26 14" opacity=".35"/></g></g>
</svg>`;
}
function hubHTML() {
  return `${dueHTML()}<section class="hero fh"><div class="hero-l"><div class="eyebrow">${esc(t("app"))}</div><h1>${esc(t("hello"))} ${esc(S.user.name.split(" ")[0])}</h1><div class="sub">${esc(t("pickMod"))}</div><div class="chips">${chipsHTML()}</div></div>${factorySVG()}</section>
  ${mods().map(m => `<button class="card modcard" data-act="tab" data-v="${m.tab}"><span class="qi">${ic(m.icon)}</span><div><b>${esc(t(m.l))}</b><small>${esc(t(m.d))}</small></div>${ic("chevron-right")}</button>`).join("")}`;
}
function subnavHTML() { return INSPECT_TABS.includes(S.tab) ? `${dueHTML()}<div class="segc subnav">${[["check", "tabCheck"], ["photos", "tabPhotos"], ["dash", "tabDash"]].map(([k, l]) => `<button class="${S.tab === k ? "on" : ""}" data-act="tab" data-v="${k}">${esc(t(l))}</button>`).join("")}</div>` : ""; }

// ---------- วาดหน้า ----------
function render() {
  document.documentElement.lang = S.lang; applyTheme();
  const root = $("app"); document.body.classList.toggle("authpg", !S.user); const bgEl = $("bg"); if (bgEl && !bgEl.firstChild) { const p = plantSVG(), p2 = p.replace(/pc-(\w+)/g, "pc2-$1"); bgEl.innerHTML = `<div class="pan">${p}${p2}</div>`; }
  if (!S.user) { root.innerHTML = authHTML() + sheetHTML(); return; }
  if (S.W) { root.innerHTML = wizardHTML(); afterWizard(); return; }
  ls.set("tab", S.tab);
  const view = S.tab === "home" ? hubHTML() : S.tab === "check" ? subnavHTML() + homeHTML() : S.tab === "photos" ? subnavHTML() + photosHTML() : S.tab === "dash" ? subnavHTML() + dashHTML() : S.tab === "learn" ? learnHTML() : adminHTML();
  const tabs = [["home", "droplets", "tabHome", () => S.tab === "home"], ...mods().map(m => [m.tab, m.icon, m.l, () => m.on(S.tab)])];
  root.innerHTML = `<header class="top"><div class="brand"><span class="logo">${ic("droplets")}</span><span>${esc(t("app"))}</span></div><div class="tr"><button class="iconbtn" data-act="sheet" data-v="lang" aria-label="${esc(t("langT"))}">${ic("globe")}</button><button class="avatar" data-act="sheet" data-v="profile" aria-label="${esc(t("profile"))}">${esc((S.user.name || S.user.code).trim().charAt(0).toUpperCase())}</button></div></header>
  <main class="view">${view}</main>
  <nav class="tabbar">${tabs.map(([k, i, l, on]) => `<button class="${on() ? "on" : ""}" data-act="tab" data-v="${k}">${ic(i)}<span>${esc(t(l))}</span></button>`).join("")}</nav>
  ${sheetHTML()}${S.lb ? lightboxHTML() : ""}`;
  if (S.tab === "photos") hydrateThumbs(); if (S.lb) hydrateLightbox();
}
function sheetHTML() {
  if (!S.sheet) return "";
  const sh = S.sheet, bg = c => `<div class="sheet-bg" data-act="sheetclose"><div class="sheet" data-stop>${c}</div></div>`;
  if (sh === "lang") return bg(LANGS.map(l => `<button class="lang ${l.id === S.lang ? "sel" : ""}" data-act="setlang" data-v="${l.id}">${l.name}${l.id === S.lang ? ic("check") : ""}</button>`).join(""));
  if (sh === "profile" && S.user) return bg(`<div class="pro"><div class="avatar big">${esc(S.user.name.charAt(0).toUpperCase())}</div><div><b>${esc(S.user.name)}</b><small>${esc(S.user.code)} · ${esc(t(S.user.role === "admin" ? "roleAdmin" : "roleStaff"))}</small></div></div>
    <div class="lbl">${esc(t("themeT"))}</div><div class="segc">${[["auto", "themeAuto"], ["light", "themeLight"], ["dark", "themeDark"]].map(([k, l]) => `<button class="${S.theme === k ? "on" : ""}" data-act="settheme" data-v="${k}">${esc(t(l))}</button>`).join("")}</div>
    <div class="lbl">${esc(t("langT"))}</div><div class="segc">${LANGS.map(l => `<button class="${S.lang === l.id ? "on" : ""}" data-act="setlang" data-v="${l.id}">${l.name}</button>`).join("")}</div>
    <div class="lbl">${esc(t("emailLbl"))}</div><div class="rowin"><input type="email" data-bind="f.myemail" placeholder="name@gmail.com" value="${esc(S.f.myemail != null ? S.f.myemail : (S.user.email || ""))}"><button class="cta sm" data-act="setmail">${esc(t("save"))}</button></div><small class="hint">${esc(t("emailHint"))}</small>${S.err ? `<p class="errTxt">${esc(S.err)}</p>` : ""}${S.note ? `<p class="okTxt">${esc(S.note)}</p>` : ""}
    <div class="lbl">${esc(t("notifT"))}</div>${B.pushSupported() ? (S.pOn ? `<p class="okTxt">✔ ${esc(t("notifOn"))}</p><div class="rowin"><button class="cta sm" data-act="pushtest">${esc(t("notifTest"))}</button><button class="cta sm" data-act="pushoff">${esc(t("notifOff"))}</button></div>` : `<button class="cta sm" data-act="pushon">${esc(t("notifEnable"))}</button>`) : `<small class="hint">${esc(t("notifNo"))}</small>`}
    <button class="cta bad" data-act="logout">${ic("x")}${esc(t("logout"))}</button>`);
  if (sh === "user" && S.us) { const u = S.us; return bg(`<div class="pro"><div class="avatar big">${esc(u.name.charAt(0).toUpperCase())}</div><div><b>${esc(u.name)}</b><small>${esc(u.code)} · ${esc(t(u.role === "admin" ? "roleAdmin" : "roleStaff"))} · ${esc(t({ pending: "sPending", active: "sActive", disabled: "sDisabled" }[u.status]))}</small></div></div>
    <div class="actgrid">${u.status !== "active" ? `<button class="ok" data-act="uset" data-s="active">${esc(t("approve"))}</button>` : `<button class="warn" data-act="uset" data-s="disabled">${esc(t("disable"))}</button>`}
    ${u.role === "admin" ? `<button data-act="uset" data-r="staff">${esc(t("makeStaff"))}</button>` : `<button data-act="uset" data-r="admin">${esc(t("makeAdmin"))}</button>`}</div>
    <button class="cta bad" data-act="udel">${esc(t("delUser"))}</button><div class="lbl">${esc(t("emailLbl"))}</div><div class="rowin"><input type="email" data-bind="f.uemail" placeholder="name@gmail.com" value="${esc(S.f.uemail != null ? S.f.uemail : (u.email || ""))}"><button class="cta sm" data-act="uset" data-em="1">${esc(t("save"))}</button></div><div class="lbl">${esc(t("resetPwd"))}</div><div class="rowin"><input type="password" data-bind="f.newpwd" placeholder="${esc(t("newPwd"))}" value="${esc(S.f.newpwd || "")}"><button class="cta sm" data-act="uset" data-pw="1">${esc(t("save"))}</button></div>${S.err ? `<p class="errTxt">${esc(S.err)}</p>` : ""}`); }
  if (sh === "adduser") return bg(`<h3>${esc(t("addUser"))}</h3>${field("f.code", t("code"), "text", t("codePh"))}${field("f.name", t("fullName"), "text")}${field("f.pwd", t("pwd"), "password")}${S.err ? `<p class="errTxt">${esc(S.err)}</p>` : ""}<div class="row"><button class="ghost" data-act="sheetclose">${esc(t("cancel"))}</button><button class="cta" data-act="newuser">${esc(t("save"))}</button></div>`);
  return "";
}
const field = (path, label, type, ph) => `<label class="lbl">${esc(label)}</label><input class="inp" type="${type}" data-bind="${path}" placeholder="${esc(ph || "")}" value="${esc(getPath(S, path) || "")}" autocomplete="off" autocapitalize="off">`;

// ---------- ล็อกอิน / สมัคร ----------
function authHTML() {
  const sv = S.authView, demo = B.mode === "demo";
  const head = `<div class="authtop"><div class="seg3">${LANGS.map(l => `<button class="${S.lang === l.id ? "on" : ""}" data-act="setlang" data-v="${l.id}">${l.name}</button>`).join("")}</div></div>`;
  if (sv === "pending") return `${head}<div class="auth"><div class="okc warn">${ic("clock")}</div><h2>${esc(t("pendTitle"))}</h2><p class="sub2">${esc(S.f.adminDone ? t("signedAdmin") : t("pendMsg"))}</p><button class="cta" data-act="authview" data-v="login">${esc(t("login"))}</button></div>`;
  const su = sv === "signup";
  return `${head}<div class="auth"><span class="logo xl">${ic("droplets")}</span><h1>${esc(t("app"))}</h1><p class="sub2">${esc(su ? t("signup") : t("login"))}</p>
  <div class="card">${field("f.code", t("code"), "text", t("codePh"))}${su ? field("f.name", t("fullName"), "text") : ""}
  <label class="lbl">${esc(t("pwd"))}</label><div class="pw"><input class="inp" type="${S.f.show ? "text" : "password"}" data-bind="f.pwd" value="${esc(S.f.pwd || "")}" autocomplete="${su ? "new-password" : "current-password"}"><button type="button" data-act="showpw">${esc(t("showPwd"))}</button></div>
  ${su ? `<label class="lbl">${esc(t("pwd2"))}</label><input class="inp" type="password" data-bind="f.pwd2" value="${esc(S.f.pwd2 || "")}" autocomplete="new-password">${field("f.adminCode", t("adminCode"), "password")}` : ""}
  ${S.err ? `<p class="errTxt">${esc(S.err)}</p>` : ""}
  <button class="cta" data-act="${su ? "dosignup" : "dologin"}" ${S.busy ? "disabled" : ""}>${esc(S.busy ? t("wait") : su ? t("signup") : t("login"))}</button></div>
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
  if (!S.reports && !S.loadErr) body = `<div class="empty">${esc(t("loading"))}</div>`;
  else if (S.loadErr && !S.reports) body = errBox();
  else if (!shown.length) body = `<div class="empty">${ic("image-off", "big")}<span>${esc(t("noData"))}</span></div>`;
  else if (F.code === "all") body = shown.map(r => { const nb = badItems(r).length; return `<article class="rep"><div class="rh"><div><b>${fmtDT(r.ts)}</b><small>${esc(r.emp)}</small></div><span class="badge ${nb ? "bad" : "ok"}">${nb ? `${nb} ${esc(t("problems"))}` : esc(t("ok"))}</span></div>
    <div class="strip">${pit.map(it => `<button class="th ${isBadV(it, r.a[it.k]) ? "bad" : ""}" data-act="open" data-id="${esc(r.id)}" data-p="${esc(it.p)}">${r.tid && r.tid[it.p] ? `<img data-ref="${esc(r.tid[it.p])}" alt="">` : ic("image-off")}<i>${esc(L(it.t))}</i></button>`).join("")}</div></article>`; }).join("");
  else { const it = pit.find(i => i.p === F.code); body = `<div class="grid">${shown.map(r => `<button class="th sq ${it && isBadV(it, r.a[it.k]) ? "bad" : ""}" data-act="open" data-id="${esc(r.id)}" data-p="${esc(F.code)}"><img data-ref="${esc(r.tid[F.code])}" alt=""><i>${fmtDT(r.ts)}</i></button>`).join("")}</div>`; }
  return `<h2 class="vt">${esc(t("photosTitle"))}</h2>${areaBar()}
  <div class="searchbar">${ic("search")}<input id="q" type="search" placeholder="${esc(t("searchPh"))}" value="${esc(F.text)}" data-act="ftext"><label class="datebtn">${ic("calendar")}<input id="dt" type="date" value="${esc(F.date)}" data-act="fdate"></label></div>
  <div class="fchips">${chips}</div>
  <label class="toggle"><input type="checkbox" data-act="fbad" ${F.bad ? "checked" : ""}><span class="sw"></span>${esc(t("onlyBad"))}<em>${list.length}</em></label>
  ${body}${shown.length < list.length ? `<button class="more" data-act="more">+</button>` : ""}`;
}
async function hydrateThumbs() {
  const byRef = {}; document.querySelectorAll("img[data-ref]").forEach(e => { (byRef[e.dataset.ref] = byRef[e.dataset.ref] || []).push(e); });
  const q = Object.keys(byRef), apply = m => Object.keys(m).forEach(r => (byRef[r] || []).forEach(e => { if (e.isConnected && m[r]) { e.src = m[r]; e.classList.add("in"); } }));
  const worker = async () => { while (q.length) { const part = q.splice(0, 4); try { apply(await B.imgs(part, "t")); } catch (e) {} } };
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
    <div class="lbm"><span class="badge ${bad ? "bad" : "ok"}">${esc(optLabel(it, r.a[it.k]))}</span><b>${esc(L(it.t))}</b><div>${fmtDT(r.ts)} · ${esc(r.emp)}</div>${r.dist != null ? `<small>${ic("map-pin", "s")}${esc(t("dist"))} ${r.dist} m</small>` : ""}${r.flags && r.flags.length ? `<small class="fl">${esc(r.flags.join(" · "))}</small>` : ""}</div>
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
  <section class="card"><div class="sech"><h3>${esc(t("usersT"))}</h3><button class="pill" data-act="addusersheet">${ic("user")}${esc(t("addUser"))}</button></div>${U ? (rest.length ? rest.map(urow).join("") : `<div class="empty">${esc(t("noUsers"))}</div>`) : `<div class="empty">${esc(t("loading"))}</div>`}</section>
  <section class="card"><div class="sech"><h3>${esc(t("areasT"))}</h3><button class="pill" data-act="newarea">${ic("waves")}${esc(t("addArea"))}</button></div>${S.areas.map(a => `<button class="urow" data-act="editarea" data-id="${esc(a.id)}"><span class="qi sm">${ic("waves")}</span><div><b>${esc(L(a.name))}</b><small>${visItems(a).length} · ${a.builtin ? esc(t("locked")) : (a.active === false ? esc(t("off")) : esc(t("on")))}</small></div>${ic("chevron-right")}</button>`).join("")}</section>
  ${S.ed ? areaEditorHTML() : ""}`;
}
function areaEditorHTML() {
  const e = S.ed, locked = e.builtin, ref = e.ref && e.ref.lat != null;
  const names = [["th", "nm"], ["my", "nmMy"], ["zh", "nmZh"]];
  return `<div class="sheet-bg"><div class="sheet tall" data-stop><h3>${esc(e.isNew ? t("addArea") : t("editArea"))}</h3>
  ${locked ? `<p class="hint">${ic("circle-alert", "s")}${esc(t("locked"))}</p>` : names.map(([l, k]) => `<label class="lbl">${esc(t(k))}</label><input class="inp" data-bind="ed.name.${l}" value="${esc(e.name[l] || "")}">`).join("")}
  <label class="lbl">${esc(t("targetPer"))}</label><input class="inp" type="number" min="1" max="12" data-bind="ed.target" value="${esc(e.target || 2)}">
  <div class="refrow"><span>${ic("map-pin", "s")} ${ref ? `${esc(t("refSet"))}: ${e.ref.lat}, ${e.ref.lng}` : esc(t("refNone"))}</span><button class="pill" data-act="edref">${esc(t("useGps"))}</button></div>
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
  startGPS(); render(); if (S.W.items.some(i => i.p)) openCam();
}
async function openCam() {
  if (S.stream || !S.W) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { S.W.camErr = true; render(); return; }
  try { S.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } }, audio: false }); S.W && (S.W.camErr = false); await camCaps(); render(); attachCam(); }
  catch (e) { if (S.W) { S.W.camErr = true; render(); } }
}
// ไฟฉาย (Android Chrome รองรับ; iOS Safari ไม่รองรับ → ใช้ปุ่ม "กล้องเครื่อง (แฟลช)" แทน) + โหมดกลางคืน (เร่งความสว่างซอฟต์แวร์ ทั้ง iPhone/Android)
const nightAuto = () => { const h = new Date().getHours(); return h < 6 || h >= 18; };
async function camCaps() {
  const tr = S.stream && S.stream.getVideoTracks()[0]; S.torchOK = false; if (!tr) return;
  try { const c = tr.getCapabilities ? tr.getCapabilities() : {}; S.torchOK = !!c.torch; const adv = {}; if (c.exposureMode && c.exposureMode.includes("continuous")) adv.exposureMode = "continuous"; if (c.exposureCompensation) adv.exposureCompensation = Math.min(c.exposureCompensation.max, c.exposureCompensation.min + (c.exposureCompensation.max - c.exposureCompensation.min) * 0.75); if (Object.keys(adv).length) await tr.applyConstraints({ advanced: [adv] }); } catch (e) {}
  if (S.night == null) S.night = nightAuto();
  if (S.torch) await setTorch(true);
}
async function setTorch(on) { const tr = S.stream && S.stream.getVideoTracks()[0]; if (!tr) return; try { await tr.applyConstraints({ advanced: [{ torch: !!on }] }); S.torch = !!on; } catch (e) { S.torch = false; S.torchOK = false; } }
const NIGHT_GAIN = 1.9;
function gainPixels(x, w, h) { const im = x.getImageData(0, 0, w, h), d = im.data, lut = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) lut[i] = 255 * Math.pow(i / 255, 1 / NIGHT_GAIN); for (let i = 0; i < d.length; i += 4) { d[i] = lut[d[i]]; d[i + 1] = lut[d[i + 1]]; d[i + 2] = lut[d[i + 2]]; } x.putImageData(im, 0, 0); }
function attachCam() { const v = $("cam"); if (v && S.stream) { v.srcObject = S.stream; v.play().catch(() => {}); } }
function closeCam() { if (S.stream) { S.stream.getTracks().forEach(x => x.stop()); S.stream = null; } }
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
  if (st.p) cam = `<div class="cam ${has ? "has" : ""}">${has ? `<img src="${W.photos[st.p]}" alt="">` : (W.camErr ? `<div class="camerr">${ic("camera", "big")}<span>${esc(t("noCam"))}</span></div>` : `<video id="cam" class="${S.night ? "night" : ""}" playsinline muted autoplay></video><div class="corners"></div><div class="camtools">${S.torchOK ? `<button class="ct ${S.torch ? "on" : ""}" data-act="torch" aria-label="${esc(t("torch"))}">${ic("zap")}</button>` : ""}<button class="ct ${S.night ? "on" : ""}" data-act="night" aria-label="${esc(t("night"))}">${ic("moon")}</button></div>`)}
    <div class="camact">${has ? `<button class="ghost light" data-act="retake">${ic("rotate-ccw")}${esc(t("retake"))}</button>` : (W.camErr ? (C.ALLOW_FILE_FALLBACK ? `<button class="shutter-t" data-act="file">${ic("camera")}${esc(t("pickPhoto"))}</button>` : `<button class="shutter-t" data-act="retrycam">${esc(t("retry"))}</button>`) : `<button class="shutter" data-act="snap" aria-label="${esc(t("snap"))}"></button>`)}</div></div>
    <p class="hint">${ic("camera", "s")}${esc(has ? "" : t("camHint"))}</p>${has ? "" : `<button class="ghost wide" data-act="native">${ic("zap")}${esc(t("nativeCam"))}</button>`}${W.nativeErr ? `<p class="errTxt">${esc(t("nativeStale"))}</p>` : ""}<input type="file" id="file" accept="image/*" capture="environment" hidden>`;
  else cam = `<p class="hint">${esc(t("noPhotoStep"))}</p>`;
  return `${head}<main class="view wv"><div class="qh"><span class="qi">${ic(st.ic || "circle-check")}</span><div><h2>${esc(L(st.t))}</h2>${sub ? `<small>${esc(sub)}</small>` : ""}</div></div><div class="opts">${opts}</div>${cam}</main>
  <footer class="wf"><button class="ghost" data-act="wback" ${W.i === 0 ? "disabled" : ""}>${ic("chevron-left")}${esc(t("back"))}</button><button class="cta" data-act="wnext" ${ok ? "" : "disabled"}>${esc(W.i === N - 1 ? t("review") : t("next"))}${ic("chevron-right")}</button></footer>`;
}
function afterWizard() { attachCam(); const n = $("note"); if (n) n.oninput = () => { S.W.note = n.value; }; const f = $("file"); if (f) f.onchange = async () => { const fl = f.files[0]; f.value = ""; if (!fl) return; if (!C.ALLOW_FILE_FALLBACK && (!fl.lastModified || Math.abs(Date.now() - fl.lastModified) > 180000)) { S.W.nativeErr = true; render(); return; } S.W.nativeErr = false; const bm = await createImageBitmap(fl, { imageOrientation: "from-image" }).catch(() => createImageBitmap(fl)); stampAndStore(bm, bm.width, bm.height, C.ALLOW_FILE_FALLBACK ? "file" : "live", "native"); }; }
function stampAndStore(src, sw, sh, source, via) {
  const W = S.W, st = W.items[W.i], w = Math.min(C.PHOTO.maxWidth, sw), h = Math.round(sh * w / sw), cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const x = cv.getContext("2d", { willReadFrequently: !!(S.night && !via) }); x.drawImage(src, 0, 0, w, h); if (S.night && !via) { try { gainPixels(x, w, h); } catch (e) {} }
  const now = new Date(), g = S.gps, fs = Math.max(16, Math.round(w / 38)), lines = [`${p2(now.getDate())}/${p2(now.getMonth() + 1)}/${now.getFullYear()} ${p2(now.getHours())}:${p2(now.getMinutes())}:${p2(now.getSeconds())}  ${st.k}/${st.p}`, `${W.area.id} · ${S.user.code} ${S.user.name}`, g ? `${g.lat}, ${g.lng} ±${g.acc}m` : "GPS: –"];
  x.font = `bold ${fs}px sans-serif`; x.textBaseline = "top"; const bh = lines.length * (fs + 6) + 12; x.fillStyle = "rgba(0,0,0,.62)"; x.fillRect(0, h - bh, w, bh); x.fillStyle = "#fff"; lines.forEach((l, i) => x.fillText(l, 12, h - bh + 7 + i * (fs + 6)));
  W.photos[st.p] = cv.toDataURL("image/jpeg", C.PHOTO.quality);
  const tw = 320, tc = document.createElement("canvas"); tc.width = tw; tc.height = Math.round(h * tw / w); tc.getContext("2d").drawImage(cv, 0, 0, tc.width, tc.height); W.thumbs[st.p] = tc.toDataURL("image/jpeg", 0.6);
  W.meta[st.p] = { t: now.toISOString(), lat: g && g.lat, lng: g && g.lng, acc: g && g.acc, src: source, via: via || "app", night: !!(S.night && !via), torch: !!S.torch };
  render();
}
async function sendAll() {
  const W = S.W; W.busy = true; render();
  const payload = { clientId: W.id, area: W.area.id, startedAt: new Date(W.startedAt).toISOString(), deviceTime: new Date().toISOString(), answers: W.ans, photos: W.photos, thumbs: W.thumbs, photoMeta: W.meta, note: (W.note || "").trim(), gps: S.gps, ua: navigator.userAgent };
  let res; try { res = await B.submit(payload); } catch (e) { W.busy = false; W.err = errMsg(e.code); render(); return; }
  closeCam(); W.busy = false; W.phase = "done"; W.queued = !!res.queued; W.err = res.authIssue ? t("eAuth") : ""; S.loadedAt = 0; render(); load(true);
}

// ---------- เหตุการณ์ ----------
let tx = null;
const doAuth = async fn => { S.busy = true; S.err = ""; render(); try { await fn(); } catch (e) { S.err = errMsg(e.code); } S.busy = false; render(); };
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-act]"); if (!el || el.matches("input,select,textarea")) return;
  const a = el.dataset.act, v = el.dataset.v, W = S.W;
  switch (a) {
    case "sheet": S.sheet = v; S.err = ""; S.note = ""; S.f.myemail = null; if (v === "profile") B.pushOn().then(o => { if (S.pOn !== o) { S.pOn = o; if (S.sheet === "profile") render(); } }); break;
    case "pushon": { try { await B.pushEnable(S.lang); S.pOn = true; S.err = ""; S.note = t("notifSaved"); } catch (x) { S.err = errMsg(x.code); S.note = ""; } break; }
    case "pushoff": { await B.pushDisable(); S.pOn = false; S.err = ""; S.note = ""; break; }
    case "pushtest": { try { const r = await B.pushTest(); S.err = ""; S.note = r.some(c => c === 201) ? t("notifSent") : t("notifFail"); } catch (x) { S.err = errMsg(x.code); S.note = ""; } break; }
    case "setmail": { try { const u = await B.setEmail((S.f.myemail != null ? S.f.myemail : (S.user.email || "")).trim()); S.user = { ...S.user, ...u }; S.f.myemail = u.email; S.err = ""; S.note = t("emailSaved"); } catch (x) { S.err = errMsg(x.code); S.note = ""; } break; }
    case "sheetclose": if (el.classList.contains("sheet-bg") && e.target.closest("[data-stop]")) return; S.sheet = null; S.us = null; break;
    case "setlang": S.lang = v; ls.set("lang", v); S.sheet = null; break;
    case "settheme": S.theme = v; ls.set("theme", v); break;
    case "authview": S.authView = v; S.err = ""; break;
    case "showpw": S.f.show = !S.f.show; break;
    case "dologin": { const { code, pwd } = S.f; if (!code || !pwd) { S.err = t("eFill"); break; } await doAuth(async () => { S.user = await B.login(code, pwd); S.f = {}; await afterLogin(); }); return; }
    case "dosignup": { const f = S.f; if (!f.code || !f.name || !f.pwd) { S.err = t("eFill"); break; } if (f.pwd.length < 6) { S.err = t("eShort"); break; } if (f.pwd !== f.pwd2) { S.err = t("eMatch"); break; }
      await doAuth(async () => { const r = await B.signup(f.code, f.name, f.pwd, f.adminCode); S.f = { adminDone: r.status === "active" }; S.authView = "pending"; }); return; }
    case "logout": await B.logout(); S.user = null; S.sheet = null; S.reports = null; S.authView = "login"; S.f = {}; break;
    case "tab": S.tab = v; if (v === "admin") loadAdmin(); else if (v === "learn") { S.ln.quiz = null; S.ln.res = null; loadLearn(); } else if (v !== "check" && v !== "home") load(); break;
    case "lopen": if (el.dataset.url) window.open(el.dataset.url, "_blank", "noopener"); return;
    case "lquiz": { S.ln.res = null; S.ln.ans = {}; S.ln.err = ""; S.ln.quiz = { id: v, loading: true }; render(); try { const q = await B.quizGet(v); S.ln.quiz = q; } catch (er) { S.ln.quiz = null; S.ln.err = errMsg(er.code); } break; }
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
    case "snap": { const vd = $("cam"); if (!vd || !vd.videoWidth) { W.camErr = true; break; } stampAndStore(vd, vd.videoWidth, vd.videoHeight, "live"); return; }
    case "retake": { const p = W.items[W.i].p; delete W.photos[p]; delete W.thumbs[p]; delete W.meta[p]; if (!S.stream) openCam(); break; }
    case "retrycam": W.camErr = false; closeCam(); render(); openCam(); return;
    case "file": $("file").click(); return;
    case "native": $("file").click(); return;
    case "torch": await setTorch(!S.torch); break;
    case "night": S.night = !S.night; break;
    case "wnext": if (W.i < W.items.length - 1) W.i++; else W.phase = "review"; break;
    case "wback": if (W.i > 0) W.i--; break; case "rback": W.phase = "step"; break;
    case "send": sendAll(); return;
    case "finish": closeCam(); S.W = null; S.tab = "check"; break;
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
    case "edref": if (S.gps) S.ed.ref = { lat: S.gps.lat, lng: S.gps.lng, radiusM: (S.ed.ref && S.ed.ref.radiusM) || 150 }; else { startGPS(); S.err = t("gpsNo"); } break;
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
document.addEventListener("change", e => {
  const el = e.target, a = el.dataset && el.dataset.act; if (!a) return;
  if (a === "fdate") { S.F.date = el.value; S.F.page = 1; render(); }
  if (a === "fbad") { S.F.bad = el.checked; S.F.page = 1; render(); }
  if (a === "edphoto") { const it = S.ed.items[+el.dataset.i]; it.p = el.checked ? "P" + (+el.dataset.i + 1) : null; render(); }
  if (a === "edactive") { S.ed.active = el.checked; render(); }
});
let ft = null;
document.addEventListener("input", e => {
  const el = e.target;
  if (el.dataset && el.dataset.bind) { let v = el.value; if (el.dataset.bind === "ed.target") v = +v; setPath(S, el.dataset.bind, v); return; }
  if (el.dataset && el.dataset.act === "ftext") { S.F.text = el.value; S.F.page = 1; clearTimeout(ft); ft = setTimeout(() => { render(); const i = $("q"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); }
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && !S.user && e.target.dataset && e.target.dataset.bind) { const b = document.querySelector('[data-act=dologin],[data-act=dosignup]'); if (b) b.click(); } if (!S.lb) return; if (e.key === "Escape") { S.lb = null; render(); } if (e.key === "ArrowRight") lbMove(1); if (e.key === "ArrowLeft") lbMove(-1); });
document.addEventListener("touchstart", e => { if (S.lb) tx = e.touches[0].clientX; }, { passive: true });
document.addEventListener("touchend", e => { if (S.lb && tx != null) { const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 60) lbMove(dx < 0 ? 1 : -1); } tx = null; }, { passive: true });
addEventListener("online", () => { B.flush().then(() => load(true)); paintChips(); }); addEventListener("offline", paintChips);
document.addEventListener("visibilitychange", () => { if (!document.hidden && S.W && S.W.phase === "step" && !S.stream && !S.W.camErr && S.W.items[S.W.i].p) openCam(); });
if ("serviceWorker" in navigator && B.mode !== "demo") navigator.serviceWorker.register("sw.js").catch(() => {});

(async () => {
  applyTheme(); await B.init(); startGPS(); if (!(B.cached && B.cached())) render();
  const cu = B.cached && B.cached();
  if (cu) {   // ล็อกอินค้างไว้: แสดงหน้าเดิมทันที แล้วตรวจกับเซิร์ฟเวอร์เบื้องหลัง
    S.user = cu; const st = ls.get("tab"); S.tab = ["home", "check", "photos", "dash", "learn"].includes(st) || (st === "admin" && isAdmin()) ? st : "home";
    try { const ac = JSON.parse(ls.get("areasCache") || "null"); if (ac && ac.length) S.areas = ac; } catch (e) {}
    render();
    try { const u = await B.restore(); if (u) { S.user = u; await afterLogin(true); if (S.tab === "learn") loadLearn(); } else forceLogout(); }
    catch (e) { /* ออฟไลน์/เซิร์ฟเวอร์ช้า: ใช้ข้อมูลที่จำไว้ต่อ */ S.pending = await B.pending().catch(() => 0); render(); }
  } else { const u = await B.restore().catch(() => null); if (u) { S.user = u; await afterLogin(); } else render(); }
  setInterval(() => { if (S.user && !S.W) B.pending().then(n => { S.pending = n; paintChips(); }); }, 15000);
})();
window.__app = { S, load, render, startWizard };
})();

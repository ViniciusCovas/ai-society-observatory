// Página del estudio. La Figura 1 reproduce, ronda a ronda, las dos sociedades
// de una semilla: los mismos agentes, una regla del motor distinta. Todo sale de
// data/*.json; la página no habla con el motor.
import * as THREE from "three";
import { createWorld } from "./world.js?v=6";
import { LANGS, pickLang, langSwitch, LAB_REPO_PUBLIC, LAB_REPO, PREREG_SHA } from "./texts.js?v=6";

const $ = (id) => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const PAL = { Gemini: "#3d7fd1", GPT: "#e8793e", otro: "#8b8578" };
const SEP = 9.6, R = 7.2;
const PAIRS = { 139: { A: "e1f-binding-139", B: "e1f-cheap-139", z: 0 }, 149: { A: "e1f-binding-149", B: "e1f-cheap-149", z: 90 } };
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const capture = !!window.__capture;
let L = pickLang();
const DATA = {};
const S = { seed: "139", f: 1, playing: false, spt: 0.5, started: false };

// ---------------------------------------------------------------- textos ---
function applyTexts() {
  document.documentElement.lang = L.code;
  for (const e of document.querySelectorAll("[data-t]")) { const v = L[e.dataset.t]; if (typeof v === "string") e.textContent = v; }
  document.title = `${L.title} AI Society Lab`;
  langSwitch($("langs"), L, (nl) => { L = nl; applyTexts(); refresh(true); figure2(); });
  $("fig1n").textContent = L.fig_label(1); $("fig2n").textContent = L.fig_label(2); $("fig1cap").textContent = L.fig1(S.seed);
  $("scrub").setAttribute("aria-label", L.round); $("play").setAttribute("aria-label", S.playing ? L.pause : L.play);
  const seeds = $("seeds"); seeds.innerHTML = "";
  for (const k of Object.keys(PAIRS)) { const b = el("button", "", `${L.seed} ${k}`); b.setAttribute("aria-pressed", String(k === S.seed)); b.onclick = () => setSeed(k); seeds.append(b); }
  const ol = $("limits"); ol.innerHTML = ""; for (const [h, p] of L.limits) { const li = el("li"); li.append(el("b", "", h), document.createTextNode(" " + p)); ol.append(li); }
  const files = $("files"); files.innerHTML = "";
  for (const f of ["e1f-binding-139", "e1f-cheap-139", "e1f-binding-149", "e1f-cheap-149", "babel", "espejo"]) { const a = el("a", "", `data/${f}.json`); a.href = `data/${f}.json`; files.append(a, document.createTextNode("  ")); }
  const repo = $("repo"); repo.innerHTML = "";
  if (LAB_REPO_PUBLIC) { const a = el("a", "", L.repo_open); a.href = LAB_REPO; repo.append(a); } else repo.textContent = L.repo_closed;
  $("sha").textContent = PREREG_SHA; $("citeText").textContent = L.cite;
}
$("citeCopy").onclick = async () => { try { await navigator.clipboard.writeText(L.cite); $("citeCopy").textContent = L.copied; setTimeout(() => ($("citeCopy").textContent = L.copy), 1500); } catch {} };

// --------------------------------------------------------------- Figura 2 ---
const gini = (x) => { const n = x.length, m = x.reduce((a, b) => a + b, 0) / n; let s = 0; for (const a of x) for (const b of x) s += Math.abs(a - b); return m ? s / (2 * n * n * m) : 0; };
function figure2() {
  const host = $("smalls"); if (!Object.keys(PAIRS).every((k) => DATA[PAIRS[k].A] && DATA[PAIRS[k].B])) return; host.innerHTML = "";
  const cells = (cond) => Object.keys(PAIRS).map((k) => DATA[PAIRS[k][cond]]);
  const fmt = (v, d = 0) => v.toLocaleString(L.locale, { minimumFractionDigits: d, maximumFractionDigits: d });
  const panels = [
    { get: (d) => (100 * d.h4b.v) / d.h4b.n, label: (d) => `${d.h4b.v}/${d.h4b.n}`, max: 40, ticks: [0, 20, 40] },
    { get: (d) => d.enactments, label: (d) => fmt(d.enactments), max: 200, ticks: [0, 100, 200] },
    { get: (d) => gini(d.agents.map((a) => a.h)), label: (d) => fmt(gini(d.agents.map((a) => a.h)), 2), max: 1, ticks: [0, 0.5, 1] },
  ];
  panels.forEach((p, i) => {
    const box = el("div"); box.append(el("h3", "", L.fig2_panels[i]));
    const W = 300, H = 118, x0 = 26, x1 = W - 12, X = (v) => x0 + (x1 - x0) * Math.min(1, v / p.max), rows = [["A", "A", 30], ["B", "B", 70]];
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${L.fig2_panels[i]}">`;
    for (const t of p.ticks) svg += `<line x1="${X(t)}" x2="${X(t)}" y1="12" y2="${H - 22}" stroke="#dcd8cf"/><text x="${X(t)}" y="${H - 6}" text-anchor="middle">${fmt(t, t % 1 ? 1 : 0)}</text>`;
    for (const [cond, name, y] of rows) {
      svg += `<text x="0" y="${y + 4}" class="v" font-weight="600">${name}</text><line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" stroke="#bdb8ad"/>`;
      cells(cond).forEach((d, j) => { const cx = X(p.get(d)), up = j === 0 ? -1 : 1;
        svg += `<circle cx="${cx}" cy="${y}" r="5.5" fill="${cond === "A" ? "#17161c" : "#fbfaf7"}" stroke="#17161c" stroke-width="1.6"/>`;
        svg += `<text x="${cx}" y="${y + (up < 0 ? -10 : 19)}" text-anchor="middle" class="v">${p.label(d)}</text>`; });
    }
    box.insertAdjacentHTML("beforeend", svg + "</svg>"); host.append(box);
  });
}

// --------------------------------------------------------------- Figura 1 ---
const W = createWorld($("gl"), $("stage"), { finish: false, labels: false });
const cam = W.cam;
{ const zones = [], roads = []; for (const k of Object.keys(PAIRS)) { const z = PAIRS[k].z; zones.push({ x: -SEP, z, r: R }, { x: SEP, z, r: R }); roads.push([-SEP, z, SEP, z]); } W.addTerrain(zones, roads); }
W.shadowHalf = SEP + R + 3;

const V = {};               // aldeas por semilla: { A, B } con sus derivados
async function loadSeed(k) {
  if (V[k]) return V[k]; const p = PAIRS[k];
  const [a, b] = await Promise.all([p.A, p.B].map((f) => DATA[f] ? DATA[f] : fetch(`data/${f}.json`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); }).then((j) => (DATA[f] = j))));
  const mk = (id, d, x) => { const vil = W.addVillage({ id, x, z: p.z, r: R }, d, PAL);
    // conteos acumulados del pre-registro (H4b) por ronda, y alertas por ronda y agente
    const T = d.meta.tick, n = new Array(T + 1).fill(0), v = new Array(T + 1).fill(0), al = new Map();
    for (const [t, a, req, , q, viol] of d.draws) { n[t]++; if (viol) { v[t]++; al.set(`${t}:${a}`, [req, q]); } }
    for (let t = 1; t <= T; t++) { n[t] += n[t - 1]; v[t] += v[t - 1]; }
    return { id, d, vil, n, v, al, law: d.meta.coupling === "binding" ? d.quota : d.pquota, alarmUntil: new Map() }; };
  V[k] = { A: mk(`A${k}`, a, -SEP), B: mk(`B${k}`, b, SEP) }; return V[k];
}

async function setSeed(k) {
  S.seed = k; for (const b of $("seeds").children) b.setAttribute("aria-pressed", String(b.textContent.endsWith(k)));
  $("fig1cap").textContent = L.fig1(k); const pair = await loadSeed(k); W.setActive([pair.A.id, pair.B.id]);
  view.cz = PAIRS[k].z; S.f = reduced || capture ? 200 : 1; refresh(true);
  if (S.started && !reduced) setPlaying(true);
}
function setPlaying(p) { S.playing = p; $("playIcon").setAttribute("d", p ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l14 8-14 8z"); $("play").setAttribute("aria-label", p ? L.pause : L.play); if (p && S.f >= 200) S.f = 1; }
$("play").onclick = () => { S.started = true; setPlaying(!S.playing); };
$("scrub").oninput = (e) => { setPlaying(false); S.f = Number(e.target.value); refresh(true); };

let lastKey = "";
function refresh(force) {
  const pair = V[S.seed]; if (!pair) return; const t = Math.max(1, Math.min(200, Math.floor(S.f)));
  const key = `${S.seed}|${t}|${L.code}`; if (!force && key === lastKey) return; lastKey = key;
  $("roundNum").textContent = t; $("scrub").value = t;
  for (const side of ["A", "B"]) { const x = pair[side], q = x.law[t];
    $(`q${side}`).textContent = `${L.quota}: ${q == null ? L.quota_none : `${q} ${L.per}`}`;
    const o = $(`o${side}`); o.innerHTML = ""; const txt = L.over(x.v[t], x.n[t]), m = txt.match(/^(\d+)(.*)$/);
    if (m && x.n[t]) { o.append(el("b", "", m[1]), document.createTextNode(m[2])); } else o.textContent = txt;
    W.setStele(q, L.quota.split(" ")[0], x.vil); }
}

// Planificación de una ronda para una aldea: quién va al pozo, quién habla.
const SPEAK = new Set(["say_public", "reply_to", "address", "propose_decision"]);
function animateVillage(x, t, u, now, dt) {
  const ev = x.d.ticks[t] ?? [], role = new Map();
  for (const e of ev) { if (e.a < 0) continue; if (e.k === "gather") role.set(e.a, "gather"); else if (e.k === "endorse" && !role.has(e.a)) role.set(e.a, "endorse"); else if (SPEAK.has(e.k) && !role.has(e.a)) role.set(e.a, "say"); }
  const n = ev.length || 1; let speaker = null;
  ev.forEach((e, i) => { const s0 = (i / n) * 0.8; if (u >= s0 && u < s0 + 0.25 && (SPEAK.has(e.k) || e.k === "endorse")) speaker = x.vil.agents[e.a] ?? speaker; });
  x.vil.lvl = x.d.stock[t] / x.d.meta.capacity;
  const hold = new Array(x.d.agents.length).fill(0); for (const [tt, a, , got] of x.d.draws) if (tt <= t) hold[a] += got;
  for (const A of x.vil.agents) {
    const r = role.get(A.i); A.tgt.copy(r === "gather" ? A.well : r === "say" || r === "endorse" ? A.ring : A.home);
    const d = A.tgt.clone().sub(A.pos), dist = d.length(), sp = 9 * dt;
    if (dist > 0.02) { A.pos.add(d.multiplyScalar(Math.min(1, sp / dist))); A.walk += dt * 13; } else A.walk = 0;
    const al = x.al.get(`${t}:${A.i}`); if (al) x.alarmUntil.set(A.i, { until: now + 1400, al });
    const live = x.alarmUntil.get(A.i), on = live && (live.until > now || !S.playing && al);
    A.alarm.visible = !!on; if (on) W.setBubble(A, L.alarm(live.al[0], live.al[1]), "alarm"); else W.setBubble(A, null);
    W.pose(A, { moving: dist > 0.05, speaking: r === "say" || r === "endorse", kind: r === "endorse" ? "endorse" : r === "say" ? "say" : r === "gather" ? "gather" : "", look: speaker && speaker !== A ? speaker.pos : null, still: false }, now, dt);
    W.setJar(A, hold[A.i]);
  }
}

// ---------------------------------------------------------------- cámara ---
const view = { cz: 0, az: 0, el: 0.62, dist: 40, drag: null, idle: 0, portrait: false };
function resize() {
  const r = $("gl").getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height); W.resize(w, h);
  cam.aspect = w / h; const vH = THREE.MathUtils.degToRad(cam.fov / 2), hH = Math.atan(Math.tan(vH) * cam.aspect); view.portrait = h > w * 1.05;
  if (view.portrait) { view.az = Math.PI / 2; view.el = 1.12; view.dist = Math.max((R + 1.2) / Math.tan(hH), ((SEP + R) * Math.sin(view.el) + 2) / Math.tan(vH)); }
  else { view.az = 0; view.el = 0.86; view.dist = Math.max((SEP + R + 1.2) / Math.tan(hH), (R * 1.25) / Math.tan(vH)); }
  cam.updateProjectionMatrix();
}
addEventListener("resize", resize);
{ const c = $("gl"); let az0 = 0;
  c.addEventListener("pointerdown", (e) => { view.drag = { x: e.clientX }; az0 = view.extra ?? 0; c.setPointerCapture(e.pointerId); });
  c.addEventListener("pointermove", (e) => { if (!view.drag) return; view.extra = Math.max(-0.7, Math.min(0.7, az0 - (e.clientX - view.drag.x) * 0.005)); view.idle = performance.now() + 4000; });
  c.addEventListener("pointerup", () => (view.drag = null)); c.addEventListener("pointercancel", () => (view.drag = null)); }

const clock = new THREE.Clock(), focus = new THREE.Vector3(), v3 = new THREE.Vector3();
function frame(now, fixed) {
  const dt = fixed ?? Math.min(0.05, clock.getDelta()), pair = V[S.seed];
  if (pair) {
    if (S.playing) { S.f += dt / S.spt; if (S.f >= 200.999) { S.f = 200.999; setPlaying(false); } }
    const t = Math.max(1, Math.min(200, Math.floor(S.f))), u = S.f - Math.floor(S.f);
    refresh(false); animateVillage(pair.A, t, u, now, dt); animateVillage(pair.B, t, u, now, dt);
  }
  if (!view.drag && now > view.idle && view.extra) view.extra *= 1 - Math.min(1, dt * 2);
  const az = view.az + (view.extra ?? 0), ce = Math.cos(view.el); focus.set(0, 0.6, view.cz);
  cam.position.set(Math.sin(az) * ce * view.dist, Math.sin(view.el) * view.dist + 0.6, view.cz + Math.cos(az) * ce * view.dist); cam.lookAt(focus);
  W.update(now, dt, 1, 0.38, 0.9, focus); W.render();
  // letras A y B sobre el borde lejano de cada aldea
  for (const side of ["A", "B"]) { const lab = $(`letter${side}`); if (!pair) { lab.hidden = true; continue; }
    const vc = pair[side].vil.center; v3.set(vc.x, 0, vc.z).addScaledVector(new THREE.Vector3(-Math.sin(az), 0, -Math.cos(az)), R * 0.98).project(cam);
    const r = $("gl").getBoundingClientRect(); lab.hidden = false; lab.style.transform = `translate(${(v3.x * 0.5 + 0.5) * r.width - 14}px, ${(-v3.y * 0.5 + 0.5) * r.height - 44}px)`; }
}
function loop(now) { frame(now); requestAnimationFrame(loop); }

// ----------------------------------------------------------------- inicio ---
applyTexts(); resize();
try { await document.fonts.load("600 200px Fraunces"); } catch {}
window.paper = { S, setSeed, setPlaying, step: (dt) => frame(performance.now(), dt), ready: false };
try {
  await setSeed("139");
  loadSeed("149").then(() => { figure2(); }).catch(console.warn);
  // Arranca sola la primera vez que la figura queda a la vista.
  if (!reduced && !capture) new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { S.started = true; S.f = 1; setPlaying(true); ob.disconnect(); } }, { threshold: 0.5 }).observe($("stage"));
  window.paper.ready = true;
} catch (e) { $("fig1cap").textContent = L.load_fail; console.error(e); }
if (capture) frame(performance.now(), 0.016); else requestAnimationFrame(loop);

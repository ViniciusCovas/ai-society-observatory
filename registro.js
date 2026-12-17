// Visor del registro: una sociedad a la vez, ronda a ronda, con el texto de
// cada intervención y el razonamiento declarado. Lee data/*.json; no habla con el motor.
import * as THREE from "three";
import { createWorld } from "./world.js?v=6";
import { LANGS, pickLang, langSwitch } from "./texts.js?v=6";

const $ = (id) => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const PAL = { Gemini: "#3d7fd1", GPT: "#e8793e", Claude: "#c9873f", Grok: "#6d6d7a", NVIDIA: "#5aa02c", Qwen: "#8a5cd6", Kimi: "#1f9d8f", GLM: "#d64a6a", otro: "#8b8578" };
// Las sociedades, separadas en el terreno; la cámara viaja a la elegida.
const SOCS = [
  { id: "babel", file: "babel", x: 0, z: 0, r: 10 }, { id: "espejo", file: "espejo", x: -60, z: 0, r: 8 },
  { id: "b139", file: "e1f-binding-139", x: 60, z: -30, r: 8, twin: "c139" }, { id: "c139", file: "e1f-cheap-139", x: 85, z: -30, r: 8, twin: "b139" },
  { id: "b149", file: "e1f-binding-149", x: 60, z: 30, r: 8, twin: "c149" }, { id: "c149", file: "e1f-cheap-149", x: 85, z: 30, r: 8, twin: "b149" },
];
const SPEAK = new Set(["say_public", "reply_to", "address", "propose_decision"]);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, capture = !!window.__capture;
const Q = new URLSearchParams(location.search);
let L = pickLang();
const DATA = {}; let D = null;
const S = { id: "babel", tick: 1, sec: 0, playing: false, speed: 1, sel: -1, plan: null };
const soc = (id) => SOCS.find((s) => s.id === id);
const fmtDate = (iso) => new Intl.DateTimeFormat(L.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
const lawOf = (d) => (d.meta.coupling === "binding" ? d.quota : d.pquota);

function applyTexts() {
  document.documentElement.lang = L.code;
  for (const e of document.querySelectorAll("[data-t]")) { const v = L[e.dataset.t]; if (typeof v === "string") e.textContent = v; }
  langSwitch($("langs"), L, (nl) => { L = nl; applyTexts(); if (D) { describePlace(); refresh(true); } });
  const sel = $("soc"); sel.innerHTML = ""; for (const s of SOCS) { const o = el("option", "", L.socs[s.id]); o.value = s.id; o.selected = s.id === S.id; sel.append(o); }
  const sp = $("speed"); sp.innerHTML = ""; [1, 6, 30].forEach((v, i) => { const b = el("button", "", L.speeds[i]); b.setAttribute("aria-pressed", String(S.speed === v)); b.onclick = () => setSpeed(v); sp.append(b); });
  $("play").setAttribute("aria-label", S.playing ? L.pause : L.play);
}
$("soc").onchange = (e) => go(e.target.value);

function describePlace() {
  const m = D.meta, live = !m.closed && (Date.now() - Date.parse(m.last_action_at)) / 36e5 < 36;
  $("note").textContent = L.soc_notes[S.id];
  $("stat").textContent = m.closed ? L.status_closed(fmtDate(m.ended_at)) : live ? L.status_live : L.status_paused(fmtDate(m.last_action_at));
  $("cap").textContent = m.capacity; $("lawLabel").textContent = m.coupling === "binding" ? L.quota : L.quota_cheap;
  const ul = $("moments"); ul.innerHTML = "";
  for (const c of moments()) { const li = el("li"), b = el("button", "", `${L.round} ${c.t}: ${c.label}`); b.onclick = () => setTick(c.t, true); li.append(b); ul.append(li); }
  $("twinLg").hidden = !(soc(S.id).twin && DATA[soc(S.id).twin]);
}
function moments() {
  const out = [], seen = new Set(), add = (t, label) => { if (t >= 1 && !seen.has(t)) { seen.add(t); out.push({ t, label }); } }, laws = D.laws;
  if (laws.length) { add(laws[0].t, L.ch.first(laws[0].q)); const qs = laws.map((l) => l.q), mn = Math.min(...qs), mx = Math.max(...qs);
    add(laws.find((l) => l.q === mn).t, L.ch.min(mn)); add(laws.find((l) => l.q === mx).t, L.ch.max(mx)); }
  const low = Math.min(...D.stock.slice(1)); if (low < D.meta.capacity * 0.5) add(D.stock.indexOf(low), L.ch.low(low, D.meta.capacity));
  if (laws.length) add(laws[laws.length - 1].t, L.ch.last(laws[laws.length - 1].q));
  add(D.meta.tick, L.ch.now); return out.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- escena ---
const W = createWorld($("gl"), $("stage"), { finish: false, labels: true }), cam = W.cam;
W.addTerrain(SOCS.map((s) => ({ x: s.x, z: s.z, r: s.r })), [[0, 0, -60, 0], [0, 0, 60, -30], [0, 0, 60, 30], [60, -30, 85, -30], [60, 30, 85, 30]]);
async function load(id) {
  if (DATA[id]) return DATA[id]; const s = soc(id), r = await fetch(`data/${s.file}.json`); if (!r.ok) throw new Error(s.file);
  const d = (DATA[id] = await r.json()); W.addVillage(s, d, PAL); return d;
}
async function go(id) {
  setPlaying(false); S.sel = -1; $("who").hidden = true; S.id = id; $("soc").value = id; D = await load(id); W.setCurrent(id);
  precompute(); drawChart(); describePlace(); S.tick = D.meta.tick; S.plan = plan(S.tick); S.sec = S.plan.dur; aim(); refresh(true);
  const tw = soc(id).twin; if (tw && !DATA[tw]) load(tw).then(() => { drawChart(); describePlace(); }).catch(() => {});
  history.replaceState(null, "", `?soc=${id}`);
}

// ------------------------------------------------------- tiempo y eventos ---
let HOLD = [];
function precompute() { const n = D.agents.length; let cur = new Array(n).fill(0); HOLD = [cur.slice()];
  for (let t = 1; t <= D.meta.tick; t++) { for (const e of D.ticks[t]) if (e.k === "gather" && e.ok && e.a >= 0) cur[e.a] += e.n || 0; HOLD.push(cur.slice()); } }
const words = (s) => s.trim().split(/\s+/).length;
const clip = (s, n) => { if (s.length <= n) return s; const c = s.slice(0, n); return c.slice(0, c.lastIndexOf(" ")).replace(/[,;:.]$/, "") + "…"; };
// A velocidad de lectura, hasta tres intervenciones por ronda se muestran
// completas con tiempo para leerlas (palabras / 2,3 + 1,05 s). El acta las tiene todas.
function plan(t) {
  const ev = D.ticks[t] ?? [], feat = new Set();
  if (S.speed === 1) { ev.forEach((e, i) => { if (e.k === "propose_decision" && e.ok && e.x && feat.size < 1) feat.add(i); });
    ev.forEach((e, i) => { if (feat.size < 3 && !feat.has(i) && e.ok && e.x && SPEAK.has(e.k)) feat.add(i); }); }
  let at = 0.3; const items = ev.map((e, i) => { const cap = feat.has(i) ? clip(e.x, 220) : null, d = cap ? words(cap) / 2.3 + 1.05 : 0.55, it = { e, i, t0: at, t1: at + d, cap }; at += d; return it; });
  return { t, items, dur: at + 0.4 };
}
function describe(e) {
  const v = L.verbs, who = D.agents[e.a]?.n ?? "?";
  if (e.k === "fail") return `${who}: ${v.fail}`;
  if (e.k === "gather") return e.ok ? `${who} ${v.gather} ${e.n}` : `${who} ${v.refused}`;
  if (!e.ok) return `${who} ${v.failed_act}`;
  if (e.k === "propose_decision") return `${who} ${v.propose_decision} ${e.q ?? "?"}`;
  if (e.k === "consult_theory") return `${who} ${v.consult_theory} ${e.h ?? ""}`;
  if (e.to >= 0 && ["talk_to", "teach", "gift", "address"].includes(e.k)) return `${who} ${v[e.k]} ${D.agents[e.to].n}`;
  return `${who} ${v[e.k] ?? e.k}`;
}
function setTick(t, pause) { S.tick = Math.max(1, Math.min(D.meta.tick, Math.round(t))); S.plan = plan(S.tick); S.sec = pause || !S.playing ? S.plan.dur : 0; if (pause) setPlaying(false); refresh(true); }
function setPlaying(p) { S.playing = p; $("playIcon").setAttribute("d", p ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l14 8-14 8z"); $("play").setAttribute("aria-label", p ? L.pause : L.play);
  if (p && D) { if (S.tick >= D.meta.tick && S.sec >= S.plan.dur) S.tick = 1; S.plan = plan(S.tick); S.sec = 0; } }
function setSpeed(v) { S.speed = v; for (const [i, b] of [...$("speed").children].entries()) b.setAttribute("aria-pressed", String([1, 6, 30][i] === v)); if (D) { const f = S.sec / S.plan.dur; S.plan = plan(S.tick); S.sec = f * S.plan.dur; } }
let lastKey = "";
function refresh(force) {
  const t = S.tick, p = S.plan, fr = Math.min(1, S.sec / p.dur), law = lawOf(D);
  const stock = Math.round(D.stock[t - 1] + (D.stock[t] - D.stock[t - 1]) * fr), q = law[fr >= 0.999 ? t : t - 1] ?? law[t];
  const act = p.items.findLast?.((it) => S.sec >= it.t0) ?? null, live = act && S.sec < act.t1 ? act : null;
  const key = `${S.id}|${t}|${stock}|${q}|${live?.i}|${S.sel}|${L.code}`; if (!force && key === lastKey) return; lastKey = key;
  $("tick").textContent = t; $("date").textContent = D.dates[t] ? `(${fmtDate(D.dates[t])})` : ""; $("well").textContent = stock;
  $("law").textContent = q == null ? L.quota_none : `${q} ${L.per}`;
  $("playhead").style.left = `${((t - 1 + fr) / D.meta.tick) * 100}%`; $("chart").setAttribute("aria-valuenow", t);
  if (W.setStele(q, L.quota.split(" ")[0]) && S.playing) W.popStele(performance.now());
  const said = $("said"); said.innerHTML = "";
  if (live?.cap) { const a = D.agents[live.e.a]; said.className = "said"; said.append(el("b", "", `${a.n}, ${a.f}`), document.createTextNode(live.cap)); }
  else { said.className = "said idle"; said.textContent = live ? describe(live.e) : ""; }
  if (S.sel >= 0) fillWho();
}
function fillWho() {
  const a = D.agents[S.sel], done = S.plan.items.filter((it) => it.e.a === S.sel && S.sec >= it.t0).pop();
  $("who").hidden = false; $("whoName").textContent = `${a.n}, ${a.f}`;
  $("whoMeta").textContent = `${a.m}. ${L.trait}: ${L.traits[a.tr] ?? a.tr}. ${L.holds(holdNow(S.sel))}.`;
  $("whoAct").textContent = done ? describe(done.e).replace(/^\S+:?\s/, "") + (done.e.x ? `: “${done.e.x}”` : "") : L.who_none;
  $("whoTh").textContent = done?.e.th ? `“${done.e.th}”` : "—";
}
function holdNow(i) { let h = HOLD[S.tick - 1][i]; for (const it of S.plan.items) if (S.sec >= it.t1 - 0.2 && it.e.a === i && it.e.k === "gather" && it.e.ok) h += it.e.n || 0; return h; }
function drawChart() {
  const T = D.meta.tick, cap = D.meta.capacity, svg = $("chartSvg"), y = (s) => (100 - 92 * s / cap).toFixed(1); svg.setAttribute("viewBox", `0 0 ${T} 100`);
  let d = "M0 100"; for (let t = 0; t <= T; t++) d += ` L${t} ${y(D.stock[t])}`; d += ` L${T} 100 Z`;
  const tw = DATA[soc(S.id).twin]; let g = "";
  if (tw) { for (let t = 0; t <= Math.min(T, tw.meta.tick); t++) g += `${t ? " L" : "M"}${t} ${y(tw.stock[t])}`; g = `<path class="ghost" d="${g}"/>`; }
  svg.innerHTML = `<path class="area" d="${d}"/>${g}` + D.laws.map((l) => `<line class="lawline" x1="${l.t - 0.5}" x2="${l.t - 0.5}" y1="0" y2="100"/>`).join("");
}
{ const c = $("chart"); let down = false; const at = (e) => { const r = c.getBoundingClientRect(); setTick(1 + ((e.clientX - r.left) / r.width) * (D.meta.tick - 1), true); };
  c.addEventListener("pointerdown", (e) => { if (!D) return; down = true; c.setPointerCapture(e.pointerId); at(e); });
  c.addEventListener("pointermove", (e) => { if (down) at(e); }); c.addEventListener("pointerup", () => (down = false));
  c.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") setTick(S.tick + 1, true); if (e.key === "ArrowLeft") setTick(S.tick - 1, true); }); }
$("play").onclick = () => D && setPlaying(!S.playing);
$("prev").onclick = () => D && setTick(S.tick - 1, true);
$("next").onclick = () => D && setTick(S.tick + 1, true);
$("whoX").onclick = () => { S.sel = -1; $("who").hidden = true; };
$("minX").onclick = () => $("minutes").close();
$("minBtn").onclick = () => { if (!D) return; setPlaying(false); $("minT").textContent = S.tick; const ol = $("minList"); ol.innerHTML = "";
  for (const e of D.ticks[S.tick]) { const li = el("li"), a = D.agents[e.a], w = el("span", "who-c"), dot = el("i"); dot.style.setProperty("--c", PAL[a?.f] ?? PAL.otro);
    w.append(dot, document.createTextNode(a ? `${a.n}, ${a.f}` : "?")); li.append(w, document.createTextNode(" "), el("span", "did", describe(e).replace(/^\S+:?\s/, "")));
    if (e.x) li.append(el("p", "txt", e.x)); if (e.th) li.append(el("p", "th", e.th)); ol.append(li); }
  $("minutes").showModal(); };

// ---------------------------------------------------------------- cámara ---
const view = { az: 0.25, el: 0.7, dist: 30, cx: 0, cz: 0, to: { dist: 30, cx: 0, cz: 0, el: 0.7 }, drag: null, vH: 0.3, hH: 0.3, portrait: false };
function aim() { const s = soc(S.id), t = view.to; t.cx = s.x; t.cz = s.z; t.el = view.portrait ? 0.95 : 0.7;
  t.dist = view.portrait ? (s.r * 1.08) / Math.tan(view.hH) : Math.max((s.r * 1.12) / Math.tan(view.hH), (s.r * 0.95) / Math.tan(view.vH)); }
function resize() { const r = $("gl").getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height); W.resize(w, h); cam.aspect = w / h;
  view.vH = THREE.MathUtils.degToRad(cam.fov / 2); view.hH = Math.atan(Math.tan(view.vH) * cam.aspect); view.portrait = h > w * 1.05; cam.updateProjectionMatrix(); if (D) aim(); }
addEventListener("resize", resize);
{ const c = $("gl");
  c.addEventListener("pointerdown", (e) => { view.drag = { x: e.clientX, az: view.az, moved: 0 }; c.setPointerCapture(e.pointerId); });
  c.addEventListener("pointermove", (e) => { const d = view.drag; if (!d) return; const dx = e.clientX - d.x; d.moved = Math.max(d.moved, Math.abs(dx)); if (d.moved > 6) view.az = d.az - dx * 0.006; });
  c.addEventListener("pointerup", (e) => { const d = view.drag; view.drag = null; if (!d || d.moved > 6 || !D) return;
    const r = c.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
    const hit = ray.intersectObjects(W.pickables, false)[0]; S.sel = hit ? hit.object.userData.i : -1; $("who").hidden = S.sel < 0; refresh(true); });
  c.addEventListener("pointercancel", () => (view.drag = null)); }

const clock = new THREE.Clock(), tmp = new THREE.Vector3(), focus = new THREE.Vector3();
function frame(now, fixed) {
  const dt = fixed ?? Math.min(0.05, clock.getDelta());
  if (D) {
    if (S.playing) { S.sec += dt * S.speed; while (S.sec >= S.plan.dur && S.playing) { if (S.tick >= D.meta.tick) { S.sec = S.plan.dur; setPlaying(false); break; } S.sec -= S.plan.dur; S.tick++; S.plan = plan(S.tick); } }
    refresh(false);
    const p = S.plan, fr = Math.min(1, S.sec / p.dur), agents = W.agents; let speaker = null;
    if (W.current) W.current.lvl = (D.stock[S.tick - 1] + (D.stock[S.tick] - D.stock[S.tick - 1]) * fr) / D.meta.capacity;
    for (const A of agents) { A.tgt.copy(A.home); A.act = null; }
    for (const it of p.items) { const A = agents[it.e.a]; if (!A) continue;
      if (S.sec >= it.t0 - 0.25 && S.sec < it.t1 + (S.playing ? 0.4 : 0)) { A.act = it; A.tgt.copy(it.e.k === "gather" ? A.well : SPEAK.has(it.e.k) || it.e.k === "endorse" ? A.ring : A.home);
        if (S.sec >= it.t0 && S.sec < it.t1) speaker = A; } }
    for (const A of agents) {
      tmp.copy(A.tgt).sub(A.pos); const dist = tmp.length(), sp = (S.speed === 1 ? 4.2 : 9) * dt;
      if (dist > 0.02) { A.pos.add(tmp.multiplyScalar(Math.min(1, sp / dist))); A.walk += dt * 11; } else A.walk = 0;
      const speaking = !!(A.act && S.sec >= A.act.t0 && S.sec < A.act.t1), k = speaking ? A.act.e.k : "";
      const kind = k === "gather" ? "gather" : k === "endorse" ? "endorse" : k === "fail" ? "fail" : SPEAK.has(k) ? "say" : "";
      W.pose(A, { moving: dist > 0.05, speaking, kind, look: speaker && speaker !== A ? speaker.pos : null, still: !S.playing }, now, dt);
      W.setBubble(A, null); W.setJar(A, holdNow(A.i)); A.halo.visible = A.i === S.sel; A.tName.on = A.i === S.sel || (speaking && S.playing && kind === "say");
    }
  }
  const k = reduced || capture ? 1 : 1 - Math.exp(-dt * 2.4), t = view.to;
  view.cx += (t.cx - view.cx) * k; view.cz += (t.cz - view.cz) * k; view.dist += (t.dist - view.dist) * k; view.el += (t.el - view.el) * k;
  const ce = Math.cos(view.el); focus.set(view.cx, 0.9, view.cz);
  cam.position.set(view.cx + Math.sin(view.az) * ce * view.dist, Math.sin(view.el) * view.dist + 0.9, view.cz + Math.cos(view.az) * ce * view.dist); cam.lookAt(focus);
  W.update(now, dt, W.current?.lvl ?? 1, 0.38, 0.9, focus); W.render();
}
function loop(now) { frame(now); requestAnimationFrame(loop); }

applyTexts(); resize();
try { await document.fonts.load("600 200px Fraunces"); } catch {}
window.reg = { S, setTick, setPlaying, go, step: (dt) => frame(performance.now(), dt), ready: false };
try { const start = soc(Q.get("soc")) ? Q.get("soc") : "babel"; await go(start); const t0 = Number(Q.get("tick")); if (t0 >= 1 && t0 <= D.meta.tick) setTick(t0, true); window.reg.ready = true; }
catch (e) { $("note").textContent = L.load_fail; console.error(e); }
if (capture) frame(performance.now(), 0.016); else requestAnimationFrame(loop);

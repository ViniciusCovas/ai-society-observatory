// BABEL en 3D: la plaza, el pozo y sus dieciséis habitantes, reproducidos
// desde el registro (data/babel.json). Solo lectura: esta página no habla con
// el motor, no puede escribir ni gastar.
import * as THREE from "three";
import { createWorld } from "./world.js?v=4";
import { LANGS, pickLang, STAGE1, LAB_REPO_PUBLIC, LAB_REPO } from "./babel-i18n.js";

const $ = (id) => document.getElementById(id);
const PAL = {
  Gemini: "#3d8bde", GPT: "#f07a3e", Claude: "#c9873f", Grok: "#6d6d7a",
  NVIDIA: "#5aa02c", Qwen: "#8a5cd6", Kimi: "#1f9d8f", GLM: "#d64a6a",
  Llama: "#2f6fb0", Mistral: "#e0a417", DeepSeek: "#7a4fd6", otro: "#8b8578",
};
const PUBLIC = new Set(["say_public", "reply_to", "address", "propose_decision"]);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

let L = pickLang();
let D = null;                       // el registro
const S = { tick: 1, sec: 0, playing: false, speed: 1, sel: -1, plan: null };

// ---------------------------------------------------------------- textos ---
function applyTexts() {
  document.documentElement.lang = L.code;
  for (const el of document.querySelectorAll("[data-t]")) {
    const v = L[el.dataset.t]; if (typeof v === "string") el.textContent = v;
  }
  const langs = $("langs"); langs.innerHTML = "";
  for (const k of Object.keys(LANGS)) {
    const b = document.createElement("button"); b.textContent = LANGS[k].name;
    if (LANGS[k] === L) b.className = "on";
    b.onclick = () => { L = LANGS[k]; try { localStorage.setItem("babel.lang", k); } catch {} applyTexts(); if (D) { renderStatic(); refreshUI(true); } };
    langs.append(b);
  }
  if (!D) $("statusText").textContent = L.loading;
}
const fmtDate = (iso) => new Intl.DateTimeFormat(L.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

function renderStatic() {
  const m = D.meta;
  // Estado: se deduce del registro, nunca se escribe a mano.
  const idleH = (Date.now() - Date.parse(m.last_action_at)) / 36e5;
  const live = idleH < 36;
  $("status").classList.toggle("live", live);
  $("statusText").textContent = live ? L.live : L.paused(fmtDate(m.last_action_at));
  $("wellCap").textContent = ` / ${m.capacity}`;
  $("axisR").textContent = `tick ${m.tick}`;
  $("chart").setAttribute("aria-valuemax", m.tick);

  const chips = $("chips"); chips.innerHTML = "";
  for (const c of chapters()) {
    const b = el("button"); b.append(el("b", "", `tick ${c.t}`), el("span", "", c.label));
    b.onclick = () => { setTick(c.t, true); $("stage").scrollIntoView({ behavior: reduced ? "auto" : "smooth" }); };
    chips.append(b);
  }
  const steps = $("steps"); steps.innerHTML = "";
  L.steps.forEach(([h, p], i) => { const d = el("article"); d.append(el("span", "num", String(i + 1)), el("h3", "", h), el("p", "", p)); steps.append(d); });

  const plots = $("plots"); plots.innerHTML = "";
  const series = [
    { key: "violations", val: ([a, b]) => 100 * a / b, show: ([a, b]) => `${(100 * a / b).toLocaleString(L.code, { maximumFractionDigits: 1 })} % (${L.plots[0][2](a, b)})`, max: 40, unit: "%" },
    { key: "enactments", val: (v) => v, show: (v) => String(v), max: 220, unit: "" },
    { key: "gini", val: (v) => v, show: (v) => v.toLocaleString(L.code, { minimumFractionDigits: 2 }), max: 1, unit: "" },
  ];
  series.forEach((s, i) => {
    const fig = el("figure"); const cap = el("figcaption");
    cap.append(el("span", i === 0 ? "tag conf" : "tag", L.plots[i][1]), el("h3", "", L.plots[i][0])); fig.append(cap);
    for (const cond of ["binding", "cheap"]) {
      const row = el("div", `row ${cond}`); row.append(el("span", "cond", L[`cond_${cond}`]));
      const track = el("div", "track");
      STAGE1[s.key][cond].forEach((v) => { const d = el("i"); d.style.left = `${Math.min(100, 100 * s.val(v) / s.max)}%`; track.append(d); });
      row.append(track, el("span", "vals", STAGE1[s.key][cond].map(s.show).join(L.code === "en" ? " and " : L.code === "pt" ? " e " : " y ")));
      fig.append(row);
    }
    const ax = el("div", "ax"); ax.append(el("span", "", "0"), el("span", "", `${s.max.toLocaleString(L.code)}${s.unit ? " " + s.unit : ""}`)); fig.append(ax);
    plots.append(fig);
  });

  const un = $("unknowns"); un.innerHTML = "";
  for (const [h, p] of L.unknowns(m)) { const li = el("li"); li.append(el("b", "", h), document.createTextNode(" " + p)); un.append(li); }
  const og = $("openGrid"); og.innerHTML = "";
  for (const [h, p, extra, href] of L.open(m)) {
    const a = el("article"); a.append(el("h3", "", h), el("p", "", p));
    if (extra) { const x = href ? el("a", "mono", extra) : el("p", "mono", extra); if (href) x.href = href; a.append(x); }
    og.append(a);
  }
  const repo = LAB_REPO_PUBLIC ? el("a", "repo", L.repo_open) : el("p", "repo", L.repo_soon);
  if (LAB_REPO_PUBLIC) repo.href = LAB_REPO; og.append(repo);
  $("citeText").textContent = L.cite;
}
$("citeCopy").onclick = async () => { try { await navigator.clipboard.writeText(L.cite); $("citeCopy").textContent = L.copied; setTimeout(() => ($("citeCopy").textContent = L.copy), 1600); } catch {} };

function chapters() {
  const out = [], seen = new Set(), add = (t, label) => { if (t >= 1 && !seen.has(t)) { seen.add(t); out.push({ t, label }); } };
  const laws = D.laws; if (laws.length) {
    add(laws[0].t, L.ch.first(laws[0].q));
    const qs = laws.map((l) => l.q), mn = Math.min(...qs), mx = Math.max(...qs);
    const lmin = laws.find((l) => l.q === mn), lmax = laws.find((l) => l.q === mx);
    if (lmin) add(lmin.t, L.ch.min(mn)); if (lmax) add(lmax.t, L.ch.max(mx));
  }
  const low = Math.min(...D.stock.slice(1)); if (low < D.meta.capacity * 0.5) add(D.stock.indexOf(low), L.ch.low(low, D.meta.capacity));
  if (laws.length) { const last = laws[laws.length - 1]; add(last.t, L.ch.last(last.q)); }
  add(D.meta.tick, L.ch.now);
  return out.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- escena ---
// La escena vive en world.js; aquí solo se le dice qué pasa en cada tick.
const canvas = $("gl");
const W = createWorld(canvas, $("stage"));
const { cam, agents, pickables } = W;
const setBubble = W.setBubble, setJar = W.setJar;
const setStele = (q) => W.setStele(q, L.law.split(" ")[0]);
const tint = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color(k > 0 ? "#ffffff" : "#1d1b3a"), Math.abs(k));

// ------------------------------------------------------- tiempo y eventos ---
let HOLD = [];                        // HOLD[t][agente] = agua guardada al cerrar el tick t
function precompute() {
  const n = D.agents.length; let cur = new Array(n).fill(0); HOLD = [cur.slice()];
  for (let t = 1; t <= D.meta.tick; t++) { for (const e of D.ticks[t]) if (e.k === "gather" && e.ok && e.a >= 0) cur[e.a] += e.n || 0; HOLD.push(cur.slice()); }
}
const words = (s) => s.trim().split(/\s+/).length;
const clipWords = (s, n) => { if (s.length <= n) return s; const c = s.slice(0, n); return c.slice(0, c.lastIndexOf(" ")).replace(/[,;:.]$/, "") + "…"; };
// Plan del tick: cuánto dura cada evento. Leyendo (1×), hasta tres
// intervenciones se muestran completas con tiempo de lectura suficiente
// (palabras / 2,3 + 1,05 s); el resto pasa como gesto breve. El acta las tiene todas.
function planTick(t) {
  const ev = D.ticks[t] ?? [], feat = new Set();
  if (S.speed === 1) {
    ev.forEach((e, i) => { if (e.k === "propose_decision" && e.ok && e.x && feat.size < 1) feat.add(i); });
    ev.forEach((e, i) => { if (feat.size < 3 && !feat.has(i) && e.ok && e.x && PUBLIC.has(e.k)) feat.add(i); });
  }
  let at = 0.35; const items = ev.map((e, i) => {
    const cap = feat.has(i) ? clipWords(e.x, 150) : null;
    const d = cap ? words(cap) / 2.3 + 1.05 : 0.62;
    const it = { e, i, t0: at, t1: at + d, cap }; at += d; return it;
  });
  return { t, items, dur: at + 0.5 };
}
function symbol(e) {
  switch (e.k) {
    case "gather": return e.ok ? [`+${e.n ?? 1}`, "gather"] : ["0", "fail"];
    case "propose_decision": return [`§ ${e.q ?? "?"}`, "law"];
    case "endorse": return ["✓", "say"];
    case "consult_theory": return ["?", "say"];
    case "talk_to": case "teach": case "gift": return [e.to >= 0 ? `→ ${D.agents[e.to].n}` : "→", "say"];
    case "fail": return ["∅", "fail"];
    case "rest": case "reflect": case "eat": return ["z", "say"];
    case "move_to": return ["↗", "say"];
    default: return ["···", "say"];
  }
}
function describe(e) {
  const v = L.verbs, who = D.agents[e.a]?.n ?? "?";
  if (e.k === "fail") return `${who}: ${v.fail}`;
  if (e.k === "gather") return e.ok ? `${who} ${v.gather} ${e.n}` : `${who} ${v.refused}`;
  if (!e.ok) return `${who} ${v.failed_act}`;
  if (e.k === "propose_decision") return `${who} ${v.propose_decision} ${e.q ?? "?"}`;
  if (e.k === "consult_theory") return `${who} ${v.consult_theory} ${e.h ?? ""}`;
  if (e.to >= 0 && (e.k === "talk_to" || e.k === "teach" || e.k === "gift" || e.k === "address")) return `${who} ${v[e.k]} ${D.agents[e.to].n}`;
  return `${who} ${v[e.k] ?? e.k}`;
}

function setTick(t, pause) {
  S.tick = Math.max(1, Math.min(D.meta.tick, Math.round(t))); S.plan = planTick(S.tick);
  S.sec = pause || !S.playing ? S.plan.dur : 0; if (pause) setPlaying(false);
  refreshUI(true);
}
function setPlaying(p) {
  S.playing = p; $("playIcon").setAttribute("d", p ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l14 8-14 8z");
  if (p) { if (S.tick >= D.meta.tick && S.sec >= S.plan.dur) S.tick = 1; S.plan = planTick(S.tick); S.sec = 0; }
}
let lastUIKey = "";
function refreshUI(force) {
  const m = D.meta, t = S.tick, p = S.plan, frac = Math.min(1, S.sec / p.dur);
  const stock = Math.round(D.stock[t - 1] + (D.stock[t] - D.stock[t - 1]) * frac), q = D.quota[frac >= 0.999 ? t : t - 1] ?? D.quota[t];
  const active = p.items.findLast?.((it) => S.sec >= it.t0) ?? null, live = active && S.sec < active.t1 ? active : null;
  const key = `${t}|${stock}|${q}|${live?.i}|${S.sel}|${L.code}|${S.speed}`; if (!force && key === lastUIKey) return; lastUIKey = key;
  $("tickNum").textContent = t; $("wellNum").textContent = stock;
  $("tickDate").textContent = D.dates[t] ? fmtDate(D.dates[t]) : "";
  $("lawNum").textContent = q == null ? L.law_none : q; $("lawUnit").textContent = q == null ? "" : ` ${L.law_unit}`;
  $("playhead").style.left = `${((t - 1 + frac) / m.tick) * 100}%`; $("phLabel").textContent = t; $("chart").setAttribute("aria-valuenow", t);
  if (setStele(q) && S.playing) W.popStele(performance.now());
  const cap = $("caption");
  if (live?.cap) { cap.hidden = false; $("capWho").textContent = `${D.agents[live.e.a].n}, ${D.agents[live.e.a].f}`; $("capWho").style.color = tint(PAL[D.agents[live.e.a].f] ?? "#fff", 0.45).getStyle(); $("capText").textContent = live.cap; }
  else if (live && S.playing) { cap.hidden = false; $("capWho").textContent = ""; $("capText").textContent = describe(live.e); }
  else cap.hidden = true;
  cap.classList.toggle("terse", !live?.cap);
  if (S.sel >= 0) fillWho();
}
function fillWho() {
  const a = D.agents[S.sel], t = S.tick, done = S.plan.items.filter((it) => it.e.a === S.sel && S.sec >= it.t0).pop();
  $("who").hidden = false; $("whoDot").style.background = PAL[a.f] ?? PAL.otro; $("whoHouse").textContent = a.f; $("whoName").textContent = a.n;
  $("whoMeta").textContent = `${L.trait}: ${L.traits[a.tr] ?? a.tr}; ${L.holds(holdNow(S.sel))}`;
  $("whoAct").textContent = done ? describe(done.e).replace(/^\S+:?\s/, "") + (done.e.x ? ` — “${done.e.x}”` : "") : L.who_none;
  $("whoThought").textContent = done?.e.th ? `“${done.e.th}”` : "—";
}
function holdNow(i) {
  let h = HOLD[S.tick - 1][i]; for (const it of S.plan.items) if (S.sec >= it.t1 - 0.2 && it.e.a === i && it.e.k === "gather" && it.e.ok) h += it.e.n || 0; return h;
}

// --------------------------------------------------------------- gráfico ---
function drawChart() {
  const T = D.meta.tick, cap = D.meta.capacity, svg = $("chartSvg");
  svg.setAttribute("viewBox", `0 0 ${T} 100`);
  let d = `M0 100`; for (let t = 0; t <= T; t++) d += ` L${t} ${(100 - 92 * D.stock[t] / cap).toFixed(1)}`; d += ` L${T} 100 Z`;
  svg.innerHTML = `<path class="area" d="${d}"/>` + D.laws.map((l) => `<line class="lawline" x1="${l.t - 0.5}" x2="${l.t - 0.5}" y1="0" y2="100"/>`).join("");
}
{
  const chart = $("chart"); let down = false;
  const at = (ev) => { const r = chart.getBoundingClientRect(); setTick(1 + ((ev.clientX - r.left) / r.width) * (D.meta.tick - 1), true); };
  chart.addEventListener("pointerdown", (e) => { if (!D) return; down = true; chart.setPointerCapture(e.pointerId); at(e); });
  chart.addEventListener("pointermove", (e) => { if (down) at(e); });
  chart.addEventListener("pointerup", () => (down = false)); chart.addEventListener("pointercancel", () => (down = false));
  chart.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") setTick(S.tick + 1, true); if (e.key === "ArrowLeft") setTick(S.tick - 1, true); });
}
$("play").onclick = () => D && setPlaying(!S.playing);
$("prev").onclick = () => D && setTick(S.tick - 1, true);
$("next").onclick = () => D && setTick(S.tick + 1, true);
$("speed").onclick = (e) => { const b = e.target.closest("button"); if (!b || !D) return; S.speed = +b.dataset.s; for (const x of $("speed").children) x.classList.toggle("on", x === b);
  const fr = S.sec / S.plan.dur; S.plan = planTick(S.tick); S.sec = fr * S.plan.dur; };
$("minutesBtn").onclick = () => { if (!D) return; setPlaying(false);
  $("minTick").textContent = S.tick; const ol = $("minList"); ol.innerHTML = "";
  for (const e of D.ticks[S.tick]) { const li = el("li"); const a = D.agents[e.a];
    const chip = el("span", "chip", a ? `${a.n} ${a.f}` : "?"); chip.style.setProperty("--c", PAL[a?.f] ?? PAL.otro);
    li.append(chip, el("span", "did", describe(e).replace(/^\S+:?\s/, ""))); if (e.x) li.append(el("p", "said", e.x)); if (e.th) li.append(el("p", "th", e.th)); ol.append(li); }
  $("minutes").showModal(); };
$("minClose").onclick = () => $("minutes").close();
$("whoClose").onclick = () => { S.sel = -1; $("who").hidden = true; };

// ---------------------------------------------------------------- cámara ---
const view = { az: 0.2, el: 0.5, dist: 30, drag: null, idleAt: 0, sway: 0, born: performance.now() };
function resize() {
  const r = canvas.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
  W.resize(w, h);
  cam.aspect = w / h; const vH = THREE.MathUtils.degToRad(cam.fov / 2), hH = Math.atan(Math.tan(vH) * cam.aspect);
  const portrait = h > w * 1.1; if (portrait !== view.portrait) { view.portrait = portrait; view.el = portrait ? 0.86 : 0.56; }
  view.dist = portrait ? 9.7 / Math.tan(hH) : Math.max(11.4 / Math.tan(hH), 9.2 / Math.tan(vH));
  cam.setViewOffset(w, h, 0, Math.round(h * (portrait ? -0.02 : 0.1)), w, h); cam.updateProjectionMatrix();
}
addEventListener("resize", resize);
canvas.addEventListener("pointerdown", (e) => { view.drag = { x: e.clientX, y: e.clientY, az: view.az, el: view.el, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => { const d = view.drag; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy));
  if (d.moved > 6) { view.az = d.az - dx * 0.006; if (Math.abs(dy) > Math.abs(dx) * 1.5) view.el = Math.max(0.2, Math.min(1.1, d.el + dy * 0.004)); view.idleAt = performance.now() + 6000; } });
canvas.addEventListener("pointerup", (e) => { const d = view.drag; view.drag = null; if (!d || d.moved > 6 || !D) return;
  const r = canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
  const hit = ray.intersectObjects(pickables, false)[0]; S.sel = hit ? hit.object.userData.i : -1; $("who").hidden = S.sel < 0; refreshUI(true); });
canvas.addEventListener("pointercancel", () => (view.drag = null));

// ------------------------------------------------------------------ bucle ---
const clock = new THREE.Clock(); const tmp = new THREE.Vector3(); const sky = { day: 0.13, az: 0.95, lvl: 1 };
function frame(now, fixedDt) {
  const dt = fixedDt ?? Math.min(0.05, clock.getDelta());
  if (D) {
    if (S.playing) {
      S.sec += dt * (S.speed === 1 ? 1 : S.speed);
      while (S.sec >= S.plan.dur && S.playing) {
        if (S.tick >= D.meta.tick) { S.sec = S.plan.dur; setPlaying(false); break; }
        S.sec -= S.plan.dur; S.tick++; S.plan = planTick(S.tick);
      }
    }
    refreshUI(false);
    const p = S.plan, frac = Math.min(1, S.sec / p.dur), cap = D.meta.capacity;
    const stock = D.stock[S.tick - 1] + (D.stock[S.tick] - D.stock[S.tick - 1]) * frac, lvl = stock / cap;
    // El día de BABEL: leyendo a 1×, el sol recorre el cielo una vez por tick.
    const sunny = S.playing && S.speed === 1;
    sky.day += ((sunny ? frac : S.playing ? 0.45 : 0.13) - sky.day) * Math.min(1, dt * (sunny ? 6 : 1.6));
    if (sunny) sky.az += dt * (Math.PI * 2 / Math.max(8, p.dur)); 
    sky.lvl = lvl;
    // habitantes
    for (const A of agents) { A.tgt.copy(A.home); A.act = null; }
    for (const it of p.items) {
      const A = agents[it.e.a]; if (!A) continue;
      if (S.sec >= it.t0 - 0.25 && S.sec < it.t1 + (S.playing ? 0.5 : 0)) {
        A.act = it; A.tgt.copy(it.e.k === "gather" ? A.well : PUBLIC.has(it.e.k) || it.e.k === "endorse" ? A.ring : A.home);
        if ((it.e.k === "talk_to" || it.e.k === "teach" || it.e.k === "gift") && agents[it.e.to]) A.tgt.copy(A.home).lerp(agents[it.e.to].home, 0.35);
      }
    }
    const still = !S.playing;
    for (const A of agents) {
      tmp.copy(A.tgt).sub(A.pos); const dist = tmp.length(), sp = (S.speed === 1 ? 4.2 : 9) * dt;
      if (dist > 0.02) { A.pos.add(tmp.multiplyScalar(Math.min(1, sp / dist))); A.walk += dt * 11; } else A.walk = 0;
      const moving = dist > 0.05, bob = moving ? Math.abs(Math.sin(A.walk)) * 0.09 : Math.sin(now / 520 + A.i * 1.7) * 0.014;
      A.g.position.set(A.pos.x, 0.03, A.pos.z); A.body.position.y = bob;
      A.feet[0].position.z = 0.04 + (moving ? Math.sin(A.walk) * 0.13 : 0); A.feet[1].position.z = 0.04 - (moving ? Math.sin(A.walk) * 0.13 : 0);
      if (moving) A.g.rotation.y = Math.atan2(A.tgt.x - A.pos.x, A.tgt.z - A.pos.z); else A.g.rotation.y = Math.atan2(-A.pos.x, -A.pos.z);
      const speaking = A.act && S.sec >= A.act.t0 && S.sec < A.act.t1;
      A.head.rotation.z = speaking && A.act.cap ? Math.sin(now / 130) * 0.07 : 0;
      A.head.scale.setScalar(speaking ? 1 + 0.05 * Math.sin(now / 110) ** 2 : 1);
      if (speaking && !still) { const [txt, kind] = symbol(A.act.e); setBubble(A, txt, kind); } else setBubble(A, null);
      setJar(A, holdNow(A.i));
      A.halo.visible = A.i === S.sel; A.tName.on = A.i === S.sel || !!(speaking && !still);
      const sw = moving ? Math.sin(A.walk) * 0.5 : 0, up = speaking && !still ? 1 : 0;
      A.arms[0].rotation.x = sw; A.arms[1].rotation.x = -sw;
      A.armUp = (A.armUp ?? 0) + (up - (A.armUp ?? 0)) * Math.min(1, dt * 8);
      A.arms[1].rotation.z = 0.22 + A.armUp * (2.2 + Math.sin(now / 140) * 0.18);
    }
  }
  const calm = reduced || window.__capture;
  if (!view.drag && !calm && now > view.idleAt) view.sway += dt;
  const intro = calm ? 1 : Math.min(1, (now - view.born) / 3200), ease = 1 - Math.pow(1 - intro, 3);
  const az = view.az + Math.sin(view.sway * 0.085) * 0.4 + (1 - ease) * 0.9, elv = view.el + (1 - ease) * 0.3, dist = view.dist * (1 + (1 - ease) * 0.85);
  const ce = Math.cos(elv); cam.position.set(Math.sin(az) * ce * dist, Math.sin(elv) * dist + 0.9, Math.cos(az) * ce * dist); cam.lookAt(0, 0.9, 0);
  W.update(now, dt, sky.lvl, sky.day, sky.az); W.render();
}
function loop(now) { frame(now); requestAnimationFrame(loop); }

// ----------------------------------------------------------------- inicio ---
applyTexts(); resize(); setStele(null);
try {
  await document.fonts.load('500 40px "IBM Plex Mono"'); await document.fonts.load("600 200px Fraunces");
} catch {}
try {
  const r = await fetch(`data/babel.json?d=${new Date().toISOString().slice(0, 10)}`); if (!r.ok) throw new Error(r.status);
  D = await r.json(); precompute(); W.build(D, PAL); drawChart(); renderStatic();
  const q = new URLSearchParams(location.search), t0 = Number(q.get("tick"));
  S.tick = t0 >= 1 && t0 <= D.meta.tick ? t0 : D.meta.tick; S.plan = planTick(S.tick); S.sec = S.plan.dur; refreshUI(true);
} catch (e) { $("statusText").textContent = L.load_fail; console.error(e); }
// Para capturas de prueba: avanzar el reloj a mano (window.__capture = true antes de cargar).
window.babel = { S, setTick, setPlaying, view, step: (dt) => frame(performance.now(), dt), ready: true };
// En modo captura no hay bucle: cada cuadro se pide con babel.step().
if (window.__capture) frame(performance.now(), 0.016); else requestAnimationFrame(loop);

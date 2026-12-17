// BABEL en 3D: la plaza, el pozo y sus dieciséis habitantes, reproducidos
// desde el registro (data/babel.json). Solo lectura: esta página no habla con
// el motor, no puede escribir ni gastar.
import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";
import { LANGS, pickLang, STAGE1, LAB_REPO_PUBLIC, LAB_REPO } from "./babel-i18n.js";

const $ = (id) => document.getElementById(id);
const PAL = {
  Gemini: "#3d8bde", GPT: "#f07a3e", Claude: "#c9873f", Grok: "#6d6d7a",
  NVIDIA: "#5aa02c", Qwen: "#8a5cd6", Kimi: "#1f9d8f", GLM: "#d64a6a",
  Llama: "#2f6fb0", Mistral: "#e0a417", DeepSeek: "#7a4fd6", otro: "#8b8578",
};
const INK = "#1d1b3a", WATER = "#39c6c9", LAW = "#ffd23f";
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
const canvas = $("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!window.__capture });
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(36, 1, 0.5, 200);
scene.add(new THREE.AmbientLight(0xffffff, 1.3));
const key = new THREE.DirectionalLight(0xfff2dc, 2.3); key.position.set(5, 10, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0x8fd8ff, 0.7); rim.position.set(-7, 4, -6); scene.add(rim);

const GR = (() => { const t = new THREE.DataTexture(new Uint8Array([95, 150, 210, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const outCache = {};
const outMat = (th) => (outCache[th] ||= new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { t: { value: th } },
  vertexShader: "uniform float t;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*t,1.);}",
  fragmentShader: "void main(){gl_FragColor=vec4(0.114,0.106,0.227,1.);}",
}));
function mk(geo, color, o = {}) {
  const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color, gradientMap: GR }));
  const th = o.o ?? 0.035; if (th > 0) m.add(new THREE.Mesh(geo, outMat(th)));
  return m;
}
const tint = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color(k > 0 ? "#ffffff" : "#1d1b3a"), Math.abs(k));

// Texto sobre lienzo → textura (carteles, globos, estela de la ley).
const texCache = new Map();
function textTex(key, w, h, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); return t;
}
const MONO = '500 %px "IBM Plex Mono", ui-monospace, monospace';
function pill(ctx, w, h, fill, stroke) { ctx.beginPath(); ctx.roundRect(5, 5, w - 10, h - 10, (h - 10) / 2); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = stroke; ctx.stroke(); }
function labelSprite(text, bg, fg, scale = 1) {
  const w = 64 + text.length * 34, h = 92;
  const tex = textTex(`L${text}${bg}`, w, h, (c) => { pill(c, w, h, bg, INK); c.font = MONO.replace("%", 46); c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w / 2, h / 2 + 3); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); s.userData.base = [w / 92 * 0.62 * scale, 0.62 * scale]; sprites.push(s); s.renderOrder = 10; return s;
}

const sprites = [];
const world = new THREE.Group(); scene.add(world);
const R_HOUSE = 8.0, R_HOME = 5.5, R_RING = 3.75, R_WELL = 2.75, WELL_H = 1.5;

// isla y plaza
{
  const top = mk(new THREE.CylinderGeometry(9.6, 9.6, 0.5, 72), "#d9ceb7", { o: 0 }); top.position.y = -0.25; world.add(top);
  const body = mk(new THREE.CylinderGeometry(9.6, 7.4, 2.6, 72), "#5d5a52", { o: 0.07 }); body.position.y = -1.8; world.add(body);
  const ring = new THREE.Mesh(new THREE.RingGeometry(R_RING - 0.42, R_RING + 0.42, 72), new THREE.MeshBasicMaterial({ color: "#c4b79c" }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; world.add(ring);
}
// pozo: brocal alto, abierto, con marcas de nivel por dentro
const water = new THREE.Mesh(new THREE.CircleGeometry(2.02, 56), new THREE.MeshBasicMaterial({ color: WATER }));
const ripple = new THREE.Mesh(new THREE.RingGeometry(0.9, 0.98, 48), new THREE.MeshBasicMaterial({ color: "#c9f6f4", transparent: true, opacity: 0.5 }));
{
  const wall = mk(new THREE.CylinderGeometry(2.25, 2.35, WELL_H, 56, 1, true), "#b9ad96", { o: 0.05 }); wall.position.y = WELL_H / 2; world.add(wall);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(2.04, 2.04, WELL_H, 56, 1, true), new THREE.MeshBasicMaterial({ color: "#14323a", side: THREE.BackSide })); inner.position.y = WELL_H / 2; world.add(inner);
  const lip = mk(new THREE.TorusGeometry(2.16, 0.14, 10, 56), "#cfc3aa", { o: 0.04 }); lip.rotation.x = Math.PI / 2; lip.position.y = WELL_H; world.add(lip);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.04, 48), new THREE.MeshBasicMaterial({ color: "#0c1f25" })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; world.add(floor);
  for (const f of [0.25, 0.5, 0.75]) { const m = new THREE.Mesh(new THREE.TorusGeometry(2.03, 0.022, 6, 56), new THREE.MeshBasicMaterial({ color: "#3f6a72" })); m.rotation.x = Math.PI / 2; m.position.y = 0.06 + f * (WELL_H - 0.16); world.add(m); }
  water.rotation.x = -Math.PI / 2; world.add(water); ripple.rotation.x = -Math.PI / 2; world.add(ripple);
}
// medidor: un tubo de vidrio junto al brocal; el nivel se lee de lejos
const gaugeFill = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1, 20), new THREE.MeshBasicMaterial({ color: WATER }));
const GAUGE_H = 3.3;
{
  const g = new THREE.Group(); g.position.set(-2.75, 0, 1.05);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, GAUGE_H, 20, 1, true), new THREE.MeshBasicMaterial({ color: "#eafaf8", transparent: true, opacity: 0.42, depthWrite: false })); tube.position.y = GAUGE_H / 2; g.add(tube);
  const foot = mk(new THREE.CylinderGeometry(0.42, 0.5, 0.22, 20), "#b9ad96", { o: 0.04 }); foot.position.y = 0.11; g.add(foot);
  const capTop = mk(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 20), "#b9ad96", { o: 0.04 }); capTop.position.y = GAUGE_H + 0.07; g.add(capTop);
  for (const f of [0.25, 0.5, 0.75]) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.018, 6, 20), new THREE.MeshBasicMaterial({ color: INK })); m.rotation.x = Math.PI / 2; m.position.y = 0.22 + f * (GAUGE_H - 0.22); g.add(m); }
  g.add(gaugeFill); world.add(g);
}
// estela de la ley: la cuota vigente, grabada junto al pozo
const stele = new THREE.Group(); let steleFace, steleKey = "";
{
  const slab = mk(new RoundedBoxGeometry(1.5, 1.9, 0.3, 4, 0.12), "#efe6d2", { o: 0.045 }); slab.position.y = 0.95; stele.add(slab);
  steleFace = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.7), new THREE.MeshBasicMaterial({ transparent: true })); steleFace.position.set(0, 0.95, 0.156); stele.add(steleFace);
  stele.position.set(0, 0, R_WELL + 0.35); world.add(stele);
}
function setStele(q) {
  const k = `${q}|${L.code}`; if (k === steleKey) return false; steleKey = k;
  steleFace.material.map = textTex(`S${k}`, 390, 510, (c, w, h) => {
    c.fillStyle = INK; c.textAlign = "center";
    c.font = MONO.replace("%", 62); c.fillText(L.law.toUpperCase().split(" ")[0], w / 2, 84);
    c.fillRect(70, 104, w - 140, 7);
    c.font = `600 ${q == null ? 150 : 250}px Fraunces, Georgia, serif`; c.textBaseline = "middle"; c.fillText(q == null ? "—" : String(q), w / 2, 292);
    c.textBaseline = "alphabetic"; c.font = MONO.replace("%", 56); c.fillText("/ tick", w / 2, 468);
  });
  steleFace.material.needsUpdate = true; return true;
}

// casas y habitantes ---------------------------------------------------------
const TOPPERS = [
  (g, c) => { for (const x of [-0.17, 0.17]) { const s = mk(new THREE.SphereGeometry(0.15, 14, 10), c); s.position.set(x, 0.46, 0); g.add(s); } },
  (g, c) => { const t = mk(new THREE.TorusGeometry(0.3, 0.07, 8, 22), c); t.rotation.x = Math.PI / 2; t.position.y = 0.5; g.add(t); },
  (g, c) => { const k = mk(new THREE.ConeGeometry(0.3, 0.52, 18), c); k.position.y = 0.6; g.add(k); },
  (g, c) => { const p = mk(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8), INK, { o: 0 }); p.position.y = 0.56; g.add(p); const b = mk(new THREE.SphereGeometry(0.11, 12, 10), c); b.position.y = 0.78; g.add(b); },
  (g, c) => { for (const x of [-0.2, 0, 0.2]) { const k = mk(new THREE.ConeGeometry(0.1, 0.3, 10), c); k.position.set(x, 0.5 - Math.abs(x) * 0.35, 0); g.add(k); } },
  (g, c) => { for (const x of [-0.44, 0.44]) { const s = mk(new THREE.SphereGeometry(0.17, 14, 10), c); s.position.set(x, 0.1, 0); g.add(s); } },
  (g, c) => { const h = mk(new THREE.CylinderGeometry(0.24, 0.27, 0.4, 18), c); h.position.y = 0.55; g.add(h); },
  (g, c) => { const o = mk(new THREE.OctahedronGeometry(0.2), c); o.position.y = 0.72; g.add(o); },
];
const agents = [], houses = [], pickables = [];
function buildSociety() {
  const fams = [...new Set(D.agents.map((a) => a.f))];
  fams.forEach((f, hi) => {
    const th = (hi / fams.length) * Math.PI * 2 + 0.39, col = PAL[f] ?? PAL.otro;
    const g = new THREE.Group(); g.position.set(Math.sin(th) * R_HOUSE, 0, Math.cos(th) * R_HOUSE); g.rotation.y = th + Math.PI;
    g.scale.setScalar(0.82);
    const base = mk(new RoundedBoxGeometry(1.7, 1.15, 1.35, 4, 0.16), tint(col, 0.62), { o: 0.045 }); base.position.y = 0.58; g.add(base);
    const roof = mk(new THREE.ConeGeometry(1.34, 0.85, 4), col, { o: 0.045 }); roof.position.y = 1.58; roof.rotation.y = Math.PI / 4; g.add(roof);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.66), new THREE.MeshBasicMaterial({ color: INK })); door.position.set(0, 0.34, 0.68); g.add(door);
    const lab = labelSprite(f, "#fffdf6", INK, 1.15); lab.position.set(0, 2.6, 0); g.add(lab);
    world.add(g); houses.push({ f, th, col });
  });
  D.agents.forEach((a, i) => {
    const hi = fams.indexOf(a.f), h = houses[hi], sib = D.agents.filter((b, j) => b.f === a.f && j < i).length;
    const th = h.th + (sib ? 0.2 : -0.2), sc = sib ? 0.88 : 1;
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const torso = mk(new THREE.CapsuleGeometry(0.3, 0.34, 6, 16), h.col); torso.position.y = 0.62; body.add(torso);
    const head = new THREE.Group(); head.position.y = 1.28; body.add(head);
    head.add(mk(new THREE.SphereGeometry(0.4, 22, 16), tint(h.col, 0.72)));
    for (const x of [-0.15, 0.15]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), new THREE.MeshBasicMaterial({ color: INK })); e.position.set(x, 0.04, 0.36); head.add(e); }
    TOPPERS[hi % TOPPERS.length](head, h.col);
    const feet = [-0.15, 0.15].map((x) => { const f = mk(new THREE.SphereGeometry(0.14, 12, 8), tint(h.col, -0.45), { o: 0.03 }); f.scale.set(1, 0.6, 1.3); f.position.set(x, 0.09, 0.04); g.add(f); return f; });
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.2 })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.015; g.add(sh);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.68, 32), new THREE.MeshBasicMaterial({ color: LAW })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.02; halo.visible = false; g.add(halo);
    const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); bubble.position.y = 2.25; bubble.visible = false; bubble.renderOrder = 12; g.add(bubble);
    const jar = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); jar.position.set(0.55, 1.05, 0); jar.visible = false; jar.renderOrder = 11; g.add(jar);
    sprites.push(bubble, jar);
    const name = labelSprite(a.n, INK, "#fffdf6", 0.8); name.position.y = -0.42; name.visible = false; g.add(name);
    g.scale.setScalar(sc);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 6)); hit.visible = false; hit.position.y = 0.8; hit.userData.i = i; g.add(hit); pickables.push(hit);
    const spot = (r, d = 0) => new THREE.Vector3(Math.sin(th + d) * r, 0, Math.cos(th + d) * r);
    const A = { i, g, body, head, feet, halo, bubble, jar, name, col: h.col, home: spot(R_HOME), ring: spot(R_RING, sib ? 0.06 : -0.06), well: spot(R_WELL, sib ? 0.1 : -0.1), pos: spot(R_HOME), tgt: spot(R_HOME), walk: 0, hop: 0, bKey: "", jKey: -1, bubbleUntil: 0 };
    g.position.copy(A.pos); g.lookAt(0, 0, 0); world.add(g); agents.push(A);
  });
}
function setBubble(A, text, kind) {
  if (!text) { A.bubble.visible = false; A.bKey = ""; return; }
  const key = `${kind}:${text}`; if (A.bKey !== key) {
    A.bKey = key; const w = 70 + text.length * 40, h = 104;
    const bg = kind === "gather" ? WATER : kind === "law" ? LAW : kind === "fail" ? "#cfc9bd" : "#fffdf6";
    A.bubble.material.map = textTex(`B${key}`, w, h, (c) => { pill(c, w, h, bg, INK); c.font = MONO.replace("%", 54); c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w / 2, h / 2 + 3); });
    A.bubble.material.needsUpdate = true; A.bubble.userData.base = [w / 104 * 0.78, 0.78];
  }
  A.bubble.visible = true;
}
function setJar(A, n) {
  if (A.jKey === n) return; A.jKey = n; A.jar.visible = n > 0; if (!n) return;
  const t = String(n), w = 60 + t.length * 30;
  A.jar.material.map = textTex(`J${t}`, w, 84, (c) => { pill(c, w, 84, "#e9fbfa", "#11868a"); c.font = MONO.replace("%", 44); c.fillStyle = "#0b5d60"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, w / 2, 45); });
  A.jar.material.needsUpdate = true; A.jar.userData.base = [w / 84 * 0.46, 0.46];
}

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
    case "fail": return ["×", "fail"];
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
  if (setStele(q) && S.playing) stele.userData.pop = performance.now();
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
const view = { az: 0.55, el: 0.6, dist: 30, drag: null, idleAt: 0 };
function resize() {
  const r = canvas.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
  cam.aspect = w / h; const vH = THREE.MathUtils.degToRad(cam.fov / 2), hH = Math.atan(Math.tan(vH) * cam.aspect);
  const portrait = h > w * 1.1; if (portrait !== view.portrait) { view.portrait = portrait; view.el = portrait ? 0.92 : 0.6; }
  view.dist = portrait ? 10.1 / Math.tan(hH) : Math.max(10.6 / Math.tan(hH), 10.6 / Math.tan(vH));
  cam.setViewOffset(w, h, 0, Math.round(h * (portrait ? -0.03 : 0.13)), w, h); cam.updateProjectionMatrix();
}
addEventListener("resize", resize);
canvas.addEventListener("pointerdown", (e) => { view.drag = { x: e.clientX, y: e.clientY, az: view.az, el: view.el, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => { const d = view.drag; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy));
  if (d.moved > 6) { view.az = d.az - dx * 0.006; if (Math.abs(dy) > Math.abs(dx) * 1.5) view.el = Math.max(0.32, Math.min(1.1, d.el + dy * 0.004)); view.idleAt = performance.now() + 6000; } });
canvas.addEventListener("pointerup", (e) => { const d = view.drag; view.drag = null; if (!d || d.moved > 6 || !D) return;
  const r = canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
  const hit = ray.intersectObjects(pickables, false)[0]; S.sel = hit ? hit.object.userData.i : -1; $("who").hidden = S.sel < 0; refreshUI(true); });
canvas.addEventListener("pointercancel", () => (view.drag = null));

// ------------------------------------------------------------------ bucle ---
const clock = new THREE.Clock(); const tmp = new THREE.Vector3();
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
    water.position.y = 0.06 + lvl * (WELL_H - 0.16);
    water.material.color.set(WATER).lerp(new THREE.Color("#2a6f77"), 1 - lvl);
    const gh = Math.max(0.02, lvl * (GAUGE_H - 0.22)); gaugeFill.scale.y = gh; gaugeFill.position.y = 0.22 + gh / 2;
    gaugeFill.material.color.set(lvl < 0.25 ? "#ff9f7a" : WATER);
    const rp = (now / 2600) % 1; ripple.position.y = water.position.y + 0.004; ripple.scale.setScalar(0.4 + rp * 1.6); ripple.material.opacity = 0.45 * (1 - rp);
    document.documentElement.style.setProperty("--dry", (1 - lvl).toFixed(3));
    // la estela mira siempre a la cámara y salta cuando cambia la ley
    stele.rotation.y = Math.atan2(cam.position.x - stele.position.x, cam.position.z - stele.position.z);
    const pop = stele.userData.pop ? (now - stele.userData.pop) / 1000 : 9; stele.scale.setScalar(1 + (pop < 1.2 ? 0.22 * Math.exp(-5 * pop) * Math.cos(14 * pop) : 0));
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
      A.g.position.set(A.pos.x, 0, A.pos.z); A.body.position.y = bob;
      A.feet[0].position.z = 0.04 + (moving ? Math.sin(A.walk) * 0.13 : 0); A.feet[1].position.z = 0.04 - (moving ? Math.sin(A.walk) * 0.13 : 0);
      if (moving) A.g.rotation.y = Math.atan2(A.tgt.x - A.pos.x, A.tgt.z - A.pos.z); else A.g.rotation.y = Math.atan2(-A.pos.x, -A.pos.z);
      const speaking = A.act && S.sec >= A.act.t0 && S.sec < A.act.t1;
      A.head.rotation.z = speaking && A.act.cap ? Math.sin(now / 130) * 0.07 : 0;
      A.head.scale.setScalar(speaking ? 1 + 0.05 * Math.sin(now / 110) ** 2 : 1);
      if (speaking && !still) { const [txt, kind] = symbol(A.act.e); setBubble(A, txt, kind); } else setBubble(A, null);
      setJar(A, holdNow(A.i));
      A.halo.visible = A.i === S.sel; A.name.visible = A.i === S.sel || !!(speaking && !still);
    }
  }
  if (!view.drag && !reduced && now > view.idleAt && !window.__capture) view.az += dt * 0.035;
  const ce = Math.cos(view.el); cam.position.set(Math.sin(view.az) * ce * view.dist, Math.sin(view.el) * view.dist + 0.8, Math.cos(view.az) * ce * view.dist); cam.lookAt(0, 0.8, 0);
  const k = Math.max(1, Math.min(1.9, view.dist / 31));
  for (const sp of sprites) { const b = sp.userData.base; if (b) sp.scale.set(b[0] * k, b[1] * k, 1); }
  renderer.render(scene, cam);
}
function loop(now) { frame(now); requestAnimationFrame(loop); }

// ----------------------------------------------------------------- inicio ---
applyTexts(); resize(); setStele(null);
try {
  await document.fonts.load('500 40px "IBM Plex Mono"'); await document.fonts.load("600 200px Fraunces");
} catch {}
try {
  const r = await fetch(`data/babel.json?d=${new Date().toISOString().slice(0, 10)}`); if (!r.ok) throw new Error(r.status);
  D = await r.json(); precompute(); buildSociety(); drawChart(); renderStatic();
  const q = new URLSearchParams(location.search), t0 = Number(q.get("tick"));
  S.tick = t0 >= 1 && t0 <= D.meta.tick ? t0 : D.meta.tick; S.plan = planTick(S.tick); S.sec = S.plan.dur; steleKey = ""; refreshUI(true);
} catch (e) { $("statusText").textContent = L.load_fail; console.error(e); }
// Para capturas de prueba: avanzar el reloj a mano (window.__capture = true antes de cargar).
window.babel = { S, setTick, setPlaying, view, step: (dt) => frame(performance.now(), dt), ready: true };
requestAnimationFrame(loop);

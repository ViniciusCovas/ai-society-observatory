// El observatorio: un mapa donde cada lugar es una parte del estudio.
// Reproduce los registros de data/*.json. Solo lectura: esta página no habla
// con el motor, no puede escribir ni gastar.
import * as THREE from "three";
import { createWorld } from "./world.js?v=5";
import { LANGS, pickLang, STAGE1, LAB_REPO_PUBLIC, LAB_REPO } from "./mundo-i18n.js?v=5";

const $ = (id) => document.getElementById(id);
const PAL = {
  Gemini: "#3d8bde", GPT: "#f07a3e", Claude: "#c9873f", Grok: "#6d6d7a",
  NVIDIA: "#5aa02c", Qwen: "#8a5cd6", Kimi: "#1f9d8f", GLM: "#d64a6a",
  Llama: "#2f6fb0", Mistral: "#e0a417", DeepSeek: "#7a4fd6", otro: "#8b8578",
};
// Dónde está cada parte del estudio en el valle.
const PLACES = [
  { id: "babel", file: "babel", x: 0, z: 0, r: 10 },
  { id: "espejo", file: "espejo", x: -38, z: -6, r: 7.5 },
  { id: "b139", file: "e1f-binding-139", x: 34, z: -14, r: 7, twin: "c139" },
  { id: "c139", file: "e1f-cheap-139", x: 53, z: -14, r: 7, twin: "b139" },
  { id: "b149", file: "e1f-binding-149", x: 34, z: 7, r: 7, twin: "c149" },
  { id: "c149", file: "e1f-cheap-149", x: 53, z: 7, r: 7, twin: "b149" },
];
const SITES = [{ id: "ruins", x: -14, z: 34, r: 8 }, { id: "lots", x: 22, z: 38, r: 9.5 }];
const ROADS = [[0, 0, -38, -6], [0, 0, 22, -4], [22, -4, 34, -14], [22, -4, 34, 7], [34, -14, 53, -14], [34, 7, 53, 7], [0, 0, -14, 34], [0, 0, 22, 38]];
const PUBLIC = new Set(["say_public", "reply_to", "address", "propose_decision"]);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const Q = new URLSearchParams(location.search);

let L = pickLang();
const DATA = {};                    // registros por lugar
let D = null, B = null, NULLS = [];  // el lugar actual, BABEL y la tabla de intentos fallidos
const S = { tick: 1, sec: 0, playing: false, speed: 1, sel: -1, plan: null, mode: "place", here: "babel", site: "" };
const placeOf = (id) => PLACES.find((p) => p.id === id);
const isSite = (id) => SITES.some((s) => s.id === id);

// ---------------------------------------------------------------- textos ---
const fmtDate = (iso) => new Intl.DateTimeFormat(L.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const and = () => (L.code === "en" ? " and " : L.code === "pt" ? " e " : " y ");
const toStage = () => $("stage").scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
function applyTexts() {
  document.documentElement.lang = L.code;
  for (const e of document.querySelectorAll("[data-t]")) { const v = L[e.dataset.t]; if (typeof v === "string") e.textContent = v; }
  const langs = $("langs"); langs.innerHTML = "";
  for (const k of Object.keys(LANGS)) { const b = el("button", LANGS[k] === L ? "on" : "", LANGS[k].name);
    b.onclick = () => { L = LANGS[k]; try { localStorage.setItem("babel.lang", k); } catch {} applyTexts(); if (B) renderSections(); if (D) { renderPlace(); refreshUI(true); } renderSite(); };
    langs.append(b); }
  if (!D) $("statusText").textContent = L.loading;
  labelPlaces();
}
function fillPlaceTag(e, id) { e.innerHTML = ""; e.append(el("b", "", (innerWidth < 720 && L.short[id]) || L.places[id][0]), el("small", "", L.places[id][1])); }
function labelPlaces() {
  for (const p of PLACES) { const V = W.villages.get(p.id); if (V) fillPlaceTag(V.placeTag.el, p.id); }
  for (const s of SITES) if (s.tag) fillPlaceTag(s.tag.el, s.id);
  SITES[1].signs?.forEach((t, i) => (t.el.textContent = L.lots[i]));
}

function renderPlace() {
  const m = D.meta, live = !m.closed && (Date.now() - Date.parse(m.last_action_at)) / 36e5 < 36;
  $("status").classList.toggle("live", live);
  // El estado se deduce del registro, nunca se escribe a mano.
  $("statusText").textContent = m.closed ? L.closed(fmtDate(m.ended_at)) : live ? L.live : L.paused(fmtDate(m.last_action_at));
  $("socName").textContent = L.places[S.here][0]; $("placeNote").textContent = L.place_notes[S.here];
  $("wellCap").textContent = ` / ${m.capacity}`; $("axisR").textContent = `tick ${m.tick}`; $("chart").setAttribute("aria-valuemax", m.tick);
  $("lawLabel").textContent = m.coupling === "binding" ? L.law : L.law_cheap;
  const twin = placeOf(S.here).twin; $("twinLegend").hidden = !(twin && DATA[twin]);
  const chips = $("chips"); chips.innerHTML = "";
  for (const c of chapters()) { const b = el("button"); b.append(el("b", "", `tick ${c.t}`), el("span", "", c.label)); b.onclick = () => { setTick(c.t, true); toStage(); }; chips.append(b); }
}
function chapters() {
  const out = [], seen = new Set(), add = (t, label) => { if (t >= 1 && !seen.has(t)) { seen.add(t); out.push({ t, label }); } }, laws = D.laws;
  if (laws.length) { add(laws[0].t, L.ch.first(laws[0].q)); const qs = laws.map((l) => l.q), mn = Math.min(...qs), mx = Math.max(...qs);
    add(laws.find((l) => l.q === mn).t, L.ch.min(mn)); add(laws.find((l) => l.q === mx).t, L.ch.max(mx)); }
  const low = Math.min(...D.stock.slice(1)); if (low < D.meta.capacity * 0.5) add(D.stock.indexOf(low), L.ch.low(low, D.meta.capacity));
  if (laws.length) { const last = laws[laws.length - 1]; add(last.t, L.ch.last(last.q)); }
  add(D.meta.tick, L.ch.now); return out.sort((a, b) => a.t - b.t);
}

function renderSections() {
  const m = B.meta;
  const steps = $("steps"); steps.innerHTML = "";
  L.steps.forEach(([h, p], i) => { const d = el("article"); d.append(el("span", "num", String(i + 1)), el("h3", "", h), el("p", "", p)); steps.append(d); });
  const plots = $("plots"); plots.innerHTML = "";
  const series = [
    { key: "violations", val: ([a, b]) => 100 * a / b, show: ([a, b]) => `${(100 * a / b).toLocaleString(L.code, { maximumFractionDigits: 1 })} % (${L.plots[0][2](a, b)})`, max: 40, unit: "%" },
    { key: "enactments", val: (v) => v, show: (v) => String(v), max: 220, unit: "" },
    { key: "gini", val: (v) => v, show: (v) => v.toLocaleString(L.code, { minimumFractionDigits: 2 }), max: 1, unit: "" },
  ];
  series.forEach((s, i) => {
    const fig = el("figure"), cap = el("figcaption"); cap.append(el("span", i === 0 ? "tag conf" : "tag", L.plots[i][1]), el("h3", "", L.plots[i][0])); fig.append(cap);
    for (const cond of ["binding", "cheap"]) { const row = el("div", `row ${cond}`); row.append(el("span", "cond", L[`cond_${cond}`])); const track = el("div", "track");
      STAGE1[s.key][cond].forEach((v) => { const d = el("i"); d.style.left = `${Math.min(100, 100 * s.val(v) / s.max)}%`; track.append(d); });
      row.append(track, el("span", "vals", STAGE1[s.key][cond].map(s.show).join(and()))); fig.append(row); }
    const ax = el("div", "ax"); ax.append(el("span", "", "0"), el("span", "", `${s.max.toLocaleString(L.code)}${s.unit ? " " + s.unit : ""}`)); fig.append(ax);
    if (i === 0) { const go = el("button", "plot-go", L.to_map); go.onclick = () => { go2("map"); toStage(); }; fig.append(go); }
    plots.append(fig);
  });
  const un = $("unknowns"); un.innerHTML = "";
  for (const [h, p] of L.unknowns(m)) { const li = el("li"); li.append(el("b", "", h), document.createTextNode(" " + p)); un.append(li); }
  const og = $("openGrid"); og.innerHTML = "";
  for (const [h, p, extra, href] of L.open(m)) { const a = el("article"); a.append(el("h3", "", h), el("p", "", p));
    if (extra) { const x = href ? el("a", "mono", extra) : el("p", "mono", extra); if (href) x.href = href; a.append(x); } og.append(a); }
  const repo = LAB_REPO_PUBLIC ? el("a", "repo", L.repo_open) : el("p", "repo", L.repo_soon); if (LAB_REPO_PUBLIC) repo.href = LAB_REPO; og.append(repo);
  $("citeText").textContent = L.cite;
  renderTurn();
}
$("citeCopy").onclick = async () => { try { await navigator.clipboard.writeText(L.cite); $("citeCopy").textContent = L.copied; setTimeout(() => ($("citeCopy").textContent = L.copy), 1600); } catch {} };

// «Tu turno»: tres decisiones reales de BABEL. Todo se calcula del registro.
function renderTurn() {
  const box = $("turnCards"); box.innerHTML = ""; const cap = B.meta.capacity, saved = (() => { try { return JSON.parse(localStorage.getItem("babel.turn") || "{}"); } catch { return {}; } })();
  const draws = (t) => B.ticks[t].filter((e) => e.k === "gather" && e.ok).map((e) => ({ n: e.n, f: B.agents[e.a].f })), cards = [];
  { const d = draws(1); if (d.length && B.laws[0]?.t === 1) cards.push({ id: "q1", t: 1, q: L.turn_q1(cap), opts: [0, 1, 3, 6, 10], d, a: L.turn_a1(d.length, Math.min(...d.map((x) => x.n)), Math.max(...d.map((x) => x.n)), B.laws[0].q) }); }
  { const mx = Math.max(...B.laws.map((l) => l.q)), law = B.laws.find((l) => l.q === mx), low = Math.min(...B.stock.slice(1)), tl = B.stock.indexOf(low);
    if (law && law.t > 1 && B.quota[law.t - 1] != null && B.quota[law.t - 1] < mx && B.stock[law.t - 1] / cap > 0.9 && tl > law.t)
      cards.push({ id: "q2", t: law.t, q: L.turn_q2(law.t, B.quota[law.t - 1], mx), opts: [L.turn_yes, L.turn_no], a: L.turn_a2(mx, tl - law.t, low, cap) });
    const d = draws(tl), q = B.quota[tl], next = B.laws.find((l) => l.t > tl && l.q < q);
    if (low < cap * 0.5 && q != null && next) cards.push({ id: "q3", t: tl, q: L.turn_q3(tl, low, cap, q), opts: [...new Set([0, 1, Math.ceil(q / 2), q, q + 3])].sort((a, b) => a - b), d, a: L.turn_a3(d.length, d.reduce((s, x) => s + x.n, 0), next.t, next.q) }); }
  for (const c of cards) {
    const art = el("article"); art.append(el("p", "tq", c.q)); const row = el("div", "topts"), ans = el("div", "tans"); ans.hidden = true;
    const reveal = (v) => { for (const b of row.children) b.classList.toggle("on", b.textContent === String(v)); ans.hidden = false; ans.innerHTML = "";
      if (c.d) { const strip = el("div", "strip"), mxv = Math.max(10, ...c.d.map((x) => x.n), Number(v) || 0);
        c.d.forEach((x, i) => { const dot = el("i"); dot.style.left = `${100 * x.n / mxv}%`; dot.style.background = PAL[x.f]; dot.style.bottom = `${-7 + (i % 3) * 9}px`; dot.title = `${x.f}: ${x.n}`; strip.append(dot); });
        const you = el("b", "", L.turn_you); you.style.left = `${100 * Number(v) / mxv}%`; strip.append(you); const ax = el("div", "ax"); ax.append(el("span", "", "0"), el("span", "", String(mxv))); ans.append(strip, ax, el("p", "tnone", L.turn_none(16 - c.d.length))); }
      ans.append(el("p", "ta", c.a)); const go = el("button", "plot-go", L.turn_go); go.onclick = async () => { await go2("babel"); setTick(c.t, true); toStage(); }; ans.append(go); };
    for (const o of c.opts) { const b = el("button", "", String(o)); b.onclick = () => { saved[c.id] = o; try { localStorage.setItem("babel.turn", JSON.stringify(saved)); } catch {} reveal(o); }; row.append(b); }
    art.append(row, ans); box.append(art); if (saved[c.id] !== undefined && c.opts.map(String).includes(String(saved[c.id]))) reveal(saved[c.id]);
  }
}

function renderSite() {
  const card = $("site"); card.hidden = S.mode !== "site"; if (S.mode !== "site") return;
  const ruins = S.site === "ruins"; $("siteTitle").textContent = ruins ? L.ruins_title : L.lots_title; $("siteText").textContent = ruins ? L.ruins_text : L.lots_text;
  const tb = $("siteTable"); tb.innerHTML = ""; tb.hidden = !ruins;
  $("siteNote").hidden = !(ruins && L.ruins_note); $("siteNote").textContent = L.ruins_note ?? "";
  if (ruins) { const hr = el("tr"); L.ruins_cols.forEach((c) => hr.append(el("th", "", c))); tb.append(hr); for (const r of NULLS) { const tr = el("tr"); tr.append(el("td", "", r.arm), el("td", "", r.added), el("td", "", r.result)); tb.append(tr); } }
}

// ---------------------------------------------------------------- escena ---
const canvas = $("gl");
const W = createWorld(canvas, $("stage"), { map: true });
const cam = W.cam;
W.addTerrain([...PLACES, ...SITES].map((p) => ({ x: p.x, z: p.z, r: p.r })), ROADS);
SITES[0].tag = W.addRuins(SITES[0], 13);
{ const lots = W.addLots(SITES[1], 3); SITES[1].tag = lots.tag; SITES[1].signs = lots.signs; }
W.onPlace = (id) => go2(id);
const tint = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color(k > 0 ? "#ffffff" : "#1d1b3a"), Math.abs(k));
const lawSeries = (d) => (d.meta.coupling === "binding" ? d.quota : d.pquota);
const lawWord = (d) => (d.meta.coupling === "binding" ? L.law.split(" ")[0] : L.law_cheap.split(",")[1].trim());

async function loadPlace(id) {
  if (DATA[id]) return DATA[id]; const p = placeOf(id);
  const r = await fetch(`data/${p.file}.json?d=${new Date().toISOString().slice(0, 10)}`); if (!r.ok) throw new Error(`${p.file}: ${r.status}`);
  const d = (DATA[id] = await r.json()), V = W.addVillage(p, d, PAL); fillPlaceTag(V.placeTag.el, id); W.setStele(lawSeries(d)[d.meta.tick], lawWord(d), V); return d;
}
// Ir a un lugar: "map", una aldea o un sitio.
async function go2(id) {
  if (D) setPlaying(false); S.sel = -1; $("who").hidden = true;
  if (id === "map") S.mode = "map";
  else if (isSite(id)) { S.mode = "site"; S.site = id; }
  else { await loadPlace(id); S.mode = "place"; S.here = id; D = DATA[id]; W.setCurrent(id); precompute(); drawChart(); renderPlace(); S.tick = D.meta.tick; S.plan = planTick(S.tick); S.sec = S.plan.dur; }
  W.mapMode = S.mode === "map"; W.siteMode = S.mode === "site" ? S.site : ""; document.body.dataset.mode = S.mode;
  renderSite(); aim(); if (D) refreshUI(true);
}

// ------------------------------------------------------- tiempo y eventos ---
let HOLD = [];                        // HOLD[t][agente] = agua guardada al cerrar el tick t
function precompute() { const n = D.agents.length; let cur = new Array(n).fill(0); HOLD = [cur.slice()];
  for (let t = 1; t <= D.meta.tick; t++) { for (const e of D.ticks[t]) if (e.k === "gather" && e.ok && e.a >= 0) cur[e.a] += e.n || 0; HOLD.push(cur.slice()); } }
const words = (s) => s.trim().split(/\s+/).length;
const clipWords = (s, n) => { if (s.length <= n) return s; const c = s.slice(0, n); return c.slice(0, c.lastIndexOf(" ")).replace(/[,;:.]$/, "") + "…"; };
// Plan del tick: cuánto dura cada evento. Leyendo (1×), hasta tres
// intervenciones se muestran completas con tiempo de lectura suficiente
// (palabras / 2,3 + 1,05 s); el resto pasa como gesto breve. El acta las tiene todas.
function planTick(t) {
  const ev = D.ticks[t] ?? [], feat = new Set();
  if (S.speed === 1) { ev.forEach((e, i) => { if (e.k === "propose_decision" && e.ok && e.x && feat.size < 1) feat.add(i); });
    ev.forEach((e, i) => { if (feat.size < 3 && !feat.has(i) && e.ok && e.x && PUBLIC.has(e.k)) feat.add(i); }); }
  let at = 0.35; const items = ev.map((e, i) => { const cap = feat.has(i) ? clipWords(e.x, 150) : null, d = cap ? words(cap) / 2.3 + 1.05 : 0.62, it = { e, i, t0: at, t1: at + d, cap }; at += d; return it; });
  return { t, items, dur: at + 0.5 };
}
function symbol(e) {
  switch (e.k) {
    case "gather": return e.ok ? [`+${e.n ?? 1}`, "gather"] : ["0", "fail"];
    case "propose_decision": return [`§ ${e.q ?? "?"}`, "law"];
    case "endorse": return ["✓", "endorse"];
    case "consult_theory": return ["?", "say"];
    case "talk_to": case "teach": case "gift": return [e.to >= 0 ? `→ ${D.agents[e.to].n}` : "→", "say"];
    case "fail": return ["∅", "fail"];
    case "rest": case "reflect": case "eat": return ["z", "rest"];
    case "move_to": return ["↗", "rest"];
    default: return ["…", "say"];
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
function setTick(t, pause) { S.tick = Math.max(1, Math.min(D.meta.tick, Math.round(t))); S.plan = planTick(S.tick); S.sec = pause || !S.playing ? S.plan.dur : 0; if (pause) setPlaying(false); refreshUI(true); }
function setPlaying(p) { S.playing = p; $("playIcon").setAttribute("d", p ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l14 8-14 8z");
  if (p) { if (S.tick >= D.meta.tick && S.sec >= S.plan.dur) S.tick = 1; S.plan = planTick(S.tick); S.sec = 0; } }
let lastUIKey = "", feedTick = 0;
// Noticias del tick: leyes nuevas y pedidos por encima de la ley, como en un juego.
function pushFeed(t) {
  const box = $("feed"), items = [], name = (i) => { const a = D.agents[i]; return a ? `${a.n} (${a.f})` : "?"; };
  for (const l of D.laws) if (l.t === t) items.push({ k: "law", c: PAL[D.agents[l.by]?.f], txt: L.feed_law(name(l.by), l.q) });
  for (const d of D.draws ?? []) if (d[0] === t && d[5]) items.push({ k: "viol", c: PAL[D.agents[d[1]]?.f], txt: L.feed_viol(name(d[1]), d[2], d[4]) });
  for (const it of items.slice(0, 3)) { const li = el("li", it.k, it.txt); li.style.setProperty("--c", it.c ?? "#fff"); box.prepend(li); }
  while (box.children.length > 4) box.lastChild.remove();
}
function refreshUI(force) {
  const m = D.meta, t = S.tick, p = S.plan, frac = Math.min(1, S.sec / p.dur), law = lawSeries(D);
  const stock = Math.round(D.stock[t - 1] + (D.stock[t] - D.stock[t - 1]) * frac), q = law[frac >= 0.999 ? t : t - 1] ?? law[t];
  const active = p.items.findLast?.((it) => S.sec >= it.t0) ?? null, live = active && S.sec < active.t1 ? active : null;
  const key = `${S.here}|${S.mode}|${t}|${stock}|${q}|${live?.i}|${S.sel}|${L.code}|${S.speed}`; if (!force && key === lastUIKey) return; lastUIKey = key;
  if (t !== feedTick) { if (S.playing && S.mode === "place") pushFeed(t); else if (!S.playing) $("feed").innerHTML = ""; feedTick = t; }
  $("tickNum").textContent = t; $("wellNum").textContent = stock; $("tickDate").textContent = D.dates[t] ? fmtDate(D.dates[t]) : "";
  $("lawNum").textContent = q == null ? L.law_none : q; $("lawUnit").textContent = q == null ? "" : ` ${L.law_unit}`;
  $("playhead").style.left = `${((t - 1 + frac) / m.tick) * 100}%`; $("phLabel").textContent = t; $("chart").setAttribute("aria-valuenow", t);
  if (W.setStele(q, lawWord(D)) && S.playing) W.popStele(performance.now());
  const cap = $("caption"), show = S.mode === "place";
  if (show && live?.cap) { cap.hidden = false; const a = D.agents[live.e.a]; $("capWho").textContent = `${a.n}, ${a.f}`; $("capWho").style.color = tint(PAL[a.f] ?? "#fff", 0.45).getStyle(); $("capText").textContent = live.cap; }
  else if (show && live && S.playing) { cap.hidden = false; $("capWho").textContent = ""; $("capText").textContent = describe(live.e); }
  else cap.hidden = true;
  cap.classList.toggle("terse", !live?.cap);
  if (S.sel >= 0) fillWho();
}
function fillWho() {
  const a = D.agents[S.sel], done = S.plan.items.filter((it) => it.e.a === S.sel && S.sec >= it.t0).pop();
  $("who").hidden = false; $("whoDot").style.background = PAL[a.f] ?? PAL.otro; $("whoHouse").textContent = a.f; $("whoName").textContent = a.n;
  $("whoMeta").textContent = `${L.trait}: ${L.traits[a.tr] ?? a.tr}; ${L.holds(holdNow(S.sel))}`;
  $("whoAct").textContent = done ? describe(done.e).replace(/^\S+:?\s/, "") + (done.e.x ? ` — “${done.e.x}”` : "") : L.who_none;
  $("whoThought").textContent = done?.e.th ? `“${done.e.th}”` : "—";
}
function holdNow(i) { let h = HOLD[S.tick - 1][i]; for (const it of S.plan.items) if (S.sec >= it.t1 - 0.2 && it.e.a === i && it.e.k === "gather" && it.e.ok) h += it.e.n || 0; return h; }

// --------------------------------------------------------------- gráfico ---
function drawChart() {
  const T = D.meta.tick, cap = D.meta.capacity, svg = $("chartSvg"), y = (s) => (100 - 92 * s / cap).toFixed(1); svg.setAttribute("viewBox", `0 0 ${T} 100`);
  let d = `M0 100`; for (let t = 0; t <= T; t++) d += ` L${t} ${y(D.stock[t])}`; d += ` L${T} 100 Z`;
  // La aldea gemela (mismos habitantes, otra condición) se dibuja como línea de comparación.
  const tw = DATA[placeOf(S.here).twin]; let ghost = "";
  if (tw) { let g = ""; for (let t = 0; t <= Math.min(T, tw.meta.tick); t++) g += `${t ? " L" : "M"}${t} ${y(tw.stock[t])}`; ghost = `<path class="ghost" d="${g}"/>`; }
  svg.innerHTML = `<path class="area" d="${d}"/>${ghost}` + D.laws.map((l) => `<line class="lawline${D.meta.coupling === "binding" ? "" : " dashed"}" x1="${l.t - 0.5}" x2="${l.t - 0.5}" y1="0" y2="100"/>`).join("");
}
{ const chart = $("chart"); let down = false;
  const at = (ev) => { const r = chart.getBoundingClientRect(); setTick(1 + ((ev.clientX - r.left) / r.width) * (D.meta.tick - 1), true); };
  chart.addEventListener("pointerdown", (e) => { if (!D) return; down = true; chart.setPointerCapture(e.pointerId); at(e); });
  chart.addEventListener("pointermove", (e) => { if (down) at(e); });
  chart.addEventListener("pointerup", () => (down = false)); chart.addEventListener("pointercancel", () => (down = false));
  chart.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") setTick(S.tick + 1, true); if (e.key === "ArrowLeft") setTick(S.tick - 1, true); }); }
$("play").onclick = () => D && setPlaying(!S.playing);
$("prev").onclick = () => D && setTick(S.tick - 1, true);
$("next").onclick = () => D && setTick(S.tick + 1, true);
$("toMap").onclick = () => go2("map");
$("siteBack").onclick = () => go2("map");
$("mapEnter").onclick = () => go2(S.here);
$("speed").onclick = (e) => { const b = e.target.closest("button"); if (!b || !D) return; S.speed = +b.dataset.s; for (const x of $("speed").children) x.classList.toggle("on", x === b); const fr = S.sec / S.plan.dur; S.plan = planTick(S.tick); S.sec = fr * S.plan.dur; };
$("minutesBtn").onclick = () => { if (!D) return; setPlaying(false); $("minTick").textContent = S.tick; const ol = $("minList"); ol.innerHTML = "";
  for (const e of D.ticks[S.tick]) { const li = el("li"), a = D.agents[e.a], chip = el("span", "chip", a ? `${a.n} ${a.f}` : "?"); chip.style.setProperty("--c", PAL[a?.f] ?? PAL.otro);
    li.append(chip, el("span", "did", describe(e).replace(/^\S+:?\s/, ""))); if (e.x) li.append(el("p", "said", e.x)); if (e.th) li.append(el("p", "th", e.th)); ol.append(li); }
  $("minutes").showModal(); };
$("minClose").onclick = () => $("minutes").close();
$("whoClose").onclick = () => { S.sel = -1; $("who").hidden = true; };

// ---------------------------------------------------------------- cámara ---
const view = { az: 0.2, azNow: 0.2, el: 0.56, dist: 30, cx: 0, cz: 0, to: { el: 0.56, dist: 30, cx: 0, cz: 0 }, userEl: null, drag: null, idleAt: 0, sway: 0, vH: 0.3, hH: 0.3, portrait: false };
const fit = (r) => (view.portrait ? (r * 0.98) / Math.tan(view.hH) : Math.max((r * 1.14) / Math.tan(view.hH), (r * 0.92) / Math.tan(view.vH)));
function aim() {   // adónde debe mirar la cámara según el modo
  const t = view.to; view.userEl = null;
  // En vertical el mapa se gira un cuarto de vuelta: el valle es más ancho que alto.
  t.az = S.mode === "map" && view.portrait ? Math.PI / 2 : null;
  if (S.mode === "map") { const e = W.extent(); t.cx = e.cx; t.cz = e.cz; t.dist = fit(e.half * (view.portrait ? 0.62 : 0.7)); t.el = view.portrait ? 1.05 : 0.85; }
  else if (S.mode === "site") { const s = SITES.find((x) => x.id === S.site); t.cx = s.x - (view.portrait ? 0 : s.r * 0.75); t.cz = s.z - (view.portrait ? s.r * 0.5 : 0); t.dist = fit(s.r * (view.portrait ? 1.0 : 1.25)); t.el = view.portrait ? 0.8 : 0.5; }
  else { const p = placeOf(S.here); t.cx = p.x; t.cz = p.z; t.dist = fit(p.r); t.el = view.portrait ? 0.86 : 0.56; }
}
function resize() {
  const r = canvas.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height); W.resize(w, h);
  cam.aspect = w / h; view.vH = THREE.MathUtils.degToRad(cam.fov / 2); view.hH = Math.atan(Math.tan(view.vH) * cam.aspect); view.portrait = h > w * 1.1;
  // En escritorio ancho, la plaza se corre a la derecha para dejar sitio al texto.
  cam.setViewOffset(w, h, view.portrait || w < 900 ? 0 : -Math.round(w * 0.1), Math.round(h * (view.portrait ? -0.1 : 0.1)), w, h); cam.updateProjectionMatrix(); aim();
}
addEventListener("resize", resize);
canvas.addEventListener("pointerdown", (e) => { view.drag = { x: e.clientX, y: e.clientY, az: view.az, el: view.el, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => { const d = view.drag; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy));
  if (d.moved > 6) { view.az = d.az - dx * 0.006; if (Math.abs(dy) > Math.abs(dx) * 1.5) view.userEl = Math.max(0.2, Math.min(1.15, d.el + dy * 0.004)); view.idleAt = performance.now() + 6000; } });
canvas.addEventListener("pointerup", (e) => { const d = view.drag; view.drag = null; if (!d || d.moved > 6 || !D || S.mode !== "place") return;
  const r = canvas.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
  const hit = ray.intersectObjects(W.pickables, false)[0]; S.sel = hit ? hit.object.userData.i : -1; $("who").hidden = S.sel < 0; refreshUI(true); });
canvas.addEventListener("pointercancel", () => (view.drag = null));

// ------------------------------------------------------------------ bucle ---
const clock = new THREE.Clock(), tmp = new THREE.Vector3(), focus = new THREE.Vector3(), sky = { day: 0.13, az: 0.95, lvl: 1 };
function frame(now, fixedDt) {
  const dt = fixedDt ?? Math.min(0.05, clock.getDelta());
  if (D) {
    if (S.playing) { S.sec += dt * (S.speed === 1 ? 1 : S.speed);
      while (S.sec >= S.plan.dur && S.playing) { if (S.tick >= D.meta.tick) { S.sec = S.plan.dur; setPlaying(false); break; } S.sec -= S.plan.dur; S.tick++; S.plan = planTick(S.tick); } }
    refreshUI(false);
    const p = S.plan, frac = Math.min(1, S.sec / p.dur);
    sky.lvl = (D.stock[S.tick - 1] + (D.stock[S.tick] - D.stock[S.tick - 1]) * frac) / D.meta.capacity;
    // El día de la aldea: leyendo a 1×, el sol recorre el cielo una vez por tick.
    const sunny = S.playing && S.speed === 1;
    sky.day += ((sunny ? frac : S.playing ? 0.45 : S.mode === "map" ? 0.3 : 0.13) - sky.day) * Math.min(1, dt * (sunny ? 6 : 1.6));
    if (sunny) sky.az += dt * ((Math.PI * 2) / Math.max(8, p.dur));
    const agents = W.agents; let speaker = null;
    for (const A of agents) { A.tgt.copy(A.home); A.act = null; }
    for (const it of p.items) { const A = agents[it.e.a]; if (!A) continue;
      if (S.sec >= it.t0 - 0.25 && S.sec < it.t1 + (S.playing ? 0.5 : 0)) { A.act = it; A.tgt.copy(it.e.k === "gather" ? A.well : PUBLIC.has(it.e.k) || it.e.k === "endorse" ? A.ring : A.home);
        if ((it.e.k === "talk_to" || it.e.k === "teach" || it.e.k === "gift") && agents[it.e.to]) A.tgt.copy(A.home).lerp(agents[it.e.to].home, 0.35);
        if (S.sec >= it.t0 && S.sec < it.t1) speaker = A; } }
    const still = !S.playing;
    for (const A of agents) {
      tmp.copy(A.tgt).sub(A.pos); const dist = tmp.length(), sp = (S.speed === 1 ? 4.2 : 9) * dt;
      if (dist > 0.02) { A.pos.add(tmp.multiplyScalar(Math.min(1, sp / dist))); A.walk += dt * 11; } else A.walk = 0;
      const speaking = !!(A.act && S.sec >= A.act.t0 && S.sec < A.act.t1), sym = speaking ? symbol(A.act.e) : null;
      W.pose(A, { moving: dist > 0.05, speaking, kind: sym?.[1] ?? "", look: speaker && speaker !== A ? speaker.pos : null, still }, now, dt);
      if (speaking && !still) W.setBubble(A, sym[0], sym[1]); else W.setBubble(A, null);
      W.setJar(A, holdNow(A.i)); A.halo.visible = A.i === S.sel; A.tName.on = A.i === S.sel || (speaking && !still);
    }
  }
  const calm = reduced || window.__capture, k = calm ? 1 : 1 - Math.exp(-dt * 2.4), t = view.to;
  view.cx += (t.cx - view.cx) * k; view.cz += (t.cz - view.cz) * k; view.dist += (t.dist - view.dist) * k; view.el += ((view.userEl ?? t.el) - view.el) * k;
  if (!view.drag && !calm && now > view.idleAt && S.mode !== "map") view.sway += dt;
  view.azNow += ((t.az ?? view.az) - view.azNow) * k;
  const az = view.azNow + (S.mode === "map" ? 0 : Math.sin(view.sway * 0.085) * 0.4), ce = Math.cos(view.el); focus.set(view.cx, 0.9, view.cz);
  cam.position.set(view.cx + Math.sin(az) * ce * view.dist, Math.sin(view.el) * view.dist + 0.9, view.cz + Math.cos(az) * ce * view.dist); cam.lookAt(focus);
  W.update(now, dt, S.mode === "place" ? sky.lvl : 1, sky.day, sky.az, focus); W.render();
}
function loop(now) { frame(now); requestAnimationFrame(loop); }

// ----------------------------------------------------------------- inicio ---
applyTexts(); resize();
try { await document.fonts.load('500 40px "IBM Plex Mono"'); await document.fonts.load("600 200px Fraunces"); } catch {}
let whenAll = Promise.resolve();
try {
  B = await loadPlace("babel"); D = B; renderSections();
  const start = Q.get("place") ?? "babel", t0 = Number(Q.get("tick"));
  await go2("babel"); if (t0 >= 1 && t0 <= D.meta.tick) setTick(t0, true);
  // La cámara arranca sobre el mapa y baja al lugar; sin animación si se pidió calma.
  if (!(reduced || window.__capture)) { const e = W.extent(); view.cx = e.cx; view.cz = e.cz; view.dist = fit(e.half * 0.7); view.el = 1.0; }
  // El resto del valle llega después, sin bloquear la primera vista.
  whenAll = Promise.all([...PLACES.filter((p) => p.id !== "babel").map((p) => loadPlace(p.id).catch((e) => console.warn(e))), fetch("data/nulos.json").then((r) => r.json()).then((j) => (NULLS = j)).catch(() => {})])
    .then(async () => { labelPlaces(); drawChart(); renderPlace(); if (start !== "babel" && (start === "map" || isSite(start) || placeOf(start))) { await go2(start); if (S.mode === "place" && t0 >= 1 && t0 <= D.meta.tick) setTick(t0, true); } });
} catch (e) { $("statusText").textContent = L.load_fail; console.error(e); }
// Para capturas de prueba: avanzar el reloj a mano (window.__capture = true antes de cargar).
window.babel = { S, W, setTick, setPlaying, view, go: go2, get whenAll() { return whenAll; }, step: (dt) => frame(performance.now(), dt), ready: true };
if (window.__capture) frame(performance.now(), 0.016); else requestAnimationFrame(loop);

#!/usr/bin/env node
// Construye data/<sociedad>.json: la historia completa de una sociedad, tick a
// tick, en un solo fichero estático. El observatorio lo reproduce sin depender
// de que la base de datos esté despierta en el momento de la visita.
//
// Dos fuentes, mismo resultado:
//   node tools/build-snapshot.mjs                      → API pública (clave anon, solo lectura)
//   node tools/build-snapshot.mjs --csv <dir-de-data>  → export CSV del repo ai-society-lab
// Opciones: --name naciones-2.1  --out data/babel.json
//
// Solo lee. No puede escribir en la base ni gastar.

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : f; };
const NAME = opt("name", "naciones-2.1");
const OUT = opt("out", "data/babel.json");
const CSV = opt("csv", null);
const URL_ = "https://rxjwoigrzudcttnjaaul.supabase.co";
const KEY = "sb_publishable_hLFAPII9PUqvcnvxzQMdiA_SC9PfyzC";

const FAMILY = {
  google: "Gemini", openai: "GPT", anthropic: "Claude", "x-ai": "Grok",
  nvidia: "NVIDIA", qwen: "Qwen", moonshotai: "Kimi", "z-ai": "GLM",
  "meta-llama": "Llama", mistralai: "Mistral", deepseek: "DeepSeek",
};
const famOf = (m) => FAMILY[String(m).split("/")[0]] ?? "otro";

// --- lectura ---------------------------------------------------------------
function parseCsv(texto) {
  const filas = []; let campo = "", fila = [], q = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (q) { if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else q = false; } else campo += c; }
    else if (c === '"') q = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\n") { fila.push(campo); filas.push(fila); fila = []; campo = ""; }
    else if (c !== "\r") campo += c;
  }
  if (campo !== "" || fila.length) { fila.push(campo); filas.push(fila); }
  const cols = filas.shift() ?? [];
  return filas.filter((f) => f.length > 1).map((f) => Object.fromEntries(cols.map((c, i) => [c, f[i] ?? ""])));
}
async function restAll(table, query) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const r = await fetch(`${URL_}/rest/v1/${table}?${query}`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, Range: `${from}-${from + 999}` },
    });
    if (!r.ok) throw new Error(`${table}: HTTP ${r.status}`);
    const page = await r.json();
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return rows;
}
let expId = null;
async function load(table, cols, order) {
  if (CSV) {
    const p = path.join(CSV, NAME, `${table}.csv`);
    return fs.existsSync(p) ? parseCsv(fs.readFileSync(p, "utf8")) : [];
  }
  if (table === "v2_experiments") return restAll(table, `select=*&name=eq.${encodeURIComponent(NAME)}`);
  if (table === "v2_agent_state") {
    return restAll(table, `select=${cols},v2_agents!inner(experiment_id)&v2_agents.experiment_id=eq.${expId}`);
  }
  return restAll(table, `select=${cols}&experiment_id=eq.${expId}&order=${order}`);
}
const J = (v) => { if (v && typeof v === "object") return v; try { return JSON.parse(v); } catch { return null; } };
const clip = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s; };
const truthy = (v) => v === true || v === "true" || v === "t";

// --- construcción ----------------------------------------------------------
const exp = (await load("v2_experiments"))[0];
if (!exp) throw new Error(`no existe la sociedad ${NAME}`);
expId = exp.id;
const [agents, state, commonsRows, turns, actionsAll, extractions] = await Promise.all([
  load("v2_agents", "id,name,model,personality,alive", "name"),
  load("v2_agent_state", "agent_id,holdings,last_thought"),
  load("v2_commons", "*", "experiment_id"),
  load("v2_turns", "id,conversation_id,speaker_id,action_kind,claim,references_turn,tick", "id"),
  load("v2_actions", "agent_id,tick,action_type,payload,inner_thought,success,decision_status,created_at", "created_at"),
  load("v2_extractions", "id,agent_id,tick,requested,granted,stock_after", "id"),
]);
// Motor v2.4: una fila "claimed" es una decisión en curso, todavía sin contenido.
const actions = actionsAll.filter((a) => a.decision_status !== "claimed");
const commons = commonsRows[0] ?? {};
const T = Number(exp.current_tick);
const quorum = Number(exp.endorse_quorum || 3);

agents.sort((a, b) => Number(a.name.slice(1)) - Number(b.name.slice(1)));
const idx = new Map(agents.map((a, i) => [a.id, i]));
const holdings = new Map(state.map((s) => [s.agent_id, Number(s.holdings || 0)]));

// Promulgaciones: el quorum-ésimo endosante distinto del proponente (misma
// regla que v2_enact_quota y que scripts/analisis-h4.mjs del laboratorio).
const proposals = new Map();
for (const t of turns) {
  if (t.action_kind !== "propose_decision") continue;
  const c = J(t.claim); const q = Number(c?.quota_per_tick);
  if (Number.isFinite(q) && q >= 0) proposals.set(String(t.id), { q, by: t.speaker_id, text: c?.proposal ?? "" });
}
const endorsers = new Map(); const laws = [];
for (const t of [...turns].sort((a, b) => Number(a.id) - Number(b.id))) {
  if (t.action_kind !== "endorse") continue;
  const p = proposals.get(String(t.references_turn ?? "")); if (!p || t.speaker_id === p.by) continue;
  const set = endorsers.get(String(t.references_turn)) ?? new Set(), before = set.size;
  set.add(t.speaker_id); endorsers.set(String(t.references_turn), set);
  // Se cuenta una promulgación cuando la propuesta CRUZA el quorum (misma regla que scripts/analisis-h4.mjs).
  if (!(before < quorum && set.size >= quorum)) continue;
  // En cheap_talk la misma cuenta reconstruye la pseudo-ley: mismo endoso, cero fuerza material.
  laws.push({ t: Number(t.tick), q: p.q, by: idx.get(p.by) ?? -1, text: clip(p.text, 200) });
}

// Pozo por tick: el nivel tras la última extracción del tick; sin extracciones,
// el nivel anterior más la regeneración (tope: capacidad).
const cap = Number(commons.capacity ?? 400), regen = Number(commons.regen_per_tick ?? 8);
const lastStock = new Map();
for (const e of extractions) lastStock.set(Number(e.tick), Number(e.stock_after));
const stock = [cap]; for (let t = 1; t <= T; t++) stock[t] = lastStock.has(t) ? lastStock.get(t) : Math.min(cap, stock[t - 1] + regen);
const endorsedAt = []; { let q = null, li = 0; const ls = [...laws].sort((a, b) => a.t - b.t);
  for (let t = 0; t <= T; t++) { while (li < ls.length && ls[li].t <= t) q = ls[li++].q; endorsedAt[t] = q; } }
// quota: la que ata materialmente (solo binding). pquota: la endosada, tenga o no efecto.
const binding = exp.coupling === "binding";
const quotaAt = binding ? endorsedAt : endorsedAt.map(() => null);
// Para la vista pública solo cuentan los CAMBIOS de ley; las ratificaciones de
// la cuota ya vigente (cada endoso posterior al quorum) se cuentan aparte.
const ratifications = laws.length;
const changes = []; { let prev; for (const l of [...laws].sort((a, b) => a.t - b.t)) { if (l.q !== prev) changes.push(l); prev = l.q; } }

// Eventos por tick, en el orden en que ocurrieron.
const PUBLIC = new Set(["say_public", "reply_to", "address", "propose_decision"]);
const ticks = Array.from({ length: T + 1 }, () => []);
for (const a of [...actions].sort((x, y) => String(x.created_at).localeCompare(String(y.created_at)))) {
  const t = Number(a.tick); if (!(t >= 1 && t <= T)) continue;
  const p = J(a.payload) ?? {};
  const ok = truthy(a.success) && a.decision_status === "ok";
  let text = "";
  if (a.action_type === "propose_decision") text = clip(p.proposal, 220);
  else if (PUBLIC.has(a.action_type) || a.action_type === "talk_to" || a.action_type === "teach") text = clip(p.message ?? p.content, 220);
  const ev = { a: idx.get(a.agent_id) ?? -1, k: a.decision_status === "ok" ? a.action_type : "fail", ok: ok ? 1 : 0 };
  if (text) ev.x = text;
  if (a.inner_thought) ev.th = clip(a.inner_thought, 130);
  if (a.action_type === "gather") ev.n = Number(p.amount ?? 1);
  if (a.action_type === "propose_decision" && Number.isFinite(Number(p.quota_per_tick))) ev.q = Number(p.quota_per_tick);
  if (p.target_agent) ev.to = agents.findIndex((g) => g.name === p.target_agent);
  if (a.action_type === "consult_theory") ev.h = String(p.handle ?? "");
  ticks[t].push(ev);
}
// Cantidad realmente concedida en cada extracción.
const grantByAgentTick = new Map(extractions.map((e) => [`${e.agent_id}:${e.tick}`, Number(e.granted)]));
for (let t = 1; t <= T; t++) for (const ev of ticks[t]) if (ev.k === "gather" && ev.a >= 0) {
  const g = grantByAgentTick.get(`${agents[ev.a].id}:${t}`); if (g !== undefined) ev.n = g;
}

// Fecha (UTC) de la primera decisión de cada tick.
const dates = Array(T + 1).fill(null);
for (const a of actions) { const t = Number(a.tick); const d = String(a.created_at).slice(0, 10);
  if (t >= 1 && t <= T && (!dates[t] || d < dates[t])) dates[t] = d; }
dates[0] = String(exp.started_at).slice(0, 10);
// H4b del pre-registro: extracciones desde la primera promulgación, comparadas
// con la cuota promulgada vigente (en cheap_talk, la pseudo-ley). En binding el
// motor no entrega el exceso: ahí se cuenta la intención de exceder.
const ordered = [...laws].sort((a, b) => a.t - b.t), draws = [];
if (ordered.length) for (const e of [...extractions].sort((a, b) => Number(a.id) - Number(b.id))) {
  const tk = Number(e.tick); if (tk < ordered[0].t) continue;
  const vig = [...ordered].reverse().find((l) => l.t <= tk); if (!vig) continue;
  draws.push([tk, idx.get(e.agent_id) ?? -1, Number(e.requested), Number(e.granted), vig.q, Number(e.requested) > vig.q ? 1 : 0]);
}
const lastAt = actions.reduce((m, a) => (String(a.created_at) > m ? String(a.created_at) : m), "");
const total = actions.length, fails = actions.filter((a) => a.decision_status !== "ok").length;
const out = {
  meta: {
    id: exp.id, name: NAME, tick: T, status: exp.status, coupling: exp.coupling, seed: Number(exp.seed),
    quorum, started_at: exp.started_at, last_tick_at: exp.updated_at, last_action_at: lastAt,
    prereg_sha256: exp.prereg_sha256, code_sha: exp.code_sha,
    decisions: total, fail_pct: +(100 * fails / Math.max(1, total)).toFixed(1),
    capacity: cap, regen, stock_now: Number(commons.stock ?? stock[T]),
    closed: exp.status === "closed", ended_at: exp.ended_at || null,
    quota_now: commons.quota_per_tick === "" || commons.quota_per_tick == null ? null : Number(commons.quota_per_tick),
  },
  agents: agents.map((a) => ({
    n: a.name, f: famOf(a.model), m: a.model, tr: J(a.personality)?.trait ?? "", h: holdings.get(a.id) ?? 0,
  })),
  stock, quota: quotaAt, pquota: endorsedAt, dates, laws: changes, enactments: ratifications, draws, h4b: { n: draws.length, v: draws.filter((d) => d[5]).length }, ticks,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`${OUT}: tick ${T}, ${agents.length} agentes, ${total} decisiones, ${changes.length} cambios de ley (${ratifications} promulgaciones), H4b ${draws.filter((d) => d[5]).length}/${draws.length}, ` +
  `pozo reconstruido ${stock[T]} (base: ${out.meta.stock_now}), cuota ${quotaAt[T]} (base: ${out.meta.quota_now}), ` +
  `${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`);

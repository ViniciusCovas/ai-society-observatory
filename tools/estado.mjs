#!/usr/bin/env node
// Vigía diario del laboratorio. Lee la API pública (clave anon, solo lectura),
// escribe data/estado.json y, si algo necesita atención, deja el texto de la
// alerta en el fichero que indique --alertas. No puede escribir en la base ni
// gastar.
//
// Entorno (lo pone el workflow diario):
//   SOCIEDADES     valor de la variable del latido; vacío = Babel en pausa por decisión
//   SERIE_ACTIVA   "true" si la serie ENTRE (un par cada dos semanas) debe estar corriendo
//   PERENNE_STATE  estado del workflow del latido según la API de GitHub
//
// Uso: node tools/estado.mjs --out data/estado.json --alertas /tmp/alertas.md

import fs from "node:fs";

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : f; };
const OUT = opt("out", "data/estado.json");
const ALERTAS = opt("alertas", null);
const URL_ = process.env.ESTADO_API_URL || "https://rxjwoigrzudcttnjaaul.supabase.co";
const KEY = "sb_publishable_hLFAPII9PUqvcnvxzQMdiA_SC9PfyzC";
const HORA = 36e5;

async function rest(q) {
  const r = await fetch(`${URL_}/rest/v1/${q}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!r.ok) throw new Error(`${q.split("?")[0]}: HTTP ${r.status}`);
  return r.json();
}
async function ultimaAccion(id) {
  const [a] = await rest(`v2_actions?experiment_id=eq.${id}&select=created_at&order=created_at.desc&limit=1`);
  return a?.created_at ?? null;
}

const ahora = Date.now();
const horasDesde = (iso) => (iso ? Math.round((ahora - Date.parse(iso)) / HORA) : null);
const babelDebeCorrer = (process.env.SOCIEDADES ?? "").trim() !== "";
const serieDebeCorrer = process.env.SERIE_ACTIVA === "true";
const perenne = process.env.PERENNE_STATE || "desconocido";
const alertas = [];
const estado = { verificado: new Date(ahora).toISOString(), sociedades: {}, serie: null, latido: { workflow: perenne, debe_correr: babelDebeCorrer }, abandonadas: 0, alertas };

try {
  const exps = await rest("v2_experiments?select=id,name,status,current_tick,max_ticks,created_at");
  for (const [clave, nombre] of [["babel", "naciones-2.1"], ["espejo", "perenne-2.1"]]) {
    const e = exps.find((x) => x.name === nombre);
    if (!e) { alertas.push(`No encuentro la sociedad ${nombre} en la base.`); continue; }
    const ult = await ultimaAccion(e.id);
    estado.sociedades[clave] = { nombre, estado: e.status, ronda: Number(e.current_tick), ultima_accion: ult, horas_sin_actividad: horasDesde(ult), en_pausa_por_decision: !babelDebeCorrer };
    if (babelDebeCorrer && horasDesde(ult) > 48) alertas.push(`${nombre} (ronda ${e.current_tick}) no registra actividad desde hace ${horasDesde(ult)} h y el latido está configurado para correr. Revisar saldo del proveedor y el workflow perenne.`);
  }
  if (babelDebeCorrer && perenne !== "active") alertas.push(`El workflow del latido está en estado «${perenne}». GitHub lo desactiva tras 60 días sin actividad en el repositorio; reactivarlo desde Actions.`);

  const serie = exps.filter((x) => /^serie-[pw]\d+-/.test(x.name)).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  if (serie.length) {
    const ult = serie[0];
    estado.serie = { ultima: ult.name, estado: ult.status, ronda: Number(ult.current_tick), creada: ult.created_at, corridas: serie.length };
    if (serieDebeCorrer && horasDesde(ult.created_at) > 15 * 24) alertas.push(`La serie no crea un par desde hace ${Math.round(horasDesde(ult.created_at) / 24)} días (última: ${ult.name}).`);
    const colgadas = serie.filter((x) => x.status === "active" && horasDesde(x.created_at) > 48);
    if (colgadas.length) alertas.push(`Corridas de la serie abiertas hace más de 48 h: ${colgadas.map((x) => x.name).join(", ")}.`);
  } else if (serieDebeCorrer) {
    alertas.push("La serie está activada pero todavía no hay ninguna corrida.");
  }

  const permanentes = new Set(["naciones-2.1", "perenne-2.1"]);
  estado.abandonadas = exps.filter((x) => x.status === "active" && !permanentes.has(x.name) && !/^serie-w/.test(x.name) && horasDesde(x.created_at) > 30 * 24).length;
} catch (e) {
  alertas.push(`No pude leer la API pública: ${e.message}.`);
}

fs.writeFileSync(OUT, JSON.stringify(estado, null, 1) + "\n");
if (ALERTAS) fs.writeFileSync(ALERTAS, alertas.length ? alertas.map((a) => `- ${a}`).join("\n") + "\n" : "");
console.log(alertas.length ? `Alertas:\n${alertas.join("\n")}` : "Todo en orden.");

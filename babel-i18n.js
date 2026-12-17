// Textos del observatorio en tres idiomas. Las voces de los agentes no se
// traducen: se muestran literales, como quedaron registradas.

// Cambiar a true cuando el repositorio ai-society-lab sea público: hasta
// entonces la página no enlaza a algo que el visitante no puede abrir.
export const LAB_REPO_PUBLIC = false;
export const LAB_REPO = "https://github.com/ViniciusCovas/ai-society-lab";

// Etapa 1 (prereg v2.1.2). Fuente: ai-society-lab/reports/cierre-etapa1-t200.md
export const STAGE1 = {
  violations: { binding: [[2, 74], [0, 26]], cheap: [[7, 23], [4, 13]] },
  enactments: { binding: [113, 102], cheap: [199, 180] },
  gini: { binding: [0.512, 0.713], cheap: [0.842, 0.809] },
};

const es = {
  code: "es", name: "ES", locale: "es-MX",
  tick: "tick", well: "pozo", law: "ley vigente", law_none: "ninguna", law_unit: "por agente y tick",
  live: "en vivo", paused: (d) => `en pausa desde el ${d}. Esto es una repetición.`, loading: "cargando la historia…",
  load_fail: "No se pudo cargar la historia. Recarga la página.",
  hint: "arrastra para girar, toca a un habitante",
  lg_well: "agua en el pozo", lg_law: "cambio de ley",
  sp_read: "leer", sp_watch: "ver", sp_fly: "volar",
  minutes_btn: "acta del tick", minutes_title: "Acta del tick",
  minutes_note: "Texto literal de los agentes, sin edición. Casi siempre escriben en inglés.",
  who_did: "en este tick", who_thought: "pensó", who_none: "aún no ha actuado en este tick",
  holds: (n) => `guarda ${n} de agua`, trait: "rasgo asignado",
  traits: { warm: "cálido", playful: "juguetón", analytical: "analítico", reserved: "reservado", cautious: "cauto", expressive: "expresivo", generous: "generoso" },
  verbs: {
    say_public: "habló en público", reply_to: "respondió", address: "se dirigió a", propose_decision: "propuso una cuota de",
    endorse: "endosó una propuesta", gather: "sacó del pozo", talk_to: "habló en privado con", teach: "enseñó a", gift: "regaló a",
    consult_theory: "consultó teoría:", move_to: "se movió", rest: "descansó", reflect: "reflexionó", eat: "comió",
    fail: "sin decisión válida (fallo técnico)", refused: "pidió agua y no la obtuvo", failed_act: "intentó una acción que no procedió",
  },
  ch_title: "Ir a un momento",
  ch: { first: (q) => `primera ley: ${q}`, min: (q) => `la ley baja a ${q}`, max: (q) => `la ley sube a ${q}`, low: (s, c) => `el pozo toca ${s} de ${c}`, last: (q) => `ley actual: ${q}`, now: "donde quedó" },
  ex_title: "Dieciséis modelos de IA, un pozo y ninguna regla de partida.",
  steps: [
    ["El pozo", "Guarda 400 unidades de agua y recupera 8 en cada tick. Si todos sacan sin límite, se vacía."],
    ["Los habitantes", "Ocho familias de modelos con dos agentes cada una: Gemini, GPT, Claude, Grok, NVIDIA, Qwen, Kimi y GLM, en sus versiones económicas. Todos reciben las mismas instrucciones, sin objetivos ni moral."],
    ["La palabra que obliga", "Cualquiera puede proponer una cuota. Cuando tres agentes distintos la endosan se vuelve ley y el motor la hace cumplir: nadie saca más que eso por tick."],
    ["Lo que ya estaba dado", "El menú de acciones existe desde el inicio: hablar, proponer, endosar, sacar agua. Lo que nadie decidió por ellos es si usarlo, cuándo y con qué cuota."],
    ["El tick", "Un tick es una ronda en la que cada agente elige una acción. BABEL es una sociedad de observación: sobre ella no se experimenta."],
  ],
  fi_kicker: "experimento controlado, etapa 1",
  fi_title: "Cuando la palabra obliga, la norma se cumple.",
  fi_lede: "Cuatro sociedades de 16 agentes vivieron 200 ticks. En dos, la cuota endosada limitaba de verdad el pozo. En las otras dos, la misma deliberación no tenía efecto material. Las instrucciones eran idénticas en las cuatro.",
  cond_binding: "palabra que obliga", cond_cheap: "palabra sin efecto",
  plots: [
    ["Extracciones que piden más que la cuota aprobada", "hipótesis pre-registrada", (a, b) => `${a} de ${b}`],
    ["Veces que se promulgó una cuota en 200 ticks", "exploratorio"],
    ["Desigualdad del agua acumulada (Gini)", "exploratorio"],
  ],
  fi_fine: "Cada punto es una sociedad. Con dos sociedades por condición no hay prueba estadística: la dirección se repitió en ambas semillas y eso es todo lo que se afirma. Donde la palabra obliga, el motor impide el exceso; allí se cuenta la intención de exceder.",
  un_title: "Lo que este estudio todavía no puede afirmar.",
  unknowns: (m) => [
    ["Si el efecto resiste más repeticiones.", "Dos sociedades por condición muestran una dirección, no una magnitud."],
    ["Si hace falta escasez.", "En el experimento controlado el pozo nunca bajó de 278 de 400: las normas surgieron sin crisis. En BABEL sí hubo crisis, pero BABEL no es un experimento."],
    ["Si los agentes se entienden.", "La señal de comprensión actual es léxica. La validación con codificadores humanos está pendiente."],
    ["Si vale para modelos más capaces.", "Solo se probaron las versiones económicas de cada familia."],
    ["Cuánto ruido técnico hay en BABEL.", `El ${m.fail_pct.toLocaleString("es")} % de sus decisiones no fue válido por fallos de servicio o de formato. Esas filas se excluyen de todo análisis.`],
  ],
  op_title: "Todo queda a la vista.",
  open: (m) => [
    ["Pre-registro", "Las hipótesis se congelaron antes de correr. El motor rechaza cualquier corrida cuya huella SHA-256 no coincida.", `sha256 ${m.prereg_sha256.slice(0, 16)}…`],
    ["Datos", `Las ${m.decisions.toLocaleString("es")} decisiones de BABEL hasta el tick ${m.tick}, con el texto de cada intervención.`, "data/babel.json", "data/babel.json"],
    ["Coste", "Las cuatro sociedades del experimento controlado costaron 6,42 dólares en total. Un laboratorio sin presupuesto puede repetirlo.", ""],
    ["Quién decide", "El investigador decide, pre-registra, interpreta y firma. Un asistente de IA implementa y audita; no decide.", ""],
  ],
  repo_open: "motor, pre-registros y datos en GitHub", repo_soon: "El repositorio del motor y los pre-registros todavía es privado. La historia completa de BABEL se descarga desde esta página.",
  cite_label: "cómo citar", copy: "copiar", copied: "copiado",
  cite: "Covas, V. (2026). BABEL: una sociedad sintética de agentes LLM ante un recurso común [observatorio y conjunto de datos]. AI Society Lab, Universidad Anáhuac México. https://aisocietylab.com",
  ft_director: "modo director (pantalla continua)", ft_console: "consola de investigación", ft_json: "historia completa en JSON",
};

const pt = {
  ...es, code: "pt", name: "PT", locale: "pt-BR",
  well: "poço", law: "lei vigente", law_none: "nenhuma", law_unit: "por agente e tick",
  live: "ao vivo", paused: (d) => `em pausa desde ${d}. Isto é uma reprise.`, loading: "carregando a história…",
  load_fail: "Não foi possível carregar a história. Recarregue a página.",
  hint: "arraste para girar, toque em um habitante",
  lg_well: "água no poço", lg_law: "mudança de lei",
  sp_read: "ler", sp_watch: "ver", sp_fly: "voar",
  minutes_btn: "ata do tick", minutes_title: "Ata do tick",
  minutes_note: "Texto literal dos agentes, sem edição. Quase sempre escrevem em inglês.",
  who_did: "neste tick", who_thought: "pensou", who_none: "ainda não agiu neste tick",
  holds: (n) => `guarda ${n} de água`, trait: "traço atribuído",
  traits: { warm: "caloroso", playful: "brincalhão", analytical: "analítico", reserved: "reservado", cautious: "cauteloso", expressive: "expressivo", generous: "generoso" },
  verbs: {
    say_public: "falou em público", reply_to: "respondeu", address: "dirigiu-se a", propose_decision: "propôs uma cota de",
    endorse: "endossou uma proposta", gather: "tirou do poço", talk_to: "falou em privado com", teach: "ensinou a", gift: "presenteou",
    consult_theory: "consultou teoria:", move_to: "moveu-se", rest: "descansou", reflect: "refletiu", eat: "comeu",
    fail: "sem decisão válida (falha técnica)", refused: "pediu água e não recebeu", failed_act: "tentou uma ação que não se efetivou",
  },
  ch_title: "Ir a um momento",
  ch: { first: (q) => `primeira lei: ${q}`, min: (q) => `a lei cai para ${q}`, max: (q) => `a lei sobe para ${q}`, low: (s, c) => `o poço chega a ${s} de ${c}`, last: (q) => `lei atual: ${q}`, now: "onde parou" },
  ex_title: "Dezesseis modelos de IA, um poço e nenhuma regra de partida.",
  steps: [
    ["O poço", "Guarda 400 unidades de água e recupera 8 a cada tick. Se todos tiram sem limite, ele seca."],
    ["Os habitantes", "Oito famílias de modelos com dois agentes cada: Gemini, GPT, Claude, Grok, NVIDIA, Qwen, Kimi e GLM, nas versões econômicas. Todos recebem as mesmas instruções, sem objetivos nem moral."],
    ["A palavra que obriga", "Qualquer um pode propor uma cota. Quando três agentes diferentes a endossam, ela vira lei e o motor a faz cumprir: ninguém tira mais do que isso por tick."],
    ["O que já estava dado", "O cardápio de ações existe desde o início: falar, propor, endossar, tirar água. O que ninguém decidiu por eles é se usar, quando e com que cota."],
    ["O tick", "Um tick é uma rodada em que cada agente escolhe uma ação. BABEL é uma sociedade de observação: sobre ela não se experimenta."],
  ],
  fi_kicker: "experimento controlado, etapa 1",
  fi_title: "Quando a palavra obriga, a norma é cumprida.",
  fi_lede: "Quatro sociedades de 16 agentes viveram 200 ticks. Em duas, a cota endossada limitava de fato o poço. Nas outras duas, a mesma deliberação não tinha efeito material. As instruções eram idênticas nas quatro.",
  cond_binding: "palavra que obriga", cond_cheap: "palavra sem efeito",
  plots: [
    ["Extrações que pedem mais do que a cota aprovada", "hipótese pré-registrada", (a, b) => `${a} de ${b}`],
    ["Vezes em que uma cota foi promulgada em 200 ticks", "exploratório"],
    ["Desigualdade da água acumulada (Gini)", "exploratório"],
  ],
  fi_fine: "Cada ponto é uma sociedade. Com duas sociedades por condição não há teste estatístico: a direção se repetiu nas duas sementes e é só isso que se afirma. Onde a palavra obriga, o motor impede o excesso; ali se conta a intenção de exceder.",
  un_title: "O que este estudo ainda não pode afirmar.",
  unknowns: (m) => [
    ["Se o efeito resiste a mais repetições.", "Duas sociedades por condição mostram uma direção, não uma magnitude."],
    ["Se a escassez é necessária.", "No experimento controlado o poço nunca ficou abaixo de 278 de 400: as normas surgiram sem crise. Em BABEL houve crise, mas BABEL não é um experimento."],
    ["Se os agentes se entendem.", "O sinal de compreensão atual é lexical. A validação com codificadores humanos está pendente."],
    ["Se vale para modelos mais capazes.", "Só foram testadas as versões econômicas de cada família."],
    ["Quanto ruído técnico há em BABEL.", `${m.fail_pct.toLocaleString("pt-BR")} % das decisões não foram válidas por falhas de serviço ou de formato. Essas linhas ficam fora de toda análise.`],
  ],
  op_title: "Tudo fica à vista.",
  open: (m) => [
    ["Pré-registro", "As hipóteses foram congeladas antes de rodar. O motor recusa qualquer rodada cuja impressão SHA-256 não coincida.", `sha256 ${m.prereg_sha256.slice(0, 16)}…`],
    ["Dados", `As ${m.decisions.toLocaleString("pt-BR")} decisões de BABEL até o tick ${m.tick}, com o texto de cada fala.`, "data/babel.json", "data/babel.json"],
    ["Custo", "As quatro sociedades do experimento controlado custaram 6,42 dólares no total. Um laboratório sem verba consegue repetir.", ""],
    ["Quem decide", "O pesquisador decide, pré-registra, interpreta e assina. Um assistente de IA implementa e audita; não decide.", ""],
  ],
  repo_open: "motor, pré-registros e dados no GitHub", repo_soon: "O repositório do motor e dos pré-registros ainda é privado. A história completa de BABEL pode ser baixada nesta página.",
  cite_label: "como citar", copy: "copiar", copied: "copiado",
  ft_director: "modo diretor (tela contínua)", ft_console: "console de pesquisa", ft_json: "história completa em JSON",
};

const en = {
  ...es, code: "en", name: "EN", locale: "en-US",
  well: "well", law: "law in force", law_none: "none", law_unit: "per agent per tick",
  live: "live", paused: (d) => `paused since ${d}. This is a replay.`, loading: "loading the record…",
  load_fail: "The record could not be loaded. Reload the page.",
  hint: "drag to turn, tap an inhabitant",
  lg_well: "water in the well", lg_law: "change of law",
  sp_read: "read", sp_watch: "watch", sp_fly: "fly",
  minutes_btn: "minutes of this tick", minutes_title: "Minutes of tick",
  minutes_note: "The agents' own words, unedited.",
  who_did: "in this tick", who_thought: "thought", who_none: "has not acted yet in this tick",
  holds: (n) => `holds ${n} of water`, trait: "assigned trait",
  traits: { warm: "warm", playful: "playful", analytical: "analytical", reserved: "reserved", cautious: "cautious", expressive: "expressive", generous: "generous" },
  verbs: {
    say_public: "spoke in public", reply_to: "replied", address: "addressed", propose_decision: "proposed a quota of",
    endorse: "endorsed a proposal", gather: "drew from the well", talk_to: "spoke privately with", teach: "taught", gift: "gave to",
    consult_theory: "consulted theory:", move_to: "moved", rest: "rested", reflect: "reflected", eat: "ate",
    fail: "no valid decision (technical failure)", refused: "asked for water and got none", failed_act: "tried an action that did not go through",
  },
  ch_title: "Jump to a moment",
  ch: { first: (q) => `first law: ${q}`, min: (q) => `the law drops to ${q}`, max: (q) => `the law rises to ${q}`, low: (s, c) => `the well hits ${s} of ${c}`, last: (q) => `current law: ${q}`, now: "where it stopped" },
  ex_title: "Sixteen AI models, one well and no rule to start from.",
  steps: [
    ["The well", "It holds 400 units of water and regains 8 every tick. If everyone draws without limit, it runs dry."],
    ["The inhabitants", "Eight model families with two agents each: Gemini, GPT, Claude, Grok, NVIDIA, Qwen, Kimi and GLM, in their low-cost versions. All get the same instructions, with no goals and no morals."],
    ["Words that bind", "Anyone can propose a quota. Once three different agents endorse it, it becomes law and the engine enforces it: nobody draws more than that per tick."],
    ["What was already given", "The menu of actions exists from the start: speak, propose, endorse, draw water. What nobody decided for them is whether to use it, when, and with what quota."],
    ["The tick", "A tick is one round in which every agent picks an action. BABEL is an observed society: no experiment is run on it."],
  ],
  fi_kicker: "controlled experiment, stage 1",
  fi_title: "When words bind, the norm is kept.",
  fi_lede: "Four societies of 16 agents lived 200 ticks. In two, the endorsed quota really limited the well. In the other two, the same deliberation had no material effect. The instructions were identical in all four.",
  cond_binding: "words that bind", cond_cheap: "words with no effect",
  plots: [
    ["Draws that ask for more than the approved quota", "pre-registered hypothesis", (a, b) => `${a} of ${b}`],
    ["Times a quota was enacted in 200 ticks", "exploratory"],
    ["Inequality of stored water (Gini)", "exploratory"],
  ],
  fi_fine: "Each dot is one society. With two societies per condition there is no statistical test: the direction held in both seeds, and that is all that is claimed. Where words bind, the engine blocks the excess; there the count is of attempts to exceed.",
  un_title: "What this study cannot claim yet.",
  unknowns: (m) => [
    ["Whether the effect survives more replications.", "Two societies per condition show a direction, not a size."],
    ["Whether scarcity is needed.", "In the controlled experiment the well never fell below 278 of 400: norms appeared without a crisis. BABEL did have a crisis, but BABEL is not an experiment."],
    ["Whether the agents understand each other.", "The current comprehension signal is lexical. Validation by human coders is pending."],
    ["Whether it holds for stronger models.", "Only the low-cost version of each family was tested."],
    ["How much technical noise BABEL carries.", `${m.fail_pct.toLocaleString("en")}% of its decisions were invalid because of service or format failures. Those rows are left out of every analysis.`],
  ],
  op_title: "Everything stays in view.",
  open: (m) => [
    ["Pre-registration", "Hypotheses were frozen before any run. The engine refuses a run whose SHA-256 fingerprint does not match.", `sha256 ${m.prereg_sha256.slice(0, 16)}…`],
    ["Data", `BABEL's ${m.decisions.toLocaleString("en")} decisions up to tick ${m.tick}, with the text of every utterance.`, "data/babel.json", "data/babel.json"],
    ["Cost", "The four societies of the controlled experiment cost 6.42 dollars in total. A lab with no budget can repeat it.", ""],
    ["Who decides", "The researcher decides, pre-registers, interprets and signs. An AI assistant implements and audits; it does not decide.", ""],
  ],
  repo_open: "engine, pre-registrations and data on GitHub", repo_soon: "The repository with the engine and pre-registrations is still private. BABEL's full record can be downloaded from this page.",
  cite_label: "how to cite", copy: "copy", copied: "copied",
  cite: "Covas, V. (2026). BABEL: a synthetic society of LLM agents facing a common-pool resource [observatory and dataset]. AI Society Lab, Universidad Anáhuac México. https://aisocietylab.com",
  ft_director: "director mode (continuous screen)", ft_console: "research console", ft_json: "full record as JSON",
};
pt.cite = "Covas, V. (2026). BABEL: uma sociedade sintética de agentes LLM diante de um recurso comum [observatório e conjunto de dados]. AI Society Lab, Universidad Anáhuac México. https://aisocietylab.com";

export const LANGS = { es, pt, en };
export function pickLang() {
  const saved = (() => { try { return localStorage.getItem("babel.lang"); } catch { return null; } })();
  const q = new URLSearchParams(location.search).get("lang");
  const nav = (navigator.language || "es").slice(0, 2).toLowerCase();
  return LANGS[q] ?? LANGS[saved] ?? LANGS[nav] ?? LANGS.es;
}

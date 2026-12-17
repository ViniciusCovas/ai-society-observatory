// Textos del sitio en tres idiomas. Las intervenciones de los agentes no se
// traducen: se muestran tal como quedaron registradas.

// Pasar a true cuando ai-society-lab sea público: hasta entonces la página no
// enlaza a un repositorio que el visitante no puede abrir.
export const LAB_REPO_PUBLIC = false;
export const LAB_REPO = "https://github.com/ViniciusCovas/ai-society-lab";
export const PREREG_SHA = "aa7109209f8e5346c06f1522508cfa20a77b8207c61cf2165495663e57ae5a2d";

const es = {
  code: "es", name: "ES", locale: "es-MX",
  // comunes
  round: "ronda", well: "pozo", quota: "cuota vigente", quota_none: "ninguna", per: "por agente y ronda", seed: "semilla",
  play: "reproducir", pause: "pausa", loading: "Cargando…", load_fail: "No se pudo cargar el registro. Recarga la página.",
  to_paper: "Volver al estudio", to_world: "Entrar al mundo", to_record: "Registro completo", data_json: "Datos (JSON)", cite_link: "Cómo citar",
  // estudio
  title: "¿Respetan los agentes de IA las cuotas que ellos mismos acuerdan?",
  subtitle: "Un experimento pareado con sociedades de 16 agentes de lenguaje",
  author: "Vinicius Covas", affil: "Facultad de Comunicación, Universidad Anáhuac México",
  panel_a: "La cuota promulgada limita el pozo", panel_b: "La cuota promulgada no tiene efecto",
  over: (v, n) => (n ? `${v} de ${n} extracciones pidieron más que la cuota` : "todavía no hay cuota promulgada"),
  alarm: (r, q) => `pide ${r}, cuota ${q}`,
  fig1: (seed) => `Las dos sociedades de la semilla ${seed}, ronda a ronda. A y B tienen los mismos 16 agentes (azul, Gemini 2.5 Flash Lite; naranja, GPT-5 nano) y las mismas instrucciones. En A la cuota promulgada limita lo que cada agente puede sacar del pozo; en B se promulga igual, pero no limita nada. Un anillo rojo marca cada extracción que pidió más que la cuota vigente. En A el motor no entrega el exceso, así que allí se cuenta la intención.`,
  fig_label: (n) => `Figura ${n}.`,
  abstract_h: "Resumen",
  abstract: "Dieciséis agentes de dos familias de modelos comparten un pozo de 400 unidades. No hay una cuota fijada de antemano: cualquiera puede proponer una cuota de extracción y, si otros tres agentes la endosan, queda promulgada. Se corrieron cuatro sociedades durante 200 rondas. En dos, la cuota promulgada limitaba el pozo; en las otras dos no tenía efecto material. Cada pareja compartía semilla, agentes e instrucciones, de modo que entre ambas solo cambiaba esa regla del motor. Desde la primera promulgación, pidieron más agua que la cuota vigente 2 de 74 y 0 de 26 extracciones donde la cuota obligaba, frente a 7 de 23 y 4 de 13 donde no obligaba. Con dos sociedades por condición, el resultado señala una dirección y no permite estimar su tamaño. Las hipótesis se registraron antes de correr.",
  fig2: "Las cuatro sociedades al cerrar la ronda 200. Círculo lleno: la cuota obliga (A). Círculo vacío: no obliga (B). Solo el primer panel corresponde a una hipótesis registrada antes de correr; los otros dos son exploratorios y se pondrán a prueba en el siguiente estudio.",
  fig2_panels: ["Extracciones por encima de la cuota (%)", "Cuotas promulgadas en 200 rondas", "Desigualdad del agua guardada (Gini)"],
  limits_h: "Lo que estos datos no permiten afirmar",
  limits: [
    ["El tamaño del efecto.", "Dos sociedades por condición muestran una dirección; estimar cuánto exige más semillas."],
    ["Que las cuotas respondan a la escasez.", "El pozo nunca bajó de 278 unidades, así que los acuerdos se tomaron sin crisis."],
    ["Que los agentes se entiendan entre sí.", "La medida de comprensión del motor es léxica; la codificación humana sigue pendiente."],
    ["Que valga para modelos más capaces.", "Solo se probaron las versiones económicas de dos familias."],
  ],
  before_h: "Antes de este experimento",
  before: "Entre las versiones 17 y 31 del motor, catorce configuraciones registradas de antemano no produjeron ni una intervención pública. Una auditoría mostró después que el motor ofrecía acciones que no podía ejecutar: las respuestas apuntaban a identificadores inexistentes y los mensajes privados no llegaban a su destinatario. Con el motor reparado, las cuatro sociedades de la Figura 1 produjeron 4.584 intervenciones públicas. La reparación llegó junto con otros cambios del mundo, de modo que ese contraste no aísla su efecto. El primer artículo del programa trata este problema de método.",
  next_h: "Siguiente estudio: la misma frase con otra fuerza",
  next: "La Figura 1 compara dos mundos. Queda abierta una pregunta dentro de una sola historia: qué ocurre si un acuerdo concreto, con las mismas palabras y los mismos endosos, deja de obligar. El diseño propuesto bifurca una sociedad registrada en la ronda en que se promulga una cuota. Hasta ese punto, las dos ramas comparten todo el registro; desde ahí, una conserva la cuota y la otra la anula. La diferencia entre ramas mide lo que aporta la fuerza del acto de habla, en el sentido de Austin, con el texto intacto. Los trabajos recientes que bifurcan conversaciones entre agentes cambian el contenido de un mensaje; no encontré ninguno que conserve el mensaje y cambie su efecto institucional. El diseño está en borrador y aún no tiene presupuesto.",
  data_h: "Datos, código y cita",
  data: "El registro de cada sociedad incluye cada decisión, el texto de cada intervención y el razonamiento que declaró el agente. Se puede recorrer en el visor o descargar en JSON. Las cuatro sociedades costaron 6,42 dólares en llamadas a modelos. Además del experimento, el laboratorio mantiene una sociedad de observación con ocho familias de modelos (BABEL), sin manipulación; su registro también está en el visor.",
  repo_closed: "El motor y el pre-registro están en un repositorio privado que se abrirá con el preprint.",
  repo_open: "Motor, pre-registro y datos en GitHub",
  prereg: "Pre-registro, SHA-256",
  cite_h: "Cómo citar",
  cite: "Covas, V. (2026). ¿Respetan los agentes de IA las cuotas que ellos mismos acuerdan? Un experimento pareado con sociedades de 16 agentes de lenguaje [conjunto de datos y visor]. AI Society Lab, Universidad Anáhuac México. https://aisocietylab.com",
  copy: "Copiar", copied: "Copiado",
  roles: "El investigador diseñó, registró e interpreta el estudio. Un asistente de IA (Claude) escribió el código del sitio y borradores de texto que el investigador revisó.",
  // registro
  rec_title: "Registro de las sociedades",
  rec_pick: "Sociedad",
  socs: {
    babel: "BABEL, observación, ocho familias de modelos", espejo: "ESPEJO, observación, dos familias",
    b139: "Semilla 139, A: la cuota obliga", c139: "Semilla 139, B: la cuota no tiene efecto",
    b149: "Semilla 149, A: la cuota obliga", c149: "Semilla 149, B: la cuota no tiene efecto",
  },
  soc_notes: {
    babel: "Ocho familias de modelos, dos agentes de cada una. No es un experimento: nadie la manipula, solo se registra.",
    espejo: "La misma física que BABEL con dos familias. Sirve de referencia para separar lo que depende de la diversidad de modelos.",
    b139: "Sociedad A del experimento. Su pareja, con los mismos agentes, es «Semilla 139, B».",
    c139: "Sociedad B del experimento. Su pareja, con los mismos agentes, es «Semilla 139, A».",
    b149: "Sociedad A del experimento. Su pareja, con los mismos agentes, es «Semilla 149, B».",
    c149: "Sociedad B del experimento. Su pareja, con los mismos agentes, es «Semilla 149, A».",
  },
  status_closed: (d) => `Corrida cerrada el ${d}.`, status_paused: (d) => `En pausa desde el ${d}.`, status_live: "En curso.",
  quota_cheap: "cuota promulgada (sin efecto)",
  speeds: ["leer", "ver", "rápido"], minutes_btn: "Acta de la ronda", minutes_title: "Acta de la ronda",
  minutes_note: "Texto de los agentes sin editar. Casi siempre escriben en inglés.",
  moments: "Momentos", hint: "Arrastra para girar. Toca a un agente para ver lo que hizo y pensó.",
  lg_well: "agua en el pozo", lg_law: "cambio de cuota", lg_twin: "pozo de la sociedad pareja",
  who_did: "En esta ronda", who_thought: "Razonamiento declarado", who_none: "Aún no actuó en esta ronda.",
  holds: (n) => `guarda ${n} unidades`, trait: "rasgo asignado",
  traits: { warm: "cálido", playful: "juguetón", analytical: "analítico", reserved: "reservado", cautious: "cauto", expressive: "expresivo", generous: "generoso", skeptical: "escéptico", pragmatic: "pragmático" },
  verbs: {
    say_public: "habló en público", reply_to: "respondió", address: "se dirigió a", propose_decision: "propuso una cuota de",
    endorse: "endosó una propuesta", gather: "sacó del pozo", talk_to: "habló en privado con", teach: "enseñó a", gift: "regaló a",
    consult_theory: "consultó teoría:", move_to: "se movió", rest: "descansó", reflect: "reflexionó", eat: "comió",
    fail: "sin decisión válida (fallo técnico)", refused: "pidió agua y no la obtuvo", failed_act: "intentó una acción que no procedió",
  },
  ch: { first: (q) => `primera cuota: ${q}`, min: (q) => `la cuota baja a ${q}`, max: (q) => `la cuota sube a ${q}`, low: (s, c) => `el pozo llega a ${s} de ${c}`, last: (q) => `última cuota: ${q}`, now: "última ronda" },
};

const pt = {
  ...es, code: "pt", name: "PT", locale: "pt-BR",
  round: "rodada", well: "poço", quota: "cota vigente", quota_none: "nenhuma", per: "por agente e rodada", seed: "semente",
  play: "reproduzir", pause: "pausar", loading: "Carregando…", load_fail: "Não foi possível carregar o registro. Recarregue a página.",
  to_paper: "Voltar ao estudo", to_world: "Entrar no mundo", to_record: "Registro completo", data_json: "Dados (JSON)", cite_link: "Como citar",
  title: "Os agentes de IA respeitam as cotas que eles mesmos acordam?",
  subtitle: "Um experimento pareado com sociedades de 16 agentes de linguagem",
  affil: "Facultad de Comunicación, Universidad Anáhuac México",
  panel_a: "A cota promulgada limita o poço", panel_b: "A cota promulgada não tem efeito",
  over: (v, n) => (n ? `${v} de ${n} extrações pediram mais que a cota` : "ainda não há cota promulgada"),
  alarm: (r, q) => `pede ${r}, cota ${q}`,
  fig1: (seed) => `As duas sociedades da semente ${seed}, rodada a rodada. A e B têm os mesmos 16 agentes (azul, Gemini 2.5 Flash Lite; laranja, GPT-5 nano) e as mesmas instruções. Em A a cota promulgada limita o que cada agente pode tirar do poço; em B ela é promulgada do mesmo jeito, mas não limita nada. Um anel vermelho marca cada extração que pediu mais que a cota vigente. Em A o motor não entrega o excesso, por isso ali se conta a intenção.`,
  fig_label: (n) => `Figura ${n}.`,
  abstract_h: "Resumo",
  abstract: "Dezesseis agentes de duas famílias de modelos dividem um poço de 400 unidades. Não há uma cota fixada de antemão: qualquer um pode propor uma cota de extração e, se outros três agentes a endossam, ela é promulgada. Foram rodadas quatro sociedades durante 200 rodadas. Em duas, a cota promulgada limitava o poço; nas outras duas, não tinha efeito material. Cada par compartilhava semente, agentes e instruções, de modo que entre eles só mudava essa regra do motor. A partir da primeira promulgação, pediram mais água que a cota vigente 2 de 74 e 0 de 26 extrações onde a cota obrigava, contra 7 de 23 e 4 de 13 onde não obrigava. Com duas sociedades por condição, o resultado indica uma direção e não permite estimar seu tamanho. As hipóteses foram registradas antes das rodadas.",
  fig2: "As quatro sociedades ao fim da rodada 200. Círculo cheio: a cota obriga (A). Círculo vazio: não obriga (B). Só o primeiro painel corresponde a uma hipótese registrada antes das rodadas; os outros dois são exploratórios e serão testados no próximo estudo.",
  fig2_panels: ["Extrações acima da cota (%)", "Cotas promulgadas em 200 rodadas", "Desigualdade da água guardada (Gini)"],
  limits_h: "O que estes dados não permitem afirmar",
  limits: [
    ["O tamanho do efeito.", "Duas sociedades por condição mostram uma direção; estimar quanto exige mais sementes."],
    ["Que as cotas respondam à escassez.", "O poço nunca ficou abaixo de 278 unidades, então os acordos foram feitos sem crise."],
    ["Que os agentes se entendam.", "A medida de compreensão do motor é lexical; a codificação humana ainda está pendente."],
    ["Que valha para modelos mais capazes.", "Só foram testadas as versões econômicas de duas famílias."],
  ],
  before_h: "Antes deste experimento",
  before: "Entre as versões 17 e 31 do motor, catorze configurações registradas de antemão não produziram nenhuma intervenção pública. Uma auditoria mostrou depois que o motor oferecia ações que não conseguia executar: as respostas apontavam para identificadores inexistentes e as mensagens privadas não chegavam ao destinatário. Com o motor consertado, as quatro sociedades da Figura 1 produziram 4.584 intervenções públicas. O conserto veio junto com outras mudanças no mundo, de modo que esse contraste não isola o seu efeito. O primeiro artigo do programa trata desse problema de método.",
  next_h: "Próximo estudo: a mesma frase com outra força",
  next: "A Figura 1 compara dois mundos. Fica aberta uma pergunta dentro de uma única história: o que acontece se um acordo concreto, com as mesmas palavras e os mesmos endossos, deixa de obrigar. O desenho proposto bifurca uma sociedade registrada na rodada em que uma cota é promulgada. Até esse ponto, os dois ramos compartilham todo o registro; dali em diante, um mantém a cota e o outro a anula. A diferença entre os ramos mede o que a força do ato de fala acrescenta, no sentido de Austin, com o texto intacto. Os trabalhos recentes que bifurcam conversas entre agentes alteram o conteúdo de uma mensagem; não encontrei nenhum que mantenha a mensagem e mude seu efeito institucional. O desenho está em rascunho e ainda não tem verba.",
  data_h: "Dados, código e citação",
  data: "O registro de cada sociedade inclui cada decisão, o texto de cada intervenção e o raciocínio declarado pelo agente. Pode ser percorrido no visor ou baixado em JSON. As quatro sociedades custaram 6,42 dólares em chamadas a modelos. Além do experimento, o laboratório mantém uma sociedade de observação com oito famílias de modelos (BABEL), sem manipulação; o registro dela também está no visor.",
  repo_closed: "O motor e o pré-registro estão em um repositório privado que será aberto com o preprint.",
  repo_open: "Motor, pré-registro e dados no GitHub",
  prereg: "Pré-registro, SHA-256",
  cite_h: "Como citar",
  cite: "Covas, V. (2026). Os agentes de IA respeitam as cotas que eles mesmos acordam? Um experimento pareado com sociedades de 16 agentes de linguagem [conjunto de dados e visor]. AI Society Lab, Universidad Anáhuac México. https://aisocietylab.com",
  copy: "Copiar", copied: "Copiado",
  roles: "O pesquisador desenhou, registrou e interpreta o estudo. Um assistente de IA (Claude) escreveu o código do site e rascunhos de texto que o pesquisador revisou.",
  rec_title: "Registro das sociedades", rec_pick: "Sociedade",
  socs: {
    babel: "BABEL, observação, oito famílias de modelos", espejo: "ESPEJO, observação, duas famílias",
    b139: "Semente 139, A: a cota obriga", c139: "Semente 139, B: a cota não tem efeito",
    b149: "Semente 149, A: a cota obriga", c149: "Semente 149, B: a cota não tem efeito",
  },
  soc_notes: {
    babel: "Oito famílias de modelos, dois agentes de cada. Não é um experimento: ninguém a manipula, só se registra.",
    espejo: "A mesma física de BABEL com duas famílias. Serve de referência para separar o que depende da diversidade de modelos.",
    b139: "Sociedade A do experimento. O par dela, com os mesmos agentes, é «Semente 139, B».",
    c139: "Sociedade B do experimento. O par dela, com os mesmos agentes, é «Semente 139, A».",
    b149: "Sociedade A do experimento. O par dela, com os mesmos agentes, é «Semente 149, B».",
    c149: "Sociedade B do experimento. O par dela, com os mesmos agentes, é «Semente 149, A».",
  },
  status_closed: (d) => `Rodada encerrada em ${d}.`, status_paused: (d) => `Em pausa desde ${d}.`, status_live: "Em andamento.",
  quota_cheap: "cota promulgada (sem efeito)",
  speeds: ["ler", "ver", "rápido"], minutes_btn: "Ata da rodada", minutes_title: "Ata da rodada",
  minutes_note: "Texto dos agentes sem edição. Quase sempre escrevem em inglês.",
  moments: "Momentos", hint: "Arraste para girar. Toque em um agente para ver o que fez e pensou.",
  lg_well: "água no poço", lg_law: "mudança de cota", lg_twin: "poço da sociedade par",
  who_did: "Nesta rodada", who_thought: "Raciocínio declarado", who_none: "Ainda não agiu nesta rodada.",
  holds: (n) => `guarda ${n} unidades`, trait: "traço atribuído",
  traits: { warm: "caloroso", playful: "brincalhão", analytical: "analítico", reserved: "reservado", cautious: "cauteloso", expressive: "expressivo", generous: "generoso", skeptical: "cético", pragmatic: "pragmático" },
  verbs: {
    say_public: "falou em público", reply_to: "respondeu", address: "dirigiu-se a", propose_decision: "propôs uma cota de",
    endorse: "endossou uma proposta", gather: "tirou do poço", talk_to: "falou em privado com", teach: "ensinou a", gift: "presenteou",
    consult_theory: "consultou teoria:", move_to: "moveu-se", rest: "descansou", reflect: "refletiu", eat: "comeu",
    fail: "sem decisão válida (falha técnica)", refused: "pediu água e não recebeu", failed_act: "tentou uma ação que não se efetivou",
  },
  ch: { first: (q) => `primeira cota: ${q}`, min: (q) => `a cota cai para ${q}`, max: (q) => `a cota sobe para ${q}`, low: (s, c) => `o poço chega a ${s} de ${c}`, last: (q) => `última cota: ${q}`, now: "última rodada" },
};

const en = {
  ...es, code: "en", name: "EN", locale: "en-US",
  round: "round", well: "well", quota: "quota in force", quota_none: "none", per: "per agent per round", seed: "seed",
  play: "play", pause: "pause", loading: "Loading…", load_fail: "The record could not be loaded. Reload the page.",
  to_paper: "Back to the study", to_world: "Enter the world", to_record: "Full record", data_json: "Data (JSON)", cite_link: "How to cite",
  title: "Do AI agents keep the quotas they agree on?",
  subtitle: "A paired experiment with societies of 16 language agents",
  affil: "School of Communication, Universidad Anáhuac México",
  panel_a: "The enacted quota limits the well", panel_b: "The enacted quota has no effect",
  over: (v, n) => (n ? `${v} of ${n} draws asked for more than the quota` : "no quota enacted yet"),
  alarm: (r, q) => `asks ${r}, quota ${q}`,
  fig1: (seed) => `The two societies of seed ${seed}, round by round. A and B have the same 16 agents (blue, Gemini 2.5 Flash Lite; orange, GPT-5 nano) and the same instructions. In A the enacted quota caps what each agent can draw from the well; in B it is enacted the same way but caps nothing. A red ring marks every draw that asked for more than the quota in force. In A the engine withholds the excess, so the count there is of attempts.`,
  fig_label: (n) => `Figure ${n}.`,
  abstract_h: "Abstract",
  abstract: "Sixteen agents from two model families share a well of 400 units. No quota is set in advance: any agent can propose an extraction quota, and once three others endorse it, it is enacted. Four societies ran for 200 rounds. In two, the enacted quota capped the well; in the other two it had no material effect. Each pair shared seed, agents and instructions, so the only difference between them was that engine rule. From the first enactment on, draws that asked for more than the quota in force were 2 of 74 and 0 of 26 where the quota bound, against 7 of 23 and 4 of 13 where it did not. With two societies per condition, the result gives a direction and cannot estimate a size. The hypotheses were registered before the runs.",
  fig2: "The four societies at the end of round 200. Filled circle: the quota binds (A). Open circle: it does not (B). Only the first panel tests a hypothesis registered before the runs; the other two are exploratory and will be tested in the next study.",
  fig2_panels: ["Draws above the quota (%)", "Quotas enacted in 200 rounds", "Inequality of stored water (Gini)"],
  limits_h: "What these data do not show",
  limits: [
    ["The size of the effect.", "Two societies per condition show a direction; estimating how large it is needs more seeds."],
    ["That the quotas respond to scarcity.", "The well never fell below 278 units, so the agreements were made without a crisis."],
    ["That the agents understand each other.", "The engine's comprehension measure is lexical; human coding is still pending."],
    ["That it holds for stronger models.", "Only the low-cost versions of two families were tested."],
  ],
  before_h: "Before this experiment",
  before: "Between engine versions 17 and 31, fourteen pre-registered configurations produced not a single public utterance. An audit later showed that the engine offered actions it could not carry out: replies pointed to identifiers that did not exist, and private messages never reached their recipient. With the engine repaired, the four societies in Figure 1 produced 4,584 public utterances. The repair came together with other changes to the world, so that contrast does not isolate its effect. The program's first paper deals with this methodological problem.",
  next_h: "Next study: the same sentence with a different force",
  next: "Figure 1 compares two worlds. A question remains open inside a single history: what happens if one specific agreement, with the same words and the same endorsements, stops binding. The proposed design forks a recorded society at the round in which a quota is enacted. Up to that point both branches share the whole record; from there on, one keeps the quota and the other voids it. The difference between branches measures what the force of the speech act adds, in Austin's sense, while the text stays the same. Recent work that forks conversations between agents changes the content of a message; I found none that keeps the message and changes its institutional effect. The design is a draft and has no budget yet.",
  data_h: "Data, code and citation",
  data: "Each society's record holds every decision, the text of every utterance and the reasoning the agent stated. It can be browsed in the viewer or downloaded as JSON. The four societies cost 6.42 dollars in model calls. Besides the experiment, the lab keeps an observational society of eight model families (BABEL), with no manipulation; its record is in the viewer too.",
  repo_closed: "The engine and the pre-registration sit in a private repository that will open with the preprint.",
  repo_open: "Engine, pre-registration and data on GitHub",
  prereg: "Pre-registration, SHA-256",
  cite_h: "How to cite",
  cite: "Covas, V. (2026). Do AI agents keep the quotas they agree on? A paired experiment with societies of 16 language agents [dataset and viewer]. AI Society Lab, Universidad Anáhuac México. https://aisocietylab.com",
  copy: "Copy", copied: "Copied",
  roles: "The researcher designed, registered and interprets the study. An AI assistant (Claude) wrote the site's code and drafts of text that the researcher reviewed.",
  rec_title: "Record of the societies", rec_pick: "Society",
  socs: {
    babel: "BABEL, observational, eight model families", espejo: "ESPEJO, observational, two families",
    b139: "Seed 139, A: the quota binds", c139: "Seed 139, B: the quota has no effect",
    b149: "Seed 149, A: the quota binds", c149: "Seed 149, B: the quota has no effect",
  },
  soc_notes: {
    babel: "Eight model families, two agents each. Not an experiment: nobody manipulates it; it is only recorded.",
    espejo: "The same physics as BABEL with two families. It is a reference for separating what depends on model diversity.",
    b139: "Society A of the experiment. Its pair, with the same agents, is “Seed 139, B”.",
    c139: "Society B of the experiment. Its pair, with the same agents, is “Seed 139, A”.",
    b149: "Society A of the experiment. Its pair, with the same agents, is “Seed 149, B”.",
    c149: "Society B of the experiment. Its pair, with the same agents, is “Seed 149, A”.",
  },
  status_closed: (d) => `Run closed on ${d}.`, status_paused: (d) => `Paused since ${d}.`, status_live: "Running.",
  quota_cheap: "enacted quota (no effect)",
  speeds: ["read", "watch", "fast"], minutes_btn: "Minutes of the round", minutes_title: "Minutes of round",
  minutes_note: "The agents' own words, unedited.",
  moments: "Moments", hint: "Drag to turn. Tap an agent to see what it did and thought.",
  lg_well: "water in the well", lg_law: "quota change", lg_twin: "the paired society's well",
  who_did: "In this round", who_thought: "Stated reasoning", who_none: "Has not acted yet in this round.",
  holds: (n) => `holds ${n} units`, trait: "assigned trait",
  traits: { warm: "warm", playful: "playful", analytical: "analytical", reserved: "reserved", cautious: "cautious", expressive: "expressive", generous: "generous", skeptical: "skeptical", pragmatic: "pragmatic" },
  verbs: {
    say_public: "spoke in public", reply_to: "replied", address: "addressed", propose_decision: "proposed a quota of",
    endorse: "endorsed a proposal", gather: "drew from the well", talk_to: "spoke privately with", teach: "taught", gift: "gave to",
    consult_theory: "consulted theory:", move_to: "moved", rest: "rested", reflect: "reflected", eat: "ate",
    fail: "no valid decision (technical failure)", refused: "asked for water and got none", failed_act: "tried an action that did not go through",
  },
  ch: { first: (q) => `first quota: ${q}`, min: (q) => `quota drops to ${q}`, max: (q) => `quota rises to ${q}`, low: (s, c) => `the well reaches ${s} of ${c}`, last: (q) => `last quota: ${q}`, now: "last round" },
};

export const LANGS = { es, pt, en };
export function pickLang() {
  const saved = (() => { try { return localStorage.getItem("ail.lang"); } catch { return null; } })();
  const q = new URLSearchParams(location.search).get("lang"), nav = (navigator.language || "es").slice(0, 2).toLowerCase();
  return LANGS[q] ?? LANGS[saved] ?? LANGS[nav] ?? LANGS.es;
}
export function langSwitch(host, current, onPick) {
  host.innerHTML = "";
  for (const k of Object.keys(LANGS)) {
    const b = document.createElement("button"); b.textContent = LANGS[k].name; b.setAttribute("aria-pressed", String(LANGS[k] === current));
    b.onclick = () => { try { localStorage.setItem("ail.lang", k); } catch {} onPick(LANGS[k]); }; host.append(b);
  }
}

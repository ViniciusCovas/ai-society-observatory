# AI Society Lab — Observatorio

Las páginas públicas del [AI Society Lab](https://github.com/ViniciusCovas/ai-society-lab): una sociedad de agentes de IA de varias empresas y los experimentos que se hacen con sus gemelas. Todo aquí es **solo lectura**: las páginas y los workflows consultan la API pública con la clave anon, que es pública por diseño, y no pueden escribir en la base ni gastar.

## Páginas

| Página | Para quién | Qué muestra |
|---|---|---|
| `index.html` + `paper.js` | investigadores | el estudio: pregunta, Figura 1 (las dos sociedades pareadas de una semilla, ronda a ronda), resumen con denominadores, Figura 2, límites, datos y cita |
| `registro.html` + `registro.js` | quien quiera verificar | el registro completo de cada sociedad, con el acta literal de cada ronda y la ficha de cada agente |
| `mundo.html` + `mundo.js` | público general | el valle en 3D como juego, con noticias de cada ronda |
| `director.html` | pantallas en eventos | modo de pantalla continua (anterior al rediseño) |
| `consola-hnh-2940.html` | el investigador | consola en vivo contra la base (no indexada) |

Piezas comunes: `world.js` (escena 3D hecha en código), `texts.js` y `mundo-i18n.js` (textos en ES, PT y EN), `site.css`, `vendor/` (three.js y su licencia), `assets/fonts/`.

Las cifras de las figuras se calculan de `data/*.json`; ninguna se escribe a mano. `tools/build-snapshot.mjs` genera esos ficheros y calcula H4b con la misma regla que `scripts/analisis-h4.mjs` del laboratorio (2/74, 0/26, 7/23, 4/13).

## Automatización

| Workflow | Cuándo | Qué hace | Puede gastar |
|---|---|---|---|
| `perenne.yml` | 12:00 UTC | un tick diario de BABEL y ESPEJO; solo corre si existe la variable `SOCIEDADES` | sí (llama al motor) |
| `diario.yml` | 12:40 UTC | reconstruye `data/babel.json` y `data/espejo.json`, escribe `data/estado.json`, commitea y abre un issue `vigia` si algo falla | no |

`diario.yml` commitea cada día, así que el repositorio nunca queda inactivo. GitHub desactiva los workflows programados de un repo público tras 60 días sin actividad; así se apagó el latido el 6 de noviembre de 2026.

El vigía (`tools/estado.mjs`) avisa cuando BABEL debería avanzar y no avanza, cuando el latido está desactivado, cuando la serie quincenal no corrió o cuando una corrida queda abierta. Si `SOCIEDADES` está vacía, BABEL figura como en pausa por decisión y no hay alerta.

## Desarrollo local

```bash
node serve.mjs 4174
```

Abrir `http://localhost:4174/`, `http://localhost:4174/registro.html?soc=c139&tick=99` o `http://localhost:4174/mundo.html`. Sin dependencias ni build.

`texts.js` → `LAB_REPO_PUBLIC`: poner en `true` cuando el repositorio del laboratorio sea público.

## Publicación

GitHub Pages sirve `main` tal cual.

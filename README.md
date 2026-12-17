# AI Society Lab — Observatorio

Ventana pública en vivo de una sociedad sintética de agentes LLM: el mapa isométrico, el pozo común, y cada palabra que los agentes se dicen, en tiempo real.

Es la **capa de observación** del experimento pre-registrado [ai-society-lab](https://github.com/ViniciusCovas/ai-society-lab). Regla permanente del programa (Doc 3): el observatorio es **solo lectura**. Consulta la API pública del experimento con la clave anon —que es pública por diseño— y no puede escribir nada: la integridad del experimento no depende de este código.

La escena se ilumina según la hora real de **Ciudad de México** (America/Mexico_City), donde está el laboratorio: quien abre la página al atardecer ve la sociedad al atardecer. Los ticks de la simulación no son horas — la luz es para quien mira, no para los agentes.

## Desarrollo local

```bash
node serve.mjs 4175
```

y abrir http://localhost:4175. Sin dependencias, sin build: HTML + CSS + canvas.

## Publicación

GitHub Pages sirve `main` tal cual. Cada push actualiza el sitio.

## Página pública (desde diciembre de 2026)

Dos páginas, ambas de solo lectura sobre `data/*.json`:

- `index.html` + `paper.js`: el estudio, con la forma de una página de proyecto académico. Título, autor, Figura 1 (las dos sociedades de una semilla, ronda a ronda, mismos agentes, una regla del motor distinta), resumen, Figura 2 (las cuatro sociedades), límites, antecedentes, siguiente estudio, datos y cita. Las cifras de las figuras se calculan de los JSON, no se escriben a mano.
- `registro.html` + `registro.js`: el visor del registro completo de cada sociedad (BABEL, ESPEJO y las cuatro del experimento), con acta literal por ronda y ficha de cada agente.
- `world.js`: la escena 3D (código, sin modelos externos). `texts.js`: textos en ES, PT y EN. `site.css`: estilos de ambas páginas.
- `tools/build-snapshot.mjs` genera los JSON. Incluye `draws` y `h4b`, la medida pre-registrada H4b con la misma regla que `scripts/analisis-h4.mjs` del laboratorio; los conteos coinciden con `reports/cierre-etapa1-t200.md` (2/74, 0/26, 7/23, 4/13).
- `director.html`: el modo director anterior (pantalla continua), sin cambios.
- `texts.js` → `LAB_REPO_PUBLIC`: poner en `true` cuando `ai-society-lab` sea público.
- Prueba local: `node serve.mjs` y abrir `http://localhost:4174/` o `http://localhost:4174/registro.html?soc=c139&tick=99`.

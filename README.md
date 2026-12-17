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

- `index.html` + `babel.js` (lógica) + `world.js` (escena) + `babel.css` + `babel-i18n.js`: BABEL en 3D (three.js, incluido en `vendor/`). Escena realista generada en código: materiales físicos, sombras, cielo con sol que recorre el día de cada tick, paisaje que se seca con el pozo y acabado de miniatura. Calidad: `?q=high|mid|low`; baja sola si el dispositivo no sostiene el ritmo. Reproduce la historia completa desde `data/babel.json`, tick a tick, con acta literal de cada tick. No depende de que la base de datos esté despierta.
- `tools/build-snapshot.mjs`: reconstruye `data/*.json` desde la API pública (clave anon, solo lectura) o desde los CSV del laboratorio (`--csv`). El workflow `snapshot.yml` lo corre a diario.
- El estado («en vivo» o «en pausa desde…») se deduce de la fecha de la última decisión registrada; no se escribe a mano.
- `director.html`: el modo director anterior (pantalla continua en 2D), sin cambios.
- `babel-i18n.js` → `LAB_REPO_PUBLIC`: poner en `true` cuando `ai-society-lab` sea público, para que la página enlace al motor y a los pre-registros.
- Prueba local: `node serve.mjs` y abrir `http://localhost:4174/?lang=pt&tick=150`.

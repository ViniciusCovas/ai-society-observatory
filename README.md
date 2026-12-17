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

### El mapa del estudio (17 dic 2026)

La página ya no muestra una sola plaza: es un valle donde cada lugar es una parte de la investigación.

| Lugar | Qué es | Datos |
|---|---|---|
| BABEL | sociedad observada, ocho familias | `data/babel.json` |
| ESPEJO | gemela de control, dos familias | `data/espejo.json` |
| Aldeas 139 y 149, «la palabra obliga» y «palabra sin efecto» | las cuatro sociedades del experimento de la etapa 1, pareadas por semilla | `data/e1f-*.json` |
| Las ruinas | los trece intentos de v17 a v31 sin habla pública | `data/nulos.json` |
| Los lotes | el experimento v3.0, aún sin correr | texto, sin datos |

- Cada aldea se reproduce igual que BABEL. En las del experimento, el gráfico superpone el pozo de la aldea gemela (mismos habitantes, otra condición).
- «Tu turno»: tres decisiones reales de BABEL que el visitante contesta y compara con lo que hicieron los modelos. La respuesta se queda en el navegador (`localStorage`); **no se recoge ningún dato**. Recoger respuestas para investigación exige antes una decisión del investigador sobre ética y consentimiento.
- Parámetros para pruebas: `?place=map|babel|espejo|b139|c139|b149|c149|ruins|lots`, `?tick=N`, `?q=high|mid|low`, `?lang=es|pt|en`.
- Las posiciones de los lugares están en `PLACES` y `SITES` de `babel.js`; añadir una sociedad es añadir una línea y su JSON.

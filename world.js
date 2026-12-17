// El mapa del estudio: un valle donde cada lugar es una parte de la
// investigación. Las aldeas son sociedades con datos propios; las ruinas son
// los intentos fallidos; los lotes son lo que aún no se ha corrido.
// Materiales físicos, sombras, cielo y un paisaje que se seca con el pozo.
// Todo se genera en código: no hay modelos ni texturas externas.
import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "./vendor/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "./vendor/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "./vendor/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/jsm/postprocessing/OutputPass.js";
import { Sky } from "./vendor/jsm/objects/Sky.js";
import { RoomEnvironment } from "./vendor/jsm/environments/RoomEnvironment.js";

// Medidas locales de una aldea (antes de su escala).
export const R_PLAZA = 10, R_HOUSE = 8.1, R_HOME = 5.6, R_RING = 3.9, R_WELL = 2.95, WELL_H = 1.25;
const LAW = "#ffd23f";
const C = (h) => new THREE.Color(h);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hashN = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// --- ruido y terreno --------------------------------------------------------
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return (h2(xi, yi) * (1 - u) + h2(xi + 1, yi) * u) * (1 - v) + (h2(xi, yi + 1) * (1 - u) + h2(xi + 1, yi + 1) * u) * v; }
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let ZONES = [], PATHS = [];          // zonas llanas [{x,z,r}] y caminos [[x0,z0,x1,z1]]
const segDist = (px, pz, [x0, z0, x1, z1]) => { const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / (dx * dx + dz * dz))); return Math.hypot(px - x0 - dx * t, pz - z0 - dz * t); };
const pathDist = (x, z) => { let m = 1e9; for (const s of PATHS) m = Math.min(m, segDist(x, z, s)); return m; };
function flat(x, z) { let f = 1; for (const q of ZONES) f = Math.min(f, sstep(q.r + 1.2, q.r + 24, Math.hypot(x - q.x, z - q.z))); return Math.min(f, 0.25 + 0.75 * sstep(1.5, 9, pathDist(x, z))); }
export const groundY = (x, z) => { const f = flat(x, z); return (fbm(x * 0.035 + 7, z * 0.035 + 3) * 11 - 2.2) * f + (fbm(x * 0.2, z * 0.2) - 0.5) * 0.45 * Math.min(1, f * 6); };

// --- texturas procedurales --------------------------------------------------
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function pavingTex() {
  const rnd = seeded(11), S = 1024;
  return canvasTex(S, S, (c) => {
    c.fillStyle = "#5e5343"; c.fillRect(0, 0, S, S); c.translate(S / 2, S / 2); const px = (S / 2) / R_PLAZA;
    for (let r = 14; r < S / 2 + 20; r += 19) {
      const ring = Math.abs(r / px - R_RING) < 0.55, n = Math.max(6, Math.round((2 * Math.PI * r) / (24 + rnd() * 10))), off = rnd() * 6;
      for (let i = 0; i < n; i++) { const a0 = ((i + 0.06) / n) * Math.PI * 2 + off, a1 = ((i + 0.94) / n) * Math.PI * 2 + off, l = 56 + rnd() * 17 - (ring ? 11 : 0);
        c.fillStyle = `hsl(${(ring ? 22 : 36) + rnd() * 8}, ${ring ? 30 : 22 + rnd() * 10}%, ${l}%)`; c.beginPath(); c.arc(0, 0, r + 8, a0, a1); c.arc(0, 0, r - 8, a1, a0, true); c.closePath(); c.fill(); }
    }
    for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${rnd() < 0.5 ? "30,24,16" : "255,246,226"},${rnd() * 0.07})`; const a = rnd() * 7, r = rnd() * S / 2; c.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2 + rnd() * 3, 2 + rnd() * 3); }
  });
}
function masonryTex() { const rnd = seeded(5);
  return canvasTex(512, 256, (c, w, h) => { c.fillStyle = "#4f463a"; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 5; row++) for (let x = -60; x < w; ) { const bw = 52 + rnd() * 44; c.fillStyle = `hsl(${32 + rnd() * 10}, ${14 + rnd() * 10}%, ${50 + rnd() * 18}%)`; c.beginPath(); c.roundRect(x + (row % 2) * 30, row * 51 + 3, bw - 5, 45, 7); c.fill(); x += bw; } }, [3, 1]); }
function tilesTex() {
  return canvasTex(128, 128, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) { const g = 200 + ((x * 7 + y * 13) % 5) * 11; c.fillStyle = `rgb(${g},${g},${g})`; c.beginPath(); c.roundRect(x * 16 + (y % 2) * 8 + 1, y * 16 + 1, 14, 17, [0, 0, 7, 7]); c.fill(); c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(x * 16 + (y % 2) * 8, y * 16 + 14, 16, 2); } }, [3, 2]); }
function clothTex() { const rnd = seeded(3);
  return canvasTex(128, 128, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 128; i += 2) { c.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.08})`; c.fillRect(i, 0, 1, 128); c.fillStyle = `rgba(0,0,0,${0.03 + rnd() * 0.06})`; c.fillRect(0, i, 128, 1); } }, [5, 4]); }
function waterNormalTex() {
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const ctx = c.getContext("2d"), img = ctx.createImageData(S, S);
  const H = (x, y) => { const u = (x / S) * Math.PI * 2, v = (y / S) * Math.PI * 2; return Math.sin(u * 3 + v * 2) * 0.5 + Math.sin(u * 5 - v * 4 + 1.3) * 0.3 + Math.sin(u * 9 + v * 7 + 4) * 0.14 + Math.sin(-u * 13 + v * 11) * 0.08; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * 1.6, dy = (H(x, y + 1) - H(x, y - 1)) * 1.6, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255; }
  ctx.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.6); return t;
}

// --- posprocesado: miniatura fotográfica ------------------------------------
const TiltShift = {
  uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2(1, 0) }, focus: { value: 0.5 }, amount: { value: 1 }, texel: { value: new THREE.Vector2() } },
  vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 dir;uniform vec2 texel;uniform float focus;uniform float amount;varying vec2 vUv;
    void main(){float d=abs(vUv.y-focus);float r=amount*smoothstep(.17,.56,d)*5.5;vec4 s=texture2D(tDiffuse,vUv)*.2270270270;
    vec2 o1=dir*texel*1.3846153846*r,o2=dir*texel*3.2307692308*r;
    s+=texture2D(tDiffuse,vUv+o1)*.3162162162+texture2D(tDiffuse,vUv-o1)*.3162162162+texture2D(tDiffuse,vUv+o2)*.0702702703+texture2D(tDiffuse,vUv-o2)*.0702702703;gl_FragColor=s;}`,
};
const Finish = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, warm: { value: 0 } }, vertexShader: TiltShift.vertexShader,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float time;uniform float warm;varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
    void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 q=vUv-.5;float v=smoothstep(.92,.28,length(q*vec2(1.,1.12)));
    c.rgb*=mix(.58,1.,v);c.rgb*=mix(vec3(1.),vec3(1.06,.99,.9),warm);c.rgb+=(h(vUv*913.)-.5)*.022;gl_FragColor=c;}`,
};

export function createWorld(canvas, stageEl, opts = {}) {
  // opts.finish: acabado fotográfico (desenfoque de miniatura, grano, viñeta). Desactivado en figuras.
  // opts.labels: etiquetas de casas y cantidades sobre la escena.
  const FINISH = opts.finish !== false, LABELS = opts.labels !== false;
  const W = { active: [], agents: [], pickables: [], tags: [], villages: new Map(), current: null, mapMode: false, siteMode: "", onPlace: null };
  const params = new URLSearchParams(location.search), small = Math.min(innerWidth, innerHeight) < 600;
  let tier = params.get("q") ?? (small ? "mid" : "high");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier === "low", powerPreference: "high-performance", preserveDrawingBuffer: !!window.__capture });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.62;
  renderer.shadowMap.enabled = tier !== "low"; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.5, 1400);
  scene.fog = new THREE.Fog("#c9dbe2", 34, 120);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  W.renderer = renderer; W.scene = scene; W.cam = cam;

  const sky = new Sky(); sky.scale.setScalar(1100); sky.material.fog = false; scene.add(sky);
  const hemi = new THREE.HemisphereLight("#cfe6ff", "#8a7a5c", 0.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff4e0", 3); sun.castShadow = true; scene.add(sun, sun.target);
  { const s = sun.shadow, n = tier === "high" ? 2048 : 1024; s.mapSize.set(n, n); s.camera.near = 5; s.camera.far = 320; s.bias = -0.0005; s.normalBias = 0.035; s.radius = 3.5; }
  let shadowHalf = 0; const shadowAt = new THREE.Vector3();
  function setShadow(center, half) { shadowAt.copy(center); if (half === shadowHalf) return; shadowHalf = half; const c = sun.shadow.camera; c.left = c.bottom = -half; c.right = c.top = half; c.updateProjectionMatrix(); }

  // materiales compartidos
  const paving = pavingTex(), stoneTex = masonryTex(), roofTex = tilesTex(), cloth = clothTex(), waterN = waterNormalTex();
  const M = {
    plaza: new THREE.MeshStandardMaterial({ map: paving, bumpMap: paving, bumpScale: 0.6, roughness: 0.92, envMapIntensity: 0.35 }),
    stone: new THREE.MeshStandardMaterial({ map: stoneTex, bumpMap: stoneTex, bumpScale: 1.4, roughness: 0.95, envMapIntensity: 0.3 }),
    wood: new THREE.MeshStandardMaterial({ color: "#5b3d24", roughness: 0.85 }),
    iron: new THREE.MeshStandardMaterial({ color: "#3b3a3c", roughness: 0.45, metalness: 0.85 }),
    brass: new THREE.MeshStandardMaterial({ color: "#b58a3c", roughness: 0.3, metalness: 0.9 }),
    glass: new THREE.MeshStandardMaterial({ color: "#2a2f3a", roughness: 0.2, emissive: "#ffb65c", emissiveIntensity: 0 }),
    eye: new THREE.MeshStandardMaterial({ color: "#14121c", roughness: 0.08 }), glint: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    mouth: new THREE.MeshStandardMaterial({ color: "#5a2a2a", roughness: 0.6 }), blush: new THREE.MeshStandardMaterial({ color: "#e9a59a", roughness: 0.9, transparent: true, opacity: 0.55 }),
    clay: new THREE.MeshStandardMaterial({ color: "#b0643c", roughness: 0.7 }), curb: new THREE.MeshStandardMaterial({ color: "#a39478", roughness: 1 }),
    ruin: new THREE.MeshStandardMaterial({ map: stoneTex, color: "#9a9488", roughness: 1, side: THREE.DoubleSide }), rope: new THREE.MeshStandardMaterial({ color: "#c9b48a", roughness: 1 }),
  };
  const sh = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; return m; };

  // etiquetas en DOM: nítidas, fuera del desenfoque
  const layer = document.createElement("div"); layer.className = "tags"; stageEl.append(layer);
  const v3 = new THREE.Vector3();
  function tag(cls, obj, mode) { const el = document.createElement(cls === "place" ? "button" : "span"); el.className = `tag3 ${cls}`; el.hidden = true; layer.append(el); const t = { el, obj, on: false, key: "", mode }; W.tags.push(t); return t; }

  // --- terreno, caminos, árboles ---------------------------------------------
  let terrain, terrainLush, terrainDry, foliage, leafLush = [], leafDry = [], extent = { cx: 0, cz: 0, half: 60 };
  W.addTerrain = (zones, paths) => {
    ZONES = zones; PATHS = paths;
    const xs = zones.map((q) => q.x), zs = zones.map((q) => q.z); extent = { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cz: (Math.min(...zs) + Math.max(...zs)) / 2 };
    extent.half = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 + 16;
    const size = extent.half * 2 + 260, seg = tier === "low" ? 110 : 170, g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); g.translate(extent.cx, 0, extent.cz);
    const p = g.attributes.position, n = p.count; terrainLush = new Float32Array(n * 3); terrainDry = new Float32Array(n * 3);
    const gA = C("#5f8f3a"), gB = C("#86a84a"), dirt = C("#b99a6c"), dA = C("#a99a6e"), dB = C("#c8b98c"), dD = C("#cdb893"), t = new THREE.Color(), u = new THREE.Color();
    for (let i = 0; i < n; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundY(x, z));
      let near = 1e9; for (const q of zones) near = Math.min(near, Math.hypot(x - q.x, z - q.z) - q.r);
      const k = fbm(x * 0.13 + 20, z * 0.13), bare = Math.max(1 - sstep(0.4, 4.5, near) * (0.45 + 0.55 * sstep(0.3, 0.62, k)), 1 - sstep(0.7, 2.3, pathDist(x, z) + (k - 0.5) * 1.2));
      t.copy(gA).lerp(gB, k).lerp(dirt, bare); u.copy(dA).lerp(dB, k).lerp(dD, bare); terrainLush.set([t.r, t.g, t.b], i * 3); terrainDry.set([u.r, u.g, u.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(terrainLush), 3)); g.computeVertexNormals();
    terrain = sh(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.25 })), false, true); scene.add(terrain);
    // árboles y rocas: fuera de las plazas, de los caminos y del lado desde el que mira la cámara
    const TREES = 240, rnd = seeded(2027), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3(), spots = [];
    for (let tries = 0; spots.length < TREES && tries < 8000; tries++) {
      const x = extent.cx + (rnd() - 0.5) * (extent.half * 2 + 90), z = extent.cz + (rnd() - 0.5) * (extent.half * 2 + 90); let ok = pathDist(x, z) > 2.4;
      for (const zq of zones) { const dx = x - zq.x, dz = z - zq.z, d = Math.hypot(dx, dz), an = Math.atan2(dx, dz) - 0.2; if (d < zq.r + 2.2) ok = false; else if (d < zq.r + 17 && Math.abs(Math.atan2(Math.sin(an), Math.cos(an))) < 1.15) ok = false; }
      if (ok) spots.push([x, z]);
    }
    foliage = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.3 }), spots.length * 2);
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.17, 1, 7), new THREE.MeshStandardMaterial({ color: "#4d3826", roughness: 1 }), spots.length);
    spots.forEach(([x, z], i) => { const y = groundY(x, z), sc = 0.9 + rnd() * 1.2, th = 1.1 * sc; m.compose(pos.set(x, y + th / 2, z), q.identity(), s.set(sc, th, sc)); trunks.setMatrixAt(i, m);
      for (let j = 0; j < 2; j++) { const fs = sc * (j ? 0.62 : 0.9); m.compose(pos.set(x + (j ? (rnd() - 0.5) * 0.7 * sc : 0), y + th + fs * (j ? 1.15 : 0.55), z + (j ? (rnd() - 0.5) * 0.7 * sc : 0)), q, s.set(fs, fs * (0.95 + rnd() * 0.3), fs)); foliage.setMatrixAt(i * 2 + j, m);
        leafLush.push(C("#3f7a34").lerp(C("#7ea83f"), rnd())); leafDry.push(C("#7d6a3c").lerp(C("#a8975a"), rnd())); foliage.setColorAt(i * 2 + j, leafLush[i * 2 + j]); } });
    foliage.castShadow = trunks.castShadow = true; foliage.receiveShadow = true; scene.add(foliage, trunks);
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: "#8f887a", roughness: 1, flatShading: true }), 120);
    for (let i = 0; i < 120; i++) { let x, z, ok; do { x = extent.cx + (rnd() - 0.5) * (extent.half * 2 + 60); z = extent.cz + (rnd() - 0.5) * (extent.half * 2 + 60); ok = zones.every((zq) => Math.hypot(x - zq.x, z - zq.z) > zq.r + 0.8); } while (!ok);
      const sc = 0.18 + rnd() * rnd() * 1.2; q.setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3)); m.compose(pos.set(x, groundY(x, z) + sc * 0.25, z), q, s.set(sc, sc * 0.7, sc)); rocks.setMatrixAt(i, m); }
    rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks);
  };
  W.extent = () => extent;
  const motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: "#fff1cf", size: 0.075, transparent: true, opacity: 0.5, depthWrite: false }));
  { const rnd = seeded(77), a = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) { const an = rnd() * 7, r = rnd() * 15; a.set([Math.sin(an) * r, 0.4 + rnd() * 6, Math.cos(an) * r], i * 3); } motes.geometry.setAttribute("position", new THREE.BufferAttribute(a, 3)); scene.add(motes); }

  // --- una aldea ---------------------------------------------------------------
  const gable = (() => { const s = new THREE.Shape(); s.moveTo(-1.28, 0); s.lineTo(1.28, 0); s.lineTo(0, 0.95); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 2.0, bevelEnabled: false }); g.translate(0, 0, -1.0); return g; })();
  const lathe = (pts, n) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
  const jarGeo = lathe([[0.0, 0], [0.12, 0], [0.2, 0.1], [0.22, 0.24], [0.16, 0.38], [0.09, 0.44], [0.11, 0.5], [0.0, 0.5]], 18);
  // --- los agentes ---------------------------------------------------------------
  // Una base común: un cuerpo blando que flota, con una cara clara y ojos grandes.
  // Cada casa cambia la silueta, el color y un emblema en el pecho; nada va sobre
  // la cabeza. El estado (habla, propone, apoya, extrae, falla) se lee en el
  // movimiento y en los ojos, no en un adorno.
  const FAM_ORDER = ["Gemini", "GPT", "Claude", "Grok", "NVIDIA", "Qwen", "Kimi", "GLM", "DeepSeek", "Llama", "Mistral"];
  const SHAPES = [   // [radio, alto, hombro: 0 redondo · 1 recto, base]
    [0.42, 1.18, 0.35, 0.30], [0.38, 1.30, 0.15, 0.24], [0.46, 1.06, 0.55, 0.34], [0.36, 1.36, 0.65, 0.20],
    [0.44, 1.14, 0.05, 0.36], [0.40, 1.24, 0.85, 0.28], [0.47, 1.00, 0.25, 0.42], [0.37, 1.28, 0.40, 0.18],
    [0.43, 1.20, 0.70, 0.32], [0.41, 1.10, 0.00, 0.30], [0.39, 1.26, 0.50, 0.38],
  ];
  const LIFT = 0.2;   // flotan: entre el cuerpo y el suelo queda una sombra
  const profileOf = ([r, h, sq, b]) => new THREE.SplineCurve([[0, 0], [r * (0.5 + b), 0.012], [r * 0.96, h * 0.17], [r, h * 0.44],
    [r * (0.9 + sq * 0.09), h * 0.76], [r * (0.5 + sq * 0.38), h * 0.95], [0, h]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(56);
  const rAt = (prof, y) => { for (let i = 1; i < prof.length; i++) if (prof[i].y >= y) { const p = prof[i - 1], q = prof[i], u = (y - p.y) / Math.max(1e-6, q.y - p.y); return p.x + (q.x - p.x) * u; } return 0; };
  const bodyGeos = new Map(), bodyGeo = (k) => { if (!bodyGeos.has(k)) bodyGeos.set(k, new THREE.LatheGeometry(profileOf(SHAPES[k]), 64)); return bodyGeos.get(k); };
  const EMBLEMS = [
    () => new THREE.CircleGeometry(0.07, 32), () => new THREE.CircleGeometry(0.085, 3), () => new THREE.CircleGeometry(0.08, 4),
    () => new THREE.CircleGeometry(0.075, 6), () => new THREE.RingGeometry(0.045, 0.08, 32),
    () => { const s = new THREE.Shape(); s.moveTo(-0.08, -0.02); s.lineTo(0, 0.06); s.lineTo(0.08, -0.02); s.lineTo(0.08, -0.07); s.lineTo(0, 0.01); s.lineTo(-0.08, -0.07); s.closePath(); return new THREE.ShapeGeometry(s); },
    () => mergeFlat([new THREE.PlaneGeometry(0.045, 0.15).translate(-0.045, 0, 0), new THREE.PlaneGeometry(0.045, 0.15).translate(0.045, 0, 0)]),
    () => { const g = []; for (const [x, y] of [[-0.055, -0.03], [0.055, -0.03], [0, 0.05]]) g.push(new THREE.CircleGeometry(0.03, 20).translate(x, y, 0)); return mergeFlat(g); },
    () => new THREE.CircleGeometry(0.08, 32, 0, Math.PI), () => new THREE.PlaneGeometry(0.13, 0.13),
    () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.038 : 0.088; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); },
  ];
  function mergeFlat(gs) { const pos = [], idx = []; let o = 0; for (const g of gs) { const ix = g.getIndex(), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i)); for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + o); o += p.count; } const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); m.setIndex(idx); m.computeVertexNormals(); return m; }
  const contact = (() => { const t = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, "rgba(20,16,30,0.55)"); g.addColorStop(1, "rgba(20,16,30,0)"); c.fillStyle = g; c.fillRect(0, 0, w, w); }); return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); })();
  const faceAlpha = canvasTex(256, 256, (c, w) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, w); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(w / 2, w / 2, w * 0.46, w * 0.42, 0, 0, Math.PI * 2); c.fill(); });
  const faceGeos = new Map(), faceGeo = (k, eyeY) => { if (faceGeos.has(k)) return faceGeos.get(k);
    const prof = profileOf(SHAPES[k]), lo = eyeY - 0.19, hi = eyeY + 0.17, pts = [];
    for (let j = 0; j <= 20; j++) { const y = lo + ((hi - lo) * j) / 20; pts.push(new THREE.Vector2(rAt(prof, y) + 0.007, y)); }
    const g = new THREE.LatheGeometry(pts, 32, -0.62, 1.24); faceGeos.set(k, g); return g; };
  // Un punto sobre la superficie del cuerpo, a la altura y y el ángulo a (0 = de frente).
  const onBody = (prof, obj, y, a, out = 0.004) => { const r = rAt(prof, y) + out; obj.position.set(Math.sin(a) * r, y, Math.cos(a) * r); obj.rotation.set(0, a, 0); return obj; };

  W.addVillage = (place, D, PAL) => {
    const s = place.r / R_PLAZA, G = new THREE.Group(); G.position.set(place.x, 0, place.z); G.scale.setScalar(s); scene.add(G);
    const V = { id: place.id, place, s, G, D, agents: [], pickables: [], houseTags: [], built: false, center: new THREE.Vector3(place.x, 0, place.z) };
    const plaza = sh(new THREE.Mesh(new THREE.CircleGeometry(R_PLAZA, 96), M.plaza), false); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.03;
    const curb = sh(new THREE.Mesh(new THREE.TorusGeometry(R_PLAZA, 0.16, 8, 96), M.curb), false); curb.rotation.x = Math.PI / 2; curb.position.y = 0.02; G.add(plaza, curb);
    // pozo
    const wall = sh(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.3, WELL_H, 64, 1, true), M.stone)); wall.position.y = WELL_H / 2;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.94, 1.94, WELL_H + 2.2, 64, 1, true), new THREE.MeshStandardMaterial({ map: stoneTex, color: "#6f7f7c", roughness: 1, side: THREE.BackSide, envMapIntensity: 0.1 })); inner.position.y = (WELL_H - 2.2) / 2;
    const lip = sh(new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.19, 12, 64), new THREE.MeshStandardMaterial({ color: "#b3a58a", roughness: 0.9 }))); lip.rotation.x = Math.PI / 2; lip.scale.z = 0.6; lip.position.y = WELL_H;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1.94, 48), new THREE.MeshBasicMaterial({ color: "#07100f" })); hole.rotation.x = -Math.PI / 2; hole.position.y = -2.15;
    V.water = new THREE.Mesh(new THREE.CircleGeometry(1.92, 64), new THREE.MeshPhysicalMaterial({ color: "#1f7f86", roughness: 0.06, normalMap: waterN, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.05 })); V.water.rotation.x = -Math.PI / 2; V.water.receiveShadow = true;
    G.add(wall, inner, lip, hole, V.water);
    for (const x of [-2.42, 2.42]) { const post = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.6, 10), M.wood)); post.position.set(x, 1.8, 0); G.add(post); }
    const beam = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5.3, 10), M.wood)); beam.rotation.z = Math.PI / 2; beam.position.y = 3.45;
    const drum = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.1, 14), M.wood)); drum.rotation.z = Math.PI / 2; drum.position.y = 3.45;
    V.bucket = new THREE.Group(); const pail = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.21, 0.42, 16, 1, true), new THREE.MeshStandardMaterial({ color: "#7a5733", roughness: 0.8, side: THREE.DoubleSide })), true, false);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.02, 6, 20), M.iron); band.rotation.x = Math.PI / 2; band.position.y = 0.13; V.bucket.add(pail, band);
    V.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 6), M.rope); G.add(beam, drum, V.bucket, V.rope);
    // medidor de nivel
    const GH = 3.0; V.GH = GH; V.gaugeFill = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1, 20), new THREE.MeshStandardMaterial({ color: "#2bb8bd", roughness: 0.15, emissive: "#0d5c60", emissiveIntensity: 0.6 }));
    { const g = new THREE.Group(); g.position.set(-1.55, 0, 3.25);
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, GH, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.03, transparent: true, opacity: 0.22, envMapIntensity: 2.2, depthWrite: false })); gl.position.y = 0.3 + GH / 2; gl.renderOrder = 2;
      const foot = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.3, 24), M.brass)); foot.position.y = 0.15; const top = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.12, 24), M.brass)); top.position.y = 0.36 + GH;
      for (const f of [0.25, 0.5, 0.75]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.018, 6, 24), M.brass); r.rotation.x = Math.PI / 2; r.position.y = 0.3 + f * GH; g.add(r); }
      g.add(gl, foot, top, V.gaugeFill); G.add(g); }
    // estela de la ley
    V.stele = new THREE.Group(); V.steleKey = "";
    { const slab = sh(new THREE.Mesh(new RoundedBoxGeometry(1.55, 2.0, 0.32, 4, 0.1), new THREE.MeshStandardMaterial({ color: "#d9cfbb", roughness: 0.85 }))); slab.position.y = 1.0;
      const base = sh(new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.26, 0.6, 3, 0.07), M.stone)); base.position.y = 0.13;
      V.steleFace = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.8), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false })); V.steleFace.position.set(0, 1.02, 0.166);
      V.stele.add(slab, base, V.steleFace); V.stele.position.set(1.35, 0, 3.3); G.add(V.stele); }
    // casas
    const fams = [...new Set(D.agents.map((a) => a.f))]; V.fams = fams; V.houses = [];
    fams.forEach((f, hi) => {
      const th = (hi / fams.length) * Math.PI * 2 + (fams.length === 2 ? Math.PI / 2 : 0.39), col = PAL[f] ?? PAL.otro, g = new THREE.Group();
      g.position.set(Math.sin(th) * R_HOUSE, 0, Math.cos(th) * R_HOUSE); g.rotation.y = th + Math.PI; g.scale.setScalar(fams.length === 2 ? 1.25 : 0.92);
      const walls = sh(new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.45, 1.7, 3, 0.07), new THREE.MeshStandardMaterial({ color: C("#efe6d3").lerp(C(col), 0.1), roughness: 0.96, envMapIntensity: 0.3 }))); walls.position.y = 0.72;
      const roof = sh(new THREE.Mesh(gable, new THREE.MeshStandardMaterial({ color: col, map: roofTex, bumpMap: roofTex, bumpScale: 1.2, roughness: 0.75, envMapIntensity: 0.5 }))); roof.position.y = 1.42;
      const door = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.86, 0.08, 2, 0.03), M.wood); door.position.set(0, 0.43, 0.86);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 0.1), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })); lintel.position.set(0, 0.92, 0.87);
      for (const [x, z] of [[-0.66, 0.86], [0.66, 0.86], [-0.55, -0.86], [0.55, -0.86]]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.06), M.glass); w.position.set(x, 0.86, z); g.add(w); }
      for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.34), M.glass); w.position.set(sx * 1.06, 0.86, 0); g.add(w); }
      const chim = sh(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.3), M.stone)); chim.position.set(0.62, 2.0, -0.4);
      const anchor = new THREE.Object3D(); anchor.position.y = 2.75; g.add(walls, roof, door, lintel, chim, anchor); G.add(g);
      const t = tag("house", anchor, LABELS ? "place" : "never"); t.el.textContent = f; t.el.style.setProperty("--c", col); V.houseTags.push(t); V.houses.push({ th, col, f });
    });
    // sitio de cada habitante (coordenadas locales)
    V.seats = D.agents.map((a) => { const hi = fams.indexOf(a.f), mates = D.agents.filter((b) => b.f === a.f), k = mates.indexOf(a), m = mates.length, span = m > 2 ? 1.6 : 0.4, th = V.houses[hi].th + (m > 1 ? (k / (m - 1) - 0.5) * span : 0);
      const spot = (r, d = 0) => new THREE.Vector3(Math.sin(th + d) * r, 0.03, Math.cos(th + d) * r); return { hi, th, home: spot(R_HOME + (m > 2 && k % 2 ? 1.0 : 0)), ring: spot(R_RING + (m > 2 && k % 2 ? 0.7 : 0)), well: spot(R_WELL) }; });
    // figuras lejanas: una malla instanciada por aldea
    { const n = D.agents.length, body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.4, 0.4, 8, 16), new THREE.MeshStandardMaterial({ roughness: 0.5 }), n), face = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshStandardMaterial({ color: "#fbf7f0", roughness: 0.4 }), n), m = new THREE.Matrix4();
      V.seats.forEach((st, i) => { m.makeTranslation(st.home.x, 0.8, st.home.z); body.setMatrixAt(i, m); body.setColorAt(i, C(V.houses[st.hi].col)); const d = new THREE.Vector3(-st.home.x, 0, -st.home.z).normalize(); m.makeTranslation(st.home.x + d.x * 0.26, 1.0, st.home.z + d.z * 0.26); face.setMatrixAt(i, m); });
      body.castShadow = true; V.far = new THREE.Group(); V.far.add(body, face); G.add(V.far); }
    const pa = new THREE.Object3D(); pa.position.set(0, 7.5, 0); G.add(pa); V.placeTag = tag("place", pa, "map"); V.placeTag.on = !!opts.map; V.placeTag.el.onclick = () => W.onPlace?.(place.id);
    setLevel(V, D.stock[D.meta.tick] / D.meta.capacity, 0);
    W.villages.set(place.id, V); return V;
  };

  function buildAgents(V) {
    V.built = true;
    V.D.agents.forEach((a, i) => {
      const st = V.seats[i], col = V.houses[st.hi].col, fi = FAM_ORDER.indexOf(a.f), fk = (fi >= 0 ? fi : st.hi) % SHAPES.length;
      // Los dos de una casa comparten silueta; el segundo es algo más bajo y ancho.
      const mates = V.D.agents.filter((b) => b.f === a.f), mk = mates.indexOf(a), [R0, H0] = SHAPES[fk];
      const skin = new THREE.MeshPhysicalMaterial({ color: C(col).lerp(C("#ffffff"), 0.06), roughness: 0.62, clearcoat: 0.18, clearcoatRoughness: 0.5, sheen: 0.5, sheenColor: C(col).lerp(C("#ffffff"), 0.6), envMapIntensity: 0.7 });
      const faceM = new THREE.MeshPhysicalMaterial({ color: C("#fbf7f0").lerp(C(col), 0.1), roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35, alphaMap: faceAlpha, alphaTest: 0.5 });
      const ink = new THREE.MeshStandardMaterial({ color: "#1c1a24", roughness: 0.35 });
      const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
      const core = new THREE.Group(); core.position.y = LIFT; core.scale.set(1 + mk * 0.07, 1 - mk * 0.08, 1 + mk * 0.07); body.add(core);
      const prof = profileOf(SHAPES[fk]); core.add(new THREE.Mesh(bodyGeo(fk), skin));
      const eyeY = H0 * 0.66;
      // cara: un casquete claro que sigue la curva del cuerpo
      // la cara gira y asiente desde la altura de los ojos
      const head = new THREE.Group(); head.position.y = eyeY; core.add(head); const inner = new THREE.Group(); inner.position.y = -eyeY; head.add(inner);
      const face = new THREE.Mesh(faceGeo(fk, eyeY), faceM); inner.add(face);
      const eyes = [-1, 1].map((sx) => { const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.05, 6, 14), ink); onBody(prof, e, eyeY + 0.02, sx * 0.25, 0.022); e.scale.z = 0.5; inner.add(e);
        const gl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), M.glint); onBody(prof, gl, eyeY + 0.05, sx * 0.25 + 0.035, 0.05); inner.add(gl); return e; });
      const brows = [-1, 1].map((sx) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.06, 4, 8), ink); onBody(prof, b, eyeY + 0.105, sx * 0.25, 0.02); b.rotation.z = Math.PI / 2 - sx * (0.04 + hashN(i + 21) * 0.14); inner.add(b); return b; });
      const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), M.mouth); onBody(prof, mouth, eyeY - 0.11, 0, 0.012); mouth.scale.set(1.25, 0.22, 0.4); inner.add(mouth);
      for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.CircleGeometry(0.035, 18), M.blush); onBody(prof, b, eyeY - 0.06, sx * 0.43, 0.012); inner.add(b); }
      for (const e of eyes) e.userData.y0 = e.scale.y;
      // emblema de la casa en el pecho
      const em = new THREE.Mesh(EMBLEMS[fk % EMBLEMS.length](), new THREE.MeshStandardMaterial({ color: C(col).lerp(C("#ffffff"), 0.55), roughness: 0.6, side: THREE.DoubleSide }));
      onBody(prof, em, H0 * 0.33, 0, 0.008); core.add(em);
      // brazos cortos, sin manos: bastan para levantar una propuesta o apoyar
      const arms = [-1, 1].map((sx) => { const piv = new THREE.Group(); piv.position.set(sx * (rAt(prof, H0 * 0.45) - 0.02), LIFT + H0 * 0.47, 0); const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.15, 6, 12), skin); m.position.y = -0.14; piv.add(m); piv.rotation.z = sx * 0.3; body.add(piv); return piv; });
      const feet = [new THREE.Object3D(), new THREE.Object3D()];
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(R0 * 2.6, R0 * 2.6), contact); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; g.add(shadow);
      const jar = new THREE.Mesh(jarGeo, M.clay); jar.position.set(-0.6, 0.02, -0.12); jar.visible = false; g.add(jar);
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.7, 40), new THREE.MeshBasicMaterial({ color: LAW, toneMapped: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.05; halo.visible = false; g.add(halo);
      const alarm = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 40), new THREE.MeshBasicMaterial({ color: "#d62f1f", toneMapped: false, transparent: true })); alarm.rotation.x = -Math.PI / 2; alarm.position.y = 0.06; alarm.visible = false; g.add(alarm);
      g.traverse((o) => { if (o.isMesh && o !== halo && o !== alarm && o !== shadow) o.castShadow = true; }); g.scale.setScalar(0.94 + hashN(i + 3) * 0.14);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6)); hit.visible = false; hit.position.y = 0.85; hit.userData.i = i; g.add(hit); V.pickables.push(hit);
      const top = new THREE.Object3D(); top.position.y = LIFT + H0 + 0.55; const side = new THREE.Object3D(); side.position.y = 1.0; const foot = new THREE.Object3D(); foot.position.y = -0.05; g.add(top, side, foot);
      const A = { i, g, body, core, head, arms, feet, eyes, brows, mouth, jar, halo, alarm, shadow, col, home: st.home.clone(), ring: st.ring.clone(), well: st.well.clone(), pos: st.home.clone(), tgt: st.home.clone(), walk: 0, yaw: 0, lean: 0, up: 0, both: 0, talk: 0, jarN: -1,
        tBubble: tag("bubble", top, "place"), tJar: tag("jar", side, "place"), tName: tag("name", foot, "place") };
      A.tName.el.textContent = a.n; g.position.copy(A.pos); g.rotation.y = Math.atan2(-A.pos.x, -A.pos.z); V.G.add(g); V.agents.push(A);
    });
  }
  // Aldeas con habitantes visibles; el resto se ve como figuras simples.
  W.setActive = (ids) => {
    for (const V of W.active) if (!ids.includes(V.id)) { for (const A of V.agents) { A.g.visible = false; A.tBubble.on = A.tJar.on = A.tName.on = false; } V.far.visible = true; for (const t of V.houseTags) t.on = false; }
    W.active = ids.map((id) => W.villages.get(id)).filter(Boolean);
    for (const V of W.active) { if (!V.built) buildAgents(V); for (const A of V.agents) { A.g.visible = true; A.jarN = -1; } V.far.visible = false; for (const t of V.houseTags) t.on = true; }
    const V = W.active[0] ?? null; W.current = V; W.agents = V?.agents ?? []; W.pickables = W.active.flatMap((x) => x.pickables);
    if (V) motes.position.set(V.center.x, 0, V.center.z); return V;
  };
  W.setCurrent = (id) => W.setActive([id]);
  W.setStele = (q, word, V = W.current) => {
    const k = `${q}|${word}`; if (!V || k === V.steleKey) return false; V.steleKey = k; V.steleFace.material.map?.dispose();
    V.steleFace.material.map = canvasTex(408, 540, (c, w) => { c.fillStyle = "#1c1826"; c.textAlign = "center";
      c.font = `500 ${word.length > 7 ? 40 : 60}px "IBM Plex Mono", ui-monospace, monospace`; c.fillText(word.toUpperCase(), w / 2, 86); c.fillRect(74, 108, w - 148, 6);
      c.font = `600 ${q == null ? 150 : 262}px Fraunces, Georgia, serif`; c.textBaseline = "middle"; c.fillText(q == null ? "—" : String(q), w / 2, 304);
      c.textBaseline = "alphabetic"; c.font = '500 54px "IBM Plex Mono", ui-monospace, monospace'; c.fillText("/ tick", w / 2, 492); });
    V.steleFace.material.needsUpdate = true; return true;
  };
  W.popStele = (now, V = W.current) => V && (V.stele.userData.pop = now);
  W.setBubble = (A, text, kind) => { const t = A.tBubble; if (!text) { t.on = false; return; } const k = `${kind}:${text}`; if (t.key !== k) { t.key = k; t.el.textContent = text; t.el.dataset.k = kind; } t.on = true; };
  // El agua guardada se ve: una tinaja junto a cada habitante, mayor cuanto más guarda.
  W.setJar = (A, n) => { if (A.jarN === n) return; A.jarN = n; A.tJar.on = LABELS && n > 0; A.tJar.el.textContent = n; A.jar.visible = n > 0; if (n > 0) A.jar.scale.setScalar(0.55 + Math.min(0.95, Math.log10(1 + n) * 0.34)); };

  // Gestos de un habitante. st: {moving, speaking, kind, look (Vector3 local | null), still}
  const _d = new THREE.Vector3();
  W.pose = (A, st, now, dt) => {
    const t = now / 1000, k = Math.min(1, dt * 9), bob = st.moving ? Math.abs(Math.sin(A.walk)) * 0.07 : Math.sin(t * 1.9 + A.i * 1.7) * 0.012;
    A.g.position.copy(A.pos); A.body.position.y = bob + Math.sin(t * 1.3 + A.i) * 0.03; A.shadow.scale.setScalar(1 - A.body.position.y * 0.6);
    const step = st.moving ? Math.sin(A.walk) : 0; A.feet[0].position.z = 0.08 + step * 0.15; A.feet[1].position.z = 0.08 - step * 0.15; A.feet[0].position.y = 0.06 + Math.max(0, step) * 0.06; A.feet[1].position.y = 0.06 + Math.max(0, -step) * 0.06;
    const faceTo = st.moving ? Math.atan2(A.tgt.x - A.pos.x, A.tgt.z - A.pos.z) : Math.atan2(-A.pos.x, -A.pos.z);
    let dy = faceTo - A.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); A.g.rotation.y += dy * Math.min(1, dt * 10);
    // la cabeza se vuelve hacia quien habla
    let yaw = 0; if (st.look && !st.speaking && !st.moving) { _d.copy(st.look).sub(A.pos); yaw = Math.atan2(_d.x, _d.z) - A.g.rotation.y; yaw = Math.max(-1.15, Math.min(1.15, Math.atan2(Math.sin(yaw), Math.cos(yaw)))); }
    A.yaw += (yaw - A.yaw) * Math.min(1, dt * 5); A.head.rotation.y = A.yaw;
    const sp = st.speaking && !st.still, kind = sp ? st.kind : "";
    A.talk += ((sp && (kind === "say" || kind === "law") ? 1 : 0) - A.talk) * k; A.up += ((sp && kind !== "gather" && kind !== "fail" && kind !== "endorse" ? 1 : 0) - A.up) * k;
    A.both += ((sp && kind === "endorse" ? 1 : 0) - A.both) * k; A.lean += ((sp && kind === "gather" ? 1 : 0) - A.lean) * k;
    A.mouth.scale.y = 0.22 + A.talk * (0.5 + 0.45 * Math.sin(t * 17 + A.i)); A.head.rotation.x = A.talk * Math.sin(t * 6) * 0.06 + A.lean * 0.25; A.head.rotation.z = sp && kind === "fail" ? 0.28 : 0;
    A.body.rotation.x = A.lean * 0.42;
    const sw = st.moving ? Math.sin(A.walk) * 0.55 : 0, wave = Math.sin(t * 7) * 0.2;
    A.arms[0].rotation.x = sw - A.lean * 1.2; A.arms[1].rotation.x = -sw - A.lean * 1.2 - A.up * 0.5;
    A.arms[1].rotation.z = 0.3 + (A.up + A.both) * (1.9 + wave); A.arms[0].rotation.z = -0.3 - A.both * (1.9 - wave);
    const bl = (t + hashN(A.i) * 4) % (3.1 + hashN(A.i + 9) * 1.7) < 0.11 ? 0.12 : 1, fl = sp && kind === "fail" ? 0.16 : sp && kind === "law" ? 0.45 : 1; for (const e of A.eyes) e.scale.y = Math.min(bl, fl);
    A.core.scale.y = (A.core.userData.sy ??= A.core.scale.y) * (1 + A.talk * 0.035 * Math.sin(t * 12 + A.i)); A.core.userData.sat = sp && kind === "fail";
    for (const b of A.brows) { b.userData.y0 ??= b.position.y; b.position.y = b.userData.y0 + A.talk * 0.025 - (sp && kind === "fail" ? 0.02 : 0); }
  };

  function setLevel(V, lvl, t) {
    const wy = -2.0 + lvl * (WELL_H + 1.86); V.water.position.y = wy; V.water.material.color.set("#4c6f66").lerp(C("#1f8f97"), lvl);
    const by = wy + 0.3 + Math.sin(t * 1.3) * 0.015; V.bucket.position.set(0.25, by, 0.1); V.rope.position.set(0.25, (3.45 + by + 0.2) / 2, 0.1); V.rope.scale.y = Math.max(0.05, 3.45 - by - 0.2);
    const gh = Math.max(0.03, lvl * V.GH); V.gaugeFill.scale.y = gh; V.gaugeFill.position.y = 0.3 + gh / 2; V.gaugeFill.material.color.set(lvl < 0.25 ? "#e0703f" : "#2bb8bd"); V.gaugeFill.material.emissive.set(lvl < 0.25 ? "#6b2408" : "#0d5c60");
  }

  // --- lugares que no son sociedades ---------------------------------------------
  // Ruinas: un pozo roto por cada intento en que nadie llegó a hablar en público.
  W.addRuins = (site, n) => {
    const G = new THREE.Group(); G.position.set(site.x, 0, site.z); scene.add(G); const rnd = seeded(31);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = i % 2 ? site.r * 0.42 : site.r * 0.8, g = new THREE.Group(); g.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); g.rotation.y = rnd() * 6;
      const arc = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.35 + rnd() * 0.7, 20, 1, true, 0, Math.PI * (0.8 + rnd() * 0.9)), M.ruin)); arc.position.y = 0.3; g.add(arc);
      for (let j = 0; j < 4; j++) { const b = sh(new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + rnd() * 0.2, 0), M.ruin)); b.position.set((rnd() - 0.5) * 2.6, 0.1, (rnd() - 0.5) * 2.6); b.rotation.set(rnd() * 3, rnd() * 3, 0); g.add(b); }
      if (rnd() < 0.5) { const post = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.6, 8), M.wood)); post.position.set(1.05, 0.7, 0); post.rotation.z = (rnd() - 0.5) * 0.9; g.add(post); }
      G.add(g); }
    const pa = new THREE.Object3D(); pa.position.set(0, 5, 0); G.add(pa); const t = tag("place", pa, "map"); t.on = true; t.el.onclick = () => W.onPlace?.(site.id); return t;
  };
  // Lotes: parcelas con estacas y cuerda para lo que aún no se ha corrido.
  W.addLots = (site, n) => {
    const G = new THREE.Group(); G.position.set(site.x, 0, site.z); scene.add(G); const signs = [];
    for (let i = 0; i < n; i++) { const g = new THREE.Group(), w = 4.6; g.position.set((i - (n - 1) / 2) * (w + 1.4), 0, 0);
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const st = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.0, 8), M.wood)); st.position.set(x * w / 2, 0.5, z * w / 2); g.add(st); }
      for (const [x, z, along] of [[0, -1, true], [0, 1, true], [-1, 0, false], [1, 0, false]]) { const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, w, 5), M.rope); if (along) rp.rotation.z = Math.PI / 2; else rp.rotation.x = Math.PI / 2; rp.position.set(x * w / 2, 0.82, z * w / 2); g.add(rp); }
      const ring = sh(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.09, 6, 24), M.curb), false); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; g.add(ring);
      const a = new THREE.Object3D(); a.position.set(0, 2.0, 0); g.add(a); const s = tag("sign", a, "site:" + site.id); s.on = true; signs.push(s); G.add(g); }
    const pa = new THREE.Object3D(); pa.position.set(0, 5.5, 0); G.add(pa); const t = tag("place", pa, "map"); t.on = true; t.el.onclick = () => W.onPlace?.(site.id);
    return { tag: t, signs };
  };

  // --- composición final ---------------------------------------------------------
  let composer = null, tiltH, tiltV, finish, size = { w: 1, h: 1 };
  function makeComposer(w, h, dpr) {
    composer?.dispose?.(); if (tier === "low") { composer = null; return; }
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w * dpr, h * dpr, { type: THREE.HalfFloatType, samples: tier === "high" ? 4 : 2 })); composer.setPixelRatio(dpr); composer.setSize(w, h);
    composer.addPass(new RenderPass(scene, cam)); if (FINISH) composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.26, 0.55, 0.92));
    if (FINISH && tier === "high") { tiltH = new ShaderPass(TiltShift); tiltV = new ShaderPass(TiltShift); tiltV.uniforms.dir.value.set(0, 1); composer.addPass(tiltH); composer.addPass(tiltV); } else tiltH = tiltV = null;
    finish = FINISH ? new ShaderPass(Finish) : null; if (finish) composer.addPass(finish); composer.addPass(new OutputPass());
  }
  W.resize = (w, h) => { size = { w, h }; const dpr = Math.min(devicePixelRatio || 1, tier === "high" ? 2 : tier === "mid" ? 1.5 : 1.25); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); makeComposer(w, h, dpr);
    for (const t of [tiltH, tiltV]) if (t) t.uniforms.texel.value.set(1 / (w * dpr), 1 / (h * dpr)); };
  let slowAcc = 0, slowN = 0, born = performance.now();
  function watchdog(dt) {   // si el dispositivo no sostiene el ritmo, se baja un escalón de calidad
    if (window.__capture || performance.now() - born < 2500 || tier === "low") return; slowAcc += dt; if (++slowN < 80) return; const avg = slowAcc / slowN; slowAcc = slowN = 0;
    if (avg > 0.042) { tier = tier === "high" ? "mid" : "low"; if (tier === "low") { renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse((o) => o.material && (o.material.needsUpdate = true)); } W.resize(size.w, size.h); born = performance.now(); }
  }

  const sunDir = new THREE.Vector3(), cA = new THREE.Color(), cB = new THREE.Color(), focusPt = new THREE.Vector3(); let lastDry = -1, lastLeaf = -1;
  // lvl: agua 0..1 del lugar actual; day: 0 y 1 son sol bajo, 0.5 mediodía; saz: rumbo del sol; focus: punto al que mira la cámara
  W.update = (now, dt, lvl, day, saz, focus) => {
    const dry = 1 - lvl, t = now / 1000, V = W.current; focusPt.copy(focus);
    const elA = 0.1 + 0.92 * Math.sin(Math.PI * Math.min(1, Math.max(0, day))); sunDir.set(Math.cos(saz) * Math.cos(elA), Math.sin(elA), Math.sin(saz) * Math.cos(elA)); const e = sunDir.y;
    setShadow(focus, W.shadowHalf ?? (W.mapMode ? extent.half + 14 : W.siteMode ? 16 : 13.5 * (V?.s ?? 1) + 1));
    sun.position.copy(sunDir).multiplyScalar(140).add(shadowAt); sun.target.position.copy(shadowAt);
    sun.color.copy(cA.set("#ff8f4a")).lerp(cB.set("#fff3dc"), sstep(0.06, 0.5, e)); sun.intensity = 0.5 + 3.3 * sstep(0.0, 0.4, e);
    hemi.intensity = 0.28 + 0.62 * sstep(0, 0.5, e); hemi.color.copy(cA.set("#8f97c9")).lerp(cB.set("#d6e9ff"), sstep(0.05, 0.4, e)); hemi.groundColor.copy(cA.set("#7d7460")).lerp(cB.set("#a48a5c"), dry);
    const u = sky.material.uniforms; u.sunPosition.value.copy(sunDir); u.turbidity.value = 2.5 + dry * 9; u.rayleigh.value = 1.3 + (1 - sstep(0.05, 0.5, e)) * 1.9; u.mieCoefficient.value = 0.004 + dry * 0.02; u.mieDirectionalG.value = 0.82;
    scene.fog.color.copy(cA.set("#e3a377")).lerp(cB.set("#c3d9e4"), sstep(0.05, 0.42, e)).lerp(cB.set("#d9bf8f"), dry * 0.6);
    const cd = cam.position.distanceTo(focus), wide = W.mapMode ? 1 : 0; scene.fog.near = cd + 14 - dry * 6 + wide * 70; scene.fog.far = cd + 100 - dry * 30 + wide * 190;
    M.glass.emissiveIntensity = 2.6 * (1 - sstep(0.1, 0.34, e)); renderer.toneMappingExposure = 0.5 + 0.14 * sstep(0, 0.4, e);
    waterN.offset.set(t * 0.018, t * 0.011);
    for (const A of W.active) { setLevel(A, A.lvl ?? lvl, t); A.stele.rotation.y = Math.atan2(cam.position.x - A.center.x, cam.position.z - A.center.z) * 0.5;
      const pop = A.stele.userData.pop ? (now - A.stele.userData.pop) / 1000 : 9; A.stele.scale.setScalar(1 + (pop < 1.2 ? 0.2 * Math.exp(-5 * pop) * Math.cos(14 * pop) : 0)); }
    // el paisaje se seca con el pozo del lugar que se está mirando
    if (terrain && Math.abs(dry - lastDry) > 0.012) { lastDry = dry; const col = terrain.geometry.attributes.color, arr = col.array, k = sstep(0.15, 0.9, dry); for (let i = 0; i < arr.length; i++) arr[i] = terrainLush[i] + (terrainDry[i] - terrainLush[i]) * k; col.needsUpdate = true; }
    if (foliage && Math.abs(dry - lastLeaf) > 0.03) { lastLeaf = dry; const k = sstep(0.2, 0.9, dry); for (let i = 0; i < leafLush.length; i++) foliage.setColorAt(i, cA.copy(leafLush[i]).lerp(leafDry[i], k)); foliage.instanceColor.needsUpdate = true; }
    motes.rotation.y = t * 0.02; motes.material.opacity = W.mapMode || !FINISH ? 0 : 0.3 + dry * 0.45;
    if (finish) { finish.uniforms.time.value = t % 10; finish.uniforms.warm.value = 1 - sstep(0.1, 0.5, e); }
    watchdog(dt);
  };
  W.render = () => {
    cam.updateMatrixWorld();
    if (tiltH) { v3.copy(focusPt).setY(1).project(cam); tiltH.uniforms.focus.value = tiltV.uniforms.focus.value = v3.y * 0.5 + 0.5; tiltH.uniforms.amount.value = tiltV.uniforms.amount.value = W.mapMode ? 0.4 : 1; }
    if (composer) composer.render(); else renderer.render(scene, cam);
    const { w, h } = size, mode = W.mapMode ? "map" : W.siteMode ? "site:" + W.siteMode : "place";
    for (const t of W.tags) {
      if (!(t.on && t.mode === mode)) { if (!t.el.hidden) t.el.hidden = true; continue; }
      t.obj.getWorldPosition(v3).project(cam);
      if (v3.z > 1 || v3.x < -1.15 || v3.x > 1.15) { if (!t.el.hidden) t.el.hidden = true; continue; }
      if (t.el.hidden) t.el.hidden = false;
      let px = (v3.x * 0.5 + 0.5) * w; if (t.mode === "map") { const half = t.el.offsetWidth / 2 + 8; px = Math.max(half, Math.min(w - half, px)); }
      t.el.style.transform = `translate(${px.toFixed(1)}px,${((-v3.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%,-100%)`;
    }
  };
  return W;
}

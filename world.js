// El mundo de BABEL: un valle con una plaza, un pozo y dieciséis habitantes.
// Materiales físicos, sombras reales, cielo con sol que recorre el día de cada
// tick, y un paisaje que se seca cuando el pozo se vacía. Todo se genera en
// código: no hay modelos ni texturas externas.
import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "./vendor/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "./vendor/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "./vendor/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/jsm/postprocessing/OutputPass.js";
import { Sky } from "./vendor/jsm/objects/Sky.js";
import { RoomEnvironment } from "./vendor/jsm/environments/RoomEnvironment.js";

export const R_HOUSE = 8.1, R_HOME = 5.5, R_RING = 3.9, R_WELL = 2.95, WELL_H = 1.25;
const LAW = "#ffd23f";
const C = (h) => new THREE.Color(h);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// --- ruido determinista -----------------------------------------------------
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return (h2(xi, yi) * (1 - u) + h2(xi + 1, yi) * u) * (1 - v) + (h2(xi, yi + 1) * (1 - u) + h2(xi + 1, yi + 1) * u) * v; }
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const groundY = (x, z) => { const d = Math.hypot(x, z); return (fbm(x * 0.04 + 7, z * 0.04 + 3) * 9 - 1.2) * sstep(11.5, 40, d) + (fbm(x * 0.2, z * 0.2) - 0.5) * 0.5 * sstep(11, 16, d); };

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
    c.fillStyle = "#5e5343"; c.fillRect(0, 0, S, S); c.translate(S / 2, S / 2);
    const px = (S / 2) / 10.0;                       // píxeles por unidad de mundo (radio 10)
    for (let r = 14; r < S / 2 + 20; r += 19) {
      const world = r / px, ring = Math.abs(world - R_RING) < 0.55, n = Math.max(6, Math.round((2 * Math.PI * r) / (24 + rnd() * 10))), off = rnd() * 6;
      for (let i = 0; i < n; i++) {
        const a0 = ((i + 0.06) / n) * Math.PI * 2 + off, a1 = ((i + 0.94) / n) * Math.PI * 2 + off, l = 56 + rnd() * 17 - (ring ? 11 : 0);
        c.fillStyle = `hsl(${(ring ? 22 : 36) + rnd() * 8}, ${ring ? 30 : 22 + rnd() * 10}%, ${l}%)`;
        c.beginPath(); c.arc(0, 0, r + 8, a0, a1); c.arc(0, 0, r - 8, a1, a0, true); c.closePath(); c.fill();
      }
    }
    for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${rnd() < 0.5 ? "30,24,16" : "255,246,226"},${rnd() * 0.07})`; const a = rnd() * 7, r = rnd() * S / 2; c.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2 + rnd() * 3, 2 + rnd() * 3); }
  });
}
function masonryTex() {
  const rnd = seeded(5);
  return canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = "#4f463a"; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 5; row++) for (let x = -60; x < w; ) { const bw = 52 + rnd() * 44, y = row * 51 + 3;
      c.fillStyle = `hsl(${32 + rnd() * 10}, ${14 + rnd() * 10}%, ${50 + rnd() * 18}%)`; c.beginPath(); c.roundRect(x + (row % 2) * 30, y, bw - 5, 45, 7); c.fill(); x += bw; }
  }, [3, 1]);
}
function tilesTex() {
  return canvasTex(128, 128, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) { const g = 200 + ((x * 7 + y * 13) % 5) * 11; c.fillStyle = `rgb(${g},${g},${g})`; c.beginPath(); c.roundRect(x * 16 + (y % 2) * 8 + 1, y * 16 + 1, 14, 17, [0, 0, 7, 7]); c.fill(); c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(x * 16 + (y % 2) * 8, y * 16 + 14, 16, 2); }
  }, [3, 2]);
}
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
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, warm: { value: 0 } },
  vertexShader: TiltShift.vertexShader,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float time;uniform float warm;varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
    void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 q=vUv-.5;float v=smoothstep(.92,.28,length(q*vec2(1.,1.12)));
    c.rgb*=mix(.58,1.,v);c.rgb*=mix(vec3(1.),vec3(1.06,.99,.9),warm);c.rgb+=(h(vUv*913.)-.5)*.022;gl_FragColor=c;}`,
};

export function createWorld(canvas, stageEl) {
  const W = { agents: [], pickables: [], tags: [] };
  const params = new URLSearchParams(location.search), small = Math.min(innerWidth, innerHeight) < 600;
  let tier = params.get("q") ?? (small ? "mid" : "high");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier === "low", powerPreference: "high-performance", preserveDrawingBuffer: !!window.__capture });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.62;
  renderer.shadowMap.enabled = tier !== "low"; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.5, 900);
  scene.fog = new THREE.Fog("#c9dbe2", 34, 120);
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  W.renderer = renderer; W.scene = scene; W.cam = cam;

  // cielo y luces
  const sky = new Sky(); sky.scale.setScalar(700); sky.material.fog = false; scene.add(sky);
  const hemi = new THREE.HemisphereLight("#cfe6ff", "#8a7a5c", 0.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff4e0", 3); sun.castShadow = true; scene.add(sun, sun.target);
  { const s = sun.shadow; s.mapSize.set(tier === "high" ? 2048 : 1024, tier === "high" ? 2048 : 1024); s.camera.left = s.camera.bottom = -13.5; s.camera.right = s.camera.top = 13.5; s.camera.near = 5; s.camera.far = 90; s.bias = -0.0005; s.normalBias = 0.035; s.radius = 3.5; }

  // terreno
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.25 });
  let terrainLush, terrainDry;
  {
    const g = new THREE.PlaneGeometry(240, 240, 120, 120); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, n = p.count; terrainLush = new Float32Array(n * 3); terrainDry = new Float32Array(n * 3);
    const grassA = C("#5f8f3a"), grassB = C("#86a84a"), dirt = C("#b99a6c"), dryA = C("#a99a6e"), dryB = C("#c8b98c"), dryDirt = C("#cdb893"), t = new THREE.Color(), u = new THREE.Color();
    for (let i = 0; i < n; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); p.setY(i, groundY(x, z));
      const k = fbm(x * 0.13 + 20, z * 0.13), bare = 1 - sstep(10.5, 14.5, d) * (0.45 + 0.55 * sstep(0.3, 0.62, k));
      t.copy(grassA).lerp(grassB, k).lerp(dirt, bare); u.copy(dryA).lerp(dryB, k).lerp(dryDirt, bare);
      terrainLush.set([t.r, t.g, t.b], i * 3); terrainDry.set([u.r, u.g, u.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(terrainLush), 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, terrainMat); m.receiveShadow = true; scene.add(m); W.terrain = m;
  }
  // plaza empedrada
  const paving = pavingTex();
  {
    const m = new THREE.Mesh(new THREE.CircleGeometry(10, 96), new THREE.MeshStandardMaterial({ map: paving, bumpMap: paving, bumpScale: 0.6, roughness: 0.92, envMapIntensity: 0.35 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.receiveShadow = true; scene.add(m);
    const curb = new THREE.Mesh(new THREE.TorusGeometry(10, 0.16, 8, 96), new THREE.MeshStandardMaterial({ color: "#a39478", roughness: 1 })); curb.rotation.x = Math.PI / 2; curb.position.y = 0.02; curb.receiveShadow = true; scene.add(curb);
  }
  // pozo
  const stoneTex = masonryTex(), stone = new THREE.MeshStandardMaterial({ map: stoneTex, bumpMap: stoneTex, bumpScale: 1.4, roughness: 0.95, envMapIntensity: 0.3 });
  const wood = new THREE.MeshStandardMaterial({ color: "#5b3d24", roughness: 0.85 }), iron = new THREE.MeshStandardMaterial({ color: "#3b3a3c", roughness: 0.45, metalness: 0.85 });
  const waterN = waterNormalTex();
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.92, 64), new THREE.MeshPhysicalMaterial({ color: "#1f7f86", roughness: 0.06, metalness: 0, normalMap: waterN, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.05 }));
  const bucket = new THREE.Group(), rope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 6), new THREE.MeshStandardMaterial({ color: "#c9b48a", roughness: 1 }));
  {
    const shadow = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; return m; };
    const wall = shadow(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.3, WELL_H, 64, 1, true), stone)); wall.position.y = WELL_H / 2; scene.add(wall);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.94, 1.94, WELL_H + 2.2, 64, 1, true), new THREE.MeshStandardMaterial({ map: stoneTex, color: "#6f7f7c", roughness: 1, side: THREE.BackSide, envMapIntensity: 0.1 })); inner.position.y = (WELL_H - 2.2) / 2; scene.add(inner);
    const lip = shadow(new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.19, 12, 64), new THREE.MeshStandardMaterial({ color: "#b3a58a", roughness: 0.9 }))); lip.rotation.x = Math.PI / 2; lip.scale.z = 0.6; lip.position.y = WELL_H; scene.add(lip);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1.94, 48), new THREE.MeshBasicMaterial({ color: "#07100f" })); hole.rotation.x = -Math.PI / 2; hole.position.y = -2.15; scene.add(hole);
    water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
    for (const x of [-2.42, 2.42]) { const post = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.6, 10), wood)); post.position.set(x, 1.8, 0); scene.add(post); }
    const beam = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5.3, 10), wood)); beam.rotation.z = Math.PI / 2; beam.position.y = 3.45; scene.add(beam);
    const drum = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.1, 14), wood)); drum.rotation.z = Math.PI / 2; drum.position.y = 3.45; scene.add(drum);
    const crank = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 16), iron); crank.rotation.y = Math.PI / 2; crank.position.set(2.62, 3.45, 0); scene.add(crank);
    const pail = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.21, 0.42, 16, 1, true), new THREE.MeshStandardMaterial({ color: "#7a5733", roughness: 0.8, side: THREE.DoubleSide })), true, false);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.02, 6, 20), iron); band.rotation.x = Math.PI / 2; band.position.y = 0.13;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.015, 6, 16, Math.PI), iron); handle.position.y = 0.2;
    bucket.add(pail, band, handle); scene.add(bucket, rope);
  }
  // medidor de nivel: tubo de vidrio con herrajes de latón
  const GAUGE_H = 3.0, brass = new THREE.MeshStandardMaterial({ color: "#b58a3c", roughness: 0.3, metalness: 0.9 });
  const gaugeFill = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1, 20), new THREE.MeshStandardMaterial({ color: "#2bb8bd", roughness: 0.15, emissive: "#0d5c60", emissiveIntensity: 0.6 }));
  {
    const g = new THREE.Group(); g.position.set(-1.55, 0, 3.25);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, GAUGE_H, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.03, transparent: true, opacity: 0.22, envMapIntensity: 2.2, depthWrite: false })); glass.position.y = 0.3 + GAUGE_H / 2; glass.renderOrder = 2;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.3, 24), brass); foot.position.y = 0.15; foot.castShadow = true;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.12, 24), brass); top.position.y = 0.36 + GAUGE_H; top.castShadow = true;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), brass); knob.position.y = 0.5 + GAUGE_H;
    for (const f of [0.25, 0.5, 0.75]) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.018, 6, 24), brass); m.rotation.x = Math.PI / 2; m.position.y = 0.3 + f * GAUGE_H; g.add(m); }
    g.add(glass, foot, top, knob, gaugeFill); scene.add(g);
  }
  // estela de la ley
  const stele = new THREE.Group(); let steleFace, steleKey = "";
  {
    const slab = new THREE.Mesh(new RoundedBoxGeometry(1.55, 2.0, 0.32, 4, 0.1), new THREE.MeshStandardMaterial({ color: "#d9cfbb", roughness: 0.85 })); slab.position.y = 1.0; slab.castShadow = true; slab.receiveShadow = true;
    const base = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.26, 0.6, 3, 0.07), stone); base.position.y = 0.13; base.castShadow = true;
    steleFace = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.8), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false })); steleFace.position.set(0, 1.02, 0.166);
    stele.add(slab, base, steleFace); stele.position.set(1.35, 0, 3.3); scene.add(stele);
  }
  W.setStele = (q, word) => {
    const k = `${q}|${word}`; if (k === steleKey) return false; steleKey = k;
    steleFace.material.map?.dispose();
    steleFace.material.map = canvasTex(408, 540, (c, w) => { c.fillStyle = "#1c1826"; c.textAlign = "center";
      c.font = '500 60px "IBM Plex Mono", ui-monospace, monospace'; c.fillText(word.toUpperCase(), w / 2, 86); c.fillRect(74, 108, w - 148, 6);
      c.font = `600 ${q == null ? 150 : 262}px Fraunces, Georgia, serif`; c.textBaseline = "middle"; c.fillText(q == null ? "—" : String(q), w / 2, 304);
      c.textBaseline = "alphabetic"; c.font = '500 54px "IBM Plex Mono", ui-monospace, monospace'; c.fillText("/ tick", w / 2, 492); });
    steleFace.material.needsUpdate = true; return true;
  };
  W.popStele = (now) => (stele.userData.pop = now);

  // árboles y rocas (instanciados)
  const TREES = 78, foliage = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.3 }), TREES * 2);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.17, 1, 7), new THREE.MeshStandardMaterial({ color: "#4d3826", roughness: 1 }), TREES);
  const leafLush = [], leafDry = [];
  {
    const rnd = seeded(2027), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < TREES; i++) {
      let a = rnd() * Math.PI * 2, r = 12.2 + Math.pow(rnd(), 1.5) * 46;
      // el lado desde el que mira la cámara queda despejado
      const front = Math.abs(Math.atan2(Math.sin(a - 0.2), Math.cos(a - 0.2))); if (front < 1.25) { a += (a - 0.2 >= 0 ? 1 : -1) * (1.25 - front) + (rnd() - 0.5) * 0.3; }
      const x = Math.sin(a) * r, z = Math.cos(a) * r, y = groundY(x, z), sc = 0.9 + rnd() * 1.1, th = 1.1 * sc;
      m.compose(p.set(x, y + th / 2, z), q, s.set(sc, th, sc)); trunks.setMatrixAt(i, m);
      for (let j = 0; j < 2; j++) { const fs = sc * (j ? 0.62 : 0.9); m.compose(p.set(x + (j ? (rnd() - 0.5) * 0.7 * sc : 0), y + th + fs * (j ? 1.15 : 0.55), z + (j ? (rnd() - 0.5) * 0.7 * sc : 0)), q, s.set(fs, fs * (0.95 + rnd() * 0.3), fs)); foliage.setMatrixAt(i * 2 + j, m);
        leafLush.push(C("#3f7a34").lerp(C("#7ea83f"), rnd())); leafDry.push(C("#7d6a3c").lerp(C("#a8975a"), rnd())); foliage.setColorAt(i * 2 + j, leafLush[i * 2 + j]); }
    }
    foliage.castShadow = trunks.castShadow = true; foliage.receiveShadow = true; scene.add(foliage, trunks);
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: "#8f887a", roughness: 1, flatShading: true }), 46);
    for (let i = 0; i < 46; i++) { const a = rnd() * 7, r = 10.9 + rnd() * 30, x = Math.sin(a) * r, z = Math.cos(a) * r, sc = 0.18 + rnd() * rnd() * 1.1; q.setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3)); m.compose(p.set(x, groundY(x, z) + sc * 0.25, z), q, s.set(sc, sc * 0.7, sc)); rocks.setMatrixAt(i, m); }
    rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks);
  }
  // polvo en el aire
  const motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: "#fff1cf", size: 0.075, transparent: true, opacity: 0.5, depthWrite: false, sizeAttenuation: true }));
  { const rnd = seeded(77), a = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) { const an = rnd() * 7, r = rnd() * 15; a.set([Math.sin(an) * r, 0.4 + rnd() * 6, Math.cos(an) * r], i * 3); } motes.geometry.setAttribute("position", new THREE.BufferAttribute(a, 3)); scene.add(motes); }

  // etiquetas en DOM: nítidas, fuera del desenfoque
  const layer = document.createElement("div"); layer.className = "tags"; stageEl.append(layer);
  const v3 = new THREE.Vector3();
  function tag(cls, obj, dy) { const el = document.createElement("span"); el.className = `tag3 ${cls}`; el.hidden = true; layer.append(el); const t = { el, obj, dy, on: false, key: "" }; W.tags.push(t); return t; }

  // casas y habitantes
  const glass = new THREE.MeshStandardMaterial({ color: "#2a2f3a", roughness: 0.2, emissive: "#ffb65c", emissiveIntensity: 0 });
  const roofTex = tilesTex(), eyeMat = new THREE.MeshStandardMaterial({ color: "#14121c", roughness: 0.08 }), glint = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const TOPPERS = [
    (g, m) => { for (const x of [-0.17, 0.17]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 12), m); s.position.set(x, 0.46, 0); g.add(s); } },
    (g, m) => { const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 10, 28), m); t.rotation.x = Math.PI / 2; t.position.y = 0.5; g.add(t); },
    (g, m) => { const k = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.52, 24), m); k.position.y = 0.6; g.add(k); },
    (g, m) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 8), iron); p.position.y = 0.56; g.add(p); const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), m); b.position.y = 0.78; g.add(b); },
    (g, m) => { for (const x of [-0.2, 0, 0.2]) { const k = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 12), m); k.position.set(x, 0.5 - Math.abs(x) * 0.35, 0); g.add(k); } },
    (g, m) => { for (const x of [-0.44, 0.44]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), m); s.position.set(x, 0.1, 0); g.add(s); } },
    (g, m) => { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.4, 24), m); h.position.y = 0.55; g.add(h); },
    (g, m) => { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), m); o.position.y = 0.72; g.add(o); },
  ];
  W.build = (D, PAL) => {
    const fams = [...new Set(D.agents.map((a) => a.f))], houses = [];
    const gable = (() => { const s = new THREE.Shape(); s.moveTo(-1.28, 0); s.lineTo(1.28, 0); s.lineTo(0, 0.95); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 2.0, bevelEnabled: false }); g.translate(0, 0, -1.0); return g; })();
    fams.forEach((f, hi) => {
      const th = (hi / fams.length) * Math.PI * 2 + 0.39, col = PAL[f] ?? PAL.otro, g = new THREE.Group();
      g.position.set(Math.sin(th) * R_HOUSE, 0, Math.cos(th) * R_HOUSE); g.rotation.y = th + Math.PI; g.scale.setScalar(0.92);
      const walls = new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.45, 1.7, 3, 0.07), new THREE.MeshStandardMaterial({ color: C("#efe6d3").lerp(C(col), 0.1), roughness: 0.96, envMapIntensity: 0.3 })); walls.position.y = 0.72;
      const roof = new THREE.Mesh(gable, new THREE.MeshStandardMaterial({ color: col, map: roofTex, bumpMap: roofTex, bumpScale: 1.2, roughness: 0.75, envMapIntensity: 0.5 })); roof.position.y = 1.42;
      const door = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.86, 0.08, 2, 0.03), wood); door.position.set(0, 0.43, 0.86);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 0.1), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })); lintel.position.set(0, 0.92, 0.87);
      for (const x of [-0.66, 0.66]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.06), glass); w.position.set(x, 0.86, 0.86); g.add(w); const fr = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.09), wood); fr.position.set(x, 0.65, 0.87); g.add(fr); }
      for (const x of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.06), glass); w.position.set(x, 0.86, -0.86); g.add(w); }
      for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.34), glass); w.position.set(sx * 1.06, 0.86, 0); g.add(w); }
      const chim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.3), stone); chim.position.set(0.62, 2.0, -0.4);
      for (const m of [walls, roof, chim]) { m.castShadow = true; m.receiveShadow = true; }
      const anchor = new THREE.Object3D(); anchor.position.y = 2.75; g.add(walls, roof, door, lintel, chim, anchor); scene.add(g);
      const t = tag("house", anchor, 0); t.el.textContent = f; t.el.style.setProperty("--c", col); t.on = true;
      houses.push({ th, col });
    });
    D.agents.forEach((a, i) => {
      const hi = fams.indexOf(a.f), h = houses[hi], sib = D.agents.filter((b, j) => b.f === a.f && j < i).length, th = h.th + (sib ? 0.2 : -0.2);
      const glaze = new THREE.MeshPhysicalMaterial({ color: h.col, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.22, envMapIntensity: 0.9 });
      const porcelain = new THREE.MeshPhysicalMaterial({ color: C("#f6efe2").lerp(C(h.col), 0.07), roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.18, envMapIntensity: 0.9 });
      const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.36, 8, 24), glaze); torso.position.y = 0.63; body.add(torso);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 8, 20), porcelain); collar.rotation.x = Math.PI / 2; collar.position.y = 0.98; body.add(collar);
      const head = new THREE.Group(); head.position.y = 1.3; body.add(head);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 24), porcelain));
      for (const x of [-0.15, 0.15]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.066, 14, 10), eyeMat); e.position.set(x, 0.04, 0.355); e.scale.z = 0.6; head.add(e); const gl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), glint); gl.position.set(x + 0.02, 0.065, 0.395); head.add(gl); }
      TOPPERS[hi % TOPPERS.length](head, glaze);
      const arms = [-1, 1].map((s) => { const piv = new THREE.Group(); piv.position.set(s * 0.31, 0.9, 0); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.3, 6, 12), glaze); arm.position.y = -0.2; piv.add(arm); piv.rotation.z = s * 0.22; body.add(piv); return piv; });
      const feet = [-0.15, 0.15].map((x) => { const f = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 10), new THREE.MeshStandardMaterial({ color: C(h.col).lerp(C("#15131f"), 0.55), roughness: 0.5 })); f.scale.set(1, 0.6, 1.35); f.position.set(x, 0.085, 0.05); g.add(f); return f; });
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.7, 40), new THREE.MeshBasicMaterial({ color: LAW, toneMapped: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.06; halo.visible = false; g.add(halo);
      g.traverse((o) => { if (o.isMesh && o !== halo) o.castShadow = true; }); g.scale.setScalar(sib ? 0.9 : 1.02);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6)); hit.visible = false; hit.position.y = 0.85; hit.userData.i = i; g.add(hit); W.pickables.push(hit);
      const top = new THREE.Object3D(); top.position.y = 2.2; const side = new THREE.Object3D(); side.position.set(0, 1.0, 0); const foot = new THREE.Object3D(); foot.position.y = -0.05; g.add(top, side, foot);
      const spot = (r, d = 0) => new THREE.Vector3(Math.sin(th + d) * r, 0.03, Math.cos(th + d) * r);
      const A = { i, g, body, head, arms, feet, halo, col: h.col, home: spot(R_HOME), ring: spot(R_RING, sib ? 0.07 : -0.07), well: spot(R_WELL, sib ? 0.11 : -0.11), pos: spot(R_HOME), tgt: spot(R_HOME), walk: 0, nameOn: false,
        tBubble: tag("bubble", top, 0), tJar: tag("jar", side, 0), tName: tag("name", foot, 0), jar: -1 };
      A.tName.el.textContent = a.n; g.position.copy(A.pos); g.lookAt(0, 0.03, 0); scene.add(g); W.agents.push(A);
    });
  };
  W.setBubble = (A, text, kind) => { const t = A.tBubble; if (!text) { t.on = false; return; } const k = `${kind}:${text}`; if (t.key !== k) { t.key = k; t.el.textContent = text; t.el.dataset.k = kind; } t.on = true; };
  W.setJar = (A, n) => { if (A.jar === n) return; A.jar = n; A.tJar.on = n > 0; A.tJar.el.textContent = n; };

  // composición final
  let composer = null, bloom, tiltH, tiltV, finish;
  function makeComposer(w, h, dpr) {
    composer?.dispose?.();
    if (tier === "low") { composer = null; return; }
    const rt = new THREE.WebGLRenderTarget(w * dpr, h * dpr, { type: THREE.HalfFloatType, samples: tier === "high" ? 4 : 2 });
    composer = new EffectComposer(renderer, rt); composer.setPixelRatio(dpr); composer.setSize(w, h);
    composer.addPass(new RenderPass(scene, cam));
    bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.26, 0.55, 0.92); composer.addPass(bloom);
    if (tier === "high") { tiltH = new ShaderPass(TiltShift); tiltV = new ShaderPass(TiltShift); tiltV.uniforms.dir.value.set(0, 1); composer.addPass(tiltH); composer.addPass(tiltV); } else tiltH = tiltV = null;
    finish = new ShaderPass(Finish); composer.addPass(finish); composer.addPass(new OutputPass());
  }
  let size = { w: 1, h: 1 };
  W.resize = (w, h) => {
    size = { w, h }; const dpr = Math.min(devicePixelRatio || 1, tier === "high" ? 2 : tier === "mid" ? 1.5 : 1.25);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); makeComposer(w, h, dpr);
    for (const t of [tiltH, tiltV]) if (t) t.uniforms.texel.value.set(1 / (w * dpr), 1 / (h * dpr));
  };
  // Si el dispositivo no sostiene el ritmo, se baja un escalón de calidad.
  let slowAcc = 0, slowN = 0, born = performance.now();
  function watchdog(dt) {
    if (window.__capture || performance.now() - born < 2500 || tier === "low") return;
    slowAcc += dt; if (++slowN < 80) return; const avg = slowAcc / slowN; slowAcc = slowN = 0;
    if (avg > 0.042) { tier = tier === "high" ? "mid" : "low"; if (tier === "low") { renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse((o) => o.material && (o.material.needsUpdate = true)); } W.resize(size.w, size.h); born = performance.now(); }
  }

  const sunDir = new THREE.Vector3(), cA = new THREE.Color(), cB = new THREE.Color(); let lastDry = -1, lastLeaf = -1;
  // lvl: agua 0..1; day: 0 y 1 son sol bajo, 0.5 mediodía; saz: rumbo del sol
  W.update = (now, dt, lvl, day, saz) => {
    const dry = 1 - lvl, t = now / 1000;
    // sol: altura según el momento del día, rumbo continuo
    const elA = 0.1 + 0.92 * Math.sin(Math.PI * Math.min(1, Math.max(0, day))); sunDir.set(Math.cos(saz) * Math.cos(elA), Math.sin(elA), Math.sin(saz) * Math.cos(elA)); const e = sunDir.y;
    sun.position.copy(sunDir).multiplyScalar(46); sun.target.position.set(0, 0, 0);
    sun.color.copy(cA.set("#ff8f4a")).lerp(cB.set("#fff3dc"), sstep(0.06, 0.5, e)); sun.intensity = 0.5 + 3.3 * sstep(0.0, 0.4, e);
    hemi.intensity = 0.28 + 0.62 * sstep(0, 0.5, e); hemi.color.copy(cA.set("#8f97c9")).lerp(cB.set("#d6e9ff"), sstep(0.05, 0.4, e)); hemi.groundColor.copy(cA.set("#7d7460")).lerp(cB.set("#a48a5c"), dry);
    const u = sky.material.uniforms; u.sunPosition.value.copy(sunDir); u.turbidity.value = 2.5 + dry * 9; u.rayleigh.value = 1.3 + (1 - sstep(0.05, 0.5, e)) * 1.9; u.mieCoefficient.value = 0.004 + dry * 0.02; u.mieDirectionalG.value = 0.82;
    scene.fog.color.copy(cA.set("#e3a377")).lerp(cB.set("#c3d9e4"), sstep(0.05, 0.42, e)).lerp(cB.set("#d9bf8f"), dry * 0.6);
    const cd = cam.position.length(); scene.fog.near = cd + 14 - dry * 6; scene.fog.far = cd + 100 - dry * 30;
    glass.emissiveIntensity = 2.6 * (1 - sstep(0.1, 0.34, e));
    renderer.toneMappingExposure = 0.5 + 0.14 * sstep(0, 0.4, e);
    // agua, cubo, medidor
    const wy = -2.0 + lvl * (WELL_H + 1.86); water.position.y = wy; waterN.offset.set(t * 0.018, t * 0.011);
    water.material.color.copy(cA.set("#4c6f66")).lerp(cB.set("#1f8f97"), lvl);
    const by = wy + 0.3 + Math.sin(t * 1.3) * 0.015; bucket.position.set(0.25, by, 0.1); bucket.rotation.z = Math.sin(t * 0.9) * 0.04; rope.position.set(0.25, (3.45 + by + 0.2) / 2, 0.1); rope.scale.y = Math.max(0.05, 3.45 - by - 0.2);
    const gh = Math.max(0.03, lvl * GAUGE_H); gaugeFill.scale.y = gh; gaugeFill.position.y = 0.3 + gh / 2; gaugeFill.material.color.set(lvl < 0.25 ? "#e0703f" : "#2bb8bd"); gaugeFill.material.emissive.set(lvl < 0.25 ? "#6b2408" : "#0d5c60");
    // el paisaje se seca con el pozo
    if (Math.abs(dry - lastDry) > 0.012) { lastDry = dry; const col = W.terrain.geometry.attributes.color, arr = col.array, k = sstep(0.15, 0.9, dry);
      for (let i = 0; i < arr.length; i++) arr[i] = terrainLush[i] + (terrainDry[i] - terrainLush[i]) * k; col.needsUpdate = true; }
    if (Math.abs(dry - lastLeaf) > 0.03) { lastLeaf = dry; const k = sstep(0.2, 0.9, dry); for (let i = 0; i < leafLush.length; i++) foliage.setColorAt(i, cA.copy(leafLush[i]).lerp(leafDry[i], k)); foliage.instanceColor.needsUpdate = true; }
    motes.rotation.y = t * 0.02; motes.position.y = Math.sin(t * 0.3) * 0.15; motes.material.opacity = 0.3 + dry * 0.45;
    stele.rotation.y = Math.atan2(cam.position.x - stele.position.x, cam.position.z - stele.position.z) * 0.6;
    const pop = stele.userData.pop ? (now - stele.userData.pop) / 1000 : 9; stele.scale.setScalar(1 + (pop < 1.2 ? 0.2 * Math.exp(-5 * pop) * Math.cos(14 * pop) : 0));
    if (finish) { finish.uniforms.time.value = (t % 10); finish.uniforms.warm.value = 1 - sstep(0.1, 0.5, e); }
    watchdog(dt);
  };
  W.render = () => {
    cam.updateMatrixWorld();
    if (tiltH) { v3.set(0, 1, 0).project(cam); const f = v3.y * 0.5 + 0.5; tiltH.uniforms.focus.value = tiltV.uniforms.focus.value = f; }
    if (composer) composer.render(); else renderer.render(scene, cam);
    const { w, h } = size;
    for (const t of W.tags) {
      if (!t.on) { if (!t.el.hidden) t.el.hidden = true; continue; }
      t.obj.getWorldPosition(v3).project(cam);
      if (v3.z > 1 || v3.x < -1.1 || v3.x > 1.1) { if (!t.el.hidden) t.el.hidden = true; continue; }
      if (t.el.hidden) t.el.hidden = false;
      t.el.style.transform = `translate(${((v3.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-v3.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%,-100%)`;
    }
  };
  return W;
}

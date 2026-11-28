import * as THREE from './three.module.min.js';

/* =========================================================
   "Que no me pregunte" — aula 3D + alumnos en video (IA)
   ========================================================= */

const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const wait = ms => new Promise(r => setTimeout(r, ms));
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/* ---------------- renderer + post ---------------- */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
// equipos modestos (celulares, PC de 4 núcleos o poca memoria): modo liviano. ?lite lo fuerza, ?full lo desactiva
const LOW = !/[?&]full/.test(location.search) && (/[?&]lite/.test(location.search) || matchMedia('(pointer:coarse)').matches ||
  /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4);
const ANISO = LOW ? 2 : 8;
const PR_MAX = Math.min(devicePixelRatio, LOW ? 1 : 1.5); let PR = Math.min(PR_MAX, LOW ? .8 : 1.25);
renderer.setPixelRatio(PR);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
if (location.search.includes('debug')) window.__dbg = { renderer, get scene() { return scene; }, get luces() { return LUCES; }, get tubes() { return TUBES; } };
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // conversión manual en el pase final
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const EXT_ROT = 0;   // giro del patio respecto a las ventanas
scene.background = new THREE.Color(0x111111);
const camera = new THREE.PerspectiveCamera(58, 1, 0.05, 60);
camera.rotation.order = 'YXZ';

const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: LOW ? 0 : 4 });
const post = new THREE.ShaderMaterial({
  uniforms: {
    tScene: { value: rt.texture }, res: { value: new THREE.Vector2(1, 1) },
    time: { value: 0 }, anx: { value: 0 }, beat: { value: 0 }, flash: { value: 0 }, black: { value: 1 },
    tBloom: { value: null }, bloom: { value: .55 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `
    uniform sampler2D tScene, tBloom; uniform vec2 res; uniform float time, anx, beat, flash, black, bloom;
    varying vec2 vUv;
    vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    vec3 shoulder(vec3 c){ vec3 s = 0.78 + 0.22*(1.0 - exp(-(c - 0.78)*4.5)); return mix(c, s, step(0.78, c)); }
    void main(){
      vec2 cdir = vUv - 0.5;
      float r = length(cdir * vec2(res.x/res.y, 1.0));
      vec2 uv = 0.5 + cdir * (1.0 - beat*0.010*anx);
      float blurAmt = anx * smoothstep(0.12, 0.9, r) * 0.05;
      float ca = 0.0007 + anx*0.007*r;
      vec3 col = vec3(0.0);
      vec2 chroma = cdir * ca;
      if (anx <= 0.02 || blurAmt == 0.0) {
        col.r = texture2D(tScene, uv - chroma).r;
        col.g = texture2D(tScene, uv).g;
        col.b = texture2D(tScene, uv + chroma).b;
      } else {
        vec2 blurDirection = cdir * blurAmt;
        for(int i = 0; i < 8; i++){
          vec2 sampleUv = uv - blurDirection * (float(i) / 7.0);
          col.r += texture2D(tScene, sampleUv - chroma).r;
          col.g += texture2D(tScene, sampleUv).g;
          col.b += texture2D(tScene, sampleUv + chroma).b;
        }
        col *= 0.125;
      }
      col += texture2D(tBloom, uv).rgb * bloom;
      col = shoulder(col);
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col, vec3(l), anx * 0.65 * smoothstep(0.15, 0.75, r));
      float inner = mix(1.05, 0.22, anx) - beat*0.06*anx;
      float v = smoothstep(inner, inner + 0.55, r);
      col = mix(col, vec3(0.055, 0.006, 0.004) * (0.5 + beat*anx*1.5), v * mix(0.4, 0.985, anx));
      col *= 1.0 - 0.28 * smoothstep(0.35, 1.05, r);
      vec3 s = toSRGB(col);
      s += (hash(vUv*res + fract(time*7.3)*97.0) - 0.5) * (0.04 + anx*0.035);
      s = mix(s, vec3(1.0, 0.97, 0.94), flash);
      s *= 1.0 - black;
      gl_FragColor = vec4(s, 1.0);
    }`,
  depthTest: false, depthWrite: false,
});
// bloom: brillo de ventanas y tubos que "se come" los marcos, como en una foto real
const rtA = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
const rtB = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
post.uniforms.tBloom.value = rtA.texture;
const fsVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const brightMat = new THREE.ShaderMaterial({
  uniforms: { tScene: { value: rt.texture }, px: { value: new THREE.Vector2(1, 1) } }, vertexShader: fsVert,
  fragmentShader: `uniform sampler2D tScene; uniform vec2 px; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tScene, vUv + px * vec2(-1., -1.)).rgb + texture2D(tScene, vUv + px * vec2(1., -1.)).rgb
             + texture2D(tScene, vUv + px * vec2(-1., 1.)).rgb + texture2D(tScene, vUv + px * vec2(1., 1.)).rgb;
      c *= .25; float l = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * smoothstep(.75, 2.4, l), 1.);
    }`, depthTest: false, depthWrite: false,
});
const blurMat = new THREE.ShaderMaterial({
  uniforms: { tex: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: fsVert,
  fragmentShader: `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tex, vUv).rgb * .2270;
      c += (texture2D(tex, vUv + dir * 1.3846).rgb + texture2D(tex, vUv - dir * 1.3846).rgb) * .3162;
      c += (texture2D(tex, vUv + dir * 3.2308).rgb + texture2D(tex, vUv - dir * 3.2308).rgb) * .0703;
      gl_FragColor = vec4(c, 1.);
    }`, depthTest: false, depthWrite: false,
});
const fsScene = new THREE.Scene(); const fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), brightMat); fsScene.add(fsQuad);
function renderBloom() {
  fsQuad.material = brightMat; renderer.setRenderTarget(rtA); renderer.render(fsScene, postCam);
  for (const sp of [1, 2.2]) {
    blurMat.uniforms.tex.value = rtA.texture; blurMat.uniforms.dir.value.set(sp / rtA.width, 0); fsQuad.material = blurMat;
    renderer.setRenderTarget(rtB); renderer.render(fsScene, postCam);
    blurMat.uniforms.tex.value = rtB.texture; blurMat.uniforms.dir.value.set(0, sp / rtA.height);
    renderer.setRenderTarget(rtA); renderer.render(fsScene, postCam);
  }
}
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

function resize() {
  const w = innerWidth, h = innerHeight, pr = renderer.getPixelRatio();
  renderer.setSize(w, h, false);
  rt.setSize(Math.floor(w * pr), Math.floor(h * pr));
  const bw = Math.max(2, Math.floor(w * pr / 4)), bh = Math.max(2, Math.floor(h * pr / 4));
  rtA.setSize(bw, bh); rtB.setSize(bw, bh); brightMat.uniforms.px.value.set(1 / (w * pr), 1 / (h * pr));
  post.uniforms.res.value.set(w * pr, h * pr);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

/* ---------------- texturas procedurales ---------------- */
function canvasTex(w, h, draw, { srgb = true, rep = [1, 1] } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = ANISO;
  return t;
}
function speckle(g, w, h, n, colors, rmin, rmax, alpha = 1) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * Math.random();
    g.fillStyle = colors[(Math.random() * colors.length) | 0];
    const r = rand(rmin, rmax);
    g.fillRect(Math.random() * w, Math.random() * h, r, r);
  }
  g.globalAlpha = 1;
}
function blotches(g, w, h, n, color, rmax, alpha) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = rand(rmax * .3, rmax);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color.replace('A', (alpha * Math.random()).toFixed(3)));
    gr.addColorStop(1, color.replace('A', '0'));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// ---- texturas reales escaneadas (Poly Haven, CC0) ----
const TL = new THREE.TextureLoader();
const T = {};
const teacherVideoSuffix = LOW ? '_lo' : '';
const firstTeacherVideo = makeVideo(`media/prof_a${teacherVideoSuffix}.mp4`, 'auto');
const textureSuffix = LOW ? '_lo' : '';
const [EXT] = await Promise.all([
  TL.loadAsync(`texturas/exterior_patio${textureSuffix}.jpg`),
  ...['terrazzo_tiles', 'painted_plaster_wall', 'painted_concrete', 'plywood', 'wood_table_worn', 'green_metal_rust'].flatMap(a => {
    const wall = a === 'painted_plaster_wall' || a === 'painted_concrete';
    const maps = LOW ? ['diff'] : wall ? ['diff', 'nor'] : ['diff', 'nor', 'rough'];
    return maps.map(async m => { T[`${a}_${m}`] = await TL.loadAsync(`texturas/${a}_${m}${textureSuffix}.jpg`); });
  }),
]);
function real(name, rep = [1, 1]) {
  const out = {};
  for (const m of ['diff', 'nor', 'rough']) {
    const t = T[`${name}_${m}`];
    if (!t) { out[m] = null; continue; }
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = ANISO;
    t.colorSpace = m === 'diff' ? THREE.SRGBColorSpace : THREE.NoColorSpace; out[m] = t;
  }
  return out;
}
// pared compuesta: yeso pintado crema arriba + zócalo de concreto pintado verde (1,1 m). Lienzo = 2 m de ancho x 3 m de alto
function wallCanvas(plaster, concrete, isNormal) {
  const W = 1024, H = 1536, ppm = 512, band = H - 1.1 * ppm;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  for (let y = 0; y < band; y += W) g.drawImage(plaster, 0, y, W, W);
  if (!isNormal) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#fff6e6'; g.fillRect(0, 0, W, band); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(245,232,205,.35)'; g.fillRect(0, 0, W, band); g.globalCompositeOperation = 'source-over';
    const dirt = g.createLinearGradient(0, band - 160, 0, band); dirt.addColorStop(0, 'rgba(110,95,70,0)'); dirt.addColorStop(1, 'rgba(110,95,70,.18)'); g.fillStyle = dirt; g.fillRect(0, band - 160, W, 160); }
  g.save(); g.beginPath(); g.rect(0, band, W, H - band); g.clip();
  if (!isNormal) { g.fillStyle = '#56786a'; g.fillRect(0, band, W, H - band); g.globalAlpha = .45; }
  g.drawImage(concrete, 0, band - 200, W, W); g.globalAlpha = 1; g.restore();
  if (!isNormal) { g.fillStyle = '#3c4f46'; g.fillRect(0, band - 6, W, 12); } else { g.fillStyle = '#8080ff'; g.fillRect(0, band - 6, W, 12); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.5, 1); t.anisotropy = ANISO;
  t.colorSpace = isNormal ? THREE.NoColorSpace : THREE.SRGBColorSpace; return t;
}
// foto 360 real del exterior (patio con árboles, Poly Haven CC0)
EXT.mapping = THREE.EquirectangularReflectionMapping; EXT.colorSpace = THREE.SRGBColorSpace;
const TX = {
  metal: real('green_metal_rust', [.35, .7]),
  floor: real('terrazzo_tiles', [4, 4.35]),
  ply: real('plywood'),
  chair: real('wood_table_worn'),
  wallMap: wallCanvas(T.painted_plaster_wall_diff.image, T.painted_concrete_diff.image, false),
  wallNor: LOW ? null : wallCanvas(T.painted_plaster_wall_nor.image, T.painted_concrete_nor.image, true),
};

function blobTex() {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.55, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, { srgb: false });
}
const shadowBlob = blobTex();

/* ---------------- materiales ---------------- */
const M = {
  floor: new THREE.MeshStandardMaterial({ map: TX.floor.diff, normalMap: TX.floor.nor, roughnessMap: TX.floor.rough, roughness: .85, metalness: 0 }),
  wall: new THREE.MeshStandardMaterial({ map: TX.wallMap, normalMap: TX.wallNor, normalScale: new THREE.Vector2(.8, .8), roughness: .88 }),
  ceil: new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: .95, emissive: 0x4a4740 }),
  wood: new THREE.MeshStandardMaterial({ map: TX.ply.diff, normalMap: TX.ply.nor, roughnessMap: TX.ply.rough, color: 0xf2e2c8, roughness: 1 }),
  chairWood: new THREE.MeshStandardMaterial({ map: TX.chair.diff, normalMap: TX.chair.nor, roughnessMap: TX.chair.rough, color: 0xd9b48c, roughness: 1 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: .45, metalness: .6 }),
  deskMetal: new THREE.MeshStandardMaterial({ map: TX.metal.diff, normalMap: TX.metal.nor, roughnessMap: TX.metal.rough, color: 0xdfe8df, roughness: 1, metalness: .25 }),
  deskEdge: new THREE.MeshStandardMaterial({ color: 0x2e2219, roughness: .5 }),
  frame: new THREE.MeshStandardMaterial({ color: 0x41504a, roughness: .5, metalness: .3 }),
  doorWood: new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: .6 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf3f0ea, roughness: .9 }),
  tube: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.62, 1.66) }),
  shadow: new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: shadowBlob, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
};

function box(w, h, d, mat, x, y, z, parent = scene, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
function cyl(r, h, mat, x, y, z, parent = scene) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const blobMats = {};
function blob(x, z, sx, sz, op = .55, parent = scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), blobMats[op] ||= Object.assign(M.shadow.clone(), { opacity: op })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.003, z); parent.add(m); return m;
}

/* ---------------- aula ---------------- */
const TUBES = [];
const ROOM = { x0: -4, x1: 4, z0: -5.5, z1: 3.2, h: 3 };

// rectángulo de pared con UV en coordenadas de mundo (1 m = 1 unidad u, alto 3 m = v)
function wallRect(face, a0, a1, y0, y1) {
  const w = a1 - a0, hh = y1 - y0;
  const g = new THREE.PlaneGeometry(w, hh);
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i), ly = pos.getY(i);
    uv.setXY(i, (a0 + w / 2 + lx), (y0 + hh / 2 + ly) / ROOM.h);
  }
  const m = new THREE.Mesh(g, M.wall);
  m.receiveShadow = true; m.castShadow = true;
  const ca = (a0 + a1) / 2, cy = (y0 + y1) / 2;
  if (face === 'front') { m.position.set(ca, cy, ROOM.z0); }
  if (face === 'back') { m.position.set(-ca, cy, ROOM.z1); m.rotation.y = Math.PI; }
  if (face === 'left') { m.position.set(ROOM.x0, cy, -ca); m.rotation.y = Math.PI / 2; }   // a = -z
  if (face === 'right') { m.position.set(ROOM.x1, cy, ca); m.rotation.y = -Math.PI / 2; } // a = z
  scene.add(m); return m;
}

function buildRoom() {
  // piso y techo
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8.7), M.floor);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (ROOM.z0 + ROOM.z1) / 2); floor.receiveShadow = true; scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8, 8.7), M.ceil);
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, ROOM.h, (ROOM.z0 + ROOM.z1) / 2); ceil.castShadow = true; scene.add(ceil);

  wallRect('front', -4, 4, 0, 3);
  wallRect('back', -4, 4, 0, 3);
  // derecha con puerta (z -4.75..-3.75)
  wallRect('right', -5.5, -4.75, 0, 3); wallRect('right', -3.75, 3.2, 0, 3); wallRect('right', -4.75, -3.75, 2.15, 3);
  // izquierda con 3 ventanas: a = -z
  const wins = [[-4.6, -2.9], [-1.9, -0.2], [0.8, 2.5]].map(([z0, z1]) => [-z1, -z0]); // en coordenada a
  wallRect('left', -3.2, 5.5, 0, 1.0); wallRect('left', -3.2, 5.5, 2.45, 3);
  let prev = -3.2;
  [...wins].sort((p, q) => p[0] - q[0]).forEach(([a0, a1]) => { wallRect('left', prev, a0, 1.0, 2.45); prev = a1; });
  wallRect('left', prev, 5.5, 1.0, 2.45);

  // ventanas: vidrio exterior sobreexpuesto + marcos
  // afuera: foto 360 real (fondo HDR sobreexpuesto) + vidrio con polvo y huellas que brillan con el sol
  scene.background = EXT; scene.backgroundIntensity = 2.2; scene.backgroundRotation.set(0, EXT_ROT, 0);
  const smudge = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = rand(0, w), y = rand(h * .3, h), r = rand(20, 90);
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,250,240,${rand(.05, .16)})`); gr.addColorStop(1, 'rgba(255,250,240,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.strokeStyle = 'rgba(255,250,240,.07)'; g.lineWidth = 3;
    for (let i = 0; i < 14; i++) { const x = rand(0, w); g.beginPath(); g.moveTo(x, rand(0, h * .4)); g.bezierCurveTo(x + rand(-8, 8), h * .5, x + rand(-10, 10), h * .7, x + rand(-12, 12), h); g.stroke(); }
    const gb = g.createLinearGradient(0, h * .8, 0, h); gb.addColorStop(0, 'rgba(255,245,225,0)'); gb.addColorStop(1, 'rgba(255,245,225,.18)'); g.fillStyle = gb; g.fillRect(0, 0, w, h);
  }, { srgb: false });
  const glassMat = new THREE.MeshBasicMaterial({ map: smudge, color: new THREE.Color(1.4, 1.3, 1.15), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  LUCES.glass = glassMat;
  for (const [a0, a1] of wins) {
    const zc = -(a0 + a1) / 2, wz = a1 - a0;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(wz, 1.45), glassMat);
    glass.position.set(ROOM.x0 - .03, 1.725, zc); glass.rotation.y = Math.PI / 2; glass.renderOrder = 2; scene.add(glass);
    // marco perimetral + parteluces
    box(.08, .05, wz, M.frame, ROOM.x0 + .02, 1.0, zc); box(.08, .05, wz, M.frame, ROOM.x0 + .02, 2.45, zc);
    box(.08, 1.45, .05, M.frame, ROOM.x0 + .02, 1.725, zc - wz / 2); box(.08, 1.45, .05, M.frame, ROOM.x0 + .02, 1.725, zc + wz / 2);
    box(.05, 1.45, .035, M.frame, ROOM.x0 + .02, 1.725, zc);
    box(.05, .03, wz, M.frame, ROOM.x0 + .02, 2.05, zc);
    box(.22, .03, wz + .1, M.white, ROOM.x0 + .1, .985, zc); // alféizar
  }

  // pizarra (frontal)
  const boardTex = canvasTex(2048, 640, (g, w, h) => {
    g.fillStyle = '#25332c'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 70, 'rgba(210,220,210,A)', 260, .07);
    for (let i = 0; i < 26; i++) { // borrones
      g.strokeStyle = `rgba(220,225,215,${rand(.02, .06)})`; g.lineWidth = rand(30, 70); g.lineCap = 'round';
      const x = rand(0, w), y = rand(0, h); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rand(-200, 200), y + rand(-80, 80), x + rand(-300, 300), y + rand(-40, 40)); g.stroke();
    }
    g.fillStyle = 'rgba(240,240,232,.88)'; g.strokeStyle = 'rgba(240,240,232,.85)';
    g.font = '500 112px Caveat, cursive'; g.fillText('Fotosíntesis', 120, 150);
    g.lineWidth = 4; g.beginPath(); g.moveTo(120, 172); g.lineTo(700, 166); g.stroke();
    g.font = '500 84px Caveat, cursive';
    g.fillText('6CO₂ + 6H₂O + luz  →  C₆H₁₂O₆ + 6O₂', 140, 300);
    g.fillText('• Ocurre en los cloroplastos', 140, 420);
    g.fillText('• La planta libera  ______', 140, 525);
    g.font = '500 60px Caveat, cursive'; g.fillText('Viernes 21 de noviembre', 1480, 90);
    g.lineWidth = 5; g.beginPath(); // hoja
    g.ellipse(1680, 380, 150, 80, -.5, 0, Math.PI * 2); g.moveTo(1560, 460); g.lineTo(1810, 300);
    for (let i = 0; i < 4; i++) { g.moveTo(1600 + i * 55, 435 - i * 35); g.lineTo(1620 + i * 55, 380 - i * 35); }
    g.stroke();
    g.globalCompositeOperation = 'destination-out'; speckle(g, w, h, 30000, ['#000'], 1, 2.5, .5);
    g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#25332c'; g.fillRect(0, 0, w, h);
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), new THREE.MeshStandardMaterial({ map: boardTex, roughness: .9 }));
  board.position.set(-.3, 1.6, ROOM.z0 + .03); board.receiveShadow = true; scene.add(board);
  box(4.36, .06, .05, M.doorWood, -.3, 2.27, ROOM.z0 + .03); box(4.36, .06, .05, M.doorWood, -.3, .93, ROOM.z0 + .03);
  box(.06, 1.38, .05, M.doorWood, -2.45, 1.6, ROOM.z0 + .03); box(.06, 1.38, .05, M.doorWood, 1.85, 1.6, ROOM.z0 + .03);
  box(4.2, .03, .09, M.doorWood, -.3, .93, ROOM.z0 + .07);
  for (let i = 0; i < 4; i++) box(.07, .012, .012, M.white, rand(-2, 1.4), .953, ROOM.z0 + .07);

  // reloj de pared
  clock.canvas = document.createElement('canvas'); clock.canvas.width = clock.canvas.height = 256;
  clock.tex = new THREE.CanvasTexture(clock.canvas); clock.tex.colorSpace = THREE.SRGBColorSpace;
  const cm = new THREE.Mesh(new THREE.CircleGeometry(.17, 40), new THREE.MeshStandardMaterial({ map: clock.tex, roughness: .4 }));
  cm.position.set(2.75, 2.45, ROOM.z0 + .03); scene.add(cm);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.172, .014, 8, 40), M.metal); rim.position.copy(cm.position); scene.add(rim);
  drawClock(new Date());

  // escritorio docente
  const td = new THREE.Group(); td.position.set(2.0, 0, -4.45); scene.add(td);
  box(1.3, .04, .65, M.wood, 0, .76, 0, td); box(1.24, .5, .02, M.doorWood, 0, .5, .3, td);
  box(.03, .74, .6, M.doorWood, -.63, .37, 0, td); box(.03, .74, .6, M.doorWood, .63, .37, 0, td);
  box(.3, .06, .22, new THREE.MeshStandardMaterial({ color: 0x3c5a7a, roughness: .7 }), -.3, .81, 0, td);
  box(.28, .05, .2, new THREE.MeshStandardMaterial({ color: 0x8a3b2f, roughness: .7 }), -.28, .865, .02, td);
  cyl(.04, .1, new THREE.MeshStandardMaterial({ color: 0xece6da, roughness: .3 }), .35, .83, -.05, td);
  blob(2.0, -4.45, 1.8, 1.1, .5);

  // puerta (derecha)
  box(.05, 2.1, .96, M.doorWood, ROOM.x1 - .03, 1.05, -4.25);
  box(.06, .5, .2, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 1.2, 1.15) }), ROOM.x1 - .04, 1.62, -4.25);
  box(.08, .04, .12, M.metal, ROOM.x1 - .07, 1.0, -3.9);
  box(.1, 2.2, .06, M.frame, ROOM.x1 - .03, 1.1, -4.76); box(.1, 2.2, .06, M.frame, ROOM.x1 - .03, 1.1, -3.74); box(.1, .06, 1.08, M.frame, ROOM.x1 - .03, 2.18, -4.25);

  // afiches (pared derecha y fondo)
  poster('right', -1.6, 1.75, 1.1, .8, (g, w, h) => {
    g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b23a2a'; g.fillRect(0, 0, w, 90);
    g.fillStyle = '#fff'; g.font = '900 48px Fraunces, serif'; g.fillText('NORMAS DE CONVIVENCIA', 30, 64);
    g.fillStyle = '#2b2b2b'; g.font = '500 30px "IBM Plex Mono", monospace';
    ['1. Respetamos el turno', '2. Escuchamos a todos', '3. Levantamos la mano', '4. Nadie se burla de nadie'].forEach((s, i) => g.fillText(s, 40, 160 + i * 64));
  });
  poster('right', 1.2, 1.7, .95, .7, (g, w, h) => {
    g.fillStyle = '#eef0f2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f2f4a'; g.font = '900 40px Fraunces, serif'; g.fillText('TABLA PERIÓDICA', 24, 52);
    const cols = ['#e8a87c', '#85cdca', '#e27d60', '#c38d9e', '#41b3a3', '#f2d388'];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 18; c++) {
      if (r === 0 && c > 0 && c < 17) continue; if ((r === 1 || r === 2) && c > 1 && c < 12) continue;
      g.fillStyle = cols[(c + r) % 6]; g.fillRect(20 + c * 31, 80 + r * 38, 28, 34);
    }
  });
  poster('back', 1.5, 1.8, 1.2, .85, (g, w, h) => {
    g.fillStyle = '#c9a66b'; g.fillRect(0, 0, w, h); speckle(g, w, h, 6000, ['#9c7a45', '#e0c08a'], 1, 3, .8);
    const ps = [['#fff', 40, 40, 200, 150], ['#f6e58d', 280, 60, 170, 140], ['#dff9fb', 480, 30, 200, 170], ['#fff', 120, 230, 220, 160], ['#ffbe76', 400, 250, 180, 140]];
    for (const [c, x, y, pw, ph] of ps) { g.fillStyle = c; g.fillRect(x, y, pw, ph); g.fillStyle = 'rgba(0,0,0,.25)';
      for (let i = 0; i < 6; i++) g.fillRect(x + 14, y + 22 + i * 18, pw - 28 - rand(0, 60), 4); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(x + pw / 2, y + 8, 6, 0, 7); g.fill(); }
  });

  // fluorescentes
  TUBES.length = 0;
  for (const z of [-3.4, -0.6, 2.0]) TUBES.push(M.tube.clone());
  for (const x of [-1.6, 1.6]) [-3.4, -0.6, 2.0].forEach((z, i) => {
    box(1.25, .05, .22, M.white, x, ROOM.h - .03, z, scene, false);
    box(1.18, .025, .05, TUBES[i], x, ROOM.h - .065, z - .05, scene, false);
    box(1.18, .025, .05, TUBES[i], x, ROOM.h - .065, z + .05, scene, false);
  });
}

function poster(face, a, y, w, h, draw) {
  const t = canvasTex(Math.round(w * 600), Math.round(h * 600), draw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .85 }));
  if (face === 'right') { m.position.set(ROOM.x1 - .015, y, a); m.rotation.y = -Math.PI / 2; }
  if (face === 'back') { m.position.set(a, y, ROOM.z1 - .015); m.rotation.y = Math.PI; }
  m.receiveShadow = true; scene.add(m);
}

const clock = { canvas: null, tex: null, last: -1 };
function drawClock(d) {
  const g = clock.canvas.getContext('2d'), c = 128;
  g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#222';
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 112 : 100;
    g.save(); g.translate(c, c); g.rotate(a); g.fillRect(-(i % 5 ? 1 : 3), -118, i % 5 ? 2 : 6, 118 - r0 + 6); g.restore();
  }
  const hand = (a, len, wd, col) => { g.save(); g.translate(c, c); g.rotate(a); g.fillStyle = col; g.fillRect(-wd / 2, -len, wd, len + 14); g.restore(); };
  const s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
  hand(h / 12 * Math.PI * 2, 58, 8, '#1a1a1a'); hand(m / 60 * Math.PI * 2, 88, 5, '#1a1a1a'); hand(s / 60 * Math.PI * 2, 96, 2, '#b3261e');
  g.fillStyle = '#b3261e'; g.beginPath(); g.arc(c, c, 6, 0, 7); g.fill();
  clock.tex.needsUpdate = true;
}

/* ---------------- carpetas ---------------- */
const SMALL = {
  pencil: [0xe8b923, 0x2b6cb0, 0xc0392b].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .5 })),
  eraser: new THREE.MeshStandardMaterial({ color: 0xf1ece4, roughness: .9 }),
  nb: [0x2f4f8f, 0xa33b3b, 0x3f7f5f, 0xe8e2d4].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .8 })),
};
// tablero con canto redondeado + canto de PVC oscuro; UV 0..1 sobre todo el tablero
const DESK_W = .62, DESK_D = .46;
const deskTopGeo = (() => {
  const w = DESK_W / 2 - .004, d = DESK_D / 2 - .004, r = .025, sh = new THREE.Shape();
  sh.moveTo(-w + r, -d); sh.lineTo(w - r, -d); sh.quadraticCurveTo(w, -d, w, -d + r); sh.lineTo(w, d - r); sh.quadraticCurveTo(w, d, w - r, d);
  sh.lineTo(-w + r, d); sh.quadraticCurveTo(-w, d, -w, d - r); sh.lineTo(-w, -d + r); sh.quadraticCurveTo(-w, -d, -w + r, -d);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .016, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 2, curveSegments: 5 });
  g.rotateX(-Math.PI / 2); g.translate(0, -.008, 0);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + DESK_W / 2) / DESK_W, (-pos.getZ(i) + DESK_D / 2) / DESK_D);
  return g;
})();
const deskNor = TX.ply.nor?.clone() ?? null;
const deskRough = TX.ply.rough?.clone() ?? null;
for (const map of [deskNor, deskRough]) {
  if (map) map.repeat.set(DESK_W, DESK_D);
}
const GRAFF = ['J + M', 'aburrido', '2°B', 'yo estuve aquí', 'ODIO MATE', 'Kevin', 'Sofi ♥', 'auxilio', '¿ya es recreo?', 'xd', 'no copien', 'te amo C.', '13/08', 'zzz'];
function deskTopTex(mine) {
  const W = mine ? 1024 : 512, H = Math.round(W * DESK_D / DESK_W), k = W / 512;
  return canvasTex(W, H, (g, w, h) => {
    const img = T.plywood_diff.image, sw = img.width * DESK_W, sh = img.height * DESK_D;
    g.drawImage(img, rand(0, img.width - sw), rand(0, img.height - sh), sw, sh, 0, 0, w, h);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#fff1dc'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    // barniz gastado donde apoyan los brazos (borde cercano = abajo del lienzo) y suciedad en bordes
    let gr = g.createLinearGradient(0, h, 0, h * .5); gr.addColorStop(0, 'rgba(70,45,25,.28)'); gr.addColorStop(1, 'rgba(70,45,25,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    gr = g.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, w * .62); gr.addColorStop(0, 'rgba(40,25,10,0)'); gr.addColorStop(1, 'rgba(40,25,10,.26)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (const ex of [w * .25, w * .75]) { gr = g.createRadialGradient(ex, h * .9, 0, ex, h * .9, w * .2); gr.addColorStop(0, 'rgba(255,240,215,.13)'); gr.addColorStop(1, 'rgba(255,240,215,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    // rayones finos (claros = madera expuesta, oscuros = mugre en el surco)
    for (let i = 0; i < 140; i++) {
      const x = rand(0, w), y = rand(0, h), L = rand(8, 70) * k, a = rand(-.5, .5) + (Math.random() < .3 ? Math.PI / 2 : 0);
      g.strokeStyle = Math.random() < .65 ? `rgba(255,242,215,${rand(.18, .5)})` : `rgba(45,28,14,${rand(.12, .3)})`;
      g.lineWidth = rand(.5, 1.4) * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    }
    // aros de botella / tinta
    for (let i = 0; i < (Math.random() * 2 | 0) + 1; i++) {
      const x = rand(w * .15, w * .85), y = rand(h * .15, h * .7), r = rand(18, 28) * k;
      g.strokeStyle = `rgba(80,50,25,${rand(.12, .22)})`; g.lineWidth = rand(2, 4) * k; g.beginPath(); g.arc(x, y, r, rand(0, 1), rand(4.5, 6.3)); g.stroke();
    }
    if (Math.random() < .6) { g.fillStyle = 'rgba(25,35,90,.28)'; g.beginPath(); g.ellipse(rand(w * .1, w * .9), rand(h * .1, h * .9), rand(6, 16) * k, rand(4, 10) * k, rand(0, 3), 0, 7); g.fill(); }
    // corrector
    if (Math.random() < .5) { g.fillStyle = 'rgba(245,242,235,.85)'; const x = rand(w * .1, w * .8), y = rand(h * .1, h * .8);
      for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(x + j * 9 * k, y + rand(-3, 3) * k, rand(6, 11) * k, rand(3, 6) * k, rand(0, 3), 0, 7); g.fill(); } }
    // grafiti con lapicero y letras grabadas con compás
    const n = mine ? 6 : (Math.random() * 3 | 0) + 2;
    for (let i = 0; i < n; i++) {
      const txt = GRAFF[(Math.random() * GRAFF.length) | 0];
      g.save(); g.translate(rand(w * .12, w * .78), rand(h * .15, h * .85)); g.rotate(rand(-.5, .5));
      if (Math.random() < .35) {
        g.font = `600 ${rand(30, 44) * k}px "IBM Plex Mono"`;
        g.lineWidth = 3 * k; g.strokeStyle = 'rgba(40,22,10,.75)'; g.strokeText(txt.toUpperCase(), 1.2 * k, 1.2 * k);
        g.lineWidth = 1.6 * k; g.strokeStyle = 'rgba(255,240,210,.8)'; g.strokeText(txt.toUpperCase(), 0, 0);
      } else {
        g.font = `500 ${rand(36, 56) * k}px Caveat`; g.fillStyle = Math.random() < .7 ? 'rgba(22,36,125,.85)' : 'rgba(20,20,20,.75)'; g.fillText(txt, 0, 0);
      }
      g.restore();
    }
    // gato / tres en raya / garabato
    if (Math.random() < .5 || mine) {
      const x = rand(w * .55, w * .85), y = rand(h * .15, h * .4), c = 13 * k;
      g.strokeStyle = 'rgba(40,40,40,.45)'; g.lineWidth = 1.3 * k; g.beginPath();
      for (const q of [1, 2]) { g.moveTo(x + q * c, y); g.lineTo(x + q * c, y + 3 * c); g.moveTo(x, y + q * c); g.lineTo(x + 3 * c, y + q * c); } g.stroke();
      g.font = `500 ${14 * k}px Caveat`; g.fillStyle = 'rgba(40,40,40,.5)';
      for (let j = 0; j < 5; j++) g.fillText(j % 2 ? 'o' : 'x', x + ((Math.random() * 3) | 0) * c + 3 * k, y + ((Math.random() * 3) | 0) * c + 11 * k);
    }
    if (mine) { // el lugar de Laura: casi nada propio, salvo una palabra a lápiz, muy tenue
      g.save(); g.translate(w * .2, h * .72); g.rotate(-.06); g.font = `500 ${22 * k}px Caveat`; g.fillStyle = 'rgba(70,70,70,.32)'; g.fillText('respira', 0, 0); g.restore();
    }
  });
}
function deskTop(mine) {
  return [new THREE.MeshStandardMaterial({ map: deskTopTex(mine), normalMap: deskNor, normalScale: new THREE.Vector2(.6, .6), roughnessMap: deskRough, roughness: .9 }), M.deskEdge];
}
function desk(x, z, { bag = false, notebook = true, rotY = 0, chair = true, mine = false } = {}) {
  const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = rotY + rand(-.04, .04); scene.add(d);
  const top = new THREE.Mesh(deskTopGeo, deskTop(mine)); top.position.set(0, .74, -.1); top.castShadow = top.receiveShadow = true; d.add(top);
  // útiles sueltos
  if (Math.random() < .55) { const pc = cyl(.0045, .17, SMALL.pencil[(Math.random() * 3) | 0], rand(-.2, .2), .759, rand(-.25, .05), d); pc.rotation.order = 'YXZ'; pc.rotation.set(Math.PI / 2, rand(0, Math.PI), 0); }
  if (Math.random() < .35) { const er = box(.045, .012, .022, SMALL.eraser, rand(-.22, .22), .76, rand(-.25, 0), d); er.rotation.y = rand(0, 3); }
  for (const [lx, lz] of [[-.27, -.3], [.27, -.3], [-.27, .1], [.27, .1]]) cyl(.012, .73, M.deskMetal, lx, .365, lz, d);
  box(.56, .012, .34, M.deskMetal, 0, .6, -.12, d);
  box(.56, .012, .012, M.deskMetal, 0, .2, -.3, d);
  if (chair) {
  box(.38, .022, .38, M.chairWood, 0, .45, .32, d);
  const back = box(.38, .2, .02, M.chairWood, 0, .74, .5, d); back.rotation.x = -.08;
  for (const [lx, lz] of [[-.17, .15], [.17, .15], [-.17, .48], [.17, .48]]) cyl(.011, .45, M.deskMetal, lx, .225, lz, d);
  cyl(.011, .38, M.deskMetal, -.17, .64, .5, d); cyl(.011, .38, M.deskMetal, .17, .64, .5, d);
  }
  if (notebook) {
    const nb = box(.21, .012, .29, SMALL.nb[(Math.random() * 4) | 0], rand(-.12, .12), .758, rand(-.16, -.05), d);
    nb.rotation.y = rand(-.4, .4);
  }
  if (bag) {
    const col = [0x2d3b55, 0x5a2e2e, 0x2f4a3a, 0x3a3a3a, 0x6b5a3a][(Math.random() * 5) | 0];
    const bm = new THREE.Mesh(new THREE.CapsuleGeometry(.14, .16, 6, 12), new THREE.MeshStandardMaterial({ color: col, roughness: .85 }));
    bm.scale.set(1.1, 1, .6); bm.position.set(rand(-.25, .25) > 0 ? .3 : -.3, .2, .38); bm.rotation.z = rand(-.3, .3);
    bm.castShadow = true; d.add(bm);
  }
  blob(x, z + .05, 1.0, 1.25, .5);
  return d;
}

/* ---------------- alumnos en video (recorte por croma) ---------------- */
const keyVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const keyFrag = `
  uniform sampler2D map; uniform float flip, exposure, fade, keyLo, keyRange, ext;
  varying vec2 vUv;
  void main(){
    // ext > 0: la parte de abajo del plano prolonga la última fila del video hasta el piso
    float vy = ext > 0.0 ? max((vUv.y - ext) / (1.0 - ext), 0.004) : vUv.y;
    vec2 uv = vec2(flip > 0.5 ? 1.0 - vUv.x : vUv.x, vy);
    vec3 c = texture2D(map, uv).rgb;
    float spill = c.g - max(c.r, c.b);
    float a = clamp(1.0 - (spill - keyLo) / keyRange, 0.0, 1.0);
    c.g = min(c.g, max(c.r, c.b) + 0.012);
    a *= (ext > 0.0 ? 1.0 : smoothstep(0.0, 0.04, vUv.y)) * smoothstep(0.0, 0.015, uv.x) * smoothstep(1.0, 0.985, uv.x) * smoothstep(1.0, 0.985, vUv.y);
    if (a < 0.03) discard;
    float shade = ext > 0.0 ? mix(0.45, 1.0, smoothstep(0.0, ext, vUv.y)) : 1.0;
    vec3 lin = pow(c, vec3(2.2)) * exposure * shade;
    gl_FragColor = vec4(lin, a * fade);
  }`;

function makeVideo(src, preload = 'none') {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = preload; v.crossOrigin = 'anonymous'; v.src = src;
  return v;
}

function showWhenVideoIsReady(group, texture) {
  const video = texture.image;
  function show() {
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    texture.needsUpdate = true;
    group.visible = true;
    video.removeEventListener('loadeddata', show);
    video.removeEventListener('playing', show);
  }
  group.visible = false;
  video.addEventListener('loadeddata', show);
  video.addEventListener('playing', show);
  show();
}

class Student {
  // w/h: tamaño real del cuadro en metros; bottom: altura del borde inferior; u: posición horizontal del asiento en el cuadro
  constructor({ x, z, flip = false, idle, turn, exposure = 1, w = 1.016, h = 1.444, bottom = -.013, u = .5, key = [.047, .063], extendToFloor = false }) {
    this.pos = new THREE.Vector3(x, 0, z);
    this.idle = makeVideo(idle); this.idle.loop = true;
    this.turnV = makeVideo(turn);
    this.idleTex = new THREE.VideoTexture(this.idle);
    this.turnTex = new THREE.VideoTexture(this.turnV);
    for (const t of [this.idleTex, this.turnTex]) { t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; }
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: this.idleTex }, flip: { value: flip ? 1 : 0 }, exposure: { value: exposure }, fade: { value: 1 }, keyLo: { value: key[0] }, keyRange: { value: key[1] }, ext: { value: 0 } },
      vertexShader: keyVert, fragmentShader: keyFrag, transparent: true, depthWrite: true,
    });
    this.group = new THREE.Group(); this.group.position.copy(this.pos); scene.add(this.group);
    const s = flip ? -1 : 1;
    let ph = h, pb = bottom;
    if (extendToFloor && bottom > 0) { ph = h + bottom; pb = 0; this.mat.uniforms.ext.value = bottom / ph; }
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, ph), this.mat);
    plane.position.set(s * (0.5 - u) * w, pb + ph / 2, 0);
    this.group.add(plane);
    showWhenVideoIsReady(this.group, this.idleTex);
    blob(x, z - .15, .9, 1.1, .55);
    this.turned = false;
  }
  start(animated) {
    if (animated) {
      this.idle.play().catch(() => {});
    } else {
      // VideoTexture muestra el primer cuadro disponible sin mantener el video en reproducción.
      this.idle.preload = 'auto';
    }
  }
  turn() {
    if (this.turned) return; this.turned = true;
    const v = this.turnV; v.currentTime = 0;
    const swap = () => {
      this.mat.uniforms.map.value = this.turnTex;
      this.group.visible = true;
      this.idle.pause();
    };
    v.play().then(() => {
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(swap); else setTimeout(swap, 40);
    }).catch(() => {});
  }
  face(cam) { // billboard cilíndrico
    this.group.rotation.y = Math.atan2(cam.x - this.pos.x, cam.z - this.pos.z);
  }
}

/* ---------------- profesora (video de IA con su propia voz) ---------------- */
const TEACHER = new THREE.Vector3(-0.25, 1.6, -4.25);
class Teacher {
  constructor() {
    const names = ['a', 'idle', 'b', 'stare', 'end'];
    this.v = {}; this.tex = {};
    for (const n of names) {
      const suffix = n === 'b' ? teacherVideoSuffix : '';
      const v = n === 'a' ? firstTeacherVideo : makeVideo(`media/prof_${n}${suffix}.mp4`);
      if (n === 'idle' || n === 'stare') v.loop = true; else v.muted = false;
      const t = new THREE.VideoTexture(v); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
      this.v[n] = v; this.tex[n] = t;
    }
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: this.tex.a }, flip: { value: 0 }, exposure: { value: 1.02 }, fade: { value: 1 }, keyLo: { value: .045 }, keyRange: { value: .06 }, ext: { value: 0 } },
      vertexShader: keyVert, fragmentShader: keyFrag, transparent: true, depthWrite: true,
    });
    const W = 1.006, H = 1.81, U = .505;
    this.group = new THREE.Group(); this.group.position.set(TEACHER.x, 0, TEACHER.z); scene.add(this.group);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), this.mat);
    plane.position.set((0.5 - U) * W, H / 2 - .055, 0); this.group.add(plane);
    showWhenVideoIsReady(this.group, this.tex.a);
    blob(TEACHER.x, TEACHER.z + .05, .9, .6, .6);
    this.cur = 'a';
    this.showId = 0;
  }
  connectAudio() {
    this.gain = ctx.createGain(); this.gain.gain.value = 1.15;
    const pn = panner(TEACHER, 2.2); this.gain.connect(pn); pn.connect(voiceLP);
    // envio de eco (para "Laura." y el final que se traba)
    this.send = ctx.createGain(); this.send.gain.value = 0; pn.connect(this.send);
    const dl = ctx.createDelay(1); dl.delayTime.value = .29; const fb = ctx.createGain(); fb.gain.value = .55;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    this.send.connect(dl); dl.connect(lp).connect(fb).connect(dl); lp.connect(master); this.send.connect(reverb);
    for (const n of ['a', 'b', 'end']) ctx.createMediaElementSource(this.v[n]).connect(this.gain);
  }
  show(n) {
    const v = this.v[n];
    const showId = ++this.showId;
    const swap = () => {
      if (showId !== this.showId) return;
      this.mat.uniforms.map.value = this.tex[n];
      this.group.visible = v.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
      for (const k in this.v) if (k !== n) this.v[k].pause();
      this.cur = n;
    };
    if (v.currentTime !== 0) v.currentTime = 0;
    return v.play().then(() => { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(swap); else setTimeout(swap, 40); }).catch(swap);
  }
  play(n) { return new Promise(r => { this.v[n].addEventListener('ended', r, { once: true }); this.show(n); }); }
  get time() { return this.v[this.cur].currentTime; }
  face(cam) { this.group.rotation.y = Math.atan2(cam.x - TEACHER.x, cam.z - TEACHER.z); }
}

/* ---------------- luces + ambiente ---------------- */
const LUCES = { level: 1, target: 1 };
function buildLights() {
  const sun = new THREE.DirectionalLight(0xffdfb3, 5.5);
  sun.position.set(-9.5, 5.6, 0.6); sun.target.position.set(0, 0, -1.2);
  sun.castShadow = true; sun.shadow.mapSize.set(LOW ? 512 : 2048, LOW ? 512 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 26 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xf2eee6, 0x8a7862, 2.0); scene.add(hemi);
  const points = [];
  for (const z of [-3.4, -0.6, 2.0]) {
    const p = new THREE.SpotLight(0xf1f4ff, 3.6, 0, 1.45, 1, 2); p.position.set(0, 2.8, z); p.target.position.set(0, 0, z); scene.add(p, p.target); points.push(p);
  }
  Object.assign(LUCES, { sun, hemi, points, flick: points.map(() => ({ seq: [] })), base: { sun: sun.intensity, hemi: hemi.intensity, point: points[0].intensity } });
  return sun;
}

function buildBeams(sun) {
  // haces de luz de las ventanas hacia el piso (aditivos, muy suaves)
  const dir = new THREE.Vector3().subVectors(sun.target.position, sun.position).normalize();
  const mat = new THREE.ShaderMaterial({
    uniforms: { op: { value: .085 }, time: { value: 0 } },
    vertexShader: `attribute float fadeA; varying float vF; varying vec3 vW; void main(){ vF = fadeA; vW = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float op, time; varying float vF; varying vec3 vW;
      void main(){
        // rayos: bandas a lo largo de z y de la altura de origen (sombra de ramas), con leve respiración
        float h = vW.y + vW.x * 0.58;
        float n = 0.5 + 0.5 * sin(vW.z * 11.0 + sin(vW.z * 2.3 + time * 0.21) * 2.4);
        n *= 0.55 + 0.45 * sin(h * 7.0 + sin(vW.z * 4.1) * 1.6 + time * 0.13);
        float k = mix(0.35, 1.6, n * n);
        gl_FragColor = vec4(vec3(1.0,0.86,0.62) * op * vF * k, 1.0);
      }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  LUCES.beam = mat;
  const proj = p => { const t = p.y / -dir.y; return p.clone().addScaledVector(dir, t * .82); };
  for (const [z0, z1] of [[-4.6, -2.9], [-1.9, -0.2], [0.8, 2.5]]) {
    const c = [new THREE.Vector3(-4, 1.0, z0), new THREE.Vector3(-4, 1.0, z1), new THREE.Vector3(-4, 2.45, z1), new THREE.Vector3(-4, 2.45, z0)];
    const f = c.map(proj);
    const pos = [], fa = [];
    for (let i = 0; i < 4; i++) {
      const a = c[i], b = c[(i + 1) % 4], fb = f[(i + 1) % 4], fa_ = f[i];
      pos.push(...a.toArray(), ...b.toArray(), ...fb.toArray(), ...a.toArray(), ...fb.toArray(), ...fa_.toArray());
      fa.push(1, 1, .15, 1, .15, .15);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('fadeA', new THREE.Float32BufferAttribute(fa, 1));
    scene.add(new THREE.Mesh(g, mat));
  }
  // polvo
  const N = 500, p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { p[i * 3] = rand(-3.8, 0); p[i * 3 + 1] = rand(.4, 2.6); p[i * 3 + 2] = rand(-5, 2.8); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const dot = canvasTex(32, 32, (g, w) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }, { srgb: false });
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: .012, map: dot, color: new THREE.Color(1.1, 1, .85), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(dust);
  return dust;
}

/* ---------------- construir escena ---------------- */
const fontsReady = Promise.allSettled([
  document.fonts.load('500 80px Caveat'),
  document.fonts.load('900 40px Fraunces'),
  document.fonts.load('500 30px "IBM Plex Mono"'),
]);
buildRoom();
const sun = buildLights();
const dust = buildBeams(sun);

const COLS = [-2.7, -0.95, 0.95, 2.7], ROWS = [-3.3, -1.9, -0.5, 0.9];
const STUDENT_SLOTS = [
  // todos de espaldas; el orden es el orden en que giran.
  // w/h/bottom/u medidos de cada video (alto real sentado: ~1.30 / 1.25 / 1.38 / 1.15 m)
  { x: 0.95, z: -0.5, idle: 'media/alumno1_idle_lo.mp4', turn: 'media/alumno1_gira_lo.mp4' },                                         // chico, adelante derecha
  { x: -0.95, z: -0.5, idle: 'media/alumna2_idle_lo.mp4', turn: 'media/alumna2_gira_lo.mp4', w: .966, h: 1.373, bottom: -.022, u: .486 }, // chica cola de caballo, adelante izquierda
  { x: 2.7, z: -3.3, idle: 'media/alumno5_idle_lo.mp4', turn: 'media/alumno5_gira_lo.mp4', w: 1.054, h: 1.498, bottom: 0, u: .497 },      // chico grande, derecha lejos
  { x: 0.95, z: -3.3, idle: 'media/alumna7_idle_lo.mp4', turn: 'media/alumna7_gira_lo.mp4', w: .992, h: 1.409, bottom: -.017, u: .517 },   // chica de lentes, adelante derecha (junto a la profe)
  { x: -0.95, z: -3.3, idle: 'media/alumno6_idle_lo.mp4', turn: 'media/alumno6_gira_lo.mp4', w: .912, h: 1.295, bottom: -.018, u: .47, flip: true, exposure: .95 }, // chico de lentes 2, EN ESPEJO para girar bien desde la izquierda
  { x: -2.7, z: -3.3, idle: 'media/alumno3_idle_lo.mp4', turn: 'media/alumno3_gira_lo.mp4', w: 1.003, h: 1.426, bottom: -.03, u: .501 },  // chico de lentes, izquierda lejos
];
const occupied = new Set(STUDENT_SLOTS.map(s => `${s.x},${s.z}`));
for (const z of ROWS) for (const x of COLS) if (!occupied.has(`${x},${z}`)) desk(x, z, { notebook: Math.random() < .75 });
// carpeta de Laura (la tuya) + cuaderno con apuntes
const myDesk = desk(0, 1.95, { notebook: false, chair: false, mine: true });
mergeStatic();
// En este punto solo el polvo cambia de posición. Las demás matrices del aula quedan fijas.
scene.updateMatrixWorld(true);
scene.traverse(object => {
  if (object !== scene && object !== dust) {
    object.matrixAutoUpdate = false;
    object.matrixWorldAutoUpdate = false;
  }
});
function mergeStatic() {
  scene.updateMatrixWorld(true);
  const groups = new Map(), victims = [];
  scene.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.isShaderMaterial) return;
    const g = o.geometry; if (!g.attributes.position || !g.attributes.normal || !g.attributes.uv) return;
    const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${o.renderOrder}`;
    if (!groups.has(key)) groups.set(key, []); groups.get(key).push(o);
  });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const vertexCount = list.reduce((n, o) => n + o.geometry.attributes.position.count, 0);
    const indexCount = list.reduce((n, o) => n + (o.geometry.index?.count ?? o.geometry.attributes.position.count), 0);
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const indices = vertexCount <= 65535 ? new Uint16Array(indexCount) : new Uint32Array(indexCount);
    let vertexOffset = 0, indexOffset = 0;
    for (const o of list) {
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      const count = g.attributes.position.count;
      positions.set(g.attributes.position.array, vertexOffset * 3);
      normals.set(g.attributes.normal.array, vertexOffset * 3);
      uvs.set(g.attributes.uv.array, vertexOffset * 2);
      const sourceIndices = g.index?.array;
      const countIndices = sourceIndices?.length ?? count;
      for (let i = 0; i < countIndices; i++) {
        indices[indexOffset++] = vertexOffset + (sourceIndices ? sourceIndices[i] : i);
      }
      vertexOffset += count;
      g.dispose();
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    mg.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    mg.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    mg.setIndex(new THREE.BufferAttribute(indices, 1));
    mg.computeBoundingSphere();
    const m = new THREE.Mesh(mg, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.renderOrder = list[0].renderOrder;
    m.matrixAutoUpdate = false; scene.add(m);
    victims.push(...list);
  }
  for (const o of victims) o.parent.remove(o);
}
await fontsReady;
const HOJA = (() => {
  const W = 1024, H = 1400, scale = LOW ? .5 : 1;
  const c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale;
  const g = c.getContext('2d');
  g.scale(scale, scale);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = ANISO;
  const lines = ['Tarea — Fotosíntesis', 'La fotosíntesis es el proceso', 'por el que las plantas usan', 'la luz del sol para fabricar', 'su alimento (glucosa) y', 'liberan oxígeno.'];
  const font = '500 74px Caveat, cursive';
  // cada letra con su posición y su "gota"
  g.font = font;
  // Una sola rasterización por carácter, con margen para el estiramiento del trazo.
  const glyphRects = new Map();
  const glyphScale = 2 * scale;
  for (const ch of new Set(lines.join(''))) {
    if (!ch.trim()) continue;
    const m = g.measureText(ch);
    const left = Math.floor(-m.actualBoundingBoxLeft) - 2;
    const top = Math.floor(-m.actualBoundingBoxAscent) - 2;
    const width = Math.ceil(m.actualBoundingBoxRight) - left + 2;
    const height = Math.ceil(m.actualBoundingBoxDescent) - top + 2;
    glyphRects.set(ch, { left, top, width, height });
  }
  const atlas = document.createElement('canvas');
  const columns = 8;
  const rects = [...glyphRects.values()];
  const cellW = Math.max(...rects.map(r => r.width));
  const cellH = Math.max(...rects.map(r => r.height));
  atlas.width = columns * cellW * glyphScale;
  atlas.height = Math.ceil(rects.length / columns) * cellH * glyphScale;
  const ink = atlas.getContext('2d');
  ink.scale(glyphScale, glyphScale);
  ink.font = font;
  ink.fillStyle = '#26324d';
  let slot = 0;
  for (const [ch, r] of glyphRects) {
    const x = (slot % columns) * cellW, y = Math.floor(slot / columns) * cellH;
    r.sx = x * glyphScale;
    r.sy = y * glyphScale;
    ink.fillText(ch, x - r.left, y - r.top);
    slot++;
  }
  const glyphs = [];
  lines.forEach((ln, li) => {
    let x = 120; const y = 190 + li * 132;
    for (const ch of ln) {
      const rect = glyphRects.get(ch);
      const sp = rand(.4, 1.6), delay = rand(0, .45), len = rand(60, 340);
      if (rect) glyphs.push({ ch, rect, x, y, sp, delay, len });
      x += g.measureText(ch).width;
    }
  });
  const FRASES = ['qué vergüenza', 'todos te miran', '¿no sabes leer?', 'se te nota', 'tonta', 'habla más fuerte', 'se están riendo', '¿qué clase de estudiante eres?', 'no sirves', 'estás roja', 'van a hablar de ti'];
  const voces = FRASES.map((f, i) => {
    const x = rand(70, 520), y = rand(170, 1300), rot = rand(-.22, .22), size = rand(62, 110);
    return { x, y, rot, at: .32 + i * .07, wob: rand(0, 6), ...paintVoice(f, size) };
  });
  function paintVoice(text, size) {
    const voiceFont = `700 ${size}px Caveat, cursive`;
    ink.font = voiceFont;
    const m = ink.measureText(text);
    const padding = 18 / scale;
    const left = Math.floor(-m.actualBoundingBoxLeft - padding);
    const top = Math.floor(-m.actualBoundingBoxAscent - padding);
    const width = Math.ceil(m.actualBoundingBoxRight + padding) - left;
    const height = Math.ceil(m.actualBoundingBoxDescent + padding) - top;
    function paint(color, softened) {
      const bitmap = document.createElement('canvas');
      bitmap.width = Math.ceil(width * scale);
      bitmap.height = Math.ceil(height * scale);
      const ctx2d = bitmap.getContext('2d');
      ctx2d.scale(scale, scale);
      ctx2d.font = voiceFont;
      ctx2d.fillStyle = color;
      if (softened) ctx2d.filter = 'blur(6px)';
      ctx2d.fillText(text, -left, -top);
      return bitmap;
    }
    return { left, top, width, height, sharp: paint('#5a120c', false), soft: paint('#3a1712', true) };
  }
  function base() {
    g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(80,120,190,.35)'; g.lineWidth = 2;
    for (let y = 120; y < H; y += 66) { g.beginPath(); g.moveTo(0, y + 22); g.lineTo(W, y + 22); g.stroke(); }
    g.strokeStyle = 'rgba(200,60,60,.45)'; g.beginPath(); g.moveTo(96, 0); g.lineTo(96, H); g.stroke();
  }
  function draw(melt = 0, t = 0) {
    base();
    g.font = font; g.textBaseline = 'alphabetic'; g.fillStyle = '#26324d';
    for (const q of glyphs) {
      if (!melt) { g.fillText(q.ch, q.x, q.y); continue; }
      const m = clamp((melt - q.delay) / (1 - q.delay), 0, 1);
      const drop = m * m * q.len * q.sp;
      // chorreo: copias cada vez más tenues hacia abajo
      if (m > 0) {
        const steps = 5;
        for (let i = steps - 1; i >= 1; i--) {
          g.globalAlpha = (1 - i / steps) * .35 * (1 - m * .4);
          stamp(q.rect, q.x, q.y + drop * i / steps, 1 - m * .15, 1 + m * .9 * i / steps);
        }
      }
      g.globalAlpha = 1 - m * .75;
      stamp(q.rect, q.x + Math.sin(t * 3 + q.x) * m * 4, q.y + drop, 1 - m * .2, 1 + m * .6);
    }
    g.globalAlpha = 1;
    // las voces aparecen desde la tinta derretida
    for (const v of voces) {
      const k = clamp((melt - v.at) / .18, 0, 1); if (!k) continue;
      g.save(); g.translate(v.x + Math.sin(t * 7 + v.wob) * 2.5, v.y + Math.cos(t * 6 + v.wob) * 2.5); g.rotate(v.rot);
      if (k < 1) {
        g.globalAlpha = k * (1 - k) * .92;
        g.drawImage(v.soft, v.left, v.top, v.width, v.height);
      }
      g.globalAlpha = k * k * .92;
      g.drawImage(v.sharp, v.left, v.top, v.width, v.height);
      g.restore();
    }
    g.globalAlpha = 1;
    tex.needsUpdate = true;
  }
  function stamp(r, x, y, sx, sy) {
    g.drawImage(atlas, r.sx, r.sy, r.width * glyphScale, r.height * glyphScale,
      x + r.left * sx, y + r.top * sy, r.width * sx, r.height * sy);
  }
  draw(0);
  return { tex, draw, melt: 0, meltT: 0 };
})();
const notes = new THREE.Mesh(new THREE.PlaneGeometry(.3, .41), new THREE.MeshStandardMaterial({ map: HOJA.tex, roughness: .9, emissive: 0xffffff, emissiveMap: HOJA.tex, emissiveIntensity: 0 }));
notes.rotation.x = -Math.PI / 2; notes.rotation.z = .12; notes.position.set(-.04, .755, 1.86); notes.receiveShadow = true; scene.add(notes);
const NOTES_DESK = notes.position.clone(), NOTES_Q = notes.quaternion.clone();
const notesHand = new THREE.Vector3();
const notesRotation = new THREE.Euler(-.62, 0, 0);
const notesTarget = new THREE.Quaternion();
const pencil = cyl(.004, .17, new THREE.MeshStandardMaterial({ color: 0xe0a92e, roughness: .5 }),   .16, .76, 1.84); pencil.rotation.set(Math.PI / 2, 0, .6);

const teacher = new Teacher();
const students = STUDENT_SLOTS.map(s => new Student({ ...s, x: s.x, z: s.z + .2 }));

// mapa de entorno a partir de la propia aula (reflejos en piso y metal)
if (!LOW) {
  const pm = new THREE.PMREMGenerator(renderer);
  const envRT = pm.fromScene(scene, 0.04, 0.1, 40, { position: new THREE.Vector3(0, 1.4, -1) });
  pm.dispose();
  scene.environment = envRT.texture; scene.environmentIntensity = .9;
}

// El sol y todos los objetos que proyectan su sombra permanecen en su sitio.
renderer.shadowMap.needsUpdate = true;
canvas.addEventListener('webglcontextrestored', () => { renderer.shadowMap.needsUpdate = true; });

/* ---------------- cámara / control ---------------- */
const P = { x: 0, z: 2.32, eye: 1.18, vx: 0, yaw: 0, pitch: -.07, yawT: 0, pitchT: -.07, fov0: 58, dolly: 0, moveDist: 0 };
const keys = { l: false, r: false };
let padDir = 0;
addEventListener('keydown', e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = true;
  if (e.code === 'Space') { e.preventDefault(); answerDown(); }
});
addEventListener('keyup', e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = false;
  if (e.code === 'Space') answerUp();
});
let touchLook = null;
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    const nx = e.clientX / innerWidth * 2 - 1, ny = e.clientY / innerHeight * 2 - 1;
    P.yawT = -nx * .85; P.pitchT = -.07 - clamp(ny, -1, .45) * .32; // poco margen para mirar abajo
  } else if (touchLook) {
    P.yawT = clamp(touchLook.yaw - (e.clientX - touchLook.x) * .004, -1, 1);
    P.pitchT = clamp(touchLook.pitch - (e.clientY - touchLook.y) * .004, -.22, .3);
  }
});
canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') touchLook = { x: e.clientX, y: e.clientY, yaw: P.yawT, pitch: P.pitchT }; });
addEventListener('pointerup', () => { touchLook = null; });
document.querySelectorAll('#pads button').forEach(b => {
  b.addEventListener('pointerdown', e => { e.stopPropagation(); padDir = +b.dataset.dir; });
  b.addEventListener('pointerup', () => { padDir = 0; }); b.addEventListener('pointerleave', () => { padDir = 0; });
});

/* ---------------- audio ---------------- */
const A = {};
const CLASSROOM_FILES = ['laura_lee', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];
const BULLY_FILES = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8'];
const CLOSING_FILES = ['n1', 'n2', 'n3', 'n4', 'n5'];
let closingAudio;
let ctx, master, ambLP, voiceLP, reverb, reverbIn, bodyBus;
const buffers = {};

async function loadAudio(name) {
  try {
    const response = await fetch(`media/${name}.mp3`, { signal: AbortSignal.timeout?.(20000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    buffers[name] = await ctx.decodeAudioData(await response.arrayBuffer());
  } catch (error) {
    console.warn(`No se pudo cargar ${name}`, error);
  }
}
function makeImpulse(sec = 2.3, decay = 2.8) {
  const len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
  return b;
}
function noiseBuffer(sec, brown = false) {
  const len = ctx.sampleRate * sec, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
  return b;
}
function initAudio() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master = ctx.createGain(); master.gain.value = .9; master.connect(comp).connect(ctx.destination);
  reverb = ctx.createConvolver(); reverb.buffer = makeImpulse(); reverbIn = ctx.createGain(); reverbIn.gain.value = .35;
  reverbIn.connect(reverb).connect(master);
  ambLP = ctx.createBiquadFilter(); ambLP.type = 'lowpass'; ambLP.frequency.value = 16000; ambLP.connect(master);
  voiceLP = ctx.createBiquadFilter(); voiceLP.type = 'lowpass'; voiceLP.frequency.value = 16000; voiceLP.connect(master); voiceLP.connect(reverbIn);
  bodyBus = ctx.createGain(); bodyBus.connect(master);
  A.noise = noiseBuffer(2); A.brown = noiseBuffer(6, true);
}
function panner(pos, ref = 1.2) {
  const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = .8;
  p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; return p;
}
function play(name, { pos = TEACHER, gain = 1, dest = voiceLP, rate = 1, when = 0 } = {}) {
  const s = ctx.createBufferSource(); s.buffer = buffers[name]; s.playbackRate.value = rate;
  const g = ctx.createGain(); g.gain.value = gain;
  s.connect(g); if (pos) g.connect(panner(pos)).connect(dest); else g.connect(dest);
  s.start(ctx.currentTime + when);
  return new Promise(r => { s.onended = r; });
}
const listenerDirection = new THREE.Vector3();
function updateListener() {
  if (!ctx) return;
  const L = ctx.listener, f = camera.getWorldDirection(listenerDirection);
  if (L.positionX) {
    L.positionX.value = camera.position.x; L.positionY.value = camera.position.y; L.positionZ.value = camera.position.z;
    L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
  } else { L.setPosition(camera.position.x, camera.position.y, camera.position.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
}

// ambiente: zumbido de sala, fluorescente, lápices, reloj
let pencilsOn = false, tinnitus, tinnGain, tickGain;
function startAmbient() {
  const room = ctx.createBufferSource(); room.buffer = A.brown; room.loop = true;
  const rg = ctx.createGain(); rg.gain.value = .22; const rl = ctx.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 500;
  room.connect(rl).connect(rg).connect(ambLP); room.start();
  const hum = ctx.createOscillator(); hum.frequency.value = 120; const hg = ctx.createGain(); hg.gain.value = .006; hum.connect(hg).connect(ambLP); hum.start();
  const street = ctx.createBufferSource(); street.buffer = A.brown; street.loop = true; street.playbackRate.value = .6;
  const sg = ctx.createGain(); sg.gain.value = .12; street.connect(sg).connect(panner(new THREE.Vector3(-6, 1.5, -1), 2)).connect(ambLP); street.start();
  tickGain = ctx.createGain(); tickGain.gain.value = .25; tickGain.connect(panner(new THREE.Vector3(2.75, 2.45, -5.4), 1.5)).connect(master);
  tinnitus = ctx.createOscillator(); tinnitus.frequency.value = 5300; const t2 = ctx.createOscillator(); t2.frequency.value = 5307;
  tinnGain = ctx.createGain(); tinnGain.gain.value = 0; tinnitus.connect(tinnGain); t2.connect(tinnGain); tinnGain.connect(bodyBus); tinnitus.start(); t2.start();
  pencilsOn = true; schedulePencil();
}
function schedulePencil() {
  if (!pencilsOn) return;
  const st = students[(Math.random() * students.length) | 0];
  const pos = Math.random() < .5 ? st.pos.clone().setY(.8) : new THREE.Vector3(COLS[(Math.random() * 4) | 0], .8, ROWS[(Math.random() * 4) | 0]);
  const n = 2 + ((Math.random() * 5) | 0);
  for (let i = 0; i < n; i++) {
    const s = ctx.createBufferSource(); s.buffer = A.noise; s.playbackRate.value = rand(.8, 1.3);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rand(2500, 4800); bp.Q.value = 1.2;
    const g = ctx.createGain(), t = ctx.currentTime + i * rand(.09, .16), d = rand(.05, .12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(rand(.06, .13), t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(bp).connect(g).connect(panner(pos, .8)).connect(ambLP); s.start(t, rand(0, 1.5), d + .02);
  }
  setTimeout(schedulePencil, rand(250, 1700));
}
function tick() {
  if (!ctx || !tickGain) return;
  const s = ctx.createBufferSource(); s.buffer = A.noise; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 6;
  const g = ctx.createGain(), t = ctx.currentTime; g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.001, t + .03);
  s.connect(bp).connect(g).connect(tickGain); s.start(t, Math.random(), .04);
}

// corazón
const heart = { on: false, next: 0, beats: [] };
function scheduleHeart() {
  if (!heart.on) return;
  const bpm = 74 + S.anx * 78;
  while (heart.next < ctx.currentTime + .15) {
    for (const [off, amp] of [[0, 1], [.26 - S.anx * .08, .6]]) {
      const t = heart.next + off, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(34, t + .14);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp * (.25 + S.anx * .95), t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .22);
      o.connect(g).connect(bodyBus); o.start(t); o.stop(t + .25);
    }
    heart.beats.push(heart.next);
    heart.next += 60 / bpm;
  }
  if (heart.beats.length > 8) heart.beats.shift();
}
function beatPulse() {
  if (!ctx || !heart.on) return 0;
  let p = 0; for (const b of heart.beats) { const d = ctx.currentTime - b; if (d >= 0) p = Math.max(p, Math.exp(-d * 9)); }
  return p;
}

// el nombre: la voz real se dispara con eco y un golpe grave
function callName() {
  const t = ctx.currentTime;
  teacher.gain.gain.setValueAtTime(1.15, t); teacher.gain.gain.linearRampToValueAtTime(2.4, t + .05); teacher.gain.gain.setTargetAtTime(1.3, t + .7, .4);
  teacher.send.gain.setValueAtTime(1.5, t); teacher.send.gain.setTargetAtTime(0, t + .8, .35);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(28, t + .9);
  g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.2); o.connect(g).connect(bodyBus); o.start(t); o.stop(t + 1.3);
}
function chairScrape() {
  const s = ctx.createBufferSource(); s.buffer = A.noise; s.playbackRate.value = .5;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 3;
  const g = ctx.createGain(), t = ctx.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .05); g.gain.linearRampToValueAtTime(.3, t + .35); g.gain.exponentialRampToValueAtTime(.001, t + .6);
  s.connect(bp).connect(g).connect(master); s.start(t, 0, .7);
}

// chasquido / zumbido del fluorescente que falla
function flickClick(i) {
  if (!ctx || !A.noise) return;
  const t = ctx.currentTime, z = [-3.4, -0.6, 2.0][i];
  const s = ctx.createBufferSource(); s.buffer = A.noise;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 2;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
  for (let j = 0; j < 4; j++) { g.gain.setValueAtTime(.18, t + j * .07); g.gain.setValueAtTime(0, t + j * .07 + .015); }
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 100; const og = ctx.createGain();
  og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(.035, t + .02); og.gain.exponentialRampToValueAtTime(.0005, t + .45);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
  const pn = panner(new THREE.Vector3(0, 2.9, z), 1.5);
  s.connect(bp).connect(g).connect(pn); o.connect(lp).connect(og).connect(pn); pn.connect(master);
  s.start(t, rand(0, 1), .4); o.start(t); o.stop(t + .5);
}

// susurros espaciales
let whisperRate = 0;
function whisperLoop() {
  if (!whisperRate) return;
  const names = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];
  const n = names[(Math.random() * names.length) | 0];
  if (!buffers[n]) { setTimeout(whisperLoop, whisperRate); return; }
  const st = students[(Math.random() * students.length) | 0];
  const pos = Math.random() < .55 ? st.pos.clone().setY(1.15) : new THREE.Vector3(rand(-3.5, 3.5), 1.1, rand(-4, 3));
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 150;
  const s = ctx.createBufferSource(); s.buffer = buffers[n]; s.playbackRate.value = rand(.92, 1.06);
  const g = ctx.createGain(); g.gain.value = rand(.75, 1.05);
  const pn = panner(pos, .9); s.connect(hp).connect(g).connect(pn); pn.connect(master); const wr = ctx.createGain(); wr.gain.value = .15; pn.connect(wr).connect(reverbIn); // claros aunque el mundo se apague
  s.start();
  setTimeout(whisperLoop, rand(.6, 1.4) * whisperRate);
}

// burlas de los compañeros (frases cortas, cada una desde un alumno distinto)
let burlaGain = 0, burlaLast = '';
function burlaLoop() {
  if (!burlaGain) return;
  let n; do n = 'b' + (1 + ((Math.random() * 8) | 0)); while (n === burlaLast); burlaLast = n;
  if (!buffers[n]) { setTimeout(burlaLoop, 500); return; }
  const st = students[(Math.random() * students.length) | 0];
  const s = ctx.createBufferSource(); s.buffer = buffers[n]; s.playbackRate.value = rand(.96, 1.04);
  const g = ctx.createGain(); g.gain.value = burlaGain * rand(.8, 1.1);
  const pn = panner(st.pos.clone().setY(1.15), 1); s.connect(g).connect(pn); pn.connect(master);
  const wr = ctx.createGain(); wr.gain.value = .2; pn.connect(wr).connect(reverbIn);
  s.start();
  setTimeout(burlaLoop, (buffers[n].duration * rand(.55, 1.1) + rand(.1, .9)) * 1000);
}

// voz de Laura: limpia y cercana (sin efectos), con un poco de sala
function trembleChain() {
  const inG = ctx.createGain(); inG.gain.value = .95;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120;
  const room = ctx.createGain(); room.gain.value = .25;
  inG.connect(hp).connect(master); hp.connect(room).connect(reverbIn);
  return { input: inG, stop: () => {} };
}
let micStream = null;
function releaseMic() {
  micStream?.getTracks().forEach(track => track.stop());
  micStream = null;
}
addEventListener('pagehide', releaseMic);

/* ---------------- estado + UI ---------------- */
const S = { anx: 0, anxT: 0, flash: 0, black: 1, blackT: 1, started: false, t0: 0, tName: 0 };
const cap = $('#caption');
let capTimer;
function caption(who, text, ms = 3500, loud = false) {
  cap.innerHTML = `<span class="who">${who}</span>${text}`; cap.classList.toggle('loud', loud); cap.classList.add('on');
  clearTimeout(capTimer); capTimer = setTimeout(() => cap.classList.remove('on'), ms);
}
function thought(text, strong = false) {
  const d = document.createElement('div'); d.className = 'thought' + (strong ? ' strong' : ''); d.textContent = text;
  d.style.top = `${rand(30, 42)}%`; $('#thoughts').append(d); setTimeout(() => d.remove(), 4300);
}
function storm(n) {
  const words = ['me están mirando', 'se me nota', 'estoy roja', 'qué vergüenza', 'no puedo', 'di algo', 'van a reírse', 'tonta', 'me tiembla la voz', 'que se acabe'];
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div'); d.className = 'storm'; d.textContent = words[(Math.random() * words.length) | 0];
    const big = Math.random() < .25;
    Object.assign(d.style, { left: `${rand(2, 80)}%`, top: `${rand(4, 90)}%`, fontSize: `${big ? rand(40, 80) : rand(14, 30)}px`, fontWeight: big ? 900 : 200, filter: `blur(${rand(0, 3.5)}px)` });
    d.style.setProperty('--d', `${rand(.8, 2.4)}s`); d.style.setProperty('--r', `${rand(-6, 6)}deg`);
    d.style.setProperty('--dx', `${rand(-30, 30)}px`); d.style.setProperty('--dy', `${rand(-20, 20)}px`); d.style.setProperty('--o', rand(.25, .8).toFixed(2));
    $('#thoughts').append(d);
  }
}
function lauraText(text, dur) {
  const el = $('#laura'); el.innerHTML = '';
  const spans = [...text].map(ch => { const s = document.createElement('span'); s.textContent = ch === ' ' ? ' ' : ch;
    s.style.setProperty('--tx', `${rand(-2.5, 2.5)}px`); s.style.setProperty('--ty', `${rand(-2.5, 2.5)}px`); s.style.animationDelay = `${rand(0, .09)}s`; el.append(s); return s; });
  spans.forEach((s, i) => setTimeout(() => s.classList.add('v'), i / spans.length * dur * .85));
  setTimeout(() => { el.style.transition = 'opacity .8s'; el.style.opacity = 0; setTimeout(() => { el.innerHTML = ''; el.style.opacity = 1; }, 900); }, dur + 700);
}

// responder
let answerResolve = null, answerHeld = false, micChain = null, micSrc = null;
function answerDown() {
  if (!answerResolve || answerHeld) return; answerHeld = true;
  if (micStream) {
    micChain = trembleChain(); micSrc = ctx.createMediaStreamSource(micStream); micSrc.connect(micChain.input);
    $('#answerBtn').textContent = 'Hablando… (suelta al terminar)';
    setTimeout(() => answerHeld && answerUp(), 7000);
  } else { const r = answerResolve; answerResolve = null; r('tts'); }
}
function answerUp() {
  if (!answerHeld) return; answerHeld = false;
  if (micChain) { micSrc.disconnect(); setTimeout(() => micChain.stop(), 400); micChain = null; const r = answerResolve; answerResolve = null; r && r('mic'); }
}
$('#answerBtn').addEventListener('pointerdown', e => { e.preventDefault(); answerDown(); });
$('#answerBtn').addEventListener('pointerup', answerUp);
const waitAnswer = ms => new Promise(r => { answerResolve = r; setTimeout(() => { if (answerResolve === r && !answerHeld) { answerResolve = null; r(null); } }, ms); });

/* ---------------- guion ---------------- */
function setAnx(v) { S.anxT = v; }
function cues(list) { // dispara eventos segun el tiempo del video de la profesora
  const done = new Set();
  return new Promise(res => {
    const iv = setInterval(() => {
      const t = teacher.cur === 'b' ? teacher.time : 0;
      list.forEach((c, i) => { if (!done.has(i) && t >= c[0]) { done.add(i); c[1](); } });
      if (done.size === list.length) { clearInterval(iv); res(); }
    }, 30);
  });
}
const stand = { t: 0, on: false };
async function run() {
  S.started = true; S.t0 = performance.now(); S.blackT = 0;
  teacher.v.b.preload = 'auto';
  teacher.v.idle.preload = 'auto';
  students.forEach((student, i) => student.start(!LOW || i < 2));
  CLASSROOM_FILES.forEach(loadAudio);
  startAmbient();
  $('#hint').classList.add('on'); $('#pads').classList.add('on');
  await wait(300);
  caption('Profesora', 'Por favor, abran sus cuadernos, vamos a revisar la tarea de ayer.', 4200);
  setTimeout(() => { thought('La tarea… sí la hice.'); setAnx(.06); }, 2600);
  await teacher.play('a');
  teacher.show('idle');
  teacher.v.stare.preload = 'auto';
  teacher.v.end.preload = 'auto';
  students.forEach(student => { student.turnV.preload = 'auto'; });
  BULLY_FILES.forEach(loadAudio);
  const openingNarration = loadAudio(CLOSING_FILES[0]);
  setTimeout(() => { thought('Que no me pida leer a mí.'); setAnx(.12); }, 400);
  await wait(2600);
  $('#hint').classList.remove('on');
  setAnx(.16);

  // --- "Laura." y todo lo que sigue va pegado a su voz ---
  const bDone = teacher.play('b');
  await cues([
    [0.08, () => {
      pencilsOn = false; S.tName = performance.now();
      callName(); S.flash = .55; setAnx(.5);
      caption('Profesora', 'LAURA.', 2600, true);
      heart.on = true; heart.next = ctx.currentTime + .3;
      students.forEach((st, i) => setTimeout(() => st.turn(), 160 + i * 380));
      S.dollyStart = performance.now();
    }],
    [1.7, () => thought('Todos me están mirando.', true)],
    [3.65, () => { caption('Profesora', 'Laura, te estoy hablando.', 2400); setAnx(.62); whisperRate = 1600; whisperLoop(); }],
    [5.8, () => { caption('Profesora', '¿Vas a leer tu tarea en voz alta frente a todos tus…', 2800); setAnx(.7); }],
    [7.2, () => thought('No puedo. No puedo.')],
    [8.35, () => { caption('Profesora', 'Laura, ¿acaso no escuchas? ¿Qué clase de estudiante eres?', 4300, true); setAnx(.8); whisperRate = 1100; }],
    [10.6, () => thought('Di algo. Di algo. Di algo.', true)],
  ]);
  await bDone;
  teacher.show('stare');
  const epi = $('#epi');
  epi.preload = 'auto';
  epi.src = LOW ? 'media/epilogo_crescendo_lo.mp4' : 'media/epilogo_crescendo.mp4';
  closingAudio = [openingNarration, ...CLOSING_FILES.slice(1).map(loadAudio)];

  // --- pararse y leer ---
  $('#answerBtn').textContent = 'Ponerte de pie y leer';
  $('#answer').classList.add('on');
  const how = await waitAnswer(4500) || 'tts';
  releaseMic();
  $('#answer').classList.remove('on');
  chairScrape(); stand.on = true; stand.t = performance.now();
  await wait(1300);
  setAnx(.86);
  if (how === 'tts' && buffers.laura_lee) {
    const ch = trembleChain();
    const s = ctx.createBufferSource(); s.buffer = buffers.laura_lee; s.connect(ch.input); s.start();
    // audio real de Laura (10 s): su lectura con voces que se le cruzan
    setTimeout(() => { HOJA.t0 = performance.now(); HOJA.meltT = 1; }, 2500);
    lauraText('La… fotosíntesis… es el…', 3100);
    setTimeout(() => thought('Laura, no puedes.'), 3200);
    setTimeout(() => { thought('Te miran todos.', true); burlaGain = .55; burlaLoop(); }, 4100);
    setTimeout(() => lauraText('La planta…', 700), 5900);
    setTimeout(() => thought('Todos te observan.', true), 6550);
    setTimeout(() => { storm(6); }, 7450);
    setTimeout(() => lauraText('Logra… reuti…', 1000), 9050);
    await new Promise(r => { s.onended = r; }); ch.stop();
  } else { HOJA.t0 = performance.now(); HOJA.meltT = 1; await wait(400); }

  // --- la profesora empieza a hablar… y se traba en bucle ---
  setAnx(1); whisperRate = 650; burlaGain = 1; storm(10);
  const lauraEco = (() => {
    const src = ctx.createBufferSource(); src.buffer = buffers.laura_lee ?? ctx.createBuffer(1, 1, ctx.sampleRate); src.loop = true;
    const dry = ctx.createGain(); dry.gain.value = .55;
    const dl = ctx.createDelay(2); dl.delayTime.value = .37; const fb = ctx.createGain(); fb.gain.value = .3;
    const fbLP = ctx.createBiquadFilter(); fbLP.type = 'lowpass'; fbLP.frequency.value = 3200;
    const ecoG = ctx.createGain(); ecoG.gain.value = .3; const rev = ctx.createGain(); rev.gain.value = .6;
    src.connect(dry).connect(master);
    src.connect(dl); dl.connect(fbLP).connect(fb).connect(dl); dl.connect(ecoG).connect(master);
    src.connect(rev).connect(reverbIn); dl.connect(reverbIn);
    src.start();
    return { src, dry, fb, ecoG, rev, step(i) { const t = ctx.currentTime; // la voz se aleja y se vuelve eco
      dry.gain.setTargetAtTime(Math.max(.12, .55 - i * .07), t, .4); fb.gain.setTargetAtTime(Math.min(.72, .3 + i * .07), t, .4);
      ecoG.gain.setTargetAtTime(.3 + i * .1, t, .4); rev.gain.setTargetAtTime(.6 + i * .25, t, .4);
      src.playbackRate.setTargetAtTime(1 - i * .012, t, .5); },
      stop() { const t = ctx.currentTime; [dry, ecoG, rev].forEach(g => g.gain.setTargetAtTime(0, t, .05)); fb.gain.setTargetAtTime(0, t, .3); src.stop(t + .4); } };
  })();
  for (let i = 0; i < 7; i++) {
    lauraEco.step(i);
    teacher.send.gain.setTargetAtTime(.4 + i * .22, ctx.currentTime, .1);
    teacher.gain.gain.setTargetAtTime(1.2 + i * .15, ctx.currentTime, .1);
    await teacher.play('end');
    if (i === 3) storm(14);
  }
  await wait(500);
  lauraEco.stop();

  const secs = Math.round((performance.now() - S.tName) / 1000);
  whisperRate = 0; burlaGain = 0; heart.on = false;
  $('#thoughts').innerHTML = ''; cap.classList.remove('on'); $('#pads').classList.remove('on'); $('#laura').innerHTML = '';
  await playEpilogue(epi);
  await cierre(secs, epi);
}

async function playEpilogue(epi) {
  const blackout = $('#blackout');
  const fadeSeconds = .1;
  const revealSeconds = .14;
  function stopClassroom() {
    blackout.style.opacity = 1;
    cancelAnimationFrame(frameRequest);
    canvas.style.visibility = 'hidden';
    for (const v of Object.values(teacher.v)) v.pause();
    for (const student of students) {
      student.idle.pause();
      student.turnV.pause();
    }
  }
  try {
    const start = epi.play().catch(error => {
      if (error.name !== 'NotAllowedError') throw error;
      epi.muted = true;
      return epi.play();
    });
    await Promise.race([start, wait(2500).then(() => { throw new Error('El epílogo no arrancó'); })]);
    // La pista ya trae el crescendo. El reloj del video alinea el fundido con el grito.
    const now = ctx.currentTime;
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + fadeSeconds);
    await new Promise(resolve => {
      const deadline = performance.now() + 1400;
      let classroomVisible = true;
      function sync() {
        const t = epi.currentTime;
        if (classroomVisible) {
          blackout.style.opacity = ease(clamp(t / fadeSeconds, 0, 1));
          if (t >= fadeSeconds) {
            stopClassroom();
            classroomVisible = false;
          }
        }
        if (t >= revealSeconds || performance.now() >= deadline) {
          if (classroomVisible) stopClassroom();
          resolve(t >= revealSeconds);
          return;
        }
        requestAnimationFrame(sync);
      }
      sync();
    }).then(reachedReveal => {
      if (!reachedReveal) throw new Error('El epílogo perdió la reproducción');
    });
    epi.classList.add('on');
    await new Promise(resolve => {
      const timeout = setTimeout(resolve, (epi.duration || 7) * 1000 + 1500);
      epi.addEventListener('ended', () => { clearTimeout(timeout); resolve(); }, { once: true });
    });
  } catch {
    epi.pause();
    master.gain.setTargetAtTime(0, ctx.currentTime, .1);
    stopClassroom();
  }
}

/* ---------------- cierre: voz seria + música, y fundido a blanco hacia la guía ---------------- */
const NARRA = [
  'Para quien mira, fueron <em>unos segundos.</em>',
  'Para Laura, duraron <em>toda la clase.</em> Y vuelven cada vez que alguien dice su nombre.',
  'No es timidez. No es flojera. <em>Laura había hecho la tarea.</em>',
  'Es <em>ansiedad social:</em> un miedo intenso a ser observada y juzgada frente a los demás.',
  'Lo que haga un docente en ese momento puede hacerlo <em>más grande… o más pequeño.</em>',
];
function pad() { // acordes lentos (la menor, fa, do, mi menor): oscuros pero cálidos
  const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  const rv = ctx.createConvolver(); rv.buffer = makeImpulse(4.5, 2.2); const wet = ctx.createGain(); wet.gain.value = .9;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 820; lp.Q.value = .4;
  lp.connect(out); lp.connect(wet).connect(rv).connect(out);
  const CH = [[110, 164.81, 261.63, 329.63], [87.31, 130.81, 220, 261.63], [65.41, 130.81, 196, 329.63], [82.41, 123.47, 196, 246.94]];
  const t0 = ctx.currentTime, dur = 6.5;
  for (let k = 0; k < 9; k++) CH[k % 4].forEach((f, j) => {
    const st = t0 + k * dur, v = j ? .05 : .08, g = ctx.createGain();
    g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(v, st + 2.6);
    g.gain.setValueAtTime(v, st + dur - .4); g.gain.linearRampToValueAtTime(0, st + dur + 2.4); g.connect(lp);
    for (const d of [-6, 6]) { const o = ctx.createOscillator(); o.type = j ? 'sawtooth' : 'triangle'; o.frequency.value = f; o.detune.value = d; o.connect(g); o.start(st); o.stop(st + dur + 2.5); }
  });
  out.gain.setTargetAtTime(.5, t0, 1.5);
  return { stop(sec = 1.5) { out.gain.setTargetAtTime(0, ctx.currentTime, sec / 3); } };
}
function say(buffer, duration) {
  if (!buffer) return wait(duration * 1000);
  return new Promise(r => {
    const s = ctx.createBufferSource(); s.buffer = buffer;
    const g = ctx.createGain(); g.gain.value = 1.15; s.connect(g).connect(ctx.destination);
    s.onended = r; s.start(); setTimeout(r, (s.buffer.duration + 1) * 1000);
  });
}
function showLine(el, html, dur) {
  let d = 0; const tmp = document.createElement('div'); tmp.innerHTML = html;
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(w => {
        if (!w) return; if (/^\s+$/.test(w)) { f.append(' '); return; }
        const sp = document.createElement('span'); sp.className = 'w'; sp.style.setProperty('--d', d++); sp.textContent = w; f.append(sp);
      });
      c.replaceWith(f);
    } else walk(c);
  });
  walk(tmp);
  el.classList.remove('show', 'gone'); el.innerHTML = tmp.innerHTML;
  el.style.setProperty('--step', `${Math.min(260, (dur * 1000 * .8) / Math.max(1, d))}ms`); // palabras al ritmo de la voz
  void el.offsetWidth; el.classList.add('show');
}
let leaving = false, endMusic = null;
function toGuide() {
  if (leaving) return; leaving = true;
  $('#white').classList.add('on');
  try { endMusic && endMusic.stop(1.6); } catch {}
  setTimeout(() => {
    try { sessionStorage.setItem('ansiedad-social:return-to-guide', '1'); } catch {}
    location.href = $('#toGuide').href;
  }, 1900);
}
async function cierre(secs, epi) {
  if (ctx.state !== 'running') { try { await ctx.resume(); } catch {} }
  const end = $('#end'); $('#secs').textContent = secs;
  end.classList.add('on'); void end.offsetWidth; end.classList.add('vis');   // el cierre aparece sobre su cara
  setTimeout(() => { epi.classList.remove('on', 'out'); epi.pause(); }, 900);
  const line = $('#endLine'), dots = [...document.querySelectorAll('.end-dots li')];
  for (let i = 0; i < NARRA.length && !leaving; i++) {
    if (!buffers[CLOSING_FILES[i]]) await Promise.race([closingAudio[i], wait(250)]);
    if (leaving) break;
    dots[i].classList.add('on');
    const buffer = buffers[CLOSING_FILES[i]];
    const duration = buffer?.duration ?? 4;
    showLine(line, NARRA[i], duration);
    const speaking = say(buffer, duration);
    if (!endMusic) endMusic = pad();
    await speaking;
    await wait(i === NARRA.length - 1 ? 1800 : 700);
    if (i < NARRA.length - 1) { line.classList.add('gone'); await wait(450); }
  }
  toGuide();
}

/* ---------------- loop ---------------- */
const clk = new THREE.Clock();
let lastSec = -1, lastPreview = -Infinity, lastMelt = -Infinity, bloomN = 0, frameRequest;
// resolución adaptativa: si el equipo no llega a ~45 fps baja la resolución interna, si sobra la sube
const perf = { acc: 0, n: 0 };
function adaptRes(dt) {
  if (dt > .1 || document.hidden) return;   // pestaña en segundo plano o pausa: no cuenta
  perf.acc += dt; perf.n++;
  if (perf.acc < 1.5) return;
  const ms = perf.acc / perf.n * 1000; perf.acc = 0; perf.n = 0;
  let next = PR;
  if (ms > 22) next = Math.max(LOW ? .5 : .6, PR - .15); else if (ms < 13 && PR < PR_MAX) next = Math.min(PR_MAX, PR + .1);
  if (Math.abs(next - PR) > .01) { PR = next; renderer.setPixelRatio(PR); resize(); }
}
function frame(nowMs) {
  frameRequest = requestAnimationFrame(frame);
  if (LOW && !S.started) {
    if (nowMs - lastPreview < 48) return;
    lastPreview = nowMs;
  }
  const dt = Math.min(clk.getDelta(), .05), t = clk.elapsedTime;
  // movimiento lateral
  const dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + padDir;
  P.vx = lerp(P.vx, dir * 1.1 * (S.started ? 1 : 0), Math.min(1, dt * 6));
  P.x = clamp(P.x + P.vx * dt, -1.75, 1.75); P.moveDist += Math.abs(P.vx * dt);
  P.yaw = lerp(P.yaw, P.yawT, Math.min(1, dt * 3.5)); P.pitch = lerp(P.pitch, P.pitchT, Math.min(1, dt * 3.5));
  // ansiedad
  S.anx = lerp(S.anx, S.anxT, Math.min(1, dt * 1.4));
  const a = S.anx;
  // dolly zoom ("el salón se cierra")
  let d = 0; if (S.dollyStart) d = ease(clamp((performance.now() - S.dollyStart) / 3200, 0, 1));
  const focus = 1.85, back = .5 * d;
  const fov = d === 0 ? P.fov0 : THREE.MathUtils.radToDeg(2 * Math.atan(focus * Math.tan(THREE.MathUtils.degToRad(P.fov0 / 2)) / (focus + back)));
  if (fov !== camera.fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  // respiración + temblor
  const br = 1.5 + a * 3.2;
  const bob = Math.sin(t * br) * (.005 + a * .006) + Math.abs(Math.sin(t * 7)) * Math.abs(P.vx) * .012;
  const sh = a * a * .011;
  const shy = (Math.sin(t * 13.1) + Math.sin(t * 23.7) * .6 + Math.sin(t * 41.3) * .3) * sh;
  const shp = (Math.sin(t * 17.3) + Math.sin(t * 29.1) * .5) * sh;
  const st = stand.on ? ease(clamp((performance.now() - stand.t) / 1200, 0, 1)) : 0;
  camera.position.set(P.x, P.eye + st * .34 + bob, P.z + back - st * .1);
  camera.rotation.set(P.pitch + shp + Math.sin(t * br) * .006, P.yaw + shy, Math.sin(t * .7) * .004 + shy * .3);
  students.forEach(s => s.face(camera.position)); teacher.face(camera.position);
  if (st > 0) { // el cuaderno sube a las manos
    camera.updateMatrixWorld();
    notesHand.set(0, -.235, -.4 + Math.sin(t * 9) * .003 * S.anx);
    camera.localToWorld(notesHand);
    notes.position.lerpVectors(NOTES_DESK, notesHand, st);
    notesRotation.z = Math.sin(t * 11) * .012 * S.anx;
    notesTarget.setFromEuler(notesRotation).premultiply(camera.quaternion);
    notes.quaternion.slerpQuaternions(NOTES_Q, notesTarget, st);
    notes.material.emissiveIntensity = st * .75; // la hoja queda iluminada aunque el salón se apague
  }
  if (HOJA.meltT > 0 && nowMs - lastMelt >= (LOW ? 66 : 48)) {
    HOJA.melt = clamp((nowMs - HOJA.t0) / 9000, 0, 1);
    HOJA.draw(HOJA.melt, t);
    lastMelt = nowMs;
  }
  // 1) la ventana se apaga rápido apenas dicen su nombre
  LUCES.level = lerp(LUCES.level, S.tName ? 0 : 1, Math.min(1, dt * (S.tName ? 2.2 : .8)));
  // 2) el resto de la sala se sigue oscureciendo con la ansiedad, como antes
  const R = 1 - S.anx * .88;
  if (LUCES.sun) {
    const L = LUCES.level;
    LUCES.sun.intensity = LUCES.base.sun * L;
    scene.backgroundIntensity = 2.2 * (.015 + .985 * L * L); LUCES.glass.opacity = L; post.uniforms.bloom.value = .55 * (.3 + .7 * L);
    if (LUCES.beam) { LUCES.beam.uniforms.op.value = .085 * L; LUCES.beam.uniforms.time.value = t; }
    LUCES.hemi.intensity = LUCES.base.hemi * (.75 + .25 * R);
    // 3) los fluorescentes fallan: ráfagas de parpadeo por fila (tubo y luz), nunca se apagan del todo
    LUCES.points.forEach((p, i) => {
      const f = LUCES.flick[i];
      const rate = S.tName ? .18 + S.anx * 1.1 : 0;          // ráfagas por segundo por fila
      if (!f.seq.length && Math.random() < dt * rate) {
        let tt = t; const n = 3 + ((Math.random() * 6) | 0);
        for (let j = 0; j < n; j++) { const on = rand(.03, .12), off = rand(.025, .09); f.seq.push([tt, tt + off, rand(.08, .3)]); tt += off + on; }
        flickClick(i);
      }
      while (f.seq.length && f.seq[0][1] < t) f.seq.shift();
      let k = 1;
      if (f.seq.length && f.seq[0][0] <= t) k = f.seq[0][2];
      k *= 1 - .05 * S.anx * (.5 + .5 * Math.sin(t * 100 + i * 2));   // zumbido de 50 Hz apenas visible
      p.intensity = LUCES.base.point * k;
      TUBES[i].color.setRGB(1.6 * k + .05, 1.62 * k + .05, 1.66 * k + .06);
    });
  }
  dust.rotation.y = Math.sin(t * .05) * .02; dust.position.y = Math.sin(t * .2) * .03;
  // reloj real
  const now = new Date(); if (now.getSeconds() !== lastSec) { lastSec = now.getSeconds(); drawClock(now); if (S.started && S.blackT === 0) tick(); }
  // audio
  if (ctx && S.started) {
    scheduleHeart(); updateListener();
    ambLP.frequency.setTargetAtTime(16000 * Math.pow(.035, a), ctx.currentTime, .1);
    voiceLP.frequency.setTargetAtTime(16000 * Math.pow(.13, a), ctx.currentTime, .1);
    tinnGain.gain.setTargetAtTime(Math.pow(a, 3) * .022, ctx.currentTime, .2);
    tickGain.gain.setTargetAtTime(.2 + a * 1.4, ctx.currentTime, .2);
    bodyBus.gain.setTargetAtTime(.6 + a * .9, ctx.currentTime, .2);
  }
  // post
  S.flash = Math.max(0, S.flash - dt * 2.2);
  S.black = lerp(S.black, S.blackT, Math.min(1, dt * (S.blackT ? 30 : .9)));
  post.uniforms.anx.value = a; post.uniforms.beat.value = beatPulse(); post.uniforms.time.value = t;
  post.uniforms.flash.value = S.flash; post.uniforms.black.value = S.started ? S.black : .35;
  if (S.started) adaptRes(dt);
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  // Los pases a pantalla completa escriben todos los píxeles.
  renderer.autoClear = false;
  if (!LOW || bloomN++ % 4 === 0) renderBloom();
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  renderer.autoClear = true;
}
resize();
frameRequest = requestAnimationFrame(frame);

/* ---------------- arranque ---------------- */
const enter = $('#enter'), info = $('#loadinfo');
enter.disabled = false;
enter.textContent = 'Sentarme en su lugar';
info.textContent = '≈ 2 minutos · audífonos recomendados';
enter.addEventListener('click', async () => {
  enter.disabled = true;
  initAudio();
  ctx.resume().catch(() => {});
  teacher.connectAudio();
  if ($('#usemic').checked) {
    try { micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch { micStream = null; }
  }
  $('#intro').classList.add('out');
  run();
}, { once: true });
$('#again').addEventListener('click', () => location.reload());
$('#toGuide').addEventListener('click', e => { e.preventDefault(); toGuide(); });

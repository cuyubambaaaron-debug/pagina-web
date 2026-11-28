// Visor Cerebral 3D Anatómico Real (mallas STL + cristal translúcido para ver núcleos profundos)
import * as THREE from './assets/vendor3d/three.module.js';
import { OrbitControls } from './assets/vendor3d/OrbitControls.js';
import { STLLoader } from './assets/vendor3d/STLLoader.js';

const STRUCTS = [
  'Frontal_Lobe', 'Parietal_Lobe', 'Temporal_Lobe', 'Occipital_Lobe', 'Cerebellum',
  'Amygdaloid_body', 'Hippocampus', 'Hypothalamus', 'Insula', 'Limbic_Lobe',
  'Putamen', 'Thalamus', 'Midbrain', 'Pons', 'Medulla_oblongata'
];
const CORTICAL = new Set(['Frontal_Lobe', 'Parietal_Lobe', 'Temporal_Lobe', 'Occipital_Lobe', 'Cerebellum']);

export const NOMBRES_REGION = {
  Amygdaloid_body: 'Amígdala',
  Hippocampus: 'Hipocampo',
  Insula: 'Ínsula',
  Frontal_Lobe: 'Corteza Prefrontal / Frontal',
  Limbic_Lobe: 'Corteza Cingulada / Lóbulo Límbico',
  Putamen: 'Cuerpo Estriado (Putamen)',
  Thalamus: 'Tálamo',
  Hypothalamus: 'Hipotálamo',
  Parietal_Lobe: 'Lóbulo Parietal',
  Temporal_Lobe: 'Lóbulo Temporal',
  Occipital_Lobe: 'Lóbulo Occipital',
  Cerebellum: 'Cerebelo',
  Midbrain: 'Mesencéfalo',
  Pons: 'Puente troncoencefálico',
  Medulla_oblongata: 'Bulbo raquídeo'
};

let cacheProm = null;

function suavizar(g) {
  const old = g.getAttribute('position');
  const pos = [], idx = [], map = new Map();
  for (let i = 0; i < old.count; i++) {
    const x = old.getX(i), y = old.getY(i), z = old.getZ(i);
    const k = `${Math.round(x * 500)},${Math.round(y * 500)},${Math.round(z * 500)}`;
    let id = map.get(k);
    if (id === undefined) { id = pos.length / 3; map.set(k, id); pos.push(x, y, z); }
    idx.push(id);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setIndex(idx);
  out.computeVertexNormals();
  g.dispose();
  return out;
}

async function cargarGeometrias() {
  if (cacheProm) return cacheProm;
  cacheProm = (async () => {
    const align = await fetch('./assets/cerebro3d/alignment.json').then(r => r.json());
    const loader = new STLLoader();
    const list = await Promise.all(STRUCTS.map(async name => {
      const raw = await loader.loadAsync(`./assets/cerebro3d/${name}.stl`);
      const g = suavizar(raw);
      const zOff = (align[name] && align[name].z) || 0;
      g.translate(0, 0, zOff);
      g.computeBoundingBox();
      return { name, g };
    }));
    const box = new THREE.Box3();
    list.forEach(({ g }) => box.union(g.boundingBox));
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const scale = 3.9 / Math.max(size.x, size.y, size.z);
    list.forEach(({ g }) => {
      g.translate(-center.x, -center.y, -center.z);
      g.scale(scale, scale, scale);
      g.computeBoundingSphere();
    });
    return list;
  })();
  return cacheProm;
}

export class VisorCerebro3D {
  constructor(host, onPick) {
    this.host = host;
    this.onPick = onPick;
    this.meshes = [];
    this.destacadas = new Set();
    this.activa = null;
    this.rayosX = true;
    this.disposed = false;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    this.camera.position.set(4.5, 1.9, 5.4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.6;
    this.controls.maxDistance = 9.5;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.9;

    this.group = new THREE.Group();
    this.group.rotation.x = -Math.PI / 2;
    this.group.rotation.z = 0.35;
    this.scene.add(this.group);

    this.scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.35));
    const dir1 = new THREE.DirectionalLight(0xffffff, 2.0);
    dir1.position.set(5, 6, 6);
    this.scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0x60a5fa, 1.2);
    dir2.position.set(-5, 2, -4);
    this.scene.add(dir2);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.01, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -1.85;
    this.scene.add(halo);

    this.raycaster = new THREE.Raycaster();
    let down = null;
    this.renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    this.renderer.domElement.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const r = this.renderer.domElement.getBoundingClientRect();
      const pt = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.raycaster.setFromCamera(pt, this.camera);
      const hits = this.raycaster.intersectObjects(this.meshes);
      const pref = hits.find(h => this.destacadas.has(h.object.userData.name)) || hits.find(h => h.object.material.opacity > 0.35) || hits[0];
      if (pref && this.onPick) this.onPick(pref.object.userData.name);
    });

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();

    this.ready = this.initMeshes();
    this.renderer.setAnimationLoop(() => {
      if (this.disposed || document.hidden) return;
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    });
  }

  async initMeshes() {
    const geos = await cargarGeometrias();
    if (this.disposed) return;
    for (const { name, g } of geos) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x8fa8c8,
        roughness: 0.35,
        metalness: 0.05,
        transmission: 0,
        transparent: true,
        opacity: 0.85,
        side: THREE.FrontSide
      });
      const m = new THREE.Mesh(g, mat);
      m.userData.name = name;
      this.meshes.push(m);
      this.group.add(m);
    }
    this.pintar();
  }

  resize() {
    const r = this.host.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return;
    this.camera.aspect = r.width / r.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(r.width, r.height);
  }

  configurar(regiones = [], activa = null) {
    this.destacadas = new Set(regiones);
    this.activa = activa || regiones[0] || null;
    this.pintar();
  }

  seleccionar(name) {
    this.activa = name;
    this.pintar();
  }

  toggleRayosX() {
    this.rayosX = !this.rayosX;
    this.pintar();
    return this.rayosX;
  }

  toggleGiro() {
    this.controls.autoRotate = !this.controls.autoRotate;
    return this.controls.autoRotate;
  }

  pintar() {
    for (const m of this.meshes) {
      const n = m.userData.name;
      const esActiva = n === this.activa;
      const esDest = this.destacadas.has(n);
      const esCorteza = CORTICAL.has(n);

      if (esActiva) {
        m.material.color.setHex(0xf59e0b);
        m.material.emissive.setHex(0x92400e);
        m.material.emissiveIntensity = 0.55;
        m.material.opacity = esCorteza && this.rayosX ? 0.62 : 0.98;
        m.material.depthWrite = m.material.opacity > 0.75;
        m.renderOrder = 4;
      } else if (esDest) {
        m.material.color.setHex(0x38bdf8);
        m.material.emissive.setHex(0x0369a1);
        m.material.emissiveIntensity = 0.42;
        m.material.opacity = esCorteza && this.rayosX ? 0.45 : 0.92;
        m.material.depthWrite = m.material.opacity > 0.75;
        m.renderOrder = 3;
      } else if (esCorteza && this.rayosX) {
        m.material.color.setHex(0x93c5fd);
        m.material.emissive.setHex(0x0f172a);
        m.material.emissiveIntensity = 0.1;
        m.material.opacity = 0.14;
        m.material.depthWrite = false;
        m.renderOrder = 1;
      } else {
        m.material.color.setHex(0x64748b);
        m.material.emissive.setHex(0x000000);
        m.material.emissiveIntensity = 0;
        m.material.opacity = this.rayosX ? 0.34 : 0.88;
        m.material.depthWrite = !this.rayosX;
        m.renderOrder = 2;
      }
    }
  }

  destruir() {
    this.disposed = true;
    this.ro.disconnect();
    this.renderer.setAnimationLoop(null);
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

// Civic porch decor for the South Doric Porch of the Odeion of Pericles (406 BCE).
// Grounded in Plutarch, Pericles 13.5-6 (musical contests of the Panathenaia);
// Eleusinian floor bays, carved marble benches, bronze braziers, choregic stelai
// and Attic amphorae are conjectural Classical civic furnishings keeping both
// south doorway thresholds completely unobstructed.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeTempleInlayMesh } from './pebble-mosaic.js';
import { getTempleFlameMaterial, getTempleSmokeMaterial, makeTempleFlameVanes, makeTempleSmokeVanes } from './temple-fire.js';

function makeAmphoraGeo() {
  const pts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.07, 0.11),
    new THREE.Vector2(0.19, 0.34),
    new THREE.Vector2(0.23, 0.56),
    new THREE.Vector2(0.16, 0.74),
    new THREE.Vector2(0.075, 0.82),
    new THREE.Vector2(0.105, 0.94),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function makeBrazierGeo() {
  const pts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.09, 0.18),
    new THREE.Vector2(0.052, 1.06),
    new THREE.Vector2(0.080, 1.22),
    new THREE.Vector2(0.30, 1.38),
    new THREE.Vector2(0.32, 1.44),
    new THREE.Vector2(0.04, 1.40),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function makeAmphoraTex() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#c86a3a';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#1b1410';
  ctx.fillRect(0, 0, 128, 22);
  ctx.fillRect(0, 96, 128, 32);
  ctx.fillStyle = '#d9a44a';
  ctx.fillRect(0, 24, 128, 5);
  ctx.fillRect(0, 88, 128, 5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildOdeionPorchDecor(g, plan) {
  if (!g || !plan) return null;
  const dg = new THREE.Group();
  dg.name = 'Odeion:south-porch-decor';
  dg.userData.basis = 'conjectural-plutarch-pericles-13';
  g.add(dg);

  const { back, bay } = plan;
  const fy = 0.0;

  const marbleMat = new THREE.MeshStandardMaterial({ name: 'Odeion:bench-marble', color: 0xe6dac5, roughness: 0.62, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ name: 'Odeion:gilt-trim', color: 0xd9b04c, roughness: 0.32, metalness: 0.84 });
  const bronzeMat = new THREE.MeshStandardMaterial({ name: 'Odeion:brazier-bronze', color: 0x5c4328, roughness: 0.42, metalness: 0.78 });
  const flameMat = getTempleFlameMaterial();
  const smokeMat = getTempleSmokeMaterial();
  const amphoraMat = new THREE.MeshStandardMaterial({ name: 'Odeion:amphora', map: makeAmphoraTex(), roughness: 0.46, metalness: 0.05 });

  const marbleGeos = [], giltGeos = [], bronzeGeos = [], flameGeos = [], smokeGeos = [], amphoraGeos = [];

  // Three Eleusinian gallery floor bays merged into a single draw call along the South Doric Porch
  if (typeof document !== 'undefined') {
    const bayGeos = [];
    for (const cx of [-15.2, 0.0, 15.2]) {
      const g = new THREE.PlaneGeometry(7.4, 2.8);
      g.rotateX(-Math.PI * 0.5);
      g.translate(cx, fy + 0.008, back + 2.95);
      bayGeos.push(g);
    }
    const mergedBays = mergeGeometries(bayGeos);
    if (mergedBays) {
      const mat = makeTempleInlayMesh({ width: 7.4, depth: 2.8 }).material;
      const bays = new THREE.Mesh(mergedBays, mat);
      bays.name = 'Odeion:floor-bays';
      bays.receiveShadow = true;
      bays.castShadow = false;
      bays.userData.noMerge = true;
      bays.userData.walkable = false;
      dg.add(bays);
    }
  }

  // Six carved Pentelic marble benches clearing both central doors (±bay/2)
  for (const s of [-1, 1]) {
    for (const ox of [10.4, 15.8, 21.2]) {
      const bx = s * ox, bz = back + 0.76;
      marbleGeos.push(new THREE.BoxGeometry(2.65, 0.10, 0.56).translate(bx, fy + 0.47, bz));
      giltGeos.push(new THREE.BoxGeometry(2.69, 0.024, 0.60).translate(bx, fy + 0.43, bz));
      for (const lx of [-1.06, 1.06]) {
        marbleGeos.push(new THREE.BoxGeometry(0.18, 0.42, 0.50).translate(bx + lx, fy + 0.21, bz));
        marbleGeos.push(new THREE.BoxGeometry(0.24, 0.08, 0.58).translate(bx + lx, fy + 0.04, bz));
      }
    }
  }

  // Flanking bronze braziers, inscribed musical-contest stelai & Attic amphorae
  const brGeo = makeBrazierGeo();
  const ampGeo = makeAmphoraGeo();
  const flameGeo = new THREE.ConeGeometry(0.05, 0.16, 7).translate(0, 0.08, 0);

  for (const s of [-1, 1]) {
    const bx = s * (bay - 0.35), bz = back + 1.05;
    bronzeGeos.push(brGeo.clone().translate(bx, fy, bz));
    giltGeos.push(new THREE.TorusGeometry(0.29, 0.022, 6, 14).rotateX(Math.PI * 0.5).translate(bx, fy + 1.44, bz));
    for (const [ox, oz] of [[0, -0.12], [-0.11, 0.08], [0.11, 0.08]]) {
      flameGeos.push(...makeTempleFlameVanes(0.14, 0.28, bx + ox, fy + 1.45, bz + oz));
    }
    smokeGeos.push(...makeTempleSmokeVanes(0.38, 0.95, bx, fy + 1.66, bz));

    const sx = s * 25.8, sz = back + 0.78;
    marbleGeos.push(new THREE.BoxGeometry(0.76, 0.16, 0.38).translate(sx, fy + 0.08, sz));
    marbleGeos.push(new THREE.BoxGeometry(0.56, 1.68, 0.14).translate(sx, fy + 1.00, sz));
    marbleGeos.push(new THREE.BoxGeometry(0.66, 0.14, 0.24).translate(sx, fy + 1.91, sz));
    giltGeos.push(new THREE.SphereGeometry(0.065, 8, 6).translate(sx, fy + 2.02, sz));
    bronzeGeos.push(new THREE.BoxGeometry(0.42, 1.28, 0.025).translate(sx, fy + 1.02, sz + 0.08));

    amphoraGeos.push(ampGeo.clone().translate(s * 24.5, fy, back + 1.25));
    amphoraGeos.push(ampGeo.clone().scale(0.88, 0.88, 0.88).translate(s * 25.1, fy, back + 1.55));
  }

  const addMerged = (name, geos, mat) => {
    if (!geos.length) return;
    const merged = mergeGeometries(geos);
    if (!merged) return;
    const m = new THREE.Mesh(merged, mat);
    m.name = name;
    m.receiveShadow = true;
    m.castShadow = false;
    m.userData.noMerge = true;
    dg.add(m);
  };
  addMerged('Odeion:benches-and-stelai', marbleGeos, marbleMat);
  addMerged('Odeion:gilt-trim', giltGeos, goldMat);
  addMerged('Odeion:braziers', bronzeGeos, bronzeMat);
  addMerged('Odeion:brazier-flames', flameGeos, flameMat);
  addMerged('Odeion:brazier-smoke', smokeGeos, smokeMat);
  addMerged('Odeion:amphorae', amphoraGeos, amphoraMat);

  for (const s of [-1, 1]) {
    const pt = new THREE.PointLight(0xffb45c, 10.0, 14.0, 2);
    pt.position.set(s * (bay - 0.35), fy + 2.3, back + 1.05);
    pt.castShadow = false;
    dg.add(pt);
  }
  return dg;
}

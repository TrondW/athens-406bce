// Classical Athenian civic decor for the Stoa Poikile (Painted Stoa, c. 460 BCE).
// Grounded in Pausanias 1.15.1-4 (four wooden panel paintings: Oinoe, Amazonomachy,
// Sack of Troy, Marathon; captured shields from Skione & Sphakteria).
// Specific bench profiles, Eleusinian floor bays, amphorae, decree stelai and
// bronze braziers are conjectural 5th-c. BCE restorations keeping the central
// portico colonnade walk completely unobstructed.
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
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.22, 0.06),
    new THREE.Vector2(0.08, 0.18),
    new THREE.Vector2(0.048, 0.98),
    new THREE.Vector2(0.075, 1.12),
    new THREE.Vector2(0.28, 1.26),
    new THREE.Vector2(0.30, 1.32),
    new THREE.Vector2(0.04, 1.28),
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

export function buildPoikileDecor(g, W, D, backZ) {
  if (!g) return null;
  const dg = new THREE.Group();
  dg.name = 'Poikile:civic-decor';
  dg.userData.basis = 'conjectural-pausanias-1-15';
  g.add(dg);

  // Interior floor top from src/arch/agora-stoa-terrace.js:155
  const fy = 0.325;

  const marbleMat = new THREE.MeshStandardMaterial({ name: 'Poikile:bench-marble', color: 0xe6dac5, roughness: 0.62, metalness: 0.02 });
  const dadoMat = new THREE.MeshStandardMaterial({ name: 'Poikile:rear-madder-dado', color: 0x6c2c24, roughness: 0.82, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ name: 'Poikile:gilt-trim', color: 0xd9b04c, roughness: 0.32, metalness: 0.84 });
  const bronzeMat = new THREE.MeshStandardMaterial({ name: 'Poikile:brazier-bronze', color: 0x5c4328, roughness: 0.42, metalness: 0.78 });
  const flameMat = getTempleFlameMaterial();
  const smokeMat = getTempleSmokeMaterial();
  const amphoraMat = new THREE.MeshStandardMaterial({ name: 'Poikile:amphora', map: makeAmphoraTex(), roughness: 0.46, metalness: 0.05 });

  const marbleGeos = [], dadoGeos = [], giltGeos = [], bronzeGeos = [], flameGeos = [], smokeGeos = [], amphoraGeos = [];

  // Subtle madder-red lower dado band along rear wall beneath the 4 famous paintings
  dadoGeos.push(new THREE.BoxGeometry(W - 2.4, 1.02, 0.05).translate(0, fy + 0.51, backZ - 0.06));
  giltGeos.push(new THREE.BoxGeometry(W - 2.4, 0.05, 0.07).translate(0, fy + 1.04, backZ - 0.05));

  // Four carved marble viewing benches & matching Eleusinian gallery floor bays
  // aligned directly under Pausanias's 4 paintings (oinoe, amazons, troy, marathon)
  const paintings = [['oinoe', 6.4], ['amazons', 7.4], ['troy', 7.4], ['marathon', 9.4]];
  let left = -16.35;
  for (const [name, pw] of paintings) {
    const cx = left + pw * 0.5;
    left += pw + 0.7;

    // Honed Eleusinian limestone & Pentelic marble gallery bay inlay
    if (typeof document !== 'undefined') {
      dg.add(makeTempleInlayMesh({
        name: `Poikile:floor-bay-${name}`,
        width: Math.min(pw - 0.4, 6.8),
        depth: 2.8,
        x: cx,
        y: fy + 0.008,
        z: backZ + 2.55,
      }));
    }

    // Two low carved marble viewing benches per long painting (one for oinoe)
    const benchOffsets = pw > 8.0 ? [-2.2, 2.2] : [0.0];
    for (const ox of benchOffsets) {
      const bx = cx + ox, bz = backZ + 0.92;
      // Molded seat slab
      marbleGeos.push(new THREE.BoxGeometry(2.35, 0.09, 0.54).translate(bx, fy + 0.46, bz));
      giltGeos.push(new THREE.BoxGeometry(2.39, 0.022, 0.58).translate(bx, fy + 0.42, bz));
      // Two carved end plinth supports
      for (const sx of [-0.94, 0.94]) {
        marbleGeos.push(new THREE.BoxGeometry(0.18, 0.42, 0.48).translate(bx + sx, fy + 0.21, bz));
        marbleGeos.push(new THREE.BoxGeometry(0.24, 0.08, 0.56).translate(bx + sx, fy + 0.04, bz));
      }
    }
  }

  // Flanking bronze braziers, inscribed marble decree stelai & Attic amphorae
  const brGeo = makeBrazierGeo();
  const ampGeo = makeAmphoraGeo();
  const flameGeo = new THREE.ConeGeometry(0.045, 0.14, 7).translate(0, 0.07, 0);

  for (const s of [-1, 1]) {
    const bx = s * 17.6, bz = backZ + 1.55;
    bronzeGeos.push(brGeo.clone().translate(bx, fy, bz));
    giltGeos.push(new THREE.TorusGeometry(0.27, 0.02, 6, 14).rotateX(Math.PI * 0.5).translate(bx, fy + 1.32, bz));
    for (const [ox, oz] of [[0, -0.11], [-0.10, 0.07], [0.10, 0.07]]) {
      flameGeos.push(...makeTempleFlameVanes(0.13, 0.26, bx + ox, fy + 1.33, bz + oz));
    }
    smokeGeos.push(...makeTempleSmokeVanes(0.36, 0.90, bx, fy + 1.54, bz));

    // Inscribed marble decree stele with bronze tablet face
    const sx = s * 18.6, sz = backZ + 0.65;
    marbleGeos.push(new THREE.BoxGeometry(0.68, 0.14, 0.36).translate(sx, fy + 0.07, sz));
    marbleGeos.push(new THREE.BoxGeometry(0.52, 1.48, 0.14).translate(sx, fy + 0.88, sz));
    marbleGeos.push(new THREE.BoxGeometry(0.62, 0.12, 0.22).translate(sx, fy + 1.68, sz));
    giltGeos.push(new THREE.SphereGeometry(0.06, 8, 6).translate(sx, fy + 1.79, sz));
    bronzeGeos.push(new THREE.BoxGeometry(0.38, 1.12, 0.025).translate(sx, fy + 0.90, sz + 0.08));

    // Pair of Attic amphorae tucked near rear corner
    amphoraGeos.push(ampGeo.clone().translate(s * 18.1, fy, backZ + 2.35));
    amphoraGeos.push(ampGeo.clone().scale(0.88, 0.88, 0.88).translate(s * 18.7, fy, backZ + 2.15));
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
  addMerged('Poikile:benches-and-stelai', marbleGeos, marbleMat);
  addMerged('Poikile:rear-dado', dadoGeos, dadoMat);
  addMerged('Poikile:gilt-trim', giltGeos, goldMat);
  addMerged('Poikile:braziers', bronzeGeos, bronzeMat);
  addMerged('Poikile:brazier-flames', flameGeos, flameMat);
  addMerged('Poikile:brazier-smoke', smokeGeos, smokeMat);
  addMerged('Poikile:amphorae', amphoraGeos, amphoraMat);

  // Subtle warm gallery light accents at the two end braziers
  for (const s of [-1, 1]) {
    const pt = new THREE.PointLight(0xffb45c, 9.0, 12.0, 2);
    pt.position.set(s * 17.6, fy + 2.1, backZ + 1.55);
    pt.castShadow = false;
    dg.add(pt);
  }

  return dg;
}

/**
 * Civic porch decor for the Stoa of Zeus Eleutherios (c. 420 BCE).
 * Excludes Euphranor's paintings (362 BCE, post-406 BCE).
 * Conjectural benches, Eleusinian floor bays, bronze braziers, decree stelai & amphorae.
 */
export function buildZeusStoaDecor(g, W, D) {
  if (!g) return null;
  const dg = new THREE.Group();
  dg.name = 'StoaOfZeus:civic-decor';
  dg.userData.basis = 'conjectural-406bce-no-euphranor';
  g.add(dg);

  const fy = 0.325;
  const backZ = -D * 0.5 + 0.72;

  const marbleMat = new THREE.MeshStandardMaterial({ name: 'ZeusStoa:bench-marble', color: 0xe6dac5, roughness: 0.62, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ name: 'ZeusStoa:gilt-trim', color: 0xd9b04c, roughness: 0.32, metalness: 0.84 });
  const bronzeMat = new THREE.MeshStandardMaterial({ name: 'ZeusStoa:brazier-bronze', color: 0x5c4328, roughness: 0.42, metalness: 0.78 });
  const flameMat = getTempleFlameMaterial();
  const smokeMat = getTempleSmokeMaterial();
  const amphoraMat = new THREE.MeshStandardMaterial({ name: 'ZeusStoa:amphora', map: makeAmphoraTex(), roughness: 0.46, metalness: 0.05 });

  const marbleGeos = [], giltGeos = [], bronzeGeos = [], flameGeos = [], smokeGeos = [], amphoraGeos = [];
  const addBench = (bx, bz) => {
    marbleGeos.push(new THREE.BoxGeometry(2.45, 0.09, 0.54).translate(bx, fy + 0.46, bz));
    giltGeos.push(new THREE.BoxGeometry(2.49, 0.022, 0.58).translate(bx, fy + 0.42, bz));
    for (const sx of [-0.98, 0.98]) {
      marbleGeos.push(new THREE.BoxGeometry(0.18, 0.42, 0.48).translate(bx + sx, fy + 0.21, bz));
      marbleGeos.push(new THREE.BoxGeometry(0.24, 0.08, 0.56).translate(bx + sx, fy + 0.04, bz));
    }
  };

  // Three Eleusinian gallery bays & pairs of carved marble benches along the broad hall
  for (const cx of [-8.8, 0.0, 8.8]) {
    if (typeof document !== 'undefined') {
      dg.add(makeTempleInlayMesh({
        name: `StoaOfZeus:floor-bay-${cx}`,
        width: 6.4,
        depth: 2.6,
        x: cx,
        y: fy + 0.008,
        z: backZ + 2.35,
      }));
    }
    addBench(cx - 1.65, backZ + 0.88);
    addBench(cx + 1.65, backZ + 0.88);
  }

  const brGeo = makeBrazierGeo();
  const ampGeo = makeAmphoraGeo();
  const flameGeo = new THREE.ConeGeometry(0.045, 0.14, 7).translate(0, 0.07, 0);
  for (const s of [-1, 1]) {
    const bx = s * 13.6, bz = backZ + 1.45;
    bronzeGeos.push(brGeo.clone().translate(bx, fy, bz));
    giltGeos.push(new THREE.TorusGeometry(0.27, 0.02, 6, 14).rotateX(Math.PI * 0.5).translate(bx, fy + 1.32, bz));
    for (const [ox, oz] of [[0, -0.11], [-0.10, 0.07], [0.10, 0.07]]) {
      flameGeos.push(...makeTempleFlameVanes(0.13, 0.26, bx + ox, fy + 1.33, bz + oz));
    }
    smokeGeos.push(...makeTempleSmokeVanes(0.36, 0.90, bx, fy + 1.54, bz));
    // Inscribed marble decree stele
    const sx = s * 14.8, sz = backZ + 0.68;
    marbleGeos.push(new THREE.BoxGeometry(0.68, 0.14, 0.36).translate(sx, fy + 0.07, sz));
    marbleGeos.push(new THREE.BoxGeometry(0.52, 1.48, 0.14).translate(sx, fy + 0.88, sz));
    marbleGeos.push(new THREE.BoxGeometry(0.62, 0.12, 0.22).translate(sx, fy + 1.68, sz));
    giltGeos.push(new THREE.SphereGeometry(0.06, 8, 6).translate(sx, fy + 1.79, sz));
    bronzeGeos.push(new THREE.BoxGeometry(0.38, 1.12, 0.025).translate(sx, fy + 0.90, sz + 0.08));

    amphoraGeos.push(ampGeo.clone().translate(s * 14.1, fy, backZ + 2.2));
    amphoraGeos.push(ampGeo.clone().scale(0.88, 0.88, 0.88).translate(s * 14.7, fy, backZ + 2.0));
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
  addMerged('StoaOfZeus:benches-and-stelai', marbleGeos, marbleMat);
  addMerged('StoaOfZeus:gilt-trim', giltGeos, goldMat);
  addMerged('StoaOfZeus:braziers', bronzeGeos, bronzeMat);
  addMerged('StoaOfZeus:brazier-flames', flameGeos, flameMat);
  addMerged('StoaOfZeus:brazier-smoke', smokeGeos, smokeMat);
  addMerged('StoaOfZeus:amphorae', amphoraGeos, amphoraMat);

  for (const s of [-1, 1]) {
    const pt = new THREE.PointLight(0xffb45c, 9.0, 12.0, 2);
    pt.position.set(s * 13.6, fy + 2.1, backZ + 1.45);
    pt.castShadow = false;
    dg.add(pt);
  }
  return dg;
}

/**
 * Civic decor for the Royal Stoa (Stoa Basileios — seat of the Archon Basileus).
 * Features Solon's revolving wooden law-tablet frames (axones) with bronze plates
 * (Aristotle Ath. Pol. 7.1), Eleusinian floor bays, marble benches & braziers.
 */
export function buildRoyalStoaDecor(g, W, D) {
  if (!g) return null;
  const dg = new THREE.Group();
  dg.name = 'RoyalStoa:civic-decor';
  dg.userData.basis = 'conjectural-ath-pol-7-1';
  g.add(dg);

  const fy = 0.325;
  const backZ = -D * 0.5 + 0.72;

  const marbleMat = new THREE.MeshStandardMaterial({ name: 'RoyalStoa:bench-marble', color: 0xe6dac5, roughness: 0.62, metalness: 0.02 });
  const cedarMat = new THREE.MeshStandardMaterial({ name: 'RoyalStoa:axones-cedar', color: 0x6b4528, roughness: 0.74, metalness: 0.04 });
  const goldMat = new THREE.MeshStandardMaterial({ name: 'RoyalStoa:gilt-trim', color: 0xd9b04c, roughness: 0.32, metalness: 0.84 });
  const bronzeMat = new THREE.MeshStandardMaterial({ name: 'RoyalStoa:bronze', color: 0x5c4328, roughness: 0.42, metalness: 0.78 });
  const flameMat = getTempleFlameMaterial();
  const smokeMat = getTempleSmokeMaterial();
  const amphoraMat = new THREE.MeshStandardMaterial({ name: 'RoyalStoa:amphora', map: makeAmphoraTex(), roughness: 0.46, metalness: 0.05 });

  const marbleGeos = [], cedarGeos = [], giltGeos = [], bronzeGeos = [], flameGeos = [], smokeGeos = [], amphoraGeos = [];

  // Two Eleusinian floor bays tucked cleanly between the rear stone benches and interior columns
  if (typeof document !== 'undefined') {
    for (const cx of [-3.3, 3.3]) {
      dg.add(makeTempleInlayMesh({
        name: `RoyalStoa:floor-bay-${cx}`,
        width: 4.8,
        depth: 1.55,
        x: cx,
        y: fy + 0.008,
        z: backZ + 1.58,
      }));
    }
  }

  // Three revolving cedar law-tablet frames (axones) standing clear of the rear stone bench
  for (const ax of [-4.2, 0.0, 4.2]) {
    const az = backZ + 1.08;
    marbleGeos.push(new THREE.BoxGeometry(1.18, 0.14, 0.46).translate(ax, fy + 0.07, az));
    for (const s of [-0.46, 0.46]) {
      cedarGeos.push(new THREE.BoxGeometry(0.10, 1.72, 0.14).translate(ax + s, fy + 1.00, az));
    }
    cedarGeos.push(new THREE.BoxGeometry(1.06, 0.10, 0.16).translate(ax, fy + 1.88, az));
    // Revolving rectangular axon prism tilted slightly so light catches its bronze law face
    const m = new THREE.Matrix4().makeRotationY(ax === 0 ? 0.12 : -0.18).setPosition(ax, fy + 1.02, az);
    cedarGeos.push(new THREE.BoxGeometry(0.68, 1.28, 0.24).applyMatrix4(m));
    bronzeGeos.push(new THREE.BoxGeometry(0.58, 1.14, 0.26).applyMatrix4(m));
    giltGeos.push(new THREE.SphereGeometry(0.055, 8, 6).translate(ax, fy + 1.97, az));
  }

  const brGeo = makeBrazierGeo();
  const ampGeo = makeAmphoraGeo();
  const flameGeo = new THREE.ConeGeometry(0.045, 0.14, 7).translate(0, 0.07, 0);
  for (const s of [-1, 1]) {
    const bx = s * 6.4, bz = backZ + 1.45;
    bronzeGeos.push(brGeo.clone().translate(bx, fy, bz));
    giltGeos.push(new THREE.TorusGeometry(0.27, 0.02, 6, 14).rotateX(Math.PI * 0.5).translate(bx, fy + 1.32, bz));
    for (const [ox, oz] of [[0, -0.11], [-0.10, 0.07], [0.10, 0.07]]) {
      flameGeos.push(...makeTempleFlameVanes(0.13, 0.26, bx + ox, fy + 1.33, bz + oz));
    }
    smokeGeos.push(...makeTempleSmokeVanes(0.36, 0.90, bx, fy + 1.54, bz));
    amphoraGeos.push(ampGeo.clone().translate(s * 7.2, fy, backZ + 1.95));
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
  addMerged('RoyalStoa:benches-and-plinths', marbleGeos, marbleMat);
  addMerged('RoyalStoa:axones-frames', cedarGeos, cedarMat);
  addMerged('RoyalStoa:gilt-trim', giltGeos, goldMat);
  addMerged('RoyalStoa:braziers-and-plates', bronzeGeos, bronzeMat);
  addMerged('RoyalStoa:brazier-flames', flameGeos, flameMat);
  addMerged('RoyalStoa:brazier-smoke', smokeGeos, smokeMat);
  addMerged('RoyalStoa:amphorae', amphoraGeos, amphoraMat);

  const pt = new THREE.PointLight(0xffb45c, 9.0, 12.0, 2);
  pt.position.set(0, fy + 2.2, backZ + 1.8);
  pt.castShadow = false;
  dg.add(pt);
  return dg;
}

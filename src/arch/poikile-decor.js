// Classical Athenian civic decor for the Stoa Poikile (Painted Stoa, c. 460 BCE).
// Grounded in Pausanias 1.15.1-4 (four wooden panel paintings: Oinoe, Amazonomachy,
// Sack of Troy, Marathon; captured shields from Skione & Sphakteria).
// Specific bench profiles, Eleusinian floor bays, amphorae, decree stelai and
// bronze braziers are conjectural 5th-c. BCE restorations keeping the central
// portico colonnade walk completely unobstructed.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeTempleInlayMesh } from './pebble-mosaic.js';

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
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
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
  const flameMat = new THREE.MeshBasicMaterial({ name: 'Poikile:brazier-flame', color: 0xff9a32 });
  const amphoraMat = new THREE.MeshStandardMaterial({ name: 'Poikile:amphora', map: makeAmphoraTex(), roughness: 0.46, metalness: 0.05 });

  const marbleGeos = [], dadoGeos = [], giltGeos = [], bronzeGeos = [], flameGeos = [], amphoraGeos = [];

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
      flameGeos.push(flameGeo.clone().translate(bx + ox, fy + 1.33, bz + oz));
    }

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

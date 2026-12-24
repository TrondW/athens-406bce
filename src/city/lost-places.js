/**
 * Conjectural 3D reconstructions of unlocated / vanished Classical Athenian places
 * attested in primary texts (<= 406 BCE).
 *
 * Every mesh carries `userData.conjectural = true` and `userData.lostPlaceId`
 * matching `data/manifests/lost_places_406bce.json` (D02 / D13).
 * Uses RoundedBoxGeometry chamfers/bullnoses (D15) for weathered stone realism.
 */
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { marbleMaterial } from '../materials/marble.js';
import {fires} from '../materials/fire-kit.js';

function rbox(w, h, d, r = 0.018, segs = 2) {
  return new RoundedBoxGeometry(w, h, d, segs, Math.min(r, Math.min(w, h, d) * 0.42));
}

function addMesh(group, geo, mat, x, y, z, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

function sharedMats() {
  return {
    poros: marbleMaterial({ variant: 'poros', tint: 0xc2b296 }),
    marble: marbleMaterial({ variant: 'pentelic', tint: 0xddd2bd, weatheredTrim: true }),
    cedar: marbleMaterial({ variant: 'timber', tint: 0x6b4c33, cutBoards: true }),
    bronze: new THREE.MeshStandardNodeMaterial({ color: 0x5c472b, metalness: 0.85, roughness: 0.36 }),
    ember: new THREE.MeshStandardNodeMaterial({ color: 0x3b1f14, emissive: 0xd85a1c, emissiveIntensity: 1.6, roughness: 0.9 }),
    tile: marbleMaterial({ variant: 'terracotta', tint: 0xb86d48 }),
  };
}

/**
 * 1. The Leokoreion — small open-air Archaic/Classical hero-shrine to the three
 * daughters of Leos (Praxithea, Theope, Euboule). Sources: Thuc. 1.20.2, 6.57.3; Dem. 54.7.
 */
export function buildLeokoreion() {
  const g = new THREE.Group();
  g.name = 'lost-leokoreion';
  g.userData = { conjectural: true, lostPlaceId: 'lost-leokoreion' };
  const m = sharedMats();

  // Stepped limestone pavement base (4.8 × 4.8 m)
  addMesh(g, rbox(4.8, 0.20, 4.8, 0.025, 2), m.poros, 0, 0.10, 0);
  addMesh(g, rbox(4.4, 0.14, 4.4, 0.020, 2), m.marble, 0, 0.27, 0);

  // Low open-air orthostate temenos walls with front entrance gap (+Z)
  const wallH = 0.92;
  addMesh(g, rbox(4.3, wallH, 0.28, 0.018, 1), m.poros, 0, 0.34 + wallH * 0.5, -2.06);
  addMesh(g, rbox(4.38, 0.08, 0.36, 0.020, 2), m.marble, 0, 0.34 + wallH + 0.04, -2.06);
  for (const s of [-1, 1]) {
    addMesh(g, rbox(0.28, wallH, 4.12, 0.018, 1), m.poros, s * 2.06, 0.34 + wallH * 0.5, 0);
    addMesh(g, rbox(0.36, 0.08, 4.20, 0.020, 2), m.marble, s * 2.06, 0.34 + wallH + 0.04, 0);
    // Short front return walls leaving a 1.6 m central entrance
    addMesh(g, rbox(1.26, wallH, 0.28, 0.018, 1), m.poros, s * 1.43, 0.34 + wallH * 0.5, 2.06);
    addMesh(g, rbox(1.34, 0.08, 0.36, 0.020, 2), m.marble, s * 1.43, 0.34 + wallH + 0.04, 2.06);
  }

  // Four corner horos boundary markers
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(g, rbox(0.26, 0.72, 0.26, 0.018, 1), m.marble, sx * 2.42, 0.36, sz * 2.42);
    }
  }

  // Central stepped bomos altar & three votive plinths for the Leokorai
  addMesh(g, rbox(1.05, 0.14, 0.80, 0.016, 2), m.marble, 0, 0.41, 0.25);
  addMesh(g, rbox(0.86, 0.62, 0.62, 0.016, 1), m.marble, 0, 0.79, 0.25);
  addMesh(g, rbox(1.02, 0.10, 0.78, 0.018, 2), m.marble, 0, 1.15, 0.25);
  for (const px of [-1.15, 0.0, 1.15]) {
    addMesh(g, rbox(0.54, 0.86, 0.54, 0.016, 1), m.marble, px, 0.77, -1.25);
    addMesh(g, rbox(0.62, 0.08, 0.62, 0.016, 2), m.marble, px, 1.24, -1.25);
  }
  return g;
}

/**
 * 2. The Stoa of the Herms — compact 5-bay portico housing bearded marble Herms
 * commemorating Eion on the Strymon. Sources: Aeschin. 3.183–185; Thuc. 6.27.
 */
export function buildStoaOfTheHerms() {
  const g = new THREE.Group();
  g.name = 'lost-stoa-of-the-herms';
  g.userData = { conjectural: true, lostPlaceId: 'lost-stoa-of-the-herms' };
  const m = sharedMats();

  // 2-step stylobate (11.0 × 3.8 m)
  addMesh(g, rbox(11.4, 0.22, 4.2, 0.024, 2), m.poros, 0, 0.11, 0);
  addMesh(g, rbox(11.0, 0.20, 3.8, 0.022, 2), m.marble, 0, 0.32, 0);

  // Rear masonry wall & side anta walls
  addMesh(g, rbox(10.8, 3.10, 0.42, 0.018, 1), m.poros, 0, 0.42 + 1.55, -1.66);
  for (const s of [-1, 1]) {
    addMesh(g, rbox(0.42, 3.10, 3.74, 0.018, 1), m.poros, s * 5.19, 0.42 + 1.55, 0);
  }

  // 6 Doric front columns (5 bays) + architrave & pitched terracotta roof
  for (let i = 0; i < 6; i++) {
    const cx = -5.0 + i * 2.0;
    addMesh(g, new THREE.CylinderGeometry(0.20, 0.24, 2.86, 16), m.marble, cx, 0.42 + 1.43, 1.52);
    addMesh(g, rbox(0.56, 0.14, 0.56, 0.016, 2), m.marble, cx, 0.42 + 2.93, 1.52);
  }
  addMesh(g, rbox(11.0, 0.38, 0.56, 0.018, 1), m.marble, 0, 0.42 + 3.19, 1.52);
  const roof = addMesh(g, rbox(11.4, 0.22, 4.35, 0.025, 2), m.tile, 0, 0.42 + 3.55, 0);
  roof.rotation.x = 0.16;

  // Row of 5 bearded marble Herms (square shaft + shoulder bosses + sculpted head proxy)
  for (let i = 0; i < 5; i++) {
    const hx = -4.0 + i * 2.0;
    addMesh(g, rbox(0.44, 0.16, 0.44, 0.014, 2), m.marble, hx, 0.50, -0.82);
    addMesh(g, rbox(0.30, 1.42, 0.26, 0.014, 1), m.marble, hx, 1.29, -0.82);
    addMesh(g, rbox(0.42, 0.08, 0.12, 0.010, 1), m.marble, hx, 1.82, -0.82);
    addMesh(g, new THREE.SphereGeometry(0.135, 16, 14), m.marble, hx, 2.13, -0.82);
  }
  return g;
}

/**
 * 3. The Prytaneion Hearth Pavilion — sacred eternal hearth of Hestia with
 * rotating wooden axones law-tablets of Solon. Sources: Thuc. 2.15.2; Paus. 1.18.3.
 */
export function buildPrytaneionHearth() {
  const g = new THREE.Group();
  g.name = 'lost-prytaneion';
  g.userData = { conjectural: true, lostPlaceId: 'lost-prytaneion' };
  const m = sharedMats();

  // Courtyard stone plinth (7.2 × 7.2 m)
  addMesh(g, rbox(7.2, 0.24, 7.2, 0.025, 2), m.poros, 0, 0.12, 0);
  addMesh(g, rbox(6.7, 0.16, 6.7, 0.020, 2), m.marble, 0, 0.32, 0);

  // 4-post open canopy supporting tiled hip roof framing the central eternal hearth
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(g, rbox(0.42, 0.18, 0.42, 0.016, 2), m.marble, sx * 2.55, 0.49, sz * 2.55);
      addMesh(g, new THREE.CylinderGeometry(0.18, 0.21, 3.10, 16), m.marble, sx * 2.55, 0.58 + 1.55, sz * 2.55);
    }
  }
  for (const s of [-1, 1]) {
    addMesh(g, rbox(5.6, 0.28, 0.34, 0.014, 1), m.cedar, 0, 3.82, s * 2.55);
    addMesh(g, rbox(0.34, 0.28, 5.6, 0.014, 1), m.cedar, s * 2.55, 3.82, 0);
  }
  // Open-air pitched roof skirt around central smoke oculus
  for (const s of [-1, 1]) {
    const north = addMesh(g, rbox(6.6, 0.14, 2.0, 0.020, 2), m.tile, 0, 4.18, s * 2.15);
    north.rotation.x = s * 0.24;
    const east = addMesh(g, rbox(2.0, 0.14, 6.6, 0.020, 2), m.tile, s * 2.15, 4.18, 0);
    east.rotation.z = -s * 0.24;
  }

  // Circular sacred Hearth of Hestia + ember bed + bronze cauldron
  addMesh(g, new THREE.CylinderGeometry(0.96, 1.04, 0.42, 32), m.marble, 0, 0.61, 0);
  addMesh(g, new THREE.CylinderGeometry(0.68, 0.64, 0.12, 24), m.ember, 0, 0.80, 0, false);
  g.add(fires([['hearth', { y: 0.87, bowl: 0.56, height: 0.72 }]], 'tholos:hearth-fire'));
  addMesh(g, new THREE.CylinderGeometry(0.36, 0.24, 0.30, 20), m.bronze, 0, 1.12, 0);

  // Two revolving wooden axones (Solon's law tablets in cedar frames)
  for (const sx of [-1.85, 1.85]) {
    addMesh(g, rbox(0.28, 0.14, 0.28, 0.014, 2), m.marble, sx, 0.47, 1.45);
    addMesh(g, rbox(0.10, 1.50, 0.10, 0.008, 1), m.cedar, sx - 0.38, 1.25, 1.45);
    addMesh(g, rbox(0.10, 1.50, 0.10, 0.008, 1), m.cedar, sx + 0.38, 1.25, 1.45);
    addMesh(g, rbox(0.62, 1.12, 0.26, 0.012, 1), m.cedar, sx, 1.26, 1.45);
  }
  return g;
}

/**
 * 4. Phreatto Homicide Court — coastal stone ephetai bench facing a moored skiff
 * where exiled defendants pleaded without stepping on Attic soil. Sources: Paus. 1.28.11; Dem. 23.77.
 */
export function buildPhreattoDock() {
  const g = new THREE.Group();
  g.name = 'lost-phreatto';
  g.userData = { conjectural: true, lostPlaceId: 'lost-phreatto' };
  const m = sharedMats();

  // Coastal judges' stone terrace & bench (6.0 × 2.8 m)
  addMesh(g, rbox(6.0, 0.45, 2.8, 0.025, 2), m.poros, 0, 0.225, 0);
  addMesh(g, rbox(4.8, 0.46, 0.62, 0.020, 2), m.marble, 0, 0.68, -0.65);
  addMesh(g, rbox(4.96, 0.09, 0.72, 0.022, 2), m.marble, 0, 0.94, -0.65);
  // Timber mooring bollard post
  addMesh(g, new THREE.CylinderGeometry(0.13, 0.15, 0.92, 12), m.cedar, -2.45, 0.91, 1.05);
  // Moored wooden skiff positioned slightly offshore (+Z)
  addMesh(g, rbox(1.55, 0.46, 3.80, 0.22, 3), m.cedar, 0.45, -0.15, 5.10);
  return g;
}

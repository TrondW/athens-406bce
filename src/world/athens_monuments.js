// Georeferenced Summer 406 BCE Class I Monuments & Mediterranean Flora Builder
// Combines athenaion's parametric src/arch/* orders/temples with custom Classical Attic builders
// (Erechtheion, Propylaea, Athena Promachos, Stoas, 5th-c. Timber Theatre of Dionysus, Odeion of Pericles,
// Pnyx Phase I, Unfinished Peisistratid Olympieion) placed at verified OSM/ASCSA/YSMA ENU coordinates.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { peripteralTemple, prostyleTemple } from '../arch/temple.js';
import { columnGeometry } from '../arch/orders.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial, patinaBronzeMaterial } from '../materials/metal.js';
import { heightAt, slopeAt, isWater } from './athens_heightfield.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';
import { isInsideThemistocleanWall } from '../city/athens_master_plan.js';

function addBox(parent, w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Place a building with a deep stone foundation plinth so it seats cleanly on sloped real DEM terrain. */
function makeSiteGroup(name, [x, z], bearingDeg, padY = 0) {
  const g = new THREE.Group();
  g.name = name;
  const y = heightAt(x, z) + padY;
  g.position.set(x, y, z);
  g.rotation.y = bearingToRotY(bearingDeg);
  return g;
}

/** Add a stepped foundation podium extending downward into sloped terrain. */
function addFoundationPodium(parent, W, L, depthBelow = 8.0, topY = 0, mat = null) {
  const m = mat || marbleMaterial({ variant: 'poros' });
  addBox(parent, W + 2.2, depthBelow, L + 2.2, 0, topY - depthBelow / 2, 0, m);
}

/** Add 2023 Verri / Brinkmann polychrome triglyph & metope accent frieze strips around a Doric temple. */
function addDoricPolychromyBands(group, W, L, colH) {
  const blue = marbleMaterial({ variant: 'egyptian_blue' });
  const red = marbleMaterial({ variant: 'cinnabar_red' });
  const gold = goldMaterial();
  const yArch = colH + 0.85;
  const yFrieze = colH + 1.52;
  const friezeH = 0.88;
  const out = 0.14; // Slightly proud of entablature face so painted relief reads cleanly

  // Continuous cinnabar taenia & metope backing band along all 4 sides
  addBox(group, W + out * 2, 0.18, 0.22, 0, yArch, L / 2 + out * 0.6, red);
  addBox(group, W + out * 2, 0.18, 0.22, 0, yArch, -L / 2 - out * 0.6, red);
  addBox(group, 0.22, 0.18, L + out * 2, W / 2 + out * 0.6, yArch, 0, red);
  addBox(group, 0.22, 0.18, L + out * 2, -W / 2 - out * 0.6, yArch, 0, red);

  // Rhythmic Egyptian blue triglyphs along the frieze
  const nX = Math.max(8, Math.round(W / 2.1));
  const nZ = Math.max(14, Math.round(L / 2.1));
  for (let i = 0; i <= nX; i++) {
    const sx = -W / 2 + 0.55 + (i / nX) * (W - 1.1);
    addBox(group, 0.62, friezeH, 0.26, sx, yFrieze, L / 2 + out * 0.5, blue);
    addBox(group, 0.62, friezeH, 0.26, sx, yFrieze, -L / 2 - out * 0.5, blue);
  }
  for (let i = 0; i <= nZ; i++) {
    const sz = -L / 2 + 0.55 + (i / nZ) * (L - 1.1);
    addBox(group, 0.26, friezeH, 0.62, W / 2 + out * 0.5, yFrieze, sz, blue);
    addBox(group, 0.26, friezeH, 0.62, -W / 2 - out * 0.5, yFrieze, sz, blue);
  }

  // Gilded bronze shields along east & west architraves
  const shieldGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.12, 16);
  shieldGeo.rotateX(Math.PI / 2);
  const nShields = Math.min(8, Math.floor(W / 3.8));
  for (let i = 0; i < nShields; i++) {
    const sx = -W / 2 + 2.8 + (i / Math.max(1, nShields - 1)) * (W - 5.6);
    const s = new THREE.Mesh(shieldGeo, gold);
    s.position.set(sx, colH + 0.42, L / 2 + out * 0.8);
    group.add(s);
  }
}

/** Build a Classical Greek Stoa (stepped stylobate, Doric front colonnade, back & side walls, terracotta tiled roof). */
function buildClassicalStoa({ name, enu, bearingDeg, W, D, colH = 5.4, wings = false, variant = 'pentelic', roofVariant = 'terracotta' }) {
  const g = makeSiteGroup(name, enu, bearingDeg, 0.6);
  const stone = marbleMaterial({ variant });
  const roofMat = marbleMaterial({ variant: roofVariant });
  const blue = marbleMaterial({ variant: 'egyptian_blue' });
  const red = marbleMaterial({ variant: 'cinnabar_red' });

  addFoundationPodium(g, W, D, 7.0, 0, marbleMaterial({ variant: 'poros' }));
  // 3-step crepidoma
  addBox(g, W + 1.2, 0.35, D + 1.2, 0, -0.52, 0, stone);
  addBox(g, W + 0.6, 0.35, D + 0.6, 0, -0.17, 0, stone);
  addBox(g, W, 0.30, D, 0, 0.15, 0, stone);

  // Back wall (-Z) & side walls (-X, +X); front colonnade opens toward +Z
  const wallH = colH + 0.7;
  addBox(g, W, wallH, 0.65, 0, wallH / 2 + 0.3, -D / 2 + 0.32, stone);
  addBox(g, 0.65, wallH, D, -W / 2 + 0.32, wallH / 2 + 0.3, 0, stone);
  addBox(g, 0.65, wallH, D, W / 2 - 0.32, wallH / 2 + 0.3, 0, stone);

  // Front Doric colonnade (InstancedMesh)
  const nCols = Math.max(4, Math.round(W / 2.65));
  const { geometry: colGeo } = columnGeometry({ order: 'doric', height: colH, detail: 0.55 });
  const im = new THREE.InstancedMesh(colGeo, stone, nCols);
  im.castShadow = true;
  im.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < nCols; i++) {
    const x = -W / 2 + 0.9 + (i / (nCols - 1)) * (W - 1.8);
    dummy.position.set(x, 0.3, D / 2 - 0.75);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  g.add(im);

  // Entablature + polychrome frieze band
  addBox(g, W + 0.3, 0.52, D + 0.2, 0, colH + 0.56, 0, stone);
  addBox(g, W + 0.35, 0.55, 0.25, 0, colH + 1.08, D / 2 - 0.55, blue);
  addBox(g, W + 0.45, 0.16, 0.32, 0, colH + 0.80, D / 2 - 0.52, red);
  addBox(g, W + 0.9, 0.32, D + 0.9, 0, colH + 1.48, 0, stone);

  // Pitched terracotta roof
  const ridgeH = Math.min(2.6, D * 0.20);
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-D / 2 - 0.6, 0);
  roofShape.lineTo(0, ridgeH);
  roofShape.lineTo(D / 2 + 0.6, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: W + 1.0, bevelEnabled: false });
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(-(W + 1.0) / 2, colH + 1.62, 0);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  // Optional projecting wings (Stoa of Zeus Eleutherios / Brauroneion Pi-plan)
  if (wings) {
    const wingW = Math.min(8.5, W * 0.22);
    const wingD = Math.min(7.5, D * 0.78);
    for (const side of [-1, 1]) {
      const wx = side * (W / 2 - wingW / 2);
      const wz = D / 2 + wingD / 2 - 0.4;
      addFoundationPodium(g, wingW, wingD, 7.0, 0);
      addBox(g, wingW, 0.35, wingD, wx, 0.15, wz, stone);
      addBox(g, wingW + 0.4, 0.95, wingD + 0.4, wx, colH + 1.05, wz, stone);
      addBox(g, wingW + 0.8, 0.55, wingD + 0.8, wx, colH + 1.80, wz, roofMat);
      for (let k = 0; k < 4; k++) {
        const cx = wx - wingW / 2 + 0.8 + (k / 3) * (wingW - 1.6);
        const cm = new THREE.Mesh(colGeo, stone);
        cm.position.set(cx, 0.3, wz + wingD / 2 - 0.65);
        cm.castShadow = true;
        g.add(cm);
      }
    }
  }
  return g;
}

/** Build the Erechtheion (406 BCE, newly completed!) with Eleusinian dark limestone frieze & 6 Caryatids. */
function buildErechtheion() {
  const spec = MONUMENTS_406BCE.erechtheion;
  const g = makeSiteGroup('Erechtheion', spec.enu, spec.bearingDeg, 0.6);
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const eleusinian = marbleMaterial({ variant: 'eleusinian' });
  const parian = marbleMaterial({ variant: 'parian' });
  const roofMat = marbleMaterial({ variant: 'parian' });
  const gold = goldMaterial();

  const W = spec.W, L = spec.L, H = spec.colH;
  addFoundationPodium(g, W + 4, L + 4, 8.0, 0, marbleMaterial({ variant: 'poros' }));

  // Stepped crepidoma
  addBox(g, W + 1.4, 0.9, L + 1.4, 0, -0.45, 0, pentelic);
  // Main cella body
  addBox(g, W - 1.2, H, L - 5.0, 0, H / 2, -1.5, pentelic);

  // Iconic DARK BLUE-BLACK ELEUSINIAN LIMESTONE FRIEZE COURSE wrapping the whole entablature
  addBox(g, W - 0.7, 0.68, L - 0.6, 0, H + 0.72, 0, eleusinian);
  addBox(g, W - 0.4, 0.40, L - 0.2, 0, H + 0.20, 0, pentelic);
  addBox(g, W + 0.3, 0.35, L + 0.5, 0, H + 1.24, 0, pentelic);

  // East Hexastyle Ionic Porch (+Z front)
  const { geometry: ionicCol } = columnGeometry({ order: 'ionic', height: H, detail: 0.7 });
  for (let i = 0; i < 6; i++) {
    const x = -W / 2 + 0.8 + (i / 5) * (W - 1.6);
    const c = new THREE.Mesh(ionicCol, pentelic);
    c.position.set(x, 0, L / 2 - 0.7);
    c.castShadow = true;
    g.add(c);
  }

  // Monumental North Ionic Porch (projecting -X side, tall 7.6m columns)
  const { geometry: northCol } = columnGeometry({ order: 'ionic', height: H + 1.1, detail: 0.65 });
  const nx = -W / 2 - 3.6;
  addBox(g, 5.2, 1.4, 8.8, nx + 1.2, -1.0, -5.2, pentelic);
  const northPos = [
    [nx, -8.8], [nx, -6.4], [nx, -4.0], [nx, -1.6],
    [nx + 2.2, -8.8], [nx + 2.2, -1.6],
  ];
  for (const [px, pz] of northPos) {
    const c = new THREE.Mesh(northCol, pentelic);
    c.position.set(px, -0.4, pz);
    c.castShadow = true;
    g.add(c);
  }
  addBox(g, 5.4, 0.62, 9.2, nx + 1.2, H + 1.0, -5.2, eleusinian);
  addBox(g, 5.8, 0.45, 9.6, nx + 1.2, H + 1.52, -5.2, pentelic);

  // South Porch of the Maidens (6 Caryatids on +X side overlooking Parthenon!)
  const sx = W / 2 + 1.85;
  addBox(g, 3.6, 2.2, 5.2, sx, 1.1, -4.2, pentelic); // High podium wall
  // 6 sculpted Caryatid figures (4 across +X front, 2 behind)
  const caryatidPos = [
    [sx + 1.25, -6.1], [sx + 1.25, -4.85], [sx + 1.25, -3.55], [sx + 1.25, -2.3],
    [sx - 0.1, -6.1], [sx - 0.1, -2.3],
  ];
  const bodyGeo = new THREE.CylinderGeometry(0.24, 0.30, 1.85, 10);
  const headGeo = new THREE.SphereGeometry(0.20, 10, 8);
  const capGeo = new THREE.CylinderGeometry(0.28, 0.22, 0.25, 10);
  for (const [cx, cz] of caryatidPos) {
    const body = new THREE.Mesh(bodyGeo, parian);
    body.position.set(cx, 3.12, cz);
    body.castShadow = true;
    g.add(body);
    const head = new THREE.Mesh(headGeo, parian);
    head.position.set(cx, 4.18, cz);
    g.add(head);
    const cap = new THREE.Mesh(capGeo, parian);
    cap.position.set(cx, 4.42, cz);
    g.add(cap);
  }
  // Porch flat coffered roof over Caryatids
  addBox(g, 3.9, 0.65, 5.6, sx, 4.86, -4.2, pentelic);

  // Pitched Parian marble roof over main Erechtheion cella
  const rShape = new THREE.Shape();
  rShape.moveTo(-W / 2 - 0.5, 0);
  rShape.lineTo(0, 1.9);
  rShape.lineTo(W / 2 + 0.5, 0);
  rShape.closePath();
  const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: L + 0.8, bevelEnabled: false });
  rGeo.translate(0, H + 1.42, -(L + 0.8) / 2);
  const rMesh = new THREE.Mesh(rGeo, roofMat);
  rMesh.castShadow = true;
  g.add(rMesh);

  // Pandroseion walled court (-Z west of Erechtheion) with Sacred Olive Tree of Athena
  addBox(g, 11.0, 1.8, 0.45, 0, 0.9, -L / 2 - 12.0, pentelic);
  addBox(g, 0.45, 1.8, 12.0, -5.5, 0.9, -L / 2 - 6.0, pentelic);
  addBox(g, 0.45, 1.8, 12.0, 5.5, 0.9, -L / 2 - 6.0, pentelic);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.2, 8), marbleMaterial({ variant: 'timber' }));
  trunk.position.set(-0.5, 1.6, -L / 2 - 5.5);
  g.add(trunk);
  const crownMat = new THREE.MeshStandardNodeMaterial({ color: 0x566b47, roughness: 0.82 });
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 1), crownMat);
  crown.scale.set(1.2, 0.85, 1.1);
  crown.position.set(-0.5, 4.1, -L / 2 - 5.5);
  crown.castShadow = true;
  g.add(crown);
  // Gilded acroterion finial
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.1, 6), gold);
  fin.position.set(0, H + 3.85, L / 2);
  g.add(fin);

  return g;
}

/** Build the Propylaea (Mnesikles) + Pinakotheke North Wing + Panathenaic West Approach Ramp. */
function buildPropylaea() {
  const spec = MONUMENTS_406BCE.propylaea;
  const g = makeSiteGroup('Propylaea', spec.enu, spec.bearingDeg, 0.5);
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const eleusinian = marbleMaterial({ variant: 'eleusinian' });
  const poros = marbleMaterial({ variant: 'poros' });

  addFoundationPodium(g, 46, 26, 10.0, -0.5, poros);
  // Central gateway hall (24m wide x 20m deep)
  addBox(g, 24.0, 1.2, 20.0, 0, -0.6, 0, pentelic);
  // Dark Eleusinian limestone dado band on central walls
  addBox(g, 0.9, 1.4, 18.0, -9.8, 0.7, 0, eleusinian);
  addBox(g, 0.9, 1.4, 18.0, 9.8, 0.7, 0, eleusinian);
  addBox(g, 0.9, 7.6, 18.0, -9.8, 5.2, 0, pentelic);
  addBox(g, 0.9, 7.6, 18.0, 9.8, 5.2, 0, pentelic);

  // Hexastyle Doric outer (+Z) and inner (-Z) facades
  const { geometry: doricCol } = columnGeometry({ order: 'doric', height: 8.81, detail: 0.65 });
  const xs = [-8.6, -5.2, -1.9, 1.9, 5.2, 8.6]; // Wider central Panathenaic roadway bay!
  for (const z of [9.0, -9.0]) {
    for (const x of xs) {
      const c = new THREE.Mesh(doricCol, pentelic);
      c.position.set(x, 0, z);
      c.castShadow = true;
      g.add(c);
    }
  }
  // Interior Ionic columns flanking the central processional passage
  const { geometry: ionicCol } = columnGeometry({ order: 'ionic', height: 9.8, detail: 0.6 });
  for (const z of [4.2, 0.0, -4.2]) {
    for (const x of [-2.4, 2.4]) {
      const c = new THREE.Mesh(ionicCol, pentelic);
      c.position.set(x, 0, z);
      g.add(c);
    }
  }
  // Entablature + pitched roof over central Propylaea
  addBox(g, 22.0, 1.7, 20.6, 0, 9.65, 0, pentelic);
  const rShape = new THREE.Shape();
  rShape.moveTo(-11.4, 0); rShape.lineTo(0, 2.9); rShape.lineTo(11.4, 0); rShape.closePath();
  const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: 21.2, bevelEnabled: false });
  rGeo.translate(0, 10.5, -10.6);
  const roof = new THREE.Mesh(rGeo, pentelic);
  roof.castShadow = true;
  g.add(roof);

  // North Wing (Pinakotheke — projecting right/north in local -X since gateway faces WSW +Z)
  addBox(g, 13.5, 9.2, 12.0, -17.5, 4.6, 4.0, pentelic);
  addBox(g, 14.2, 1.5, 12.6, -17.5, 9.9, 4.0, marbleMaterial({ variant: 'terracotta' }));
  // South Wing (truncated by Temple of Athena Nike sanctuary)
  addBox(g, 9.5, 8.4, 10.0, 15.5, 4.2, 4.5, pentelic);
  addBox(g, 10.0, 1.2, 10.5, 15.5, 9.0, 4.5, marbleMaterial({ variant: 'terracotta' }));

  // Steep Panathenaic West Approach Ramp ascending toward +Z outer porch
  const rampGeo = new THREE.BoxGeometry(11.5, 3.0, 68.0);
  const ramp = new THREE.Mesh(rampGeo, marbleMaterial({ variant: 'limestone' }));
  ramp.position.set(0, -10.5, 43.0);
  ramp.rotation.x = 0.27;
  ramp.receiveShadow = true;
  g.add(ramp);

  return g;
}

/** Build Colossal Bronze Athena Promachos (Pheidias, ~9m tall on stepped marble base). */
function buildAthenaPromachos() {
  const spec = MONUMENTS_406BCE.athena_promachos;
  const g = makeSiteGroup('AthenaPromachos', spec.enu, spec.bearingDeg, 0.2);
  const marble = marbleMaterial({ variant: 'pentelic' });
  const bronze = patinaBronzeMaterial();
  const gold = goldMaterial();

  addFoundationPodium(g, 6.2, 6.2, 5.0, 0, marble);
  addBox(g, 5.6, 0.55, 5.6, 0, 0.27, 0, marble);
  addBox(g, 4.6, 0.55, 4.6, 0, 0.82, 0, marble);
  addBox(g, 3.6, 2.2, 3.6, 0, 2.15, 0, marble);

  // Monumental stylized classical figure silhouette (~9m total statue height -> gleaming tip at +12.5m!)
  const baseY = 3.25;
  const peplos = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.05, 5.8, 14), bronze);
  peplos.position.set(0, baseY + 2.9, 0);
  peplos.castShadow = true;
  g.add(peplos);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.62, 2.1, 14), bronze);
  torso.position.set(0, baseY + 6.7, 0);
  torso.castShadow = true;
  g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), bronze);
  head.position.set(0, baseY + 8.15, 0);
  g.add(head);
  // Gilded Attic helmet crest visible from Cape Sounion!
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 1.35), gold);
  crest.position.set(0, baseY + 8.85, -0.05);
  g.add(crest);
  // Massive gilded bronze spear & grounded shield
  const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 11.4, 8), gold);
  spear.position.set(1.15, baseY + 5.7, 0.2);
  spear.castShadow = true;
  g.add(spear);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 6), gold);
  tip.position.set(1.15, baseY + 11.7, 0.2);
  g.add(tip);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.20, 20), bronze);
  shield.rotation.z = Math.PI / 2;
  shield.position.set(-1.15, baseY + 2.2, 0.45);
  shield.castShadow = true;
  g.add(shield);

  return g;
}

/** Build Acropolis Kimonian (South) & Themistoclean (North, with spolia drums) Fortification Retaining Walls. */
function buildAcropolisWalls() {
  const g = new THREE.Group();
  g.name = 'AcropolisFortificationWalls';
  const wallMat = marbleMaterial({ variant: 'poros' });
  const spoliaMat = marbleMaterial({ variant: 'pentelic' });

  // Verified elliptical perimeter tracing the Acropolis cliff rim
  const pts = [
    [-145, -45], [-100, -76], [-35, -82], [40, -68], [105, -42],
    [118, -5], [96, 36], [35, 56], [-45, 56], [-115, 36], [-152, 8],
  ];
  for (let i = 0; i < pts.length; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % pts.length];
    if (i === pts.length - 1) continue; // Leave Western Propylaea gateway open!
    const dx = x1 - x0, dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const hRim = Math.max(heightAt(x0, z0), heightAt(x1, z1), 146);
    const wallH = 16.0;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(len + 1.5, wallH, 2.8), wallMat);
    seg.position.set(mx, hRim - wallH / 2 + 1.6, mz);
    seg.rotation.y = -Math.atan2(dz, dx);
    seg.castShadow = true;
    seg.receiveShadow = true;
    g.add(seg);

    // Themistoclean North Wall: embed unfinished Pre-Parthenon marble column drums as Persian War memorial!
    if (i === 1 || i === 2) {
      const drumGeo = new THREE.CylinderGeometry(0.92, 0.92, 3.2, 14);
      drumGeo.rotateX(Math.PI / 2);
      for (let k = 0; k < 7; k++) {
        const t = (k + 0.5) / 7;
        const d = new THREE.Mesh(drumGeo, spoliaMat);
        d.position.set(x0 + dx * t, hRim - 2.4, z0 + dz * t - 0.3);
        d.rotation.y = -Math.atan2(dz, dx);
        g.add(d);
      }
    }
  }
  return g;
}

/** Build the historically accurate 5th-Century Periclean Theatre of Dionysus (Wooden Ikria + Earth Orchestra + Timber Skene). */
function buildPericleanTheatreOfDionysus() {
  const spec = MONUMENTS_406BCE.theatre_dionysus;
  const g = makeSiteGroup('TheatreOfDionysus5thC', spec.enu, spec.bearingDeg, 0.0);
  const timber = marbleMaterial({ variant: 'timber' });
  const earth = marbleMaterial({ variant: 'mudbrick' });
  const poros = marbleMaterial({ variant: 'poros' });
  const red = marbleMaterial({ variant: 'cinnabar_red' });

  // Beaten-earth orchestra floor (~25m wide) on a retained terrace
  addFoundationPodium(g, 34, 30, 12.0, -0.4, poros);
  const orch = new THREE.Mesh(new THREE.CylinderGeometry(12.8, 13.5, 0.5, 24), earth);
  orch.position.set(0, 0.0, 6.0);
  orch.receiveShadow = true;
  g.add(orch);

  // Rectilinear / Trapezoidal tiered WOODEN IKRIA bleachers on solid earthen embankment ascending Acropolis S flank (-Z)
  const tiers = 16;
  for (let i = 0; i < tiers; i++) {
    const y = 0.7 + i * 0.65;
    const z = -7.5 - i * 1.15;
    const wCenter = 22.0 + i * 1.35;
    // Solid earthen/stone riser backing beneath timber bench so benches never float on steep terrain
    addBox(g, wCenter, y + 6.0, 1.20, 0, (y - 6.0) / 2, z, earth);
    addBox(g, wCenter + 0.2, 0.38, 1.05, 0, y + 0.18, z, timber);
    // Flanking angled trapezoidal timber wings
    for (const side of [-1, 1]) {
      const ww = 11.0 + i * 0.55;
      const wx = side * (wCenter / 2 + 4.4 + i * 0.2);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(ww, y + 6.0, 1.15), earth);
      bank.position.set(wx, (y - 6.0) / 2, z + 3.2);
      bank.rotation.y = side * -0.52;
      bank.receiveShadow = true;
      g.add(bank);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.2, 0.38, 1.0), timber);
      wing.position.set(wx, y + 0.18, z + 3.2);
      wing.rotation.y = side * -0.52;
      wing.castShadow = true;
      wing.receiveShadow = true;
      g.add(wing);
    }
  }

  // Temporary/semi-permanent TIMBER SKENE on stone breccia foundation (+Z south of orchestra)
  // Dressed with vivid Egyptian-blue painted backdrop & flanking timber columns (per AC Odyssey / 5th-c. Attic theatre)
  const blueBackdrop = marbleMaterial({ variant: 'egyptian_blue' });
  const bronze = bronzeMaterial();
  addBox(g, 24.0, 1.2, 5.5, 0, 0.4, 21.0, poros);
  addBox(g, 21.0, 5.4, 4.4, 0, 3.7, 21.0, timber);
  addBox(g, 19.6, 4.4, 0.22, 0, 3.5, 18.72, blueBackdrop);
  addBox(g, 22.4, 0.55, 5.6, 0, 6.65, 21.0, timber);
  // Central double stage doors & red-ochre painted dramatic pinakes panels
  addBox(g, 2.8, 3.8, 0.35, 0, 3.0, 18.62, timber);
  addBox(g, 3.6, 3.2, 0.25, -6.2, 3.3, 18.60, red);
  addBox(g, 3.6, 3.2, 0.25, 6.2, 3.3, 18.60, red);
  for (let cx = -9.5; cx <= 9.5; cx += 3.8) {
    addBox(g, 0.38, 5.4, 0.38, cx, 3.7, 18.2, timber);
  }
  // Flanking sacrificial bronze braziers in the orchestra
  for (const side of [-1, 1]) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.32, 1.2, 10), bronze);
    br.position.set(side * 10.5, 0.8, 14.5);
    g.add(br);
  }
  // Timber mechane crane arm rising above the skene
  const crane = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 9.5), timber);
  crane.position.set(4.5, 8.4, 18.0);
  crane.rotation.x = 0.42;
  g.add(crane);

  return g;
}

/** Build the Odeion of Pericles (62.4 x 68.6 m hypostyle music hall with iconic steep pyramidal timber roof). */
function buildOdeionOfPericles() {
  const spec = MONUMENTS_406BCE.odeion_pericles;
  const g = makeSiteGroup('OdeionOfPericles', spec.enu, spec.bearingDeg, 0.5);
  const poros = marbleMaterial({ variant: 'poros' });
  const terracotta = marbleMaterial({ variant: 'terracotta' });
  const timber = marbleMaterial({ variant: 'timber' });

  addFoundationPodium(g, spec.W, spec.L, 12.0, 0, poros);
  // Outer stone enclosure wall
  addBox(g, spec.W, 8.5, spec.L, 0, 4.25, 0, poros);
  // Iconic steep pyramidal roof (legendarily built from captured Persian ship masts!)
  const pyr = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(spec.W, spec.L) * 0.52, 15.5, 4), terracotta);
  pyr.rotation.y = Math.PI / 4;
  pyr.position.set(0, 8.5 + 7.75, 0);
  pyr.castShadow = true;
  pyr.receiveShadow = true;
  g.add(pyr);
  // Central smoke/light oculus lantern at peak
  addBox(g, 6.0, 2.2, 6.0, 0, 24.0, 0, timber);
  return g;
}

/** Build the Agora Tholos / Skias (18.3m dia. Prytaneis hall with cinnabar dado, blue shutters & bronze finial). */
function buildAgoraTholos() {
  const spec = MONUMENTS_406BCE.tholos;
  const g = makeSiteGroup('AgoraTholos', spec.enu, spec.bearingDeg, 0.3);
  const poros = marbleMaterial({ variant: 'poros' });
  const terracotta = marbleMaterial({ variant: 'terracotta' });
  const red = marbleMaterial({ variant: 'cinnabar_red' });
  const blue = marbleMaterial({ variant: 'egyptian_blue' });
  const gold = goldMaterial();

  addFoundationPodium(g, spec.radius * 2, spec.radius * 2, 5.0, 0, poros);
  // Circular stone cylinder + painted cinnabar-red lower dado & upper frieze band
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(spec.radius, spec.radius, 5.5, 32), poros);
  cyl.position.y = 2.75;
  cyl.castShadow = true;
  cyl.receiveShadow = true;
  g.add(cyl);
  const dado = new THREE.Mesh(new THREE.CylinderGeometry(spec.radius + 0.08, spec.radius + 0.08, 1.1, 32), red);
  dado.position.y = 0.65;
  g.add(dado);
  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(spec.radius + 0.25, spec.radius + 0.12, 0.45, 32), poros);
  cornice.position.y = 5.45;
  g.add(cornice);

  // Shuttered Aegean-blue windows spaced around the rotunda
  const winGeo = new THREE.BoxGeometry(1.15, 1.9, 0.3);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const w = new THREE.Mesh(winGeo, blue);
    w.position.set(Math.cos(a) * spec.radius, 3.2, Math.sin(a) * spec.radius);
    w.rotation.y = -a + Math.PI / 2;
    g.add(w);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(spec.radius + 0.9, 4.3, 32), terracotta);
  roof.position.y = 5.6 + 2.15;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.3, 10), gold);
  finial.position.y = 5.6 + 4.85;
  g.add(finial);
  return g;
}

/** Build Pnyx Phase I (strictly North-Northeast facing natural rock slope + lower northern retaining wall + bema). */
function buildPnyxPhase1() {
  const spec = MONUMENTS_406BCE.pnyx_phase_1;
  const g = makeSiteGroup('PnyxPhase1', spec.enu, spec.bearingDeg, 0.2);
  const limestone = marbleMaterial({ variant: 'limestone' });
  const marble = marbleMaterial({ variant: 'pentelic' });

  // Lower northern retaining terrace wall (along +Z = NNE edge of auditorium)
  addBox(g, 64.0, 4.5, 2.4, 0, -1.2, 22.0, limestone);
  // Stepped rock-cut speaker's Bema at the lower northern edge (orator faces SSW uphill across 5k-6k citizens!)
  addBox(g, 7.2, 1.4, 5.0, 0, 0.7, 18.0, marble);
  addBox(g, 5.4, 0.9, 3.6, 0, 1.85, 18.0, marble);
  // Stone altar of Zeus Agoraios near the bema
  addBox(g, 2.2, 1.2, 1.4, -7.0, 0.6, 17.5, marble);
  return g;
}

/** Build the Unfinished Peisistratid Temple of Olympian Zeus (massive 108x41m poros platform + scattered unfluted drums). */
function buildUnfinishedOlympieion() {
  const spec = MONUMENTS_406BCE.olympieion_unfinished;
  const g = makeSiteGroup('UnfinishedOlympieion406BCE', spec.enu, spec.bearingDeg, 0.5);
  const poros = marbleMaterial({ variant: 'poros' });
  const limestone = marbleMaterial({ variant: 'limestone' });

  // Massive Peisistratid foundation terrace & 3-step poros crepidoma (abandoned 510 BCE!)
  addFoundationPodium(g, spec.W, spec.L, 9.0, 0, limestone);
  addBox(g, spec.W + 2.4, 0.6, spec.L + 2.4, 0, 0.3, 0, poros);
  addBox(g, spec.W + 1.2, 0.6, spec.L + 1.2, 0, 0.9, 0, poros);
  addBox(g, spec.W, 0.6, spec.L, 0, 1.5, 0, poros);

  // Scattered unfluted giant poros Doric column drums (~2.3m dia.) left standing/fallen on the empty platform
  const drumGeo = new THREE.CylinderGeometry(1.15, 1.18, 1.55, 18);
  const rnd = mulberry32(4060510);
  const drumPositions = [
    [-16, -42, 2], [-16, -34, 1], [-16, 36, 3], [16, -40, 2], [16, 40, 1],
    [-10, -48, 1], [10, -48, 2], [16, 12, 2], [-16, 4, 1], [0, 48, 1],
  ];
  for (const [dx, dz, stack] of drumPositions) {
    for (let s = 0; s < stack; s++) {
      const m = new THREE.Mesh(drumGeo, poros);
      m.position.set(dx, 1.8 + 0.77 + s * 1.55, dz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
  }
  // A few fallen drums lying on their sides
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(drumGeo, poros);
    m.position.set((rnd() - 0.5) * 30, 2.95, (rnd() - 0.5) * 86);
    m.rotation.z = Math.PI / 2;
    m.rotation.y = rnd() * Math.PI;
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

/** Build a modest Classical civic building or courtyard house (oikia) with pitched terracotta roof. */
function buildCivicHall({ name, enu, bearingDeg, W, L, H = 5.8, variant = 'poros', courtyard = false }) {
  const g = makeSiteGroup(name, enu, bearingDeg, 0.3);
  const stone = marbleMaterial({ variant });
  const roof = marbleMaterial({ variant: 'terracotta' });
  addFoundationPodium(g, W, L, 6.0, 0, marbleMaterial({ variant: 'limestone' }));

  if (courtyard) {
    // Open-air walled enclosure or peristyle courtyard (Aiakeion, State Prison, Simon's House)
    const t = 1.2;
    addBox(g, W, H, t, 0, H / 2, -L / 2 + t / 2, stone);
    addBox(g, W, H, t, 0, H / 2, L / 2 - t / 2, stone);
    addBox(g, t, H, L, -W / 2 + t / 2, H / 2, 0, stone);
    addBox(g, t, H, L, W / 2 - t / 2, H / 2, 0, stone);
    addBox(g, W + 0.4, 0.45, t + 0.5, 0, H + 0.2, -L / 2 + t / 2, roof);
    addBox(g, W + 0.4, 0.45, t + 0.5, 0, H + 0.2, L / 2 - t / 2, roof);
  } else {
    addBox(g, W, H, L, 0, H / 2, 0, stone);
    const rShape = new THREE.Shape();
    rShape.moveTo(-W / 2 - 0.5, 0); rShape.lineTo(0, Math.min(2.8, W * 0.16)); rShape.lineTo(W / 2 + 0.5, 0); rShape.closePath();
    const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: L + 0.8, bevelEnabled: false });
    rGeo.translate(0, H, -(L + 0.8) / 2);
    const rm = new THREE.Mesh(rGeo, roof);
    rm.castShadow = true;
    g.add(rm);
  }
  return g;
}

/** Build an organic multi-cluster foliage geometry so olive, cypress & plane trees read as real botanicals. */
function makeMultiPuffGeo(puffs) {
  const parts = puffs.map(([x, y, z, rx, ry, rz]) => {
    const g = new THREE.IcosahedronGeometry(1.0, 1);
    g.scale(rx, ry, rz);
    g.translate(x, y, z);
    return g.index ? g.toNonIndexed() : g;
  });
  return mergeGeometries(parts, false);
}

/** Scatter instanced Mediterranean Attica flora (organic olive trees, tiered cypresses & Agora/Ilissos plane trees). */
function buildAtticaFlora() {
  const group = new THREE.Group();
  group.name = 'attica-mediterranean-flora';
  const rnd = mulberry32(4060812);

  const exclusions = [
    [-35, -10, 165],
    [-350, -400, 125],
    [95, 115, 70],
    [178, 121, 55],
    [579, 241, 72],
    [-639, -7, 45],
  ];
  const isExcluded = (x, z) => exclusions.some(([ex, ez, r]) => Math.hypot(x - ex, z - ez) < r);

  // 1. Organic Multi-Cluster Mediterranean Olive Trees (forked gnarled trunk + 5 silvery-green canopy puffs)
  const oliveCount = 1500;
  const tMain = new THREE.CylinderGeometry(0.20, 0.38, 2.5, 6); tMain.translate(0, 1.25, 0);
  const tB1 = new THREE.CylinderGeometry(0.11, 0.18, 1.6, 5); tB1.rotateZ(0.45); tB1.translate(-0.45, 2.5, 0.2);
  const tB2 = new THREE.CylinderGeometry(0.11, 0.18, 1.6, 5); tB2.rotateZ(-0.42); tB2.translate(0.45, 2.45, -0.2);
  const oliveTrunkGeo = mergeGeometries([tMain.toNonIndexed(), tB1.toNonIndexed(), tB2.toNonIndexed()], false);
  const oliveCrownGeo = makeMultiPuffGeo([
    [0.0, 4.1, 0.0, 2.1, 1.35, 2.0],
    [-1.4, 3.6, 0.6, 1.55, 1.05, 1.45],
    [1.35, 3.7, -0.5, 1.6, 1.1, 1.5],
    [0.3, 3.5, 1.35, 1.4, 0.95, 1.35],
    [-0.4, 3.6, -1.3, 1.45, 1.0, 1.4],
  ]);

  const trunkMat = marbleMaterial({ variant: 'timber' });
  const oliveMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.85 });
  const cypressMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.84 });
  const planeMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.82 });

  const oliveTrunks = new THREE.InstancedMesh(oliveTrunkGeo, trunkMat, oliveCount);
  const oliveCrowns = new THREE.InstancedMesh(oliveCrownGeo, oliveMat, oliveCount);
  oliveCrowns.castShadow = true;
  oliveCrowns.receiveShadow = true;

  const olivePalette = [0x67794f, 0x5c6f46, 0x748559, 0x556640, 0x6e7c52];
  const col = new THREE.Color();
  const dummy = new THREE.Object3D();
  let placed = 0, tries = 0;
  while (placed < oliveCount && tries < oliveCount * 10) {
    tries++;
    const x = (rnd() - 0.5) * 2350;
    const z = (rnd() - 0.5) * 2350;
    if (isWater(x, z) || isExcluded(x, z) || slopeAt(x, z) > 0.24) continue;
    if (isInsideThemistocleanWall(x, z) && slopeAt(x, z) < 0.14) continue;
    const y = heightAt(x, z);
    const s = 0.72 + rnd() * 0.78;
    dummy.position.set(x, y - 0.25, z);
    dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
    dummy.scale.set(s, s * (0.85 + rnd() * 0.3), s);
    dummy.updateMatrix();
    oliveTrunks.setMatrixAt(placed, dummy.matrix);
    oliveCrowns.setMatrixAt(placed, dummy.matrix);
    col.setHex(olivePalette[Math.floor(rnd() * olivePalette.length)]);
    oliveCrowns.setColorAt(placed, col);
    placed++;
  }
  oliveTrunks.count = placed;
  oliveCrowns.count = placed;
  oliveCrowns.instanceColor.needsUpdate = true;
  group.add(oliveTrunks, oliveCrowns);

  // 2. Sculpted Multi-Tier Mediterranean Cypress Spires
  const cypCount = 520;
  const cypGeo = makeMultiPuffGeo([
    [0, 2.8, 0, 1.05, 2.2, 1.05],
    [0.12, 5.2, -0.08, 0.95, 2.3, 0.95],
    [-0.1, 7.6, 0.08, 0.78, 2.2, 0.78],
    [0, 10.0, 0, 0.48, 2.1, 0.48],
    [0, 11.8, 0, 0.22, 1.1, 0.22],
  ]);
  const cypMesh = new THREE.InstancedMesh(cypGeo, cypressMat, cypCount);
  cypMesh.castShadow = true;
  const cypPalette = [0x2c4427, 0x344e2d, 0x263b22, 0x395331];
  let cp = 0; tries = 0;
  while (cp < cypCount && tries < cypCount * 10) {
    tries++;
    const x = (rnd() - 0.5) * 2350;
    const z = (rnd() - 0.5) * 2350;
    if (isWater(x, z) || isExcluded(x, z) || slopeAt(x, z) > 0.32) continue;
    if (isInsideThemistocleanWall(x, z) && slopeAt(x, z) < 0.16 && rnd() < 0.82) continue;
    const y = heightAt(x, z);
    const s = 0.72 + rnd() * 0.72;
    dummy.position.set(x, y - 0.3, z);
    dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
    dummy.scale.set(s, s * (0.85 + rnd() * 0.4), s);
    dummy.updateMatrix();
    cypMesh.setMatrixAt(cp, dummy.matrix);
    col.setHex(cypPalette[Math.floor(rnd() * cypPalette.length)]);
    cypMesh.setColorAt(cp, col);
    cp++;
  }
  cypMesh.count = cp;
  cypMesh.instanceColor.needsUpdate = true;
  group.add(cypMesh);

  // 3. Broad Multi-Canopy Plane Trees (Cimon's Agora Shade Trees, Acropolis Sanctuary Trees & Ilissos Phaedrus Grove!)
  const planeSpots = [
    [-335, -420], [-365, -395], [-315, -365], [-290, -405], [-345, -345],
    [-265, -335], [-380, -430], [-310, -455], // Open Agora shade trees
    [-76, -54], [-102, -46], [56, -24], [64, 18], // Lush Acropolis terrace olive/plane accents (per AC Odyssey!)
    [710, 415], [640, 445], [560, 470], [470, 520], [795, 385], // Ilissos riverside plane trees (Phaedrus!)
  ];
  const pt1 = new THREE.CylinderGeometry(0.42, 0.72, 6.2, 8); pt1.translate(0, 3.1, 0);
  const pt2 = new THREE.CylinderGeometry(0.22, 0.35, 3.2, 6); pt2.rotateZ(0.48); pt2.translate(-1.1, 5.8, 0.4);
  const pt3 = new THREE.CylinderGeometry(0.22, 0.35, 3.2, 6); pt3.rotateZ(-0.45); pt3.translate(1.1, 5.7, -0.4);
  const planeTrunkGeo = mergeGeometries([pt1.toNonIndexed(), pt2.toNonIndexed(), pt3.toNonIndexed()], false);
  const planeCrownGeo = makeMultiPuffGeo([
    [0.0, 9.2, 0.0, 4.2, 2.7, 4.0],
    [-3.1, 8.1, 1.4, 3.2, 2.2, 3.0],
    [3.0, 8.3, -1.2, 3.3, 2.3, 3.1],
    [1.1, 7.9, 2.8, 2.9, 2.0, 2.8],
    [-1.4, 8.2, -2.7, 3.0, 2.1, 2.9],
    [0.4, 10.6, 0.2, 2.8, 1.8, 2.7],
  ]);
  const pTrunks = new THREE.InstancedMesh(planeTrunkGeo, trunkMat, planeSpots.length);
  const pCrowns = new THREE.InstancedMesh(planeCrownGeo, planeMat, planeSpots.length);
  pCrowns.castShadow = true;
  pCrowns.receiveShadow = true;
  const planePalette = [0x587a38, 0x678942, 0x4e6f33, 0x739148];
  planeSpots.forEach(([px, pz], idx) => {
    const isAcro = idx >= 8 && idx < 12;
    const s = isAcro ? 0.58 + (idx % 2) * 0.14 : 0.85 + (idx % 3) * 0.16;
    dummy.position.set(px, heightAt(px, pz) - 0.2, pz);
    dummy.rotation.set(0, idx * 1.1, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    pTrunks.setMatrixAt(idx, dummy.matrix);
    pCrowns.setMatrixAt(idx, dummy.matrix);
    col.setHex(planePalette[idx % planePalette.length]);
    pCrowns.setColorAt(idx, col);
  });
  pCrowns.instanceColor.needsUpdate = true;
  group.add(pTrunks, pCrowns);

  return group;
}

/** Master builder placing all Vertical Slice 1 Summer 406 BCE monuments at exact ENU coordinates. */
export function buildAthens406BCEMonuments() {
  const root = new THREE.Group();
  root.name = 'athens-406bce-monuments';

  // ---- 1. ACROPOLIS SUMMIT ----
  root.add(buildAcropolisWalls());

  // Parthenon (8 x 17 Doric, 69.51 x 30.86m @ 77.06° ENE, Pentelic marble + 2023 Verri polychromy)
  {
    const s = MONUMENTS_406BCE.parthenon;
    const B = peripteralTemple({
      order: 'doric',
      front: 8,
      side: 17,
      W: s.W,
      L: s.L,
      colH: s.colH,
      steps: 3,
      stepH: 0.51,
      tread: 0.70,
      pitch: 13.5,
      porch: 6,
      gild: 0.85,
      acroteria: 'palmette',
      corners: 'palmette',
      variant: 'pentelic',
      roofTint: 0xf4eee2,
      detail: 0.8,
      name: 'Parthenon',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 1.55;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    addFoundationPodium(grp, s.W + 3.0, s.L + 3.0, 9.0, -1.5, marbleMaterial({ variant: 'poros' }));
    addDoricPolychromyBands(grp, s.W, s.L, s.colH);
    root.add(grp);
  }

  root.add(buildErechtheion());
  root.add(buildPropylaea());

  // Temple of Athena Nike (Ionic amphiprostyle 5.44 x 8.27m on projecting SW bastion + Nike Parapet)
  {
    const s = MONUMENTS_406BCE.athena_nike;
    const B = prostyleTemple({
      order: 'ionic',
      porch: 4,
      amphi: true,
      W: s.W,
      L: s.L,
      colH: s.colH,
      steps: 3,
      stepH: 0.28,
      tread: 0.36,
      pitch: 14,
      gild: 0.6,
      variant: 'pentelic',
      detail: 0.8,
      name: 'TempleOfAthenaNike',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 4.2;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    // Projecting Mycenaean/Classical stone Nike Bastion + 1.05m sculpted marble Nike Parapet
    addFoundationPodium(grp, 10.5, 13.0, 14.0, -0.8, marbleMaterial({ variant: 'poros' }));
    const parapetMat = marbleMaterial({ variant: 'parian' });
    addBox(grp, 11.4, 1.05, 0.25, 0, -0.25, -6.5, parapetMat);
    addBox(grp, 0.25, 1.05, 13.5, 5.6, -0.25, 0, parapetMat);
    addBox(grp, 0.25, 1.05, 13.5, -5.6, -0.25, 0, parapetMat);
    root.add(grp);
  }

  root.add(buildAthenaPromachos());

  // Brauroneion Pi-Stoa, Chalkotheke (hall only!), Arrephorion, Great Altar of Athena, Zeus Polieus
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.brauroneion, colH: 4.5, wings: true, variant: 'pentelic' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.chalkotheke, H: 6.2, variant: 'poros' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.arrephorion, H: 4.8, variant: 'pentelic' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.zeus_polieus, H: 3.4, variant: 'poros', courtyard: true }));
  {
    const a = MONUMENTS_406BCE.great_altar_athena;
    const g = makeSiteGroup('GreatAltarOfAthena', a.enu, a.bearingDeg, 0.1);
    const m = marbleMaterial({ variant: 'pentelic' });
    addBox(g, a.W + 1.4, 0.45, a.L + 1.4, 0, 0.22, 0, m);
    addBox(g, a.W, 1.35, a.L, 0, 1.12, 0, m);
    root.add(g);
  }

  // ---- 2. ACROPOLIS SLOPES ----
  root.add(buildPericleanTheatreOfDionysus());
  root.add(buildOdeionOfPericles());
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.asclepieion, colH: 4.2, variant: 'poros' }));
  {
    const s = MONUMENTS_406BCE.dionysus_sanctuary;
    const B = prostyleTemple({
      order: 'doric',
      porch: 4,
      amphi: false,
      W: s.W,
      L: s.L,
      colH: 5.5,
      variant: 'poros',
      detail: 0.55,
      name: 'NewTempleOfDionysus',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 1.0;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    addFoundationPodium(grp, s.W + 2, s.L + 2, 8.0, -0.8);
    root.add(grp);
  }

  // ---- 3. CLASSICAL AGORA (OPEN 406 BCE SQUARE) ----
  // Hephaisteion (6 x 13 Doric, 31.77 x 13.75m @ 100.62° East)
  {
    const s = MONUMENTS_406BCE.hephaisteion;
    const B = peripteralTemple({
      order: 'doric',
      front: 6,
      side: 13,
      W: s.W,
      L: s.L,
      colH: s.colH,
      steps: 3,
      stepH: 0.36,
      tread: 0.48,
      pitch: 14,
      porch: 2,
      gild: 0.35,
      variant: 'pentelic',
      detail: 0.75,
      name: 'Hephaisteion',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 1.2;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    addFoundationPodium(grp, s.W + 2.4, s.L + 2.4, 7.0, -1.0);
    addDoricPolychromyBands(grp, s.W, s.L, s.colH);
    root.add(grp);
  }

  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.royal_stoa, colH: 4.5, variant: 'poros' }));
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.stoa_zeus, colH: 5.8, wings: true, variant: 'pentelic' }));
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.stoa_poikile, colH: 6.0, variant: 'poros' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.old_bouleuterion_metroon, H: 6.4, variant: 'poros' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.new_bouleuterion, H: 7.2, variant: 'poros' }));
  root.add(buildAgoraTholos());
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.altar_twelve_gods, H: 1.6, variant: 'pentelic', courtyard: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.aiakeion, H: 3.2, variant: 'poros', courtyard: true }));
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.south_stoa_i, colH: 5.2, variant: 'poros' }));
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.se_fountain_house, colH: 4.2, variant: 'poros' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.mint, H: 4.8, variant: 'poros', courtyard: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.state_prison, H: 4.6, variant: 'poros', courtyard: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.simon_shoemaker, H: 3.6, variant: 'mudbrick', courtyard: true }));

  // ---- 4. CIVIC HILLS & ILISSOS ----
  root.add(buildPnyxPhase1());
  root.add(buildUnfinishedOlympieion());

  // Temple of Apollo Delphinios
  {
    const s = MONUMENTS_406BCE.apollo_delphinios;
    const B = peripteralTemple({
      order: 'doric',
      front: 6,
      side: 13,
      W: s.W,
      L: s.L,
      colH: s.colH,
      variant: 'poros',
      detail: 0.55,
      name: 'ApolloDelphinios',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 1.0;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    addFoundationPodium(grp, s.W + 2, s.L + 2, 7.0, -0.8);
    root.add(grp);
  }

  // Temple of Artemis Agrotera (Ionic twin to Athena Nike on the Ilissos)
  {
    const s = MONUMENTS_406BCE.artemis_agrotera;
    const B = prostyleTemple({
      order: 'ionic',
      porch: 4,
      amphi: true,
      W: s.W,
      L: s.L,
      colH: s.colH,
      variant: 'pentelic',
      detail: 0.7,
      name: 'ArtemisAgrotera',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 1.0;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    addFoundationPodium(grp, s.W + 2, s.L + 2, 7.0, -0.8);
    root.add(grp);
  }

  // ---- 5. MEDITERRANEAN ATTICA FLORA ----
  root.add(buildAtticaFlora());

  return root;
}

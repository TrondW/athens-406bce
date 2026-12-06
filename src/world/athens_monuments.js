// Georeferenced Summer 406 BCE Class I Monuments & Mediterranean Flora Builder
// Combines athenaion's parametric src/arch/* orders/temples with custom Classical Attic builders
// (Erechtheion, Propylaea, Athena Promachos, Stoas, 5th-c. Timber Theatre of Dionysus, Odeion of Pericles,
// Pnyx Phase I, Unfinished Peisistratid Olympieion) placed at verified OSM/ASCSA/YSMA ENU coordinates.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { peripteralTemple, prostyleTemple, columnAxes } from '../arch/temple.js';
import { columnGeometry, columnInfo } from '../arch/orders.js';
import { marbleMaterial } from '../materials/marble.js';
import { getPbrSet } from '../materials/pbr_textures.js';
import { bronzeMaterial, goldMaterial, patinaBronzeMaterial } from '../materials/metal.js';
import { heightAt, slopeAt, isWater } from './athens_heightfield.js';
import { buildAtticaFlora } from './athens_flora.js';
import { getSculptedFigureGeometry, getSculptedCaryatidMaterial, registerCaryatidMesh } from './athens_sculptures.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';
import { isInsideThemistocleanWall } from '../city/athens_master_plan.js';

/** Monumental terracotta roof material — uses marble.js's upgraded 2K clay_roof_tiles_02 + channel AO + slope bump. */
function monumentTiledRoofMaterial(tintHex = null) {
  return tintHex ? marbleMaterial({ variant: 'terracotta', tint: tintHex }) : marbleMaterial({ variant: 'terracotta' });
}

function addBox(parent, w, h, d, x, y, z, mat, castShadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  if (!castShadow) m.userData.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Disable shadow casting on a mesh or entire distant/ornamental subtree (honored by webgpu_engine.js addWorld). */
function disableShadowCast(obj) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.userData.castShadow = false;
    }
  });
}

/** Disable shadow casting on small gilded/ornamental temple sub-meshes (`:gold`, `:gilt`) while keeping marble/columns casting full shadows. */
function disableTempleGoldShadows(grp) {
  grp.traverse((o) => {
    if (o.isMesh && (o.name.includes(':gold') || o.name.includes('gilt') || o.material?.name?.includes('gold'))) {
      o.castShadow = false;
      o.userData.castShadow = false;
    }
  });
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

/** Add a crisp 3-step classical crepidoma rising up to topY. */
function addSteppedCrepidoma(parent, W, L, topY = 0.0, steps = 3, stepH = 0.28, tread = 0.38, mat = null) {
  const m = mat || marbleMaterial({ variant: 'pentelic' });
  for (let i = 0; i < steps; i++) {
    const k = steps - 1 - i;
    const sw = W + k * tread * 2;
    const sl = L + k * tread * 2;
    const y = topY - (steps - 0.5 - i) * stepH;
    addBox(parent, sw, stepH, sl, 0, y, 0, m);
  }
}

/** Add a pitched gabled roof with overhanging eaves, recessed stone tympana, raking cornices, ridge cap & antefixes. */
function addGabledRoof(parent, W, L, baseY, ridgeH, roofMat, stoneMat, { axis = 'Z', overhang = 0.55, antefixes = true } = {}) {
  const span = axis === 'Z' ? W : L;
  const run = axis === 'Z' ? L : W;
  const halfSpan = span * 0.5 + overhang;
  const runTotal = run + overhang * 2;

  const grp = new THREE.Group();
  grp.position.y = baseY;
  if (axis === 'X') grp.rotation.y = Math.PI * 0.5;

  // Main pitched roof prism with crisp architectural tile UVs (~0.75 UV/m so clay_roof_tiles_02 barrel tiles pop!)
  const rShape = new THREE.Shape();
  rShape.moveTo(-halfSpan, 0);
  rShape.lineTo(0, ridgeH);
  rShape.lineTo(halfSpan, 0);
  rShape.closePath();
  const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: runTotal, bevelEnabled: false });
  rGeo.translate(0, 0, -runTotal * 0.5);
  const rUv = rGeo.attributes.uv;
  if (rUv) {
    for (let i = 0; i < rUv.count; i++) {
      rUv.setXY(i, rUv.getX(i) * 0.78, rUv.getY(i) * 0.78);
    }
    rUv.needsUpdate = true;
  }
  const rMesh = new THREE.Mesh(rGeo, roofMat);
  rMesh.castShadow = true;
  rMesh.receiveShadow = true;
  grp.add(rMesh);

  // Subtle dark shadowed eaves soffit recess beneath overhanging cornice
  const soffitMat = marbleMaterial({ variant: 'interior', tint: 0x5d5244 });
  addBox(grp, span + overhang * 1.4, 0.14, run + overhang * 1.4, 0, -0.07, 0, soffitMat, false);

  // Stone gable tympanum & projecting raking geison cornices at both ends
  const tShape = new THREE.Shape();
  tShape.moveTo(-span * 0.5, 0);
  tShape.lineTo(0, ridgeH * 0.88);
  tShape.lineTo(span * 0.5, 0);
  tShape.closePath();
  const tGeo = new THREE.ShapeGeometry(tShape);
  const slopeLen = Math.hypot(halfSpan + 0.12, ridgeH + 0.08);
  const slopeAng = Math.atan2(ridgeH, halfSpan);

  for (const end of [-1, 1]) {
    const zFace = end * (runTotal * 0.5 + 0.02);
    const tymp = new THREE.Mesh(tGeo, stoneMat);
    tymp.position.set(0, 0.02, zFace);
    if (end < 0) tymp.rotation.y = Math.PI;
    tymp.receiveShadow = true;
    grp.add(tymp);

    // Raking cornice beams
    for (const side of [-1, 1]) {
      const rake = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.24, 0.48), stoneMat);
      rake.position.set(side * halfSpan * 0.5, ridgeH * 0.5 + 0.08, end * (runTotal * 0.5 + 0.06));
      rake.rotation.z = -side * slopeAng;
      rake.castShadow = true;
      rake.receiveShadow = true;
      grp.add(rake);
    }
  }

  // Raised terracotta ridge cap beam along the crest
  addBox(grp, 0.34, 0.24, runTotal + 0.16, 0, ridgeH + 0.06, 0, roofMat);

  // Subtle eaves antefixes along both long edges (no shadow-casting overhead)
  if (antefixes && run > 6) {
    const nAnt = Math.min(24, Math.max(4, Math.round(run / 2.2)));
    const antGeo = new THREE.BoxGeometry(0.14, 0.26, 0.18);
    for (const side of [-1, 1]) {
      for (let i = 0; i < nAnt; i++) {
        const az = -run * 0.48 + (i / Math.max(1, nAnt - 1)) * (run * 0.96);
        const a = new THREE.Mesh(antGeo, stoneMat);
        a.position.set(side * (halfSpan - 0.06), 0.12, az);
        a.castShadow = false;
        a.userData.castShadow = false;
        grp.add(a);
      }
    }
  }

  parent.add(grp);
  return grp;
}

/** Add a recessed classical bronze-studded double doorway with carved stone jambs & overhanging lintel. */
function addRecessedPortal(parent, w, h, x, y, z, rotY, stoneMat, woodMat, bronzeMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  // Dark recessed door leaves
  addBox(g, w, h, 0.18, 0, h * 0.5, -0.06, woodMat);
  // Central bronze seam & boss bands
  addBox(g, 0.08, h * 0.96, 0.22, 0, h * 0.5, -0.02, bronzeMat);
  for (const hy of [0.22, 0.50, 0.78]) {
    addBox(g, w * 0.92, 0.09, 0.22, 0, h * hy, -0.02, bronzeMat);
  }
  // Moulded stone jambs & overhanging lintel cornice
  const jw = 0.28;
  addBox(g, jw, h + 0.1, 0.36, -w * 0.5 - jw * 0.5, h * 0.5, 0.04, stoneMat);
  addBox(g, jw, h + 0.1, 0.36, w * 0.5 + jw * 0.5, h * 0.5, 0.04, stoneMat);
  addBox(g, w + jw * 2 + 0.32, 0.32, 0.44, 0, h + 0.16, 0.08, stoneMat);
  addBox(g, w + jw * 2 + 0.56, 0.16, 0.56, 0, h + 0.38, 0.14, stoneMat);
  parent.add(g);
}

/**
 * Refined 2023 Verri / Brinkmann polychrome Doric accent frieze & embossed gilded bronze shields.
 * Aligned tightly to peripteralTemple()'s exact entablature dimensions (zero bulky proud Lego blocks!).
 */
function addDoricPolychromyBands(group, W, L, colH, frontN = 8, sideN = 17) {
  const blue = marbleMaterial({ variant: 'egyptian_blue', tint: 0x163657 });
  const red = marbleMaterial({ variant: 'cinnabar_red', tint: 0x6e1f19 });
  const gold = goldMaterial();
  const bronze = bronzeMaterial();

  const ci = columnInfo({ order: 'doric', height: colH });
  const D = ci.D;
  const e = 0.55 * D;
  const ax = W * 0.5 - e;
  const az = L * 0.5 - e;
  const fA = ci.abacus * 0.5 * 0.97;
  const hA = 0.72 * D;
  const hF = 0.72 * D;
  const tw = 0.46 * D;
  const yTaenia = colH + hA - 0.04 * D;
  const yFriezeMid = colH + hA + hF * 0.46;
  const friezeH = hF * 0.84;
  const faceX = ax + fA + 0.015;
  const faceZ = az + fA + 0.015;

  // Refined deep mineral cinnabar taenia fillet band along all 4 sides
  const tH = 0.075 * D;
  addBox(group, faceX * 2 + 0.04, tH, 0.06, 0, yTaenia, faceZ + 0.01, red);
  addBox(group, faceX * 2 + 0.04, tH, 0.06, 0, yTaenia, -faceZ - 0.01, red);
  addBox(group, 0.06, tH, faceZ * 2 + 0.04, faceX + 0.01, yTaenia, 0, red);
  addBox(group, 0.06, tH, faceZ * 2 + 0.04, -faceX - 0.01, yTaenia, 0, red);

  // Subtle recessed deep-mineral Egyptian blue triglyph pigment accents aligned to exact column axes & midpoints
  const xs = columnAxes(2 * ax, frontN, 0.84);
  const zs = columnAxes(2 * az, sideN, 0.84);
  const trigX = [];
  for (let i = 0; i < xs.length; i++) {
    trigX.push(xs[i]);
    if (i < xs.length - 1) trigX.push((xs[i] + xs[i + 1]) * 0.5);
  }
  const trigZ = [];
  for (let i = 0; i < zs.length; i++) {
    trigZ.push(zs[i]);
    if (i < zs.length - 1) trigZ.push((zs[i] + zs[i + 1]) * 0.5);
  }

  const trigXGeo = new THREE.BoxGeometry(tw * 0.92, friezeH, 0.045);
  const trigZGeo = new THREE.BoxGeometry(0.045, friezeH, tw * 0.92);
  const imTX = new THREE.InstancedMesh(trigXGeo, blue, trigX.length * 2);
  const imTZ = new THREE.InstancedMesh(trigZGeo, blue, trigZ.length * 2);
  imTX.castShadow = false; imTX.userData.castShadow = false;
  imTZ.castShadow = false; imTZ.userData.castShadow = false;
  const dum = new THREE.Object3D();
  let k = 0;
  for (const sx of trigX) {
    for (const sgn of [-1, 1]) {
      dum.position.set(sx, yFriezeMid, sgn * (faceZ - 0.015));
      dum.updateMatrix();
      imTX.setMatrixAt(k++, dum.matrix);
    }
  }
  imTX.instanceMatrix.needsUpdate = true;
  group.add(imTX);

  k = 0;
  for (const sz of trigZ) {
    for (const sgn of [-1, 1]) {
      dum.position.set(sgn * (faceX - 0.015), yFriezeMid, sz);
      dum.updateMatrix();
      imTZ.setMatrixAt(k++, dum.matrix);
    }
  }
  imTZ.instanceMatrix.needsUpdate = true;
  group.add(imTZ);

  // Embossed gilded bronze votive shields along East (+Z) & West (-Z) architraves (matching AC Odyssey / Pausanias!)
  const shR = Math.min(0.56, D * 0.30);
  const shieldRimGeo = new THREE.CylinderGeometry(shR, shR * 1.04, 0.08, 20);
  shieldRimGeo.rotateX(Math.PI / 2);
  const shieldBossGeo = new THREE.SphereGeometry(shR * 0.68, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45);
  shieldBossGeo.rotateX(Math.PI / 2);
  for (const sgn of [-1, 1]) {
    for (let i = 0; i < xs.length - 1; i++) {
      const mx = (xs[i] + xs[i + 1]) * 0.5;
      const shGrp = new THREE.Group();
      shGrp.position.set(mx, colH + hA * 0.48, sgn * (faceZ + 0.04));
      if (sgn < 0) shGrp.rotation.y = Math.PI;
      const rim = new THREE.Mesh(shieldRimGeo, gold);
      rim.castShadow = false; rim.userData.castShadow = false;
      const boss = new THREE.Mesh(shieldBossGeo, bronze);
      boss.castShadow = false; boss.userData.castShadow = false;
      boss.scale.set(1, 1, 0.35);
      boss.position.z = 0.02;
      shGrp.add(rim, boss);
      group.add(shGrp);
    }
  }
}

/** Build a Classical Greek Stoa (stepped stylobate, Doric front colonnade, triglyph entablature, pedimented wings, gabled roof). */
function buildClassicalStoa({ name, enu, bearingDeg, W, D, colH = 5.4, wings = false, variant = 'pentelic', roofVariant = 'terracotta', wallTint = null }) {
  const g = makeSiteGroup(name, enu, bearingDeg, 0.6);
  const stone = wallTint ? marbleMaterial({ variant, tint: wallTint }) : marbleMaterial({ variant });
  const trimStone = marbleMaterial({ variant: 'weathered', tint: 0xcab89d });
  const roofMat = roofVariant === 'terracotta' ? monumentTiledRoofMaterial() : marbleMaterial({ variant: roofVariant });
  const blue = marbleMaterial({ variant: 'egyptian_blue', tint: 0x17395b });
  const red = marbleMaterial({ variant: 'cinnabar_red', tint: 0x6f2019 });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();

  addFoundationPodium(g, W, D, 7.0, -0.7, marbleMaterial({ variant: 'poros' }));
  addSteppedCrepidoma(g, W, D, 0.30, 3, 0.32, 0.34, stone);

  // Back wall (-Z) & side walls (-X, +X) with rhythmic anta pilasters; front colonnade opens toward +Z
  const wallH = colH + 0.65;
  addBox(g, W, wallH, 0.65, 0, wallH / 2 + 0.3, -D / 2 + 0.32, stone);
  addBox(g, 0.65, wallH, D, -W / 2 + 0.32, wallH / 2 + 0.3, 0, stone);
  addBox(g, 0.65, wallH, D, W / 2 - 0.32, wallH / 2 + 0.3, 0, stone);
  // Corner & exterior anta pilasters
  const nPil = Math.max(4, Math.round(W / 5.5));
  for (let i = 0; i <= nPil; i++) {
    const px = -W / 2 + 0.35 + (i / nPil) * (W - 0.7);
    addBox(g, 0.56, wallH, 0.24, px, wallH / 2 + 0.3, -D / 2 - 0.04, stone);
  }
  for (const sx of [-1, 1]) {
    addBox(g, 0.78, wallH, 0.78, sx * (W / 2 - 0.35), wallH / 2 + 0.3, D / 2 - 0.45, stone);
  }

  // Front Doric colonnade (InstancedMesh)
  const nCols = Math.max(4, Math.round(W / 2.65));
  const { geometry: colGeo } = columnGeometry({ order: 'doric', height: colH, detail: 0.6 });
  const im = new THREE.InstancedMesh(colGeo, stone, nCols);
  im.castShadow = true;
  im.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < nCols; i++) {
    const x = -W / 2 + 1.05 + (i / Math.max(1, nCols - 1)) * (W - 2.1);
    dummy.position.set(x, 0.3, D / 2 - 0.72);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  g.add(im);

  // Proper Doric Entablature: architrave, cinnabar taenia, recessed frieze with rhythmic Egyptian-blue triglyphs, overhanging geison cornice
  addBox(g, W + 0.2, 0.48, D + 0.1, 0, colH + 0.54, 0, stone);
  addBox(g, W + 0.30, 0.10, 0.14, 0, colH + 0.80, D / 2 - 0.48, red);
  addBox(g, W + 0.1, 0.54, D - 0.06, 0, colH + 1.08, 0, stone);
  const nTrig = Math.max(6, Math.round(W / 1.45));
  const trigGeo = new THREE.BoxGeometry(0.36, 0.48, 0.10);
  const trigIm = new THREE.InstancedMesh(trigGeo, blue, nTrig);
  for (let i = 0; i < nTrig; i++) {
    const tx = -W / 2 + 0.45 + (i / Math.max(1, nTrig - 1)) * (W - 0.9);
    dummy.position.set(tx, colH + 1.08, D / 2 - 0.47);
    dummy.updateMatrix();
    trigIm.setMatrixAt(i, dummy.matrix);
  }
  trigIm.instanceMatrix.needsUpdate = true;
  g.add(trigIm);
  // Overhanging geison cornice
  addBox(g, W + 0.95, 0.28, D + 0.95, 0, colH + 1.48, 0, stone);

  // Overhanging pitched terracotta roof with stone gable tympana, raking cornices & antefixes
  const ridgeH = Math.min(2.6, D * 0.22);
  addGabledRoof(g, W, D, colH + 1.62, ridgeH, roofMat, stone, { axis: 'X', overhang: 0.55, antefixes: true });

  // Recessed civic doorway centered on back wall
  addRecessedPortal(g, 2.2, Math.min(3.4, colH * 0.65), 0, 0.3, -D / 2 + 0.66, 0, stone, wood, bronze);

  // Optional projecting pedimented wings (Stoa of Zeus Eleutherios / Brauroneion Pi-plan)
  if (wings) {
    const wingW = Math.min(8.5, W * 0.22);
    const wingD = Math.min(7.5, D * 0.82);
    for (const side of [-1, 1]) {
      const wg = new THREE.Group();
      const wx = side * (W / 2 - wingW / 2);
      const wz = D / 2 + wingD / 2 - 0.35;
      wg.position.set(wx, 0, wz);

      addFoundationPodium(wg, wingW, wingD, 7.0, -0.7, marbleMaterial({ variant: 'poros' }));
      addSteppedCrepidoma(wg, wingW, wingD, 0.30, 3, 0.32, 0.32, stone);
      // Outer flank wall of wing with rhythmic pilasters so side views (View 1 Brauroneion!) never look blank
      addBox(wg, 0.62, wallH, wingD, side * (wingW / 2 - 0.31), wallH / 2 + 0.3, 0, stone);
      for (let p = 0; p <= 2; p++) {
        const pz = -wingD * 0.42 + (p / 2) * (wingD * 0.84);
        addBox(wg, 0.24, wallH, 0.56, side * (wingW / 2 + 0.04), wallH / 2 + 0.3, pz, trimStone);
      }
      // Front 4-column Doric porch + inner return column
      for (let k = 0; k < 4; k++) {
        const cx = -wingW / 2 + 0.72 + (k / 3) * (wingW - 1.44);
        const cm = new THREE.Mesh(colGeo, stone);
        cm.position.set(cx, 0.3, wingD / 2 - 0.62);
        cm.castShadow = true;
        cm.receiveShadow = true;
        wg.add(cm);
      }
      const innerCol = new THREE.Mesh(colGeo, stone);
      innerCol.position.set(-side * (wingW / 2 - 0.72), 0.3, 0);
      innerCol.castShadow = true;
      wg.add(innerCol);

      // Moulded Doric entablature + overhanging geison on wing
      addBox(wg, wingW + 0.2, 0.48, wingD + 0.2, 0, colH + 0.54, 0, stone);
      addBox(wg, wingW + 0.28, 0.10, 0.14, 0, colH + 0.80, wingD / 2 - 0.42, red);
      addBox(wg, wingW + 0.12, 0.54, wingD + 0.12, 0, colH + 1.08, 0, stone);
      for (let k = 0; k < 5; k++) {
        const tx = -wingW / 2 + 0.55 + (k / 4) * (wingW - 1.1);
        addBox(wg, 0.34, 0.48, 0.10, tx, colH + 1.08, wingD / 2 - 0.40, blue);
      }
      addBox(wg, wingW + 0.90, 0.28, wingD + 0.90, 0, colH + 1.48, 0, stone);

      // Real pitched pedimented roof on wing (NO flat terracotta box!)
      addGabledRoof(wg, wingW, wingD + 0.8, colH + 1.62, Math.min(1.9, wingW * 0.21), roofMat, stone, { axis: 'Z', overhang: 0.45, antefixes: false });
      g.add(wg);
    }
  }
  return g;
}

/** Build the Erechtheion (406 BCE, newly completed!) with SDF-sculpted Caryatids, Eleusinian frieze w/ relief figures & Ionic porches. */
function buildErechtheion() {
  const spec = MONUMENTS_406BCE.erechtheion;
  const g = makeSiteGroup('Erechtheion', spec.enu, spec.bearingDeg, 0.6);
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd4c4aa });
  const eleusinian = marbleMaterial({ variant: 'eleusinian' });
  const parian = marbleMaterial({ variant: 'parian', tint: 0xddd0ba });
  const roofMat = marbleMaterial({ variant: 'weathered', tint: 0xcabaa0 });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const W = spec.W, L = spec.L, H = spec.colH;
  addFoundationPodium(g, W + 4, L + 4, 8.0, -0.85, marbleMaterial({ variant: 'poros' }));
  addSteppedCrepidoma(g, W + 0.4, L + 0.4, 0.0, 3, 0.28, 0.36, pentelic);

  // Main cella body with base orthostate moulding & corner anta pilasters
  const cellaW = W - 1.2;
  const cellaL = L - 4.8;
  addBox(g, cellaW, H, cellaL, 0, H / 2, -1.4, pentelic);
  addBox(g, cellaW + 0.22, 0.35, cellaL + 0.22, 0, 0.18, -1.4, pentelic); // moulded base torus
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(g, 0.62, H, 0.62, sx * (cellaW * 0.5 - 0.15), H / 2, -1.4 + sz * (cellaL * 0.5 - 0.15), pentelic);
    }
  }

  // Iconic Engaged Ionic West Wall (4 engaged half-columns + recessed clerestory windows overlooking Pandroseion!)
  const { geometry: westCol } = columnGeometry({ order: 'ionic', height: H * 0.56, detail: 0.6 });
  addBox(g, cellaW + 0.16, 0.28, 0.40, 0, H * 0.42, -1.4 - cellaL * 0.5, pentelic);
  for (let i = 0; i < 4; i++) {
    const wx = -cellaW * 0.36 + (i / 3) * (cellaW * 0.72);
    const ec = new THREE.Mesh(westCol, pentelic);
    ec.position.set(wx, H * 0.44, -1.4 - cellaL * 0.5 - 0.06);
    ec.castShadow = true;
    g.add(ec);
  }
  for (let i = 0; i < 3; i++) {
    const wx = -cellaW * 0.24 + i * (cellaW * 0.24);
    // Subtle recessed stone-framed clerestory window (warm shaded stone, zero dark brown/red box patches!)
    addBox(g, 0.96, 1.65, 0.10, wx, H * 0.66, -1.4 - cellaL * 0.5 - 0.01, marbleMaterial({ variant: 'interior', tint: 0x6c6256 }), false);
    addBox(g, 1.16, 0.14, 0.16, wx, H * 0.66 + 0.88, -1.4 - cellaL * 0.5 - 0.03, pentelic, false);
    addBox(g, 1.16, 0.12, 0.16, wx, H * 0.66 - 0.86, -1.4 - cellaL * 0.5 - 0.03, pentelic, false);
  }

  // Full Ionic Entablature: 3-fascia architrave + DARK BLUE-BLACK ELEUSINIAN FRIEZE + dentils + overhanging corona cornice
  addBox(g, W - 0.55, 0.18, L - 0.35, 0, H + 0.09, 0, pentelic);
  addBox(g, W - 0.42, 0.20, L - 0.22, 0, H + 0.28, 0, pentelic);
  addBox(g, W - 0.28, 0.18, L - 0.08, 0, H + 0.47, 0, pentelic);
  // Iconic dark Eleusinian limestone frieze course wrapping the entire temple
  addBox(g, W - 0.48, 0.64, L - 0.32, 0, H + 0.88, 0, eleusinian);
  // Pinned white Parian marble sculptural relief appliques along the dark Eleusinian frieze!
  const relGeo = new THREE.BoxGeometry(0.32, 0.44, 0.10);
  const relGeoZ = new THREE.BoxGeometry(0.10, 0.44, 0.32);
  for (let i = 0; i < 9; i++) {
    const rx = -W * 0.40 + (i / 8) * (W * 0.80);
    for (const sgn of [-1, 1]) {
      const m = new THREE.Mesh(relGeo, parian);
      m.position.set(rx, H + 0.86, sgn * (L * 0.5 - 0.13));
      g.add(m);
    }
  }
  for (let i = 0; i < 15; i++) {
    const rz = -L * 0.44 + (i / 14) * (L * 0.88);
    for (const sgn of [-1, 1]) {
      const m = new THREE.Mesh(relGeoZ, parian);
      m.position.set(sgn * (W * 0.5 - 0.21), H + 0.86, rz);
      g.add(m);
    }
  }
  // Dentil molding + overhanging Ionic corona cornice
  addBox(g, W + 0.05, 0.14, L + 0.18, 0, H + 1.26, 0, pentelic);
  addBox(g, W + 0.65, 0.28, L + 0.78, 0, H + 1.46, 0, pentelic);

  // East Hexastyle Ionic Porch (+Z front)
  const { geometry: ionicCol } = columnGeometry({ order: 'ionic', height: H, detail: 0.7 });
  for (let i = 0; i < 6; i++) {
    const x = -W / 2 + 0.8 + (i / 5) * (W - 1.6);
    const c = new THREE.Mesh(ionicCol, pentelic);
    c.position.set(x, 0, L / 2 - 0.7);
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
  }
  addRecessedPortal(g, 2.4, 4.2, 0, 0.0, -1.4 + cellaL * 0.5 + 0.02, 0, pentelic, wood, bronze);

  // Monumental North Ionic Porch (projecting -X side, tall 7.6m columns + carved North Portal!)
  const { geometry: northCol } = columnGeometry({ order: 'ionic', height: H + 1.1, detail: 0.65 });
  const nx = -W / 2 - 3.6;
  const npGrp = new THREE.Group();
  npGrp.position.set(nx + 1.2, -0.4, -5.2);
  addSteppedCrepidoma(npGrp, 5.4, 8.8, 0.0, 3, 0.30, 0.34, pentelic);
  addFoundationPodium(npGrp, 6.2, 9.6, 5.0, -0.9, marbleMaterial({ variant: 'poros' }));
  g.add(npGrp);
  const northPos = [
    [nx, -8.8], [nx, -6.4], [nx, -4.0], [nx, -1.6],
    [nx + 2.2, -8.8], [nx + 2.2, -1.6],
  ];
  for (const [px, pz] of northPos) {
    const c = new THREE.Mesh(northCol, pentelic);
    c.position.set(px, -0.4, pz);
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
  }
  // North Porch Ionic entablature + Eleusinian frieze + gabled Parian roof
  addBox(g, 5.4, 0.42, 9.0, nx + 1.2, H + 0.90, -5.2, pentelic);
  addBox(g, 5.3, 0.60, 8.9, nx + 1.2, H + 1.40, -5.2, eleusinian);
  addBox(g, 6.0, 0.34, 9.6, nx + 1.2, H + 1.85, -5.2, pentelic);
  addGabledRoof(g, 5.6, 9.2, H + 2.02, 1.25, roofMat, pentelic, { axis: 'X', overhang: 0.35, antefixes: false });
  // Famous monumental carved North Doorway of the Erechtheion
  addRecessedPortal(g, 2.3, 4.6, -cellaW * 0.5 - 0.02, -0.2, -5.2, -Math.PI * 0.5, pentelic, wood, bronze);

  // South Porch of the Maidens (6 REAL SDF-sculpted Caryatids on +X side overlooking Parthenon!)
  const sx = W / 2 + 1.85;
  const czMid = -4.2;
  // Moulded podium with base plinth, ashlar die & overhanging coping cornice
  addBox(g, 4.0, 0.36, 5.6, sx, 0.18, czMid, pentelic);
  addBox(g, 3.6, 1.70, 5.2, sx, 1.20, czMid, pentelic);
  addBox(g, 3.95, 0.24, 5.55, sx, 2.16, czMid, pentelic);
  const podiumTopY = 2.28;

  // Subtle recessed inner porch shadow wall tucked strictly inside the Caryatid porch (zero corner protrusion!)
  addBox(g, 0.18, 2.35, 3.6, sx - 1.92, podiumTopY + 1.20, czMid, marbleMaterial({ variant: 'interior', tint: 0x5c5347 }), false);

  // 6 SDF-sculpted draped classical maiden figures (4 across +X front, 2 behind)
  const caryatidGeo = getSculptedFigureGeometry('koreStraps');
  const caryatidMat = getSculptedCaryatidMaterial();
  const caryatidPos = [
    [sx + 1.25, -6.1], [sx + 1.25, -4.85], [sx + 1.25, -3.55], [sx + 1.25, -2.3],
    [sx - 0.1, -6.1], [sx - 0.1, -2.3],
  ];
  const plinthGeo = new THREE.BoxGeometry(0.56, 0.16, 0.56);
  const kalathosGeo = new THREE.CylinderGeometry(0.28, 0.19, 0.24, 14);
  const abacusGeo = new THREE.BoxGeometry(0.56, 0.10, 0.56);
  for (const [cx, cz] of caryatidPos) {
    const pl = new THREE.Mesh(plinthGeo, pentelic);
    pl.position.set(cx, podiumTopY + 0.08, cz);
    pl.castShadow = true;
    g.add(pl);

    const maiden = new THREE.Mesh(caryatidGeo, caryatidMat);
    maiden.position.set(cx, podiumTopY + 0.16, cz);
    maiden.scale.setScalar(1.08); // ~2.16m tall sculpted Kore!
    maiden.rotation.y = Math.PI * 0.5; // Face +X toward the Parthenon!
    maiden.castShadow = true;
    maiden.receiveShadow = true;
    registerCaryatidMesh(maiden);
    g.add(maiden);

    // Carved Ionic kalathos basket capital & square abacus crowning each maiden's head
    const kal = new THREE.Mesh(kalathosGeo, parian);
    kal.position.set(cx, podiumTopY + 2.18, cz);
    g.add(kal);
    const ab = new THREE.Mesh(abacusGeo, pentelic);
    ab.position.set(cx, podiumTopY + 2.34, cz);
    g.add(ab);
  }
  // Multi-tiered Ionic entablature & coffered roof over the Caryatids (3 fasciae + disc-rosettes + dentils + corona)
  const cRoofY = podiumTopY + 2.39;
  addBox(g, 3.65, 0.24, 5.25, sx, cRoofY + 0.12, czMid, pentelic);
  addBox(g, 3.80, 0.22, 5.40, sx, cRoofY + 0.35, czMid, pentelic);
  addBox(g, 4.18, 0.26, 5.78, sx, cRoofY + 0.59, czMid, pentelic);
  // Subtle circular Ionic disc-rosettes along upper fascia of Caryatid entablature
  const discGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12);
  discGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const dz = czMid - 2.15 + (i / 5) * 4.30;
    const disc = new THREE.Mesh(discGeo, parian);
    disc.position.set(sx + 1.92, cRoofY + 0.35, dz);
    g.add(disc);
  }

  // Pitched Parian marble roof with carved pediments, raking cornices & gilded acroteria over main cella
  addGabledRoof(g, W, L, H + 1.60, 1.95, roofMat, pentelic, { axis: 'Z', overhang: 0.45, antefixes: true });
  for (const sgn of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 8), gold);
    fin.position.set(0, H + 4.05, sgn * (L * 0.5 + 0.2));
    g.add(fin);
  }

  // Pandroseion walled court (-Z west of Erechtheion) with coping capstones & carved entrance gate
  addBox(g, 11.2, 2.0, 0.48, 0, 1.0, -L / 2 - 12.0, pentelic);
  addBox(g, 11.5, 0.18, 0.68, 0, 2.08, -L / 2 - 12.0, pentelic);
  for (const sxW of [-5.5, 5.5]) {
    addBox(g, 0.48, 2.0, 12.0, sxW, 1.0, -L / 2 - 6.0, pentelic);
    addBox(g, 0.68, 0.18, 12.2, sxW, 2.08, -L / 2 - 6.0, pentelic);
  }
  // Carved Pandroseion gateway pier & lintel
  addBox(g, 0.55, 2.8, 0.65, -1.6, 1.4, -L / 2 - 12.0, pentelic);
  addBox(g, 0.55, 2.8, 0.65, 1.6, 1.4, -L / 2 - 12.0, pentelic);
  addBox(g, 4.1, 0.38, 0.85, 0, 2.95, -L / 2 - 12.0, pentelic);

  return g;
}

/** Build the Propylaea (Mnesikles) + Pinakotheke North Wing + South Wing + Stepped Panathenaic West Approach. */
function buildPropylaea() {
  const spec = MONUMENTS_406BCE.propylaea;
  const g = makeSiteGroup('Propylaea', spec.enu, spec.bearingDeg, 0.5);
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const eleusinian = marbleMaterial({ variant: 'eleusinian' });
  const poros = marbleMaterial({ variant: 'poros' });
  const terracotta = marbleMaterial({ variant: 'terracotta' });
  const blue = marbleMaterial({ variant: 'egyptian_blue', tint: 0x1b426a });
  const red = marbleMaterial({ variant: 'cinnabar_red', tint: 0x7d221a });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  addFoundationPodium(g, 46, 26, 10.0, -1.1, poros);
  // 4-step marble crepidoma (with iconic dark Eleusinian top step!)
  addSteppedCrepidoma(g, 24.0, 20.0, -0.25, 3, 0.30, 0.40, pentelic);
  addBox(g, 23.6, 0.26, 19.6, 0, -0.12, 0, eleusinian);

  // Dark Eleusinian limestone dado band on central gateway walls
  addBox(g, 0.95, 1.4, 18.0, -9.8, 0.7, 0, eleusinian);
  addBox(g, 0.95, 1.4, 18.0, 9.8, 0.7, 0, eleusinian);
  addBox(g, 0.95, 7.6, 18.0, -9.8, 5.2, 0, pentelic);
  addBox(g, 0.95, 7.6, 18.0, 9.8, 5.2, 0, pentelic);

  // Hexastyle Doric outer (+Z) and inner (-Z) facades
  const { geometry: doricCol } = columnGeometry({ order: 'doric', height: 8.81, detail: 0.65 });
  const xs = [-8.6, -5.2, -1.9, 1.9, 5.2, 8.6]; // Wider central Panathenaic roadway bay!
  for (const z of [9.0, -9.0]) {
    for (const x of xs) {
      const c = new THREE.Mesh(doricCol, pentelic);
      c.position.set(x, 0, z);
      c.castShadow = true;
      c.receiveShadow = true;
      g.add(c);
    }
  }
  // Interior Ionic columns flanking the central processional passage
  const { geometry: ionicCol } = columnGeometry({ order: 'ionic', height: 9.8, detail: 0.6 });
  for (const z of [4.2, 0.0, -4.2]) {
    for (const x of [-2.4, 2.4]) {
      const c = new THREE.Mesh(ionicCol, pentelic);
      c.position.set(x, 0, z);
      c.castShadow = true;
      g.add(c);
    }
  }

  // Central Propylaea Doric entablature (architrave + taenia + triglyph/metope frieze + overhanging geison)
  addBox(g, 21.8, 0.72, 20.4, 0, 9.17, 0, pentelic);
  for (const sgn of [-1, 1]) {
    addBox(g, 22.0, 0.12, 0.14, 0, 9.56, sgn * 10.22, red);
    for (let i = 0; i < 11; i++) {
      const tx = -9.6 + (i / 10) * 19.2;
      addBox(g, 0.52, 0.68, 0.12, tx, 9.95, sgn * 10.20, blue);
    }
  }
  addBox(g, 21.6, 0.74, 20.2, 0, 9.92, 0, pentelic);
  addBox(g, 22.8, 0.34, 21.4, 0, 10.46, 0, pentelic);
  // Gabled Pentelic marble roof with pediments, raking cornices & gilded palmette acroteria
  addGabledRoof(g, 22.0, 20.6, 10.63, 2.85, pentelic, pentelic, { axis: 'Z', overhang: 0.55, antefixes: true });
  for (const sgn of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.40, 1.35, 8), gold);
    fin.position.set(0, 14.0, sgn * 10.5);
    g.add(fin);
  }

  // Helper for articulated Doric Propylaea Wings (North Pinakotheke & South Wing — ZERO raw boxes!)
  const { geometry: wingCol } = columnGeometry({ order: 'doric', height: 6.2, detail: 0.6 });
  const buildPropylaeaWing = ({ wx, wz, ww, wd, openSide, isPinakotheke }) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.2, wz);

    addFoundationPodium(wg, ww + 1.0, wd + 1.0, 9.0, -1.0, poros);
    addSteppedCrepidoma(wg, ww, wd, 0.0, 3, 0.28, 0.36, pentelic);

    const wallH = 6.2;
    const t = 0.72;
    // Solid outer, back, and front walls with Eleusinian dark dado band
    addBox(wg, t, 1.1, wd, -openSide * (ww * 0.5 - t * 0.5), 0.55, 0, eleusinian);
    addBox(wg, t, wallH - 1.1, wd, -openSide * (ww * 0.5 - t * 0.5), 1.1 + (wallH - 1.1) * 0.5, 0, pentelic);
    addBox(wg, ww, 1.1, t, 0, 0.55, -wd * 0.5 + t * 0.5, eleusinian);
    addBox(wg, ww, wallH - 1.1, t, 0, 1.1 + (wallH - 1.1) * 0.5, -wd * 0.5 + t * 0.5, pentelic);
    addBox(wg, ww, 1.1, t, 0, 0.55, wd * 0.5 - t * 0.5, eleusinian);
    addBox(wg, ww, wallH - 1.1, t, 0, 1.1 + (wallH - 1.1) * 0.5, wd * 0.5 - t * 0.5, pentelic);

    // Corner anta pilasters on outer corners
    for (const sz of [-1, 1]) {
      addBox(wg, 0.92, wallH, 0.92, openSide * (ww * 0.5 - 0.48), wallH * 0.5, sz * (wd * 0.5 - 0.48), pentelic);
    }

    // 3 Fluted Doric columns in antis facing the central Panathenaic approach!
    for (let i = 0; i < 3; i++) {
      const cz = -wd * 0.30 + (i / 2) * (wd * 0.60);
      const col = new THREE.Mesh(wingCol, pentelic);
      col.position.set(openSide * (ww * 0.5 - 0.55), 0, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      wg.add(col);
    }

    // Pinakotheke interior partition wall with recessed bronze doorway & symmetrical gallery windows!
    if (isPinakotheke) {
      const innerX = openSide * (ww * 0.5 - 3.6);
      addBox(wg, 0.65, wallH, wd - 1.2, innerX, wallH * 0.5, 0, pentelic);
      addRecessedPortal(wg, 2.0, 3.8, innerX + openSide * 0.34, 0, 0, openSide > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, pentelic, wood, bronze);
      for (const wzOff of [-2.8, 2.8]) {
        addBox(wg, 0.25, 1.65, 1.15, innerX + openSide * 0.34, 3.2, wzOff, wood);
      }
      // Subtle exterior gallery windows on +Z front facade
      for (const wxOff of [-2.8, 2.8]) {
        addBox(wg, 1.25, 1.85, 0.22, wxOff, 3.6, wd * 0.5 + 0.02, wood);
        addBox(wg, 1.55, 0.20, 0.34, wxOff, 4.62, wd * 0.5 + 0.08, pentelic);
        addBox(wg, 1.55, 0.16, 0.30, wxOff, 2.62, wd * 0.5 + 0.06, pentelic);
      }
    }

    // Full Doric Entablature: architrave + cinnabar taenia + triglyph frieze + overhanging geison
    addBox(wg, ww + 0.25, 0.56, wd + 0.25, 0, wallH + 0.28, 0, pentelic);
    addBox(wg, ww + 0.34, 0.10, wd + 0.34, 0, wallH + 0.58, 0, red);
    addBox(wg, ww + 0.16, 0.58, wd + 0.16, 0, wallH + 0.90, 0, pentelic);
    for (let i = 0; i < 6; i++) {
      const tx = -ww * 0.42 + (i / 5) * (ww * 0.84);
      addBox(wg, 0.38, 0.52, 0.10, tx, wallH + 0.90, wd * 0.5 + 0.09, blue);
    }
    for (let i = 0; i < 5; i++) {
      const tz = -wd * 0.40 + (i / 4) * (wd * 0.80);
      addBox(wg, 0.10, 0.52, 0.38, openSide * (ww * 0.5 + 0.09), wallH + 0.90, tz, blue);
    }
    addBox(wg, ww + 1.0, 0.30, wd + 1.0, 0, wallH + 1.34, 0, pentelic);

    // Pitched gabled terracotta roof with raking stone cornices & ridge cap
    addGabledRoof(wg, ww, wd, wallH + 1.49, 1.75, terracotta, pentelic, { axis: 'X', overhang: 0.48, antefixes: true });
    g.add(wg);
  };

  // North Wing (Pinakotheke — projecting right/north in local -X, opening toward +X central ramp!)
  buildPropylaeaWing({ wx: -17.5, wz: 4.5, ww: 13.5, wd: 12.0, openSide: 1, isPinakotheke: true });
  // South Wing (truncated by Temple of Athena Nike sanctuary, opening toward -X central ramp!)
  buildPropylaeaWing({ wx: 15.5, wz: 4.8, ww: 9.8, wd: 10.2, openSide: -1, isPinakotheke: false });

  // Monumental Stepped Panathenaic West Approach Staircase & Grooved Processional Ramp ascending toward +Z outer porch
  const nFlights = 34;
  const rampStartZ = 10.6;
  const rampLen = 62.0;
  const totalDrop = 16.5;
  const stepD = rampLen / nFlights;
  const stepH = totalDrop / nFlights;
  const stairMat = marbleMaterial({ variant: 'pentelic', tint: 0xd2c4ac });
  const rampMat = marbleMaterial({ variant: 'limestone', tint: 0xb9aa92 });

  // Solid base wedge beneath staircase so it never floats on the Acropolis West slope
  const baseRamp = new THREE.Mesh(new THREE.BoxGeometry(12.2, 4.5, rampLen + 2.0), poros);
  baseRamp.position.set(0, -totalDrop * 0.5 - 2.3, rampStartZ + rampLen * 0.5);
  baseRamp.rotation.x = Math.atan2(totalDrop, rampLen);
  baseRamp.receiveShadow = true;
  g.add(baseRamp);

  // Stepped pedestrian marble stairs on both sides + central grooved chariot/processional incline
  const stairGeo = new THREE.BoxGeometry(3.4, stepH + 0.55, stepD + 0.14);
  const stairIm = new THREE.InstancedMesh(stairGeo, stairMat, nFlights * 2);
  stairIm.castShadow = true;
  stairIm.receiveShadow = true;
  const dum = new THREE.Object3D();
  let si = 0;
  for (let i = 0; i < nFlights; i++) {
    const sy = -0.55 - i * stepH;
    const sz = rampStartZ + (i + 0.5) * stepD;
    for (const side of [-1, 1]) {
      dum.position.set(side * 4.0, sy, sz);
      dum.rotation.set(0, 0, 0);
      dum.updateMatrix();
      stairIm.setMatrixAt(si++, dum.matrix);
    }
  }
  stairIm.instanceMatrix.needsUpdate = true;
  g.add(stairIm);

  // Central grooved Panathenaic processional way (between the flanking stairs)
  const centerRamp = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85, rampLen), rampMat);
  centerRamp.position.set(0, -totalDrop * 0.5 - 0.55, rampStartZ + rampLen * 0.5);
  centerRamp.rotation.x = Math.atan2(totalDrop, rampLen);
  centerRamp.receiveShadow = true;
  g.add(centerRamp);

  // Flanking sloped ashlar cheek walls bordering the Panathenaic staircase
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.2, rampLen + 1.0), pentelic);
    cheek.position.set(side * 6.05, -totalDrop * 0.5 + 0.25, rampStartZ + rampLen * 0.5);
    cheek.rotation.x = Math.atan2(totalDrop, rampLen);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    g.add(cheek);
  }

  return g;
}

/** Build a fluted Pre-Parthenon column drum geometry for Themistoclean North Wall spolia. */
function makeFlutedSpoliaDrumGeo(radius = 0.92, length = 3.2, flutes = 20) {
  const seg = flutes * 3;
  const geo = new THREE.CylinderGeometry(radius, radius, length, seg, 1, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > radius * 0.5) {
      const a = Math.atan2(z, x);
      const flute = Math.max(0, Math.cos(a * flutes));
      const nr = radius - 0.048 * Math.pow(flute, 1.4);
      pos.setXYZ(i, (x / r) * nr, y, (z / r) * nr);
    }
  }
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Build Acropolis Kimonian (South) & Themistoclean (North, w/ fluted spolia drums) Fortification Retaining Walls. */
function buildAcropolisWalls() {
  const g = new THREE.Group();
  g.name = 'AcropolisFortificationWalls';
  const wallMat = marbleMaterial({ variant: 'poros' });
  const capMat = marbleMaterial({ variant: 'pentelic', tint: 0xd4c5ab });
  const spoliaMat = marbleMaterial({ variant: 'pentelic' });
  const flutedDrumGeo = makeFlutedSpoliaDrumGeo(0.94, 3.4, 20);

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
    const wallH = 16.5;
    const yaw = -Math.atan2(dz, dx);

    const segGrp = new THREE.Group();
    segGrp.position.set(mx, hRim + 1.6, mz);
    segGrp.rotation.y = yaw;

    // 1. Battered lower stone plinth base (wider anchor into cliff bedrock)
    addBox(segGrp, len + 2.0, 5.5, 4.0, 0, -wallH + 2.75, 0, wallMat);
    // 2. Main ashlar fortification wall shaft
    addBox(segGrp, len + 1.6, wallH - 3.5, 3.0, 0, -wallH * 0.5 + 1.75, 0, wallMat);
    // 3. Projecting chamfered string-course / overhanging cornice capstone
    addBox(segGrp, len + 1.9, 0.55, 3.65, 0, -0.25, 0, capMat);
    // 4. Low battlement parapet along outer cliff rim (+Z or -Z depending on winding -> place twin low coping rails)
    addBox(segGrp, len + 1.7, 1.05, 0.72, 0, 0.52, -1.22, wallMat);
    addBox(segGrp, len + 1.85, 0.24, 0.94, 0, 1.12, -1.22, capMat);
    addBox(segGrp, len + 1.7, 0.55, 0.60, 0, 0.28, 1.24, wallMat);

    // 5. Protruding ashlar buttresses every ~16m with stepped weatherings/caps (breaks up flat wall planes!)
    const nBut = Math.max(2, Math.floor(len / 16.5));
    for (let b = 0; b < nBut; b++) {
      const bx = -len * 0.42 + (b / Math.max(1, nBut - 1)) * (len * 0.84);
      // Lower wide buttress toe
      addBox(segGrp, 2.6, 7.5, 4.8, bx, -wallH + 3.75, 0, wallMat);
      // Upper stepped buttress shaft
      addBox(segGrp, 2.2, wallH - 7.8, 4.1, bx, -4.2, 0, wallMat);
      // Buttress capstone
      addBox(segGrp, 2.45, 0.36, 4.45, bx, -0.32, 0, capMat);
    }

    // 6. Themistoclean North Wall: embed real fluted Pre-Parthenon column drums & Doric architrave spolia!
    if (i === 1 || i === 2) {
      for (let k = 0; k < 8; k++) {
        const bx = -len * 0.42 + (k / 7) * (len * 0.84);
        const d = new THREE.Mesh(flutedDrumGeo, spoliaMat);
        d.position.set(bx, -3.6, -0.35);
        d.castShadow = true;
        d.receiveShadow = true;
        segGrp.add(d);
      }
      // Embedded marble Doric architrave & triglyph spolia course just above the drums
      addBox(segGrp, len * 0.65, 1.15, 3.35, 0, -1.65, -0.15, spoliaMat);
    }

    g.add(segGrp);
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

  // Articulated 5th-c. TIMBER SKENE & PROSKENION on stepped stone breccia foundation (+Z south of orchestra)
  // Dressed on BOTH orchestra (-Z) AND South viewer-facing (+Z) facades with colonnade, 3 stage doors,
  // painted dramatic pinakes panels, timber eaves rafters, and overhanging pitched terracotta gabled roof!
  const blueBackdrop = marbleMaterial({ variant: 'egyptian_blue', tint: 0x1a3d61 });
  const ochre = marbleMaterial({ variant: 'ochre_gold', tint: 0xb68134 });
  const terracotta = marbleMaterial({ variant: 'terracotta', tint: 0x994426 });
  const trimStone = marbleMaterial({ variant: 'pentelic', tint: 0xd0bfa3 });
  const bronze = bronzeMaterial();

  const skeneZ = 21.0;
  const skeneW = 22.0;
  const skeneD = 5.0;
  const skeneH = 5.4;

  // Stepped stone foundation platform
  addBox(g, skeneW + 3.2, 0.55, skeneD + 2.8, 0, 0.15, skeneZ, poros);
  addBox(g, skeneW + 2.0, 0.45, skeneD + 1.8, 0, 0.65, skeneZ, trimStone);
  const floorY = 0.88;

  // Main timber skene stage-house core
  addBox(g, skeneW - 0.8, skeneH, skeneD - 0.6, 0, floorY + skeneH * 0.5, skeneZ, timber);

  // Orchestra-facing (-Z) & South viewer-facing (+Z) proskenion timber colonnades, 3 recessed stage doors & painted pinakes!
  for (const sgn of [-1, 1]) {
    const faceZ = skeneZ + sgn * (skeneD * 0.5 - 0.25);
    const colZ = skeneZ + sgn * (skeneD * 0.5 + 0.48);
    // Painted deep mineral Egyptian-blue scenic frieze backdrop
    addBox(g, skeneW - 1.6, skeneH - 1.0, 0.14, 0, floorY + skeneH * 0.52, faceZ + sgn * 0.02, blueBackdrop);

    // 3 Recessed Stage Doors (Central Royal Door + 2 flanking doors)
    addRecessedPortal(g, 2.4, 3.6, 0, floorY, faceZ + sgn * 0.06, sgn > 0 ? 0 : Math.PI, trimStone, timber, bronze);
    addRecessedPortal(g, 1.7, 3.0, -6.2, floorY, faceZ + sgn * 0.06, sgn > 0 ? 0 : Math.PI, trimStone, timber, bronze);
    addRecessedPortal(g, 1.7, 3.0, 6.2, floorY, faceZ + sgn * 0.06, sgn > 0 ? 0 : Math.PI, trimStone, timber, bronze);

    // Painted cinnabar-red & ochre dramatic pinakes panels between the doors
    for (const px of [-3.2, 3.2]) {
      addBox(g, 2.2, 2.4, 0.16, px, floorY + 2.6, faceZ + sgn * 0.06, red);
      addBox(g, 2.4, 0.14, 0.22, px, floorY + 3.85, faceZ + sgn * 0.08, ochre);
      addBox(g, 2.4, 0.14, 0.22, px, floorY + 1.35, faceZ + sgn * 0.08, ochre);
    }
    for (const px of [-9.0, 9.0]) {
      addBox(g, 2.0, 2.4, 0.16, px, floorY + 2.6, faceZ + sgn * 0.06, ochre);
    }

    // 8 Timber Proskenion Columns on carved stone bases supporting overhanging timber architrave
    for (let i = 0; i < 8; i++) {
      const cx = -skeneW * 0.46 + (i / 7) * (skeneW * 0.92);
      addBox(g, 0.54, 0.28, 0.54, cx, floorY + 0.14, colZ, trimStone);
      addBox(g, 0.34, skeneH - 0.5, 0.34, cx, floorY + skeneH * 0.5, colZ, timber);
      addBox(g, 0.56, 0.22, 0.56, cx, floorY + skeneH - 0.18, colZ, timber);
    }
    // Overhanging timber architrave beam & projecting rafter ends
    addBox(g, skeneW + 0.8, 0.44, 0.56, 0, floorY + skeneH + 0.14, colZ, timber);
  }

  // Timber cornice & overhanging pitched terracotta gabled roof with pediments, ridge beam & antefixes!
  const skeneRoofY = floorY + skeneH + 0.36;
  const skeneRoofGrp = addGabledRoof(g, skeneW + 1.0, skeneD + 1.6, skeneRoofY, 1.85, terracotta, trimStone, { axis: 'X', overhang: 0.55, antefixes: true });
  skeneRoofGrp.position.z = skeneZ;

  // Flanking sacrificial bronze braziers in the orchestra
  for (const side of [-1, 1]) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.32, 1.2, 10), bronze);
    br.position.set(side * 10.5, 0.8, 14.5);
    g.add(br);
  }
  // Timber mechane crane arm rising above the skene
  const crane = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 9.5), timber);
  crane.position.set(4.5, skeneRoofY + 2.2, 18.0);
  crane.rotation.x = 0.42;
  g.add(crane);

  return g;
}

/** Build a 4-sided pyramidal roof BufferGeometry with crisp planar-per-face UVs for clay_roof_tiles_02 PBR. */
function buildTiledPyramidRoofGeo(halfW, halfL, pyrH, tileScale = 0.42) {
  const apex = [0, pyrH, 0];
  const c0 = [-halfW, 0, halfL];
  const c1 = [halfW, 0, halfL];
  const c2 = [halfW, 0, -halfL];
  const c3 = [-halfW, 0, -halfL];
  const faces = [
    [c0, c1, apex, halfW * 2, Math.hypot(halfL, pyrH)],
    [c1, c2, apex, halfL * 2, Math.hypot(halfW, pyrH)],
    [c2, c3, apex, halfW * 2, Math.hypot(halfL, pyrH)],
    [c3, c0, apex, halfL * 2, Math.hypot(halfW, pyrH)],
  ];
  const pos = [];
  const uvArr = [];
  for (const [a, b, tip, baseLen, slopeLen] of faces) {
    pos.push(...a, ...b, ...tip);
    uvArr.push(0, 0, baseLen * tileScale, 0, baseLen * 0.5 * tileScale, slopeLen * tileScale);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Build the Odeion of Pericles (62.4 x 68.6 m hypostyle music hall with Doric perimeter portico & ribbed tiled pyramidal roof). */
function buildOdeionOfPericles() {
  const spec = MONUMENTS_406BCE.odeion_pericles;
  const g = makeSiteGroup('OdeionOfPericles', spec.enu, spec.bearingDeg, 0.5);
  const poros = marbleMaterial({ variant: 'poros' });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd4c5ab });
  const terracotta = monumentTiledRoofMaterial();
  const terracottaDark = monumentTiledRoofMaterial(0x78361f);
  const timber = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const W = spec.W, L = spec.L;
  const wallH = 8.4;
  addFoundationPodium(g, W + 2.4, L + 2.4, 12.0, -0.9, poros);
  addSteppedCrepidoma(g, W + 0.8, L + 0.8, 0.0, 3, 0.30, 0.42, poros);

  // Inner enclosure hall recessed behind perimeter portico
  const innerW = W - 5.2;
  const innerL = L - 5.2;
  addBox(g, innerW, wallH, innerL, 0, wallH * 0.5, 0, poros);

  // Rhythmic exterior stone pilasters along enclosure wall + monumental recessed timber portals
  for (let i = 0; i <= 8; i++) {
    const px = -innerW * 0.48 + (i / 8) * (innerW * 0.96);
    addBox(g, 0.72, wallH, 0.32, px, wallH * 0.5, innerL * 0.5 + 0.12, poros);
    addBox(g, 0.72, wallH, 0.32, px, wallH * 0.5, -innerL * 0.5 - 0.12, poros);
  }
  addRecessedPortal(g, 3.6, 5.2, 0, 0, innerL * 0.5 + 0.04, 0, pentelic, timber, bronze);
  addRecessedPortal(g, 3.2, 4.8, -innerW * 0.5 - 0.04, 0, 0, -Math.PI * 0.5, pentelic, timber, bronze);

  // Perimeter Doric Portico Colonnade (front +Z and flanking ±X sides)
  const { geometry: dCol } = columnGeometry({ order: 'doric', height: wallH - 1.2, detail: 0.45 });
  const colPositions = [];
  const nFront = 12;
  for (let i = 0; i < nFront; i++) {
    const cx = -W * 0.48 + (i / (nFront - 1)) * (W * 0.96);
    colPositions.push([cx, L * 0.48]);
    colPositions.push([cx, -L * 0.48]);
  }
  const nSide = 12;
  for (let i = 1; i < nSide - 1; i++) {
    const cz = -L * 0.48 + (i / (nSide - 1)) * (L * 0.96);
    colPositions.push([-W * 0.48, cz]);
    colPositions.push([W * 0.48, cz]);
  }
  const colIm = new THREE.InstancedMesh(dCol, pentelic, colPositions.length);
  colIm.castShadow = true;
  colIm.receiveShadow = true;
  const dum = new THREE.Object3D();
  for (let i = 0; i < colPositions.length; i++) {
    dum.position.set(colPositions[i][0], 0, colPositions[i][1]);
    dum.updateMatrix();
    colIm.setMatrixAt(i, dum.matrix);
  }
  colIm.instanceMatrix.needsUpdate = true;
  g.add(colIm);

  // Continuous moulded stone architrave, frieze & deep overhanging cornice
  addBox(g, W + 0.4, 0.72, L + 0.4, 0, wallH - 0.84, 0, pentelic);
  addBox(g, W + 0.2, 0.65, L + 0.2, 0, wallH - 0.16, 0, poros);
  addBox(g, W + 1.8, 0.42, L + 1.8, 0, wallH + 0.38, 0, pentelic);

  // Iconic Steep Multi-Tiered Ribbed Tiled Pyramidal Roof (planar-UV clay_roof_tiles_02 + stepped tile batten ribs!)
  const halfW = W * 0.5 + 1.0, halfL = L * 0.5 + 1.0;
  const pyrH = 14.5;
  const eaveY = wallH + 0.58;
  const peakY = eaveY + pyrH;
  const pyrGeo = buildTiledPyramidRoofGeo(halfW, halfL, pyrH, 0.85);
  const pyr = new THREE.Mesh(pyrGeo, terracotta);
  pyr.position.set(0, eaveY, 0);
  pyr.castShadow = true;
  pyr.receiveShadow = true;
  g.add(pyr);

  // 4 Prominent Terracotta Hip-Ridge Ribs + 3 stepped horizontal tile-course shadow collars breaking up the slope!
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p0 = new THREE.Vector3(sx * halfW, eaveY, sz * halfL);
      const p1 = new THREE.Vector3(0, peakY, 0);
      const mid = p0.clone().add(p1).multiplyScalar(0.5);
      const len = p0.distanceTo(p1);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.56, len), terracottaDark);
      rib.position.copy(mid);
      rib.lookAt(p1);
      rib.castShadow = true;
      g.add(rib);
    }
  }
  for (const frac of [0.22, 0.42, 0.72]) {
    const rw = halfW * 2 * (1 - frac) + 0.4;
    const rl = halfL * 2 * (1 - frac) + 0.4;
    addBox(g, rw, 0.24, rl, 0, eaveY + pyrH * frac, 0, terracottaDark);
  }

  // Stepped mid-roof timber eaves collar / clerestory ventilation ring
  const midY = eaveY + pyrH * 0.56;
  const midW = W * 0.46, midL = L * 0.46;
  addBox(g, midW, 1.35, midL, 0, midY, 0, timber);
  addBox(g, midW + 1.4, 0.38, midL + 1.4, 0, midY + 0.85, 0, pentelic);

  // Crowning Louvered Timber Oculus Lantern + Mini Pyramidal Tiled Roof Cap & Gilded Finial
  const lanY = peakY - 1.2;
  addBox(g, 7.6, 2.4, 7.6, 0, lanY + 1.2, 0, timber);
  addBox(g, 8.6, 0.36, 8.6, 0, lanY + 2.55, 0, pentelic);
  const lanRoof = new THREE.Mesh(buildTiledPyramidRoofGeo(4.6, 4.6, 3.2, 0.50), terracottaDark);
  lanRoof.position.set(0, lanY + 2.72, 0);
  lanRoof.castShadow = true;
  g.add(lanRoof);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.4, 8), gold);
  fin.position.set(0, lanY + 6.4, 0);
  g.add(fin);

  return g;
}

/** Build the Agora Tholos / Skias (18.3m dia. Prytaneis hall with crepidoma, pilasters, framed windows, ribbed roof & East porch). */
function buildAgoraTholos() {
  const spec = MONUMENTS_406BCE.tholos;
  const g = makeSiteGroup('AgoraTholos', spec.enu, spec.bearingDeg, 0.3);
  const poros = marbleMaterial({ variant: 'poros' });
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const terracotta = marbleMaterial({ variant: 'terracotta' });
  const terracottaDark = marbleMaterial({ variant: 'terracotta', tint: 0x76341d });
  const red = marbleMaterial({ variant: 'cinnabar_red', tint: 0x7e241c });
  const blue = marbleMaterial({ variant: 'egyptian_blue', tint: 0x1e476e });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const R = spec.radius;
  addFoundationPodium(g, R * 2.2, R * 2.2, 5.0, -0.75, poros);
  // 3-step circular crepidoma
  for (let i = 0; i < 3; i++) {
    const sr = R + (2 - i) * 0.42 + 0.15;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(sr, sr, 0.28, 36), pentelic);
    st.position.y = -0.58 + i * 0.28;
    st.castShadow = true;
    st.receiveShadow = true;
    g.add(st);
  }

  // Circular stone rotunda drum + cinnabar dado + moulded base & entablature cornice
  const wallH = 5.6;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, wallH, 36), poros);
  cyl.position.y = wallH * 0.5 + 0.12;
  cyl.castShadow = true;
  cyl.receiveShadow = true;
  g.add(cyl);
  const dado = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.08, R + 0.08, 1.05, 36), red);
  dado.position.y = 0.65;
  g.add(dado);
  const architrave = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.16, R + 0.12, 0.42, 36), pentelic);
  architrave.position.y = wallH + 0.15;
  g.add(architrave);
  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.52, R + 0.24, 0.34, 36), pentelic);
  cornice.position.y = wallH + 0.52;
  cornice.castShadow = true;
  g.add(cornice);

  // Rhythmic stone pilasters & framed shuttered windows around the rotunda (skipping East porch angle = 0)
  const nBays = 12;
  for (let i = 0; i < nBays; i++) {
    const a = (i / nBays) * Math.PI * 2;
    // Pilaster between windows
    const pa = a + Math.PI / nBays;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH, 0.24), pentelic);
    pil.position.set(Math.cos(pa) * (R + 0.04), wallH * 0.5 + 0.12, Math.sin(pa) * (R + 0.04));
    pil.rotation.y = -pa + Math.PI * 0.5;
    pil.castShadow = true;
    g.add(pil);

    if (i === 0) continue; // East entrance porch sits at angle 0 (+X)
    const wg = new THREE.Group();
    wg.position.set(Math.cos(a) * R, 3.25, Math.sin(a) * R);
    wg.rotation.y = -a + Math.PI * 0.5;
    addBox(wg, 1.12, 1.82, 0.18, 0, 0, 0.02, blue);
    addBox(wg, 1.48, 0.20, 0.32, 0, 1.02, 0.08, pentelic); // lintel
    addBox(wg, 1.44, 0.16, 0.28, 0, -0.98, 0.06, pentelic); // sill
    g.add(wg);
  }

  // Projecting East Prostyle Doric Entrance Porch (+X)
  const porchGrp = new THREE.Group();
  porchGrp.position.set(R + 1.1, 0.12, 0);
  porchGrp.rotation.y = Math.PI * 0.5;
  addSteppedCrepidoma(porchGrp, 5.2, 3.2, 0.0, 3, 0.28, 0.30, pentelic);
  const { geometry: thCol } = columnGeometry({ order: 'doric', height: wallH - 0.4, detail: 0.55 });
  for (const cx of [-2.0, -0.7, 0.7, 2.0]) {
    const c = new THREE.Mesh(thCol, pentelic);
    c.position.set(cx, 0, 1.15);
    c.castShadow = true;
    porchGrp.add(c);
  }
  addBox(porchGrp, 5.4, 0.65, 3.4, 0, wallH - 0.05, 0, pentelic);
  addGabledRoof(porchGrp, 5.4, 3.6, wallH + 0.28, 1.15, terracotta, pentelic, { axis: 'Z', overhang: 0.35, antefixes: false });
  addRecessedPortal(porchGrp, 1.9, 3.4, 0, 0, -1.05, 0, pentelic, wood, bronze);
  g.add(porchGrp);

  // Conical terracotta roof with 16 radial ridge ribs & gilded finial
  const roofH = 4.4;
  const roofBaseY = wallH + 0.68;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(R + 1.05, roofH, 36), terracotta);
  roof.position.y = roofBaseY + roofH * 0.5;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.cos(a) * (R + 1.0), roofBaseY, Math.sin(a) * (R + 1.0));
    const p1 = new THREE.Vector3(0, roofBaseY + roofH, 0);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, p0.distanceTo(p1)), terracottaDark);
    rib.position.copy(p0).add(p1).multiplyScalar(0.5);
    rib.lookAt(p1);
    g.add(rib);
  }
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.35, 10), gold);
  finial.position.y = roofBaseY + roofH + 0.55;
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

/** Build the Chalkotheke (406 BCE Bronze Treasury Hall — hall only without 4th-c. N portico, w/ pilasters, cornice & bronze portal). */
function buildChalkotheke() {
  const spec = MONUMENTS_406BCE.chalkotheke;
  const g = makeSiteGroup('Chalkotheke', spec.enu, spec.bearingDeg, 0.35);
  const poros = marbleMaterial({ variant: 'poros' });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd8c9b0 });
  const terracotta = marbleMaterial({ variant: 'terracotta' });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();

  const W = spec.W, L = spec.L, H = 6.2;
  addFoundationPodium(g, W + 1.8, L + 1.8, 7.0, -0.8, poros);
  addSteppedCrepidoma(g, W, L, 0.0, 3, 0.28, 0.36, pentelic);

  // Main ashlar treasury hall body + base orthostate plinth
  addBox(g, W, H, L, 0, H * 0.5, 0, poros);
  addBox(g, W + 0.24, 0.42, L + 0.24, 0, 0.21, 0, pentelic);

  // Rhythmic projecting stone anta pilasters along all 4 walls (eliminates blank box look!)
  const nL = 9;
  for (let i = 0; i <= nL; i++) {
    const pz = -L * 0.5 + 0.45 + (i / nL) * (L - 0.9);
    addBox(g, 0.26, H, 0.68, -W * 0.5 - 0.08, H * 0.5, pz, pentelic);
    addBox(g, 0.26, H, 0.68, W * 0.5 + 0.08, H * 0.5, pz, pentelic);
  }
  const nW = 4;
  for (let i = 0; i <= nW; i++) {
    const px = -W * 0.5 + 0.45 + (i / nW) * (W - 0.9);
    addBox(g, 0.68, H, 0.26, px, H * 0.5, -L * 0.5 - 0.08, pentelic);
    addBox(g, 0.68, H, 0.26, px, H * 0.5, L * 0.5 + 0.08, pentelic);
  }

  // Moulded architrave, frieze & overhanging geison cornice
  addBox(g, W + 0.36, 0.44, L + 0.36, 0, H + 0.22, 0, pentelic);
  addBox(g, W + 0.24, 0.48, L + 0.24, 0, H + 0.68, 0, poros);
  addBox(g, W + 1.05, 0.30, L + 1.05, 0, H + 1.06, 0, pentelic);

  // Recessed monumental bronze-studded treasury doors on North face (-X in local coords since bearing=78° faces ENE)
  addRecessedPortal(g, 3.0, 4.4, -W * 0.5 - 0.04, 0.0, 0, -Math.PI * 0.5, pentelic, wood, bronze);
  addRecessedPortal(g, 2.6, 4.0, 0, 0.0, L * 0.5 + 0.04, 0, pentelic, wood, bronze);

  // Overhanging gabled terracotta roof with stone pediments, raking cornices, ridge beam & antefixes
  addGabledRoof(g, W, L, H + 1.21, 2.35, terracotta, pentelic, { axis: 'Z', overhang: 0.58, antefixes: true });
  return g;
}

/** Build an articulated Classical civic building or walled sanctuary courtyard (ZERO bare boxes!). */
function buildCivicHall({ name, enu, bearingDeg, W, L, H = 5.8, variant = 'poros', courtyard = false, porch = false }) {
  const g = makeSiteGroup(name, enu, bearingDeg, 0.3);
  const stone = marbleMaterial({ variant });
  const trim = marbleMaterial({ variant: 'pentelic', tint: 0xd0c0a6 });
  const roof = monumentTiledRoofMaterial();
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  addFoundationPodium(g, W + 1.2, L + 1.2, 6.0, -0.6, marbleMaterial({ variant: 'limestone' }));

  if (courtyard) {
    // Articulated walled precinct / peristyle courtyard with stepped plinth, corner piers, coping & gateway portal
    addSteppedCrepidoma(g, W, L, 0.0, 2, 0.24, 0.30, trim);
    const t = 1.1;
    addBox(g, W, H, t, 0, H / 2, -L / 2 + t / 2, stone);
    addBox(g, W, H, t, 0, H / 2, L / 2 - t / 2, stone);
    addBox(g, t, H, L, -W / 2 + t / 2, H / 2, 0, stone);
    addBox(g, t, H, L, W / 2 - t / 2, H / 2, 0, stone);
    // Moulded stone coping & pitched terracotta wall-caps
    addBox(g, W + 0.35, 0.22, t + 0.35, 0, H + 0.11, -L / 2 + t / 2, trim);
    addBox(g, W + 0.35, 0.22, t + 0.35, 0, H + 0.11, L / 2 - t / 2, trim);
    addBox(g, t + 0.35, 0.22, L + 0.35, -W / 2 + t / 2, H + 0.11, 0, trim);
    addBox(g, t + 0.35, 0.22, L + 0.35, W / 2 - t / 2, H + 0.11, 0, trim);
    addBox(g, W + 0.5, 0.36, t + 0.55, 0, H + 0.38, -L / 2 + t / 2, roof);
    addBox(g, W + 0.5, 0.36, t + 0.55, 0, H + 0.38, L / 2 - t / 2, roof);
    // Pedimented entry gateway on +Z front wall
    addRecessedPortal(g, Math.min(2.4, W * 0.24), Math.min(3.0, H * 0.78), 0, 0, L / 2 + 0.04, 0, trim, wood, bronze);
  } else {
    addSteppedCrepidoma(g, W, L, 0.0, 3, 0.26, 0.34, trim);
    addBox(g, W, H, L, 0, H / 2, 0, stone);
    // Corner & bay anta pilasters
    const nX = Math.max(2, Math.round(W / 5.5));
    for (let i = 0; i <= nX; i++) {
      const px = -W * 0.5 + 0.35 + (i / nX) * (W - 0.7);
      addBox(g, 0.52, H, 0.22, px, H * 0.5, -L * 0.5 - 0.06, trim);
      addBox(g, 0.52, H, 0.22, px, H * 0.5, L * 0.5 + 0.06, trim);
    }
    const nZ = Math.max(2, Math.round(L / 5.5));
    for (let i = 0; i <= nZ; i++) {
      const pz = -L * 0.5 + 0.35 + (i / nZ) * (L - 0.7);
      addBox(g, 0.22, H, 0.52, -W * 0.5 - 0.06, H * 0.5, pz, trim);
      addBox(g, 0.22, H, 0.52, W * 0.5 + 0.06, H * 0.5, pz, trim);
    }
    // Moulded stone entablature & overhanging cornice
    addBox(g, W + 0.30, 0.42, L + 0.30, 0, H + 0.21, 0, trim);
    addBox(g, W + 0.90, 0.28, L + 0.90, 0, H + 0.56, 0, trim);
    // Overhanging gabled terracotta roof with pediments, raking cornices & ridge cap
    addGabledRoof(g, W, L, H + 0.70, Math.min(2.8, W * 0.17), roof, trim, { axis: 'Z', overhang: 0.52, antefixes: true });
    // Recessed bronze-studded portal
    addRecessedPortal(g, Math.min(2.6, W * 0.22), Math.min(3.8, H * 0.65), 0, 0, L * 0.5 + 0.04, 0, trim, wood, bronze);

    // Optional prostyle Doric columned front porch (New & Old Bouleuterion!)
    if (porch) {
      const pD = 4.0;
      const pW = Math.min(W * 0.75, 13.5);
      const pg = new THREE.Group();
      pg.position.set(0, 0, L * 0.5 + pD * 0.5);
      addFoundationPodium(pg, pW + 1.0, pD + 1.0, 6.0, -0.6, marbleMaterial({ variant: 'limestone' }));
      addSteppedCrepidoma(pg, pW, pD, 0.0, 3, 0.26, 0.32, trim);
      const { geometry: pCol } = columnGeometry({ order: 'doric', height: H - 0.2, detail: 0.55 });
      const nC = Math.max(4, Math.round(pW / 2.6));
      for (let i = 0; i < nC; i++) {
        const cx = -pW * 0.44 + (i / (nC - 1)) * (pW * 0.88);
        const cm = new THREE.Mesh(pCol, trim);
        cm.position.set(cx, 0, pD * 0.5 - 0.55);
        cm.castShadow = true;
        pg.add(cm);
      }
      addBox(pg, pW + 0.3, 0.55, pD + 0.2, 0, H + 0.08, 0, trim);
      addBox(pg, pW + 0.85, 0.26, pD + 0.75, 0, H + 0.48, 0, trim);
      addGabledRoof(pg, pW, pD + 0.4, H + 0.61, Math.min(1.85, pW * 0.16), roof, trim, { axis: 'Z', overhang: 0.40, antefixes: false });
      g.add(pg);
    }
  }
  return g;
}

// Flora moved to src/world/athens_flora.js (owned by flora-botanical)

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
    disableTempleGoldShadows(grp);
    addFoundationPodium(grp, s.W + 3.0, s.L + 3.0, 9.0, -1.5, marbleMaterial({ variant: 'poros' }));
    addDoricPolychromyBands(grp, s.W, s.L, s.colH, 8, 17);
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
    disableTempleGoldShadows(grp);
    // Articulated stepped ashlar Mycenaean/Classical Nike Bastion + overhanging cornice + sculpted Nike Parapet
    const bastionMat = marbleMaterial({ variant: 'poros' });
    const trimMat = marbleMaterial({ variant: 'pentelic' });
    const parapetMat = marbleMaterial({ variant: 'parian' });
    addBox(grp, 12.6, 8.5, 15.0, 0, -10.5, 0, bastionMat);
    addBox(grp, 11.4, 5.5, 13.8, 0, -3.6, 0, bastionMat);
    addBox(grp, 12.1, 0.42, 14.5, 0, -0.85, 0, trimMat); // Bastion cornice capstone
    addBox(grp, 11.4, 1.05, 0.28, 0, -0.20, -6.5, parapetMat);
    addBox(grp, 11.6, 0.16, 0.44, 0, 0.38, -6.5, trimMat);
    addBox(grp, 0.28, 1.05, 13.5, 5.6, -0.20, 0, parapetMat);
    addBox(grp, 0.44, 0.16, 13.7, 5.6, 0.38, 0, trimMat);
    addBox(grp, 0.28, 1.05, 13.5, -5.6, -0.20, 0, parapetMat);
    addBox(grp, 0.44, 0.16, 13.7, -5.6, 0.38, 0, trimMat);
    root.add(grp);
  }

  // Athena Promachos sculpted version in src/world/athens_sculptures.js

  // Brauroneion Pi-Stoa (warm weathered ashlar so View 1 center-left never reads chalk-white!), Chalkotheke (hall only!), Arrephorion, Great Altar of Athena, Zeus Polieus
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.brauroneion, colH: 4.5, wings: true, variant: 'poros', wallTint: 0xcab89c }));
  root.add(buildChalkotheke());
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.arrephorion, H: 4.8, variant: 'pentelic' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.zeus_polieus, H: 3.4, variant: 'poros', courtyard: true }));
  {
    const a = MONUMENTS_406BCE.great_altar_athena;
    const g = makeSiteGroup('GreatAltarOfAthena', a.enu, a.bearingDeg, 0.1);
    const m = marbleMaterial({ variant: 'pentelic' });
    const parian = marbleMaterial({ variant: 'parian' });
    const bronze = bronzeMaterial();
    addSteppedCrepidoma(g, a.W + 0.6, a.L + 0.6, 0.65, 3, 0.24, 0.36, m);
    addBox(g, a.W, 1.35, a.L, 0, 1.32, 0, m);
    addBox(g, a.W + 0.55, 0.28, a.L + 0.55, 0, 2.12, 0, parian);
    // Classical Ionic altar volute bolsters along both ends
    const bolGeo = new THREE.CylinderGeometry(0.32, 0.32, a.W + 0.4, 14);
    bolGeo.rotateZ(Math.PI / 2);
    for (const sgn of [-1, 1]) {
      const b = new THREE.Mesh(bolGeo, parian);
      b.position.set(0, 2.38, sgn * (a.L * 0.5 - 0.15));
      b.castShadow = true;
      g.add(b);
    }
    // Bronze sacrificial altar grill table
    addBox(g, a.W * 0.72, 0.14, a.L * 0.72, 0, 2.32, 0, bronze);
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
    disableTempleGoldShadows(grp);
    addFoundationPodium(grp, s.W + 2.4, s.L + 2.4, 7.0, -1.0);
    addDoricPolychromyBands(grp, s.W, s.L, s.colH, 6, 13);
    root.add(grp);
  }

  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.royal_stoa, colH: 4.5, variant: 'poros' }));
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.stoa_zeus, colH: 5.8, wings: true, variant: 'pentelic' }));
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.stoa_poikile, colH: 6.0, variant: 'poros' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.old_bouleuterion_metroon, H: 6.4, variant: 'poros', porch: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.new_bouleuterion, H: 7.2, variant: 'poros', porch: true }));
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
  {
    const oly = buildUnfinishedOlympieion();
    disableShadowCast(oly); // Distant Ilissos site: skip shadow-pass tris
    root.add(oly);
  }

  // Temple of Apollo Delphinios (distant Ilissos temple — skip shadow-pass tris for >=30 FPS!)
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
    disableShadowCast(grp);
    root.add(grp);
  }

  // Temple of Artemis Agrotera (distant Ilissos temple — skip shadow-pass tris for >=30 FPS!)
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
    disableShadowCast(grp);
    root.add(grp);
  }

  // ---- 5. MEDITERRANEAN ATTICA FLORA ----
  root.add(buildAtticaFlora());

  return root;
}

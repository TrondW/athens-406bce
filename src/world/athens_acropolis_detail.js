// Acropolis Look-Dev Dressing & Sculptural Hero Sanctuary (406 BCE):
//   - Calls buildAcropolisSculptures() (SDF Athena Promachos, Parthenon East/West Pediments,
//     sculpted draped votive & honorific statues, gadrooned bronze braziers w/ TSL fire, sculpted urns)
//   - High-resolution Athenian Owl Banners (reusing src/props/bannerArt.js!) with folded cloth,
//     bronze crossbars & acorn finials draped on Parthenon & Propylaea colonnades
//   - Refined stratified warm-ochre Attic karst cliff outcrops (zero monument/wall clipping)
//   - Flush terrain-conforming Panathenaic marble flagstones & sanctuary forecourt paving
//   - Carved double-bellied marble balustrades along Acropolis terrace overlooks
import * as THREE from 'three/webgpu';
import { drawBanner } from '../props/bannerArt.js';
import { balustradeGeometry } from '../arch/elements.js';
import { columnInfo } from '../arch/orders.js';
import { columnAxes } from '../arch/temple.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { heightAt, normalAt } from './athens_heightfield.js';
import { buildAcropolisSculptures } from './athens_sculptures.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';

// ---------------------------------------------------------------------------
// 1. REFINED STRATIFIED ATTIC KARST CLIFF OUTCROPS (ZERO MONUMENT CLIPPING!)
// ---------------------------------------------------------------------------
function makeStratifiedKarstGeo(seed, strataFreq, tallY) {
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    // Steeply fractured Attic limestone cliff buttress: wider talus base, faceted vertical ribs, subtle strata
    const rib = 0.86 + 0.24 * Math.abs(Math.sin(Math.atan2(z, x) * 3.5 + seed + y * 1.3));
    const strata = 1.0 + 0.08 * Math.sin(y * strataFreq + x * 1.9 + seed);
    const taper = y > 0 ? (1.0 - 0.34 * y) : (1.0 - 0.18 * y); // wider anchored base, tapered crest (zero mushroom cap!)
    pos.setXYZ(i, x * rib * strata * taper, y * tallY, z * rib * strata * taper);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildAcropolisKarstCrags() {
  const g = new THREE.Group();
  g.name = 'acropolis-karst-crags';
  const rnd = mulberry32(4060156);

  const geoUpper = makeStratifiedKarstGeo(1.1, 8.5, 1.05);
  const geoLower = makeStratifiedKarstGeo(3.7, 6.5, 1.18);
  // Earthy weathered Attic cliff limestone tones matching the bedrock slope cleanly
  const rockLight = marbleMaterial({ variant: 'limestone', tint: 0xa18e73, roughness: 0.86 });
  const rockDark = marbleMaterial({ variant: 'limestone', tint: 0x897860, roughness: 0.90 });

  const upperSpots = [];
  const lowerSpots = [];

  const angRot = (-8.0 * Math.PI) / 180;
  const ca = Math.cos(angRot), sa = Math.sin(angRot);

  for (let i = 0; i < 340; i++) {
    const theta = (i / 340) * Math.PI * 2 + (rnd() - 0.5) * 0.025;
    // Leave West Panathenaic approach ramp & Propylaea approach wide open
    const diffW = Math.abs(Math.atan2(Math.sin(theta - Math.PI), Math.cos(theta - Math.PI)));
    if (diffW < 0.40) continue;

    const tier = i % 3;
    // Seat cliff buttresses snugly INTO the steep dropoff just outside the retaining walls
    const rx = 149 + tier * 11 + (rnd() - 0.5) * 6;
    const rz = (66 + 10 * Math.max(0, Math.cos(theta))) + tier * 9 + (rnd() - 0.5) * 5;
    const ax = Math.cos(theta) * rx;
    const az = Math.sin(theta) * rz;
    const wx = ax * ca + az * sa - 38.0;
    const wz = -ax * sa + az * ca - 4.0;

    // Strict exclusions: Theatre of Dionysus, Odeion, Nike Bastion, Asclepieion, Erechtheion, Propylaea
    if (Math.hypot(wx - 92, wz - 101) < 62) continue;
    if (Math.hypot(wx - 178, wz - 121) < 55) continue;
    if (Math.hypot(wx + 167, wz - 1.5) < 32) continue;
    if (Math.hypot(wx + 144, wz + 24) < 36) continue;
    if (Math.hypot(wx + 31, wz - 71) < 30) continue;
    if (Math.hypot(wx + 23, wz + 65) < 34) continue;

    const wy = heightAt(wx, wz);
    const sy = 6.2 + rnd() * 6.5;
    // Anchor deep into the slope while capping crowns strictly below fortification wall parapet
    const maxCenterY = 135.0 - tier * 8.5 - sy * 0.65;
    const y = Math.min(wy - sy * 0.42 - tier * 1.2, maxCenterY);

    const spot = {
      x: wx,
      y,
      z: wz,
      sx: 5.5 + rnd() * 5.8,
      sy,
      sz: 5.2 + rnd() * 5.5,
      ry: theta + Math.PI * 0.5 + (rnd() - 0.5) * 0.5,
      rx: (rnd() - 0.5) * 0.14,
      rz: (rnd() - 0.5) * 0.14,
    };
    if (tier === 0) upperSpots.push(spot);
    else lowerSpots.push(spot);
  }

  const addRockMesh = (geo, mat, list, name) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.name = name;
    im.castShadow = true;
    im.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(s.rx, s.ry, s.rz);
      dummy.scale.set(s.sx, s.sy, s.sz);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    g.add(im);
  };

  addRockMesh(geoUpper, rockLight, upperSpots, 'acropolis:karst-upper-ledges');
  addRockMesh(geoLower, rockDark, lowerSpots, 'acropolis:karst-lower-crags');
  return g;
}

// ---------------------------------------------------------------------------
// 2. FLUSH TERRAIN-CONFORMING PANATHENAIC STONE PAVING & SANCTUARY FORECOURT
// ---------------------------------------------------------------------------
function buildAcropolisPavingTerraces() {
  const g = new THREE.Group();
  g.name = 'acropolis-paving-terraces';

  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xdccfb9 });
  const limestone = marbleMaterial({ variant: 'poros', tint: 0xcab99e });
  const rnd = mulberry32(4060211);

  // Align a flagstone slab cleanly to local terrain normal with deep skirt so corners never float on slopes
  const up = new THREE.Vector3(0, 1, 0);
  const nVec = new THREE.Vector3();
  const qSlope = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();
  const M = new THREE.Matrix4();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();

  const slabGeo = new THREE.BoxGeometry(1.0, 0.78, 1.0);
  const curbGeo = new THREE.BoxGeometry(1.0, 0.82, 0.44);
  const flagMats = [];
  const curbMats = [];

  const pushSlab = (x, z, w, d, yaw, sink = 0.34) => {
    const y = heightAt(x, z);
    const [nx, ny, nz] = normalAt(x, z, 2.5);
    nVec.set(nx, ny, nz).normalize();
    qSlope.setFromUnitVectors(up, nVec);
    qYaw.setFromAxisAngle(up, yaw);
    qSlope.multiply(qYaw);
    P.set(x, y - sink, z);
    S.set(w, 1.0, d);
    M.compose(P, qSlope, S);
    flagMats.push(M.clone());
  };

  const pushCurb = (x, z, len, yaw) => {
    const y = heightAt(x, z);
    const [nx, ny, nz] = normalAt(x, z, 2.5);
    nVec.set(nx, ny, nz).normalize();
    qSlope.setFromUnitVectors(up, nVec);
    qYaw.setFromAxisAngle(up, yaw);
    qSlope.multiply(qYaw);
    P.set(x, y - 0.28, z);
    S.set(len, 1.0, 1.0);
    M.compose(P, qSlope, S);
    curbMats.push(M.clone());
  };

  // Smooth Panathenaic Way spine from Propylaea inner exit -> past Athena Promachos ->
  // along Parthenon North flank -> curving toward Parthenon East front & Great Altar
  const spine = [
    [-131, -24],
    [-116, -26],
    [-102, -29],
    [-86, -34],
    [-68, -34],
    [-48, -32],
    [-26, -34],
    [-4, -36],
    [18, -34],
    [34, -22],
    [36, -6],
  ];

  for (let s = 0; s < spine.length - 1; s++) {
    const [x0, z0] = spine[s];
    const [x1, z1] = spine[s + 1];
    const dx = x1 - x0, dz = z1 - z0;
    const segLen = Math.hypot(dx, dz);
    const dirX = dx / segLen, dirZ = dz / segLen;
    const rightX = -dirZ, rightZ = dirX;
    const yaw = Math.atan2(dirX, dirZ) - Math.PI * 0.5;
    const nSteps = Math.max(2, Math.round(segLen / 3.2));
    const stepL = segLen / nSteps;

    for (let k = 0; k < nSteps; k++) {
      const t = (k + 0.5) / nSteps;
      const cx = x0 + dx * t;
      const cz = z0 + dz * t;
      // Avoid paving inside Athena Promachos pedestal core
      if (Math.hypot(cx + 92, cz + 32) < 4.2) continue;

      // Two tightly-fitted rows of wide ashlar flagstones across the 6.8m Panathenaic Way
      for (const lane of [-1.72, 1.72]) {
        const fx = cx + rightX * lane;
        const fz = cz + rightZ * lane;
        if (Math.hypot(fx + 92, fz + 32) < 3.8) continue;
        pushSlab(fx, fz, stepL * 1.04, 3.46 + (rnd() - 0.5) * 0.08, yaw, 0.34);
      }

      // Low flush stone curb edging along both sides of the processional way
      for (const side of [-3.62, 3.62]) {
        const kx = cx + rightX * side;
        const kz = cz + rightZ * side;
        if (Math.hypot(kx + 92, kz + 32) < 4.8) continue;
        pushCurb(kx, kz, stepL * 1.02, yaw);
      }
    }
  }

  // Paved sanctuary forecourt apron flanking Athena Promachos (clear 3.6m..8.5m ring)
  const promX = -92, promZ = -32;
  const promYaw = bearingToRotY(MONUMENTS_406BCE.athena_promachos.bearingDeg);
  const pc = Math.cos(promYaw), ps = Math.sin(promYaw);
  for (let gx = -2; gx <= 2; gx++) {
    for (let gz = -2; gz <= 2; gz++) {
      if (gx === 0 && gz === 0) continue;
      const lx = gx * 3.1, lz = gz * 3.1;
      if (Math.hypot(lx, lz) < 3.2) continue;
      const wx = promX + lx * pc + lz * ps;
      const wz = promZ - lx * ps + lz * pc;
      pushSlab(wx, wz, 3.18, 3.18, promYaw, 0.34);
    }
  }

  // Flush West Forecourt paving nestled snugly against the Parthenon West crepidoma
  const p = MONUMENTS_406BCE.parthenon;
  const pYaw = bearingToRotY(p.bearingDeg);
  const pCos = Math.cos(pYaw), pSin = Math.sin(pYaw);
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = 0; gz < 2; gz++) {
      const lx = gx * 3.8;
      const lz = -(p.L * 0.5 + 3.6 + gz * 3.4);
      const wx = p.enu[0] + lx * pCos + lz * pSin;
      const wz = p.enu[1] - lx * pSin + lz * pCos;
      pushSlab(wx, wz, 3.92, 3.52, pYaw, 0.36);
    }
  }

  const addInst = (geo, mat, list, name) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    for (let i = 0; i < list.length; i++) im.setMatrixAt(i, list[i]);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.receiveShadow = true;
    im.castShadow = false;
    im.name = name;
    g.add(im);
  };

  addInst(slabGeo, pentelic, flagMats, 'acropolis:panathenaic-flagstones');
  addInst(curbGeo, limestone, curbMats, 'acropolis:panathenaic-curbs');
  return g;
}

// ---------------------------------------------------------------------------
// 3. CARVED MARBLE BALUSTRADES ALONG ACROPOLIS SANCTUARY TERRACE OVERLOOKS
// Uses pure MeshBuilder balustradeGeometry() from src/arch/elements.js (WebGPU safe!)
// ---------------------------------------------------------------------------
function buildAcropolisBalustrades() {
  const g = new THREE.Group();
  g.name = 'acropolis-marble-balustrades';

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });

  // Verified open terrace runs (zero clipping into Erechtheion, Parthenon, Propylaea,
  // Brauroneion, Chalkotheke, or Fortification Walls!)
  const runs = [
    // Low retaining terrace balustrade framing the Panathenaic Way south of Athena Promachos
    { a: [-114, -14], b: [-98, -14] },
    // North terrace overlook framing the approach to the Erechtheion precinct (clear south of Erechtheion!)
    { a: [-80, -49], b: [-56, -49] },
    // North overlook along Panathenaic terrace facing Great Altar & Erechtheion East
    { a: [-4, -46], b: [18, -46] },
    // East Parthenon terrace overlook (clear east of Parthenon stairs!)
    { a: [38, -28], b: [42, -10] },
    // West entrance sanctuary terrace overlook south of Propylaea exit
    { a: [-126, -11], b: [-116, -11] },
  ];

  for (let i = 0; i < runs.length; i++) {
    const { a, b } = runs[i];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const ya = heightAt(a[0], a[1]);
    const yb = heightAt(b[0], b[1]);
    const yBase = Math.max(ya, yb) + 0.08;
    const yaw = -Math.atan2(dz, dx);

    const rg = new THREE.Group();
    rg.position.set(a[0], yBase, a[1]);
    rg.rotation.y = yaw;

    // Solid ashlar stone coping/kerb extending cleanly down into sloped terrain beneath balustrade
    const curbH = Math.abs(ya - yb) + 1.35;
    const curb = new THREE.Mesh(new THREE.BoxGeometry(len + 0.35, curbH, 0.56), poros);
    curb.position.set(len * 0.5, -curbH * 0.5 + 0.02, 0);
    curb.castShadow = true;
    curb.receiveShadow = true;
    rg.add(curb);

    // Carved marble double-bellied vase balustrade with moulded plinth, handrail & capped posts
    const balGeo = balustradeGeometry({
      length: len,
      height: 1.05,
      spacing: 0.34,
      postEvery: 3.4,
      depth: 0.36,
      detail: 0.55,
    });
    const balMesh = new THREE.Mesh(balGeo, pentelic);
    balMesh.castShadow = true;
    balMesh.receiveShadow = true;
    rg.add(balMesh);

    g.add(rg);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 4. HIGH-RESOLUTION ATHENIAN OWL BANNERS (REUSING src/props/bannerArt.js!)
// Folded cloth geometry + gold rods & acorn finials on Parthenon & Propylaea
// ---------------------------------------------------------------------------
const _bannerTexCache = new Map();

function getAthenianBannerMaterial(styleKey) {
  if (_bannerTexCache.has(styleKey)) return _bannerTexCache.get(styleKey);

  const style = styleKey === 'S'
    ? { bottom: 'straight', header: 'band', aspect: 2.8, fringe: 0.27 }
    : { bottom: 'v', header: 'band', sideBand: 0.065, aspect: 3.1, fringe: 0.30 };

  const H = 1024;
  const W = Math.round((H / style.aspect) / 4) * 4;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  drawBanner(ctx, W, H, 'color', style);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  const mat = new THREE.MeshStandardNodeMaterial({
    map: tex,
    roughness: 0.72,
    metalness: 0.14,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  mat.name = `athenian-owl-banner:${styleKey}`;
  _bannerTexCache.set(styleKey, mat);
  return mat;
}

function buildFoldedBannerClothGeo(w, h, seed = 1) {
  const segX = 14, segY = 28;
  const rnd = mulberry32(seed);
  const folds = [];
  for (let k = 0; k < 4; k++) {
    folds.push({
      f: 0.8 + k * 0.85 + rnd() * 0.4,
      ph: rnd() * Math.PI * 2,
      a: (1 / (1 + k * 0.55)) * (0.65 + 0.5 * rnd()),
      b: (rnd() - 0.5) * 1.8,
    });
  }
  const normA = folds.reduce((s, f) => s + f.a, 0);
  const foldAmp = 0.06 + 0.03 * w;

  const nx = segX + 1, ny = segY + 1;
  const pos = new Float32Array(nx * ny * 3);
  const uvArr = new Float32Array(nx * ny * 2);
  for (let j = 0; j < ny; j++) {
    const sv = j / segY; // 0 top -> 1 bottom
    const s = sv * h;
    const ss = Math.min(1, sv / 0.42);
    const A = foldAmp * (0.25 + 0.75 * ss * ss * (3 - 2 * ss));
    const billow = Math.sin(sv * Math.PI) * 0.14 + sv * sv * 0.12;
    for (let i = 0; i < nx; i++) {
      const u = i / segX;
      let z = 0;
      for (const f of folds) z += f.a * Math.sin(2 * Math.PI * f.f * u + f.ph + f.b * sv);
      z = (z / normA) * A + billow - 0.014 * Math.pow(Math.abs(2 * u - 1), 6);
      const x = (u - 0.5) * w * (1 - (A / Math.max(w, 0.5)) * 0.25);
      const y = -s;
      const idx = j * nx + i;
      pos[idx * 3] = x;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = z;
      uvArr[idx * 2] = u;
      uvArr[idx * 2 + 1] = 1 - sv;
    }
  }
  const indices = [];
  for (let j = 0; j < segY; j++) {
    for (let i = 0; i < segX; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function buildBannerAssembly({ w, h, styleKey, seed, clothMat, goldMat, bronzeMat, hang = 0.45 }) {
  const grp = new THREE.Group();

  const clothGeo = buildFoldedBannerClothGeo(w, h, seed);
  const cloth = new THREE.Mesh(clothGeo, clothMat);
  cloth.position.y = -0.05;
  cloth.castShadow = true;
  cloth.receiveShadow = true;
  grp.add(cloth);

  // Bronze crossbar rod + gilded acorn finials + suspension cords
  const rodLen = w * 1.12 + 0.18;
  const rodR = 0.032;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(rodR, rodR, rodLen, 8), bronzeMat);
  rod.rotation.z = Math.PI * 0.5;
  rod.castShadow = true;
  grp.add(rod);

  const finGeo = new THREE.SphereGeometry(rodR * 2.1, 8, 6);
  finGeo.scale(1.35, 0.9, 0.9);
  for (const sgn of [-1, 1]) {
    const fin = new THREE.Mesh(finGeo, goldMat);
    fin.position.set(sgn * (rodLen * 0.5 + rodR), 0, 0);
    grp.add(fin);
  }

  if (hang > 0.02) {
    const cordGeo = new THREE.CylinderGeometry(0.012, 0.012, hang, 5);
    for (const sgn of [-1, 1]) {
      const cord = new THREE.Mesh(cordGeo, goldMat);
      cord.position.set(sgn * (w * 0.44), hang * 0.5, 0);
      grp.add(cord);
    }
  }
  return grp;
}

function buildAcropolisBanners() {
  const g = new THREE.Group();
  g.name = 'acropolis-athenian-owl-banners';

  const matV = getAthenianBannerMaterial('V');
  const matS = getAthenianBannerMaterial('S');
  const goldMat = goldMaterial();
  const bronzeMat = bronzeMaterial();

  // ---- A. PARTHENON COLONNADE BANNERS (exact column axis midpoints -> zero clipping!)
  const p = MONUMENTS_406BCE.parthenon;
  const pGrp = new THREE.Group();
  pGrp.name = 'parthenon-banners';
  pGrp.position.set(p.enu[0], heightAt(p.enu[0], p.enu[1]) + 1.55, p.enu[1]);
  pGrp.rotation.y = bearingToRotY(p.bearingDeg);

  const ci = columnInfo({ order: 'doric', height: p.colH });
  const D = ci.D;
  const e = 0.55 * D;
  const ax = p.W / 2 - e;
  const az = p.L / 2 - e;
  const xs = columnAxes(2 * ax, 8, 0.84);
  const zs = columnAxes(2 * az, 17, 0.84);
  const hangY = p.colH - 0.55;

  // East (+Z) & West (-Z) facades: 4 grand V-hem banners in symmetric outer bays (central entrance bay open!)
  const frontBays = [1, 2, 4, 5]; // between columns (1-2), (2-3), (4-5), (5-6); skip central (3-4)!
  for (const zSide of [-1, 1]) {
    for (let bi = 0; bi < frontBays.length; bi++) {
      const idx = frontBays[bi];
      const bx = (xs[idx] + xs[idx + 1]) * 0.5;
      const gap = xs[idx + 1] - xs[idx] - D;
      const bw = Math.min(2.15, gap * 0.82);
      const bh = bw * 3.1;
      const b = buildBannerAssembly({
        w: bw,
        h: bh,
        styleKey: 'V',
        seed: 40610 + zSide * 31 + bi * 17,
        clothMat: matV,
        goldMat,
        bronzeMat,
        hang: 0.55,
      });
      b.position.set(bx, hangY, zSide * az);
      if (zSide < 0) b.rotation.y = Math.PI;
      pGrp.add(b);
    }
  }

  // North (-X) & South (+X) flanks: stately rhythm of straight-hem meander banners (every 3rd bay)
  for (const xSide of [-1, 1]) {
    for (let idx = 1; idx <= 14; idx += 3) {
      const bz = (zs[idx] + zs[idx + 1]) * 0.5;
      const gap = zs[idx + 1] - zs[idx] - D;
      const bw = Math.min(1.95, gap * 0.78);
      const bh = bw * 2.8;
      const b = buildBannerAssembly({
        w: bw,
        h: bh,
        styleKey: 'S',
        seed: 40690 + xSide * 43 + idx * 13,
        clothMat: matS,
        goldMat,
        bronzeMat,
        hang: 0.55,
      });
      b.position.set(xSide * ax, hangY, bz);
      b.rotation.y = xSide > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      pGrp.add(b);
    }
  }
  g.add(pGrp);

  // ---- B. PROPYLAEA OUTER & INNER DORIC COLONNADE BANNERS
  // Exact Propylaea columns in athens_monuments.js: xs = [-8.6, -5.2, -1.9, 1.9, 5.2, 8.6], z = ±9.0, colH = 8.81
  const pr = MONUMENTS_406BCE.propylaea;
  const prGrp = new THREE.Group();
  prGrp.name = 'propylaea-banners';
  prGrp.position.set(pr.enu[0], heightAt(pr.enu[0], pr.enu[1]) + 0.5, pr.enu[1]);
  prGrp.rotation.y = bearingToRotY(pr.bearingDeg);

  const propBays = [-6.9, -3.55, 3.55, 6.9]; // skip central Panathenaic roadway bay (-1.9..+1.9)!
  for (const zSide of [-1, 1]) {
    for (let bi = 0; bi < propBays.length; bi++) {
      const bw = 1.65;
      const bh = bw * 3.05;
      const b = buildBannerAssembly({
        w: bw,
        h: bh,
        styleKey: bi % 2 === 0 ? 'V' : 'S',
        seed: 40750 + zSide * 19 + bi * 23,
        clothMat: bi % 2 === 0 ? matV : matS,
        goldMat,
        bronzeMat,
        hang: 0.45,
      });
      b.position.set(propBays[bi], pr.colH - 0.45, zSide * 9.0);
      if (zSide < 0) b.rotation.y = Math.PI;
      prGrp.add(b);
    }
  }
  g.add(prGrp);

  return g;
}

// ---------------------------------------------------------------------------
// Master Acropolis Look-Dev Builder (called synchronously by src/athens_main.js)
// ---------------------------------------------------------------------------
export function buildAcropolisLookDev() {
  const root = new THREE.Group();
  root.name = 'acropolis-lookdev-detail';
  root.add(buildAcropolisKarstCrags());
  root.add(buildAcropolisPavingTerraces());
  root.add(buildAcropolisBalustrades());
  root.add(buildAcropolisBanners());
  root.add(buildAcropolisSculptures());
  return root;
}

// Acropolis Look-Dev Dressing (inspired by YSMA archaeology + AC Odyssey visual reference):
//   - ~260 rugged, stratified warm-ochre karst limestone cliff boulders & rocky buttresses wrapping
//     the Acropolis massif so cliffs look organically carved rather than smooth DEM slopes
//   - Warm Pentelic/limestone summit paving terraces & Panathenaic stepped processional stones
//   - Tall hanging Aegean-blue Athenian owl banners draped between Parthenon & Propylaea columns
//   - Fluted honorific votive columns topped by gilded/bronze statues along the Panathenaic Way
//   - Dark bronze sanctuary planter urns with lush Mediterranean shrubs & flowering bushes
import * as THREE from 'three/webgpu';
import { marbleMaterial, POLYCHROMY_LEVEL } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial, patinaBronzeMaterial } from '../materials/metal.js';
import { heightAt, slopeAt } from './athens_heightfield.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';
import { color, mix } from 'three/tsl';

/** Wrap the steep Acropolis cliff faces below the retaining walls with stratified karst limestone crags. */
function buildAcropolisKarstCrags() {
  const g = new THREE.Group();
  g.name = 'acropolis-karst-crags';
  const rnd = mulberry32(4060156);

  // Higher-detail stratified karst rock (subdivision 2 -> organic crags instead of sharp low-poly facets)
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const strata = 1.0 + 0.14 * Math.sin(y * 9.5);
    const jag = 0.88 + 0.22 * Math.sin(x * 3.9 + z * 3.1) * Math.cos(y * 4.2);
    pos.setXYZ(i, x * strata * jag, y * 0.68, z * strata * jag);
  }
  geo.computeVertexNormals();

  const rockMat = marbleMaterial({ variant: 'limestone', tint: 0xb9a384 });
  const spots = [];

  const angRot = (-8.0 * Math.PI) / 180;
  const ca = Math.cos(angRot), sa = Math.sin(angRot);
  for (let i = 0; i < 340; i++) {
    const theta = (i / 340) * Math.PI * 2 + (rnd() - 0.5) * 0.03;
    // Leave West Panathenaic approach ramp open
    const diffW = Math.abs(Math.atan2(Math.sin(theta - Math.PI), Math.cos(theta - Math.PI)));
    if (diffW < 0.34) continue;

    const tier = i % 3;
    // Push crags strictly OUTSIDE the fortification wall perimeter onto the steep dropoff!
    const rx = 152 + tier * 12 + (rnd() - 0.5) * 8;
    const rz = (68 + 12 * Math.max(0, Math.cos(theta))) + tier * 10 + (rnd() - 0.5) * 6;
    const ax = Math.cos(theta) * rx;
    const az = Math.sin(theta) * rz;
    const wx = ax * ca + az * sa - 38.0;
    const wz = -ax * sa + az * ca - 4.0;

    // Exclude Theatre of Dionysus, Nike Bastion, Asclepieion & Erechtheion so crags NEVER clip monuments!
    if (Math.hypot(wx - 92, wz - 101) < 58) continue;
    if (Math.hypot(wx + 167, wz - 1.5) < 28) continue;
    if (Math.hypot(wx + 31, wz - 71) < 26) continue;
    if (Math.hypot(wx + 23, wz + 65) < 30) continue;

    const wy = heightAt(wx, wz);
    const sy = 4.2 + rnd() * 5.2;
    // Strictly cap boulder top well below the Acropolis summit walls (~142m max!)
    const maxCenterY = 136.0 - tier * 9.0 - sy * 0.5;
    const y = Math.min(wy - 2.4 - tier * 1.4, maxCenterY);

    spots.push({
      x: wx,
      y,
      z: wz,
      sx: 5.5 + rnd() * 7.5,
      sy,
      sz: 5.5 + rnd() * 7.0,
      ry: rnd() * Math.PI * 2,
      rx: (rnd() - 0.5) * 0.16,
      rz: (rnd() - 0.5) * 0.16,
    });
  }

  const im = new THREE.InstancedMesh(geo, rockMat, spots.length);
  im.castShadow = true;
  im.receiveShadow = true;
  const dummy = new THREE.Object3D();
  spots.forEach((s, idx) => {
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(s.rx, s.ry, s.rz);
    dummy.scale.set(s.sx, s.sy, s.sz);
    dummy.updateMatrix();
    im.setMatrixAt(idx, dummy.matrix);
  });
  g.add(im);
  return g;
}

/** Add terrain-conforming marble flagstone walkways across the Acropolis sanctuary summit. */
function buildAcropolisPavingTerraces() {
  const g = new THREE.Group();
  g.name = 'acropolis-paving-terraces';
  const marble = marbleMaterial({ variant: 'pentelic', tint: 0xe6dbc6 });

  // Terrain-conforming stepped marble Panathenaic ceremonial walkway from Propylaea toward Parthenon East front
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const x = -128 + t * 165;
    const z = -26 - Math.sin(t * Math.PI) * 14;
    const y = heightAt(x, z);
    const tile = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.9, 8.8), marble);
    tile.position.set(x, y - 0.34, z);
    tile.rotation.y = 0.12;
    tile.receiveShadow = true;
    g.add(tile);
  }
  return g;
}

/** Hang tall Aegean-blue Athenian banners between Parthenon columns & add bronze planter urns + honorific columns. */
function buildParthenonBannersAndHonorifics() {
  const g = new THREE.Group();
  g.name = 'acropolis-banners-and-honorifics';

  // Canvas texture with golden Athenian Owl + Greek meander border!
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  // Deep Aegean teal-blue cloth
  ctx.fillStyle = '#1b5878';
  ctx.fillRect(0, 0, 128, 384);
  // Gold meander border
  ctx.strokeStyle = '#e5be62';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 12, 108, 360);
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 20, 92, 344);
  // Stylized golden Athenian owl emblem in center
  ctx.fillStyle = '#e5be62';
  ctx.beginPath();
  ctx.ellipse(64, 185, 24, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(64, 132, 20, 0, Math.PI * 2);
  ctx.fill();
  // Owl eyes
  ctx.fillStyle = '#1b5878';
  ctx.beginPath();
  ctx.arc(56, 130, 5, 0, Math.PI * 2);
  ctx.arc(72, 130, 5, 0, Math.PI * 2);
  ctx.fill();
  // Olive sprig underneath
  ctx.strokeStyle = '#e5be62';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(36, 255);
  ctx.quadraticCurveTo(64, 240, 92, 255);
  ctx.stroke();

  const bannerTex = new THREE.CanvasTexture(canvas);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  const bannerMat = new THREE.MeshStandardNodeMaterial({
    map: bannerTex,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  // Hang banners gracefully between outer Parthenon colonnade bays (East, West & flanks!)
  const p = MONUMENTS_406BCE.parthenon;
  const pGroup = new THREE.Group();
  pGroup.position.set(p.enu[0], heightAt(p.enu[0], p.enu[1]) + 1.55, p.enu[1]);
  pGroup.rotation.y = bearingToRotY(p.bearingDeg);

  const bannerGeo = new THREE.PlaneGeometry(1.55, 5.8, 1, 4);
  // Subtle wind billow along vertical length
  const bp = bannerGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const vy = bp.getY(i);
    bp.setZ(i, Math.sin((vy + 2.9) * 0.75) * 0.16);
  }
  bannerGeo.computeVertexNormals();

  // Front (+Z) & Back (-Z) bays (skip central doorway bay!)
  const frontX = [-10.5, -6.3, 6.3, 10.5];
  for (const zSide of [-1, 1]) {
    for (const bx of frontX) {
      const m = new THREE.Mesh(bannerGeo, bannerMat);
      m.position.set(bx, p.colH - 3.3, zSide * (p.L * 0.5 - 0.85));
      m.castShadow = true;
      pGroup.add(m);
    }
  }
  // Long flank bays (+X and -X)
  for (const xSide of [-1, 1]) {
    for (let bz = -24; bz <= 24; bz += 8.0) {
      const m = new THREE.Mesh(bannerGeo, bannerMat);
      m.position.set(xSide * (p.W * 0.5 - 0.85), p.colH - 3.3, bz);
      m.rotation.y = Math.PI / 2;
      m.castShadow = true;
      pGroup.add(m);
    }
  }
  g.add(pGroup);

  // Tall fluted honorific votive columns topped by gilded/bronze statues along the Propylaea -> Parthenon axis
  const marble = marbleMaterial({ variant: 'pentelic' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();
  const bushMat = new THREE.MeshStandardNodeMaterial({ color: 0x4d6b38, roughness: 0.84 });
  const flowerMat = new THREE.MeshStandardNodeMaterial({ color: 0xd46a88, roughness: 0.80 }); // Mediterranean pink oleander!

  const honorifics = [
    [-124, -15], [-116, -34], [-96, -15], [-84, -44], [-58, -16], [-48, -42],
    [32, -16], [36, 4], [24, -48],
  ];
  const colGeo = new THREE.CylinderGeometry(0.42, 0.50, 5.2, 12);
  const capGeo = new THREE.BoxGeometry(1.25, 0.35, 1.25);
  const statGeo = new THREE.CylinderGeometry(0.24, 0.32, 2.0, 10);

  for (const [x, z] of honorifics) {
    const y = heightAt(x, z);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.6), marble);
    plinth.position.set(x, y + 0.6, z);
    plinth.castShadow = true;
    g.add(plinth);
    const col = new THREE.Mesh(colGeo, marble);
    col.position.set(x, y + 3.8, z);
    col.castShadow = true;
    g.add(col);
    const cap = new THREE.Mesh(capGeo, marble);
    cap.position.set(x, y + 6.55, z);
    g.add(cap);
    const st = new THREE.Mesh(statGeo, (x + z) % 2 === 0 ? gold : bronze);
    st.position.set(x, y + 7.7, z);
    st.castShadow = true;
    g.add(st);
  }

  // Dark bronze sanctuary planter urns with lush Mediterranean shrubs + flowering oleander bushes
  const planterSpots = [
    [-128, -28], [-128, -20], [-104, -22], [-96, -38], [-64, -28], [-44, -18],
    [-38, -6], [-24, -42], [28, -2], [28, -14], [18, -56], [4, -56],
    // Also a few lush sanctuary shrubs flanking the Acropolis paths
    [-76, -60], [-42, -70], [62, -28], [72, 12],
  ];
  const urnGeo = new THREE.SphereGeometry(0.72, 10, 8);
  const pedGeo = new THREE.BoxGeometry(1.3, 1.1, 1.3);
  const shrubGeo = new THREE.DodecahedronGeometry(1.15, 1);

  for (let i = 0; i < planterSpots.length; i++) {
    const [x, z] = planterSpots[i];
    const y = heightAt(x, z);
    const ped = new THREE.Mesh(pedGeo, marble);
    ped.position.set(x, y + 0.55, z);
    g.add(ped);
    const urn = new THREE.Mesh(urnGeo, patinaBronzeMaterial());
    urn.scale.set(1.0, 0.72, 1.0);
    urn.position.set(x, y + 1.45, z);
    g.add(urn);
    const bush = new THREE.Mesh(shrubGeo, bushMat);
    bush.scale.set(1.1, 0.85, 1.1);
    bush.position.set(x, y + 2.2, z);
    bush.castShadow = true;
    g.add(bush);
    if (i % 3 === 0) {
      const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), flowerMat);
      bloom.position.set(x + 0.5, y + 2.45, z - 0.3);
      g.add(bloom);
    }
  }

  return g;
}

export function buildAcropolisLookDev() {
  const root = new THREE.Group();
  root.name = 'acropolis-lookdev-detail';
  root.add(buildAcropolisKarstCrags());
  root.add(buildAcropolisPavingTerraces());
  root.add(buildParthenonBannersAndHonorifics());
  return root;
}

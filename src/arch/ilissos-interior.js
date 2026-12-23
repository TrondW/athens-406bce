// Ilissos Temple interior naos furnishings (406 BCE, conjectural restoration).
// Dedication of the temple is uncertain (traditionally Artemis Agrotera or
// Demeter/Kore of Agrai; see src/arch/ilissos.js & Dinsmoor / Miles, Hesperia 49).
// Uses local PD Mark 1.0 museum scan (/external_assets/scans/kore_acropolis.glb)
// as a conjectural Archaic/Early Classical cult image, framed by madder dado,
// Egyptian-blue upper frieze band, woven parapetasmata, Eleusinian limestone
// floor inlay, marble offering table with gilded phialai, lampstands & amphorae.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ilissosDimensions, ilissosPlan } from './ilissos.js';
import { loadMuseumScanGeometry } from '../world/athens_sculptures.js';
import { makeTempleInlayMesh } from './pebble-mosaic.js';
import { getTempleFlameMaterial, makeTempleFlameVanes } from './temple-fire.js';

function makeTapestryTex(baseHex, borderHex, goldHex) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 384;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = borderHex;
  ctx.fillRect(0, 0, 256, 34);
  ctx.fillRect(0, 350, 256, 34);
  ctx.fillRect(0, 0, 22, 384);
  ctx.fillRect(234, 0, 22, 384);
  ctx.strokeStyle = goldHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 38, 204, 308);
  ctx.save();
  ctx.translate(128, 192);
  ctx.fillStyle = goldHex;
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 6);
    ctx.beginPath();
    ctx.ellipse(0, -34, 8, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fillStyle = borderHex;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = goldHex;
  for (let x = 8; x < 256; x += 14) ctx.fillRect(x, 360, 6, 24);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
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

function makePhialeGeo(r = 0.14) {
  const pts = [
    new THREE.Vector2(0.004, 0.008),
    new THREE.Vector2(r * 0.25, 0.022),
    new THREE.Vector2(r * 0.42, 0.006),
    new THREE.Vector2(r * 0.85, 0.028),
    new THREE.Vector2(r, 0.052),
  ];
  const g = new THREE.LatheGeometry(pts, 18);
  const idx = g.index;
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, b);
    }
    idx.needsUpdate = true;
  }
  g.computeVertexNormals();
  return g;
}

function makeLampGeo() {
  const pts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.15, 0.05),
    new THREE.Vector2(0.06, 0.16),
    new THREE.Vector2(0.034, 0.98),
    new THREE.Vector2(0.054, 1.12),
    new THREE.Vector2(0.19, 1.24),
    new THREE.Vector2(0.21, 1.28),
    new THREE.Vector2(0.02, 1.26),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function makeAmphoraGeo() {
  const pts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.052, 0.085),
    new THREE.Vector2(0.145, 0.26),
    new THREE.Vector2(0.175, 0.42),
    new THREE.Vector2(0.125, 0.56),
    new THREE.Vector2(0.058, 0.62),
    new THREE.Vector2(0.082, 0.71),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function makeFlameGeo() {
  return new THREE.ConeGeometry(0.034, 0.11, 7).translate(0, 0.055, 0);
}

export function buildIlissosInterior(grp, spec = ilissosDimensions) {
  if (!grp) return null;
  const p = ilissosPlan(spec);
  const ig = new THREE.Group();
  ig.name = 'IlissosTemple:interior';
  ig.userData.basis = 'conjectural-uncertain-dedication';
  // Furniture and wall bands are not floors to walk on.
  ig.traverse(o=>{if(o.isMesh&&!/floor/.test(o.name))o.userData.walkable=false});
  grp.add(ig);

  const hw = spec.innerWidth * 0.5;          // 2.339 m
  const zBack = p.z0 + p.t;                  // inner west/rear wall
  const zFront = p.z1 - p.t;                 // inner front wall
  const len = zFront - zBack;                // 4.681 m
  const midZ = (zFront + zBack) * 0.5;
  const fy = 0.012;

  const madderMat = new THREE.MeshStandardMaterial({ name: 'Ilissos:interior-madder', color: 0x6f2d26, roughness: 0.80, metalness: 0.02 });
  const blueMat = new THREE.MeshStandardMaterial({ name: 'Ilissos:interior-blue', color: 0x223b56, roughness: 0.82, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ name: 'Ilissos:interior-gilt', color: 0xd9b04c, roughness: 0.30, metalness: 0.86 });
  const bronzeMat = new THREE.MeshStandardMaterial({ name: 'Ilissos:interior-bronze', color: 0x5c4328, roughness: 0.42, metalness: 0.78 });
  const marbleMat = new THREE.MeshStandardMaterial({ name: 'Ilissos:interior-marble', color: 0xe6dac5, roughness: 0.60, metalness: 0.02 });
  const eleusMat = new THREE.MeshStandardMaterial({ name: 'Ilissos:interior-eleusinian', color: 0x2c2f34, roughness: 0.56, metalness: 0.06 });
  const flameMat = getTempleFlameMaterial();
  const tapCrimsonMat = new THREE.MeshStandardMaterial({
    name: 'Ilissos:tapestry-crimson',
    map: makeTapestryTex('#6d221f', '#21354f', '#dfb354'),
    roughness: 0.90, side: THREE.DoubleSide,
  });
  const tapIndigoMat = new THREE.MeshStandardMaterial({
    name: 'Ilissos:tapestry-indigo',
    map: makeTapestryTex('#2b2c52', '#6d2420', '#dfb354'),
    roughness: 0.90, side: THREE.DoubleSide,
  });
  const amphoraMat = new THREE.MeshStandardMaterial({
    name: 'Ilissos:amphora',
    map: makeAmphoraTex(),
    roughness: 0.46, metalness: 0.05,
  });

  const dadoGeos = [], bandGeos = [], giltGeos = [], bronzeGeos = [];
  const marbleGeos = [], eleusGeos = [], flameGeos = [];
  const tapCrimsonGeos = [], tapIndigoGeos = [], amphoraGeos = [];

  for (const side of [-1, 1]) {
    const xF = side * (hw - 0.01);
    dadoGeos.push(new THREE.BoxGeometry(0.035, 0.96, len).translate(xF, fy + 0.48, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.06, 0.05, len).translate(xF - side * 0.02, fy + 0.98, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.06, 0.04, len).translate(xF - side * 0.02, fy + 0.03, midZ));
    bandGeos.push(new THREE.BoxGeometry(0.035, 0.32, len).translate(xF, fy + 3.72, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.055, 0.04, len).translate(xF - side * 0.02, fy + 3.55, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.055, 0.04, len).translate(xF - side * 0.02, fy + 3.89, midZ));

    const ros = new THREE.CylinderGeometry(0.072, 0.072, 0.035, 8).rotateZ(Math.PI * 0.5);
    for (const rz of [midZ - 1.45, midZ, midZ + 1.45]) {
      giltGeos.push(ros.clone().translate(xF - side * 0.022, fy + 3.72, rz));
    }

    const tapW = 1.42, tapH = 2.28;
    const plane = new THREE.PlaneGeometry(tapW, tapH, 4, 5);
    const pp = plane.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      pp.setZ(i, 0.022 * Math.sin(pp.getX(i) * 4.5) * (0.35 + 0.65 * (0.5 - pp.getY(i) / tapH)));
    }
    plane.computeVertexNormals();
    plane.rotateY(side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
    plane.translate(xF - side * 0.08, fy + 3.36 - tapH * 0.5, midZ);
    tapIndigoGeos.push(plane);
    giltGeos.push(new THREE.CylinderGeometry(0.024, 0.024, tapW + 0.22, 8).rotateX(Math.PI * 0.5).translate(xF - side * 0.08, fy + 3.39, midZ));
    for (const end of [-1, 1]) {
      giltGeos.push(new THREE.SphereGeometry(0.044, 8, 6).translate(xF - side * 0.08, fy + 3.39, midZ + end * (tapW * 0.5 + 0.12)));
    }
  }

  // Rear wall
  const backW = hw * 2;
  dadoGeos.push(new THREE.BoxGeometry(backW, 0.96, 0.035).translate(0, fy + 0.48, zBack + 0.02));
  giltGeos.push(new THREE.BoxGeometry(backW, 0.05, 0.06).translate(0, fy + 0.98, zBack + 0.025));
  giltGeos.push(new THREE.BoxGeometry(backW, 0.04, 0.06).translate(0, fy + 0.03, zBack + 0.025));
  bandGeos.push(new THREE.BoxGeometry(backW, 0.32, 0.035).translate(0, fy + 3.72, zBack + 0.02));
  giltGeos.push(new THREE.BoxGeometry(backW, 0.04, 0.055).translate(0, fy + 3.55, zBack + 0.025));
  giltGeos.push(new THREE.BoxGeometry(backW, 0.04, 0.055).translate(0, fy + 3.89, zBack + 0.025));
  {
    const ros = new THREE.CylinderGeometry(0.072, 0.072, 0.035, 8).rotateX(Math.PI * 0.5);
    for (const rx of [-1.6, -0.8, 0.0, 0.8, 1.6]) {
      giltGeos.push(ros.clone().translate(rx, fy + 3.72, zBack + 0.04));
    }
    const btW = 2.25, btH = 2.38;
    const bt = new THREE.PlaneGeometry(btW, btH, 4, 5);
    const bp = bt.attributes.position;
    for (let i = 0; i < bp.count; i++) bp.setZ(i, 0.024 * Math.sin(bp.getX(i) * 3.8));
    bt.computeVertexNormals();
    bt.translate(0, fy + 3.36 - btH * 0.5, zBack + 0.10);
    tapCrimsonGeos.push(bt);
    giltGeos.push(new THREE.CylinderGeometry(0.026, 0.026, btW + 0.24, 8).rotateZ(Math.PI * 0.5).translate(0, fy + 3.39, zBack + 0.10));
    for (const end of [-1, 1]) {
      giltGeos.push(new THREE.SphereGeometry(0.048, 8, 6).translate(end * (btW * 0.5 + 0.14), fy + 3.39, zBack + 0.10));
    }
  }

  // Stepped Pentelic & Eleusinian limestone cult plinth
  const plinthZ = zBack + 1.05;
  const plinthTopY = fy + 0.90;
  marbleGeos.push(new THREE.BoxGeometry(1.56, 0.12, 1.12).translate(0, fy + 0.06, plinthZ));
  eleusGeos.push(new THREE.BoxGeometry(1.34, 0.64, 0.90).translate(0, fy + 0.44, plinthZ));
  marbleGeos.push(new THREE.BoxGeometry(1.50, 0.14, 1.06).translate(0, fy + 0.83, plinthZ));
  giltGeos.push(new THREE.BoxGeometry(1.38, 0.022, 0.94).translate(0, fy + 0.76, plinthZ));

  // Flanking bronze lampstands & rear corner amphorae
  const lampGeo = makeLampGeo();
  const ampGeo = makeAmphoraGeo();
  const phialeGeo = makePhialeGeo(0.14);
  const flameGeo = makeFlameGeo();
  for (const side of [-1, 1]) {
    const lx = side * 1.56, lz = plinthZ + 0.35;
    bronzeGeos.push(lampGeo.clone().translate(lx, fy, lz));
    giltGeos.push(new THREE.TorusGeometry(0.20, 0.015, 6, 12).rotateX(Math.PI * 0.5).translate(lx, fy + 1.28, lz));
    for (const [ox, oz] of [[0, -0.10], [-0.09, 0.06], [0.09, 0.06]]) {
      flameGeos.push(...makeTempleFlameVanes(0.10, 0.20, lx + ox, fy + 1.29, lz + oz));
    }
    amphoraGeos.push(ampGeo.clone().translate(side * 1.76, fy, zBack + 0.52));
  }

  // Marble offering table (trapeza)
  {
    const tz = midZ + 0.55;
    marbleGeos.push(new THREE.BoxGeometry(1.34, 0.08, 0.62).translate(0, fy + 0.68, tz));
    giltGeos.push(new THREE.BoxGeometry(1.38, 0.022, 0.66).translate(0, fy + 0.66, tz));
    for (const lx of [-0.48, 0.48]) marbleGeos.push(new THREE.BoxGeometry(0.09, 0.64, 0.48).translate(lx, fy + 0.32, tz));
    for (const ox of [-0.38, 0.0, 0.38]) giltGeos.push(phialeGeo.clone().translate(ox, fy + 0.72, tz));
  }

  // Conjectural cult image: local PD Mark 1.0 Acropolis Kore scan in warm Parian marble
  const statueMat = new THREE.MeshStandardMaterial({
    name: 'Ilissos:cult-kore-marble',
    color: 0xcbb99b,
    roughness: 0.56,
    metalness: 0.03,
  });
  const statue = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.56, 10).translate(0, 0.78, 0), statueMat);
  statue.name = 'IlissosTemple:cult-statue';
  statue.position.set(0, plinthTopY, plinthZ);
  statue.receiveShadow = true;
  statue.castShadow = false;
  statue.userData.noMerge = true;
  ig.add(statue);

  if (typeof window !== 'undefined') {
    loadMuseumScanGeometry('/external_assets/scans/kore_acropolis.glb').then((raw) => {
      if (!raw) return;
      const g = raw.clone();
      g.computeBoundingBox();
      const h = g.boundingBox.max.y - g.boundingBox.min.y;
      if (h > 0.001) {
        const sc = 1.72 / h;
        g.scale(sc, sc, sc);
        g.computeBoundingBox();
      }
      g.translate(-(g.boundingBox.min.x + g.boundingBox.max.x) * 0.5, -g.boundingBox.min.y, -(g.boundingBox.min.z + g.boundingBox.max.z) * 0.5);
      g.computeVertexNormals();
      statue.geometry = g;
    }).catch(() => {});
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
    ig.add(m);
  };
  addMerged('Ilissos:interior-dado', dadoGeos, madderMat);
  addMerged('Ilissos:interior-blue-bands', bandGeos, blueMat);
  addMerged('Ilissos:interior-gilt-trim', giltGeos, goldMat);
  addMerged('Ilissos:interior-bronzes', bronzeGeos, bronzeMat);
  addMerged('Ilissos:interior-marble', marbleGeos, marbleMat);
  addMerged('Ilissos:interior-eleusinian', eleusGeos, eleusMat);
  addMerged('Ilissos:interior-flames', flameGeos, flameMat);
  addMerged('Ilissos:interior-tapestries-crimson', tapCrimsonGeos, tapCrimsonMat);
  addMerged('Ilissos:interior-tapestries-indigo', tapIndigoGeos, tapIndigoMat);
  addMerged('Ilissos:interior-amphorae', amphoraGeos, amphoraMat);

  // Dark Eleusinian limestone & Pentelic marble sanctuary floor inlay
  if (typeof document !== 'undefined') {
    ig.add(makeTempleInlayMesh({
      name: 'IlissosTemple:eleusinian-floor-inlay',
      width: 3.1,
      depth: 3.0,
      x: 0,
      y: fy + 0.008,
      z: midZ + 0.35,
    }));
  }

  const lampLight = new THREE.PointLight(0xffb86a, 6.5, 10.5, 2);
  lampLight.name = 'Ilissos:interior-lamp-light';
  lampLight.position.set(0, fy + 2.0, midZ + 0.4);
  lampLight.castShadow = false;
  ig.add(lampLight);

  return ig;
}

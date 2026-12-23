// Temple of Athena Nike interior naos furnishings (406 BCE).
// Grounded in Pausanias 1.22.4 (wingless wooden xoanon of Athena Nike holding
// a pomegranate in her right hand and a helmet in her left), YSMA's restoration
// plan (open east doorway with flanking bronze grilles, src/arch/nike-plan.js),
// and Classical Attic sanctuary fittings (madder dado, woven parapetasmata,
// gilded phialai, bronze lychnoi, amphorae).
// Specific tapestry motifs, Eleusinian die cladding and plinth proportions are
// conjectural period-appropriate restorations.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
  // Central 12-petal rosette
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
  // Bottom fringe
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

function makePhialeGeo(r = 0.13) {
  const pts = [
    new THREE.Vector2(0.004, 0.008),
    new THREE.Vector2(r * 0.25, 0.022),
    new THREE.Vector2(r * 0.42, 0.006),
    new THREE.Vector2(r * 0.85, 0.028),
    new THREE.Vector2(r, 0.052),
  ];
  const g = new THREE.LatheGeometry(pts, 18);
  // Reverse winding so concave upper surface renders front-facing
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
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.14, 0.05),
    new THREE.Vector2(0.06, 0.16),
    new THREE.Vector2(0.032, 0.92),
    new THREE.Vector2(0.052, 1.06),
    new THREE.Vector2(0.18, 1.18),
    new THREE.Vector2(0.20, 1.22),
    new THREE.Vector2(0.02, 1.20),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function makeAmphoraGeo() {
  const pts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.08, 0.0),
    new THREE.Vector2(0.05, 0.08),
    new THREE.Vector2(0.14, 0.24),
    new THREE.Vector2(0.17, 0.40),
    new THREE.Vector2(0.12, 0.54),
    new THREE.Vector2(0.055, 0.60),
    new THREE.Vector2(0.078, 0.68),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function makeFlameGeo() {
  return new THREE.ConeGeometry(0.032, 0.10, 7).translate(0, 0.05, 0);
}

/**
 * Furnishes the hollow Temple of Athena Nike cella (visible through the open
 * east doorway & flanking bronze grilles) with a polychrome Athena Nike Apteros
 * cult statue (SMK KAS40 stand-in), painted walls, tapestries, offering table,
 * lampstands, amphorae, and warm interior lighting.
 */
export function buildNikeInterior(grp, s) {
  if (!grp || !s) return null;
  const ig = new THREE.Group();
  ig.name = 'TempleOfAthenaNike:interior';
  // Furniture and wall bands are not floors to walk on.
  ig.traverse(o=>{if(o.isMesh&&!/floor/.test(o.name))o.userData.walkable=false});
  grp.add(ig);

  const cw = s.W - 0.30;               // 5.14 m
  const t = 0.50;
  const hw = cw * 0.5 - t;             // 2.07 m inner half-width
  const zBack = -s.L * 0.5 + 1.70 + t; // -1.935 m inner west wall
  const zFront = s.L * 0.5 - 1.67 - t; //  1.965 m inner east screen
  const len = zFront - zBack;          //  3.90 m
  const midZ = (zFront + zBack) * 0.5; //  0.015 m
  const fy = 0.012;                    // prostyleTemple floorY is 0

  const madderMat = new THREE.MeshStandardMaterial({ name: 'Nike:interior-madder', color: 0x6f2d26, roughness: 0.80, metalness: 0.02 });
  const blueMat = new THREE.MeshStandardMaterial({ name: 'Nike:interior-blue', color: 0x223b56, roughness: 0.82, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ name: 'Nike:interior-gilt', color: 0xd9b04c, roughness: 0.30, metalness: 0.86 });
  const bronzeMat = new THREE.MeshStandardMaterial({ name: 'Nike:interior-bronze', color: 0x5c4328, roughness: 0.42, metalness: 0.78 });
  const marbleMat = new THREE.MeshStandardMaterial({ name: 'Nike:interior-marble', color: 0xe6dac5, roughness: 0.62, metalness: 0.02 });
  const eleusMat = new THREE.MeshStandardMaterial({ name: 'Nike:interior-eleusinian', color: 0x2c2f34, roughness: 0.58, metalness: 0.06 });
  const flameMat = getTempleFlameMaterial();
  const pomeMat = new THREE.MeshStandardMaterial({ name: 'Nike:pomegranate', color: 0x9c2c24, roughness: 0.38, metalness: 0.25 });
  const tapCrimsonMat = new THREE.MeshStandardMaterial({
    name: 'Nike:tapestry-crimson',
    map: makeTapestryTex('#6d221f', '#21354f', '#dfb354'),
    roughness: 0.90, side: THREE.DoubleSide,
  });
  const tapIndigoMat = new THREE.MeshStandardMaterial({
    name: 'Nike:tapestry-indigo',
    map: makeTapestryTex('#2b2c52', '#6d2420', '#dfb354'),
    roughness: 0.90, side: THREE.DoubleSide,
  });
  const amphoraMat = new THREE.MeshStandardMaterial({
    name: 'Nike:amphora',
    map: makeAmphoraTex(),
    roughness: 0.46, metalness: 0.05,
  });

  const dadoGeos = [], bandGeos = [], giltGeos = [], bronzeGeos = [];
  const marbleGeos = [], eleusGeos = [], flameGeos = [];
  const tapCrimsonGeos = [], tapIndigoGeos = [], amphoraGeos = [];

  // North & south side walls: madder dado + gilt fillets + blue upper band + rosettes + indigo tapestries
  for (const side of [-1, 1]) {
    const xF = side * (hw - 0.01);
    dadoGeos.push(new THREE.BoxGeometry(0.035, 0.92, len).translate(xF, fy + 0.46, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.06, 0.05, len).translate(xF - side * 0.02, fy + 0.94, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.06, 0.04, len).translate(xF - side * 0.02, fy + 0.03, midZ));
    bandGeos.push(new THREE.BoxGeometry(0.035, 0.30, len).translate(xF, fy + 3.40, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.055, 0.04, len).translate(xF - side * 0.02, fy + 3.24, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.055, 0.04, len).translate(xF - side * 0.02, fy + 3.56, midZ));

    const ros = new THREE.CylinderGeometry(0.068, 0.068, 0.035, 8).rotateZ(Math.PI * 0.5);
    for (const rz of [-1.2, 0.0, 1.2]) {
      giltGeos.push(ros.clone().translate(xF - side * 0.022, fy + 3.40, rz));
    }

    // Woven indigo side tapestry
    const tapW = 1.25, tapH = 2.05;
    const plane = new THREE.PlaneGeometry(tapW, tapH, 4, 5);
    const pp = plane.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      pp.setZ(i, 0.02 * Math.sin(pp.getX(i) * 4.5) * (0.35 + 0.65 * (0.5 - pp.getY(i) / tapH)));
    }
    plane.computeVertexNormals();
    plane.rotateY(side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
    plane.translate(xF - side * 0.08, fy + 3.06 - tapH * 0.5, midZ);
    tapIndigoGeos.push(plane);
    giltGeos.push(new THREE.CylinderGeometry(0.022, 0.022, tapW + 0.20, 8).rotateX(Math.PI * 0.5).translate(xF - side * 0.08, fy + 3.09, midZ));
    for (const end of [-1, 1]) {
      giltGeos.push(new THREE.SphereGeometry(0.042, 8, 6).translate(xF - side * 0.08, fy + 3.09, midZ + end * (tapW * 0.5 + 0.11)));
    }
  }

  // West rear wall behind Athena Nike: madder dado + blue band + gilt rosettes + crimson backdrop tapestry
  const backW = hw * 2;
  dadoGeos.push(new THREE.BoxGeometry(backW, 0.92, 0.035).translate(0, fy + 0.46, zBack + 0.02));
  giltGeos.push(new THREE.BoxGeometry(backW, 0.05, 0.06).translate(0, fy + 0.94, zBack + 0.025));
  giltGeos.push(new THREE.BoxGeometry(backW, 0.04, 0.06).translate(0, fy + 0.03, zBack + 0.025));
  bandGeos.push(new THREE.BoxGeometry(backW, 0.30, 0.035).translate(0, fy + 3.40, zBack + 0.02));
  giltGeos.push(new THREE.BoxGeometry(backW, 0.04, 0.055).translate(0, fy + 3.24, zBack + 0.025));
  giltGeos.push(new THREE.BoxGeometry(backW, 0.04, 0.055).translate(0, fy + 3.56, zBack + 0.025));
  {
    const ros = new THREE.CylinderGeometry(0.068, 0.068, 0.035, 8).rotateX(Math.PI * 0.5);
    for (const rx of [-1.4, -0.7, 0.0, 0.7, 1.4]) {
      giltGeos.push(ros.clone().translate(rx, fy + 3.40, zBack + 0.04));
    }
    const btW = 2.05, btH = 2.15;
    const bt = new THREE.PlaneGeometry(btW, btH, 4, 5);
    const bp = bt.attributes.position;
    for (let i = 0; i < bp.count; i++) bp.setZ(i, 0.022 * Math.sin(bp.getX(i) * 3.8));
    bt.computeVertexNormals();
    bt.translate(0, fy + 3.06 - btH * 0.5, zBack + 0.10);
    tapCrimsonGeos.push(bt);
    giltGeos.push(new THREE.CylinderGeometry(0.024, 0.024, btW + 0.24, 8).rotateZ(Math.PI * 0.5).translate(0, fy + 3.09, zBack + 0.10));
    for (const end of [-1, 1]) {
      giltGeos.push(new THREE.SphereGeometry(0.046, 8, 6).translate(end * (btW * 0.5 + 0.14), fy + 3.09, zBack + 0.10));
    }
  }

  // Stepped Pentelic & Eleusinian limestone cult-statue plinth (conjectural proportions)
  const plinthZ = -0.82;
  const plinthTopY = fy + 0.90;
  marbleGeos.push(new THREE.BoxGeometry(1.58, 0.12, 1.14).translate(0, fy + 0.06, plinthZ));
  eleusGeos.push(new THREE.BoxGeometry(1.36, 0.64, 0.92).translate(0, fy + 0.44, plinthZ));
  marbleGeos.push(new THREE.BoxGeometry(1.52, 0.14, 1.08).translate(0, fy + 0.83, plinthZ));
  giltGeos.push(new THREE.BoxGeometry(1.40, 0.022, 0.96).translate(0, fy + 0.76, plinthZ));

  // Flanking bronze oil lampstands (lychnoi) & rear corner amphorae
  const lampGeo = makeLampGeo();
  const ampGeo = makeAmphoraGeo();
  const phialeGeo = makePhialeGeo(0.13);
  const flameGeo = makeFlameGeo();
  for (const side of [-1, 1]) {
    const lx = side * 1.36, lz = -0.58;
    bronzeGeos.push(lampGeo.clone().translate(lx, fy, lz));
    giltGeos.push(new THREE.TorusGeometry(0.19, 0.015, 6, 12).rotateX(Math.PI * 0.5).translate(lx, fy + 1.22, lz));
    for (const [ox, oz] of [[0, -0.10], [-0.09, 0.06], [0.09, 0.06]]) {
      flameGeos.push(...makeTempleFlameVanes(0.10, 0.20, lx + ox, fy + 1.23, lz + oz));
    }
    amphoraGeos.push(ampGeo.clone().translate(side * 1.54, fy, zBack + 0.46));
  }

  // Marble offering table (trapeza) centered between statue plinth & doorway
  {
    const tz = 0.58;
    marbleGeos.push(new THREE.BoxGeometry(1.22, 0.08, 0.58).translate(0, fy + 0.66, tz));
    giltGeos.push(new THREE.BoxGeometry(1.26, 0.022, 0.62).translate(0, fy + 0.64, tz));
    for (const lx of [-0.44, 0.44]) marbleGeos.push(new THREE.BoxGeometry(0.09, 0.62, 0.46).translate(lx, fy + 0.31, tz));
    for (const ox of [-0.34, 0.0, 0.34]) giltGeos.push(phialeGeo.clone().translate(ox, fy + 0.70, tz));
  }

  // Cult statue: Athena Nike Apteros (Pausanias 1.22.4)
  // Uses local SMK KAS40 Athena Lemnia scan (PD Mark 1.0) in warm gilt-bronze xoanon patina
  const statueMat = new THREE.MeshStandardMaterial({
    name: 'Nike:cult-athena-xoanon',
    color: 0xc9a04e,
    roughness: 0.34,
    metalness: 0.80,
  });
  const placeholderGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.52, 10).translate(0, 0.76, 0);
  const statue = new THREE.Mesh(placeholderGeo, statueMat);
  statue.name = 'TempleOfAthenaNike:cult-statue';
  statue.position.set(0, plinthTopY, plinthZ);
  statue.receiveShadow = true;
  statue.castShadow = false;
  statue.userData.noMerge = true;
  ig.add(statue);

  if (typeof window !== 'undefined') {
    loadMuseumScanGeometry('/external_assets/scans/athena_lemnia.glb').then((raw) => {
      if (!raw) return;
      const g = raw.clone();
      g.computeBoundingBox();
      const bb = g.boundingBox;
      const h = bb.max.y - bb.min.y;
      if (h > 0.001) {
        const sc = 1.68 / h;
        g.scale(sc, sc, sc);
        g.computeBoundingBox();
      }
      // Seat millimetre-flush on plinth top
      g.translate(-(g.boundingBox.min.x + g.boundingBox.max.x) * 0.5, -g.boundingBox.min.y, -(g.boundingBox.min.z + g.boundingBox.max.z) * 0.5);
      g.computeVertexNormals();
      statue.geometry = g;
    }).catch(() => {});
  }

  // Votive attributes from Pausanias 1.22.4 resting on the plinth beside the statue:
  // gilded Attic helmet (left) and deep crimson pomegranate (right)
  const pome = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), pomeMat);
  pome.name = 'TempleOfAthenaNike:votive-pomegranate';
  pome.position.set(-0.44, plinthTopY + 0.066, plinthZ + 0.28);
  pome.userData.noMerge = true;
  ig.add(pome);
  giltGeos.push(new THREE.CylinderGeometry(0.018, 0.024, 0.032, 6).translate(-0.44, plinthTopY + 0.135, plinthZ + 0.28));

  const helmetPts = [
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.115, 0.10),
    new THREE.Vector2(0.08, 0.18),
    new THREE.Vector2(0.004, 0.21),
  ];
  const helmetGeo = new THREE.LatheGeometry(helmetPts, 16);
  helmetGeo.computeVertexNormals();
  giltGeos.push(helmetGeo.translate(0.46, plinthTopY, plinthZ + 0.26));
  giltGeos.push(new THREE.TorusGeometry(0.13, 0.022, 6, 14, Math.PI * 1.15).rotateY(Math.PI * 0.5).rotateZ(-0.15).translate(0.46, plinthTopY + 0.13, plinthZ + 0.26));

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
  addMerged('Nike:interior-dado', dadoGeos, madderMat);
  addMerged('Nike:interior-blue-bands', bandGeos, blueMat);
  addMerged('Nike:interior-gilt-trim', giltGeos, goldMat);
  addMerged('Nike:interior-bronzes', bronzeGeos, bronzeMat);
  addMerged('Nike:interior-marble', marbleGeos, marbleMat);
  addMerged('Nike:interior-eleusinian', eleusGeos, eleusMat);
  addMerged('Nike:interior-flames', flameGeos, flameMat);
  addMerged('Nike:interior-tapestries-crimson', tapCrimsonGeos, tapCrimsonMat);
  addMerged('Nike:interior-tapestries-indigo', tapIndigoGeos, tapIndigoMat);
  addMerged('Nike:interior-amphorae', amphoraGeos, amphoraMat);

  // Dark Eleusinian limestone & Pentelic marble sanctuary floor inlay
  if (typeof document !== 'undefined') {
    ig.add(makeTempleInlayMesh({
      name: 'TempleOfAthenaNike:eleusinian-floor-inlay',
      width: 2.6,
      depth: 2.4,
      x: 0,
      y: fy + 0.008,
      z: 0.48,
    }));
  }

  // Subtle warm oil-lamp fill light so the sanctuary glows through the east bronze grilles
  const lampLight = new THREE.PointLight(0xffb86a, 14, 9.5, 2);
  lampLight.name = 'Nike:interior-lamp-light';
  lampLight.position.set(0, fy + 1.85, 0.25);
  lampLight.castShadow = false;
  ig.add(lampLight);

  return ig;
}

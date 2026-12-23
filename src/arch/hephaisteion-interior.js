// 406 BCE Hephaisteion interior naos furnishings, wall coverings & lighting.
//
// Primary historical references:
// - IG I³ 472 (Hephaisteion cult statue accounts, 421/0-416/5 BCE)
// - Dinsmoor, Observations on the Hephaisteion (Hesperia); Thompson,
//   Hesperia 18 (1949)
//
// Conjectural staging: exact placements, tapestry patterns, and warm amber
// firelight intensity are interpretive reconstructions framing Alkamenes'
// bronze Athena & Hephaistos on their dark Eleusinian limestone base.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hephaisteionPlan } from './hephaisteion.js';
import { makeTempleInlayMesh } from './pebble-mosaic.js';
import { getTempleFlameMaterial, getTempleSmokeMaterial, makeTempleFlameVanes, makeTempleSmokeVanes } from './temple-fire.js';

function makeTapestryTex(primary = '#6b2220', secondary = '#23344d', gold = '#d4a84f') {
  const W = 256, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let x = 0; x < W; x += 4) ctx.fillRect(x, 0, 1, H);
  ctx.fillStyle = secondary;
  ctx.fillRect(0, 0, 22, H);
  ctx.fillRect(W - 22, 0, 22, H);
  ctx.fillRect(0, 0, W, 32);
  ctx.fillRect(0, H - 52, W, 52);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 34, W - 48, H - 88);
  const drawMeander = (y0, bandH) => {
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    for (let x = 28; x < W - 40; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, y0 + bandH - 4);
      ctx.lineTo(x, y0 + 4);
      ctx.lineTo(x + 22, y0 + 4);
      ctx.lineTo(x + 22, y0 + bandH - 10);
      ctx.lineTo(x + 8, y0 + bandH - 10);
      ctx.lineTo(x + 8, y0 + 11);
      ctx.lineTo(x + 15, y0 + 11);
      ctx.stroke();
    }
  };
  drawMeander(50, 24);
  drawMeander(H - 106, 24);
  ctx.save();
  ctx.translate(W / 2, H * 0.45);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = gold;
  for (let k = 0; k < 12; k++) {
    ctx.save(); ctx.rotate((k / 12) * Math.PI * 2);
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(7, -32); ctx.lineTo(0, -40); ctx.lineTo(-7, -32); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = gold;
  for (let x = 8; x < W - 4; x += 10) ctx.fillRect(x, H - 48, 4, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeAmphoraTex() {
  const W = 128, H = 256;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c46c3a'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1f1916';
  ctx.fillRect(0, 0, W, 42); ctx.fillRect(0, H - 48, W, 48);
  ctx.fillRect(0, 60, W, 12); ctx.fillRect(0, 178, W, 10);
  for (let x = 10; x < W - 10; x += 28) {
    ctx.beginPath(); ctx.arc(x + 10, 108, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x + 5, 114, 10, 28);
    ctx.fillRect(x + 3, 142, 5, 24); ctx.fillRect(x + 12, 142, 5, 24);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeShieldGeo(r = 0.44) {
  const pts = [
    new THREE.Vector2(0.0, 0.11),
    new THREE.Vector2(r * 0.42, 0.095),
    new THREE.Vector2(r * 0.80, 0.048),
    new THREE.Vector2(r, 0.0),
    new THREE.Vector2(r, -0.015),
  ];
  const g = new THREE.LatheGeometry(pts, 18);
  // Reverse winding so outward convex face renders front-facing.
  const idx = g.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t;
  }
  g.rotateX(Math.PI * 0.5);
  g.computeVertexNormals();
  return g;
}

function makeLampGeo() {
  return new THREE.LatheGeometry([
    new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.26, 0.00),
    new THREE.Vector2(0.24, 0.05), new THREE.Vector2(0.12, 0.12),
    new THREE.Vector2(0.048, 0.22), new THREE.Vector2(0.034, 1.12),
    new THREE.Vector2(0.072, 1.22), new THREE.Vector2(0.044, 1.28),
    new THREE.Vector2(0.16, 1.38), new THREE.Vector2(0.26, 1.48),
    new THREE.Vector2(0.24, 1.50), new THREE.Vector2(0.02, 1.40),
  ], 14);
}

function makeThymGeo() {
  return new THREE.LatheGeometry([
    new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.19, 0.00),
    new THREE.Vector2(0.16, 0.06), new THREE.Vector2(0.045, 0.14),
    new THREE.Vector2(0.026, 0.64), new THREE.Vector2(0.062, 0.72),
    new THREE.Vector2(0.038, 0.80), new THREE.Vector2(0.15, 0.90),
    new THREE.Vector2(0.17, 0.96), new THREE.Vector2(0.02, 0.92),
  ], 12);
}

function makeAmphoraGeo() {
  return new THREE.LatheGeometry([
    new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.09, 0.00),
    new THREE.Vector2(0.07, 0.07), new THREE.Vector2(0.18, 0.25),
    new THREE.Vector2(0.22, 0.44), new THREE.Vector2(0.17, 0.60),
    new THREE.Vector2(0.07, 0.70), new THREE.Vector2(0.08, 0.82),
    new THREE.Vector2(0.12, 0.88), new THREE.Vector2(0.09, 0.90),
  ], 12);
}

function makePhialeGeo(r = 0.16) {
  const g = new THREE.LatheGeometry([
    new THREE.Vector2(0.00, 0.025), new THREE.Vector2(r * 0.30, 0.01),
    new THREE.Vector2(r * 0.68, 0.01), new THREE.Vector2(r, 0.055),
  ], 12);
  const idx = g.index.array;
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  g.computeVertexNormals();
  return g;
}

function makeFlameGeo() {
  return new THREE.LatheGeometry([
    new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.022, 0.02),
    new THREE.Vector2(0.026, 0.055), new THREE.Vector2(0.014, 0.10),
    new THREE.Vector2(0.001, 0.16),
  ], 8);
}

export function buildHephaisteionInterior(grp) {
  if (!grp) return null;
  const p = hephaisteionPlan();
  const ig = new THREE.Group();
  ig.name = 'Hephaisteion:interior-furnishings';
  ig.userData.basis = 'conjectural-ig-i3-472';

  const hw = p.cw * 0.5 - p.t - 0.02;  // ~3.09 m inner wall face X
  const zBack = p.z0 + p.t + 0.03;     // ~-6.30 m inner west wall
  const zFront = p.z1 - p.t - 0.03;    // ~5.78 m inner east wall
  const len = zFront - zBack;
  const midZ = (zFront + zBack) * 0.5;
  const fy = p.floorY + 0.012;         // interior paving level (~0.462 m)

  const madderMat = new THREE.MeshStandardMaterial({ name: 'Hephaisteion:interior-madder', color: 0x6f2d26, roughness: 0.80, metalness: 0.02 });
  const blueMat = new THREE.MeshStandardMaterial({ name: 'Hephaisteion:interior-blue', color: 0x223b56, roughness: 0.82, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ name: 'Hephaisteion:interior-gilt', color: 0xd9b04c, roughness: 0.30, metalness: 0.86 });
  const bronzeMat = new THREE.MeshStandardMaterial({ name: 'Hephaisteion:interior-bronze', color: 0x5c4328, roughness: 0.42, metalness: 0.78 });
  const marbleMat = new THREE.MeshStandardMaterial({ name: 'Hephaisteion:interior-marble', color: 0xe6dac5, roughness: 0.62, metalness: 0.02 });
  const cedarMat = new THREE.MeshStandardMaterial({ name: 'Hephaisteion:interior-cedar', color: 0x6b4528, roughness: 0.76, metalness: 0.04 });
  const flameMat = getTempleFlameMaterial();
  const smokeMat = getTempleSmokeMaterial();
  const tapCrimsonMat = new THREE.MeshStandardMaterial({
    name: 'Hephaisteion:tapestry-crimson',
    map: makeTapestryTex('#6d221f', '#21354f', '#dfb354'),
    roughness: 0.90, side: THREE.DoubleSide,
  });
  const tapIndigoMat = new THREE.MeshStandardMaterial({
    name: 'Hephaisteion:tapestry-indigo',
    map: makeTapestryTex('#2b2c52', '#6d2420', '#dfb354'),
    roughness: 0.90, side: THREE.DoubleSide,
  });
  const amphoraMat = new THREE.MeshStandardMaterial({
    name: 'Hephaisteion:amphora',
    map: makeAmphoraTex(),
    roughness: 0.46, metalness: 0.05,
  });

  const dadoGeos = [], bandGeos = [], giltGeos = [], bronzeGeos = [], marbleGeos = [], cedarGeos = [], flameGeos = [], smokeGeos = [];
  const tapCrimsonGeos = [], tapIndigoGeos = [], amphoraGeos = [];
  const shGeo = makeShieldGeo(0.44);
  const shRim = new THREE.TorusGeometry(0.44, 0.032, 6, 18);

  // Side walls: madder dado + gilt fillet + blue band + rosettes + tapestries + shields
  for (const s of [-1, 1]) {
    const xF = s * (hw - 0.01);
    dadoGeos.push(new THREE.BoxGeometry(0.04, 1.18, len).translate(xF, fy + 0.59, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.07, 0.07, len).translate(xF - s * 0.02, fy + 1.20, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.07, 0.05, len).translate(xF - s * 0.02, fy + 0.04, midZ));
    bandGeos.push(new THREE.BoxGeometry(0.04, 0.36, len).translate(xF, fy + 4.42, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.06, 0.045, len).translate(xF - s * 0.02, fy + 4.22, midZ));
    giltGeos.push(new THREE.BoxGeometry(0.06, 0.045, len).translate(xF - s * 0.02, fy + 4.62, midZ));

    const ros = new THREE.CylinderGeometry(0.085, 0.085, 0.04, 8).rotateZ(Math.PI * 0.5);
    for (let z = zBack + 1.0; z < zFront - 0.8; z += 1.65) {
      giltGeos.push(ros.clone().translate(xF - s * 0.025, fy + 4.42, z));
    }

    // Two woven tapestries per side wall
    const tapW = 1.45, tapH = 2.65;
    [-3.6, 1.6].forEach((z, idx) => {
      const plane = new THREE.PlaneGeometry(tapW, tapH, 4, 5);
      const pp = plane.attributes.position;
      for (let i = 0; i < pp.count; i++) {
        pp.setZ(i, 0.025 * Math.sin(pp.getX(i) * 4.5) * (0.35 + 0.65 * (0.5 - pp.getY(i) / tapH)));
      }
      plane.computeVertexNormals();
      plane.rotateY(s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
      plane.translate(xF - s * 0.11, fy + 4.02 - tapH * 0.5, z);
      (idx % 2 === 0 ? tapIndigoGeos : tapCrimsonGeos).push(plane);
      giltGeos.push(new THREE.CylinderGeometry(0.026, 0.026, tapW + 0.24, 8).rotateX(Math.PI * 0.5).translate(xF - s * 0.11, fy + 4.05, z));
      for (const end of [-1, 1]) {
        giltGeos.push(new THREE.SphereGeometry(0.048, 8, 6).translate(xF - s * 0.11, fy + 4.05, z + end * (tapW * 0.5 + 0.13)));
      }
    });

    // Votive bronze shields between tapestries
    for (const z of [-1.0, 4.0]) {
      const sh = shGeo.clone().rotateY(s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
      sh.translate(xF - s * 0.06, fy + 2.90, z);
      bronzeGeos.push(sh);
      const rm = shRim.clone().rotateY(s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
      rm.translate(xF - s * 0.08, fy + 2.90, z);
      giltGeos.push(rm);
      giltGeos.push(new THREE.SphereGeometry(0.11, 10, 8).scale(0.45, 1, 1).translate(xF - s * 0.17, fy + 2.90, z));
    }

    // Cedar offering chests along side walls
    for (const z of [0.2, 3.6]) {
      const m = new THREE.Matrix4().makeRotationY(s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5).setPosition(s * (hw - 0.36), fy, z);
      cedarGeos.push(new THREE.BoxGeometry(1.05, 0.48, 0.48).translate(0, 0.26, 0).applyMatrix4(m));
      cedarGeos.push(new THREE.BoxGeometry(1.10, 0.06, 0.52).translate(0, 0.52, 0).applyMatrix4(m));
      for (const bx of [-0.40, 0.40]) bronzeGeos.push(new THREE.BoxGeometry(0.06, 0.52, 0.50).translate(bx, 0.28, 0).applyMatrix4(m));
    }
  }

  // Rear west wall behind Athena & Hephaistos: madder dado + blue frieze band + crimson backdrop tapestry
  const backW = hw * 2;
  dadoGeos.push(new THREE.BoxGeometry(backW, 1.18, 0.04).translate(0, fy + 0.59, zBack + 0.02));
  giltGeos.push(new THREE.BoxGeometry(backW, 0.07, 0.07).translate(0, fy + 1.20, zBack + 0.03));
  bandGeos.push(new THREE.BoxGeometry(backW, 0.36, 0.04).translate(0, fy + 4.42, zBack + 0.02));
  giltGeos.push(new THREE.BoxGeometry(backW, 0.045, 0.06).translate(0, fy + 4.22, zBack + 0.03));
  giltGeos.push(new THREE.BoxGeometry(backW, 0.045, 0.06).translate(0, fy + 4.62, zBack + 0.03));
  {
    const backTap = new THREE.PlaneGeometry(3.8, 3.05, 5, 6);
    const bp = backTap.attributes.position;
    for (let i = 0; i < bp.count; i++) bp.setZ(i, 0.03 * Math.sin(bp.getX(i) * 3.5));
    backTap.computeVertexNormals();
    backTap.translate(0, fy + 2.74, zBack + 0.14);
    tapCrimsonGeos.push(backTap);
    giltGeos.push(new THREE.CylinderGeometry(0.034, 0.034, 4.15, 8).rotateZ(Math.PI * 0.5).translate(0, fy + 4.28, zBack + 0.14));
    for (const end of [-1, 1]) {
      giltGeos.push(new THREE.SphereGeometry(0.060, 10, 8).translate(end * 2.10, fy + 4.28, zBack + 0.14));
    }
  }

  // Bronze lampstands (lychnoi), incense burners (thymiateria), offering table & amphorae
  const lampGeo = makeLampGeo();
  const thymGeo = makeThymGeo();
  const ampGeo = makeAmphoraGeo();
  const phialeGeo = makePhialeGeo(0.16);
  const flameGeo = makeFlameGeo();

  for (const s of [-1, 1]) {
    for (const z of [-2.4, 2.2, 4.4]) {
      const lx = s * 2.22;
      bronzeGeos.push(lampGeo.clone().translate(lx, fy, z));
      giltGeos.push(new THREE.TorusGeometry(0.24, 0.018, 6, 14).rotateX(Math.PI * 0.5).translate(lx, fy + 1.48, z));
      for (const [ox, oz] of [[0, -0.12], [-0.11, 0.08], [0.11, 0.08]]) {
        flameGeos.push(...makeTempleFlameVanes(0.11, 0.21, lx + ox, fy + 1.49, z + oz));
      }
    }
    // Incense burners flanking the Eleusinian cult statue base
    const ix = s * 1.98, iz = p.dais.z + 0.65;
    bronzeGeos.push(thymGeo.clone().translate(ix, fy, iz));
    giltGeos.push(new THREE.TorusGeometry(0.16, 0.015, 6, 12).rotateX(Math.PI * 0.5).translate(ix, fy + 0.95, iz));
    flameGeos.push(...makeTempleFlameVanes(0.11, 0.19, ix, fy + 0.94, iz));
    smokeGeos.push(...makeTempleSmokeVanes(0.28, 0.80, ix, fy + 1.10, iz));

    // Amphorae flanking rear corners & doorway
    for (const [ax, az] of [[s * 2.45, zBack + 0.65], [s * 2.45, zBack + 1.15], [s * 2.45, zFront - 0.75]]) {
      amphoraGeos.push(ampGeo.clone().translate(ax, fy, az));
    }
  }

  // Marble offering table (trapeza) centered cleanly before the Eleusinian base
  {
    const tz = p.dais.z + 2.05;
    marbleGeos.push(new THREE.BoxGeometry(1.65, 0.09, 0.78).translate(0, fy + 0.74, tz));
    giltGeos.push(new THREE.BoxGeometry(1.69, 0.025, 0.82).translate(0, fy + 0.72, tz));
    for (const lx of [-0.58, 0.58]) marbleGeos.push(new THREE.BoxGeometry(0.10, 0.70, 0.62).translate(lx, fy + 0.35, tz));
    for (const ox of [-0.46, 0.0, 0.46]) giltGeos.push(phialeGeo.clone().translate(ox, fy + 0.785, tz));
  }

  // Gilt rosettes along the rear blue frieze band (matching side walls)
  {
    const ros = new THREE.CylinderGeometry(0.085, 0.085, 0.04, 8).rotateX(Math.PI * 0.5);
    for (const rx of [-2.4, -1.2, 0.0, 1.2, 2.4]) {
      giltGeos.push(ros.clone().translate(rx, fy + 4.42, zBack + 0.045));
    }
  }

  // Two inscribed marble building-account stelai (IG I³ 472) & carved diphroi
  for (const s of [-1, 1]) {
    const mS = new THREE.Matrix4().makeRotationY(s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5).setPosition(s * (hw - 0.32), fy, 2.8);
    marbleGeos.push(new THREE.BoxGeometry(0.58, 0.12, 0.34).translate(0, 0.06, 0).applyMatrix4(mS));
    marbleGeos.push(new THREE.BoxGeometry(0.44, 1.18, 0.12).translate(0, 0.71, 0).applyMatrix4(mS));
    marbleGeos.push(new THREE.BoxGeometry(0.54, 0.10, 0.20).translate(0, 1.35, 0).applyMatrix4(mS));
    giltGeos.push(new THREE.SphereGeometry(0.055, 8, 6).translate(0, 1.44, 0).applyMatrix4(mS));
    bronzeGeos.push(new THREE.BoxGeometry(0.32, 0.88, 0.025).translate(0, 0.72, 0.065).applyMatrix4(mS));

    const mD = new THREE.Matrix4().makeRotationY(s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5).setPosition(s * (hw - 0.42), fy, -1.0);
    cedarGeos.push(new THREE.BoxGeometry(0.60, 0.05, 0.40).translate(0, 0.44, 0).applyMatrix4(mD));
    giltGeos.push(new THREE.BoxGeometry(0.62, 0.02, 0.42).translate(0, 0.40, 0).applyMatrix4(mD));
    for (const lx of [-0.22, 0.22]) for (const lz of [-0.14, 0.14]) {
      bronzeGeos.push(new THREE.CylinderGeometry(0.024, 0.018, 0.44, 7).translate(lx, 0.22, lz).applyMatrix4(mD));
    }
  }

  // Feathered warm sunlit doorway dust shafts (soft vertical+horizontal alpha)
  {
    const sc = document.createElement('canvas');
    sc.width = 128; sc.height = 256;
    const sctx = sc.getContext('2d');
    const vg = sctx.createLinearGradient(0, 0, 0, 256);
    vg.addColorStop(0.00, 'rgba(255,228,176,0.0)');
    vg.addColorStop(0.24, 'rgba(255,228,176,0.85)');
    vg.addColorStop(0.74, 'rgba(255,228,176,0.40)');
    vg.addColorStop(1.00, 'rgba(255,228,176,0.0)');
    sctx.fillStyle = vg;
    sctx.fillRect(0, 0, 128, 256);
    sctx.globalCompositeOperation = 'destination-in';
    const hg = sctx.createLinearGradient(0, 0, 128, 0);
    hg.addColorStop(0.00, 'rgba(255,255,255,0.0)');
    hg.addColorStop(0.30, 'rgba(255,255,255,1.0)');
    hg.addColorStop(0.70, 'rgba(255,255,255,1.0)');
    hg.addColorStop(1.00, 'rgba(255,255,255,0.0)');
    sctx.fillStyle = hg;
    sctx.fillRect(0, 0, 128, 256);
    const stex = new THREE.CanvasTexture(sc);
    stex.colorSpace = THREE.SRGBColorSpace;
    const shaftMat = new THREE.MeshBasicMaterial({
      name: 'Hephaisteion:interior-sunshaft',
      map: stex, color: 0xffe4b0, transparent: true, opacity: 0.052,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const shGeos = [];
    for (const [ox, ang] of [[-0.4, 0.06], [0.4, -0.06]]) {
      const s = new THREE.PlaneGeometry(2.2, 8.8);
      s.rotateX(-Math.PI * 0.34);
      s.rotateY(ang);
      s.translate(ox, fy + 2.4, 1.8);
      shGeos.push(s);
    }
    const shafts = new THREE.Mesh(mergeGeometries(shGeos), shaftMat);
    shafts.name = 'Hephaisteion:interior-sunshafts';
    shafts.renderOrder = 4;
    shafts.userData.noMerge = true;
    shafts.userData.castShadow = false;
    ig.add(shafts);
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
  addMerged('Hephaisteion:interior-dado', dadoGeos, madderMat);
  addMerged('Hephaisteion:interior-blue-bands', bandGeos, blueMat);
  addMerged('Hephaisteion:interior-gilt-trim', giltGeos, goldMat);
  addMerged('Hephaisteion:interior-bronzes', bronzeGeos, bronzeMat);
  addMerged('Hephaisteion:interior-tables', marbleGeos, marbleMat);
  addMerged('Hephaisteion:interior-chests', cedarGeos, cedarMat);
  addMerged('Hephaisteion:interior-flames', flameGeos, flameMat);
  addMerged('Hephaisteion:interior-incense-smoke', smokeGeos, smokeMat);
  addMerged('Hephaisteion:interior-tapestries-crimson', tapCrimsonGeos, tapCrimsonMat);
  addMerged('Hephaisteion:interior-tapestries-indigo', tapIndigoGeos, tapIndigoMat);
  addMerged('Hephaisteion:interior-amphorae', amphoraGeos, amphoraMat);

  // Dark Eleusinian limestone & Pentelic marble nave floor inlay
  if (typeof document !== 'undefined') {
    ig.add(makeTempleInlayMesh({
      name: 'Hephaisteion:eleusinian-floor-inlay',
      width: 3.8,
      depth: 6.8,
      x: 0,
      y: fy + 0.008,
      z: 1.6,
    }));
  }

  // 4 warm amber sacred firelight pools (castShadow: false)
  for (const [lx, ly, lz, intensity] of [
    [-2.1, 2.5, -2.0, 16], [2.1, 2.5, -2.0, 16],
    [-2.0, 2.4,  2.6, 12], [2.0, 2.4,  2.6, 12],
  ]) {
    const pt = new THREE.PointLight(0xffb45c, intensity, 12, 1.6);
    pt.position.set(lx, ly, lz);
    pt.castShadow = false;
    ig.add(pt);
  }

  // Furniture and wall bands are not floors to walk on.

  ig.traverse(o=>{if(o.isMesh&&!/floor/.test(o.name))o.userData.walkable=false});

  grp.add(ig);
  return ig;
}

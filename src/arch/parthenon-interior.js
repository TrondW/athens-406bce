// 406 BCE Parthenon interior furnishings, wall coverings, ritual gear & lighting.
//
// Primary historical references:
// - IG I³ 292-362 (esp. IG I³ 343 & 362): Parthenon treasure inventories of the
//   Hekatompedos (east naos) & Parthenon (west treasure room) — cataloguing
//   parapetasmata poikila (patterned woven hangings), lychnoi (lampstands),
//   thymiateria (incense burners), trapezai (offering tables), diphroi (stools),
//   kibotoi (chests), gilded phialai, Panathenaic amphorae & votive shields.
// - Pausanias 1.24.5-7; Stevens, Hesperia 24 (1955), pp. 255-257.
//
// Conjectural staging: exact placements, hues, textile weave patterns, and
// warm firelight intensity are interpretive reconstructions respecting the
// unobstructed central sightline to Athena Parthenos and the Pandora plinth.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sanctuary as room, plinthFront } from './naos.js';
import { plan, partitionZ } from './parthenon.js';
import { makeTempleInlayMesh } from './pebble-mosaic.js';
import { getTempleFlameMaterial, getTempleSmokeMaterial, makeTempleFlameVanes, makeTempleSmokeVanes } from './temple-fire.js';

function makeTapestryTexture(primary = '#6b2220', secondary = '#23344d', gold = '#d4a84f') {
  const W = 256, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // Rich woven wool ground with subtle vertical warp ribbing
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let x = 0; x < W; x += 4) ctx.fillRect(x, 0, 1, H);
  ctx.fillStyle = 'rgba(255,235,200,0.05)';
  for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1);

  // Outer indigo/purple framing borders
  ctx.fillStyle = secondary;
  ctx.fillRect(0, 0, 22, H);
  ctx.fillRect(W - 22, 0, 22, H);
  ctx.fillRect(0, 0, W, 34);
  ctx.fillRect(0, H - 56, W, 56);

  // Gold woven trim lines
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 36, W - 48, H - 94);
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 46, W - 68, H - 114);

  // Classical Greek key / meander bands (top & bottom)
  const drawMeanderBand = (y0, bandH) => {
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    const step = 28;
    for (let x = 28; x < W - 40; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y0 + bandH - 4);
      ctx.lineTo(x, y0 + 4);
      ctx.lineTo(x + step - 6, y0 + 4);
      ctx.lineTo(x + step - 6, y0 + bandH - 10);
      ctx.lineTo(x + 8, y0 + bandH - 10);
      ctx.lineTo(x + 8, y0 + 11);
      ctx.lineTo(x + step - 13, y0 + 11);
      ctx.stroke();
    }
  };
  drawMeanderBand(52, 26);
  drawMeanderBand(H - 112, 26);

  // Central gold sun/palmette medallion + rhythmic geometric diamond motifs
  ctx.save();
  ctx.translate(W / 2, H * 0.44);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = gold;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(7, -34);
    ctx.lineTo(0, -42);
    ctx.lineTo(-7, -34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle woven diamond lattice above & below medallion
  ctx.strokeStyle = 'rgba(212,168,79,0.55)';
  ctx.lineWidth = 2;
  for (const cy of [122, H - 156]) {
    for (let x = 58; x <= W - 58; x += 35) {
      ctx.beginPath();
      ctx.moveTo(x, cy - 12);
      ctx.lineTo(x + 12, cy);
      ctx.lineTo(x, cy + 12);
      ctx.lineTo(x - 12, cy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Bottom golden fringe tassels
  ctx.fillStyle = gold;
  for (let x = 8; x < W - 4; x += 10) {
    ctx.fillRect(x, H - 52, 4, 48);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeAmphoraTexture() {
  const W = 128, H = 256;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  // Warm Attic orange-red clay ground
  ctx.fillStyle = '#c46c3a';
  ctx.fillRect(0, 0, W, H);
  // Glossy black slip neck, foot & shoulder bands
  ctx.fillStyle = '#1f1916';
  ctx.fillRect(0, 0, W, 42);
  ctx.fillRect(0, H - 48, W, 48);
  ctx.fillRect(0, 60, W, 12);
  ctx.fillRect(0, 178, W, 10);
  // Stylized black-figure athletic frieze band
  ctx.fillStyle = '#1c1613';
  for (let x = 10; x < W - 10; x += 28) {
    ctx.beginPath();
    ctx.arc(x + 10, 108, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 5, 114, 10, 28);
    ctx.fillRect(x + 3, 142, 5, 24);
    ctx.fillRect(x + 12, 142, 5, 24);
    ctx.fillRect(x - 2, 118, 8, 5);
    ctx.fillRect(x + 14, 118, 8, 5);
  }
  // Ochre ray band near foot
  ctx.fillStyle = '#d8a66a';
  for (let x = 0; x < W; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, H - 48);
    ctx.lineTo(x + 8, H - 72);
    ctx.lineTo(x + 16, H - 48);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeShieldGeo(r = 0.56) {
  const pts = [
    new THREE.Vector2(0.0, 0.14),
    new THREE.Vector2(r * 0.40, 0.12),
    new THREE.Vector2(r * 0.78, 0.06),
    new THREE.Vector2(r * 0.92, 0.02),
    new THREE.Vector2(r, 0.0),
    new THREE.Vector2(r, -0.02),
  ];
  const g = new THREE.LatheGeometry(pts, 20);
  // Reverse triangle winding so outward convex face (+Y -> +Z) renders front-facing.
  const idx = g.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t;
  }
  g.rotateX(Math.PI * 0.5);
  g.computeVertexNormals();
  return g;
}

function makeAmphoraGeo(scale = 1.0) {
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.11, 0.00),
    new THREE.Vector2(0.08, 0.08),
    new THREE.Vector2(0.22, 0.30),
    new THREE.Vector2(0.27, 0.52),
    new THREE.Vector2(0.21, 0.72),
    new THREE.Vector2(0.08, 0.84),
    new THREE.Vector2(0.09, 0.98),
    new THREE.Vector2(0.15, 1.04),
    new THREE.Vector2(0.11, 1.06),
  ].map(v => v.multiplyScalar(scale));
  return new THREE.LatheGeometry(pts, 14);
}

function makeLampstandGeo() {
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.32, 0.00),
    new THREE.Vector2(0.30, 0.06),
    new THREE.Vector2(0.16, 0.14),
    new THREE.Vector2(0.065, 0.24),
    new THREE.Vector2(0.042, 1.28),
    new THREE.Vector2(0.090, 1.38),
    new THREE.Vector2(0.055, 1.44),
    new THREE.Vector2(0.18, 1.54),
    new THREE.Vector2(0.30, 1.66),
    new THREE.Vector2(0.32, 1.72),
    new THREE.Vector2(0.25, 1.70),
    new THREE.Vector2(0.02, 1.60),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

function makeThymiaterionGeo() {
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.24, 0.00),
    new THREE.Vector2(0.20, 0.07),
    new THREE.Vector2(0.06, 0.16),
    new THREE.Vector2(0.032, 0.72),
    new THREE.Vector2(0.075, 0.80),
    new THREE.Vector2(0.045, 0.90),
    new THREE.Vector2(0.18, 1.02),
    new THREE.Vector2(0.20, 1.10),
    new THREE.Vector2(0.02, 1.04),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function makeFlameGeo() {
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.026, 0.02),
    new THREE.Vector2(0.032, 0.06),
    new THREE.Vector2(0.018, 0.12),
    new THREE.Vector2(0.001, 0.19),
  ];
  return new THREE.LatheGeometry(pts, 8);
}

function makePhialeGeo(r = 0.20) {
  const pts = [
    new THREE.Vector2(0.00, 0.03),
    new THREE.Vector2(r * 0.28, 0.01),
    new THREE.Vector2(r * 0.65, 0.01),
    new THREE.Vector2(r * 0.95, 0.05),
    new THREE.Vector2(r, 0.065),
  ];
  const g = new THREE.LatheGeometry(pts, 14);
  const idx = g.index.array;
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  g.computeVertexNormals();
  return g;
}

/**
 * Populate the Parthenon East naos (Hekatompedos) and West treasure chamber
 * with historically grounded 406 BCE wall coverings, ritual gear, lamps & light.
 */
export function buildParthenonInterior(grp) {
  if (!grp) return null;
  const ig = new THREE.Group();
  ig.name = 'Parthenon:interior-furnishings';
  ig.userData.basis = 'conjectural-ig-i3-343';

  const hw = plan.cw * 0.5 - plan.t - 0.01; // inner side wall face X (~9.92 m)
  const zEast = plan.z1 - plan.t - 0.02;    // inner east wall face Z (~24.40 m)
  const zPartE = partitionZ + 0.06;         // east face of partition wall (~-7.14 m)
  const zPartW = partitionZ - 0.56;         // west face of partition wall (~-7.76 m)
  const zWest = plan.z0 + plan.t + 0.02;    // inner west wall face Z (~-24.40 m)
  const pY = room.pavement;                 // nave pavement (0.47 m)
  const aY = pY + 0.04;                     // side aisle pavement (0.51 m)

  // --- Shared Materials (zero external textures, fast WebGL2!) ---
  const madderMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:interior-madder-dado',
    color: 0x6f2d26,
    roughness: 0.80,
    metalness: 0.02,
  });
  const blueFriezeMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:interior-blue-band',
    color: 0x223b56,
    roughness: 0.82,
    metalness: 0.02,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:interior-gilt',
    color: 0xd9b04c,
    roughness: 0.30,
    metalness: 0.86,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:interior-bronze',
    color: 0x5c4328,
    roughness: 0.42,
    metalness: 0.78,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:interior-marble-table',
    color: 0xe6dac5,
    roughness: 0.62,
    metalness: 0.02,
  });
  const cedarMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:interior-cedar',
    color: 0x6b4528,
    roughness: 0.76,
    metalness: 0.04,
  });
  const flameMat = getTempleFlameMaterial();
  const smokeMat = getTempleSmokeMaterial();

  // Two woven tapestry palettes (crimson + deep indigo-purple)
  const tapCrimsonMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:tapestry-crimson',
    map: makeTapestryTexture('#6d221f', '#21354f', '#dfb354'),
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const tapIndigoMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:tapestry-indigo',
    map: makeTapestryTexture('#2b2c52', '#6d2420', '#dfb354'),
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const amphoraMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:panathenaic-amphora',
    map: makeAmphoraTexture(),
    roughness: 0.46,
    metalness: 0.05,
  });

  // Helper to batch clean geometry into one mesh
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

  // --- 1. Painted Madder Dado + Gilded Fillet + Egyptian-Blue Upper Band + Rosettes ---
  const dadoGeos = [], bandGeos = [], giltGeos = [], bronzeGeos = [], marbleGeos = [], cedarGeos = [], flameGeos = [], smokeGeos = [];
  const tapCrimsonGeos = [], tapIndigoGeos = [], amphoraGeos = [];

  const eastLen = zEast - zPartE;
  const eastMidZ = (zEast + zPartE) * 0.5;
  const westLen = zPartW - zWest;
  const westMidZ = (zPartW + zWest) * 0.5;

  for (const s of [-1, 1]) {
    const xFace = s * (hw - 0.02);
    // East naos side walls: madder dado (y = aY..2.05) + gilt trim + blue frieze band (y = 6.32..6.86)
    dadoGeos.push(new THREE.BoxGeometry(0.04, 1.56, eastLen).translate(xFace, aY + 0.78, eastMidZ));
    giltGeos.push(new THREE.BoxGeometry(0.08, 0.09, eastLen).translate(xFace - s * 0.02, aY + 1.58, eastMidZ));
    giltGeos.push(new THREE.BoxGeometry(0.08, 0.07, eastLen).translate(xFace - s * 0.02, aY + 0.05, eastMidZ));
    bandGeos.push(new THREE.BoxGeometry(0.04, 0.52, eastLen).translate(xFace, 6.56, eastMidZ));
    giltGeos.push(new THREE.BoxGeometry(0.07, 0.06, eastLen).translate(xFace - s * 0.02, 6.30, eastMidZ));
    giltGeos.push(new THREE.BoxGeometry(0.07, 0.06, eastLen).translate(xFace - s * 0.02, 6.82, eastMidZ));

    // West treasure room side walls: madder dado + gilt trim + blue band
    dadoGeos.push(new THREE.BoxGeometry(0.04, 1.44, westLen).translate(xFace, pY + 0.72, westMidZ));
    giltGeos.push(new THREE.BoxGeometry(0.08, 0.08, westLen).translate(xFace - s * 0.02, pY + 1.46, westMidZ));
    bandGeos.push(new THREE.BoxGeometry(0.04, 0.44, westLen).translate(xFace, 5.20, westMidZ));
    giltGeos.push(new THREE.BoxGeometry(0.07, 0.05, westLen).translate(xFace - s * 0.02, 4.98, westMidZ));
    giltGeos.push(new THREE.BoxGeometry(0.07, 0.05, westLen).translate(xFace - s * 0.02, 5.42, westMidZ));

    // Gilded bronze rosette studs along the blue frieze bands
    const rosBase = new THREE.CylinderGeometry(0.11, 0.11, 0.05, 8).rotateZ(Math.PI * 0.5);
    for (let z = zPartE + 1.4; z < zEast - 1.0; z += 2.2) {
      giltGeos.push(rosBase.clone().translate(xFace - s * 0.03, 6.56, z));
    }
    for (let z = zWest + 1.4; z < zPartW - 1.0; z += 2.2) {
      giltGeos.push(rosBase.clone().translate(xFace - s * 0.03, 5.20, z));
    }

    // --- 2. Monumental Woven Parapetasmata (Tapestry Hangings) on Gilded Rods ---
    const tapW = 2.05, tapH = 3.85;
    const addTapestry = (z, yTop, target) => {
      const plane = new THREE.PlaneGeometry(tapW, tapH, 4, 6);
      // Gentle draped vertical fabric ripple
      const pp = plane.attributes.position;
      for (let i = 0; i < pp.count; i++) {
        const px = pp.getX(i), py = pp.getY(i);
        pp.setZ(i, 0.035 * Math.sin(px * 4.2) * (0.35 + 0.65 * (0.5 - py / tapH)));
      }
      plane.computeVertexNormals();
      plane.rotateY(s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
      plane.translate(xFace - s * 0.14, yTop - tapH * 0.5, z);
      target.push(plane);
      // Gilded bronze suspension rod + acorn finials
      const rod = new THREE.CylinderGeometry(0.032, 0.032, tapW + 0.34, 8)
        .rotateX(Math.PI * 0.5)
        .translate(xFace - s * 0.14, yTop + 0.04, z);
      giltGeos.push(rod);
      for (const end of [-1, 1]) {
        giltGeos.push(new THREE.SphereGeometry(0.06, 8, 6).translate(xFace - s * 0.14, yTop + 0.04, z + end * (tapW * 0.5 + 0.18)));
      }
    };

    const eastTapZs = [-2.6, 2.2, 7.0, 11.8, 16.6, 21.0];
    eastTapZs.forEach((z, idx) => addTapestry(z, 6.08, idx % 2 === 0 ? tapCrimsonGeos : tapIndigoGeos));

    const westTapZs = [-21.0, -16.2, -11.4];
    westTapZs.forEach((z, idx) => addTapestry(z, 4.78, idx % 2 === 0 ? tapIndigoGeos : tapCrimsonGeos));

    // --- 3. Embossed Gilded Bronze Votive Shields (Aspides) ---
    const shGeo = makeShieldGeo(0.56);
    const shRim = new THREE.TorusGeometry(0.56, 0.04, 6, 20);
    const shieldZsEast = [-0.2, 4.6, 9.4, 14.2, 19.0];
    for (const z of shieldZsEast) {
      const sh = shGeo.clone().rotateY(s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
      sh.translate(xFace - s * 0.08, 4.35, z);
      bronzeGeos.push(sh);
      const rm = shRim.clone().rotateY(s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
      rm.translate(xFace - s * 0.10, 4.35, z);
      giltGeos.push(rm);
      // Central gilt boss (omphalos)
      giltGeos.push(new THREE.SphereGeometry(0.14, 10, 8).scale(0.45, 1, 1).translate(xFace - s * 0.22, 4.35, z));
    }
    for (const z of [-18.6, -13.8]) {
      const sh = shGeo.clone().rotateY(s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
      sh.translate(xFace - s * 0.08, 3.35, z);
      bronzeGeos.push(sh);
      const rm = shRim.clone().rotateY(s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
      rm.translate(xFace - s * 0.10, 3.35, z);
      giltGeos.push(rm);
      giltGeos.push(new THREE.SphereGeometry(0.14, 10, 8).scale(0.45, 1, 1).translate(xFace - s * 0.22, 3.35, z));
    }
  }

  // East partition wall flanking Athena (wide madder dado + gilt bands behind columns)
  for (const s of [-1, 1]) {
    dadoGeos.push(new THREE.BoxGeometry(hw - 3.0, 1.56, 0.04).translate(s * (hw + 3.0) * 0.5, pY + 0.78, zPartE + 0.02));
    giltGeos.push(new THREE.BoxGeometry(hw - 3.0, 0.09, 0.08).translate(s * (hw + 3.0) * 0.5, pY + 1.58, zPartE + 0.03));
  }
  // Behind Athena: deep royal madder-red & gilt tapestry backdrop framing her gold & ivory silhouette
  {
    const backTap = new THREE.PlaneGeometry(5.6, 5.2, 6, 8);
    const bp = backTap.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      bp.setZ(i, 0.04 * Math.sin(bp.getX(i) * 3.0));
    }
    backTap.computeVertexNormals();
    backTap.translate(0, 4.10, zPartE + 0.14);
    tapCrimsonGeos.push(backTap);
    giltGeos.push(new THREE.CylinderGeometry(0.04, 0.04, 6.2, 8).rotateZ(Math.PI * 0.5).translate(0, 6.76, zPartE + 0.14));
  }

  // --- 4. Two Rows of Tall Bronze Oil Lampstands (Lychnoi) along the East Nave ---
  const lampGeo = makeLampstandGeo();
  const flameGeo = makeFlameGeo();
  const naveLampZs = [6.8, 11.4, 16.0, 20.4];
  for (const s of [-1, 1]) {
    for (const z of naveLampZs) {
      const lx = s * 5.05;
      bronzeGeos.push(lampGeo.clone().translate(lx, pY, z));
      giltGeos.push(new THREE.TorusGeometry(0.29, 0.022, 6, 16).rotateX(Math.PI * 0.5).translate(lx, pY + 1.70, z));
      for (const [ox, oz] of [[0, -0.15], [-0.14, 0.10], [0.14, 0.10]]) {
        flameGeos.push(...makeTempleFlameVanes(0.11, 0.22, lx + ox, pY + 1.71, z + oz));
      }
    }
  }
  // Additional bronze lampstands flanking the West treasure room corners
  for (const s of [-1, 1]) {
    for (const z of [-15.2, -20.4]) {
      const lx = s * 6.8;
      bronzeGeos.push(lampGeo.clone().translate(lx, pY, z));
      giltGeos.push(new THREE.TorusGeometry(0.29, 0.022, 6, 16).rotateX(Math.PI * 0.5).translate(lx, pY + 1.70, z));
      for (const [ox, oz] of [[0, -0.15], [-0.14, 0.10], [0.14, 0.10]]) {
        flameGeos.push(...makeTempleFlameVanes(0.11, 0.22, lx + ox, pY + 1.71, z + oz));
      }
    }
  }

  // --- 5. Offering Tables (Trapezai), Gilded Phialai & Incense Burners (Thymiateria) ---
  const thymGeo = makeThymiaterionGeo();
  const phialeGeo = makePhialeGeo(0.19);
  for (const s of [-1, 1]) {
    // Flanking marble offering tables set clearly forward & outboard of Pandora plinth
    const tx = s * 3.15, tz = plinthFront + 2.6;
    // Slab top + 2 carved slab legs
    marbleGeos.push(new THREE.BoxGeometry(1.75, 0.10, 0.86).translate(tx, pY + 0.86, tz));
    giltGeos.push(new THREE.BoxGeometry(1.79, 0.03, 0.90).translate(tx, pY + 0.84, tz));
    for (const lx of [-0.62, 0.62]) {
      marbleGeos.push(new THREE.BoxGeometry(0.12, 0.82, 0.68).translate(tx + lx, pY + 0.41, tz));
    }
    // Gilded phialai & small incense burner resting flush on the table
    for (const ox of [-0.50, 0.0, 0.50]) {
      giltGeos.push(phialeGeo.clone().translate(tx + ox, pY + 0.91, tz));
    }
    // Tall bronze thymiaterion flanking the Pandora plinth corners
    const ix = s * 4.55, iz = plinthFront + 0.65;
    bronzeGeos.push(thymGeo.clone().translate(ix, pY, iz));
    giltGeos.push(new THREE.TorusGeometry(0.19, 0.018, 6, 14).rotateX(Math.PI * 0.5).translate(ix, pY + 1.09, iz));
    flameGeos.push(...makeTempleFlameVanes(0.12, 0.20, ix, pY + 1.07, iz));
    smokeGeos.push(...makeTempleSmokeVanes(0.32, 0.90, ix, pY + 1.24, iz));
  }

  // --- 6. Panathenaic Prize Amphorae & Cedar Treasure Chests (IG I³ 343) ---
  const ampGeo = makeAmphoraGeo(1.0);
  const eastAmpSpots = [
    [-4.6, 22.8], [-5.25, 22.4], [4.6, 22.8], [5.25, 22.4],
    [-8.6, 18.2], [-8.6, 17.5], [8.6, 18.2], [8.6, 17.5],
    [-8.6, 8.6],  [8.6, 8.6],
  ];
  for (const [ax, az] of eastAmpSpots) {
    const fy = Math.abs(ax) > 6.0 ? aY : pY;
    amphoraGeos.push(ampGeo.clone().translate(ax, fy, az));
  }
  const westAmpSpots = [
    [-8.2, -10.8], [-8.2, -11.6], [8.2, -10.8], [8.2, -11.6],
    [-5.8, -8.8],  [5.8, -8.8],   [-8.2, -22.2], [8.2, -22.2],
  ];
  for (const [ax, az] of westAmpSpots) {
    amphoraGeos.push(ampGeo.clone().translate(ax, pY, az));
  }

  // Cedar offering benches / treasure chests (kibotoi) along side aisles
  const addChest = (x, z, fy, rotY = 0) => {
    const m = new THREE.Matrix4().makeRotationY(rotY).setPosition(x, fy, z);
    const body = new THREE.BoxGeometry(1.45, 0.62, 0.62).translate(0, 0.36, 0).applyMatrix4(m);
    const lid = new THREE.BoxGeometry(1.52, 0.08, 0.68).translate(0, 0.70, 0).applyMatrix4(m);
    cedarGeos.push(body, lid);
    for (const bx of [-0.56, 0.56]) {
      bronzeGeos.push(new THREE.BoxGeometry(0.08, 0.68, 0.66).translate(bx, 0.38, 0).applyMatrix4(m));
    }
    giltGeos.push(new THREE.BoxGeometry(0.14, 0.16, 0.06).translate(0, 0.54, 0.33).applyMatrix4(m));
  };
  for (const s of [-1, 1]) {
    for (const z of [2.2, 11.8]) {
      addChest(s * 9.05, z, aY, s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
    }
    for (const z of [-13.6, -18.4]) {
      addChest(s * 9.05, z, pY, s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
    }
  }

  // West treasure room display table with gilded phialai beneath the laurel wreath
  {
    const tx = 0, tz = zPartW - 2.6;
    marbleGeos.push(new THREE.BoxGeometry(2.6, 0.12, 1.05).translate(tx, pY + 0.88, tz));
    giltGeos.push(new THREE.BoxGeometry(2.64, 0.03, 1.09).translate(tx, pY + 0.86, tz));
    for (const lx of [-0.96, 0.96]) {
      marbleGeos.push(new THREE.BoxGeometry(0.14, 0.84, 0.82).translate(tx + lx, pY + 0.42, tz));
    }
    for (const ox of [-0.90, -0.45, 0.0, 0.45, 0.90]) {
      giltGeos.push(phialeGeo.clone().translate(tx + ox, pY + 0.94, tz));
    }
  }

  // --- 6b. Gilded Laurel Festoon Garlands between Lower Colonnade Bays ---
  {
    const bayZs = [-4.53, -1.71, 1.11, 3.93, 6.75, 9.57, 12.39, 15.21, 18.03, 20.83];
    for (const s of [-1, 1]) {
      const gx = s * 6.74;
      for (let i = 0; i < bayZs.length - 1; i++) {
        const z0 = bayZs[i] + 0.42, z1 = bayZs[i + 1] - 0.42;
        const zm = (z0 + z1) * 0.5;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(gx, 6.62, z0),
          new THREE.Vector3(gx, 6.18, zm),
          new THREE.Vector3(gx, 6.62, z1),
        ]);
        giltGeos.push(new THREE.TubeGeometry(curve, 12, 0.055, 6, false));
        // Suspended central gilt pendant boss
        giltGeos.push(new THREE.SphereGeometry(0.085, 8, 6).translate(gx, 6.08, zm));
      }
    }
  }

  // --- 6c. Inscribed Marble Treasurer Inventory Stelai (IG I³ 343) & Diphroi Stools ---
  const addStele = (x, z, fy, rotY) => {
    const m = new THREE.Matrix4().makeRotationY(rotY).setPosition(x, fy, z);
    // Stepped base + tapered slab + pediment cap
    marbleGeos.push(new THREE.BoxGeometry(0.76, 0.16, 0.42).translate(0, 0.08, 0).applyMatrix4(m));
    marbleGeos.push(new THREE.BoxGeometry(0.56, 1.48, 0.16).translate(0, 0.90, 0).applyMatrix4(m));
    marbleGeos.push(new THREE.BoxGeometry(0.68, 0.12, 0.24).translate(0, 1.70, 0).applyMatrix4(m));
    // Central gilt acroterion boss & bronze inlay plaque border
    giltGeos.push(new THREE.SphereGeometry(0.075, 8, 6).translate(0, 1.82, 0).applyMatrix4(m));
    bronzeGeos.push(new THREE.BoxGeometry(0.42, 1.10, 0.03).translate(0, 0.92, 0.085).applyMatrix4(m));
  };
  addStele(-8.55, 14.6, aY, Math.PI * 0.5);
  addStele( 8.55, 14.6, aY, -Math.PI * 0.5);
  addStele(-8.55, -16.8, pY, Math.PI * 0.5);
  addStele( 8.55, -16.8, pY, -Math.PI * 0.5);

  const addDiphros = (x, z, fy, rotY) => {
    const m = new THREE.Matrix4().makeRotationY(rotY).setPosition(x, fy, z);
    cedarGeos.push(new THREE.BoxGeometry(0.68, 0.06, 0.46).translate(0, 0.48, 0).applyMatrix4(m));
    giltGeos.push(new THREE.BoxGeometry(0.70, 0.025, 0.48).translate(0, 0.44, 0).applyMatrix4(m));
    for (const lx of [-0.26, 0.26]) for (const lz of [-0.16, 0.16]) {
      bronzeGeos.push(new THREE.CylinderGeometry(0.028, 0.022, 0.48, 7).translate(lx, 0.24, lz).applyMatrix4(m));
    }
  };
  for (const s of [-1, 1]) {
    addDiphros(s * 8.45, 5.2, aY, s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
    addDiphros(s * 8.45, 19.6, aY, s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
  }

  // Merge everything cleanly (low draw calls!)
  addMerged('Parthenon:interior-dado', dadoGeos, madderMat);
  addMerged('Parthenon:interior-blue-bands', bandGeos, blueFriezeMat);
  addMerged('Parthenon:interior-gilt-trim', giltGeos, goldMat);
  addMerged('Parthenon:interior-bronzes', bronzeGeos, bronzeMat);
  addMerged('Parthenon:interior-tables', marbleGeos, marbleMat);
  addMerged('Parthenon:interior-chests', cedarGeos, cedarMat);
  addMerged('Parthenon:interior-flames', flameGeos, flameMat);
  addMerged('Parthenon:interior-incense-smoke', smokeGeos, smokeMat);
  addMerged('Parthenon:interior-tapestries-crimson', tapCrimsonGeos, tapCrimsonMat);
  addMerged('Parthenon:interior-tapestries-indigo', tapIndigoGeos, tapIndigoMat);
  addMerged('Parthenon:interior-amphorae', amphoraGeos, amphoraMat);

  // --- 6c. Dark Eleusinian Limestone & Pentelic Marble Processional Nave Inlay ---
  // Conjectural echo of Pheidias's Eleusinian floor before Zeus at Olympia.
  if (typeof document !== 'undefined') {
    ig.add(makeTempleInlayMesh({
      name: 'Parthenon:eleusinian-floor-inlay',
      width: 6.6,
      depth: 19.6,
      x: 0,
      y: pY + 0.008,
      z: 13.6,
    }));
  }

  // --- 6d. Subtle Sunlit Doorway Dust Shafts (feathered soft alpha gradient) ---
  {
    const sc = document.createElement('canvas');
    sc.width = 128; sc.height = 256;
    const sctx = sc.getContext('2d');
    const vg = sctx.createLinearGradient(0, 0, 0, 256);
    vg.addColorStop(0.00, 'rgba(255,228,176,0.0)');
    vg.addColorStop(0.22, 'rgba(255,228,176,0.85)');
    vg.addColorStop(0.72, 'rgba(255,228,176,0.45)');
    vg.addColorStop(1.00, 'rgba(255,228,176,0.0)');
    sctx.fillStyle = vg;
    sctx.fillRect(0, 0, 128, 256);
    // Multiply horizontal bell fade so left/right edges vanish cleanly
    sctx.globalCompositeOperation = 'destination-in';
    const hg = sctx.createLinearGradient(0, 0, 128, 0);
    hg.addColorStop(0.00, 'rgba(255,255,255,0.0)');
    hg.addColorStop(0.28, 'rgba(255,255,255,1.0)');
    hg.addColorStop(0.50, 'rgba(255,255,255,1.0)');
    hg.addColorStop(0.72, 'rgba(255,255,255,1.0)');
    hg.addColorStop(1.00, 'rgba(255,255,255,0.0)');
    sctx.fillStyle = hg;
    sctx.fillRect(0, 0, 128, 256);
    const stex = new THREE.CanvasTexture(sc);
    stex.colorSpace = THREE.SRGBColorSpace;
    const shaftMat = new THREE.MeshBasicMaterial({
      name: 'Parthenon:interior-sunshaft',
      map: stex,
      color: 0xffe4b0,
      transparent: true,
      opacity: 0.055,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const shaftGeos = [];
    for (const [ox, ang] of [[-0.8, 0.08], [0.0, 0.03], [0.8, -0.05]]) {
      const s = new THREE.PlaneGeometry(3.8, 16.5);
      s.rotateX(-Math.PI * 0.34);
      s.rotateY(ang);
      s.translate(ox, 4.8, 15.6);
      shaftGeos.push(s);
    }
    const shafts = new THREE.Mesh(mergeGeometries(shaftGeos), shaftMat);
    shafts.name = 'Parthenon:interior-sunshafts';
    shafts.renderOrder = 4;
    shafts.userData.noMerge = true;
    shafts.userData.castShadow = false;
    ig.add(shafts);
  }

  // --- 7. Warm Sacred Firelight Pools (carefully capped at 6 PointLights!) ---
  const lightSpecs = [
    // East naos: golden warm glow flanking Athena & lighting side aisle tapestries
    [-5.0, 3.2, 8.8,  0xffb45c, 22, 18],
    [ 5.0, 3.2, 8.8,  0xffb45c, 22, 18],
    [-4.8, 3.2, 18.2, 0xffb054, 18, 16],
    [ 4.8, 3.2, 18.2, 0xffb054, 18, 16],
    // West treasure room: warm bronze-lamp glow across chests, shields & wreath
    [-4.2, 3.0, -14.8, 0xffb258, 18, 16],
    [ 4.2, 3.0, -14.8, 0xffb258, 18, 16],
  ];
  for (const [lx, ly, lz, col, intensity, dist] of lightSpecs) {
    const pt = new THREE.PointLight(col, intensity, dist, 1.6);
    pt.position.set(lx, ly, lz);
    pt.castShadow = false;
    ig.add(pt);
  }

  // Furniture and wall bands are not floors to walk on.

  ig.traverse(o=>{if(o.isMesh&&!/floor/.test(o.name))o.userData.walkable=false});

  grp.add(ig);
  return ig;
}

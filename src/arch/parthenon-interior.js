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
import { prizeJarTexture } from '../sculpt/prize-painting.js';
import {declareFinish} from '../materials/finish.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fitted, oinochoe, phiale, prizeJar, wrapPrizeJar } from '../sculpt/wares.js';
import { wallCloth, woolMaterial } from '../materials/wool.js';
import { sanctuary as room, plinthFront } from './naos.js';
import { inscribedSlabs } from './poikile-decor.js';
import { plan, partitionZ } from './parthenon.js';
import { greatRobe } from '../data/great-robe.js';
import { SHEET } from '../data/gate-hangings.js';
import { makeTempleInlayMesh } from './pebble-mosaic.js';
import { getTempleFlameMaterial, getTempleSmokeMaterial, makeTempleFlameVanes, makeTempleSmokeVanes } from './temple-fire.js';
import {declareRole} from '../core/roles.js';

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
  return wrapPrizeJar(fitted(prizeJar(1.06 * scale)), 1.06 * scale);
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
  return fitted(phiale(r));
}

/**
 * Populate the Parthenon East naos (Hekatompedos) and West treasure chamber
 * with historically grounded 406 BCE wall coverings, ritual gear, lamps & light.
 */
export function buildParthenonInterior(grp) {
  if (!grp) return null;
  const ig = new THREE.Group();
  ig.name = 'Parthenon:interior-furnishings';
  declareRole(ig, { fires: 'apart' });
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
  const goldMat = declareFinish(new THREE.MeshStandardMaterial({
    name: 'Parthenon:interior-gilt',
    color: 0xd9b04c,
    roughness: 0.30,
    metalness: 0.86,
  }),{kind:'gold'});
  const bronzeMat = declareFinish(new THREE.MeshStandardMaterial({
    name: 'Parthenon:interior-bronze',
    color: 0x5c4328,
    roughness: 0.42,
    metalness: 0.78,
  }),{kind:'bronze'});
  const marbleMat = declareFinish(new THREE.MeshStandardMaterial({
    name: 'Parthenon:interior-marble-table',
    color: 0xe6dac5,
    roughness: 0.62,
    metalness: 0.02,
  }),{kind:'marble'});
  const cedarMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:interior-cedar',
    color: 0x6b4528,
    roughness: 0.76,
    metalness: 0.04,
  });
  const flameMat = getTempleFlameMaterial();
  const smokeMat = getTempleSmokeMaterial();

  const amphoraMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:panathenaic-amphora',
    map: prizeJarTexture(),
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
  const owlCloths = { 1: [], [-1]: [] }, amphoraGeos = [];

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

    // --- 2. Woven hangings (parapetasmata) on gilded rods ---
    // Athena's owl, cut from the cloths of the gates (gate-hangings.js) without
    // their field of stars. IG I3 343 lists patterned hangings here; that these
    // showed the owl is our conjecture. The great robe hangs alone on its wall.
    const tapW = 2.05, rows = SHEET.tall, tall = rows.reduce((n, [u, v]) => n + v - u, 0), tapH = tapW * tall / SHEET.w;
    const addTapestry = (z, yTop, k) => {
      // 29 rows: the 24th falls on the seam. Each triangle takes its picture from one side of it.
      const cloth = wallCloth({ w: tapW, h: tapH, ties: 7, deep: .045, nu: 48, nv: 29, sway: .10 }).toNonIndexed(), { uv } = cloth.attributes;
      for (let i = 0; i < uv.count; i += 3) {
        const [top, foot] = rows, seam = top[1] - top[0], at = [0, 1, 2].map(j => (1 - uv.getY(i + j)) * tall), low = (at[0] + at[1] + at[2]) / 3 > seam;
        at.forEach((mm, j) => uv.setXY(i + j, (k + uv.getX(i + j)) / 2, 1 - (low ? foot[0] + Math.max(0, mm - seam) : Math.min(top[1], top[0] + mm)) / SHEET.h));
      }
      owlCloths[s].push(cloth.translate(s * z, yTop, 0));
      const x = xFace - s * 0.19;
      giltGeos.push(new THREE.CylinderGeometry(0.032, 0.032, tapW + 0.34, 8).rotateX(Math.PI * 0.5).translate(x, yTop + 0.03, z));
      for (const end of [-1, 1]) giltGeos.push(new THREE.SphereGeometry(0.06, 8, 6).translate(x, yTop + 0.03, z + end * (tapW * 0.5 + 0.18)));
    };
    [-2.6, 7.0, 16.6].forEach((z, i) => { if (s !== greatRobe.side || z !== greatRobe.z) addTapestry(z, 6.08, (i + (s > 0 ? 1 : 0)) % 2); });
    [-21.0, -16.2, -11.4].forEach((z, i) => addTapestry(z, 4.78, (i + (s > 0 ? 0 : 1)) % 2));

    // --- 3. Embossed Gilded Bronze Votive Shields (Aspides) ---
    const shGeo = makeShieldGeo(0.56);
    const shRim = new THREE.TorusGeometry(0.56, 0.04, 6, 20);
    const shieldZsEast = s === greatRobe.side ? [-0.2, 4.6, 9.4, 13.67, 19.33] : [-0.2, 4.6, 9.4, 14.2, 19.0];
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
  // The great robe that was the sail of the festival ship: gods against giants
  // in saffron and sea purple. The subject and the colours are attested; that
  // it hung here is our conjecture (data/athena-festival.js, great-robe.js).
  {
    const { side, z, w, h, top, rail } = greatRobe, x = side * (hw - 0.14);
    const robe = new THREE.Mesh(wallCloth({ w, h }), woolMaterial({ file: 'peplos-sail.webp', w, h }));
    robe.name = 'Parthenon:sail-robe';
    robe.position.set(x, top, z);
    robe.rotation.y = -side * Math.PI * 0.5;
    robe.receiveShadow = true;
    robe.userData.noMerge = true;
    ig.add(robe);
    giltGeos.push(new THREE.CylinderGeometry(0.04, 0.04, w + 0.44, 10).rotateX(Math.PI * 0.5).translate(x - side * 0.05, top + 0.03, z));
    for (const e of [-1, 1]) giltGeos.push(new THREE.SphereGeometry(0.075, 10, 8).translate(x - side * 0.05, top + 0.03, z + e * (w * 0.5 + 0.24)));
    // Bronze posts with a cord of red wool between them.
    const posts = 4, at = i => rail.from + (rail.to - rail.from) * i / (posts - 1), rx = side * rail.x;
    for (let i = 0; i < posts; i++) {
      const outline = [[0, 0], [.125, 0], [.13, .02], [.05, .045], [.022, .09], [.016, rail.h * .55], [.02, rail.h * .57], [.014, rail.h * .6], [.017, rail.h - .03], [.034, rail.h - .012], [.036, rail.h + .015], [.02, rail.h + .045], [0, rail.h + .055]];
      bronzeGeos.push(new THREE.LatheGeometry(outline.map(q => new THREE.Vector2(...q)), 14).translate(rx, aY, at(i)));
      if (i) {
        const za = at(i - 1), zb = at(i), y = aY + rail.h - .035;
        const line = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => { const t = k / 8; return new THREE.Vector3(rx, y - .15 * 4 * t * (1 - t), za + (zb - za) * t); }));
        dadoGeos.push(new THREE.TubeGeometry(line, 14, .013, 6));
      }
    }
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
    [-9.2, 13.3], [-9.2, 14.0], [8.6, 18.2], [8.6, 17.5],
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
    // Wine jugs of silver gilt between the bowls (oinochoai: IG I³ 343 and after).
    for (const ox of [-0.675, -0.225, 0.225, 0.675]) {
      giltGeos.push(fitted(oinochoe(0.25, { sides: 32 }).rotateY(Math.PI + ox)).translate(tx + ox, pY + 0.94, tz + 0.24));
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
  // The yearly lists of the treasurers open with these words.
  ig.add(inscribedSlabs('Parthenon:inventories', [
    [-8.55, aY, 14.6, 1], [8.55, aY, 14.6, -1], [-8.55, pY, -16.8, 1], [8.55, pY, -16.8, -1],
  ].map(([x, y, z, s]) => ({ x, y, z, turn: s * Math.PI / 2, w: .54, h: 1.6, t: .16, head: 'ΤΑΔΕΠΑΡΕΔΟΣΑΝ' }))));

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
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(mergeGeometries(owlCloths[side]), woolMaterial({ file: 'owl-hangings.webp', w: 2.5, h: 3 }));
    m.name = 'Parthenon:owl-hangings';
    m.position.x = side * (hw - 0.14);
    m.rotation.y = -side * Math.PI * 0.5;
    m.receiveShadow = true;
    m.userData.noMerge = true;
    ig.add(m);
  }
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


  // Behind a door five metres wide at most, in the half-light of the cella.
  ig.traverse(o => { if (o.isMesh) declareRole(o, { indoors: 240 }); });
  grp.add(ig);
  return ig;
}

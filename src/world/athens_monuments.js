// Georeferenced Summer 406 BCE Class I Monuments & Mediterranean Flora Builder
// Combines athenaion's parametric src/arch/* orders/temples with custom Classical Attic builders
// (Erechtheion, Propylaea, Athena Promachos, Stoas, 5th-c. Timber Theatre of Dionysus, Odeion of Pericles,
// Pnyx Phase I, Unfinished Peisistratid Olympieion) placed at verified OSM/ASCSA/YSMA ENU coordinates.
import * as THREE from 'three/webgpu';
import {
  color as tslColor, vec2, vec3, float, uv, positionWorld, time, texture,
  mix, smoothstep, clamp, sin, cos, mx_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { peripteralTemple, prostyleTemple, columnAxes } from '../arch/temple.js';
import { columnGeometry, columnInfo } from '../arch/orders.js';
import { marbleMaterial } from '../materials/marble.js';
import { getPbrSet } from '../materials/pbr_textures.js';
import { bronzeMaterial, goldMaterial, patinaBronzeMaterial } from '../materials/metal.js';
import { drawBanner } from '../props/bannerArt.js';
import { heightAt, slopeAt, isWater } from './athens_heightfield.js';
import { buildAtticaFlora } from './athens_flora.js';
import { getSculptedFigureGeometry, getSculptedCaryatidMaterial, registerCaryatidMesh } from './athens_sculptures.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';
import { isInsideThemistocleanWall } from '../city/athens_master_plan.js';

/** Monumental terracotta roof material — rich sun-baked Mediterranean terracotta (contrasts crisply with Pentelic marble!). */
function monumentTiledRoofMaterial(tintHex = null) {
  return marbleMaterial({ variant: 'terracotta', tint: tintHex ?? 0xc87d55 });
}

/**
 * Round 35 [10/11/09]: Subtle, Sun-Weathered Classical Greek Polychromy Palette (~35-45% faded mineral pigments!).
 * Blends authentic 406 BCE mineral frit pigments (Egyptian blue, madder/cinnabar red, Attic ochre, painted egg-and-dart
 * kyma, antique weathered leaf-gold) with Pentelic marble dust & rain-bleach noise so monuments read with genuine
 * AC Odyssey-grade historical character — NEVER flat neon paint!
 */
let _weatheredPolyCache = null;
function getWeatheredPolychromy() {
  if (_weatheredPolyCache) return _weatheredPolyCache;

  const makeWeatheredPigment = (name, pigHex, dustHex, fadeMin = 0.24, fadeMax = 0.48, rough = 0.88) => {
    const mat = new THREE.MeshStandardNodeMaterial({
      color: 0xffffff,
      roughness: rough,
      metalness: 0.0,
    });
    mat.name = name;
    const wp = positionWorld;
    // Dual-scale sun-bleach & rain-wash chalking noise in world space (organic ~35-45% faded mineral wear!)
    const nBroad = mx_noise_float(wp.mul(0.42)).mul(0.5).add(0.5);
    const nFine = mx_noise_float(wp.mul(3.15).add(vec3(11.3, 4.7, 8.9))).mul(0.5).add(0.5);
    const nGrain = mx_noise_float(wp.mul(14.0)).mul(0.5).add(0.5);
    const fade = clamp(float(fadeMin).add(nBroad.mul(fadeMax - fadeMin)).add(nFine.sub(0.5).mul(0.14)), 0.14, 0.68);
    const col = mix(tslColor(pigHex), tslColor(dustHex), fade).mul(float(0.92).add(nGrain.mul(0.12)));
    mat.colorNode = col;
    return mat;
  };

  // 1. Weathered Egyptian blue (triglyphs, regulae, mutules, coffer panels)
  const egyptianBlue = makeWeatheredPigment('poly:weathered-egyptian-blue', 0x345573, 0x8d959a, 0.24, 0.46, 0.87);
  // 1b. Close-up heavily weathered & abraded Erechtheion anthemion ground (09): dull dusty slate-blue (`0x345573` family)
  //     with 45-68% chalky sun-bleach + broken flaked patches exposing bare aged Pentelic marble!
  const anthemionFadedBlue = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });
  anthemionFadedBlue.name = 'poly:erechtheion-anthemion-faded-blue';
  {
    const wp = positionWorld;
    const nLarge = mx_noise_float(wp.mul(0.95).add(vec3(3.1, 0.0, 7.4))).mul(0.5).add(0.5);
    const nMed   = mx_noise_float(wp.mul(3.8).add(vec3(14.2, 2.3, 5.1))).mul(0.5).add(0.5);
    const nAbr   = mx_noise_float(wp.mul(14.5).add(vec3(1.7, 9.4, 2.8))).mul(0.5).add(0.5);
    // Dull desaturated slate-blue bleached 45-68% toward chalky marble dust
    const chalkFade = clamp(float(0.46).add(nLarge.mul(0.22)).add(nAbr.sub(0.5).mul(0.12)), 0.42, 0.72);
    const fadedPigment = mix(tslColor(0x3b5367), tslColor(0xb6aa96), chalkFade);
    // Broken & abraded pigment loss exposing bare aged Pentelic marble (~42% bare stone patches + top/bottom edge wear!)
    const edgeWear = smoothstep(0.24, 0.48, uv().y.sub(0.5).mul(uv().y.sub(0.5)).mul(4.0));
    const peelField = nLarge.mul(0.52).add(nMed.mul(0.32)).add(nAbr.mul(0.16)).add(edgeWear.mul(0.26));
    const bareMarbleMask = smoothstep(0.48, 0.66, peelField);
    const bareMarble = mix(tslColor(0xc2b296), tslColor(0xa9987c), nAbr);
    anthemionFadedBlue.colorNode = mix(fadedPigment, bareMarble, bareMarbleMask)
      .mul(float(0.90).add(nAbr.mul(0.14)));
  }
  // 1c. High-contrast weathered Doric entablature pigments for Stoa of Zeus Eleutherios (`11` at 40–60m V4 distance!)
  //     Deep mineral Egyptian blue & rich weathered madder red (~14-26% faded) so triglyph/metope rhythm reads unmistakably at 60m!
  const stoaBlue = makeWeatheredPigment('poly:stoa-egyptian-blue', 0x162f4e, 0x4e6478, 0.12, 0.26, 0.85);
  const stoaRed  = makeWeatheredPigment('poly:stoa-madder-red', 0x6a221a, 0x9c5b4d, 0.14, 0.28, 0.85);
  const pedimentBlue = makeWeatheredPigment('poly:weathered-pediment-blue', 0x26415c, 0x6f7e8a, 0.20, 0.40, 0.90);
  // 3. Sun-faded madder / cinnabar red ochre (Doric taenia, raking sima trim, metope ground accent)
  const madderRed = makeWeatheredPigment('poly:weathered-madder-red', 0x8b4236, 0xc4a992, 0.26, 0.48, 0.88);
  // 4. Aged Attic golden-ochre mineral (moulding beads, astragals, rosette centers, Ionic accents)
  const atticOchre = makeWeatheredPigment('poly:weathered-attic-ochre', 0xb68b4a, 0xd4c09a, 0.22, 0.44, 0.84);

  // 5. Procedural Weathered Ochre & Madder-Red Egg-and-Dart (Kyma) Moulding CanvasTexture (512x64, ~38% faded!)
  const edC = document.createElement('canvas');
  edC.width = 512; edC.height = 64;
  const ctx = edC.getContext('2d');
  // Base warm weathered marble-dust ground
  ctx.fillStyle = '#c8b698';
  ctx.fillRect(0, 0, 512, 64);
  // Subtle faded madder-red recessed kyma field
  ctx.fillStyle = '#8b4b3e';
  ctx.fillRect(0, 12, 512, 42);
  // Upper weathered Attic ochre-gold bead fillet & lower faded Egyptian-blue trim line
  ctx.fillStyle = '#b99254';
  ctx.fillRect(0, 2, 512, 9);
  ctx.fillStyle = '#4e677d';
  ctx.fillRect(0, 54, 512, 8);
  // 16 carved & painted egg-and-dart motifs across 512px (32px pitch)
  for (let i = 0; i < 16; i++) {
    const cx = i * 32 + 16;
    // Soft carved ochre-cream ovolo egg
    ctx.fillStyle = '#d4be8e';
    ctx.beginPath();
    ctx.ellipse(cx, 32, 9.5, 16.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Warm shaded gold-ochre inner egg modeling
    ctx.fillStyle = '#b3894c';
    ctx.beginPath();
    ctx.ellipse(cx, 34, 6.2, 12.0, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle dark-madder horseshoe frame outlining each egg
    ctx.strokeStyle = '#6c362c';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(cx, 32, 10.6, 17.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Faded Egyptian-blue & ochre lancet dart between adjacent eggs
    const dx = i * 32;
    ctx.fillStyle = '#496378';
    ctx.beginPath();
    ctx.moveTo(dx, 14);
    ctx.lineTo(dx + 3.2, 34);
    ctx.lineTo(dx, 52);
    ctx.lineTo(dx - 3.2, 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#cbb078';
    ctx.fillRect(dx - 0.9, 16, 1.8, 22);
  }
  // Organic 38% Attic sun-bleach & chalky marble weathering pass so it NEVER looks freshly printed!
  const wRnd = mulberry32(4063501);
  for (let s = 0; s < 420; s++) {
    const sx = wRnd() * 512;
    const sy = wRnd() * 64;
    const sr = 1.5 + wRnd() * 6.5;
    ctx.fillStyle = wRnd() < 0.72
      ? `rgba(216, 200, 172, ${(0.14 + wRnd() * 0.24).toFixed(2)})`
      : `rgba(110, 92, 72, ${(0.08 + wRnd() * 0.14).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, sr * 1.4, sr * 0.85, wRnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const edTex = new THREE.CanvasTexture(edC);
  edTex.colorSpace = THREE.SRGBColorSpace;
  edTex.wrapS = THREE.RepeatWrapping;
  edTex.wrapT = THREE.ClampToEdgeWrapping;
  edTex.repeat.set(6, 1);
  edTex.anisotropy = 4;
  edTex.needsUpdate = true;

  const eggAndDart = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.87,
    metalness: 0.0,
  });
  eggAndDart.name = 'poly:weathered-egg-and-dart';
  // Metric world-space U (~0.20m per egg-and-dart motif) so 70m Parthenon & 6m Caryatid porch never stretch or squash!
  const edWp = positionWorld;
  const edU = edWp.x.add(edWp.z).mul(0.31);
  const edSample = texture(edTex, vec2(edU, uv().y));
  const edFade = mx_noise_float(edWp.mul(0.55)).mul(0.5).add(0.5).mul(0.28).add(0.14);
  eggAndDart.colorNode = mix(edSample.rgb, tslColor(0xd2c3a6), edFade);

  // 6. Antique weathered leaf-gold for gilded akroteria & coffer star bosses (warm aged gold, zero chrome!)
  const weatheredGilt = new THREE.MeshStandardNodeMaterial({
    color: 0xd0a856,
    roughness: 0.36,
    metalness: 0.84,
  });
  weatheredGilt.name = 'poly:weathered-gilt-akroteria';

  _weatheredPolyCache = {
    egyptianBlue,
    anthemionFadedBlue,
    stoaBlue,
    stoaRed,
    pedimentBlue,
    madderRed,
    atticOchre,
    eggAndDart,
    weatheredGilt,
  };
  return _weatheredPolyCache;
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

/** Sample terrain across a rotated rectangular footprint (4 corners + 4 mid-edges + center). */
function sampleFootprintTerrain([x, z], bearingDeg, W, L, margin = 0.65) {
  const rotY = bearingToRotY(bearingDeg);
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const hC = heightAt(x, z);
  let hMin = hC;
  let hMax = hC;
  const wFull = W + margin * 2;
  const lFull = L + margin * 2;
  for (const sx of [-0.5, 0, 0.5]) {
    for (const sz of [-0.5, 0, 0.5]) {
      const lx = sx * wFull;
      const lz = sz * lFull;
      const wx = x + lx * c + lz * s;
      const wz = z - lx * s + lz * c;
      const h = heightAt(wx, wz);
      if (h < hMin) hMin = h;
      if (h > hMax) hMax = h;
    }
  }
  return { hC, hMin, hMax, rotY, c, s };
}

/** Place a building with full footprint sampling so its stylobate/floor NEVER buries into sloped terrain.
 *  When `footprint = { W, L, margin, clearY, maxLift }` is given, samples all 4 corners + 4 mid-edges + center
 *  and sets floor level cleanly AT OR ABOVE `hMax + clearY` (default +0.42m). Stores `siteTerrain` metadata
 *  on `g.userData` so `addFoundationPodium` & `addGroundConnectingStaircase` match exact local terrain! */
function makeSiteGroup(name, [x, z], bearingDeg, padY = 0, footprint = null) {
  const g = new THREE.Group();
  g.name = name;
  const rotY = bearingToRotY(bearingDeg);
  const hC = heightAt(x, z);
  let y = hC + padY;
  let hMin = hC;
  let hMax = hC;
  if (footprint && footprint.W > 0 && footprint.L > 0) {
    const info = sampleFootprintTerrain([x, z], bearingDeg, footprint.W, footprint.L, footprint.margin ?? 0.65);
    hMin = info.hMin;
    hMax = info.hMax;
    const clearOffset = footprint.clearY ?? Math.max(0.42, padY);
    let clearY = hMax + clearOffset;
    if (footprint.maxLift != null) {
      clearY = Math.min(clearY, hC + padY + footprint.maxLift);
    }
    if (clearY > y) y = clearY;
  }
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.userData.siteTerrain = {
    hC, hMin, hMax, y,
    W: footprint?.W ?? 0,
    L: footprint?.L ?? 0,
    enu: [x, z],
    bearingDeg,
    rotY,
  };
  return g;
}

/** Add a massive stepped ashlar limestone crepidoma + battered downslope retaining wall (`analemma` podium)
 *  extending cleanly down to `hMin - 2.5m`, with dressed-stone retaining buttresses & terrace coping on tall slopes! */
function addFoundationPodium(parent, W, L, depthBelow = 8.0, topY = 0, mat = null, opts = {}) {
  const m = mat || marbleMaterial({ variant: 'poros' });
  const trimMat = marbleMaterial({ variant: 'pentelic', tint: 0xdccdb3 });

  // Automatically extend podium depth below the lowest terrain point (`hMin - 2.5m`) so downslope corners NEVER float!
  const st = parent.userData?.siteTerrain;
  const exposedH = st ? Math.max(0, (st.y + topY) - st.hMin) : depthBelow * 0.4;
  const effectiveDepth = st
    ? Math.max(depthBelow, exposedH + 2.6)
    : depthBelow;

  // Main upper ashlar retaining podium + battered lower footing tier (eliminates raw vertical box slicing into dirt!)
  const upperH = Math.max(2.2, Math.min(effectiveDepth * 0.56, Math.max(3.6, exposedH * 0.72)));
  const lowerH = Math.max(1.8, effectiveDepth - upperH);
  addBox(parent, W + 2.2, upperH, L + 2.2, 0, topY - upperH * 0.5, 0, m, true);
  addBox(parent, W + 3.4, lowerH, L + 3.4, 0, topY - upperH - lowerH * 0.5, 0, m, false);

  // Projecting chamfered water-table coping ledges at topY & batter transition (0 shadow cost!)
  const copingGeos = [
    makeBoxGeo(W + 2.72, 0.24, L + 2.72, 0, topY - 0.10, 0),
    makeBoxGeo(W + 2.98, 0.14, L + 2.98, 0, topY - 0.28, 0),
    makeBoxGeo(W + 3.76, 0.26, L + 3.76, 0, topY - upperH + 0.08, 0),
  ];

  // Authentic Classical ashlar retaining buttress piers (`analemma` counterforts) & mid-courses on tall exposed podiums!
  const buttressGeos = [];
  if (exposedH >= 2.2 || opts.buttresses) {
    const bPitch = opts.buttressPitch ?? 8.5;
    const bH = upperH + Math.min(2.4, lowerH * 0.65);
    const bMidY = topY - bH * 0.5 - 0.12;
    const halfW = (W + 2.2) * 0.5;
    const halfL = (L + 2.2) * 0.5;
    const nX = Math.max(2, Math.round(W / bPitch));
    const nZ = Math.max(2, Math.round(L / bPitch));
    for (let i = 0; i <= nX; i++) {
      const bx = -W * 0.46 + (i / nX) * (W * 0.92);
      for (const sz of [-1, 1]) {
        buttressGeos.push(makeBoxGeo(1.05, bH, 0.65, bx, bMidY, sz * (halfL + 0.26)));
        copingGeos.push(makeBoxGeo(1.25, 0.22, 0.85, bx, topY - 0.14, sz * (halfL + 0.30)));
      }
    }
    for (let i = 1; i < nZ; i++) {
      const bz = -L * 0.46 + (i / nZ) * (L * 0.92);
      for (const sx of [-1, 1]) {
        buttressGeos.push(makeBoxGeo(0.65, bH, 1.05, sx * (halfW + 0.26), bMidY, bz));
        copingGeos.push(makeBoxGeo(0.85, 0.22, 1.25, sx * (halfW + 0.30), topY - 0.14, bz));
      }
    }
    // Horizontal drafted stringcourses breaking up tall retaining walls every ~2.4m
    for (let cy = topY - 2.4; cy > topY - upperH + 0.8; cy -= 2.4) {
      copingGeos.push(makeBoxGeo(W + 2.52, 0.16, L + 2.52, 0, cy, 0));
    }
  }

  // Optional carved stone terrace parapet wall along the outer podium edge (with clean gaps for stairways!)
  if (opts.parapet && exposedH >= 1.8) {
    const pH = 0.92;
    const pT = 0.46;
    const halfW = (W + 2.2) * 0.5 - pT * 0.5;
    const halfL = (L + 2.2) * 0.5 - pT * 0.5;
    const gaps = opts.parapetGaps || []; // array of { side: '+Z'|'-Z'|'+X'|'-X', center: 0, width: 7.5 }
    const pushSegmentedWall = (side, totalLen, isXAxis, fixedCoord) => {
      const sideGaps = gaps
        .filter((gp) => gp.side === side)
        .map((gp) => [gp.center - gp.width * 0.5, gp.center + gp.width * 0.5])
        .sort((a, b) => a[0] - b[0]);
      let cur = -totalLen * 0.5;
      const segs = [];
      for (const [g0, g1] of sideGaps) {
        if (g0 > cur + 0.4) segs.push([cur, g0]);
        cur = Math.max(cur, g1);
      }
      if (totalLen * 0.5 > cur + 0.4) segs.push([cur, totalLen * 0.5]);
      for (const [a, b] of segs) {
        const len = b - a;
        const mid = (a + b) * 0.5;
        if (isXAxis) {
          buttressGeos.push(makeBoxGeo(len, pH, pT, mid, topY + pH * 0.5, fixedCoord));
          copingGeos.push(makeBoxGeo(len + 0.12, 0.16, pT + 0.18, mid, topY + pH + 0.08, fixedCoord));
        } else {
          buttressGeos.push(makeBoxGeo(pT, pH, len, fixedCoord, topY + pH * 0.5, mid));
          copingGeos.push(makeBoxGeo(pT + 0.18, 0.16, len + 0.12, fixedCoord, topY + pH + 0.08, mid));
        }
      }
    };
    pushSegmentedWall('+Z', W + 2.2, true, halfL);
    pushSegmentedWall('-Z', W + 2.2, true, -halfL);
    pushSegmentedWall('+X', L + 2.2, false, halfW);
    pushSegmentedWall('-X', L + 2.2, false, -halfW);
  }

  if (buttressGeos.length) {
    const bMesh = mergeToMesh(buttressGeos, m, { castShadow: false, receiveShadow: true, name: 'podium:analemma-buttresses' });
    if (bMesh) parent.add(bMesh);
  }
  const copingMesh = mergeToMesh(copingGeos, trimMat, { castShadow: false, receiveShadow: true, name: 'podium:chamfered-coping' });
  if (copingMesh) parent.add(copingMesh);
}

/**
 * Build a carved Classical stone access staircase with stepped cheek walls (`parotids`) and solid
 * masonry substructure descending cleanly from `(startX, startY, startZ)` outward along `(dirX, dirZ)`
 * down to the ACTUAL ground elevation `heightAt(wx, wz)` (ZERO floating steps, ZERO grass burial!).
 */
function addGroundConnectingStaircase(parent, {
  startX = 0,
  startY = 0,
  startZ = 0,
  dirX = 0,
  dirZ = 1,
  width = 4.6,
  stepH = 0.24,
  tread = 0.40,
  maxSteps = 48,
  minDrop = 0.55,
  stepMat = null,
  wallMat = null,
  name = 'monument:access-staircase',
} = {}) {
  const lenD = Math.hypot(dirX, dirZ) || 1;
  const dx = dirX / lenD;
  const dz = dirZ / lenD;
  const rotY = parent.rotation.y;
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const px = parent.position.x;
  const py = parent.position.y;
  const pz = parent.position.z;

  // Local (lx, lz) -> world ground elevation heightAt(wx, wz)
  const localGnd = (lx, lz) => {
    const wx = px + lx * c + lz * s;
    const wz = pz - lx * s + lz * c;
    return heightAt(wx, wz) - py;
  };
  // Perpendicular horizontal axis across stair width
  const perpX = -dz;
  const perpZ = dx;

  // Check if ground right in front of the entrance is already close to startY
  const gCheck = localGnd(startX + dx * 1.2, startZ + dz * 1.2);
  if (startY - gCheck < minDrop) return null;

  const sMat = stepMat || marbleMaterial({ variant: 'pentelic', tint: 0xd8cab2 });
  const wMat = wallMat || marbleMaterial({ variant: 'poros' });
  const stepGeos = [];
  const wallGeos = [];
  const stairYaw = Math.atan2(dx, dz); // local +Z of box points along (dx, dz)

  const addLocalBox = (arr, bw, bh, bd, along, yMid, across = 0) => {
    const g = new THREE.BoxGeometry(bw, bh, bd);
    if (stairYaw) g.rotateY(stairYaw);
    g.translate(
      startX + dx * along + perpX * across,
      yMid,
      startZ + dz * along + perpZ * across,
    );
    arr.push(g);
  };

  let builtSteps = 0;
  let lastAlong = 0;
  let lastY = startY;
  const cheekW = 0.58;

  for (let i = 0; i < maxSteps; i++) {
    const along = (i + 0.5) * tread;
    const topY = startY - i * stepH;
    const stepBotY = topY - stepH;

    // Sample ground across left, center, right of stair width
    const lx = startX + dx * along;
    const lz = startZ + dz * along;
    const gL = localGnd(lx - perpX * (width * 0.5), lz - perpZ * (width * 0.5));
    const gC = localGnd(lx, lz);
    const gR = localGnd(lx + perpX * (width * 0.5), lz + perpZ * (width * 0.5));
    const gMin = Math.min(gL, gC, gR);

    // Stop once we are cleanly seated into the terrain (1 full step buried below gMin)
    if (topY < gMin - 0.12 && builtSteps >= 2) break;

    // Solid carved Pentelic tread + deep poros masonry foundation support down to gMin - 1.6m
    addLocalBox(stepGeos, width, stepH + 0.04, tread + 0.08, along, topY - stepH * 0.5);
    const subTop = stepBotY + 0.02;
    const subBot = gMin - 1.65;
    const subH = Math.max(0.5, subTop - subBot);
    addLocalBox(wallGeos, width + cheekW * 2.0, subH, tread + 0.14, along, subTop - subH * 0.5);

    // Flanking stepped cheek walls (`parotids`) rising +0.62m above each stair tread with overhanging Pentelic cap
    const cheekTop = topY + 0.62;
    const cheekH = Math.max(0.75, cheekTop - subBot);
    for (const side of [-1, 1]) {
      const across = side * (width * 0.5 + cheekW * 0.5);
      addLocalBox(wallGeos, cheekW, cheekH, tread + 0.12, along, cheekTop - cheekH * 0.5, across);
      addLocalBox(stepGeos, cheekW + 0.16, 0.14, tread + 0.16, along, cheekTop + 0.07, across);
    }

    builtSteps++;
    lastAlong = along;
    lastY = stepBotY;
  }

  if (builtSteps === 0) return null;

  // Carved stone bottom arrival apron slab + corner newel plinths grounding cleanly into the earth
  const apronAlong = lastAlong + tread * 0.85;
  const gApron = localGnd(startX + dx * apronAlong, startZ + dz * apronAlong);
  const apronY = Math.min(lastY, gApron + 0.12);
  addLocalBox(stepGeos, width + cheekW * 2.2, 0.30, 1.35, apronAlong, apronY - 0.08);
  const apronSubH = Math.max(1.2, (apronY - 0.22) - (gApron - 1.8));
  addLocalBox(wallGeos, width + cheekW * 2.4, apronSubH, 1.45, apronAlong, (apronY - 0.22) - apronSubH * 0.5);
  for (const side of [-1, 1]) {
    const across = side * (width * 0.5 + cheekW * 0.5);
    addLocalBox(wallGeos, cheekW + 0.18, 1.15, 0.85, apronAlong + 0.10, apronY + 0.52, across);
    addLocalBox(stepGeos, cheekW + 0.34, 0.18, 1.02, apronAlong + 0.10, apronY + 1.14, across);
  }

  const grp = new THREE.Group();
  grp.name = name;
  const mWall = mergeToMesh(wallGeos, wMat, { castShadow: false, receiveShadow: true, name: `${name}:cheeks` });
  const mStep = mergeToMesh(stepGeos, sMat, { castShadow: false, receiveShadow: true, name: `${name}:steps` });
  if (mWall) grp.add(mWall);
  if (mStep) grp.add(mStep);
  parent.add(grp);
  return grp;
}

/** Add a crisp 3-step classical crepidoma with chamfered overhanging step-nosing moldings rising up to topY. */
function addSteppedCrepidoma(parent, W, L, topY = 0.0, steps = 3, stepH = 0.28, tread = 0.38, mat = null) {
  const m = mat || marbleMaterial({ variant: 'pentelic' });
  const stepGeos = [];
  for (let i = 0; i < steps; i++) {
    const k = steps - 1 - i;
    const sw = W + k * tread * 2;
    const sl = L + k * tread * 2;
    const y = topY - (steps - 0.5 - i) * stepH;
    // Recessed riser + slightly overhanging chamfered tread lip (catches golden grazing sunlight like ac_landmarks_01.jpg!)
    stepGeos.push(makeBoxGeo(sw - 0.06, stepH * 0.72, sl - 0.06, 0, y - stepH * 0.14, 0));
    stepGeos.push(makeBoxGeo(sw + 0.06, stepH * 0.28, sl + 0.06, 0, y + stepH * 0.36, 0));
  }
  const mesh = mergeToMesh(stepGeos, m, { castShadow: true, receiveShadow: true, name: 'monument:stepped-crepidoma' });
  if (mesh) parent.add(mesh);
}

/** Stamp a uniform RGB vertex color (linear-friendly 0..1) onto a BufferGeometry for per-plank / per-block variation. */
function tintGeo(geo, r, g, b) {
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = r;
    arr[i * 3 + 1] = g;
    arr[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

/**
 * Stamp a vertical Vertex-AO & weathering gradient onto a BufferGeometry (darkening top contact under
 * overhanging benches/cornices & bottom tread/floor dampness — zero extra shader cost!).
 */
function tintGeoVerticalAO(geo, r, g, b, botMul = 0.64, midMul = 1.0, topMul = 0.56) {
  const pos = geo.attributes.position;
  const n = pos.count;
  let yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < n; i++) {
    const y = pos.getY(i);
    if (y < yMin) yMin = y;
    if (y > yMax) yMax = y;
  }
  const span = Math.max(1e-4, yMax - yMin);
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = (pos.getY(i) - yMin) / span; // 0 = bottom, 1 = top
    let m;
    if (t < 0.25) {
      const k = t / 0.25;
      m = botMul + (midMul - botMul) * k;
    } else if (t > 0.78) {
      const k = (t - 0.78) / 0.22;
      m = midMul + (topMul - midMul) * k;
    } else {
      m = midMul;
    }
    arr[i * 3] = r * m;
    arr[i * 3 + 1] = g * m;
    arr[i * 3 + 2] = b * m;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

/** Deterministic per-piece color jitter: value ±valAmt (e.g. 0.18), subtle hue shift ±hueDeg (e.g. 6°). */
function jitterColorRgb(rnd, valAmt = 0.18, hueDeg = 6) {
  const v = 1.0 + (rnd() * 2 - 1) * valAmt;
  const h = ((rnd() * 2 - 1) * hueDeg) / 60.0; // small warm/cool shift
  const r = Math.min(1.22, Math.max(0.68, v * (1.0 + h * 0.22)));
  const g = Math.min(1.20, Math.max(0.68, v * (1.0 + h * 0.05)));
  const b = Math.min(1.20, Math.max(0.66, v * (1.0 - h * 0.24)));
  return [r, g, b];
}

/** Merge an array of BufferGeometries into a single draw-call Mesh (normalizing attributes safely). */
function mergeToMesh(geos, mat, { castShadow = false, receiveShadow = true, name = '', keepVertexColors = false } = {}) {
  const clean = [];
  for (const raw of geos) {
    if (!raw) continue;
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const n = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    if (keepVertexColors && !g.attributes.color) {
      const n = g.attributes.position.count;
      const arr = new Float32Array(n * 3);
      arr.fill(1.0);
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv' && !(keepVertexColors && k === 'color')) {
        g.deleteAttribute(k);
      }
    }
    clean.push(g);
  }
  if (!clean.length) return null;
  const merged = clean.length === 1 ? clean[0] : mergeGeometries(clean, false);
  for (const g of clean) if (g !== merged) g.dispose();
  if (!merged) return null;
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, mat);
  mesh.castShadow = castShadow;
  if (!castShadow) mesh.userData.castShadow = false;
  mesh.receiveShadow = receiveShadow;
  if (name) mesh.name = name;
  return mesh;
}

/** Create a translated/rotated BoxGeometry helper for batch merging. */
function makeBoxGeo(w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  if (x || y || z) g.translate(x, y, z);
  return g;
}

/** Build a classical triangular/chamfered imbrex cover-tile rib geometry along +X of length `len`. */
function makeImbrexRibGeo(len, width = 0.14, height = 0.11) {
  const hw = width * 0.5;
  const tw = width * 0.24;
  const sh = new THREE.Shape();
  sh.moveTo(-hw, 0);
  sh.lineTo(-tw, height);
  sh.lineTo(tw, height);
  sh.lineTo(hw, 0);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
  geo.translate(0, 0, -len * 0.5);
  // Rotate so length runs along X, width along Z, height along +Y
  geo.rotateY(Math.PI * 0.5);
  return geo;
}

/** Build a sculpted Classical Attic terracotta palmette antefix geometry (upright shield w/ pointed crown). */
function makeAntefixGeo(w = 0.19, h = 0.28, depth = 0.10) {
  const hw = w * 0.5;
  const sh = new THREE.Shape();
  sh.moveTo(-hw, 0);
  sh.lineTo(-hw * 0.96, h * 0.52);
  sh.lineTo(-hw * 0.58, h * 0.84);
  sh.lineTo(0, h);
  sh.lineTo(hw * 0.58, h * 0.84);
  sh.lineTo(hw * 0.96, h * 0.52);
  sh.lineTo(hw, 0);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/** Build a carved palmette acroterion (plinth + rising fan palmette) for gable peaks & corners. */
function makeAcroterionGeos(x, y, z, scale = 1.0, rotY = 0) {
  const out = [];
  const plinth = makeBoxGeo(0.46 * scale, 0.22 * scale, 0.34 * scale, 0, 0.11 * scale, 0);
  const fan = makeAntefixGeo(0.54 * scale, 0.78 * scale, 0.14 * scale);
  fan.translate(0, 0.20 * scale, 0);
  for (const g of [plinth, fan]) {
    if (rotY) g.rotateY(rotY);
    g.translate(x, y, z);
    out.push(g);
  }
  return out;
}

/**
 * REAL 3D CORRUGATED CLASSICAL GREEK GABLED ROOF GENERATOR (`add3DTiledRoof`).
 * Generates:
 *  - Base tiled slope shell with crisp meter-accurate UVs (~0.55m tile pitch)
 *  - Actual 3D raised `imbrex` cover-tile ridge ribs every ~0.85m along both slopes
 *  - Actual 3D sculpted terracotta palmette `antefixes` at the foot of every `imbrex` rib
 *  - Raised segmented semicircular/chamfered ridge cap tiles (`kalypteres`) + carved acroteria
 *  - Projecting dark timber rafter tails (`mutules`/`rafters`) & deep recessed dark soffit eaves
 *  - Stone gable tympana & double-stepped projecting raking geison/sima cornices
 * Keeps `castShadow = false` on small antefix/rib/rafter trim meshes for >= 35-50 FPS!
 */
function add3DTiledRoof(parent, W, L, baseY, ridgeH, roofMat, stoneMat, {
  axis = 'Z',
  overhang = 0.58,
  antefixes = true,
  acroteria = true,
  ribPitch = 1.18,
  darkRoofMat = null,
  timberMat = null,
  polychrome = false,
} = {}) {
  const span = axis === 'Z' ? W : L;
  const run = axis === 'Z' ? L : W;
  const halfSpan = span * 0.5 + overhang;
  const runTotal = run + overhang * 2;
  const slopeLen = Math.hypot(halfSpan, ridgeH);
  const slopeAng = Math.atan2(ridgeH, halfSpan);

  const grp = new THREE.Group();
  grp.position.y = baseY;
  if (axis === 'X') grp.rotation.y = Math.PI * 0.5;

  const ribMat = darkRoofMat || roofMat;
  const rafterMat = timberMat || marbleMaterial({ variant: 'timber' });
  const soffitMat = marbleMaterial({ variant: 'interior', tint: 0x3f362c });

  // 1. Base roof slope shell (two crisp planar tiled slopes + underside closing prism, meter-accurate UVs)
  const tileUVScale = 0.55; // ~0.55m classical Corinthian/Laconian tile pitch
  const slopePos = [];
  const slopeUv = [];
  const pushQuad = (a, b, c, d, uLen, vLen) => {
    slopePos.push(...a, ...b, ...c, ...a, ...c, ...d);
    slopeUv.push(0, 0, uLen, 0, uLen, vLen, 0, 0, uLen, vLen, 0, vLen);
  };
  const z0 = -runTotal * 0.5, z1 = runTotal * 0.5;
  // +X slope (outward/upward normal +X,+Y: eave at +halfSpan -> ridge at 0)
  pushQuad([halfSpan, 0, z0], [0, ridgeH, z0], [0, ridgeH, z1], [halfSpan, 0, z1], slopeLen * tileUVScale, runTotal * tileUVScale);
  // -X slope (outward/upward normal -X,+Y: eave at -halfSpan -> ridge at 0)
  pushQuad([-halfSpan, 0, z1], [0, ridgeH, z1], [0, ridgeH, z0], [-halfSpan, 0, z0], slopeLen * tileUVScale, runTotal * tileUVScale);
  // Bottom closing slab (outward normal -Y) so grazing camera angles never see hollow underside
  pushQuad([-halfSpan, 0, z0], [halfSpan, 0, z0], [halfSpan, 0, z1], [-halfSpan, 0, z1], span * tileUVScale, runTotal * tileUVScale);

  const slopeGeo = new THREE.BufferGeometry();
  slopeGeo.setAttribute('position', new THREE.Float32BufferAttribute(slopePos, 3));
  slopeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(slopeUv, 2));
  slopeGeo.computeVertexNormals();
  const slopeMesh = new THREE.Mesh(slopeGeo, roofMat);
  slopeMesh.castShadow = true;
  slopeMesh.receiveShadow = true;
  grp.add(slopeMesh);

  // 2. Actual 3D raised `imbrex` cover-tile ridge ribs + segmented ridge cap tiles (`kalypteres`)
  const clampedPitch = Math.max(0.75, Math.min(1.10, ribPitch));
  const nRibs = Math.min(64, Math.max(5, Math.round(runTotal / clampedPitch)));
  const ribGeos = [];
  const antGeos = [];
  const rafterGeos = [];

  const ribProto = makeImbrexRibGeo(slopeLen + 0.06, 0.11, 0.085);
  const antProto = makeAntefixGeo(0.18, 0.26, 0.10);

  for (let i = 0; i < nRibs; i++) {
    const az = -runTotal * 0.485 + (i / Math.max(1, nRibs - 1)) * (runTotal * 0.97);
    for (const side of [-1, 1]) {
      // 3D imbrex rib lying flush on roof slope
      const r = ribProto.clone();
      r.rotateZ(-side * slopeAng);
      r.translate(side * halfSpan * 0.5, ridgeH * 0.5 + 0.01, az);
      ribGeos.push(r);

      // 3D sculpted palmette antefix seated at the eave foot of each imbrex rib
      if (antefixes) {
        const a = antProto.clone();
        a.rotateY(side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        a.translate(side * (halfSpan - 0.04), 0.02, az);
        antGeos.push(a);
      }

      // Projecting dark timber rafter tail underneath the eave overhang
      if (overhang > 0.25) {
        const rLen = overhang + 0.34;
        const rf = makeBoxGeo(rLen, 0.14, 0.12, side * (span * 0.5 + overhang * 0.46), -0.11, az);
        rafterGeos.push(rf);
      }
    }
  }
  ribProto.dispose();
  antProto.dispose();

  // Raised semicircular/chamfered ridge cap tiles (`kalypteres`) along the crest
  const nRidge = Math.min(48, Math.max(4, Math.round(runTotal / 1.05)));
  const ridgeSegLen = (runTotal + 0.18) / nRidge;
  const ridgeCapProto = makeImbrexRibGeo(ridgeSegLen * 0.94, 0.38, 0.24);
  ridgeCapProto.rotateY(Math.PI * 0.5); // align length along Z
  for (let i = 0; i < nRidge; i++) {
    const rz = -runTotal * 0.5 - 0.06 + (i + 0.5) * ridgeSegLen;
    const rc = ridgeCapProto.clone();
    rc.translate(0, ridgeH + (i % 2) * 0.02, rz);
    ribGeos.push(rc);
  }
  ridgeCapProto.dispose();

  const ribsMesh = mergeToMesh(ribGeos, ribMat, { castShadow: false, receiveShadow: true, name: 'roof-imbrex-ribs' });
  if (ribsMesh) grp.add(ribsMesh);

  if (antGeos.length) {
    const antMesh = mergeToMesh(antGeos, stoneMat, { castShadow: false, receiveShadow: true, name: 'roof-antefixes' });
    if (antMesh) grp.add(antMesh);
  }

  // 3. Deep recessed dark shadowed soffit eaves + merged projecting timber rafter tails
  const soffitGeo = makeBoxGeo(span + overhang * 1.65, 0.16, run + overhang * 1.65, 0, -0.09, 0);
  const soffitMesh = mergeToMesh([soffitGeo], soffitMat, { castShadow: false, receiveShadow: true, name: 'roof-soffit' });
  if (soffitMesh) grp.add(soffitMesh);
  if (rafterGeos.length) {
    const rafterMesh = mergeToMesh(rafterGeos, rafterMat, { castShadow: false, receiveShadow: true, name: 'roof-rafters' });
    if (rafterMesh) grp.add(rafterMesh);
  }

  // 4. Stone gable tympanum, double-stepped projecting raking geison/sima cornices & carved acroteria
  const stoneGeos = [];
  const tympBlueGeos = [];
  const simaRedGeos = [];
  const giltAcroGeos = [];
  const poly = polychrome ? getWeatheredPolychromy() : null;
  const tShape = new THREE.Shape();
  tShape.moveTo(-span * 0.5, 0);
  tShape.lineTo(0, ridgeH * 0.90);
  tShape.lineTo(span * 0.5, 0);
  tShape.closePath();
  const tGeoBase = new THREE.ShapeGeometry(tShape);
  const rakeLen = Math.hypot(halfSpan + 0.16, ridgeH + 0.10);

  for (const end of [-1, 1]) {
    const zFace = end * (runTotal * 0.5 + 0.02);
    const tymp = tGeoBase.clone();
    if (end < 0) tymp.rotateY(Math.PI);
    tymp.translate(0, 0.02, zFace);
    if (polychrome) {
      tympBlueGeos.push(tymp);
      // Subtle carved white Parian marble central pediment shield/rosette relief emerging against the faded blue tympanum!
      const shieldR = Math.max(0.24, Math.min(0.58, ridgeH * 0.30));
      const med = new THREE.CylinderGeometry(shieldR, shieldR * 1.05, 0.07, 16);
      med.rotateX(Math.PI * 0.5);
      med.translate(0, ridgeH * 0.42, zFace + end * 0.04);
      stoneGeos.push(med);
    } else {
      stoneGeos.push(tymp);
    }

    // Horizontal gable geison shelf
    stoneGeos.push(makeBoxGeo(span + overhang * 2.1, 0.22, 0.52, 0, -0.06, end * (runTotal * 0.5 + 0.08)));

    // Two-stepped raking geison + projecting sima crown beams
    for (const side of [-1, 1]) {
      const rake = makeBoxGeo(rakeLen, 0.22, 0.48, side * halfSpan * 0.5, ridgeH * 0.5 + 0.08, end * (runTotal * 0.5 + 0.08), 0, 0, -side * slopeAng);
      const sima = makeBoxGeo(rakeLen + 0.10, 0.12, 0.58, side * halfSpan * 0.5, ridgeH * 0.5 + 0.23, end * (runTotal * 0.5 + 0.13), 0, 0, -side * slopeAng);
      stoneGeos.push(rake, sima);
      if (polychrome) {
        // Subtle weathered madder-red raking sima crown fascia strip along outer edge
        const simaTrim = makeBoxGeo(rakeLen + 0.06, 0.075, 0.04, side * halfSpan * 0.5, ridgeH * 0.5 + 0.23, end * (runTotal * 0.5 + 0.42), 0, 0, -side * slopeAng);
        simaRedGeos.push(simaTrim);
      }
    }

    // Carved peak & corner acroteria (plinth in stone, sculpted palmette fan in weathered gilt when polychrome!)
    if (acroteria) {
      const acScale = Math.max(0.65, Math.min(1.25, span / 14.0));
      const peakPair = makeAcroterionGeos(0, ridgeH + 0.22, end * (runTotal * 0.5 + 0.06), acScale, end < 0 ? Math.PI : 0);
      if (polychrome && peakPair.length >= 2) {
        stoneGeos.push(peakPair[0]);
        giltAcroGeos.push(peakPair[1]);
      } else {
        stoneGeos.push(...peakPair);
      }
      for (const side of [-1, 1]) {
        const cPair = makeAcroterionGeos(side * (halfSpan + 0.02), 0.12, end * (runTotal * 0.5 + 0.04), acScale * 0.68, end < 0 ? Math.PI : 0);
        if (polychrome && cPair.length >= 2) {
          stoneGeos.push(cPair[0]);
          giltAcroGeos.push(cPair[1]);
        } else {
          stoneGeos.push(...cPair);
        }
      }
    }
  }
  tGeoBase.dispose();
  const stoneMesh = mergeToMesh(stoneGeos, stoneMat, { castShadow: true, receiveShadow: true, name: 'roof-pediment-cornices' });
  if (stoneMesh) grp.add(stoneMesh);
  if (polychrome && tympBlueGeos.length) {
    const tympMesh = mergeToMesh(tympBlueGeos, poly.pedimentBlue, { castShadow: false, receiveShadow: true, name: 'roof-pediment-tympanum-blue' });
    if (tympMesh) grp.add(tympMesh);
  }
  if (polychrome && simaRedGeos.length) {
    const simaMesh = mergeToMesh(simaRedGeos, poly.madderRed, { castShadow: false, receiveShadow: true, name: 'roof-sima-madder-trim' });
    if (simaMesh) grp.add(simaMesh);
  }
  if (polychrome && giltAcroGeos.length) {
    const acroMesh = mergeToMesh(giltAcroGeos, poly.weatheredGilt, { castShadow: false, receiveShadow: true, name: 'roof-akroteria-gilt' });
    if (acroMesh) grp.add(acroMesh);
  }

  parent.add(grp);
  return grp;
}

/** Alias preserving legacy call signature -> now builds full 3D corrugated tiled roofs everywhere! */
function addGabledRoof(parent, W, L, baseY, ridgeH, roofMat, stoneMat, opts = {}) {
  return add3DTiledRoof(parent, W, L, baseY, ridgeH, roofMat, stoneMat, opts);
}

/**
 * REAL 3D CORRUGATED PYRAMIDAL TILED ROOF GENERATOR (`add3DPyramidalTiledRoof`) for the Odeion of Pericles!
 * Splits ribs cleanly at `midFrac` (mid-roof collar) so upper-tier ribs NEVER crowd or z-fight/moire!
 */
function add3DPyramidalTiledRoof(parent, W, L, eaveY, pyrH, roofMat, stoneMat, {
  overhang = 1.0,
  ribPitch = 1.25,
  antefixes = true,
  darkRoofMat = null,
  timberMat = null,
  stopFrac = 0.90,
  midFrac = 0.0,
} = {}) {
  const halfW = W * 0.5 + overhang;
  const halfL = L * 0.5 + overhang;
  const grp = new THREE.Group();
  grp.position.y = eaveY;

  const ribMat = darkRoofMat || roofMat;
  const rafterMat = timberMat || marbleMaterial({ variant: 'timber' });
  const soffitMat = marbleMaterial({ variant: 'interior', tint: 0x3b3329 });

  // 1. Base 4-sided pyramidal tiled shell with crisp meter-accurate UVs
  const pyrGeo = buildTiledPyramidRoofGeo(halfW, halfL, pyrH, 0.55);
  const pyrMesh = new THREE.Mesh(pyrGeo, roofMat);
  pyrMesh.castShadow = true;
  pyrMesh.receiveShadow = true;
  grp.add(pyrMesh);

  // 2. 3D raised imbrex ribs running up all 4 faces + 4 corner hip-ridge beams + 3D antefixes + rafter tails
  const ribGeos = [];
  const antGeos = [];
  const rafterGeos = [];
  const antProto = makeAntefixGeo(0.22, 0.32, 0.12);
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const upVec = new THREE.Vector3(0, 1, 0);

  const addRibSegment = (p0, p1, w, h, faceNormal, lift = 0.06) => {
    const len = p0.distanceTo(p1);
    if (len < 0.4) return;
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const dir = p1.clone().sub(p0).normalize();
    const sideV = new THREE.Vector3().crossVectors(faceNormal, dir).normalize();
    const trueUp = new THREE.Vector3().crossVectors(dir, sideV).normalize();
    const g = new THREE.BoxGeometry(w, h, len);
    tmpM.makeBasis(sideV, trueUp, dir);
    tmpQ.setFromRotationMatrix(tmpM);
    g.applyQuaternion(tmpQ);
    g.translate(
      mid.x + faceNormal.x * (h * 0.5 + lift),
      mid.y + faceNormal.y * (h * 0.5 + lift),
      mid.z + faceNormal.z * (h * 0.5 + lift),
    );
    ribGeos.push(g);
  };

  const lowerStop = midFrac > 0.1 ? midFrac - 0.015 : stopFrac;

  // Front/Back faces (±Z) — lower tier (eave -> midFrac or stopFrac), cleanly offset along exact outward faceNormal (ZERO moiré/z-fighting!)
  const nX = Math.min(48, Math.max(6, Math.round((halfW * 2) / ribPitch)));
  for (const sz of [-1, 1]) {
    const faceNormal = new THREE.Vector3(0, halfL, sz * pyrH).normalize();
    for (let i = 1; i < nX - 1; i++) {
      const t = i / (nX - 1);
      const x0 = -halfW + t * (halfW * 2);
      const z0 = sz * halfL;
      const p0 = new THREE.Vector3(x0, 0, z0);
      const p1 = new THREE.Vector3(x0 * (1 - lowerStop), pyrH * lowerStop, z0 * (1 - lowerStop));
      addRibSegment(p0, p1, 0.15, 0.12, faceNormal, 0.03);

      if (antefixes) {
        const a = antProto.clone();
        if (sz < 0) a.rotateY(Math.PI);
        a.translate(x0, 0.02, sz * (halfL - 0.04));
        antGeos.push(a);
      }
      if (overhang > 0.3) {
        rafterGeos.push(makeBoxGeo(0.14, 0.16, overhang + 0.45, x0, -0.14, sz * (L * 0.5 + overhang * 0.48)));
      }
    }
    if (midFrac > 0.1) {
      const nUp = Math.min(16, Math.max(5, Math.round((halfW * 2 * (1 - midFrac)) / (ribPitch * 1.25))));
      const uStart = midFrac + 0.03;
      for (let i = 1; i < nUp - 1; i++) {
        const t = i / (nUp - 1);
        const xBase = -halfW + t * (halfW * 2);
        const zBase = sz * halfL;
        const p0 = new THREE.Vector3(xBase * (1 - uStart), pyrH * uStart, zBase * (1 - uStart));
        const p1 = new THREE.Vector3(xBase * (1 - stopFrac), pyrH * stopFrac, zBase * (1 - stopFrac));
        addRibSegment(p0, p1, 0.14, 0.11, faceNormal, 0.04);
      }
    }
  }

  // Left/Right faces (±X) — lower tier + clean sparse upper tier aligned strictly to outward faceNormal
  const nZ = Math.min(48, Math.max(6, Math.round((halfL * 2) / ribPitch)));
  for (const sx of [-1, 1]) {
    const faceNormal = new THREE.Vector3(sx * pyrH, halfW, 0).normalize();
    for (let i = 1; i < nZ - 1; i++) {
      const t = i / (nZ - 1);
      const z0 = -halfL + t * (halfL * 2);
      const x0 = sx * halfW;
      const p0 = new THREE.Vector3(x0, 0, z0);
      const p1 = new THREE.Vector3(x0 * (1 - lowerStop), pyrH * lowerStop, z0 * (1 - lowerStop));
      addRibSegment(p0, p1, 0.15, 0.12, faceNormal, 0.03);

      if (antefixes) {
        const a = antProto.clone();
        a.rotateY(sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        a.translate(sx * (halfW - 0.04), 0.02, z0);
        antGeos.push(a);
      }
      if (overhang > 0.3) {
        rafterGeos.push(makeBoxGeo(overhang + 0.45, 0.16, 0.14, sx * (W * 0.5 + overhang * 0.48), -0.14, z0));
      }
    }
    if (midFrac > 0.1) {
      const nUp = Math.min(16, Math.max(5, Math.round((halfL * 2 * (1 - midFrac)) / (ribPitch * 1.25))));
      const uStart = midFrac + 0.03;
      for (let i = 1; i < nUp - 1; i++) {
        const t = i / (nUp - 1);
        const zBase = -halfL + t * (halfL * 2);
        const xBase = sx * halfW;
        const p0 = new THREE.Vector3(xBase * (1 - uStart), pyrH * uStart, zBase * (1 - uStart));
        const p1 = new THREE.Vector3(xBase * (1 - stopFrac), pyrH * stopFrac, zBase * (1 - stopFrac));
        addRibSegment(p0, p1, 0.14, 0.11, faceNormal, 0.04);
      }
    }
  }
  antProto.dispose();

  // 4 Heavy corner hip-ridge cover tiles (`kalypteres`)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipNormal = new THREE.Vector3(sx * pyrH * 0.5, Math.hypot(halfW, halfL) * 0.7, sz * pyrH * 0.5).normalize();
      addRibSegment(new THREE.Vector3(sx * halfW, 0, sz * halfL), new THREE.Vector3(0, pyrH, 0), 0.64, 0.44, hipNormal, 0.04);
    }
  }

  // Keep receiveShadow = false on thin roof imbrex ribs to eliminate grazing-sun shadow-acne moiré!
  const ribsMesh = mergeToMesh(ribGeos, ribMat, { castShadow: false, receiveShadow: false, name: 'pyramid-imbrex-ribs' });
  if (ribsMesh) grp.add(ribsMesh);
  if (antGeos.length) {
    const antMesh = mergeToMesh(antGeos, stoneMat, { castShadow: false, receiveShadow: true, name: 'pyramid-antefixes' });
    if (antMesh) grp.add(antMesh);
  }
  const soffitMesh = mergeToMesh([makeBoxGeo(W + overhang * 1.75, 0.20, L + overhang * 1.75, 0, -0.12, 0)], soffitMat, { castShadow: false, receiveShadow: true });
  if (soffitMesh) grp.add(soffitMesh);
  if (rafterGeos.length) {
    const rafterMesh = mergeToMesh(rafterGeos, rafterMat, { castShadow: false, receiveShadow: true, name: 'pyramid-rafters' });
    if (rafterMesh) grp.add(rafterMesh);
  }

  parent.add(grp);
  return grp;
}

/**
 * Add 3D architectural wall relief to eliminate flat cardboard wall planes:
 *  - Projecting stepped orthostate base course (+0.12m) with moulded cap ledge
 *  - Horizontal drafted ashlar stringcourses catching raking sunlight
 *  - Projecting geison dentil blocks under the upper cornice
 */
function addWallArchitecturalRelief(parent, W, L, H, baseY, stoneMat, trimMat, {
  orthostateH = 1.12,
  courseStep = 1.25,
  dentils = true,
  offsetX = 0,
  offsetZ = 0,
} = {}) {
  const stoneGeos = [];
  const trimGeos = [];

  // 1. Stepped orthostate base course (bottom ~1.12m stepped out +0.12m) + moulded cap ledge
  const oH = Math.min(orthostateH, H * 0.35);
  stoneGeos.push(makeBoxGeo(W + 0.24, oH, L + 0.24, offsetX, baseY + oH * 0.5, offsetZ));
  trimGeos.push(makeBoxGeo(W + 0.34, 0.14, L + 0.34, offsetX, baseY + oH + 0.05, offsetZ));

  // 2. Horizontal drafted ashlar shadow-line courses up the wall height
  for (let cy = oH + courseStep; cy < H - 0.55; cy += courseStep) {
    stoneGeos.push(makeBoxGeo(W + 0.10, 0.11, L + 0.10, offsetX, baseY + cy, offsetZ));
  }

  // 3. Upper taenia / necking band + 3D projecting dentil blocks along all 4 faces
  trimGeos.push(makeBoxGeo(W + 0.26, 0.16, L + 0.26, offsetX, baseY + H - 0.14, offsetZ));
  if (dentils) {
    const dStep = 0.58;
    const nX = Math.min(48, Math.max(4, Math.round(W / dStep)));
    const nZ = Math.min(48, Math.max(4, Math.round(L / dStep)));
    for (let i = 0; i < nX; i++) {
      const dx = offsetX - W * 0.48 + (i / Math.max(1, nX - 1)) * (W * 0.96);
      trimGeos.push(makeBoxGeo(0.16, 0.18, 0.16, dx, baseY + H - 0.02, offsetZ + L * 0.5 + 0.14));
      trimGeos.push(makeBoxGeo(0.16, 0.18, 0.16, dx, baseY + H - 0.02, offsetZ - L * 0.5 - 0.14));
    }
    for (let i = 0; i < nZ; i++) {
      const dz = offsetZ - L * 0.48 + (i / Math.max(1, nZ - 1)) * (L * 0.96);
      trimGeos.push(makeBoxGeo(0.16, 0.18, 0.16, offsetX + W * 0.5 + 0.14, baseY + H - 0.02, dz));
      trimGeos.push(makeBoxGeo(0.16, 0.18, 0.16, offsetX - W * 0.5 - 0.14, baseY + H - 0.02, dz));
    }
  }

  const sMesh = mergeToMesh(stoneGeos, stoneMat, { castShadow: false, receiveShadow: true, name: 'wall-ashlar-relief' });
  const tMesh = mergeToMesh(trimGeos, trimMat, { castShadow: false, receiveShadow: true, name: 'wall-mouldings-dentils' });
  if (sMesh) parent.add(sMesh);
  if (tMesh) parent.add(tMesh);
}

/** Build merged 3D moulded anta pilasters (stepped base plinth + recessed-panel shaft + projecting capital). */
function addMouldedAntaPilasters(parent, specs, H, baseY, trimMat) {
  const geos = [];
  for (const { x, z, w, d } of specs) {
    // Stepped Attic base plinth + torus
    geos.push(makeBoxGeo(w + 0.18, 0.22, d + 0.18, x, baseY + 0.11, z));
    geos.push(makeBoxGeo(w + 0.10, 0.14, d + 0.10, x, baseY + 0.29, z));
    // Pilaster shaft
    geos.push(makeBoxGeo(w, H - 0.68, d, x, baseY + 0.36 + (H - 0.68) * 0.5, z));
    // Moulded necking & projecting anta capital (echinus + abacus)
    geos.push(makeBoxGeo(w + 0.12, 0.14, d + 0.12, x, baseY + H - 0.26, z));
    geos.push(makeBoxGeo(w + 0.24, 0.18, d + 0.24, x, baseY + H - 0.09, z));
  }
  const m = mergeToMesh(geos, trimMat, { castShadow: true, receiveShadow: true, name: 'anta-pilasters' });
  if (m) parent.add(m);
}

/** Add a deeply recessed stone-mullioned Classical gallery/clerestory window with sill, jambs, lintel & bronze grille. */
function addMullionedWindow(parent, w, h, x, y, z, rotY, stoneMat, bronzeMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const darkRecess = marbleMaterial({ variant: 'interior', tint: 0x262019 });
  const stoneGeos = [
    // Deep jambs & moulded sill/lintel hood
    makeBoxGeo(0.20, h + 0.12, 0.28, -w * 0.5 - 0.08, 0, 0.06),
    makeBoxGeo(0.20, h + 0.12, 0.28, w * 0.5 + 0.08, 0, 0.06),
    makeBoxGeo(w + 0.44, 0.18, 0.34, 0, -h * 0.5 - 0.08, 0.08),
    makeBoxGeo(w + 0.50, 0.20, 0.38, 0, h * 0.5 + 0.10, 0.10),
    makeBoxGeo(w + 0.64, 0.10, 0.46, 0, h * 0.5 + 0.24, 0.14),
    // Central carved stone mullion pier
    makeBoxGeo(0.14, h, 0.20, 0, 0, 0.02),
  ];
  const sMesh = mergeToMesh(stoneGeos, stoneMat, { castShadow: false, receiveShadow: true });
  if (sMesh) g.add(sMesh);
  addBox(g, w, h, 0.12, 0, 0, -0.04, darkRecess, false);
  // Subtle bronze grille bars
  const barGeos = [
    makeBoxGeo(w * 0.94, 0.04, 0.05, 0, h * 0.16, 0.01),
    makeBoxGeo(w * 0.94, 0.04, 0.05, 0, -h * 0.16, 0.01),
  ];
  const bMesh = mergeToMesh(barGeos, bronzeMat, { castShadow: false, receiveShadow: false });
  if (bMesh) g.add(bMesh);
  parent.add(g);
}

/** Add a 3D coffered wooden/marble portico ceiling visible inside stoas & temple peristyles. */
function addCofferedPorticoCeiling(parent, W, D, ceilingY, woodMat, beamMat, { offsetX = 0, offsetZ = 0, step = 2.4 } = {}) {
  const darkBacking = marbleMaterial({ variant: 'interior', tint: 0x2d241b });
  // Solid portico roof-deck backing casts crisp shadow so sunlight NEVER leaks through roof gaps onto colonnade floors!
  const backingMesh = mergeToMesh([makeBoxGeo(W, 0.12, D, offsetX, ceilingY + 0.08, offsetZ)], darkBacking, { castShadow: true, receiveShadow: true, name: 'portico-ceiling-deck' });
  if (backingMesh) parent.add(backingMesh);

  const beamGeos = [];
  const nx = Math.min(28, Math.max(2, Math.round(W / step)));
  const nz = Math.min(12, Math.max(2, Math.round(D / step)));
  for (let i = 0; i <= nx; i++) {
    const bx = offsetX - W * 0.5 + (i / nx) * W;
    beamGeos.push(makeBoxGeo(0.24, 0.22, D, bx, ceilingY - 0.05, offsetZ));
  }
  for (let j = 0; j <= nz; j++) {
    const bz = offsetZ - D * 0.5 + (j / nz) * D;
    beamGeos.push(makeBoxGeo(W, 0.22, 0.24, offsetX, ceilingY - 0.05, bz));
  }
  const bMesh = mergeToMesh(beamGeos, beamMat || woodMat, { castShadow: false, receiveShadow: true, name: 'coffered-ceiling' });
  if (bMesh) parent.add(bMesh);
}

/** Add a deeply recessed classical bronze-studded double doorway with carved stone architrave, consoles & threshold.
 *  All door leaves sit cleanly proud (+0.08m) of the host wall plane inside deep 0.42m stone jambs so solid cella walls NEVER clip through doors! */
function addRecessedPortal(parent, w, h, x, y, z, rotY, stoneMat, woodMat, bronzeMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  // Recessed dark timber double door leaves proudly clearing host wall surface (+0.08m)
  addBox(g, w, h, 0.14, 0, h * 0.5, 0.08, woodMat, false);
  const bronzeGeos = [
    // Central astragal seam & 3 horizontal bronze cross-bands
    makeBoxGeo(0.09, h * 0.96, 0.08, 0, h * 0.5, 0.15),
  ];
  for (const hy of [0.18, 0.50, 0.82]) {
    bronzeGeos.push(makeBoxGeo(w * 0.92, 0.10, 0.08, 0, h * hy, 0.15));
    for (let s = -2; s <= 2; s++) {
      if (s === 0) continue;
      bronzeGeos.push(makeBoxGeo(0.08, 0.08, 0.10, s * (w * 0.19), h * hy, 0.17));
    }
  }
  for (const sgn of [-1, 1]) {
    bronzeGeos.push(makeBoxGeo(0.16, 0.16, 0.10, sgn * (w * 0.18), h * 0.44, 0.18));
  }
  const bMesh = mergeToMesh(bronzeGeos, bronzeMat, { castShadow: false, receiveShadow: true });
  if (bMesh) g.add(bMesh);

  // Deep protruding carved stone threshold, stepped two-fascia jambs, console brackets & overhanging hyperthyron hood
  const jw = 0.30;
  const stoneGeos = [
    makeBoxGeo(w + jw * 2 + 0.36, 0.18, 0.64, 0, 0.09, 0.28),
    makeBoxGeo(jw, h + 0.12, 0.46, -w * 0.5 - jw * 0.5, h * 0.5, 0.20),
    makeBoxGeo(jw, h + 0.12, 0.46, w * 0.5 + jw * 0.5, h * 0.5, 0.20),
    makeBoxGeo(0.14, h + 0.04, 0.34, -w * 0.5 - 0.04, h * 0.5, 0.14),
    makeBoxGeo(0.14, h + 0.04, 0.34, w * 0.5 + 0.04, h * 0.5, 0.14),
    makeBoxGeo(w + jw * 2 + 0.34, 0.30, 0.50, 0, h + 0.15, 0.22),
    makeBoxGeo(w + jw * 2 + 0.24, 0.24, 0.44, 0, h + 0.40, 0.20),
    makeBoxGeo(w + jw * 2 + 0.72, 0.18, 0.70, 0, h + 0.60, 0.32),
    makeBoxGeo(0.22, 0.46, 0.44, -w * 0.5 - jw - 0.12, h + 0.34, 0.30),
    makeBoxGeo(0.22, 0.46, 0.44, w * 0.5 + jw + 0.12, h + 0.34, 0.30),
  ];
  const sMesh = mergeToMesh(stoneGeos, stoneMat, { castShadow: true, receiveShadow: true });
  if (sMesh) g.add(sMesh);
  parent.add(g);
}

/**
 * Refined 2023 Verri / Brinkmann polychrome Doric accent frieze & embossed gilded bronze shields.
 * Aligned tightly to peripteralTemple()'s exact entablature dimensions (zero bulky proud Lego blocks!).
 */
/** Build a sculpted Classical marble Metope high-relief plaque (moulded frame + carved classical figural relief bosses). */
function makeMetopeReliefGeo(w = 0.85, h = 0.82) {
  const parts = [];
  // Recessed background relief tablet
  parts.push(makeBoxGeo(w, h, 0.036, 0, 0, 0));
  // Upper & lower moulded crowning taenia / fillet frame
  parts.push(makeBoxGeo(w + 0.02, h * 0.09, 0.064, 0, h * 0.455, 0.015));
  parts.push(makeBoxGeo(w + 0.02, h * 0.07, 0.056, 0, -h * 0.465, 0.012));
  // High-relief sculpted classical composition (two dynamic striding figures + shield/drapery arc)
  const fig1 = new THREE.CapsuleGeometry(w * 0.095, h * 0.34, 4, 8);
  fig1.scale(1.0, 1.0, 0.52);
  fig1.rotateZ(0.24);
  fig1.translate(-w * 0.20, -h * 0.04, 0.038);
  parts.push(fig1);
  const head1 = new THREE.SphereGeometry(w * 0.078, 8, 6);
  head1.scale(1.0, 1.15, 0.55);
  head1.translate(-w * 0.25, h * 0.24, 0.042);
  parts.push(head1);

  const fig2 = new THREE.CapsuleGeometry(w * 0.095, h * 0.36, 4, 8);
  fig2.scale(1.0, 1.0, 0.52);
  fig2.rotateZ(-0.22);
  fig2.translate(w * 0.20, -h * 0.03, 0.038);
  parts.push(fig2);
  const head2 = new THREE.SphereGeometry(w * 0.078, 8, 6);
  head2.scale(1.0, 1.15, 0.55);
  head2.translate(w * 0.24, h * 0.25, 0.042);
  parts.push(head2);

  // Central round hoplite shield / drapery boss catching raking Attic sunlight
  const shield = new THREE.CylinderGeometry(w * 0.145, w * 0.155, 0.055, 12);
  shield.rotateX(Math.PI * 0.5);
  shield.translate(0, h * 0.04, 0.044);
  parts.push(shield);

  const clean = parts.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const n = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    }
    return g;
  });
  const merged = mergeGeometries(clean, false);
  for (const g of clean) if (g !== merged) g.dispose();
  merged.computeBoundingSphere();
  return merged;
}

/** Build a sculpted Classical marble Lion-Head Rainwater Spout (sima) facing +Z. */
function makeLionSimaSpoutGeo(scale = 1.0) {
  const s = scale;
  const parts = [];
  // Back sima moulding block
  parts.push(makeBoxGeo(0.38 * s, 0.34 * s, 0.16 * s, 0, 0, 0));
  // Carved radial lion mane collar
  const mane = new THREE.CylinderGeometry(0.17 * s, 0.19 * s, 0.14 * s, 10);
  mane.rotateX(Math.PI * 0.5);
  mane.translate(0, 0.01 * s, 0.10 * s);
  parts.push(mane);
  // Sculpted lion brow & snout
  const snout = new THREE.SphereGeometry(0.115 * s, 8, 6);
  snout.scale(1.05, 0.92, 1.35);
  snout.translate(0, 0.02 * s, 0.19 * s);
  parts.push(snout);
  // Projecting lower rainwater spout lip
  parts.push(makeBoxGeo(0.11 * s, 0.055 * s, 0.24 * s, 0, -0.075 * s, 0.22 * s));

  const clean = parts.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const n = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    }
    return g;
  });
  const merged = mergeGeometries(clean, false);
  for (const g of clean) if (g !== merged) g.dispose();
  merged.computeBoundingSphere();
  return merged;
}

const _pinaxMatCache = new Map();

/** Procedural Classical Greek Polychrome Votive Pinax (Stoa of Zeus Eleutherios frescoes — Pausanias 1.3.3). */
function makeStoaPinaxMaterial(themeIdx = 0) {
  if (_pinaxMatCache.has(themeIdx)) return _pinaxMatCache.get(themeIdx);
  const W = 768, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // Sun-aged dusty mineral fresco ground (matching ac_landmarks_01.jpg's weathered polychromy!)
  const bgThemes = [
    ['#cfc0a2', '#b8a584', '#7c4839', '#322920'], // 0: Hoplite Battle (Dusty ochre ground + weathered terracotta/charcoal)
    ['#4a5d6e', '#394856', '#dfd2b8', '#b89658'], // 1: Assembly of Twelve Gods (Muted slate-indigo + aged ivory/gold)
    ['#8c5646', '#724436', '#e2d4b8', '#2e251e'], // 2: Panathenaic Chariot (Sun-faded Pompeian rose + aged cream/charcoal)
  ];
  const [bg0, bg1, fgMain, fgDark] = bgThemes[themeIdx % bgThemes.length];
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, bg0);
  grad.addColorStop(1, bg1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle hand-troweled lime fresco plaster texture & aged mineral mottling
  for (let i = 0; i < 420; i++) {
    const px = ((i * 197) % W);
    const py = ((i * 313) % H);
    const r = 6 + (i % 18);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,220,0.045)' : 'rgba(40,26,14,0.05)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted Greek Key / Meander upper & lower decorative fresco bands
  const drawMeanderBand = (yTop, bandH) => {
    ctx.fillStyle = themeIdx === 0 ? '#742c1d' : '#d2ae66';
    ctx.fillRect(30, yTop, W - 60, bandH);
    ctx.strokeStyle = themeIdx === 0 ? '#e5cb92' : '#251c14';
    ctx.lineWidth = 3.5;
    const step = 36;
    for (let x = 38; x < W - 70; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, yTop + bandH - 5);
      ctx.lineTo(x, yTop + 5);
      ctx.lineTo(x + step - 8, yTop + 5);
      ctx.lineTo(x + step - 8, yTop + bandH - 10);
      ctx.lineTo(x + 10, yTop + bandH - 10);
      ctx.lineTo(x + 10, yTop + 12);
      ctx.lineTo(x + step - 16, yTop + 12);
      ctx.stroke();
    }
  };
  drawMeanderBand(28, 32);
  drawMeanderBand(H - 60, 32);

  // Horizon / groundline pedestal frieze
  ctx.fillStyle = 'rgba(32,22,14,0.32)';
  ctx.fillRect(34, H - 94, W - 68, 34);

  const drawHoplite = (cx, baseY, dir = 1, tunicCol = '#8a3222') => {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(dir, 1);
    // Striding legs & bronze greaves
    ctx.strokeStyle = '#c49345';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -76); ctx.lineTo(-34, -8);
    ctx.moveTo(12, -76); ctx.lineTo(38, -8);
    ctx.stroke();
    // Pleated chitoniskos tunic + bronze cuirass
    ctx.fillStyle = tunicCol;
    ctx.beginPath();
    ctx.moveTo(-26, -68); ctx.lineTo(-18, -148); ctx.lineTo(22, -148); ctx.lineTo(32, -68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c99b49';
    ctx.fillRect(-16, -144, 34, 48);
    // Crested Corinthian helmet
    ctx.fillStyle = '#b98939';
    ctx.beginPath();
    ctx.arc(4, -168, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d2a1c';
    ctx.beginPath();
    ctx.arc(-4, -178, 22, Math.PI * 0.9, Math.PI * 2.05);
    ctx.lineTo(22, -168);
    ctx.closePath();
    ctx.fill();
    // Diagonal bronze-tipped hoplite spear
    ctx.strokeStyle = fgDark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-64, -70); ctx.lineTo(86, -210);
    ctx.stroke();
    // Large round hoplite aspis shield w/ painted owl/star blazon
    ctx.fillStyle = '#cfa14e';
    ctx.beginPath();
    ctx.arc(24, -118, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4e2e16';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = '#7e2a1b';
    ctx.beginPath();
    ctx.arc(24, -118, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (themeIdx % 3 === 0) {
    // Theme 0: Heroic Athenian Hoplite Battle (Polygnotan ochre-and-terracotta fresco!)
    drawHoplite(165, H - 88, 1, '#7f2b1e');
    drawHoplite(320, H - 88, 1, '#264666');
    drawHoplite(468, H - 88, -1, '#8c3624');
    drawHoplite(612, H - 88, -1, '#4c3824');
  } else if (themeIdx % 3 === 1) {
    // Theme 1: Athena & Poseidon Contest / Winged Nike Procession (Painterly warm ochre-gold fresco on weathered Attic indigo!)
    const baseY = H - 88;
    // Sacred olive tree arching over the center of the panel
    ctx.strokeStyle = '#c89b50';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(W * 0.5, baseY);
    ctx.quadraticCurveTo(W * 0.5 - 12, baseY - 120, W * 0.5 + 8, baseY - 210);
    ctx.stroke();
    ctx.fillStyle = 'rgba(182, 168, 112, 0.72)';
    for (const [ox, oy, or] of [[0, -218, 44], [-42, -196, 32], [44, -198, 34], [-22, -236, 28], [26, -234, 28]]) {
      ctx.beginPath(); ctx.arc(W * 0.5 + ox, baseY + oy, or, 0, Math.PI * 2); ctx.fill();
    }
    // Striding Athena (left) & Poseidon (right) in dynamic contrapposto with flowing billowing himatia (NO vertical white bars!)
    drawHoplite(210, baseY, 1, '#c89948');
    drawHoplite(558, baseY, -1, '#9d422d');
    // Winged golden Nike swooping overhead with laurel wreath
    ctx.fillStyle = '#d9b460';
    ctx.beginPath();
    ctx.moveTo(W * 0.5, 118);
    ctx.quadraticCurveTo(W * 0.5 - 74, 74, W * 0.5 - 104, 126);
    ctx.quadraticCurveTo(W * 0.5 - 44, 128, W * 0.5, 138);
    ctx.quadraticCurveTo(W * 0.5 + 44, 128, W * 0.5 + 104, 126);
    ctx.quadraticCurveTo(W * 0.5 + 74, 74, W * 0.5, 118);
    ctx.fill();
  } else {
    // Theme 2: Panathenaic Quadriga Chariot & Rearing Horses (Warm aged ochre-gold fresco on muted terracotta!)
    const baseY = H - 88;
    // Chariot body & spoked golden wheel
    ctx.fillStyle = '#cfa04c';
    ctx.fillRect(116, baseY - 122, 92, 64);
    ctx.strokeStyle = '#dcc086';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(162, baseY - 48, 44, 0, Math.PI * 2);
    ctx.stroke();
    for (let sp = 0; sp < 4; sp++) {
      const a = (sp * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(162 - Math.cos(a) * 42, baseY - 48 - Math.sin(a) * 42);
      ctx.lineTo(162 + Math.cos(a) * 42, baseY - 48 + Math.sin(a) * 42);
      ctx.stroke();
    }
    // Charioteer leaning forward holding reins (warm ochre-gold mantle)
    ctx.fillStyle = '#d8b778';
    ctx.beginPath();
    ctx.moveTo(138, baseY - 120); ctx.lineTo(156, baseY - 210); ctx.lineTo(188, baseY - 204); ctx.lineTo(176, baseY - 120);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(176, baseY - 226, 16, 0, Math.PI * 2);
    ctx.fill();

    // Two overlapping rearing Classical horses in warm antique ochre & bronze-gold
    for (const hOff of [0, 44]) {
      const hx = 365 + hOff;
      ctx.fillStyle = hOff === 0 ? '#d8ba80' : '#c29958';
      ctx.beginPath();
      ctx.ellipse(hx, baseY - 118, 76, 36, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx + 46, baseY - 134);
      ctx.quadraticCurveTo(hx + 94, baseY - 228, hx + 132, baseY - 196);
      ctx.lineTo(hx + 122, baseY - 172);
      ctx.quadraticCurveTo(hx + 84, baseY - 178, hx + 64, baseY - 108);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hOff === 0 ? '#d8ba80' : '#c29958';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(hx - 48, baseY - 96); ctx.lineTo(hx - 74, baseY - 8);
      ctx.moveTo(hx - 28, baseY - 94); ctx.lineTo(hx - 44, baseY - 8);
      ctx.moveTo(hx + 42, baseY - 110); ctx.lineTo(hx + 96, baseY - 62); ctx.lineTo(hx + 126, baseY - 82);
      ctx.moveTo(hx + 52, baseY - 104); ctx.lineTo(hx + 104, baseY - 36);
      ctx.stroke();
    }
    ctx.strokeStyle = '#251a12';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(188, baseY - 192); ctx.lineTo(482, baseY - 188);
    ctx.moveTo(188, baseY - 182); ctx.lineTo(526, baseY - 182);
    ctx.stroke();
  }

  // Warm dusty limestone-parchment glaze wash over frescoes for sun-aged AC Odyssey patina
  ctx.fillStyle = 'rgba(218, 204, 178, 0.24)';
  ctx.fillRect(0, 0, W, H);

  // Weathered dark aged cedar & muted antique bronze wood frame border
  ctx.strokeStyle = '#2d2015';
  ctx.lineWidth = 26;
  ctx.strokeRect(13, 13, W - 26, H - 26);
  ctx.strokeStyle = '#9c7e46';
  ctx.lineWidth = 5;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  const mat = new THREE.MeshStandardNodeMaterial({
    map: tex,
    roughness: 0.78,
    metalness: 0.02,
    emissive: new THREE.Color(0x1e160d),
    emissiveMap: tex,
    emissiveIntensity: 0.08,
  });
  mat.name = `stoa-zeus-pinax:${themeIdx}`;
  _pinaxMatCache.set(themeIdx, mat);
  return mat;
}

function addDoricPolychromyBands(group, W, L, colH, frontN = 8, sideN = 17, pitchDeg = 13.5) {
  const poly = getWeatheredPolychromy();
  const blue = poly.egyptianBlue;
  const red = poly.madderRed;
  const eggDart = poly.eggAndDart;
  const gilt = poly.weatheredGilt;
  const parianRelief = marbleMaterial({ variant: 'parian', tint: 0xe6dac5 });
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
  const hG = 0.38 * D;
  const ov = 0.42 * D;
  const tw = 0.46 * D;
  const tH = 0.068 * D;
  const tP = 0.035 * D;
  const rH = 0.052 * D;
  const crownH = 0.08 * D;
  const yTaenia = colH + hA - tH * 0.5;
  const yRegula = colH + hA - tH - rH * 0.52;
  const yFriezeMid = colH + hA + (hF - crownH) * 0.5;
  const friezeH = (hF - crownH) * 0.94;
  // Exact outer faces matching entablature.js doricRun() (ZERO burial inside stone!)
  const faceX = ax + fA;
  const faceZ = az + fA;

  // 1. Weathered madder-red taenia fillet seated 100% FLUSH outside doricRun()'s projecting stone taenia (`fA + tP`)!
  const taeniaOut = tP + 0.018;
  addBox(group, (faceX + taeniaOut) * 2 + 0.04, tH, 0.045, 0, yTaenia, faceZ + taeniaOut, red, false);
  addBox(group, (faceX + taeniaOut) * 2 + 0.04, tH, 0.045, 0, yTaenia, -faceZ - taeniaOut, red, false);
  addBox(group, 0.045, tH, (faceZ + taeniaOut) * 2 + 0.04, faceX + taeniaOut, yTaenia, 0, red, false);
  addBox(group, 0.045, tH, (faceZ + taeniaOut) * 2 + 0.04, -faceX - taeniaOut, yTaenia, 0, red, false);

  // Projecting chamfered Pentelic architrave drip ledge right above taenia
  const ledgeGeos = [
    makeBoxGeo((faceX + taeniaOut) * 2 + 0.16, 0.06 * D, 0.10, 0, yTaenia + tH * 0.65, faceZ + taeniaOut + 0.02),
    makeBoxGeo((faceX + taeniaOut) * 2 + 0.16, 0.06 * D, 0.10, 0, yTaenia + tH * 0.65, -faceZ - taeniaOut - 0.02),
    makeBoxGeo(0.10, 0.06 * D, (faceZ + taeniaOut) * 2 + 0.16, faceX + taeniaOut + 0.02, yTaenia + tH * 0.65, 0),
    makeBoxGeo(0.10, 0.06 * D, (faceZ + taeniaOut) * 2 + 0.16, -faceX - taeniaOut - 0.02, yTaenia + tH * 0.65, 0),
  ];
  const ledgeMesh = mergeToMesh(ledgeGeos, parianRelief, { castShadow: false, receiveShadow: true, name: 'doric:architrave-ledge' });
  if (ledgeMesh) group.add(ledgeMesh);

  // 2. Weathered Egyptian-blue fluted triglyphs + regulae (under taenia) + mutules (under overhanging geison)!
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

  // Sculpted 3-bar triglyph panel (flush proud of doricRun's `fA - 0.012*D` so Egyptian blue reads crisply in 10!)
  const makeTrigPanelGeo = (w, h) => {
    const barW = w * 0.24;
    return mergeGeometries([
      makeBoxGeo(w, h, 0.032, 0, 0, 0),
      makeBoxGeo(barW, h * 0.92, 0.026, -w * 0.34, -h * 0.02, 0.020),
      makeBoxGeo(barW, h * 0.92, 0.026,  0,        -h * 0.02, 0.020),
      makeBoxGeo(barW, h * 0.92, 0.026,  w * 0.34, -h * 0.02, 0.020),
    ], false);
  };
  const trigGeo = makeTrigPanelGeo(tw * 0.96, friezeH);
  const regGeo = new THREE.BoxGeometry(tw * 0.98, rH, 0.042);
  const mutGeo = new THREE.BoxGeometry(tw * 0.96, 0.055 * D, ov * 0.72);
  const trigOut = 0.026; // cleanly proud of doricRun's fA - 0.012*D!
  const regOut = tP * 0.65 + 0.018;
  const yMutule = colH + hA + hF - 0.022 * D;
  const mutMidOut = ov * 0.48;

  const totalTrig = (trigX.length + trigZ.length) * 2;
  const imTrig = new THREE.InstancedMesh(trigGeo, blue, totalTrig);
  const imReg = new THREE.InstancedMesh(regGeo, blue, totalTrig);
  const imMut = new THREE.InstancedMesh(mutGeo, blue, totalTrig * 2);
  for (const im of [imTrig, imReg, imMut]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  const dum = new THREE.Object3D();
  let kt = 0, km = 0;
  for (const sx of trigX) {
    for (const sgn of [-1, 1]) {
      dum.position.set(sx, yFriezeMid, sgn * (faceZ + trigOut));
      dum.rotation.set(0, sgn > 0 ? 0 : Math.PI, 0);
      dum.scale.set(1, 1, 1);
      dum.updateMatrix();
      imTrig.setMatrixAt(kt, dum.matrix);
      dum.position.set(sx, yRegula, sgn * (faceZ + regOut));
      dum.updateMatrix();
      imReg.setMatrixAt(kt, dum.matrix);
      kt++;
      dum.position.set(sx, yMutule, sgn * (faceZ + mutMidOut));
      dum.rotation.set(sgn * 0.14, sgn > 0 ? 0 : Math.PI, 0);
      dum.updateMatrix();
      imMut.setMatrixAt(km++, dum.matrix);
    }
  }
  for (let i = 0; i < trigX.length - 1; i++) {
    const mx = (trigX[i] + trigX[i + 1]) * 0.5;
    for (const sgn of [-1, 1]) {
      dum.position.set(mx, yMutule, sgn * (faceZ + mutMidOut));
      dum.rotation.set(sgn * 0.14, sgn > 0 ? 0 : Math.PI, 0);
      dum.updateMatrix();
      imMut.setMatrixAt(km++, dum.matrix);
    }
  }
  for (const sz of trigZ) {
    for (const sgn of [-1, 1]) {
      dum.position.set(sgn * (faceX + trigOut), yFriezeMid, sz);
      dum.rotation.set(0, sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0);
      dum.scale.set(1, 1, 1);
      dum.updateMatrix();
      imTrig.setMatrixAt(kt, dum.matrix);
      dum.position.set(sgn * (faceX + regOut), yRegula, sz);
      dum.updateMatrix();
      imReg.setMatrixAt(kt, dum.matrix);
      kt++;
      dum.position.set(sgn * (faceX + mutMidOut), yMutule, sz);
      dum.rotation.set(0, sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, -sgn * 0.14);
      dum.updateMatrix();
      imMut.setMatrixAt(km++, dum.matrix);
    }
  }
  for (let i = 0; i < trigZ.length - 1; i++) {
    const mz = (trigZ[i] + trigZ[i + 1]) * 0.5;
    for (const sgn of [-1, 1]) {
      dum.position.set(sgn * (faceX + mutMidOut), yMutule, mz);
      dum.rotation.set(0, sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, -sgn * 0.14);
      dum.updateMatrix();
      imMut.setMatrixAt(km++, dum.matrix);
    }
  }
  imMut.count = km;
  imTrig.instanceMatrix.needsUpdate = true;
  imReg.instanceMatrix.needsUpdate = true;
  imMut.instanceMatrix.needsUpdate = true;
  group.add(imTrig, imReg, imMut);

  // 3. Weathered Ochre & Madder-Red Egg-and-Dart (Kyma) Crown Moulding Band along Geison Face (all 4 sides!)
  const yKyma = colH + hA + hF + hG * 0.78;
  const kymaH = Math.max(0.11, 0.085 * D);
  const kymaOut = ov + 0.022;
  addBox(group, (faceX + ov) * 2 + 0.06, kymaH, 0.036, 0, yKyma, faceZ + kymaOut, eggDart, false);
  addBox(group, (faceX + ov) * 2 + 0.06, kymaH, 0.036, 0, yKyma, -faceZ - kymaOut, eggDart, false);
  addBox(group, 0.036, kymaH, (faceZ + ov) * 2 + 0.06, faceX + kymaOut, yKyma, 0, eggDart, false);
  addBox(group, 0.036, kymaH, (faceZ + ov) * 2 + 0.06, -faceX - kymaOut, yKyma, 0, eggDart, false);

  // 4. Weathered Madder-Red Raking Sima Trim + Gilded Corner Akroteria on Front (+Z) & Rear (-Z) Pediments!
  {
    const pitchRad = (pitchDeg * Math.PI) / 180;
    const halfSpan = faceX + ov;
    const yPedBase = colH + hA + hF + hG;
    const pedRise = halfSpan * Math.tan(pitchRad);
    const rakeLen = Math.hypot(halfSpan + 0.12, pedRise);
    const hR = 0.32 * D;
    const simaH = 0.24 * D;
    const simaGeos = [];
    const cornerGiltGeos = [];
    for (const end of [-1, 1]) {
      const zSima = end * (faceZ + ov + 0.055);
      for (const side of [-1, 1]) {
        simaGeos.push(makeBoxGeo(
          rakeLen, simaH * 0.44, 0.05,
          side * halfSpan * 0.5,
          yPedBase + hR + pedRise * 0.5 + simaH * 0.52,
          zSima,
          0, 0, -side * pitchRad,
        ));
        // Weathered gilded corner palmette akroteria framing both gable eaves (pairs w/ central apex akroterion!)
        const acPair = makeAcroterionGeos(
          side * (halfSpan - 0.12),
          yPedBase + hR + simaH * 0.55,
          end * (faceZ + ov - 0.06),
          Math.max(0.85, D * 0.72),
          end < 0 ? Math.PI : 0,
        );
        if (acPair[1]) cornerGiltGeos.push(acPair[1]);
      }
    }
    const simaM = mergeToMesh(simaGeos, red, { castShadow: false, receiveShadow: true, name: 'doric:raking-sima-madder' });
    const cgM = mergeToMesh(cornerGiltGeos, gilt, { castShadow: false, receiveShadow: true, name: 'doric:corner-akroteria-gilt' });
    if (simaM) group.add(simaM);
    if (cgM) group.add(cgM);
  }

  // 5. Carved Parian Marble High-Relief Metope Plaques seated between every pair of triglyphs (w/ subtle faded madder backing!)
  const metSpanX = trigX.length > 1 ? Math.abs(trigX[1] - trigX[0]) - tw * 1.04 : 0.9;
  const metSpanZ = trigZ.length > 1 ? Math.abs(trigZ[1] - trigZ[0]) - tw * 1.04 : 0.9;
  const metW = Math.max(0.45, Math.min(metSpanX, metSpanZ) * 0.96);
  const metGeo = makeMetopeReliefGeo(metW, friezeH * 0.92);
  const metBackGeo = new THREE.BoxGeometry(metW * 0.96, friezeH * 0.86, 0.022);
  const metTotal = (Math.max(0, trigX.length - 1) + Math.max(0, trigZ.length - 1)) * 2;
  if (metTotal > 0) {
    const imMet = new THREE.InstancedMesh(metGeo, parianRelief, metTotal);
    const imMetBg = new THREE.InstancedMesh(metBackGeo, red, metTotal);
    for (const im of [imMet, imMetBg]) {
      im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
    }
    let mi = 0;
    for (let i = 0; i < trigX.length - 1; i++) {
      const mx = (trigX[i] + trigX[i + 1]) * 0.5;
      for (const sgn of [-1, 1]) {
        dum.position.set(mx, yFriezeMid, sgn * (faceZ + 0.008));
        dum.rotation.set(0, sgn > 0 ? 0 : Math.PI, 0);
        dum.scale.set(1, 1, 1);
        dum.updateMatrix();
        imMet.setMatrixAt(mi, dum.matrix);
        dum.position.set(mx, yFriezeMid, sgn * (faceZ - 0.006));
        dum.updateMatrix();
        imMetBg.setMatrixAt(mi, dum.matrix);
        mi++;
      }
    }
    for (let i = 0; i < trigZ.length - 1; i++) {
      const mz = (trigZ[i] + trigZ[i + 1]) * 0.5;
      for (const sgn of [-1, 1]) {
        dum.position.set(sgn * (faceX + 0.008), yFriezeMid, mz);
        dum.rotation.set(0, sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0);
        dum.scale.set(1, 1, 1);
        dum.updateMatrix();
        imMet.setMatrixAt(mi, dum.matrix);
        dum.position.set(sgn * (faceX - 0.006), yFriezeMid, mz);
        dum.updateMatrix();
        imMetBg.setMatrixAt(mi, dum.matrix);
        mi++;
      }
    }
    imMet.instanceMatrix.needsUpdate = true;
    imMet.computeBoundingSphere();
    imMetBg.instanceMatrix.needsUpdate = true;
    imMetBg.computeBoundingSphere();
    group.add(imMetBg, imMet);
  }

  // Carved Marble Lion-Head Rainwater Spouts (`simas`) along both long flank cornices (±X)!
  const simaScale = Math.max(0.75, Math.min(1.45, D * 0.72));
  const simaGeo = makeLionSimaSpoutGeo(simaScale);
  const ySima = colH + hA + hF + hG + 0.14 * D;
  const imSima = new THREE.InstancedMesh(simaGeo, parianRelief, trigZ.length * 2);
  imSima.castShadow = false; imSima.userData.castShadow = false;
  imSima.receiveShadow = true;
  let si = 0;
  for (const sz of trigZ) {
    for (const sgn of [-1, 1]) {
      dum.position.set(sgn * (faceX + ov * 0.92), ySima, sz);
      dum.rotation.set(0, sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0);
      dum.scale.set(1, 1, 1);
      dum.updateMatrix();
      imSima.setMatrixAt(si++, dum.matrix);
    }
  }
  imSima.instanceMatrix.needsUpdate = true;
  imSima.computeBoundingSphere();
  group.add(imSima);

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

  // Gilded bronze decorative column rings/bands encircling the fluted peristyle columns (ac_landmarks_01.jpg!)
  const colPositions = [];
  for (const sx of xs) {
    colPositions.push([sx, az], [sx, -az]);
  }
  for (let i = 1; i < zs.length - 1; i++) {
    colPositions.push([ax, zs[i]], [-ax, zs[i]]);
  }
  const bandHeights = [
    { frac: 0.34, rMul: 0.485 },
    { frac: 0.72, rMul: 0.435 },
  ];
  const ringGeo = new THREE.TorusGeometry(1.0, 0.075, 7, 20);
  ringGeo.rotateX(Math.PI * 0.5);
  const imRings = new THREE.InstancedMesh(ringGeo, gold, colPositions.length * bandHeights.length);
  imRings.castShadow = false; imRings.userData.castShadow = false; imRings.receiveShadow = true;
  let ri = 0;
  for (const [cx, cz] of colPositions) {
    for (const bh of bandHeights) {
      const r = D * bh.rMul;
      dum.position.set(cx, colH * bh.frac, cz);
      dum.rotation.set(0, 0, 0);
      dum.scale.set(r, 1.0, r);
      dum.updateMatrix();
      imRings.setMatrixAt(ri++, dum.matrix);
    }
  }
  imRings.instanceMatrix.needsUpdate = true;
  imRings.computeBoundingSphere();
  group.add(imRings);
}

/** Build a Classical Greek Stoa (stepped stylobate, Doric front colonnade, triglyph entablature, pedimented wings, gabled roof). */
function buildClassicalStoa({ name, enu, bearingDeg, W, D, colH = 5.4, wings = false, variant = 'pentelic', roofVariant = 'terracotta', wallTint = null }) {
  const wingExtra = wings ? Math.min(7.5, D * 0.82) : 0;
  const g = makeSiteGroup(name, enu, bearingDeg, 0.5, { W: W + 1.2, L: D + wingExtra + 1.2, clearY: 0.42 });
  const stone = wallTint ? marbleMaterial({ variant, tint: wallTint }) : marbleMaterial({ variant });
  const trimStone = marbleMaterial({ variant: 'weathered', tint: 0xcab89d });
  const roofMat = roofVariant === 'terracotta' ? monumentTiledRoofMaterial(0xc87d55) : marbleMaterial({ variant: roofVariant });
  const darkRoofMat = roofVariant === 'terracotta' ? monumentTiledRoofMaterial(0x8e4b2e) : marbleMaterial({ variant: 'weathered', tint: 0xb6a488 });
  const poly = getWeatheredPolychromy();
  const blue = poly.stoaBlue;
  const red = poly.stoaRed;
  const eggDart = poly.eggAndDart;
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();

  addFoundationPodium(g, W, D, 10.5, -0.7, marbleMaterial({ variant: 'poros' }));
  addSteppedCrepidoma(g, W, D, 0.30, 3, 0.32, 0.34, stone);
  // Round 40 [11]: Deeply shaded covered interior colonnade floor inlay behind the front column line
  // (drops interior colonnade pavement cleanly to ~35% of sunlit outer steps for dramatic AC-style portico shadow band!)
  const porticoFloorShadowMat = marbleMaterial({ variant: 'poros', tint: 0x5c5347, roughness: 0.92 });
  addBox(g, W - 0.90, 0.04, Math.max(1.2, D - 1.35), 0, 0.305, -0.18, porticoFloorShadowMat, false);
  // Carved stone access staircase(s) descending cleanly from the front colonnade edge (+Z) to actual terrain
  addGroundConnectingStaircase(g, {
    startX: 0, startY: -0.66, startZ: D * 0.5 + 1.15,
    dirX: 0, dirZ: 1, width: Math.min(7.2, Math.max(3.6, W * 0.16)),
    stepMat: stone, wallMat: marbleMaterial({ variant: 'poros' }),
    name: `${name}:front-stairs`,
  });
  if (W >= 55) {
    for (const sx of [-W * 0.30, W * 0.30]) {
      addGroundConnectingStaircase(g, {
        startX: sx, startY: -0.66, startZ: D * 0.5 + 1.15,
        dirX: 0, dirZ: 1, width: 4.8,
        stepMat: stone, wallMat: marbleMaterial({ variant: 'poros' }),
        name: `${name}:side-stairs`,
      });
    }
  }

  // Back wall (-Z) & side walls (-X, +X) with weathered warm ochre-buff ashlar & dark orthostate dado (NOT flat white!)
  const wallH = colH + 0.65;
  const backWallMat = marbleMaterial({ variant: 'poros', tint: 0xb9ab94, roughness: 0.88, vertexColors: true });
  const dadoMat = marbleMaterial({ variant: 'mossyAshlar', tint: 0x8b7e6b, roughness: 0.90 });
  const backWallGeo = tintGeoVerticalAO(makeBoxGeo(W, wallH, 0.65, 0, wallH / 2 + 0.3, -D / 2 + 0.32), 0.96, 0.93, 0.88, 0.68, 1.0, 0.64);
  const backWallM = mergeToMesh([backWallGeo], backWallMat, { castShadow: true, receiveShadow: true, keepVertexColors: true, name: `${name}:back-wall` });
  if (backWallM) g.add(backWallM);
  // Dark dressed limestone orthostate dado course + horizontal stringcourse moulding along interior back wall
  addBox(g, W - 0.6, 1.32, 0.14, 0, 0.3 + 0.66, -D / 2 + 0.68, dadoMat, false);
  addBox(g, W - 0.5, 0.14, 0.22, 0, 0.3 + 1.36, -D / 2 + 0.70, trimStone, false);
  // Subtle vertical interior bay pilasters dividing the stoa back wall rhythmically
  const nIntPil = Math.max(4, Math.round(W / 6.2));
  for (let i = 1; i < nIntPil; i++) {
    const px = -W / 2 + (i / nIntPil) * W;
    if (Math.abs(px) < 2.4) continue;
    addBox(g, 0.36, wallH - 0.4, 0.12, px, 0.3 + (wallH - 0.4) * 0.5, -D / 2 + 0.66, dadoMat, false);
  }
  addBox(g, 0.65, wallH, D, -W / 2 + 0.32, wallH / 2 + 0.3, 0, stone);
  addBox(g, 0.65, wallH, D, W / 2 - 0.32, wallH / 2 + 0.3, 0, stone);
  // 3D stepped orthostate plinth & horizontal drafted ashlar shadow-line courses along back & side walls
  addWallArchitecturalRelief(g, W, 0.65, wallH, 0.3, stone, trimStone, { orthostateH: 1.12, courseStep: 1.25, dentils: false, offsetZ: -D / 2 + 0.32 });
  addWallArchitecturalRelief(g, 0.65, D, wallH, 0.3, stone, trimStone, { orthostateH: 1.12, courseStep: 1.25, dentils: false, offsetX: -W / 2 + 0.32 });
  addWallArchitecturalRelief(g, 0.65, D, wallH, 0.3, stone, trimStone, { orthostateH: 1.12, courseStep: 1.25, dentils: false, offsetX: W / 2 - 0.32 });

  // Moulded exterior & corner anta pilasters with stepped bases & projecting capitals
  const pilSpecs = [];
  const nPil = Math.max(4, Math.round(W / 5.5));
  for (let i = 0; i <= nPil; i++) {
    const px = -W / 2 + 0.35 + (i / nPil) * (W - 0.7);
    pilSpecs.push({ x: px, z: -D / 2 - 0.04, w: 0.58, d: 0.30 });
  }
  for (const sx of [-1, 1]) {
    pilSpecs.push({ x: sx * (W / 2 - 0.35), z: D / 2 - 0.45, w: 0.78, d: 0.78 });
    pilSpecs.push({ x: sx * (W / 2 + 0.04), z: 0, w: 0.28, d: 0.56 });
  }
  addMouldedAntaPilasters(g, pilSpecs, wallH, 0.3, trimStone);

  // Recessed stone-mullioned clerestory gallery windows along the exterior back wall (-Z) on major winged stoas (articulates V1 Brauroneion!)
  if (wings && W >= 24) {
    for (let i = 0; i < nPil; i++) {
      const wx = -W / 2 + 0.35 + ((i + 0.5) / nPil) * (W - 0.7);
      if (Math.abs(wx) < 2.2) continue; // Keep center portal bay clear
      addMullionedWindow(g, 1.32, 1.52, wx, 0.3 + wallH * 0.62, -D / 2 - 0.02, Math.PI, trimStone, bronze);
    }
  }

  // Coffered wooden portico ceiling visible inside the stoa colonnade!
  addCofferedPorticoCeiling(g, W - 1.4, D - 1.2, colH + 0.28, wood, wood, { offsetZ: 0.15, step: 2.3 });

  // Front Doric colonnade (InstancedMesh) — sturdy Classical Doric proportions w/ authentic convex ENTASIS bulge!
  const colStone = variant === 'poros' && wings ? marbleMaterial({ variant: 'pentelic', tint: 0xd9cab0 }) : stone;
  const nCols = Math.max(4, Math.round(W / 2.85));
  const { geometry: colGeoRaw } = columnGeometry({ order: 'doric', height: colH, detail: 0.6 });
  const colGeo = colGeoRaw.clone();
  {
    // Apply heroic Classical Doric girth (+18% diameter) + genuine subtle convex entasis swelling peaking at 1/3 height!
    const pos = colGeo.attributes.position;
    for (let vi = 0; vi < pos.count; vi++) {
      const vx = pos.getX(vi), vy = pos.getY(vi), vz = pos.getZ(vi);
      const t = Math.max(0, Math.min(1, vy / Math.max(0.1, colH)));
      const entasis = (t > 0.04 && t < 0.88) ? (1.0 + 0.085 * Math.sin(Math.pow(t, 0.78) * Math.PI)) : 1.0;
      const girth = 1.18 * entasis;
      pos.setX(vi, vx * girth);
      pos.setZ(vi, vz * girth);
    }
    colGeo.computeVertexNormals();
  }
  const im = new THREE.InstancedMesh(colGeo, colStone, nCols);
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

  // Proper Doric Entablature: architrave, FLUSH weathered madder-red taenia + Egyptian-blue regulae & 3D guttae,
  // frieze with rhythmic grooved Egyptian-blue triglyphs, faded madder metope backing, mutules & egg-and-dart kyma!
  addBox(g, W + 0.2, 0.48, D + 0.1, 0, colH + 0.54, 0, stone);
  // Flush outside architrave (+D/2 + 0.05) — crisp weathered madder-red taenia!
  addBox(g, W + 0.32, 0.135, 0.09, 0, colH + 0.80, D / 2 + 0.070, red, false);
  addBox(g, W + 0.1, 0.54, D - 0.06, 0, colH + 1.08, 0, stone);
  const nTrig = Math.max(6, Math.round(W / 1.45));
  const trigGeo = mergeGeometries([
    makeBoxGeo(0.42, 0.50, 0.065, 0, 0, 0),
    makeBoxGeo(0.095, 0.46, 0.035, -0.135, -0.01, 0.036),
    makeBoxGeo(0.095, 0.46, 0.035,  0.000, -0.01, 0.036),
    makeBoxGeo(0.095, 0.46, 0.035,  0.135, -0.01, 0.036),
  ], false);
  // Regula bar + 6 carved 3D guttae pegs hanging cleanly underneath every triglyph!
  const regGeo = mergeGeometries([
    makeBoxGeo(0.44, 0.085, 0.075, 0, 0, 0),
    ...[-0.175, -0.105, -0.035, 0.035, 0.105, 0.175].map((gx) => makeBoxGeo(0.038, 0.060, 0.045, gx, -0.068, 0.012)),
  ], false);
  const mutGeo = new THREE.BoxGeometry(0.40, 0.075, 0.40);
  const trigIm = new THREE.InstancedMesh(trigGeo, blue, nTrig);
  const regIm = new THREE.InstancedMesh(regGeo, blue, nTrig);
  const mutIm = new THREE.InstancedMesh(mutGeo, blue, nTrig * 2 - 1);
  for (const im of [trigIm, regIm, mutIm]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  let mIdx = 0;
  for (let i = 0; i < nTrig; i++) {
    const tx = -W / 2 + 0.45 + (i / Math.max(1, nTrig - 1)) * (W - 0.9);
    dummy.position.set(tx, colH + 1.08, D / 2 + 0.012);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    trigIm.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, colH + 0.70, D / 2 + 0.076);
    dummy.updateMatrix();
    regIm.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, colH + 1.33, D / 2 + 0.24);
    dummy.rotation.set(0.12, 0, 0);
    dummy.updateMatrix();
    mutIm.setMatrixAt(mIdx++, dummy.matrix);
    if (i < nTrig - 1) {
      const mx = -W / 2 + 0.45 + ((i + 0.5) / Math.max(1, nTrig - 1)) * (W - 0.9);
      dummy.position.set(mx, colH + 1.33, D / 2 + 0.24);
      dummy.updateMatrix();
      mutIm.setMatrixAt(mIdx++, dummy.matrix);
    }
  }
  trigIm.instanceMatrix.needsUpdate = true;
  regIm.instanceMatrix.needsUpdate = true;
  mutIm.instanceMatrix.needsUpdate = true;
  g.add(trigIm, regIm, mutIm);
  // Overhanging geison cornice + weathered ochre/madder egg-and-dart kyma strip on front geison face
  addBox(g, W + 0.95, 0.28, D + 0.95, 0, colH + 1.48, 0, stone);
  addBox(g, W + 0.96, 0.13, 0.045, 0, colH + 1.46, D / 2 + 0.485, eggDart, false);

  // Carved Marble Metope Relief Plaques framed cleanly by high-contrast weathered madder-red metope grounds (`stoaRed`)!
  const lowerName = (name || '').toLowerCase();
  const isHeroStoa = lowerName.includes('zeus') || lowerName.includes('royal');
  if (isHeroStoa) {
    const parianMet = marbleMaterial({ variant: 'parian', tint: 0xe6dac5 });
    const metStep = (W - 0.9) / Math.max(1, nTrig - 1);
    const metW = Math.max(0.42, metStep - 0.44);
    // Compact carved ivory figure plaque centered on a full-size weathered madder-red metope field so red reads crisply at 60m!
    const metGeo = makeMetopeReliefGeo(metW * 0.56, 0.34);
    const metBgGeo = new THREE.BoxGeometry(metW * 1.02, 0.48, 0.040);
    const metIm = new THREE.InstancedMesh(metGeo, parianMet, Math.max(1, nTrig - 1));
    const metBgIm = new THREE.InstancedMesh(metBgGeo, red, Math.max(1, nTrig - 1));
    for (const imM of [metIm, metBgIm]) {
      imM.castShadow = false; imM.userData.castShadow = false; imM.receiveShadow = true;
    }
    for (let i = 0; i < nTrig - 1; i++) {
      const mx = -W / 2 + 0.45 + ((i + 0.5) / Math.max(1, nTrig - 1)) * (W - 0.9);
      dummy.position.set(mx, colH + 1.08, D / 2 + 0.018);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      metIm.setMatrixAt(i, dummy.matrix);
      dummy.position.set(mx, colH + 1.08, D / 2 + 0.002);
      dummy.updateMatrix();
      metBgIm.setMatrixAt(i, dummy.matrix);
    }
    metIm.instanceMatrix.needsUpdate = true;
    metBgIm.instanceMatrix.needsUpdate = true;
    g.add(metBgIm, metIm);

    const simaGeo = makeLionSimaSpoutGeo(0.76);
    const simaIm = new THREE.InstancedMesh(simaGeo, parianMet, nTrig);
    simaIm.castShadow = false; simaIm.userData.castShadow = false;
    simaIm.receiveShadow = true;
    for (let i = 0; i < nTrig; i++) {
      const sx = -W / 2 + 0.45 + (i / Math.max(1, nTrig - 1)) * (W - 0.9);
      dummy.position.set(sx, colH + 1.54, D / 2 + 0.46);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      simaIm.setMatrixAt(i, dummy.matrix);
    }
    simaIm.instanceMatrix.needsUpdate = true;
    g.add(simaIm);

    // Deep shadowed cornice bed-moulding fascia strip tucked directly underneath the overhanging geison & lion-head simas!
    const corniceShadowMat = marbleMaterial({ variant: 'limestone', tint: 0x5c5346, roughness: 0.92 });
    addBox(g, W + 0.72, 0.14, 0.22, 0, colH + 1.33, D / 2 + 0.34, corniceShadowMat, false);
  }

  // Stoa of Zeus Eleutherios / Painted Stoa (View 4): Authentic irregular groupings of painted wooden pinakes
  // (Pausanias 1.3.3 — Polygnotus/Euphranor wall paintings + patinated bronze shields, NOT robotic equal-spaced frames!)
  if (lowerName.includes('zeus')) {
    const patBrz = patinaBronzeMaterial();
    const backZ = -D / 2 + 0.72;
    const shieldRimGeo = new THREE.CylinderGeometry(0.44, 0.47, 0.06, 20);
    shieldRimGeo.rotateX(Math.PI * 0.5);
    const shieldBossGeo = new THREE.SphereGeometry(0.30, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45);
    shieldBossGeo.rotateX(Math.PI * 0.5);

    // Irregular classical groupings (triptych clusters, paired large & smaller narrative boards, varied heights!)
    const pinaxSpecs = [
      { x: -16.8, y: 2.82, w: 3.10, h: 2.15, matIdx: 0, shield: true },
      { x: -13.3, y: 2.68, w: 2.15, h: 1.78, matIdx: 1, shield: false },
      { x: -8.9,  y: 2.94, w: 3.45, h: 2.25, matIdx: 2, shield: true },
      { x: -5.2,  y: 2.62, w: 1.95, h: 1.65, matIdx: 0, shield: false },
      { x: 4.9,   y: 2.92, w: 3.25, h: 2.18, matIdx: 1, shield: true },
      { x: 8.1,   y: 2.70, w: 2.05, h: 1.72, matIdx: 2, shield: false },
      { x: 11.4,  y: 2.88, w: 2.85, h: 2.08, matIdx: 0, shield: true },
      { x: 15.8,  y: 2.76, w: 3.30, h: 2.12, matIdx: 1, shield: true },
    ];
    for (let i = 0; i < pinaxSpecs.length; i++) {
      const ps = pinaxSpecs[i];
      if (Math.abs(ps.x) > W * 0.46) continue;
      // Subtle weathered cedar mounting battens (authentic wooden panel boards, not modern gallery picture frames)
      const battenH = new THREE.Mesh(new THREE.BoxGeometry(ps.w + 0.14, 0.09, 0.07), wood);
      battenH.position.set(ps.x, ps.y + ps.h * 0.5 + 0.04, backZ - 0.01);
      battenH.castShadow = false; battenH.userData.castShadow = false;
      g.add(battenH);
      const battenBot = new THREE.Mesh(new THREE.BoxGeometry(ps.w + 0.14, 0.09, 0.07), wood);
      battenBot.position.set(ps.x, ps.y - ps.h * 0.5 - 0.04, backZ - 0.01);
      battenBot.castShadow = false; battenBot.userData.castShadow = false;
      g.add(battenBot);

      const pinax = new THREE.Mesh(new THREE.PlaneGeometry(ps.w, ps.h), makeStoaPinaxMaterial(ps.matIdx));
      pinax.position.set(ps.x, ps.y, backZ + 0.03);
      pinax.castShadow = false; pinax.userData.castShadow = false;
      g.add(pinax);

      // Captured patinated bronze hoplite shields hung asymmetrically above major panels (ZERO chrome-gold discs!)
      if (ps.shield) {
        const shGrp = new THREE.Group();
        shGrp.position.set(ps.x + (i % 2 === 0 ? -0.35 : 0.25), 4.48 + (i % 3) * 0.08, backZ + 0.04);
        const rim = new THREE.Mesh(shieldRimGeo, patBrz);
        rim.castShadow = false; rim.userData.castShadow = false;
        const boss = new THREE.Mesh(shieldBossGeo, bronze);
        boss.scale.set(1, 1, 0.36);
        boss.position.z = 0.015;
        boss.castShadow = false; boss.userData.castShadow = false;
        shGrp.add(rim, boss);
        g.add(shGrp);
      }
    }
  }

  // Overhanging pitched 3D corrugated terracotta roof at authentic Classical 14° pitch (no steep wall-like slope!)
  const ridgeH = Math.min(1.85, D * 0.14);
  add3DTiledRoof(g, W, D, colH + 1.62, ridgeH, roofMat, stone, {
    axis: 'X', overhang: 0.48, ribPitch: 0.76, antefixes: true, acroteria: true, darkRoofMat, timberMat: wood,
    polychrome: isHeroStoa,
  });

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
      addBox(wg, wingW - 0.85, 0.04, Math.max(1.2, wingD - 1.25), 0, 0.305, -0.15, porticoFloorShadowMat, false);
      // Outer flank wall of wing with stepped orthostate, drafted ashlar courses & moulded anta pilasters
      addBox(wg, 0.62, wallH, wingD, side * (wingW / 2 - 0.31), wallH / 2 + 0.3, 0, stone);
      addWallArchitecturalRelief(wg, 0.62, wingD, wallH, 0.3, stone, trimStone, {
        orthostateH: 1.10, courseStep: 1.25, dentils: false, offsetX: side * (wingW / 2 - 0.31),
      });
      const wPils = [];
      for (let p = 0; p <= 2; p++) {
        const pz = -wingD * 0.42 + (p / 2) * (wingD * 0.84);
        wPils.push({ x: side * (wingW / 2 + 0.05), z: pz, w: 0.28, d: 0.58 });
      }
      addMouldedAntaPilasters(wg, wPils, wallH, 0.3, trimStone);
      // Recessed stone-mullioned clerestory gallery windows on outer wing flank wall (articulates Brauroneion & Stoa of Zeus!)
      for (const wzOff of [-wingD * 0.21, wingD * 0.21]) {
        addMullionedWindow(wg, 1.18, 1.48, side * (wingW / 2 + 0.02), wallH * 0.62, wzOff, side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, trimStone, bronze);
      }
      // Coffered wooden ceiling inside projecting wing portico
      addCofferedPorticoCeiling(wg, wingW - 1.2, wingD - 1.0, colH + 0.28, wood, wood, { step: 2.0 });
      // Front 4-column Doric porch + inner return column
      for (let k = 0; k < 4; k++) {
        const cx = -wingW / 2 + 0.72 + (k / 3) * (wingW - 1.44);
        const cm = new THREE.Mesh(colGeo, colStone);
        cm.position.set(cx, 0.3, wingD / 2 - 0.62);
        cm.castShadow = true;
        cm.receiveShadow = true;
        wg.add(cm);
      }
      const innerCol = new THREE.Mesh(colGeo, colStone);
      innerCol.position.set(-side * (wingW / 2 - 0.72), 0.3, 0);
      innerCol.castShadow = true;
      wg.add(innerCol);

      // Moulded Doric entablature + FLUSH weathered Classical polychromy (madder taenia & metope ground, Egyptian-blue triglyphs/regulae/guttae/mutules, egg-and-dart!)
      addBox(wg, wingW + 0.2, 0.48, wingD + 0.2, 0, colH + 0.54, 0, stone);
      // Front & inner-return madder-red taenia flush outside wing architrave (`wingD/2 + 0.10`)
      addBox(wg, wingW + 0.30, 0.135, 0.09, 0, colH + 0.80, wingD / 2 + 0.118, red, false);
      addBox(wg, 0.09, 0.135, wingD + 0.28, -side * (wingW / 2 + 0.118), colH + 0.80, 0, red, false);
      addBox(wg, wingW + 0.12, 0.54, wingD + 0.12, 0, colH + 1.08, 0, stone);
      // Front & inner-return high-contrast weathered madder-red metope backing strips (`stoaRed`)
      addBox(wg, wingW - 0.16, 0.48, 0.04, 0, colH + 1.08, wingD / 2 + 0.072, red, false);
      addBox(wg, 0.04, 0.48, wingD - 0.16, -side * (wingW / 2 + 0.072), colH + 1.08, 0, red, false);
      // Front wing Egyptian-blue triglyphs, regulae, 3D guttae pegs & mutules (100% flush outside `wingD/2 + 0.06`!)
      const wTrigParts = [];
      for (let k = 0; k < 7; k++) {
        const tx = -wingW / 2 + 0.52 + (k / 6) * (wingW - 1.04);
        wTrigParts.push(
          makeBoxGeo(0.42, 0.50, 0.08, tx, colH + 1.08, wingD / 2 + 0.092),
          makeBoxGeo(0.44, 0.085, 0.08, tx, colH + 0.70, wingD / 2 + 0.124),
          makeBoxGeo(0.05, 0.055, 0.05, tx - 0.14, colH + 0.63, wingD / 2 + 0.132),
          makeBoxGeo(0.05, 0.055, 0.05, tx,        colH + 0.63, wingD / 2 + 0.132),
          makeBoxGeo(0.05, 0.055, 0.05, tx + 0.14, colH + 0.63, wingD / 2 + 0.132),
          makeBoxGeo(0.40, 0.07, 0.36, tx, colH + 1.33, wingD / 2 + 0.26, 0.12, 0, 0),
        );
      }
      // Inner courtyard-facing return triglyphs, regulae & guttae on wing
      for (let k = 0; k < 5; k++) {
        const tz = -wingD / 2 + 0.65 + (k / 4) * (wingD - 1.30);
        wTrigParts.push(
          makeBoxGeo(0.08, 0.50, 0.42, -side * (wingW / 2 + 0.092), colH + 1.08, tz),
          makeBoxGeo(0.08, 0.085, 0.44, -side * (wingW / 2 + 0.124), colH + 0.70, tz),
          makeBoxGeo(0.05, 0.055, 0.05, -side * (wingW / 2 + 0.132), colH + 0.63, tz - 0.13),
          makeBoxGeo(0.05, 0.055, 0.05, -side * (wingW / 2 + 0.132), colH + 0.63, tz + 0.13),
        );
      }
      const wTrigMesh = mergeToMesh(wTrigParts, blue, { castShadow: false, receiveShadow: true, name: `${name}:wing-polychromy-blue` });
      if (wTrigMesh) wg.add(wTrigMesh);
      addBox(wg, wingW + 0.90, 0.28, wingD + 0.90, 0, colH + 1.48, 0, stone);
      // Weathered ochre & madder-red egg-and-dart kyma along front & inner-return geison crown
      addBox(wg, wingW + 0.92, 0.13, 0.045, 0, colH + 1.46, wingD / 2 + 0.465, eggDart, false);
      addBox(wg, 0.045, 0.13, wingD + 0.92, -side * (wingW / 2 + 0.465), colH + 1.46, 0, eggDart, false);

      // Real 3D corrugated tiled pedimented roof on wing — flush eave, faded Egyptian-blue pediment, madder sima & gilded akroteria!
      add3DTiledRoof(wg, wingW, wingD, colH + 1.62, Math.min(1.30, wingW * 0.135), roofMat, stone, {
        axis: 'Z', overhang: 0.42, ribPitch: 0.76, antefixes: true, acroteria: true, darkRoofMat, timberMat: wood,
        polychrome: isHeroStoa,
      });
      g.add(wg);
    }
  }
  return g;
}

/** Build the Erechtheion (406 BCE, newly completed!) with SDF-sculpted Caryatids, Eleusinian frieze w/ relief figures & Ionic porches. */
function buildErechtheion() {
  const spec = MONUMENTS_406BCE.erechtheion;
  const g = makeSiteGroup('Erechtheion', spec.enu, spec.bearingDeg, 0.5, { W: spec.W + 5.0, L: spec.L + 2.0, clearY: 0.42 });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xe4d4b6 });
  const eleusinian = marbleMaterial({ variant: 'eleusinian' });
  const parian = marbleMaterial({ variant: 'parian', tint: 0xede1c8 });
  const roofMat = marbleMaterial({ variant: 'weathered', tint: 0xd4c4a8 });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const W = spec.W, L = spec.L, H = spec.colH;
  const erPoros = marbleMaterial({ variant: 'poros' });
  addFoundationPodium(g, W + 4, L + 4, 14.5, -0.85, erPoros);
  addSteppedCrepidoma(g, W + 0.4, L + 0.4, 0.0, 3, 0.28, 0.36, pentelic);
  addGroundConnectingStaircase(g, {
    startX: 0, startY: -0.84, startZ: L * 0.5 + 1.5,
    dirX: 0, dirZ: 1, width: 4.8,
    stepMat: pentelic, wallMat: erPoros,
    name: 'Erechtheion:east-stairs',
  });

  // Main cella body: authentic Erechtheion Ionic South Wall with Attic-Ionic toichobate base moulding,
  // tall orthostates, 9 crisp ~0.50m isodomic Pentelic ashlar courses with 4.5mm staggered reveals,
  // and the famous moulded epikranitis crowning band with a 3D carved lotus-and-palmette anthemion frieze!
  const cellaW = W - 1.2;
  const cellaL = L - 4.8;
  const cellaShadowCore = marbleMaterial({ variant: 'poros', tint: 0x8c7d66, roughness: 0.90 });
  addBox(g, cellaW, H, cellaL, 0, H / 2, -1.4, cellaShadowCore);

  // Round 42 [09 Erechtheion Classical Hairline Anathyrosis Ashlar Relief]:
  // Authentic 5th-century Pentelic marble masonry facing -X:
  //   - Refined hairline 3mm recessed joints over warm mid-tan stone core (0x8c7d66 — ZERO black outlines!)
  //   - Delicate 1.4cm drafted margin + subtle 6mm proud chamfered Pentelic block face with real bevel normals
  //     that gently catch 16.2h raking sunlight without pillowy "chocolate-bar" shadows!
  const pushDraftedAshlarXNeg = (arr, faceXPos, yBot, h, zBot, lenZ, {
    r, gr, b,
    jointGap = 0.003,
    margin = 0.014,
    bossOut = 0.006,
    chamfer = 0.007,
    aoBot = 0.91,
    aoTop = 0.99,
  }) => {
    const bh = Math.max(0.06, h - jointGap);
    const bl = Math.max(0.06, lenZ - jointGap);
    const cy = yBot + h * 0.5;
    const cz = zBot + lenZ * 0.5;
    const marginX = faceXPos - 0.040; // Recessed drafted-margin plane

    // 1. Hairline drafted-margin base slab (subtle 0.92x warm Pentelic tone — ZERO dark outline!)
    arr.push(tintGeoVerticalAO(
      makeBoxGeo(0.082, bh, bl, faceXPos - 0.001, cy, cz),
      r * 0.92, gr * 0.91, b * 0.89,
      aoBot * 0.95, 0.99, aoTop * 0.96
    ));

    // 2. Subtle proud dressed Pentelic face with delicate 7mm stone arris bevels
    const mY = Math.min(margin, bh * 0.14);
    const mZ = Math.min(margin, bl * 0.14);
    const chY = Math.min(chamfer, (bh - 2 * mY) * 0.18);
    const chZ = Math.min(chamfer, (bl - 2 * mZ) * 0.18);
    const y0 = cy - bh * 0.5 + mY;
    const y1 = cy + bh * 0.5 - mY;
    const z0 = cz - bl * 0.5 + mZ;
    const z1 = cz + bl * 0.5 - mZ;
    const yi0 = y0 + chY;
    const yi1 = y1 - chY;
    const zi0 = z0 + chZ;
    const zi1 = z1 - chZ;
    if (yi1 <= yi0 + 0.01 || zi1 <= zi0 + 0.01) return;

    const xBase = marginX;
    const xBoss = marginX - bossOut;
    const pos = [], nor = [], uvs = [], cols = [];

    const pushQuad = (p0, p1, p2, p3, nx, ny, nz, c0, c1, c2, c3) => {
      const e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e1z = p1[2] - p0[2];
      const e2x = p2[0] - p0[0], e2y = p2[1] - p0[1], e2z = p2[2] - p0[2];
      const cxN = e1y * e2z - e1z * e2y;
      const cyN = e1z * e2x - e1x * e2z;
      const czN = e1x * e2y - e1y * e2x;
      const flip = (cxN * nx + cyN * ny + czN * nz) < 0;
      const verts = flip ? [p0, p3, p2, p0, p2, p1] : [p0, p1, p2, p0, p2, p3];
      const vCols = flip ? [c0, c3, c2, c0, c2, c1] : [c0, c1, c2, c0, c2, c3];
      for (let i = 0; i < 6; i++) {
        const vp = verts[i];
        const vc = vCols[i];
        pos.push(vp[0], vp[1], vp[2]);
        nor.push(nx, ny, nz);
        uvs.push(vp[2] * 0.5, vp[1] * 0.5);
        cols.push(vc[0], vc[1], vc[2]);
      }
    };

    const cBot = [r * aoBot, gr * aoBot, b * aoBot];
    const cTop = [r * aoTop, gr * aoTop, b * aoTop];
    const cBevelTop = [Math.min(1.0, r * 1.04), Math.min(1.0, gr * 1.03), Math.min(1.0, b * 1.01)];
    const cBevelBot = [r * 0.85, gr * 0.84, b * 0.81];
    const cBevelSun = [Math.min(1.0, r * 1.02), Math.min(1.0, gr * 1.01), Math.min(1.0, b * 0.99)];
    const cBevelShd = [r * 0.89, gr * 0.88, b * 0.85];
    const invS2 = 0.70710678;

    pushQuad([xBoss, yi0, zi0], [xBoss, yi0, zi1], [xBoss, yi1, zi1], [xBoss, yi1, zi0], -1, 0, 0, cBot, cBot, cTop, cTop);
    pushQuad([xBoss, yi1, zi0], [xBoss, yi1, zi1], [xBase, y1, z1], [xBase, y1, z0], -invS2, invS2, 0, cBevelTop, cBevelTop, cBevelTop, cBevelTop);
    pushQuad([xBase, y0, z0], [xBase, y0, z1], [xBoss, yi0, zi1], [xBoss, yi0, zi0], -invS2, -invS2, 0, cBevelBot, cBevelBot, cBevelBot, cBevelBot);
    pushQuad([xBase, y0, z0], [xBoss, yi0, zi0], [xBoss, yi1, zi0], [xBase, y1, z0], -invS2, 0, -invS2, cBevelSun, cBevelSun, cBevelSun, cBevelSun);
    pushQuad([xBoss, yi0, zi1], [xBase, y0, z1], [xBase, y1, z1], [xBoss, yi1, zi1], -invS2, 0, invS2, cBevelShd, cBevelShd, cBevelShd, cBevelShd);

    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    bg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    bg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    arr.push(bg);
  };

  {
    const erRnd = mulberry32(4060909);
    const ashlarMat = marbleMaterial({ variant: 'pentelic', tint: 0xe8d9bc, roughness: 0.72, vertexColors: true });
    const trimMat = marbleMaterial({ variant: 'pentelic', tint: 0xdac8aa, roughness: 0.76, vertexColors: true });
    const ashGeos = [];
    const crownGeos = [];
    const zStartWall = -1.4 - cellaL * 0.5 + 0.04;
    const zEndWall = -1.4 + cellaL * 0.5 - 0.04;
    const wallSpanZ = zEndWall - zStartWall;
    const wallMidZ = (zStartWall + zEndWall) * 0.5;
    const faceX = -cellaW * 0.5;

    // 1. Attic-Ionic moulded toichobate base (lower torus + recessed scotia + upper torus, y = 0.00..0.30m)
    crownGeos.push(tintGeoVerticalAO(makeBoxGeo(0.16, 0.12, wallSpanZ, faceX - 0.078, 0.06, wallMidZ), 0.96, 0.95, 0.91, 0.84, 1.0, 0.98));
    crownGeos.push(tintGeoVerticalAO(makeBoxGeo(0.10, 0.09, wallSpanZ, faceX - 0.044, 0.165, wallMidZ), 0.82, 0.80, 0.76, 0.82, 0.94, 0.82));
    crownGeos.push(tintGeoVerticalAO(makeBoxGeo(0.14, 0.09, wallSpanZ, faceX - 0.068, 0.255, wallMidZ), 0.99, 0.97, 0.93, 0.88, 1.0, 0.98));

    // 2. Tall monolithic Pentelic orthostate course (y = 0.30..1.38m, 1.08m tall, refined 3mm hairline joints & 1.6cm drafted border!)
    {
      const ch = 1.08;
      let zCur = zStartWall;
      while (zCur < zEndWall - 0.01) {
        const rem = zEndWall - zCur;
        const bLen = rem < 1.75 ? rem : Math.min(rem, 1.55 + erRnd() * 0.45);
        const [r, gr, b] = jitterColorRgb(erRnd, 0.075, 2);
        const bossOut = 0.0065 + (erRnd() - 0.5) * 0.0025;
        pushDraftedAshlarXNeg(ashGeos, faceX, 0.30, ch, zCur, bLen, {
          r: r * 0.97, gr: gr * 0.96, b: b * 0.93,
          jointGap: 0.003, margin: 0.016, bossOut, chamfer: 0.007,
          aoBot: 0.90, aoTop: 0.98,
        });
        zCur += bLen;
      }
      // Crisp projecting orthostate crowning cornice fillet (y = 1.38..1.44m)
      crownGeos.push(tintGeoVerticalAO(makeBoxGeo(0.14, 0.06, wallSpanZ, faceX - 0.068, 1.41, wallMidZ), 1.0, 0.98, 0.95, 0.84, 1.0, 0.99));
    }

    // 3. Nine isodomic Pentelic ashlar courses (~0.495m each, y = 1.44..5.90m, running-bond stagger,
    //    Classical hairline 2.5mm joints + subtle 5-6mm drafted arris relief & warm Pentelic mineral variation!)
    const isoCourses = 9;
    const isoH = (5.90 - 1.44) / isoCourses;
    for (let ci = 0; ci < isoCourses; ci++) {
      const yBot = 1.44 + ci * isoH;
      const stagger = (ci % 2) * 0.64;
      const courseTint = ci % 3 === 0 ? 0.95 : ci % 3 === 1 ? 1.01 : 0.98;
      let zCur = zStartWall;
      let firstBlock = true;
      while (zCur < zEndWall - 0.01) {
        const rem = zEndWall - zCur;
        const targetLen = firstBlock && stagger > 0 ? stagger : (1.16 + erRnd() * 0.22);
        firstBlock = false;
        const bLen = rem < 0.72 ? rem : Math.min(rem, targetLen);
        const [r, gr, b] = jitterColorRgb(erRnd, 0.082, 2);
        const yFrac = (yBot + isoH * 0.5) / H;
        const warmLift = (0.95 + (1.0 - yFrac) * 0.05) * courseTint;
        const bossOut = 0.0055 + (erRnd() - 0.5) * 0.0028;
        pushDraftedAshlarXNeg(ashGeos, faceX, yBot, isoH, zCur, bLen, {
          r: r * warmLift, gr: gr * warmLift * 0.985, b: b * warmLift * 0.955,
          jointGap: 0.0028, margin: 0.013, bossOut, chamfer: 0.006,
          aoBot: 0.90, aoTop: 0.98,
        });
        zCur += bLen;
      }
    }

    // 4. Famous Erechtheion Epikranitis Crowning Band + 3D Carved Anthemion (Lotus & Palmette) Frieze (y = 5.90..6.58m!)
    //    - Lower astragal bead-and-reel fillet (y = 5.90..5.96m)
    crownGeos.push(tintGeoVerticalAO(makeBoxGeo(0.12, 0.06, wallSpanZ, faceX - 0.058, 5.93, wallMidZ), 0.99, 0.97, 0.93, 0.86, 1.0, 0.96));
    for (let bz = zStartWall + 0.14; bz < zEndWall - 0.14; bz += 0.18) {
      crownGeos.push(tintGeo(makeBoxGeo(0.032, 0.038, 0.095, faceX - 0.118, 5.93, bz), 1.02, 0.99, 0.94));
    }
    //    - Warm recessed frieze bed (y = 5.96..6.36m, 0.40m tall)
    crownGeos.push(tintGeoVerticalAO(makeBoxGeo(0.085, 0.40, wallSpanZ, faceX - 0.040, 6.16, wallMidZ), 0.90, 0.87, 0.82, 0.88, 0.98, 0.86));
    //    - Repeating 3D carved alternating Palmette & Lotus-Bud anthemion motifs every 0.44m along the South wall
    //      (Aged Pentelic ivory tone with organic weathered stone mottling — NEVER crisp white stickers!)
    let motifIdx = 0;
    for (let mz = zStartWall + 0.24; mz < zEndWall - 0.24; mz += 0.44) {
      const mY = 6.16;
      const mX = faceX - 0.095;
      const mv = 0.87 + erRnd() * 0.10; // per-motif aged ivory mottling
      if (motifIdx % 2 === 0) {
        // Fan Palmette: central upright frond + two pairs of splayed curved petals + twin base volutes
        crownGeos.push(tintGeo(makeBoxGeo(0.036, 0.26, 0.044, mX, mY + 0.02, mz), 0.95 * mv, 0.92 * mv, 0.85 * mv));
        for (const sgn of [-1, 1]) {
          const p1 = makeBoxGeo(0.030, 0.21, 0.036, 0, 0, 0);
          p1.rotateX(sgn * 0.28);
          p1.translate(mX + 0.002, mY + 0.00, mz + sgn * 0.056);
          crownGeos.push(tintGeo(p1, 0.93 * mv, 0.90 * mv, 0.83 * mv));

          const p2 = makeBoxGeo(0.026, 0.15, 0.032, 0, 0, 0);
          p2.rotateX(sgn * 0.56);
          p2.translate(mX + 0.004, mY - 0.03, mz + sgn * 0.105);
          crownGeos.push(tintGeo(p2, 0.90 * mv, 0.87 * mv, 0.80 * mv));

          // Volute spiral scroll at base
          crownGeos.push(tintGeo(makeBoxGeo(0.032, 0.052, 0.058, mX + 0.002, mY - 0.125, mz + sgn * 0.055), 0.91 * mv, 0.88 * mv, 0.81 * mv));
        }
      } else {
        // Carved Lotus Flower: tall central bud + flaring curved sepals + chalice calyx + linking tendril bar
        crownGeos.push(tintGeo(makeBoxGeo(0.034, 0.24, 0.046, mX, mY + 0.015, mz), 0.94 * mv, 0.91 * mv, 0.84 * mv));
        crownGeos.push(tintGeo(makeBoxGeo(0.032, 0.075, 0.115, mX + 0.002, mY - 0.095, mz), 0.89 * mv, 0.86 * mv, 0.79 * mv));
        for (const sgn of [-1, 1]) {
          const sep = makeBoxGeo(0.028, 0.20, 0.034, 0, 0, 0);
          sep.rotateX(-sgn * 0.34);
          sep.translate(mX + 0.003, mY + 0.01, mz + sgn * 0.072);
          crownGeos.push(tintGeo(sep, 0.92 * mv, 0.89 * mv, 0.82 * mv));
        }
      }
      // Subtle horizontal scroll-link fillet connecting adjacent palmettes & lotuses
      crownGeos.push(tintGeo(makeBoxGeo(0.024, 0.026, 0.18, mX + 0.006, mY - 0.145, mz + 0.22), 0.88 * mv, 0.85 * mv, 0.78 * mv));
      motifIdx++;
    }
    //    - Overhanging egg-and-dart ovolo + cyma reversa crown moulding (y = 6.36..6.58m)
    crownGeos.push(tintGeoVerticalAO(makeBoxGeo(0.16, 0.11, wallSpanZ, faceX - 0.082, 6.415, wallMidZ), 0.96, 0.93, 0.88, 0.84, 1.0, 0.96));
    for (let oz = zStartWall + 0.15; oz < zEndWall - 0.15; oz += 0.22) {
      crownGeos.push(tintGeo(makeBoxGeo(0.034, 0.075, 0.105, faceX - 0.165, 6.415, oz), 0.96, 0.93, 0.87));
    }
    crownGeos.push(tintGeoVerticalAO(makeBoxGeo(0.22, 0.11, wallSpanZ, faceX - 0.112, 6.525, wallMidZ), 0.96, 0.93, 0.88, 0.86, 1.0, 0.96));

    const erWall = mergeToMesh(ashGeos, ashlarMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'erechtheion:south-ashlar' });
    if (erWall) g.add(erWall);
    const erCrown = mergeToMesh(crownGeos, trimMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'erechtheion:south-anthemion-crown' });
    if (erCrown) g.add(erCrown);

    // Round 36 [09 Erechtheion Ionic Polychromy]: Heavily weathered, sun-bleached & abraded dull slate-blue anthemion
    // ground (~42% pigment flaked to bare aged marble!) + subtle weathered egg-and-dart kyma along overhanging ovolo!
    const erPoly = getWeatheredPolychromy();
    addBox(g, 0.016, 0.36, wallSpanZ - 0.04, faceX - 0.082, 6.16, wallMidZ, erPoly.anthemionFadedBlue, false);
    addBox(g, 0.018, 0.095, wallSpanZ - 0.02, faceX - 0.168, 6.415, wallMidZ, erPoly.eggAndDart, false);

    // Subtle feathered rainwater weathering streaks (<= 16% opacity, below anthemion band — zero harsh dark stripes!)
    const streakCanvas = document.createElement('canvas');
    streakCanvas.width = 64; streakCanvas.height = 256;
    const sCtx = streakCanvas.getContext('2d');
    const sGrad = sCtx.createLinearGradient(0, 0, 0, 256);
    sGrad.addColorStop(0.0, 'rgba(74, 62, 46, 0.16)');
    sGrad.addColorStop(0.32, 'rgba(84, 70, 52, 0.10)');
    sGrad.addColorStop(0.72, 'rgba(94, 78, 58, 0.04)');
    sGrad.addColorStop(1.0, 'rgba(94, 78, 58, 0.0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 64, 256);
    sCtx.globalCompositeOperation = 'destination-in';
    const hGrad = sCtx.createLinearGradient(0, 0, 64, 0);
    hGrad.addColorStop(0.0, 'rgba(0,0,0,0)');
    hGrad.addColorStop(0.28, 'rgba(0,0,0,1)');
    hGrad.addColorStop(0.72, 'rgba(0,0,0,1)');
    hGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
    sCtx.fillStyle = hGrad;
    sCtx.fillRect(0, 0, 64, 256);
    const streakTex = new THREE.CanvasTexture(streakCanvas);
    streakTex.colorSpace = THREE.SRGBColorSpace;
    const streakMat = new THREE.MeshStandardNodeMaterial({
      map: streakTex,
      transparent: true,
      depthWrite: false,
      roughness: 0.94,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const streakGeos = [];
    for (let si = 0; si < 12; si++) {
      const sz = zStartWall + 0.8 + (si / 11) * (wallSpanZ - 1.6) + (erRnd() - 0.5) * 0.45;
      const sh = 1.25 + erRnd() * 1.45;
      const sw = 0.28 + erRnd() * 0.36;
      const pg = new THREE.PlaneGeometry(sw, sh);
      pg.rotateY(-Math.PI * 0.5);
      pg.translate(faceX - 0.088, 5.88 - sh * 0.5, sz);
      streakGeos.push(pg);
    }
    const erStreaks = mergeToMesh(streakGeos, streakMat, { castShadow: false, receiveShadow: true, name: 'erechtheion:south-rain-streaks' });
    if (erStreaks) g.add(erStreaks);

    // Individual fitted weathered Pentelic paving slabs on the South Erechtheion terrace apron (replaces flat grey slab in 09!)
    const floorGeos = [];
    const floorMat = marbleMaterial({ variant: 'poros', tint: 0xcab99d, roughness: 0.85, vertexColors: true });
    for (let ix = 0; ix < 4; ix++) {
      let zf = -L * 0.5 - 0.4;
      while (zf < L * 0.5 + 0.6) {
        const sL = 1.15 + erRnd() * 0.85;
        const sW = 1.12;
        const xf = -W * 0.5 - 1.35 - ix * 1.15;
        const [fr, fg, fb] = jitterColorRgb(erRnd, 0.08, 2);
        floorGeos.push(tintGeo(
          makeBoxGeo(sW - 0.020, 0.14, sL - 0.020, xf, -0.78 + (erRnd() - 0.5) * 0.014, zf + sL * 0.5),
          fr, fg, fb
        ));
        zf += sL + 0.020;
      }
    }
    const erFloor = mergeToMesh(floorGeos, floorMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'erechtheion:south-paved-apron' });
    if (erFloor) g.add(erFloor);
  }
  const erPils = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      erPils.push({ x: sx * (cellaW * 0.5 - 0.12), z: -1.4 + sz * (cellaL * 0.5 - 0.12), w: 0.68, d: 0.68 });
    }
  }
  addMouldedAntaPilasters(g, erPils, H, 0.0, pentelic);

  // Iconic Engaged Ionic West Wall (4 engaged half-columns + recessed stone-mullioned clerestory windows overlooking Pandroseion!)
  const { geometry: westCol } = columnGeometry({ order: 'ionic', height: H * 0.56, detail: 0.6 });
  addBox(g, cellaW + 0.20, 0.30, 0.44, 0, H * 0.42, -1.4 - cellaL * 0.5, pentelic);
  for (let i = 0; i < 4; i++) {
    const wx = -cellaW * 0.36 + (i / 3) * (cellaW * 0.72);
    const ec = new THREE.Mesh(westCol, pentelic);
    ec.position.set(wx, H * 0.44, -1.4 - cellaL * 0.5 - 0.06);
    ec.castShadow = true;
    g.add(ec);
  }
  for (let i = 0; i < 3; i++) {
    const wx = -cellaW * 0.24 + i * (cellaW * 0.24);
    addMullionedWindow(g, 1.02, 1.72, wx, H * 0.66, -1.4 - cellaL * 0.5 - 0.02, Math.PI, pentelic, bronze);
  }

  // Full Ionic Entablature: 3-fascia architrave + DARK BLUE-BLACK ELEUSINIAN FRIEZE + dentils + overhanging corona cornice
  addBox(g, W - 0.55, 0.18, L - 0.35, 0, H + 0.09, 0, pentelic);
  addBox(g, W - 0.42, 0.20, L - 0.22, 0, H + 0.28, 0, pentelic);
  addBox(g, W - 0.28, 0.18, L - 0.08, 0, H + 0.47, 0, pentelic);
  // Iconic dark Eleusinian limestone frieze course framed by subtle weathered madder-red & egg-and-dart Ionic trim!
  const erEntPoly = getWeatheredPolychromy();
  addBox(g, W - 0.34, 0.07, L - 0.14, 0, H + 0.56, 0, pentelic);
  addBox(g, 0.026, 0.055, L - 0.10, -(W - 0.32) * 0.5 - 0.01, H + 0.56, 0, erEntPoly.madderRed, false);
  addBox(g, W - 0.48, 0.58, L - 0.32, 0, H + 0.89, 0, eleusinian);
  // Continuous warm-Pentelic crowning taenia + weathered ochre/madder egg-and-dart kyma + closely spaced Ionic dentils
  addBox(g, W - 0.18, 0.09, L - 0.02, 0, H + 1.21, 0, pentelic);
  addBox(g, 0.026, 0.085, L + 0.02, -(W - 0.16) * 0.5 - 0.01, H + 1.21, 0, erEntPoly.eggAndDart, false);
  {
    const dentilGeos = [];
    // South & North long faces (local x = ±(W*0.5 - 0.02), z along L)
    for (let dz = -L * 0.48; dz <= L * 0.48; dz += 0.24) {
      for (const sgn of [-1, 1]) {
        dentilGeos.push(makeBoxGeo(0.14, 0.13, 0.13, sgn * (W * 0.5 - 0.02), H + 1.31, dz));
      }
    }
    // East & West faces (local z = ±(L*0.5 + 0.04), x along W)
    for (let dx = -W * 0.46; dx <= W * 0.46; dx += 0.24) {
      for (const sgn of [-1, 1]) {
        dentilGeos.push(makeBoxGeo(0.13, 0.13, 0.14, dx, H + 1.31, sgn * (L * 0.5 + 0.04)));
      }
    }
    const dentilMesh = mergeToMesh(dentilGeos, pentelic, { castShadow: false, receiveShadow: true, name: 'erechtheion:main-ionic-dentils' });
    if (dentilMesh) g.add(dentilMesh);
  }
  // Overhanging Ionic corona cornice seating the dentils cleanly from above
  addBox(g, W + 0.68, 0.28, L + 0.80, 0, H + 1.49, 0, pentelic);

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

  // Monumental North Ionic Porch (local +X = true NORTH cliff side at bearing 85.8°! Tall 7.6m columns + carved North Portal!)
  const { geometry: northCol } = columnGeometry({ order: 'ionic', height: H + 1.1, detail: 0.55 });
  const nx = W / 2 + 3.6;
  const npGrp = new THREE.Group();
  npGrp.position.set(nx - 1.2, -0.4, -5.2);
  addSteppedCrepidoma(npGrp, 5.4, 8.8, 0.0, 3, 0.30, 0.34, pentelic);
  addFoundationPodium(npGrp, 6.2, 9.6, 14.5, -0.9, erPoros);
  g.add(npGrp);
  const northPos = [
    [nx, -8.8], [nx, -6.4], [nx, -4.0], [nx, -1.6],
    [nx - 2.2, -8.8], [nx - 2.2, -1.6],
  ];
  for (const [px, pz] of northPos) {
    const c = new THREE.Mesh(northCol, pentelic);
    c.position.set(px, -0.4, pz);
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
  }
  // North Porch Ionic entablature + Eleusinian frieze + 3D ribbed Parian marble roof
  const marbleRoofRibMat = marbleMaterial({ variant: 'weathered', tint: 0xb5a387 });
  addBox(g, 5.4, 0.42, 9.0, nx - 1.2, H + 0.90, -5.2, pentelic);
  addBox(g, 5.3, 0.60, 8.9, nx - 1.2, H + 1.40, -5.2, eleusinian);
  addBox(g, 6.0, 0.34, 9.6, nx - 1.2, H + 1.85, -5.2, pentelic);
  const npRoof = add3DTiledRoof(g, 5.6, 9.2, H + 2.02, 1.25, roofMat, pentelic, {
    axis: 'X', overhang: 0.42, antefixes: true, acroteria: true, darkRoofMat: marbleRoofRibMat, timberMat: wood,
    polychrome: true,
  });
  npRoof.position.set(nx - 1.2, H + 2.02, -5.2);
  // Famous monumental carved North Doorway of the Erechtheion
  addRecessedPortal(g, 2.3, 4.6, cellaW * 0.5 + 0.02, -0.2, -5.2, Math.PI * 0.5, pentelic, wood, bronze);

  // South Porch of the Maidens (local -X = true SOUTH overlooking the Parthenon! Proper 6-korai porch:
  // 4 across South front + 2 flanking behind clearly visible, stepped moulded parapet, full Ionic entablature
  // with crisp carved dentils & disc-rosettes resting on their poloi, and a genuine deep COFFERED ceiling!)
  const sx = -W / 2 - 2.05;
  const czMid = -4.2;
  const porchW = 4.35;
  const porchL = 5.95;
  // Deep solid poros sub-foundation below terrace floor (y <= -0.82m) + warm dressed Pentelic marble euthynteria base course (y = -0.82..0.00m)
  // (Eliminates the cool blue-grey poros masonry strip at the bottom-left foreground of 09_erechtheion_caryatids!)
  addBox(g, porchW + 0.55, 9.2, porchL + 0.55, sx, -5.42, czMid, erPoros, false);
  const porchEuthMat = marbleMaterial({ variant: 'weathered', tint: 0xd8c6a6, roughness: 0.78 });
  addBox(g, porchW + 0.52, 0.84, porchL + 0.52, sx, -0.42, czMid, porchEuthMat, false);
  // Moulded base krepis + cyma foot-moulding
  addBox(g, porchW + 0.25, 0.30, porchL + 0.25, sx, 0.15, czMid, pentelic);
  addBox(g, porchW + 0.05, 0.18, porchL + 0.05, sx, 0.39, czMid, parian);
  // Parapet core (warm Pentelic marble, zero dark corner bleed!) + refined hairline drafted-margin orthostate parapet blocks
  // sealed 100% edge-to-edge across the full parapet length (eliminates the right-corner vertical gap in 09!)
  addBox(g, porchW - 0.30, 1.56, porchL - 0.30, sx, 1.26, czMid, pentelic);
  {
    const pRnd = mulberry32(4060912);
    const pBlockMat = marbleMaterial({ variant: 'pentelic', tint: 0xe5d5b7, roughness: 0.70, vertexColors: true });
    const pGeos = [];
    const pCourses = [0.68, 0.42, 0.46];
    let py = 0.48;
    const pFaceX = sx - (porchW - 0.30) * 0.5;
    const zStartP = czMid - (porchL - 0.30) * 0.5;
    const zEndP = czMid + (porchL - 0.30) * 0.5;
    for (let ci = 0; ci < pCourses.length; ci++) {
      const ch = pCourses[ci];
      let zc = zStartP;
      let firstP = true;
      const staggerP = (ci % 2) * 0.42;
      while (zc < zEndP - 0.005) {
        const rem = zEndP - zc;
        const target = firstP && staggerP > 0 ? staggerP : (0.90 + pRnd() * 0.62);
        firstP = false;
        const bl = rem < 0.55 ? rem : Math.min(rem, target);
        const [r, gr, b] = jitterColorRgb(pRnd, 0.095, 4);
        const rainMul = ci === 2 ? (0.88 + 0.09 * Math.sin(zc * 3.1)) : (ci === 0 ? 0.92 : 0.98);
        pushDraftedAshlarXNeg(pGeos, pFaceX, py, ch, zc, bl, {
          r: r * rainMul, gr: gr * rainMul, b: b * rainMul * 0.97,
          jointGap: 0.0028, margin: 0.013, bossOut: 0.0055 + (pRnd() - 0.5) * 0.0025, chamfer: 0.006,
          aoBot: ci === 0 ? 0.88 : 0.92, aoTop: ci === 2 ? 0.90 : 0.98,
        });
        zc += bl;
      }
      py += ch;
    }
    const pMesh = mergeToMesh(pGeos, pBlockMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'erechtheion:caryatid-parapet-ashlar' });
    if (pMesh) g.add(pMesh);
  }
  // Overhanging moulded parapet crown cornice (2-tier echinus + drip cap)
  addBox(g, porchW + 0.04, 0.12, porchL + 0.04, sx, 2.10, czMid, parian);
  addBox(g, porchW + 0.28, 0.18, porchL + 0.28, sx, 2.25, czMid, pentelic);
  const podiumTopY = 2.34;

  // 6 sculpted draped classical maiden figures (4 across -X South front + 2 flanking behind cleanly visible!)
  const caryatidGeo = getSculptedFigureGeometry('koreStraps');
  const caryatidMat = getSculptedCaryatidMaterial();
  const caryatidPos = [
    // Front row (4 korai facing South -X)
    [sx - 1.46, -6.30], [sx - 1.46, -4.90], [sx - 1.46, -3.50], [sx - 1.46, -2.10],
    // Rear flanking pair (2 korai behind, slightly inset so BOTH read cleanly in 09_erechtheion_caryatids!)
    [sx + 0.18, -5.85], [sx + 0.18, -2.55],
  ];
  const plinthGeo = new THREE.BoxGeometry(0.58, 0.14, 0.58);
  const abacusGeo = new THREE.BoxGeometry(0.50, 0.095, 0.50);
  const filletGeo = new THREE.BoxGeometry(0.40, 0.035, 0.40);
  for (const [cx, cz] of caryatidPos) {
    const pl = new THREE.Mesh(plinthGeo, pentelic);
    pl.position.set(cx, podiumTopY + 0.07, cz);
    pl.castShadow = true;
    g.add(pl);

    const maiden = new THREE.Mesh(caryatidGeo, caryatidMat);
    maiden.position.set(cx, podiumTopY + 0.14, cz);
    maiden.scale.setScalar(1.075);
    maiden.rotation.y = -Math.PI * 0.5; // Face -X (true SOUTH) toward the Parthenon!
    maiden.castShadow = true;
    maiden.receiveShadow = true;
    registerCaryatidMesh(maiden);
    g.add(maiden);

    // Single crisp Pentelic square abacus + slim necking fillet resting cleanly on her sculpted kalathos/polos
    const fil = new THREE.Mesh(filletGeo, parian);
    fil.position.set(cx, podiumTopY + 2.295, cz);
    g.add(fil);
    const ab = new THREE.Mesh(abacusGeo, pentelic);
    ab.position.set(cx, podiumTopY + 2.35, cz);
    g.add(ab);
  }

  // Authentic Ionic Entablature resting directly on the 6 korai poloi + DEEP POLYCHROME COFFERED MARBLE CEILING!
  const cRoofY = podiumTopY + 2.39;
  const cPoly = getWeatheredPolychromy();
  // Coffered marble soffit beams & 6 recessed weathered Egyptian-blue ceiling coffers w/ ochre borders & gilded star bosses!
  {
    const cofBeams = [];
    const cofRecess = [];
    const cofOchreTrim = [];
    const cofStarBosses = [];
    const bw = porchW - 0.45;
    const bl = porchL - 0.45;
    // Outer perimeter architrave soffit frame + 2 transverse & 1 longitudinal marble ceiling beams
    cofBeams.push(
      makeBoxGeo(0.46, 0.22, bl, sx - bw * 0.5 + 0.23, cRoofY + 0.11, czMid),
      makeBoxGeo(0.46, 0.22, bl, sx + bw * 0.5 - 0.23, cRoofY + 0.11, czMid),
      makeBoxGeo(bw, 0.22, 0.46, sx, cRoofY + 0.11, czMid - bl * 0.5 + 0.23),
      makeBoxGeo(bw, 0.22, 0.46, sx, cRoofY + 0.11, czMid + bl * 0.5 - 0.23),
      makeBoxGeo(0.32, 0.22, bl - 0.6, sx - 0.10, cRoofY + 0.11, czMid),
      makeBoxGeo(bw - 0.6, 0.22, 0.32, sx, cRoofY + 0.11, czMid - 0.92),
      makeBoxGeo(bw - 0.6, 0.22, 0.32, sx, cRoofY + 0.11, czMid + 0.92),
    );
    // Stepped inner coffer moldings + recessed weathered Egyptian-blue coffer lids + ochre inner bead + central gilded rosette boss!
    for (const cxOff of [-0.92, 0.72]) {
      for (const czOff of [-1.72, 0.0, 1.72]) {
        cofBeams.push(makeBoxGeo(1.18, 0.09, 1.32, sx + cxOff, cRoofY + 0.22, czMid + czOff));
        cofOchreTrim.push(makeBoxGeo(0.96, 0.04, 1.10, sx + cxOff, cRoofY + 0.24, czMid + czOff));
        cofRecess.push(makeBoxGeo(0.84, 0.08, 0.98, sx + cxOff, cRoofY + 0.28, czMid + czOff));
        const star = new THREE.CylinderGeometry(0.11, 0.14, 0.045, 8);
        star.translate(sx + cxOff, cRoofY + 0.235, czMid + czOff);
        cofStarBosses.push(star);
      }
    }
    const cbM = mergeToMesh(cofBeams, pentelic, { castShadow: true, receiveShadow: true, name: 'erechtheion:caryatid-coffer-beams' });
    const coM = mergeToMesh(cofOchreTrim, cPoly.atticOchre, { castShadow: false, receiveShadow: true, name: 'erechtheion:caryatid-coffer-ochre' });
    const crM = mergeToMesh(cofRecess, cPoly.pedimentBlue, { castShadow: false, receiveShadow: true, name: 'erechtheion:caryatid-coffer-lids' });
    const csM = mergeToMesh(cofStarBosses, cPoly.weatheredGilt, { castShadow: false, receiveShadow: true, name: 'erechtheion:caryatid-coffer-stars' });
    if (cbM) g.add(cbM);
    if (coM) g.add(coM);
    if (crM) g.add(crM);
    if (csM) g.add(csM);
  }
  // 3-fascia Ionic architrave + weathered ochre/madder egg-and-dart kyma + crisp carved Ionic dentils + corona cornice
  addBox(g, porchW - 0.25, 0.18, porchL - 0.25, sx, cRoofY + 0.28, czMid, pentelic);
  addBox(g, porchW - 0.10, 0.22, porchL - 0.10, sx, cRoofY + 0.48, czMid, pentelic);
  // Subtle weathered madder-red & ochre egg-and-dart kyma crowning the upper architrave directly under the 3D dentils!
  addBox(g, porchW + 0.02, 0.075, porchL + 0.02, sx, cRoofY + 0.59, czMid, cPoly.eggAndDart, false);
  // Carved Ionic circular disc-rosettes on upper fascia w/ subtle weathered ochre-gold inner button traces!
  {
    const discGeos = [];
    const discCoreGeos = [];
    for (let i = 0; i < 8; i++) {
      const dz = czMid - 2.45 + (i / 7) * 4.90;
      const d = new THREE.CylinderGeometry(0.105, 0.105, 0.06, 12);
      d.rotateZ(Math.PI * 0.5);
      d.translate(sx - (porchW - 0.10) * 0.5 - 0.025, cRoofY + 0.48, dz);
      discGeos.push(d);
      const dc = new THREE.CylinderGeometry(0.052, 0.052, 0.024, 10);
      dc.rotateZ(Math.PI * 0.5);
      dc.translate(sx - (porchW - 0.10) * 0.5 - 0.058, cRoofY + 0.48, dz);
      discCoreGeos.push(dc);
    }
    const dM = mergeToMesh(discGeos, parian, { castShadow: false, receiveShadow: true, name: 'erechtheion:caryatid-disc-rosettes' });
    const dcM = mergeToMesh(discCoreGeos, cPoly.atticOchre, { castShadow: false, receiveShadow: true, name: 'erechtheion:caryatid-disc-ochre' });
    if (dM) g.add(dM);
    if (dcM) g.add(dcM);
  }
  // Crisp 3D Ionic Dentil Course wrapping South front & both flanks directly beneath the corona cornice!
  {
    const dentGeos = [];
    const dentY = cRoofY + 0.67;
    const southX = sx - porchW * 0.5 - 0.04;
    for (let i = 0; i < 24; i++) {
      const dz = czMid - porchL * 0.48 + (i / 23) * (porchL * 0.96);
      dentGeos.push(makeBoxGeo(0.16, 0.14, 0.12, southX, dentY, dz));
    }
    for (const side of [-1, 1]) {
      const flankZ = czMid + side * (porchL * 0.5 + 0.04);
      for (let i = 0; i < 16; i++) {
        const dx = sx - porchW * 0.46 + (i / 15) * (porchW * 0.92);
        dentGeos.push(makeBoxGeo(0.12, 0.14, 0.16, dx, dentY, flankZ));
      }
    }
    const dentM = mergeToMesh(dentGeos, parian, { castShadow: false, receiveShadow: true, name: 'erechtheion:caryatid-dentils' });
    if (dentM) g.add(dentM);
  }
  // Overhanging Ionic corona cornice & sima coping cap w/ weathered madder-red sima crown fillet!
  addBox(g, porchW + 0.38, 0.24, porchL + 0.38, sx, cRoofY + 0.84, czMid, pentelic);
  addBox(g, porchW + 0.42, 0.055, porchL + 0.42, sx, cRoofY + 0.94, czMid, cPoly.madderRed, false);
  addBox(g, porchW + 0.50, 0.10, porchL + 0.50, sx, cRoofY + 0.99, czMid, parian);

  // Pitched 3D ribbed Parian marble roof with painted blue pediments, weathered madder simas, antefixes & gilded palmette akroteria!
  add3DTiledRoof(g, W, L, H + 1.60, 1.95, roofMat, pentelic, {
    axis: 'Z', overhang: 0.48, antefixes: true, acroteria: true, darkRoofMat: marbleRoofRibMat, timberMat: wood,
    polychrome: true,
  });

  // Pandroseion walled court (-Z west of Erechtheion) with DEEP solid ashlar terrace podium (ZERO floating slab in shot_020!),
  // paved marble floor, coping capstones, carved entrance gate & SACRED OLIVE TREE OF ATHENA!
  const pandCenterZ = -L / 2 - 6.0;
  addBox(g, 12.6, 14.5, 13.4, 0, -7.25, pandCenterZ, erPoros, false);
  addBox(g, 11.4, 0.24, 12.4, 0, 0.04, pandCenterZ, pentelic, false);
  addBox(g, 11.2, 2.0, 0.48, 0, 1.0, -L / 2 - 12.0, pentelic);
  addBox(g, 11.5, 0.18, 0.68, 0, 2.08, -L / 2 - 12.0, pentelic);
  for (const sxW of [-5.5, 5.5]) {
    addBox(g, 0.48, 2.0, 12.0, sxW, 1.0, pandCenterZ, pentelic);
    addBox(g, 0.68, 0.18, 12.2, sxW, 2.08, pandCenterZ, pentelic);
  }
  // Carved Pandroseion gateway pier & lintel
  addBox(g, 0.55, 2.8, 0.65, -1.6, 1.4, -L / 2 - 12.0, pentelic);
  addBox(g, 0.55, 2.8, 0.65, 1.6, 1.4, -L / 2 - 12.0, pentelic);
  addBox(g, 4.1, 0.38, 0.85, 0, 2.95, -L / 2 - 12.0, pentelic);

  // Sacred Olive Tree of Athena (Pausanias 1.27.2 — organic alpha-cutout olive leaf twig sprays, ZERO Play-Doh ellipsoids!)
  {
    const oliveBark = marbleMaterial({ variant: 'timber', tint: 0x6b5d4e });
    // Procedural feathered olive-twig spray CanvasTexture (narrow silvery-olive lancet leaves + woody twigs)
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    const tRnd = mulberry32(406997);
    // Fine branching twigs
    ctx.strokeStyle = '#5a4e3e';
    ctx.lineCap = 'round';
    for (let b = 0; b < 7; b++) {
      const a = (b / 7) * Math.PI * 2 + 0.2;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(128, 134);
      ctx.quadraticCurveTo(128 + Math.cos(a) * 48, 128 + Math.sin(a) * 42, 128 + Math.cos(a) * 96, 128 + Math.sin(a) * 90);
      ctx.stroke();
    }
    // 130 individual narrow silvery-green Mediterranean olive leaves radiating organically
    const leafPalette = ['#4b5e3a', '#5f734a', '#70845a', '#859670', '#3f5130', '#677a52'];
    for (let i = 0; i < 130; i++) {
      const ang = tRnd() * Math.PI * 2;
      const dist = 10 + Math.pow(tRnd(), 0.72) * 96;
      const lx = 128 + Math.cos(ang) * dist;
      const ly = 128 + Math.sin(ang) * dist;
      const rot = ang + (tRnd() - 0.5) * 1.1;
      const lw = 11 + tRnd() * 9;
      const lh = 3.2 + tRnd() * 2.2;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = leafPalette[Math.floor(tRnd() * leafPalette.length)];
      ctx.beginPath();
      ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const oliveTex = new THREE.CanvasTexture(c);
    oliveTex.colorSpace = THREE.SRGBColorSpace;
    oliveTex.needsUpdate = true;
    const oliveLeaf = new THREE.MeshStandardNodeMaterial({
      map: oliveTex,
      alphaTest: 0.42,
      roughness: 0.86,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });

    const ox = -0.8, oz = pandCenterZ + 0.4;
    // Carved circular marble tree-curb & soil bed
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.90, 0.44, 16), pentelic);
    curb.position.set(ox, 0.24, oz);
    curb.castShadow = false; curb.userData.castShadow = false;
    curb.receiveShadow = true;
    g.add(curb);
    const trunkGeos = [];
    const mainTrunk = new THREE.CylinderGeometry(0.24, 0.42, 2.5, 8);
    mainTrunk.rotateZ(0.10);
    mainTrunk.translate(ox, 1.38, oz);
    trunkGeos.push(mainTrunk);
    for (const [ang, lean, len] of [[0.3, 0.52, 2.0], [1.9, 0.48, 1.9], [3.5, 0.54, 2.1], [5.1, 0.44, 1.8]]) {
      const br = new THREE.CylinderGeometry(0.09, 0.18, len, 6);
      br.rotateZ(lean);
      br.rotateY(ang);
      br.translate(ox + Math.cos(ang) * 0.68, 2.72, oz + Math.sin(ang) * 0.68);
      trunkGeos.push(br);
    }
    const trunkM = mergeToMesh(trunkGeos, oliveBark, { castShadow: false, receiveShadow: true, name: 'Pandroseion:sacred-olive-trunk' });
    if (trunkM) g.add(trunkM);

    // 44 organically tilted crossed alpha-cutout olive leaf spray cards (crisp feathered silhouette in r2_hero_v2.png!)
    const canopyGeos = [];
    const oliveRnd = mulberry32(4061272);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + oliveRnd() * 0.35;
      const rad = 0.25 + oliveRnd() * 2.05;
      const cy = 3.25 + oliveRnd() * 1.45 - rad * 0.18;
      const cardS = 1.45 + oliveRnd() * 0.75;
      for (const cross of [0, 1]) {
        const p = new THREE.PlaneGeometry(cardS, cardS);
        p.rotateX((oliveRnd() - 0.5) * 0.85 + (cross ? 0.55 : -0.45));
        p.rotateY(a + cross * 1.57 + (oliveRnd() - 0.5) * 0.6);
        p.rotateZ((oliveRnd() - 0.5) * 0.6);
        p.translate(ox + Math.cos(a) * rad, cy, oz + Math.sin(a) * rad);
        canopyGeos.push(p);
      }
    }
    const canopyM = mergeToMesh(canopyGeos, oliveLeaf, { castShadow: false, receiveShadow: true, name: 'Pandroseion:sacred-olive-canopy' });
    if (canopyM) g.add(canopyM);
  }

  return g;
}

/** Build the Propylaea (Mnesikles) + Pinakotheke North Wing + South Wing + Stepped Panathenaic West Approach. */
function buildPropylaea() {
  const spec = MONUMENTS_406BCE.propylaea;
  const g = makeSiteGroup('Propylaea', spec.enu, spec.bearingDeg, 0.5, { W: spec.W, L: spec.L, clearY: 0.38 });
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const eleusinian = marbleMaterial({ variant: 'eleusinian' });
  const poros = marbleMaterial({ variant: 'poros' });
  const terracotta = monumentTiledRoofMaterial(0xca7f56);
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

  // Central Propylaea coffered marble ceiling + Doric entablature (architrave + taenia + triglyph/metope frieze + overhanging geison)
  addCofferedPorticoCeiling(g, 18.6, 17.6, 8.75, pentelic, pentelic, { step: 2.6 });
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
  // Gabled 3D ribbed Pentelic marble roof with pediments, raking cornices, antefixes & gilded palmette acroteria
  const propRoofRibMat = marbleMaterial({ variant: 'weathered', tint: 0xbfb097 });
  const terracottaDark = monumentTiledRoofMaterial(0x78361f);
  add3DTiledRoof(g, 22.0, 20.6, 10.63, 2.85, pentelic, pentelic, {
    axis: 'Z', overhang: 0.60, antefixes: true, acroteria: true, darkRoofMat: propRoofRibMat, timberMat: wood,
  });
  // Recessed deep mineral Egyptian-blue pediment tympanum & gilded Athenian victory shield/wreath emblem on outer (+Z) & inner (-Z) gables!
  {
    const pTympShape = new THREE.Shape();
    pTympShape.moveTo(-10.1, 0);
    pTympShape.lineTo(0, 2.42);
    pTympShape.lineTo(10.1, 0);
    pTympShape.closePath();
    const pTympGeo = new THREE.ShapeGeometry(pTympShape);
    const medRimGeo = new THREE.TorusGeometry(0.76, 0.10, 8, 20);
    const medBossGeo = new THREE.CylinderGeometry(0.68, 0.72, 0.10, 20);
    medBossGeo.rotateX(Math.PI * 0.5);
    for (const sgn of [-1, 1]) {
      const tz = sgn * (20.6 * 0.5 + 0.60 + 0.04);
      const tymp = new THREE.Mesh(pTympGeo, blue);
      tymp.position.set(0, 10.66, tz);
      if (sgn < 0) tymp.rotation.y = Math.PI;
      tymp.castShadow = false; tymp.userData.castShadow = false;
      g.add(tymp);
      // Central gilded bronze victory shield + flanking carved bronze garland bosses
      const rim = new THREE.Mesh(medRimGeo, gold);
      rim.position.set(0, 11.72, tz + sgn * 0.06);
      rim.castShadow = false; rim.userData.castShadow = false;
      g.add(rim);
      const boss = new THREE.Mesh(medBossGeo, bronze);
      boss.position.set(0, 11.72, tz + sgn * 0.03);
      boss.castShadow = false; boss.userData.castShadow = false;
      g.add(boss);
      for (const sx of [-3.6, 3.6]) {
        const sub = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 6, 16), gold);
        sub.position.set(sx, 11.35, tz + sgn * 0.05);
        sub.castShadow = false; sub.userData.castShadow = false;
        g.add(sub);
      }
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.40, 1.35, 8), gold);
      fin.position.set(0, 14.0, sgn * 10.5);
      g.add(fin);
    }
  }

  // Helper for articulated Doric Propylaea Wings (North Pinakotheke & South Wing — ZERO flat cardboard planes!)
  const { geometry: wingCol } = columnGeometry({ order: 'doric', height: 6.2, detail: 0.6 });
  const buildPropylaeaWing = ({ wx, wz, ww, wd, openSide, isPinakotheke }) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.2, wz);

    addFoundationPodium(wg, ww + 1.0, wd + 1.0, 9.0, -1.0, poros);
    addSteppedCrepidoma(wg, ww, wd, 0.0, 3, 0.28, 0.36, pentelic);

    const wallH = 6.2;
    const t = 0.72;
    // Solid outer, back, and front walls with stepped Eleusinian orthostate base & moulded Pentelic cap
    addBox(wg, t + 0.16, 1.15, wd + 0.16, -openSide * (ww * 0.5 - t * 0.5), 0.575, 0, eleusinian);
    addBox(wg, t, wallH - 1.15, wd, -openSide * (ww * 0.5 - t * 0.5), 1.15 + (wallH - 1.15) * 0.5, 0, pentelic);
    addBox(wg, ww + 0.16, 1.15, t + 0.16, 0, 0.575, -wd * 0.5 + t * 0.5, eleusinian);
    addBox(wg, ww, wallH - 1.15, t, 0, 1.15 + (wallH - 1.15) * 0.5, -wd * 0.5 + t * 0.5, pentelic);
    addBox(wg, ww + 0.16, 1.15, t + 0.16, 0, 0.575, wd * 0.5 - t * 0.5, eleusinian);
    addBox(wg, ww, wallH - 1.15, t, 0, 1.15 + (wallH - 1.15) * 0.5, wd * 0.5 - t * 0.5, pentelic);
    // Horizontal drafted ashlar shadow-line courses & dentils wrapping the wing
    addWallArchitecturalRelief(wg, ww, wd, wallH, 0.0, pentelic, pentelic, {
      orthostateH: 1.15, courseStep: 1.25, dentils: true,
    });

    // Moulded corner & intermediate anta pilasters with stepped bases & capitals
    const wPils = [
      { x: openSide * (ww * 0.5 - 0.48), z: -wd * 0.5 + 0.48, w: 0.92, d: 0.92 },
      { x: openSide * (ww * 0.5 - 0.48), z: wd * 0.5 - 0.48, w: 0.92, d: 0.92 },
      { x: -openSide * (ww * 0.5 - 0.42), z: -wd * 0.5 + 0.42, w: 0.86, d: 0.86 },
      { x: -openSide * (ww * 0.5 - 0.42), z: wd * 0.5 - 0.42, w: 0.86, d: 0.86 },
      { x: 0, z: wd * 0.5 + 0.04, w: 0.58, d: 0.28 },
      { x: -openSide * (ww * 0.5 + 0.04), z: 0, w: 0.28, d: 0.58 },
    ];
    addMouldedAntaPilasters(wg, wPils, wallH, 0.0, pentelic);

    // Coffered ceiling inside the wing portico
    addCofferedPorticoCeiling(wg, ww - 1.6, wd - 1.6, wallH - 0.05, wood, pentelic, { step: 2.2 });

    // 3 Fluted Doric columns in antis facing the central Panathenaic approach!
    for (let i = 0; i < 3; i++) {
      const cz = -wd * 0.30 + (i / 2) * (wd * 0.60);
      const col = new THREE.Mesh(wingCol, pentelic);
      col.position.set(openSide * (ww * 0.5 - 0.55), 0, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      wg.add(col);
    }

    // Pinakotheke interior partition wall with recessed bronze doorway & stone-mullioned gallery windows!
    if (isPinakotheke) {
      const innerX = openSide * (ww * 0.5 - 3.6);
      addBox(wg, 0.65, wallH, wd - 1.2, innerX, wallH * 0.5, 0, pentelic);
      addRecessedPortal(wg, 2.0, 3.8, innerX + openSide * 0.34, 0, 0, openSide > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, pentelic, wood, bronze);
      for (const wzOff of [-2.8, 2.8]) {
        addMullionedWindow(wg, 1.18, 1.75, innerX + openSide * 0.34, 3.3, wzOff, openSide > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, pentelic, bronze);
      }
      // Exterior stone-mullioned gallery windows on +Z front facade & outer flank (visible in View 1 left!)
      for (const wxOff of [-3.0, 3.0]) {
        addMullionedWindow(wg, 1.32, 1.92, wxOff, 3.65, wd * 0.5 + 0.02, 0, pentelic, bronze);
      }
      for (const wzOff of [-2.8, 2.8]) {
        addMullionedWindow(wg, 1.26, 1.85, -openSide * (ww * 0.5 + 0.02), 3.65, wzOff, openSide > 0 ? -Math.PI * 0.5 : Math.PI * 0.5, pentelic, bronze);
      }
    } else {
      // South Wing gallery window on +Z facade overlooking Nike sanctuary
      addMullionedWindow(wg, 1.24, 1.80, 0, 3.6, wd * 0.5 + 0.02, 0, pentelic, bronze);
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

    // Pitched 3D corrugated terracotta roof with imbrex ribs, palmette antefixes, acroteria & timber rafters
    add3DTiledRoof(wg, ww, wd, wallH + 1.49, 1.75, terracotta, pentelic, {
      axis: 'X', overhang: 0.54, antefixes: true, acroteria: true, darkRoofMat: terracottaDark, timberMat: wood,
    });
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

/**
 * Shared deterministic tier layout for the 5th-Century Periclean Theatre of Dionysus
 * (used by both `buildPericleanTheatreOfDionysus()` and `src/living/crowds.js` so seated
 * spectators & diazoma walkers align to the exact millimeter on weathered ikria benches!).
 */
export function getTheatreTierLayout() {
  const aStart = Math.PI * 0.06;
  const aEnd = Math.PI * 0.94;
  const tierSpan = aEnd - aStart;
  const bowlCenterZ = 4.0;
  const aisleFracs = [0.14, 0.32, 0.50, 0.68, 0.86];
  // Subtle hillside-following radial curvature undulation so koilon & radial stairs aren't CAD circles
  const curvOff = (ang, tierIdx) => (
    Math.sin(ang * 3.0 + tierIdx * 0.42) * 0.14 +
    Math.cos(ang * 5.0 - tierIdx * 0.31) * 0.08
  );

  // Varied rise per tier (0.58–0.68m) & varied radial depth (1.01–1.15m) + Mid-Koilon Diazoma walkway!
  const lowerRises = [0.64, 0.59, 0.66, 0.61, 0.65, 0.60, 0.67];
  const lowerDepths = [1.12, 1.09, 1.15, 1.10, 1.14, 1.08, 1.13];
  const upperRises = [0.65, 0.59, 0.66, 0.60, 0.64, 0.58, 0.67];
  const upperDepths = [1.05, 1.02, 1.07, 1.03, 1.06, 1.01, 1.05];

  const tiers = [];
  // Tier 0: Front-row 406 BCE Wooden Proedria benches of honor with carved wooden backs
  let rCur = 11.80;
  let yCur = 0.58;
  tiers.push({ idx: 0, kind: 'proedria', rInner: rCur, depth: 1.14, rMid: rCur + 0.57, yTop: yCur, seatTopY: yCur + 0.18 });
  rCur += 1.14;

  // Tiers 1..7: Lower Koilon timber ikria rows
  for (let k = 0; k < lowerRises.length; k++) {
    yCur += lowerRises[k];
    const d = lowerDepths[k];
    tiers.push({ idx: k + 1, kind: 'lower', rInner: rCur, depth: d, rMid: rCur + d * 0.50, yTop: yCur, seatTopY: yCur + 0.15 });
    rCur += d;
  }

  // Mid-Koilon Diazoma horizontal paved promenade (breaks 16-row monotonous accordion!)
  const diazoma = { rInner: rCur, rOuter: rCur + 1.66, rMid: rCur + 0.83, yFloor: 6.08, parapetTopY: 6.94 };
  rCur = diazoma.rOuter + 0.04;

  // Tiers 9..15: Upper Koilon weathered timber ikria rows
  yCur = 6.96;
  for (let k = 0; k < upperRises.length; k++) {
    if (k > 0) yCur += upperRises[k];
    const d = upperDepths[k];
    tiers.push({ idx: 9 + k, kind: 'upper', rInner: rCur, depth: d, rMid: rCur + d * 0.50, yTop: yCur, seatTopY: yCur + 0.15 });
    rCur += d;
  }

  return { aStart, aEnd, tierSpan, bowlCenterZ, aisleFracs, curvOff, tiers, diazoma, rimR: rCur + 0.45, rimY: yCur + 0.48 };
}

/** Build the historically accurate 5th-Century Periclean Theatre of Dionysus nestled INSIDE the carved Acropolis South Slope bowl! */
function buildPericleanTheatreOfDionysus() {
  const spec = MONUMENTS_406BCE.theatre_dionysus;
  const g = makeSiteGroup('TheatreOfDionysus5thC', spec.enu, spec.bearingDeg, 0.0);
  const rnd = mulberry32(4060520);

  // Balanced sun-bleached silver-grey-brown weathered cedar ikria planks (calibrated to `@material-realism`'s
  // lifted timber shader so planks read as weathered cedar, NEVER 16 glowing white horizontal chalk stripes!)
  const timber = marbleMaterial({ variant: 'timber', tint: 0x9b8974 });
  const timberBatches = [
    { mat: marbleMaterial({ variant: 'timber', tint: 0xa4998b, roughness: 0.92, vertexColors: true }), geos: [] }, // Weathered silver-grey cedar
    { mat: marbleMaterial({ variant: 'timber', tint: 0x92816d, roughness: 0.89, vertexColors: true }), geos: [] }, // Sun-aged grey-tan cedar
    { mat: marbleMaterial({ variant: 'timber', tint: 0x806a53, roughness: 0.86, vertexColors: true }), geos: [] }, // Warm oiled weathered cedar
    { mat: marbleMaterial({ variant: 'timber', tint: 0x624e3b, roughness: 0.90, vertexColors: true }), geos: [] }, // Darker seasoned repair boards & joists
  ];
  const stoneBatches = [
    { mat: marbleMaterial({ variant: 'poros', tint: 0xc8b9a0, roughness: 0.87, vertexColors: true }), geos: [] }, // Pale sun-bleached Attic limestone
    { mat: marbleMaterial({ variant: 'poros', tint: 0xb4a083, roughness: 0.89, vertexColors: true }), geos: [] }, // Warm ochre poros
    { mat: marbleMaterial({ variant: 'poros', tint: 0x9f8f77, roughness: 0.91, vertexColors: true }), geos: [] }, // Dusty weathered stone
    { mat: marbleMaterial({ variant: 'mossyAshlar', tint: 0x8b8270, roughness: 0.93, vertexColors: true }), geos: [] }, // Moss-touched aged stone
  ];
  const backingCoreMat = marbleMaterial({ variant: 'poros', tint: 0x6b5f4f, roughness: 0.96 });
  const proedriaWoodMat = marbleMaterial({ variant: 'timber', tint: 0xbe9f7e, roughness: 0.80, vertexColors: true });
  const proedriaTrimWoodMat = marbleMaterial({ variant: 'timber', tint: 0x9e7f5e, roughness: 0.78, vertexColors: true });
  const earth = marbleMaterial({ variant: 'poros', tint: 0x8d7d64, roughness: 0.94 });
  const poros = marbleMaterial({ variant: 'poros' });
  const capStoneMat = marbleMaterial({ variant: 'pentelic', tint: 0xd0c0a5, roughness: 0.84, vertexColors: true });
  const stairDustyMat = marbleMaterial({ variant: 'poros', tint: 0xa99a82, roughness: 0.90, vertexColors: true });
  const euriposWetMat = marbleMaterial({ variant: 'mossyAshlar', tint: 0x5d5648, roughness: 0.80 });
  const patBronze = patinaBronzeMaterial();

  // Beaten-earth orchestra floor (~24m wide) nestled into the excavated hillside hollow
  addFoundationPodium(g, 32, 26, 6.0, -0.35, poros);
  const orch = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 12.8, 0.45, 32), earth);
  orch.position.set(0, 0.0, 5.2);
  orch.receiveShadow = true;
  g.add(orch);

  // =========================================================================
  // 1. NON-REPEATING HAND-HEWN KOILON: IRREGULAR ASHLAR RISERS, STAGGERED
  //    MULTI-PLANK IKRIA TIMBER BENCHES, WOODEN 406 BCE PROEDRIA & DIAZOMA!
  // =========================================================================
  const layout = getTheatreTierLayout();
  const { aStart, aEnd, tierSpan, bowlCenterZ, aisleFracs, curvOff, tiers, diazoma, rimR, rimY } = layout;

  const backingCoreGeos = [];
  const joistGeos = [];
  const proedriaWoodGeos = [];
  const proedriaTrimGeos = [];
  const stairWornGeos = [];
  const stairDustyGeos = [];
  const stairCheekGeos = [];
  const rimCopingGeos = [];
  const diazomaPavingGeos = [];
  const diazomaCopingGeos = [];
  const diazomaBronzeGeos = [];

  // Helper: check if angular fraction along arc lies inside one of the 5 radial klimakes stair aisles
  const isNearAisle = (ang, marginFrac = 0.022) => {
    const frac = (ang - aStart) / tierSpan;
    for (let a = 0; a < aisleFracs.length; a++) {
      if (Math.abs(frac - aisleFracs[a]) < marginFrac) return true;
    }
    return false;
  };

  for (const tier of tiers) {
    const i = tier.idx;
    const isUpper = tier.kind === 'upper';
    const isProedria = tier.kind === 'proedria';

    // Continuous recessed dark stone backing core 0.12m behind front riser face so chipped ashlar joints
    // show deep crisp crevices while guaranteeing ZERO terrain dirt ever leaks between stones!
    const coreSegs = 28;
    for (let s = 0; s < coreSegs; s++) {
      const t0 = aStart + (s / coreSegs) * tierSpan;
      const t1 = aStart + ((s + 1) / coreSegs) * tierSpan;
      const tm = (t0 + t1) * 0.5;
      const rCore = tier.rMid + 0.12 + curvOff(tm, i);
      const segLen = rCore * (t1 - t0) + 0.14;
      backingCoreGeos.push(makeBoxGeo(
        segLen, 1.55, tier.depth - 0.06,
        Math.cos(tm) * rCore, tier.yTop - 0.80, bowlCenterZ - Math.sin(tm) * rCore,
        0, tm - Math.PI * 0.5, 0
      ));
    }

    // (c) Break stone riser into irregular hand-hewn ashlar blocks (0.70–1.60m length)
    //     with per-block tint, ±1.5cm settle, subtle tilt, and recessed/chipped arrises!
    let angCursor = aStart + rnd() * 0.014; // running-bond angular offset per row
    let blockIdx = 0;
    while (angCursor < aEnd - 0.005) {
      const approxR = tier.rMid + curvOff(angCursor, i);
      const blockLenM = 0.72 + rnd() * 0.88; // 0.72..1.60m irregular ashlar lengths
      const dAng = blockLenM / approxR;
      const t0 = angCursor;
      const t1 = Math.min(aEnd, t0 + dAng);
      const tm = (t0 + t1) * 0.5;
      angCursor = t1 + (0.022 + rnd() * 0.024) / approxR; // 2.2..4.6cm carved shadow joint

      const rBlock = tier.rInner + 0.34 + curvOff(tm, i) + (rnd() - 0.5) * 0.045;
      const actualLen = Math.max(0.45, approxR * (t1 - t0) - 0.025);
      const settleY = (rnd() - 0.5) * 0.030; // ±1.5cm vertical settle
      const tiltX = (rnd() - 0.5) * 0.016;
      const tiltZ = (rnd() - 0.5) * 0.014;
      const yaw = tm - Math.PI * 0.5 + (rnd() - 0.5) * 0.018;
      const blockH = 0.76 + (rnd() - 0.5) * 0.05;
      const blockD = 0.68 + (rnd() - 0.5) * 0.06;

      // Coherent hillside weathering patch noise + random variation across 4 stone material buckets
      const patch = Math.sin(tm * 4.3 + i * 0.55) * 0.5 + Math.cos(tm * 7.1 - i * 0.38) * 0.5;
      const mossBias = isUpper ? 0.25 : 0.0;
      const pick = rnd() + patch * 0.22 + mossBias;
      const bIdx = pick < 0.26 ? 0 : pick < 0.58 ? 1 : pick < 0.84 ? 2 : 3;

      const [cr, cg, cb] = jitterColorRgb(rnd, 0.16, 5);
      const bGeo = makeBoxGeo(
        actualLen, blockH, blockD,
        Math.cos(tm) * rBlock, tier.yTop - blockH * 0.5 + settleY, bowlCenterZ - Math.sin(tm) * rBlock,
        tiltX, yaw, tiltZ
      );
      // Strong vertical Vertex-AO darkening under every overhanging timber bench (topMul=0.48)
      // + dusty earth crevice darkening at every tread/riser base junction (botMul=0.58)!
      stoneBatches[bIdx].geos.push(tintGeoVerticalAO(bGeo, cr, cg, cb, 0.58, 1.02, 0.48));

      // ~22% of ashlar blocks have a slightly chipped/recessed upper stone arris or dressed bevel stone lip
      if (blockIdx % 5 === 0 || rnd() < 0.18) {
        const chipLen = actualLen * (0.55 + rnd() * 0.35);
        const rLip = rBlock - blockD * 0.42;
        const cGeo = makeBoxGeo(
          chipLen, 0.085, 0.14,
          Math.cos(tm) * rLip, tier.yTop - 0.05 + settleY, bowlCenterZ - Math.sin(tm) * rLip,
          0.08, yaw, tiltZ
        );
        stoneBatches[(bIdx + 1) % 4].geos.push(tintGeo(cGeo, cr * 0.94, cg * 0.94, cb * 0.94));
      }
      blockIdx++;
    }

    if (isProedria) {
      // (e) Authentic 406 BCE WOODEN Proedria Benches of Honor with carved wooden backs & armrests!
      //     (4th-c. Lycurgan marble thrones are an anachronism in 406 BCE -> build heavy carved cedar benches!)
      let pAng = aStart + 0.015;
      while (pAng < aEnd - 0.02) {
        const bayLenM = 1.65 + rnd() * 0.95;
        const dAng = bayLenM / tier.rMid;
        const t0 = pAng;
        const t1 = Math.min(aEnd - 0.01, t0 + dAng);
        const tm = (t0 + t1) * 0.5;
        pAng = t1 + 0.05 / tier.rMid;

        if (isNearAisle(tm, 0.028)) continue;
        const isPriestCenter = Math.abs(tm - Math.PI * 0.5) < 0.055;
        const rBase = tier.rMid + curvOff(tm, 0);
        const yaw = tm - Math.PI * 0.5;
        const segW = Math.max(0.95, rBase * (t1 - t0) - 0.04);
        const [pr, pg, pb] = jitterColorRgb(rnd, 0.12, 4);

        // Two-plank heavy oiled-cedar seat slab
        for (const [dOff, pw] of [[-0.20, 0.34], [0.18, 0.32]]) {
          const rs = rBase + dOff;
          proedriaWoodGeos.push(tintGeo(
            makeBoxGeo(segW, 0.10, pw, Math.cos(tm) * rs, tier.yTop + 0.13, bowlCenterZ - Math.sin(tm) * rs, 0, yaw, 0),
            pr, pg, pb
          ));
        }
        // Carved timber leg trestles + front apron stretcher
        for (const side of [-0.42, 0.42]) {
          const aLeg = tm + (side * segW) / rBase;
          const xl = Math.cos(aLeg) * (rBase - 0.02);
          const zl = bowlCenterZ - Math.sin(aLeg) * (rBase - 0.02);
          proedriaTrimGeos.push(tintGeo(
            makeBoxGeo(0.11, 0.44, 0.66, xl, tier.yTop - 0.08, zl, 0, aLeg - Math.PI * 0.5, 0),
            pr * 0.88, pg * 0.88, pb * 0.88
          ));
        }
        // Curved carved wooden backrest (taller honor seat at center for Priest of Dionysus!)
        const backH = isPriestCenter ? 0.92 : (0.62 + (rnd() - 0.5) * 0.06);
        const rBack = rBase + 0.34;
        proedriaWoodGeos.push(tintGeo(
          makeBoxGeo(segW - 0.04, backH, 0.09, Math.cos(tm) * rBack, tier.yTop + 0.16 + backH * 0.5, bowlCenterZ - Math.sin(tm) * rBack, -0.09, yaw, 0),
          pr * 0.96, pg * 0.96, pb * 0.96
        ));
        // Moulded top wooden rail + end armrests
        proedriaTrimGeos.push(tintGeo(
          makeBoxGeo(segW + 0.04, 0.09, 0.14, Math.cos(tm) * (rBack + 0.03), tier.yTop + 0.18 + backH, bowlCenterZ - Math.sin(tm) * (rBack + 0.03), 0, yaw, 0),
          pr * 0.85, pg * 0.85, pb * 0.85
        ));
        for (const side of [-0.47, 0.47]) {
          const aArm = tm + (side * segW) / rBase;
          const xa = Math.cos(aArm) * (rBase + 0.04);
          const za = bowlCenterZ - Math.sin(aArm) * (rBase + 0.04);
          proedriaTrimGeos.push(tintGeo(
            makeBoxGeo(0.11, 0.10, 0.62, xa, tier.yTop + 0.44, za, 0, aArm - Math.PI * 0.5, 0),
            pr * 0.86, pg * 0.86, pb * 0.86
          ));
          // Vertical armrest post
          proedriaTrimGeos.push(tintGeo(
            makeBoxGeo(0.09, 0.28, 0.09, Math.cos(aArm) * (rBase - 0.24), tier.yTop + 0.28, bowlCenterZ - Math.sin(aArm) * (rBase - 0.24), 0, aArm - Math.PI * 0.5, 0),
            pr * 0.86, pg * 0.86, pb * 0.86
          ));
        }
      }
    } else {
      // (a) & (b) Split EVERY timber ikria seating tier into 2–3 parallel planks deep
      //     (random widths 0.18–0.34m, gaps 0.02–0.06m) AND staggered individual lengths along arc,
      //     jittered y ±0.02m, yaw ±0.8°, depth ±0.05m, length ±0.15m, ~3% missing & ~9% dark repair boards,
      //     with per-plank vertex colors (value ±18%, hue ±6°)!
      const nPlankRows = (i % 3 === 0) ? 3 : 2;
      let dCursor = -tier.depth * 0.38;
      const stripSpecs = [];
      for (let pr = 0; pr < nPlankRows; pr++) {
        const pw = nPlankRows === 3 ? (0.18 + rnd() * 0.08) : (0.24 + rnd() * 0.10);
        const gap = 0.022 + rnd() * 0.036;
        stripSpecs.push({ dOff: dCursor + pw * 0.5, pw });
        dCursor += pw + gap;
      }

      // Visible dark timber cross-bearer support joists & cleats tucked underneath planks (~every 1.25m!)
      const joistCount = Math.floor((tier.rMid * tierSpan) / 1.28);
      for (let j = 0; j < joistCount; j++) {
        const ja = aStart + ((j + 0.35 + (rnd() - 0.5) * 0.25) / joistCount) * tierSpan;
        if (isNearAisle(ja, 0.024)) continue;
        const rJ = tier.rMid + curvOff(ja, i) - 0.08;
        const jYaw = ja - Math.PI * 0.5;
        const [jr, jg, jb] = jitterColorRgb(rnd, 0.14, 4);
        // Transverse cross-bearer timber joist + front overhanging vertical support cleat
        joistGeos.push(tintGeo(
          makeBoxGeo(0.11, 0.11, tier.depth * 0.78, Math.cos(ja) * rJ, tier.yTop + 0.035, bowlCenterZ - Math.sin(ja) * rJ, 0, jYaw, 0),
          jr, jg, jb
        ));
        const rFrontCleat = rJ - tier.depth * 0.34;
        joistGeos.push(tintGeo(
          makeBoxGeo(0.12, 0.16, 0.12, Math.cos(ja) * rFrontCleat, tier.yTop - 0.02, bowlCenterZ - Math.sin(ja) * rFrontCleat, 0, jYaw, 0),
          jr * 0.9, jg * 0.9, jb * 0.9
        ));
      }

      // Independent staggered planks per depth strip so NO joints align across rows or strips!
      for (let sr = 0; sr < stripSpecs.length; sr++) {
        const { dOff, pw } = stripSpecs[sr];
        let pAng = aStart + rnd() * 0.03;
        while (pAng < aEnd - 0.006) {
          const approxR = tier.rMid + dOff + curvOff(pAng, i);
          const baseLen = 1.45 + rnd() * 1.45 + (rnd() - 0.5) * 0.30; // staggered lengths ±0.15m
          const dAng = baseLen / approxR;
          const t0 = pAng;
          const t1 = Math.min(aEnd, t0 + dAng);
          const tm = (t0 + t1) * 0.5;
          pAng = t1 + (0.025 + rnd() * 0.035) / approxR;

          if (isNearAisle(tm, 0.024)) continue;
          // Leave ~3% of planks missing (exposing weathered stone riser & timber cross-bearers!)
          if (rnd() < 0.032) continue;

          const rPlank = tier.rMid + dOff + curvOff(tm, i) + (rnd() - 0.5) * 0.05;
          const segLen = Math.max(0.55, approxR * (t1 - t0) - 0.025);
          const yJit = (rnd() - 0.5) * 0.04; // ±0.02m
          const yawJit = (rnd() - 0.5) * (1.6 * Math.PI / 180); // ±0.8°
          const pitchJit = (rnd() - 0.5) * 0.018;
          const rollJit = (rnd() - 0.5) * 0.014;
          const plankThick = 0.072 + rnd() * 0.024;
          const yaw = tm - Math.PI * 0.5 + yawJit;

          // ~9% noticeably darker oiled repair boards; otherwise coherent sun-bleached / weathered / oiled mix!
          let batchIdx;
          if (rnd() < 0.09) {
            batchIdx = 3; // dark replacement board
          } else {
            const sunPatch = Math.sin(tm * 3.8 - i * 0.62) * 0.5 + Math.cos(tm * 6.4 + i * 0.45) * 0.5;
            const upperBleach = isUpper ? -0.22 : 0.0;
            const v = rnd() + sunPatch * 0.24 + upperBleach;
            batchIdx = v < 0.36 ? 0 : v < 0.72 ? 1 : 2;
          }

          const [tr, tg, tb] = jitterColorRgb(rnd, 0.20, 6);
          const pGeo = makeBoxGeo(
            segLen, plankThick, pw,
            Math.cos(tm) * rPlank, tier.yTop + 0.105 + yJit, bowlCenterZ - Math.sin(tm) * rPlank,
            pitchJit, yaw, rollJit
          );
          // Per-plank edge wear & nose AO darkening breaks up continuous white horizontal plank-top stripes!
          const wearMul = 0.78 + rnd() * 0.24;
          timberBatches[batchIdx].geos.push(tintGeoVerticalAO(pGeo, tr * wearMul, tg * wearMul, tb * wearMul, 0.56, 0.96, 0.82));
        }
      }
    }

    // (d) Irregular foot-worn carved limestone stair treads (`klimakes`) following the subtle bowl curvature
    for (const frac of aisleFracs) {
      const ang = aStart + frac * tierSpan;
      const rSt = tier.rMid - 0.04 + curvOff(ang, i);
      const sx = Math.cos(ang) * rSt;
      const sz = bowlCenterZ - Math.sin(ang) * rSt;
      const syaw = ang - Math.PI * 0.5 + (rnd() - 0.5) * 0.022;
      const stW = 1.06 + (rnd() - 0.5) * 0.10;
      const [sr1, sg1, sb1] = jitterColorRgb(rnd, 0.14, 4);
      const [sr2, sg2, sb2] = jitterColorRgb(rnd, 0.14, 4);
      // Two foot-worn intermediate stone steps per tier with slight forward slope & uneven settling
      const tGeo1 = makeBoxGeo(stW, 0.24, 0.56, sx + Math.cos(ang) * 0.24, tier.yTop + 0.02 + (rnd() - 0.5) * 0.024, sz - Math.sin(ang) * 0.24, 0.022, syaw, (rnd() - 0.5) * 0.015);
      const tGeo2 = makeBoxGeo(stW + 0.04, 0.26, 0.58, sx - Math.cos(ang) * 0.28, tier.yTop - 0.26 + (rnd() - 0.5) * 0.024, sz + Math.sin(ang) * 0.28, 0.018, syaw, (rnd() - 0.5) * 0.015);
      (rnd() < 0.55 ? stairWornGeos : stairDustyGeos).push(tintGeo(tGeo1, sr1, sg1, sb1));
      (rnd() < 0.45 ? stairWornGeos : stairDustyGeos).push(tintGeo(tGeo2, sr2, sg2, sb2));
      // Recessed darker stone drainage gutter cheeks flanking left/right edge of each stair aisle!
      for (const sgn of [-1, 1]) {
        const aCh = ang + (sgn * (stW * 0.5 + 0.09)) / rSt;
        stairCheekGeos.push(tintGeo(
          makeBoxGeo(0.14, 0.22, tier.depth + 0.08, Math.cos(aCh) * rSt, tier.yTop - 0.04, bowlCenterZ - Math.sin(aCh) * rSt, 0, aCh - Math.PI * 0.5, 0),
          0.78, 0.76, 0.72
        ));
      }
    }
  }

  // =========================================================================
  // 2. MID-KOILON HORIZONTAL DIAZOMA WALKWAY (Breaks 16-row monotony!)
  //    Irregular ashlar breast-wall, overhanging cornice, paved flagstone landing,
  //    rear parapet, connecting stair flights & bronze votive tripods/stelai!
  // =========================================================================
  {
    const dSegs = 38;
    for (let s = 0; s < dSegs; s++) {
      const t0 = aStart + (s / dSegs) * tierSpan;
      const t1 = aStart + ((s + 1) / dSegs) * tierSpan;
      const tm = (t0 + t1) * 0.5;
      const rFront = diazoma.rInner + curvOff(tm, 8);
      const rMid = diazoma.rMid + curvOff(tm, 8);
      const rBack = diazoma.rOuter + curvOff(tm, 8);
      const yaw = tm - Math.PI * 0.5;
      const fLen = rFront * (t1 - t0);
      const mLen = rMid * (t1 - t0);
      const bLen = rBack * (t1 - t0);
      const settle = (rnd() - 0.5) * 0.025;
      const [dr, dg, db] = jitterColorRgb(rnd, 0.15, 5);

      // Continuous solid backing + irregular front breast-wall blocks rising from tier 7 to diazoma floor
      backingCoreGeos.push(makeBoxGeo(mLen + 0.14, 2.20, 1.72, Math.cos(tm) * rMid, diazoma.yFloor - 1.15, bowlCenterZ - Math.sin(tm) * rMid, 0, yaw, 0));
      const bIdx = (s + Math.floor(rnd() * 2)) % 4;
      stoneBatches[bIdx].geos.push(tintGeo(
        makeBoxGeo(fLen - 0.025, 1.18, 0.42, Math.cos(tm) * (rFront + 0.14), diazoma.yFloor - 0.58 + settle, bowlCenterZ - Math.sin(tm) * (rFront + 0.14), 0, yaw, 0),
        dr, dg, db
      ));
      // Overhanging dressed cornice lip along front edge of diazoma (casts bold shadow band across bowl!)
      diazomaCopingGeos.push(tintGeo(
        makeBoxGeo(fLen - 0.015, 0.16, 0.44, Math.cos(tm) * (rFront + 0.04), diazoma.yFloor - 0.04 + settle, bowlCenterZ - Math.sin(tm) * (rFront + 0.04), 0, yaw, 0),
        dr * 1.03, dg * 1.02, db * 1.00
      ));
      // Horizontal flagstone paving slabs across the 1.66m promenade
      diazomaPavingGeos.push(tintGeo(
        makeBoxGeo(mLen - 0.03, 0.16, 1.56, Math.cos(tm) * rMid, diazoma.yFloor - 0.06 + settle, bowlCenterZ - Math.sin(tm) * rMid, 0, yaw, 0),
        dr * 0.96, dg * 0.95, db * 0.93
      ));
      // Rear diazoma parapet retaining wall + coping separating walkway from upper koilon (gapped at aisles!)
      if (!isNearAisle(tm, 0.024)) {
        stoneBatches[(bIdx + 1) % 4].geos.push(tintGeo(
          makeBoxGeo(bLen - 0.025, 0.92, 0.44, Math.cos(tm) * (rBack - 0.12), diazoma.yFloor + 0.42 + settle, bowlCenterZ - Math.sin(tm) * (rBack - 0.12), 0, yaw, 0),
          dr * 0.94, dg * 0.94, db * 0.93
        ));
        diazomaCopingGeos.push(tintGeo(
          makeBoxGeo(bLen - 0.015, 0.14, 0.54, Math.cos(tm) * (rBack - 0.14), diazoma.parapetTopY + settle, bowlCenterZ - Math.sin(tm) * (rBack - 0.14), 0, yaw, 0),
          dr * 1.04, dg * 1.03, db * 1.01
        ));
      }
    }
    // Connecting carved limestone stair steps climbing across the diazoma at all 5 klimakes aisles
    for (const frac of aisleFracs) {
      const ang = aStart + frac * tierSpan;
      const yaw = ang - Math.PI * 0.5;
      for (let st = 0; st < 3; st++) {
        const rs = diazoma.rInner - 0.25 + st * 0.36 + curvOff(ang, 8);
        const ys = 5.25 + st * 0.32;
        stairWornGeos.push(tintGeo(
          makeBoxGeo(1.16, 0.30, 0.42, Math.cos(ang) * rs, ys, bowlCenterZ - Math.sin(ang) * rs, 0, yaw, 0),
          0.96, 0.94, 0.90
        ));
      }
      for (let st = 0; st < 2; st++) {
        const rs = diazoma.rOuter - 0.28 + st * 0.34 + curvOff(ang, 8);
        const ys = 6.36 + st * 0.32;
        stairDustyGeos.push(tintGeo(
          makeBoxGeo(1.14, 0.30, 0.40, Math.cos(ang) * rs, ys, bowlCenterZ - Math.sin(ang) * rs, 0, yaw, 0),
          0.93, 0.91, 0.87
        ));
      }
    }
    // 6 Patinated Bronze Votive Tripods & 5 Weathered Stone Stelai along the diazoma parapet!
    const votiveFracs = [0.08, 0.23, 0.41, 0.59, 0.77, 0.91];
    for (let v = 0; v < votiveFracs.length; v++) {
      const ang = aStart + votiveFracs[v] * tierSpan;
      const rv = diazoma.rOuter - 0.36 + curvOff(ang, 8);
      const vx = Math.cos(ang) * rv;
      const vz = bowlCenterZ - Math.sin(ang) * rv;
      const vy = diazoma.yFloor;
      const yaw = ang - Math.PI * 0.5;
      // Stepped stone pedestal
      diazomaCopingGeos.push(tintGeo(makeBoxGeo(0.76, 0.24, 0.76, vx, vy + 0.12, vz, 0, yaw, 0), 0.92, 0.90, 0.86));
      diazomaCopingGeos.push(tintGeo(makeBoxGeo(0.56, 0.82, 0.56, vx, vy + 0.65, vz, 0, yaw, 0), 0.95, 0.93, 0.89));
      // Patinated bronze tripod legs + cauldron bowl
      for (let lg = 0; lg < 3; lg++) {
        const la = yaw + (lg / 3) * Math.PI * 2;
        diazomaBronzeGeos.push(makeBoxGeo(0.055, 0.78, 0.055, vx + Math.cos(la) * 0.18, vy + 1.44, vz + Math.sin(la) * 0.18, 0, la, 0));
      }
      const bowl = new THREE.CylinderGeometry(0.32, 0.16, 0.28, 10);
      bowl.translate(vx, vy + 1.88, vz);
      diazomaBronzeGeos.push(bowl);
      // Flanking inscribed votive stone stele offset slightly
      if (v < 5) {
        const sAng = ang + 0.032;
        const sx = Math.cos(sAng) * (rv - 0.05);
        const sz = bowlCenterZ - Math.sin(sAng) * (rv - 0.05);
        diazomaCopingGeos.push(tintGeo(makeBoxGeo(0.54, 1.38, 0.18, sx, vy + 0.69, sz, 0, sAng - Math.PI * 0.5, 0), 0.90, 0.87, 0.82));
        diazomaCopingGeos.push(tintGeo(makeBoxGeo(0.62, 0.14, 0.24, sx, vy + 1.42, sz, 0, sAng - Math.PI * 0.5, 0), 0.94, 0.91, 0.86));
      }
    }
  }

  // Round 44 [08]: Weathered 3-course staggered Attic limestone upper retaining parapet wrapping the horseshoe lip
  // (breaks up the clean uniform tan band at y~48% in `08_theatre_eye_level` w/ real block seams, tone variation & base dry-grass tufts!)
  {
    const rimSegs = 36;
    const courseH = 0.68;
    const rimGrassGeos = [];
    for (let s = 0; s < rimSegs; s++) {
      const t0 = aStart - 0.02 + (s / rimSegs) * (tierSpan + 0.04);
      const t1 = aStart - 0.02 + ((s + 1) / rimSegs) * (tierSpan + 0.04);
      const tm = (t0 + t1) * 0.5;
      const rUse = rimR + curvOff(tm, 15);
      const segLen = rUse * (t1 - t0) + 0.06;
      const yaw = tm - Math.PI * 0.5;
      const settle = Math.sin(s * 2.1) * 0.045 + Math.cos(s * 4.7) * 0.028 + (rnd() - 0.5) * 0.026;
      // 3 staggered ashlar stone courses with crisp 18mm horizontal & vertical recessed joints and mineral tone variance
      for (let ci = 0; ci < 3; ci++) {
        const angOff = (ci % 2) * (t1 - t0) * 0.35;
        const tC = tm + angOff;
        const rC = rimR + curvOff(tC, 15) + (rnd() - 0.5) * 0.032;
        const px = Math.cos(tC) * rC;
        const pz = bowlCenterZ - Math.sin(tC) * rC;
        const [rr, rg, rb] = jitterColorRgb(rnd, 0.22, 5);
        const courseDark = ci === 0 ? 0.84 : ci === 1 ? 0.96 : 1.01;
        const py = rimY - 1.98 + ci * courseH + courseH * 0.5 + settle;
        stoneBatches[(s + ci) % 4].geos.push(tintGeoVerticalAO(
          makeBoxGeo(segLen - 0.038, courseH - 0.022, 1.36, px, py, pz, 0, tC - Math.PI * 0.5, 0),
          rr * courseDark, rg * courseDark, rb * courseDark * 0.96, 0.84, 1.0,
        ));
      }
      const px = Math.cos(tm) * rUse;
      const pz = bowlCenterZ - Math.sin(tm) * rUse;
      const [cr, cg, cb] = jitterColorRgb(rnd, 0.18, 5);
      rimCopingGeos.push(tintGeo(makeBoxGeo(segLen - 0.02, 0.24, 1.52, px, rimY + 0.12 + settle, pz, (rnd() - 0.5) * 0.02, yaw, (rnd() - 0.5) * 0.02), cr, cg, cb));
      // Tuck dry Attic grass tufts organically along the front foot joint of the upper retaining wall!
      if (s % 2 === 0 || rnd() < 0.35) {
        const rFoot = rUse - 0.82;
        const gx = Math.cos(tm) * rFoot;
        const gz = bowlCenterZ - Math.sin(tm) * rFoot;
        const gy = rimY - 1.88 + settle;
        for (let b = 0; b < 3; b++) {
          const bl = new THREE.PlaneGeometry(0.28 + rnd() * 0.18, 0.22 + rnd() * 0.14);
          bl.rotateY(b * 1.05 + rnd() * 0.4);
          bl.translate(gx + (rnd() - 0.5) * 0.36, gy + 0.10, gz + (rnd() - 0.5) * 0.36);
          rimGrassGeos.push(tintGeo(bl, 0.72 + rnd() * 0.16, 0.66 + rnd() * 0.14, 0.40 + rnd() * 0.10));
        }
      }
    }
    if (rimGrassGeos.length) {
      const rimGrassMat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide });
      const rm = mergeToMesh(rimGrassGeos, rimGrassMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:upper-rim-dry-grass' });
      if (rm) g.add(rm);
    }
  }

  // Classical 5th-century flat-faced pale warm Attic poros ashlar `analemma` retaining walls (matching Skene base tone!)
  // Built from crisp horizontal stacked ashlar stone courses with recessed bed joints, height <= 4.0m stepping smoothly
  // down the slope along both flanks — ZERO dark-brown log-stockade vertical posts!
  const parodosGeos = [];
  const parodosCapGeos = [];
  const analemmaPorosMat = marbleMaterial({ variant: 'poros', tint: 0xd8cab2, roughness: 0.85, vertexColors: true });
  const buildAshlarWallRun = (x0, z0, x1, z1, hStart, hEnd, thick = 1.65) => {
    const dx = x1 - x0, dz = z1 - z0;
    const totalLen = Math.hypot(dx, dz);
    const yaw = -Math.atan2(dz, dx);
    // Split run into 4 clean stepped terrace segments so top coping follows the hillside slope naturally!
    const nSteps = 4;
    const segLen = totalLen / nSteps;
    const courseH = 0.72;
    for (let st = 0; st < nSteps; st++) {
      const t0 = st / nSteps, t1 = (st + 1) / nSteps, tm = (t0 + t1) * 0.5;
      const sx = x0 + dx * tm, sz = z0 + dz * tm;
      const yTop = hStart + (hEnd - hStart) * tm;
      const yBase = -3.4; // rooted cleanly beneath sanctuary floor grade
      const nCourses = Math.max(3, Math.ceil((yTop - yBase) / courseH));
      for (let c = 0; c < nCourses; c++) {
        const cyBot = yTop - (c + 1) * courseH;
        const cyMid = cyBot + courseH * 0.5;
        // Staggered horizontal ashlar courses (2–3 dressed blocks per segment with crisp 3cm horizontal bed-joint reveal!)
        const courseShade = 0.94 + ((c * 13 + st * 7) % 5) * 0.025;
        const depthStep = thick + c * 0.04; // subtle classical masonry batter toward base
        parodosGeos.push(tintGeoVerticalAO(
          makeBoxGeo(segLen + 0.04, courseH - 0.032, depthStep, sx, cyMid, sz, 0, yaw, 0),
          courseShade * 1.00, courseShade * 0.98, courseShade * 0.94, 0.88, 1.02,
        ));
      }
      // Crisp projecting bevelled poros coping slab crowning each stepped terrace bay
      parodosCapGeos.push(tintGeo(
        makeBoxGeo(segLen + 0.14, 0.22, thick + 0.28, sx, yTop + 0.11, sz, 0, yaw, 0),
        1.02, 1.00, 0.96,
      ));
    }
  };
  for (const side of [-1, 1]) {
    // 1) Main 23m flat-faced south-facing parodos analemma wall: 4.0m tall near inner parodos, stepping smoothly down to 2.1m!
    buildAshlarWallRun(side * 12.8, 5.8, side * 34.8, 10.6, 4.0, 2.1, 1.85);
    // 2) Secondary 13m low outer flank return wall wrapping around the lower mound toe (2.2m stepping up to 3.6m into hillside)
    buildAshlarWallRun(side * 34.8, 10.6, side * 32.8, -2.5, 2.2, 3.6, 1.45);
    // 3) Inner stepped parodos stone cheek lining the orchestra entrance edge cleanly up the koilon seating end
    const ang = side > 0 ? aStart : aEnd;
    for (let k = 0; k < 15; k++) {
      const rr = 11.9 + k * 1.32;
      const px = Math.cos(ang) * rr;
      const pz = bowlCenterZ - Math.sin(ang) * rr;
      const yTop = 0.95 + k * 0.67 + (rnd() - 0.5) * 0.03;
      const wallH = 2.4 + k * 0.18;
      const [pr, pg, pb] = jitterColorRgb(rnd, 0.10, 4);
      parodosGeos.push(tintGeoVerticalAO(makeBoxGeo(1.42, wallH, 1.02, px, yTop - wallH * 0.5, pz, 0, ang - Math.PI * 0.5, 0), pr * 0.98, pg * 0.96, pb * 0.92, 0.84, 1.02));
      parodosCapGeos.push(tintGeo(makeBoxGeo(1.48, 0.18, 1.16, px, yTop + 0.09, pz, 0, ang - Math.PI * 0.5, 0), pr * 1.02, pg * 1.00, pb * 0.96));
    }
  }

  // =========================================================================
  // 3. 406 BCE STORYTELLING PROPS (ALL castShadow = false, merged cleanly!)
  //    Sparse flattened colored wool seat-pads (ZERO grey river-pebble blobs!),
  //    woven wicker baskets & lathed clay wine jugs!
  // =========================================================================
  const dyeMats = [
    new THREE.MeshStandardNodeMaterial({ color: 0x8e4238, roughness: 0.96, metalness: 0.0 }), // Rich madder crimson wool pad/cloak
    new THREE.MeshStandardNodeMaterial({ color: 0xa67c3b, roughness: 0.96, metalness: 0.0 }), // Warm saffron-ochre wool pad/cloak
    new THREE.MeshStandardNodeMaterial({ color: 0x3f566b, roughness: 0.96, metalness: 0.0 }), // Aegean woad-indigo wool pad/cloak
    new THREE.MeshStandardNodeMaterial({ color: 0x556343, roughness: 0.96, metalness: 0.0 }), // Attic olive-moss wool pad/cloak
    new THREE.MeshStandardNodeMaterial({ color: 0x9c7b58, roughness: 0.96, metalness: 0.0 }), // Warm dyed camel-ochre pad/cloak
    new THREE.MeshStandardNodeMaterial({ color: 0xc2b39a, roughness: 0.96, metalness: 0.0 }), // Undyed Attic cream-wool cloak/cushion
  ];
  const dyeGeos = dyeMats.map(() => []);
  const wickerMat = new THREE.MeshStandardNodeMaterial({ color: 0x9e8760, roughness: 0.96, metalness: 0.0 });
  const leatherMat = new THREE.MeshStandardNodeMaterial({ color: 0x614734, roughness: 0.90, metalness: 0.0 });
  const terraBowlMat = new THREE.MeshStandardNodeMaterial({ color: 0x94715b, roughness: 0.90, metalness: 0.0 });
  const wickerGeos = [];
  const leatherGeos = [];
  const terraBowlGeos = [];

  // Helper: build a flattened, gently creased rectangular folded wool seat-pad (NEVER a round grey pebble!)
  const makeFlatWoolPadGeo = (w, h, d, x, y, z, yaw, seed) => {
    const gP = new THREE.BoxGeometry(w, h, d, 4, 2, 4);
    const pos = gP.attributes.position;
    for (let vi = 0; vi < pos.count; vi++) {
      let vx = pos.getX(vi), vy = pos.getY(vi), vz = pos.getZ(vi);
      const nx = vx / (w * 0.5), nz = vz / (d * 0.5);
      // Softly round perimeter edges & add subtle woven-cloth crease without bulging into a stone
      const edgeTaper = 1.0 - 0.28 * Math.max(0, nx * nx + nz * nz - 0.85);
      const crease = 0.008 * Math.sin(vx * 14.0 + seed) * Math.cos(vz * 11.0 - seed);
      if (vy > 0) vy = vy * Math.max(0.45, edgeTaper) + crease;
      pos.setXYZ(vi, vx, vy, vz);
    }
    gP.computeVertexNormals();
    if (yaw) gP.rotateY(yaw);
    gP.translate(x, y + h * 0.46, z);
    return gP;
  };

  // Helper: build a folded Attic wool himation cloak draped across a bench top and hanging softly down over the front edge
  // (breaks up the stark dark horizontal shadow strips on unoccupied bench ends & aisle margins in 08!)
  const makeDrapedCloakGeo = (w, d, drop, x, y, z, yaw, seed) => {
    const topPad = makeFlatWoolPadGeo(w, 0.056, d, 0, 0, 0, 0, seed);
    const flap = new THREE.BoxGeometry(w * 0.92, drop, 0.048, 4, 3, 1);
    const fPos = flap.attributes.position;
    for (let vi = 0; vi < fPos.count; vi++) {
      let fx = fPos.getX(vi), fy = fPos.getY(vi), fz = fPos.getZ(vi);
      const tDown = (drop * 0.5 - fy) / Math.max(0.05, drop); // 0 top .. 1 hem
      const pleat = 0.014 * Math.sin(fx * 18.0 + seed) * (0.4 + 0.6 * tDown);
      fz += pleat + tDown * 0.025;
      fx *= 1.0 - tDown * 0.08;
      fPos.setXYZ(vi, fx, fy, fz);
    }
    flap.computeVertexNormals();
    flap.translate(0, -drop * 0.46 + 0.024, d * 0.48);
    const merged = mergeGeometries([topPad, flap], false);
    if (yaw) merged.rotateY(yaw);
    merged.translate(x, y, z);
    return merged;
  };

  // Pre-build a genuine lathed classical Attic clay wine oinochoe/amphora profile (NO bare orange cylinders!)
  const jugPts = [
    new THREE.Vector2(0.01, 0.00),
    new THREE.Vector2(0.075, 0.00),
    new THREE.Vector2(0.062, 0.03),
    new THREE.Vector2(0.115, 0.11),
    new THREE.Vector2(0.122, 0.19),
    new THREE.Vector2(0.078, 0.26),
    new THREE.Vector2(0.044, 0.31),
    new THREE.Vector2(0.056, 0.35),
    new THREE.Vector2(0.038, 0.35),
  ];
  const basketPts = [
    new THREE.Vector2(0.01, 0.00),
    new THREE.Vector2(0.13, 0.00),
    new THREE.Vector2(0.17, 0.11),
    new THREE.Vector2(0.19, 0.22),
    new THREE.Vector2(0.20, 0.26),
    new THREE.Vector2(0.175, 0.26),
    new THREE.Vector2(0.14, 0.14),
    new THREE.Vector2(0.01, 0.12),
  ];

  // Scatter ~34 restrained, grounded 406 BCE props across benches (cushions, baskets, clay wine jugs)
  let propCount = 0;
  for (let tries = 0; tries < 220 && propCount < 34; tries++) {
    const uCenter = 0.5 + (rnd() + rnd() - 1.0) * 0.42;
    const ang = aStart + Math.max(0.04, Math.min(0.96, uCenter)) * tierSpan;
    if (isNearAisle(ang, 0.048)) continue;
    const tPick = rnd() < 0.70 ? Math.floor(rnd() * 8) : (8 + Math.floor(rnd() * 7));
    const tier = tiers[Math.min(tiers.length - 1, tPick)];
    const rProp = tier.rMid + curvOff(ang, tier.idx) + (rnd() - 0.5) * 0.18;
    const px = Math.cos(ang) * rProp;
    const pz = bowlCenterZ - Math.sin(ang) * rProp;
    const py = tier.seatTopY + 0.005;
    const yaw = ang - Math.PI * 0.5 + (rnd() - 0.5) * 0.65;

    const roll = rnd();
    if (roll < 0.58) {
      // Flattened folded colored wool seat-pad resting squarely on timber bench (ZERO grey river-pebble blobs!)
      const dIdx = Math.floor(rnd() * dyeMats.length);
      const rPillow = tier.rInner + 0.36 + curvOff(ang, tier.idx) + (rnd() - 0.5) * 0.08;
      const bx = Math.cos(ang) * rPillow;
      const bz = bowlCenterZ - Math.sin(ang) * rPillow;
      const cw = 0.44 + rnd() * 0.12;
      const cd = 0.34 + rnd() * 0.07;
      const ch = 0.052 + rnd() * 0.018;
      dyeGeos[dIdx].push(makeFlatWoolPadGeo(cw, ch, cd, bx, py, bz, yaw, tries * 1.7));
    } else if (roll < 0.82) {
      // Authentic tapered hollow reed picnic basket (LatheGeometry!)
      const bg = new THREE.LatheGeometry(basketPts, 10);
      const bSc = 0.85 + rnd() * 0.25;
      bg.scale(bSc, bSc, bSc);
      bg.translate(px, py, pz);
      wickerGeos.push(bg);
    } else {
      // Authentic lathed Attic clay oinochoe wine jug resting beside seat (NO river-pebble blobs!)
      const jg = new THREE.LatheGeometry(jugPts, 10);
      const jSc = 0.85 + rnd() * 0.25;
      jg.scale(jSc, jSc, jSc);
      jg.translate(px, py, pz);
      terraBowlGeos.push(jg);
    }
    propCount++;
  }

  // Round 27 [08 tier leap]: Break up empty dark bench strips flanking every radial stair aisle & outer wings
  // with 56 naturally scattered seat cushions & folded himatia cloaks draping over the front bench nosing!
  {
    let cloakIdx = 0;
    for (let t = 0; t < Math.min(14, tiers.length); t++) {
      const tier = tiers[t];
      // Place 2–4 organic cushions/draped cloaks per tier right on aisle-adjacent bench ends & outer left-wing gaps
      const aisleSamples = [];
      for (const af of aisleFracs) {
        if (rnd() < 0.48) aisleSamples.push(af - (0.020 + rnd() * 0.016));
        if (rnd() < 0.48) aisleSamples.push(af + (0.020 + rnd() * 0.016));
      }
      // Also break up the far-left & far-right visible wedges (u in 0.03..0.11 & 0.89..0.96)
      if (rnd() < 0.72) aisleSamples.push(0.035 + rnd() * 0.075);
      if (rnd() < 0.45) aisleSamples.push(0.895 + rnd() * 0.065);

      for (const uFrac of aisleSamples) {
        if (cloakIdx >= 58) break;
        const ang = aStart + Math.max(0.022, Math.min(0.978, uFrac)) * tierSpan;
        if (isNearAisle(ang, 0.017)) continue;
        const rSeat = tier.rInner + 0.34 + curvOff(ang, tier.idx) + (rnd() - 0.5) * 0.06;
        const bx = Math.cos(ang) * rSeat;
        const bz = bowlCenterZ - Math.sin(ang) * rSeat;
        const py = tier.seatTopY + 0.006;
        // Face radially inward toward the orchestra (+Z in local box space maps to (-cos(ang), +sin(ang)) at yaw = ang - PI/2!)
        const yawInward = ang - Math.PI * 0.5 + (rnd() - 0.5) * 0.24;
        // Weighted toward warm undyed cream-wool & ochre/madder/indigo/olive cloaks that break up dark benches naturally
        const dIdx = rnd() < 0.36 ? 5 : Math.floor(rnd() * dyeMats.length);
        if (rnd() < 0.56) {
          // Draped folded wool cloak hanging softly over the front bench nosing!
          const cw = 0.54 + rnd() * 0.22;
          const cd = 0.38 + rnd() * 0.08;
          const drop = 0.19 + rnd() * 0.08;
          dyeGeos[dIdx].push(makeDrapedCloakGeo(cw, cd, drop, bx, py, bz, yawInward, cloakIdx * 2.3 + t));
        } else {
          // Folded wool seat cushion left saving a seat beside the aisle
          const cw = 0.46 + rnd() * 0.14;
          const cd = 0.36 + rnd() * 0.07;
          const ch = 0.062 + rnd() * 0.022;
          dyeGeos[dIdx].push(makeFlatWoolPadGeo(cw, ch, cd, bx, py, bz, yawInward, cloakIdx * 3.1 + t));
        }
        cloakIdx++;
      }
    }
  }

  // Dry Attic grass tufts, creeping wild thyme & limestone pebbles in upper-tier cracks & rim joints!
  const grassMat = new THREE.MeshStandardNodeMaterial({ color: 0x8f814f, roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide });
  const thymeMat = new THREE.MeshStandardNodeMaterial({ color: 0x5c6943, roughness: 0.92, metalness: 0.0 });
  const grassGeos = [];
  const thymeGeos = [];
  for (let k = 0; k < 88; k++) {
    const onRim = k < 34;
    const ang = aStart + rnd() * tierSpan;
    let rG, yG;
    if (onRim) {
      rG = rimR + curvOff(ang, 15) + (rnd() - 0.35) * 1.1;
      yG = rimY + 0.16;
    } else {
      const ut = tiers[9 + Math.floor(rnd() * 6)];
      rG = ut.rInner + curvOff(ang, ut.idx) + rnd() * 0.45;
      yG = ut.yTop + 0.02;
    }
    const gx = Math.cos(ang) * rG;
    const gz = bowlCenterZ - Math.sin(ang) * rG;
    if (k % 3 === 0) {
      // Low dusty olive-sage wild thyme tuft
      const th = new THREE.DodecahedronGeometry(0.14 + rnd() * 0.12, 0);
      th.scale(1.3, 0.52, 1.15);
      th.rotateY(rnd() * Math.PI);
      th.translate(gx, yG + 0.05, gz);
      thymeGeos.push(th);
    } else {
      // Crossed golden-dry Attic grass blades sprouting from masonry cracks
      const gh = 0.22 + rnd() * 0.20;
      const gw = 0.24 + rnd() * 0.16;
      const gyaw = rnd() * Math.PI;
      grassGeos.push(makeBoxGeo(gw, gh, 0.025, gx, yG + gh * 0.42, gz, (rnd() - 0.5) * 0.25, gyaw, (rnd() - 0.5) * 0.25));
      grassGeos.push(makeBoxGeo(gw * 0.9, gh * 0.85, 0.025, gx, yG + gh * 0.38, gz, (rnd() - 0.5) * 0.25, gyaw + 1.15, (rnd() - 0.5) * 0.25));
    }
  }

  // Merge all Koilon, Proedria, Diazoma, Stair & Storytelling batches cleanly!
  const addMerged = (geos, mat, opts) => {
    const m = mergeToMesh(geos, mat, opts);
    if (m) g.add(m);
  };
  addMerged(backingCoreGeos, backingCoreMat, { castShadow: false, receiveShadow: true, name: 'theatre:koilon-backing-core' });
  stoneBatches.forEach((b, idx) => addMerged(b.geos, b.mat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: `theatre:ashlar-risers-${idx}` }));
  timberBatches.forEach((b, idx) => addMerged(b.geos, b.mat, { castShadow: idx < 3, receiveShadow: true, keepVertexColors: true, name: `theatre:ikria-planks-${idx}` }));
  addMerged(joistGeos, timberBatches[3].mat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:ikria-cross-bearers' });
  addMerged(proedriaWoodGeos, proedriaWoodMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:wooden-proedria-seats' });
  addMerged(proedriaTrimGeos, proedriaTrimWoodMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:wooden-proedria-trim' });
  addMerged(diazomaPavingGeos, stairDustyMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:diazoma-paving' });
  addMerged(diazomaCopingGeos, capStoneMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:diazoma-coping-stelai' });
  addMerged(diazomaBronzeGeos, patBronze, { castShadow: false, receiveShadow: true, name: 'theatre:diazoma-votive-tripods' });
  addMerged(rimCopingGeos, capStoneMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:koilon-rim-coping' });
  addMerged(stairWornGeos, capStoneMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:klimakes-stairs-worn' });
  addMerged(stairDustyGeos, stairDustyMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:klimakes-stairs-dusty' });
  addMerged(stairCheekGeos, stoneBatches[3].mat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:klimakes-drain-cheeks' });
  addMerged(parodosGeos, analemmaPorosMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:parodos-analemmata' });
  addMerged(parodosCapGeos, capStoneMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:parodos-coping' });
  dyeGeos.forEach((dg, idx) => addMerged(dg, dyeMats[idx], { castShadow: false, receiveShadow: true, name: `theatre:spectator-cushions-${idx}` }));
  addMerged(wickerGeos, wickerMat, { castShadow: false, receiveShadow: true, name: 'theatre:spectator-baskets' });
  addMerged(leatherGeos, leatherMat, { castShadow: false, receiveShadow: true, name: 'theatre:spectator-wineskins-sandals' });
  addMerged(terraBowlGeos, terraBowlMat, { castShadow: false, receiveShadow: true, name: 'theatre:spectator-fig-bowls' });
  addMerged(grassGeos, grassMat, { castShadow: false, receiveShadow: true, name: 'theatre:koilon-wild-grass' });
  addMerged(thymeGeos, thymeMat, { castShadow: false, receiveShadow: true, name: 'theatre:koilon-wild-thyme' });

  // =========================================================================
  // 4. CARVED SUNKEN EURIPOS DRAIN CHANNEL + BRIDGE SLABS + THYMELE ALTAR
  // =========================================================================
  {
    const eurCurbGeos = [];
    const eurFloorGeos = [];
    const eurBridgeGeos = [];
    const eSegs = 32;
    const rEurMid = 11.15;
    for (let s = 0; s < eSegs; s++) {
      const t0 = aStart - 0.04 + (s / eSegs) * (tierSpan + 0.08);
      const t1 = aStart - 0.04 + ((s + 1) / eSegs) * (tierSpan + 0.08);
      const tm = (t0 + t1) * 0.5;
      const yaw = tm - Math.PI * 0.5;
      const segLen = rEurMid * (t1 - t0) + 0.03;
      const [er, eg, eb] = jitterColorRgb(rnd, 0.12, 4);
      // Inner orchestra rim curb (low lip bordering beaten earth)
      const rIn = rEurMid - 0.44;
      eurCurbGeos.push(tintGeo(makeBoxGeo(segLen - 0.02, 0.28, 0.26, Math.cos(tm) * rIn, 0.20, bowlCenterZ - Math.sin(tm) * rIn, 0, yaw, 0), er, eg, eb));
      // Outer koilon base curb
      const rOut = rEurMid + 0.44;
      eurCurbGeos.push(tintGeo(makeBoxGeo(segLen - 0.02, 0.32, 0.28, Math.cos(tm) * rOut, 0.22, bowlCenterZ - Math.sin(tm) * rOut, 0, yaw, 0), er * 0.96, eg * 0.96, eb * 0.95));
      // Recessed sunken wet-stone channel floor between inner & outer curbs
      eurFloorGeos.push(makeBoxGeo(segLen + 0.02, 0.12, 0.66, Math.cos(tm) * rEurMid, 0.08, bowlCenterZ - Math.sin(tm) * rEurMid, 0, yaw, 0));
    }
    // 5 Heavy carved limestone bridging slabs spanning the euripos gutter at every klimax stair aisle!
    for (const frac of aisleFracs) {
      const ang = aStart + frac * tierSpan;
      eurBridgeGeos.push(tintGeo(
        makeBoxGeo(1.36, 0.16, 1.18, Math.cos(ang) * rEurMid, 0.30, bowlCenterZ - Math.sin(ang) * rEurMid, 0, ang - Math.PI * 0.5, 0),
        0.96, 0.94, 0.90
      ));
    }
    addMerged(eurCurbGeos, capStoneMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:euripos-curbs' });
    addMerged(eurFloorGeos, euriposWetMat, { castShadow: false, receiveShadow: true, name: 'theatre:euripos-channel' });
    addMerged(eurBridgeGeos, capStoneMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'theatre:euripos-bridges' });

    // Central Carved Stone Thymele Altar of Dionysus in Orchestra Center (0, 0.22, 4.4)
    const thyX = 0.0, thyZ = 4.4, thyY = 0.22;
    const thyStoneGeos = [];
    const s1 = new THREE.CylinderGeometry(1.18, 1.24, 0.18, 20); s1.translate(thyX, thyY + 0.09, thyZ); thyStoneGeos.push(s1);
    const s2 = new THREE.CylinderGeometry(0.92, 0.96, 0.16, 20); s2.translate(thyX, thyY + 0.26, thyZ); thyStoneGeos.push(s2);
    const drum = new THREE.CylinderGeometry(0.58, 0.62, 0.88, 16); drum.translate(thyX, thyY + 0.78, thyZ); thyStoneGeos.push(drum);
    const cap = new THREE.CylinderGeometry(0.72, 0.64, 0.16, 16); cap.translate(thyX, thyY + 1.28, thyZ); thyStoneGeos.push(cap);
    addMerged(thyStoneGeos, capStoneMat, { castShadow: false, receiveShadow: true, name: 'theatre:thymele-altar-stone' });
    // Patinated bronze offering bowl + warm glowing embers on top of Thymele altar
    const bowlM = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.20, 14), patBronze);
    bowlM.position.set(thyX, thyY + 1.44, thyZ);
    bowlM.castShadow = false; bowlM.userData.castShadow = false; bowlM.receiveShadow = true;
    g.add(bowlM);
    const emberMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b1508, emissive: 0xff4c0a, emissiveIntensity: 1.9, roughness: 0.92 });
    const emberM = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), emberMat);
    emberM.scale.set(1.0, 0.35, 1.0);
    emberM.position.set(thyX, thyY + 1.52, thyZ);
    emberM.castShadow = false; emberM.userData.castShadow = false;
    g.add(emberM);
  }

  // Articulated 5th-c. TIMBER SKENE, PROSKENION & PROJECTING PARASKENIA WINGS on stepped stone foundation (+Z)
  // Sun-aged dusty classical fresco tones (muted mineral indigo-slate, weathered Pompeian rose, dusty ochre — ZERO Lego primaries!)
  const blueBackdrop = marbleMaterial({ variant: 'egyptian_blue', tint: 0x4b5c6b });
  const skeneTimber = marbleMaterial({ variant: 'timber', tint: 0x846242 });
  const ochre = marbleMaterial({ variant: 'ochre_gold', tint: 0xaa8e62 });
  const skeneRed = marbleMaterial({ variant: 'cinnabar_red', tint: 0x7c4a3e });
  const terracotta = monumentTiledRoofMaterial(0xb57250);
  const terracottaDark = monumentTiledRoofMaterial(0xa06040);
  const trimStone = marbleMaterial({ variant: 'pentelic', tint: 0xd8c8ae });
  const bronze = bronzeMaterial();

  const skeneZ = 21.0;
  const skeneW = 22.0;
  const skeneD = 5.4;
  const skeneH = 5.6;

  // Stepped stone foundation platform + articulated ashlar retaining wall with buttresses & coping facing Sanctuary court!
  addBox(g, skeneW + 12.0, 10.5, skeneD + 5.2, 0, -5.25, skeneZ, poros, false);
  {
    const retGeos = [];
    const capGeos = [];
    const retZ = skeneZ + (skeneD + 5.2) * 0.5;
    const retW = skeneW + 12.0;
    // Dressed retaining buttress piers across the entire South retaining face (clean monumental ashlar terrace behind Reclining Dionysus!)
    for (let i = 0; i <= 6; i++) {
      const bx = -retW * 0.46 + (i / 6) * (retW * 0.92);
      retGeos.push(makeBoxGeo(1.05, 8.8, 0.65, bx, -4.5, retZ + 0.28));
      capGeos.push(makeBoxGeo(1.26, 0.24, 0.88, bx, -0.02, retZ + 0.32));
    }
    // Overhanging Pentelic coping & horizontal drafted stringcourse across the retaining terrace
    capGeos.push(makeBoxGeo(retW + 0.6, 0.26, 0.72, 0, -0.02, retZ + 0.10));
    capGeos.push(makeBoxGeo(retW + 0.4, 0.16, 0.48, 0, -2.15, retZ + 0.06));
    const rM = mergeToMesh(retGeos, poros, { castShadow: false, receiveShadow: true, name: 'theatre:skene-retaining-buttresses' });
    const cM = mergeToMesh(capGeos, trimStone, { castShadow: false, receiveShadow: true, name: 'theatre:skene-retaining-coping' });
    if (rM) g.add(rM);
    if (cM) g.add(cM);
  }
  addBox(g, skeneW + 3.6, 0.55, skeneD + 3.2, 0, 0.15, skeneZ, poros);
  addBox(g, skeneW + 2.2, 0.45, skeneD + 2.0, 0, 0.65, skeneZ, trimStone);
  const floorY = 0.88;

  // Main timber skene stage-house core with stepped timber dado & horizontal batten mouldings
  addBox(g, skeneW - 0.8, skeneH, skeneD - 0.6, 0, floorY + skeneH * 0.5, skeneZ, timber);
  addWallArchitecturalRelief(g, skeneW - 0.8, skeneD - 0.6, skeneH, floorY, poros, trimStone, {
    orthostateH: 0.95, courseStep: 1.4, dentils: false, offsetZ: skeneZ,
  });

  // Orchestra-facing (-Z) & South viewer-facing (+Z) proskenion carved timber colonnades, royal stairs & framed pinakes!
  for (const sgn of [-1, 1]) {
    const faceZ = skeneZ + sgn * (skeneD * 0.5 - 0.25);
    const colZ = skeneZ + sgn * (skeneD * 0.5 + 0.72);
    // Painted deep mineral Egyptian-blue scenic frieze backdrop
    addBox(g, skeneW - 1.6, skeneH - 1.0, 0.14, 0, floorY + skeneH * 0.52, faceZ + sgn * 0.02, blueBackdrop, false);

    // 3 Recessed Stage Doors (Central Royal Door + 2 flanking doors)
    addRecessedPortal(g, 2.5, 3.8, 0, floorY, faceZ + sgn * 0.06, sgn > 0 ? 0 : Math.PI, trimStone, skeneTimber, bronze);
    addRecessedPortal(g, 1.75, 3.1, -6.2, floorY, faceZ + sgn * 0.06, sgn > 0 ? 0 : Math.PI, trimStone, skeneTimber, bronze);
    addRecessedPortal(g, 1.75, 3.1, 6.2, floorY, faceZ + sgn * 0.06, sgn > 0 ? 0 : Math.PI, trimStone, skeneTimber, bronze);

    // Central Royal Doorway 3-step stone approach stairs descending toward orchestra & South court
    for (let st = 0; st < 3; st++) {
      const sw = 3.4 + st * 0.55;
      const sh = 0.24;
      const sy = floorY - (st + 0.5) * sh;
      const sz = faceZ + sgn * (0.95 + st * 0.42);
      addBox(g, sw, sh, 0.46, 0, sy, sz, trimStone);
    }

    // Framed painted cinnabar-red & ochre theatrical pinakes panels with projecting carved wooden mouldings
    const pinFrameGeos = [];
    for (const [px, pw, panelMat] of [[-3.2, 2.2, skeneRed], [3.2, 2.2, skeneRed], [-9.0, 2.0, ochre], [9.0, 2.0, ochre]]) {
      addBox(g, pw, 2.4, 0.14, px, floorY + 2.65, faceZ + sgn * 0.06, panelMat, false);
      // Carved moulded frame (top, bottom, left, right + miniature cornice hood)
      pinFrameGeos.push(
        makeBoxGeo(pw + 0.30, 0.16, 0.24, px, floorY + 3.92, faceZ + sgn * 0.10),
        makeBoxGeo(pw + 0.42, 0.12, 0.30, px, floorY + 4.08, faceZ + sgn * 0.14),
        makeBoxGeo(pw + 0.30, 0.16, 0.24, px, floorY + 1.38, faceZ + sgn * 0.10),
        makeBoxGeo(0.16, 2.66, 0.24, px - pw * 0.5 - 0.07, floorY + 2.65, faceZ + sgn * 0.10),
        makeBoxGeo(0.16, 2.66, 0.24, px + pw * 0.5 + 0.07, floorY + 2.65, faceZ + sgn * 0.10),
      );
    }
    const pfMesh = mergeToMesh(pinFrameGeos, skeneTimber, { castShadow: false, receiveShadow: true });
    if (pfMesh) g.add(pfMesh);

    // 8 Carved Timber Proskenion Pillars on stepped stone plinths with moulded timber capitals & brackets
    const pilStoneGeos = [];
    const pilWoodGeos = [];
    for (let i = 0; i < 8; i++) {
      const cx = -skeneW * 0.46 + (i / 7) * (skeneW * 0.92);
      pilStoneGeos.push(
        makeBoxGeo(0.64, 0.20, 0.64, cx, floorY + 0.10, colZ),
        makeBoxGeo(0.50, 0.16, 0.50, cx, floorY + 0.28, colZ),
      );
      // Chamfered shaft + necking collar + stepped timber capital + projecting corbel bracket
      pilWoodGeos.push(
        makeBoxGeo(0.36, skeneH - 0.72, 0.36, cx, floorY + 0.36 + (skeneH - 0.72) * 0.5, colZ),
        makeBoxGeo(0.46, 0.14, 0.46, cx, floorY + skeneH - 0.32, colZ),
        makeBoxGeo(0.64, 0.20, 0.64, cx, floorY + skeneH - 0.14, colZ),
        makeBoxGeo(0.28, 0.24, 0.95, cx, floorY + skeneH - 0.02, colZ - sgn * 0.22),
      );
    }
    // Overhanging timber architrave beam & carved frieze fascia
    pilWoodGeos.push(makeBoxGeo(skeneW + 1.0, 0.46, 0.62, 0, floorY + skeneH + 0.18, colZ));
    const psM = mergeToMesh(pilStoneGeos, trimStone, { castShadow: true, receiveShadow: true });
    const pwM = mergeToMesh(pilWoodGeos, skeneTimber, { castShadow: true, receiveShadow: true });
    if (psM) g.add(psM);
    if (pwM) g.add(pwM);
  }

  // Coffered timber proskenion porch ceiling + 3D corrugated terracotta gabled roof with imbrex ribs & palmette antefixes!
  const skeneRoofY = floorY + skeneH + 0.40;
  addCofferedPorticoCeiling(g, skeneW + 0.4, skeneD + 1.8, skeneRoofY - 0.12, timber, timber, { offsetZ: skeneZ, step: 2.2 });
  const skeneRoofGrp = add3DTiledRoof(g, skeneW + 1.2, skeneD + 2.2, skeneRoofY, 2.05, terracotta, trimStone, {
    axis: 'X', overhang: 0.62, antefixes: true, acroteria: true, darkRoofMat: terracottaDark, timberMat: timber,
  });
  skeneRoofGrp.position.z = skeneZ;

  // Projecting Stage-Wing PARASKENIA flanking both ±X ends of the skene (projecting toward orchestra -Z!)
  const paraW = 4.6, paraD = 5.2, paraH = skeneH - 0.4;
  for (const side of [-1, 1]) {
    const pg = new THREE.Group();
    pg.position.set(side * (skeneW * 0.5 + paraW * 0.42), 0, skeneZ - 2.6);
    addBox(pg, paraW + 0.9, 0.55, paraD + 0.9, 0, 0.15, 0, poros);
    addBox(pg, paraW + 0.4, 0.45, paraD + 0.4, 0, 0.65, 0, trimStone);
    // Solid outer & back walls + open colonnaded front toward orchestra (-Z)
    addBox(pg, 0.52, paraH, paraD, side * (paraW * 0.5 - 0.26), floorY + paraH * 0.5, 0, timber);
    addBox(pg, paraW, paraH, 0.52, 0, floorY + paraH * 0.5, paraD * 0.5 - 0.26, timber);
    // Front 3 timber proskenion pillars facing the orchestra
    for (let k = 0; k < 3; k++) {
      const px = -paraW * 0.36 + (k / 2) * (paraW * 0.72);
      addBox(pg, 0.52, 0.24, 0.52, px, floorY + 0.12, -paraD * 0.5 + 0.35, trimStone);
      addBox(pg, 0.34, paraH - 0.4, 0.34, px, floorY + paraH * 0.5, -paraD * 0.5 + 0.35, timber);
      addBox(pg, 0.54, 0.20, 0.54, px, floorY + paraH - 0.14, -paraD * 0.5 + 0.35, timber);
    }
    addBox(pg, paraW + 0.4, 0.40, paraD + 0.4, 0, floorY + paraH + 0.18, 0, timber);
    add3DTiledRoof(pg, paraW, paraD, floorY + paraH + 0.38, 1.35, terracotta, trimStone, {
      axis: 'Z', overhang: 0.48, antefixes: true, acroteria: true, darkRoofMat: terracottaDark, timberMat: timber,
    });
    g.add(pg);
  }

  // (Legacy orchestra-curb/drain removed — replaced by carved sunken Euripos drain channel + stone bridge slabs above!)

  // Theatrical Prop & Mask Racks flanking both ends of the Skene (facing South Sanctuary court in V6!)
  {
    const maskWhite = marbleMaterial({ variant: 'parian', tint: 0xefe6d5 });
    const maskTerra = marbleMaterial({ variant: 'terracotta', tint: 0xc97b52 });
    const maskOchre = marbleMaterial({ variant: 'ochre_gold', tint: 0xdca54a });
    const costumeCrimson = marbleMaterial({ variant: 'cinnabar_red', tint: 0x9b2c24 });
    const costumePurple = marbleMaterial({ variant: 'egyptian_blue', tint: 0x5c2f63 });
    const ivyGreen = new THREE.MeshStandardNodeMaterial({ color: 0x2c4b1e, roughness: 0.84, metalness: 0.0 });
    const darkMouth = new THREE.MeshStandardNodeMaterial({ color: 0x231610, roughness: 0.92, metalness: 0.0 });

    for (const side of [-1, 1]) {
      const rack = new THREE.Group();
      rack.position.set(side * (skeneW * 0.5 + 3.6), 0.12, skeneZ + 2.8);
      rack.rotation.y = side * -0.24;

      // Cedar A-frame prop & mask rack (vertical posts, crossbars, lower prop shelf)
      const frameGeos = [
        makeBoxGeo(0.14, 2.35, 0.14, -1.65, 1.18, 0),
        makeBoxGeo(0.14, 2.35, 0.14, 1.65, 1.18, 0),
        makeBoxGeo(3.65, 0.12, 0.14, 0, 2.22, 0),
        makeBoxGeo(3.50, 0.10, 0.12, 0, 1.48, 0),
        makeBoxGeo(3.55, 0.09, 0.72, 0, 0.68, 0),
        // Angled A-frame stability feet
        makeBoxGeo(0.12, 0.12, 0.96, -1.65, 0.08, 0),
        makeBoxGeo(0.12, 0.12, 0.96, 1.65, 0.08, 0),
      ];
      const fMesh = mergeToMesh(frameGeos, skeneTimber, { castShadow: false, receiveShadow: true });
      if (fMesh) rack.add(fMesh);

      // 6 Painted Classical Tragic & Comic Theatre Masks hanging along the upper & middle rails!
      const maskSpecs = [
        { x: -1.15, y: 1.92, mat: maskWhite },
        { x: -0.45, y: 1.94, mat: maskTerra },
        { x: 0.25,  y: 1.90, mat: maskOchre },
        { x: 0.95,  y: 1.93, mat: maskWhite },
        { x: -0.82, y: 1.24, mat: maskTerra },
        { x: 0.55,  y: 1.22, mat: maskOchre },
      ];
      for (const ms of maskSpecs) {
        const face = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), ms.mat);
        face.scale.set(0.86, 1.18, 0.52);
        face.position.set(ms.x, ms.y, 0.10);
        face.castShadow = false; face.userData.castShadow = false;
        rack.add(face);
        // Open tragic/comic mouth aperture
        const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.08), darkMouth);
        mouth.position.set(ms.x, ms.y - 0.10, 0.20);
        mouth.castShadow = false; mouth.userData.castShadow = false;
        rack.add(mouth);
      }

      // Wooden stage drums (tympana) resting on the lower prop shelf
      for (const dx of [-1.0, -0.35]) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 14), maskOchre);
        drum.rotation.z = Math.PI * 0.5 - 0.35;
        drum.position.set(dx, 0.98, 0.05);
        drum.castShadow = false; drum.userData.castShadow = false;
        rack.add(drum);
      }

      // Draped Saffron, Crimson & Tyrian-Purple Stage Costumes hanging on the right bay!
      const robe1 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.35, 0.24), side < 0 ? costumeCrimson : costumePurple);
      robe1.position.set(1.18, 1.46, 0.02);
      robe1.castShadow = false; robe1.userData.castShadow = false;
      rack.add(robe1);
      const robe2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.18, 0.22), maskOchre);
      robe2.position.set(0.18, 0.88, -0.10);
      robe2.castShadow = false; robe2.userData.castShadow = false;
      rack.add(robe2);

      // Leaning Dionysian Thyrsi (fennel staffs crowned with ivy & pine-cone finials!)
      for (let t = 0; t < 3; t++) {
        const tx = -1.42 + t * 0.22;
        const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.55, 6), skeneTimber);
        staff.position.set(tx, 1.25, 0.36);
        staff.rotation.x = -0.16;
        staff.rotation.z = (t - 1) * 0.08;
        staff.castShadow = false; staff.userData.castShadow = false;
        rack.add(staff);
        const cone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), ivyGreen);
        cone.position.set(tx + (t - 1) * 0.09, 2.52, 0.16);
        cone.castShadow = false; cone.userData.castShadow = false;
        rack.add(cone);
      }

      g.add(rack);
    }
  }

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

/** Build the Odeion of Pericles (62.4 x 68.6 m hypostyle music hall on a monumental level ashlar analemma terrace
 *  with battered retaining walls, buttresses, terrace parapets, West & South access staircases, Doric portico & pyramidal roof). */
function buildOdeionOfPericles() {
  const spec = MONUMENTS_406BCE.odeion_pericles;
  const W = spec.W, L = spec.L;
  // Sample full footprint + terrace perimeter so upslope NW columns & windows sit cleanly ABOVE the Acropolis South Slope!
  const g = makeSiteGroup('OdeionOfPericles', spec.enu, spec.bearingDeg, 0.5, { W: W + 4.4, L: L + 4.4, clearY: 0.48 });
  const poros = marbleMaterial({ variant: 'poros' });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd4c5ab });
  const terracotta = monumentTiledRoofMaterial(0xb57250);
  const terracottaDark = monumentTiledRoofMaterial(0xa06040);
  const timber = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const wallH = 8.4;
  // Monumental battered ashlar limestone retaining terrace (`analemma`) extending cleanly down to hMin - 2.6m,
  // with dressed retaining buttress piers, stone coping courses & terrace parapet leaving wide stair portals on West (-X) & South (+Z)!
  const terraceW = W + 4.8;
  const terraceL = L + 4.8;
  addFoundationPodium(g, terraceW, terraceL, 14.5, -0.92, poros, {
    buttresses: true,
    buttressPitch: 9.0,
    parapet: true,
    parapetGaps: [
      { side: '-X', center: 0, width: 7.8 }, // West Ceremonial Staircase opening facing Theatre & Sanctuary court!
      { side: '+Z', center: 0, width: 8.4 }, // South Grand Staircase opening!
    ],
  });
  // Paved Pentelic stone terrace promenade apron wrapping the 3-step crepidoma
  addBox(g, terraceW + 1.8, 0.16, terraceL + 1.8, 0, -0.84, 0, pentelic, false);
  addSteppedCrepidoma(g, W + 0.8, L + 0.8, 0.0, 3, 0.30, 0.42, pentelic);

  // West Ceremonial Staircase (-X portal, directly facing Theatre of Dionysus & Sanctuary court in V6!)
  addGroundConnectingStaircase(g, {
    startX: -(terraceW * 0.5 + 1.05), startY: -0.78, startZ: 0,
    dirX: -1, dirZ: 0, width: 6.6, stepH: 0.24, tread: 0.40,
    stepMat: pentelic, wallMat: poros,
    name: 'OdeionOfPericles:west-staircase',
  });
  // South Grand Staircase (+Z main entrance descending cleanly down the tall downslope retaining wall!)
  addGroundConnectingStaircase(g, {
    startX: 0, startY: -0.78, startZ: terraceL * 0.5 + 1.05,
    dirX: 0, dirZ: 1, width: 7.4, stepH: 0.24, tread: 0.40,
    stepMat: pentelic, wallMat: poros,
    name: 'OdeionOfPericles:south-staircase',
  });

  // Inner enclosure hall recessed behind perimeter portico with 3D orthostate, ashlar courses, pilasters & clerestory windows!
  const innerW = W - 5.2;
  const innerL = L - 5.2;
  addBox(g, innerW, wallH, innerL, 0, wallH * 0.5, 0, poros);
  addWallArchitecturalRelief(g, innerW, innerL, wallH, 0.0, poros, pentelic, {
    orthostateH: 1.25, courseStep: 1.45, dentils: true,
  });

  // Moulded exterior stone pilasters along all 4 enclosure walls + recessed clerestory gallery windows + portals
  const odPils = [];
  for (let i = 0; i <= 8; i++) {
    const px = -innerW * 0.48 + (i / 8) * (innerW * 0.96);
    odPils.push({ x: px, z: innerL * 0.5 + 0.14, w: 0.76, d: 0.36 });
    odPils.push({ x: px, z: -innerL * 0.5 - 0.14, w: 0.76, d: 0.36 });
  }
  for (let i = 1; i < 8; i++) {
    const pz = -innerL * 0.48 + (i / 8) * (innerL * 0.96);
    odPils.push({ x: -innerW * 0.5 - 0.14, z: pz, w: 0.36, d: 0.76 });
    odPils.push({ x: innerW * 0.5 + 0.14, z: pz, w: 0.36, d: 0.76 });
  }
  addMouldedAntaPilasters(g, odPils, wallH, 0.0, pentelic);
  // Recessed stone-mullioned clerestory windows on South (+Z) & West (-X) faces (visible in V6!)
  for (const wx of [-20, -12, 12, 20]) {
    addMullionedWindow(g, 1.65, 2.1, wx, 5.2, innerL * 0.5 + 0.04, 0, pentelic, bronze);
  }
  for (const wz of [-20, -10, 10, 20]) {
    addMullionedWindow(g, 1.65, 2.1, -innerW * 0.5 - 0.04, 5.2, wz, -Math.PI * 0.5, pentelic, bronze);
  }
  addRecessedPortal(g, 3.6, 5.2, 0, 0, innerL * 0.5 + 0.04, 0, pentelic, timber, bronze);
  addRecessedPortal(g, 3.2, 4.8, -innerW * 0.5 - 0.04, 0, 0, -Math.PI * 0.5, pentelic, timber, bronze);

  // Perimeter Doric Portico Colonnade (clean chiseled Parian/Pentelic stone — ZERO dark blotchy veins!)
  const odeionColMat = marbleMaterial({ variant: 'parian', tint: 0xe0d3bd });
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
  const colIm = new THREE.InstancedMesh(dCol, odeionColMat, colPositions.length);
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

  // Iconic Steep Multi-Tiered 3D Corrugated Tiled Pyramidal Roof (split at midFrac=0.56 -> ZERO upper-tier moire!)
  const pyrH = 14.5;
  const eaveY = wallH + 0.58;
  const peakY = eaveY + pyrH;
  add3DPyramidalTiledRoof(g, W, L, eaveY, pyrH, terracotta, pentelic, {
    overhang: 1.05, ribPitch: 1.65, antefixes: true, darkRoofMat: terracottaDark, timberMat: timber, stopFrac: 0.90, midFrac: 0.56,
  });

  // Stepped mid-roof timber eaves collar / clerestory ventilation ring
  const midY = eaveY + pyrH * 0.56;
  const midW = W * 0.46, midL = L * 0.46;
  addBox(g, midW, 1.35, midL, 0, midY, 0, timber);
  addBox(g, midW + 1.4, 0.38, midL + 1.4, 0, midY + 0.85, 0, pentelic);

  // Crowning Louvered Timber Oculus Lantern + 3D Ribbed Pyramidal Tiled Roof Cap & Gilded Finial
  const lanY = peakY - 1.2;
  addBox(g, 7.6, 2.4, 7.6, 0, lanY + 1.2, 0, timber);
  addBox(g, 8.6, 0.36, 8.6, 0, lanY + 2.55, 0, pentelic);
  add3DPyramidalTiledRoof(g, 8.0, 8.0, lanY + 2.72, 3.2, terracotta, pentelic, {
    overhang: 0.65, ribPitch: 0.95, antefixes: true, darkRoofMat: terracottaDark, timberMat: timber, stopFrac: 0.94,
  });
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.4, 8), gold);
  fin.position.set(0, lanY + 6.4, 0);
  g.add(fin);

  return g;
}

/** Build the Agora Tholos / Skias (18.3m dia. Prytaneis hall with crepidoma, pilasters, framed windows, ribbed roof & East porch). */
function buildAgoraTholos() {
  const spec = MONUMENTS_406BCE.tholos;
  const R = spec.radius;
  const g = makeSiteGroup('AgoraTholos', spec.enu, spec.bearingDeg, 0.4, { W: R * 2.4, L: R * 2.4, clearY: 0.45 });
  const poros = marbleMaterial({ variant: 'poros' });
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const terracotta = monumentTiledRoofMaterial(0xca7f56);
  const terracottaDark = marbleMaterial({ variant: 'terracotta', tint: 0x76341d });
  const red = marbleMaterial({ variant: 'cinnabar_red', tint: 0x7e241c });
  const blue = marbleMaterial({ variant: 'egyptian_blue', tint: 0x1e476e });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  addFoundationPodium(g, R * 2.2, R * 2.2, 6.5, -0.75, poros);
  addGroundConnectingStaircase(g, {
    startX: R + 3.25, startY: -0.72, startZ: 0,
    dirX: 1, dirZ: 0, width: 4.4,
    stepMat: pentelic, wallMat: poros,
    name: 'AgoraTholos:east-stairs',
  });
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
    // Authentic recessed Classical stone-mullioned shuttered window with bronze grille (ZERO modern blue glass!)
    addMullionedWindow(g, 1.18, 1.72, Math.cos(a) * (R + 0.04), 3.28, Math.sin(a) * (R + 0.04), -a + Math.PI * 0.5, pentelic, bronze);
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

  // Conical 3D ribbed terracotta roof with 32 radial imbrex ribs, sculpted eave palmette antefixes & gilded finial
  const roofH = 4.4;
  const roofBaseY = wallH + 0.68;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(R + 1.05, roofH, 36), terracotta);
  roof.position.y = roofBaseY + roofH * 0.5;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);
  const thRibGeos = [];
  const thAntGeos = [];
  const thAntProto = makeAntefixGeo(0.20, 0.28, 0.10);
  const thM = new THREE.Matrix4();
  const thQ = new THREE.Quaternion();
  const thUp = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.cos(a) * (R + 1.02), roofBaseY, Math.sin(a) * (R + 1.02));
    const p1 = new THREE.Vector3(0, roofBaseY + roofH, 0);
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const rg = new THREE.BoxGeometry(0.14, 0.12, p0.distanceTo(p1));
    thM.lookAt(p0, p1, thUp);
    thQ.setFromRotationMatrix(thM);
    rg.applyQuaternion(thQ);
    rg.translate(mid.x, mid.y + 0.04, mid.z);
    thRibGeos.push(rg);

    const ag = thAntProto.clone();
    ag.rotateY(-a + Math.PI * 0.5);
    ag.translate(Math.cos(a) * (R + 0.98), roofBaseY + 0.02, Math.sin(a) * (R + 0.98));
    thAntGeos.push(ag);
  }
  thAntProto.dispose();
  const thRibMesh = mergeToMesh(thRibGeos, terracottaDark, { castShadow: false, receiveShadow: true });
  const thAntMesh = mergeToMesh(thAntGeos, pentelic, { castShadow: false, receiveShadow: true });
  if (thRibMesh) g.add(thRibMesh);
  if (thAntMesh) g.add(thAntMesh);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.35, 10), gold);
  finial.position.y = roofBaseY + roofH + 0.55;
  g.add(finial);
  return g;
}

/** Build Pnyx Phase I (strictly North-Northeast facing natural rock slope + weathered battered limestone retaining wall + rock-cut stepped bema). */
function buildPnyxPhase1() {
  const spec = MONUMENTS_406BCE.pnyx_phase_1;
  const g = makeSiteGroup('PnyxPhase1', spec.enu, spec.bearingDeg, 0.0);
  const limestone = marbleMaterial({ variant: 'limestone', tint: 0xa99b84, roughness: 0.90 });
  const weatheredCap = marbleMaterial({ variant: 'poros', tint: 0xb9aa90, roughness: 0.86 });
  const marble = marbleMaterial({ variant: 'pentelic', tint: 0xd0c1a8, roughness: 0.72 });
  const bronze = bronzeMaterial();

  // Sample exact local terrain at the lower northern retaining wall (+Z=22) & Bema (+Z=18) so neither floats nor buries!
  const rotY = g.rotation.y;
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const [px, pz] = spec.enu;
  const baseY = g.position.y;
  const localH = (lx, lz) => heightAt(px + lx * c + lz * s, pz - lx * s + lz * c) - baseY;

  const hBema = Math.max(localH(0, 18), localH(-3.5, 18), localH(3.5, 18));
  const hWallMax = Math.max(localH(-30, 22), localH(0, 22), localH(30, 22));
  const hWallMin = Math.min(localH(-30, 24), localH(0, 24), localH(30, 24));
  const wallTopY = hWallMax + 0.95;
  const wallH = Math.max(6.5, (wallTopY - hWallMin) + 3.0);

  // Massive weathered limestone analemma retaining terrace wall along NNE edge (+Z = 22) w/ dressed buttresses & segmented weathered coping (ZERO stark white bar!)
  addBox(g, 64.0, wallH, 2.8, 0, wallTopY - wallH * 0.5, 22.0, limestone);
  const wallDetailGeos = [];
  const capBlockGeos = [];
  for (let i = -3; i <= 3; i++) {
    wallDetailGeos.push(makeBoxGeo(1.45, wallH - 0.5, 1.15, i * 9.5, wallTopY - wallH * 0.5 - 0.15, 23.6));
  }
  const nBlocks = 24;
  for (let i = 0; i < nBlocks; i++) {
    const bx = -31.0 + ((i + 0.5) / nBlocks) * 62.0;
    const bw = (62.0 / nBlocks) - 0.10;
    capBlockGeos.push(makeBoxGeo(bw, 0.28, 3.08, bx, wallTopY + 0.14, 22.0));
  }
  const wdM = mergeToMesh(wallDetailGeos, limestone, { castShadow: false, receiveShadow: true, name: 'pnyx:retaining-buttresses' });
  const wcM = mergeToMesh(capBlockGeos, weatheredCap, { castShadow: false, receiveShadow: true, name: 'pnyx:weathered-coping' });
  if (wdM) g.add(wdM);
  if (wcM) g.add(wcM);

  // Authentic Rock-Cut Weathered Limestone Speaker's Bema (3 wide carved steps, sculpted speaker's pulpit die & flanking magistrate benches!)
  const bemaGeos = [
    makeBoxGeo(9.4, 4.2, 6.8, 0, hBema - 2.0, 18.0), // solid bedrock footing
    makeBoxGeo(8.8, 0.34, 6.0, 0, hBema + 0.17, 18.0), // bottom step
    makeBoxGeo(7.6, 0.34, 5.1, 0, hBema + 0.51, 18.0), // mid step
    makeBoxGeo(6.4, 0.36, 4.2, 0, hBema + 0.86, 18.0), // top platform
    // Flanking carved stone benches for the Prytaneis magistrates
    makeBoxGeo(4.2, 0.52, 0.92, -7.8, hBema + 0.26, 19.6),
    makeBoxGeo(4.2, 0.52, 0.92, 7.8, hBema + 0.26, 19.6),
  ];
  const bemaM = mergeToMesh(bemaGeos, weatheredCap, { castShadow: true, receiveShadow: true, name: 'pnyx:rock-cut-bema' });
  if (bemaM) g.add(bemaM);
  // Moulded speaker's orator parapet / lectern facing uphill (-Z) toward the assembled citizens
  addBox(g, 2.4, 0.96, 1.35, 0, hBema + 1.52, 17.0, marble);
  addBox(g, 2.68, 0.16, 1.56, 0, hBema + 2.04, 17.0, marble, false);

  // Carved Marble Altar of Zeus Agoraios near the Bema with stepped base, bolster cornice & bronze sacrificial grill
  const hAltar = localH(-7.2, 16.5);
  addBox(g, 3.0, 2.4, 2.2, -7.2, hAltar - 1.1, 16.5, limestone, false);
  addBox(g, 2.5, 0.24, 1.8, -7.2, hAltar + 0.12, 16.5, weatheredCap);
  addBox(g, 1.9, 1.05, 1.25, -7.2, hAltar + 0.76, 16.5, marble);
  addBox(g, 2.2, 0.18, 1.48, -7.2, hAltar + 1.36, 16.5, marble, false);
  addBox(g, 1.35, 0.12, 0.82, -7.2, hAltar + 1.48, 16.5, bronze, false);
  return g;
}

/** Build the Unfinished Peisistratid Temple of Olympian Zeus (massive 108x41m poros platform + scattered unfluted drums). */
function buildUnfinishedOlympieion() {
  const spec = MONUMENTS_406BCE.olympieion_unfinished;
  const g = makeSiteGroup('UnfinishedOlympieion406BCE', spec.enu, spec.bearingDeg, 0.4, { W: spec.W + 2.4, L: spec.L + 2.4, clearY: 0.35 });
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

/** Build the Chalkotheke (406 BCE Bronze Treasury Hall — 3D orthostate, drafted ashlar, moulded pilasters, clerestory windows & 3D tiled roof). */
function buildChalkotheke() {
  const spec = MONUMENTS_406BCE.chalkotheke;
  const g = makeSiteGroup('Chalkotheke', spec.enu, spec.bearingDeg, 0.4, { W: spec.W + 1.8, L: spec.L + 1.8, clearY: 0.42 });
  const poros = marbleMaterial({ variant: 'poros' });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd8c9b0 });
  const terracotta = monumentTiledRoofMaterial(0xb57250);
  const terracottaDark = monumentTiledRoofMaterial(0xa06040);
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();

  const W = spec.W, L = spec.L, H = 6.2;
  addFoundationPodium(g, W + 1.8, L + 1.8, 10.5, -0.8, poros);
  addSteppedCrepidoma(g, W, L, 0.0, 3, 0.28, 0.36, pentelic);
  addGroundConnectingStaircase(g, {
    startX: -(W * 0.5 + 1.95), startY: -0.78, startZ: 0,
    dirX: -1, dirZ: 0, width: 4.4,
    stepMat: pentelic, wallMat: poros,
    name: 'Chalkotheke:north-stairs',
  });
  addGroundConnectingStaircase(g, {
    startX: 0, startY: -0.78, startZ: L * 0.5 + 1.95,
    dirX: 0, dirZ: 1, width: 4.0,
    stepMat: pentelic, wallMat: poros,
    name: 'Chalkotheke:east-stairs',
  });

  // Main ashlar treasury hall body + 3D stepped orthostate plinth, drafted ashlar courses & dentils!
  addBox(g, W, H, L, 0, H * 0.5, 0, poros);
  addWallArchitecturalRelief(g, W, L, H, 0.0, poros, pentelic, {
    orthostateH: 1.15, courseStep: 1.22, dentils: true,
  });

  // Moulded projecting stone anta pilasters with stepped bases & capitals along all 4 walls
  const chPils = [];
  const nL = 9;
  for (let i = 0; i <= nL; i++) {
    const pz = -L * 0.5 + 0.45 + (i / nL) * (L - 0.9);
    chPils.push({ x: -W * 0.5 - 0.10, z: pz, w: 0.30, d: 0.72 });
    chPils.push({ x: W * 0.5 + 0.10, z: pz, w: 0.30, d: 0.72 });
  }
  const nW = 4;
  for (let i = 1; i < nW; i++) {
    const px = -W * 0.5 + 0.45 + (i / nW) * (W - 0.9);
    chPils.push({ x: px, z: -L * 0.5 - 0.10, w: 0.72, d: 0.30 });
    chPils.push({ x: px, z: L * 0.5 + 0.10, w: 0.72, d: 0.30 });
  }
  addMouldedAntaPilasters(g, chPils, H, 0.0, pentelic);

  // Recessed stone-mullioned clerestory treasury windows between pilasters along North (-X) & South (+X) faces (visible in V2 right!)
  for (let i = 0; i < nL; i++) {
    if (i === 4) continue; // Keep central portal bay clear
    const wz = -L * 0.5 + 0.45 + ((i + 0.5) / nL) * (L - 0.9);
    addMullionedWindow(g, 1.38, 1.65, -W * 0.5 - 0.02, 4.15, wz, -Math.PI * 0.5, pentelic, bronze);
    addMullionedWindow(g, 1.38, 1.65, W * 0.5 + 0.02, 4.15, wz, Math.PI * 0.5, pentelic, bronze);
  }
  for (const wxOff of [-3.8, 3.8]) {
    addMullionedWindow(g, 1.32, 1.60, wxOff, 4.15, -L * 0.5 - 0.02, Math.PI, pentelic, bronze);
  }

  // Moulded architrave, frieze & overhanging geison cornice w/ subtle weathered Classical polychromy (visible on right of 10!)
  const chPoly = getWeatheredPolychromy();
  addBox(g, W + 0.38, 0.44, L + 0.38, 0, H + 0.22, 0, pentelic);
  addBox(g, W + 0.46, 0.085, L + 0.46, 0, H + 0.44, 0, chPoly.madderRed, false);
  addBox(g, W + 0.24, 0.48, L + 0.24, 0, H + 0.68, 0, poros);
  {
    const chTrigParts = [];
    for (let i = 0; i <= 18; i++) {
      const tz = -L * 0.48 + (i / 18) * (L * 0.96);
      chTrigParts.push(
        makeBoxGeo(0.06, 0.42, 0.32, -(W * 0.5 + 0.145), H + 0.68, tz),
        makeBoxGeo(0.06, 0.42, 0.32,  (W * 0.5 + 0.145), H + 0.68, tz),
      );
    }
    const chTrigM = mergeToMesh(chTrigParts, chPoly.egyptianBlue, { castShadow: false, receiveShadow: true, name: 'chalkotheke:polychromy-triglyphs' });
    if (chTrigM) g.add(chTrigM);
  }
  addBox(g, W + 1.12, 0.32, L + 1.12, 0, H + 1.06, 0, pentelic);
  addBox(g, W + 1.16, 0.10, L + 1.16, 0, H + 1.04, 0, chPoly.eggAndDart, false);

  // Recessed monumental bronze-studded treasury doors on North face (-X in local coords since bearing=78° faces ENE)
  addRecessedPortal(g, 3.0, 4.4, -W * 0.5 - 0.04, 0.0, 0, -Math.PI * 0.5, pentelic, wood, bronze);
  addRecessedPortal(g, 2.6, 4.0, 0, 0.0, L * 0.5 + 0.04, 0, pentelic, wood, bronze);

  // Overhanging 3D corrugated gabled terracotta roof with faded polychrome gable, palmette antefixes & gilded akroteria!
  add3DTiledRoof(g, W, L, H + 1.22, 2.35, terracotta, pentelic, {
    axis: 'Z', overhang: 0.62, antefixes: true, acroteria: true, darkRoofMat: terracottaDark, timberMat: wood,
    polychrome: true,
  });
  return g;
}

/** Build an articulated Classical civic building or walled sanctuary courtyard (ZERO flat cardboard walls!). */
function buildCivicHall({ name, enu, bearingDeg, W, L, H = 5.8, variant = 'poros', courtyard = false, porch = false }) {
  const porchExtra = porch ? 4.2 : 0;
  const g = makeSiteGroup(name, enu, bearingDeg, 0.35, { W: W + 1.2, L: L + porchExtra + 1.2, clearY: 0.42 });
  const stone = marbleMaterial({ variant });
  const trim = marbleMaterial({ variant: 'pentelic', tint: 0xd0c0a6 });
  const roof = monumentTiledRoofMaterial(0xc97e56);
  const darkRoof = monumentTiledRoofMaterial(0x8d4a2d);
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const baseLimestone = marbleMaterial({ variant: 'limestone' });
  addFoundationPodium(g, W + 1.2, L + 1.2, 9.5, -0.6, baseLimestone);
  addGroundConnectingStaircase(g, {
    startX: 0, startY: -0.58, startZ: L * 0.5 + (porch ? 4.8 : 1.75),
    dirX: 0, dirZ: 1, width: Math.min(4.6, Math.max(2.8, W * 0.25)),
    stepMat: trim, wallMat: baseLimestone,
    name: `${name}:front-stairs`,
  });

  if (courtyard) {
    // Articulated walled precinct / peristyle courtyard with stepped orthostate plinth, pilasters, coping & gateway portal
    addSteppedCrepidoma(g, W, L, 0.0, 2, 0.24, 0.30, trim);
    const t = 1.1;
    addBox(g, W, H, t, 0, H / 2, -L / 2 + t / 2, stone);
    addBox(g, W, H, t, 0, H / 2, L / 2 - t / 2, stone);
    addBox(g, t, H, L, -W / 2 + t / 2, H / 2, 0, stone);
    addBox(g, t, H, L, W / 2 - t / 2, H / 2, 0, stone);
    addWallArchitecturalRelief(g, W, L, H, 0.0, stone, trim, { orthostateH: Math.min(0.95, H * 0.32), courseStep: 1.35, dentils: false });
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
    addWallArchitecturalRelief(g, W, L, H, 0.0, stone, trim, {
      orthostateH: 1.12, courseStep: 1.25, dentils: true,
    });
    // Moulded corner & bay anta pilasters with stepped bases & projecting capitals
    const cvPils = [];
    const nX = Math.max(2, Math.round(W / 5.5));
    for (let i = 0; i <= nX; i++) {
      const px = -W * 0.5 + 0.35 + (i / nX) * (W - 0.7);
      cvPils.push({ x: px, z: -L * 0.5 - 0.08, w: 0.56, d: 0.26 });
      cvPils.push({ x: px, z: L * 0.5 + 0.08, w: 0.56, d: 0.26 });
    }
    const nZ = Math.max(2, Math.round(L / 5.5));
    for (let i = 1; i < nZ; i++) {
      const pz = -L * 0.5 + 0.35 + (i / nZ) * (L - 0.7);
      cvPils.push({ x: -W * 0.5 - 0.08, z: pz, w: 0.26, d: 0.56 });
      cvPils.push({ x: W * 0.5 + 0.08, z: pz, w: 0.26, d: 0.56 });
    }
    addMouldedAntaPilasters(g, cvPils, H, 0.0, trim);

    // Recessed stone-mullioned clerestory windows on side walls (breaks up Metroon/Bouleuterion walls in V3!)
    if (H >= 5.0 && L >= 14.0) {
      for (let i = 0; i < Math.min(4, nZ); i++) {
        const wz = -L * 0.5 + 0.35 + ((i + 0.5) / nZ) * (L - 0.7);
        addMullionedWindow(g, 1.28, 1.65, -W * 0.5 - 0.02, H * 0.62, wz, -Math.PI * 0.5, trim, bronze);
        addMullionedWindow(g, 1.28, 1.65, W * 0.5 + 0.02, H * 0.62, wz, Math.PI * 0.5, trim, bronze);
      }
    }

    // Moulded stone entablature & overhanging cornice
    addBox(g, W + 0.32, 0.42, L + 0.32, 0, H + 0.21, 0, trim);
    addBox(g, W + 0.94, 0.28, L + 0.94, 0, H + 0.56, 0, trim);
    // Overhanging 3D corrugated gabled terracotta roof with imbrex ribs, palmette antefixes, acroteria & timber rafters
    add3DTiledRoof(g, W, L, H + 0.70, Math.min(2.8, W * 0.17), roof, trim, {
      axis: 'Z', overhang: 0.56, antefixes: true, acroteria: true, darkRoofMat: darkRoof, timberMat: wood,
    });
    // Recessed bronze-studded portal
    addRecessedPortal(g, Math.min(2.6, W * 0.22), Math.min(3.8, H * 0.65), 0, 0, L * 0.5 + 0.04, 0, trim, wood, bronze);

    // Optional prostyle Doric columned front porch (New & Old Bouleuterion / Metroon!)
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
      addCofferedPorticoCeiling(pg, pW - 0.8, pD - 0.6, H - 0.22, wood, wood, { step: 2.0 });
      addBox(pg, pW + 0.3, 0.55, pD + 0.2, 0, H + 0.08, 0, trim);
      addBox(pg, pW + 0.85, 0.26, pD + 0.75, 0, H + 0.48, 0, trim);
      add3DTiledRoof(pg, pW, pD + 0.4, H + 0.61, Math.min(1.85, pW * 0.16), roof, trim, {
        axis: 'Z', overhang: 0.44, antefixes: true, acroteria: true, darkRoofMat: darkRoof, timberMat: wood,
      });
      g.add(pg);
    }
  }
  return g;
}

/**
 * Carved Classical Marble Planter Boxes overflowing with blue-purple Mediterranean blooms & trailing ivy
 * (inspired by AC Odyssey Temple of Hephaestus `ac_landmarks_01.jpg` & `media/shot2.jpg`).
 * Strictly 4 InstancedMeshes, castShadow = false & userData.castShadow = false!
 */
function buildCarvedMonumentPlanterBoxes() {
  const g = new THREE.Group();
  g.name = 'monument-carved-flower-planters';

  const marble = marbleMaterial({ variant: 'parian', tint: 0xe4d7c1 });
  const giltRelief = goldMaterial({ color: new THREE.Color(0xc49c48), roughness: 0.36 });
  const leafMat = new THREE.MeshStandardNodeMaterial({ color: 0x3f5b34, roughness: 0.84, metalness: 0.0, side: THREE.DoubleSide });
  const bloomMat = new THREE.MeshStandardNodeMaterial({ color: 0x6f7ec8, roughness: 0.72, metalness: 0.0, side: THREE.DoubleSide });
  const soilMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b3024, roughness: 0.96, metalness: 0.0 });

  // 1. Carved marble planter box with stepped chamfered plinth, recessed relief panels & overhanging cornice rim
  const W = 2.45, D = 1.08, H = 0.92;
  const boxGeos = [
    makeBoxGeo(W + 0.34, 0.16, D + 0.34, 0, 0.08, 0),       // stepped bottom plinth
    makeBoxGeo(W + 0.18, 0.10, D + 0.18, 0, 0.21, 0),       // chamfered torus molding
    makeBoxGeo(W,        H - 0.36, D,    0, 0.26 + (H - 0.36) * 0.5, 0), // main carved die
    makeBoxGeo(W + 0.18, 0.09, D + 0.18, 0, H - 0.10, 0),   // necking astragal
    makeBoxGeo(W + 0.34, 0.14, D + 0.34, 0, H + 0.01, 0),   // overhanging moulded cornice rim
  ];
  // Corner carved pilasters
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      boxGeos.push(makeBoxGeo(0.18, H - 0.30, 0.18, sx * (W * 0.5 - 0.05), 0.26 + (H - 0.30) * 0.5, sz * (D * 0.5 - 0.05)));
    }
  }
  const planterGeo = mergeToMesh(boxGeos, marble)?.geometry;

  // 2. Sculpted gilded bronze relief frieze plaques along front & back faces (like ac_landmarks_01.jpg!)
  const reliefGeos = [];
  for (const sz of [-1, 1]) {
    reliefGeos.push(makeBoxGeo(W - 0.34, 0.05, 0.05, 0, 0.72, sz * (D * 0.5 + 0.02)));
    reliefGeos.push(makeBoxGeo(W - 0.34, 0.05, 0.05, 0, 0.36, sz * (D * 0.5 + 0.02)));
    // Rhythmic relief figures / chariot medallions along frieze
    for (let k = -3; k <= 3; k++) {
      reliefGeos.push(makeBoxGeo(0.16, 0.28, 0.07, k * 0.28, 0.54, sz * (D * 0.5 + 0.03), 0, 0, (k % 2) * 0.08));
    }
  }
  const reliefGeo = mergeToMesh(reliefGeos, giltRelief)?.geometry;

  // 3. Soil bed inside planter rim
  const soilGeo = makeBoxGeo(W - 0.12, 0.08, D - 0.12, 0, H + 0.05, 0);

  // 4. Feathery olive/rosemary foliage sprays + trailing ivy tendrils draping over the carved stone rim
  const rnd = mulberry32(406881);
  const leafGeos = [];
  const bloomGeos = [];
  for (let i = 0; i < 42; i++) {
    const lx = (rnd() - 0.5) * (W - 0.24);
    const lz = (rnd() - 0.5) * (D - 0.20);
    const lh = 0.22 + rnd() * 0.36;
    const leaf = new THREE.TetrahedronGeometry(0.13 + rnd() * 0.06, 0);
    leaf.scale(1.55, 0.38, 0.82);
    leaf.rotateX((rnd() - 0.5) * 0.85);
    leaf.rotateY(rnd() * Math.PI * 2);
    leaf.rotateZ((rnd() - 0.5) * 0.75);
    leaf.translate(lx, H + 0.10 + lh * 0.65, lz);
    leafGeos.push(leaf);
  }
  // Trailing ivy garlands cascading down front & back stone sides
  for (let t = 0; t < 12; t++) {
    const sx = (t / 11 - 0.5) * (W - 0.26);
    const sz = (t % 2 === 0 ? 1 : -1) * (D * 0.5 + 0.17);
    const steps = 4 + (t % 3);
    for (let s = 0; s < steps; s++) {
      const iv = new THREE.TetrahedronGeometry(0.085, 0);
      iv.scale(1.3, 0.42, 0.7);
      iv.rotateY(t * 1.1 + s * 0.6);
      iv.rotateZ(0.45 * (t % 2 === 0 ? 1 : -1));
      iv.translate(sx + Math.sin(s * 1.2) * 0.06, H + 0.02 - s * 0.14, sz + (t % 2 === 0 ? 0.03 : -0.03));
      leafGeos.push(iv);
    }
  }
  // Blue-purple Mediterranean flower spikes (lavender/agapanthus/rosemary blooms matching ac_landmarks_01.jpg!)
  for (let b = 0; b < 34; b++) {
    const bx = (rnd() - 0.5) * (W - 0.26);
    const bz = (rnd() - 0.5) * (D - 0.22);
    const bh = H + 0.28 + rnd() * 0.34;
    const fl = new THREE.DodecahedronGeometry(0.068 + rnd() * 0.035, 0);
    fl.scale(1.15, 0.85, 1.15);
    fl.translate(bx, bh, bz);
    bloomGeos.push(fl);
  }
  const leafGeo = mergeToMesh(leafGeos, leafMat)?.geometry;
  const bloomGeo = mergeToMesh(bloomGeos, bloomMat)?.geometry;

  // Curated placements flanking Stoa of Zeus, Royal Stoa, Hephaisteion, Parthenon & Propylaea (100% clear of V4 Herm!)
  const spots = [
    // Flanking Stoa of Zeus Eleutherios front terrace (V4!)
    { pos: [-390.8, -495.5], ry: Math.PI * 0.5 },
    { pos: [-390.8, -486.0], ry: Math.PI * 0.5 },
    { pos: [-390.8, -478.0], ry: Math.PI * 0.5 },
    { pos: [-390.8, -469.5], ry: Math.PI * 0.5 },
    // Flanking Royal Stoa portico (V4 right!)
    { pos: [-377.5, -512.5], ry: Math.PI * 0.5 },
    { pos: [-377.5, -504.5], ry: Math.PI * 0.5 },
    // Flanking Hephaisteion East & South approach (V3!)
    { pos: [-446.5, -458.0], ry: 0.18 },
    { pos: [-444.0, -471.0], ry: 0.18 },
    { pos: [-468.0, -452.5], ry: 0.18 },
    { pos: [-465.5, -475.5], ry: 0.18 },
    // Flanking Parthenon West & North-West terrace (V1, V2!)
    { pos: [-46.0, -2.5], ry: 0.22 },
    { pos: [-43.0, 17.5], ry: 0.22 },
    { pos: [-24.0, -14.5], ry: 0.22 },
    { pos: [-8.0, -18.0], ry: 0.22 },
    // Flanking Propylaea inner & outer Panathenaic approach (V1, V2!)
    { pos: [-130.0, -32.0], ry: 0.16 },
    { pos: [-129.0, -16.5], ry: 0.16 },
    { pos: [-158.0, -30.5], ry: 0.16 },
    { pos: [-156.5, -15.5], ry: 0.16 },
  ];

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const bloomTints = [0x6d7ec4, 0x8476bf, 0x5c6eb8, 0x9487cc, 0x7668b4];

  const addInst = (geo, mat, name, tintBlooms = false) => {
    if (!geo) return;
    const im = new THREE.InstancedMesh(geo, mat, spots.length);
    im.name = name;
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
    spots.forEach((sp, i) => {
      dummy.position.set(sp.pos[0], heightAt(sp.pos[0], sp.pos[1]) - 0.06, sp.pos[1]);
      dummy.rotation.set(0, sp.ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      if (tintBlooms) {
        col.setHex(bloomTints[i % bloomTints.length]);
        im.setColorAt(i, col);
      }
    });
    im.instanceMatrix.needsUpdate = true;
    if (tintBlooms && im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    g.add(im);
  };

  addInst(planterGeo, marble, 'monument:carved-planter-boxes');
  addInst(reliefGeo, giltRelief, 'monument:carved-planter-reliefs');
  addInst(soilGeo, soilMat, 'monument:carved-planter-soil');
  addInst(leafGeo, leafMat, 'monument:carved-planter-foliage');
  addInst(bloomGeo, bloomMat, 'monument:carved-planter-blooms', true);
  return g;
}

// Flora moved to src/world/athens_flora.js (owned by flora-botanical)

// ===========================================================================
// V6 EPIC CLASSICAL MONUMENTS:
//   - 5 Gilded-Dome Classical Marble Rotundas / Heroa (media/shot2.jpg)
//   - 2 Grand Multi-Arch Dressed-Stone Classical Aqueducts w/ Turquoise Water
//   - 2 Grand Terraced Nymphaeum Reflecting-Pool Plazas w/ Guardian Lions (ac_tour_04.jpg)
//   - Monumental Academy Peristyle Gymnasium (V9 upper-left)
// ===========================================================================

let _aegeanWaterMat = null;
function getAegeanTurquoiseWaterMaterial() {
  if (_aegeanWaterMat) return _aegeanWaterMat;
  // Authentic ancient stone cistern / sanctuary basin water (muted dark greenish-grey slate, low saturation — ZERO resort cyan!)
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.22,
    metalness: 0.08,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
  });
  mat.name = 'monument:stone-cistern-water';
  const wp = positionWorld;
  const t = time.mul(0.55);
  const rip1 = mx_noise_float(vec3(wp.x.mul(0.55).add(t.mul(0.45)), wp.z.mul(0.55).sub(t.mul(0.35)), t.mul(0.20))).mul(0.5).add(0.5);
  const rip2 = sin(wp.x.mul(1.7).add(wp.z.mul(1.3)).add(t.mul(1.8))).mul(0.5).add(0.5);
  const shimmer = clamp(rip1.mul(0.72).add(rip2.mul(0.28)), 0.0, 1.0);
  const deepCistern = tslColor(0x1b231f);
  const midCistern = tslColor(0x2d3832);
  const skySheen = tslColor(0x5b6760);
  let col = mix(deepCistern, midCistern, smoothstep(0.18, 0.84, shimmer));
  col = mix(col, skySheen, smoothstep(0.84, 0.98, shimmer).mul(0.20));
  mat.colorNode = col;
  mat.emissiveNode = col.mul(float(0.008));
  mat.roughnessNode = mix(float(0.28), float(0.15), shimmer);
  _aegeanWaterMat = mat;
  return mat;
}

let _goldDomeMat = null;
function getBurnishedGoldDomeMaterial() {
  if (_goldDomeMat) return _goldDomeMat;
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.26,
    metalness: 0.90,
  });
  mat.name = 'monument:burnished-gold-dome';
  const wp = positionWorld;
  const grain = mx_noise_float(wp.mul(1.8)).mul(0.5).add(0.5);
  const goldDeep = tslColor(0x9e7224);
  const goldSun = tslColor(0xd9ab44);
  const col = mix(goldDeep, goldSun, clamp(grain.mul(0.45).add(0.48), 0.0, 1.0));
  mat.colorNode = col;
  mat.emissiveNode = col.mul(float(0.06));
  _goldDomeMat = mat;
  return mat;
}

let _monumentFlameMat = null;
function getMonumentFlameMaterial() {
  if (_monumentFlameMat) return _monumentFlameMat;
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  mat.name = 'monument:brazier-flame-tsl';
  const u = uv().x.sub(0.5).mul(2.0); // -1..1 across flame vane
  const v = uv().y;                   // 0 base -> 1 tip
  const wp = positionWorld;
  const turb = mx_noise_float(vec3(u.mul(3.4).add(wp.x), v.mul(4.8).sub(time.mul(4.5)), wp.z)).mul(0.32);
  const halfW = float(0.86).mul(float(1.0).sub(v).pow(0.85)).mul(smoothstep(0.0, 0.16, v));
  const dist = u.add(turb.mul(v)).abs().div(halfW.add(0.001));
  const mask = smoothstep(1.0, 0.12, dist).mul(smoothstep(1.0, 0.42, v)).mul(smoothstep(0.0, 0.08, v));
  const core = smoothstep(0.74, 0.05, dist).mul(float(1.0).sub(v.mul(0.75)));
  const colOuter = tslColor(0xff4208);
  const colMid = tslColor(0xff9b1e);
  const colCore = tslColor(0xfff0aa);
  const flameCol = mix(mix(colOuter, colMid, smoothstep(0.10, 0.55, core)), colCore, smoothstep(0.55, 0.92, core));
  mat.colorNode = flameCol.mul(float(2.2));
  mat.opacityNode = clamp(mask.mul(0.88), 0.0, 1.0);
  _monumentFlameMat = mat;
  return mat;
}

const _epicBannerCache = new Map();
function getEpicBannerMaterial(styleKey = 'royal') {
  if (_epicBannerCache.has(styleKey)) return _epicBannerCache.get(styleKey);
  const H = 512;
  const W = 180;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (styleKey === 'crimson') {
    // Rich Dionysiac crimson & gold ceremonial temple banner
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#7d1924';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H * 0.82);
    ctx.lineTo(W * 0.5, H * 0.98);
    ctx.lineTo(0, H * 0.82);
    ctx.closePath();
    ctx.fill();
    // Gold vertical side stripes & top meander band
    ctx.fillStyle = '#d9a944';
    ctx.fillRect(10, 0, 8, H * 0.83);
    ctx.fillRect(W - 18, 0, 8, H * 0.83);
    ctx.fillRect(0, 14, W, 16);
    ctx.fillRect(0, 38, W, 5);
    // Central golden Dionysiac wreath & kantharos chalice emblem
    ctx.strokeStyle = '#e8be58';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.42, W * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f0ca68';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.42, W * 0.12, 0, Math.PI * 2);
    ctx.fill();
    // Gold fringe along V-bottom
    ctx.strokeStyle = '#d9a944';
    ctx.lineWidth = 3;
    for (let x = 8; x < W - 8; x += 9) {
      const t = 1 - Math.abs((x / W) - 0.5) * 2;
      const y0 = H * (0.81 + 0.15 * t);
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, Math.min(H - 2, y0 + 22));
      ctx.stroke();
    }
  } else {
    drawBanner(ctx, W, H, 'color', { bottom: 'v', header: 'band', sideBand: 0.065, aspect: 2.85, fringe: 0.28 });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  const mat = new THREE.MeshStandardNodeMaterial({
    map: tex,
    roughness: 0.68,
    metalness: 0.14,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });
  mat.name = `epic-banner:${styleKey}`;
  _epicBannerCache.set(styleKey, mat);
  return mat;
}

/** Build a gently billowing banner cloth geometry (width w, height h hanging down from y=0). */
function makeMonumentBannerGeo(w, h, x = 0, y = 0, z = 0, rotY = 0) {
  const g = new THREE.PlaneGeometry(w, h, 4, 8);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const px = pos.getX(i);
    const v = (h * 0.5 - py) / h; // 0 at top, 1 at bottom
    const wave = Math.sin(v * Math.PI) * 0.14 + Math.cos(px * 4.5) * 0.04 * v;
    pos.setZ(i, wave);
    pos.setY(i, py - h * 0.5);
  }
  g.computeVertexNormals();
  if (rotY) g.rotateY(rotY);
  if (x || y || z) g.translate(x, y, z);
  return g;
}

/** Sample 8 perimeter points + center around a circular footprint to ensure zero terrain clipping. */
function sampleCircleTerrain(cx, cz, radius) {
  let hMin = heightAt(cx, cz);
  let hMax = hMin;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const h = heightAt(cx + Math.cos(a) * radius, cz + Math.sin(a) * radius);
    if (h < hMin) hMin = h;
    if (h > hMax) hMax = h;
  }
  return { hCenter: heightAt(cx, cz), hMin, hMax };
}

/** Push a Classical bronze tripod brazier with lathe bowl, curved tripod legs & crossed translucent volumetric flame vanes (ZERO yellow traffic cones!). */
function pushTripodBrazierGeos(bronzeGeos, flameGeos, x, y, z, scale = 1.0) {
  const s = scale;
  // Stepped bronze base ring + 3 splayed legs with central tie-ring + lean 12-seg classical lathe fire bowl
  const base = new THREE.CylinderGeometry(0.40 * s, 0.46 * s, 0.14 * s, 12);
  base.translate(x, y + 0.07 * s, z);
  bronzeGeos.push(base);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.CylinderGeometry(0.042 * s, 0.052 * s, 1.06 * s, 6);
    leg.rotateZ(0.14);
    leg.rotateY(a);
    leg.translate(x + Math.cos(a) * 0.23 * s, y + 0.60 * s, z + Math.sin(a) * 0.23 * s);
    bronzeGeos.push(leg);
  }
  const tie = new THREE.TorusGeometry(0.24 * s, 0.025 * s, 5, 10);
  tie.rotateX(Math.PI * 0.5);
  tie.translate(x, y + 0.56 * s, z);
  bronzeGeos.push(tie);

  const bowlPts = [
    [0.01, 0.0], [0.22, 0.03], [0.38, 0.11], [0.50, 0.22], [0.56, 0.34],
    [0.58, 0.38], [0.53, 0.39], [0.46, 0.26], [0.28, 0.16], [0.01, 0.14],
  ].map(([r, py]) => new THREE.Vector2(r * s, py * s));
  const bowl = new THREE.LatheGeometry(bowlPts, 12);
  bowl.translate(x, y + 1.04 * s, z);
  bronzeGeos.push(bowl);

  // Crossed curved volumetric flame vanes (translucent additive TSL fire — realistic from every camera angle!)
  const vaneSpecs = [
    [0, 0.54, 0.88, 0, 0],
    [Math.PI * 0.33, 0.50, 0.82, 0.03, -0.02],
    [Math.PI * 0.67, 0.52, 0.92, -0.03, 0.02],
    [Math.PI * 0.16, 0.34, 1.02, 0.05, 0.04],
  ];
  for (const [ang, vw, vh, ox, oz] of vaneSpecs) {
    const p = new THREE.PlaneGeometry(vw * s, vh * s, 3, 6);
    p.translate(0, vh * s * 0.5, 0);
    const pos = p.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const t = pos.getY(k) / (vh * s);
      pos.setX(k, pos.getX(k) + Math.sin(t * Math.PI * 1.4) * vw * s * 0.10);
      pos.setZ(k, Math.sin(t * Math.PI) * 0.04 * s);
    }
    p.rotateY(ang);
    p.translate(x + ox * s, y + 1.24 * s, z + oz * s);
    p.computeVertexNormals();
    flameGeos.push(p);
  }
}

/**
 * 1. FIVE GILDED-DOME CLASSICAL MARBLE ROTUNDAS / HEROA (inspired by media/shot2.jpg!)
 * Circular 3-step Pentelic crepidoma, 12-14 fluted Ionic columns, carved circular entablature
 * & gilded frieze, ribbed golden-bronze dome + cupola lantern + acanthus finial, interior hero
 * statue, draped royal-blue Athenian Owl banners & flaming bronze tripod braziers.
 */
function buildGoldenRotundas() {
  const root = new THREE.Group();
  root.name = 'v6-golden-rotundas';

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const parian = marbleMaterial({ variant: 'parian' });
  const poros = marbleMaterial({ variant: 'poros' });
  // Weathered antique patinated bronze dome (NO chrome-gold plastic in 12 `crop_18`!)
  const goldDome = patinaBronzeMaterial({ color: new THREE.Color(0x564631), roughness: 0.46 });
  const bronze = patinaBronzeMaterial();
  const flameMat = getMonumentFlameMaterial();
  const bannerMat = getEpicBannerMaterial('royal');
  const heroFigGeo = getSculptedFigureGeometry('athena') || getSculptedFigureGeometry('apollo');

  const SITES = [
    { name: 'AreopagusGoldenRotunda',    x: -165, z: -155, R: 8.6, cols: 14, colH: 8.2, padLift: 0.35, castMain: false },
    { name: 'PnyxCrestGoldenTholos',     x: -540, z: -310, R: 8.2, cols: 14, colH: 7.8, padLift: 0.35, castMain: false },
    { name: 'KydathenaionGoldenRotunda', x:  285, z:   55, R: 8.4, cols: 14, colH: 8.0, padLift: 0.35, castMain: false },
    { name: 'KerameikosHeroonRotunda',   x: -652, z: -708, R: 7.6, cols: 12, colH: 7.6, padLift: 3.85, castMain: false },
    { name: 'IlissosAgraGoldenRotunda',  x:  340, z:  265, R: 8.0, cols: 12, colH: 7.6, padLift: 0.35, castMain: false },
  ];

  for (const s of SITES) {
    const g = new THREE.Group();
    g.name = s.name;
    const { hMin, hMax } = sampleCircleTerrain(s.x, s.z, s.R + 2.8);
    const baseY = hMax + s.padLift;
    const podiumDepth = Math.max(8.5, (baseY - hMin) + 5.5);
    g.position.set(s.x, baseY, s.z);

    const porosGeos = [];
    const marbleGeos = [];
    const goldGeos = [];
    const bronzeGeos = [];
    const flameGeos = [];
    const bannerGeos = [];

    // Deep circular battered stone terrace podium (zero floating corners on steep hillsides!)
    const pod = new THREE.CylinderGeometry(s.R + 2.4, s.R + 3.6, podiumDepth, 24);
    pod.translate(0, -podiumDepth * 0.5 - 0.85, 0);
    porosGeos.push(pod);

    // Chamfered Pentelic podium coping ring + 3-step circular crepidoma
    const cope = new THREE.CylinderGeometry(s.R + 2.65, s.R + 2.55, 0.30, 28);
    cope.translate(0, -0.82, 0);
    marbleGeos.push(cope);
    for (let st = 0; st < 3; st++) {
      const sr = s.R + 1.75 - st * 0.48;
      const sy = -0.68 + st * 0.30 + 0.15;
      const step = new THREE.CylinderGeometry(sr, sr + 0.04, 0.30, 28);
      step.translate(0, sy, 0);
      marbleGeos.push(step);
    }
    const floorTopY = 0.22;

    // 12-14 fluted Ionic columns arranged around the peristyle ring (lean detail 0.18 for >=34 FPS!)
    const { geometry: colBaseGeo } = columnGeometry({ order: 'ionic', height: s.colH, detail: 0.18 });
    const colRingR = s.R - 0.55;
    for (let i = 0; i < s.cols; i++) {
      const a = (i / s.cols) * Math.PI * 2;
      const cx = Math.cos(a) * colRingR;
      const cz = Math.sin(a) * colRingR;
      const cg = colBaseGeo.clone();
      cg.rotateY(-a);
      cg.translate(cx, floorTopY, cz);
      marbleGeos.push(cg);
    }

    // Carved circular architrave, frieze drum, gilded molding rings & overhanging cornice
    const entY = floorTopY + s.colH;
    const archi = new THREE.CylinderGeometry(s.R + 0.15, s.R + 0.08, 0.72, 28, 1, false);
    archi.translate(0, entY + 0.36, 0);
    marbleGeos.push(archi);
    const frieze = new THREE.CylinderGeometry(s.R + 0.22, s.R + 0.22, 0.92, 28);
    frieze.translate(0, entY + 1.18, 0);
    marbleGeos.push(frieze);
    const cornice = new THREE.CylinderGeometry(s.R + 0.78, s.R + 0.28, 0.46, 28);
    cornice.translate(0, entY + 1.86, 0);
    marbleGeos.push(cornice);
    const parapet = new THREE.CylinderGeometry(s.R + 0.52, s.R + 0.52, 0.36, 28);
    parapet.translate(0, entY + 2.26, 0);
    marbleGeos.push(parapet);

    // Gilded frieze trim rings (upper & lower bands catching sunlight!)
    for (const fy of [entY + 0.74, entY + 1.62, entY + 2.12]) {
      const ring = new THREE.TorusGeometry(s.R + 0.28, 0.09, 6, 28);
      ring.rotateX(Math.PI * 0.5);
      ring.translate(0, fy, 0);
      goldGeos.push(ring);
    }

    // Gleaming ribbed golden-bronze hemispherical dome (lean segs for >=34 FPS!)
    const domeBaseY = entY + 2.32;
    const domeR = s.R * 0.96;
    const dome = new THREE.SphereGeometry(domeR, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    dome.scale(1.0, 0.62, 1.0);
    dome.translate(0, domeBaseY, 0);
    goldGeos.push(dome);

    // 12 raised meridian ribs across the golden dome
    const domeH = domeR * 0.62;
    for (let r = 0; r < 12; r++) {
      const a = (r / 12) * Math.PI * 2;
      const rib = new THREE.TorusGeometry(domeR + 0.04, 0.085, 4, 8, Math.PI * 0.48);
      rib.scale(1.0, 0.62, 1.0);
      rib.rotateY(a);
      rib.translate(0, domeBaseY, 0);
      goldGeos.push(rib);
    }

    // Circular gilded cupola lantern + tall gilded finial at dome apex
    const apexY = domeBaseY + domeH;
    const cupBase = new THREE.CylinderGeometry(1.35, 1.52, 0.36, 16);
    cupBase.translate(0, apexY - 0.12, 0);
    marbleGeos.push(cupBase);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const pil = new THREE.CylinderGeometry(0.11, 0.12, 1.45, 7);
      pil.translate(Math.cos(a) * 1.05, apexY + 0.78, Math.sin(a) * 1.05);
      marbleGeos.push(pil);
    }
    const cupCap = new THREE.ConeGeometry(1.48, 1.15, 16);
    cupCap.translate(0, apexY + 2.02, 0);
    goldGeos.push(cupCap);
    const finialShaft = new THREE.CylinderGeometry(0.10, 0.22, 1.85, 8);
    finialShaft.translate(0, apexY + 3.25, 0);
    goldGeos.push(finialShaft);
    const finialOrb = new THREE.SphereGeometry(0.36, 10, 8);
    finialOrb.translate(0, apexY + 3.95, 0);
    goldGeos.push(finialOrb);

    // Interior stepped marble pedestal + hero statue
    const ped1 = new THREE.CylinderGeometry(1.65, 1.85, 0.45, 14);
    ped1.translate(0, floorTopY + 0.22, 0);
    marbleGeos.push(ped1);
    const ped2 = new THREE.CylinderGeometry(1.12, 1.24, 1.35, 14);
    ped2.translate(0, floorTopY + 1.12, 0);
    marbleGeos.push(ped2);
    if (heroFigGeo) {
      const st = new THREE.Mesh(heroFigGeo, parian);
      st.scale.setScalar(2.35);
      st.position.set(0, floorTopY + 1.82, 0);
      st.castShadow = false;
      st.userData.castShadow = false;
      g.add(st);
    }

    // (No medieval blue banners between classical rotunda columns!)

    // 4 bronze tripod braziers around the crepidoma perimeter
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2;
      const br = s.R + 1.55;
      pushTripodBrazierGeos(bronzeGeos, flameGeos, Math.cos(a) * br, -0.35, Math.sin(a) * br, 1.05);
    }

    const mPod = mergeToMesh(porosGeos, poros, { castShadow: false, receiveShadow: true, name: `${s.name}:podium` });
    const mMar = mergeToMesh(marbleGeos, pentelic, { castShadow: s.castMain, receiveShadow: true, name: `${s.name}:marble` });
    const mGld = mergeToMesh(goldGeos, goldDome, { castShadow: false, receiveShadow: true, name: `${s.name}:gold-dome` });
    const mBrz = mergeToMesh(bronzeGeos, bronze, { castShadow: false, receiveShadow: true, name: `${s.name}:braziers` });
    const mFlm = mergeToMesh(flameGeos, flameMat, { castShadow: false, receiveShadow: false, name: `${s.name}:flames` });
    const mBan = mergeToMesh(bannerGeos, bannerMat, { castShadow: false, receiveShadow: false, name: `${s.name}:banners` });
    for (const m of [mPod, mMar, mGld, mBrz, mFlm, mBan]) if (m) g.add(m);
    // Add a grand carved marble access staircase descending cleanly down to terrain (Areopagus faces West toward shot_074 approach!)
    let bestDir = s.name === 'AreopagusGoldenRotunda' ? [-1, 0] : [0, 1];
    if (s.name !== 'AreopagusGoldenRotunda') {
      let bestH = -1e9;
      for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const hSide = heightAt(s.x + dx * (s.R + 4.0), s.z + dz * (s.R + 4.0));
        if (hSide > bestH) { bestH = hSide; bestDir = [dx, dz]; }
      }
    }
    addGroundConnectingStaircase(g, {
      startX: bestDir[0] * (s.R + 2.45), startY: -0.68, startZ: bestDir[1] * (s.R + 2.45),
      dirX: bestDir[0], dirZ: bestDir[1], width: 4.8, minDrop: 0.25,
      stepMat: pentelic, wallMat: poros,
      name: `${s.name}:access-stairs`,
    });
    root.add(g);
  }
  return root;
}

/**
 * 2. TWO GRAND MULTI-ARCH DRESSED-STONE CLASSICAL AQUEDUCTS (inspired by media/shot2.jpg!)
 * Tall dressed limestone piers sinking deeply into terrain, true semicircular voussoir arches,
 * chamfered Pentelic stringcourse coping & gleaming animated turquoise-azure water channel.
 * Merged into only 4 meshes total across BOTH aqueducts for maximum FPS!
 */
function buildClassicalAqueducts() {
  const root = new THREE.Group();
  root.name = 'v6-classical-aqueducts';

  const poros = marbleMaterial({ variant: 'poros', tint: 0xcabca4 });
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const waterMat = getAegeanTurquoiseWaterMaterial();

  const stoneGeos = [];
  const trimGeos = [];
  const waterGeos = [];

  const SPANS = [
    // 1. Eridanos / Outer Kerameikos Grand Aqueduct (sweeps 5-6 visible arches across V9 right side & V7!)
    { name: 'EridanosAqueduct', x0: -910, z0: -835, x1: -690, z1: -655, deckLift: 17.5, baySpan: 13.5, width: 4.8 },
    // 2. Ilissos East Valley Grand Aqueduct (SE/East hillside valley — sweeping across V6 upper-right horizon & V7!)
    { name: 'IlissosAqueduct',  x0:  245, z0: -110, x1:  485, z1:  115, deckLift: 18.0, baySpan: 14.2, width: 4.8 },
  ];

  for (const sp of SPANS) {
    const dx = sp.x1 - sp.x0;
    const dz = sp.z1 - sp.z0;
    const totalLen = Math.hypot(dx, dz);
    const numBays = Math.max(8, Math.round(totalLen / sp.baySpan));
    const bayLen = totalLen / numBays;
    const rotY = Math.atan2(dx, dz); // local +Z runs from p0 -> p1

    // Sample terrain along the span to choose a commanding level/gently-sloped aqueduct deck elevation
    let hMaxSpan = -1e9;
    for (let i = 0; i <= numBays; i++) {
      const t = i / numBays;
      const h = heightAt(sp.x0 + dx * t, sp.z0 + dz * t);
      if (h > hMaxSpan) hMaxSpan = h;
    }
    const deckY = hMaxSpan + sp.deckLift;
    const archR = bayLen * 0.36;
    const pierThick = bayLen - archR * 2;
    const springY = deckY - archR - 2.35;

    const placeLocal = (geo, lx, ly, lz) => {
      geo.translate(lx, ly, lz);
      geo.rotateY(rotY);
      geo.translate(sp.x0, 0, sp.z0);
      return geo;
    };

    // Piers at each bay boundary (0..numBays) — extend solidly up to deck underside so ZERO black spandrel slits!
    for (let i = 0; i <= numBays; i++) {
      const lz = i * bayLen;
      const wx = sp.x0 + (dx * i) / numBays;
      const wz = sp.z0 + (dz * i) / numBays;
      const gnd = heightAt(wx, wz);
      const footY = gnd - 9.0;
      const pierTopY = deckY - 1.15;
      const pierH = Math.max(6.0, pierTopY - footY);

      // Main dressed-stone pier shaft extending solidly through the spandrel + battered base plinth
      stoneGeos.push(placeLocal(makeBoxGeo(sp.width, pierH, pierThick + 0.35), 0, footY + pierH * 0.5, lz));
      stoneGeos.push(placeLocal(makeBoxGeo(sp.width + 0.9, 4.5, pierThick + 0.9), 0, gnd - 0.8, lz));
      // Projecting Pentelic impost capital at arch springing
      trimGeos.push(placeLocal(makeBoxGeo(sp.width + 0.65, 0.52, pierThick + 0.65), 0, springY + 0.12, lz));
    }

    // Smooth semicircular ExtrudeGeometry spandrel arch + 15 radial wedge voussoirs + projecting keystone (ZERO Minecraft voxel blocks!)
    const archWallTop = deckY - 1.15;
    const spandrelShape = new THREE.Shape();
    const halfBay = bayLen * 0.5;
    spandrelShape.moveTo(-halfBay, springY);
    spandrelShape.lineTo(-archR, springY);
    spandrelShape.absarc(0, springY, archR, Math.PI, 0, true);
    spandrelShape.lineTo(halfBay, springY);
    spandrelShape.lineTo(halfBay, archWallTop);
    spandrelShape.lineTo(-halfBay, archWallTop);
    spandrelShape.closePath();
    const baySpandrelBase = new THREE.ExtrudeGeometry(spandrelShape, {
      depth: sp.width,
      bevelEnabled: false,
      curveSegments: 9,
    });
    // Rotate so extruded shape lies in YZ plane (width along X, arch span along Z, height along Y!)
    baySpandrelBase.rotateY(-Math.PI * 0.5);
    baySpandrelBase.translate(sp.width * 0.5, 0, 0);

    const archSegs = 11;
    for (let i = 0; i < numBays; i++) {
      const cz = (i + 0.5) * bayLen;
      const spClone = baySpandrelBase.clone();
      stoneGeos.push(placeLocal(spClone, 0, 0, cz));

      // 15 crisp radial Pentelic wedge-voussoir arch stones + bold projecting central keystone
      for (let k = 0; k < archSegs; k++) {
        const a = ((k + 0.5) / archSegs) * Math.PI;
        const isKey = k === Math.floor(archSegs / 2);
        const radMid = archR + (isKey ? 0.50 : 0.40);
        const az = cz - Math.cos(a) * radMid;
        const ay = springY + Math.sin(a) * radMid;
        const vThick = isKey ? 1.10 : 0.86;
        const segLen = (Math.PI * radMid) / archSegs * (isKey ? 1.18 : 1.04);
        const vox = new THREE.BoxGeometry(sp.width + (isKey ? 0.42 : 0.24), vThick, segLen);
        vox.rotateX(a - Math.PI * 0.5);
        trimGeos.push(placeLocal(vox, 0, ay, az));
      }
      // Solid crown entablature band above each arch bay
      stoneGeos.push(placeLocal(makeBoxGeo(sp.width, 1.45, bayLen + 0.25), 0, deckY - 0.68, cz));
    }
    baySpandrelBase.dispose();

    // Continuous chamfered Pentelic stringcourse coping + twin channel parapet walls + turquoise water channel
    const midZ = totalLen * 0.5;
    trimGeos.push(placeLocal(makeBoxGeo(sp.width + 0.85, 0.38, totalLen + pierThick), 0, deckY + 0.05, midZ));
    for (const sx of [-1, 1]) {
      stoneGeos.push(placeLocal(makeBoxGeo(0.75, 1.45, totalLen + pierThick), sx * (sp.width * 0.5 - 0.38), deckY + 0.92, midZ));
      trimGeos.push(placeLocal(makeBoxGeo(0.95, 0.22, totalLen + pierThick), sx * (sp.width * 0.5 - 0.38), deckY + 1.72, midZ));
    }
    // Gleaming animated turquoise-azure water channel along top trough
    const waterW = sp.width - 1.52;
    waterGeos.push(placeLocal(makeBoxGeo(waterW, 0.14, totalLen + pierThick - 0.4), 0, deckY + 1.18, midZ));
  }

  const mStone = mergeToMesh(stoneGeos, poros, { castShadow: false, receiveShadow: true, name: 'aqueducts:dressed-stone' });
  const mTrim = mergeToMesh(trimGeos, pentelic, { castShadow: false, receiveShadow: true, name: 'aqueducts:pentelic-trim' });
  const mWater = mergeToMesh(waterGeos, waterMat, { castShadow: false, receiveShadow: false, name: 'aqueducts:turquoise-water' });
  for (const m of [mStone, mTrim, mWater]) if (m) root.add(m);
  return root;
}

/** Push a museum-grade carved Classical Parian Marble Volute Krater Fountain Urn on a moulded plinth (replaces low-poly sphere lumps in shot_037!). */
function pushGuardianLionGeos(marbleGeos, x, y, z, rotY = 0, scale = 1.0) {
  const s = scale;
  const local = [];
  // Stepped carved marble fountain pedestal rising cleanly out of the reflecting pool
  local.push(makeBoxGeo(1.78 * s, 0.26 * s, 1.78 * s, 0, 0.13 * s, 0));
  local.push(makeBoxGeo(1.42 * s, 0.92 * s, 1.42 * s, 0, 0.72 * s, 0));
  local.push(makeBoxGeo(1.68 * s, 0.18 * s, 1.68 * s, 0, 1.26 * s, 0));
  const ly = 1.35 * s;

  // Smooth classical LatheGeometry Attic Volute Krater profile (foot, narrow stem, swelling belly, concave neck, overhanging moulded rim!)
  const profile = [
    [0.01, 0.00], [0.46, 0.00], [0.48, 0.10], [0.34, 0.18], [0.20, 0.30],
    [0.24, 0.44], [0.44, 0.62], [0.64, 0.92], [0.72, 1.24], [0.66, 1.52],
    [0.50, 1.70], [0.54, 1.88], [0.68, 2.04], [0.76, 2.12], [0.72, 2.18],
    [0.58, 2.16], [0.46, 1.98], [0.01, 1.82],
  ].map(([r, py]) => new THREE.Vector2(r * s, py * s));
  const urn = new THREE.LatheGeometry(profile, 14);
  urn.translate(0, ly, 0);
  local.push(urn);

  // Twin carved Classical volute S-scroll handles rising gracefully from belly to overhanging rim
  for (const sgn of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.64 * s, ly + 1.18 * s, 0),
      new THREE.Vector3(sgn * 0.88 * s, ly + 1.45 * s, 0),
      new THREE.Vector3(sgn * 0.90 * s, ly + 1.92 * s, 0),
      new THREE.Vector3(sgn * 0.78 * s, ly + 2.26 * s, 0),
      new THREE.Vector3(sgn * 0.64 * s, ly + 2.14 * s, 0),
    ]);
    local.push(new THREE.TubeGeometry(curve, 10, 0.068 * s, 6, false));
    // Carved top spiral volute boss on each handle
    const vol = new THREE.CylinderGeometry(0.11 * s, 0.11 * s, 0.14 * s, 10);
    vol.rotateX(Math.PI * 0.5);
    vol.translate(sgn * 0.76 * s, ly + 2.24 * s, 0);
    local.push(vol);
  }

  for (const g of local) {
    if (rotY) g.rotateY(rotY);
    g.translate(x, y, z);
    marbleGeos.push(g);
  }
}

/**
 * 3. TWO GRAND TERRACED NYMPHAEUM REFLECTING-POOL PLAZAS (inspired by ac_tour_04.jpg!)
 *   1) Grand Agora South-West Enneakrounos Nymphaeum Plaza (V3 foreground/mid-left beside Panathenaic Way!)
 *   2) Sanctuary of Dionysus Reflecting Court & Grand Marble Propylon + Colonnaded Stoa (V6 lower-left!)
 */
function buildNymphaeumPlazas() {
  const root = new THREE.Group();
  root.name = 'v6-nymphaeum-plazas';

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const parian = marbleMaterial({ variant: 'parian' });
  const poros = marbleMaterial({ variant: 'poros' });
  const waterMat = getAegeanTurquoiseWaterMaterial();
  const goldMat = getBurnishedGoldDomeMaterial();
  const bronze = bronzeMaterial();
  const flameMat = getMonumentFlameMaterial();
  const timberMat = marbleMaterial({ variant: 'weathered', tint: 0x6f4d32 });
  const vineMat = new THREE.MeshStandardNodeMaterial({ color: 0x2f4d24, roughness: 0.88, metalness: 0.0 });
  const lotusMat = new THREE.MeshStandardNodeMaterial({ color: 0xf7e4eb, roughness: 0.65, metalness: 0.0 });

  const PLAZAS = [
    {
      name: 'AgoraEnneakrounosNymphaeum',
      enu: [-355, -408],
      bearingDeg: 98,
      W: 25.0,
      D: 17.5,
      bannerStyle: 'royal',
      hasPropylon: false,
      castMain: true,
    },
    {
      name: 'DionysusReflectingCourtAndPropylon',
      enu: [66, 160],
      bearingDeg: 22,
      W: 26.0,
      D: 18.0,
      bannerStyle: 'crimson',
      hasPropylon: true,
      castMain: true,
    },
  ];

  for (const pl of PLAZAS) {
    const g = makeSiteGroup(pl.name, pl.enu, pl.bearingDeg, 0.35, { W: pl.W + 2.4, L: pl.D + 2.4, clearY: 0.42 });
    const marbleGeos = [];
    const parianGeos = [];
    const porosGeos = [];
    const waterGeos = [];
    const timberGeos = [];
    const vineGeos = [];
    const lotusGeos = [];
    const goldGeos = [];
    const bronzeGeos = [];
    const flameGeos = [];
    const bannerGeos = [];

    // Deep stepped battered analemma podium extending cleanly below hMin - 2.5m + Pentelic terrace deck & grand approach stair
    addFoundationPodium(g, pl.W + 0.8, pl.D + 0.8, 9.0, -0.36, poros);
    marbleGeos.push(makeBoxGeo(pl.W + 0.8, 0.42, pl.D + 0.8, 0, -0.18, 0));
    addGroundConnectingStaircase(g, {
      startX: 0, startY: -0.02, startZ: pl.D * 0.5 + 1.55,
      dirX: 0, dirZ: 1, width: 5.8,
      stepMat: pentelic, wallMat: poros,
      name: `${pl.name}:front-stairs`,
    });

    // Raised back pergola terrace (+1.2m high along -Z back half) + central grand marble stair
    const backD = 6.2;
    const backZ = -pl.D * 0.5 + backD * 0.5;
    marbleGeos.push(makeBoxGeo(pl.W, 1.25, backD, 0, 0.62, backZ));
    for (let st = 0; st < 5; st++) {
      marbleGeos.push(makeBoxGeo(5.2, 0.25, 0.42, 0, 0.12 + st * 0.25, backZ + backD * 0.5 + 1.8 - st * 0.38));
    }

    // Twin gleaming turquoise-azure reflecting water basins flanking the central promenade (front half +Z)
    const poolW = pl.W * 0.38;
    const poolD = pl.D - backD - 2.6;
    const poolZ = backZ + backD * 0.5 + poolD * 0.5 + 1.15;
    for (const sx of [-1, 1]) {
      const px = sx * (pl.W * 0.27);
      // Moulded Pentelic pool curb walls framing the basin
      const wallH = 0.58;
      marbleGeos.push(makeBoxGeo(poolW + 0.7, wallH, 0.42, px, wallH * 0.5, poolZ - poolD * 0.5 - 0.16));
      marbleGeos.push(makeBoxGeo(poolW + 0.7, wallH, 0.42, px, wallH * 0.5, poolZ + poolD * 0.5 + 0.16));
      marbleGeos.push(makeBoxGeo(0.42, wallH, poolD + 0.5, px - poolW * 0.5 - 0.16, wallH * 0.5, poolZ));
      marbleGeos.push(makeBoxGeo(0.42, wallH, poolD + 0.5, px + poolW * 0.5 + 0.16, wallH * 0.5, poolZ));
      // Dark weathered stone cistern floor + muted dark greenish-grey water surface (ZERO bright cyan resort pool!)
      porosGeos.push(makeBoxGeo(poolW, 0.08, poolD, px, 0.06, poolZ));
      waterGeos.push(makeBoxGeo(poolW - 0.04, 0.08, poolD - 0.04, px, 0.44, poolZ));

      // Floating lily-pad clusters & pale lotus blossoms in the turquoise water (ac_tour_04.jpg!)
      for (let lp = 0; lp < 6; lp++) {
        const lx = px + (lp % 3 - 1) * (poolW * 0.26) + (lp * 0.37 % 0.7 - 0.35);
        const lz = poolZ + (lp < 3 ? -1 : 1) * (poolD * 0.24) + ((lp * 0.53) % 0.6 - 0.3);
        const pad = new THREE.CylinderGeometry(0.42, 0.42, 0.04, 8);
        pad.translate(lx, 0.49, lz);
        vineGeos.push(pad);
        if (lp % 2 === 0) {
          const fl = new THREE.ConeGeometry(0.14, 0.16, 6);
          fl.rotateX(Math.PI);
          fl.translate(lx, 0.56, lz);
          lotusGeos.push(fl);
        }
      }

      // Carved marble guardian lion seated proudly on a plinth inside each reflecting pool!
      pushGuardianLionGeos(parianGeos, px, 0.08, poolZ - 0.4, 0, 1.02);
    }

    // Colonnaded Marble Pergola / Stoa along the raised back terrace (lean detail 0.20!)
    const colH = 5.4;
    const { geometry: colBaseGeo } = columnGeometry({ order: 'ionic', height: colH, detail: 0.20 });
    const colY = 1.24;
    const nCols = 8;
    for (let i = 0; i < nCols; i++) {
      const cx = -pl.W * 0.44 + (i / (nCols - 1)) * (pl.W * 0.88);
      for (const cz of [backZ + backD * 0.38, backZ - backD * 0.36]) {
        const cg = colBaseGeo.clone();
        cg.translate(cx, colY, cz);
        marbleGeos.push(cg);
      }
    }

    // Marble architrave beams + overhanging cornice + timber pergola rafters + lush green trailing vines!
    const entY = colY + colH;
    marbleGeos.push(makeBoxGeo(pl.W + 0.4, 0.68, 0.82, 0, entY + 0.34, backZ + backD * 0.38));
    marbleGeos.push(makeBoxGeo(pl.W + 0.4, 0.68, 0.82, 0, entY + 0.34, backZ - backD * 0.36));
    marbleGeos.push(makeBoxGeo(0.82, 0.68, backD, -pl.W * 0.44, entY + 0.34, backZ));
    marbleGeos.push(makeBoxGeo(0.82, 0.68, backD, pl.W * 0.44, entY + 0.34, backZ));
    for (let r = 0; r < 11; r++) {
      const rx = -pl.W * 0.44 + (r / 10) * (pl.W * 0.88);
      timberGeos.push(makeBoxGeo(0.22, 0.24, backD + 0.9, rx, entY + 0.80, backZ));
    }
    // Slender draped Mediterranean vine garlands hugging the pergola beams & eaves (zero blocky balls!)
    for (const sz of [-1, 1]) {
      const ez = backZ + sz * (backD * 0.43);
      for (let v = 0; v < 7; v++) {
        const vx = -pl.W * 0.42 + (v + 0.5) * (pl.W * 0.84 / 7);
        const sag = new THREE.TorusGeometry(1.65, 0.14, 5, 10, Math.PI * 0.72);
        sag.rotateZ(Math.PI + Math.PI * 0.14);
        sag.scale(1.0, 0.36, 0.75);
        sag.translate(vx, entY + 0.84, ez);
        vineGeos.push(sag);
      }
      // Thin leaf runner hugging the upper timber eave
      vineGeos.push(makeBoxGeo(pl.W * 0.92, 0.16, 0.28, 0, entY + 0.94, ez));
    }

    // Draped royal-blue / crimson ceremonial banners hanging from the pergola colonnade!
    for (let b = 0; b < 5; b++) {
      const bx = -pl.W * 0.36 + (b / 4) * (pl.W * 0.72);
      bannerGeos.push(makeMonumentBannerGeo(1.25, 3.4, bx, entY - 0.05, backZ + backD * 0.42, 0));
      goldGeos.push(makeBoxGeo(1.48, 0.08, 0.08, bx, entY - 0.05, backZ + backD * 0.42));
    }

    // Optional Grand Marble Propylon Archway on the front (+Z) entrance for Sanctuary of Dionysus (V6!)
    const propRoofGeos = [];
    if (pl.hasPropylon) {
      const propZ = pl.D * 0.5 - 0.4;
      const pColH = 5.6;
      const { geometry: pColGeo } = columnGeometry({ order: 'doric', height: pColH, detail: 0.20 });
      for (const sx of [-3.6, -2.2, 2.2, 3.6]) {
        const cg = pColGeo.clone();
        cg.translate(sx, 0.04, propZ);
        marbleGeos.push(cg);
      }
      // Architrave + overhanging horizontal geison cornice shelf
      marbleGeos.push(makeBoxGeo(9.2, 0.86, 1.75, 0, pColH + 0.46, propZ));
      marbleGeos.push(makeBoxGeo(10.0, 0.22, 2.15, 0, pColH + 0.96, propZ));
      // Recessed classical triangular tympanum
      const pedW = 9.0;
      const pedH = 1.60;
      const sh = new THREE.Shape();
      sh.moveTo(-pedW * 0.5, 0);
      sh.lineTo(pedW * 0.5, 0);
      sh.lineTo(0, pedH);
      sh.closePath();
      const pedGeo = new THREE.ExtrudeGeometry(sh, { depth: 1.32, bevelEnabled: false });
      pedGeo.translate(0, pColH + 1.06, propZ - 0.66);
      parianGeos.push(pedGeo);
      // Projecting raking marble cornice beams + warm terracotta pitched roof slopes!
      const slopeLen = Math.hypot(pedW * 0.52, pedH) + 0.45;
      const slopeA = Math.atan2(pedH, pedW * 0.52);
      for (const sx of [-1, 1]) {
        marbleGeos.push(makeBoxGeo(slopeLen, 0.22, 2.18, sx * pedW * 0.26, pColH + 1.08 + pedH * 0.5, propZ, 0, 0, -sx * slopeA));
        propRoofGeos.push(makeBoxGeo(slopeLen, 0.16, 2.38, sx * pedW * 0.26, pColH + 1.24 + pedH * 0.5, propZ, 0, 0, -sx * slopeA));
      }
      // Gilded central & corner acroteria crowning the Propylon
      const acro = new THREE.ConeGeometry(0.36, 1.05, 6);
      acro.translate(0, pColH + 1.15 + pedH + 0.52, propZ);
      goldGeos.push(acro);
    }

    // 4 flanking smoking bronze tripod braziers
    for (const [bx, by, bz] of [
      [-3.1, 1.24, backZ + backD * 0.5 + 0.25],
      [ 3.1, 1.24, backZ + backD * 0.5 + 0.25],
      [-3.2, 0.04, pl.D * 0.5 - 1.1],
      [ 3.2, 0.04, pl.D * 0.5 - 1.1],
    ]) {
      pushTripodBrazierGeos(bronzeGeos, flameGeos, bx, by, bz, 0.95);
    }

    const bannerMat = getEpicBannerMaterial(pl.bannerStyle);
    const meshes = [
      mergeToMesh(porosGeos, poros, { castShadow: false, receiveShadow: true, name: `${pl.name}:podium` }),
      mergeToMesh(marbleGeos, pentelic, { castShadow: pl.castMain, receiveShadow: true, name: `${pl.name}:marble` }),
      mergeToMesh(parianGeos, parian, { castShadow: false, receiveShadow: true, name: `${pl.name}:lions` }),
      mergeToMesh(waterGeos, waterMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:water` }),
      mergeToMesh(timberGeos, timberMat, { castShadow: false, receiveShadow: true, name: `${pl.name}:pergola-timber` }),
      mergeToMesh(vineGeos, vineMat, { castShadow: false, receiveShadow: true, name: `${pl.name}:vines-lilies` }),
      mergeToMesh(lotusGeos, lotusMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:lotus` }),
      mergeToMesh(goldGeos, goldMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:gold` }),
      mergeToMesh(bronzeGeos, bronze, { castShadow: false, receiveShadow: true, name: `${pl.name}:braziers` }),
      mergeToMesh(flameGeos, flameMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:flames` }),
      mergeToMesh(bannerGeos, bannerMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:banners` }),
      propRoofGeos.length ? mergeToMesh(propRoofGeos, monumentTiledRoofMaterial(0xb46f4c), { castShadow: false, receiveShadow: true, name: `${pl.name}:propylon-roof` }) : null,
    ];
    for (const m of meshes) if (m) g.add(m);
    root.add(g);
  }
  return root;
}

/**
 * 4. MONUMENTAL ACADEMY PERISTYLE GYMNASIUM (V9 upper-left behind the olive orchard/vineyards!)
 * Full 4-sided fluted marble peristyle courtyard, warm sun-baked Mediterranean terracotta hipped
 * colonnade roofs, shimmering turquoise central reflecting pool & gilded hero statue.
 */
function buildAcademyPeristyleGymnasium() {
  const W = 34.0;
  const L = 26.0;
  const wingD = 5.4;
  const colH = 5.2;
  const g = makeSiteGroup('AcademyPeristyleGymnasium', [-596, -844], 38, 0.35, { W: W + 2.4, L: L + 2.4, clearY: 0.42 });

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const terracotta = monumentTiledRoofMaterial(0xb46f4c);
  const waterMat = getAegeanTurquoiseWaterMaterial();
  const goldMat = getBurnishedGoldDomeMaterial();
  const bannerMat = getEpicBannerMaterial('royal');

  const porosGeos = [];
  const marbleGeos = [];
  const roofGeos = [];
  const waterGeos = [];
  const goldGeos = [];
  const bannerGeos = [];

  // Deep battered analemma podium extending cleanly below hMin - 2.5m + 3-step crepidoma + front approach stairs
  addFoundationPodium(g, W + 1.4, L + 1.4, 9.0, -0.70, poros);
  for (let st = 0; st < 3; st++) {
    marbleGeos.push(makeBoxGeo(W + (2 - st) * 0.75, 0.28, L + (2 - st) * 0.75, 0, -0.56 + st * 0.28, 0));
  }
  addGroundConnectingStaircase(g, {
    startX: 0, startY: -0.68, startZ: L * 0.5 + 1.85,
    dirX: 0, dirZ: 1, width: 7.4, minDrop: 0.25,
    stepMat: pentelic, wallMat: poros,
    name: 'AcademyPeristyleGymnasium:front-stairs',
  });
  addGroundConnectingStaircase(g, {
    startX: 0, startY: -0.68, startZ: -(L * 0.5 + 1.85),
    dirX: 0, dirZ: -1, width: 6.4, minDrop: 0.25,
    stepMat: pentelic, wallMat: poros,
    name: 'AcademyPeristyleGymnasium:rear-stairs',
  });
  const floorY = 0.14;

  // Open 4-sided outer fluted Doric colonnade gallery (lean detail 0.18 for >=34 FPS!)
  const outColGeo = columnGeometry({ order: 'doric', height: colH, detail: 0.18 }).geometry;
  for (let i = 0; i < 10; i++) {
    const cx = -W * 0.47 + (i / 9) * (W * 0.94);
    for (const cz of [-L * 0.47, L * 0.47]) {
      const cg = outColGeo.clone();
      cg.translate(cx, floorY, cz);
      marbleGeos.push(cg);
    }
  }
  for (let j = 1; j < 7; j++) {
    const cz = -L * 0.47 + (j / 7) * (L * 0.94);
    for (const cx of [-W * 0.47, W * 0.47]) {
      const cg = outColGeo.clone();
      cg.translate(cx, floorY, cz);
      marbleGeos.push(cg);
    }
  }
  // Outer continuous marble architrave & cornice supporting the terracotta hipped roofs
  const entOuterY = floorY + colH;
  marbleGeos.push(makeBoxGeo(W + 0.4, 0.72, 0.82, 0, entOuterY + 0.36, -L * 0.47));
  marbleGeos.push(makeBoxGeo(W + 0.4, 0.72, 0.82, 0, entOuterY + 0.36, L * 0.47));
  marbleGeos.push(makeBoxGeo(0.82, 0.72, L + 0.4, -W * 0.47, entOuterY + 0.36, 0));
  marbleGeos.push(makeBoxGeo(0.82, 0.72, L + 0.4, W * 0.47, entOuterY + 0.36, 0));

  // Inner 4-sided fluted Doric peristyle colonnade framing the open courtyard
  const cW = W - wingD * 2;
  const cL = L - wingD * 2;
  const { geometry: colBaseGeo } = columnGeometry({ order: 'doric', height: colH, detail: 0.18 });
  const nx = 8;
  const nz = 6;
  for (let i = 0; i < nx; i++) {
    const cx = -cW * 0.5 + (i / (nx - 1)) * cW;
    for (const cz of [-cL * 0.5, cL * 0.5]) {
      const cg = colBaseGeo.clone();
      cg.translate(cx, floorY, cz);
      marbleGeos.push(cg);
    }
  }
  for (let j = 1; j < nz - 1; j++) {
    const cz = -cL * 0.5 + (j / (nz - 1)) * cL;
    for (const cx of [-cW * 0.5, cW * 0.5]) {
      const cg = colBaseGeo.clone();
      cg.translate(cx, floorY, cz);
      marbleGeos.push(cg);
    }
  }

  // Inner peristyle entablature + 4 warm sun-baked Mediterranean terracotta hipped wing roofs!
  const entY = floorY + colH;
  marbleGeos.push(makeBoxGeo(cW + 1.0, 0.72, 0.75, 0, entY + 0.36, -cL * 0.5));
  marbleGeos.push(makeBoxGeo(cW + 1.0, 0.72, 0.75, 0, entY + 0.36, cL * 0.5));
  marbleGeos.push(makeBoxGeo(0.75, 0.72, cL + 1.0, -cW * 0.5, entY + 0.36, 0));
  marbleGeos.push(makeBoxGeo(0.75, 0.72, cL + 1.0, cW * 0.5, entY + 0.36, 0));

  const roofY = entY + 0.85;
  const roofH = 1.65;
  // North & South pitched roof wings
  for (const sz of [-1, 1]) {
    const zMid = sz * (L * 0.5 - wingD * 0.5);
    const slopeA = Math.atan2(roofH, wingD * 0.55);
    const slopeLen = Math.hypot(wingD * 0.55, roofH) + 0.45;
    roofGeos.push(makeBoxGeo(W + 0.8, 0.24, slopeLen, 0, roofY + roofH * 0.5, zMid - wingD * 0.25, -slopeA, 0, 0));
    roofGeos.push(makeBoxGeo(W + 0.8, 0.24, slopeLen, 0, roofY + roofH * 0.5, zMid + wingD * 0.25, slopeA, 0, 0));
    goldGeos.push(makeBoxGeo(W + 0.4, 0.16, 0.22, 0, roofY + roofH + 0.08, zMid));
  }
  // East & West pitched roof wings
  for (const sx of [-1, 1]) {
    const xMid = sx * (W * 0.5 - wingD * 0.5);
    const slopeA = Math.atan2(roofH, wingD * 0.55);
    const slopeLen = Math.hypot(wingD * 0.55, roofH) + 0.45;
    roofGeos.push(makeBoxGeo(slopeLen, 0.24, cL + 1.2, xMid - wingD * 0.25, roofY + roofH * 0.5, 0, 0, 0, slopeA));
    roofGeos.push(makeBoxGeo(slopeLen, 0.24, cL + 1.2, xMid + wingD * 0.25, roofY + roofH * 0.5, 0, 0, 0, -slopeA));
    goldGeos.push(makeBoxGeo(0.22, 0.16, cL + 1.0, xMid, roofY + roofH + 0.08, 0));
  }

  // Authentic Classical Palaestra wrestling court (`konistra` compacted Attic sand + Pentelic perimeter drainage curb — ZERO swimming-pool cyan floor!)
  const pW = cW * 0.72;
  const pL = cL * 0.68;
  const konistraSandMat = marbleMaterial({ variant: 'poros', tint: 0xd8c39b, roughness: 0.96 });
  marbleGeos.push(
    makeBoxGeo(pW + 0.9, 0.36, 0.45, 0, floorY + 0.18, -pL * 0.5 - 0.22),
    makeBoxGeo(pW + 0.9, 0.36, 0.45, 0, floorY + 0.18, pL * 0.5 + 0.22),
    makeBoxGeo(0.45, 0.36, pL + 0.9, -pW * 0.5 - 0.22, floorY + 0.18, 0),
    makeBoxGeo(0.45, 0.36, pL + 0.9, pW * 0.5 + 0.22, floorY + 0.18, 0),
  );
  waterGeos.push(makeBoxGeo(pW, 0.12, pL, 0, floorY + 0.08, 0));
  // Central gilded bronze hero statue (Hermes/Apollo of the Palaestra) on stepped marble plinth at rear edge of court
  marbleGeos.push(makeBoxGeo(1.8, 1.4, 1.8, 0, floorY + 0.72, -pL * 0.32));
  const heroGeo = getSculptedFigureGeometry('apollo') || getSculptedFigureGeometry('athena');
  if (heroGeo) {
    const st = new THREE.Mesh(heroGeo, goldMat);
    st.scale.setScalar(2.1);
    st.position.set(0, floorY + 1.44, -pL * 0.32);
    st.castShadow = false;
    st.userData.castShadow = false;
    g.add(st);
  }

  // Draped royal-blue Athenian banners flanking the front entrance
  for (const sx of [-4.2, 4.2]) {
    bannerGeos.push(makeMonumentBannerGeo(1.3, 3.6, sx, entY - 0.1, L * 0.5 + 0.12, 0));
  }

  const meshes = [
    mergeToMesh(porosGeos, poros, { castShadow: false, receiveShadow: true, name: 'academy:podium' }),
    mergeToMesh(marbleGeos, pentelic, { castShadow: false, receiveShadow: true, name: 'academy:marble' }),
    mergeToMesh(roofGeos, terracotta, { castShadow: false, receiveShadow: true, name: 'academy:terracotta-roof' }),
    mergeToMesh(waterGeos, konistraSandMat, { castShadow: false, receiveShadow: true, name: 'academy:konistra-sand' }),
    mergeToMesh(goldGeos, goldMat, { castShadow: false, receiveShadow: false, name: 'academy:gold-trim' }),
    mergeToMesh(bannerGeos, bannerMat, { castShadow: false, receiveShadow: false, name: 'academy:banners' }),
  ];
  for (const m of meshes) if (m) g.add(m);
  return g;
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
    const fp = sampleFootprintTerrain(s.enu, s.bearingDeg, s.W + 2.8, s.L + 2.8, 0.6);
    const y = Math.max(fp.hC + 1.55, fp.hMax + 0.45);
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    grp.userData.siteTerrain = { ...fp, y, W: s.W + 2.8, L: s.L + 2.8, enu: s.enu, bearingDeg: s.bearingDeg };
    disableTempleGoldShadows(grp);
    addFoundationPodium(grp, s.W + 3.0, s.L + 3.0, 10.5, -1.5, marbleMaterial({ variant: 'poros' }), { buttresses: true, buttressPitch: 11.0 });
    addDoricPolychromyBands(grp, s.W, s.L, s.colH, 8, 17);
    // Coffered marble peristyle ceiling visible inside Parthenon colonnade (V1, V2!)
    addCofferedPorticoCeiling(grp, s.W - 2.6, s.L - 2.6, s.colH + 0.15, marbleMaterial({ variant: 'pentelic' }), marbleMaterial({ variant: 'pentelic' }), { step: 3.6 });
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
      roofTint: 0xe6dac4,
      detail: 0.8,
      name: 'TempleOfAthenaNike',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 4.2;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    disableTempleGoldShadows(grp);
    // Articulated stepped battered ashlar Mycenaean/Classical Nike Bastion (ZERO plain poros boxes!)
    const bastionMat = marbleMaterial({ variant: 'poros' });
    const trimMat = marbleMaterial({ variant: 'pentelic' });
    const parapetMat = marbleMaterial({ variant: 'parian' });
    const darkNiche = marbleMaterial({ variant: 'interior', tint: 0x2c251e });
    addBox(grp, 12.8, 8.5, 15.2, 0, -10.5, 0, bastionMat);
    addBox(grp, 11.4, 5.5, 13.8, 0, -3.6, 0, bastionMat);
    // Stepped ashlar courses, battered plinth ledges, corner drafted quoins & dentil cornice on Nike Bastion!
    addWallArchitecturalRelief(grp, 11.4, 13.8, 5.5, -6.35, bastionMat, trimMat, {
      orthostateH: 1.35, courseStep: 1.15, dentils: true,
    });
    const bPils = [
      { x: -5.78, z: -6.98, w: 0.92, d: 0.92 },
      { x: 5.78, z: -6.98, w: 0.92, d: 0.92 },
      { x: -5.78, z: 6.98, w: 0.92, d: 0.92 },
      { x: 5.78, z: 6.98, w: 0.92, d: 0.92 },
    ];
    addMouldedAntaPilasters(grp, bPils, 5.5, -6.35, trimMat);
    // Authentic Classical recessed ashlar votive niche on West bastion face (-Z) w/ carved marble relief stele (ZERO brown cabinet doors!)
    const nicheStone = marbleMaterial({ variant: 'poros', tint: 0x9b8e78 });
    addBox(grp, 2.9, 2.6, 0.18, 0, -3.55, -6.92, nicheStone, false);
    // Moulded stepped Pentelic architrave frame + pedimented hood framing the votive niche
    addBox(grp, 0.34, 2.85, 0.42, -1.58, -3.55, -6.96, trimMat);
    addBox(grp, 0.34, 2.85, 0.42, 1.58, -3.55, -6.96, trimMat);
    addBox(grp, 3.85, 0.28, 0.56, 0, -2.02, -7.02, trimMat);
    addBox(grp, 4.10, 0.16, 0.66, 0, -1.80, -7.06, trimMat);
    addBox(grp, 3.70, 0.24, 0.52, 0, -4.98, -7.00, trimMat);
    // Carved Parian marble votive relief stele & plinth recessed inside the ashlar niche
    addBox(grp, 1.45, 0.26, 0.34, 0, -4.72, -6.95, parapetMat);
    addBox(grp, 1.12, 1.85, 0.22, 0, -3.65, -6.95, parapetMat);
    addBox(grp, 1.32, 0.16, 0.30, 0, -2.66, -6.96, parapetMat);
    // Overhanging bastion cornice capstone + sculpted Nike Parapet slabs with carved pilasters
    addBox(grp, 12.2, 0.44, 14.6, 0, -0.85, 0, trimMat);
    addBox(grp, 11.4, 1.05, 0.28, 0, -0.20, -6.5, parapetMat);
    addBox(grp, 11.6, 0.16, 0.44, 0, 0.38, -6.5, trimMat);
    addBox(grp, 0.28, 1.05, 13.5, 5.6, -0.20, 0, parapetMat);
    addBox(grp, 0.44, 0.16, 13.7, 5.6, 0.38, 0, trimMat);
    addBox(grp, 0.28, 1.05, 13.5, -5.6, -0.20, 0, parapetMat);
    addBox(grp, 0.44, 0.16, 13.7, -5.6, 0.38, 0, trimMat);
    root.add(grp);
  }

  // Athena Promachos sculpted version in src/world/athens_sculptures.js

  // Brauroneion Pi-Stoa (warm Pentelic ashlar w/ back clerestory windows so V1 center reads as sunlit Classical sanctuary, never dark grey shed!)
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.brauroneion, colH: 4.5, wings: true, variant: 'pentelic', wallTint: 0xd4c4a8 }));
  root.add(buildChalkotheke());
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.arrephorion, H: 4.8, variant: 'pentelic' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.zeus_polieus, H: 3.4, variant: 'poros', courtyard: true }));
  {
    const a = MONUMENTS_406BCE.great_altar_athena;
    const g = makeSiteGroup('GreatAltarOfAthena', a.enu, a.bearingDeg, 0.15, { W: a.W + 1.4, L: a.L + 1.4, clearY: 0.35 });
    const m = marbleMaterial({ variant: 'pentelic' });
    const parian = marbleMaterial({ variant: 'parian' });
    const bronze = bronzeMaterial();
    addFoundationPodium(g, a.W + 1.4, a.L + 1.4, 4.0, -0.1, marbleMaterial({ variant: 'poros' }));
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
    // Bronze sacrificial altar grill table + glowing embers + volumetric sacrificial altar flame & rising incense smoke!
    addBox(g, a.W * 0.72, 0.14, a.L * 0.72, 0, 2.32, 0, bronze);
    const emberMat = new THREE.MeshStandardNodeMaterial({ color: 0x261812, emissive: 0xc83a08, emissiveIntensity: 1.4, roughness: 0.94 });
    addBox(g, a.W * 0.54, 0.16, a.L * 0.54, 0, 2.42, 0, emberMat, false);
    const altarFlames = [];
    for (const [fx, fz, sc] of [[0, -1.6, 1.2], [0.4, 0.2, 1.35], [-0.35, 1.8, 1.15]]) {
      for (const ang of [0, Math.PI * 0.33, Math.PI * 0.67]) {
        const p = new THREE.PlaneGeometry(0.72 * sc, 1.18 * sc, 3, 6);
        p.translate(0, 0.59 * sc, 0);
        p.rotateY(ang);
        p.translate(fx, 2.44, fz);
        altarFlames.push(p);
      }
    }
    const fM = mergeToMesh(altarFlames, getMonumentFlameMaterial(), { castShadow: false, receiveShadow: false, name: 'GreatAltar:flames' });
    if (fM) g.add(fM);
    // Soft radial-feathered translucent incense smoke wisp planes rising gently above the Great Altar of Athena (ZERO geometric blobs!)
    const smokeMat = new THREE.MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const su = uv().x.sub(0.5).mul(2.0);
    const sv = uv().y;
    const sDist = su.mul(su).add(sv.sub(0.45).mul(sv.sub(0.45))).sqrt();
    const sAlpha = smoothstep(0.95, 0.18, sDist).mul(smoothstep(0.0, 0.18, sv)).mul(smoothstep(1.0, 0.35, sv)).mul(0.16);
    smokeMat.colorNode = tslColor(0xefe8da);
    smokeMat.opacityNode = sAlpha;
    const smokeGeos = [];
    for (const ang of [0, Math.PI * 0.33, Math.PI * 0.67]) {
      const sp = new THREE.PlaneGeometry(3.2, 6.4);
      sp.translate(0, 3.2, 0);
      sp.rotateY(ang);
      sp.translate(0, 2.8, 0);
      smokeGeos.push(sp);
    }
    const sM = mergeToMesh(smokeGeos, smokeMat, { castShadow: false, receiveShadow: false, name: 'GreatAltar:smoke' });
    if (sM) g.add(sM);
    root.add(g);
  }

  // ---- 2. ACROPOLIS SLOPES ----
  root.add(buildPericleanTheatreOfDionysus());
  root.add(buildOdeionOfPericles());
  // Sanctuary of Asclepius (420 BCE Doric stoa seated cleanly on the South Slope rock-cut terrace at the foot of the Acropolis cliff!)
  root.add(buildClassicalStoa({
    ...MONUMENTS_406BCE.asclepieion,
    enu: [MONUMENTS_406BCE.asclepieion.enu[0], 86.0],
    colH: 4.4,
    variant: 'pentelic',
    wallTint: 0xd6c7ae,
  }));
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
      roofTint: 0xcc825a,
      detail: 0.55,
      name: 'NewTempleOfDionysus',
    });
    const fp = sampleFootprintTerrain(s.enu, s.bearingDeg, s.W + 2.0, s.L + 2.0, 0.6);
    const y = Math.max(fp.hC + 1.0, fp.hMax + 0.55);
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    grp.userData.siteTerrain = { ...fp, y, W: s.W + 2.0, L: s.L + 2.0, enu: s.enu, bearingDeg: s.bearingDeg };
    addFoundationPodium(grp, s.W + 2, s.L + 2, 8.5, -0.8);
    addGroundConnectingStaircase(grp, {
      startX: 0, startY: -0.78, startZ: s.L * 0.5 + 2.15,
      dirX: 0, dirZ: 1, width: 4.8,
      name: 'NewTempleOfDionysus:front-stairs',
    });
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
      roofTint: 0xce845a,
      detail: 0.75,
      name: 'Hephaisteion',
    });
    const fp = sampleFootprintTerrain(s.enu, s.bearingDeg, s.W + 2.8, s.L + 2.8, 0.6);
    const y = Math.max(fp.hC + 1.2, fp.hMax + 0.55);
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    grp.userData.siteTerrain = { ...fp, y, W: s.W + 2.8, L: s.L + 2.8, enu: s.enu, bearingDeg: s.bearingDeg };
    disableTempleGoldShadows(grp);
    addFoundationPodium(grp, s.W + 2.8, s.L + 2.8, 8.5, -1.05, marbleMaterial({ variant: 'poros' }), { buttresses: true, buttressPitch: 8.5 });
    addGroundConnectingStaircase(grp, {
      startX: 0, startY: -1.02, startZ: s.L * 0.5 + 2.55,
      dirX: 0, dirZ: 1, width: 6.4,
      stepMat: marbleMaterial({ variant: 'pentelic' }),
      wallMat: marbleMaterial({ variant: 'poros' }),
      name: 'Hephaisteion:east-stairs',
    });
    addDoricPolychromyBands(grp, s.W, s.L, s.colH, 6, 13);
    addCofferedPorticoCeiling(grp, s.W - 2.0, s.L - 2.0, s.colH + 0.12, marbleMaterial({ variant: 'pentelic' }), marbleMaterial({ variant: 'pentelic' }), { step: 2.6 });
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
      roofTint: 0xca8058,
      detail: 0.55,
      name: 'ApolloDelphinios',
    });
    const fp = sampleFootprintTerrain(s.enu, s.bearingDeg, s.W + 2.0, s.L + 2.0, 0.6);
    const y = Math.max(fp.hC + 1.0, fp.hMax + 0.50);
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    grp.userData.siteTerrain = { ...fp, y, W: s.W + 2.0, L: s.L + 2.0, enu: s.enu, bearingDeg: s.bearingDeg };
    addFoundationPodium(grp, s.W + 2, s.L + 2, 8.0, -0.8);
    addGroundConnectingStaircase(grp, {
      startX: 0, startY: -0.78, startZ: s.L * 0.5 + 2.15,
      dirX: 0, dirZ: 1, width: 5.2,
      name: 'ApolloDelphinios:front-stairs',
    });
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
      roofTint: 0xd28b62,
      detail: 0.7,
      name: 'ArtemisAgrotera',
    });
    const fp = sampleFootprintTerrain(s.enu, s.bearingDeg, s.W + 2.0, s.L + 2.0, 0.6);
    const y = Math.max(fp.hC + 1.0, fp.hMax + 0.50);
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    grp.userData.siteTerrain = { ...fp, y, W: s.W + 2.0, L: s.L + 2.0, enu: s.enu, bearingDeg: s.bearingDeg };
    addFoundationPodium(grp, s.W + 2, s.L + 2, 8.0, -0.8);
    addGroundConnectingStaircase(grp, {
      startX: 0, startY: -0.78, startZ: s.L * 0.5 + 2.15,
      dirX: 0, dirZ: 1, width: 3.8,
      name: 'ArtemisAgrotera:front-stairs',
    });
    disableShadowCast(grp);
    root.add(grp);
  }

  // ---- 5. V6 EPIC GOLDEN ROTUNDAS, ARCHED AQUEDUCTS, NYMPHAEUM PLAZAS & ACADEMY GYMNASIUM ----
  root.add(buildGoldenRotundas());
  root.add(buildClassicalAqueducts());
  root.add(buildNymphaeumPlazas());
  root.add(buildAcademyPeristyleGymnasium());

  // ---- 6. CARVED MONUMENT PLANTER BOXES & MEDITERRANEAN ATTICA FLORA ----
  root.add(buildCarvedMonumentPlanterBoxes());
  root.add(buildAtticaFlora());

  // Round 36: Ensure EVERY monument & temple geometry has a valid `uv` attribute (eliminates all WebGPU AttributeNode warnings!)
  const uvSeen = new Set();
  root.traverse((o) => {
    if (!(o.isMesh || o.isInstancedMesh)) return;
    const geo = o.geometry;
    if (!geo || geo.attributes.uv || !geo.attributes.position || uvSeen.has(geo.uuid)) return;
    uvSeen.add(geo.uuid);
    const pos = geo.attributes.position;
    const uvArr = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvArr[i * 2]     = (pos.getX(i) + pos.getZ(i)) * 0.5;
      uvArr[i * 2 + 1] = pos.getY(i) * 0.5;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  });

  return root;
}

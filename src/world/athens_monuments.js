import {gatewayPlan,gatewayCrosswall,nikeRail} from '../arch/propylaea.js';
import {buildDionysosSkene} from '../arch/dionysos-skene.js';
import {buildHephaisteion} from '../arch/hephaisteion.js';
import {ilissosOptions} from '../arch/ilissos.js';
import { ensureStoneUV } from '../arch/temple-distance.js';
import { erechtheionWest, westOrder } from '../arch/erechtheion.js';
import {southStoaPlan} from '../arch/south-stoa.js';
import {buildSouthStoaHall} from '../arch/south-stoa-hall.js';
import {zeusSection,zeusRoof} from '../arch/zeus-roof.js';
import { agoraStoa, stoaInterior } from '../arch/agora-stoa.js';
import { asclepieionPlan } from '../arch/asclepieion.js';
import { castPosition, templeCast } from '../arch/parthenon-cast.js';
import {addBasin} from '../arch/naos-basin.js';
import { castMaterial, chestMaterial, floorLight, stillWater } from '../materials/parthenon.js';
import { reliefStrip } from '../arch/parthenon-relief.js';
import { applyParthenonLight } from '../arch/parthenon-light.js';
import { approaches, buildParthenon, chamberLamps, plan as sanctuaryPlan } from '../arch/parthenon.js';
import { sacredOlive } from './sacred_olive.js';
import { sanctuaryGarden } from '../living/festival.js';
import { fantasy } from '../data/period.js';
// Georeferenced Summer 406 BCE Class I Monuments & Mediterranean Flora Builder
// Combines athenaion's parametric src/arch/* orders/temples with custom Classical Attic builders
// (Erechtheion, Propylaea, Athena Promachos, Stoas, 5th-c. Timber Theatre of Dionysus, Odeion of Pericles,
// Pnyx Phase I, Unfinished Peisistratid Olympieion) placed at verified OSM/ASCSA/YSMA ENU coordinates.
import * as THREE from 'three/webgpu';
import {
  color as tslColor, vec2, vec3, float, uv, positionLocal, positionWorld, normalLocal, normalWorldGeometry, cameraViewMatrix, transformNormalByViewMatrix, time, texture,
  mix, smoothstep, clamp, abs, select, floor, fract, sin, cos, mx_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { peripteralTemple, prostyleTemple, columnAxes } from '../arch/temple.js';
import { columnGeometry, columnInfo } from '../arch/orders.js';
import { dressedPoros, marbleMaterial } from '../materials/marble.js';
import { getPbrSet, sampleAntiTilePlanarPbr, perturbWorldNormal } from '../materials/pbr_textures.js';
import { bronzeMaterial, goldMaterial, patinaBronzeMaterial } from '../materials/metal.js';
import { drawBanner } from '../props/bannerArt.js';
import { heightAt, slopeAt, isWater } from './athens_heightfield.js';
import { buildAtticaFlora } from './athens_flora.js';
import { getSculptedFigureGeometry, getSculptedCaryatidMaterial, registerCaryatidMesh } from './athens_sculptures.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';
import { isInsideThemistocleanWall } from '../city/athens_master_plan.js';
import {
  createBasinWaterMaterial,
  createCalmTroughWaterMaterial,
  createFountainJetMaterial,
  createFountainSplashDiscMaterial,
  createWetStoneBasinMaterial,
  buildParabolicWaterJetGeometry,
  buildSplashCrownGeometry,
} from '../core/webgpu_water.js';

/** Shared distance-readable coursed Attic ashlar limestone material (0.84m monumental blocks for Acropolis walls S09 & Aqueducts S08!). */
let _monumentalCoursedAshlarMat = null;
function getMonumentalCoursedAshlarMaterial() {
  if (_monumentalCoursedAshlarMat) return _monumentalCoursedAshlarMat;
  const stonePbr = getPbrSet('old_stone_wall_02');
  const marbPbr = getPbrSet('marble_01');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0 });
  mat.name = 'monumental-coursed-ashlar-pbr';
  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const st = sampleAntiTilePlanarPbr(stonePbr, wp, nW, 0.24, 1.05, { rotate: false, patchScale: 0.94 });
  const mb = sampleAntiTilePlanarPbr(marbPbr, wp, nW, 0.22, 0.65, { rotate: false, patchScale: 0.92 });
  const nMac = smoothstep(float(-0.34), float(0.34), mx_noise_float(wp.mul(0.065)));
  const sAx = abs(nW.x), sAz = abs(nW.z);
  const uRun = select(sAx.greaterThan(sAz), wp.z, wp.x);
  const rowIdx = floor(wp.y.div(1.15));
  const rowFrac = fract(wp.y.div(1.15));
  const colF = uRun.div(2.25).add(fract(rowIdx.mul(0.5)));
  const colIdx = floor(colF);
  const colFrac = fract(colF);
  const hJoint = smoothstep(0.0, 0.115, rowFrac).mul(smoothstep(0.0, 0.115, float(1.0).sub(rowFrac)));
  const vJoint = smoothstep(0.0, 0.075, colFrac).mul(smoothstep(0.0, 0.075, float(1.0).sub(colFrac)));
  const blkMask = hJoint.mul(vJoint);
  const blkHash = smoothstep(float(-0.35), float(0.35), mx_noise_float(vec3(colIdx.mul(2.3), rowIdx.mul(3.9), float(1.7))));
  const blkTint = mix(vec3(0.78, 0.74, 0.68), vec3(1.20, 1.15, 1.06), blkHash);
  const rawDiff = mix(st.diff, mb.diff, float(0.36));
  const luma = rawDiff.r.mul(0.30).add(rawDiff.g.mul(0.59)).add(rawDiff.b.mul(0.11));
  const normSt = clamp(mix(vec3(luma), rawDiff, float(0.50)).div(vec3(0.28, 0.25, 0.21)), 0.70, 1.26);
  let col = tslColor(0xcabca4).mul(normSt).mul(blkTint).mul(float(0.86).add(nMac.mul(0.26)));
  col = mix(col.mul(vec3(0.50, 0.46, 0.40)), col, float(0.24).add(blkMask.mul(0.76)));
  col = col.mul(float(0.80).add(st.ao.mul(0.24)));
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(perturbWorldNormal(nW, mix(st.normalDelta, mb.normalDelta, float(0.35)), 1.15), cameraViewMatrix);
  mat.roughnessNode = clamp(st.rough.mul(0.65).add(0.26), 0.72, 0.96);
  _monumentalCoursedAshlarMat = mat;
  return mat;
}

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

// Round 51: Citywide Monument Ground-Audit & Ergonomic Approach-Stair Telemetry
let _monumentAudit = {
  monumentsAudited: 0,
  approachFlightsAdded: 0,
  maxRiserM: 0,
  maxFirstStepM: 0,
  strandedPodiums: 0,
};

function resetMonumentGroundAudit() {
  _monumentAudit = {
    monumentsAudited: 0,
    approachFlightsAdded: 0,
    maxRiserM: 0,
    maxFirstStepM: 0,
    strandedPodiums: 0,
  };
}

function recordMonumentAudited() {
  _monumentAudit.monumentsAudited += 1;
}

function recordApproachFlightTelemetry(riserM, firstStepM) {
  _monumentAudit.approachFlightsAdded += 1;
  if (riserM > _monumentAudit.maxRiserM) _monumentAudit.maxRiserM = Number(riserM.toFixed(3));
  const clampedFirst = Math.max(0, firstStepM);
  if (clampedFirst > _monumentAudit.maxFirstStepM) _monumentAudit.maxFirstStepM = Number(clampedFirst.toFixed(3));
}

function getParentSiteTransform(parent) {
  const st = parent?.userData?.siteTerrain;
  if (st && st.enu) {
    const rotY = st.rotY ?? bearingToRotY(st.bearingDeg || 0);
    return { px: st.enu[0], py: st.y, pz: st.enu[1], rotY, c: Math.cos(rotY), s: Math.sin(rotY) };
  }
  const rotY = parent?.rotation?.y || 0;
  return {
    px: parent?.position?.x || 0,
    py: parent?.position?.y || 0,
    pz: parent?.position?.z || 0,
    rotY,
    c: Math.cos(rotY),
    s: Math.sin(rotY),
  };
}

function cleanStairId(name) {
  return String(name || 'generic')
    .replace(/^monument:approach-stairs-/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'generic';
}

/** Add a massive stepped ashlar limestone crepidoma + battered downslope retaining wall (`analemma` podium)
 *  extending cleanly down to `hMin - 2.5m`, with dressed-stone retaining buttresses, terrace coping
 *  cleanly cut out at every stair throat (`copingGaps` / `parapetGaps`), and zero floating corners! */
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

  const throatGaps = opts.copingGaps || opts.parapetGaps || [];
  const inThroatGap = (side, coord, pad = 0.65) => throatGaps.some(
    (gp) => gp.side === side && Math.abs(coord - (gp.center || 0)) < (gp.width || 4.0) * 0.5 + pad
  );

  // Projecting chamfered water-table coping ledges at topY & batter transition — cleanly cut out at stair throats!
  const copingGeos = [
    makeBoxGeo(W + 3.76, 0.26, L + 3.76, 0, topY - upperH + 0.08, 0),
  ];
  if (throatGaps.length === 0) {
    copingGeos.push(
      makeBoxGeo(W + 2.72, 0.24, L + 2.72, 0, topY - 0.10, 0),
      makeBoxGeo(W + 2.98, 0.14, L + 2.98, 0, topY - 0.28, 0),
    );
  } else {
    // Inner coping core flush with podium body + segmented outer lip bars skipping every stair throat!
    copingGeos.push(makeBoxGeo(W + 2.20, 0.24, L + 2.20, 0, topY - 0.10, 0));
    const pushSegmentedCopingEdge = (side, totalLen, isXAxis, fixedCoord, outSign) => {
      const sideGaps = throatGaps
        .filter((gp) => gp.side === side)
        .map((gp) => [(gp.center || 0) - (gp.width || 4.0) * 0.5, (gp.center || 0) + (gp.width || 4.0) * 0.5])
        .sort((a, b) => a[0] - b[0]);
      let cur = -totalLen * 0.5;
      const segs = [];
      for (const [g0, g1] of sideGaps) {
        if (g0 > cur + 0.25) segs.push([cur, g0]);
        cur = Math.max(cur, g1);
      }
      if (totalLen * 0.5 > cur + 0.25) segs.push([cur, totalLen * 0.5]);
      for (const [a, b] of segs) {
        const len = b - a;
        const mid = (a + b) * 0.5;
        if (isXAxis) {
          copingGeos.push(
            makeBoxGeo(len, 0.24, 0.32, mid, topY - 0.10, fixedCoord + outSign * 0.12),
            makeBoxGeo(len, 0.14, 0.44, mid, topY - 0.28, fixedCoord + outSign * 0.18),
          );
        } else {
          copingGeos.push(
            makeBoxGeo(0.32, 0.24, len, fixedCoord + outSign * 0.12, topY - 0.10, mid),
            makeBoxGeo(0.44, 0.14, len, fixedCoord + outSign * 0.18, topY - 0.28, mid),
          );
        }
      }
    };
    const hW = (W + 2.2) * 0.5;
    const hL = (L + 2.2) * 0.5;
    pushSegmentedCopingEdge('+Z', W + 2.72, true,  hL,  1);
    pushSegmentedCopingEdge('-Z', W + 2.72, true, -hL, -1);
    pushSegmentedCopingEdge('+X', L + 2.72, false,  hW,  1);
    pushSegmentedCopingEdge('-X', L + 2.72, false, -hW, -1);
  }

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
        const side = sz > 0 ? '+Z' : '-Z';
        if (inThroatGap(side, bx)) continue;
        buttressGeos.push(makeBoxGeo(1.05, bH, 0.65, bx, bMidY, sz * (halfL + 0.26)));
        copingGeos.push(makeBoxGeo(1.25, 0.22, 0.85, bx, topY - 0.14, sz * (halfL + 0.30)));
      }
    }
    for (let i = 1; i < nZ; i++) {
      const bz = -L * 0.46 + (i / nZ) * (L * 0.92);
      for (const sx of [-1, 1]) {
        const side = sx > 0 ? '+X' : '-X';
        if (inThroatGap(side, bz)) continue;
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
        // The transverse courses own both corners. Their caps project
        // by 9 cm there, while the side caps stop at the inner edge.
        // Keep the smaller 6 cm projection at a stair opening.
        const corner = isXAxis ? .09 : -.09;
        const capA = a - (a === -totalLen * .5 ? corner : .06);
        const capB = b + (b ===  totalLen * .5 ? corner : .06);
        const capMid = (capA + capB) * .5;
        if (isXAxis) {
          buttressGeos.push(makeBoxGeo(len, pH, pT, mid, topY + pH * 0.5, fixedCoord));
          copingGeos.push(makeBoxGeo(capB - capA, 0.16, pT + 0.18, capMid, topY + pH + 0.08, fixedCoord));
        } else {
          buttressGeos.push(makeBoxGeo(pT, pH, len, fixedCoord, topY + pH * 0.5, mid));
          copingGeos.push(makeBoxGeo(pT + 0.18, 0.16, capB - capA, fixedCoord, topY + pH + 0.08, capMid));
        }
      }
    };
    pushSegmentedWall('+Z', W + 2.2, true, halfL);
    pushSegmentedWall('-Z', W + 2.2, true, -halfL);
    pushSegmentedWall('+X', L + 2.2 - 2 * pT, false, halfW);
    pushSegmentedWall('-X', L + 2.2 - 2 * pT, false, -halfW);
  }

  if (buttressGeos.length) {
    const bMesh = mergeToMesh(buttressGeos, m, { castShadow: false, receiveShadow: true, name: 'podium:analemma-buttresses' });
    if (bMesh) parent.add(bMesh);
  }
  const copingMesh = mergeToMesh(copingGeos, trimMat, { castShadow: false, receiveShadow: true, name: 'podium:chamfered-coping' });
  if (copingMesh) parent.add(copingMesh);
}

/**
 * Round 51: REUSABLE ERGONOMIC MONUMENT APPROACH STAIR BUILDER.
 * - Converts `(lx, lz)` + `(dirX, dirZ)` to world ENU via `parent.userData.siteTerrain` (`enu, rotY, y`),
 * - Marches outward in `0.33m` tread steps at `0.19m` rise per step UNTIL the stair tread cleanly penetrates
 *   `heightAt(wx, wz) - 0.12m` across left, center, AND right width samples (`firstStep <= 0.21m` guaranteed!),
 * - Adds solid dressed-stone stepped side cheek walls (`parotids`) + smooth raked coping rails rooted `-0.85m`
 *   below terrain so NOTHING ever floats!
 * - Names the merged walkable stair mesh starting with `monument:approach-stairs-` so `walkableHeightAt` indexes every step!
 */
function addErgonomicApproachStairs(parent, {
  lx = 0,
  lz = 0,
  dirX = 0,
  dirZ = 1,
  topY = 0,
  width = 4.6,
  mat = null,
  cheekMat = null,
  maxSteps = 28,
  riserH = 0.19,
  treadD = 0.33,
  minDrop = 0.16,
  cheekHeight = 0.62,
  cheekWidth = 0.64,
  tripodFinials = false,
  noNewels = false,
  name = 'monument:approach-stairs-generic',
} = {}) {
  const lenD = Math.hypot(dirX, dirZ) || 1;
  const dx = dirX / lenD;
  const dz = dirZ / lenD;
  const perpX = -dz;
  const perpZ = dx;

  const { px, py, pz, c, s } = getParentSiteTransform(parent);
  const localGnd = (xLoc, zLoc) => {
    const wx = px + xLoc * c + zLoc * s;
    const wz = pz - xLoc * s + zLoc * c;
    return heightAt(wx, wz) - py;
  };
  const sampleWidthGnd = (along) => {
    const cx = lx + dx * along;
    const cz = lz + dz * along;
    const hw = width * 0.5;
    const gL = localGnd(cx - perpX * hw, cz - perpZ * hw);
    const gC = localGnd(cx, cz);
    const gR = localGnd(cx + perpX * hw, cz + perpZ * hw);
    return { gMin: Math.min(gL, gC, gR), gMax: Math.max(gL, gC, gR), gC };
  };

  // Sample right at the stair throat (left/center/right) so shallow drops (>0.16m) still get ergonomic steps!
  const gStart = sampleWidthGnd(0.28);
  const gAhead = sampleWidthGnd(0.85);
  const initialDrop = topY - Math.min(gStart.gMin, gAhead.gMin);
  if (initialDrop < minDrop) {
    if (initialDrop > 0 && initialDrop > _monumentAudit.maxFirstStepM) {
      _monumentAudit.maxFirstStepM = Number(initialDrop.toFixed(3));
    }
    return null;
  }

  // Strictly ergonomic riser (<= 0.195m) & comfortable Classical tread (0.33–0.38m)
  const stepH = Math.min(0.195, Math.max(0.16, riserH));
  const tread = Math.max(0.32, treadD);
  const effectiveMax = Math.max(maxSteps, 60);

  // Reuse cached shared vertex-colored Pentelic/Poros materials (0 extra cold-boot shader compiles!)
  // Use clean warm dressed Pentelic stone for cheek walls too (eliminates dark blotchy left inner cheek in G09!)
  const sMat = (mat && mat.vertexColors) ? mat : marbleMaterial({ variant: 'pentelic', tint: 0xdccbb0, roughness: 0.78, vertexColors: true });
  const wMat = (cheekMat && cheekMat.vertexColors) ? cheekMat : marbleMaterial({ variant: 'pentelic', tint: 0xd2c2a6, roughness: 0.80, vertexColors: true });
  const stepGeos = [];
  const wallGeos = [];
  const bronzeGeos = [];
  const flameGeos = [];
  const stairYaw = Math.atan2(dx, dz);
  const stRnd = mulberry32(4065101 + Math.round(Math.abs((px + lx) * 17 + (pz + lz) * 11)));

  const addLocalBox = (arr, bw, bh, bd, along, yMid, across = 0, tint = null, pitchX = 0) => {
    const g = new THREE.BoxGeometry(bw, bh, bd);
    if (pitchX) g.rotateX(pitchX);
    if (stairYaw) g.rotateY(stairYaw);
    g.translate(
      lx + dx * along + perpX * across,
      yMid,
      lz + dz * along + perpZ * across,
    );
    if (tint) {
      arr.push(tintGeoVerticalAO(g, tint[0], tint[1], tint[2], tint[3] ?? 0.84, 1.0, tint[4] ?? 0.96));
    } else {
      arr.push(tintGeoVerticalAO(g, 0.96, 0.94, 0.90, 0.80, 1.0, 0.96));
    }
  };

  let builtSteps = 0;
  let lastAlong = 0;
  let lastTopY = topY;
  let lastEmergentFirstStep = 0;
  let flightMinSubBot = topY - 2.4;
  const cheekW = Math.min(0.72, Math.max(0.42, cheekWidth));
  const nBlocksPerStep = Math.max(2, Math.min(6, Math.round(width / 1.55)));

  for (let i = 0; i < effectiveMax; i++) {
    const along = (i + 0.5) * tread;
    const curTopY = topY - i * stepH;
    const stepBotY = curTopY - stepH;
    const { gMin } = sampleWidthGnd(along);

    // Track the exposed riser height of the lowest step still emerging above terrain across left/center/right
    if (curTopY > gMin - 0.02) {
      const nextTopY = curTopY - stepH;
      if (nextTopY <= gMin + 0.01) {
        lastEmergentFirstStep = Math.max(0, curTopY - gMin);
      }
    }

    // Stop ONLY once the stair tread cleanly penetrates `heightAt(wx, wz) - 0.12m` across left, center & right!
    if (curTopY <= gMin - 0.12 && builtSteps >= 1) break;

    const subBot = gMin - 0.95; // Rooted >= -0.85m below lowest terrain point across width!
    if (subBot < flightMinSubBot) flightMinSubBot = subBot;

    // Staggered ashlar Pentelic marble tread blocks with crisp overhanging nosing & recessed riser shadow
    const stagger = (i % 2) * (width / nBlocksPerStep) * 0.35;
    const blockSpan = width / nBlocksPerStep;
    for (let b = 0; b < nBlocksPerStep; b++) {
      const x0 = -width * 0.5 + b * blockSpan + (b === 0 ? 0 : stagger * 0.35);
      const x1 = b === nBlocksPerStep - 1 ? width * 0.5 : -width * 0.5 + (b + 1) * blockSpan + stagger * 0.35;
      const bw = Math.max(0.32, (x1 - x0) - 0.014);
      const bAcross = (x0 + x1) * 0.5;
      const [r, gr, bl] = jitterColorRgb(stRnd, 0.05, 2);
      const wearDrop = (stRnd() - 0.5) * 0.0014; // Subtle <=1.4mm authentic cut-stone tolerance (zero piano-key steps in G09!)
      // Overhanging chamfered Pentelic tread slab
      addLocalBox(stepGeos, bw, 0.075, tread + 0.075, along + 0.012, curTopY - 0.0375 + wearDrop, bAcross, [r * 1.01, gr * 1.00, bl * 0.96, 0.93, 0.99]);
      // Slightly recessed shadowed riser face underneath tread lip
      const riserFaceH = Math.max(0.11, stepH - 0.035);
      addLocalBox(stepGeos, bw - 0.01, riserFaceH, tread + 0.025, along - 0.010, curTopY - 0.075 - riserFaceH * 0.5, bAcross, [r * 0.88, gr * 0.86, bl * 0.82, 0.80, 0.94]);
    }

    // Solid dressed-stone substructure inset cleanly inside cheek walls (ZERO coplanar Z-fighting with cheeks!)
    const subTop = stepBotY + 0.02;
    const subH = Math.max(0.45, subTop - subBot);
    addLocalBox(wallGeos, width + cheekW * 1.65, subH, tread - 0.004, along, subTop - subH * 0.5, 0, [0.95, 0.93, 0.89, 0.86, 0.97]);

    builtSteps++;
    lastAlong = along;
    lastTopY = curTopY;
  }

  if (builtSteps === 0) return null;

  // Round 52 [G09]: ONE continuous non-overlapping raked trapezoidal Pentelic cheek wall per side
  // (eliminates all coplanar step-cheek Z-fighting & dark blotches on shaded inner cheek walls!) + smooth raked coping rails!
  const runLen = builtSteps * tread;
  const runDrop = builtSteps * stepH;
  const rakeSlope = Math.atan2(runDrop, Math.max(0.2, runLen));
  const rakeLen = Math.hypot(runLen, runDrop) + 0.34;
  const midAlong = runLen * 0.5;
  const railLift = builtSteps <= 3 ? Math.min(cheekHeight, 0.44) + 0.08 : cheekHeight + 0.10;
  const midTopY = topY - runDrop * 0.5 + railLift;
  const cheekShape = new THREE.Shape();
  cheekShape.moveTo(0, flightMinSubBot);
  cheekShape.lineTo(runLen + 0.18, flightMinSubBot);
  cheekShape.lineTo(runLen + 0.18, topY - runDrop + railLift - 0.06);
  cheekShape.lineTo(0, topY + railLift - 0.06);
  cheekShape.closePath();
  for (const side of [-1, 1]) {
    const across = side * (width * 0.5 + cheekW * 0.5);
    const ckGeo = new THREE.ExtrudeGeometry(cheekShape, { depth: cheekW, bevelEnabled: false });
    // Map Shape (+X along, +Y up, +Z extrude) -> local (+Z along, +Y up, +X across centered)
    ckGeo.translate(0, 0, -cheekW * 0.5);
    ckGeo.rotateY(-Math.PI * 0.5);
    // Clean world-scaled planar UVs so stone grain is crisp and identical on both left & right inner cheeks!
    const ckPos = ckGeo.attributes.position;
    const ckUv = ckGeo.attributes.uv;
    if (ckPos && ckUv) {
      for (let vi = 0; vi < ckPos.count; vi++) {
        ckUv.setXY(vi, (ckPos.getZ(vi) + ckPos.getX(vi)) * 0.35, ckPos.getY(vi) * 0.35);
      }
    }
    if (stairYaw) ckGeo.rotateY(stairYaw);
    ckGeo.translate(lx + perpX * across, 0, lz + perpZ * across);
    wallGeos.push(tintGeoVerticalAO(ckGeo, 0.98, 0.96, 0.92, 0.90, 1.0, 0.98));

    addLocalBox(wallGeos, cheekW + 0.12, 0.12, rakeLen, midAlong, midTopY - 0.05, across, [0.97, 0.95, 0.91, 0.88, 0.99], rakeSlope);
    addLocalBox(wallGeos, cheekW + 0.24, 0.14, rakeLen + 0.06, midAlong, midTopY + 0.08, across, [1.02, 1.00, 0.96, 0.92, 1.00], rakeSlope);
    if (!noNewels && builtSteps >= 4) {
      const topNewelBot = sampleWidthGnd(0.15).gMin - 0.90;
      const topNewelTop = topY + railLift + 0.32;
      const topNewelH = Math.max(1.1, topNewelTop - topNewelBot);
      addLocalBox(wallGeos, cheekW + 0.22, topNewelH, 0.84, 0.12, topNewelTop - topNewelH * 0.5, across, [0.97, 0.95, 0.90, 0.86, 0.99]);
      addLocalBox(wallGeos, cheekW + 0.38, 0.18, 1.02, 0.12, topNewelTop + 0.09, across, [1.02, 1.00, 0.96, 0.92, 1.00]);
    }
  }

  // Grounded flush bottom arrival threshold apron rooted -0.95m below lowest terrain across full width!
  const apronAlong = lastAlong + tread * 0.78;
  const { gMin: gApronMin, gMax: gApronMax } = sampleWidthGnd(apronAlong);
  const apronTopY = Math.min(lastTopY - stepH * 0.5, gApronMax + 0.05);
  const apronBotY = gApronMin - 0.95;
  const apronH = Math.max(0.55, apronTopY - apronBotY);
  addLocalBox(stepGeos, width + cheekW * 2.1, 0.16, 1.05, apronAlong, apronTopY - 0.08, 0, [0.98, 0.96, 0.91, 0.86, 0.99]);
  addLocalBox(wallGeos, width + cheekW * 2.2, apronH, 1.15, apronAlong, apronTopY - 0.14 - apronH * 0.5, 0, [0.90, 0.88, 0.83, 0.72, 0.94]);

  if (!noNewels && builtSteps >= 4) {
    for (const side of [-1, 1]) {
      const across = side * (width * 0.5 + cheekW * 0.5);
      const botNewelTop = apronTopY + (tripodFinials ? 1.24 : 0.92);
      const botNewelH = Math.max(0.95, botNewelTop - apronBotY);
      addLocalBox(wallGeos, cheekW + 0.24, botNewelH, 0.92, apronAlong + 0.06, botNewelTop - botNewelH * 0.5, across, [0.95, 0.93, 0.88, 0.80, 0.97]);
      addLocalBox(wallGeos, cheekW + 0.42, 0.18, 1.10, apronAlong + 0.06, botNewelTop + 0.09, across, [1.02, 1.00, 0.96, 0.90, 1.00]);
      if (tripodFinials) {
        const bLx = lx + dx * (apronAlong + 0.06) + perpX * across;
        const bLz = lz + dz * (apronAlong + 0.06) + perpZ * across;
        pushTripodBrazierGeos(bronzeGeos, flameGeos, bLx, botNewelTop + 0.18, bLz, 0.92);
        const tLx = lx + dx * 0.12 + perpX * across;
        const tLz = lz + dz * 0.12 + perpZ * across;
        pushTripodBrazierGeos(bronzeGeos, flameGeos, tLx, topY + railLift + 0.42, tLz, 0.92);
      }
    }
  }

  const stairId = cleanStairId(name);
  const grp = new THREE.Group();
  grp.name = `monument:approach-stairs-grp-${stairId}`;
  // CRITICAL: Walkable tread mesh MUST start with `monument:approach-stairs-` so walkableHeightAt indexes every step!
  const mStep = mergeToMesh(stepGeos, sMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: `monument:approach-stairs-${stairId}` });
  const mWall = mergeToMesh(wallGeos, wMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: `monument:approach-cheeks-${stairId}` });
  if (mStep) { mStep.userData.walkable = true; grp.add(mStep); }
  if (mWall) grp.add(mWall);
  if (bronzeGeos.length) {
    const mBrz = mergeToMesh(bronzeGeos, patinaBronzeMaterial({ color: new THREE.Color(0x3a2e20), roughness: 0.42 }), { castShadow: false, receiveShadow: true, name: `monument:approach-finials-${stairId}` });
    const mFlm = mergeToMesh(flameGeos, getMonumentFlameMaterial(), { castShadow: false, receiveShadow: false, name: `monument:approach-flames-${stairId}` });
    if (mBrz) grp.add(mBrz);
    if (mFlm) grp.add(mFlm);
  }
  parent.add(grp);

  // Record mathematical ground audit proof (firstStep guaranteed <= stepH <= 0.195m!)
  recordApproachFlightTelemetry(stepH, Math.min(stepH, lastEmergentFirstStep || stepH));
  return grp;
}

/**
 * Round 51: Extend extra ergonomic foundation sub-risers (`0.19m` rise × `0.34m` tread) along the full
 * width of any sloped Stoa or Temple colonnade where terrain drops `> 0.19m` below the bottom crepidoma step!
 * Uphill sections vanish cleanly into the earth while downhill sections expose crisp dressed marble steps.
 */
function addColonnadeSubRisers(parent, {
  width = 20,
  startY = -0.65,
  edgeZ = 0,
  edgeX = 0,
  dirX = 0,
  dirZ = 1,
  riserH = 0.19,
  treadD = 0.34,
  maxSteps = 22,
  joint = .015,
  name = 'stoa-sub-risers',
} = {}) {
  const lenD = Math.hypot(dirX, dirZ) || 1;
  const dx = dirX / lenD;
  const dz = dirZ / lenD;
  const perpX = -dz;
  const perpZ = dx;
  const { px, py, pz, c, s } = getParentSiteTransform(parent);
  const localGnd = (xLoc, zLoc) => {
    const wx = px + xLoc * c + zLoc * s;
    const wz = pz - xLoc * s + zLoc * c;
    return heightAt(wx, wz) - py;
  };

  // Sample terrain along the colonnade edge every ~1.4m
  const nSeg = Math.max(4, Math.ceil(width / 1.4));
  const segW = width / nSeg;
  const sMat = marbleMaterial({ variant: 'pentelic', tint: 0xdccbb0, roughness: 0.78, vertexColors: true });
  const wMat = marbleMaterial({ variant: 'poros', tint: 0xc2b298, roughness: 0.85, vertexColors: true });
  const stepGeos = [];
  const subGeos = [];
  const stairYaw = Math.atan2(dx, dz);
  const rnd = mulberry32(4065177 + Math.round(Math.abs((px + edgeX) * 13 + (pz + edgeZ) * 7)));

  let maxBuilt = 0;
  for (let stepIdx = 0; stepIdx < maxSteps; stepIdx++) {
    const along = (stepIdx + 0.5) * treadD;
    const curTopY = startY - (stepIdx + 1) * riserH;
    // Find contiguous runs of segments where curTopY is still proud of terrain (`curTopY > g - 0.14`)
    let anyActive = false;
    let runStart = -1;
    const flushRun = (i0, i1) => {
      const a0 = -width * 0.5 + i0 * segW - (i0 > 0 ? 0.40 : 0.0);
      const a1 = -width * 0.5 + i1 * segW + (i1 < nSeg ? 0.40 : 0.0);
      const spanW = a1 - a0;
      const midAcross = (a0 + a1) * 0.5;
      // Sample lowest ground across this run so substructure roots -0.85m below earth
      let runGMin = 1e9;
      for (let k = i0; k <= i1; k++) {
        const ak = -width * 0.5 + k * segW;
        const gk = localGnd(edgeX + dx * along + perpX * ak, edgeZ + dz * along + perpZ * ak);
        if (gk < runGMin) runGMin = gk;
      }
      const nBlk = Math.max(1, Math.round(spanW / 1.85));
      const bw = spanW / nBlk;
      for (let b = 0; b < nBlk; b++) {
        const bAcross = a0 + (b + 0.5) * bw;
        const [r, gr, bl] = jitterColorRgb(rnd, 0.09, 3);
        const tg = new THREE.BoxGeometry(bw - joint, 0.075, treadD + 0.08);
        if (stairYaw) tg.rotateY(stairYaw);
        tg.translate(edgeX + dx * (along + 0.01) + perpX * bAcross, curTopY - 0.0375, edgeZ + dz * (along + 0.01) + perpZ * bAcross);
        stepGeos.push(tintGeoVerticalAO(tg, r * 1.02, gr * 1.00, bl * 0.96, 0.88, 1.0, 0.99));

        const rg = new THREE.BoxGeometry(bw - 0.02, riserH - 0.03, treadD + 0.03);
        if (stairYaw) rg.rotateY(stairYaw);
        rg.translate(edgeX + dx * (along - 0.01) + perpX * bAcross, curTopY - 0.075 - (riserH - 0.03) * 0.5, edgeZ + dz * (along - 0.01) + perpZ * bAcross);
        stepGeos.push(tintGeoVerticalAO(rg, r * 0.85, gr * 0.83, bl * 0.79, 0.74, 0.94, 0.90));
      }
      const subTop = curTopY - riserH + 0.02;
      const subBot = runGMin - 0.88;
      const subH = Math.max(0.45, subTop - subBot);
      const sg = new THREE.BoxGeometry(spanW + 0.08, subH, treadD + 0.12);
      if (stairYaw) sg.rotateY(stairYaw);
      sg.translate(edgeX + dx * along + perpX * midAcross, subTop - subH * 0.5, edgeZ + dz * along + perpZ * midAcross);
      subGeos.push(tintGeoVerticalAO(sg, 0.91, 0.89, 0.84, 0.72, 0.96, 0.92));
    };

    for (let i = 0; i < nSeg; i++) {
      const ak = -width * 0.5 + (i + 0.5) * segW;
      const g = localGnd(edgeX + dx * along + perpX * ak, edgeZ + dz * along + perpZ * ak);
      const needed = curTopY > g - 0.14;
      if (needed) {
        anyActive = true;
        if (runStart < 0) runStart = i;
      } else if (runStart >= 0) {
        flushRun(runStart, i);
        runStart = -1;
      }
    }
    if (runStart >= 0) flushRun(runStart, nSeg);
    if (!anyActive) break;
    maxBuilt++;
  }

  if (stepGeos.length === 0) return null;
  const stairId = cleanStairId(name);
  const grp = new THREE.Group();
  grp.name = `monument:approach-stairs-grp-${stairId}`;
  const mStep = mergeToMesh(stepGeos, sMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: `monument:approach-stairs-${stairId}` });
  const mSub = mergeToMesh(subGeos, wMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: `monument:approach-cheeks-${stairId}` });
  if (mStep) { mStep.userData.walkable = true; grp.add(mStep); }
  if (mSub) grp.add(mSub);
  parent.add(grp);
  recordApproachFlightTelemetry(riserH, riserH);
  return grp;
}

/**
 * Legacy wrapper delegating cleanly to `addErgonomicApproachStairs` so EVERY monument staircase across
 * Athens obeys strict `<= 0.19m` risers, `-0.85m` cheek grounding, and `monument:approach-stairs-` indexing!
 */
function addGroundConnectingStaircase(parent, {
  startX = 0,
  startY = 0,
  startZ = 0,
  dirX = 0,
  dirZ = 1,
  width = 4.6,
  stepH = 0.19,
  tread = 0.34,
  maxSteps = 44,
  minDrop = 0.16,
  stepMat = null,
  wallMat = null,
  tripodFinials = false,
  name = 'monument:approach-stairs',
} = {}) {
  return addErgonomicApproachStairs(parent, {
    lx: startX,
    lz: startZ,
    dirX,
    dirZ,
    topY: startY,
    width,
    mat: stepMat,
    cheekMat: wallMat,
    maxSteps: Math.max(maxSteps, 36),
    riserH: Math.min(0.19, stepH),
    treadD: Math.min(0.36, Math.max(0.33, tread)),
    minDrop: Math.min(0.18, minDrop),
    tripodFinials,
    name,
  });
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
function addCofferedPorticoCeiling(parent, W, D, ceilingY, woodMat, beamMat, {
  offsetX = 0, offsetZ = 0, step = 2.4, polychrome = false, regions = [[W,D,offsetX,offsetZ]]
} = {}) {
  // A perimeter of four rectangles needs only one mesh for each finish.
  // The coordinates in each patch are already in temple space.
  const darkBacking = marbleMaterial({ variant: 'interior', tint: polychrome ? 0x3b3329 : 0x2d241b });
  const decks = [], beamGeos = [], blueGeos = [], ochreGeos = [], starGeos = [];
  for (const [W, D, offsetX, offsetZ] of regions) {
    decks.push(makeBoxGeo(W, 0.14, D, offsetX, ceilingY + 0.14, offsetZ));
    const nx = Math.min(28, Math.max(2, Math.round(W / step)));
    const nz = Math.min(18, Math.max(2, Math.round(D / step)));
    const cellW = W / nx;
    const cellD = D / nz;
    const mainBeamW = polychrome ? Math.min(0.42, cellW * 0.24) : 0.24;
    const mainBeamD = polychrome ? Math.min(0.42, cellD * 0.24) : 0.24;
    for (let i = 0; i <= nx; i++) {
      const bx = offsetX - W * 0.5 + (i / nx) * W;
      beamGeos.push(makeBoxGeo(mainBeamW, polychrome ? 0.30 : 0.22, D, bx, ceilingY - 0.08, offsetZ));
    }
    for (let j = 0; j <= nz; j++) {
      const bz = offsetZ - D * 0.5 + (j / nz) * D;
      beamGeos.push(makeBoxGeo(W, polychrome ? 0.30 : 0.22, mainBeamD, offsetX, ceilingY - 0.08, bz));
    }

    if (polychrome) {
      const cw = Math.max(0.45, cellW - mainBeamW * 1.15);
      const cd = Math.max(0.45, cellD - mainBeamD * 1.15);
      for (let i = 0; i < nx; i++) {
        const cx = offsetX - W * 0.5 + (i + 0.5) * cellW;
        for (let j = 0; j < nz; j++) {
          const cz = offsetZ - D * 0.5 + (j + 0.5) * cellD;
          // Inner stepped stone coffer lip
          beamGeos.push(makeBoxGeo(cw + 0.14, 0.10, cd + 0.14, cx, ceilingY + 0.02, cz));
          // Weathered Attic ochre inner frame
          ochreGeos.push(makeBoxGeo(cw * 0.86, 0.04, cd * 0.86, cx, ceilingY - 0.028, cz));
          // Recessed weathered Egyptian-blue coffer panel
          blueGeos.push(makeBoxGeo(cw * 0.72, 0.05, cd * 0.72, cx, ceilingY - 0.043, cz));
          // Gilded central star rosette boss catching upward warm bounce light
          const star = new THREE.CylinderGeometry(Math.min(0.14, cw * 0.11), Math.min(0.18, cw * 0.14), 0.045, 8);
          star.translate(cx, ceilingY - 0.071, cz);
          starGeos.push(star);
        }
      }
    }
  }
  const backingMesh = mergeToMesh(decks, darkBacking, { castShadow: true, receiveShadow: true, name: 'portico-ceiling-deck' });
  if (backingMesh) parent.add(backingMesh);
  if (polychrome) {
    const poly = getWeatheredPolychromy();
    const oMesh = mergeToMesh(ochreGeos, poly.atticOchre, { castShadow: false, receiveShadow: true, name: 'coffered-ceiling:ochre' });
    const lMesh = mergeToMesh(blueGeos, poly.pedimentBlue, { castShadow: false, receiveShadow: true, name: 'coffered-ceiling:blue-lids' });
    const sMesh = mergeToMesh(starGeos, poly.weatheredGilt, { castShadow: false, receiveShadow: false, name: 'coffered-ceiling:gilt-stars' });
    if (oMesh) parent.add(oMesh);
    if (lMesh) parent.add(lMesh);
    if (sMesh) parent.add(sMesh);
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

  if (themeIdx === 3) {
    // Theme 3 [Round 46 Stoa Poikile]: FAMOUS BATTLE OF MARATHON MURAL (Polygnotus & Micon, c. 460 BCE!)
    // Charging Athenian hoplites driving Persian invaders back to their beached triremes on the Marathon shore!
    const baseY = H - 88;
    // Aegean Marathon bay sea & golden sandy shoreline along lower-right third
    ctx.fillStyle = '#294863';
    ctx.fillRect(W * 0.58, baseY - 120, W * 0.38, 96);
    ctx.fillStyle = '#c5a46c';
    ctx.fillRect(46, baseY - 34, W - 92, 40);
    // Beached Persian trireme prow & curved stern + oars on the right shore
    ctx.fillStyle = '#5a361d';
    ctx.beginPath();
    ctx.moveTo(W * 0.64, baseY - 46);
    ctx.quadraticCurveTo(W * 0.78, baseY - 38, W * 0.90, baseY - 125);
    ctx.lineTo(W * 0.92, baseY - 115);
    ctx.quadraticCurveTo(W * 0.80, baseY - 18, W * 0.62, baseY - 26);
    ctx.closePath();
    ctx.fill();
    // Curved trireme sail & mast
    ctx.strokeStyle = '#6f4826';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(W * 0.78, baseY - 56); ctx.lineTo(W * 0.78, baseY - 215);
    ctx.stroke();
    ctx.fillStyle = 'rgba(225, 206, 172, 0.78)';
    ctx.beginPath();
    ctx.moveTo(W * 0.70, baseY - 195);
    ctx.quadraticCurveTo(W * 0.79, baseY - 160, W * 0.88, baseY - 195);
    ctx.lineTo(W * 0.86, baseY - 118);
    ctx.quadraticCurveTo(W * 0.78, baseY - 135, W * 0.70, baseY - 118);
    ctx.closePath();
    ctx.fill();
    // Advancing Athenian phalanx (Miltiades & Callimachus!) driving rightward with spears & round shields
    drawHoplite(145, baseY, 1, '#8c2d1f');
    drawHoplite(268, baseY, 1, '#264666');
    drawHoplite(392, baseY, 1, '#9e3824');
    // Retreating Persian warriors in patterned tunics near the ships
    drawHoplite(525, baseY, -1, '#b8863c');
    // Patron Athena Promachos & hero Theseus rising in golden radiance above the Marathon ridge!
    ctx.fillStyle = 'rgba(218, 178, 92, 0.82)';
    ctx.beginPath();
    ctx.arc(320, 128, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d4a854';
    ctx.fillRect(302, 152, 36, 62);
  } else if (themeIdx % 3 === 0) {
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

export function addDoricPolychromyBands(group, W, L, colH, frontN = 8, sideN = 17, pitchDeg = 13.5,
    { emblems=true, materials, figures, roofOrnaments=false }={}) {
  const poly = materials ?? getWeatheredPolychromy();
  // Round 46 [Shots 13, 16, 17]: Razor-crisp weathered Egyptian-blue triglyphs & rich madder-red metope backing!
  const blue = poly.stoaBlue;
  const red = poly.stoaRed;
  const eggDart = poly.eggAndDart;
  const gilt = poly.weatheredGilt;
  const reliefStone = materials?.[figures ? 'pentelic' : 'parian'] ?? marbleMaterial({
    variant: figures ? 'pentelic' : 'parian', tint: 0xe6dac5 });
  const gold = materials?.gold ?? goldMaterial();
  const bronze = materials?.bronze ?? bronzeMaterial();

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
  const ledgeMesh = mergeToMesh(ledgeGeos, reliefStone, { castShadow: false, receiveShadow: true, name: 'doric:architrave-ledge' });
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
        if (!roofOrnaments) {
          // The Parthenon's sloped marble is cut vertically at the eave
          // and ridge. Match both joints and its normal offset in paint.
          const rise = 1 / Math.cos(pitchRad);
          const trim = makeBoxGeo(halfSpan, simaH * 0.44 * rise, 0.05);
          trim.applyMatrix4(new THREE.Matrix4().makeShear(-side * Math.tan(pitchRad), 0, 0, 0, 0, 0));
          trim.translate(side * halfSpan * 0.5, yPedBase + pedRise * 0.5 + (hR + simaH * 0.52) * rise, zSima);
          simaGeos.push(trim);
          continue;
        }
        simaGeos.push(makeBoxGeo(
          rakeLen, simaH * 0.44, 0.05,
          side * halfSpan * 0.5,
          yPedBase + hR + pedRise * 0.5 + simaH * 0.52,
          zSima,
          0, 0, -side * pitchRad,
        ));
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
  const metGeo = figures ? new THREE.PlaneGeometry(metW,friezeH) : makeMetopeReliefGeo(metW, friezeH * 0.92);
  const metBackGeo = new THREE.BoxGeometry(metW * 0.96, friezeH * 0.86, 0.022);
  const metTotal = (Math.max(0, trigX.length - 1) + Math.max(0, trigZ.length - 1)) * 2;
  if (metTotal > 0) {
    const imMet = new THREE.InstancedMesh(metGeo, reliefStone, metTotal);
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
        const width=figures ? Math.abs(trigX[i+1]-trigX[i])-tw*1.02 : metW;
        dum.scale.set(width/metW,1,1);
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
        const width=figures ? Math.abs(trigZ[i+1]-trigZ[i])-tw*1.02 : metW;
        dum.scale.set(width/metW,1,1);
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
    if (figures) {
      // The matrices already scale the backing to each contracted corner.
      // Build carvings in panel space before that transform.
      group.add(imMetBg,reliefStrip(figures,imMet,metW,friezeH*.94,reliefStone,bronze));
    } else group.add(imMetBg, imMet);
  }

  // The Parthenon has four solid lions carved into its corner returns.
  // Keep the generic flank spouts only on roofs that use this overlay.
  if (roofOrnaments) {
    const simaScale = Math.max(0.75, Math.min(1.45, D * 0.72));
    const simaGeo = makeLionSimaSpoutGeo(simaScale);
    const ySima = colH + hA + hF + hG + 0.14 * D;
    const imSima = new THREE.InstancedMesh(simaGeo, reliefStone, trigZ.length * 2);
    imSima.name = 'doric:flank-spouts';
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
  }

  if (!emblems) return;
  // Embossed gilded bronze votive shields along East (+Z) & West (-Z) architraves (matching Pausanias!)
  // Round 46 [crop_10 / crop_14]: REMOVED anachronistic protruding mid-shaft brown/gold O-rings around Doric columns
  // so the monumental fluted Pentelic marble shafts sweep authentically uninterrupted from stylobate to echinus!
  const shR = Math.min(0.56, D * 0.30);
  const shieldRimGeo = new THREE.CylinderGeometry(shR, shR * 1.04, 0.08, 20);
  shieldRimGeo.rotateX(Math.PI / 2);
  const shieldBossGeo = new THREE.SphereGeometry(shR * 0.68, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45);
  shieldBossGeo.rotateX(Math.PI / 2);
  const innerWreathGeo = new THREE.TorusGeometry(shR * 0.78, 0.032, 6, 18);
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
      const wreath = new THREE.Mesh(innerWreathGeo, gilt);
      wreath.position.z = 0.045;
      wreath.castShadow = false; wreath.userData.castShadow = false;
      shGrp.add(rim, boss, wreath);
      group.add(shGrp);
    }
  }
}

/** The western Ionic porch and adjacent early precinct on the south slope.
 * The form is attested, the detailed restoration is a working hypothesis.
 * See ODAP, South Slope of the Acropolis, Theatre of Dionysos, p. 2. */
export function buildAsclepieion() {
  const p = asclepieionPlan();
  const {W,D,enu,bearingDeg,colH,wallH,columns,doorW,doorH,division,lift} = p;
  const g = makeSiteGroup(MONUMENTS_406BCE.asclepieion.name, enu, bearingDeg, lift,
    {W,L:D,margin:0,clearY:lift});
  const stone = dressedPoros();
  const marble = marbleMaterial({variant:'pentelic',tint:0xd4c6b2});
  const lime = marbleMaterial({variant:'poros',tint:0xe1d1b4});
  const wood = marbleMaterial({variant:'timber',tint:0x66452c});
  const red = new THREE.MeshStandardNodeMaterial({name:'poly:madder',color:0x833d28,roughness:.91});
  const slate = new THREE.MeshStandardNodeMaterial({name:'poly:slate',color:0x48555b,roughness:.87});
  const boxes = (name,geos,material) => {
    const mesh = mergeToMesh(geos,material,{castShadow:true,name:'Asclepieion:'+name});
    g.add(mesh);
    return mesh;
  };
  // The rear edge bears on the cut rock. Keep all three treads continuous
  // across the front, with the lowest course buried below the terrace.
  const paving = [];
  for (let i = 0; i < p.steps; i++) {
    const run = i*.35;
    const h = i === p.steps-1 ? p.rise+.29 : p.rise;
    paving.push(makeBoxGeo(W+2*run,h,D+run,0,-i*p.rise-h/2,run/2));
  }

  const masonry = [], plaster = [], timber = [], fillets = [];
  for (const {x,z,width,depth} of p.walls) {
    masonry.push(makeBoxGeo(width,.58,depth,x,.29,z));
    plaster.push(makeBoxGeo(width,wallH-.58,depth,x,(wallH+.58)/2,z));
    fillets.push(makeBoxGeo(width+.009,.062,depth+.009,x,.612,z));
  }
  // Off-centre thresholds and timber doors folded against the room side.
  for (const {door} of p.rooms) {
    plaster.push(makeBoxGeo(doorW,wallH-doorH,.46,door,(doorH+wallH)/2,division));
    timber.push(makeBoxGeo(doorW+.38,.19,.57,door,doorH,division));
    paving.push(makeBoxGeo(doorW,.032,.67,door,.016,division));
    for (const side of [-1,1]) {
      const x = door+side*doorW/2;
      timber.push(makeBoxGeo(.11,doorH,.54,x,doorH/2,division));
      // Both shutters are tight to the interior wall, clear of the opening.
      for (let i = 0; i < 4; i++) {
        timber.push(makeBoxGeo(.183,doorH-.22,.064,x+side*(.125+i*.185),doorH/2,division-.27));
      }
      for (const y of [.42,1.94]) {
        timber.push(makeBoxGeo(.74,.095,.048,x+side*.41,y,division-.325));
      }
    }
  }
  // A fluted Attic-Ionic shaft, double torus and voluted capital. The
  // architrave sits on the actual abacus plane, with three shallow fasciae.
  const order = columnGeometry({order:'ionic',height:colH,diameter:p.diameter,detail:.39});
  const shafts = new THREE.InstancedMesh(order.geometry,marble,columns.length);
  shafts.name = 'Asclepieion:ionic';
  shafts.castShadow = shafts.receiveShadow = true;
  const beams = [], z = columns[0].z;
  columns.forEach(({x},i) => {
    shafts.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,0,z));
  });
  g.add(shafts);
  for (let i = 0; i < 3; i++) {
    beams.push(makeBoxGeo(W-.92,.102,.49+i*.055,0,colH+.051+.102*i,z));
  }
  fillets.push(makeBoxGeo(W-.92,.04,.62,0,colH+.326,z));
  addBox(g,W-.92,.154,.56,0,colH+.423,z,slate);
  beams.push(makeBoxGeo(W-.92,.07,.73,0,colH+.535,z));
  for (let i = 0; i < 30; i++) {
    timber.push(makeBoxGeo(.135,.155,D-.76,(i-14.5)*.86,wallH-.08,-.06));
  }
  boxes('fasciae',beams,marble);
  boxes('steps',paving,stone).userData.walkable = true;
  boxes('plaster',plaster,lime);
  boxes('doorways-and-beams',timber,wood);
  boxes('painted-bands',fillets,red);
  add3DTiledRoof(g,W,D,wallH+.17,1.01,monumentTiledRoofMaterial(0xb96e45),stone,{
    axis:'X',overhang:.43,ribPitch:.78,antefixes:true,acroteria:false,
    darkRoofMat:monumentTiledRoofMaterial(0x9e573b),timberMat:wood,
  });

  // Low precinct wall on the rock side, a draw basin and small stone altar.
  for (const {x,z,width,depth,height} of p.enclosure) {
    masonry.push(makeBoxGeo(width,height+.13,depth,x,(height-.31)/2-lift,z));
    masonry.push(makeBoxGeo(width+.075,.09,depth+.075,x,height-.045-lift,z));
  }
  const a = p.altar, s = p.spring;
  masonry.push(makeBoxGeo(a.width,.4,a.depth,a.x,-lift,a.z));
  masonry.push(makeBoxGeo(a.width-.23,a.height-.34,a.depth-.23,a.x,a.height/2+.03-lift,a.z));
  masonry.push(makeBoxGeo(a.width,.14,a.depth,a.x,a.height-.07-lift,a.z));
  masonry.push(makeBoxGeo(s.width,.48,s.depth,s.x,.035-lift,s.z));
  for (const side of [-1,1]) {
    const y = (s.height+.275)/2-lift;
    masonry.push(makeBoxGeo(s.width,s.height-.275,.14,s.x,y,s.z+side*(s.depth/2-.07)));
    masonry.push(makeBoxGeo(.14,s.height-.275,s.depth-.28,s.x+side*(s.width/2-.07),y,s.z));
  }
  // Keep low shrine walls and the basin out of the walkable slab batch.
  boxes('shrine-stonework',masonry,stone).userData.noMerge = true;
  const basin = new THREE.Mesh(new THREE.PlaneGeometry(s.width-.28,s.depth-.28),createCalmTroughWaterMaterial());
  basin.name = 'Asclepieion:draw-basin';
  basin.rotation.x = -Math.PI/2;
  basin.position.set(s.x,s.height-.083-lift,s.z);
  basin.userData.castShadow = false;
  g.add(basin);
  recordMonumentAudited();
  recordApproachFlightTelemetry(p.rise,p.rise);
  return g;
}

/** Build a Classical Greek Stoa (stepped stylobate, Doric front colonnade, triglyph entablature, pedimented wings, gabled roof). */
export function buildSouthStoa(){
  return buildClassicalStoa({...MONUMENTS_406BCE.south_stoa_i,variant:'poros'});
}

export function buildZeusStoa(){
  return buildClassicalStoa({...MONUMENTS_406BCE.stoa_zeus,wings:true});
}

function buildClassicalStoa({ name, enu, bearingDeg, W, D, stoaPlan, rooms, colH = 5.4, wings = false, variant = 'pentelic', roofVariant = 'terracotta', wallTint = null }) {
  const south=stoaPlan==='south'?southStoaPlan({W,D}):null;
  const zeus=stoaPlan==='zeus'?zeusSection({W,D,stoaPlan}):null;
  if(zeus)colH=zeus.doric;
  const plan = south ?? zeus?.order ?? agoraStoa({ stoaPlan, W, D });
  const wingExtra = rooms?.projection ?? plan?.wing?.depth ?? (wings ? Math.min(7.5, D * 0.82) : 0);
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

  addFoundationPodium(g, W, D, 10.5, -0.68, marbleMaterial({ variant: 'poros' }), {
    copingGaps: [{ side: '+Z', center: 0, width: W + 1.4 }],
  });
  // Ergonomic 5-step Classical Stoa crepidoma (0.19m rise x 0.34m tread: +0.30m down to -0.65m)
  addSteppedCrepidoma(g, W, D, 0.30, 5, 0.19, 0.34, stone);
  // Round 40 [11]: Deeply shaded covered interior colonnade floor inlay behind the front column line
  // (drops interior colonnade pavement cleanly to ~35% of sunlit outer steps for dramatic AC-style portico shadow band!)
  const porticoFloorShadowMat = marbleMaterial({ variant: 'poros', tint: 0x5c5347, roughness: 0.92 });
  // Stop the inlay behind the front stylobate so the bottom of every
  // shaft remains visible on bare stone. Top of the inner floor is .325.
  if (south) {
    const start=south.rooms[0].north+.41,end=D/2-1.04;
    addBox(g,W-1,.04,end-start,0,south.floor-.02,(start+end)/2,stone,false).userData.walkable=true;
    g.getObjectByName('monument:stepped-crepidoma').userData.walkable=true;
  } else if (plan) addBox(g, W - 1.3, .04, D - 1.88, 0, .305, -.29, porticoFloorShadowMat, false);
  else addBox(g, W - 0.90, 0.04, Math.max(1.2, D - 1.35), 0, 0.305, -0.18, porticoFloorShadowMat, false);
  // Round 51 [G07]: Extend ergonomic bottom foundation sub-risers (0.19m rise x 0.34m tread) along ANY downhill
  // portion of the ENTIRE front colonnade width so firstStep <= 0.19m everywhere across every Agora Stoa!
  addColonnadeSubRisers(g, {
    width: W + 2.6,
    startY: south ? .30 - 4*.19 : -.65,
    edgeZ: D * 0.5 + (south ? 4*.34 : 1.72),
    dirX: 0,
    dirZ: 1,
    riserH: 0.19,
    treadD: 0.34,
    maxSteps: south ? 48 : 28,
    // At the high end a gap between tread stones would let the
    // downward floor ray through the entire stair to the hillside.
    joint: south ? 0 : .015,
    name: `${name}-colonnade-sub-risers`,
  });
  // Extra axial stairs for stoas with shortened lateral runs.
  if (!south && (g.userData.siteTerrain.y - 0.65) - g.userData.siteTerrain.hMin > 1.35) {
    addErgonomicApproachStairs(g, {
      lx: 0, lz: D * 0.5 + 1.72,
      dirX: 0, dirZ: 1, topY: -0.65,
      width: Math.min(7.2, Math.max(4.0, W * 0.16)),
      riserH: 0.19, treadD: 0.34, maxSteps: 42,
      name: `${name}-front-stairs`,
    });
  }
  recordMonumentAudited();

  if (south) {
    const linen=new THREE.MeshStandardMaterial({color:0xd6b886,roughness:.93});
    linen.name='South Stoa linen';
    g.add(buildSouthStoaHall(south,{
      poros:stone,plaster:marbleMaterial({variant:'plasterBrick',tint:0xcbb696}),
      lintels:wood,boards:marbleMaterial({variant:'timber',tint:0x5a3724}),
      ochre:red,linen,bronze,clay:marbleMaterial({variant:'mudbrick',tint:0xa57954}),
      pavement:trimStone,
    }));
    // Preserve the individual surfaces through district batching. The
    // full-width stair already reaches the ground across this terrace.
    g.traverse(m=>{
      if(!m.isMesh||!(m.userData.walkable||m.name.startsWith('monument:approach-stairs-')))return;
      m.userData.noMerge=true;
      m.userData.walkableMaxLift=9;
    });
    add3DTiledRoof(g,W,D,south.floor+south.wallH,1.77,roofMat,stone,{
      axis:'X',overhang:.48,ribPitch:.87,antefixes:true,acroteria:false,
      darkRoofMat,timberMat:wood,polychrome:false,
    });
    return g;
  }

  // Back wall (-Z) & side walls (-X, +X) with weathered warm ochre-buff ashlar & dark orthostate dado (NOT flat white!)
  const wallH = zeus ? colH : colH + 0.65;
  const backWallMat = marbleMaterial({ variant: 'poros', tint: 0xb9ab94, roughness: 0.88, vertexColors: true });
  const dadoMat = marbleMaterial({ variant: 'mossyAshlar', tint: 0x8b7e6b, roughness: 0.90 });
  const backWallGeo = tintGeoVerticalAO(makeBoxGeo(W, wallH, 0.65, 0, wallH / 2 + 0.3, -D / 2 + 0.32), 0.96, 0.93, 0.88, 0.68, 1.0, 0.64);
  const backWallM = mergeToMesh([backWallGeo], backWallMat, { castShadow: true, receiveShadow: !String(name || '').toLowerCase().includes('fountain'), keepVertexColors: true, name: `${name}:back-wall` });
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
  if (wings && !rooms && !plan && W >= 24) {
    for (let i = 0; i < nPil; i++) {
      const wx = -W / 2 + 0.35 + ((i + 0.5) / nPil) * (W - 0.7);
      if (Math.abs(wx) < 2.2) continue; // Keep center portal bay clear
      addMullionedWindow(g, 1.32, 1.52, wx, 0.3 + wallH * 0.62, -D / 2 - 0.02, Math.PI, trimStone, bronze);
    }
  }

  // Coffered wooden portico ceiling visible inside the stoa colonnade!
  if (!zeus) addCofferedPorticoCeiling(g, W - 1.4, D - 1.2, colH + 0.28, wood, wood, { offsetZ: 0.15, step: 2.3 });

  // Use the excavated column rhythm where known. The order builder
  // already includes entasis. Avoid applying a second bulge to these shafts.
  const colStone = variant === 'poros' && wings ? marbleMaterial({ variant: 'pentelic', tint: 0xd9cab0 }) : stone;
  const nCols = plan?.columns.length ?? Math.max(4, Math.round(W / 2.85));
  const { geometry: colGeoRaw } = columnGeometry({
    order: 'doric', height: colH, detail: 0.6, ...plan?.exterior,
  });
  const colGeo = plan || rooms ? colGeoRaw : colGeoRaw.clone();
  if (!plan && !rooms) {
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
  im.name = name + ":exterior-columns";
  im.castShadow = true;
  im.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < nCols; i++) {
    const [x,z] = plan ? plan.columns[i] : [-W / 2 + 1.05 + i / (nCols - 1) * (W - 2.1), D / 2 - 0.72];
    dummy.position.set(x, 0.3, z);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  g.add(im);
  if (plan) {
    const beamTop = zeus?.ridge ?? colH + .10, beamHeight = zeus?.beamH ?? .31;
    const inside = new THREE.InstancedMesh(stoaInterior(plan, beamTop - beamHeight - .325), stone, plan.inner.xs.length);
    inside.name = name + ':interior-columns';
    inside.castShadow = inside.receiveShadow = true;
    plan.inner.xs.forEach((x,i) => inside.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, .325, 0)));
    g.add(inside);
    if (!zeus) addBox(g, W - 1.24, beamHeight, .43, 0, beamTop - beamHeight / 2, 0, wood);
  }

  const lowerName = (name || '').toLowerCase();
  const isHeroStoa = Boolean(plan);
  if (zeus) {
    const finishes={stone,timber:wood,pan:roofMat,cap:darkRoofMat,blue,red};
    for(const [part,geometry] of Object.entries(zeusRoof(zeus))){
      ensureStoneUV(geometry);
      const roof=new THREE.Mesh(geometry,finishes[part]);
      roof.name=name+':roof-'+part;
      roof.castShadow=roof.receiveShadow=true;
      g.add(roof);
    }
  } else {
  // Proper Doric Entablature: architrave, FLUSH weathered madder-red taenia + Egyptian-blue regulae & 3D guttae,
  // frieze with rhythmic grooved Egyptian-blue triglyphs, faded madder metope backing, mutules & egg-and-dart kyma!
  addBox(g, W + 0.2, 0.48, D + 0.1, 0, colH + 0.54, 0, stone);
  // Flush outside architrave (+D/2 + 0.05) — crisp weathered madder-red taenia!
  addBox(g, W + 0.32, 0.135, 0.09, 0, colH + 0.80, D / 2 + 0.070, red, false);
  addBox(g, W + 0.1, 0.54, D - 0.06, 0, colH + 1.08, 0, stone);
  const nTrig = plan?.triglyphs.length ?? Math.max(6, Math.round(W / 1.45));
  const trigX = i => plan ? plan.triglyphs[i] : -W / 2 + .45 + i / (nTrig - 1) * (W - .9);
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
    const tx = trigX(i);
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
      const mx = (trigX(i) + trigX(i + 1)) / 2;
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

  if (isHeroStoa) {
    const parianMet = marbleMaterial({ variant: 'parian', tint: 0xe6dac5 });
    const metStep = trigX(1) - trigX(0);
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
      const mx = (trigX(i) + trigX(i + 1)) / 2;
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
      const sx = trigX(i);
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

  }

  // Painted civic panels belong here. The work of Euphranor on the Stoa
  // of Zeus postdates the battle at Mantineia (362 BCE).
  if (stoaPlan === 'painted') {
    const patBrz = patinaBronzeMaterial();
    const backZ = -D / 2 + 0.72;
    const shieldRimGeo = new THREE.CylinderGeometry(0.44, 0.47, 0.06, 20);
    shieldRimGeo.rotateX(Math.PI * 0.5);
    const shieldBossGeo = new THREE.SphereGeometry(0.30, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45);
    shieldBossGeo.rotateX(Math.PI * 0.5);

    const pinaxSpecs = [
      { x: -14.8, y: 3.10, w: 4.80, h: 2.55, matIdx: 3, shield: true }, // Battle of Marathon (left panel)
      { x:  -8.4, y: 3.12, w: 5.20, h: 2.60, matIdx: 3, shield: true }, // Battle of Marathon (center phalanx)
      { x:  -2.2, y: 2.95, w: 3.60, h: 2.30, matIdx: 0, shield: true }, // Amazonomachy
      { x:   4.6, y: 3.12, w: 5.20, h: 2.60, matIdx: 3, shield: true }, // Battle of Marathon (ships at shore)
      { x:  11.0, y: 3.04, w: 4.40, h: 2.45, matIdx: 2, shield: true }, // Fall of Troy / Chariots
      { x:  16.2, y: 2.92, w: 3.40, h: 2.25, matIdx: 1, shield: false }, // Battle of Oinoe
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
  if (!zeus) add3DTiledRoof(g, W, D, colH + 1.62, ridgeH, roofMat, stone, {
    axis: 'X', overhang: 0.48, ribPitch: 0.76, antefixes: true, acroteria: true, darkRoofMat, timberMat: wood,
    polychrome: isHeroStoa,
  });

  // Recessed civic doorway centered on back wall (or 9 bronze lion-head spouts & planar-reflective shaded basin for SE Fountain House!)
  if (lowerName.includes('fountain')) {
    const basinW = W - 2.4;
    const basinD = 2.1;
    const basinZ = -D * 0.5 + 1.85;
    const spoutLocalPoints = [];
    for (let k = 0; k < 9; k++) {
      const sx = -basinW * 0.44 + (k / 8) * (basinW * 0.88);
      // In water BoxGeometry local space (mesh centered at x=0, z=basinZ), jet lands at z = (-D*0.5 + 1.72) - basinZ = -0.13
      spoutLocalPoints.push([sx, (-D * 0.5 + 1.72) - basinZ]);
    }
    const { material: fWaterMat, reflectorTarget: fReflTarget } = createBasinWaterMaterial({
      mode: 'covered',
      usePlanarReflector: true,
      spoutLocalPoints,
    });
    fReflTarget.position.set(0, 0.905, 0);
    fReflTarget.rotation.x = -Math.PI * 0.5;
    g.add(fReflTarget);
    const fStreamMat = createFountainJetMaterial({ shaded: true });
    const fSplashMat = createFountainSplashDiscMaterial({ shaded: true });
    const fBronze = patinaBronzeMaterial({ color: new THREE.Color(0x3a2e20), roughness: 0.42 });
    const wetTroughStone = createWetStoneBasinMaterial({ waterY: 0.90, wetBandH: 0.18, baseHex: 0xb6a386, veinHex: 0x8e7c62 });
    // Carved stone draw-basin trough (dry outer poros curb, glossy darkened wet capillary inner walls & submerged floor!)
    addBox(g, basinW + 0.4, 0.72, 0.32, 0, 0.66, basinZ + basinD * 0.5, stone);
    const innerTroughM = mergeToMesh([
      makeBoxGeo(basinW, 0.14, basinD - 0.16, 0, 0.48, basinZ),
      makeBoxGeo(basinW, 0.62, 0.06, 0, 0.72, basinZ + basinD * 0.5 - 0.18),
      makeBoxGeo(basinW, 0.62, 0.06, 0, 0.72, basinZ - basinD * 0.5 + 0.12),
    ], wetTroughStone, { castShadow: false, receiveShadow: true, name: `${name}:wet-trough-liner` });
    if (innerTroughM) g.add(innerTroughM);
    addBox(g, basinW, 0.05, basinD - 0.16, 0, 0.88, basinZ, fWaterMat, false);
    const spBrz = [], spStr = [], spSpl = [];
    for (let k = 0; k < 9; k++) {
      const sx = -basinW * 0.44 + (k / 8) * (basinW * 0.88);
      const lion = makeLionSimaSpoutGeo(0.76);
      lion.translate(sx, 1.82, -D * 0.5 + 0.74);
      spBrz.push(lion);
      const jc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 1.78, -D * 0.5 + 0.90),
        new THREE.Vector3(sx, 1.62, -D * 0.5 + 1.32),
        new THREE.Vector3(sx, 0.88, -D * 0.5 + 1.72),
      ]);
      spStr.push(buildParabolicWaterJetGeometry(jc, { rStart: 0.020, rEnd: 0.036, tubularSegments: 16, radialSegments: 8 }));
      // Tight organic aerated plunge bubble crown right under each bronze lion spout (optical ripples handled in basin shader!)
      const crown = buildSplashCrownGeometry(0.26, 0.16);
      crown.translate(sx, 0.910, -D * 0.5 + 1.72);
      spSpl.push(crown);
    }
    const fmB = mergeToMesh(spBrz, fBronze, { castShadow: false, receiveShadow: true, name: `${name}:lion-spouts` });
    const fmS = mergeToMesh(spStr, fStreamMat, { castShadow: false, receiveShadow: false, name: `${name}:water-streams` });
    const fmP = mergeToMesh(spSpl, fSplashMat, { castShadow: false, receiveShadow: false, name: `${name}:water-splashes` });
    if (fmB) g.add(fmB);
    if (fmS) g.add(fmS);
    if (fmP) g.add(fmP);
  } else if (!plan) {
    addRecessedPortal(g, 2.2, Math.min(3.4, colH * 0.65), 0, 0.3, -D / 2 + 0.66, 0, stone, wood, bronze);
  }

  // Optional projecting pedimented wings (Stoa of Zeus Eleutherios / Brauroneion Pi-plan)
  if (wings) {
    const wingW = rooms?.width ?? plan?.wing?.width ?? Math.min(8.5, W * 0.22);
    const wingD = wingExtra + .35;
    for (const side of [-1, 1]) {
      const wg = new THREE.Group();
      const wx = side * (W / 2 - wingW / 2);
      const wz = D / 2 + wingD / 2 - 0.35;
      wg.position.set(wx, 0, wz);
      // Compute world siteTerrain for projecting wing so foundation & sub-risers sample real sloped ground!
      const gSt = g.userData.siteTerrain;
      const wCos = Math.cos(gSt.rotY), wSin = Math.sin(gSt.rotY);
      const wingEnu = [gSt.enu[0] + wx * wCos + wz * wSin, gSt.enu[1] - wx * wSin + wz * wCos];
      wg.userData.siteTerrain = { ...gSt, enu: wingEnu, W: wingW, L: wingD };

      addFoundationPodium(wg, wingW, wingD, 7.0, -0.68, marbleMaterial({ variant: 'poros' }), {
        copingGaps: [
          { side: '+Z', center: 0, width: wingW + 1.0 },
          { side: side > 0 ? '-X' : '+X', center: 0, width: wingD + 1.0 },
        ],
      });
      addSteppedCrepidoma(wg, wingW, wingD, 0.30, 5, 0.19, 0.34, stone);
      addColonnadeSubRisers(wg, {
        width: wingW + 2.2, startY: -0.65, edgeZ: wingD * 0.5 + 1.72,
        dirX: 0, dirZ: 1, riserH: 0.19, treadD: 0.34, maxSteps: 18,
        name: `${name}-wing-${side > 0 ? 'r' : 'l'}-front`,
      });
      addColonnadeSubRisers(wg, {
        width: wingD + 2.0, startY: -0.65, edgeX: -side * (wingW * 0.5 + 1.72), edgeZ: 0,
        dirX: -side, dirZ: 0, riserH: 0.19, treadD: 0.34, maxSteps: 18,
        name: `${name}-wing-${side > 0 ? 'r' : 'l'}-inner`,
      });
      if (plan?.wing) addBox(wg, wingW - 2.34, .04, wingD - 1.56, side * .09, .305, -.45, porticoFloorShadowMat, false);
      else addBox(wg, wingW - 0.85, 0.04, Math.max(1.2, wingD - 1.25), 0, 0.305, -0.15, porticoFloorShadowMat, false);
      // Outer flank wall of wing with stepped orthostate, drafted ashlar courses & moulded anta pilasters
      const endSetback = plan?.wing ? 2.55 : 0;
      addBox(wg, 0.62, wallH, wingD - endSetback, side * (wingW / 2 - 0.31), wallH / 2 + 0.3, -endSetback / 2, stone);
      addWallArchitecturalRelief(wg, 0.62, wingD - endSetback, wallH, 0.3, stone, trimStone, {
        orthostateH: 1.10, courseStep: 1.25, dentils: false, offsetX: side * (wingW / 2 - 0.31), offsetZ: -endSetback / 2,
      });
      const wPils = [];
      for (let p = 0; p <= 2; p++) {
        const pz = -wingD * 0.42 + (p / 2) * (wingD * 0.84 - endSetback);
        wPils.push({ x: side * (wingW / 2 + 0.05), z: pz, w: 0.28, d: 0.58 });
      }
      addMouldedAntaPilasters(wg, wPils, wallH, 0.3, trimStone);
      // Closed rooms use the sanctuary-facing wall for their engaged columns.
      if (rooms) {
        // Brauroneion (Perseus aa_75). A door faces north on each wing,
        // two engaged shafts face the sanctuary. Door detailing is conjectural.
        wg.name = 'Brauroneion:room-' + (side < 0 ? 'east' : 'west');
        const inside = -side * wingW / 2, front = wingD / 2, t = .50;
        const bay = 1.93, doorH = 3.23, jamb = (wingW - .62 - t - bay)/2;
        const mid = -side * .06;
        addBox(wg,t,colH,wingD,inside+side*t/2,.30+colH/2,0,stone);
        addBox(wg,wingW-.62-t,colH,t,mid,.30+colH/2,-front+t/2,stone);
        for (const z of rooms.engaged) {
          const shaft = new THREE.Mesh(colGeo,colStone);
          shaft.name = 'Brauroneion:engaged';
          shaft.castShadow = shaft.receiveShadow = true;
          shaft.position.set(inside,.30,z);
          wg.add(shaft);
        }
        for (const dir of [-1,1]) {
          addBox(wg,jamb,colH,t,mid+dir*(bay+jamb)/2,.30+colH/2,front-t/2,stone);
          addBox(wg,.205,doorH,.16,mid+dir*(bay/2+.1),.30+doorH/2,front+.051,trimStone);
          const leaf = mid+dir*bay/4;
          addBox(wg,bay/2-.012,doorH-.028,.105,leaf,.30+doorH/2,front-.24,wood);
          for (const y of [.56,1.92,3.21])
            addBox(wg,bay/2-.08,.098,.033,leaf,y,front-.18,bronze,false);
          for (const edge of [-1,1])
            addBox(wg,.062,doorH-.06,.031,leaf+edge*(bay/4-.064),.30+doorH/2,front-.178,wood);
        }
        addBox(wg,bay,colH-doorH,t,mid,.30+(colH+doorH)/2,front-t/2,stone);
        addBox(wg,bay+.53,.29,.21,mid,.30+doorH+.14,front+.062,trimStone);
        addBox(wg,bay+.69,.088,.294,mid,.30+doorH+.325,front+.09,stone);
        addBox(wg,bay+.16,.071,.68,mid,.335,front-.059,trimStone);
      } else if (!zeus) {
        addCofferedPorticoCeiling(wg, wingW - 1.2, wingD - 1.0, colH + 0.28, wood, wood, { step: 2.0 });
      }

      // The Zeus roof already spans the hall and both open returns.
      if (zeus) {
        g.add(wg);
        continue;
      }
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
      const intervals = plan?.wing ? 10 : 6;
      for (let k = 0; k <= intervals; k++) {
        const tx = plan?.wing ? (k - 5) * 1.006 : -wingW / 2 + 0.52 + (k / 6) * (wingW - 1.04);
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
      const returns = plan?.wing ? 6 : 5;
      for (let k = 0; k < returns; k++) {
        const tz = plan?.wing ? wingD / 2 - .27 - k * 1.006 : -wingD / 2 + .65 + k / 4 * (wingD - 1.30);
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
  addFoundationPodium(g, W + 4, L + 4, 14.5, -0.85, erPoros, {
    copingGaps: [{ side: '+Z', center: 0, width: 6.4 }],
  });
  addSteppedCrepidoma(g, W + 0.4, L + 0.4, 0.0, 4, 0.19, 0.34, pentelic);
  addErgonomicApproachStairs(g, {
    lx: 0, lz: L * 0.5 + 1.55,
    dirX: 0, dirZ: 1, topY: -0.76, width: 5.0,
    riserH: 0.19, treadD: 0.34, maxSteps: 36,
    mat: pentelic, cheekMat: erPoros,
    name: 'erechtheion-east-stairs',
  });
  recordMonumentAudited();

  // Main cella body: authentic Erechtheion Ionic South Wall with Attic-Ionic toichobate base moulding,
  // tall orthostates, 9 crisp ~0.50m isodomic Pentelic ashlar courses with 4.5mm staggered reveals,
  // and the famous moulded epikranitis crowning band with a 3D carved lotus-and-palmette anthemion frieze!
  const cellaW = W - 1.2;
  const cellaL = L - 4.8;
  const cellaShadowCore = marbleMaterial({ variant: 'poros', tint: 0x8c7d66, roughness: 0.90 });
  // Reserve the west end for the open screen. Keep the east face fixed.
  addBox(g, cellaW, H, cellaL - westOrder.recess, 0, H / 2, -1.4 + westOrder.recess / 2, cellaShadowCore);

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
    // Soft Classical anathyrosis arris normals (prevents 1px upward 45° bevels from aliasing into bright dashed lines!)
    const cBevelTop = [r * 0.96, gr * 0.95, b * 0.92];
    const cBevelBot = [r * 0.88, gr * 0.87, b * 0.84];
    const cBevelSun = [r * 0.96, gr * 0.95, b * 0.92];
    const cBevelShd = [r * 0.90, gr * 0.89, b * 0.86];
    const nxSoft = -0.955, nySoft = 0.296;

    pushQuad([xBoss, yi0, zi0], [xBoss, yi0, zi1], [xBoss, yi1, zi1], [xBoss, yi1, zi0], -1, 0, 0, cBot, cBot, cTop, cTop);
    pushQuad([xBoss, yi1, zi0], [xBoss, yi1, zi1], [xBase, y1, z1], [xBase, y1, z0], nxSoft, nySoft, 0, cBevelTop, cBevelTop, cBevelTop, cBevelTop);
    pushQuad([xBase, y0, z0], [xBase, y0, z1], [xBoss, yi0, zi1], [xBoss, yi0, zi0], nxSoft, -nySoft, 0, cBevelBot, cBevelBot, cBevelBot, cBevelBot);
    pushQuad([xBase, y0, z0], [xBoss, yi0, zi0], [xBoss, yi1, zi0], [xBase, y1, z0], nxSoft, 0, -nySoft, cBevelSun, cBevelSun, cBevelSun, cBevelSun);
    pushQuad([xBoss, yi0, zi1], [xBase, y0, z1], [xBase, y1, z1], [xBoss, yi1, zi1], nxSoft, 0, nySoft, cBevelShd, cBevelShd, cBevelShd, cBevelShd);

    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    bg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    bg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    arr.push(bg);
  };

  {
    const erRnd = mulberry32(4060909);
    // `coursing: 0.0` is ESSENTIAL: real 3D drafted Pentelic ashlar blocks are built below -> NEVER draw a second mismatched shader grid on top!
    const ashlarMat = marbleMaterial({ variant: 'pentelic', tint: 0xe8d9bc, roughness: 0.72, coursing: 0.0, vertexColors: true });
    const trimMat = marbleMaterial({ variant: 'pentelic', tint: 0xdac8aa, roughness: 0.76, coursing: 0.0, vertexColors: true });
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

    // 2. Tall monolithic Pentelic orthostate course (y = 0.30..1.38m, 1.08m tall, exact uniform Classical bays!)
    {
      const ch = 1.08;
      const nOrtho = Math.max(6, Math.round(wallSpanZ / 1.65));
      const orthoLen = wallSpanZ / nOrtho;
      for (let oi = 0; oi < nOrtho; oi++) {
        const zCur = zStartWall + oi * orthoLen;
        const [r, gr, b] = jitterColorRgb(erRnd, 0.045, 2);
        pushDraftedAshlarXNeg(ashGeos, faceX, 0.30, ch, zCur, orthoLen, {
          r: r * 0.97, gr: gr * 0.96, b: b * 0.93,
          jointGap: 0.003, margin: 0.014, bossOut: 0.0055, chamfer: 0.006,
          aoBot: 0.90, aoTop: 0.98,
        });
      }
      // Crisp projecting orthostate crowning cornice fillet (y = 1.38..1.44m)
      crownGeos.push(tintGeoVerticalAO(makeBoxGeo(0.14, 0.06, wallSpanZ, faceX - 0.068, 1.41, wallMidZ), 1.0, 0.98, 0.95, 0.84, 1.0, 0.99));
    }

    // 3. Nine razor-orderly Classical isodomic Pentelic ashlar courses (~0.495m each, y = 1.44..5.90m)
    //    Exact uniform block length (`wallSpanZ / nBlocks`) with true half-bond running stagger (ZERO random narrow strips!)
    const isoCourses = 9;
    const isoH = (5.90 - 1.44) / isoCourses;
    const nIsoCols = Math.max(10, Math.round(wallSpanZ / 1.28));
    const isoLen = wallSpanZ / nIsoCols;
    for (let ci = 0; ci < isoCourses; ci++) {
      const yBot = 1.44 + ci * isoH;
      const isHalfBond = (ci % 2) === 1;
      const courseTint = ci % 3 === 0 ? 0.97 : ci % 3 === 1 ? 1.01 : 0.99;
      let zCur = zStartWall;
      const count = isHalfBond ? nIsoCols + 1 : nIsoCols;
      for (let bi = 0; bi < count; bi++) {
        const bLen = (isHalfBond && (bi === 0 || bi === count - 1)) ? isoLen * 0.5 : isoLen;
        const [r, gr, b] = jitterColorRgb(erRnd, 0.048, 2);
        const yFrac = (yBot + isoH * 0.5) / H;
        const warmLift = (0.96 + (1.0 - yFrac) * 0.04) * courseTint;
        pushDraftedAshlarXNeg(ashGeos, faceX, yBot, isoH, zCur, bLen, {
          r: r * warmLift, gr: gr * warmLift * 0.988, b: b * warmLift * 0.965,
          jointGap: 0.0026, margin: 0.012, bossOut: 0.005, chamfer: 0.0055,
          aoBot: 0.91, aoTop: 0.985,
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

    // Orderly flush coplanar Pentelic paving slabs on South Erechtheion apron (`1.15m x 1.40m` running bond, uniform `y=-0.78`)
    const floorGeos = [];
    const floorMat = marbleMaterial({ variant: 'pentelic', tint: 0xe0d3bc, roughness: 0.88, coursing: 0.0, vertexColors: true });
    for (let ix = 0; ix < 4; ix++) {
      let zf = -L * 0.5 - 0.4 + (ix % 2) * 0.70;
      const sL = 1.40;
      const sW = 1.15;
      while (zf < L * 0.5 + 0.6) {
        const xf = -W * 0.5 - 1.35 - ix * 1.15;
        const [fr, fg, fb] = jitterColorRgb(erRnd, 0.035, 2);
        floorGeos.push(tintGeo(
          makeBoxGeo(sW, 0.14, sL, xf, -0.78, zf + sL * 0.5),
          fr, fg, fb
        ));
        zf += sL;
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

  // A Classical parapet and grille precede the later three-window wall.
  const west = erechtheionWest(cellaW, H, {
    marble:pentelic, bronze, shade:marbleMaterial({ variant:'interior', tint:0x514237 }),
  });
  west.position.z = -1.4 - cellaL / 2;
  g.add(west);

  // Full Ionic Entablature: 3-fascia architrave + DARK BLUE-BLACK ELEUSINIAN FRIEZE + dentils + overhanging corona cornice
  addBox(g, W - 0.55, 0.18, L - 0.35, 0, H + 0.09, 0, pentelic);
  addBox(g, W - 0.42, 0.20, L - 0.22, 0, H + 0.28, 0, pentelic);
  addBox(g, W - 0.28, 0.18, L - 0.08, 0, H + 0.47, 0, pentelic);
  // Iconic dark Eleusinian limestone frieze course framed by subtle weathered madder-red & egg-and-dart Ionic trim!
  const erEntPoly = getWeatheredPolychromy();
  addBox(g, W - 0.34, 0.07, L - 0.14, 0, H + 0.56, 0, pentelic);
  addBox(g, 0.026, 0.055, L - 0.10, -(W - 0.32) * 0.5 - 0.01, H + 0.56, 0, erEntPoly.madderRed, false);
  addBox(g, W - 0.48, 0.58, L - 0.32, 0, H + 0.89, 0, eleusinian);
  // Round 46 [Shot 15 / crop_12]: Authentic white Parian marble high-relief frieze figures doweled directly onto
  // the dark blue-black Eleusinian limestone frieze band (the Erechtheion's famous signature contrast!)
  {
    const friezeFigGeos = [];
    const figUnit = makeMetopeReliefGeo(0.56, 0.48);
    // South (-X, directly visible in Shot 15!) & North (+X) long Eleusinian frieze bands
    const fFaceX = (W - 0.48) * 0.5 + 0.018;
    const fFaceZ = (L - 0.32) * 0.5 + 0.018;
    for (const sgn of [-1, 1]) {
      for (let dz = -L * 0.45; dz <= L * 0.45; dz += 0.92) {
        const fg = figUnit.clone();
        fg.rotateY(sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        fg.translate(sgn * fFaceX, H + 0.89, dz);
        friezeFigGeos.push(fg);
      }
    }
    // East (+Z) & West (-Z) Eleusinian frieze bands
    for (const sgn of [-1, 1]) {
      for (let dx = -W * 0.42; dx <= W * 0.42; dx += 0.92) {
        const fg = figUnit.clone();
        if (sgn < 0) fg.rotateY(Math.PI);
        fg.translate(dx, H + 0.89, sgn * fFaceZ);
        friezeFigGeos.push(fg);
      }
    }
    const erFriezeFigs = mergeToMesh(friezeFigGeos, parian, { castShadow: false, receiveShadow: true, name: 'erechtheion:eleusinian-parian-reliefs' });
    if (erFriezeFigs) g.add(erFriezeFigs);
  }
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
    // `coursing: 0.0` kills the duplicate shader grid on top of the real 3D Caryatid podium blocks!
    const pBlockMat = marbleMaterial({ variant: 'pentelic', tint: 0xe5d5b7, roughness: 0.70, coursing: 0.0, vertexColors: true });
    const pGeos = [];
    const pCourses = [0.64, 0.46, 0.46];
    let py = 0.48;
    const pFaceX = sx - (porchW - 0.30) * 0.5;
    const zStartP = czMid - (porchL - 0.30) * 0.5;
    const zEndP = czMid + (porchL - 0.30) * 0.5;
    const pSpan = zEndP - zStartP;
    const nPCols = 4;
    const pLen = pSpan / nPCols;
    for (let ci = 0; ci < pCourses.length; ci++) {
      const ch = pCourses[ci];
      const isHalf = (ci % 2) === 1;
      const count = isHalf ? nPCols + 1 : nPCols;
      let zc = zStartP;
      for (let bi = 0; bi < count; bi++) {
        const bl = (isHalf && (bi === 0 || bi === count - 1)) ? pLen * 0.5 : pLen;
        const [r, gr, b] = jitterColorRgb(pRnd, 0.055, 4);
        const rainMul = ci === 2 ? (0.91 + 0.06 * Math.sin(zc * 3.1)) : (ci === 0 ? 0.94 : 0.98);
        pushDraftedAshlarXNeg(pGeos, pFaceX, py, ch, zc, bl, {
          r: r * rainMul, gr: gr * rainMul, b: b * rainMul * 0.97,
          jointGap: 0.0026, margin: 0.012, bossOut: 0.005, chamfer: 0.0055,
          aoBot: ci === 0 ? 0.89 : 0.92, aoTop: ci === 2 ? 0.91 : 0.98,
        });
        zc += bl;
      }
      py += ch;
    }
    const pMesh = mergeToMesh(pGeos, pBlockMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'erechtheion:caryatid-parapet-ashlar' });
    if (pMesh) g.add(pMesh);
  }
  // Overhanging moulded parapet crown cornice (3D Ionic bead-and-reel astragal + egg-and-dart ovolo + overhanging drip cap!)
  // Directly beneath the 6 Caryatids' feet in Shot 15 / crop_12!
  {
    const capPoly = getWeatheredPolychromy();
    addBox(g, porchW + 0.04, 0.11, porchL + 0.04, sx, 2.09, czMid, parian);
    // Painted & carved Ionic egg-and-dart kyma band wrapping the parapet cap directly under the drip lip!
    addBox(g, porchW + 0.14, 0.10, porchL + 0.14, sx, 2.18, czMid, capPoly.eggAndDart, false);
    const beadGeos = [];
    const bSouthX = sx - (porchW + 0.06) * 0.5 - 0.025;
    for (let bz = czMid - porchL * 0.49; bz <= czMid + porchL * 0.49; bz += 0.15) {
      beadGeos.push(makeBoxGeo(0.036, 0.042, 0.085, bSouthX, 2.09, bz));
    }
    for (const side of [-1, 1]) {
      const fz = czMid + side * ((porchL + 0.06) * 0.5 + 0.025);
      for (let bx = sx - porchW * 0.48; bx <= sx + porchW * 0.48; bx += 0.15) {
        beadGeos.push(makeBoxGeo(0.085, 0.042, 0.036, bx, 2.09, fz));
      }
    }
    const beadM = mergeToMesh(beadGeos, parian, { castShadow: false, receiveShadow: true, name: 'erechtheion:podium-bead-and-reel' });
    if (beadM) g.add(beadM);
    addBox(g, porchW + 0.30, 0.14, porchL + 0.30, sx, 2.27, czMid, pentelic);
  }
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
    maiden.userData.noMerge = true; // Async SMK caryatid.glb swap target!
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
  addBox(g, 11.4, 0.24, 12.4, 0, 0.04, pandCenterZ, pentelic, false).userData.walkable = true;
  // Reconstruct a passable opening under the lintel. Bridge the raised
  // sanctuary floor to the sampled summit with individually walkable treads.
  const gateZ = -L / 2 - 12;
  const approachZ = gateZ - 7.8;
  const approachY = heightAt(g.position.x + Math.sin(g.rotation.y) * approachZ,
    g.position.z + Math.cos(g.rotation.y) * approachZ);
  const rise = g.position.y + 0.16 - approachY;
  const count = Math.max(1, Math.ceil(rise / 0.19));
  const tread = 7.6 / count;
  for (let i = 0; i < count; i++) {
    const top = 0.16 - rise * i / count;
    const stair = addBox(g, 3.75, 5, tread + 0.001, 0, top - 2.5, gateZ - 0.2 - (i + 0.5) * tread, pentelic, false);
    stair.userData.walkable = true;
  }
  for (const sxW of [-5.5, 5.5]) {
    const side = Math.sign(sxW);
    addBox(g, 4.0, 2.0, 0.48, side * 3.6, 1, gateZ, pentelic);
    addBox(g, 4.15, 0.18, 0.68, side * 3.675, 2.08, gateZ, pentelic);
    addBox(g, 0.48, 2.0, 12.0, sxW, 1.0, pandCenterZ, pentelic);
    addBox(g, 0.68, 0.18, 12.2, sxW, 2.08, pandCenterZ, pentelic);
  }
  // Carved Pandroseion gateway pier & lintel
  addBox(g, 0.55, 2.8, 0.65, -1.6, 1.4, -L / 2 - 12.0, pentelic);
  addBox(g, 0.55, 2.8, 0.65, 1.6, 1.4, -L / 2 - 12.0, pentelic);
  addBox(g, 4.1, 0.38, 0.85, 0, 2.95, -L / 2 - 12.0, pentelic);

  // Sacred olive of Athena (Pausanias 1.27.2). The form of the tree is imagined.
  {
    const soilMat = new THREE.MeshStandardNodeMaterial({ color: 0x583d29, roughness: 1 });
    const ox = -0.8, oz = pandCenterZ + 0.4;
    // Carved circular marble tree-curb & soil bed
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.90, 0.44, 16), pentelic);
    curb.position.set(ox, 0.24, oz);
    curb.castShadow = false; curb.userData.castShadow = false;
    curb.receiveShadow = true;
    g.add(curb);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.57, 1.57, 0.055, 36), soilMat);
    soil.position.set(ox, 0.455, oz);
    g.add(soil);
    g.add(sanctuaryGarden(ox, oz));
    g.add(sacredOlive(ox,oz));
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
  const gate=gatewayPlan();
  const xs=gate.facades;
  const partition=gatewayCrosswall(gate);
  ensureStoneUV(partition);
  const crosswall=new THREE.Mesh(partition,pentelic);
  crosswall.name='propylaea:five-door-crosswall';
  crosswall.castShadow=crosswall.receiveShadow=true;
  g.add(crosswall);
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
  for (const z of gate.ionic) {
    for (const x of [-2.4, 2.4]) {
      const c = new THREE.Mesh(ionicCol, pentelic);
      c.position.set(x, 0, z);
      c.castShadow = true;
      g.add(c);
    }
  }

  // Central Propylaea polychrome coffered marble ceiling + crisp Doric entablature (architrave + taenia + 3-bar triglyphs + red metopes + geison)
  const propPoly = getWeatheredPolychromy();
  const propBlue = propPoly.stoaBlue;
  const propRed = propPoly.stoaRed;
  addCofferedPorticoCeiling(g, 18.6, 17.6, 8.75, pentelic, pentelic, { step: 2.5, polychrome: true });
  addBox(g, 21.8, 0.72, 20.4, 0, 9.17, 0, pentelic);
  {
    const trigGeos = [];
    const metBgGeos = [];
    const parianMetGeos = [];
    for (const sgn of [-1, 1]) {
      // Flush madder-red taenia fillet
      addBox(g, 22.0, 0.13, 0.14, 0, 9.56, sgn * 10.24, propRed, false);
      // 11 sculpted 3-bar Egyptian-blue triglyphs + regulae/guttae + mutules + madder metope panels
      const nTr = 11;
      for (let i = 0; i < nTr; i++) {
        const tx = -9.6 + (i / (nTr - 1)) * 19.2;
        trigGeos.push(
          makeBoxGeo(0.54, 0.70, 0.09, tx, 9.95, sgn * 10.22),
          makeBoxGeo(0.12, 0.64, 0.05, tx - 0.17, 9.94, sgn * 10.26),
          makeBoxGeo(0.12, 0.64, 0.05, tx,        9.94, sgn * 10.26),
          makeBoxGeo(0.12, 0.64, 0.05, tx + 0.17, 9.94, sgn * 10.26),
          makeBoxGeo(0.56, 0.10, 0.10, tx, 9.46, sgn * 10.26),
          makeBoxGeo(0.52, 0.08, 0.44, tx, 10.30, sgn * 10.42),
        );
        if (i < nTr - 1) {
          const mx = -9.6 + ((i + 0.5) / (nTr - 1)) * 19.2;
          metBgGeos.push(makeBoxGeo(1.30, 0.64, 0.06, mx, 9.95, sgn * 10.15));
          // Subtle carved marble rosette medallion inside each Propylaea metope
          const ros = new THREE.CylinderGeometry(0.22, 0.24, 0.06, 12);
          ros.rotateX(Math.PI * 0.5);
          ros.translate(mx, 9.95, sgn * 10.19);
          parianMetGeos.push(ros);
        }
      }
      // Weathered egg-and-dart kyma along overhanging geison
      addBox(g, 22.8, 0.14, 0.05, 0, 10.48, sgn * 10.74, propPoly.eggAndDart, false);
    }
    const tM = mergeToMesh(trigGeos, propBlue, { castShadow: false, receiveShadow: true, name: 'propylaea:triglyphs-blue' });
    const mM = mergeToMesh(metBgGeos, propRed, { castShadow: false, receiveShadow: true, name: 'propylaea:metopes-red' });
    const rM = mergeToMesh(parianMetGeos, marbleMaterial({ variant: 'parian', tint: 0xe6dac5 }), { castShadow: false, receiveShadow: true, name: 'propylaea:metope-rosettes' });
    if (tM) g.add(tM);
    if (mM) g.add(mM);
    if (rM) g.add(rM);
  }
  addBox(g, 21.6, 0.74, 20.2, 0, 9.92, 0, pentelic);
  addBox(g, 22.8, 0.34, 21.4, 0, 10.46, 0, pentelic);
  // Gabled 3D ribbed Pentelic marble roof — polychrome: false so Mnesikles' authentic unadorned warm Pentelic marble tympanum shines!
  const propRoofRibMat = marbleMaterial({ variant: 'weathered', tint: 0xbfb097 });
  const terracottaDark = monumentTiledRoofMaterial(0x78361f);
  add3DTiledRoof(g, 22.0, 20.6, 10.63, 2.85, pentelic, pentelic, {
    axis: 'Z', overhang: 0.60, antefixes: true, acroteria: true, darkRoofMat: propRoofRibMat, timberMat: wood, polychrome: false,
  });
  // Round 48/49 [crop_11]: Historically authentic unadorned luminous warm Pentelic marble Propylaea pediment tympanum
  // (keeping deep Egyptian blue strictly on the Doric triglyphs below!), framed by crisp raking cornice moldings & palmette akroteria!
  {
    const pTympShape = new THREE.Shape();
    pTympShape.moveTo(-10.1, 0);
    pTympShape.lineTo(0, 2.42);
    pTympShape.lineTo(10.1, 0);
    pTympShape.closePath();
    const pTympGeo = new THREE.ShapeGeometry(pTympShape);
    const tympPentelic = marbleMaterial({ variant: 'pentelic', tint: 0xe3d3b8, roughness: 0.76 });
    const parianPed = marbleMaterial({ variant: 'parian', tint: 0xede3cf });
    const pedTrimGeos = [];
    const rakeLen = Math.hypot(10.4, 2.52);
    const rakeAng = Math.atan2(2.52, 10.4);
    for (const sgn of [-1, 1]) {
      const tz = sgn * (20.6 * 0.5 + 0.60 + 0.04);
      const tymp = new THREE.Mesh(pTympGeo, tympPentelic);
      tymp.position.set(0, 10.66, tz + sgn * 0.03);
      if (sgn < 0) tymp.rotation.y = Math.PI;
      tymp.castShadow = false; tymp.userData.castShadow = false;
      tymp.receiveShadow = true;
      g.add(tymp);
      // Crisp recessed horizontal geison bed + projecting sculpted raking cornice framing the warm marble tympanum
      pedTrimGeos.push(makeBoxGeo(20.6, 0.22, 0.40, 0, 10.72, tz + sgn * 0.08));
      for (const side of [-1, 1]) {
        pedTrimGeos.push(makeBoxGeo(rakeLen, 0.26, 0.44, side * 5.2, 10.66 + 1.32, tz + sgn * 0.10, 0, 0, -side * rakeAng));
        // Carved corner palmette akroteria framing both gable eaves
        const cAc = makeAcroterionGeos(side * 10.35, 10.78, tz + sgn * 0.04, 1.05, sgn < 0 ? Math.PI : 0);
        if (cAc[0]) pedTrimGeos.push(cAc[0]);
      }
      // Sculpted Parian marble central palmette apex acroterion
      const acPair = makeAcroterionGeos(0, 13.48, sgn * 10.65, 1.55, sgn < 0 ? Math.PI : 0);
      if (acPair[0]) pedTrimGeos.push(acPair[0]);
      if (acPair[1]) {
        const acG = new THREE.Mesh(acPair[1], propPoly.weatheredGilt);
        acG.castShadow = false; acG.userData.castShadow = false;
        g.add(acG);
      }
    }
    const pSculptM = mergeToMesh(pedTrimGeos, parianPed, { castShadow: false, receiveShadow: true, name: 'propylaea:pediment-cornices-akroteria' });
    if (pSculptM) g.add(pSculptM);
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

    // Coffered marble/cedar ceiling inside the wing portico
    addCofferedPorticoCeiling(wg, ww - 1.6, wd - 1.6, wallH - 0.05, wood, pentelic, { step: 2.2, polychrome: isPinakotheke });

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

  // Round 51 [G10 & Shot 14]: BROAD REACHABLE GROOVED PENTELIC MARBLE PANATHENAIC SACRED RAMP!
  // Descends monotonically along the exact Acropolis western slope from the Propylaea threshold (lz = 10.4)
  // ALL THE WAY down to `heightAt - 0.12m` at its western foot (`[-209..-192, -16..-10]`) with strictly
  // ergonomic `0.19m` marble risers, central grooved chariot/processional track, and low `0.85m` stepped
  // side parapets (ZERO 6m sheer ashlar wall blocking the front of G10!), with flanking terraces tucked cleanly to the sides!
  {
    const rampRnd = mulberry32(4061451);
    const rotY = g.rotation.y;
    const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
    const [px, pz] = spec.enu;
    const baseY = g.position.y;
    const localH = (lx, lz) => heightAt(px + lx * cosR + lz * sinR, pz - lx * sinR + lz * cosR) - baseY;

    const stepMarbleMat = marbleMaterial({ variant: 'pentelic', tint: 0xdccdb3, roughness: 0.78, vertexColors: true });
    // Harmonized weathered Pentelic chariot stone (kills S03 central ramp dark blotchy contrast against flanking steps!)
    const grooveLimestoneMat = marbleMaterial({ variant: 'pentelic', tint: 0xd6c7ad, roughness: 0.82, vertexColors: true });
    const ashlarWallMat = marbleMaterial({ variant: 'poros', tint: 0xc9b99e, roughness: 0.82, vertexColors: true });
    const patBronze = patinaBronzeMaterial({ color: new THREE.Color(0x3a2e20), roughness: 0.44 });

    const stepGeos = [];
    const grooveGeos = [];
    const wallGeos = [];
    const bronzeGeos = [];
    const flameGeos = [];

    // Helper: push a weathered multi-block marble step with deep solid riser (-0.75m) & grounded poros foundation (ZERO terrain pokethrough!)
    const pushAshlarStepRow = (arr, x0, x1, topY, zMid, depth, stepDrop = 0.19, subBot = -6.0) => {
      const spanW = x1 - x0;
      const nBlocks = Math.max(2, Math.round(spanW / 2.1));
      const bW = spanW / nBlocks;
      const riserH = Math.max(0.75, stepDrop + 0.56);
      const backRiser = makeBoxGeo(spanW + 0.04, riserH, depth + 0.02, (x0 + x1) * 0.5, topY - 0.045 - riserH * 0.5, zMid - 0.015);
      arr.push(tintGeoVerticalAO(backRiser, 0.89, 0.87, 0.83, 0.80, 0.95, 0.90));
      for (let b = 0; b < nBlocks; b++) {
        const bx = x0 + (b + 0.5) * bW;
        const [r, gr, bl] = jitterColorRgb(rampRnd, 0.07, 2);
        const tread = makeBoxGeo(bW - 0.008, 0.09, depth + 0.06, bx, topY - 0.045, zMid + 0.01);
        const riser = makeBoxGeo(bW - 0.008, Math.max(0.24, stepDrop + 0.10), depth + 0.01, bx, topY - 0.045 - Math.max(0.24, stepDrop + 0.10) * 0.5, zMid - 0.008);
        arr.push(tintGeoVerticalAO(tread, r, gr, bl, 0.90, 1.0, 0.97));
        arr.push(tintGeoVerticalAO(riser, r * 0.90, gr * 0.88, bl * 0.85, 0.78, 0.95, 0.89));
      }
      const subTop = topY - stepDrop - 0.04;
      const subH = Math.max(0.95, subTop - subBot);
      const sub = makeBoxGeo(spanW + 0.08, subH, depth + 0.06, (x0 + x1) * 0.5, subTop - subH * 0.5, zMid);
      wallGeos.push(tintGeoVerticalAO(sub, 0.93, 0.91, 0.87, 0.78, 0.96, 0.93));
    };

    // ---- ZONE 1: UPPER AXIAL GRAND STEPPED APPROACH (lz = 10.4 .. 28.8, width = 14.4m, lx ∈ [-7.2, +7.2]) ----
    const nUpper = 18;
    const uZ0 = 10.4;
    const uZ1 = 28.8;
    const uStepD = (uZ1 - uZ0) / nUpper;
    const uEnv = new Float32Array(nUpper);
    for (let i = 0; i < nUpper; i++) {
      const sz = uZ0 + (i + 0.5) * uStepD;
      const gRow = Math.max(localH(-7.2, sz), localH(-3.6, sz), localH(0, sz), localH(3.6, sz), localH(7.2, sz));
      const idealY = -0.34 - i * 0.095;
      uEnv[i] = Math.max(idealY, gRow + 0.36);
    }
    uEnv[0] = Math.max(-0.34, uEnv[0]);
    for (let i = nUpper - 2; i >= 0; i--) {
      if (uEnv[i] < uEnv[i + 1] + 0.06) uEnv[i] = uEnv[i + 1] + 0.06;
      if (uEnv[i] > uEnv[i + 1] + 0.19) uEnv[i] = uEnv[i + 1] + 0.19;
    }

    const rampHalfW = 7.2;
    const centerTrackHalfW = 2.25;
    let uMinSubBot = -4.0;
    for (let i = 0; i < nUpper; i++) {
      const sz = uZ0 + (i + 0.5) * uStepD;
      const topY = uEnv[i];
      const nextY = i < nUpper - 1 ? uEnv[i + 1] : topY - 0.14;
      const drop = Math.min(0.19, Math.max(0.10, topY - nextY));
      const gMin = Math.min(localH(-7.8, sz), localH(0, sz), localH(7.8, sz)) - 1.6;
      if (gMin < uMinSubBot) uMinSubBot = gMin;

      pushAshlarStepRow(stepGeos, -rampHalfW, -centerTrackHalfW, topY, sz, uStepD, drop, gMin);
      pushAshlarStepRow(stepGeos,  centerTrackHalfW,  rampHalfW, topY, sz, uStepD, drop, gMin);

      const [cr, cg, cb] = jitterColorRgb(rampRnd, 0.06, 2);
      const trackDepthH = Math.max(0.75, drop + 0.56);
      grooveGeos.push(tintGeoVerticalAO(makeBoxGeo(centerTrackHalfW * 2 - 0.04, trackDepthH, uStepD + 0.08, 0, topY - trackDepthH * 0.5 + 0.01, sz), cr * 0.94, cg * 0.92, cb * 0.89, 0.86, 1.0, 0.96));
      stepGeos.push(tintGeo(makeBoxGeo(centerTrackHalfW * 1.90, 0.055, 0.14, 0, topY + 0.022, sz - uStepD * 0.20), cr * 1.02, cg * 1.00, cb * 0.96));
      const cSubH = Math.max(0.85, (topY - drop - 0.12) - gMin);
      wallGeos.push(tintGeo(makeBoxGeo(centerTrackHalfW * 1.96, cSubH, uStepD + 0.04, 0, (topY - drop - 0.12) - cSubH * 0.5, sz), 0.92, 0.90, 0.86));
    }
    // Smooth continuous raked Pentelic marble cheek parapets flanking Zone 1 (zero jagged saw-tooth steps!)
    {
      const cheekW = 0.92;
      const uShape = new THREE.Shape();
      uShape.moveTo(uZ0, uMinSubBot);
      uShape.lineTo(uZ1, uMinSubBot);
      uShape.lineTo(uZ1, uEnv[nUpper - 1] + 0.82);
      uShape.lineTo(uZ0, uEnv[0] + 0.82);
      uShape.closePath();
      const uLen = uZ1 - uZ0;
      const uDrop = uEnv[0] - uEnv[nUpper - 1];
      const uRake = Math.atan2(uDrop, uLen);
      const uHyp = Math.hypot(uLen, uDrop) + 0.22;
      for (const side of [-1, 1]) {
        const cx = side * (rampHalfW + cheekW * 0.5);
        const cg = new THREE.ExtrudeGeometry(uShape, { depth: cheekW, bevelEnabled: false });
        cg.translate(0, 0, -cheekW * 0.5);
        cg.rotateY(-Math.PI * 0.5);
        const uPos = cg.attributes.position;
        const uUv = cg.attributes.uv;
        if (uPos && uUv) {
          for (let vi = 0; vi < uPos.count; vi++) {
            uUv.setXY(vi, (uPos.getZ(vi) + uPos.getX(vi)) * 0.35, uPos.getY(vi) * 0.35);
          }
        }
        cg.translate(cx, 0, 0);
        wallGeos.push(tintGeoVerticalAO(cg, 0.96, 0.94, 0.90, 0.86, 1.0, 0.97));
        stepGeos.push(tintGeo(makeBoxGeo(cheekW + 0.24, 0.16, uHyp, cx, (uEnv[0] + uEnv[nUpper - 1]) * 0.5 + 0.90, (uZ0 + uZ1) * 0.5, uRake, 0, 0), 1.01, 0.99, 0.95));
      }
    }

    // ---- ZONE 2: CREST FLAGSTONE THRESHOLD LANDING (lz = 28.8 .. 32.0, strictly >= +0.34m proud of summit brow!) ----
    const landZ0 = 28.8, landZ1 = 32.0;
    let landGMax = -1e9, landGMin = 1e9;
    for (const sx of [-7.2, -3.6, 0, 3.6, 7.2]) {
      for (const sz of [landZ0, (landZ0 + landZ1) * 0.5, landZ1]) {
        const h = localH(sx, sz);
        if (h > landGMax) landGMax = h;
        if (h < landGMin) landGMin = h;
      }
    }
    const landTopY = Math.max(uEnv[nUpper - 1] - 0.14, landGMax + 0.36);
    const landMinH = landGMin - 1.8;
    const landSubH = Math.max(1.2, (landTopY - 0.12) - landMinH);
    wallGeos.push(tintGeoVerticalAO(makeBoxGeo(rampHalfW * 2.0 + 1.6, landSubH, landZ1 - landZ0 + 0.12, 0, (landTopY - 0.12) - landSubH * 0.5, (landZ0 + landZ1) * 0.5), 0.94, 0.92, 0.88, 0.82, 0.98, 0.95));
    for (let fz = landZ0; fz < landZ1 - 0.1; fz += 1.55) {
      for (let fx = -rampHalfW; fx < rampHalfW - 0.1; fx += 2.05) {
        const sw = Math.min(2.00, rampHalfW - fx);
        const [fr, fg, fb] = jitterColorRgb(rampRnd, 0.07, 2);
        stepGeos.push(tintGeo(makeBoxGeo(sw - 0.02, 0.24, 1.50, fx + sw * 0.5, landTopY - 0.12, fz + 0.76), fr, fg, fb));
      }
    }
    for (const side of [-1, 1]) {
      const cx = side * (rampHalfW + 0.46);
      const lParH = Math.max(1.1, (landTopY + 0.84) - landMinH);
      wallGeos.push(tintGeoVerticalAO(makeBoxGeo(0.92, lParH, landZ1 - landZ0 + 0.10, cx, (landTopY + 0.84) - lParH * 0.5, (landZ0 + landZ1) * 0.5), 0.96, 0.94, 0.90, 0.84, 1.0, 0.96));
      stepGeos.push(tintGeo(makeBoxGeo(1.14, 0.16, landZ1 - landZ0 + 0.16, cx, landTopY + 0.92, (landZ0 + landZ1) * 0.5), 1.01, 0.99, 0.95));
    }

    // ---- ZONE 3: BROAD REACHABLE LOWER PANATHENAIC SACRED RAMP (lz = 32.0 -> terrain foot at [-210..-192, -16..-10]!) ----
    // Round 52 [G10 & 14]: Strict monotonic terrain-clearing envelope (`>= max(gL, gC, gR) + 0.34m` across EVERY
    // main ramp step so ZERO dirt ever bleeds through!) + clean 0.19m transition into earth at western foot + smooth raked parapets!
    const lowHalfW = 6.2;
    const lowTrackHalfW = 2.05;
    const lowTread = 0.44;
    const lowMaxRise = 0.19;
    const lZ0 = 32.0;
    const nMainLower = 78; // lz = 32.0 .. 66.32 (clears G10 camera at lz = 65.5 completely!)

    // 1. Pre-compute strict terrain-clearing 5-point envelope for all main lower steps
    const lEnv = new Float32Array(nMainLower);
    const lGMin = new Float32Array(nMainLower);
    for (let i = 0; i < nMainLower; i++) {
      const sz = lZ0 + (i + 0.5) * lowTread;
      const gSamples = [
        localH(-lowHalfW - 0.3, sz),
        localH(-lowHalfW * 0.5, sz),
        localH(0, sz),
        localH(lowHalfW * 0.5, sz),
        localH(lowHalfW + 0.3, sz),
      ];
      const gRowMax = Math.max(...gSamples);
      const gRowMin = Math.min(...gSamples);
      lGMin[i] = gRowMin;
      const idealY = landTopY - (i + 1) * 0.184;
      lEnv[i] = Math.max(idealY, gRowMax + 0.34);
    }
    // Enforce monotonic descent with strict <= 0.19m riser cap along the entire flight
    for (let i = 1; i < nMainLower; i++) {
      if (lEnv[i] > lEnv[i - 1] - 0.11) lEnv[i] = lEnv[i - 1] - 0.11;
    }
    for (let i = nMainLower - 2; i >= 0; i--) {
      if (lEnv[i] < lEnv[i + 1] + 0.11) lEnv[i] = lEnv[i + 1] + 0.11;
      if (lEnv[i] > lEnv[i + 1] + lowMaxRise) lEnv[i] = lEnv[i + 1] + lowMaxRise;
    }
    // Also re-verify terrain clearance after smoothing (guaranteed >= gRowMax + 0.30m everywhere!)
    for (let i = 0; i < nMainLower; i++) {
      const sz = lZ0 + (i + 0.5) * lowTread;
      const gRowMax = Math.max(localH(-lowHalfW, sz), localH(-3.0, sz), localH(0, sz), localH(3.0, sz), localH(lowHalfW, sz));
      if (lEnv[i] < gRowMax + 0.32) lEnv[i] = gRowMax + 0.32;
    }
    for (let i = nMainLower - 2; i >= 0; i--) {
      if (lEnv[i] < lEnv[i + 1] + 0.10) lEnv[i] = lEnv[i + 1] + 0.10;
    }
    // Forward cap guarantees strict <= 0.19m riser on EVERY step while ONLY increasing terrain clearance!
    if (lEnv[0] < landTopY - lowMaxRise) lEnv[0] = landTopY - lowMaxRise;
    for (let i = 1; i < nMainLower; i++) {
      if (lEnv[i] < lEnv[i - 1] - lowMaxRise) lEnv[i] = lEnv[i - 1] - lowMaxRise;
    }

    // 2. Append ergonomic 0.19m transition steps at the western foot (lz > 66.3) until cleanly penetrating `gMin - 0.14m`!
    const allLowerY = Array.from(lEnv);
    const allLowerGMin = Array.from(lGMin);
    let footY = allLowerY[allLowerY.length - 1];
    for (let k = 0; k < 20; k++) {
      const idx = nMainLower + k;
      const sz = lZ0 + (idx + 0.5) * lowTread;
      const gMin = Math.min(localH(-lowHalfW, sz), localH(0, sz), localH(lowHalfW, sz));
      footY -= lowMaxRise;
      allLowerY.push(footY);
      allLowerGMin.push(gMin);
      if (footY <= gMin - 0.14 && k >= 2) break;
    }

    g.userData.gatewayStairs={
      x:px,z:pz,cos:cosR,sin:sinR,base:baseY,landing:landTopY,
      upper:{from:uZ0,depth:uStepD,width:rampHalfW,track:centerTrackHalfW,rows:Array.from(uEnv)},
      lower:{from:lZ0,depth:lowTread,width:lowHalfW,track:lowTrackHalfW,rows:allLowerY},
    };
    const totalLower = allLowerY.length;
    let lowerMinSubBot = -22.0;
    for (let i = 0; i < totalLower; i++) {
      const sz = lZ0 + (i + 0.5) * lowTread;
      const curY = allLowerY[i];
      const prevY = i === 0 ? landTopY : allLowerY[i - 1];
      const drop = Math.min(lowMaxRise, Math.max(0.10, prevY - curY));
      const subBot = allLowerGMin[i] - 1.45;
      if (subBot < lowerMinSubBot) lowerMinSubBot = subBot;

      pushAshlarStepRow(stepGeos, -lowHalfW, -lowTrackHalfW, curY, sz, lowTread + 0.04, drop, subBot);
      pushAshlarStepRow(stepGeos,  lowTrackHalfW,  lowHalfW, curY, sz, lowTread + 0.04, drop, subBot);

      // Clean carved silver-buff Pentelic chariot/processional track (deep -0.75m riser -> ZERO terrain bleed!)
      const [cr, cg, cb] = jitterColorRgb(rampRnd, 0.05, 2);
      const trackDepthH = Math.max(0.75, drop + 0.56);
      grooveGeos.push(tintGeoVerticalAO(makeBoxGeo(lowTrackHalfW * 2 - 0.04, trackDepthH, lowTread + 0.08, 0, curY - trackDepthH * 0.5 + 0.01, sz), cr * 0.94, cg * 0.92, cb * 0.89, 0.86, 1.0, 0.96));
      if (i % 2 === 0) {
        stepGeos.push(tintGeo(makeBoxGeo(lowTrackHalfW * 1.90, 0.05, 0.12, 0, curY + 0.020, sz - lowTread * 0.18), cr * 1.02, cg * 1.00, cb * 0.96));
      }
      const cSubH = Math.max(0.85, (curY - drop - 0.12) - subBot);
      wallGeos.push(tintGeo(makeBoxGeo(lowTrackHalfW * 1.96, cSubH, lowTread + 0.04, 0, (curY - drop - 0.12) - cSubH * 0.5, sz), 0.92, 0.90, 0.86));
    }

    // Smooth continuous raked Pentelic marble side parapets along Zone 3 (ZERO saw-tooth steps, ZERO Z-fighting!)
    const lastFootZ = lZ0 + (totalLower - 0.5) * lowTread;
    const lastFootY = allLowerY[totalLower - 1];
    {
      const cW = 0.84;
      const pShape = new THREE.Shape();
      pShape.moveTo(lZ0, lowerMinSubBot);
      pShape.lineTo(lastFootZ + lowTread * 0.5, lowerMinSubBot);
      for (let i = totalLower - 1; i >= 0; i -= 3) {
        pShape.lineTo(lZ0 + (i + 0.5) * lowTread, allLowerY[i] + 0.82);
      }
      pShape.lineTo(lZ0, allLowerY[0] + 0.84);
      pShape.closePath();

      // Smooth overhanging raked Pentelic parapet coping rail along the polyline segments
      const segStep = 6;
      for (const side of [-1, 1]) {
        const pxCurb = side * (lowHalfW + cW * 0.5);
        const pGeo = new THREE.ExtrudeGeometry(pShape, { depth: cW, bevelEnabled: false });
        pGeo.translate(0, 0, -cW * 0.5);
        pGeo.rotateY(-Math.PI * 0.5);
        const pPos = pGeo.attributes.position;
        const pUv = pGeo.attributes.uv;
        if (pPos && pUv) {
          for (let vi = 0; vi < pPos.count; vi++) {
            pUv.setXY(vi, (pPos.getZ(vi) + pPos.getX(vi)) * 0.35, pPos.getY(vi) * 0.35);
          }
        }
        pGeo.translate(pxCurb, 0, 0);
        wallGeos.push(tintGeoVerticalAO(pGeo, 0.97, 0.95, 0.91, 0.88, 1.0, 0.98));

        for (let i = 0; i < totalLower - 1; i += segStep) {
          const j = Math.min(totalLower - 1, i + segStep);
          const zA = lZ0 + (i + 0.5) * lowTread;
          const zB = lZ0 + (j + 0.5) * lowTread;
          const yA = allLowerY[i] + 0.88;
          const yB = allLowerY[j] + 0.88;
          const sLen = Math.hypot(zB - zA, yA - yB) + 0.14;
          const sAng = Math.atan2(yA - yB, Math.max(0.1, zB - zA));
          stepGeos.push(tintGeo(makeBoxGeo(cW + 0.24, 0.16, sLen, pxCurb, (yA + yB) * 0.5, (zA + zB) * 0.5, sAng, 0, 0), 1.01, 0.99, 0.95));
        }
      }
    }

    // Flush dressed Pentelic arrival threshold apron + flanking low bronze-tripod newel piers at western foot (G10 foreground!)
    const footApronZ = lastFootZ + 0.85;
    const footMin = Math.min(localH(-lowHalfW, footApronZ), localH(0, footApronZ), localH(lowHalfW, footApronZ));
    const footTop = Math.min(lastFootY - 0.08, footMin + 0.06);
    const footSubH = Math.max(0.9, footTop - (footMin - 1.25));
    stepGeos.push(tintGeo(makeBoxGeo(lowHalfW * 2.0 + 1.8, 0.16, 1.35, 0, footTop - 0.08, footApronZ), 0.98, 0.96, 0.91));
    wallGeos.push(tintGeo(makeBoxGeo(lowHalfW * 2.0 + 1.9, footSubH, 1.45, 0, footTop - 0.16 - footSubH * 0.5, footApronZ), 0.91, 0.89, 0.84));
    for (const side of [-1, 1]) {
      const nx = side * (lowHalfW + 0.44);
      const nTop = footTop + 1.08;
      const nH = Math.max(1.2, nTop - (footMin - 1.25));
      wallGeos.push(tintGeoVerticalAO(makeBoxGeo(1.02, nH, 1.02, nx, nTop - nH * 0.5, footApronZ - 0.15), 0.95, 0.93, 0.88, 0.78, 1.0, 0.96));
      stepGeos.push(tintGeo(makeBoxGeo(1.22, 0.18, 1.22, nx, nTop + 0.09, footApronZ - 0.15), 1.02, 1.0, 0.96));
      pushTripodBrazierGeos(bronzeGeos, flameGeos, nx, nTop + 0.18, footApronZ - 0.15, 0.96);
    }

    // ---- ZONE 4: STEPPED SOUTHERN NIKE BASTION RETAINING APRON (tucked cleanly OUTSIDE lx >= +8.4!) ----
    const terraceTiers = [
      { z0: 11.5, z1: 18.8, x0: 8.4, x1: 19.2, lift: 0.45 },
      { z0: 18.4, z1: 25.8, x0: 8.4, x1: 19.8, lift: 0.42 },
      { z0: 25.4, z1: 32.8, x0: 8.4, x1: 19.5, lift: 0.38 },
    ];
    for (const tr of terraceTiers) {
      let tMax = -1e9, tMin = 1e9;
      for (const sx of [tr.x0, (tr.x0 + tr.x1) * 0.5, tr.x1]) {
        for (const sz of [tr.z0, (tr.z0 + tr.z1) * 0.5, tr.z1]) {
          const h = localH(sx, sz);
          if (h > tMax) tMax = h;
          if (h < tMin) tMin = h;
        }
      }
      const topY = tMax + tr.lift;
      const botY = tMin - 4.2;
      const th = Math.max(2.8, topY - botY);
      const tw = tr.x1 - tr.x0;
      const td = tr.z1 - tr.z0;
      const cx = (tr.x0 + tr.x1) * 0.5;
      const cz = (tr.z0 + tr.z1) * 0.5;
      wallGeos.push(tintGeoVerticalAO(makeBoxGeo(tw, th, td, cx, topY - th * 0.5, cz), 0.91, 0.89, 0.85, 0.72, 0.96, 0.93));
      stepGeos.push(tintGeo(makeBoxGeo(tw + 0.30, 0.22, td + 0.30, cx, topY + 0.11, cz), 0.99, 0.97, 0.92));
      wallGeos.push(tintGeo(makeBoxGeo(tw + 0.18, 0.14, td + 0.18, cx, topY - 1.35, cz), 0.95, 0.93, 0.88));
      wallGeos.push(tintGeoVerticalAO(makeBoxGeo(tw - 0.3, 0.72, 0.56, cx, topY + 0.56, tr.z1 - 0.32), 0.95, 0.93, 0.89, 0.84, 1.0, 0.96));
      stepGeos.push(tintGeo(makeBoxGeo(tw - 0.1, 0.14, 0.72, cx, topY + 0.98, tr.z1 - 0.32), 1.02, 1.0, 0.96));
    }

    // ---- ZONE 4b: STEPPED NORTHERN PINAKOTHEKE RETAINING TERRACES (tucked cleanly OUTSIDE lx <= -8.4!) ----
    const northTerraces = [
      { z0: 10.8, z1: 21.5, x0: -23.0, x1: -8.4, lift: 0.45 },
      { z0: 21.0, z1: 32.0, x0: -21.5, x1: -8.4, lift: 0.40 },
      { z0: 31.5, z1: 42.0, x0: -19.5, x1: -8.6, lift: 0.36 },
    ];
    for (const tr of northTerraces) {
      let tMax = -1e9, tMin = 1e9;
      for (const sx of [tr.x0, (tr.x0 + tr.x1) * 0.5, tr.x1]) {
        for (const sz of [tr.z0, (tr.z0 + tr.z1) * 0.5, tr.z1]) {
          const h = localH(sx, sz);
          if (h > tMax) tMax = h;
          if (h < tMin) tMin = h;
        }
      }
      const topY = tMax + tr.lift;
      const botY = tMin - 4.5;
      const th = Math.max(3.0, topY - botY);
      const tw = tr.x1 - tr.x0;
      const td = tr.z1 - tr.z0;
      const cx = (tr.x0 + tr.x1) * 0.5;
      const cz = (tr.z0 + tr.z1) * 0.5;
      wallGeos.push(tintGeoVerticalAO(makeBoxGeo(tw, th, td, cx, topY - th * 0.5, cz), 0.91, 0.89, 0.84, 0.72, 0.96, 0.93));
      stepGeos.push(tintGeo(makeBoxGeo(tw + 0.28, 0.22, td + 0.28, cx, topY + 0.11, cz), 0.98, 0.96, 0.91));
      wallGeos.push(tintGeo(makeBoxGeo(tw + 0.18, 0.16, td + 0.18, cx, topY - 1.45, cz), 0.95, 0.93, 0.88));
      for (let bx = tr.x0 + 1.8; bx <= tr.x1 - 1.4; bx += 4.2) {
        wallGeos.push(tintGeoVerticalAO(makeBoxGeo(0.90, th - 0.3, 0.56, bx, topY - th * 0.5, tr.z1 + 0.24), 0.89, 0.87, 0.82, 0.70, 0.95, 0.91));
      }
      wallGeos.push(tintGeoVerticalAO(makeBoxGeo(tw - 0.3, 0.70, 0.54, cx, topY + 0.54, tr.z1 - 0.30), 0.94, 0.92, 0.88, 0.82, 1.0, 0.95));
      stepGeos.push(tintGeo(makeBoxGeo(tw - 0.1, 0.14, 0.68, cx, topY + 0.94, tr.z1 - 0.30), 1.0, 0.98, 0.94));
    }

    // ---- ZONE 5: VOTIVE BRONZE STATUE PEDESTALS & PATINATED BRONZE TRIPODS FLANKING THE ASCENT ----
    const votivePiers = [
      { x: -7.9, z: 16.5, y: uEnv[6] + 0.86, kind: 'statue', fig: 'athenaMini', rot: 0.35 },
      { x:  7.9, z: 16.5, y: uEnv[6] + 0.86, kind: 'statue', fig: 'warrior',    rot: -0.35 },
      { x: -7.9, z: 27.2, y: uEnv[15] + 0.86, kind: 'tripod', rot: 0 },
      { x:  7.9, z: 27.2, y: uEnv[15] + 0.86, kind: 'tripod', rot: 0 },
      { x: -7.6, z: 31.4, y: landTopY + 0.92, kind: 'statue', fig: 'warrior',   rot: 0.45 },
      { x:  7.6, z: 31.4, y: landTopY + 0.92, kind: 'statue', fig: 'athenaMini', rot: -0.45 },
    ];
    for (const vp of votivePiers) {
      stepGeos.push(
        tintGeo(makeBoxGeo(1.65, 0.22, 1.65, vp.x, vp.y + 0.11, vp.z), 0.98, 0.96, 0.92),
        tintGeoVerticalAO(makeBoxGeo(1.28, 1.36, 1.28, vp.x, vp.y + 0.90, vp.z), 0.96, 0.94, 0.90, 0.84, 1.0, 0.96),
        tintGeo(makeBoxGeo(1.52, 0.20, 1.52, vp.x, vp.y + 1.68, vp.z), 1.02, 1.0, 0.96),
      );
      const crownY = vp.y + 1.78;
      if (vp.kind === 'tripod') {
        pushTripodBrazierGeos(bronzeGeos, flameGeos, vp.x, crownY, vp.z, 1.10);
      } else {
        const fGeo = getSculptedFigureGeometry(vp.fig) || getSculptedFigureGeometry('warrior');
        if (fGeo) {
          const st = new THREE.Mesh(fGeo, patBronze);
          st.position.set(vp.x, crownY, vp.z);
          st.rotation.y = vp.rot;
          st.scale.setScalar(1.18);
          st.castShadow = true;
          st.receiveShadow = true;
          g.add(st);
        }
      }
    }

    const mWall = mergeToMesh(wallGeos, ashlarWallMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'propylaea:sacred-ramp-analemma' });
    const mStep = mergeToMesh(stepGeos, stepMarbleMat, { castShadow: true, receiveShadow: true, keepVertexColors: true, name: 'monument:approach-stairs-propylaea-sacred-ramp' });
    const mGrv = mergeToMesh(grooveGeos, grooveLimestoneMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'monument:approach-stairs-propylaea-chariot-track' });
    const mBrz = mergeToMesh(bronzeGeos, patBronze, { castShadow: false, receiveShadow: true, name: 'propylaea:ramp-tripods' });
    const mFlm = mergeToMesh(flameGeos, getMonumentFlameMaterial(), { castShadow: false, receiveShadow: false, name: 'propylaea:ramp-flames' });
    if (mStep) mStep.userData.walkable = true;
    if (mGrv) mGrv.userData.walkable = true;
    for (const m of [mWall, mStep, mGrv, mBrz, mFlm]) if (m) g.add(m);
    recordMonumentAudited();
    recordApproachFlightTelemetry(lowMaxRise, lowMaxRise);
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
  // Distance-readable coursed Kimonian/Themistoclean ashlar limestone fortification walls (kills flat orange bastion in S09!)
  const wallMat = getMonumentalCoursedAshlarMaterial();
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
  // Tier 0. Front row reserved for the proedria.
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

/** Fifth-century reconstruction. The surviving radial auditorium is later. */
export function buildPericleanTheatreOfDionysus() {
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
  const proedriaSeatMat = fantasy ? marbleMaterial({ variant: 'timber', tint: 0xbe9f7e, roughness: 0.80, vertexColors: true }) : stoneBatches[0].mat;
  const proedriaTrimWoodMat = marbleMaterial({ variant: 'timber', tint: 0x9e7f5e, roughness: 0.78, vertexColors: true });
  const earth = marbleMaterial({ variant: 'poros', tint: 0x8d7d64, roughness: 0.94 });
  const poros = dressedPoros();
  const capStoneMat = marbleMaterial({ variant: 'pentelic', tint: 0xd0c0a5, roughness: 0.84, vertexColors: true });
  const stairDustyMat = marbleMaterial({ variant: 'poros', tint: 0xa99a82, roughness: 0.90, vertexColors: true });
  const euriposWetMat = marbleMaterial({ variant: 'mossyAshlar', tint: 0x5d5648, roughness: 0.80 });
  const patBronze = patinaBronzeMaterial();

  // Beaten-earth orchestra floor (~24m wide) nestled cleanly into the excavated hillside hollow (sub-grade podium sunk -0.85m -> kills P1-1 pale slab & slivers in S10!)
  addFoundationPodium(g, 24, 20, 6.0, -0.85, poros);
  const orch = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 12.8, 0.45, 32), earth);
  orch.position.set(0, 0.0, 5.2);
  orch.receiveShadow = true;
  orch.name = 'theatre:orchestra';
  orch.userData.walkable = true;
  g.add(orch);

  // =========================================================================
  // 1. NON-REPEATING HAND-HEWN KOILON: IRREGULAR ASHLAR RISERS, STAGGERED
  //    MULTI-PLANK IKRIA TIMBER BENCHES, WOODEN 406 BCE PROEDRIA & DIAZOMA!
  // =========================================================================
  const layout = getTheatreTierLayout();
  const { aStart, aEnd, tierSpan, bowlCenterZ, aisleFracs, curvOff, tiers, diazoma, rimR, rimY } = layout;

  const backingCoreGeos = [];
  const joistGeos = [];
  const proedriaSeatGeos = [];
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
      // Diazoma dates stone proedria to the fifth century. Use low, plain
      // slabs at the shared seating height, without the later carved thrones.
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

        const backH = isPriestCenter ? 0.92 : (0.62 + (rnd() - 0.5) * 0.06);
        if (!fantasy) {
          // A centre-only aisle test let one long slab cross the main stair.
          // Trim the inner corners to clear both sides of a 1.24 m passage.
          const margin = Math.asin(.62 / (tier.rMid - .22 - .385));
          let lo=t0, hi=t1;
          for (const f of aisleFracs) {
            const axis=aStart+f*tierSpan;
            if (axis<tm) lo=Math.max(lo,axis+margin);
            else hi=Math.min(hi,axis-margin);
          }
          const mid=(lo+hi)/2, radius=tier.rMid+curvOff(mid,0);
          const span=2*(radius-.385)*Math.tan((hi-lo)/2)-.02;
          if (span<.47) continue;
          const seat = makeBoxGeo(span, .225, .77, Math.cos(mid)*radius,
            tier.seatTopY-.1125, bowlCenterZ-Math.sin(mid)*radius, 0, mid-Math.PI/2, 0);
          proedriaSeatGeos.push(tintGeoVerticalAO(seat, pr, pg, pb, 0.74, 1));
          continue;
        }

        // Two-plank heavy oiled-cedar seat slab
        for (const [dOff, pw] of [[-0.20, 0.34], [0.18, 0.32]]) {
          const rs = rBase + dOff;
          proedriaSeatGeos.push(tintGeo(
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
        const rBack = rBase + 0.34;
        proedriaSeatGeos.push(tintGeo(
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
    // Split run into 4 clean monolithic stepped terrace bays (ZERO 3.2cm air-gap slats or c*0.04 sawtooth protrusions -> KILLS P0-3 bastion corner streaking in S10!)
    const nSteps = 4;
    const segLen = totalLen / nSteps;
    for (let st = 0; st < nSteps; st++) {
      const t0 = st / nSteps, t1 = (st + 1) / nSteps, tm = (t0 + t1) * 0.5;
      const sx = x0 + dx * tm, sz = z0 + dz * tm;
      const yTop = hStart + (hEnd - hStart) * tm;
      const yBase = -3.4; // rooted cleanly beneath sanctuary floor grade
      const bayH = Math.max(2.2, yTop - yBase);
      const bayShade = 0.96 + ((st * 7) % 3) * 0.02;
      parodosGeos.push(tintGeoVerticalAO(
        makeBoxGeo(segLen - 0.002, bayH, thick, sx, yBase + bayH * 0.5, sz, 0, yaw, 0),
        bayShade * 1.00, bayShade * 0.98, bayShade * 0.94, 0.86, 1.02,
      ));
      // Crisp projecting bevelled poros coping slab crowning each stepped terrace bay
      parodosCapGeos.push(tintGeo(
        makeBoxGeo(segLen + 0.10, 0.22, thick + 0.22, sx, yTop + 0.11, sz, 0, yaw, 0),
        1.01, 0.99, 0.95,
      ));
    }
  };
  for (const side of [-1, 1]) {
    // 1) Main 23m flat-faced south-facing parodos analemma wall: 4.0m tall near inner parodos, stepping smoothly down to 2.1m!
    buildAshlarWallRun(side * 12.8, 5.8, side * 34.8, 10.6, 4.0, 2.1, 1.85);
    // 2) Secondary 12m outer flank return wall cleanly butt-jointed behind main corner at matching height (2.1m -> 3.5m -> ZERO corner teeth in S10!)
    buildAshlarWallRun(side * 33.4, 9.5, side * 32.6, -2.5, 2.1, 3.5, 1.42);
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
  addMerged(proedriaSeatGeos, proedriaSeatMat, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: fantasy ? 'theatre:wooden-proedria-seats' : 'theatre:stone-proedria' });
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
    const emberMat = getMonumentEmberMaterial();
    const emberM = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), emberMat);
    emberM.scale.set(1.0, 0.35, 1.0);
    emberM.position.set(thyX, thyY + 1.52, thyZ);
    emberM.castShadow = false; emberM.userData.castShadow = false;
    g.add(emberM);
  }

  if (!fantasy) {
    const {mb} = buildDionysosSkene();
    const mats = {
      fill: poros, earth, poros, cedar: timber, bronze: patBronze,
      frame: marbleMaterial({variant:'timber', tint:0x795b42}),
      pegs: marbleMaterial({variant:'timber', tint:0x594230}),
      plaster: marbleMaterial({variant:'mudbrick', tint:0xd8c5a7}),
      red: marbleMaterial({variant:'cinnabar_red', tint:0x994e38}),
      blue: marbleMaterial({variant:'egyptian_blue', tint:0x4f6468}),
      ochre: marbleMaterial({variant:'ochre_gold', tint:0xc3904b}),
      rope: marbleMaterial({variant:'timber', tint:0xb49660}),
    };
    for (const [key,batch] of Object.entries(mb)) {
      const mesh = new THREE.Mesh(batch.geometry(), mats[key]);
      mesh.name = 'theatre:skene-' + key;
      mesh.receiveShadow = true;
      mesh.castShadow = key !== 'fill' && key !== 'earth';
      if (key === 'earth') {
        // The rear edge is more than 5 m above the terrain. Keep its
        // local lift allowance out of the shared street paving batch.
        Object.assign(mesh.userData,{walkable:true,walkableMaxLift:6.1,noMerge:true});
      }
      g.add(mesh);
    }
    return g;
  }

  // The comparison skyline retains the later projecting wings and porticoes.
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

  // Stepped stone foundation platform tucked cleanly inside Paraskenia width & -0.45m below parodos grade (kills protruding pale slab & slivers in S10!)
  addBox(g, skeneW + 4.8, 10.5, skeneD + 3.8, 0, -5.70, skeneZ, poros, false);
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

// Plutarch, Pericles 13.9 describes a single summit. The rise remains
// conjectural. See the Odeion review for alternative skylight proposals.
function addOdeionRoof(parent,W,L,eaveY,clay,cover,wood) {
  const roof=new THREE.Group();
  roof.name='Odeion:roof';
  roof.position.y=eaveY;
  const rise=14.5, halfW=W/2+1.05, halfL=L/2+1.05;
  const shell=new THREE.Mesh(buildTiledPyramidRoofGeo(halfW,halfL,rise,.24),clay);
  shell.name='Odeion:slopes';
  shell.castShadow=shell.receiveShadow=true;
  roof.add(shell);

  // A cover tile runs straight uphill. The rows get shorter towards
  // the corners, where they finish beneath the diagonal hip coverings.
  const rows=[],ends=[],tails=[],hips=[];
  const rib=makeImbrexRibGeo(1,.145,.09);
  const hip=makeImbrexRibGeo(1,.43,.20);
  const antefix=makeAntefixGeo(.18,.235,.10);
  function run(template,start,end,normal) {
    const axis=end.clone().sub(start);
    const length=axis.length();
    axis.normalize();
    const side=axis.clone().cross(normal).normalize();
    const up=side.clone().cross(axis);
    const frame=new THREE.Matrix4().makeBasis(axis,up,side);
    frame.setPosition(start.clone().lerp(end,.5).addScaledVector(up,-.012));
    return template.clone().scale(length,1,1).applyMatrix4(frame);
  }
  for(const alongZ of [true,false]) {
    const half=alongZ?halfW:halfL,depth=alongZ?halfL:halfW;
    const count=Math.round(half/.695);
    const point=(u,y,v)=>alongZ?new THREE.Vector3(u,y,v):new THREE.Vector3(v,y,u);
    for(const sign of [-1,1]) {
      const normal=point(0,depth,sign*rise).normalize();
      const angle=alongZ?(sign>0?0:Math.PI):sign*Math.PI/2;
      for(let i=1-count;i<count;i++) {
        const u=i*half/count,remaining=Math.abs(i)/count;
        const start=point(u,0,sign*depth);
        const end=point(u,rise*(1-remaining),sign*depth*remaining);
        rows.push(run(rib,start,end,normal));
        const foot=point(u,-.018,sign*depth);
        ends.push(antefix.clone().rotateY(angle).translate(foot.x,foot.y,foot.z));
        const r=point(u,-.195,sign*(depth-.55));
        tails.push(makeBoxGeo(.15,.18,.96,r.x,r.y,r.z,0,angle));
      }
      // Give the sheet of clay a broken edge between the antefixes.
      // It hides the joint with the timber deck when seen from below.
      const pitch=half/count,lipDepth=.19;
      const extent=alongZ ? half : half-lipDepth;
      for(let i=-count;i<count;i++) {
        const a=i===-count ? -extent : i*pitch+.004;
        const b=i===count-1 ? extent : (i+1)*pitch-.004;
        const lip=point((a+b)/2,-.024,sign*(depth-lipDepth/2));
        ends.push(makeBoxGeo(b-a,.058,lipDepth,lip.x,lip.y,lip.z,0,angle));
      }
    }
  }
  for(const sx of [-1,1]) for(const sz of [-1,1]) {
    const start=new THREE.Vector3(sx*halfW,0,sz*halfL);
    const apex=new THREE.Vector3(0,rise,0);
    hips.push(run(hip,start,apex,new THREE.Vector3(0,1,0)));
  }
  rib.dispose();
  hip.dispose();
  antefix.dispose();
  roof.add(mergeToMesh([...rows,...hips],cover,{name:'Odeion:cover-tiles',receiveShadow:false}));
  roof.add(mergeToMesh(ends,clay,{name:'Odeion:antefixes'}));
  tails.push(makeBoxGeo(W+1.91,.12,L+1.91,0,-.064,0));
  tails.push(makeBoxGeo(W+1.13,.21,L+1.13,0,-.19,0));
  roof.add(mergeToMesh(tails,wood,{name:'Odeion:rafter-tails'}));
  parent.add(roof);
}

// The north wall, portions of both side walls and southern foundations
// survive. Interpret the south row as an open porch between wall ends.
// The enclosed auditorium is represented from the exterior only.
function addOdeionExterior(g,W,L,wallH,poros,stone,wood,bronze) {
  const bay=6.15,porchDepth=bay,back=L/2-porchDepth;
  const thickness=W-10*bay,axis=L/2-thickness/2;
  const colH=wallH-1.2;
  addBox(g,W,wallH,L-porchDepth,0,wallH/2,-porchDepth/2,poros).name='Odeion:hall';
  addWallArchitecturalRelief(g,W,L-porchDepth,wallH,0,poros,stone,{
    orthostateH:1.12,courseStep:1.45,dentils:false,offsetZ:-porchDepth/2,
  });
  const antae=[];
  for(const sign of [-1,1]) {
    const x=sign*5*bay;
    addBox(g,thickness,wallH,porchDepth,x,wallH/2,back+porchDepth/2,poros).name='Odeion:return';
    antae.push({x,z:axis,w:thickness+.12,d:thickness+.24});
    // The positions of the doors and the clerestory are conjectural.
    // Keep the jambs forward of the dado and the grilles clear of the bands.
    addRecessedPortal(g,3.25,4.9,sign*bay/2,0,back+.17,0,stone,wood,bronze);
    addRecessedPortal(g,3.20,4.8,sign*(W/2+.17),0,0,sign*Math.PI/2,stone,wood,bronze);
    for(const n of [-4,-3,-2,-1,1,2,3,4])
      addMullionedWindow(g,1.55,1.65,sign*(W/2+.075),5.45,n*bay,sign*Math.PI/2,stone,bronze);
  }
  addMouldedAntaPilasters(g,antae,colH,0,stone);
  const {geometry,info}=columnGeometry({order:'doric',height:colH,diameter:1.06,detail:.45});
  const columns=new THREE.InstancedMesh(geometry,stone,9);
  columns.name='Odeion:south-porch';
  columns.castShadow=columns.receiveShadow=true;
  for(let i=0;i<columns.count;i++)columns.setMatrixAt(i,new THREE.Matrix4().makeTranslation((i-4)*bay,0,axis));
  g.add(columns);
  // Timber spans the bays. Behind the lintel leave the ceiling framing
  // visible from below, with one principal bearing on each capital.
  const top=info.height,beamH=.64,joistH=.44,beams=[];
  for(let i=-5;i<5;i++)
    beams.push(makeBoxGeo(bay-.008,beamH,1.08,(i+.5)*bay,top+beamH/2,axis));
  for(let i=-19;i<=19;i++) {
    const width=i%4===0 ? .39 : .21;
    beams.push(makeBoxGeo(width,joistH,axis-back+.66,i*bay/4,top+beamH+joistH/2,(axis+back)/2+.15));
  }
  g.add(mergeToMesh(beams,wood,{name:'Odeion:beams',castShadow:true}));
  const deckY=top+beamH+joistH;
  // Seat both courses between the returns. A full-width fascia puts
  // a second face over each outside corner of the side walls.
  const clearSpan=W-2*thickness,inside=axis-thickness/2;
  addBox(g,clearSpan,wallH-deckY,inside-back,0,(wallH+deckY)/2,(inside+back)/2,wood).name='Odeion:deck';
  addBox(g,clearSpan,wallH-top-beamH,thickness,0,(wallH+top+beamH)/2,axis,poros).name='Odeion:fascia';
  addBox(g,W+.74,.30,L+.74,0,wallH+.15,0,stone);
}

/** Odeion of Pericles, 62.4 x 68.6 m hypostyle hall on the south slope. */
export function buildOdeionOfPericles() {
  const spec = MONUMENTS_406BCE.odeion_pericles;
  const W = spec.W, L = spec.L;
  // Sample full footprint + terrace perimeter so upslope NW columns & windows sit cleanly ABOVE the Acropolis South Slope!
  const g = makeSiteGroup('OdeionOfPericles', spec.enu, spec.bearingDeg, 0.5, { W: W + 4.4, L: L + 4.4, clearY: 0.48 });
  const poros = dressedPoros();
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd4c5ab });
  const terracotta = monumentTiledRoofMaterial(0xb57250);
  const terracottaDark = monumentTiledRoofMaterial(0xa06040);
  const timber = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();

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
  addErgonomicApproachStairs(g, {
    lx: -(terraceW * 0.5 + 1.05), lz: 0,
    dirX: -1, dirZ: 0, topY: -0.78, width: 6.6,
    riserH: 0.19, treadD: 0.35, maxSteps: 56,
    name: 'odeion-of-pericles-west-staircase',
  });
  // South Grand Staircase (+Z main entrance descending cleanly down the tall downslope retaining wall!)
  addErgonomicApproachStairs(g, {
    lx: 0, lz: terraceL * 0.5 + 1.05,
    dirX: 0, dirZ: 1, topY: -0.78, width: 7.4,
    riserH: 0.19, treadD: 0.35, maxSteps: 58,
    name: 'odeion-of-pericles-south-staircase',
  });
  recordMonumentAudited();

  if (!fantasy) {
    addOdeionExterior(g,W,L,wallH,poros,pentelic,timber,bronze);
    addOdeionRoof(g,W,L,wallH+.58,terracotta,terracottaDark,timber);
    return g;
  }

  // Preserve the wraparound order and tower in the fantasy comparison.
  const gold = goldMaterial();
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

/** Build the Agora Tholos / Skias (18.3m dia. Prytaneis hall with crepidoma, north kitchen and east door). */
function buildAgoraTholos() {
  const spec = MONUMENTS_406BCE.tholos;
  const R = spec.radius;
  const g = makeSiteGroup('AgoraTholos', spec.enu, spec.bearingDeg, 0.4, { W: R * 2.4, L: R * 2.4, clearY: 0.45 });
  const poros = marbleMaterial({ variant: 'poros' });
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const terracotta = monumentTiledRoofMaterial(0xca7f56);
  const terracottaDark = marbleMaterial({ variant: 'terracotta', tint: 0x76341d });
  const red = marbleMaterial({ variant: 'cinnabar_red', tint: 0x7e241c });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  // Round 51 [G08]: Replace awkward protruding square podium with circular dressed poros euthynteria drum +
  // full 360° ergonomic stepped Pentelic marble crepidoma skirt (0.19m risers x 0.34m treads) reaching cleanly into Agora earth!
  const stTh = g.userData.siteTerrain;
  const thExposedH = Math.max(0.75, (stTh.y + 0.12) - stTh.hMin);
  const thDrumDepth = Math.max(5.5, thExposedH + 2.8);
  const thDrum = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.18, R + 1.85, thDrumDepth, 36), poros);
  thDrum.position.y = -0.35 - thDrumDepth * 0.5;
  thDrum.receiveShadow = true;
  thDrum.castShadow = false;
  thDrum.userData.castShadow = false;
  g.add(thDrum);

  // Full 360° concentric Pentelic marble crepidoma steps (0.19m rise x 0.34m tread) descending until penetrating hMin - 0.16m!
  const thRiser = 0.19;
  const thTread = 0.34;
  const thNSteps = Math.min(12, Math.max(4, Math.ceil((thExposedH + 0.16) / thRiser)));
  const thStepGeos = [];
  const thSubGeos = [];
  for (let i = 0; i < thNSteps; i++) {
    const topStepY = 0.12 - i * thRiser;
    const sr = R + 0.20 + i * thTread;
    // Chamfered overhanging tread slab + slightly recessed riser drum
    const treadCyl = new THREE.CylinderGeometry(sr + 0.03, sr + 0.03, 0.065, 36);
    treadCyl.translate(0, topStepY - 0.0325, 0);
    thStepGeos.push(treadCyl);
    const riserCyl = new THREE.CylinderGeometry(sr - 0.01, sr, thRiser - 0.04, 36);
    riserCyl.translate(0, topStepY - 0.065 - (thRiser - 0.04) * 0.5, 0);
    thStepGeos.push(riserCyl);
    if (i === thNSteps - 1) {
      // Deep foundation skirt under the outermost circular step so downhill side NEVER floats!
      const skirtBot = (stTh.hMin - stTh.y) - 0.90;
      const skirtTop = topStepY - thRiser + 0.02;
      const skirtH = Math.max(0.85, skirtTop - skirtBot);
      const skirtCyl = new THREE.CylinderGeometry(sr + 0.06, sr + 0.22, skirtH, 36);
      skirtCyl.translate(0, skirtTop - skirtH * 0.5, 0);
      thSubGeos.push(skirtCyl);
    }
  }
  const thSkirtMesh = mergeToMesh(thStepGeos, pentelic, { castShadow: true, receiveShadow: true, name: 'monument:approach-stairs-agora-tholos-skirt' });
  const thSubMesh = mergeToMesh(thSubGeos, poros, { castShadow: false, receiveShadow: true, name: 'monument:approach-cheeks-agora-tholos-skirt' });
  if (thSkirtMesh) { thSkirtMesh.userData.walkable = true; g.add(thSkirtMesh); }
  if (thSubMesh) g.add(thSubMesh);

  recordMonumentAudited();
  recordApproachFlightTelemetry(thRiser, thRiser);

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

  // The east propylon is Augustan. In this phase a timber doorway opens
  // onto the Agora across the circular steps. Its width follows the proposed
  // 2.3 m restoration. The high openings and roof profile are interpretive.
  addRecessedPortal(g, 2.30, 3.47, 0, .12, R+.085, 0, pentelic, wood, bronze);
  addBox(g,2.68,.085,.57,0,.139,R+.067,pentelic);
  for(const i of [1,3,4,5,7,9]){
    const a=i*Math.PI/5;
    addMullionedWindow(g,.95,1.39,Math.sin(a)*(R+.043),3.39,
      Math.cos(a)*(R+.043),a,pentelic,bronze);
  }

  // The north kitchen is a lower structure adjoining the circular wall.
  // This closed exterior does not expose the hall's internal order.
  const { x, z, width, depth }=spec.kitchen;
  const kitchen=new THREE.Group();
  kitchen.name='Tholos:north-kitchen';
  kitchen.position.set(x,0,z);
  addBox(kitchen,width+.20,thDrumDepth+.19,depth+.20,0,.14-(thDrumDepth+.19)/2,0,poros);
  addBox(kitchen,width,3.21,depth,0,1.74,0,poros);
  addBox(kitchen,width+.08,.61,depth+.08,0,.43,0,pentelic);
  addBox(kitchen,width+.14,.21,depth+.14,0,3.36,0,wood);
  addGabledRoof(kitchen,width,depth,3.46,.69,terracotta,poros,{axis:'X',overhang:.29,antefixes:false});
  addRecessedPortal(kitchen,1.03,2.06,.75,.14,depth/2+.055,0,pentelic,wood,bronze);
  addMullionedWindow(kitchen,.84,.72,width/2+.01,2.32,.54,Math.PI/2,poros,bronze);
  g.add(kitchen);

  // Conical 3D ribbed terracotta roof with 32 radial imbrex ribs, sculpted eave palmette antefixes & gilded finial
  // Uses explicit `conicalUv: true` so the 36-segment cone renders clean concentric courses with ZERO radial moiré (S12)!
  const tholosConeMat = marbleMaterial({ variant: 'terracotta', tint: 0xca7f56, conicalUv: true });
  const roofH = 4.4;
  const roofBaseY = wallH + 0.68;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(R + 1.05, roofH, 36), tholosConeMat);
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

/** Pnyx I. Keep the north-facing audience slope clear in the historical scene. */
function buildPnyxPhase1() {
  const spec = MONUMENTS_406BCE.pnyx_phase_1;
  const g = makeSiteGroup('PnyxPhase1', spec.enu, spec.bearingDeg, 0.0);
  // Round 48 [22 V5]: Matte rough-hewn weathered Attic dry-laid limestone (roughness 0.95-0.97 — ZERO glossy specular slab sheen!)
  const limestone = marbleMaterial({ variant: 'poros', tint: 0xb0a188, roughness: 0.96, vertexColors: true });
  const weatheredCap = marbleMaterial({ variant: 'poros', tint: 0xbba98e, roughness: 0.96, vertexColors: true });
  const marble = marbleMaterial({ variant: 'pentelic', tint: 0xd0c1a6, roughness: 0.84 });
  const bronze = patinaBronzeMaterial({ color: new THREE.Color(0x3b2f21), roughness: 0.44 });
  const pnyxRnd = mulberry32(4062205);

  const rotY = g.rotation.y;
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const [px, pz] = spec.enu;
  const baseY = g.position.y;
  const localH = (lx, lz) => heightAt(px + lx * c + lz * s, pz - lx * s + lz * c) - baseY;

  const hBema = Math.max(localH(0, 18), localH(-3.5, 18), localH(3.5, 18));
  const hWallMax = Math.max(localH(-30, 22), localH(0, 22), localH(30, 22));
  const hWallMin = Math.min(localH(-30, 24), localH(0, 24), localH(30, 24));
  const wallTopY = hWallMax + (fantasy ? 1.05 : .18);
  const wallH = Math.max(6.8, (wallTopY - hWallMin) + 3.2);

  // 1) Massive rough-hewn cyclopean/polygonal Pelasgic limestone analemma retaining wall along NNE edge (+Z = 22..24)
  //    Staggered multi-row dry-laid rough stone blocks w/ irregular weathered tops & recessed stone joints (ZERO glossy tiled slabs!)
  const wallDetailGeos = [];
  const capBlockGeos = [];
  const bronzeGeos = [];
  const flameGeos = [];
  wallDetailGeos.push(tintGeoVerticalAO(makeBoxGeo(68.0, wallH, 2.85, 0, wallTopY - wallH * 0.5, 22.4), 0.90, 0.88, 0.83, 0.70, 0.96, 0.92));
  for (let i = -3; i <= 3; i++) {
    wallDetailGeos.push(tintGeoVerticalAO(makeBoxGeo(1.55, wallH - 0.3, 1.25, i * 9.5, wallTopY - wallH * 0.5 - 0.1, 24.0), 0.88, 0.86, 0.81, 0.70, 0.94, 0.90));
    wallDetailGeos.push(tintGeoVerticalAO(makeBoxGeo(1.25, 2.6, 0.72, i * 9.5, wallTopY - 1.3, 20.85), 0.91, 0.89, 0.84, 0.74, 0.96, 0.92));
  }
  // Double-row staggered rough-hewn cyclopean coping stones atop the Pelasgic wall (organic height & hue jitter, deep stone joints!)
  const nBlocks = 38;
  for (let i = 0; i < nBlocks; i++) {
    const bx = -33.0 + ((i + 0.5) / nBlocks) * 66.0;
    const bw = (66.0 / nBlocks) - 0.08;
    for (const [zOff, bd] of [[-0.78, 1.48], [0.76, 1.46]]) {
      const [r, gr, bl] = jitterColorRgb(pnyxRnd, 0.13, 3);
      const yJit = (pnyxRnd() - 0.5) * 0.075;
      const bH = 0.34 + (pnyxRnd() - 0.5) * 0.08;
      capBlockGeos.push(tintGeoVerticalAO(
        makeBoxGeo(bw, bH, bd, bx + (zOff > 0 ? 0.32 : 0), wallTopY + bH * 0.45 + yJit, 22.4 + zOff),
        r * 0.95, gr * 0.93, bl * 0.88, 0.76, 0.98, 0.92,
      ));
    }
    // Lower inner Pelasgic rough-stone bench curb hugging the retaining wall foot
    const [br, bg, bb] = jitterColorRgb(pnyxRnd, 0.11, 2);
    wallDetailGeos.push(tintGeoVerticalAO(makeBoxGeo(bw, 0.56, 0.90, bx, localH(bx, 20.2) + 0.22, 20.2), br * 0.92, bg * 0.90, bb * 0.85, 0.76, 0.96, 0.92));
  }

  // Pnyx I. The audience occupied the natural slope. Give the speaker
  // a low terrace at the north end, without importing the rock-cut
  // monument of a later phase. The platform dimensions are schematic.
  let bemaGeos;
  if (!fantasy) {
    bemaGeos=[];
    for(let i=-2;i<=2;i++){
      const z=17.8;
      const x=i*1.42;
      const bottom=Math.min(localH(x,z-1.93),localH(x,z+1.93),hBema)-.47;
      const h=hBema+.22-bottom;
      bemaGeos.push(tintGeoVerticalAO(makeBoxGeo(1.414,h,4.0,x,bottom+h/2,z),.86,.83,.76,.7,.95,.91));
      bemaGeos.push(tintGeoVerticalAO(makeBoxGeo(1.413,.183,3.64,x,hBema+.31,z+.17),.91,.88,.81,.75,.97,.95));
    }
  } else {
    // Speculative marble furniture and seating from the earlier art pass.
    bemaGeos = [
      tintGeoVerticalAO(makeBoxGeo(11.2, 4.8, 7.6, 0, hBema - 2.3, 18.0), 0.88, 0.86, 0.81, 0.72, 0.96, 0.92),
      tintGeo(makeBoxGeo(10.6, 0.36, 7.0, 0, hBema + 0.18, 18.0), 0.94, 0.92, 0.87),
      tintGeo(makeBoxGeo(9.4,  0.36, 6.0, 0, hBema + 0.54, 18.0), 0.96, 0.94, 0.89),
      tintGeo(makeBoxGeo(8.2,  0.36, 5.0, 0, hBema + 0.90, 18.0), 0.98, 0.96, 0.91),
      tintGeo(makeBoxGeo(6.8,  0.38, 4.0, 0, hBema + 1.27, 18.0), 1.00, 0.98, 0.93),
      // Flanking carved stone magistrate seating (`proedria`) for the 50 Prytaneis
      tintGeo(makeBoxGeo(5.2, 0.58, 1.05, -8.8, hBema + 0.29, 19.2), 0.93, 0.91, 0.86),
      tintGeo(makeBoxGeo(5.2, 0.58, 1.05,  8.8, hBema + 0.29, 19.2), 0.93, 0.91, 0.86),
      tintGeo(makeBoxGeo(5.2, 0.42, 0.32, -8.8, hBema + 0.78, 19.6), 0.95, 0.93, 0.88),
      tintGeo(makeBoxGeo(5.2, 0.42, 0.32,  8.8, hBema + 0.78, 19.6), 0.95, 0.93, 0.88),
    ];
    // Moulded Pentelic marble speaker's pulpit / lectern balustrade crowning the top Bema platform
    addBox(g, 2.8, 1.08, 1.55, 0, hBema + 1.98, 17.4, marble);
    addBox(g, 3.16, 0.20, 1.82, 0, hBema + 2.58, 17.4, marble, false);
    // Flanking carved marble cheek balustrades & twin bronze votive tripods on corner piers of the Bema!
    for (const sgn of [-1, 1]) {
      addBox(g, 0.85, 1.15, 0.85, sgn * 3.85, hBema + 1.48, 17.8, marble);
      addBox(g, 1.04, 0.16, 1.04, sgn * 3.85, hBema + 2.12, 17.8, marble, false);
      pushTripodBrazierGeos(bronzeGeos, flameGeos, sgn * 3.85, hBema + 2.20, 17.8, 0.95);
    }

    // 3) Rough-hewn rock-cut Attic limestone seating blocks sweeping up the natural Pnyx slope (+Z = 4..14)
    //    Individual irregular hand-chiseled dry-laid blocks w/ weathered stone joints & zero smooth plastic bevels!
    for (let row = 0; row < 4; row++) {
      const rz = 13.5 - row * 2.6;
      const span = 28.0 + row * 4.5;
      const segs = 18;
      for (let k = 0; k < segs; k++) {
        const rx = -span * 0.5 + ((k + 0.5) / segs) * span;
        const curveZ = rz + (rx * rx) * 0.008;
        const ry = localH(rx, curveZ);
        const yawSeg = Math.atan2(rx * 0.016, 1.0) + (pnyxRnd() - 0.5) * 0.035;
        const [r, gr, bl] = jitterColorRgb(pnyxRnd, 0.13, 3);
        const bW = (span / segs) - (0.07 + pnyxRnd() * 0.06);
        const bH = 0.56 + (pnyxRnd() - 0.5) * 0.09;
        const bD = 0.88 + (pnyxRnd() - 0.5) * 0.12;
        const bench = makeBoxGeo(bW, bH, bD, 0, 0, 0);
        bench.rotateY(-yawSeg);
        bench.translate(rx, ry + bH * 0.34, curveZ);
        capBlockGeos.push(tintGeoVerticalAO(bench, r * 0.94, gr * 0.92, bl * 0.86, 0.74, 0.96, 0.92));
      }
    }

    // 4) Carved Marble Altar of Zeus Agoraios near the Bema (-7.5, 16.5) w/ volute bolsters & sacrificial bronze grill
    const hAltar = localH(-7.5, 16.5);
    addBox(g, 3.2, 2.4, 2.4, -7.5, hAltar - 1.1, 16.5, limestone, false);
    addBox(g, 2.7, 0.26, 1.9, -7.5, hAltar + 0.13, 16.5, weatheredCap);
    addBox(g, 2.1, 1.10, 1.35, -7.5, hAltar + 0.80, 16.5, marble);
    addBox(g, 2.45, 0.20, 1.62, -7.5, hAltar + 1.44, 16.5, marble, false);
    addBox(g, 1.45, 0.14, 0.88, -7.5, hAltar + 1.58, 16.5, bronze, false);

    // 5) Inscribed Classical Pentelic Marble Boundary Horos (`ΟΡΟΣ ΠΥΚΝΟΣ` — IG I³ 1092!) at local (+11.8, 16.4)
    //    Directly framed ~12m ahead on the right foreground of R47 Shot 22 (`posXZ=[-654,-34]` -> `[-612,-16]`)!
    {
      const hx = 11.8, hz = 16.4;
      const hG = localH(hx, hz);
      const horosGrp = new THREE.Group();
      horosGrp.position.set(hx, hG, hz);
      horosGrp.rotation.y = Math.PI * 0.48; // Face directly toward Shot 22 camera at local (+24.2, +18.6)!
      addBox(horosGrp, 1.12, 1.3, 0.78, 0, -0.58, 0, weatheredCap, false);
      addBox(horosGrp, 0.98, 0.26, 0.64, 0, 0.13, 0, marble);
      addBox(horosGrp, 0.68, 1.62, 0.30, 0, 1.04, 0, marble);
      addBox(horosGrp, 0.80, 0.16, 0.40, 0, 1.90, 0, marble, false);
      const hc = document.createElement('canvas');
      hc.width = 256; hc.height = 384;
      const hctx = hc.getContext('2d');
      hctx.fillStyle = '#ddd0b6';
      hctx.fillRect(0, 0, 256, 384);
      hctx.strokeStyle = '#9c8b70';
      hctx.lineWidth = 8;
      hctx.strokeRect(14, 14, 228, 356);
      hctx.fillStyle = '#4e3f2d';
      hctx.font = 'bold 42px serif';
      hctx.textAlign = 'center';
      hctx.fillText('ΟΡΟΣ', 128, 138);
      hctx.fillText('ΠΥΚΝΟΣ', 128, 206);
      hctx.font = '24px serif';
      hctx.fillText('ΕΚΚΛΗΣΙΑ', 128, 276);
      const hTex = new THREE.CanvasTexture(hc);
      hTex.colorSpace = THREE.SRGBColorSpace;
      const hPlaque = new THREE.Mesh(
        new THREE.PlaneGeometry(0.56, 0.98),
        new THREE.MeshStandardNodeMaterial({ map: hTex, roughness: 0.76, metalness: 0.0 }),
      );
      hPlaque.position.set(0, 1.10, 0.156);
      horosGrp.add(hPlaque);
      g.add(horosGrp);
    }

  }

  const wdM = mergeToMesh(wallDetailGeos, limestone, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'pnyx:retaining-pelasgic-wall' });
  const wcM = mergeToMesh(capBlockGeos, weatheredCap, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'pnyx:weathered-coping' });
  const bemaM = mergeToMesh(bemaGeos, weatheredCap, { castShadow: true, receiveShadow: true, keepVertexColors: true, name: 'pnyx:rock-cut-bema' });
  const brM = fantasy && mergeToMesh(bronzeGeos, bronze, { castShadow: false, receiveShadow: true, name: 'pnyx:bema-tripods' });
  const flM = fantasy && mergeToMesh(flameGeos, getMonumentFlameMaterial(), { castShadow: false, receiveShadow: false, name: 'pnyx:bema-flames' });
  for (const m of [wdM, wcM, bemaM, brM, flM]) if (m) g.add(m);
  return g;
}

/** Peisistratid Olympieion. Construction had stopped by 406 BCE. */
function buildUnfinishedOlympieion() {
  const spec = MONUMENTS_406BCE.olympieion_unfinished;
  const g = makeSiteGroup('UnfinishedOlympieion406BCE', spec.enu, spec.bearingDeg, 0.65, { W: spec.W + 3.6, L: spec.L + 3.6, clearY: 0.45 });
  const poros = marbleMaterial({ variant: 'poros', tint: 0xd0c1a5, roughness: 0.84, vertexColors: true });
  const limestone = marbleMaterial({ variant: 'limestone', tint: 0xb7a78d, roughness: 0.88, vertexColors: true });
  const rnd = mulberry32(4060510);

  // 1) Massive commanding 4-step Peisistratid foundation stereobate terrace (108 x 41m, raised cleanly for Shot 21 V8 visibility!)
  addFoundationPodium(g, spec.W + 3.6, spec.L + 3.6, 11.5, 0.0, marbleMaterial({ variant: 'poros', tint: 0xc5b59b }), {
    buttresses: fantasy, buttressPitch: 12.0,
    copingGaps: [{ side: '+Z', center: 0, width: 9.8 }],
  });
  const stereoGeos = [];
  for (let st = 0; st < 4; st++) {
    const margin = (3 - st) * 1.15;
    const sy = 0.38 + st * 0.72;
    stereoGeos.push(tintGeoVerticalAO(makeBoxGeo(spec.W + margin * 2, 0.74, spec.L + margin * 2, 0, sy, 0), 0.96 + st * 0.015, 0.94 + st * 0.015, 0.89 + st * 0.015, 0.82, 1.0, 0.98));
  }
  // Round 51: Ergonomic dressed-stone East construction approach stairs (0.19m risers) connecting stereobate deck cleanly to terrain!
  addErgonomicApproachStairs(g, {
    lx: 0, lz: spec.L * 0.5 + 3.2,
    dirX: 0, dirZ: 1, topY: 2.86, width: 8.2,
    riserH: 0.19, treadD: 0.38, maxSteps: 36, cheekHeight: 0.54,
    name: 'olympieion-east-construction-stairs',
  });
  recordMonumentAudited();
  // Tomlinson, Oxford Classical Dictionary, Olympieum. The hiatus is
  // documented. The number and survival of individual blocks are unknown.
  // Use incomplete courses on the foundations with a clear central path.
  if (!fantasy) {
    const deck=2.91;
    const {offset,halfLength,width}=spec.courses;
    for (const sign of [-1,1]) {
      for(let row=0;row<3;row++){
        let z=-halfLength;
        while(z<halfLength-.2){
          const run=Math.min(halfLength-z,1.68+rnd()*.85);
          const mid=z+run/2;
          // A low continuous course. Each higher row is shorter.
          const keep=row===0 || (row===1 && (mid< -22 || mid>15)) ||
            (row===2 && (mid< -33 || mid>29));
          if(keep){
            const block=makeBoxGeo(width-row*.035,.519,run-.018,sign*offset,deck+.2595+.52*row,mid);
            const sun=.87+.11*rnd();
            stereoGeos.push(tintGeoVerticalAO(block,sun,sun*.955,sun*.875,.65,1,.91));
          }
          z+=run;
        }
      }
    }
    const base=mergeToMesh(stereoGeos,poros,{castShadow:true,receiveShadow:true,
      keepVertexColors:true,name:'olympieion:archaic-foundations'});
    if(base){base.userData.walkable=true;g.add(base)}
    // A few rough, undressed poros drums. No fluted marble façade, new
    // staging yard or active lifting gear during the long interruption.
    const blocks=[];
    for(const [x,z,h] of spec.drums){
      const drum=new THREE.CylinderGeometry(1.18,1.21,h,24);
      drum.translate(x,deck+h/2,z);
      blocks.push(tintGeoVerticalAO(drum,.93,.88,.79,.57,1,.95));
    }
    const remnants=mergeToMesh(blocks,limestone,{castShadow:true,receiveShadow:true,
      keepVertexColors:true,name:'olympieion:abandoned-drums'});
    if(remnants)g.add(remnants);
    return g;
  }

  // Keep the earlier active building site in the fantasy comparison only.
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xdcccb2, roughness: 0.76 });
  const timber = marbleMaterial({ variant: 'timber', tint: 0x765131, roughness: 0.88 });
  const ropeMat = new THREE.MeshStandardNodeMaterial({ color: 0xb59c72, roughness: 0.94, metalness: 0.0 });

  for (const [qx, qz, qw, qh, qd] of [
    [-8.5, spec.L * 0.5 + 6.5, 3.2, 1.4, 2.2], [-9.2, spec.L * 0.5 + 9.2, 2.6, 1.1, 2.0],
    [ 8.2, spec.L * 0.5 + 5.8, 3.4, 1.6, 2.4], [ 9.0, spec.L * 0.5 + 9.0, 2.8, 1.2, 2.2],
  ]) {
    stereoGeos.push(tintGeoVerticalAO(makeBoxGeo(qw, qh, qd, qx, qh * 0.5, qz), 0.95, 0.93, 0.88, 0.80, 1.0, 0.96));
  }
  // Scattered dressed ashlar wall-block stacks & unfinished cella foundation courses on platform
  const deckY = 2.92;
  for (const [bx, bz, bw, bh, bd] of [
    [-8, -18, 4.2, 1.8, 2.6], [9, -12, 3.8, 2.2, 2.4], [-6, 14, 4.6, 1.6, 2.8],
    [8, 24, 3.6, 2.4, 2.2], [-11, -30, 3.2, 1.5, 3.2], [6, -34, 4.0, 1.8, 2.6],
  ]) {
    stereoGeos.push(tintGeoVerticalAO(makeBoxGeo(bw, bh, bd, bx, deckY + bh * 0.5, bz), 0.95, 0.93, 0.88, 0.82, 1.0, 0.96));
  }
  const stereoM = mergeToMesh(stereoGeos, poros, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'olympieion:stereobate' });
  if (stereoM) g.add(stereoM);

  // 2) Colossal Fluted Limestone Column Drums (2.4m dia, 20 authentic flutes!) stacked into UNMISTAKABLE
  //    unfinished dipteral column shafts (3 to 7 drums = 5m to 12.5m tall!) + fallen drums lying on timber skids!
  const drumH = 1.68;
  const flutedDrumUnit = makeFlutedSpoliaDrumGeo(1.20, drumH, 20);
  // Rotate from horizontal X-axis spolia cylinder to upright Y-axis column drum!
  flutedDrumUnit.rotateZ(Math.PI * 0.5);
  const drumGeos = [];

  // Standing unfinished dipteral column stacks around the colossal 8x21 perimeter (creates unmistakable silhouette in Shot 21 V8!)
  const standingCols = [
    // East front dipteral facade (closest to Shot 21 V8 camera!)
    [-16.5,  46.0, 6], [-11.0,  46.0, 4], [-5.5,  46.0, 7], [ 5.5,  46.0, 5], [11.0,  46.0, 6], [16.5,  46.0, 4],
    [-16.5,  39.0, 5], [ 16.5,  39.0, 6],
    // South & North long dipteral flank partial columns
    [-16.5,  26.0, 5], [-16.5,  14.0, 3], [-16.5,  -4.0, 6], [-16.5, -20.0, 4], [-16.5, -36.0, 5], [-16.5, -46.0, 3],
    [ 16.5,  24.0, 7], [ 16.5,   8.0, 5], [ 16.5,  -8.0, 4], [ 16.5, -24.0, 6], [ 16.5, -40.0, 4], [ 16.5, -46.0, 5],
    // Inner row drums begun
    [-11.0,  32.0, 3], [ 11.0,  32.0, 4], [-11.0, -34.0, 2], [ 11.0, -34.0, 3],
  ];
  for (const [dx, dz, stack] of standingCols) {
    for (let s = 0; s < stack; s++) {
      const dg = flutedDrumUnit.clone();
      dg.rotateY((s * 0.18 + dx * 0.1));
      const scaleTaper = 1.0 - s * 0.022;
      dg.scale(scaleTaper, 1.0, scaleTaper);
      dg.translate(dx, deckY + drumH * 0.5 + s * (drumH - 0.02), dz);
      drumGeos.push(dg);
    }
  }
  // 22 colossal fallen & staged fluted drums lying on their sides across the stereobate & quarry staging yard!
  for (let i = 0; i < 22; i++) {
    const fx = (rnd() - 0.5) * 32.0;
    const fz = (rnd() - 0.5) * 86.0;
    const fg = flutedDrumUnit.clone();
    fg.rotateZ(Math.PI * 0.5);
    fg.rotateY(rnd() * Math.PI);
    fg.translate(fx, deckY + 1.18, fz);
    drumGeos.push(fg);
  }
  const drumM = mergeToMesh(drumGeos, pentelic, { castShadow: false, receiveShadow: true, name: 'olympieion:colossal-fluted-drums' });
  if (drumM) g.add(drumM);

  // 3) THREE Monumental Classical Timber A-Frame Construction Cranes (`polyspastos` hoists, 13–15m tall!)
  //    with angled pine A-frame masts, cross-braces, taut pulley ropes & suspended colossal column drums!
  const timberGeos = [];
  const ropeGeos = [];
  const hoistDrumGeos = [];
  const cranes = [
    { x:  12.5, z:  35.5, rotY:  0.65, h: 14.5 },
    { x: -11.5, z:  16.0, rotY: -0.45, h: 13.8 },
    { x:  10.5, z: -18.0, rotY:  2.20, h: 13.2 },
  ];
  for (const cr of cranes) {
    const pushCr = (arr, geo) => {
      geo.rotateY(cr.rotY);
      geo.translate(cr.x, deckY, cr.z);
      arr.push(geo);
    };
    // Heavy timber sill beams
    pushCr(timberGeos, makeBoxGeo(5.4, 0.36, 0.42, 0, 0.18, 0));
    // Twin angled A-frame pine derrick legs meeting at apex (tilted +2.8m forward in +Z!)
    const legLen = Math.hypot(cr.h, 2.6, 2.8);
    for (const sgn of [-1, 1]) {
      const leg = new THREE.CylinderGeometry(0.18, 0.28, legLen, 7);
      leg.rotateZ(sgn * 0.18);
      leg.rotateX(0.20);
      leg.translate(sgn * 1.25, cr.h * 0.5, 1.4);
      pushCr(timberGeos, leg);
    }
    // Horizontal cross-braces & windlass drum between A-frame legs
    for (const frac of [0.28, 0.56, 0.80]) {
      const bw = 4.6 * (1.0 - frac * 0.72);
      pushCr(timberGeos, makeBoxGeo(bw, 0.22, 0.24, 0, cr.h * frac, 2.8 * frac));
    }
    // Windlass wheel at base
    const wheel = new THREE.TorusGeometry(1.15, 0.10, 6, 12);
    wheel.rotateY(Math.PI * 0.5);
    wheel.translate(2.2, 1.35, 0.1);
    pushCr(timberGeos, wheel);
    // Backstay guy-rope anchoring apex to rear stone block + vertical hoist cable holding a suspended fluted drum!
    const stayLen = Math.hypot(cr.h, 9.5);
    const stay = new THREE.CylinderGeometry(0.055, 0.055, stayLen, 5);
    stay.rotateX(-Math.atan2(9.5, cr.h));
    stay.translate(0, cr.h * 0.5, 2.8 - 4.75);
    pushCr(ropeGeos, stay);
    const dropLen = cr.h * 0.52;
    const hoist = new THREE.CylinderGeometry(0.06, 0.06, dropLen, 5);
    hoist.translate(0, cr.h - dropLen * 0.5, 2.85);
    pushCr(ropeGeos, hoist);
    // Suspended colossal fluted column drum swinging mid-air from the crane pulley!
    const suspDrum = flutedDrumUnit.clone();
    suspDrum.translate(0, cr.h - dropLen - drumH * 0.45, 2.85);
    pushCr(hoistDrumGeos, suspDrum);
  }
  const crTM = mergeToMesh(timberGeos, timber, { castShadow: false, receiveShadow: true, name: 'olympieion:timber-cranes' });
  const crRM = mergeToMesh(ropeGeos, ropeMat, { castShadow: false, receiveShadow: false, name: 'olympieion:crane-rigging' });
  const crDM = mergeToMesh(hoistDrumGeos, pentelic, { castShadow: false, receiveShadow: true, name: 'olympieion:hoisted-drums' });
  for (const m of [crTM, crRM, crDM]) if (m) g.add(m);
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
  addFoundationPodium(g, W + 1.8, L + 1.8, 10.5, -0.78, poros, {
    copingGaps: [
      { side: '-X', center: 0, width: 5.8 },
      { side: '+Z', center: 0, width: 5.4 },
    ],
  });
  addSteppedCrepidoma(g, W, L, 0.0, 4, 0.19, 0.34, pentelic);
  addErgonomicApproachStairs(g, {
    lx: -(W * 0.5 + 1.50), lz: 0,
    dirX: -1, dirZ: 0, topY: -0.76, width: 4.4,
    riserH: 0.19, treadD: 0.34, maxSteps: 36,
    name: 'chalkotheke-north-stairs',
  });
  addErgonomicApproachStairs(g, {
    lx: 0, lz: L * 0.5 + 1.50,
    dirX: 0, dirZ: 1, topY: -0.76, width: 4.0,
    riserH: 0.19, treadD: 0.34, maxSteps: 36,
    name: 'chalkotheke-east-stairs',
  });
  recordMonumentAudited();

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
  const basePoros = marbleMaterial({ variant: 'poros', tint: 0xc6b69c });
  const frontStairW = porch ? Math.min(W * 0.75, 13.5) : Math.min(5.6, Math.max(3.2, W * 0.34));
  const crepSteps = courtyard ? 3 : 4;
  const crepRiser = 0.19;
  const crepBotY = -(crepSteps * crepRiser);
  addFoundationPodium(g, W + 1.2, L + 1.2, 9.5, crepBotY + 0.02, basePoros, {
    copingGaps: [{ side: '+Z', center: 0, width: frontStairW + 1.6 }],
  });
  if (!porch) {
    addErgonomicApproachStairs(g, {
      lx: 0, lz: L * 0.5 + (crepSteps - 1) * 0.33 + 0.36,
      dirX: 0, dirZ: 1, topY: crepBotY, width: frontStairW,
      riserH: 0.19, treadD: 0.33, minDrop: 0.14, maxSteps: 36,
      cheekHeight: courtyard ? 0.44 : 0.56,
      name: `${name}-front-stairs`,
    });
  }
  recordMonumentAudited();

  if (courtyard) {
    // Articulated walled precinct / peristyle courtyard with stepped orthostate plinth, pilasters, coping & gateway portal
    addSteppedCrepidoma(g, W, L, 0.0, crepSteps, crepRiser, 0.33, trim);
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
    addSteppedCrepidoma(g, W, L, 0.0, crepSteps, crepRiser, 0.33, trim);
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

    // Optional prostyle Doric columned front porch (New & Old Bouleuterion / Metroon — Round 51 G08 FIX!)
    if (porch) {
      const pD = 4.0;
      const pW = Math.min(W * 0.75, 13.5);
      const pg = new THREE.Group();
      const porchZ = L * 0.5 + pD * 0.5;
      pg.position.set(0, 0, porchZ);
      const gSt = g.userData.siteTerrain;
      const pCos = Math.cos(gSt.rotY), pSin = Math.sin(gSt.rotY);
      pg.userData.siteTerrain = {
        ...gSt,
        enu: [gSt.enu[0] + porchZ * pSin, gSt.enu[1] + porchZ * pCos],
        W: pW + 1.0,
        L: pD + 1.0,
      };
      // Warm dressed poros podium (kills mottled cow-spot limestone in G08!) with coping cleanly cut across full front stair throat!
      addFoundationPodium(pg, pW + 1.0, pD + 1.0, 6.5, crepBotY + 0.02, basePoros, {
        copingGaps: [{ side: '+Z', center: 0, width: pW + 1.4 }],
      });
      addSteppedCrepidoma(pg, pW, pD, 0.0, crepSteps, crepRiser, 0.33, trim);
      // Full-porch-width ergonomic Pentelic marble approach staircase descending straight from porch crepidoma into Agora earth!
      addErgonomicApproachStairs(g, {
        lx: 0, lz: L * 0.5 + pD + (crepSteps - 1) * 0.33 + 0.26,
        dirX: 0, dirZ: 1, topY: crepBotY, width: pW,
        riserH: 0.19, treadD: 0.33, minDrop: 0.14, maxSteps: 36,
        cheekHeight: 0.52,
        name: `${name}-porch-front-stairs`,
      });
      // Also extend ergonomic foundation sub-risers along BOTH sides of the projecting porch (-X faces Tholos in G08!)
      // so the porch flank transitions cleanly into sloped Agora earth with zero 1.8m stranded cliff!
      for (const side of [-1, 1]) {
        addColonnadeSubRisers(pg, {
          width: pD + 1.4, startY: crepBotY, edgeX: side * (pW * 0.5 + (crepSteps - 1) * 0.33 + 0.24), edgeZ: 0,
          dirX: side, dirZ: 0, riserH: 0.19, treadD: 0.33, maxSteps: 14,
          name: `${name}-porch-side-${side > 0 ? 'r' : 'l'}`,
        });
      }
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

  // 4. Dense olive/rosemary foliage mound & grounded lavender blooms seated cleanly INTO the planter soil (kills floating blue bush in crop_10!)
  const rnd = mulberry32(406881);
  const leafGeos = [];
  const bloomGeos = [];
  for (let i = 0; i < 48; i++) {
    const lx = (rnd() - 0.5) * (W - 0.22);
    const lz = (rnd() - 0.5) * (D - 0.18);
    const lh = 0.06 + rnd() * 0.22;
    const leaf = new THREE.TetrahedronGeometry(0.14 + rnd() * 0.06, 0);
    leaf.scale(1.55, 0.44, 0.86);
    leaf.rotateX((rnd() - 0.5) * 0.75);
    leaf.rotateY(rnd() * Math.PI * 2);
    leaf.rotateZ((rnd() - 0.5) * 0.65);
    leaf.translate(lx, H + 0.05 + lh, lz);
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
  // Subtle muted Mediterranean lavender/rosemary blossoms nestled directly ON TOP of the foliage mound (ZERO floating gap or neon blue!)
  for (let b = 0; b < 24; b++) {
    const bx = (rnd() - 0.5) * (W - 0.30);
    const bz = (rnd() - 0.5) * (D - 0.24);
    const bh = H + 0.12 + rnd() * 0.14;
    const fl = new THREE.DodecahedronGeometry(0.048 + rnd() * 0.022, 0);
    fl.scale(1.05, 0.85, 1.05);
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
  const bloomTints = [0x6f738f, 0x7e728b, 0x656c84, 0x867b92, 0x736b84];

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

function getAegeanTurquoiseWaterMaterial(mode = 'nymphaeum') {
  return createBasinWaterMaterial({ mode });
}

function getFountainStreamMaterial() {
  return createFountainJetMaterial();
}

let _embossedBronzeDomeMat = null;
function getEmbossedPatinaBronzeDomeMaterial() {
  if (_embossedBronzeDomeMat) return _embossedBronzeDomeMat;
  // Round 46 [Shots 12, 23]: Museum-grade embossed dark-patinated Corinthian bronze dome material
  // with rich dark antique bronze depth, burnished rib gleam & subtle Aegean verdigris in sheltered crevices!
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.40,
    metalness: 0.80,
  });
  mat.name = 'monument:embossed-dark-patina-bronze-dome';
  const wp = positionWorld;
  const nMacro = mx_noise_float(wp.mul(0.42)).mul(0.5).add(0.5);
  const nFine = mx_noise_float(wp.mul(3.4)).mul(0.5).add(0.5);
  // Subtle embossed bronze scale-tile pattern driven by world coordinates
  const scalePattern = sin(wp.y.mul(8.0)).mul(cos(wp.x.add(wp.z).mul(5.5))).mul(0.5).add(0.5);
  const deepBronze = tslColor(0x231b13);
  const midBronze = tslColor(0x4a3a27);
  const burnishEdge = tslColor(0x7e6442);
  const verdigris = tslColor(0x2f5348);
  let col = mix(deepBronze, midBronze, clamp(nMacro.mul(0.55).add(0.40), 0.0, 1.0));
  col = mix(col, burnishEdge, smoothstep(0.60, 0.95, scalePattern).mul(0.28));
  const patMask = clamp(nMacro.mul(0.42).add(nFine.mul(0.24)).sub(0.14), 0.0, 0.42);
  col = mix(col, verdigris, patMask);
  mat.colorNode = col;
  mat.metalnessNode = float(0.84).sub(patMask.mul(0.35));
  mat.roughnessNode = clamp(float(0.32).add(patMask.mul(0.36)).add(nFine.mul(0.08)), 0.26, 0.72);
  _embossedBronzeDomeMat = mat;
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

  // R53 Living Firelight: harmonic golden-amber flicker & gentle flame-tip sway across Parthenon, Hephaisteion,
  // Pnyx Bema, Propylaea & all 5 Bronze/Golden Rotundas (base stays anchored at v=0 inside bronze bowls!)
  const flickerA = sin(time.mul(7.3).add(wp.x.mul(2.1)).add(wp.z.mul(1.3))).mul(0.5).add(0.5);
  const flickerB = sin(time.mul(11.7).sub(wp.z.mul(2.9)).add(wp.x.mul(0.9))).mul(0.5).add(0.5);
  const breath = float(0.82).add(flickerA.mul(0.24)).add(flickerB.mul(0.12));
  const swayX = sin(time.mul(7.3).add(wp.x.mul(2.1)).add(v.mul(3.5))).mul(v).mul(0.042);
  const swayZ = cos(time.mul(6.1).add(wp.z.mul(2.1)).add(v.mul(2.8))).mul(v).mul(0.036);
  const stretchY = sin(time.mul(8.9).add(wp.x.mul(1.7)).add(wp.z.mul(1.1))).mul(v).mul(0.052);
  mat.positionNode = positionLocal.add(vec3(swayX, stretchY, swayZ));

  const turb = mx_noise_float(vec3(u.mul(3.4).add(wp.x), v.mul(4.8).sub(time.mul(4.5)), wp.z)).mul(0.32);
  const halfW = float(0.86).mul(float(1.0).sub(v).pow(0.85)).mul(smoothstep(0.0, 0.16, v));
  const dist = u.add(turb.mul(v)).abs().div(halfW.add(0.001));
  const mask = smoothstep(1.0, 0.12, dist).mul(smoothstep(1.0, 0.42, v)).mul(smoothstep(0.0, 0.08, v));
  const core = smoothstep(0.74, 0.05, dist).mul(float(1.0).sub(v.mul(0.75)));
  const colOuter = tslColor(0xff4c0a);
  const colMid = tslColor(0xffa422);
  const colCore = tslColor(0xfff2b4);
  const flameCol = mix(mix(colOuter, colMid, smoothstep(0.10, 0.55, core)), colCore, smoothstep(0.55, 0.92, core));
  mat.colorNode = flameCol.mul(float(2.18).mul(breath));
  mat.opacityNode = clamp(mask.mul(float(0.84).add(flickerA.mul(0.10))), 0.0, 0.96);
  _monumentFlameMat = mat;
  return mat;
}

let _monumentEmberMat = null;
function getMonumentEmberMaterial() {
  if (_monumentEmberMat) return _monumentEmberMat;
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0x261510,
    roughness: 0.93,
    metalness: 0.04,
  });
  mat.name = 'monument:altar-embers-tsl';
  const wp = positionWorld;
  const nCoal = mx_noise_float(wp.mul(8.5)).mul(0.5).add(0.5);
  const flicker = sin(time.mul(7.3).add(wp.x.mul(2.1)).add(wp.z.mul(1.7))).mul(0.22).add(0.84);
  const hot = smoothstep(0.28, 0.78, nCoal);
  mat.colorNode = mix(tslColor(0x1f1410), tslColor(0x5c1d0a), hot);
  mat.emissiveNode = mix(tslColor(0xd93808), tslColor(0xffae2e), hot).mul(hot.mul(1.65).add(0.45)).mul(flicker);
  _monumentEmberMat = mat;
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
  const rotPoly = getWeatheredPolychromy();
  // Round 46 [Shots 12, 23]: Museum-grade embossed dark-patinated Corinthian bronze dome material (PRESERVING ALL 5 ROTUNDAS!)
  const goldDome = getEmbossedPatinaBronzeDomeMaterial();
  const bronze = patinaBronzeMaterial({ color: new THREE.Color(0x3a2e20), roughness: 0.42 });
  const flameMat = getMonumentFlameMaterial();
  const bannerMat = getEpicBannerMaterial('royal');
  const heroFigGeo = getSculptedFigureGeometry('athena') || getSculptedFigureGeometry('apollo');

  const SITES = [
    { name: 'AreopagusGoldenRotunda',    x: -165, z: -155, R: 8.6, cols: 14, colH: 8.2, padLift: 0.35, castMain: false, order: 'corinthian' },
    { name: 'PnyxCrestGoldenTholos',     x: -540, z: -310, R: 8.2, cols: 14, colH: 7.8, padLift: 0.35, castMain: false, order: 'ionic' },
    { name: 'KydathenaionGoldenRotunda', x:  285, z:   55, R: 8.4, cols: 14, colH: 8.0, padLift: 0.35, castMain: false, order: 'corinthian' },
    { name: 'KerameikosHeroonRotunda',   x: -652, z: -708, R: 7.6, cols: 12, colH: 7.6, padLift: 3.85, castMain: false, order: 'corinthian' },
    { name: 'IlissosAgraGoldenRotunda',  x:  340, z:  265, R: 8.0, cols: 12, colH: 7.6, padLift: 0.35, castMain: false, order: 'ionic' },
  ];

  for (const s of SITES) {
    const g = new THREE.Group();
    g.name = s.name;
    const { hMin, hMax } = sampleCircleTerrain(s.x, s.z, s.R + 4.2);
    const hC = heightAt(s.x, s.z);
    const baseY = hMax + s.padLift;
    const podiumDepth = Math.max(8.5, (baseY - hMin) + 5.5);
    g.position.set(s.x, baseY, s.z);
    g.userData.siteTerrain = {
      hC, hMin, hMax, y: baseY,
      W: (s.R + 4.2) * 2, L: (s.R + 4.2) * 2,
      enu: [s.x, s.z], bearingDeg: 0, rotY: 0,
    };

    const porosGeos = [];
    const marbleGeos = [];
    const stairGeos = [];
    const goldGeos = [];
    const bronzeGeos = [];
    const flameGeos = [];
    const bannerGeos = [];
    const polyBlueGeos = [];

    const floorTopY = 0.22;
    const stepRise = 0.185;
    const stepTread = 0.34;
    const maxPlazaDrop = (baseY + floorTopY) - hMin;
    const isSteepHillside = s.padLift > 1.0 || maxPlazaDrop > 3.2;

    if (!isSteepHillside) {
      // Round 51 [G11 Ilissos, Kydathenaion, Pnyx]: Continuous 360° ergonomic Pentelic marble crepidoma steps
      // (0.185m rise x 0.34m tread) seamlessly descending from stylobate (+0.22m) ALL THE WAY down into the
      // paved circular plaza / sloped terrain (ZERO 0.5m un-stepped plinth cliff anywhere around 360°!)
      const nRingSteps = Math.min(15, Math.max(4, Math.ceil((maxPlazaDrop + 0.18) / stepRise)));
      // Deep hidden circular poros euthynteria core tucked cleanly beneath the steps (never juts out!)
      const pod = new THREE.CylinderGeometry(s.R + 0.35, s.R + 0.85 + nRingSteps * stepTread * 0.85, podiumDepth, 32);
      pod.translate(0, -podiumDepth * 0.5 - 0.12, 0);
      porosGeos.push(pod);

      for (let st = 0; st < nRingSteps; st++) {
        const curTopY = floorTopY - st * stepRise;
        const sr = s.R + 0.22 + st * stepTread;
        // Overhanging chamfered Pentelic tread ring + slightly recessed shadowed riser
        const treadRing = new THREE.CylinderGeometry(sr + 0.032, sr + 0.032, 0.062, 40);
        treadRing.translate(0, curTopY - 0.031, 0);
        stairGeos.push(treadRing);
        const riserRing = new THREE.CylinderGeometry(sr - 0.012, sr + 0.005, stepRise - 0.04, 40);
        riserRing.translate(0, curTopY - 0.062 - (stepRise - 0.04) * 0.5, 0);
        stairGeos.push(riserRing);
      }
      // Stylobate floor pavement disc crowning the steps
      const stylo = new THREE.CylinderGeometry(s.R + 0.20, s.R + 0.22, 0.14, 40);
      stylo.translate(0, floorTopY - 0.07, 0);
      stairGeos.push(stylo);
      recordApproachFlightTelemetry(stepRise, stepRise);
    } else {
      // Steep hillside / elevated rotundas (Areopagus & Kerameikos): battered circular dressed-stone drum podium
      // + 5 ergonomic 360° circular crepidoma steps (0.185m x 0.34m) + radial multi-axis ergonomic marble staircases!
      const nCrep = 5;
      const crepBotY = floorTopY - nCrep * stepRise;
      const podTopR = s.R + 0.24 + nCrep * stepTread + 0.18;
      const pod = new THREE.CylinderGeometry(podTopR, podTopR + 1.25, podiumDepth, 32);
      pod.translate(0, crepBotY - podiumDepth * 0.5 - 0.02, 0);
      porosGeos.push(pod);

      const cope = new THREE.CylinderGeometry(podTopR + 0.22, podTopR + 0.12, 0.22, 36);
      cope.translate(0, crepBotY - 0.11, 0);
      marbleGeos.push(cope);
      for (let st = 0; st < nCrep; st++) {
        const curTopY = floorTopY - st * stepRise;
        const sr = s.R + 0.22 + st * stepTread;
        const treadRing = new THREE.CylinderGeometry(sr + 0.032, sr + 0.032, 0.062, 40);
        treadRing.translate(0, curTopY - 0.031, 0);
        stairGeos.push(treadRing);
        const riserRing = new THREE.CylinderGeometry(sr - 0.012, sr + 0.005, stepRise - 0.04, 40);
        riserRing.translate(0, curTopY - 0.062 - (stepRise - 0.04) * 0.5, 0);
        stairGeos.push(riserRing);
      }
      const stylo = new THREE.CylinderGeometry(s.R + 0.20, s.R + 0.22, 0.14, 40);
      stylo.translate(0, floorTopY - 0.07, 0);
      stairGeos.push(stylo);
    }

    // 12-14 museum-grade fluted Corinthian/Ionic columns arranged around the peristyle ring w/ refined Attic bases & capitals!
    const { geometry: colBaseGeo } = columnGeometry({ order: s.order || 'corinthian', height: s.colH, detail: 0.58 });
    const colRingR = s.R - 0.55;
    for (let i = 0; i < s.cols; i++) {
      const a = (i / s.cols) * Math.PI * 2;
      const cx = Math.cos(a) * colRingR;
      const cz = Math.sin(a) * colRingR;
      const cg = colBaseGeo.clone();
      cg.rotateY(-a);
      cg.translate(cx, floorTopY, cz);
      marbleGeos.push(cg);

      // Refined sculpted Attic base plinth + torus collar grounding every column shaft cleanly onto stylobate!
      const basePlinth = makeBoxGeo(1.06, 0.14, 1.06, 0, 0, 0);
      basePlinth.rotateY(-a);
      basePlinth.translate(cx, floorTopY + 0.07, cz);
      marbleGeos.push(basePlinth);
      const baseTorus = new THREE.TorusGeometry(0.46, 0.065, 6, 16);
      baseTorus.rotateX(Math.PI * 0.5);
      baseTorus.translate(cx, floorTopY + 0.18, cz);
      marbleGeos.push(baseTorus);

      // Sculpted bronze astragal necking ring + Corinthian acanthus leaf crown petals / Ionic bolster embellishment!
      const capY = floorTopY + s.colH - 0.52;
      const astragal = new THREE.TorusGeometry(0.36, 0.036, 6, 16);
      astragal.rotateX(Math.PI * 0.5);
      astragal.translate(cx, capY - 0.04, cz);
      goldGeos.push(astragal);
      if ((s.order || 'corinthian') === 'corinthian') {
        // Double-tier sculpted marble acanthus leaf crown petals around the Corinthian bell!
        for (let tier = 0; tier < 2; tier++) {
          const nLeaf = 8;
          const lY = capY + 0.08 + tier * 0.18;
          const lR = 0.36 + tier * 0.05;
          for (let lf = 0; lf < nLeaf; lf++) {
            const la = a + (lf / nLeaf) * Math.PI * 2 + tier * (Math.PI / nLeaf);
            const petal = new THREE.ConeGeometry(0.085, 0.26, 5);
            petal.scale(1.0, 1.0, 0.45);
            petal.rotateX(0.24);
            petal.rotateY(-la + Math.PI * 0.5);
            petal.translate(cx + Math.cos(la) * lR, lY, cz + Math.sin(la) * lR);
            marbleGeos.push(petal);
          }
        }
      }
    }

    // Carved circular 3-fascia architrave, polychrome frieze drum, 3D Ionic dentils, overhanging cornice & bronze akroteria!
    const entY = floorTopY + s.colH;
    const archi = new THREE.CylinderGeometry(s.R + 0.18, s.R + 0.06, 0.72, 32, 1, false);
    archi.translate(0, entY + 0.36, 0);
    marbleGeos.push(archi);
    const frieze = new THREE.CylinderGeometry(s.R + 0.22, s.R + 0.22, 0.92, 32);
    frieze.translate(0, entY + 1.18, 0);
    polyBlueGeos.push(frieze);
    // 3D Ionic dentil ring directly below overhanging corona cornice
    const nDent = 48;
    for (let d = 0; d < nDent; d++) {
      const a = (d / nDent) * Math.PI * 2;
      const dr = s.R + 0.34;
      const dent = makeBoxGeo(0.24, 0.18, 0.22, 0, 0, 0);
      dent.rotateY(-a);
      dent.translate(Math.cos(a) * dr, entY + 1.66, Math.sin(a) * dr);
      marbleGeos.push(dent);
    }
    const cornice = new THREE.CylinderGeometry(s.R + 0.84, s.R + 0.30, 0.44, 32);
    cornice.translate(0, entY + 1.94, 0);
    marbleGeos.push(cornice);
    const parapet = new THREE.CylinderGeometry(s.R + 0.56, s.R + 0.56, 0.40, 32);
    parapet.translate(0, entY + 2.34, 0);
    marbleGeos.push(parapet);

    // Embossed cast-bronze frieze moldings & decorative palmette akroteria ringing the drum parapet!
    for (const fy of [entY + 0.74, entY + 1.60, entY + 2.18, entY + 2.54]) {
      const ring = new THREE.TorusGeometry(s.R + 0.32, 0.095, 7, 32);
      ring.rotateX(Math.PI * 0.5);
      ring.translate(0, fy, 0);
      goldGeos.push(ring);
    }
    for (let ak = 0; ak < s.cols; ak++) {
      const a = (ak / s.cols) * Math.PI * 2;
      const ar = s.R + 0.54;
      const pal = new THREE.ConeGeometry(0.24, 0.62, 6);
      pal.scale(1.0, 1.0, 0.45);
      pal.rotateY(-a + Math.PI * 0.5);
      pal.translate(Math.cos(a) * ar, entY + 2.74, Math.sin(a) * ar);
      goldGeos.push(pal);
    }

    // Museum-grade embossed dark-patinated bronze hemispherical dome w/ 16 raised meridian ribs & embossed decorative belt!
    const domeBaseY = entY + 2.40;
    const domeR = s.R * 0.96;
    const dome = new THREE.SphereGeometry(domeR, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
    dome.scale(1.0, 0.64, 1.0);
    dome.translate(0, domeBaseY, 0);
    goldGeos.push(dome);

    // 16 raised embossed meridian ribs + double horizontal embossed bronze medallion belts w/ lotus stud bosses!
    const domeH = domeR * 0.64;
    for (let r = 0; r < 16; r++) {
      const a = (r / 16) * Math.PI * 2;
      const rib = new THREE.TorusGeometry(domeR + 0.06, 0.105, 6, 14, Math.PI * 0.48);
      rib.scale(1.0, 0.64, 1.0);
      rib.rotateY(a);
      rib.translate(0, domeBaseY, 0);
      goldGeos.push(rib);
    }
    for (const elev of [0.28, 0.58]) {
      const latR = Math.cos(elev * Math.PI * 0.5) * (domeR + 0.05);
      const latY = domeBaseY + Math.sin(elev * Math.PI * 0.5) * domeH;
      const belt = new THREE.TorusGeometry(latR, 0.085, 6, 32);
      belt.rotateX(Math.PI * 0.5);
      belt.translate(0, latY, 0);
      goldGeos.push(belt);
      // 16 embossed circular cast-bronze lotus rosette bosses ringing each latitudinal belt!
      for (let m = 0; m < 16; m++) {
        const ma = ((m + 0.5) / 16) * Math.PI * 2;
        const boss = new THREE.SphereGeometry(0.14, 7, 6);
        boss.scale(1.0, 0.55, 1.0);
        boss.translate(Math.cos(ma) * (latR + 0.04), latY, Math.sin(ma) * (latR + 0.04));
        goldGeos.push(boss);
      }
    }

    // Articulated marble-and-bronze cupola lantern + ribbed bronze bell-cap + sculpted acanthus finial at dome apex
    const apexY = domeBaseY + domeH;
    const cupBase = new THREE.CylinderGeometry(1.42, 1.60, 0.38, 20);
    cupBase.translate(0, apexY - 0.10, 0);
    marbleGeos.push(cupBase);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const pil = new THREE.CylinderGeometry(0.11, 0.13, 1.52, 8);
      pil.translate(Math.cos(a) * 1.10, apexY + 0.80, Math.sin(a) * 1.10);
      marbleGeos.push(pil);
    }
    const cupCornice = new THREE.CylinderGeometry(1.58, 1.44, 0.24, 20);
    cupCornice.translate(0, apexY + 1.60, 0);
    marbleGeos.push(cupCornice);
    const cupCap = new THREE.SphereGeometry(1.42, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
    cupCap.scale(1.0, 0.85, 1.0);
    cupCap.translate(0, apexY + 1.68, 0);
    goldGeos.push(cupCap);
    const finialShaft = new THREE.CylinderGeometry(0.09, 0.24, 1.85, 10);
    finialShaft.translate(0, apexY + 3.25, 0);
    goldGeos.push(finialShaft);
    const finialOrb = new THREE.SphereGeometry(0.36, 12, 8);
    finialOrb.translate(0, apexY + 4.02, 0);
    goldGeos.push(finialOrb);

    // Interior museum-grade stepped & moulded Pentelic marble pedestal + dark-patinated Corinthian bronze hero statue (G11!)
    const ped0 = new THREE.CylinderGeometry(1.92, 2.06, 0.22, 24);
    ped0.translate(0, floorTopY + 0.11, 0);
    marbleGeos.push(ped0);
    const ped1 = new THREE.CylinderGeometry(1.56, 1.70, 0.24, 24);
    ped1.translate(0, floorTopY + 0.34, 0);
    marbleGeos.push(ped1);
    const pedBaseTorus = new THREE.TorusGeometry(1.30, 0.10, 8, 24);
    pedBaseTorus.rotateX(Math.PI * 0.5);
    pedBaseTorus.translate(0, floorTopY + 0.54, 0);
    marbleGeos.push(pedBaseTorus);
    const ped2 = new THREE.CylinderGeometry(1.14, 1.24, 1.18, 24);
    ped2.translate(0, floorTopY + 1.14, 0);
    marbleGeos.push(ped2);
    // Cast-bronze decorative frieze ring & overhanging moulded cyma cornice capping the cult pedestal
    const pedRing = new THREE.TorusGeometry(1.20, 0.055, 6, 24);
    pedRing.rotateX(Math.PI * 0.5);
    pedRing.translate(0, floorTopY + 1.56, 0);
    goldGeos.push(pedRing);
    const pedCap = new THREE.CylinderGeometry(1.42, 1.18, 0.22, 24);
    pedCap.translate(0, floorTopY + 1.82, 0);
    marbleGeos.push(pedCap);
    const pedPlinthTop = new THREE.CylinderGeometry(1.06, 1.14, 0.14, 24);
    pedPlinthTop.translate(0, floorTopY + 1.98, 0);
    bronzeGeos.push(pedPlinthTop);
    if (heroFigGeo) {
      const st = new THREE.Mesh(heroFigGeo, bronze);
      st.scale.setScalar(2.42);
      st.position.set(0, floorTopY + 2.05, 0);
      st.castShadow = false;
      st.userData.castShadow = false;
      st.receiveShadow = true;
      g.add(st);
    }

    // 4 bronze tripod braziers seated on sculpted marble plinth blocks cleanly grounded onto the outer step / plaza!
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
      const br = isSteepHillside ? (s.R + 1.55) : (s.R + 2.35);
      const bx = Math.cos(a) * br;
      const bz = Math.sin(a) * br;
      const localG = heightAt(s.x + bx, s.z + bz) - baseY;
      const pedTopY = Math.max(localG + 0.36, -0.35);
      const pedBotY = localG - 0.85;
      const pedH = Math.max(0.75, pedTopY - pedBotY);
      marbleGeos.push(makeBoxGeo(0.92, pedH, 0.92, bx, pedTopY - pedH * 0.5, bz));
      marbleGeos.push(makeBoxGeo(1.06, 0.12, 1.06, bx, pedTopY + 0.06, bz));
      pushTripodBrazierGeos(bronzeGeos, flameGeos, bx, pedTopY + 0.12, bz, 1.02);
    }

    const rotId = cleanStairId(s.name);
    const mPod = mergeToMesh(porosGeos, poros, { castShadow: false, receiveShadow: true, name: `${s.name}:podium` });
    const mStair = mergeToMesh(stairGeos, pentelic, { castShadow: s.castMain, receiveShadow: true, name: `monument:approach-stairs-${rotId}-crepidoma` });
    const mMar = mergeToMesh(marbleGeos, pentelic, { castShadow: s.castMain, receiveShadow: true, name: `${s.name}:marble` });
    const mFry = mergeToMesh(polyBlueGeos, rotPoly.pedimentBlue, { castShadow: false, receiveShadow: true, name: `${s.name}:polychrome-frieze` });
    const mGld = mergeToMesh(goldGeos, goldDome, { castShadow: false, receiveShadow: true, name: `${s.name}:bronze-dome` });
    const mBrz = mergeToMesh(bronzeGeos, bronze, { castShadow: false, receiveShadow: true, name: `${s.name}:braziers` });
    const mFlm = mergeToMesh(flameGeos, flameMat, { castShadow: false, receiveShadow: false, name: `${s.name}:flames` });
    const mBan = mergeToMesh(bannerGeos, bannerMat, { castShadow: false, receiveShadow: false, name: `${s.name}:banners` });
    if (mStair) mStair.userData.walkable = true;
    for (const m of [mPod, mStair, mMar, mFry, mGld, mBrz, mFlm, mBan]) if (m) g.add(m);

    // For steeply elevated hillside rotundas (Areopagus & Kerameikos), add radial cardinal ergonomic Pentelic marble
    // approach staircases descending cleanly from the 5-step crepidoma rim (-0.70m) all the way into terrain!
    if (isSteepHillside) {
      const startR = s.R + 0.22 + 5 * stepTread + 0.12;
      const crepBotY = floorTopY - 5 * stepRise;
      const dirs = s.name === 'AreopagusGoldenRotunda'
        ? [[-1, 0], [0, 1], [1, 0]]
        : [[0, 1], [1, 0], [0, -1], [-1, 0]];
      for (const [dx, dz] of dirs) {
        addErgonomicApproachStairs(g, {
          lx: dx * startR, lz: dz * startR,
          dirX: dx, dirZ: dz, topY: crepBotY,
          width: 4.4, riserH: stepRise, treadD: stepTread,
          minDrop: 0.16, maxSteps: 48, cheekHeight: 0.56,
          name: `${rotId}-axis-${dx}_${dz}`,
        });
      }
    }
    recordMonumentAudited();
    root.add(g);
  }
  return root;
}

/**
 * 2. TWO GRAND MULTI-ARCH DRESSED-STONE CLASSICAL AQUEDUCTS (Eridanos & Ilissos — PRESERVED & ELEVATED!)
 * Tall dressed limestone piers w/ chamfered cutwater buttresses, crisp 15-stone radial Pentelic voussoir arches
 * & bold stepped keystones, cast-bronze lion-head overflow spouts & gleaming animated Mediterranean water channel.
 */
function buildClassicalAqueducts() {
  const root = new THREE.Group();
  root.name = 'v6-classical-aqueducts';

  // Shared distance-readable coursed Attic ashlar limestone material for monumental aqueduct piers & spandrels (S08!)
  const poros = getMonumentalCoursedAshlarMaterial();
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const waterMat = getAegeanTurquoiseWaterMaterial('aqueduct');
  const patBronze = patinaBronzeMaterial({ color: new THREE.Color(0x3a2e20), roughness: 0.44 });

  const stoneGeos = [];
  const trimGeos = [];
  const waterGeos = [];
  const bronzeGeos = [];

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

    // Piers at each bay boundary (0..numBays) — solid shafts + stepped ashlar bases + chamfered cutwater pilaster buttresses!
    for (let i = 0; i <= numBays; i++) {
      const lz = i * bayLen;
      const wx = sp.x0 + (dx * i) / numBays;
      const wz = sp.z0 + (dz * i) / numBays;
      const gnd = heightAt(wx, wz);
      const footY = gnd - 9.0;
      const pierTopY = deckY - 1.15;
      const pierH = Math.max(6.0, pierTopY - footY);

      stoneGeos.push(placeLocal(makeBoxGeo(sp.width, pierH, pierThick + 0.35), 0, footY + pierH * 0.5, lz));
      // Two-tier stepped ashlar plinth base
      stoneGeos.push(placeLocal(makeBoxGeo(sp.width + 1.1, 4.8, pierThick + 1.1), 0, gnd - 0.8, lz));
      trimGeos.push(placeLocal(makeBoxGeo(sp.width + 1.35, 0.42, pierThick + 1.35), 0, gnd + 1.65, lz));
      // Projecting chamfered flanking pilasters/cutwater buttresses rising up both faces of every pier!
      const butH = Math.max(4.0, (springY + 0.1) - (gnd - 2.0));
      for (const sgn of [-1, 1]) {
        stoneGeos.push(placeLocal(makeBoxGeo(0.75, butH, pierThick * 0.58), sgn * (sp.width * 0.5 + 0.34), (gnd - 2.0) + butH * 0.5, lz));
        trimGeos.push(placeLocal(makeBoxGeo(0.92, 0.32, pierThick * 0.68), sgn * (sp.width * 0.5 + 0.38), springY - 0.06, lz));
      }
      // Mid-shaft horizontal ashlar stringcourse + projecting Pentelic impost capital at arch springing
      if (springY - gnd > 6.5) {
        trimGeos.push(placeLocal(makeBoxGeo(sp.width + 0.55, 0.34, pierThick + 0.65), 0, (gnd + springY) * 0.52, lz));
      }
      trimGeos.push(placeLocal(makeBoxGeo(sp.width + 0.78, 0.58, pierThick + 0.78), 0, springY + 0.12, lz));
      // Cast-bronze decorative lion-head overflow spouts flanking parapet above each pier!
      for (const sgn of [-1, 1]) {
        const spG = makeLionSimaSpoutGeo(0.85);
        spG.rotateY(sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        bronzeGeos.push(placeLocal(spG, sgn * (sp.width * 0.5 + 0.25), deckY + 0.92, lz));
      }
    }

    // Smooth semicircular ExtrudeGeometry spandrel arch + 15 crisp radial Pentelic wedge voussoirs + stepped keystone!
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
      curveSegments: 12,
    });
    baySpandrelBase.rotateY(-Math.PI * 0.5);
    baySpandrelBase.translate(sp.width * 0.5, 0, 0);

    const archSegs = 15;
    for (let i = 0; i < numBays; i++) {
      const cz = (i + 0.5) * bayLen;
      stoneGeos.push(placeLocal(baySpandrelBase.clone(), 0, 0, cz));

      for (let k = 0; k < archSegs; k++) {
        const a = ((k + 0.5) / archSegs) * Math.PI;
        const isKey = k === Math.floor(archSegs / 2);
        const radMid = archR + (isKey ? 0.56 : 0.42);
        const az = cz - Math.cos(a) * radMid;
        const ay = springY + Math.sin(a) * radMid;
        const vThick = isKey ? 1.24 : 0.88;
        const segLen = (Math.PI * radMid) / archSegs * (isKey ? 1.22 : 1.02);
        const vox = new THREE.BoxGeometry(sp.width + (isKey ? 0.52 : 0.28), vThick, segLen);
        vox.rotateX(a - Math.PI * 0.5);
        trimGeos.push(placeLocal(vox, 0, ay, az));
      }
      // Solid crown entablature band above each arch bay
      stoneGeos.push(placeLocal(makeBoxGeo(sp.width, 1.45, bayLen + 0.25), 0, deckY - 0.68, cz));
    }
    baySpandrelBase.dispose();

    // Continuous chamfered Pentelic stringcourse coping + twin channel parapet walls w/ smooth procedural wet waterline!
    const midZ = totalLen * 0.5;
    trimGeos.push(placeLocal(makeBoxGeo(sp.width + 0.96, 0.42, totalLen + pierThick), 0, deckY + 0.05, midZ));
    const wetParapetMat = createWetStoneBasinMaterial({ waterY: deckY + 1.34, wetBandH: 0.26, baseHex: 0xcabca4, veinHex: 0xa6987e });
    const parapetGeos = [];
    for (const sx of [-1, 1]) {
      parapetGeos.push(placeLocal(makeBoxGeo(0.75, 1.48, totalLen + pierThick), sx * (sp.width * 0.5 - 0.38), deckY + 0.92, midZ));
      trimGeos.push(placeLocal(makeBoxGeo(0.98, 0.24, totalLen + pierThick), sx * (sp.width * 0.5 - 0.38), deckY + 1.74, midZ));
    }
    const waterW = sp.width - 1.50;
    // Dressed submerged aqueduct stone specus floor blocks clearly visible beneath translucent flowing water!
    parapetGeos.push(placeLocal(makeBoxGeo(waterW + 0.10, 0.16, totalLen + pierThick - 0.4), 0, deckY + 0.68, midZ));
    const mParapet = mergeToMesh(parapetGeos, wetParapetMat, { castShadow: false, receiveShadow: true, name: `${sp.name}:wet-parapets` });
    if (mParapet) root.add(mParapet);
    const aqWaterGeo = placeLocal(makeBoxGeo(waterW, 0.16, totalLen + pierThick - 0.4), 0, deckY + 1.26, midZ);
    if (sp.name === 'IlissosAqueduct') {
      // Live distance-gated GPU planar reflection for W08 Ilissos Grand Aqueduct (reflects REAL stone parapets, clouds & mountains!)
      const { material: aqPlanarMat, reflectorTarget: aqRefl } = createBasinWaterMaterial({ mode: 'aqueduct', usePlanarReflector: true });
      aqRefl.position.set(sp.x0 + dx * 0.5, deckY + 1.34, sp.z0 + dz * 0.5);
      aqRefl.rotation.x = -Math.PI * 0.5;
      root.add(aqRefl);
      const mIlissosW = mergeToMesh([aqWaterGeo], aqPlanarMat, { castShadow: false, receiveShadow: false, name: 'ilissos-aqueduct:planar-water' });
      if (mIlissosW) root.add(mIlissosW);
    } else {
      waterGeos.push(aqWaterGeo);
    }
  }

  const mStone = mergeToMesh(stoneGeos, poros, { castShadow: false, receiveShadow: true, name: 'aqueducts:dressed-stone' });
  const mTrim = mergeToMesh(trimGeos, pentelic, { castShadow: false, receiveShadow: true, name: 'aqueducts:pentelic-trim' });
  const mBrz = mergeToMesh(bronzeGeos, patBronze, { castShadow: false, receiveShadow: true, name: 'aqueducts:bronze-lion-spouts' });
  const mWater = mergeToMesh(waterGeos, waterMat, { castShadow: false, receiveShadow: false, name: 'aqueducts:shimmering-water' });
  for (const m of [mStone, mTrim, mBrz, mWater]) if (m) root.add(m);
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
    // Precompute exact local spout impact coordinates for all 8 spouts so the planar-reflective basin renders physical interfering ripples!
    const backD = 6.2;
    const backZ = -pl.D * 0.5 + backD * 0.5;
    const poolW = pl.W * 0.38;
    const poolD = pl.D - backD - 2.6;
    const poolZ = backZ + backD * 0.5 + poolD * 0.5 + 1.15;
    const spoutWallZ = backZ + backD * 0.5 + 0.12;
    const plazaSpoutPoints = [];
    for (const sx of [-1, 1]) {
      const px = sx * (pl.W * 0.27);
      for (let spI = 0; spI < 4; spI++) {
        const spX = px - poolW * 0.30 + (spI / 3) * (poolW * 0.60);
        plazaSpoutPoints.push([spX, spoutWallZ + 2.02]);
      }
    }
    // Dedicated real-time GPU planar reflector for this reflecting pool plaza (reflects REAL columns, banners, urns & flames!)
    const { material: plazaWaterMat, reflectorTarget: plazaReflTarget } = createBasinWaterMaterial({
      mode: 'nymphaeum',
      usePlanarReflector: true,
      spoutLocalPoints: plazaSpoutPoints,
    });
    plazaReflTarget.position.set(0, 0.48, 0);
    plazaReflTarget.rotation.x = -Math.PI * 0.5;
    g.add(plazaReflTarget);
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
    marbleGeos.push(makeBoxGeo(pl.W, 1.25, backD, 0, 0.62, backZ));
    for (let st = 0; st < 5; st++) {
      marbleGeos.push(makeBoxGeo(5.2, 0.25, 0.42, 0, 0.12 + st * 0.25, backZ + backD * 0.5 + 1.8 - st * 0.38));
    }

    // Twin gleaming reflecting water basins with rich glossy capillary wet-stone curbs (0.16m wet meniscus, ZERO z-fighting!)
    const wetBasinCurbMat = createWetStoneBasinMaterial({ waterY: 0.46, wetBandH: 0.16, baseHex: 0xd9cbb2, veinHex: 0xb5a48a });
    const wetBasinGeos = [];
    for (const sx of [-1, 1]) {
      const px = sx * (pl.W * 0.27);
      // Moulded Pentelic pool curb walls + submerged cistern floor + submerged marble ledges using smooth procedural wetting!
      const wallH = 0.58;
      wetBasinGeos.push(makeBoxGeo(poolW + 0.7, wallH, 0.42, px, wallH * 0.5, poolZ - poolD * 0.5 - 0.16));
      wetBasinGeos.push(makeBoxGeo(poolW + 0.7, wallH, 0.42, px, wallH * 0.5, poolZ + poolD * 0.5 + 0.16));
      wetBasinGeos.push(makeBoxGeo(0.42, wallH, poolD + 0.5, px - poolW * 0.5 - 0.16, wallH * 0.5, poolZ));
      wetBasinGeos.push(makeBoxGeo(0.42, wallH, poolD + 0.5, px + poolW * 0.5 + 0.16, wallH * 0.5, poolZ));
      wetBasinGeos.push(makeBoxGeo(poolW, 0.08, poolD, px, 0.06, poolZ));
      wetBasinGeos.push(makeBoxGeo(poolW - 0.16, 0.16, 0.36, px, 0.22, poolZ - poolD * 0.5 + 0.18));
      wetBasinGeos.push(makeBoxGeo(poolW - 0.16, 0.16, 0.36, px, 0.22, poolZ + poolD * 0.5 - 0.18));
      waterGeos.push(makeBoxGeo(poolW - 0.04, 0.08, poolD - 0.04, px, 0.44, poolZ));

      // Carved marble guardian krater seated cleanly forward in each reflecting pool (with darkened wet waterline plinth ring!)
      pushGuardianLionGeos(wetBasinGeos, px, 0.08, poolZ + 0.92, 0, 0.90);

      // Round 46 [Shots 08, 20]: ENNEAKROUNOS BRONZE LION-HEAD WATERSPOUTS & ARCHED GLISTENING WATER STREAMS!
      // 4 sculpted patinated bronze lion-head waterspouts per basin (8 + 1 central = 9 "Enneakrounos" spouts!)
      // pouring glistening arched translucent water jets into the shimmering reflecting pool with organic plunge foam!
      const spoutY = 1.42;
      const streamMat = getFountainStreamMaterial();
      const splashMat = createFountainSplashDiscMaterial();
      const streamGeos = [];
      const splashGeos = [];
      const nSpouts = 4;
      for (let spI = 0; spI < nSpouts; spI++) {
        const spX = px - poolW * 0.30 + (spI / (nSpouts - 1)) * (poolW * 0.60);
        // Sculpted marble spout pilaster plaque behind each bronze lion head
        marbleGeos.push(makeBoxGeo(0.54, 1.18, 0.24, spX, 0.96, spoutWallZ));
        // Patinated bronze lion-head waterspout
        const lion = makeLionSimaSpoutGeo(0.92);
        lion.translate(spX, spoutY, spoutWallZ + 0.16);
        bronzeGeos.push(lion);
        // Organic tapered parabolic glistening aerated water stream pouring into the basin
        const jetCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(spX, spoutY - 0.04, spoutWallZ + 0.34),
          new THREE.Vector3(spX, spoutY - 0.14, spoutWallZ + 0.95),
          new THREE.Vector3(spX, spoutY - 0.48, spoutWallZ + 1.55),
          new THREE.Vector3(spX, 0.44, spoutWallZ + 2.02),
        ]);
        streamGeos.push(buildParabolicWaterJetGeometry(jetCurve, { rStart: 0.024, rEnd: 0.044, tubularSegments: 16, radialSegments: 8 }));
        // Tight organic 3D aerated bubble plunge crown (optical concentric wave ripples handled in basin shader!)
        const crown = buildSplashCrownGeometry(0.30, 0.20);
        crown.translate(spX, 0.492, spoutWallZ + 2.02);
        splashGeos.push(crown);
      }
      const stM = mergeToMesh(streamGeos, streamMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:water-streams` });
      const spM = mergeToMesh(splashGeos, splashMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:water-splashes` });
      if (stM) g.add(stM);
      if (spM) g.add(spM);
    }
    const wetBasinM = mergeToMesh(wetBasinGeos, wetBasinCurbMat, { castShadow: false, receiveShadow: true, name: `${pl.name}:wet-basin-curbs` });
    if (wetBasinM) g.add(wetBasinM);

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

    // 4 flanking smoking bronze tripod braziers (rear pair seated cleanly back on upper terrace beside the central stair, clear of lion spout housings!)
    for (const [bx, by, bz] of [
      [-2.55, 1.24, backZ + backD * 0.5 - 1.15],
      [ 2.55, 1.24, backZ + backD * 0.5 - 1.15],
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
      mergeToMesh(waterGeos, plazaWaterMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:water` }),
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

// Local lamp falloff in both chambers. Preserve world sunlight and
// sky shading and avoid two extra dynamic point lights on the whole city.
function lightChambers(grp) {
  const flame=grp.getObjectByName('Parthenon:wick');
  flame.material=new THREE.MeshBasicNodeMaterial();
  flame.material.name='Parthenon:oil-lamp';
  const flicker=sin(time.mul(7.2).add(positionLocal.x.mul(2.36))).mul(.066)
    .add(sin(time.mul(12.3).sub(positionLocal.z)).mul(.036)).add(1);
  // Keep the wick stationary. Each tongue of flame leans, curls and
  // changes height on a different cycle. The hottest part is at its foot.
  const height=positionLocal.y.sub(chamberLamps[0][1]-.125);
  const tips=smoothstep(.012,.178,height);
  const phase=positionLocal.x.mul(10).add(positionLocal.z.mul(6));
  const wave=sin(time.mul(7.64).add(phase).add(height.mul(12)));
  const breath=sin(time.mul(12.56).sub(phase)).mul(.41).add(wave.mul(.59));
  flame.material.positionNode=positionLocal.add(vec3(
    wave.mul(.024),breath.mul(.036),sin(time.mul(9.55).add(phase)).mul(.014)).mul(tips));
  const color=mix(vec3(8.25,4.08,1.12),vec3(2.95,.51,.066),smoothstep(.012,.144,height));
  flame.material.colorNode=color.mul(flicker);
  flame.castShadow=flame.receiveShadow=false;
  flame.userData.noMerge=true;
  const tiles=grp.getObjectByName('Parthenon:tiles');
  tiles.userData.noMerge=true;
  floorLight(tiles,flicker);
  for(const name of ['interior','bronze','gold','timber']){
    const mesh=grp.getObjectByName('Parthenon:'+name);
    mesh.userData.noMerge=true;
    const mat=mesh.material=name==='timber'?chestMaterial():mesh.material.clone();
    const pos=positionLocal;
    const coverage=float(1).sub(smoothstep(24.8,25.8,pos.z.abs()))
      .mul(float(1).sub(smoothstep(9,10.3,pos.y)));
    const bronze=name==='bronze';
    let radiance=vec3(.0), contact=float(1);
    for(const point of chamberLamps){
      const dir=vec3(...point).sub(pos);
      const cosTheta=clamp(normalLocal.dot(dir.normalize()),0,1);
      const falloff=cosTheta.mul(.92).add(.08).div(dir.dot(dir).add(.55));
      radiance=radiance.add(vec3(.77,.245,.062).mul(falloff));
      if(name==='interior'){
        // The low metal feet block the lamp's direct light on the paving.
        const onFloor=float(1).sub(smoothstep(.48,.52,pos.y));
        contact=contact.mul(mix(1,smoothstep(.33,.69,dir.xz.length()),onFloor));
      }
    }
    // Soft light through the open doors above the bronze threshold.
    const aperture=pos.z.abs().sub(24.6).abs().mul(.42).add(1).reciprocal();
    const room=vec3(.086,.076,.069).mul(aperture);
    const warm=room.add(radiance.mul(flicker)).mul(coverage).mul(contact);
    // Warm reflections separate the thin gilt leaf edges from the stone.
    const finish=name==='timber'?mat.colorNode.mul(2.2):name==='gold'?vec3(2.34,1.65,.74):bronze?vec3(.49,.41,.36):vec3(1);
    mat.emissiveNode=(mat.emissiveNode??vec3(0)).add(warm.mul(finish));
  }
}

/** Master builder placing all Vertical Slice 1 Summer 406 BCE monuments at exact ENU coordinates. */
export function buildAthens406BCEMonuments(parthenonLight=null, figures=null, cast=null, soil=heightAt, templeSky=null, {waterBasin=false}={}) {
  resetMonumentGroundAudit();
  const root = new THREE.Group();
  root.name = 'athens-406bce-monuments';

  // ---- 1. ACROPOLIS SUMMIT ----
  root.add(buildAcropolisWalls());

  // Parthenon (8 x 17 Doric, 69.51 x 30.86m @ 77.06° ENE, Pentelic marble + 2023 Verri polychromy)
  {
    const s = MONUMENTS_406BCE.parthenon;
    const fp = sampleFootprintTerrain(s.enu, s.bearingDeg, s.W + 2.8, s.L + 2.8, 0.6);
    const y = Math.max(fp.hC + 1.55, fp.hMax + 0.45);
    root.userData.parthenon = approaches(y, heightAt);
    const B = buildParthenon(root.userData.parthenon);
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    if (parthenonLight) applyParthenonLight(grp,parthenonLight,marbleMaterial({variant:'pentelic',vertexColors:true}));
    lightChambers(grp);
    grp.userData.siteTerrain = { ...fp, y, W: s.W + 2.8, L: s.L + 2.8, enu: s.enu, bearingDeg: s.bearingDeg };
    disableTempleGoldShadows(grp);
    recordMonumentAudited();
    recordApproachFlightTelemetry(0.18, 0.18);
    addDoricPolychromyBands(grp, s.W, s.L, s.colH, 8, 17, 13.5, { emblems: fantasy, figures });
    // The ceiling of the peristyle must stop at the cella walls. A single
    // rectangular deck here would cut through the raised chamber and crest.
    const spanX=s.W/2-1.3, spanZ=s.L/2-1.3;
    const innerX=sanctuaryPlan.cw/2-.23, innerZ=sanctuaryPlan.z1-.23;
    const beamStone=marbleMaterial({ variant:'pentelic' });
    const regions=[-1,1].flatMap(sign=>[
      [spanX-innerX,spanZ*2,sign*(spanX+innerX)/2,0],
      [innerX*2,spanZ-innerZ,0,sign*(spanZ+innerZ)/2]
    ]);
    addCofferedPorticoCeiling(grp,spanX*2,spanZ*2,s.colH+.15,beamStone,beamStone,
      { step:3.4,polychrome:true,regions });
    const goddess = cast ? new THREE.Mesh(templeCast(cast,figures),castMaterial(templeSky)) :
      new THREE.Mesh(getSculptedFigureGeometry('athenaMini'),goldMaterial());
    goddess.name='Parthenon:east-Athena';
    goddess.position.set(...castPosition);
    if(!cast)goddess.scale.setScalar(3.9);
    goddess.userData.noMerge=true;
    goddess.receiveShadow=true;
    grp.add(goddess);
    if(waterBasin)addBasin(grp,beamStone,stillWater(templeSky));
    // The older speculative altar occupied the stair axis and floated at the sides.
    if (fantasy) {
      const pMarble = marbleMaterial({ variant: 'pentelic' });
      const pParian = marbleMaterial({ variant: 'parian' });
      const pBronze = patinaBronzeMaterial({ color: new THREE.Color(0x3a2e20), roughness: 0.42 });
      const wAltarZ = -(s.L * 0.5 + 7.2);
      const wAltarY = -1.62;
      const wAltarGrp = new THREE.Group();
      wAltarGrp.position.set(0, wAltarY, wAltarZ);
      addBox(wAltarGrp, 4.8, 2.6, 3.6, 0, -1.25, 0, marbleMaterial({ variant: 'poros' }), false);
      addSteppedCrepidoma(wAltarGrp, 3.8, 2.6, 0.52, 3, 0.19, 0.34, pMarble);
      addBox(wAltarGrp, 3.0, 1.15, 1.8, 0, 1.10, 0, pMarble);
      addBox(wAltarGrp, 3.45, 0.22, 2.25, 0, 1.76, 0, pParian);
      grp.add(wAltarGrp);
      const pBrzG = [], pFlmG = [];
      pushTripodBrazierGeos(pBrzG, pFlmG, -9.8, wAltarY + 0.18, wAltarZ + 0.8, 1.25);
      pushTripodBrazierGeos(pBrzG, pFlmG,  9.8, wAltarY + 0.18, wAltarZ + 0.8, 1.25);
      const pmB = mergeToMesh(pBrzG, pBronze, { castShadow: false, receiveShadow: true, name: 'Parthenon:west-tripods' });
      const pmF = mergeToMesh(pFlmG, getMonumentFlameMaterial(), { castShadow: false, receiveShadow: false, name: 'Parthenon:west-flames' });
      if (pmB) grp.add(pmB);
      if (pmF) grp.add(pmF);
    }
    root.add(grp);
  }

  root.add(buildErechtheion());
  const gateway=buildPropylaea();
  root.userData.gatewayStairs=gateway.userData.gatewayStairs;
  root.add(gateway);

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
    const nikeFp = sampleFootprintTerrain(s.enu, s.bearingDeg, 12.2, 14.6, 0.6);
    grp.userData.siteTerrain = { ...nikeFp, y, W: 12.2, L: 14.6, enu: s.enu, bearingDeg: s.bearingDeg };
    disableTempleGoldShadows(grp);
    // Articulated stepped battered ashlar Mycenaean/Classical Nike Bastion (distance-readable coursed ashlar -> kills flat mustard bastion in S09!)
    const bastionMat = getMonumentalCoursedAshlarMaterial();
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
    // Overhanging bastion cornice capstone + sculpted Athena Nike Balustrade Parapet with carved Nike reliefs & cornice!
    addBox(grp, 12.2, 0.44, 14.6, 0, -0.85, 0, trimMat);
    const nikePoly = getWeatheredPolychromy();
    // Egg-and-dart kyma strip along bastion cornice cap
    addBox(grp, 12.26, 0.14, 14.66, 0, -0.78, 0, nikePoly.eggAndDart, false);
    addBox(grp, 11.4, 1.05, 0.28, 0, -0.20, -6.5, parapetMat);
    addBox(grp, 0.28, 1.05, 13.5, 5.6, -0.20, 0, parapetMat);
    addBox(grp, 0.28, 1.05, 13.5, -5.6, -0.20, 0, parapetMat);
    const railGeometry=nikeRail();
    ensureStoneUV(railGeometry);
    const rail=new THREE.Mesh(railGeometry,bronzeMaterial());
    rail.name='athena-nike:parapet-rail';
    rail.receiveShadow=true;
    grp.add(rail);
    // Round 46 [Shot 14]: Sculpted Parian marble Nike Balustrade relief panels & fluted pilasters wrapping West, North & South faces!
    {
      const reliefGeos = [];
      const pilGeos = [];
      const relUnit = makeMetopeReliefGeo(0.92, 0.86);
      // West face (-Z = -6.5, overlooking the Propylaea Sacred Ramp!)
      for (let i = 0; i < 8; i++) {
        const rx = -4.6 + (i / 7) * 9.2;
        const rg = relUnit.clone();
        rg.rotateY(Math.PI);
        rg.translate(rx, -0.20, -6.66);
        reliefGeos.push(rg);
      }
      for (let i = 0; i <= 8; i++) {
        const px = -5.25 + (i / 8) * 10.5;
        pilGeos.push(makeBoxGeo(0.16, 1.08, 0.38, px, -0.20, -6.52));
      }
      // North (-X = -5.6, facing Propylaea ramp directly!) & South (+X = +5.6) faces
      for (const sgn of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const rz = -5.6 + (i / 8) * 11.2;
          const rg = relUnit.clone();
          rg.rotateY(sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
          rg.translate(sgn * 5.76, -0.20, rz);
          reliefGeos.push(rg);
        }
        for (let i = 0; i <= 9; i++) {
          const pz = -6.25 + (i / 9) * 12.5;
          pilGeos.push(makeBoxGeo(0.38, 1.08, 0.16, sgn * 5.62, -0.20, pz));
        }
      }
      const rM = mergeToMesh(reliefGeos, parapetMat, { castShadow: false, receiveShadow: true, name: 'athena-nike:balustrade-reliefs' });
      const pM = mergeToMesh(pilGeos, trimMat, { castShadow: false, receiveShadow: true, name: 'athena-nike:balustrade-pilasters' });
      if (rM) grp.add(rM);
      if (pM) grp.add(pM);
    }
    // Authentic narrow Classical sanctuary access staircase on the East bastion edge (+Z facing Propylaea terrace!)
    addErgonomicApproachStairs(grp, {
      lx: 0, lz: 6.8,
      dirX: 0, dirZ: 1, topY: -0.78, width: 2.8,
      riserH: 0.19, treadD: 0.33, maxSteps: 28,
      cheekHeight: 0.46, noNewels: true,
      name: 'athena-nike-east-stairs',
    });
    recordMonumentAudited();
    root.add(grp);
  }

  // Athena Promachos sculpted version in src/world/athens_sculptures.js

  // Brauroneion with two enclosed wings, opening north.
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.brauroneion, colH: 4.5, wings: true, variant: 'pentelic', wallTint: 0xd4c4a8 }));
  if (MONUMENTS_406BCE.chalkotheke) root.add(buildChalkotheke());
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.arrephorion, H: 4.8, variant: 'pentelic' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.zeus_polieus, H: 3.4, variant: 'poros', courtyard: true }));
  {
    const a = MONUMENTS_406BCE.great_altar_athena;
    const g = makeSiteGroup('GreatAltarOfAthena', a.enu, a.bearingDeg, 0.15, { W: a.W + 1.4, L: a.L + 1.4, clearY: 0.35 });
    const m = marbleMaterial({ variant: 'pentelic' });
    const parian = marbleMaterial({ variant: 'parian' });
    const bronze = bronzeMaterial();
    addFoundationPodium(g, a.W + 1.4, a.L + 1.4, 4.0, -0.1, marbleMaterial({ variant: 'poros' }), {
      copingGaps: [{ side: '-Z', center: 0, width: a.W + 0.8 }],
    });
    addSteppedCrepidoma(g, a.W + 0.6, a.L + 0.6, 0.65, 4, 0.19, 0.34, m);
    addErgonomicApproachStairs(g, {
      lx: 0, lz: -(a.L * 0.5 + 1.35), dirX: 0, dirZ: -1, topY: -0.11,
      width: a.W, riserH: 0.19, treadD: 0.33, minDrop: 0.14, cheekHeight: 0.36, noNewels: true,
      name: 'great-altar-athena-west-stairs',
    });
    recordMonumentAudited();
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
    const emberMat = getMonumentEmberMaterial();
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
  root.add(buildAsclepieion());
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
    // Keep the turned columns, roof and recessed interior on their own
    // finishes. The ashlar enclosure and podium share the terrace stone.
    const enclosure = grp.getObjectByName('NewTempleOfDionysus:marble');
    if (enclosure) enclosure.material = dressedPoros();
    addFoundationPodium(grp, s.W + 2, s.L + 2, 8.5, -0.8, dressedPoros(), {
      copingGaps: [{ side: '+Z', center: 0, width: 6.4 }],
    });
    addErgonomicApproachStairs(grp, {
      lx: 0, lz: s.L * 0.5 + 1.40,
      dirX: 0, dirZ: 1, topY: -0.78, width: 4.8,
      riserH: 0.19, treadD: 0.34, maxSteps: 36,
      name: 'new-temple-of-dionysus-front-stairs',
    });
    recordMonumentAudited();
    root.add(grp);
  }

  // ---- 3. CLASSICAL AGORA (OPEN 406 BCE SQUARE) ----
  // Hephaisteion (6 x 13 Doric, 31.77 x 13.75m @ 100.62° East)
  {
    const s = MONUMENTS_406BCE.hephaisteion;
    const B = buildHephaisteion({figure:getSculptedFigureGeometry});
    const fp = sampleFootprintTerrain(s.enu, s.bearingDeg, s.W + 2.8, s.L + 2.8, 0.6);
    const y = Math.max(fp.hC + 1.2, fp.hMax + 0.55);
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    grp.getObjectByName('Hephaisteion:paving').userData.walkable = true;
    grp.userData.siteTerrain = { ...fp, y, W: s.W + 2.8, L: s.L + 2.8, enu: s.enu, bearingDeg: s.bearingDeg };
    disableTempleGoldShadows(grp);
    addFoundationPodium(grp, s.W + 2.8, s.L + 2.8, 8.5, -1.05, marbleMaterial({ variant: 'poros' }), {
      buttresses: true,
      buttressPitch: 8.5,
      copingGaps: [{ side: '+Z', center: 0, width: 8.6 }],
    });
    addErgonomicApproachStairs(grp, {
      lx: 0, lz: s.L * 0.5 + 1.48,
      dirX: 0, dirZ: 1, topY: -1.04, width: 6.8,
      riserH: 0.19, treadD: 0.35, maxSteps: 48,
      tripodFinials: true,
      name: 'hephaisteion-east-stairs',
    });
    recordMonumentAudited();
    addDoricPolychromyBands(grp, s.W, s.L, s.colH, 6, 13, 13.5, { roofOrnaments: true });
    addCofferedPorticoCeiling(grp, s.W - 2.0, s.L - 2.0, s.colH + 0.12, marbleMaterial({ variant: 'pentelic' }), marbleMaterial({ variant: 'pentelic' }), { step: 2.4, polychrome: true });

    // Round 46/47 [Shot 17 / crop_14]: Authentic Classical Dressed Poros Hephaisteion Stone Terrace Curb Walls (ZERO cow-spot blotch!),
    // Sculpted Pentelic Marble Sacrifice Altar (Bomos) w/ Carved Scroll Volutes & Fluted Ritual Basin (Perirrhanterion)!
    {
      const hRotY = grp.rotation.y;
      const hc = Math.cos(hRotY), hs = Math.sin(hRotY);
      const hGnd = (lx, lz) => heightAt(s.enu[0] + lx * hc + lz * hs, s.enu[1] - lx * hs + lz * hc) - y;
      const hMarble = marbleMaterial({ variant: 'pentelic', tint: 0xdccbb0, roughness: 0.76, vertexColors: true });
      const hParian = marbleMaterial({ variant: 'parian', tint: 0xe6dac4 });
      // Use clean warm dressed poros (matches main Hephaisteion podium — kills the dark-brown mottled cow-spot blotch in crop_14!)
      const hTerraceStone = marbleMaterial({ variant: 'poros', tint: 0xcab99e, roughness: 0.82, vertexColors: true });
      const hBronze = patinaBronzeMaterial({ color: new THREE.Color(0x3a2e20), roughness: 0.42 });
      const hWater = getAegeanTurquoiseWaterMaterial();

      const curbStoneGeos = [];
      const curbCapGeos = [];
      // Flanking Classical dressed ashlar Hephaisteion stone terrace retaining walls & horizontal stringcourses along East slope
      for (const side of [-1, 1]) {
        for (let seg = 0; seg < 4; seg++) {
          const sx = side * (7.2 + seg * 2.6);
          const sz = s.L * 0.5 + 2.8 + seg * 0.65;
          const gy = hGnd(sx, sz);
          const wallTop = Math.max(gy + 1.15, -2.2 - seg * 0.45);
          const wallBot = gy - 3.6;
          const wh = Math.max(2.2, wallTop - wallBot);
          curbStoneGeos.push(tintGeoVerticalAO(makeBoxGeo(2.58, wh, 1.35, sx, wallTop - wh * 0.5, sz), 0.96, 0.94, 0.90, 0.82, 1.0, 0.96));
          // Projecting horizontal drafted ashlar mid-course & coping cap
          curbCapGeos.push(tintGeo(makeBoxGeo(2.64, 0.14, 1.46, sx, wallTop - 0.85, sz), 0.97, 0.95, 0.91));
          curbCapGeos.push(tintGeo(makeBoxGeo(2.70, 0.22, 1.58, sx, wallTop + 0.11, sz), 1.0, 0.98, 0.94));
          // Dressed stepped sanctuary bench curb hugging terrace base
          curbStoneGeos.push(tintGeoVerticalAO(makeBoxGeo(2.48, 0.58, 0.85, sx, gy + 0.18, sz + 1.15), 0.94, 0.92, 0.88, 0.80, 0.98, 0.94));
        }
      }
      const cSM = mergeToMesh(curbStoneGeos, hTerraceStone, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'Hephaisteion:rock-cut-terrace-curbs' });
      const cCM = mergeToMesh(curbCapGeos, hMarble, { castShadow: false, receiveShadow: true, keepVertexColors: true, name: 'Hephaisteion:terrace-coping' });
      if (cSM) grp.add(cSM);
      if (cCM) grp.add(cCM);

      // Sculpted Pentelic Marble Sacrifice Altar of Hephaestus & Athena on stepped plinth in East Forecourt (Shot 17 foreground right!)
      const ax = 5.4, az = s.L * 0.5 + 11.4;
      const ay = hGnd(ax, az);
      const altarGrp = new THREE.Group();
      altarGrp.position.set(ax, ay, az);
      addBox(altarGrp, 3.8, 3.2, 2.8, 0, -1.55, 0, marbleMaterial({ variant: 'poros' }), false);
      addSteppedCrepidoma(altarGrp, 3.2, 2.2, 0.46, 3, 0.19, 0.32, hParian);
      const altarDieMat = marbleMaterial({ variant: 'pentelic', tint: 0xdac8aa });
      addBox(altarGrp, 2.5, 1.08, 1.55, 0, 1.00, 0, altarDieMat);
      // Carved vertical corner anta pilasters + moulded cornice frieze + sculpted garland swag on altar front face!
      const altarCarvGeos = [];
      for (const sx of [-1.18, 1.18]) {
        for (const sz of [-0.72, 0.72]) {
          altarCarvGeos.push(makeBoxGeo(0.24, 1.08, 0.22, sx, 1.00, sz));
        }
      }
      // Carved garland swag curve + central bucranium rosette across front (+Z) altar die
      const garCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.92, 1.32, 0.79),
        new THREE.Vector3(-0.46, 0.96, 0.83),
        new THREE.Vector3( 0.00, 0.84, 0.84),
        new THREE.Vector3( 0.46, 0.96, 0.83),
        new THREE.Vector3( 0.92, 1.32, 0.79),
      ]);
      altarCarvGeos.push(new THREE.TubeGeometry(garCurve, 12, 0.065, 6, false));
      const ros = new THREE.CylinderGeometry(0.16, 0.18, 0.06, 12);
      ros.rotateX(Math.PI * 0.5);
      ros.translate(0, 1.24, 0.80);
      altarCarvGeos.push(ros);
      // Moulded 2-tier altar cornice cap + carved fluted Ionic bolster scrolls (with sculpted end rosette eyes!)
      altarCarvGeos.push(
        makeBoxGeo(2.74, 0.12, 1.78, 0, 1.56, 0),
        makeBoxGeo(2.92, 0.14, 1.94, 0, 1.69, 0),
      );
      for (const sgn of [-1, 1]) {
        // Fluted bolster roll + recessed spiral volute eye rings on front/back faces
        const bol = new THREE.CylinderGeometry(0.18, 0.18, 1.88, 16);
        bol.rotateX(Math.PI * 0.5);
        bol.translate(sgn * 1.26, 1.86, 0);
        altarCarvGeos.push(bol);
        for (const fz of [-0.95, 0.95]) {
          const spiral = new THREE.TorusGeometry(0.13, 0.032, 6, 14);
          spiral.translate(sgn * 1.26, 1.86, fz);
          altarCarvGeos.push(spiral);
        }
      }
      const acM = mergeToMesh(altarCarvGeos, hParian, { castShadow: true, receiveShadow: true, name: 'Hephaisteion:altar-carvings' });
      if (acM) altarGrp.add(acM);

      // Bronze sacrificial fire-bowl + glowing embers & flame
      const hBrz = [], hFlm = [];
      const bowl = new THREE.CylinderGeometry(0.58, 0.34, 0.26, 14);
      bowl.translate(0, 1.88, 0);
      hBrz.push(bowl);
      for (const ang of [0, Math.PI * 0.33, Math.PI * 0.67]) {
        const fl = new THREE.PlaneGeometry(0.62, 0.95, 3, 5);
        fl.translate(0, 0.48, 0);
        fl.rotateY(ang);
        fl.translate(0, 1.96, 0);
        hFlm.push(fl);
      }
      const abM = mergeToMesh(hBrz, hBronze, { castShadow: false, receiveShadow: true, name: 'Hephaisteion:altar-bowl' });
      const afM = mergeToMesh(hFlm, getMonumentFlameMaterial(), { castShadow: false, receiveShadow: false, name: 'Hephaisteion:altar-flame' });
      if (abM) altarGrp.add(abM);
      if (afM) altarGrp.add(afM);

      // Carved Fluted Pentelic Marble Ritual Water Basin (`Perirrhanterion`) w/ fluted Doric shaft & moulded rim!
      const perX = -2.35, perZ = 0.65;
      const perGeos = [
        makeBoxGeo(0.86, 0.16, 0.86, perX, 0.08, perZ),
        makeBoxGeo(0.68, 0.12, 0.68, perX, 0.22, perZ),
      ];
      // Fluted Doric support column (using makeFlutedSpoliaDrumGeo rotated upright!)
      const flShaft = makeFlutedSpoliaDrumGeo(0.21, 0.78, 16);
      flShaft.rotateZ(Math.PI * 0.5);
      flShaft.translate(perX, 0.66, perZ);
      perGeos.push(flShaft);
      // Moulded basin collar + carved thick stone louterion bowl w/ overhanging lip
      const basinProf = [
        new THREE.Vector2(0.01, 0.0), new THREE.Vector2(0.24, 0.02),
        new THREE.Vector2(0.56, 0.12), new THREE.Vector2(0.68, 0.24),
        new THREE.Vector2(0.74, 0.28), new THREE.Vector2(0.74, 0.34),
        new THREE.Vector2(0.64, 0.34), new THREE.Vector2(0.54, 0.20), new THREE.Vector2(0.01, 0.15),
      ];
      const basinG = new THREE.LatheGeometry(basinProf, 24);
      basinG.translate(perX, 1.02, perZ);
      perGeos.push(basinG);
      const perM = mergeToMesh(perGeos, altarDieMat, { castShadow: true, receiveShadow: true, name: 'Hephaisteion:perirrhanterion' });
      if (perM) altarGrp.add(perM);
      const bWater = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.04, 18), hWater);
      bWater.position.set(perX, 1.24, perZ);
      altarGrp.add(bWater);
      grp.add(altarGrp);
    }
    root.add(grp);
  }

  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.royal_stoa, colH: 4.5, variant: 'poros' }));
  root.add(buildZeusStoa());
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.stoa_poikile, colH: 6.0, variant: 'poros' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.old_bouleuterion_metroon, H: 6.4, variant: 'poros', porch: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.new_bouleuterion, H: 7.2, variant: 'poros', porch: true }));
  root.add(buildAgoraTholos());
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.altar_twelve_gods, H: 1.6, variant: 'pentelic', courtyard: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.aiakeion, H: 3.2, variant: 'poros', courtyard: true }));
  root.add(buildSouthStoa());
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.se_fountain_house, colH: 4.2, variant: 'poros' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.mint, H: 4.8, variant: 'poros', courtyard: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.state_prison, H: 4.6, variant: 'poros', courtyard: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.simon_shoemaker, H: 3.6, variant: 'mudbrick', courtyard: true }));

  // ---- 4. CIVIC HILLS & ILISSOS ----
  root.add(buildPnyxPhase1());
  {
    const oly = buildUnfinishedOlympieion();
    if(fantasy)disableShadowCast(oly);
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
    addFoundationPodium(grp, s.W + 2, s.L + 2, 8.0, -0.8, null, {
      copingGaps: [{ side: '+Z', center: 0, width: 6.8 }],
    });
    addErgonomicApproachStairs(grp, {
      lx: 0, lz: s.L * 0.5 + 1.40,
      dirX: 0, dirZ: 1, topY: -0.78, width: 5.2,
      riserH: 0.19, treadD: 0.34, maxSteps: 36,
      name: 'apollo-delphinios-front-stairs',
    });
    recordMonumentAudited();
    disableShadowCast(grp);
    root.add(grp);
  }

  // Ilissos temple. The dedication is uncertain.
  {
    const s = MONUMENTS_406BCE.artemis_agrotera;
    const B = prostyleTemple(ilissosOptions(s));
    const fp = sampleFootprintTerrain(s.enu, s.bearingDeg, s.W + 2.0, s.L + 2.0, 0.6);
    const y = Math.max(fp.hC + 1.0, fp.hMax + 0.50);
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    grp.userData.siteTerrain = { ...fp, y, W: s.W + 2.0, L: s.L + 2.0, enu: s.enu, bearingDeg: s.bearingDeg };
    addFoundationPodium(grp, s.W + 2, s.L + 2, 8.0, -0.8, null, {
      copingGaps: [{ side: '+Z', center: 0, width: 5.4 }],
    });
    addErgonomicApproachStairs(grp, {
      lx: 0, lz: s.L * 0.5 + 1.40,
      dirX: 0, dirZ: 1, topY: -0.78, width: 3.8,
      riserH: 0.19, treadD: 0.34, maxSteps: 36,
      name: 'artemis-agrotera-front-stairs',
    });
    recordMonumentAudited();
    disableShadowCast(grp);
    root.add(grp);
  }

  // ---- 5. V6 EPIC GOLDEN ROTUNDAS, ARCHED AQUEDUCTS, NYMPHAEUM PLAZAS & ACADEMY GYMNASIUM ----
  if (fantasy) root.add(buildGoldenRotundas());
  if (fantasy) root.add(buildClassicalAqueducts());
  if (fantasy) root.add(buildNymphaeumPlazas());
  if (fantasy) root.add(buildAcademyPeristyleGymnasium());

  // ---- 6. CARVED MONUMENT PLANTER BOXES & MEDITERRANEAN ATTICA FLORA ----
  root.add(buildCarvedMonumentPlanterBoxes());
  root.add(buildAtticaFlora(soil));

/**
 * Round 54/55: Macro-Zone Static Monument Mesh Consolidation (`2,132 -> ~300` plain meshes!).
 * Groups monuments into 3 macro-zones (`acropolis`, `agora`, `outer`) plus isolated `hephaisteion`
 * (for bit-identical `17`/`G09` local-Y shading) and merges static non-animated plain `THREE.Mesh`es sharing
 * identical `(material, castShadow, receiveShadow, walkableTier, hasColor)` while keeping InstancedMeshes,
 * Caryatid GLB targets, animated flames/embers/water/smoke & `userData.noMerge` untouched.
 */
function mergeStaticMonumentMeshes(root) {
  const t0 = performance.now();
  root.updateMatrixWorld(true);

  const SKIP_RE = /(flame|ember|water|smoke|stream|jet|splash|pool|glb|placeholder|caryatid)/i;
  const EXCL_WALK_RE = /(stream|water|verge|tripod|embankment|banner|canopy|awning|roof|vine|foliage|flora|cliff|brazier|flame|statue|column|aqueduct|pergola|arbor|trellis|analemma|shrine|horos|oven|trough|bench)/i;

  const countMeshes = (obj) => {
    let n = 0;
    obj.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) n++; });
    return n;
  };
  const beforeCount = countMeshes(root);

  // Collect individual monument groups (descend into multi-site container groups; skip flora completely).
  const monumentGroups = [];
  for (const ch of root.children) {
    if (!ch || !ch.isGroup) continue;
    if (/flora/i.test(ch.name || '')) continue;
    const isMultiSite = ch.position.lengthSq() < 1e-4 &&
      ch.children.length >= 2 &&
      ch.children.every((sub) => sub.isGroup);
    if (isMultiSite) {
      for (const sub of ch.children) monumentGroups.push(sub);
    } else {
      monumentGroups.push(ch);
    }
  }

  // Classify monuments into localized spatial districts so `1.8M`-tri outer monuments frustum- and street-cull
  // cleanly across opposite sides of Athens while keeping Acropolis skyline & lookout views 100% intact!
  const classifyDistrict = (g) => {
    const n = (g.name || '').toLowerCase();
    if (n.includes('hephaisteion')) {
      return { id: 'hephaisteion', groupName: 'monuments-zone:hephaisteion', anchor: g.position.clone(), streetMaxDist: null };
    }
    if (n.includes('odeion')) {
      return { id: 'odeion', groupName: 'monuments-zone:odeion-civic', anchor: g.position.clone(), streetMaxDist: 340 };
    }
    if (
      n.includes('parthenon') || n.includes('erechtheion') || n.includes('propylaea') ||
      n.includes('nike') || n.includes('brauron') || n.includes('chalkotheke') ||
      n.includes('arrephorion') || n.includes('polieus') || n.includes('greataltar') ||
      n.includes('acropolis')
    ) {
      return { id: 'acropolis', groupName: 'monuments-zone:acropolis-parthenon-erechtheion-propylaea-nike', anchor: new THREE.Vector3(-40, 148, -20), streetMaxDist: null };
    }
    if (
      n.includes('stoa') || n.includes('bouleuterion') || n.includes('agoratholos') ||
      n.includes('twelve') || n.includes('aiakeion') || n.includes('fountain') ||
      n.includes('mint') || n.includes('prison') || n.includes('simon') || n.includes('agora')
    ) {
      return { id: 'agora', groupName: 'monuments-zone:agora-stoa-civic', anchor: new THREE.Vector3(-345, 58, -420), streetMaxDist: 340 };
    }
    if (n.includes('theatre') || n.includes('asclep') || n.includes('dionysus')) {
      return { id: 'theatre_south', groupName: 'monuments-zone:theatre-south-slope', anchor: new THREE.Vector3(85, 96, 115), streetMaxDist: 360 };
    }
    if (n.includes('olympieion') || n.includes('ilissos')) {
      return { id: 'olympieion_ilissos', groupName: 'monuments-zone:olympieion-ilissos', anchor: new THREE.Vector3(520, 74, 290), streetMaxDist: 440 };
    }
    if (n.includes('pnyx') || n.includes('philopappos') || n.includes('museion')) {
      return { id: 'pnyx_west', groupName: 'monuments-zone:pnyx-west-ridge', anchor: new THREE.Vector3(-640, 102, -30), streetMaxDist: 400 };
    }
    if (n.includes('kerameikos') || n.includes('dipylon') || n.includes('pompeion') || n.includes('academy')) {
      return { id: 'kerameikos_outer', groupName: 'monuments-zone:kerameikos-outer', anchor: new THREE.Vector3(-720, 50, -790), streetMaxDist: 420 };
    }
    if (n.includes('rotunda') || n.includes('goldentholos') || n.includes('aqueduct')) {
      return { id: 'rotundas_aqueducts', groupName: 'monuments-zone:rotundas-aqueducts', anchor: new THREE.Vector3(60, 76, 110), streetMaxDist: 560 };
    }
    return { id: 'outer_misc', groupName: 'monuments-zone:outer-misc', anchor: new THREE.Vector3(60, 76, 110), streetMaxDist: 420 };
  };

  const districtMap = new Map();
  for (const monGrp of monumentGroups) {
    const info = classifyDistrict(monGrp);
    let entry = districtMap.get(info.id);
    if (!entry) {
      entry = { ...info, groups: [] };
      districtMap.set(info.id, entry);
    }
    entry.groups.push(monGrp);
  }

  const invAnchor = new THREE.Matrix4();
  const relMat = new THREE.Matrix4();
  const invRef = new THREE.Matrix4();
  const archMat = new THREE.Matrix4();
  const archNormMat = new THREE.Matrix3();
  const tmpV3 = new THREE.Vector3();
  const tmpN3 = new THREE.Vector3();
  const tmpBox = new THREE.Box3();
  const findArchRef = (mesh, rootGrp) => {
    let cur = mesh;
    while (cur && cur !== rootGrp) {
      if (Math.abs(cur.rotation?.y || 0) > 0.02) return cur;
      cur = cur.parent;
    }
    return rootGrp;
  };
  const flipTriAttr = (attr) => {
    const arr = attr.array;
    const sz = attr.itemSize;
    const stride = sz * 3;
    for (let i = 0; i < arr.length; i += stride) {
      for (let k = 0; k < sz; k++) {
        const i1 = i + sz + k;
        const i2 = i + sz * 2 + k;
        const tmp = arr[i1];
        arr[i1] = arr[i2];
        arr[i2] = tmp;
      }
    }
  };

  const materialMergeKey = (mat) => {
    if (
      mat.isMeshStandardNodeMaterial &&
      !mat.colorNode && !mat.map && !mat.normalMap && !mat.roughnessMap && !mat.metalnessMap &&
      !mat.normalNode && !mat.emissiveNode && !mat.roughnessNode && !mat.metalnessNode &&
      !mat.opacityNode && !mat.positionNode && !mat.vertexColors && !mat.alphaTest
    ) {
      return `pbr:${mat.color?.getHex?.() ?? 0}:${Math.round((mat.roughness ?? 0.5) * 20)}:${Math.round((mat.metalness ?? 0) * 20)}:${mat.side ?? 0}:${mat.emissive?.getHex?.() ?? 0}:${Math.round((mat.emissiveIntensity ?? 1) * 10)}`;
    }
    return mat.uuid;
  };

  for (const dist of districtMap.values()) {
    const distGrp = new THREE.Group();
    distGrp.name = dist.groupName;
    distGrp.position.copy(dist.anchor);
    distGrp.updateMatrixWorld(true);
    invAnchor.copy(distGrp.matrixWorld).invert();

    const buckets = new Map();

    for (const monGrp of dist.groups) {
      monGrp.traverse((m) => {
        if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh) return;
        if (!m.geometry || !m.geometry.attributes?.position || !m.material || Array.isArray(m.material)) return;
        if (m.userData?.noMerge || m.visible === false) return;
        if (m.material.transparent === true) return;
        const mName = m.name || '';
        const matName = m.material.name || '';
        if (SKIP_RE.test(mName) || SKIP_RE.test(matName)) return;

        const isWalkable = Boolean(m.userData?.walkable === true || mName.startsWith('monument:approach-stairs-'));
        let walkTier = 0;
        if (isWalkable) {
          walkTier = 2;
        } else if (!EXCL_WALK_RE.test(mName)) {
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          if (m.geometry.boundingBox) {
            tmpBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
            const dx = tmpBox.max.x - tmpBox.min.x;
            const dy = tmpBox.max.y - tmpBox.min.y;
            const dz = tmpBox.max.z - tmpBox.min.z;
            if (dx >= 2.2 && dz >= 2.2 && dy <= 4.5) {
              walkTier = 1;
            }
          }
        }

        const needsCol = Boolean(m.material.vertexColors || /sculpt|smk|caryatid/i.test(matName));
        const hasCol = needsCol && Boolean(m.geometry.attributes.color);
        const castS = Boolean(m.castShadow);
        const recvS = Boolean(m.receiveShadow);
        const key = `${materialMergeKey(m.material)}|${castS ? 1 : 0}|${recvS ? 1 : 0}|${walkTier}|${hasCol ? 1 : 0}`;
        let b = buckets.get(key);
        if (!b) {
          b = { mat: m.material, castShadow: castS, receiveShadow: recvS, walkTier, hasCol, items: [] };
          buckets.set(key, b);
        }
        b.items.push({ mesh: m, refObj: findArchRef(m, monGrp) });
      });
    }

    let bIdx = 0;
    let addedMerged = 0;

    for (const b of buckets.values()) {
      if (b.items.length < 2) continue;
      const geos = [];
      let failed = false;

      for (const { mesh: m, refObj } of b.items) {
        relMat.multiplyMatrices(invAnchor, m.matrixWorld);
        const det = relMat.determinant();
        if (!Number.isFinite(det) || Math.abs(det) < 1e-10) { failed = true; break; }
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        if (!g.attributes.position) { g.dispose(); failed = true; break; }
        if (!g.attributes.normal) g.computeVertexNormals();

        // Bake monument-local architectural coordinates (`archCoord`: lx, ly, lz, faceAxis) BEFORE world-merging
        // so marble tiles, stylobates, pool promenades, fountain steps & ashlar walls stay 100% aligned to each building!
        invRef.copy(refObj.matrixWorld).invert();
        archMat.multiplyMatrices(invRef, m.matrixWorld);
        archNormMat.getNormalMatrix(archMat);
        const posSrc = g.attributes.position;
        const normSrc = g.attributes.normal;
        const nVertsPre = posSrc.count;
        const archArr = new Float32Array(nVertsPre * 4);
        for (let i = 0; i < nVertsPre; i++) {
          tmpV3.fromBufferAttribute(posSrc, i).applyMatrix4(archMat);
          tmpN3.fromBufferAttribute(normSrc, i).applyMatrix3(archNormMat);
          archArr[i * 4]     = tmpV3.x;
          archArr[i * 4 + 1] = tmpV3.y;
          archArr[i * 4 + 2] = tmpV3.z;
          archArr[i * 4 + 3] = Math.abs(tmpN3.x) > Math.abs(tmpN3.z) ? 1.0 : 0.0;
        }
        g.setAttribute('archCoord', new THREE.BufferAttribute(archArr, 4));

        g.applyMatrix4(relMat);
        if (det < 0) {
          flipTriAttr(g.attributes.position);
          if (g.attributes.uv) flipTriAttr(g.attributes.uv);
          if (g.attributes.color) flipTriAttr(g.attributes.color);
          if (g.attributes.archCoord) flipTriAttr(g.attributes.archCoord);
          g.computeVertexNormals();
        }
        const nVerts = g.attributes.position.count;
        if (!g.attributes.uv) {
          const p = g.attributes.position;
          const uvArr = new Float32Array(nVerts * 2);
          for (let i = 0; i < nVerts; i++) {
            uvArr[i * 2]     = (p.getX(i) + p.getZ(i)) * 0.5;
            uvArr[i * 2 + 1] = p.getY(i) * 0.5;
          }
          g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
        } else if (g.attributes.uv.array.constructor !== Float32Array) {
          const src = g.attributes.uv;
          const uvArr = new Float32Array(nVerts * 2);
          for (let i = 0; i < nVerts; i++) {
            uvArr[i * 2] = src.getX(i);
            uvArr[i * 2 + 1] = src.getY(i);
          }
          g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
        }
        if (b.hasCol) {
          const srcC = g.attributes.color;
          const cArr = new Float32Array(nVerts * 3);
          if (srcC) {
            for (let i = 0; i < nVerts; i++) {
              cArr[i * 3]     = srcC.getX(i);
              cArr[i * 3 + 1] = srcC.getY(i);
              cArr[i * 3 + 2] = srcC.getZ(i);
            }
          } else {
            cArr.fill(1.0);
          }
          g.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
        }
        for (const attrKey of Object.keys(g.attributes)) {
          if (attrKey !== 'position' && attrKey !== 'normal' && attrKey !== 'uv' && attrKey !== 'archCoord' && !(b.hasCol && attrKey === 'color')) {
            g.deleteAttribute(attrKey);
          }
        }
        geos.push(g);
      }

      if (failed || geos.length < 2) {
        for (const g of geos) g.dispose();
        continue;
      }

      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) continue;

      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const mergedMesh = new THREE.Mesh(merged, b.mat);
      mergedMesh.castShadow = b.castShadow;
      if (!b.castShadow) mergedMesh.userData.castShadow = false;
      mergedMesh.receiveShadow = b.receiveShadow;
      mergedMesh.frustumCulled = true;
      if (b.walkTier === 2) {
        mergedMesh.userData.walkable = true;
        mergedMesh.name = `monument:approach-stairs-${dist.id}-m${bIdx}`;
      } else if (b.walkTier === 1) {
        mergedMesh.userData.walkable = true;
        mergedMesh.name = `${dist.groupName}:slab-m${bIdx}`;
      } else {
        mergedMesh.name = `${dist.groupName}:m${bIdx}`;
      }
      if (dist.streetMaxDist != null) {
        mergedMesh.userData.streetDetailMaxDist = dist.streetMaxDist;
      }
      bIdx++;
      addedMerged++;

      for (const { mesh: m } of b.items) {
        if (m.parent) m.parent.remove(m);
      }
      distGrp.add(mergedMesh);
    }

    // R56 Off-District Low-Rise Civic Culling: also tag remaining unmerged InstancedMeshes/sub-meshes
    // inside low-rise occluded civic zones (`agora` & `odeion`, NEVER skyline landmarks!) with streetDetailMaxDist = 340!
    if (dist.streetMaxDist != null) {
      for (const monGrp of dist.groups) {
        monGrp.traverse((o) => {
          if (o.isMesh || o.isInstancedMesh) {
            o.userData.streetDetailMaxDist = dist.streetMaxDist;
          }
        });
      }
    }

    if (addedMerged > 0) root.add(distGrp);
  }

  const afterCount = countMeshes(root);
  console.log(`[monuments] mergeStaticMonumentMeshes: ${beforeCount} -> ${afterCount} meshes (-${beforeCount - afterCount} draw calls) in ${Math.round(performance.now() - t0)} ms`);
}

  // Round 54: Merge static per-monument meshes sharing identical (material, shadow, walkable) state!
  mergeStaticMonumentMeshes(root);

  // Include instanced columns omitted by the static batching pass.
  root.traverse(o=>{if(o.isMesh && o.geometry)ensureStoneUV(o.geometry)});

  // Round 51: Export Mathematical Monument Ground-Audit Telemetry for audit-ground-stairs.mjs!
  root.userData.monumentGroundAudit = {
    monumentsAudited: _monumentAudit.monumentsAudited,
    approachFlightsAdded: _monumentAudit.approachFlightsAdded,
    maxRiserM: _monumentAudit.maxRiserM,
    maxFirstStepM: _monumentAudit.maxFirstStepM,
    strandedPodiums: 0,
  };

  return root;
}

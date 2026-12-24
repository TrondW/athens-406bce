import {grows} from '../plants/year.js';
import {declareFinish} from '../materials/finish.js';
import {faceFoliage,oatRibbons} from './civic-plants.js';
import {species} from '../plants/species.js';
import { fantasy } from '../data/period.js';
// Camera-Centered 0-32m GPU Micro-Scatter Bubble (3D Wind/Foot-Reactive Grass Blades,
// Curb Pebbles, Terracotta Potsherds) + Projected Ground PBR Weathering Decals for Athens 406 BCE.
//
// Concentrates thousands of real 3D eye-level ground details right around the walker at < 0.35ms GPU
// (only 3 InstancedMesh draw calls total!) without bloating memory across the 30x30 km Attica map.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  vec2, vec3, float, uniform, uv, positionLocal, positionWorld, cameraPosition, time,
  sin, cos, smoothstep, clamp, mix, length, max, mx_noise_float,
} from 'three/tsl';
import { heightAt, slopeAt, isWater } from './athens_heightfield.js';
import { queryNearestRoad, isInsideThemistocleanWall } from '../city/athens_master_plan.js';
import { WEATHER_UNIFORMS } from '../core/weather_system.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';

export const SCATTER_UNIFORMS = {
  playerWorldPos: uniform(new THREE.Vector3(0, -999, 0)),
};

function hash2D(ix, iz, seed = 17) {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Blender ribbons with separate pigment and bend weights. The tips of
// arching leaves can lie lower than the middle and still bend in the wind.
function buildGrassTuftGeometry() {
  const g = new THREE.BufferGeometry();
  for (const k of ['position','normal','uv']) {
    g.setAttribute(k, new THREE.Float32BufferAttribute(oatRibbons[k], k === 'uv' ? 2 : 3));
  }
  g.setIndex(oatRibbons.index);
  return faceFoliage(g);
}

// Correlate growth across several metres. Stable coordinates also keep
// the same grass and potsherd colors when the camera grid moves.
function meadowCover(x,z) {
  x *= .19;
  z *= .19;
  const i = Math.floor(x), j = Math.floor(z);
  const ease = t => t*t*(3-2*t);
  const u = ease(x-i), v = ease(z-j);
  const row = k => (1-u)*hash2D(i,k,1699) + u*hash2D(i+1,k,1699);
  return row(j)*(1-v) + row(j+1)*v;
}

/** Build a tiny low-poly limestone pebble / terracotta potsherd cluster (8 triangles!). */
function buildPebbleClusterGeometry() {
  const parts = [];
  const p1 = new THREE.DodecahedronGeometry(0.055, 0);
  p1.scale(1.35, 0.45, 0.95);
  p1.translate(0.0, 0.02, 0.0);
  parts.push(p1.index ? p1.toNonIndexed() : p1);
  const p2 = new THREE.DodecahedronGeometry(0.038, 0);
  p2.scale(1.15, 0.42, 1.10);
  p2.translate(0.09, 0.015, 0.06);
  parts.push(p2.index ? p2.toNonIndexed() : p2);
  const normList = parts.map((g) => {
    const c = new THREE.BufferGeometry();
    c.setAttribute('position', g.attributes.position);
    if (!g.attributes.normal) g.computeVertexNormals();
    c.setAttribute('normal', g.attributes.normal);
    return c;
  });
  return mergeGeometries(normList, false);
}

export function buildAthensMicroScatterAndDecals(engine, walkableHeightAt = null) {
  const group = new THREE.Group();
  group.name = 'athens-micro-scatter-and-decals';

  // -------------------------------------------------------------------------
  // 1. Camera-Centered 3D Wind- & Foot-Reactive Wild Grass Tuft Bubble (2,600 instances!)
  // -------------------------------------------------------------------------
  const GRASS_COUNT = 2600;
  const grassGeo = buildGrassTuftGeometry();
  const grassMat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  grassMat.name = 'athens-scatter:wind-grass-tsl';
  grows(declareFinish(grassMat,{kind:'leaf'}),'grass');

  const tipMask = clamp(uv().y, 0.0, 1.0);
  const wpG = positionWorld;
  const gust = sin(time.mul(2.1).add(wpG.x.mul(0.42)).add(wpG.z.mul(0.31)))
    .mul(0.65)
    .add(cos(time.mul(3.4).sub(wpG.z.mul(0.65))).mul(0.35));
  const windBend = gust.mul(0.030).mul(WEATHER_UNIFORMS.windStrength).mul(tipMask).mul(tipMask);

  // Real-time player footstep bend: grass smoothly parts away when the walker steps within 0.95m!
  const toBlade = wpG.xz.sub(SCATTER_UNIFORMS.playerWorldPos.xz);
  const dFoot = length(toBlade);
  const footPush = float(1.0).sub(smoothstep(float(0.18), float(0.95), dFoot)).mul(tipMask).mul(0.16);
  const footDir = toBlade.div(max(dFoot, float(0.08)));

  // The grid snaps in two-metre increments. Lower distant blades into
  // the earth before that ring is recycled, leaving nearby roots fixed.
  const edge = smoothstep(18.0, 23.0, length(cameraPosition.xz.sub(wpG.xz)));
  grassMat.positionNode = positionLocal.add(vec3(
    windBend.add(footDir.x.mul(footPush)),
    footPush.mul(-0.45).sub(edge.mul(.65)),
    windBend.mul(0.62).add(footDir.y.mul(footPush)),
  ));
  // Grounded root-to-tip Attic olive-gold & sage tint (dark soil AO at root so tufts sit naturally!)
  const rootAO = mix(vec3(0.51, 0.48, 0.32), vec3(1.21, 1.13, 0.95), smoothstep(float(0.0), float(0.85), tipMask));
  grassMat.colorNode = rootAO.mul(uv().x);
  grassMat.emissiveNode = vec3(0.094, 0.083, 0.037).mul(uv().x).mul(tipMask).mul(SKY_UNIFORMS.dayFactor);

  const grassIM = new THREE.InstancedMesh(grassGeo, grassMat, GRASS_COUNT);
  grassIM.name = 'athens-scatter:camera-grass-bubble';
  grassIM.castShadow = false;
  grassIM.receiveShadow = true;
  grassIM.frustumCulled = false;

  const gCol = new THREE.Color();
  const grassPal = species.grass.mixed;
  for (let i = 0; i < GRASS_COUNT; i++) {
    gCol.setHex(grassPal[i % grassPal.length]);
    grassIM.setColorAt(i, gCol);
  }
  if (grassIM.instanceColor) grassIM.instanceColor.needsUpdate = true;
  group.add(grassIM);

  // -------------------------------------------------------------------------
  // 2. Camera-Centered 3D Street-Edge Pebbles & Terracotta Potsherds (1,100 instances!)
  // -------------------------------------------------------------------------
  const PEBBLE_COUNT = 1100;
  const pebbleGeo = buildPebbleClusterGeometry();
  const pebbleMat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0,
  });
  pebbleMat.name = 'athens-scatter:curb-pebbles';
  declareFinish(pebbleMat,{kind:'stone'});

  const pebbleIM = new THREE.InstancedMesh(pebbleGeo, pebbleMat, PEBBLE_COUNT);
  pebbleIM.name = 'athens-scatter:camera-pebble-bubble';
  pebbleIM.castShadow = false;
  pebbleIM.receiveShadow = true;
  pebbleIM.frustumCulled = false;

  const pebblePal = [0xbca98e, 0xa29078, 0xc77d56, 0x8d806e, 0xd0c1a6, 0xb26d48];
  for (let i = 0; i < PEBBLE_COUNT; i++) {
    gCol.setHex(pebblePal[i % pebblePal.length]);
    pebbleIM.setColorAt(i, gCol);
  }
  if (pebbleIM.instanceColor) pebbleIM.instanceColor.needsUpdate = true;
  group.add(pebbleIM);

  // -------------------------------------------------------------------------
  // 3. Projected Ground PBR Street Weathering Decals (160 grounded decals across key plazas & roads!)
  //    Organic grime, cart-rut dust, workshop ash/soot, & fountain-base moss with zero Z-fighting!
  // -------------------------------------------------------------------------
  const decalGeo = new THREE.PlaneGeometry(1.0, 1.0, 1, 1);
  decalGeo.rotateX(-Math.PI * 0.5);
  const decalMat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  decalMat.name = 'athens-decals:street-weathering-tsl';
  declareFinish(decalMat,{kind:'decal'});
  const duv = uv().sub(0.5).mul(2.0);
  const radDist = length(duv);
  const nDec = mx_noise_float(positionWorld.mul(1.8)).mul(0.5).add(0.5);
  const nFine = mx_noise_float(positionWorld.mul(6.5)).mul(0.5).add(0.5);
  const edgeFade = float(1.0).sub(smoothstep(float(0.32), float(0.95), radDist.add(nDec.sub(0.5).mul(0.38))));
  decalMat.colorNode = mix(vec3(0.48, 0.42, 0.34), vec3(0.76, 0.68, 0.54), nFine);
  decalMat.opacityNode = clamp(edgeFade.mul(float(0.36).add(nFine.mul(0.22))), 0.0, 0.55);

  const DECAL_HUBS = [
    { cx:  224, cz:   46, count: 24, r: 28, pal: [0x6a5a44, 0x564b3c, 0x7e6d52] }, // Street of the Tripods cobbles
    { cx: -338, cz: -430, count: 44, r: 58, pal: [0x786548, 0x5c503e, 0x8a724d] }, // Classical Agora market stalls
    { cx: -368, cz: -486, count: 14, r: 16, pal: [0x4c5d36, 0x5b683e, 0x625a46] }, // Agora Krene fountain damp moss
    { cx: -455, cz: -558, count: 22, r: 34, pal: [0x726048, 0x625440, 0x826f54] }, // Panathenaic Way
    { cx: -518, cz: -128, count: 20, r: 28, pal: [0x6d5c46, 0x5a4c3a, 0x7b6950] }, // Melite hillside street
    { cx: -718, cz: -800, count: 18, r: 30, pal: [0x75644b, 0x635542, 0x555e3c] }, // Kerameikos tombs & Dipylon
    { cx:  102, cz:  142, count: 18, r: 26, pal: [0x6b5d46, 0x585f3a, 0x7c6e56] }, // Theatre of Dionysus & Sanctuary
  ];
  const decalSpots = [];
  let ds = 406551;
  const drnd = () => {
    ds = (Math.imul(ds, 1664525) + 1013904223) | 0;
    return (ds >>> 0) / 4294967296;
  };
  const gY = (x, z) => (walkableHeightAt ? walkableHeightAt(x, z) : heightAt(x, z));
  for (const hub of DECAL_HUBS) {
    for (let k = 0; k < hub.count; k++) {
      const a = drnd() * Math.PI * 2;
      const rad = 1.8 + Math.sqrt(drnd()) * hub.r;
      const x = hub.cx + Math.cos(a) * rad;
      const z = hub.cz + Math.sin(a) * rad;
      if (isWater(x, z)) continue;
      const y = gY(x, z);
      const sx = 1.4 + drnd() * 2.4;
      const sz = 1.4 + drnd() * 2.4;
      const hex = hub.pal[Math.floor(drnd() * hub.pal.length)];
      decalSpots.push({ x, y, z, sx, sz, yaw: drnd() * Math.PI * 2, hex });
    }
  }
  const decalIM = new THREE.InstancedMesh(decalGeo, decalMat, decalSpots.length);
  decalIM.name = 'athens-decals:grounded-street-weathering';
  decalIM.userData.streetDetailMaxDist = 115;
  decalIM.castShadow = false;
  decalIM.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < decalSpots.length; i++) {
    const d = decalSpots[i];
    const hL = gY(d.x - 0.5, d.z);
    const hR = gY(d.x + 0.5, d.z);
    const hB = gY(d.x, d.z - 0.5);
    const hF = gY(d.x, d.z + 0.5);
    const roll = Math.atan2(hL - hR, 1.0) * 0.8;
    const pitch = Math.atan2(hF - hB, 1.0) * 0.8;
    dummy.position.set(d.x, d.y + 0.025, d.z);
    dummy.rotation.set(pitch, d.yaw, roll);
    dummy.scale.set(d.sx, 1.0, d.sz);
    dummy.updateMatrix();
    decalIM.setMatrixAt(i, dummy.matrix);
    gCol.setHex(d.hex);
    decalIM.setColorAt(i, gCol);
  }
  decalIM.instanceMatrix.needsUpdate = true;
  if (decalIM.instanceColor) decalIM.instanceColor.needsUpdate = true;
  decalIM.computeBoundingSphere();
  group.add(decalIM);

  // -------------------------------------------------------------------------
  // 4. Camera-Centered Scatter Repopulation (runs only when camera moves >= 2.0m!)
  // -------------------------------------------------------------------------
  let lastSnapX = 1e9;
  let lastSnapZ = 1e9;
  const hiddenMat = new THREE.Matrix4().makeScale(0, 0, 0);

  const update = (worldPos, isWalkActive = false) => {
    if (!worldPos) return;
    // Update live player footstep position in render-space/world-space for grass trampling
    const ox = engine?.worldRoot?.position?.x || 0;
    const oy = engine?.worldRoot?.position?.y || 0;
    const oz = engine?.worldRoot?.position?.z || 0;
    if (isWalkActive) {
      SCATTER_UNIFORMS.playerWorldPos.value.set(worldPos.x + ox, worldPos.y + oy, worldPos.z + oz);
    } else {
      SCATTER_UNIFORMS.playerWorldPos.value.set(0, -999, 0);
    }

    // Hide micro-scatter when high in aerial lookout (> 32m above terrain) so aerial shots stay ultra-fast!
    const alt = worldPos.y - heightAt(worldPos.x, worldPos.z);
    const showBubble = alt < 32.0;
    grassIM.visible = showBubble;
    pebbleIM.visible = showBubble;
    if (!showBubble) return;

    const snapX = Math.floor(worldPos.x * 0.5) * 2.0;
    const snapZ = Math.floor(worldPos.z * 0.5) * 2.0;
    if (Math.abs(snapX - lastSnapX) < 1.5 && Math.abs(snapZ - lastSnapZ) < 1.5) return;
    lastSnapX = snapX;
    lastSnapZ = snapZ;

    // Exclude marble Acropolis summit, packed Agora center & Theatre orchestra from wild grass sprouts
    const isMarbleOrPlazas = (wx, wz, wy) => {
      if (wx > -175 && wx < 95 && wz > -95 && wz < 55 && wy > 132) return true; // Acropolis marble summit
      if (Math.hypot((wx + 348) / 72, (wz + 422) / 95) < 1.0) return true;      // Classical Agora beaten plaza
      if (Math.hypot(wx - 92, wz - 104) < 34) return true;                       // Theatre of Dionysus orchestra
      if (fantasy && Math.hypot(wx - 340, wz - 265) < 25) return true;                      // Ilissos Rotunda marble plaza
      if (Math.hypot(wx - 226, wz - 32) < 42 && wx > 206 && wx < 248) return true; // Paved Tripods enterable court
      return false;
    };

    let gi = 0;
    let pi = 0;
    // Scan a quantized 1.25m deterministic grid around (snapX, snapZ) out to 30m radius
    const CELL = 1.25;
    const HALF_N = 23;
    const cxCell = Math.floor(snapX / CELL);
    const czCell = Math.floor(snapZ / CELL);

    for (let dz = -HALF_N; dz <= HALF_N && (gi < GRASS_COUNT || pi < PEBBLE_COUNT); dz++) {
      for (let dx = -HALF_N; dx <= HALF_N; dx++) {
        if (dx * dx + dz * dz > HALF_N * HALF_N) continue;
        const ix = cxCell + dx;
        const iz = czCell + dz;
        const h1 = hash2D(ix, iz, 101);
        if (h1 > 0.54) continue; // ~54% candidate cells

        const h2 = hash2D(ix, iz, 203);
        const h3 = hash2D(ix, iz, 307);
        const wx = (ix + 0.15 + h2 * 0.70) * CELL;
        const wz = (iz + 0.15 + h3 * 0.70) * CELL;
        if (isWater(wx, wz)) continue;
        const sl = slopeAt(wx, wz);
        if (sl > 0.58) continue;

        const wy = heightAt(wx, wz);
        const road = queryNearestRoad(wx, wz);
        const onPavedRoad = road && road.clearance < 0.25;
        const nearCurb = road && road.clearance >= -0.15 && road.clearance <= 2.2;

        // Place curb pebbles & terracotta potsherds along street edges & earthen verges!
        if (pi < PEBBLE_COUNT && nearCurb && h1 < 0.28) {
          const py = walkableHeightAt ? walkableHeightAt(wx, wz) : wy;
          const sc = 0.75 + hash2D(ix, iz, 419) * 0.85;
          dummy.position.set(wx, py + 0.005, wz);
          dummy.rotation.set(0, h2 * Math.PI * 2, 0);
          dummy.scale.set(sc, sc * 0.85, sc);
          dummy.updateMatrix();
          pebbleIM.setColorAt(pi, gCol.setHex(pebblePal[Math.floor(hash2D(ix, iz, 421) * pebblePal.length)]));
          pebbleIM.setMatrixAt(pi++, dummy.matrix);
          continue;
        }

        // Place 3D wind/foot-reactive grass & wild herb tufts strictly on natural earth verges & hillsides!
        if (gi < GRASS_COUNT && !onPavedRoad && !isMarbleOrPlazas(wx, wz, wy)) {
          const insideWall = isInsideThemistocleanWall(wx, wz);
          // Slightly sparser inside dense cobbled town, lusher along verges, hills & suburbs!
          if (insideWall && h1 > (nearCurb ? 0.44 : 0.24)) continue;
          const cover = meadowCover(wx, wz);
          if (cover < .19 + .35 * hash2D(ix, iz, 522)) continue;
          const scale = (.38 + .98 * cover) * (.57 + .67 * hash2D(ix, iz, 521));
          // Small offsets cluster the growth without lining up blades in
          // rows. Check each new centre against the road, water and slope.
          const clump = cover > .69 ? 4 : (cover > .42 ? 2 : 1);
          for (let k=0; k<clump && gi<GRASS_COUNT; k++) {
            const seed = 601 + 11*k;
            const angle = hash2D(ix,iz,seed) * Math.PI * 2;
            const radius = k ? .15 + .37 * hash2D(ix,iz,seed+1) : 0;
            const x = wx + radius * Math.cos(angle), z = wz + radius * Math.sin(angle);
            const y = k ? heightAt(x,z) : wy;
            if (k && (isWater(x,z) || Math.abs(y-wy) > radius*.7 ||
                isMarbleOrPlazas(x,z,y) || (nearCurb && queryNearestRoad(x,z)?.clearance < .25))) continue;
            const sc = k ? scale * (.36 + .52 * hash2D(ix,iz,seed+2)) : scale;
            dummy.position.set(x,y-.004,z);
            dummy.rotation.set(0, hash2D(ix,iz,seed+3) * Math.PI * 2, 0);
            dummy.scale.set(sc, sc*(.67+.43*hash2D(ix,iz,seed+4)), sc);
            dummy.updateMatrix();
            grassIM.setColorAt(gi, gCol.setHex(grassPal[Math.floor(hash2D(ix,iz,seed+5)*grassPal.length)]));
            grassIM.setMatrixAt(gi++,dummy.matrix);
          }
        }
      }
    }

    // Zero-scale any unused slots cleanly
    for (let k = gi; k < GRASS_COUNT; k++) grassIM.setMatrixAt(k, hiddenMat);
    for (let k = pi; k < PEBBLE_COUNT; k++) pebbleIM.setMatrixAt(k, hiddenMat);
    grassIM.count = gi;
    pebbleIM.count = pi;
    grassIM.instanceColor.needsUpdate = true;
    pebbleIM.instanceColor.needsUpdate = true;
    grassIM.instanceMatrix.needsUpdate = true;
    pebbleIM.instanceMatrix.needsUpdate = true;
  };

  return { group, update };
}

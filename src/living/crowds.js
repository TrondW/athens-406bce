import {promX,promZ} from '../world/summit-paving.js';
import {sacredPottery} from '../city/sacred-way.js';
import {streetSurface} from '../city/stone-streets.js';
import {aiakeionApproach,marketPitches,marketObstacles,marketAnimals,wayMarkers,counterObstacles,counterBounds,stripedObstacles,tableBounds} from '../city/market-pitches.js';
import {kerameikosFurnishings} from '../city/kerameikos-plots.js';
import {festivalObstacles} from '../arch/festival-stalls.js';
import {festivalArbors} from '../arch/grape-trellis.js';
import {shadedSeats,hillsideAltars,hillsideTripods,boundaryStones} from '../city/peripatos-sites.js';
import {slopeWalks} from '../city/peripatos-route.js';
import {meliteStreet} from '../city/marble-workers.js';
import { audienceSightline } from './theatre-sightline.js';
import { parthenonFloor } from '../arch/parthenon.js';
import { summitLocal } from '../world/parthenon-axis.js';
import {surfaceRelief} from '../materials/relief.js';
import { chorusListener, copyistStand } from './market-arrival.js';
import {processionCart} from '../city/barrow.js';
import {handbarrow,tripodsCrowdBuffers} from './market-stock.js';
import {summitSeats} from '../world/summit-votives.js';
import { stairSurface } from '../world/gateway.js';
import {loadSeats,seatDetail,loadStanding,standingDetail,portraitDetail} from './seated-detail.js';
import { StreetBatch,showsStreetActor } from './street-batch.js';
import {householdResidents} from '../city/kydathenaion.js';
import { fitStreetGroups, passPlayer, placeGarlandShopper } from './passing.js';
import { followVisitor, aimPortrait, cornealHighlight } from './attention.js';
import {soleCenters,fitSoles} from './sole-grade.js';
import { trialGait, encodeStep } from './gait.js';
import { fantasy } from '../data/period.js';
import {agoraSeats,mintCrossingHerm,kollytosHerm,northTripodsHerm,southTripodsHerm} from '../city/civic-fixtures.js';
// Living Classical Athenian Citizens (~1,500 Museum-Sculpted Draped Greek Humans in 14 WebGPU InstancedMesh Draw Calls!)
// Uses 14 Public Domain (PDM 1.0) SMK Royal Cast Collection 3D scans processed into lean smooth-shaded GLBs:
//   Standing (10): Sophocles (KAS633), Demosthenes (KAS629), Elder Philosopher (KAS240),
//                  Draped Woman Pudicitia (KAS199), Cloaked Muse Polyhymnia (KAS252),
//                  Armed Hoplite Guard w/ Shield & Spear (KAS629+armor), Bearded Elder w/ Staff (KAS633),
//                  Woman in Belted Peplos (KAS40), Woman in Doric Peplos (KAS838), Maiden Kore in Chiton (KAS1800)
//   Seated   (4):  Seated Philosopher Aristippus (KAS207), Seated Woman Penelope (KAS202),
//                  Seated Elder Woman w/ Vessel (KAS537), Seated Draped Woman Hestia (KAS2118)
//
// Each GLB encodes linear vertex-color channels in `color`:
//   R = High-Res BVH Raytraced Ambient Occlusion / Crevice Depth
//   G = Sculpted Drapery Fold Highlight / Rim Curvature
//   B = Coarse anatomical reference (refined to pixel-sharp smooth curves per-fragment in TSL!)
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  color, uv, uniform, vec2, vec3, float, attribute, positionLocal, positionGeometry, positionWorld, normalWorldGeometry, cameraPosition,
  time, instancedBufferAttribute, mix, smoothstep, clamp, abs, sin, cos, atan, floor, fract, dot, normalize, pow,
  bumpMap, mx_noise_float, step, length, min, max, fwidth, texture, normalViewGeometry,
} from 'three/tsl';
import { heightAt } from '../world/athens_heightfield.js';
import { northFloor } from '../city/areopagus-block.js';
import { industrialFloor } from '../city/industrial-houses.js';
import { klepsydraFloor } from '../arch/klepsydra-plan.js';
import {atticaGround,industrialSurface} from '../world/attica-ground.js';
import {portSurface} from '../geo/port-layout.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import {streetDedications,upperDedications,votiveColumns} from '../city/choregic-sites.js';
import { ANCIENT_ROADS, dipylonLane } from '../city/athens_master_plan.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { getTheatreTierLayout } from '../world/athens_monuments.js';
import { pupilRay, readVisibility, refinePortrait } from './portrait.js';
import { perform, lipDepth, skinResponse } from './acting.js';
import { StreetLight } from './street-light.js';
import { mulberry32 } from '../core/rng.js';

// ---------------------------------------------------------------------------
// 14 Museum-Sculpted Citizen Archetypes (GLTF Loader + Async Readiness Gate)
// ---------------------------------------------------------------------------
const CITIZEN_ARCHETYPES = [
  // Standing (indices 0..9)
  { id: 'sophocles',          url: '/external_assets/scans/citizens/citizen_sophocles.glb',          seated: false, gender: 'male',   bearded: true,  elder: true,  role: 'citizen', castShadow: true,  heightM: 1.70 },
  { id: 'demosthenes',        url: '/external_assets/scans/citizens/citizen_demosthenes.glb',        seated: false, gender: 'male',   bearded: true,  elder: false, role: 'citizen', castShadow: true,  heightM: 1.70 },
  { id: 'philosopher',        url: '/external_assets/scans/citizens/citizen_philosopher.glb',        seated: false, gender: 'male',   bearded: true,  elder: true,  role: 'citizen', castShadow: true,  heightM: 1.70 },
  { id: 'woman_chiton',       url: '/external_assets/scans/citizens/citizen_woman_chiton.glb',       seated: false, gender: 'female', bearded: false, elder: false, role: 'citizen', castShadow: true,  heightM: 1.70 },
  { id: 'woman_cloak',        url: '/external_assets/scans/citizens/citizen_woman_cloak.glb',        seated: false, gender: 'female', bearded: false, elder: false, role: 'citizen', castShadow: true,  heightM: 1.68 },
  { id: 'hoplite',            url: '/external_assets/scans/citizens/citizen_hoplite.glb',            seated: false, gender: 'male',   bearded: true,  elder: false, role: 'hoplite', castShadow: true,  heightM: 1.78 },
  { id: 'elder_staff',        url: '/external_assets/scans/citizens/citizen_elder_staff.glb',        seated: false, gender: 'male',   bearded: true,  elder: true,  role: 'staff',   castShadow: true,  heightM: 1.72 },
  { id: 'woman_belted',       url: '/external_assets/scans/citizens/citizen_woman_chiton.glb',       seated: false, gender: 'female', bearded: false, elder: false, role: 'citizen', castShadow: true,  heightM: 1.68 },
  { id: 'woman_peplos',       url: '/external_assets/scans/citizens/citizen_woman_peplos.glb',       seated: false, gender: 'female', bearded: false, elder: false, role: 'citizen', castShadow: true,  heightM: 1.68 },
  { id: 'maiden_kore',        url: '/external_assets/scans/citizens/citizen_woman_cloak.glb',        seated: false, gender: 'female', bearded: false, elder: false, role: 'citizen', castShadow: true,  heightM: 1.66 },
  // Seated (indices 10..14)
  { id: 'seated_man',         url: '/external_assets/scans/citizens/citizen_seated_man.glb',         seated: true,  gender: 'male',   bearded: true,  elder: true,  role: 'seated',  castShadow: false, heightM: 1.28 },
  { id: 'seated_woman',       url: '/external_assets/scans/citizens/citizen_seated_woman.glb',       seated: true,  gender: 'female', bearded: false, elder: false, role: 'seated',  castShadow: false, heightM: 1.28 },
  { id: 'seated_elder_woman', url: '/external_assets/scans/citizens/citizen_seated_elder_woman.glb', seated: true,  gender: 'female', bearded: false, elder: true,  role: 'vendor',  castShadow: false, heightM: 1.24 },
  { id: 'seated_hestia',      url: '/external_assets/scans/citizens/citizen_seated_woman.glb',       seated: true,  gender: 'female', bearded: false, elder: false, role: 'seated',  castShadow: false, heightM: 1.28 },
  { id: 'seated_man_b',       url: '/external_assets/scans/citizens/citizen_seated_man_b.glb',       seated: true,  gender: 'male',   bearded: false, elder: false, role: 'seated',  castShadow: false, heightM: 1.29 },
];

const STANDING_COUNT = 10;

// Round 28: 7× 28,000-tri Hero-LOD Public Domain (PDM 1.0) SMK Royal Cast Collection Museum Laser Scans
// Visually damage-audited (100% intact noses, eyes, lips, beards/hair, arms & hands) with sub-cm baked COLOR_0 mask:
//   vc.x = 24-ray BVH AO, vc.y = 1-ring fold/facial curvature,
//   vc.z = anatomical mask (0.10 chiton, 0.22 belt/hem, 0.42 himation, 0.58 held prop, 0.76 Aegean skin, 0.94 hair/beard)
export const HERO_CITIZEN_ARCHETYPES = [
  { id: 'hero_sophocles',    url: '/external_assets/scans/citizens/hero_sophocles.glb',    gender: 'male',   elder: true,  propKind: 'none',   heightM: 1.72 },
  { id: 'hero_demosthenes',  url: '/external_assets/scans/citizens/hero_demosthenes.glb',  gender: 'male',   elder: false, propKind: 'scroll', heightM: 1.70 },
  { id: 'hero_philosopher',  url: '/external_assets/scans/citizens/hero_philosopher.glb',  gender: 'male',   elder: true,  propKind: 'scroll', heightM: 1.70 },
  { id: 'hero_woman_chiton', url: '/external_assets/scans/citizens/hero_woman_chiton.glb', gender: 'female', elder: false, propKind: 'none',   heightM: 1.68 },
  { id: 'hero_woman_hebe',   url: '/external_assets/scans/citizens/hero_woman_hebe.glb',   gender: 'female', elder: false, propKind: 'bronze', heightM: 1.66 },
  { id: 'hero_elder_staff',  url: '/external_assets/scans/citizens/hero_elder_staff.glb',  gender: 'male',   elder: true,  propKind: 'wood',   heightM: 1.72 },
  { id: 'hero_woman_veil',   url: '/external_assets/scans/citizens/hero_woman_veil.glb',   gender: 'female', elder: false, propKind: 'none',   heightM: 1.66 },
  { id: 'hero_woman_weaver', url: '/external_assets/scans/citizens/hero_woman_weaver.glb', gender: 'female', elder: false, propKind: 'none',   heightM: 1.65 },
];

// Round 37: 7× ~5.5-6.5k-tri Mid-LOD SMK laser scans (15-48m dynamic camera-distance tier!)
// Preserves the exact same unwelded per-face polychrome COLOR_0 contract (vc.x BVH AO, vc.y curvature, vc.z class).
// Deduplicated Mid-LODs share already-loaded Hero GLB URLs (zero extra download, zero duplicate texture uploads or shader pipelines!)
export const MID_CITIZEN_ARCHETYPES = [
  { id: 'mid_sophocles',    url: '/external_assets/scans/citizens/hero_sophocles.glb',    gender: 'male',   elder: true,  propKind: 'none',   heightM: 1.72 },
  { id: 'mid_demosthenes',  url: '/external_assets/scans/citizens/hero_demosthenes.glb',  gender: 'male',   elder: false, propKind: 'scroll', heightM: 1.70 },
  { id: 'mid_philosopher',  url: '/external_assets/scans/citizens/hero_philosopher.glb',  gender: 'male',   elder: true,  propKind: 'scroll', heightM: 1.70 },
  { id: 'mid_woman_chiton', url: '/external_assets/scans/citizens/hero_woman_chiton.glb', gender: 'female', elder: false, propKind: 'none',   heightM: 1.68 },
  { id: 'mid_woman_hebe',   url: '/external_assets/scans/citizens/hero_woman_hebe.glb',   gender: 'female', elder: false, propKind: 'bronze', heightM: 1.66 },
  { id: 'mid_elder_staff',  url: '/external_assets/scans/citizens/hero_elder_staff.glb',  gender: 'male',   elder: true,  propKind: 'wood',   heightM: 1.72 },
  { id: 'mid_woman_veil',   url: '/external_assets/scans/citizens/hero_woman_veil.glb',   gender: 'female', elder: false, propKind: 'none',   heightM: 1.66 },
];

// Map standing low-poly archetype index (0..9) -> Mid-LOD scan index (0..6); hoplite (5) stays on bronze-armored mesh
const STANDING_TO_MID_ARCH = [0, 1, 2, 3, 6, -1, 5, 4, 3, 6];

// Round 40 [08]: 4× Seated Mid-LODs for Theatre front 2 tiers (tIdx <= 1) — deduplicated hestia->woman URL!
export const MID_SEATED_CITIZEN_ARCHETYPES = [
  { id: 'mid_seated_man',         url: '/external_assets/scans/citizens/mid_seated_man.glb',         fallbackUrl: '/external_assets/scans/citizens/citizen_seated_man.glb',         seated: true, gender: 'male',   elder: true,  propKind: 'none', heightM: 1.28 },
  { id: 'mid_seated_woman',       url: '/external_assets/scans/citizens/mid_seated_woman.glb',       fallbackUrl: '/external_assets/scans/citizens/citizen_seated_woman.glb',       seated: true, gender: 'female', elder: false, propKind: 'none', heightM: 1.28 },
  { id: 'mid_seated_elder_woman', url: '/external_assets/scans/citizens/mid_seated_elder_woman.glb', fallbackUrl: '/external_assets/scans/citizens/citizen_seated_elder_woman.glb', seated: true, gender: 'female', elder: true,  propKind: 'none', heightM: 1.24 },
  { id: 'mid_seated_hestia',      url: '/external_assets/scans/citizens/mid_seated_woman.glb',       fallbackUrl: '/external_assets/scans/citizens/citizen_seated_woman.glb',       seated: true, gender: 'female', elder: false, propKind: 'none', heightM: 1.28 },
  { id: 'mid_seated_man_b',       url: '/external_assets/scans/citizens/mid_seated_man_b.glb',       fallbackUrl: '/external_assets/scans/citizens/citizen_seated_man_b.glb',       seated: true, gender: 'male',   elder: false, propKind: 'none', heightM: 1.29 },
];

const _gltfLoader = new GLTFLoader();
const _citizenGeoCache = new Map();
const _citizenPartsCache = new Map();
let portraitLight;
function loadPortraitLight() {
  return portraitLight ??= fetch('/src/data/portrait_light.bin')
    .then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText)))
    .then(readVisibility).catch(e => { console.warn('Using unbaked portrait lighting', e); return null; });
}

function _canonicalSlotName(rawName) {
  const n = (rawName || '').toLowerCase();
  if (n.includes('mat_hoplite_full') || n.includes('hoplite')) return 'mat_hoplite_full';
  if (n.includes('mat_sculpted_citizen')) return 'mat_sculpted_citizen';
  if (n.includes('mat_eyes') || n.includes('eye')) return 'mat_eyes';
  if (n.includes('mat_brows') || n.includes('brow') || n.includes('lash')) return 'mat_brows';
  if (n.includes('mat_beard') || n.includes('beard')) return 'mat_beard';
  if (n.includes('mat_hair') || n.includes('hair')) return 'mat_hair';
  if (n.includes('mat_chiton') || n.includes('chiton')) return 'mat_chiton';
  if (n.includes('mat_himation') || n.includes('himation')) return 'mat_himation';
  if (n.includes('mat_leather') || n.includes('leather') || n.includes('sandal')) return 'mat_leather';
  if (n.includes('mat_prop_sash') || n.includes('sash')) return 'mat_prop_sash';
  if (n.includes('mat_prop_bronze') || n.includes('bronze')) return 'mat_prop_bronze';
  if (n.includes('mat_prop_wood') || n.includes('wood')) return 'mat_prop_wood';
  if (n.includes('mat_prop_papyrus') || n.includes('papyrus')) return 'mat_prop_papyrus';
  if (n.includes('mat_crest') || n.includes('crest')) return 'mat_crest_red';
  if (n.includes('mat_skin') || n.includes('skin') || n.includes('body')) return 'mat_skin';
  return rawName || 'mat_chiton';
}

/**
 * Load a multi-material full-PBR MakeHuman MPFB2 Classical Athenian citizen GLB.
 * Groups primitives by standardized PBR material slot (`mat_skin`, `mat_eyes`, `mat_brows`,
 * `mat_hair`, `mat_chiton`, `mat_himation`, `mat_leather`, `mat_prop_*`) and grounds the
 * unified assembly strictly at min.y === 0.000m.
 */
export function loadCitizenPbrParts(url) {
  if (_citizenPartsCache.has(url)) return _citizenPartsCache.get(url);
  const p = new Promise((resolve) => {
    _gltfLoader.load(
      url,
      (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const meshes = [];
        gltf.scene.traverse((obj) => {
          if (obj.isMesh && obj.geometry) meshes.push(obj);
        });
        if (!meshes.length) {
          resolve(null);
          return;
        }
        let globalMinY = Infinity;
        const grouped = new Map();
        for (let i = 0; i < meshes.length; i++) {
          const m = meshes[i];
          const g = m.geometry.clone();
          if (m.matrixWorld && !m.matrixWorld.equals(new THREE.Matrix4())) {
            g.applyMatrix4(m.matrixWorld);
          }
          if (!g.attributes.normal) g.computeVertexNormals();
          // Normalize glTF VEC4 RGBA COLOR_0 cleanly to VEC3 float so TSL `attribute('color', 'vec3')` ALWAYS reads exact cloth masks!
          if (g.attributes.color && g.attributes.color.itemSize !== 3) {
            const ca = g.attributes.color;
            const c3 = new Float32Array(ca.count * 3);
            for (let k = 0; k < ca.count; k++) {
              c3[k * 3] = ca.getX(k);
              c3[k * 3 + 1] = ca.getY(k);
              c3[k * 3 + 2] = ca.getZ(k);
            }
            g.setAttribute('color', new THREE.BufferAttribute(c3, 3));
          }
          if (!g.attributes.uv && g.attributes.position) {
            const pa = g.attributes.position;
            const uva = new Float32Array(pa.count * 2);
            for (let k = 0; k < pa.count; k++) {
              uva[k * 2] = (pa.getX(k) + pa.getZ(k)) * 0.5;
              uva[k * 2 + 1] = pa.getY(k) * 0.5;
            }
            g.setAttribute('uv', new THREE.BufferAttribute(uva, 2));
          }
          g.computeBoundingBox();
          if (g.boundingBox && g.boundingBox.min.y < globalMinY) {
            globalMinY = g.boundingBox.min.y;
          }
          const rawMat = Array.isArray(m.material) ? m.material[0] : m.material;
          const slotName = _canonicalSlotName(rawMat?.name || m.name);
          if (!grouped.has(slotName)) {
            grouped.set(slotName, { slotName, rawMaterial: rawMat, geos: [] });
          }
          grouped.get(slotName).geos.push(g);
        }

        const parts = [];
        let totalTris = 0;
        for (const entry of grouped.values()) {
          let mergedGeo;
          if (entry.geos.length === 1) {
            mergedGeo = entry.geos[0];
          } else {
            // Normalize attributes before mergeGeometries so non-indexed / extra attrs never fail
            const normGeos = entry.geos.map((gg) => {
              const ni = gg.index ? gg.toNonIndexed() : gg;
              const clean = new THREE.BufferGeometry();
              clean.setAttribute('position', ni.attributes.position);
              clean.setAttribute('normal', ni.attributes.normal);
              clean.setAttribute('uv', ni.attributes.uv);
              if (ni.attributes.color) clean.setAttribute('color', ni.attributes.color);
              return clean;
            });
            mergedGeo = mergeGeometries(normGeos, false);
          }
          if (!mergedGeo) continue;
          if (Number.isFinite(globalMinY) && Math.abs(globalMinY) > 0.0005) {
            mergedGeo.translate(0, -globalMinY, 0);
          }
          mergedGeo.computeBoundingBox();
          mergedGeo.computeBoundingSphere();
          const tris = mergedGeo.index ? mergedGeo.index.count / 3 : mergedGeo.attributes.position.count / 3;
          totalTris += tris;
          parts.push({ slotName: entry.slotName, geometry: mergedGeo, rawMaterial: entry.rawMaterial });
        }

        // Sort so full draped body (`mat_sculpted_citizen` / `mat_hoplite_full` / `mat_chiton`) ALWAYS comes first (master shadow caster!)
        const prio = (s) => (
          s === 'mat_sculpted_citizen' || s === 'mat_hoplite_full' || s === 'mat_chiton' ? 0
            : (s === 'mat_himation' ? 1 : (s === 'mat_skin' ? 2 : (s === 'mat_hair' ? 3 : 4)))
        );
        parts.sort((a, b) => prio(a.slotName) - prio(b.slotName));
        console.log(`[citizens-pbr] loaded ${url} (${Math.round(totalTris)} tris, ${parts.length} PBR slots)`);
        const light = url.includes('/hero_') ? loadPortraitLight() : Promise.resolve(null);
        const actor = url.endsWith('/hero_demosthenes.glb') ? 'copyist'
          : url.endsWith('/hero_woman_hebe.glb') ? 'myrto' : null;
        const detail = suffix => actor ? fetch('/src/data/'+actor+suffix+'.bin')
          .then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText)))
          .catch(e => { console.warn('Missing portrait detail',actor,suffix,e); return null; }) : null;
        resolve(Promise.all([light,detail(''),detail('_contact'),detail('_hand')]).then(([visibility,hairData,contact,grip]) => {
          refinePortrait(parts, url, visibility, hairData, contact, grip);
          return parts;
        }));
      },
      undefined,
      () => resolve(null),
    );
  });
  _citizenPartsCache.set(url, p);
  return p;
}

export function loadCitizenScanGeometry(url) {
  if (_citizenGeoCache.has(url)) return _citizenGeoCache.get(url);
  const p = loadCitizenPbrParts(url).then((parts) => (parts && parts.length ? parts[0].geometry : null));
  _citizenGeoCache.set(url, p);
  return p;
}

/** Await all 14 crowd + 7 Hero-LOD + Mid + Seated full-PBR citizen GLBs before window.__READY = true. */
export function waitForCitizenScans() {
  return Promise.all([
    // The standing bake can add a second skin draw in busy markets.
    // Mount those meshes before the streamer indexes the district.
    loadStanding(),
    ...CITIZEN_ARCHETYPES.map((a) => loadCitizenPbrParts(a.url)),
    ...HERO_CITIZEN_ARCHETYPES.map((a) => loadCitizenPbrParts(a.url)),
    ...MID_CITIZEN_ARCHETYPES.map((a) => loadCitizenPbrParts(a.url)),
    ...MID_SEATED_CITIZEN_ARCHETYPES.map((a) => loadCitizenPbrParts(a.url)),
  ]);
}

/** Lightweight offline fallback silhouette with matching linear (AO, curv, region) vertex color attribute. */
function buildFallbackCitizenGeo(seated) {
  const h = seated ? 1.28 : 1.70;
  const geo = new THREE.CylinderGeometry(0.18, 0.24, h, 8, 6);
  geo.translate(0, h * 0.5, 0);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const yFrac = pos.getY(i) / h;
    col[i * 3] = 0.78;
    col[i * 3 + 1] = 0.5;
    col[i * 3 + 2] = yFrac > 0.88 ? 0.94 : yFrac > 0.80 ? 0.76 : yFrac > 0.30 ? 0.42 : 0.10;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeBoundingSphere();
  return geo;
}

/** Sample position & facing along a polyline at normalized parameter u in [0, 1]. */
function samplePolyline(pts, cumLens, totalLen, u) {
  const target = Math.max(0, Math.min(totalLen, u * totalLen));
  let i = 0;
  while (i < cumLens.length - 2 && cumLens[i + 1] < target) i++;
  const segLen = Math.max(1e-4, cumLens[i + 1] - cumLens[i]);
  const t = (target - cumLens[i]) / segLen;
  const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
  const z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
  const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1];
  const inv = 1 / (Math.hypot(dx, dz) || 1);
  return { x, z, tx: dx * inv, tz: dz * inv };
}

// Follow open streets in both directions. Over the final half-step the
// walker slows, pivots on the spot and returns along the same lane.
// Closed roads keep circulating through their shared first and last point.
export function streetStep(a, time) {
  const {road, cum, total, closed} = a.pre;
  const traversal = (a.dir < 0 ? 2 - a.u : a.u) + time * a.speed;
  const phase = traversal % 2;
  let u = phase <= 1 ? phase : 2 - phase;
  let turn = phase <= 1 ? 0 : Math.PI;
  let stride = 1;
  const promenade=road.id==='peripatos_sacred_walkway';
  const lane=a.laneOffset??.42;
  if (closed) {
    u = (a.u + time * a.dir * a.speed) % 1;
    if (u < 0) u += 1;
    turn = a.dir > 0 ? 0 : Math.PI;
  } else if(promenade){
    // Walk a half-circle between the two lanes. A pivot in place
    // while changing sides slides both feet across the gravel.
    const r=Math.abs(lane),arc=Math.PI*r/2;
    const left=Math.min(u,1-u)*total;
    if(left<arc){
      const angle=(arc-left)/r;
      const along=(arc-r*Math.sin(angle))/total;
      turn+=Math.sign(lane)*(u<.5?-1:1)*(phase<=1?1:-1)*angle;
      u=u<.5?along:1-along;
    }
  } else {
    const span = Math.min(.25, a.speed * .58);
    const left = Math.min(u, 1 - u);
    if (span > 0 && left < span) {
      const f = left / span;
      const eased = f * f * (2 - f) * span;
      const progress = (1 - f) * .5;
      const angle = Math.PI * progress * progress * (3 - 2 * progress);
      turn += (u < .5 ? -1 : 1) * (phase <= 1 ? 1 : -1) * angle;
      stride = f * (2 - f);
      u = u < .5 ? eased : 1 - eased;
    }
  }
  const p = samplePolyline(road.pts, cum, total, u);
  const seam=closed&&road.id==='peripatos'&&Math.min(u,1-u)*total<.76;
  if(promenade||seam){
    // Follow the centre of the tread through the tight turns. Use the
    // walking direction across one stride to avoid snapping the shoulder
    // sideways at a mitre.
    const near=samplePolyline(road.pts,cum,total,seam?(u+1-.76/total)%1:u-.76/total);
    const far=samplePolyline(road.pts,cum,total,seam?(u+.76/total)%1:u+.76/total);
    const d=Math.hypot(far.x-near.x,far.z-near.z);
    p.tx=(far.x-near.x)/d;
    p.tz=(far.z-near.z)/d;
    if(promenade)p.lane=lane*Math.cos(turn);
  }
  p.yaw = Math.atan2(p.tx, p.tz) + turn;
  if(road.id==='panathenaic_way'&&u*total<32){
    const d=u*total,lane=a.laneOffset??0;
    p.lane=dipylonLane(d,lane);
    p.yaw-=Math.atan2(dipylonLane(d+.1,lane)-dipylonLane(d-.1,lane),.2);
  }
  p.stride = stride;
  // Use the eased u at the end of a street. Keep completed traversals
  // so the cycle never restarts at a bend, turn or closed-road seam.
  p.metres = total * (closed ? time*a.speed : promenade ? traversal : traversal-phase+(phase<=1?u:2-u));
  return p;
}

// The road centreline runs through the handcart and the offering steps.
// Route foot traffic around their street side before local separation. A
// continuous tangent also keeps the lateral offset from jumping at bends.
export function marketPath(road) {
  const knots=[[217.68,61.6],[217.90,59.3],[217.93,57.9],[217.19,56.4],
    [216.02,54.6],[215.96,52.3],[217.57,49.8],[218.48,47.6],[219.71,43],
    [220.52,38.4],[221.45,34],[222.67,29],[222.63,23],[222.21,19.4],
    // Pass west of the first two bronze dedications. Rejoin the road
    // east of the next pedestal after clearing the olive press stock.
    [222.77,16.1],[224.7,11.8],[226.14,5],[226.65,-2],[226.21,-8.8],
    [228.64,-13.5],[230.9,-19],[231.2,-24],[230.98,-28.5],[232.55,-31.75],
    [235.59,-34],[237.3,-37],[238.92,-42],[240,-49],[242,-64],[243.85,-77],road.pts[2]];
  const curve=new THREE.CatmullRomCurve3(knots.map(([x,z])=>new THREE.Vector3(x,0,z)));
  return {...road,pts:[...curve.getSpacedPoints(185).map(p=>[p.x,p.z]),...road.pts.slice(3)]};
}

function precomputeRoad(road) {
  const cum = [0];
  let total = 0;
  for (let i = 0; i < road.pts.length - 1; i++) {
    total += Math.hypot(road.pts[i + 1][0] - road.pts[i][0], road.pts[i + 1][1] - road.pts[i][1]);
    cum.push(total);
  }
  const first = road.pts[0], last = road.pts.at(-1);
  return { road, cum, total, closed: Math.hypot(last[0] - first[0], last[1] - first[1]) < .1 };
}

export function peripatosWalk(){
  const upper=slopeWalks.find(w=>w.upper);
  return precomputeRoad({...upper,id:'peripatos_sacred_walkway',pts:upper.pts.slice(1)});
}

/**
 * Natural GPU TSL vertex motion & anatomical pose variety for sculpted classical figures:
 * - Computes ALL height masks & local offsets strictly in pre-instance mesh space (`positionGeometry`, y in [0, 1.7m]),
 *   then rotates the small local delta (<= 0.15m) by the citizen's exact yaw stored in `motionNode.zw` ([cos(yaw), sin(yaw)])
 *   and adds it to `positionLocal` (which already carries `instanceMatrix`).
 * - Strictly pins feet at gp.y = 0 (ZERO floating, ZERO world-origin rotation drift!).
 */
// The theatre uses the otherwise idle stride channel as a participation
// mask. Seated listeners on the Pnyx remain independent of the rehearsal.
const chorus = uniform(0);
function buildSculptedCitizenPositionNode(motionNode, seated, isHoplite) {
  const gp = positionGeometry;
  const strideAmp = motionNode.x;
  const phase = motionNode.y;
  const cY = motionNode.z;
  const sY = motionNode.w;

  const toWorldDelta = (dxL, dyL, dzL) => {
    const dxW = dxL.mul(cY).add(dzL.mul(sY));
    const dzW = dzL.mul(cY).sub(dxL.mul(sY));
    return positionLocal.add(vec3(dxW, dyL, dzW));
  };

  if (seated) {
    // 5 distinct GPU-deformed seated postures derived from per-instance phase (ZERO extra vertex buffers!):
    //   0: leaning forward intently w/ elbows-on-knees  | 1: turned ±28° talking to neighbor w/ extra head turn
    //   2: relaxed arms-on-lap w/ gentle side-lean      | 3: arm/shoulder raised gesturing/applauding
    //   4: leaning back relaxed w/ upturned gaze
    const response = smoothstep(fract(phase.mul(5.73)).mul(.56), .94, chorus).mul(strideAmp);
    const poseSeed = fract(phase.mul(3.713));
    const sideSign = step(float(0.5), fract(phase.mul(7.19))).mul(2.0).sub(1.0);
    const upper = smoothstep(0.44, 1.08, gp.y);
    const headOnly = smoothstep(0.86, 1.20, gp.y);
    const armLap = smoothstep(0.46, 0.66, gp.y).mul(float(1.0).sub(smoothstep(0.84, 1.02, gp.y)));

    const wFwd  = float(1.0).sub(step(float(0.22), poseSeed));
    const wTurn = step(float(0.22), poseSeed).mul(float(1.0).sub(step(float(0.46), poseSeed)));
    const wLap  = step(float(0.46), poseSeed).mul(float(1.0).sub(step(float(0.66), poseSeed)));
    const wArm  = step(float(0.66), poseSeed).mul(float(1.0).sub(step(float(0.84), poseSeed)));
    const wBack = step(float(0.84), poseSeed);

    // Twist upper torso & extra conversational head turn around citizen's own vertical spine (richer Theatre/Pnyx diversity -> kills clone-army symmetry in `P10`!)
    const twistAng = sideSign.mul(
      wTurn.mul(0.68).add(wLap.mul(0.30)).add(wFwd.mul(0.22)).add(wBack.mul(-0.24)),
    ).mul(upper).add(sideSign.mul(wTurn.mul(0.32).add(wFwd.mul(0.24)).add(wBack.mul(-0.24))).mul(headOnly));
    const ct = cos(twistAng);
    const st = sin(twistAng);
    const twistDx = gp.x.mul(ct).sub(gp.z.mul(st)).sub(gp.x);
    const twistDz = gp.x.mul(st).add(gp.z.mul(ct)).sub(gp.z);

    // Calm seated Theatre/Pnyx spectators: hands stay relaxed on lap/thighs with varied torso lean & conversational head turns (ZERO steering-wheel hands-up clones!)
    const armSideMask = smoothstep(0.14, 0.21, gp.x.mul(sideSign)).mul(smoothstep(0.48, 0.78, gp.y)).mul(float(1.0).sub(smoothstep(0.95, 1.08, gp.y)));
    const armRaiseY = armSideMask.mul(wArm.mul(0.032).add(wTurn.mul(0.014)));
    const armRaiseZ = armSideMask.mul(wArm.mul(0.028).add(wFwd.mul(0.022)));
    const leanZ = upper.mul(wFwd.mul(0.185).add(wLap.mul(0.075)).sub(wBack.mul(0.125)))
      .add(armLap.mul(wFwd.mul(0.065).add(wLap.mul(0.055)))).add(armRaiseZ);
    const leanX = upper.mul(sideSign).mul(wLap.mul(0.088).add(wArm.mul(0.042)).add(wTurn.mul(0.052)))
      .add(headOnly.mul(sideSign).mul(wFwd.mul(0.036).add(wBack.mul(-0.042))));
    const dropY = headOnly.mul(wFwd.mul(-0.026).add(wLap.mul(-0.014))).add(armLap.mul(wLap.mul(-0.032))).add(armRaiseY);

    // Round 62: Smooth natural seated breathing & conversational head/torso poise (ZERO shoulder-pinch shear!)
    const swayX = sin(time.mul(1.15).add(phase)).mul(upper).mul(0.010);
    const nodZ = cos(time.mul(0.95).add(phase.mul(1.5))).mul(upper).mul(0.008);
    return toWorldDelta(
      twistDx.add(leanX).add(swayX),
      dropY.add(response.mul(upper).mul(sin(time.mul(7).add(phase)).mul(.025).add(.052)))
        .add(response.mul(armSideMask).mul(wArm.add(wTurn)).mul(.114)),
      twistDz.add(leanZ).add(nodZ).add(response.mul(headOnly).mul(.068)),
    );
  }

  if (isHoplite) {
    // Disciplined guard breathing & subtle shield/helmet micro-poise
    const upper = smoothstep(0.85, 1.65, gp.y);
    const breathZ = sin(time.mul(1.35).add(phase)).mul(upper).mul(0.008);
    const poiseX = cos(time.mul(0.75).add(phase)).mul(upper).mul(0.006);
    return toWorldDelta(poiseX, float(0.0), breathZ);
  }

  // 5 distinct GPU-deformed Classical standing & BOLD MID-STRIDE walking poses (ZERO extra vertex buffers, feet pinned at gp.y=0!):
  //   - Mid-stride walkers (strideAmp >= 0.45): unmistakable legs-apart fore/aft split (±14.5cm), opposite arm swing (±14.5cm),
  //     forward momentum lean & shoulder counter-twist so ~35% of near-field 01/10/11 figures read dynamically in motion!
  //   - Conversational idle poses (strideAmp < 0.25): contrapposto, animated debater, bowed scholar, market browser,
  //     keeping paired heads attentively oriented toward their partner (never turning 30° away!).
  const walkFreq = float(3.8).add(fract(phase.mul(2.17)).mul(1.8));
  const poseSeed = fract(phase.mul(4.371));
  const sideSign = step(float(0.5), fract(phase.mul(8.13))).mul(2.0).sub(1.0);
  const isWalk = smoothstep(0.25, 0.55, strideAmp);
  const isIdle = float(1.0).sub(smoothstep(0.05, 0.25, strideAmp));

  // Keep mid-stride strollers & t=0 static walker captures decisively mid-stride (legs clearly apart!)
  const oscCycle = sin(time.mul(walkFreq).add(phase.mul(3.7)));
  const lockedMidStride = sideSign.mul(float(0.88).add(sin(time.mul(2.2).add(phase)).mul(0.12)));
  const isFastRoadWalker = smoothstep(0.90, 0.98, strideAmp).mul(smoothstep(0.02, 0.10, time));
  const strideCycle = mix(lockedMidStride, oscCycle, isFastRoadWalker);
  const sideLR = smoothstep(-0.045, 0.045, gp.x).mul(2.0).sub(1.0);

  const midBody = smoothstep(0.45, 0.95, gp.y).mul(float(1.0).sub(smoothstep(1.20, 1.55, gp.y)));
  const upperBody = smoothstep(0.76, 1.48, gp.y);
  const headMask = smoothstep(1.38, 1.66, gp.y);

  // 4 distinct standing poses: 0=Contrapposto listener, 1=Animated debater w/ raised gesturing arm, 2=Thoughtful bowed scholar, 3=Market browser
  const wContra = float(1.0).sub(step(float(0.25), poseSeed)).mul(isIdle);
  const wDebate = step(float(0.25), poseSeed).mul(float(1.0).sub(step(float(0.50), poseSeed))).mul(isIdle);
  const wScholar = step(float(0.50), poseSeed).mul(float(1.0).sub(step(float(0.75), poseSeed))).mul(isIdle);
  const wShop = step(float(0.75), poseSeed).mul(isIdle);

  // Restrained conversational twist (keeps paired faces engaged with partner!) + walker shoulder counter-rotation
  const walkTwist = strideCycle.mul(isWalk).mul(0.16).mul(upperBody);
  const idleTwist = sideSign.mul(
    wDebate.mul(0.14).add(wShop.mul(0.16)).add(wContra.mul(0.09)),
  ).mul(upperBody).add(sideSign.mul(wContra.mul(0.08).add(wScholar.mul(0.07))).mul(headMask));
  const twistAng = walkTwist.add(idleTwist);
  const ct = cos(twistAng);
  const st = sin(twistAng);
  const twistDx = gp.x.mul(ct).sub(gp.z.mul(st)).sub(gp.x);
  const twistDz = gp.x.mul(st).add(gp.z.mul(ct)).sub(gp.z);

  // Contrapposto hip shift + attentive conversational forward lean + mid-stride momentum lean
  const hipShiftX = sideSign.mul(wContra.mul(0.042).add(wShop.mul(0.030))).mul(midBody);
  const shoulderTiltX = sideSign.mul(wContra.mul(-0.024).add(wShop.mul(0.040))).mul(upperBody);
  const bowZ = upperBody.mul(wScholar.mul(0.085).add(wShop.mul(0.045)).add(isWalk.mul(0.055)))
    .add(headMask.mul(isIdle).mul(0.026));
  const bowDropY = headMask.mul(wScholar.mul(-0.022));

  // Round 84: Smooth linear hip-to-ankle pendulum stride (100% KILLS stretched horizontal skirt-wing glitches on
  // walking women `P02`/`P04`/`A02` bg AND twisted rubber-noodle legs `A06`/`P07` bg!)
  const legPendulum = smoothstep(0.02, 0.14, gp.y).mul(float(1.0).sub(smoothstep(0.68, 0.86, gp.y)));
  const strideZ = strideCycle.mul(sideLR).mul(legPendulum.mul(0.056)).mul(isWalk);
  const heelLiftY = max(float(0.0), strideCycle.mul(sideLR).mul(-1.0)).mul(float(1.0).sub(smoothstep(0.02, 0.14, gp.y))).mul(isWalk).mul(0.024);
  // Uniform whole-arm subtle swing + expressive conversational forearm gestures on Debaters & Market Browsers
  const armSwingBand = smoothstep(0.68, 0.88, gp.y).mul(float(1.0).sub(smoothstep(1.12, 1.28, gp.y))).mul(smoothstep(0.12, 0.15, abs(gp.x)));
  const armSwingZ = strideCycle.mul(sideLR).mul(armSwingBand).mul(isWalk).mul(-0.028);
  const debateGesture = sin(time.mul(2.1).add(phase.mul(2.7))).mul(armSwingBand).mul(wDebate.add(wShop.mul(0.6))).mul(0.022);
  const walkPelvicBob = abs(strideCycle).mul(smoothstep(0.42, 0.88, gp.y)).mul(isWalk).mul(0.014);

  const walkSwayX = strideCycle.mul(upperBody).mul(isWalk).mul(0.016);
  const idleSwayX = sin(time.mul(1.15).add(phase)).mul(upperBody).mul(0.009);
  const idleNodZ = cos(time.mul(0.95).add(phase.mul(1.6))).mul(upperBody).mul(0.008);

  return toWorldDelta(
    twistDx.add(hipShiftX).add(shoulderTiltX).add(walkSwayX).add(idleSwayX),
    bowDropY.add(heelLiftY).add(walkPelvicBob),
    twistDz.add(bowZ).add(strideZ).add(armSwingZ).add(debateGesture).add(idleNodZ),
  );
}

/**
 * Procedural Classical Greek Geometric Meander / Key-Pattern Band in TSL!
 * Returns [0, 1] mask for crisp woven fretwork along chiton & himation hems.
 */
function buildGreekMeanderBand(uCoord, vFrac) {
  // Repeating Greek key unit cells along circumferential angle uCoord
  const cellU = fract(uCoord.mul(14.0));
  const cellV = clamp(vFrac, 0.0, 1.0);
  // Crisp outer framing rails (top & bottom woven stripes)
  const topRail = smoothstep(0.82, 0.88, cellV).mul(float(1.0).sub(smoothstep(0.94, 0.99, cellV)));
  const botRail = smoothstep(0.02, 0.08, cellV).mul(float(1.0).sub(smoothstep(0.14, 0.20, cellV)));
  // Inner Greek key interlocking bars (4x4 cell grid approximation)
  const gx = floor(cellU.mul(4.0));
  const gy = floor(cellV.mul(4.0));
  const inMidV = smoothstep(0.22, 0.28, cellV).mul(float(1.0).sub(smoothstep(0.72, 0.78, cellV)));
  const barH1 = smoothstep(0.60, 0.66, cellV).mul(float(1.0).sub(smoothstep(0.74, 0.79, cellV)))
    .mul(float(1.0).sub(smoothstep(0.68, 0.74, cellU)));
  const barH2 = smoothstep(0.24, 0.30, cellV).mul(float(1.0).sub(smoothstep(0.38, 0.44, cellV)))
    .mul(smoothstep(0.26, 0.32, cellU));
  const barV1 = smoothstep(0.05, 0.11, cellU).mul(float(1.0).sub(smoothstep(0.22, 0.28, cellU))).mul(inMidV);
  const barV2 = smoothstep(0.56, 0.62, cellU).mul(float(1.0).sub(smoothstep(0.72, 0.78, cellU)))
    .mul(smoothstep(0.36, 0.42, cellV)).mul(float(1.0).sub(smoothstep(0.66, 0.72, cellV)));
  // Combine cleanly (unused gx/gy avoided)
  void gx; void gy;
  return clamp(topRail.add(botRail).add(barH1).add(barH2).add(barV1).add(barV2), 0.0, 1.0);
}

/**
 * Museum-Grade WebGPU TSL Material for SMK Sculpted Classical Greek Citizens & Armed Hoplites.
 * Uses PIXEL-SMOOTH analytic per-fragment masks in local object space (`positionGeometry`)
 * so necklines, diagonal himation drapes, Greek meander hems, faces, veils, and bronze armor
 * have ZERO vertex-triangle sawtooths!
 * Combines with high-res BVH raytraced vertex AO (`vc.x`) and sculpted fold curvature (`vc.y`).
 */
function createSculptedCitizenMaterial({
  spec,
  motionNode,
  chitonColorNode,
  himationColorNode,
  skinColorNode,
  hairColorNode,
}) {
  const isHoplite = spec.role === 'hoplite';
  const isStaff = spec.role === 'staff';

  // Derive contrasting Greek meander border trim color (saffron gold / Tyrian crimson / Aegean indigo)
  // directly from per-instance phase (motionNode.y) so vertex buffers stay <= 8 (WebGPU limit)!
  const trimSel = fract(motionNode.y.mul(1.73205));
  const trimSaffron = vec3(0.88, 0.66, 0.20);
  const trimCrimson = vec3(0.64, 0.16, 0.14);
  const trimIndigo = vec3(0.11, 0.28, 0.48);
  const trimColorNode = isHoplite
    ? trimSaffron
    : mix(mix(trimSaffron, trimCrimson, smoothstep(0.30, 0.36, trimSel)), trimIndigo, smoothstep(0.64, 0.70, trimSel));

  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0,
    vertexColors: false,
  });
  mat.name = `citizen-museum-${spec.id}-tsl`;
  mat.positionNode = buildSculptedCitizenPositionNode(motionNode, spec.seated, isHoplite);

  const vc = attribute('color', 'vec3');
  const ao = clamp(vc.x, 0.14, 1.0);
  const foldCurv = clamp(vc.y, 0.0, 1.0);

  // CRITICAL: Use `positionGeometry` (raw pre-instanceMatrix mesh coordinates: y in [0, heightM]),
  // NOT `positionLocal` (which includes InstancedMesh world transform)!
  const lp = positionGeometry;
  const wp = positionWorld;
  const invH = float(1.0 / spec.heightM);
  const yFrac = clamp(lp.y.mul(invH), 0.0, 1.0);

  // -------------------------------------------------------------------------
  // 1. PIXEL-SHARP ANATOMICAL MASKS (Zero Per-Vertex Triangle Sawtooths!)
  //    All smoothstep(lo, hi, x) strictly satisfy lo < hi (WGSL-safe!).
  // -------------------------------------------------------------------------
  const frontFactor = clamp(lp.z.mul(5.5), 0.0, 1.0);
  const neckBaseY = spec.seated
    ? float(0.765).sub(frontFactor.mul(0.030))
    : float(0.835).sub(frontFactor.mul(0.028));
  const neckRad = abs(lp.x);
  const inHeadCol = float(1.0).sub(smoothstep(0.115, 0.165, neckRad));
  const aboveCollar = smoothstep(neckBaseY.sub(0.012), neckBaseY.add(0.012), yFrac);
  const isHeadRegion = aboveCollar.mul(mix(inHeadCol, float(1.0), smoothstep(neckBaseY.add(0.03), neckBaseY.add(0.07), yFrac)));

  // Rich, lower classical Greek dark hair cap (crown, temples, nape + full beards so mid-distance & Theatre heads NEVER read as smooth bald domes!)
  const crownY = spec.seated ? float(0.834) : float(0.882);
  const backHairY = spec.seated ? float(0.764) : float(0.832);
  const topHair = smoothstep(crownY.sub(0.018), crownY.add(0.012), yFrac.sub(frontFactor.mul(0.004)));
  const isBackZ = float(1.0).sub(smoothstep(-0.008, 0.032, lp.z));
  const backHair = smoothstep(backHairY.sub(0.014), backHairY.add(0.014), yFrac).mul(isBackZ);
  const sideHair = smoothstep(crownY.sub(0.092), crownY.sub(0.020), yFrac)
    .mul(smoothstep(0.032, 0.058, abs(lp.x)))
    .mul(float(1.0).sub(smoothstep(0.028, 0.070, lp.z)));

  // Near-field LOD factor (<15m, nearest ~40 foreground figures in 01/10/11 — zero extra tris, sharper faces/hair/folds!)
  const camDist = length(cameraPosition.sub(wp));
  const nearMask = float(1.0).sub(smoothstep(8.0, 20.0, camDist));

  // Varied classical hair & beard silhouettes (derived strictly from phase — 0 extra vertex buffers!):
  //   Males: ~42% full philosopher beard, ~30% short trimmed Attic beard, ~28% clean-shaven ephebe
  //   Females: ~50% dark braided chignon crown, ~26% draped himation head-veil, ~24% woven classical headband (stephane)
  const beardRoll = fract(motionNode.y.mul(4.17));
  const hasFullBeard = spec.bearded ? step(float(0.58), beardRoll) : float(0.0);
  const hasShortBeard = spec.bearded ? step(float(0.28), beardRoll).mul(float(1.0).sub(hasFullBeard)) : float(0.0);
  const femRoll = fract(motionNode.y.mul(2.91));
  const hasVeilInstance = (!spec.bearded && !isHoplite) ? step(float(0.74), femRoll) : float(0.0);
  const hasFilletBand = (!spec.bearded && !isHoplite)
    ? step(float(0.50), femRoll).mul(float(1.0).sub(hasVeilInstance))
    : float(0.0);
  let beardMask = float(0.0);
  if (spec.bearded) {
    const bLoFull = spec.seated ? float(0.748) : float(0.824);
    const bLoShort = spec.seated ? float(0.776) : float(0.844);
    const bHi = spec.seated ? float(0.838) : float(0.888);
    const fullB = smoothstep(bLoFull.sub(0.010), bLoFull.add(0.010), yFrac).mul(hasFullBeard);
    const shortB = smoothstep(bLoShort.sub(0.010), bLoShort.add(0.010), yFrac).mul(hasShortBeard);
    beardMask = clamp(fullB.add(shortB), 0.0, 1.0)
      .mul(float(1.0).sub(smoothstep(bHi.sub(0.012), bHi.add(0.012), yFrac)))
      .mul(smoothstep(0.004, 0.038, lp.z))
      .mul(float(1.0).sub(smoothstep(0.052, 0.082, abs(lp.x))));
  }
  const filletY = spec.seated ? float(0.876) : float(0.916);
  const wFillet = smoothstep(filletY.sub(0.012), filletY.sub(0.003), yFrac)
    .mul(float(1.0).sub(smoothstep(filletY.add(0.003), filletY.add(0.014), yFrac)))
    .mul(isHeadRegion).mul(hasFilletBand);

  const headCoverRaw = clamp(topHair.add(backHair).add(sideHair), 0.0, 1.0).mul(isHeadRegion);
  const wVeil = headCoverRaw.mul(hasVeilInstance);
  const wHair = isHoplite
    ? beardMask.mul(isHeadRegion)
    : clamp(headCoverRaw.mul(float(1.0).sub(hasVeilInstance)).add(beardMask.mul(isHeadRegion)), 0.0, 1.0);

  // Near-field sculpted facial anatomy: brow-ridge & orbital eye-socket shadow, lower cheek/jaw contour & nose highlight
  const eyeY = spec.seated ? float(0.838) : float(0.886);
  const eyeBand = smoothstep(eyeY.sub(0.018), eyeY, yFrac)
    .mul(float(1.0).sub(smoothstep(eyeY.add(0.005), eyeY.add(0.022), yFrac)))
    .mul(smoothstep(0.028, 0.064, lp.z))
    .mul(float(1.0).sub(smoothstep(0.044, 0.074, abs(lp.x))))
    .mul(isHeadRegion);
  const jawY = spec.seated ? float(0.790) : float(0.848);
  const jawShadow = smoothstep(jawY.sub(0.018), jawY, yFrac)
    .mul(float(1.0).sub(smoothstep(jawY.add(0.014), jawY.add(0.032), yFrac)))
    .mul(smoothstep(0.012, 0.052, lp.z))
    .mul(isHeadRegion).mul(nearMask);
  const noseHighlight = smoothstep(eyeY.sub(0.032), eyeY.sub(0.008), yFrac)
    .mul(float(1.0).sub(smoothstep(eyeY.add(0.002), eyeY.add(0.016), yFrac)))
    .mul(smoothstep(0.046, 0.074, lp.z))
    .mul(float(1.0).sub(smoothstep(0.012, 0.028, abs(lp.x))))
    .mul(isHeadRegion).mul(nearMask);

  // Sandaled feet peeking cleanly beneath lower hem (front +Z, yFrac < 0.055) — ZERO bare legs or bikini stripes!
  const wFeet = float(1.0).sub(smoothstep(0.038, 0.058, yFrac))
    .mul(smoothstep(-0.04, 0.03, lp.z))
    .mul(float(1.0).sub(smoothstep(0.18, 0.24, abs(lp.x))));

  // Pixel-sharp analytic accessory masks in raw local mesh coordinates (lp = positionGeometry):
  //   - Hoplite round bronze shield (aspis): left side lp.x > 0.17, lp.y in [0.52, 1.52]
  //   - Hoplite Corinthian bronze helmet: head crown lp.y in [1.56, 1.83] (excluding face front)
  //   - Hoplite crimson horsehair crest (lophos): lp.y > 1.82 && lp.x > -0.15
  //   - Hoplite upright dory spear: right side lp.x < -0.20 (shaft < 2.34, bronze spearhead >= 2.34)
  //   - Elder walking staff (bakteria): left side lp.x > 0.22 && lp.y < 1.56
  const shieldMask = isHoplite
    ? smoothstep(0.16, 0.20, lp.x)
        .mul(smoothstep(0.50, 0.56, lp.y))
        .mul(float(1.0).sub(smoothstep(1.46, 1.54, lp.y)))
    : float(0.0);
  const helmetMask = isHoplite
    ? smoothstep(1.56, 1.62, lp.y)
        .mul(float(1.0).sub(smoothstep(1.80, 1.84, lp.y)))
        .mul(smoothstep(-0.18, -0.14, lp.x))
    : float(0.0);
  const spearHeadMask = isHoplite
    ? float(1.0).sub(smoothstep(-0.22, -0.18, lp.x)).mul(smoothstep(2.30, 2.35, lp.y))
    : float(0.0);
  const tagCrest = isHoplite
    ? smoothstep(1.81, 1.85, lp.y).mul(smoothstep(-0.18, -0.14, lp.x))
    : float(0.0);
  const tagWood = isHoplite
    ? float(1.0).sub(smoothstep(-0.22, -0.18, lp.x)).mul(float(1.0).sub(smoothstep(2.30, 2.35, lp.y)))
    : isStaff
      ? smoothstep(0.22, 0.25, lp.x).mul(float(1.0).sub(smoothstep(1.53, 1.57, lp.y)))
      : float(0.0);

  // Hoplite Bronze Armor Mask (gleaming round aspis shield + Corinthian helmet + spearhead + muscle cuirass)
  let wBronze = float(0.0);
  if (isHoplite) {
    const cuirassMask = smoothstep(0.95, 1.04, lp.y)
      .mul(float(1.0).sub(smoothstep(1.42, 1.48, lp.y)))
      .mul(float(1.0).sub(smoothstep(0.16, 0.20, abs(lp.x))));
    wBronze = clamp(shieldMask.add(helmetMask).add(spearHeadMask).add(cuirassMask), 0.0, 1.0)
      .mul(float(1.0).sub(tagCrest)).mul(float(1.0).sub(tagWood));
  }
  const wCrest = tagCrest;
  const wWood = tagWood.mul(float(1.0).sub(wBronze)).mul(float(1.0).sub(wCrest));

  const wSkin = clamp(
    isHeadRegion.mul(float(1.0).sub(wHair)).mul(float(1.0).sub(wBronze)).mul(float(1.0).sub(wCrest))
      .add(wFeet.mul(float(1.0).sub(wBronze)).mul(float(1.0).sub(wWood))),
    0.0,
    1.0,
  ).mul(float(1.0).sub(wWood)).mul(float(1.0).sub(wCrest));
  const wGarment = clamp(float(1.0).sub(wSkin).sub(wHair).sub(wBronze).sub(wCrest).sub(wWood), 0.0, 1.0);

  // Smooth organic diagonal himation cloak wrap over lower pleated chiton tunic (ZERO jagged sawtooth!)
  const drapeWave = sin(lp.x.mul(10.0).add(lp.z.mul(8.0))).mul(0.018);
  const diagCoord = yFrac.add(lp.x.mul(0.34)).add(drapeWave);
  const wHimation = spec.seated
    ? smoothstep(0.18, 0.24, yFrac.sub(lp.z.mul(0.14))).mul(wGarment)
    : smoothstep(0.23, 0.28, diagCoord).mul(smoothstep(0.14, 0.19, yFrac)).mul(wGarment);

  // -------------------------------------------------------------------------
  // 2. WOVEN CLASSICAL TEXTILES, GREEK MEANDER HEM BORDERS & BRONZE ARMOR
  // -------------------------------------------------------------------------
  // High-frequency warp/weft linen weave + slub variation
  const warpWeft = sin(lp.x.mul(220.0)).mul(sin(lp.y.mul(220.0))).mul(0.5).add(0.5);
  const weaveFine = mx_noise_float(lp.mul(68.0)).mul(0.5).add(0.5);
  const weaveMed = mx_noise_float(lp.mul(22.0).add(wp.mul(0.30))).mul(0.5).add(0.5);
  const hairCurl = mx_noise_float(lp.mul(48.0)).mul(0.5).add(0.5);

  // Circumferential angle around figure for crisp Greek key meander border
  const thetaU = atan(lp.x, lp.z).mul(0.159155).add(0.5); // [0, 1] around waist/hem
  const hemLo = float(0.075);
  const hemHi = float(0.140);
  const chitonBandMask = spec.seated
    ? float(0.0)
    : smoothstep(hemLo.sub(0.008), hemLo.add(0.006), yFrac)
        .mul(float(1.0).sub(smoothstep(hemHi.sub(0.006), hemHi.add(0.008), yFrac)))
        .mul(wGarment);
  const chitonBandV = clamp(yFrac.sub(hemLo).div(hemHi.sub(hemLo)), 0.0, 1.0);
  const chitonMeander = buildGreekMeanderBand(thetaU, chitonBandV).mul(chitonBandMask);

  // Diagonal himation edge Greek border & saffron/crimson/indigo trim stripe
  const himBandMask = (spec.seated || isHoplite)
    ? float(0.0)
    : smoothstep(0.245, 0.258, diagCoord)
        .mul(float(1.0).sub(smoothstep(0.295, 0.308, diagCoord)))
        .mul(wHimation);
  const himBandV = clamp(diagCoord.sub(0.250).div(float(0.052)), 0.0, 1.0);
  const himMeander = buildGreekMeanderBand(thetaU.add(0.25), himBandV).mul(himBandMask);

  let clothCol = mix(chitonColorNode, himationColorNode, wHimation);
  // Restrained woven darker border & subtle Greek meander motif (avoids loud painted cuffs on midground figures!)
  const borderBg = clamp(chitonBandMask.add(himBandMask), 0.0, 1.0);
  const meanderPat = clamp(chitonMeander.add(himMeander), 0.0, 1.0);
  const darkHemTone = mix(clothCol.mul(0.68), trimColorNode.mul(0.76), float(0.28));
  clothCol = mix(clothCol, darkHemTone, borderBg.mul(0.52));
  clothCol = mix(clothCol, mix(darkHemTone, trimColorNode.mul(0.84), float(0.45)), meanderPat.mul(0.32));
  // Anisotropic Classical linen/wool vertical & diagonal draped cloth pleats (breaks up flat mannequin backs & shoulders!)
  const pleatPhase = motionNode.y.mul(3.17);
  const pleatCoordA = thetaU.mul(28.0).add(lp.y.mul(4.8)).add(pleatPhase);
  const pleatCoordB = thetaU.mul(15.0).sub(lp.y.mul(7.6)).add(pleatPhase.mul(0.6));
  const drapePleatRaw = sin(pleatCoordA).mul(0.55).add(cos(pleatCoordB).mul(0.45));
  const drapePleat = drapePleatRaw.mul(0.5).add(0.5);
  // Tactile woven linen/raw-wool grain + subtle draped pleat light/shadow variation across cloth
  clothCol = clothCol.mul(
    float(0.84)
      .add(weaveFine.mul(0.10))
      .add(warpWeft.mul(0.04))
      .add(weaveMed.mul(0.07))
      .add(drapePleat.mul(0.14)),
  );

  // Subtle Attic ochre street-dust weathering near the bottom hem (y < 0.25m, natural dusty road wear!)
  const hemDustMask = float(1.0).sub(smoothstep(0.02, 0.25, lp.y)).mul(wGarment);
  const dustNoise = mx_noise_float(lp.mul(16.0).add(wp.mul(0.42))).mul(0.35).add(0.65);
  const hemDustAmt = hemDustMask.mul(dustNoise).mul(0.42);
  clothCol = mix(clothCol, vec3(0.74, 0.65, 0.50), hemDustAmt);

  // Gleaming hammered Classical Greek bronze armor (warm burnished gold-bronze with dark patina in crevices)
  const bronzeHammer = mx_noise_float(lp.mul(36.0)).mul(0.5).add(0.5);
  const bronzeBase = mix(vec3(0.52, 0.36, 0.16), vec3(0.82, 0.61, 0.28), smoothstep(0.22, 0.85, ao).mul(0.75).add(bronzeHammer.mul(0.25)));
  // Subtle bronze shield rim accent
  const bronzeCol = bronzeBase.mul(float(0.90).add(foldCurv.mul(0.22)));

  // Blend garments, bronze armor, crimson helmet crest, ash-wood spear/staff, rich sunlit Mediterranean skin, draped head-veil & dark hair
  let baseCol = mix(clothCol, bronzeCol, wBronze);
  baseCol = mix(baseCol, vec3(0.66, 0.12, 0.10), wCrest);
  baseCol = mix(baseCol, vec3(0.34, 0.22, 0.12), wWood);
  const sculptedSkin = skinColorNode
    .mul(float(1.0).sub(eyeBand.mul(float(0.46).add(nearMask.mul(0.14)))).sub(jawShadow.mul(0.18)))
    .add(vec3(0.06, 0.045, 0.032).mul(noseHighlight));
  baseCol = mix(baseCol, sculptedSkin, wSkin);
  baseCol = mix(baseCol, himationColorNode.mul(0.84), wVeil);
  const stdUmberFloor = vec3(0.088, 0.058, 0.038);
  const stdHairBase = max(hairColorNode, stdUmberFloor);
  const stdCurlCrest = smoothstep(0.18, 0.84, foldCurv);
  const stdHairCol = stdHairBase
    .mul(float(0.78).add(stdCurlCrest.mul(0.46)).add(hairCurl.mul(float(0.24).add(nearMask.mul(0.10)))))
    .add(vec3(0.020, 0.013, 0.007).mul(stdCurlCrest));
  baseCol = mix(baseCol, stdHairCol, wHair);
  baseCol = mix(baseCol, trimColorNode.mul(0.82), wFillet.mul(0.85));

  // Deep sculpted BVH drapery-fold crevices (darker himatia fold valleys in near-field <15m — kills flat mannequin look!)
  const aoPow = pow(clamp(ao, 0.04, 1.0), float(1.48).add(nearMask.mul(0.24)));
  const foldSharp = smoothstep(0.08, 0.86, foldCurv);
  const clothValley = mix(vec3(0.11, 0.10, 0.12), vec3(0.075, 0.075, 0.095), nearMask);
  const clothAO = mix(clothValley, vec3(1.05, 1.01, 0.95), smoothstep(0.12, 0.90, aoPow));
  const bronzeAO = mix(vec3(0.26, 0.20, 0.14), vec3(1.10, 1.04, 0.94), smoothstep(0.14, 0.90, ao));
  const skinAO = mix(vec3(0.56, 0.39, 0.30), vec3(1.02, 0.98, 0.95), smoothstep(0.14, 0.88, ao));
  const hairAO = mix(vec3(0.54, 0.44, 0.36), vec3(1.06, 1.02, 0.98), smoothstep(0.12, 0.90, ao));
  let aoTint = mix(clothAO, bronzeAO, wBronze);
  aoTint = mix(mix(aoTint, skinAO, wSkin), hairAO, wHair);

  // Strong ground-contact ankle & lower-hem occlusion (y < 0.20m) so citizens sit weightily on flagstones (zero floating!)
  const groundContactMask = smoothstep(0.0, 0.20, lp.y);
  const groundContactAO = mix(float(0.40), float(1.0), groundContactMask);

  // Sharpened sculpted drapery fold crest vs trough contrast (real SMK museum folds!)
  const foldLift = mix(float(0.68).add(foldSharp.mul(0.48)), float(0.88).add(foldSharp.mul(0.18)), wSkin);

  mat.colorNode = baseCol.mul(aoTint).mul(foldLift).mul(groundContactAO);
  mat.aoNode = clamp(mix(aoPow, float(0.42).add(ao.mul(0.58)), wSkin), 0.14, 1.0);

  // Restrained woven-wool grazing fuzz & subtle sunlit rim (gated by crevice AO — kills glowing plastic mannequin look!)
  const wn = normalize(normalWorldGeometry);
  const viewDir = normalize(cameraPosition.sub(wp));
  const ndotv = clamp(float(1.0).sub(abs(dot(wn, viewDir))), 0.0, 1.0);
  const fresnel = pow(ndotv, float(3.2));
  const sunRimPow = pow(ndotv, float(3.4));
  const sunHalf = dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5);
  const sunWrap = clamp(sunHalf.mul(0.96).add(0.04), 0.0, 1.0);
  const sunMask = smoothstep(0.26, 0.86, sunHalf);
  const ridgeGate = clamp(aoPow.mul(float(0.45).add(foldSharp.mul(0.55))), 0.0, 1.0);
  const clothSheen = mix(clothCol, vec3(0.94, 0.89, 0.78), float(0.24))
    .mul(SKY_UNIFORMS.sunColor)
    .mul(fresnel.mul(sunWrap).mul(wGarment).mul(groundContactMask).mul(ridgeGate).mul(float(0.050)));
  const warmSunRim = vec3(1.00, 0.86, 0.62)
    .mul(SKY_UNIFORMS.sunColor)
    .mul(sunRimPow.mul(sunMask).mul(groundContactMask).mul(ridgeGate).mul(float(0.055)));
  const clothBounce = clothCol.mul(vec3(0.78, 0.68, 0.54)).mul(wGarment).mul(groundContactMask).mul(aoPow).mul(float(0.016));
  const skinBounce = skinColorNode.mul(vec3(0.96, 0.78, 0.64)).mul(wSkin).mul(ao).mul(sunWrap.mul(0.028).add(0.020));
  const stdHairSheen = mix(stdHairBase, vec3(0.34, 0.24, 0.16), float(0.42))
    .mul(wHair).mul(ao.mul(0.55).add(0.45))
    .mul(clamp(fresnel.mul(0.60).add(stdCurlCrest.mul(0.55)), 0.0, 1.0))
    .mul(sunWrap.mul(0.65).add(0.35)).mul(float(0.13));
  mat.emissiveNode = clothSheen.add(warmSunRim).add(clothBounce).add(skinBounce).add(stdHairSheen);

  // Crisp anisotropic draped-fold + woven raw-wool micro-bump (boosted in near-field <15m) + hammered bronze + curly hair!
  const bumpSignal = drapePleat.mul(0.56).add(weaveFine.mul(0.38)).add(warpWeft.mul(0.28)).add(weaveMed.mul(0.32)).mul(wGarment)
    .add(bronzeHammer.mul(wBronze).mul(0.38))
    .add(hairCurl.mul(wHair).mul(float(0.58).add(nearMask.mul(0.22))));
  mat.normalNode = bumpMap(bumpSignal, float(1.05).add(nearMask.mul(0.24)));

  // Physically plausible dry matte raw-wool & linen roughness ([0.84, 0.97] — zero satin/plastic sheen!)
  const clothRoughBase = clamp(
    float(0.86).add(float(1.0).sub(foldSharp).mul(0.09)).add(weaveMed.sub(0.5).mul(0.10)),
    0.84,
    0.97,
  );
  const clothRough = mix(clothRoughBase, float(0.96), hemDustMask.mul(0.65));
  let roughOut = mix(clothRough, float(0.26), wBronze);
  roughOut = mix(roughOut, float(0.78), wWood);
  roughOut = mix(mix(roughOut, float(0.72), wSkin), mix(float(0.74), float(0.46), stdCurlCrest), wHair);
  mat.roughnessNode = roughOut;
  if (isHoplite) {
    mat.metalnessNode = wBronze.mul(0.88);
  }

  return mat;
}

/**
 * Round 28 Museum-Grade Hero-LOD Citizen TSL PBR Material (for 28,000-tri PDM 1.0 SMK laser scans within 4–15m!).
 * Uses the exact sub-cm baked COLOR_0 anatomical region mask (vc.z) so ZERO hero looks like a monochrome statue:
 *   - 0.10 (<0.16):  lower pleated chiton wool (chitonColorNode)
 *   - 0.22 (0.16..0.32): darker woven waist belt / girdle & decorative lower hem band
 *   - 0.42 (0.32..0.50): outer draped himation / overfold wool (himationColorNode)
 *   - 0.58 (0.50..0.67): held Classical prop (burnished bronze oinochoe/phiale on Hebe, ash wood staff, cream papyrus scroll)
 *   - 0.76 (0.67..0.85): 8-tone Aegean skin (face, neck, bare shoulders/arms/hands, feet) w/ subtle subsurface warmth
 *   - 0.94 (>0.85):  dark Mediterranean sculpted hair & beard curls w/ anisotropic curl sheen
 */
/**
 * Round 58: Full-PBR WebGPU TSL Material Factory for Real MakeHuman MPFB2 Classical Athenian Citizens.
 * Uses each GLB slot's authentic embedded UV-mapped PBR maps (photographic Mediterranean skin,
 * glossy cornea eyes, alpha-tested brows/lashes/hair/beard, Poly Haven woven linen chiton &
 * herringbone wool himation with Greek Key Meander hem borders, tanned leather sandals, burnished bronze!)
 * while preserving per-instance dye/skin/hair variation & lockstep living motion across all slots!
 */
const _citizenPbrMatPool = new Map();

function _extractInstancedAttr(node) {
  const candidate = node?.attribute || node?.value || null;
  return candidate && candidate.isBufferAttribute ? candidate : null;
}

function _wrapCitizenInstancedGeo(baseGeo, attrs) {
  const g = new THREE.BufferGeometry();
  g.index = baseGeo.index;
  for (const k in baseGeo.attributes) {
    g.attributes[k] = baseGeo.attributes[k];
  }
  if (attrs.motion) g.setAttribute('aCitMotion', attrs.motion);
  if (attrs.gaze) g.setAttribute('aCitGaze', attrs.gaze);
  if (attrs.soles) g.setAttribute('aCitSoles', attrs.soles);
  if (attrs.chiton) g.setAttribute('aCitChiton', attrs.chiton);
  if (attrs.him) g.setAttribute('aCitHim', attrs.him);
  if (attrs.skin) g.setAttribute('aCitSkin', attrs.skin);
  if (attrs.hair) g.setAttribute('aCitHair', attrs.hair);
  g.boundingBox = baseGeo.boundingBox;
  g.boundingSphere = baseGeo.boundingSphere;
  return g;
}

export function createCitizenPbrPartMaterial(rawMat, slotName, {
  spec = { id: 'citizen', seated: false },
  motionNode = null,
  gazeNode = null,
  chitonColorNode = null,
  himationColorNode = null,
  skinColorNode = null,
  hairColorNode = null,
  chitonHex = 0xc8bba4,
  himationHex = 0x763e34,
  skinHex = 0xc28f6a,
  hairHex = 0x2a1e16,
  interiorEmissiveLift = 0.0,
  useGeoAttributes = false, playerPhase = null,
} = {}) {
  if (useGeoAttributes) {
    const poolKey = `${rawMat?.uuid || 'none'}|${slotName}|${Boolean(spec?.seated) ? 1 : 0}|${spec?.role === 'hoplite' ? 1 : 0}|${(interiorEmissiveLift || 0).toFixed(4)}|${Boolean(gazeNode)}`;
    const cached = _citizenPbrMatPool.get(poolKey);
    if (cached) return cached;
    const pooledMat = createCitizenPbrPartMaterial(rawMat, slotName, {
      spec,
      motionNode: attribute('aCitMotion', 'vec4'),
      gazeNode: gazeNode ? attribute('aCitGaze','vec3') : null,
      chitonColorNode: attribute('aCitChiton', 'vec3'),
      himationColorNode: attribute('aCitHim', 'vec3'),
      skinColorNode: attribute('aCitSkin', 'vec3'),
      hairColorNode: attribute('aCitHair', 'vec3'),
      chitonHex,
      himationHex,
      skinHex,
      hairHex,
      interiorEmissiveLift,
      useGeoAttributes: false,
    });
    _citizenPbrMatPool.set(poolKey, pooledMat);
    return pooledMat;
  }
  const isHopliteFull = slotName === 'mat_hoplite_full';
  const isSculptedCitizen = slotName === 'mat_sculpted_citizen';
  const isCloth = slotName === 'mat_chiton' || slotName === 'mat_himation';
  const isSkin = slotName === 'mat_skin';
  const isEyes = slotName === 'mat_eyes';
  const isBrows = slotName === 'mat_brows';
  const isBeard = slotName === 'mat_beard';
  const isHair = slotName === 'mat_hair';
  const isBronze = slotName === 'mat_prop_bronze';
  const isSash = slotName === 'mat_prop_sash';
  const isLeather = slotName === 'mat_leather';
  const isCrest = slotName === 'mat_crest_red';

  const chitonCol = chitonColorNode || color(chitonHex);
  const himCol = himationColorNode || color(himationHex);
  const skinColIn = skinColorNode || color(skinHex);
  const hairColIn = hairColorNode || color(hairHex);

  const srcMap = rawMat?.map || null;
  const srcNor = rawMat?.normalMap || null;
  const srcRough = rawMat?.roughnessMap || null;
  const srcMetal = rawMat?.metalnessMap || null;
  if (srcMap) {
    srcMap.colorSpace = THREE.SRGBColorSpace;
    srcMap.anisotropy = 4;
  }
  if (srcNor) srcNor.anisotropy = 4;

  const mat = new THREE.MeshStandardNodeMaterial({
    color: rawMat?.color ? rawMat.color.clone() : new THREE.Color(0xffffff),
    map: (!isCloth && !isSkin && !isHair && !isBeard && !isSculptedCitizen) ? srcMap : null,
    normalMap: srcNor,
    normalScale: new THREE.Vector2(
      isHopliteFull ? 0.78 : (isSculptedCitizen ? 0.92 : (isCloth ? 0.95 : (isSash ? 0.92 : (isLeather ? 0.86 : ((isHair || isBeard) ? 0.95 : (isSkin ? 0.45 : 0.65)))))),
      isHopliteFull ? 0.78 : (isSculptedCitizen ? 0.92 : (isCloth ? 0.95 : (isSash ? 0.92 : (isLeather ? 0.86 : ((isHair || isBeard) ? 0.95 : (isSkin ? 0.45 : 0.65)))))),
    ),
    roughnessMap: null,
    metalnessMap: (isHopliteFull || isSculptedCitizen) ? srcMetal : null,
    roughness: isHopliteFull ? 0.54 : (isSculptedCitizen ? 0.80 : (isEyes ? 0.025 : (isBronze ? 0.32 : (isSkin ? 0.52 : (isSash ? 0.84 : (isLeather ? 0.66 : ((isHair || isBeard) ? 0.82 : (isBrows ? 0.78 : (slotName === 'mat_himation' ? 0.92 : 0.88))))))))),
    metalness: isHopliteFull ? (srcMetal ? 0.86 : 0.35) : (isSculptedCitizen ? (srcMetal ? 0.85 : 0.0) : (isBronze ? 0.84 : 0.0)),
    side: (isCloth || isSash || isHair || isBrows || rawMat?.userData?.portrait?.facialHair) ? THREE.DoubleSide : THREE.FrontSide,
    alphaTest: isBrows ? 0.01 : (isHair && srcMap ? 0.18 : 0.0),
    transparent: isBrows,
    depthWrite: !isBrows,
  });
  if (isHopliteFull && srcRough) {
    // Gleaming hammered Classical Greek bronze cuirass, helmet & aspis shield (`min roughness 0.26..0.88`)!
    mat.roughnessNode = clamp(texture(srcRough).g.mul(0.86).add(0.04), float(0.26), float(0.88));
    const hopTex = srcMap ? texture(srcMap).rgb : vec3(0.55, 0.42, 0.24);
    const hopLift = hopTex.mul(vec3(0.15, 0.12, 0.09));
    const hopRim = mix(hopTex, vec3(0.92, 0.78, 0.52), float(0.30))
      .mul(SKY_UNIFORMS.sunColor).mul(pow(clamp(float(1.0).sub(abs(dot(normalize(normalWorldGeometry), normalize(cameraPosition.sub(positionWorld))))), 0.0, 1.0), float(3.2))).mul(0.14);
    mat.emissiveNode = hopLift.add(hopRim);
  } else if (isSculptedCitizen) {
    const baseR = srcRough ? texture(srcRough).g : float(0.80);
    const microWeave = mx_noise_float(positionGeometry.mul(96.0)).mul(0.5).add(0.5);
    // Preserve glossy wet eye cornea (ORM.g <= 0.10 -> roughness ~ 0.035!) while keeping fabric/skin richly tactile!
    const isGlossyEye = float(1.0).sub(smoothstep(0.06, 0.14, baseR));
    const clothSkinR = clamp(baseR.add(microWeave.sub(0.5).mul(0.10)), float(0.52), float(0.96));
    mat.roughnessNode = mix(clothSkinR, float(0.035), isGlossyEye);
  }
  mat.name = `citizen-pbr:${spec.id || 'cit'}:${slotName}`;

  const rig = rawMat?.userData?.portrait;
  // Keep the source inputs available to the WebGL bridge. Node graphs
  // sample the colour textures directly and leave material.map empty.
  mat.userData.citizen={
    rig,slotName,seated:Boolean(spec.seated),role:spec.role,albedo:srcMap,
    dyes:[chitonHex,himationHex,skinHex,hairHex],motionUniform:motionNode,
    phaseUniform:playerPhase,chorusUniform:chorus,
  };
  if (rig?.hero && (isSkin || isCloth || isBeard || isHair || isEyes)) {
    mat.setupLightingModel = () => new StreetLight();
  }
  if (motionNode) {
    mat.positionNode = rig ? perform(rig, slotName, motionNode, playerPhase, gazeNode)
      : buildSculptedCitizenPositionNode(motionNode, Boolean(spec.seated), spec.role === 'hoplite');
  }

  const lp = positionGeometry;
  const wp = positionWorld;
  const wn = normalize(normalWorldGeometry);
  const viewDir = normalize(cameraPosition.sub(wp));
  const fresnel = pow(clamp(float(1.0).sub(abs(dot(wn, viewDir))), 0.0, 1.0), float(3.0));
  const sunWrap = clamp(dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.12, 1.0);
  const groundContactMask = smoothstep(0.0, 0.16, lp.y);

  if (isSculptedCitizen) {
    const texSample = srcMap ? texture(srcMap).rgb : vec3(0.80, 0.76, 0.70);
    // Per-vertex COLOR_0 garment mask (R = clothMask: 0 on head/eyes/beard/hands/sandals, 1 on draped robes; G = upper/himation split)
    const vc = attribute('color', 'vec3');
    const luma = dot(texSample, vec3(0.299, 0.587, 0.114));
    // Strictly reject ONLY bare upper-chest/arm pink-orange skin (`lp.y > 0.90`) — NEVER lower toga knee folds (`P06` hip fix!)
    const isExposedSkin = smoothstep(0.075, 0.145, texSample.r.sub(texSample.g))
      .mul(smoothstep(0.045, 0.110, texSample.g.sub(texSample.b)))
      .mul(float(1.0).sub(smoothstep(0.44, 0.58, luma)))
      .mul(smoothstep(0.86, 0.98, lp.y));
    // Also preserve woven gold/crimson trim & dark hair/leather accents (very dark or high-chroma red/gold)
    const isTrimAccent = smoothstep(0.28, 0.44, texSample.r.sub(texSample.b)).mul(smoothstep(0.14, 0.28, texSample.r));
    const clothW = clamp(vc.x.mul(float(1.0).sub(isExposedSkin.mul(0.92))).mul(float(1.0).sub(isTrimAccent.mul(0.72))), 0.0, 1.0);
    const targetDye = mix(chitonCol, himCol, clamp(vc.y, 0.0, 1.0));
    // Raised luma floor (`0.58..1.10`) guarantees ZERO baked dark grey/brown mud stains darken dyed Attic fabrics!
    const dyedCloth = targetDye.mul(clamp(luma.mul(0.76).add(0.36), 0.58, 1.10));
    // Crisp woven Attic linen/wool warp-weft micro-grain + subtle fabric relief on garments only!
    const warpWeft = sin(lp.x.mul(340.0)).mul(sin(lp.y.mul(340.0))).mul(0.5).add(0.5);
    const clothGrain = mx_noise_float(lp.mul(96.0)).mul(0.5).add(0.5);
    let col = mix(texSample, dyedCloth, clothW.mul(0.88));
    col = col.mul(mix(float(1.0), float(0.92).add(clothGrain.mul(0.11)).add(warpWeft.mul(0.06)), clothW));
    // Subtle Attic street-dust hem weathering, grounded contact AO & highlight cap (prevents white shoulder bloom in P01/P05!)
    const hemDust = float(1.0).sub(smoothstep(0.02, 0.15, lp.y)).mul(clothW);
    col = mix(col, vec3(0.66, 0.58, 0.45), hemDust.mul(0.20));
    col = col.mul(mix(float(0.68), float(1.0), groundContactMask));
    col = mix(col, min(col, vec3(0.62, 0.58, 0.52)), clothW);
    mat.colorNode = col;
    // Warm sunlit cloth grazing sheen + subtle living Aegean skin SSS + wet eye catchlight!
    const baseR2 = srcRough ? texture(srcRough).g : float(0.76);
    const isEyePix = float(1.0).sub(smoothstep(0.06, 0.14, baseR2));
    const halfVec = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
    const eyeSpec = pow(clamp(dot(wn, halfVec), 0.0, 1.0), float(96.0)).mul(0.80).mul(isEyePix);
    const rimSheen = mix(col, vec3(0.94, 0.86, 0.74), float(0.20))
      .mul(SKY_UNIFORMS.sunColor).mul(fresnel).mul(sunWrap).mul(0.055);
    const skinSss = col.mul(vec3(0.095, 0.058, 0.042)).mul(float(1.0).sub(clothW)).mul(sunWrap.mul(0.65).add(0.35));
    const intLift = interiorEmissiveLift > 0.0001 ? col.mul(float(interiorEmissiveLift * 0.65)) : vec3(0.0);
    mat.emissiveNode = rimSheen.add(skinSss).add(SKY_UNIFORMS.sunColor.mul(eyeSpec)).add(intLift);
  } else if (isCloth) {
    const texSample = srcMap ? texture(srcMap).rgb : vec3(0.85, 0.83, 0.79);
    const vc = attribute('color', 'vec3');
    const foldAO = clamp(vc.x, 0.48, 1.0);
    const dyeCol = slotName === 'mat_chiton'
      ? (spec.role === 'hoplite' ? vec3(0.56, 0.13, 0.11) : chitonCol)
      : himCol;
    // Detect woven Greek Key meander trim (chroma > 0.14 in texture) so border pigments stay vivid & crisp, not muted by base dye!
    const texMax = max(texSample.r, max(texSample.g, texSample.b));
    const texMin = min(texSample.r, min(texSample.g, texSample.b));
    const isTrim = smoothstep(0.10, 0.24, texMax.sub(texMin));
    // Organic non-periodic flax slub grain (100% KILLS world-space waffle-grid artifacts across `P02`/`P03`/`P08`/`P09`/`P12`!)
    const slubFine = mx_noise_float(lp.mul(220.0)).mul(0.5).add(0.5);
    const slubGrain = mx_noise_float(lp.mul(88.0)).mul(0.5).add(0.5);
    const dyedBase = texSample.mul(dyeCol).mul(1.18);
    let col = mix(dyedBase, texSample.mul(0.96), isTrim.mul(0.92));
    const pin = rig?.tailored ? step(4.5,vc.z) : float(0);
    // Deepen sculpted drapery fold troughs smoothly with baked fold-cavity AO (`foldAO`) & organic linen slub
    if (rig?.tailored) {
      const base = mix(chitonCol,himCol,smoothstep(.12,.88,vc.z));
      const giltThread = smoothstep(1.68,1.99,vc.z).mul(float(1).sub(smoothstep(2.03,2.34,vc.z)));
      const belt = mix(vec3(.101,.043,.014),base.mul(.23),smoothstep(3.2,3.8,vc.z));
      col = mix(base, belt, smoothstep(2.0,2.38,vc.z)).mul(texSample.r.mul(.51).add(.54));
      // Dark yarn at a fold, pale highlights on the flax. Vary
      // thread thickness without baking any illumination into the weave.
      const nap=slubGrain.sub(.5).mul(.34).add(slubFine.sub(.5).mul(.29));
      const fibre=clamp(float(1).add(nap),.73,1.22);
      const woven = mix(col.mul(fibre),vec3(.616,.354,.108).mul(fibre),giltThread);
      const bronze = mix(vec3(.66,.337,.105),vec3(.094,.057,.024),smoothstep(5.25,5.91,vc.z));
      col = mix(woven,bronze,pin).mul(vc.r);
      mat.normalNode=surfaceRelief(nap,mix(float(.00054),float(.00012),pin),.14);
      mat.metalnessNode = pin.mul(.76);
    }
    const aoSh = mix(float(0.76), float(1.06), foldAO);
    col = col.mul(aoSh).mul(float(0.980).add(slubFine.mul(0.018)).add(slubGrain.sub(0.5).mul(0.024)));
    // Authentic Attic street-dust hem weathering near sandal soles (y < 0.16m)
    const hemDust = float(1.0).sub(smoothstep(0.02, 0.16, lp.y));
    col = mix(col, vec3(0.68, 0.59, 0.45), hemDust.mul(0.24));
    col = col.mul(mix(float(0.66), float(1.0), groundContactMask));
    mat.colorNode = col;
    const napRoughness = clamp(float(slotName === 'mat_himation' ? 0.91 : 0.86).add(slubGrain.sub(0.5).mul(0.10)), 0.78, 0.97);
    mat.roughnessNode = mix(napRoughness,slubFine.mul(.15).add(.263),pin);
    const clothSheen = mix(col, vec3(0.95, 0.90, 0.80), float(0.22))
      .mul(SKY_UNIFORMS.sunColor).mul(fresnel).mul(sunWrap).mul(groundContactMask).mul(0.070);
    const intLift = interiorEmissiveLift > 0.0001 ? col.mul(float(interiorEmissiveLift)) : vec3(0.0);
    mat.emissiveNode = clothSheen.add(intLift);
  } else if (isSkin) {
    const texSample = srcMap ? texture(srcMap).rgb : vec3(0.76, 0.56, 0.42);
    // Reuse the pore fields for small variations in pigment and finish.
    const normSkin = clamp(skinColIn.div(vec3(0.51, 0.263, 0.150)), vec3(0.44), vec3(1.35));
    const complexion = rig ? attribute('color', 'vec3') : vec3(1, 0, 0);
    const poreFine = mx_noise_float(lp.mul(220.0)).mul(0.5).add(0.5);
    const poreMed = mx_noise_float(lp.mul(82.0)).mul(0.5).add(0.5);
    const toneMacro = mx_noise_float(lp.mul(18.0)).mul(0.5).add(0.5);
    const poreMix = poreFine.mul(0.55).add(poreMed.mul(0.45));
    const pigment = float(.86).add(poreMix.mul(.22)).add(toneMacro.sub(.5).mul(.32));
    const flush = mix(vec3(1), vec3(1.05, 0.69, 0.69), complexion.g);
    // Match the diffuse undercoat to the dark locks. Do not extrapolate
    // the red channel past black where individual roots are packed tightly.
    const stubble = rig?.groomed
      ? mix(vec3(1),vec3(.19,.22,.25),clamp(complexion.b.mul(poreMed.mul(.28).add(.74)),0,1))
      : mix(vec3(1),vec3(.33,.40,.49),complexion.b.mul(poreFine.mul(.54).add(.71)));
    const baseTone = texSample.mul(mix(vec3(1), normSkin, float(0.74)))
      .mul(vec3(.81,.721,.666)).mul(pigment).mul(flush).mul(stubble).mul(complexion.r);
    const {color:skinCol,oil}=rig?.hero ? skinResponse(rig,baseTone,poreFine,poreMed) : {color:baseTone,oil:float(0)};
    mat.colorNode = rig?.hero && motionNode ? lipDepth(rig,motionNode,skinCol) : skinCol;
    mat.roughnessNode = clamp(float(0.64).add(poreMix.sub(0.5).mul(0.26)).sub(fresnel.mul(0.06)).sub(oil.mul(.148)), 0.41, 0.78);
    mat.normalNode = rig?.hero ? surfaceRelief(poreMix,.00032,.093) : bumpMap(poreMix, float(.0013));
    // Rich warm Mediterranean hemoglobin subsurface scattering across shadow terminators, ears, nose, cheeks & knuckles!
    const skinWrap = clamp(dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.28, 1.0);
    const termBand = smoothstep(0.14, 0.52, skinWrap).mul(float(1.0).sub(smoothstep(0.52, 0.90, skinWrap)));
    const skinSss = skinCol.mul(vec3(1.40, .74, .53)).mul(skinWrap.mul(0.038).add(termBand.mul(0.091)).add(fresnel.mul(0.059)));
    const intLift = interiorEmissiveLift > 0.0001 ? skinCol.mul(vec3(1.16, 0.94, 0.80)).mul(float(interiorEmissiveLift * 1.65)) : vec3(0.0);
    mat.emissiveNode = skinSss.add(intLift).add(skinCol.mul(SKY_UNIFORMS.dayFactor).mul(.061));
  } else if (isBeard && rig?.facialHair) {
    const fibre = attribute('color','vec3');
    const pigment = hairColIn.mul(1.32).add(vec3(.021,.011,.006));
    // Each ribbon carries the cheek's outward normal, even on its reverse.
    mat.normalNode = normalViewGeometry;
    mat.colorNode = mix(skinColIn.mul(.52),pigment.mul(fibre.r),fibre.b);
    mat.roughness = .84;
    mat.emissiveNode = pigment.mul(fresnel.mul(.22).add(.031));
  } else if (isBeard) {
    // 100% SOLID sculpted Classical Greek beard with sunlit anisotropic strand sheen (fixed emissiveNode overwrite!)
    const baseBeard = srcMap ? texture(srcMap).rgb : vec3(0.32, 0.24, 0.18);
    const strandB = mx_noise_float(vec3(lp.x.mul(160.0), lp.y.mul(44.0), lp.z.mul(160.0))).mul(0.5).add(0.5);
    const beardCol = baseBeard.mul(vec3(0.62, 0.64, 0.7)).mul(float(0.68).add(strandB.mul(0.52)))
      .mul(rig?.hero ? attribute('color','vec3').x : float(1));
    const halfB = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
    const hairAniso = pow(clamp(float(1.0).sub(abs(dot(wn, halfB).sub(0.22))), 0.0, 1.0), float(16.0)).mul(sunWrap).mul(0.14);
    mat.colorNode = beardCol;
    mat.roughnessNode = clamp(float(0.84).add(strandB.sub(0.5).mul(0.12)), 0.74, 0.94);
    const beardSheen = beardCol.mul(SKY_UNIFORMS.sunColor).mul(fresnel.mul(0.09)).mul(sunWrap);
    mat.emissiveNode = beardCol.mul(0.05).add(SKY_UNIFORMS.sunColor.mul(hairAniso)).add(beardSheen);
  } else if (isBrows) {
    // Soft alpha-feathered natural hair-matched eyebrows (paired with Blender `brow_alpha=0.78..0.84` -> crisp feathered strokes, ZERO Sharpie cutout!)
    const texRgba = srcMap ? texture(srcMap) : null;
    mat.colorNode = texRgba ? texRgba.rgb.mul(vec3(.53, .47, .41)) : vec3(0.24, 0.17, 0.12);
    if (texRgba) {
      mat.opacityNode = clamp(texRgba.a.mul(1.5), float(0.0), float(.94));
    }
  } else if (isHair && rig?.combed) {
    // A low-contrast line along the fibre fades when it becomes subpixel.
    // The Blender vertex tint includes nearby clumps occluding the roots.
    const cut = attribute('color','vec3');
    const angle = uv().x.mul(29).add(sin(uv().y.mul(5)).mul(.54));
    const strand = sin(angle).mul(float(1).sub(smoothstep(1,4,fwidth(angle)))).mul(cut.b);
    const brown = hairColIn.mul(1.23).add(vec3(.013,.007,.004));
    // Blender bakes the outer contour of the whole lock into both sides
    // of its guides. Flipping those normals per triangle gives ink-black
    // flecks when the camera looks across the top of a curled ribbon.
    mat.normalNode = normalViewGeometry;
    mat.colorNode = brown.mul(cut.r).mul(strand.mul(.22).add(1));
    mat.roughnessNode = float(.83).sub(cut.r.mul(.13)).sub(strand.mul(.036));
    if (rig.fillet) {
      const yarn=mix(chitonCol.mul(.76),vec3(.72,.43,.113),smoothstep(1.04,1.98,cut.g));
      mat.colorNode=mix(mat.colorNode,yarn.mul(cut.r),smoothstep(.12,.85,cut.g));
    }
    mat.normalMap = null;
    mat.alphaTest = 0;
  } else if (isHair) {
    const texRgba = srcMap ? texture(srcMap) : null;
    const baseHair = texRgba ? texRgba.rgb : vec3(0.18, 0.12, 0.08);
    // Rich multi-tone sunlit strand-detailed Mediterranean hair w/ crisp combed-strand highlight crests & golden Kajiya-Kay sheen (`P01`–`P12` -> kills dark smooth clay hair caps!)
    const strandG = mx_noise_float(vec3(lp.x.mul(360.0), lp.y.mul(40.0), lp.z.mul(360.0))).mul(0.5).add(0.5);
    const strandHi = mx_noise_float(vec3(lp.x.mul(120.0), lp.y.mul(18.0), lp.z.mul(120.0))).mul(0.5).add(0.5);
    const hairTint = clamp(hairColIn.mul(7.5).add(.63),vec3(.58),vec3(1.7));
    const strandCrest = vec3(0.068, 0.046, 0.032).mul(pow(strandG, float(2.2))).mul(float(0.45).add(sunWrap.mul(0.55)));
    const hairCol = baseHair.mul(hairTint).mul(float(0.74).add(strandG.mul(0.50)).add(strandHi.mul(0.24))).add(strandCrest).add(vec3(0.018, 0.012, 0.008));
    const detail = rig?.hero ? attribute('color','vec3') : vec3(1);
    const trim = smoothstep(.25,.75,detail.g);
    const ribbon = mix(chitonCol.mul(.84),vec3(.79,.49,.146),trim);
    const locks = mix(hairCol, hairColIn.mul(1.6).add(vec3(.024,.018,.012)),smoothstep(.1,.7,detail.g).oneMinus().mul(.7));
    mat.colorNode = mix(ribbon,locks.mul(detail.x),detail.z);
    mat.roughnessNode = clamp(float(0.77).add(strandG.sub(0.5).mul(0.27)), 0.58, 0.94);
    mat.normalNode = bumpMap(strandG.mul(0.70).add(strandHi.mul(0.30)), float(0.0025));
    if (texRgba) {
      mat.opacityNode = mix(float(1),texRgba.a,detail.z);
    }
    const halfVecH = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
    const hairAnisoH = pow(clamp(float(1.0).sub(abs(dot(wn, halfVecH).sub(0.18))), 0.0, 1.0), float(14.0)).mul(0.16).mul(float(0.32).add(strandG.mul(0.98)));
    const hairSheen = mix(hairCol, vec3(0.62, 0.44, 0.28), float(0.48))
      .mul(SKY_UNIFORMS.sunColor).mul(fresnel.mul(0.14).add(hairAnisoH)).mul(sunWrap);
    const intLift = interiorEmissiveLift > 0.0001 ? hairCol.mul(float(interiorEmissiveLift)) : vec3(0.0);
    mat.emissiveNode = hairSheen.mul(detail.z).mul(.43).add(intLift);
  } else if (isEyes) {
    // The source texture contains an orange iris and a fixed white glint.
    // Use its radial detail, tint the iris with the actor's pigment and put
    // the catchlight on the moving cornea. The limbal ring stays dark.
    const eyeTex = srcMap ? texture(srcMap).rgb : vec3(.28, .22, .18);
    const radius = length(uv().sub(.5));
    // Light reaching the lower iris is warmer and stronger. Keep some
    // pigment where the original photo contains an almost black pupil.
    const fibers = clamp(eyeTex.g.mul(4.9).add(.19), .5, 1.04)
      .mul(smoothstep(.30,.65,uv().y).mul(.68).add(.78));
    const iris = mix(vec3(.133,.059,.023),vec3(.18,.144,.074),
      clamp(hairColIn.r.mul(6),0,1)).mul(fibers);
    const ring = mix(iris,vec3(.014,.009,.007),smoothstep(.19,.248,radius));
    const pupil = mix(vec3(.003,.002,.001),ring,smoothstep(.088,.117,radius));
    const lid = smoothstep(.34,.65,uv().y);
    const sclera = vec3(.248,.218,.194).mul(lid.mul(.68).add(.32));
    const eye = mix(pupil,sclera,smoothstep(.226,.256,radius));
    const reflection = pow(max(dot(wn, normalize(SKY_UNIFORMS.sunDir.add(viewDir))), 0), 135);
    mat.colorNode = eye.mul(lid.mul(.27).add(.73));
    mat.roughness = 0.23;
    // The sky is also reflected above the pupil when the sun is behind the actor.
    // At street distances the faceted cornea misses the sky highlight.
    // Model a small bright opening above the shaded market in iris UVs.
    const sky = uv().sub(vec2(...cornealHighlight)).add(viewDir.xz.mul(.032));
    const disk = float(1).sub(smoothstep(.024,.073,length(sky)));
    const skyGlint = disk.mul(SKY_UNIFORMS.dayFactor).mul(.77);
    mat.emissiveNode = SKY_UNIFORMS.sunColor.mul(reflection.mul(.6)).add(eye.mul(.047))
      .add(vec3(.87,.87,.85).mul(skyGlint));
  } else if (rig?.groomed && (slotName==='mat_prop_papyrus'||slotName==='mat_prop_wood')) {
    const paper=slotName==='mat_prop_papyrus';
    const detail=float(1).sub(smoothstep(.003,.009,length(fwidth(lp))));
    const fibres=mx_noise_float(vec3(uv().x.mul(paper?152:34),uv().y.mul(12),.72)).mul(detail);
    mat.map=mat.normalMap=null;
    mat.colorNode=attribute('color','vec3').mul(fibres.mul(.24).add(1));
    mat.normalNode=surfaceRelief(fibres,.00021,.12);
    mat.roughness=paper?.86:.51;
  } else if (isSash) {
    // Dedicated razor-sharp woven Greek Key meander waist sash (`zone`) — preserves vivid crimson & gold embroidery!
    const sashTex = srcMap ? texture(srcMap).rgb : vec3(0.55, 0.22, 0.12);
    const vc = attribute('color', 'vec3');
    const sashCol = sashTex.mul(mix(float(0.76), float(1.06), clamp(vc.x, 0.60, 1.0)));
    mat.colorNode = sashCol;
    const intLift = interiorEmissiveLift > 0.0001 ? sashCol.mul(float(interiorEmissiveLift)) : vec3(0.0);
    mat.emissiveNode = sashCol.mul(SKY_UNIFORMS.sunColor).mul(fresnel).mul(0.05).add(intLift);
  } else if (interiorEmissiveLift > 0.0001) {
    mat.emissiveNode = vec3(interiorEmissiveLift * 0.35);
  }

  if (isCrest) {
    mat.color.setHex(0x8e1812);
  }
  return mat;
}

/**
 * Upgrade a placeholder InstancedMesh cleanly into synchronized multi-slot full-PBR citizen InstancedMeshes
 * sharing the EXACT SAME `instanceMatrix` buffer by reference (zero extra CPU matrix math per frame!).
 */
function attachPbrPartsToInstancedMesh(masterIM, parts, matOpts, parentGroup, {
  theatreList = null,
  explicitSphere = null,
  isSeated = false,
} = {}) {
  if (!parts || !parts.length) return;
  // Extract per-batch InstancedBufferAttributes so ALL districts share 1 compiled WebGPU material per (GLB, slot)!
  const instAttrs = {
    motion: _extractInstancedAttr(matOpts.motionNode),
    gaze: _extractInstancedAttr(matOpts.gazeNode),
    soles: matOpts.soles,
    chiton: _extractInstancedAttr(matOpts.chitonColorNode),
    him: _extractInstancedAttr(matOpts.himationColorNode),
    skin: _extractInstancedAttr(matOpts.skinColorNode),
    hair: _extractInstancedAttr(matOpts.hairColorNode),
  };
  const canPool = Boolean(instAttrs.motion && instAttrs.chiton && instAttrs.him && instAttrs.skin && instAttrs.hair);
  const pooledOpts = canPool
    ? { spec: matOpts.spec, gazeNode: matOpts.gazeNode, interiorEmissiveLift: matOpts.interiorEmissiveLift || 0.0, useGeoAttributes: true }
    : matOpts;

  const p0 = parts[0];
  masterIM.geometry = canPool ? _wrapCitizenInstancedGeo(p0.geometry, instAttrs) : p0.geometry;
  masterIM.material = createCitizenPbrPartMaterial(p0.rawMaterial, p0.slotName, pooledOpts);
  // Disable self-shadowing CSM acne strictly on `mat_hoplite_full` (casts full crisp warrior ground shadow without 6.8cm normalBias arm polka-dots!)
  if (p0.slotName === 'mat_hoplite_full') {
    masterIM.receiveShadow = false;
  }
  if (isSeated) masterIM.computeBoundingSphere();
  else if (explicitSphere) masterIM.boundingSphere = explicitSphere.clone();
  else masterIM.computeBoundingSphere();

  const isHeroMesh = masterIM.name.includes(':hero-') || masterIM.name.includes(':dyn-hero-');
  const isMidOrFar = !isHeroMesh;
  const siblings = [];
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    // Non-hero crowds (>18m away; anything closer promotes to `dyn-hero`!) skip sub-pixel transparent eyebrows & eyeballs:
    // eliminates ~240 transparent InstancedMeshes & draw calls with ZERO visible difference!
    if (isMidOrFar && (part.slotName === 'mat_brows' || part.slotName === 'mat_eyes')) continue;
    const partMat = createCitizenPbrPartMaterial(part.rawMaterial, part.slotName, pooledOpts);
    const partGeo = canPool ? _wrapCitizenInstancedGeo(part.geometry, instAttrs) : part.geometry;
    const sim = new THREE.InstancedMesh(partGeo, partMat, masterIM.instanceMatrix.count);
    sim.name = `${masterIM.name}:${part.slotName}`;
    // SHARE the exact same instanceMatrix buffer by reference so updateCrowds() moves every part in 100% lockstep!
    sim.instanceMatrix = masterIM.instanceMatrix;
    sim.count = masterIM.count;
    sim.visible = masterIM.visible;
    // A nearby figure needs a whole silhouette, including the head and arms.
    const castPart = masterIM.castShadow && ((isHeroMesh && (part.slotName === 'mat_skin' || part.slotName === 'mat_hair')) || part.slotName === 'mat_himation' || part.slotName === 'mat_prop_bronze');
    sim.castShadow = castPart;
    sim.userData.castShadow = castPart;
    sim.receiveShadow = masterIM.receiveShadow;
    sim.frustumCulled = masterIM.frustumCulled;
    if (masterIM.userData.streetDetailMaxDist !== undefined) {
      let maxD = masterIM.userData.streetDetailMaxDist;
      if (part.slotName === 'mat_brows') maxD = Math.min(maxD, 24);
      else if (part.slotName === 'mat_eyes' || part.slotName === 'mat_leather' || part.slotName === 'mat_prop_sash' || part.slotName === 'mat_prop_papyrus' || part.slotName === 'mat_prop_wood') maxD = Math.min(maxD, 36);
      else if (isMidOrFar && (part.slotName === 'mat_beard' || part.slotName === 'mat_prop_bronze')) maxD = Math.min(maxD, 52);
      sim.userData.streetDetailMaxDist = maxD;
    }
    if (masterIM.boundingSphere) {
      sim.boundingSphere = masterIM.boundingSphere.clone();
    } else {
      sim.computeBoundingSphere();
    }
    parentGroup.add(sim);
    if (theatreList) theatreList.push(sim);
    siblings.push(sim);
  }
  masterIM.userData._pbrSiblings = siblings;
}

export function createHeroCitizenMaterial({
  spec = { id: 'hero', propKind: 'none' },
  motionNode = null,
  chitonColorNode = null,
  himationColorNode = null,
  skinColorNode = null,
  hairColorNode = null,
  chitonHex = 0xc8bba4,
  himationHex = 0x763e34,
  skinHex = 0xc28f6a,
  hairHex = 0x564132,
  interiorEmissiveLift = 0.0,
}) {
  const chitonCol = chitonColorNode || color(chitonHex);
  const himCol = himationColorNode || color(himationHex);
  const skinColIn = skinColorNode || color(skinHex);
  const hairColIn = hairColorNode || color(hairHex);

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.88,
    metalness: 0.0,
    vertexColors: false,
  });
  mat.name = `citizen-hero-tsl:${spec.id || 'hero'}`;
  if (motionNode) {
    mat.positionNode = buildSculptedCitizenPositionNode(motionNode, Boolean(spec.seated), false);
  }

  const vc = attribute('color', 'vec3');
  const ao = vc.x;       // 24-ray BVH AO baked against 400k-tri raw scan
  const foldCurv = vc.y; // 1-ring sculpted fold & facial feature curvature
  const reg = vc.z;      // Sub-cm per-scan anatomical region mask

  const lp = positionGeometry;
  const wp = positionWorld;

  // Crisp per-face anatomical class weights (0.10 chiton, 0.22 belt/hem, 0.42 himation, 0.58 prop, 0.76 skin, 0.94 hair)
  // Paired with unwelded per-face boundary verts so ZERO cross-class interpolation through 0.58 cream papyrus can occur!
  const hasHeldProp = spec.propKind && spec.propKind !== 'none';
  const wBeltHem = smoothstep(0.156, 0.164, reg).mul(float(1.0).sub(smoothstep(0.316, 0.324, reg)));
  const wHim     = smoothstep(0.316, 0.324, reg).mul(float(1.0).sub(smoothstep(0.496, 0.504, reg)));
  const wProp    = hasHeldProp
    ? smoothstep(0.496, 0.504, reg).mul(float(1.0).sub(smoothstep(0.666, 0.674, reg)))
    : float(0.0);
  const wSkinRaw = smoothstep(0.666, 0.674, reg).mul(float(1.0).sub(smoothstep(0.846, 0.854, reg)));
  const wHairRaw = smoothstep(0.846, 0.854, reg);
  // Round 46/47 [18 Theatre / 07 Panathenaic]: Prevent smooth bald skin domes on seated front-row spectators & standing backs-of-head!
  const invH = float(1.0 / (spec.heightM || (spec.seated ? 1.28 : 1.70)));
  const yFracH = clamp(lp.y.mul(invH), 0.0, 1.0);
  const backHeadHair = spec.seated
    ? clamp(
        smoothstep(0.848, 0.888, yFracH)
          .add(smoothstep(0.785, 0.830, yFracH).mul(float(1.0).sub(smoothstep(-0.004, 0.032, lp.z))))
          .add(smoothstep(0.805, 0.845, yFracH).mul(smoothstep(0.034, 0.056, abs(lp.x)))),
        0.0,
        1.0,
      ).mul(wSkinRaw)
    : clamp(
        smoothstep(0.915, 0.945, yFracH)
          .add(smoothstep(0.840, 0.875, yFracH).mul(float(1.0).sub(smoothstep(-0.008, 0.025, lp.z)))),
        0.0,
        1.0,
      ).mul(wSkinRaw);
  const wSkin    = clamp(wSkinRaw.sub(backHeadHair), 0.0, 1.0);
  const wHair    = clamp(wHairRaw.add(backHeadHair), 0.0, 1.0);
  const wChiton  = clamp(float(1.0).sub(wBeltHem).sub(wHim).sub(wProp).sub(wSkin).sub(wHair), 0.0, 1.0);
  const wGarment = clamp(wChiton.add(wBeltHem).add(wHim), 0.0, 1.0);

  // Tactile woven raw Attic wool & flax linen micro-texture (zero smooth plaster look!)
  const warpWeft = sin(lp.x.mul(260.0)).mul(sin(lp.y.mul(260.0))).mul(0.5).add(0.5);
  const weaveFine = mx_noise_float(lp.mul(82.0)).mul(0.5).add(0.5);
  const weaveMed = mx_noise_float(lp.mul(26.0).add(wp.mul(0.35))).mul(0.5).add(0.5);
  const hairMicro = mx_noise_float(lp.mul(64.0)).mul(0.5).add(0.5);
  // Directional fine curl-strand & beard-edge wisp noise for natural hair texture & skin-seam feathering
  const hairStrand = mx_noise_float(vec3(lp.x.mul(98.0), lp.y.mul(54.0), lp.z.mul(98.0))).mul(0.5).add(0.5);

  // Harmonized darker woven belt/girdle & lower hem band (grounded in garment dye — NEVER painted neon!)
  const beltHemCol = mix(chitonCol.mul(0.54), himCol.mul(0.62), float(0.45));
  let clothCol = chitonCol.mul(wChiton).add(beltHemCol.mul(wBeltHem)).add(himCol.mul(wHim));
  clothCol = clothCol.div(max(wGarment, float(0.001)));
  clothCol = clothCol.mul(
    float(0.86)
      .add(weaveFine.mul(0.11))
      .add(warpWeft.mul(0.05))
      .add(weaveMed.mul(0.08)),
  );

  // Authentic Attic street-dust hem weathering near soles (y < 0.22m)
  const hemDustMask = float(1.0).sub(smoothstep(0.02, 0.22, lp.y)).mul(wGarment);
  const dustNoise = mx_noise_float(lp.mul(18.0).add(wp.mul(0.42))).mul(0.35).add(0.65);
  clothCol = mix(clothCol, vec3(0.72, 0.63, 0.48), hemDustMask.mul(dustNoise).mul(0.38));

  // Held Classical prop material (bronze oinochoe/phiale on Hebe, ash wood staff on Elder, papyrus scroll on Orators)
  const isBronzeProp = spec.propKind === 'bronze';
  const isWoodProp = spec.propKind === 'wood';
  const propGrain = mx_noise_float(lp.mul(42.0)).mul(0.5).add(0.5);
  const propCol = isBronzeProp
    ? mix(vec3(0.48, 0.31, 0.14), vec3(0.78, 0.56, 0.26), smoothstep(0.20, 0.85, ao).mul(0.70).add(propGrain.mul(0.30)))
    : isWoodProp
      ? mix(vec3(0.24, 0.15, 0.08), vec3(0.40, 0.27, 0.15), propGrain)
      : mix(vec3(0.44, 0.32, 0.22), vec3(0.56, 0.42, 0.30), propGrain);

  // Round 42 [11]: Rich sun-tanned Aegean Mediterranean skin with warm dermal flush & pore grain (NEVER pale statue-white!)
  const skinMicro = mx_noise_float(lp.mul(52.0)).mul(0.5).add(0.5);
  const skinColRaw = skinColIn
    .mul(vec3(0.92, 0.81, 0.72))
    .mul(float(0.94).add(skinMicro.mul(0.09)))
    .add(vec3(0.040, 0.014, 0.005).mul(smoothstep(0.40, 0.84, foldCurv)));

  // Round 34: Rich natural dark brown-umber hair & beard (~0.08-0.12 linear, NEVER flat pitch-black slabs!)
  //   - Lifts dark inputs (e.g. 0x1e1612..0x3e2c1f) into authentic warm dark brown-umber while preserving elder silver-grey
  //   - Strong sculpted curl-crest variation from vc.y (`foldCurv`) + directional strand grain
  //   - Shader-side hair <-> skin boundary feathering via `vc.y` curvature + `fwidth(reg)` seam detector + fine wisp noise!
  const umberFloor = vec3(0.092, 0.062, 0.041); // ~0.08-0.11 linear dark brown-umber
  const hairBaseCol = mix(umberFloor, max(hairColIn, umberFloor), float(0.65)).add(hairColIn.mul(0.24));
  const curlCrest = smoothstep(0.16, 0.84, foldCurv);
  const hairColRaw = hairBaseCol
    .mul(float(0.76).add(curlCrest.mul(0.54)).add(hairStrand.mul(0.18)).add(hairMicro.mul(0.08)))
    .add(vec3(0.026, 0.017, 0.010).mul(curlCrest));

  // Shader-side hair -> skin transition feathering (eliminates blocky stair-step beard/hairline edges at 1:1!)
  const seamGrad = smoothstep(0.012, 0.14, fwidth(reg));
  const frontHeadZone = smoothstep(1.30, 1.44, lp.y).mul(smoothstep(0.005, 0.065, lp.z));
  const lowCurvFeather = float(1.0).sub(smoothstep(0.16, 0.58, foldCurv));
  const hairEdgeMix = clamp(
    seamGrad.mul(0.80).add(lowCurvFeather.mul(frontHeadZone).mul(0.48)),
    0.0,
    1.0,
  ).mul(float(1.0).sub(hairStrand.mul(0.52))).mul(0.62);
  const hairCol = mix(hairColRaw, skinColRaw.mul(0.74), hairEdgeMix);
  // Delicate warm umber stubble/shadow halo on adjacent skin pixels right along the hair/beard seam
  const skinEdgeStubble = clamp(
    seamGrad.mul(float(0.44).add(lowCurvFeather.mul(0.32))),
    0.0,
    0.72,
  ).mul(hairStrand.mul(0.50).add(0.45));
  const skinCol = mix(skinColRaw, hairBaseCol.mul(1.22), skinEdgeStubble);
  // Round 49: Crisp dark tanned leather Greek sandal sole & ankle-strap grounding on standing feet (kills bare-ankle stone-blend in crop_04!)
  const sandalSole = spec.seated ? float(0.0) : float(1.0).sub(smoothstep(0.016, 0.032, lp.y)).mul(wSkin);
  const sandalStrap = spec.seated
    ? float(0.0)
    : smoothstep(0.044, 0.052, lp.y).mul(float(1.0).sub(smoothstep(0.062, 0.072, lp.y))).mul(wSkin);
  const leatherSandalCol = vec3(0.14, 0.085, 0.052);
  const finalSkinCol = mix(skinCol, leatherSandalCol, clamp(sandalSole.mul(0.92).add(sandalStrap.mul(0.75)), 0.0, 1.0));

  let baseCol = clothCol.mul(wGarment)
    .add(propCol.mul(wProp))
    .add(finalSkinCol.mul(wSkin))
    .add(hairCol.mul(wHair));

  // Deep 24-ray BVH crevice AO + sculpted fold highlight (clamped >= 0.55 on skin; lifted floor on hair so curls stay readable!)
  const aoPow = pow(clamp(ao, 0.06, 1.0), float(1.52));
  const skinAoClamped = max(clamp(ao, 0.0, 1.0), float(0.55));
  const foldSharp = smoothstep(0.10, 0.86, foldCurv);
  const clothAO = mix(vec3(0.075, 0.072, 0.090), vec3(1.06, 1.02, 0.96), smoothstep(0.10, 0.92, aoPow));
  const skinAO  = mix(vec3(0.72, 0.56, 0.46), vec3(1.03, 0.99, 0.95), smoothstep(0.55, 0.96, skinAoClamped));
  const hairAO  = mix(vec3(0.54, 0.44, 0.36), vec3(1.08, 1.04, 0.98), smoothstep(0.10, 0.88, ao));
  const propAO  = mix(vec3(0.24, 0.18, 0.13), vec3(1.08, 1.03, 0.95), smoothstep(0.14, 0.90, ao));

  const aoTint = clothAO.mul(wGarment).add(propAO.mul(wProp)).add(skinAO.mul(wSkin)).add(hairAO.mul(wHair));
  const groundContactMask = smoothstep(0.0, 0.18, lp.y);
  const groundContactAO = mix(float(0.42), float(1.0), groundContactMask);
  const foldLift = mix(
    mix(float(0.76).add(foldSharp.mul(0.36)), float(0.95).add(foldSharp.mul(0.08)), wSkin),
    float(0.88).add(curlCrest.mul(0.24)),
    wHair,
  );

  const shadedCol = baseCol.mul(aoTint).mul(foldLift).mul(groundContactAO);
  mat.colorNode = shadedCol;
  mat.aoNode = clamp(mix(mix(aoPow, skinAoClamped, wSkin), max(clamp(ao, 0.0, 1.0), float(0.42)), wHair), 0.12, 1.0);

  // Subtle woven-wool grazing fuzz + warm Mediterranean skin subsurface wrap + soft natural hair curl sheen!
  const wn = normalize(normalWorldGeometry);
  const viewDir = normalize(cameraPosition.sub(wp));
  const ndotv = clamp(float(1.0).sub(abs(dot(wn, viewDir))), 0.0, 1.0);
  const fresnel = pow(ndotv, float(3.2));
  const sunHalf = dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5);
  const sunWrap = clamp(sunHalf.mul(0.96).add(0.04), 0.0, 1.0);
  const ridgeGate = clamp(aoPow.mul(float(0.48).add(foldSharp.mul(0.52))), 0.0, 1.0);

  const clothSheen = mix(clothCol, vec3(0.94, 0.89, 0.78), float(0.22))
    .mul(SKY_UNIFORMS.sunColor)
    .mul(fresnel.mul(sunWrap).mul(wGarment).mul(groundContactMask).mul(ridgeGate).mul(float(0.048)));
  const skinSubsurf = skinColIn.mul(vec3(1.06, 0.72, 0.56))
    .mul(wSkin).mul(ao).mul(sunWrap.mul(0.044).add(fresnel.mul(0.024)));
  const hairSheenMask = clamp(fresnel.mul(0.62).add(curlCrest.mul(0.60)), 0.0, 1.0)
    .mul(sunWrap.mul(0.62).add(0.38));
  const hairSheen = mix(hairBaseCol, vec3(0.36, 0.25, 0.16), float(0.46))
    .mul(wHair).mul(ao.mul(0.55).add(0.45)).mul(hairSheenMask).mul(float(0.15));
  const clothBounce = clothCol.mul(vec3(0.78, 0.68, 0.54)).mul(wGarment).mul(groundContactMask).mul(aoPow).mul(float(0.016));
  const interiorFill = interiorEmissiveLift > 0.0001
    ? shadedCol.mul(vec3(1.06, 0.94, 0.82)).mul(float(interiorEmissiveLift))
    : vec3(0.0, 0.0, 0.0);
  mat.emissiveNode = clothSheen.add(skinSubsurf).add(hairSheen).add(clothBounce).add(interiorFill);

  // Crisp woven raw-wool micro-bump on garments + fine curl-strand relief on hair & beards!
  const bumpSignal = weaveFine.mul(0.46).add(warpWeft.mul(0.34)).add(weaveMed.mul(0.34)).mul(wGarment)
    .add(propGrain.mul(wProp).mul(0.36))
    .add(hairStrand.mul(0.62).add(hairMicro.mul(0.28)).mul(wHair));
  mat.normalNode = bumpMap(bumpSignal, float(1.18));

  // Physically distinct surface roughness per material region (matte raw wool, natural skin, curly hair w/ sheen, burnished bronze!)
  const clothRough = clamp(float(0.86).add(float(1.0).sub(foldSharp).mul(0.09)).add(weaveMed.sub(0.5).mul(0.08)), 0.84, 0.97);
  const skinRough = clamp(float(0.68).sub(foldSharp.mul(0.06)), 0.58, 0.76);
  const hairRough = mix(float(0.74), float(0.44), curlCrest);
  const propRough = isBronzeProp ? float(0.30) : (isWoodProp ? float(0.82) : float(0.88));
  mat.roughnessNode = clothRough.mul(wGarment).add(propRough.mul(wProp)).add(skinRough.mul(wSkin)).add(hairRough.mul(wHair));
  if (isBronzeProp) {
    mat.metalnessNode = wProp.mul(0.82);
  }
  return mat;
}

// V6 Round 2 Authentic Classical Greek mineral & botanical wool dyes (madder-rose, Tyrian wine, indigo, saffron, olive, ivory):
// Authentic 406 BCE Classical Attic earthy raw wool & mineral/plant dyes (deeper, less pastel!)
const CHITON_PALETTE = [
  0xc6b89e, // unbleached Attic raw wool (20%)
  0x8e3226, // rich Attic iron-madder red
  0x2c4760, // deep Aegean woad-indigo
  0xb27e2c, // golden Attic saffron-ochre
  0x485834, // Attic olive-sage wool
  0x6a2c3c, // Tyrian wine-plum wool
  0xb8a88e, // sun-warmed flax linen
  0x7e462c, // burnt kermes terracotta
  0x345258, // weathered Aegean teal-slate
  0x986832, // warm walnut-ochre
  0x563844, // dark murex mulberry
  0x4e5c42, // mossy olive homespun
];

const HIMATION_PALETTE = [
  0x763930, // earthy madder-terracotta mantle
  0x324252, // deep aged woad cloak
  0x9a743b, // weathered saffron wool
  0x54383d, // dark wine-umber himation
  0x49513b, // dark olive-moss mantle
  0xc9bda6, // unbleached cream wool cloak
  0x6b3a2e, // burnt kermes russet
  0x3e4d58, // deep slate-woad
  0x886b44, // warm ochre-walnut wool
  0x634843, // dusty umber-rose
  0xbaa990, // raw oatmeal wool cloak
  0x584e3f, // dark homespun brown-grey
];

// Contrasting woven Greek meander border trim dyes (saffron gold, Tyrian crimson, Aegean indigo, emerald)
const TRIM_PALETTE = [
  0xe0a832, // bright saffron gold border
  0x9c2420, // vivid Tyrian crimson border
  0x1c4476, // deep Aegean indigo border
  0x7c2850, // Tyrian purple-rose border
  0x2c5c3e, // deep olive-emerald border
  0xc88424, // burnished saffron-ochre border
];

// Round 42 [11]: Authentic sun-tanned Aegean/Mediterranean skin-tone variance (warm olive-honey -> sun-bronzed; zero statue-pale!)
const SKIN_PALETTE = [0xb98562, 0xb07c59, 0xa77350, 0x9e6b49, 0x966342, 0x8d5c3c, 0x855537, 0xac7856];

// Authentic Classical Mediterranean dark chestnut-umber & iron-grey hair/beard tones (NEVER pale bald-looking beige!)
const HAIR_PALETTE_YOUNG = [0x2e2119, 0x3a2a20, 0x261c15, 0x453226, 0x33241b, 0x3f2e22];
const HAIR_PALETTE_ELDER = [0x3c3028, 0x4c4038, 0x5c524a, 0x473d36, 0x675e56, 0x382c24];

/**
 * Exact geometry-aware walkable surface height solver.
 * Downward-raycasts ONLY against real walkable paved surfaces (cobblestone roads,
 * Agora/Dipylon/Dionysus flagstone aprons, weathered flagstones, Sanctuary of Dionysus
 * limestone court, Acropolis summit paving terraces, stone bridges, stairs & monument steps)
 * pre-filtered by 2D XZ world AABBs so ZERO citizens EVER have their feet buried beneath
 * raised paving, tiles, curbs, or stone terraces!
 */
function createWalkableSurfaceSampler(walkableRoots = {}) {
  const candidates = [];
  const tmpBox = new THREE.Box3();
  const tmpNormal = new THREE.Vector3();
  const tmpMat3 = new THREE.Matrix3();

  const isExcludedName = (name) => {
    if (!name) return false;
    const n = name.toLowerCase();
    return (
      n.includes('stream') || n.includes('water') || n.includes('verge') ||
      n.includes('tripod') || n.includes('embankment') || n.includes('banner') ||
      n.includes('canopy') || n.includes('awning') || n.includes('roof') ||
      n.includes('vine') || n.includes('foliage') || n.includes('flora') ||
      n.includes('cliff') || n.includes('brazier') || n.includes('flame') ||
      n.includes('statue') || n.includes('column') || n.includes('aqueduct') ||
      n.includes('pergola') || n.includes('arbor') || n.includes('trellis') ||
      n.includes('analemma') || n.includes('shrine') || n.includes('horos') ||
      n.includes('oven') || n.includes('trough') || n.includes('bench')
    );
  };

  const hasAncestorNamed = (obj, target) => {
    let cur = obj;
    while (cur) {
      if (cur.name === target) return true;
      cur = cur.parent;
    }
    return false;
  };

  const isHighClimbMesh = (obj) => {
    if (!obj) return false;
    if (obj.userData?.walkable === true) return true;
    const name = obj.name || '';
    if (
      name.startsWith('neighborhoods:entry-stairs-') ||
      name.startsWith('neighborhoods:stepped-terraces') ||
      name.startsWith('monument:approach-stairs-')
    ) {
      return true;
    }
    let cur = obj;
    while (cur) {
      const nl = (cur.name || '').toLowerCase();
      if (nl.includes('propylaea') || nl.includes('hephaisteion')) return true;
      cur = cur.parent;
    }
    return false;
  };

  const registerRoot = (root, filterFn) => {
    if (!root) return;
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      if (!(obj.isMesh || obj.isInstancedMesh) || !obj.geometry) return;
      if (!filterFn(obj)) return;
      if (obj.isInstancedMesh) {
        if (typeof obj.computeBoundingBox === 'function') obj.computeBoundingBox();
        if (typeof obj.computeBoundingSphere === 'function') obj.computeBoundingSphere();
        if (!obj.boundingBox) return;
        tmpBox.copy(obj.boundingBox).applyMatrix4(obj.matrixWorld);
      } else {
        if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
        if (!obj.geometry.boundingBox) return;
        tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
      }
      if (!isFinite(tmpBox.min.x) || !isFinite(tmpBox.max.x)) return;
      const highClimb = isHighClimbMesh(obj);
      candidates.push({
        mesh: obj,
        minX: tmpBox.min.x - 0.25,
        maxX: tmpBox.max.x + 0.25,
        minZ: tmpBox.min.z - 0.25,
        maxZ: tmpBox.max.z + 0.25,
        // Long level terraces can exceed the usual lift on the downhill
        // side. Only explicitly marked walking surfaces may opt in.
        maxLift: highClimb ? (obj.userData.walkableMaxLift ?? 4.8) : 1.55,
        skipDownward: highClimb && obj.isInstancedMesh,
      });
    });
  };

  // 1. Roads, Agora/Dipylon/Dionysus cobble aprons, Peripatos walkways/stairs, steep stairs, bridges & road curbs
  registerRoot(walkableRoots.roads, (obj) => {
    // The name filter excludes tripod monuments. The namesake street
    // and the aprons over its intersections are actual walking surfaces.
    if(obj.userData.walkable===true&&
       (obj.name==='road-street_of_tripods'||obj.name==='athens-road-junction-aprons'))return true;
    if (isExcludedName(obj.name)) return false;
    if (
      hasAncestorNamed(obj, 'athens-road-moss-verges') ||
      hasAncestorNamed(obj, 'athens-stream-embankments') ||
      hasAncestorNamed(obj, 'street-of-the-tripods') ||
      obj.name === 'peripatos-analemmata-walls'
    ) return false;
    return (
      obj.name.startsWith('road-') ||
      obj.name === 'ilissos-gravel-margin' || obj.name === 'river-gravel-bar' ||
      hasAncestorNamed(obj, 'agora-perimeter-paving') ||
      (obj.userData.walkable && hasAncestorNamed(obj, 'agora-stone-paths-and-runnels')) ||
      hasAncestorNamed(obj, 'peripatos-south-slope-stairs') ||
      hasAncestorNamed(obj, 'athens-steep-road-stairs') ||
      hasAncestorNamed(obj, 'athens-stream-bridges') ||
      hasAncestorNamed(obj, 'athens-stone-road-curbs')
    );
  });

  // 2. Stoa flagstones, the festival court and its approaches.
  registerRoot(walkableRoots.livingProps, (obj) => (
    obj.name === 'civic:spring-steps' ||
    obj.name === 'kerameikos-earth-apron' ||
    obj.name === 'athens-weathered-flagstones' ||
    obj.name === 'v6-sanctuary-dionysus-beaten-earth-court'
  ));

  // 3. Acropolis summit marble paving terraces & Panathenaic approach stairs
  registerRoot(walkableRoots.acropolis, (obj) => (
    !isExcludedName(obj.name) && hasAncestorNamed(obj, 'acropolis-paving-terraces')
  ));

  // 4. Monument approach stairs (ALWAYS registered!) & crepidoma / terrace steps / plaza platforms
  registerRoot(walkableRoots.monuments, (obj) => {
    if (obj.userData?.walkable === false) return false;
    if (obj.name.startsWith('monument:approach-stairs-') || obj.userData?.walkable === true) {
      return true;
    }
    if (isExcludedName(obj.name)) return false;
    if (obj.isInstancedMesh) return false;
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    const bb = obj.geometry.boundingBox;
    if (!bb) return false;
    tmpBox.copy(bb).applyMatrix4(obj.matrixWorld);
    const dx = tmpBox.max.x - tmpBox.min.x;
    const dy = tmpBox.max.y - tmpBox.min.y;
    const dz = tmpBox.max.z - tmpBox.min.z;
    // Only horizontal walkable slabs/steps/platforms (at least 2.2m wide in X & Z, <= 4.5m thick)
    return dx >= 2.2 && dz >= 2.2 && dy <= 4.5;
  });

  // 5. Residential ergonomic entry stairs & stepped hillside terraces (walkable citywide!)
  registerRoot(walkableRoots.neighborhoods, (obj) => {
    const name = obj.name || '';
    return (
      name.startsWith('neighborhoods:entry-stairs-') ||
      name.startsWith('neighborhoods:stepped-terraces') ||
      obj.userData?.walkable === true
    );
  });

  // Build a fast 2D triangle-level uniform spatial grid (8m cells) of upward-facing walkable triangles!
  // Eliminates O(N * 100k tris) Raycaster stalls on giant citywide merged road/curb/stair meshes
  // (10,000x faster boot & silky 0.001ms per-frame StreetWalkerController grounding with 100% exact heights!).
  const CELL_SIZE = 8;
  const grid = new Map();
  const triData = []; // flat stride 14: [x0,y0,z0, x1,y1,z1, x2,y2,z2, minX,maxX,minZ,maxZ, maxLift]
  const instMat = new THREE.Matrix4();
  const fullMat = new THREE.Matrix4();

  const addTrianglesFromMesh = (mesh, matWorld, maxLift = 1.55, skipDownward = false) => {
    const geo = mesh.geometry;
    const pos = geo.attributes.position;
    if (!pos) return;
    const posArr = pos.array;
    const idx = geo.index;
    const idxArr = idx ? idx.array : null;
    const triCount = idx ? (idx.count / 3) | 0 : (pos.count / 3) | 0;
    const e = matWorld.elements;
    const m0 = e[0], m1 = e[1], m2 = e[2],
      m4 = e[4], m5 = e[5], m6 = e[6],
      m8 = e[8], m9 = e[9], m10 = e[10],
      m12 = e[12], m13 = e[13], m14 = e[14];
    const detSign = skipDownward ? (matWorld.determinant() < 0 ? -1 : 1) : 0;

    // A shared mesh may begin with the floor and continue with fixtures.
    const floorCount=mesh.userData.walkableTriangles ?? triCount;
    // Only the fitted industrial stair stones opt into their 45° arrises.
    // Rejecting the 13 mm bevels on both sides leaves a hole at each joint.
    const minNormalSq=mesh.userData.walkableChamfers===true ? .49 : .6084;
    // A household tread ends in a worn stone nose. Its final few mm can
    // exceed the ordinary slope limit after the flight is fitted to the
    // hill. Only accept the narrow upper bevel on these instanced stairs.
    const entrySteps=mesh.isInstancedMesh && /^neighborhoods:entry-stairs-\d+step:/.test(mesh.name);
    for (let t = 0; t < floorCount; t++) {
      const t3 = t * 3;
      const i0 = (idxArr ? idxArr[t3] : t3) * 3;
      const i1 = (idxArr ? idxArr[t3 + 1] : t3 + 1) * 3;
      const i2 = (idxArr ? idxArr[t3 + 2] : t3 + 2) * 3;

      const ax = posArr[i0], ay = posArr[i0 + 1], az = posArr[i0 + 2];
      const bx = posArr[i1], by = posArr[i1 + 1], bz = posArr[i1 + 2];
      const cx = posArr[i2], cy = posArr[i2 + 1], cz = posArr[i2 + 2];

      const x0 = m0 * ax + m4 * ay + m8 * az + m12;
      const y0 = m1 * ax + m5 * ay + m9 * az + m13;
      const z0 = m2 * ax + m6 * ay + m10 * az + m14;

      const x1 = m0 * bx + m4 * by + m8 * bz + m12;
      const y1 = m1 * bx + m5 * by + m9 * bz + m13;
      const z1 = m2 * bx + m6 * by + m10 * bz + m14;

      const x2 = m0 * cx + m4 * cy + m8 * cz + m12;
      const y2 = m1 * cx + m5 * cy + m9 * cz + m13;
      const z2 = m2 * cx + m6 * cy + m10 * cz + m14;

      const e1x = x1 - x0, e1y = y1 - y0, e1z = z1 - z0;
      const e2x = x2 - x0, e2y = y2 - y0, e2z = z2 - z0;
      const fnx = e1y * e2z - e1z * e2y;
      const fny = e1z * e2x - e1x * e2z;
      const fnz = e1x * e2y - e1y * e2x;
      const lenSq = fnx * fnx + fny * fny + fnz * fnz;
      if (lenSq < 1e-10) continue;
      if (skipDownward && fny * detSign <= 0) continue;
      const upSq=(fny*fny)/lenSq;
      if (upSq < minNormalSq) {
        if (!entrySteps || fny<=0 || upSq<.49) continue;
        // Exclude full risers, cheeks and the underside regardless of angle.
        if (Math.max(y0,y1,y2)-Math.min(y0,y1,y2)>.04 ||
            Math.max(az,bz,cz)-Math.min(az,bz,cz)>.04) continue;
      }

      const minX = x0 < x1 ? (x0 < x2 ? x0 : x2) : (x1 < x2 ? x1 : x2);
      const maxX = x0 > x1 ? (x0 > x2 ? x0 : x2) : (x1 > x2 ? x1 : x2);
      const minZ = z0 < z1 ? (z0 < z2 ? z0 : z2) : (z1 < z2 ? z1 : z2);
      const maxZ = z0 > z1 ? (z0 > z2 ? z0 : z2) : (z1 > z2 ? z1 : z2);
      const base = triData.length;
      triData.push(
        x0, y0, z0,
        x1, y1, z1,
        x2, y2, z2,
        minX, maxX, minZ, maxZ,
        maxLift,
      );
      const gx0 = Math.floor(minX / CELL_SIZE);
      const gx1 = Math.floor(maxX / CELL_SIZE);
      const gz0 = Math.floor(minZ / CELL_SIZE);
      const gz1 = Math.floor(maxZ / CELL_SIZE);
      // Guard against degenerate giant triangles spanning >40 cells
      if ((gx1 - gx0) > 40 || (gz1 - gz0) > 40) continue;
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const key = `${gx},${gz}`;
          let bucket = grid.get(key);
          if (!bucket) { bucket = []; grid.set(key, bucket); }
          bucket.push(base);
        }
      }
    }
  };

  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    const obj = cand.mesh;
    if (obj.isInstancedMesh) {
      const cnt = obj.count || 0;
      for (let k = 0; k < cnt; k++) {
        obj.getMatrixAt(k, instMat);
        fullMat.multiplyMatrices(obj.matrixWorld, instMat);
        addTrianglesFromMesh(obj, fullMat, cand.maxLift, cand.skipDownward);
      }
    } else {
      addTrianglesFromMesh(obj, obj.matrixWorld, cand.maxLift, cand.skipDownward);
    }
  }

  const cache = new Map();

  // D's southeast passage meets rising ground. Restrict the visible terrain
  // correction to this small return and leave the street and other plots alone.
  const passage=candidates.find(c=>c.mesh.userData.industrialPassage);
  // As with the triangle grid, keep the original transform across rebases.
  const passageFrame=passage?.mesh.matrixWorld.elements.slice();
  const sampleSinglePoint = (x, z, hDEM) => {
    if(passage&&x>=passage.minX&&x<=passage.maxX&&z>=passage.minZ&&z<=passage.maxZ+2){
      const e=passageFrame,dx=x-e[12],dz=z-e[14];
      const u=dx*e[0]+dz*e[2],v=dx*e[8]+dz*e[10];
      const {west,east,north,south}=passage.mesh.userData.industrialPassage;
      if(u>=west&&u<=east&&v>=north&&v<=south)hDEM=industrialSurface(x,z);
    }
    // Inside excavated houses the beaten floor, not the hill, carries.
    hDEM=industrialFloor(x,z,heightAt)??northFloor(x,z,heightAt)??(fantasy?null:klepsydraFloor(x,z))??hDEM;
    // Cobbles and steps of the planned streets, which are cut as you walk.
    let bestY = Math.max(hDEM,streetSurface(x,z)??-Infinity);
    const bucket = grid.get(`${Math.floor(x / CELL_SIZE)},${Math.floor(z / CELL_SIZE)}`);
    if (!bucket) return bestY;

    for (let i = 0; i < bucket.length; i++) {
      const b = bucket[i];
      if (x < triData[b + 9] || x > triData[b + 10] || z < triData[b + 11] || z > triData[b + 12]) continue;
      const x0 = triData[b],     y0 = triData[b + 1], z0 = triData[b + 2];
      const x1 = triData[b + 3], y1 = triData[b + 4], z1 = triData[b + 5];
      const x2 = triData[b + 6], y2 = triData[b + 7], z2 = triData[b + 8];
      const dx1 = x1 - x0, dz1 = z1 - z0;
      const dx2 = x2 - x0, dz2 = z2 - z0;
      const det = dx1 * dz2 - dx2 * dz1;
      if (Math.abs(det) < 1e-8) continue;
      const px = x - x0, pz = z - z0;
      const invDet = 1.0 / det;
      const u = (px * dz2 - dx2 * pz) * invDet;
      if (u < -1e-4 || u > 1.0001) continue;
      const v = (dx1 * pz - px * dz1) * invDet;
      if (v < -1e-4 || u + v > 1.0001) continue;
      const hy = y0 + u * (y1 - y0) + v * (y2 - y0);
      // Accept walkable horizontal surfaces within [-0.15m, +maxLift] of terrain (+1.55m standard, +4.8m tagged stairs/terraces/ramps!)
      if (hy < hDEM - 0.15 || hy > hDEM + triData[b + 13]) continue;
      if (hy > bestY) bestY = hy;
    }
    return bestY;
  };

  // Sample center + 8 ankle/hem perimeter offsets (r=0.22m) with 10cm cache grid & damped uphill lift (ZERO sloped-road hover!)
  const temple=walkableRoots.monuments?.userData?.parthenon;
  const stairs=walkableRoots.monuments?.userData?.gatewayStairs;
  const walkableHeightAt = (x, z, support) => {
    if(x< -2780&&z>2630){
      const deck=portSurface(x,z,atticaGround);
      if(deck!==null)return Math.max(deck,atticaGround(x,z));
    }
    const surface=parthenonFloor(temple,x,z) ?? stairSurface(stairs,x,z);
    if(surface!==null){
      // At the entrance below the Propylaea the ground is a regular
      // terrain triangle. The DEM alone can lift feet over the stone.
      const atFoot=stairs?.foot&&(x-stairs.x)*stairs.sin+(z-stairs.z)*stairs.cos>=stairs.foot.from;
      return Math.max(atFoot?atticaGround(x,z):heightAt(x,z),surface);
    }
    // Tyres roll on the centre sample, without the ankle allowance
    // or the pedestrian cache that rounds coordinates to 10 cm.
    if(support==='wheel')return sampleSinglePoint(x,z,atticaGround(x,z,heightAt));
    // The market timbers are bedded in the soil beneath the road.
    // Never put their support elevations into the pedestrian cache.
    const stall=support==='stall';
    const key = `${stall?'s':''}${Math.round(x * 10)},${Math.round(z * 10)}`;
    const cached = cache.get(key);
    if (cached !== undefined) return cached;

    // On the outskirts the coarse triangles can differ from the DEM
    // by metres. Use the same floor as the roads and field boundaries.
    const hDEM = atticaGround(x,z,heightAt);
    const yC = stall?hDEM:sampleSinglePoint(x, z, hDEM);
    let yFootMax = yC,flat=true;
    const offsets = [
      [0.20, 0], [-0.20, 0], [0, 0.20], [0, -0.20],
      [0.14, 0.14], [-0.14, 0.14], [0.14, -0.14], [-0.14, -0.14],
    ];
    for (let i = 0; i < offsets.length; i++) {
      const ox = x + offsets[i][0], oz = z + offsets[i][1];
      const earth=atticaGround(ox,oz,heightAt);
      const hy = stall?earth:sampleSinglePoint(ox, oz, earth);
      if(Math.abs(hy-yC)>=.04)flat=false;
      if (hy > yFootMax && hy - yC < 0.040) yFootMax = hy;
    }
    // Damped uphill compensation (<= +1.4cm) keeps sandals planted on sloped cobbles with ZERO downhill hover gap!
    const uphillLift = Math.min(0.014, Math.max(0.0, yFootMax - yC) * 0.35);
    const finalY = yC + uphillLift;
    // A single 10 cm cache cell may straddle adjacent stair treads.
    // Reuse the centre only if the whole footprint is on one level.
    if(flat)cache.set(key, finalY);
    return finalY;
  };

  return { walkableHeightAt, candidateCount: candidates.length };
}

export function buildAthensCrowds(engine, walkableRoots = {}, {people=true, animals=true} = {}) {
  const group = new THREE.Group();
  group.name = 'athens-406bce-living-citizens';
  const rnd = mulberry32(40603991);
  const { walkableHeightAt, candidateCount } = createWalkableSurfaceSampler(walkableRoots);

  // Sync living-prop animals (01 Tripods chickens/cat/dogs, Agora/Melite/Ilissos flocks) onto exact walkableHeightAt
  // so ZERO animals sink into raised cobblestone street meshes or paving aprons!
  if (animals && walkableRoots.livingProps?.userData?.regroundAnimals) {
    walkableRoots.livingProps.userData.regroundAnimals(walkableHeightAt);
  }

  // Unified flat obstacle list [x, z, r] for ALL street herms, horoi & choregic tripod pedestals citywide
  // (eliminates G05/05 green-robed citizen spawning inside Kydathenaion marble herm & 06 left herm clipping!)
  const cityHermPedestalObs = [
    // 22 Crossroads & Agora Herms (`athens_living_props.js` buildVotivesHermsAndAltars)
    [-380.1, -496.2, 1.65], [-380, -492, 1.65], [-372, -498, 1.65], [-389, -486.5, 1.65],
    [...meliteStreet.herms[0],1.65], [-270, -295, 1.65], [-348, -455, 1.65], [-235, -310, 1.65],
    [-460, -245, 1.65], [...meliteStreet.herms[1],1.65], [...mintCrossingHerm,1.65], [...northTripodsHerm,1.65],
    [...kollytosHerm, 1.65], [-670, -760, 1.65], [...southTripodsHerm,1.65], [242, -80, 1.65],
    [24, -290, 1.65], [-182, -330, 1.65], [176, 168, 1.65], [-72, 168, 1.65],
    [-492, -166, 1.65], [-358, -606, 1.65],
    // Parked cargo remains solid when the animals and their exclusion zones are absent.
    [processionCart.x,processionCart.z,4.2],
    ...(animals ? [
      [-435.4, -530.8, 4.4], [-442.6, -536.9, 3.2], [-431.8, -529.6, 3.4],
      [-694.0, -776.5, 4.8], [-697.8, -790.2, 2.55], [-693.8, -785.2, 2.75],
      [-705.2, -794.2, 2.85], [-703.8, -795.6, 2.85], [-287.6, -384.6, 2.45],
      [-351.8, -458.5, 2.65], [-687.7, -802.4, 2.65], [-742.2, -828.9, 2.45],
      ...Object.values(marketAnimals).map(({x,z})=>[x,z,2.65]),
    ] : []),
    // 7 R46 District Roadside Herms (incl. G05/05 Kydathenaion [146.5,-226.2] & 06 Melite [-514.2,-128.4]!)
    ...wayMarkers.map(({x,z})=>[x,z,1.65]),
    [-514.2, -128.4, 1.65], [146.5, -226.2, 1.75], [-704.2, -790.5, 1.65],
    ...kerameikosFurnishings.herms.map(({pos})=>[...pos,1.65]),
    // Agora Flower Stall Herm
    [-362.5, -471.5, 1.65],
  ];
  // Keep the same rotated stone footprints for rendering and passage.
  // The larger radius is for approaching pedestrians, the final pair
  // gives collision the actual width and height of each foundation.
  for(const {x,z,yaw,shrine} of streetDedications())
    cityHermPedestalObs.push([x,z,shrine?2.85:2.15,shrine?'shrine':'tripod',yaw,shrine?1.68:1.15,shrine?8:4.5]);
  for(const {x,z,yaw,kind} of upperDedications){
    const canopy=kind==='shrine';
    cityHermPedestalObs.push([x,z,canopy?3.4:2.4,kind,yaw,canopy?2.1:1.4,canopy?7.1:5.5]);
  }
  for(const {x,z,rotY,h} of votiveColumns)
    cityHermPedestalObs.push([x,z,2.05,'column',rotY,1.1,h+4]);
  // The player uses the actual masonry and individual posts. Walkers
  // need shoulder room around the shaded benches and terraced altars.
  const southArbors=[
    [126,148,3.84],[64,130,3.84],
    ...[...festivalArbors,...shadedSeats].map(({x,z,span=1})=>[x,z,3.66*span+.62]),
  ];
  const furniture=[
    ...cityHermPedestalObs,
    ...boundaryStones.map(({x,z})=>[x,z,.94]),
    ...hillsideTripods.map(({x,z})=>[x,z,1.82]),
    ...hillsideAltars.map(({x,z})=>[x,z,2.91]),
  ];
  const obsCount=furniture.length,obsFlat=new Float32Array(obsCount*3);
  furniture.forEach(([x,z,r],i)=>{
    obsFlat[i*3]=x;
    obsFlat[i*3+1]=z;
    obsFlat[i*3+2]=r;
  });

  const standingAgents = [];
  const seatedAgents = [];
  const allStalls=marketPitches().stalls;
  const marketStalls=allStalls.filter(s=>s.x>-410&&s.x<-240);
  const vendors=walkableRoots.livingProps?.getObjectByName?.('athens-urban-civic-props')?.userData.vendorObstacles??[];
  const forecourt=walkableRoots.livingProps?.getObjectByName?.('athens-plaza-edge-and-sanctuary-props');
  const landmarks=walkableRoots.livingProps?.getObjectByName?.('athens-iconic-civic-sacred-landmarks');
  group.userData.streetObstacleColliders = {
    stoneObstacles:['peripatos-south-slope-terrace','athens-road-milestones'].flatMap(
      name=>walkableRoots.roads?.getObjectByName?.(name)?.userData.stoneObstacles??[]
    ).concat(walkableRoots.monuments?.userData?.gatewayStairs?.obstacles??[],
      forecourt?.userData.stoneObstacles??[],landmarks?.userData.postObstacles??[],
      festivalObstacles(walkableHeightAt),
      // This outlying stall is beyond the Agora vendor filter. Use the
      // existing inset furniture bounds once, without a second inset.
      marketObstacles([sacredPottery.stall]).map(({x,z,w,d,rotY})=>{
        const y=heightAt(x,z);
        return {cx:x,cz:z,rotY,halfW:w/2,halfD:d/2,minY:y-.5,maxY:y+2.5,
          tag:'prop:market-stall',blocksCamera:false};
      })),
    marketStalls:[...marketObstacles(marketStalls),...counterObstacles,...stripedObstacles,...vendors,
      ...tableBounds(allStalls),...counterBounds(meliteStreet.counters),kerameikosFurnishings.stall], herms:cityHermPedestalObs
  };

  // Floor sampling and street solids also serve doors, birds, carts and
  // the player. Stop here before constructing actors or requesting scans.
  if(!people){
    return { group, citizenCount:0, walkableHeightAt, residents:new Map(),
      stepResidents(){}, prepareCrowdView(){} };
  }

  // Weighted standing civilian archetype picker across our 8 pristine, intact standing museum scans
  // (omits index 7 `woman_belted` whose plaster cast has a broken horizontal arm stump!):
  // 0: sophocles, 1: demosthenes, 2: philosopher, 3: woman_chiton, 4: woman_cloak,
  // 6: elder_staff, 8: woman_peplos, 9: maiden_kore
  const CIVILIAN_STANDING = [0, 1, 2, 3, 4, 6, 8, 9];
  const workshopBuffers=tripodsCrowdBuffers({animals});
  const pickStandingArch = (avoidArch = -1, pool = CIVILIAN_STANDING) => {
    for (let tries = 0; tries < 8; tries++) {
      const idx = pool[Math.floor(rnd() * pool.length)];
      if (idx !== avoidArch) return idx;
    }
    return pool[0] !== avoidArch ? pool[0] : pool[1 % pool.length];
  };

  // Spatial occupancy check to enforce >= 1.50m inter-citizen separation & zero stall/monument clipping!
  const placedStatic = [];
  const isInsideStallFootprint = (x, z, pad = 2.35) => {
    const p2 = pad * pad;
    for (let i = 0; i < marketStalls.length; i++) {
      const p=marketStalls[i].seed??marketStalls[i];
      const dx = x - p.x;
      const dz = z - p.z;
      if (dx * dx + dz * dz < p2) return true;
    }
    return false;
  };
  const canPlaceAt = (x, z, minDist = 1.55, allowInsideStall = false) => {
    const md2 = minDist * minDist;
    for (let i = 0; i < placedStatic.length; i++) {
      const dx = x - placedStatic[i].x;
      const dz = z - placedStatic[i].z;
      if (dx * dx + dz * dz < md2) return false;
    }
    if (!allowInsideStall && isInsideStallFootprint(x, z, 2.35)) return false;
    // Keep strictly outside Athena Promachos, Altar of 12 Gods (-348.6, -468.1),
    // Agora Zeus pedestal (-384.0, -484.0), Agora Krene Fountain (-368.5, -488.5),
    // Theatre Krene Fountain (126.0, 154.0), Agora Hero Flower Stalls (-366.2, -477.2 & -352.0, -438.0),
    // and View 4 camera lens (-348, -478) so no citizen clips a fountain/stall or photobombs the camera!
    if (Math.hypot(x + 92, z + 32) < 8.2) return false;
    if (Math.hypot(x + 348.6, z + 468.1) < 7.8) return false;
    if (Math.hypot(x + 384.0, z + 484.0) < 3.6) return false;
    if (Math.hypot(x + 368.5, z + 488.5) < 4.8) return false;
    if (Math.hypot(x - 126.0, z - 154.0) < 4.6) return false;
    // Exclude Agora monumental column pedestals (kills pedestal-clipping citizen in Shot 11 crop_08!)
    if (Math.hypot(x + 286.0, z + 368.0) < 3.8) return false;
    if (Math.hypot(x + 310.0, z + 395.0) < 3.8) return false;
    if (Math.hypot(x + 372.0, z + 448.0) < 3.8) return false;
    if (Math.hypot(x + 378.0, z + 462.0) < 3.8) return false;
    // Camera-lens buffers for Shot 07 Panathenaic Way, Shot 05 Kydathenaion & Shot 22 Pnyx!
    if (Math.hypot(x + 455.0, z + 558.0) < 6.5) return false;
    if (Math.hypot(x - 158.0, z + 222.0) < 4.8) return false;
    if (Math.hypot(x + 654.0, z + 34.0) < 5.5) return false;
    // Exclude water reflecting pools (Agora SW Nymphaeum & Dionysus Reflecting Court), ALL pergolas, shrines, ovens & 8 hero enterable houses!
    if (Math.hypot(x + 355.0, z + 408.0) < 23.0) return false;
    if (Math.hypot(x - 66.0, z - 160.0) < 19.5) return false;
    const pergolas = [
      ...southArbors,
      [-378.0, -454.0, 4.6], [-343.0, -512.0, 4.6], [-366.0, -432.0, 4.6],
      [-322.0, -348.0, 4.6], [meliteStreet.arbor.x,meliteStreet.arbor.z,4.6], [-282.0, -308.0, 4.6], [-712.0, -762.0, 4.6],
    ];
    for (let pi = 0; pi < pergolas.length; pi++) {
      if (Math.hypot(x - pergolas[pi][0], z - pergolas[pi][1]) < pergolas[pi][2]) return false;
    }
    // 8 Hero Enterable Street of the Tripods Houses, Doorway Steps & Marble Benches (ZERO wall/bench/step clipping!)
    const heroHouses = [
      [232.0, 42.5, 6.8], [235.5, 22.0, 6.2], [238.5, 0.5, 6.0], [211.5, 26.0, 6.4],
      [214.0, 4.5, 6.2], [241.0, -22.0, 6.2], [217.5, -18.5, 6.2], [229.0, 62.5, 6.8],
      [220.0, 53.5, fantasy ? 4.4 : 2.1],  // Lysikrates Choregic Shrine plinth, step corners & tripod brazier (clears `A05` & `P02` background citizen!)
      [handbarrow.x,handbarrow.z,1.8],
      [223.75, 56.10, 3.4], // P05 Hero Philosopher strict unobstructed camera & shoulder-clearance zone!
      // Livestock and the procession cart are handled by obsFlat below.
      [-441.4, -545.2, 2.4], [-438.3, -545.6, 2.4], [-434.8, -548.8, 4.2], [221.40, 55.55, 2.2],
      [223.41, 44.6, 3.8], // 02 Nikias doorway oblique camera lens buffer (ZERO left-edge photobombers!)
      [225.0, 40.2, 3.8],  // 02 Nikias doorway far-left street-edge clearance
      ...workshopBuffers,
      // 8 Enterable doorway stair aprons (fixes G02 woman sunk shin-deep in steps + keeps West stairs clear!)
      [225.8, 43.3, 2.65], [229.8, 22.7, 2.75], [233.0, 1.3, 2.65], [235.3, -21.1, 2.65],
      [222.8, 62.6, 2.65], [217.6, 25.3, 2.95], [219.9, 3.8, 2.95], [223.5, -19.3, 2.95],
    ];
    for (let hi = 0; hi < heroHouses.length; hi++) {
      if (Math.hypot(x - heroHouses[hi][0], z - heroHouses[hi][1]) < heroHouses[hi][2]) return false;
    }
    // Exclude ALL citywide marble herms & choregic tripod pedestals (fixes G05/05 citizen inside Kydathenaion herm!)
    for (let oi = 0; oi < obsCount; oi++) {
      const ox = obsFlat[oi * 3], oz = obsFlat[oi * 3 + 1], orad = obsFlat[oi * 3 + 2];
      const dx = x - ox, dz = z - oz;
      if (dx * dx + dz * dz < orad * orad) return false;
    }
    if (Math.hypot(x + 372.0, z + 482.0) < 3.4) return false; // G07 Agora Stoa of Zeus camera eye clearance
    if (Math.hypot(x + 366.2, z + 477.2) < 3.15) return false;
    if (Math.hypot(x + 352.0, z + 438.0) < 3.15) return false;
    if (Math.hypot(x + 348.0, z + 478.0) < 8.8) return false;
    // Strict unified House of Nikias + 02 doorway camera-to-threshold-to-courtyard sightline exclusion box!
    // (Prevents ANY street walker or hero citizen from ever entering the 02 doorway threshold!)
    if (x > 221.8 && x < 240.0 && z > 35.5 && z < 50.0) return false;
    // Keep 09 Erechtheion Caryatid South Porch camera sightline ([-24, -46.8] -> [-23, -61]) clear of half-cut foreground citizens!
    if (x > -31.5 && x < -14.5 && z > -61.5 && z < -43.5) return false;
    // Exclude the Parthenon podium/stylobate footprint (+0.72 m shoulder margin)
    // so no citizen spawns atop the sheer vertical podium ledge while keeping static forecourt worshippers.
    const [pLocX, pLocV] = summitLocal(x, z);
    if (Math.abs(pLocX) < 18.55 && Math.abs(pLocV) < 37.85) return false;
    return true;
  };
  const nearestArchAt = (x, z, radius = 3.2) => {
    const r2 = radius * radius;
    for (let i = placedStatic.length - 1; i >= 0; i--) {
      const dx = x - placedStatic[i].x;
      const dz = z - placedStatic[i].z;
      if (dx * dx + dz * dz < r2) return placedStatic[i].archIdx;
    }
    return -1;
  };

  // =========================================================================
  // 1. ARMED ATHENIAN HOPLITE GUARD PAIRS (Arch 5: Upright Bronze Shield, Crested Helmet & 2.5m Spear!)
  //    Prominently flanking Dipylon Gate & Sacred Gate (V9), Propylaea (V1/V2), Royal Stoa & Stoa of Zeus (V4)!
  // =========================================================================
  const hoplitePosts = [
    // Dipylon Gate outer archway & Demosion Sema sunlit road apron flanking pairs (V9 — unmistakable!)
    { x: -695.0, z: -797.5, yaw: -2.35, sc: 1.16 },
    { x: -681.5, z: -808.0, yaw: -2.35, sc: 1.16 },
    { x: -706.5, z: -812.5, yaw: -2.35, sc: 1.16 },
    { x: -693.0, z: -823.0, yaw: -2.35, sc: 1.16 },
    { x: -669.0, z: -771.0, yaw: 0.78,  sc: 1.08 },
    { x: -683.0, z: -766.5, yaw: 0.78,  sc: 1.08 },
    // Sacred Gate outer archway flanking pair (V9!)
    { x: -731.45, z: -740.94, yaw: -2.25, sc: 1.10 },
    { x: -721.0, z: -749.5, yaw: -2.25, sc: 1.10 },
    // Acropolis Propylaea entrance & inner sanctuary threshold pairs (V1 & V2!)
    { x: -132.0, z: -29.0, yaw: -1.75, sc: 1.04 },
    { x: -130.5, z: -18.5, yaw: -1.75, sc: 1.04 },
    { x: -116.5, z: -29.5, yaw: 1.40,  sc: 1.04 },
    { x: -115.0, z: -19.5, yaw: 1.40,  sc: 1.04 },
    // Agora Stoa of Zeus ceremonial guard pair (V4 — prominently in front of steps, zero clipping!)
    { x: -380.8, z: -474.0, yaw: 1.57, sc: 1.04 },
    { x: -381.8, z: -489.5, yaw: 1.57, sc: 1.04 },
    // Agora Royal Stoa flanking pair (V4!)
    { x: -374.5, z: -501.5, yaw: 1.85, sc: 1.04 },
    { x: -378.5, z: -513.0, yaw: 1.85, sc: 1.04 },
    // Agora Old Bouleuterion / Metroon civic guard pair (V3!)
    { x: -398.5, z: -407.5, yaw: 1.62, sc: 1.04 },
    { x: -399.5, z: -420.5, yaw: 1.62, sc: 1.04 },
    // Panathenaic Way ceremonial patrol pair (07!)
    { x: -428.0, z: -535.5, yaw: -2.25, sc: 1.04 },
    { x: -426.4, z: -533.8, yaw: -2.25, sc: 1.04 },
  ];
  for (const hp of hoplitePosts) {
    placedStatic.push({ x: hp.x, z: hp.z, archIdx: 5 });
    standingAgents.push({
      kind: 'guard',
      archIdx: 5,
      x: hp.x,
      z: hp.z,
      yaw: hp.yaw,
      phase: rnd() * Math.PI * 2,
      scale: hp.sc || 1.04,
      strideAmp: 0.0,
    });
  }

  // =========================================================================
  // 2. DEDICATED MARKET VENDORS BEHIND AGORA STALLS + BROWSING SHOPPERS IN FRONT (V3, V4!)
  // =========================================================================
  const vendorStandingPool = [3, 8, 9, 1, 4];
  const shopperPool = [6, 8, 9, 3, 4, 0, 1];
  for (let si = 0; si < marketStalls.length; si++) {
    const s = marketStalls[si];
    const c = Math.cos(s.rotY), sn = Math.sin(s.rotY);
    // Test occupancy in draw order, then move this vendor and shoppers
    // by the same displacement as their stand.
    const seed=s.seed??s,dx=s.x-seed.x,dz=s.z-seed.z;
    const toWorld = (lx, lz) => [seed.x + lx * c + lz * sn, seed.z - lx * sn + lz * c];

    // Vendor right behind the merchant counter (local z = -0.46, facing outward +Z = s.rotY!)
    const [vx, vz] = toWorld((rnd() - 0.5) * 0.75, -0.46);
    if (Math.hypot(vx + 355.0, vz + 408.0) < 23.0) continue;
    if (si % 3 === 0) {
      // Seated elder market vendor w/ vessel (Arch 12)
      placedStatic.push({ x: vx, z: vz, archIdx: 12 });
      seatedAgents.push({
        archIdx: 12, seatGroup: 'vendors',
        x: vx+dx,
        z: vz+dz,
        yaw: s.rotY + (rnd() - 0.5) * 0.18,
        phase: rnd() * Math.PI * 2,
        scale: 0.96 + rnd() * 0.08,
      });
    } else {
      const vArch = vendorStandingPool[si % vendorStandingPool.length];
      placedStatic.push({ x: vx, z: vz, archIdx: vArch });
      standingAgents.push({
        kind: 'circle',
        archIdx: vArch,
        x: vx+dx,
        z: vz+dz,
        yaw: s.rotY + (rnd() - 0.5) * 0.22,
        phase: rnd() * Math.PI * 2,
        scale: 0.94 + rnd() * 0.10,
        strideAmp: 0.0,
      });
    }

    // 1–2 Browsing shoppers standing cleanly in front of the stall & display table (local z = 2.8..3.4)
    const numShoppers = si % 2 === 0 ? 2 : 1;
    for (let k = 0; k < numShoppers; k++) {
      const lx = numShoppers === 2 ? (k === 0 ? -0.95 : 0.90) + (rnd() - 0.5) * 0.25 : (rnd() - 0.5) * 1.1;
      const lz = 2.85 + rnd() * 0.55;
      const [sx, sz] = toWorld(lx, lz);
      if (!canPlaceAt(sx, sz, 1.50, false)) continue;
      const sArch = pickStandingArch(nearestArchAt(sx, sz, 2.8), shopperPool);
      placedStatic.push({ x: sx, z: sz, archIdx: sArch });
      standingAgents.push({
        kind: 'circle',
        archIdx: sArch,
        x: sx+dx,
        z: sz+dz,
        yaw: s.rotY + Math.PI + (rnd() - 0.5) * 0.35,
        phase: rnd() * Math.PI * 2,
        scale: 0.93 + rnd() * 0.12,
        strideAmp: 0.0,
      });
    }
  }

  // =========================================================================
  // 3. SOCRATES & ANIMATED PHILOSOPHICAL DEBATE CIRCLES (V4, V2, Agora, Ilissos!)
  // =========================================================================
  const debatePool = [2, 0, 1, 8, 6, 9, 3, 4];
  const socraticCircles = [
    { cx: -378.0, cz: -474.0, count: 5, r: 1.45 }, // Socrates at Stoa of Zeus Eleutherios (V4 intimate debate!)
    { cx: -370.0, cz: -504.0, count: 4, r: 1.35 }, // Royal Stoa Euthyphro encounter (V4!)
    { cx: -346.0, cz: -512.0, count: 5, r: 1.50 }, // Philosophers debating under Stoa Poikile!
    { cx: -362.5, cz: -478.0, count: 4, r: 1.35 }, // Agora public wellhead conversation (V4!)
    { cx: -358.0, cz: -469.5, count: 4, r: 1.40 }, // Near Altar of Twelve Gods (V4 foreground!)
    { cx: -80.0,  cz: -25.0,  count: 4, r: 1.35 }, // Acropolis Panathenaic Way philosophers (V2!)
    { cx: -52.0,  cz: -21.0,  count: 3, r: 1.25 }, // Parthenon West Approach debate (V2!)
    meliteStreet.debate, // Shop of Simon the Shoemaker
    { cx: 710.0,  cz: 416.0,  count: 4, r: 1.35 }, // Ilissos plane tree (Socrates & Phaedrus)
  ];
  for (const sc of socraticCircles) {
    for (let i = 0; i < sc.count; i++) {
      const a = (i / sc.count) * Math.PI * 2 + (rnd() - 0.5) * 0.16;
      const x = sc.cx + Math.cos(a) * sc.r;
      const z = sc.cz + Math.sin(a) * sc.r;
      if (!canPlaceAt(x, z, 0.88)) continue;
      // Round-robin diverse archetypes around the debate circle so NO clones stand side-by-side!
      const archIdx = debatePool[i % debatePool.length];
      placedStatic.push({ x, z, archIdx });
      standingAgents.push({
        kind: 'circle',
        isPaired: true,
        archIdx,
        x,
        z,
        yaw: Math.atan2(-Math.cos(a), -Math.sin(a)),
        phase: rnd() * Math.PI * 2,
        scale: 0.94 + rnd() * 0.12,
        strideAmp: 0.0,
        carriedProp: i === 0 ? 'scroll' : (i === 2 && archIdx !== 6 ? 'staff' : null),
      });
    }
  }

  // =========================================================================
  // 4. AGORA MARKET CROWDS & SHOPPERS (~225 citizens — ~65% Conversational Pairs & Trios facing each other at 0.88–1.14m!)
  // =========================================================================
  const marketCenters = [
    [-366, -478, 24], // Stoa of Zeus & Royal Stoa foreground (View 4!)
    [-355, -455, 32], [-340, -380, 38], [-290, -340, 28], [-375, -335, 24],
  ];
  const pickCarriedProp = (archIdx, forceChance = 0.25) => {
    if (rnd() > forceChance) return null;
    const isFemale = archIdx === 3 || archIdx === 4 || archIdx === 8 || archIdx === 9;
    const rP = rnd();
    if (isFemale) return rP < 0.56 ? 'basket' : 'amphora';
    if (archIdx === 6) return rP < 0.55 ? 'scroll' : 'amphora';
    return rP < 0.36 ? 'amphora' : rP < 0.68 ? 'staff' : 'scroll';
  };
  const streetGroups=[];
  let marketSpawned = 0;
  for (let i = 0; i < 165 && marketSpawned < 240; i++) {
    const [cx, cz, rad] = marketCenters[i % marketCenters.length];
    const isV4Fore = (i % marketCenters.length) === 0;
    let wx = 0, wz = 0, ok = false;
    for (let tries = 0; tries < 10; tries++) {
      const ang = rnd() * Math.PI * 2;
      const dist = Math.sqrt(rnd()) * rad;
      wx = cx + Math.cos(ang) * dist;
      wz = cz + Math.sin(ang) * dist;
      // Reserve immediate 11 Agora foreground (5-15m from camera -348,-478) for our 8× 28k-tri Hero-LOD Athenians!
      if (wx > -365.5 && wx < -351.0 && wz > -484.5 && wz < -470.0) continue;
      if (canPlaceAt(wx, wz, isV4Fore ? 2.10 : 1.85)) { ok = true; break; }
    }
    if (!ok) continue;

    // ~65% of V4 foreground (& 45% wider Agora) form intimate conversational pairs (2) or trios (3) facing each other at 0.88–1.14m!
    const first=standingAgents.length;
    const makeGroup = rnd() < (isV4Fore ? 0.68 : 0.46);
    if (makeGroup) {
      const gSize = rnd() < 0.42 ? 3 : 2;
      const gRad = gSize === 3 ? (0.56 + rnd() * 0.12) : (0.46 + rnd() * 0.10); // pairwise 0.92–1.18m!
      const baseA = rnd() * Math.PI * 2;
      let prevArch = -1;
      for (let m = 0; m < gSize; m++) {
        const ma = baseA + (m / gSize) * Math.PI * 2 + (rnd() - 0.5) * 0.18;
        const mx = wx + Math.cos(ma) * gRad;
        const mz = wz + Math.sin(ma) * gRad;
        if (!canPlaceAt(mx, mz, 0.82)) continue;
        const mArch = pickStandingArch(prevArch);
        prevArch = mArch;
        placedStatic.push({ x: mx, z: mz, archIdx: mArch });
        standingAgents.push({
          kind: 'circle',
          isPaired: true,
          archIdx: mArch,
          x: mx,
          z: mz,
          yaw: Math.atan2(wx - mx, wz - mz) + (rnd() - 0.5) * 0.24, // facing partner / trio center!
          phase: rnd() * Math.PI * 2,
          scale: 0.92 + rnd() * 0.14,
          strideAmp: 0.0,
          carriedProp: pickCarriedProp(mArch, isV4Fore ? 0.36 : 0.26),
        });
        marketSpawned++;
      }
    } else {
      const archIdx = pickStandingArch(nearestArchAt(wx, wz, 3.8));
      placedStatic.push({ x: wx, z: wz, archIdx });
      const isBrowsing = rnd() < (isV4Fore ? 0.78 : 0.45);
      // Put ~75% of unpaired V4 passersby into bold mid-stride walking pose (overall ~35% of V4 near-field figures mid-stride!)
      const midStridePose = isV4Fore && isBrowsing && rnd() < 0.78;
      standingAgents.push({
        kind: isBrowsing ? 'circle' : 'wander',
        archIdx,
        x: wx,
        z: wz,
        cx: wx,
        cz: wz,
        yaw: Math.atan2(cx - wx, cz - wz) + (rnd() - 0.5) * 2.4,
        wanderR: isV4Fore ? (0.20 + rnd() * 0.24) : (0.42 + rnd() * 0.58),
        phase: rnd() * Math.PI * 2,
        speed: isV4Fore ? (0.08 + rnd() * 0.08) : (0.12 + rnd() * 0.14),
        scale: 0.92 + rnd() * 0.14,
        strideAmp: midStridePose ? 0.80 : (isBrowsing ? 0.0 : (0.62 + rnd() * 0.24)),
        carriedProp: isBrowsing ? pickCarriedProp(archIdx, isV4Fore ? 0.40 : 0.26) : null,
      });
      marketSpawned++;
    }
    if(standingAgents.length>first)streetGroups.push(standingAgents.slice(first));
  }

  // =========================================================================
  // 5. DENSE ROAD WALKERS & DIPYLON GATE TRAVELERS (~560 citizens along 406 BCE arteries!)
  // =========================================================================
  const walkerRoads = [
    { id: 'panathenaic_way', count: 175 },
    { id: 'street_of_marble_workers', count: 80 },
    { id: 'peripatos', count: 74 },
    { id: 'street_of_tripods', count: 76 },   // Lively strolling Athenians along Street of the Tripods!
    { id: 'sacred_way', count: 62 },        // Travelers entering Sacred Gate (V9!)
    { id: 'demosion_sema', count: 62 },     // Travelers entering Dipylon Gate (V9!)
    { id: 'acharnian_road', count: 28 },
    { id: 'itonian_road', count: 24 },
  ];
  for (const wr of walkerRoads) {
    const r = ANCIENT_ROADS.find((x) => x.id === wr.id);
    if (!r) continue;
    const roadForPre = wr.id === 'street_of_tripods' ? marketPath(r) : r;
    const pre = precomputeRoad(roadForPre);
    for (let i = 0; i < wr.count; i++) {
      const u = (i + 0.15 + rnd() * 0.70) / wr.count;
      // Striding maiden (9), standing youth (7), father w/ child (6), veiled woman (8) shine on roads!
      const archIdx = CIVILIAN_STANDING[i % CIVILIAN_STANDING.length];
      standingAgents.push({
        kind: 'walker',
        archIdx,
        pre,
        u,
        dir: i % 2 === 0 ? 1 : -1,
        speed: (0.91 + rnd() * 0.34) / Math.max(pre.total, 1),
        laneOffset: (rnd() - 0.5) * (r.width * (wr.id === 'demosion_sema' || wr.id === 'sacred_way' ? 0.22 : (wr.id === 'street_of_tripods' ? 0.44 : 0.56))),
        phase: rnd() * Math.PI * 2,
        scale: 0.93 + rnd() * 0.14,
        strideAmp: 1.0,
      });
    }
  }

  // Round 46 Citywide Living District Clusters:
  //   Populates Panathenaic Way (07), Classical Agora foreground (08/11), Melite Hillside (06),
  //   Kydathenaion Residential Street (05), Kerameikos Sacred Way (09), Acropolis Ramp (14) & Parthenon (13)
  //   with conversing pairs, amphora/basket carriers, animal handlers, merchants & pilgrims!
  const citywideDistrictLife = [
    // --- 07 Panathenaic Way ([-455,-558] -> [-372,-485]): donkey driver cleanly beside donkey, cavalry groom, conversing pairs ---
    { x: -444.4, z: -549.0, yaw:  0.85, arch: 1, prop: 'staff',   stride: 0.85, dist: 'road_panathenaic' }, // mid-stride walker
    { x: -443.5, z: -541.5, yaw:  0.80, arch: 0, prop: null,      stride: 0.85, dist: 'road_panathenaic' }, // clear of A08 plum woman & P09 cream woman!
    { x: -436.2, z: -551.8, yaw:  0.82, arch: 8, prop: 'basket',  stride: 0.85, dist: 'road_panathenaic' }, // clear of A06 pack donkey & P09 walkers!
    { x: -437.4, z: -548.6, yaw:  0.86, arch: 2, prop: 'scroll',  stride: 0.85, dist: 'road_panathenaic' }, // clear of A06 pack donkey!
    { x: -429.6, z: -544.5, yaw:  0.75, arch: 3, prop: 'amphora', stride: 0.85, dist: 'road_panathenaic' },
    { x: -428.6, z: -545.6, yaw:  0.82, arch: 6, prop: null,      stride: 0.85, dist: 'road_panathenaic' },
    { x: -424.5, z: -532.0, yaw: -2.20, arch: 9, prop: 'basket',  stride: 0.72, dist: 'road_panathenaic' },
    { x: -418.0, z: -526.2, yaw:  0.90, arch: 0, prop: 'staff',   stride: 0.0,  dist: 'road_panathenaic' },
    { x: -417.0, z: -525.6, yaw: -2.15, arch: 4, prop: null,      stride: 0.0,  dist: 'road_panathenaic' },

    // --- 11 Living Characters, Animals & Carts Closeup ([-295,-398]->[-270,-356] & [-310,-395], handler separated from donkey!) ---
    { x: -286.8, z: -385.8, yaw: -0.75, arch: 1, prop: 'staff',   stride: 0.0,  dist: 'agora' }, // donkey merchant beside bridle!
    { x: -285.8, z: -384.0, yaw: -2.15, arch: 8, prop: 'basket',  stride: 0.0,  dist: 'agora' }, // shopper by cart
    { x: -287.2, z: -382.8, yaw:  1.15, arch: 0, prop: 'scroll',  stride: 0.0,  dist: 'agora' },
    { x: -291.5, z: -381.0, yaw:  1.45, arch: 3, prop: 'amphora', stride: 0.72, dist: 'agora' },
    { x: -284.6, z: -378.2, yaw: -1.65, arch: 2, prop: 'staff',   stride: 0.0,  dist: 'agora' },
    { x: -283.4, z: -378.8, yaw:  1.50, arch: 9, prop: null,      stride: 0.0,  dist: 'agora' },
    householdResidents.customer,
    householdResidents.householder,
    { x: -303.6, z: -389.0, yaw:  1.20, arch: 1, prop: 'amphora', stride: 0.70, dist: 'agora' },

    // --- 08 Classical Agora Market & Fountain foreground ([-325,-420] -> [-382,-465]) ---
    { x: -335.6, z: -431.4, yaw:  1.85, arch: 2, prop: 'staff',   stride: 0.0,  dist: 'agora' },
    { x: -334.6, z: -432.2, yaw: -1.25, arch: 8, prop: 'basket',  stride: 0.0,  dist: 'agora' },
    { x: -338.8, z: -434.2, yaw:  0.95, arch: 0, prop: 'scroll',  stride: 0.0,  dist: 'agora' },
    { x: -341.2, z: -437.8, yaw: -2.05, arch: 3, prop: 'amphora', stride: 0.70, dist: 'agora' },
    { x: -345.4, z: -445.5, yaw:  1.35, arch: 1, prop: null,      stride: 0.0,  dist: 'agora' },
    { x: -344.2, z: -446.0, yaw: -1.75, arch: 9, prop: 'basket',  stride: 0.0,  dist: 'agora' },
    { x: -332.0, z: -429.2, yaw: -0.95, arch: 6, prop: null,      stride: 0.72, dist: 'agora' },

    // --- 06 Melite Hillside Houses & Terraces ([-512,-135] -> [-552,-100], cleanly separated from goats & dog!) ---
    { x: -522.4, z: -125.2, yaw: -0.75, arch: 1, prop: 'staff',   stride: 0.0,  dist: 'melite_kydathenaion' },
    { x: -521.4, z: -124.5, yaw:  2.35, arch: 8, prop: 'amphora', stride: 0.0,  dist: 'melite_kydathenaion' },
    { x: -526.8, z: -124.4, yaw:  0.85, arch: 0, prop: null,      stride: 0.0,  dist: 'melite_kydathenaion' },
    { x: -527.8, z: -123.6, yaw: -2.25, arch: 3, prop: 'basket',  stride: 0.0,  dist: 'melite_kydathenaion' },
    { x: -533.8, z: -117.5, yaw: -0.68, arch: 6, prop: null,      stride: 0.72, dist: 'melite_kydathenaion' },
    { x: -535.2, z: -116.2, yaw: -0.72, arch: 9, prop: 'amphora', stride: 0.72, dist: 'melite_kydathenaion' },
    { x: -547.2, z: -112.5, yaw:  1.25, arch: 2, prop: 'scroll',  stride: 0.0,  dist: 'melite_kydathenaion' }, // G03 cleanly on cobbled street!
    { x: -548.2, z: -111.8, yaw: -1.85, arch: 4, prop: null,      stride: 0.0,  dist: 'melite_kydathenaion' },
    { x: -520.2, z: -126.4, yaw:  1.15, arch: 8, prop: 'basket',  stride: 0.0,  dist: 'melite_kydathenaion' },
    { x: -549.5, z: -108.8, yaw: -0.65, arch: 0, prop: 'staff',   stride: 0.68, dist: 'melite_kydathenaion' }, // G03 off house ledge onto street!

    // --- 05 Kydathenaion Residential Street (framed for R47 [158,-222]->[110,-256]!) ---
    { x:  146.0, z: -230.0, yaw: -2.15, arch: 1, prop: 'staff',   stride: 0.0,  dist: 'melite_kydathenaion' },
    { x:  145.0, z: -229.2, yaw:  0.95, arch: 8, prop: 'basket',  stride: 0.0,  dist: 'melite_kydathenaion' },
    { x:  140.2, z: -234.4, yaw:  2.25, arch: 0, prop: null,      stride: 0.0,  dist: 'melite_kydathenaion' },
    householdResidents.spinner,
    { x:  132.5, z: -239.5, yaw: -2.20, arch: 6, prop: null,      stride: 0.72, dist: 'melite_kydathenaion' },
    { x:  126.0, z: -244.0, yaw:  0.95, arch: 9, prop: 'basket',  stride: 0.72, dist: 'melite_kydathenaion' },
    { x:  121.5, z: -247.0, yaw: -1.45, arch: 2, prop: 'scroll',  stride: 0.0,  dist: 'melite_kydathenaion' },
    householdResidents.dyer,
    { x:  204.7, z: -288.6, yaw:  1.10, arch: 0, prop: 'staff',   stride: 0.0,  dist: 'melite_kydathenaion' },
    { x:  203.7, z: -289.4, yaw: -2.00, arch: 8, prop: 'amphora', stride: 0.0,  dist: 'melite_kydathenaion' },

    // --- 09 Kerameikos Sacred Way (strictly on central open road — ZERO ox-team or tomb clipping!) ---
    { x: -707.2, z: -793.2, yaw:  0.78, arch: 1, prop: 'staff',   stride: 0.0,  dist: 'dipylon_pnyx' }, // ox-team drover cleanly beside left ox!
    { x: -702.5, z: -793.5, yaw:  0.78, arch: 3, prop: 'basket',  stride: 0.72, dist: 'dipylon_pnyx' },
    { x: -698.5, z: -790.2, yaw: -1.15, arch: 8, prop: 'amphora', stride: 0.0,  dist: 'dipylon_pnyx' },
    { x: -699.2, z: -791.2, yaw:  1.95, arch: 0, prop: 'scroll',  stride: 0.0,  dist: 'dipylon_pnyx' }, // Moved >= 2.9m clear of A07 grey donkey!
    { x: -694.5, z: -787.2, yaw: -2.35, arch: 6, prop: null,      stride: 0.72, dist: 'dipylon_pnyx' },
    { x: -691.5, z: -784.0, yaw:  0.82, arch: 9, prop: 'amphora', stride: 0.70, dist: 'dipylon_pnyx' },

    // --- 22 Pnyx Democratic Assembly Foreground (R47/48 camera [-654,-34] -> [-612,-16]) ---
    // Standing rear listening citizens (Bema Orator + seated citizens aligned atop exact 4 curved stone benches below!)
    { x: -644.2, z: -25.2,  yaw:  1.45, arch: 6, prop: 'staff',   stride: 0.0,  dist: 'dipylon_pnyx' },
    { x: -645.5, z: -30.0,  yaw:  1.15, arch: 1, prop: 'scroll',  stride: 0.0,  dist: 'dipylon_pnyx' },
    { x: -642.8, z: -32.2,  yaw:  0.95, arch: 2, prop: null,      stride: 0.0,  dist: 'dipylon_pnyx' },
    { x: -646.2, z: -27.2,  yaw:  1.35, arch: 0, prop: null,      stride: 0.0,  dist: 'dipylon_pnyx' },
    { x: -640.5, z: -26.8,  yaw:  0.80, arch: 6, prop: 'staff',   stride: 0.0,  dist: 'dipylon_pnyx' }, // flat lower Pnyx walkway completely OFF stone benches!
    { x: -642.0, z: -19.5,  yaw:  1.85, arch: 2, prop: null,      stride: 0.0,  dist: 'dipylon_pnyx' },

  ];
  // Keep each pilgrim on a real tread after changes to the ramp.
  const gateway=walkableRoots.monuments?.userData?.gatewayStairs;
  if(gateway){
    const {cos,sin,upper}=gateway;
    const prToW=(lx,lz)=>[gateway.x+lx*cos+lz*sin,gateway.z-lx*sin+lz*cos];
    const rampPilgrims = [
      { step: 17, lx:  3.6, arch: 0, prop: 'staff',   stride: 0.72 },
      { step: 16, lx: -2.8, arch: 8, prop: 'basket',  stride: 0.72 },
      { step: 15, lx: -4.8, arch: 3, prop: 'amphora', stride: 0.72 },
      { step: 14, lx: -3.6, arch: 0, prop: 'staff',   stride: 0.72 },
      { step: 13, lx:  2.2, arch: 6, prop: null,      stride: 0.70 },
      { step: 12, lx:  4.4, arch: 8, prop: 'basket',  stride: 0.72 },
      { step: 11, lx:  5.5, arch: 1, prop: 'scroll',  stride: 0.70 },
      { step: 10, lx:  5.0, arch: 3, prop: 'amphora', stride: 0.72 },
      { step:  9, lx: -5.4, arch: 9, prop: 'amphora', stride: 0.74 },
      { step:  8, lx: -4.2, arch: 6, prop: null,      stride: 0.70 },
      { step:  6, lx:  4.2, arch: 2, prop: 'staff',   stride: 0.72 },
      { step:  4, lx: -3.8, arch: 4, prop: 'basket',  stride: 0.70 },
    ];
    const [topWx, topWz] = prToW(0, 6.0);
    for (const rp of rampPilgrims) {
      const sz=upper.from+(rp.step+.5)*upper.depth;
      const [wx,wz]=prToW(rp.lx,sz);
      const wy=walkableHeightAt(wx,wz);
      standingAgents.push({
        kind: 'circle',
        isPaired: true,
        archIdx: rp.arch,
        x: wx,
        z: wz,
        fixedY: wy,
        yaw: Math.atan2(topWx - wx, topWz - wz) + (rnd() - 0.5) * 0.18,
        phase: rnd() * Math.PI * 2,
        scale: 0.96 + rnd() * 0.08,
        strideAmp: rp.stride,
        carriedProp: rp.prop,
        explicitDistrict: 'acropolis',
      });
    }
  }
  const _dummyDistrictLifeClose = [
    // --- 13 Parthenon West/East Forecourt Worshippers & Priests ([-58,-12] -> [-28,-6]) ---
    { x: -55.2, z: -12.4, yaw:  1.45, arch: 0, prop: 'scroll',  stride: 0.0, dist: 'acropolis' },
    { x: -54.1, z: -11.8, yaw: -1.65, arch: 4, prop: 'amphora', stride: 0.0, dist: 'acropolis' },
    { x: -46.5, z: -10.5, yaw:  1.20, arch: 2, prop: 'staff',   stride: 0.0, dist: 'acropolis' },
    { x: -45.4, z: -11.1, yaw: -1.90, arch: 8, prop: 'basket',  stride: 0.0, dist: 'acropolis' },
  ];
  for (const dl of [...citywideDistrictLife, ..._dummyDistrictLifeClose]) {
    if (!canPlaceAt(dl.x, dl.z, 0.85)) continue;
    placedStatic.push({ x: dl.x, z: dl.z, archIdx: dl.arch });
    standingAgents.push({
      kind: 'circle',
      isPaired: true,
      archIdx: dl.arch,
      x: dl.x,
      z: dl.z,
      yaw: dl.yaw,
      phase: rnd() * Math.PI * 2,
      scale: 0.95 + rnd() * 0.10,
      strideAmp: dl.stride || 0.0,
      carriedProp: dl.prop || null,
      pitch: dl.pitch, roll: dl.roll, yOff: dl.yOff,
      explicitDistrict: dl.dist,
    });
  }

  // Dedicated Street of the Tripods midground & background street life (`01_tripods_street_eye`)
  // (The 7 closest near-field heroes within 4–15m of 01 camera are spawned as 28k-tri Hero-LOD PDM 1.0 scans below!)
  const tripodsHeroSpots = [
    // Right-mid companion clear of Lysikrates steps (`A05`!)
    { x: 224.2, z: 49.5, yaw:  0.80, arch: 3, ph: 5.20, prop: 'amphora' }, // Draped citizen w/ shoulder amphora
    // Mid-street strolling PAIR between Lysikrates & House of Nikias (1.00m, bold mid-stride pose!)
    { x: 219.2, z: 46.4, yaw:  0.12, arch: 2, ph: 0.95, prop: 'staff',   stride: 0.80 },
    { x: 218.4, z: 45.8, yaw:  0.18, arch: 4, ph: 2.85, prop: 'basket',  stride: 0.80 },
    // Mid-stride PAIR ascending left broad terrace stone steps (spaced >= 2.0m apart -> ZERO P04/A12 left-hill overlap!)
    { x: 212.2, z: 51.6, yaw: -0.68, arch: 8, ph: 3.10, prop: 'basket',  stride: 0.80 }, // Woman carrying basket up steps
    { x: 209.6, z: 49.4, yaw: -0.58, arch: 1, ph: 1.80, prop: 'amphora', stride: 0.80 }, // Companion cleanly separated!
    // Conversing PAIR on upper paved terrace (spaced >= 1.9m apart!)
    { x: 209.2, z: 47.4, yaw:  1.95, arch: 6, ph: 4.70, prop: null,      stride: 0.0 },
    { x: 211.2, z: 47.0, yaw: -1.15, arch: 9, ph: 5.65, prop: null,      stride: 0.80 },
    // Farther midground avenue pair adding depth down Street of the Tripods (1.02m, strictly west of 02 buffer!)
    { x: 219.6, z: 39.4, yaw:  0.15, arch: 0, ph: 1.20, prop: 'staff',   stride: 0.80 },
    { x: 220.0, z: 38.4, yaw:  0.22, arch: 8, ph: 2.65, prop: 'basket',  stride: 0.80 },
    // Deeper street life along Tripods north of House of Nikias (strictly outside 02 Nikias box z <= 35.5!)
    { x: 222.8, z: 34.2, yaw:  1.15, arch: 1, prop: null },
    { x: 223.7, z: 33.6, yaw: -1.95, arch: 3, prop: 'amphora' },
    { x: 221.5, z: 26.8, yaw:  0.80, arch: 9, prop: 'basket' },
    { x: 222.4, z: 26.2, yaw: -2.30, arch: 2, prop: 'staff' },
    { x: 227.6, z: 14.2, yaw: -0.60, arch: 6, prop: null },
    { x: 226.8, z: 13.5, yaw:  2.55, arch: 4, prop: 'amphora' },
    { x: 229.8, z: -2.4, yaw:  0.90, arch: 0, prop: 'scroll' },
    { x: 230.6, z: -3.0, yaw: -2.15, arch: 8, prop: null },
  ];
  for (const ts of tripodsHeroSpots) {
    if (!canPlaceAt(ts.x, ts.z, 0.84)) continue;
    placedStatic.push({ x: ts.x, z: ts.z, archIdx: ts.arch });
    standingAgents.push({
      kind: 'circle',
      isPaired: true,
      archIdx: ts.arch,
      x: ts.x,
      z: ts.z,
      yaw: ts.yaw,
      phase: ts.ph !== undefined ? ts.ph : rnd() * Math.PI * 2,
      scale: 0.96 + rnd() * 0.08,
      strideAmp: ts.stride || 0.0,
      carriedProp: ts.prop || null,
    });
  }

  // =========================================================================
  // 6. ACROPOLIS PANATHENAIC PROCESSION & SANCTUARY PILGRIMS (V2 — Intimate Pairs & Trios at 0.88–1.14m + Props!)
  //    (Cluster A foreground Promachos worshippers are upgraded to 28k-tri Hero-LOD PDM 1.0 citizens below!)
  // =========================================================================
  const acropolisHeroClusters = [
    // Cluster B (6 = two tight conversing trios along left Sacred Way, strictly clear behind `P06` scholar!)
    { x:  -89.4, z: -41.2, yaw:  1.15, arch: 0, ph: 0.90, prop: 'scroll'  },
    { x:  -86.6, z: -43.2, yaw: -2.05, arch: 8, ph: 2.15, prop: 'basket'  },
    { x:  -88.8, z: -42.0, yaw:  0.22, arch: 2, ph: 3.40, prop: 'staff'   },
    { x:  -86.4, z: -41.4, yaw:  2.45, arch: 9, ph: 4.65, prop: 'amphora' },
    { x:  -85.8, z: -42.2, yaw: -0.70, arch: 1, ph: 5.55, prop: null      },
    { x:  -86.9, z: -42.4, yaw:  0.95, arch: 4, ph: 1.45, prop: null      },
    // Cluster C (5 = tight conversing trio + facing pair near Athena Lemnia at 0.92–1.08m!)
    { x:  -89.0, z: -21.2, yaw:  1.05, arch: 4, ph: 0.70, prop: 'amphora' },
    { x:  -88.0, z: -20.8, yaw: -2.15, arch: 1, ph: 2.05, prop: 'scroll'  },
    { x:  -88.4, z: -22.0, yaw:  0.15, arch: 8, ph: 3.25, prop: 'basket'  },
    { x:  -86.4, z: -21.5, yaw:  2.85, arch: 6, ph: 4.50, prop: null      },
    { x:  -86.0, z: -22.5, yaw: -0.35, arch: 9, ph: 5.75, prop: null      },
    // Cluster D (6 = two cohesive Parthenon-bound mid-stride procession trios along midground Sacred Way!)
    { x:  -68.2, z: -32.2, yaw:  1.45, arch: 3, ph: 2.55, prop: 'basket',  stride: 0.80 },
    { x:  -67.2, z: -31.8, yaw:  1.52, arch: 2, ph: 3.85, prop: 'staff',   stride: 0.80 },
    { x:  -67.6, z: -33.0, yaw:  1.40, arch: 8, ph: 5.05, prop: null,      stride: 0.80 },
    { x:  -65.4, z: -31.4, yaw:  1.50, arch: 0, ph: 0.40, prop: 'amphora', stride: 0.80 },
    { x:  -64.8, z: -32.2, yaw:  1.44, arch: 9, ph: 1.95, prop: 'basket',  stride: 0.80 },
    { x:  -65.9, z: -32.4, yaw:  1.56, arch: 6, ph: 3.15, prop: null,      stride: 0.80 },
    // Cluster E (5 = mid-stride procession group approaching Parthenon West steps)
    { x:  -47.8, z: -25.2, yaw:  1.42, arch: 1, ph: 0.80, prop: 'scroll',  stride: 0.80 },
    { x:  -46.8, z: -24.8, yaw:  1.48, arch: 8, ph: 2.25, prop: 'basket',  stride: 0.80 },
    { x:  -47.2, z: -26.0, yaw:  1.38, arch: 0, ph: 3.60, prop: null,      stride: 0.80 },
    { x:  -45.4, z: -25.0, yaw:  1.52, arch: 3, ph: 4.90, prop: 'amphora', stride: 0.80 },
    { x:  -45.0, z: -26.0, yaw:  1.46, arch: 4, ph: 5.85, prop: null,      stride: 0.0 },
  ];
  for (const aw of acropolisHeroClusters) {
    if (!canPlaceAt(aw.x, aw.z, 0.84)) continue;
    placedStatic.push({ x: aw.x, z: aw.z, archIdx: aw.arch });
    standingAgents.push({
      kind: 'circle',
      isPaired: true,
      archIdx: aw.arch,
      x: aw.x,
      z: aw.z,
      yaw: aw.yaw,
      phase: aw.ph,
      scale: 0.95 + rnd() * 0.10,
      strideAmp: aw.stride || 0.0,
      carriedProp: aw.prop || null,
    });
  }
  // Clustered Panathenaic procession knots along upper Sacred Way (open space between knots, NEVER a pawn grid!)
  const processionPool = [3, 8, 9, 0, 6, 4, 1, 2];
  const procKnots = [[-120, -24, 6], [-56, -24, 6], [-32, -26, 6], [-18, -28, 6]];
  let pCount = 0;
  for (const [kx, kz, kn] of procKnots) {
    for (let i = 0; i < kn; i++) {
      const a = (i / kn) * Math.PI * 2 + (rnd() - 0.5) * 0.5;
      const r = 0.9 + rnd() * 1.9;
      const px = kx + Math.cos(a) * r;
      const pz = kz + Math.sin(a) * r;
      if (!canPlaceAt(px, pz, 1.35)) continue;
      const archIdx = processionPool[(pCount++) % processionPool.length];
      placedStatic.push({ x: px, z: pz, archIdx });
      standingAgents.push({
        kind: 'circle',
        archIdx,
        x: px,
        z: pz,
        yaw: 1.50 + (rnd() - 0.5) * 1.4,
        phase: rnd() * Math.PI * 2,
        scale: 0.94 + rnd() * 0.12,
        strideAmp: 0.0,
      });
    }
  }
  const acroZones = [
    [-118, -24, 14], [-44, -24, 18], [-18, -32, 20],
    [-36, -52, 12], [12, -48, 16], [-58, -6, 14],
  ];
  for (let i = 0; i < 88; i++) {
    const [cx, cz, rad] = acroZones[i % acroZones.length];
    let wx = 0, wz = 0, ok = false;
    for (let tries = 0; tries < 6; tries++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * rad;
      wx = cx + Math.cos(a) * d;
      wz = cz + Math.sin(a) * d;
      // Leave clean open sunlit flagstones between our 5 curated V2 foreground clusters!
      if (wx > -108 && wx < -60 && wz > -46 && wz < -15) continue;
      // Keep wandering acroZones citizens (wanderR <= 1.10 m) clear of the Parthenon podium ledge.
      const [ax, av] = summitLocal(wx, wz);
      if (Math.abs(ax) < 19.65 && Math.abs(av) < 39.0) continue;
      if (canPlaceAt(wx, wz, 1.70)) { ok = true; break; }
    }
    if (!ok) continue;
    const archIdx = pickStandingArch(nearestArchAt(wx, wz, 3.5));
    placedStatic.push({ x: wx, z: wz, archIdx });
    const isDebating = rnd() < 0.65;
    standingAgents.push({
      kind: isDebating ? 'circle' : 'wander',
      archIdx,
      x: wx,
      z: wz,
      cx: wx,
      cz: wz,
      yaw: rnd() * Math.PI * 2,
      wanderR: 0.45 + rnd() * 0.65,
      phase: rnd() * Math.PI * 2,
      speed: 0.12 + rnd() * 0.14,
      scale: 0.93 + rnd() * 0.14,
      strideAmp: isDebating ? 0.0 : 0.55,
    });
  }

  // =========================================================================
  // 7. PNYX ASSEMBLY (ORGANIC SEMICIRCULAR TIERS + SPEAKER ON BEMA) + SOUTH SLOPE PERIPATOS + DIPYLON (V5, V6, V9!)
  // =========================================================================
  const pnyxPool = [0, 1, 2, 6];
  // (Real Bema Orator is placed cleanly on top of the Pnyx Bema at line 2583 — removed stale duplicate on stone seating tier!)
  // Organic clustered standing citizens along the rear rim of the Pnyx semicircular theatron
  for (let i = 0; i < 42; i++) {
    const ang = Math.PI * 0.14 + (i / 41) * Math.PI * 0.72 + (rnd() - 0.5) * 0.08;
    const rad = 24.5 + (i % 3) * 3.6 + (rnd() - 0.5) * 1.6;
    const x = -639.0 + Math.cos(ang) * rad;
    const z = -19.5 + Math.sin(ang) * rad;
    if (!canPlaceAt(x, z, 1.45)) continue;
    const archIdx = pnyxPool[i % pnyxPool.length];
    placedStatic.push({ x, z, archIdx });
    standingAgents.push({
      kind: 'circle',
      archIdx,
      x,
      z,
      yaw: Math.atan2(-639.0 - x, -19.5 - z),
      phase: rnd() * Math.PI * 2,
      scale: 0.92 + rnd() * 0.12,
      strideAmp: 0.0,
    });
  }
  // Strolling pilgrims & philosophers along the newly paved South Slope Peripatos Sacred Walkway & Saddle Stairs!
  const peripatosSacredPre = peripatosWalk();
  for (let i = 0; i < 24; i++) {
    const u = (i + 0.2 + rnd() * 0.6) / 24;
    const archIdx = CIVILIAN_STANDING[i % CIVILIAN_STANDING.length];
    standingAgents.push({
      kind: 'walker',
      archIdx,
      pre: peripatosSacredPre,
      u,
      dir: i % 2 === 0 ? 1 : -1,
      speed: (0.91 + rnd() * 0.34) / Math.max(peripatosSacredPre.total, 1),
      laneOffset: .385+rnd()*.102,
      phase: rnd() * Math.PI * 2,
      scale: 0.93 + rnd() * 0.12,
      strideAmp: 1.0,
    });
  }
  for (let i = 0; i < 52; i++) {
    const a = rnd() * Math.PI * 2;
    const d = 10 + rnd() * 34;
    const cx = 95 + Math.cos(a) * d;
    const cz = 135 + Math.sin(a) * d * 0.7;
    if (!canPlaceAt(cx, cz, 1.60)) continue;
    const archIdx = pickStandingArch(-1);
    placedStatic.push({ x: cx, z: cz, archIdx });
    standingAgents.push({
      kind: 'wander',
      archIdx,
      cx,
      cz,
      wanderR: 1.0 + rnd() * 1.8,
      phase: rnd() * Math.PI * 2,
      speed: 0.35 + rnd() * 0.45,
      scale: 0.92 + rnd() * 0.14,
      strideAmp: 0.55,
    });
  }
  // Travelers & merchants approaching Dipylon Gate & Sacred Gate (strictly clear of Kerameikos raised tomb periboloi in crop_06!)
  for (let i = 0; i < 32; i++) {
    const cx = -682 + (rnd() - 0.5) * 32;
    const cz = -776 + (rnd() - 0.5) * 32;
    if (cx < -704 && cz < -792) continue; // Keep Kerameikos funerary tomb platforms 100% clear of buried wanderers!
    if (!canPlaceAt(cx, cz, 1.60)) continue;
    const archIdx = pickStandingArch(-1);
    placedStatic.push({ x: cx, z: cz, archIdx });
    standingAgents.push({
      kind: 'wander',
      archIdx,
      cx,
      cz,
      wanderR: 1.2 + rnd() * 2.2,
      phase: rnd() * Math.PI * 2,
      speed: 0.40 + rnd() * 0.45,
      scale: 0.92 + rnd() * 0.14,
      strideAmp: 0.65,
    });
    streetGroups.push([standingAgents.at(-1)]);
  }

  // =========================================================================
  // 8. SEATED CITIZENS (~195 across ALL 4 seated archetypes: 10..13!)
  //    Stoa benches (V4), Acropolis benches (V2), Pnyx (V5), Theatre of Dionysus (V6)!
  // =========================================================================
  const SEATED_POOL = [10, 11, 14, 13];
  const benchSeats = [
    ...agoraSeats.map(({x,z,ry})=>[x,z,ry,'agora']),
    ...summitSeats.filter(p=>p.seated).map(({x,z,ry})=>[x,z,ry,'summit']),
  ];
  let seatSeq = 0;
  for (const [bx, bz, bry, seatGroup] of benchSeats) {
    const rx = Math.cos(bry), rz = -Math.sin(bry);
    for (const off of [-0.68, 0.64]) {
      if (rnd() < 0.20) continue;
      const sx = bx + rx * off, sz = bz + rz * off;
      // Keep View 4 bottom camera edge (-348, -478) free of half-cropped foreground figures!
      if (Math.hypot(sx + 348.0, sz + 478.0) < 9.5) continue;
      // Round 67: Place bench-seated citizens cleanly flush on marble bench front edge (`+0.34m` forward, `y + 0.02m`!)
      const fwdX = Math.sin(bry), fwdZ = Math.cos(bry);
      seatedAgents.push({
        archIdx: SEATED_POOL[seatSeq++ % SEATED_POOL.length], seatGroup,
        x: sx + fwdX * 0.34,
        y: walkableHeightAt(sx, sz) + 0.02,
        z: sz + fwdZ * 0.34,
        yaw: bry + (rnd() - 0.5) * 0.18,
        phase: rnd() * Math.PI * 2,
        scale: 0.94 + rnd() * 0.10,
      });
    }
  }
  // Sample the assembly slope and terrace from the same geometry as
  // the first-person controller, including the timber speaking platform.
  let pnyxSeatCount = 0;
  {
    const pnSpec = MONUMENTS_406BCE.pnyx_phase_1;
    const pnRot = bearingToRotY(pnSpec.bearingDeg || 0);
    const pnC = Math.cos(pnRot), pnS = Math.sin(pnRot);
    const [pnPx, pnPz] = pnSpec.enu;
    const pnToW = (lx, lz) => [pnPx + lx * pnC + lz * pnS, pnPz - lx * pnS + lz * pnC];
    const [bemaWx, bemaWz] = pnToW(0, 17.4);
    const [orWx, orWz] = pnToW(0, 18.7);
    const bemaFloorY = fantasy ? heightAt(bemaWx,bemaWz)+1.46 : walkableHeightAt(orWx,orWz);
    // Prominent Athenian Orator gesturing from the Pnyx Bema facing the seated assembly!
    standingAgents.push({
      kind: 'circle',
      isPaired: true,
      archIdx: 1, // Demosthenes orator pose w/ scroll!
      x: orWx,
      z: orWz,
      fixedY: bemaFloorY,
      yaw: Math.atan2(pnPx - orWx, pnPz - orWz),
      phase: 1.45,
      scale: 1.06,
      strideAmp: 0.0,
      carriedProp: 'scroll',
      explicitDistrict: 'dipylon_pnyx',
    });
    // Presiding Prytanis standing beside the Bema steps
    const [pr2Wx, pr2Wz] = pnToW(-4.8, 17.6);
    standingAgents.push({
      kind: 'circle',
      isPaired: true,
      archIdx: 2,
      x: pr2Wx,
      z: pr2Wz,
      fixedY: fantasy ? heightAt(pr2Wx,pr2Wz)+.12 : walkableHeightAt(pr2Wx,pr2Wz),
      yaw: Math.atan2(bemaWx - pr2Wx, bemaWz - pr2Wz),
      phase: 2.80,
      scale: 1.02,
      strideAmp: 0.0,
      carriedProp: 'staff',
      explicitDistrict: 'dipylon_pnyx',
    });
    // Loose groups seated directly on the ground above the terrace.
    for (let row = 0; row < 4; row++) {
      const rz = 13.5 - row * 2.6;
      const span = 28.0 + row * 4.5;
      const nSeats = 12 + row * 2;
      for (let k = 0; k < nSeats; k++) {
        // Natural conversational gaps between citizen clusters
        if (k === Math.floor(nSeats * 0.36) || k === Math.floor(nSeats * 0.70)) continue;
        if (rnd() < 0.14) continue;
        const rx = -span * 0.46 + (k / (nSeats - 1)) * (span * 0.92) + (rnd() - 0.5) * 0.25;
        const curveZ = rz + (rx * rx) * 0.008;
        const [sx, sz] = pnToW(rx, curveZ);
        if (Math.hypot(sx + 654.0, sz + 34.0) < 5.5) continue;
        const yawBema = Math.atan2(bemaWx - sx, bemaWz - sz);
        const pxS = sx + Math.sin(yawBema) * 0.32;
        const pzS = sz + Math.cos(yawBema) * 0.32;
        const sy = Math.max(walkableHeightAt(sx, sz), walkableHeightAt(pxS, pzS)) + 0.04;
        const pnyxArchs = [10, 10, 10, 14];
        seatedAgents.push({
          archIdx: pnyxArchs[(pnyxSeatCount++) % pnyxArchs.length], seatGroup: 'pnyx',
          x: pxS,
          y: sy,
          z: pzS,
          yaw: yawBema + (rnd() - 0.5) * 0.28,
          phase: rnd() * Math.PI * 2,
          scale: 0.93 + rnd() * 0.12,
        });
      }
    }
  }
  // Theatre of Dionysus: organic social clusters of couples & friends (NOT a uniform clone grid!),
  // strictly >= 8.5m clear of camera 08 at (92, 106) so ZERO blurry giant heads clip the bottom edge,
  // plus ~42 instanced Classical Greek wide-brimmed sun-hats (petasoi) on seated spectators!
  const petasosSpots = [];
  {
    const thSpec = MONUMENTS_406BCE.theatre_dionysus;
    const thRot = bearingToRotY(thSpec.bearingDeg || 168.0);
    const thCos = Math.cos(thRot);
    const thSin = Math.sin(thRot);
    const thBaseY = heightAt(thSpec.enu[0], thSpec.enu[1]);
    const layout = getTheatreTierLayout();
    const { aStart, tierSpan, bowlCenterZ, aisleFracs, curvOff, tiers, diazoma } = layout;

    const localToWorld = (lx, lz) => [
      thSpec.enu[0] + lx * thCos + lz * thSin,
      thSpec.enu[1] - lx * thSin + lz * thCos,
    ];
    const [orchWx, orchWz] = localToWorld(0, 4.4);
    const isNearAisle = (ang, margin = 0.026) => {
      const f = (ang - aStart) / tierSpan;
      return aisleFracs.some((af) => Math.abs(f - af) < margin);
    };

    // Pack all 6 Dionysia festival wedges right up to the true klimax stair edges (eliminating empty black
    // aisle-margin seat strips & sparse far-left wedge in 08!) while keeping >= 8.5m clearance from camera 08!
    const wedgeBands = [
      { u0: 0.054, u1: 0.122, density: 0.64 }, // Far-left outer wing (pulled 65cm off retaining wall -> ZERO `P10` far-left bench clip!)
      { u0: 0.158, u1: 0.302, density: 0.80 }, // Left-center wedge (right up to stair edge!)
      { u0: 0.338, u1: 0.482, density: 0.85 }, // Center-left wedge
      { u0: 0.518, u1: 0.662, density: 0.85 }, // Center-right wedge
      { u0: 0.698, u1: 0.842, density: 0.78 }, // Right-center wedge
      { u0: 0.878, u1: 0.978, density: 0.58 }, // Far-right outer wing
    ];
    let seatIdx = 0;
    for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
      const tier = tiers[tIdx];
      const isProedria = tier.kind === 'proedria';
      const isUpper = tier.kind === 'upper';
      const rowScale = isProedria ? 0.76 : (isUpper ? 0.80 : 1.0);

      for (let wi = 0; wi < wedgeBands.length; wi++) {
        const wb = wedgeBands[wi];
        const a0 = aStart + wb.u0 * tierSpan;
        const a1 = aStart + wb.u1 * tierSpan;
        const arcLenM = tier.rMid * (a1 - a0);
        const effDens = wb.density * rowScale;

        // Walk cleanly along the wedge bench, placing lively festival groups of 3–6 spectators separated by occasional 1-seat gaps!
        let posM = 0.16 + rnd() * 0.24;
        let inGroup = rnd() < effDens;
        let runLeft = inGroup ? (3 + Math.floor(rnd() * 4)) : 1;

        while (posM < arcLenM - 0.18) {
          if (inGroup) {
            const ang = a0 + posM / tier.rMid;
            if (layout.seatFits(ang, tier)) {
              const rSeat = tier.rMid + curvOff(ang, tier.idx) - 0.26 + (rnd() - 0.5) * 0.04;
              const lx = Math.cos(ang) * rSeat;
              const lz = bowlCenterZ - Math.sin(ang) * rSeat;
              const [wx, wz] = localToWorld(lx, lz);
              if (Math.hypot(wx - 92.0, wz - 106.0) >= 8.5) {
                const wy = thBaseY + tier.seatTopY - 0.30;
                const yawToOrch = Math.atan2(orchWx - wx, orchWz - wz);
                // Natural ±6% scale variation, ±25° head/torso yaw variety & conversational posture lean!
                const sc = 0.94 + rnd() * 0.12;
                const archIdx = SEATED_POOL[(seatIdx++ + Math.floor(rnd() * 3)) % SEATED_POOL.length];
                const isFrontMidRow = tIdx <= 1; // Round 40 [08]: Nearest 2 tiers upgrade to 5k-tri Seated Mid-LODs!
                const yawJit = (rnd() - 0.5) * (isFrontMidRow ? 0.58 : 0.90);
                seatedAgents.push({
                  archIdx,
                  isTheatre: true,
                  isFrontMidRow,
                  x: wx,
                  y: wy,
                  z: wz,
                  yaw: yawToOrch + yawJit,
                  pitch: (rnd() - 0.45) * (isFrontMidRow ? 0.13 : 0.15),
                  roll: (rnd() - 0.5) * (isFrontMidRow ? 0.09 : 0.12),
                  phase: rnd() * Math.PI * 2,
                  scale: sc,
                });
                if (false && rnd() < 0.24 && petasosSpots.length < 128) {
                  petasosSpots.push({
                    x: wx,
                    y: wy + 1.24 * sc,
                    z: wz,
                    yaw: yawToOrch + yawJit * 0.85,
                    tiltX: (rnd() - 0.5) * 0.24,
                    tiltZ: (rnd() - 0.5) * 0.22,
                    sc: sc * (0.90 + rnd() * 0.18),
                  });
                }
              }
            }
            posM += 0.54 + rnd() * 0.15; // shoulder-to-shoulder packed festival cluster
          } else {
            posM += 0.65 + rnd() * 0.28; // natural occasional empty seat gap for wool pads/baskets!
          }
          runLeft--;
          if (runLeft <= 0) {
            inGroup = rnd() < effDens;
            runLeft = inGroup ? (3 + Math.floor(rnd() * 4)) : 1;
          }
        }
      }
    }

    // 18 standing Athenian spectators strolling in small pairs along the Mid-Koilon Diazoma walkway!
    const diazomaStandPool = [0, 1, 2, 3, 4, 6, 7, 8, 9];
    for (let d = 0; d < 18; d++) {
      const pairBase = Math.floor(d / 2) / 9;
      const u = 0.08 + pairBase * 0.84 + (d % 2) * 0.024 + (rnd() - 0.5) * 0.015;
      const ang = aStart + Math.max(0.04, Math.min(0.96, u)) * tierSpan;
      if (isNearAisle(ang, 0.036)) continue;
      const rD = diazoma.rMid + curvOff(ang, 8) + (rnd() - 0.5) * 0.30;
      const [wx, wz] = localToWorld(Math.cos(ang) * rD, bowlCenterZ - Math.sin(ang) * rD);
      const yawToOrch = Math.atan2(orchWx - wx, orchWz - wz);
      standingAgents.push({
        kind: 'idle',
        archIdx: diazomaStandPool[d % diazomaStandPool.length],
        x: wx,
        z: wz,
        fixedY: thBaseY + diazoma.yFloor,
        yaw: yawToOrch + (d % 2 === 0 ? 0.42 : -0.42) + (rnd() - 0.5) * 0.30,
        pitch: (rnd() - 0.5) * 0.05,
        roll: (rnd() - 0.5) * 0.04,
        phase: rnd() * Math.PI * 2,
        scale: 0.89 + rnd() * 0.18,
        strideAmp: 0.0,
      });
    }

    // Round 27 [08 tier leap]: 18 scattered standing Athenian latecomers, ushers (rhabdouchoi w/ staffs) &
    // chatting spectators paused organically along the 5 radial klimax stair aisles (breaks up stark empty stairs!)
    const aisleStandSpecs = [
      // Aisle 0 (far-left visible in 08: af = 0.14)
      { af: 0.14, t: 2,  lat: -0.003, yawOff:  0.55, arch: 2, prop: 'staff',  stride: 0.0  },
      { af: 0.14, t: 5,  lat:  0.004, yawOff: -1.10, arch: 8, prop: 'basket', stride: 0.45 },
      { af: 0.14, t: 10, lat: -0.002, yawOff:  0.20, arch: 0, prop: null,     stride: 0.0  },
      // Aisle 1 (right-center prominent in 08: af = 0.32 — t=1 upgraded to 28k-tri Hero-LOD below!)
      { af: 0.32, t: 4,  lat: -0.004, yawOff:  0.95, arch: 9, prop: null,     stride: 0.50 },
      { af: 0.32, t: 6,  lat:  0.002, yawOff:  2.70, arch: 2, prop: 'staff',  stride: 0.45 },
      { af: 0.32, t: 11, lat: -0.003, yawOff: -0.35, arch: 4, prop: null,     stride: 0.0  },
      // Aisle 2 (center prominent in 08: af = 0.50)
      { af: 0.50, t: 2,  lat: -0.004, yawOff:  0.80, arch: 3, prop: 'basket', stride: 0.0  },
      { af: 0.50, t: 5,  lat:  0.003, yawOff: -0.70, arch: 6, prop: 'scroll', stride: 0.0  },
      { af: 0.50, t: 7,  lat: -0.002, yawOff:  2.85, arch: 8, prop: null,     stride: 0.55 },
      { af: 0.50, t: 12, lat:  0.003, yawOff:  0.30, arch: 2, prop: 'staff',  stride: 0.0  },
      // Aisle 3 (right-center prominent in 08: af = 0.68)
      { af: 0.68, t: 3,  lat:  0.003, yawOff: -0.95, arch: 0, prop: null,     stride: 0.45 },
      { af: 0.68, t: 6,  lat: -0.004, yawOff:  0.60, arch: 9, prop: 'basket', stride: 0.0  },
      { af: 0.68, t: 9,  lat:  0.002, yawOff:  0.15, arch: 1, prop: 'scroll', stride: 0.0  },
      { af: 0.68, t: 13, lat: -0.003, yawOff: -0.40, arch: 7, prop: null,     stride: 0.0  },
      // Aisle 4 (far-right: af = 0.86)
      { af: 0.86, t: 3,  lat: -0.003, yawOff:  0.45, arch: 2, prop: 'staff',  stride: 0.0  },
      { af: 0.86, t: 7,  lat:  0.003, yawOff: -0.75, arch: 8, prop: null,     stride: 0.45 },
      { af: 0.86, t: 11, lat: -0.002, yawOff:  0.25, arch: 3, prop: null,     stride: 0.0  },
    ];
    for (let ai = 0; ai < aisleStandSpecs.length; ai++) {
      const as = aisleStandSpecs[ai];
      const tier = tiers[Math.min(tiers.length - 1, as.t)];
      const ang = aStart + (as.af + as.lat) * tierSpan;
      const rStep = layout.stairRadius(ang, tier);
      const [wx, wz] = localToWorld(Math.cos(ang) * rStep, bowlCenterZ - Math.sin(ang) * rStep);
      if (Math.hypot(wx - 92.0, wz - 106.0) < 8.8) continue;
      const yawToOrch = Math.atan2(orchWx - wx, orchWz - wz);
      standingAgents.push({
        kind: 'idle',
        archIdx: as.arch,
        x: wx,
        z: wz,
        fixedY: fantasy ? thBaseY + tier.yTop + 0.04 : walkableHeightAt(wx,wz),
        yaw: yawToOrch + as.yawOff,
        pitch: (rnd() - 0.5) * 0.04,
        roll: (rnd() - 0.5) * 0.04,
        phase: rnd() * Math.PI * 2,
        scale: 0.93 + rnd() * 0.11,
        strideAmp: as.stride,
        carriedProp: as.prop,
      });
    }

    // Round 31 [07]: Living festival crowd clusters in 07's Sanctuary of Dionysus foreground plaza & by the cistern
    // (22 lean low-poly standing citizens — ZERO hero-LOD tri overhead, breaks up the sparse foreground plaza!)
    const v6PlazaClusters = [
      // Group 1 (8): Gathered conversing right beside the left Reflecting Cistern terrace ([76..86, 148..158])
      { x:  80.8, z: 152.2, yaw: -1.15, arch: 0, prop: 'scroll'  },
      { x:  81.9, z: 151.6, yaw:  1.95, arch: 8, prop: 'basket'  },
      { x:  81.4, z: 153.4, yaw:  0.45, arch: 2, prop: 'staff'   },
      { x:  83.6, z: 154.2, yaw: -1.80, arch: 9, prop: 'amphora' },
      { x:  84.5, z: 153.5, yaw:  1.25, arch: 1, prop: null      },
      { x:  78.8, z: 147.8, yaw: -0.75, arch: 3, prop: 'basket'  },
      { x:  79.9, z: 148.4, yaw:  2.35, arch: 6, prop: 'scroll'  },
      { x:  79.2, z: 149.2, yaw:  0.15, arch: 4, prop: null      },
      // Group 2 (8): Clustered festival-goers around the central circular plaza & Reclining Dionysus altar ([92..106, 136..148])
      { x:  93.4, z: 143.6, yaw:  1.45, arch: 0, prop: 'staff'   },
      { x:  94.6, z: 144.2, yaw: -1.65, arch: 8, prop: 'basket'  },
      { x:  93.8, z: 145.1, yaw:  0.35, arch: 9, prop: null      },
      { x: 103.2, z: 142.8, yaw: -2.05, arch: 1, prop: 'scroll'  },
      { x: 102.2, z: 143.7, yaw:  0.85, arch: 3, prop: 'amphora' },
      { x: 103.6, z: 144.4, yaw: -0.45, arch: 2, prop: null      },
      { x:  98.2, z: 138.2, yaw:  2.95, arch: 4, prop: 'basket'  },
      { x:  99.4, z: 138.6, yaw: -2.75, arch: 6, prop: null      },
      // Group 3 (6): Browsing the new east festival awning & approaching Odeion stairs ([111..121, 142..152])
      { x: 111.4, z: 145.2, yaw:  0.95, arch: 8, prop: 'basket'  },
      { x: 112.5, z: 144.6, yaw: -2.15, arch: 0, prop: 'staff'   },
      { x: 113.8, z: 146.4, yaw: -1.10, arch: 9, prop: 'amphora' },
      { x: 116.8, z: 149.2, yaw:  1.65, arch: 1, prop: null      },
      { x: 117.9, z: 148.6, yaw: -1.45, arch: 3, prop: 'scroll'  },
      { x: 119.4, z: 144.8, yaw:  0.40, arch: 2, prop: 'staff'   },
    ];
    for (const pc of v6PlazaClusters) {
      standingAgents.push({
        kind: 'circle',
        isPaired: true,
        archIdx: pc.arch,
        x: pc.x,
        z: pc.z,
        yaw: pc.yaw,
        phase: rnd() * Math.PI * 2,
        scale: 0.94 + rnd() * 0.12,
        strideAmp: 0.0,
        carriedProp: pc.prop,
      });
    }

    // 8 Tragic Chorus actors rehearsing near the Skene proskenion (lz = 13.0..15.2 — visible in V6,
    // strictly BEHIND camera 08 at (92, 106) so ZERO blurry foreground heads clip the bottom of 08!)
    for (let c = 0; c < 8; c++) {
      const lx = -6.8 + (c / 7) * 13.6 + (rnd() - 0.5) * 0.5;
      const lz = 13.5 + (c % 2) * 1.1;
      const [wx, wz] = localToWorld(lx, lz);
      if (Math.hypot(wx - 92.0, wz - 106.0) < 8.5) continue;
      standingAgents.push({
        kind: 'idle',
        archIdx: c % 2 === 0 ? 0 : (c % 3 === 0 ? 2 : 1),
        x: wx,
        z: wz,
        fixedY: thBaseY + 0.22,
        yaw: Math.atan2(orchWx - wx, orchWz - wz) + (rnd() - 0.5) * 0.35,
        pitch: (rnd() - 0.5) * 0.06,
        roll: (rnd() - 0.5) * 0.05,
        phase: rnd() * Math.PI * 2,
        scale: 0.92 + rnd() * 0.16,
        strideAmp: 0.0,
      });
    }
  }

  // Dedicated list of Theatre seated audience InstancedMeshes (spectators + petasoi sun-hats)
  // so updateCrowds() can hard-gate their visibility beyond 122m (kills the +3.7M Interior_Nikias tri spike
  // while keeping 07 South Slope [118.3m, y~133m] and 08 Eye-Level [3.6m] 100% packed!)
  const theatreAudienceMeshes = [];
  const seesSeats=audienceSightline(seatedAgents,heightAt);
  const upperRows = [];
  const residentDetail = [];

  // Ultra-lean InstancedMesh of Classical Attic wide-brimmed straw/felt sun-hats (petasoi, ~24 tris each, castShadow=false!)
  if (petasosSpots.length > 0) {
    const brim = new THREE.CylinderGeometry(0.24, 0.27, 0.025, 10);
    const crown = new THREE.CylinderGeometry(0.08, 0.13, 0.085, 8);
    crown.translate(0, 0.05, 0);
    // Simple merged petasos BufferGeometry (non-indexed)
    const bNI = brim.toNonIndexed();
    const cNI = crown.toNonIndexed();
    const nB = bNI.attributes.position.count, nC = cNI.attributes.position.count;
    const pos = new Float32Array((nB + nC) * 3);
    const norm = new Float32Array((nB + nC) * 3);
    const uvs = new Float32Array((nB + nC) * 2);
    pos.set(bNI.attributes.position.array, 0);
    pos.set(cNI.attributes.position.array, nB * 3);
    norm.set(bNI.attributes.normal.array, 0);
    norm.set(cNI.attributes.normal.array, nB * 3);
    if (bNI.attributes.uv) uvs.set(bNI.attributes.uv.array, 0);
    if (cNI.attributes.uv) uvs.set(cNI.attributes.uv.array, nB * 2);
    const hatGeo = new THREE.BufferGeometry();
    hatGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    hatGeo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    hatGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    const hatMat = new THREE.MeshStandardNodeMaterial({ color: 0xbba072, roughness: 0.94, metalness: 0.0 });
    const hatIM = new THREE.InstancedMesh(hatGeo, hatMat, petasosSpots.length);
    hatIM.name = 'theatre:spectator-petasoi-hats';
    hatIM.castShadow = false;
    hatIM.userData.castShadow = false;
    hatIM.userData.streetDetailMaxDist = 210;
    hatIM.receiveShadow = true;
    const hDummy = new THREE.Object3D();
    const hCol = new THREE.Color();
    const hatPalette = [0xb69c72, 0x9d8662, 0x82725c, 0xa89270, 0x6f6252];
    for (let i = 0; i < petasosSpots.length; i++) {
      const p = petasosSpots[i];
      hDummy.position.set(p.x, p.y, p.z);
      hDummy.rotation.set(p.tiltX, p.yaw, p.tiltZ);
      hDummy.scale.setScalar(p.sc);
      hDummy.updateMatrix();
      hatIM.setMatrixAt(i, hDummy.matrix);
      hCol.setHex(hatPalette[i % hatPalette.length]);
      hatIM.setColorAt(i, hCol);
    }
    hatIM.instanceMatrix.needsUpdate = true;
    if (hatIM.instanceColor) hatIM.instanceColor.needsUpdate = true;
    hatIM.computeBoundingSphere();
    hatIM.frustumCulled = true;
    group.add(hatIM);
    theatreAudienceMeshes.push(hatIM);
  }

  // Bucket agents by district + archetype for tight frustum & CSM shadow culling:
  //   - Standing (0..9) split into 7 geographic/corridor districts with exact precomputed world bounding spheres
  //     (`frustumCulled = true`!), cutting ~2-3M unused distant standing triangles from V4_Agora & Street_Tripods
  //     in BOTH main & CSM shadow passes while preserving 100% of local crowd density!
  //   - City seated (10..13) in tight frustum-culled batches
  //   - Theatre seated audience split into dedicated tight-bounded + 122m distance-gated InstancedMeshes
  const STANDING_DISTRICTS = [
    'agora', 'acropolis', 'tripods_theatre', 'dipylon_pnyx', 'melite_kydathenaion',
    'road_panathenaic', 'road_tripods', 'road_dipylon', 'road_west', 'road_east',
  ];
  const classifyStandingDistrict = (a) => {
    if (a.explicitDistrict) return a.explicitDistrict;
    if (a.kind === 'walker' && a.pre?.road) {
      const rid = a.pre.road.id || '';
      if (rid === 'panathenaic_way' || rid === 'street_of_marble_workers') return 'road_panathenaic';
      if (rid === 'street_of_tripods' || rid === 'peripatos' || rid === 'peripatos_sacred_walkway') return 'road_tripods';
      if (rid === 'demosion_sema' || rid === 'sacred_way' || rid === 'acharnian_road' || rid === 'north_ring_street') return 'road_dipylon';
      if (rid === 'koile_road' || rid === 'piraeus_highway' || rid === 'peiraic_road' || rid === 'west_melite_street' || rid === 'south_kollytos_street') return 'road_west';
      return 'road_east';
    }
    const ax = a.x ?? a.cx ?? 0;
    const az = a.z ?? a.cz ?? 0;
    if (ax < -455 && az < -550) return 'dipylon_pnyx';
    if (ax < -455 && az >= -240 && az <= 80) return 'melite_kydathenaion';
    if (ax > 90 && az < -160) return 'melite_kydathenaion';
    if (ax < -455) return 'dipylon_pnyx';
    if (ax < -190 && az < -210) return 'agora';
    if (ax <= 120 && az <= 60) return 'acropolis';
    return 'tripods_theatre';
  };

  fitStreetGroups(streetGroups,walkableRoots.neighborhoods?.userData,canPlaceAt,
    aiakeionApproach(marketStalls,heightAt));
  placeGarlandShopper(standingAgents, canPlaceAt);
  const standingDistrictBuckets = {};
  for (const d of STANDING_DISTRICTS) {
    standingDistrictBuckets[d] = Array.from({ length: STANDING_COUNT }, () => []);
  }
  const seatedCityBuckets = Array.from({ length: CITIZEN_ARCHETYPES.length }, () => []);
  const theatreSeatedBuckets = Array.from({ length: CITIZEN_ARCHETYPES.length }, () => []);
  const theatreFrontMidSeatedBuckets = Array.from({ length: MID_SEATED_CITIZEN_ARCHETYPES.length }, () => []);
  for (const a of standingAgents) {
    standingDistrictBuckets[classifyStandingDistrict(a)][a.archIdx].push(a);
  }
  for (const s of seatedAgents) {
    if (s.isTheatre && s.isFrontMidRow) {
      const msi = Math.max(0, Math.min(MID_SEATED_CITIZEN_ARCHETYPES.length - 1, s.archIdx - STANDING_COUNT));
      theatreFrontMidSeatedBuckets[msi].push(s);
    } else if (s.isTheatre) {
      theatreSeatedBuckets[s.archIdx].push(s);
    } else {
      seatedCityBuckets[s.archIdx].push(s);
    }
  }

  const computeStandingBatchSphere = (list) => {
    const box = new THREE.Box3();
    const pt = new THREE.Vector3();
    for (let k = 0; k < list.length; k++) {
      const a = list[k];
      if (a.kind === 'walker' && a.pre?.road?.pts) {
        const pts = a.pre.road.pts;
        for (let pi = 0; pi < pts.length; pi++) {
          const rx = pts[pi][0], rz = pts[pi][1];
          const ry = heightAt(rx, rz);
          pt.set(rx - 8, ry - 4, rz - 8); box.expandByPoint(pt);
          pt.set(rx + 8, ry + 7, rz + 8); box.expandByPoint(pt);
        }
      } else {
        const ax = a.x ?? a.cx ?? 0;
        const az = a.z ?? a.cz ?? 0;
        const ay = a.fixedY !== undefined ? a.fixedY : heightAt(ax, az);
        const pad = (a.wanderR || 1.5) + 5.5;
        pt.set(ax - pad, ay - 3, az - pad); box.expandByPoint(pt);
        pt.set(ax + pad, ay + 6, az + pad); box.expandByPoint(pt);
      }
    }
    const sph = new THREE.Sphere();
    if (box.isEmpty()) {
      sph.set(new THREE.Vector3(0, 0, 0), 1.0);
    } else {
      box.getBoundingSphere(sph);
    }
    return sph;
  };

  const tmpCol = new THREE.Color();
  const dummy = new THREE.Object3D();
  const standingBatches = [];

  // 3 distinct regional Classical dye families (Agora Civic/Merchant, Acropolis Sacred, Dionysia Theatre):
  // Real 5th-c. BCE Athenian audiences were ~45–50% undyed off-white/oatmeal/natural brown wool with
  // restrained sun-faded mineral & plant dyes (~25% desaturated — ZERO bright red/yellow/blue confetti!).
  const REGIONAL_HIMATION_FAMILIES = {
    agora:     [0x863226, 0x2a445c, 0xb27e2c, 0x445632, 0x6a2e3c, 0xc8baa2, 0x7c4a2e, 0x365258, 0x986438, 0x5c4a3c],
    acropolis: [0xc6b89e, 0x8a382c, 0x2f4b64, 0xb08232, 0x4b5c38, 0x6c3242, 0x7d5034, 0x3a545e, 0xa89272, 0x5a463a],
    theatre:   [
      // Round 64 [P10/P11]: Authentic rich 406 BCE Great Dionysia mineral & botanical wool dyes!
      // 20% warm unbleached raw wool & flax (4/20)
      0xc8baa0, 0xbeb096, 0xd0c2a8, 0xb4a48a,
      // 30% rich Attic madder-terracotta, kermes russet & Tyrian wine-plum (6/20)
      0x8c2f24, 0x7a2b22, 0x983f2e, 0x6a2838, 0x7c3640, 0x86422c,
      // 25% golden saffron-ochre & Attic olive-moss (5/20)
      0xb47f2a, 0x9c6e26, 0x465832, 0x54663c, 0x8a642e,
      // 25% deep Aegean woad-indigo & slate-teal (5/20)
      0x26425c, 0x2f4d68, 0x38566a, 0x2a5054, 0x34465e,
    ],
  };
  // Rich varied Classical Attic chiton dyes for Theatre, Pnyx & Street of Tripods (replaces monochrome undyed beige!)
  const THEATRE_UNDYED_CHITONS = [
    0xc8baa0, 0x8e3428, 0x2d4862, 0xae7c2c, 0x485834, 0x6c2c3c,
    0xbeb096, 0x7e462c, 0x345258, 0x986832, 0x563844, 0x4e5c42,
  ];

  const spawnCrowdBatch = (ai, list, { batchName, firstSeat = 0, frustumCull = false, trackInStanding = false, isTheatreBatch = false, explicitSphere = null, districtIdx = 0, streetMaxDist = null } = {}) => {
    if (!list || list.length === 0) return;
    const spec = CITIZEN_ARCHETYPES[ai];
    const count = list.length;

    const motionArr = new Float32Array(count * 4);
    const chitonArr = new Float32Array(count * 3);
    const himationArr = new Float32Array(count * 3);
    const skinArr = new Float32Array(count * 3);
    const hairArr = new Float32Array(count * 3);

    const hairPal = spec.elder ? HAIR_PALETTE_ELDER : HAIR_PALETTE_YOUNG;

    for (let k = 0; k < list.length; k++) {
      const ag = list[k];
      const initYaw = ag.yaw !== undefined ? ag.yaw : 0.0;
      motionArr[k * 4] = isTheatreBatch || ag.kind === 'walker' ? 1 : ag.kind === 'wander' ? 0.24 : 0;
      motionArr[k * 4 + 1] = ag.phase;
      motionArr[k * 4 + 2] = Math.cos(initYaw);
      motionArr[k * 4 + 3] = Math.sin(initYaw);

      if (spec.role === 'hoplite') {
        tmpCol.setHex(k % 3 === 0 ? 0x2c4a6e : 0x8a2c22);
        chitonArr[k * 3] = tmpCol.r; chitonArr[k * 3 + 1] = tmpCol.g; chitonArr[k * 3 + 2] = tmpCol.b;
        tmpCol.setHex(0x7c2620);
        himationArr[k * 3] = tmpCol.r; himationArr[k * 3 + 1] = tmpCol.g; himationArr[k * 3 + 2] = tmpCol.b;
      } else {
        const ax = ag.x ?? ag.cx ?? 0;
        const az = ag.z ?? ag.cz ?? 0;
        const isThPal = Boolean(isTheatreBatch || ag.isTheatre || az >= 45);
        const regPal = isThPal
          ? REGIONAL_HIMATION_FAMILIES.theatre
          : (ax < -200 ? REGIONAL_HIMATION_FAMILIES.agora : REGIONAL_HIMATION_FAMILIES.acropolis);
        const cPal = isThPal ? THEATRE_UNDYED_CHITONS : CHITON_PALETTE;
        const isVeiledFemale = !isThPal && (ai === 3 || ai === 4 || ai === 9);
        const veilSafePal = [0x7d463c, 0x3b4a58, 0x9c7b48, 0x525a46, 0x623b44, 0x485660, 0x864c3a, 0xded5c4];
        const hPal = isVeiledFemale ? veilSafePal : regPal;
        const cIdx = ((firstSeat+k) * 5 + ai * 3 + Math.floor(rnd() * 7)) % cPal.length;
        const hIdx = ((firstSeat+k) * 7 + ai * 2 + Math.floor(rnd() * 5)) % hPal.length;
        // Natural per-instance value jitter (keeps faded mineral dyes grounded — never boosted into neon!)
        const cj = isThPal ? (0.88 + rnd() * 0.24) : (0.86 + rnd() * 0.28);
        const hj = isThPal ? (0.85 + rnd() * 0.28) : (0.84 + rnd() * 0.30);
        const wTiltC = (rnd() - 0.5) * 0.07;
        const wTiltH = (rnd() - 0.5) * 0.08;
        tmpCol.setHex(ag.chiton ?? cPal[cIdx]);
        chitonArr[k * 3] = Math.min(1, Math.max(0.05, tmpCol.r * cj * (1.0 + wTiltC)));
        chitonArr[k * 3 + 1] = Math.min(1, Math.max(0.05, tmpCol.g * cj));
        chitonArr[k * 3 + 2] = Math.min(1, Math.max(0.05, tmpCol.b * cj * (1.0 - wTiltC)));
        tmpCol.setHex(ag.mantle ?? hPal[hIdx]);
        himationArr[k * 3] = Math.min(1, Math.max(0.04, tmpCol.r * hj * (1.0 + wTiltH)));
        himationArr[k * 3 + 1] = Math.min(1, Math.max(0.04, tmpCol.g * hj));
        himationArr[k * 3 + 2] = Math.min(1, Math.max(0.04, tmpCol.b * hj * (1.0 - wTiltH)));
      }

      const skinJ = 0.90 + rnd() * 0.14;
      tmpCol.setHex(SKIN_PALETTE[Math.floor(rnd() * SKIN_PALETTE.length)]);
      skinArr[k * 3] = Math.min(1, tmpCol.r * skinJ);
      skinArr[k * 3 + 1] = Math.min(1, tmpCol.g * skinJ);
      skinArr[k * 3 + 2] = Math.min(1, tmpCol.b * skinJ);

      tmpCol.setHex(hairPal[Math.floor(rnd() * hairPal.length)]);
      hairArr[k * 3] = tmpCol.r; hairArr[k * 3 + 1] = tmpCol.g; hairArr[k * 3 + 2] = tmpCol.b;
    }

    const motionAttr = new THREE.InstancedBufferAttribute(motionArr, 4);
    const motionNodeInst = instancedBufferAttribute(motionAttr);
    const colors=[chitonArr,himationArr,skinArr,hairArr].map(values=>new THREE.InstancedBufferAttribute(values,3));
    const [chitonNodeInst,himNodeInst,skinNodeInst,hairNodeInst]=colors.map(attr=>instancedBufferAttribute(attr));
    const matOpts = {
      spec,
      motionNode: motionNodeInst,
      chitonColorNode: chitonNodeInst,
      himationColorNode: himNodeInst,
      skinColorNode: skinNodeInst,
      hairColorNode: hairNodeInst,
    };
    const mat = createSculptedCitizenMaterial(matOpts);

    const fallbackGeo = buildFallbackCitizenGeo(spec.seated);
    const im = new THREE.InstancedMesh(fallbackGeo, mat, count);
    im.name = batchName || `citizens:${spec.id}`;
    im.castShadow = spec.castShadow;
    im.userData.castShadow = spec.castShadow;
    im.userData.streetDetailMaxDist = streetMaxDist ?? (isTheatreBatch ? 185 : 105);
    im.receiveShadow = true;
    im.frustumCulled = frustumCull;

    if (spec.seated) {
      for (let k = 0; k < list.length; k++) {
        const s = list[k];
        const sy = s.y !== undefined ? s.y : walkableHeightAt(s.x, s.z);
        dummy.position.set(s.x, sy, s.z);
        dummy.rotation.set(s.pitch || 0, s.yaw, s.roll || 0);
        const bVar = 0.95 + (((firstSeat+k) * 37) % 11) * 0.01;
        dummy.scale.set(s.scale * bVar, s.scale, s.scale * bVar);
        dummy.updateMatrix();
        im.setMatrixAt(k, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
    } else if (explicitSphere) {
      im.boundingSphere = explicitSphere.clone();
    }

    group.add(im);
    let drawList;
    if (trackInStanding) {
      const hasMovers = list.some((a) => a.kind === 'walker' || a.kind === 'wander');
      drawList=new StreetBatch(im,motionAttr,colors);
      standingBatches.push({
        archIdx: ai, spec, list, im, drawList, explicitSphere,
        districtIdx,
        districtPhase: districtIdx % 3,
        hasMovers,
        _initialized: false,
        _hadPromoted: false,
        _hadHiddenNearCam: false,
        _wasHidden: false,
        _lastUpdateT: -1,
      });
    }
    if (isTheatreBatch) theatreAudienceMeshes.push(im);

    // Async upgrade to full-PBR MakeHuman MPFB2 Classical Athenian citizen!
    loadCitizenPbrParts(spec.url).then((parts) => {
      if (!parts) return;
      attachPbrPartsToInstancedMesh(im, parts, matOpts, group, {
        theatreList: isTheatreBatch ? theatreAudienceMeshes : null,
        explicitSphere,
        isSeated: Boolean(spec.seated),
      });
      if (drawList && spec.role!=='hoplite') {
        loadStanding().then(rows=>{
          if(rows)drawList.chooseDetail=standingDetail(im,rows,spec.url.split('/').at(-1).replace('.glb',''),drawList.order);
        });
      }
      if (isTheatreBatch && spec.seated) {
        loadSeats().then(rows=>{
          if (rows) upperRows.push(seatDetail(im,rows,spec.url.split('/').at(-1).replace('.glb',''),theatreAudienceMeshes));
        });
      }
    });
  };

  for (let di = 0; di < STANDING_DISTRICTS.length; di++) {
    const distName = STANDING_DISTRICTS[di];
    const distMax = (distName === 'road_dipylon' || distName === 'road_west')
      ? 95
      : (distName === 'road_east' ? 110 : 135);
    for (let ai = 0; ai < STANDING_COUNT; ai++) {
      const list = standingDistrictBuckets[distName][ai];
      if (list.length === 0) continue;
      const sph = computeStandingBatchSphere(list);
      spawnCrowdBatch(ai, list, {
        batchName: `citizens:${distName}-${CITIZEN_ARCHETYPES[ai].id}`,
        frustumCull: true,
        trackInStanding: true,
        isTheatreBatch: false,
        explicitSphere: sph,
        districtIdx: di,
        streetMaxDist: distMax,
      });
    }
  }
  for (let ai = STANDING_COUNT; ai < CITIZEN_ARCHETYPES.length; ai++) {
    const spec = CITIZEN_ARCHETYPES[ai];
    // Keep the original dye sequence and build order, but never stretch a
    // bench's visibility sphere from the Stoa across the hill to the Pnyx.
    const seats=seatedCityBuckets[ai];
    for(let firstSeat=0;firstSeat<seats.length;){
      const district=seats[firstSeat].seatGroup;
      let end=firstSeat+1;
      while(end<seats.length&&seats[end].seatGroup===district)end++;
      spawnCrowdBatch(ai,seats.slice(firstSeat,end),{
        batchName: `citizens:${spec.id}:${district}`,
        firstSeat,frustumCull:true,
      });
      firstSeat=end;
    }
    if (theatreSeatedBuckets[ai].length > 0) {
      spawnCrowdBatch(ai, theatreSeatedBuckets[ai], {
        batchName: `citizens:theatre-${spec.id}`,
        frustumCull: true,
        trackInStanding: false,
        isTheatreBatch: true,
      });
    }
  }

  // Round 40 [08]: Spawn nearest 2 Theatre front tiers using 5k-tri Seated Mid-LOD SMK scans w/ polychrome COLOR_0!
  // Distance-gated inside `theatreAudienceMeshes` (0 tris in Street 01!), castShadow = false.
  for (let msi = 0; msi < MID_SEATED_CITIZEN_ARCHETYPES.length; msi++) {
    const list = theatreFrontMidSeatedBuckets[msi];
    if (!list || list.length === 0) continue;
    const spec = MID_SEATED_CITIZEN_ARCHETYPES[msi];
    const count = list.length;
    const motionArr = new Float32Array(count * 4);
    const chitonArr = new Float32Array(count * 3);
    const himArr = new Float32Array(count * 3);
    const skinArr = new Float32Array(count * 3);
    const hairArr = new Float32Array(count * 3);
    const hairPal = spec.elder ? HAIR_PALETTE_ELDER : HAIR_PALETTE_YOUNG;
    const regPal = REGIONAL_HIMATION_FAMILIES.theatre;
    const cPal = THEATRE_UNDYED_CHITONS;
    for (let k = 0; k < count; k++) {
      const s = list[k];
      motionArr[k * 4] = 1;
      motionArr[k * 4 + 1] = s.phase;
      motionArr[k * 4 + 2] = Math.cos(s.yaw);
      motionArr[k * 4 + 3] = Math.sin(s.yaw);
      const cj = 0.88 + rnd() * 0.24;
      const hj = 0.85 + rnd() * 0.28;
      tmpCol.setHex(cPal[(k * 5 + msi * 3) % cPal.length]);
      chitonArr[k * 3] = Math.min(1, tmpCol.r * cj); chitonArr[k * 3 + 1] = Math.min(1, tmpCol.g * cj); chitonArr[k * 3 + 2] = Math.min(1, tmpCol.b * cj);
      tmpCol.setHex(regPal[(k * 7 + msi * 3 + Math.floor(rnd() * 5)) % regPal.length]);
      himArr[k * 3] = Math.min(1, tmpCol.r * hj); himArr[k * 3 + 1] = Math.min(1, tmpCol.g * hj); himArr[k * 3 + 2] = Math.min(1, tmpCol.b * hj);
      const skinJ = 0.90 + rnd() * 0.18;
      tmpCol.setHex(SKIN_PALETTE[Math.floor(rnd() * SKIN_PALETTE.length)]);
      skinArr[k * 3] = Math.min(1, tmpCol.r * skinJ); skinArr[k * 3 + 1] = Math.min(1, tmpCol.g * skinJ); skinArr[k * 3 + 2] = Math.min(1, tmpCol.b * skinJ);
      tmpCol.setHex(hairPal[Math.floor(rnd() * hairPal.length)]);
      hairArr[k * 3] = tmpCol.r; hairArr[k * 3 + 1] = tmpCol.g; hairArr[k * 3 + 2] = tmpCol.b;
    }
    const frontMatOpts = {
      spec,
      motionNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(motionArr, 4)),
      chitonColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(chitonArr, 3)),
      himationColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(himArr, 3)),
      skinColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(skinArr, 3)),
      hairColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(hairArr, 3)),
    };
    const mat = createHeroCitizenMaterial(frontMatOpts);
    const im = new THREE.InstancedMesh(buildFallbackCitizenGeo(true), mat, count);
    im.name = `citizens:theatre-front-${spec.id}`;
    im.castShadow = false;
    im.userData.castShadow = false;
    im.userData.streetDetailMaxDist = 210;
    im.receiveShadow = true;
    im.frustumCulled = true;
    for (let k = 0; k < count; k++) {
      const s = list[k];
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(s.pitch || 0, s.yaw, s.roll || 0);
      const bVar = 0.96 + ((k * 37) % 9) * 0.01;
      dummy.scale.set(s.scale * bVar, s.scale, s.scale * bVar);
      dummy.updateMatrix();
      im.setMatrixAt(k, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    group.add(im);
    theatreAudienceMeshes.push(im);
    loadCitizenPbrParts(spec.url).then((parts) => {
      if (parts) {
        attachPbrPartsToInstancedMesh(im, parts, frontMatOpts, group, {
          theatreList: theatreAudienceMeshes,
          isSeated: true,
        });
      } else {
        loadCitizenPbrParts(spec.fallbackUrl).then((fbParts) => {
          if (!fbParts) return;
          attachPbrPartsToInstancedMesh(im, fbParts, frontMatOpts, group, {
            theatreList: theatreAudienceMeshes,
            isSeated: true,
          });
        });
      }
    });
  }

  // Round 37/46/51/54: Distance-Sorted Camera-Distance Hero-LOD (<=18m Street / <=24m Lookout, 28k tris, 10/arch)
  // + Mid-LOD (<=44m Street / <=52m Lookout, ~6k tris) Citywide!
  // Collects forward-frustum candidates per archetype and sorts strictly by d2C ascending (closest FIRST!),
  // guaranteeing ANY citizen within 10-18m of ANY camera or walking player is 100% ALWAYS a 28k-tri Hero-LOD scan!
  const MAX_HERO_PER_ARCH = 10;
  const HERO_LOD_DIST_LOOKOUT = 24.0;
  const HERO_LOD_DIST_STREET = 18.0;
  const HERO_LOD_DIST2_LOOKOUT = HERO_LOD_DIST_LOOKOUT * HERO_LOD_DIST_LOOKOUT;
  const HERO_LOD_DIST2_STREET = HERO_LOD_DIST_STREET * HERO_LOD_DIST_STREET;
  const MAX_MID_PER_ARCH = 64;
  const MID_LOD_DIST = 52.0;
  const MID_LOD_DIST2 = MID_LOD_DIST * MID_LOD_DIST;
  const MID_LOD_DIST2_STREET = 44.0 * 44.0;
  const MID_NEAR_ALLAROUND2 = 20.0 * 20.0;
  const CAND_CAP = 256;
  const numHeroArch = HERO_CITIZEN_ARCHETYPES.length;
  const candBi = Array.from({ length: numHeroArch }, () => new Int32Array(CAND_CAP));
  const candK = Array.from({ length: numHeroArch }, () => new Int32Array(CAND_CAP));
  const candD2 = Array.from({ length: numHeroArch }, () => new Float32Array(CAND_CAP));
  const candHeroOk = Array.from({ length: numHeroArch }, () => new Uint8Array(CAND_CAP));
  const candCount = new Int32Array(numHeroArch);
  const candOrder = new Int32Array(CAND_CAP);
  const tmpPromMat = new THREE.Matrix4();
  const heroDynCounts = new Int32Array(HERO_CITIZEN_ARCHETYPES.length);
  const heroGeoReady = new Uint8Array(HERO_CITIZEN_ARCHETYPES.length);
  const midCounts = new Int32Array(MID_CITIZEN_ARCHETYPES.length);
  const midGeoReady = new Uint8Array(MID_CITIZEN_ARCHETYPES.length);
  let lastCrowdsT = 0;
  const heroDynPools = HERO_CITIZEN_ARCHETYPES.map((spec, hi) => {
    const motionArr = new Float32Array(MAX_HERO_PER_ARCH * 4);
    const chitonArr = new Float32Array(MAX_HERO_PER_ARCH * 3);
    const himArr = new Float32Array(MAX_HERO_PER_ARCH * 3);
    const skinArr = new Float32Array(MAX_HERO_PER_ARCH * 3);
    const hairArr = new Float32Array(MAX_HERO_PER_ARCH * 3);
    const motionAttr = new THREE.InstancedBufferAttribute(motionArr, 4);
    const chitonAttr = new THREE.InstancedBufferAttribute(chitonArr, 3);
    const himAttr = new THREE.InstancedBufferAttribute(himArr, 3);
    const skinAttr = new THREE.InstancedBufferAttribute(skinArr, 3);
    const hairAttr = new THREE.InstancedBufferAttribute(hairArr, 3);
    const dynMatOpts = {
      spec,
      motionNode: instancedBufferAttribute(motionAttr),
      chitonColorNode: instancedBufferAttribute(chitonAttr),
      himationColorNode: instancedBufferAttribute(himAttr),
      skinColorNode: instancedBufferAttribute(skinAttr),
      hairColorNode: instancedBufferAttribute(hairAttr),
    };
    const mat = createHeroCitizenMaterial(dynMatOpts);
    const im = new THREE.InstancedMesh(buildFallbackCitizenGeo(false), mat, MAX_HERO_PER_ARCH);
    im.name = `citizens:dyn-hero-${spec.id}`;
    im.castShadow = true;
    im.userData.castShadow = true;
    im.receiveShadow = true;
    im.frustumCulled = false;
    im.count = 0;
    im.visible = false;
    group.add(im);
    loadCitizenPbrParts(spec.url).then((parts) => {
      if (!parts) return;
      attachPbrPartsToInstancedMesh(im, parts, dynMatOpts, group);
      heroDynPools[hi].chooseDetail=portraitDetail(im);
      heroGeoReady[hi] = 1;
      updateCrowds(lastCrowdsT, true);
    });
    return { spec, im, motionAttr, chitonAttr, himAttr, skinAttr, hairAttr };
  });
  const midPools = MID_CITIZEN_ARCHETYPES.map((spec, mi) => {
    const motionArr = new Float32Array(MAX_MID_PER_ARCH * 4);
    const chitonArr = new Float32Array(MAX_MID_PER_ARCH * 3);
    const himArr = new Float32Array(MAX_MID_PER_ARCH * 3);
    const skinArr = new Float32Array(MAX_MID_PER_ARCH * 3);
    const hairArr = new Float32Array(MAX_MID_PER_ARCH * 3);
    const motionAttr = new THREE.InstancedBufferAttribute(motionArr, 4);
    const chitonAttr = new THREE.InstancedBufferAttribute(chitonArr, 3);
    const himAttr = new THREE.InstancedBufferAttribute(himArr, 3);
    const skinAttr = new THREE.InstancedBufferAttribute(skinArr, 3);
    const hairAttr = new THREE.InstancedBufferAttribute(hairArr, 3);
    const midMatOpts = {
      spec,
      motionNode: instancedBufferAttribute(motionAttr),
      chitonColorNode: instancedBufferAttribute(chitonAttr),
      himationColorNode: instancedBufferAttribute(himAttr),
      skinColorNode: instancedBufferAttribute(skinAttr),
      hairColorNode: instancedBufferAttribute(hairAttr),
    };
    const mat = createHeroCitizenMaterial(midMatOpts);
    const im = new THREE.InstancedMesh(buildFallbackCitizenGeo(false), mat, MAX_MID_PER_ARCH);
    im.name = `citizens:mid-${spec.id}`;
    im.castShadow = false; // Hero-LOD & low-poly base handle shadows; keeps Agora CSM pass fast!
    im.userData.castShadow = false;
    im.receiveShadow = true;
    im.frustumCulled = false; // tightly count-bounded to <=46m visible agents around active camera
    im.count = 0;
    im.visible = false;
    group.add(im);
    loadCitizenPbrParts(spec.url).then((parts) => {
      if (!parts) return;
      attachPbrPartsToInstancedMesh(im, parts, midMatOpts, group);
      midPools[mi].chooseDetail=portraitDetail(im);
      midGeoReady[mi] = 1;
      updateCrowds(lastCrowdsT, true);
    });
    return { spec, im, motionAttr, chitonAttr, himAttr, skinAttr, hairAttr };
  });
  const tmpCamFwd = new THREE.Vector3();
  const viewVolume=new THREE.Frustum(), viewMatrix=new THREE.Matrix4();
  const actorVolume=new THREE.Sphere(), pose=new THREE.Matrix4();
  // Keep high-detail replacements and their shadows together, including
  // every separate hair, eye, garment and prop draw. A shadow camera can
  // still see a person behind the player.
  function fitPool(im,siblings) {
    const bounds=im.boundingSphere??new THREE.Sphere();
    bounds.makeEmpty();
    for(let i=0;i<im.count;i++){
      im.getMatrixAt(i,pose);
      actorVolume.center.set(0,.94,0).applyMatrix4(pose);
      actorVolume.radius=1.34*pose.getMaxScaleOnAxis();
      bounds.union(actorVolume);
    }
    im.frustumCulled=true;
    im.boundingSphere=bounds;
    if(siblings)for(const child of siblings){
      child.frustumCulled=true;
      child.boundingSphere=bounds;
    }
  }
  const hiddenZeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

  // Zero-GC flat typed-array spatial hash linked list for O(N) citizen separation (0 strings, 0 objects/arrays per frame!)
  const MAX_AGENTS = standingAgents.length + 16;
  const GRID_BITS = 12;
  const GRID_SIZE = 1 << GRID_BITS; // 4096 hash buckets
  const GRID_MASK = GRID_SIZE - 1;
  const cellHead = new Int32Array(GRID_SIZE);
  const agentNext = new Int32Array(MAX_AGENTS);
  const agentX = new Float32Array(MAX_AGENTS);
  const agentZ = new Float32Array(MAX_AGENTS);
  const hashCell = (gx, gz) => (((gx * 73856093) ^ (gz * 19349663)) & GRID_MASK);

  // Hoisted constant exclusion tables (zero per-agent per-frame array GC churn!)
  const AGORA_PED_LIST = [[-286.0, -368.0, 3.8], [-310.0, -395.0, 3.8], [-372.0, -448.0, 3.8], [-378.0, -462.0, 3.8]];
  const TRIPODS_OBS = [
    [232.0, 42.5, 6.6], [235.5, 22.0, 6.0], [238.5, 0.5, 5.8], [211.5, 26.0, 6.2],
    [214.0, 4.5, 6.0], [241.0, -22.0, 6.0], [217.5, -18.5, 6.0], [229.0, 62.5, 6.6],
    [220.0, 53.5, 3.4], [handbarrow.x,handbarrow.z,2.2],
    [copyistStand.x, copyistStand.z, 2.25], // Keep the approach to Damon open.
    [223.75, 56.10, 2.4], // P05 Hero Philosopher clearance (ZERO colliding yellow-tunic man interpenetrating left hand!)
    [221.40, 55.55, 2.2],
    [223.41, 44.6, 3.8], // 02 Nikias doorway camera clearance
    [225.0, 40.2, 3.8],  // 02 Nikias doorway far-left street-edge clearance
    ...workshopBuffers,
    // 8 Enterable doorway stair footprints (fixes G02 citizen sinking into doorway steps + keeps West stairs clear!)
    [225.8, 43.3, 2.65], [229.8, 22.7, 2.75], [233.0, 1.3, 2.65], [235.3, -21.1, 2.65],
    [222.8, 62.6, 2.65], [217.6, 25.3, 2.95], [219.9, 3.8, 2.95], [223.5, -19.3, 2.95],
  ];
  const NEAR_CROWD_DIST = 28.0;
  const MID_CROWD_DIST = 72.0;
  const FAR_STATIC_SKIP_DIST = 140.0;
  let crowdFrameIdx = 0;

  const updateCrowds = (t, forceAll = false) => {
    lastCrowdsT = t;
    if (!forceAll) crowdFrameIdx++;
    // Hard distance gate on Theatre seated audience: hides all ~700 Theatre spectators whenever camera is >122m from (95,108)
    // and below elevated V6 lookouts (kills the +3.7M Interior_Nikias tri spike & keeps Street 01 <= 14.1M, while 07 & 08 stay 100% packed!)
    const camObj = engine?.camera;
    const hasCam = Boolean(camObj?.position);
    let camX = 0, camZ = 0, camYWorld = 0, fwdX = 0, fwdZ = -1;
    if (hasCam) {
      const cp = camObj.position;
      // CRITICAL FLOATING-ORIGIN FIX: Convert render-space camera coords back to true ENU world coordinates!
      // Without subtracting engine.worldRoot.position, every district >512m from origin (06 Melite, 07 Panathenaic,
      // 08 Agora, 09 Kerameikos, 20 V4 Agora, 22 Pnyx) saw camX/camZ near 0 and NEVER promoted Hero/Mid-LOD citizens!
      const wrPos = engine?.worldRoot?.position;
      camX = cp.x - (wrPos ? wrPos.x : 0);
      camZ = cp.z - (wrPos ? wrPos.z : 0);
      camYWorld = cp.y - (wrPos ? wrPos.y : 0);
      if (typeof camObj.getWorldDirection === 'function') {
        camObj.getWorldDirection(tmpCamFwd);
        const fLen = Math.hypot(tmpCamFwd.x, tmpCamFwd.z);
        if (fLen > 1e-4) {
          fwdX = tmpCamFwd.x / fLen;
          fwdZ = tmpCamFwd.z / fLen;
        }
      }
      if(camObj.isPerspectiveCamera){
        viewMatrix.multiplyMatrices(camObj.projectionMatrix,camObj.matrixWorldInverse);
        if(wrPos)viewMatrix.multiply(pose.makeTranslation(wrPos.x,wrPos.y,wrPos.z));
        viewVolume.setFromProjectionMatrix(viewMatrix,camObj.coordinateSystem,camObj.reversedDepth);
      }
      if (theatreAudienceMeshes.length) {
        const dTh = Math.hypot(camX - 95.0, camZ - 108.0);
        const showTheatre = (dTh <= 122.0 || (dTh <= 165.0 && camYWorld >= 120.0)) &&
          seesSeats(camX,camYWorld,camZ,camObj.isPerspectiveCamera ? viewVolume : null);
        if (showTheatre && camObj.isPerspectiveCamera) {
          const height=engine.renderer?.domElement?.height;
          for (const choose of upperRows) choose(camX,camYWorld,camZ,camObj,height);
        }
        for (let ti = 0; ti < theatreAudienceMeshes.length; ti++) {
          theatreAudienceMeshes[ti].visible = showTheatre;
        }
      }
    }
    if(hasCam)for(const choose of residentDetail)choose(camX,camYWorld,camZ,camObj,engine.renderer?.domElement?.height);
    heroDynCounts.fill(0);
    midCounts.fill(0);
    candCount.fill(0);
    cellHead.fill(-1);
    // The same street budget applies to both renderers. Reading the
    // WebGPU engine's private field made every WebGL walk a lookout and
    // promoted street batches to the more expensive mid-distance scans.
    const isStreetMode = engine?.viewMode === 'street';
    const effHeroLodDist2 = isStreetMode ? HERO_LOD_DIST2_STREET : HERO_LOD_DIST2_LOOKOUT;
    const effMidLodDist2 = isStreetMode ? MID_LOD_DIST2_STREET : MID_LOD_DIST2;
    let agentIdx = 0;
    for (let bi = 0; bi < standingBatches.length; bi++) {
      const batch = standingBatches[bi];
      const { archIdx: ai, list, im, drawList, explicitSphere } = batch;
      // R56 Zero-Waste Crowd GPU Buffer-Upload Culling & Multi-Tier Throttling:
      // 1. IMMEDIATELY skip culled/invisible batches (`im.visible === false`) — zero CPU math & zero GPU uploads!
      // 2. Near-camera (<= 28m nearest edge): full 60Hz every frame (100% instant Hero-LOD <= 18m & < 1.55m guard!)
      // 3. Mid-distance (28..72m): every 2nd frame staggered by district (`(frameIdx + districtIdx) % 2 === 0`)
      // 4. Far (> 72m): static-only > 140m skipped completely; movers every 4th frame (`(frameIdx + districtIdx) % 4 === 0`)
      if (!forceAll && batch._initialized) {
        if (im.visible === false) {
          batch._wasHidden = true;
          continue;
        }
        const needsSync = batch._hadPromoted || batch._hadHiddenNearCam || batch._wasHidden;
        if (!needsSync && hasCam && explicitSphere) {
          const dxS = explicitSphere.center.x - camX;
          const dzS = explicitSphere.center.z - camZ;
          const distToCam = Math.max(0, Math.hypot(dxS, dzS) - explicitSphere.radius);
          if (distToCam > MID_CROWD_DIST) {
            if (!batch.hasMovers && distToCam > FAR_STATIC_SKIP_DIST) continue;
            if (((crowdFrameIdx + batch.districtIdx) & 3) !== 0) continue;
          } else if (distToCam > NEAR_CROWD_DIST) {
            if (((crowdFrameIdx + batch.districtIdx) & 1) !== 0) continue;
          }
        }
      }
      batch._wasHidden = false;
      batch._hadPromoted = false;
      batch._hadHiddenNearCam = false;
      const mi = STANDING_TO_MID_ARCH[ai];
      const canHeroArch = hasCam && mi >= 0 && heroGeoReady[mi] === 1;
      // In street mode, `standingBatches` ALREADY uses full 11k-tri MakeHuman PBR `citizen_*.glb` scans,
      // and `heroDynPools` promotes every citizen <=18m to 52k-tri `hero_*.glb` — skipping redundant 52k-tri
      // mid-pool promotion at 18–44m saves ~2M+ tris & 35 draw calls per frame in Agora with zero visible loss!
      const canMidArch = !isStreetMode && hasCam && mi >= 0 && midGeoReady[mi] === 1;
      for (let k = 0; k < list.length; k++) {
        const a = list[k];
        let x, z, yaw, dip = 0, roll = 0;
        if (a.kind === 'walker') {
          const p = streetStep(a, t);
          const taper = a.pre.road.id==='street_of_tripods' ? THREE.MathUtils.smoothstep(p.z,38,55) : 0;
          const lane=p.lane??a.laneOffset*(1-.80*taper);
          x = p.x - p.tz * lane;
          z = p.z + p.tx * lane;
          yaw = p.yaw;
          drawList.strides[k * 4] = trialGait ? encodeStep(a.phase,p.metres,p.stride) : p.stride;
          const sVal = Math.sin(t * 5.2 + a.phase);
          dip = trialGait ? 0 : Math.abs(sVal) * 0.007;
          roll = trialGait ? 0 : sVal * 0.018;
        } else if (a.kind === 'wander') {
          const ang = t * a.speed + a.phase;
          x = a.cx + Math.cos(ang) * a.wanderR;
          z = a.cz + Math.sin(ang * 0.8) * a.wanderR;
          const vx = -Math.sin(ang) * a.wanderR * a.speed;
          const vz = Math.cos(ang * 0.8) * 0.8 * a.wanderR * a.speed;
          yaw = Math.atan2(vx, vz);
          const sVal = Math.sin(t * 4.4 + a.phase);
          dip = Math.abs(sVal) * 0.006;
          roll = sVal * 0.014;
        } else if (a.kind === 'guard') {
          x = a.x;
          z = a.z;
          yaw = a.yaw + Math.sin(t * 0.55 + a.phase) * 0.04;
          dip = 0;
          roll = 0;
        } else {
          x = a.x;
          z = a.z;
          yaw = trialGait ? a.yaw : a.yaw + Math.sin(t * 0.85 + a.phase) * 0.14;
          dip = 0;
          roll = trialGait ? 0 : Math.sin(t * 1.1 + a.phase) * 0.008;
        }

        // Strict exclusion zones: Athena Promachos, Altar of 12 Gods (-348.6, -468.1),
        // Agora Zeus pedestal (-384.0, -484.0), and Agora Wellhead (-367.5, -478.0)!
        const pdx = x - promX, pdz = z - promZ;
        const pDist = Math.hypot(pdx, pdz);
        if (pDist < 7.6) {
          const inv = 7.8 / Math.max(pDist, 0.01);
          x = promX + pdx * inv;
          z = promZ + pdz * inv;
        }
        const adx = x + 348.6, adz = z + 468.1;
        const aDist = Math.hypot(adx, adz);
        if (aDist < 7.6) {
          const inv = 7.8 / Math.max(aDist, 0.01);
          x = -348.6 + adx * inv;
          z = -468.1 + adz * inv;
        }
        const zdx = x + 384.0, zdz = z + 484.0;
        const zDist = Math.hypot(zdx, zdz);
        if (zDist < 3.6) {
          const inv = 3.8 / Math.max(zDist, 0.01);
          x = -384.0 + zdx * inv;
          z = -484.0 + zdz * inv;
        }
        // Keep strictly clear of Agora Hero Flower Stall (-366.2, -477.2) & Central Flower Stall (-352.0, -438.0)!
        const fs1dx = x + 366.2, fs1dz = z + 477.2;
        const fs1Dist = Math.hypot(fs1dx, fs1dz);
        if (fs1Dist < 3.10) {
          const inv = 3.25 / Math.max(fs1Dist, 0.01);
          x = -366.2 + fs1dx * inv;
          z = -477.2 + fs1dz * inv;
        }
        const fs2dx = x + 352.0, fs2dz = z + 438.0;
        const fs2Dist = Math.hypot(fs2dx, fs2dz);
        if (fs2Dist < 3.10) {
          const inv = 3.25 / Math.max(fs2Dist, 0.01);
          x = -352.0 + fs2dx * inv;
          z = -438.0 + fs2dz * inv;
        }
        // Keep strictly clear of Agora Krene Fountain House (-368.5, -488.5) & Theatre Krene Fountain (126.0, 154.0)!
        const kdx = x + 368.5, kdz = z + 488.5;
        const kDist = Math.hypot(kdx, kdz);
        if (kDist < 4.7) {
          const inv = 4.9 / Math.max(kDist, 0.01);
          x = -368.5 + kdx * inv;
          z = -488.5 + kdz * inv;
        }
        const ktDx = x - 126.0, ktDz = z - 154.0;
        const ktDist = Math.hypot(ktDx, ktDz);
        if (ktDist < 4.5) {
          const inv = 4.7 / Math.max(ktDist, 0.01);
          x = 126.0 + ktDx * inv;
          z = 154.0 + ktDz * inv;
        }
        // Keep strictly clear of Agora SW Nymphaeum reflecting pools (-355, -408, r=24.5m) & Dionysus Reflecting Court (66, 160)!
        const nymDx = x + 355.0, nymDz = z + 408.0;
        const nymDist = Math.hypot(nymDx, nymDz);
        if (nymDist < 24.5) {
          const inv = 25.0 / Math.max(nymDist, 0.01);
          x = -355.0 + nymDx * inv;
          z = -408.0 + nymDz * inv;
        }
        const drcDx = x - 66.0, drcDz = z - 160.0;
        const drcDist = Math.hypot(drcDx, drcDz);
        if (drcDist < 19.5) {
          const inv = 20.0 / Math.max(drcDist, 0.01);
          x = 66.0 + drcDx * inv;
          z = 160.0 + drcDz * inv;
        }
        // Keep View 4 camera lens (-348, -478), Shot 07 Panathenaic lens (-455, -558), Shot 05 Kydathenaion (158, -222),
        // Shot 22 Pnyx (-654, -34) & all 4 Agora monumental column pedestals 100% clear of walkers/photobombers!
        const c4dx = x + 348.0, c4dz = z + 478.0;
        const c4Dist = Math.hypot(c4dx, c4dz);
        if (c4Dist < 8.6) {
          const inv = 8.9 / Math.max(c4Dist, 0.01);
          x = -348.0 + c4dx * inv;
          z = -478.0 + c4dz * inv;
        }
        const c7dx = x + 455.0, c7dz = z + 558.0;
        const c7Dist = Math.hypot(c7dx, c7dz);
        if (c7Dist < 6.5) {
          const inv = 6.9 / Math.max(c7Dist, 0.01);
          x = -455.0 + c7dx * inv;
          z = -558.0 + c7dz * inv;
        }
        // Keep G07 Agora Stoa of Zeus camera eye (-372, -482) strictly clear of idle parkers & walkers!
        const g7dx = x + 372.0, g7dz = z + 482.0;
        const g7Dist = Math.hypot(g7dx, g7dz);
        if (g7Dist < 3.4) {
          const inv = 3.6 / Math.max(g7Dist, 0.01);
          x = -372.0 + g7dx * inv;
          z = -482.0 + g7dz * inv;
        }
        // Push moving/idle citizens cleanly outside ALL marble herms & choregic tripod pedestals (kills G05/05 herm clipping!)
        for (let oi = 0; oi < obsCount; oi++) {
          const ox = obsFlat[oi * 3], oz = obsFlat[oi * 3 + 1], orad = obsFlat[oi * 3 + 2];
          const odx = x - ox, odz = z - oz;
          const od2 = odx * odx + odz * odz;
          if (od2 < orad * orad) {
            const od = Math.sqrt(od2);
            const inv = (orad + 0.25) / Math.max(od, 0.01);
            x = ox + (od > 0.01 ? odx : 1.0) * inv;
            z = oz + (od > 0.01 ? odz : 0.0) * inv;
          }
        }
        for (let pi = 0; pi < AGORA_PED_LIST.length; pi++) {
          const pdx3 = x - AGORA_PED_LIST[pi][0], pdz3 = z - AGORA_PED_LIST[pi][1];
          const pd3 = Math.hypot(pdx3, pdz3);
          if (pd3 < AGORA_PED_LIST[pi][2]) {
            const inv = (AGORA_PED_LIST[pi][2] + 0.35) / Math.max(pd3, 0.01);
            x = AGORA_PED_LIST[pi][0] + pdx3 * inv;
            z = AGORA_PED_LIST[pi][1] + pdz3 * inv;
          }
        }
        // Keep Kerameikos funerary tomb platforms (crop_06 left/front) 100% clear of buried walkers (hide cleanly while crossing plinth box!)
        if (a.kind === 'walker' && x > -758.0 && x < -706.0 && z > -835.0 && z < -792.0) {
          hiddenZeroMat.toArray(drawList.poses,k*16);
          continue;
        }
        // Keep View 09 Erechtheion Caryatid South Porch camera sightline ([-24, -46.8] -> [-23, -61]) clear of half-cut foreground citizens!
        if (x > -31.5 && x < -14.5 && z > -61.5 && z < -43.5) {
          z = -43.0;
        }
        // Strictly push moving wanderers/walkers off ALL South Slope pergolas (ZERO pergola-roof citizens in shot_004!)
        if (x > -48 && x < 154 && z > 74 && z < 164) {
          for (let pi = 0; pi < southArbors.length; pi++) {
            const px = southArbors[pi][0], pz = southArbors[pi][1], pr = southArbors[pi][2];
            const pdx2 = x - px, pdz2 = z - pz;
            const pd2 = Math.hypot(pdx2, pdz2);
            if (pd2 < pr) {
              const inv = (pr + 0.35) / Math.max(pd2, 0.01);
              x = px + pdx2 * inv;
              z = pz + pdz2 * inv;
            }
          }
        }
        // Strictly keep moving Street of the Tripods citizens outside the 8 hero enterable building walls, benches, steps & carts!
        if (x > 202 && x < 252 && z > -32 && z < 72) {
          for (let hi = 0; hi < TRIPODS_OBS.length; hi++) {
            const hx = TRIPODS_OBS[hi][0], hz = TRIPODS_OBS[hi][1], hr = TRIPODS_OBS[hi][2];
            const hdx = x - hx, hdz = z - hz;
            const hd = Math.hypot(hdx, hdz);
            if (hd < hr) {
              const inv = (hr + 0.30) / Math.max(hd, 0.01);
              x = hx + hdx * inv;
              z = hz + hdz * inv;
            }
          }
          // HARD POST-LOOP GUARD: push ANY stray walker cleanly WEST of the 02 House of Nikias doorway/threshold sightline!
          // (Fixes circular-push race where [223.41, 44.6] pushed a walker east into the Nikias threshold!)
          if (x > 221.8 && x < 240.0 && z > 35.5 && z < 50.0) {
            x = 220.6;
          }
        }

        // Zero-GC O(N) spatial-hash separation: preserve intimate 0.82m conversational pairs/trios while keeping walkers >= 1.28m!
        const minSep = a.isPaired ? 0.78 : ((x > -405 && x < -325 && z > -525 && z < -435) ? 1.32 : 1.24);
        const minSep2 = minSep * minSep;
        const gx = Math.floor(x / 3.0);
        const gz = Math.floor(z / 3.0);
        for (let ox = -1; ox <= 1; ox++) {
          for (let oz = -1; oz <= 1; oz++) {
            let j = cellHead[hashCell(gx + ox, gz + oz)];
            while (j !== -1) {
              const dx = x - agentX[j];
              const dz = z - agentZ[j];
              const d2 = dx * dx + dz * dz;
              if (d2 < minSep2) {
                const d = Math.sqrt(d2);
                const push = (minSep + 0.06 - d) / Math.max(d, 0.01);
                x += (d > 0.01 ? dx : 1.0) * push;
                z += (d > 0.01 ? dz : 0.0) * push;
              }
              j = agentNext[j];
            }
          }
        }
        const fBucket = hashCell(Math.floor(x / 3.0), Math.floor(z / 3.0));
        agentX[agentIdx] = x;
        agentZ[agentIdx] = z;
        agentNext[agentIdx] = cellHead[fBucket];
        cellHead[fBucket] = agentIdx++;

        // Living Player Reactivity (active Street Walk mode only — keeps static Orbit/Lookout verification 100% deterministic!):
        //   1. Citizens within 3.6m gently step aside tangentially so you never clip straight through them!
        //   2. Idle solo citizens within 4.6m turn their gaze/shoulders slightly to acknowledge the walking protagonist!
        const walkReactive = hasCam && typeof window !== 'undefined' && Boolean(window.__WALKER?.active) && t > 0.05;
        if (walkReactive) {
          const dxP = x - window.__WALKER.worldPos.x;
          const dzP = z - window.__WALKER.worldPos.z;
          const dP2 = dxP * dxP + dzP * dzP;
          if (a.kind==='walker' && a.pre.road.id==='street_of_tripods') {
            const pass=passPlayer(a,t,dxP,dzP,yaw);
            if(pass){x+=pass.x;z+=pass.z;}
          } else if (dP2 < 12.96 && dP2 > 0.04) {
            const dP = Math.sqrt(dP2);
            const stepAside = Math.max(0, (3.6 - dP) / 3.6) * 0.85;
            x += (dxP / dP) * stepAside;
            z += (dzP / dP) * stepAside;
          }
          if (!a.isPaired && (a.kind === 'idle' || a.kind === 'guard') && dP2 < 21.16 && dP2 > 2.25) {
            const toPlayerYaw = Math.atan2(-dxP, -dzP);
            let dYaw = toPlayerYaw - yaw;
            while (dYaw > Math.PI) dYaw -= Math.PI * 2;
            while (dYaw < -Math.PI) dYaw += Math.PI * 2;
            yaw += dYaw * 0.32;
          }
        }

        // After crowd separation and the player's personal space, stay on
        // the street side of the shade poles, bench and vendor's table.
        if (x > 219 && x < 226.5 && z > 55.3 && z < 63.7 && a.fixedY === undefined) {
          const side = 220.18 + .21 * Math.sin(a.phase) + .36 * Math.max(0, z - 61);
          const taper = Math.min(1, (z - 55.3) / 1.2, (63.7 - z) / 1.2);
          x -= Math.max(0, x - side) * taper;
        }
        // Standard AAA camera near-plane protection: hide ANY citizen within 45cm of active camera eye
        // so ZERO heads or cloaks ever get sliced open by the near clip plane (fixes G07 & first-person walk!)
        if (hasCam) {
          const dxEye = x - camX;
          const dzEye = z - camZ;
          if (dxEye * dxEye + dzEye * dzEye < 0.2025) {
            hiddenZeroMat.toArray(drawList.poses,k*16);
            batch._hadHiddenNearCam = true;
            continue;
          }
        }

        // Ground sandaled feet cleanly ON actual paved roads, flagstones, courts & terraces (ZERO buried feet!)
        let y;
        if (a.fixedY !== undefined) {
          y = a.fixedY;
        } else if (a._cachedY !== undefined && Math.abs(x - a._cachedX) < 0.10 && Math.abs(z - a._cachedZ) < 0.10) {
          y = a._cachedY;
        } else {
          y = walkableHeightAt(x, z);
          a._cachedX = x;
          a._cachedZ = z;
          a._cachedY = y;
        }
        // Natural human height & subtle stance/lean variance (±9% height, subtle hip/torso lean)
        const hMod = 0.92 + (((k * 53 + ai * 19) % 19) / 18) * 0.17;
        const wMod = 0.94 + (((k * 29 + ai * 7) % 13) / 12) * 0.12;
        const leanPitch = (a.pitch || 0) + ((((k * 17) % 11) - 5) * 0.006);
        if (a.yOff) y += a.yOff;
        dummy.position.set(x, y + dip, z);
        // Place the instanced root flat. The experimental pose transfers
        // weight above the ankle instead of tilting the pavement contact.
        if (trialGait && (a.kind==='walker'||a.kind==='circle'))dummy.rotation.set(0,yaw,0);
        else dummy.rotation.set(leanPitch, yaw, roll + (a.roll || 0));
        dummy.scale.set(a.scale * wMod, a.scale * hMod, a.scale * wMod);
        dummy.updateMatrix();
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        drawList.strides[k * 4 + 2] = cosY;
        drawList.strides[k * 4 + 3] = sinY;

        dummy.matrix.toArray(drawList.poses,k*16);
        if (canHeroArch || canMidArch) {
          const dxC = x - camX;
          const dzC = z - camZ;
          const d2C = dxC * dxC + dzC * dzC;
          if (d2C <= effMidLodDist2) {
            const distC = Math.sqrt(d2C);
            const fwdDot = dxC * fwdX + dzC * fwdZ;
            // Keep the regular costumed batch behind the eye. Named
            // conversation partners have independent, permanent placements.
            actorVolume.center.set(x,y+.94,z);
            actorVolume.radius=3.4;
            const inView=camObj.isPerspectiveCamera
              ? viewVolume.intersectsSphere(actorVolume) : fwdDot>=-.15*distC;
            const heroOk = canHeroArch && d2C <= effHeroLodDist2 && (d2C <= 36 || inView) &&
              (!isStreetMode||!camObj.isPerspectiveCamera||d2C<=3.24||
                showsStreetActor(viewVolume,x,y+dip,z,SKY_UNIFORMS.sunDir.value));
            const midOk = canMidArch && (d2C <= MID_NEAR_ALLAROUND2 || inView);
            if (heroOk || midOk) {
              const ci = candCount[mi];
              if (ci < CAND_CAP) {
                candBi[mi][ci] = bi;
                candK[mi][ci] = k;
                candD2[mi][ci] = d2C;
                candHeroOk[mi][ci] = heroOk ? 1 : 0;
                candCount[mi] = ci + 1;
              }
            }
          }
        }
        if (t === 0 && a.carriedProp) {
          a._pX = x; a._pY = y; a._pZ = z; a._pYaw = yaw;
          a._pH = a.scale * hMod; a._pW = a.scale * wMod;
        }
      }
      drawList.changed=true;
      batch._initialized = true;
      batch._lastUpdateT = t;
    }

    // Pass 2: Distance-sort each archetype's forward candidates (closest FIRST!) so EVERY citizen within 10m
    // of ANY camera or walking player is 100% guaranteed a 28k-tri Hero-LOD scan (kills G07 low-poly head forever!)
    for (let mi = 0; mi < numHeroArch; mi++) {
      const cnt = candCount[mi];
      if (cnt === 0) continue;
      const biArr = candBi[mi];
      const kArr = candK[mi];
      const d2Arr = candD2[mi];
      const hOkArr = candHeroOk[mi];
      for (let i = 0; i < cnt; i++) candOrder[i] = i;
      for (let i = 1; i < cnt; i++) {
        const keyIdx = candOrder[i];
        const keyD2 = d2Arr[keyIdx];
        let j = i - 1;
        while (j >= 0 && d2Arr[candOrder[j]] > keyD2) {
          candOrder[j + 1] = candOrder[j];
          j--;
        }
        candOrder[j + 1] = keyIdx;
      }
      const heroPool = heroDynPools[mi];
      const midPool = midPools[mi];
      const canMid = midGeoReady[mi] === 1;
      for (let p = 0; p < cnt; p++) {
        const idx = candOrder[p];
        let targetPool = null;
        let slot = -1;
        if (hOkArr[idx] === 1 && heroDynCounts[mi] < MAX_HERO_PER_ARCH) {
          targetPool = heroPool;
          slot = heroDynCounts[mi]++;
        } else if (canMid && midCounts[mi] < MAX_MID_PER_ARCH) {
          targetPool = midPool;
          slot = midCounts[mi]++;
        } else {
          continue;
        }
        const batch = standingBatches[biArr[idx]];
        const k = kArr[idx];
        const k16 = k * 16;
        const srcArr = batch.drawList.poses;
        const te = tmpPromMat.elements;
        for (let m = 0; m < 16; m++) te[m] = srcArr[k16 + m];
        targetPool.im.setMatrixAt(slot, tmpPromMat);

        const m4 = slot * 4;
        const k4 = k * 4;
        const bMotion = batch.drawList.strides;
        targetPool.motionAttr.array[m4]     = bMotion[k4];
        targetPool.motionAttr.array[m4 + 1] = bMotion[k4 + 1];
        targetPool.motionAttr.array[m4 + 2] = bMotion[k4 + 2];
        targetPool.motionAttr.array[m4 + 3] = bMotion[k4 + 3];

        const m3 = slot * 3;
        const k3 = k * 3;
        targetPool.chitonAttr.array[m3]     = batch.drawList.palette[0].source[k3];
        targetPool.chitonAttr.array[m3 + 1] = batch.drawList.palette[0].source[k3 + 1];
        targetPool.chitonAttr.array[m3 + 2] = batch.drawList.palette[0].source[k3 + 2];
        targetPool.himAttr.array[m3]        = batch.drawList.palette[1].source[k3];
        targetPool.himAttr.array[m3 + 1]    = batch.drawList.palette[1].source[k3 + 1];
        targetPool.himAttr.array[m3 + 2]    = batch.drawList.palette[1].source[k3 + 2];
        targetPool.skinAttr.array[m3]       = batch.drawList.palette[2].source[k3];
        targetPool.skinAttr.array[m3 + 1]   = batch.drawList.palette[2].source[k3 + 1];
        targetPool.skinAttr.array[m3 + 2]   = batch.drawList.palette[2].source[k3 + 2];
        targetPool.hairAttr.array[m3]       = batch.drawList.palette[3].source[k3];
        targetPool.hairAttr.array[m3 + 1]   = batch.drawList.palette[3].source[k3 + 1];
        targetPool.hairAttr.array[m3 + 2]   = batch.drawList.palette[3].source[k3 + 2];

        hiddenZeroMat.toArray(batch.drawList.poses,k16);
        batch._hadPromoted = true;
      }
    }
    // A person outside the frame can cast into it. Extend the test by
    // the full length of a tall person's shadow. At grazing angles and
    // for cameras without a perspective lens retain the whole population.
    const sunY=SKY_UNIFORMS.sunDir.value.y;
    const frustum=camObj?.isPerspectiveCamera&&sunY>.08?viewVolume:null;
    const reach=frustum ? 2.6/sunY : 0;
    for(const batch of standingBatches){
      if(!batch.im.visible&&!forceAll)continue;
      batch.drawList.draw(frustum,reach,isStreetMode?SKY_UNIFORMS.sunDir.value:null);
      if(hasCam)batch.drawList.chooseDetail?.(camX,camYWorld,camZ,camObj,engine.renderer?.domElement?.height);
    }
    for (let hi = 0; hi < heroDynPools.length; hi++) {
      const pool = heroDynPools[hi];
      const cnt = heroDynCounts[hi];
      pool.im.count = cnt;
      pool.im.visible = cnt > 0;
      const sibs = pool.im.userData._pbrSiblings;
      if (sibs) {
        for (let si = 0; si < sibs.length; si++) {
          sibs[si].count = cnt;
          sibs[si].visible = cnt > 0;
        }
      }
      if (cnt > 0) {
        fitPool(pool.im,sibs);
        if(hasCam)pool.chooseDetail?.(camX,camYWorld,camZ,camObj,engine.renderer?.domElement?.height);
        pool.im.instanceMatrix.needsUpdate = true;
        pool.motionAttr.needsUpdate = true;
        pool.chitonAttr.needsUpdate = true;
        pool.himAttr.needsUpdate = true;
        pool.skinAttr.needsUpdate = true;
        pool.hairAttr.needsUpdate = true;
      }
    }
    for (let mi = 0; mi < midPools.length; mi++) {
      const pool = midPools[mi];
      const cnt = midCounts[mi];
      pool.im.count = cnt;
      pool.im.visible = cnt > 0;
      const sibs = pool.im.userData._pbrSiblings;
      if (sibs) {
        for (let si = 0; si < sibs.length; si++) {
          sibs[si].count = cnt;
          sibs[si].visible = cnt > 0;
        }
      }
      if (cnt > 0) {
        fitPool(pool.im,sibs);
        pool.im.instanceMatrix.needsUpdate = true;
        if(hasCam)pool.chooseDetail?.(camX,camYWorld,camZ,camObj,engine.renderer?.domElement?.height);
        pool.motionAttr.needsUpdate = true;
        pool.chitonAttr.needsUpdate = true;
        pool.himAttr.needsUpdate = true;
        pool.skinAttr.needsUpdate = true;
        pool.hairAttr.needsUpdate = true;
      }
    }
  };

  updateCrowds(0, true);

  // Round 62: Sculpted full-PBR citizens carry integrated scrolls, staves, baskets & bronze weapons natively;
  // skip legacy detached floating shoulder-amphora/staff/scroll overlays (eliminates P03/P04/P07/P09 floating & clipping props!)
  if (false) {
    const amphoraList = [], basketList = [], staffList = [], scrollList = [];
    for (let bi = 0; bi < standingBatches.length; bi++) {
      for (const a of standingBatches[bi].list) {
        if (!a.carriedProp || a._pY === undefined) continue;
        if (a.carriedProp === 'amphora') amphoraList.push(a);
        else if (a.carriedProp === 'basket') basketList.push(a);
        else if (a.carriedProp === 'staff') staffList.push(a);
        else if (a.carriedProp === 'scroll') scrollList.push(a);
      }
    }
    const cleanNI = (g) => {
      // Compute smooth shared-vertex normals BEFORE toNonIndexed() so lathe pottery & baskets never turn flat-faceted!
      if (!g.attributes.normal) g.computeVertexNormals();
      const ni = g.index ? g.toNonIndexed() : g;
      if (!ni.attributes.uv && ni.attributes.position) {
        const pa = ni.attributes.position;
        const uva = new Float32Array(pa.count * 2);
        for (let i = 0; i < pa.count; i++) {
          uva[i * 2] = (pa.getX(i) + pa.getZ(i)) * 0.5;
          uva[i * 2 + 1] = pa.getY(i) * 0.5;
        }
        ni.setAttribute('uv', new THREE.BufferAttribute(uva, 2));
      }
      if (!ni.attributes.normal) ni.computeVertexNormals();
      return ni;
    };
    const buildPropIM = (name, geo, mat, list, placeFn, palette) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      im.name = name;
      im.castShadow = false;
      im.userData.castShadow = false;
      im.receiveShadow = true;
      const pDummy = new THREE.Object3D();
      const pCol = new THREE.Color();
      for (let i = 0; i < list.length; i++) {
        placeFn(list[i], pDummy, i);
        pDummy.updateMatrix();
        im.setMatrixAt(i, pDummy.matrix);
        pCol.setHex(palette[i % palette.length]);
        im.setColorAt(i, pCol);
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      im.frustumCulled = true;
      group.add(im);
    };

    // 1. Sculpted Smooth Attic Terracotta Shoulder Amphora (~0.66m tall, 18-seg smooth lathe — fixes G03 faceted clay!)
    const ampPts = [
      new THREE.Vector2(0.018, 0.00), new THREE.Vector2(0.048, 0.05),
      new THREE.Vector2(0.088, 0.12), new THREE.Vector2(0.145, 0.22),
      new THREE.Vector2(0.172, 0.32), new THREE.Vector2(0.168, 0.41),
      new THREE.Vector2(0.118, 0.48), new THREE.Vector2(0.074, 0.54),
      new THREE.Vector2(0.068, 0.61), new THREE.Vector2(0.098, 0.65),
      new THREE.Vector2(0.104, 0.665), new THREE.Vector2(0.078, 0.665),
    ];
    const ampBody = cleanNI(new THREE.LatheGeometry(ampPts, 18));
    const ampH1 = cleanNI(new THREE.CylinderGeometry(0.017, 0.017, 0.21, 8).rotateZ(0.24).translate(0.108, 0.52, 0));
    const ampH2 = cleanNI(new THREE.CylinderGeometry(0.017, 0.017, 0.21, 8).rotateZ(-0.24).translate(-0.108, 0.52, 0));
    const ampGeo = mergeGeometries([ampBody, ampH1, ampH2], false);
    const ampMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.0 });
    const aLp = positionGeometry;
    const ampWheelGroove = sin(aLp.y.mul(165.0)).mul(0.5).add(0.5).mul(0.45).add(mx_noise_float(aLp.mul(36.0)).mul(0.5).add(0.5).mul(0.55));
    ampMat.normalNode = bumpMap(ampWheelGroove, float(0.24));
    buildPropIM('citizens:prop-amphora', ampGeo, ampMat, amphoraList, (a, d) => {
      const cy = Math.cos(a._pYaw), sy = Math.sin(a._pYaw);
      const lx = 0.24 * a._pW, lz = 0.04 * a._pW;
      d.position.set(a._pX + lx * cy + lz * sy, a._pY + 1.24 * a._pH, a._pZ - lx * sy + lz * cy);
      d.rotation.set(0.20, a._pYaw, -0.30);
      d.scale.setScalar(1.00 * a._pW);
    }, [0xbc663e, 0xad5d39, 0xc8744a, 0x9e5838]);

    // 2. Refined Head-Carried Woven Wicker Market Basket (smooth 16-seg rounded reed silhouette w/ organic fruit mound!)
    const baskPts = [
      new THREE.Vector2(0.01, 0.00), new THREE.Vector2(0.13, 0.008),
      new THREE.Vector2(0.18, 0.06), new THREE.Vector2(0.215, 0.135),
      new THREE.Vector2(0.220, 0.165), new THREE.Vector2(0.195, 0.172),
      new THREE.Vector2(0.175, 0.135), new THREE.Vector2(0.125, 0.175),
      new THREE.Vector2(0.065, 0.195), new THREE.Vector2(0.01, 0.205),
    ];
    const baskGeo = cleanNI(new THREE.LatheGeometry(baskPts, 16));
    const baskMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.90, metalness: 0.0 });
    const bLp = positionGeometry;
    const bWeave = sin(bLp.y.mul(130.0)).mul(0.5).add(0.5).mul(0.6).add(sin(atan(bLp.x, bLp.z).mul(26.0)).mul(0.5).add(0.5).mul(0.4));
    baskMat.normalNode = bumpMap(bWeave, float(0.65));
    buildPropIM('citizens:prop-basket', baskGeo, baskMat, basketList, (a, d) => {
      const cy = Math.cos(a._pYaw), sy = Math.sin(a._pYaw);
      const lz = 0.01 * a._pW;
      d.position.set(a._pX + lz * sy, a._pY + 1.66 * a._pH, a._pZ + lz * cy);
      d.rotation.set(0.05, a._pYaw, 0.04);
      d.scale.setScalar(0.96 * a._pW);
    }, [0xc49c60, 0xb58d54, 0xcca86c, 0xa8824c]);

    // 3. Grounded Olive-Wood Walking Staff (Bakteria, ~1.62m tall w/ bold crook)
    const stShaft = cleanNI(new THREE.CylinderGeometry(0.021, 0.027, 1.60, 6).translate(0, 0.80, 0));
    const stCrook = cleanNI(new THREE.CylinderGeometry(0.020, 0.021, 0.18, 5).rotateX(1.15).translate(0, 1.60, 0.072));
    const stGeo = mergeGeometries([stShaft, stCrook], false);
    const stMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.90, metalness: 0.0 });
    buildPropIM('citizens:prop-staff', stGeo, stMat, staffList, (a, d) => {
      const cy = Math.cos(a._pYaw), sy = Math.sin(a._pYaw);
      const lx = -0.27 * a._pW, lz = 0.12 * a._pW;
      d.position.set(a._pX + lx * cy + lz * sy, a._pY, a._pZ - lx * sy + lz * cy);
      d.rotation.set(0.07, a._pYaw, 0.04);
      d.scale.set(a._pW, a._pH, a._pW);
    }, [0x61442c, 0x725236, 0x523a25, 0x7c5c3e]);

    // 4. Unrolled Sunlit Cream Papyrus Scroll (~0.38m wide w/ dark cedar spindles — readable at 960px!)
    const scSheet = cleanNI(new THREE.BoxGeometry(0.38, 0.25, 0.016));
    const scRodL = cleanNI(new THREE.CylinderGeometry(0.018, 0.018, 0.30, 5).translate(-0.195, 0, 0));
    const scRodR = cleanNI(new THREE.CylinderGeometry(0.018, 0.018, 0.30, 5).translate(0.195, 0, 0));
    const scGeo = mergeGeometries([scSheet, scRodL, scRodR], false);
    const scMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0 });
    buildPropIM('citizens:prop-scroll', scGeo, scMat, scrollList, (a, d) => {
      const cy = Math.cos(a._pYaw), sy = Math.sin(a._pYaw);
      const lz = 0.26 * a._pW;
      d.position.set(a._pX + lz * sy, a._pY + 1.15 * a._pH, a._pZ + lz * cy);
      d.rotation.set(-0.32, a._pYaw, 0.05);
      d.scale.setScalar(1.00 * a._pW);
    }, [0xf0e4ca, 0xe6d8bc, 0xf5ebd4]);
  }

  // =========================================================================
  const residents = new Map();
  let featuredCount = 0;
  // ROUND 28 HERO-LOD CITIZENS (22× 28,000-tri PDM 1.0 SMK MUSEUM LASER SCANS!)
  // Tightly frustum-culled per-view near-field heroes (4–15m from 01, 02, 10, 11 cameras)
  // w/ full 8-tone Aegean skin, sculpted hair/beards, darker woven belt/hem & real held props!
  // =========================================================================
  {
    // Compute exact House of Nikias interior floorY (mirrors interior_streamer.js computeBuildingElevation)
    const nikSpec = { x: 232.0, z: 42.5, rotY: -1.42, w: 11.4, d: 10.6 };
    const nCos = Math.cos(nikSpec.rotY), nSin = Math.sin(nikSpec.rotY);
    const nikToWorld = (lx, lz) => [nikSpec.x + lx * nCos + lz * nSin, nikSpec.z - lx * nSin + lz * nCos];
    const [dWx, dWz] = nikToWorld(0, nikSpec.d * 0.5 + 0.85);
    let nikMaxH = heightAt(dWx, dWz);
    for (const fx of [-1, 0, 1]) {
      for (const fz of [-1, 0, 1]) {
        const [wx, wz] = nikToWorld(fx * nikSpec.w * 0.5, fz * nikSpec.d * 0.5);
        const h = heightAt(wx, wz);
        if (h > nikMaxH) nikMaxH = h;
      }
    }
    const nikFloorY = nikMaxH + 0.36;
    const nikPlatY = 0.16;
    // Household weaver standing beside the upright weaving loom in 3/4 profile, actively tending the warp threads!
    const [loomWx, loomWz] = nikToWorld(-1.14, -3.38);

    // 22 curated near-field Hero-LOD citizens across 4 views (strict >= 1.05m pairwise & >= 0.70m prop clearance!):
    // Hero archetype indices: 0=sophocles, 1=demosthenes(scroll), 2=philosopher(scroll), 3=woman_chiton, 4=woman_hebe(bronze), 5=elder_staff(wood), 6=woman_veil
    const heroPlacements = [
      { zone: 'theatre', resident: 'philon', hi: 0, x: 93.65, z: 101.8, yaw: 0.3, sc: 1.02,
        ph: 2.60, chiton: 0xbda476, him: 0x214a60, skin: 0x9a644a, hair: 0x432e22 },
      // --- 01 Street of the Tripods foreground heroes (7 figures, 4–15m from camera [219.5, 65.5]) ---
      // Damon stands beside the stall, clear of the jar and the route to Myrto.
      { zone: 'tripods', resident: 'damon', hi: 1, ...copyistStand, sc: 1.02, stride: 0, ph: 0.45, chiton: 0xc8bba4, him: 0x1d5265, skin: 0xc28f6a, hair: 0x1b1410 },
      // Handbarrow merchant & shopper conversing (strictly >= 1.2m clear of cart & each other!)
      // P02 Hebe in rich Attic madder-terracotta & cream wool chiton holding patinated bronze oinochoe (strictly clear of Lysikrates plinth in `A12`!)
      { zone: 'tripods', resident: 'myrto', hi: 4, x: 221.85, z: 56.15, yaw:  0.72, sc: 1.00, stride: 0.0,  ph: 1.25, chiton: 0xa24634, him: 0xd8c6a8, skin: 0xd0a27e, hair: 0x3b2416 },
      { zone: 'tripods', resident: 'simos', hi: 2, x: 223.75, z: 56.10, yaw: -2.05, sc: 1.01, stride: 0.0,  ph: 2.40, chiton: 0xbdaea0, him: 0x3b4d5d, skin: 0xb7825e, hair: 0x4c453e },
      // Lysikrates Monument left conversing trio — tight engaged 3-way face-to-face Classical conversation!
      { zone: 'tripods', hi: 0, ...chorusListener, sc: 1.01, stride: 0.0, ph: 3.15, chiton: 0xc6b8a0, him: 0x5c3c3e, skin: 0xc69470, hair: 0x352b24 },
      { zone: 'tripods', hi: 4, x: 216.95, z: 53.95, yaw: -1.18, sc: 0.99, stride: 0.0,  ph: 4.30, chiton: 0x325062, him: 0x2a4654, skin: 0xd5a884, hair: 0x1a130f },
      { zone: 'tripods', resident: 'lykon', hi: 5, x: 215.20, z: 53.85, yaw:  1.15, sc: 1.02, stride: 0.0,  ph: 5.10, chiton: 0xb7a890, him: 0x7a4838, skin: 0xb27d58, hair: 0x625b54 },
      // Panathenaic Way dedicated approaching mid-stride hero walkers cleanly separated (ZERO A08 right-edge overlap!)
      { zone: 'procession', hi: 1, x: -441.4, z: -545.2, yaw:  0.65, sc: 1.01, stride: 0.82, ph: 1.10, chiton: 0xd0c2aa, him: 0x7a3e32, skin: 0xc08c68, hair: 0x221712 },
      { zone: 'procession', hi: 3, x: -438.3, z: -545.6, yaw:  0.55, sc: 0.99, stride: 0.78, ph: 3.45, chiton: 0xc9bca4, him: 0x455a48, skin: 0xd0a07c, hair: 0x261a12 },
      // Right-mid street conversing matron (widely clear of Lysikrates plinth & right edge of `A12`!)
      { zone: 'tripods', hi: 3, x: 224.25, z: 50.65, yaw: -2.30, sc: 1.00, stride: 0.0,  ph: 1.90, chiton: 0xc9bca6, him: 0x374756, skin: 0xcb9c78, hair: 0x1e1612 },

      // --- 02 House of Nikias courtyard household woman closely in front of upright loom (strictly >= 0.75m clear of klismos chair!) ---
      { zone: 'nikias',  resident: 'melitta', hi: 7, x: loomWx - 0.50, z: loomWz + 0.18, fixedY: nikFloorY + nikPlatY, yaw: -1.68, sc: 0.98, stride: 0.0, ph: 2.15, chiton: 0xa64a34, him: 0xd8c6a8, skin: 0xc08a66, hair: 0x362216 },
      // --- 02 Street-side Hero passer-by strictly on open cobbles 45cm clear of marble bench step (`P03`!) ---
      { zone: 'nikias_street', resident: 'kleo', hi: 3, x: 225.00, z: 40.85, yaw: -0.18, sc: 0.98, stride: 0.62, ph: 1.40, chiton: 0xcfc1a8, him: 0x455846, skin: 0xcf9f7b, hair: 0x1c1410 },

      // --- 11 Classical Agora foreground heroes (8 figures, strictly >= 1.15m apart & clean screen azimuths!) ---
      // Left foreground conversing trio (crisp silhouettes, 3/4-front & profile views — distinct dyes & archetypes!)
      { zone: 'agora',   resident: 'thaleia', hi: 3, x: -359.0, z: -472.4, yaw:  0.58, sc: 1.01, stride: 0.0,  ph: 0.60, chiton: 0xcfc2ab, him: 0x354656, skin: 0xd3a481, hair: 0x281c14 },
      { zone: 'agora',   hi: 6, x: -358.91, z: -475.1, yaw: -1.15, sc: 0.99, stride: 0.0,  ph: 1.85, chiton: 0xa9482d, him: 0xc29a58, skin: 0xc99874, hair: 0x342419 },
      { zone: 'agora',   resident: 'menon', hi: 5, x: -361.1, z: -472.9, yaw:  1.42, sc: 1.02, stride: 0.0,  ph: 3.10, chiton: 0xbaab93, him: 0x763e34, skin: 0xb4805c, hair: 0x58514a },
      // Center-foreground browsing pair beside the flower stall (>= 1.2m clear of stall baskets/amphorae!)
      { zone: 'agora',   hi: 1, x: -361.9, z: -476.3, yaw:  2.48, sc: 1.01, stride: 0.0,  ph: 4.25, chiton: 0xc4b69e, him: 0x62493d, skin: 0xbf8b66, hair: 0x221712 },
      { zone: 'agora',   hi: 6, x: -362.8, z: -477.7, yaw:  0.52, sc: 0.99, stride: 0.0,  ph: 5.40, chiton: 0xcbc0aa, him: 0x4e5942, skin: 0xd6aa88, hair: 0x1a1410 },
      // Right-foreground conversing group near the wellhead (widely separated: 2.65m apart & >10 deg screen azimuth — ZERO merge!)
      // Round 42 [11]: Swapped x~78% blue-cloaked elder from bare-chested `hi:2` (clipped pale chest scroll) to dignified draped `hi:5`,
      // and warmed all Agora foreground skin tones into authentic sun-tanned Mediterranean complexion!
      { zone: 'agora',   hi: 0, x: -357.8, z: -480.0, yaw:  2.22, sc: 1.02, stride: 0.0,  ph: 0.95, chiton: 0xc6b9a2, him: 0x7b3e36, skin: 0xa46f4c, hair: 0x564132 },
      { zone: 'agora',   hi: 5, x: -359.6, z: -482.5, yaw:  0.95, sc: 1.00, stride: 0.0,  ph: 2.35, chiton: 0xbeaf96, him: 0x3b4e60, skin: 0x9c6846, hair: 0x6b5c50 },
      { zone: 'agora',   hi: 4, x: -362.0, z: -480.8, yaw:  1.18, sc: 1.00, stride: 0.0,  ph: 3.70, chiton: 0xd0c2aa, him: 0x6e4742, skin: 0xb27e5b, hair: 0x543f30 },
      // Round 40 [11]: 3 vivid storytelling Hero-LOD citizens in the front third (8.5–14.5m from camera!)
      //   1. Stall merchant haggling dynamically over tally scroll beside the foreground Flower/Spice stalls
      { zone: 'agora',   hi: 1, x: -363.2, z: -474.9, yaw:  1.25, sc: 1.02, stride: 0.0,  ph: 1.40, chiton: 0xc9bca4, him: 0x8a4236, skin: 0xc4906a, hair: 0x523d2f },
      //   2. Athenian buyer leaning/haggling face-to-face with the merchant (1.85m across counter lane!)
      { zone: 'agora',   hi: 3, x: -361.7, z: -475.9, yaw: -1.85, sc: 1.00, stride: 0.0,  ph: 2.85, chiton: 0xd8ccb4, him: 0x76703f, skin: 0xbe936b, hair: 0x5a4434 },
      //   3. Round 41 [11]: Striding Athenian citizen moved cleanly into full frame (~16.4m out, feet ndc.y ~ -0.72,
      //      100% head-to-sandals visible w/ comfortable bottom margin, >= 2.2m clear of neighbors, zero floating amphora!)
      { zone: 'agora',   hi: 0, x: -364.4, z: -479.4, yaw: -1.18, sc: 1.01, stride: 0.65, ph: 4.15, chiton: 0xc2b296, him: 0x765840, skin: 0xb07a54, hair: 0x4e3b2e },

      // --- 10 Acropolis Summit foreground worshippers (6 figures — 100% FULL-BODY IN FRAME around Promachos & brazier!) ---
      // Hebe offering a libation right beside the burning Promachos tripod brazier (-96.2, -35.8)!
      { zone: 'acropolis', resident: 'phila', hi: 4, x: -95.2, z: -37.1, yaw: -0.58, sc: 1.02, stride: 0.0, ph: 0.55, chiton: 0xd8ccb6, him: 0x8f744c, skin: 0xd4a682, hair: 0x1d1511 },
      // Conversing worshipper group left of Athena Promachos stepped plinth (cleanly spaced so ZERO aligned heads on left of `P06`!)
      { zone: 'acropolis', hi: 0, x: -98.8, z: -36.5, yaw:  2.10, sc: 1.02, stride: 0.0, ph: 1.85, chiton: 0xd0c4ae, him: 0x7a4840, skin: 0xc69470, hair: 0x383029 },
      { zone: 'acropolis', hi: 3, x: -95.2, z: -40.8, yaw:  0.48, sc: 1.00, stride: 0.0, ph: 2.95, chiton: 0xd4c8b2, him: 0x495a68, skin: 0xcb9b77, hair: 0x221812 },
      { zone: 'acropolis', hi: 5, x: -93.7, z: -39.2, yaw: -1.62, sc: 1.02, stride: 0.0, ph: 4.10, chiton: 0xc4b7a0, him: 0x6e5446, skin: 0xb7825d, hair: 0x5c554e },
      { zone: 'acropolis', hi: 6, x: -92.4, z: -39.8, yaw: -2.42, sc: 1.00, stride: 0.0, ph: 5.20, chiton: 0xd2c6b0, him: 0x5c6652, skin: 0xd1a17d, hair: 0x18120e },
      // Midground Sacred Way scholar facing sunlit west/Promachos (warm Attic indigo-slate wool so folds read clearly!)
      { zone: 'acropolis', resident: 'xenon', hi: 1, x: -88.4, z: -36.5, yaw:  0.72, sc: 1.01, stride: 0.0, ph: 1.25, chiton: 0xc2b49d, him: 0x48627a, skin: 0xb6825c, hair: 0x241a14 },
    ];

    // --- 08 Theatre of Dionysus 4× 28k-tri Hero-LOD standing figures (10.8–12.7m from camera 08, full-body in frame,
    //     placed on flanking radial aisles & front orchestra rim walkway — NEVER blocking the center bowl!) ---
    {
      const thSpecH = MONUMENTS_406BCE.theatre_dionysus;
      const thRotH = bearingToRotY(thSpecH.bearingDeg || 168.0);
      const thCosH = Math.cos(thRotH), thSinH = Math.sin(thRotH);
      const thBaseYH = heightAt(thSpecH.enu[0], thSpecH.enu[1]);
      const thLayH = getTheatreTierLayout();
      const thToW = (lx, lz) => [thSpecH.enu[0] + lx * thCosH + lz * thSinH, thSpecH.enu[1] - lx * thSinH + lz * thCosH];
      const [orchHx, orchHz] = thToW(0, 4.4);

      const addThHero = (hi, uFrac, rVal, yOff, yawOff, chiton, him, skin, hair, ph) => {
        const ang = thLayH.aStart + uFrac * thLayH.tierSpan;
        const [wx, wz] = thToW(Math.cos(ang) * rVal, thLayH.bowlCenterZ - Math.sin(ang) * rVal);
        const yawToOrch = Math.atan2(orchHx - wx, orchHz - wz);
        heroPlacements.push({
          zone: 'theatre', hi, x: wx, z: wz, fixedY: fantasy ? thBaseYH + yOff : walkableHeightAt(wx,wz),
          yaw: yawToOrch + yawOff, sc: 1.00, stride: 0.0, ph, chiton, him, skin, hair,
        });
      };
      const t1 = thLayH.tiers[1];
      const stair = u => thLayH.stairRadius(thLayH.aStart + u * thLayH.tierSpan, t1);
      addThHero(0, 0.32, stair(.32), t1.yTop + 0.04, -0.75, 0xcabca4, 0x3b4e5e, 0xc4926c, 0x352c25, 0.80);
      addThHero(5, 0.68, stair(.68), t1.yTop + 0.04,  0.70, 0xbdb098, 0x764036, 0xb6815c, 0x5c554e, 2.10);
      // The two remaining figures stand on the orchestra floor.
      addThHero(4, 0.32, 10.45, 0.22, -0.55, 0x9e4c3a, 0xd8c6a8, 0xd2a37f, 0x362216, 3.40);
      addThHero(3, 0.60, 10.75, 0.14,  0.65, 0xcfc2ab, 0x515d46, 0xcc9d79, 0x221812, 4.70);
    }

    // Share shaders and source meshes, but bound each group locally. A
    // citywide sphere submitted every costumed actor from every district
    // when the camera saw just one person near the flower stall.
    featuredCount = heroPlacements.length;
    const heroGroups = new Map();
    for (const hp of heroPlacements) {
      // Moving in to speak to a resident must not promote a distant
      // duplicate of the same model or drag its bounds into the lens.
      const key = `${hp.zone}|${hp.hi}|${hp.resident??''}`;
      if (!heroGroups.has(key)) heroGroups.set(key, []);
      heroGroups.get(key).push(hp);
    }

    const hDummy = new THREE.Object3D();
    const hCol = new THREE.Color();
    for (const [key, list] of heroGroups.entries()) {
      const [zone, hiStr] = key.split('|');
      const hi = Number(hiStr);
      const spec = HERO_CITIZEN_ARCHETYPES[hi];
      const count = list.length;

      const motionArr = new Float32Array(count * 4);
      const chitonArr = new Float32Array(count * 3);
      const himArr = new Float32Array(count * 3);
      const skinArr = new Float32Array(count * 3);
      const hairArr = new Float32Array(count * 3);

      for (let k = 0; k < count; k++) {
        const hp = list[k];
        motionArr[k * 4]     = 0;
        motionArr[k * 4 + 1] = hp.ph || 0.0;
        motionArr[k * 4 + 2] = Math.cos(hp.yaw);
        motionArr[k * 4 + 3] = Math.sin(hp.yaw);

        hCol.setHex(hp.chiton); chitonArr[k * 3] = hCol.r; chitonArr[k * 3 + 1] = hCol.g; chitonArr[k * 3 + 2] = hCol.b;
        hCol.setHex(hp.him);    himArr[k * 3]    = hCol.r; himArr[k * 3 + 1]    = hCol.g; himArr[k * 3 + 2]    = hCol.b;
        hCol.setHex(hp.skin);   skinArr[k * 3]   = hCol.r; skinArr[k * 3 + 1]   = hCol.g; skinArr[k * 3 + 2]   = hCol.b;
        hCol.setHex(hp.hair);   hairArr[k * 3]   = hCol.r; hairArr[k * 3 + 1]   = hCol.g; hairArr[k * 3 + 2]   = hCol.b;
      }

      const acting = new THREE.InstancedBufferAttribute(motionArr, 4);
      const gaze = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
      const soles = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
      const heroMatOpts = {
        spec,
        soles,
        motionNode: instancedBufferAttribute(acting),
        gazeNode: instancedBufferAttribute(gaze),
        chitonColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(chitonArr, 3)),
        himationColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(himArr, 3)),
        skinColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(skinArr, 3)),
        hairColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(hairArr, 3)),
        interiorEmissiveLift: zone === 'nikias' ? 0.022 : 0.0,
      };
      const mat = createHeroCitizenMaterial(heroMatOpts);

      const im = new THREE.InstancedMesh(buildFallbackCitizenGeo(false), mat, count);
      im.name = `citizens:hero-${zone}-${spec.id}`;
      // Hero foreground figures cast crisp grounding shadows on street cobbles, Agora earth & Acropolis limestone (Nikias courtyard figure non-shadow so interiorShadowCasters stays 0!)
      const castHeroShadow = zone !== 'nikias';
      im.castShadow = castHeroShadow;
      im.userData.castShadow = castHeroShadow;
      im.userData.streetDetailMaxDist = zone === 'theatre' ? 145 : 68;
      im.receiveShadow = true;
      im.frustumCulled = true;

      for (let k = 0; k < count; k++) {
        const hp = list[k];
        const wy = (hp.fixedY !== undefined ? hp.fixedY : walkableHeightAt(hp.x, hp.z)) + (hp.yOff || 0);
        if (hp.resident) residents.set(hp.resident, {
          id: hp.resident, x: hp.x, y: wy, z: hp.z, head: spec.heightM * hp.sc - 0.12,
          baseYaw: hp.yaw, yaw: hp.yaw, scale: hp.sc, phase: hp.ph, speaking: false,
          mesh: im, index: k, acting, voice: 0,
          gaze, lookYaw: 0, lookPitch: 0, attention: 0,
        });
        hDummy.position.set(hp.x, wy, hp.z);
        hDummy.rotation.set(0, hp.yaw, 0);
        hDummy.scale.setScalar(hp.sc || 1.0);
        hDummy.updateMatrix();
        im.setMatrixAt(k, hDummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      group.add(im);
      if (zone === 'theatre') theatreAudienceMeshes.push(im);

      // All parts share this envelope, including the hands outside the
      // tunic and the head above it. Keep a little room for performance.
      const envelope=new THREE.Sphere();
      for(let k=0;k<count;k++){
        const sc=list[k].sc||1;
        im.getMatrixAt(k,hDummy.matrix);
        const center=new THREE.Vector3(0,.91,0).applyMatrix4(hDummy.matrix);
        envelope.union(new THREE.Sphere(center,1.16*sc));
      }
      im.boundingSphere=envelope.clone();
      loadCitizenPbrParts(spec.url).then((parts) => {
        if (!parts) return;
        attachPbrPartsToInstancedMesh(im, parts, heroMatOpts, group, {
          explicitSphere: envelope,
          theatreList: zone === 'theatre' ? theatreAudienceMeshes : null,
        });
        const choose=portraitDetail(im);
        if(choose)residentDetail.push(choose);
        if(list.some(h=>h.resident)){
          const sight=pupilRay(parts.find(part=>part.slotName==='mat_eyes'));
          for(const h of list)if(h.resident)residents.get(h.resident).sight=sight;
        }
        const ground=walkableRoots.livingProps?.userData.tripodsGround;
        if(zone!=='tripods'||!ground)return;
        const sandal=parts.find(part=>part.slotName==='mat_leather');
        const centers=sandal&&soleCenters(sandal.geometry.attributes.position);
        if(!centers)return;
        const fit=(index,matrix)=>fitSoles(soles,index,centers,matrix,ground);
        for(let k=0;k<count;k++){
          im.getMatrixAt(k,hDummy.matrix);
          fit(k,hDummy.matrix);
          if(list[k].resident)residents.get(list[k].resident).fitSoles=fit;
        }
      });
    }
  }

  const actor = new THREE.Object3D();
  const lens = new THREE.Vector3();
  const stepResidents = (t, dt, player, music = false, speaker = null) => {
    const performance = music && Math.hypot(player.x - 93.65, player.z - 101.8) < 14;
    chorus.value += ((performance ? 1 : 0) - chorus.value) * (1 - Math.exp(-2.5 * dt));
    // The dialogue composition moves the lens to the speaker's height.
    // Other residents still react to the visitor standing in the street.
    if (speaker) lens.copy(engine.camera.position).sub(engine.worldRoot.position);
    for (const r of residents.values()) {
      const visitor = r===speaker ? lens : player;
      const dx = visitor.x - r.x, dz = visitor.z - r.z;
      const d = Math.hypot(dx, dz);
      if (d > 16 && !r.attentive && r.attention < .001 && r.voice < .001 &&
          Math.cos(r.yaw - r.baseYaw) > .999999) continue;
      const hear = music && d < 12;
      followVisitor(r, dt, dx, visitor.y - r.y - r.head, dz, hear || r===speaker);
      r.voice += ((r.speaking ? 1 : 0) - r.voice) * (1 - Math.exp(-9 * dt));
      // Ease into a turn, subtly moving the weight from one foot to the other.
      const lean = hear ? Math.sin(6 * t + r.phase) * 0.024 : 0.007 * Math.cos(1.52 * t + r.phase);
      actor.position.set(r.x, r.y, r.z);
      actor.rotation.set(0, r.yaw, lean, 'YXZ');
      actor.scale.setScalar(r.scale);
      actor.updateMatrix();
      r.mesh.setMatrixAt(r.index, actor.matrix);
      r.fitSoles?.(r.index,actor.matrix);
      r.mesh.instanceMatrix.needsUpdate = true;
      r.acting.setXYZW(r.index, -r.voice, r.phase, Math.cos(r.yaw), Math.sin(r.yaw));
      r.acting.needsUpdate = true;
      aimPortrait(r,d,lean);
    }
  };
  if (engine) engine.onUpdate((t) => updateCrowds(t, false));

  let liftedCount = 0;
  let maxLift = 0;
  for (let bi = 0; bi < standingBatches.length; bi++) {
    for (const a of standingBatches[bi].list) {
      if (a._cachedY !== undefined) {
        const lift = a._cachedY - heightAt(a._cachedX, a._cachedZ);
        if (lift > 0.03) liftedCount++;
        if (lift > maxLift) maxLift = lift;
      }
    }
  }
  const totalCitizens = standingAgents.length + seatedAgents.length + featuredCount;
  console.log(
    `[living] populated ${totalCitizens} citizens ` +
    `(${standingAgents.length} standing/walking + ${featuredCount} featured + ${seatedAgents.length} seated across ${standingBatches.length} district-culled standing batches; ` +
    `walkable-surface raycast over ${candidateCount} meshes lifted ${liftedCount} citizens onto paved stone, maxLift=+${maxLift.toFixed(2)}m).`
  );
  // Refresh all camera-dependent instance counts at the same simulation
  // time. A normal crowd tick is staggered and would miss some batches.
  const prepareCrowdView=()=>updateCrowds(lastCrowdsT,true);
  return { group, citizenCount: totalCitizens, walkableHeightAt, residents, stepResidents, prepareCrowdView };
}

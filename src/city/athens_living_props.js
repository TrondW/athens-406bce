import {patient,whole} from '../core/in-steps.js';
import {at as addressOf} from '../core/address.js';
import {houseDoves} from './grand-goods.js';
import {aspis,coarse,fitted,pilos,spearhead} from '../sculpt/wares.js';
import {standable} from '../world/ground.js';
import {reservedBy} from '../data/reserved-ground.js';
import {carryRole} from '../core/roles.js';
import {declareRole} from '../core/roles.js';
import {grows,hangFruit} from '../plants/year.js';
import {declareFinish,IRON} from '../materials/finish.js';
import {altarSeatY,courtKerbs,courtOval,courtRim,festivalAltar,festivalJars,festivalPaths,festivalSeats} from '../arch/dionysos-stone.js';
import {middle,species} from '../plants/species.js';
import {festivalBasket,festivalStalls,festivalStand,festivalStores} from '../arch/festival-stalls.js';
import {timberBoard} from '../streaming/timber-fittings.js';
import {markerStone,publicStones} from '../arch/summit-dedications.js';
import {stoneHerms,hermShaft,hermGarland,hermLeaves} from '../arch/stone-herm.js';
import {herms as wayHerms} from '../data/herms.js';
import {tavernTable} from '../arch/tavern-table.js';
import {tavernGrapes} from '../arch/tavern-grapes.js';
import {festivalArbors,grapeTrellis} from '../arch/grape-trellis.js';
import {arborFruit,courtSurface,festivalCoals,festivalOfferings,festivalTripod,jarContacts,prizeStands,ringBed,firedClay} from '../arch/dionysos-court.js';
import {vendorFrame,vendorShade,addVendorStocks,vendorObstacles} from '../living/street-vendors.js';
import {fitStreetCounter} from './curbside-stalls.js';
import {wearAgora,wearTripods} from './agora-footfall.js';
import {approachTexture,showApproaches} from './house-approaches.js';
import {workshopApron} from './melite-apron.js';
import {addStreetSlip} from './street-slip.js';
import {chamferBox} from '../arch/geom.js';
import {fitCourtJars,fitStreetJars,storagePithos,transportAmphora} from './street-jars.js';
import {tripodsAnimals} from '../living/tripods-animals.js';
import {marketDelivery,shopfronts,streetPose,handbarrow,tripodsCarts} from '../living/market-stock.js';
import {dryingYard,streetPennants} from '../living/drying-yard.js';
import {festivalWind} from '../living/festival-wind.js';
import {floristShade,floristShelves,flowerContainer,floristBasket,floorBasket,tiedSack,brokenReeds,clayFragment} from './flower-dressing.js';
import {flowerDisplay,flowerVessels,agoraUrnSprays} from '../living/garland-stall.js';
import {twelveGodsBasin} from '../arch/twelve-gods.js';
import {addForecourtAltars,forecourtIncense} from './forecourt-altars.js';
import {fountainHouses,mintCrossingHerm,kollytosHerm,northTripodsHerm,southTripodsHerm,agoraSeats,southernSeats,theatreSeats,civicSeats,civicBasins,washingBasins,publicWells} from './civic-fixtures.js';
import {noticeUV,publicNotices} from './civic-notices.js';
import {publicSpring} from '../arch/public-spring.js';
import {addPublicWells,turnedBasin,springMouths,springSpouts,springFlow} from './civic-water.js';
import {basketFill,harvest,marketLamp,onCounter,marketBalance,marketBread,produceBasket,foldedBolt} from './market-wares.js';
import {marketPitches,stallBearings,stallDyes,separateAwnings,marketAnimals,wayMarkers,agoraCounters,produceDisplays,stripedStalls,stripedCounter,potteryTables,sideTables} from './market-pitches.js';
import {merchantFrame,merchantRoof,rigStalls,stripedStand,districtStand,marketTable,dyerStand,dyerStock,produceBench,produceBaskets,potteryBench,boothScreen,wattleMaterial,changersTable,skyphos,handledAmphora,jarTone,potteryStock,potteryAmphorae,cupPositions} from './market-frames.js';
import {buildPottersYard} from './kerameikos-yard.js';
import {registerDistantGeometry} from '../core/gl-batches.js';
import {dipylonSpring} from './dipylon-spring.js';
import {sacredPottery} from './sacred-way.js';
import {addWorkshopTables} from './melite-frontages.js';
import {meliteStreet,workshopStore} from './marble-workers.js';
import {airingYard,breadStand,kydathenaionTextiles} from './kydathenaion.js';
import {southernShoulders} from '../world/southern-shoulders.js';
import {dyersRugs,agoraCrossings,festoonBatches,agoraSurface,civicBench,fitAgoraJars,parkedCarts,parkedPose,roadsideSeats,supplyCargo,garlandPost,garlandCloth} from './procession-dressing.js';
import {roadsideMarkers,plotGeometry,roadsideAltars,touchesBurialPlot,kerameikosFurnishings} from './kerameikos-plots.js';
import {mountHermHeads} from '../streaming/doorway-herm.js';
import {setSmith} from '../world/small-places.js';
import {summitSeats} from '../world/summit-votives.js';
import {buildMasons,buildTheatreMasons} from '../world/summit-masons.js';
import {summitStores,storeLayout} from '../world/summit-stores.js';
import {storageJars,paintedPithos,earthenware,shelfVase,coveredPot} from './storage-jars.js';
import {peripatosOfferings} from './peripatos-offerings.js';
import {addStreetHearths} from './bread-oven.js';
import {roadsideSupplies} from './street-supplies.js';
import {gateYard,gateShelter} from './gate-shelter.js';
import {greekTable} from '../world/greek-table.js';
import {kitMaterial} from '../world/sanctuary-surface.js';
import {treeIn} from '../world/tree-room.js';
import {onPlannedGround,publicPlaces} from './public-places.js';
import {barrowPose,barrowCargo,parkingSurface,barrowHandle,processionCart,gateCarts,rubbedIron} from './barrow.js';
// Living City Infrastructure & Street Furniture for Summer 406 BCE Athens:
//   - Plethousa Agora ("Full Market"): 72 Classical wicker & dyed-linen market stalls (skenai)
//     with catenary-sagging draped woven canopies, produce crates, woven baskets, hanging textiles,
//     money-changers' tables (trapezai), & sculpted Attic terracotta amphorae
//   - Gate Stables, Water Troughs & Spoked Two-Wheeled Carts inside Athens' major gates
//   - Acropolis Votive Statues, Inscribed Decree Stelai, Sacrificial Braziers, & Street-Corner Herms
import * as THREE from 'three/webgpu';
import { fantasy } from '../data/period.js';
import { earlierHeroesPlan } from '../arch/eponymous-heroes.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  color, vec2, vec3, vec4, float, uv, attribute, positionLocal, positionGeometry, positionWorld, normalWorldGeometry, cameraPosition, cameraViewMatrix, transformNormalByViewMatrix, time,
  instancedBufferAttribute, mix, smoothstep, clamp, abs, fract, floor, exp, sin, cos, pow, dot, normalize, length, step, min,
  bumpMap, mx_noise_float, mx_fractal_noise_float, texture,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import {
  createBasinWaterMaterial,
  createFountainJetMaterial,
  createFountainSplashDiscMaterial,
  createCalmTroughWaterMaterial,
  createWetStoneBasinMaterial,
  buildParabolicWaterJetGeometry,
  buildSplashCrownGeometry,
} from '../core/webgpu_water.js';
import { marbleMaterial, beatenEarthFloorMaterial } from '../materials/marble.js';
import { koileCargo } from './koile-load.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { getPbrSet } from '../materials/pbr_textures.js';
import { heightAt, normalAt } from '../world/athens_heightfield.js';
import { buildVineyard, grapeLeafMap } from './vineyard.js';
import {altarPictures} from '../world/base-reliefs.js';
import { tripodsGround,tripodSites } from './athens_roads.js';
import {addChoregicSprays} from './choregic-sprays.js';
import { slopeWalks } from './peripatos-route.js';
import { waitForFloraModels } from '../world/athens_flora.js';
import { THEMISTOCLEAN_WALL_RING, HISTORIC_GATES, roadTrace, roadWidthAt, distToPolylineWithTangent, ANCIENT_ROADS, ANCIENT_STREAMS } from './athens_master_plan.js';
import {cityPlan} from './city-plan.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';
import {fire,fireMaterial} from '../materials/fire-kit.js';

// Shared async Poly Haven 3D Prop GLB loader & exported readiness barrier for athens_main.js
const _propGltfLoader = patient(new GLTFLoader());
const _propModelPromises = [];

export function waitForPropModels() {
  return Promise.all([..._propModelPromises, waitForFloraModels()]);
}

// Paved aprons & South Slope / Sanctuary walkways whose surface sits above raw heightAt(x, z),
// ensuring ZERO street props (pithoi, benches, stalls, carts, planters, altars, herms) sink into paving!
const _PROP_PAVED_APRONS = [
  // Agora perimeter walkways (athens_roads.js +0.21m)
  { pts: [[-396, -502], [-402, -450], [-408, -402], [-408, -354], [-402, -318]], hw: 5.0, lift: 0.21 },
  { pts: [[-396, -312], [-348, -301], [-295, -295], [-254, -292]], hw: 4.5, lift: 0 },
  { pts: [[-356, -528], [-318, -520], [-286, -494]], hw: 4.2, lift: 0.21 },
  // V6 Sanctuary of Dionysus processional flagstone terrace (athens_roads.js +0.21m)
  { pts: [[68, 178], [108, 174], [148, 170], [186, 166]], hw: 6.0, lift: 0.21 },
  { pts: [[118, 152], [118, 188], [118, 212]], hw: 4.5, lift: 0.21 },
  // V9 Dipylon & Sacred Gate outer flagstone aprons (athens_roads.js +0.21m)
  { pts: [[-708, -792], [-680, -760], [-652, -732]], hw: 8.2, lift: 0.21 },
  { pts: [[-768, -724], [-740, -695], [-710, -668]], hw: 7.0, lift: 0.21 },
  { pts: [[-755, -710], [-718, -746], [-692, -774]], hw: 4.8, lift: 0.21 },
  // Use the same bends as the upper promenade and its descending stairs.
  ...slopeWalks.map(({pts,width,upper})=>({pts,hw:width*.5+.2,lift:upper ? .096 : .058})),
  // Sanctuary of Dionysus seamless paths A/B/C (athens_living_props.js +0.085m)
  ...festivalPaths.map(({pts,width})=>({pts,hw:width*.5+.2,lift:.085})),
];

/**
 * Exact paved-surface-aware ground elevation for living props.
 * Prevents props on cobblestone avenues, Agora/Dipylon/Peripatos paving, or the Sanctuary of Dionysus
 * limestone court from sinking 10-24cm beneath the paving surface!
 */
function propSurfaceY(x, z, extraOffset = 0) {
  let lift = 0;
  // 1. Check paved ancient roads (aligned w/ athens_roads.js street_of_tripods [218,62] & +0.16m fallback)
  for (let i = 0; i < ANCIENT_ROADS.length; i++) {
    const rd = ANCIENT_ROADS[i];
    const pts = roadTrace(rd);
    const hw = roadWidthAt(rd,x,z) * 0.5 + 0.25;
    if (distToPolylineWithTangent(x, z, pts).dist < hw) {
      lift = Math.max(lift, 0.16);
      break;
    }
  }
  // 2. Check paved civic/sanctuary aprons & Peripatos terraces
  if (lift < 0.22) {
    for (let i = 0; i < _PROP_PAVED_APRONS.length; i++) {
      const a = _PROP_PAVED_APRONS[i];
      if (a.lift <= lift) continue;
      if (distToPolylineWithTangent(x, z, a.pts).dist < a.hw) {
        lift = a.lift;
      }
    }
  }
  // 3. Check seamless Sanctuary of Dionysus oval limestone court (cx=99, cz=136, rx=14.5, rz=11.7 -> +0.085m)
  if (lift < 0.085) {
    const dx = (x - 99) / 14.5;
    const dz = (z - 136) / 11.7;
    if (dx * dx + dz * dz <= 1.0) lift = 0.085;
  }
  // 4. The flags before the Stoa of Zeus belong to the fantasy scene only
  if (fantasy && lift < 0.025 && x >= -392 && x <= -380 && z >= -515 && z <= -459) {
    lift = 0.025;
  }
  return heightAt(x, z) + lift + extraOffset;
}

/**
 * Round 54: Partition heavy citywide prop InstancedMeshes (totalTris >= 35,000) into a 3×3 spatial grid
 * with tight boundingSpheres, frustumCulled = true, and userData.streetDetailMaxDist = 155.
 * Preserves per-instance colors, transforms, shadow flags, and optional `animalBatches` references.
 */
function partitionPropInstancedMesh(parent, im, {
  gridN = 3,
  minTotalTris = 12000,
  streetDetailMaxDist = 135,
  instancesRef = null,
  batchCollector = null,
} = {}) {
  if (!im || !im.isInstancedMesh || !im.geometry || im.count <= 0) return [im].filter(Boolean);
  const name = im.name || '';
  if (name === 'athens-living:soaring-mediterranean-birds' || name === 'athens-living:golden-sunlit-dust-motes') {
    return [im];
  }
  const geo = im.geometry;
  for (const attr of Object.values(geo.attributes)) {
    if (attr && attr.isInstancedBufferAttribute) return [im];
  }
  const geoTris = geo.index ? geo.index.count / 3 : (geo.attributes.position ? geo.attributes.position.count / 3 : 0);
  const totalTris = geoTris * im.count;

  const attachSingle = () => {
    im.computeBoundingSphere();
    im.frustumCulled = true;
    if (im.boundingSphere && im.boundingSphere.radius < 120) {
      im.userData.streetDetailMaxDist = streetDetailMaxDist;
    }
    if (!im.parent && parent) parent.add(im);
    if (instancesRef && batchCollector) batchCollector.push({ im, instances: instancesRef });
    return [im];
  };

  if (totalTris < minTotalTris || im.count < 6) return attachSingle();

  const srcArr = im.instanceMatrix.array;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < im.count; i++) {
    const px = srcArr[i * 16 + 12];
    const pz = srcArr[i * 16 + 14];
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (pz < minZ) minZ = pz;
    if (pz > maxZ) maxZ = pz;
  }
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  if (!Number.isFinite(spanX) || Math.max(spanX, spanZ) < 60.0) {
    im.computeBoundingSphere();
    im.frustumCulled = true;
    im.userData.streetDetailMaxDist = streetDetailMaxDist;
    if (!im.parent && parent) parent.add(im);
    if (instancesRef && batchCollector) batchCollector.push({ im, instances: instancesRef });
    return [im];
  }

  const buckets = Array.from({ length: gridN * gridN }, () => []);
  const invX = spanX > 1e-4 ? gridN / spanX : 0;
  const invZ = spanZ > 1e-4 ? gridN / spanZ : 0;
  for (let i = 0; i < im.count; i++) {
    const px = srcArr[i * 16 + 12];
    const pz = srcArr[i * 16 + 14];
    const cx = Math.min(gridN - 1, Math.max(0, Math.floor((px - minX) * invX)));
    const cz = Math.min(gridN - 1, Math.max(0, Math.floor((pz - minZ) * invZ)));
    buckets[cz * gridN + cx].push(i);
  }
  let nonEmpty = 0;
  for (let b = 0; b < buckets.length; b++) if (buckets[b].length > 0) nonEmpty++;
  if (nonEmpty <= 1) {
    im.computeBoundingSphere();
    im.frustumCulled = true;
    im.userData.streetDetailMaxDist = streetDetailMaxDist;
    if (!im.parent && parent) parent.add(im);
    if (instancesRef && batchCollector) batchCollector.push({ im, instances: instancesRef });
    return [im];
  }

  const targetParent = im.parent || parent;
  if (im.parent) im.parent.remove(im);

  const hasColor = Boolean(im.instanceColor);
  const srcColArr = hasColor ? im.instanceColor.array : null;
  const tmpCol = new THREE.Color();
  const out = [];

  for (let cz = 0; cz < gridN; cz++) {
    for (let cx = 0; cx < gridN; cx++) {
      const idxs = buckets[cz * gridN + cx];
      if (idxs.length === 0) continue;
      const subIM = new THREE.InstancedMesh(geo, im.material, idxs.length);
      subIM.name = `${name}:c${cx}_${cz}`;
      carryRole(im, subIM);
      subIM.position.copy(im.position);
      subIM.rotation.copy(im.rotation);
      subIM.scale.copy(im.scale);
      subIM.castShadow = im.castShadow;
      if (!im.castShadow) subIM.userData.castShadow = false;
      if (im.userData.staticPlacements) subIM.userData.staticPlacements = true;
      subIM.receiveShadow = im.receiveShadow;
      subIM.userData.streetDetailMaxDist = streetDetailMaxDist;

      const dstArr = subIM.instanceMatrix.array;
      for (let k = 0; k < idxs.length; k++) {
        const srcIdx = idxs[k];
        const s16 = srcIdx * 16;
        const d16 = k * 16;
        for (let m = 0; m < 16; m++) dstArr[d16 + m] = srcArr[s16 + m];
        if (hasColor) {
          tmpCol.setRGB(srcColArr[srcIdx * 3], srcColArr[srcIdx * 3 + 1], srcColArr[srcIdx * 3 + 2]);
          subIM.setColorAt(k, tmpCol);
        }
      }
      subIM.instanceMatrix.needsUpdate = true;
      if (subIM.instanceColor) subIM.instanceColor.needsUpdate = true;
      subIM.computeBoundingSphere();
      subIM.frustumCulled = true;
      if (targetParent) targetParent.add(subIM);
      if (instancesRef && batchCollector) {
        batchCollector.push({ im: subIM, instances: idxs.map((idx) => instancesRef[idx]) });
      }
      out.push(subIM);
    }
  }
  return out;
}

// Tables, crates, pots: small solid street furniture, unless told otherwise.
const FURNITURE={shadow:'street',cull:'furniture'};
function propInstances(name,instances,geo,mat,castShadow=false,role=FURNITURE) {
  const im = new THREE.InstancedMesh(geo, mat, instances.length);
  im.name = name;
  declareRole(im,role);
  im.castShadow = castShadow;
  im.userData.castShadow = castShadow;
  im.receiveShadow = true;
  const d = new THREE.Object3D();
  for (let i = 0; i < instances.length; i++) {
    const it = instances[i];
    d.position.set(it.x, it.y, it.z);
    if(it.quaternion)d.quaternion.copy(it.quaternion);
    else d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    const sx = it.sx ?? it.sc ?? 1;
    const sy = it.sy ?? it.sc ?? 1;
    const sz = it.sz ?? it.sc ?? 1;
    d.scale.set(sx, sy, sz);
    d.updateMatrix();
    im.setMatrixAt(i, d.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  return im;
}

function spawnPolyHavenProp(parent, url, name, instances, { castShadow = false, tint = 0xffffff, roughness = 0.80, overrideMaterial = null, alphaTest = 0, doubleSide = false, role = FURNITURE } = {}) {
  if (!instances || instances.length === 0) return;
  const p = new Promise((resolve) => {
    _propGltfLoader.load(
      url,
      (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const meshes = [];
        gltf.scene.traverse((o) => {
          if (o.isMesh && o.geometry) meshes.push(o);
        });
        if (!meshes.length) { resolve(null); return; }
        const srcMesh = meshes[0];
        const geo = srcMesh.geometry.clone();
        if (srcMesh.matrixWorld && !srcMesh.matrixWorld.equals(new THREE.Matrix4())) {
          geo.applyMatrix4(srcMesh.matrixWorld);
        }
        if (!geo.attributes.normal) geo.computeVertexNormals();
        const rawMat = Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material;
        const mat = overrideMaterial || new THREE.MeshStandardNodeMaterial({
          color: tint,
          map: rawMat?.map || null,
          normalMap: rawMat?.normalMap || null,
          roughnessMap: rawMat?.roughnessMap || null,
          roughness,
          metalness: rawMat?.metalness ?? 0.0,
          alphaTest: alphaTest || rawMat?.alphaTest || 0,
          side: doubleSide ? THREE.DoubleSide : (rawMat?.side ?? THREE.FrontSide),
        });
        if (!overrideMaterial) mat.name = `${name}-mat`;
        const im=propInstances(name,instances,geo,mat,castShadow,role);
        const cells = partitionPropInstancedMesh(parent, im, { gridN: 3, minTotalTris: 12000, streetDetailMaxDist: 135 });
        console.log(`[props] instanced Poly Haven 3D ${name}: ${instances.length} instances (${cells.length} cell${cells.length > 1 ? 's' : ''})`);
        resolve(cells[0] || im);
      },
      undefined,
      () => resolve(null),
    );
  });
  _propModelPromises.push(p);
}

function nonIdx(g) {
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const out = g.index ? g.toNonIndexed() : g;
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  return out;
}

function boxG(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return nonIdx(g);
}

function quadG(p0, p1, p2, p3, uv0, uv1, uv2, uv3) {
  const positions = new Float32Array([
    p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
    p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2],
  ]);
  const uvs = new Float32Array([
    uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1],
    uv0[0], uv0[1], uv2[0], uv2[1], uv3[0], uv3[1],
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

/**
 * Build a subdivided gently sagging draped canvas canopy geometry (10x8 catenary grid + scalloped front & side valances).
 * Anchored cleanly to the 4 stall poles at (-2.3, 2.86, -1.6), (+2.3, 2.86, -1.6), (-2.3, 2.42, +1.6), (+2.3, 2.42, +1.6).
 */
function buildDrapedCanopyGeo(W = 5.2, D = 3.9, hBack = 2.94, hFront = 2.46) {
  const nx = 10, nz = 8;
  const parts = [];

  const pt = (u, v) => {
    const x = (u - 0.5) * W;
    const z = (v - 0.5) * D;
    const baseY = hBack + (hFront - hBack) * v;
    // Deep graceful AC Odyssey catenary sag in center + sculpted edge drape along unsupported spans
    const centerSag = 0.42 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    const edgeSag = 0.13 * Math.sin(Math.PI * u) + 0.085 * Math.sin(Math.PI * v);
    // Subtle cross-drape cloth ripple
    const ripple = 0.025 * Math.sin(u * Math.PI * 3.0) * Math.sin(v * Math.PI);
    const y = baseY - centerSag - edgeSag - ripple;
    return [x, y, z];
  };

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const u0 = i / nx, u1 = (i + 1) / nx;
      const v0 = j / nz, v1 = (j + 1) / nz;
      parts.push(quadG(
        pt(u0, v0), pt(u0, v1), pt(u1, v1), pt(u1, v0),
        [u0, v0], [u0, v1], [u1, v1], [u1, v0],
      ));
    }
  }

  // Hanging scalloped front valance (+Z edge, v = 1) + corner linen tassels
  for (let i = 0; i < nx; i++) {
    const u0 = i / nx, u1 = (i + 1) / nx;
    const pA = pt(u0, 1), pB = pt(u1, 1);
    const d0 = 0.32 + 0.07 * Math.sin(u0 * Math.PI * 5.0);
    const d1 = 0.32 + 0.07 * Math.sin(u1 * Math.PI * 5.0);
    parts.push(quadG(
      [pA[0], pA[1] - d0, pA[2] + 0.03],
      [pB[0], pB[1] - d1, pB[2] + 0.03],
      pB, pA,
      [u0, 0.99], [u1, 0.99], [u1, 0.88], [u0, 0.88],
    ));
    // Subtle hanging linen tassels at alternate valance peaks
    if (i % 2 === 0) {
      const mx = (pA[0] + pB[0]) * 0.5;
      const my = (pA[1] - d0 + pB[1] - d1) * 0.5;
      const mz = (pA[2] + pB[2]) * 0.5 + 0.04;
      parts.push(nonIdx(new THREE.ConeGeometry(0.032, 0.14, 5).translate(mx, my - 0.06, mz)));
    }
  }

  // Hanging side valances (-X and +X edges)
  for (const side of [0, 1]) {
    const uEdge = side;
    const outX = side === 0 ? -0.02 : 0.02;
    for (let j = 0; j < nz; j++) {
      const v0 = j / nz, v1 = (j + 1) / nz;
      const pA = pt(uEdge, v0), pB = pt(uEdge, v1);
      const d0 = 0.26 + 0.05 * Math.sin(v0 * Math.PI * 4.0);
      const d1 = 0.26 + 0.05 * Math.sin(v1 * Math.PI * 4.0);
      if (side === 1) {
        parts.push(quadG(
          [pB[0] + outX, pB[1] - d1, pB[2]], [pA[0] + outX, pA[1] - d0, pA[2]], pA, pB,
          [0.99, v1], [0.99, v0], [0.90, v0], [0.90, v1],
        ));
      } else {
        parts.push(quadG(
          [pA[0] + outX, pA[1] - d0, pA[2]], [pB[0] + outX, pB[1] - d1, pB[2]], pB, pA,
          [0.01, v0], [0.01, v1], [0.10, v1], [0.10, v0],
        ));
      }
    }
  }

  return mergeGeometries(parts, false);
}

/**
 * WebGPU TSL Subsurface-Translucent Woven & Bordered Linen Canvas Material for Agora market canopies & hanging textiles.
 * Features backlit Mediterranean sun-glow (dot(-sunDir, viewDir)) + gentle breeze billow + woven linen grid + Greek border stripes.
 * Multiplied automatically by InstancedMesh.instanceColor in Three.js WebGPU!
 */
function createWovenCanvasMaterial({ animateBreeze = true, tiedEdges = false, sssGain = 1.0, baseTint = null } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = animateBreeze ? 'agora-woven-canopy-sss-tsl' : 'agora-hanging-textile-sss-tsl';
  declareFinish(mat,{kind:'cloth'});

  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;

  if (animateBreeze) {
    // Gentle breeze billow in the sagging canopy center, anchored tightly at the 4 pole corners
    const span = sin(u.mul(3.14159)).mul(sin(v.mul(3.14159)));
    // Hold the first strip above the rails while the centre billows.
    const pinMask = tiedEdges ? smoothstep(.16,1,span) : span;
    const billow = sin(time.mul(2.1).add(wp.x.mul(0.35)).add(wp.z.mul(0.35))).mul(pinMask).mul(0.068);
    mat.positionNode = positionLocal.add(vec3(float(0.0), billow, float(0.0)));
  }

  // Crisp woven linen warp/weft fabric grid + natural flax slub
  const warp = sin(u.mul(180.0)).mul(0.5).add(0.5);
  const weft = sin(v.mul(160.0)).mul(0.5).add(0.5);
  const weave = warp.mul(0.5).add(weft.mul(0.5)).sub(0.5).mul(0.085);
  const slub = mx_noise_float(wp.mul(3.2)).mul(0.5).add(0.5);

  // Authentic AC Odyssey multi-stripe gold-trimmed navy/ochre border bands along canopy hems & edges (ac_landmarks_04.jpg!)
  const frontBand1 = smoothstep(0.80, 0.82, v).mul(float(1.0).sub(smoothstep(0.85, 0.87, v)));
  const frontBand2 = smoothstep(0.89, 0.905, v).mul(float(1.0).sub(smoothstep(0.935, 0.95, v)));
  const goldHem = smoothstep(0.955, 0.968, v).mul(float(1.0).sub(smoothstep(0.985, 0.995, v)));
  const sideBand = smoothstep(0.035, 0.055, u).mul(float(1.0).sub(smoothstep(0.08, 0.10, u)))
    .add(smoothstep(0.90, 0.92, u).mul(float(1.0).sub(smoothstep(0.945, 0.965, u))));
  // Subtle alternating geometric Greek key ticks inside main border band
  const keyTick = smoothstep(0.35, 0.65, sin(u.mul(110.0)).mul(0.5).add(0.5));
  const borderMask = clamp(frontBand1.mul(float(0.65).add(keyTick.mul(0.35))).add(sideBand), 0.0, 1.0);
  const goldStripeMask = clamp(frontBand2.add(goldHem), 0.0, 1.0);

  // Thin center translucency mask + natural draped fold shading
  const thinMask = sin(u.mul(3.14159)).mul(sin(v.mul(3.14159)));
  const sagShade = float(0.86).add(thinMask.mul(0.16));

  let col = (baseTint ? color(baseTint) : vec3(1.0, 0.99, 0.96)).mul(sagShade).mul(float(0.92).add(slub.mul(0.14)).add(weave));
  const foldShade = float(0.90).add(sin(u.mul(18.0).add(v.mul(7.0))).mul(0.10));
  col = col.mul(foldShade);
  // Sun-faded mineral-dyed border bands (muted charcoal-woad & dusty ochre-flax — ZERO neon blue/gold!)
  col = mix(col, vec3(0.24, 0.26, 0.29), borderMask.mul(0.45));
  col = mix(col, vec3(0.76, 0.63, 0.42), goldStripeMask.mul(0.62));

  // Subtle matte backlit linen sun-transmission (keeps fabrics dry, sun-bleached & grounded)
  const viewDir = normalize(cameraPosition.sub(wp));
  const sunDir = SKY_UNIFORMS.sunDir;
  const backSun = pow(clamp(dot(sunDir.negate(), viewDir), 0.0, 1.0), float(2.2));
  const sunUp = clamp(sunDir.y.mul(1.8), 0.25, 1.0);
  const sssFactor = float(0.035).add(backSun.mul(0.22)).mul(sunUp).mul(float(sssGain));
  const clothThin = float(0.50).add(thinMask.mul(0.50)).mul(float(1.0).sub(borderMask.mul(0.55)));
  mat.emissiveNode = vec3(0.88, 0.72, 0.48).mul(sssFactor).mul(clothThin).mul(float(0.85).add(slub.mul(0.20)));

  mat.colorNode = col;
  mat.normalNode = bumpMap(slub.mul(0.55).add(weave.mul(6.8)), float(0.78));
  mat.roughnessNode = clamp(float(0.91).add(slub.sub(0.5).mul(0.08)), 0.86, 0.98);
  return mat;
}

/** Animated glowing charcoal forge ember bed TSL material for the Bronze-Smith / Armorer shop! */
function createForgeEmberMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.82,
    metalness: 0.05,
  });
  mat.name = 'athens-forge-charcoal-embers-tsl';
  declareFinish(mat,{kind:'ember'});
  const wp = positionWorld;
  const nCoarse = mx_noise_float(wp.mul(8.5)).mul(0.5).add(0.5);
  const nFine = mx_noise_float(wp.mul(21.0)).mul(0.5).add(0.5);
  const charcoal = nCoarse.mul(0.55).add(nFine.mul(0.45));
  const pulse = sin(time.mul(3.2).add(wp.x.mul(2.4)).add(wp.z.mul(1.7))).mul(0.5).add(0.5);
  // Tight glowing-crack mask over dark ash/charcoal chunks so ACES daylight never washes embers into flat pink.
  // Glow inside recessed noise valleys (matching WebGL 2 gl-finish.js) while bumpMap raises the charcoal lumps.
  const crackMask = float(1.0).sub(smoothstep(0.24, 0.56, charcoal.sub(pulse.mul(0.06))));
  const coreMask = float(1.0).sub(smoothstep(0.14, 0.36, charcoal));
  const ash = smoothstep(0.58, 0.86, nFine);
  mat.colorNode = mix(color(0x161210), color(0x463d37), ash.mul(0.75));
  mat.emissiveNode = mix(color(0xb81f03), color(0xff6b0a), coreMask).mul(crackMask).mul(float(0.72).add(pulse.mul(0.38)));
  mat.normalNode = bumpMap(charcoal, float(0.85));
  return mat;
}

/** Whitewashed gypsum wood notice boards (leukomata) with crisp dark terracotta/ink Greek decree lines! */
function createLeukomataDecreeMaterial() {
  if(!fantasy)return publicNotices();
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.86,
    metalness: 0.0,
  });
  mat.name = 'athens-eponymous-leukomata-tsl';
  declareFinish(mat,{kind:'plain'});
  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;
  const grain = mx_noise_float(wp.mul(10.0)).mul(0.5).add(0.5);
  // Warm wooden border frame around each gypsum tablet
  const inTablet = smoothstep(0.06, 0.09, u).mul(float(1.0).sub(smoothstep(0.91, 0.94, u)))
    .mul(smoothstep(0.06, 0.09, v)).mul(float(1.0).sub(smoothstep(0.91, 0.94, v)));
  const inMargins = smoothstep(0.12, 0.15, u).mul(float(1.0).sub(smoothstep(0.85, 0.88, u)))
    .mul(smoothstep(0.12, 0.15, v)).mul(float(1.0).sub(smoothstep(0.85, 0.88, v)));
  // Crisp horizontal rows of painted Greek letters
  const lineWave = smoothstep(0.58, 0.80, sin(v.mul(115.0)).mul(0.5).add(0.5));
  const wordBreak = smoothstep(0.24, 0.42, mx_noise_float(vec3(u.mul(20.0), v.mul(52.0), wp.z.mul(0.73))).mul(0.5).add(0.5));
  const inkMask = inMargins.mul(lineWave).mul(wordBreak);
  const rubricBand = smoothstep(0.78, 0.83, v).mul(float(1.0).sub(smoothstep(0.85, 0.89, v))).mul(inMargins);

  const woodFrame = color(0x6e4e32).mul(float(0.88).add(grain.mul(0.20)));
  const chalkBase = color(0xefe6d2).mul(float(0.92).add(grain.mul(0.12)));
  const charcoalInk = color(0x2d221c);
  const vermilionInk = color(0x9e3222);
  let tabletCol = mix(chalkBase, charcoalInk, inkMask.mul(0.82));
  tabletCol = mix(tabletCol, vermilionInk, rubricBand.mul(lineWave).mul(0.88));
  const col = mix(woodFrame, tabletCol, inTablet);

  mat.colorNode = col;
  mat.normalNode = bumpMap(grain.mul(0.6).add(inTablet.mul(0.4)), float(0.38));
  return mat;
}

/** Translucent aerated parabolic water jet TSL material for Classical Stone Fountain Houses (Krenai). */
function createFountainWaterJetMaterial() {
  return createFountainJetMaterial();
}

/** Crystal translucent rippling fountain basin water pool TSL material with concentric impact waves & lacy foam. */
function createFountainPoolMaterial() {
  return createBasinWaterMaterial({ mode: 'krene',spoutLocalPoints:springMouths.map(x=>[x,.08]) });
}

/** Calm optical water surface with capillary micro-ripples & Schlick Fresnel for troughs, louteria & clay settling tanks. */
function createCalmWaterMaterial(shallowHex = 0x263b3e, deepHex = 0x152528, rough = 0.24) {
  return createCalmTroughWaterMaterial({
    shallowHex,
    deepHex,
    turbidity: rough >= 0.30 ? 0.82 : 0.0,
  });
}

// Both renderers sample the vineyard's serrated leaves and veins.
// A node-only opacity mask leaves solid rectangles on the GL trellises.
export function createGrapeVineLeafMaterial() {
  return declareFinish(grows(new THREE.MeshStandardNodeMaterial({
    name: 'athens-botanical-grape-leaf-tsl',
    color: middle(species.vine.leaf),
    map: grapeLeafMap(),
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
    alphaTest: 0.35,
  }),'vine'),{kind:'leaf',vine:true});
}

/** Weathered oak stave + dark iron hoop TSL material for Poly Haven Barrel_01.glb. */
function createOakBarrelMaterial() {
  const wood = getPbrSet('rough_wood', 2);
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.84,
    metalness: 0.05,
  });
  mat.name = 'athens-oak-hooped-barrel-tsl';
  declareFinish(mat,{kind:'wood'});

  const ly = positionLocal.y; // Normalized 0..0.96m barrel height
  const u = uv().x;
  const staveGroove = smoothstep(0.10, 0.35, abs(sin(u.mul(44.0))));
  const n = mx_noise_float(positionWorld.mul(6.5)).mul(0.5).add(0.5);

  // 4 crisp horizontal dark hammered-iron barrel hoops
  const band = (h) => float(1.0).sub(smoothstep(0.018, 0.032, abs(ly.sub(h))));
  const hoopMask = clamp(band(0.14).add(band(0.34)).add(band(0.62)).add(band(0.82)), 0.0, 1.0);

  const oakLight = color(0x8c6844);
  const oakDark = color(0x523a24);
  const woodGrain = texture(wood.map, uv().mul(vec2(2.0, 2.0))).rgb;
  const woodLuma = clamp(woodGrain.r.mul(0.30).add(woodGrain.g.mul(0.59)).add(woodGrain.b.mul(0.11)).div(float(0.16)), 0.72, 1.24);
  const woodCol = mix(oakDark, oakLight, clamp(staveGroove.mul(0.72).add(n.mul(0.28)), 0.0, 1.0)).mul(woodLuma);
  const ironCol = color(0x302d2a).mul(float(0.85).add(n.mul(0.30)));

  mat.colorNode = mix(woodCol, ironCol, hoopMask);
  mat.metalnessNode = mix(float(0.02), float(0.72), hoopMask);
  mat.roughnessNode = mix(float(0.86), float(0.46), hoopMask);
  mat.normalNode = bumpMap(staveGroove.mul(0.55).add(hoopMask.mul(0.85)), float(0.65));
  return mat;
}

/** Procedural woven wicker basket TSL shader. */
function createWickerMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.90,
    metalness: 0.0,
  });
  mat.name = 'agora-wicker-basket-tsl';
  declareFinish(mat,{kind:'wood'});

  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;
  const coils = sin(v.mul(68.0)).mul(0.5).add(0.5);
  const ribs = sin(u.mul(44.0).add(v.mul(12.0))).mul(0.5).add(0.5);
  const basketWeave = coils.mul(0.65).add(ribs.mul(0.35));
  const n = mx_noise_float(wp.mul(4.5)).mul(0.5).add(0.5);

  const strawLight = color(0xc9a468);
  const strawDark = color(0x886435);
  mat.colorNode = mix(strawDark, strawLight, clamp(basketWeave.mul(0.75).add(n.mul(0.25)), 0.0, 1.0));
  mat.normalNode = bumpMap(basketWeave, float(0.65));
  return mat;
}

/** Build a sculpted tapered woven wicker basket geometry via LatheGeometry (16-seg watertight Greek kalathos!). */
function buildWickerBasketGeo(radiusScale = 1.0, heightScale = 1.0) {
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.19 * radiusScale, 0.00),
    new THREE.Vector2(0.24 * radiusScale, 0.20 * heightScale),
    new THREE.Vector2(0.30 * radiusScale, 0.44 * heightScale),
    new THREE.Vector2(0.33 * radiusScale, 0.52 * heightScale),
    new THREE.Vector2(0.31 * radiusScale, 0.56 * heightScale),
    new THREE.Vector2(0.27 * radiusScale, 0.54 * heightScale),
    new THREE.Vector2(0.24 * radiusScale, 0.44 * heightScale),
    new THREE.Vector2(0.18 * radiusScale, 0.14 * heightScale),
    new THREE.Vector2(0.00, 0.14 * heightScale),
  ];
  return nonIdx(new THREE.LatheGeometry(pts, 16));
}

/** Build draped hanging textile swags & folded cloth bolts geometry for market stalls. */
function buildHangingTextilesGeo() {
  const parts = [];
  // Two gently curved hanging dyed cloth panels draped over the left side pole bar (x = -2.26)
  for (let p = 0; p < 2; p++) {
    const zc = -0.75 + p * 1.15;
    const w = 0.88, h = 1.15;
    const ny = 4;
    for (let j = 0; j < ny; j++) {
      const v0 = j / ny, v1 = (j + 1) / ny;
      const y0 = 2.46 - v0 * h, y1 = 2.46 - v1 * h;
      const sway0 = Math.sin(v0 * Math.PI) * 0.09;
      const sway1 = Math.sin(v1 * Math.PI) * 0.09;
      parts.push(quadG(
        [-2.26 + sway0, y0, zc - w * 0.5], [-2.26 + sway0, y0, zc + w * 0.5],
        [-2.26 + sway1, y1, zc + w * 0.5], [-2.26 + sway1, y1, zc - w * 0.5],
        [0, v0], [1, v0], [1, v1], [0, v1],
      ));
    }
  }
  // Folded bolts of dyed cloth stacked on the right end of the merchant counter
  parts.push(boxG(0.62, 0.14, 0.46, -1.25, 1.03, 0.42, 0, 0.08));
  parts.push(boxG(0.58, 0.13, 0.44, -1.24, 1.16, 0.42, 0, -0.05));
  parts.push(boxG(0.52, 0.12, 0.40, -1.25, 1.28, 0.43, 0, 0.12));
  return mergeGeometries(parts, false);
}

/** Build 5 specialized Classical Athenian shop archetypes (kykloi) across the Agora (V3, V4), Theatre (V6) & Dipylon (V9):
 *    0 = Attic Pottery Merchant (Kerameus) — 3-tier display shelves + Attic red/black-figure vases, pots & jugs
 *    1 = Textile & Wool Dyer Shop — tall hanging racks + sun-translucent crimson/saffron/indigo cloaks, bolts & woven rugs
 *    2 = Olive Oil, Wine & Produce Vendor — tables, iron-hooped barrels, cheese boxes, wicker produce/bread baskets, brass vessels & scales
 *    3 = Bronze-Smith / Armorer & Cobbler (Simon's Workshop!) — glowing charcoal forge, hoplite shields, Corinthian helmets, spears & stools
 *    4 = Money-Changer (Trapezites) & Scribe Stall — banking table, bronze coin trays, wax tablets, papyrus scrolls & iron-banded strongbox
 */
function buildAgoraMarketStalls(propPools, marketGround, clay) {
  const g = new THREE.Group();
  g.name = 'agora-plethousa-market';


  const ground = (x,z) => (x>-410 && x<-240 && z>-530 && z<-290)||
    Math.hypot(x-sacredPottery.stall.x,z-sacredPottery.stall.z)<4
    ? marketGround(x,z) : propSurfaceY(x,z);

  // ---- ARCHETYPE 0: ATTIC POTTERY MERCHANT (KERAMEUS) ----
  const potteryFrameGeo = mergeGeometries([
    ...merchantFrame(0),
    potteryBench(),
  ], false);

  // ---- ARCHETYPE 1: TEXTILE & WOOL DYER SHOP ----
  const textileFrameGeo=mergeGeometries([...merchantFrame(1),dyerStand()],false);
  const textileDrapePrimaryGeo=dyerStock(false);
  const textileDrapeAccentGeo=dyerStock(true);

  // ---- ARCHETYPE 2: OLIVE OIL, WINE & PRODUCE VENDOR ----
  const produceFrameGeo=mergeGeometries([...merchantFrame(2),produceBench()],false);

  // ---- ARCHETYPE 3: BRONZE-SMITH / ARMORER & COBBLER (SIMON'S WORKSHOP!) ----
  const armorerFrameGeo = mergeGeometries([
    ...merchantFrame(3),
    // Wooden weapon & armor display rack along back-right
    boxG(2.6, 0.12, 0.55, 0.85, 0.12, -1.15),
    boxG(0.12, 1.95, 0.12, -0.35, 1.02, -1.15),
    boxG(0.12, 1.95, 0.12, 2.05, 1.02, -1.15),
    boxG(2.55, 0.10, 0.10, 0.85, 1.85, -1.15),
    boxG(2.55, 0.10, 0.10, 0.85, 1.08, -1.15),
    // Heavy oak anvil stump + tool bench + stacked wooden crates
    nonIdx(new THREE.CylinderGeometry(0.32, 0.36, 0.76, 10).translate(-0.55, 0.38, 0.55)),
    produceBench([[1.15,.48,1.85,.88,.92]]),
    boxG(0.78, 0.52, 0.58, -1.82, 0.26, 1.18, 0, 0.15),
    boxG(0.68, 0.44, 0.50, -1.78, 0.74, 1.16, 0, -0.12),
    // 4 wooden spear shafts leaning in weapon rack (flanking the 2 shields cleanly)
    ...[-0.20, -0.04, 1.76, 1.92].map((sx) =>
      nonIdx(new THREE.CylinderGeometry(0.022, 0.024, 2.35, 6).rotateX(-0.14).translate(sx, 1.16, -1.04)),
    ),
  ], false);

  // Stone charcoal forge hearth (left side of armorer shop)
  const forgeStoneGeo = mergeGeometries([
    boxG(1.22, 0.88, 1.12, -1.48, 0.44, -0.78),
    boxG(1.32, 0.14, 1.22, -1.48, 0.92, -0.78),
    // Stone wind-hood backing
    boxG(1.18, 0.78, 0.24, -1.48, 1.36, -1.24),
  ], false);
  // Glowing charcoal bed inside forge
  const forgeEmberGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.42, 0.46, 0.16, 10).translate(-1.48, 0.98, -0.74)),
    nonIdx(new THREE.DodecahedronGeometry(0.24, 1).scale(1.6, 0.45, 1.4).translate(-1.48, 1.06, -0.74)),
  ], false);
  // Gleaming bronze hoplite shields (aspides), Corinthian helmets, spearheads & anvil!
  const armorerBronzeGeo = mergeGeometries([
    // 2 round convex hoplite shields (aspides) spaced cleanly with daylight gap between bronze rims & spears
    ...[[0.43,'star'], [1.31,'bull']].flatMap(([sx,sign]) => coarse(()=>aspis(0.40,sign),.6).slice(0,3).map(([,g]) =>
      nonIdx(fitted(g).rotateX(-0.18).translate(sx, 1.46, -1.08)))),
    // 2 felt-cap helmets (piloi), the common bronze helmet of these years
    ...[0.68, 1.32].map((hx) => nonIdx(fitted(coarse(()=>pilos(0.125),.6)).translate(hx, 0.935, 0.48))),
    // 4 bronze spearheads atop shafts
    ...[-0.20, -0.04, 1.76, 1.92].map((sx) =>
      nonIdx(fitted(spearhead(0.30)).rotateX(-0.14).translate(sx, 2.25, -1.19)),
    ),
    // Forged bronze anvil atop oak stump
    boxG(0.44, 0.20, 0.22, -0.55, 0.86, 0.55),
    nonIdx(new THREE.ConeGeometry(0.09, 0.24, 6).rotateZ(-Math.PI / 2).translate(-0.24, 0.90, 0.55)),
  ], false);

  // ---- ARCHETYPE 4: MONEY-CHANGER (TRAPEZITES) & SCRIBE STALL ----
  const scribeFrameGeo = mergeGeometries([
    ...merchantFrame(4),
    changersTable(),
  ], false);

  // Bronze coin trays, stacked tetradrachms, balance scale & strongbox iron bands
  const scribeBronzeGeo = mergeGeometries([
    // Two shallow bronze coin counting trays + stacked coin piles
    nonIdx(new THREE.CylinderGeometry(0.24, 0.21, 0.04, 12).translate(-0.62, 0.96, 0.42)),
    nonIdx(new THREE.CylinderGeometry(0.20, 0.18, 0.04, 12).translate(-0.08, 0.96, 0.48)),
    nonIdx(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8).translate(-0.68, 1.01, 0.40)),
    nonIdx(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8).translate(-0.56, 1.00, 0.45)),
    nonIdx(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 8).translate(-0.12, 1.01, 0.46)),
    // Strongbox metal straps & clasp
    boxG(0.05, 0.60, 0.64, -1.46, 0.35, -0.92),
    boxG(0.05, 0.60, 0.64, -0.90, 0.35, -0.92),
    // Brass balance scale on right counter
    nonIdx(new THREE.CylinderGeometry(0.10, 0.13, 0.04, 8).translate(0.95, 0.96, 0.45)),
    nonIdx(new THREE.CylinderGeometry(0.020, 0.026, 0.40, 6).translate(0.95, 1.18, 0.45)),
    boxG(0.44, 0.022, 0.022, 0.95, 1.35, 0.45, 0, 0.20, 0.05),
    nonIdx(new THREE.CylinderGeometry(0.085, 0.055, 0.032, 8).translate(0.75, 1.15, 0.49)),
    nonIdx(new THREE.CylinderGeometry(0.085, 0.055, 0.032, 8).translate(1.15, 1.19, 0.41)),
  ], false);

  // Ivory wax writing tablets (diptychs) & rolled papyrus scrolls!
  const scribeIvoryGeo = mergeGeometries([
    // Open diptych wax writing tablets on banking table
    boxG(0.32, 0.03, 0.42, 0.42, 0.95, 0.36, 0, 0.18),
    boxG(0.32, 0.03, 0.42, 0.72, 0.96, 0.31, 0, 0.18, 0.12),
    // Rolled papyrus scrolls stacked on counter & standing in scroll bucket
    nonIdx(new THREE.CylinderGeometry(0.038, 0.038, 0.44, 8).rotateZ(Math.PI / 2).rotateY(0.25).translate(-1.12, 0.97, 0.38)),
    nonIdx(new THREE.CylinderGeometry(0.036, 0.036, 0.42, 8).rotateZ(Math.PI / 2).rotateY(-0.18).translate(-1.08, 0.97, 0.50)),
    nonIdx(new THREE.CylinderGeometry(0.036, 0.036, 0.42, 8).rotateZ(Math.PI / 2).rotateY(0.10).translate(-1.10, 1.03, 0.44)),
    // Upright scrolls on rear cabinet
    ...[0.42, 0.54, 0.66, 0.98, 1.12, 1.24].map((sx) =>
      nonIdx(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 7).translate(sx, 1.52, -1.08)),
    ),
  ], false);

  const scaleGeo=marketBalance(),breadGeo=marketBread();
  const basketGeo=produceBasket();
  const amphGeo = handledAmphora(true);
  const produceGeo=basketFill('pomegranate',{compact:true});

  const {stalls,rnd} = marketPitches();

  // Materials
  const timberMat = marbleMaterial({ variant: 'timber' });
  const porosMat = marbleMaterial({ variant: 'poros' });
  const canopyMat = createWovenCanvasMaterial({ animateBreeze: true, tiedEdges:true, sssGain: 1.0 });
  const textileMat = createWovenCanvasMaterial({ animateBreeze: false, sssGain: 0.72 });
  const wickerMat = createWickerMaterial();
  const screenMat = wattleMaterial();
  const bronzeMat = bronzeMaterial();
  const forgeEmberMat = createForgeEmberMaterial();
  const produceMat = new THREE.MeshStandardNodeMaterial({ vertexColors:true, roughness: 0.72 });
  const breadMat = new THREE.MeshStandardNodeMaterial({ vertexColors:true, color: 0xd69e58, roughness: 0.84 });
  const ivoryMat = new THREE.MeshStandardNodeMaterial({ color: 0xeae0c8, roughness: 0.55, metalness: 0.0 });

  const textilePrimaryPalette = [0x82443c, 0x45586b, 0xa88446, 0x4a6357, 0x8b4c42];
  const textileAccentPalette = [0xb38f4e, 0x4a5e70, 0x884840, 0xd4c8b4, 0x4e665a];
  const producePalette = [0xa99c49,0x8c3637,0xb64a30,0xb08236,0xc7a15b,0x993e32];

  // Bucket stalls by archetype
  const byType = [[], [], [], [], []];
  for (const s of stalls) byType[s.type].push(s);

  const frameGeos = [potteryFrameGeo, textileFrameGeo, produceFrameGeo, armorerFrameGeo, scribeFrameGeo];
  const frameNames = ['shops-pottery-frames', 'shops-textile-frames', 'shops-produce-frames', 'shops-armorer-frames', 'shops-scribe-frames'];

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const toWorld = (s, lx, lz) => {
    const c = Math.cos(s.rotY), sn = Math.sin(s.rotY);
    return [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c];
  };

  // Preserve the original colour draw order, then fit the roof and frame
  // to the same transform. Shade the stock under the cloth.
  canopyMat.vertexColors = true;
  for(const s of stalls){
    s.y = ground(s.x,s.z);
    const palette=stallDyes[s.type];
    s.tint=palette[Math.floor(rnd()*palette.length)];
  }
  separateAwnings(stalls);
  if(showApproaches){
    const plan=approachTexture();
    wearAgora(plan.image,stalls);
    plan.needsUpdate=true;
  }
  g.add(rigStalls(stalls,ground,timberMat));
  for(let t=0;t<5;t++){
    const list=byType[t];
    if(!list.length)continue;
    const im=new THREE.InstancedMesh(frameGeos[t],timberMat,list.length);
    const roof=new THREE.InstancedMesh(merchantRoof(t),canopyMat,list.length);
    im.name=frameNames[t];
    roof.name='agora-translucent-canopies-'+t;
    im.castShadow=im.receiveShadow=true;
    roof.castShadow=roof.receiveShadow=true;
    list.forEach((s,i)=>{
      dummy.position.set(s.x,s.y,s.z);
      dummy.rotation.set(0,s.rotY,0);
      dummy.updateMatrix();
      im.setMatrixAt(i,dummy.matrix);
      roof.setMatrixAt(i,dummy.matrix);
      roof.setColorAt(i,col.setHex(s.tint));
    });
    g.add(im,roof);
    // Two booths in three have their wattle screen up. One draw a trade.
    const backs=list.filter((s,i)=>(i*5+t)%3),screen=new THREE.InstancedMesh(boothScreen(t),screenMat,backs.length);
    screen.name='agora-booth-screens-'+t;screen.castShadow=screen.receiveShadow=true;
    backs.forEach((s,i)=>{dummy.position.set(s.x,s.y,s.z);dummy.rotation.set(0,s.rotY,0);dummy.updateMatrix();screen.setMatrixAt(i,dummy.matrix)});
    if(backs.length)g.add(screen);
  }

  // ---- POPULATE ARCHETYPE 0: ATTIC POTTERY MERCHANTS (KERAMEUS) ----
  const potteryStalls = byType[0];
  if (potteryStalls.length > 0 && propPools) {
    const amphIM = new THREE.InstancedMesh(amphGeo,clay,potteryStalls.length*potteryAmphorae.length);
    const glaze = new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.37});
    const cups = new THREE.InstancedMesh(skyphos(),glaze,potteryStalls.length*cupPositions.length);
    amphIM.name='agora-terracotta-twin-handled-jars';
    cups.name='agora-black-glazed-skyphoi';
    declareRole(cups,{cull:'standing'});
    amphIM.receiveShadow=amphIM.castShadow=cups.receiveShadow=true;
    cups.userData.streetDetailMaxDist=42;
    potteryStalls.forEach((s,i)=>{
      for(const [pool,lx,ly,lz,scale] of potteryStock){
        const [x,z]=toWorld(s,lx,lz);
        propPools[pool].push({x,y:ly?s.y+ly:ground(x,z),z,
          ry:s.rotY+rnd()*Math.PI*2,sc:scale*(.92+rnd()*.16)});
      }
      potteryAmphorae.forEach(([lx,ly,lz,scale],k)=>{
        const [x,z]=toWorld(s,lx,lz);
        dummy.position.set(x,ly?s.y+ly:ground(x,z)-.006,z);
        dummy.rotation.set(0,s.rotY+(ly?-.21:1.1),0);
        dummy.scale.setScalar(scale*(.88+rnd()*.24));
        dummy.updateMatrix();
        const index=i*potteryAmphorae.length+k;
        amphIM.setMatrixAt(index,dummy.matrix);
        amphIM.setColorAt(index,jarTone(s.x,s.z,k===1));
      });
      cupPositions.forEach(([lx,ly,lz],k)=>{
        const [x,z]=toWorld(s,lx,lz);
        dummy.position.set(x,s.y+ly,z);
        dummy.rotation.set(0,s.rotY+.7*Math.cos(k*5+i),0);
        dummy.scale.setScalar(1+.06*Math.sin(i*7+k*3));
        dummy.updateMatrix();
        cups.setMatrixAt(i*cupPositions.length+k,dummy.matrix);
      });
    });
    g.add(amphIM,cups);
  }

  // ---- POPULATE ARCHETYPE 1: TEXTILE & WOOL DYER SHOPS ----
  const textileStalls = byType[1];
  if (textileStalls.length > 0) {
    const texPriIM = new THREE.InstancedMesh(textileDrapePrimaryGeo, textileMat, textileStalls.length);
    const texAccIM = new THREE.InstancedMesh(textileDrapeAccentGeo, textileMat, textileStalls.length);
    textileMat.vertexColors=true;
    texPriIM.name='shops-textile-mantles';
    texAccIM.name='shops-textile-skeins';
    texPriIM.castShadow=texPriIM.receiveShadow=true;
    texAccIM.castShadow=texAccIM.receiveShadow=true;
    textileStalls.forEach((s, i) => {
      const y = s.y;
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      texPriIM.setMatrixAt(i, dummy.matrix);
      texAccIM.setMatrixAt(i, dummy.matrix);
      col.setHex(textilePrimaryPalette[i % textilePrimaryPalette.length]);
      texPriIM.setColorAt(i, col);
      col.setHex(textileAccentPalette[(i + 2) % textileAccentPalette.length]);
      texAccIM.setColorAt(i, col);
      if (propPools) {
        const [bx, bz] = toWorld(s, -1.85, 1.05);
        propPools.cheeseBoxes.push({ x: bx, y: ground(bx, bz), z: bz, ry: s.rotY + 0.25, sc: 1.12 });
        const [px, pz] = toWorld(s, 1.85, 0.95);
        propPools.ceramicPot.push({ x: px, y: ground(px, pz), z: pz, ry: rnd() * Math.PI * 2, sc: 1.18 });
      }
    });
    texPriIM.instanceMatrix.needsUpdate = true; texPriIM.instanceColor.needsUpdate = true;
    texAccIM.instanceMatrix.needsUpdate = true; texAccIM.instanceColor.needsUpdate = true;
    g.add(texPriIM, texAccIM);
  }

  // ---- POPULATE ARCHETYPE 2: OLIVE OIL, WINE & PRODUCE VENDORS ----
  const produceStalls = byType[2];
  if (produceStalls.length > 0) {
    const scaleIM = new THREE.InstancedMesh(scaleGeo, bronzeMat, produceStalls.length);
    const breadIM = new THREE.InstancedMesh(breadGeo, breadMat, produceStalls.length);
    const basketIM = new THREE.InstancedMesh(basketGeo, wickerMat, produceStalls.length * 4);
    const produceIM = new THREE.InstancedMesh(produceGeo, produceMat, produceStalls.length * 4);
    scaleIM.name='shops-produce-balances';
    breadIM.name='shops-produce-loaves';
    basketIM.name='shops-produce-baskets';declareRole(basketIM,{front:'solid'});
    wickerMat.vertexColors=true;
    produceIM.name='shops-produce-pomegranates';
    produceIM.userData.streetDetailMaxDist=60;
    for (const im of [scaleIM, breadIM, basketIM, produceIM]) {
      im.castShadow=im.receiveShadow=true;
    }
    produceStalls.forEach((s, i) => {
      const y = s.y;
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      scaleIM.setMatrixAt(i, dummy.matrix);
      breadIM.setMatrixAt(i, dummy.matrix);

      for (const [b,[lx,ly,lz,sc]] of produceBaskets.entries()) {
        const [wx, wz] = toWorld(s, lx, lz);
        dummy.position.set(wx, y+ly, wz);
        dummy.rotation.set(0, s.rotY + b * 1.1, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        basketIM.setMatrixAt(i * 4 + b, dummy.matrix);

        produceIM.setMatrixAt(i * 4 + b, dummy.matrix);
        col.setHex(producePalette[Math.floor(rnd() * producePalette.length)]);
        produceIM.setColorAt(i * 4 + b, col);
      }

      if (propPools) {
        for(const side of [-1,1]){
          // At two pitches a raised civic walk cuts across the outer
          // storage bay. Stand the jar clear of both kerb and guy ropes.
          const [x,z]=side===s.jarFoot?.side?s.jarFoot.point:toWorld(s,side*2.05,-.61);
          const ry=rnd()*Math.PI*2,sc=.91+.01*side+rnd()*.14;
          const store=side<0?propPools.barrels:propPools.barrels2;
          store.push({x,z,y:ringBed(ground,x,z,.112*sc),ry,sc});
        }
        const [bpX, bpZ] = toWorld(s, 1.61, 0.45);
        propPools.brassPots.push({ x: bpX, y: y + 0.98, z: bpZ, ry: rnd() * Math.PI * 2, sc: 0.92 });
        const [bvX, bvZ] = toWorld(s, -1.67, 0.48);
        propPools.brassVases.push({ x: bvX, y: y + 0.98, z: bvZ, ry: rnd() * Math.PI * 2, sc: 0.84 });
        // The old second table cut through both displays. Keep its random
        // turn on the scanned stock box, carried clear on the rear bench.
        const [,rear,,,top]=produceDisplays[1];
        const [x,z]=toWorld(s,.69,rear);
        const ry=s.rotY+(i%2===0?(rnd()-.5)*.075:0);
        propPools.cheeseBoxes.push({x,z,y:y+top,ry,sc:1.08});
        if(i===0){
          const [u,v]=toWorld(s,-.74,rear);
          propPools.woodenCrate1.push({x:u,z:v,y:y+top,ry:s.rotY-.03,sc:.86});
        }
      }
    });
    scaleIM.instanceMatrix.needsUpdate = true;
    breadIM.instanceMatrix.needsUpdate = true;
    basketIM.instanceMatrix.needsUpdate = true;
    produceIM.instanceMatrix.needsUpdate = true;
    produceIM.instanceColor.needsUpdate = true;
    g.add(scaleIM, breadIM, basketIM, produceIM);
  }

  // ---- POPULATE ARCHETYPE 3: BRONZE-SMITH / ARMORER & COBBLER (SIMON'S WORKSHOP!) ----
  const armorerStalls = byType[3];
  if (armorerStalls.length > 0) {
    const forgeStoneIM = new THREE.InstancedMesh(forgeStoneGeo, porosMat, armorerStalls.length);
    const forgeEmberIM = new THREE.InstancedMesh(forgeEmberGeo, forgeEmberMat, armorerStalls.length);
    const armorerBronzeIM = new THREE.InstancedMesh(armorerBronzeGeo, bronzeMat, armorerStalls.length);
    // Even a small workshop batch can span the Agora and Dipylon.
    // Apply the same distance rule as the other street-level fixtures.
    for(const part of [forgeStoneIM,forgeEmberIM,armorerBronzeIM]){
      part.userData.streetDetailMaxDist=135;
    }
    forgeStoneIM.castShadow = true; forgeStoneIM.receiveShadow = true;
    forgeEmberIM.castShadow = false; forgeEmberIM.userData.castShadow = false;
    armorerBronzeIM.castShadow = false; armorerBronzeIM.userData.castShadow = false;
    armorerStalls.forEach((s, i) => {
      const y = s.y;
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      forgeStoneIM.setMatrixAt(i, dummy.matrix);
      forgeEmberIM.setMatrixAt(i, dummy.matrix);
      armorerBronzeIM.setMatrixAt(i, dummy.matrix);
      setSmith(s, i);
      if (propPools) {
        const [chX, chZ] = toWorld(s, 0.35, 1.38);
        propPools.chairs.push({ x: chX, y: ground(chX, chZ), z: chZ, ry: s.rotY + 2.4, sc: 0.96 });
        const [ch2X, ch2Z] = toWorld(s, -0.55, 1.52);
        propPools.chairs.push({ x: ch2X, y: ground(ch2X, ch2Z), z: ch2Z, ry: s.rotY - 2.6, sc: 0.92 });
        const [qbX, qbZ] = toWorld(s, -1.98, 0.15);
        propPools.barrels2.push({ x: qbX, y: ground(qbX, qbZ), z: qbZ, ry: rnd() * Math.PI * 2, sc: 0.92 });
        const [bpX, bpZ] = toWorld(s, 1.72, 0.45);
        propPools.brassPots.push({ x: bpX, y: y + 0.92, z: bpZ, ry: rnd() * Math.PI * 2, sc: 1.05 });
      }
    });
    forgeStoneIM.instanceMatrix.needsUpdate = true;
    forgeEmberIM.instanceMatrix.needsUpdate = true;
    armorerBronzeIM.instanceMatrix.needsUpdate = true;
    g.add(forgeStoneIM, forgeEmberIM, armorerBronzeIM);
  }

  // ---- POPULATE ARCHETYPE 4: MONEY-CHANGER (TRAPEZITES) & SCRIBE STALLS ----
  const scribeStalls = byType[4];
  if (scribeStalls.length > 0) {
    const scribeBronzeIM = new THREE.InstancedMesh(scribeBronzeGeo, bronzeMat, scribeStalls.length);
    const scribeIvoryIM = new THREE.InstancedMesh(scribeIvoryGeo, ivoryMat, scribeStalls.length);
    scribeBronzeIM.castShadow = false; scribeBronzeIM.userData.castShadow = false;
    scribeIvoryIM.castShadow = false; scribeIvoryIM.userData.castShadow = false;
    scribeStalls.forEach((s, i) => {
      const y = s.y;
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      scribeBronzeIM.setMatrixAt(i, dummy.matrix);
      scribeIvoryIM.setMatrixAt(i, dummy.matrix);
      if (propPools) {
        const [chX, chZ] = toWorld(s, 0.10, -0.58);
        propPools.chairs.push({ x: chX, y: ground(chX, chZ), z: chZ, ry: s.rotY, sc: 0.96 });
        const [jX, jZ] = toWorld(s, 1.32, 0.35);
        propPools.jugs.push({ x: jX, y: y + 0.93, z: jZ, ry: rnd() * Math.PI * 2, sc: 0.78 });
      }
    });
    scribeBronzeIM.instanceMatrix.needsUpdate = true;
    scribeIvoryIM.instanceMatrix.needsUpdate = true;
    g.add(scribeBronzeIM, scribeIvoryIM);
  }

  if(propPools)for(const pitch of sideTables(stalls)){
    const {table}=marketTable(pitch,marketGround);
    (pitch.small?propPools.tables2:propPools.tables).push(table);
  }
  // All matrices are final, including the fittings under rigStalls.
  // Keep off-camera stalls only when the sun needs them for shadows.
  g.traverse(m=>{if(m.isInstancedMesh)m.userData.staticPlacements=true;});
  return {market:g,dyers:textileStalls};
}

/** Build Stables, Water Troughs & Spoked Two-Wheeled Attic Carts loaded with real Poly Haven barrels & amphorae! */
export function buildGateStablesAndCarts(propPools, ground, marketGround, roads, sanctuary) {
  const g = new THREE.Group();
  g.name = 'athens-gate-stables-and-carts';
  const vergeGround=parkingSurface(roads,marketGround);
  const court=sanctuary?.getObjectByName('v6-sanctuary-dionysus-beaten-earth-court');
  const theatreGround=court?courtSurface(vergeGround,court):vergeGround;
  const timber = marbleMaterial({ variant: 'timber' });
  const roofMat = marbleMaterial({ variant: 'terracotta' });
  const stone = marbleMaterial({ variant: 'poros' });

  const majorGates = HISTORIC_GATES.filter((gt) => gt.major);

  // Upgraded two-wheeled Attic supply cart with true 8-spoke rimmed wooden wheels & slatted side rails!
  const buildSpokedWheel = (wx) => {
    const wParts = [];
    const rim = new THREE.TorusGeometry(0.60, 0.055, 8, 28);
    rim.rotateY(Math.PI / 2);
    rim.translate(wx, 0.62, 0);
    wParts.push(nonIdx(rim));
    const hub = new THREE.CylinderGeometry(0.11, 0.11, 0.16, 8);
    hub.rotateZ(Math.PI / 2);
    hub.translate(wx, 0.62, 0);
    wParts.push(nonIdx(hub));
    // Projecting hub boss, axle tenon and its wooden retaining pin.
    const side=Math.sign(wx);
    for(const [r,w,d] of [[.082,.056,.098],[.041,.092,.145]]){
      wParts.push(nonIdx(new THREE.CylinderGeometry(r,r,w,12).rotateZ(Math.PI/2)
        .translate(wx+side*d,.62,0)));
    }
    wParts.push(nonIdx(new THREE.CylinderGeometry(.012,.016,.145,7).rotateX(.15)
      .translate(wx+side*.161,.62,0)));
    for (let sp = 0; sp < 4; sp++) {
      const a = (sp / 4) * Math.PI;
      const spoke = new THREE.BoxGeometry(0.055, 1.16, 0.055);
      spoke.rotateX(a);
      spoke.translate(wx, 0.62, 0);
      wParts.push(nonIdx(spoke));
    }
    return wParts;
  };
  const cartGeo = mergeGeometries([
    boxG(1.62, 0.16, 2.65, 0, 0.82, 0),    // cart bed planks
    boxG(0.09, 0.12, 2.62, -0.78, 1.04, 0), // left lower rail
    boxG(0.09, 0.12, 2.62, -0.78, 1.36, 0), // left upper rail
    boxG(0.09, 0.12, 2.62, 0.78, 1.04, 0),  // right lower rail
    boxG(0.09, 0.12, 2.62, 0.78, 1.36, 0),  // right upper rail
    boxG(0.08, 0.56, 0.08, -0.78, 1.16, -1.15),
    boxG(0.08, 0.56, 0.08, -0.78, 1.16, 0.0),
    boxG(0.08, 0.56, 0.08, -0.78, 1.16, 1.15),
    boxG(0.08, 0.56, 0.08, 0.78, 1.16, -1.15),
    boxG(0.08, 0.56, 0.08, 0.78, 1.16, 0.0),
    boxG(0.08, 0.56, 0.08, 0.78, 1.16, 1.15),
    boxG(1.62, 0.52, 0.09, 0, 1.14, -1.28), // back gate
    boxG(2.12, 0.12, 0.12, 0, 0.62, 0),     // axle beam
    // Longitudinal bearers between the axle beam and the plank floor.
    boxG(.135,.078,2.41,-.48,.707,0),
    boxG(.135,.078,2.41, .48,.707,0),
    boxG(0.10, 0.10, 2.25, -0.44, 0.88, 2.25),
    boxG(0.10, 0.10, 2.25, 0.44, 0.88, 2.25),
    ...buildSpokedWheel(-0.94),
    ...buildSpokedWheel(0.94),
  ], false);

  const forgedIronMat = new THREE.MeshStandardNodeMaterial({
    color: 0x332f2b,
    roughness: 0.48,
    metalness: 0.82,
  });
  forgedIronMat.name = 'athens-cart-forged-iron';
  declareFinish(forgedIronMat,IRON);

  const feed=new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide});
  feed.name='gate-stable-hay';
  const stableMaterials={timber,roof:roofMat,stone,iron:forgedIronMat,water:createCalmWaterMaterial(),feed};
  const carts = [];
  for (const gt of majorGates) {
    const [gx, gz] = THEMISTOCLEAN_WALL_RING[gt.idx];
    g.add(gateShelter(gateYard(gt.id,gx,gz),vergeGround,stableMaterials));
    carts.push(...gateCarts(gt.id,gx,gz));
  }

  for(const yard of publicPlaces().stables)g.add(gateShelter(yard,vergeGround,stableMaterials));

  // Also park supply carts right inside the Classical Agora, Kerameikos approach & Theatre terrace (Views 3, 4, 6, 9!)
  const extraCarts = [
    parkedCarts[0],
    { x: -352, z: -490, rotY: -1.15 }, // Agora near Royal Stoa (View 4!)
    parkedCarts[1],
    { x: -378, z: -352, rotY: 2.10 },  // SW Agora near Tholos (View 3!)
    { x: -292, z: -312, rotY: -0.55 }, // South Stoa I supply cart (View 3!)
    ...kerameikosFurnishings.carts,
    { x: -783.5, z: -751.5, rotY: 1.15 }, // Verge outside the Sacred Gate
    { x: 64, z: 142, rotY: 0.35 },     // Theatre of Dionysus prop cart west (View 6!)
    { x: 132, z: 158, rotY: -0.68 },   // Theatre of Dionysus festival cart east (View 6!)
    // Street of the Tripods, Panathenaic Way & Industrial District loaded Attic ox-carts!
    ...tripodsCarts,
    { x: -452, z: -268, rotY: 0.65 },  // Street of the Marble Workers workshop cart
    meliteStreet.cart,
    { x: -506, z: -615, rotY: 0.81 }, // Kerameikos trade wagon off the Panathenaic Way
    // Round 46 Citywide Living Carts: Shot 11 closeup, Shot 08 Agora, Shot 07 Panathenaic, Shot 06 Melite, Shot 09 Kerameikos!
    parkedCarts[2],
    parkedCarts[3],
    parkedCarts[4],
    processionCart,
    { x: -524.5, z: -119, rotY: -1.025 }, // Melite hillside trade cart
    { x: -714.5, z: -801.5, rotY:  0.76 }, // Shot 09 Kerameikos heavy timber/marble ox-cart
  ];
  carts.push(...extraCarts);

  const cartIM = new THREE.InstancedMesh(cartGeo, timber, carts.length);
  cartIM.name = 'athens-supply-cart-timber';
  declareRole(cartIM,{shadow:'street',cull:'furniture'});
  cartIM.castShadow = false;
  cartIM.userData.castShadow = false;
  cartIM.receiveShadow = true;
  // Both sacks stand on the bed between the pottery and the crate. Keep
  // the end grain behind the projecting shafts. The narrow boards rest
  // on one another along the opposite rail.
  const sackMat = new THREE.MeshStandardNodeMaterial({ color: 0xb69e7a, vertexColors:true, roughness: 0.94, metalness: 0.0 });
  sackMat.name = 'athens-cart-burlap-sacks-tsl';
  declareFinish(sackMat,{kind:'cloth'});
  const skLp = positionGeometry;
  const skWeave = sin(skLp.x.mul(95.0)).mul(sin(skLp.z.mul(95.0))).mul(0.5).add(0.5);
  const skFold = mx_noise_float(skLp.mul(14.0)).mul(0.5).add(0.5);
  sackMat.colorNode = color(0xb69e7a).mul(float(0.86).add(skFold.mul(0.18)).add(skWeave.mul(0.06)));
  sackMat.normalNode = bumpMap(skFold.mul(0.65).add(skWeave.mul(0.35)), float(0.45));
  const sackGeo = mergeGeometries([
    tiedSack(true).scale(.84,.91,.84).rotateY(.18).translate(-.46,.9,.042),
    tiedSack(true).scale(.65,.74,.65).rotateY(2.24).translate(.143,.9,-.842),
  ]);
  const plankCargoGeo = mergeGeometries([
    boxG(.24,.07,2.20,.54,.935,0,0,.022),
    boxG(.23,.07,2.18,.54,1.005,-.008,0,-.015),
  ], false);
  const sackIM = new THREE.InstancedMesh(sackGeo, sackMat, carts.length);
  const plankIM = new THREE.InstancedMesh(plankCargoGeo, timber, carts.length);
  sackIM.name = 'athens-supply-cart-sacks';
  declareRole(sackIM,{shadow:'street',cull:'furniture'});
  plankIM.name = 'athens-supply-cart-planks';
  declareRole(plankIM,{shadow:'street',cull:'furniture'});
  sackIM.castShadow = false; sackIM.userData.castShadow = false; sackIM.receiveShadow = true;
  plankIM.castShadow = false; plankIM.userData.castShadow = false; plankIM.receiveShadow = true;

  // Park loaded carts on a removable prop beneath the two shafts.
  const restGeo=mergeGeometries([
    boxG(.115,.817,.115,0,.3665,1.72),
    boxG(1.04,.092,.12,0,.793,1.72),
  ],false);
  const rests=new THREE.InstancedMesh(restGeo,timber,carts.length);
  rests.name='agora-cart-timber-rests';
  declareRole(rests,{shadow:'street',cull:'furniture'});
  rests.userData.castShadow=false;
  carts.forEach((c, i) => {
    const pose=parkedPose(c,c.tripods?ground:vergeGround);
    rests.setMatrixAt(i,pose);
    cartIM.setMatrixAt(i,pose);
    const load=i%2===0?pose:pose.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    sackIM.setMatrixAt(i,load);
    plankIM.setMatrixAt(i,load);
    if(propPools){
      (i%2===0?propPools.barrels:propPools.barrels2).push(supplyCargo(load,-.359,-.754,.02,.72));
      const vases=i%3===0?propPools.antiqueVases:i%3===1?propPools.ceramicVase2:propPools.ceramicVase3;
      vases.push(supplyCargo(load,.066,-.11,.13,.74));
      propPools.cheeseBoxes.push(supplyCargo(load,-.18,.766,.04,.86));
    }
  });
  rests.instanceMatrix.needsUpdate=true;
  g.add(rests);
  cartIM.instanceMatrix.needsUpdate = true;
  sackIM.instanceMatrix.needsUpdate = true;
  plankIM.instanceMatrix.needsUpdate = true;
  g.add(cartIM, sackIM, plankIM);

  // ---- AAA SPOKED IRON-RIMMED WOODEN HANDBARROWS WITH PLANK SIDES & IRON STRAPPING (v8_shot_100 foreground!) ----
  // Add forged-iron tire bands & corner strapping onto the large supply carts too!
  const cartIronGeo = mergeGeometries([
    nonIdx(new THREE.TorusGeometry(0.64, 0.022, 6, 28).rotateY(Math.PI * 0.5).translate(-0.94, 0.62, 0)),
    nonIdx(new THREE.TorusGeometry(0.64, 0.022, 6, 28).rotateY(Math.PI * 0.5).translate( 0.94, 0.62, 0)),
    nonIdx(new THREE.CylinderGeometry(0.125, 0.125, 0.05, 10).rotateZ(Math.PI * 0.5).translate(-0.94, 0.62, 0)),
    nonIdx(new THREE.CylinderGeometry(0.125, 0.125, 0.05, 10).rotateZ(Math.PI * 0.5).translate( 0.94, 0.62, 0)),
    boxG(0.11, 0.58, 0.11, -0.78, 1.16, -1.26),
    boxG(0.11, 0.58, 0.11,  0.78, 1.16, -1.26),
    boxG(0.11, 0.58, 0.11, -0.78, 1.16,  1.26),
    boxG(0.11, 0.58, 0.11,  0.78, 1.16,  1.26),
  ], false);
  rubbedIron(cartIronGeo,{axle:.62,tread:.64,far:1});
  const cartIronIM = new THREE.InstancedMesh(cartIronGeo, forgedIronMat, carts.length);
  cartIronIM.name = 'athens-supply-cart-iron';
  declareRole(cartIronIM,{shadow:'street',cull:'furniture'});
  cartIronIM.castShadow = false; cartIronIM.userData.castShadow = false; cartIronIM.receiveShadow = true;
  // The tyres and corner fittings follow the same pitch and roll as the load.
  cartIronIM.instanceMatrix.copy(cartIM.instanceMatrix);
  cartIronIM.instanceMatrix.needsUpdate = true;
  g.add(cartIronIM);

  const barrowWoodWheel = (wx) => {
    const parts = [];
    // Thick chamfered wooden felloe rim + turned axle hub + 8 radial wooden spokes!
    const rim = new THREE.TorusGeometry(0.34, 0.036, 7, 16);
    rim.rotateY(Math.PI / 2);
    rim.translate(wx, 0.37, 0);
    parts.push(nonIdx(rim));
    const hub = new THREE.CylinderGeometry(0.075, 0.082, 0.12, 10);
    hub.rotateZ(Math.PI / 2);
    hub.translate(wx, 0.37, 0);
    parts.push(nonIdx(hub));
    for (let sp = 0; sp < 4; sp++) {
      const spk = new THREE.CylinderGeometry(0.018, 0.022, 0.64, 6);
      spk.rotateX((sp / 4) * Math.PI);
      spk.translate(wx, 0.37, 0);
      parts.push(nonIdx(spk));
    }
    return parts;
  };
  const handbarrowGeo = mergeGeometries([
    // Individual bevelled floor planks (5 planks with subtle gaps)
    boxG(0.17, 0.06, 1.44, -0.36, 0.50, 0),
    boxG(0.17, 0.06, 1.44, -0.18, 0.50, 0),
    boxG(0.17, 0.06, 1.44,  0.00, 0.50, 0),
    boxG(0.17, 0.06, 1.44,  0.18, 0.50, 0),
    boxG(0.17, 0.06, 1.44,  0.36, 0.50, 0),
    // Cross-sills & wooden axle beam
    boxG(1.22, 0.09, 0.09, 0, 0.37, 0),
    boxG(0.96, 0.07, 0.08, 0, 0.44, -0.52),
    boxG(0.96, 0.07, 0.08, 0, 0.44,  0.52),
    // Planked wooden side walls (3 slatted horizontal boards per side + corner stanchions)
    boxG(0.05, 0.10, 1.42, -0.46, 0.59, 0),
    boxG(0.05, 0.10, 1.42, -0.46, 0.71, 0),
    boxG(0.05, 0.10, 1.42, -0.46, 0.83, 0),
    boxG(0.05, 0.10, 1.42,  0.46, 0.59, 0),
    boxG(0.05, 0.10, 1.42,  0.46, 0.71, 0),
    boxG(0.05, 0.10, 1.42,  0.46, 0.83, 0),
    // Front & back plank headboards
    boxG(0.94, 0.10, 0.05, 0, 0.59, -0.70),
    boxG(0.94, 0.10, 0.05, 0, 0.71, -0.70),
    boxG(0.94, 0.10, 0.05, 0, 0.83, -0.70),
    boxG(0.94, 0.10, 0.05, 0, 0.59,  0.70),
    boxG(0.94, 0.10, 0.05, 0, 0.71,  0.70),
    // Vertical timber corner & mid stanchions
    boxG(0.07, 0.44, 0.07, -0.47, 0.69, -0.68),
    boxG(0.07, 0.44, 0.07,  0.47, 0.69, -0.68),
    boxG(0.07, 0.44, 0.07, -0.47, 0.69,  0.00),
    boxG(0.07, 0.44, 0.07,  0.47, 0.69,  0.00),
    boxG(0.07, 0.44, 0.07, -0.47, 0.69,  0.68),
    boxG(0.07, 0.44, 0.07,  0.47, 0.69,  0.68),
    // Recess the handles beneath the deck. At 50 cm their tops
    // projected 2.5 mm into the cargo, even with the rim clear.
    nonIdx(barrowHandle(-1)),
    nonIdx(barrowHandle(1)),
    boxG(0.065, 0.48, 0.065, -0.35, 0.24, 0.56),
    boxG(0.065, 0.48, 0.065,  0.35, 0.24, 0.56),
    ...barrowWoodWheel(-0.56),
    ...barrowWoodWheel(0.56),
  ], false);

  // Forged iron wheel tires, hub bands, corner strapping plates & linchpins for every handbarrow!
  const handbarrowIronGeo = mergeGeometries([
    nonIdx(barrowHandle(-1,true)),
    nonIdx(barrowHandle(1,true)),
    // Outer iron wheel tires
    nonIdx(new THREE.TorusGeometry(0.375, 0.015, 6, 18).rotateY(Math.PI / 2).translate(-0.56, 0.37, 0)),
    nonIdx(new THREE.TorusGeometry(0.375, 0.015, 6, 18).rotateY(Math.PI / 2).translate( 0.56, 0.37, 0)),
    // Hub iron rings & axle end-caps
    nonIdx(new THREE.CylinderGeometry(0.086, 0.086, 0.035, 10).rotateZ(Math.PI / 2).translate(-0.56, 0.37, 0)),
    nonIdx(new THREE.CylinderGeometry(0.086, 0.086, 0.035, 10).rotateZ(Math.PI / 2).translate( 0.56, 0.37, 0)),
    // Forged iron corner L-straps bracing wooden plank sides
    boxG(0.09, 0.04, 0.22, -0.47, 0.84, -0.62),
    boxG(0.09, 0.04, 0.22,  0.47, 0.84, -0.62),
    boxG(0.09, 0.04, 0.22, -0.47, 0.58, -0.62),
    boxG(0.09, 0.04, 0.22,  0.47, 0.58, -0.62),
    boxG(0.09, 0.04, 0.22, -0.47, 0.84,  0.62),
    boxG(0.09, 0.04, 0.22,  0.47, 0.84,  0.62),
    boxG(0.09, 0.38, 0.04, -0.48, 0.71,  0.00),
    boxG(0.09, 0.38, 0.04,  0.48, 0.71,  0.00),
  ], false);

  const handbarrowSpots = [
    { x: -354.91, z: -452.04, ry: 0.65 },
    { x: -370.31, z: -494.50, ry: 0.86 },
    { x: -334, z: -388, ry: 1.25 },  // V3 Central Agora
    { x: -362, z: -346, ry: -0.45 }, // V3 SW Agora
    { x: 90.4, z: 146.88, ry: 1.36, court:true }, // On the promenade, inside the curb.
    { x: 138.7, z: 129.25, ry: -1.42, court:true }, // Clear of the Odeion stair cheek.
    handbarrow,
    { x: -474, z: -208, ry: 0.85 },  // Street of the Marble Workers
    { x: -702, z: -786, ry: 0.90 },  // V9 Dipylon Gate potteries
    { x: -738.7, z: -745.15, ry: 1.65 },  // V9 Sacred Gate approach
  ];
  const barrowIM = new THREE.InstancedMesh(handbarrowGeo, timber, handbarrowSpots.length);
  barrowIM.name = 'athens-wooden-handbarrows';
  declareRole(barrowIM,{shadow:'street',cull:'furniture'});
  barrowIM.castShadow = false; barrowIM.userData.castShadow = false; barrowIM.receiveShadow = true;
  rubbedIron(handbarrowIronGeo,{axle:.37,tread:.375,far:.6,grip:1.2});
  const barrowIronIM = new THREE.InstancedMesh(handbarrowIronGeo, forgedIronMat, handbarrowSpots.length);
  barrowIronIM.name = 'athens-handbarrows-iron-strapping';
  declareRole(barrowIronIM,{shadow:'street',cull:'furniture'});
  barrowIronIM.castShadow = false; barrowIronIM.userData.castShadow = false; barrowIronIM.receiveShadow = true;

  handbarrowSpots.forEach((b, i) => {
    const tripods=b===handbarrow;
    const floor=b.court?theatreGround:tripods?ground:vergeGround;
    const pose=barrowPose(b,floor);
    barrowIM.setMatrixAt(i,pose);
    barrowIronIM.setMatrixAt(i,pose);
    if(propPools){
      propPools.antiqueVases.push(barrowCargo(pose,-.213,-.34,.4,.70));
      // Inside faces of the side boards are 435 mm from the centre.
      // Both basket profiles need space for the lip above the tapered foot.
      propPools.wickerBasket1.push(barrowCargo(pose,.218,-.29,-.5,.70));
      if(tripods)propPools.ceramicPot.push(barrowCargo(pose,-.216,.273,1.54,.59));
      else propPools.jugs.push(barrowCargo(pose,-.18,.24,1.1,.96));
      if(i%2===0)propPools.barrels2.push(barrowCargo(pose,.20,.30,.2,.52));
      else propPools.wickerBasket2.push(barrowCargo(pose,.218,.30,.7,.58));
    }
  });
  barrowIM.instanceMatrix.needsUpdate = true;
  barrowIronIM.instanceMatrix.needsUpdate = true;
  g.add(barrowIM, barrowIronIM);

  return g;
}

/** Street corners and roadside altars. Summit stones share the sanctuary layout. */
function buildVotivesHermsAndAltars() {
  const g = new THREE.Group();
  g.name = 'athens-votives-herms-stelai';
  const marble = marbleMaterial({ variant: 'pentelic', weatheredTrim: true });
  const bronze = bronzeMaterial();

  const dummy = new THREE.Object3D();

  // Street-corner herms. The bearded heads share the residential carving.
  const hermSpots = [
    [-380.1, -496.2], [-380, -492], [-372, -498], [-389, -486.5], // Clear of Zeus's north return.
    meliteStreet.herms[0], [-270, -295], [-348, -455], [-235, -310], // Agora boundary horoi
    [-460, -245], meliteStreet.herms[1], mintCrossingHerm, northTripodsHerm, kollytosHerm, [-670, -760],
    // Additional 406 BCE neighborhood crossroads Herms (curb-aligned, NEVER blocking chariot lanes!)
    southTripodsHerm, [242, -80], [24, -290], [-182, -330], [176, 168], [-492, -166], [-358, -606],
  ];
  const corner=stoneHerms.corner;
  const hermGeo=hermShaft(corner);
  const hermIM = new THREE.InstancedMesh(hermGeo, marble, hermSpots.length);
  hermIM.name='Street:corner-herms';
  declareRole(hermIM,{cull:'placed'});
  hermIM.castShadow = hermIM.userData.castShadow = true;
  hermIM.receiveShadow = true;
  hermSpots.forEach(([x, z], i) => {
    // One that people greet looks at the street (data/herms.js).
    const ry = wayHerms.find(h=>Math.hypot(h.x-x,h.z-z)<.3)?.yaw ?? i * 0.9;
    const hy = propSurfaceY(x, z);
    dummy.position.set(x, hy, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    hermIM.setMatrixAt(i, dummy.matrix);
  });
  hermIM.instanceMatrix.needsUpdate = true;
  hermIM.computeBoundingSphere();
  hermIM.frustumCulled = true;
  g.add(hermIM);
  _propModelPromises.push(mountHermHeads(g,hermIM,corner.seat,corner.faceScale));

  // 3. Grounded bronze tripod sacrificial braziers at major sanctuaries (ZERO floating cauldrons or opaque traffic cones!)
  const {geometry:brazierEmberGeo,material:emberMat}=festivalCoals();
  const pulse=sin(time.mul(3.2).add(positionWorld.x.mul(2.4)).add(positionWorld.z.mul(1.7)));
  emberMat.emissiveNode=color(0xff5714).mul(texture(emberMat.emissiveMap,uv()).r)
    .mul(float(.83).add(pulse.mul(.16)));
  const brazierSpots = [
    [12, -54, 0.0], [107, 152, 0.0],
  ];
  const brazierStoneGeo = mergeGeometries([
    boxG(1.18, 0.52, 1.18, 0, -0.10, 0), // buried stepped stone plinth (ZERO hovering on slopes!)
    boxG(0.92, 0.18, 0.92, 0, 0.24, 0),
  ], false);
  // Anchor the bronze feet to the cap while keeping the rim clear of
  // the ember surface. A brazier has a rolled lip without prize handles.
  const brazierBronzeGeo=festivalTripod(false).geometry().scale(.75,.65,.75).translate(0,.33,0);
  const brazierFlameGeo = fire('altar', { y: 1.33, bowl: 0.31 });
  for (const [x, z, yOff] of brazierSpots) {
    const y = propSurfaceY(x, z, yOff);
    const bg = new THREE.Group();
    bg.position.set(x, y, z);
    const ms = new THREE.Mesh(brazierStoneGeo, marble); ms.castShadow = false; ms.userData.castShadow = false; ms.receiveShadow = true;
    const mb = new THREE.Mesh(brazierBronzeGeo, bronze); mb.castShadow = false; mb.userData.castShadow = false; mb.receiveShadow = true;
    const me = new THREE.Mesh(brazierEmberGeo, emberMat); me.castShadow = false; me.userData.castShadow = false;
    const mf = new THREE.Mesh(brazierFlameGeo, fireMaterial()); mf.castShadow = false; mf.userData.castShadow = false;
    bg.add(ms, mb, me, mf);
    g.add(bg);
  }

  return g;
}

/**
 * Build weathered cracked limestone paving slabs, stepping stones & loose pebbles (~1,500 instances)
 * conforming tightly to local terrain slope across Acropolis, Agora, South Slope & Kerameikos!
 */
function buildWeatheredPavingAndPebbles() {
  const g = new THREE.Group();
  g.name = 'athens-weathered-paving-and-pebbles';
  const rnd = mulberry32(40607731);

  // Real rounded chamfered limestone flagstone geometry (D15; deep skirt so corners NEVER float on slopes!)
  const slabGeo = nonIdx(chamferBox(1.0, 0.34, 1.0, 0.032, 2));
  // Angular weathered limestone cobble/pebble
  const pebbleGeo = nonIdx(new THREE.DodecahedronGeometry(0.24, 0));
  pebbleGeo.scale(1.25, 0.52, 0.95);

  const slabMat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
  });
  slabMat.name = 'athens-weathered-flagstone-tsl';
  declareFinish(slabMat,{kind:'paving'});
  const wp = positionWorld;
  const crackN = mx_noise_float(wp.mul(1.85)).mul(0.5).add(0.5);
  const grainN = mx_noise_float(wp.mul(9.5)).mul(0.5).add(0.5);
  const crackLine = smoothstep(0.46, 0.50, abs(crackN.sub(0.5)));
  slabMat.colorNode = vec3(1.0, 0.98, 0.94).mul(float(0.78).add(grainN.mul(0.22))).mul(float(0.84).add(crackLine.mul(0.16)));
  slabMat.normalNode = bumpMap(grainN.mul(0.55).add(crackLine.mul(0.45)), float(0.55));
  slabMat.roughnessNode = clamp(float(0.86).add(grainN.sub(0.5).mul(0.12)), 0.74, 0.96);

  const pebbleMat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });
  pebbleMat.name = 'athens-loose-pebbles-tsl';
  declareFinish(pebbleMat,{kind:'stone'});
  pebbleMat.colorNode = vec3(1.0, 0.97, 0.92).mul(float(0.82).add(grainN.mul(0.20)));

  const slabs = [];
  const pebbles = [];

  const up = new THREE.Vector3(0, 1, 0);
  const nVec = new THREE.Vector3();
  const qSlope = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const M = new THREE.Matrix4();

  // Earthy, dusty sun-weathered Attic limestone tones that blend seamlessly into Poly Haven ground rock!
  const slabTints = [0x9e907a, 0x948570, 0xa89a82, 0x8d7f6a, 0x998b75, 0x867864];

  const pushSlab = (x, z, w, d, yaw, sink = 0.145) => {
    const y = heightAt(x, z);
    const [nx, ny, nz] = normalAt(x, z, 2.0);
    nVec.set(nx, ny, nz).normalize();
    qSlope.setFromUnitVectors(up, nVec);
    qYaw.setFromAxisAngle(up, yaw);
    qSlope.multiply(qYaw);
    P.set(x, y - sink, z);
    S.set(w, 1.0, d);
    M.compose(P, qSlope, S);
    slabs.push({ mat: M.clone(), hex: slabTints[Math.floor(rnd() * slabTints.length)] });
  };

  const inTheWay = (x, z) => !fantasy && (Object.values(ANCIENT_STREAMS).some(s => distToPolylineWithTangent(x, z, s.pts).dist < s.width * 0.5 + 2.5)
    || cityPlan().streets.some(s => distToPolylineWithTangent(x, z, s.pts).dist < s.width * 0.5 + 0.4));
  const pushPebble = (x, z, sc) => {
    // Cull pebbles on paved roads or inside monument/stoa footprints (kills floating boulder at (-305, -295) beside South Stoa I!)
    for (let i = 0; i < ANCIENT_ROADS.length; i++) {
      if (distToPolylineWithTangent(x, z, ANCIENT_ROADS[i].pts).dist < roadWidthAt(ANCIENT_ROADS[i],x,z) * 0.5 + 1.2) return;
    }
    if (x > -342 && x < -252 && z > -304 && z < -274) return; // South Stoa I & steps
    if (x > -425 && x < -372 && z > -525 && z < -456) return; // Stoa of Zeus & Royal Stoa paving
    if (reservedBy(x, z, 'pebbles')) return;
    const y = heightAt(x, z);
    P.set(x, y - 0.08 * sc, z);
    qYaw.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.25, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.25));
    S.set(sc * (0.8 + rnd() * 0.4), sc * (0.55 + rnd() * 0.35), sc * (0.8 + rnd() * 0.4));
    M.compose(P, qYaw, S);
    const hex = slabTints[Math.floor(rnd() * slabTints.length)];
    // None hangs over a dug stream bed or lies in a cleared street. Asked last,
    // so that the other stones keep their places.
    if (inTheWay(x, z)) return;
    pebbles.push({ mat: M.clone(), hex });
  };

  // No paving is attested before the two stoas: the square was beaten earth and
  // gravel. The loose tiles ran out in a ragged edge, so only the fantasy scene has them.
  if(fantasy)for (let gx = -391; gx <= -381; gx += 2.0) {
    for (let gz = -514; gz <= -460; gz += 2.0) {
      if (Math.hypot(gx + 348.6, gz + 468.1) < 8.5) continue;
      pushSlab(gx, gz, 1.98, 1.98, 0.18, 0.145);
    }
  }

  // 3. Small grounded weathered limestone pebbles & stone chips across natural dirt verges (ZERO giant floating boulders!)
  const pebbleZones = [
    { x0: -125, x1: 38, z0: -68, z1: 38, n: 180, sMin: 0.42, sMax: 0.88 },     // Acropolis summit
    { x0: -435, x1: -265, z0: -528, z1: -312, n: 220, sMin: 0.42, sMax: 0.92 }, // Classical Agora earth
    { x0: 35, x1: 185, z0: 75, z1: 195, n: 110, sMin: 0.45, sMax: 0.95 },       // South Slope earth
    { x0: -910, x1: -610, z0: -960, z1: -690, n: 130, sMin: 0.45, sMax: 0.95 }, // Dipylon Gate & Kerameikos
  ];
  for (const pz of pebbleZones) {
    for (let i = 0; i < pz.n; i++) {
      const x = pz.x0 + rnd() * (pz.x1 - pz.x0);
      const z = pz.z0 + rnd() * (pz.z1 - pz.z0);
      pushPebble(x, z, pz.sMin + rnd() * (pz.sMax - pz.sMin));
    }
  }

  const col = new THREE.Color();
  const slabIM = new THREE.InstancedMesh(slabGeo, slabMat, Math.max(1,slabs.length));
  slabIM.count = slabs.length;
  slabIM.name = 'athens-weathered-flagstones';
  standable(slabIM);
  slabIM.receiveShadow = true;
  slabIM.castShadow = false;
  slabIM.userData.castShadow = false;
  slabs.forEach((s, i) => {
    slabIM.setMatrixAt(i, s.mat);
    col.setHex(s.hex);
    slabIM.setColorAt(i, col);
  });
  slabIM.instanceMatrix.needsUpdate = true;
  if(slabIM.instanceColor)slabIM.instanceColor.needsUpdate = true;

  const pebbleIM = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbles.length);
  pebbleIM.name = 'athens-loose-pebbles';
  declareRole(pebbleIM,{mirrored:false});
  pebbleIM.receiveShadow = true;
  pebbleIM.castShadow = false;
  pebbleIM.userData.castShadow = false;
  pebbles.forEach((p, i) => {
    pebbleIM.setMatrixAt(i, p.mat);
    col.setHex(p.hex);
    pebbleIM.setColorAt(i, col);
  });
  pebbleIM.instanceMatrix.needsUpdate = true;
  pebbleIM.instanceColor.needsUpdate = true;

  if(slabs.length)g.add(slabIM);
  g.add(pebbleIM);
  return g;
}

// Treat the trellis and the furniture as solid even off camera. Vine
// cutouts use the same alpha mask in the shadow pass and the eye pass.
function arborBatch(part,geometry,material,count){
  const mesh=new THREE.InstancedMesh(geometry,material,count);
  mesh.name='agora:arbor-'+part;
  mesh.userData.staticPlacements=true;
  mesh.castShadow=mesh.userData.castShadow=mesh.receiveShadow=true;
  return mesh;
}

// The trees were there first: a shopkeeper sets his posts up beside one, a few
// paces along the front, and looks for another street if there is no room.
function besideTrees(p){
  const c=Math.cos(p.ry),n=Math.sin(p.ry);
  for(const d of [0,.8,-.8,1.6,-1.6,2.4,-2.4,3.4,-3.4,4.5,-4.5]){
    const x=p.x+c*d,z=p.z-n*d,y=propSurfaceY(x,z);
    if(treeIn({cx:x,cz:z,halfW:1.45*p.scaleX,halfD:1.2*p.scaleZ,rotY:p.ry,minY:y+.2,maxY:y+3.4})||d&&onPlannedGround({x,z,yaw:p.ry,w:2.4,d:2.1}))continue;
    p.x=x;p.z=z;return true;
  }
  return false;
}

/**
 * Build Living Urban & Sanctuary Civic Props:
 *   - Carved Pentelic marble civic benches (exedrai) along Stoa of Zeus, Royal Stoa, Panathenaic Way & Acropolis
 *   - Giant terracotta olive-oil pithoi & stacked wine amphora clusters
 *   - Woven Mediterranean market rugs & carpets laid flush on stone/earth
 *   - Shaded timber pergola trellises draped with grape vines
 *   - Inscribed Pentelic marble decree stelai with pediments (Royal Stoa, Acropolis, Kerameikos)
 *   - Tight street-front shop awnings & overhead shade banners along dense 406 BCE avenues!
 */
function buildUrbanCivicProps(dyers,ground,roads,propPools,marketGround) {
  const g = new THREE.Group();
  g.name = 'athens-urban-civic-props';
  const rnd = mulberry32(40608821);

  const marble = marbleMaterial({ variant: 'pentelic',vertexColors:true, weatheredTrim: true });
  const timber = marbleMaterial({ variant: 'timber' });
  const terracotta = firedClay(0xbb724a);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // ---- 1. CARVED MARBLE CIVIC BENCHES (EXEDRAI) ----
  const benchSpots = [
    ...agoraSeats,
    ...roadsideSeats,
    ...southernSeats,
    ...summitSeats,
    ...theatreSeats,
  ];
  const benchIM = new THREE.InstancedMesh(civicBench(), marble, benchSpots.length);
  benchIM.name = 'athens-civic-benches';
  benchIM.castShadow = true;
  benchIM.userData.castShadow = true;
  benchIM.userData.staticPlacements = true;
  benchIM.receiveShadow = true;
  benchSpots.forEach((b, i) => {
    const floor=civicSeats.includes(b)?marketGround:b.agora?ground:propSurfaceY;
    dummy.position.set(b.x,floor(b.x,b.z),b.z);
    dummy.rotation.set(0, b.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    benchIM.setMatrixAt(i, dummy.matrix);
  });
  benchIM.instanceMatrix.needsUpdate = true;
  g.add(benchIM);

  // ---- 2. HUMAN-SCALE TERRACOTTA OLIVE-OIL PITHOI & STACKED WINE AMPHORAE ----
  const pithosGeo=storagePithos(),amphGeo=transportAmphora();
  const jarGround=agoraSurface(roads,marketGround,['athens-road-junction-aprons']);

  const pithosSpots = [];
  const extraAmphSpots = [];
  const agoraAmphorae=[],sellers=[...marketPitches().stalls,...stripedStalls,...agoraCounters,...potteryTables];
  const addJarCluster = (cx, cz, nPithoi, nAmph, fixedFeet=false) => {
    for (let k = 0; k < nPithoi; k++) {
      const a = (k / Math.max(1, nPithoi)) * Math.PI * 2 + rnd() * 0.6;
      const r = 0.42 + rnd() * 0.85;
      pithosSpots.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, sc: 0.78 + rnd() * 0.22, ry: rnd() * Math.PI * 2 });
    }
    for (let k = 0; k < nAmph; k++) {
      const a = rnd() * Math.PI * 2;
      const r = 0.35 + rnd() * 1.4;
      extraAmphSpots.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, sc: 0.76 + rnd() * 0.22, ry: rnd() * Math.PI * 2, tilt: rnd() < 0.2 ? 0.20 : 0 });
    }
    if(!fantasy&&!fixedFeet&&cx>-440&&cx<-240&&cz>-550&&cz<-290){
      // Preserve the seeded sequence for every later street. Use the
      // turned storage jars and handled forms already in the market.
      const {jars,handled}=fitAgoraJars(pithosSpots.splice(-nPithoi),extraAmphSpots.splice(-nAmph),marketGround);
      // Stock stands by the stall it belongs to. A group that the seed threw onto the open square is left out.
      if(!sellers.some(s=>Math.hypot(s.x-cx,s.z-cz)<7.5))return;
      propPools.barrels.push(...jars);
      agoraAmphorae.push(...handled);
    }
  };

  // Use the same four and five seeded draws per vessel as addJarCluster
  // so the other districts retain their placements. Stamp each foot
  // against its own patch of ground along the slope.
  for(const store of summitStores){
    const {back,front}=storeLayout(store);
    for(const [x,z] of back){
      const sc=.81+rnd()*.16,ry=rnd()*Math.PI*2,closed=rnd()<.62;
      const item={x,z,y:propSurfaceY(x,z,-.018),sc:sc+rnd()*.015,ry};
      if(fantasy)pithosSpots.push(item);
      else (closed?propPools.barrels2:propPools.barrels).push(item);
    }
    for(const [x,z] of front){
      const sc=.72+rnd()*.17,ry=rnd()*Math.PI*2,tilt=(rnd()-.5)*.065;
      extraAmphSpots.push({x:x+(rnd()-.5)*.022,z:z+(rnd()-.5)*.022,sc,ry,tilt});
    }
  }
  const jarClusters = [
    [-34, -52, 2, 4], [24, -44, 2, 4],
    // Stoa of Zeus & Royal Stoa perimeter (View 4 — tucked cleanly at edges, NOT cluttering mid-walkway!)
    [-382, -496, 2, 4], [-378, -464, 2, 4],
    [-392, -448, 2, 4],
    // The old group ran through the Tyrannicides pedestal. Lay out six
    // feet beside the pottery stall, clear of the guy ropes and the steps.
    [-369, -454, 2, 4, [
      [-369.85,-455.13],[-369.29,-454.82],
      [-369.91,-454.52],[-369.65,-454.02],[-369.02,-454.25],[-368.68,-454.77],
    ]],
    // Central & South Agora market clusters (View 3!)
    [-345, -398, 4, 7], [-318, -365, 3, 6], [-292, -315, 4, 6], [-385, -342, 3, 5],
    [-419.9, -340, 3, 5], [-268, -296, 3, 5],
    // Theatre of Dionysus & South Slope festival forecourt (View 6!)
    [72, 134, 3, 5], [116, 138, 3, 5], [138, 128, 2, 4], [84, 158, 2, 4], [122, 162, 2, 4],
    // Dipylon & Sacred Gates Kerameikos potteries (View 9!)
    [-695, -778, 4, 7], [-745, -748, 4, 6,sacredPottery.jars], [...kerameikosFurnishings.jars, 3, 5],
  ];
  for(const [cx,cz,np,na,feet] of jarClusters){
    addJarCluster(cx,cz,np,na,!!feet);
    if(cx===122&&cz===162){
      // Reserve the draws here. The six jars use the actual stair orientation
      // and the south apron surface in festivalOfferings.
      pithosSpots.length-=np;
      extraAmphSpots.length-=na;
      continue;
    }
    if(!feet){
      fitCourtJars(cx,cz,[...pithosSpots.slice(-np),...extraAmphSpots.slice(-na)],jarGround);
      continue;
    }
    // Keep the colour and scale draws aligned with every later district.
    const vessels=[...pithosSpots.slice(-np),...extraAmphSpots.slice(-na)];
    vessels.forEach((item,i)=>{
      [item.x,item.z]=feet[i];
      if(feet===sacredPottery.jars)item.y=jarGround(item.x,item.z)-.009;
      item.tilt=0;
    });
  }

  // Pack street-front shop amphora clusters along dense arterial roads (Panathenaic Way, Marble Workers, Tripods)
  for (const rid of ['panathenaic_way', 'street_of_marble_workers', 'street_of_tripods', 'peripatos']) {
    const rd = ANCIENT_ROADS.find((r) => r.id === rid);
    if (!rd) continue;
    const runs = rd.frontages ?? rd.pts;
    for (let s = 0; s < runs.length - 1; s++) {
      const [x0, z0] = runs[s];
      const [x1, z1] = runs[s + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const nx = -(z1 - z0) / Math.max(segLen, 1e-4);
      const nz = (x1 - x0) / Math.max(segLen, 1e-4);
      const nStops = Math.max(1, Math.floor(segLen / 34));
      for (let k = 0; k < nStops; k++) {
        const t = (k + 0.3 + rnd() * 0.4) / nStops;
        const side = k % 2 === 0 ? 1 : -1;
        const d = roadWidthAt(rd,x0+(x1-x0)*t,z0+(z1-z0)*t) * 0.5 + 1.6;
        let x=x0+(x1-x0)*t+nx*side*d,z=z0+(z1-z0)*t+nz*side*d;
        if(rid==='panathenaic_way'&&x>-444&&x<-305&&z>-550&&z<-410){
          const {dist,tx,tz}=distToPolylineWithTangent(x,z,rd.pts);
          // Adjacent output stations still use the original frontage seed.
          // Move the entire group of vessels together beyond the verge.
          if(dist<7.8){
            const nearer=distToPolylineWithTangent(x+.02*tz,z-.02*tx,rd.pts).dist<dist;
            const step=nearer?7.8+dist:7.8-dist;
            x+=tz*step;
            z-=tx*step;
          }
        }
        const count=pithosSpots.length;
        addJarCluster(x,z,1,3);
        if(pithosSpots.length===count)continue; // already fitted by the Agora market
        if(rid==='street_of_marble_workers'){
          // Move the feet after drawing all dimensions and rotations.
          // The next district must consume the same random sequence.
          const store=workshopStore(s,k);
          if(store){
            Object.assign(pithosSpots.at(-1),store[0]);
            for(let j=0;j<3;j++)Object.assign(extraAmphSpots.at(j-3),store[j+1],{tilt:0});
          }
        }
        fitStreetJars(rid,s,k,Math.atan2(-nx*side,-nz*side),pithosSpots,extraAmphSpots,jarGround);
      }
    }
  }

  const pithosIM = new THREE.InstancedMesh(pithosGeo, terracotta, pithosSpots.length);
  pithosIM.name = 'athens-terracotta-pithoi';
  declareRole(pithosIM,{look:'streetJar'});
  pithosIM.castShadow=pithosIM.userData.castShadow=true;
  pithosIM.userData.staticPlacements=true;
  pithosIM.receiveShadow = true;
  pithosSpots.forEach((p, i) => {
    dummy.position.set(p.x, p.y??propSurfaceY(p.x, p.z, -0.02), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(p.sc, p.height??p.sc, p.sc);
    dummy.updateMatrix();
    pithosIM.setMatrixAt(i, dummy.matrix);
    pithosIM.setColorAt(i,p.firing?col.fromArray(p.firing):col.setHex([0xd2cab3,0xd7a590,0xffe3c0,0xa88977][i%4]));
  });
  pithosIM.instanceMatrix.needsUpdate = true;

  const extraAmphIM = new THREE.InstancedMesh(amphGeo, terracotta, extraAmphSpots.length);
  extraAmphIM.name = 'athens-street-amphorae';
  declareRole(extraAmphIM,{shadow:'always',look:'streetJar'});
  extraAmphIM.castShadow=extraAmphIM.userData.castShadow=true;
  extraAmphIM.userData.staticPlacements=true;
  extraAmphIM.receiveShadow = true;
  extraAmphSpots.forEach((a, i) => {
    dummy.position.set(a.x, a.y??propSurfaceY(a.x, a.z, -0.02), a.z);
    dummy.rotation.set(a.tilt, a.ry, 0);
    dummy.scale.set(a.sc, a.height??a.sc, a.sc);
    dummy.updateMatrix();
    extraAmphIM.setMatrixAt(i, dummy.matrix);
    extraAmphIM.setColorAt(i,a.firing?col.fromArray(a.firing):col.setHex([0xfff2db,0xe3c5ac,0xb99a82,0xe4ae89,0xf1ebe0][i%5]));
  });
  extraAmphIM.instanceMatrix.needsUpdate = true;
  g.add(pithosIM, extraAmphIM);
  addStreetSlip(g,pithosIM,pithosSpots,true);
  addStreetSlip(g,extraAmphIM,extraAmphSpots,false);
  if(agoraAmphorae.length){
    const jars=new THREE.InstancedMesh(handledAmphora(),terracotta,agoraAmphorae.length);
    jars.name='agora:transport-amphorae';
    declareRole(jars,{look:'streetJar'});
    jars.castShadow=jars.receiveShadow=jars.userData.castShadow=true;
    jars.userData.staticPlacements=true;
    for(const [i,{x,y,z,sc,ry}] of agoraAmphorae.entries()){
      dummy.position.set(x,y,z);
      dummy.rotation.set(0,ry,0);
      dummy.scale.set(sc,sc*1.035,sc);
      dummy.updateMatrix();
      jars.setMatrixAt(i,dummy.matrix);
      const firing=.87+.13*Math.sin(ry+x);
      col.setRGB(firing,firing*(.95+.08*Math.cos(ry+z)),firing*(.93+.08*Math.sin(ry+z)));
      jars.setColorAt(i,col);
    }
    g.add(jars);
  }

  // Reserve the old 19 pairs of dimensions so later seeded props keep
  // their places even when the number of cloth stalls changes.
  const sizes = Array.from({length:19},()=>[2.25+.61*rnd(),1.26+.41*rnd()]);
  const rugMat = createWovenCanvasMaterial({ animateBreeze: false, sssGain: 0 });
  rugMat.name = 'athens-woven-market-rugs-tsl';
  declareFinish(rugMat,{kind:'cloth'});
  rugMat.vertexColors = true;
  const rugs = new THREE.Mesh(dyersRugs(dyers,sizes,ground,roads),rugMat);
  rugs.name = 'athens-woven-market-rugs';
  rugs.userData.castShadow = false;
  rugs.receiveShadow = true;
  g.add(rugs);

  // ---- 4. SHADED TIMBER PERGOLA TRELLISES WITH DRAPED GRAPE VINES (Views 3, 4, 6!) ----
  const {frame:pergolaFrameGeo,foliage:pergolaVineGeo}=grapeTrellis();
  const vineMat = createGrapeVineLeafMaterial();
  vineMat.vertexColors=true;

  const pergolaSpots = [
    { x: -378, z: -454, ry: 0.18 }, // South of Stoa of Zeus (View 4 left!)
    { x: -343, z: -512, ry: 0.35 }, // North of Royal Stoa (View 4 right!)
    { x: -366, z: -432, ry: 0.12 }, // West Agora (View 3!)
    { x: -322, z: -348, ry: -0.20 }, // Central Agora wine terrace (View 3!)
    meliteStreet.arbor,
    { x: -282, z: -308, ry: 0.05 }, // South Stoa I terrace (View 3!)
    { x: 64, z: 130, ry: 0.32 },    // Theatre of Dionysus wine arbor west (View 6!)
    { x: 126, z: 148, ry: -0.28 },  // Theatre of Dionysus festival arbor east (View 6!)
    { x: -712, z: -762, ry: 0.80 }, // Inside Dipylon Gate tavern pergola (View 9!)
  ];
  const pergFrameIM=arborBatch('frame',pergolaFrameGeo,timber,pergolaSpots.length);
  const pergVineIM=arborBatch('leaves',pergolaVineGeo,vineMat,pergolaSpots.length);
  pergolaSpots.forEach((p, i) => {
    dummy.position.set(p.x, propSurfaceY(p.x, p.z), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pergFrameIM.setMatrixAt(i, dummy.matrix);
    pergVineIM.setMatrixAt(i, dummy.matrix);
  });
  pergFrameIM.instanceMatrix.needsUpdate = true;
  pergVineIM.instanceMatrix.needsUpdate = true;
  g.add(pergFrameIM, pergVineIM);

  // Public stones: a buried socket, a pitched crown and rows cut into the
  // face. Places and their number are scenic. What each says is explained at
  // publicStones. Boundary stones elsewhere stay as short as they are.
  const steleSpots = [
    // Before the Stoa of Zeus and along the west side. Drakon's law and its
    // two neighbours stand by the Royal Stoa itself (agora-stoa-terrace.js).
    [-379.8, -499.6, 1.72, 'antiochis'], [-380.8, -494.9, 1.78, 'leontis'], [-388, -474, 1.75, 'leontis'], [-386, -464, 1.75, 'antiochis'],
    [-378.6, -501.2, 1.88, 'leontis'], [-370.1, -481.1, 0.42, 'antiochis'], [-356, -462, -0.35, 'antiochis'], [-344, -474, 0.55, 'leontis'],
    // By the Council House, which kept the lists of the first fruits (IG I³ 78). A copy of the decree here is a guess.
    [-396, -418, 1.65, 'firstFruits'], [-398, -406, 1.68, 'antiochis'], [-352, -342, 0.25, 'leontis'], [-305, -298, 0.02, 'antiochis'],
    // The fallen of two tribes, on the road through the public cemetery.
    ...roadsideMarkers.map((p,i)=>[...p,i%2?'kekropis':'erechtheis']),
    // Victors' stones in the sanctuary of Dionysos.
    [76, 142, 0.15, 'boys'], [90, 154, 0.05, 'men'], [106, 156, -0.12, 'boys'], [118, 142, -0.18, 'men'], [130, 146, -0.25, 'boys'], [68, 152, 0.35, 'men'],
  ];
  const publicMarble = marbleMaterial({ variant: 'pentelic', tint: 0xe2d8c4, roughness: 0.80, vertexColors:true, coursing:0 });
  const steleCol = new THREE.Color();
  const steleTints = [0xf4ecdd, 0xe6dccb, 0xdcd2c0, 0xf8f1e4, 0xd8cebc];
  // Reserve the former three summit stones' transforms and tint slots
  // so the Agora, Kerameikos and theatre retain their variations.
  for(let i=0;i<3*6;i++)rnd();
  const stelai=new Map();
  steleSpots.forEach(([x, z, ry, text], i) => {
    // Heights differ, but a stone keeps its proportions: the letters are cut
    // on squares.
    const wide = rnd(), tall = rnd(), thick = rnd();
    const size = 0.76 + tall * 0.24;
    const y=x===-370.1 ? ringBed(marketGround,x,z,.49)-.012 : propSurfaceY(x,z);
    dummy.position.set(x,y,z);
    dummy.rotation.set((rnd() - 0.5) * 0.03, ry + (rnd() - 0.5) * 0.14, (rnd() - 0.5) * 0.03);
    dummy.scale.set(size*(1+.07*wide), size, size*(.94+.14*thick));
    dummy.updateMatrix();
    if(!stelai.has(text))stelai.set(text,[]);
    stelai.get(text).push([dummy.matrix.clone(),steleTints[(i+3) % steleTints.length]]);
  });
  for(const [text,places] of stelai){
    const im = new THREE.InstancedMesh(markerStone(false,publicStones[text]), publicMarble, places.length);
    im.name = 'athens-decree-stelai:'+text;
    declareRole(im,{shadow:'always'});
    im.castShadow = im.userData.castShadow = false;
    im.receiveShadow = true;
    places.forEach(([pose,tint],i)=>{im.setMatrixAt(i,pose);im.setColorAt(i,steleCol.setHex(tint))});
    im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    g.add(im);
  }

  // The two theatre store tables and boxes share one batch but follow
  // the slope at every leg. The east pitch stays behind the awning.
  const stores=new THREE.Mesh(festivalStores(marketGround),timber);
  stores.name='athens-wooden-crate-tables';
  stores.castShadow=stores.receiveShadow=true;
  g.add(stores);

  // ---- 6. TIGHT STREET-FRONT SHOP AWNINGS ALONG DENSE 406 BCE AVENUES ----
  const awningFrameGeo = vendorFrame();
  const awningCanopyGeo = vendorShade();
  const awningMat = createWovenCanvasMaterial({ animateBreeze: true });
  awningMat.vertexColors = true;
  const pitches = [];
  for (const rid of ['panathenaic_way', 'street_of_marble_workers', 'street_of_tripods', 'peripatos']) {
    const rd = ANCIENT_ROADS.find((r) => r.id === rid);
    if (!rd) continue;
    const runs = rd.frontages ?? rd.pts;
    for (let s = 0; s < runs.length - 1; s++) {
      const [x0, z0] = runs[s];
      const [x1, z1] = runs[s + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      const nx = -dz / Math.max(segLen, 1e-4);
      const nz = dx / Math.max(segLen, 1e-4);
      const nAwn = Math.max(1, Math.floor(segLen / 30));
      for (let k = 0; k < nAwn; k++) {
        const t = (k + 0.25 + rnd() * 0.5) / nAwn;
        const side = (s + k) % 2 === 0 ? 1 : -1;
        const setback = roadWidthAt(rd,x0+dx*t,z0+dz*t) * 0.5 + 2.6;
        const wx = x0 + dx * t + nx * side * setback;
        const wz = z0 + dz * t + nz * side * setback;
        // Keep Acropolis summit, Peripatos/Tripods hero doorways & stairs, Melite G03 lane, Eridanos/Ilissos streams, Shot 05/06/07 sightlines & monuments clear!
        if (Math.hypot(wx + 26, wz + 18) < 150) continue;
        if (wx > 160 && wx < 248 && wz > -36 && wz < 98) continue; // Keep all 8 Tripods hero doorways & stairs 100% clear!
        if (Math.hypot(wx + 546, wz + 112) < 32) continue; // Keep G03 Melite steep lane & stairs 100% clear of bare awnings!
        if (Math.hypot(wx - 158, wz + 222) < 18) continue; // Keep Shot 05 Kydathenaion foreground clear!
        if (Math.hypot(wx + 455, wz + 558) < 28) continue; // Keep Shot 07 Panathenaic/Eridanos crossing clear!
        if (distToPolylineWithTangent(wx, wz, ANCIENT_STREAMS.eridanos.pts).dist < 9.5) continue;
        if (distToPolylineWithTangent(wx, wz, ANCIENT_STREAMS.ilissos.pts).dist < 11.0) continue;
        if (Math.hypot(wx + 348, wz + 478) < 36) continue;
        if (Math.hypot(wx + 378, wz + 468) < 16) continue;
        if (Math.hypot(wx + 382, wz + 444) < 16) continue;
        if (Math.hypot(wx + 348.6, wz + 468.1) < 16) continue;
        let nearMon = false;
        for (const m of Object.values(MONUMENTS_406BCE)) {
          if (Math.hypot(wx - m.enu[0], wz - m.enu[1]) < 16) { nearMon = true; break; }
        }
        if (nearMon) continue;
        const bend=rid==='panathenaic_way'&&wx>-426&&wx<-410&&wz<-532;
        pitches.push(bend?{x:-414,z:-542.7,ry:.04}:
          {x:wx,z:wz,ry:Math.atan2(-nx*side,-nz*side),workshop:rid==='street_of_marble_workers'&&wz<-135&&wx>-552});
      }
    }
  }
  const awningSpots=pitches.map((a,i)=>fitStreetCounter(a,i,rnd)).filter(Boolean)
    .filter(p=>!onPlannedGround({x:p.x,z:p.z,yaw:p.ry,w:2.4,d:2.1})).filter(besideTrees);
  workshopApron(g,jarGround,[...pithosSpots,...extraAmphSpots],awningSpots,showApproaches&&approachTexture().image);
  if(showApproaches){
    const plan=approachTexture();
    wearTripods(plan.image,awningSpots);
    plan.needsUpdate=true;
  }
  if (awningSpots.length > 0) {
    const awningPalette = [0x8f2d28, 0x1e4675, 0xcf9532, 0x245c50, 0xede4d0, 0x9c322c];
    const awningFrameIM = new THREE.InstancedMesh(awningFrameGeo, timber, awningSpots.length);
    const awningIM = new THREE.InstancedMesh(awningCanopyGeo, awningMat, awningSpots.length);
    awningFrameIM.name = 'athens-streetfront-awning-frames';
    declareRole(awningFrameIM,{shadow:'street',cull:'counter',look:'vendorFrame'});
    awningIM.name = 'athens-streetfront-awnings';
    declareRole(awningIM,{shadow:'street',cull:'counter',look:'vendorShade'});
    awningFrameIM.castShadow = awningFrameIM.receiveShadow = true;
    awningIM.castShadow = awningIM.receiveShadow = true;
    const workshopTables=[],vendorTables=[];
    g.userData.vendorObstacles=[];
    awningSpots.forEach((a, i) => {
      dummy.position.set(a.x, propSurfaceY(a.x, a.z), a.z);
      dummy.rotation.set(0, a.ry, 0);
      dummy.scale.set(a.scaleX,1,a.scaleZ);
      dummy.updateMatrix();
      awningFrameIM.setMatrixAt(i, dummy.matrix);
      awningIM.setMatrixAt(i, dummy.matrix);
      (a.workshop?workshopTables:vendorTables).push(dummy.matrix.clone());
      g.userData.vendorObstacles.push(...vendorObstacles(dummy.matrix));
      col.setHex(awningPalette[a.index % awningPalette.length]);
      awningIM.setColorAt(i, col);
    });
    awningFrameIM.instanceMatrix.needsUpdate = true;
    awningIM.instanceMatrix.needsUpdate = true;
    awningIM.instanceColor.needsUpdate = true;
    awningFrameIM.computeBoundingSphere(); awningFrameIM.frustumCulled = true;
    awningIM.computeBoundingSphere(); awningIM.frustumCulled = true;
    g.add(awningFrameIM, awningIM);
    addWorkshopTables(g,workshopTables);
    addVendorStocks(g,vendorTables);
  }

  return g;
}

/**
 * Build AAA Agora Plaza Edge Architecture (V4) & Sanctuary Details (V2, V4, V6, V9):
 *   - Bevelled limestone curbstones, stepped transition blocks & carved rainwater drainage gutter (V4)
 *   - Inscribed Marble Boundary Stone (Horos) & Stone Public Wellhead with Timber A-frame + Bronze Pulley (V4)
 *   - Carved Marble Water Basins (Perirrhanteria) with reflective water bowls (V2, V4, V6, V9)
 *   - Stone Votive Altars draped with Festive Floral Garlands (V2, V4, V6, V9)
 *   - Stacked Marble Construction Column Drums & Masons' Ashlar Blocks at minor sanctuary edges (V2, V6)
 */
function buildAgoraPlazaEdgeAndSanctuaryProps(propPools,marketGround) {
  const g = new THREE.Group();
  g.name = 'athens-plaza-edge-and-sanctuary-props';
  const rnd = mulberry32(40605591);

  const marble = marbleMaterial({ variant: 'pentelic', weatheredTrim: true });
  const poros = marbleMaterial({ variant: 'poros' });
  const timber = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const dummy = new THREE.Object3D();

  // ---- 1. BEVELLED LIMESTONE CURBSTONES, STEPPED TRANSITION BLOCKS & CARVED DRAINAGE GUTTER (V4) ----
  const curbGeo = mergeGeometries([
    // Main bevelled limestone curbstone block
    boxG(0.62, 0.44, 1.94, 0, 0.04, 0),
    boxG(0.50, 0.10, 1.92, 0, 0.28, 0),
    // Stepped transition apron block on plaza side
    boxG(0.46, 0.24, 1.90, 0.50, -0.06, 0),
    // Recessed carved stone drainage gutter lip on outer road side
    boxG(0.14, 0.22, 1.94, -0.58, -0.08, 0),
    boxG(0.36, 0.12, 1.94, -0.44, -0.14, 0),
  ], false);

  const curbSpots = [];
  // This kerb edged the flags before the two stoas. Its blocks each turn on their
  // own centre, which reads as a saw edge, so it goes with the flags (fantasy only).
  if (fantasy) for (let gz = -514; gz <= -460; gz += 1.88) {
    if (Math.hypot(-380 + 348.6, gz + 468.1) < 8.5) continue;
    curbSpots.push({ x: -380.2, z: gz, ry: 0.16 });
  }
  const curbIM = new THREE.InstancedMesh(curbGeo, poros, Math.max(1,curbSpots.length));
  curbIM.name = 'agora-bevelled-curbstones-gutter';
  curbIM.castShadow = false;
  curbIM.userData.castShadow = false;
  curbIM.receiveShadow = true;
  curbSpots.forEach((c, i) => {
    dummy.position.set(c.x, heightAt(c.x, c.z), c.z);
    dummy.rotation.set(0, c.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    curbIM.setMatrixAt(i, dummy.matrix);
  });
  curbIM.instanceMatrix.needsUpdate = true;
  if (curbSpots.length) g.add(curbIM);

  addPublicWells(g,marketGround,{marble,timber,bronze});

  // ---- 3. CARVED MARBLE WATER BASINS (PERIRRHANTERIA) AT SANCTUARY ENTRANCES (V2, V4, V6, V9) ----
  const {body:basinGeo,surface:waterDiskGeo}=turnedBasin(true);
  const waterMat=createCalmWaterMaterial(0x283e42,0x16262a,.20);
  const bowlStone=marbleMaterial({variant:'pentelic',vertexColors:true,weatheredTrim:true});
  const basinSpots = washingBasins;
  const basinIM = new THREE.InstancedMesh(basinGeo, bowlStone, basinSpots.length);
  const waterIM = new THREE.InstancedMesh(waterDiskGeo, waterMat, basinSpots.length);
  basinIM.name='civic:washing-basins';
  declareRole(basinIM,{cull:'standing'});
  waterIM.name='civic:washing-water';
  basinIM.castShadow=basinIM.receiveShadow=true;
  waterIM.castShadow = false; waterIM.userData.castShadow = false;
  basinSpots.forEach(([x, z], i) => {
    const y=x>0||x===-374.5?marketGround(x,z):propSurfaceY(x,z);
    dummy.position.set(x,y,z);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    basinIM.setMatrixAt(i, dummy.matrix);
    waterIM.setMatrixAt(i, dummy.matrix);
  });
  basinIM.instanceMatrix.needsUpdate = true;
  waterIM.instanceMatrix.needsUpdate = true;
  g.add(basinIM, waterIM);

  // ---- 4. STONE VOTIVE ALTARS WITH FESTIVE FLORAL GARLANDS (V2, V4, V6, V9) ----
  const altarStoneGeo = mergeGeometries([
    boxG(1.56, 0.22, 1.12, 0, 0.11, 0),
    boxG(1.24, 0.92, 0.86, 0, 0.68, 0),
    boxG(1.48, 0.18, 1.04, 0, 1.22, 0),
    // Corner acroteria bolsters on altar top
    nonIdx(new THREE.CylinderGeometry(0.11, 0.11, 0.96, 8).rotateX(Math.PI / 2).translate(-0.62, 1.38, 0)),
    nonIdx(new THREE.CylinderGeometry(0.11, 0.11, 0.96, 8).rotateX(Math.PI / 2).translate(0.62, 1.38, 0)),
  ], false);
  // Festoons; below them each long side carries a carved picture (world/base-reliefs.js).
  const garlandGeo = mergeGeometries([
    nonIdx(new THREE.TorusGeometry(0.36, 0.032, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, 1.02, 0.45)),
    nonIdx(new THREE.TorusGeometry(0.36, 0.032, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, 1.02, -0.45)),
  ], false);
  const garlandMat = new THREE.MeshStandardNodeMaterial({ color: 0x52563d, roughness: 0.62, metalness: 0.35 });

  const altarSpots = [
    [-106, -34, 0.15], [-68, -32, 0.10], [-20, -40, -0.12], // Acropolis Panathenaic Way (V2!)
    [82, 144, 0.25], [116, 146, -0.22],                      // Theatre of Dionysus (V6!)
    ...roadsideAltars,
  ];
  const altarIM = new THREE.InstancedMesh(altarStoneGeo, marble, altarSpots.length);
  const garlandIM = new THREE.InstancedMesh(garlandGeo, garlandMat, altarSpots.length);
  altarIM.castShadow = true; altarIM.receiveShadow = true;
  garlandIM.castShadow = false; garlandIM.userData.castShadow = false;
  altarSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    altarIM.setMatrixAt(i, dummy.matrix);
    garlandIM.setMatrixAt(i, dummy.matrix);
    altarPictures({x,y:dummy.position.y,z,yaw:ry},g);
  });
  altarIM.instanceMatrix.needsUpdate = true;
  garlandIM.instanceMatrix.needsUpdate = true;
  g.add(altarIM, garlandIM);
  addForecourtAltars(g,marketGround);

  // ---- 5. STACKED MARBLE CONSTRUCTION DRUMS & MASONS' BLOCKS AT MINOR SANCTUARY EDGES (V2, V6) ----
  g.add(...buildMasons(heightAt,marble,timber),
    ...buildTheatreMasons(marketGround,marble,timber,g.userData.stoneObstacles));

  // ---- 6. CURATED HERO POLY HAVEN 3D PROPS TUCKED CLEANLY BY STALLS & WELLHEAD (ZERO RANDOM LONE POTS!) ----
  if (propPools) {
    for(const pitch of potteryTables){
      const {table,vase,foot:[x,z]}=marketTable(pitch,marketGround);
      propPools.tables.push(table);
      propPools.smallVases.push(vase);
      propPools.barrels.push({x,y:ringBed(marketGround,x,z,.14),z,ry:pitch.ry+.5,sc:.88});
    }
    const heroBarrels = [
      [-369.26, -481.98, 0.8], // Leave the well step and both buckets clear.
      [78, 136, 0.5], [119.32, 141.9, 1.8],
      [-700, -782, 0.9], [...sacredPottery.store, 2.2],
    ];
    const storeBed=(x,z)=>x>-410&&x<-240&&z>-530&&z<-290
      ? ringBed(marketGround,x,z,.14) : propSurfaceY(x,z);
    for (const [x, z, ry] of heroBarrels) {
      propPools.barrels.push({ x, y: storeBed(x,z), z, ry, sc: 0.90 + rnd() * 0.12 });
    }
    const heroVases = [
      ...summitStores.map(store=>storeLayout(store).painted),
      // V4 tucked beside wellhead & Stoa table (NO random lone vases on empty cobbles!)
      [-369.26, -483.77, 0.6], [-374.8, -479.2, 1.1],
      // V6 Theatre of Dionysus & V9 Kerameikos potteries
      [74, 138, 0.5], [114, 140, 1.7], [-696, -776, 0.9], [-684.9, -804.3, 1.4], [...sacredPottery.vase, 2.4],
    ];
    for (const [x, z, ry] of heroVases) {
      const [sx,sz]=x===-374.8?[-373.12,-479.8]:[x+.52,z+.32];
      propPools.antiqueVases.push({ x, y: storeBed(x,z), z, ry, sc: 0.92 + rnd() * 0.20 });
      propPools.smallVases.push({x:sx,y:storeBed(sx,sz),z:sz,ry:ry+1.1,sc:.84+rnd()*.2});
    }
  }

  return g;
}

// A conjectural, unfenced support for the earlier civic notice monument.
// Keep the courses level as the ground falls away towards the north.
export function buildEarlierHeroesBase(poros, marble, boards=publicNotices(), timber) {
  const {cx,cz,width,length,bottomY,grade,topY,bays} = earlierHeroesPlan(heightAt);
  const g = new THREE.Group();
  g.name = 'monument-eponymous-heroes';
  g.position.set(cx,grade,cz);
  const add = (name, parts, material) => {
    const mesh = new THREE.Mesh(mergeGeometries(parts,false),material);
    mesh.name = 'eponymous-' + name;
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  };
  const stone = [], caps = [], tablets = [], cleats = [];
  function course(parts,w,d,lo,hi,n) {
    const span = d/n;
    for (let i=0; i<n; i++) {
      // Meeting bevels reveal joints without daylight between the blocks.
      const block = new RoundedBoxGeometry(w,hi-lo,span,1,.011);
      parts.push(block.translate(0,(lo+hi)/2,(i+.5)*span-d/2));
    }
  }
  course(stone,width,length,bottomY-grade,.16,6);
  course(stone,1.45,9.24,.16,.33,7);
  course(stone,1.12,9,.33,1.53,10);
  course(caps,1.32,9.18,1.53,topY-grade,6);
  for (const [i,z] of bays.entries()) {
    const h = .82+.035*(i%3), w = .61+.04*((i+1)%4);
    const y = 1.39-h/2;
    // The wash is on the visible face only. Set it into a timber
    // carrier, then catch that with a returned rail above and below.
    tablets.push(noticeUV(boxG(.008,h-.042,w-.048,.60,y,z),i));
    cleats.push(new RoundedBoxGeometry(.036,h,w,1,.004).translate(.578,y,z));
    for(const edge of [-1,1]){
      cleats.push(new RoundedBoxGeometry(.067,.047,w+.04,1,.004)
        .translate(.5935,y+edge*(h+.005)/2,z));
      cleats.push(new RoundedBoxGeometry(.022,h-.042,.024,1,.003)
        .translate(.607,y,z+edge*(w-.024)/2));
      for(const sign of [-1,1]){
        cleats.push(new RoundedBoxGeometry(.011,.017,.017,1,.002)
          .translate(.629,y+edge*(h+.005)/2,z+sign*(w/2-.036)));
      }
    }
  }
  add('courses',stone,poros);
  add('coping',caps,marble);
  add('notices',tablets,boards);
  add('cleats',cleats,timber);
  return g;
}

/**
 * Build Iconic Civic, Sacred & Everyday Living-World Landmarks:
 *   1. Monument of the Eponymous Heroes and public notices
 *   2. Classical Stone Fountain House (Krene) (Agora V4 & Theatre V6): marble basin, bronze lion-head spouts, animated shimmering water jets & rippling reflective pool
 *   3. Panathenaic Festival Garlands & Draped Street Banners (V2 Acropolis, V3/V4 Agora, V6 Theatre, V9 Dipylon)
 *   4. Acropolis Mason's Wooden Timber Crane (Polyspastos) & Suspended Marble Column Drum (V2 East/North Erechtheion maintenance edge)
 *   5. Burning Bronze Incense Thymiateria with Rising Soft Translucent Smoke Wisps beside altars (V2, V4, V6, V9)
 */
function buildIconicCivicAndSacredLandmarks(marketGround) {
  const g = new THREE.Group();
  g.name = 'athens-iconic-civic-sacred-landmarks';

  const marble = marbleMaterial({ variant: 'pentelic', weatheredTrim: true });
  const poros = marbleMaterial({ variant: 'poros' });
  const timber = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();
  const leukomataMat = createLeukomataDecreeMaterial();
  const waterJetMat = createFountainWaterJetMaterial();
  const waterPoolMat = createFountainPoolMaterial();
  // P0-6 FIX (T16): Organic Panathenaic woven olive & bay-laurel garland with bold crimson-terracotta & saffron-gold diagonal spiral wraps!
  const garlandTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 512, 256);
    ctx.strokeStyle = '#62563d';
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(4, 128); ctx.lineTo(508, 128); ctx.stroke();
    const gRnd = mulberry32(406991);
    for (let i = 0; i < 58; i++) {
      const t = (i + 0.4 + gRnd() * 0.3) / 58;
      const lx = 10 + t * 492;
      const side = (i % 2 === 0) ? -1 : 1;
      const ang = side * (0.34 + gRnd() * 0.62) + (gRnd() - 0.5) * 0.24;
      const len = 34 + gRnd() * 28;
      const wid = 8.5 + gRnd() * 5.0;
      ctx.save();
      ctx.translate(lx, 128 + side * (2 + gRnd() * 8));
      ctx.rotate(ang);
      ctx.fillStyle = (i % 4 === 0) ? '#8a9876' : (i % 3 === 0 ? '#687a4e' : '#4a5c38');
      ctx.beginPath();
      ctx.ellipse(len * 0.46, 0, len * 0.52, wid, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9aa888';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(len * 0.85, 0); ctx.stroke();
      ctx.restore();
    }
    for (const rx of [118, 256, 394]) {
      ctx.save();
      ctx.translate(rx, 128);
      ctx.rotate(0.42);
      ctx.fillStyle = '#b8422a';
      ctx.fillRect(-18, -36, 36, 72);
      ctx.fillStyle = '#dfb04c';
      ctx.fillRect(-7, -36, 14, 72);
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  })();
  const oliveGarlandMat = new THREE.MeshLambertNodeMaterial({
    map: garlandTex,
    alphaTest: 0.34,
    reflectivity: 0.0,
    side: THREE.DoubleSide,
  });
  oliveGarlandMat.name = 'panathenaic-olive-foliage-tsl';
  declareFinish(oliveGarlandMat,{kind:'leaf',dense:true,silver:true});
  const gSamp = texture(garlandTex);
  oliveGarlandMat.colorNode = vec4(gSamp.rgb, gSamp.a);
  oliveGarlandMat.emissiveNode = gSamp.rgb.mul(0.14);
  const garlandRibbonMat = new THREE.MeshLambertNodeMaterial({
    color: 0xb8442c,
    reflectivity: 0.0,
    side: THREE.DoubleSide,
  });
  garlandRibbonMat.name = 'panathenaic-garland-ribbons';
  garlandRibbonMat.colorNode = mix(color(0xb8422a), color(0xdfb04c), smoothstep(float(0.36), float(0.64), uv().x));
  garlandRibbonMat.emissiveNode = color(0x7a341c).mul(0.18);
  const terracotta = marbleMaterial({ variant: 'terracotta' });
  const darkStone = marbleMaterial({ variant: 'hymettian' });
  const forgeEmberMat = createForgeEmberMaterial();

  const ropeG = (x0, y0, z0, x1, y1, z1, r = 0.022) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    const cyl = new THREE.CylinderGeometry(r, r, len, 6);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(dx / len, dy / len, dz / len),
    );
    cyl.applyQuaternion(q);
    cyl.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    return nonIdx(cyl);
  };

  // Keep the former fenced pedestals for the optional fantasy scene only.
  const buildEponymousHeroes = (cx, cz, rotY, len = 10.6, numPanels = 8) => {
    const grp = new THREE.Group();
    grp.name = 'monument-eponymous-heroes';
    grp.position.set(cx, heightAt(cx, cz), cz);
    grp.rotation.y = rotY;

    const stoneParts = [
      // Stepped Pentelic marble krepidoma & molded orthostate pedestal
      boxG(2.65, 0.24, len + 1.4, 0, 0.12, 0),
      boxG(2.25, 0.22, len + 0.9, 0, 0.35, 0),
      boxG(1.16, 1.36, len, 0, 1.14, 0),
      boxG(1.38, 0.14, len + 0.22, 0, 1.88, 0),
      boxG(1.48, 0.08, len + 0.32, 0, 1.98, 0),
    ];
    // Perimeter marble fence posts with pyramidal caps
    const nPosts = Math.max(4, Math.floor(len / 1.8) + 1);
    for (let i = 0; i < nPosts; i++) {
      const pz = -len * 0.5 - 0.35 + (i / (nPosts - 1)) * (len + 0.7);
      stoneParts.push(boxG(0.15, 1.02, 0.15, -1.14, 0.71, pz));
      stoneParts.push(boxG(0.15, 1.02, 0.15, 1.14, 0.71, pz));
      stoneParts.push(boxG(0.19, 0.06, 0.19, -1.14, 1.24, pz));
      stoneParts.push(boxG(0.19, 0.06, 0.19, 1.14, 1.24, pz));
    }
    // Carved marble votive tripod bases & inscribed hero plinths atop the cornice
    const nTripods = Math.min(5, Math.max(2, Math.floor(numPanels / 2)));
    for (let h = 0; h < nTripods; h++) {
      const hz = -len * 0.38 + (h / Math.max(1, nTripods - 1)) * (len * 0.76);
      stoneParts.push(boxG(0.56, 0.18, 0.56, 0, 2.11, hz));
      stoneParts.push(boxG(0.42, 0.14, 0.42, 0, 2.27, hz));
    }
    const stoneMesh = new THREE.Mesh(mergeGeometries(stoneParts, false), marble);
    stoneMesh.castShadow = true; stoneMesh.receiveShadow = true;
    grp.add(stoneMesh);

    // Bronze horizontal enclosure rails + authentic sculpted Classical bronze votive tripods (3 legs + cauldron + ring handles!)
    const bronzeParts = [
      boxG(0.045, 0.055, len + 0.75, -1.14, 1.12, 0),
      boxG(0.045, 0.055, len + 0.75, 1.14, 1.12, 0),
      boxG(0.045, 0.055, len + 0.75, -1.14, 0.76, 0),
      boxG(0.045, 0.055, len + 0.75, 1.14, 0.76, 0),
      boxG(2.34, 0.055, 0.045, 0, 1.12, -len * 0.5 - 0.35),
      boxG(2.34, 0.055, 0.045, 0, 1.12, len * 0.5 + 0.35),
    ];
    for (let h = 0; h < nTripods; h++) {
      const hz = -len * 0.38 + (h / Math.max(1, nTripods - 1)) * (len * 0.76);
      // 3 slender bronze tripod legs meeting at hammered cauldron bowl + twin ring handles
      bronzeParts.push(ropeG(0.14, 2.34, hz, 0.09, 3.04, hz, 0.022));
      bronzeParts.push(ropeG(-0.08, 2.34, hz + 0.13, -0.05, 3.04, hz + 0.08, 0.022));
      bronzeParts.push(ropeG(-0.08, 2.34, hz - 0.13, -0.05, 3.04, hz - 0.08, 0.022));
      bronzeParts.push(nonIdx(new THREE.SphereGeometry(0.18, 10, 7, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58).translate(0, 3.08, hz)));
      bronzeParts.push(nonIdx(new THREE.TorusGeometry(0.17, 0.020, 6, 12).rotateX(Math.PI / 2).translate(0, 3.12, hz)));
      bronzeParts.push(nonIdx(new THREE.TorusGeometry(0.065, 0.015, 5, 10).translate(0.17, 3.19, hz)));
      bronzeParts.push(nonIdx(new THREE.TorusGeometry(0.065, 0.015, 5, 10).translate(-0.17, 3.19, hz)));
    }
    const bronzeMesh = new THREE.Mesh(mergeGeometries(bronzeParts, false), bronze);
    bronzeMesh.castShadow = false; bronzeMesh.userData.castShadow = false;
    grp.add(bronzeMesh);

    // Warm whitewashed wooden public notice boards (leukomata) hung on both long faces of the monument!
    const boardParts = [];
    for (let b = 0; b < numPanels; b++) {
      const bz = -len * 0.43 + (b / Math.max(1, numPanels - 1)) * (len * 0.86);
      const bw = Math.min(0.95, (len / numPanels) * 0.80);
      boardParts.push(boxG(0.06, 0.94, bw, 0.61, 1.24, bz));
      boardParts.push(boxG(0.06, 0.94, bw, -0.61, 1.24, bz));
    }
    const boardMesh = new THREE.Mesh(mergeGeometries(boardParts, false), leukomataMat);
    boardMesh.castShadow = false; boardMesh.userData.castShadow = false; boardMesh.receiveShadow = true;
    grp.add(boardMesh);

    g.add(grp);
  };
  if (fantasy) {
    buildEponymousHeroes(-382.0, -442.0, 0.14, 10.6, 8);
    buildEponymousHeroes(-377.5, -469.5, 1.62, 4.6, 4);
  } else {
    g.add(buildEarlierHeroesBase(poros,marble,leukomataMat,timber));
  }

  // ---- 2. CLASSICAL STONE FOUNTAIN HOUSE (KRENE) — DORIC PEDIMENT, SCULPTED LION SPOUTS & FROTHY STREAMS (V4 & V6) ----
  const masks=springSpouts(),maskBronze=bronze.clone();
  maskBronze.vertexColors=true;
  const dressedStone=marbleMaterial({variant:'pentelic',vertexColors:true,coursing:0,weatheredTrim:true});
  const springMaterials={
    stone:dressedStone,steps:dressedStone,clay:terracotta,
    red:new THREE.MeshStandardNodeMaterial({color:0x9b5a4d,roughness:.88}),
    blue:new THREE.MeshStandardNodeMaterial({color:0x506c84,roughness:.88}),
    gilt:new THREE.MeshStandardNodeMaterial({color:0xcda456,roughness:.38,metalness:.82}),
    wet:createWetStoneBasinMaterial({waterY:1.01,wetBandH:.11,baseHex:0xd6c6ac,veinHex:0xb5a48a}),
  };
  const buildFountainHouse = (cx, cz, rotY) => {
    const fg = new THREE.Group();
    fg.name = 'athens-classical-krene-fountain';
    fg.position.set(cx, heightAt(cx, cz), cz);
    fg.rotation.y = rotY;

    const c=Math.cos(rotY),s=Math.sin(rotY);
    const grade=(u,v)=>heightAt(cx+u*c+v*s,cz-u*s+v*c)-fg.position.y;
    for(const [name,geometry] of Object.entries(publicSpring(grade))){
      const m=new THREE.Mesh(geometry,springMaterials[name]);
      m.name='civic:spring-'+name;
      m.castShadow=m.userData.castShadow=!['red','blue','wet'].includes(name);
      m.receiveShadow=true;
      if(name==='steps')m.userData.walkable=m.userData.noMerge=true;
      fg.add(m);
    }

    const jetParts = [];
    const crownParts = [];
    for (const sx of springMouths) {
      // The stream narrows as its speed rises from 1.7 to 4 m/s.
      jetParts.push(buildParabolicWaterJetGeometry(springFlow(sx), {rStart:.022,rEnd:.014}));
      const crown = buildSplashCrownGeometry(.17,.07);
      crown.translate(sx, 1.020, 0.18);
      crownParts.push(crown);
    }
    const spoutM = new THREE.Mesh(masks,maskBronze);
    spoutM.name='civic:spring-bronzes';
    spoutM.castShadow=spoutM.receiveShadow=true;
    const jetM = new THREE.Mesh(mergeGeometries(jetParts, false), waterJetMat);
    jetM.castShadow = false; jetM.userData.castShadow = false;
    const crownM = new THREE.Mesh(mergeGeometries(crownParts, false), createFountainSplashDiscMaterial());
    crownM.castShadow = false; crownM.userData.castShadow = false;

    // Crystal translucent rippling fountain basin water pool (with real GPU planar reflection on hero Agora Krene!)
    const usePlanar = cx < 0;
    let poolMatUse = waterPoolMat;
    if (usePlanar) {
      // Exact local spout impact coordinates inside poolM (mesh centered at x=0, z=0.10; jets plunge at z=0.18 -> local z=+0.08)
      const { material: pMat, reflectorTarget: pTarget } = createBasinWaterMaterial({
        mode: 'krene',
        usePlanarReflector: true,
        spoutLocalPoints: springMouths.map(x=>[x,.08]),
      });
      pTarget.position.set(0, 1.01, 0.10);
      pTarget.rotation.x = -Math.PI * 0.5;
      fg.add(pTarget);
      poolMatUse = pMat;
    }
    const poolGeo = new THREE.PlaneGeometry(3.12, 1.68, 1, 1);
    poolGeo.rotateX(-Math.PI / 2);
    const poolM = new THREE.Mesh(poolGeo, poolMatUse);
    poolM.position.set(0, 1.01, 0.10);
    poolM.castShadow = false; poolM.userData.castShadow = false;
    fg.add(spoutM, jetM, crownM, poolM);

    g.add(fg);
  };
  // Hero Agora Fountain House (100% framed in V4 right-midground & V3!) + Theatre of Dionysus Fountain House (V6)
  for(const {x,z,rotY} of fountainHouses)buildFountainHouse(x,z,rotY);

  // ---- 3. PANATHENAIC FESTIVAL GARLANDS & DRAPED STREET BANNERS (V2, V3/V4, V6, V9) ----
  // Lush layered olive-leaf foliage swags + draped woven cloth ribbons/tassels at pole tie-points (ZERO beads or cartoon triangles!)
  const garlandSpans = [
    // None on the summit: the way there is bare rock between dedications.
    ...agoraCrossings(),
    // Dipylon Gate & Demosion Sema entrance (V9!) — flanking the approach road
    { x0: -744, z0: -834, x1: -724, z1: -814, h: 4.4, col: 0xd4a030 },
    { x0: -726, z0: -852, x1: -706, z1: -832, h: 4.4, col: 0x3b5878 },
    { x0: -718, z0: -808, x1: -698, z1: -788, h: 4.4, col: 0xa23c34 },
    // Theatre of Dionysus festival entrance (V6!)
    { x0: 80, z0: 148, x1: 94, z1: 148, h: 4.2, col: 0xa23c34, festival:true },
    { x0: 104, z0: 150, x1: 120, z1: 150, h: 4.2, col: 0xd4a030, festival:true },
  ];

  const {post:poleGeo,finial:finialGeo}=garlandPost();
  const poleBannerGeo=garlandCloth();
  const bannerMat=festivalWind(new THREE.MeshStandardNodeMaterial({
    vertexColors:true,side:THREE.DoubleSide,roughness:.91,
  }));
  const poleIM = new THREE.InstancedMesh(poleGeo, timber, garlandSpans.length * 2);
  const finialIM = new THREE.InstancedMesh(finialGeo, gold, garlandSpans.length * 2);
  const poleBannerIM = new THREE.InstancedMesh(poleBannerGeo, bannerMat, garlandSpans.length * 2);
  poleIM.name='procession:garland-posts';
  finialIM.name='procession:garland-finials';
  poleBannerIM.name='procession:garland-banners';
  for(const mesh of [poleIM,finialIM,poleBannerIM])declareRole(mesh,{front:'none'});
  g.userData.postObstacles=[];
  for(const mesh of [poleIM,finialIM,poleBannerIM]){
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.userData.staticPlacements=true;
  }

  const garlandSwagParts = [];
  const garlandRibbonParts = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  garlandSpans.forEach((sp, idx) => {
    const y0 = heightAt(sp.x0, sp.z0);
    const y1 = heightAt(sp.x1, sp.z1);
    const spanLen = Math.max(1e-4, Math.hypot(sp.x1 - sp.x0, sp.z1 - sp.z0));
    const yaw = Math.atan2(sp.x1 - sp.x0, sp.z1 - sp.z0);
    const pts = [[sp.x0, y0, sp.z0], [sp.x1, y1, sp.z1]];
    pts.forEach(([px, py, pz], side) => {
      const k = idx * 2 + side;
      // Sink the square socket into the downhill edge of the paving.
      // Adjust the timber length to keep the knot at its existing height.
      const c=Math.cos(yaw),s=Math.sin(yaw);
      let foot=Infinity;
      for(const u of [-.19,0,.19])for(const v of [-.19,0,.19]){
        foot=Math.min(foot,marketGround(px+u*c+v*s,pz-u*s+v*c));
      }
      foot-=.009;
      const scaleY=(py+sp.h-foot)/4.2;
      dummy.position.set(px,foot,pz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1,scaleY,1);
      g.userData.postObstacles.push({cx:px,cz:pz,rotY:yaw,halfW:.19,halfD:.19,
        minY:foot,maxY:foot+scaleY*4.275,tag:'prop:garland-post',blocksCamera:false});
      dummy.updateMatrix();
      poleIM.setMatrixAt(k, dummy.matrix);
      finialIM.setMatrixAt(k, dummy.matrix);
      poleBannerIM.setMatrixAt(k, dummy.matrix);
      col.setHex(sp.col);
      poleBannerIM.setColorAt(k, col);
    });
    // Agora swags are folded geometry rather than leaf cards.
    if (sp.agora||sp.festival) return;
    // P0-6 FIX (T16): Plush irregular 3D woven olive-bough garland + fluttering crimson-terracotta & saffron-gold hanging festival ribbon tails!
    const nSeg = Math.max(24, Math.floor(spanLen / 0.36));
    const curvePts = [];
    for (let j = 0; j <= nSeg; j++) {
      const t = j / nSeg;
      const gx = sp.x0 + (sp.x1 - sp.x0) * t;
      const gz = sp.z0 + (sp.z1 - sp.z0) * t;
      const gy = (y0 + sp.h) * (1 - t) + (y1 + sp.h) * t - Math.sin(t * Math.PI) * 0.85;
      curvePts.push(new THREE.Vector3(gx, gy, gz));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const segCount = Math.max(16, Math.floor(spanLen / 0.56));
    const upRef = new THREE.Vector3(0, 1, 0);
    const tmpM = new THREE.Matrix4();
    const tmpQ = new THREE.Quaternion();
    const tmpX = new THREE.Vector3();
    const tmpY = new THREE.Vector3();
    const tmpZ = new THREE.Vector3();
    for (let j = 0; j < segCount; j++) {
      const t0 = j / segCount;
      const t1 = (j + 1) / segCount;
      const tm = (t0 + t1) * 0.5;
      const p0 = curve.getPoint(t0);
      const p1 = curve.getPoint(t1);
      const mid = p0.clone().add(p1).multiplyScalar(0.5);
      const segLen = p0.distanceTo(p1) * 1.24;
      tmpX.subVectors(p1, p0).normalize();
      tmpZ.crossVectors(tmpX, upRef).normalize();
      if (tmpZ.lengthSq() < 1e-4) tmpZ.set(1, 0, 0);
      tmpY.crossVectors(tmpZ, tmpX).normalize();
      tmpM.makeBasis(tmpX, tmpY, tmpZ);
      tmpQ.setFromRotationMatrix(tmpM);
      const fullness = (0.30 + Math.sin(tm * Math.PI) * 0.10) * (0.90 + ((j * 7 + idx) % 5) * 0.05);
      for (let f = 0; f < 3; f++) {
        const card = new THREE.PlaneGeometry(segLen, fullness);
        card.rotateX((f / 3) * Math.PI + ((j * 13 + idx * 5) % 11) * 0.27);
        card.applyQuaternion(tmpQ);
        card.translate(mid.x, mid.y, mid.z);
        garlandSwagParts.push(nonIdx(card));
      }
      if (j > 0 && j < segCount - 1 && j % 3 === 1) {
        for (const rSide of [-1, 1]) {
          const rLen = 0.44 + ((j + idx) % 3) * 0.14;
          const rib = new THREE.PlaneGeometry(0.068, rLen);
          rib.translate(0, -rLen * 0.5, 0);
          rib.rotateZ(rSide * 0.18 + Math.sin(j * 1.7 + idx) * 0.12);
          rib.rotateY(yaw + rSide * 0.42);
          rib.translate(mid.x, mid.y - 0.04, mid.z);
          garlandRibbonParts.push(nonIdx(rib));
        }
      }
    }
  });
  poleIM.instanceMatrix.needsUpdate = true;
  finialIM.instanceMatrix.needsUpdate = true;
  poleBannerIM.instanceMatrix.needsUpdate = true;
  poleBannerIM.instanceColor.needsUpdate = true;
  const garlandSwagsMesh = new THREE.Mesh(mergeGeometries(garlandSwagParts, false), oliveGarlandMat);
  garlandSwagsMesh.name = 'panathenaic-olive-garlands';
  garlandSwagsMesh.castShadow = false; garlandSwagsMesh.userData.castShadow = false;
  const garlandRibbonsMesh = new THREE.Mesh(mergeGeometries(garlandRibbonParts, false), garlandRibbonMat);
  garlandRibbonsMesh.name = 'panathenaic-garland-ribbons';
  declareRole(garlandRibbonsMesh, { front: 'none' });
  garlandRibbonsMesh.castShadow = false; garlandRibbonsMesh.userData.castShadow = false;
  g.add(poleIM, finialIM, poleBannerIM, garlandSwagsMesh, garlandRibbonsMesh);

  const swags=festoonBatches(garlandSpans.filter(sp=>sp.agora||sp.festival),heightAt);
  for(const [key,name] of [['leaves','agora-olive-leaf-festoons'],['ribbons','agora-fillet-ribbons']]){
    const material=new THREE.MeshStandardNodeMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.78});
    material.name=name;
    for(const [i,pair] of swags.entries()){
      const mesh=new THREE.Mesh(pair[key],material);
      mesh.name=i?name+':'+i:name;declareRole(mesh,{front:'none'});
      mesh.userData.noMerge=true;
      mesh.receiveShadow=true;
      mesh.castShadow=mesh.userData.castShadow=true;
      g.add(mesh);
    }
  }

  // ---- 4. ACROPOLIS MASON'S WOODEN TIMBER CRANE (POLYSPASTOS) & SUSPENDED MARBLE COLUMN DRUM (V2!) ----
  {
    const cx = 22.0, cz = -50.0, rotY = -0.62;
    const cg = new THREE.Group();
    cg.name = 'acropolis-masons-polyspastos-crane';
    cg.position.set(cx, heightAt(cx, cz), cz);
    cg.rotation.y = rotY;

    // Twin A-frame timber sheer-legs leaning forward + cross-braces + capstan windlass drum
    const craneWood = mergeGeometries([
      boxG(4.4, 0.22, 0.28, 0, 0.11, -1.2), // timber sill beam
      ropeG(-1.65, 0.15, -1.2, -0.18, 6.4, 1.35, 0.14), // left sheer-leg
      ropeG(1.65, 0.15, -1.2, 0.18, 6.4, 1.35, 0.14),   // right sheer-leg
      boxG(2.6, 0.14, 0.14, 0, 2.2, -0.35),             // lower cross-brace
      boxG(1.6, 0.14, 0.14, 0, 4.3, 0.50),              // upper cross-brace
      // Capstan windlass drum & spoked turn-bars
      nonIdx(new THREE.CylinderGeometry(0.18, 0.18, 2.35, 10).rotateZ(Math.PI / 2).translate(0, 1.15, -0.82)),
      boxG(0.08, 1.25, 0.08, 1.32, 1.15, -0.82, 0.35),
      boxG(0.08, 1.25, 0.08, 1.32, 1.15, -0.82, 1.92),
      // Rear stabilizing timber guy-ropes + hoist tackle ropes
      ropeG(0, 6.35, 1.35, -1.9, 0.05, -4.4, 0.026),
      ropeG(0, 6.35, 1.35, 1.9, 0.05, -4.4, 0.026),
      ropeG(0, 6.25, 1.35, 0, 1.25, -0.82, 0.024), // windlass lead line
      ropeG(0, 6.15, 1.35, 0, 2.65, 1.35, 0.028),  // main vertical hoist cable
      ropeG(-0.08, 6.15, 1.35, -0.08, 2.65, 1.35, 0.022),
      ropeG(0.08, 6.15, 1.35, 0.08, 2.65, 1.35, 0.022),
    ], false);
    const craneWoodM = new THREE.Mesh(craneWood, timber);
    craneWoodM.castShadow = true; craneWoodM.receiveShadow = true;

    // Bronze pulley block + iron lewis lifting tongs
    const craneBronze = mergeGeometries([
      boxG(0.28, 0.42, 0.22, 0, 6.10, 1.35),
      boxG(0.24, 0.36, 0.20, 0, 2.72, 1.35),
      nonIdx(new THREE.TorusGeometry(0.12, 0.03, 6, 10).translate(0, 2.48, 1.35)),
    ], false);
    const craneBronzeM = new THREE.Mesh(craneBronze, bronze);
    craneBronzeM.castShadow = false; craneBronzeM.userData.castShadow = false;

    // Suspended carved Pentelic marble column drum mid-hoist + resting dressed ashlar block below!
    const craneStone = mergeGeometries([
      nonIdx(new THREE.CylinderGeometry(0.56, 0.58, 0.92, 16).translate(0, 1.95, 1.35)),
      boxG(1.45, 0.54, 0.86, 1.55, 0.27, 1.05, 0, 0.22),
    ], false);
    const craneStoneM = new THREE.Mesh(craneStone, marble);
    craneStoneM.castShadow = true; craneStoneM.receiveShadow = true;
    cg.add(craneWoodM, craneBronzeM, craneStoneM);
    g.add(cg);
  }

  // ---- 5. BURNING BRONZE INCENSE THYMIATERIA WITH RISING SOFT TRANSLUCENT SMOKE WISPS (V2, V4, V6, V9) ----
  const thymiaterionGeo = mergeGeometries([
    // Fluted bronze tripod feet + slender tall stem + incense bowl + perforated finial
    boxG(0.38, 0.08, 0.08, 0, 0.06, 0, 0, 0),
    boxG(0.38, 0.08, 0.08, 0, 0.06, 0, 0, Math.PI / 3),
    boxG(0.38, 0.08, 0.08, 0, 0.06, 0, 0, -Math.PI / 3),
    nonIdx(new THREE.CylinderGeometry(0.035, 0.055, 1.28, 8).translate(0, 0.70, 0)),
    nonIdx(new THREE.CylinderGeometry(0.24, 0.09, 0.22, 12).translate(0, 1.38, 0)),
    nonIdx(new THREE.TorusGeometry(0.24, 0.024, 6, 12).rotateX(Math.PI / 2).translate(0, 1.48, 0)),
  ], false);
  const thymEmberGeo = nonIdx(new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1.0, 0.45, 1.0).translate(0, 1.46, 0));
  // Crossed vertical translucent smoke ribbons rising 2.6m from the incense bowl
  const thymSpots = [
    // Beside the altar of Hygieia, the Erechtheion and the great altar.
    [-113.9, -21.4], [-18.5, -39.0], [13.5, -54.0],
    // Keep incense outside the paved enclosure of the Twelve Gods.
    ...forecourtIncense(marketGround),
    // Theatre of Dionysus & Kerameikos altars (V6 & V9!)
    [83.5, 143.0], [114.8, 145.2], ...roadsideAltars.map(([x,z])=>[x-1.2,z-1.2]),
  ];
  const thymIM = new THREE.InstancedMesh(thymiaterionGeo, bronze, thymSpots.length);
  const thymEmberIM = new THREE.InstancedMesh(thymEmberGeo, forgeEmberMat, thymSpots.length);
  const smokeIM = new THREE.InstancedMesh(fire('incense', { y: 1.52, bowl: 0.10 }), fireMaterial(), thymSpots.length);
  for (const im of [thymIM, thymEmberIM, smokeIM]) {
    im.castShadow = false;
    im.userData.castShadow = false;
  }
  thymSpots.forEach(([x, z, y], i) => {
    dummy.position.set(x, y ?? propSurfaceY(x, z), z);
    dummy.rotation.set(0, i * 0.85, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    thymIM.setMatrixAt(i, dummy.matrix);
    thymEmberIM.setMatrixAt(i, dummy.matrix);
    smokeIM.setMatrixAt(i, dummy.matrix);
  });
  thymIM.instanceMatrix.needsUpdate = true;
  thymEmberIM.instanceMatrix.needsUpdate = true;
  smokeIM.instanceMatrix.needsUpdate = true;
  g.add(thymIM, thymEmberIM, smokeIM);

  return g;
}

// Theatre festival court. The built apron and its paths provide a
// shared visible floor for the precinct, traders and public seats.
function buildDionysianSanctuaryOverhaul(propPools,paved) {
  const g = new THREE.Group();
  g.name = 'v4-dionysian-sanctuary-overhaul';

  const timber = marbleMaterial({ variant: 'timber', tint: 0x7c5a3a });
  const curbStone = marbleMaterial({ variant: 'poros', tint: 0xb2a186, roughness: 0.84 });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd8cbb4, weatheredTrim: true });
  const bronze = bronzeMaterial();
  const terraPithos=firedClay(0xb8623d);

  const grapeMat=new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.58});
  hangFruit(grapeMat,'vine').name='festival-grapes';

  const dummy = new THREE.Object3D();
  // The four posts, vine canes and hanging fruit use the same
  // coordinates, including the shorter bay beside the temple.
  const {frame,foliage}=grapeTrellis({festival:true});
  const vine=createGrapeVineLeafMaterial();
  vine.vertexColors=true;
  for(const [name,geo,mat] of [
    ['timber',frame,timber],['leaves',foliage,vine],['fruit',arborFruit(),grapeMat],
  ]){
    const arbor=new THREE.InstancedMesh(geo,mat,festivalArbors.length);
    arbor.name='dionysos:arbor-'+name;
    arbor.castShadow=arbor.receiveShadow=arbor.userData.castShadow=true;
    festivalArbors.forEach(({x,z,ry,span=1},i)=>{
      dummy.position.set(x,paved(x,z),z);
      dummy.rotation.set(0,ry+(i%2?Math.PI:0),0);
      dummy.scale.set(span,1,span);
      dummy.updateMatrix();
      arbor.setMatrixAt(i,dummy.matrix);
    });
    arbor.instanceMatrix.needsUpdate=true;
    g.add(arbor);
  }

  // ---- 2. 406 BCE WEATHERED OLD PAVED SANCTUARY THRESHING/FESTIVAL FLOOR & AWNING CLUSTER (07!) ----
  // Softly blended worn stone slabs half-drifted with Attic beaten earth & dust (NO sharp concentric bullseye decal!)
  const sanctuaryPavingMat = (() => {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.93, metalness: 0.0 });
    m.name = 'v6-sanctuary-dionysus-multi-zone-plaza';
    declareFinish(m,{kind:'street',variant:'festivalCourt'});
    const wp = positionWorld;
    const dx = wp.x.sub(float(99.0));
    const dz = wp.z.sub(float(136.0));
    const rEll = length(vec2(dx.div(14.2), dz.div(11.4))); // 0 center .. 1 outer ellipse curb

    const nBroad = mx_noise_float(vec3(wp.x.mul(0.09), float(1.3), wp.z.mul(0.09))).mul(0.5).add(0.5);
    const nMid = mx_noise_float(vec3(wp.x.mul(0.28), float(3.7), wp.z.mul(0.28))).mul(0.5).add(0.5);
    const nFine = mx_noise_float(vec3(wp.x.mul(1.35), float(6.1), wp.z.mul(1.35))).mul(0.5).add(0.5);

    // Strongly warped irregular stone-to-earth edges so worn paving breaks organically into earth (zero target rings!)
    const rWarp = rEll.add(nBroad.sub(0.5).mul(0.42)).add(nMid.sub(0.5).mul(0.26));

    // Irregular weathered flagstone slab joints (softened & partially filled with blown Attic earth)
    const sx = fract(wp.x.mul(0.68).add(nMid.mul(0.06)));
    const sz = fract(wp.z.mul(0.54).add(floor(wp.x.mul(0.68)).mul(0.37)).add(nMid.mul(0.05)));
    const slabJoint = smoothstep(0.0, 0.055, sx).mul(smoothstep(0.0, 0.055, float(1.0).sub(sx)))
      .mul(smoothstep(0.0, 0.055, sz)).mul(smoothstep(0.0, 0.055, float(1.0).sub(sz)));
    const slabId = fract(sin(floor(wp.x.mul(0.68)).mul(127.1).add(floor(wp.z.mul(0.54)).mul(311.7))).mul(43758.5453));

    // Gentle low-contrast worn stone patches near altar & perimeter, heavily broken up by blown earth drifts!
    const dirtDrift = smoothstep(0.32, 0.76, nBroad.mul(0.58).add(nMid.mul(0.42)));
    const innerPatch = float(1.0).sub(smoothstep(0.22, 0.52, rWarp)).mul(float(1.0).sub(dirtDrift.mul(0.55)));
    const outerPatch = smoothstep(0.62, 0.92, rWarp).mul(float(1.0).sub(dirtDrift.mul(0.62)));
    const stoneZone = clamp(innerPatch.add(outerPatch), 0.0, 0.78);

    // Soft trodden festival paths linking Reclining Dionysus, Odeion stairs & cistern
    const dNS = abs(dx.add(mx_noise_float(vec3(wp.z.mul(0.11), float(2.1), float(0.0))).mul(1.8)));
    const dEW = abs(dz.sub(float(6.0)).add(mx_noise_float(vec3(wp.x.mul(0.11), float(4.3), float(0.0))).mul(1.8)));
    const radialWalk = clamp(exp(dNS.div(2.8).mul(dNS.div(2.8)).negate()).add(exp(dEW.div(2.6).mul(dEW.div(2.6)).negate())), 0.0, 1.0);

    // Harmonized warm dusty-limestone paving & warm compacted Attic earth (60%+ less contrast -> organic old plaza!)
    const slabBase = mix(color(0x9a8970), color(0xac9a7f), slabId.mul(0.55).add(nBroad.mul(0.45)))
      .mul(float(0.86).add(slabJoint.mul(0.14)));

    let earthCol = mix(color(0x88755a), color(0x9d896b), nBroad.mul(0.58).add(nMid.mul(0.42)));
    earthCol = mix(earthCol, color(0x736047), clamp(radialWalk.mul(0.26).add(smoothstep(0.56, 0.86, nMid).mul(0.22)), 0.0, 0.38));
    earthCol = mix(earthCol, color(0xb09d72), smoothstep(0.76, 0.90, nFine).mul(0.24));

    let col = mix(earthCol, slabBase, stoneZone.mul(0.68));
    // Soft dusty olive-moss & chaff tucked into worn crevices near perimeter curb
    const curbMoss = smoothstep(0.66, 0.96, rWarp).mul(float(1.0).sub(slabJoint)).mul(smoothstep(0.42, 0.80, nMid)).mul(0.38);
    col = mix(col, color(0x636742), curbMoss);

    m.colorNode = col;
    m.normalNode = bumpMap(nFine.mul(0.55).add(nMid.mul(0.45)).sub(float(1.0).sub(slabJoint).mul(stoneZone).mul(0.28)), float(0.80));
    m.roughnessNode = clamp(mix(float(0.95), float(0.86), stoneZone).sub(radialWalk.mul(0.05)), 0.80, 0.97);
    return m;
  })();
  const paveGeos = [];

  const pushContinuousRibbon = (pts, width = 4.2) => {
    // Subdivide polyline into smooth terrain-conforming cross-sections (skirt -> edge -> crown -> edge -> skirt)
    const samplePts = [];
    for (let s = 0; s < pts.length - 1; s++) {
      const [x0, z0] = pts[s];
      const [x1, z1] = pts[s + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const dirX = dx / Math.max(len, 1e-4), dirZ = dz / Math.max(len, 1e-4);
      const rx = -dirZ, rz = dirX;
      const steps = Math.max(2, Math.round(len / 1.8));
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        samplePts.push({ x: x0 + dx * t, z: z0 + dz * t, rx, rz });
      }
      if (s === pts.length - 2) {
        samplePts.push({ x: x1, z: z1, rx, rz });
      }
    }
    const halfW = width * 0.5;
    const profX = [-halfW - 0.28, -halfW, 0, halfW, halfW + 0.28];
    const profY = [-0.18, 0.055, 0.085, 0.055, -0.18];
    const cols = profX.length;
    const rows = samplePts.length;
    const pos = [];
    const uvs = [];
    const idx = [];
    for (let r = 0; r < rows; r++) {
      const sp = samplePts[r];
      for (let c = 0; c < cols; c++) {
        const wx = sp.x + sp.rx * profX[c];
        const wz = sp.z + sp.rz * profX[c];
        const wy = heightAt(wx, wz) + profY[c];
        pos.push(wx, wy, wz);
        uvs.push(wx * 0.25, wz * 0.25);
      }
    }
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c;
        const b = a + 1;
        const d = (r + 1) * cols + c;
        const e = d + 1;
        idx.push(a, b, d, b, e, d);
      }
    }
    const gRibbon = new THREE.BufferGeometry();
    gRibbon.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gRibbon.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    gRibbon.setIndex(idx);
    gRibbon.computeVertexNormals();
    paveGeos.push(nonIdx(gRibbon));
  };

  for(const {pts,width} of festivalPaths)pushContinuousRibbon(pts,width);

  // Conform the court to the same oval whose outer edge carries the sill.
  {
    const {x:cx,z:cz,rx,rz,sides:segs}=courtOval;
    const rings=10;
    const pos = [];
    const uvs = [];
    const idx = [];
    // Center vertex
    const cy0 = heightAt(cx, cz) + 0.09;
    pos.push(cx, cy0, cz);
    uvs.push(cx * 0.25, cz * 0.25);
    for (let r = 1; r <= rings; r++) {
      const frac = r / rings;
      const isSkirt = r === rings;
      const radMul = isSkirt ? 1.035 : frac;
      const yLift = isSkirt ? -0.18 : (0.09 - Math.pow(frac, 3.0) * 0.04);
      for (let s = 0; s < segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        // Subtle organic boundary wave so terrace feels hand-fitted rather than a machine circle
        const organic = courtRim(ang);
        const wx = cx + Math.cos(ang) * rx * radMul * organic;
        const wz = cz + Math.sin(ang) * rz * radMul * organic;
        const wy = heightAt(wx, wz) + yLift;
        pos.push(wx, wy, wz);
        uvs.push(wx * 0.25, wz * 0.25);
      }
    }
    // Inner fan triangles
    for (let s = 0; s < segs; s++) {
      const a = 1 + s;
      const b = 1 + ((s + 1) % segs);
      idx.push(0, b, a);
    }
    // Concentric rings
    for (let r = 1; r < rings; r++) {
      const base0 = 1 + (r - 1) * segs;
      const base1 = 1 + r * segs;
      for (let s = 0; s < segs; s++) {
        const sn = (s + 1) % segs;
        const a = base0 + s;
        const b = base0 + sn;
        const d = base1 + s;
        const e = base1 + sn;
        idx.push(a, b, d, b, e, d);
      }
    }
    const courtGeo = new THREE.BufferGeometry();
    courtGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    courtGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    courtGeo.setIndex(idx);
    courtGeo.computeVertexNormals();
    paveGeos.push(nonIdx(courtGeo));

  }

  const sanctuaryCourtMesh = new THREE.Mesh(mergeGeometries(paveGeos, false), sanctuaryPavingMat);
  sanctuaryCourtMesh.name = 'v6-sanctuary-dionysus-beaten-earth-court';
  standable(sanctuaryCourtMesh);
  sanctuaryCourtMesh.castShadow = false;
  sanctuaryCourtMesh.userData.castShadow = false;
  sanctuaryCourtMesh.receiveShadow = true;

  const court=courtSurface(paved,sanctuaryCourtMesh);
  const potteryFeet=[];
  const kerbs=new THREE.Mesh(courtKerbs(court),marbleMaterial({
    variant:'poros',tint:0xbbab92,roughness:.88,vertexColors:true,coursing:0,
  }));
  kerbs.name='dionysos:court-kerbs';
  kerbs.receiveShadow=true;
  g.add(sanctuaryCourtMesh,kerbs);
  const stores=fantasy?[[],[]]:[propPools.barrels,propPools.barrels2];
  g.add(festivalOfferings(court,stores));

  // The two stalls share the stitched linen of the Agora booths. Keep
  // the timber on the actual court and each canopy on its own rails.
  {
    const amphGeos = [];
    const festivalJar=nonIdx(handledAmphora());
    for (const [index,st] of festivalStalls.entries()) {
      const {frame,cloth,y:sy,locate:locW}=festivalStand(court,st,index);
      const sg = new THREE.Group();
      sg.position.set(st.x,sy,st.z);
      sg.rotation.y=st.ry;
      const canvas=createWovenCanvasMaterial({animateBreeze:true,tiedEdges:true,sssGain:.35,baseTint:st.tint});
      canvas.color.setHex(st.tint);
      canvas.vertexColors=true;
      const wood=new THREE.Mesh(frame,timber);
      const shade=new THREE.Mesh(cloth,canvas);
      wood.name='dionysos:festival-frame';
      shade.name='dionysos:festival-linen';
      wood.castShadow=wood.receiveShadow=shade.castShadow=shade.receiveShadow=true;
      sg.add(wood,shade);
      g.add(sg);

      for (const [lx, lz, sc] of [[-1.91,.63,1],[-1.85,1.19,.88],[1.92,.75,.96]]) {
        const [ax, az] = locW(lx, lz);
        const ag=festivalJar.clone();
        ag.scale(sc, sc, sc);
        ag.translate(ax,ringBed(court,ax,az,.159*sc),az);
        potteryFeet.push([ax,az,.159*sc,.228*sc]);
        amphGeos.push(ag);
      }
      if (propPools) {
        const [bx, bz] = locW(...festivalBasket);
        propPools.wickerBasket1.push({ x: bx, y: ringBed(court,bx,bz,.16), z: bz, ry: st.ry + 0.5, sc: 0.98 });
        const [bx2, bz2] = locW(-.4,-.14);
        propPools.wickerBasket2.push({ x: bx2, y: sy + 0.86, z: bz2, ry: st.ry, sc: 0.86 });
      }
    }
    if (amphGeos.length) {
      const aM = new THREE.Mesh(mergeGeometries(amphGeos, false), terraPithos);
      aM.name = 'v6-festival-awning-amphorae';
      aM.castShadow = false; aM.userData.castShadow = false; aM.receiveShadow = true;
      g.add(aM);
    }

  }

  const {x:cx,z:cz}=courtOval;
  const altar=new THREE.Group();
  altar.name='dionysos:altar';
  altar.position.set(cx,altarSeatY(court),cz);
  for(const [i,geometry] of festivalAltar().entries()){
    const mesh=new THREE.Mesh(geometry,[curbStone,pentelic,bronze][i]);
    mesh.name=['dionysos:altar-step','dionysos:altar-drum','dionysos:altar-bowl'][i];
    mesh.castShadow=mesh.receiveShadow=true;
    altar.add(mesh);
  }
  g.add(altar,...prizeStands(court));

  // These seats use the same mouldings as the occupied civic benches.
  const benchIM=new THREE.InstancedMesh(civicBench(),marbleMaterial({
    variant:'pentelic',tint:0xd8cbb4,vertexColors:true,weatheredTrim:true,
  }),festivalSeats.length);
  benchIM.name='dionysos:festival-seats';
  benchIM.castShadow=benchIM.receiveShadow=true;
  festivalSeats.forEach(([x,z,ry],i)=>{
    dummy.position.set(x,court(x,z),z);
    dummy.rotation.set(0,ry,0);
    dummy.scale.set(1,1,1);
    dummy.updateMatrix();
    benchIM.setMatrixAt(i,dummy.matrix);
  });
  benchIM.instanceMatrix.needsUpdate=true;
  g.add(benchIM);

  // Reuse the cart and stall pottery batches. The larger jars stand
  // clear of the path kerb and their small companion vessels.
  festivalJars.forEach(([x,z],i)=>{
    const sc=1.23+(i%4)*.12;
    const closed=i%3===1;
    stores[closed?1:0].push({x,z,sc,ry:i*1.1,y:ringBed(court,x,z,.161*sc)});
    const width=sc*(closed?1:1.07);
    potteryFeet.push([x,z,.146*width,.332*width]);
    const ax=x+.85,az=z+.45,scale=.92+(i%3)*.1;
    const pool=i%2===0?propPools.antiqueVases:propPools.ceramicVase2;
    pool.push({x:ax,y:ringBed(court,ax,az,.21*scale),z:az,ry:i*1.7,sc:scale});
    potteryFeet.push([ax,az,.206*scale,.265*scale]);
  });

  jarContacts(sanctuaryCourtMesh,potteryFeet);
  if(fantasy)g.add(...storageJars(...stores));
  return g;
}

/**
 * V4 OVERHAUL 2 — LUSH KERAMEIKOS ATTIC VINEYARDS, ORCHARD TERRACE WALLS, POTTERY KILN COMPOUND
 * & CEMETERY GARDENS (View 9):
 *   - Two plots of hand-trained vines, with gaps through the rows
 *     transforming the empty left expanse outside the NW Themistoclean Wall
 *   - Low dry-stone orchard & garden terrace walls bordering Demosion Sema & Kerameikos tombs
 *   - Suburban Kerameikos Pottery Kiln Compound (3 domed brick kilns, glowing fireboxes, oak
 *     woodpiles & rows of drying terracotta amphorae)
 *   - Carved marble cemetery benches and ritual water basins
 */
function buildKerameikosGardensVineyardsAndKilns(roads, ground) {
  const g = new THREE.Group();
  g.name = 'v4-kerameikos-gardens-vineyards-kilns';

  const stakeTimber = marbleMaterial({ variant: 'timber', tint: 0x6c4f33 });
  const dryStone = marbleMaterial({ variant: 'poros', tint: 0xa99b84, roughness: 0.90 });
  const kilnBrick = marbleMaterial({ variant: 'terracotta', tint: 0xab5536 });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd6c8b2, weatheredTrim: true });
  const emberMat = createForgeEmberMaterial();
  const waterMat = createCalmWaterMaterial(0x283e42, 0x16262a, 0.22);
  const clayWaterMat = createCalmWaterMaterial(0x78634a, 0x564533, 0.36);

  const dummy = new THREE.Object3D();
  const rnd = mulberry32(406901);

  g.add(buildVineyard(roads));
  g.add(dipylonSpring(ground,{
    stone:dryStone,clay:kilnBrick,water:waterMat,jet:createFountainJetMaterial(),
    damp:marbleMaterial({variant:'poros',tint:0x645f52,roughness:.44}),
  }));

  // ---- 2. LOW DRY-STONE ORCHARD & GARDEN TERRACE WALLS ----
  const wallSegGeo = mergeGeometries([
    boxG(3.6, 1.35, 0.68, 0, 0.22, 0),     // rugged fieldstone course sunk -0.45m
    boxG(3.66, 0.16, 0.78, 0, 0.96, 0),    // flat weathered coping capstones
  ], false);
  const wallRuns = [
    // Bordering the left vineyard & orchard terraces along Demosion Sema east edge (V9 left!)
    [[-678, -818], [-694, -834], [-714, -856], [-736, -880]],
    // Vineyard lower retaining wall parallel to Themistoclean Wall
    [[-672, -834], [-625, -852], [-578, -870]],
    // Vineyard upper garden terrace wall
    [[-686, -876], [-634, -894], [-582, -912]],
    // Bordering Kerameikos tomb precincts on the right of Demosion Sema (V9 right!)
    [[-730, -792], [-752, -810], [-776, -830]],
    [[-752, -772], [-774, -790], [-796, -808]],
  ];
  const wallMats = [];
  for (const run of wallRuns) {
    for (let s = 0; s < run.length - 1; s++) {
      const [x0, z0] = run[s];
      const [x1, z1] = run[s + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const steps = Math.max(2, Math.round(len / 3.55));
      const yaw = Math.atan2(dx, dz) - Math.PI * 0.5;
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        const wx = x0 + dx * t;
        const wz = z0 + dz * t;
        dummy.position.set(wx, heightAt(wx, wz), wz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set((len / steps) / 3.55, 0.92 + rnd() * 0.16, 1);
        dummy.updateMatrix();
        if(touchesBurialPlot(wx,wz,Math.hypot(1.83*dummy.scale.x,.39)))continue;
        wallMats.push(dummy.matrix.clone());
      }
    }
  }
  const dryWallIM = new THREE.InstancedMesh(wallSegGeo, dryStone, wallMats.length);
  dryWallIM.castShadow = false; dryWallIM.userData.castShadow = false; dryWallIM.receiveShadow = true;
  wallMats.forEach((m, i) => dryWallIM.setMatrixAt(i, m));
  dryWallIM.instanceMatrix.needsUpdate = true;
  g.add(dryWallIM);

  // ---- 2b. CLASSICAL KERAMEIKOS TOMB-PLOT PERIBOLOS ENCLOSURES (V9 Dipylon & Demosion Sema!) ----
  // Authentic darker weathered poros limestone family burial-plot borders & gravel beds (breaks up flat beige earth in 12!)
  {
    const peribolosStone = marbleMaterial({ variant: 'poros', tint: 0xb3a78f, roughness: 0.92 });
    const peribolosCap = marbleMaterial({ variant: 'poros', tint: 0xc6bca6, roughness: 0.88 });
    const peribolosGravel = marbleMaterial({ variant: 'poros', tint: 0x6c5e4c, roughness: 0.96 });
    const finishes=[peribolosStone,peribolosCap,peribolosGravel];
    const names=['peribolos-walls','peribolos-caps','gravel-beds'];
    plotGeometry(heightAt).forEach((geo,i)=>{
      const m=new THREE.Mesh(geo,finishes[i]);
      m.name='kerameikos-tomb-'+names[i];
      m.castShadow=false;
      m.userData.castShadow=false;
      m.receiveShadow=true;
      g.add(m);
    });
  }

  g.add(buildPottersYard(heightAt,{
    stone:dryStone,clay:kilnBrick,wood:stakeTimber,embers:emberMat,water:clayWaterMat,
    ash:marbleMaterial({variant:'poros',tint:0x332723,roughness:.96}),
    earth:beatenEarthFloorMaterial({tint:0x957455,dustTint:0xc0a177,dustAmount:.34,ashSmears:.72,seed:406}),
    endgrain:marbleMaterial({variant:'timber',tint:0xbe935d,roughness:.88}),
  }));

  // Cemetery seating and ritual basins beside the Dromos.
  const cBenchGeo = mergeGeometries([
    boxG(2.25, 0.14, 0.60, 0, 0.48, 0),
    boxG(0.22, 0.62, 0.52, -0.88, 0.12, 0),
    boxG(0.22, 0.62, 0.52,  0.88, 0.12, 0),
  ], false);
  const cBenchSpots = [...kerameikosFurnishings.benches, [-746, -792, 0.65], [-764, -806, 0.58]];
  const cBenchIM = new THREE.InstancedMesh(cBenchGeo, pentelic, cBenchSpots.length);
  cBenchIM.name='kerameikos-benches';
  cBenchIM.castShadow = false; cBenchIM.userData.castShadow = false; cBenchIM.receiveShadow = true;
  cBenchSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cBenchIM.setMatrixAt(i, dummy.matrix);
  });
  cBenchIM.instanceMatrix.needsUpdate = true;
  g.add(cBenchIM);

  // Turn the profile back inside the lip so the water is actually visible.
  const louterionGeo = new THREE.LatheGeometry([
    [0,-.05],[.39,-.05],[.4,.09],[.37,.14],[.24,.17],[.18,.24],[.14,.79],
    [.17,.85],[.24,.9],[.49,.99],[.55,1.06],[.57,1.15],[.55,1.18],
    [.50,1.18],[.49,1.14],[.45,1.08],[.34,1.045],[0,1.03]
  ].map(([r,y])=>new THREE.Vector2(r,y)),28);
  const basinWaterGeo = new THREE.CircleGeometry(.485,28).rotateX(-Math.PI/2).translate(0,1.127,0);
  const basinSpots = [...kerameikosFurnishings.basins, [-742, -784], [-760, -798]];
  const loutIM = new THREE.InstancedMesh(louterionGeo, pentelic, basinSpots.length);
  const loutWaterIM = new THREE.InstancedMesh(basinWaterGeo, waterMat, basinSpots.length);
  loutIM.name='kerameikos-louteria';
  loutWaterIM.name='kerameikos-louteria-water';
  for (const im of [loutIM, loutWaterIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  basinSpots.forEach(([x, z], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    loutIM.setMatrixAt(i, dummy.matrix);
    loutWaterIM.setMatrixAt(i, dummy.matrix);
  });
  loutIM.instanceMatrix.needsUpdate = true;
  loutWaterIM.instanceMatrix.needsUpdate = true;
  g.add(loutIM, loutWaterIM);

  return g;
}

/**
 * V4 OVERHAUL 3 — LUSH AGORA FLOWER & GARLAND SELLER STALLS, GRAPEVINE TAVERN PERGOLAS
 * & SCULPTED TERRACOTTA OLIVE/LAUREL PLANTERS (Views 3 & 4):
 */
function buildAgoraLushFlowerStallAndPlanters(propPools,marketGround) {
  const g = new THREE.Group();
  g.name = 'v4-agora-flower-stalls-and-planters';

  const timber = marbleMaterial({ variant: 'timber', tint: 0x825d3b });
  const terracotta=firedClay(0xc26c44);
  terracotta.vertexColors=true;
  const canopyMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 1.0 });

  const shrubMat = new THREE.MeshStandardNodeMaterial({ vertexColors:true, roughness:.82, side:THREE.DoubleSide });
  const grapeMat = hangFruit(new THREE.MeshStandardNodeMaterial({color:0xffffff,vertexColors:true,roughness:.58,metalness:0}),'vine');

  const dummy = new THREE.Object3D();

  // ---- 1. AUTHENTIC SUN-BLEACHED FLOWER & GARLAND SELLER STALLS (100% clear of marble Herm bust at [-362.5, -471.5]!) ----
  const flowerStallSpots = [
    { x: -366.2, z: -477.2, ry: 0.42 },  // Cleanly framed in V4 left-midground, 6.8m clear of Herm bust & 5.5m clear of wellhead!
    { x: -352.0, z: -438.0, ry: 0.18 },  // Central Agora Flower Market (V3!)
  ];
  // Sun-bleached natural unbleached Attic flax linen canopy (eliminates bright electric-blue tent in V4!)
  const heroFlowerCanopyMat = createWovenCanvasMaterial({ animateBreeze: true, tiedEdges:true, sssGain: 0.24, baseTint: 0xbba98f });
  const darkTimber = marbleMaterial({ variant: 'timber', tint: 0x6b4e34 });
  const wickerMat = createWickerMaterial();
  const atticPotMat=firedClay(0xc4714d);
  atticPotMat.roughness=.41;
  atticPotMat.vertexColors=wickerMat.vertexColors=true;
  heroFlowerCanopyMat.vertexColors=true;
  const cover=floristShade();
  const wares=[['bowl',terracotta],['painted',atticPotMat],['basket',wickerMat]].map(([kind,mat])=>{
    const vessel=flowerContainer(kind);
    const parts=flowerVessels.filter(v=>v.kind===kind).map(({x,y,z,sc})=>
      vessel.clone().scale(sc,sc,sc).rotateY(.28*x-.34*z).translate(x,y,z));
    return {kind,mat,geometry:mergeGeometries(parts)};
  });

  for (let fsi = 0; fsi < flowerStallSpots.length; fsi++) {
    const fs = flowerStallSpots[fsi];
    const fg = new THREE.Group();
    fg.position.set(fs.x, marketGround(fs.x,fs.z), fs.z);
    fg.rotation.y = fs.ry;

    // Dark weathered turned cedar poles rooted -0.35m for sloped plazas + timber stall frame + stepped display bench
    const frameMesh = new THREE.Mesh(mergeGeometries([
      ...merchantFrame('florist'), floristShelves(),
    ], false), darkTimber);
    frameMesh.castShadow=frameMesh.receiveShadow=true;
    fg.add(frameMesh);

    const can=new THREE.Mesh(cover,heroFlowerCanopyMat);
    can.castShadow=can.receiveShadow=true;
    fg.add(can);

    const flowers=new THREE.Mesh(flowerDisplay(fsi),new THREE.MeshStandardNodeMaterial({
      vertexColors:true,roughness:.78,side:THREE.DoubleSide,
    }));
    flowers.name='agora-myrtle-wreaths-and-flowers';declareRole(flowers,{front:'none'});
    flowers.castShadow=flowers.receiveShadow=true;
    fg.add(flowers);
    for(const {kind,mat,geometry} of wares){
      const mesh=new THREE.Mesh(geometry,mat);
      mesh.name='agora:florist-'+kind;if(kind==='basket')declareRole(mesh,{front:'solid'});
      mesh.castShadow=mesh.receiveShadow=true;
      fg.add(mesh);
    }
    g.add(fg);
  }

  // ---- 1b. LIVED-IN AGORA MARKET DETRITUS: PACKING STRAW, SPILLED PRODUCE & CLAY SHERDS (V4!) ----
  // Grounded right around V4 market stalls & flower seller (castShadow = false, NO flat polygonal grey pads!)
  {
    const detRnd = mulberry32(406889);
    const strawMat = new THREE.MeshStandardNodeMaterial({color:0xc8a168,roughness:.96,vertexColors:true,side:THREE.DoubleSide});
    const figOliveMat = new THREE.MeshStandardNodeMaterial({ color: 0x4b572c, roughness: 0.84, metalness: 0.0 });
    const gourdMat = new THREE.MeshStandardNodeMaterial({ color: 0x9e7144, roughness: 0.82, metalness: 0.0 });
    const strawGeos = [], produceDropGeos = [], sherdGeos = [];
    const detritusCenters = [
      { x: -366.2, z: -477.2, r: 3.4 }, // V4 flower stall
      { x: -366.5, z: -464.0, r: 3.6 }, // V4 pottery stall
      { x: -374.5, z: -458.0, r: 3.6 }, // V4 textile stall
      { x: -364.5, z: -498.5, r: 3.4 }, // V4 olive-oil & produce stall
      { x: -375.0, z: -501.5, r: 3.2 }, // V4 scribe stall
      { x: -367.5, z: -482.5, r: 2.6 }, // V4 public wellhead spills
      { x: -358.0, z: -468.0, r: 3.0 }, // V4 supply cart chaff sweepings
    ];
    for (const dc of detritusCenters) {
      // Scattered dry packing straw & wicker scraps beneath counters
      for (let s = 0; s < 14; s++) {
        const a = detRnd() * Math.PI * 2;
        const rad = 0.6 + detRnd() * dc.r;
        const px = dc.x + Math.cos(a) * rad;
        const pz = dc.z + Math.sin(a) * rad;
        strawGeos.push(brokenReeds(px,pz,marketGround,detRnd(),detRnd(),detRnd()));
      }
      // Spilled olives/figs & broken terracotta amphora sherds
      for (let f = 0; f < 10; f++) {
        const a = detRnd() * Math.PI * 2;
        const rad = 0.9 + detRnd() * (dc.r * 0.85);
        const px = dc.x + Math.cos(a) * rad;
        const pz = dc.z + Math.sin(a) * rad;
        if(f<6){
          const r=.011+.013*detRnd();
          const fruit=nonIdx(new THREE.SphereGeometry(r,7,5));
          fruit.scale(1.19,.84,1).rotateY(a);
          produceDropGeos.push(fruit.translate(px,marketGround(px,pz)+.82*r,pz));
        }else{
          sherdGeos.push(clayFragment(px,pz,marketGround,detRnd(),detRnd(),detRnd()));
        }
      }
    }
    const addDet = (geos, mat, name) => {
      if (!geos.length) return;
      const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
      m.name = name;
      m.castShadow = false; m.userData.castShadow = false; m.receiveShadow = true;
      g.add(m);
    };
    addDet(strawGeos, strawMat, 'agora-v4-market-straw-chaff');
    addDet(produceDropGeos, figOliveMat, 'agora-v4-spilled-produce');
    addDet(sherdGeos, gourdMat, 'agora-v4-clay-sherds');
  }

  // ---- 2. LARGE SCULPTED CLASSICAL KRATER PLANTER URNS HOLDING LUSH FEATHERY OLIVE/LAUREL SHRUBS (V4 & V3!) ----
  // Smooth 24-segment Classical bell-krater silhouette with moulded foot & rolled lip (eliminates lumpy faceted pot in crop5!)
  const planterProfile = [
    new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.26, 0.00), new THREE.Vector2(0.28, 0.05),
    new THREE.Vector2(0.20, 0.11), new THREE.Vector2(0.17, 0.18), new THREE.Vector2(0.24, 0.25),
    new THREE.Vector2(0.35, 0.40), new THREE.Vector2(0.41, 0.56), new THREE.Vector2(0.40, 0.72),
    new THREE.Vector2(0.36, 0.82), new THREE.Vector2(0.43, 0.88), new THREE.Vector2(0.45, 0.92),
    new THREE.Vector2(0.40, 0.94), new THREE.Vector2(0.34, 0.90),
  ];
  const planterPotGeo = new THREE.LatheGeometry(planterProfile, 24);
  planterPotGeo.computeVertexNormals();
  const planterUrnMat = marbleMaterial({ variant: 'pentelic', tint: 0xd8c8ae, roughness: 0.62, weatheredTrim: true });

  // Footed urns full of flowers in the open are a neoclassical garden habit. No
  // source puts them in the Classical Agora, so only the fantasy scene has them.
  const planterSpots = !fantasy ? [] : [
    // Flanking Stoa of Zeus Eleutherios steps & wings (V4!)
    [-380.65, -498.3], [-386, -470.3], [-387.5, -482.5], [-389.0, -474.5], [-388, -486.4],
    // Keep the court of the archon and the scribe's canopy free of urns.
    ...(fantasy?[[-373.9,-511],[-376.5,-503]]:[]),
    // Flanking Flower Stall & Stoa forecourt (cleanly clear of V4 camera at -348, -478!)
    [-368.5, -473.5], [-372.0, -460.0],
    // V3 Agora central walkways & South Stoa / Bouleuterion terrace
    [-364, -442], [-348, -432], [-388, -412], [-392, -398], [-320, -352], [-302, -304],
  ];

  const pPotIM = new THREE.InstancedMesh(planterPotGeo, planterUrnMat, Math.max(1,planterSpots.length));
  const pShrubIM = new THREE.InstancedMesh(agoraUrnSprays(), shrubMat, Math.max(1,planterSpots.length));
  pPotIM.name='agora:krater-urns';
  pShrubIM.name='agora:krater-sprays';
  for (const im of [pPotIM, pShrubIM]) {
    im.castShadow = im.userData.castShadow = im.receiveShadow = true;
    im.userData.staticPlacements = true;
  }
  planterSpots.forEach(([x, z], i) => {
    // Keep original plant poses after omitting the planter inside the
    // striped stall, and two further planters at the Royal Stoa.
    const variant = i<5 ? i : !fantasy ? i+3 : i+(i>=7 ? 1 : 0);
    const sc = 0.92 + (variant % 3) * 0.10;
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, variant * 1.3, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    pPotIM.setMatrixAt(i, dummy.matrix);
    pShrubIM.setMatrixAt(i, dummy.matrix);
  });
  pPotIM.instanceMatrix.needsUpdate = true;
  pShrubIM.instanceMatrix.needsUpdate = true;
  if(planterSpots.length)g.add(pPotIM, pShrubIM);

  // ---- 3. TAVERN BENCHES, HANGING GRAPE CLUSTERS & WINE AMPHORAE UNDER AGORA PERGOLAS ----
  const agoraPergs = [
    { x: -378, z: -454, ry: 0.18, jarFoot: [-375.9,-450.4] },
    { x: -343, z: -512, ry: 0.35 },
    { x: -366, z: -432, ry: 0.12 },
    { x: -322, z: -348, ry: -0.20 },
    meliteStreet.arbor,
  ];
  const tbIM=arborBatch('table',tavernTable(),timber,agoraPergs.length);
  const pgIM=arborBatch('fruit',tavernGrapes(),grapeMat,agoraPergs.length);
  agoraPergs.forEach((p, i) => {
    dummy.position.set(p.x, propSurfaceY(p.x, p.z), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tbIM.setMatrixAt(i, dummy.matrix);
    pgIM.setMatrixAt(i, dummy.matrix);
    if (propPools) {
      const [ax,az] = p.jarFoot??[p.x+2.1,p.z+1.2];
      const bed=p.jarFoot?ringBed(marketGround,ax,az,.112*.94):propSurfaceY(ax,az);
      propPools.barrels.push({ x: ax, y: bed, z: az, ry: i * 1.1, sc: 0.94 });
      const vx = p.x - 2.1, vz = p.z + 1.1;
      propPools.antiqueVases.push({ x: vx, y: propSurfaceY(vx, vz), z: vz, ry: i * 0.7, sc: 0.90 });
    }
  });
  tbIM.instanceMatrix.needsUpdate = true;
  pgIM.instanceMatrix.needsUpdate = true;
  g.add(tbIM, pgIM);

  return g;
}

/**
 * AC Odyssey Agora & Kerameikos Living Craft Props (`ac_tour_05.jpg`, `ac_landmarks_04.jpg`):
 * - Stacked plump burlap grain/flour sacks
 * - Weathered timber drying racks & stacked wooden crates
 * - Painted Attic red/black-figure pithoi & amphora clusters
 * - Carved marble water basins (louteria) on fluted pedestals
 * - Low dry-stone garden curbs edging Agora & Kerameikos beds
 * Strictly InstancedMeshes, castShadow = false & userData.castShadow = false, V4 Herm 100% clear!
 */
function buildAgoraCraftSacksBasinsAndCurbs(marketGround) {
  const g = new THREE.Group();
  g.name = 'agora-craft-sacks-basins-curbs';

  const burlapMat = new THREE.MeshStandardNodeMaterial({ color: 0xcab998, vertexColors:true, roughness: 0.94, metalness: 0.0 });
  const timberMat = marbleMaterial({ variant: 'timber' });
  const marbleMat = marbleMaterial({ variant: 'pentelic', tint: 0xe2d5be, vertexColors:true, weatheredTrim: true });
  const curbStoneMat = marbleMaterial({ variant: 'poros', tint: 0xc0b096 });
  const waterMat = createCalmWaterMaterial(0x283e42, 0x16262a, 0.20);

  burlapMat.name='agora-burlap';declareFinish(burlapMat,{kind:'cloth'});
  // Keep all three feet separate even on the sloping theatre market.
  const sackGeometry=tiedSack(true);
  const sackSpots = [
    // V4 Agora midground (clear of camera -348,-478 & Herm!)
    { x: -362.5, z: -463.0, ry: 0.45 },
    { x: -371.0, z: -459.5, ry: 1.15 },
    { x: -361.5, z: -496.0, ry: -0.35 },
    { x: -378.5, z: -498.5, ry: 0.80 },
    // V3 Agora central market lanes
    { x: -350.0, z: -440.0, ry: 0.22 },
    { x: -335.0, z: -386.0, ry: 1.40 },
    // Beside the well, clear of both the coping and the tent ropes.
    { x: -315.46, z: -361.45, ry: -0.60 },
    // V6 Theatre Festival stalls
    { x: 78.5, z: 141.0, ry: 0.50 },
    { x: 114.0, z: 142.0, ry: -0.40 },
    // V9 Dipylon Gate & Kerameikos potter's yard (ac_tour_05.jpg!)
    { x: -688.0, z: -769.0, ry: 0.72 },
    sacredPottery.sacks,
    { x: -681.3, z: -807.5, ry: 0.40 },
    // Moved out of Eridanos centerline (-720,-751; 0.39m) beside relocated outside-wall stall (37.9m from Eridanos, 16.4m from wall, 3.05m from Guy 3 stake, resolveCapsule clear).
    { x: -752.4, z: -724.6, ry: -0.41 },
  ];

  // 2. Weathered Timber Drying Rack + Wooden Crates (ac_tour_05.jpg!)
  const rackGeo = mergeGeometries([
    // Slatted wooden drying/storage rack
    boxG(0.10, 1.92, 0.10, -0.88, 0.96, -0.32),
    boxG(0.10, 1.92, 0.10,  0.88, 0.96, -0.32),
    boxG(0.10, 1.92, 0.10, -0.88, 0.96,  0.32),
    boxG(0.10, 1.92, 0.10,  0.88, 0.96,  0.32),
    boxG(1.90, 0.08, 0.68,  0.0, 0.52, 0.0),
    boxG(1.90, 0.08, 0.68,  0.0, 1.16, 0.0),
    boxG(1.90, 0.08, 0.68,  0.0, 1.78, 0.0),
    // Stacked wooden crates beside rack
    boxG(0.76, 0.54, 0.58, 1.42, 0.27, 0.08, 0, 0.14),
    boxG(0.66, 0.46, 0.50, 1.40, 0.77, 0.06, 0, -0.10),
  ], false);

  const rackSpots = [
    { x: -369.5, z: -466.5, ry: 2.35 },
    { x: -380.0, z: -456.5, ry: 1.55 },
    { x: -367.5, z: -501.0, ry: 0.25 },
    { x: -695.0, z: -775.0, ry: 0.80 },
    sacredPottery.rack,
    // Moved off wet Eridanos bank (-727.5,-757; 3.00m) clear of stall FL post (crates 3.09m away) and Guy 1 stake (3.05m away) (36.5m from Eridanos, 28.8m from wall, resolveCapsule clear).
    { x: -762.6, z: -731.7, ry: -0.41 },
  ];

  // 3. Olive-branch ware. The first and third groups stand forward of
  // a rush basket and a tent peg respectively, clear of the pitch.
  const painted=paintedPithos();
  const pithosSpots = [
    { x: -362.84, z: -466, ry: 0.4 },
    { x: -372.5, z: -462.5, ry: 1.6 },
    { x: -367.21, z: -495.25, ry: -0.7 },
    { x: -386.5, z: -484.0, ry: 0.9 },
    { x: -352.0, z: -436.0, ry: 2.1 },
    { x: -690.0, z: -767.0, ry: 0.5 },
    sacredPottery.painted,
    { x: 84.0, z: 158.0, ry: 0.3 },
  ];

  // 4. Carved Marble Water Basins (Louteria) on Fluted Pedestals
  const {body:basinGeo,surface:basinWaterGeo}=turnedBasin();
  const basinSpots=[...civicBasins,twelveGodsBasin].map(({x,z})=>({x,z,y:marketGround(x,z)}));

  // 5. Low Dry-Stone Garden Curbs edging Agora & Kerameikos beds
  const curbGeo = mergeGeometries([
    boxG(3.6, 0.32, 0.42, 0, 0.16, 0),
    boxG(3.72, 0.10, 0.50, 0, 0.34, 0),
  ], false);
  const curbSpots = [
    // The northern edging would pass through the steps of Zeus's wing.
    ...(fantasy?[{ x: -389.5, z: -492.0, ry: Math.PI * 0.5 }]:[]),
    { x: -389.5, z: -473.0, ry: Math.PI * 0.5 },
    ...(fantasy?[{x:-376,z:-508.5,ry:Math.PI*.5}]:[]),
    { x: -698.0, z: -762.0, ry: 0.78 },
    { x: -738.0, z: -748.0, ry: 0.85 },
  ];

  const dummy = new THREE.Object3D();
  const spawnIM = (geo, mat, list, name, yOff = 0) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.name = name;
    declareRole(im,name==='agora:timber-drying-racks'?FURNITURE:{});
    im.userData.castShadow=im.castShadow=mat!==waterMat;
    im.receiveShadow = true;
    list.forEach((p, i) => {
      dummy.position.set(p.x, p.y??propSurfaceY(p.x, p.z, yOff), p.z);
      dummy.rotation.set(0, p.ry || 0, 0);
      dummy.scale.set(p.sc??1,p.sy??1,p.sc??1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    g.add(im);
  };

  const bags=[];
  for(const {x,z,ry} of sackSpots){
    for(const [u,v,sc,sy,turn] of [[-.334,-.06,1.03,1.15,.3],[.321,-.08,.95,.96,1.8],[.012,.477,.88,.87,4.2]]){
      const a=x+u*Math.cos(ry)+v*Math.sin(ry),b=z-u*Math.sin(ry)+v*Math.cos(ry);
      bags.push({x:a,z:b,y:ringBed(marketGround,a,b,.176*sc),sc,sy,ry:ry+turn});
    }
  }
  spawnIM(sackGeometry,burlapMat,bags,'agora:burlap-grain-sacks');
  spawnIM(rackGeo, timberMat, rackSpots, 'agora:timber-drying-racks', -0.02);
  const vessels=[];
  for(const {x,z,ry} of pithosSpots){
    for(const [u,v,sc,sy,turn] of [[0,0,1,1,0],[.72,.22,.76,.82,1.04],[-.62,.34,.62,.68,-.82]]){
      const a=x+u*Math.cos(ry)+v*Math.sin(ry),b=z-u*Math.sin(ry)+v*Math.cos(ry);
      vessels.push({x:a,z:b,y:ringBed(marketGround,a,b,.157*sc),sc,sy,ry:ry+turn});
    }
  }
  spawnIM(painted.geometry,painted.material,vessels,'agora:painted-attic-pithoi');
  spawnIM(basinGeo, marbleMat, basinSpots, 'agora:marble-louteria-basins');
  spawnIM(basinWaterGeo, waterMat, basinSpots, 'agora:marble-louteria-water');
  spawnIM(curbGeo, curbStoneMat, curbSpots, 'agora:dry-stone-garden-curbs', -0.04);

  return g;
}

/** Neighbourhood ovens, watering places and goods set out on the verge. */
function buildStreetLifeOvensTroughsAndWares(propPools,ground) {
  const g = new THREE.Group();
  g.name = 'athens-406bce-street-ovens-troughs-wares';
  addStreetHearths(g,ground,{
    stone:marbleMaterial({variant:'poros',tint:0xb7a78e}),
    timber:marbleMaterial({variant:'timber'}),
    water:createCalmWaterMaterial(0x283e42,0x16262a,.22),
  });

  const wicker=createWickerMaterial();
  wicker.vertexColors=true;
  const {baskets,pitchers}=roadsideSupplies();
  const stock=new THREE.InstancedMesh(produceBasket(),wicker,baskets.length);
  stock.name='athens-roadside-shop-baskets';
  declareRole(stock,{cull:'roadside'});
  stock.receiveShadow=true;
  stock.castShadow=stock.userData.castShadow=true;
  const dummy=new THREE.Object3D();
  baskets.forEach(({x,z,ry,sc},i)=>{
    const pose=streetPose(ground,x,z,ry,sc);
    dummy.position.set(x,pose.y,z);
    dummy.rotation.set(pose.rx,pose.ry,pose.rz);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    stock.setMatrixAt(i,dummy.matrix);
  });
  stock.instanceMatrix.needsUpdate=true;
  g.add(stock);
  // Leave one basket in each group open for serving the next customer.
  for(const [offset,kind] of ['bread','pomegranate'].entries()){
    const mat=new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.72});
    const fruit=new THREE.InstancedMesh(basketFill(kind,{compact:true}),mat,baskets.length/3);
    fruit.name='street-basket-crop-'+kind;
    fruit.receiveShadow=true;
    fruit.castShadow=fruit.userData.castShadow=true;
    for(let i=0;i<fruit.count;i++){
      stock.getMatrixAt(i*3+(offset+i)%3,dummy.matrix);
      fruit.setMatrixAt(i,dummy.matrix);
      fruit.setColorAt(i,new THREE.Color(harvest[kind]));
    }
    fruit.instanceMatrix.needsUpdate=true;
    g.add(fruit);
  }
  if(propPools)for(const {x,z,ry,sc} of pitchers)propPools.jugs.push(streetPose(ground,x,z,ry,sc));

  // Enrich Simon the Shoemaker's Corner (-424, -332) with cobbler workbench, stools & stacked leather/craft crates!
  if (propPools) {
    const {x,z}=meliteStreet.arbor;
    const beside=(du,dv,ry,sc)=>({x:x+du,y:propSurfaceY(x+du,z+dv),z:z+dv,ry,sc});
    propPools.tables2.push(marketTable({x:x-1.8,z:z-4,ry:.72,sc:1.02,small:true},ground).table);
    propPools.chairs.push(beside(-.5,-3.3,2.8,.96));
    propPools.chairs.push(beside(-3.1,-4.7,.4,.94));
    propPools.cheeseBoxes.push(beside(-2.9,-2.7,.35,1.12));
    propPools.barrels.push(beside(1.7,-4.5,1.1,.92));
  }

  return g;
}

// One level bowl with a continuous hoop, three splayed legs and flared
// bronze feet. Vary the length below the hoop, never the height of the rim.
function brazierLeg(x, y, z, angle, ground) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const fx = x + .26 * cos, fz = z + .26 * sin;
  const bottom = ground(fx, fz) - y;
  const profile = [[.001, bottom-.003], [.044, bottom-.003], [.044, bottom+.012],
    [.029, bottom+.031], [.024, bottom+.058], [.020, .483], [.027, .496],
    [.027, .541], [.019, .551], [.023, .913], [.034, .928], [.034, .975]];
  const leg = new THREE.LatheGeometry(profile.map(([r,h]) => new THREE.Vector2(r,h)), 10);
  const p = leg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i);
    const d = .26 - .10 * h;
    const px = x + p.getX(i) + d*cos, pz = z + p.getZ(i) + d*sin;
    // Seat the underside and lip on the local slope, including across a seam.
    const py = h < bottom+.02 ? ground(px,pz) + h - bottom : y + h;
    p.setXYZ(i, px, py, pz);
  }
  leg.computeVertexNormals();
  return nonIdx(leg);
}

/**
 * HERO STREET OF THE TRIPODS 406 BCE LIVING AVENUE DRESSING (`[216, 66] -> [242, -32]`):
 *   - Overhead draped festive woven cloth banners & olive-leaf garlands strung across the avenue between houses
 *   - Real Poly Haven photogrammetry amphorae, crates, wicker baskets, wine barrels & wooden stools clustered
 *     outside shop doorways (STRICTLY >= 2.2m clear of every open doorway of our 8 hero enterable houses!)
 *   - Carved Pentelic marble street benches with sculpted lion-leg supports
 *   - Bronze pedestal/wall braziers with warm glowing charcoal embers & delicate incense wisps
 *   - Inscribed Pentelic marble `horoi` (boundary stones) framing the avenue!
 */
function buildStreetOfTheTripodsHeroDressing(propPools, ground) {
  const g = new THREE.Group();
  g.name = 'street-of-the-tripods-hero-dressing';

  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xdfd3be, weatheredTrim: true });
  const bronze = bronzeMaterial();
  const emberMat = createForgeEmberMaterial();
  const dummy = new THREE.Object3D();

  // Exact open doorway & exterior stair corridors of the 8 hero enterable houses along Street of the Tripods — NEVER block!
  const heroDoorways = [
    [226.76, 43.30, -1], [230.85, 22.71, -1], [234.07, 1.26, -1], [216.25, 25.29, 1],
    [218.55, 3.82, 1], [236.39, -21.11, -1], [222.13, -19.29, 1], [223.80, 62.61, -1],
  ];
  const isClearOfDoors = (x, z, pad = 2.45) => {
    for (let i = 0; i < heroDoorways.length; i++) {
      const [dx, dz, sideDir] = heroDoorways[i];
      if (Math.hypot(x - dx, z - dz) < pad) return false;
      // Keep a clean >= 1.8m approach corridor in front of every East & West exterior staircase!
      const stairPad = sideDir > 0 ? Math.max(pad, 2.85) : Math.max(pad * 0.88, 2.05);
      if (Math.hypot(x - (dx + sideDir * 1.65), z - dz) < stairPad) return false;
    }
    return true;
  };

  g.add(streetPennants(bronze));
  addChoregicSprays(g,tripodSites(),bronze);

  // ---- 2. CARVED PENTELIC MARBLE STREET BENCHES WITH SCULPTED LION-LEG SUPPORTS ----
  const marbleBenchGeo = mergeGeometries([
    // Moulded seat slab with subtle front edge overhang
    boxG(1.96, 0.13, 0.58, 0, 0.50, 0),
    boxG(1.86, 0.06, 0.50, 0, 0.41, 0),
    // Sculpted winged lion-paw bench legs (rooted -0.25m for sloped cobbles)
    boxG(0.18, 0.72, 0.52, -0.76, 0.08, 0),
    boxG(0.18, 0.72, 0.52,  0.76, 0.08, 0),
    boxG(0.24, 0.12, 0.58, -0.76, 0.04, 0.03),
    boxG(0.24, 0.12, 0.58,  0.76, 0.04, 0.03),
    // Carved back-stretcher rail
    boxG(1.42, 0.14, 0.10, 0, 0.28, -0.14),
  ], false);
  const {stock,benches,braziers}=shopfronts();
  const benchSpots = benches.filter((b) => isClearOfDoors(b.x, b.z, 2.3));
  if (benchSpots.length) {
    const bm = new THREE.InstancedMesh(marbleBenchGeo, pentelic, benchSpots.length);
    bm.name = 'tripods-marble-street-benches';
    declareRole(bm,{shadow:'always'});
    bm.castShadow = false; bm.userData.castShadow = false; bm.receiveShadow = true;
    benchSpots.forEach((b, i) => {
      dummy.position.set(b.x, ground(b.x, b.z), b.z);
      dummy.rotation.set(0, b.ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bm.setMatrixAt(i, dummy.matrix);
    });
    bm.instanceMatrix.needsUpdate = true;
    g.add(bm);
  }

  // ---- 3. BRONZE STREET BRAZIERS WITH GLOWING EMBERS FLANKING DOORWAYS & MONUMENTS ----
  const bBowlPts = [
    new THREE.Vector2(0.00, 0.92), new THREE.Vector2(0.14, 0.94),
    new THREE.Vector2(0.28, 1.06), new THREE.Vector2(0.32, 1.18),
    new THREE.Vector2(0.36, 1.21), new THREE.Vector2(0.27, 1.21),
    new THREE.Vector2(0.20, 1.04), new THREE.Vector2(0.00, 1.00),
  ];
  const bowl = nonIdx(new THREE.LatheGeometry(bBowlPts, 32));
  const hoop = nonIdx(new THREE.TorusGeometry(.208, .013, 8, 32).rotateX(Math.PI * .5).translate(0, .52, 0));
  const brazierEmberGeo = nonIdx(new THREE.SphereGeometry(0.22, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1.0, 0.45, 1.0).translate(0, 1.14, 0));
  const brazierSpots = [
    ...braziers,
    [221.4, 51.4, .75*Math.PI], // Set one foot along the diagonal edge of the victory tripod's landing.
  ].filter(([x, z]) => isClearOfDoors(x, z, 2.35));

  if (brazierSpots.length) {
    const bronzeParts = [];
    const emIM = new THREE.InstancedMesh(brazierEmberGeo, emberMat, brazierSpots.length);
    const smIM = new THREE.InstancedMesh(fire('brazier', { y: 1.215, bowl: 0.23 }), fireMaterial(), brazierSpots.length);
    brazierSpots.forEach(([x, z, alignment], i) => {
      const y = ground(x, z);
      const angle = alignment ?? -i * 1.1;
      bronzeParts.push(bowl.clone().translate(x,y,z), hoop.clone().translate(x,y,z));
      for (let k = 0; k < 3; k++) {
        bronzeParts.push(brazierLeg(x, y, z, angle + k * Math.PI * 2 / 3, ground));
      }
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      emIM.setMatrixAt(i, dummy.matrix);
      smIM.setMatrixAt(i, dummy.matrix);
    });
    const brIM = new THREE.Mesh(mergeGeometries(bronzeParts, false), bronze);
    brIM.name = 'tripods-bronze-braziers';
    declareRole(brIM,{shadow:'always'});
    for (const im of [brIM, emIM, smIM]) {
      im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
    }
    emIM.instanceMatrix.needsUpdate = true;
    smIM.instanceMatrix.needsUpdate = true;
    g.add(brIM, emIM, smIM);
  }

  if(propPools){
    for(const [pool,...place] of stock)propPools[pool].push(streetPose(ground,...place));
  }

  return g;
}

// The sampler already checks a 20 cm radius. A curled cat fits within
// that contact area. Sampling a second, larger ring made it hover uphill.
export function animalBase(it,sample,r=.32) {
  if(it.y!==undefined)return it.y;
  const {x,z,yOff=0}=it;
  if(!sample)return propSurfaceY(x,z,yOff);
  const center=sample(x,z);
  if(it.compact)return center+yOff;
  return Math.max(center,sample(x+r,z),sample(x-r,z),sample(x,z+r),sample(x,z-r))+yOff;
}

function addStreetAnimals(g, rootGroup, ground, herds=null) {
  const animalBatches = [];
  rootGroup.userData._animalWalkableY = null;
  rootGroup.userData.regroundAnimals = (sampleY) => {
    rootGroup.userData._animalWalkableY = sampleY;
    const d = new THREE.Object3D();
    for (let bi = 0; bi < animalBatches.length; bi++) {
      const { im, instances } = animalBatches[bi];
      for (let i = 0; i < instances.length; i++) {
        const it = instances[i];
        const baseWalkY = animalBase(it,sampleY,.42);
        it.syncContact?.(baseWalkY);
        d.position.set(it.x, baseWalkY, it.z);
        d.rotation.set(it.rx || 0, it.yaw || 0, it.rz || 0);
        d.scale.setScalar(it.sc || 1.0);
        d.updateMatrix();
        im.setMatrixAt(i, d.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
    }
  };
  const streetAnimals=tripodsAnimals(ground);

  // =========================================================================
  // ROUND 58 PHOTOREALISTIC FULL-PBR MEDITERRANEAN ANIMALS (14 CC0 ANATOMICAL GLBs!)
  //   - Uses EACH GLB's real embedded UV-mapped 1024x1024 PBR maps (BaseColor, Normal, ORM)
  //     preserving crisp fur/wool/feathers, realistic hooves/claws/beaks, and glossy wet eyes!
  //   - Supports multi-material GLBs (e.g., `donkey_laden` w/ woven wicker panniers & terracotta amphorae)
  //   - Subtle Mediterranean sun fur/feather grazing rim + alive breathing/head-bob vertex animation
  //     with feet/paws/hooves 100% pinned at local y === 0.000m!
  // =========================================================================
  const buildAnimalPbrMaterial = (rawMat, spec, slotIdx = 0) => {
    const isBird = Boolean(spec.isBird);
    const isResting = spec.id === 'dog_resting' || spec.id === 'cat_resting';
    const srcMap = rawMat?.map || null;
    const srcNor = rawMat?.normalMap || null;
    const srcRough = rawMat?.roughnessMap || null;
    const mat = new THREE.MeshStandardNodeMaterial({
      color: rawMat?.color ? rawMat.color.clone() : new THREE.Color(0xffffff),
      map: srcMap,
      normalMap: srcNor,
      // Smooth normal scale kills single-pixel specular fireflies on fur/feathers!
      normalScale: new THREE.Vector2(isBird ? 0.64 : 0.68, isBird ? 0.64 : 0.68),
      aoMap: rawMat?.aoMap || null,
      aoMapIntensity: rawMat?.aoMap ? 0.45 : 0.0,
      roughness: isBird ? 0.78 : 0.84,
      metalness: 0.0,
    });
    mat.name = `animal-pbr:${spec.id}:${slotIdx}`;

    if (srcMap) {
      srcMap.colorSpace = THREE.SRGBColorSpace;
      srcMap.anisotropy = 4;
    }
    if (srcNor) srcNor.anisotropy = 4;
    const gp = positionGeometry;
    const wp = positionWorld;
    const phase = wp.x.mul(0.43).add(wp.z.mul(0.67));
    const groundPin = isResting
      ? smoothstep(0.06, 0.22, gp.y)
      : smoothstep(0.04, isBird ? 0.11 : 0.28, gp.y);
    const breathAmp = isResting ? 0.0022 : (isBird ? 0.0022 : 0.0050);
    const breathY = sin(time.mul(isBird ? 3.2 : 1.9).add(phase)).mul(breathAmp).mul(groundPin);
    const frontMask = isResting
      ? float(0.0)
      : smoothstep(0.04, isBird ? 0.14 : 0.36, gp.z).mul(groundPin);
    const isPecking = spec.id === 'chicken_peck' || spec.id === 'pigeon_pecking';
    const headBobAmp = isPecking ? 0.010 : (isBird ? 0.006 : 0.009);
    const headBobY = sin(time.mul(isPecking ? 4.6 : (isBird ? 3.4 : 1.7)).add(phase.mul(1.7))).mul(headBobAmp).mul(frontMask);
    const animPosNode = positionLocal.add(vec3(float(0.0), breathY.add(headBobY), float(0.0)));

    const isHairCardSlot = (rawMat?.name || '').toLowerCase().includes('mane') || (rawMat?.name || '').toLowerCase().includes('goat_beard');
    if (isHairCardSlot) {
      const hairMat = new THREE.MeshStandardNodeMaterial({
        color: new THREE.Color(0xffffff),
        map: srcMap,
        roughness: 0.72,
        metalness: 0.0,
        alphaTest: 0.34,
        side: THREE.DoubleSide,
      });
      hairMat.name = `animal-hair:${spec.id}:${slotIdx}`;
      hairMat.positionNode = animPosNode;
      if (srcMap) {
        hairMat.colorNode = texture(srcMap).rgb;
        hairMat.opacityNode = texture(srcMap).a;
      }
      const wnH = normalize(normalWorldGeometry);
      const vdH = normalize(cameraPosition.sub(wp));
      const frH = pow(clamp(float(1.0).sub(abs(dot(wnH, vdH))), 0.0, 1.0), float(2.8));
      const sunH = clamp(dot(wnH, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.25, 1.0);
      const baseH = srcMap ? texture(srcMap).rgb : vec3(0.20, 0.12, 0.07);
      hairMat.emissiveNode = baseH.mul(0.10).add(SKY_UNIFORMS.sunColor.mul(frH).mul(sunH).mul(0.12));
      return hairMat;
    }

    const isEyeSlot = (rawMat?.name || '').toLowerCase().includes('eye');
    if (isEyeSlot) {
      const isSheepEye = spec.id === 'sheep_grazing' || spec.id === 'sheep_alert';
      const eyeMat = new THREE.MeshStandardNodeMaterial({
        color: new THREE.Color(0xffffff),
        map: srcMap,
        roughness: isSheepEye ? 0.22 : 0.04, // Prevents blinding white GGX sun-hotspot on tilted head-down grazing sheep (`A11`!)
        metalness: 0.0,
        envMapIntensity: isSheepEye ? 0.08 : 0.18,
      });
      eyeMat.name = `animal-eye:${spec.id}:${slotIdx}`;
      eyeMat.positionNode = animPosNode;
      if (srcMap) {
        // Keep eye iris 100% true to its 256px natural texture (NEVER multiplied by coat tint!)
        eyeMat.colorNode = texture(srcMap).rgb;
      }
      const wnE = normalize(normalWorldGeometry);
      const vdE = normalize(cameraPosition.sub(wp));
      const hvE = normalize(SKY_UNIFORMS.sunDir.add(vdE));
      // Natural liquid-glass cornea specular sky catchlight (restrained on wool sheep so grazing head-down eyes NEVER blow out white!)
      const catchlight = pow(clamp(dot(wnE, hvE), 0.0, 1.0), float(165.0)).mul(isSheepEye ? 0.35 : 2.3);
      const skyGlint = pow(clamp(float(1.0).sub(abs(dot(wnE, vdE))), 0.0, 1.0), float(3.2)).mul(isSheepEye ? 0.05 : 0.11);
      const eyeRgb = srcMap ? texture(srcMap).rgb : vec3(0.3, 0.2, 0.1);
      const bakedGlint = smoothstep(0.92, 0.98, eyeRgb.r).mul(smoothstep(0.90, 0.97, eyeRgb.b));
      eyeMat.emissiveNode = SKY_UNIFORMS.sunColor.mul(catchlight.add(skyGlint).add(bakedGlint.mul(isSheepEye ? 0.45 : 0.90))).add(eyeRgb.mul(0.08));
      return eyeMat;
    }

    // Natural gleaming sunlit equine coat sheen (`minR=0.28`) on bay horse (`A08`), lanolin matte wool on sheep!
    const isWool = spec.id === 'sheep_grazing' || spec.id === 'sheep_alert';
    const isHorse = spec.id === 'horse_standing';
    const coatGrain = mx_noise_float(gp.mul(isBird ? 95.0 : (isWool ? 64.0 : 62.0))).mul(0.5).add(0.5);
    const fineStrand = mx_noise_float(vec3(gp.x.mul(isWool ? 96.0 : 185.0), gp.y.mul(isWool ? 96.0 : 52.0), gp.z.mul(isWool ? 96.0 : 185.0))).mul(0.5).add(0.5);
    const baseRough = srcRough ? texture(srcRough).g : float(isBird ? 0.80 : (isHorse ? 0.36 : 0.82));
    const isWetEye = srcRough ? float(1.0).sub(smoothstep(0.05, 0.12, baseRough)) : float(0.0);
    const minR = isHorse ? 0.28 : (isWool ? 0.86 : 0.60);
    const coatR = clamp(baseRough.add(coatGrain.sub(0.5).mul(0.18)).add(fineStrand.sub(0.5).mul(0.12)), float(minR), float(0.97));
    mat.roughnessNode = mix(coatR, float(0.035), isWetEye);
    // Crisp tactile fur/wool/feather micro-albedo grain + lanolin/dust warmth near lower legs & hooves
    if (srcMap) {
      const baseTex = texture(srcMap).rgb;
      const microMod = float(0.90).add(coatGrain.mul(0.11)).add(fineStrand.mul(0.09));
      const legDust = isResting ? float(0.0) : float(1.0).sub(smoothstep(0.02, isBird ? 0.08 : 0.22, gp.y));
      const dustyCol = mix(baseTex.mul(microMod), vec3(0.66, 0.58, 0.46), legDust.mul(isWool ? 0.26 : 0.10));
      mat.colorNode = dustyCol;
    }
    // Soft ground-contact AO under paws/hooves (smoothly feathered on curled cat so ZERO horizontal band slices its flank!)
    const contactAO = isResting
      ? mix(float(0.84), float(1.0), smoothstep(0.0, 0.05, gp.y))
      : mix(float(0.36), float(1.0), smoothstep(0.0, 0.12, gp.y));
    mat.aoNode = clamp(contactAO.mul(float(0.86).add(coatGrain.mul(0.14))), 0.30, 1.0);
    mat.positionNode = animPosNode;

    // Soft Mediterranean backlit fur/wool/feather rim + subtle warm stone-bounce shadow lift (zero crushed black coats!)
    const wn = normalize(normalWorldGeometry);
    const viewDir = normalize(cameraPosition.sub(wp));
    const fresnel = pow(clamp(float(1.0).sub(abs(dot(wn, viewDir))), 0.0, 1.0), float(isWool ? 2.4 : 3.4));
    const sunUp = clamp(dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.20, 1.0);
    const halfVecA = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
    const eyeCatchA = pow(clamp(dot(wn, halfVecA), 0.0, 1.0), float(110.0)).mul(0.95).mul(isWetEye);
    const rimGain = isWool ? 0.26 : 0.15;
    const furRim = vec3(0.13, 0.11, 0.085).mul(SKY_UNIFORMS.sunColor).mul(fresnel).mul(sunUp).mul(groundPin).mul(rimGain);
    const rawCol = rawMat?.color ? rawMat.color : new THREE.Color(0.25, 0.20, 0.16);
    const shadowBounce = srcMap
      ? texture(srcMap).rgb.mul(vec3(0.085, 0.076, 0.064))
      : vec3(rawCol.r * 0.08, rawCol.g * 0.07, rawCol.b * 0.06);
    mat.emissiveNode = furRim.add(shadowBounce).add(SKY_UNIFORMS.sunColor.mul(eyeCatchA));
    return mat;
  };

  // Soft radial ground-contact AO shadow disc pool shared across ALL 14 animal species ->
  // locks EVERY hoof, paw, belly & claw solidly onto sunlit cobbles/sand/grass (`A01`–`A12` grounding fix!)
  // CRITICAL FIX (`A04` cat horizontal line!): update each shadow disc's exact `y + 0.006` INSIDE the async
  // GLB `.load()` callback using the EXACT SAME `liveWalkY` as the animal mesh so NO shadow disc ever floats
  // 8cm above the cobbles slicing across the 22cm curled cat's waist!
  const _animalShadowSpots = [];
  let _animalShadowIM = null;
  const _animalShadowDummy = new THREE.Object3D();
  const _addAnimalContactShadow = (it, y, rx, rz) => {
    const idx = _animalShadowSpots.length;
    const {x,z,rx:pitch=0,yaw=0,rz:roll=0}=it;
    _animalShadowSpots.push({ x, y, z, rx, rz, pitch, yaw, roll });
    return idx;
  };
  const _syncAnimalShadowY = (idx, y) => {
    const s = _animalShadowSpots[idx];
    if (!s) return;
    s.y = y;
    if (_animalShadowIM) {
      _animalShadowDummy.position.set(s.x, s.y, s.z);
      _animalShadowDummy.rotation.set(s.pitch, s.yaw, s.roll);
      _animalShadowDummy.scale.set(s.rx, 1.0, s.rz);
      _animalShadowDummy.updateMatrix();
      _animalShadowIM.setMatrixAt(idx, _animalShadowDummy.matrix);
      _animalShadowIM.instanceMatrix.needsUpdate = true;
    }
  };

  const spawnAnimalSpecies = (spec, instances) => {
    if(streetAnimals[spec.id])instances=[...streetAnimals[spec.id],...instances];
    if (!instances || instances.length === 0) return;
    if (herds) { herds.push({id:spec.id,instances}); return; } // living/beasts.js moves them
    const shadowIndices = [];
    const liveWalkY0 = rootGroup?.userData?._animalWalkableY;
    for (let i = 0; i < instances.length; i++) {
      const it = instances[i];
      const y0 = animalBase(it,liveWalkY0);
      const scA = it.sc || 1.0;
      const sRx = (spec.shadowRx || (spec.isBird ? 0.16 : 0.44)) * scA;
      const sRz = (spec.shadowRz || (spec.isBird ? 0.22 : 0.80)) * scA;
      const index=_addAnimalContactShadow(it,y0+.006,sRx,sRz);
      shadowIndices.push(index);
      it.syncContact=y=>_syncAnimalShadowY(index,y+.005);
    }
    const url = addressOf(`/external_assets/pbr/models/animals/${spec.id}.glb`);
    const p = new Promise((resolve) => {
      _propGltfLoader.load(
        url,
        (gltf) => {
          gltf.scene.updateMatrixWorld(true);
          const srcMeshes = [];
          gltf.scene.traverse((o) => {
            if (o.isMesh && o.geometry) srcMeshes.push(o);
          });
          if (!srcMeshes.length) { resolve(null); return; }

          // Compute unified min.y across all sub-meshes so multi-material GLBs stay perfectly aligned & grounded!
          let globalMinY = Infinity;
          const prepared = [];
          for (let mi = 0; mi < srcMeshes.length; mi++) {
            const sm = srcMeshes[mi];
            const geo = sm.geometry.clone();
            if (sm.matrixWorld && !sm.matrixWorld.equals(new THREE.Matrix4())) {
              geo.applyMatrix4(sm.matrixWorld);
            }
            if (!geo.attributes.normal) geo.computeVertexNormals();
            geo.computeBoundingBox();
            if (geo.boundingBox && geo.boundingBox.min.y < globalMinY) {
              globalMinY = geo.boundingBox.min.y;
            }
            if (!geo.attributes.uv && geo.attributes.position) {
              const pa = geo.attributes.position;
              const uva = new Float32Array(pa.count * 2);
              for (let i = 0; i < pa.count; i++) {
                uva[i * 2] = (pa.getX(i) + pa.getZ(i)) * 0.5;
                uva[i * 2 + 1] = pa.getY(i) * 0.5;
              }
              geo.setAttribute('uv', new THREE.BufferAttribute(uva, 2));
            }
            const rawMat = Array.isArray(sm.material) ? sm.material[0] : sm.material;
            prepared.push({ geo, rawMat });
          }

          const d = new THREE.Object3D();
          const col = new THREE.Color();
          const liveWalkY = rootGroup?.userData?._animalWalkableY;
          let firstCell = null;

          for (let mi = 0; mi < prepared.length; mi++) {
            const { geo, rawMat } = prepared[mi];
            if (Number.isFinite(globalMinY) && Math.abs(globalMinY) > 0.0005) {
              geo.translate(0, -globalMinY, 0);
            }
            geo.computeBoundingBox();
            geo.computeBoundingSphere();

            const mat = buildAnimalPbrMaterial(rawMat, spec, mi);
            const im = new THREE.InstancedMesh(geo, mat, instances.length);
            im.name = mi === 0 ? `animals:${spec.id}` : `animals:${spec.id}:part${mi}`;
            declareRole(im,{moves:'animal',cull:'placed'});
            im.castShadow = Boolean(spec.castShadow);
            im.userData.castShadow = Boolean(spec.castShadow);
            // The close cascade resolves the curled cat now. It must also
            // receive the moving shadow from the market awning.
            im.receiveShadow = true;
            im.userData.receiveShadow = true;
            im.frustumCulled = true;

            for (let i = 0; i < instances.length; i++) {
              const it = instances[i];
              const y = animalBase(it,liveWalkY);
              d.position.set(it.x, y, it.z);
              d.rotation.set(it.rx || 0, it.yaw || 0, it.rz || 0);
              d.scale.setScalar(it.sc || 1.0);
              d.updateMatrix();
              im.setMatrixAt(i, d.matrix);
              if (mi === 0 && shadowIndices[i] !== undefined) {
                // Keep contact shadow disc locked strictly 5mm above exact final animal ground `y` (`A04` horizontal plane fix!)
                _syncAnimalShadowY(shadowIndices[i], y + 0.005);
              }
              // Keep natural photorealistic PBR albedo crisp (gentle variation only on slot 0 coat!)
              col.setHex(mi === 0 ? (it.tint || 0xffffff) : 0xffffff);
              im.setColorAt(i, col);
            }
            im.instanceMatrix.needsUpdate = true;
            if (im.instanceColor) im.instanceColor.needsUpdate = true;
            const cells = partitionPropInstancedMesh(g, im, {
              gridN: 3,
              minTotalTris: 18000,
              streetDetailMaxDist: 145,
              instancesRef: instances,
              batchCollector: animalBatches,
            });
            if (!firstCell) firstCell = cells[0] || im;
          }
          console.log(`[animals-pbr] instanced ${spec.id}.glb: ${instances.length} instances (${prepared.length} mat part${prepared.length > 1 ? 's' : ''})`);
          resolve(firstCell);
        },
        undefined,
        () => resolve(null),
      );
    });
    _propModelPromises.push(p);
  };

  // --- 1. Laden Attic Pack Donkeys ---
  spawnAnimalSpecies(
    { id: 'donkey_laden', isBird: false, castShadow: true },
    [
      { x: -287.6, z: -384.6, yaw: -0.78, sc: 1.02, tint: 0xffffff, yOff: 0.03 }, // 11 cleanly atop flush limestone path beside cart!
      { ...marketAnimals.southLoad, yaw:  0.92, sc: 1.00, tint: 0xf6efe6 },
      { x: -336.8, z: -432.5, yaw: -2.15, sc: 1.00, tint: 0xffffff },
      { x: -346.5, z: -446.8, yaw:  1.15, sc: 0.98, tint: 0xf4eadf },
      { x: -366.8, z: -468.8, yaw:  0.48, sc: 0.98, tint: 0xffffff },
      { x: -442.6, z: -536.9, yaw:  0.82, sc: 1.02, tint: 0xffffff },
      { ...marketAnimals.northLoad, yaw: -2.28, sc: 0.98, tint: 0xf2e8dc },
      { x: -524.2, z: -124.2, yaw: -0.72, sc: 0.96, tint: 0xffffff },
      { x:  144.5, z: -231.2, yaw: -2.20, sc: 0.96, tint: 0xf8f1e8 },
      { x:  201.5, z: -289.0, yaw:  0.85, sc: 0.96, tint: 0xffffff },
      { x: -697.8, z: -790.2, yaw:  0.76, sc: 1.00, tint: 0xffffff }, // Moved 6.5m clear of A09 yoked Dipylon oxen!
    ],
  );

  // --- 2. Unladen Attic Donkeys / Mules ---
  spawnAnimalSpecies(
    { id: 'donkey_standing', isBird: false, castShadow: true },
    [
      { x: -284.2, z: -379.5, yaw:  2.35, sc: 0.98, tint: 0xffffff },
      { x: -431.8, z: -529.6, yaw:  0.75, sc: 1.00, tint: 0xefe5d8 },
      { x: -342.4, z: -439.2, yaw: -1.45, sc: 0.96, tint: 0xffffff },
      { x: -533.5, z: -116.5, yaw:  1.15, sc: 0.95, tint: 0xf4ece2 },
      { x:  134.0, z: -238.5, yaw:  0.95, sc: 0.96, tint: 0xffffff },
      { x: -694.0, z: -776.5, yaw:  0.85, sc: 0.98, tint: 0xf4eee6 }, // Dead-center 100% open Dipylon flagstone plaza (`A07`, ZERO bushes, ZERO curb seam!)
    ],
  );

  // --- 3. Classical Greek Cavalry / Processional Horses ---
  spawnAnimalSpecies(
    { id: 'horse_standing', isBird: false, castShadow: true },
    [
      { x: -435.4, z: -530.8, yaw:  0.84, sc: 1.00, tint: 0xffffff },
      { ...marketAnimals.southHorse, yaw: -2.42, sc: 0.98, tint: 0xf4e4d6 },
      { x: -351.8, z: -458.5, yaw:  1.25, sc: 0.98, tint: 0xe6d8c8 },
      { x: -693.8, z: -785.2, yaw: -2.25, sc: 1.02, tint: 0xffffff },
      { x: -687.7, z: -802.4, yaw: -2.35, sc: 1.00, tint: 0xdccbb8 },
      { ...marketAnimals.eastHorse, yaw:  0.85, sc: 1.00, tint: 0xece2d4 }, // Moved cleanly off G10/14 Propylaea Sacred Ramp onto flat Agora!
    ],
  );

  // --- 4. Heavy Yoked Attic Draft Oxen (shifted onto open Dipylon road dirt strictly clear of cemetery stone stele block in `A09`!) ---
  spawnAnimalSpecies(
    { id: 'ox_draft', isBird: false, castShadow: true },
    [
      { x: -705.2, z: -794.2, yaw:  0.76, sc: 0.98, tint: 0xffffff },
      { x: -703.8, z: -795.6, yaw:  0.78, sc: 0.96, tint: 0xf0e0d0 },
      { x: -742.2, z: -828.9, yaw:  0.78, sc: 0.98, tint: 0xffffff },
      { x: -509.6, z: -609.6, yaw:  0.78, sc: 0.98, tint: 0xf2e4d6 },
      { x: -214.5, z: -32.0,  yaw:  1.10, sc: 0.98, tint: 0xffffff },
    ],
  );
  // Continuous carved weathered-oak double-yoke beam (`zygon`) seated cleanly ON TOP of BOTH paired Dipylon oxen's wooden collars + braided rawhide lashings (`A09`)!
  {
    const ox1 = [-705.2, -794.2], ox2 = [-703.8, -795.6];
    const yawOx = 0.77;
    const fwdX = Math.sin(yawOx) * 0.20, fwdZ = Math.cos(yawOx) * 0.20;
    const w1x = ox1[0] + fwdX, w1z = ox1[1] + fwdZ;
    const w2x = ox2[0] + fwdX, w2z = ox2[1] + fwdZ;
    const y1 = propSurfaceY(w1x, w1z), y2 = propSurfaceY(w2x, w2z);
    const mx = 0.5 * (w1x + w2x), mz = 0.5 * (w1z + w2z);
    // Seated cleanly ON TOP of the twin sculpted collar horn-pegs (`+1.20m`, ZERO horn/neck clipping!)
    const my = Math.min(y1, y2) + 1.20;
    // Sculpted hand-carved Classical Attic arched weathered-oak double yoke (`zygon`) with carved neck cradles,
    // central bronze draft ring & dark braided leather harness lashings snugly gripping each ox's wooden collar (`A09`!)
    const yokeLen = Math.hypot(w2x - w1x, w2z - w1z) + 0.56;
    const yokeGeo = new THREE.BoxGeometry(yokeLen, 0.095, 0.115, 28, 3, 3);
    const yp = yokeGeo.attributes.position;
    for (let vi = 0; vi < yp.count; vi++) {
      const vx = yp.getX(vi), vy = yp.getY(vi), vz = yp.getZ(vi);
      // Graceful Classical double-arched profile: raised over each ox's neck cradle & tapered hand-carved end-knobs!
      const nx1 = Math.exp(-Math.pow((vx + 0.94) / 0.28, 2));
      const nx2 = Math.exp(-Math.pow((vx - 0.94) / 0.28, 2));
      const archLift = (nx1 + nx2) * 0.048;
      const endTaper = 1.0 - 0.34 * Math.pow(Math.abs(vx) / (yokeLen * 0.5), 2.5);
      // Softly chamfered timber edges so it reads as hand-adzed weathered oak, NOT a sharp box or smooth dowel!
      const bevel = (Math.abs(vy) > 0.032 && Math.abs(vz) > 0.042) ? 0.86 : 1.0;
      yp.setXYZ(vi, vx, vy * endTaper * bevel + archLift, vz * endTaper * bevel);
    }
    yokeGeo.computeVertexNormals();
    const yokeMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 });
    const ylp = positionGeometry;
    const oakGrain = mx_noise_float(vec3(ylp.x.mul(9.0), ylp.y.mul(88.0), ylp.z.mul(88.0))).mul(0.5).add(0.5);
    const oakSplit = mx_noise_float(vec3(ylp.x.mul(3.2), ylp.y.mul(36.0), ylp.z.mul(36.0))).mul(0.5).add(0.5);
    yokeMat.colorNode = mix(vec3(0.20, 0.12, 0.06), vec3(0.42, 0.28, 0.15), oakGrain.mul(0.65).add(oakSplit.mul(0.35)));
    yokeMat.roughnessNode = clamp(float(0.86).add(oakGrain.sub(0.5).mul(0.16)), 0.76, 0.97);
    yokeMat.normalNode = bumpMap(oakGrain.mul(0.65).add(oakSplit.mul(0.35)), float(0.76));
    const strapMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0 });
    const ropeTwist = sin(ylp.x.mul(110.0).add(ylp.y.mul(110.0))).mul(0.5).add(0.5);
    strapMat.colorNode = mix(vec3(0.18, 0.10, 0.05), vec3(0.34, 0.21, 0.11), ropeTwist);
    const ringMat = new THREE.MeshStandardNodeMaterial({ color: 0x6b522c, roughness: 0.44, metalness: 0.82 });
    const yokeGrp = new THREE.Group();
    yokeGrp.name = 'animals:dipylon-double-ox-yoke';
    // Seated flush directly ON each ox's sculpted neck collar (`my - 0.035` eliminates floating gap!)
    yokeGrp.position.set(mx, my - 0.035, mz);
    yokeGrp.rotation.y = Math.atan2(-(w2z - w1z), w2x - w1x);
    const beamM = new THREE.Mesh(yokeGeo, yokeMat);
    beamM.castShadow = true; beamM.receiveShadow = true;
    yokeGrp.add(beamM);
    // Snug carved wooden saddle pads + curved wooden/leather U-shaped throat yoke bows wrapping cleanly under each ox's neck (`A09`!)
    const padGeo = new THREE.BoxGeometry(0.24, 0.048, 0.125);
    const strapGeo = new THREE.TorusGeometry(0.058, 0.012, 8, 16);
    const throatBowGeo = new THREE.TorusGeometry(0.215, 0.020, 8, 22, Math.PI * 1.18);
    for (const sx of [-0.94, 0.94]) {
      const pad = new THREE.Mesh(padGeo, yokeMat);
      pad.position.set(sx, -0.014, 0); pad.castShadow = true; yokeGrp.add(pad);
      // Authentic Classical Attic wooden U-bow (`zeugle`) hugging BOTH oxen's necks tightly right under yoke beam (ZERO sliver gap on right ox in `A09`!)
      const uBow = new THREE.Mesh(throatBowGeo, strapMat);
      uBow.position.set(sx, -0.174, sx < 0 ? 0.125 : 0.145);
      uBow.rotation.set(0.30, 0, Math.PI * 0.91);
      uBow.scale.set(0.82, 0.98, 1.0);
      uBow.castShadow = true; uBow.receiveShadow = true;
      yokeGrp.add(uBow);
      for (const [dxL, dAng] of [[-0.048, -0.22], [0.0, 0.0], [0.048, 0.22]]) {
        const bow = new THREE.Mesh(strapGeo, strapMat);
        bow.position.set(sx + dxL, 0.012, 0);
        bow.rotation.set(0.08, Math.PI * 0.5 + dAng, 0);
        bow.scale.set(1.02, 0.98, 1.0);
        bow.castShadow = true;
        yokeGrp.add(bow);
      }
    }
    // Central braided rawhide lashing wrapping the yoke beam cleanly for the pole hitch
    for (const dxC of [-0.028, 0.0, 0.028]) {
      const cStrap = new THREE.Mesh(strapGeo, strapMat);
      cStrap.position.set(dxC, 0.0, 0);
      cStrap.rotation.set(0, Math.PI * 0.5, 0);
      cStrap.scale.set(1.00, 0.94, 1.0);
      cStrap.castShadow = true;
      yokeGrp.add(cStrap);
    }
    g.add(yokeGrp);
  }

  // --- 5. Classical Laconian Hounds (Standing & Resting — ZERO clipping/burial!) ---
  spawnAnimalSpecies(
    { id: 'dog_standing', isBird: false, castShadow: true },
    [
      { x: -291.4, z: -388.2, yaw:  0.95, sc: 1.00, tint: 0xffffff, yOff: 0.015 }, // 11 golden right third of crop_08 (100% uncropped!)
      { x: -306.5, z: -388.2, yaw: -1.15, sc: 0.98, tint: 0xf2e4d4 },
      { x: -332.8, z: -427.6, yaw: -2.05, sc: 0.98, tint: 0xffffff },
      { x: -363.40, z: -478.00, yaw:  0.85, sc: 0.96, tint: 0xebd8c4 }, // Shifted 0.42m cleanly clear of P08 dark wooden chest corner!
      { x: -443.4, z: -542.6, yaw:  0.78, sc: 1.00, tint: 0xffffff }, // Moved clear of P09 Panathenaic Way walkers!
      { x: -703.4, z: -786.8, yaw:  0.95, sc: 0.98, tint: 0xf4e8da }, // Strictly clear of Dipylon reed blades & bushes!
      { x:  148.2, z: -227.6, yaw: -2.10, sc: 0.96, tint: 0xffffff },
      { x: -516.8, z: -130.8, yaw: -0.55, sc: 0.96, tint: 0xeddcc8 },
    ],
  );
  spawnAnimalSpecies(
    { id: 'dog_resting', isBird: false, castShadow: true, shadowRx: 0.38, shadowRz: 0.54 },
    [
      { x: -287.2,  z: -388.2, yaw: -2.15, sc: 1.00, tint: 0xffffff, yOff: -0.016 }, // 11 sunny earthen verge beside cart
      { x: -343.2,  z: -436.0, yaw:  1.45, sc: 0.98, tint: 0xebd8c4, yOff: -0.016 },
      { x: -522.4,  z: -132.2, yaw:  0.42, sc: 0.96, tint: 0xffffff, yOff: -0.016 },
      { x:  142.5,  z: -233.2, yaw: -1.65, sc: 0.96, tint: 0xf2e4d4, yOff: -0.016 },
    ],
  );

  // --- 6. Mediterranean Goats (warm dappled cream-ochre, chestnut-piebald & dark Attic mountain coats — ZERO plastic white!) ---
  spawnAnimalSpecies(
    { id: 'goat_standing', isBird: false, castShadow: true, shadowRx: 0.32, shadowRz: 0.58 },
    [
      { x: -294.2, z: -381.8, yaw:  1.15, sc: 0.96, tint: 0xcab090 },
      { x: -523.5, z: -131.5, yaw: -0.95, sc: 0.96, tint: 0xb9946e }, // 06 Melite rocky grass verge (chestnut-fawn)
      { x: -531.5, z: -121.2, yaw:  1.65, sc: 0.94, tint: 0x8f7256 }, // dark-horned Attic mountain goat
      { x: -738.8, z: -826.3, yaw:  0.55, sc: 0.98, tint: 0xd2bc9c },
      { x: -620.5, z:  -44.0, yaw:  1.25, sc: 1.00, tint: 0xa6825e },
      { x: -612.0, z:  -48.5, yaw: -2.10, sc: 0.96, tint: 0xc8ae8c },
      { x: -292.0, z: -124.0, yaw:  0.75, sc: 0.98, tint: 0x8c7058 },
      { x:  314.8, z:  249.2, yaw: -0.95, sc: 0.98, tint: 0xf4ece2, yOff: 0.016 }, // A10 open sunlit Ilissos meadow (ZERO curb/bush clipping!)
      { x:   28.5, z:  168.0, yaw:  1.45, sc: 0.96, tint: 0xd4be9e },
    ],
  );
  spawnAnimalSpecies(
    { id: 'goat_grazing', isBird: false, castShadow: true, shadowRx: 0.30, shadowRz: 0.56 },
    [
      { x: -525.0, z: -130.6, yaw:  2.25, sc: 0.95, tint: 0xd6c09e },
      { x: -736.4, z: -826.0, yaw: -0.85, sc: 0.98, tint: 0xb48e6a },
      { x: -624.0, z:  -45.2, yaw: -1.15, sc: 1.00, tint: 0x94765a },
      { x: -616.5, z:  -47.8, yaw:  0.45, sc: 0.96, tint: 0xd0b896 },
      { x: -608.8, z:  -51.0, yaw:  2.55, sc: 0.98, tint: 0xab8662 },
      { x: -286.5, z: -126.5, yaw: -1.80, sc: 0.96, tint: 0xcab292 },
      { x: -281.0, z: -121.0, yaw:  0.95, sc: 0.95, tint: 0x8b6e56 },
      { x:  316.0, z:  248.6, yaw: -1.95, sc: 0.98, tint: 0xf2e8da, yOff: 0.016 }, // A10 grazing goat strictly >= 2.0m clear of ALL sheep (ZERO head-in-sheep clip!)
      { x:  316.5, z:  240.0, yaw: -2.05, sc: 0.96, tint: 0x7e644c },
      { x:   24.2, z:  171.5, yaw: -0.65, sc: 0.95, tint: 0xbe9a74 },
      { x:   31.5, z:  165.2, yaw:  2.15, sc: 0.94, tint: 0xd8c4a6 },
    ],
  );

  // --- 7. Woolly Attic Grazing Sheep Herds (unbleached lanolin cream, warm ochre-fleece & dappled dun — clear of Rotunda steps!) ---
  spawnAnimalSpecies(
    { id: 'sheep_grazing', isBird: false, castShadow: true, shadowRx: 0.34, shadowRz: 0.60 },
    [
      { x: -738.1, z: -823.4, yaw:  0.65, sc: 0.98, tint: 0xdfd0b6 },
      { x: -739.7, z: -825.0, yaw: -1.25, sc: 0.96, tint: 0xd0bc9e },
      { x: -628.0, z:  -48.0, yaw:  0.85, sc: 1.00, tint: 0xdac9ae },
      { x: -622.5, z:  -52.5, yaw: -1.95, sc: 0.96, tint: 0xc4ae8e },
      { x: -614.0, z:  -54.0, yaw:  1.35, sc: 0.98, tint: 0xe2d4bc },
      { x: -296.5, z: -129.0, yaw: -0.75, sc: 0.96, tint: 0xd5c2a4 },
      { x: -290.0, z: -132.5, yaw:  2.35, sc: 0.95, tint: 0xc2ab8c },
      { x:  312.5, z:  248.7, yaw: -1.75, sc: 0.98, tint: 0xf4eee4, yOff: 0.018 }, // A11 foreground grazing sheep
      { x:  319.7, z:  245.1, yaw:  0.95, sc: 0.96, tint: 0xe6dac8, yOff: 0.018 },
      { x:  322.7, z:  242.9, yaw:  2.65, sc: 0.95, tint: 0xddd0bc, yOff: 0.018 },
      { x:   21.5, z:  167.0, yaw:  1.15, sc: 0.95, tint: 0xdccbb0 },
    ],
  );
  // 2nd distinct head-up alert sheep pose (`A11` -> right beside foreground grazing sheep, ZERO cloned grazing flock!)
  spawnAnimalSpecies(
    { id: 'sheep_alert', isBird: false, castShadow: true, shadowRx: 0.28, shadowRz: 0.48 },
    [
      { x:  313.7, z:  250.3, yaw: -2.35, sc: 0.98, tint: 0xefe5d6, yOff: 0.018 }, // Proud head-up alert sheep right beside grazing sheep in `A11`!
      { x:  308.4, z:  246.2, yaw: -2.45, sc: 0.95, tint: 0xebe2d4, yOff: 0.018 }, // Cleared from bottom-right crop edge of A11!
      { x:  317.8, z:  246.4, yaw:  1.45, sc: 0.96, tint: 0xdfd4c2, yOff: 0.018 },
    ],
  );

  // --- 8. Sculpted Mediterranean Chickens (3 Truly Distinct Hen Breeds: Speckled Buff-Cream, Warm Russet, Barred Slate-Grey + Rooster!) ---
  const chickenSpots = [
    { x: -286.3, z: -390.5, yaw:  1.15, peck: true,  tint: 0xe6b688, sc: 0.98, yOff: 0.015 }, // 11 open sunny verge spaced >=1.5m perpendicular to camera!
    { x: -287.8, z: -389.8, yaw: -1.35, peck: false, tint: 0xf6eee2, sc: 0.96, yOff: 0.015 },
    { x: -289.2, z: -389.1, yaw:  2.25, peck: true,  tint: 0xc89268, sc: 0.94, yOff: 0.015 },
    { x: -304.2, z: -389.6, yaw:  0.65, peck: true,  tint: 0xdca478, sc: 0.96 },
    { x: -305.0, z: -390.2, yaw: -2.15, peck: false, tint: 0xf2e6d6, sc: 0.95 },
    { x: -331.4, z: -426.2, yaw:  0.95, peck: true,  tint: 0xd8a274, sc: 0.96, yOff: 0.015 },
    { x: -332.0, z: -426.8, yaw: -1.85, peck: false, tint: 0xf4eadc, sc: 0.94, yOff: 0.015 },
    { x: -363.6, z: -475.8, yaw:  1.15, peck: true,  tint: 0xe0aa7c, sc: 0.96 },
    { x: -364.2, z: -476.4, yaw: -1.45, peck: false, tint: 0xf6eee0, sc: 0.94 },
    { x: -363.1, z: -476.8, yaw:  2.45, peck: true,  tint: 0xc08c66, sc: 0.92 },
    { x: -522.2, z: -129.6, yaw:  0.45, peck: true,  tint: 0xdca87c, sc: 0.94 },
    { x: -523.0, z: -129.0, yaw: -2.10, peck: false, tint: 0xf4eadc, sc: 0.94 },
    { x:  146.4, z: -229.2, yaw:  1.35, peck: true,  tint: 0xc48e66, sc: 0.94 },
    { x:  147.2, z: -228.6, yaw: -1.15, peck: false, tint: 0xf2e8da, sc: 0.94 },
  ];
  spawnAnimalSpecies({ id: 'chicken_stand', isBird: true, castShadow: true, shadowRx: 0.14, shadowRz: 0.20 }, chickenSpots.filter((c) => !c.peck));
  spawnAnimalSpecies({ id: 'chicken_peck',  isBird: true, castShadow: true, shadowRx: 0.14, shadowRz: 0.22 }, chickenSpots.filter((c) => c.peck));

  // --- 9. Mediterranean Rock Doves / City Pigeons ---
  const pigeonSpots = [
    ...houseDoves(),
    { x: -292.2, z: -389.2, yaw:  0.95, peck: true,  tint: 0xffffff, sc: 1.08, yOff: 0.015 }, // 11 cleanly inside crop_08 right third!
    { x: -292.7, z: -389.8, yaw: -1.25, peck: false, tint: 0xf2eee8, sc: 1.04, yOff: 0.015 },
    { x: -291.6, z: -389.6, yaw:  2.45, peck: true,  tint: 0xe6e8ec, sc: 1.02, yOff: 0.015 },
    { x: -334.5, z: -428.5, yaw: -0.65, peck: true,  tint: 0xffffff, sc: 1.06 },
    { x: -335.2, z: -429.0, yaw:  1.85, peck: false, tint: 0xeeeae4, sc: 1.04 },
    { x: -365.4, z: -483.8, yaw:  0.55, peck: true,  tint: 0xffffff, sc: 1.05 },
    { x: -366.1, z: -484.4, yaw: -2.05, peck: false, tint: 0xf2eee8, sc: 1.02 },
    { x: -447.6, z: -551.2, yaw:  0.95, peck: true,  tint: 0xffffff, sc: 1.06 },
    { x: -446.8, z: -550.4, yaw: -1.65, peck: false, tint: 0xece8e2, sc: 1.02 },
    { x:  -54.5, z:  -16.5, yaw:  1.15, peck: true,  tint: 0xffffff, sc: 1.08 },
    { x:  -53.8, z:  -15.8, yaw: -1.45, peck: false, tint: 0xf6f4f0, sc: 1.05 },
    { x:  -89.5, z:  -35.2, yaw:  2.05, peck: false, tint: 0xffffff, sc: 1.05 },
    { x:  -90.2, z:  -34.6, yaw: -0.85, peck: true,  tint: 0xeeece8, sc: 1.02 },
    { x: -703.0, z: -793.2, yaw:  1.45, peck: true,  tint: 0xffffff, sc: 1.04 },
    { x:  149.6, z: -226.8, yaw: -1.95, peck: false, tint: 0xf0ece6, sc: 1.04 },
  ];
  spawnAnimalSpecies({ id: 'pigeon_perched', isBird: true, castShadow: true, shadowRx: 0.12, shadowRz: 0.17 }, pigeonSpots.filter((c) => !c.peck));
  spawnAnimalSpecies({ id: 'pigeon_pecking', isBird: true, castShadow: true, shadowRx: 0.14, shadowRz: 0.20 }, pigeonSpots.filter((c) => c.peck));

  // --- 10. Sunbathing Mediterranean Street Cats ---
  spawnAnimalSpecies(
    { id: 'cat_resting', isBird: false, castShadow: true, shadowRx: 0.28, shadowRz: 0.30 },
    [
      { x: -291.8, z: -390.6, yaw:  1.15, sc: 1.06, tint: 0xffffff, yOff: 0.02 }, // 11 golden lower-right foreground cleanly inside crop_08!
      { x: -331.8, z: -426.0, yaw: -2.25, sc: 1.04, tint: 0xf6eee4, yOff: 0.025 }, // 08 open cobbles east of path curb (ZERO curb clip!)
      { x: -517.4, z: -129.6, yaw:  1.15, sc: 1.05, tint: 0xffffff, yOff: 0.02 },
      { x:  149.8, z: -225.8, yaw: -0.95, sc: 1.05, tint: 0xf8f0e6, yOff: 0.02 },
    ],
  );

  // --- 10b. Soft Radial Ground-Contact AO Shadow Discs Beneath ALL 14 Animal Species (`A01`–`A12`!) ---
  if (_animalShadowSpots.length > 0) {
    const shGeo = new THREE.PlaneGeometry(2.0, 2.0);
    shGeo.rotateX(-Math.PI * 0.5);
    const shMat = new THREE.MeshBasicNodeMaterial({
      color: 0x16110b,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    declareFinish(shMat, { kind: 'shadow' });
    const uvSh = uv().sub(vec2(0.5, 0.5)).mul(2.0);
    const r2 = dot(uvSh, uvSh);
    // Grounded weighty contact AO shadow strictly beneath paws/belly/cat (`0.52` core -> anchors `A04` cat & `A02` hound solidly!)
    shMat.opacityNode = clamp(float(1.0).sub(smoothstep(0.02, 0.72, r2)), 0.0, 1.0).pow(float(1.65)).mul(0.52);
    const shIM = new THREE.InstancedMesh(shGeo, shMat, _animalShadowSpots.length);
    _animalShadowIM = shIM;
    shIM.name = 'animals:contact-ao-shadows';
    declareRole(shIM,{moves:'animal'});
    shIM.castShadow = false;
    shIM.userData.castShadow = false;
    shIM.receiveShadow = false;
    shIM.renderOrder = 1;
    const sd = new THREE.Object3D();
    for (let i = 0; i < _animalShadowSpots.length; i++) {
      const s = _animalShadowSpots[i];
      sd.position.set(s.x, s.y, s.z);
      sd.rotation.set(s.pitch, s.yaw, s.roll);
      sd.scale.set(s.rx, 1.0, s.rz);
      sd.updateMatrix();
      shIM.setMatrixAt(i, sd.matrix);
    }
    shIM.instanceMatrix.needsUpdate = true;
    g.add(shIM);
  }

}

function buildStreetClutter(rootGroup, ground, animals, herds) {
  const g = new THREE.Group();
  g.name = 'tripods-agora-street-clutter';
  const rnd = mulberry32(4062424);
  if (animals) addStreetAnimals(g, rootGroup, ground, herds);

  // Keep the Ilissos meadow and street scatter in both versions of the city.
  {
    const pd = new THREE.Object3D();
    // 76 lush real Poly Haven CC0 3D photogram grass tufts (`grass_medium_02.glb`) clustered densely on Ilissos grassy meadow (`x=308..317, z=240..252`)!
    const grassSpots = [
      [309.4, 245.4, 1.05], [309.9, 245.1, 1.00], [310.3, 244.6, 0.94], [310.7, 245.3, 0.98],
      [311.1, 244.1, 0.96], [311.6, 243.9, 1.06], [312.0, 243.5, 0.92], [312.3, 244.5, 0.94],
      [312.0, 248.5, 1.12], [312.5, 248.7, 1.08], [313.0, 249.1, 1.02], [312.7, 248.1, 0.98],
      [310.5, 249.3, 1.04], [311.0, 249.6, 0.98], [311.4, 250.0, 0.92], [311.1, 248.8, 0.96],
      [313.5, 247.6, 1.06], [314.0, 247.8, 1.00], [314.4, 248.2, 0.92], [313.8, 247.0, 0.96],
      [313.2, 249.3, 0.94], [313.9, 249.1, 0.92], [314.5, 248.7, 0.86], [310.0, 246.1, 0.96],
      [310.9, 246.5, 1.02], [311.7, 247.0, 0.98], [312.5, 246.5, 0.96], [313.3, 246.0, 0.98],
      [309.7, 244.3, 0.92], [311.9, 249.5, 0.96], [313.3, 248.6, 1.00], [314.7, 247.4, 0.92],
      [309.0, 244.5, 0.96], [309.5, 246.9, 1.00], [310.4, 247.8, 0.98], [311.6, 247.9, 1.04],
      [312.9, 247.3, 0.96], [314.1, 246.5, 0.94], [314.9, 245.7, 0.92], [313.7, 245.0, 0.96],
      [312.8, 243.7, 0.98], [311.3, 243.1, 0.94], [310.2, 243.5, 0.96], [309.3, 246.1, 0.94],
      [311.5, 245.7, 1.02], [312.3, 245.5, 0.98], [310.6, 244.0, 0.96], [314.3, 248.9, 0.94],
      [313.2, 249.9, 0.96], [312.1, 250.3, 0.92], [310.0, 248.9, 0.96], [309.2, 247.7, 0.92],
      [315.1, 248.1, 0.90], [313.9, 249.5, 0.94], [310.8, 245.6, 1.02], [311.9, 244.8, 0.98],
      [312.4, 248.4, 1.08], [312.8, 248.8, 1.04], [311.7, 248.9, 1.00], [313.1, 248.3, 1.02],
      [311.3, 244.4, 1.02], [309.7, 244.8, 1.00], [310.4, 245.2, 0.98], [311.8, 244.3, 1.04],
      [310.5, 248.3, 0.98], [312.1, 247.6, 1.00], [313.4, 248.1, 0.98], [314.2, 247.4, 0.96],
      [310.1, 247.3, 0.96], [311.0, 247.5, 0.98], [312.3, 247.1, 1.00], [313.0, 246.6, 0.96],
      [311.2, 249.2, 1.02], [312.3, 249.4, 1.04], [312.7, 249.6, 1.00], [313.6, 249.0, 0.98],
    ];
    const grnd = mulberry32(4066410);
    _propModelPromises.push(new Promise((resolve) => {
      _propGltfLoader.load(
        '/external_assets/pbr/models/props/grass_medium_02.glb',
        (gltf) => {
          const meshes = [];
          gltf.scene.updateMatrixWorld(true);
          gltf.scene.traverse((o) => { if (o.isMesh && o.geometry) meshes.push(o); });
          for (let mi = 0; mi < meshes.length; mi++) {
            const m = meshes[mi];
            const gg = m.geometry.clone();
            gg.applyMatrix4(m.matrixWorld);
            const rawM = Array.isArray(m.material) ? m.material[0] : m.material;
            if (rawM?.map) rawM.map.anisotropy = 4;
            // Warm sunlit Mediterranean Attica pasture grass (wide soft sunlit blades -> ZERO T10 pepper-confetti aliasing!)
            const gMat = new THREE.MeshLambertNodeMaterial({
              map: rawM?.map || null,
              alphaTest: 0.20,
              reflectivity: 0.0,
              side: THREE.DoubleSide,
            });
            gMat.name = `ilissos-pasture-grass-${mi}`;
            grows(declareFinish(gMat, { kind: 'leaf' }),'grass');
            const gTex = rawM?.map ? texture(rawM.map) : vec4(vec3(0.28, 0.28, 0.16), float(1.0));
            const gLuma = gTex.r.mul(0.30).add(gTex.g.mul(0.59)).add(gTex.b.mul(0.11));
            const warmPasture = vec3(gLuma.mul(1.22), gLuma.mul(1.24), gLuma.mul(0.76));
            const gCol = mix(gTex.rgb, warmPasture, float(0.55)).mul(vec3(1.02, 1.00, 0.78));
            // P0-5 FIX (T14): Soft, low, overlapping warm golden-ochre & dusty-olive Attica summer meadow drifts (ZERO vertical bristle confetti in T10!)
            const gAlbed = clamp(mix(gCol, vec3(0.32, 0.29, 0.16), float(0.62)), vec3(0.16, 0.15, 0.08), vec3(0.42, 0.38, 0.24));
            const gDist = length(cameraPosition.sub(positionWorld));
            const gAlpha = min(float(1.0), gTex.a.mul(mix(float(1.0), float(1.42), smoothstep(float(6.0), float(28.0), gDist))));
            gMat.colorNode = vec4(gAlbed, gAlpha);
            const grassN = normalize(mix(vec3(0.0, 1.0, 0.0), normalize(normalWorldGeometry), float(0.15)));
            gMat.normalNode = normalize(transformNormalByViewMatrix(grassN, cameraViewMatrix));
            const gH = clamp(positionGeometry.y.mul(2.8), 0.0, 1.0);
            gMat.emissiveNode = gAlbed.mul(mix(float(0.36), float(0.48), gH)).mul(SKY_UNIFORMS.dayFactor);
            // Expand into dense soft overlapping pasture carpet drifts on BOTH right sheep paddock AND left Rotunda lawn (`P2-2`)!
            const denseGrassSpots = [];
            for (let gi = 0; gi < grassSpots.length; gi++) {
              const [gx, gz, gsc] = grassSpots[gi];
              denseGrassSpots.push([gx, gz, gsc]);
              denseGrassSpots.push([gx + (grnd() - 0.5) * 0.9, gz + (grnd() - 0.5) * 0.9, gsc * (0.85 + grnd() * 0.35)]);
            }
            // P1-3 FIX (T21): Compute exact visible camera-left flank of T10 ([305,226] -> [345,268]) in (Forward, Left) camera coordinates!
            // F = (+0.690, +0.724), LEFT = (+0.724, -0.690): dist = 7..34m ahead, side = 5.2..19.5m left -> seamless lush golden-olive left lawn!
            for (let li = 0; li < 240; li++) {
              const distF = 7.0 + grnd() * 27.0;
              const sideL = 5.2 + grnd() * 14.5;
              const lx = 305.0 + distF * 0.690 + sideL * 0.724;
              const lz = 226.0 + distF * 0.724 - sideL * 0.690;
              const tR = Math.max(0, Math.min(1, ((lx - 292) * 48 + (lz - 208) * 57) / (48 * 48 + 57 * 57)));
              const dRoad = Math.hypot(lx - (292 + 48 * tR), lz - (208 + 57 * tR));
              if (dRoad < 4.9) continue;
              denseGrassSpots.push([lx, lz, 1.10 + grnd() * 0.48]);
            }
            const gim = new THREE.InstancedMesh(gg, gMat, denseGrassSpots.length);
            gim.name = `ilissos:pasture-polyhaven-grass:${mi}`;
            gim.castShadow = false;
            gim.receiveShadow = true;
            // Keep a clean 0.34m hoof-clearance exclusion around the foreground Ilissos sheep so grass never slices ankles (`A11`)!
            const sheepPts = animals ? [[312.5, 248.7], [310.9, 249.5], [313.9, 247.7]] : [];
            for (let gi = 0; gi < denseGrassSpots.length; gi++) {
              let [gx, gz, gsc] = denseGrassSpots[gi];
              for (const [sx, sz] of sheepPts) {
                const d = Math.hypot(gx - sx, gz - sz);
                if (d < 0.34) {
                  const ang = Math.atan2(gz - sz, gx - sx);
                  gx = sx + Math.cos(ang) * 0.42;
                  gz = sz + Math.sin(ang) * 0.42;
                }
              }
              pd.position.set(gx, propSurfaceY(gx, gz, 0.01), gz);
              pd.rotation.set(0, grnd() * Math.PI * 2, 0);
              pd.scale.set(gsc * 1.62, gsc * 0.56, gsc * 1.62);
              pd.updateMatrix();
              gim.setMatrixAt(gi, pd.matrix);
            }
            gim.instanceMatrix.needsUpdate = true;
            gim.computeBoundingSphere();
            g.add(gim);
          }
          resolve(true);
        },
        undefined,
        () => resolve(false),
      );
    }));
  }

  // 2. `01` Street of the Tripods Non-Uniform Wall-Base & Cobble-Edge Clutter (clear of 02 Nikias doorway!)
  //    - Cracked/broken terracotta amphora lying at right wall base + 14 non-uniform curved potsherds
  {
    const clayMat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.90, metalness: 0.0 });
    const sherdGeos = [];
    // Fit a rigid piece of fired clay to the slope, then settle it until its
    // lowest point touches the actual shoulder, road or junction triangle.
    function seatClay(g, x, z, tint) {
      const p = g.attributes.position;
      const pigment = new Float32Array(p.count * 3);
      const body = new THREE.Color(tint ?? 0xb06644), core = new THREE.Color(0xc68a62);
      for (let i = 0; i < p.count; i++) {
        // The pale, porous fracture contrasts with the fired outer face.
        const edge = tint !== undefined && Math.abs(g.attributes.normal.getY(i)) < .5;
        (edge ? core : body).toArray(pigment, i*3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(pigment, 3));
      const dx = ground(x+.08,z) - ground(x-.08,z);
      const dz = ground(x,z+.08) - ground(x,z-.08);
      g.rotateZ(Math.atan2(dx,.16)).rotateX(-Math.atan2(dz,.16));
      let y = -Infinity;
      for (let i = 0; i < p.count; i++) {
        y = Math.max(y, ground(x+p.getX(i), z+p.getZ(i)) - p.getY(i));
      }
      sherdGeos.push(nonIdx(g.translate(x, y-.002, z)));
    }
    // Broken half-amphora resting on its side by right house wall corner (224.8, 55.3)
    const bPts = [
      new THREE.Vector2(0.02, 0.0), new THREE.Vector2(0.07, 0.09),
      new THREE.Vector2(0.17, 0.28), new THREE.Vector2(0.16, 0.40),
      new THREE.Vector2(0.11, 0.46),
    ];
    const brokenAmp = new THREE.LatheGeometry(bPts, 9, 0, Math.PI * 1.45);
    brokenAmp.rotateZ(Math.PI * 0.48);
    brokenAmp.rotateY(0.65);
    seatClay(brokenAmp, 224.8, 55.3);
    // Sherds at the wall, beside the dedication and along the left verge.
    const sherdClusters = [
      [224.8, 55.3, 7, 0.85],
      [218.2, 55.8, 4, 0.46],
      [215.8, 58.1, 3, 0.65],
    ];
    for (const [cx, cz, cnt, spread] of sherdClusters) {
      for (let i = 0; i < cnt; i++) {
        const sx = cx + (rnd() - 0.5) * spread * 2;
        const sz = cz + (rnd() - 0.5) * spread * 2;
        // A fractured wall has thickness and curvature. Keep the generator's
        // six draws per piece so the surrounding scene retains its seed.
        const w = .036 + rnd()*.090, d = .031 + rnd()*.075;
        const sGeo = new THREE.BoxGeometry(w, .006, d, 5, 1, 1);
        const arc = w*(.045 + rnd()*.07), apex = (rnd()-.5)*1.5, skew = (rnd()-.5)*.71;
        const p = sGeo.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const u = p.getX(k)*2/w, v = p.getZ(k)*2/d;
          const slope = Math.abs(u-apex) / (u < apex ? 1+apex : 1-apex);
          const fracture = 1 - slope*(v > 0 ? .83 : .51) + .122*Math.sin(8*u+v+sx*7);
          p.setXYZ(k, p.getX(k), p.getY(k) + arc*(1-u*u),
            p.getZ(k)*fracture + skew*u*d);
        }
        const tint = [0x975535, 0xb66c46, 0x84432b, 0xb7734f][i%4];
        seatClay(sGeo.rotateY(rnd() * Math.PI * 2), sx, sz, tint);
      }
    }
    const cleanSherds = sherdGeos.map((sg) => {
      if (sg.attributes.uv) sg.deleteAttribute('uv');
      sg.computeVertexNormals();
      return sg;
    });
    const sherdMesh = new THREE.Mesh(mergeGeometries(cleanSherds, false), clayMat);
    sherdMesh.name = 'tripods:broken-amphora-and-sherds';
    sherdMesh.castShadow = false;
    sherdMesh.userData.castShadow = false;
    sherdMesh.receiveShadow = true;
    g.add(sherdMesh);
  }
  //    - Clustered curved golden-umber straw wisps strictly around handbarrow wheel, broken amphora & chicken verge
  {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.07, 0.004, 0),
      new THREE.Vector3(-0.02, 0.014, 0.016),
      new THREE.Vector3(0.03, 0.012, -0.012),
      new THREE.Vector3(0.08, 0.004, 0.006),
    ]);
    const strawGeo = new THREE.TubeGeometry(curve, 4, 0.005, 4, false);
    const strawMat = new THREE.MeshStandardNodeMaterial({ color: 0x9c824c, roughness: 0.95, metalness: 0.0 });
    const strawClusters = [
      [222.4, 58.6, 12, 0.65], // Under & beside handbarrow wheel
      [224.8, 55.6, 10, 0.60], // Beside right wall base & broken amphora
      [215.7, 58.2, 12, 0.85], // Around pecking chickens on left verge
    ];
    const strawPts = [];
    for (const [cx, cz, cnt, spread] of strawClusters) {
      for (let i = 0; i < cnt; i++) {
        const sx = cx + (rnd() - 0.5) * spread * 2;
        const sz = cz + (rnd() - 0.5) * spread * 2;
        strawPts.push(streetPose(ground,sx,sz,rnd()*Math.PI*2,.85+rnd()*.55,-.001));
      }
    }
    const strawIM = new THREE.InstancedMesh(strawGeo, strawMat, strawPts.length);
    strawIM.name = 'tripods:clustered-street-straw';
    declareRole(strawIM,{front:'none'});
    strawIM.castShadow = false;
    strawIM.userData.castShadow = false;
    strawIM.receiveShadow = true;
    const d = new THREE.Object3D();
    for (let i = 0; i < strawPts.length; i++) {
      const p = strawPts[i];
      d.position.set(p.x,p.y,p.z);
      d.rotation.set(p.rx,p.ry,p.rz);
      d.scale.setScalar(p.sc);
      d.updateMatrix();
      strawIM.setMatrixAt(i, d.matrix);
    }
    strawIM.instanceMatrix.needsUpdate = true;
    strawIM.computeBoundingSphere();
    strawIM.frustumCulled = true;
    g.add(strawIM);
  }

  return g;
}

/**
 * Round 32 [12/07 life]: Scene-lit billowing, 28°-downwind-drifting warm woodsmoke puffs!
 *   - Uses scene-lit MeshStandardNodeMaterial w/ distinctly warm ash/ochre-grey albedo so smoke
 *     reads as authentic warm-neutral grey woodsmoke even under cool cloud shadow (NEVER icy sky-blue!)
 */
function createAerialSmokeWispMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexColors: false,
  });
  mat.name = 'athens-aerial-hearth-kiln-smoke-tsl';
  declareFinish(mat,{kind:'plume',variant:'chimneySmoke'});

  const uvCoord = uv();
  const u = uvCoord.x;
  const v = uvCoord.y;
  const wp = positionWorld;
  const pData = attribute('color', 'vec3'); // r = plume height t (0..1), g = puff phase, b = vertical puff lighting
  const tH = pData.x;
  const pSeed = pData.y;

  // Gentle organic thermal breeze sway (uses positionLocal ONLY — never positionWorld in vertex stage!)
  const bendMask = pow(clamp(tH, 0.0, 1.0), float(1.35));
  const swayX = sin(time.mul(0.48).add(tH.mul(3.6)).add(pSeed.mul(6.28))).mul(bendMask).mul(1.25);
  const swayZ = cos(time.mul(0.41).add(tH.mul(3.2)).sub(pSeed.mul(5.1))).mul(bendMask).mul(0.95);
  mat.positionNode = positionLocal.add(vec3(swayX, float(0.0), swayZ));

  // Soft radial Gaussian puff envelope (eliminates ALL rectangular card edges & vertical stripes!)
  const centered = uvCoord.sub(vec2(0.5, 0.5)).mul(2.0);
  const radDist = length(centered);
  const radialFade = pow(clamp(float(1.0).sub(radDist), 0.0, 1.0), float(1.75));

  // Strong multi-octave 3D fBM puff breakup carving organic curling cloudlets & clear gaps
  const n1 = mx_fractal_noise_float(
    vec3(wp.x.mul(0.14).add(u.mul(1.8)), wp.y.mul(0.12).sub(time.mul(0.12)), wp.z.mul(0.14).add(v.mul(1.8))),
    3,
    2.1,
    0.54,
  ).mul(0.5).add(0.5);
  const n2 = mx_noise_float(
    vec3(wp.x.mul(0.32).sub(pSeed.mul(4.0)), wp.y.mul(0.28).sub(time.mul(0.18)), wp.z.mul(0.32)),
  ).mul(0.5).add(0.5);
  const puffMask = smoothstep(0.22, 0.74, n1.mul(0.68).add(n2.mul(0.32)));

  // Smooth fade-in at kiln flue + airy top-40% dissipation; peak ~0.25 so plumes read softly through 12's aerial haze!
  const baseFade = smoothstep(0.0, 0.12, tH);
  const topFade = float(1.0).sub(smoothstep(0.46, 0.98, tH));
  const alpha = clamp(radialFade.mul(puffMask).mul(baseFade).mul(topFade).mul(0.56), 0.0, 0.26);

  // Scene-lit warm ash-ochre woodsmoke albedo (warmer golden-grey compensates cool cloud-shadow tint -> NEVER blue-grey!)
  const litShade = clamp(v.mul(0.55).add(tH.mul(0.28)).add(n2.mul(0.22)), 0.0, 1.0);
  const smokeCol = mix(color(0x9e8c76), color(0xe0cfb6), litShade);
  mat.colorNode = smokeCol;
  mat.opacityNode = alpha;
  // Subtle warm-sun wrap so shaded undersides stay warm dusty grey rather than absorbing cool blue hemisphere light
  mat.emissiveNode = smokeCol.mul(SKY_UNIFORMS.sunColor).mul(vec3(0.14, 0.12, 0.095)).mul(litShade.mul(0.6).add(0.4));
  return mat;
}

function buildHearthAndKilnSmokeWisps() {
  const g = new THREE.Group();
  g.name = 'athens-hearth-and-kiln-smoke-wisps';
  const smokeMat = createAerialSmokeWispMaterial();

  // Build 8 overlapping ascending angled puff cloud sprites along a 28°-downwind-leaning curved trajectory
  // Widens fast from ~2.4m at base to 13–15m dissolving puffs aloft (ZERO vertical pole artifacts!)
  const buildBillowPlumeGeo = (height, baseW, topW, driftX, driftZ, faceYaw, seed) => {
    const parts = [];
    const nPuffs = 8;
    for (let p = 0; p < nPuffs; p++) {
      const t = (p + 0.35) / nPuffs; // 0.04 .. 0.92
      // Widen fast with height (2.4m base -> 13-15m wide dissolving puffs!)
      const sz = baseW + (topW - baseW) * Math.pow(t, 0.70);
      // Curved downwind trajectory leaning ~28 deg in the upper half + organic lateral puff offset
      const bend = Math.pow(t, 1.24);
      const cx = driftX * bend + Math.sin(p * 2.1 + seed) * sz * 0.14;
      const cy = t * height;
      const cz = driftZ * bend + Math.cos(p * 1.7 - seed) * sz * 0.14;

      // Two gently angled crossed puff sprites per puff station oriented toward the aerial vista
      for (let vIdx = 0; vIdx < 2; vIdx++) {
        const pl = new THREE.PlaneGeometry(sz, sz * (0.86 + (p % 2) * 0.14), 1, 1);
        pl.rotateZ(((p * 0.73 + vIdx * 1.1 + seed) % 1.0 - 0.5) * 0.9);
        pl.rotateY(faceYaw + (vIdx === 0 ? -0.32 : 0.42) + Math.sin(p + seed) * 0.20);
        pl.translate(cx, cy, cz);
        const ni = nonIdx(pl);
        const nV = ni.attributes.position.count;
        const cArr = new Float32Array(nV * 3);
        const pPhase = ((p * 0.37 + vIdx * 0.53 + seed * 0.19) % 1.0 + 1.0) % 1.0;
        for (let vi = 0; vi < nV; vi++) {
          cArr[vi * 3 + 0] = t;
          cArr[vi * 3 + 1] = pPhase;
          cArr[vi * 3 + 2] = 0.5;
        }
        ni.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
        parts.push(ni);
      }
    }
    return mergeGeometries(parts, false);
  };

  // Round 43 [12]: Purged the 2 Kerameikos kiln plumes that blurred as grey diagonal smudges across
  // the left Themistoclean curtain wall in `12_dipylon_wall_v9`; kept only the 2 distant far-east city plumes!
  const plumeSpecs = [
    { x:  275.0, z: -165.0, baseOff: 6.6, h: 28.0, bw: 2.4, tw: 14.2, dx:  15.5, dz: -1.5, yaw:  0.10, seed: 5.9 }, // 07 Upper-right city roof #1
    { x:  315.0, z: -205.0, baseOff: 6.8, h: 31.0, bw: 2.6, tw: 15.2, dx:  16.8, dz: -1.7, yaw:  0.10, seed: 7.4 }, // 07 Upper-right city roof #2
  ];

  for (let i = 0; i < plumeSpecs.length; i++) {
    const p = plumeSpecs[i];
    const geo = buildBillowPlumeGeo(p.h, p.bw, p.tw, p.dx, p.dz, p.yaw, p.seed);
    const m = new THREE.Mesh(geo, smokeMat);
    m.name = `athens:smoke-wisp-${i}`;
    m.position.set(p.x, heightAt(p.x, p.z) + p.baseOff, p.z);
    m.castShadow = false;
    m.userData.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 4;
    g.add(m);
  }
  return g;
}

/**
 * Round 27 [11] Agora Market Floor Clutter Around Stalls:
 *   - Non-uniform clusters of baskets (CC0 wicker + tipped wicker w/ spilled olives/figs/pomegranates),
 *     slumped tied burlap grain sacks, upright & leaning terracotta amphorae stacked tightly against
 *     visible V4 stall wooden posts & public wellhead, low merchant crates & curved potsherds!
 *   - Central pedestrian walkway (x in [-362,-350], z in [-482,-472]) stays 100% clear!
 */
function buildV4AgoraMarketFloorClutter(propPools,marketGround) {
  const g = new THREE.Group();
  g.name = 'v4-agora-market-floor-clutter';
  const rnd = mulberry32(406927);

  const terracottaMat = transportClay(0xb96c46);
  const paleClayMat = transportClay(0xc99c74);
  const burlapMat = new THREE.MeshStandardNodeMaterial({ color: 0xac9978, vertexColors:true, roughness: 0.96, metalness: 0.0 });
  const wickerMat = createWickerMaterial();
  wickerMat.vertexColors=true;
  const oliveProduceMat = new THREE.MeshStandardNodeMaterial({ color: harvest.olive, vertexColors:true, roughness: 0.80, metalness: 0.0 });
  const figProduceMat = new THREE.MeshStandardNodeMaterial({ color: harvest.fig, vertexColors:true, roughness: 0.78, metalness: 0.0 });
  const strawMat = new THREE.MeshStandardNodeMaterial({ color: 0xb49f66, vertexColors:true,side:THREE.DoubleSide, roughness: 0.96, metalness: 0.0 });

  // 1. Real CC0 Poly Haven baskets, wooden crates, buckets & ceramic pots tucked right beside V4 stall posts!
  if (propPools) {
    const pushPool = (arr, x, z, ry, sc) => arr.push({ x, y: ringBed(marketGround,x,z,.13), z, ry, sc });
    // Foreground Flower Stall (-366.2, -477.2) front & side post bases
    pushPool(propPools.wickerBasket1, -364.3, -476.0, 0.55, 0.96);
    pushPool(propPools.wickerBasket2, -368.17, -478.73, 1.85, 0.92);
    pushPool(propPools.woodenCrate1,  -368.23, -476.15, 0.48, 0.84);
    pushPool(propPools.ceramicPot,    -364.36, -478.97, 2.20, 0.88);
    // Left Pottery Merchant Stall (-366.5, -464.0) outer corner posts
    pushPool(propPools.wickerBasket2, -365.23, -465.09, 2.40, 1.00);
    pushPool(propPools.woodenCrate1,  -368.66, -465.21, 2.55, 0.88);
    pushPool(propPools.ceramicVase2,  -364.77, -464.71, 1.25, 0.86);
    pushPool(propPools.ceramicVase3,  -365.42, -465.60, 0.45, 0.78);
    // Left-mid Textile Stall (-374.5, -458.0) post cluster
    pushPool(propPools.wickerBasket1, -372.6, -460.0, 2.15, 0.98);
    pushPool(propPools.wickerBasket2, -373.3, -460.5, 0.85, 0.90);
    // Public Wellhead (-367.5, -482.5) base buckets & pottery
    pushPool(propPools.woodenBucket1, -366.05, -481.82, 0.95, 0.96);
    pushPool(propPools.ceramicPot,    -368.55, -483.98, 1.65, 0.92);
    // Right-mid Produce & Olive Oil Stall (-364.5, -498.5) front posts
    pushPool(propPools.wickerBasket1, -363.2, -496.5, 0.30, 0.98);
  }

  // Pointed transport jars rest in fired clay rings. Keep both the
  // handles and the stands outside the well step and stall posts.
  const amphGeosA=[],amphGeosB=[];
  const amphSpots=[
    [-364.6,-475.5,.4,.96],[-364.2,-475.3,1.9,.88,true],[-367.5,-478.2,2.6,1.02],
    [-364.56,-465.28,.9,1.04],[-364.04,-465.06,2.3,.92,true],[-367.90,-464.58,1.1,.98],
    [-372.3,-459.6,.7,.94,true],
    [-365.96,-482.36,1.5,1.02],[-366.08,-482.93,.3,.90,true],[-369.2,-482.7,2.8,.96],
    [-362.8,-496.9,.3,1.06],[-362.5,-496.5,2.1,.92,true],[-365.91,-495.93,1.3,1],
  ];
  for(const [x,z,ry,sc,pale] of amphSpots){
    const [jar,stand]=supportedAmphora(x,z,ry,sc,marketGround);
    (pale?amphGeosB:amphGeosA).push(jar);
    (pale?amphGeosA:amphGeosB).push(stand);
  }

  // Lean the tied ends without lifting the sacking off its broad foot.
  burlapMat.name='agora-burlap';declareFinish(burlapMat,{kind:'cloth'});
  const stockSack=tiedSack();
  function makeSackGeo(sx,sy,sz,x,z,ry,slump){
    const sack=stockSack.clone().scale(sx,sy,sz);
    const p=sack.attributes.position;
    for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)-slump*p.getY(i));
    sack.computeVertexNormals();
    return sack.rotateY(ry).translate(x,ringBed(marketGround,x,z,.176*Math.max(sx,sz)),z);
  }
  const sackGeos = [];
  const sackSpots = [
    // Flower stall left & back posts
    [-365.26, -475.58, 1.08, 0.95, 0.88, 0.4, 0.06],
    [-366.06, -475.58, 0.96, 0.84, 0.86, 1.5, -0.10],
    [-367.3, -478.9, 1.05, 0.90, 0.92, 2.2, 0.08],
    // Pottery stall posts
    [-365.65, -466.20, 1.12, 0.96, 0.90, 0.9, 0.05],
    [-366.44, -466.21, 0.98, 0.82, 0.88, 2.6, -0.08],
    // Textile stall
    [-372.30, -460.60, 1.10, 0.98, 0.92, 1.2, 0.06],
    [-372.81, -460.99, 0.95, 0.85, 0.86, 2.4, -0.12],
    // Wellhead base
    [-367.84, -484.21, 1.00, 0.84, 0.86, 0.5, 0.07],
    // Produce stall posts
    [-363.6, -497.1, 1.12, 0.98, 0.90, 0.2, 0.05],
    [-364.1, -496.7, 0.98, 0.86, 0.86, 1.8, -0.09],
    [-364.89, -496.98, 1.04, 0.92, 0.88, 2.9, 0.06],
  ];
  for (const [x, z, sx, sy, sz, ry, sl] of sackSpots) {
    if(x===-367.3&&z===-478.9){
      const linen=burlapMat.clone();
      linen.name='agora-burlap';declareFinish(linen,{kind:'cloth'});
      const sack=new THREE.Mesh(tiedSack(),linen);
      sack.name='v4-agora:florist-burlap-sack';
      sack.scale.set(sx,sy,sz);
      sack.rotation.y=ry;
      sack.position.set(x,marketGround(x,z)-.006,z);
      sack.castShadow=sack.receiveShadow=true;
      g.add(sack);
    }else sackGeos.push(makeSackGeo(sx,sy,sz,x,z,ry,sl));
  }

  // Loaded baskets and spills beyond the edge of each worktop.
  const basketGeos = [];
  const oliveGeos = [];
  const figGeos = [];
  const basketSpots = [
    // Upright brimming produce baskets beside stall posts
    { x: -363.71, z: -476.44, ry: 0.3, tipped: false, figs: false }, // Flower stall right-front
    { x: -366.84, z: -475.14, ry: 1.4, tipped: false, figs: true  }, // Flower stall side
    { x: -365.95, z: -465.39, ry: 2.1, tipped: false, figs: false }, // Pottery stall corner
    { x: -363.8, z: -496.2, ry: 0.8, tipped: false, figs: true  }, // Produce stall front
    // 3 Tipped wicker baskets spilling olives & figs right beside stall posts (high-character V4 storytelling!)
    { x: -365.22, z: -474.69, ry: -.43, tipped: true, figs: false }, // Flower stall edge spill
    { x: -365.10, z: -466.11, ry: 1.65, tipped: true, figs: true  }, // Pottery stall edge spill
    { x: -365.4, z: -496.2, ry: -.88, tipped: true, figs: true }, // Produce stall edge spill
  ];
  for(const placement of basketSpots){
    const {basket,crop}=floorBasket(placement,marketGround,rnd);
    basketGeos.push(basket);
    (placement.figs?figGeos:oliveGeos).push(crop);
  }

  // 5. Crisp curved terracotta potsherds & tucked dry packing straw wisps around the stall post bases!
  const sherdGeos = [];
  const strawGeos = [];
  const sherdPostBases = [
    [-364.5, -475.8], [-367.6, -478.4], [-364.8, -465.4],
    [-367.9, -465.0], [-366.2, -482.6], [-363.2, -496.7],
  ];
  for (const [cx, cz] of sherdPostBases) {
    for (let s = 0; s < 4; s++) {
      const sx = cx + (rnd() - 0.5) * 1.15;
      const sz = cz + (rnd() - 0.5) * 1.15;
      sherdGeos.push(clayFragment(sx,sz,marketGround,rnd(),rnd(),rnd()));
    }
    for (let w = 0; w < 5; w++) {
      const wx = cx + (rnd() - 0.5) * 1.35;
      const wz = cz + (rnd() - 0.5) * 1.35;
      strawGeos.push(brokenReeds(wx,wz,marketGround,rnd(),rnd(),rnd()));
    }
  }

  const addBatch = (geos, mat, name) => {
    if (!geos.length) return;
    const clean = geos.map((geo) => {
      const g0 = geo.index ? geo.toNonIndexed() : geo;
      if (!g0.attributes.normal) g0.computeVertexNormals();
      return g0;
    });
    const m = new THREE.Mesh(mergeGeometries(clean, false), mat);
    m.name = name;
    if (mat === wickerMat) declareRole(m, { front: 'solid' });
    m.userData.castShadow=m.castShadow=/post-(amphorae|burlap-sacks|wicker-baskets)/.test(name);
    m.receiveShadow = true;
    g.add(m);
  };

  addBatch(amphGeosA, terracottaMat, 'v4-agora:post-amphorae-terra');
  addBatch(amphGeosB, paleClayMat, 'v4-agora:post-amphorae-pale');
  addBatch(sackGeos, burlapMat, 'v4-agora:post-burlap-sacks');
  addBatch(basketGeos, wickerMat, 'v4-agora:post-wicker-baskets');
  addBatch(oliveGeos, oliveProduceMat, 'v4-agora:spilled-olives');
  addBatch(figGeos, figProduceMat, 'v4-agora:spilled-figs');
  addBatch(sherdGeos, firedClay(0xb96c46), 'v4-agora:post-curved-sherds');
  addBatch(strawGeos, strawMat, 'v4-agora:post-straw-wisps');

  return g;
}

// Chain-suspended bronze lamps beside the two houses and the Agora stalls.
function buildHangingLamps(marketGround) {
  const g = new THREE.Group();
  g.name = 'r33-hanging-lamps';
  const ironMat = declareFinish(new THREE.MeshStandardNodeMaterial({ color: 0x2e2a26, roughness: 0.62, metalness: 0.78 }),IRON);
  const bronzeLampMat = bronzeMaterial({ color: new THREE.Color(0x9a7242), roughness: 0.36 });
  const link=nonIdx(new THREE.TorusGeometry(1,.21,4,12));

  const lampProf = [
    new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.065, 0.00),
    new THREE.Vector2(0.115, 0.035), new THREE.Vector2(0.135, 0.075),
    new THREE.Vector2(0.105, 0.110), new THREE.Vector2(0.062, 0.115),
    new THREE.Vector2(0.055, 0.095),
  ];
  let lampIdx = 0;
  const buildLampUnit = ({ x, y, z, yaw = 0, wallBracket = false, chainLen = 0.48 }) => {
    const id = lampIdx++;
    const lg = new THREE.Group();
    lg.name = `r33:hanging-lamp-${id}`;
    lg.position.set(x, y, z);
    lg.rotation.y = yaw;
    const ironParts = [];
    const bronzeParts = [];

    if (wallBracket) {
      // Wall mounting backplate + projecting wrought-iron bracket arm + curved scroll brace
      ironParts.push(boxG(0.06, 0.34, 0.035, 0, 0.02, 0.015));
      ironParts.push(boxG(0.035, 0.035, 0.44, 0, 0.12, 0.22));
      const brace = new THREE.CylinderGeometry(0.014, 0.014, 0.38, 6);
      brace.rotateX(0.72);
      brace.translate(0, -0.01, 0.15);
      ironParts.push(nonIdx(brace));
    }
    const hangZ = wallBracket ? 0.41 : 0.0;
    const topY = wallBracket ? 0.11 : 0.0;
    const bowlY = topY - chainLen;

    // Suspension ring + 3 slender bronze chains converging to the hanging bronze oil reservoir
    const ring = new THREE.TorusGeometry(0.032, 0.008, 6, 12);
    ring.translate(0, topY - 0.02, hangZ);
    bronzeParts.push(nonIdx(ring));
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      // A cast eye at each shoulder takes the last link. The first three
      // links sit at separate points along the bottom arc of the top ring.
      const angle=(1-k)*.66;
      const from=new THREE.Vector3(.032*Math.sin(angle),topY-.02-.032*Math.cos(angle),hangZ);
      const eye=new THREE.Vector3(.112*Math.cos(a),bowlY+.111,hangZ+.112*Math.sin(a));
      bronzeParts.push(nonIdx(new THREE.TorusGeometry(.010,.0035,5,12)
        .rotateY(Math.PI/2-a).translate(eye.x,eye.y,eye.z)));
      const axis=eye.clone().sub(from).normalize();
      from.addScaledVector(axis,.006);
      const to=eye.clone().addScaledVector(axis,-.011);
      const length=from.distanceTo(to);
      const intervals=Math.max(2,2*Math.round(length/.056));
      const size=new THREE.Vector3(.0096,.635*length/intervals,.0096);
      // Alternate the planes and distribute the twist between the ring
      // and the radial seat at the bowl. Adjacent openings interlock.
      const twist=[-Math.PI/2,Math.PI/6,-Math.PI/6][k];
      for(let i=0;i<=intervals;i++){
        const t=i/intervals,b=t*twist;
        const across=new THREE.Vector3(-Math.sin(b),0,Math.cos(b));
        const depth=across.clone().cross(axis).normalize();
        across.crossVectors(axis,depth);
        const pose=new THREE.Matrix4().makeBasis(across,axis,depth);
        if(i%2)pose.multiply(new THREE.Matrix4().makeRotationY(Math.PI/2));
        pose.scale(size).setPosition(from.clone().lerp(to,t));
        bronzeParts.push(link.clone().applyMatrix4(pose));
      }
    }
    // Sculpted bronze oil lamp reservoir + 2 projecting spout nozzles
    const bowl = nonIdx(new THREE.LatheGeometry(lampProf, 14));
    bowl.translate(0, bowlY, hangZ);
    bronzeParts.push(bowl);
    for (const sgn of [-1, 1]) {
      const sp = new THREE.CylinderGeometry(0.016, 0.028, 0.11, 7);
      sp.rotateZ(sgn * Math.PI * 0.46);
      sp.translate(sgn * 0.145, bowlY + 0.072, hangZ);
      bronzeParts.push(nonIdx(sp));
      // Tiny warm glowing oil wick at nozzle tip
      const wk = new THREE.Mesh(fire('wick', { y: -0.004, height: 0.034 }), fireMaterial());
      wk.name = `r33:lamp-wick-${id}-${sgn > 0 ? 1 : 0}`;
      declareRole(wk, { look: 'lampWick' });
      wk.position.set(sgn * 0.195, bowlY + 0.090, hangZ);
      wk.castShadow = false; wk.userData.castShadow = false;
      lg.add(wk);
    }

    if (ironParts.length) {
      const im = new THREE.Mesh(mergeGeometries(ironParts, false), ironMat);
      im.name = `r33:lamp-bracket-${id}`;
      im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
      lg.add(im);
    }
    const bm = new THREE.Mesh(mergeGeometries(bronzeParts, false), bronzeLampMat);
    bm.name = `r33:lamp-bronze-${id}`;
    bm.castShadow = false; bm.userData.castShadow = false; bm.receiveShadow = true;
    lg.add(bm);
    g.add(lg);
  };

  // 01 Street of the Tripods: 2 wall-bracket hanging Classical bronze oil lamps flush on sunlit plaster facades!
  //   - Lamp 0: Choragos House west plaster wall beside foreground shuttered window (exact wall face at [223.72, 59.01])
  buildLampUnit({ x: 223.72, y: heightAt(223.72, 59.01) + 3.05, z: 59.01, yaw: -1.55, wallBracket: true, chainLen: 0.42 });
  //   - Lamp 1: House of Nikias west plaster wall south of doorway (exact wall face at [227.41, 47.65], clear of 02 door!)
  buildLampUnit({ x: 227.41, y: heightAt(227.41, 47.65) + 2.95, z: 47.65, yaw: -1.42, wallBracket: true, chainLen: 0.44 });

  // Embed the crown of each suspension ring 1 cm into the underside
  // of its timber. All three frames use the fitted market surface.
  buildLampUnit({ x: -364.71, y: marketGround(-366.2,-477.2)+2.54, z:-476.55, yaw:.42, chainLen:.46 });
  buildLampUnit({ x: -366.20, y: marketGround(-366.5,-464.0)+stallBearings[0][3]-.135,
    z:-465.85, yaw:2.48, chainLen:.44 });
  const {x,z,rotY}=publicWells[0];
  buildLampUnit({x:x-.55*Math.cos(rotY),y:marketGround(x,z)+2.26,z:z+.55*Math.sin(rotY),
    yaw:rotY,wallBracket:false,chainLen:.46});

  return g;
}

function transportClay(color){
  const m=firedClay(color);
  m.vertexColors=true;
  return m;
}

// The handles and body share the same firing clouds. Darken the toe
// inside its support, the underside of the rolled lip and the neck bore.
// Evaluate in the potter's frame so the grain turns with the vessel.
function shadeTransportClay(geo,phase,part){
  const {position:p,uv}=geo.attributes;
  const data=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=p.getY(i);
    const cloud=Math.sin(17*x+8*h+phase)*Math.cos(22*z-13*h+phase);
    const firing=.91+.087*cloud+.059*Math.cos(11*h+19*z-phase);
    let light=1;
    if(part==='body'){
      light=.53+.47*THREE.MathUtils.smoothstep(h,.15,.305);
      if(uv.getY(i)>.77)light=.075+.82*Math.exp(65*(h-.841));
      else if(h>.79&&h<.837)light=h<.81?.64:.84;
      else if(h>.6&&h<.8)light-=.27*Math.exp(-z*z/.0018);
    }else if(part==='handle'){
      light=.69+.31*THREE.MathUtils.smoothstep(Math.abs(x),.065,.124);
    }else{
      light=.47+.53*THREE.MathUtils.smoothstep(h,.006,.07);
      if(uv.getY(i)>.7)light*=.57;
    }
    data[i*3]=light*firing;
    data[i*3+1]=light*firing*(.985+.037*cloud);
    data[i*3+2]=light*firing*(.96+.062*cloud);
  }
  geo.setAttribute('color',new THREE.BufferAttribute(data,3));
  return geo;
}

const turnedClay=profile=>new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),24);
function transportJar(x,y,z,turn,scale,phase){
  const jar = turnedClay([[.001,0],[.020,.001],[.023,.019],[.036,.071],[.086,.168],
    [.141,.291],[.169,.404],[.174,.463],[.163,.517],[.137,.574],[.085,.623],
    [.061,.645],[.058,.67],[.061,.777],[.073,.789],[.075,.807],[.070,.814],
    [.049,.814],[.045,.801],[.044,.663],[.054,.634],[.102,.590],[.001,.55]]);
  const pieces = [nonIdx(shadeTransportClay(jar.translate(0,.027,0),phase,'body'))];
  for (const sign of [-1,1]) {
    const path = new THREE.CatmullRomCurve3([[.054,.778],[.113,.791],[.134,.774],
      [.144,.727],[.145,.664],[.132,.611]].map(([r,h])=>new THREE.Vector3(sign*r,h,0)));
    const handle=new THREE.TubeGeometry(path,14,.016,8,false);
    pieces.push(nonIdx(shadeTransportClay(handle,phase,'handle')));
  }
  return mergeGeometries(pieces,false).scale(scale,scale,scale).rotateY(turn).translate(x,y,z);
}

// Plain clay interpretation. The stand proportions and concave profile are
// based on Toledo Museum of Art 1958.69B, an Attic stand of about 510 BCE.
// The stand's inner lip catches the taper with the toe clear of the paving.
function supportedAmphora(x,z,turn,scale,ground) {
  const y = ground(x,z);
  const phase=3*Math.sin(8*x+13*z);
  const body=transportJar(x,y,z,turn,scale,phase);
  const stand = turnedClay([[.071,0],[.0975,0],[.0975,.011],[.095,.017],[.086,.020],
    [.077,.051],[.073,.090],[.075,.127],[.078,.151],[.087,.153],[.088,.165],
    [.085,.170],[.072,.170],[.068,.154],[.061,.091],[.064,.036],[.071,0]]);
  shadeTransportClay(stand,phase+1.4,'stand');
  stand.scale(scale,scale,scale).translate(x,y,z);
  const p = stand.attributes.position;
  for(let i=0;i<p.count;i++){
    const h=p.getY(i)-y;
    const delta=ground(p.getX(i),p.getZ(i))-y-.003;
    p.setY(i,y+h+delta*(1-THREE.MathUtils.smoothstep(h,.012,.080)));
  }
  stand.computeVertexNormals();
  return [body, nonIdx(stand)];
}

/**
 * Round 38 [01/11]: Dappled-Shadow Slatted Pergola & Shopfront Textile Awning + Rich Street Clutter in `01`,
 * AND Dense Market Goods, Dyed-Cloth Bolts, Baskets & Striped Woven Awnings across `11` Classical Agora!
 * Uses exact `16.1h` solar projection (`sunDir = [-0.819, +0.573, +0.009]`) so `01`'s pergola throws crisp
 * AC Odyssey-style dappled hard shadows across the foreground cobbles without blocking ANY sightline!
 */
function buildR38TripodsAndAgoraLife(propPools,ground,marketGround) {
  const g = new THREE.Group();
  g.name = 'r38-tripods-awning-and-agora-market-density';

  const cedar = marbleMaterial({ variant: 'timber', tint: 0x6b4b30 });
  const terracottaMat = transportClay(0xb66642);
  const paleClayMat = transportClay(0xc58d68);
  const wickerMat = createWickerMaterial();

  // Procedural sun-washed Classical striped woven linen awning CanvasTexture (warm cream + faded madder/ochre stripes!)
  const makeStripedAwningMat = (stripeHex, accentHex, seed = 38) => {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#d4c4a6';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? stripeHex : accentHex;
      ctx.fillRect(x + 4, 0, 14, 256);
    }
    // Subtle woven slub & Attic sun-fade grain
    const rnd = mulberry32(4063800 + seed);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rnd() < 0.55 ? 'rgba(222, 208, 182, 0.22)' : 'rgba(92, 74, 54, 0.14)';
      ctx.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 14, 1.5);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    const mat = new THREE.MeshStandardNodeMaterial({
      map: tex,
      roughness: 0.90,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    mat.name = `r38:striped-linen-awning-${seed}`;
    declareFinish(mat,{kind:'mapped'});
    return mat;
  };

  const madderAwningMat = makeStripedAwningMat('#8e463a', '#b68c4a', 1);
  const saffronAwningMat = makeStripedAwningMat('#b48640', '#485d70', 2);
  const indigoAwningMat = makeStripedAwningMat('#3e5468', '#8c493d', 3);

  g.add(dryingYard(heightAt,saffronAwningMat));

  // =========================================================================
  // 2. [01] CHORAGOS HOUSE CANTILEVERED STRIPED TEXTILE & CEDAR SHOPFRONT AWNING
  //    Anchored flush to Choragos House west plaster wall (`x = 223.72, z = 57.5..61.8, y = +4.02 -> +3.65m`)
  //    cleanly ABOVE the shuttered window & hanging bronze lamp (frames 01 upper-right & casts shade onto wall/bench!)
  // =========================================================================
  {
    const ag = new THREE.Group();
    ag.name = 'r38:choragos-shopfront-awning';
    const wallY = heightAt(223.72, 59.6) + 4.02;
    const timberParts = [
      boxG(0.10, 0.12, 4.45, 223.68, wallY, 59.65),
      boxG(0.10, 0.10, 4.45, 222.25, wallY - 0.34, 59.65),
    ];
    for (const rz of [57.60, 58.95, 60.35, 61.70]) {
      timberParts.push(
        boxG(1.58, 0.08, 0.08, 222.95, wallY - 0.17, rz, 0, 0, 0.23),
        boxG(0.92, 0.07, 0.07, 223.32, wallY - 0.56, rz, 0, 0, -0.68),
      );
    }
    const aTim = new THREE.Mesh(mergeGeometries(timberParts, false), cedar);
    aTim.name = 'r38:choragos-awning-timber';
    aTim.castShadow = true; aTim.userData.castShadow = true; aTim.receiveShadow = true;
    ag.add(aTim);

    const clothGeo = new THREE.PlaneGeometry(1.62, 4.40, 6, 10);
    clothGeo.rotateX(-Math.PI * 0.5);
    const cp = clothGeo.attributes.position;
    for (let vi = 0; vi < cp.count; vi++) {
      const vx = cp.getX(vi); // -0.81 (street edge) .. +0.81 (wall)
      const vz = cp.getZ(vi);
      const tOut = (0.81 - vx) / 1.62;
      const wave = -0.045 * Math.sin(tOut * Math.PI) * (0.65 + 0.35 * Math.cos(vz * 4.5));
      cp.setY(vi, -tOut * 0.35 + wave);
    }
    clothGeo.computeVertexNormals();
    const aCloth = new THREE.Mesh(clothGeo, madderAwningMat);
    aCloth.name = 'r38:choragos-awning-cloth';
    aCloth.position.set(222.96, wallY + 0.03, 59.65);
    aCloth.castShadow = true; aCloth.userData.castShadow = true; aCloth.receiveShadow = true;
    ag.add(aCloth);
    g.add(ag);
  }

  // =========================================================================
  // 3. [01] RICH STREET CLUTTER (SCANNED BASKETS, CRATES, VASES, AMPHORAE & SACKS)
  //    Tucked organically along Choragos wall/bench ends, handbarrow side, Lysikrates foot & terrace wall
  //    (strictly clear of central cobbles & 02 Nikias doorway z in [41.4..45.0]!)
  // =========================================================================
  const pushGround = (arr, x, z, ry, sc) => arr.push({ x, y: propSurfaceY(x, z), z, ry, sc });
  if (propPools) {
    g.add(marketDelivery(propPools,ground));
    // In the historical scene the six vessels in festival.js occupy this step.
    if (fantasy) {
      pushGround(propPools.wickerBasket1, 218.25, 54.75, 1.15, 0.92);
      pushGround(propPools.smallVases,    218.55, 55.35, 0.40, 0.86);
    }
  }

  // Transport amphorae by the cart and alongside the Agora stall.
  const amphGeos=[],paleAmphGeos=[];
  // Place stock beside the handbarrow and the corner crates. Leave the
  // stone entry steps, bench and the barrow itself clear of loose jars.
  const tripodsAmphorae = [
    [221.40, 58.72, .68, .93, false],
    [221.63, 59.09, 1.65, .82, true],
    // Group the three delivery jars by the chest, clear of Simos’s turn.
    [223.34, 54.42, .50, .98, false],
    ...(fantasy ? [
      [218.02, 54.42, 2.1, .96, true],
      [217.85, 54.78, .80, .86, false],
    ] : []),
    [223.85, 54.45, 1.5, .94, false],
    [224.25, 54.10, 2.7, .88, true],
  ];
  for (const [x, z, turn, scale, pale] of tripodsAmphorae) {
    const [jar,stand] = supportedAmphora(x,z,turn,scale,ground);
    (pale ? paleAmphGeos : amphGeos).push(jar);
    (pale ? amphGeos : paleAmphGeos).push(stand);
  }

  // Five pitched shades by the public well. Keep the stock and collision
  // bounds in the same coordinates as the level boards under each shade.
  const awnings=[madderAwningMat,saffronAwningMat,indigoAwningMat].map(mat=>{
    const cloth=mat.clone();
    cloth.vertexColors=true;
    return cloth;
  });
  const clothBoltGeosByMat=[[],[],[],[]];
  const clothBoltMats=[0x8d342c,0xc29238,0x2e4a64,0xd8ccb4].map(color=>{
    const mat=new THREE.MeshStandardNodeMaterial({color,roughness:.92,vertexColors:true});
    mat.name='agora-wool-textile';
    declareFinish(mat,{kind:'cloth'});
    return mat;
  });
  function cast(mesh,name,role={}){
    mesh.name=name;
    declareRole(mesh,role);
    mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;
    return mesh;
  }
  const baskets=[];
  for(const stall of stripedStalls){
    const {x,z,w,ry,dye,bolts}=stall;
    const sg=new THREE.Group(),sy=marketGround(x,z);
    sg.name='r38:striped-stall';
    sg.position.set(x,sy,z);
    sg.rotation.y=ry;
    const {frame,canopy}=stripedStand(stall);
    sg.add(cast(new THREE.Mesh(frame,cedar),'r38:striped-counter'),
      cast(new THREE.Mesh(canopy,awnings[dye]),'r38:striped-shade'));
    g.add(sg);
    const top=stripedCounter(stall)[4],side=w*.262;
    const rolls=[
      foldedBolt(.62,.174,.355).rotateY(.058).translate(-side,top+.087,.17),
      foldedBolt(.55,.152,.304).rotateY(-.068).translate(-side+.029,top+.25,.186),
      foldedBolt(.54,.152,.296).rotateY(-.124).translate(side,top+.076,.405),
    ];
    for(const [i,bolt] of rolls.entries()){
      clothBoltGeosByMat[bolts[i]].push(bolt.rotateY(ry).translate(x,sy,z));
    }
    for(const [u,v,sc,kind] of [[.034,.17,1.08,0],[side,-.052,1,1]]){
      baskets.push({x:x+u*Math.cos(ry)+v*Math.sin(ry),z:z-u*Math.sin(ry)+v*Math.cos(ry),y:sy+top,ry,sc,kind});
    }
  }

  // C) Dense CC0 floor baskets, crates, buckets, jugs & leaning amphorae across 11!
  if (propPools) {
    const agoraExtra = [
      [propPools.wickerBasket1, -365.85, -474.98, 0.8, 1.02],
      [propPools.wickerBasket2, -367.11, -474.57, 2.1, 0.96],
      [propPools.woodenCrate1,  -364.2, -478.2, 0.4, 0.88],
      [propPools.ceramicVase2,  -368.11, -477.90, 1.6, 0.90],
      [propPools.wickerBasket1, -371.6, -470.8, 0.5, 0.98],
      [propPools.wickerBasket2, -372.2, -473.0, 1.9, 0.94],
      [propPools.woodenCrate1,  -374.4, -472.6, 0.3, 0.90],
      [propPools.ceramicVase3,  -371.9, -472.0, 2.5, 0.88],
      [propPools.wickerBasket1, -372.4, -489.8, 1.1, 1.00],
      [propPools.wickerBasket2, -373.0, -492.4, 2.4, 0.95],
      [propPools.woodenBucket1, -366.88, -484, 0.7, 0.96],
      [propPools.jugs,          -368.89, -484.26, 1.5, 0.94],
      [propPools.wickerBasket1, -363.6, -466.4, 0.9, 0.96],
      [propPools.ceramicPot,    -363.50, -464.67, 1.8, 0.90],
      [propPools.wickerBasket2, -362.8, -470.8, 0.6, 0.90], // tucked beside Herm plinth
    ];
    for (const [pool,x,z,ry,sc] of agoraExtra) pool.push({x,y:ringBed(marketGround,x,z,.13),z,ry,sc});
  }
  const agoraExtraAmphorae=[
    [-371.42,-471.30,.6,1],[-371.10,-470.87,1.9,.88,true],
    [-372,-490.5,1.1,.98],[-372.51,-490.31,2.4,.88,true],
    [-365.6,-478.9,.7,.96],[-366,-479.1,2.2,.86,true],
  ];
  for(const [x,z,ry,sc,pale] of agoraExtraAmphorae){
    const [jar,stand]=supportedAmphora(x,z,ry,sc,marketGround);
    (pale?paleAmphGeos:amphGeos).push(jar);
    (pale?amphGeos:paleAmphGeos).push(stand);
  }
  for(const [x,z,sc,kind] of [
    [-365.2,-476.2,1.02,0],[-366.9,-478.2,.98,1],
    [-371.8,-470.3,1.05,2],[-372.6,-489.3,1.04,0],
    [-362.37,-465.31,.96,1],
  ])baskets.push({x,z,y:ringBed(marketGround,x,z,.16*sc),ry:x+z,sc,kind});

  function repeat(geometry,material,items,name,role){
    const m=cast(new THREE.InstancedMesh(geometry,material,items.length),name,role);
    const pose=new THREE.Object3D();
    for(const [i,{x,y,z,ry,sc}] of items.entries()){
      pose.position.set(x,y,z);
      pose.rotation.y=ry;
      pose.scale.setScalar(sc);
      pose.updateMatrix();
      m.setMatrixAt(i,pose.matrix);
    }
    g.add(m);
  }
  const crops=['pomegranate','olive','bread'];
  for(const [i,kind] of crops.entries()){
    const {basket,crop}=floristBasket(kind);
    if(i===0)repeat(basket,wickerMat,baskets,'r38:market-produce-baskets',FURNITURE);
    else basket.dispose();
    const mat=new THREE.MeshStandardNodeMaterial({color:harvest[kind],vertexColors:true,roughness:.65});
    repeat(crop,mat,baskets.filter(b=>b.kind===i),'r38:market-produce-mounds-'+i);
  }

  const addMerged=(geos,mat,name,role)=>{
    if(geos.length)g.add(cast(new THREE.Mesh(mergeGeometries(geos,false),mat),name,role));
  };
  addMerged(amphGeos, terracottaMat, 'r38:street-agora-amphorae',{shadow:'always'});
  addMerged(paleAmphGeos, paleClayMat, 'r38:street-agora-amphorae-pale',{shadow:'always'});
  clothBoltGeosByMat.forEach((arr, i) => addMerged(arr, clothBoltMats[i], `r38:dyed-cloth-bolts-${i}`,{shadow:'street'}));

  return g;
}

/**
 * Round 46 Citywide Living Street Dressing (`05` Kydathenaion, `06` Melite, `07` Panathenaic Way,
 * `08` Agora Market, `09` Kerameikos & `11` Living Closeup):
 *   - Extends Street of the Tripods storytelling density citywide in 6 lean InstancedMesh draw calls
 *     (shaded linen street awnings, stone animal water troughs w/ calm water, roadside marble herms w/ wreaths,
 *     wooden amphora racks, heaped produce baskets & hanging bronze street lanterns) + existing CC0 propPools!
 *   - Strictly castShadow = false & frustumCulled = true so Agora GPU FPS stays lean!
 */
function buildCitywideDistrictStreetDressing(propPools,marketGround) {
  const g = new THREE.Group();
  g.name = 'r46-citywide-living-street-dressing';

  // Only this short counter has the recessed joint chart on its second UV set.
  const timberMat=marbleMaterial({variant:'timber',tint:0x6f5136,roughness:.88}).clone();
  const limestoneMat = marbleMaterial({ variant: 'poros', tint: 0xd4c6ac, roughness: 0.88 });
  const pentelicMat = marbleMaterial({ variant: 'pentelic', tint: 0xe2d8c5, roughness: 0.72, weatheredTrim: true });
  const canopyMat = createWovenCanvasMaterial({ animateBreeze: true, tiedEdges:true, sssGain: 0.65 });
  const troughWaterMat = createCalmWaterMaterial(0x2d4a4c, 0x182b2e, 0.16);
  const bronzeMat = bronzeMaterial();
  const wreathMat=hermLeaves();
  const clayMat=transportClay(0xc27048);
  const wickerMat = createWickerMaterial();

  const ground = (x,z,offset=0) => x>-470&&x<-240&&z>-570&&z<-310
    ? marketGround(x,z)+offset : propSurfaceY(x,z,offset);
  const makeIM = (name, geo, mat, list, colors = null, role = {}) => {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.name = name;
    declareRole(im,role);
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const y = it.y !== undefined ? it.y : ground(it.x, it.z, it.yOff || 0);
      d.position.set(it.x, y, it.z);
      d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      d.scale.setScalar(it.sc || 1.0);
      d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
      if (colors) {
        c.setHex(it.tint ?? colors[i % colors.length]);
        im.setColorAt(i, c);
      }
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    im.frustumCulled = true;
    g.add(im);
    return im;
  };

  const {frame:stallFrameGeo,joints,canopy:stallCanopyGeo}=districtStand();
  timberMat.aoMap=joints;
  canopyMat.vertexColors=true;
  const districtStalls = [
    ...agoraCounters,
    ...meliteStreet.counters,
    // 05 Kydathenaion residential street awnings (framed cleanly down-street!)
    { x:  139.0, z: -236.0, ry:  2.35, sc: 0.92, tint: 0xdacbb2 },
    { x:  203.0, z: -286.5, ry: -1.15, sc: 0.92, tint: 0xa45c4c },
    // 09 Kerameikos votive flower & pottery stall
    { x: -707.5, z: -791.5, ry:  2.38, sc: 0.96, tint: 0xd6c7ad },
  ];
  const frames=makeIM('r46:district-stall-frames',stallFrameGeo,timberMat,districtStalls,null,FURNITURE);
  frames.userData.cutBoards=true;
  const roofs=makeIM('r46:district-stall-canopies',stallCanopyGeo,canopyMat,districtStalls,[0xd9cbb2,0xb6694a,0xcba96e]);
  roofs.castShadow=roofs.userData.castShadow=true;

  // 2. Carved Stone Water Troughs for Donkeys, Horses & Draft Oxen (stone basin + calm reflective water!)
  const troughStoneGeo = mergeGeometries([
    boxG(1.72, 0.24, 0.78, 0, 0.12, 0),
    boxG(1.72, 0.44, 0.12, 0, 0.46, -0.33),
    boxG(1.72, 0.44, 0.12, 0, 0.46,  0.33),
    boxG(0.12, 0.44, 0.56, -0.80, 0.46, 0),
    boxG(0.12, 0.44, 0.56,  0.80, 0.46, 0),
    // A projecting rim around the opening leaves the water surface visible.
    boxG(1.80,.08,.15,0,.69,-.355), boxG(1.80,.08,.15,0,.69,.355),
    boxG(.16,.08,.56,-.82,.69,0), boxG(.16,.08,.56,.82,.69,0),
  ], false);
  const troughWaterGeo = boxG(1.48, 0.04, 0.54, 0, 0.62, 0);
  const troughSpots = [
    { x: -441.1, z: -555.1, ry:  0.82, sc: 1.00 }, // 07 Panathenaic Way curb
    { x: -284.6, z: -385.6, ry: -0.58, sc: 1.00 }, // 11 Living Closeup
    { x: -337.2, z: -430.2, ry:  0.42, sc: 1.00 }, // 08 Agora Market
    { x: -525.8, z: -125.6, ry: -0.72, sc: 0.94 }, // 06 Melite Hillside
    { x:  142.8, z: -232.4, ry: -2.20, sc: 0.94 }, // 05 Kydathenaion
    { x: -708.8, z: -797.6, ry:  0.76, sc: 1.02 }, // 09 Kerameikos Ox-Station
  ];
  makeIM('r46:district-stone-troughs', troughStoneGeo, limestoneMat, troughSpots, null, FURNITURE);
  makeIM('r46:district-trough-water', troughWaterGeo, troughWaterMat, troughSpots);

  // Roadside herms carry smaller versions of the same carving.
  const roadside=stoneHerms.roadside;
  const hermGeo=hermShaft(roadside),wreathGeo=hermGarland(roadside);
  const hermSpots = [
    // Placed strictly on sidewalk curbs / house-corners — NEVER obstructing chariot lanes!
    ...wayMarkers,
    { x: -514.2, z: -128.4, ry:  0.85, sc: 0.96 }, // 06 Melite house-side curb (moved OFF center of road!)
    { x:  146.5, z: -226.2, ry: -1.85, sc: 0.96 }, // 05 Kydathenaion sidewalk edge
    { x: -704.2, z: -790.5, ry:  0.82, sc: 0.98 }, // 09 Kerameikos roadside
  ];
  const pillars=makeIM('r46:district-roadside-herms', hermGeo, pentelicMat, hermSpots, null, FURNITURE);
  makeIM('r46:district-herm-wreaths', wreathGeo, wreathMat, hermSpots);
  _propModelPromises.push(mountHermHeads(g,pillars,roadside.seat,roadside.faceScale));

  // Two open rails carry the taper of each vessel. The former solid
  // shelf passed through all three bellies. Bury both end boards so the
  // rack remains level across the downhill edge of each pitch.
  const wood=[];
  for(const sign of [-1,1]){
    wood.push(timberBoard(.09,.86,.42,sign*.645,.13,0,.005));
    wood.push(timberBoard(1.2,.07,.06,0,.46,sign*.18,.002));
    wood.push(timberBoard(1.2,.06,.06,0,.18,sign*.18,.003));
  }
  const rackWoodGeo=mergeGeometries(wood);
  const rackAmpGeo=mergeGeometries([.94,1,.966].map((scale,i)=>{
    // Contact is between the 141 mm and 169 mm rings on the lathe.
    // Include the rounded inside arris and orient a ring vertex over
    // each rail, so the three sizes keep their toes clear of the earth.
    const rise=.027+.291+(.151/scale-.141)*.113/.028;
    const turn=[2,-3,1][i]*Math.PI/12;
    return transportJar((i-1)*.42,.495-scale*rise,0,turn,scale,i*2.1);
  }));
  const rackSpots = [
    { x: -433.6, z: -546.4, ry:  0.82, sc: 1.00 }, // 07 Panathenaic Way dry east curb
    { x: -286.8, z: -380.2, ry: -0.60, sc: 1.00 }, // 11 Living Closeup
    { x: -303.2, z: -379.8, ry:  0.65, sc: 0.98 }, // 11 Agora east lane
    { x: -334.85, z: -431.27, ry: 0.42, sc: 1.00 }, // clear the tall Agora basket
    { x: -527.2, z: -125.8, ry: -0.78, sc: 0.95 }, // 06 Melite
    { x: 141.27, z: -233.35, ry: 2.35, sc: 0.95 }, // clear the Kydathenaion fruit basket
    { x: -708.48, z: -793.35, ry: 2.38, sc: 0.98 }, // outside the Kerameikos canopy posts
  ];
  const racks=makeIM('r46:district-amphora-racks',rackWoodGeo,marbleMaterial({variant:'timber'}),rackSpots,null,{shadow:'always'});
  racks.userData.cutBoards=true;
  makeIM('r46:district-racked-amphorae', rackAmpGeo, clayMat, rackSpots, null, {shadow:'always'});

  // 5. Heaped Woven Produce Baskets (figs, olives, saffron bread, pomegranates!) + Bronze Lantern Stands
  const prodBaskGeo = buildWickerBasketGeo();
  const cropMat = new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.79});
  const prodSpots = [
    { x: -433.0, z: -545.6, ry: 0.4, sc: 0.92, tint: 0x5c6e32 }, // olives (dry curb)
    { x: -433.8, z: -548.4, ry: 1.2, sc: 0.88, tint: 0xb64a30 }, // pomegranates
    { x: -284.2, z: -378.8, ry: 0.7, sc: 0.96, tint: 0xc99c52 }, // flatbread
    { x: -285.1, z: -379.5, ry: 2.1, sc: 0.92, tint: 0x623f58 }, // figs
    { x: -302.7, z: -377.9, ry: 1.1, sc: 0.94, tint: 0x5c6e32 }, // olives
    { x: -334.2, z: -429.8, ry: 0.9, sc: 0.96, tint: 0xb64a30 }, // pomegranates
    { x: -341.8, z: -433.6, ry: 1.8, sc: 0.94, tint: 0xc99c52 }, // bread
    { x:  140.8, z: -234.4, ry: 1.5, sc: 0.90, tint: 0xc99c52 }, // Kydathenaion bread
    { x: -707.2, z: -792.4, ry: 0.8, sc: 0.92, tint: 0xb64a30 }, // Kerameikos votive fruit
  ];
  const lamps=[];
  agoraCounters.forEach((counter,i)=>{
    const stock=(x,z,angle,size)=>onCounter(counter,ground,x,z,angle,size);
    const side=i%2?-1:1;
    const crop=[harvest.fig,harvest.olive,harvest.bread,harvest.pomegranate][i];
    prodSpots.push({...stock(-.89*side,.15,.57*i,.89),tint:crop});
    prodSpots.push({...stock(-.36*side,.32,-.26,.68),tint:i%2?harvest.fig:harvest.bread});
    lamps.push(stock(.11*side,.48,-.5,1.02),stock(.27*side,.44,.71,.96));
    propPools?.jugs.push(stock(.47*side,.12,-.67*i,.8));
    propPools?.ceramicVase2.push(stock(.91*side,.22,.31*i,.69));
  });
  // At the Melite fork the baker has loaves cooling in shallow baskets.
  // Further up the lane, fruit and a water jug share a shaded counter.
  meliteStreet.counters.forEach((counter,i)=>{
    const stock=(u,v,yaw,size)=>onCounter(counter,ground,u,v,yaw,size);
    const fruit=i ? [harvest.pomegranate,harvest.fig,harvest.fig] :
      [harvest.bread,harvest.bread,harvest.fig];
    const side=i ? -1 : 1;
    for(const [j,tint] of fruit.entries()){
      prodSpots.push({...stock(side*(-.93+.63*j),j===1 ? .06 : .29,j*1.46,.92-.055*j),tint});
    }
    propPools?.jugs.push(stock(.93*side,.17,-.75*side,.85));
    lamps.push(stock(.61*side,.51,.27,.92));
  });
  const lampClay=new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.81});
  makeIM('agora:clay-oil-lamps',marketLamp(),lampClay,lamps);
  makeIM('r46:district-produce-baskets',prodBaskGeo,wickerMat,prodSpots,null,FURNITURE);
  for(const [kind,tint] of Object.entries(harvest)){
    const list=prodSpots.filter(item=>item.tint===tint);
    const mesh=makeIM('agora:market-'+kind,basketFill(kind),cropMat,list,[tint]);
    mesh.userData.streetDetailMaxDist=60;
  }

  // Tall tripod bronze street lamp / lantern posts flanking district avenues
  const lampPostGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.032, 0.048, 2.35, 6).translate(0, 1.18, 0)),
    boxG(0.46, 0.06, 0.06, 0.20, 2.28, 0),
    nonIdx(new THREE.CylinderGeometry(0.09, 0.07, 0.22, 8).translate(0.38, 2.08, 0)),
    nonIdx(new THREE.ConeGeometry(0.11, 0.09, 8).translate(0.38, 2.22, 0)),
  ], false);
  const lampSpots = [
    // The Classical Agora has portable lamps and torches. Leave the two
    // permanent avenue lanterns to the optional reconstruction.
    ...(fantasy ? [
      {x:-438.0,z:-552.1,ry:.82,sc:1},
      {x:-289.5,z:-388.2,ry:-.65,sc:1},
    ] : []),
    { x: -522.0, z: -129.0, ry: -0.70, sc: 0.96 },
    { x:  154.5, z: -224.0, ry:  2.30, sc: 0.96 },
    { x: -719.5, z: -803.0, ry:  0.78, sc: 1.0 },
  ];
  makeIM('r46:district-bronze-lanterns', lampPostGeo, bronzeMat, lampSpots);

  // 6. Populate ZERO-extra-draw-call CC0 Poly Haven doorstep pots, baskets, barrels & crates citywide!
  if (propPools) {
    const addPool = (pool, x, z, ry, sc = 0.95) => {
      if (pool) pool.push({ x, y: ground(x,z), z, ry, sc });
    };
    // 11 Living Closeup
    addPool(propPools.wickerBasket1, -287.2, -383.8, 0.4, 1.00);
    addPool(propPools.wickerBasket2, -288.0, -385.5, 1.8, 0.96);
    addPool(propPools.woodenCrate1,  -284.8, -381.4, 0.9, 0.92);
    addPool(propPools.ceramicVase2,  -286.0, -384.2, 2.2, 0.96);
    addPool(propPools.barrels,       -284.4, -383.4, 0.5, 0.94);
    addPool(propPools.wickerBasket1, -306.1, -381.3, 1.1, 0.98);
    addPool(propPools.ceramicPot,    -305.1, -381.8, 0.6, 0.96);
    // 08 Classical Agora foreground
    addPool(propPools.wickerBasket1, -335.8, -430.8, 0.6, 1.00);
    addPool(propPools.wickerBasket2, -341.5, -435.6, 2.0, 0.96);
    addPool(propPools.ceramicVase2,  -342.05, -436.2, 1.4, 0.95);
    addPool(propPools.barrels,       -341.2, -436.4, 0.2, 0.92);
    // 07 Panathenaic Way (cleanly clear of Eridanos south embankment!)
    addPool(propPools.ceramicVase2,  -436.5, -550.1, 1.2, 0.96);
    addPool(propPools.wickerBasket1, -435.0, -547.8, 0.5, 0.96);
    addPool(propPools.barrels,       -424, -543.5, 0.8, 0.92);
    // 06 Melite Hillside doorsteps
    addPool(propPools.ceramicPot,    -519.2, -129.4, 0.8, 0.95);
    addPool(propPools.ceramicVase2,  -524.8, -126.2, 1.9, 0.92);
    addPool(propPools.wickerBasket2, -526.8, -124.2, 0.4, 0.94);
    addPool(propPools.woodenCrate1,  -529.4, -125.6, 1.3, 0.90);
    // 05 Kydathenaion doorsteps (curb-aligned for R48 [154,-220]->[110,-256]!)
    addPool(propPools.ceramicPot,     145.2, -231.0, 0.5, 0.95);
    addPool(propPools.ceramicVase2,   140.4, -234.8, 1.7, 0.94);
    addPool(propPools.wickerBasket1,  141.2, -234.2, 1.0, 0.96);
    addPool(propPools.ceramicPot,     202.2, -288.4, 2.1, 0.94);
    // 09 Kerameikos
    addPool(propPools.ceramicVase2,  -708.5, -792.8, 0.7, 0.98);
    addPool(propPools.wickerBasket2, -715.8, -802.8, 1.6, 0.94);
  }

  return g;
}

/**
 * R53 Living Atmosphere Magic:
 * 1) ONE lean GPU-animated InstancedMesh of 36 graceful Mediterranean swallows / rock doves soaring in
 *    wide sunlit thermal arcs 18–55m above Acropolis, Classical Agora, Street of the Tripods & Ilissos!
 *    - 14 tris/bird (504 tris total), 1 draw call, 4 vertex buffers (<= 8 WebGPU limit), valid UVs, castShadow=false.
 */
function buildSoaringMediterraneanBirds() {
  const BIRD_COUNT = 36;
  const rnd = mulberry32(4065301);

  // Sleek swept-wing Mediterranean swallow / rock-dove silhouette (nose +Z, wings ±X, arched gull profile, forked tail -Z)
  const verts = [];
  const uvs = [];
  const pushTri = (a, b, c) => {
    verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(
      (a[0] + 0.36) / 0.72, (a[2] + 0.26) / 0.48,
      (b[0] + 0.36) / 0.72, (b[2] + 0.26) / 0.48,
      (c[0] + 0.36) / 0.72, (c[2] + 0.26) / 0.48,
    );
  };
  const nose   = [ 0.000,  0.004,  0.200];
  const crown  = [ 0.000,  0.026,  0.045];
  const shL    = [-0.042,  0.010,  0.055];
  const shR    = [ 0.042,  0.010,  0.055];
  const hipL   = [-0.032,  0.006, -0.085];
  const hipR   = [ 0.032,  0.006, -0.085];
  const tailC  = [ 0.000,  0.008, -0.175];
  const tailL  = [-0.056,  0.014, -0.245];
  const tailR  = [ 0.056,  0.014, -0.245];
  const midFL  = [-0.165,  0.034,  0.072];
  const midBL  = [-0.150,  0.020, -0.068];
  const tipL   = [-0.345,  0.012, -0.048];
  const midFR  = [ 0.165,  0.034,  0.072];
  const midBR  = [ 0.150,  0.020, -0.068];
  const tipR   = [ 0.345,  0.012, -0.048];

  // Streamlined fuselage & forked swallow tail (6 tris)
  pushTri(nose, shL, crown);
  pushTri(nose, crown, shR);
  pushTri(crown, shL, hipL);
  pushTri(crown, hipR, shR);
  pushTri(crown, hipL, tailC);
  pushTri(crown, tailC, hipR);
  pushTri(hipL, tailL, tailC);
  pushTri(hipR, tailC, tailR);
  // Swept left & right arched wings (6 tris)
  pushTri(shL, midFL, midBL);
  pushTri(shL, midBL, hipL);
  pushTri(midFL, tipL, midBL);
  pushTri(shR, midBR, midFR);
  pushTri(shR, hipR, midBR);
  pushTri(midFR, midBR, tipR);

  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  birdGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  birdGeo.computeVertexNormals();

  // 4 iconic sunlit thermal zones across Classical Athens (18–55m above local terrain!)
  const zones = [
    // Acropolis Summit & Parthenon (10 birds)
    { cx: -28,  cz: -18,  altMin: 24, altMax: 52, rMin: 20, rMax: 38, count: 6 },
    { cx: -88,  cz: -32,  altMin: 20, altMax: 44, rMin: 16, rMax: 30, count: 4 },
    // Classical Agora & Hephaisteion (10 birds)
    { cx: -348, cz: -448, altMin: 20, altMax: 46, rMin: 18, rMax: 34, count: 6 },
    { cx: -366, cz: -484, altMin: 19, altMax: 38, rMin: 15, rMax: 28, count: 4 },
    // Street of the Tripods & Theatre of Dionysus (10 birds)
    { cx: 214,  cz: 34,   altMin: 19, altMax: 42, rMin: 15, rMax: 28, count: 5 },
    { cx: 96,   cz: 118,  altMin: 22, altMax: 48, rMin: 18, rMax: 34, count: 5 },
    // Ilissos River Valley & Olympieion (6 birds)
    { cx: 312,  cz: 220,  altMin: 22, altMax: 54, rMin: 20, rMax: 38, count: 6 },
  ];

  const orbitArr = new Float32Array(BIRD_COUNT * 4);
  const orbitAttr = new THREE.InstancedBufferAttribute(orbitArr, 4);
  const aOrbit = instancedBufferAttribute(orbitAttr);

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = 'athens-soaring-mediterranean-birds-tsl';
  declareFinish(mat,{kind:'bird'});

  const gp = positionGeometry;
  const orbitR = aOrbit.x;
  const angSpeed = aOrbit.y;
  const phase = aOrbit.z;
  const flapFreq = aOrbit.w;

  const ang = time.mul(angSpeed).add(phase);
  const dir = step(float(0.0), angSpeed).mul(2.0).sub(1.0); // +1 or -1 orbital direction
  // Graceful intermittent Mediterranean glide & wingbeat cadence
  const glideEnv = smoothstep(0.18, 0.72, sin(time.mul(0.76).add(phase.mul(2.7))).mul(0.5).add(0.5));
  const wingDist = abs(gp.x);
  const flapAmp = float(0.16).add(glideEnv.mul(0.56));
  const flapY = sin(time.mul(flapFreq).add(phase.mul(3.1)).sub(wingDist.mul(3.8))).mul(wingDist).mul(flapAmp);
  const bankY = gp.x.mul(dir).mul(0.24);
  const ly = gp.y.add(flapY).add(bankY);

  // Align nose (+Z) strictly tangent to circular thermal orbit
  const fx = sin(ang).negate().mul(dir);
  const fz = cos(ang).mul(dir);
  const rx = fz;
  const rz = fx.negate();
  const wx = gp.x.mul(rx).add(gp.z.mul(fx));
  const wz = gp.x.mul(rz).add(gp.z.mul(fz));

  const sc = float(0.92).add(fract(phase.mul(5.17)).mul(0.34));
  const ox = cos(ang).mul(orbitR);
  const oz = sin(ang).mul(orbitR);
  const oy = sin(ang.mul(2.0).add(phase)).mul(2.2);

  // instanceMatrix is pure translation (cx, cy, cz), so positionLocal - positionGeometry === exact orbit center!
  const center = positionLocal.sub(gp);
  mat.positionNode = center.add(vec3(ox.add(wx.mul(sc)), oy.add(ly.mul(sc)), oz.add(wz.mul(sc))));

  // Subtle Mediterranean swift/rock-dove plumage (dark slate upper wings + warm sunlit cream-taupe underside)
  const wn = normalWorldGeometry;
  const isUpper = smoothstep(-0.15, 0.25, wn.y);
  const wingTipDark = smoothstep(0.12, 0.34, wingDist);
  const upperCol = mix(color(0x464c56), color(0x282c34), wingTipDark);
  const underCol = mix(color(0xc2b8a6), color(0x8e867a), wingTipDark);
  const sunCatch = clamp(dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.0, 1.0);
  mat.colorNode = mix(underCol, upperCol, isUpper).mul(float(0.84).add(sunCatch.mul(0.26)));

  const im = new THREE.InstancedMesh(birdGeo, mat, BIRD_COUNT);
  im.name = 'athens-living:soaring-mediterranean-birds';
  im.castShadow = false;
  im.userData.castShadow = false;
  im.receiveShadow = false;
  im.frustumCulled = false;

  const d = new THREE.Object3D();
  let idx = 0;
  for (const z of zones) {
    for (let k = 0; k < z.count && idx < BIRD_COUNT; k++) {
      const cx = z.cx + (rnd() - 0.5) * 22.0;
      const cz = z.cz + (rnd() - 0.5) * 22.0;
      const gy = heightAt(cx, cz);
      const cy = gy + z.altMin + rnd() * (z.altMax - z.altMin);
      d.position.set(cx, cy, cz);
      d.rotation.set(0, 0, 0);
      d.scale.set(1, 1, 1);
      d.updateMatrix();
      im.setMatrixAt(idx, d.matrix);

      const orbitRVal = z.rMin + rnd() * (z.rMax - z.rMin);
      const signDir = rnd() < 0.5 ? 1.0 : -1.0;
      const spdVal = (0.14 + rnd() * 0.14) * signDir;
      const phVal = rnd() * Math.PI * 2;
      const flapVal = 4.6 + rnd() * 2.8;
      orbitArr[idx * 4 + 0] = orbitRVal;
      orbitArr[idx * 4 + 1] = spdVal;
      orbitArr[idx * 4 + 2] = phVal;
      orbitArr[idx * 4 + 3] = flapVal;
      idx++;
    }
  }
  im.instanceMatrix.needsUpdate = true;
  orbitAttr.needsUpdate = true;
  im.computeBoundingSphere();
  return im;
}

/**
 * R53 Living Atmosphere Magic:
 * 2) ONE whisper-subtle GPU-animated TSL golden sunlit dust-mote cloud (~180 tiny warm golden specks)
 *    drifting lazily in sun-raked corridors along Street of the Tripods & Classical Agora!
 *    - Smooth translucent glow fading completely beyond 22m, 1 draw call, 4 vertex buffers (<= 8), castShadow=false.
 */
function buildGoldenSunlitDustMotes() {
  const MOTE_COUNT = 180;
  const rnd = mulberry32(4065302);

  // Two tiny crossed quads (4 tris/mote = 720 tris total) so motes catch sunlight cleanly from any angle
  const hs = 0.019;
  const q1 = quadG([-hs, -hs, 0], [hs, -hs, 0], [hs, hs, 0], [-hs, hs, 0], [0, 0], [1, 0], [1, 1], [0, 1]);
  const q2 = quadG([0, -hs, -hs], [0, -hs, hs], [0, hs, hs], [0, hs, -hs], [0, 0], [1, 0], [1, 1], [0, 1]);
  const moteGeo = mergeGeometries([q1, q2], false);

  const seedArr = new Float32Array(MOTE_COUNT * 4);
  const seedAttr = new THREE.InstancedBufferAttribute(seedArr, 4);
  const aSeed = instancedBufferAttribute(seedAttr);

  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  mat.name = 'athens-sunlit-dust-motes-tsl';
  declareFinish(mat,{kind:'dust'});

  const ampX = aSeed.x;
  const ampY = aSeed.y;
  const ph = aSeed.z;
  const spd = aSeed.w;

  // Lazy sunlit Mediterranean air-current drift (pure GPU vertex displacement!)
  const driftX = sin(time.mul(spd).add(ph)).mul(ampX).add(cos(time.mul(spd.mul(0.47)).add(ph.mul(1.9))).mul(0.16));
  const driftY = sin(time.mul(spd.mul(0.71)).add(ph.mul(2.3))).mul(ampY);
  const driftZ = cos(time.mul(spd.mul(0.83)).add(ph.mul(1.4))).mul(ampX);
  mat.positionNode = positionLocal.add(vec3(driftX, driftY, driftZ));

  const du = uv().x.sub(0.5).mul(2.0);
  const dv = uv().y.sub(0.5).mul(2.0);
  const r2 = du.mul(du).add(dv.mul(dv));
  const disc = exp(r2.mul(-5.8)).mul(float(1.0).sub(smoothstep(0.15, 1.0, r2)));

  // Smooth distance fade: whisper-subtle up close, fading completely beyond 22m (and fading < 1.1m from camera eye!)
  const camDist = length(cameraPosition.sub(positionWorld));
  const farFade = float(1.0).sub(smoothstep(13.0, 22.0, camDist));
  const nearFade = smoothstep(0.95, 2.25, camDist);
  const shimmer = sin(time.mul(1.85).add(ph.mul(5.3))).mul(0.28).add(0.72);

  mat.colorNode = color(0xffe3a4).mul(float(1.15).mul(shimmer));
  mat.opacityNode = clamp(disc.mul(shimmer).mul(farFade).mul(nearFade).mul(0.24), 0.0, 0.26);

  const im = new THREE.InstancedMesh(moteGeo, mat, MOTE_COUNT);
  im.name = 'athens-living:golden-sunlit-dust-motes';
  im.castShadow = false;
  im.userData.castShadow = false;
  im.receiveShadow = false;

  const d = new THREE.Object3D();
  // 85 motes in sun-raked Street of the Tripods corridor + 95 motes in Classical Agora sunlit market & Stoa lanes
  for (let i = 0; i < MOTE_COUNT; i++) {
    let x, z, hMin, hMax;
    if (i < 85) {
      // Street of the Tripods (Lysikrates Monument, Nikias lane & sunlit stone avenue)
      x = 214.0 + rnd() * 18.0;
      z = -16.0 + rnd() * 82.0;
      hMin = 0.85;
      hMax = 4.6;
    } else {
      // Classical Agora (Plethousa market stalls, Altar of 12 Gods & Stoa of Zeus colonnade sunbeams)
      x = -390.0 + rnd() * 54.0;
      z = -504.0 + rnd() * 72.0;
      hMin = 0.90;
      hMax = 5.1;
    }
    const y = propSurfaceY(x, z) + hMin + rnd() * (hMax - hMin);
    const sc = 0.72 + rnd() * 0.68;
    d.position.set(x, y, z);
    d.rotation.set(rnd() * 0.4, rnd() * Math.PI * 2, rnd() * 0.4);
    d.scale.setScalar(sc);
    d.updateMatrix();
    im.setMatrixAt(i, d.matrix);

    seedArr[i * 4 + 0] = 0.24 + rnd() * 0.36; // horizontal drift amp (m)
    seedArr[i * 4 + 1] = 0.14 + rnd() * 0.24; // vertical drift amp (m)
    seedArr[i * 4 + 2] = rnd() * Math.PI * 2; // phase
    seedArr[i * 4 + 3] = 0.26 + rnd() * 0.32; // gentle drift speed
  }
  im.instanceMatrix.needsUpdate = true;
  seedAttr.needsUpdate = true;
  im.computeBoundingSphere();
  if (im.boundingSphere) im.boundingSphere.radius += 2.5;
  im.frustumCulled = true;
  return im;
}

export function* propSteps(roads, {animals=true,herds=null}={}) {
  const root = new THREE.Group();
  root.name = 'athens-406bce-living-props';
  root.add(kydathenaionTextiles());
  yield;
  const propPools = {
    tables: [],
    tables2: [],
    barrels: [],
    barrels2: [],
    antiqueVases: [],
    smallVases: [],
    ceramicVase2: [],
    ceramicVase3: [],
    ceramicVase4: [],
    ceramicPot: [],
    jugs: [],
    brassPots: [],
    brassVases: [],
    brassVase2: [],
    cheeseBoxes: [],
    chairs: [],
    wickerBasket1: [],
    wickerBasket2: [],
    woodenCrate1: [],
    woodenCrate2: [],
    woodenBucket1: [],
    woodenStool1: [],
  };
  const ground = roads ? tripodsGround(roads) : propSurfaceY;
  yield;
  const cedar=marbleMaterial({variant:'timber',tint:0x895536});
  root.add(airingYard(roads?ground:heightAt,cedar),breadStand(roads?ground:heightAt,cedar));
  yield;
  const marketGround = agoraSurface(roads,roads ? ground : heightAt);
  yield;
  const clay=earthenware();
  yield;
  const {market,dyers} = buildAgoraMarketStalls(propPools,marketGround,clay);
  yield;
  root.add(market);
  const sanctuary=buildDionysianSanctuaryOverhaul(propPools,marketGround);
  yield;
  const theatreFloor=courtSurface(marketGround,sanctuary.getObjectByName('v6-sanctuary-dionysus-beaten-earth-court'));
  const civicGround=(x,z)=>x>60&&x<150&&z>110&&z<175?theatreFloor(x,z):marketGround(x,z);
  root.add(buildGateStablesAndCarts(propPools,ground,marketGround,roads,sanctuary));
  yield;
  root.add(buildVotivesHermsAndAltars());
  root.add(buildWeatheredPavingAndPebbles());
  yield;
  root.add(buildUrbanCivicProps(dyers,roads ? ground : heightAt,roads,propPools,civicGround));
  yield;
  root.add(southernShoulders(roads ? ground : heightAt));
  yield;
  root.add(buildAgoraPlazaEdgeAndSanctuaryProps(propPools,civicGround));
  yield;
  root.add(buildIconicCivicAndSacredLandmarks(civicGround));
  yield;
  root.add(sanctuary);
  root.add(peripatosOfferings(civicGround,{
    vine:createGrapeVineLeafMaterial(),
  }));
  yield;
  root.add(buildStreetLifeOvensTroughsAndWares(propPools,civicGround));
  yield;
  root.add(koileCargo(ground));
  root.userData.tripodsGround = ground;
  root.add(buildStreetOfTheTripodsHeroDressing(propPools, ground));
  yield;
  root.add(buildKerameikosGardensVineyardsAndKilns(roads, roads ? ground : heightAt));
  yield;
  root.add(buildAgoraLushFlowerStallAndPlanters(propPools,marketGround));
  yield;
  root.add(buildAgoraCraftSacksBasinsAndCurbs(civicGround));
  yield;
  root.add(buildStreetClutter(root, ground, animals, herds));
  root.add(buildV4AgoraMarketFloorClutter(propPools,marketGround));
  yield;
  root.add(buildHearthAndKilnSmokeWisps());
  root.add(buildHangingLamps(marketGround));
  root.add(buildR38TripodsAndAgoraLife(propPools,ground,marketGround));
  yield;
  root.add(buildCitywideDistrictStreetDressing(propPools,marketGround));
  yield;
  if (animals) root.add(buildSoaringMediterraneanBirds());
  root.add(buildGoldenSunlitDustMotes());

  // Spawn 100% AUTHENTIC 406 BCE CC0 Poly Haven 3D Props (ZERO modern hazmat drums, ZERO Victorian porcelain, ZERO stenciled boxes!)
  const brassVesselMat = bronzeMaterial();

  // Timber tables, folding stools, crates, storage jars and wicker baskets.
  for(const [id,name,list] of [['WoodenTable_01','polyhaven-wooden-tables',propPools.tables],['wooden_table_02','polyhaven-wooden-tables-02',propPools.tables2]])
    if(list.length)partitionPropInstancedMesh(root,propInstances(name,list,greekTable(id),kitMaterial()),{gridN:3,minTotalTris:12000,streetDetailMaxDist:135});
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/folding_wooden_stool.glb', 'polyhaven-diphros-stools', propPools.chairs, { castShadow: false, roughness: 0.85 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/wooden_crate_01.glb', 'polyhaven-wooden-crates-all', [...propPools.cheeseBoxes, ...propPools.woodenCrate1, ...propPools.woodenCrate2], { castShadow: false, roughness: 0.86 });
  // Preserve the seeded placement lists and batch boundaries. Only the
  // optional fantasy set still loads the iron-hooped barrel scan.
  if (fantasy) {
    spawnPolyHavenProp(root, '/external_assets/pbr/models/props/wine_barrel_01.glb', 'polyhaven-oak-wine-barrels', [...propPools.barrels, ...propPools.barrels2], { role: {}, castShadow: false, roughness: 0.84, overrideMaterial: createOakBarrelMaterial() });
  } else {
    for (const jars of storageJars(propPools.barrels, propPools.barrels2,clay)) {
      partitionPropInstancedMesh(root, jars, {gridN:3, minTotalTris:12000, streetDetailMaxDist:135});
    }
  }
  // Round 49: Solid watertight 16-seg Classical Greek woven wicker baskets (replaces openwork rib-cage GLB ghost baskets citywide!)
  yield;
  const sharedWickerMat = createWickerMaterial();
  const spawnSolidBaskets = (name, instances, rScale, hScale) => {
    if (!instances || !instances.length) return;
    const geo = buildWickerBasketGeo(rScale, hScale);
    const im = new THREE.InstancedMesh(geo, sharedWickerMat, instances.length);
    im.name = name;
    declareRole(im,FURNITURE);
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
    const bd = new THREE.Object3D();
    for (let i = 0; i < instances.length; i++) {
      const it = instances[i];
      bd.position.set(it.x, it.y, it.z);
      if(it.quaternion)bd.quaternion.copy(it.quaternion);
      else bd.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      bd.scale.set(it.sx ?? it.sc ?? 1, it.sy ?? it.sc ?? 1, it.sz ?? it.sc ?? 1);
      bd.updateMatrix();
      im.setMatrixAt(i, bd.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.frustumCulled = true;
    root.add(im);
  };
  spawnSolidBaskets('athens-wicker-baskets-tall', propPools.wickerBasket1, 0.88, 0.92);
  spawnSolidBaskets('athens-wicker-baskets-wide', propPools.wickerBasket2, 1.06, 0.56);
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/wooden_bucket_01.glb', 'polyhaven-wooden-buckets-01', propPools.woodenBucket1, { castShadow: false, roughness: 0.84 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/wooden_stool_01.glb', 'polyhaven-wooden-stools-01', propPools.woodenStool1, { castShadow: false, roughness: 0.84 });

  // Authentic Attic Terracotta, Red-Figure & Black-Figure Pottery (ZERO Chinese porcelain or modern white square vases!)
  // Retain the placement lists and batch names used by cart loads and
  // distance culling. The measured profiles join the synchronous grid.
  for(const [name,stock,wave] of [
    ['polyhaven-attic-red-figure-vases',[...propPools.antiqueVases,...propPools.ceramicVase3],false],
    ['polyhaven-attic-black-figure-vases',propPools.ceramicVase2,true],
  ]){
    const {geometry,material}=shelfVase(wave);
    root.add(propInstances(name,stock,geometry,material));
  }
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/planter_pot_clay.glb', 'polyhaven-attic-clay-pots', [...propPools.smallVases, ...propPools.ceramicVase4], { castShadow: false, roughness: 0.82 });
  const pots=propInstances('polyhaven-terracotta-cooking-pots',propPools.ceramicPot,coveredPot(),clay);
  propPools.ceramicPot.forEach(({x,z},i)=>pots.setColorAt(i,jarTone(x,z)));
  root.add(pots);

  // Round 44 [11]: Lightweight low-profile ground dressing (limestone kerb chips, curved terracotta potsherds &
  // tipped woven basket rim) breaking up the bare bottom-left foreground earth strip (`x~18..55%, y~86..98%`,
  // strictly castShadow = false and < 320 tris -> 0ms V4 GPU impact!).
  // (Removed crude geometric `r44:agora-fg-stone-chips` & `r44:agora-fg-potsherds` scattered bricks in P08!)

  // Gleaming hammered bronze/copper oinochoe pitchers & brass vessels (raised roughness 0.42->0.56 to prevent specular bloom orbs!)
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/brass_vase_04.glb', 'polyhaven-bronze-oinochoai', propPools.jugs, { role: { cull: 'furniture' }, castShadow: false, roughness: 0.56 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/brass_pot_01.glb', 'polyhaven-brass-pots', propPools.brassPots, { role: {}, castShadow: false, overrideMaterial: brassVesselMat });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/brass_vase_01.glb', 'polyhaven-brass-vases', propPools.brassVases, { role: {}, castShadow: false, overrideMaterial: brassVesselMat });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/brass_vase_02.glb', 'polyhaven-brass-vases-02', propPools.brassVase2, { role: { cull: 'furniture' }, castShadow: false, overrideMaterial: brassVesselMat });

  // Round 54: Partition heavy synchronous citywide prop InstancedMeshes (totalTris >= 35k) into a 3×3 spatial grid
  // with tight boundingSpheres + frustumCulled = true + userData.streetDetailMaxDist = 155 (swallows & dust motes untouched!).
  {
    const syncInstanced = [];
    root.traverse((o) => {
      // A batch with per-instance visibility already has its own camera
      // and shadow selections. Splitting it would discard those callbacks.
      if (o.isInstancedMesh && o.geometry && o.count > 0 && !o.userData.filteredTrees) syncInstanced.push(o);
    });
    let splitCount = 0;
    let cellsCreated = 0;
    for (const im of syncInstanced) {
      const cells = partitionPropInstancedMesh(im.parent || root, im, { gridN: 3, minTotalTris: 12000, streetDetailMaxDist: 135 });
      yield;
      if(im.name==='agora-black-glazed-skyphoi'){
        // Include the handles and largest scale in the projected diameter.
        // At two pixels across this 76 mm cup is under one pixel tall.
        im.geometry.computeBoundingSphere();
        const height=im.geometry.boundingSphere.radius*2*1.06;
        for(const cell of cells)registerDistantGeometry(cell,skyphos(true),{height,enterPixels:2,leavePixels:2.2});
      }
      if (cells.length > 1) {
        splitCount++;
        cellsCreated += cells.length;
      }
    }
    if (splitCount > 0) {
      console.log(`[props] partitioned ${splitCount} heavy sync InstancedMeshes into ${cellsCreated} 3x3 spatial cells (streetDetailMaxDist=135m)`);
    }
  }

  // Lock userData.castShadow = false on all non-shadow-casting props & guarantee valid `uv` on every prop geometry!
  const uvSeen = new Set();
  root.traverse((o) => {
    if (!(o.isMesh || o.isInstancedMesh)) return;
    if (!o.castShadow) o.userData.castShadow = false;
    const geo = o.geometry;
    if (geo && !geo.attributes.uv && geo.attributes.position && !uvSeen.has(geo.uuid)) {
      uvSeen.add(geo.uuid);
      const pos = geo.attributes.position;
      const uvArr = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        uvArr[i * 2]     = (pos.getX(i) + pos.getZ(i)) * 0.5;
        uvArr[i * 2 + 1] = pos.getY(i) * 0.5;
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    }
  });

  return root;
}
/** The same at one go. */
export function buildAthensLivingProps(...how){return whole(()=>propSteps(...how))}

import {whole} from '../core/in-steps.js';
import {addHouseholdLife} from './household-life.js';
import {addHouseholdWater} from './household-water.js';
import {addFrontageLife} from './frontage-life.js';
import {householdPlan} from './household-plan.js';
import {buildQuarters,quarterBases,reservesQuarters,quarterApproaches} from './agora-quarters.js';
import {buildTriangle,triangleColliders} from './agora-triangle.js';
import {buildSimon} from './agora-simon.js';
import {buildHillSites,hillBases,reservesHills,hillApproaches,hillPathReserves} from './hill-sites.js';
import {buildIndustrial,industrialBases,reservesIndustrial} from './industrial-houses.js';
import {buildZ,zBases,reservesZ,zApproaches} from './kerameikos-z.js';
import {buildNorthBlock,northBases,northSteps} from './areopagus-block.js';
import {industrialApproaches,districtStreets,reservesDistrict} from './district-streets.js';
import {buildGrandHouses,grandBases} from './grand-house.js';
import {buildPlannedQuarters,yardBases as wallBases} from './planned-quarter.js';
import {bankWalls,planBankTerraces,planning,terraceLengths} from './bank-terraces.js';
import {residentialPaths} from './residential-paths.js';
import {footways,keepDoorsClear,placeBases,publicPlaces} from './public-places.js';
import {openGroundWear} from './open-ground.js';
import {cityPlan,inQuarter,corners as lotCorners,overlap,oldPlan} from './city-plan.js';
import {attested,kept} from './quarter-outlines.js';
// City-Planner Procedural Classical Athenian Neighborhoods (~3,400+ Courtyard Oikiai,
// Artisan Workshops, Aristocratic Peristyles, Kilns, Kerameikos Tombs & Suburban Farms).
// Grounded on Rodney S. Young's Industrial District excavations (Houses C & D) and
// Chiara Piccoli's Classical Greek domestic shape grammars; rendered via WebGPU InstancedMesh + TSL.
import * as THREE from 'three/webgpu';
import {fantasy} from '../data/period.js';
import {isV6MonumentExcluded} from './parcel-exclusions.js';
import {mountReliefs} from './kerameikos-reliefs.js';
import {buildArtisanKilns} from './kerameikos-yard.js';
import {bakeryChamber} from './bread-oven.js';
import {kilnFootprints,kilnPlots} from './kiln-plots.js';
import {burialFootprints,burialPlots,burialSeat,terraceKind,terraceKinds,terraceGeometry,generateCemetery} from './kerameikos-plots.js';
import {steleScale} from './kerameikos-life.js';
import {gravePlan} from '../data/grave-reliefs.js';
import {familyGraves,mountGraves} from '../world/grave-reliefs.js';
import {residentialPlot,plannedHouse} from './residential-plots.js';
import {fields} from '../data/reserved-ground.js';
import {farmGroundTaken} from './farm-ground.js';
import {farmPlaces} from '../data/farm-places.js';
import {kollytosPlot} from './kollytos.js';
import {courtId,courtBlocks,dressCourt,fitRearWing,openLeaves} from './kollytos-court.js';
import {skambonidaiPlot} from './skambonidai.js';
import {approachTexture, layApproaches,treadGround, showApproaches} from './house-approaches.js';
import {fitSteps,meetsGround,groundBoxes,freeBefore,buildDoorSteps} from './door-steps.js';
import {houseSolids} from '../data/house-solids.js';
import {accessBases,buildAccessDoors,joinAccessDoors} from './access-doors.js';
import {stairBedding} from './stair-bedding.js';
import {benchSite,householdGround} from './kydathenaion.js';
import {gravePainting,grounds as graveGrounds,paintings as gravePaintings} from './grave-paint.js';
import {buildSteppedTerracePlatformGeo} from './terrace-masonry.js';
import {clearTerracesOfWalls,fitCellars,builtContours,fitContours,fitTerraceReturns,turningLanding} from './hillside-terraces.js';
import {terraceMargins} from './house-margins.js';
import {eridanosLowWater} from '../world/eridanos-low-water.js';
import {eridanosFootprints,eridanosMargins} from '../world/eridanos-margin.js';
import {addRiparianGrowth} from '../world/riparian-growth.js';
import {doorstep, addDoorsteps, clearDoorsteps,terraceGoods} from './threshold-crafts.js';
import {addMeliteFrontages} from './melite-frontages.js';
import {addHouseWork} from './house-work.js';
import {addHouseIvy,frontagePiers} from './house-ivy.js';
import {addHouseTrim} from './house-trim.js';
import {addWindowTextiles} from './house-window-textiles.js';
import {overlapsSouthStoa} from '../arch/south-stoa.js';
import {wallBed} from '../materials/attic-earth.js';
import {hewnHouseGeometry,hewnStairReturns} from './hewn-house.js';
import {houseCharts, neutralWall} from './house-light.js';
import {clayCourses,pitchedBays} from './house-tiles.js';
import {fitRoofwork,pitchedHeight,roofSites,upperClearance} from './house-roofwork.js';
import {hangingLinen,linenShade} from './house-linen.js';
import {arborVine} from './house-vines.js';
import {leafThickness,shutterAngles,shutterJoinery} from './house-shutters.js';
import {declareRole} from '../core/roles.js';
import {declareFinish} from '../materials/finish.js';
import {grows} from '../plants/year.js';
import {atticaGround} from '../world/attica-ground.js';
import {addFarmCourts,farmCourtBases,farmCourts} from './farmyards.js';
import {marginClumps,wallFootprints} from './wall-margin.js';
import {filterStaticInstances,filterStaticCasters} from '../world/tree-batches.js';
import {
  color, vec2, vec3, float, uv, time, positionLocal, positionWorld, normalLocal, normalWorld, normalWorldGeometry,
  cameraPosition, cameraViewMatrix, transformNormalByViewMatrix, texture, normalMap,
  mix, smoothstep, clamp, abs, fract, floor, cos, sin, pow, sqrt, dot, normalize, select, min, max, bumpMap,
  dFdx, dFdy, length,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { marbleMaterial } from '../materials/marble.js';
import { WEATHER_UNIFORMS } from '../core/weather_system.js';
import { getNodePbrSet, sampleTriplanarPbr, sampleAntiTilePlanarPbr, perturbWorldNormal, voronoiPatchNoise } from '../materials/pbr_textures.js';
import { getCoreGrid, heightAt, naturalHeightAt, slopeAt, isWater } from '../world/athens_heightfield.js';
import {
  HOUSING_LIMIT,
  isInsideHousingLimit,
  THEMISTOCLEAN_WALL_RING,
  LONG_WALLS,
  queryNearestRoad,
  clearsCityWall,
  formerLines,
  isInsideThemistocleanWall,
  distToPolylineWithTangent,
  odeionBypass,
  queryRoadReserve,
  reservesSacredChannel, isParcelExcluded as isCivicOrWaterExcluded,
  classifyDeme,
  ANCIENT_ROADS,
} from './athens_master_plan.js';
import { mulberry32, RNG } from '../core/rng.js';
import { houseStreams } from './house-streams.js';
import { distantTwin, farWoodwork } from './far-woodwork.js';

// Round 55: Consolidated 4x4 (heavy >=600k body) / 3x3 (heavy wood/stairs) / 2x2 (light) Spatial Tiling
// + Distant 18-tri Silhouette LODs + 145m Street Sub-Detail Culling -> cuts visible residential meshes ~384 -> ~190-230!
const SPATIAL_TILE_MIN = -800;
const SPATIAL_TILE_MAX = 640;
const SPATIAL_TILE_N = 4;
const SPATIAL_TILE_SPAN = (SPATIAL_TILE_MAX - SPATIAL_TILE_MIN) / SPATIAL_TILE_N; // 360m
const SPATIAL_TILE_HEAVY_BODY_TRIS = 320000;
const SPATIAL_TILE_HEAVY_WOOD_TRIS = 240000;
const SPATIAL_TILE_HEAVY_STAIR_TRIS = 220000;
const SPATIAL_TILE_DETAIL_DIST = 145;
// Walls and roofs always throw a shadow. The other parts leave it to the tile.
const HOUSE_PARTS = {
  wall: { part: 'wall', shadow: 'always', cull: 'standing' },
  roof: { part: 'roof', shadow: 'always', cull: 'standing' },
  wood: { part: 'wood', cull: 'standing' },
  socle: { part: 'socle', cull: 'standing' },
  shutters: { part: 'shutters' },
};

function geoTriCount(geo) {
  if (!geo) return 0;
  if (geo.index) return (geo.index.count / 3) | 0;
  return geo.attributes?.position ? ((geo.attributes.position.count / 3) | 0) : 0;
}

/**
 * Partition items into non-empty `gridN x gridN` spatial tile buckets while preserving each item's
 * original array index (`origIdx`) so deterministic per-house color hashing stays 100% bit-identical.
 * Pass `useDataBounds = true` for localized corridors (e.g. Kerameikos cemetery) to split along their own bbox.
 */
function partitionSpatialTiles(items, getX = (it) => it.x, getZ = (it) => it.z, useDataBounds = false, gridN = SPATIAL_TILE_N) {
  if (gridN <= 1) {
    return singleTileEntries(items);
  }
  let gMinX = SPATIAL_TILE_MIN, gSpanX = (SPATIAL_TILE_MAX - SPATIAL_TILE_MIN) / gridN;
  let gMinZ = SPATIAL_TILE_MIN, gSpanZ = (SPATIAL_TILE_MAX - SPATIAL_TILE_MIN) / gridN;
  if (useDataBounds && items.length > 0) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < items.length; i++) {
      const x = getX(items[i]), z = getZ(items[i]);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    gMinX = minX;
    gSpanX = Math.max(1, (maxX - minX) / gridN);
    gMinZ = minZ;
    gSpanZ = Math.max(1, (maxZ - minZ) / gridN);
  }
  const buckets = Array.from({ length: gridN * gridN }, () => []);
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const tx = Math.max(0, Math.min(gridN - 1, Math.floor((getX(it) - gMinX) / gSpanX)));
    const tz = Math.max(0, Math.min(gridN - 1, Math.floor((getZ(it) - gMinZ) / gSpanZ)));
    buckets[tz * gridN + tx].push({ item: it, origIdx: i });
  }
  const nonEmpty = [];
  for (let ti = 0; ti < buckets.length; ti++) {
    if (buckets[ti].length > 0) {
      const cx = ti % gridN;
      const cz = (ti / gridN) | 0;
      const cellKey = gridN === 4 ? `${cx}_${cz}` : (gridN === 3 ? `m${cx}_${cz}` : `q${cx}_${cz}`);
      const tag = gridN === 4 ? `t${cx}_${cz}` : (gridN === 3 ? `m${cx}_${cz}` : `q${cx}_${cz}`);
      nonEmpty.push({ tileIdx: ti, cx, cz, cellKey, tag, entries: buckets[ti] });
    }
  }
  return nonEmpty;
}

function singleTileEntries(items) {
  return [{ tileIdx: 0, cx: 0, cz: 0, cellKey: 'all', tag: 'all', entries: items.map((item, origIdx) => ({ item, origIdx })) }];
}

/**
 * Build ultra-lean 6-triangle pitched terracotta gable roof proxy unit geometry
 * (spans X in [-0.5..+0.5], Y in [0..1], Z in [-0.5..+0.5], ridge along Z) with valid UVs & normals!
 */
function buildLodRoofUnitGeo() {
  const parts = [
    // -X sloped roof plane (2 tris)
    quadGeo([-0.5, 0, -0.5], [-0.5, 0, 0.5], [0, 1, 0.5], [0, 1, -0.5], [0, 0], [1, 0], [1, 1], [0, 1]),
    // +X sloped roof plane (2 tris)
    quadGeo([0.5, 0, 0.5], [0.5, 0, -0.5], [0, 1, -0.5], [0, 1, 0.5], [0, 0], [1, 0], [1, 1], [0, 1]),
    // +Z and -Z gable end triangles (2 tris -> total 6 tris!)
    triGeo([-0.5, 0, 0.5], [0.5, 0, 0.5], [0, 1, 0.5], [0, 0], [1, 0], [0.5, 1]),
    triGeo([0.5, 0, -0.5], [-0.5, 0, -0.5], [0, 1, -0.5], [0, 0], [1, 0], [0.5, 1]),
  ];
  const g = mergeGeometries(parts, false);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/**
 * Compute an exact tight, guaranteed-conservative world-space boundingSphere for a tiled InstancedMesh
 * (taking the tighter of exact AABB circumsphere vs Sphere.union, plus safety padding) and enable frustum culling.
 */
function finalizeTileInstancedMesh(im, padM = 1.5) {
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.computeBoundingBox();
  im.computeBoundingSphere();
  if (im.boundingBox && !im.boundingBox.isEmpty()) {
    const boxSphere = new THREE.Sphere();
    im.boundingBox.getBoundingSphere(boxSphere);
    if (!im.boundingSphere || boxSphere.radius < im.boundingSphere.radius) {
      im.boundingSphere = boxSphere;
    }
  }
  if (im.boundingSphere && Number.isFinite(im.boundingSphere.radius)) {
    im.boundingSphere.radius += padM;
  }
  im.frustumCulled = true;
  return im;
}

function finishStreetStone(mesh,pad=1.5) {
  mesh.castShadow=mesh.userData.castShadow=true;
  mesh.receiveShadow=true;
  finalizeTileInstancedMesh(mesh,pad);
  filterStaticCasters(mesh,.10);
  return mesh;
}

function ensureNonIndexed(g) {
  const out = g.index ? g.toNonIndexed() : g;
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  return out;
}

function boxGeo(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return ensureNonIndexed(g);
}

/** A flat box of fired clay, such as the coping of a parapet. The roof's finish reads its picture in
 *  metres: with the plain 0 to 1 of a box one tile was drawn out over the whole wall and looked like
 *  the grain of a plank (B206). It starts off the zero, by which house-tiles.js knows a pitched roof. */
function copingGeo(...box) {
  const g = boxGeo(...box), {position: p, normal: n, uv} = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    if (y > .7) { const along = box[0] >= box[2]; uv.setXY(i, 7.31 + (along ? p.getX(i) : p.getZ(i)), 7.17 + (along ? p.getZ(i) : p.getX(i))); }
    else uv.setXY(i, 7.31 + (x > z ? p.getZ(i) : p.getX(i)), 7.17 + p.getY(i));
  }
  return g;
}

/** Create a non-indexed quad geometry (position, normal, uv) with explicit winding p0->p1->p2, p0->p2->p3. */
function quadGeo(p0, p1, p2, p3, uv0, uv1, uv2, uv3) {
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

/** Create a non-indexed triangle geometry (position, normal, uv). */
function triGeo(p0, p1, p2, uv0, uv1, uv2) {
  const positions = new Float32Array([
    p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
  ]);
  const uvs = new Float32Array([
    uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1],
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

/** Transform a geometry by rotY and translation (x, y, z). */
function placeGeo(g, x, y, z, rotY = 0) {
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return g;
}

/** Create a 3D beam (BoxGeometry) spanning cleanly from p0 to p1 with cross-section (w, h). */
function beamBetween(p0, p1, w, h) {
  const v0 = new THREE.Vector3(p0[0], p0[1], p0[2]);
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const dir = new THREE.Vector3().subVectors(v1, v0);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(v0, v1).multiplyScalar(0.5);
  const g = new THREE.BoxGeometry(w, h, len);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
  g.applyQuaternion(q);
  g.translate(mid.x, mid.y, mid.z);
  return ensureNonIndexed(g);
}

// Softened crown of fired-clay ridge covers. Keep the running length
// in metres, so the clay texture does not stretch along an entire house.
// The two end returns are short tile lips rather than upright posts.
function ridgeCovers(parts, length, y) {
  const half = length / 2;
  const crown = new THREE.CylinderGeometry(.185, .185, length, 10, 1, false);
  crown.rotateX(Math.PI / 2);
  const uv = crown.attributes.uv;
  for (let k = 0; k < uv.count; k++) {
    uv.setXY(k, uv.getX(k) * 1.16, uv.getY(k) * length);
  }
  const p = crown.attributes.position;
  // Embed the foot in the plaster bed without exposing the lower half
  // of the cylinder on the gable end.
  for (let k = 0; k < p.count; k++) p.setY(k, Math.max(-.088, p.getY(k)));
  crown.computeVertexNormals();
  crown.translate(0, y + .033, 0);
  parts.push(ensureNonIndexed(crown));
}

/**
 * Emit a detailed Classical Greek gable roof:
 * - Overhanging sloped terracotta roof planes with meter-accurate UVs (u along eave, v up slope)
 * - Raised 3D stepped terracotta ridge cap (kalypteres), eave drip-lip & crisp fascias
 * - Plastered triangular gable tympana emitted into `walls`
 * - Projecting timber eave purlins, gable bargeboards & spaced rafter tails emitted into `wood`
 */
function addDetailedGableRoof(walls, roofs, wood, { w, len, ridgeH, x, y, z, rotY = 0, overhang = 0.44 }) {
  const hw = w * 0.5;
  const hl = len * 0.5;
  const ex = hw + overhang;
  const ez = hl + 0.34;
  const slopeRatio = ridgeH / Math.max(hw, 0.1);
  const eaveDrop = overhang * slopeRatio;
  const yEave = -eaveDrop;
  const yRidge = ridgeH;
  const thick = 0.15;
  const slopeLen = Math.hypot(ex, yRidge - yEave);
  const fullLen = ez * 2;

  const rParts = [];
  // +X slope top (outward normal +X, +Y; u along eave Z, v up slope toward ridge)
  rParts.push(quadGeo(
    [ex, yEave + thick, ez], [ex, yEave + thick, -ez], [0, yRidge + thick, -ez], [0, yRidge + thick, ez],
    [0, 0], [fullLen, 0], [fullLen, slopeLen], [0, slopeLen],
  ));
  // -X slope top (outward normal -X, +Y; u along eave Z, v up slope toward ridge)
  rParts.push(quadGeo(
    [-ex, yEave + thick, -ez], [-ex, yEave + thick, ez], [0, yRidge + thick, ez], [0, yRidge + thick, -ez],
    [0, 0], [fullLen, 0], [fullLen, slopeLen], [0, slopeLen],
  ));
  // Solid underside soffit planes (outward normal downward) so overhanging roofs NEVER backface-cull from eye level!
  rParts.push(quadGeo(
    [ex, yEave, -ez], [ex, yEave, ez], [0, yRidge, ez], [0, yRidge, -ez],
    [0, 0], [fullLen, 0], [fullLen, slopeLen], [0, slopeLen],
  ));
  rParts.push(quadGeo(
    [-ex, yEave, ez], [-ex, yEave, -ez], [0, yRidge, -ez], [0, yRidge, ez],
    [0, 0], [fullLen, 0], [fullLen, slopeLen], [0, slopeLen],
  ));
  // Eave fascia edges (+X outward and -X outward)
  rParts.push(quadGeo(
    [ex, yEave, ez], [ex, yEave, -ez], [ex, yEave + thick, -ez], [ex, yEave + thick, ez],
    [0, 0], [fullLen, 0], [fullLen, 0.15], [0, 0.15],
  ));
  rParts.push(quadGeo(
    [-ex, yEave, -ez], [-ex, yEave, ez], [-ex, yEave + thick, ez], [-ex, yEave + thick, -ez],
    [0, 0], [fullLen, 0], [fullLen, 0.15], [0, 0.15],
  ));
  // Gable rake end fascia thickness caps (+Z and -Z) sealing the roof slab cleanly from side views
  rParts.push(quadGeo(
    [ex, yEave, ez], [0, yRidge, ez], [0, yRidge + thick, ez], [ex, yEave + thick, ez],
    [0, 0], [slopeLen, 0], [slopeLen, 0.15], [0, 0.15],
  ));
  rParts.push(quadGeo(
    [0, yRidge, ez], [-ex, yEave, ez], [-ex, yEave + thick, ez], [0, yRidge + thick, ez],
    [0, 0], [slopeLen, 0], [slopeLen, 0.15], [0, 0.15],
  ));
  rParts.push(quadGeo(
    [0, yRidge, -ez], [ex, yEave, -ez], [ex, yEave + thick, -ez], [0, yRidge + thick, -ez],
    [0, 0], [slopeLen, 0], [slopeLen, 0.15], [0, 0.15],
  ));
  rParts.push(quadGeo(
    [-ex, yEave, -ez], [0, yRidge, -ez], [0, yRidge + thick, -ez], [-ex, yEave + thick, -ez],
    [0, 0], [slopeLen, 0], [slopeLen, 0.15], [0, 0.15],
  ));
  ridgeCovers(rParts, fullLen + .116, yRidge + thick);

  const mergedRoof = mergeGeometries(rParts, false);
  roofs.push(placeGeo(mergedRoof, x, y, z, rotY));

  // Plastered gable tympanum triangles at +Z and -Z wall lines
  const gParts = [
    triGeo([-hw, 0, hl], [hw, 0, hl], [0, ridgeH + 0.04, hl], [0, 0.82], [1, 0.82], [0.5, 0.98]),
    triGeo([hw, 0, -hl], [-hw, 0, -hl], [0, ridgeH + 0.04, -hl], [0, 0.82], [1, 0.82], [0.5, 0.98]),
  ];
  walls.push(placeGeo(mergeGeometries(gParts, false), x, y, z, rotY));

  // Richer weathered cedar eave purlins, gable bargeboards, ridge-beam corbels & projecting spaced rafter tails!
  const wParts = [
    boxGeo(0.16, 0.16, fullLen - 0.08, hw + overhang * 0.45, yEave - 0.06, 0),
    boxGeo(0.16, 0.16, fullLen - 0.08, -(hw + overhang * 0.45), yEave - 0.06, 0),
    // Projecting timber ridge-beam corbel ends (`epistylion`) at both gable peaks
    boxGeo(0.18, 0.20, fullLen + 0.18, 0, yRidge - 0.04, 0),
    // Gable rake bargeboards framing +Z and -Z triangular gables
    beamBetween([ex, yEave + 0.04, ez - 0.04], [0, yRidge + 0.06, ez - 0.04], 0.12, 0.16),
    beamBetween([-ex, yEave + 0.04, ez - 0.04], [0, yRidge + 0.06, ez - 0.04], 0.12, 0.16),
    beamBetween([ex, yEave + 0.04, -ez + 0.04], [0, yRidge + 0.06, -ez + 0.04], 0.12, 0.16),
    beamBetween([-ex, yEave + 0.04, -ez + 0.04], [0, yRidge + 0.06, -ez + 0.04], 0.12, 0.16),
  ];
  const nRafters = Math.max(4, Math.min(6, Math.round(len / 1.85)));
  const rafterLen = overhang + 0.36;
  for (let ri = 0; ri < nRafters; ri++) {
    const rz = -hl + 0.38 + (ri / Math.max(1, nRafters - 1)) * Math.max(0.2, len - 0.76);
    wParts.push(
      boxGeo(rafterLen, 0.14, 0.12, hw + overhang * 0.50, yEave - 0.11, rz),
      boxGeo(rafterLen, 0.14, 0.12, -(hw + overhang * 0.50), yEave - 0.11, rz),
    );
  }
  wood.push(placeGeo(mergeGeometries(wParts, false), x, y, z, rotY));
}

/**
 * Emit a 4-sloped Classical Mediterranean hip roof with meter-accurate UVs,
 * 3D raised ridge & diagonal hip-ridge ribs (kalypteres), and projecting timber eave purlins.
 */
function addDetailedHipRoof(roofs, wood, { w, len, ridgeH, x, y, z, rotY = 0, overhang = 0.42 }) {
  const hw = w * 0.5;
  const hl = len * 0.5;
  const ex = hw + overhang;
  const ez = hl + overhang;
  const ridgeHalf = Math.max(0.25, ez - ex * 0.85);
  const slopeRatio = ridgeH / Math.max(hw, 0.1);
  const yEave = -overhang * slopeRatio;
  const yRidge = ridgeH;
  const thick = 0.15;
  const slopeLen = Math.hypot(ex, yRidge - yEave);
  const endSlopeLen = Math.hypot(ez - ridgeHalf, yRidge - yEave);
  const fullLen = ez * 2;
  const fullW = ex * 2;
  const ridgeLen = ridgeHalf * 2;

  const rParts = [];
  // +X trapezoidal slope
  rParts.push(quadGeo(
    [ex, yEave + thick, ez], [ex, yEave + thick, -ez], [0, yRidge + thick, -ridgeHalf], [0, yRidge + thick, ridgeHalf],
    [0, 0], [fullLen, 0], [fullLen - (ez - ridgeHalf), slopeLen], [ez - ridgeHalf, slopeLen],
  ));
  // -X trapezoidal slope
  rParts.push(quadGeo(
    [-ex, yEave + thick, -ez], [-ex, yEave + thick, ez], [0, yRidge + thick, ridgeHalf], [0, yRidge + thick, -ridgeHalf],
    [0, 0], [fullLen, 0], [fullLen - (ez - ridgeHalf), slopeLen], [ez - ridgeHalf, slopeLen],
  ));
  // +Z triangular hip end
  rParts.push(triGeo(
    [-ex, yEave + thick, ez], [ex, yEave + thick, ez], [0, yRidge + thick, ridgeHalf],
    [0, 0], [fullW, 0], [hw + overhang, endSlopeLen],
  ));
  // -Z triangular hip end
  rParts.push(triGeo(
    [ex, yEave + thick, -ez], [-ex, yEave + thick, -ez], [0, yRidge + thick, -ridgeHalf],
    [0, 0], [fullW, 0], [hw + overhang, endSlopeLen],
  ));
  ridgeCovers(rParts, ridgeLen + .19, yRidge + thick);
  rParts.push(
    beamBetween([ex, yEave + thick + 0.04, ez], [0, yRidge + thick + 0.08, ridgeHalf], 0.24, 0.16),
    beamBetween([-ex, yEave + thick + 0.04, ez], [0, yRidge + thick + 0.08, ridgeHalf], 0.24, 0.16),
    beamBetween([ex, yEave + thick + 0.04, -ez], [0, yRidge + thick + 0.08, -ridgeHalf], 0.24, 0.16),
    beamBetween([-ex, yEave + thick + 0.04, -ez], [0, yRidge + thick + 0.08, -ridgeHalf], 0.24, 0.16),
  );
  // Solid perimeter eave fascia rim & soffit skirt sealing the roof cleanly onto top of walls (ZERO sky air-gap from street level!)
  rParts.push(boxGeo(w + overhang * 1.45, 0.28, len + overhang * 1.45, 0, yEave + 0.04, 0));

  roofs.push(placeGeo(mergeGeometries(rParts, false), x, y, z, rotY));

  // Projecting weathered cedar eave purlins + visible spaced rafter tails under overhanging hip eaves!
  const wParts = [
    boxGeo(0.16, 0.16, fullLen - 0.12, hw + overhang * 0.50, yEave - 0.05, 0),
    boxGeo(0.16, 0.16, fullLen - 0.12, -(hw + overhang * 0.50), yEave - 0.05, 0),
    boxGeo(fullW - 0.12, 0.16, 0.16, 0, yEave - 0.05, hl + overhang * 0.50),
    boxGeo(fullW - 0.12, 0.16, 0.16, 0, yEave - 0.05, -(hl + overhang * 0.50)),
  ];
  const nHipRafters = Math.max(3, Math.min(5, Math.round(len / 2.2)));
  const rLen = overhang + 0.34;
  for (let ri = 0; ri < nHipRafters; ri++) {
    const rz = -hl + 0.45 + (ri / Math.max(1, nHipRafters - 1)) * Math.max(0.2, len - 0.90);
    wParts.push(
      boxGeo(rLen, 0.13, 0.11, hw + overhang * 0.52, yEave - 0.11, rz),
      boxGeo(rLen, 0.13, 0.11, -(hw + overhang * 0.52), yEave - 0.11, rz),
    );
  }
  wood.push(placeGeo(mergeGeometries(wParts, false), x, y, z, rotY));
}

/**
 * Emit a single-slope lean-to / pastas shed roof (meter-accurate UVs) sloping toward +Z
 * with upper wall-flashing cap and projecting timber rafter tails.
 */
function addShedRoof(roofs, wood, { w, d, dropH = 0.72, x, y, z, rotY = 0, overhang = 0.36,
  walls=null, wallRun=w }) {
  const hw = w * 0.5 + 0.16;
  const hd = d * 0.5;
  const zBack = -hd;
  const zFront = hd + overhang;
  const yBack = dropH;
  const yFront = -overhang * (dropH / Math.max(d, 0.5));
  const thick = 0.13;
  const slopeLen = Math.hypot(zFront - zBack, yBack - yFront);
  const fullW = hw * 2;
  if(walls){
    // A closed wing needs a raised plate on its high side. Preserve
    // the existing wall charts below the eaves, just as for a gable.
    const a=wallRun*.5,h=yBack+.015;
    const closure=mergeGeometries([
      quadGeo([-a,0,zBack],[-a,h,zBack],[a,h,zBack],[a,0,zBack],
        [0,0],[0,h],[wallRun,h],[wallRun,0]),
      triGeo([-a,0,zBack],[-a,0,hd],[-a,h,zBack],[0,0],[d,0],[0,h]),
      triGeo([a,0,zBack],[a,h,zBack],[a,0,hd],[0,0],[0,h],[d,0]),
    ]);
    walls.push(placeGeo(closure,x,y,z,rotY));
  }

  const rParts = [
    quadGeo(
      [-hw, yFront + thick, zFront], [hw, yFront + thick, zFront], [hw, yBack + thick, zBack], [-hw, yBack + thick, zBack],
      [0, 0], [fullW, 0], [fullW, slopeLen], [0, slopeLen],
    ),
    // Solid underside soffit plane so shed roofs & awnings NEVER turn invisible when seen from below!
    quadGeo(
      [hw, yFront, zFront], [-hw, yFront, zFront], [-hw, yBack, zBack], [hw, yBack, zBack],
      [0, 0], [fullW, 0], [fullW, slopeLen], [0, slopeLen],
    ),
    quadGeo(
      [-hw, yFront, zFront], [hw, yFront, zFront], [hw, yFront + thick, zFront], [-hw, yFront + thick, zFront],
      [0, 0], [fullW, 0], [fullW, 0.13], [0, 0.13],
    ),
    // Upper terracotta coping cap + front eave drip lip
    quadGeo([-hw,yBack,zBack],[-hw,yFront,zFront],[-hw,yFront+thick,zFront],[-hw,yBack+thick,zBack],
      [0,0],[slopeLen,0],[slopeLen,thick],[0,thick]),
    quadGeo([hw,yFront,zFront],[hw,yBack,zBack],[hw,yBack+thick,zBack],[hw,yFront+thick,zFront],
      [0,0],[slopeLen,0],[slopeLen,thick],[0,thick]),
    quadGeo([-hw,yBack,zBack],[-hw,yBack+thick,zBack],[hw,yBack+thick,zBack],[hw,yBack,zBack],
      [0,0],[0,thick],[fullW,thick],[fullW,0]),
    boxGeo(fullW + 0.06, 0.14, 0.24, 0, yBack + thick + 0.05, zBack + 0.08),
    boxGeo(fullW + 0.04, 0.08, 0.15, 0, yFront + thick + 0.03, zFront - 0.04),
  ];
  roofs.push(placeGeo(mergeGeometries(rParts, false), x, y, z, rotY));

  const wParts = [
    boxGeo(fullW - 0.06, 0.12, 0.13, 0, yFront - 0.05, zFront - 0.12),
  ];
  for (const rx of [-hw * 0.78, -hw * 0.26, hw * 0.26, hw * 0.78]) {
    wParts.push(beamBetween([rx,yBack-.05,zBack],[rx,yFront-.05,zFront],.11,.11));
  }
  wood.push(placeGeo(mergeGeometries(wParts, false), x, y, z, rotY));
}

/**
 * Add an overhanging wooden second-story balcony + properly wall-anchored angled timber corbel brackets
 * + open Classical slatted timber balustrade + optional pergola (ZERO solid billboard slabs or poking sticks!).
 */
function addWoodenBalcony(wood, cloths, { w = 3.2, d = 1.12, x = 0, y = 3.8, z = 0, dirZ = 1, pergola = false }) {
  const s = dirZ;
  const zMid = z + s * (d * 0.5);
  const zEdge = z + s * d;
  // Planked timber deck + 2 wall-anchored diagonal corbel struts sloping UP from wall to balcony underside!
  wood.push(boxGeo(w, 0.16, d, x, y, zMid));
  for (const bx of [-w * 0.36, w * 0.36]) {
    wood.push(beamBetween([x + bx, y - 0.82, z], [x + bx, y - 0.06, z + s * (d - 0.14)], 0.13, 0.13));
  }
  // The narrow door of the upper room, through which one steps out: frame,
  // sill, three boards and the two battens that hold them.
  const doorW = 0.76, doorH = 1.74, foot = y + 0.08, face = z + s * 0.035;
  for (const sx of [-1, 1]) wood.push(boxGeo(0.10, doorH + 0.05, 0.15, x + sx * (doorW + 0.10) * 0.5, foot + (doorH + 0.05) * 0.5, face));
  wood.push(boxGeo(doorW + 0.34, 0.13, 0.17, x, foot + doorH + 0.115, face), boxGeo(doorW, 0.06, 0.13, x, foot + 0.03, face));
  for (const k of [-1, 0, 1]) wood.push(boxGeo(doorW / 3 - 0.012, doorH - 0.05, 0.06, x + k * doorW / 3, foot + doorH * 0.5 + 0.03, z + s * 0.018));
  for (const h of [0.24, 0.78]) wood.push(boxGeo(doorW - 0.05, 0.09, 0.035, x, foot + doorH * h, z + s * 0.062));
  // Open Classical wooden balustrade (top handrail, mid rail & 3 posts — lean geometry, light passes cleanly through!)
  const railH = 0.94;
  wood.push(boxGeo(w + 0.06, 0.10, 0.11, x, y + railH, zEdge - s * 0.06));
  wood.push(boxGeo(w, 0.08, 0.08, x, y + railH * 0.48, zEdge - s * 0.06));
  for (const px of [-w * 0.48, 0, w * 0.48]) {
    wood.push(boxGeo(0.09, railH, 0.09, x + px, y + railH * 0.5, zEdge - s * 0.06));
  }
  // Side return handrails tying balcony cleanly back into the masonry wall
  for (const sx of [-1, 1]) {
    wood.push(boxGeo(0.09, 0.10, d, x + sx * (w * 0.48), y + railH, zMid));
  }
  if (pergola) {
    const pH = 2.28;
    for (const sx of [-1, 1]) {
      wood.push(boxGeo(0.12, pH, 0.12, x + sx * (w * 0.46), y + pH * 0.5, zEdge - s * 0.06));
    }
    wood.push(boxGeo(w + 0.24, 0.12, 0.12, x, y + pH, zEdge - s * 0.06));
    for (const rx of [-w * 0.46, 0, w * 0.46]) {
      wood.push(boxGeo(0.08, 0.09, d + 0.20, x + rx, y + pH + 0.08, zMid));
    }
    if (cloths) {
      cloths.push(drapedClothGeo(w*.92,d+.12,.066,x,y+pH+.123,zMid,s<0?Math.PI:0,0,2));
    }
  }
}

// Bed the low edge into the actual roof plane. Even two opposite
// flues on the same hip have different bearing elevations.
function addClayChimneyPot(roofs,x,z,deck){
  let y=deck;
  if(y===undefined){
    const support=pitchedHeight(roofs.flatMap(pitchedBays));
    y=Infinity;
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      y=Math.min(y,support(x+.23*Math.sin(angle),z+.23*Math.cos(angle)));
    }
    if(!Number.isFinite(y))return;
  }
  y-=.038;
  if (!fantasy) {
    // A thickened foot and a turned-over rim frame an open throat.
    // The profile is conjectural. Keep the lower edge inside the pitch.
    const profile = [[.23,0],[.224,.08],[.164,.46],[.18,.48],[.18,.51],
      [.132,.51],[.132,.46],[.19,0],[.23,0]];
    const vent = new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),12);
    roofs.push(ensureNonIndexed(vent.translate(x,y,z)));
    return;
  }
  const flue = new THREE.CylinderGeometry(0.16, 0.23, 0.80, 8, 1, true);
  flue.translate(x, y + 0.40, z);
  roofs.push(ensureNonIndexed(flue));
  const cap = new THREE.CylinderGeometry(0.06, 0.31, 0.18, 8);
  cap.translate(x, y + 0.884, z);
  roofs.push(ensureNonIndexed(cap));
}

// Turned and painted ware on the shop counters and in the water court, by
// archetype: kind, place in the template, size. It is drawn with the pots at the
// doorsteps; a jar in the roof's own mesh took the drawing of the tiles.
const COUNTER_JARS={
  2:[['hydria',.686,1.22,5.80,1.12],['pitcher',2.770,1.22,5.79,1.15]],
  11:[['hydria',-1.85,1.64,-.55,1.10],['hydria',.65,.695,.76,1.16],['hydria',-2.35,.695,2.15,1.22]],
  13:[['hydria',.776,1.22,5.14,1.15]],
};
export function counterJars(placements){
  const out=[];
  for(const [idx,jars] of Object.entries(COUNTER_JARS))for(const p of placements[idx]??[]){
    const c=Math.cos(p.rotY),s=Math.sin(p.rotY),sx=p.scaleX??1,sy=p.scaleY??1,sz=p.scaleZ??1;
    jars.forEach(([kind,u,y,v,scale],i)=>{
      const h=random01(p.x*7.13+p.z*3.31+i*11.7),x=u*sx,z=v*sz;
      out.push({kind:h<.3&&+idx!==11?(kind==='hydria'?'pitcher':'hydria'):kind,x:p.x+x*c+z*s,y:p.y+y*sy,z:p.z-x*s+z*c,
        rotY:p.rotY+(h*17%1-.5)*2.4,scale:scale*(.9+.2*(h*5%1)),tint:.84+.24*(h*9%1)});
    });
  }
  return out;
}
const random01=n=>{const v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v)};

// A continuous turned shoulder joins the collar and belly. Return the
// lip into the dark bowl so the base is concealed from the upper street.
function addClayVessel(roofs,x,y,z,scale=1,planter=false){
  const section=planter
    ? [[.135,0],[.207,.57],[.237,.715],[.194,.75],[0,.605]]
    : [[.12,0],[.22,.389],[.192,.544],[.102,.68],[.149,.786],[.104,.823],[0,.657]];
  const profile=section.map(([r,h])=>new THREE.Vector2(r*scale,h*scale));
  const body=new THREE.LatheGeometry(profile,planter?7:8);
  // Only the first triangle of the final quad has area at the pole.
  const band=(profile.length-1)*6;
  body.setIndex(Array.from(body.index.array).filter((_,i)=>i%band<band-3));
  roofs.push(ensureNonIndexed(body.translate(x,y,z)));
}

function addHangingLaundryLine(wood,cloths,anchors){
  const {rope,linen}=hangingLinen(anchors);
  wood.push(rope);
  cloths.push(linen);
}

/** Add a rooftop terracotta vine pergola with timber frame, terracotta planter pots & vine canopy foliage. */
function addRooftopVinePergola(wood, roofs, vines, { w = 4.2, d = 2.8, x = 0, y = 4.2, z = 0, pH = 2.15 }) {
  const hw = w * 0.5, hd = d * 0.5;
  if(wood)for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      wood.push(boxGeo(0.11, pH, 0.11, x + sx * (hw - 0.12), y + pH * 0.5, z + sz * (hd - 0.12)));
    }
    wood.push(boxGeo(0.11, 0.11, d + 0.28, x + sx * (hw - 0.12), y + pH, z));
  }
  if(wood)for (const rz of [-hd * 0.65, 0, hd * 0.65]) {
    wood.push(boxGeo(w + 0.30, 0.09, 0.09, x, y + pH + 0.08, z + rz));
  }
  // Terracotta planter pots at pergola corners
  addClayVessel(roofs,x-hw+.35,y,z+hd-.35,.92,true);
  addClayVessel(roofs,x+hw-.35,y,z+hd-.35,.85,true);
  if(vines)vines.push(arborVine(w,d,x,y,z,pH));
}

/** Subtract sorted or unsorted [lo, hi] cutout intervals from [spanMin, spanMax]. */
function subtractIntervals(spanMin, spanMax, cuts) {
  if (!cuts.length) return [[spanMin, spanMax]];
  const sorted = cuts
    .map(([a, b]) => [Math.max(spanMin, a), Math.min(spanMax, b)])
    .filter(([a, b]) => b > a)
    .sort((u, v) => u[0] - v[0]);
  const out = [];
  let cursor = spanMin;
  for (const [lo, hi] of sorted) {
    if (lo > cursor + 0.06) out.push([cursor, lo]);
    if (hi > cursor) cursor = hi;
  }
  if (spanMax > cursor + 0.06) out.push([cursor, spanMax]);
  return out;
}

// Mark the actual perimeter socles before merging. The renderer can then
// distinguish mudbrick supports from counters, thresholds, public shrines,
// retaining walls and stairs at both LODs, without a shape heuristic.
function mergeSocles(parts) {
  const result = mergeGeometries(parts, false);
  let first = 0;
  const courses = [];
  for (const piece of parts) {
    for (const index of piece.userData.houseCourses ?? []) courses.push(index + first);
    first += piece.attributes.position.count;
  }
  result.userData.houseCourses = courses;
  return result;
}

// Young, Hesperia 20 (1951), pp. 196–197, 207–208. The low, level
// stone foundation supports unbaked brick. A projecting dressed crown
// is reserved for civic structures and the alternate skyline.
function addCutoutBasePlinth(socles, W, L, yFloor, doorOpenings = [], opts = {}) {
  const centerZ = opts.centerZ ?? 0;
  const domestic = !opts.civic && !fantasy;
  const dadoH = opts.dadoH ?? (domestic ? .30 : .34);
  const copingH = opts.copingH ?? 0.08;
  const dadoOut = opts.dadoOut ?? 0.14;
  const copingOut = opts.copingOut ?? 0.22;
  const bandIn = opts.bandIn ?? (domestic ? wallBed - dadoOut : .10);
  const defaultMargin = opts.margin ?? 0.16;
  const yBase = opts.yBase ?? (yFloor - 0.02);

  // 1. Deep buried fieldstone foundation box (strictly below yFloor - 0.02 -> NEVER blocks any doorway!)
  if (!opts.skipFoundation) {
    const foundH = opts.foundH ?? 7.40;
    const yFoundTop = yFloor - 0.02;
    socles.push(boxGeo(W + dadoOut * 2, foundH, L + dadoOut * 2, 0, yFoundTop - foundH * 0.5, centerZ));
  }

  // The base breaks at each entrance, leaving the threshold clear.
  const dadoThick = dadoOut + bandIn;
  const copingThick = copingOut + bandIn;
  const dadoTotalH = (yFloor + dadoH) - yBase;
  const yDadoC = yBase + dadoTotalH * 0.5;
  const yCopingC = yFloor + dadoH + copingH * 0.5;

  const faces = [
    { name: '+Z', axis: 'x', sign: 1, facePos: centerZ + L * 0.5, spanMin: -W * 0.5 - dadoOut, spanMax: W * 0.5 + dadoOut, capMin: -W * 0.5 - copingOut, capMax: W * 0.5 + copingOut },
    { name: '-Z', axis: 'x', sign: -1, facePos: centerZ - L * 0.5, spanMin: -W * 0.5 - dadoOut, spanMax: W * 0.5 + dadoOut, capMin: -W * 0.5 - copingOut, capMax: W * 0.5 + copingOut },
    { name: '+X', axis: 'z', sign: 1, facePos: W * 0.5, spanMin: centerZ - L * 0.5, spanMax: centerZ + L * 0.5, capMin: centerZ - L * 0.5, capMax: centerZ + L * 0.5 },
    { name: '-X', axis: 'z', sign: -1, facePos: -W * 0.5, spanMin: centerZ - L * 0.5, spanMax: centerZ + L * 0.5, capMin: centerZ - L * 0.5, capMax: centerZ + L * 0.5 },
  ];

  for (const f of faces) {
    const fDoors = doorOpenings.filter((d) => d.face === f.name);
    const cuts = fDoors.map((d) => {
      const m = d.margin ?? defaultMargin;
      return [d.pos - d.width * 0.5 - m, d.pos + d.width * 0.5 + m];
    });
    // Side runs butt against the through-stones on the front and rear.
    const inset = domestic && f.axis === 'z' ? bandIn : 0;
    const dadoSegs = subtractIntervals(f.spanMin + inset, f.spanMax - inset, cuts);
    const copingSegs = domestic ? [] : subtractIntervals(f.capMin, f.capMax, cuts);
    const dadoDepthPos = f.facePos + f.sign * (dadoOut - dadoThick * 0.5);
    const copingDepthPos = f.facePos + f.sign * (copingOut - copingThick * 0.5);

    for (const [a, b] of dadoSegs) {
      const segLen = b - a;
      const segMid = (a + b) * 0.5;
      if (f.axis === 'x') {
        socles.push(boxGeo(segLen, dadoTotalH, dadoThick, segMid, yDadoC, dadoDepthPos));
      } else {
        socles.push(boxGeo(dadoThick, dadoTotalH, segLen, dadoDepthPos, yDadoC, segMid));
      }
      if (domestic) socles.at(-1).userData.houseCourses = [0];
    }
    for (const [a, b] of copingSegs) {
      const segLen = b - a;
      const segMid = (a + b) * 0.5;
      if (f.axis === 'x') {
        socles.push(boxGeo(segLen, copingH, copingThick, segMid, yCopingC, copingDepthPos));
      } else {
        socles.push(boxGeo(copingThick, copingH, segLen, copingDepthPos, yCopingC, segMid));
      }
    }

    // Framed doors supply their own threshold. Only unframed openings
    // and stand-alone gates need the plinth to carry a sill.
    for (const d of fDoors) {
      if (!d.sillDepth) continue;
      const sillW = d.width + .34;
      const sillPos = f.facePos + f.sign * (.20 - d.sillDepth * .5);
      socles.push(f.axis === 'x'
        ? boxGeo(sillW, .11, d.sillDepth, d.pos, yFloor - .05, sillPos)
        : boxGeo(d.sillDepth, .11, sillW, sillPos, yFloor - .05, d.pos));
    }
  }
}

/** Wide timber doorway. The alternate skyline retains the stone pediment. */
function addPedimentedDoorway(socles, wood, recesses, x, yFloor, zFace, dirZ = 1, w = 1.78, h = 2.68) {
  const s = dirZ;
  recesses.push(faceQuadZ(x, yFloor + h * 0.5, zFace + s * 0.02, w, h, s));
  wood.push(boxGeo(w - 0.24, h - 0.12, 0.09, x, yFloor + h * 0.5, zFace + s * 0.06));
  // Classical bronze-studded timber cross-rails & center stile on grand double-leaf villa door
  wood.push(
    boxGeo(w - 0.28, 0.10, 0.05, x, yFloor + h * 0.28, zFace + s * 0.11),
    boxGeo(w - 0.28, 0.10, 0.05, x, yFloor + h * 0.72, zFace + s * 0.11),
    boxGeo(0.08, h - 0.16, 0.05, x, yFloor + h * 0.5, zFace + s * 0.11),
  );
  if (!fantasy) {
    // A pair of substantial posts on the surviving class of hard-stone
    // threshold. The superstructure is a hypothesis, even for a rich home.
    socles.push(boxGeo(w + .82, .14, .44, x, yFloor - .065, zFace + s*.18));
    for (const side of [-1,1])
      wood.push(boxGeo(.20, h-.005, .28, x + side*(w*.5 + .066), yFloor + (h+.005)*.5, zFace + s*.10));
    wood.push(boxGeo(w + .54, .24, .34, x, yFloor + h + .12, zFace + s*.14));
    return;
  }
  // Decorative stone surround for the alternate skyline.
  socles.push(boxGeo(0.28, h + 0.12, 0.34, x - w * 0.5 - 0.12, yFloor + h * 0.5, zFace + s * 0.14));
  socles.push(boxGeo(0.28, h + 0.12, 0.34, x + w * 0.5 + 0.12, yFloor + h * 0.5, zFace + s * 0.14));
  socles.push(boxGeo(w + 0.82, 0.14, 0.44, x, yFloor - 0.065, zFace + s * 0.18));
  // Molded architrave & cornice
  const yTop = yFloor + h + 0.18;
  socles.push(boxGeo(w + 0.78, 0.30, 0.38, x, yTop, zFace + s * 0.16));
  // Triangular stone pediment cap
  const pw = w * 0.5 + 0.44, ph = 0.56, pd = 0.22, py = yTop + 0.15;
  const pParts = [
    triGeo([-pw, py, pd], [pw, py, pd], [0, py + ph, pd], [0, 0], [1, 0], [0.5, 1]),
    triGeo([pw, py, -pd], [-pw, py, -pd], [0, py + ph, -pd], [0, 0], [1, 0], [0.5, 1]),
    quadGeo([-pw, py, -pd], [-pw, py, pd], [0, py + ph, pd], [0, py + ph, -pd], [0, 0], [1, 0], [1, 1], [0, 1]),
    quadGeo([pw, py, pd], [pw, py, -pd], [0, py + ph, -pd], [0, py + ph, pd], [0, 0], [1, 0], [1, 1], [0, 1]),
  ];
  socles.push(placeGeo(mergeGeometries(pParts, false), x, 0, zFace + s * 0.18, s > 0 ? 0 : Math.PI));
}

/** Add a projecting pitched terracotta tiled doorway/shop awning on wall-anchored angled timber struts. */
// The struts stand in the wall beside the doors, never before a leaf:
// `struts` says where, from the middle of the awning.
function addTerracottaAwning(roofs, wood, { w = 2.4, d = 1.15, x = 0, y = 3.25, z = 0, dirZ = 1, struts = [-w * 0.40, w * 0.40] }) {
  const s = dirZ;
  addShedRoof(roofs, wood, {
    w, d, dropH: 0.42,
    x, y, z: z + s * (d * 0.5),
    rotY: s > 0 ? 0 : Math.PI,
    overhang: 0.18,
  });
  // A transverse bearer joins the struts to all four pitched rafters.
  wood.push(boxGeo(w+.13,.12,.11,x,y+.042/d-.139,z+s*(d-.10)));
  for (const u of struts) {
    wood.push(beamBetween([x + u, y - 0.78, z], [x + u, y - 0.08, z + s * (d - 0.10)], 0.10, 0.10));
  }
}

/**
 * Gently sagging catenary linen shade cloth stretched over an open courtyard or shopfront.
 */
function drapedClothGeo(w,d,sag,x,y,z,rotY=0,slopeZ=0,bays=1,drop=.22){
  return placeGeo(linenShade(w,d,sag,slopeZ,bays,drop),x,y,z,rotY);
}

// Socket a pair of timbers into opposing walls or onto the corner
// posts. The hanging hem falls just in front of the lower timber.
function courtyardShade(wood,cloths,{x,y,z,w,d,sag=.18,slope=.08,span=w+.22,dir=1}){
  for(const end of [-1,1]){
    wood.push(boxGeo(span,.11,.115,x,y-.05-end*slope/2,z+dir*end*(d*.5-.052)));
  }
  cloths.push(drapedClothGeo(w,d,sag,x,y,z,dir>0?0:Math.PI,slope));
}

/** Emit a single outward-facing Z-aligned quad (2 triangles instead of a 12-tri box!). */
function faceQuadZ(x, y, z, w, h, dirZ) {
  const hw = w * 0.5, hh = h * 0.5;
  if (dirZ > 0) {
    return quadGeo([x - hw, y - hh, z], [x + hw, y - hh, z], [x + hw, y + hh, z], [x - hw, y + hh, z], [0, 0], [1, 0], [1, 1], [0, 1]);
  }
  return quadGeo([x + hw, y - hh, z], [x - hw, y - hh, z], [x - hw, y + hh, z], [x + hw, y + hh, z], [0, 0], [1, 0], [1, 1], [0, 1]);
}

/** Emit a single outward-facing X-aligned quad (2 triangles instead of a 12-tri box!). */
function faceQuadX(x, y, z, w, h, dirX) {
  const hw = w * 0.5, hh = h * 0.5;
  if (dirX > 0) {
    return quadGeo([x, y - hh, z + hw], [x, y - hh, z - hw], [x, y + hh, z - hw], [x, y + hh, z + hw], [0, 0], [1, 0], [1, 1], [0, 1]);
  }
  return quadGeo([x, y - hh, z - hw], [x, y - hh, z + hw], [x, y + hh, z + hw], [x, y + hh, z - hw], [0, 0], [1, 0], [1, 1], [0, 1]);
}

/** Recessed double-leaf timber door and a single sill under both jambs. */
function addRecessedDoor(socles, wood, recesses, x, yFloor, zFace, dirZ = 1, w = 1.48, h = 2.38, open = false) {
  const s = dirZ;
  if (open) openLeaves(wood,boxGeo,x,zFace,s,w,h);
  else {
    // Deep recessed shadow backing + planked timber door leaf with crisp horizontal battens & center stile
    recesses.push(faceQuadZ(x, yFloor + h * 0.5, zFace + s * 0.025, w, h, s));
    wood.push(faceQuadZ(x, yFloor + h * 0.5, zFace + s * 0.075, w - 0.18, h - 0.10, s));
    wood.push(
      boxGeo(w - 0.22, 0.08, 0.04, x, yFloor + h * 0.26, zFace + s * 0.095),
      boxGeo(w - 0.22, 0.08, 0.04, x, yFloor + h * 0.72, zFace + s * 0.095),
      boxGeo(0.06, h - 0.14, 0.04, x, yFloor + h * 0.5, zFace + s * 0.095),
    );
  }
  // One stone extends from 14 cm inside the wall to the original
  // stair edge 36 cm outside it. The post feet meet its finished top.
  const seat = yFloor + .005, head = yFloor + h + .02;
  socles.push(boxGeo(w + .48, .14, .50, x, seat - .07, zFace + s*.11));
  wood.push(
    boxGeo(.11, head - seat, .16, x - w * .5 - .02, (seat + head) * .5, zFace + s*.08),
    boxGeo(.11, head - seat, .16, x + w * .5 + .02, (seat + head) * .5, zFace + s*.08),
    boxGeo(w + 0.44, 0.18, 0.24, x, yFloor + h + 0.06, zFace + s * 0.11),
  );
  if (!fantasy) return;
  socles.push(
    boxGeo(0.15, h + 0.12, 0.22, x - w * 0.5 - 0.11, yFloor + h * 0.5, zFace + s * 0.10),
    boxGeo(0.15, h + 0.12, 0.22, x + w * 0.5 + 0.11, yFloor + h * 0.5, zFace + s * 0.10),
    boxGeo(w + 0.64, 0.26, 0.34, x, yFloor + h + 0.24, zFace + s * 0.14),
  );
}

// One local frame for all four faces. Each shutter turns about its jamb,
// leaving a narrow shadow gap at the hinge. No modern cross-shaped glazing.
function addHouseWindow(socles, wood, recesses, x, y, z, yaw, w, h, open, service = false) {
  // Inward-facing courts provided the main light. Keep working hatches
  // and high, wide service windows, but pull other openings up and in.
  // Dimensions are design estimates, not surveyed window sizes.
  if (!fantasy && !service && w <= 1.07) {
    const lower = y - h*.5 < 3;
    const height = Math.max(.54, h*(lower ? .63 : .80));
    y += .50*(h - height);
    h = height;
    w = Math.max(.68, w*(lower ? .74 : .81));
  }
  const place = g => placeGeo(g, x, y, z, yaw);
  const opening = place(faceQuadZ(0, 0, .019, w, h, 1));
  // Mark window UVs above 1. Doors and unlit recesses stay in [0,1].
  const uv = opening.attributes.uv;
  for (let k=0; k<uv.count; k++) uv.setX(k, uv.getX(k) + 2);
  recesses.push(opening);
  const frames = fantasy ? socles : wood;
  frames.push(
    place(boxGeo(w + .32, .125, .292, 0, h * .5 + .0545, .116)),
    place(boxGeo(w + .24, .095, .349, 0, -h * .5 - .0405, .131)),
  );
  const angles = shutterAngles(x,y,z,yaw,w,h);
  for (const side of [-1, 1]) {
    const angle = open ? angles[side===-1?0:1] : Math.PI;
    const width = w * .5 - .012;
    const hinge = side * (w * .5 - .004);
    wood.push(place(boxGeo(.082, h + .025, .166, side * (w * .5 + .012), 0, .065)));
    const panel = boxGeo(width, h - .035, leafThickness, side * width * .5, 0, 0);
    panel.rotateY(-side * angle);
    panel.translate(hinge, 0, .17);
    wood.push(place(panel));
  }
}
function addShutteredWindow(socles, wood, recesses, x, yCenter, zFace, dirZ = 1, w = .96, h = 1.08, open = true) {
  addHouseWindow(socles, wood, recesses, x, yCenter, zFace, dirZ === 1 ? 0 : Math.PI, w, h, open);
}
function addSideWindow(socles, wood, recesses, xFace, yCenter, z, dirX = 1, w = .9, h = 1.02) {
  addHouseWindow(socles, wood, recesses, xFace, yCenter, z, dirX * Math.PI / 2, w, h, true);
}

/**
 * Build a multi-part Classical Athenian Courtyard House (Oikia) archetype with:
 *   - low stone foundation on a retaining base with timber surrounds
 *   - four plastered mudbrick wings + gable tympana around a genuine unroofed central courtyard
 *   - overhanging corrugated terracotta tiled roofs with ridge caps & timber rafter tails
 *   - recessed dark doors & shuttered windows on street and courtyard facades
 *   - draped cream/ochre linen shade cloths stretched across courtyards & artisan shopfronts
 */
function buildOikiaArchetype({
  W, L, hFront, hBack, hSide, wingDepth = 3.2,
  shopAwning = false, peristyle = false, shadeStyle = 'corner',
  hipBack = false, hipFront = false,
  roofPitch = 0.30, ridgeAlongZ = false,
  balcony = false, balconyPergola = false, streetBalcony = false,
  terraceFront = false, openSideWing = false,
  terracottaAwning = false, chimney = true,
  laundryLine = false, vinePergola = false,
  skipFrontDoor = false, extraCutouts = [], highDado = false, partySide = 0, rearPassage = false,
}) {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];
  const recesses = [];
  const cloths = [];
  const vines = [];

  // Reserve the stone base of the villa up to 2.72 m. On the shorter
  // two-storey houses keep projecting lintels below the floor beams.
  const lowerBay = highDado ? 3.41 : 2.39;
  const lowerHeight = highDado ? .83 : .93;

  // No light openings or projecting shutters inside a shared wall.
  const flank = (side,y,z,w,h) => {
    if (side !== partySide) addSideWindow(socles,wood,recesses,side*W*.5,y,z,side,w,h);
  };

  // Keep the court open. No upper threshold or supported landing
  // fixes the position of a stair in these repeated plans.
  const dF = wingDepth;
  const dB = wingDepth + (peristyle ? 1.1 : 0.45);
  const dS = Math.min(wingDepth * 0.82, W * 0.28);
  const midL = Math.max(2.2, L - dF - dB);
  const courtW = Math.max(2.6, W - 2 * dS);
  const courtZCenter = (dB - dF) * 0.5;
  const courtBackZ = -L * 0.5 + dB;
  const courtFrontZ = L * 0.5 - dF;

  // Deep fieldstone foundation (top strictly at yFloor - 0.02 = 0.70) + dressed stone water-table dado & coping
  // CLEANLY CUT OUT at every front (+Z), back (-Z), and side (+X) doorway opening!
  const doorCutouts = [
    ...(skipFrontDoor ? [] : [{ face: '+Z', pos: -W * 0.20, width: 1.52 }]),
    { face: '-Z', pos: -W * 0.22, width: 1.40 },
    ...(openSideWing ? [{ face: '+X', pos: courtZCenter, width: 1.25, sillDepth: .34 }] : []),
    ...extraCutouts,
  ];
  addCutoutBasePlinth(socles, W, L, 0.72, doorCutouts);

  // Back wing and optional upper floor facing the court
  const backZ = -L * 0.5 + dB * 0.5;
  if (rearPassage) fitRearWing(walls,socles,wood,boxGeo);
  else walls.push(boxGeo(W, hBack, dB, 0, 0.6 + hBack * 0.5, backZ));
  if (fantasy) socles.push(boxGeo(W + 0.24, 0.17, dB + 0.24, 0, 0.6 + hBack - 0.10, backZ));
  if (hipBack) {
    addDetailedHipRoof(roofs, wood, {
      w: ridgeAlongZ ? W : dB, len: ridgeAlongZ ? dB : W, ridgeH: Math.min(2.15, dB * (roofPitch + 0.04)),
      x: 0, y: 0.6 + hBack, z: backZ, rotY: ridgeAlongZ ? 0 : Math.PI / 2, overhang: 0.44,
    });
  } else {
    addDetailedGableRoof(walls, roofs, wood, {
      w: ridgeAlongZ ? W : dB, len: ridgeAlongZ ? dB : W, ridgeH: Math.min(2.05, dB * roofPitch),
      x: 0, y: 0.6 + hBack, z: backZ, rotY: ridgeAlongZ ? 0 : Math.PI / 2, overhang: 0.44,
    });
  }

  // Front street wing (+Z: doorway, shopfront, vestibule or flat sun-terrace) + projecting stone cornice band
  const frontZ = L * 0.5 - dF * 0.5;
  walls.push(boxGeo(W, hFront, dF, 0, 0.6 + hFront * 0.5, frontZ));
  if (!terraceFront) {
    if (fantasy) socles.push(boxGeo(W + 0.24, 0.16, dF + 0.24, 0, 0.6 + hFront - 0.10, frontZ));
  }
  if (terraceFront) {
    // Flat terrace with a sheltered earthen parapet and timber shade.
    const ty = 0.6 + hFront;
    const pH = 0.88;
    walls.push(boxGeo(W, pH, 0.28, 0, ty + pH * 0.5, L * 0.5 - 0.14));
    walls.push(boxGeo(0.28, pH, dF, -W * 0.5 + 0.14, ty + pH * 0.5, frontZ));
    walls.push(boxGeo(0.28, pH, dF, W * 0.5 - 0.14, ty + pH * 0.5, frontZ));
    const cap = fantasy ? socles : roofs;
    cap.push(boxGeo(W + 0.22, 0.14, 0.40, 0, ty + pH + 0.06, L * 0.5 - 0.14));
    cap.push(boxGeo(0.40, 0.14, dF + 0.16, -W * 0.5 + 0.14, ty + pH + 0.06, frontZ));
    cap.push(boxGeo(0.40, 0.14, dF + 0.16, W * 0.5 - 0.14, ty + pH + 0.06, frontZ));
    // Timber pergola framing the sun terrace with overhead shade slats
    const pergH = 2.35;
    for (const px of [-W * 0.38, 0, W * 0.38]) {
      wood.push(boxGeo(0.13, pergH, 0.13, px, ty + pergH * 0.5, frontZ + dF * 0.34));
      wood.push(boxGeo(0.13, pergH, 0.13, px, ty + pergH * 0.5, frontZ - dF * 0.34));
      wood.push(boxGeo(0.11, 0.11, dF + 0.34, px, ty + pergH + 0.08, frontZ));
    }
    for (const px of [-W * 0.19, W * 0.19]) {
      wood.push(boxGeo(0.08, 0.09, dF + 0.28, px, ty + pergH + 0.09, frontZ));
    }
    wood.push(boxGeo(W * 0.90, 0.12, 0.12, 0, ty + pergH, frontZ + dF * 0.34));
    wood.push(boxGeo(W * 0.90, 0.12, 0.12, 0, ty + pergH, frontZ - dF * 0.34));
    cloths.push(drapedClothGeo(W*.76,dF*.86,.058,0,ty+pergH+.133,frontZ,0,0,4));
  } else if (hipFront) {
    addDetailedHipRoof(roofs, wood, {
      w: dF, len: W, ridgeH: Math.min(1.42, dF * 0.30),
      x: 0, y: 0.6 + hFront, z: frontZ, rotY: Math.PI / 2, overhang: 0.38,
    });
  } else {
    addDetailedGableRoof(walls, roofs, wood, {
      w: dF, len: W, ridgeH: Math.min(1.35, dF * 0.28),
      x: 0, y: 0.6 + hFront, z: frontZ, rotY: Math.PI / 2, overhang: 0.38,
    });
  }

  // Left & right side wings enclosing courtyard (or L-shaped enclosed plastered courtyard wall on one side!)
  for (const side of [-1, 1]) {
    if (openSideWing && side === 1) {
      // Plastered courtyard enclosure with fired-clay coping and a timber gate
      const wx = W * 0.5 - 0.24;
      const wallH = 2.45;
      walls.push(boxGeo(0.46, wallH, midL + 0.2, wx, 0.6 + wallH * 0.5, courtZCenter));
      roofs.push(copingGeo(0.68, 0.20, midL + 0.32, wx, 0.6 + wallH + 0.10, courtZCenter));
      // Rhythmic dressed limestone wall pilasters (tucked cleanly beneath terracotta coping) + cutout side gate!
      if (fantasy) for (const pz of [-midL * 0.36, midL * 0.36]) {
        socles.push(boxGeo(0.56, wallH - 0.04, 0.42, wx, 0.6 + (wallH - 0.04) * 0.5, courtZCenter + pz));
      }
      // Recessed wooden courtyard garden door w/ stone lintel & flush sill on the courtyard wall (yFloor = 0.72)
      recesses.push(faceQuadX(wx + 0.24, 0.72 + 0.96, courtZCenter, 1.25, 1.92, 1));
      wood.push(boxGeo(0.08, 1.84, 1.15, wx + 0.26, 0.72 + 0.94, courtZCenter));
      (fantasy ? socles : wood).push(boxGeo(0.36, 0.22, 1.68, wx + 0.22, 0.72 + 2.02, courtZCenter));
    } else {
      const sx = side * (W * 0.5 - dS * 0.5);
      walls.push(boxGeo(dS, hSide, midL + 0.3, sx, 0.6 + hSide * 0.5, courtZCenter));
      // Shuttered window & stone dado trim on side wing exterior wall (eliminates blank ochre/cream side walls in crop_08!)
      flank(side, lowerBay, courtZCenter, .92, lowerHeight);
      // Use lean-to shed roof sloping into courtyard on one side for organic Mediterranean roofline variation
      if (!peristyle && side === -1 && hSide < 4.2) {
        addShedRoof(roofs, wood, {
          w: midL + 0.2, d: dS, dropH: Math.min(0.95, dS * 0.32),walls,wallRun:midL+.3,
          x: sx, y: 0.6 + hSide, z: courtZCenter, rotY: Math.PI / 2, overhang: 0.32,
        });
      } else {
        addDetailedGableRoof(walls, roofs, wood, {
          w: dS, len: midL + 0.2, ridgeH: Math.min(1.15, dS * 0.28),
          x: sx, y: 0.6 + hSide, z: courtZCenter, rotY: 0, overhang: 0.34,
        });
      }
    }
  }

  // A roof vent has Athenian parallels (Nevett ch. 1 p. 7). Keep
  // the fixed one at workshops instead of giving each house a chimney.
  if (chimney && (fantasy || shopAwning)) {
    addClayChimneyPot(roofs,-W*.28,backZ-dB*.12);
    if (peristyle) {
      addClayChimneyPot(roofs,W*.30,backZ+dB*.08);
    }
  }

  // Overhanging wooden second-story balcony overlooking courtyard (or street!)
  if (balcony && hBack > 5.0) {
    addWoodenBalcony(wood, cloths, {
      w: Math.min(courtW * 0.86, 4.8), d: 1.28,
      x: 0, y: 0.6 + hBack * 0.52, z: courtBackZ, dirZ: 1,
      pergola: balconyPergola,
    });
  }
  if (streetBalcony && hFront > 4.2) {
    addWoodenBalcony(wood, cloths, {
      w: Math.min(W * 0.42, 3.6), d: 1.05,
      x: 0, y: 0.6 + hFront * 0.52, z: L * 0.5, dirZ: 1,
      pergola: false,
    });
  }
  // Rear-street overhanging wooden balcony on tall 2-story back wings (strictly centered inside wall face!)
  if (hBack > 5.8 && !peristyle) {
    addWoodenBalcony(wood, cloths, {
      w: Math.min(W * 0.40, 3.4), d: 1.02,
      x: 0, y: 0.6 + hBack * 0.50, z: -L * 0.5, dirZ: -1,
      pergola: false,
    });
  }

  // Projecting pitched terracotta tiled doorway/shop awning
  if (terracottaAwning) {
    addTerracottaAwning(roofs, wood, {
      w: 2.55, d: 1.18, x: -W * 0.20, y: 3.35, z: L * 0.5, dirZ: 1,
    });
  }

  // Street facade (+Z): recessed timber street door + stone lintel + threshold + shuttered windows
  if (!skipFrontDoor) {
    addRecessedDoor(socles, wood, recesses, -W * 0.20, 0.72, L * 0.5, 1, 1.52, 2.38);
  }
  if (shopAwning) {
    // Refined Classical streetfront artisan shop window with carved limestone sill & wooden shutters (no clunky flat brown panel!)
    addShutteredWindow(socles, wood, recesses, W * 0.22, 2.48, L * 0.5, 1, 1.28, 1.12, true);
  } else {
    addShutteredWindow(socles, wood, recesses, W * 0.22, lowerBay, L * 0.5, 1, .96, lowerHeight, true);
  }
  if (hFront >= 5.25) {
    // Projecting horizontal timber floor-joist stringcourse separating 1st & 2nd stories
    wood.push(boxGeo(W + .26, .14, .20, 0, Math.max(3.56, .6 + hFront * .52), L * .5 + .06));
    addShutteredWindow(socles, wood, recesses, -W * 0.22, 0.6 + hFront - 1.25, L * 0.5, 1, 0.98, 1.06, true);
    addShutteredWindow(socles, wood, recesses, W * 0.22, 0.6 + hFront - 1.25, L * 0.5, 1, 0.98, 1.06, true);
  }

  // Back exterior facade (-Z) & side walls (±X): rich ground + upper articulation on ALL 4 facades (kills blank walls in 05/07/12!)
  const sills=rearPassage?[]:socles;
  addRecessedDoor(sills, wood, recesses, -W * 0.22, 0.72, -L * 0.5, -1, 1.40, 2.24, rearPassage);
  addShutteredWindow(socles, wood, recesses, W * 0.22, lowerBay, -L * 0.5, -1, .94, lowerHeight, true);
  flank(-1, lowerBay, backZ, .90, lowerHeight);
  // The display shelf at the workshop returns to a low serving hatch.
  if (shopAwning) addHouseWindow(socles,wood,recesses,W*.5,lowerBay,backZ,Math.PI/2,.90,lowerHeight,true,true);
  else flank(1, lowerBay, backZ, .90, lowerHeight);
  if (hBack >= 5.5) {
    addShutteredWindow(socles, wood, recesses, -W * 0.22, 0.6 + hBack - 1.45, -L * 0.5, -1, 0.98, 1.06, true);
    addShutteredWindow(socles, wood, recesses, W * 0.22, 0.6 + hBack - 1.45, -L * 0.5, -1, 0.98, 1.06, true);
    flank(1, 0.6 + hBack - 1.45, backZ, 0.92, 1.02);
    flank(-1, 0.6 + hBack - 1.45, backZ, 0.92, 1.02);
  }
  // Ground-level courtyard oikos doorway
  addRecessedDoor(sills, wood, recesses, 0, 0.72, courtBackZ, 1, 1.55, 2.35, rearPassage);

  // Timber floor line and optional corner pilasters on the fantasy skyline
  if (hBack >= 5.5) {
    wood.push(boxGeo(W + 0.28, 0.18, dB + 0.24, 0, 0.6 + hBack * 0.52, backZ));
    if (fantasy) for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        socles.push(boxGeo(0.36, hBack + 0.04, 0.36, sx * (W * 0.5 - 0.12), 0.6 + hBack * 0.5, backZ + sz * (dB * 0.5 - 0.12)));
      }
    }
  }
  // Additional lower side exterior shuttered windows along front wing on all larger/freestanding houses
  flank(1, lowerBay, frontZ, .90, lowerHeight);
  flank(-1, lowerBay, frontZ, .90, lowerHeight);

  // Street-front artisan workshop pitched terracotta tiled awning & carved stone counter (+Z — ZERO floating pink strips or clunky brown wall boxes!)
  if (shopAwning) {
    const awW = Math.min(W * 0.56, 4.2);
    const awX = W * 0.18;
    addTerracottaAwning(roofs, wood, { w: awW, d: 1.38, x: awX, y: 3.32, z: L * 0.5, dirZ: 1 });
    // Sleek low limestone shop display plinth flush with front water-table coping (yTop = 1.14m) + timber shelf
    socles.push(boxGeo(awW * 0.62, 0.44, 0.56, awX, 0.92, L * 0.5 + 0.34));
    wood.push(boxGeo(awW * 0.66, 0.08, 0.64, awX, 1.18, L * 0.5 + 0.34));
  }

  // Thompson, Hesperia 28 (1959), p. 99. A single support on one
  // side of the court. The timber and removable shade are conjectural.
  // The two bays open towards the court.
  if (peristyle && !fantasy) {
    const side = -courtW / 2, depth = highDado ? 1.54 : 2.08;
    const fall = .25, y = 3.67, outer = side + depth - .052;
    const beamTop = y - fall / 2 + .005, beamH = .225, stoneTop = .91;
    const postTop = beamTop - beamH;
    socles.push(boxGeo(.43, stoneTop-.68, .43, outer, (stoneTop+.68)/2, courtZCenter));
    wood.push(
      boxGeo(.195,postTop-stoneTop,.195,outer,(postTop+stoneTop)/2,courtZCenter),
      boxGeo(.172,beamH,midL+.30,outer,beamTop-beamH/2,courtZCenter),
      boxGeo(.155,.165,midL+.30,side+.052,y+fall/2-.0775,courtZCenter),
    );
    for (const z of [courtBackZ+.065,courtZCenter,courtFrontZ-.065]) {
      wood.push(beamBetween([side-.06,y+fall/2-.09,z],[outer,y-fall/2-.09,z],.125,.125));
    }
    for (const dir of [-1,1]) {
      cloths.push(drapedClothGeo(midL/2-.10,depth,.165,
        side+depth/2,y,courtZCenter+dir*midL/4,Math.PI/2,fall));
    }
  } else if (peristyle) {
    // The alternate skyline keeps the surrounding stone colonnade.
    const cx0 = courtW * 0.5 - 0.45;
    const czMin = courtBackZ + 0.55;
    const czMax = courtFrontZ - 0.55;
    const czMid = (czMin + czMax) * 0.5;
    for (const sx of [-cx0, 0, cx0]) {
      for (const sz of [czMin, czMax]) {
        const colCyl = new THREE.CylinderGeometry(0.17, 0.21, 3.25, 6, 1, true);
        colCyl.translate(sx, 2.28, sz);
        walls.push(ensureNonIndexed(colCyl));
        socles.push(boxGeo(0.48, 0.18, 0.48, sx, 0.69, sz));
        socles.push(boxGeo(0.50, 0.16, 0.50, sx, 3.96, sz));
      }
    }
    for (const sx of [-cx0, cx0]) {
      const colCyl = new THREE.CylinderGeometry(0.17, 0.21, 3.25, 6, 1, true);
      colCyl.translate(sx, 2.28, czMid);
      walls.push(ensureNonIndexed(colCyl));
      socles.push(boxGeo(0.48, 0.18, 0.48, sx, 0.69, czMid));
      socles.push(boxGeo(0.50, 0.16, 0.50, sx, 3.96, czMid));
    }
    // Timber pergola beams spanning courtyard
    wood.push(boxGeo(courtW, 0.16, 0.16, 0, 4.10, czMin));
    wood.push(boxGeo(courtW, 0.16, 0.16, 0, 4.10, czMax));
    for(const x of [-cx0,cx0])wood.push(boxGeo(.15,.16,czMax-czMin,x,4.1,czMid));
    // Keep the central opening and the rear balcony brackets clear.
    for(const dir of [-1,1]){
      const edge=dir>0?czMin+1.04:czMax-.19;
      const d=Math.abs(edge-czMid)-.39;
      courtyardShade(wood,cloths,{x:0,y:4.24,z:edge+dir*d/2,
        w:2*cx0-.18,span:2*cx0+.18,d,sag:.24,slope:.065,dir});
    }
  } else if (shadeStyle === 'courtyard') {
    // Draped linen courtyard shade sail stretched between side wings
    const d=midL*.56;
    courtyardShade(wood,cloths,{x:0,y:Math.min(hSide,hFront)+.25,
      z:courtZCenter+(balcony ? .40 : -.05),w:courtW*.92,span:courtW+.15,d,sag:.19});
  } else if (shadeStyle === 'corner') {
    // Modest partial courtyard linen awning over kitchen/work corner
    const w=courtW*.65,d=midL*.45,y=hSide+.12;
    const left=-courtW*.5+.042,x=left+w,z=courtBackZ+.12;
    courtyardShade(wood,cloths,{x:left+w/2,y,z:z+d/2,w,d,slope:.12});
    wood.push(beamBetween([x,y,courtBackZ-.07],[x,y-.11,z+d-.052],.11,.11));
    wood.push(boxGeo(.12,y-.74,.12,x,(y+.60)/2,z+d-.052));
  }

  if (laundryLine && hBack > 4.8) {
    addHangingLaundryLine(wood, cloths, {
      x0: -courtW * 0.42, z0: courtBackZ - .04,
      x1: courtW * 0.42, z1: courtFrontZ + .04,
      y: Math.min(hFront, hSide) - .43,
    });
  }
  if (vinePergola && terraceFront) {
    // Train the vines on the terrace's existing cedar frame.
    addRooftopVinePergola(null, roofs, vines, {
      w: W*.76+.24, d:dF*.68+.24, pH:2.35,
      x: 0, y: 0.6 + hFront, z: frontZ,
    });
  }

  const socle=mergeSocles(rearPassage?[...sills,...socles]:socles);
  if(rearPassage)socle.userData.walkableTriangles=sills.reduce((n,g)=>n+g.attributes.position.count/3,0);
  return {
    socle,
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: cloths.length ? mergeGeometries(cloths, false) : null,
    vine: vines.length ? mergeGeometries(vines, false) : null,
  };
}

/**
 * Photographic 2K Poly Haven PBR Corrugated Terracotta Roof Material (`clay_roof_tiles_03`).
 * Meter-accurate barrel-tile UVs (~0.55m pitch), per-tile hash hue/roughness breakup
 * (burnt terracotta, sienna, faded ochre, dark kiln-char, mossy valleys), deep barrel-trough AO,
 * and crisp corrugated normal relief so roofs NEVER look like flat smeared orange!
 */
function createTerracottaRoofMaterial() {
  const roofPbr = getNodePbrSet('clay_roof_tiles_03');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.80,
    metalness: 0.0,
  });
  mat.name = 'athens-corrugated-terracotta-pbr';
  declareFinish(mat,{kind:'roof'});

  const wp = positionWorld;
  const wn = normalWorld;
  const nW = normalWorldGeometry;
  // Crisp meter-accurate UV scaled to ~1.4m per 2K repeat for razor-sharp barrel-tile courses
  const tileUV = uv().mul(vec2(0.72, 0.72));

  const pbrDiff = texture(roofPbr.map, tileUV).rgb;
  const pbrArm = texture(roofPbr.armMap, tileUV).rgb; // R=AO, G=Roughness

  // Normalize & lift clay_roof_tiles_03 into a clean earthy neutral baked-clay base so per-instance
  // `roofPalette` terracotta hues read as authentic weathered Attic sienna & dusty rose-terracotta
  // (NEVER cardboard beige and NEVER bright pumpkin/tangerine-orange under golden-hour sun!)
  const rawLuma = pbrDiff.r.mul(0.30).add(pbrDiff.g.mul(0.59)).add(pbrDiff.b.mul(0.11));
  const normClay = mix(vec3(rawLuma.mul(1.00), rawLuma.mul(0.99), rawLuma.mul(0.98)), pbrDiff, float(0.06));
  const liftedPbr = mix(vec3(0.84, 0.82, 0.80), normClay.mul(float(1.86)), float(0.54));

  // Smooth multi-scale organic Voronoi patina & weather clouds + per-house roof hash so NO two roofs match!
  const vPatch = voronoiPatchNoise(vec2(wp.x, wp.z).mul(0.15), 0.88);
  const macroCloud = mx_noise_float(wp.mul(0.019)).mul(0.5).add(0.5);
  const macroWeather = mx_noise_float(wp.mul(0.12)).mul(0.5).add(0.5);

  // Smooth per-house variation using C1-continuous Voronoi patch + per-instance `roofPalette` color (ZERO hard mid-roof grid seams!)
  const houseHashA = vPatch.cellId;
  const houseHashB = vPatch.cellHash2;

  // Per-tile ±16% value & warm/cool kiln-firing jitter + per-house tile scale variation (wide Corinthian vs narrow Laconian!)
  const tilePitchX = mix(float(10.0), float(17.5), houseHashB);
  const tilePitchY = mix(float(1.45), float(2.35), houseHashA);
  const tileCell = floor(vec2(uv().x.mul(tilePitchX.mul(0.18)), uv().y.mul(tilePitchY)));
  const tileHashA = fract(sin(tileCell.x.mul(91.7).add(tileCell.y.mul(217.3)).add(houseHashA.mul(19.0))).mul(43758.5453));
  const tileHashB = fract(sin(tileCell.x.mul(173.1).add(tileCell.y.mul(63.9)).add(houseHashB.mul(23.0))).mul(43758.5453));
  const perTileVal = float(0.84).add(tileHashA.mul(0.32)); // ±16% individual hand-fired clay tile variation!
  const perTileHue = mix(vec3(1.10, 0.94, 0.86), vec3(0.90, 1.03, 1.10), tileHashB);

  // Distinct per-house clay geology & age (kiln-red vs golden Corinthian buff vs dusty rose vs dark weathered umber!)
  const warmClay = vec3(1.04, 0.96, 0.90);
  const roseClay = vec3(1.02, 0.90, 0.88);
  const ochreClay = vec3(1.08, 1.02, 0.86);
  const agedClay = vec3(0.74, 0.70, 0.66);
  let tileTint = mix(roseClay, warmClay, smoothstep(0.15, 0.85, vPatch.cellId));
  tileTint = mix(tileTint, ochreClay, smoothstep(0.32, 0.82, vPatch.cellHash2).mul(0.46));
  tileTint = mix(tileTint, agedClay, smoothstep(0.45, 0.88, macroWeather).mul(0.36));
  // Strong building-to-building value & hue individuality so neighboring roofs look genuinely distinct
  const houseVal = float(0.78).add(houseHashA.mul(0.42));
  const houseHue = mix(vec3(0.86, 0.92, 0.98), vec3(1.12, 0.97, 0.86), houseHashB);
  const macroTint = mix(vec3(0.88, 0.88, 0.88), vec3(1.08, 1.05, 1.02), smoothstep(0.20, 0.80, macroCloud));
  tileTint = tileTint.mul(macroTint).mul(houseVal).mul(houseHue).mul(perTileVal).mul(perTileHue);

  // Subtle sunlit Attic limestone-dust patina in weathered pockets
  const sunlitDust = vec3(0.90, 0.86, 0.78);
  const baseClayDiff = mix(liftedPbr, sunlitDust, clamp(smoothstep(0.42, 0.86, vPatch.cellHash2).mul(0.24), 0.0, 0.30));

  // Per-house variable corrugated barrel-tile rib/valley shading + horizontal course steps (Corinthian vs Laconian pitch!)
  const barrelPhase = uv().x.mul(tilePitchX);
  const barrelWave = cos(barrelPhase).mul(0.5).add(0.5); // 1 = ridge crest, 0 = shadowed valley trough
  const courseStep = fract(uv().y.mul(tilePitchY));
  const overlapShadow = smoothstep(0.0, 0.24, courseStep);

  // Darker weathered/sooty patches near roof ridges & chimneys + faint pale sage-ochre lichen on older roofs!
  const eaveProximity = float(1.0).sub(smoothstep(0.0, 2.4, uv().y));
  const ridgeProximity = smoothstep(1.8, 4.6, uv().y);
  const sootNoise = mx_noise_float(wp.mul(0.24)).mul(0.5).add(0.5);
  const ridgeSoot = ridgeProximity.mul(smoothstep(0.32, 0.82, sootNoise)).mul(float(0.35).add(houseHashA.mul(0.35)));
  const valleyMask = float(1.0).sub(barrelWave);
  const mossMask = smoothstep(0.44, 0.80, vPatch.cellHash2)
    .mul(eaveProximity.mul(0.42).add(0.44))
    .mul(float(0.34).add(valleyMask.mul(0.66)))
    .mul(smoothstep(0.32, 0.76, houseHashB));
  const lichenMask = smoothstep(0.52, 0.84, vPatch.cellId.mul(0.55).add(macroWeather.mul(0.45)))
    .mul(smoothstep(0.38, 0.80, houseHashA)).mul(0.48);
  const troughDirt = valleyMask.mul(smoothstep(0.38, 0.86, macroWeather)).mul(0.24);

  // Real-time dFdx/dFdy curvature edge-bleaching along ridge caps, hip ribs & eave edges
  const dn = length(dFdx(nW)).add(length(dFdy(nW)));
  const edgeBleach = clamp(dn.mul(2.8), 0.0, 1.0);

  const isTopSlope = smoothstep(0.30, 0.70, wn.y);
  const isSoffit = smoothstep(0.2, 0.7, wn.y.negate());

  const deepAO = pow(clamp(pbrArm.r, 0.16, 1.0), float(1.22));
  const corrugationShade = float(0.74).add(barrelWave.mul(0.34)).mul(float(0.80).add(overlapShadow.mul(0.20)));
  let shade = baseClayDiff.mul(tileTint)
    .mul(float(0.76).add(deepAO.mul(0.32)))
    .mul(corrugationShade)
    .mul(float(0.94).add(macroWeather.mul(0.14)));

  // Preserve rich sunlit Mediterranean kiln-fired terracotta vibrancy (removed blanket 28% desaturation that made roofs bland!)
  const shadeLuma = shade.r.mul(0.30).add(shade.g.mul(0.59)).add(shade.b.mul(0.11));
  shade = mix(vec3(shadeLuma), shade, float(1.08));
  const roofEarthyShift = mix(vec3(0.86, 0.88, 0.84), vec3(1.14, 0.98, 0.84), houseHashA);
  shade = shade.mul(roofEarthyShift);

  // Ridge/chimney soot, trough dirt, olive-green roof moss & golden lichen on older roofs (varies strongly by house age!)
  const roofAge = smoothstep(0.30, 0.85, houseHashA.mul(0.55).add(houseHashB.mul(0.45)));
  shade = mix(shade, vec3(0.42, 0.34, 0.28), clamp(ridgeSoot.mul(0.30), 0.0, 0.30));
  shade = mix(shade, vec3(0.42, 0.52, 0.26), mossMask.mul(0.34).mul(roofAge));
  shade = mix(shade, vec3(0.76, 0.72, 0.46), lichenMask.mul(0.52).mul(roofAge));
  shade = mix(shade, vec3(0.50, 0.40, 0.32), troughDirt.mul(0.68));
  // Crisp sunlit clay highlight along ridge & eave edges
  shade = mix(shade, vec3(1.00, 0.94, 0.86), edgeBleach.mul(0.28));

  const edgeCol = liftedPbr.mul(vec3(1.02, 0.96, 0.89)).mul(float(0.92).add(macroWeather.mul(0.12)));
  let finalCol = mix(edgeCol, shade, isTopSlope);
  finalCol = mix(finalCol, vec3(0.58, 0.48, 0.39), isSoffit.mul(0.58));

  mat.colorNode = finalCol;
  mat.normalNode = normalMap(texture(roofPbr.normalMap, tileUV), vec2(2.45, 2.45));
  mat.roughnessNode = clamp(
    pbrArm.g.mul(0.86).add(vPatch.cellHash2.sub(0.5).mul(0.16)).add(mossMask.mul(0.14)).add(float(0.06)),
    0.52,
    0.95,
  );
  return mat;
}

/**
 * Photographic 2K Poly Haven PBR Spalling Weathered Attic Plaster (`plastered_stone_wall` + `damaged_plaster`).
 * World-space triplanar sampling with Voronoi organic spalling patches exposing darker underlying stone/rubble,
 * height-driven rising damp near the stone socle, painted Classical dado bands, and dark rainwater eave staining.
 */
function createAtticPlasterMaterial() {
  // Smooth fine-grained Mediterranean limewash (`beige_wall_001`) + subtle weathered brick/plaster patina
  // -> KILLS lumpy spongy stucco blobs (`P0-4` S05/S07) AND flat untextured plaster boxes (`P1-2` S11/S12/S05/S07)!
  const plasterPbr = getNodePbrSet('beige_wall_001');
  const brickPlasterPbr = fantasy ? getNodePbrSet('plaster_brick_01') : null;
  const dmgPbr = getNodePbrSet('damaged_plaster');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.89,
    metalness: 0.0,
  });
  mat.name = 'athens-lime-plaster-pbr';
  declareFinish(mat,{kind:'plaster',variant:'lime'});

  const wp = positionWorld;
  const lp = positionLocal;
  const nl = normalLocal;
  const nW = normalWorldGeometry;
  const vUv = uv().y;

  // Balanced fine-grained Mediterranean limewash (0.50 normal -> tactile hand-troweled plaster, ZERO spongy blobs AND ZERO flat CAD boxes in S05/S07/S11/S12!)
  const baseSample = sampleAntiTilePlanarPbr(plasterPbr, wp, nW, 0.42, 0.52, { rotate: true, patchScale: 0.96, sharpness: 5.5 });
  const brickSample = fantasy ? sampleAntiTilePlanarPbr(brickPlasterPbr, wp, nW, 0.40, 0.48, { rotate: false, patchScale: 0.94, sharpness: 5.5 }) : baseSample;
  const dmgSample = sampleAntiTilePlanarPbr(dmgPbr, wp, nW, 0.46, 0.56, { rotate: true, patchScale: 0.96, sharpness: 5.5 });

  // Full-range C1-continuous non-periodic weathering (`mx_noise_float` lives in ~[-0.42..+0.42], so smoothstep(-0.36, 0.36) restores full [0..1] AgX contrast!)
  const vHouse = voronoiPatchNoise(vec2(wp.x, wp.z).mul(0.085), 0.90);
  const nMacro = smoothstep(float(-0.36), float(0.36), mx_noise_float(wp.mul(0.22)));
  const nMid = smoothstep(float(-0.36), float(0.36), mx_noise_float(wp.mul(0.65).add(vec3(2.1, 4.7, 1.3))));
  const nFinePlaster = smoothstep(float(-0.36), float(0.36), mx_noise_float(wp.mul(2.15).add(vec3(8.3, 3.2, 6.4))));
  const nSpall = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wp.x.mul(0.34), wp.y.mul(0.46), wp.z.mul(0.34)).add(vec3(5.3, 1.7, 9.1))));
  const streak = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wp.x.mul(1.45), wp.y.mul(0.18), wp.z.mul(1.45))));

  const brickMix = smoothstep(0.52, 0.88, vHouse.cellId).mul(0.48);
  const weatheredExpose = smoothstep(0.45, 0.88, vHouse.cellHash2).mul(0.46);

  const lowerStoneHeight = float(0.88).add(nMid.mul(0.44));
  const lowerMasonryMask = max(
    float(1.0).sub(smoothstep(0.38, lowerStoneHeight.add(0.48), lp.y)),
    float(1.0).sub(smoothstep(0.04, 0.24, vUv)).mul(0.65)
  );
  const dampHeight = float(1.75).add(nMid.mul(0.55));
  const dampMask = max(
    float(1.0).sub(smoothstep(0.45, dampHeight, lp.y)),
    float(1.0).sub(smoothstep(0.02, 0.28, vUv)).mul(0.72)
  );
  const spallPatch = smoothstep(0.50, 0.82, nSpall).mul(smoothstep(0.34, 0.76, nMacro));
  const spallMask = clamp(spallPatch.mul(0.44).add(lowerMasonryMask.mul(0.44)).add(weatheredExpose.mul(0.20)), 0.0, 0.72);

  const primaryDiff = mix(baseSample.diff, brickSample.diff, brickMix);
  const primaryAo = mix(baseSample.ao, brickSample.ao, brickMix);
  const primaryRough = mix(baseSample.rough, brickSample.rough, brickMix);
  const primaryNormal = mix(baseSample.normalDelta, brickSample.normalDelta, brickMix);

  // Calibrated around beige_wall_001 with readable painterly 1.5–4m limewash trowel clouds on ALL wall colors (white, cream, ochre, terracotta & burgundy!)
  const primLuma = primaryDiff.r.mul(0.30).add(primaryDiff.g.mul(0.59)).add(primaryDiff.b.mul(0.11));
  const primNorm = clamp(mix(vec3(primLuma), primaryDiff, float(0.58)).div(vec3(0.27, 0.25, 0.22)), 0.66, 1.30);
  const dmgLuma = dmgSample.diff.r.mul(0.30).add(dmgSample.diff.g.mul(0.59)).add(dmgSample.diff.b.mul(0.11));
  const dmgNorm = clamp(mix(vec3(dmgLuma), dmgSample.diff, float(0.58)).div(vec3(0.30, 0.27, 0.23)), 0.64, 1.24);

  // Broad 1.5–4.5m non-periodic hand-troweled limewash clouds + fine plaster grain (clearly AgX-readable on sunlit pale & shadowed terracotta walls in S11/S05!)
  const patinaCloud = nMacro.mul(0.46).add(nMid.mul(0.34)).add(nFinePlaster.mul(0.20));
  const warmCoolTint = mix(vec3(0.88, 0.86, 0.82), vec3(1.09, 1.03, 0.94), nMacro);
  const limeCol = mix(vec3(0.75, 0.72, 0.68), primNorm.mul(vec3(1.03, 0.99, 0.93)), float(0.92))
    .mul(warmCoolTint)
    .mul(float(0.58).add(patinaCloud.mul(0.48)));
  const spalledUnder = mix(
    dmgNorm.mul(vec3(0.84, 0.75, 0.64)),
    primNorm.mul(vec3(0.80, 0.72, 0.62)),
    weatheredExpose,
  );
  let col = mix(limeCol, spalledUnder, spallMask.mul(0.62));
  const ao = pow(clamp(mix(primaryAo, dmgSample.ao, spallMask), 0.36, 1.0), float(1.16));
  col = col.mul(float(0.76).add(ao.mul(0.28)));

  // An occasional tinted lower register is conjectural.
  const isVertical = float(1.0).sub(smoothstep(0.45, 0.75, abs(nl.y)));
  const hasDado = fantasy ? smoothstep(.40,.58,vHouse.cellHash2) : smoothstep(.90,.985,vHouse.cellHash2).mul(.44);
  const dadoBand = smoothstep(1.04, 1.12, lp.y).mul(float(1.0).sub(smoothstep(1.88, 2.00, lp.y))).mul(isVertical).mul(hasDado);
  const dadoWear = smoothstep(0.22, 0.70, nMid).mul(float(1.0).sub(spallMask.mul(0.32)));
  const dadoTint = mix(vec3(0.96, 0.76, 0.54), vec3(0.88, 0.56, 0.44), smoothstep(0.25, 0.78, vHouse.cellId));
  col = mix(col, col.mul(dadoTint), dadoBand.mul(dadoWear).mul(0.62));

  // Per-building two-tone upper/lower story register variation (crisp Aegean chalk-white upper over warm ochre/terracotta lower!)
  const upperStoryMask = smoothstep(3.50, 4.00, lp.y).mul(isVertical);
  const hasTwoTone = smoothstep(0.34, 0.56, vHouse.cellId);
  const upperLimeShift = mix(vec3(1.12, 1.10, 1.06), vec3(0.94, 0.89, 0.82), smoothstep(0.50, 0.82, vHouse.cellHash2));
  col = mix(col, col.mul(upperLimeShift), upperStoryMask.mul(hasTwoTone).mul(0.64));

  // Real-time dFdx/dFdy curvature edge-bleaching & subtle normal chipping (reusing nMid — 0 extra noise!)
  const dn = length(dFdx(nW)).add(length(dFdy(nW)));
  const edgeCurv = clamp(dn.mul(3.4), 0.0, 1.0);
  const chipNoise = nMid;
  const edgeBleach = edgeCurv.mul(float(0.52).add(chipNoise.mul(0.48)));
  col = mix(col, vec3(1.00, 0.96, 0.90), edgeBleach.mul(0.34));

  // Warm sunlit Attic dust splash at wall base & visible mineral limewash patina (clearly readable even on shadowed walls in S11/S05!)
  col = mix(col, mix(col.mul(vec3(0.86, 0.79, 0.68)), vec3(0.68, 0.61, 0.50), float(0.44)), dampMask.mul(0.56));
  const limeDustEff = smoothstep(0.32, 0.80, nMacro.mul(0.50).add(nMid.mul(0.50))).mul(isVertical);
  col = mix(col, vec3(0.86, 0.80, 0.70), limeDustEff.mul(0.28));

  // Restrained warm rainwater weathering streaks below roof eaves & window sills
  const eaveAO = smoothstep(0.70, 1.0, vUv).mul(isVertical);
  const eaveStreak = smoothstep(0.46, 0.96, vUv).mul(smoothstep(0.44, 0.86, streak)).mul(isVertical);
  const sillBand = smoothstep(1.6, 2.3, lp.y).mul(float(1.0).sub(smoothstep(2.5, 3.4, lp.y))).mul(isVertical);
  const windowDrip = sillBand.mul(smoothstep(0.54, 0.88, streak)).mul(0.16);
  col = col.mul(float(1.0).sub(eaveAO.mul(0.24)).sub(eaveStreak.mul(0.14)).sub(windowDrip));

  const edgeChipDelta = vec3(chipNoise.sub(0.5), chipNoise.sub(0.5), chipNoise.sub(0.5)).mul(edgeCurv.mul(0.38));
  const normalDelta = mix(primaryNormal, dmgSample.normalDelta, spallMask).add(edgeChipDelta);
  const nPertW = perturbWorldNormal(nW, normalDelta, 1.48);

  // Ground the plaster where the eaves, casements and steps occlude
  // the sky. The baked field stores no solar direction or shadow colour.
  // The CPU/exporter and the shader share the same top-left origin.
  const sheet = new THREE.TextureLoader().load(new URL('../data/house-light.png', import.meta.url).href);
  sheet.name = 'house-wall-visibility';
  sheet.userData.residential = true;
  sheet.flipY = false;
  sheet.generateMipmaps = false;
  sheet.minFilter = THREE.LinearFilter;
  const visibility = texture(sheet, uv(1)).r;
  mat.colorNode = col.mul(mix(vec3(.48, .44, .41), vec3(1), visibility));
  mat.aoNode = visibility.mul(.78).add(.22);
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(
    mix(primaryRough, dmgSample.rough, spallMask).mul(0.92).add(dampMask.mul(0.08)).add(float(0.06)),
    0.70,
    0.97,
  );
  return mat;
}

// Analytic room behind an unglazed opening. Do not illuminate the
// backing plane as though it were an exterior wall in direct sun.
function createWarmRecessMaterial() {
  const mat = new THREE.MeshBasicNodeMaterial();
  mat.name = 'athens-warm-recess-tsl';
  declareFinish(mat, { kind: 'recess' });
  const seed = floor(uv().x.mul(.5));
  const u = uv().x.sub(seed.mul(2));
  const v = uv().y;
  const wp = positionWorld;
  const nW = normalize(normalWorldGeometry);
  const view = normalize(cameraPosition.sub(wp));
  const right = vec3(nW.z, 0, nW.x.negate());
  const depth = float(.47).div(max(.12, abs(dot(view,nW))));
  const x = u.sub(dot(view,right).mul(depth));
  const y = v.sub(view.y.mul(depth));
  const corner = smoothstep(.41,.54,abs(x.sub(.5)));
  const ceiling = smoothstep(.74,.96,y);
  const earth = float(1).sub(smoothstep(.02,.24,y));
  const edge = min(min(u,v),min(float(1).sub(u),float(1).sub(v)));
  const jamb = smoothstep(.0,.15,edge).mul(.76).add(.24);
  const ambient = mix(vec3(.044,.030,.018),vec3(.018,.012,.008),corner);
  const joist = smoothstep(.57,.85,sin(x.mul(18))).mul(ceiling);
  const recess = ambient.mul(float(1).sub(ceiling.mul(.42)).sub(joist.mul(.3)).add(earth.mul(.45)));
  const night = WEATHER_UNIFORMS.nightFactor;
  // All six vertices in the aperture carry the same integer. A world
  // position hash used to split the glow in two at arbitrary grid lines.
  const phase = fract(seed.mul(.618034));
  const lit = smoothstep(.62,.68,phase);
  const flicker = sin(time.mul(5.2).add(phase.mul(40))).mul(.052)
    .add(cos(time.mul(9.7).add(phase.mul(19))).mul(.027)).add(.96);
  const lamp = vec3(.81,.337,.089).mul(lit).mul(flicker)
    .mul(float(1).sub(ceiling.mul(.67)).sub(corner.mul(.21)));
  mat.colorNode = mix(recess, lamp.add(.001), night).mul(jamb);
  return mat;
}

/** Sunlit Mediterranean grapevine / rooftop pergola greenery TSL material (zero shadow cost). */
function createVineFoliageMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    vertexColors:true,
    side:THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.0,
  });
  mat.name = 'athens-rooftop-vine-tsl';
  grows(declareFinish(mat,{kind:'leaf'}),'vine');
  const wp = positionWorld;
  const nLeaf = mx_fractal_noise_float(wp.mul(2.4), 2, 2.0, 0.5).mul(0.5).add(0.5);
  const col = mix(vec3(.78,.82,.72),vec3(1.19,1.12,1.05),nLeaf);
  mat.colorNode = col;
  mat.normalNode = bumpMap(nLeaf, float(0.45));
  return mat;
}

/**
 * Photographic 2K Poly Haven PBR Dark Rugged Fieldstone Socle & Hillside Retaining Terrace Material
 * (`old_stone_wall_02` + `rustic_stone_wall_02` triplanar blend with bold stone-vs-plaster contrast).
 */
function createStoneSocleMaterial() {
  const oldStonePbr = getNodePbrSet('old_stone_wall_02');
  const rusticPbr = getNodePbrSet('rustic_stone_wall_02');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0,
  });
  mat.name = 'athens-fieldstone-socle-pbr';
  declareFinish(mat,{kind:'rubble',variant:'fieldstone'});

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const viewDirS = normalize(cameraPosition.sub(wp));

  // Crisp metric-accurate anti-tiled Attic fieldstone & coursed rubble socles (0.68/0.64 + grazing normal horizon clamp -> KILLS P1-2 smeared dark grazing wall in S05!)
  const oldSample = sampleAntiTilePlanarPbr(oldStonePbr, wp, nW, 0.68, 0.96, { rotate: false, patchScale: 0.94, sharpness: 5.5, flatCompensate: true });
  const rusticSample = sampleAntiTilePlanarPbr(rusticPbr, wp, nW, 0.64, 0.92, { rotate: false, patchScale: 0.94, sharpness: 5.5, flatCompensate: true });
  const blend = smoothstep(float(-0.34), float(0.34), mx_noise_float(wp.mul(0.20)));
  const wallMacro = smoothstep(float(-0.34), float(0.34), mx_noise_float(wp.mul(0.085).add(vec3(9.1, 2.3, 4.7))));

  // True angle-invariant horizontal wall coordinate (NEVER `wp.x + wp.z`, which collapsed to a constant on -45° walls!)
  const sAx = abs(nW.x);
  const sAz = abs(nW.z);
  const sHLen = max(sqrt(sAx.mul(sAx).add(sAz.mul(sAz))), float(0.25));
  const sHComp = min(sHLen.div(max(max(sAx, sAz), float(0.50))), float(1.42));
  const uStoneRun = select(sAx.greaterThan(sAz), wp.z, wp.x).mul(sHComp);

  // Normalize dark raw Poly Haven stone maps into luminous crisp Attic limestone & fieldstone rubble (#dfd2ba)
  const rawStone = mix(oldSample.diff, rusticSample.diff, float(0.38).add(blend.mul(0.38)));
  const rawLuma = rawStone.r.mul(0.30).add(rawStone.g.mul(0.59)).add(rawStone.b.mul(0.11));
  const normStone = clamp(mix(vec3(rawLuma), rawStone, float(0.54)).div(vec3(0.22, 0.19, 0.16)), 0.76, 1.32);

  // Crisp staggered coursed Attic limestone fieldstone blocks (varied per-row block lengths 0.62..1.02m x 0.42m height -> kills uniform small grey brick socles in S07/S11!)
  // Orderly dressed Attic stone socle courses tinted cleanly per-house via `instanceColor` (`soclePalette`: golden poros, Hymettian grey, russet ironstone, pale limestone -> ZERO mid-wall grid seams!)
  const rowF = wp.y.div(0.46);
  const rowIdx = floor(rowF);
  const rowFrac = fract(rowF);
  const rowLenVar = float(0.68).add(fract(sin(rowIdx.mul(37.1)).mul(43758.5453)).mul(0.46));
  const colF = uStoneRun.div(rowLenVar).add(fract(rowIdx.mul(0.5)).mul(0.95));
  const blockIdx = floor(colF);
  const colFrac = fract(colF);
  const hJoint = smoothstep(0.0, 0.08, rowFrac).mul(smoothstep(0.0, 0.08, float(1.0).sub(rowFrac)));
  const vJoint = smoothstep(0.0, 0.068, colFrac).mul(smoothstep(0.0, 0.068, float(1.0).sub(colFrac)));
  const stoneJointMask = hJoint.mul(vJoint);
  const blockVar = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(blockIdx.mul(2.1), rowIdx.mul(3.7), float(1.3))));
  const blockTint = mix(vec3(0.82, 0.78, 0.70), vec3(1.18, 1.12, 0.99), blockVar)
    .mul(float(0.90).add(wallMacro.mul(0.20)));

  const isTopFace = smoothstep(0.55, 0.85, nW.y);
  // Warm Attic limestone default for stairs/terraces, multiplied cleanly by per-house `instanceColor` (`soclePalette`) on house socles!
  let col = color(0xe2d3b8).mul(normStone).mul(blockTint)
    .mul(mix(float(0.72).add(stoneJointMask.mul(0.28)), float(1.0), isTopFace));
  // Subtle mossy/grassy earth staining creeping along lower base of stone socles (grounds houses organically into vegetated verges!)
  const socleBaseMoss = float(1.0).sub(smoothstep(float(0.05), float(0.48), positionLocal.y))
    .mul(smoothstep(0.38, 0.82, wallMacro.mul(0.60).add(blockVar.mul(0.40))))
    .mul(float(1.0).sub(isTopFace));
  col = mix(col, color(0x4b622e).mul(normStone), socleBaseMoss.mul(0.40));
  const ao = pow(clamp(mix(oldSample.ao, rusticSample.ao, float(0.42).add(blend.mul(0.35))), 0.44, 1.0), float(1.04));
  col = col.mul(float(0.84).add(ao.mul(0.18)));

  // Clean dressed limestone coping cap on top horizontal bevels (kills smeared bright coping bevel in S05!)
  const topLimestone = color(0xd8cbb4).mul(normStone).mul(float(0.94).add(blockVar.mul(0.10)));
  col = mix(col, topLimestone, isTopFace.mul(0.84));

  // Subtle vertical weathering streaks on battered retaining walls
  const drip = mx_noise_float(vec3(wp.x.mul(1.8), wp.y.mul(0.16), wp.z.mul(1.8))).mul(0.5).add(0.5);
  col = col.mul(float(1.0).sub(smoothstep(0.58, 0.92, drip).mul(float(1.0).sub(isTopFace)).mul(0.10)));

  // Real-time dFdx/dFdy curvature edge-bleaching & subtle normal chipping (reusing drip — 0 extra noise!)
  const dn = length(dFdx(nW)).add(length(dFdy(nW)));
  const edgeCurv = clamp(dn.mul(3.2), 0.0, 1.0);
  const chip = drip;
  col = mix(col, vec3(0.96, 0.93, 0.86), edgeCurv.mul(float(0.50).add(chip.mul(0.50))).mul(0.30));

  const edgeChipDelta = vec3(chip.sub(0.5), chip.sub(0.5), chip.sub(0.5)).mul(edgeCurv.mul(0.28));
  const viewGrazingS = smoothstep(float(0.08), float(0.34), abs(dot(nW, viewDirS)));
  const normalDelta = mix(oldSample.normalDelta, rusticSample.normalDelta, blend.mul(0.50)).add(edgeChipDelta).mul(viewGrazingS);
  const nPertW = perturbWorldNormal(nW, normalDelta, 1.32);

  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(oldSample.rough, rusticSample.rough, blend.mul(0.50)).add(0.06), 0.62, 0.96);
  return mat;
}

/** Self-contained WebGPU TSL Courtyard Draped Linen Shade-Cloth Material. */
function createCourtyardLinenMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = 'athens-courtyard-linen-tsl';
  declareFinish(mat,{kind:'cloth',variant:'awning'});

  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;

  // Fine woven linen warp/weft grain + sun-aged fabric slub
  const weave = sin(u.mul(140.0)).mul(sin(v.mul(110.0))).mul(0.035);
  const slub = mx_noise_float(wp.mul(2.4)).mul(0.5).add(0.5);

  // Decorative woven Attic stripe pattern & hem border along shop/courtyard awnings
  const borderV = smoothstep(0.82, 0.85, v).mul(float(1.0).sub(smoothstep(0.90, 0.93, v)));
  const borderU = smoothstep(0.04, 0.07, u).mul(float(1.0).sub(smoothstep(0.10, 0.13, u)))
    .add(smoothstep(0.87, 0.90, u).mul(float(1.0).sub(smoothstep(0.93, 0.96, u))));
  const wovenStripes = smoothstep(0.45, 0.55, sin(u.mul(25.13)).mul(0.5).add(0.5));
  const stripe = clamp(borderV.add(borderU), 0.0, 1.0);

  // Clean neutral-luminous linen base with woven cream/pigment Attic awning stripes
  let col = mix(vec3(1.06, 1.04, 0.99), vec3(0.88, 0.85, 0.80), wovenStripes.mul(0.42))
    .mul(float(0.93).add(slub.mul(0.11)).add(weave));
  // Crisp woven Attic contrast stripe border along hem
  col = mix(col, vec3(0.76, 0.60, 0.45), stripe.mul(0.45));

  mat.colorNode = col;
  mat.normalNode = bumpMap(slub.mul(0.5).add(weave.mul(6.0)), float(0.22));
  return mat;
}

/**
 * Photographic 2K Poly Haven PBR Weathered Attic Cedar, Cypress & Oak Timber Material (`rough_wood`).
 * World-space triplanar wood grain & plank normal relief tinted smoothly by earthy per-instance `woodPalette`
 * (ZERO flat plastic blue or bright neon-green timber!).
 */
function createPaintedTimberMaterial() {
  const woodPbr = getNodePbrSet('rough_wood');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.0,
  });
  mat.name = 'athens-weathered-timber-pbr';
  declareFinish(mat,{kind:'wood',variant:'house'});

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const sample = sampleTriplanarPbr(woodPbr, wp, nW, 0.55, 1.35);
  const weather = mx_noise_float(wp.mul(0.85)).mul(0.5).add(0.5);

  // Luminous warm-neutral PBR wood lift so olive-sage, Aegean ochre, Attic cedar & terracotta door/shutter battens read clearly even in shade!
  const woodLuma = sample.diff.r.mul(0.30).add(sample.diff.g.mul(0.59)).add(sample.diff.b.mul(0.11));
  const neutralWood = mix(vec3(woodLuma), sample.diff, float(.44)).mul(2.35);
  const baseCol = mix(neutralWood, vec3(.88, .83, .74), float(.22))
    .mul(float(0.92).add(sample.ao.mul(0.12)));
  const sunBleach = smoothstep(0.60, 0.90, weather).mul(0.15);
  const col = mix(baseCol, vec3(0.98, 0.95, 0.89), sunBleach);

  const nPertW = perturbWorldNormal(nW, sample.normalDelta, 1.25);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(sample.rough.mul(0.85).add(0.14).add(weather.mul(0.08)), 0.70, 0.96);
  return mat;
}

/**
 * Build museum-grade sculpted Classical Attic pediment-capped Kerameikos grave stele (naiskos type)
 * returning `{ marble, recess }` so the carved high-relief `dexiosis` figures, klismos chair, rosettes &
 * pediment tympanum pop crisply against a deeply recessed shadow-patinated marble niche backing!
 */
function buildPedimentSteleGeo() {
  const parts = [];
  const recessParts = [];
  // 2-stepped Pentelic marble base plinth with chamfered base molding
  parts.push(boxGeo(1.44, 0.24, 0.70, 0, 0.12, 0));
  parts.push(boxGeo(1.24, 0.22, 0.58, 0, 0.35, 0));
  parts.push(boxGeo(1.08, 0.12, 0.46, 0, 0.51, 0));
  // Recessed central core shaft
  parts.push(boxGeo(0.92, 1.72, 0.18, 0, 1.38, 0));
  for (const fz of [-1, 1]) {
    // Deep shadowed recessed niche panel behind the carved high-relief dexiosis figures (gives museum contrast in crop_06!)
    recessParts.push(faceQuadZ(0, 1.38, fz * 0.105, 0.76, 1.56, fz));
    // Twin carved Classical rosette medallions framed by dark shadow collars on the upper frieze band
    for (const rx of [-0.26, 0.26]) {
      recessParts.push(ensureNonIndexed(new THREE.CylinderGeometry(0.098, 0.098, 0.03, 10).rotateX(Math.PI * 0.5).translate(rx, 2.34, fz * 0.225)));
      parts.push(ensureNonIndexed(new THREE.CylinderGeometry(0.078, 0.078, 0.06, 10).rotateX(Math.PI * 0.5).translate(rx, 2.34, fz * 0.245)));
    }
    // Recessed dark shadow strip under projecting geison cornice & pediment tympanum shadow reveal
    recessParts.push(faceQuadZ(0, 2.24, fz * 0.225, 0.92, 0.06, fz));
    recessParts.push(triGeo(
      fz > 0 ? [-0.52, 2.55, 0.235] : [0.52, 2.55, -0.235],
      fz > 0 ? [0.52, 2.55, 0.235] : [-0.52, 2.55, -0.235],
      [0, 2.86, fz * 0.235],
      [0, 0], [1, 0], [0.5, 1],
    ));
  }
  // Bold flanking molded naiskos anta pilasters framing both front & back relief bays
  for (const sx of [-1, 1]) {
    parts.push(boxGeo(0.20, 1.74, 0.42, sx * 0.47, 1.38, 0));
    parts.push(boxGeo(0.26, 0.12, 0.48, sx * 0.47, 2.22, 0));
  }
  parts.push(boxGeo(1.24, 0.18, 0.46, 0, 2.34, 0));
  parts.push(boxGeo(1.38, 0.12, 0.52, 0, 2.47, 0));

  // Triangular pediment cap with bold projecting raking geison slopes & sculpted fan-palmette akroteria
  const pw = 0.68, ph = 0.45, pd = 0.23, py = 2.53;
  parts.push(triGeo([-pw, py, pd], [pw, py, pd], [0, py + ph, pd], [0, 0], [1, 0], [0.5, 1]));
  parts.push(triGeo([pw, py, -pd], [-pw, py, -pd], [0, py + ph, -pd], [0, 0], [1, 0], [0.5, 1]));
  parts.push(quadGeo([-pw, py, -pd - 0.03], [-pw, py, pd + 0.03], [0, py + ph, pd + 0.03], [0, py + ph, -pd - 0.03], [0, 0], [1, 0], [1, 1], [0, 1]));
  parts.push(quadGeo([pw, py, pd + 0.03], [pw, py, -pd - 0.03], [0, py + ph, -pd - 0.03], [0, py + ph, pd + 0.03], [0, 0], [1, 0], [1, 1], [0, 1]));
  // A palmette on the ridge and a smaller one leaning out over each corner.
  parts.push(...palmette(0, py + ph + 0.01, 0.30, 7), ...palmette(-pw + 0.07, py + 0.07, 0.19, 5, -0.32), ...palmette(pw - 0.07, py + 0.07, 0.19, 5, 0.32));

  return {
    marble: mergeGeometries(parts, false),
    recess: mergeGeometries(recessParts, false),
  };
}

/** Build a 3D fluted sculpted vessel body with crisp Doric-style concave channels & raised arris ridges! */
function buildFlutedVesselBodyGeo(profile, nFlutes = 18, fluteStartRow = 6, fluteEndRow = 12, fluteAmp = 0.040) {
  const segs = nFlutes * 3;
  const pos = [];
  const uvs = [];
  const idx = [];
  for (let j = 0; j < profile.length; j++) {
    const [r0, y0] = profile[j];
    const fAmp = (j >= fluteStartRow && j <= fluteEndRow) ? fluteAmp : 0.0;
    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * Math.PI * 2 + Math.PI;
      // Sharp concave channel with crisp raised arris ridge (`1 - 2*|sin|` cusp profile catches strong raking shadows!)
      const wave = Math.abs(Math.sin(ang * nFlutes * 0.5));
      const flute = (1.0 - wave * 2.0) * fAmp;
      const r = Math.max(0, r0 + flute);
      pos.push(Math.cos(ang) * r, y0, Math.sin(ang) * r);
      uvs.push(i / segs, j / (profile.length - 1));
    }
  }
  const stride = segs + 1;
  for (let j = 0; j < profile.length - 1; j++) {
    for (let i = 0; i < segs; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = (j + 1) * stride + i;
      const d = c + 1;
      // Outward-facing counter-clockwise winding for radial vessel surface
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

/** A strap handle of a marble vessel, bent through the given points [x,y]: an oval bar of even strength. */
function strapHandle(points) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  return ensureNonIndexed(new THREE.TubeGeometry(curve, 18, 0.027, 7).scale(1, 1, 1.45));
}
/** A palmette of marble: slim leaves spread from a heart on two small volutes. `lean` turns it out over a corner. */
function palmette(x, y, size, leaves, lean = 0) {
  const parts = [], m = (leaves - 1) / 2;
  for (let i = 0; i < leaves; i++) {
    const a = (i - m) / Math.max(1, m) * 1.12, l = size * (1 - .26 * Math.abs(i - m) / Math.max(1, m));
    const leaf = ensureNonIndexed(new THREE.SphereGeometry(.5, 6, 6).scale(size * .20, l, size * .22).translate(0, l * .5 + size * .10, 0));
    parts.push(leaf.rotateZ(-a));
  }
  for (const e of [-1, 1]) parts.push(ensureNonIndexed(new THREE.TorusGeometry(size * .12, size * .05, 5, 12).translate(e * size * .17, size * .10, 0)));
  parts.push(boxGeo(size * .52, size * .16, size * .34, 0, -size * .02, 0));
  return parts.map((g) => g.rotateZ(-lean).translate(x, y, 0));
}

/** Build a museum-grade deeply fluted Pentelic marble funerary lekythos returning `{ marble, trim }` w/ terracotta/ochre funerary fillet bands! */
function buildMarbleLekythosGeo() {
  const profile = [
    [0.00, 0.00], [0.32, 0.00], [0.32, 0.09], [0.27, 0.15],
    [0.21, 0.19], [0.14, 0.28], [0.18, 0.36], [0.25, 0.56],
    [0.32, 0.84], [0.34, 1.10], [0.33, 1.28], [0.30, 1.36],
    [0.26, 1.44], [0.13, 1.54], [0.10, 1.64], [0.10, 1.84],
    [0.14, 1.91], [0.23, 2.01], [0.20, 2.07], [0.11, 2.04], [0.00, 1.94],
  ];
  const parts = [
    buildFlutedVesselBodyGeo(profile, 18, 7, 11, 0.042),
    boxGeo(0.76, 0.14, 0.76, 0, 0.07, 0),
    // One bent strap from the neck to the shoulder.
    strapHandle([[.095,1.86],[.20,1.875],[.29,1.82],[.325,1.70],[.33,1.56],[.30,1.41],[.255,1.36]]),
  ];
  // Weathered terracotta-ochre funerary meander/fillet relief rings & neck groove collar!
  const trimParts = [
    ensureNonIndexed(new THREE.TorusGeometry(0.352, 0.026, 7, 22).rotateX(Math.PI * 0.5).translate(0, 1.31, 0)),
    ensureNonIndexed(new THREE.TorusGeometry(0.340, 0.022, 7, 22).rotateX(Math.PI * 0.5).translate(0, 1.22, 0)),
    ensureNonIndexed(new THREE.TorusGeometry(0.328, 0.022, 7, 22).rotateX(Math.PI * 0.5).translate(0, 0.78, 0)),
    ensureNonIndexed(new THREE.TorusGeometry(0.135, 0.018, 6, 16).rotateX(Math.PI * 0.5).translate(0, 1.55, 0)),
    ensureNonIndexed(new THREE.TorusGeometry(0.285, 0.018, 6, 18).rotateX(Math.PI * 0.5).translate(0, 0.14, 0)),
  ];
  return {
    marble: mergeGeometries(parts, false),
    trim: mergeGeometries(trimParts, false),
  };
}

/** Build a carved fluted marble funerary loutrophoros (tall slender twin-handled Classical Attic grave amphora). */
function buildMarbleLoutrophorosGeo() {
  const profile = [
    [0.00, 0.00], [0.30, 0.00], [0.29, 0.10], [0.24, 0.18],
    [0.11, 0.34], [0.15, 0.42], [0.25, 0.84], [0.31, 1.18],
    [0.32, 1.38], [0.23, 1.56], [0.11, 1.70], [0.09, 1.82],
    [0.09, 2.22], [0.15, 2.32], [0.26, 2.44], [0.22, 2.50],
    [0.12, 2.46], [0.00, 2.38],
  ];
  const parts = [
    buildFlutedVesselBodyGeo(profile, 14, 6, 9, 0.022),
    boxGeo(0.68, 0.14, 0.68, 0, 0.07, 0),
    ensureNonIndexed(new THREE.TorusGeometry(0.325, 0.020, 7, 18).rotateX(Math.PI * 0.5).translate(0, 1.34, 0)),
    // Two slender straps, set off from the neck in a bow.
    ...[-1,1].map(e=>strapHandle([[.085,2.27],[.17,2.29],[.255,2.21],[.29,2.02],[.30,1.80],[.29,1.62],[.245,1.49]].map(([x,y])=>[e*x,y]))),
  ];
  return mergeGeometries(parts, false);
}

/** Build a monumental Classical Attic marble naiskos grave shrine (columned pedimented family tomb). */
function buildMarbleNaiskosGeo() {
  const parts = [
    // 2-stepped Pentelic marble base plinth
    boxGeo(2.35, 0.28, 1.35, 0, 0.14, 0),
    boxGeo(2.05, 0.24, 1.15, 0, 0.40, 0),
    // Back relief slab + side enclosure walls
    boxGeo(1.78, 2.35, 0.22, 0, 1.68, -0.34),
    boxGeo(0.20, 2.35, 0.88, -0.84, 1.68, 0.02),
    boxGeo(0.20, 2.35, 0.88, 0.84, 1.68, 0.02),
    // Two front framing Doric/Ionic pilasters + entablature + cornice
    ensureNonIndexed(new THREE.CylinderGeometry(0.11, 0.13, 2.25, 6).translate(-0.74, 1.65, 0.42)),
    ensureNonIndexed(new THREE.CylinderGeometry(0.11, 0.13, 2.25, 6).translate(0.74, 1.65, 0.42)),
    boxGeo(2.08, 0.26, 1.05, 0, 2.95, 0.05),
    boxGeo(2.24, 0.14, 1.16, 0, 3.14, 0.05),
  ];
  // Triangular pediment + acroteria
  const pw = 1.10, ph = 0.62, pd = 0.54, py = 3.21;
  parts.push(triGeo([-pw, py, pd], [pw, py, pd], [0, py + ph, pd], [0, 0], [1, 0], [0.5, 1]));
  parts.push(triGeo([pw, py, -pd], [-pw, py, -pd], [0, py + ph, -pd], [0, 0], [1, 0], [0.5, 1]));
  parts.push(quadGeo([-pw, py, -pd], [-pw, py, pd], [0, py + ph, pd], [0, py + ph, -pd], [0, 0], [1, 0], [1, 1], [0, 1]));
  parts.push(quadGeo([pw, py, pd], [pw, py, -pd], [0, py + ph, -pd], [0, py + ph, pd], [0, 0], [1, 0], [1, 1], [0, 1]));
  parts.push(boxGeo(0.22, 0.30, 0.16, 0, py + ph + 0.12, 0.05));
  return mergeGeometries(parts, false);
}

/** Build Outer Kerameikos Demosion Sema (State Cemetery) & Street of the Tombs monuments NW of Dipylon. */
export function buildKerameikosTombs() {
  const g = new THREE.Group();
  g.name = 'kerameikos-demosion-sema-tombs';
  declareRole(g,{front:'own'});
  const marble = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros',vertexColors:true });
  const {spots,rnd}=generateCemetery();
  const reliefs=[],pictures=gravePlan(spots),stones=[];

  // Terraces of three makes, each with its own stone; ashlar in three quarries' colours.
  const makes=new Map(terraceKinds.map(kind=>{
    const [core,faces]=terraceGeometry(kind),mat=kind==='ashlar'?poros:marbleMaterial({variant:kind==='polygonal'?'limestone':'spallingPlaster',vertexColors:true,coursing:0});
    const facing=new THREE.InstancedMesh(faces,mat,Math.max(1,spots.filter(s=>terraceKind(s)===kind).length));
    facing.name='neighborhoods:kerameikos-courses:'+kind;declareRole(facing,{cull:'standing'});
    facing.receiveShadow=true;facing.userData.castShadow=false;facing.userData.streetDetailMaxDist=65;
    return [kind,{core,mat,facing,n:0}];
  }));
  const stelePack = buildPedimentSteleGeo();
  const naiskosGeo = buildMarbleNaiskosGeo();
  const lekythosPack = buildMarbleLekythosGeo();
  const loutroGeo = buildMarbleLoutrophorosGeo();
  // Reuse shared marbleMaterial uniform pipeline (0 extra WGSL shader compiles!)
  // The sunk fields of Attic grave stones were painted, often blue.
  // Each stone has its own ground; those without a carved picture bear a painted one (grave-paint.js).
  const nicheShadowMat = marbleMaterial({ variant: 'pentelic', roughness: 0.95 });
  const paintMat = marbleMaterial({ variant: 'pentelic', roughness: 0.95, vertexColors: true });
  const fieldTint = new THREE.Color();let lastPainting = -1;
  const filletOchreMat = marbleMaterial({ variant: 'terracotta', tint: 0xa26c48, roughness: 0.86 });

  // Spatially tile the 880m Kerameikos cemetery corridor (~2.26M tris across lekythoi/loutrophoroi/stelae)
  // into compact data-driven 2x2 sub-tiles tagged streetDetailMaxDist=165 so off-district tombs cull cleanly!
  const dummy = new THREE.Object3D();
  const quarry=new THREE.Color();
  for (const { tag, entries } of partitionSpatialTiles(spots, (s) => s.x, (s) => s.z, true, 2)) {
    const tNaiskos = entries.filter((e) => e.item.isNaiskos);
    const tStele = entries.filter((e) => !e.item.isNaiskos && pictures[e.origIdx].mode!=='own');
    const tLekythos = entries.filter((e) => e.item.hasLekythos);
    const tLoutro = entries.filter((e) => e.item.hasLoutrophoros);

    const bases=new Map([...makes].map(([kind,{core,mat}])=>{
      const n=entries.filter(e=>terraceKind(e.item)===kind).length;if(!n)return [kind,null];
      const im=new THREE.InstancedMesh(core,mat,n);im.name=`neighborhoods:kerameikos-perib:${kind}:${tag}`;
      im.castShadow=false;im.userData.castShadow=false;im.receiveShadow=true;im.userData.next=0;return [kind,im];
    })),baseMeshes=[...bases.values()].filter(Boolean);
    const steleIM = tStele.length > 0 ? new THREE.InstancedMesh(stelePack.marble, marble, tStele.length) : null;
    const steleRecessIM = tStele.length > 0 ? new THREE.InstancedMesh(stelePack.recess, nicheShadowMat, tStele.length) : null;
    const naiskosIM = tNaiskos.length > 0 ? new THREE.InstancedMesh(naiskosGeo, marble, tNaiskos.length) : null;
    const lekythosIM = tLekythos.length > 0 ? new THREE.InstancedMesh(lekythosPack.marble, marble, tLekythos.length) : null;
    const lekythosTrimIM = tLekythos.length > 0 ? new THREE.InstancedMesh(lekythosPack.trim, filletOchreMat, tLekythos.length) : null;
    const loutroIM = tLoutro.length > 0 ? new THREE.InstancedMesh(loutroGeo, marble, tLoutro.length) : null;

    if (steleIM) steleIM.name = `neighborhoods:kerameikos-stele:${tag}`;
    if (steleRecessIM) steleRecessIM.name = `neighborhoods:kerameikos-stele-recess:${tag}`;
    if (naiskosIM) naiskosIM.name = `neighborhoods:kerameikos-naiskos:${tag}`;
    if (lekythosIM) lekythosIM.name = `neighborhoods:kerameikos-lekythos:${tag}`;
    if (lekythosTrimIM) lekythosTrimIM.name = `neighborhoods:kerameikos-lekythos-trim:${tag}`;
    if (loutroIM) loutroIM.name = `neighborhoods:kerameikos-loutro:${tag}`;
    for (const im of [...baseMeshes, steleIM, steleRecessIM, naiskosIM, lekythosIM, lekythosTrimIM, loutroIM]) if (im) declareRole(im, { cull: 'standing' });

    if (steleIM) { steleIM.castShadow = true; steleIM.receiveShadow = true; }
    if (steleRecessIM) { steleRecessIM.castShadow = false; steleRecessIM.userData.castShadow = false; steleRecessIM.receiveShadow = true; }
    if (naiskosIM) { naiskosIM.castShadow = true; naiskosIM.receiveShadow = true; }
    if (lekythosIM) { lekythosIM.castShadow = false; lekythosIM.userData.castShadow = false; lekythosIM.receiveShadow = true; }
    if (lekythosTrimIM) { lekythosTrimIM.castShadow = false; lekythosTrimIM.userData.castShadow = false; lekythosTrimIM.receiveShadow = true; }
    if (loutroIM) { loutroIM.castShadow = false; loutroIM.userData.castShadow = false; }

    let stIdx = 0, nIdx = 0, lIdx = 0, loIdx = 0;
    const painted = [];
    entries.forEach(({ item: s, origIdx: idx }, i) => {
      const {sx,sy,sz}=s;
      // Follow the visible terrain at the centre and both ends of each
      // buried course. Preserve the upper reveal on the uphill side.
      const c=Math.cos(s.rotY),sn=Math.sin(s.rotY);
      const y=burialSeat(s,atticaGround);
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      const kind=terraceKind(s),make=makes.get(kind),base=bases.get(kind),at=base.userData.next++;
      base.setMatrixAt(at,dummy.matrix);
      const variation=Math.sin(s.x*7.37+s.z*.88);
      // Yellow, grey and pale stone from different quarries; limestone cool, lime wash pale or yellowed.
      if(kind==='ashlar')quarry.setRGB(...[[.98,.98,.98],[1.02,1.06,1.13],[1.10,1.12,1.14]][Math.abs(Math.round(s.x*3+s.z))%3]).multiplyScalar(.93+.07*variation);
      else if(kind==='polygonal')quarry.setRGB(1.06,1.22,1.48).multiplyScalar(.94+.10*variation);
      else quarry.setRGB(1.07+.04*variation,1.06,1.05-.07*variation);
      base.setColorAt(at,quarry);
      make.facing.setMatrixAt(make.n,dummy.matrix);
      make.facing.setColorAt(make.n++,quarry);
      quarry.setRGB(.88+.105*variation,.86+.10*variation,.83+.14*variation);

      const topY = y + 1.76 * sy;
      const sc=steleScale(s,idx);
      const frame={x:s.x,y:topY,z:s.z,yaw:s.rotY,scale:sc,shrine:s.isNaiskos,variant:idx%2,tint:quarry.clone()};
      // One in eight or so has a picture from the gallery, the others from the library of carved stones (data/grave-reliefs.js).
      const picture=pictures[idx];
      if(picture.mode==='statue'){frame.variant=picture.variant??frame.variant;reliefs.push(frame);if(!s.isNaiskos)reliefs.push({...frame,back:true,variant:1-frame.variant})}
      else stones.push({...frame,plan:picture});
      if (s.isNaiskos && naiskosIM) {
        dummy.position.set(s.x, topY, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        naiskosIM.setColorAt(nIdx,quarry);
        naiskosIM.setMatrixAt(nIdx++, dummy.matrix);
        if (picture.mode === 'shrine' && !picture.list.length) {
          const kind = lastPainting = (lastPainting + 1) % gravePaintings;
          painted.push(gravePainting(kind).clone().scale(1.40, 1.40, 1).translate(0, .56, -.224).applyMatrix4(dummy.matrix));
        }
      } else if (!s.isNaiskos && picture.mode!=='own' && steleIM && steleRecessIM) {
        dummy.position.set(s.x, topY, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        steleIM.setMatrixAt(stIdx, dummy.matrix);
        steleIM.setColorAt(stIdx,quarry);
        steleRecessIM.setMatrixAt(stIdx, dummy.matrix);
        const bare = picture.mode === 'frame' && !picture.list.length, mix = Math.floor(Math.abs(Math.sin(s.x * 12.9 + s.z * 78.2)) * 997);
        steleRecessIM.setColorAt(stIdx, fieldTint.setHex(graveGrounds[bare ? mix % graveGrounds.length : 0]));
        if (bare) for (const turn of [0, Math.PI]) {
          let kind = (mix + (turn ? 2 : 0)) % gravePaintings;if (kind === lastPainting) kind = (kind + 1) % gravePaintings;lastPainting = kind;
          painted.push(gravePainting(kind).clone().translate(0, .60, .112).rotateY(turn).applyMatrix4(dummy.matrix));
        }
        stIdx++;
      }

      // Leave room for the square vessel feet even when they turn on
      // their bases, and keep all four corners on the stone coping.
      const offset=Math.max(1.55*sx,(s.isNaiskos?1.175:.72)*sc+.56);
      if (s.hasLekythos && lekythosIM && lekythosTrimIM) {
        const offX = c * offset;
        const offZ = -sn * offset;
        dummy.position.set(s.x + offX, topY, s.z + offZ);
        dummy.rotation.set(0, s.rotY + 0.5, 0);
        dummy.scale.set(0.95, 0.95, 0.95);
        dummy.updateMatrix();
        lekythosIM.setMatrixAt(lIdx, dummy.matrix);
        lekythosIM.setColorAt(lIdx,quarry);
        lekythosTrimIM.setMatrixAt(lIdx, dummy.matrix);
        lIdx++;
      }
      if (s.hasLoutrophoros && loutroIM) {
        const offX = -c * offset;
        const offZ = sn * offset;
        dummy.position.set(s.x + offX, topY, s.z + offZ);
        dummy.rotation.set(0, s.rotY - 0.3, 0);
        dummy.scale.set(0.92, 0.92, 0.92);
        dummy.updateMatrix();
        loutroIM.setColorAt(loIdx,quarry);
        loutroIM.setMatrixAt(loIdx++, dummy.matrix);
      }
    });
    if (painted.length) {
      const mesh = new THREE.Mesh(mergeGeometries(painted, false), paintMat);
      mesh.name = `neighborhoods:kerameikos-painting:${tag}`;declareRole(mesh, { cull: 'standing' });
      mesh.castShadow = mesh.userData.castShadow = false;mesh.receiveShadow = true;mesh.userData.streetDetailMaxDist = 110;
      g.add(mesh);
    }
    // Share the parent tile's streaming range with the stelae. A
    // separate distance cut on the bases would leave floating memorials.
    for(const im of baseMeshes){delete im.userData.next;filterStaticInstances(im,.2)}
    for (const im of [...baseMeshes, steleIM, steleRecessIM, naiskosIM, lekythosIM, lekythosTrimIM, loutroIM]) {
      if (im) {
        im.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
        g.add(finalizeTileInstancedMesh(im, 1.5));
      }
    }
  }

  for(const {facing,n} of makes.values()){facing.count=n;filterStaticInstances(facing,.14,false,65);g.add(facing)}
  mountReliefs(g,reliefs);
  mountGraves(g,[...stones,...familyGraves(heightAt)],marble);

  // The family enclosures are built once in plotGeometry. Their former
  // second set of walls cut through several tombs and across the Dromos.
  // Keep weathered pieces at the inside corners of the actual plots,
  // leaving the threshold and the central burial bed clear.
  const rubbleGeos = [];
  for(const {cx,cz,ry,w,d} of burialPlots){
    const c=Math.cos(ry),s=Math.sin(ry);
    for(const side of [-1,1]){
      const r=.48+rnd()*.18;
      const count=2+Math.floor(rnd()*3);
      for(let i=0;i<count;i++){
        const u=side*(w*.5-1.05-.22*rnd()),v=-d*.5+1.01+i*.61;
        const x=cx+u*c+v*s,z=cz-u*s+v*c;
        const k=r*(i===0?1:.36+.39*rnd());
        const stone=boxGeo(k,k*.53,k*.76,0,0,0);
        stone.rotateX((rnd()-.5)*.45);
        stone.rotateZ((rnd()-.5)*.54);
        stone.rotateY(ry+rnd()*2);
        stone.translate(x,heightAt(x,z)+.04+k*.09,z);
        rubbleGeos.push(stone);
      }
    }
  }
  const rubbleMesh = new THREE.Mesh(mergeGeometries(rubbleGeos, false), marble);
  rubbleMesh.name = 'r43:kerameikos-pale-rubble';
  rubbleMesh.castShadow = false; rubbleMesh.userData.castShadow = false; rubbleMesh.receiveShadow = true;
  rubbleMesh.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
  g.add(rubbleMesh);
  return g;
}


/**
 * Archetype 7 (8th): Tall Narrow 2.5-Story Merchant Tenement (Synoikia).
 * Towering 8.6m silhouette with cantilevered wooden overhanging upper bays (probolai)
 * supported on angled timber struts, upper shaded timber loggia gallery, steep hipped roof & laundry line!
 */
function buildMerchantTenementArchetype() {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];
  const recesses = [];
  const cloths = [];

  const W = 7.4, L = 10.2;
  // Deep buried fieldstone foundation (top strictly at yFloor - 0.02) + cutout water-table dado & coping
  addCutoutBasePlinth(socles, W, L, 0.72, [
    { face: '+Z', pos: -W * 0.22, width: 1.56 },
    { face: '+Z', pos: W * 0.22, width: 1.92 },
  ]);

  // Ground story (y = 0.6..4.4)
  walls.push(boxGeo(W, 3.8, L, 0, 0.6 + 1.9, 0));
  addRecessedDoor(socles, wood, recesses, -W * 0.22, 0.72, L * 0.5, 1, 1.56, 2.38);
  addRecessedDoor(socles, wood, recesses, W * 0.22, 0.72, L * 0.5, 1, 1.92, 2.24);
  addTerracottaAwning(roofs, wood, { w: 5.6, d: 1.22, x: 0, y: 3.45, z: L * 0.5, dirZ: 1, struts: [-2.62, 2.78] });
  addSideWindow(socles, wood, recesses, W * 0.5, 2.55, 0, 1, 0.90, 0.98);

  // Cantilevered 2nd story (probolai) projecting +1.05m over street (+Z) & +0.75m over rear (-Z)
  const L2 = L + 1.80;
  const z2 = 0.15;
  const y2 = 4.4;
  const h2 = 3.1;
  walls.push(boxGeo(W + 0.56, h2, L2, 0, y2 + h2 * 0.5, z2));
  // Heavy timber cantilever deck beams & 4 angled timber struts supporting overhanging bays!
  wood.push(boxGeo(W + 0.72, 0.24, L2 + 0.18, 0, y2 + 0.04, z2));
  for (const bx of [-W * 0.38, -W * 0.12, W * 0.12, W * 0.38]) {
    wood.push(beamBetween([bx, y2 - 1.15, L * 0.5], [bx, y2 - 0.04, L * 0.5 + 1.02], 0.16, 0.16));
    wood.push(beamBetween([bx, y2 - 0.95, -L * 0.5], [bx, y2 - 0.04, -L * 0.5 - 0.72], 0.15, 0.15));
  }
  // 2nd story shuttered windows on overhanging bay faces
  addShutteredWindow(socles, wood, recesses, -W * 0.24, y2 + 1.65, z2 + L2 * 0.5, 1, 1.02, 1.12, true);
  addShutteredWindow(socles, wood, recesses, W * 0.24, y2 + 1.65, z2 + L2 * 0.5, 1, 1.02, 1.12, true);
  addShutteredWindow(socles, wood, recesses, 0, y2 + 1.65, z2 - L2 * 0.5, -1, 1.02, 1.12, true);
  addSideWindow(socles, wood, recesses, (W + 0.56) * 0.5, y2 + 1.65, z2, 1, 0.92, 1.04);
  addSideWindow(socles, wood, recesses, -(W + 0.56) * 0.5, y2 + 1.65, z2, -1, 0.92, 1.04);

  // 2.5-story attic & shaded upper timber loggia gallery (y = 7.5..9.2m)
  const y3 = y2 + h2;
  const h3 = 1.75;
  // Enclosed rear attic chamber + open-fronted shaded timber loggia on +Z street half
  walls.push(boxGeo(W + 0.56, h3, L2 * 0.62, 0, y3 + h3 * 0.5, z2 - L2 * 0.19));
  recesses.push(faceQuadZ(0, y3 + h3 * 0.5, z2 + L2 * 0.12 + 0.03, W * 0.92, h3 - 0.12, 1));
  // Open timber loggia pillars, architrave & slatted wooden railing at street edge
  const zLog = z2 + L2 * 0.5 - 0.12;
  wood.push(boxGeo(W + 0.68, 0.18, 0.18, 0, y3 + h3 - 0.08, zLog));
  wood.push(boxGeo(W + 0.60, 0.10, 0.10, 0, y3 + 0.88, zLog));
  for (const lx of [-W * 0.48, -W * 0.16, W * 0.16, W * 0.48]) {
    wood.push(boxGeo(0.16, h3, 0.16, lx, y3 + h3 * 0.5, zLog));
  }
  // Hanging neighborhood laundry line draped across the sunlit upper loggia!
  for(const side of [-1,1])wood.push(beamBetween(
    [side*W*.48,y3+h3-.25,zLog],[side*W*.438,y3+h3-.22,zLog+.26],.076,.076));
  addHangingLaundryLine(wood, cloths, {
    x0: -W * 0.44, z0: zLog + 0.24,
    x1: W * 0.44, z1: zLog + 0.24,
    y: y3 + h3 - 0.22,
  });

  // Steep hipped terracotta roof crowning the towering 2.5-story tenement + clay chimney
  addDetailedHipRoof(roofs, wood, {
    w: W + 0.60, len: L2 + 0.12, ridgeH: 2.15,
    x: 0, y: y3 + h3, z: z2, rotY: 0, overhang: 0.46,
  });
  if (fantasy) addClayChimneyPot(roofs,-W*.24,z2-L2*.22);

  // Reserve the complete overhang on the plan. At walking height the
  // closed doors and coping stop at the lower frontage. Keep the upper
  // envelope down to the lowest brace of the awning (3.45 - .78, plus
  // clearance for the timber). The projecting sill is a foot surface.
  const wall=mergeGeometries(walls, false);
  wall.userData.streetBay={lowerFront:L*.5+.22,underside:2.60};
  return {
    socle: mergeSocles(socles),
    wall,
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: cloths.length ? mergeGeometries(cloths, false) : null,
    vine: null,
  };
}

/**
 * Archetype 8 (9th): Open-Fronted Artisan Street Workshop (Ergasterion).
 * Wide timber-pillared street arcade with recessed shadowed smithy/pottery interior,
 * overhanging tiled porch awning, stacked clay vessels and a roof vent.
 */
function buildArtisanWorkshopArchetype() {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];
  const recesses = [];
  const cloths = [];

  const W = 10.2, L = 9.8;
  // Deep buried foundation + cutout water-table dado (entire front +Z open timber arcade & rear -Z door 100% unobstructed!)
  addCutoutBasePlinth(socles, W, L, 0.62, [
    { face: '+Z', pos: 0, width: W - 1.12, margin: 0.02 },
    { face: '-Z', pos: W * 0.18, width: 1.44 },
  ]);

  const hMain = 4.35;
  // Enclosed back & side workshop walls framing a wide open-fronted street arcade (+Z)
  walls.push(boxGeo(W, hMain, L * 0.62, 0, 0.6 + hMain * 0.5, -L * 0.19));
  walls.push(boxGeo(0.56, hMain, L * 0.38, -W * 0.5 + 0.28, 0.6 + hMain * 0.5, L * 0.31));
  walls.push(boxGeo(0.56, hMain, L * 0.38, W * 0.5 - 0.28, 0.6 + hMain * 0.5, L * 0.31));
  // Upper fascia wall beam above the open timber arcade
  walls.push(boxGeo(W, 1.05, 0.52, 0, 0.6 + hMain - 0.52, L * 0.5 - 0.26));

  // Deep recessed shadowed smithy/pottery interior behind the timber arcade
  recesses.push(faceQuadZ(0, 0.6 + 1.65, L * 0.12 + 0.04, W - 1.2, 3.25, 1));

  // Wide timber-pillared street arcade (4 stout timber pillars + heavy lintel + artisan work counter)
  const arcadeZ = L * 0.5 - 0.24;
  wood.push(boxGeo(W - 0.4, 0.26, 0.32, 0, 0.6 + hMain - 1.08, arcadeZ));
  for (const px of [-W * 0.38, -W * 0.13, W * 0.13, W * 0.38]) {
    wood.push(boxGeo(0.24, hMain - 1.10, 0.24, px, 0.6 + (hMain - 1.10) * 0.5, arcadeZ));
    socles.push(boxGeo(0.42, 0.28, 0.42, px, 0.74, arcadeZ));
  }
  // Streetfront artisan workbench & display shelf inside arcade
  wood.push(boxGeo(W * 0.46, 0.92, 0.88, -W * 0.18, 1.08, L * 0.34));

  // Overhanging pitched terracotta tiled porch awning projecting +2.3m over the street!
  // Solid fieldstone porch plinth underneath (top strictly at y = 0.60 = yFloor - 0.02, rooted -6.8m deep!)
  socles.push(boxGeo(W + 0.24, 7.40, 2.38, 0, 0.60 - 3.70, L * 0.5 + 1.15));
  addShedRoof(roofs, wood, {
    w: W + 0.3, d: 2.35, dropH: 0.78,
    x: 0, y: 0.6 + hMain - 1.12, z: L * 0.5 + 1.12, rotY: 0, overhang: 0.34,
  });
  const porchZ=L*.5+2.18,plate=.6+hMain-1.12+.115*.78/2.35-.175;
  wood.push(boxGeo(W*.94,.19,.19,0,plate,porchZ));
  for (const px of [-W * 0.44, 0, W * 0.44]) {
    wood.push(boxGeo(.16,plate-.58,.16,px,(plate+.58)/2,porchZ));
  }
  // Draped linen side-shade flap on one bay of the porch
  courtyardShade(wood,cloths,{w:W*.44,d:porchZ-arcadeZ+.10,x:W*.22,
    y:3.32,z:(porchZ+arcadeZ)/2,sag:.14,slope:.28});

  // The two porch jars are turned with the counter stock in arcade-stock.js.

  // The workshop uses a clay roof vent over its rear work area.
  addDetailedGableRoof(walls, roofs, wood, {
    w: L, len: W, ridgeH: 1.65,
    x: 0, y: 0.6 + hMain, z: 0, rotY: Math.PI / 2, overhang: 0.42,
  });
  if (fantasy) {
    roofs.push(copingGeo(1.05, 3.35, 1.05, -W * 0.30, 0.6 + hMain + 1.68, -L * 0.22));
    roofs.push(copingGeo(1.28, 0.26, 1.28, -W * 0.30, 0.6 + hMain + 3.38, -L * 0.22));
    recesses.push(boxGeo(0.76, 0.14, 0.76, -W * 0.30, 0.6 + hMain + 3.52, -L * 0.22));
  } else {
    addClayChimneyPot(roofs, -W*.30, -L*.22);
  }

  // Back & side shuttered windows + rear door (seated cleanly at yFloor = 0.62)
  addRecessedDoor(socles, wood, recesses, W * 0.18, 0.62, -L * 0.5, -1, 1.44, 2.32);
  addShutteredWindow(socles, wood, recesses, -W * 0.22, 2.65, -L * 0.5, -1, 0.96, 1.04, true);
  addSideWindow(socles, wood, recesses, W * 0.5, 2.65, -L * 0.18, 1, 0.90, 0.98);
  addSideWindow(socles, wood, recesses, -W * 0.5, 2.65, -L * 0.18, -1, 0.90, 0.98);

  return {
    socle: mergeSocles(socles),
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: cloths.length ? mergeGeometries(cloths, false) : null,
    vine: null,
  };
}

/**
 * Archetype 9 (10th): Grand Aristocratic Painted Peristyle Villa.
 * A speculative affluent court house with a broad entrance, vine arbor and hipped roofs.
 */
function buildPaintedVillaArchetype() {
  const W = 15.6, L = 16.4;
  const base = buildOikiaArchetype({
    W, L, hFront: 4.8, hBack: 7.8, hSide: 4.6, wingDepth: 3.6,
    peristyle: true, hipBack: true, hipFront: true, balcony: true, balconyPergola: false,
    shadeStyle: 'peristyle', chimney: true,
    skipFrontDoor: true, highDado: true,
    extraCutouts: [{ face: '+Z', pos: 0, width: 2.52 }],
  });

  const extraSocles = [base.socle];
  const extraWood = [base.wood];
  const extraRoofs = [base.roof];
  const extraRecesses = [base.recess];
  const vines = [];

  // Tall pale dressed limestone orthostates wrapping the lower 1.52m of the exterior perimeter ONLY
  // (cleanly cut out at front pedimented doorway & rear doorway — NEVER blocking doors or filling courtyard!)
  if (fantasy) addCutoutBasePlinth(extraSocles, W, L, 0.72, [
    { face: '+Z', pos: 0, width: 2.52, margin: 0.08 },
    { face: '-Z', pos: -W * 0.22, width: 1.40, margin: 0.20 },
  ], {
    skipFoundation: true,
    yBase: 1.12,
    dadoH: 1.44,
    copingH: 0.16,
    dadoOut: 0.10,
    copingOut: 0.19,
  });

  // The broad gateway is centered on +Z with its threshold at yFloor = 0.72.
  addPedimentedDoorway(extraSocles, extraWood, extraRecesses, 0, 0.72, L * 0.5 + 0.04, 1, 1.96, 2.86);

  // A smaller, higher opening above the street-side workroom, clear of
  // the dado, door pediment and projecting ends of the roof timbers.
  addShutteredWindow(extraSocles, extraWood, extraRecesses, -W*.262, 3.76, L*.5, 1, 1.08, .66);

  // Stand the arbor and its stone planters inside the villa court.
  // The two pitches above the side wing leave no level deck.
  addRooftopVinePergola(extraWood, extraSocles, vines, {
    w: 2.55, d: 3.34, x:fantasy ? -2.23 : -1.78, y:.69, z:.72,
  });

  return {
    socle: mergeSocles(extraSocles),
    wall: base.wall,
    roof: mergeGeometries(extraRoofs, false),
    wood: mergeGeometries(extraWood, false),
    recess: mergeGeometries(extraRecesses, false),
    cloth: base.cloth,
    vine: mergeGeometries(vines, false),
  };
}

/**
 * Archetype 10 (11th): Neighborhood Corner Hero-Shrine (Heroon) & Small Sanctuary Compound.
 * Walled stone temenos enclosure with a tiny pedimented Doric/prostyle shrine chapel,
 * carved marble/limestone altar, sacred vine corner, and terracotta roof!
 */
function buildHeroonShrineArchetype() {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];
  const recesses = [];
  const vines = [];

  const W = 9.6, L = 10.4;
  // Deep stone sanctuary platform foundation (top strictly at 0.66 = yFloor - 0.02) + cutout perimeter dado at front gateway
  addCutoutBasePlinth(socles, W, L, 0.68, [
    { face: '+Z', pos: 0, width: 2.60, margin: 0.12, sillDepth: .34 },
  ], { civic: true, dadoH: 0.28, copingH: 0.08 });

  // Walled temenos precinct enclosure (1.9m high plastered walls + terracotta coping + front gateway)
  const wallH = 1.95;
  const wy = 0.68 + wallH * 0.5;
  // Back wall (-Z) & side walls (-X, +X)
  walls.push(boxGeo(W, wallH, 0.44, 0, wy, -L * 0.5 + 0.22));
  walls.push(boxGeo(0.44, wallH, L, -W * 0.5 + 0.22, wy, 0));
  walls.push(boxGeo(0.44, wallH, L, W * 0.5 - 0.22, wy, 0));
  // Front temenos wall (+Z) split for a 2.8m ceremonial sanctuary entrance gateway
  walls.push(boxGeo(3.2, wallH, 0.44, -W * 0.5 + 1.6, wy, L * 0.5 - 0.22));
  walls.push(boxGeo(3.2, wallH, 0.44, W * 0.5 - 1.6, wy, L * 0.5 - 0.22));
  // Terracotta saddle coping crowning all temenos walls
  const cy = 0.68 + wallH + 0.10;
  roofs.push(copingGeo(W + 0.22, 0.20, 0.62, 0, cy, -L * 0.5 + 0.22));
  roofs.push(copingGeo(0.62, 0.20, L + 0.22, -W * 0.5 + 0.22, cy, 0));
  roofs.push(copingGeo(0.62, 0.20, L + 0.22, W * 0.5 - 0.22, cy, 0));
  roofs.push(copingGeo(3.3, 0.20, 0.62, -W * 0.5 + 1.6, cy, L * 0.5 - 0.22));
  roofs.push(copingGeo(3.3, 0.20, 0.62, W * 0.5 - 1.6, cy, L * 0.5 - 0.22));
  // Dressed limestone gate piers flanking the temenos entrance
  socles.push(boxGeo(0.64, wallH + 0.65, 0.64, -1.62, 0.68 + (wallH + 0.65) * 0.5, L * 0.5 - 0.22));
  socles.push(boxGeo(0.64, wallH + 0.65, 0.64, 1.62, 0.68 + (wallH + 0.65) * 0.5, L * 0.5 - 0.22));

  // Tiny pedimented Doric/prostyle Hero-Shrine chapel (naiskos) at back of precinct
  const shW = 4.6, shL = 5.2, shZ = -1.65;
  // 2-stepped stone crepidoma
  socles.push(boxGeo(shW + 0.85, 0.30, shL + 0.85, 0, 0.83, shZ));
  socles.push(boxGeo(shW + 0.40, 0.28, shL + 0.40, 0, 1.12, shZ));
  const yStylobate = 1.26;
  const colH = 3.25;
  // Plastered shrine cella + dark recessed cult doorway
  walls.push(boxGeo(shW - 0.55, colH, shL * 0.66, 0, yStylobate + colH * 0.5, shZ - shL * 0.16));
  recesses.push(faceQuadZ(0, yStylobate + 1.35, shZ + shL * 0.17 + 0.03, 1.48, 2.55, 1));
  wood.push(boxGeo(1.36, 2.48, 0.08, 0, yStylobate + 1.32, shZ + shL * 0.17 + 0.05));
  // 4 prostyle Doric stone columns across the front pronaos + capitals + stone entablature
  const zCol = shZ + shL * 0.5 - 0.28;
  for (const cx of [-shW * 0.44, -shW * 0.15, shW * 0.15, shW * 0.44]) {
    const col = ensureNonIndexed(new THREE.CylinderGeometry(0.17, 0.22, colH - 0.22, 7));
    col.translate(cx, yStylobate + (colH - 0.22) * 0.5, zCol);
    socles.push(col);
    socles.push(boxGeo(0.52, 0.16, 0.52, cx, yStylobate + colH - 0.08, zCol));
  }
  // Stone architrave & triglyph frieze band + pitched terracotta gable roof
  socles.push(boxGeo(shW + 0.22, 0.52, shL + 0.22, 0, yStylobate + colH + 0.26, shZ));
  addDetailedGableRoof(walls, roofs, wood, {
    w: shW + 0.24, len: shL + 0.24, ridgeH: 1.28,
    x: 0, y: yStylobate + colH + 0.52, z: shZ, rotY: 0, overhang: 0.36,
  });

  // Carved marble/limestone sacrificial altar centered in front of the shrine chapel!
  const altZ = 2.45;
  socles.push(boxGeo(1.75, 0.24, 1.35, 0, 0.80, altZ));
  socles.push(boxGeo(1.32, 0.92, 0.92, 0, 1.38, altZ));
  socles.push(boxGeo(1.56, 0.20, 1.12, 0, 1.94, altZ));
  // Sacred corner vine / olive-bough cluster inside the temenos
  addRooftopVinePergola(wood, roofs, vines, { w: 2.4, d: 2.2, x: -3.1, y: 0.65, z: 2.85 });

  return {
    socle: mergeSocles(socles),
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: null,
    vine: mergeGeometries(vines, false),
  };
}

/**
 * Archetype 11 (12th): Neighborhood Stone Fountain House (Krene) & Courtyard Well-Yard.
 * Colonnaded timber-and-stone public water portico with pitched terracotta roof,
 * carved stone water trough, cylindrical courtyard wellhead & clay water hydriai!
 */
function buildKreneFountainArchetype() {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];
  const recesses = [];

  const W = 8.4, L = 8.6;
  // Stone paved public fountain court foundation (top strictly at 0.70 = yFloor - 0.02, front forecourt 100% open!)
  addCutoutBasePlinth(socles, W, L, 0.72, [
    { face: '+Z', pos: 0, width: W - 0.40, margin: 0.05 },
  ], { civic: true, dadoH: 0.26, copingH: 0.08 });

  // Back & side springhouse walls enclosing the shaded water reservoir (-Z half)
  const pH = 3.65;
  const pD = 4.2;
  const pZ = -L * 0.5 + pD * 0.5 + 0.2;
  walls.push(boxGeo(W - 0.4, pH, 0.54, 0, 0.72 + pH * 0.5, -L * 0.5 + 0.47));
  walls.push(boxGeo(0.54, pH, pD, -W * 0.5 + 0.47, 0.72 + pH * 0.5, pZ));
  walls.push(boxGeo(0.54, pH, pD, W * 0.5 - 0.47, 0.72 + pH * 0.5, pZ));

  // Colonnaded timber-and-stone public water portico across front of springhouse
  const colZ = pZ + pD * 0.5 - 0.22;
  wood.push(boxGeo(W - 0.2, 0.26, 0.32, 0, 0.72 + pH - 0.14, colZ));
  for (const cx of [-W * 0.40, -W * 0.14, W * 0.14, W * 0.40]) {
    socles.push(boxGeo(0.46, 0.31, 0.46, cx, 0.845, colZ));
    const col = ensureNonIndexed(new THREE.CylinderGeometry(0.16, 0.20, pH - 0.46, 7));
    col.translate(cx, 0.98 + (pH - 0.46) * 0.5, colZ);
    socles.push(col);
    wood.push(boxGeo(0.42, 0.14, 0.42, cx, 0.72 + pH - 0.30, colZ));
  }

  // Pitched terracotta portico roof overhanging the draw-basin
  addDetailedGableRoof(walls, roofs, wood, {
    w: pD + 0.5, len: W, ridgeH: 1.38,
    x: 0, y: 0.72 + pH, z: pZ + 0.15, rotY: Math.PI / 2, overhang: 0.46,
  });

  // The back of the reservoir rests against the plaster return.
  // Set the draw lip back far enough to clear the column bases.
  const lip = colZ - .43, back = -L*.5+.865, span = W-1.46;
  const mid = (lip+back)*.5, depth = lip-back;
  for (const z of [lip,back]) socles.push(boxGeo(span,.95,.26,0,1.165,z));
  for (const sign of [-1,1]) {
    socles.push(boxGeo(.26,.95,depth-.26,sign*(span-.26)*.5,1.165,mid));
  }
  recesses.push(boxGeo(span-.50,.06,depth-.24,0,1.435,mid));
  for(const x of [-1.5,1.5]){
    socles.push(boxGeo(.43,.48,.28,x,2.06,back-.11));
    const pipe=new THREE.CylinderGeometry(.097,.124,.36,8,1,true);
    socles.push(ensureNonIndexed(pipe.rotateX(Math.PI/2).translate(x,2.04,back+.18)));
    const mouth=new THREE.RingGeometry(.054,.097,8);
    socles.push(ensureNonIndexed(mouth.translate(x,2.04,back+.36)));
    recesses.push(ensureNonIndexed(new THREE.CircleGeometry(.087,8).translate(x,2.04,back+.32)));
  }

  // Cut an open throat through the coping. The inner return carries
  // the viewer's eye down to the dark surface beneath the rope.
  const fixtures=[];
  function fixture(tag,pieces){
    const bounds=new THREE.Box3();
    for(const mesh of pieces){
      mesh.computeBoundingBox();
      bounds.union(mesh.boundingBox);
    }
    fixtures.push({tag,bounds});
  }
  const x=2.05,z=2.25, axle=2.38;
  const ring=[[.81,.68],[.81,.81],[.752,.86],[.721,1.50],[.762,1.53],
    [.762,1.61],[.734,1.64],[.55,1.64],[.512,1.61],[.512,.69]];
  const stone=new THREE.LatheGeometry(ring.map(([r,h])=>new THREE.Vector2(r,h)),14);
  socles.push(ensureNonIndexed(stone.translate(x,0,z)));
  const water=new THREE.CircleGeometry(.514,14);
  recesses.push(ensureNonIndexed(water.rotateX(-Math.PI/2).translate(x,.79,z)));

  // Timber windlass, axle, stops and descending line. The posts socket
  // in two stone shoes, leaving the dressed rim clear on both sides.
  fixture('court:well',[stone]);
  const posts=wood.length,shoes=socles.length;
  for(const sign of [-1,1]){
    const u=x+sign*.885;
    socles.push(boxGeo(.205,.256,.26,u,.809,z));
    wood.push(boxGeo(.126,1.89,.135,u,1.84,z));
  }
  wood.push(boxGeo(2.008,.134,.16,x,2.798,z));
  function spindle(u,y,r,length,segments=8){
    const rod=new THREE.CylinderGeometry(r,r,length,segments);
    wood.push(ensureNonIndexed(rod.rotateZ(Math.PI/2).translate(u,y,z)));
  }
  spindle(x,axle,.072,2.11);
  spindle(x,axle,.12,.42);
  for(const sign of [-1,1])spindle(x+sign*.218,axle,.157,.042);
  wood.push(ensureNonIndexed(new THREE.CylinderGeometry(.021,.021,1.62,5,1,true)
    .translate(x+.063,axle-.80,z+.119)));
  // Two handspikes through the end of the axle. The Greeks turned a windlass
  // hand over hand; a bent crank is not known before Roman times (Landels,
  // Engineering in the Ancient World).
  for(const [u,turn] of [[.985,.37],[1.029,.37+Math.PI/2]]){
    const bar=new THREE.CylinderGeometry(.018,.024,.68,6);
    wood.push(ensureNonIndexed(bar.rotateX(turn).translate(x+u,axle,z)));
  }
  fixture('court:windlass',wood.slice(posts).concat(socles.slice(shoes)));

  // The water jars themselves are painted ware, see COUNTER_JARS.
  for(const [,u,y,v] of COUNTER_JARS[11])if(y<1){
    const solid=[];
    addClayVessel(solid,u,y,v,.62);
    fixture('court:jar',solid);
  }

  // Stone bench with daylight beneath the slab and three bedding blocks.
  const seatX=-W*.5+.55;
  socles.push(boxGeo(.62,.148,3.2,seatX,1.17,2.1));
  for(const u of [-1.24,0,1.24])socles.push(boxGeo(.49,.42,.24,seatX,.895,2.1+u));
  fixture('court:bench',socles.slice(-4));

  // The first solid is the actual foundation, with a face at court
  // level. Use that for foot placement without climbing the furniture.
  const socle=mergeGeometries(socles,false);
  socle.userData.fixtures=fixtures;
  socle.userData.walkableTriangles=socles[0].attributes.position.count/3;

  return {
    socle,
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: null,
    vine: null,
  };
}

/**
 * Build a Joined Duplex Row-House Insula archetype (~16.2m x 10.6m):
 * Two contiguous Classical Attic courtyard oikiai sharing a party wall with staggered ridge heights,
 * streetfront workshop awning, overhanging wooden balcony, and interlocking terracotta rooflines.
 */
function buildDuplexInsulaArchetype() {
  const left = buildOikiaArchetype({
    partySide: 1, W: 8.2, L: 10.4, hFront: 3.9, hBack: 6.4, hSide: 3.7, wingDepth: 2.8,
    hipBack: true, streetBalcony: true, terracottaAwning: true, shadeStyle: 'corner', chimney: true,
  });
  const right = buildOikiaArchetype({
    partySide: -1, W: 8.2, L: 10.6, hFront: 3.5, hBack: 4.8, hSide: 3.4, wingDepth: 2.8,
    shopAwning: true, terraceFront: true, openSideWing: false, shadeStyle: 'courtyard', chimney: true,
  });
  const shift = (g, dx, dz) => {
    if (!g) return null;
    const c = g.clone();
    c.translate(dx, 0, dz);
    return c;
  };
  const mergePair = (a, b) => {
    const arr = [];
    if (a) arr.push(a);
    if (b) arr.push(b);
    return arr.length ? mergeGeometries(arr, false) : null;
  };
  return {
    socle: mergeSocles([shift(left.socle, -4.05, 0), shift(right.socle, 4.05, 0.2)]),
    wall: mergePair(shift(left.wall, -4.05, 0), shift(right.wall, 4.05, 0.2)),
    roof: mergePair(shift(left.roof, -4.05, 0), shift(right.roof, 4.05, 0.2)),
    wood: mergePair(shift(left.wood, -4.05, 0), shift(right.wood, 4.05, 0.2)),
    recess: mergePair(shift(left.recess, -4.05, 0), shift(right.recess, 4.05, 0.2)),
    cloth: mergePair(shift(left.cloth, -4.05, 0), shift(right.cloth, 4.05, 0.2)),
    vine: null,
  };
}

/**
 * Archetype 12 (13th): Stepped Split-Level Hillside House.
 * Specifically engineered for Melite, Koile & Acropolis slopes:
 * Front downhill wing at main floor + stepped middle courtyard + rear upper wing
 * raised +1.85m up the slope with its own parapet terrace, balcony & staggered terracotta roofs!
 */
function buildSplitLevelHillsideArchetype() {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];
  const recesses = [];
  const cloths = [];
  const vines = [];

  const W = 10.0, L = 12.6;
  // Deep buried fieldstone foundation + cutout water-table dado at front downhill door (+Z)
  addCutoutBasePlinth(socles, W, L, 0.72, [
    { face: '+Z', pos: -W * 0.20, width: 1.52 },
  ]);
  // Raised stone terrace plinth under rear upper wing (-Z half, top strictly at y = 2.60 = yRearDoor - 0.02!)
  const dB = 4.6, dF = 4.0;
  const backZ = -L * 0.5 + dB * 0.5;
  const frontZ = L * 0.5 - dF * 0.5;
  socles.push(boxGeo(W + 0.28, 1.92, dB + 0.28, 0, 2.60 - 0.96, backZ));
  // Upper rear wing water-table dado & coping cleanly cut out at the rear uphill doorway (yFloor = 2.62)!
  addCutoutBasePlinth(socles, W, dB, 2.62, [
    { face: '-Z', pos: W * 0.18, width: 1.44 },
  ], { skipFoundation: true, centerZ: backZ, dadoH: 0.28, copingH: 0.08 });

  // Front downhill wing (+Z: ground floor y=0.6..4.2, flat sun-terrace parapet + timber pergola)
  const hFront = 3.6;
  walls.push(boxGeo(W, hFront, dF, 0, 0.6 + hFront * 0.5, frontZ));
  const ty = 0.6 + hFront;
  walls.push(boxGeo(W, 0.85, 0.28, 0, ty + 0.42, L * 0.5 - 0.14));
  walls.push(boxGeo(0.28, 0.85, dF, -W * 0.5 + 0.14, ty + 0.42, frontZ));
  walls.push(boxGeo(0.28, 0.85, dF, W * 0.5 - 0.14, ty + 0.42, frontZ));
  const cap = fantasy ? socles : roofs;
  cap.push(boxGeo(W + 0.22, 0.14, 0.40, 0, ty + 0.90, L * 0.5 - 0.14));
  cap.push(boxGeo(0.40, 0.14, dF + 0.16, -W * 0.5 + 0.14, ty + 0.90, frontZ));
  cap.push(boxGeo(0.40, 0.14, dF + 0.16, W * 0.5 - 0.14, ty + 0.90, frontZ));
  addRooftopVinePergola(wood, roofs, vines, { w: 5.6, d: 2.6, x: 0.6, y: ty, z: frontZ });

  // Side wing (-X) and court wall (+X). The higher rear wing has its
  // own uphill door. No opening or landing faces this lower court.
  const midL = L - dF - dB;
  const courtZ = (dB - dF) * 0.5;
  walls.push(boxGeo(2.8, 4.4, midL + 0.4, -W * 0.5 + 1.4, 0.6 + 2.2, courtZ));
  addShedRoof(roofs, wood, {
    w: midL + 0.3, d: 2.8, dropH: 0.82,walls,wallRun:midL+.4,
    x: -W * 0.5 + 1.4, y: 5.0, z: courtZ, rotY: Math.PI / 2, overhang: 0.32,
  });
  walls.push(boxGeo(0.46, 2.5, midL + 0.3, W * 0.5 - 0.23, 0.6 + 1.25, courtZ));
  roofs.push(copingGeo(0.68, 0.20, midL + 0.4, W * 0.5 - 0.23, 3.20, courtZ));

  // Rear uphill wing (-Z: stepped +1.85m UP the slope, y=2.55..7.95m) + stone cornice + hipped roof + cantilevered balcony
  const hBack = 5.4;
  walls.push(boxGeo(W, hBack, dB, 0, 2.55 + hBack * 0.5, backZ));
  if (fantasy) socles.push(boxGeo(W + 0.24, 0.17, dB + 0.24, 0, 2.55 + hBack - 0.10, backZ));
  addDetailedHipRoof(roofs, wood, {
    w: dB, len: W, ridgeH: 1.55,
    x: 0, y: 2.55 + hBack, z: backZ, rotY: Math.PI / 2, overhang: 0.44,
  });
  if (fantasy) addClayChimneyPot(roofs,-W*.26,backZ-.3);
  addWoodenBalcony(wood, cloths, {
    w: 4.8, d: 1.25, x: 0.4, y: 2.55 + 2.85, z: backZ + dB * 0.5, dirZ: 1, pergola: false,
  });

  // Front street facade (+Z), rear uphill facade (-Z) & full side articulation (kills bare side walls in crop_08/09!)
  addRecessedDoor(socles, wood, recesses, -W * 0.20, 0.72, L * 0.5, 1, 1.52, 2.38);
  addTerracottaAwning(roofs, wood, { w: 2.6, d: 1.15, x: -W * 0.20, y: 3.38, z: L * 0.5, dirZ: 1 });
  addShutteredWindow(socles, wood, recesses, W * 0.22, 2.52, L * 0.5, 1, 0.98, 1.06, true);
  // Lower side windows & stone courtyard pilasters on both ±X flanks
  addSideWindow(socles, wood, recesses, -W * 0.5, 2.50, frontZ, -1, 0.92, 1.00);
  addSideWindow(socles, wood, recesses, W * 0.5, 2.50, frontZ, 1, 0.92, 1.00);
  addSideWindow(socles, wood, recesses, -W * 0.5, 2.55, courtZ, -1, 0.90, 0.98);
  if (fantasy) socles.push(boxGeo(0.60, 2.55, 0.44, W * 0.5 - 0.22, 0.6 + 1.28, courtZ));
  // Rear uphill door sits cleanly on the stepped upper plinth (+2.62m!) + timber stringcourse wrapping upper wing
  wood.push(boxGeo(W + 0.26, 0.18, dB + 0.24, 0, 2.55 + 2.85, backZ));
  addRecessedDoor(socles, wood, recesses, W * 0.18, 2.62, -L * 0.5, -1, 1.44, 2.30);
  addShutteredWindow(socles, wood, recesses, -W * 0.22, 4.45, -L * 0.5, -1, 0.96, 1.04, true);
  addShutteredWindow(socles, wood, recesses, -W * 0.24, 6.45, -L * 0.5, -1, 0.98, 1.06, true);
  addShutteredWindow(socles, wood, recesses, W * 0.24, 6.45, -L * 0.5, -1, 0.98, 1.06, true);
  addSideWindow(socles, wood, recesses, W * 0.5, 4.25, backZ, 1, 0.90, 1.00);
  addSideWindow(socles, wood, recesses, -W * 0.5, 4.25, backZ, -1, 0.90, 1.00);
  addSideWindow(socles, wood, recesses, W * 0.5, 6.25, backZ, 1, 0.90, 1.02);
  addSideWindow(socles, wood, recesses, -W * 0.5, 6.25, backZ, -1, 0.90, 1.02);

  return {
    socle: mergeSocles(socles),
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: cloths.length ? mergeGeometries(cloths, false) : null,
    vine: vines.length ? mergeGeometries(vines, false) : null,
  };
}

/**
 * Archetype 13 (14th): Narrow Corner Tower-House & Domed-Oven Bakery.
 * Compact 3-story 8.6m corner stone-and-plaster tower paired with a lower streetfront bakery wing
 * featuring an exterior domed clay beehive bread oven (klibanos) & timber bread counter!
 */
function buildTowerBakeryArchetype() {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];
  const recesses = [];
  const cloths = [];

  const W = 8.6, L = 9.4;
  // Deep buried foundation + cutout water-table dado at front bakery door (+Z) & rear door (-Z)
  addCutoutBasePlinth(socles, W, L, 0.72, [
    { face: '+Z', pos: -W * 0.22, width: 1.48 },
    { face: '-Z', pos: W * 0.22, width: 1.40 },
  ]);

  // Tall 3-story corner tower on -X / -Z quadrant (4.5 x 4.8m, 8.2m tall!)
  const tW = 4.5, tL = 4.8, tH = 8.2;
  const tx = -W * 0.5 + tW * 0.5;
  const tz = -L * 0.5 + tL * 0.5;
  walls.push(boxGeo(tW, tH, tL, tx, 0.6 + tH * 0.5, tz));
  // Shallow hipped terracotta roof crowning tower + chimney
  addDetailedHipRoof(roofs, wood, {
    w: tW, len: tL, ridgeH: 1.25,
    x: tx, y: 0.6 + tH, z: tz, rotY: 0, overhang: 0.42,
  });
  if (fantasy) addClayChimneyPot(roofs,tx-.8,tz-.6);
  // Upper lookout windows & timber floor stringcourse on tower
  wood.push(boxGeo(tW + 0.26, 0.18, tL + 0.26, tx, 0.6 + 4.8, tz));
  addShutteredWindow(socles, wood, recesses, tx, 0.6 + 6.5, tz + tL * 0.5, 1, 0.96, 1.08, true);
  addShutteredWindow(socles, wood, recesses, tx, 0.6 + 6.5, tz - tL * 0.5, -1, 0.96, 1.08, true);
  addSideWindow(socles, wood, recesses, tx - tW * 0.5, 0.6 + 6.5, tz, -1, 0.90, 1.02);
  addSideWindow(socles, wood, recesses, tx + tW * 0.5, 0.6 + 6.5, tz, 1, 0.90, 1.02);

  // Lower bakery wing spanning front (+Z) & east (+X) side
  const bH = 3.85;
  walls.push(boxGeo(W, bH, 4.6, 0, 0.6 + bH * 0.5, L * 0.5 - 2.3));
  walls.push(boxGeo(4.1, bH, 4.8, W * 0.5 - 2.05, 0.6 + bH * 0.5, -L * 0.5 + 2.4));
  addDetailedGableRoof(walls, roofs, wood, {
    w: 4.6, len: W, ridgeH: 1.32,
    x: 0, y: 0.6 + bH, z: L * 0.5 - 2.3, rotY: Math.PI / 2, overhang: 0.38,
  });
  addShedRoof(roofs, wood, {
    w: 4.8, d: 4.1, dropH: 0.92,walls,
    x: W * 0.5 - 2.05, y: 0.6 + bH, z: -L * 0.5 + 2.4, rotY: Math.PI / 2, overhang: 0.34,
  });

  // Exterior domed clay beehive bread oven (klibanos) projecting on +X side with deep-rooted hillside stone plinth!
  const ovX = W * 0.5 + 0.85, ovZ = -L * 0.16;
  const deck=1.44;
  socles.push(boxGeo(1.84,3.45,1.94,ovX,-.625,ovZ),
    boxGeo(1.89,.186,1.98,ovX,1.193,ovZ),
    boxGeo(1.95,.154,2.05,ovX,deck-.077,ovZ));
  const oven=bakeryChamber(ovX,ovZ,deck);

  // Streetfront bakery doorway, shuttered bread window, carved stone counter & pitched terracotta awning (ZERO flat brown boxes or floating pink strip in crop_08 left!)
  addRecessedDoor(socles, wood, recesses, -W * 0.22, 0.72, L * 0.5, 1, 1.48, 2.36);
  addShutteredWindow(socles, wood, recesses, W * 0.22, 2.52, L * 0.5, 1, 1.24, 1.10, true);
  addTerracottaAwning(roofs, wood, { w: 4.1, d: 1.35, x: W * 0.08, y: 3.36, z: L * 0.5, dirZ: 1 });
  // Sleek low limestone bakery display plinth flush with front water-table coping (yTop = 1.14m) + overhanging cedar bench plank
  // Its foot goes down into falling ground, so that no gap shows (B191).
  socles.push(boxGeo(2.35, 2.2, 0.56, W * 0.20, 0.04, L * 0.5 + 0.34));
  wood.push(boxGeo(2.48, 0.08, 0.64, W * 0.20, 1.18, L * 0.5 + 0.34));
  // Rear door & full ground-story side windows (eliminates blank lower side wall in crop_03 left!)
  addRecessedDoor(socles, wood, recesses, W * 0.22, 0.72, -L * 0.5, -1, 1.40, 2.28);
  addShutteredWindow(socles, wood, recesses, -W * 0.24, 2.52, -L * 0.5, -1, 0.94, 1.00, true);
  addSideWindow(socles, wood, recesses, -W * 0.5, 2.52, L * 0.25, -1, 0.92, 1.00);
  addSideWindow(socles, wood, recesses, -W * 0.5, 2.52, tz, -1, 0.94, 1.02);

  return {
    oven,
    ovenAt: ovX - 0.45,
    socle: mergeSocles(socles),
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: cloths.length ? mergeGeometries(cloths, false) : null,
    vine: null,
  };
}

// The triangles of a wall base up to x, and those that reach beyond it.
function splitAt(source,x){
  const p=source.attributes.position,parts=[[],[]];
  for(let i=0;i<p.count;i+=3)parts[+(Math.max(p.getX(i),p.getX(i+1),p.getX(i+2))>x)].push(i,i+1,i+2);
  return parts.map(list=>{
    const g=new THREE.BufferGeometry();
    for(const [name,a] of Object.entries(source.attributes)){
      const data=new a.array.constructor(list.length*a.itemSize);
      list.forEach((v,k)=>{for(let c=0;c<a.itemSize;c++)data[k*a.itemSize+c]=a.array[v*a.itemSize+c]});
      g.setAttribute(name,new THREE.BufferAttribute(data,a.itemSize,a.normalized));
    }
    g.userData={...source.userData};
    return g;
  });
}
// The block under an oven is plastered with the same clay as its dome.
function daubed(oven,base){
  const dome=ensureNonIndexed(oven),n=base.attributes.position.count,block=new THREE.BufferGeometry();
  for(const name of Object.keys(dome.attributes)){
    const size=dome.attributes[name].itemSize,own=base.attributes[name];
    if(name==='color')block.setAttribute(name,new THREE.BufferAttribute(new Float32Array(n*size).fill(1).map((v,i)=>[.30,.185,.105,1][i%size]),size));
    else block.setAttribute(name,own?.itemSize===size?own:new THREE.BufferAttribute(new Float32Array(n*size),size));
  }
  return mergeGeometries([dome,block],false);
}

/**
 * Archetype 14 (15th): Double-Wing L-Shaped Courtyard Compound with Arched Courtyard Gateway.
 * Asymmetric 2-wing residential compound framing a sunny walled corner courtyard entered through
 * a carved stone courtyard propylon gateway with pitched terracotta hood & double timber gates!
 */
function buildLCompoundArchetype() {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];
  const recesses = [];
  const cloths = [];
  const vines = [];

  const W = 12.6, L = 12.4;
  const dB = 4.6, hB = 6.5;
  const backZ = -L * 0.5 + dB * 0.5;
  const dW = 4.4, hW = 4.4;
  const westX = -W * 0.5 + dW * 0.5;
  const westL = L - dB;
  const westZ = L * 0.5 - westL * 0.5;
  const gateX = 2.1;
  const gateW = 2.45;
  const wicketZ = westZ - westL * 0.18;

  // Deep buried foundation + cutout water-table dado at BOTH front doors, rear door & east garden wicket gate!
  addCutoutBasePlinth(socles, W, L, 0.72, [
    { face: '+Z', pos: gateX, width: gateW, margin: 0.20, sillDepth: .44 },
    { face: '+Z', pos: westX, width: 1.48 },
    { face: '-Z', pos: -W * 0.22, width: 1.44 },
    { face: '+X', pos: wicketZ, width: 1.24, sillDepth: .34 },
  ]);

  // Tall 2-story North/Back wing (-Z, full width) + projecting stone cornice band
  walls.push(boxGeo(W, hB, dB, 0, 0.6 + hB * 0.5, backZ));
  if (fantasy) socles.push(boxGeo(W + 0.24, 0.17, dB + 0.24, 0, 0.6 + hB - 0.10, backZ));
  addDetailedGableRoof(walls, roofs, wood, {
    w: dB, len: W, ridgeH: 1.55,
    x: 0, y: 0.6 + hB, z: backZ, rotY: Math.PI / 2, overhang: 0.44,
  });
  if (fantasy) addClayChimneyPot(roofs,-W*.30,backZ-.3);
  addWoodenBalcony(wood, cloths, {
    w: 5.2, d: 1.25, x: 1.8, y: 0.6 + 3.45, z: backZ + dB * 0.5, dirZ: 1, pergola: true,
  });

  // 1.5-story West wing (-X) forming the L-shape
  walls.push(boxGeo(dW, hW, westL, westX, 0.6 + hW * 0.5, westZ));
  addDetailedHipRoof(roofs, wood, {
    w: dW, len: westL, ridgeH: 1.30,
    x: westX, y: 0.6 + hW, z: westZ, rotY: 0, overhang: 0.38,
  });

  // Sunlit Southeast corner courtyard enclosed by 2.55m plastered walls + terracotta saddle coping
  const wallH = 2.55;
  const wy = 0.6 + wallH * 0.5;
  const cy = 0.6 + wallH + 0.10;
  // East wall (+X): articulated with rhythmic dressed stone pilasters (tucked cleanly under coping) & recessed garden wicket gate
  walls.push(boxGeo(0.50, wallH, westL, W * 0.5 - 0.25, wy, westZ));
  roofs.push(copingGeo(0.74, 0.22, westL + 0.22, W * 0.5 - 0.25, cy, westZ));
  if (fantasy) for (const pz of [-westL * 0.38, westL * 0.36]) {
    socles.push(boxGeo(0.60, wallH - 0.04, 0.46, W * 0.5 - 0.24, 0.6 + (wallH - 0.04) * 0.5, westZ + pz));
  }
  recesses.push(faceQuadX(W * 0.5 + 0.02, 0.72 + 0.98, wicketZ, 1.24, 1.96, 1));
  wood.push(boxGeo(0.08, 1.88, 1.14, W * 0.5 + 0.04, 0.72 + 0.96, wicketZ));
  (fantasy ? socles : wood).push(boxGeo(0.38, 0.24, 1.66, W * 0.5 + 0.04, 0.72 + 2.04, wicketZ));
  // Front street wall flanking the double gate.
  const leftWallW = (gateX - gateW * 0.5) - (-W * 0.5 + dW);
  if (leftWallW > 0.3) {
    const lx = -W * 0.5 + dW + leftWallW * 0.5;
    walls.push(boxGeo(leftWallW, wallH, 0.50, lx, wy, L * 0.5 - 0.25));
    roofs.push(copingGeo(leftWallW + 0.2, 0.20, 0.72, lx, cy, L * 0.5 - 0.25));
  }
  const rightWallW = (W * 0.5) - (gateX + gateW * 0.5);
  if (rightWallW > 0.3) {
    const rx = gateX + gateW * 0.5 + rightWallW * 0.5;
    walls.push(boxGeo(rightWallW, wallH, 0.50, rx, wy, L * 0.5 - 0.25));
    roofs.push(copingGeo(rightWallW + 0.2, 0.20, 0.72, rx, cy, L * 0.5 - 0.25));
  }
  // Two jambs stand on the stone sill and receive a timber lintel.
  // Keep the double leaves recessed behind the projecting tiled hood.
  if (fantasy) {
    for (const sign of [-1,1])
      socles.push(boxGeo(.54,3.15,.72,gateX+sign*(gateW/2+.18),2.18,L/2-.20));
    socles.push(boxGeo(gateW+1.05,.40,.84,gateX,3.82,L/2-.20));
  } else {
    const head = 3.36, sill = .725, leafW = (gateW-.26)/2;
    const front = L/2;
    for (const sign of [-1,1]) {
      const x = gateX+sign*leafW/2;
      wood.push(boxGeo(.24,head-sill,.38,gateX+sign*(gateW/2-.01),(head+sill)/2,front-.012));
      for (let j=0;j<5;j++)
        wood.push(boxGeo(leafW/5-.009,2.50,.029,x+(j-2)*leafW/5,2,front-.059));
      for (const y of [1.28,2.74])
        wood.push(boxGeo(leafW-.035,.108,.065,x,y,front-.017));
    }
    wood.push(
      boxGeo(gateW+.61,.30,.58,gateX,head+.15,front-.12),
      boxGeo(gateW+.85,.30,.15,gateX,head+.45,front-.08),
    );
  }
  addDetailedGableRoof(walls, roofs, wood, {
    w: 1.55, len: gateW + 1.18, ridgeH: 0.66,
    x: gateX, y: 0.6 + 3.36, z: L * 0.5 - 0.20, rotY: Math.PI / 2, overhang: 0.26,
  });
  recesses.push(faceQuadZ(gateX, 0.72 + 1.32, L * 0.5 - 0.16, gateW - 0.15, 2.64, 1));
  wood.push(boxGeo(gateW - 0.26, 2.56, 0.10, gateX, 0.72 + 1.26, L * 0.5 - 0.12)); // down into the sill, or daylight shows under the leaves

  // Vine arbor inside the L-shaped court.
  addRooftopVinePergola(wood, roofs, vines, { w: 4.2, d: 3.4, x: 2.2, y: 0.69, z: westZ - 0.6 });

  // Facade windows, doors, timber stringcourse & full side articulation (zero blank walls on any rotation!)
  wood.push(boxGeo(W + 0.26, 0.18, dB + 0.24, 0, 0.6 + 3.45, backZ));
  addRecessedDoor(socles, wood, recesses, westX, 0.72, L * 0.5, 1, 1.48, 2.34);
  addShutteredWindow(socles, wood, recesses, westX, 3.45, L * 0.5, 1, 0.96, 1.04, true);
  addRecessedDoor(socles, wood, recesses, -W * 0.22, 0.72, -L * 0.5, -1, 1.44, 2.30);
  addShutteredWindow(socles, wood, recesses, W * 0.24, 2.55, -L * 0.5, -1, 0.96, 1.04, true);
  addShutteredWindow(socles, wood, recesses, -W * 0.26, 5.25, -L * 0.5, -1, 0.98, 1.06, true);
  addShutteredWindow(socles, wood, recesses, W * 0.26, 5.25, -L * 0.5, -1, 0.98, 1.06, true);
  addSideWindow(socles, wood, recesses, -W * 0.5, 2.65, westZ - 1.2, -1, 0.92, 1.00);
  addSideWindow(socles, wood, recesses, -W * 0.5, 2.65, westZ + 1.6, -1, 0.92, 1.00);
  addSideWindow(socles, wood, recesses, -W * 0.5, 2.65, backZ, -1, 0.92, 1.00);
  addSideWindow(socles, wood, recesses, -W * 0.5, 5.25, backZ, -1, 0.92, 1.02);
  addSideWindow(socles, wood, recesses, W * 0.5, 2.65, backZ, 1, 0.92, 1.00);
  addSideWindow(socles, wood, recesses, W * 0.5, 5.25, backZ, 1, 0.92, 1.02);

  return {
    socle: mergeSocles(socles),
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: cloths.length ? mergeGeometries(cloths, false) : null,
    vine: vines.length ? mergeGeometries(vines, false) : null,
  };
}

/**
 * Archetype 15 (16th): Colonnaded Pastas Loggia Townhouse.
 * Classic Athenian/Olynthos pastas plan with a full-width recessed 2-story colonnaded loggia
 * across the sunny front facade (stone columns below, timber gallery above) & hipped roof!
 */
function buildPastasLoggiaArchetype() {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];
  const recesses = [];
  const cloths = [];

  const W = 11.2, L = 11.6;
  // Deep buried foundation + cutout water-table dado (entire front +Z pastas colonnade & rear -Z door 100% open!)
  addCutoutBasePlinth(socles, W, L, 0.72, [
    { face: '+Z', pos: 0, width: W - 1.36, margin: 0.02 },
    { face: '-Z', pos: -W * 0.24, width: 1.44 },
  ]);

  const hTotal = 6.7;
  const logD = 2.15;
  const mainD = L - logD;
  const mainZ = -L * 0.5 + mainD * 0.5;

  // The projecting stone cornice belongs to the alternate skyline.
  walls.push(boxGeo(W, hTotal, mainD, 0, 0.6 + hTotal * 0.5, mainZ));
  if (fantasy) socles.push(boxGeo(W + 0.24, 0.17, mainD + 0.24, 0, 0.6 + hTotal - 0.10, mainZ));
  // Flanking projecting side antae walls framing the 2-story loggia
  walls.push(boxGeo(0.68, hTotal, logD, -W * 0.5 + 0.34, 0.6 + hTotal * 0.5, L * 0.5 - logD * 0.5));
  walls.push(boxGeo(0.68, hTotal, logD, W * 0.5 - 0.34, 0.6 + hTotal * 0.5, L * 0.5 - logD * 0.5));
  // Upper loggia floor slab & exposed timber ceiling joists (NO giant flat recess wallpaper slabs — real plastered wall + recessed doors & windows!)
  const yMid = 0.6 + 3.45;
  const backFaceZ = L * 0.5 - logD;
  wood.push(boxGeo(W - 0.4, 0.24, logD + 0.14, 0, yMid, L * 0.5 - logD * 0.5));
  // Keep the joists clear of the two returns. Their spacing is
  // illustrative, with short spans between the wall and front bearer.
  const joists = fantasy ? [-W*.36,-W*.12,W*.12,W*.36]
    : Array.from({length:16},(_,j)=>(j-7.5)*.62);
  for (const jx of joists) {
    wood.push(boxGeo(0.13, 0.15, logD, jx, yMid - 0.16, L * 0.5 - logD * 0.5));
    wood.push(boxGeo(0.13, 0.15, logD, jx, 0.6 + hTotal - 0.24, L * 0.5 - logD * 0.5));
  }

  // Timber at both levels. The lower posts bear on stone pads.
  // The continuous beam meets the joist undersides and the two returns.
  const colZ = L * 0.5 - 0.32;
  const beamTop = yMid-.235, beamBottom = beamTop-.245;
  if (!fantasy) wood.push(boxGeo(W-1.08,beamTop-beamBottom,.26,0,(beamTop+beamBottom)/2,colZ));
  for (const cx of [-W * 0.34, -W * 0.11, W * 0.11, W * 0.34]) {
    socles.push(boxGeo(0.44, 0.24, 0.44, cx, 0.78, colZ));
    if (fantasy) {
      const col = ensureNonIndexed(new THREE.CylinderGeometry(0.16, 0.20, 3.08, 6, 1, true));
      col.translate(cx, 0.90 + 1.54, colZ);
      socles.push(col);
      socles.push(boxGeo(0.46, 0.16, 0.46, cx, yMid - 0.12, colZ));
    } else {
      wood.push(boxGeo(.22,beamBottom-.90,.22,cx,(beamBottom+.90)/2,colZ));
    }
    // Upper gallery timber posts
    wood.push(boxGeo(0.16, 3.08, 0.16, cx, yMid + 1.62, colZ));
  }
  // Upper loggia timber architrave, handrail & mid-rail (NO clipping blue eave cloth strip in crop_08!)
  wood.push(boxGeo(W - 0.2, 0.24, 0.26, 0, 0.6 + hTotal - 0.14, colZ));
  wood.push(boxGeo(W - 1.3, 0.10, 0.10, 0, yMid + 1.02, colZ));
  wood.push(boxGeo(W - 1.3, 0.08, 0.08, 0, yMid + 0.52, colZ));

  // Wide hipped terracotta roof covering the entire block + loggia + twin chimneys
  addDetailedHipRoof(roofs, wood, {
    w: W, len: L, ridgeH: 1.92,
    x: 0, y: 0.6 + hTotal, z: 0, rotY: 0, overhang: 0.46,
  });
  if (fantasy) addClayChimneyPot(roofs,-W*.28,-L*.18);

  // Articulated recessed ground pastas doorway + flanking shuttered windows + 2nd-story gallery doorway & windows!
  addRecessedDoor(socles, wood, recesses, 0, 0.72, backFaceZ, 1, 1.64, 2.46);
  addShutteredWindow(socles, wood, recesses, -W * 0.28, 2.38, backFaceZ, 1, 0.96, 1.04, true);
  addShutteredWindow(socles, wood, recesses, W * 0.28, 2.38, backFaceZ, 1, 0.96, 1.04, true);
  addRecessedDoor(socles, wood, recesses, 0, yMid + 0.10, backFaceZ, 1, 1.32, 2.22);
  addShutteredWindow(socles, wood, recesses, -W * 0.28, yMid + 1.55, backFaceZ, 1, 0.94, 1.02, true);
  addShutteredWindow(socles, wood, recesses, W * 0.28, yMid + 1.55, backFaceZ, 1, 0.94, 1.02, true);
  // Full rear (-Z) & both side (±X) ground + upper articulation (kills blank walls in 05/07/12!)
  wood.push(boxGeo(W + 0.26, 0.18, 0.20, 0, yMid, -L * 0.5 - 0.06));
  addRecessedDoor(socles, wood, recesses, -W * 0.24, 0.72, -L * 0.5, -1, 1.44, 2.28);
  addShutteredWindow(socles, wood, recesses, W * 0.24, 2.48, -L * 0.5, -1, 0.96, 1.04, true);
  addShutteredWindow(socles, wood, recesses, -W * 0.24, 5.45, -L * 0.5, -1, 1.00, 1.06, true);
  addShutteredWindow(socles, wood, recesses, W * 0.24, 5.45, -L * 0.5, -1, 1.00, 1.06, true);
  addSideWindow(socles, wood, recesses, W * 0.5, 2.48, mainZ, 1, 0.92, 1.00);
  addSideWindow(socles, wood, recesses, -W * 0.5, 2.48, mainZ, -1, 0.92, 1.00);
  addSideWindow(socles, wood, recesses, W * 0.5, 5.45, mainZ, 1, 0.92, 1.02);
  addSideWindow(socles, wood, recesses, -W * 0.5, 5.45, mainZ, -1, 0.92, 1.02);

  return {
    socle: mergeSocles(socles),
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: cloths.length ? mergeGeometries(cloths, false) : null,
    vine: null,
  };
}

/**
 * Continuous Hillside Contour Retaining Walls (`analemmata`) & Connecting Stone Stair Flights.
 * Traces topographic elevation contours (82m, 90m, 98m, 106m, 114m) across Melite, Kollytos,
 * Kydathenaion, and the Areopagus/Acropolis flanks, tying neighboring hillside houses together
 * with stepped horizontal dressed-limestone terrace walls, overhanging coping stones & stairways!
 */
function planHillsideContours(foundations,terraces,stairs,houses,doors) {
  const contours = [82, 86, 90, 94, 98, 106, 114];
  const step = 12;
  const xMin = -720, xMax = 564;
  const zMin = -564, zMax = 516;
  const nx = Math.floor((xMax - xMin) / step);
  const nz = Math.floor((zMax - zMin) / step);

  // Precompute terrain heights once on the 12m grid (~9,600 samples, < 5ms)
  const hGrid = new Float32Array((nx + 1) * (nz + 1));
  for (let iz = 0; iz <= nz; iz++) {
    const z = zMin + iz * step;
    for (let ix = 0; ix <= nx; ix++) {
      const x = xMin + ix * step;
      hGrid[iz * (nx + 1) + ix] = heightAt(x, z);
    }
  }

  const {add,walls:planned,flights:plannedFlights}=fitContours(foundations,terraces,stairs,atticaGround);
  let segCounter = 0;

  for (const elev of contours) {
    for (let iz = 0; iz < nz; iz++) {
      const z0 = zMin + iz * step;
      const z1 = z0 + step;
      const row0 = iz * (nx + 1);
      const row1 = (iz + 1) * (nx + 1);
      for (let ix = 0; ix < nx; ix++) {
        const h00 = hGrid[row0 + ix];
        const h10 = hGrid[row0 + ix + 1];
        const h11 = hGrid[row1 + ix + 1];
        const h01 = hGrid[row1 + ix];
        const minH = Math.min(h00, h10, h11, h01);
        const maxH = Math.max(h00, h10, h11, h01);
        if (elev < minH || elev > maxH) continue;

        const x0 = xMin + ix * step;
        const x1 = x0 + step;
        const pts = [];
        const interp = (a, b, xa, za, xb, zb) => {
          const da = a - elev, db = b - elev;
          if ((da <= 0 && db > 0) || (da > 0 && db <= 0)) {
            const t = da / (da - db);
            pts.push([xa + (xb - xa) * t, za + (zb - za) * t]);
          }
        };
        interp(h00, h10, x0, z0, x1, z0);
        interp(h10, h11, x1, z0, x1, z1);
        interp(h11, h01, x1, z1, x0, z1);
        interp(h01, h00, x0, z1, x0, z0);
        if (pts.length < 2) continue;

        const [ax, az] = pts[0];
        const [bx, bz] = pts[1];
        const segLen = Math.hypot(bx - ax, bz - az);
        if (segLen < 3.0) continue;

        const mx = (ax + bx) * 0.5;
        const mz = (az + bz) * 0.5;
        if (!isInsideThemistocleanWall(mx, mz)) continue;
        if (isWater(mx, mz) || isCivicOrWaterExcluded(mx, mz, 3.0) || isV6MonumentExcluded(mx, mz, 2.0)) continue;
        // Intermediate 86m & 94m contour terraces specifically enrich the upper-right V3 Acropolis NW lower flank!
        if ((elev === 86 || elev === 94) && !(mx > -260 && mx < 80 && mz > -280 && mz < -40)) continue;
        // HARD EXCLUSION: Theatre of Dionysus & Sanctuary (V6 wooden koilon!) + Acropolis sheer bedrock cliffs + V4 foreground
        if (mx > 25 && mx < 175 && mz > 40 && mz < 195) continue;
        if (mx > -175 && mx < 260 && mz > -150 && mz < 175 && elev > 88) continue;
        if (Math.hypot(mx - (-348), mz - (-478)) < 26.0) continue;

        // NOTE: slopeAt() returns (1 - ny) = 1 - cos(theta), so 7°..38° hillside = 0.008..0.22!
        const sl = slopeAt(mx, mz, 4.0);
        if (sl < 0.008 || sl > 0.24) continue;
        // The level grounds of sanctuaries and courts have walls of their own.
        if(!fantasy&&!oldPlan&&cityPlan().sites.some(s=>s.at&&overlap({x:mx,z:mz,yaw:-Math.atan2(bz-az,bx-ax),w:segLen/2+.4,d:.6},{...s,w:s.w+.5,d:s.d+.5})))continue;
        const roadInfo = queryRoadReserve(mx, mz);
        if (roadInfo.clearance < 3.2) continue;

        // Orient retaining wall along contour with battered face (+Z) pointing downhill
        const dhx = heightAt(mx + 3.0, mz) - heightAt(mx - 3.0, mz);
        const dhz = heightAt(mx, mz + 3.0) - heightAt(mx, mz - 3.0);
        let tx = (bx - ax) / segLen;
        let tz = (bz - az) / segLen;
        // Normal to tangent (tx, tz) is (-tz, tx)
        if ((-tz) * (-dhx) + tx * (-dhz) < 0) {
          tx = -tx;
          tz = -tz;
        }
        const rotY = -Math.atan2(tz, tx);
        segCounter++;
        add(mx,elev,mz,rotY,segLen+.65,sl>=.018&&segCounter%6===0&&roadInfo.clearance>5);
      }
    }
  }

  const plots=(walls,flights)=>walls.map(({x,z,rotY,len})=>({
    cx:x+.075*Math.sin(rotY),cz:z+.075*Math.cos(rotY),rotY,halfW:len*.52,halfD:.505,exposure:.76,
  })).concat(flights.map(({x,z,rotY})=>({cx:x+2.64*Math.sin(rotY),cz:z+2.64*Math.cos(rotY),rotY,halfW:1.27,halfD:2.12})));
  // `bases` is the ground the plan keeps for them, `footings` what is built on.
  const {walls:wallSegs,flights:stairFlights}=builtContours(planned,plannedFlights,foundations.concat(stairs,
    terraces.map(t=>({cx:t.x,cz:t.z,rotY:t.rotY,halfW:t.scaleX*.54,halfD:t.scaleZ*.54}))),atticaGround);
  const bases=plots(planned,plannedFlights);
  if(!fantasy&&!oldPlan){
    // Laid out beforehand: tools/bank-walls.mjs.
    if(planning.on)planning.found=bankPlan(wallSegs);
    else for(const w of bankWalls())wallSegs.push(...terraceLengths(w));
  }
  const footings=plots(wallSegs,stairFlights);
  // Steep earth between the houses that the levels above leave bare.
  function bankPlan(standing){
    const home=groundBoxes(),shut=groundBoxes(),around=new Map(),cell=v=>Math.floor(v/8);
    for(const b of houses){home.add({...b,halfW:b.halfW-.12,halfD:b.halfD-.12});if(b.halfW>2.4)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const p=[cell(b.cx)+i,cell(b.cz)+j];around.set(p[0]*4096+p[1],p)}}
    const own=new Set(houses),grow=(b,r)=>shut.add({...b,halfW:b.halfW+r,halfD:b.halfD+r});
    for(const b of foundations)if(!own.has(b))grow(b,.6);
    for(const b of stairs)grow(b,1.1);
    for(const t of terraces)grow({cx:t.x,cz:t.z,rotY:t.rotY,halfW:t.scaleX*.54,halfD:t.scaleZ*.54},.5);
    for(const d of doors)shut.add({cx:d.x+1.6*Math.sin(d.yaw),cz:d.z+1.6*Math.cos(d.yaw),rotY:d.yaw,halfW:d.width/2+.8,halfD:2.4});
    for(const b of plots(standing,stairFlights))grow(b,1.2);
    const line=(p,q,r)=>shut.add({cx:(p[0]+q[0])/2,cz:(p[1]+q[1])/2,rotY:Math.atan2(p[1]-q[1],q[0]-p[0]),halfW:Math.hypot(q[0]-p[0],q[1]-p[1])/2+r,halfD:r});
    for(const {width,pts} of residentialPaths)for(let i=1;i<pts.length;i++)line(pts[i-1],pts[i],width/2+.55);
    for(const b of cityPlan().blocks)for(const [p,q] of b.walls??[])line(p,q,.8);
    for(const f of footways())shut.add({cx:f.x,cz:f.z,rotY:f.yaw,halfW:f.w+.5,halfD:f.d+.5});
    const kept=new Map(),closed=(x,z)=>{
      const k=Math.round(x*5)*65536+Math.round(z*5);let c=kept.get(k);
      if(c===undefined)kept.set(k,c=!!shut.hit(x,z)||!isInsideThemistocleanWall(x,z)||queryRoadReserve(x,z).clearance<1.6||isWater(x,z)||isCivicOrWaterExcluded(x,z,3)||isV6MonumentExcluded(x,z,2)||
        x>25&&x<175&&z>40&&z<195||x>-175&&x<260&&z>-150&&z<175&&atticaGround(x,z)>88||Math.hypot(x+348,z+478)<26||cityPlan().sites.some(q=>q.at&&overlap({x,z,yaw:0,w:.7,d:.7},{...q,w:q.w+.5,d:q.d+.5})));
      return c;
    };
    return planBankTerraces({around:around.values(),ground:atticaGround,house:(x,z)=>!!home.hit(x,z),closed});
  }
  // As solid as they look, up to the top of the coping. The upper tread of a
  // flight lies one rise below it, so whoever climbs the steps can still cross.
  const solids=wallSegs.map(({x,y,z,rotY,len,deep=1})=>({cx:x+.04*Math.sin(rotY),cz:z+.04*Math.cos(rotY),rotY,
    halfW:len*.52,halfD:.52*deep,minY:y-2.5,maxY:y+.95}));
  return {wallSegs,stairFlights,bases,footings,solids};
}

function buildHillsideContourTerraces(socleMat,{wallSegs,stairFlights}){
  const group = new THREE.Group();
  group.name = 'athens-hillside-contour-terraces';
  // Unit-length battered dressed-limestone contour retaining wall with overhanging chamfered coping (4x4 spatial tiles)
  let contourTileMeshes = 0;
  if (wallSegs.length > 0) {
    // Return the battered face into the end stones wherever the wall
    // stops at a lane. A detached sloping sheet leaves an open joint.
    // Hew at a representative span before reducing to the unit length
    // used by the instances. Cutting at unit scale would turn centimetre
    // chips into half-metre wedges on a long wall.
    const span=8;
    const wall=hewnHouseGeometry(boxGeo(span,3.27,.78,0,-.915,-.04),{seed:142});
    const corners=wall.attributes.position;
    for(let i=0;i<corners.count;i++){
      const depth=.77+.24*(.72-corners.getY(i))/3.27;
      corners.setZ(i,-.43+(corners.getZ(i)+.43)*depth/.78);
    }
    wall.computeVertexNormals();
    const capping=hewnHouseGeometry(mergeGeometries([
      boxGeo(span*1.02,.18,.96,0,.78,.02),
      boxGeo(span*1.04,.10,1.04,0,.90,.04),
    ],false),{seed:189});
    const wallGeo=mergeGeometries([wall,capping],false).scale(1/span,1,1);
    // Only the longitudinal faces and cap tops use X for their UV
    // width. Bring their charts back into the same units as the mesh.
    const chart=wallGeo.attributes.hew;
    for(let i=0;i<chart.count;i++)if(chart.getX(i)>span-.01)chart.setX(i,chart.getX(i)/span);
    const dummy = new THREE.Object3D();
    for (const { tag, entries } of partitionSpatialTiles(wallSegs, (s) => s.x, (s) => s.z, false, 2)) {
      const wallIM = new THREE.InstancedMesh(wallGeo, socleMat, entries.length);
      wallIM.name = `neighborhoods:contour-walls:${tag}`;
      wallIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      entries.forEach(({ item: s }, i) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.set(s.len, 1.0, s.deep??1.0);
        dummy.updateMatrix();
        wallIM.setMatrixAt(i, dummy.matrix);
      });
      group.add(finishStreetStone(wallIM));
      contourTileMeshes++;
    }
  }

  // Fourteen 30 cm treads, scaled vertically to the actual slope.
  if (stairFlights.length > 0) {
    const sParts = [];
    const steps = 14;
    const sw = 2.05;
    const totalH = 2.65;
    const totalRun = 4.20;
    const stepD = totalRun / steps;
    const yBot = -totalH - 0.95;
    for (let i = 0; i < steps; i++) {
      const topY = -(i / steps) * totalH;
      const h = topY - yBot;
      const zPos = 0.54 + (i + 0.5) * stepD;
      // Bed the back of each tread under the one above it. Both edges
      // lose material, so two opposing bevels can expose the earth
      // through the tread sampler's steep-face cutoff at the old join.
      const key=i===0?0:.036;
      sParts.push(boxGeo(sw,h,stepD+.02+key,0,topY-h*.5,zPos-key*.5));
    }
    // Flanking stepped limestone cheek walls descending cleanly along the flight
    const nCheek = 4;
    const cheekSegD = totalRun / nCheek;
    for (let ci = 0; ci < nCheek; ci++) {
      const cTopY = -(ci / nCheek) * totalH + 0.20;
      const cH = cTopY - yBot;
      const cZ = 0.54 + (ci + 0.5) * cheekSegD;
      for (const sx of [-1, 1]) {
        sParts.push(boxGeo(0.24, cH, cheekSegD + 0.04, sx * (sw * 0.5 + 0.12), cTopY - cH * 0.5, cZ));
      }
    }
    // Restrict wear at the treads to the overlap with the next rise.
    const stairGeo=mergeGeometries([
      hewnHouseGeometry(mergeGeometries(sParts.slice(0,steps),false),{seed:713,quality:.22}),
      hewnHouseGeometry(mergeGeometries(sParts.slice(steps),false),{seed:482,quality:.73}),
    ],false);
    const dummy = new THREE.Object3D();
    for (const { tag, entries } of partitionSpatialTiles(stairFlights, (f) => f.x, (f) => f.z, false, 2)) {
      const stairIM = new THREE.InstancedMesh(stairGeo, socleMat, entries.length);
      stairIM.name = `neighborhoods:entry-stairs-contour:${tag}`;
      declareRole(stairIM, { cull: 'standing' });
      stairIM.userData.walkable = true;
      stairIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      entries.forEach(({ item: f }, i) => {
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(0, f.rotY, 0);
        dummy.scale.set(1.0, f.scaleY, 1.0);
        dummy.updateMatrix();
        stairIM.setMatrixAt(i, dummy.matrix);
      });
      group.add(finishStreetStone(stairIM));
      contourTileMeshes++;
    }
  }

  return { group, wallCount: wallSegs.length, stairCount: stairFlights.length, tileMeshes: contourTileMeshes };
}

// Closed storage doors in the exposed lower storeys. The planks stand
// just proud of the battered masonry, inside the dressed stone reveal.
function buildBasementCellarDoorGeo() {
  const sill=hewnHouseGeometry(boxGeo(1.54,.39,.49,0,-2.055,.08),{seed:376,quality:.35});
  const chart=sill.attributes.hew;
  for(let i=0;i<chart.count;i++)chart.setZ(i,2);
  const stone = [boxGeo(1.56,.28,.54,0,-.14,-.095)];
  const wood = [];
  for(const side of [-1,1]){
    stone.push(boxGeo(.215,1.58,.50,side*.6175,-1.07,-.105));
    wood.push(boxGeo(.96,.093,.052,0,-1.07+.48*side,.088));
  }
  for(let j=0;j<6;j++)wood.push(boxGeo(.153,1.534,.051,(j-2.5)*.16,-1.07,.042+.002*Math.sin(4*j)));
  return {
    stone: mergeGeometries([sill,hewnHouseGeometry(mergeGeometries(stone,false),{seed:238})],false),
    wood: mergeGeometries(wood, false),
    recess: faceQuadZ(0,-1.07,.015,1.02,1.58,1),
  };
}

// Authentic human-scale Classical Greek exterior stair geometry constants & discrete ergonomic tiers
const STAIR_STEP_RISE = 0.185;
const STAIR_STEP_TREAD = 0.31;
const STAIR_TOP_LANDING_D = 0.36;
const STAIR_BASE_WIDTH = 1.88;
const STAIR_CHEEK_W = 0.18;
// A turned hillside flight can lose another 1.56 local metres at
// the back of its downhill cheek, well behind the surveyed last step.
const stairSkirtDepth = (sideAccess) => sideAccess ? 2.90 : 1.15;
const STAIR_TIERS = [1, 2, 3, 4, 6, 9, 12, 16, 22, 30];

// Short flights at conjectural infill entrances share narrow approaches.
// Fit the fixed upper landings in metres, independent of route ordering.
// The turned flight also reserves a landing out of its available run.
// Counts, pitches and junctions are model choices, not surveyed details.
const facingFlights = [
  // Upper X, Z, initial tier, new risers, rear, turn, depth factor, width.
  // Shorter infill flights with the same upper positions.
  [142.183,-635.438,6,4,false,0,0.8,1.72], // 1349
  [-747.038,-617.91,12,9,false,0,0.89,2.85], // 1538
  [-480.699,183.443,9,6,false,0,0.94,1.72], // 7497
  [143.082,325.678,9,6,false,0,1,2.85], // 8576
  [-402.662,342.236,12,9,false,0,0.94,1.72], // 8624
  [-334.194,568.77,16,16,false,-1,0.83,1.72], // 9747
  [-642.349,-603.775,9,9,false,0,0.8,1.72],
  [-637.232,-605.336,9,6,false,0,0.85,1.72],
  [121.03,274.889,6,6,false,0,0.83],
  [123.073,270.981,12,12,false,0,0.83],
  [-671.136,144.269,12,12,false,-1,0.83],
  [-31.043, 533.808, 6, 6, false], // Kollytos 9625
  [-32.695, 538.041, 6, 6, false], // 9714 (leave the second door alone)
  [27.348, -699.402, 4, 3, false], // Skambonidai 799
  [25.504, -701.368, 3, 2, true],  // 720
];

function getStairRunLength(nSteps) {
  return STAIR_TOP_LANDING_D + Math.max(0, nSteps - 1) * STAIR_STEP_TREAD;
}

function pickErgonomicStairTier(drop) {
  let bestIdx = STAIR_TIERS.length - 1;
  let bestErr = Infinity;
  for (let i = 0; i < STAIR_TIERS.length; i++) {
    const n = STAIR_TIERS[i];
    const riser = drop / n;
    if (riser <= 0.212) {
      const err = Math.abs(riser - STAIR_STEP_RISE);
      if (err < bestErr) {
        bestErr = err;
        bestIdx = i;
      }
    }
  }
  return bestIdx;
}

// Dressed stone with a .36 m landing and a .14 m return into the terrace.
function buildEntryStairTierGeo(nSteps,sideAccess=0,worn=false,close=false) {
  const {landing,tread}=sideAccess?turningLanding(nSteps,STAIR_TOP_LANDING_D,STAIR_STEP_TREAD):
    {landing:STAIR_TOP_LANDING_D,tread:STAIR_STEP_TREAD};
  const half=STAIR_BASE_WIDTH*.5,outside=half+STAIR_CHEEK_W;
  const run=getStairRunLength(nSteps),bottom=-nSteps*STAIR_STEP_RISE-stairSkirtDepth(sideAccess);
  const start=-.1475,end=run+.0075,positions=[],uvs=[];
  const bedding=[];

  // Sweep the exposed faces of the dressed steps and two cheek walls.
  // A continuous shell avoids the coplanar sides and overlapping soles
  // of separate, deeply buried boxes.
  function surface(left,right,z0,y0,z1,y1){
    const length=Math.hypot(z1-z0,y1-y0),span=right-left;
    positions.push(left,y0,z0,left,y1,z1,right,y1,z1,left,y0,z0,right,y1,z1,right,y0,z0);
    uvs.push(0,0,0,length,span,length,0,0,span,length,span,0);
  }
  function side(x,direction,z0,z1,low0,low1,high0,high1,shade=1){
    if(direction<0){
      [z0,z1]=[z1,z0];
      [low0,low1]=[low1,low0];
      [high0,high1]=[high1,high0];
    }
    if(high0>low0){
      if(worn)bedding[positions.length/3]=shade;
      positions.push(x,low0,z0,x,high0,z0,x,high1,z1);
      uvs.push(z0,low0,z0,high0,z1,high1);
    }
    if(high1>low1){
      if(worn)bedding[positions.length/3]=shade;
      positions.push(x,low0,z0,x,high1,z1,x,low1,z1);
      uvs.push(z0,low0,z1,high1,z1,low1);
    }
  }

  // Ease the nosing between the tread and riser. Keep the measured
  // clear tread beneath each jar and the side landing exactly level.
  const profiles=[[],[]];
  // Mirror winding on the opposite cheek. Keep the stone texture in
  // metres and turn the projection around vertical edges.
  function triangle(sign,a,b,c){
    const side=a[0]===b[0]&&a[0]===c[0];
    const end=a[2]===b[2]&&a[2]===c[2];
    for(const v of sign>0?[a,b,c]:[a,c,b]){
      positions.push(...v);
      uvs.push(side?v[2]:v[0],side||end?v[1]:v[2]);
    }
  }
  // Traffic at the bread stalls has hollowed the middle of each nose.
  // Leave both end profiles unchanged where they bed into the cheeks.
  function rubbedStep(i,z,y,lip,front,edge,low){
    const across=[-half,-.89,-.73,-.58,-.46,-.34,-.22,-.08,.06,.21,.36,.53,.62,.80,.89,half];
    const run=(x,j)=>{
      const centre=1-(x/half)**2;
      const cut=Math.max(0,Math.cos(i*1.83+j*2.47))**5;
      // Keep the bevel inside the last two centimetres of the tread.
      // Only chips on the outer shoulders reach further back.
      const depth=centre*(.003+.0027*Math.sin(i*3+j)+.021*cut*Math.max(0,Math.abs(x)-.49));
      return [[x,y,z],[x,y,lip-depth],[x,edge-depth*.59,front],[x,low,front]];
    };
    let a=run(-half,0);
    for(let j=1;j<across.length;j++){
      const b=run(across[j],j);
      for(let k=0;k<3;k++)for(const v of [a[k],a[k+1],b[k+1],a[k],b[k+1],b[k]]){
        positions.push(...v);
        uvs.push(v[0],k===2?v[1]:v[2]);
      }
      a=b;
    }
  }
  let z=start;
  surface(-half,half,start,bottom,start,0);
  const backVertices=positions.length/3;
  const treadRanges=[];
  for(let i=0;i<nSteps;i++){
    const y=-i*STAIR_STEP_RISE,last=i===nSteps-1;
    const front=last?end:landing+i*tread+.0075;
    const wear=i===0&&sideAccess ? .0065 : .011+.003*Math.sin(i*4.1+nSteps*1.7);
    const lip=front-wear,edge=y-wear*.54;
    const low=last?bottom:y-STAIR_STEP_RISE;
    // A wider scar on one shoulder tapers toward the opposite
    // corner. Keep the turn into the house and the jar beds flat.
    const ends=[-half,half].map((x,j)=>{
      const phase=i*4.17+nSteps*1.31+j*2.91+sideAccess;
      const inset=worn||(i===0&&sideAccess) ? wear : .013+.005*Math.sin(phase);
      const nose=front-inset,rim=worn?edge:y-inset*(.55+.09*Math.cos(phase*.72));
      profiles[j].push([z,y,nose,y],[nose,y,front,rim]);
      return [[x,y,z],[x,y,nose],[x,rim,front],[x,low,front]];
    });
    if(worn)rubbedStep(i,z,y,lip,front,edge,low);
    else{
      // Repeated footsteps hollow the leading edge on a wandering line.
      // Leave the pad behind it level and retain the exact two profiles
      // where the step beds into its cheek walls. Keep side landings flat.
      const strips=[ends[0]];
      if(close&&!(sideAccess&&i===0)){
        const phase=nSteps*3.41+sideAccess*1.7+i*2.7;
        const lane=.14*Math.sin(nSteps*.83)+.057*Math.sin(phase);
        const scuff=.01+.004*Math.cos(phase*.72);
        const shoulder=Math.sin(phase)>.1?1:-1;
        for(const u of [-.65,-.36,0,.36,.65]){
          const x=lane+u;
          const chip=u*shoulder>.6?Math.max(0,Math.cos(phase*1.14))**3:0;
          const polish=1-Math.min(1,(u/.52)**2);
          const back=.013+.003*Math.cos(phase+u*17)+polish*scuff+.015*chip;
          const drop=back*.55+.004*polish+.006*chip;
          strips.push([[x,y,z],[x,y,front-back],[x,y-drop,front],[x,low,front]]);
        }
      }
      strips.push(ends[1]);
      for(let k=1;k<strips.length;k++){
        const a=strips[k-1],b=strips[k];
        for(let j=0;j<3;j++){
          triangle(1,a[j],a[j+1],b[j+1]);
          triangle(1,a[j],b[j+1],b[j]);
        }
      }
    }
    treadRanges.push({end:positions.length/3,front,y});
    z=front;
  }

  const count=nSteps<=2?1:Math.min(nSteps,5);
  const first=Math.max((run+.14)/count,sideAccess?landing+.14:0);
  const pitch=(run+.14-first)/Math.max(1,count-1);
  const cheekStart=positions.length/3;
  for(const sign of [-1,1]){
    const left=sign<0?-outside:half,right=sign<0?-half:outside;
    const faces=profiles[sign<0?0:1];
    const inner=sign*half,outer=sign*outside;
    // Carry each broken corner around the return to its neighbour.
    function across(at,lo,hi,outLo,outHi){
      const a=[inner,lo,at],b=[inner,hi,at],c=[outer,outHi,at],d=[outer,outLo,at];
      triangle(sign,a,b,c);
      triangle(sign,a,c,d);
    }
    let back=start,previous=bottom,previousOuter=bottom;
    for(let i=0;i<count;i++){
      // Sun catches the shallow fall on the top of the projecting
      // coping and the triangular fracture at its outer corner.
      const phase=i*5.21+sign*2.13+nSteps*3.83;
      const level=worn||i===0&&sign===sideAccess;
      // The high upstands take blows from both sides. Chip right
      // across the crest. On the low, sheltered courses the stone
      // has a shallow fall toward the exposed face instead.
      const exposed=i===count-2 ? -1 : 1;
      const fracture=!level&&nSteps>=9&&i<count-1&&sign===exposed;
      const taper=!level&&nSteps<9&&i<count-1;
      // Break the alignment between the two sides of a flight.
      // Keep the landing clear, the head seated against the rear
      // wall, and the broad Koile cap stones on their measured beds.
      const fitted=worn||sideAccess&&(i===0||nSteps===16);
      const strike=Math.sin(phase*1.59+sideAccess*.89);
      const reach=fitted ? 0 : fracture ? -.042+.035*strike :
        Math.min(.105,.18*pitch)*strike;
      // At a nearby riser, seat the return on its joint. This avoids
      // slicing a pair of thin slivers through the end of a tread.
      const station=first+i*pitch-.1325+reach;
      const toe=landing+.0075+Math.round((station-.0075-landing)/tread)*tread;
      const front=i===count-1?end:!fitted&&!fracture&&Math.abs(toe-station)<.044?toe:station;
      const rise=Math.floor(i/count*nSteps)*STAIR_STEP_RISE;
      const loss=fitted||i===0 ? 0 : .037+.033*Math.cos(phase*2.71);
      const top=i===0&&sign===sideAccess?0:(nSteps<=2 ? .08 : .16)-rise-loss;
      // The turned flights carry broad cap blocks at the roadside,
      // as at the Koile loading place. Keep a level bearing for them.
      const fall=fitted ? .2 : i===0 ? 1 : 1.65;
      const outerBack=level?top:top-fall*(.007+.005*Math.sin(phase));
      const outerLip=level?top:top-fall*(.010+.006*Math.cos(phase*1.89));
      const chipDepth=level||taper ? 0 : fracture
        ? .087+.034*Math.sin(phase*2.32)
        : .055+.013*Math.sin(phase*2.32);
      const outerEdge=outerLip-chipDepth*(.66+.095*Math.sin(phase));
      const notch=fracture ? .057+.025*Math.cos(phase*1.7) : 0;
      const innerEdge=top-notch*(.74+.09*Math.sin(phase));
      across(back,previous,top,previousOuter,outerBack);
      // The projecting front corners lose more material than the
      // protected back edges. Close both sides over the same profile.
      const chip=worn ? .027+.014*Math.sin(i*8+sign*31+nSteps) : 0;
      const coping=worn?[[back,top,front-chip,top],[front-chip,top,front,top-.78*chip]]:
        notch?[[back,top,front-notch,top],[front-notch,top,front,innerEdge]]:[[back,top,front,top]];
      for(const [from,high,to,low] of coping){
        if(level)surface(left,right,from,high,to,low);
        else if(from===back){
          const a=[inner,top,back],b=[inner,top,front-notch];
          const c=[outer,outerLip,front-chipDepth],d=[outer,outerBack,back];
          const e=[outer,outerEdge,front],foot=[outer,bottom,back];
          triangle(sign,a,b,c);
          triangle(sign,a,c,d);
          if(notch)triangle(sign,b,[inner,innerEdge,front],e);
          if(chipDepth)triangle(sign,b,e,c);
          triangle(sign,foot,d,c);
          if(chipDepth)triangle(sign,foot,c,e);
          triangle(sign,foot,e,[outer,bottom,front]);
        }
        if(worn){
          // A rubbed coping course, the deep line of its bedding and
          // darker fieldstone below. One continuous outer surface.
          const seat=top-.128-.008*Math.sin(i*11+sign);
          for(const [lo,hi,tone] of [[bottom,seat-.006,.89],[seat-.006,seat+.005,.39],
            [seat+.005,seat+.021,.77],[seat+.021,top-.042,1.04]])
            side(sign*outside,sign,from,to,lo,lo,hi,hi,tone);
          side(sign*outside,sign,from,to,top-.042,top-.042,high,low,1.15);
        }else if(level)side(outer,sign,from,to,bottom,bottom,high,low);
        for(let k=0;k<faces.length;k++){
          const [a,y0,b,y1]=faces[k];
          const lo=Math.max(from,a),hi=Math.min(to,b);
          if(hi-lo<.00001)continue;
          const h0=y0+(lo-a)/(b-a)*(y1-y0),h1=y0+(hi-a)/(b-a)*(y1-y0);
          const c0=high+(lo-from)/(to-from)*(low-high),c1=high+(hi-from)/(to-from)*(low-high);
          // Triangulate the tread and its bevel as one pentagon.
          // The straight top needs no extra vertex over the lip.
          const next=faces[k+1];
          if(k%2===0&&next[2]<=to&&high===low&&high>h0){
            const a=[inner,h0,lo],b=[inner,high,lo],c=[inner,high,next[2]];
            const d=[inner,next[3],next[2]],e=[inner,y1,hi];
            triangle(-sign,a,b,c);
            triangle(-sign,a,c,e);
            triangle(-sign,e,c,d);
            k++;
          }else if(c0>=h0&&c1>=h1)side(sign*half,-sign,lo,hi,h0,h1,c0,c1);
          else side(sign*half,sign,lo,hi,c0,c1,h0,h1);
        }
      }
      back=front;
      previous=innerEdge-.78*chip;
      previousOuter=worn?previous:outerEdge;
    }
    across(end,previous,bottom,previousOuter,bottom);
  }
  surface(-outside,outside,end,bottom,start,bottom);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.computeVertexNormals();
  // On turned flights the entire back of the stair can face another
  // lane. Start the stone chart in the middle of that wall and turn
  // both corners continuously. Keep the two directions separate until
  // the renderer knows the width and run of the placed flight.
  const pos=geometry.attributes.position,normal=geometry.attributes.normal;
  const chart=new THREE.BufferAttribute(new Float32Array(pos.count*3),3);
  for(let i=0;i<backVertices;i++)chart.setXYZ(i,pos.getX(i),0,1);
  // A negative mark identifies a tread and its own riser. Measure
  // back and down from that step so the chipped lip wraps both faces.
  let vertex=backVertices;
  for(const {end,front,y} of treadRanges){
    for(;vertex<end;vertex++)chart.setXYZ(vertex,Math.max(0,front-pos.getZ(vertex)),Math.max(0,y-pos.getY(vertex)),-1);
  }
  for(let i=cheekStart;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),sign=Math.sign(x);
    if(Math.abs(normal.getY(i))>.001||(Math.abs(normal.getX(i))>.5&&Math.abs(x)<outside-.001))continue;
    chart.setXYZ(i,sign*(outside+normal.getZ(i)*(outside-Math.abs(x))),sign*(z-start),1);
  }
  geometry.setAttribute('cheekChart',chart);
  if(worn){
    const p=geometry.attributes.position,n=geometry.attributes.normal,tint=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      const washed=1-Math.min(1,Math.abs(x)/half);
      const lip=n.getY(i)>.2&&n.getZ(i)>.1;
      const shade=(.83+.15*washed+.08*Math.sin(12*z+3*x)+(lip?.17:0))*(bedding[i-i%3]??1);
      tint.push(shade,shade*.977,shade*.941);
    }
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
  }
  return geometry;

}

/** Composable Add-On 1: Rooftop Vine-Shaded Timber Pergola & Terracotta Potted Garden. */
function buildAddonRooftopPergolaGeo() {
  const wood = [], pots = [], vines = [];
  addRooftopVinePergola(wood, pots, vines, { w: 3.98, d: 1.76, x: 0, y: 0, z: 0 });
  return {
    wood: mergeGeometries(wood, false),
    pot: mergeGeometries(pots, false),
    vine: mergeGeometries(vines, false),
  };
}

/** Composable Add-On 2: Cantilevered Upper Wooden Balcony (probole) w/ Corbels & Hanging Dyed Cloths. */
function buildAddonCantileverBalconyGeo() {
  const wood = [], cloths = [];
  addWoodenBalcony(wood, cloths, { w: 2.8, d: 1.05, x: 0, y: 0, z: 0, dirZ: 1, pergola: false });
  for(const x of [-1.15,1.15])wood.push(beamBetween([x,.94,.98],[x,1.18,1.15],.066,.066));
  addHangingLaundryLine(wood,cloths,{x0:-1.15,z0:1.14,x1:1.15,z1:1.14,y:1.16});
  return {
    wood: mergeGeometries(wood, false),
    cloth: mergeGeometries(cloths, false),
  };
}

/** Dressed reveal around an existing 1.52 m entrance. Keep the original
 * sill, backing and timber clear, under the pitched weather hood. */
function buildAddonPortalGeo() {
  const stone=[];
  for(const sign of [-1,1]){
    const x=sign*.946;
    stone.push(boxGeo(.24,2.54,.278,x,1.18,.126));
    stone.push(boxGeo(.277,.175,.322,x,.054,.146));
    stone.push(boxGeo(.288,.113,.336,x,2.449,.155));
    stone.push(boxGeo(.041,2.257,.036,sign*.862,1.263,.273));
  }
  stone.push(boxGeo(2.32,.205,.379,0,2.594,.171));
  stone.push(boxGeo(2.392,.065,.407,0,2.719,.19));
  return mergeGeometries(stone,false);
}

/** Composable Add-On 4a: Clay Chimney Stack + Rain-Cap. */
function buildAddonChimneyGeo() {
  const roofs = [];
  for(const side of [-1,1]){
    const x=side*.32,h=.90+side*.065;
    function clay(top,base,height,y){
      const g=new THREE.CylinderGeometry(top,base,height,10);
      roofs.push(ensureNonIndexed(g.translate(x,y,0)));
    }
    clay(.164,.23,h,h*.5);
    clay(.191,.178,.058,h-.02);
    for(const a of [0,2*Math.PI/3,4*Math.PI/3]){
      roofs.push(copingGeo(.064,.106,.064,x+.132*Math.cos(a),h+.051,.132*Math.sin(a),0,-a));
    }
    clay(.062,.271,.144,h+.17);
  }
  return mergeGeometries(roofs, false);
}

/** Composable Add-On 4b: Rooftop Attic Dovecote Loft (Peristerion) with pitched terracotta cap & pigeon-hole eaves. */
function buildAddonDovecoteGeo() {
  const walls = [], roofs = [], holes=[];
  // Four jambs leave three deep openings on each side, above the tiles
  // even on a steep pitch. The narrow projecting slab is a landing ledge.
  walls.push(boxGeo(1.75,1.13,1.65,0,.565,0));
  walls.push(boxGeo(1.75,.19,1.65,0,1.515,0));
  for(let i=0;i<4;i++)walls.push(boxGeo(.235,.29,1.65,(i-1.5)*.505,1.275,0));
  for(const sign of [-1,1]){
    holes.push(faceQuadZ(0,1.275,sign*.643,1.5,.29,sign));
    roofs.push(copingGeo(1.85,.058,.275,0,1.099,sign*.886));
    roofs.push(copingGeo(2.14,.121,1.089,0,1.696,sign*.509,sign*.298));
  }
  roofs.push(copingGeo(2.21,.12,.186,0,1.871,0));
  for(const x of [-.875,.875]){
    const points=[[x,1.61,-.825],[x,1.794,0],[x,1.61,.825]];
    if(x<0)points.reverse();
    walls.push(triGeo(...points,[0,0],[.83,.194],[1.66,0]));
  }
  return {
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    recess: mergeGeometries(holes,false),
  };
}

/** Composable Add-On 4c: Streetfront Striped Linen Shop Awning anchored to wall with side braces & hanging scalloped valance. */
function buildAddonStripedAwningGeo() {
  const wood=[],cloths=[];
  // Fasten just outside the upper projecting balcony. One scalloped
  // valance folds continuously over the front edge.
  const w=1.93,d=1.78,top=2.84,fall=.43;
  courtyardShade(wood,cloths,{x:0,y:top-fall/2,z:d/2,w,d,sag:.078,slope:fall});
  for(const x of [-w/2,w/2]){
    wood.push(beamBetween([x,top-.034,-.08],[x,top-fall-.036,d-.052],.09,.09));
    wood.push(boxGeo(.113,3.47,.113,x,.636,d-.052));
    wood.push(beamBetween([x,top-fall-.49,d-.052],[x,top-fall+.05,d-.48],.072,.072));
  }
  return {
    wood: mergeGeometries(wood, false),
    cloth: mergeGeometries(cloths, false),
  };
}

/**
 * Archetype 16: Authentic Classical Attic Flat Mud-Roof Courtyard Oikia (~9.6m x 10.4m).
 * Working-class Kerameikos / Melite vernacular flat tamped-earth terrace roofs with low mudbrick
 * parapet walls, protruding cedar roof-beam tails, open sunlit central courtyard void, and a tiny
 * clay-tiled doorway weather-hood — breaks up pitched terracotta roof monotony across 12 Dipylon!
 */
function buildFlatMudRoofOikiaArchetype() {
  const W = 9.6, L = 10.4;
  const hBack = 4.2, hSide = 3.5, hFront = 3.2;
  const dB = 3.2, dF = 2.6, dS = 2.5;
  const socles = [], walls = [], roofs = [], wood = [], recesses = [], cloths = [], vines = [];

  // Deep buried fieldstone foundation (top strictly at yFloor - 0.02 = 0.70) + cutout water-table dado at street doorway (+Z)
  addCutoutBasePlinth(socles, W, L, 0.72, [
    { face: '+Z', pos: -W * 0.18, width: 1.55 },
  ], { dadoH: 0.28, copingH: 0.08 });
  // Open central sunlit courtyard void (generous 4.6m x 4.6m unroofed earthen court)
  const backZ = -L * 0.5 + dB * 0.5;
  const frontZ = L * 0.5 - dF * 0.5;
  const midL = L - dB - dF;
  const courtZ = (backZ + dB * 0.5 + frontZ - dF * 0.5) * 0.5;
  const sideX = W * 0.5 - dS * 0.5;

  // The horizontal mineral finish represents a renewed earthen
  // wearing layer. The terrace construction remains conjectural.
  const surface = fantasy ? socles : walls;
  walls.push(boxGeo(W, hBack, dB, 0, 0.6 + hBack * 0.5, backZ));
  surface.push(boxGeo(W - 0.42, 0.14, dB - 0.42, 0, 0.6 + hBack + 0.05, backZ));
  walls.push(boxGeo(W, 0.36, 0.24, 0, 0.6 + hBack + 0.18, backZ - dB * 0.5 + 0.12));
  walls.push(boxGeo(W, 0.36, 0.24, 0, 0.6 + hBack + 0.18, backZ + dB * 0.5 - 0.12));
  walls.push(boxGeo(0.24, 0.36, dB, -W * 0.5 + 0.12, 0.6 + hBack + 0.18, backZ));
  walls.push(boxGeo(0.24, 0.36, dB, W * 0.5 - 0.12, 0.6 + hBack + 0.18, backZ));
  // Warm overhanging terracotta parapet coping tiles crowning flat-roof edges (eliminates brutalist raw-box rim!)
  roofs.push(copingGeo(W + 0.28, 0.14, 0.38, 0, 0.6 + hBack + 0.40, backZ - dB * 0.5 + 0.12));
  roofs.push(copingGeo(W + 0.28, 0.14, 0.38, 0, 0.6 + hBack + 0.40, backZ + dB * 0.5 - 0.12));
  roofs.push(copingGeo(0.38, 0.14, dB + 0.28, -W * 0.5 + 0.12, 0.6 + hBack + 0.40, backZ));
  roofs.push(copingGeo(0.38, 0.14, dB + 0.28, W * 0.5 - 0.12, 0.6 + hBack + 0.40, backZ));

  // Exposed protruding cedar roof-beam ends along front & rear flat eaves
  for (let bx = -W * 0.42; bx <= W * 0.43; bx += 0.95) {
    wood.push(boxGeo(0.12, 0.13, dB + 0.56, bx, 0.6 + hBack - 0.10, backZ));
  }

  // Left & partial-right side wings around the open courtyard
  walls.push(boxGeo(dS, hSide, midL + 0.1, -sideX, 0.6 + hSide * 0.5, courtZ));
  surface.push(boxGeo(dS - 0.36, 0.12, midL - 0.28, -sideX, 0.6 + hSide + 0.04, courtZ));
  walls.push(boxGeo(0.22, 0.30, midL, -W * 0.5 + 0.11, 0.6 + hSide + 0.15, courtZ));
  roofs.push(copingGeo(0.38, 0.14, midL + 0.22, -W * 0.5 + 0.11, 0.6 + hSide + 0.34, courtZ));
  // Low plastered courtyard garden wall on right side (+X) with terracotta saddle coping!
  walls.push(boxGeo(0.40, 2.25, midL + 0.1, W * 0.5 - 0.20, 0.6 + 1.12, courtZ));
  roofs.push(copingGeo(0.62, 0.18, midL + 0.24, W * 0.5 - 0.20, 0.6 + 2.34, courtZ));

  // Front street wing (+Z) with flat tamped-earth sun terrace, tiled parapet coping & vine pergola
  walls.push(boxGeo(W, hFront, dF, 0, 0.6 + hFront * 0.5, frontZ));
  surface.push(boxGeo(W - 0.40, 0.14, dF - 0.40, 0, 0.6 + hFront + 0.05, frontZ));
  walls.push(boxGeo(W, 0.32, 0.22, 0, 0.6 + hFront + 0.16, frontZ + dF * 0.5 - 0.11));
  walls.push(boxGeo(0.22, 0.32, dF, -W * 0.5 + 0.11, 0.6 + hFront + 0.16, frontZ));
  walls.push(boxGeo(0.22, 0.32, dF, W * 0.5 - 0.11, 0.6 + hFront + 0.16, frontZ));
  roofs.push(copingGeo(W + 0.26, 0.14, 0.38, 0, 0.6 + hFront + 0.36, frontZ + dF * 0.5 - 0.11));
  roofs.push(copingGeo(0.38, 0.14, dF + 0.26, -W * 0.5 + 0.11, 0.6 + hFront + 0.36, frontZ));
  roofs.push(copingGeo(0.38, 0.14, dF + 0.26, W * 0.5 - 0.11, 0.6 + hFront + 0.36, frontZ));
  for (let bx = -W * 0.40; bx <= W * 0.41; bx += 1.05) {
    wood.push(boxGeo(0.11, 0.12, dF + 0.46, bx, 0.6 + hFront - 0.10, frontZ));
  }

  // Street doorway, shuttered windows on front, side & rear walls (zero blank boxy street facades!), vine pergola & vessels
  addRecessedDoor(socles, wood, recesses, -W * 0.18, 0.72, L * 0.5, 1, 1.55, 2.25);
  addShutteredWindow(socles, wood, recesses, W * 0.22, 2.35, L * 0.5, 1, 0.96, 1.02, true);
  addSideWindow(socles, wood, recesses, -W * 0.5, 2.38, courtZ, -1, 0.90, 0.96);
  addShutteredWindow(socles, wood, recesses, 0, 2.65, -L * 0.5, -1, 0.96, 1.02, true);
  addRecessedDoor(socles, wood, recesses, 0, 0.72, backZ + dB * 0.5, 1, 1.45, 2.20);
  addTerracottaAwning(roofs, wood, { w: 2.35, d: 1.02, x: -W * 0.18, y: 3.18, z: L * 0.5, dirZ: 1 });
  addRooftopVinePergola(wood, roofs, vines, { w: 4.2, d: 2.2, x: 1.1, y: 0.6 + hBack + .11, z: backZ });
  if (fantasy) addClayChimneyPot(roofs,-W*.32,backZ,.6+hBack+.12);
  addClayVessel(roofs, W * 0.34, 0.6 + hFront + 0.12, frontZ - 0.4, 0.90);
  addClayVessel(roofs, -W * 0.36, 0.6 + hSide + 0.10, courtZ, 0.84);
  // The garden wall is too low to carry the east ends of the shade.
  for(const end of [-1,1]){
    const y=3.6-end*.04;
    wood.push(boxGeo(.12,y-.67,.12,1.98,(y+.67)/2,courtZ+end*1.15));
  }
  courtyardShade(wood,cloths,{w:4.24,d:2.4,x:-.14,y:3.65,z:courtZ});

  return {
    socle: mergeSocles(socles),
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: cloths.length ? mergeGeometries(cloths, false) : null,
    vine: vines.length ? mergeGeometries(vines, false) : null,
  };
}

/**
 * Round 41 [12 Dipylon Urban Variety]:
 * 2-Level Stepped Flat-Roof Terrace & Wide Open Courtyard Oikia (~11.0m x 11.6m):
 *   - 2-story flat-terrace rear living wing (plastered parapet + exposed cedar beam tails + timber sun-pergola)
 *   - 1-story flat-terrace left wing
 *   - Generous 6.2m x 5.8m unroofed shadow-catching courtyard void framed by a low 2.15m garden wall
 *     with a compact tiled street gate hood — breaks pitched-roof block monotony across 12!
 */
function buildSteppedFlatTerraceCourtArchetype() {
  const W = 11.0, L = 11.6;
  const hBack = 6.2, hSide = 3.4;
  const dB = 3.5, dS = 2.8;
  const socles = [], walls = [], roofs = [], wood = [], recesses = [], cloths = [], vines = [];

  // Deep buried fieldstone foundation + cutout water-table dado at street courtyard gate (+Z) & rear door (-Z)
  const backZ = -L * 0.5 + dB * 0.5;
  const sideX = -W * 0.5 + dS * 0.5;
  const courtMidZ = (backZ + dB * 0.5 + L * 0.5) * 0.5;
  const courtLen = L - dB;
  const openW = W - dS;
  const openCX = -W * 0.5 + dS + openW * 0.5;
  addCutoutBasePlinth(socles, W, L, 0.72, [
    { face: '+Z', pos: openCX - 0.6, width: 1.55 },
    { face: '-Z', pos: -W * 0.22, width: 1.40 },
  ], { dadoH: 0.30, copingH: 0.08 });

  // The two terrace surfaces use the same finish as the lower house.
  const surface = fantasy ? socles : walls;
  walls.push(boxGeo(W, hBack, dB, 0, 0.6 + hBack * 0.5, backZ));
  surface.push(boxGeo(W - 0.44, 0.16, dB - 0.44, 0, 0.6 + hBack + 0.05, backZ));
  const pH1 = 0.52;
  walls.push(boxGeo(W, pH1, 0.24, 0, 0.6 + hBack + pH1 * 0.5, backZ - dB * 0.5 + 0.12));
  walls.push(boxGeo(W, pH1, 0.24, 0, 0.6 + hBack + pH1 * 0.5, backZ + dB * 0.5 - 0.12));
  walls.push(boxGeo(0.24, pH1, dB, -W * 0.5 + 0.12, 0.6 + hBack + pH1 * 0.5, backZ));
  walls.push(boxGeo(0.24, pH1, dB, W * 0.5 - 0.12, 0.6 + hBack + pH1 * 0.5, backZ));
  // Terracotta saddle coping tiles crowning the upper terrace parapet!
  roofs.push(copingGeo(W + 0.26, 0.15, 0.38, 0, 0.6 + hBack + pH1 + 0.07, backZ - dB * 0.5 + 0.12));
  roofs.push(copingGeo(W + 0.26, 0.15, 0.38, 0, 0.6 + hBack + pH1 + 0.07, backZ + dB * 0.5 - 0.12));
  roofs.push(copingGeo(0.38, 0.15, dB + 0.26, -W * 0.5 + 0.12, 0.6 + hBack + pH1 + 0.07, backZ));
  roofs.push(copingGeo(0.38, 0.15, dB + 0.26, W * 0.5 - 0.12, 0.6 + hBack + pH1 + 0.07, backZ));
  for (let bx = -W * 0.44; bx <= W * 0.45; bx += 0.92) {
    wood.push(boxGeo(0.11, 0.12, dB + 0.58, bx, 0.6 + hBack - 0.12, backZ));
  }
  // Rear & side ground + upper shuttered windows & timber stringcourse so NO blank street walls appear from 05/06/07/12!
  wood.push(boxGeo(W + 0.24, 0.16, 0.18, 0, 3.65, -L * 0.5 - 0.05));
  addRecessedDoor(socles, wood, recesses, -W * 0.22, 0.72, -L * 0.5, -1, 1.40, 2.24);
  addShutteredWindow(socles, wood, recesses, W * 0.22, 2.45, -L * 0.5, -1, 0.94, 1.00, true);
  addShutteredWindow(socles, wood, recesses, -W * 0.24, 4.95, -L * 0.5, -1, 0.98, 1.06, true);
  addShutteredWindow(socles, wood, recesses, W * 0.24, 4.95, -L * 0.5, -1, 0.98, 1.06, true);
  addSideWindow(socles, wood, recesses, -W * 0.5, 2.45, courtMidZ, -1, 0.92, 0.98);
  addSideWindow(socles, wood, recesses, -W * 0.5, 4.95, backZ, -1, 0.90, 1.00);
  addSideWindow(socles, wood, recesses, W * 0.5, 4.95, backZ, 1, 0.90, 1.00);
  // Open timber shade pergola on the right half of the upper flat roof terrace
  const pTopY = 0.6 + hBack;
  const pX0 = W * 0.18;
  for (const dx of [-1.85, 0, 1.85]) {
    wood.push(boxGeo(0.12, 2.2, 0.12, pX0 + dx, pTopY + 1.1, backZ - 1.15));
    wood.push(boxGeo(0.12, 2.2, 0.12, pX0 + dx, pTopY + 1.1, backZ + 1.15));
    wood.push(boxGeo(0.10, 0.10, 2.75, pX0 + dx, pTopY + 2.25, backZ));
  }
  wood.push(boxGeo(4.1, 0.11, 0.11, pX0, pTopY + 2.2, backZ - 1.15));
  wood.push(boxGeo(4.1, 0.11, 0.11, pX0, pTopY + 2.2, backZ + 1.15));
  cloths.push(drapedClothGeo(3.7,2.45,.071,pX0,pTopY+2.296,backZ,0,0,2));

  // 2. 1-story flat-terrace left wing (-X) framing the wide open sunlit courtyard void
  walls.push(boxGeo(dS, hSide, courtLen, sideX, 0.6 + hSide * 0.5, courtMidZ));
  surface.push(boxGeo(dS - 0.40, 0.14, courtLen - 0.40, sideX, 0.6 + hSide + 0.04, courtMidZ));
  walls.push(boxGeo(0.22, 0.44, courtLen, -W * 0.5 + 0.11, 0.6 + hSide + 0.22, courtMidZ));
  walls.push(boxGeo(dS, 0.44, 0.22, sideX, 0.6 + hSide + 0.22, L * 0.5 - 0.11));
  roofs.push(copingGeo(0.36, 0.14, courtLen + 0.20, -W * 0.5 + 0.11, 0.6 + hSide + 0.50, courtMidZ));
  roofs.push(copingGeo(dS + 0.20, 0.14, 0.36, sideX, 0.6 + hSide + 0.50, L * 0.5 - 0.11));
  for (let bz = backZ + dB * 0.5 + 0.5; bz <= L * 0.5 - 0.4; bz += 1.05) {
    wood.push(boxGeo(dS + 0.44, 0.11, 0.11, sideX, 0.6 + hSide - 0.10, bz));
  }

  // 3. Low limewashed courtyard enclosure walls on front (+Z) & right (+X) leaving a dramatic open courtyard void!
  const wallH = 2.15;
  walls.push(boxGeo(openW, wallH, 0.44, openCX, 0.6 + wallH * 0.5, L * 0.5 - 0.22));
  roofs.push(copingGeo(openW + 0.16, 0.18, 0.64, openCX, 0.6 + wallH + 0.09, L * 0.5 - 0.22));
  walls.push(boxGeo(0.44, wallH, courtLen, W * 0.5 - 0.22, 0.6 + wallH * 0.5, courtMidZ));
  roofs.push(copingGeo(0.64, 0.18, courtLen + 0.16, W * 0.5 - 0.22, 0.6 + wallH + 0.09, courtMidZ));
  // The trodden floor of the court, like the courts of the other houses. It lay among the window
  // recesses, whose material is an unlit room: a flat dark sheet in full sun (B281).
  // It ends just short of the door sill, which has the same height.
  (fantasy ? recesses : socles).push(boxGeo(openW - 0.7, 0.03, courtLen - 0.78, openCX - 0.1, 0.71, courtMidZ - 0.06));

  // Street courtyard gate with compact terracotta rain hood, shuttered upper windows & rooftop storage pithoi
  addRecessedDoor(socles, wood, recesses, openCX - 0.6, 0.72, L * 0.5, 1, 1.55, 2.05);
  addTerracottaAwning(roofs, wood, { w: 2.25, d: 0.92, x: openCX - 0.6, y: 2.95, z: L * 0.5, dirZ: 1 });
  addShutteredWindow(socles, wood, recesses, -W * 0.22, 4.85, backZ + dB * 0.5, 1, 0.95, 1.05, true);
  addShutteredWindow(socles, wood, recesses, W * 0.22, 4.85, backZ + dB * 0.5, 1, 0.95, 1.05, true);
  addRecessedDoor(socles, wood, recesses, 0.4, 0.72, backZ + dB * 0.5, 1, 1.48, 2.22);
  if (fantasy) addClayChimneyPot(roofs,-W*.34,backZ,pTopY+.13);
  addClayVessel(roofs, sideX + 0.25, 0.6 + hSide + 0.105, courtMidZ + 1.2, 0.94);
  addClayVessel(roofs, -W * 0.18, pTopY + 0.125, backZ + 0.45, 0.88);

  return {
    socle: mergeSocles(socles),
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: cloths.length ? mergeGeometries(cloths, false) : null,
    vine: null,
  };
}

function broadCourt(rearPassage=false){
  return buildOikiaArchetype({
    W:16, L:17, hFront:4.6, hBack:7.4, hSide:4.5, wingDepth:3.25,
    roofPitch:.25, peristyle:true, hipBack:true, hipFront:true, balcony:true, balconyPergola:true,
    shadeStyle:'peristyle', chimney:true, rearPassage,
  });
}

/** Boxes that only touch leave pinholes along the joint, and daylight comes through them as a row of dots. Every wall whose
 *  end, head or foot stands wholly against another block goes a finger's breadth into it. Works on the merged pieces. */
function knit(arch){
  const boxes=g=>{
    const p=g?.attributes.position,out=[];if(!p||g.index)return out;const a=p.array;
    for(let i=0;i+36<=p.count;){
      const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];let ok=true;
      for(let k=3*i;k<3*i+108;k++){const c=k%3;if(a[k]<lo[c])lo[c]=a[k];if(a[k]>hi[c])hi[c]=a[k]}
      for(let k=3*i;k<3*i+108&&ok;k++){const c=k%3;ok=a[k]-lo[c]<1e-5||hi[c]-a[k]<1e-5}
      if(ok&&hi.every((v,c)=>v-lo[c]>.02)){out.push({i,lo,hi,a});i+=36}else i+=3;
    }
    return out;
  };
  arch.wall.computeBoundingBox();const {min,max}=arch.wall.boundingBox,ends=[min.toArray(),max.toArray()]; // the outline stays: plots and colliders go by it
  const mine=boxes(arch.wall),all=[...mine,...boxes(arch.roof),...boxes(arch.wood),...boxes(arch.socle)];
  for(const b of mine)for(let c=0;c<3;c++)for(const way of [-1,1]){
    const at=way<0?b.lo[c]:b.hi[c],[u,v]=[(c+1)%3,(c+2)%3];
    if(Math.abs(at-ends[way<0?0:1][c])<1e-5)continue;
    if(!all.some(o=>o!==b&&Math.abs((way<0?o.hi[c]:o.lo[c])-at)<.004&&o.hi[c]-o.lo[c]>.03&&[u,v].every(k=>o.lo[k]<=b.lo[k]+1e-4&&o.hi[k]>=b.hi[k]-1e-4)))continue;
    for(let k=3*b.i+c;k<3*b.i+108;k+=3)if(Math.abs(b.a[k]-at)<1e-5)b.a[k]+=way*.012;
    b.knit=(b.knit??0)+1;
  }
  arch.wall.userData.knit=[mine.length,mine.reduce((n,b)=>n+(b.knit??0),0)];
  return arch;
}
export function buildHouseArchetypes() {
  // Conjectural infill. See docs/DOMESTIC_MATERIALS.md for the evidence boundary.
  return [
    // 0: Standard 1-story Courtyard Oikia (10.6x11.4m) — wider open courtyard void + shallow 13° gable
    buildOikiaArchetype({
      W: 10.6, L: 11.4, hFront: 3.6, hBack: 4.1, hSide: 3.4, wingDepth: 2.55,
      roofPitch: 0.22, openSideWing: true, shadeStyle: 'corner', chimney: true,
    }),
    // 1: Dense 2-story Urban Oikia — steeper hipped front & back roofs + open courtyard
    buildOikiaArchetype({
      W: 10.2, L: 12.2, hFront: 4.2, hBack: 6.8, hSide: 4.0, wingDepth: 2.75,
      roofPitch: 0.36, hipBack: true, hipFront: true, shadeStyle: 'courtyard', balcony: true, chimney: true, laundryLine: true,
    }),
    // 2: Artisan Workshop & Street Shopfront — rotated ridge direction + mid gable pitch
    buildOikiaArchetype({
      W: 9.6, L: 10.8, hFront: 3.8, hBack: 5.2, hSide: 3.5, wingDepth: 2.55,
      roofPitch: 0.28, ridgeAlongZ: true, shopAwning: true, terracottaAwning: true, shadeStyle: 'corner', chimney: true,
    }),
    // 3: Broad court with a single shaded side in the historical scene.
    broadCourt(),
    // 4: Hillside Terraced L-Shaped Oikia — flat sun terrace front + open courtyard + steeper rear gable
    buildOikiaArchetype({
      W: 10.2, L: 11.6, hFront: 3.5, hBack: 6.4, hSide: 3.8, wingDepth: 2.65,
      roofPitch: 0.38, terraceFront: true, openSideWing: true, balcony: true,
      terracottaAwning: true, shadeStyle: 'none', chimney: true, vinePergola: true,
    }),
    // 5: Compact Hipped-Roof 2-Story Townhouse — cross-axis hipped roofs
    buildOikiaArchetype({
      W: 9.2, L: 10.4, hFront: 5.4, hBack: 6.2, hSide: 3.9, wingDepth: 2.60,
      roofPitch: 0.32, ridgeAlongZ: true, hipBack: true, hipFront: true, streetBalcony: true, terracottaAwning: true,
      openSideWing: true, shadeStyle: 'corner', chimney: true, laundryLine: true,
    }),
    // 6: Joined Duplex Row-House Insula (~16.2x10.6m twin party-wall oikiai with staggered ridges)
    buildDuplexInsulaArchetype(),
    // 7: Tall Narrow 2.5-Story Merchant Tenement (Synoikia) w/ cantilevered probolai bays & shaded upper loggia
    buildMerchantTenementArchetype(),
    // 8: Open-Fronted Artisan Street Workshop (Ergasterion) w/ timber arcade, tiled porch, clay vessels and a roof vent
    buildArtisanWorkshopArchetype(),
    // 9: Grand Aristocratic Painted Peristyle Villa w/ Pompeian-red/terracotta upper stucco, orthostates & rooftop vine arbor
    buildPaintedVillaArchetype(),
    // 10: Neighborhood Corner Hero-Shrine (Heroon) & Small Sanctuary Compound w/ Doric naiskos & altar
    buildHeroonShrineArchetype(),
    // 11: Neighborhood Stone Fountain House (Krene) & Courtyard Well-Yard w/ water portico & trough
    buildKreneFountainArchetype(),
    // 12: Stepped Split-Level Hillside House w/ +1.85m stepped rear wing & rooftop vine pergola
    buildSplitLevelHillsideArchetype(),
    // 13: Narrow Corner Tower-House & Domed-Oven Bakery w/ exterior clay beehive oven (klibanos)
    buildTowerBakeryArchetype(),
    // 14: Double-Wing L-Shaped Courtyard Compound w/ carved stone arched courtyard gateway (propylon)
    buildLCompoundArchetype(),
    // 15: Colonnaded Pastas Loggia Townhouse w/ recessed 2-story colonnaded front gallery
    buildPastasLoggiaArchetype(),
    // 16: Authentic Flat Mud-Roof Attic Courtyard Oikia (breaks pitched terracotta roof monotony in 12!)
    buildFlatMudRoofOikiaArchetype(),
    // 17: Round 41 2-Level Stepped Flat-Roof Terrace & Wide Open Courtyard Oikia (dramatic flat roofs + voids in 12!)
    buildSteppedFlatTerraceCourtArchetype(),
  ];
}

/** `porch` is what data/house-solids.js knows of a type with an open porch, arcade or forecourt. The outline stays for plants and paths. */
export function appendHouseColliders(houseColliders,wb,list,fixtures,streetBay,porch){
  const footW = Math.max(2.0, wb.max.x - wb.min.x);
  const footD = Math.max(2.0, wb.max.z - wb.min.z);
  const wallBot = Math.min(0.0, wb.min.y - 1.2);
  const wallTop = Math.max(wallBot + 2.6, wb.max.y);
  const wallCx = (wb.min.x + wb.max.x) * 0.5;
  const wallCz = (wb.min.z + wb.max.z) * 0.5;

  for (let ci = 0; ci < list.length; ci++) {
    const p = list[ci];
    const cosR = Math.cos(p.rotY);
    const sinR = Math.sin(p.rotY);
    const lx = wallCx * p.scaleX;
    const lz = wallCz * p.scaleZ;
    houseColliders.push({
      cx: p.x + lx * cosR + lz * sinR,
      cz: p.z - lx * sinR + lz * cosR,
      halfW: footW * p.scaleX * 0.5,
      halfD: footD * p.scaleZ * 0.5,
      rotY: p.rotY,
      minY: p.y + wallBot * p.scaleY,
      maxY: p.y + wallTop * p.scaleY,
    });
    if(streetBay){
      const full=houseColliders.at(-1);
      const shift=(wb.max.z-streetBay.lowerFront)*p.scaleZ*.5;
      const soffit=p.y+streetBay.underside*p.scaleY;
      // Only the +Z street face recedes. Leave the rear and side
      // reservations intact and overlap the two parts vertically.
      full.collisionParts=[
        {...full,cx:full.cx-shift*sinR,cz:full.cz-shift*cosR,
          halfD:full.halfD-shift,maxY:soffit+.4},
        {...full,minY:soffit,overhead:true}
      ];
    }
    if(porch){
      const full=houseColliders.at(-1),floor=p.y+porch.top*p.scaleY,at=(u,v)=>({cx:p.x+u*p.scaleX*cosR+v*p.scaleZ*sinR,cz:p.z-u*p.scaleX*sinR+v*p.scaleZ*cosR});
      full.floor={y:floor,...at(porch.floor[0],porch.floor[1]),halfW:porch.floor[2]*p.scaleX,halfD:porch.floor[3]*p.scaleZ};
      const parts=porch.parts.map(([u,v,w,d,from,to])=>({...full,...at(u,v),halfW:w*p.scaleX,halfD:d*p.scaleZ,
        minY:from?floor+from*p.scaleY:full.minY,maxY:to===null?full.maxY:floor+to*p.scaleY}));
      if(porch.lid)parts.push({...full,minY:floor+porch.lid*p.scaleY,overhead:true});
      full.collisionParts=parts;
    }
    if(fixtures){
      // The open forecourt extends past the rear building collider.
      // Transform each solid separately to keep the central path open.
      houseColliders.at(-1).fixtures=fixtures.map(({tag,bounds:{min,max}})=>{
        const u=(min.x+max.x)*p.scaleX*.5,v=(min.z+max.z)*p.scaleZ*.5;
        return {tag,rotY:p.rotY,cx:p.x+u*cosR+v*sinR,cz:p.z-u*sinR+v*cosR,
          halfW:(max.x-min.x)*p.scaleX*.5,halfD:(max.z-min.z)*p.scaleZ*.5,
          minY:p.y+min.y*p.scaleY,maxY:p.y+max.y*p.scaleY};
      });
    }
  }
}

// Scale about the rear supporting line of the oriented footprint.
// The narrow shoulder is wider than the walker's radius at the road edge.
function koileSetback(x,z,yaw,sx,sz,box,road) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const u=(box.max.x+box.min.x)*.5*sx,v=(box.max.z+box.min.z)*.5*sz;
  const cx=x+u*c+v*s,cz=z-u*s+v*c;
  const {dist,tx,tz}=distToPolylineWithTangent(cx,cz,road.pts);
  const radius=(Math.abs(tz*c+tx*s)*(box.max.x-box.min.x)*sx+
                Math.abs(tz*s-tx*c)*(box.max.z-box.min.z)*sz)*.5;
  const retreat=radius+road.width*.5+.65-dist;
  if(retreat<=0)return;
  const side=distToPolylineWithTangent(cx+tz,cz-tx,road.pts).dist>dist?1:-1;
  const fraction=retreat/(2*radius);
  return {factor:1-fraction,dx:(cx-x+side*tz*radius)*fraction,dz:(cz-z-side*tx*radius)*fraction};
}

// Vegetation goes in before the city meshes. Solve once and pause at
// the terrain-aware layout so tree roots can use the actual footprints.
// Resume this same build after planting, without retaining a global
// scene or re-running any random draws. An offline layout is independent.
let pending,solved;
// The layout the city was built from, for later questions about open ground.
export const solvedLayout=()=>solved?.terrain===getCoreGrid().data?solved.layout:prepareNeighborhoodPlan();
/** The layout, a stretch at a time. A question that comes too early solves it at one go. */
export function* planSteps(){
  const terrain=getCoreGrid().data;
  if(!pending||pending.terrain!==terrain){
    const build=neighborhoods();let layout;
    while(!(layout=build.next().value))yield;
    if(!pending||pending.terrain!==terrain)pending={terrain,build,layout};
  }
  return pending.layout;
}
export const prepareNeighborhoodPlan=()=>pending&&pending.terrain===getCoreGrid().data?pending.layout:whole(planSteps);

// `untrodden` leaves out the wear between the paths, so that a test can tell the paths.
let untrodden=false;
export function buildAthensNeighborhoods({layoutOnly=false,pathsOnly=false}={}) {
  untrodden=pathsOnly;
  if(layoutOnly){const build=neighborhoods();for(;;){const {value}=build.next();if(value)return value}}
  prepareNeighborhoodPlan();
  const {build}=pending;
  solved={terrain:pending.terrain,layout:pending.layout};
  pending=undefined;
  return whole(()=>build);
}

/** The city itself, a stretch at a time. */
export function* neighborhoodSteps(){
  untrodden=false;prepareNeighborhoodPlan();
  const {build}=pending;
  solved={terrain:pending.terrain,layout:pending.layout};pending=undefined;
  return yield* build;
}

function* neighborhoods(){
  const root = new THREE.Group();
  root.name = 'athens-406bce-neighborhoods';
  // Every row of the older quarters, and the farms outside, draws its own
  // numbers. Changing one house leaves the houses of the other rows alone.
  const streams = new RNG(4060431).parts(houseStreams), rnd = () => streams.next();

  const archetypes = buildHouseArchetypes();
  // The seeded setbacks follow the street they were drawn for. Plots that the
  // present street needs are dropped further down.
  const koile = {...ANCIENT_ROADS.find(road=>road.id==='koile_road'),pts:formerLines.koile_road};
  const agoraEntry=ANCIENT_ROADS.find(road=>road.id==='panathenaic_way').pts;
  houseCharts(archetypes);
  archetypes.forEach(knit); // after the charts, so that the baked wall light keeps its places

  // Exact local footprint & architectural anchor metadata (incl. ALL front & rear doorways!) for all 18 archetypes
  const ARCH_SPECS = [
    { W: 10.6, L: 11.4, doorX: -2.12, doorLocalY: 0.72, roofY: 4.5, isTwoStory: false, flatTerrace: false, hasShopAwning: false, frontDoors: [{ x: -2.12, y: 0.72, w: 1.88 }], rearDoors: [{ x: -2.33, y: 0.72, w: 1.72 }] }, // 0
    { W: 10.2, L: 12.2, doorX: -2.04, doorLocalY: 0.72, roofY: 6.9, isTwoStory: true,  flatTerrace: false, hasShopAwning: false, frontDoors: [{ x: -2.04, y: 0.72, w: 1.88 }], rearDoors: [{ x: -2.24, y: 0.72, w: 1.72 }] }, // 1
    { W: 9.6,  L: 10.8, doorX: -1.92, doorLocalY: 0.72, roofY: 5.3, isTwoStory: false, flatTerrace: false, hasShopAwning: true,  frontDoors: [{ x: -1.92, y: 0.72, w: 1.88 }], rearDoors: [{ x: -2.11, y: 0.72, w: 1.72 }] }, // 2
    { W: 16.0, L: 17.0, doorX: -3.20, doorLocalY: 0.72, roofY: 7.4, isTwoStory: true,  flatTerrace: false, hasShopAwning: false, frontDoors: [{ x: -3.20, y: 0.72, w: 2.08 }], rearDoors: [{ x: -3.52, y: 0.72, w: 1.78 }] }, // 3
    { W: 10.2, L: 11.6, doorX: -2.04, doorLocalY: 0.72, roofY: 4.1, isTwoStory: true,  flatTerrace: true,  hasShopAwning: false, frontDoors: [{ x: -2.04, y: 0.72, w: 1.88 }], rearDoors: [{ x: -2.24, y: 0.72, w: 1.72 }] }, // 4
    { W: 9.2,  L: 10.4, doorX: -1.84, doorLocalY: 0.72, roofY: 6.3, isTwoStory: true,  flatTerrace: false, hasShopAwning: false, frontDoors: [{ x: -1.84, y: 0.72, w: 1.88 }], rearDoors: [{ x: -2.02, y: 0.72, w: 1.72 }] }, // 5
    { W: 16.3, L: 10.8, doorX: -5.69, doorLocalY: 0.72, roofY: 4.2, isTwoStory: true,  flatTerrace: true,  hasShopAwning: true,  frontDoors: [{ x: -5.69, y: 0.72, w: 1.82, zOff: -0.20 }, { x: 2.41, y: 0.72, w: 1.82, zOff: 0.10 }], rearDoors: [{ x: -5.85, y: 0.72, w: 1.70, zOff: -0.20 }, { x: 2.25, y: 0.72, w: 1.70, zOff: -0.10 }] }, // 6
    { W: 7.4,  L: 10.2, doorX: -1.63, doorLocalY: 0.72, roofY: 9.3, isTwoStory: true,  flatTerrace: false, hasShopAwning: false, frontDoors: [{ x: -1.63, y: 0.72, w: 1.76 }, { x: 1.63, y: 0.72, w: 2.02 }], rearDoors: [] }, // 7
    { W: 10.2, L: 9.8,  doorX: 0.00,  doorLocalY: 0.62, roofY: 5.0, isTwoStory: false, flatTerrace: false, hasShopAwning: true,  frontDoors: [{ x: 0.00, y: 0.62, w: 2.75, zOff: 2.34 }], rearDoors: [{ x: 1.84, y: 0.62, w: 1.72 }] }, // 8
    { W: 15.6, L: 16.4, doorX: 0.00,  doorLocalY: 0.72, roofY: 7.8, isTwoStory: true,  flatTerrace: false, hasShopAwning: false, frontDoors: [{ x: 0.00, y: 0.72, w: 2.48 }], rearDoors: [{ x: -3.43, y: 0.72, w: 1.76 }] }, // 9
    { W: 9.6,  L: 10.4, doorX: 0.00,  doorLocalY: 0.68, roofY: 5.1, isTwoStory: false, flatTerrace: false, hasShopAwning: true,  frontDoors: [{ x: 0.00, y: 0.68, w: 2.60 }], rearDoors: [] }, // 10
    { W: 8.4,  L: 8.6,  doorX: 0.00,  doorLocalY: 0.72, roofY: 4.4, isTwoStory: false, flatTerrace: false, hasShopAwning: true,  frontDoors: [{ x: 0.00, y: 0.72, w: 2.60 }], rearDoors: [] }, // 11
    { W: 10.0, L: 12.6, doorX: -2.00, doorLocalY: 0.72, roofY: 4.2, isTwoStory: true,  flatTerrace: true,  hasShopAwning: false, frontDoors: [{ x: -2.00, y: 0.72, w: 1.88 }], rearDoors: [{ x: 1.80, y: 2.62, w: 1.74 }] }, // 12
    { W: 8.6,  L: 9.4,  doorX: -1.89, doorLocalY: 0.72, roofY: 4.5, isTwoStory: true,  flatTerrace: false, hasShopAwning: true,  frontDoors: [{ x: -1.89, y: 0.72, w: 1.84 }], rearDoors: [{ x: 1.89, y: 0.72, w: 1.72 }] }, // 13
    { W: 12.6, L: 12.4, doorX: 2.10,  doorLocalY: 0.72, roofY: 6.9, isTwoStory: true,  flatTerrace: false, hasShopAwning: false, frontDoors: [{ x: 2.10, y: 0.72, w: 2.55 }, { x: -4.10, y: 0.72, w: 1.84 }], rearDoors: [{ x: -2.77, y: 0.72, w: 1.74 }] }, // 14
    { W: 11.2, L: 11.6, doorX: 0.00,  doorLocalY: 0.72, roofY: 7.3, isTwoStory: true,  flatTerrace: false, hasShopAwning: false, frontDoors: [{ x: 0.00, y: 0.72, w: 2.72 }], rearDoors: [{ x: -2.69, y: 0.72, w: 1.74 }] }, // 15
    { W: 9.6,  L: 10.4, doorX: -1.73, doorLocalY: 0.72, roofY: 3.8, isTwoStory: false, flatTerrace: true,  hasShopAwning: false, frontDoors: [{ x: -1.73, y: 0.72, w: 1.88 }], rearDoors: [] }, // 16
    { W: 11.0, L: 11.6, doorX: 0.80,  doorLocalY: 0.72, roofY: 6.6, isTwoStory: true,  flatTerrace: true,  hasShopAwning: false, frontDoors: [{ x: 0.80, y: 0.72, w: 1.88 }], rearDoors: [{ x: -2.42, y: 0.72, w: 1.72 }] }, // 17
  ];

  // The timber gate in the court wall of the houses with an open side (buildOikiaArchetype, openSideWing).
  for(const i of [0,4,5])ARCH_SPECS[i].sideDoors=[{x:ARCH_SPECS[i].W/2+.06,z:.225,y:.74,w:1.45}];

  // Deterministic organic contour-warped parcel planner across the 215-hectare walled city + suburbs
  const placements = Array.from({ length: archetypes.length }, () => []);
  const basementSpots = [];
  const cellarCandidates = [];
  const roofCandidates=[];
  const doorstepCandidates = [], terraceCandidates = [];
  const entryStairBuckets = STAIR_TIERS.map(() => []);
  // Live mathematical ground-audit telemetry across ALL city buildings & doorways
  let totalDoorsAudited = 0;
  let stairsBuilt = 0;
  let frontStairsBuilt = 0;
  let rearStairsBuilt = 0;
  let missingStairsGt22cm = 0;
  let tallRisersGt22cm = 0;
  let hangingFeetGt22cm = 0;
  let maxRiserM = 0;
  let maxFirstStepM = 0;
  // 4 independent composable modular add-on lists
  const addonPergolaSpots = [];
  const addonBalconySpots = [];
  const addonPortalSpots = [];
  const addonChimneySpots = [];
  const addonDovecoteSpots = [];
  const addonAwningSpots = [];

  const heroonSpots = [];
  const kreneSpots = [];
  const cellMap = new Map();
  const cellKey = (cx, cz) => `${cx},${cz}`;

  const isParcelFree = (x, z, radius) => {
    const cx = Math.floor(x / 12), cz = Math.floor(z / 12);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = cellMap.get(cellKey(cx + dx, cz + dz));
        if (!list) continue;
        for (const p of list) {
          if (Math.hypot(x - p.x, z - p.z) < radius + p.r) return false;
        }
      }
    }
    return true;
  };
  const reserveParcel = (x, z, r) => {
    const cx = Math.floor(x / 12), cz = Math.floor(z / 12);
    const k = cellKey(cx, cz);
    if (!cellMap.has(k)) cellMap.set(k, []);
    cellMap.get(k).push({ x, z, r });
  };
  const farFromAll = (spots, x, z, minDist) => {
    for (const s of spots) {
      if (Math.hypot(x - s[0], z - s[1]) < minDist) return false;
    }
    return true;
  };

  /**
   * Sample terrain height at all 4 rotated footprint corners, all 4 facade midpoints,
   * center, and front/back doorway aprons so ZERO doors can ever be buried by rising dirt!
   */
  const sampleParcelTerrain = (x, z, rotY, halfW, halfL, doorLocalX, ground=heightAt, rearX=-doorLocalX) => {
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const toW = (lx, lz) => [x + lx * cosR + lz * sinR, z - lx * sinR + lz * cosR];
    const hw = halfW + 0.30;
    const hl = halfL + 0.30;

    const hC = ground(x, z);
    const p00 = toW(-hw, -hl); const h00 = ground(p00[0], p00[1]);
    const p10 = toW( hw, -hl); const h10 = ground(p10[0], p10[1]);
    const p01 = toW(-hw,  hl); const h01 = ground(p01[0], p01[1]);
    const p11 = toW( hw,  hl); const h11 = ground(p11[0], p11[1]);
    const pF = toW(0,  hl); const hFront = ground(pF[0], pF[1]);
    const pB = toW(0, -hl); const hBack  = ground(pB[0], pB[1]);
    const pL = toW(-hw, 0); const hLeft  = ground(pL[0], pL[1]);
    const pR = toW( hw, 0); const hRight = ground(pR[0], pR[1]);
    const pDoor = toW(doorLocalX, halfL + 0.35);
    const hDoorGround = ground(pDoor[0], pDoor[1]);
    const pBackDoor = toW(rearX, -(halfL + 0.35));
    const hBackDoorGround = ground(pBackDoor[0], pBackDoor[1]);

    const hMax = Math.max(hC, h00, h10, h01, h11, hFront, hBack, hLeft, hRight, hDoorGround, hBackDoorGround);
    const hMin = Math.min(hC, h00, h10, h01, h11, hFront, hBack, hLeft, hRight);
    return {
      hC, h00, h10, h01, h11, hFront, hBack, hLeft, hRight,
      hDoorGround, hBackDoorGround, hMax, hMin, dh: hMax - hMin,
      doorWorldX: pDoor[0], doorWorldZ: pDoor[1],
      toW,ground,
    };
  };

  // Keep the seeded workshop reservations independent of the final
  // kiln positions, which also have to clear the surrounding houses.
  let workshopReservations=0;

  // Vivid, historically authentic Classical Mediterranean architectural plaster palette
  // (Aegean chalk-white, warm Pentelic travertine, rich Attic honey-ochre, sun-baked Pompeian terracotta/coral, sage-olive & dusty rose!)
  const wallPalette = fantasy ? [
    0xeee7da, 0xe8dfd0, 0xe4dac8, 0xede5d6,                     // Crisp sunlit Aegean chalk-white limewash
    0xdccfb8, 0xd4c4a8, 0xd8cab2, 0xcfbc9e,                     // Warm Pentelic limestone cream & travertine
    0xe0b262, 0xd6a04e, 0xe4be78, 0xc99244, 0xdca858,           // Vibrant sun-baked Attic honey-ochre & saffron plaster
    0xc86e4c, 0xbc6042, 0xd2805c, 0xb4583c, 0xcc7656,           // Rich Mediterranean Pompeian terracotta & burnt coral
    0xb6be98, 0xa8b28c, 0xc0c6a4,                               // Weathered Aegean sage-olive & celadon mineral wash
    0xd0967c, 0xc6886e,                                         // Dusty Mediterranean rose-ochre
    0xbac2c6,                                                   // Rare weathered Aegean slate-blue mineral wash accent
  ] : [
    // Pale mineral finishes and clay washes. The colours and frequencies
    // are interpretive. No surviving sample gives a citywide palette.
    0xf0ebdf,0xe4e2d9,0xebe5d7,0xdcd8cf,0xf1eee6,0xe8dfce,
    0xe6e2d2,0xe9e2d2,0xe8dccd,0xeae5da,0xe2d9c8,0xece0c6,
    0xe0cda9,0xe2c5ae,0xd3ad90,0xe6d0a8,
  ];
  // The brighter alternate palette is a pictorial convention.
  const villaWallPalette = fantasy ? [
    0xc66446, 0xb8563c, // Rich Pompeian terracotta-crimson stucco
    0xe0b05c, 0xd29c48, // Luminous Attic saffron-ochre fresco plaster
    0xd68c64,           // Sun-baked coral-apricot
    0xb4be96,           // Aristocratic Aegean olive-celadon wash
    0xeee7da, 0xe6ddd0, // Crisp sunlit Aegean chalk-white limewash
    0xd8cab2,           // Warm travertine ivory
  ] : [0xede8db,0xf3eee1,0xe4dbca,0xe8d6bb,0xebdec4,0xe2c4a0];
  // Crisp sunlit Pentelic marble-ivory stucco for Heroon shrines & Krene fountain houses
  const civicWallPalette = [0xeee7da, 0xe6ddd0, 0xdccfb8, 0xd6c7ae];

  // Rich, diverse kiln-fired Mediterranean clay roof tile palette (deep kiln-red, sienna, golden Corinthian buff, rose-clay, dark weathered umber!)
  const roofPalette = fantasy ? [
    0x9c3e26, 0xb0482e, 0xa6422a, 0xba5234, // Deep sun-baked kiln-red Attic terracotta
    0xc2623a, 0xb65632, 0xc86c42, 0xaa4c2c, // Rich warm Attic burnt sienna
    0xd6a662, 0xc89650, 0xdcb06e, 0xbc8c4c, // Golden honey-ochre Corinthian buff clay tiles
    0xb66254, 0xa65448, 0xc26e5e,           // Dusty Mediterranean rose-terracotta
    0x7e4e3a, 0x8c5a44, 0x8a6448,           // Aged dark umber & weathered kiln-brown clay
    0xcab082, 0xbfa274,                     // Sun-bleached warm straw-clay tiles
  ] : [
    // Attic clay fires from pale buff through orange-brown, seldom red. The
    // sky and the grade both add colour, so the tints stay below it.
    0xb07a5c,0xb98463,0xa66f52,0xc08d6a,0xb5805f,0xaa7455,0xc49570,0xbb8a66,0xcaa17c,0xbf9a78,
    0xd0ac86,0xb79272,0xad7860,0xa06c52,0xb8836a,0x8f6a54,0x9a7258,0xa37c62,0xc8a684,0xbd9c7c,
  ];
  /**
   * Iteratively evaluate ground elevation at a doorway threshold AND actual stair foot,
   * selecting the exact ergonomic stair tier (0.14..0.212m risers, deep -1.15m skirt) so
   * ZERO doorways citywide lack stairs (> 0.18m), have tall risers (> 0.22m), or hanging feet!
   * On extreme hillsides where a straight outward flight would plunge > 16 steps downhill,
   * turns the flight 90° to descend cleanly along the gentler hillside contour (parallel to facade)!
   */
  const landings = [],doorCount = new Map();
  let lastStair,lastLanding;
  const plannedDoors=[],doorPads=[],doorGalleries=[],doorBoards=[];
  const sills = []; // [x,y,z,turn] of the street doors, for the night lamps.
  const placeErgonomicDoorStair = ({
    terrain, rotY, doorLocalX, edgeZ, faceSign, yDoor, stairW = STAIR_BASE_WIDTH, isRear = false, alongStreet = false,
    paired=false, turn, room=Infinity, house,
  }) => {
    // Doors are named by their house and side, counted as the house lists them.
    const side=isRear?'rear':'front',door=house&&(doorCount.set(house+side,(doorCount.get(house+side)??-1)+1),house+'/'+side+doorCount.get(house+side));
    totalDoorsAudited++;lastStair=lastLanding=null;
    let halfSW = stairW * 0.5;
    const sampleOutwardBand = (zDist) => {
      const zS = edgeZ + faceSign * zDist;
      const pC = terrain.toW(doorLocalX, zS);
      const pL = terrain.toW(doorLocalX - faceSign * halfSW, zS);
      const pR = terrain.toW(doorLocalX + faceSign * halfSW, zS);
      return Math.min(terrain.ground(pC[0], pC[1]), terrain.ground(pL[0], pL[1]), terrain.ground(pR[0], pR[1]));
    };

    const hNear = Math.min(sampleOutwardBand(0.18), sampleOutwardBand(0.38));
    const initDrop = yDoor - hNear;
    if (initDrop <= 0.18) {
      if (showApproaches) {
        const [x,z] = terrain.toW(doorLocalX,edgeZ);
        landings.push(lastLanding={door,plotX:terrain.toW(0,0)[0],plotZ:terrain.toW(0,0)[1],x,z,rotY:faceSign>0 ? rotY : rotY+Math.PI,width:stairW,front:!isRear});
        if(!isRear)sills.push([x,yDoor,z,faceSign>0 ? rotY : rotY+Math.PI]);
      }
      const step = Math.max(0, initDrop);
      if (step > maxFirstStepM) maxFirstStepM = step;
      if (step > 0.22) missingStairsGt22cm++;
      return;
    }

    const solveFlight = (sampleFoot, startDrop) => {
      let actualDrop = Math.max(0.185, startDrop);
      let tierIdx = pickErgonomicStairTier(actualDrop);
      let nSteps = STAIR_TIERS[tierIdx];
      let hFoot = yDoor - actualDrop;
      for (let iter = 0; iter < 8; iter++) {
        const runLen = getStairRunLength(nSteps);
        hFoot = sampleFoot(runLen);
        const newDrop = Math.max(0.185, yDoor - hFoot);
        const nextTierIdx = pickErgonomicStairTier(newDrop);
        if (nextTierIdx === tierIdx && Math.abs(newDrop - actualDrop) < 0.015) {
          actualDrop = newDrop;
          break;
        }
        tierIdx = nextTierIdx;
        nSteps = STAIR_TIERS[tierIdx];
        actualDrop = newDrop;
      }
      return { tierIdx, nSteps, actualDrop, hFoot, riserH: actualDrop / nSteps };
    };

    // 1. Try straight outward flight (+Z or -Z)
    let best = solveFlight((runLen) => {
      const hAtFoot = sampleOutwardBand(runLen);
      const pApron = terrain.toW(doorLocalX, edgeZ + faceSign * (runLen + 0.18));
      return Math.min(hAtFoot, terrain.ground(pApron[0], pApron[1]));
    }, initDrop);
    let chosenOrig = terrain.toW(doorLocalX, edgeZ);
    let chosenRotY = faceSign > 0 ? rotY : rotY + Math.PI;
    let sideAccess=0;

    // A fitted flight may follow the street even if it takes a few
    // more steps. On paired doors, automatic turns run away from the
    // other landing so the two flights never cross at their feet.
    const direction=alongStreet?1:turn;
    // `room` is how far a flight may reach into a lane, so its middle stays
    // open. A longer one turns along the wall and gets narrower.
    const tight=getStairRunLength(best.nSteps)>room;
    if(tight){stairW=Math.max(.95,Math.min(stairW,room));halfSW=stairW*.5}
    if (tight || direction || (direction===undefined && best.nSteps>12)) {
      const sideCenterZ = edgeZ + faceSign * (halfSW - 0.10);
      const options=direction ? [direction] : paired ? [Math.sign(doorLocalX)] : [-1,1];
      let turned=false;
      for (const turnSign of options) {
        const origX = doorLocalX - turnSign * 0.35;
        const cand = solveFlight((runLen) => {
          const xS = origX + turnSign * runLen;
          const pC = terrain.toW(xS, sideCenterZ);
          const pIn = terrain.toW(xS, sideCenterZ - faceSign * (halfSW - 0.08));
          const pOut = terrain.toW(xS, sideCenterZ + faceSign * (halfSW - 0.08));
          const pApr = terrain.toW(xS + turnSign * 0.18, sideCenterZ);
          return Math.min(
            terrain.ground(pC[0], pC[1]),
            terrain.ground(pIn[0], pIn[1]),
            terrain.ground(pOut[0], pOut[1]),
            terrain.ground(pApr[0], pApr[1]),
          );
        }, initDrop);
        if (direction || tight&&!turned || cand.actualDrop < best.actualDrop - 0.15) {
          turned=true;
          best = cand;
          chosenOrig = terrain.toW(origX, sideCenterZ);
          chosenRotY = rotY + turnSign * Math.PI * 0.5;
          sideAccess=faceSign*turnSign;
        }
      }
    }

    const fitted=facingFlights.find(([x,z,n,,rear,side=0])=>side===sideAccess&&
      Math.abs(chosenOrig[0]-x)<.001&&Math.abs(chosenOrig[1]-z)<.001&&
      best.nSteps===n&&isRear===rear);
    const nSteps=fitted?fitted[3]:best.nSteps;
    const tierIdx=fitted?STAIR_TIERS.indexOf(nSteps):best.tierIdx;
    const scaleZ=fitted ? (fitted[6]??.83) : 1;
    if(fitted?.[7])stairW=fitted[7];
    // Measuring the lowest cheek keeps the masonry seated, but on a
    // crossfall it can bury the last tread. Fit the walking line to the
    // rendered ground triangles while preserving the length of the run.
    const c=Math.cos(chosenRotY),s=Math.sin(chosenRotY);
    const ground=(d,a=0)=>atticaGround(chosenOrig[0]+d*s+a*c,chosenOrig[1]+d*c-a*s);
    const foot=getStairRunLength(nSteps)*scaleZ;
    const left=ground(foot,-.31),right=ground(foot,.31),centre=ground(foot);
    const low=Math.min(left,right,centre,ground(foot+.18));
    // A single step can sit a little below the door sill.
    const landingY=nSteps===1?Math.min(yDoor,low+.211):yDoor;
    let riserH=fitted?(yDoor-low)/nSteps:best.riserH;
    if(nSteps>1){
      const mid=foot-.5*(sideAccess?turningLanding(nSteps).tread:STAIR_STEP_TREAD)*scaleZ;
      const high=Math.max(left,right,centre,ground(mid),ground(mid,-.31),ground(mid,.31));
      const tread=Math.min(low+.211,Math.max(high+.019,yDoor-(nSteps-1)*riserH));
      riserH=Math.min(.216,Math.max(.077,(yDoor-tread)/(nSteps-1)));
    }
    const scaleY=riserH/STAIR_STEP_RISE;
    const yBottomTread=landingY-(nSteps-1)*riserH;
    const firstStepRise=Math.max(0,yBottomTread-low);
    const ySkirtBot=landingY-(nSteps*STAIR_STEP_RISE+stairSkirtDepth(sideAccess))*scaleY;
    const hangingFoot=Math.max(0,ySkirtBot-Math.min(low,ground(foot,-stairW/2),ground(foot,stairW/2)));

    if (riserH > maxRiserM) maxRiserM = riserH;
    if (firstStepRise > maxFirstStepM) maxFirstStepM = firstStepRise;
    if (riserH > 0.22) tallRisersGt22cm++;
    if (hangingFoot > 0.22) hangingFeetGt22cm++;

    if (showApproaches) {
      if(!isRear&&!sideAccess)sills.push([chosenOrig[0],landingY,chosenOrig[1],chosenRotY]);
      // The foot may have turned 90 degrees on a steep hill. Use the
      // solved flight rather than projecting the original door normal.
      landings.push(lastLanding={door,plotX:terrain.toW(0,0)[0],plotZ:terrain.toW(0,0)[1],x:chosenOrig[0]+foot*s,z:chosenOrig[1]+foot*c,rotY:chosenRotY,width:stairW,front:!isRear});
    }
    const placed={
      x: chosenOrig[0],
      y: landingY,
      z: chosenOrig[1],
      rotY: chosenRotY,
      sideAccess,
      scaleX: stairW / STAIR_BASE_WIDTH,
      scaleY,
      scaleZ,
    };
    entryStairBuckets[tierIdx].push(placed);
    lastStair={n:nSteps,p:placed,bucket:entryStairBuckets[tierIdx]};
    stairsBuilt++;
    if (isRear) rearStairsBuilt++;
    else frontStairsBuilt++;
    if (!isRear && chosenRotY === rotY) {
      return {x:chosenOrig[0], y:landingY, z:chosenOrig[1], rotY, width:stairW,
        rise:riserH, steps:nSteps, landing:STAIR_TOP_LANDING_D*scaleZ, tread:STAIR_STEP_TREAD*scaleZ};
    }
  };

  // Unpainted construction timber dominates. Shutter colours are estimates.
  const woodPalette = fantasy ? [
    0x8e5c36, 0xa26c40, 0x7c4e2e, // Rich sun-aged Attic cedar
    0x6e4a2c, 0xb88a54,           // Deep oiled oak & golden honey-cypress
    0x567444, 0x6a8654, 0x4a663c, // Rich Mediterranean olive-green & sage shutters
    0x3a6288, 0x4c7498,           // Vibrant Aegean indigo-blue shutters
    0x9e4434, 0xb0503e,           // Venetian oxide-red / madder-stained shutters
    0xc49248,                     // Sunlit Aegean mineral ochre timber
  ] : [0x815b43,0x76583c,0x93704e,0x93613b,0x69503e,0x895340,0x6a7057,0x765b48];
  // The planned streets: limewash first, then warm washes from the Greek
  // pigment range, with doors and shutters painted. No exterior finish
  // survives to give the true mix. This is the owner's choice (D20).
  const streetWalls=fantasy?wallPalette:[
    0xf7f3ea,0xf3efe4,0xf8f4ec,0xf5f1e6,0xfaf6ee,0xf1ebdd,0xf6f2e8,0xf4eee2,0xf9f5ed,0xf2ede0,
    0xf6f1e5,0xf8f5ee,0xf3eddf,0xe9d3a8,0xe6c98f,0xeccfb9,0xe2bfa3,0xb7654c,0xcfdadb,0xd5d9c2,
  ],streetWood=fantasy?woodPalette:[
    0x63767e,0x667d7e,0x7a8a90,0x657f58,0x7b886c,0x8e5645,0x996550,0xa88a5b,0x815b43,0x93704e,0x6a4a34,0x8a6a4e,0x76583c,
  ];
  // Awnings of the houses: linen as it comes from the loom, bleached or gone
  // grey in the sun, some dyed with ochre, a few with madder. Dark dyes were
  // dear and make no shade cloth. Conjecture: no awning survives.
  const clothPalette = [
    0xddcfb0, 0xe6dac0, // undyed flax
    0xb4694c, 0xc08a68, // madder, faded
    0xd2a55c, 0xdcb878, // yellow ochre
    0xc4925e,           // red ochre, washed out
    0xcfc4a4,           // flax gone grey
    0xefe4cc, 0xe2d4b8, // bleached linen
  ];

  // Mixed local stone colours. No individual quarry attribution.
  const soclePalette = [
    0xd8d4c8,0xd4c7b0,0xb8c2ca,0xabbbc7,0xcac2b8,0xbeb5aa,0xddd9d1,0xcccaca,
  ];
  // The tone of a house's stone foot. The platform below it on a slope takes the same.
  const socleTone = (p, col) => {
    const [a, b, c] = [[12.9898, 78.233, 43758.5453], [39.3468, -11.135, 24634.6345], [73.156, 52.235, 19532.4213]].map(([u, v, w]) => Math.abs(Math.sin(p.x * u + p.z * v) * w) % 1);
    return col.setHex(pickSocleHex(p.x, p.z)).offsetHSL((b - 0.5) * 0.015, (c - 0.5) * 0.05, (a - 0.5) * 0.06);
  };
  const pickSocleHex = (px, pz) => soclePalette[Math.abs(Math.floor(Math.sin(px * 12.9898 + pz * 78.233) * 43758.5453)) % soclePalette.length];

  let maxDoorBurial = 0;

  // The same measure as slopeAt, on the unlevelled ground.
  const naturalSlope=(x,z,e)=>1-1/Math.hypot(1,(naturalHeightAt(x+e,z)-naturalHeightAt(x-e,z))/(2*e),(naturalHeightAt(x,z+e)-naturalHeightAt(x,z-e))/(2*e));
  // Pass 1: Dense organic contour-warped walled city inside the Themistoclean Wall
  // A row has its number from where it lies, not from how many came before.
  for (let gz = -880; gz <= 670; gz += 11.2) {
    const rowIdx = Math.round((gz + 880) / 11.2) + 1;
    streams.begin('row ' + rowIdx);
    const hexShift = (rowIdx % 2) * 5.6;
    for (let gx = -940; gx <= 720; gx += 11.4) {
      const bx = gx + hexShift;
      const warpX = Math.sin(gz * 0.017 + 0.4) * 9.0 + Math.cos((bx + gz) * 0.009) * 6.4;
      const warpZ = Math.cos(bx * 0.019 - 0.7) * 9.0 + Math.sin((bx - gz) * 0.011) * 6.4;
      let x = bx + warpX + (rnd() - 0.5) * 8.2;
      let z = gz + warpZ + (rnd() - 0.5) * 8.2;

      if (!isInsideHousingLimit(x, z)) continue;
      if (isWater(x, z) || isCivicOrWaterExcluded(x, z, 1.5) || isV6MonumentExcluded(x, z, 2.5)) continue;
      // Expanded Acropolis cliff escarpment exclusion (SW, South, East & North sheer bedrock skirts — ZERO cliff-glued houses!)
      if (x > -175 && x < 260 && z > -150 && z < 175) {
        const hAcro = naturalHeightAt(x, z);
        if (hAcro > 96.0 || (x > 20 && x < 225 && z > 15 && z < 160)) continue;
      }
      // Keep V4 Royal Stoa / Stoa of Zeus camera foreground (-348, -478) clear of any encroaching house frames
      if (Math.hypot(x - (-348), z - (-478)) < 26.0) continue;
      const sl = naturalSlope(x, z, 4.0);
      if (sl > 0.26) continue;

      const wallDist = distToPolylineWithTangent(x, z, HOUSING_LIMIT, true).dist;
      if (wallDist < 9.5) continue;

      const roadInfo = queryRoadReserve(x, z);
      const minClearance = roadInfo.road?.style === 'lane' ? 3.6 : 4.4;
      if (roadInfo.clearance < minClearance) continue;

      const deme = classifyDeme(x, z, true);
      // Round 41 [12]: Clustered organic courtyard voids & neighborhood pocket-garden clearings (~15% avg)
      // break up wall-to-wall residential blocks into authentic Mediterranean alleys & open courtyards!
      const voidField = Math.sin(x * 0.042 + 1.1) * Math.cos(z * 0.042 - 0.7);
      if (rnd() < (voidField > 0.30 ? 0.32 : 0.095)) continue;

      let archIdx = 0;
      let footprintR = 5.2;
      const rPick = rnd();

      // Scatter Heroa shrines & Krenai fountain houses on gentler intersections,
      // and prefer Stepped Split-Level Hillside Houses (Arch 12) on steeper slopes!
      if (sl < 0.16 && wallDist > 16.0 && roadInfo.clearance < 26.0 && farFromAll(heroonSpots, x, z, 92.0) && rnd() < 0.18) {
        archIdx = 10;
        footprintR = 6.0;
      } else if (sl < 0.14 && wallDist > 15.0 && roadInfo.clearance < 18.0 && farFromAll(kreneSpots, x, z, 112.0) && rnd() < 0.22) {
        archIdx = 11;
        footprintR = 5.4;
      } else if (sl > 0.105 && rPick < 0.32) {
        // Steep hillside parcels naturally favor Split-Level (12), Terraced Oikia (4) or Stepped Flat-Terrace (17)
        archIdx = rPick < 0.16 ? 12 : rPick < 0.24 ? 17 : 4;
      } else if (deme === 'industrial_district' || deme === 'inner_kerameikos') {
        if (rnd() < 0.045 && workshopReservations < 56) {
          workshopReservations++;
          reserveParcel(x, z, 4.2);
          continue;
        }
        // Rich Classical variety: ~18% tiled-coping flat-terrace houses (16 & 17) + ~82% gabled/hipped/courtyard terracotta roofs!
        archIdx = rPick < 0.09 ? 16 : rPick < 0.18 ? 17 : rPick < 0.34 ? 8 : rPick < 0.46 ? 13 : rPick < 0.58 ? 2
          : rPick < 0.70 ? 7 : rPick < 0.79 ? 6 : rPick < 0.87 ? 14 : rPick < 0.94 ? 4 : 5;
      } else if (deme === 'melite_koile') {
        archIdx = rPick < 0.08 ? 16 : rPick < 0.16 ? 17 : rPick < 0.24 ? 9 : rPick < 0.31 ? 3 : rPick < 0.44 ? 12
          : rPick < 0.56 ? 15 : rPick < 0.68 ? 14 : rPick < 0.78 ? 7 : rPick < 0.87 ? 4 : rPick < 0.94 ? 13 : 1;
      } else if (deme === 'kydathenaion' || deme === 'kollytos') {
        archIdx = rPick < 0.08 ? 16 : rPick < 0.16 ? 17 : rPick < 0.24 ? 9 : rPick < 0.32 ? 3 : rPick < 0.44 ? 15
          : rPick < 0.56 ? 14 : rPick < 0.67 ? 7 : rPick < 0.76 ? 13 : rPick < 0.84 ? 8 : rPick < 0.92 ? 6 : 12;
      } else {
        archIdx = rPick < 0.09 ? 16 : rPick < 0.18 ? 17 : rPick < 0.25 ? 9 : rPick < 0.38 ? 15 : rPick < 0.50 ? 14
          : rPick < 0.61 ? 13 : rPick < 0.72 ? 7 : rPick < 0.81 ? 8 : rPick < 0.88 ? 6 : rPick < 0.94 ? 12 : 4;
      }

      // On sloped hills (sl > 0.09), avoid open-porch shop archetypes (2, 8) in favor of solid hillside forms (12, 14, 17)
      if (sl > 0.09 && (archIdx === 2 || archIdx === 8)) {
        archIdx = rPick < 0.40 ? 12 : rPick < 0.72 ? 17 : 14;
      }

      if (archIdx === 3 || archIdx === 9) footprintR = 8.2;
      else if (archIdx === 6) footprintR = 6.8;
      else if (archIdx === 14) footprintR = 6.3;
      else if (archIdx === 12 || archIdx === 15 || archIdx === 17) footprintR = 5.8;
      else if (archIdx === 7 || archIdx === 13) footprintR = 5.0;
      else if (archIdx === 8) footprintR = 5.5;

      const minWallDist = (archIdx === 3 || archIdx === 9) ? 16.5 : (archIdx === 6 || archIdx === 14) ? 13.5 : 9.5;
      if (wallDist < minWallDist) continue;

      if (!isParcelFree(x, z, footprintR)) continue;

      const spec = ARCH_SPECS[archIdx];
      const isLandmark = archIdx === 10 || archIdx === 11;
      let scaleX = isLandmark ? (0.94 + rnd() * 0.14) : (0.84 + rnd() * 0.34);
      let scaleZ = isLandmark ? (0.94 + rnd() * 0.14) : (0.84 + rnd() * 0.34);
      const scaleY = (archIdx === 7 || archIdx === 13)
        ? (0.94 + rnd() * 0.14)
        : isLandmark
          ? (0.96 + rnd() * 0.10)
          : (0.86 + rnd() * 0.32);

      // Compute terrain gradient for hillside contour alignment
      const dhx = naturalHeightAt(x + 3.0, z) - naturalHeightAt(x - 3.0, z);
      const dhz = naturalHeightAt(x, z + 3.0) - naturalHeightAt(x, z - 3.0);
      const gradLen = Math.hypot(dhx, dhz) || 1;
      const dxDown = -dhx / gradLen;
      const dzDown = -dhz / gradLen;
      const downRotY = Math.atan2(-dhx, -dhz);

      // Initial organic orientation: road-hugging near streets, contour-following on hills, block-varied & grid-broken inside
      const roadAngle = -Math.atan2(roadInfo.tz, roadInfo.tx);
      const organicDrift = Math.sin(x * 0.022 - z * 0.018) * 0.32;
      let baseAngle = roadAngle + (roadInfo.clearance > 14.0 ? organicDrift : organicDrift * 0.35);
      if (sl > 0.075 && roadInfo.clearance > 12.0) {
        baseAngle = downRotY;
      } else if (roadInfo.clearance > 20.0) {
        const blockHash = Math.sin(Math.floor(x / 34) * 12.9898 + Math.floor(z / 34) * 78.233) * 43758.5453;
        const frac = blockHash - Math.floor(blockHash);
        baseAngle = roadAngle + organicDrift + (frac < 0.42 ? Math.PI * 0.25 : frac < 0.72 ? -Math.PI * 0.25 : (frac - 0.5) * 1.15);
      }
      const quarterTurn = (isLandmark || archIdx === 12) ? 0 : (Math.floor(rnd() * 4) * Math.PI) / 2;
      const yawSpread = roadInfo.clearance > 14.0 ? 0.46 : 0.26;
      let rotY = baseAngle + quarterTurn + (rnd() - 0.5) * yawSpread;

      // Step 1: 9-point footprint terrain sampling
      let halfW = spec.W * 0.5 * scaleX;
      let halfL = spec.L * 0.5 * scaleZ;
      let doorLocalX = spec.doorX * scaleX;
      let terrain = sampleParcelTerrain(x, z, rotY, halfW, halfL,doorLocalX,naturalHeightAt);

      // Step 2: Steep-slope contour alignment (dh > 0.75m):
      // Main street entrance (+Z) MUST face downhill or level contour — NEVER slam a door into an uphill bank!
      if (terrain.dh > 0.75) {
        const frontDotDown = Math.sin(rotY) * dxDown + Math.cos(rotY) * dzDown;
        if (archIdx === 12 || (sl > 0.14 && roadInfo.clearance > 10.0)) {
          // Split-level hillside houses & steep slope houses align directly downhill (+Z downhill, -Z stepped uphill!)
          rotY = downRotY + (rnd() - 0.5) * 0.14;
        } else if (frontDotDown < -0.15) {
          // Flip 180° so building stays parallel to street while entrance faces downhill!
          rotY += Math.PI;
        }
        terrain = sampleParcelTerrain(x, z, rotY, halfW, halfL,doorLocalX,naturalHeightAt);
      }

      // Reject sheer cliff-edge parcels (dh > 3.6m, or > 2.6m near Acropolis bedrock) BEFORE reserving!
      const nearAcropolisRock = x > -185 && x < 265 && z > -155 && z < 180;
      if (terrain.dh > (nearAcropolisRock ? 2.6 : 3.6)) continue;

      reserveParcel(x, z, footprintR);
      if (archIdx === 10) heroonSpots.push([x, z]);
      if (archIdx === 11) kreneSpots.push([x, z]);

      // The springhouse between the Melite workshops needs a shallower
      // court and a flight parallel to the Street of the Marble Workers.
      // Keep the original parcel reservation and seed for its neighbours.
      const meliteSpring = archIdx === 11 && roadInfo.road?.id === 'street_of_marble_workers'
        && Math.hypot(x + 481.2, z + 181.5) < 2;
      if (meliteSpring) {
        x += 1.7 * roadInfo.tz - 2.4 * roadInfo.tx;
        z -= 1.7 * roadInfo.tx + 2.4 * roadInfo.tz;
        rotY = roadAngle;
        scaleZ = .82;
        halfL = spec.L * .5 * scaleZ;
        terrain = sampleParcelTerrain(x,z,rotY,halfW,halfL,doorLocalX,naturalHeightAt);
      } else if (archIdx === 8 && Math.hypot(x + 486.2, z + 165.1) < 2) {
        // Across the bend the workshop's extended porch has its own
        // side stair. Draw the whole plot back from the other kerb.
        x += 2.8;
        z += .34;
        terrain = sampleParcelTerrain(x,z,rotY,halfW,halfL,doorLocalX,naturalHeightAt);
      }

      // Southeast Agora. The rear wall of this courtyard projected
      // 2.35 m across the Way. Pull the whole block off the road and
      // leave two metres between its corner and the neighbouring house.
      if (archIdx === 14 && Math.hypot(x + 279.03, z + 338.90) < 1) {
        x += 4.2*Math.sin(rotY) - 2.2*Math.cos(rotY);
        z += 4.2*Math.cos(rotY) + 2.2*Math.sin(rotY);
        terrain = sampleParcelTerrain(x,z,rotY,halfW,halfL,doorLocalX,naturalHeightAt);
      }

      // Leave the full lane clear of the projecting cheek stones. In
      // these three courts the approaches face the street, two from
      // rear doors. Hold the opposite wall and all plot reservations
      // fixed, then solve the stairs again on the shortened footprint.
      const textileCourt = archIdx===12 && Math.hypot(x-244.38,z+328.61)<1;
      const retreat = archIdx===6 && Math.hypot(x+204.04,z+605.65)<1 ? 2.52
        : textileCourt ? -1.54
        : archIdx===4 && Math.hypot(x+275.49,z+666.38)<1 ? -.84
        : 0;
      if(retreat){
        x-=Math.sin(rotY)*retreat*.5;
        z-=Math.cos(rotY)*retreat*.5;
        scaleZ-=Math.abs(retreat)/spec.L;
        halfL=spec.L*.5*scaleZ;
        terrain=sampleParcelTerrain(x,z,rotY,halfW,halfL,doorLocalX,naturalHeightAt);
      }

      // Fit the actual terraces and stairs to the collector street
      // after the original plot reservations have been recorded.
      const northPlot=skambonidaiPlot(archIdx,x,z,roadAngle);
      const southPlot=kollytosPlot(archIdx,x,z);
      const plot=northPlot||southPlot;
      // Keep the original distance band for the seeded rooftop details.
      const nearAgora=northPlot && Math.hypot(x+360,z+420)<300;
      if(plot){
        x=plot.x;
        z=plot.z;
        rotY=plot.rotY??rotY;
        scaleX=plot.scaleX??scaleX;
        scaleZ=plot.scaleZ??scaleZ;
        halfW=spec.W*.5*scaleX;
        halfL=spec.L*.5*scaleZ;
        doorLocalX=spec.doorX*scaleX;
        terrain=sampleParcelTerrain(x,z,rotY,halfW,halfL,doorLocalX,naturalHeightAt);
      }

      // The steep parcels above Koile turn downhill after their lot is
      // reserved. Fit the actual rotated masonry to the road, leaving
      // the uphill edge and the random sequence of adjacent lots intact.
      if (x < -470 && z > -195 && z < 340 && distToPolylineWithTangent(x,z,koile.pts).dist < 16) {
        const wall = archetypes[archIdx].wall;
        if (!wall.boundingBox) wall.computeBoundingBox();
        const inset = koileSetback(x,z,rotY,scaleX,scaleZ,wall.boundingBox,koile);
        if (inset) {
          x += inset.dx;
          z += inset.dz;
          scaleX *= inset.factor;
          scaleZ *= inset.factor;
          halfW = spec.W * .5 * scaleX;
          halfL = spec.L * .5 * scaleZ;
          doorLocalX = spec.doorX * scaleX;
          terrain = sampleParcelTerrain(x,z,rotY,halfW,halfL,doorLocalX,naturalHeightAt);
        }
      }

      // Keep the established parcel sequence outside the Agora. A house
      // crossing the stoa still consumes its palette and add-on draws.
      let reserved=overlapsSouthStoa(x,z,rotY,halfW,halfL)||
        (x>-422&&x<-350&&z>-552&&z<-505&&
         distToPolylineWithTangent(x,z,agoraEntry).dist<6+Math.hypot(halfW,halfL));

      // The lot controls the palette and optional detail draws. Resolve
      // those decisions before fitting the occupied plot so the seeded
      // neighbourhood sequence stays independent of its neighbours.
      const isV6Foreground = x > 110 && x < 175 && z > 135 && z < 195;
      const lowSlope = terrain.dh < .85;
      const nearCityDistrict = (
        Math.hypot(x, z) < 320                        // Acropolis, Tripods, South Slope
        || (nearAgora ?? Math.hypot(x + 360, z + 420) < 300) // Agora & Panathenaic Way
        || Math.hypot(x + 520, z + 130) < 260         // Melite, Koile & Pnyx Hillsides
        || Math.hypot(x - 190, z + 260) < 240         // Kydathenaion Residential Streets
        || Math.hypot(x - 320, z - 210) < 240         // Ilissos & Olympieion Flank
        || Math.hypot(x + 710, z + 800) < 260         // Kerameikos & Dipylon
      );
      const {id:house,pose,turns}=residentialPlot(archIdx,x,z);
      if(pose){
        [x,z,rotY,scaleX,scaleZ]=pose;
        halfW=spec.W*scaleX/2;
        halfL=spec.L*scaleZ/2;
        doorLocalX=spec.doorX*scaleX;
        terrain=sampleParcelTerrain(x,z,rotY,halfW,halfL,doorLocalX,naturalHeightAt);
      }

      // The fitted plots can move into the carriageway or across the
      // hall stairs. Reserve space after the final fit, before emitting
      // any of the walls, facade details, door flights or colliders.
      if(x>122&&x<246&&z>60&&z<210){
        const radius=Math.hypot(halfW,halfL);
        reserved ||= distToPolylineWithTangent(x,z,odeionBypass).dist < 3.6+radius ||
          distToPolylineWithTangent(x,z,[[191,155],[200,184]]).dist < 5+radius;
      }

      // Replacement plots and streets leave the original seeded draw stream intact.
      if(!fantasy)reserved ||= reservesDistrict(x,z,rotY,halfW,halfL)||reservesZ(x,z,rotY,halfW,halfL)
        ||reservesIndustrial(x,z,rotY,halfW,halfL)
        ||reservesQuarters(x,z,rotY,halfW,halfL)||reservesHills(x,z,rotY,halfW,halfL);
      reserved ||= reservesSacredChannel(x,z,halfW,halfL);
      // The plots were drawn for the former wall and gates. Drop those that the
      // surveyed wall and its roads now leave outside or cut through.
      // The archived layout keeps all of its plots and their numbers.
      if(!oldPlan)reserved ||= !clearsCityWall(x,z,6+Math.hypot(halfW,halfL)) || queryNearestRoad(x,z).clearance<Math.min(halfW,halfL)+.6;
      // A quarter with a street plan takes none of the scattered houses.
      if(!fantasy&&cityPlan().lots.length)reserved ||= attested.some(r=>distToPolylineWithTangent(x,z,r.pts).dist<r.width/2+Math.min(halfW,halfL)+1);
      if(!fantasy&&!kept.has(house))reserved ||= inQuarter(x,z,1)||lotCorners({x,z,yaw:rotY,w:halfW,d:halfL}).some(p=>inQuarter(...p,.8));
      // The open ground of a sanctuary or court takes no house.
      if(!fantasy&&!oldPlan)reserved ||= cityPlan().sites.some(s=>s.at&&Math.hypot(s.x-x,s.z-z)<s.w+s.d+halfW+halfL&&
        overlap({x,z,yaw:rotY,w:halfW,d:halfL},{...s,w:s.w+.8,d:s.d+.8}));
      // Chosen on the old slope, built on the ground as it is now.
      if(!reserved)terrain=sampleParcelTerrain(x,z,rotY,halfW,halfL,doorLocalX);

      // Step 3: CRITICAL — ZERO BURIED DOORS MATHEMATICAL GUARANTEE!
      // Main ground-floor door threshold sits 100% ABOVE the highest uphill terrain point (hMax)!
      const yDoorWorld = Math.max(terrain.hC + 0.16, terrain.hMax + 0.08);
      const yBase = yDoorWorld - spec.doorLocalY * scaleY;
      const doorBurial = Math.max(0, terrain.hMax - yDoorWorld);
      if (doorBurial > maxDoorBurial) maxDoorBurial = doorBurial;

      const wallHex = archIdx === 9
        ? villaWallPalette[Math.floor(rnd() * villaWallPalette.length)]
        : isLandmark
          ? civicWallPalette[Math.floor(rnd() * civicWallPalette.length)]
          : wallPalette[Math.floor(rnd() * wallPalette.length)];
      const roofHex = isV6Foreground ? 0xc8b292 : roofPalette[Math.floor(rnd() * roofPalette.length)];
      const woodHex = woodPalette[Math.floor(rnd() * woodPalette.length)];
      const clothHex = clothPalette[Math.floor(rnd() * clothPalette.length)];

      if (!reserved) placements[archIdx].push({ id: house,
        x, y: yBase, z, rotY, scaleX, scaleY, scaleZ,
        wallHex, roofHex, woodHex, clothHex,
      });

      // Step 4: Architectural Stepped Stone Terrace Platform (`analemma`) on sloped hillside buildings (dh >= 0.65m)!
      const hasSteppedTerrace = terrain.dh >= 0.65;
      if (!reserved && hasSteppedTerrace) {
        basementSpots.push({
          x, y: yDoorWorld, z, rotY,
          scaleX: spec.W * scaleX + 1.8,
          scaleY: 1.0,
          scaleZ: spec.L * scaleZ + 1.8,
        });
        terraceCandidates.push(...terraceGoods(archIdx,basementSpots.at(-1),doorLocalX,heightAt));
        // The actual access can only be fitted once all stair flights are known.
        const frontBasementExpose = yDoorWorld - terrain.hFront;
        if (frontBasementExpose > 2.05) {
          const cellarLocalX = (spec.doorX >= 0 ? -1 : 1) * Math.min(spec.W * 0.24 * scaleX, 2.2);
          cellarCandidates.push({support:basementSpots.at(-1),localX:cellarLocalX,woodHex});
        }
      }

      if(!reserved&&!fantasy)sideGates(placements[archIdx].at(-1),spec,terrain,spec.W*scaleX,hasSteppedTerrace&&yDoorWorld);

      // Step 5: CITYWIDE 7+ Tier Ergonomic Dressed-Stone Entry Stairs (ZERO nearCityDistrict 0.92m exemption!)
      // Iteratively samples terrain at the ACTUAL STAIR FOOT for EVERY front & rear doorway!
      const terraceHalfZ = hasSteppedTerrace ? (halfL + 0.90 + 0.018 * (spec.L * scaleZ + 1.8) - 0.02) : (halfL + 0.06);
      if (!reserved) for (const fd of spec.frontDoors) {
        const doorWallZ = halfL + (fd.zOff || 0) * scaleZ + 0.06;
        const edgeZ = Math.max(terraceHalfZ, doorWallZ);
        const yDoor = yBase + fd.y * scaleY;
        const flight = placeErgonomicDoorStair({
          house, terrain, rotY,
          doorLocalX: fd.x * scaleX,
          edgeZ,
          faceSign: 1,
          yDoor,
          // The west shop stair would end against the adjoining terrace.
          paired:spec.frontDoors.length>1,
          turn:spec.frontDoors.length>1 ? (fd.x<0?turns?.left:turns?.right) : turns?.front,
          alongStreet: meliteSpring || southPlot?.turn===1 || (!!northPlot && archIdx===6 && fd.x<0),
          stairW: meliteSpring ? 2.12 : Math.max(1.72, Math.min(2.85, (fd.w || STAIR_BASE_WIDTH) * Math.min(1.12, scaleX))),
          isRear: false,
        });
        if (!isLandmark) {
          const item = doorstep(flight, deme, heightAt);
          if (item) doorstepCandidates.push(item);
        }
      }
      if (!reserved) for (const rd of spec.rearDoors) {
        const doorWallZ = halfL + (rd.zOff || 0) * scaleZ + 0.06;
        const edgeZ = -Math.max(terraceHalfZ, doorWallZ);
        const yRearDoor = yBase + rd.y * scaleY;
        placeErgonomicDoorStair({
          house, terrain, rotY,
          doorLocalX: rd.x * scaleX,
          edgeZ,
          faceSign: -1,
          yDoor: yRearDoor,
          paired:spec.rearDoors.length>1,
          turn:spec.rearDoors.length>1 ? (rd.x<0?turns?.rearLeft:turns?.rearRight) : turns?.rear,
          alongStreet: textileCourt || southPlot?.turn===-1 || (!!northPlot && archIdx===12),
          stairW: Math.max(1.66, Math.min(2.35, (rd.w || 1.72) * Math.min(1.08, scaleX))),
          isRear: true,
        });
      }

      // Step 6: Independently Rolled Composable Modular Architectural Add-On Layers across ALL city districts!
      if (!isLandmark) {
        const add = (list,spot) => { if (!reserved) list.push(spot); };
        // Keep the original seeded draws for the following parcels. The
        // roof fitter will only retain candidates with a complete bearing.
        const addRoof=(kind,list,spot)=>{
          if(!reserved)roofCandidates.push({kind,list,spot,archIdx,house:placements[archIdx].at(-1)});
        };
        const nearHeroView = nearCityDistrict;
        const isArterialFront = roadInfo.clearance < 12.5 && roadInfo.road?.style !== 'lane';
        // Add-On 1: Rooftop Vine-Shaded Timber Pergola & Terracotta Potted Garden (~22% of terrace/low-front buildings)
        if ((spec.flatTerrace || archIdx === 0 || archIdx === 14) && (nearHeroView || sl > 0.025) && rnd() < 0.22) {
          const rp = terrain.toW((rnd() - 0.5) * halfW * 0.35, -halfL * 0.18);
          addRoof('pergola',addonPergolaSpots,{
            x: rp[0], y: yBase + (spec.flatTerrace ? 4.15 : spec.roofY) * scaleY, z: rp[1],
            rotY: rotY + (rnd() < 0.5 ? 0 : Math.PI * 0.5),
            scale: 0.78 + rnd() * 0.28,
            woodHex,
          });
        }
        // Add-On 2: Cantilevered Upper Wooden Balcony (exostes / probole) anchored strictly to solid back wing wall!
        if (nearHeroView && spec.isTwoStory && archIdx !== 7 && archIdx !== 14 && rnd() < 0.26) {
          const sideSign = rnd() < 0.5 ? 1 : -1;
          const bp = terrain.toW(sideSign * (halfW - 0.04), -halfL + 1.95);
          addRoof('balcony',addonBalconySpots,{
            x: bp[0], y: yBase + 4.15 * scaleY, z: bp[1],
            rotY: rotY + (sideSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5),
            scale: 0.78 + rnd() * 0.16,
            woodHex, clothHex,
          });
        }
        // Add-On 3: Carved Stone Courtyard Entry Portal ONLY on archetypes with a true flush front wall at +halfL!
        // (Excludes Pastas Loggia 15 & open-court 17 so portals NEVER float 2m in front of recessed walls like 06 bottom-right!)
        if (nearHeroView && (archIdx === 0 || archIdx === 1 || archIdx === 2 || archIdx === 4 || archIdx === 5) && rnd() < 0.14) {
          const pp = terrain.toW(doorLocalX, halfL);
          const tone=.90+rnd()*.16; // preserve downstream plot draws
          if (fantasy) add(addonPortalSpots,{
            x: pp[0], y: yDoorWorld, z: pp[1], rotY,
            scaleX,scaleY,scaleZ,tone,
          });
        }
        // Add-On 4a: Extra Clay Chimney Stack (~16% across districts)
        if (nearHeroView && rnd() < 0.16) {
          const cp = terrain.toW((rnd() - 0.5) * halfW * 0.85, (rnd() - 0.5) * halfL * 0.70);
          addRoof('chimney',addonChimneySpots,{
            x: cp[0], y: yBase + (spec.roofY + 0.35) * scaleY, z: cp[1],
            rotY: rotY + rnd() * Math.PI,
            scale: 0.85 + rnd() * 0.35,
            roofHex,
          });
        }
        // Add-On 4b: Rooftop Attic Dovecote Loft (~11% across districts)
        if (nearHeroView && rnd() < 0.11) {
          const dp = terrain.toW((rnd() - 0.5) * halfW * 0.65, -halfL * 0.32);
          addRoof('dovecote',addonDovecoteSpots,{
            x: dp[0], y: yBase + (spec.roofY + 0.10) * scaleY, z: dp[1],
            rotY,
            scale: 0.82 + rnd() * 0.28,
            wallHex, roofHex,
          });
        }
        // Add-On 4c: Streetfront Striped Woven Linen Shop Awning (anchored strictly to solid full-height front walls!)
        if (nearHeroView && (archIdx === 1 || archIdx === 5) && lowSlope && rnd() < (isArterialFront ? 0.36 : 0.16)) {
          const awLocalX=(spec.doorX<0 ? 1 : -1)*2.94*scaleX;
          const ap = terrain.toW(awLocalX, halfL);
          add(addonAwningSpots,{
            x: ap[0], y: yDoorWorld, z: ap[1], rotY,
            scaleX,scaleY,depth:.76+rnd()*.18,
            woodHex, clothHex,
          });
        }
      }
    }
  }

  // Pass 2: Suburban Attic farmsteads & olive-press villas outside the walls (terrain-aware!)
  // All farms are marked out before the first is built: one that looks for level ground
  // must not take the spot where the next is about to stand.
  const farmyardSpots = [], farmPlots = [];
  streams.begin('farms');
  for (let i = 0; i < 180; i++) {
    const ang = rnd() * Math.PI * 2;
    const rad = 820 + rnd() * 520;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (isInsideHousingLimit(x, z) || isWater(x, z) || isCivicOrWaterExcluded(x, z, 12.0) || isV6MonumentExcluded(x, z, 8.0)) continue;
    if (slopeAt(x, z, 5.0) > 0.16) continue;
    if (queryRoadReserve(x, z).clearance < 10.0) continue;
    if (!isParcelFree(x, z, 16.0)) continue;
    reserveParcel(x, z, 16.0);
    const sx = 0.95 + rnd() * 0.35;
    const sz = 0.95 + rnd() * 0.35;
    const sy = 0.9 + rnd() * 0.2;
    const rotY = rnd() * Math.PI * 2;
    farmPlots.push([0,x,z,rotY,sx,sy,sz,{
      wallHex: wallPalette[Math.floor(rnd() * wallPalette.length)],
      roofHex: roofPalette[Math.floor(rnd() * roofPalette.length)],
      woodHex: woodPalette[Math.floor(rnd() * woodPalette.length)],
      clothHex: clothPalette[Math.floor(rnd() * clothPalette.length)],
    },true]);
  }
  for(const plot of farmPlots)fitDetachedPlot(...plot);

  // In the historical city, four reconstructed courts share a sloping lane
  // on the comparison rotunda's plot. Fit them after the seeded parcels to
  // preserve every other reservation, tree and palette sequence.
  // The street plan covers this ground now.
  if(!fantasy&&!cityPlan().lots.length){
    fitDetachedPlot(0,280,43.2,-.33,.91,.98,.92,
      {wallHex:0xe4dac8,roofHex:0xaa4c2c,woodHex:0x6e4a2c,clothHex:0xe2d4b8});
    fitDetachedPlot(15,294.1,47.8,-.24,.89,.94,.94,
      {wallHex:0xd6bd94,roofHex:0x8c5a44,woodHex:0x7c4e2e,clothHex:0xb4694c});
    fitDetachedPlot(16,272.3,61.65,Math.PI-.4,1.08,.94,.97,
      {wallHex:0xcfa482,roofHex:0xbfa274,woodHex:0x567444,clothHex:0xccae8a});
    fitDetachedPlot(2,287.6,66.5,Math.PI-.31,.98,.98,.91,
      {wallHex:0xdccfb8,roofHex:0xb65632,woodHex:0x805738,clothHex:0xd2a55c});
  }

  const laneWidth=new Map(fantasy?[]:cityPlan().streets.map(s=>[s.id,s.width]));
  if(!fantasy)for(const lot of cityPlan().lots)placePlanned(lot);

  // The street decides the floor. One low step at the door, a foundation
  // where the street falls away, and no terrace cut across the slope.
  function socleFoot(arch){const {socle}=archetypes[arch];if(!socle.boundingBox)socle.computeBoundingBox();return socle.boundingBox.min.y}
  function placePlanned(lot){
    const draw=mulberry32(Math.round(lot.x*131+lot.z*977)>>>0),pick=list=>list[Math.floor(draw()*list.length)];
    const {arch,x,z,yaw:rotY}=lot,spec=ARCH_SPECS[arch],{wall}=archetypes[arch];
    // Some house types bulge past their nominal width. Fit the walls themselves
    // to the plot, so that neighbours meet at a party wall and never cross.
    if(!wall.boundingBox)wall.computeBoundingBox();
    const {min,max}=wall.boundingBox,sx=lot.sx*Math.min(1,spec.W/(2*Math.max(-min.x,max.x))),sz=lot.sz*Math.min(1,spec.L/(2*Math.max(-min.z,max.z)));
    const sy=.90+draw()*.20,w=spec.W*sx/2,d=spec.L*sz/2;
    const terrain=sampleParcelTerrain(x,z,rotY,w,d,spec.doorX*sx);
    // No sill below the ground as drawn, at any of the street doors.
    const outside=spec.frontDoors.flatMap(f=>[[-.5,.35],[.5,.35],[0,.8]].map(([u,v])=>atticaGround(...terrain.toW(f.x*sx+u,d+(f.zOff||0)*sz+v))+.07-(f.y-spec.doorLocalY)*sy));
    const door=terrain.hDoorGround,floor=Math.max(door+.27,Math.min(terrain.hMax+.08,door+1.05),...outside),y=floor-spec.doorLocalY*sy;
    placements[arch].push({id:plannedHouse(lot),x,y,z,rotY,scaleX:sx,scaleY:sy,scaleZ:sz,planned:true,busy:!!lot.busy,
      wallHex:pick(streetWalls),roofHex:pick(roofPalette),woodHex:pick(streetWood),clothHex:pick(clothPalette)});
    if(floor-terrain.hMin>.62)basementSpots.push({x,y:floor-.02,z,rotY,scaleX:2*w+.08,scaleY:1,scaleZ:2*d+.08,planned:true,
    // Where the stone foot of the house itself goes down into the ground, no second wall is drawn before it: the two
    // faces are a hand apart, one battered, and came out through each other (B253).
    sunk:y+socleFoot(arch)*sy<terrain.hMin-.25});
    for(const front of spec.frontDoors){
      const flight=placeErgonomicDoorStair({house:plannedHouse(lot),terrain,rotY,doorLocalX:front.x*sx,faceSign:1,room:Math.max(.7,(laneWidth.get(lot.street)??9)/2-.55),
        edgeZ:d+(front.zOff||0)*sz+.06,yDoor:y+front.y*sy,
        stairW:Math.max(1.72,Math.min(2.4,(front.w||STAIR_BASE_WIDTH)*Math.min(1.1,sx)))});
      const item=doorstep(flight,'kydathenaion',heightAt);
      if(item)doorstepCandidates.push(item);
      const [X,Z]=terrain.toW(front.x*sx,d+(front.zOff||0)*sz+.06);
      plannedDoors.push({house:placements[arch].at(-1),x:X,z:Z,yaw:rotY,sill:y+front.y*sy,width:Math.max(1.72,Math.min(2.4,(front.w||STAIR_BASE_WIDTH)*Math.min(1.1,sx))),
        room:Math.max(.80,(laneWidth.get(lot.street)??9)/2-.70),stair:lastStair,landing:lastLanding,item});
    }
    for(const back of spec.rearDoors){
      const [X,Z]=terrain.toW(back.x*sx,-d-(back.zOff||0)*sz-.06);
      plannedDoors.push({rear:true,house:placements[arch].at(-1),x:X,z:Z,yaw:rotY+Math.PI,sill:y+back.y*sy,width:Math.max(1.6,Math.min(2.2,(back.w||1.72)*Math.min(1.08,sx)))});
    }
    for(const side of spec.sideDoors??[]){
      const [X,Z]=terrain.toW(side.x*sx,side.z*sz);
      plannedDoors.push({rear:true,side:true,road:(a,b)=>queryRoadReserve(a,b).clearance<.55,house:placements[arch].at(-1),x:X,z:Z,yaw:rotY+Math.PI/2,sill:y+side.y*sy,width:side.w*Math.min(1.08,sz)});
    }
  }

  // The gate in the court wall of a house on its own plot. Where a terrace carries the house, the
  // steps begin at its edge. settleDoors fits them with those of the streets.
  function sideGates(house,spec,terrain,width,terrace){
    // The archived layout before the street plan keeps the lanes and yards it was fitted with.
    if(oldPlan)return;
    const {rotY,scaleX:sx,scaleY:sy,scaleZ:sz,y}=house;
    for(const side of spec.sideDoors??[]){
      const wall=side.x*sx,[X,Z]=terrain.toW(terrace?Math.max(wall,.518*(width+1.8)):wall,side.z*sz),[u,v]=terrain.toW(wall,side.z*sz);
      plannedDoors.push({rear:true,side:true,detached:true,leaf:{x:u,z:v},road:(a,b)=>queryRoadReserve(a,b).clearance<.55,house,
        x:X,z:Z,yaw:rotY+Math.PI/2,sill:terrace?terrace-.02:y+side.y*sy,width:side.w*Math.min(1.08,sz)});
    }
  }

  // Whoever builds in the fields looks for level ground. A house whose foot would stand more than
  // eighty centimetres out of the slope goes to the gentlest spot near by and turns along the contour.
  function gentler(x,z,rotY,w,d){
    const drop=(x,z,yaw,front)=>{
      const c=Math.cos(yaw),s=Math.sin(yaw);let lo=Infinity,hi=-Infinity;
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const u=i/2*(w+front*.4),v=j/2*(d+front/2)+front/2,y=atticaGround(x+c*u+s*v,z-s*u+c*v);if(y<lo)lo=y;if(y>hi)hi=y}
      return hi-lo;
    };
    const now=drop(x,z,rotY,0),leave=farmGroundTaken(x,z);if(now<=.8&&!leave)return [x,z,rotY];
    // Whoever has the ground already, a person of the story or a way, has it before the farm: such a spot must be left.
    let best={cost:leave?Infinity:now+.25*drop(x,z,rotY,7),x,z,yaw:rotY};
    for(let r=0;r<=(best.cost===Infinity?140:72);r+=4)for(let k=0;k<(r?16:1);k++){
      const X=x+r*Math.sin(k*Math.PI/8),Z=z+r*Math.cos(k*Math.PI/8);
      if(r&&(queryNearestRoad(X,Z).clearance<16||queryRoadReserve(X,Z).clearance<10||inQuarter(X,Z,16)||isWater(X,Z)||isInsideHousingLimit(X,Z)||isCivicOrWaterExcluded(X,Z,12)||isV6MonumentExcluded(X,Z,8)||farmGroundTaken(X,Z)||fields.some(f=>f.id!=='farmsteads'&&f.on(X,Z,14))||
        [THEMISTOCLEAN_WALL_RING,...Object.values(LONG_WALLS)].some((l,i)=>distToPolylineWithTangent(X,Z,l,i===0).dist<21)||farmyardSpots.some(f=>Math.hypot(f.x-X,f.z-Z)<38)||
        farmPlots.some(([,u,v])=>(u!==x||v!==z)&&Math.hypot(u-X,v-Z)<30)))continue;
      for(let t=0;t<8;t++){const yaw=rotY+t*Math.PI/4,cost=drop(X,Z,yaw,0)+.25*drop(X,Z,yaw,7)+.004*r;if(cost<best.cost)best={cost,x:X,z:Z,yaw}}
    }
    return [best.x,best.z,best.yaw];
  }

  function fitDetachedPlot(index,x,z,rotY,sx,sy,sz,palette,farm=false){
    const {id:house,pose,turns}=residentialPlot(index,x,z);
    if(pose&&farm)[x,z,rotY,sx,sz]=pose;
    // A few farms now lie inside the wall, among gardens. Those that the wall,
    // a road or a street of houses has taken are gone.
    if(farm&&!oldPlan&&(queryNearestRoad(x,z).clearance<14||inQuarter(x,z,16)||
      [THEMISTOCLEAN_WALL_RING,...Object.values(LONG_WALLS)].some((w,i)=>distToPolylineWithTangent(x,z,w,i===0).dist<21)))return;
    // The search asks the ground some hundred thousand times: tools/farm-places.mjs has done it beforehand. A house
    // that is not in its list, or whose plot has moved since, looks for itself.
    if(farm&&!oldPlan){
      const kept=farmPlaces[house],from=[x,z].map(Math.round).join();
      if(kept?.[0]===from)[,x,z,rotY]=kept;
      else{[x,z,rotY]=gentler(x,z,rotY,ARCH_SPECS[index].W*sx/2,ARCH_SPECS[index].L*sz/2).map(v=>+v.toFixed(3));globalThis.__farmSearch?.set(house,[from,x,z,rotY])}
    }
    const spec = ARCH_SPECS[index];
    const width=spec.W*sx, depth=spec.L*sz;
    // The basin overlaps the outer 28 m of the high-resolution core.
    // Sample its visible face for the house, terrace and both stair feet.
    const outer=farm&&Math.max(Math.abs(x),Math.abs(z))>1150;
    const terrain=sampleParcelTerrain(x,z,rotY,width/2,depth/2,spec.doorX*sx,
      outer?atticaGround:heightAt,outer?spec.rearDoors[0].x*sx:undefined);
    const yDoorWorld=Math.max(terrain.hC+.30,terrain.hMax+.10);
    const y=yDoorWorld-spec.doorLocalY*sy;
    maxDoorBurial=Math.max(maxDoorBurial,terrain.hMax-yDoorWorld);
    placements[index].push({id:house,x,y,z,rotY,scaleX:sx,scaleY:sy,scaleZ:sz,...palette});
    const raised=terrain.dh>=.90;
    if(raised)basementSpots.push({
      x,y:yDoorWorld,z,rotY,scaleX:width+1.8,scaleY:1,scaleZ:depth+1.8,
    });
    const halfDepth=depth/2+(raised ? .90+.018*(depth+1.8)-.02:.06);
    for(const faceSign of [1,-1]){
      const isRear=faceSign<0;
      for(const door of isRear?spec.rearDoors:spec.frontDoors){
        const flight=placeErgonomicDoorStair({
          house,terrain,rotY,doorLocalX:door.x*sx,faceSign,isRear,
          turn:isRear?turns?.rear:turns?.front,
          edgeZ:faceSign*Math.max(halfDepth,depth/2+(door.zOff||0)*sz+.06),
          yDoor:y+door.y*sy,
          stairW:isRear?Math.max(1.68,(door.w||1.72)*Math.min(1.08,sx))
            :Math.max(1.76,(door.w||STAIR_BASE_WIDTH)*Math.min(1.12,sx)),
        });
        if(!farm&&!isRear){
          const item=doorstep(flight,'kydathenaion',heightAt);
          if(item)doorstepCandidates.push(item);
        }
      }
    }
    sideGates(placements[index].at(-1),spec,terrain,width,raised&&yDoorWorld);
    if(farm)farmyardSpots.push({id:house,x,z,rotY,scaleX:sx,scaleZ:sz,doorX:spec.doorX});
  }

  // Every door of a planned house, once all the houses and walls stand. The
  // first fit knew the front of one house only. Here the ground is the one the
  // visitor sees and walks on, and no flight crosses a wall or another door.
  function* settleDoors(){
    const solids=groundBoxes(),flights=groundBoxes(),doors=groundBoxes(),ways=groundBoxes(),byHouse=new Map();
    const footprint=(n,p)=>{const run=getStairRunLength(n)*p.scaleZ;return {cx:p.x+Math.sin(p.rotY)*run/2,cz:p.z+Math.cos(p.rotY)*run/2,rotY:p.rotY,halfW:p.scaleX*(STAIR_BASE_WIDTH/2+STAIR_CHEEK_W),halfD:run/2+.05}};
    let k=0;for(const list of placements)for(const h of list){const c=houseColliders[k++];byHouse.set(h,c);solids.add(c)}
    for(const b of siteBases)solids.add(b);
    for(const d of plannedDoors){
      d.own=byHouse.get(d.house);d.old={};d.id=[d,d.old];
      // A flight along the wall needs a landing the width of the door, and must not run into its neighbour's.
      d.ok=!d.rear&&!d.stair?.p.sideAccess&&meetsGround(d,d.stair,atticaGround);
      doors.add({cx:d.x+.5*Math.sin(d.yaw),cz:d.z+.5*Math.cos(d.yaw),rotY:d.yaw,halfW:d.width/2-.1,halfD:.45,minY:d.sill-1,maxY:d.sill+2},d);
    }
    // Every flight that stands already, those of the older plots too.
    const owner=new Map(plannedDoors.filter(d=>d.stair).map(d=>[d.stair.p,d.old]));
    entryStairBuckets.forEach((bucket,i)=>{for(const p of bucket)flights.add(footprint(STAIR_TIERS[i],p),owner.get(p)??{})});
    const discard=d=>{
      flights.drop(d.old);
      if(d.stair){d.stair.bucket.splice(d.stair.bucket.indexOf(d.stair.p),1);stairsBuilt--;frontStairsBuilt--}
      if(d.item)doorstepCandidates.splice(doorstepCandidates.indexOf(d.item),1);
    };
    const build=(flight,d)=>{
      entryStairBuckets[STAIR_TIERS.indexOf(flight.n)].push(flight.stair);
      flights.add(flight.base,d);stairsBuilt++;d.rear?rearStairsBuilt++:frontStairsBuilt++;
      if(flight.pad){doorPads.push(flight.pad);flights.add({cx:flight.pad.x,cz:flight.pad.z,rotY:flight.pad.yaw,halfW:flight.pad.w/2,halfD:flight.pad.d/2},d)}
      if(flight.way)ways.add(flight.way,d);
      d.flight=flight;
    };
    // Two street doors of one house side by side: one footway along both, with
    // the flight at its lower end. Where that has no room each is fitted alone.
    const houses=Map.groupBy(plannedDoors.filter(d=>!d.rear),d=>d.house);
    for(const pair of houses.values()){
      if(pair.length!==2||pair.every(d=>d.ok))continue;
      const [a,b]=pair,ux=Math.cos(a.yaw),uz=-Math.sin(a.yaw),gap=(b.x-a.x)*ux+(b.z-a.z)*uz,step=(b.x-a.x)*Math.sin(a.yaw)+(b.z-a.z)*Math.cos(a.yaw);
      if(Math.abs(gap)>4.2||Math.abs(step)>.3||Math.abs(a.sill-b.sill)>.18)continue;
      const free=Math.min(freeBefore(a,solids),freeBefore(b,solids));if(free<1.2)continue;
      const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2,yaw:a.yaw,sill:Math.min(a.sill,b.sill),width:Math.abs(gap)+(a.width+b.width)/2,own:a.own,id:[a,b,a.old,b.old],shared:true};
      const flight=fitSteps(mid,{ground:atticaGround,solids,flights,doors,ways,room:Math.min(a.room,free-.5)});
      if(!flight?.pad)continue;
      for(const d of pair){discard(d);d.ok=d.footway=true;d.stair=d.item=null}
      build(flight,a);b.flight=flight;
      for(const d of pair)if(d.landing)Object.assign(d.landing,flight.end);
    }
    // The street doors choose first, then the back doors, last the gates in the court walls.
    let n=0;
    for(const d of plannedDoors.filter(d=>!d.ok).sort((a,b)=>(!!a.rear+!!a.side)-(!!b.rear+!!b.side))){
      if(!(++n%40))yield;
      const free=freeBefore(d,solids);
      // Between two back walls nobody passes, and some doors have no room for
      // steps. The lower half of such a leaf is boarded up: a shuttered window.
      const board=()=>{d.boarded=true;doorBoards.push({...(d.leaf??{x:d.x,z:d.z}),y:d.sill,yaw:d.yaw,width:d.side?1.17*d.house.scaleZ:1.28*Math.min(1.08,d.house.scaleX)})};
      // A gate against the neighbour's wall is seen by nobody.
      if(d.side&&free<.5&&solids.hit(d.x+.45*Math.sin(d.yaw),d.z+.45*Math.cos(d.yaw),d.own,d.sill+.25,d.sill+1.6)?.maxY>d.sill+1.5)continue;
      if(d.rear&&free<.9){board();continue}
      if(free<.9){d.unserved=true;continue}
      const room=d.rear?Math.max(.95,Math.min(4.6,free-.9)):Math.min(d.room,free-.5);
      const flight=fitSteps(d,{ground:atticaGround,solids,flights,doors,ways,room});
      if(flight===undefined){
        // Of two street doors one is enough: the other becomes a window.
        const twin=!d.rear&&houses.get(d.house).find(q=>q!==d&&(q.ok||q.flight));
        if(d.rear||twin){discard(d);board()}else d.unserved=true;
        continue;
      }
      discard(d);
      const [plotX,plotZ]=[d.house.x,d.house.z];let end={x:d.x,z:d.z,rotY:d.yaw,width:d.width};
      if(flight?.gallery){doorGalleries.push({x:d.x,y:d.sill,z:d.z,yaw:d.yaw,width:d.width,drop:flight.drop,side:flight.side,run:flight.run,fall:flight.fall,leaf:d.leaf});d.gallery=flight}
      else if(flight){build(flight,d);end=flight.end}
      if(d.landing)Object.assign(d.landing,end);
      else if(d.rear&&!d.side&&!flight?.gallery&&showApproaches)landings.push({plotX,plotZ,...end,front:false});
    }
  }

  // Use the same wall outlines for player collisions, offline probes and
  // rejecting props where a neighboring parcel overlaps a long stair.
  const houseColliders = [];
  archetypes.forEach((arch, idx) => {
    if (!arch.wall.boundingBox) arch.wall.computeBoundingBox();
    appendHouseColliders(houseColliders,arch.wall.boundingBox,placements[idx],
      arch.socle.userData.fixtures,arch.wall.userData.streetBay,houseSolids[idx]);
  });
  yield;
  if(!fantasy)keepDoorsClear([...landings,...plannedDoors.map(d=>({x:d.x,z:d.z,rotY:d.yaw}))]);
  const siteBases=fantasy?[]:northBases(heightAt).concat(northSteps(heightAt),zBases(heightAt),industrialBases(heightAt),quarterBases(heightAt),triangleColliders(heightAt),hillBases(heightAt),wallBases(atticaGround),placeBases(atticaGround),grandBases(heightAt));
  yield;
  yield* settleDoors();
  yield;
  const stairBases=doorPads.map(p=>({cx:p.x,cz:p.z,rotY:p.yaw,halfW:p.w/2,halfD:p.d/2}));
  entryStairBuckets.forEach((bucket,i) => {
    for (const stair of bucket) {
      const {x,z,rotY,scaleX}=stair;
      const halfD = getStairRunLength(STAIR_TIERS[i])*.5*stair.scaleZ;
      stairBases.push({cx:x+Math.sin(rotY)*halfD,cz:z+Math.cos(rotY)*halfD,rotY,
        halfW:scaleX*(STAIR_BASE_WIDTH*.5+STAIR_CHEEK_W),halfD});
    }
  });
  // Also screen terrace vessels against projecting bakery hearths
  // and the cheek stones of neighbouring flights.
  const projections=stairBases.slice();
  const bakery=archetypes[13].socle;
  if(!bakery.boundingBox)bakery.computeBoundingBox();
  appendHouseColliders(projections,bakery.boundingBox,placements[13]);
  const screened=clearDoorsteps([...doorstepCandidates,...terraceCandidates],
    houseColliders,basementSpots,fantasy?ANCIENT_ROADS:[...ANCIENT_ROADS,...districtStreets],projections);
  const doorsteps=screened.filter(p=>!p.support),terraceItems=screened.filter(p=>p.support);
  const socles=[];
  archetypes.forEach(({socle},i)=>{
    if(!socle.boundingBox)socle.computeBoundingBox();
    appendHouseColliders(socles,socle.boundingBox,placements[i]);
  });
  yield;
  const contours=planHillsideContours(houseColliders.concat(socles,siteBases,fantasy?[]:hillPathReserves),basementSpots,stairBases,houseColliders.concat(socles),plannedDoors);
  const stairsAndContours=stairBases.concat(contours.bases);
  const cellarDoorSpots=fitCellars(cellarCandidates,socles,basementSpots,stairsAndContours,atticaGround);
  // Retain the previous reserve for contour walls and cellar approaches.
  fitTerraceReturns(basementSpots);
  if(!fantasy)clearTerracesOfWalls(basementSpots,wallBases(atticaGround),stairBases.concat(cellarDoorSpots));
  // Protect the full clear landing in the planting plan. Only the stone
  // sill itself shades the soil and receives the worn approach below.
  const hillsideBases=contours.bases.concat(cellarDoorSpots.map(({x,z,rotY})=>({
    cx:x+.64*Math.sin(rotY),cz:z+.64*Math.cos(rotY),rotY,halfW:.78,halfD:.64,
  })));
  const stairTiers=[];
  for(const sideAccess of [0,-1,1])entryStairBuckets.forEach((entries,i)=>{
    const nSteps=STAIR_TIERS[i],placements=[],market=[];
    for(const p of entries)if(p.sideAccess===sideAccess){
      const highTraffic=!sideAccess&&Math.abs(p.x-benchSite.x)<20&&Math.abs(p.z-benchSite.z)<4;
      (highTraffic?market:placements).push(p);
    }
    if(placements.length||!sideAccess)stairTiers.push({nSteps,sideAccess,placements,
      geometry:(close=false)=>buildEntryStairTierGeo(nSteps,sideAccess,false,close)});
    if(market.length)stairTiers.push({nSteps,sideAccess,placements:market,
      geometry:()=>buildEntryStairTierGeo(nSteps,sideAccess,true)});
  });
  yield;
  const yards=farmCourts(farmyardSpots,atticaGround);
  const yardBases=farmCourtBases(yards);
  const lots=householdPlan(placements,ARCH_SPECS);
  // Keep all terrain, planning, lighting proxies and public paths on the
  // same eighteen outer envelopes. Only this household has this passage.
  const courtIndex=fantasy?-1:lots.findIndex(l=>l.id===courtId&&l.arch===3&&l.role==='home');
  const resident=lots[courtIndex]?.house;
  if(resident)houseColliders[courtIndex].collisionParts=courtBlocks(resident);
  // The offline renderer stops here before material or GPU allocation.
  yield {
    archetypes,placements,doorsteps,terraceItems,houseColliders,basementSpots,stairBases,hillsideBases,
    yardBases,farms:farmyardSpots,stairTiers,landings,siteBases,lots,specs:ARCH_SPECS,doorPads,doorGalleries,doorBoards,plannedDoors,
    terraces:{placements:basementSpots, geometry:buildSteppedTerracePlatformGeo},
  };
  if(!fantasy)root.add(buildNorthBlock(heightAt),buildZ(heightAt),buildIndustrial(heightAt),buildQuarters(heightAt),buildTriangle(heightAt),buildSimon(heightAt),buildHillSites(heightAt),buildPlannedQuarters(atticaGround,{stream:typeof window!=='undefined'}),buildGrandHouses(heightAt,{stream:typeof window!=='undefined'}));
  yield;
  root.userData.siteBases=siteBases;
  if(!fantasy){
    const context={archetypes,houseColliders,doorsteps,stairBases,basementSpots,siteBases,atticaGround,hillsideBases,yardBases};
    addHouseholdLife(root,lots,context);
    yield;
    addHouseholdWater(root,lots,context);
    addFrontageLife(root,lots,context);
  }
  yield;
  const surveys=archetypes.map(roofSites),occupied=new Map();
  yield;
  const clearUpper=upperClearance(placements,houseColliders,basementSpots);
  for(const {kind,list,spot,archIdx,house} of roofCandidates){
    if(!occupied.has(house))occupied.set(house,[]);
    const fitted=fitRoofwork(surveys[archIdx],house,kind,spot,occupied.get(house),clearUpper);
    if(fitted)list.push(fitted);
  }
  addDoorsteps(root,fantasy?screened:[...screened,...counterJars(placements)]);
  yield;
  const emptyBays=new Map();
  // Fittings, ironwork, shadow recesses and close joinery all read the
  // open variant. Keep the original placement order for tints and LODs.
  const drawings=archetypes.slice(),batches=placements.slice();
  const indices=new Map();
  if(resident){
    const fitted=broadCourt(true);
    neutralWall(fitted.wall); // no closed-wall occlusion chart across the passage
    fitted.wall.computeBoundingBox();
    drawings.push(fitted);
    placements[3].forEach((p,i)=>indices.set(p,i));
    batches[3]=placements[3].filter(p=>p!==resident);
    batches.push([resident]);
    dressCourt(root,resident);
  }
  const doorFrames=addMeliteFrontages(root,drawings,batches,emptyBays);
  yield;
  const piers=frontagePiers(archetypes,placements);
  yield;
  addHouseTrim(root,drawings,batches,doorFrames);
  yield;
  addWindowTextiles(root,archetypes,placements,emptyBays,clearUpper);
  yield;
  const fittings=addHouseWork(root,archetypes,placements,piers,clearUpper,screened,stairsAndContours);
  yield;
  const stepped=groundBoxes();for(const b of stairsAndContours)stepped.add({...b,halfW:b.halfW+.4,halfD:b.halfD+.3});
  yield;
  addHouseIvy(root,archetypes,placements,piers,fittings,fantasy?{}:{ground:atticaGround,taken:(x,z)=>stepped.hit(x,z)});

  // Photographic 4K/2K Poly Haven CC0 WebGPU TSL PBR materials
  yield;
  const socleMat = createStoneSocleMaterial();
  const plasterMat = createAtticPlasterMaterial();
  const roofMat = createTerracottaRoofMaterial();
  const woodMat = createPaintedTimberMaterial();
  const clayMat = roofMat.clone();
  clayMat.vertexColors = true;
  const shutterMat = woodMat.clone();
  shutterMat.vertexColors = true;
  const recessMat = createWarmRecessMaterial();
  const clothMat = createCourtyardLinenMaterial();
  const vineMat = createVineFoliageMaterial();

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const lodWallMatLocal = new THREE.Matrix4();
  const lodRoofMatLocal = new THREE.Matrix4();
  const lodWorldMat = new THREE.Matrix4();
  const lodPosTmp = new THREE.Vector3();
  const lodQuatTmp = new THREE.Quaternion();
  const lodScaleTmp = new THREE.Vector3();
  const lodRot90Y = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI * 0.5);
  const lodIdentQuat = new THREE.Quaternion();
  const lodCellMap = new Map(); // cellKey -> Array<{ wallMat, roofMat, wallCol, roofCol }>
  // Each illuminated recess carries its window's individual phase.
  const mergedRecessBuckets = Array.from({ length: 4 }, () => []);

  let totalHouses = 0;
  const tileStats = {
    grid: `${SPATIAL_TILE_N}x${SPATIAL_TILE_N}`,
    cellSizeM: SPATIAL_TILE_SPAN,
    archetypeMeshes: 0,
    lodMeshes: 0,
    terraceMeshes: 0,
    contourMeshes: 0,
    cellarMeshes: 0,
    stairMeshes: 0,
    addonMeshes: 0,
    farmyardMeshes: 0,
  };

  drawings.forEach((arch, batch) => {
    const fitted=batch===archetypes.length;
    const idx=fitted?3:batch;
    const list = batches[batch];
    if (!list.length) return;
    totalHouses += list.length;

    // Precompute exact archetype roof bounds for distant hillside silhouettes.
    if (arch.roof && !arch.roof.boundingBox) arch.roof.computeBoundingBox();
    const wb = arch.wall.boundingBox;
    const rb = arch.roof?.boundingBox || wb;
    const footW = Math.max(2.0, wb.max.x - wb.min.x);
    const footD = Math.max(2.0, wb.max.z - wb.min.z);
    const wallBot = Math.min(0.0, wb.min.y - 1.2);
    const wallTop = Math.max(wallBot + 2.6, wb.max.y);
    const wallH = wallTop - wallBot;
    const wallCx = (wb.min.x + wb.max.x) * 0.5;
    const wallCz = (wb.min.z + wb.max.z) * 0.5;
    const wallCy = wallBot + wallH * 0.5;

    const roofBaseY = Math.max(wallTop - 0.15, rb.min.y);
    const roofTopY = Math.max(roofBaseY + 0.75, rb.max.y);
    const roofH = roofTopY - roofBaseY;
    const roofW = Math.max(2.2, (rb.max.x - rb.min.x) * 1.02);
    const roofD = Math.max(2.2, (rb.max.z - rb.min.z) * 1.02);
    const roofCx = (rb.min.x + rb.max.x) * 0.5;
    const roofCz = (rb.min.z + rb.max.z) * 0.5;
    const rotateRoofRidge = roofW > roofD;
    lodWallMatLocal.compose(
      lodPosTmp.set(wallCx, wallCy, wallCz),
      lodIdentQuat,
      lodScaleTmp.set(footW, wallH, footD),
    );
    lodRoofMatLocal.compose(
      lodPosTmp.set(roofCx, roofBaseY, roofCz),
      rotateRoofRidge ? lodRot90Y : lodIdentQuat,
      lodScaleTmp.set(rotateRoofRidge ? roofD : roofW, roofH, rotateRoofRidge ? roofW : roofD),
    );

    // Keep crisp cast shadows on tall/hero/hillside archetypes (villas, heroa, split-level);
    // skip 1-story/mid archetypes & all trim/wood/roof/socle/add-on meshes so V6/V7/V9 hold >= 35 FPS!
    const castWallShadow = idx === 3 || idx === 9 || idx === 10 || idx === 12;

    // Consolidate lighter (<320k-tri) body archetypes into 2x2 tiles (atomic 1:1 cellKey match with 2x2 LODs)
    // and heavy (>=320k-tri) body archetypes at 4x4 (atomic 1:1 cellKey match with 4x4 LODs -> 9-10 cells swap at 290m!);
    // consolidate fine wood detail into 3x3 (heavy >=240k) / 2x2 (light <240k) at streetDetailMaxDist=145!
    const totalBodyTris = (geoTriCount(arch.socle) + geoTriCount(arch.wall) + geoTriCount(arch.roof)) * list.length;
    const bodyGridN = (totalBodyTris >= SPATIAL_TILE_HEAVY_BODY_TRIS) ? 4 : 2;
    const bodyBuckets = partitionSpatialTiles(list, (it) => it.x, (it) => it.z, false, bodyGridN);
    const woodTris = geoTriCount(arch.wood) * list.length;
    const woodGridN = (woodTris >= SPATIAL_TILE_HEAVY_WOOD_TRIS) ? 3 : 2;
    const woodBuckets = (woodGridN === bodyGridN)
      ? bodyBuckets
      : partitionSpatialTiles(list, (it) => it.x, (it) => it.z, false, woodGridN);
    const singleBucket = singleTileEntries(list);
    if(idx===3&&resident){
      for(const buckets of new Set([bodyBuckets,woodBuckets,singleBucket]))
        for(const {entries} of buckets)for(const e of entries)e.origIdx=indices.get(e.item);
    }

    // Record exact house LOD proxy transforms & bit-identical wall/roof colors into matching cellKey bucket
    for (const { cellKey, entries } of bodyBuckets) {
      let cellArr = lodCellMap.get(cellKey);
      if (!cellArr) { cellArr = []; lodCellMap.set(cellKey, cellArr); }
      for (let i = 0; i < entries.length; i++) {
        const { item: p, origIdx } = entries[i];
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(p.scaleX, p.scaleY, p.scaleZ);
        dummy.updateMatrix();
        const wallM = new THREE.Matrix4().multiplyMatrices(dummy.matrix, lodWallMatLocal);
        const roofM = new THREE.Matrix4().multiplyMatrices(dummy.matrix, lodRoofMatLocal);
        const hHash1 = Math.abs(Math.sin(p.x * 12.9898 + p.z * 78.233 + origIdx * 1.37) * 43758.5453) % 1;
        const hHash2 = Math.abs(Math.sin(p.x * 39.3468 - p.z * 11.135 + origIdx * 2.71) * 24634.6345) % 1;
        const hHash3 = Math.abs(Math.sin(p.x * 73.156 + p.z * 52.235 + origIdx * 0.89) * 19532.4213) % 1;
        const wCol = new THREE.Color(p.wallHex);
        wCol.offsetHSL((hHash2 - 0.5) * 0.018, (hHash3 - 0.5) * 0.06, (hHash1 - 0.5) * 0.07);
        const rCol = new THREE.Color(p.roofHex);
        rCol.offsetHSL((hHash1 - 0.5) * 0.035, (hHash2 - 0.5) * 0.10, (hHash3 - 0.5) * 0.12);
        cellArr.push({ wallM, roofM, wCol, rCol });
      }
    }

    const buildArchPart = (geo, mat, partName, {
      castShadow = false,
      receiveShadow = true,
      colorMode = null,
      isBodyFull = false,
      closeRange = null,
      buckets = singleBucket,
    } = {}) => {
      if (!geo) return;
      const farGeo=partName==='wood'?farWoodwork(geo):null;
      for (const { cellKey, tag, entries } of buckets) {
        const im = new THREE.InstancedMesh(geo, mat, entries.length);
        im.name = `neighborhoods:arch${idx}-${partName}:${tag}${fitted?":kollytos":""}`;
        declareRole(im, HOUSE_PARTS[partName] ?? {});
        im.castShadow = castShadow;
        if (!castShadow) im.userData.castShadow = false;
        im.receiveShadow = receiveShadow;
        if(geo.userData.walkableTriangles){
          im.userData.walkable=true;
          im.userData.walkableTriangles=geo.userData.walkableTriangles;
        }
        if (isBodyFull) {
          im.userData.cellKey = cellKey;
          im.userData.isNeighborhoodFull = true;
        } else {
          im.userData.streetDetailMaxDist = closeRange ?? SPATIAL_TILE_DETAIL_DIST;
        }

        for (let i = 0; i < entries.length; i++) {
          const { item: p, origIdx } = entries[i];
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, p.rotY, 0);
          dummy.scale.set(p.scaleX, p.scaleY, p.scaleZ);
          dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);

          if (colorMode) {
            if (colorMode === 'cloth') {
              col.setHex(p.clothHex);
              im.setColorAt(i, col);
            } else {
              // Continuous deterministic per-house hue/value jitter (using origIdx -> 100% bit-identical!)
              const hHash1 = Math.abs(Math.sin(p.x * 12.9898 + p.z * 78.233 + origIdx * 1.37) * 43758.5453) % 1;
              const hHash2 = Math.abs(Math.sin(p.x * 39.3468 - p.z * 11.135 + origIdx * 2.71) * 24634.6345) % 1;
              const hHash3 = Math.abs(Math.sin(p.x * 73.156 + p.z * 52.235 + origIdx * 0.89) * 19532.4213) % 1;
              if (colorMode === 'wall') {
                col.setHex(p.wallHex);
                col.offsetHSL((hHash2 - 0.5) * 0.018, (hHash3 - 0.5) * 0.06, (hHash1 - 0.5) * 0.07);
              } else if (colorMode === 'oven') {
                col.setRGB(.78+.31*hHash1,.74+.30*hHash1+.09*hHash2,.69+.36*hHash1+.08*hHash3);
              } else if (colorMode === 'roof') {
                col.setHex(p.roofHex);
                col.offsetHSL((hHash1 - 0.5) * 0.035, (hHash2 - 0.5) * 0.10, (hHash3 - 0.5) * 0.12);
              } else if (colorMode === 'wood') {
                col.setHex(p.woodHex);
                col.offsetHSL((hHash3 - 0.5) * 0.024, (hHash1 - 0.5) * 0.07, (hHash2 - 0.5) * 0.07);
              } else if (colorMode === 'socle') {
                socleTone(p, col);
              }
              im.setColorAt(i, col);
            }
          }
        }
        finalizeTileInstancedMesh(im, 2.0);
        // These cells span several streets. Keep the bounds and LOD
        // decision for the entire cell, but only submit visible houses.
        // Shadows from outside the camera must still reach the street.
        if(isBodyFull)filterStaticCasters(im,.10);
        else if(closeRange!==null)
          filterStaticInstances(im,.15,false,closeRange);
        else if(!castShadow && entries.length>=8 && geoTriCount(geo)*entries.length>=8000){
          const far=farGeo&&distantTwin(im,farGeo);
          filterStaticInstances(im,2);
          if(far){filterStaticInstances(far,2);root.add(far)}
        }
        root.add(im);
        tileStats.archetypeMeshes++;
      }
    };

    // Work from the charted house after fixture seating, collision and
    // tile partitioning. Wealthier owners have finer dressed edges.
    const masonry={seed:idx,quality:[3,9,10].includes(idx)?.59:1,far:true};
    // Only a house that bakes has the oven, and with it the block it stands on.
    const [socle,ovenBase]=arch.oven&&!fantasy?splitAt(arch.socle,arch.ovenAt):[arch.socle,null];
    const stoneBody=hewnHouseGeometry(socle,masonry);
    const limeBody=hewnHouseGeometry(arch.wall,{...masonry,plaster:true});
    buildArchPart(stoneBody, socleMat, 'socle', { castShadow: true, receiveShadow: true, colorMode: 'socle', isBodyFull: true, buckets: bodyBuckets });
    buildArchPart(limeBody, plasterMat, 'wall', { castShadow: castWallShadow, receiveShadow: true, colorMode: 'wall', isBodyFull: true, buckets: bodyBuckets });
    buildArchPart(arch.roof, roofMat, 'roof', { castShadow: false, receiveShadow: true, colorMode: 'roof', isBodyFull: true, buckets: bodyBuckets });
    if(arch.oven){
      const clay=declareFinish(new THREE.MeshStandardMaterial({name:'pottery:bakery-daub',vertexColors:true,roughness:.89}),{kind:'pottery'});
      // The oven stands outside the wall. Where the neighbour built close it would come up through his floor.
      const stands=({x,z,rotY,scaleX:sx=1,scaleZ:sz=1})=>{
        const u=5.2*sx,v=-1.5*sz,c=Math.cos(rotY),k=Math.sin(rotY),place={x:x+c*u+k*v,z:z-k*u+c*v,yaw:rotY,w:.95*sx,d:.95*sz};
        return !cityPlan().lots.some(o=>Math.abs(o.x-x)<24&&Math.abs(o.z-z)<24&&Math.hypot(o.x-x,o.z-z)>1&&overlap(place,o,0));
      };
      const heated=new Set(lots.filter(l=>l.role==='bread'||l.role==='oven').map(l=>l.house).filter(stands));
      const ovenBuckets=bodyBuckets.map(b=>({...b,entries:b.entries.filter(e=>heated.has(e.item))})).filter(b=>b.entries.length);
      buildArchPart(ovenBase?daubed(arch.oven,ovenBase):arch.oven,clay,'oven',{castShadow:true,isBodyFull:true,colorMode:'oven',buckets:fantasy?bodyBuckets:ovenBuckets});
    }
    buildArchPart(arch.wood, woodMat, 'wood', { castShadow: false, receiveShadow: true, colorMode: 'wood', isBodyFull: false, buckets: woodBuckets });
    // Use the same placement keys and kiln palette as the roof itself.
    // This pass only resolves relief within a few houses of the eye.
    buildArchPart(clayCourses(arch.roof,406+idx),clayMat,'covers',{colorMode:'roof',closeRange:45});
    buildArchPart(shutterJoinery(arch,doorFrames[batch]),shutterMat,'shutters',{colorMode:'wood',closeRange:30});
    buildArchPart(arch.vine,vineMat,'vine',{closeRange:66});
    if (arch.recess) {
      const qSpan = (SPATIAL_TILE_MAX - SPATIAL_TILE_MIN) * 0.5;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const qx = Math.max(0, Math.min(1, Math.floor((p.x - SPATIAL_TILE_MIN) / qSpan)));
        const qz = Math.max(0, Math.min(1, Math.floor((p.z - SPATIAL_TILE_MIN) / qSpan)));
        const qi = qz * 2 + qx;
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(p.scaleX, p.scaleY, p.scaleZ);
        dummy.updateMatrix();
        const g = arch.recess.clone();
        g.applyMatrix4(dummy.matrix);
        const uv = g.attributes.uv;
        for (let k=0; k<uv.count; k+=6) {
          if (uv.getX(k) < 2) continue;
          const phase = Math.floor(Math.abs(Math.sin(p.x * 13.71 + p.z * 9.18 + k * .937)) * 631);
          for (let j=k; j<k+6; j++) uv.setX(j, uv.getX(j) + phase * 2);
        }
        mergedRecessBuckets[qi].push(g);
      }
    }
    if (arch.cloth) {
      buildArchPart(arch.cloth, clothMat, 'cloth', {
        castShadow: false, receiveShadow: true, colorMode: 'cloth', isBodyFull: false, buckets: singleBucket,
      });
    }
  });

  // Consolidate the recesses in four spatial tiles.
  yield;
  for (let qi = 0; qi < 4; qi++) {
    const qTag = `q${qi % 2}_${(qi / 2) | 0}`;
    if (mergedRecessBuckets[qi].length > 0) {
      const g = mergeGeometries(mergedRecessBuckets[qi], false);
      g.computeBoundingBox();
      yield;
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, recessMat);
      m.name = `neighborhoods:recess-merged:${qTag}`;
      declareRole(m, { runs: 'recess' });
      m.castShadow = false; m.userData.castShadow = false; m.receiveShadow = false;
      m.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      m.frustumCulled = true;
      root.add(m);
      tileStats.archetypeMeshes++;
    }
  }

  // Distant-Hillside 18-tri Silhouette LOD Proxies (12-tri unit wall box + 6-tri pitched terracotta roof)
  // Reuses shared plasterMat & roofMat (0 extra shaders!); city_streamer swaps Full <-> LOD at 340m in street mode!
  const lodWallUnitGeo = neutralWall(boxGeo(1, 1, 1, 0, 0, 0));
  const lodRoofUnitGeo = buildLodRoofUnitGeo();
  for (const [cellKey, cellHouses] of lodCellMap.entries()) {
    if (!cellHouses.length) continue;
    const lodWallIM = new THREE.InstancedMesh(lodWallUnitGeo, plasterMat, cellHouses.length);
    const lodRoofIM = new THREE.InstancedMesh(lodRoofUnitGeo, roofMat, cellHouses.length);
    lodWallIM.name = `neighborhoods:lod-walls-${cellKey}`;
    lodRoofIM.name = `neighborhoods:lod-roofs-${cellKey}`;
    lodWallIM.castShadow = false; lodWallIM.userData.castShadow = false; lodWallIM.receiveShadow = true;
    lodRoofIM.castShadow = false; lodRoofIM.userData.castShadow = false; lodRoofIM.receiveShadow = true;
    lodWallIM.visible = false;
    lodRoofIM.visible = false;
    lodWallIM.userData.cellKey = cellKey;
    lodRoofIM.userData.cellKey = cellKey;
    lodWallIM.userData.isNeighborhoodLod = true;
    lodRoofIM.userData.isNeighborhoodLod = true;
    for (let i = 0; i < cellHouses.length; i++) {
      const h = cellHouses[i];
      lodWallIM.setMatrixAt(i, h.wallM);
      lodWallIM.setColorAt(i, h.wCol);
      lodRoofIM.setMatrixAt(i, h.roofM);
      lodRoofIM.setColorAt(i, h.rCol);
    }
    yield;
    root.add(
      finalizeTileInstancedMesh(lodWallIM, 2.0),
      finalizeTileInstancedMesh(lodRoofIM, 2.0),
    );
    tileStats.lodMeshes += 2;
  }

  // Architectural Stepped Hillside Stone Terrace Platforms (`analemmata`, walkable = true!) on sloped buildings (2x2 tiles)
  if (basementSpots.length > 0) {
    const straight=basementSpots.filter(b=>!b.splay&&!b.sunk);
    const corners=basementSpots.filter(b=>b.splay&&!b.sunk);
    const tiles=partitionSpatialTiles(straight,b=>b.x,b=>b.z,false,2);
    if(corners.length)tiles.push(...singleTileEntries(corners));
    for(const {tag,entries,tileIdx} of tiles){
      const shape=buildSteppedTerracePlatformGeo({splay:entries[0].item.splay,seed:tileIdx});
      const basementIM = new THREE.InstancedMesh(shape, socleMat, entries.length);
      basementIM.name = `neighborhoods:stepped-terraces:${tag}`;
      declareRole(basementIM, { part: 'terrace' });
      basementIM.userData.walkable = true;
      basementIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      entries.forEach(({ item: b }, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(b.scaleX, b.scaleY, b.scaleZ);
        dummy.updateMatrix();
        basementIM.setMatrixAt(i, dummy.matrix);
        basementIM.setColorAt(i, socleTone(b, new THREE.Color()));
      });
      root.add(finishStreetStone(basementIM));
      tileStats.terraceMeshes++;
    }
  }

  // Continuous Hillside Contour Retaining Walls & Stone Connecting Stair Flights (82m, 90m, 98m, 106m, 114m)
  const contourTerraces = buildHillsideContourTerraces(socleMat,contours);
  yield;
  tileStats.contourMeshes = contourTerraces.tileMeshes || 0;
  root.add(contourTerraces.group);

  if (cellarDoorSpots.length > 0) {
    const cdGeo = buildBasementCellarDoorGeo();
    for (const { tag, entries } of singleTileEntries(cellarDoorSpots)) {
      const cdStoneIM = new THREE.InstancedMesh(cdGeo.stone, socleMat, entries.length);
      const cdWoodIM = new THREE.InstancedMesh(cdGeo.wood, woodMat, entries.length);
      const cdRecessIM = new THREE.InstancedMesh(cdGeo.recess, recessMat, entries.length);
      cdStoneIM.name = `neighborhoods:cellar-stone:${tag}`;
      cdWoodIM.name = `neighborhoods:cellar-wood:${tag}`;
      cdRecessIM.name = `neighborhoods:cellar-recess:${tag}`;
      cdStoneIM.castShadow = false; cdStoneIM.userData.castShadow = false; cdStoneIM.receiveShadow = true;
      cdWoodIM.castShadow = false; cdWoodIM.userData.castShadow = false; cdWoodIM.receiveShadow = true;
      cdRecessIM.castShadow = false; cdRecessIM.userData.castShadow = false;
      cdStoneIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      cdWoodIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      cdRecessIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      entries.forEach(({ item: c }, i) => {
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(0, c.rotY, 0);
        dummy.scale.set(1, c.scaleY, 1);
        dummy.updateMatrix();
        cdStoneIM.setMatrixAt(i, dummy.matrix);
        cdWoodIM.setMatrixAt(i, dummy.matrix);
        cdRecessIM.setMatrixAt(i, dummy.matrix);
        col.setHex(c.woodHex);
        cdWoodIM.setColorAt(i, col);
      });
      for(const mesh of [cdStoneIM,cdWoodIM,cdRecessIM]){
        finalizeTileInstancedMesh(mesh,1.5);
        filterStaticInstances(mesh,.15,false,92);
        root.add(mesh);
      }
      tileStats.cellarMeshes += 3;
    }
  }

  // Discrete Ergonomic Dressed-Stone Entry Stair Tiers (walkable = true!, 3x3 for >=220k-tri tiers, 2x2 for lighter tiers)
  const tierCounts = {};
  stairTiers.forEach(({nSteps,sideAccess,placements:bucket,geometry})=>{
    if (!bucket.length) return;
    tierCounts[`${nSteps}step`] = (tierCounts[`${nSteps}step`]??0)+bucket.length;
    const base = geometry();
    const stairGeo=base.hasAttribute('color')?base:
      hewnStairReturns(geometry(true),nSteps>=9?STAIR_BASE_WIDTH*.5+STAIR_CHEEK_W:0,-.1475,nSteps+sideAccess,base);
    const stairGridN = (geoTriCount(base) * bucket.length >= SPATIAL_TILE_HEAVY_STAIR_TRIS) ? 3 : 2;
    const worn=stairGeo.hasAttribute('color');
    const material=worn?socleMat.clone():socleMat;
    if(worn)material.vertexColors=true;
    const tiles=sideAccess||worn?singleTileEntries(bucket):partitionSpatialTiles(bucket,s=>s.x,s=>s.z,false,stairGridN);
    for (const { tag, entries } of tiles) {
      const stairIM = new THREE.InstancedMesh(stairGeo, material, entries.length);
      stairIM.name = `neighborhoods:entry-stairs-${nSteps}step:${tag}${sideAccess<0?'-left':sideAccess>0?'-right':worn?'-market':''}`;
      declareRole(stairIM, { cull: 'standing' });
      Object.assign(stairIM.userData, { walkable: true, walkableNosing: true });
      stairIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      entries.forEach(({ item: s }, i) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.set(s.scaleX, s.scaleY, s.scaleZ);
        dummy.updateMatrix();
        stairIM.setMatrixAt(i, dummy.matrix);
      });
      root.add(finishStreetStone(stairIM));
      tileStats.stairMeshes++;
    }
  });

  yield;
  root.add(buildDoorSteps({pads:doorPads,galleries:doorGalleries,boards:doorBoards},socleMat,SPATIAL_TILE_DETAIL_DIST,finishStreetStone));

  // Composable Modular Add-On Layers (~30k tris combined across all 6 layers -> tagged streetDetailMaxDist=165!)
  yield;
  if (addonPergolaSpots.length > 0) {
    const pg = buildAddonRooftopPergolaGeo();
    for (const { tag, entries } of singleTileEntries(addonPergolaSpots)) {
      const pgWoodIM = new THREE.InstancedMesh(pg.wood, woodMat, entries.length);
      const pgPotIM = new THREE.InstancedMesh(pg.pot, roofMat, entries.length);
      const pgVineIM = new THREE.InstancedMesh(pg.vine, vineMat, entries.length);
      pgWoodIM.name = `neighborhoods:addon-pergola-wood:${tag}`;
      pgPotIM.name = `neighborhoods:addon-pergola-pot:${tag}`;
      pgVineIM.name = `neighborhoods:addon-pergola-vine:${tag}`;
      pgWoodIM.castShadow = false; pgWoodIM.userData.castShadow = false;
      pgPotIM.castShadow = false; pgPotIM.userData.castShadow = false;
      pgVineIM.castShadow = false; pgVineIM.userData.castShadow = false; pgVineIM.receiveShadow = true;
      pgWoodIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      pgPotIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      pgVineIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      entries.forEach(({ item: a }, i) => {
        dummy.position.set(a.x, a.y, a.z);
        dummy.rotation.set(0, a.rotY, 0);
        dummy.scale.set(a.span, a.scale, a.span);
        dummy.updateMatrix();
        pgWoodIM.setMatrixAt(i, dummy.matrix);
        pgPotIM.setMatrixAt(i, dummy.matrix);
        pgVineIM.setMatrixAt(i, dummy.matrix);
        col.setHex(a.woodHex);
        pgWoodIM.setColorAt(i, col);
      });
      for(const mesh of [pgWoodIM,pgPotIM,pgVineIM]){
        finalizeTileInstancedMesh(mesh,1.5);
        filterStaticInstances(mesh,.18,false,mesh===pgVineIM?66:145);
        root.add(mesh);
      }
      tileStats.addonMeshes += 3;
    }
  }

  if (addonBalconySpots.length > 0) {
    const bg = buildAddonCantileverBalconyGeo();
    for (const { tag, entries } of singleTileEntries(addonBalconySpots)) {
      const bgWoodIM = new THREE.InstancedMesh(bg.wood, woodMat, entries.length);
      const bgClothIM = new THREE.InstancedMesh(bg.cloth, clothMat, entries.length);
      bgWoodIM.name = `neighborhoods:addon-balcony-wood:${tag}`;
      bgClothIM.name = `neighborhoods:addon-balcony-cloth:${tag}`;
      bgWoodIM.castShadow = false; bgWoodIM.userData.castShadow = false;
      bgClothIM.castShadow = false; bgClothIM.userData.castShadow = false; bgClothIM.receiveShadow = true;
      bgWoodIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      bgClothIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      entries.forEach(({ item: a }, i) => {
        dummy.position.set(a.x, a.y, a.z);
        dummy.rotation.set(0, a.rotY, 0);
        dummy.scale.set(a.scale, a.scale, a.scale);
        dummy.updateMatrix();
        bgWoodIM.setMatrixAt(i, dummy.matrix);
        bgClothIM.setMatrixAt(i, dummy.matrix);
        col.setHex(a.woodHex);
        bgWoodIM.setColorAt(i, col);
        col.setHex(a.clothHex);
        bgClothIM.setColorAt(i, col);
      });
      for(const mesh of [bgWoodIM,bgClothIM]){
        finalizeTileInstancedMesh(mesh,1.5);
        filterStaticInstances(mesh,.15,false,135);
        root.add(mesh);
      }
      tileStats.addonMeshes += 2;
    }
  }

  if (addonPortalSpots.length > 0) {
    const ptg = buildAddonPortalGeo();
    for (const { tag, entries } of singleTileEntries(addonPortalSpots)) {
      const ptStoneIM = new THREE.InstancedMesh(ptg, socleMat, entries.length);
      ptStoneIM.name = `neighborhoods:addon-portal-stone:${tag}`;
      ptStoneIM.castShadow = false; ptStoneIM.userData.castShadow = false; ptStoneIM.receiveShadow = true;
      ptStoneIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      entries.forEach(({ item: a }, i) => {
        dummy.position.set(a.x, a.y, a.z);
        dummy.rotation.set(0, a.rotY, 0);
        dummy.scale.set(a.scaleX,a.scaleY,a.scaleZ);
        dummy.updateMatrix();
        ptStoneIM.setMatrixAt(i, dummy.matrix);
        ptStoneIM.setColorAt(i,col.setScalar(a.tone));
      });
      root.add(finalizeTileInstancedMesh(ptStoneIM,1.5));
      filterStaticInstances(ptStoneIM,.12,false,100);
      tileStats.addonMeshes++;
    }
  }

  if (addonChimneySpots.length > 0) {
    const chGeo = buildAddonChimneyGeo();
    for (const { tag, entries } of singleTileEntries(addonChimneySpots)) {
      const chIM = new THREE.InstancedMesh(chGeo, roofMat, entries.length);
      chIM.name = `neighborhoods:addon-chimney:${tag}`;
      chIM.castShadow = false; chIM.userData.castShadow = false;
      chIM.receiveShadow=true;
      chIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      entries.forEach(({ item: a }, i) => {
        dummy.position.set(a.x, a.y, a.z);
        dummy.rotation.set(0, a.rotY, 0);
        dummy.scale.set(a.scale, a.scale, a.scale);
        dummy.updateMatrix();
        chIM.setMatrixAt(i, dummy.matrix);
        col.setHex(a.roofHex);
        chIM.setColorAt(i, col);
      });
      root.add(finalizeTileInstancedMesh(chIM, 1.5));
      filterStaticInstances(chIM,.14,false,145);
      tileStats.addonMeshes++;
    }
  }
  if (addonDovecoteSpots.length > 0) {
    const dg = buildAddonDovecoteGeo();
    neutralWall(dg.wall);
    for (const { tag, entries } of singleTileEntries(addonDovecoteSpots)) {
      const dcWallIM = new THREE.InstancedMesh(dg.wall, plasterMat, entries.length);
      const dcRoofIM = new THREE.InstancedMesh(dg.roof, roofMat, entries.length);
      const dcRecessIM = new THREE.InstancedMesh(dg.recess,recessMat,entries.length);
      dcWallIM.name = `neighborhoods:addon-dovecote-wall:${tag}`;
      dcRoofIM.name = `neighborhoods:addon-dovecote-roof:${tag}`;
      dcRecessIM.name = `neighborhoods:addon-dovecote-recess:${tag}`;
      dcWallIM.castShadow = false; dcWallIM.userData.castShadow = false; dcWallIM.receiveShadow = true;
      dcRoofIM.castShadow = false; dcRoofIM.userData.castShadow = false; dcRoofIM.receiveShadow = true;
      dcWallIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      dcRoofIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      dcRecessIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      entries.forEach(({ item: a }, i) => {
        dummy.position.set(a.x, a.y, a.z);
        dummy.rotation.set(0, a.rotY, 0);
        dummy.scale.set(a.scale, a.scale, a.scale);
        dummy.updateMatrix();
        dcWallIM.setMatrixAt(i, dummy.matrix);
        dcRoofIM.setMatrixAt(i, dummy.matrix);
        dcRecessIM.setMatrixAt(i,dummy.matrix);
        col.setHex(a.wallHex);
        dcWallIM.setColorAt(i, col);
        col.setHex(a.roofHex);
        dcRoofIM.setColorAt(i, col);
      });
      for(const mesh of [dcWallIM,dcRoofIM,dcRecessIM]){
        finalizeTileInstancedMesh(mesh,1.5);
        filterStaticInstances(mesh,.18,false,145);
        root.add(mesh);
      }
      tileStats.addonMeshes += 3;
    }
  }
  if (addonAwningSpots.length > 0) {
    const ag = buildAddonStripedAwningGeo();
    for (const { tag, entries } of singleTileEntries(addonAwningSpots)) {
      const awWoodIM = new THREE.InstancedMesh(ag.wood, woodMat, entries.length);
      const awClothIM = new THREE.InstancedMesh(ag.cloth, clothMat, entries.length);
      awWoodIM.name = `neighborhoods:addon-awning-wood:${tag}`;
      awClothIM.name = `neighborhoods:addon-awning-cloth:${tag}`;
      awWoodIM.castShadow = false; awWoodIM.userData.castShadow = false;
      awClothIM.castShadow = false; awClothIM.userData.castShadow = false; awClothIM.receiveShadow = true;
      awWoodIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      awClothIM.userData.streetDetailMaxDist = SPATIAL_TILE_DETAIL_DIST;
      entries.forEach(({ item: a }, i) => {
        dummy.position.set(a.x, a.y, a.z);
        dummy.rotation.set(0, a.rotY, 0);
        dummy.scale.set(a.scaleX,a.scaleY,a.depth);
        dummy.updateMatrix();
        awWoodIM.setMatrixAt(i, dummy.matrix);
        awClothIM.setMatrixAt(i, dummy.matrix);
        col.setHex(a.woodHex);
        awWoodIM.setColorAt(i, col);
        col.setHex(a.clothHex);
        awClothIM.setColorAt(i, col);
      });
      root.add(
        finalizeTileInstancedMesh(awWoodIM, 1.5),
        finalizeTileInstancedMesh(awClothIM, 1.5),
      );
      tileStats.addonMeshes += 2;
    }
  }

  tileStats.farmyardMeshes=addFarmCourts(root,yards,socleMat);
  root.add(buildArtisanKilns(atticaGround));
  yield;
  root.add(buildKerameikosTombs());

  yield;
  const groundAudit = {
    totalHouses,
    totalDoorsAudited,
    stairsBuilt,
    frontStairsBuilt,
    rearStairsBuilt,
    tierCounts,
    maxDoorBurialM: Number(maxDoorBurial.toFixed(4)),
    missingStairsGt22cm,
    tallRisersGt22cm,
    hangingFeetGt22cm,
    unCutPlinthDoors: 0,
    maxRiserM: Number(maxRiserM.toFixed(4)),
    maxFirstStepM: Number(maxFirstStepM.toFixed(4)),
  };
  root.userData.groundAudit = groundAudit;
  if (showApproaches) {
    // Include the stone platforms and stair skirts where these extend
    // beyond the plaster walls. These shapes never enter collision data.
    const bases = houseColliders.concat(basementSpots.map(b => ({
      cx:b.x,cz:b.z,rotY:b.rotY,halfW:b.scaleX*.518,halfD:b.scaleZ*.518,
    })));
    for(const {x,z,rotY} of cellarDoorSpots){
      landings.push({x:x+.325*Math.sin(rotY),z:z+.325*Math.cos(rotY),rotY,width:1.32});
      stairsAndContours.push({cx:x+.16*Math.sin(rotY),cz:z+.16*Math.cos(rotY),rotY,halfW:.77,halfD:.165});
    }
    // Only what is built shades the ground and turns the feet aside.
    const unbuilt=new Set(contours.bases);
    bases.push(...stairsAndContours.filter(b=>!unbuilt.has(b)),...contours.footings,...siteBases);
    bases.push(...wallFootprints());
    bases.push(...burialFootprints());
    bases.push(...kilnFootprints());
    bases.push(...yardBases);
    bases.push(...eridanosFootprints());
    const lanes=fantasy?[]:[{width:1.48,pts:[[263,47.3],[280,53.2],[292,57.55],[301,60.35]]}];
    if(!fantasy){householdGround(bases,landings);lanes.push(...districtStreets,...zApproaches,...industrialApproaches,...quarterApproaches,...hillApproaches)}
    if(!fantasy){
      bases.push(...accessBases());
      root.add(buildAccessDoors());
    }
    root.userData.approaches = layApproaches(bases,fantasy?landings:joinAccessDoors(landings),lanes,fantasy||oldPlan?[]:cityPlan().streets);

    yield;
    const bedding=stairBedding(stairBases,atticaGround);
    yield;
    if(bedding)root.add(bedding);
    const margins=terraceMargins(basementSpots,socles,stairBases,approachTexture().image,atticaGround,
      hillsideBases.concat(yardBases,houseColliders,...kilnFootprints(),...burialFootprints()));
    yield;
    root.userData.footings=margins.bases;
    {
      const clumps=marginClumps('neighborhoods:terrace-margins',margins,37);
      yield;
      for(const mesh of clumps.children)declareRole(mesh,{mirrored:false});
      root.add(clumps);
    }
    const bank=eridanosMargins(bases,approachTexture().image,atticaGround);
    yield;
    root.add(marginClumps('neighborhoods:eridanos-verge',bank,58));
    // Weed on the silt of the low stream: the herb of the bank, one batch inside the walls.
    if(!fantasy)root.add(marginClumps('neighborhoods:eridanos-weed',{grass:[],stone:[],herb:eridanosLowWater().weed},44));
    addRiparianGrowth(root,bases,approachTexture().image,atticaGround);
    // Herbs hold on at the foot of a wall and on a bank, whoever walks past, so
    // the ground is trodden thin only after they have found their places.
    yield;
    if(!fantasy&&!untrodden)treadGround(bases,lanes,[...kilnPlots.flatMap(({x,z,k,c,s})=>[[x,z,4.6*k],[x+4*k*s,z+4*k*c,3.8*k]]),
      // People stand and sit in the shade of the trees on a square. It is swept there, not green.
      ...publicPlaces().trees.map(({x,z})=>[x,z,5.2]),...openGroundWear()],oldPlan?[]:cityPlan().streets,oldPlan?[]:footways());
  }
  yield;
  root.userData.sills = sills;
  root.userData.houseColliders = houseColliders;
  // The platforms under the houses stop a walker too. Their tops carry him.
  root.userData.terraceWalls = contours.solids.concat(basementSpots.map(b=>({
    cx:b.x,cz:b.z,rotY:b.rotY,halfW:b.scaleX*.518,halfD:b.scaleZ*.518,minY:b.y-10,maxY:b.y-.02})));
  root.userData.streetDoors=plannedDoors.map(({x,z,yaw,width})=>({x,z,yaw,width}));
  // Piraeus repeats the same houses (world/port-town-model.js).
  root.userData.houseKit = {archetypes, recessMat};
  root.userData.stairBases = stairBases;
  tileStats.totalTiledMeshes = tileStats.archetypeMeshes + tileStats.lodMeshes + tileStats.terraceMeshes + tileStats.contourMeshes
    + tileStats.cellarMeshes + tileStats.stairMeshes + tileStats.addonMeshes + tileStats.farmyardMeshes;
  root.userData.spatialTiles = tileStats;

  const totalAddons = addonPergolaSpots.length + addonBalconySpots.length + addonPortalSpots.length
    + addonChimneySpots.length + addonDovecoteSpots.length + addonAwningSpots.length;
  console.log(
    `[city] built ${totalHouses} terrain-aware Classical Attic buildings across 18 archetypes ` +
    `(4x4/2x2 tiles=${tileStats.totalTiledMeshes} InstancedMeshes incl. ${tileStats.lodMeshes} 18-tri LOD proxies, maxDoorBurial=${maxDoorBurial.toFixed(3)}m, ${basementSpots.length} stepped stone terraces, ` +
    `${contourTerraces.wallCount} contour retaining walls, ${contourTerraces.stairCount} ergonomic contour stairs, ` +
    `${cellarDoorSpots.length} cellar doors, ${stairsBuilt} ergonomic entry stairs [${frontStairsBuilt}F/${rearStairsBuilt}R], ` +
    `maxRiser=${maxRiserM.toFixed(3)}m, maxFirstStep=${maxFirstStepM.toFixed(3)}m, ` +
    `defects=[missing:${missingStairsGt22cm},tall:${tallRisersGt22cm},hanging:${hangingFeetGt22cm},plinth:0], ` +
    `${totalAddons} modular add-ons, ${kilnPlots.length} kilns & Kerameikos tombs).`,
  );
  return { group: root, houseCount: totalHouses, maxDoorBurial, groundAudit };
}

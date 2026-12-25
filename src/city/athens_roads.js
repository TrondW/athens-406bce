import {whole} from '../core/in-steps.js';
import {roadParts,isLevel,shoulderAt,vergeAt,stoneAt} from '../data/road-parts.js';
import {standable,openBelow,HIGH} from '../world/ground.js';
import {declareRole} from '../core/roles.js';
import {declareFinish} from '../materials/finish.js';
import {cityPlan,oldPlan} from './city-plan.js';
import {districtStreets} from './district-streets.js';
import {hashString,mulberry32} from '../core/rng.js';
import {fieldWidths} from './field-paths.js';
import {ilissosBoulders} from '../world/ilissos-boulders.js';
import {densifyPolyline,distToPolyline2D,splitPolylineExcludingRoads,fitStreetBends,
  earthWalkways,stoneWalkways,dionysusPassage,dipylon,cemetery,bankAprons,terraceCurbs} from './road-sections.js';
import {addRiverBars} from '../world/river-bars.js';
import {drainMasonry,drainWater} from '../world/agora-drain.js';
import {suburbanVerge} from '../world/gymnasium-groves.js';
import {atticaGround} from '../world/attica-ground.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {MeshBuilder,boxC,vnoise3} from '../arch/geom.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {addIlissosMargins,ilissosSedge} from '../world/ilissos-margins.js';
import {seatIlissos} from '../world/ilissos-bed.js';
import {ilissosFord} from '../world/ilissos-ford.js';
import {eridanosBed,coveredChannel,openChannel,walledChannel} from '../world/eridanos-bed.js';
import {eridanosLowWater} from '../world/eridanos-low-water.js';
import {brookWater,eridanosBrook} from '../world/eridanos-brook.js';
import {kitMaterial} from '../world/sanctuary-surface.js';
import {channelJoints,portalStones,wetCourse,wetStoneRoughness} from '../world/eridanos-masonry.js';
import {fullWidthSteps,cartwaySteps} from './gate-flights.js';
import {sanctuaryStairs} from './agrai-ascent.js';
import {buildAgraiBridge} from './agrai-bridge.js';
import {agraiAbutment,ilissosCrossings,eastRingCrossing,timberFootbridge} from './agrai.js';
import {streetFootbridges,streetSpans} from './street-footbridges.js';
import { facadeGrid,lightFacade } from '../streaming/facade-light.js';
import {westernClimb,climbStones,westernMargins} from './way-ascent.js';
import {retainNorthRim,addNorthBank} from './peripatos-north.js';
import { koileSurface } from './koile.js';
import { marbleRepairs } from './marble-workers.js';
import { cartOffset, HALF_TRACK } from './cart-routes.js';
import {tripodBowl,tripodLeg} from './tripod-bronze.js';
import {streetDedications,tribes} from './choregic-sites.js';
import {tripodImage} from '../world/small-places.js';
import {inscription} from '../sculpt/relief-letters.js';
import {RNG} from '../core/rng.js';
import {dressedTread,retainingStone,slopeSurface,shelfPath,shelfOffset,stoneObstacle} from './peripatos-stone.js';
import {tripodsLanding} from './tripods-landing.js';
import {slopeWalks,slopeWalls,slopeFlights} from './peripatos-route.js';
import { chorusRelief } from './chorus_relief.js';
import { fantasy } from '../data/period.js';
// Ancient Road Network, Panathenaic Way, Stone Curbs, Eridanos & Ilissos Streams,
// Stone-Lined Embankments, Bridges, Great Drain, and the 5th-Century Street of the Tripods.
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, uv, attribute, positionWorld, positionGeometry, normalWorldGeometry, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix, texture, time,
  mix, smoothstep, clamp, abs, fract, floor, sin, cos, exp, pow, dot, normalize, bumpMap,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { dressedPoros, marbleMaterial, agoraPlazaEarthMaterial } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { getPbrSet, getNodePbrSet, sampleTriplanarPbr, sampleAntiTilePlanarPbr, sampleStochasticPbr, voronoiPatchNoise, perturbWorldNormal } from '../materials/pbr_textures.js';
import { heightAt,ilissosLevel } from '../world/athens_heightfield.js';
import { terrainSurface } from '../world/ground-dressing.js';
import {HISTORIC_GATES,THEMISTOCLEAN_WALL_RING, ANCIENT_ROADS, ANCIENT_STREAMS, LOWER_PERIPATOS, RING_CROSSING, roadWidthAt, roadTrace } from './athens_master_plan.js';
import { createRiverWaterMaterial } from '../core/webgpu_water.js';
import { WEATHER_UNIFORMS } from '../core/weather_system.js';
import { surfaceRelief } from '../materials/relief.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';

// Preserve the surveyed urban alignments and follow the visible
// triangle faces where each route crosses onto the coarser basin.
const routeElevation=(x,z)=>atticaGround(x,z,heightAt);

/**
 * Subdivide a polyline into smooth terrain-conforming ribbon geometry draped on heightAt(x, z).
 * Uses modest `+0.075–0.090m` street elevation with `-0.45m` ground-buried bevelled side skirts and feathered
 * start/end earth ramps so paved stone stays crisp without burying street props/animals or creating step lips!
 */
function buildDrapedRibbonGeometry(pts, width, yOffset = 0.085, stepM = 4.5, skirt = true, road = null) {
  const cols = skirt ? 5 : 2;
  const skirtW = Math.min(0.78, width * 0.16);
  const dense=fitStreetBends(densifyPolyline(pts,stepM),road,width*.5+skirtW,true);
  const field=skirt&&road ? fieldWidths(dense,road) : null;

  const positions = new Float32Array(dense.length * cols * 3);
  const uvs = new Float32Array(dense.length * cols * 2);
  const indices = [];

  let dist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) dist += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);

    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    // Perpendicular right vector
    const [,,,rx=-dz,rz=dx]=dense[i];
    const hw = field?.[i] ?? (road ? roadWidthAt(road,x,z) : width) * 0.5;

    // Feather start & end caps smoothly into earth on paved roads/aprons (zero abrupt floating ends!)
    const endRamp = (skirt && dense.length >= 3 && (i === 0 || i === dense.length - 1)) ? -0.12 : yOffset;

    const lx = x - rx * hw, lz = z - rz * hw;
    const rxp = x + rx * hw, rzp = z + rz * hw;

    // Sample left, center, right so the road sits flush at modest +0.075..0.09m without burying props/animals
    const yC = routeElevation(x, z);
    const yL = Math.max(routeElevation(lx, lz), yC - 0.60) + endRamp;
    const yR = Math.max(routeElevation(rxp, rzp), yC - 0.60) + endRamp;
    // Subtle physical dished central wheel-rut & rainwater drainage trough (-1.4cm gentle center dish!)
    const yMid = road?.interurban && x< -2000 ? yC + endRamp :
      Math.max(yC + endRamp - 0.014, (yL + yR) * 0.5 - 0.018);

    const base = i * cols;
    const vCoord = dist * 0.1;
    if (skirt) {
      const olx = x - rx * (hw + skirtW), olz = z - rz * (hw + skirtW);
      const orx = x + rx * (hw + skirtW), orz = z + rz * (hw + skirtW);
      const yOL = Math.min(routeElevation(olx, olz), yL) - .45 + .438*Math.max(vergeAt(road,x,z),shoulderAt(road,x,z,true));
      const yOR = Math.min(routeElevation(orx, orz), yR) - .45 + .438*shoulderAt(road,x,z);

      positions[base * 3] = olx; positions[base * 3 + 1] = yOL; positions[base * 3 + 2] = olz;
      positions[(base + 1) * 3] = lx; positions[(base + 1) * 3 + 1] = yL; positions[(base + 1) * 3 + 2] = lz;
      positions[(base + 2) * 3] = x; positions[(base + 2) * 3 + 1] = yMid; positions[(base + 2) * 3 + 2] = z;
      positions[(base + 3) * 3] = rxp; positions[(base + 3) * 3 + 1] = yR; positions[(base + 3) * 3 + 2] = rzp;
      positions[(base + 4) * 3] = orx; positions[(base + 4) * 3 + 1] = yOR; positions[(base + 4) * 3 + 2] = orz;

      uvs[base * 2] = 0.0; uvs[base * 2 + 1] = vCoord;
      uvs[(base + 1) * 2] = 0.06; uvs[(base + 1) * 2 + 1] = vCoord;
      uvs[(base + 2) * 2] = 0.50; uvs[(base + 2) * 2 + 1] = vCoord;
      uvs[(base + 3) * 2] = 0.94; uvs[(base + 3) * 2 + 1] = vCoord;
      uvs[(base + 4) * 2] = 1.0; uvs[(base + 4) * 2 + 1] = vCoord;

      if (i < dense.length - 1) {
        const nextBase = (i + 1) * cols;
        for (let c = 0; c < cols - 1; c++) {
          const a = base + c, b = base + c + 1, p = nextBase + c, q = nextBase + c + 1;
          indices.push(a, b, p, b, q, p);
        }
      }
    } else {
      positions[base * 3] = lx; positions[base * 3 + 1] = yL; positions[base * 3 + 2] = lz;
      positions[(base + 1) * 3] = rxp; positions[(base + 1) * 3 + 1] = yR; positions[(base + 1) * 3 + 2] = rzp;
      uvs[base * 2] = 0; uvs[base * 2 + 1] = vCoord;
      uvs[(base + 1) * 2] = 1; uvs[(base + 1) * 2 + 1] = vCoord;

      if (i < dense.length - 1) {
        const a = base, b = base + 1, c = base + 2, d = base + 3;
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  if(skirt&&road){
    // The half-metre drop at the skirt is buried. Including the face
    // normal of that return in the sunlit gravel makes both road edges
    // read as continuous dark lines, most visibly at unkerbed junctions.
    const normals=geo.attributes.normal,inner=new THREE.Vector3(),n=new THREE.Vector3();
    for(let i=0;i<normals.count;i+=cols){
      inner.fromBufferAttribute(normals,i+2);
      for(const k of [0,1,3,4]){
        n.fromBufferAttribute(normals,i+k).lerp(inner,k===0||k===4?.93:.75).normalize();
        normals.setXYZ(i+k,n.x,n.y,n.z);
      }
    }
  }
  return geo;
}

/**
 * Build a HORIZONTAL cross-section level channel water ribbon for masonry-walled canals (`eridanos`, `greatDrain`):
 * Samples `heightAt` across 5 lateral points at every cross-section and places the flat water plane cleanly
 * ABOVE the highest terrain bulge (`maxBed + liftAboveBed`), guaranteeing ZERO terrain triangles or fin seams
 * ever poke through the water surface in W01, W02, or W09!
 */
function channelLevel(x,z,rx,rz,hw,lift){
  let bed=-Infinity;
  for(const f of [-1,-.5,0,.5,1])bed=Math.max(bed,heightAt(x+rx*hw*f,z+rz*hw*f));
  return bed+lift;
}

function buildLevelChannelWaterGeometry(pts,width,liftAboveBed,stepM,stage) {
  const dense = densifyPolyline(pts, stepM);
  const positions = new Float32Array(dense.length * 2 * 3);
  const uvs = new Float32Array(dense.length * 2 * 2);
  const indices = [];
  const hw = width * 0.5;
  let dist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) dist += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    const rx = -dz, rz = dx;
    const yW=stage?stage(x):channelLevel(x,z,rx,rz,hw,liftAboveBed);
    const lx = x - rx * hw, lz = z - rz * hw;
    const rxp = x + rx * hw, rzp = z + rz * hw;
    const base = i * 2;
    const vCoord = dist * 0.1;
    positions[base * 3] = lx; positions[base * 3 + 1] = yW; positions[base * 3 + 2] = lz;
    positions[(base + 1) * 3] = rxp; positions[(base + 1) * 3 + 1] = yW; positions[(base + 1) * 3 + 2] = rzp;
    uvs[base * 2] = 0; uvs[base * 2 + 1] = vCoord;
    uvs[(base + 1) * 2] = 1; uvs[(base + 1) * 2 + 1] = vCoord;
    if (i < dense.length - 1) {
      const a = base, b = base + 1, c = base + 2, d = base + 3;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a 3D terrain-following bevelled stone curb or stream embankment wall ribbon offset by `lateralOffset`
 * from a polyline. Uses a chamfered 6-point bevelled stone cross-section rooted below grade so it never floats,
 * and optionally appends a recessed carved stone rainwater gutter channel along the road-facing edge (`gutterSide`).
 */
function buildCurbWallRibbonGeometry(pts, {
  profile=null, lateralOffset = 0, curbWidth = 0.58, heightAbove = 0.36, buryDepth = 0.65, stepM = 7.0,
  waterLevel=null,stairTop=null,
  gutterSide = 0, // -1 = gutter on -rx side of curb, +1 = gutter on +rx side of curb, 0 = none
}) {
  const grade=profile?routeElevation:waterLevel?atticaGround:heightAt;
  const reach=lateralOffset+Math.sign(lateralOffset)*(curbWidth*.5+.03);
  const dense=fitStreetBends(westernMargins(densifyPolyline(pts,stepM),profile),profile,reach);
  // The footway on the Acharnian climb continues past the turning
  // wagon. Carry the curb and gutter around its outer edge together.
  function curbOffset(x,z){
    const extension=lateralOffset<0?-.86*vergeAt(profile,x,z):0;
    const width=profile ? roadWidthAt(profile,x,z)-profile.width : 0;
    return lateralOffset+extension+Math.sign(lateralOffset)*width*.5;
  }
  const hw = curbWidth * 0.5;
  // The kerb of a road is of squared blocks: a narrow worn arris and flat faces.
  const squared=!!profile&&!waterLevel&&!stairTop&&!gutterSide;
  // At a crossing the last stone of a kerb dips under the gravel, so that no
  // cut end stands in the way of a wheel.
  const dips=new Set();
  if(squared&&dense.length>1){
    const ends=[[dense.at(-1),dense.at(-2),dense.length-1],[dense[0],dense[1],1]];
    for(const [a,b,at] of ends){
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(a[2]||b[2]||l<1.5)continue;
      dips.add(a);
      dense.splice(at,0,[a[0]+(b[0]-a[0])*1.1/l,a[1]+(b[1]-a[1])*1.1/l]);
    }
  }
  const bevel = Math.min(0.09, curbWidth * 0.16);
  const bevelDrop = Math.min(0.07, heightAbove * 0.22);
  // 6 profile points per cross-section: [A_bot, A_shoulder, A_topBevel, B_topBevel, B_shoulder, B_bot]
  const wash=waterLevel&&wetCourse(lateralOffset);
  const outline=wash?.outline??[0,1,2,3,4,5];
  const nProf=outline.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  let dist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [cx, cz] = dense[i];
    if (i > 0) dist += Math.hypot(cx - dense[i - 1][0], cz - dense[i - 1][1]);

    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    const [,,climb,rx=-dz,rz=dx]=dense[i];

    // Subtle hand-dressed limestone block undulation & chamfered shoulder so curbs never look like machine knife-edges!
    const jitterH = Math.sin(dist * 1.45 + cx * 0.17) * 0.024 + Math.cos(dist * 3.1 - cz * 0.13) * 0.012;
    const jitterW = Math.sin(dist * 1.9 + cz * 0.21) * 0.022;
    const hwLoc = stairTop ? hw : hw + jitterW;
    const bevLoc = squared ? .045 : Math.max(bevel, hwLoc * 0.24);
    const offset=curbOffset(cx,cz);
    const xMid = cx + rx * offset;
    const zMid = cz + rz * offset;
    const xA = xMid - rx * hwLoc, zA = zMid - rz * hwLoc;
    const xAi = xMid - rx * (hwLoc - bevLoc), zAi = zMid - rz * (hwLoc - bevLoc);
    const xBi = xMid + rx * (hwLoc - bevLoc), zBi = zMid + rz * (hwLoc - bevLoc);
    const xB = xMid + rx * hwLoc, zB = zMid + rz * hwLoc;
    const yC = grade(cx, cz);
    // Sample inner, center & outer edges so sloped hills (e.g. Eridanos Aqueduct bank in W02) NEVER bury the stone curb!
    const yBase = Math.max(grade(xMid, zMid), grade(xA, zA), grade(xB, zB), climb ? -Infinity : yC - 0.50);
    const level=waterLevel?.(cx,cz,rx,rz)??-Infinity;
    const turn=lateralOffset>0?shoulderAt(profile,cx,cz):0;
    const yTop=stairTop?stairTop(xMid,zMid):dips.has(dense[i])?yBase-.03:Math.max(yBase+heightAbove+jitterH-.34*turn,level+.15);
    const yShoulder = yTop - (squared ? .04 : Math.max(bevelDrop, 0.075));
    const yBot = (climb ? Math.min(yBase,climb(xA,zA),climb(xB,zB)) : profile&&Math.max(Math.abs(cx),Math.abs(cz))>1150
      ? Math.min(yBase,atticaGround(xA,zA),atticaGround(xB,zB)):yBase) - buryDepth;

    const uDist = dist * 0.5;
    positions.push(
      xA, yBot, zA,
      xA, yShoulder, zA,
      xAi, yTop, zAi,
      xBi, yTop, zBi,
      xB, yShoulder, zB,
      xB, yBot, zB,
    );
    uvs.push(
      0.00, uDist,
      0.24, uDist,
      0.34, uDist,
      0.66, uDist,
      0.76, uDist,
      1.00, uDist,
    );

    wash?.section(positions,uvs,level,yBot,yShoulder,dist);
    if (i < dense.length - 1) {
      const a0 = i * nProf;
      const b0 = (i + 1) * nProf;
      for (let k = 0; k < nProf - 1; k++) {
        const a=outline[k],b=outline[k+1];
        const p0=a0+a,p1=a0+b,p2=b0+a,p3=b0+b;
        indices.push(p0, p1, p2, p1, p3, p2);
      }
    }
  }

  // Watertight solid outward-facing end-caps at BOTH ends (`i = 0` & `i = dense.length - 1`) -> ZERO open hollow curb cutaways (W01 P0-3!)
  if (dense.length >= 2) {
    const s0 = 0;
    indices.push(s0, s0 + 5, s0 + 1, s0 + 1, s0 + 5, s0 + 2, s0 + 2, s0 + 5, s0 + 4, s0 + 2, s0 + 4, s0 + 3);
    const e0 = (dense.length - 1) * nProf;
    indices.push(e0, e0 + 1, e0 + 5, e0 + 1, e0 + 2, e0 + 5, e0 + 2, e0 + 4, e0 + 5, e0 + 2, e0 + 3, e0 + 4);
  }

  const curbGeo = new THREE.BufferGeometry();
  curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  wash?.finish(curbGeo);
  curbGeo.setIndex(indices);
  curbGeo.computeVertexNormals();
  const curbNonIdx = curbGeo.toNonIndexed();
  if (squared) curbNonIdx.computeVertexNormals();
  // Where the row is one low kerb and no retaining wall, its sides show no courses (B186).
  if(squared)curbNonIdx.userData.low=Uint8Array.from(curbGeo.index.array,v=>dense[Math.floor(v/nProf)][2]?0:1);
  if (!gutterSide) return curbNonIdx;

  // Append a recessed carved stone rainwater gutter channel hugging the road-facing edge of the curb!
  const gPos = [];
  const gUvs = [];
  const gIdx = [];
  // Return the exposed lip into the roadbed on both sides, including
  // at the ends of each run where the gutter meets a crossing.
  const gProf = 6;
  let gDist = 0;
  // The cut channel stops at the foot of the climb to the Acropolis. On its
  // sharp return the trough sank under the paving and rose again as a spike,
  // and the excavated stone gutters of the Way belong to later phases.
  const drained=i=>!dense[i][2];
  for (let i = 0; i < dense.length; i++) {
    const [cx, cz] = dense[i];
    if (i > 0) gDist += Math.hypot(cx - dense[i - 1][0], cz - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    const [,,climb,rx=-dz,rz=dx]=dense[i];

    // Offsets moving from curb face inward toward road center along gutterSide
    const s = gutterSide;
    const o0 = curbOffset(cx,cz) + s * (hw - 0.02);
    // The long mitre on the western climb locates the kerb, but using
    // its full vector for the channel too stretched the 48 cm lip past
    // 60 cm. Dress the inside corner back to the width of the trough.
    const across = climb && s>0 ? s / Math.max(1,Math.hypot(rx,rz)) : s;
    const o1 = o0 + across * 0.14;
    const o2 = o0 + across * 0.34;
    const o3 = o0 + across * 0.48;
    const yC = grade(cx, cz);
    const xM = cx + rx * o1, zM = cz + rz * o1;
    const yBase = Math.max(grade(xM, zM), climb ? -Infinity : yC - 0.75);
    // Round 52: Seat carved stone rainwater gutter cleanly ABOVE the modest +0.075-0.09m road ribbon
    // and NEVER higher than its parent curb (`heightAbove + 0.01`), eliminating moire & floating gutter slabs!
    const yLip = yBase + Math.min(0.132, Math.max(0.102, heightAbove + 0.01));
    const yTrough = yLip - 0.024;

    const ptsRow = s > 0
      ? [[o0, yLip, 0.0], [o1, yTrough, 0.35], [o2, yTrough, 0.65], [o3, yLip, 1.0]]
      : [[o3, yLip, 0.0], [o2, yTrough, 0.35], [o1, yTrough, 0.65], [o0, yLip, 1.0]];
    const ground=climb||grade;
    const foot=off=>Math.min(yBase,ground(cx+rx*off,cz+rz*off))-.19;
    const left=ptsRow[0][0],right=ptsRow[3][0];
    ptsRow.unshift([left,foot(left),-.28]);
    ptsRow.push([right,foot(right),1.28]);
    const uDist = gDist * 0.5;
    for (const [off, py, ux] of ptsRow) {
      gPos.push(cx + rx * off, py, cz + rz * off);
      gUvs.push(ux, uDist);
    }
    if (i < dense.length - 1 && drained(i) && drained(i + 1)) {
      const a0 = i * gProf;
      const b0 = (i + 1) * gProf;
      for (let k = 0; k < gProf - 1; k++) {
        const p0 = a0 + k, p1 = a0 + k + 1, p2 = b0 + k, p3 = b0 + k + 1;
        // ptsRow always advances along the same transverse vector.
        // Its cross product with the road tangent faces the sky.
        gIdx.push(p0,p1,p2,p1,p3,p2);
      }
    }
  }
  // Close both ends of every run.
  for(let i=0;i<dense.length;i++){
    if(!drained(i))continue;
    const from=i>0&&drained(i-1),on=i<dense.length-1&&drained(i+1),row=i*gProf;
    if(from===on)continue;
    for(let j=1;j<gProf-1;j++)on?gIdx.push(row,row+j+1,row+j):gIdx.push(row,row+j,row+j+1);
  }
  if(!gIdx.length)return curbNonIdx;
  const gutterGeo = new THREE.BufferGeometry();
  gutterGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
  gutterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(gUvs, 2));
  gutterGeo.setIndex(gIdx);
  gutterGeo.computeVertexNormals();
  const result=mergeGeometries([curbNonIdx, gutterGeo.toNonIndexed()], false);
  result.userData.gutterStart=curbNonIdx.attributes.position.count;
  return result;
}

// Distance to the modelled wheels across this road section, in metres.
function wheelContact(dust) {
  const offset = attribute('cartOffset', 'float');
  const d = abs(abs(offset.add(dust.sub(.5).mul(.19))).sub(HALF_TRACK));
  // The flank carries loose grit, while the core is a narrower rubbed band.
  const band = float(1).sub(smoothstep(.046,.255,d));
  return {
    rut: band.mul(dust.mul(.46).add(.49)),
    polish: float(1).sub(smoothstep(.018,.092,d)),
  };
}

// Road and apron vertices are authored in the same city coordinates.
// Compaction follows the ribbon while grit runs across its boundaries.
// Keep only the fixed depth allowance at shared edges. A slope bias
// pulls an almost edge-on ribbon metres in front of its actual surface
// (the Sacred Way used to shine through the Eridanos court wall).
function createStreetMaterial({rockCut=false,workshop=false}={}) {
  const mat=new THREE.MeshStandardNodeMaterial({
    roughness:.91, polygonOffset:true, polygonOffsetFactor:0, polygonOffsetUnits:-2,
  });
  mat.name='athens-road-packed-earth';
  declareFinish(mat,{kind:'street',variant:'track'});
  const p=positionGeometry.xz;
  const soil=getNodePbrSet('stony_dirt_path'), fines=getNodePbrSet('gravel_floor');
  const cloud=(scale,h)=>mx_noise_float(vec3(p.mul(scale),h)).mul(.65);
  const wash=cloud(.15,1.2), drift=cloud(.62,7.3), dust=cloud(2.5,11.4);
  const gritUV=vec2(p.x.mul(.321).sub(p.y.mul(.143)),p.x.mul(.143).add(p.y.mul(.321)))
    .add(vec2(drift,wash).mul(.047));
  const mask=texture(soil.armMap,gritUV);
  const cavity=mask.r.oneMinus();
  const chipped=clamp(texture(soil.map,gritUV).g.div(.046).sub(1),-.74,2);
  const pebble=smoothstep(.36,1.44,chipped);
  const edge=abs(uv().x.sub(.5).mul(2).add(drift.mul(.27)).add(dust.mul(.061)));
  const path=smoothstep(.14,.82,edge).oneMinus().mul(wash.mul(.32).add(.71).add(dust.mul(.18)));
  const margin=smoothstep(.48,.92,edge);
  const {rut,polish}=wheelContact(drift.add(.5));
  const wear=clamp(path.mul(.78).add(rut.mul(.58)).add(polish.mul(.33)),0,1);
  const loose=clamp(margin.mul(.31).add(.42).add(dust.mul(.42)).sub(wear.mul(.32)),.12,.92);
  const sand=clamp(texture(fines.map,p.mul(.58)).g.div(.25).sub(1),-.68,1.15);
  const clay=mix(vec3(.31,.204,.125),vec3(.462,.344,.235),wash.add(.5))
    .mul(drift.mul(.15).add(1).add(dust.mul(.067)).add(sand.mul(.38).mul(wear.mul(.52).oneMinus())))
    .mul(chipped.mul(.35).sub(cavity.mul(.29)).mul(loose).add(1).sub(path.mul(.115)).sub(rut.mul(.165)));
  const wet=clamp(WEATHER_UNIFORMS.wetness.mul(path.mul(.25).add(.72).add(rut.mul(.46))
    .add(cavity.mul(.31)).sub(dust.mul(.42))),0,1);
  const relief=sand.mul(.44).add(loose.mul(chipped.mul(.66).sub(cavity.mul(.81)))).mul(.0021)
    .add(dust.mul(.004)).sub(rut.mul(.0045)).sub(polish.mul(.0017));
  mat.normalNode=surfaceRelief(relief,1,.33);
  mat.colorNode=mix(clay,vec3(.48,.409,.321),pebble.mul(loose).mul(.62)).mul(wet.mul(.39).oneMinus());
  const dry=mask.g.sub(.68).mul(.10).add(.934).sub(wear.mul(.112)).sub(polish.mul(.059));
  mat.roughnessNode=mix(dry,float(.51).sub(rut.mul(.24)),wet);
  if(workshop){
    // The pale levelling course shows through in islands. Water darkens
    // the powder, and compacted grit catches less relief in the tracks.
    const fines=attribute('marbleFines','float');
    const patch=smoothstep(.11,.73,fines.add(drift.mul(.23)).add(dust.mul(.22)))
      .mul(smoothstep(.005,.18,fines));
    const dusting=vec3(.56,.498,.403).mul(sand.mul(.18).add(dust.mul(.11)).add(1)
      .add(pebble.mul(.29)).sub(cavity.mul(.26)).sub(rut.mul(.18)));
    mat.colorNode=mix(mat.colorNode,dusting.mul(wet.mul(.43).oneMinus()),patch);
    mat.roughnessNode=mix(mat.roughnessNode,float(.88).sub(wear.mul(.16)).sub(wet.mul(.38)),patch);
    mat.normalNode=surfaceRelief(relief.mul(patch.mul(wear).mul(.32).oneMinus())
      .add(pebble.mul(patch).mul(.0016)),1,.33);
  }
  if(rockCut){
    // Exposed shoulders bleach. Fines and water remain in the hollow.
    const bed=attribute('bedrock','vec2');
    const groove=bed.y;
    const rock=smoothstep(.33,.91,bed.x.add(drift.mul(.39)).add(dust.mul(.21))
      .add(sand.mul(.17)).sub(groove.mul(.17))).mul(smoothstep(.015,.28,bed.x));
    const tone=vec3(.423,.337,.246).mul(wash.mul(.26).add(dust.mul(.16))
      .add(sand.mul(.28)).add(chipped.mul(.08)).sub(cavity.mul(.09)).add(1));
    mat.colorNode=mix(mat.colorNode,tone.mul(wet.mul(groove.mul(.14).add(.32)).oneMinus()),rock);
    mat.roughnessNode=mix(mat.roughnessNode,float(.84).sub(groove.mul(.18)).sub(wet.mul(.31)),rock);
    mat.normalNode=surfaceRelief(relief.mul(rock.mul(.38).oneMinus()),1,.33);
  }
  return mat;
}

function createRoadMaterial(style) {
  const isCeremonial = style === 'ceremonial';
  const isArterial = style === 'arterial';
  const cobble3Pbr = getNodePbrSet('cobblestone_floor_03');
  const cobble4Pbr = getNodePbrSet('cobblestone_floor_04');
  const dustPbr = getNodePbrSet('aerial_ground_rock');

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: isCeremonial ? 0.56 : 0.72,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -2,
  });
  mat.name = `athens-road-${style}-pbr`;
  declareFinish(mat, { kind: 'road' });

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const u = uv().x; // 0..1 across road width

  // Ultra-lean 3-noise multi-scale organic clouds (15m–65m) to kill all periodic tiling with ZERO polygon seams
  const nBroad = mx_noise_float(vec3(wp.x.mul(0.022), float(0.7), wp.z.mul(0.022))).mul(0.5).add(0.5);
  const nMacro = mx_noise_float(vec3(wp.x.mul(0.085), float(1.4), wp.z.mul(0.085))).mul(0.5).add(0.5);
  const nMid = mx_noise_float(vec3(wp.x.mul(0.34), float(2.3), wp.z.mul(0.34))).mul(0.5).add(0.5);

  // Organic domain warp so photographic stone courses break up completely (ZERO orthogonal cadence!)
  const stoneWarp = vec2(
    nMid.sub(0.5).mul(0.44).add(nBroad.sub(0.5).mul(0.24)),
    nMacro.sub(0.5).mul(0.44).sub(nBroad.sub(0.5).mul(0.24)),
  );
  const xzA = vec2(wp.x, wp.z).add(stoneWarp);
  // 53-degree rotated secondary UV so cobble3 & cobble4 never align into orthogonal courses
  const xzB = vec2(
    xzA.x.mul(0.6018).sub(xzA.y.mul(0.7986)),
    xzA.x.mul(0.7986).add(xzA.y.mul(0.6018)),
  ).add(vec2(17.3, 31.8));

  // Real-scale 4K photographic cobblestone/flagstone paving with TRUE per-tile Hex-Stochastic anti-tiling (`patchScale ~ 1.05` -> ZERO repeating dark blobs!)
  const cobbleScaleA = isCeremonial ? 0.30 : isArterial ? 0.36 : 0.40;
  const cobbleScaleB = isCeremonial ? 0.38 : isArterial ? 0.44 : 0.48;
  const cobble3 = sampleStochasticPbr(cobble3Pbr, xzA.mul(cobbleScaleA), {
    rotate: true,
    // Parallax takes a UV offset. Keep the relief near two centimetres
    // regardless of the road's texture scale.
    pomHeight: .021 * cobbleScaleA,
    wheelMarks: false,
    normalStrength: isCeremonial ? 1.15 : 1.18,
    sharpness: 5.5,
    patchScale: 1.06,
    dualScale: false,
  });
  const cobble4 = sampleStochasticPbr(cobble4Pbr, xzB.mul(cobbleScaleB), {
    rotate: true,
    // The smaller infill stones read with normal relief alone.
    pomHeight: 0,
    normalStrength: isCeremonial ? 1.04 : 1.09,
    sharpness: 5.5,
    patchScale: 1.02,
    dualScale: false,
  });
  // Prefer intact stone crowns across a narrow repair boundary. A broad
  // opacity dissolve superimposes two incompatible sets of mortar joints.
  const bed=nBroad.mul(.31).add(nMacro.mul(.44)).add(nMid.mul(.25));
  const cobbleMix=smoothstep(.474,.545,bed.add(cobble4.ao.sub(cobble3.ao).mul(.107)));

  const cobbleDiff = mix(cobble3.diff, cobble4.diff, cobbleMix);
  const cobbleAo = mix(cobble3.ao, cobble4.ao, cobbleMix);
  const cobbleRough = mix(cobble3.rough, cobble4.rough, cobbleMix);
  // Undo the second bed's 53-degree projection before combining normals.
  const b=cobble4.normalXY;
  const secondary=vec3(b.x.mul(.6018).add(b.y.mul(.7986)),0,b.y.mul(.6018).sub(b.x.mul(.7986)));
  const cobbleNormalDelta = mix(cobble3.normalDelta, secondary, cobbleMix);

  const dust = sampleStochasticPbr(dustPbr, vec2(wp.x, wp.z).mul(0.26), {
    rotate: true,
    normalStrength: 0.72,
    sharpness: 5.5,
    patchScale: 0.96,
    dualScale: false,
    pomHeight: 0.0,
  });

  // Natural cooler Attic limestone-buff variation (breaks up uniform yellow-tan tone!)
  const slabTint = mix(
    vec3(0.84, 0.88, 0.94),
    vec3(1.06, 1.03, 0.96),
    smoothstep(0.16, 0.84, nMacro.mul(0.50).add(nMid.mul(0.50))),
  );
  const macroTone = float(0.84).add(nBroad.mul(0.28));

  // Pure photographic mortar seams & raised stone crowns derived ONLY from real 4K AO + crevice luminance
  const cobbleLuma = cobbleDiff.r.mul(0.30).add(cobbleDiff.g.mul(0.58)).add(cobbleDiff.b.mul(0.12));
  const aoCrevice = float(1.0).sub(smoothstep(0.28, 0.64, cobbleAo));
  const lumaCrevice = float(1.0).sub(smoothstep(0.08, 0.20, cobbleLuma));
  const packedSandMask = clamp(
    aoCrevice.mul(0.68).add(lumaCrevice.mul(0.22)).mul(float(0.82).add(nMid.mul(0.24))),
    0.0,
    0.82,
  );
  // Worn polished stone crown mask: clean high-AO photographic stone tops catching raking golden glint!
  const stoneCrown = smoothstep(0.42, 0.78, cobbleAo)
    .mul(float(1.0).sub(packedSandMask.mul(0.85)));

  const {rut:wheelRut,polish:rutPolish}=wheelContact(nMid);

  // Feathered organic dirt/gravel transition along road edges (tighter so arterial/lane cobbles stay crisp & readable!)
  const edgeDist = u.min(float(1.0).sub(u));
  const edgeJitter=nMid.sub(.5).mul(.10).add(nMacro.sub(.5).mul(.065))
    .add(dust.diff.g.sub(.145).mul(.115));
  const shoulderFeather = float(1.0).sub(smoothstep(float(0.0), float(isCeremonial ? 0.09 : isArterial ? 0.13 : 0.15), edgeDist.add(edgeJitter)));

  // Subtle warm ochre sand drifts & worn earth patches breaking up long paved stretches (NEVER flat bare beige!)
  const dustBase = isCeremonial ? float(0.14) : isArterial ? float(0.20) : float(0.28);
  const dustPatch = clamp(
    smoothstep(0.42, 0.84, nBroad.mul(0.54).add(nMid.mul(0.46))).mul(dustBase)
      .add(shoulderFeather.mul(isCeremonial ? 0.34 : isArterial ? 0.44 : 0.50))
      .add(wheelRut.mul(isCeremonial ? 0.08 : 0.14)),
    0.0,
    0.72,
  );

  // Calibrated weathered Attic limestone crown color (warm sunlit ivory-buff limestone slabs & cobbles)
  const cobbleTint = isCeremonial
    ? vec3(1.16, 1.11, 1.02)
    : isArterial
      ? vec3(1.10, 1.05, 0.96)
      : vec3(1.04, 0.98, 0.89);
  const creviceDarkCol = color(0x7c6d58);
  const packedSandCol = mix(
    mix(color(0xa28862), dust.diff.mul(vec3(1.12, 1.00, 0.82)), float(0.55)),
    creviceDarkCol,
    clamp(aoCrevice.mul(0.68), 0.0, 0.75),
  ).mul(float(0.78).add(nMid.mul(0.28)));
  const shoulderEarthCol = mix(color(0x988264), dust.diff.mul(vec3(1.10, 1.00, 0.84)), float(0.62))
    .mul(float(0.76).add(dust.ao.mul(0.28)));

  const jointAO = pow(clamp(cobbleAo, 0.08, 1.0), float(isCeremonial ? 1.55 : 1.42));
  let stoneCol = cobbleDiff.mul(cobbleTint).mul(slabTint).mul(macroTone)
    .mul(float(0.50).add(jointAO.mul(0.58)));

  // Keep a lighter swept margin. Drawing another rectangular grid over
  // the stone photograph split intact cobbles and produced radial bands
  // at curved junctions, especially at the opening on Tripods.
  const margin=smoothstep(.045,.094,edgeDist).mul(float(1).sub(smoothstep(.12,.195,edgeDist)));
  stoneCol=stoneCol.mul(mix(vec3(1),vec3(1.096,1.068,1.023),margin.mul(stoneCrown)));

  // Crisp sunlit highlight on raised worn stone crowns
  stoneCol = mix(stoneCol, stoneCol.mul(vec3(1.14, 1.10, 1.03)), stoneCrown.mul(0.42));

  // Pack warm dusty-ochre sand into natural photographic stone mortar seams
  let col = mix(stoneCol, packedSandCol, packedSandMask.mul(isCeremonial ? 0.62 : 0.72));
  // Blend organic dusty drifts & feathered gravel shoulders into surrounding Attic earth
  col = mix(col, shoulderEarthCol, dustPatch);

  // Soft cart-wheel rut tonal wear + dished central drainage rut darkening & dusty kerbside gutter grime
  const centerDish = exp(u.sub(0.5).div(0.11).mul(u.sub(0.5).div(0.11)).negate());
  const kerbGutter = smoothstep(0.04, 0.12, edgeDist).mul(float(1.0).sub(smoothstep(0.12, 0.21, edgeDist)));
  col = mix(col, col.mul(vec3(0.80, 0.76, 0.69)), clamp(wheelRut.mul(0.32).add(centerDish.mul(0.24)).add(kerbGutter.mul(0.26)), 0.0, 0.56));
  col = mix(col, col.mul(vec3(1.12, 1.08, 1.01)), rutPolish.mul(stoneCrown).mul(0.30));

  // Lived-in ancient street dung / damp earth / dusty hoof-traffic patches breaking up uniform cobbles
  const grimePatch = smoothstep(0.68, 0.88, nMid.mul(0.58).add(nMacro.mul(0.42)))
    .mul(float(1.0).sub(shoulderFeather.mul(0.5)))
    .mul(0.46);
  const grimeCol = mix(color(0x5a4732), color(0x766146), nBroad);
  col = mix(col, grimeCol, grimePatch);

  // Mediterranean olive-moss & dry street weeds peeking visibly from cobble joints & kerbside gutters
  const kerbMossMask = clamp(shoulderFeather.add(kerbGutter.mul(0.75)), 0.0, 1.0)
    .mul(smoothstep(0.36, 0.78, nMid.mul(0.55).add(nMacro.mul(0.45))))
    .mul(float(1.0).sub(wheelRut))
    .mul(isCeremonial ? 0.56 : 0.64);
  const jointMoss = packedSandMask
    .mul(smoothstep(0.50, 0.80, nMacro.mul(0.58).add(nMid.mul(0.42))))
    .mul(float(1.0).sub(wheelRut.mul(0.82)))
    .mul(0.48);
  const roadMossCol = mix(color(0x3f5425), color(0x636c33), nMid);
  col = mix(col, roadMossCol, clamp(kerbMossMask.add(jointMoss), 0.0, 0.68));

  // Classical Agora (406 BCE) beaten-earth & crushed-gravel transition:
  // Historically the Panathenaic Way through the open Agora square (x=-412..-258, z=-532..-304) was
  // compacted earth & gravel with worn cart-ruts and only sparse half-buried limestone flagstones!
  const agX = smoothstep(float(-416.0), float(-400.0), wp.x).mul(float(1.0).sub(smoothstep(float(-268.0), float(-250.0), wp.x)));
  const agZ = smoothstep(float(-536.0), float(-518.0), wp.z).mul(float(1.0).sub(smoothstep(float(-316.0), float(-298.0), wp.z)));
  const agoraEarthMask = clamp(agX.mul(agZ), 0.0, 1.0);
  const agoraPebbleBreak = smoothstep(0.56, 0.84, nMid.mul(0.55).add(nMacro.mul(0.45)));
  const agoraEarthBlend = agoraEarthMask.mul(mix(float(0.84), float(0.46), agoraPebbleBreak.mul(stoneCrown)));
  const agoraDustBase = mix(
    mix(color(0x9a8465), color(0xb49d7d), nBroad),
    dust.diff.mul(vec3(1.16, 1.04, 0.86)),
    float(0.58),
  ).mul(float(0.80).add(dust.ao.mul(0.28)));
  const agoraRutDark = mix(agoraDustBase, agoraDustBase.mul(vec3(0.76, 0.72, 0.65)), clamp(wheelRut.mul(0.55).add(grimePatch.mul(0.65)), 0.0, 0.65));
  col = mix(col, agoraRutDark, agoraEarthBlend);

  // Pure photographic 4K cobble normal relief (ZERO Worley bevel artifacts!)
  const combinedDelta = mix(cobbleNormalDelta, dust.normalDelta, clamp(dustPatch.add(agoraEarthBlend.mul(0.85)), 0.0, 1.0))
    .mul(float(1.0).sub(wheelRut.mul(0.16)));
  const nPertW = perturbWorldNormal(nW, combinedDelta, isCeremonial ? 1.55 : 1.32);

  // Physically realistic dry sun-baked Attic limestone cobble roughness ([0.76, 0.96] — ZERO blinding wet-plastic white glare!)
  const crownRough = mix(float(0.84), float(0.75), clamp(stoneCrown.mul(0.85).add(rutPolish.mul(0.35)), 0.0, 1.0));
  const basePbrRough = mix(cobbleRough.mul(0.35).add(0.58), crownRough, stoneCrown.mul(isCeremonial ? 0.85 : 0.72));
  const jointRough = mix(basePbrRough, float(0.94), packedSandMask.mul(0.92));
  const finalRough = clamp(
    mix(jointRough, dust.rough.mul(0.18).add(0.80), clamp(dustPatch.add(agoraEarthBlend.mul(0.9)), 0.0, 1.0)),
    0.75,
    0.97,
  );

  // Dynamic Mediterranean Rain wet-cobblestone darkening, rain puddles & specular sky sheen (bit-exact no-op when wetness === 0!)
  const wetR = WEATHER_UNIFORMS.wetness;
  const rPuddleN = mx_noise_float(vec3(wp.x.mul(0.24), float(1.7), wp.z.mul(0.24))).mul(0.55)
    .add(mx_noise_float(vec3(wp.x.mul(0.72), float(4.3), wp.z.mul(0.72))).mul(0.45))
    .mul(0.5).add(0.5);
  const rPuddle = smoothstep(float(0.46), float(0.74), rPuddleN).mul(WEATHER_UNIFORMS.puddleLevel);
  const rViewDir = normalize(cameraPosition.sub(wp));
  const rFresnel = pow(clamp(float(1.0).sub(clamp(dot(nPertW, rViewDir), 0.0, 1.0)), 0.0, 1.0), float(4.0));
  const rDropT = fract(time.mul(2.1).add(rPuddleN.mul(6.0)));
  const rRipple = sin(rDropT.mul(18.0).sub(vec2(fract(wp.x.mul(0.85)).sub(0.5), fract(wp.z.mul(0.85)).sub(0.5)).length().mul(26.0)))
    .mul(float(1.0).sub(rDropT)).mul(rPuddle).mul(WEATHER_UNIFORMS.rainIntensity);
  const wetCol = mix(col, col.mul(vec3(0.46, 0.48, 0.52)), wetR.mul(0.85));
  const wetFinalRough = mix(mix(finalRough, float(0.22), wetR), float(0.045), rPuddle);
  const wetEmissive = mix(SKY_UNIFORMS.horizonColor, SKY_UNIFORMS.midSkyColor, float(0.40))
    .mul(rFresnel.mul(rPuddle.mul(0.95).add(wetR.mul(0.26))).add(clamp(rRipple, 0.0, 1.0).mul(0.14)))
    .mul(SKY_UNIFORMS.dayFactor.mul(0.75).add(0.25));

  mat.colorNode = wetCol;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = wetFinalRough;
  mat.emissiveNode = wetEmissive;
  mat.aoNode = clamp(
    mix(mix(float(0.50), float(1.0), jointAO), float(0.82).add(dust.ao.mul(0.18)), agoraEarthBlend),
    0.34,
    1.0,
  );
  return mat;
}

/**
 * Authentic 406 BCE Classical Attic compacted beaten-earth, crushed gravel & worn footpath material
 * for the open Classical Agora plaza & Kerameikos rutted cemetery/kiln tracks (ZERO uniform cobble carpet!).
 */
function createBeatenEarthPlazaMaterial(withCart=false) {
  const dustPbr = getNodePbrSet('stony_dirt_path');
  // Pure crushed limestone gravel (`gravel_floor`, ZERO `cobblestone_floor_04` cells -> kills P0-2 cobble-scales on S09 Peripatos embankment!)
  const gravelPbr = getNodePbrSet('gravel_floor');

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.93,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -2,
  });
  mat.name = 'athens-beaten-earth-gravel-plaza';
  declareFinish(mat,{kind:'street',variant:'gravel'});

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const u = uv().x;
  const viewDir = normalize(cameraPosition.sub(wp));

  const nBroad = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(0.055), float(1.1), wp.z.mul(0.055))));
  const nMacro = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(0.18), float(2.7), wp.z.mul(0.18))));
  const nFine = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(0.62), float(4.3), wp.z.mul(0.62))));
  const nMicro = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(2.85), float(6.9), wp.z.mul(2.85))));
  const nGrit = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(7.4), float(9.3), wp.z.mul(7.4))));

  // World-space slope-projected isotropic sampling (ZERO UV comb lines & ZERO polygonal cobble-cell scales on tilted S09 embankments!)
  const earth = sampleAntiTilePlanarPbr(dustPbr, wp, nW, 0.34, 0.88, { rotate: true, patchScale: 0.96, sharpness: 5.5 });
  const gravel = sampleAntiTilePlanarPbr(gravelPbr, wp, nW, 0.54, 0.78, { rotate: true, patchScale: 0.96, sharpness: 5.5 });

  // 1. Warm sun-baked Attic hardpan clay-earth with broad organic soil & dry-grass patch heterogeneity
  const warmEarth = mix(color(0x8e7658), color(0xb79f7d), nBroad);
  let col = mix(warmEarth, earth.diff.mul(vec3(1.16, 1.05, 0.88)), float(0.62))
    .mul(float(0.78).add(earth.ao.mul(0.28)));

  // 2. Scattered crushed limestone gravel & scree flecks (22-38% texture breakup, ZERO cobble cells!)
  const gravelMask = smoothstep(0.42, 0.78, nMacro.mul(0.55).add(nFine.mul(0.45))).mul(0.54);
  const gravelCol = gravel.diff.mul(vec3(1.06, 1.00, 0.90)).mul(float(0.76).add(gravel.ao.mul(0.28)));
  const rut=withCart?wheelContact(nFine).rut:float(0);
  const loose=gravelMask.mul(float(1).sub(rut.mul(.72)));
  col=mix(col,gravelCol,loose);

  // World-space trodden footpaths weaving organically across plazas & hillside terraces
  const pathWarp1 = mx_noise_float(vec3(wp.x.mul(0.09), float(1.7), wp.z.mul(0.09))).mul(2.1);
  const pathWarp2 = mx_noise_float(vec3(wp.x.mul(0.11), float(5.3), wp.z.mul(0.11))).mul(1.8);
  const dLaneA = abs(wp.z.add(float(471.5)).add(pathWarp1));
  const laneA = exp(dLaneA.div(2.45).mul(dLaneA.div(2.45)).negate());
  const dLaneB = abs(wp.z.add(float(485.5)).add(pathWarp2));
  const laneB = exp(dLaneB.div(2.35).mul(dLaneB.div(2.35)).negate());
  const dLaneC = abs(wp.x.add(float(379.5)).add(pathWarp1.mul(0.65)));
  const laneC = exp(dLaneC.div(3.1).mul(dLaneC.div(3.1)).negate());
  const troddenPaths = clamp(laneA.add(laneB).add(laneC.mul(0.85)), 0.0, 1.0)
    .mul(float(0.65).add(nFine.mul(0.35)));
  const viewGrazingE = smoothstep(float(0.08), float(0.34), abs(dot(nW, viewDir)));
  earth.normalDelta = earth.normalDelta.mul(viewGrazingE);
  gravel.normalDelta = gravel.normalDelta.mul(viewGrazingE);

  const stainPatch = smoothstep(0.58, 0.86, nFine.mul(0.50).add(nMacro.mul(0.50))).mul(0.46);
  const darkEarthCol = color(0x5b4732);
  col = mix(col, darkEarthCol, clamp(rut.mul(0.30).add(troddenPaths.mul(0.38)).add(stainPatch.mul(0.55)), 0.0, 0.56));

  // 4. Stall-base dust/grime pooling & damp earth splash rings around V4 market stalls, wellhead & fountain!
  const radialSpot = (sx, sz, rad) => {
    const dx = wp.x.sub(float(sx));
    const dz = wp.z.sub(float(sz));
    const d2 = dx.mul(dx).add(dz.mul(dz));
    return exp(d2.div(float(rad * rad)).negate());
  };
  const stallPool = clamp(
    radialSpot(-366.2, -477.2, 3.8)   // V4 foreground flower stall
      .add(radialSpot(-366.5, -464.0, 4.0)) // V4 left pottery stall
      .add(radialSpot(-374.5, -458.0, 3.8)) // V4 left textile stall
      .add(radialSpot(-364.5, -498.5, 3.8)) // V4 right produce stall
      .add(radialSpot(-375.0, -501.5, 3.6)), // V4 right scribe stall
    0.0,
    1.0,
  );
  const wellDamp = clamp(
    radialSpot(-367.5, -482.5, 2.8)         // V4 public stone wellhead splash earth
      .add(radialSpot(-358.2, -489.0, 3.6)), // V4 Krene fountain stone runoff
    0.0,
    1.0,
  );
  // Loose pale swept dust rim around stalls + darker compacted soil directly underneath stalls & wet wellhead
  const stallDustRim = smoothstep(0.18, 0.55, stallPool).mul(float(1.0).sub(smoothstep(0.55, 0.92, stallPool)));
  col = mix(col, color(0xbca786), stallDustRim.mul(0.28).mul(float(0.6).add(nFine.mul(0.4))));
  col = mix(col, color(0x54422f), smoothstep(0.45, 0.92, stallPool).mul(0.38));
  col = mix(col, color(0x4a3b2b), wellDamp.mul(0.48));

  // 5. High-frequency market floor micro-detail in BOTH albedo & normal:
  //    scattered golden packing straw flecks, dusty olive leaf litter, muted terracotta sherd chips & limestone grit!
  const strawSignal = mx_noise_float(vec3(wp.x.mul(5.8).add(wp.z.mul(2.1)), float(11.3), wp.z.mul(5.8).sub(wp.x.mul(2.1)))).mul(0.5).add(0.5);
  const strawMask = smoothstep(0.76, 0.90, strawSignal.mul(0.65).add(nMicro.mul(0.35)))
    .mul(float(0.32).add(stallPool.mul(0.68)));
  const sherdSignal = mx_noise_float(vec3(wp.x.mul(6.4), float(17.1), wp.z.mul(6.4))).mul(0.5).add(0.5);
  const sherdMask = smoothstep(0.83, 0.94, sherdSignal.mul(0.70).add(nGrit.mul(0.30)))
    .mul(float(0.28).add(stallPool.mul(0.72)));
  const leafSignal = mx_noise_float(vec3(wp.x.mul(4.3), float(23.7), wp.z.mul(4.3))).mul(0.5).add(0.5);
  const leafMask = smoothstep(0.78, 0.91, leafSignal.mul(0.62).add(nFine.mul(0.38))).mul(0.46);

  col = mix(col, color(0xc9b072), strawMask.mul(0.75));   // dry golden packing straw/chaff flecks
  col = mix(col, color(0x9e5939), sherdMask.mul(0.80));   // broken terracotta sherd chips
  col = mix(col, color(0x5a5f34), leafMask.mul(0.65));    // dry olive/plane-tree fallen leaf litter

  // Rich multi-tone world-space ground variation: warm iron-rich terra-rossa clay pockets + wild Mediterranean herb/moss patches!
  const terraWash = smoothstep(0.48, 0.84, nBroad.mul(0.55).add(float(1.0).sub(nMacro).mul(0.45))).mul(0.34);
  col = mix(col, color(0x945b3a), terraWash);
  const edgeWeeds = smoothstep(0.50, 0.84, nMacro.mul(0.55).add(nFine.mul(0.45)))
    .mul(smoothstep(0.44, 0.80, nBroad)).mul(0.48);
  col = mix(col, color(0x4c642a), edgeWeeds);

  // Micro-relief normal perturbation combining PBR dirt + gravel + straw/sherd/pebble grit!
  const gritDx = sin(wp.x.mul(16.5).add(nMicro.mul(6.0))).mul(0.14)
    .add(strawMask.mul(0.24)).add(sherdMask.mul(0.30));
  const gritDz = cos(wp.z.mul(16.5).sub(nGrit.mul(6.0))).mul(0.14)
    .sub(leafMask.mul(0.18)).add(sherdMask.mul(0.22));
  const combinedDelta = mix(earth.normalDelta, gravel.normalDelta, loose).mul(float(1).sub(rut.mul(.28)))
    .add(vec3(gritDx, float(0.0), gritDz));
  const nPertW = perturbWorldNormal(nW, combinedDelta, 1.38);

  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  // Compaction & damp wellhead splash lower roughness locally; loose dust stays chalk-matte!
  const baseRough = clamp(earth.rough.mul(0.24).add(0.76).sub(troddenPaths.mul(0.07)).sub(rut.mul(.11)).sub(wellDamp.mul(0.24)), 0.62, 0.97);
  mat.roughnessNode = baseRough;
  mat.aoNode = clamp(float(0.74).add(earth.ao.mul(0.26)).sub(stallPool.mul(0.12)), 0.52, 1.0);
  return mat;
}

/**
 * Photographic 2K Poly Haven PBR Weathered Limestone Edge Kerb, Gutter & Stair Material
 * (`old_stone_wall_02` + `marble_cliff_01` triplanar blend with dressed kerb-block joints).
 */
function createWeatheredKerbMaterial() {
  const stonePbr = getNodePbrSet('old_stone_wall_02');
  const marblePbr = getNodePbrSet('marble_01');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -3,
  });
  mat.name = 'athens-road-kerb-pbr';
  declareFinish(mat,{kind:'paving'});

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const vAlong = uv().y; // 0.5 * meters along curb

  // Authentic coursed Attic limestone ashlar retaining wall & curb masonry (kills poured-concrete look in S09 & streaks in S12!)
  const stone = sampleAntiTilePlanarPbr(stonePbr, wp, nW, 0.48, 1.12, { rotate: false, patchScale: 0.94 });
  const marb = sampleAntiTilePlanarPbr(marblePbr, wp, nW, 0.36, 0.86, { rotate: false, patchScale: 0.94 });
  const nMacro = mx_fractal_noise_float(wp.mul(0.11), 2, 2.0, 0.5).mul(0.5).add(0.5);
  const nChisel = mx_noise_float(wp.mul(4.2)).mul(0.5).add(0.5);

  // Crisp staggered isodomic ashlar blocks (0.52m height x 1.15m length) with recessed mortar shadows & per-block quarry tone!
  const courseY = fract(wp.y.div(0.52));
  const rowI = floor(wp.y.div(0.52));
  const stagger = fract(rowI.mul(0.5)).mul(0.5);
  const blockFrac = fract(vAlong.mul(1.74).add(stagger));
  const blockJoint = smoothstep(0.0, 0.044, blockFrac).mul(smoothstep(0.0, 0.044, float(1.0).sub(blockFrac)));
  const courseJoint = smoothstep(0.0, 0.052, courseY).mul(smoothstep(0.0, 0.052, float(1.0).sub(courseY)));
  const isVertKerb = float(1.0).sub(smoothstep(0.45, 0.78, abs(nW.y)));
  const masonryJoint = mix(blockJoint, blockJoint.min(courseJoint), isVertKerb);
  const blockIdxX = floor(vAlong.mul(1.74).add(stagger));
  const blockRand = mx_noise_float(vec3(blockIdxX.mul(2.3), rowI.mul(3.7), float(3.7))).mul(0.5).add(0.5);
  const blockTone = mix(vec3(0.87, 0.85, 0.81), vec3(1.12, 1.09, 1.02), blockRand);

  const marbNorm = clamp(marb.diff.div(vec3(0.475, 0.341, 0.212)), 0.74, 1.22);
  const stoneLuma = stone.diff.r.mul(0.30).add(stone.diff.g.mul(0.58)).add(stone.diff.b.mul(0.12));
  const stoneNorm = clamp(vec3(stoneLuma).div(vec3(0.21)), 0.72, 1.24);
  const combinedNorm = mix(marbNorm, stoneNorm, float(0.46).add(nMacro.mul(0.18)));
  let col = color(0xc9bda5)
    .mul(combinedNorm)
    .mul(blockTone)
    .mul(float(0.94).add(nChisel.mul(0.12)))
    .mul(float(0.68).add(masonryJoint.mul(0.32)));
  const ao = pow(clamp(mix(marb.ao, stone.ao, 0.45), 0.34, 1.0), float(1.10));
  col = col.mul(float(0.80).add(ao.mul(0.22)));

  const nPertW = perturbWorldNormal(nW, mix(marb.normalDelta, stone.normalDelta, 0.48), 1.05);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(marb.rough, stone.rough, 0.35).add(0.10), 0.72, 0.96);
  return mat;
}

/**
 * Photographic 4K Poly Haven PBR Mossy Damp Limestone Stream-Bank Material
 * (`mossy_stone_wall` + `old_stone_wall_02`) for the Eridanos, Ilissos & Agora Great Drain embankments.
 */
function createMossyBankMaterial(joints=null) {
  const mossyPbr = getNodePbrSet('mossy_stone_wall');
  const stonePbr = getNodePbrSet('old_stone_wall_02');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.0,
  });
  mat.name = 'athens-mossy-stream-bank-pbr';
  declareFinish(mat,{kind:'rubble'});
  mat.vertexColors=true;
  if(joints){
    mat.aoMap=mat.bumpMap=joints;
    mat.roughnessMap=wetStoneRoughness();
    mat.bumpScale=.56;
  }

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const vAlong = uv().y;

  // Crisp meter-scale dressed limestone masonry on stream banks & Agora Great Drain walls (kills blurry low-res wall in S12!)
  const mossy = sampleAntiTilePlanarPbr(mossyPbr, wp, nW, 0.58, 1.24, { rotate: false, patchScale: 0.94 });
  const stone = sampleAntiTilePlanarPbr(stonePbr, wp, nW, 0.54, 1.22, { rotate: false, patchScale: 0.94 });
  const vPatch = voronoiPatchNoise(vec2(wp.x, wp.z).mul(0.24), 0.88);
  const nMacro = mx_fractal_noise_float(wp.mul(0.18), 2, 2.0, 0.5).mul(0.5).add(0.5);

  const edgeDamp = float(1).sub(joints?texture(mat.roughnessMap).g:
    smoothstep(.27,.72,attribute('color','vec3').g));
  const mossMask = clamp(smoothstep(0.38, 0.82, vPatch.cellId).mul(0.28).add(edgeDamp.mul(0.62)), 0.0, 0.82);

  // Follow the coping over a change of grade. Loose boulders have
  // spherical UVs and should never receive cut joints.
  const cRow = floor(wp.y.div(0.42));
  const blockJoint = joints?texture(joints).r:float(1);
  const blockTone = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(floor(vAlong.mul(1.85)).mul(2.1), cRow.mul(3.7), float(1.9))));

  // Warm sunlit weathered Attic limestone embankment blocks with crisp mortar joints & restrained riparian waterline moss!
  const rawStone = stone.diff;
  const rawLuma = rawStone.r.mul(0.30).add(rawStone.g.mul(0.59)).add(rawStone.b.mul(0.11));
  const stoneNorm = clamp(mix(vec3(rawLuma), rawStone, float(0.48)).div(vec3(0.24, 0.21, 0.17)), 0.62, 1.30);
  const dryCol = color(0xcabca2).mul(stoneNorm).mul(mix(vec3(0.88, 0.86, 0.82), vec3(1.12, 1.09, 1.02), blockTone));
  const wetMossCol = mix(color(0x9a967a).mul(stoneNorm), mossy.diff.mul(vec3(1.02, 1.08, 0.82)), float(0.48));
  let col = mix(dryCol, wetMossCol, mossMask.mul(0.58))
    .mul(float(0.68).add(blockJoint.mul(0.32)))
    .mul(float(0.90).add(nMacro.mul(0.18)));
  // Restrained olive-moss tucked only along damp lower waterline crevices
  const lushBankMoss = edgeDamp.mul(smoothstep(0.42, 0.80, vPatch.cellHash2)).mul(0.60);
  col = mix(col, mix(color(0x3f5228), color(0x586b34), nMacro), lushBankMoss.mul(0.48));
  // Both cut and loose stone carry the deeper stain in their vertex colour.
  col = mix(col, col.mul(vec3(0.40, 0.42, 0.38)), edgeDamp.mul(.21));

  const ao = pow(clamp(mix(stone.ao, mossy.ao, mossMask.mul(0.45)), 0.26, 1.0), float(1.12));
  col = col.mul(float(0.78).add(ao.mul(0.26)));

  const nPertW = perturbWorldNormal(nW, mix(stone.normalDelta, mossy.normalDelta, mossMask.mul(0.55)), 1.18);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  // Dry upper limestone masonry stays strictly matte (0.80..0.94 -> ZERO sunlit mirror washout in S12!), wet lower strip gleams (0.10)!
  mat.roughnessNode = clamp(
    mix(float(0.84), stone.rough, float(0.45)).sub(edgeDamp.mul(0.74)),
    0.10,
    0.94,
  );
  return mat;
}

/**
 * Feathered Dark Wet River-Pebble & Damp Capillary Bank Apron Material (`W01`, `W02`, `W07`):
 * Sits cleanly beneath and slightly wider than the Eridanos & Ilissos water ribbons so water NEVER clips
 * onto bone-dry beige sand — instead transitioning organically across glistening dark wet river pebbles!
 */
function createWetRiverbankApronMaterial() {
  const dirtPbr = getNodePbrSet('stony_dirt_path');
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.11,
    metalness: 0.02,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mat.name = 'athens-wet-riverbank-apron-tsl';
  declareFinish(mat,{kind:'earth',color:0x68533e,wear:'riverbank'});

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const u = uv().x;
  const edgeDist = u.min(float(1.0).sub(u));
  const noiseEdge = mx_noise_float(vec3(wp.x.mul(0.85), float(1.4), wp.z.mul(0.85))).mul(0.06);
  const wetAlpha = smoothstep(float(0.01), float(0.18).add(noiseEdge), edgeDist);
  const coreWet = smoothstep(float(0.06), float(0.24), edgeDist);

  const dirt = sampleStochasticPbr(dirtPbr, vec2(wp.x, wp.z).mul(0.62), {
    rotate: true,
    normalStrength: 1.45,
    sharpness: 5.0,
    patchScale: 0.30,
  });
  const nMoss = mx_noise_float(vec3(wp.x.mul(1.2), float(3.7), wp.z.mul(1.2))).mul(0.5).add(0.5);
  let wetCol = dirt.diff.mul(vec3(0.42, 0.40, 0.34));
  wetCol = mix(wetCol, color(0x24361b), smoothstep(0.48, 0.82, nMoss).mul(0.38));
  wetCol = mix(wetCol.mul(1.26), wetCol.mul(0.72), coreWet);

  mat.colorNode = wetCol;
  mat.normalNode = transformNormalByViewMatrix(perturbWorldNormal(nW, dirt.normalDelta, 1.25), cameraViewMatrix);
  mat.roughnessNode = clamp(mix(float(0.62), float(0.09), coreWet), 0.09, 0.78);
  mat.opacityNode = clamp(wetAlpha.mul(0.95), 0.0, 0.96);
  return mat;
}

/**
 * Unified Physically-Based WebGPU TSL Optical Water Material for Eridanos, Ilissos & Great Drain:
 * Multi-scale capillary wave normals, parallax-refracted limestone pebble bed + dual-layer Voronoi caustics,
 * Beer-Lambert exponential absorption, live Attic sky+cloud Schlick Fresnel, GGX sun glitter & bank riffle foam.
 */
function createStreamMaterial() {
  return createRiverWaterMaterial();
}

/**
 * Photographic WebGPU TSL Material for Feathered Dusty-Earth & Gravel Road Shoulder Aprons:
 * Overlaps the outer cobblestone edge and feathers organically across the road-to-terrain seam
 * with real PBR `stony_dirt_path` albedo + normal relief, completely eliminating any razor-sharp
 * Quake-2 geometric border between cobblestones and hillside grass! (3 texture bindings <= 10).
 */
function createRoadVergeMaterial() {
  const dirtPbr = getNodePbrSet('stony_dirt_path');
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -4,
  });
  mat.name = 'athens-road-verge-earth-shoulder';
  declareFinish(mat,{kind:'street',variant:'shoulder',wear:'verge'});

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const viewDirV = normalize(cameraPosition.sub(wp));
  const u = uv().x; // 0 = inner cobble overlap, ~0.26 = road edge seam, 1 = outer feathered terrain edge
  const vPatch = voronoiPatchNoise(vec2(wp.x, wp.z).mul(0.55), 0.90);
  const nFine = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(1.85), float(0.4), wp.z.mul(1.85))));
  const nMacro = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(0.28), float(2.1), wp.z.mul(0.28))));
  const nDust = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(0.75), float(5.3), wp.z.mul(0.75))));

  // Isotropic world-space stochastic earth & pebble shoulder with grazing-angle normal attenuation (kills P1-2 parallel horizontal streaking in S07/S05!)
  const dirt = sampleAntiTilePlanarPbr(dirtPbr, wp, nW, 0.44, 0.92, {
    rotate: true,
    sharpness: 5.5,
    patchScale: 0.98,
  });

  // Sun-baked coarse Attic limestone gravel, warm terra-rossa earth pockets, wheel/foot rut variation & olive-green verge weeds!
  const dustyLimestone = color(0xbba888);
  const warmEarth = color(0x7a593d);
  const terraEarth = color(0x8d5536);
  const dryHerb = color(0x456226);
  const pebbleScatter = smoothstep(float(0.50), float(0.82), nFine.mul(0.52).add(vPatch.cellId.mul(0.48)));
  const stoneChip = smoothstep(float(0.64), float(0.88), nFine.mul(0.45).add(vPatch.cellHash2.mul(0.55)));
  const gritPebble = smoothstep(float(0.38), float(0.80), nFine.mul(0.52).add(dirt.ao.mul(0.48)));
  const footRut = float(1.0).sub(smoothstep(float(0.04), float(0.20), abs(u.sub(float(0.52).add(nMacro.sub(0.5).mul(0.24))))));
  let col = mix(warmEarth, dustyLimestone, smoothstep(0.16, 0.84, nMacro.mul(0.50).add(vPatch.cellId.mul(0.50))));
  col = mix(col, dirt.diff.mul(vec3(1.22, 1.11, 0.94)), float(0.76));
  col = mix(col, terraEarth, smoothstep(0.50, 0.84, nDust.mul(0.55).add(vPatch.cellId.mul(0.45))).mul(0.34));
  col = mix(col, col.mul(vec3(1.22, 1.18, 1.10)), gritPebble.mul(0.36));
  col = mix(col, color(0xaa9c84), stoneChip.mul(0.38));
  col = mix(col, color(0x968870), pebbleScatter.mul(0.24));
  col = mix(col, col.mul(vec3(0.76, 0.72, 0.65)), footRut.mul(0.32));
  // Richer wild olive-green verge grass & Mediterranean herbs creeping naturally along outer road shoulders!
  const herbMask = smoothstep(0.30, 0.82, u).mul(smoothstep(0.34, 0.76, vPatch.cellHash2.mul(0.55).add(nDust.mul(0.45))));
  col = mix(col, dryHerb, herbMask.mul(0.62));
  col = col.mul(float(0.64).add(dirt.ao.mul(0.44))).mul(float(0.78).add(nMacro.mul(0.28)).add(nDust.mul(0.12)));

  // Crisp rocky-grit height-modulated cobble edge breakup (kills blurry alpha ghost-fade in S07!)
  const gritEdge = dirt.ao.sub(0.5).mul(0.24).add(nFine.sub(0.5).mul(0.26)).add(nMacro.sub(0.5).mul(0.22));
  const innerFade = smoothstep(float(0.06), float(0.20), u.add(gritEdge));
  const outerFade = float(1.0).sub(smoothstep(float(0.34).add(gritEdge), float(0.92), u));
  const organicBreak = float(0.66).add(smoothstep(0.20, 0.78, vPatch.cellId.mul(0.45).add(nDust.mul(0.55))).mul(0.34));
  const alpha = clamp(innerFade.mul(outerFade).mul(organicBreak).mul(0.94), 0.0, 0.94);

  const viewGrazingV = smoothstep(float(0.08), float(0.34), abs(dot(nW, viewDirV)));
  const nPertW = perturbWorldNormal(nW, dirt.normalDelta.mul(viewGrazingV), 1.12);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(dirt.rough.mul(0.25).add(0.74), 0.78, 0.96);
  mat.opacityNode = alpha;
  return mat;
}

/** Build a terrain-draped overlapping shoulder apron straddling the road-to-terrain edge (`side` = -1 or +1). */
function buildOffsetVergeRibbonGeometry(pts, {
  profile=null, innerOffset = 0, vergeWidth = 2.2, side = 1, yOffset = 0.25, stepM = 5.5, tripods = false,
}) {
  const dense=fitStreetBends(westernMargins(densifyPolyline(pts,stepM),profile),
    profile,side*(innerOffset+vergeWidth));
  const cols = 3; // [inner cobble overlap, exact road edge seam, outer terrain fade]
  const positions = new Float32Array(dense.length * cols * 3);
  const uvs = new Float32Array(dense.length * cols * 2);
  const indices = [];

  let dist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) dist += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    const [,,climb,rx=-dz,rz=dx]=dense[i];

    const inner=innerOffset+(profile ? (roadWidthAt(profile,x,z)-profile.width)*.5 : 0);
    const o0 = side * inner;
    // A run ends in a point against the road's edge. Cut square across, its
    // soil and herbs drew a ruler line over the ground at every junction.
    const spread = vergeWidth * (dense.length > 2 && (i === 0 || i === dense.length - 1) ? .04 : 1);
    const o1 = side * (inner + spread * 0.28);
    const o2 = side * (inner + spread);
    const x0 = x + rx * o0, z0 = z + rz * o0;
    const x1 = x + rx * o1, z1 = z + rz * o1;
    const x2 = x + rx * o2, z2 = z + rz * o2;
    const yC = routeElevation(x, z);
    // The translucent shoulder beside the dedication was high enough to see
    // several cm of each foot through it. Taper the soil down to grade here,
    // keeping the inner edge on the cobbles and blending back along the road.
    const landing = tripods ? 1 - THREE.MathUtils.smoothstep(Math.hypot(x-220,z-53.5), 8, 16)
      : side>0 ? shoulderAt(profile,x,z) : 0;
    // At the western climb each shoulder sits on its own cross-slope.
    const y0 = climb ? Math.max(routeElevation(x0,z0),climb(x0,z0))+.066 : Math.max(routeElevation(x0, z0), yC - 0.8) + yOffset;
    const y1 = climb ? climb(x1,z1)+.031 : Math.max(routeElevation(x1, z1) + 0.055 - .042*landing, y0 - 0.14);
    const y2 = climb ? climb(x2,z2)-.012 : routeElevation(x2, z2) + 0.025 - .023*landing;

    const base = i * cols;
    const vCoord = dist * 0.1;
    if (side > 0) {
      positions[base * 3] = x0; positions[base * 3 + 1] = y0; positions[base * 3 + 2] = z0;
      positions[(base + 1) * 3] = x1; positions[(base + 1) * 3 + 1] = y1; positions[(base + 1) * 3 + 2] = z1;
      positions[(base + 2) * 3] = x2; positions[(base + 2) * 3 + 1] = y2; positions[(base + 2) * 3 + 2] = z2;
      uvs[base * 2] = 0.0; uvs[base * 2 + 1] = vCoord;
      uvs[(base + 1) * 2] = 0.28; uvs[(base + 1) * 2 + 1] = vCoord;
      uvs[(base + 2) * 2] = 1.0; uvs[(base + 2) * 2 + 1] = vCoord;
    } else {
      positions[base * 3] = x2; positions[base * 3 + 1] = y2; positions[base * 3 + 2] = z2;
      positions[(base + 1) * 3] = x1; positions[(base + 1) * 3 + 1] = y1; positions[(base + 1) * 3 + 2] = z1;
      positions[(base + 2) * 3] = x0; positions[(base + 2) * 3 + 1] = y0; positions[(base + 2) * 3 + 2] = z0;
      uvs[base * 2] = 1.0; uvs[base * 2 + 1] = vCoord;
      uvs[(base + 1) * 2] = 0.28; uvs[(base + 1) * 2 + 1] = vCoord;
      uvs[(base + 2) * 2] = 0.0; uvs[(base + 2) * 2 + 1] = vCoord;
    }

    if (i < dense.length - 1) {
      const nextBase = (i + 1) * cols;
      for (let c = 0; c < cols - 1; c++) {
        const a = base + c, b = base + c + 1, p = nextBase + c, q = nextBase + c + 1;
        indices.push(a, b, p, b, q, p);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo.toNonIndexed();
}

/** Build feathered dusty-earth & pebble shoulder aprons straddling EVERY road edge (1 merged draw call!). */
function buildRoadVergeStrips(vergeMat) {
  const g = new THREE.Group();
  g.name = 'athens-road-moss-verges';
  const parts = [];

  const vergeRoadIds = [
    'panathenaic_way', 'demosion_sema', 'sacred_way', 'peripatos',
    'street_of_tripods', 'street_of_marble_workers', 'koile_road',
    'north_ring_street', 'east_kydathenaion_street', 'south_kollytos_street', 'west_melite_street',
    'phaleron_road', 'south_gate_road', 'itonian_road', 'eriai_road', 'northeast_road', 'melitides_road',
    'academy_road', 'lyceum_ground_road', 'peiraic_road',
  ];
  // Where a street of a quarter comes in, carts turn: no strip of herbs crosses its mouth.
  const paved=fantasy||oldPlan?[]:cityPlan().streets.map(({pts,width})=>({pts,width}));
  for (const id of vergeRoadIds) {
    const road = ANCIENT_ROADS.find((r) => r.id === id);
    if (!road) continue;
    const pts = roadTrace(road);
    const otherRoads = [
      ...ANCIENT_ROADS.filter((r) => r.id !== id && !r.interurban),
      ...paved,
      // Exclude Eridanos & Ilissos stream channels so NO road curb ever slices diagonally across riverbanks (W01!)
      { width: ANCIENT_STREAMS.eridanos.width + 2.8, pts: ANCIENT_STREAMS.eridanos.pts },
      { width: ANCIENT_STREAMS.ilissos.width + 2.8, pts: ANCIENT_STREAMS.ilissos.pts },
    ];
    // Split road verges cleanly at crossing road junctions & fused Melite Y-gore (eliminates G03 V-trench!)
    const excludeGore = id === 'street_of_marble_workers' || id === 'west_melite_street';
    const subRuns = splitPolylineExcludingRoads(pts, otherRoads, 1.2, 4.0, excludeGore);
    const isHeroEdge = id === 'street_of_tripods' || id === 'peripatos';
    const isMajor = road.style === 'ceremonial';
    // Start INSIDE the cobblestone margin so dusty Attic earth feathers seamlessly over the road edge!
    const innerOff = isHeroEdge ? road.width * 0.5 - 0.62 : (isMajor ? road.width * 0.5 - 0.35 : road.width * 0.5 - 0.42);
    const vWidth = isHeroEdge ? 2.75 : (isMajor ? 1.85 : 1.55);
    for (const run of subRuns) {
      for (const side of [-1, 1]) {
        parts.push(buildOffsetVergeRibbonGeometry(run, {
          profile: road, innerOffset: innerOff,
          vergeWidth: vWidth,
          side,
          yOffset: 0.098,
          stepM: isHeroEdge ? 3.2 : 5.0,
          tripods: id === 'street_of_tripods',
        }));
      }
    }
  }

  const slope=slopeSurface();
  for(const {pts,width,upper} of slopeWalks)parts.push(shelfPath(slope,pts,width,upper,true));

  const merged = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(merged, vergeMat || createRoadVergeMaterial());
  mesh.castShadow = false;
  mesh.userData.castShadow = false;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  g.add(mesh);
  for (const mesh of g.children) declareRole(mesh, { contact: 'agora', runs: 'verge', sparse: true });
  return g;
}

// Work in city coordinates, before the floating origin is applied. Only the
// road, apron and shoulder triangles near these props are needed. The usual
// walking clearance would leave small objects hanging several cm above them.
export function tripodsGround(roads, positions = roads.parent?.getObjectByName('terrain-core-2400m-0')?.geometry.attributes.position) {
  const earth = terrainSurface(positions, heightAt);
  // This sampler also underlies the gate yards and the other paved
  // streets. Trace only the local strip, preserving the full triangles
  // that pass across a boundary, including the outer edge of the region.
  const grid = new Map(), cell = x => Math.floor(x / 8);
  const region = new THREE.Box3(new THREE.Vector3(210, -Infinity, -75), new THREE.Vector3(241, Infinity, 63));
  const box = new THREE.Box3(), tri = new THREE.Triangle();
  for (const name of ['road-street_of_tripods', 'athens-road-junction-aprons', 'athens-road-moss-verges']) {
    roads.getObjectByName(name)?.traverse(m => {
      if (!m.isMesh) return;
      const {index, attributes: {position}} = m.geometry;
      const read = (p, i) => p.fromBufferAttribute(position, index ? index.getX(i) : i);
      for (let i = 0; i < (index ?? position).count; i += 3) {
        read(tri.a, i); read(tri.b, i + 1); read(tri.c, i + 2);
        box.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c);
        if (!region.intersectsBox(box)) continue;
        const face = tri.clone();
        for (let x = cell(box.min.x); x <= cell(box.max.x); x++) {
          for (let z = cell(box.min.z); z <= cell(box.max.z); z++) {
            const key = x + ',' + z;
            if (!grid.has(key)) grid.set(key, []);
            grid.get(key).push(face);
          }
        }
      }
    });
  }
  const ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  const hit = new THREE.Vector3();
  return (x, z) => {
    let y = earth(x, z);
    if (!Number.isFinite(y)) y = heightAt(x, z);
    const faces = grid.get(cell(x) + ',' + cell(z));
    if (!faces) return y;
    ray.origin.set(x, y + 1, z);
    for (const {a,b,c} of faces) {
      if (ray.intersectTriangle(a, b, c, false, hit)) y = Math.max(y, hit.y);
    }
    return y;
  };
}

/**
 * Scatter organic hand-dressed weathered limestone curb stones & loose cobble edge blocks
 * along Street of the Tripods & Peripatos (strictly gapped clear of all 8 hero enterable doorways!).
 */
function buildTripodsAndPeripatosCurbBlocks(kerbMat) {
  const g = new THREE.Group();
  g.name = 'athens-tripods-loose-curb-blocks';

  // Doorway exclusion zones of our 8 hero enterable buildings on Street of the Tripods
  const heroDoorways = [
    [226.76, 43.30], [230.85, 22.71], [234.07, 1.26], [216.25, 25.29],
    [218.55, 3.82], [236.39, -21.11], [222.13, -19.29], [223.80, 62.61],
    // Also keep East Peripatos stair landing clear
    [217.0, 63.0], [202.0, 72.0],
  ];
  const isNearDoor = (x, z) => {
    for (let i = 0; i < heroDoorways.length; i++) {
      if (Math.hypot(x - heroDoorways[i][0], z - heroDoorways[i][1]) < 4.6) return true;
    }
    // Keep the entire hero Street of the Tripods enterable-building zone (z = -28..54) clear of stray jutting curb blocks (G02!)
    if (x > 214 && x < 242 && z > -28 && z < 54) return true;
    // The diagonal approach crosses the margin of the first choral dedication.
    // Keep the same clear apron as the pedestrian route around the steps.
    if (Math.hypot(x - 220, z - 53.5) < (fantasy ? 4.4 : 2.1)) return true;
    return false;
  };

  const blocks = [];
  const drawn = slopeSurface();
  const sampleEdgeBlocks = (pts, halfW, stepM, seedBase, shelf = false) => {
    const dense = densifyPolyline(pts, stepM);
    for (let i = 0; i < dense.length - 1; i++) {
      const [x0, z0] = dense[i];
      const [x1, z1] = dense[i + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len, uz = dz / len;
      const rx = -uz, rz = ux;
      const yaw = Math.atan2(ux, uz);
      for (const side of [-1, 1]) {
        const h = Math.sin(i * 12.9898 + side * 78.233 + seedBase) * 43758.5453;
        const r1 = h - Math.floor(h);
        const h2 = Math.sin(i * 39.346 + side * 11.135 + seedBase) * 43758.5453;
        const r2 = h2 - Math.floor(h2);
        // A stone is missing here and there. Beside the upper walk only loose ones lie.
        if (r1 < (shelf ? .24 : .05)) continue;
        const across=side*(halfW+.06+(r2-.5)*(shelf?.14:.035));
        const offset=shelf?shelfOffset((x0+x1)*.5,across):across;
        const mx=(x0+x1)*.5+rx*offset;
        const mz=(z0+z1)*.5+rz*offset;
        if (isNearDoor(mx, mz)) continue;
        // Keep foreground bottom-left of `01_tripods_street_eye` clear of stretched curb blocks
        // (we place sculpted fluted column drum & displaced Doric capital fragments there instead!)
        if (mx > 212 && mx < 221 && mz > 55.5 && mz < 64.5) continue;
        // East bend. The two vendors have worn breaks through the course.
        if(!shelf&&mz< -94&&mz> -139){
          const [ax,az]=side>0?[237.75,-106.98]:[219.67,-115.96];
          const station=Math.abs((mx-ax)*ux+(mz-az)*uz);
          if(Math.abs(station-1.86)<.63)continue;
        }
        if(!shelf){
          // One row, block against block, each lying on the ground at both of
          // its ends. Where the soil has climbed over the line the row stops.
          const along=len*.5-.012,lies=t=>{const x=mx+ux*t,z=mz+uz*t;const y=drawn(x,z);return Number.isFinite(y)?y:heightAt(x,z)};
          const lo=lies(-along),hi=lies(along),mid=lies(0);
          if(Math.abs(mid-(lo+hi)/2)>.09)continue;
          blocks.push({x:mx,z:mz,y:(lo+hi)/2+.035+(r1-.5)*.016,rise:(hi-lo)*(r2>.5?-1:1),
            rx:(r2-.5)*.012,ry:yaw+(r1-.5)*.022+(r2>.5?Math.PI:0),rz:(r1-.5)*.03,
            sx:.33+r2*.05,sy:.36,sz:2*along});
          continue;
        }
        const my = heightAt(mx, mz);
        blocks.push({
          x: mx,
          y: my + 0.02 + (r1 - 0.5) * 0.04,
          z: mz,
          rx: (r2 - 0.5) * 0.06,
          ry: yaw + (r1 - 0.5) * 0.09,
          rz: (r1 - 0.5) * 0.05,
          sx: 0.30 + r2 * 0.12,
          sy: 0.30 + r1 * 0.08,
          sz: 0.68 + r1 * 0.42,
        });
      }
    }
  };

  const tripods = ANCIENT_ROADS.find((r) => r.id === 'street_of_tripods');
  if (tripods) {
    // Focus rich hand-laid stone blocks along the entire visible Tripods promenade & beyond
    const tPts = roadTrace(tripods).slice(0,4);
    sampleEdgeBlocks(tPts, tripods.width * 0.5 + 0.10, 1.35, 17.3);
  }
  // The fixed parapets and gutter end here. Continue in loose stones
  // along both edges of the narrowing gravel down to the flagstone apron.
  const shelf=slopeWalks.find(w=>w.upper);
  sampleEdgeBlocks(shelf.pts.slice(-4),shelf.width/2,1.65,51.9,true);

  // Round 43 [01]: Continuous flush line of abutted half-embedded Attic poros cut-stone kerbstones
  // tracing the exact left grass-to-cobble seam in `01_tripods_street_eye` (aligned along the seam tangent,
  // zero domino gaps, <= 6.5cm proud above cobble grade, rooted deep below earth!)
  const kerbStart = [214.20, 62.45];
  const kerbEnd   = [219.48, 55.40];
  const kDx = kerbEnd[0] - kerbStart[0];
  const kDz = kerbEnd[1] - kerbStart[1];
  const kTotalLen = Math.hypot(kDx, kDz);
  const kTangentYaw = Math.atan2(kDx, kDz); // +Z of block runs EXACTLY along the kerb line!
  const nKerbStones = 11;
  const kStep = kTotalLen / nKerbStones;
  for (let ki = 0; ki < nKerbStones; ki++) {
    const t = (ki + 0.5) / nKerbStones;
    const kx = kerbStart[0] + kDx * t;
    const kz = kerbStart[1] + kDz * t;
    const h = Math.sin(ki * 41.7 + 3.1) * 43758.5453;
    const r1 = h - Math.floor(h);
    const h2 = Math.sin(ki * 73.1 + 9.4) * 43758.5453;
    const r2 = h2 - Math.floor(h2);
    const ky = heightAt(kx, kz);
    // Block geometry top sits at y + 0.44 * sy; with sy = 0.22 and yOff = -0.045, top is +5.2cm proud (<= 8cm!)
    blocks.push({
      x: kx + (r1 - 0.5) * 0.025,
      y: ky - 0.048 + (r2 - 0.5) * 0.014,
      z: kz + (r2 - 0.5) * 0.025,
      rx: (r2 - 0.5) * 0.025,
      ry: kTangentYaw + (r1 - 0.5) * 0.035,
      rz: (r1 - 0.5) * 0.025,
      sx: 0.25 + r2 * 0.03,
      sy: 0.22 + r1 * 0.02,
      sz: kStep + 0.04, // Slight overlap/abutment -> continuous flush stone kerb with ZERO domino gaps!
    });
    // Round 44 [01]: Tuck 1-2 tiny weathered poros stone pebbles organically along the curb-to-dirt seam!
    for (let pi = 0; pi < 2; pi++) {
      const ph = Math.sin((ki * 2 + pi) * 91.3 + 5.7) * 43758.5453;
      const pr = ph - Math.floor(ph);
      if (pi === 1 && pr < 0.35) continue;
      const sideOff = (pi === 0 ? -0.22 : 0.20) + (pr - 0.5) * 0.14;
      const px = kx + sideOff;
      const pz = kz + (pr - 0.5) * 0.48;
      const py = heightAt(px, pz);
      blocks.push({
        x: px,
        y: py - 0.012,
        z: pz,
        rx: (pr - 0.5) * 0.22,
        ry: pr * Math.PI * 2,
        rz: (r1 - 0.5) * 0.20,
        sx: 0.07 + pr * 0.06,
        sy: 0.05 + pr * 0.04,
        sz: 0.09 + r2 * 0.07,
      });
    }
  }

  // A row ends where another road comes in: no stone lies in its carriageway (B195).
  if(!fantasy){
    const crossed=ANCIENT_ROADS.filter(r=>r.id!=='street_of_tripods'&&!r.interurban).map(r=>({r,pts:r.id==='peripatos'?LOWER_PERIPATOS:roadTrace(r)}));
    const open=blocks.filter(b=>!crossed.some(({r,pts})=>distToPolyline2D(b.x,b.z,pts)<roadWidthAt(r,b.x,b.z)*.5+.1));
    blocks.splice(0,blocks.length,...open);
  }

  if (!blocks.length) return g;

  // Cut a bevel into a single stone. A second box on top reads as a detached
  // slab when the lower part disappears into the sloping shoulder.
  const blockGeo = wornBlock(3, 3, 9, .014, 19, [.35, .36, 1.32]);
  const bp = blockGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const h = bp.getY(i);
    bp.setXYZ(i, bp.getX(i) * (h > 0 ? .95 : 1), h > 0 ? .88 * h : 1.36 * h, bp.getZ(i));
  }
  blockGeo.computeVertexNormals();
  const im = new THREE.InstancedMesh(blockGeo, hewnStone(), blocks.length);
  im.name = 'tripods-weathered-curb-blocks';
  im.castShadow = false;
  im.userData.castShadow = false;
  im.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    dummy.position.set(b.x, b.y, b.z);
    // Follow the grade along the long axis. A level buried block otherwise
    // protrudes on its downhill end while disappearing uphill.
    const dx = Math.sin(b.ry) * b.sz * .5, dz = Math.cos(b.ry) * b.sz * .5;
    const rise = b.rise ?? heightAt(b.x + dx, b.z + dz) - heightAt(b.x - dx, b.z - dz);
    dummy.rotation.set(b.rx - Math.atan2(rise, b.sz), b.ry, b.rz, 'YXZ');
    dummy.scale.set(b.sx, b.sy, b.sz);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingBox();
  im.computeBoundingSphere();
  g.add(im);

  return g;
}

// A unit block for a stone of `size` metres as the mason left it and carts have
// worn it: rounded arrises, a chipped corner or two, no face quite flat. The
// wear is measured on the stone, not on the block that is stretched to it.
function wornBlock(nx,ny,nz,arris,seed,size){
  const g=new THREE.BoxGeometry(1,1,1,nx,ny,nz).toNonIndexed(),p=g.attributes.position,r=mulberry32(seed);
  const wave=Array.from({length:6},()=>[r()*9-4.5,r()*9-4.5,r()*9-4.5,r()*6.28]);
  const chips=Array.from({length:4},(_,i)=>[(r()<.5?-1:1)*.5,i<3?.5:-.5,r()-.5,.05+.07*r()]);
  for(let i=0;i<p.count;i++){
    let q=[p.getX(i),p.getY(i),p.getZ(i)];
    const out=q.map(v=>Math.abs(v)>.499?Math.sign(v):0),sides=out.filter(Boolean).length;
    let deep=0;for(const [a,b,c,f] of wave)deep+=Math.sin(a*q[0]+b*q[1]+c*q[2]+f);
    let cut=.003*deep+(sides>1?arris*(.75+.35*Math.sin(q[2]*17+seed)):0);
    for(const [a,b,c,w] of chips){const d=Math.hypot((q[0]-a)*size[0],(q[1]-b)*size[1],(q[2]-c)*size[2]);if(sides>1&&d<w)cut+=.022*(1-d/w)}
    q=q.map((v,k)=>v-out[k]*cut/size[k]);
    p.setXYZ(i,...q);
  }
  g.computeVertexNormals();return g;
}
let hewn;
// Poros with its pits and tool marks showing, for kerbs and copings.
const hewnStone=()=>hewn??=declareFinish(marbleMaterial({variant:'poros',tint:0xa8987c,roughness:.92}),{kind:'rubble'});

/** Build raised weathered limestone curbstones & rainwater gutters citywide (cleanly gapped at intersections!). */
function buildRoadCurbs(kerbMat) {
  const g = new THREE.Group();
  g.name = 'athens-stone-road-curbs';
  const parts = [];

  // 1. Raised bevelled limestone curbstones + carved stone rainwater gutters flanking ALL major & neighborhood urban roads!
  //    Cleanly gapped wherever another road crosses so NO curb ever slices across a junction!
  const curbedRoadIds = [
    'panathenaic_way', 'demosion_sema', 'sacred_way', 'peripatos',
    'street_of_marble_workers', 'koile_road', 'west_melite_street',
    'north_ring_street', 'east_kydathenaion_street', 'south_kollytos_street',
    'acharnian_road', 'lyceum_road', 'olympieion_road', 'delphinion_road', 'phaleron_road', 'south_gate_road', 'itonian_road',
    'eriai_road', 'northeast_road', 'melitides_road',
  ];
  const paved=fantasy||oldPlan?[]:cityPlan().streets.map(({pts,width})=>({pts,width:Math.max(.5,width-1.6)}));
  for (const id of curbedRoadIds) {
    const road = ANCIENT_ROADS.find((r) => r.id === id);
    if (!road) continue;
    const isMajor = road.style === 'ceremonial';
    const isLane = road.style === 'lane';
    const isPeripatos = id === 'peripatos';
    const otherRoads = [
      ...ANCIENT_ROADS.filter((r) => r.id !== id && !r.interurban),
      ...(isPeripatos?[dionysusPassage]:[]),
      // The kerb and the gutter stop where a paved street of the quarter comes in.
      ...paved,
      // The ox team turns here before the gate and swings over the edge.
      ...(id==='street_of_marble_workers'?[{width:2.4,pts:[[-939,-429.3],[-931.5,-429.3]]}]:[]),
      // Exclude Eridanos & Ilissos stream channels so NO road curb ever slices diagonally across riverbanks (W01!)
      { width: ANCIENT_STREAMS.eridanos.width + 2.8, pts: ANCIENT_STREAMS.eridanos.pts },
      { width: ANCIENT_STREAMS.ilissos.width + 2.8, pts: ANCIENT_STREAMS.ilissos.pts },
    ];
    // For Peripatos, curb the residential South/East/North lower loop (avoid overlapping upper cliff analemmata!)
    const ptsToCurb = isPeripatos ? LOWER_PERIPATOS : road.pts;
    const excludeGore = id === 'street_of_marble_workers' || id === 'west_melite_street';
    // Agora Picture Book 16, p. 8 dates the Way's open stone gutters to
    // Hellenistic and Roman phases. Leave both gravel shoulders exposed
    // through the square, from the northern entry to the southeast exit, and
    // cut no channel anywhere along it: a street of packed gravel in 406.
    let sections=[ptsToCurb];
    if(id==='panathenaic_way'){
      const atZ=(i,z)=>{
        const [a,b]=road.pts[i],[c,d]=road.pts[i+1];
        return [a+(c-a)*(z-b)/(d-b),z];
      };
      const north=road.pts.findIndex(([,z])=>z>=-551);
      const south=road.pts.findIndex(([,z])=>z>=-294);
      sections=[[...road.pts.slice(0,north),atZ(north-1,-551)],
        [atZ(south-1,-294),...road.pts.slice(south)]];
    }
    const subRuns = sections.flatMap(section=>splitPolylineExcludingRoads(section, otherRoads, isMajor ? 2.2 : 1.85, isMajor ? 5.0 : 4.2, excludeGore));
    const hw = road.width * 0.5 + (isMajor ? 0.32 : isLane ? 0.20 : 0.24);
    for (const run of subRuns) {
      for (const side of [-1, 1]) {
        // The lower ring begins and ends on a bend. On its inner
        // side, stop one section short of the turn so the gutter
        // cannot run across the approach from the unkerbed arm.
        let edge=run;
        if(isPeripatos&&side>0){
          if(run===subRuns[0])edge=edge.slice(1);
          if(run===subRuns.at(-1))edge=edge.slice(0,-1);
          if(edge.length<2)continue;
        }
        parts.push(buildCurbWallRibbonGeometry(edge, {
          profile: road, lateralOffset: side * hw,
          curbWidth: isMajor ? 0.62 : isLane ? 0.34 : 0.44,
          heightAbove: isMajor ? 0.18 : isLane ? 0.11 : 0.14,
          buryDepth: 0.68,
          stepM: isMajor ? 5.5 : 4.5,
          // One row of blocks. The gutter beside it lay as high as the kerb and
          // read as a second one, and no stone gutter of a road outside the
          // Agora is dated before 406.
          gutterSide: 0,
        }));
      }
    }
  }

  // 2. Weathered stone Agora perimeter curb framing the open Classical Agora square
  //    (segments placed cleanly around west, south, east & north borders without crossing Panathenaic Way!)
  const agoraPerimeterSegments = [
    // South border, along the Aiakeion. It ends short of South Stoa I, whose
    // floor and court lie over the rest of its former line.
    [[-392, -315], [-348, -304]],
    // Stop beside the eastern shoulder, before the Way curves past
    // the Mint. The last 18 m cut across three walking lines.
    [[-250.46, -326], [-254, -352], [-268, -400], [-286, -445]],
    // North border (below Stoa Poikile, west & east of Panathenaic entry)
    [[-350, -526], [-318, -518], [-290, -492]],
  ];
  for (const seg of agoraPerimeterSegments) {
    parts.push(buildCurbWallRibbonGeometry(seg, {
      lateralOffset: 0,
      curbWidth: 0.72,
      heightAbove: 0.40,
      buryDepth: 0.70,
      stepM: 6.5,
    }));
  }

  const merged = mergeGeometries(parts, false);
  // Mark only these surveyed ribbons, never the stairs, individual
  // Tripods blocks or bridge decks that also use the kerb material.
  // 1 in a gutter, 0 on a wall, -1 on a low kerb.
  const channel=new Int8Array(merged.attributes.position.count);
  let cursor=0;
  for(const part of parts){
    const end=cursor+part.attributes.position.count;
    if(part.userData.gutterStart!=null)channel.fill(1,cursor+part.userData.gutterStart,end);
    part.userData.low?.forEach((v,i)=>{if(v)channel[cursor+i]=-1});
    cursor=end;
  }
  merged.setAttribute('channel',new THREE.BufferAttribute(channel,1));
  const mesh = declareRole(new THREE.Mesh(merged, kerbMat), { sector: 384 });
  mesh.castShadow = false;
  mesh.userData.castShadow = false;
  mesh.receiveShadow = true;
  g.add(mesh);
  g.traverse(o=>{if(o.isMesh)standable(o)});
  return g;
}

/** Build paved promenade aprons & 406 BCE compacted earth/gravel Agora plaza + Kerameikos dirt tracks. */
function buildAgoraPerimeterPaving(ceremonialMat, kerbMat, earthPlazaMat) {
  const g = new THREE.Group();
  g.name = 'agora-perimeter-paving';
  const earthMat = earthPlazaMat || ceremonialMat;

  for (const w of earthWalkways) {
    if (w.soil) continue;
    const geo = buildDrapedRibbonGeometry(w.pts, w.width, 0.072, 4.5);
    const mesh = new THREE.Mesh(geo, earthMat);
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  for(const w of stoneWalkways){
    const geo = buildDrapedRibbonGeometry(w.pts, w.width, 0.082, 4.5);
    const mesh = new THREE.Mesh(geo, ceremonialMat);
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  // Low stepped dressed-stone terrace curbs framing the V6 Sanctuary of Dionysus forecourt & Dipylon outer apron
  if (kerbMat) {
    // Leave a break where the Peripatos crosses the approach to the
    // sanctuary. A continuous raised edge blocked both wagon tracks.
    const crossing=[dionysusPassage,...ANCIENT_ROADS.filter(r=>
      r.id==='peripatos'||r.id==='delphinion_road')];
    const curbParts=terraceCurbs.flatMap(({pts,width})=>
      splitPolylineExcludingRoads(pts,crossing,.82,2).map(seg=>buildCurbWallRibbonGeometry(seg,{
        lateralOffset:0,curbWidth:width,heightAbove:.36,buryDepth:.72,stepM:5.5,
      })));
    // Fit the cemetery edging to the actual apron. An independent line
    // continued through the Sacred Way and ended in an isolated beam
    // on the bank. Leave whole openings at the road and both forecourts.
    const gaps=[dipylon,ANCIENT_ROADS.find(r=>r.id==='sacred_way')];
    const offset=cemetery.width*.5;
    for(const {source,pts:bank} of bankAprons){
      if(source!==cemetery)continue;
      for(const part of splitPolylineExcludingRoads(bank,gaps,offset+1.25,1)){
        curbParts.push(buildCurbWallRibbonGeometry(part,{
          lateralOffset:-offset,curbWidth:.58,heightAbove:.23,buryDepth:.48,
        }));
      }
    }
    const curbMesh = new THREE.Mesh(mergeGeometries(curbParts, false), kerbMat);
    curbMesh.castShadow = false;
    curbMesh.userData.castShadow = false;
    curbMesh.receiveShadow = true;
    g.add(curbMesh);
  }

  // Kerameikos Plain Mottled Wild-Grass Meadow & Dark Tilled Vineyard Soil Patchwork (breaks up flat beige earth in V9/12!)
  {
    const dirtPbr = getNodePbrSet('stony_dirt_path');
    const rockPbr = getNodePbrSet('aerial_ground_rock');

    // 1) Broad mottled Mediterranean olive-meadow, golden dry grass & worn earth patchwork draping outer Kerameikos
    const dromos=ANCIENT_ROADS.find(r=>r.id==='demosion_sema');
    const buildDrapedGroundPatch = (x0, x1, z0, z1, nx, nz, yLift, sinkEdge = 0.22) => {
      const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
      geo.rotateX(-Math.PI * 0.5);
      const pos = geo.attributes.position;
      const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
      const hx = (x1 - x0) * 0.5, hz = (z1 - z0) * 0.5;
      const eridanos=ANCIENT_STREAMS.eridanos,bank=new Float32Array(pos.count);
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i), lz = pos.getZ(i);
        const wx = cx + lx, wz = cz + lz;
        const ex = Math.max(0, 1.0 - Math.abs(lx) / hx);
        const ez = Math.max(0, 1.0 - Math.abs(lz) / hz);
        const edgeW = Math.min(1.0, Math.min(ex, ez) * 6.0);
        let lift = -sinkEdge * (1.0 - edgeW) + yLift * edgeW;
        // Tuck cleanly below grade inside the walled city & paved gate forecourts (south/east of NW Themistoclean Wall)
        const wallZ = -781.0 - Math.max(0, wx + 678.0) * 0.38;
        if (wz > wallZ - 4.0 && wx > -735.0) lift = -0.45;
        // The old coarse meadow crossed the road at exactly the same
        // height. Lower a strip under the full carriageway and both edges.
        const verge=distToPolyline2D(wx,wz,dromos.pts)-dromos.width*.5;
        if(verge<4.5)lift=Math.min(lift,-.16+.21*Math.max(0,(verge-1.5)/3));
        // The bed of the Eridanos is dug into this ground. The meadow dips
        // under the turf of both banks and leaves the channel open (B182).
        bank[i]=distToPolyline2D(wx,wz,eridanos.pts)-eridanos.width*.5;
        // The cut reaches as far as its slopes need, up to a dozen metres.
        if(bank[i]<16){
          lift=Math.min(lift,-.3);
          const cut=heightAt(wx,wz)-atticaGround(wx,wz);
          if(cut>.04)bank[i]=0;
        }
        pos.setXYZ(i, wx, heightAt(wx, wz) + lift, wz);
      }
      const index=geo.index.array,open=[];
      for(let i=0;i<index.length;i+=3)if(Math.min(bank[index[i]],bank[index[i+1]],bank[index[i+2]])>1.5)open.push(index[i],index[i+1],index[i+2]);
      geo.setIndex(open);
      geo.computeVertexNormals();
      return geo;
    };

    const meadowMat = new THREE.MeshStandardNodeMaterial({
      roughness: 0.94,
      metalness: 0.0,
      polygonOffset: true,
      // At a grazing angle, slope bias projected the meadow through the
      // Sacred Way despite 22 mm of clearance beneath the wheel tracks.
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -1,
    });
    meadowMat.name = 'kerameikos-mediterranean-meadow-patchwork';
    declareFinish(meadowMat,{kind:'earth',color:0x858050});
    const wpM = positionWorld;
    const nW_M = normalWorldGeometry;
    // Crisp aerial-readable multi-scale Mediterranean cemetery ground (domain-warped 1.5-6m stony scree & dry scrub -> KILLS P1-3 fuzzy 36m airbrushed ochre/brown splats in S08!)
    const warpX = mx_noise_float(vec3(wpM.x.mul(0.065), float(1.2), wpM.z.mul(0.065))).mul(5.5);
    const warpZ = mx_noise_float(vec3(wpM.x.mul(0.065).add(11.3), float(3.4), wpM.z.mul(0.065).sub(7.1))).mul(5.5);
    const wpW = vec3(wpM.x.add(warpX), wpM.y, wpM.z.add(warpZ));
    const n1 = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpW.x.mul(0.085), float(0.8), wpW.z.mul(0.085))));
    const n2 = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpW.x.mul(0.22), float(2.1), wpW.z.mul(0.22))));
    const n3 = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpM.x.mul(0.52), float(3.9), wpM.z.mul(0.52))));
    const n4 = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpM.x.mul(1.25), float(7.3), wpM.z.mul(1.25))));
    // Aerial-crisp stochastic gravel & limestone scree scales (0.28/0.34/m survive 150-240m V9 distance cleanly!)
    const dirtS = sampleStochasticPbr(dirtPbr, vec2(wpM.x, wpM.z).mul(0.32), {
      rotate: true, normalStrength: 1.48, sharpness: 5.5, patchScale: 0.96,
    });
    const pebbleS = sampleStochasticPbr(rockPbr, vec2(wpM.x, wpM.z).mul(0.26), {
      rotate: true, normalStrength: 1.42, sharpness: 5.5, patchScale: 0.96,
    });
    // Harmonized dry-Attica stony cemetery earth, crisp fine grass tufts & limestone gravel (ZERO oversized rust-brown or bleached ovals!)
    const grassPatch = smoothstep(0.30, 0.72, n1.mul(0.34).add(n2.mul(0.38)).add(n3.mul(0.28)));
    const lushPatch = smoothstep(0.42, 0.76, n2.mul(0.38).add(n3.mul(0.36)).add(n4.mul(0.26)));
    const screePatch = smoothstep(0.44, 0.78, n2.mul(0.32).add(n3.mul(0.38)).add(n4.mul(0.30)));
    const oliveGrassCol = mix(color(0x46522a), color(0x646b3c), n4).mul(mix(float(0.76), float(1.14), dirtS.ao));
    const goldenStrawCol = mix(color(0x887c54), color(0x9e9066), n3).mul(mix(float(0.74), float(1.16), dirtS.ao));
    const screeCol = pebbleS.diff.mul(vec3(1.06, 1.01, 0.92)).mul(mix(float(0.70), float(1.18), pebbleS.ao));
    const earthCol = mix(dirtS.diff.mul(vec3(0.98, 0.90, 0.76)), screeCol, float(0.48))
      .mul(float(0.72).add(dirtS.ao.mul(0.34)));
    let mCol = mix(earthCol, goldenStrawCol, grassPatch.mul(0.66));
    mCol = mix(mCol, oliveGrassCol, lushPatch.mul(grassPatch).mul(0.70));
    mCol = mix(mCol, screeCol, screePatch.mul(0.58));
    // Crisp sub-metre dry grit & pebble micro-contrast surviving aerial view
    mCol = mCol.mul(float(0.88).add(n4.mul(0.24)));
    meadowMat.colorNode = mCol;
    meadowMat.normalNode = transformNormalByViewMatrix(perturbWorldNormal(nW_M, mix(dirtS.normalDelta, pebbleS.normalDelta, screePatch.mul(0.65)), 1.42), cameraViewMatrix);
    meadowMat.roughnessNode = clamp(dirtS.rough.mul(0.20).add(0.78), 0.86, 0.97);
    meadowMat.aoNode = clamp(float(0.68).add(dirtS.ao.mul(0.32)), 0.50, 1.0);

    const kerMeadow = new THREE.Mesh(buildDrapedGroundPatch(-835, -555, -922, -748, 96, 60, 0.046, 0.24), meadowMat);
    kerMeadow.name = 'kerameikos-outer-meadow-patch';
    declareRole(kerMeadow,{ground:'outcrop',contact:'agora'});
    // This transparent detail layer overlays continuous Attic terrain.
    // Keep its normal and scree samples local to the cemetery in street mode.
    kerMeadow.userData.streetDetailMaxDist = 460;
    kerMeadow.castShadow = false; kerMeadow.userData.castShadow = false; kerMeadow.receiveShadow = true;
    g.add(kerMeadow);

    // 2) Rich dark tilled loam vineyard soil with softly feathered organic edges (ZERO blurry sine stripes in S08!)
    const loamMat = new THREE.MeshStandardNodeMaterial({
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    loamMat.name = 'kerameikos-tilled-vineyard-loam';
    declareFinish(loamMat,{kind:'earth',color:0x68533e,wear:'loam'});
    const wpL = positionWorld;
    const uvL = uv();
    const loamN = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpL.x.mul(0.18), float(1.3), wpL.z.mul(0.18))));
    const loamClod = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpL.x.mul(0.85), float(4.1), wpL.z.mul(0.85))));
    const loamPbr = sampleStochasticPbr(dirtPbr, vec2(wpL.x, wpL.z).mul(0.58), {
      rotate: true, normalStrength: 1.38, sharpness: 5.5, patchScale: 0.98,
    });
    const darkLoam = mix(color(0x52402e), color(0x7c654a), loamN.mul(0.58).add(loamClod.mul(0.42)));
    loamMat.colorNode = mix(darkLoam, loamPbr.diff.mul(vec3(0.88, 0.78, 0.64)), float(0.58))
      .mul(float(0.70).add(loamPbr.ao.mul(0.36)));
    const edgeU = uvL.x.min(float(1.0).sub(uvL.x));
    const edgeV = uvL.y.min(float(1.0).sub(uvL.y));
    const edgeFeath = smoothstep(float(0.02), float(0.18), edgeU.min(edgeV).add(loamN.sub(0.5).mul(0.09)));
    loamMat.opacityNode = edgeFeath.mul(0.92);
    loamMat.normalNode = transformNormalByViewMatrix(perturbWorldNormal(normalWorldGeometry, loamPbr.normalDelta, 1.25), cameraViewMatrix);
    loamMat.roughnessNode = float(0.94);

    for (const [vx0, vx1, vz0, vz1, nm] of [
      [-698, -592, -894, -836, 'kerameikos-vineyard-loam-main'],
      [-814, -776, -850, -820, 'kerameikos-vineyard-loam-west'],
    ]) {
      const lm = new THREE.Mesh(buildDrapedGroundPatch(vx0, vx1, vz0, vz1, 10, 8, 0.115, 0.08), loamMat);
      lm.name = nm;
      declareRole(lm,{contact:'agora'});
      lm.castShadow = false; lm.userData.castShadow = false; lm.receiveShadow = true;
      g.add(lm);
    }
  }
  g.traverse(o=>{if(o.isMesh)standable(o)});
  for (const mesh of g.children) if (mesh.isMesh) declareRole(mesh, { contact: 'agora' });
  return g;
}

/**
 * Build a solid, terrain-grounded, strictly ergonomic Classical Greek dressed-limestone stair flight
 * along polyline `pts`:
 * - Guaranteed ergonomic risers strictly in `[0.17, 0.20]m` and treads strictly in `[0.34, 0.42]m`
 *   (grouping moderate hillside slopes into rhythmic ergonomic step flights separated by flush landings!).
 * - Grounded chamfered cheek curbs extending `>= 0.85m` (`> 0.65m`) below lowest cross-slope terrain.
 * - Smooth beveled flush entry & exit landing aprons (`<= 0.04m` edge lip, ZERO air gaps or jutting ends!).
 * - All geometry non-indexed with verified outward normals & meter-scaled UVs (`0` WebGPU warnings).
 */
function buildErgonomicStairFlightGeometry(pts, width = 3.6, opts = {}) {
  const {
    renderedSlope = null,
    obstacles = null,
    entryHeight = -Infinity,
    level = false,
    exitSurface = null,
    maxGrade = null,
    baseYOff = 0.085,
    cheekHeight = 0.22,
    cheekWidth = 0.36,
    cheekBury = 0.85,
    audit = null,
  } = opts;

  if (!pts || pts.length < 2) return null;

  // 1. Dense arc-length resampling (every 0.25m) with cross-slope terrain sampling
  const dense = densifyPolyline(pts, 0.25);
  const nD = dense.length;
  if (nD < 2) return null;

  const stations = [];
  const hw = width * 0.5;
  let totalLen = 0;
  for (let i = 0; i < nD; i++) {
    const [x, z] = dense[i];
    if (i > 0) totalLen += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(nD - 1, i + 1)];
    let tx = next[0] - prev[0];
    let tz = next[1] - prev[1];
    const tLen = Math.hypot(tx, tz) || 1;
    tx /= tLen; tz /= tLen;
    const rx = -tz, rz = tx; // right-handed +right = forward × up

    const yC = heightAt(x, z);
    const yL = heightAt(x - rx * (hw + cheekWidth), z - rz * (hw + cheekWidth));
    const yR = heightAt(x + rx * (hw + cheekWidth), z + rz * (hw + cheekWidth));
    let yMinCross = Math.min(yC, yL, yR);
    let yTarget = Math.max(yC, (yL + yR) * 0.5) + baseYOff;
    if(renderedSlope){
      // On the south cliff the high side can fall between DEM samples.
      // Check the entire tread, using both the visible rock and the
      // walker's underlying elevation. Keep the flank buried on both sides.
      for(let j=-5;j<=5;j++){
        const lat=Math.abs(j)===5?Math.sign(j)*(hw+cheekWidth):hw*j*.25;
        const u=x+rx*lat,v=z+rz*lat,y=renderedSlope(u,v);
        yMinCross=Math.min(yMinCross,y);
        if(Math.abs(j)<=4)yTarget=Math.max(yTarget,Math.max(y,heightAt(u,v))+baseYOff);
      }
    }
    stations.push({ s: totalLen, x, z, tx, tz, rx, rz, yC, yL, yR, yMinCross, yTarget });
  }
  if (totalLen < 2.2) return null;

  // 2-pass gentle smoothing of interior yTarget to suppress tiny DEM grid jitter while keeping exact flush endpoints
  for (let pass = 0; pass < 2; pass++) {
    const sm = stations.map((st) => st.yTarget);
    for (let i = 1; i < stations.length - 1; i++) {
      sm[i] = stations[i - 1].yTarget * 0.25 + stations[i].yTarget * 0.5 + stations[i + 1].yTarget * 0.25;
    }
    for (let i = 1; i < stations.length - 1; i++) stations[i].yTarget = sm[i];
  }

  if(maxGrade){
    if(level)for(const a of stations)if(a.s<1.2)a.yTarget-=.08*(1-a.s/1.2);
    stations[0].yTarget=level?entryHeight+.02:Math.max(entryHeight+.048,stations[0].yTarget);
    // Anticipate the rock bulge below the theatre rim. The masonry
    // retaining cheeks carry the fill on the downhill side.
    for(const path of [stations,[...stations].reverse()]){
      let prev;
      for(const a of path){
        if(prev)a.yTarget=Math.max(a.yTarget,prev.yTarget-maxGrade*Math.abs(a.s-prev.s));
        prev=a;
      }
    }
  }
  const sampleAt = (sQuery) => {
    const sq = Math.max(0, Math.min(totalLen, sQuery));
    let lo = 0, hi = stations.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (stations[mid].s <= sq) lo = mid;
      else hi = mid;
    }
    const a = stations[lo], b = stations[hi];
    const span = Math.max(1e-6, b.s - a.s);
    const t = (sq - a.s) / span;
    let tx = a.tx + (b.tx - a.tx) * t;
    let tz = a.tz + (b.tz - a.tz) * t;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    const rx = -tz, rz = tx;
    return {
      s: sq,
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      tx, tz, rx, rz,
      yC: a.yC + (b.yC - a.yC) * t,
      yL: a.yL + (b.yL - a.yL) * t,
      yR: a.yR + (b.yR - a.yR) * t,
      yMinCross: Math.min(a.yMinCross, b.yMinCross),
      yTarget: a.yTarget + (b.yTarget - a.yTarget) * t,
    };
  };

  // Non-indexed mesh accumulator with verified outward winding & meter-scaled UVs
  const pos = [];
  const uvs = [];
  const pushQuad = (a, b, c, d, ua, ub, uc, ud) => {
    pos.push(
      a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
      a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2],
    );
    uvs.push(
      ua[0], ua[1], ub[0], ub[1], uc[0], uc[1],
      ua[0], ua[1], uc[0], uc[1], ud[0], ud[1],
    );
  };

  const emitStoneSlab = (s0, s1, yTop0, yTop1, halfW, buryExtra = 0.85, nosingFwd = 0, fall = 0) => {
    const st0 = sampleAt(s0);
    const st1 = sampleAt(s1);
    const yBot = Math.min(st0.yMinCross, st1.yMinCross) - buryExtra;
    const p = (st, lat, py) => [st.x + st.rx * lat, py, st.z + st.rz * lat];

    if(renderedSlope){
      const start=nosingFwd<0?sampleAt(s0-.022):st0;
      const end=nosingFwd>0?sampleAt(s1+.022):st1;
      dressedTread(pushQuad,start,end,yTop0,yTop1,halfW,nosingFwd,fall);
      // Leave the backing below the individual flags on twisted aprons.
      const bed=fall ? .021 : .014;
      yTop0-=bed;
      yTop1-=bed;
    }
    const L0T = p(st0, -halfW, yTop0), R0T = p(st0, halfW, yTop0);
    const L1T = p(st1, -halfW, yTop1-halfW*fall), R1T = p(st1, halfW, yTop1+halfW*fall);
    const L0B = p(st0, -halfW, yBot),  R0B = p(st0, halfW, yBot);
    const L1B = p(st1, -halfW, yBot),  R1B = p(st1, halfW, yBot);

    const wM = halfW * 2;
    const lM = Math.max(0.05, s1 - s0);
    const h0 = Math.max(0.1, yTop0 - yBot);
    const h1 = Math.max(0.1, yTop1 - yBot);
    const v0 = s0 * 0.5, v1 = s1 * 0.5;

    // Top (+Y), Start (-fwd), End (+fwd), Left (-right), Right (+right)
    if(fall){
      let near=L0T,far=L1T;
      for(let j=1;j<=6;j++){
        const u=wM*j/12,v=u-wM/12,lat=2*u-halfW;
        const a=p(st0,lat,yTop0),b=p(st1,lat,yTop1+lat*fall);
        pushQuad(near,a,b,far,[v,v0],[u,v0],[u,v1],[v,v1]);
        near=a;
        far=b;
      }
    }else pushQuad(L0T, R0T, R1T, L1T, [0, v0], [wM * 0.5, v0], [wM * 0.5, v1], [0, v1]);
    pushQuad(L0B, R0B, R0T, L0T, [0, 0], [wM * 0.5, 0], [wM * 0.5, h0 * 0.5], [0, h0 * 0.5]);
    pushQuad(R1B, L1B, L1T, R1T, [0, 0], [wM * 0.5, 0], [wM * 0.5, h1 * 0.5], [0, h1 * 0.5]);
    pushQuad(L1B, L0B, L0T, L1T, [v1, 0], [v0, 0], [v0, h0 * 0.5], [v1, h1 * 0.5]);
    pushQuad(R0B, R1B, R1T, R0T, [v0, 0], [v1, 0], [v1, h1 * 0.5], [v0, h0 * 0.5]);

    // Optional subtle dressed stone nosing cap (2.2cm overhang, 5.5cm thick) on step treads
    if (nosingFwd !== 0&&!renderedSlope) {
      const capH = 0.055;
      const n0 = nosingFwd < 0 ? Math.max(0, s0 - 0.022) : s0;
      const n1 = nosingFwd > 0 ? Math.min(totalLen, s1 + 0.022) : s1;
      const stN0 = sampleAt(n0), stN1 = sampleAt(n1);
      const nw = halfW + 0.015;
      const cL0T = p(stN0, -nw, yTop0 + 0.004), cR0T = p(stN0, nw, yTop0 + 0.004);
      const cL1T = p(stN1, -nw, yTop1 + 0.004), cR1T = p(stN1, nw, yTop1 + 0.004);
      const cL0B = p(stN0, -nw, yTop0 - capH),  cR0B = p(stN0, nw, yTop0 - capH);
      const cL1B = p(stN1, -nw, yTop1 - capH),  cR1B = p(stN1, nw, yTop1 - capH);
      if (nosingFwd < 0) {
        pushQuad(cL0B, cR0B, cR0T, cL0T, [0, 0], [wM * 0.5, 0], [wM * 0.5, 0.08], [0, 0.08]);
      } else {
        pushQuad(cR1B, cL1B, cL1T, cR1T, [0, 0], [wM * 0.5, 0], [wM * 0.5, 0.08], [0, 0.08]);
      }
      pushQuad(cL0T, cR0T, cR1T, cL1T, [0, n0 * 0.5], [wM * 0.5, n0 * 0.5], [wM * 0.5, n1 * 0.5], [0, n1 * 0.5]);
    }
    return lM;
  };

  // Profile envelope points `{ s, yTop }` for continuous grounded cheek curbs
  const profile = [];

  // 2. Smooth flush beveled entry apron landing (s = 0 -> entryLen)
  const entryLen = Math.min(1.25, totalLen * 0.15);
  const exitLen = Math.min(1.25, totalLen * 0.15);
  const sMax = totalLen - exitLen;
  const stStart = sampleAt(0);
  const stEntryEnd = sampleAt(entryLen);
  const yStartFlush = stStart.yTarget - 0.025; // sits flush into road ribbon / terrain (ZERO lip!)
  let curY = stEntryEnd.yTarget;
  // Clamp entry apron vertical ramp to <= 0.14m so entry is always silky smooth
  if (Math.abs(curY - yStartFlush) > 0.14) {
    curY = yStartFlush + Math.sign(curY - yStartFlush) * 0.14;
  }
  emitStoneSlab(0, entryLen, yStartFlush, curY, hw, cheekBury, 0);
  profile.push({ s: 0, yTop: yStartFlush }, { s: entryLen, yTop: curY });

  // 3. Step-and-landing ergonomic flight generator (riser strictly in [0.17, 0.20]m, tread strictly in [0.34, 0.42]m!)
  let curS = entryLen;
  let stepsInBurst = 0;
  const maxBurst = 6;
  let flightSteps = 0;

  while (curS < sMax - 0.34) {
    const remS = sMax - curS;
    const lookS = Math.min(sMax, curS + 0.38);
    const stLook = sampleAt(lookS);
    const delta = stLook.yTarget - curY;
    const farS = Math.min(sMax, curS + Math.min(remS, 2.0));
    const localSlope = Math.abs(sampleAt(farS).yTarget - curY) / Math.max(0.38, farS - curS);

    const forceRestLanding = stepsInBurst >= maxBurst && localSlope < 0.40 && remS >= 1.15;
    const needsStep = !forceRestLanding && Math.abs(delta) >= 0.17;

    if (needsStep) {
      const sign = delta >= 0 ? 1 : -1;
      // Strictly ergonomic riser [0.17, 0.20]m and tread [0.34, 0.42]m!
      const riser = Math.max(0.17, Math.min(0.20, Math.abs(delta) > 0.20 ? 0.195 : Math.abs(delta)));
      let tread = Math.abs(delta) > 0.20 ? 0.35 : 0.38;
      // Cleanly absorb near-end remainder within [0.34, 0.42] to prevent tiny sliver steps
      if (remS < 0.72 && remS >= 0.34) {
        tread = Math.max(0.34, Math.min(0.42, remS));
      }
      const nextS = Math.min(sMax, curS + tread);
      const actualTread = nextS - curS;
      if (actualTread < 0.34) break;
      const newY = curY + sign * riser;

      // Subtle nosing overhangs the exposed riser face (start face when ascending, end face when descending)
      emitStoneSlab(curS, nextS, newY, newY, hw, cheekBury, sign > 0 ? -1 : 1);
      profile.push({ s: curS, yTop: Math.max(curY, newY) }, { s: nextS, yTop: newY });

      if (audit) {
        audit.steps++;
        audit.minRiser = Math.min(audit.minRiser, riser);
        audit.maxRiser = Math.max(audit.maxRiser, riser);
        audit.minTread = Math.min(audit.minTread, actualTread);
        audit.maxTread = Math.max(audit.maxTread, actualTread);
      }
      curY = newY;
      curS = nextS;
      stepsInBurst++;
      flightSteps++;
    } else {
      // Flush dressed-stone resting landing slab until terrain changes by >= 0.17m (max 1.35m per slab)
      let landEnd = Math.min(sMax, curS + 0.44);
      const maxLandS = Math.min(sMax, curS + 1.35);
      while (landEnd < maxLandS) {
        const probeS = Math.min(maxLandS, landEnd + 0.18);
        if (Math.abs(sampleAt(probeS).yTarget - curY) >= 0.175) break;
        landEnd = probeS;
      }
      if (landEnd - curS < 0.10) break;
      // Allow a tiny <= 3.0% drainage pitch on long flat landings so gentle slopes stay flush with earth
      const landDelta = sampleAt(landEnd).yTarget - curY;
      const maxGentle = (landEnd - curS) * 0.03;
      const yLandEnd = curY + Math.max(-maxGentle, Math.min(maxGentle, landDelta));
      emitStoneSlab(curS, landEnd, curY, yLandEnd, hw, cheekBury, 0);
      profile.push({ s: landEnd, yTop: yLandEnd });
      curY = yLandEnd;
      curS = landEnd;
      stepsInBurst = 0;
    }
  }

  // 4. Smooth flush beveled exit landing apron (curS -> totalLen), inserting 1 ergonomic step if needed!
  const stEnd = sampleAt(totalLen);
  // Use both corners of the lower path. The high-side allowance for a
  // level tread would otherwise carry through to a 28 cm step into soil.
  const edge=lat=>exitSurface(stEnd.x+stEnd.rx*lat,stEnd.z+stEnd.rz*lat);
  const fall=exitSurface?(edge(hw)-edge(-hw))/width:0;
  const yEndFlush=exitSurface?Math.max(...[-hw,0,hw].map(w=>edge(w)-w*fall))+.059:stEnd.yTarget-.025;
  let remExit = totalLen - curS;
  while (Math.abs(yEndFlush - curY) >= 0.17 && remExit >= (exitSurface ? .36 : .72)) {
    const sign = yEndFlush >= curY ? 1 : -1;
    let riser = Math.max(0.17, Math.min(0.20, Math.abs(yEndFlush - curY)));
    if(exitSurface&&sign<0){
      const {x,z,rx,rz}=sampleAt(curS);
      const high=Math.max(...[-hw,0,hw].map(w=>exitSurface(x+rx*w,z+rz*w)));
      riser=Math.min(riser,curY-high-.025);
      // A tread would intersect the gravel here. Carry the landing
      // forward until a full riser clears the high side of the path.
      if(riser<.17){
        if(remExit<.72)break;
        emitStoneSlab(curS,curS+.36,curY,curY,hw,cheekBury);
        curS+=.36;
        profile.push({s:curS,yTop:curY});
        remExit=totalLen-curS;
        continue;
      }
      // Once we can return to the trail at its natural pitch, pitch
      // the remaining flags directly from the foot of the last riser.
      if(curY-riser-yEndFlush<=.26*remExit||remExit<.72){
        curY-=riser;
        profile.push({s:curS,yTop:curY});
        if(audit){
          audit.steps++;
          audit.minRiser=Math.min(audit.minRiser,riser);
          audit.maxRiser=Math.max(audit.maxRiser,riser);
        }
        break;
      }
    }
    const tread = 0.36;
    const nextS = curS + tread;
    const newY = curY + sign * riser;
    emitStoneSlab(curS, nextS, newY, newY, hw, cheekBury, sign > 0 ? -1 : 1);
    profile.push({ s: curS, yTop: Math.max(curY, newY) }, { s: nextS, yTop: newY });
    if (audit) {
      audit.steps++;
      audit.minRiser = Math.min(audit.minRiser, riser);
      audit.maxRiser = Math.max(audit.maxRiser, riser);
      audit.minTread = Math.min(audit.minTread, tread);
      audit.maxTread = Math.max(audit.maxTread, tread);
    }
    curY = newY;
    curS = nextS;
    remExit = totalLen - curS;
    flightSteps++;
  }
  if (totalLen - curS > 0.08) {
    emitStoneSlab(curS, totalLen, curY, yEndFlush, hw, cheekBury, 0, fall);
    profile.push({ s: totalLen, yTop: yEndFlush });
  }
  if (flightSteps === 0) return null;

  // 5. Continuous Grounded Chamfered Limestone Cheek Curbs on BOTH sides (extending >= -0.85m into terrain!)
  //    Smoothly taper cheekHeight to 0.0m over entry/exit aprons so there are ZERO jutting ends!
  const nCheekSegs = Math.max(6, Math.ceil(totalLen / 1.1));
  const evalProfileTop = (sq) => {
    for (let i = 0; i < profile.length - 1; i++) {
      if (sq >= profile[i].s && sq <= profile[i + 1].s) {
        const span = Math.max(1e-5, profile[i + 1].s - profile[i].s);
        const t = (sq - profile[i].s) / span;
        return profile[i].yTop + (profile[i + 1].yTop - profile[i].yTop) * t;
      }
    }
    return profile[profile.length - 1].yTop;
  };
  const cheekStations = [];
  for (let i = 0; i <= nCheekSegs; i++) {
    const s = (i / nCheekSegs) * totalLen;
    const st = sampleAt(s);
    const taperIn = Math.min(1, s / Math.max(0.6, entryLen));
    const taperOut = Math.min(1, (totalLen - s) / Math.max(0.6, exitLen));
    const endTaper = Math.min(taperIn, taperOut);
    const yStepEnv = evalProfileTop(s);
    const tall=maxGrade?Math.min(.58,Math.max(0,.35*(yStepEnv-st.yMinCross-.58))):0;
    const yCheekTop = exitSurface && i===nCheekSegs ?
      yEndFlush+Math.abs(fall)*(hw+cheekWidth)+.031 :
      Math.max(yStepEnv + (cheekHeight+tall) * endTaper, st.yTarget + 0.02);
    cheekStations.push({ st, yTop: yCheekTop, s });
  }

  for (const side of [-1, 1]) {
    const cCenterLat = side * (hw + cheekWidth * 0.48);
    const cHalfW = cheekWidth * 0.5;
    const bev = Math.min(0.055, cheekWidth * 0.18);
    const latIn = cCenterLat - cHalfW;
    const latInB = latIn + bev;
    const latOutB = cCenterLat + cHalfW - bev;
    const latOut = cCenterLat + cHalfW;

    for (let i = 0; i < cheekStations.length - 1; i++) {
      const a = cheekStations[i], b = cheekStations[i + 1];
      const yBotA = Math.min(a.st.yMinCross, side < 0 ? a.st.yL : a.st.yR) - cheekBury;
      const yBotB = Math.min(b.st.yMinCross, side < 0 ? b.st.yL : b.st.yR) - cheekBury;
      const pt = (cs, lat, py) => [cs.st.x + cs.st.rx * lat, py, cs.st.z + cs.st.rz * lat];
      if(obstacles)obstacles.push(stoneObstacle(pt(a,cCenterLat,a.yTop),pt(b,cCenterLat,b.yTop),
        Math.min(yBotA,yBotB),cHalfW,'peripatos:stair-wall'));
      const yShA = a.yTop - 0.05;
      const yShB = b.yTop - 0.05;

      const pA = [
        pt(a, latIn, yBotA), pt(a, latIn, yShA), pt(a, latInB, a.yTop),
        pt(a, latOutB, a.yTop), pt(a, latOut, yShA), pt(a, latOut, yBotA),
      ];
      const pB = [
        pt(b, latIn, yBotB), pt(b, latIn, yShB), pt(b, latInB, b.yTop),
        pt(b, latOutB, b.yTop), pt(b, latOut, yShB), pt(b, latOut, yBotB),
      ];
      const uProf = [0.0, 0.25, 0.35, 0.65, 0.75, 1.0];
      const vA = a.s * 0.5, vB = b.s * 0.5;
      for (let k = 0; k < 5; k++) {
        // Check outward normal along profile from latIn (-right) -> top (+Y) -> latOut (+right):
        // Segment k goes from p[k] -> p[k+1]; (p[k+1]-p[k]) × (+forward) points outward!
        pushQuad(pA[k], pA[k + 1], pB[k + 1], pB[k], [uProf[k], vA], [uProf[k + 1], vA], [uProf[k + 1], vB], [uProf[k], vB]);
      }
      // Cap start & end faces of cheek curb cleanly
      if (i === 0) {
        pushQuad(pA[0], pA[5], pA[4], pA[1], [0, 0], [0.4, 0], [0.4, 0.5], [0, 0.5]);
        pushQuad(pA[1], pA[4], pA[3], pA[2], [0, 0.5], [0.4, 0.5], [0.35, 0.6], [0.05, 0.6]);
      }
      if (i === cheekStations.length - 2) {
        pushQuad(pB[5], pB[0], pB[1], pB[4], [0, 0], [0.4, 0], [0.4, 0.5], [0, 0.5]);
        pushQuad(pB[4], pB[1], pB[2], pB[3], [0, 0.5], [0.4, 0.5], [0.35, 0.6], [0.05, 0.6]);
      }
    }
  }

  if (audit) {
    audit.flights++;
    audit.minCheekBury = Math.min(audit.minCheekBury, cheekBury);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

// A flight is laid along one straight line. Divide a bending climb where
// it leaves that line by more than half a metre.
function straightRuns(run){
  const [x,z]=run[0],[u,v]=run.at(-1),l=Math.hypot(u-x,v-z);
  const off=run.map(([a,b])=>Math.abs((a-x)*(v-z)-(b-z)*(u-x))/l),most=Math.max(...off);
  if(run.length<5||most<.5)return [run];
  const i=Math.max(2,Math.min(run.length-3,off.indexOf(most)));
  return [...straightRuns(run.slice(0,i+1)),...straightRuns(run.slice(i))];
}

// The steps are cut from the same limestone as the paved lanes and are drawn
// with its shader (street-surface.js): a tone for every block, rubbed treads,
// earth against the foot of each riser.
function stoneOfSteps(g){
  const uv=g.attributes.uv,chart=g.attributes.stepProfile,n=uv.count,color=new Float32Array(3*n),wear=new Float32Array(2*n);
  for(let i=0;i<n;i++){
    // `down` is the drop below the tread: 0 on top, 6 mm at the arris.
    const cut=chart.getX(i)||chart.getY(i)||chart.getZ(i),down=chart.getY(i),block=cut?Math.floor(uv.getY(i)*1.74):0;
    const h=Math.abs(Math.sin(block*12.9898+3.1)*43758.5453)%1,w=Math.abs(Math.sin(block*4.1414+1.7)*23421.631)%1,v=.84+.32*h;
    color.set([.41*v*(1.02+.05*w),.352*v,.272*v*(1.02-.10*w)],3*i);
    // For a step: where along its block, and 3 less the drop (street-surface.js, `hewn`).
    if(cut){wear[2*i]=(uv.getY(i)*1.74-block-.12)/.51;wear[2*i+1]=3-down}
    else{wear[2*i]=.62;wear[2*i+1]=1}
  }
  g.setAttribute('color',new THREE.BufferAttribute(color,3));
  g.setAttribute('uv',new THREE.BufferAttribute(wear,2));
  return declareFinish(new THREE.MeshStandardMaterial({name:'stone:street-steps',vertexColors:true,roughness:.86}),{kind:'stone',variant:'streetStone',tinted:true});
}

/**
 * Build continuous, grounded, strictly ergonomic weathered-limestone stair flights (`0.17–0.20m` risers ×
 * `0.34–0.42m` treads, `-0.85m` cheek curbs, smooth flush entry/exit landings) on every sloped city street
 * (Peripatos, Melite, Koile, South Slope, Acropolis approaches), strictly clear of road junctions!
 */
function buildSteepRoadStairs(roads) {
  const g = new THREE.Group();
  g.name = 'athens-steep-road-stairs';
  const flightGeos = [];
  const audit = { flights: 0, steps: 0, minRiser: 99, maxRiser: 0, minTread: 99, maxTread: 0, minCheekBury: 99 };

  for (const road of ANCIENT_ROADS) {
    if (road.interurban) continue;
    const otherRoads = ANCIENT_ROADS.filter((r) => r.id !== road.id);
    const dense = densifyPolyline(road.pts, 3.2);
    const minSlope = road.style === 'lane' ? 0.145 : 0.165;
    const stairW = Math.min(road.width * 0.86, 6.4);
    const parts=roadParts(road);
    if(parts.steps==='sanctuary'){
      flightGeos.push(...sanctuaryStairs(roads,road,audit));
      continue;
    }
    if(parts.steps==='gravel')continue;
    if(parts.steps==='climb')flightGeos.push(climbStones(road,audit));

    // Group contiguous steep, junction-free segments into unbroken multi-point stair runs
    const runs = [];
    let curRun = [];
    const isBlockedPoint = (sx, sz) => {
      // The western collector crosses the Eridanos obliquely. Stop
      // short of the stone ramp and its edge blocks on both banks.
      if(road.id===RING_CROSSING.road){
        const {yaw,x,z,ramps}=RING_CROSSING;
        const v=(sx-x)*Math.sin(yaw)+(sz-z)*Math.cos(yaw);
        const toe=ANCIENT_STREAMS.eridanos.width*.5+.9+ramps[v>0?1:0];
        if(Math.abs(v)<toe+road.width*.5)return true;
      }
      if(isLevel(road,sx,sz))return true;
      // Keep clear of Theatre/Odeion Sanctuary court & Propylaea monumental ramp
      if (sx > 60 && sx < 215 && sz > 110 && sz < 195) return true;
      if (sx > -205 && sx < -158 && sz > -34 && sz < -4) return true;
      for (let r = 0; r < otherRoads.length; r++) {
        if (distToPolyline2D(sx, sz, otherRoads[r].pts) < roadWidthAt(otherRoads[r],sx,sz) * 0.5 + 5.8) return true;
      }
      return false;
    };

    for (let i = 0; i < dense.length - 1; i++) {
      const [x0, z0] = dense[i];
      const [x1, z1] = dense[i + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      if (segLen < 0.5) continue;
      const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
      const slope = Math.abs(heightAt(x1, z1) - heightAt(x0, z0)) / segLen;
      const valid = slope >= minSlope && !isBlockedPoint(mx, mz) && !isBlockedPoint(x0, z0) && !isBlockedPoint(x1, z1);
      if (valid) {
        if (!curRun.length) curRun.push([x0, z0]);
        curRun.push([x1, z1]);
      } else {
        if (curRun.length >= 2) runs.push(curRun);
        curRun = [];
      }
    }
    if (curRun.length >= 2) runs.push(curRun);

    for (const run of runs.flatMap(straightRuns)) {
      const width = parts.stepWidth ?? (road.northNeck ? Math.min(...run.map(([x,z])=>roadWidthAt(road,x,z)*.86)) : stairW);
      if(parts.steps==='cartway'){
        const flight=cartwaySteps(roads,road,run,audit);
        if(flight)flightGeos.push(flight);
        continue;
      }
      // Roads tilt sideways as well as uphill. Every flight follows the
      // finished road across its width, so no end of a step is buried.
      const flight=fullWidthSteps(roads,road,run,width,audit);
      if(!flight)continue;
      (audit.fullWidth??=[]).push({road:road.id,width,run});
      const {treads,cheek}=flight;
      flightGeos.push(treads);
      for(const side of [-1,1])flightGeos.push(buildCurbWallRibbonGeometry([run[0],run.at(-1)],{
        lateralOffset:side*(width*.5+.14),curbWidth:.28,stepM:.62,stairTop:cheek,buryDepth:.85,
      }));
    }
  }

  g.userData.stairAudit = audit;
  if (!flightGeos.length) return g;

  // Give the other flights a neutral profile so that all can share
  // this walkable draw and the same shadow and visibility decisions.
  for(const geometry of flightGeos)if(!geometry.attributes.stepProfile){
    geometry.setAttribute('stepProfile',new THREE.BufferAttribute(
      new Float32Array(4*geometry.attributes.position.count),4));
  }
  const merged = flightGeos.length === 1 ? flightGeos[0] : mergeGeometries(flightGeos, false);
  const mesh = new THREE.Mesh(merged, stoneOfSteps(merged));
  mesh.name = 'athens-steep-road-stairs-mesh';
  declareRole(mesh,{runs:'strip'});
  mesh.userData.surveyLift = 3; // includes treads on the retained northern rim
  mesh.userData.fullWidth = audit.fullWidth ?? [];
  mesh.castShadow = false;
  mesh.userData.castShadow = false;
  mesh.userData.walkable = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

// Keep each continuous channel wall intact. Group the loose stones by
// distance along the watercourse, so the two rivers on opposite sides of
// the city don't share a single frustum test. Positions stay in world metres.
export function streamBankSections(iliStage=ilissosLevel) {
  const sections = [];
  let parts = [];
  function finishSection(dressedBank=false) {
    if (!parts.length) return;
    const geometry = mergeGeometries(parts, false);
    geometry.userData.dressedBank=dressedBank;
    geometry.computeBoundingSphere();
    sections.push(geometry);
    parts = [];
  }
  const crossingRoads = ANCIENT_ROADS.filter((r) => !r.interurban);

  // The collector spans both banks. Carry the masonry and water through
  // the opening on the same grid so the two ribbons turn together.
  const eridanos = ANCIENT_STREAMS.eridanos;
  // Both crossings of the collector have a deck. Keep the banks
  // continuous below them, closing at the mouths of the covered reach.
  const bankCuts=crossingRoads.filter(r=>r.id!=='panathenaic_way'&&
    r.id!==RING_CROSSING.road);
  const eriRuns=walledChannel(splitPolylineExcludingRoads(eridanos.pts,bankCuts,-1.2,2.0));
  const eridanosLevel=eridanosBed().stage;
  for (const run of eriRuns) {
    for (const side of [-1, 1]) {
      parts.push(buildCurbWallRibbonGeometry(run, {
        lateralOffset: side * (eridanos.width * 0.5 + 0.42),
        waterLevel: eridanosLevel,
        curbWidth: 0.96,
        heightAbove: 0.82,
        buryDepth: 2.20,
        stepM: 2.4,
      }));
    }
    finishSection(true);
  }

  const boulderPlaced = [];
  // The primitive has a separate vertex at every face corner, including
  // the longitude seam. Weld the two source forms once, displace the
  // shared points, then restore the per-corner UVs for the merged banks.
  const forms = [];
  function riverBoulder(radius, detail, seed) {
    if (!forms[detail]) {
      const rock = new THREE.IcosahedronGeometry(1, detail);
      const uv = rock.attributes.uv;
      rock.deleteAttribute('normal').deleteAttribute('uv');
      forms[detail] = { form: mergeVertices(rock), uv };
    }
    const {form,uv} = forms[detail];
    const geo = form.clone().scale(radius,radius,radius);
    const pos = geo.attributes.position;
    for (let vi = 0; vi < pos.count; vi++) {
      const vx = pos.getX(vi), vy = pos.getY(vi), vz = pos.getZ(vi);
      // Smooth water-worn displacement (<= 0.14 so zero self-intersecting dark polygon folds on W07 river boulders!)
      const disp = 1.0 + 0.13 * Math.sin(vx * 6.1 + seed) * Math.cos(vz * 5.7 - seed * 0.7) + 0.08 * Math.sin(vy * 7.5 + vx * 4.4 + seed * 1.3);
      pos.setXYZ(vi, vx * disp, vy * disp, vz * disp);
    }
    geo.computeVertexNormals();
    return geo.toNonIndexed().setAttribute('uv',uv);
  }

  // Measure the damp lower face against the river and the darker foot
  // against the gravel. Spherical UVs have no relation to either level.
  function bankStain(geo,bed,water,seed){
    const p=geo.attributes.position,colors=new Uint8Array(p.count*3);
    const tone=.767+.135*Math.sin(seed*1.83),warmth=.049*Math.sin(seed*4.23);
    for(let i=0;i<p.count;i++){
      const y=p.getY(i);
      const dry=THREE.MathUtils.smoothstep(y-water,-.025,.22);
      const grit=THREE.MathUtils.smoothstep(y-bed,-.03,.16);
      const value=255*tone*(.53+.47*dry)*(.69+.31*grit);
      colors[3*i]=Math.round(value*(.83+.17*dry+warmth));
      colors[3*i+1]=Math.round(value);
      colors[3*i+2]=Math.round(value*(.90+.15*dry-warmth));
    }
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3,true));
  }

  // Organic angular mossy river-stone clusters tucked strictly along Eridanos embankment corners (ZERO smooth mid-stream potatoes!)
  const boulderPts = densifyPolyline(eridanos.pts, 6.2);
  for (let i = 0; i < boulderPts.length - 1; i++) {
    if (i % 32 === 0) finishSection();
    const [bx, bz] = boulderPts[i];
    if (bx < -760 || bx > -250 || coveredChannel(bx)) continue;
    let onRoad = false;
    for (let r = 0; r < crossingRoads.length; r++) {
      if (distToPolyline2D(bx, bz, crossingRoads[r].pts) < crossingRoads[r].width * 0.5 + 2.4) {
        onRoad = true;
        break;
      }
    }
    if (onRoad) continue;
    const [nx0, nz0] = boulderPts[i + 1];
    const len = Math.hypot(nx0 - bx, nz0 - bz) || 1;
    const rx = -(nz0 - bz) / len, rz = (nx0 - bx) / len;
    const tx = (nx0 - bx) / len, tz = (nz0 - bz) / len;
    const h = Math.sin(i * 27.3 + bx * 0.19) * 43758.5453;
    const r1 = h - Math.floor(h);
    const h2 = Math.sin(i * 53.7 + bz * 0.23) * 43758.5453;
    const r2 = h2 - Math.floor(h2);
    if (r1 < 0.52) continue;
    const side = (r2 > 0.5 ? 1 : -1);
    const nRocks = r1 > 0.78 ? 3 : 2;
    for (let c = 0; c < nRocks; c++) {
      const ch = Math.sin(i * 19.1 + c * 41.7) * 43758.5453;
      const rc = ch - Math.floor(ch);
      // Hug right against the wet inner stone masonry wall (`eridanos.width * 0.5 - 0.14..0.38`)
      const off = eridanos.width * 0.5 - 0.12 - rc * 0.28;
      // At the Panathenaic outlet the first stones sit below the bend,
      // downstream of the pier and its projecting coping.
      const along = (c - 1) * 0.65 + (rc - 0.5) * 0.45 + (coveredChannel(bx+2.75)?3.75:0);
      const px = bx + rx * side * off + tx * along;
      const pz = bz + rz * side * off + tz * along;
      const py = atticaGround(px, pz) + 0.08;
      const rad = (c === 0 ? 0.34 : 0.16 + rc * 0.14);
      const seed=i*3.7+c*11.3;
      const bGeo = riverBoulder(rad, 1, seed);
      bGeo.scale(1.08 + rc * 0.42, 0.46 + r1 * 0.26, 0.84 + r2 * 0.38);
      bGeo.rotateY((r1 + c * 0.43) * Math.PI * 2);
      bGeo.rotateX((rc - 0.5) * 0.35);
      bGeo.translate(px, py, pz);
      bankStain(bGeo,py,eridanosLevel(px),seed);
      parts.push(bGeo);
      boulderPlaced.push({ x: px, z: pz, r: rad * 1.4 });
    }
  }

  // Loose Ilissos limestone. Keep the same station breaks used by
  // visibility filtering, including when a whole stretch has no rocks.
  let previous=-1;
  for(const {x,z,rad,sx,sy,sz,ry,rz,seed,distance,section} of ilissosBoulders()){
    if(section!==previous)finishSection();
    previous=section;
    const y=atticaGround(x,z)+.01;
    const rock=riverBoulder(rad,2,seed);
    rock.scale(sx,sy,sz).rotateY(ry).rotateZ(rz).translate(x,y,z);
    bankStain(rock,y,iliStage(distance),seed);
    parts.push(rock);
    boulderPlaced.push({x,z,r:rad*1.4});
  }

  finishSection();
  return {sections, boulderPlaced};
}

function buildStreamEmbankments(river) {
  const g = new THREE.Group();
  g.name = 'athens-stream-embankments';
  const mossyBankMat = createMossyBankMaterial();
  const dressed = createMossyBankMaterial(channelJoints());
  // The seated ribbon also includes the two transitions to the outer
  // basin. Its longitudinal coordinate advances one unit per ten metres.
  const {position,uv:chart}=river.attributes;
  let k=0;
  const {sections, boulderPlaced} = streamBankSections(distance=>{
    const u=distance*.1;
    while(k+4<position.count&&chart.getY(k+2)<u)k+=2;
    while(k>0&&chart.getY(k)>u)k-=2;
    const t=THREE.MathUtils.clamp((u-chart.getY(k))/(chart.getY(k+2)-chart.getY(k)),0,1);
    return THREE.MathUtils.lerp(position.getY(k),position.getY(k+2),t);
  });
  for (const geometry of sections) {
    const mesh = new THREE.Mesh(geometry, geometry.userData.dressedBank?dressed:mossyBankMat);
    declareRole(mesh,{front:'solid'});
    // Test sixteen large Ilissos stones together without splitting the
    // draw or changing the full bank bounds used for reflections.
    if (!geometry.userData.dressedBank) mesh.userData.occlusionTriangles = 16 * 180;
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  const crossingRoads = ANCIENT_ROADS.filter((r) => !r.interurban);

  const reedMat = new THREE.MeshLambertNodeMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  reedMat.name = 'athens-riparian-reeds-tsl';
  declareFinish(reedMat,{kind:'leaf'});
  reedMat.userData.groundFlora = true;
  reedMat.emissiveNode = attribute('color','vec3').mul(mix(float(.075), float(.24), uv().y));
  const reedTuftGeo = ilissosSedge();
  const reedSpots = [];
  for (const sKey of ['eridanos', 'ilissos']) {
    const st = ANCIENT_STREAMS[sKey];
    const sPts = densifyPolyline(st.pts, sKey === 'ilissos' ? 3.2 : 4.2);
    for (let i = 0; i < sPts.length - 1; i++) {
      const [bx, bz] = sPts[i];
      if (sKey === 'eridanos' && (bx < -790 || bx > -320)) continue;
      let onRoad = false;
      for (let r = 0; r < crossingRoads.length; r++) {
        if (distToPolyline2D(bx, bz, crossingRoads[r].pts) < crossingRoads[r].width * 0.5 + 2.4) {
          onRoad = true;
          break;
        }
      }
      if (onRoad) continue;
      const [nx0, nz0] = sPts[i + 1];
      const len = Math.hypot(nx0 - bx, nz0 - bz) || 1;
      const rx = -(nz0 - bz) / len, rz = (nx0 - bx) / len;
      const tx = (nx0 - bx) / len, tz = (nz0 - bz) / len;
      for (const side of [-1, 1]) {
        const h1 = Math.sin(i * 41.7 + side * 23.1 + bx * 0.17) * 43758.5453;
        const r1 = h1 - Math.floor(h1);
        const h2 = Math.sin(i * 73.3 + side * 13.7 + bz * 0.21) * 43758.5453;
        const r2 = h2 - Math.floor(h2);
        // Riparian reeds strictly in damp shoreline pockets along pastoral Ilissos (`+0.44..1.02m` on wet gravel bank);
        // keep dressed masonry-walled Eridanos curbs clean (no stiff spikes sprouting out of dressed limestone canal walls in W02!)
        if (sKey === 'eridanos') continue;
        // P1-3 FIX (T18): Natural irregular non-uniform clumping along Ilissos shoreline (breaks regular spacing in T04!)
        if (r1 < 0.56) continue;
        const baseOff = st.width * 0.5 + 0.38 + r2 * 0.68;
        const nTufts = r1 > 0.82 ? 5 : (r1 > 0.68 ? 3 : 2);
        const clumpShift = Math.sin(i * 2.7 + side * 1.9) * 1.35;
        for (let tIdx = 0; tIdx < nTufts; tIdx++) {
          const th = Math.sin(i * 29.3 + tIdx * 57.1 + side * 19.7) * 43758.5453;
          const rt = th - Math.floor(th);
          const off = baseOff + (rt - 0.35) * 0.55;
          const along = clumpShift + (tIdx - (nTufts - 1) * 0.5) * 0.42 + (rt - 0.5) * 0.65;
          const px = bx + rx * side * off + tx * along;
          const pz = bz + rz * side * off + tz * along;
          if (agraiAbutment(px,pz,.47)) continue;
          // Strictly exclude boulders so NO reed tuft ever spears through a river stone!
          let hitsBoulder = false;
          for (let bi = 0; bi < boulderPlaced.length; bi++) {
            const b = boulderPlaced[bi];
            const dx = px - b.x, dz = pz - b.z;
            if (dx * dx + dz * dz < (b.r + 0.55) * (b.r + 0.55)) {
              hitsBoulder = true;
              break;
            }
          }
          if (hitsBoulder) continue;
          reedSpots.push({ x: px, y: atticaGround(px, pz) - 0.02, z: pz, ry: (r1 + rt * 0.6) * Math.PI * 2, sc: 0.48 + rt * 0.92 });
        }
      }
    }
  }
  if (reedSpots.length) {
    const reedIM = new THREE.InstancedMesh(reedTuftGeo, reedMat, reedSpots.length);
    reedIM.name = 'athens-riparian-reeds';
    reedIM.castShadow = false;
    reedIM.userData.castShadow = false;
    reedIM.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < reedSpots.length; i++) {
      const sp = reedSpots[i];
      dummy.position.set(sp.x, sp.y, sp.z);
      dummy.rotation.set(0, sp.ry, 0);
      dummy.scale.set(sp.sc, sp.sc * (0.85 + (i % 3) * 0.15), sp.sc);
      dummy.updateMatrix();
      reedIM.setMatrixAt(i, dummy.matrix);
    }
    reedIM.instanceMatrix.needsUpdate = true;
    filterStaticInstances(reedIM,.55);
    g.add(reedIM);
  }
  for (const mesh of g.children) if (mesh.isMesh) declareRole(mesh, { sector: 384 });
  return g;
}

/** Build a genuinely fluted Classical marble column shaft (real concave flutes + entasis!) */
function buildFlutedShaftGeo(rBot, rTop, height, nFlutes = 12) {
  const segs = nFlutes * 2;
  const rows = 5;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const y = t * height;
    // Gentle classical entasis swell around 1/3 height
    const entasis = Math.sin(t * Math.PI) * 0.012;
    const rBase = rBot + (rTop - rBot) * t + entasis;
    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const isFlute = i % 2 === 1;
      const r = isFlute ? rBase * 0.86 : rBase;
      positions.push(Math.cos(ang) * r, y, Math.sin(ang) * r);
      uvs.push(i / segs, t);
    }
  }
  const stride = segs + 1;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < segs; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = (j + 1) * stride + i;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo.toNonIndexed();
}

// Bronze cauldron with three bowed legs and ring handles.
// Where an image stands under the bowl (tripodImage), the stem, its ring and its braces are left out.
function appendSculptedBronzeTripod(bronzeParts, goldParts, x, yBase, z, sc = 1.0, detail = false, image = false) {
  const addB = (geo) => bronzeParts.push((geo.index ? geo.toNonIndexed() : geo));
  const addG = (geo) => goldParts.push((geo.index ? geo.toNonIndexed() : geo));

  // 1. Central carved bronze floral support pedestal / omphalos rod rising under cauldron belly
  const centerPts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.18, 0.00),
    new THREE.Vector2(0.15, 0.08),
    new THREE.Vector2(0.09, 0.16),
    new THREE.Vector2(0.06, 0.56),
    new THREE.Vector2(0.11, 0.70),
    new THREE.Vector2(0.07, 0.84),
    new THREE.Vector2(0.16, 0.96),
    new THREE.Vector2(0.00, 1.00),
  ].map((p) => new THREE.Vector2(p.x * sc, p.y * sc));
  if (!image) addB(new THREE.LatheGeometry(centerPts, 14).translate(x, yBase, z));

  // 2. Three curved S-profile bronze lion-paw tripod legs + clawed feet + horizontal stretcher ring
  const legRingR = 0.44 * sc;
  if (!image) addB(new THREE.TorusGeometry(0.36 * sc, 0.026 * sc, 7, 18).rotateX(Math.PI * 0.5).translate(x, yBase + 0.48 * sc, z));
  addB(new THREE.TorusGeometry(0.45 * sc, 0.028 * sc, 7, 18).rotateX(Math.PI * 0.5).translate(x, yBase + 0.94 * sc, z));

  for (let a = 0; a < 3; a++) {
    const ang = (a / 3) * Math.PI * 2 + 0.35;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    // Sculpted lion-paw bronze foot & pad
    const foot = new THREE.BoxGeometry(0.16 * sc, 0.09 * sc, 0.24 * sc);
    foot.rotateY(-ang + Math.PI * 0.5);
    foot.translate(x + ca * (legRingR + 0.04 * sc), yBase + 0.045 * sc, z + sa * (legRingR + 0.04 * sc));
    addB(foot);
    const pawKnuckle = new THREE.SphereGeometry(0.075 * sc, 8, 6).scale(1.15, 0.65, 1.35);
    pawKnuckle.rotateY(-ang + Math.PI * 0.5);
    pawKnuckle.translate(x + ca * (legRingR + 0.09 * sc), yBase + 0.06 * sc, z + sa * (legRingR + 0.09 * sc));
    addG(pawKnuckle);

    addB(tripodLeg(detail).scale(sc,sc,sc).rotateY(-ang).translate(x,yBase,z));

    // Diagonal bronze cross-brace from leg knee to central omphalos stem
    const brace = new THREE.CylinderGeometry(0.022 * sc, 0.022 * sc, 0.44 * sc, 6);
    const bp0 = new THREE.Vector3(ca * 0.08 * sc, 0.64 * sc, sa * 0.08 * sc);
    const bp1 = new THREE.Vector3(ca * (legRingR - 0.05 * sc), 0.46 * sc, sa * (legRingR - 0.05 * sc));
    const bdv = new THREE.Vector3().subVectors(bp1, bp0);
    brace.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), bdv.clone().normalize()));
    brace.translate(x + (bp0.x + bp1.x) * 0.5, yBase + (bp0.y + bp1.y) * 0.5, z + (bp0.z + bp1.z) * 0.5);
    if (!image) addB(brace);

    // Ornate upright Classical ring handle (`ous`) crowning each leg at cauldron rim!
    const hR = 0.58 * sc;
    const hY = yBase + 1.696 * sc;
    const ring = new THREE.TorusGeometry(0.16 * sc, 0.024 * sc, detail?10:7, detail?36:16);
    ring.rotateY(-ang + Math.PI * 0.5);
    ring.translate(x + ca * hR, hY, z + sa * hR);
    addG(ring);
    // Sculpted palmette/scroll attachment boss below ring handle
    const boss = new THREE.SphereGeometry(0.065 * sc, 8, 6).scale(1.0, 1.25, 0.65);
    boss.rotateY(-ang + Math.PI * 0.5);
    boss.translate(x + ca * hR, yBase + 1.465 * sc, z + sa * hR);
    addG(boss);
  }

  addB(tripodBowl(detail).scale(sc,sc,sc).translate(x,yBase,z));
  // The two narrow bands seat into the turned lip and shoulder.
  for(const [r,h,t] of [[.606,1.504,.016],[.572,1.395,.012]]){
    addG(new THREE.TorusGeometry(r*sc,t*sc,6,detail?72:24)
      .rotateX(Math.PI*.5).translate(x,yBase+h*sc,z));
  }
}

/**
 * Append a museum-grade Lysikrates-style Choregic Shrine monument:
 *   - 3-tier stepped Pentelic crepidoma rooted deep into sloped street earth
 *   - Moulded orthostate square podium with corner pilasters, dentils, overhanging cornice & bronze plaque
 *   - Circular tholos drum ringed by 6 fluted engaged Corinthian/Doric marble half-columns with sculpted capitals
 *   - Carved 3-fascia circular architrave, frieze, 24 dentils & overhanging cornice with antefixes
 *   - Imbricated conical marble roof with 12 radial sculpted scroll ribs + ornate floral acanthus finial
 *   - Gadrooned bronze victory tripod cauldron on 3 curved lion-paw legs with upright ring handles!
 */
function appendLysikratesChoregicShrine(marbleParts, trimParts, bronzeParts, goldParts, x, y, z, yaw = 0, extraDrop = 0) {
  const pushM = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    marbleParts.push(g);
  };
  const pushT = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    trimParts.push(g);
  };
  const pushB = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    bronzeParts.push(g);
  };

  // 1. Deep foundation skirt rooted below ALL 4 sloped street corners + 3-tier chamfered crepidoma (D15: rounded stone arrises!)
  const chBox = (w, h, d, r = 0.022, segs = 2) => new RoundedBoxGeometry(w, h, d, segs, Math.min(r, Math.min(w, h, d) * 0.42));
  const fH = 1.65 + Math.max(0.65, extraDrop);
  pushT(new THREE.BoxGeometry(3.36, fH, 3.36).translate(0, 0.12 - fH * 0.5, 0));
  pushM(chBox(3.00, 0.20, 3.00, 0.022, 2).translate(0, 0.14, 0));
  pushM(chBox(2.72, 0.18, 2.72, 0.020, 2).translate(0, 0.33, 0));
  pushM(chBox(2.44, 0.14, 2.44, 0.018, 2).translate(0, 0.49, 0));

  // 2. Moulded Orthostate Square Podium with Chamfered Corner Pilasters, Dentils & Bullnose Cornice Cap (y = 0.56 .. 2.16)
  pushM(chBox(2.32, 0.12, 2.32, 0.018, 2).translate(0, 0.62, 0)); // base moulding
  pushM(chBox(2.12, 1.24, 2.12, 0.018, 1).translate(0, 1.30, 0)); // main orthostate core
  // Recessed chamfered corner pilasters + subtle mid-podium drafted horizontal joint trim
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      pushT(chBox(0.24, 1.26, 0.24, 0.016, 1).translate(sx * 0.97, 1.30, sz * 0.97));
    }
  }
  pushT(chBox(2.22, 0.08, 2.22, 0.014, 2).translate(0, 0.88, 0)); // orthostate dado cap
  // Podium architrave, crisp chamfered dentil row on all 4 faces, and bold overhanging bullnose geison cornice
  pushM(chBox(2.24, 0.11, 2.24, 0.016, 2).translate(0, 1.96, 0));
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI * 0.5;
    for (let d = -3; d <= 3; d++) {
      const dg = chBox(0.14, 0.09, 0.14, 0.010, 1).translate(d * 0.29, 2.05, 1.14);
      dg.rotateY(a);
      pushT(dg);
    }
  }
  pushM(chBox(2.48, 0.15, 2.48, 0.024, 2).translate(0, 2.15, 0)); // projecting bullnose cornice cap
  pushT(chBox(2.22, 0.11, 2.22, 0.018, 2).translate(0, 2.28, 0)); // circular drum transition plinth

  // Carved marble-framed dedicatory choregic inscription tablets with warm gilded lettering trim (replaces pitch-black G02 plaque!)
  for (const fz of [-1, 1]) {
    pushT(new THREE.BoxGeometry(1.06, 0.50, 0.06).translate(0, 1.38, fz * 1.07));
    pushM(new THREE.BoxGeometry(0.92, 0.36, 0.08).translate(0, 1.38, fz * 1.08));
    const gTrim = new THREE.BoxGeometry(0.84, 0.05, 0.04).translate(0, 1.48, fz * 1.115);
    const gTrim2 = new THREE.BoxGeometry(0.74, 0.04, 0.04).translate(0, 1.36, fz * 1.115);
    const gTrim3 = new THREE.BoxGeometry(0.62, 0.04, 0.04).translate(0, 1.26, fz * 1.115);
    for (const gt of [gTrim, gTrim2, gTrim3]) {
      const gn = gt.toNonIndexed();
      if (yaw) gn.rotateY(yaw);
      gn.translate(x, y, z);
      goldParts.push(gn);
    }
  }

  // 3. Circular Tholos Drum with 6 Fluted Engaged Corinthian Marble Half-Columns (y = 2.34 .. 4.30)
  const styloPts = [
    new THREE.Vector2(0.0, 2.32),
    new THREE.Vector2(1.06, 2.32),
    new THREE.Vector2(1.06, 2.44),
    new THREE.Vector2(1.00, 2.48),
    new THREE.Vector2(0.96, 2.54),
    new THREE.Vector2(0.0, 2.54),
  ];
  pushM(new THREE.LatheGeometry(styloPts, 24));

  // Smooth circular marble cella wall recessed behind the 6 engaged columns
  pushT(new THREE.CylinderGeometry(0.84, 0.86, 1.76, 24).translate(0, 3.42, 0));
  // Sculpted bronze & gilded-laurel victory shield medallions (`aspides` / `phialai`) tucked between the 6 columns!
  const pushG = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    goldParts.push(g);
  };
  for (let c = 0; c < 6; c++) {
    const midA = ((c + 0.5) / 6) * Math.PI * 2;
    const mx = Math.cos(midA) * 0.855;
    const mz = Math.sin(midA) * 0.855;
    // Slightly dished bronze shield backing disc
    const disc = new THREE.CylinderGeometry(0.18, 0.19, 0.035, 16);
    disc.rotateX(Math.PI * 0.5);
    disc.rotateY(-midA + Math.PI * 0.5);
    disc.translate(mx, 3.84, mz);
    pushB(disc);
    // Raised gilded laurel wreath rim ring
    const rim = new THREE.TorusGeometry(0.17, 0.022, 6, 16);
    rim.rotateY(-midA + Math.PI * 0.5);
    rim.translate(Math.cos(midA) * 0.872, 3.84, Math.sin(midA) * 0.872);
    pushG(rim);
    // Central gilded shield omphalos boss
    const boss = new THREE.SphereGeometry(0.055, 8, 6).scale(1.0, 1.0, 0.55);
    boss.rotateY(-midA + Math.PI * 0.5);
    boss.translate(Math.cos(midA) * 0.880, 3.84, Math.sin(midA) * 0.880);
    pushG(boss);
  }

  // 6 Fluted Engaged Corinthian Columns (Attic base + 12-flute entasis shaft + acanthus bell capital + abacus!)
  const basePts = [
    new THREE.Vector2(0.0, 0.00),
    new THREE.Vector2(0.19, 0.00),
    new THREE.Vector2(0.19, 0.045),
    new THREE.Vector2(0.175, 0.075),
    new THREE.Vector2(0.145, 0.11),
    new THREE.Vector2(0.165, 0.14),
    new THREE.Vector2(0.142, 0.165),
  ];
  const capPts = [
    new THREE.Vector2(0.122, 0.00),
    new THREE.Vector2(0.142, 0.03),
    new THREE.Vector2(0.132, 0.08),
    new THREE.Vector2(0.168, 0.18),
    new THREE.Vector2(0.205, 0.25),
    new THREE.Vector2(0.180, 0.27),
  ];
  for (let c = 0; c < 6; c++) {
    const ang = (c / 6) * Math.PI * 2;
    const cx = Math.cos(ang) * 0.86;
    const cz = Math.sin(ang) * 0.86;

    const bPlinth = new THREE.BoxGeometry(0.36, 0.06, 0.36);
    bPlinth.rotateY(-ang);
    bPlinth.translate(cx, 2.56, cz);
    pushM(bPlinth);
    pushM(new THREE.LatheGeometry(basePts, 12).translate(cx, 2.58, cz));

    // Real 12-fluted marble shaft with entasis
    pushM(buildFlutedShaftGeo(0.142, 0.122, 1.32, 12).translate(cx, 2.74, cz));

    // Corinthian kalathos bell + 6 outward-curling acanthus leaf volutes + abacus
    pushM(new THREE.LatheGeometry(capPts, 12).translate(cx, 4.05, cz));
    for (let lf = 0; lf < 6; lf++) {
      const la = ang + (lf / 6) * Math.PI * 2;
      const leaf = new THREE.ConeGeometry(0.050, 0.15, 5);
      leaf.rotateZ(0.42);
      leaf.rotateY(-la);
      leaf.translate(cx + Math.cos(la) * 0.142, 4.19, cz + Math.sin(la) * 0.142);
      pushT(leaf);
    }
    const abacus = new THREE.BoxGeometry(0.38, 0.07, 0.38);
    abacus.rotateY(-ang);
    abacus.translate(cx, 4.34, cz);
    pushM(abacus);
  }

  // 4. Carved Circular Entablature — 3-Fascia Architrave, Sculpted Frieze, 24 Dentils & Overhanging Geison (y = 4.37 .. 4.94)
  const entabPts = [
    new THREE.Vector2(0.00, 4.37),
    new THREE.Vector2(0.95, 4.37),
    new THREE.Vector2(0.95, 4.46),
    new THREE.Vector2(0.99, 4.47),
    new THREE.Vector2(0.99, 4.55),
    new THREE.Vector2(1.03, 4.57),
    new THREE.Vector2(0.98, 4.60),
    new THREE.Vector2(0.98, 4.76), // circular sculpted frieze zone
    new THREE.Vector2(1.06, 4.79),
    new THREE.Vector2(1.22, 4.84), // overhanging cornice geison
    new THREE.Vector2(1.22, 4.92),
    new THREE.Vector2(1.16, 4.95),
    new THREE.Vector2(0.00, 4.95),
  ];
  pushM(new THREE.LatheGeometry(entabPts, 28));

  // 24 crisp dentil blocks beneath overhanging circular geison + 12 upright perimeter palmette antefixes
  for (let d = 0; d < 24; d++) {
    const a = (d / 24) * Math.PI * 2;
    const dg = new THREE.BoxGeometry(0.09, 0.09, 0.14);
    dg.rotateY(-a + Math.PI * 0.5);
    dg.translate(Math.cos(a) * 1.07, 4.78, Math.sin(a) * 1.07);
    pushT(dg);
  }
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const ant = new THREE.ConeGeometry(0.08, 0.17, 5).scale(1.0, 1.0, 0.42);
    ant.rotateY(-a + Math.PI * 0.5);
    ant.translate(Math.cos(a) * 1.15, 5.02, Math.sin(a) * 1.15);
    pushM(ant);
  }

  // 5. Sculpted Flush Imbricated Conical Marble Roof + Graceful Acanthus Calyx Finial (ZERO protruding spikes!)
  //    Stepped leaf-scale imbricated dome-cone hugging the cornice cleanly up to the floral tripod plinth!
  const roofPts = [
    new THREE.Vector2(1.14, 4.95),
    new THREE.Vector2(1.00, 5.03),
    new THREE.Vector2(1.03, 5.06), // imbricated leaf-tile step 1
    new THREE.Vector2(0.84, 5.14),
    new THREE.Vector2(0.87, 5.17), // imbricated leaf-tile step 2
    new THREE.Vector2(0.66, 5.26),
    new THREE.Vector2(0.69, 5.29), // imbricated leaf-tile step 3
    new THREE.Vector2(0.46, 5.38),
    new THREE.Vector2(0.49, 5.41), // imbricated leaf-tile step 4
    new THREE.Vector2(0.28, 5.51),
    new THREE.Vector2(0.24, 5.66), // floral finial stem
    new THREE.Vector2(0.38, 5.74), // sculpted calyx tripod seat
    new THREE.Vector2(0.34, 5.80),
    new THREE.Vector2(0.00, 5.80),
  ];
  pushM(new THREE.LatheGeometry(roofPts, 28));

  // Subtle flush carved calyx lotus leaves hugging the apex stem cleanly (no outward pincushion sticks!)
  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * Math.PI * 2;
    const frond = new THREE.SphereGeometry(0.11, 7, 5).scale(0.85, 1.45, 0.55);
    frond.rotateY(-a + Math.PI * 0.5);
    frond.translate(Math.cos(a) * 0.25, 5.64, Math.sin(a) * 0.25);
    pushT(frond);
  }

  // 6. Gadrooned Lathe-Sculpted Bronze Victory Tripod Cauldron on 3 Curved Lion-Paw Legs with Ring Handles!
  appendSculptedBronzeTripod(bronzeParts, goldParts, x, y + 5.78, z, 0.96);
}

/** Append an articulated classical marble Choregic pedestal (stepped crepidoma, pilasters, dentils, cornice & bronze tripod). */
function appendChoregicPedestal(marbleParts, trimParts, bronzeParts, goldParts, x, y, z, yaw = 0, extraDrop = 0, prize = false, image = false, k = 1) {
  // Stones of other years and quarries: white, honey-coloured or grey.
  const age=prize?null:[[1,.97,.92],[.96,.87,.72],[.80,.79,.75],[.99,.92,.82],[.88,.83,.74]][Math.abs(Math.round(x*3.1+z*1.7))%5];let block=0;
  const dressed=g=>{
    if(k!==1)g.scale(k,k,k);
    if(age){const v=.94+.10*((block++*.618)%1),n=g.attributes.position.count,c=new Float32Array(3*n);for(let i=0;i<3*n;i++)c[i]=age[i%3]*v;g.setAttribute('color',new THREE.BufferAttribute(c,3))}
    return g;
  };
  const pushM = (geo) => {
    const g = dressed(geo.index ? geo.toNonIndexed() : geo);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    marbleParts.push(g);
  };
  const pushT = (geo) => {
    const g = dressed(geo.index ? geo.toNonIndexed() : geo);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    trimParts.push(g);
  };
  const pushG = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    goldParts.push(g);
  };

  // Deep foundation plinth rooted deeply below ALL 4 sloped street corners (eliminates G05 downhill overhang!) + 2-step crepidoma
  // Keep prize===true on exact BoxGeometry so baked prize.bin light fields remain 100% compatible.
  const chBoxP = (w, h, d, r = 0.018, segs = 2) => prize
    ? new THREE.BoxGeometry(w, h, d)
    : new RoundedBoxGeometry(w, h, d, segs, Math.min(r, Math.min(w, h, d) * 0.42));
  const fH = 1.75 + Math.max(0.75, extraDrop);
  pushT(new THREE.BoxGeometry(2.30, fH, 2.30).translate(0, 0.12 - fH * 0.5, 0));
  pushM(chBoxP(1.94, 0.22, 1.94, 0.020, 2).translate(0, 0.16, 0));
  pushM(chBoxP(1.70, 0.18, 1.70, 0.018, 2).translate(0, 0.36, 0));
  // Moulded base + orthostate shaft + corner pilasters + carved marble-framed gilded dedication tablet (ZERO pitch-black plaque!)
  pushM(chBoxP(1.56, 0.12, 1.56, 0.016, 2).translate(0, 0.50, 0));
  if (prize) {
    // Separate bedding courses with a shallow reveal. The central slab
    // stays continuous behind the wreath and receives a denser light grid.
    for(const [bottom,top] of [[.55,.805],[.810,2.108],[2.113,2.37]]){
      pushM(new THREE.BoxGeometry(1.40,top-bottom,1.40).translate(0,(bottom+top)/2,0));
    }
    pushT(new THREE.BoxGeometry(1.384,1.48,1.384).translate(0,1.46,0));
  }else pushM(chBoxP(1.40, 1.82, 1.40, 0.016, 1).translate(0, 1.46, 0));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      pushT(chBoxP(0.18, 1.84, 0.18, 0.014, 1).translate(sx * 0.64, 1.46, sz * 0.64));
    }
  }
  if (prize) {
    pushT(new THREE.BoxGeometry(0.82, 0.46, 0.06).translate(0, 1.55, 0.71));
    pushM(new THREE.BoxGeometry(0.70, 0.34, 0.08).translate(0, 1.55, 0.72));
    pushG(new THREE.BoxGeometry(0.58, 0.045, 0.04).translate(0, 1.63, 0.755));
    pushG(new THREE.BoxGeometry(0.48, 0.04, 0.04).translate(0, 1.52, 0.755));
    const pushB=geometry=>{
      const g=geometry.index ? geometry.toNonIndexed() : geometry;
      bronzeParts.push(g.rotateY(yaw).translate(x,y,z));
    };
    chorusRelief(pushM,pushT,pushB,pushG);
  }
  // The faces of the others carry carved pictures (world/base-reliefs.js).
  // Profiled cornice cap + dentils (non-prize pedestals) + tripod plinth
  pushM(chBoxP(1.56, 0.12, 1.56, 0.016, 2).translate(0, 2.40, 0));
  if (!prize) {
    for (let side = 0; side < 4; side++) {
      const a = side * Math.PI * 0.5;
      for (let d = -2; d <= 2; d++) {
        pushT(chBoxP(0.11, 0.075, 0.11, 0.008, 1).translate(d * 0.28, 2.46, 0.78).rotateY(a));
      }
    }
  }
  pushM(chBoxP(1.76, 0.18, 1.76, 0.022, 2).translate(0, 2.54, 0));
  pushT(chBoxP(1.36, 0.12, 1.36, 0.018, 2).translate(0, 2.68, 0));

  appendSculptedBronzeTripod(bronzeParts, goldParts, x, y + 2.74*k, z, 0.92*k, prize, image);
}

// Keep the main dedication in object space for Blender and the street.
// A fixed deep footing is independent of minor changes to the terrain.
export function prizeParts(){
  const marble=[],trim=[],bronze=[],gilt=[];
  appendChoregicPedestal(marble,trim,bronze,gilt,0,0,0,0,1.8,true);
  return [marble,trim,bronze,gilt].map((pieces,i)=>{
    const g=mergeGeometries(pieces,false);
    if(i>=2)return g;
    const surface=facadeGrid(g,-6,{detail:true});
    const {position:p,normal:n}=surface.attributes;
    const tones=new Float32Array(p.count*3).fill(1);
    // Five-millimetre bedding joints lie below the resolution of the
    // lighting grid. Shade the recessed core and the two hidden returns
    // of each joint so they cannot flash white at grazing angles.
    for(let k=0;k<p.count;k++){
      const y=p.getY(k),r=Math.max(Math.abs(p.getX(k)),Math.abs(p.getZ(k)));
      const bed=Math.min(Math.abs(y-.8075),Math.abs(y-2.1105));
      if(i===1&&Math.abs(r-.692)<1e-5&&y>.71&&y<2.21)tones.fill(.37,3*k,3*k+3);
      if(i===0&&bed<.0026&&r<.701&&Math.abs(n.getY(k))>.99)tones.fill(.23,3*k,3*k+3);
    }
    surface.setAttribute('color',new THREE.BufferAttribute(tones,3));
    return surface;
  });
}

// Keep the offering and the masonry on the same site, even on sloping terrain.
// The foundation uses the DEM rather than the walkable paving on top of it.
export function tripodSites(terrain = heightAt) {
  return streetDedications().map(({x,z,yaw,shrine,prize}) => {
    const rFoot = shrine ? 1.68 : 1.15;
    const yC = terrain(x, z);
    const yMin = Math.min(
      yC,
      terrain(x - rFoot, z - rFoot), terrain(x + rFoot, z - rFoot),
      terrain(x - rFoot, z + rFoot), terrain(x + rFoot, z + rFoot),
    );
    // Seat crepidoma snugly at street grade while extending solid foundation deeply below downhill outer corner (ZERO G05 undercut!)
    const y = Math.min(yC - 0.04, yMin + 0.30);
    const extraDrop = Math.max(1.15, (y - yMin) + 1.45);
    // Each victor spent what he liked: no two stand equally high.
    const k = prize||shrine ? 1 : .76+.24*Math.abs(Math.sin(x*5.17+z*2.39));
    return {x,y,z,yaw,shrine,extraDrop:extraDrop/k,prize,k};
  });
}

/** Choral dedications. The Lysikrates monument belongs to 335/334 BCE. */
function buildStreetOfTheTripods(frontLight) {
  const g = new THREE.Group();
  g.name = 'street-of-the-tripods';

  const marble = marbleMaterial({ variant: 'pentelic', tint: 0xe2d8c5, weatheredTrim: true });
  const trimMarble = marbleMaterial({ variant: 'pentelic', tint: 0xcfc2aa, weatheredTrim: true });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const marbleParts = [];
  const trimParts = [];
  const goldParts = [];
  const bronzeParts = [];

  let plain = 0;
  const words=[],who=new RNG('street dedications');
  for (const {x,y,z,yaw,shrine,extraDrop,prize,k} of tripodSites()) {
    if (shrine) {
      appendLysikratesChoregicShrine(marbleParts, trimParts, bronzeParts, goldParts, x, y, z, yaw, extraDrop);
    } else if(prize) {
      const materials=[marble,trimMarble,bronze,gold];
      const labels=['stone','moulding','wreath','gilding'];
      for(const [i,geo] of prizeParts().entries()){
        const material=i<2?materials[i].clone():materials[i];
        if(i<2)material.vertexColors=true;
        const piece=new THREE.Mesh(geo,material);
        piece.name='tripods-prize-'+labels[i];
        declareRole(piece,i<2?{shadow:'always',look:'prize'}:labels[i]==='wreath'?{shadow:'always',front:'none'}:{shadow:'always'});
        piece.position.set(x,y,z);
        piece.rotation.y=yaw;
        piece.castShadow=piece.receiveShadow=true;
        if(frontLight&&i<2)lightFacade(piece,geo,frontLight);
        g.add(piece);
      }
    } else {
      const image = plain++ % 2 === 0;   // under every second bowl a figure of bronze
      appendChoregicPedestal(marbleParts, trimParts, bronzeParts, goldParts, x, y, z, yaw, extraDrop, false, image, k);
      if (image) tripodImage(plain >> 1, {x,y,z,yaw,k});
      // The tribe that won and with which chorus, in red letters on the crown.
      const text=who.pick(tribes)+' ΕΝΙΚΑ '+who.pick(['ΠΑΙΔΩΝ','ΑΝΔΡΩΝ']);
      words.push(inscription(text,[0,2.54*k,.8806*k,1.5*k,.105*k],{attic:true}).rotateY(yaw).translate(x,y,z));
    }
  }
  if(words.length){
    const red=new THREE.MeshStandardMaterial({name:'Tripods · letters',color:0x8f3f2e,roughness:.88,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});red.userData.keepShader=true;
    const text=new THREE.Mesh(mergeGeometries(words),red);text.name='tripods-dedications';declareRole(text,{front:'none',sector:50});
    text.castShadow=text.userData.castShadow=false;text.userData.walkable=false;text.receiveShadow=true;g.add(text);
  }
  const toned=parts=>{for(const p of parts)if(!p.attributes.color)p.setAttribute('color',new THREE.BufferAttribute(new Float32Array(3*p.attributes.position.count).fill(1),3));return parts};
  const stone=marble.clone(),trimStone=trimMarble.clone();stone.vertexColors=trimStone.vertexColors=true;
  if (marbleParts.length) {
    const mMesh = new THREE.Mesh(mergeGeometries(toned(marbleParts), false), stone);
    mMesh.name = 'tripods-choregic-marble';
    declareRole(mMesh,{shadow:'always',sector:50});
    mMesh.receiveShadow = true;
    g.add(mMesh);
  }
  if (trimParts.length) {
    const tMesh = new THREE.Mesh(mergeGeometries(toned(trimParts), false), trimStone);
    tMesh.name = 'tripods-choregic-trim';
    declareRole(tMesh,{shadow:'always',sector:50});
    tMesh.receiveShadow = true;
    g.add(tMesh);
  }
  if (goldParts.length) {
    const gMesh = new THREE.Mesh(mergeGeometries(goldParts, false), gold);
    gMesh.name = 'tripods-choregic-gilt';
    declareRole(gMesh,{shadow:'always',sector:50});
    g.add(gMesh);
  }
  if (bronzeParts.length) {
    const bMesh = new THREE.Mesh(mergeGeometries(bronzeParts, false), bronze);
    bMesh.name = 'tripods-choregic-bronze';
    declareRole(bMesh,{shadow:'always',sector:50});
    g.add(bMesh);
  }
  return g;
}

function bridgePlank(w,h,d,index,skew=0){
  // Cut the top arris in the same solid. Closed seams at the plank
  // edges keep the walking surface continuous down to centimetres.
  const part=new THREE.BoxGeometry(w,h,d,1,2,1).toNonIndexed();
  const {position:p,normal:n,uv:chart}=part.attributes;
  const colors=new Float32Array(p.count*3);
  const long=w>d?0:2,stretch=Math.hypot(1,skew);
  const tone=new THREE.Color(0xaf8461).multiplyScalar(.84+.16*Math.cos(index*5.13));
  for(let k=0;k<p.count;k++){
    const v=p.getY(k),bevel=v>0?.013:0;
    // Four millimetres over 6.5 keeps the bevel above the walk
    // sampler's upward-normal cutoff, including between planks.
    const X=p.getX(k)*(1-stretch*bevel/w),Y=v===0?h/2-.004:v,Z=p.getZ(k)*(1-bevel/d);
    p.setXYZ(k,X,Y,Z);
    const endGrain=Math.abs(n.getComponent(k,long));
    // Project in metres after the plan shear. Transverse boards follow
    // the bank, while the fibres of a joist run diagonally under them.
    const along=endGrain?Y:long===0?X+skew*Z:Z*stretch+X*skew/stretch;
    const across=endGrain?(long===0?Z*stretch:X):(long===0?Z:X/stretch)+Y;
    chart.setXY(k,across*.76+index*.283,along*.61+.093*index);
    const factor=(1-.32*endGrain)*(v<0?.76:1);
    colors[3*k]=tone.r*factor;colors[3*k+1]=tone.g*factor;colors[3*k+2]=tone.b*factor;
  }
  part.setAttribute('color',new THREE.BufferAttribute(colors,3));
  part.computeVertexNormals();
  return part;
}

// Conjectural timber crossings. The river stays open beneath each
// street, with the full carriageway carried across on low ramps.
function fitRoadSpan(axis,timber,stoneParts,ramps,capParts,feet){
  const {x,z,yaw,point,skew,half}=axis;
  const grade=(u,v)=>heightAt(...point(u+skew*v,v));
  const natural=axis.bank!==undefined;
  const end=(axis.bank??ANCIENT_STREAMS.eridanos.width*.5)+.9;
  const slope=axis.low?0:THREE.MathUtils.clamp((grade(0,end)-grade(0,-end))/(2*end),-.095,.095);
  const fall=natural?THREE.MathUtils.clamp((grade(half,0)-grade(-half,0))/(2*half),-.095,.095):0;
  let seat=-Infinity;
  for(const side of [-1,1])for(const u of [-half,0,half])for(const d of [0,end-.96,end]){
    const v=side*d;
    if(natural){
      seat=Math.max(seat,grade(u,v)+.66-slope*v-fall*u);
      continue;
    }
    if(!d)continue;
    // The lower joist end also has to clear the high side of the water
    // section. Project back to the channel axis at this bearing.
    const [cx]=point(u+skew*v,0);
    const level=eridanosBed().stage(cx);
    seat=Math.max(seat,Math.max(grade(u,v)+(axis.low?.12:.91),level+(axis.low?.23:.30))-slope*v);
  }
  const beam=axis.low?.29:.402,board=axis.low?.08:.098,deck=seat+beam+board;
  // Shear in plan as well as elevation. The ends meet the banks square,
  // while the long edges lie exactly parallel to the road.
  function fit(parts,geo,profile){
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i),v=pos.getZ(i);
      pos.setXYZ(i,u+skew*v,profile(u,pos.getY(i),v),v);
    }
    geo.computeVertexNormals();
    parts.push(geo.rotateY(yaw).translate(x,0,z));
  }
  const road=ANCIENT_ROADS.find(r=>r.id===axis.road);
  // A ramp is a bed of the road's own gravel between cheeks of masonry. The
  // wheels keep to the middle where no cart route sets them to one side.
  function bed(geo,profile){
    const {position:p,normal:n}=geo.attributes,pick=[[],[]];
    for(let i=0;i<p.count;i+=3)pick[n.getY(i)>.5?0:1].push(i,i+1,i+2);
    const part=list=>{
      const g=new THREE.BufferGeometry();
      for(const [name,a] of Object.entries(geo.attributes))
        g.setAttribute(name,new THREE.BufferAttribute(Float32Array.from(list.flatMap(i=>[...a.array.slice(i*a.itemSize,(i+1)*a.itemSize)])),a.itemSize));
      return g;
    };
    const top=part(pick[0]),q=top.attributes.position,chart=[],cart=[],lane=cartOffset(road,.5);
    for(let i=0;i<q.count;i++){
      const a=q.getX(i)/half,m=a*half/Math.hypot(1,skew)/.88;
      chart.push(.5+(axis.open?.length?.26:.42)*Math.max(-1,Math.min(1,a)),q.getZ(i)*.1);
      cart.push(m+(lane===12?0:lane));
    }
    top.setAttribute('uv',new THREE.Float32BufferAttribute(chart,2));
    top.setAttribute('cartOffset',new THREE.Float32BufferAttribute(cart,1));
    fit(ramps,top,profile);
    fit(stoneParts,part(pick[1]),profile);
    const at=top.attributes.position,station=new Float32Array(2*at.count);
    for(let i=0;i<at.count;i++){station[2*i]=at.getX(i);station[2*i+1]=at.getZ(i)}
    top.setAttribute('roadStation',new THREE.BufferAttribute(station,2));
  }
  // Loose gravel strewn over a joint, thinning out on both sides of it.
  function strew(at,rows,surface){
    const cols=6,pos=[],chart=[],index=[];
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const [u,v]=at(i/rows,j/cols);
      pos.push(u,surface(u,v)+.018,v);chart.push(.02+.96*j/cols,i*.05);
      if(i&&j){const b=i*(cols+1)+j;index.push(b-cols-2,b-1,b-cols-1,b-cols-1,b-1,b)}
    }
    let geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(chart,2));
    geo.setIndex(index);geo=geo.toNonIndexed();
    fit(feet,geo,(u,y)=>y);
    // Turn it face up, whichever bank it lies on.
    if(geo.attributes.normal.getY(0)<0){
      for(const a of Object.values(geo.attributes))for(let i=0;i<a.count;i+=3)for(let k=0;k<a.itemSize;k++){
        const t=a.getComponent(i,k);a.setComponent(i,k,a.getComponent(i+1,k));a.setComponent(i+1,k,t);
      }
      geo.computeVertexNormals();
    }
  }
  const plane=(u,y,v)=>y+slope*v+fall*u;
  function wood(u,y,v,w,h,d){
    fit(timber,bridgePlank(w,h,d,timber.length,skew).translate(u,y,v),plane);
  }
  // Size the timbers and spaces across the road. Measuring along the
  // bank crushed the east ring's outside beams to just 16 cm wide.
  const width=half*2,stretch=Math.hypot(1,skew);
  const spread=width/stretch-.50;
  const bays=2*Math.ceil((spread/.76-1)/2)+1,pitch=spread*stretch/bays;
  const breadth=stretch*(end*stretch>5.5?.388:.342);
  for(let i=0;i<=bays;i++)wood((i-bays/2)*pitch,seat+beam/2,0,breadth,beam,end*2-.05);
  const count=natural?56:38,depth=2*end/count;
  for(let i=0;i<count;i++){
    // Stagger the joints over alternate beams, keeping individual boards
    // shorter than the full width of the oblique crossing.
    const joint=(i%2?1.5:-1.5)*pitch;
    for(const side of [-1,1]){
      const edge=side*(half+.018*Math.sin(3.73*i));
      // A fraction of a millimetre below the bevel closes float-rounding
      // cracks where the oblique ends meet at city-scale coordinates.
      wood((edge+joint)*.5,deck-board/2,(i+.5)*depth-end,Math.abs(edge-joint)+.0003,board,depth+.0003);
    }
  }
  for(const side of [-1,1]){
    wood(side*(half-.133*stretch),deck+.08,0,.214*stretch,.16,2*end);
    const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d,1,1,1).toNonIndexed();
    fit(stoneParts,box(width+.16,1.44,.94).translate(0,seat-.72,side*(end-.47)),
      (u,y,v)=>natural&&y<seat?grade(u,v)-.42:plane(u,y,v));
    const length=axis.ramps[side>0?1:0];
    const toe=side*(end+length);
    const top=(u,v)=>{
      const t=(Math.abs(v)-end)/length;
      return plane(u,deck,side*end)*(1-t)+(grade(u,toe)+.04)*t;
    };
    bed(box(width,1,length).translate(0,0,side*(end+length/2)),
      (u,y,v)=>y>0?top(u,v):grade(u,v)-.28);
    // The street lies nine centimetres over the soil where the ramp runs out.
    const lies=(u,v)=>Math.max(grade(u,v)+.09,Math.abs(v)<end+length?top(u,v):-Infinity);
    strew((a,b)=>[(a-.5)*2*(half-.2*stretch),side*(end+length-1.5+2.9*b)],12,lies);
    if(axis.open?.includes(side)){
      // The paving falls away from the ramp at one in six and meets the road.
      for(const edge of [-1,1]){
        const rim=v=>top(edge*half,v),width=v=>{
          let w=1;
          for(let i=0;i<6;i++)w=Math.max(.3,6*(rim(v)-grade(edge*(half+w),v)));
          return w;
        };
        const wing=new THREE.BoxGeometry(1,1,length,6,1,8).toNonIndexed(),q=wing.attributes.position;
        wing.translate(0,0,side*(end+length/2));
        for(let i=0;i<q.count;i++)q.setX(i,edge*half+(q.getX(i)+edge*.5)*width(q.getZ(i)));
        const slope=(u,v)=>{
          const t=Math.min(1,(Math.abs(u)-half)/width(v));
          return rim(v)*(1-t)+(grade(u,v)+.03)*t;
        };
        bed(wing,(u,y,v)=>y>0?slope(u,v):grade(u,v)-.28);
        strew((a,b)=>{const v=side*(end+.1+a*(length-.1)),w=width(v);return [edge*(half+w-Math.min(1.3,w*.7)+b*(Math.min(1.3,w*.7)+1.1)),v]},
          12,(u,v)=>Math.max(grade(u,v)+.09,Math.abs(u)<half+width(v)?slope(u,v):-Infinity));
      }
      continue;
    }
    // Edge blocks return along the sloping cheek of each ramp (D15), one by
    // one: no two of a height or quite in line, with an open joint between.
    const blocks=Math.ceil(length*stretch*1.25),run=length/blocks,rough=mulberry32(406+Math.round(x*7+z*3+side));
    for(const edge of [-1,1])for(let i=0;i<blocks;i++){
      const v=side*(end+(i+.5)*run),high=.135+.05*rough(),wide=(.40+.05*rough())*stretch,shift=(rough()-.5)*.035,lean=(rough()-.5)*.02;
      const block=wornBlock(3,3,5,.015,Math.floor(rough()*1e6),[wide,.33,run*stretch]);
      if(edge<0)block.rotateY(Math.PI);
      fit(capParts,block.scale(wide,1,run-(.018+.022*rough())/stretch).translate(edge*half+shift,0,v),
        (u,y,v)=>top(u,v)+(y>-.2?high+(y-.5)*.33+lean*(u-edge*half)/.2:-.24));
    }
  }
}

/** Crossing structures for the Eridanos and Ilissos. */
function buildStreamBridges(street,vergeMat) {
  const g = new THREE.Group();
  g.name = 'athens-stream-bridges';
  // Warm weathered Attic poros stone masonry with its coping (reuses shared uniform marbleMaterial pipeline: 0 extra shader compiles!)
  const stone = marbleMaterial({ variant: 'poros', tint: 0xb2a084, roughness: 0.90 });
  const capStone = hewnStone();
  const stoneParts = [];
  const capParts = [];

  const pushPart = (arr, geo, bx, by, bz, rotY) => {
    const gOut = geo.index ? geo.toNonIndexed() : geo;
    if (rotY) gOut.rotateY(rotY);
    gOut.translate(bx, by, bz);
    arr.push(gOut);
  };

  portalStones(stoneParts,capParts);

  // An interpretive timber crossing on the open reach, separate from the
  // Panathenaic road. Locate it from the river axis and allow room to step
  // down beside the existing road curb on the south bank.
  // The planned streets that meet the stream are carried over in the same way.
  function footbridge({x:bx,z:bz,yaw,ground:grade,bank,end,half}){
    // Carry the beams on stone seats over the highest bank coping.
    let seat=grade(0,0)+.89;
    for(const side of [-1,1])for(const x of [-half,0,half])
      seat=Math.max(seat,grade(x,side*bank)+.89);
    const beam=.266, board=.091, deck=seat+beam+board;
    const timber=[];
    function wood(x,y,z,w,h,d,index){
      pushPart(timber,bridgePlank(w,h,d,index).translate(x,y,z),bx,0,bz,yaw);
    }
    for(let k=0;k<5;k++)wood((k-2)*.565,seat+beam/2,0,.205,beam,2*end-.08,k);
    const count=25,depth=2*end/count;
    for(let k=0;k<count;k++){
      const variation=.014*Math.sin(k*4.1);
      wood(variation*.23,deck-board/2,end-(k+.5)*depth,half*2+variation,board,depth,k+5);
    }
    for(const side of [-1,1]){
      wood(side*(half-.092),deck+.069,0,.137,.138,2*end,side+33);
      const landing=side*end;
      const bottom=grade(0,landing)-.60;
      pushPart(stoneParts,new RoundedBoxGeometry(2*half+.24,seat-bottom,.96,2,.022)
        .translate(0,(seat+bottom)*.5,side*bank),bx,0,bz,yaw);
      // Seven tread blocks and the deck provide eight low rises. Calculate
      // each flight from its own landing, preserving the open water below.
      const tread=.34;
      let steps=7,low=grade(0,landing+side*7*tread);
      while(steps<11&&(deck-low)/(steps+1)>.2)low=grade(0,landing+side*++steps*tread);
      for(let j=1;j<=steps;j++){
        const z=landing+side*(j-.5)*tread;
        const top=deck+(low-deck)*j/(steps+1);
        const foot=grade(0,z)-.21;
        pushPart(stoneParts,new RoundedBoxGeometry(half*2+.04,top-foot,tread+.05,2,.018)
          .translate(0,(top+foot)*.5,z-side*.025),bx,0,bz,yaw); // each tucks under the next
      }
    }
    return timber;
  }
  {
    const timber=footbridge(timberFootbridge(heightAt)),spans=streetFootbridges(atticaGround).flatMap(footbridge);
    const {map,normalMap,roughnessMap}=getPbrSet('rough_wood');
    const timberMat=new THREE.MeshStandardNodeMaterial({
      map,normalMap,roughnessMap,roughness:.96,vertexColors:true,
    });
    timberMat.normalScale.setScalar(.47);
    const span=new THREE.Mesh(mergeGeometries(timber,false),timberMat);
    span.name='eridanos-timber-footbridge';declareRole(span,{front:'opening'});
    span.userData.walkable=true;openBelow(span).userData.tread='wood';
    span.receiveShadow=true;
    g.add(span);
    if(spans.length){
      const more=new THREE.Mesh(mergeGeometries(spans,false),timberMat);
      more.name='eridanos-street-footbridges';declareRole(more,{front:'opening'});
      more.userData.walkable=true;openBelow(more).userData.tread='wood';
      more.receiveShadow=true;g.add(more);
    }
    const feet=[];
    for(const [river,axes] of [['eridanos',[RING_CROSSING,eastRingCrossing,...streetSpans()]],['ilissos',ilissosCrossings]]){
      const decks=[],ramps=[];
      for(const axis of axes)fitRoadSpan(axis,decks,stoneParts,ramps,capParts,feet);
      for(const [name,parts,mat] of [['decks',decks,timberMat],['ramps',ramps,street]]){
        const walk=new THREE.Mesh(mergeGeometries(parts,false),mat);
        walk.name=river+'-road-'+name;
        walk.userData.surveyLift=3; // Cast from above both ramp crowns.
        walk.userData.walkable=true;
        if(name==='decks')openBelow(walk).userData.tread='wood';
        walk.receiveShadow=true;
        g.add(walk);
      }
    }
    const strewn=new THREE.Mesh(mergeGeometries(feet,false),vergeMat);
    strewn.name='bridge-ramp-gravel';declareRole(strewn,{runs:'verge',sparse:true});
    strewn.receiveShadow=true;strewn.renderOrder=1;
    g.add(strewn);
  }

  if (stoneParts.length) {
    const m = new THREE.Mesh(mergeGeometries(stoneParts, false), stone);
    m.name = 'athens-bridges-stone';
    standable(m,HIGH);
    m.receiveShadow = true;
    g.add(m);
  }
  if (capParts.length) {
    const m = new THREE.Mesh(mergeGeometries(capParts, false), capStone);
    m.name = 'athens-bridges-coping';
    standable(m,HIGH);
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

// Conjectural boundary stones on six main approaches.
function buildRoadMilestones() {
  const g = new THREE.Group();
  g.name = 'athens-road-milestones';
  const spots = [];
  const milestoneRoadIds = ['panathenaic_way', 'demosion_sema', 'sacred_way', 'street_of_marble_workers', 'koile_road', 'olympieion_road'];
  for (const id of milestoneRoadIds) {
    const road = ANCIENT_ROADS.find((r) => r.id === id);
    if (!road) continue;
    const spacing = road.style === 'ceremonial' ? 42.0 : 68.0;
    const dense = densifyPolyline(road.pts, spacing);
    let lastMarker=dense[0];
    for (let i = 1; i < dense.length - 1; i++) {
      const [x, z] = dense[i];
      const [nx, nz] = dense[i + 1];
      const dx = nx - x, dz = nz - z;
      const len = Math.hypot(dx, dz) || 1;
      const rx = -dz / len, rz = dx / len;
      const side = (i % 2 === 0) ? 1 : -1;
      const off = roadWidthAt(road,x,z) * 0.5 + 0.92;
      const mx = x + rx * side * off;
      const mz = z + rz * side * off;
      if(roadParts(road).sparseStones){
        // Several close bends around the workshops are needed to fit
        // the grade. Keep a single boundary stone per long frontage.
        if(Math.hypot(x-lastMarker[0],z-lastMarker[1])<spacing*.8)continue;
        if(ANCIENT_ROADS.some(r=>distToPolyline2D(mx,mz,r.pts)<roadWidthAt(r,mx,mz)*.5+.54))continue;
        lastMarker=dense[i];
      }
      // Keep camera positions & junctions clear
      if (Math.hypot(mx - (-455), mz - (-558)) < 10.0) continue;
      if (Math.hypot(mx - (-512), mz - (-135)) < 8.0) continue;
      // Keep the original stations along the open gravel shoulders.
      // Elsewhere leave half the plinth beyond the dressed kerb. At a
      // bend, meet the setbacks of BOTH runs, including the sharp turn
      // below the western approach where one normal points into the road.
      const open=roadParts(road).openShoulder,market=open&&z>open.z[0]&&z<open.z[1];
      const margin=market ? .63 : road.style==='ceremonial' ? 1.11 : .91;
      let u=mx,v=mz,angle=Math.atan2(dx,dz);
      if(distToPolyline2D(mx,mz,road.pts)<roadWidthAt(road,mx,mz)*.5+margin){
        const [px,pz]=dense[i-1];
        const span=Math.hypot(x-px,z-pz);
        const a=(x-px)/span,b=(z-pz)/span;
        const reach=side*(roadWidthAt(road,x,z)*.5+margin)/(1+a*rz-b*rx);
        u=x+reach*(rx-b);
        v=z+reach*(rz+a);
        angle=Math.atan2(rz+a,b-rx);
      }
      // The reasons stand with the exceptions in data/road-parts.js.
      const stone=stoneAt(road,x,z,mx,mz),along=stone.along??0;
      if(stone.none)continue;
      if(stone.opposite){
        u=x+rx*off;
        v=z+rz*off;
      }
      u+=along*rz;
      v-=along*rx;
      // Conjectural stones must give way to through traffic at new junctions.
      if(ANCIENT_ROADS.some(r=>r.id!==id&&distToPolyline2D(u,v,r.pts)<roadWidthAt(r,u,v)/2+.56))continue;
      if(!fantasy&&districtStreets.some(r=>distToPolyline2D(u,v,r.pts)<r.width/2+.54))continue;
      // The gate towers and their yards take the wall's own markers.
      if(HISTORIC_GATES.some(({idx})=>Math.hypot(u-THEMISTOCLEAN_WALL_RING[idx][0],v-THEMISTOCLEAN_WALL_RING[idx][1])<8))continue;
      // On the kerb of the bend above the Mint, and in a household's way out.
      if(Math.hypot(u+230.7,v+299.1)<1||Math.hypot(u+210,v+283)<1.2)continue;
      spots.push({x:u,y:routeElevation(u,v),z:v,rotY:angle});
    }
  }
  if (!spots.length) return g;
  // One at every second station: a stone at each looked like a railing.
  spots.splice(0,spots.length,...spots.filter((_,i)=>i%2===0));

  // Boundary stones of the public roads: a slab of marble, rough where it
  // goes into the ground, with a few words on the smoothed upper part, like
  // those of the Agora and of the Sacred Way (IG I3 1087-1096). Each has been
  // knocked by hubs and has settled a little.
  const shape=new THREE.BoxGeometry(1,1,1,5,12,3).toNonIndexed(),p=shape.attributes.position;
  const half=y=>.172-.016*y;
  for(let i=0;i<p.count;i++){
    const u=2*p.getX(i),v=p.getY(i)+.5,w=2*p.getZ(i),y=-.32+v*1.42,rough=1-THREE.MathUtils.smoothstep(y,.16,.30);
    const edge=Math.max(0,Math.abs(u)-.55)*Math.max(0,Math.abs(w)-.3),n=vnoise3(u*2.2+7,y*5,w*2+3)-.5,chip=Math.max(0,vnoise3(u*3+1,y*8,w*3)-.56);
    const shell=1+rough*(.10+.16*n)-.42*edge*(.25+chip*3.2);
    // The top is a low, worn gable.
    p.setXYZ(i,u*half(y)*shell,y-(v>.99?.028*u*u+.05*chip:0),w*.092*(1+rough*(.16+.5*n))*(1-.12*edge));
  }
  shape.computeVertexNormals();
  g.userData.stoneObstacles=spots.map(({x,y,z,rotY})=>({
    cx:x,cz:z,rotY,halfW:.18,halfD:.10,minY:y-.32,maxY:y+1.10,tag:'prop:road-horos',blocksCamera:false,
  }));
  const geo=shape;
  geo.deleteAttribute('uv');
  // Rubbed arrises, as the stone kit marks them (arch/geom.js).
  const aux=new Float32Array(4*p.count);
  for(let i=0;i<p.count;i++){const y=p.getY(i);aux[4*i+1]=Math.abs(p.getX(i))>half(y)*.86||y>1.06?1:0}
  geo.setAttribute('aux',new THREE.BufferAttribute(aux,4));
  ensureStoneUV(geo);
  const stone=marbleMaterial({variant:'pentelic',tint:0xbdb09a,roughness:.90,coursing:0,weatheredTrim:true});
  const red=new THREE.MeshStandardMaterial({name:'Road stones · letters',color:0x74382b,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});red.userData.keepShader=true;
  const text=inscription(['ΗΟΡΟΣ','ΤΕΣ','ΗΟΔΟ'],[0,.80,.0935,.27,.25],{attic:true});
  const words=new THREE.InstancedMesh(text,red,spots.length);words.name='athens-horoi-milestones-letters';
  declareRole(words,{front:'none'});words.userData.staticPlacements=true;words.userData.walkable=false;words.userData.streetDetailMaxDist=34;
  words.castShadow=words.userData.castShadow=false;words.receiveShadow=true;
  const im = new THREE.InstancedMesh(geo, stone, spots.length);
  im.name = 'athens-horoi-milestones-im';
  im.userData.staticPlacements=true;
  im.castShadow=im.userData.castShadow=im.receiveShadow=true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    dummy.position.set(s.x, s.y, s.z);
    const r=Math.sin(s.x*12.9898+s.z*78.233)*43758.5453,f=r-Math.floor(r);
    dummy.rotation.set(.05*(f-.5), s.rotY, .07*(((f*7.3)%1)-.5));
    dummy.scale.set(.94+.12*((f*3.7)%1), .90+.16*((f*5.1)%1), 1);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);words.setMatrixAt(i,dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = words.instanceMatrix.needsUpdate = true;
  g.add(im,words);
  return g;
}

/**
 * Build a solid terrain-hugging strictly ergonomic carved limestone stair flight connecting (x0, z0) -> (x1, z1),
 * with `0.17–0.20m` risers × `0.34–0.42m` treads, flush entry/exit landings & `-0.85m` grounded cheek curbs!
 */
function buildGroundedStoneStairFlightGeometry({pts,width,maxGrade,level}, renderedSlope, audit, obstacles, shelf, trails) {
  const [[x,z],[x1,z1]]=pts;
  const ray=new THREE.Raycaster(new THREE.Vector3(x,200,z),new THREE.Vector3(0,-1,0));
  const t=width*.5/Math.hypot(x1-x,z1-z);
  const entryHeight=Math.max(...[-1,0,1].map(a=>{
    ray.ray.origin.set(x+a*t*(z1-z),200,z+a*t*(x-x1));
    return ray.intersectObject(shelf,false)[0]?.point.y??-Infinity;
  }));
  return buildErgonomicStairFlightGeometry(pts, width, {
    maxGrade,
    obstacles,entryHeight,level,
    exitSurface(x,z){
      ray.ray.origin.set(x,200,z);
      return Math.max(heightAt(x,z),renderedSlope(x,z),ray.intersectObjects(trails,false)[0]?.point.y??-Infinity);
    },
    baseYOff: .23,
    renderedSlope,
    cheekHeight: 0.22,
    cheekWidth: 0.36,
    cheekBury: 0.85,
    audit,
  });
}

/**
 * Build Authentic 406 BCE South Slope / Peripatos Sacred Walkway, Dry-Stone Retaining Walls
 * (`analemmata`), Rainwater Runoff Channels, and Carved Stone Stair Flights!
 * Transforms the bare hillside beside the Theatre of Dionysus & Odeion of Pericles (V6)
 * into a terraced Classical sanctuary precinct hugging the foot of the Acropolis South Cliff.
 */
export function buildSouthSlopePeripatosTerrace(ceremonialMat, kerbMat) {
  const g = new THREE.Group();
  g.name = 'peripatos-south-slope-terrace';

  // Authentic Peripatos compacted Attic gravel & beaten-earth sacred footpath (kills cracked-clay/cobble pattern on tilted S09 slope!)
  const peripatosPathMat = createBeatenEarthPlazaMaterial();
  const slope=slopeSurface();
  for (const w of slopeWalks) {
    const upper=w.upper;
    const path=shelfPath(slope,w.pts,w.width,upper);
    const mesh=new THREE.Mesh(path,peripatosPathMat);
    if(upper){
      mesh.userData.walkable=true;
      mesh.userData.walkableMaxLift=3.6;
    }
    mesh.name = w.name;
    standable(mesh);
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  const obstacles=g.userData.stoneObstacles=[];
  const shelf=g.getObjectByName(slopeWalks[0].name);
  const stone=retainingStone(slope,slopeWalls,obstacles,shelf);
  const wallMesh=new THREE.Mesh(stone,kerbMat);
  wallMesh.name='peripatos-analemmata-walls';
  declareRole(wallMesh,{runs:'strip'});
  wallMesh.castShadow=wallMesh.userData.castShadow=true;
  wallMesh.receiveShadow = true;
  g.add(wallMesh);

  // 3. Carved Stone Stair Flights connecting Peripatos down to Theatre, Odeion, Sanctuary Court & Asclepieion!
  const stairGroup = new THREE.Group();
  stairGroup.name = 'peripatos-south-slope-stairs';
  const peripatosAudit = { flights: 0, steps: 0, minRiser: 99, maxRiser: 0, minTread: 99, maxTread: 0, minCheekBury: 99 };
  const trails=slopeWalks.slice(1).map(w=>g.getObjectByName(w.name));
  const stairFlights = [
    ...slopeFlights.map(flight=>buildGroundedStoneStairFlightGeometry(flight,slope,peripatosAudit,obstacles,shelf,trails)),
    // Keep the final approach and the Peripatos cart crossing flush.
    tripodsLanding(heightAt),
  ].filter(Boolean);
  stairGroup.userData.stairAudit = peripatosAudit;
  if (stairFlights.length) {
    // Reuse shared weathered limestone kerbMat (eliminates duplicate shader compile on cold boot!)
    const stairMesh = new THREE.Mesh(mergeGeometries(stairFlights, false), kerbMat);
    stairMesh.name = 'peripatos-stone-stair-flights';
    declareRole(stairMesh,{runs:'strip'});
    stairMesh.castShadow = true;
    stairMesh.userData.castShadow = true;
    stairMesh.userData.walkable = true;
    stairMesh.receiveShadow = true;
    stairGroup.add(stairMesh);
  }
  g.add(stairGroup);

  return g;
}

/**
 * Build a formal dressed Attic limestone plaza apron, feathered dusty-earth outer ring, weathered
 * hand-dressed limestone edge blocks, concentric stepped curb & approach promenade around the
 * Ilissos Bronze Rotunda (340, 265) for Shot 12 & G11.
 * Reuses existing `ceremonialMat`, `kerbMat` & `vergeMat` (0 extra shader compiles!).
 */
function buildIlissosRotundaPrecinct(ceremonialMat, kerbMat, vergeMat) {
  const g = new THREE.Group();
  g.name = 'ilissos-rotunda-paved-precinct';
  const cx = 340.0, cz = 265.0;
  const R = 23.5;

  // 1. Terrain-conforming circular dressed Attic limestone flagstone plaza apron (modest +0.085m + deep -0.45m skirt)
  const nRad = 5;
  const nSeg = 48;
  const pos = [];
  const uvs = [];
  const idx = [];
  const rings = [0, 7.2, 14.5, 20.5, R, R + 1.05];
  for (let ri = 0; ri < rings.length; ri++) {
    const r = rings[ri];
    const isSkirt = ri === rings.length - 1;
    for (let si = 0; si <= nSeg; si++) {
      const ang = (si / nSeg) * Math.PI * 2;
      const wx = cx + Math.cos(ang) * r;
      const wz = cz + Math.sin(ang) * r;
      const wy = heightAt(wx, wz) + (isSkirt ? -0.45 : 0.085);
      pos.push(wx, wy, wz);
      // Map u in [0.20..0.80] (avoiding edge-feather & center-dish) & circumferential v = arcLen*0.1 for crisp radial flagstones!
      uvs.push(0.20 + (ri / nRad) * 0.60, (ang * Math.max(4.0, r)) * 0.1);
    }
  }
  const stride = nSeg + 1;
  for (let ri = 0; ri < nRad; ri++) {
    for (let si = 0; si < nSeg; si++) {
      const a = ri * stride + si;
      const b = a + 1;
      const c = (ri + 1) * stride + si;
      const d = c + 1;
      // Counter-clockwise from +Y so face normal points strictly UP (+Y)!
      idx.push(a, b, c, b, d, c);
    }
  }
  const discGeo = new THREE.BufferGeometry();
  discGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  discGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  discGeo.setIndex(idx);
  discGeo.computeVertexNormals();

  // Ceremonial limestone approach promenade + radiating verge stepping walkways (breaks up bare outer verges in crop_09!)
  const approachPts = [[292, 208], [305, 226], [322, 245], [336, 260]];
  const leftVergePathPts = [[320, 254], [304, 260], [288, 266]];
  const rightVergePathPts = [[352, 244], [366, 234], [380, 224]];
  const plazaParts = [
    discGeo.toNonIndexed(),
    buildDrapedRibbonGeometry(approachPts, 11.2, 0.088, 3.8, true).toNonIndexed(),
    buildDrapedRibbonGeometry(leftVergePathPts, 3.4, 0.080, 3.8, true).toNonIndexed(),
    buildDrapedRibbonGeometry(rightVergePathPts, 3.4, 0.080, 3.8, true).toNonIndexed(),
  ];
  const plazaMesh = new THREE.Mesh(mergeGeometries(plazaParts, false), ceremonialMat);
  plazaMesh.name = 'ilissos-rotunda-limestone-plaza';
  plazaMesh.castShadow = false;
  plazaMesh.userData.castShadow = false;
  plazaMesh.userData.walkable = true;
  plazaMesh.receiveShadow = true;
  g.add(plazaMesh);

  // 2. Seamless 2.8m-wide Feathered Dusty-Earth & Pebble Verge Ring straddling the circular plaza outer seam (G11!)
  if (vergeMat) {
    const vSeg = 64;
    const vRings = [
      { r: R - 0.72, u: 0.0, yOff: 0.102 },
      { r: R + 0.08, u: 0.28, yOff: 0.055 },
      { r: R + 2.15, u: 1.0, yOff: 0.015 },
    ];
    const vPos = [];
    const vUvs = [];
    const vIdx = [];
    for (let ri = 0; ri < vRings.length; ri++) {
      const vr = vRings[ri];
      for (let si = 0; si <= vSeg; si++) {
        const ang = (si / vSeg) * Math.PI * 2;
        const wx = cx + Math.cos(ang) * vr.r;
        const wz = cz + Math.sin(ang) * vr.r;
        vPos.push(wx, heightAt(wx, wz) + vr.yOff, wz);
        vUvs.push(vr.u, (ang * vr.r) * 0.1);
      }
    }
    const vStride = vSeg + 1;
    for (let ri = 0; ri < vRings.length - 1; ri++) {
      for (let si = 0; si < vSeg; si++) {
        const a = ri * vStride + si;
        const b = a + 1;
        const c = (ri + 1) * vStride + si;
        const d = c + 1;
        vIdx.push(a, b, c, b, d, c);
      }
    }
    const ringVergeGeo = new THREE.BufferGeometry();
    ringVergeGeo.setAttribute('position', new THREE.Float32BufferAttribute(vPos, 3));
    ringVergeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(vUvs, 2));
    ringVergeGeo.setIndex(vIdx);
    ringVergeGeo.computeVertexNormals();
    const ringVergeMesh = new THREE.Mesh(ringVergeGeo.toNonIndexed(), vergeMat);
    ringVergeMesh.name = 'ilissos-rotunda-feathered-edge-verge';
    ringVergeMesh.castShadow = false;
    ringVergeMesh.userData.castShadow = false;
    ringVergeMesh.receiveShadow = true;
    ringVergeMesh.renderOrder = 1;
    g.add(ringVergeMesh);
  }

  // 3. Low stepped weathered limestone precinct curb arcs + flanking approach curbs & verge stone drainage runnels
  const curbParts = [];
  const arcRanges = [
    [-0.45, 1.95],  // South & West curved precinct border
    [2.68, 3.68],   // West-North curved border stopping cleanly at NW approach mouth
    [4.24, 5.20],   // North-East curved border resuming cleanly past NW approach mouth
  ];
  for (const [a0, a1] of arcRanges) {
    const arcPts = [];
    const steps = 16;
    for (let k = 0; k <= steps; k++) {
      const ang = a0 + (k / steps) * (a1 - a0);
      arcPts.push([cx + Math.cos(ang) * (R + 0.36), cz + Math.sin(ang) * (R + 0.36)]);
    }
    curbParts.push(buildCurbWallRibbonGeometry(arcPts, {
      lateralOffset: 0,
      curbWidth: 0.64,
      heightAbove: 0.21,
      buryDepth: 0.78,
      stepM: 3.6,
    }));
  }
  // Flanking stone curbs along the NW ceremonial approach promenade + slotted border runnels on radiating verge paths
  const approachCurbPts = [[294, 211], [305, 226], [318, 241]];
  for (const side of [-1, 1]) {
    curbParts.push(buildCurbWallRibbonGeometry(approachCurbPts, {
      lateralOffset: side * 5.90,
      curbWidth: 0.56,
      heightAbove: 0.24,
      buryDepth: 0.75,
      stepM: 4.0,
      gutterSide: -side,
    }));
    curbParts.push(buildCurbWallRibbonGeometry(leftVergePathPts, {
      lateralOffset: side * 1.88,
      curbWidth: 0.32,
      heightAbove: 0.14,
      buryDepth: 0.55,
      stepM: 4.0,
    }));
    curbParts.push(buildCurbWallRibbonGeometry(rightVergePathPts, {
      lateralOffset: side * 1.88,
      curbWidth: 0.32,
      heightAbove: 0.14,
      buryDepth: 0.55,
      stepM: 4.0,
    }));
  }
  const curbMesh = new THREE.Mesh(mergeGeometries(curbParts, false), kerbMat);
  curbMesh.name = 'ilissos-rotunda-precinct-curbs';
  curbMesh.castShadow = false;
  curbMesh.userData.castShadow = false;
  curbMesh.receiveShadow = true;
  g.add(curbMesh);

  // 4. Organic Hand-Dressed Radial Limestone Edge Blocks & Outer Half-Buried Verge Stones (1 InstancedMesh draw call!)
  //    Softens the circular flagstone perimeter into surrounding soil in G11 & Shot 12!
  const edgeBlocks = [];
  const isPathOpening = (angNorm) => (
    (angNorm > 3.68 && angNorm < 4.22) || // NW ceremonial approach mouth
    (angNorm > 3.16 && angNorm < 3.44) || // West radiating verge path mouth
    (angNorm > 5.42 && angNorm < 5.74)    // NE radiating verge path mouth
  );
  const nRimStones = 76;
  for (let i = 0; i < nRimStones; i++) {
    const ang = (i / nRimStones) * Math.PI * 2;
    if (isPathOpening(ang)) continue;
    const h1 = Math.sin(i * 31.7 + 4.3) * 43758.5453;
    const r1 = h1 - Math.floor(h1);
    const h2 = Math.sin(i * 67.1 + 9.2) * 43758.5453;
    const r2 = h2 - Math.floor(h2);
    // Inner flush radial header kerbstone straddling the outer flagstone seam (R = 23.45m)
    const rStone = R - 0.04 + (r1 - 0.5) * 0.24;
    const sx = cx + Math.cos(ang) * rStone;
    const sz = cz + Math.sin(ang) * rStone;
    const sy = heightAt(sx, sz);
    edgeBlocks.push({
      x: sx,
      y: sy - 0.02 + (r2 - 0.5) * 0.025,
      z: sz,
      rx: (r2 - 0.5) * 0.05,
      ry: -ang + (r1 - 0.5) * 0.08,
      rz: (r1 - 0.5) * 0.05,
      sx: 0.58 + r1 * 0.28,
      sy: 0.42 + r2 * 0.12,
      sz: 0.96 + r2 * 0.42,
    });
    // Outer organic half-buried weathered limestone verge stepping stones dissolving circle into earth (R = 24.3..25.3m)
    if (r1 > 0.34) {
      const rOut = R + 0.85 + r2 * 0.95;
      const ox = cx + Math.cos(ang + 0.02) * rOut;
      const oz = cz + Math.sin(ang + 0.02) * rOut;
      const oy = heightAt(ox, oz);
      edgeBlocks.push({
        x: ox,
        y: oy - 0.03 + (r1 - 0.5) * 0.025,
        z: oz,
        rx: (r1 - 0.5) * 0.08,
        ry: -ang + (r2 - 0.5) * 0.55,
        rz: (r2 - 0.5) * 0.08,
        sx: 0.42 + r2 * 0.34,
        sy: 0.26 + r1 * 0.10,
        sz: 0.50 + r1 * 0.38,
      });
    }
  }
  if (edgeBlocks.length) {
    const ebParts = [
      new RoundedBoxGeometry(1.0, 1.0, 1.0, 1, 0.06).translate(0, -0.34, 0),
      new RoundedBoxGeometry(0.88, 0.14, 0.92, 2, 0.042).translate(0, 0.22, 0),
    ];
    const ebGeo = mergeGeometries(ebParts, false);
    const ebIM = new THREE.InstancedMesh(ebGeo, kerbMat, edgeBlocks.length);
    ebIM.name = 'ilissos-rotunda-organic-edge-blocks';
    ebIM.castShadow = false;
    ebIM.userData.castShadow = false;
    ebIM.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < edgeBlocks.length; i++) {
      const b = edgeBlocks[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.rx, b.ry, b.rz);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      ebIM.setMatrixAt(i, dummy.matrix);
    }
    ebIM.instanceMatrix.needsUpdate = true;
    ebIM.computeBoundingBox();
    ebIM.computeBoundingSphere();
    g.add(ebIM);
  }

  return g;
}

/**
 * The stone channel and cover slabs of the Great Drain in the Classical Agora.
 */
function buildAgoraStonePathsAndRunnels(ceremonialMat, kerbMat) {
  const g = new THREE.Group();
  g.name = 'agora-stone-paths-and-runnels';

  // The paths across the square were earth and gravel, worn by feet. They
  // are drawn with the soil in civic-ground.js. Stone lines only the drain.
  const {channel,covers}=drainMasonry();
  for(const [name,geo,tint] of [['agora-great-drain-stone',channel,0x9d9a92],['agora-great-drain-covers',covers,0xb8a888]]){
    const drain=new THREE.Mesh(geo,marbleMaterial({variant:'poros',tint,vertexColors:true}));
    drain.name=name;
    drain.castShadow=drain.userData.castShadow=false;
    drain.receiveShadow=true;
    g.add(drain);
  }
  return g;
}

function markStations(geo,road){
  const offsets = new Float32Array(geo.attributes.uv.count);
  // Keep strides in metres as the ribbon bends, widens and crosses
  // corners. Stagger the origin so neighbouring streets cannot tile in sync.
  const stations=new Float32Array(offsets.length*2),phase=hashString(road.id)/4294967296*25.6;
  const {uv,position}=geo.attributes;
  for(let i=0;i<offsets.length;i++){
    const w=roadWidthAt(road,position.getX(i),position.getZ(i)),u=uv.getX(i);
    offsets[i]=cartOffset(road,u,w);
    stations[2*i]=(u-.5)*w/.88;
    stations[2*i+1]=uv.getY(i)*10+phase;
  }
  geo.setAttribute('roadStation',new THREE.BufferAttribute(stations,2));
  geo.setAttribute('cartOffset',new THREE.BufferAttribute(offsets,1));
}

// The lanes of the laid-out quarters share one mesh per neighbourhood.
function plannedLanes(material){
  const cells=new Map(),group=new THREE.Group();
  group.name='planned-lanes';
  for(const road of districtStreets)if(road.planned&&road.width<2.6){
    const [a,b]=road.pts,key=Math.floor((a[0]+b[0])/360)+','+Math.floor((a[1]+b[1])/360);
    const geo=buildDrapedRibbonGeometry(road.pts,road.width,.074,2.4,true,road);
    markStations(geo,road);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(geo);
  }
  for(const [key,list] of cells){
    const mesh=new THREE.Mesh(mergeGeometries(list),material);
    mesh.name='road-planned:'+key;
    mesh.castShadow=false;mesh.receiveShadow=true;
    mesh.userData.castShadow=false;mesh.userData.walkable=true;
    group.add(mesh);
    for(const g of list)g.dispose();
  }
  return group;
}

export function* roadSteps(frontLight=null, {tripodsSurfaceOnly=false}={}) {
  const root = new THREE.Group();
  root.name = 'athens-roads-and-waterworks';

  const plain = tripodsSurfaceOnly ? new THREE.MeshBasicMaterial() : null;
  const mats = plain ? { street: plain } : {
    ceremonial: createRoadMaterial('ceremonial'),
    street: createStreetMaterial(),
  };

  const peripatosEarthMat = plain || createBeatenEarthPlazaMaterial(true);
  let northBank;
  for (const road of fantasy?ANCIENT_ROADS:[...ANCIENT_ROADS,...districtStreets.filter(r=>!r.planned)]) {
    if (tripodsSurfaceOnly && road.id !== 'street_of_tripods') continue;
    const pts = roadTrace(road);
    const isLongWallHwy = road.interurban;
    // Carry the same grade and mesh density through the gates as on the urban streets.
    const parts=roadParts(road);
    const yOff = parts.lift ?? (road.style === 'ceremonial' ? 0.088 : road.style === 'arterial' ? 0.082 : 0.074);
    const cut=parts.surface==='rock-cut';
    const workshop=parts.surface==='workshop';
    const step=districtStreets.includes(road)?1.45:parts.mesh ?? (isLongWallHwy ? 2.8 : 4.2);
    const ribbon = buildDrapedRibbonGeometry(pts,road.width,yOff,step,true,road);
    const geo = cut ? koileSurface(ribbon,road,heightAt) : westernClimb(ribbon,road);
    yield;
    if(parts.northBank)northBank=retainNorthRim(geo,road);
    // Ceremonial width does not imply paving. Reserve cut stone for
    // separately modelled precincts, steps, kerbs and thresholds.
    if(workshop)marbleRepairs(geo,road);
    const roadMat = cut||workshop ? createStreetMaterial({rockCut:cut,workshop})
      : parts.surface==='beaten-earth' ? peripatosEarthMat : mats.street;
    markStations(geo,road);
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.name = `road-${road.id}`;
    if(parts.role)declareRole(mesh,parts.role);
    if(parts.northBank&&northBank)mesh.userData.surveyLift=3;
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.userData.walkable = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  if(!fantasy&&!tripodsSurfaceOnly)root.add(plannedLanes(mats.street));

  // Earth aprons cover the Melite fork and the urban junctions.
  {
    const jParts = [];

    // 1. Melite Y-fork gore apron fusing street_of_marble_workers ([-555,-105]->[-495,-170]) & west_melite_street ([-555,-105]->[-365,-220])
    {
      const nLen = 22;
      const nCross = 5;
      const maxD = 34.0;
      const l1 = Math.hypot(-495 - (-555), -170 - (-105));
      const l2 = Math.hypot(-365 - (-555), -220 - (-105));
      const gPos = [], gUvs = [], gIdx = [];
      for (let r = 0; r <= nLen; r++) {
        const d = 1.0 + (r / nLen) * (maxD - 1.0);
        const p1x = -555 + (60 / l1) * d, p1z = -105 + (-65 / l1) * d;
        const p2x = -555 + (190 / l2) * d, p2z = -105 + (-115 / l2) * d;
        // Smoothly taper the far trailing edge (d > 31m) into surrounding dirt so there is zero hard back lip
        const endFade = r === nLen ? -0.26 : (r === nLen - 1 ? 0.03 : 0.090);
        for (let c = 0; c <= nCross; c++) {
          const t = c / nCross;
          const wx = p1x + (p2x - p1x) * t;
          const wz = p1z + (p2z - p1z) * t;
          const wy = heightAt(wx, wz) + endFade;
          gPos.push(wx, wy, wz);
          // Keep u in [0.24..0.76] so road shader renders pure crisp cobbles with zero shoulder dirt strip!
          gUvs.push(0.24 + t * 0.52, d * 0.1);
        }
      }
      const st = nCross + 1;
      for (let r = 0; r < nLen; r++) {
        for (let c = 0; c < nCross; c++) {
          const a = r * st + c, b = a + 1, c_ = (r + 1) * st + c + 1, d_ = (r + 1) * st + c;
          // Verified +Y upward normal: (p2 - p1) × (+d) = +Y!
          gIdx.push(a, b, c_, a, c_, d_);
        }
      }
      const goreGeo = new THREE.BufferGeometry();
      goreGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
      goreGeo.setAttribute('uv', new THREE.Float32BufferAttribute(gUvs, 2));
      goreGeo.setIndex(gIdx);
      goreGeo.computeVertexNormals();
      jParts.push(goreGeo.toNonIndexed());
    }

    // 2. Flush circular junction discs at major urban Y/T forks
    const junctions = [
      [-555, -105, 5.4], // G03 Melite apex
      [-495, -170, 4.8], // Koile Road × street_of_marble_workers
      [218, 62, 5.4],    // Peripatos × Street of the Tripods
      [20, -295, 4.8],   // Street of the Tripods × Kydathenaion Street
      [175, 165, 5.4],   // Peripatos × Olympieion Road
    ];
    for (const [jx, jz, jR] of junctions) {
      const nS = 24;
      const rRing = [0, jR * 0.55, jR, jR + 0.80];
      const pArr = [], uArr = [], iArr = [];
      for (let ri = 0; ri < rRing.length; ri++) {
        const r = rRing[ri];
        const isEdge = ri === rRing.length - 1;
        for (let si = 0; si <= nS; si++) {
          const a = (si / nS) * Math.PI * 2;
          const wx = jx + Math.cos(a) * r, wz = jz + Math.sin(a) * r;
          pArr.push(wx, heightAt(wx, wz) + (isEdge ? -0.22 : 0.092), wz);
          uArr.push(0.28 + (ri / 3) * 0.44, (a * Math.max(2.0, r)) * 0.1);
        }
      }
      const st = nS + 1;
      for (let ri = 0; ri < rRing.length - 1; ri++) {
        for (let si = 0; si < nS; si++) {
          const a = ri * st + si, b = a + 1, c = (ri + 1) * st + si, d = c + 1;
          iArr.push(a, b, c, b, d, c);
        }
      }
      const jGeo = new THREE.BufferGeometry();
      jGeo.setAttribute('position', new THREE.Float32BufferAttribute(pArr, 3));
      jGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uArr, 2));
      jGeo.setIndex(iArr);
      jGeo.computeVertexNormals();
      jParts.push(jGeo.toNonIndexed());
    }
    const jMesh = new THREE.Mesh(mergeGeometries(jParts, false), mats.street);
    jMesh.name = 'athens-road-junction-aprons';
    jMesh.castShadow = false;
    jMesh.userData.castShadow = false;
    jMesh.userData.walkable = true;
    jMesh.receiveShadow = true;
    root.add(jMesh);
  }

  // Reuse the same intersections and shoulder triangles for offline placement.
  if (tripodsSurfaceOnly) {
    root.add(buildRoadVergeStrips(plain));
    return root;
  }

  // Raised weathered stone curb edges along Panathenaic Way, ceremonial avenues, neighborhood lanes & Agora perimeter
  const kerbMat = createWeatheredKerbMaterial();
  const vergeMat = createRoadVergeMaterial();
  const earthPlazaMat = agoraPlazaEarthMaterial();
  root.add(buildRoadCurbs(kerbMat));
  yield;
  root.add(suburbanVerge(heightAt));
  yield;
  root.add(buildRoadVergeStrips(vergeMat));
  yield;
  root.add(buildTripodsAndPeripatosCurbBlocks(kerbMat));
  yield;
  root.add(buildAgoraPerimeterPaving(mats.ceremonial, kerbMat, earthPlazaMat));
  yield;
  const peripatosTerrace = buildSouthSlopePeripatosTerrace(mats.ceremonial, kerbMat);
  yield;
  const steepRoadStairs = buildSteepRoadStairs(root);
  yield;
  root.add(peripatosTerrace);
  root.add(steepRoadStairs);
  addNorthBank(root,northBank,kerbMat,peripatosTerrace.userData.stoneObstacles);

  // Open Classical Eridanos & Ilissos Streams + Agora Great Drain with REAL-TIME GPU PLANAR REFLECTIONS (distance-gated!)

  // Use the same two covered reaches as the masonry banks.
  yield;
  {
    const s = ANCIENT_STREAMS.eridanos;
    const eriEastOrigin = [-434.0, heightAt(-434.0, -553.0) + 0.36, -553.0];
    const { material: eriEastMat, reflectorTarget: eriEastRefl } = createRiverWaterMaterial({ usePlanarReflector: true, mode: 'eridanos', reflOrigin: eriEastOrigin });
    yield;
    eriEastRefl.position.set(eriEastOrigin[0], eriEastOrigin[1], eriEastOrigin[2]);
    eriEastRefl.rotation.x = -Math.PI * 0.5;
    root.add(eriEastRefl);

    const eriWestOrigin = [-686.0, heightAt(-686.0, -666.0) + 0.36, -666.0];
    const { material: eriWestMat, reflectorTarget: eriWestRefl } = createRiverWaterMaterial({ usePlanarReflector: true, mode: 'eridanos', reflOrigin: eriWestOrigin });
    eriWestRefl.position.set(eriWestOrigin[0], eriWestOrigin[1], eriWestOrigin[2]);
    eriWestRefl.rotation.x = -Math.PI * 0.5;
    root.add(eriWestRefl);

    const runs=walledChannel([densifyPolyline(s.pts,2)]);
    const eastGeos = [];
    const westGeos = [];
    for (const pts of runs) {
      const midX = pts[Math.floor(pts.length * 0.5)][0];
      const geo = buildLevelChannelWaterGeometry(pts,s.width-.04,.36,2.2,eridanosBed().stage).toNonIndexed();
      if (midX < -540) westGeos.push(geo);
      else eastGeos.push(geo);
    }
    // Above and below the walls the same river is a brook, in the same draw.
    eastGeos.push(brookWater());
    westGeos.unshift(brookWater('lower'));
    if (eastGeos.length) {
      const meshE = new THREE.Mesh(eastGeos.length === 1 ? eastGeos[0] : mergeGeometries(eastGeos, false), eriEastMat);
      meshE.name = 'stream-eridanos-east';
      declareRole(meshE,{water:'river'});meshE.userData.mirrorReach=48; // a hand of silty water far off mirrors nothing
      meshE.castShadow = false; meshE.userData.castShadow = false; meshE.receiveShadow = false; meshE.userData.receiveShadow = false;
      root.add(meshE);
    }
    if (westGeos.length) {
      const meshW = new THREE.Mesh(westGeos.length === 1 ? westGeos[0] : mergeGeometries(westGeos, false), eriWestMat);
      meshW.name = 'stream-eridanos-west';
      declareRole(meshW,{water:'river'});meshW.userData.mirrorReach=48; // a hand of silty water far off mirrors nothing
      meshW.castShadow = false; meshW.userData.castShadow = false; meshW.receiveShadow = false; meshW.userData.receiveShadow = false;
      root.add(meshW);
    }
  }

  // Silt, pebbles and steps along the low stream, in the stone they share with the sanctuaries.
  for(const [i,{geometry,at}] of [...eridanosLowWater().chunks,...eridanosBrook()].entries()){
    yield;
    const bank=new THREE.Mesh(geometry,kitMaterial());bank.position.set(...at);bank.name='eridanos:'+(i<eridanosLowWater().chunks.length?'low-water banks':'brook banks');
    bank.castShadow=bank.userData.castShadow=false;bank.receiveShadow=true;
    Object.assign(bank.userData,{walkable:false,streetDetailMaxDist:i<eridanosLowWater().chunks.length?170:300,noMerge:true,interpretation:'Late-summer banks and drawing steps: conjectural.'});
    declareRole(bank,{front:'none',mirrored:false});root.add(bank);
  }

  // 2. Pastoral Ilissos River (W07): live GPU planar reflector reflecting REAL opposite-bank cypresses, plane trees & hillside!
  //    (Opaque terrain shader handles wet dark pebble banks -> ZERO floating transparent apron ghosting reeds!)
  {
    const s = ANCIENT_STREAMS.ilissos;
    const iliOrigin = [678.0, heightAt(678.0, 421.0) + 0.145, 421.0];
    const { material: iliMat, reflectorTarget: iliRefl } = createRiverWaterMaterial({ usePlanarReflector: true, mode: 'ilissos', reflOrigin: iliOrigin });
    iliRefl.position.set(iliOrigin[0], iliOrigin[1], iliOrigin[2]);
    iliRefl.rotation.x = -Math.PI * 0.5;
    root.add(iliRefl);

    const ribbon=buildDrapedRibbonGeometry(s.pts,s.width,.145,3.5,false);
    const mesh=new THREE.Mesh(seatIlissos(ribbon,ilissosLevel,atticaGround),iliMat);
    mesh.name = 'stream-ilissos';
    declareRole(mesh,{water:'river'});
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // 3. Agora Great Drain (W09): level masonry-framed channel + live GPU planar reflector reflecting REAL Tholos & Metroon!
  {
    const drainGeo=drainWater(),mid=drainGeo.attributes.position,k=mid.count>>1;
    const drainOrigin=[mid.getX(k),mid.getY(k),mid.getZ(k)];
    const { material: drainMat, reflectorTarget: drainRefl } = createRiverWaterMaterial({ usePlanarReflector: true, mode: 'drain', reflOrigin: drainOrigin });
    drainRefl.position.set(...drainOrigin);
    drainRefl.rotation.x = -Math.PI * 0.5;
    root.add(drainRefl);
    const drainMesh = new THREE.Mesh(drainGeo, drainMat);
    drainMesh.name = 'agora-great-drain';
    declareRole(drainMesh,{water:'drain'});
    drainMesh.castShadow = false;
    drainMesh.userData.castShadow = false;
    root.add(drainMesh);
  }

  const river=root.getObjectByName('stream-ilissos').geometry;
  const banks=buildStreamEmbankments(river);
  yield;
  root.add(banks);
  const shingle=addIlissosMargins(root,river.attributes.position,atticaGround);
  yield;
  addRiverBars(root,atticaGround,shingle,banks.getObjectByName('athens-riparian-reeds'));
  root.add(buildStreetOfTheTripods(frontLight));
  yield;
  const crossings=buildStreamBridges(mats.street,vergeMat);
  yield;
  const agrai=buildAgraiBridge(heightAt);
  crossings.add(agrai.walk,ilissosFord(root.getObjectByName('stream-ilissos'),heightAt));
  root.add(crossings,agrai.frame);
  if (fantasy) root.add(buildIlissosRotundaPrecinct(mats.ceremonial, kerbMat, vergeMat));
  root.add(buildAgoraStonePathsAndRunnels(mats.ceremonial, kerbMat));

  yield;
  root.userData.roadStairAudit = {
    streetStairs: steepRoadStairs.userData.stairAudit,
    peripatosStairs: peripatosTerrace.getObjectByName('peripatos-south-slope-stairs')?.userData?.stairAudit || null,
  };

  // Flat ground-hugging roads, curbs, verges, stairs, embankments & small tripods never need
  // directional shadow-map passes — eliminates 213 shadow draw calls with ZERO visual change!
  const sharedPaving=new Set(Object.values(mats));
  root.traverse((obj) => {
    if (obj.isMesh || obj.isInstancedMesh) {
      if(sharedPaving.has(obj.material)&&!obj.geometry.hasAttribute('cartOffset')){
        const offLane=new Float32Array(obj.geometry.attributes.position.count).fill(cartOffset(null,0));
        obj.geometry.setAttribute('cartOffset',new THREE.BufferAttribute(offLane,1));
        if(obj.material===mats.street){
          const pos=obj.geometry.attributes.position,station=new Float32Array(2*pos.count);
          for(let i=0;i<pos.count;i++){
            station[i*2]=pos.getX(i);
            station[i*2+1]=pos.getZ(i);
          }
          obj.geometry.setAttribute('roadStation',new THREE.BufferAttribute(station,2));
        }
      }
      obj.castShadow = false;
      obj.userData.castShadow = false;
    }
  });

  // These freestanding shafts cast over the carriageway. Add them after
  // the ground strips have opted out of the directional depth pass.
  root.add(buildRoadMilestones());
  yield;
  return root;
}
/** The same at one go. */
export function buildAthensRoadsAndWaterworks(...how){return whole(()=>roadSteps(...how))}

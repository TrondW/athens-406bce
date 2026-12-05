// City-Planner Procedural Classical Athenian Neighborhoods (~2,000+ Courtyard Oikiai,
// Artisan Workshops, Aristocratic Peristyles, Kilns, Kerameikos Tombs & Suburban Farms).
// Grounded on Rodney S. Young's Industrial District excavations (Houses C & D) and
// Chiara Piccoli's Classical Greek domestic shape grammars; rendered via WebGPU InstancedMesh.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { marbleMaterial } from '../materials/marble.js';
import { heightAt, slopeAt, isWater } from '../world/athens_heightfield.js';
import {
  THEMISTOCLEAN_WALL_RING,
  isInsideThemistocleanWall,
  distToPolylineWithTangent,
  queryNearestRoad,
  isCivicOrWaterExcluded,
  classifyDeme,
  ANCIENT_ROADS,
} from './athens_master_plan.js';
import { mulberry32 } from '../core/rng.js';

function boxGeo(w, h, d, x, y, z, rx = 0, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g.index ? g.toNonIndexed() : g;
}

function gableRoofGeo(w, len, ridgeH, x, y, z, rotY = 0) {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.5, 0);
  s.lineTo(0, ridgeH);
  s.lineTo(w * 0.5, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len * 0.5);
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return g.index ? g.toNonIndexed() : g;
}

/**
 * Build a multi-part Classical Athenian Courtyard House (Oikia) archetype with:
 *   - deep stone foundation socle (seats cleanly on Melite/Koile hills)
 *   - four plastered mudbrick wings around a genuine unroofed central courtyard
 *   - low-pitched Laconian/Corinthian terracotta tiled roofs
 *   - wooden street door, shuttered upper windows, optional shop awning
 */
function buildOikiaArchetype({ W, L, hFront, hBack, hSide, wingDepth = 3.2, shopAwning = false, peristyle = false }) {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];

  // Deep fieldstone socle extending 4.5m underground for sloped hills + 0.6m above grade
  socles.push(boxGeo(W + 0.35, 5.1, L + 0.35, 0, -1.95, 0));

  // Four wings framing an unroofed central courtyard
  const dF = wingDepth;
  const dB = wingDepth + (peristyle ? 1.0 : 0.4);
  const dS = Math.min(wingDepth * 0.82, W * 0.28);
  const midL = Math.max(2.0, L - dF - dB);

  // Back wing (-Z: main oikos / gynaikonitis / upper floor)
  walls.push(boxGeo(W, hBack, dB, 0, 0.6 + hBack * 0.5, -L * 0.5 + dB * 0.5));
  roofs.push(gableRoofGeo(dB + 0.7, W + 0.6, Math.min(1.8, dB * 0.30), 0, 0.6 + hBack, -L * 0.5 + dB * 0.5, Math.PI / 2));

  // Front street wing (+Z: doorway, shopfront or vestibule)
  walls.push(boxGeo(W, hFront, dF, 0, 0.6 + hFront * 0.5, L * 0.5 - dF * 0.5));
  roofs.push(gableRoofGeo(dF + 0.6, W + 0.5, Math.min(1.4, dF * 0.28), 0, 0.6 + hFront, L * 0.5 - dF * 0.5, Math.PI / 2));

  // Left & right side wings enclosing courtyard
  for (const side of [-1, 1]) {
    const sx = side * (W * 0.5 - dS * 0.5);
    const sz = (dB - dF) * 0.5;
    walls.push(boxGeo(dS, hSide, midL + 0.3, sx, 0.6 + hSide * 0.5, sz));
    roofs.push(gableRoofGeo(dS + 0.5, midL + 0.5, Math.min(1.2, dS * 0.28), sx, 0.6 + hSide, sz, 0));
  }

  // Timber street door (+Z facade) & tiny shuttered upper windows
  wood.push(boxGeo(1.45, 2.35, 0.18, -W * 0.18, 1.75, L * 0.5 + 0.04));
  if (hBack > 5.0) {
    wood.push(boxGeo(0.95, 1.05, 0.16, -W * 0.24, 0.6 + hBack - 1.5, -L * 0.5 - 0.04));
    wood.push(boxGeo(0.95, 1.05, 0.16, W * 0.24, 0.6 + hBack - 1.5, -L * 0.5 - 0.04));
  }
  if (hFront > 5.0) {
    wood.push(boxGeo(0.95, 1.05, 0.16, W * 0.22, 0.6 + hFront - 1.4, L * 0.5 + 0.04));
  }

  // Street-front artisan workshop awning (+Z)
  if (shopAwning) {
    wood.push(boxGeo(W * 0.68, 0.16, 2.1, W * 0.12, 3.15, L * 0.5 + 0.95, 0.24));
    wood.push(boxGeo(0.18, 2.9, 0.18, W * 0.42, 1.6, L * 0.5 + 1.85));
    wood.push(boxGeo(0.18, 2.9, 0.18, -W * 0.18, 1.6, L * 0.5 + 1.85));
  }

  // Aristocratic courtyard colonnade posts
  if (peristyle) {
    const cx0 = W * 0.5 - dS - 0.5;
    const cz0 = L * 0.5 - dF - 0.5;
    for (const sx of [-cx0, 0, cx0]) {
      for (const sz of [-cz0, cz0]) {
        walls.push(boxGeo(0.38, 3.4, 0.38, sx, 2.3, sz));
      }
    }
  }

  return {
    socle: mergeGeometries(socles, false),
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
  };
}

/** Build Outer Kerameikos Demosion Sema (State Cemetery) & Street of the Tombs monuments NW of Dipylon. */
function buildKerameikosTombs() {
  const g = new THREE.Group();
  g.name = 'kerameikos-demosion-sema-tombs';
  const marble = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const rnd = mulberry32(4060399);

  const dromos = ANCIENT_ROADS.find((r) => r.id === 'demosion_sema');
  const sacred = ANCIENT_ROADS.find((r) => r.id === 'sacred_way');
  const spots = [];

  for (const road of [dromos, sacred]) {
    if (!road) continue;
    for (let i = 0; i < road.pts.length - 1; i++) {
      const [x0, z0] = road.pts[i], [x1, z1] = road.pts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const dx = (x1 - x0) / len, dz = (z1 - z0) / len;
      const rx = -dz, rz = dx;
      const steps = Math.floor(len / 14);
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        const bx = x0 + (x1 - x0) * t, bz = z0 + (z1 - z0) * t;
        if (isInsideThemistocleanWall(bx, bz)) continue;
        for (const side of [-1, 1]) {
          const dist = road.width * 0.5 + 4.5 + rnd() * 14.0;
          spots.push({
            x: bx + rx * dist * side,
            z: bz + rz * dist * side,
            rotY: -Math.atan2(dz, dx) + (side > 0 ? Math.PI : 0),
            tall: rnd() > 0.45,
          });
        }
      }
    }
  }

  const peribolosGeo = new THREE.BoxGeometry(5.6, 1.8, 3.8);
  const steleGeo = new THREE.BoxGeometry(0.95, 2.35, 0.32);
  const peribIM = new THREE.InstancedMesh(peribolosGeo, poros, spots.length);
  const steleIM = new THREE.InstancedMesh(steleGeo, marble, spots.length);
  peribIM.castShadow = true;
  steleIM.castShadow = true;

  const dummy = new THREE.Object3D();
  spots.forEach((s, idx) => {
    const y = heightAt(s.x, s.z);
    dummy.position.set(s.x, y + 0.7, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(0.8 + (idx % 3) * 0.25, 1, 0.8 + (idx % 2) * 0.3);
    dummy.updateMatrix();
    peribIM.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(s.x, y + 2.45, s.z);
    dummy.scale.set(1, s.tall ? 1.25 : 0.85, 1);
    dummy.updateMatrix();
    steleIM.setMatrixAt(idx, dummy.matrix);
  });
  g.add(peribIM, steleIM);
  return g;
}

/** Build domed Attic pottery & bronze-casting kilns in the Industrial District and Inner Kerameikos. */
function buildArtisanKilns(kilnSpots) {
  const g = new THREE.Group();
  g.name = 'athens-artisan-kilns';
  if (!kilnSpots.length) return g;
  const brick = marbleMaterial({ variant: 'terracotta' });
  const domeGeo = new THREE.CylinderGeometry(1.1, 1.85, 3.4, 12);
  const stackGeo = new THREE.CylinderGeometry(0.45, 0.72, 1.8, 10);
  const domeIM = new THREE.InstancedMesh(domeGeo, brick, kilnSpots.length);
  const stackIM = new THREE.InstancedMesh(stackGeo, brick, kilnSpots.length);
  domeIM.castShadow = true;

  const dummy = new THREE.Object3D();
  kilnSpots.forEach(([x, z], idx) => {
    const y = heightAt(x, z);
    dummy.position.set(x, y + 1.5, z);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    domeIM.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(x, y + 3.9, z);
    dummy.updateMatrix();
    stackIM.setMatrixAt(idx, dummy.matrix);
  });
  g.add(domeIM, stackIM);
  return g;
}

export function buildAthensNeighborhoods() {
  const root = new THREE.Group();
  root.name = 'athens-406bce-neighborhoods';
  const rnd = mulberry32(4060431);

  // 4 authentic Classical Attic courtyard house archetypes
  const archetypes = [
    // 0: Standard 1-story Courtyard Oikia (11x12m)
    buildOikiaArchetype({ W: 10.8, L: 11.8, hFront: 3.6, hBack: 4.1, hSide: 3.4, wingDepth: 3.0 }),
    // 1: Dense 2-story Urban Oikia (Kollytos / Kydathenaion / Skambonidai)
    buildOikiaArchetype({ W: 10.4, L: 12.6, hFront: 4.2, hBack: 6.8, hSide: 4.0, wingDepth: 3.1 }),
    // 2: Artisan Workshop & Street Shopfront (Industrial District / Kerameikos / Agora fringe)
    buildOikiaArchetype({ W: 9.8, L: 11.2, hFront: 3.8, hBack: 5.2, hSide: 3.5, wingDepth: 2.9, shopAwning: true }),
    // 3: Wealthy Aristocratic Peristyle House (Melite / Kydathenaion — House of Callias / Agathon style)
    buildOikiaArchetype({ W: 16.5, L: 17.5, hFront: 4.6, hBack: 7.4, hSide: 4.5, wingDepth: 3.6, peristyle: true }),
  ];

  // Deterministic organic city-block parcel planner across the 215-hectare walled city + suburbs
  const placements = [[], [], [], []];
  const occupied = []; // Simple spatial hash grid (cell = 16m) preventing overlapping houses!
  const cellMap = new Map();
  const cellKey = (cx, cz) => `${cx},${cz}`;

  const isParcelFree = (x, z, radius) => {
    const cx = Math.floor(x / 16), cz = Math.floor(z / 16);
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
    const cx = Math.floor(x / 16), cz = Math.floor(z / 16);
    const k = cellKey(cx, cz);
    if (!cellMap.has(k)) cellMap.set(k, []);
    cellMap.get(k).push({ x, z, r });
    occupied.push({ x, z, r });
  };

  const kilnSpots = [];

  // Pass 1: Dense organic walled city inside the Themistoclean Wall (~15m jittered lattice)
  for (let gx = -940; gx <= 720; gx += 15.5) {
    for (let gz = -880; gz <= 670; gz += 15.5) {
      const x = gx + (rnd() - 0.5) * 6.5;
      const z = gz + (rnd() - 0.5) * 6.5;
      if (!isInsideThemistocleanWall(x, z)) continue;
      if (isWater(x, z) || isCivicOrWaterExcluded(x, z, 5.0)) continue;
      if (slopeAt(x, z, 4.0) > 0.25) continue;

      // Keep clear of the Themistoclean Wall inner patrol road (pomerium / peridromos ~12m!)
      const wallDist = distToPolylineWithTangent(x, z, THEMISTOCLEAN_WALL_RING, true).dist;
      if (wallDist < 12.5) continue;

      // Align house organically to the nearest ancient street & avoid paving over roads!
      const roadInfo = queryNearestRoad(x, z);
      if (roadInfo.clearance < 6.8) continue;

      const deme = classifyDeme(x, z);
      // Natural tiny urban courtyards / pocket plazas (~14% open space)
      if (rnd() < 0.14) continue;

      let archIdx = 0;
      let footprintR = 7.4;
      if (deme === 'industrial_district' || deme === 'inner_kerameikos') {
        archIdx = rnd() < 0.62 ? 2 : 0;
        if (rnd() < 0.07 && kilnSpots.length < 48) {
          kilnSpots.push([x, z]);
          reserveParcel(x, z, 5.0);
          continue;
        }
      } else if (deme === 'melite_koile') {
        archIdx = rnd() < 0.18 ? 3 : rnd() < 0.55 ? 1 : 0;
      } else if (deme === 'kydathenaion' || deme === 'kollytos') {
        archIdx = rnd() < 0.10 ? 3 : rnd() < 0.55 ? 1 : rnd() < 0.80 ? 2 : 0;
      } else {
        archIdx = rnd() < 0.45 ? 1 : rnd() < 0.72 ? 2 : 0;
      }
      if (archIdx === 3) footprintR = 10.6;

      if (!isParcelFree(x, z, footprintR)) continue;
      reserveParcel(x, z, footprintR);

      // Orient house front (+Z) parallel/perpendicular to nearest ancient street tangent!
      const roadAngle = -Math.atan2(roadInfo.tz, roadInfo.tx);
      const rotY = roadAngle + (Math.floor(rnd() * 4) * Math.PI) / 2 + (rnd() - 0.5) * 0.14;
      const scaleXZ = 0.86 + rnd() * 0.26;
      const scaleY = 0.88 + rnd() * 0.24;

      // Subtle warm Mediterranean lime-wash / ochre / terracotta plaster tint
      const wallPalette = [0xf2e8d6, 0xeadac1, 0xe4cfb2, 0xf6efe2, 0xdcc3a2, 0xe8d4b9];
      const roofPalette = [0xc26643, 0xb25737, 0xca734e, 0xa84e30, 0xbd6b47];
      placements[archIdx].push({
        x, y: heightAt(x, z), z, rotY, scaleXZ, scaleY,
        wallHex: wallPalette[Math.floor(rnd() * wallPalette.length)],
        roofHex: roofPalette[Math.floor(rnd() * roofPalette.length)],
      });
    }
  }

  // Pass 2: Suburban Attic farmsteads & olive-press villas outside the walls (Lyceum, Ilissos, Academy)
  for (let i = 0; i < 180; i++) {
    const ang = rnd() * Math.PI * 2;
    const rad = 820 + rnd() * 520;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (isInsideThemistocleanWall(x, z) || isWater(x, z) || isCivicOrWaterExcluded(x, z, 12.0)) continue;
    if (slopeAt(x, z, 5.0) > 0.16) continue;
    if (queryNearestRoad(x, z).clearance < 10.0) continue;
    if (!isParcelFree(x, z, 16.0)) continue;
    reserveParcel(x, z, 16.0);
    placements[0].push({
      x, y: heightAt(x, z), z, rotY: rnd() * Math.PI * 2,
      scaleXZ: 0.95 + rnd() * 0.35, scaleY: 0.9 + rnd() * 0.2,
      wallHex: 0xf4ece0, roofHex: 0xbf6340,
    });
  }

  // Shared TSL materials (white-tinted plaster & terracotta so InstancedMesh per-instance color tints cleanly!)
  const socleMat = marbleMaterial({ variant: 'limestone' });
  const plasterMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0 });
  const roofMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.0 });
  const woodMat = marbleMaterial({ variant: 'timber' });

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let totalHouses = 0;

  archetypes.forEach((arch, idx) => {
    const list = placements[idx];
    if (!list.length) return;
    totalHouses += list.length;

    const socleIM = new THREE.InstancedMesh(arch.socle, socleMat, list.length);
    const wallIM = new THREE.InstancedMesh(arch.wall, plasterMat, list.length);
    const roofIM = new THREE.InstancedMesh(arch.roof, roofMat, list.length);
    const woodIM = new THREE.InstancedMesh(arch.wood, woodMat, list.length);

    wallIM.castShadow = true; wallIM.receiveShadow = true;
    roofIM.castShadow = true; roofIM.receiveShadow = true;
    socleIM.receiveShadow = true;

    list.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.set(p.scaleXZ, p.scaleY, p.scaleXZ);
      dummy.updateMatrix();
      socleIM.setMatrixAt(i, dummy.matrix);
      wallIM.setMatrixAt(i, dummy.matrix);
      roofIM.setMatrixAt(i, dummy.matrix);
      woodIM.setMatrixAt(i, dummy.matrix);

      col.setHex(p.wallHex);
      wallIM.setColorAt(i, col);
      col.setHex(p.roofHex);
      roofIM.setColorAt(i, col);
    });
    wallIM.instanceColor.needsUpdate = true;
    roofIM.instanceColor.needsUpdate = true;
    root.add(socleIM, wallIM, roofIM, woodIM);
  });

  root.add(buildArtisanKilns(kilnSpots));
  root.add(buildKerameikosTombs());

  console.log(`[city] built ${totalHouses} Classical Attic courtyard houses, ${kilnSpots.length} kilns, & Kerameikos tombs.`);
  return { group: root, houseCount: totalHouses };
}

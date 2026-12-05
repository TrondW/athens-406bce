// Ancient Road Network, Panathenaic Way, Eridanos & Ilissos Streams, Bridges,
// Great Drain, and the 5th-Century Street of the Tripods.
import * as THREE from 'three/webgpu';
import { color, float, positionWorld, mix, smoothstep, mx_noise_float } from 'three/tsl';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { heightAt } from '../world/athens_heightfield.js';
import { ANCIENT_ROADS, ANCIENT_STREAMS } from './athens_master_plan.js';

/** Subdivide a polyline into smooth terrain-conforming ribbon geometry draped on heightAt(x, z). */
function buildDrapedRibbonGeometry(pts, width, yOffset = 0.22, stepM = 8.0) {
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.ceil(len / stepM));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  dense.push(pts[pts.length - 1]);

  const positions = new Float32Array(dense.length * 2 * 3);
  const uvs = new Float32Array(dense.length * 2 * 2);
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
    const rx = -dz, rz = dx;
    const hw = width * 0.5;

    const lx = x - rx * hw, lz = z - rz * hw;
    const rxp = x + rx * hw, rzp = z + rz * hw;

    // Sample left, center, right so the road sits flush without cutting under sloped hills
    const yC = heightAt(x, z);
    const yL = Math.max(heightAt(lx, lz), yC - 0.8) + yOffset;
    const yR = Math.max(heightAt(rxp, rzp), yC - 0.8) + yOffset;

    const base = i * 2;
    positions[base * 3] = lx; positions[base * 3 + 1] = yL; positions[base * 3 + 2] = lz;
    positions[(base + 1) * 3] = rxp; positions[(base + 1) * 3 + 1] = yR; positions[(base + 1) * 3 + 2] = rzp;
    uvs[base * 2] = 0; uvs[base * 2 + 1] = dist * 0.1;
    uvs[(base + 1) * 2] = 1; uvs[(base + 1) * 2 + 1] = dist * 0.1;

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

function createRoadMaterial(style) {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: style === 'ceremonial' ? 0.78 : 0.90,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const wp = positionWorld;
  const n = mx_noise_float(wp.mul(0.28)).mul(0.5).add(0.5);
  const baseHex = style === 'ceremonial' ? 0xd2c3a7 : style === 'arterial' ? 0xc0ab8a : 0xb19c7b;
  const darkHex = style === 'ceremonial' ? 0xb4a282 : 0x937f61;
  mat.colorNode = mix(color(darkHex), color(baseHex), n);
  return mat;
}

function createStreamMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.18,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const n = mx_noise_float(positionWorld.mul(0.35)).mul(0.5).add(0.5);
  mat.colorNode = mix(color(0x285660), color(0x4b7f82), n);
  return mat;
}

/** Build 5th-c. bronze victory tripods on plain stone bases lining the Street of the Tripods. */
function buildStreetOfTheTripods() {
  const g = new THREE.Group();
  g.name = 'street-of-the-tripods';
  const road = ANCIENT_ROADS.find((r) => r.id === 'street_of_tripods');
  if (!road) return g;

  const marble = marbleMaterial({ variant: 'pentelic' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const pts = road.pts;
  const spots = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const dx = (x1 - x0) / len, dz = (z1 - z0) / len;
    const rx = -dz, rz = dx;
    const count = Math.max(1, Math.floor(len / 28));
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count;
      const side = (i + k) % 2 === 0 ? 1 : -1;
      spots.push([x0 + (x1 - x0) * t + rx * 4.4 * side, z0 + (z1 - z0) * t + rz * 4.4 * side]);
    }
  }

  const baseGeo = new THREE.BoxGeometry(1.5, 2.6, 1.5);
  const bowlGeo = new THREE.SphereGeometry(0.55, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55);
  const legGeo = new THREE.CylinderGeometry(0.05, 0.06, 1.4, 6);

  for (const [x, z] of spots) {
    const y = heightAt(x, z);
    const b = new THREE.Mesh(baseGeo, marble);
    b.position.set(x, y + 1.1, z);
    b.castShadow = true;
    g.add(b);
    const bowl = new THREE.Mesh(bowlGeo, gold);
    bowl.position.set(x, y + 3.45, z);
    g.add(bowl);
    for (let a = 0; a < 3; a++) {
      const ang = (a / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(legGeo, bronze);
      leg.position.set(x + Math.cos(ang) * 0.36, y + 2.85, z + Math.sin(ang) * 0.36);
      g.add(leg);
    }
  }
  return g;
}

/** Build small stone footbridges where ancient roads cross the Eridanos & Ilissos streams. */
function buildStreamBridges() {
  const g = new THREE.Group();
  g.name = 'athens-stream-bridges';
  const stone = marbleMaterial({ variant: 'poros' });
  const bridges = [
    { x: -375, z: -538, rotY: 0.4, w: 9.0, l: 10.0 },  // Panathenaic Way / Agora N crossing Eridanos
    { x: -725, z: -725, rotY: 0.7, w: 8.0, l: 11.0 },  // Sacred Gate Eridanos culvert bridge
    { x: 645, z: 438, rotY: -0.5, w: 7.5, l: 14.0 },   // Road to Artemis Agrotera crossing Ilissos
    { x: 145, z: 685, rotY: 0.3, w: 7.5, l: 14.0 },    // Itonian/Phaleron Road crossing Ilissos
  ];
  for (const b of bridges) {
    const y = heightAt(b.x, b.z);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(b.w, 1.4, b.l), stone);
    deck.position.set(b.x, y + 1.1, b.z);
    deck.rotation.y = b.rotY;
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, b.l), stone);
      rail.position.set(b.x + Math.cos(b.rotY) * side * (b.w * 0.45), y + 2.1, b.z - Math.sin(b.rotY) * side * (b.w * 0.45));
      rail.rotation.y = b.rotY;
      g.add(rail);
    }
  }
  return g;
}

export function buildAthensRoadsAndWaterworks() {
  const root = new THREE.Group();
  root.name = 'athens-roads-and-waterworks';

  const mats = {
    ceremonial: createRoadMaterial('ceremonial'),
    arterial: createRoadMaterial('arterial'),
    lane: createRoadMaterial('lane'),
  };

  for (const road of ANCIENT_ROADS) {
    const geo = buildDrapedRibbonGeometry(road.pts, road.width, 0.24, 9.0);
    const mesh = new THREE.Mesh(geo, mats[road.style] || mats.arterial);
    mesh.name = `road-${road.id}`;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // Open Classical Eridanos & Ilissos Streams + Agora Great Drain
  const streamMat = createStreamMaterial();
  for (const key of ['eridanos', 'ilissos']) {
    const s = ANCIENT_STREAMS[key];
    const geo = buildDrapedRibbonGeometry(s.pts, s.width, 0.32, 12.0);
    const mesh = new THREE.Mesh(geo, streamMat);
    mesh.name = `stream-${key}`;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  const drainGeo = buildDrapedRibbonGeometry(ANCIENT_STREAMS.greatDrain.pts, 2.2, 0.18, 6.0);
  const drainMesh = new THREE.Mesh(drainGeo, marbleMaterial({ variant: 'limestone' }));
  drainMesh.name = 'agora-great-drain';
  root.add(drainMesh);

  root.add(buildStreetOfTheTripods());
  root.add(buildStreamBridges());

  return root;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { DoubleSide, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { approaches, buildParthenon, parthenon } from '../src/arch/parthenon.js';
import { Building } from '../src/arch/build.js';
import { tiledRoof } from '../src/arch/entablature.js';
import { MeshBuilder } from '../src/arch/geom.js';
import { antefix } from '../src/arch/ornament.js';
import { acropolisBalustradeRuns } from '../src/world/athens_acropolis_detail.js';
import { addDoricPolychromyBands } from '../src/world/athens_monuments.js';

const temple = buildParthenon(approaches(2, () => 0));
const { yTop, yRidge, half, az, fA, ovE } = temple.info.anchors;
const stone = new Mesh(temple.mb.marble.geometry(), new MeshBasicMaterial({ side: DoubleSide }));
const points = stone.geometry.attributes.position;

test('each long eave has 65 freestanding palmettes and two shallow corner reliefs', () => {
  const { pitch, yEaves } = temple.info.anchors;
  const tiles = temple.mb.roof.geometry().attributes.position;
  const step = 68.425 / 66;
  for (const side of [-1, 1]) {
    const tips = new Set(), reliefs = new Set();
    for (let i = 0; i < points.count; i++) {
      // The outward face of the central petal peaks 478 mm above the eave.
      // Separate the shallow carvings from full tile ends by their projection.
      const depth = side * points.getX(i) - half;
      if (depth < 0.025 || Math.abs(points.getY(i) - yEaves - 0.478) > 0.001) continue;
      // Merge the coincident tip vertices after rotating the centre ornament.
      (depth < 0.06 ? reliefs : tips).add(Math.round(points.getZ(i) * 1e5) / 1e5);
    }
    const positions = [...tips].sort((a, b) => a - b);
    assert.equal(positions.length, 65);
    assert.equal(reliefs.size, 2);
    assert.ok(Math.abs(Math.min(...reliefs) + 68.425 / 2) < 1e-5);
    assert.ok(Math.abs(Math.max(...reliefs) - 68.425 / 2) < 1e-5);
    positions.forEach((z, i) => assert.ok(Math.abs(z - (i - 32) * step) < 1e-5));

    // Undo the roof pitch to measure the front edges of the actual cover tiles.
    const long = new Set(), short = new Set();
    for (let i = 0; i < tiles.count; i++) {
      const x = half - side * tiles.getX(i), y = tiles.getY(i) - yEaves;
      const run = x * Math.cos(pitch) + y * Math.sin(pitch);
      if (y * Math.cos(pitch) - x * Math.sin(pitch) < 0.11) continue;
      if (Math.abs(run - 0.01) < 1e-5) long.add(tiles.getZ(i));
      if (Math.abs(run - 0.75) < 1e-5) short.add(tiles.getZ(i));
    }
    const centres = corners => {
      const zs = [...corners].sort((a,b) => a-b);
      return Array.from({ length: zs.length / 2 }, (_, i) => (zs[2*i] + zs[2*i+1]) / 2);
    };
    const leading = centres(long), narrow = centres(short);
    assert.equal(leading.length, 32);
    assert.equal(narrow.length, 68);
    assert.ok(Math.abs(narrow[0] + 68.425 / 2) < 1e-5);
    assert.ok(Math.abs(narrow.at(-1) - 68.425 / 2) < 1e-5);
    positions.forEach((z, i) => {
      const axis = i % 2 ? leading[(i-1)/2] : (narrow[i+1] + narrow[i+2]) / 2;
      assert.ok(Math.abs(z - axis) < 1e-5);
    });
  }
});

test('each end relief is visible beside a projecting lion on a solid flank return', () => {
  const { yEaves } = temple.info.anchors;
  const front = new Mesh(stone.geometry, new MeshBasicMaterial());
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    const depth = (z, h) => {
      const origin = new Vector3(side * (half + 0.5), yEaves + h, end * z);
      const ray = new Raycaster(origin, new Vector3(-side, 0, 0), 0, 0.6);
      const hit = ray.intersectObject(front, false)[0];
      assert.ok(hit, 'continuous front face');
      return side * hit.point.x - half;
    };
    const block = depth(34.45, 0.2);
    const petal = depth(68.425 / 2, 0.38);
    const nose = depth(34.75, 0.13), mouth = depth(34.75, 0.05);
    assert.ok(petal > block + 0.02 && petal < block + 0.05);
    assert.ok(nose > block + 0.15 && mouth < nose - 0.08 && mouth > block);
  }
});

test('the eaves and ridge leave both gables clear and preserve the roof endpoints', () => {
  const { D } = temple.info.anchors;
  const roof = temple.mb.roof.geometry(), ridge = temple.mb.dome.geometry();
  roof.computeBoundingBox();
  ridge.computeBoundingBox();
  const end = az + fA + ovE - 0.1 * D;
  assert.ok(Math.abs(roof.boundingBox.min.z + end) < 1e-5);
  assert.ok(Math.abs(roof.boundingBox.max.z - end) < 1e-5);
  assert.ok(ridge.boundingBox.min.z > -az && ridge.boundingBox.max.z < az);
  for (let i = 0; i < points.count; i++) {
    const z = Math.abs(points.getZ(i));
    if (points.getY(i) > yRidge + 0.6) assert.ok(z > az, 'apex flower clears ridge tiles');
    if (Math.abs(points.getX(i)) > half - 1.4 && points.getY(i) > yTop + 1.3)
      assert.ok(z > az, 'winged figure clears eave palmettes');
  }
});

test('other tiled roofs retain their ordinary gilded tile ends at both detail levels', () => {
  for (const detail of [0.2, 0.8]) {
    const b = new Building('Unmeasured roof'), end = new MeshBuilder();
    tiledRoof(b, { xo: 5, z0: -12, z1: 12, yEaves: 7, pitch: 0.2, antefixes: true, gild: 0.8, detail });
    antefix(end, 0.42, 0.05, detail);
    assert.equal(b.mb.marble.count, 0);
    assert.equal(b.mb.gold.count, end.count * 2 * (Math.floor(24 / 0.76) - 1));
  }
});

test('each gable carries a marble flower rising over three metres above the ridge', () => {
  const heights = [-Infinity, -Infinity];
  for (let i = 0; i < points.count; i++) {
    if (Math.abs(points.getX(i)) > 1 || Math.abs(points.getZ(i)) < az) continue;
    const end = points.getZ(i) > 0 ? 1 : 0;
    heights[end] = Math.max(heights[end], points.getY(i));
  }
  for (const y of heights) assert.ok(y > yRidge + 3);
  const gilt = temple.mb.gold.geometry();
  gilt.computeBoundingBox();
  assert.ok(gilt.boundingBox.max.y < yRidge + 1);
});

test('the four winged figures stand on level plinths embedded in the sloping cornice', () => {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const z = sz * (az + fA + 0.35 * ovE);
    // Probe the exposed shoulders of the plinth, clear of the figure's feet.
    const shoulders = [0.07, 0.8].map(inset => {
      const origin = new Vector3(sx * (half - inset), yTop + 1.05, z);
      const ray = new Raycaster(origin, new Vector3(0, -1, 0), 0, 0.75);
      // The carved return adds a second horizontal stone at the outer shoulder.
      const hits = ray.intersectObject(stone, false);
      return [hits[0].point.y, hits.find(hit => hit.face.normal.y > 0 && hit.face.normal.y < 0.99).point.y,
        hits.find(hit => hit.face.normal.y < -0.99).point.y];
    });
    const [outer, inner] = shoulders;
    assert.ok(Math.abs(outer[0] - inner[0]) < 1e-5, 'level top');
    assert.ok(Math.abs(outer[2] - inner[2]) < 1e-5, 'level underside');
    assert.ok(inner[0] > inner[1] && inner[1] > outer[1] && outer[1] > outer[2],
      'the rising cornice intersects both ends of the plinth');

    const waist = [], wings = [];
    for (let i = 0; i < points.count; i++) {
      const x = sx * points.getX(i);
      if (x < half - 1.45 || Math.abs(points.getZ(i) - z) > 0.85) continue;
      const h = points.getY(i) - outer[0];
      if (h > 0.7 && h < 1.1) waist.push(x);
      if (h > 2) wings.push(x);
    }
    assert.ok(waist.length && wings.length);
    const width = xs => Math.max(...xs) - Math.min(...xs);
    assert.ok(width(wings) > 2 * width(waist));
  }
});

test('the shared Blender and runtime paint layer leaves Parthenon corners clear', () => {
  const materials = Object.fromEntries(
    ['stoaBlue', 'stoaRed', 'eggAndDart', 'weatheredGilt', 'parian', 'gold', 'bronze']
      .map(k => [k, new MeshBasicMaterial()]));
  const { W, L, colH, front, side, pitch } = parthenon;
  const g = new Group();
  addDoricPolychromyBands(g, W, L, colH, front, side, pitch, { materials, emblems: false });
  assert.ok(g.getObjectByName('doric:raking-sima-madder'));
  assert.equal(g.getObjectByName('doric:corner-akroteria-gilt'), undefined);
  assert.equal(g.getObjectByName('doric:flank-spouts'), undefined);
  const other = new Group();
  addDoricPolychromyBands(other, 13.7, 31.77, 5.71, 6, 13, pitch,
    { materials, emblems: false, roofOrnaments: true });
  assert.ok(other.getObjectByName('doric:corner-akroteria-gilt'));
  assert.equal(other.getObjectByName('doric:flank-spouts').count, 50);
});

test('the six turned baluster runs appear only in the fantasy comparison', () => {
  assert.deepEqual(acropolisBalustradeRuns(), []);
  assert.equal(acropolisBalustradeRuns(true).length, 6);
});

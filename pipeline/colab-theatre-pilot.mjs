// Standalone Theatre of Dionysus irradiance pilot (ATI1 v2 -> out/baker -> ATO1).
// Compares a dense 1.5 m probe grid across the concave timber koilon against the
// existing ~22 m coarse src/data/irradiance/city.bin field WITHOUT modifying runtime assets.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Matrix4, Vector3 } from 'three';
import { loadAthensTerrain, heightAt } from '../src/world/athens_heightfield.js';
import { buildSouthCliffGeometry } from '../src/world/athens_terrain_mesh.js';
import { buildDionysosAuditorium } from '../src/arch/dionysos-auditorium.js';
import { buildDionysosSkene } from '../src/arch/dionysos-skene.js';
import { buildArchaicDionysus } from '../src/arch/dionysos-temple.js';
import { buildOdeionOfPericles } from '../src/world/athens_monuments.js';
import { MONUMENTS_406BCE as monuments } from '../src/data/monuments_406bce.js';
import { bearingToRotY } from '../src/geo/enu.js';
import { computeAthensSkyState } from '../src/geo/ephemeris.js';
import { decodeRegion } from '../src/core/irradiance-data.js';

const OUT_DIR = 'out/colab';
mkdirSync(OUT_DIR, { recursive: true });
const tracer = 'out/baker';
if (!existsSync(tracer)) throw Error('Compile out/baker first: c++ -std=c++17 -O3 -pthread pipeline/radiance/baker.cpp -o out/baker');

// CLI args: --spp 128 --bounces 5 --threads 8
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? Number(args[i + 1]) : d; };
const spp = arg('--spp', 128);
const bounces = arg('--bounces', 5);
const threads = arg('--threads', Number(process.env.ATHENS_THREADS || 8));

// Theatre of Dionysus center + dense 1.5 m nested volume
const theatre = monuments.theatre_dionysus;
const [cx, cz] = theatre.enu;
const W = 84, D = 76;          // metres covering koilon, skene, south cliff toe & sanctuary edge
const ox = cx - W / 2;
const oz = cz - D / 2;
const w = 56, h = 50;          // ~1.5 m floor lightmap texels
const nx = 57, ny = 9, nz = 51; // 1.5 m XZ probe spacing (~14.5x finer than city.bin!)
const dx = W / (nx - 1), dz = D / (nz - 1), dy = 1.65;

// Match exact ephemeris sun vector used by pipeline/bake-irradiance.mjs
const sun = computeAthensSkyState({ localSolarHour: 15.25 }).sun.dir;

// Linear diffuse albedos matching bake-irradiance.mjs
const earth = [0.397, 0.341, 0.275];
const marble = [0.64, 0.59, 0.49];
const timber = [0.24, 0.17, 0.11];
const cliff = [0.46, 0.36, 0.26];

globalThis.fetch = async url => new Response(readFileSync(String(url).startsWith('/') ? '.' + url : url));
await loadAthensTerrain();

// Triangle stream collector (15 float32s per tri: v0, v1, v2, albedo, emission)
const chunks = [];
let buf = new Float32Array(15 * 4096), n = 0, count = 0;
function pushTri(a, b, c, color) {
  if (n + 15 > buf.length) {
    chunks.push(buf.subarray(0, n));
    buf = new Float32Array(15 * 4096);
    n = 0;
  }
  buf[n++] = a[0]; buf[n++] = a[1]; buf[n++] = a[2];
  buf[n++] = b[0]; buf[n++] = b[1]; buf[n++] = b[2];
  buf[n++] = c[0]; buf[n++] = c[1]; buf[n++] = c[2];
  buf[n++] = color[0]; buf[n++] = color[1]; buf[n++] = color[2];
  buf[n++] = 0; buf[n++] = 0; buf[n++] = 0;
  count++;
}

const vTmp = new Vector3();
function addGeo(geo, mat, color) {
  if (!geo?.attributes?.position) return;
  const pos = geo.attributes.position;
  const idx = geo.index;
  const total = idx ? idx.count : pos.count;
  const get = i => {
    const vi = idx ? idx.getX(i) : i;
    vTmp.fromBufferAttribute(pos, vi).applyMatrix4(mat);
    return [vTmp.x, vTmp.y, vTmp.z];
  };
  for (let i = 0; i + 2 < total; i += 3) {
    pushTri(get(i), get(i + 1), get(i + 2), color);
  }
}

function addLocalTerrain(x0, z0, x1, z1, step = 2.0) {
  const cols = Math.ceil((x1 - x0) / step);
  const rows = Math.ceil((z1 - z0) / step);
  const sx = (x1 - x0) / cols, sz = (z1 - z0) / rows;
  for (let rz = 0; rz < rows; rz++) {
    for (let cx2 = 0; cx2 < cols; cx2++) {
      const ax = x0 + cx2 * sx, az = z0 + rz * sz;
      const bx = ax + sx, bz = az + sz;
      const p00 = [ax, heightAt(ax, az), az];
      const p10 = [bx, heightAt(bx, az), az];
      const p01 = [ax, heightAt(ax, bz), bz];
      const p11 = [bx, heightAt(bx, bz), bz];
      pushTri(p00, p01, p10, earth);
      pushTri(p10, p01, p11, earth);
    }
  }
}

const pose = (x, y, z, ry = 0) => new Matrix4().makeRotationY(ry).setPosition(x, y, z);

console.log('[1/4] Building Theatre of Dionysus ATI1 v2 scene...');
// Terrain apron covering Theatre + surrounding bounce hills
addLocalTerrain(cx - 120, cz - 110, cx + 140, cz + 100, 2.5);
// Acropolis South Cliff right behind koilon (major warm ochre bounce source!)
addGeo(buildSouthCliffGeometry(), new Matrix4(), cliff);
// Theatre of Dionysus timber ikria auditorium & skene
const tBase = pose(cx, heightAt(cx, cz), cz, bearingToRotY(theatre.bearingDeg));
const aud = buildDionysosAuditorium(heightAt);
for (const [name, part] of Object.entries(aud.mb)) {
  if (!part.empty) {
    const col = (name === 'orchestra' || name === 'earth') ? earth : (name === 'stone' || name === 'base') ? marble : timber;
    addGeo(part.geometry(), tBase, col);
  }
}
const skeneColors = { frame: timber, cedar: timber, plaster: marble, red: [0.31, 0.05, 0.02], blue: [0.04, 0.08, 0.14] };
for (const [name, part] of Object.entries(buildDionysosSkene().mb)) {
  if (!part.empty) addGeo(part.geometry(), tBase, skeneColors[name] ?? earth);
}
// Nearby Archaic Dionysus temple (south)
try {
  const sanct = buildArchaicDionysus(heightAt);
  sanct.updateMatrixWorld(true);
  sanct.traverse(o => {
    if (o.isMesh && o.geometry) {
      const col = /bronze/.test(o.name) ? [0.13, 0.086, 0.046] : /roof/.test(o.name) ? [0.42, 0.155, 0.068] : marble;
      addGeo(o.geometry, o.matrixWorld, col);
    }
  });
} catch (e) {
  console.warn('Skipping archaic sanctuary mesh:', e.message);
}
// Odeion of Pericles silhouette (east bounce occluder)
try {
  const od = buildOdeionOfPericles();
  od.updateMatrixWorld(true);
  od.traverse(o => {
    if (o.isMesh && o.geometry) {
      const col = /terracotta|roof/.test(o.name) ? [0.42, 0.17, 0.078] : /timber/.test(o.name) ? timber : marble;
      addGeo(o.geometry, o.matrixWorld, col);
    }
  });
} catch (e) {
  console.warn('Skipping Odeion mesh:', e.message);
}
if (n > 0) chunks.push(buf.subarray(0, n));

const texels = new Float32Array(w * h * 6);
const elevations = new Float32Array(nx * nz);
for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
  const X = ox + (x + 0.5) * W / w, Z = oz + (z + 0.5) * D / h;
  texels.set([X, heightAt(X, Z) + 0.05, Z, 0, 1, 0], 6 * (x + z * w));
}
for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
  elevations[x + nx * z] = heightAt(ox + x * dx, oz + z * dz);
}

const inputPath = `${OUT_DIR}/theatre-scene.ati`;
const outputPath = `${OUT_DIR}/theatre-light.ato`;
const headerU = new Uint32Array([0x31495441, count, w, h, nx, ny, nz, 2]);
const headerF = new Float32Array([ox, 0.56, oz, dx, dy, dz, ...sun, 4.1, 3.72, 3.13, 0.28, 0.359, 0.48, 0]);
const bytes = Buffer.concat([headerU, headerF, ...chunks, texels, elevations].map(v => Buffer.from(v.buffer, v.byteOffset, v.byteLength)));
writeFileSync(inputPath, bytes);
const inputHash = createHash('sha256').update(bytes).digest('hex');
console.log(`  Wrote ${inputPath}: ${count.toLocaleString()} tris, ${(bytes.byteLength / 1048576).toFixed(1)} MB, ${w * h} texels, ${nx * ny * nz} probes (SHA ${inputHash.slice(0, 12)})`);

console.log(`[2/4] Baking with out/baker (spp=${spp}, bounces=${bounces}, threads=${threads})...`);
const t0 = performance.now();
execFileSync(tracer, [inputPath, outputPath, String(spp), String(bounces), String(threads)], { stdio: 'inherit' });
const bakeSec = (performance.now() - t0) / 1000;
console.log(`  Done in ${bakeSec.toFixed(2)}s`);

console.log('[3/4] Comparing dense 1.5 m Theatre pilot vs coarse ~22 m city.bin...');
const raw = readFileSync(outputPath);
const probeOff = 96 + 12 * w * h;
const pilotProbes = new Float32Array(raw.buffer, raw.byteOffset + probeOff, 12 * nx * ny * nz);

// Decode existing city.bin (Float16 coefficients)
const cityBuf = readFileSync('src/data/irradiance/city.bin');
const city = decodeRegion(cityBuf.buffer.slice(cityBuf.byteOffset, cityBuf.byteOffset + cityBuf.byteLength));
function halfToFloat(h16) {
  const s = (h16 & 0x8000) >> 15, e = (h16 & 0x7c00) >> 10, f = h16 & 0x03ff;
  if (e === 0) return (s ? -1 : 1) * Math.pow(2, -14) * (f / 1024);
  if (e === 31) return f ? NaN : (s ? -Infinity : Infinity);
  return (s ? -1 : 1) * Math.pow(2, e - 15) * (1 + f / 1024);
}
function sampleCity(wx, wy, wz, nxN = 0, nyN = 1, nzN = 0) {
  const qx = Math.max(0, Math.min(city.nx - 1.001, (wx - city.origin[0]) / city.step[0]));
  const qz = Math.max(0, Math.min(city.nz - 1.001, (wz - city.origin[2]) / city.step[2]));
  const ix = Math.floor(qx), iz = Math.floor(qz);
  const fx = qx - ix, fz = qz - iz;
  const tap = (tx, tz) => {
    const idx = 16 * (tx + city.nx * (1 + tz * city.ny)); // slice y=1 (~4.4 m)
    const c = [halfToFloat(city.probes[idx]), halfToFloat(city.probes[idx + 1]), halfToFloat(city.probes[idx + 2])];
    const cx2 = [halfToFloat(city.probes[idx + 4]), halfToFloat(city.probes[idx + 5]), halfToFloat(city.probes[idx + 6])];
    const cy2 = [halfToFloat(city.probes[idx + 8]), halfToFloat(city.probes[idx + 9]), halfToFloat(city.probes[idx + 10])];
    const cz2 = [halfToFloat(city.probes[idx + 12]), halfToFloat(city.probes[idx + 13]), halfToFloat(city.probes[idx + 14])];
    return [
      Math.max(0, c[0] + cx2[0] * nxN + cy2[0] * nyN + cz2[0] * nzN),
      Math.max(0, c[1] + cx2[1] * nxN + cy2[1] * nyN + cz2[1] * nzN),
      Math.max(0, c[2] + cx2[2] * nxN + cy2[2] * nyN + cz2[2] * nzN),
    ];
  };
  const a = tap(ix, iz), b = tap(ix + 1, iz), c = tap(ix, iz + 1), d = tap(ix + 1, iz + 1);
  return [0, 1, 2].map(k => (a[k] * (1 - fx) + b[k] * fx) * (1 - fz) + (c[k] * (1 - fx) + d[k] * fx) * fz);
}
function samplePilot(ix, iy, iz, nxN = 0, nyN = 1, nzN = 0) {
  const base = 12 * (ix + nx * (iy + ny * iz));
  return [0, 1, 2].map(k => Math.max(0,
    pilotProbes[base + k] +
    pilotProbes[base + 3 + k] * nxN +
    pilotProbes[base + 6 + k] * nyN +
    pilotProbes[base + 9 + k] * nzN
  ));
}

// Compute slice y=1 (~2.2 m above grade) matrices for Python plotting & stats
const citySlice = [], pilotSlice = [];
const luma = rgb => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
const westStats = { city: [], pilot: [] }, eastStats = { city: [], pilot: [] }, orchStats = { city: [], pilot: [] };
for (let iz = 0; iz < nz; iz++) {
  const cRow = [], pRow = [];
  for (let ix = 0; ix < nx; ix++) {
    const wx = ox + ix * dx, wz = oz + iz * dz;
    const wy = elevations[ix + nx * iz] + 2.2;
    const cRgb = sampleCity(wx, wy, wz, 0, 1, 0);
    const pRgb = samplePilot(ix, 1, iz, 0, 1, 0);
    cRow.push(cRgb); pRow.push(pRgb);
    const relX = wx - cx, relZ = wz - cz;
    if (relX < -8 && relX > -28 && relZ < 4 && relZ > -22) { westStats.city.push(luma(cRgb)); westStats.pilot.push(luma(pRgb)); }
    if (relX > 8 && relX < 28 && relZ < 4 && relZ > -22) { eastStats.city.push(luma(cRgb)); eastStats.pilot.push(luma(pRgb)); }
    if (Math.hypot(relX, relZ - 4) < 10) { orchStats.city.push(luma(cRgb)); orchStats.pilot.push(luma(pRgb)); }
  }
  citySlice.push(cRow); pilotSlice.push(pRow);
}
const mean = a => a.length ? +(a.reduce((s, v) => s + v, 0) / a.length).toFixed(4) : 0;
const warmth = (grid) => {
  let r = 0, b = 0, c = 0;
  for (const row of grid) for (const px of row) { r += px[0]; b += px[2]; c++; }
  return +(r / Math.max(1e-6, b)).toFixed(3);
};

// Spatial detail metric: mean absolute gradient between adjacent 1.5 m cells
function detailScore(grid) {
  let sum = 0, cnt = 0;
  for (let z = 0; z < nz; z++) for (let x = 1; x < nx; x++) {
    sum += Math.abs(luma(grid[z][x]) - luma(grid[z][x - 1]));
    cnt++;
  }
  return +(sum / cnt).toFixed(5);
}

const summary = {
  id: 'theatre_dionysus_pilot',
  centerENU: [cx, cz],
  boundsM: { W, D, ox, oz },
  spacingM: { cityXZ: [city.step[0], city.step[2]], pilotXZ: [+dx.toFixed(2), +dz.toFixed(2)], pilotY: dy },
  resolutionGain: +(city.step[0] / dx).toFixed(1),
  sunDir: sun.map(v => +v.toFixed(4)),
  triangles: count,
  texels: w * h,
  probes: nx * ny * nz,
  spp, bounces, threads,
  bakeSecondsCPU: +bakeSec.toFixed(2),
  projectedColab: {
    note: 'Conservative estimates for 3,072 spp / 6 bounces (24x samples vs pilot) on 1.5 m Theatre volume',
    cpu8ThreadSec: +(bakeSec * (3072 / spp) * 1.15).toFixed(1),
    colabL4OptixSec: +(bakeSec * (3072 / spp) * 1.15 / 18).toFixed(1),
    colabA100OptixSec: +(bakeSec * (3072 / spp) * 1.15 / 40).toFixed(1),
  },
  inputSHA256: inputHash,
  sliceYAboveGradeM: 2.2,
  zonesMeanLuma: {
    westShadedIkria: { city: mean(westStats.city), pilot: mean(westStats.pilot) },
    eastSunlitIkria: { city: mean(eastStats.city), pilot: mean(eastStats.pilot) },
    orchestra: { city: mean(orchStats.city), pilot: mean(orchStats.pilot) },
  },
  spatialDetailGrad: { city: detailScore(citySlice), pilot: detailScore(pilotSlice) },
  warmthRatioRB: { city: warmth(citySlice), pilot: warmth(pilotSlice) },
  citySlice,
  pilotSlice,
};
writeFileSync(`${OUT_DIR}/theatre-gi-pilot.json`, JSON.stringify(summary));
console.log('[4/4] Summary:', JSON.stringify({ ...summary, citySlice: undefined, pilotSlice: undefined }, null, 2));

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseCloth, restOf, gaitOf, turnOf, swing} from '../src/living/cloth.js';
import {helmet} from '../src/living/helmet.js';

const names = ['tunic', 'exomis', 'peplos', 'chiton', 'himation', 'scythian', 'chlamys'];
const files = new Map(await Promise.all(names.map(async n => {
  const b = await readFile(new URL(`../assets/dress/${n}.cloth`, import.meta.url));
  return [n, await parseCloth(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))];
})));

test('every garment is whole: points, joints, weights and triangles', () => {
  for (const [n, d] of files) {
    assert.ok(d.position.every(Number.isFinite) && d.normal.every(Number.isFinite), n);
    for (let v = 0; v < d.vertices; v++) {
      const w = d.weights.subarray(4 * v, 4 * v + 4);
      assert.equal(w[0] + w[1] + w[2] + w[3], 255, `${n} ${v}`);
      assert.ok(d.joints.subarray(4 * v, 4 * v + 4).every(j => j < d.bones.length), n);
    }
    const count = d.lists.map(l => l.length / 3);
    for (const l of d.lists) assert.ok(l.every(i => i < d.vertices), n);
    for (let i = 1; i < count.length; i++) assert.ok(count[i] < count[i - 1] * .5, `${n}: each step away is much lighter`);
    if (n !== 'scythian') assert.ok(count[2] < 4500 && count[3] < 1200 && count[4] < 200, `${n}: a crowd stays cheap`);
  }
});

test('a walk closes on itself, and no moment tears the cloth', () => {
  const half = h => { const s = h & 32768 ? -1 : 1, e = h >> 10 & 31, m = h & 1023; return s * (e ? 2 ** (e - 15) * (1 + m / 1024) : m * 2 ** -24); };
  for (const [n, d] of files) {
    if (!d.cycles.walk) continue;
    const at = (m, v, c) => half(d.moment.position[4 * (m * d.rows * 1024 + v) + c]);
    const step = (a, b) => { let s = 0; for (let v = 0; v < d.vertices; v += 7) s += Math.hypot(at(a, v, 0) - at(b, v, 0), at(a, v, 1) - at(b, v, 1), at(a, v, 2) - at(b, v, 2)); return s / Math.ceil(d.vertices / 7); };
    // Moment 0 is the resting cloth itself and has no row.
    const [first, count] = d.cycles.walk, k = [...Array(count).keys()].map(i => step(first + i - 1 + (first ? 0 : 1), first + (i + 1) % count - 1 + (first ? 0 : 1)));
    const usual = k.slice(0, -1).reduce((a, b) => a + b) / (count - 1);
    assert.ok(k[count - 1] < 2.2 * usual, `${n}: ${k[count - 1]} against ${usual}`);
    for (let i = 0; i < d.moment.position.length; i += 4) for (let c = 0; c < 3; c++) assert.ok(Math.abs(half(d.moment.position[i + c])) < 1.3, n);
  }
});

test('each movement finds its cloth', () => {
  const d = files.get('tunic');
  assert.equal(restOf(d, 'idle'), 0);
  assert.ok(restOf(d, 'sit') > 0 && restOf(d, 'squat') > 0);
  assert.ok(restOf(files.get('chiton'), 'carry') > 0, 'a raised arm lifts its sleeve');
  for (const n of ['peplos']) {
    const g = files.get(n);
    assert.notEqual(turnOf(g, 'walk', 'carry'), turnOf(g, 'walk', 'walk'), 'a raised arm lifts its sleeve');
    assert.equal(restOf(g, 'carry'), 0, 'and she walks on under her load');
  }
  assert.equal(gaitOf('stroll'), 'walk'); assert.equal(gaitOf('run'), 'run'); assert.equal(gaitOf('idle'), null);
});

test('what is worn over a garment moves by the same moments as the garment', () => {
  for (const [over, under] of [['chlamys', ['tunic']]])
    for (const n of under) {
      const a = files.get(over), b = files.get(n);
      assert.deepEqual([a.cycles, a.rests, a.moments], [b.cycles, b.rests, b.moments], `${over} over ${n}`);
    }
});

test('a run has its own cloth, and a change of gait carries a share of both', () => {
  const tunic = files.get('tunic'), peplos = files.get('peplos');
  assert.notEqual(turnOf(tunic, 'run'), turnOf(tunic, 'walk'));
  assert.equal(turnOf(peplos, 'run'), turnOf(peplos, 'walk'), 'a gown never simulated for a run keeps its walk');
  // Both fit in one number of the crowd's texture, to the last digit.
  for (const d of files.values()) if (d.cycles.walk) {
    const a = turnOf(d, 'walk'), b = turnOf(d, 'run');
    assert.ok(a > 0 && a < 4096 && b > 0 && b < 4096);
    const both = Math.fround(a + 4096 * b);
    assert.deepEqual([both % 4096, Math.floor(both / 4096)], [a, b]);
  }
});

test('a hem lags at the start, runs on at the stop and comes to rest', () => {
  const p = {x: 0, z: 0, yaw: 0, look: {garment: 'peplos'}}, calm = {x: 0, z: 0}, dt = 1 / 60;
  let v = 0, back = 0, on = 0, t = 0;
  const go = (seconds, want, see) => { for (let i = 0; i < seconds * 60; i++) { v += Math.max(-3 * dt, Math.min(3 * dt, want - v)); p.z += v * dt; see(swing(p, dt, calm, t += dt)); } };
  go(1, 0, () => {});
  go(1.5, 1.4, h => back = Math.min(back, h.z));
  go(3, 1.4, () => {});
  go(1.5, 0, h => on = Math.max(on, h.z));
  assert.ok(back < -.02 && on > .02, `${back} ${on}`);
  let h; go(6, 0, q => h = q);
  assert.ok(Math.hypot(h.x, h.z) < .004);
  // Set down elsewhere: no wild swing.
  p.x += 50; h = swing(p, dt, calm, t += dt);
  assert.ok(Math.abs(h.x) < .01);
});

test('a walker who was out of sight, or a slow frame, is no jolt to the hem', () => {
  const p = {x: 0, z: 0, yaw: 0, look: {garment: 'peplos', row: []}, id: 3}, calm = {x: 0, z: 0}, speed = 1.3;
  let t = 0, most = 0;
  const go = (dt, seen = true) => { p.z += speed * dt; t += dt; if (seen) most = Math.max(most, Math.abs(swing(p, dt, calm, t).z)); };
  for (let i = 0; i < 240; i++) go(1 / 60);
  most = 0;
  for (let i = 0; i < 6; i++) go(1 / 60, false);          // a tenth of a second behind a column
  for (let i = 0; i < 60; i++) go(1 / 60);
  for (const dt of [.05, 1 / 60, .033, .05, 1 / 60]) go(dt);
  for (let i = 0; i < 60; i++) go(1 / 60);
  assert.ok(most < .02, 'the hem jumped by ' + most.toFixed(3));
});

test('a helmet is rich in the hand and light down the street', () => {
  const near = helmet(), far = helmet(true), size = g => g.index.count / 3;
  assert.ok(size(near) > 5000 && size(near) < 8000 && size(far) < 1000, `${size(near)} ${size(far)}`);
  for (const g of [near, far]) {
    for (const k of ['position', 'normal', 'ware', 'plume']) assert.ok(g.attributes[k].array.every(Number.isFinite), k);
    const p = g.attributes.position, n = g.attributes.normal, w = g.attributes.ware;
    // The bronze faces outward: folk.js paints its other side as leather.
    let out = 0, all = 0;
    for (let i = 0; i < p.count; i++) if (w.getX(i) === 0) { all++; out += p.getX(i) * n.getX(i) + (p.getY(i) - .105) * n.getY(i) + p.getZ(i) * n.getZ(i) > 0; }
    assert.ok(out / all > .97, `${out} of ${all}`);
    // Only hair gives to the wind.
    for (let i = 0; i < p.count; i++) if (g.attributes.plume.getX(i) > 0) assert.ok([3, 5].includes(w.getX(i)));
  }
});

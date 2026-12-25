import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseCloth, restOf, gaitOf, turnOf, swing} from '../src/living/cloth.js';
import {helmet} from '../src/living/helmet.js';
import {ways} from '../src/living/folk-life.js';
import {DRAPED, seemly, wraps} from '../src/living/folk-pose.js';
import {sexOf, person, reader} from './support/folk-rig.mjs';
import {crossed, sunk} from './support/sunk.mjs';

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

// How men in mantles stand about in the city: of themselves (folk-life.js), and where a post, a story or a neighbour says so.
// Who prays lifts both arms to the face. His mantle was tried for that too and came out in rags, so it still hangs as at rest and the arm
// comes bare out of it: not good yet. Take 'pray' off this list when it has a drape of its own.
// With a hand on the hip, or holding the edge at the breast, the new cloth tore at the hand and let the inner layer through (seen side by
// side, 24 December 2026): there the resting cloth is the better picture.
const BARE = ['pray', 'cloak', 'hip', 'peer'];   // nobody in a mantle is left standing in `cloak` or `hip`: see seemly()
const mantled = [...new Set([...ways.robe, ...ways.laden, 'cloak', 'idle', 'talk', 'listen', 'lean', 'standStaff', 'point', 'shout', 'handUp', 'hold', 'peer', 'pray', 'write'])];
test('a man in a mantle never stands in a way that leaves his elbow bare', () => {
  const himation = {garment: 'himation'}, tunic = {garment: 'tunic'};
  for (const act of ['cloak', 'hip']) {
    assert.ok(!ways.robe.includes(act), act);
    for (let u = 0; u < 1; u += .1) assert.ok(DRAPED.test(seemly(himation, act, u)), act);
    assert.equal(seemly(tunic, act, .3), act, 'a tunic has no such trouble');
    assert.equal(seemly(himation, act, .3, 'staff'), 'standStaff');
    assert.equal(seemly(himation, act, .3, 'hand-basket'), 'standR');
  }
  assert.equal(seemly(himation, 'talk', .3), 'talk');
  // Which arm lies under the mantle and which upon it; the shader draws it that much deeper, or nearer.
  for (const act of [...ways.robe, 'talk', 'listen', 'idle', 'walk']) if (act !== 'behind') assert.ok(wraps(himation, act) > 0, act);
  // Who sits has the left arm close under the wool, and the hand comes out of it on his knee: half as deep, or the forearm shows through.
  for (const act of ['sit', 'sitTalk', 'sitEat', 'sitPoint', 'sitChin', 'sitCheer']) assert.equal(wraps(himation, act), .5, act);
  assert.equal(wraps(tunic, 'sit'), 0);
  assert.equal(wraps(tunic, 'talk'), 0);
});
test('a man in a mantle who lifts his left arm has cloth hung over that arm', async () => {
  const S = await sexOf('men'), r = reader(S), d = files.get('himation');
  const elbow = (act, u) => { r.solve(person({sex: 'men', dress: 'himation'}, {act, was: act, time: u * S.clips[act].seconds, walk: 0, planted: false})); return r.on('Pelvis', r.joint('L_Forearm')); };   // the hips carry the rest of the mantle
  const calm = elbow('idle', 0);
  for (const act of mantled) {
    let far = 0;
    for (let k = 0; k < 25; k++) far = Math.max(far, Math.hypot(...elbow(act, k / 25).map((v, i) => v - calm[i])));
    if (BARE.includes(act)) assert.ok(far > .10 && !restOf(d, act), `${act} has its drape now: take it off the list`);
    else if (far > .10) assert.ok(restOf(d, act) > 0, `${act}: the left elbow goes ${(far * 100).toFixed(0)} cm from where the mantle was hung, and no moment of its cloth goes with it`);
    // folk-pose.js leaves the arm alone in just those ways to stand that have a drape of their own.
    assert.equal(DRAPED.test(act), restOf(d, act) > 0, act);
  }
});

test('in no way a man stands does his left arm pass through his mantle, wherever he looks', async () => {
  for (const act of mantled) for (const twist of [0, -.2, .2]) {
    // Folded away in the mantle the arm is not drawn (folk.js); the ply beneath, put back under the one above, may lie where it was.
    // What was thrown over it last is seen, and must stay clear of it all the more.
    const away = wraps({garment: 'himation'}, act) === 3, n = await sunk('himation', act, 'men', twist, away ? 1.4 : 0);
    assert.ok(n < (away ? 40 : 100), `${act}, chest turned ${twist}: ${n} points of the mantle lie in his left arm`);
  }
});

test('where a mantle lies double on the shoulder, the end thrown over it stays on top', async () => {
  for (const act of mantled) {
    const n = await crossed(act);
    assert.ok(n < .05, `${act}: ${(100 * n).toFixed(0)} % of the lower cloth has come up through the upper`);
  }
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

test('no spot of the ply beneath shows through the mantle at the shoulder and the elbow', () => {
  // Seen from his left, straight on: whatever lies in front there is the end thrown over last (pipeline/cloth/plies.py).
  // The lighter forms of the same cloth throw the shadows: a ply that pokes out of one of them leaves dark dabs on the elbow in low sun.
  const d = files.get('himation');
  for (const [level, list] of d.lists.slice(0, 4).entries()) {
    const x = d.position, step = .004, size = 160, front = new Float32Array(size * size).fill(-9), which = new Float32Array(size * size).fill(-1);
    // y from 0.95 up to 1.42, z from -0.10 to 0.08; the outermost of all triangles at each place.
    for (let i = 0; i < list.length; i += 3) {
      const [a, b, c] = [list[i], list[i + 1], list[i + 2]], ay = x[3 * a + 1], az = x[3 * a + 2], by = x[3 * b + 1] - ay, bz = x[3 * b + 2] - az, cy = x[3 * c + 1] - ay, cz = x[3 * c + 2] - az, area = by * cz - cy * bz;
      if (Math.abs(area) < 1e-10) continue;
      const near = k => [Math.min(x[3 * a + k], x[3 * b + k], x[3 * c + k]), Math.max(x[3 * a + k], x[3 * b + k], x[3 * c + k])], [y0, y1] = near(1), [z0, z1] = near(2);
      for (let p = Math.max(0, Math.ceil((y0 - .95) / step)); p <= Math.min(117, (y1 - .95) / step); p++) for (let q = Math.max(0, Math.ceil((z0 + .10) / step)); q <= Math.min(45, (z1 + .10) / step); q++) {
        const y = .95 + p * step - ay, z = -.10 + q * step - az, s = (y * cz - cy * z) / area, t = (by * z - y * bz) / area;
        if (s < 0 || t < 0 || s + t > 1) continue;
        const deep = x[3 * a] + s * (x[3 * b] - x[3 * a]) + t * (x[3 * c] - x[3 * a]);
        if (deep > front[p * size + q]) { front[p * size + q] = deep; which[p * size + q] = d.uv[2 * a]; }
      }
    }
    let beneath = 0, all = 0;
    for (let p = 0; p <= 117; p++) for (let q = 5; q <= 40; q++) { const u = which[p * size + q]; if (u < 0) continue; all++; beneath += u < 1.2; }
    assert.ok(all > 3000 && beneath < (level ? 450 : 6), `form ${level}: ${beneath} of ${all} places`);
  }
});

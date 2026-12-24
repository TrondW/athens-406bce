import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readKin} from '../src/living/kin.js';
import {readHair} from '../src/living/hair.js';

const file = n => {const b = readFileSync(new URL('../generated/people/' + n, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length)};
const {a, points} = readKin(file('kin.bin')), hair = readHair(file('hair.bin')), {core, out, index, at} = hair.shell;
const EACH = at.length / 3 / Object.values(hair.styles).filter(s => s.number < 32).length;
const styles = Object.entries(hair.styles).filter(([, s]) => s.number < 32);
// The scalp seen from the middle of the head: for every point of the skin its direction and how far it lies.
const skin = [];
for (let i = 0; i < points; i++) {
  if (a.kind[i] === 1) continue; // the inside of the mouth
  const v = [0, 1, 2].map(k => a.ref[3 * i + k] - core[k]), far = Math.hypot(...v);
  skin.push({i, far, to: v.map(x => x / far)});
}
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
// Places over crown, sides and back of the head, about five degrees apart, each with the scalp beneath and round it.
const places = [];
for (let e = 15; e <= 90; e += 5) for (let n = Math.max(1, Math.round(72 * Math.cos(e * Math.PI / 180))), k = 0; k < n; k++) {
  const w = 2 * Math.PI * k / n, h = e * Math.PI / 180, to = [Math.cos(h) * Math.sin(w), Math.sin(h), Math.cos(h) * Math.cos(w)];
  let best = -1, below = null; const round = [];
  for (const s of skin) {const c = dot(s.to, to); if (c > best) {best = c; below = s} if (c > Math.cos(.12)) round.push(s.i)}
  places.push({to, e, w: k * 360 / n, far: below.far, round: [...round, below.i]});
}
/** How far the coarse shell of one style lies from the middle of the head in one direction; 0 where it is open. */
function shellAt(order, to) {
  let far = 0;
  for (const corner of index) {
    if (corner.some(c => c >= out.length)) continue; // knot, plait or tail
    const [p, q, r] = corner.map(c => [0, 1, 2].map(k => at[3 * (order * EACH + c) + k] - core[k]));
    const n = cross(q.map((x, k) => x - p[k]), r.map((x, k) => x - p[k])), d = dot(n, to);
    if (Math.abs(d) < 1e-12) continue;
    const x = to.map(v => v * dot(n, p) / d);
    if (dot(n, p) / d > 0 && [[p, q], [q, r], [r, p]].every(([u, v]) => dot(cross(v.map((y, k) => y - u[k]), x.map((y, k) => y - u[k])), n) >= -1e-12)) far = Math.max(far, dot(n, p) / d);
  }
  return far;
}

test('far off no head goes bald: the coarse hair lies on or above the scalp wherever hair grows', () => {
  const low = [], seen = {};
  styles.forEach(([name], order) => {
    if (name === 'front') return; // the rest of this hair is under a headcloth, which has its own shape
    const cover = hair.cover.subarray(order * points, (order + 1) * points);
    for (const p of places) {
      if (!p.round.every(i => cover[i] > 127)) continue;
      seen[name] = (seen[name] ?? 0) + 1;
      const gap = 1000 * (shellAt(order, p.to) - p.far);
      if (gap < -1) low.push(`${name} ${p.e}/${Math.round(p.w)}: ${gap.toFixed(1)} mm`);
    }
  });
  assert.deepEqual(low, []);
  for (const [name] of styles) if (!['front', 'bald'].includes(name)) assert.ok(seen[name] > 250, `${name}: only ${seen[name]} places looked at`);
});

test('a bald crown stays bald far off, and hair under a headcloth shows in front only', () => {
  for (const name of ['bald', 'front']) {
    const order = styles.findIndex(([n]) => n === name), top = places.filter(p => p.e >= 60 && (name === 'bald' || p.to[2] < -.2));
    assert.ok(top.length > 10 && top.every(p => shellAt(order, p.to) < p.far), name);
  }
});

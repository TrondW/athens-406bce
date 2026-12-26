import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readKin} from '../src/living/kin.js';
import {readHair} from '../src/living/hair.js';
import {Cast, CAST} from '../src/living/cast.js';

const file = name => {const b = readFileSync(new URL('../generated/people/' + name, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)};

test('every named person has a face and a head of hair of their own', () => {
  const {people, points, a} = readKin(file('kin.bin')), hair = readHair(file('hair.bin'));
  assert.equal(new Set(people.map(p => p.id)).size, people.length);
  for (const [id, c] of Object.entries(CAST)) {
    const at = people.findIndex(p => p.id === id), p = people[at];
    assert.ok(p, `${id} is in the table of heads`); assert.equal(p.sex, c.who.sex === 'women' ? 'female' : 'male');
    // Eyes level, apart like a person's, on either side of the nose.
    const [[ax, ay], [bx, by]] = p.eyes; assert.ok(Math.abs(ay - by) < .002 && Math.abs(ax - bx) > .044 && Math.abs(ax - bx) < .072, `${id} ${ax - bx}`);
    // Nobody shares it: some point of the skin lies at least 4 mm from every other head's.
    const own = i => a.place.subarray(4 * points * i, 4 * points * (i + 1)), mine = own(at);
    people.forEach((q, i) => {if (i === at) return; const o = own(i); let far = 0; for (let k = 0; k < o.length; k++) if (k % 4 < 3) far = Math.max(far, Math.abs(o[k] - mine[k])); assert.ok(far / 327670 > .004, `${id} and ${q.id}`)});
    if (c.comb) assert.ok(hair.styles[c.comb], c.comb); if (c.chin) assert.ok(hair.styles[c.chin]?.number > 32, c.chin);
    if (c.cloth) assert.ok(['bag', 'kerchief', 'mantle'].includes(c.cloth.kind));
  }
});

const world = () => {
  const width = 12, clip = {row: 0, frames: 10, seconds: 2, loop: true};
  const data = new Float32Array(width * 12 * 4); for (let r = 0; r < 12; r++) data[4 * (r * width + 2) + 2] = 1;
  const sex = {clips: {idle: clip, talk: clip, listen: clip, walk: clip, run: clip}, speed: 1, runSpeed: 2, rig: {index: {Head: 0}}, texture: {image: {data, width}}};
  const part = key => ({key}), folk = {kin: {index: {}, people: []}, sexes: {men: sex, women: sex}, report: {man_a: {skin: [.6, .3, .2]}, woman_a: {skin: [.5, .3, .2]}}, part, thing: (key, sex) => ({key, sex}), has: () => true};
  return {folk, life: {people: [], everyone: () => []}};
};
const make = () => {
  const town = world(), cast = new Cast({town: () => town, player: () => ({x: 0, y: 1.6, z: 1.5})});
  cast._face = () => null;
  return {town, cast};
};

test('a face blinks, looks at the visitor and stops talking with the line', () => {
  const {cast} = make(); cast.place('myrto', {x: 0, z: 0, clip: 'talk', ghost: true}); cast.look('myrto', 'player'); cast.update(1 / 30);
  cast.say('myrto', 'Which ship was he on?');
  const f = cast.people.get('myrto').p.face; let blink = 0, open = 0;
  for (let i = 0; i < 90; i++) {cast.update(1 / 30); open = Math.max(open, f[1])}
  assert.ok(open > .15, 'the mouth moves');
  assert.equal(cast.people.get('myrto').line, null);
  cast.clip('myrto', 'listen');
  for (let i = 0; i < 600; i++) {cast.update(1 / 30); blink = Math.max(blink, f[0]); assert.ok(f.every(v => Number.isFinite(v) && Math.abs(v) < 1.3))}
  assert.ok(blink > .85, 'the lids close'); assert.ok(f[1] < .05, 'the mouth is shut again');
});

test('tools are in the hand only while a movement carries them', () => {
  const {cast} = make(); cast.place('kerdon', {x: 0, z: 0, clip: 'idle', ghost: true, things: ['mallet', 'chisel']}); cast.update(.03);
  const p = cast.people.get('kerdon').p; assert.deepEqual(p.things.map(t => t.key), []);
  p.act = 'chisel'; cast._hold(p); assert.deepEqual(p.things.map(t => t.key), ['mallet', 'chisel']);
});

test('a walk ends where it was sent and calls back once', () => {
  const {cast} = make(); let done = 0; cast.place('mikon', {x: 0, z: 0, ghost: true}); cast.update(.03);
  cast.walk('mikon', [[0, 4], [3, 4]], {pace: 3, then: () => done++});
  for (let i = 0; i < 200; i++) cast.update(1 / 30);
  const p = cast.people.get('mikon').p; assert.equal(done, 1); assert.ok(Math.hypot(p.x - 3, p.z - 4) < .5);
});

// ---- carried across the map ----
import {beside} from '../src/game/beside.js';
test('every follower is beside the player again after a jump, on free ground and out of the lens', () => {
  for (const id of ['mikon', 'myrto', ...Object.keys(CAST).filter(k => !['mikon', 'myrto'].includes(k))]) for (const far of [20, 27, 140, 160, 900, 6000]) for (const loaded of [true, false]) {
    const eye = {x: 0, y: 1.6, z: 0}, town = world(), yaw = 1.1;
    const cast = new Cast({town: () => town, player: () => eye, facing: () => yaw, free: (x, z, r) => x - far > -.9 + r}); cast._face = () => null;
    cast.place(id, {x: 1.5, z: 0, ghost: true}); cast.update(.03); cast.follow(id, 2.5); for (let i = 0; i < 30; i++) cast.update(1 / 30);
    if (!loaded) cast._drop(cast.people.get(id));
    eye.x = far; cast.update(1 / 30); const q = cast.people.get(id).p ?? cast.people.get(id); assert.ok(Math.hypot(q.x - far, q.z) < 4.5, `at once after ${far} m`);
    for (let i = 0; i < 300; i++) cast.update(1 / 30);
    const p = cast.people.get(id).p; assert.ok(p, `${id} is there after ${far} m`);
    const d = Math.hypot(p.x - far, p.z); assert.ok(d < 3.5, `${id} ${far} m: ${d}`);
    if (far > 26) {
      assert.ok(p.x - far > -.9, 'not in the wall');
      // The lens hangs about three metres behind him.
      const s = Math.sin(yaw), c = Math.cos(yaw), on = (p.x - far) * s + p.z * c, off = Math.abs((p.x - far) * c - p.z * s);
      assert.ok(on < .2 || off > .7, 'not before the lens');
    }
    // And he walks on with him.
    for (let i = 0; i < 300; i++) {eye.z += 1.3 / 30; cast.update(1 / 30)}
    assert.ok(Math.hypot(p.x - eye.x, p.z - eye.z) < 4.5, 'and follows');
  }
});
test('two companions do not land on one spot, and no room is no crash', () => {
  const eye = {x: 0, y: 1.6, z: 0}, town = world(), cast = new Cast({town: () => town, player: () => eye}); cast._face = () => null;
  for (const id of ['mikon', 'myrto']) {cast.place(id, {x: 1, z: 1, ghost: true}); cast.follow(id)}
  cast.update(.03); eye.x = 400; cast.update(.03);
  const [a, b] = ['mikon', 'myrto'].map(id => cast.people.get(id).p); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .6);
  assert.equal(beside({x: 0, z: 0, free: () => false}), null);
});
test('a companion walks beside the player, out of the picture, and behind him only where it is narrow', () => {
  const run = ({route, speed = 1.5, free = () => true, look = null, rest = 3}) => {
    const eye = {x: 0, y: 1.6, z: 0}, town = world(); let yaw = Math.PI;
    const cast = new Cast({town: () => town, player: () => eye, facing: () => yaw, free}); cast._face = () => null;
    cast.place('mikon', {x: 0, z: -2, ghost: true}); cast.update(.03); cast.follow('mikon', 2.5);
    const p = cast.people.get('mikon').p, dt = 1 / 60, out = {lens: 0, far: 0, wall: 0, spin: 0, n: 0, idleLens: 0, moved: 0};
    const step = moving => {
      const was = [p.x, p.z, p.yaw]; cast.update(dt); out.n++;
      const on = (p.x - eye.x) * Math.sin(yaw) + (p.z - eye.z) * Math.cos(yaw), off = Math.abs((p.x - eye.x) * Math.cos(yaw) - (p.z - eye.z) * Math.sin(yaw));
      if (on > .3 && on < 3.5 && off < .45) out.lens++; out.far = Math.max(out.far, Math.hypot(p.x - eye.x, p.z - eye.z)); if (!free(p.x, p.z, .1)) out.wall++;
      const turn = Math.abs(Math.atan2(Math.sin(p.yaw - was[2]), Math.cos(p.yaw - was[2]))) / dt; out.spin = Math.max(out.spin, turn);
      if (!moving) out.moved = Math.hypot(p.x - was[0], p.z - was[1]);
    };
    for (const [x, z] of route) {
      const d = Math.hypot(x - eye.x, z - eye.z), a = Math.atan2(x - eye.x, z - eye.z), want = look ?? a + Math.PI;
      for (let k = 0; k < d; k += speed * dt) {eye.x += Math.sin(a) * speed * dt; eye.z += Math.cos(a) * speed * dt; yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * .05; step(true)}
    }
    for (let i = 0; i < rest / dt; i++) step(false);
    return {...out, lens: out.lens / out.n, p, eye, yaw};
  };
  const open = run({route: [[0, 14], [14, 14], [14, 0], [0, 0]]});
  assert.ok(open.lens < .12, `open ground: in the picture ${open.lens}`); assert.ok(open.far < 3.2, `far ${open.far}`); assert.ok(open.moved < 1e-4, 'he comes to rest'); assert.ok(open.spin < 5, `spin ${open.spin}`);
  const fast = run({route: [[0, 30], [20, 30]], speed: 4.6}); // He needs his time to get going, like anybody, and is beside him again well before the end.
  assert.ok(fast.lens < .12 && fast.far < 7.5, `running ${fast.lens} ${fast.far}`); assert.ok(Math.hypot(fast.p.x - fast.eye.x, fast.p.z - fast.eye.z) < 2.6);
  // An alley of a metre and a half from z = 6 to 16.
  const narrow = (x, z, r) => z < 6 || z > 16 || Math.abs(x) < .8 - r, alley = run({route: [[0, 22]], free: narrow});
  assert.equal(alley.wall, 0); assert.ok(alley.far < 4, `alley ${alley.far}`);
  // He stops with the lens turned to where the child stands: the child steps aside.
  const turned = run({route: [[0, 6]], look: Math.PI / 2 + 2, rest: 6}), q = turned.p, a = q.x - turned.eye.x, b = q.z - turned.eye.z;
  const on = a * Math.sin(turned.yaw) + b * Math.cos(turned.yaw), off = Math.abs(a * Math.cos(turned.yaw) - b * Math.sin(turned.yaw)); assert.ok(on < .3 || off > .45, `${on} ${off}`);
});

test('everyone the story sends on has a body the city can draw', async () => {
  const {readdirSync} = await import('node:fs'), {kinOf} = await import('../src/living/kin.js');
  const dir = new URL('../src/game/', import.meta.url), K = readKin(file('kin.bin')), index = Object.fromEntries(K.people.map((p, i) => [p.id, i]));
  let n = 0;
  for (const f of readdirSync(dir).filter(f => /^pack-.*\.js$|^story-text\.js$/.test(f))) {
    const {people = {}} = await import(new URL(f, dir));
    for (const [id, {who}] of Object.entries(people)) {
      if (!who) continue; n++;
      assert.ok(['men', 'women'].includes(who.sex), `${f}: ${id} is one of the ${who.sex}`);
      assert.ok(['youth', 'adult', 'elder', 'child'].includes(who.age ?? 'adult'), `${f}: ${id} is ${who.age}`);
      const kin = kinOf({index}, who, k => (k * .37) % 1); assert.ok(kin.every(Number.isFinite), id);
    }
  }
  assert.ok(n > 150, `${n} people looked at`);
});

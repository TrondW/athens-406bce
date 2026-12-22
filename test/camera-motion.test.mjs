import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from 'three';
import { StreetWalkerController } from '../src/core/walker_controller.js';
import { AthensCollisionWorld } from '../src/core/collision_world.js';
import { FloatingOrigin } from '../src/geo/enu.js';
import { heightAt, loadAthensTerrain } from '../src/world/athens_heightfield.js';
import { summitPoint, summitLocal, westBay, westYaw } from '../src/world/parthenon-axis.js';
import { parthenon, approaches, parthenonFloor } from '../src/arch/parthenon.js';

class Walker extends StreetWalkerController {
  _bindEvents() {} // Route tests inject the same key flags as the city review.
}

function rig(opts = {}) {
  const engine = { camera: new PerspectiveCamera(), floatingOrigin: new FloatingOrigin(), setViewMode() {} };
  const walker = new Walker(engine, { target: new Vector3(), update() {} }, {
    getWalkableY: () => 0, showAvatar: false, ...opts,
  });
  const steps = [];
  walker.onFootstep((...args) => steps.push(args));
  walker.enterAt(0, 0, 0, 0);
  return { w: walker, camera: engine.camera, steps };
}

const close = (a, b, tolerance = 1e-8) => assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b);
const tick = (w, frames, hz = 60) => { for (let i = 0; i < frames; i++) w.update(1 / hz); };
const offset = (w) => w.engine.camera.position.clone().sub(w.worldPos);

test('constant acceleration and braking cover the same distance from 10 through 144 Hz', () => {
  for (const hz of [10, 24, 30, 60, 90, 120, 144]) {
    const { w, steps } = rig();
    w.keys.add('w');
    tick(w, hz * 2, hz);
    const v = w.walkSpeed;
    close(-w.worldPos.z, 2 * v - v * v / (2 * w.accel));
    close(-w.velocity.z, v);
    const stop = w.worldPos.z;
    w.keys.clear();
    tick(w, hz, hz);
    close(stop - w.worldPos.z, v * v / (2 * w.decel));
    assert.equal(w.velocity.length(), 0);
    assert.equal(steps.length, 6);
    assert.equal(offset(w).length(), 0);
  }
});

test('head follows acceleration, coasts through braking, and banks without changing the aim ray', () => {
  const { w, camera } = rig();
  w.keys.add('w');
  tick(w, 6);
  assert.ok(offset(w).z > .005);
  tick(w, 54);
  close(offset(w).z, 0);
  w.keys.clear();
  tick(w, 7);
  assert.ok(offset(w).z < -.005);
  w.keys.add('arrowleft');
  tick(w, 40);
  assert.ok(Math.abs(w._head.roll) > .001);
  assert.ok(offset(w).length() < .012);
  close(camera.getWorldDirection(new Vector3()).distanceTo(w.lookDir), 0);
  w.suspendInput();
  tick(w, 1);
  assert.equal(offset(w).length(), 0);
  const yaw = w.yaw;
  tick(w, 120);
  assert.equal(w.yaw, yaw);
});

test('turns across the yaw seam have bounded inertia and static bookmarks have none', () => {
  const { w, camera } = rig();
  w.enterAt(4, 6, Math.PI - .001, .15);
  w.yaw = -Math.PI + .001;
  tick(w, 1);
  assert.ok(Math.abs(w._head.roll) < .0001);
  w.keys.add('arrowright');
  tick(w, 28);
  w.keys.clear();
  w.enterAt(-78, -16, -2.04, .26);
  const pose = camera.quaternion.clone();
  tick(w, 180);
  assert.equal(w.yaw, -2.04);
  assert.deepEqual(camera.quaternion.toArray(), pose.toArray());
  assert.deepEqual(camera.position.toArray(), [-78, 1.68, -16]);
  assert.equal(w._head.roll, 0);
  w.keys.add('w');
  for (const dt of [0, NaN, -1, Infinity]) w.update(dt);
  assert.deepEqual(camera.position.toArray(), [-78, 1.68, -16]);
});

test('rebasing the city leaves the same step timing and eye offsets', () => {
  const a = rig(), b = rig();
  for (const [entry, x] of [[a, 0], [b, 511]]) {
    entry.w.enterAt(x, 0, -Math.PI / 2, 0);
    entry.w.keys.add('w');
  }
  for (let i = 0; i < 96; i++) {
    for (const { w, camera } of [a, b]) {
      w.update(1 / 48);
      w.engine.floatingOrigin.update(camera, null, w.controls);
    }
    const origin = b.w.engine.floatingOrigin.offsetX;
    close(a.camera.position.x + 511, b.camera.position.x + origin);
    close(a.camera.position.y, b.camera.position.y);
    close(a.camera.position.z, b.camera.position.z);
    close(a.w._head.roll, b.w._head.roll);
  }
  assert.equal(b.w.engine.floatingOrigin.offsetX, 512);
  assert.deepEqual(a.steps, b.steps);
});

test('a stopped capsule against a wall ceases bobbing and making footfalls', () => {
  const collisionWorld = new AthensCollisionWorld();
  collisionWorld.addOBB({ cx: 0, cz: -2, halfW: 10, halfD: .12, rotY: 0, minY: -1, maxY: 5, tag: 'wall' });
  const { w, steps } = rig({ collisionWorld });
  w.keys.add('w');
  tick(w, 120);
  close(w.worldPos.z, -2 + .12 + w.playerRadius);
  assert.equal(w.lastCollision.hitTag, 'wall');
  const count = steps.length;
  tick(w, 120);
  assert.equal(steps.length, count);
  assert.equal(offset(w).length(), 0);
  w.keys.add('d');
  tick(w, 60);
  assert.ok(w.worldPos.x > 2 && steps.length > count);
  close(w.worldPos.z, -2 + .12 + w.playerRadius);
});

test('reduced motion keeps collision, inputs, jumps and footsteps identical, with a fixed lens', () => {
  const normal = rig(), quiet = rig({ reducedMotion: true });
  let widened = false, airborne = false, motion = 0;
  for (const { w } of [normal, quiet]) {
    w.keys.add('shift');
    w.keys.add('w');
  }
  for (let i = 0; i < 180; i++) {
    if (i === 60) normal.w._jumpBufferTimer = quiet.w._jumpBufferTimer = .13;
    for (const { w } of [normal, quiet]) w.update(1 / 60);
    widened ||= normal.camera.fov === normal.w.sprintFov && normal.camera.fov > normal.w.baseFov;
    airborne ||= !normal.w._isGrounded;
    motion = Math.max(motion, offset(normal.w).length());
    assert.deepEqual(normal.w.worldPos.toArray(), quiet.w.worldPos.toArray());
    assert.equal(quiet.camera.fov, quiet.w.baseFov);
    assert.equal(quiet.w._head.roll, 0);
    assert.equal(offset(quiet.w).length(), 0);
  }
  assert.ok(widened && airborne && motion > .02 && motion < .1);
  assert.deepEqual(normal.steps, quiet.steps);
  assert.equal(quiet.steps.filter(step => step[2]).length, 1);
});

test('landing compresses over several frames and settles without an overshoot', () => {
  const { w } = rig();
  w._isGrounded = false;
  w._feetY = .001;
  w._velY = -4;
  tick(w, 1, 120);
  assert.ok(offset(w).y < 0 && offset(w).y > -.025);
  tick(w, 5, 120);
  assert.ok(offset(w).y < -.04 && offset(w).y > -.06);
  for (let i = 0; i < 120; i++) {
    w.update(1 / 120);
    assert.ok(offset(w).y <= 0);
  }
  assert.equal(offset(w).y, 0);
});

test('changing the system preference while running removes secondary motion immediately', () => {
  const { w, camera } = rig();
  const preference = w._motionPreference = { matches: false };
  w.keys.add('shift');
  w.keys.add('w');
  tick(w, 60);
  assert.ok(offset(w).length() > 0);
  preference.matches = true;
  tick(w, 1);
  assert.equal(offset(w).length(), 0);
  assert.equal(camera.fov, w.baseFov);
  w.reducedMotion = false;
  tick(w, 1);
  assert.ok(offset(w).length() > 0);
  assert.equal(w.velocity.length(), w.sprintSpeed);
});

test('the suspension filters repeated stair risers in both directions', () => {
  for (const hz of [24, 60, 120]) for (const sign of [-1, 1]) {
    const { w, camera } = rig({ getWalkableY: (_, z) => sign * .18 * Math.floor(-z / .39) });
    w.keys.add('w');
    tick(w, hz, hz);
    let headJitter = 0, bodyJitter = 0;
    const rise = sign * w.walkSpeed * .18 / .39 / hz;
    for (let i = 0; i < hz * 2; i++) {
      const eye = camera.position.y, body = w.worldPos.y;
      w.update(1 / hz);
      headJitter += (camera.position.y - eye - rise) ** 2;
      bodyJitter += (w.worldPos.y - body - rise) ** 2;
      assert.ok(Math.abs(camera.position.y - w.worldPos.y) < .11);
    }
    assert.ok(Math.sqrt(headJitter / bodyJitter) < .5);
  }
});

test('Parthenon west climb leads straight between both rows and both doorways stay traversable', async () => {
  const fetch = globalThis.fetch;
  try {
    globalThis.fetch = async url => new Response(readFileSync(new URL('..' + url, import.meta.url)));
    await loadAthensTerrain();
  } finally { globalThis.fetch = fetch; }
  const grid = [-.5, 0, .5];
  const base = Math.max(heightAt(...summitPoint(0, 0)) + 1.55, ...grid.flatMap(i => grid.map(j =>
    heightAt(...summitPoint(i * (parthenon.W + 4), j * (parthenon.L + 4))) + .45)));
  const profile = approaches(base, heightAt);
  const collisionWorld = new AthensCollisionWorld();
  collisionWorld.populateMonumentsAndProps();
  // Like the live walker, stay on grade over the buried courses at the toe.
  const getWalkableY = (x, z) => Math.max(heightAt(x, z), parthenonFloor(profile, x, z) ?? -Infinity);
  for (const hz of [24, 30, 60, 120]) {
    const { w, camera } = rig({ collisionWorld, getWalkableY });
    const pos = () => summitLocal(w.worldPos.x, w.worldPos.z);
    function walk(key, done) {
      w.keys.add(key);
      for (let i = 0; i < hz * 15; i++) {
        w.update(1 / hz);
        assert.equal(w.lastCollision.hitTag, null);
        assert.ok(camera.position.y - w._feetY > 1.55);
        if (done(...pos())) break;
      }
      w.keys.clear();
      tick(w, Math.round(.35 * hz), hz);
    }
    w.enterAt(...summitPoint(westBay,-64), westYaw, .303);
    const start = w._feetY;
    walk('w', (x, z) => {
      assert.ok(Math.abs(x) < 1e-5, 'west climb drifted off the doorway axis');
      return z >= -27.55;
    });
    assert.ok(Math.abs(pos()[0]) < .4 && w._feetY - start > 5.5);
    walk('w', (_, z) => z >= -14.75);
    assert.ok(pos()[1] > -15);
    walk('s', (_, z) => z <= -26.93);
    assert.ok(pos()[1] < -26.7);
    w.enterAt(...summitPoint(0,34), westYaw + Math.PI, .08);
    walk('w', (_, z) => z <= 9.75);
    assert.ok(pos()[1] > 8.5 && pos()[1] < 10);
    walk('s', (_, z) => z >= 28.9);
    assert.ok(pos()[1] > 28.5 && pos()[1] < 30.5);
  }
});

test('entering the gulf transfers support at shoulder depth and keeps both lenses dry',()=>{
  const {w,camera,steps}=rig({seaLevel:0,getWalkableY:(_,z)=>Math.max(-18,z*.3)});
  w.keys.add('w');
  tick(w,60*8);
  assert.ok(w.worldPos.z< -9);
  close(w.worldPos.y,.37,.002);
  assert.ok(steps.some(([type])=>type==='water'));
  const count=steps.length;
  w.isCrouching=true;
  w._jumpBufferTimer=.13;
  tick(w,120);
  close(w.velocity.length(),1.25);
  close(w.worldPos.y,.37,.002);
  assert.ok(camera.position.y>=.26);
  assert.equal(steps.length,count);
  w.enterAt(-3300,-3500,0,.85);
  w.thirdPerson=true;
  tick(w,30);
  assert.ok(camera.position.y>=.32);
  w.thirdPerson=false;
  w.enterAt(0,-2);
  w.keys.clear();w.keys.add('s');
  tick(w,120);
  assert.ok(w.worldPos.z>0);
  close(w.velocity.length(),w.walkSpeed);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {PersonLod, lighter, lodReady, LOD_PIXELS} from '../src/living/people-lod.js';

await lodReady;
const ball = () => new T.SphereGeometry(1, 48, 32);
const height = 900, camera = new T.PerspectiveCamera(50, 1.6);
/** Distance at which a metre covers this many pixels. */
const away = pixels => height / (2 * pixels * Math.tan(Math.PI * 25 / 180));

test('a lighter shape keeps the points and shortens the index', () => {
  const g = ball(), few = lighter(g, .3);
  assert.equal(few.attributes.position, g.attributes.position);
  assert.ok(few.index.count < g.index.count * .4 && few.index.count > g.index.count * .1);
  assert.ok(few.index.array.every(i => i < g.attributes.position.count));
  assert.equal(lighter(g, .3), few, 'people share one result');
});

test('material groups survive and cover the whole index', () => {
  const g = ball(), half = Math.floor(g.index.count / 6) * 3;
  g.addGroup(0, half, 0);
  g.addGroup(half, g.index.count - half, 1);
  const few = lighter(g, .3);
  assert.deepEqual(few.groups.map(q => q.materialIndex), [0, 1]);
  assert.equal(few.groups[1].start, few.groups[0].count);
  assert.equal(few.groups[1].start + few.groups[1].count, few.index.count);
});

test('open edges stay in place, so skin pieces still meet', () => {
  const g = new T.PlaneGeometry(2, 2, 20, 20), few = lighter(g, .1), used = new Set(few.index.array);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) === 1 || Math.abs(p.getY(i)) === 1) assert.ok(used.has(i));
});

test('one version shows at each distance and small steps do not flicker', () => {
  const root = new T.Group(), body = new T.Mesh(ball()), lashes = new T.Mesh(ball()), hair = [0, 1, 2].map(() => new T.Mesh(ball()));
  root.add(body, lashes, ...hair);
  const lod = new PersonLod(root).shrink(body, [.4, .1]).shrink(lashes, [0, 0]).swap(hair), full = body.geometry;
  const at = pixels => {camera.position.set(0, 0, away(pixels)); return lod.update(camera, height)};
  assert.equal(at(600), 0);
  assert.equal(at(LOD_PIXELS[0] * .97), 0);
  assert.equal(at(LOD_PIXELS[0] * .9), 1);
  assert.deepEqual(hair.map(m => m.visible), [false, true, false]);
  assert.equal(lashes.visible, false);
  assert.equal(at(LOD_PIXELS[0] * 1.03), 1);
  assert.equal(at(20), 2);
  assert.ok(body.geometry.index.count < full.index.count * .2);
  assert.equal(at(600), 0);
  assert.equal(body.geometry, full);
  assert.equal(lashes.visible, true);
});

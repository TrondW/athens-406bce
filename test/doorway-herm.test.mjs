import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3, DoubleSide, MeshBasicMaterial, Raycaster, Vector3} from 'three/webgpu';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {readFrontLight} from '../src/streaming/facade-light.js';
import {buildEnterableShell, HERO_ENTERABLE_BUILDINGS, waitForInteriorAssets} from '../src/streaming/interior_streamer.js';

test('the Tripods herm faces the street and seats directly in the lit square shaft', async () => {
  const {fetch, document, Image} = globalThis;
  const local = path => readFileSync(new URL('..' + path, import.meta.url));
  const props = new Set();
  let requests = 0;
  try {
    // Exercise real asynchronous shell mounting, skipping unrelated textures and GLBs.
    globalThis.document = {createElement: () => ({getContext: () => null})};
    globalThis.Image = class {};
    globalThis.fetch = async path => {
      if (path.endsWith('/props/manifest.json')) {
        return {ok: true, json: () => new Proxy({}, {get: (_, name) => {props.add(name)}})};
      }
      if (path === '/src/data/doorway-herm.bin') requests++;
      return new Response(local(path));
    };
    await loadAthensTerrain();
    const light = readFrontLight(Uint8Array.from(local('/src/data/choragos.bin')).buffer);
    const mats = new Proxy({}, {get: (m, name) => m[name] ??= new MeshBasicMaterial({name, side: DoubleSide})});
    const groups = ['choragos-house-south', 'weavers-house', 'house-of-nikias', 'sculptors-atelier'].map(id => {
      const spec = HERO_ENTERABLE_BUILDINGS.find(s => s.id === id);
      return buildEnterableShell(spec, mats, {frontLight: id === 'choragos-house-south' ? light : null}).group;
    });
    await waitForInteriorAssets();
    assert.equal(requests, 1);
    assert.ok(!props.has('marble_bust_01'));
    const shared = groups[0].getObjectByName('Doorway:herm-head').geometry;
    const {position, color, normal} = shared.attributes;
    assert.ok(normal.array.every(Number.isFinite));
    assert.ok(Math.min(...color.array) < 150 && Math.max(...color.array) === 255);
    const tip = new Vector3();
    for (let i = 0; i < position.count; i++) {
      if (position.getZ(i) > tip.z) tip.fromBufferAttribute(position, i);
    }
    for (const group of groups) {
      group.position.set(0, 0, 0);
      group.rotation.set(0, 0, 0);
      group.updateMatrixWorld();
      const head = group.getObjectByName('Doorway:herm-head');
      assert.equal(head.geometry, shared);
      const stone = group.children.find(m => m.material?.name === 'palePoros');
      if (group === groups[0]) {
        assert.ok(stone.geometry.attributes.frontLight);
        assert.equal(group.children.filter(m => m.geometry?.attributes.frontLight).length, light.size);
      }
      const ray = new Raycaster(head.position.clone().add(new Vector3(0, .25, 0)), new Vector3(0, -1, 0));
      const seat = ray.intersectObject(stone, false)[0].point;
      assert.ok(head.position.distanceTo(seat) < .0001);
      const bounds = new Box3().setFromObject(head);
      assert.ok(bounds.min.y < seat.y && bounds.min.y > seat.y - .02);
      assert.ok(bounds.max.y > seat.y + .30 && bounds.max.y < seat.y + .34);
      const nose = head.localToWorld(tip.clone()).sub(seat);
      assert.ok(Math.abs(nose.x) < .015 && nose.z > .12 && nose.y > .12 && nose.y < .17);
    }
  } finally {
    globalThis.fetch = fetch;
    if (document === undefined) delete globalThis.document; else globalThis.document = document;
    if (Image === undefined) delete globalThis.Image; else globalThis.Image = Image;
  }
});

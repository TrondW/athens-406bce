import {test, before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {heightAt, loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildEarlierHeroesBase} from '../src/city/athens_living_props.js';
import {buildAgoraEponymousHeroesStatues} from '../src/world/athens_sculptures.js';

let base, statues;
before(async () => {
  const fetch = globalThis.fetch;
  try {
    globalThis.fetch = async url => new Response(readFileSync(new URL('..'+url, import.meta.url)));
    await loadAthensTerrain();
  } finally { globalThis.fetch = fetch; }
  base = buildEarlierHeroesBase();
  statues = buildAgoraEponymousHeroesStatues(new T.MeshBasicMaterial());
  base.updateMatrixWorld(true);
  statues.updateMatrixWorld(true);
});

test('the unfenced podium occupies the southwest site and meets the slope on both faces', () => {
  const bounds = new T.Box3().setFromObject(base);
  const {x,z} = bounds.getCenter(new T.Vector3());
  // Distance from the NW corner of the Aiakeion to the nearest buried corner.
  const gap = Math.hypot(x-2.35/2+394.751,z+9.70/2+317.081);
  assert.ok(Math.abs(gap-8)<.001 && z < -317.081 && x > -394.751);
  assert.ok(bounds.max.x-bounds.min.x<2.35 && bounds.max.z-bounds.min.z<9.70);
  const world = new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  for (const side of [-1,1]) for (let dz=-4.7;dz<4.75;dz+=.2) {
    const edge = side<0 ? bounds.min.x : bounds.max.x;
    const y = heightAt(edge,z+dz);
    assert.ok(y>bounds.min.y && y<bounds.max.y);
    assert.equal(world.resolveCapsule(edge-side*.05,z+dz,y).hitTag,'monument:eponymous-heroes');
    assert.notEqual(world.resolveCapsule(edge+side*.8,z+dz,y).hitTag,'monument:eponymous-heroes');
  }
});

test('all ten bronzes have separate footing on a continuous cap', () => {
  const cap = base.getObjectByName('eponymous-coping');
  const plinth = statues.children.find(o=>!o.isInstancedMesh);
  const capTop = new T.Box3().setFromObject(cap).max.y;
  assert.ok(Math.abs(capTop-new T.Box3().setFromObject(plinth).min.y)<1e-5);
  const footprints = [];
  for (const mesh of statues.children.filter(o=>o.isInstancedMesh)) {
    assert.doesNotMatch(mesh.name,/athena/i);
    for (let i=0;i<mesh.count;i++) {
      const m = new T.Matrix4();
      mesh.getMatrixAt(i,m);
      m.premultiply(mesh.matrixWorld);
      const p = mesh.geometry.attributes.position;
      const foot = new T.Vector3(0,Infinity,0), v = new T.Vector3();
      const box = new T.Box3();
      for(let j=0;j<p.count;j++) {
        v.fromBufferAttribute(p,j).applyMatrix4(m);
        if (v.y<foot.y) foot.copy(v);
        box.expandByPoint(v);
      }
      const ray = new T.Raycaster(foot.clone().setY(foot.y+.1),new T.Vector3(0,-1,0));
      assert.ok(Math.abs(ray.intersectObject(plinth)[0]?.distance-.1)<1e-5);
      assert.ok(Math.abs(ray.intersectObject(cap)[0]?.point.y-capTop)<1e-5);
      for (const other of footprints) assert.ok(!box.intersectsBox(other));
      footprints.push(box);
    }
  }
  assert.equal(footprints.length,10);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3, DoubleSide, MeshBasicMaterial, Raycaster, Vector3} from 'three/webgpu';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {readFrontLight} from '../src/streaming/facade-light.js';
import {pinaxSprig,shoulderGarland,oliveWreath} from '../src/streaming/doorway-garlands.js';
import {buildEnterableShell, HERO_ENTERABLE_BUILDINGS, waitForInteriorAssets} from '../src/streaming/interior_streamer.js';

test('the sprigs, fillets and garlands bear on their brackets without touching adjacent stonework',()=>{
  const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
  const meets=(a,b)=>assert.ok(box(a).intersectsBox(box(b)));
  for(const {x,z,archetype} of HERO_ENTERABLE_BUILDINGS){
    const seed=Math.abs(Math.round(x*7+z*13));
    const twig=pinaxSprig(seed);
    assert.ok(Math.abs(box(twig.stem).min.y-.2875)<.0005);
    for(const leaf of twig.leaves){
      meets(leaf,twig.stem);
      const p=leaf.attributes.position;
      for(let i=0;i<p.count;i++){
        assert.ok(Math.abs(p.getX(i))<.24);
        assert.ok(p.getY(i)>.2875||p.getZ(i)>.0675);
      }
    }
    if(!['andron_courtyard','sculptor_atelier','weaver_oikia'].includes(archetype))continue;
    const garland=shoulderGarland(seed),wreath=oliveWreath(seed);
    for(let i=0;i<2;i++){
      const twig=garland.sprigs[i],hook=garland.hooks[i];
      meets(hook,twig.stem);
      const shoulder=new Box3().setFromCenterAndSize(new Vector3((i?1:-1)*.148,1.06,0),
        new Vector3(.068,.082,.072));
      const points=hook.attributes.position;
      assert.ok(Array.from({length:points.count},(_,k)=>new Vector3().fromBufferAttribute(points,k))
        .some(p=>shoulder.containsPoint(p)));
      for(const leaf of twig.leaves)assert.ok(box(leaf).min.z>.104);
      const {stem,leaves}=wreath.sprigs[i];
      const pin=box(wreath.pin).getCenter(new Vector3());
      const p=stem.attributes.position;
      let nearest=Infinity;
      for(let k=0;k<p.count;k++){
        const r=.016-.004*(p.getZ(k)-pin.z)/.103;
        nearest=Math.min(nearest,Math.hypot(p.getX(k)-pin.x,p.getY(k)-pin.y)-r);
      }
      assert.ok(Math.abs(nearest)<.001);
      for(const leaf of leaves){
        meets(leaf,stem);
        assert.ok(box(leaf).max.x+2.02<2.44);
      }
      for(const [branch,[knot,cloth]] of [[stem,wreath.ribbons[i]],
          [twig.stem,garland.ribbons.slice(i*2)]]){
        meets(branch,knot);
        meets(knot,cloth);
      }
    }
  }
});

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

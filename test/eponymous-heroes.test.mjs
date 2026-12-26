import {test, before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {heightAt, loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildEarlierHeroesBase} from '../src/city/athens_living_props.js';
import {buildAgoraEponymousHeroesStatues} from '../src/world/athens_sculptures.js';
import {statueSites} from '../src/sculpt/gallery.js';
import {footing} from './support/statue-feet.mjs';

let base, statues, heroes;
before(async () => {
  const fetch = globalThis.fetch;
  try {
    globalThis.fetch = async url => new Response(readFileSync(new URL('..'+url, import.meta.url)));
    await loadAthensTerrain();
  } finally { globalThis.fetch = fetch; }
  base = buildEarlierHeroesBase();
  statues = buildAgoraEponymousHeroesStatues(new T.MeshBasicMaterial());
  heroes = [...statueSites()];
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
  for (const hero of heroes) {
    assert.doesNotMatch(hero.figure,/athena|maiden/);
    const {soles,gap,held} = footing(hero,[statues,base]);
    assert.ok(held===1&&gap<.001,[hero.figure,hero.x,hero.y,hero.z,held,gap]+' steps off the base');
    // Shoulders may pass behind one another. Feet may not.
    for (const other of footprints) assert.ok(!soles.intersectsBox(other));
    footprints.push(soles);
  }
  assert.equal(footprints.length,10);
});

test('ten front-facing headings stay distinct in both renderers, with plain edges and a timber backing',async()=>{
  const {createGLFinishes}=await import('../src/materials/gl-finish.js');
  const {earlierHeroesPlan}=await import('../src/arch/eponymous-heroes.js');
  const paper=base.getObjectByName('eponymous-notices'),frame=base.getObjectByName('eponymous-cleats');
  const finish=createGLFinishes({pbr:null});
  const gl=finish.convert(paper.material,paper);
  assert.equal(gl.map,paper.material.map);
  const {width,height,data}=gl.map.image;
  assert.ok(gl.map.generateMipmaps);
  const ink=new Set(),ray=new T.Raycaster();
  const {cx,cz,grade,bays}=earlierHeroesPlan(heightAt);
  for(const z of bays){
    ray.set(new T.Vector3(cx+1,grade+1,cz+z),new T.Vector3(-1,0,0));
    const front=ray.intersectObject(paper)[0],back=ray.intersectObject(frame)[0];
    assert.ok(Math.abs(back.distance-front.distance-.008)<.0001);
    const {x,y}=front.uv;
    const px=Math.round(x*width),py=Math.floor(y*2)*height/2;
    const mask=[];
    for(let j=py+203;j<=py+225;j++)for(let i=px-80;i<px+80;i++){
      const index=4*(j*width+i);
      mask.push(data[index]-data[index+1]>32?1:0);
    }
    assert.ok(mask.reduce((a,b)=>a+b)>210,'missing painted heading');
    ink.add(mask.join(''));
    const left=front.uv.x;
    ray.ray.origin.z+=.20;
    const edge=ray.intersectObject(paper)[0];
    assert.ok(edge.uv.x<left,'heading reads left to right from the square');
  }
  assert.equal(ink.size,10);
  const {normal,uv}=paper.geometry.attributes;
  for(let j=0;j<normal.count;j++){
    if(normal.getX(j)>.99)continue;
    const x=Math.floor(uv.getX(j)*width),y=Math.floor(uv.getY(j)*height);
    assert.ok(data[(x+y*width)*4+1]>165);
  }
  finish.dispose();
});

test('the adjacent paired bronzes have lettering cut into the marble and level feet bearing',async()=>{
  const {pairedBronzePedestal}=await import('../src/arch/agora-bronzes.js');
  const g=pairedBronzePedestal(),pedestal=new T.Mesh(g,new T.MeshBasicMaterial());
  const ray=new T.Raycaster(),dir=new T.Vector3(0,0,-1);
  let cuts=0;
  for(let j=0;j<7;j++)for(let i=0;i<230;i++){
    ray.set(new T.Vector3(-1.149+i*.01,1.317+j*.013,1),dir);
    const hit=ray.intersectObject(pedestal)[0];
    assert.ok(hit&&hit.distance>.2899&&hit.distance<.296);
    if(hit.distance>.2901)cuts++;
  }
  assert.ok(cuts>145,'continuous incised heading');
  for(const x of [-.91,-.62,-.34,.35,.64,.93]){
    ray.set(new T.Vector3(x,2.36,.06),new T.Vector3(0,-1,0));
    assert.ok(Math.abs(ray.intersectObject(pedestal)[0].distance-.30)<1e-5);
  }
});

test('the two tyrant slayers stand side by side on their marble',async()=>{
  const {offlineMonument}=await import('../pipeline/monument-models.mjs');
  const {buildAgoraTyrannicidesMonument}=await import('../src/world/athens_sculptures.js');
  const group=offlineMonument(()=>buildAgoraTyrannicidesMonument());
  assert.equal(group.children.length,1);
  group.updateMatrixWorld(true);
  const pair=statueSites().filter(s=>/^(harmodios|aristogeiton)$/.test(s.figure));
  assert.equal(pair.length,2);
  for(const s of pair){const {gap,held}=footing(s,group);assert.ok(held===1&&gap<.001,s.figure)}
});

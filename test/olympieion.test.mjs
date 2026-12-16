import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildUnfinishedOlympieion} from '../src/world/athens_monuments.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';

const spec=MONUMENTS_406BCE.olympieion_unfinished;
let site,walk;
const world=new AthensCollisionWorld();
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    site=buildUnfinishedOlympieion();
    site.updateMatrixWorld(true);
    walk=buildAthensCrowds(null,{monuments:site},{people:false}).walkableHeightAt;
    world.populateMonumentsAndProps();
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});
function sample(x,z){
  const p=site.localToWorld(new Vector3(x,0,z));
  const h=walk(p.x,p.z);
  return {y:h-p.y,hit:world.resolveCapsule(p.x,p.z,h).hitTag,ground:heightAt(p.x,p.z)-p.y};
}
test('two low steps sit below the open centre of the idle precinct',()=>{
  for(const s of [-1,1]){
    const step=[20.75,20.22,19.5].map(x=>sample(s*x,1.2).y);
    assert.ok(Math.abs(step[0])<.001);
    assert.ok(Math.abs(step[1]-.19)<.015);
    assert.ok(Math.abs(step[2]-.38)<.015);
  }
  for(let z=-51;z<=51;z+=.25){
    const p=sample(0,z);
    assert.ok(Math.abs(p.y-.38)<.001);
    assert.equal(p.hit,null);
  }
});
test('the eastern stair joins both surviving courses without a drop to terrain',()=>{
  for(const x of [-3,-1,0,1,3]){
    let last=sample(x,50);
    for(let z=50.05;z<60;z+=.05){
      const p=sample(x,z);
      assert.ok(Math.abs(p.y-last.y)<.205,'rise at '+[x,z,p.y,last.y]);
      assert.equal(p.hit,null);
      last=p;
    }
    assert.ok(Math.abs(last.y-last.ground)<.019);
  }
});
test('nine separate limestone drums have irregular shoulders, a dressing band and recessed beds',()=>{
  const m=site.getObjectByName('olympieion:abandoned-drums');
  const height=(x,z)=>{
    const ray=new Raycaster(site.localToWorld(new Vector3(x,4,z)),new Vector3(0,-1,0));
    return ray.intersectObject(m)[0].point.y-site.position.y;
  };
  for(const [x,z,h] of spec.drums){
    const floor=sample(x,z);
    assert.equal(floor.hit,'monument:olympieion-drum');
    assert.ok(Math.abs(height(x+1,z)-floor.y-h)<.001);
    assert.ok(Math.abs(height(x+.1,z+.08)-floor.y-h+.022)<.001);
  }
});
test('stone, weathering and grass stay batched separately from the walking surface',()=>{
  let tris=0,count=0;
  site.traverse(m=>{
    if(!m.isMesh)return;
    count++;
    tris+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
    if(m.name==='olympieion:incomplete-courses'||m.name==='olympieion:dry-grass'){
      assert.equal(m.userData.walkable,undefined);
      assert.ok(m.geometry.attributes.color);
    }
  });
  assert.ok(count<=8&&tris<30000);
});

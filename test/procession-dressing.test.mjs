import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {ANCIENT_ROADS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {agoraCrossings,agoraFestoons,dyersRugs} from '../src/city/procession-dressing.js';

const road=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
const gap=(x,z)=>distToPolylineWithTangent(x,z,road.pts).dist-road.width/2;
const spans=agoraCrossings();
let roads;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    roads=buildAthensRoadsAndWaterworks();
    roads.updateMatrixWorld(true);
  }finally{
    Object.assign(globalThis,{fetch,document,Image});
  }
});

function validate(g){
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
  const p=g.attributes.position;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<g.index.count;i+=3){
    a.fromBufferAttribute(p,g.index.getX(i));
    b.fromBufferAttribute(p,g.index.getX(i+1)).sub(a);
    c.fromBufferAttribute(p,g.index.getX(i+2)).sub(a);
    assert.ok(b.cross(c).lengthSq()>1e-18,'zero area at '+i);
  }
}

test('the Agora shoulders retain gravel without later continuous stone kerbs',()=>{
  const kerbs=roads.getObjectByName('athens-stone-road-curbs');
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,3);
  for(const {x0,z0,x1,z1} of spans){
    assert.ok(gap(x0,z0)>.8&&gap(x1,z1)>.8);
    const x=(x0+x1)/2,z=(z0+z1)/2;
    assert.ok(Math.abs(gap(x,z)+road.width/2)<1e-5);
    const {tx,tz}=distToPolylineWithTangent(x,z,road.pts);
    for(const side of [-1,1])for(let width=5.15;width<=6.25;width+=.1){
      const px=x+side*tz*width,pz=z-side*tx*width;
      ray.ray.origin.set(px,heightAt(px,pz)+2,pz);
      assert.equal(ray.intersectObject(kerbs,true).length,0);
    }
  }
  // Retain the independent kerb along the west edge of the square.
  ray.ray.origin.set(-397.2,heightAt(-397.2,-402)+2,-402);
  assert.ok(ray.intersectObject(kerbs,true).length);
});

test('olive sprays and fillets attach to their poles and clear the procession',()=>{
  const {leaves,ribbons}=agoraFestoons(spans,heightAt);
  const repeat=agoraFestoons(spans,heightAt);
  assert.deepEqual(leaves.attributes.position.array,repeat.leaves.attributes.position.array);
  assert.ok(leaves.index.count/3<45000&&ribbons.index.count/3<3000);
  for(const g of [leaves,ribbons]){
    validate(g);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)assert.ok(p.getY(i)-heightAt(p.getX(i),p.getZ(i))>2.8);
  }
  for(const {x0,z0,x1,z1,h} of spans)for(const [x,z] of [[x0,z0],[x1,z1]]){
    const p=leaves.attributes.position,y=heightAt(x,z)+h;
    let wraps=0;
    for(let i=0;i<p.count;i++){
      if(Math.hypot(p.getX(i)-x,p.getZ(i)-z)<.085&&Math.abs(p.getY(i)-y)<.05)wraps++;
    }
    assert.ok(wraps>250);
  }
});

test('dyers spread cloth directly on usable ground without bridging the street or an apron',()=>{
  const clear={x:-329.91,z:-451.97,rotY:.27};
  const sizes=[[2.7,1.36]];
  const floor=(x,z)=>55+.02*(z+450)+.003*Math.sin(x*2);
  const one=dyersRugs([clear],sizes,floor,roads);
  const group=dyersRugs([clear,{x:-338,z:-444,rotY:.2},{x:-374.5,z:-458,rotY:2.28}],sizes,floor,roads);
  assert.ok(one.index.count>1000);
  assert.deepEqual(one.attributes.position.array,group.attributes.position.array);
  validate(one);
  const p=one.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),lift=p.getY(i)-floor(x,z);
    assert.ok(gap(x,z)>.5);
    assert.ok(lift>.0018&&lift<.0102);
  }
});

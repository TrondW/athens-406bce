import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BufferAttribute,PerspectiveCamera,Vector3} from 'three';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {buildIndustrial,industrialPoint,industrialBases} from '../src/city/industrial-houses.js';
import {quarterBases} from '../src/city/agora-quarters.js';
import {quarterApproaches} from '../src/city/agora-layout.js';
import {industrialApproaches} from '../src/city/district-streets.js';
import {densifyPolyline} from '../src/city/road-sections.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {writeCorePoint,corePitch} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';

let plots,root,floor,soil;
const world=new AthensCollisionWorld();
const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const along=(b,t,u=0)=>[b.cx+t*Math.sin(b.rotY)+u*Math.cos(b.rotY),b.cz+t*Math.cos(b.rotY)-u*Math.sin(b.rotY)];
const sampler=()=>buildAthensCrowds(null,{neighborhoods:root},{people:false,animals:false}).walkableHeightAt;
const resolve=(pt,y=floor(...pt))=>world.resolveCapsule(...pt,y,.42,1.72);
before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  plots=industrialBases(heightAt);
  root=buildIndustrial(heightAt);
  world.populateNeighborhoodHouses([...plots,...quarterBases(heightAt)]);
  floor=sampler();
  // Extract the same terrain triangles as the renderer without building the city.
  const n=12,pos=new Float32Array(n*n*3);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)
    writeCorePoint(pos,i+j*n,(i-104)*corePitch,(j-47)*corePitch);
  soil=terrainSurface(new BufferAttribute(pos,3),()=>NaN);
});

test('the plot reservations remain intact, but only fitted collision parts replace their boxes',()=>{
  const control=new AthensCollisionWorld();
  const bare={...plots[0],collisionParts:undefined};
  control.populateNeighborhoodHouses([bare]);
  const point=industrialPoint(15.2,-1.82),grade=plots[1].floorY-.03;
  assert.ok(control.resolveCapsule(...point,grade,.42,1.72).hitCount);
  assert.equal(resolve(point,grade).hitCount,0);
  assert.ok(resolve(industrialPoint(15,-3.6)).hitCount,'D5 remains reserved');
  assert.ok(resolve(industrialPoint(15,-1.3)).hitCount,'C common wall stays closed');
  for(const line of [...industrialApproaches,...quarterApproaches.slice(0,2)])
    for(const p of densifyPolyline(line.pts,.05))assert.equal(resolve(p).hitCount,0,String(p));
});

test('only the industrial stair stones opt into support on narrow bevels',()=>{
  const stones=[];
  root.traverse(m=>{
    if(m.userData.walkableChamfers)stones.push(m);
  });
  assert.deepEqual(stones.map(m=>m.name),['Industrial house C:ashlar-poros','Industrial house D:ashlar-poros']);
  for(const m of stones)m.userData.walkableChamfers=false;
  const plain=sampler();
  for(const m of stones)m.userData.walkableChamfers=true;
  for(const b of plots.slice(3)){
    assert.ok(b.walkableSteps);
    const n=Math.round(b.halfD*2/.265),rise=(b.maxY-b.minY-.26)/n;
    const joint=along(b,b.halfD-.265);
    assert.ok(plain(...joint,'wheel')<b.maxY-.8,'ordinary sampler still rejects the 45° arris');
    assert.ok(Math.abs(floor(...joint,'wheel')-b.maxY)<.015);
    for(let j=0;j<n;j++){
      const pt=along(b,b.halfD-(j+.5)*.265);
      assert.ok(Math.abs(floor(...pt,'wheel')-(b.maxY-j*rise))<.001);
    }
    for(const sign of [-1,1]){
      const pt=along(b,0,sign*(b.halfW+.25));
      assert.ok(resolve(pt).hitCount,'solid tread side');
    }
    const foot=along(b,-b.halfD-.62),end=along(b,b.halfD-.21);
    let last=floor(...foot);
    for(const pt of densifyPolyline([foot,end],.005)){
      assert.equal(resolve(pt).hitCount,0,String(pt));
      const y=floor(...pt);
      assert.ok(Math.abs(last-y)<.21,'missing support at '+pt);
      last=y;
    }
    const stop=resolve(along(b,b.halfD));
    assert.ok(stop.hitCount);
    assert.ok(Math.abs(distance([stop.x,stop.z],along(b,b.halfD+.27))-.47)<.001);
  }
});

class Walker extends StreetWalkerController{_bindEvents(){}}
function walk(from,to){
  const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}};
  const visitor=new Walker(engine,{target:new Vector3()},{collisionWorld:world,getWalkableY:floor,showAvatar:false});
  visitor.enterAt(...from,Math.atan2(from[0]-to[0],from[1]-to[1]));
  visitor.keys.add('w');
  visitor.keys.add('alt');
  let frames=0;
  while(distance([visitor.worldPos.x,visitor.worldPos.z],to)>.047){
    assert.ok(++frames<600,'stopped at '+[visitor.worldPos.x,visitor.worldPos.z]+' heading to '+to);
    visitor.update(1/60);
    assert.ok(visitor._isGrounded,'lost support at '+[visitor.worldPos.x,visitor.worldPos.z]);
    assert.equal(visitor.lastCollision.hitCount,0,visitor.lastCollision.hitTag+' at '+[visitor.worldPos.x,visitor.worldPos.z]);
  }
  return frames;
}
test('the production controller reaches each closed doorway and returns without a jump',t=>{
  for(const [i,b] of plots.slice(3).entries()){
    const foot=along(b,-b.halfD-.62),end=along(b,b.halfD-.21);
    t.diagnostic(['C12','C1','D1'][i]+' frames '+walk(foot,end)+' / '+walk(end,foot));
  }
});

test('D passage uses the exposed floor and the actual rising terrain in both directions',t=>{
  const path=x=>industrialPoint(x,-1.91);
  const west=path(11),east=path(20);
  const grade=plots[1].floorY-.03;
  let peak=0;
  for(let x=11;x<=20;x+=.01){
    const p=path(x),earth=soil(...p),y=floor(...p,'wheel');
    assert.equal(resolve(p).hitCount,0,String(p));
    assert.ok(y>=earth-.025,'feet below terrain at '+p);
    if(x<13.25)assert.ok(Math.abs(y-plots[1].floorY)<.001);
    if(x>15.3){
      peak=Math.max(peak,Math.abs(earth-y));
      assert.ok(Math.abs(earth-y)<.025,'above exposed terrain at '+p+' by '+(y-earth));
    }
  }
  assert.ok(soil(...path(17))>grade+.5,'the uphill outlet stays unresolved');
  t.diagnostic('D southeast frames '+walk(west,east)+' / '+walk(east,west)+', peak terrain difference '+peak);
});

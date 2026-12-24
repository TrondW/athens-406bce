// The festival ship and the owl hangings: few, clear of roads and buildings,
// and on ground that nothing else takes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {festivalShip as S,owlHangings} from '../src/data/athena-festival.js';
import {festivalSolids,hangingCloth} from '../src/world/athena-festival.js';
import {panathenaicShip} from '../src/world/panathenaic-ship.js';
import {reservedBy} from '../src/data/reserved-ground.js';
import {ANCIENT_ROADS,roadWidthAt,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';

const corner=(u,v)=>{const c=Math.cos(S.yaw),s=Math.sin(S.yaw);return [S.at[0]+c*u+s*v,S.at[1]-s*u+c*v]};
test('the ship stands on free, reserved and nearly level ground',async()=>{
  const {world}=await prepareWorld(),h=[];
  for(let u=-S.halfL;u<=S.halfL;u+=1.42)for(let v=-S.halfW;v<=S.halfW;v+=1.45){
    const [x,z]=corner(u,v),y=heightAt(x,z);h.push(y);
    assert.equal(world.resolveCapsule(x,z,y,.3).hitTag??null,null,`${x},${z}`);
    assert.ok(reservedBy(x,z,'houses'));
    for(const r of ANCIENT_ROADS)assert.ok(distToPolylineWithTangent(x,z,r.pts).dist>roadWidthAt(r,x,z)/2,r.id);
  }
  assert.ok(Math.max(...h)-Math.min(...h)<1);
});
test('hangings are few and their poles hit nothing',async()=>{
  assert.ok(owlHangings.length<=25);
  const {world}=await prepareWorld();
  for(const p of festivalSolids()){if(p.harbour)continue;const hit=world.resolveCapsule(p.x,p.z,heightAt(p.x,p.z),.2);assert.ok(Math.hypot(hit.x-p.x,hit.z-p.z)<.05,`${p.x},${p.z} ${hit.hitTag}`)}
});
test('models are finite and within their budget',()=>{
  for(const [g,max] of [[hangingCloth(3,0),3500],[hangingCloth(3,0,false),600],[panathenaicShip(),52000],[panathenaicShip(()=>0,false),28000]]){
    const p=g.attributes.position;assert.ok(p.array.every(Number.isFinite));assert.ok((g.index?.count??p.count)/3<max);
  }
});
test('gate cloths leave every passage free, clear the ground and stay cheap',async()=>{
  await prepareWorld();
  const {hungGates,pennantTowers}=await import('../src/data/gate-hangings.js'),{gateDress,towerPennant,allOf}=await import('../src/world/gate-hangings.js');
  const gates=hungGates(heightAt);assert.equal(gates.length,15);
  for(const g of gates)for(const [fine,max] of [[true,30000],[false,4200]]){
    const d=allOf(gateDress(g,fine));let n=0;
    for(const q of [d.cloth,d.paint,...d.stuff]){
      const p=q.attributes.position;n+=(q.index?.count??p.count)/3;
      for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);assert.ok(Number.isFinite(x+y+p.getZ(i)));if(y<9)assert.ok(Math.abs(x)>g.passage/2+.1,g.id)}
    }
    assert.ok(n<max,`${g.id} ${n}`);
    for(const c of g.cloths)assert.ok(c.rod-c.w*1.95>g.towers[c.k].foot,`${g.id} hem on the foot`);
  }
  const t=pennantTowers();assert.ok(t.length>4&&t.length<20);
  for(const fine of [true,false]){const d=allOf(towerPennant(0,1,.3,fine));assert.ok(d.cloth.index.count/3+d.stuff[0].attributes.position.count/3<5000)}
});

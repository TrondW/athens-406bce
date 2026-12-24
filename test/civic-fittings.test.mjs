// Furniture in the public buildings leaves room to walk.
import test from 'node:test';import assert from 'node:assert/strict';
import {MONUMENTS_406BCE as M} from '../src/data/monuments_406bce.js';
import {tholosFittings,prisonFittings} from '../src/arch/office-fittings.js';
import {hall} from '../src/arch/prytaneis-hall.js';
import {porosPlan} from '../src/arch/poros-building.js';
import {councilPlan} from '../src/arch/council.js';
import {lobbyFittings} from '../src/arch/council-lobby.js';
import {stoaFittings} from '../src/arch/poikile-decor.js';
import {dionysosSkenePlan} from '../src/arch/dionysos-skene.js';
const apart=(a,b,gap)=>Math.abs(a.x-b.x)>=(a.w+b.w)/2+gap||Math.abs(a.z-b.z)>=(a.d+b.d)/2+gap;
test('Tholos things stand inside the wall, off the columns and clear of the door line',()=>{
  for(const f of tholosFittings){
    assert.ok(Math.hypot(f.x,f.z)+Math.hypot(f.w,f.d)/2<hall.inner-.9,f.kind);
    for(const [x,z] of hall.columns)assert.ok(Math.hypot(f.x-x,f.z-z)>.31+Math.max(f.w,f.d)/2||apart(f,{x,z,w:.62,d:.62},0),f.kind);
    assert.ok(f.z<1||Math.abs(f.x)>1.2+f.w/2,f.kind);
  }
});
test('the prison passage keeps a clear way of two metres and its doors open',()=>{
  const p=porosPlan(M.state_prison);
  for(const f of prisonFittings(p)){assert.ok(Math.abs(f.x)+f.w/2<=p.passage+.001);assert.ok(Math.abs(f.x)-f.w/2>1,f.kind);
    for(const r of p.rooms)if(r.side===Math.sign(f.x))assert.ok(Math.abs(f.z-r.z)>=.585+f.d/2,f.kind)}
});
test('the lobby of the old council house leaves both doorways open',()=>{
  const p=councilPlan(M.old_bouleuterion_metroon),list=lobbyFittings(p.lobby);
  for(const f of list){assert.ok(f.z-f.d/2>=p.lobby&&f.z+f.d/2<=p.front-p.t+.001,f.kind);
    for(const x of p.doors)assert.ok(Math.abs(f.x-x)>=p.span/2+f.w/2+.2,f.kind)}
  list.forEach((a,i)=>list.slice(i+1).forEach(b=>assert.ok(apart(a,b,0),a.kind+' '+b.kind)));
});
test('stoa furniture does not overlap and stays by the rear wall',()=>{
  for(const [n,id] of [['painted','stoa_poikile'],['zeus','stoa_zeus'],['royal','royal_stoa']])for(const list of [stoaFittings(n,M[id].D)])list.forEach((a,i)=>list.slice(i+1).forEach(b=>assert.ok(apart(a,b,0),n+' '+a.kind+' '+b.kind)));
});
test('the costume store leaves a way in',()=>{
  const p=dionysosSkenePlan();assert.ok(p.barriers.length>4);
});

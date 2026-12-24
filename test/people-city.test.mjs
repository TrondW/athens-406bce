// Every place of the forty, and every step of their matters, is open ground
// that one can walk to from the middle of the quarter.
import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {Wayfinder} from '../src/ui/wayfinder.js';
import {neighbours} from '../src/life/people/neighbours.js';
import {quests} from '../src/game/pack-people.js';
const from={ker:[-616,-784],ago:[-363,-482],mel:[-640,-440],pir:[-6964,3275],ili:[590,300]};
test('the forty stand on open ground that one can reach, and so do their matters',async()=>{
  const {world}=await prepareWorld(),shut=(x,z,r)=>{const y=heightAt(x,z);return y<.12||world.resolveCapsule(x,z,y,r,1.75,null).hitCount>0};
  const way=new Wayfinder({ground:heightAt,blocked:(x,z)=>shut(x,z,.4),cell:1}),reach=(a,b)=>{const g=way.search(a,b);let r;do r=g.next();while(!r.done);const e=r.value?.at(-1);return e&&Math.hypot(e[0]-b[0],e[1]-b[1])<1.6};
  const wrong=[];
  for(const n of neighbours)for(const a of n.at){if(shut(a[2],a[3],.4))wrong.push(n.id+' stands in something at '+a.slice(2,4));else if(!reach(from[n.q],[a[2],a[3]]))wrong.push(n.id+' cannot be reached at '+a.slice(2,4))}
  for(const q of quests)for(const s of q.steps)if(s.at){
    if(s.do==='talk'&&shut(...s.at,.4))wrong.push(q.id+'/'+s.id+' stands in something');
    const start=Object.values(from).sort((a,b)=>Math.hypot(a[0]-s.at[0],a[1]-s.at[1])-Math.hypot(b[0]-s.at[0],b[1]-s.at[1]))[0];
    // What is picked up may lie against a wall; he has to come within arm's length of it.
    if(![[0,0],[1.8,0],[-1.8,0],[0,1.8],[0,-1.8]].some(([x,z])=>!shut(s.at[0]+x,s.at[1]+z,.4)&&reach(start,[s.at[0]+x,s.at[1]+z])))wrong.push(q.id+'/'+s.id+' cannot be reached');
  }
  assert.deepEqual(wrong,[]);
});

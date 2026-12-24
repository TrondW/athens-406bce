// At a greeting the stone is seen (its face beside him, clear of the card), the
// lens goes there as softly as in a talk, and any step or look of his ends it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ballCast,inStone} from '../src/game/hero-camera.js';
import {inPicture} from '../src/game/hero-talk.js';
import {herms} from '../src/data/herms.js';
import {buildCity,buildRider} from './support/city-rig.mjs';

const city=await buildCity({trees:false}),{world}=city,floor=(x,z)=>city.floor(x,z);
// The stones of the page are set in by the crowd: here by hand, as wide as there.
for(const h of herms)if(h.stands==='here'){const y=floor(h.x,h.z);world.addCylinder({cx:h.x,cz:h.z,radius:.5,minY:y-.4,maxY:y+1.95,tag:'prop:herm-pedestal'})}
const rig=await buildRider({world,floor}),{walker:w,hero,engine}=rig;engine.camera.aspect=16/9;
const lens=()=>{const c=engine.camera.position,[x,z]=engine.floatingOrigin.worldToLocalXZ(0,0);return [c.x-x,c.y,c.z-z]};
const film=(rows,time,each)=>{for(let t=0;t<time-1e-6;t+=1/60){each?.(t);w.update(1/60);const q=lens(),L=w.lookDir;rows.push({q,L:[L.x,L.y,L.z],fov:engine.camera.fov,stone:inStone(world,q,.05)})}return rows};
const jolt=rows=>{let m=0;for(let i=2;i<rows.length;i++)m=Math.max(m,Math.hypot(...rows[i].q.map((x,k)=>x-2*rows[i-1].q[k]+rows[i-2].q[k]))*3600);return m};
const view=r=>({x:r.q[0],y:r.q[1],z:r.q[2],dx:r.L[0],dy:r.L[1],dz:r.L[2],fov:r.fov});
const stand=(h,off,d=1.45)=>{const a=h.yaw+off,x=h.x+Math.sin(a)*d,z=h.z+Math.cos(a)*d;w.enterAt(x,z,Math.atan2(x-h.x,z-h.z),-.05);w.setThirdPerson(true);hero.looked=9;for(let i=0;i<90;i++)w.update(1/60);return {x:h.x,y:floor(h.x,h.z)+1.74,z:h.z}};
const seen=(row,at)=>{const [u,v,far]=inPicture(view(row),[at.x,at.y,at.z],16/9),o=[row.q[0]-at.x,row.q[1]-at.y,row.q[2]-at.z],l=Math.hypot(...o),me=[w.worldPos.x,w._feetY,w.worldPos.z];
  // Clear of his own body: the way from the lens to the face passes beside it.
  const t=((me[0]-at.x)*o[0]+(me[2]-at.z)*o[2])/(o[0]**2+o[2]**2),by=t>0&&t<1?Math.hypot(at.x+o[0]*t-me[0],at.z+o[2]*t-me[2]):9;
  return {u,v,far,by,open:ballCast(world,[at.x+o[0]/l*.55,at.y,at.z+o[2]/l*.55],row.q,.04)}};
const near=['koile-street','itonian'],open=['kynosarges'];
for(const id of [...near,...open])test('the stone is seen beside him: '+id,()=>{
  const h=herms.find(h=>h.id===id),bad=[];
  for(const off of [0,.9,-.9]){
    const at=stand(h,off),y=w.yaw,rows=film([],.2),r=hero.regard(at);assert(r);film(rows,.6);const early=seen(rows.at(-1),at);film(rows,2.4);const late=seen(rows.at(-1),at);r.end();film(rows,2.4);
    const say=`${id} ${off}`,talk=[];{stand(h,off);film(talk,.2);const two=hero.converse(null,{x:at.x,y:at.y-1.64,z:at.z,sit:0});film(talk,3);two.end();film(talk,2.4)}
    for(const [k,s] of [['0.6 s',early],['3 s',late]]){if(!(s.far>0&&Math.abs(s.u)<.92&&Math.abs(s.v)<.85))bad.push(say+' out of the picture '+k);if(s.by<.33)bad.push(say+' behind him '+k);if(s.open<1)bad.push(say+' hidden '+k);if(s.u>.40&&Math.abs(s.v)<.4)bad.push(say+' under the card '+k)}
    if(rows.some(q=>q.stone))bad.push(say+' in a wall');if(jolt(rows)>jolt(talk)*1.02)bad.push(say+' thrown '+jolt(rows));
    if(Math.abs(w.yaw-y)>1e-6)bad.push(say+' his view was turned');if(Math.hypot(...rows.at(-1).q.map((v,i)=>v-rows[0].q[i]))>.05)bad.push(say+' not back');assert.equal(hero.talks.length,0);
  }
  assert.deepEqual(bad,[]);
});
test('a look or a step of his ends it at once, and there is no jump',()=>{
  const h=herms.find(h=>h.id==='kynosarges');
  for(const how of ['look','step'])for(const when of [.3,1,2]){
    // The same step or look without a greeting: what is more than that comes from the lens going home.
    const act=(rows,r)=>{
      if(how==='look'){const y=w.yaw;film(rows,.5,t=>{const u=Math.min(1,(t+1/60)/.5);w.yaw=y+.3*u*u*(3-2*u)});if(r)assert(r.over,'a look')}
      else{rig.down('KeyS');film(rows,2/60);if(r)assert(r.over,'a step');film(rows,.5);rig.up('KeyS')}
      return film(rows,2.5);
    };
    const at=stand(h,.3),rows=film([],.2),r=hero.regard(at);film(rows,when);assert(!r.over);act(rows,r);assert.equal(hero.talks.length,0);
    stand(h,.3);const plain=act(film([],.2+when),null);
    assert(jolt(rows)<jolt(plain)+18,`${how} ${when}: ${jolt(rows)} plain ${jolt(plain)}`);
  }
});

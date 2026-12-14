import {test} from 'node:test';
import assert from 'node:assert/strict';
import {passPlayer,placeGarlandShopper} from '../src/living/passing.js';
import {scenes} from '../src/living/song.js';

test('the garland shopper clears the story approach without moving passers-by or taking an occupied spot',()=>{
  const [x,z]=scenes.find(s=>s.id==='thaleia').drop;
  for(const jitter of [-.08,0,.08])for(const skip of [0,1,2,3]){
    const original={kind:'circle',isPaired:true,x:-358+1.4*Math.sin(jitter),z:-469.5-1.4*Math.cos(jitter)};
    const actor={...original}, walker={...original,kind:'walker'};
    let attempts=0;
    placeGarlandShopper([walker,actor],()=>attempts++>=skip);
    assert.deepEqual(walker,{...original,kind:'walker'});
    if(skip===3){assert.deepEqual(actor,original);continue;}
    assert.equal(actor.isPaired,false);
    assert.ok(Math.hypot(actor.x+359.72,actor.z+471.69)>.9);
    for(let i=0;i<=20;i++){
      const t=i/20;
      assert.ok(Math.hypot(actor.x-x+t*(359+x),actor.z-z+t*(472.4+z))>1.2);
    }
  }
});

test('the pedestrian passes a stationary, approaching or crossing player without switching shoulders',()=>{
  for(const [vx,vz] of [[0,1.2],[0,3.5],[-2.8,1.2],[2.8,-1.3]]){
    for(const hz of [24,30,60])for(const distance of [-.58,-.02,0,.02,.58,1.35]){
      const actor={};
      const speed=Math.hypot(vx,vz);
      let x=0,z=0,clearance=Infinity,offset=0;
      for(let i=-4*hz;i<=4*hz;i++){
        const t=i/hz,dx=vx*t+vz*distance/speed,dz=vz*t-vx*distance/speed;
        const state=passPlayer(actor,5+t,dx,dz,0);
        const ox=state?.x??0,oz=state?.z??0;
        assert.ok(Math.hypot(ox-x,oz-z)*hz<1.561);
        clearance=Math.min(clearance,Math.hypot(dx+ox,dz+oz));
        offset=Math.max(offset,Math.hypot(ox,oz));
        x=ox;z=oz;
      }
      assert.ok(clearance>.92,[vx,vz,hz,distance,clearance].join(', '));
      if(distance>1)assert.ok(offset<1e-6);
      assert.equal(actor.passing,null);
    }
  }
});

test('a discontinuous move or reset cannot carry the last sidestep to the next encounter',()=>{
  const actor={};
  assert.ok(passPlayer(actor,11,0,0,0).x>.9);
  assert.equal(passPlayer(actor,12,0,-10,0),null);
  assert.ok(passPlayer(actor,15,0,0,0).x>.9);
  assert.equal(passPlayer(actor,0,13,2,0),null);
});

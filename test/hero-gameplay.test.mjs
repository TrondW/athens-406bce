// Observe the final hands and vessel in the playable first-person rig.
import test from 'node:test';
import assert from 'node:assert/strict';
import {climbLab} from './support/climb-lab.mjs';

const {w,hero,place,build}=await climbLab(),m=hero.motion,p=m.pose;
function reset(){
  w.keys.clear();build([]);place();
  w.eyeBody='full';w.setThirdPerson(false,{asked:true});w.pitch=-.94;
  for(let i=0;i<160;i++)w.update(1/60);
}

test('walk into a run without bringing either fist across the chest or snapping through the front swing',()=>{
  reset();
  let min=1,max=0,walk=0,run=0;
  const hands=['L','R'].map(side=>({side,last:p.hold(side)}));
  try{
    for(let i=0;i<350;i++){
      if(i===10)w.keys.add('w');
      if(i===140)w.keys.add('shift');
      if(i===296)w.keys.clear();
      w.update(1/60);
      for(const {side,last} of hands){
        const v=p.hold(side);
        if(i>=38&&i<138)walk=Math.max(walk,v.z);
        if(i>=185&&i<290){
          run=Math.max(run,v.y);
          min=Math.min(min,side==='L'?v.x:-v.x);
          max=Math.max(max,v.distanceTo(last));
        }
        last.copy(v);
      }
    }
    assert(walk>.32&&run>1.15,'shortened the stride');
    assert(min>.095&&max<.080,JSON.stringify({min,max}));
  }finally{w.keys.clear()}
});

test('take up the pot gradually and absorb vertical bounce while carrying it',async()=>{
  reset();
  assert(await hero.hold('pot'));
  const ys=[],pot=hero.held.mesh;
  let last,peak=0;
  try{
    for(let i=0;i<280;i++){
      if(i===145)w.keys.add('w');
      if(i===244)w.keys.clear();
      w.update(1/60);
      const y=pot.position.y;
      if(i>0&&i<124)peak=Math.max(peak,Math.abs(y-last));
      last=y;
      if(i===56)assert(y>.17&&y<.21,'load jumped off the ground');
      if(i===68)assert(y>.30&&y<.42,'pot lagged behind the rising hands');
      if(i>=84&&i<104){
        const target=m.jolt.lift.now.rel.L.P.clone().applyQuaternion(pot.quaternion).add(pot.position);
        assert(target.distanceTo(p.P('L_Hand'))<.006,'supporting wrist lost its seat');
      }
      if(i>=172&&i<240)ys.push(pot.position.y);
    }
    assert(peak<.042,peak);
    const mean=ys.reduce((a,b)=>a+b)/ys.length;
    const deviation=Math.sqrt(ys.reduce((s,y)=>s+(y-mean)**2,0)/ys.length);
    assert(mean>1.08&&deviation<.017,JSON.stringify({mean,deviation}));
  }finally{
    w.keys.clear();await hero.hold(null);
    for(let i=0;i<140;i++)w.update(1/60);
  }
});

test('a near gift borrows only the intended idle palm, returns it and respects an interruption',()=>{
  reset();
  const j=m.jolt,actor={want:'idle',p:{x:m.x+.13,y:m.y,z:m.z-1,yaw:0,speed:0,look:{tall:1}}};
  const calls=[],cast={people:new Map([['clerk',actor]]),head:()=>actor.p,
    clip(id,name){assert.equal(id,'clerk');actor.want=name;calls.push(name)}};
  const reach=()=>j._recipient('clerk',cast);
  assert(!j._recipient('missing',cast));
  actor.want='talk';assert(!reach());actor.want='idle';
  actor.p.z=m.z-2;assert(!reach());actor.p.z=m.z-1;
  actor.p.yaw=Math.PI;assert(!reach());actor.p.yaw=0;
  const g={t:0},e=reach();
  assert(e&&Math.abs(e.palm.x-m.x)<.001);
  j.exchange={...e,gesture:g};
  j._exchange(g);assert.equal(calls.length,0);
  g.t=1;j._exchange(g);g.t=2;j._exchange(g);
  assert.deepEqual(calls,['hold']);
  g.t=2.4;j._exchange(g);
  assert.deepEqual(calls,['hold','idle']);
  assert(actor.p.giftPalm&&j.exchange.lower);
  g.t=2.8;j._exchange(g);assert(!j.exchange&&!actor.p.giftPalm);
  j.exchange={...reach(),gesture:g};g.t=1;j._exchange(g);
  actor.want='talk';j._exchange(g);
  assert(!j.exchange);assert.equal(actor.want,'talk');
});

for(const [name,bounce] of Object.entries({oil:.016,lump:.014,coals:.015,hydria:.0175})){
  test(name+' stays within reach through the lift and rides quietly on the walk',async()=>{
    reset();
    assert(await hero.hold(name));
    const mesh=hero.held.mesh,ys=[];
    let miss=0;
    try{
      for(let i=0;i<260;i++){
        if(i===145)w.keys.add('w');
        if(i===244)w.keys.clear();
        w.update(1/60);
        if(i>=52&&i<=100){
          for(const side of ['L','R']){
            const seat=m.jolt.lift.now.rel[side].P.clone().applyQuaternion(mesh.quaternion).add(mesh.position);
            miss=Math.max(miss,seat.distanceTo(p.P(side+'_Hand')));
          }
        }
        if(i>=172&&i<240)ys.push(mesh.position.y);
      }
      const mean=ys.reduce((a,b)=>a+b)/ys.length;
      const deviation=Math.sqrt(ys.reduce((s,y)=>s+(y-mean)**2,0)/ys.length);
      assert(miss<.035&&deviation<bounce,JSON.stringify({name,miss,deviation}));
    }finally{
      w.keys.clear();await hero.hold(null);
      for(let i=0;i<150;i++)w.update(1/60);
    }
  });
}

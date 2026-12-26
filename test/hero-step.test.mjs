// Up a block no higher than his chest: one foot after the other, whatever its height and however he comes; and paying with his own hands.
import test from 'node:test';
import assert from 'node:assert/strict';
import {climbLab} from './support/climb-lab.mjs';
import {emit} from '../src/game/bus.js';

const lab=await climbLab(),{w,hero}=lab;
test('up a low block: hands and feet hold where the stone is, nothing jolts, and he stands on it',()=>{
  for(const how of ['stand','walk'])for(const h of [.46,.55,.68,.78,.84,.9,1.03])for(const clock of [()=>1/60,()=>1/30]){
    lab.wall(h,3);const r=lab.go({how,clock}),name=`${how} ${h} m`,fine=clock()===1/60;
    assert.equal(r.kind,'up',name);assert(r.time<2.0,`${name}: ${r.time} s`);assert(Math.abs(r.end.y-h)<.01&&r.end.z>3.1&&r.free,`${name}: stands at ${JSON.stringify(r.end)}`);
    if(h>.8)assert(r.hands<.07,`${name}: a hand is ${(100*r.hands).toFixed(0)} cm off the edge`);
    assert(r.feet<.07,`${name}: a foot is ${(100*r.feet).toFixed(0)} cm off its hold`);
    if(fine)assert(r.jolt.hip<95&&r.jolt.head<130&&r.jolt.eye<150,`${name}: ${JSON.stringify(r.jolt)}`);
  }
});
test('what he buys he pays for with his own hands, once at one stall, and not with something in them',()=>{
  lab.build([]);lab.place(0,0);for(let i=0;i<60;i++)w.update(1/60);const played=[],play=hero.play;hero.play=n=>{played.push(n);return play.call(hero,n)};
  try{
    emit('life:bought',{id:'figs',n:1});emit('life:bought',{id:'figs',n:1});assert.deepEqual(played,['pay']);
    // Four seconds until the second round of the hero: since then he also takes what he has bought and puts it into his bag.
    for(let i=0;i<60*9;i++)w.update(1/60);assert(played.includes('receive'));assert(!hero.gesture||hero.gesture.idle);
    played.length=0;const held=hero.held;hero.held={mesh:{removeFromParent(){}}};emit('life:sold',{});hero.held=held;assert.deepEqual(played,[]);
  }finally{hero.play=play}
});

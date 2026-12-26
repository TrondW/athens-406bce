// The clothes are laid on him last. An arm that is bent after that comes out of its sleeve: his left one did, round the bag and with the staff.
import {test} from 'node:test';import assert from 'node:assert/strict';import {T,dressed} from './support/hero-rig.mjs';
const {body,motion}=await dressed(),{pose,root}=body,N=['Pelvis','Neck',...['L','R'].flatMap(s=>['UpperArm','Forearm','Hand','Thigh','Calf','Foot'].map(b=>s+'_'+b))],P=n=>new T.Vector3().copy(pose.P(n));
test('no joint of his moves any more once the clothes are laid on him, whatever he wears and carries',async()=>{
  for(const [name,wear,load] of [['the bag',{}],['the staff',{hand:'s-staff'}],['mantle and staff',{tunic:'t-cream',mantle:'m-madder',hand:'s-staff'}],['wood',{},'wood'],['a pot',{},'pot'],['oil',{},'oil'],['a jar',{},'hydria']]){
    await body.dress({feet:'f-laced',hand:null,mantle:null,tunic:'t-sack',belt:'b-cord',...wear});const cloth=body.part('cloth'),lay=cloth.follow;let laid=null,z=0;cloth.follow=function(...a){lay.apply(this,a);laid=N.map(P)};
    const thing=new T.Mesh();thing.name='hero-held';thing.userData.load=load;if(load)root.add(thing);
    try{for(const speed of [0,1.3,4.6]){
      motion.place(0,0,0,0,()=>0);body.reset();z=0;
      for(let i=0;i<150;i++){
        z+=speed*Math.min(1,i/20)/60;motion.update(1/60,{x:0,y:0,z,vx:0,vz:speed*Math.min(1,i/20),vy:0,grounded:true,ground:()=>0,look:[0,0],grade:0,held:load});if(load){pose.grip('L',.8);pose.grip('R',.8);pose.hold('R',thing.position)}
        body.follow(1/60,motion);motion.hands(1/60);N.forEach((n,k)=>{const d=laid[k].distanceTo(pose.P(n));assert(d<.001,`${name} at ${speed} m/s: ${n} moves by ${(1000*d).toFixed(0)} mm after the cloth`)});
      }
    }}finally{cloth.follow=lay;thing.removeFromParent()}
  }
});

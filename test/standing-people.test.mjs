// People who stand about: no arm comes through a gown, and both soles lie on the street, however it slopes.
import test from 'node:test';import assert from 'node:assert/strict';
import {sunk} from './support/sunk.mjs';
import {sexOf,person,reader} from './support/folk-rig.mjs';
import {stepFeet} from '../src/living/folk-feet.js';
import {ways} from '../src/living/folk-life.js';

test('in no way a woman stands does an arm pass through her gown',async()=>{
  for(const gown of ['peplos','chiton'])for(const act of new Set(['idle','talk','listen',...ways.women,...ways.laden])){
    const n=await sunk(gown,act);assert.ok(n<150,`${gown}, ${act}: ${n} points of the cloth lie in an arm`);
  }
});

/** Four points of a sole, heel and ball, over the ground. */
const soles=(S,p,r,ground)=>[0,1].flatMap(i=>{
  const s=i?'R':'L',tall=p.look.tall,wide=tall*p.look.broad,sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),a=r.rest(s+'_Foot'),b=r.rest(s+'_Toe0'),n=Math.sin(S.feet.toe[i]),c=Math.cos(S.feet.toe[i]),long=Math.hypot(b[0]-a[0],b[2]-a[2]);
  return [[-.055,-.03],[-.055,.03],[long,-.04],[long,.04]].map(([l,x])=>{const q=r.joint(s+'_Foot',[a[0]+n*l+c*x,0,a[2]+c*l-n*x]);return p.y+q[1]*tall-ground(p.x+(q[0]*cs+q[2]*sn)*wide,p.z+(q[2]*cs-q[0]*sn)*wide)});
});
test('on a street as steep as they come both feet of everybody who stands lie on the ground',async()=>{
  for(const sex of ['women','men']){
    const S=await sexOf(sex),stand=(act,k,grade)=>{
      // As in the city: bodies are carried up to 14 mm over the slope, the soles find the street itself.
      const street=(x,z)=>-grade*z,ground=Object.assign((x,z)=>street(x,z)+Math.min(.014,grade*.07),{sole:street}),p=person({sex,shod:false},{act,was:act,walk:0,yaw:k*Math.PI/4,id:7+k}),r=reader(S);
      p.y=ground(0,0);for(let i=0;i<90;i++){p.time+=1/60;stepFeet(p,1/60,S,ground);r.solve(p)}return soles(S,p,r,street);
    };
    for(const act of new Set(['idle','talk','listen',...ways.robe,...ways.tunic,...ways.women]))for(let k=0;k<8;k++){
      const flat=stand(act,k,0);
      for(const grade of [.12,.24])stand(act,k,grade).forEach((h,i)=>assert.ok(Math.abs(h-flat[i])<.012,`${sex} ${act}, turned ${k*45}, slope ${grade}: a sole is ${(100*(h-flat[i])).toFixed(1)} cm off the street`));
    }
  }
});

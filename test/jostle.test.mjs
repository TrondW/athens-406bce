// The visitor brushes past people, walks into them and runs into them
// (src/living/jostle.js): they give way by half a step, nobody lands in a wall,
// over an edge or in the picture of a talk, and he is never stuck on anybody.
import test from 'node:test';import assert from 'node:assert/strict';
import {setFlagsFromString} from 'node:v8';
import {sexOf,reader,person as body} from './support/folk-rig.mjs';
import {createTownLife,streetNet} from '../src/living/folk-life.js';
import {untouched,gradeOf} from '../src/living/jostle.js';
import {footfalls} from '../src/living/folk-feet.js';

const men=await sexOf('men'),women=await sexOf('women');
const folk={kin:{index:{},people:[]},report:{man_a:{skin:[.6,.3,.2]},woman_a:{skin:[.5,.25,.12]}},sexes:{men,women},part:n=>({n}),thing:n=>({n})};
const net=streetNet([{id:'far',width:3,weight:0,pts:[[900,900],[960,900]]}]);
const inside=(w,x,z,r)=>{const px=Math.max(w[0],Math.min(w[2],x)),pz=Math.max(w[1],Math.min(w[3],z)),dx=x-px,dz=z-pz,d=Math.hypot(dx,dz);return d<r?[d,dx,dz,px,pz]:null};
/** Walls as boxes [x0,z0,x1,z1]; the people as posts; a visitor who walks as the hero does. */
function scene({walls=[],posts,ground=()=>0,seed=406,bump}){
  const solid={people:()=>[],resolveCapsule(x,z,y,r){let hitCount=0,hitTag='';
    for(let n=0;n<4;n++){let any=false;
      for(const w of walls){const q=inside(w,x,z,r);if(!q)continue;any=true;hitCount++;hitTag='wall';const [d,dx,dz]=q;if(d>1e-6){x+=dx/d*(r-d+1e-4);z+=dz/d*(r-d+1e-4)}else{const e=[x-w[0],w[2]-x,z-w[1],w[3]-z],k=e.indexOf(Math.min(...e));if(k===0)x=w[0]-r;else if(k===1)x=w[2]+r;else if(k===2)z=w[1]-r;else z=w[3]+r}}
      for(const c of this.people())if(c.kind==='cyl'){const dx=x-c.cx,dz=z-c.cz,d=Math.hypot(dx,dz)||1e-6,m=r+c.radius;if(d<m){any=true;hitCount++;hitTag=c.tag;x+=dx/d*(m-d+1e-4);z+=dz/d*(m-d+1e-4)}}
      if(!any)break}
    return {x,z,hitCount,hitTag}}};
  const eye={x:0,y:1.62,z:-60,r:.36,wish:null},told=[];
  const life=createTownLife(folk,{net,posts,seed,collision:solid,ground,hour:()=>11,player:()=>eye,camera:()=>({x:0,z:1}),bump:e=>{told.push({...e,p:e.p});bump?.(e)}});
  solid.people=()=>life.colliders();
  for(let i=0;i<20;i++)life.update(1/60);
  /** Go towards the goal at a speed until there. Returns the seconds it took, or Infinity. */
  function go(gx,gz,speed,{most=12,each,shoulder=.36}={}){
    let t=0;eye.r=shoulder;let v=speed;
    while(t<most){
      const dx=gx-eye.x,dz=gz-eye.z,d=Math.hypot(dx,dz);if(d<.12)return t;
      const ux=dx/d,uz=dz/d;eye.wish=[ux,uz];v=Math.min(speed,v+4*(1/60));
      const q=solid.resolveCapsule(eye.x+ux*v/60,eye.z+uz*v/60,0,shoulder),got=Math.hypot(q.x-eye.x,q.z-eye.z)*60;v=Math.max(.5,Math.min(v,got+.3));
      eye.x=q.x;eye.z=q.z;life.update(1/60);t+=1/60;each?.(t);
    }
    return Infinity;
  }
  const at=(x,z)=>{eye.x=x;eye.z=z;eye.wish=null;for(let i=0;i<30;i++)life.update(1/60);told.length=0};
  return {life,eye,go,at,told,solid,rest(s,each){eye.wish=null;for(let i=0;i<s*60;i++){life.update(1/60);each?.(i/60)}}};
}
const stander=(x,z,yaw,more={})=>({x,z,when:'rest',sure:true,people:[{x,z,yaw,act:'idle',who:{sex:'men',dress:'tunic',seed:5},...more}]});

test('how hard he meets somebody follows from his speed and from how squarely he comes',()=>{
  assert.equal(gradeOf(4.4,4.6),'run');assert.equal(gradeOf(2.2,2.4),'walk');assert.equal(gradeOf(.5,2.4),'brush');assert.equal(gradeOf(.1,.2),null);assert.equal(gradeOf(-1.5,2.4),null,'who goes away from him is not struck');
});
for(const [name,speed,side,force,least,most,tilt] of [['a brush',2.4,.50,'brush',.04,.22,.01],['a walk straight into him',2.4,.06,'walk',.25,.52,.05],['a run into him',4.6,.1,'run',.34,.72,.10]])test(name+' moves him by half a step at most, and he stands again',()=>{
  const s=scene({posts:[stander(0,0,Math.PI)]}),p=s.life.people[0];assert.ok(p,'somebody stands there');
  s.at(side,-5);const x=p.x,z=p.z;let lean=0,quick=0,last=[p.x,p.z],gone=0;
  const see=()=>{lean=Math.max(lean,Math.hypot(p.struck.jr,p.struck.jp));quick=Math.max(quick,Math.hypot(p.x-last[0],p.z-last[1])*60);last=[p.x,p.z];gone=Math.max(gone,Math.hypot(p.x-x,p.z-z))};
  const t=s.go(side,4,speed,{each:see,shoulder:name==='a brush'?.30:.36});
  assert.ok(t<5,'he got past in '+t);assert.equal(s.told[0]?.force,force);
  assert.ok(gone>least&&gone<most,name+' moved him by '+gone.toFixed(2));assert.ok(lean>tilt&&lean<.36,'tilt '+lean.toFixed(3));assert.ok(quick<2.4,'half a step, not a throw: '+quick.toFixed(2)+' m/s');
  assert.equal(p.watching==='visitor'||s.told.length>0,true);
  s.eye.x=0;s.eye.z=14;s.rest(9);
  assert.ok(Math.hypot(p.struck.jr,p.struck.jp,p.struck.jy)<.004,'he stands upright again');assert.ok(Math.hypot(p.x-x,p.z-z)<.06,'and on his old place: '+Math.hypot(p.x-x,p.z-z).toFixed(2));
});
test('a place that was looked at beforehand is no reason to stand like a post: he gives way there too',()=>{
  const s=scene({posts:[stander(0,0,Math.PI,{trusted:true})]}),p=s.life.people[0];s.at(.06,-5);const x=p.x,z=p.z;let gone=0;
  s.go(.06,4,2.4,{each:()=>{gone=Math.max(gone,Math.hypot(p.x-x,p.z-z))}});assert.ok(gone>.25,'moved by '+gone.toFixed(2));s.eye.x=0;s.eye.z=14;s.rest(9);assert.ok(Math.hypot(p.x-x,p.z-z)<.06,'back in his place');
  // Up on a step he keeps his place all the same.
  const u=scene({posts:[stander(0,0,Math.PI,{trusted:true,y:.4})]}),q=u.life.people[0];if(q){u.at(.06,-5);const a=q.x,b=q.z;u.go(.06,4,2.4);assert.ok(Math.hypot(q.x-a,q.z-b)<.02)}
});
test('nobody is pushed into a wall, over an edge or into the water',()=>{
  const wall=[-1.1,-3,-.74,3];
  for(const side of [.02,.12,.3])for(const speed of [1.5,2.4,4.6,6.5]){
    const s=scene({walls:[wall],posts:[stander(-.28,0,Math.PI/2)]}),p=s.life.people[0];assert.ok(p);s.at(-.28+side,-4);
    s.go(-.1,4,speed,{each:()=>assert.ok(!inside(wall,p.x,p.z,.235),`in the wall at ${p.x.toFixed(2)}`)});
  }
  // A quay: the ground ends half a metre to his left, and on the other side.
  const quay=(x)=>Math.abs(x)>.45?-1.6:0;
  for(const side of [-.12,.12])for(const speed of [2.4,6.5]){
    const s=scene({ground:quay,posts:[stander(0,0,Math.PI)]}),p=s.life.people[0];assert.ok(p);s.at(side,-4);
    s.go(side,4,speed,{each:()=>assert.ok(Math.abs(p.x)<=.46&&Math.abs(p.y)<.05,'over the edge')});
  }
});
test('in a lane and in a doorway he always gets past',()=>{
  let tried=0;for(const half of [.42,.55,.7,.9])for(const long of [.15,3])for(const speed of [1.5,2.4,4.6])for(const act of ['idle','talk','sweep','sit','pound']){
    // Nobody has a place in a lane. But somebody may have come to a halt there.
    const walls=[],s=scene({walls,posts:[stander(0,0,Math.PI,{act,sit:act==='sit'})]});assert.ok(s.life.people.length);walls.push([-half-1,-long,-half,long],[half,-long,half+1,long]);tried++;
    s.at(0,-4);const t=s.go(0,4,speed,{shoulder:.29,each:()=>{for(const p of s.life.people)for(const w of walls)assert.ok(!inside(w,p.x,p.z,.235),'in the wall')}});assert.ok(t<8/speed+2.6,`${act} in ${2*half} m at ${speed}: ${t.toFixed(1)} s`);
  }
  assert.ok(tried>=100,tried+' tried');
});
test('whoever sits or works leans away and keeps his place; whoever is spoken to does too',()=>{
  for(const act of ['sit','pound','heed']){
    const s=scene({posts:[stander(0,0,Math.PI,{act:act==='heed'?'idle':act,sit:act==='sit'})]}),p=s.life.people[0];s.at(.1,-4);const x=p.x,z=p.z;let lean=0;
    s.go(.1,3,2.4,{each:()=>{if(act==='heed')p.heed=3;lean=Math.max(lean,Math.hypot(p.struck.jr,p.struck.jp));if(act!=='heed')assert.ok(Math.hypot(p.x-x,p.z-z)<.01,act+' left his place')}});
    assert.ok(lean>.04,act+' does not feel it: '+lean);
  }
});
test('whoever has just spoken gives way when he is walked into again, and remembers where he stood',()=>{
  const s=scene({posts:[stander(0,0,Math.PI)]}),p=s.life.people[0],x=p.x,z=p.z;s.at(.06,-5);let gone=0;const each=()=>{gone=Math.max(gone,Math.hypot(p.x-x,p.z-z));if(s.told.length)p.heed=4};
  s.go(.06,4,2.4,{each});assert.ok(gone>.25);p.heed=5;gone=0;const a=p.x,b=p.z;s.rest(1.5);s.go(p.x+.02,-4,2.4,{each:()=>{gone=Math.max(gone,Math.hypot(p.x-a,p.z-b))}});assert.ok(gone>.15,'stood like a post: '+gone.toFixed(2));
  s.eye.x=0;s.eye.z=-14;s.rest(12);assert.ok(Math.hypot(p.x-x,p.z-z)<.06,'never went back: '+Math.hypot(p.x-x,p.z-z).toFixed(2));
});
test('a shove along a row nudges the next one and no farther than that',()=>{
  const s=scene({posts:[stander(0,0,Math.PI),stander(.02,1.1,Math.PI,{who:{sex:'men',dress:'tunic',seed:9}})]}),[a,b]=s.life.people;assert.ok(b);b.z=.46;
  s.at(.05,-4);const from=[b.x,b.z];s.go(.05,3.5,2.4);assert.ok(Math.hypot(b.x-from[0],b.z-from[1])<.7);s.eye.x=9;s.rest(8);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.2,'they do not stand in each other');
});
test('the engine finds what it wants to know of somebody without a search',()=>{
  // A literal of 128 names and more is kept as a dictionary: then everybody costs half as much again, every frame, struck or not.
  setFlagsFromString('--allow-natives-syntax');const quick=new Function('p','return %HasFastProperties(p)');
  const s=scene({posts:[stander(0,0,Math.PI)]}),p=s.life.people[0];s.at(.06,-4);s.go(.06,4,4.6);s.rest(9);assert.ok(quick(p),Object.keys(p).length+' names');
});
test('the trunk goes the way he is pushed, the head comes after and the hand comes up',()=>{
  const r=reader(men),base=body({},{act:'idle',was:'idle',struck:untouched()});r.solve(base);const head=r.joint('Head'),hand=r.joint('L_Hand');
  const at=({act='idle',was=act,...more})=>{r.solve({...base,act,was,struck:{...untouched(),...more}});return r.joint('Head')};
  assert.ok(at({jr:.2})[0]>head[0]+.05,'to his left');assert.ok(at({jr:-.2})[0]<head[0]-.05,'to his right');assert.ok(at({jp:.2})[2]>head[2]+.05,'forward');
  at({ward:1,wardSide:0});const up=r.joint('L_Hand');assert.ok(up[1]>hand[1]+.3&&up[2]>.2&&up[0]>.05,'the hand before the chest');
  at({act:'carry',was:'carry',ward:1,wardSide:1});const load=r.joint('R_Hand');at({act:'carry',was:'carry'});assert.ok(Math.hypot(...load.map((v,i)=>v-r.joint('R_Hand')[i]))<.001,'the hand on the load stays there');
});

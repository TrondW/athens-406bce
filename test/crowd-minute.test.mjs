// A minute of the town at the places where its people differ most, each of the nearest drawn as folk.js does it:
// nothing throws and nobody loses his body, also when the hour jumps. (The Assembly once stopped the whole crowd:
// throng.js gives its sitters two heights for feet and no walk, and the solver asked for the walk.)
import test from 'node:test';import assert from 'node:assert/strict';
import {sexOf} from './support/folk-rig.mjs';
import {createTownLife,streetNet} from '../src/living/folk-life.js';
import {crossings} from '../src/living/folk-city.js';
import {archerPosts,tombPosts,harbourPosts,porterPosts,portStreets} from '../src/living/folk-stages.js';
import {squarePeople,rampPeople} from '../src/living/square-life.js';
import {assemblyCrowd,assemblyPosts} from '../src/living/assembly.js';
import {GARMENTS} from '../src/living/folk.js';
import {makeLook} from '../src/living/folk-wardrobe.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {cityPlan} from '../src/city/city-plan.js';
import {seatPosts} from '../src/living/folk-city.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {civicSeats} from '../src/city/civic-fixtures.js';

const men=await sexOf('men'),women=await sexOf('women');
const folk={kin:{index:{},people:[]},report:{man_a:{skin:[.6,.3,.2]},woman_a:{skin:[.5,.25,.12]}},sexes:{men,women},part:n=>({n}),thing:n=>({n})};
const net=streetNet([...ANCIENT_ROADS.map(r=>({...r,weight:1})),...cityPlan().streets.map(s=>({...s,weight:s.level===0?1:.8})),...crossings(),...portStreets()]);
const posts=()=>[...squarePeople(),...rampPeople(),...assemblyPosts(),...archerPosts(),...tombPosts(),...harbourPosts(),...porterPosts()].map(g=>({...g,sure:true}));
const lane=net.streets.filter(s=>s.width<3.6&&s.total>60).sort((a,b)=>Math.hypot(a.pts[0][0]+300,a.pts[0][1]+500)-Math.hypot(b.pts[0][0]+300,b.pts[0][1]+500))[0],port=harbourPosts()[0];
const hill=assemblyCrowd({ground:()=>0,hit:()=>({hitCount:0})}).map((p,i)=>({...p,look:makeLook(folk,p.who),was:p.pool?.[0]??p.act,time:i%7*.6,wasTime:.3,mix:i%3*.4,walk:0,phase:0,pitch:0,lean:0,twist:.1,gaze:.1,
  ...(p.feet?{planted:true,feet:p.feet.map(h=>({ox:0,oy:h,oz:0,lift:0}))}:{})}));

for(const [name,x,z,hours,more] of [['the Pnyx',-634.6,1.5,[9.6,17],hill],['the Agora',-355,-470,[10,20.5]],['a lane',...lane.pts[1],[10,6.2]],['the harbour',port.x,port.z,[9,13]]])
  test('a minute at '+name+', with a jump of the clock, throws nothing and leaves everybody a body',()=>{
    const eye={x,y:1.65,z},out=new Float32Array(Math.max(men.body.columns,women.body.columns)*12);let hour=hours[0],most=0,solved=0,odd=0;
    const life=createTownLife(folk,{net,posts:posts(),collision:{resolveCapsule:(x,z)=>({x,z,hitCount:0})},ground:()=>0,hour:()=>hour,player:()=>eye,camera:()=>({x:0,z:1})});
    for(let i=0;i<1800;i++){
      if(i===1100)hour=hours[1];eye.x+=.02*Math.sin(i*.01);eye.z+=.02*Math.cos(i*.013);life.update(1/30);if(i%6)continue;
      const all=[...life.everyone(eye),...(more??[])].filter(p=>p.shown!==false).map(p=>[Math.hypot(p.x-eye.x,p.z-eye.z),p]).filter(q=>q[0]<30).sort((a,b)=>a[0]-b[0]).slice(0,48);most=Math.max(most,all.length);
      for(const [,p] of all){const S=folk.sexes[p.look.sex];S.body.solve(p,out,0,1);solved++;for(let k=0;k<12*22;k++)if(out[k]!==out[k]||Math.abs(out[k])>4){odd++;break}}
    }
    assert.ok(most>=3&&solved>300,`${most} people at once, ${solved} poses`);assert.equal(odd,0,`${odd} of ${solved} poses are broken`);
  });

// A bench of the square is set into the base of Zeus the Liberator (civic-fixtures.js), and its two sitters once sat inside the marble.
test('nobody stands, sits or stops closer than 45 cm to a statue base, a stele, an altar or a basin',()=>{
  const world=new AthensCollisionWorld();world.populateMonumentsAndProps();world.populateStreetObstacles({});
  assert.ok(world.stoneNear(-384,-484,.45)?.d<-1,'the base of Zeus is no stone');assert.equal(world.stoneNear(-384,-479,.45),null);
  // The seats, as crowds.js puts two people on every bench.
  const seats=civicSeats.flatMap(({x,z,ry})=>[-.68,.64].map(o=>({x:x+Math.cos(ry)*o+Math.sin(ry)*.34,z:z-Math.sin(ry)*o+Math.cos(ry)*.34,y:.02,yaw:ry,seatGroup:'agora',archIdx:10})));
  const all=[...posts(),...seatPosts(seats)].map(g=>({...g,sure:true})),eye={x:0,y:1.65,z:0};let near=0,people=0,wrong=[];
  const life=createTownLife(folk,{net,posts:all,collision:{resolveCapsule:(x,z)=>({x,z,hitCount:0}),stoneNear:(x,z,r)=>world.stoneNear(x,z,r)},ground:()=>0,hour:()=>10,player:()=>eye,camera:()=>({x:0,z:1})});
  for(const g of all){
    if(!g.people.some(m=>world.stoneNear(m.x,m.z,3)))continue;near++;eye.x=g.x+3;eye.z=g.z;life.update(1/30);life.update(1/30);
    for(const p of g.live??[]){people++;for(const s of [p,...(p.round?.stops??[])]){const q=world.stoneNear(s.x,s.z,.449);if(q)wrong.push([q.tag,q.d.toFixed(2),s.x.toFixed(1),s.z.toFixed(1)].join(' '))}}
  }
  assert.ok(near>=8&&people>=8,`${near} posts with ${people} people near a stone`);assert.deepEqual(wrong,[]);
  assert.ok(!life.everyone({x:-384,y:0,z:-484}).some(p=>Math.hypot(p.x+384,p.z+484)<1.6),'somebody sits in the base of Zeus');
});

test('on the Peiraic road people hear a gallop and stand at the verge before it comes',()=>{
  const road=ANCIENT_ROADS.find(r=>r.id==='peiraic_road').pts.filter(([x])=>x<=-1100&&x>=-1820),eye={x:road[0][0],y:1.65,z:road[0][1]};
  const life=createTownLife(folk,{net,posts:[],collision:{resolveCapsule:(x,z)=>({x,z,hitCount:0})},ground:()=>0,hour:()=>16.4,player:()=>eye,camera:()=>({x:-1,z:1})});
  const passed=[];let i=1;for(let k=0;k<30;k++)life.update(1/30);
  for(let t=0;t<100&&i<road.length;t+=1/30){
    let dx=road[i][0]-eye.x,dz=road[i][1]-eye.z,d=Math.hypot(dx,dz);if(d<3){i++;continue}dx/=d;dz/=d;eye.x+=dx*11.5/30;eye.z+=dz*11.5/30;
    eye.horse={x:eye.x,y:0,z:eye.z,fx:dx,fz:dz,far:46,wide:3};life.update(1/30);
    for(const p of life.people){const X=p.x-eye.x,Z=p.z-eye.z,on=X*dx+Z*dz;if(p.walker&&!p.met&&Math.abs(on)<.6&&t>4){p.met=true;passed.push(Math.abs(X*dz-Z*dx))}}
  }
  const near=passed.filter(r=>r<9),tight=near.filter(r=>r<1.25);
  if(process.env.SHOW)console.log(near.map(r=>r.toFixed(1)).join(' '));
  assert.ok(near.length>=6,near.length+' people met');assert.ok(tight.length<=near.length*.08,tight.map(r=>r.toFixed(2)).join(' ')+' of '+near.length);
});
test('whoever is given a garment that nobody has cut still gets dressed',()=>{
  const said=console.warn,heard=[];console.warn=t=>heard.push(t);
  try{for(const [sex,dress,age] of [['men','toga'],['men','chlamys'],['women','stola'],['men','robe','child']])for(const garment of [undefined,dress]){
    const l=makeLook(folk,{seed:5,sex,dress,garment,age});assert.ok(GARMENTS[l.garment]===sex,l.garment)}}
  finally{console.warn=said}
  assert.equal(new Set(heard).size,heard.length,'each is told once');assert.ok(heard.length);
});

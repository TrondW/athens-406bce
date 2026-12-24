// The townspeople walk like people: no jumps, no sideways slides, no walls or
// neighbours walked through, and the same pace underfoot as over the ground.
import test from 'node:test';import assert from 'node:assert/strict';
import {createTownLife,streetNet,bustle} from '../src/living/folk-life.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {Cast} from '../src/living/cast.js';

const clip=(seconds,loop=false)=>({seconds,loop,frames:30,row:0}),clips={walk:clip(1.2,true),carry:clip(1.2,true),balance:clip(8,true),shoulder:clip(1.2,true),shoulderPole:clip(1.2,true)};
for(const k of ['idle','talk','listen','lean','squat','sit','standStaff','restLoad','restPole'])clips[k]=clip(12);clips.walkStaff=clip(1.2,true);
const folk={kin:{index:{},people:[]},report:{man_a:{skin:[.6,.3,.2]},woman_a:{skin:[.5,.25,.12]}},sexes:{men:{clips,speed:1.01},women:{clips,speed:1.21}},part:n=>({n}),thing:n=>({n})};

function town({posts=[],eye={x:0,y:1.65,z:0},hour=9,collision=new AthensCollisionWorld()}={}){
  const net=streetNet([{id:'a',width:5,pts:[[-90,0],[0,0],[60,40]]},{id:'b',width:3.4,pts:[[0,0],[0,80]]},{id:'c',width:4,pts:[[60,40],[0,80]]}]);
  const life=createTownLife(folk,{net,posts,collision,ground:()=>0,hour:()=>hour,player:()=>eye,camera:()=>({x:0,z:-1})});
  return {life,eye,net};
}

test('walkers keep their feet on their own path',()=>{
  const collision=new AthensCollisionWorld();
  collision.addOBB({cx:-30,cz:.9,halfW:1,halfD:.7,minY:0,maxY:2});
  const {life}=town({collision});life.update(1/60);
  assert.ok(life.walkers.size>8,'the street has people');
  let steps=0,close=0;
  for(let i=0;i<3600;i++){
    const before=new Map(life.people.map(p=>[p,[p.x,p.z,p.yaw]]));life.update(1/60);
    for(const p of life.walkers){
      const b=before.get(p);if(!b)continue;
      const dx=p.x-b[0],dz=p.z-b[1],n=Math.hypot(dx,dz);
      assert.ok(n<.075,'no jump: '+n);
      if(n>.008){steps++;assert.ok((dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/n>.75,'walks the way the body faces')}
      assert.ok(Math.abs(Math.atan2(Math.sin(p.yaw-b[2]),Math.cos(p.yaw-b[2])))<.045,'turns at a human rate');
      if(i%20===0){
        assert.equal(collision.resolveCapsule(p.x,p.z,0,.12,1.6).hitCount,0,'stays out of walls');
        for(const o of life.walkers)if(o!==p&&Math.hypot(o.x-p.x,o.z-p.z)<.27)close++;
      }
    }
  }
  assert.ok(steps>10000);assert.ok(close<steps*.0002,'people pass each other, '+close);
});

test('the named people of the story, whose ids are words, keep their clock and are drawn',()=>{
  const {life}=town({eye:{x:-20,y:1.65,z:0}}),cast=new Cast({town:()=>({folk,life}),player:()=>({x:-20,y:1.65,z:0})});cast._face=()=>null;life.update(1/60);
  cast.place('stranger',{x:4,z:9,clip:'idle',who:{seed:5,sex:'men',age:'adult'}});cast.update(1/60);const p=cast.people.get('stranger').p,from=p.time;assert.ok(life.people.includes(p));
  for(let i=0;i<120;i++){cast.update(1/60);life.update(1/60)}
  for(const [k,v] of Object.entries(p))if(typeof v==='number')assert.ok(Number.isFinite(v),k);assert.ok(p.time-from>1.2,`${p.time-from}`);
});

test('posts refuse blocked ground, and night empties the streets',()=>{
  const collision=new AthensCollisionWorld();collision.addCylinder({cx:5,cz:5,radius:1,minY:0,maxY:2});
  const one=(x,z)=>({x,z,when:'rest',people:[{x,z,yaw:0,act:'idle',who:{}}]});
  const {life}=town({collision,hour:17,posts:[one(5,5),one(9,9)]});life.update(1/60);
  assert.deepEqual(life.people.filter(p=>p.post).map(p=>p.x),[9]);
  const night=town({hour:2});night.life.update(1/60);
  assert.ok(night.life.walkers.size<3);
  for(const f of Object.values(bustle))for(let h=0;h<24;h+=.25)assert.ok(f(h)>=0&&f(h)<=1);
});

// ---- nobody is walled in ----
const ways=[0,1,2,3,4,5,6,7].map(i=>i*Math.PI/4);
function push(life,eye,world,a,seconds){
  const x=eye.x,z=eye.z;eye.wish=[Math.sin(a),Math.cos(a)];let t=0;
  for(;t<seconds&&Math.hypot(eye.x-x,eye.z-z)<1.6;t+=1/60){const q=world.resolveCapsule(eye.x+eye.wish[0]*1.4/60,eye.z+eye.wish[1]*1.4/60,0,.42,1.6);eye.x=q.x;eye.z=q.z;life.update(1/60)}
  return t;
}
test('nobody can be walled in by townsfolk at the stops of the story',async()=>{
  const {quests,cast,spots}=await import('../src/game/story-acts.js');
  const stops=[...quests.flatMap(q=>q.steps).map(s=>s.at),...cast.map(c=>c.at),...Object.values(spots)].filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]));
  assert.ok(stops.length>40);
  // The worst case at each of them: a closed ring that stands, leans, works or sits.
  const kinds=[{act:'idle'},{act:'lean'},{act:'squat'},{act:'sit',sit:true},{act:'talk'}];let slow=0;
  for(const [n,[x,z]] of stops.entries()){
    const world=new AthensCollisionWorld(),eye={x,y:1.65,z},people=ways.map((a,i)=>({x:x+Math.sin(a)*.86,z:z+Math.cos(a)*.86,yaw:a+Math.PI,trusted:true,who:{},...kinds[(n+i)%5]}));
    const net=streetNet([{id:'far',width:4,pts:[[x+3000,z],[x+3020,z]]}]);
    const life=createTownLife(folk,{net,posts:[{x,z,when:'watch',talk:true,people}],collision:world,ground:()=>0,hour:()=>10,player:()=>eye,camera:()=>({x:0,z:-1})});
    world.addDynamicProvider(life.colliders);life.update(1/60);assert.ok(life.people.length>=7,'a ring of '+life.people.length);
    for(let i=0;i<30;i++)life.update(1/60);
    const t=push(life,eye,world,ways[n%8]+.2,6);slow=Math.max(slow,t);assert.ok(t<4,`free in ${t.toFixed(1)} s at ${x},${z}`);
  }
});
test('somebody in the way takes half a step, and not into a wall',()=>{
  const world=new AthensCollisionWorld(),eye={x:0,y:1.65,z:.33};world.addOBB({cx:-1.0,cz:2,halfW:.4,halfD:4,minY:0,maxY:3});
  const {life}=town({collision:world,eye,posts:[{x:0,z:1,when:'watch',people:[{x:0,z:1,yaw:Math.PI,act:'idle',who:{},room:.3}]}]});
  world.addDynamicProvider(life.colliders);life.update(1/60);const p=life.people.find(p=>p.post);assert.ok(p);const x=p.x;let last=x,z0=p.z;
  eye.wish=[0,1];for(let i=0;i<240;i++){life.update(1/60);assert.ok(Math.hypot(p.x-last,p.z-z0)<.03,'no jump');last=p.x;z0=p.z}
  assert.ok(Math.abs(p.x-x)>.25&&Math.abs(p.x-x)<.6,'moved '+(p.x-x));assert.equal(world.resolveCapsule(p.x,p.z,0,.2,1.6).hitTag==='person'||p.x>-.4,true);
  assert.equal(p.watching,'visitor');
});
test('nobody is put in a narrow lane or a doorway',()=>{
  const world=new AthensCollisionWorld();
  // A lane 1.1 m wide, a doorway of .9 m, and an open wall.
  for(const x of [-.85,.85])world.addOBB({cx:20+x,cz:0,halfW:.3,halfD:5,minY:0,maxY:3});
  for(const s of [-1,1])world.addOBB({cx:-20+s*2.45,cz:0,halfW:2,halfD:.2,minY:0,maxY:3});
  const one=(x,z)=>({x,z,when:'watch2',people:[{x,z,yaw:0,act:'idle',who:{},room:.2}]});
  const {life}=town({collision:world,hour:17,posts:[one(20,0),one(-20,.5),one(-20,3),one(-23,.7)].map(p=>({...p,when:'rest'}))});
  for(const g of life.posts)g.dice=0;life.update(1/60);
  assert.deepEqual(life.people.filter(p=>p.post).map(p=>[p.x,p.z]),[[-20,3],[-23,.7]]);
});
test('most who stood alone in a square have company, and all of them have room',async()=>{
  const {standingPosts}=await import('../src/living/folk-city.js');
  const posts=standingPosts(Array.from({length:200},(_,i)=>({x:(i%20)*9+i*.013,z:Math.floor(i/20)*9,yaw:i,archIdx:i%4})));
  const pairs=posts.filter(g=>g.people.length===2),dogs=posts.filter(g=>g.dog);
  assert.ok(pairs.length>80&&pairs.length<150,pairs.length);assert.ok(dogs.length>8,dogs.length);
  assert.ok(pairs.some(g=>g.people[1].who.age==='child'));
  for(const {people:[a,b]} of pairs){assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.62);assert.ok(!b.trusted)}
});

test('while two people talk nobody walks between them and the lens, and nobody pops',()=>{
  // Two people talk in the middle of a busy street; the lens changes sides.
  const {life}=town({eye:{x:-20,y:1.65,z:0}});life.update(1/60);
  const inside=(a,b,p)=>{const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),t=((p.x-a.x)*dx+(p.z-a.z)*dz)/d;return t>0&&t<d&&Math.abs((p.x-a.x)*dz-(p.z-a.z)*dx)/d<.2+.5*t};
  let turned=0;const focus={x:-20,z:0};
  for(const eye of [{x:-20,z:-2.4},{x:-22.3,z:.6},{x:-18,z:1.4},{x:-20,z:-5.4}]){
    const out=life.shoot(eye,focus,{fov:34});
    for(let i=0;i<1500;i++){
      const was=new Map(life.people.map(p=>[p,p.shown]));life.update(1/60);
      for(const p of life.people){if(was.has(p))assert.equal(p.shown,was.get(p),'nobody vanishes or appears between two pictures');if(p.shown)assert.ok(!inside(eye,focus,p),`${p.x.toFixed(2)},${p.z.toFixed(2)}`)}
    }
    turned+=[...life.walkers].filter(p=>p.stuck).length;for(const p of out)p.shown=true;life.cut();
  }
  assert.ok(turned>0,'some turned back');const n=[...life.walkers].filter(p=>p.shown).length;assert.equal(n,life.walkers.size);
  // One or two people cross this spot in a minute and a half, sometimes nobody: wait up to seven minutes for the first.
  let through=0;for(let i=0;i<25000&&!through;i++){life.update(1/60);for(const p of life.walkers)if(inside({x:-20,z:-2.4},focus,p))through++}assert.ok(through>0,'afterwards the street is theirs again');
});

const turned=a=>Math.atan2(Math.sin(a),Math.cos(a));
test('many go in company: they keep together, abreast or one behind the other, and look at each other as they talk',()=>{
  const {life}=town({hour:10});life.update(1/60);let all=0,together=0,lost=0,talk=0,looks=0,said=0;
  for(let i=0;i<4800;i++){
    life.update(1/60);if(i%12)continue;
    for(const p of life.walkers){
      all++;const o=p.with??p.mates?.find(m=>m.with===p&&!m.gone);if(!o)continue;together++;
      const d=Math.hypot(o.x-p.x,o.z-p.z);assert.ok(d>.3,`${d.toFixed(2)} m between two who go together`);lost+=p.with&&d>2.6?1:0;
      if(/friend|child/.test(p.role??o.role)){talk++;looks+=Math.abs(turned(Math.atan2(o.x-p.x,o.z-p.z)-p.yaw-p.twist-p.gaze))<.8}
      said=Math.max(said,p.say??0);
    }
  }
  assert.ok(together>all*.3,`${together} of ${all} go with somebody`);assert.ok(lost<together*.02,`${lost} times somebody was lost`);
  assert.ok(looks>talk*.2&&looks<talk*.8,`they look at each other ${(100*looks/talk).toFixed(0)} % of the time`);assert.equal(said,1,'hands speak too');
});

test('in a group that talks they change one after the other, and heads begin to turn softly',()=>{
  const people=[0,1,2,3].map(k=>({x:-20+.8*Math.cos(k*1.57),z:6+.8*Math.sin(k*1.57),yaw:Math.atan2(-Math.cos(k*1.57),-Math.sin(k*1.57)),act:'idle'}));
  const {life}=town({posts:[{x:-20,z:6,when:'watch',talk:true,people}]});const was=new Map();let moments=0,twice=0,jerk=0,turns=0;
  for(let i=0;i<7200;i++){
    life.update(1/60);let n=0;
    for(const p of life.people)if(p.post){
      const g=p.gaze+p.twist,b=was.get(p),v=b?(g-b.g)*60:0;if(b){n+=p.act!==b.act;if(i>2){jerk=Math.max(jerk,Math.abs(v-b.v)*60);turns=Math.max(turns,Math.abs(v))}}was.set(p,{g,v,act:p.act});
    }
    moments+=n>0;twice+=n>1;
  }
  assert.ok(moments>20,`${moments} changes`);assert.ok(twice<moments*.08,`${twice} of ${moments} times two changed in the same picture`);
  assert.ok(turns>.8&&jerk<130,`a head starts with ${jerk.toFixed(0)} rad/s²`);
});

test('whoever comes towards the visitor goes to one side in good time and does not stop dead before him',()=>{
  // He walks up and down the wide street; its people come and go.
  const eye={x:-45,y:1.65,z:0},{life}=town({eye,hour:10}),seen=new Map();let dir=1,passed=0,stood=0,room=0;const early=[];
  for(let i=0;i<30000;i++){
    eye.x+=dir*1.25/60;if(eye.x>-8||eye.x<-80)dir*=-1;life.update(1/60);
    for(const p of life.walkers){
      const on=(p.x-eye.x)*dir;if(p.x>-3||Math.sin(p.yaw)*dir>-.3||on>6){seen.delete(p);continue}
      const s=seen.get(p)??(on>5&&seen.set(p,{z:p.z,at:null,least:9}).get(p));if(!s)continue;
      s.least=Math.min(s.least,Math.hypot(p.x-eye.x,p.z));if(s.at===null&&Math.abs(p.z-s.z)>.12)s.at=on;s.stood||=p.speed<.1&&on>0&&on<2.5;
      if(on<-1){passed++;stood+=!!s.stood;room+=s.least>.6;if(Math.abs(s.z)<.8)early.push(s.at??0);seen.delete(p)}
    }
  }
  early.sort((a,b)=>a-b);assert.ok(passed>12&&early.length>3,`${passed} passed, ${early.length} of them in his way`);
  assert.ok(stood<=passed*.12,`${stood} of ${passed} stopped before him`);assert.ok(room>=passed*.8,`${room} of ${passed} left him room`);
  assert.ok(early[early.length>>1]>2.5,`they gave way ${early[early.length>>1].toFixed(1)} m before him`);
});
test('women fetch water by day; by the time the lamps are lit they are home',()=>{
  for(const h of [6.5,10,17])assert(bustle.water(h)>.7,`${h}`);for(const h of [0,4,19.3,21,23])assert.equal(bustle.water(h),0,`${h}`);
});

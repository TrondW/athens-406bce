import test,{afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Vector3,Texture,TextureLoader} from 'three';
import {climbLab,X,Z} from './support/climb-lab.mjs';
import {on,off} from '../src/game/bus.js';
import {addLadder,ladders,ladderFrom,ladderAt} from '../src/game/hero-ladder.js';
import {addHold,findHold,holds} from '../src/game/hero-climb.js';
import {forksIn,placesIn} from '../src/game/hero-places.js';
import {whole} from '../src/core/in-steps.js';

const lab=await climbLab(),{rig,w,hero}=lab,m=hero.motion,k=m.scale,world=p=>m.toWorld(p.x,p.z,{y:m.y+k*p.y}),far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
afterEach(()=>{ladders().length=0;holds().length=0;for(const n of ['KeyW','KeyS','Space'])rig.up(n);w.perch=null;hero.told=false;hero.appear()});
/** A roof of height H and a ladder at it that stands `over` above the roof; or without a roof. */
function put(H,over,{tree=false}={}){
  const end=H+(tree?0:over),run=.26*end,face=3+(tree?run:run*H/end)+.06;lab.build([[0,face+2,4,2,tree?.01:H]]);
  return {face,off:addLadder({x:X,z:Z-3,yaw:Math.PI,base:0,top:H,end,run,rest:tree})};
}
/** keys(t,ladder): what is held down. Everything is measured on the drawn body. */
function ride(keys,{dt=1/60,time=16}={}){
  const r={foot:0,hand:0,modes:[],jolt:{hip:0,head:0,eye:0},top:0,near:9},rows=[],was=[],held=new Set(),said=[],hear=e=>said.push(e);on('ladder',hear);let t=0,after=0;
  while(t<time&&after<1){
    const c=hero.vault?.ladder,want=keys(t,c)??[];for(const n of [...held])if(!want.includes(n)){rig.up(n);held.delete(n)}for(const n of want)if(!held.has(n)){rig.down(n);held.add(n)}
    w.update(dt);t+=dt;const o=hero.vault?.ladder,mode=o?o.mode==='go'?'go':o.at.name:'-';if(r.modes.at(-1)!==mode)r.modes.push(mode);
    rows.push({hip:world(m.pose.P('Pelvis')),head:world(m.pose.P('Head')),eye:w.engine.camera.position.clone()});r.near=Math.min(r.near,hero.camera.dist);
    if(rows.length>2)for(const n in r.jolt){const [a,b,q]=[rows.at(-1)[n],rows.at(-2)[n],rows.at(-3)[n]];r.jolt[n]=Math.max(r.jolt[n],Math.hypot(a.x-2*b.x+q.x,a.y-2*b.y+q.y,a.z-2*b.z+q.z)/dt/dt)}
    if(o){r.top=Math.max(r.top,o.p);const s=rig.soles();for(let i=0;i<2;i++){const P=o.place(...o.F[i].slice(0,3),new Vector3());if(was[i]&&far(was[i],P)<.002)r.foot=Math.max(r.foot,far(s[i].ball,P));was[i]=P;if(o.K[i]>.98)r.hand=Math.max(r.hand,far(world(m.pose.hold(i?'R':'L',new Vector3())),o.place(...o.G[i],new Vector3())))}}
    else if(t>.1)after+=dt;
  }
  for(const n of held)rig.up(n);off('ladder',hear);r.time=t-after;r.said=said;r.end={x:w.worldPos.x-X,z:Z-w.worldPos.z,y:w._feetY};r.free=!hero.world.resolveCapsule(w.worldPos.x,w.worldPos.z,w._feetY+.02,w.playerRadius*.75,1.5).hitCount;return r;
}
const fine=(r,name,eye=45)=>{
  assert(r.foot<.10,`${name}: a foot is ${(100*r.foot).toFixed(1)} cm off its rung`);assert(r.hand<.18,`${name}: a hand is ${(100*r.hand).toFixed(1)} cm off its hold`);
  assert(r.jolt.hip<45&&r.jolt.head<60&&r.jolt.eye<eye,`${name}: ${JSON.stringify(r.jolt)}`);assert(r.near>2.4,`${name}: the camera comes ${r.near} m near`);assert(r.free,name+': stands free');
};

test('up a ladder and out on the roof',()=>{
  for(const H of [2.4,2.55,2.7,3.0,3.3,4.1])for(const over of [0,.7]){
    const {off,face}=put(H,over),name=`${H} m, ${over} m above the roof`;lab.place(0,2.25);assert.equal(hero.offer,'Climb the ladder');assert(hero.act());
    const r=ride(()=>['KeyW']);fine(r,name);assert.deepEqual(r.modes,['ground','go','roof','-'],name);assert(Math.abs(r.end.y-H)<.01&&r.end.z>face,`${name}: ${JSON.stringify(r.end)}`);assert(r.time<2.6+H,`${name}: ${r.time} s`);assert(w._isGrounded);
    assert.deepEqual(r.said.map(e=>e.on),[false]);off();
  }
});
test('from the roof down again, whichever way he looked',()=>{
  for(const [H,over] of [[2.6,0],[3,.7],[3.3,.7]])for(const yaw of [0,Math.PI,1.9,-1.2]){
    const {off,face}=put(H,over),name=`${H} m, turned ${yaw}`;lab.place();w.enterAt(X,Z-face-.9,yaw,-.1);w.setThirdPerson(true);w.worldPos.x=X;w.worldPos.z=Z-face-.9;w._feetY=H;w.worldPos.y=H+w.eyeHeight;w.perch=hero.world._collect(X-.5,X+.5,Z-face-1,Z-face-.8)[0];for(let i=0;i<30;i++)w.update(1/60);assert.equal(w._feetY,H);
    assert.equal(hero.offer,'Climb down the ladder',name);assert(hero.act());const r=ride(()=>['KeyS']);fine(r,name,130);assert(Math.abs(Math.sin(w.yaw/2))<.36,`${name}: the view is at ${w.yaw}`);assert.deepEqual(r.modes,['turned','roof','go','ground','-'],name);assert(r.end.y===0&&r.end.z<3,`${name}: ${JSON.stringify(r.end)}`);off();
  }
});
test('he rests on whole rungs, turns about on the way, and goes by himself when told to',()=>{
  const {off}=put(4,.7);lab.place(0,2.25);hero.act();let seen=null;
  let r=ride((t,c)=>{if(t>2.0&&t<2.6)return [];if(t>2.6&&c&&seen===null)seen=[c.p,c.v];return t<2?['KeyW']:t<3.4?['KeyW']:['KeyS']});assert(seen&&Math.abs(seen[0]-Math.round(seen[0]))<1e-9&&seen[1]===0,`${seen}`);fine(r,'up and down');assert.equal(r.end.y,0);assert(r.top>2&&r.top<8);
  // E on the ladder: down without a key. Jump low down: he lets go.
  lab.place(0,2.25);hero.act();r=ride((t,c)=>{if(t>3&&!hero.told){hero.told=true;assert.equal(hero.offer,'Climb down');hero.act()}return t<2.5?['KeyW']:[]});hero.told=false;assert.equal(r.end.y,0);fine(r,'told to climb down');
  lab.place(0,2.25);hero.act();r=ride(t=>t>1.3&&t<1.36?['Space']:[]);assert.equal(r.end.y,0);assert(r.time<2);assert.equal(hero.vault,null);off();
});
test('the same way at any clock',()=>{
  const end=[];for(const dt of [1/30,1/60,1/144]){const {off}=put(3,.7);lab.place(0,2.25);hero.act();const r=ride(()=>['KeyW'],{dt});end.push(r.time);assert(r.foot<.10&&r.hand<.2,`${dt}: ${r.foot} ${r.hand}`);off()}
  assert(Math.max(...end)-Math.min(...end)<.09,String(end));
});
test('no way out above: he stays on the ladder',()=>{
  const {off,face}=put(3,.7);hero.world.addOBB({cx:X,cz:Z-face-.6,halfW:3,halfD:.6,rotY:0,minY:3,maxY:6,tag:'house'});lab.place(0,2.25);hero.act();const r=ride(t=>t<8?['KeyW']:['KeyS']);assert.deepEqual(r.modes,['ground','go','ground','-']);assert.equal(r.end.y,0);off();
});
test('a ladder in a tree: as high as his hands find rungs, and down',()=>{
  const M=new Matrix4().makeRotationY(-Math.PI/2).setPosition(X,0,Z-3),off=ladderFrom(M,[0,-.05,0],[-1.05,3,0]),l=ladders().at(-1);lab.build([]);
  // The rungs lie where great-grove.js puts them: a tenth of the way apart, the first a tenth up from the sunk foot.
  assert(Math.abs(l.first-.255)<1e-6&&Math.abs(l.step-.305)<1e-6&&Math.abs(l.lean-1.05/3.05)<1e-6);assert(Math.abs(Math.abs(l.yaw)-Math.PI)<1e-6);
  lab.place(0,2.25);assert(hero.act());const r=ride(t=>t<5?['KeyW']:['KeyS']);fine(r,'tree');assert(r.top>=3);assert.equal(r.end.y,0);off();assert.equal(ladders().length,0);assert.equal(ladderAt(X,Z-2.3,0),null);
});
test('up into an old olive, and down where there is room to stand; sacred ones never',()=>{
  const tree={kind:'split',x:X,z:Z-3,yaw:Math.PI,scale:.95,wide:1,tall:1.05};assert.equal(forksIn([{...tree,sacred:true},{...tree,kind:'mature'},{...tree,scale:.7}],()=>0),0);assert.equal(forksIn([tree],()=>0),1);
  lab.build([]).addCylinder({cx:X,cz:Z-3,radius:.62*.95,minY:-1,maxY:3.2,tag:'tree',blocksCamera:false});
  for(const s of [1,-1]){
    lab.place(-.1*s,3-1.1*s,s>0?0:Math.PI);rig.down('Space');const eye=[];let t=0,rest=null,best=0;
    for(let i=0;i<60*6;i++){w.update(1/60);t+=1/60;if(i===2)rig.up('Space');const c=hero.vault?.climb;if(c?.resting&&rest===null){rest=t;assert.equal(hero.offer,'Climb down');assert(w._feetY>1.2)}if(rest&&t>rest+1&&t<rest+1.2)rig.down('KeyS');else rig.up('KeyS');const p=world(m.pose.P('Pelvis'));eye.push(p);if(i>1){const [a,b,q]=eye.slice(-3);best=Math.max(best,Math.hypot(a.x-2*b.x+q.x,a.y-2*b.y+q.y,a.z-2*b.z+q.z)*3600)}}
    assert(rest&&rest<1.6,`up after ${rest}`);assert.equal(hero.vault,null);assert.equal(w._feetY,0);assert(!hero.world.resolveCapsule(w.worldPos.x,w.worldPos.z,.02,.40,1.6).hitCount);assert(best<70,`hips ${best}`);
  }
});
test('a marked rock: ground that rises by itself, only where it is marked',()=>{
  lab.build([],(x,z)=>z>3?1.5:0);lab.place(0,2.5);assert.equal(findHold(w,hero.world,Math.PI,0),null);const off=addHold({x:X,z:Z-3,top:1.5,base:0,kind:'rock',radius:2});assert.equal(findHold(w,hero.world,Math.PI,0)?.kind,'up');const r=lab.go({how:'stand'});assert.equal(r.kind,'up');assert.equal(r.end.y,1.5);assert(r.feet<.06&&r.hands<.08,`${r.feet} ${r.footAt} ${r.hands} ${JSON.stringify(r.l.edge)}`);off()
});
test('a frame on a ladder is cheap',()=>{
  const {off}=put(4,.7);lab.place(0,2.25);hero.act();rig.down('KeyW');for(let i=0;i<90;i++)w.update(1/60);const c=hero.vault.ladder;let t=9;for(let n=0;n<12;n++){const s=performance.now();for(let i=0;i<40;i++){c.step(1/240,n&1?-1:1,false);c.draw(m,1/240)}t=Math.min(t,(performance.now()-s)/40)}rig.up('KeyW');hero.appear();off();assert(t<.6,`${t} ms`);
});
test('the ladders that stand in the vineyard and the orchard are found, and his rungs are their rungs',async()=>{
  const load=TextureLoader.prototype.load,page=globalThis.document;TextureLoader.prototype.load=()=>new Texture();delete globalThis.document;const ground=(x,z)=>.02*x+.01*z,o={engine:{addWorld(){}},ground,collisionWorld:null};
  try{
    const {growVintage}=await import('../src/world/vintage.js'),{growFruitGarden}=await import('../src/world/fruit-garden.js');
    for(const [grow,count] of [[growVintage,2],[growFruitGarden,1]]){
      ladders().length=0;const part=whole(()=>grow(o));assert.equal(placesIn(part,ground).ladders,count);part.group.updateMatrixWorld(true);
      const wood=[],v=new Vector3();part.group.traverse(o=>{if(/:ladder$|:watch$/.test(o.name)){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)wood.push(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray())}});
      for(const l of ladders()){assert(l.high>=2);for(let j=0;j<=l.last;j++){const y=l.first+l.step*j,b=l.lean*y,x=l.x+l.fx*b+l.fz*.25,z=l.z+l.fz*b-l.fx*.25;let d=9;for(const q of wood)d=Math.min(d,Math.hypot(q[0]-x,q[1]-l.base-y,q[2]-z));assert(d<.07,`rung ${j} is ${d} m from the wood`)}}
    }
  }finally{TextureLoader.prototype.load=load;globalThis.document=page}
});

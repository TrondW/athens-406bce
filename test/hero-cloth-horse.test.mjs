// He gets on the horse: he springs, lies across its back and swings the leg over. The strap of his bag drew the wool of the shoulder through him
// there, and the blade was bare for half a second. From both sides of the horse, in both tunics.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {T,dressed} from './support/hero-rig.mjs';import {bare,skin,wool} from './support/covered.mjs';
import {AthensCollisionWorld} from '../src/core/collision_world.js';import {FloatingOrigin} from '../src/geo/enu.js';import {SIZE} from '../src/game/horse-gait.js';
const dom={addEventListener(){},style:{},requestPointerLock(){}};globalThis.window??=globalThis;window.addEventListener??=()=>{};globalThis.document??={addEventListener(){},body:{classList:{toggle(){},add(){},remove(){}}},getElementById:()=>null,querySelector:()=>null};
const {StreetWalkerController}=await import('../src/core/walker_controller.js'),{Hero}=await import('../src/game/hero.js'),{Horse}=await import('../src/game/horse.js'),{body}=await dressed();
const engine={camera:new T.PerspectiveCamera(56),floatingOrigin:new FloatingOrigin(),renderer:{domElement:dom},setViewMode(){}},group=new T.Group();
const w=new StreetWalkerController(engine,{target:new T.Vector3(),update(){}},{getWalkableY:()=>0,collisionWorld:new AthensCollisionWorld()}),hero=new Hero(w);hero.embody(body,group);
const horse=hero.horse=new Horse(hero,group);hero.ready=true;
{const root=new T.Group();root.scale.setScalar(SIZE);horse.body={root,seat:new T.Vector3(0,1.09,-.13),withers:new T.Vector3(0,1.13,.14),bits:[new T.Vector3(.05,1.25,.7),new T.Vector3(-.05,1.25,.7)],pose(g){root.position.set(g.x,g.y,g.z);root.rotation.y=g.yaw},rein(){}};group.add(root)}
// While he leaps (to 1.0 s, 2.2 m/s upwards) the wool of the small of the back is late: 2 to 7 % as it happens to hang, 3 to 4 % with no strap on him at all.
const LIES=.025,LEAPS=.09;
for(const [name,wear] of [['the sack',{tunic:'t-sack',belt:'b-cord'}],['the cream tunic',{tunic:'t-cream',belt:'b-woven'}]])test('his shoulders and blades stay covered while he gets on the horse: '+name,async t=>{
  await body.dress({feet:'f-laced',hand:null,mantle:null,...wear});const tris=wool(body),use=skin(body),said=[],worst=[0,0],when=['',''];
  for(const [side,s] of [['left',1],['right',-1]]){
    if(horse.ridden)horse.dismount(true);horse.state='none';w.enterAt(-1500,-1900,0,-.1);w.setThirdPerson(true);const yaw=hero.motion.yaw,q=w.worldPos;horse.put(q.x+Math.cos(yaw)*1.2*s,q.z-Math.sin(yaw)*1.2*s,yaw,'Korax');for(let i=0;i<40;i++)w.update(1/60);
    assert.ok(hero.mount(),'he gets on');const most=[0,0];for(let i=1;i<=120;i++){w.update(1/60);if(i<36||i%3)continue;const b=bare(body,use,tris).share,k=i<60?0:1;most[k]=Math.max(most[k],b);if(b>worst[k]){worst[k]=b;when[k]=`the horse on his ${side}, ${(i/60).toFixed(2)} s`}}
    said.push(`${side} ${most.map(m=>(100*m).toFixed(1)).join(' / ')} %`);
  }
  t.diagnostic('leaping / lying: '+said.join(', '));assert.ok(worst[1]<LIES,`${(100*worst[1]).toFixed(1)} % bare while he lies across it (${when[1]})`);assert.ok(worst[0]<LEAPS,`${(100*worst[0]).toFixed(1)} % bare in the leap (${when[0]})`);
});

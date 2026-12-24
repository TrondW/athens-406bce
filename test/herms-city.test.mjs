// The herms he greets and goes back to (src/data/herms.js): where they stand, what is written on them, and that he can
// arrive before each of them.
import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {herms} from '../src/data/herms.js';
import {hermStone,seatOf} from '../src/arch/street-herm.js';
import {places} from '../src/data/places.js';
import {isInsideThemistocleanWall as inside,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING} from '../src/city/athens_master_plan.js';
import {reservedBy} from '../src/data/reserved-ground.js';
import {spots} from '../src/game/story-acts.js';
import {all} from '../src/game/packs.js';
import {hermGround,ARRIVE} from '../tools/herm-ground.mjs';

let ground;before(async()=>{ground=await hermGround()});
const words=s=>s.trim().split(/\s+/).length,gap=(a,x,z)=>Math.hypot(a.x-x,a.z-z);
// The ids go into the saves. A row may be added; none of these may change or go.
const ids='dipylon sacred-way eriai acharnian diochares olympieion itonian phaleric south melitides koile piraeus-gate the-herms agora-south marble-street mint acropolis-foot south-slope theatre tripods tripods-north theseion melite melite-north kolonos pnyx koile-street kollytos diomeia skambonidai north-fork northeast-street delphinion academy-half academy lyceum-half lyceum acharnai-half ilissos kynosarges phaleron-half long-walls-top long-walls-half asty-gate hippodamos kantharos zea'.split(' ');

test('every row is whole, and its words fit the stone and the card',()=>{
  assert.equal(new Set(herms.map(h=>h.id)).size,herms.length);
  for(const id of ids)assert.ok(herms.some(h=>h.id===id),id);
  for(const h of herms){
    assert.match(h.id,/^[a-z]+(-[a-z]+)*$/);
    for(const k of ['name','greek','saying','note','source'])assert.ok(h[k]?.length>2,h.id+' '+k);
    assert.ok([h.x,h.z,h.yaw].every(Number.isFinite),h.id);
    assert.ok(['street','road','court','old','mended'].includes(h.look)&&['here','already'].includes(h.stands)&&['attested','inferred','game choice'].includes(h.mark),h.id);
    assert.ok(words(h.saying)<=12,h.id+' says too much');assert.ok(words(h.note)<=40,h.id+' notes too much');
    if(h.stands==='here'){assert.match(h.cut,/^[ΑΒΓΔΕΗΘΙΚΛΜΝΟΠΡΣΤΥΦΧ]{6,40}$/,h.id);assert.equal(!!h.side,h.look==='road',h.id)}
  }
  assert.ok(herms.filter(h=>h.look==='old'||h.look==='mended').length<=5);
});
test('they are spread over the city: none near another, one near every place of the story, one at each great gate',()=>{
  for(const [i,a] of herms.entries())for(const b of herms.slice(i+1))assert.ok(gap(a,b.x,b.z)>=80,a.id+' by '+b.id);
  const at=[...places.map(p=>[p.id,...p.at])];
  const add=(id,p)=>{if(Array.isArray(p)&&typeof p[0]==='number'&&typeof p[1]==='number')at.push([id,p[0],p[1]])};
  for(const [k,p] of Object.entries(spots))add(k,p);for(const q of all.quests)for(const s of q.steps)add(q.id+'/'+s.id,s.at);
  assert.ok(at.length>150);
  for(const [id,x,z] of at)if(Math.hypot(x,z)>5&&inside(x,z))assert.ok(herms.some(h=>gap(h,x,z)<300),id+' is far from every herm');
  for(const g of HISTORIC_GATES.filter(g=>g.major)){const [x,z]=THEMISTOCLEAN_WALL_RING[g.idx];assert.ok(herms.some(h=>gap(h,x,z)<90),g.id)}
});
test('each stands beside the street with free ground before it, and in nobody’s way',()=>{
  const wrong=[];
  for(const h of herms)for(const f of ground.faults({...h,own:true}))if(!(h.id==='kynosarges'&&/carriage/.test(f)))wrong.push(h.id+': '+f);
  assert.deepEqual(wrong,[]);
});
test('it is solid where it is drawn, and he can walk from the street to it',()=>{
  for(const h of herms){
    const u=Math.sin(h.yaw),v=Math.cos(h.yaw);
    assert.ok(ground.hit(h.x+u*.3,h.z+v*.3,.3),h.id+' can be walked through');
    // From the place of arrival out to the middle of the street, or ten metres on where it stands on a square.
    const s=ground.street(h.x,h.z),x=h.x+u*ARRIVE,z=h.z+v*ARRIVE,far=s.d<16?[s.x,s.z]:[h.x+u*8,h.z+v*8],n=Math.ceil(Math.hypot(far[0]-x,far[1]-z)/.3);
    let last=ground.ground(x,z);
    // A person or a bench on the way is walked round: a side step of two metres is allowed.
    for(let i=0;i<=n;i++){const a=x+(far[0]-x)*i/n,b=z+(far[1]-z)*i/n,y=ground.ground(a,b);assert.ok(Math.abs(y-last)<.4,h.id+' a step on the way');last=y;
      assert.ok([0,.5,-.5,1,-1,1.5,-1.5,2,-2].some(e=>!ground.hit(a+v*e,b-u*e,.34)),h.id+' is cut off at '+a.toFixed(1)+','+b.toFixed(1))}
  }
});
test('plants, stalls and people keep off, the old corner stones turn to the street',()=>{
  for(const h of herms.filter(h=>h.stands==='here')){
    for(const what of ['plants','trees','people','wild'])for(const d of [0,.8,1.5])assert.ok(reservedBy(h.x+Math.sin(h.yaw)*d,h.z+Math.cos(h.yaw)*d,what),h.id+' '+what);
    assert.ok(!reservedBy(h.x+4,h.z+4,'people')||reservedBy(h.x+4,h.z+4,'people').id!=='herms',h.id);
  }
});
test('the stones are sound: closed, faced outward, plain from afar',()=>{
  for(const h of herms.filter(h=>h.stands==='here')){
    const g=hermStone(h.look,{cut:h.cut,side:h.side,seed:3}),f=hermStone(h.look,{far:true}),p=g.attributes.position,n=g.attributes.normal,I=g.index;
    assert.ok(p.array.every(Number.isFinite)&&n.array.every(Number.isFinite)&&g.attributes.color.array.every(v=>v>=0&&v<=1),h.id);
    assert.ok(I.count/3<14000&&f.index.count/3<400,h.id);
    let out=0,all=0;for(let i=0;i<I.count;i+=3){const a=I.getX(i),y=p.getY(a);if(y<.3||y>1.1)continue;all++;if(p.getX(a)*n.getX(a)+p.getZ(a)*n.getZ(a)>0)out++}
    assert.ok(out/all>.96,h.id+' '+out/all);
    g.computeBoundingBox();assert.ok(Math.abs(g.boundingBox.max.y-seatOf(h.look).y)<.01,h.id);
  }
});

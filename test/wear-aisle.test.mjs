// Before a page of clothes opens he goes out into the aisle, to where he is seen from head to foot and nobody stands at his heels
// (src/life/wear/aisle.js, mirror.js, room.js). Tried at the eight stalls as they stand in the city (fixtures/clothes-stalls.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import {stallAt,stalls} from './fixtures/stall-place.mjs';
import {eased,bright,sunUp,WOOL,SKIN} from '../src/life/wear/shade.js';
import {ALONE,Room} from '../src/life/wear/room.js';
import {Hands} from '../src/life/wear/hold.js';
import {Mirror} from '../src/life/wear/mirror.js';

const near=(s,r=ALONE)=>{const p=s.walker.worldPos;return s.folk.filter(f=>f.shown&&Math.hypot(f.x-p.x,f.z-p.z)<r)};
const seen=(s,m,part)=>{const p=s.walker.worldPos;return 1-m.sight.hidden(m.E,part,.955,[p.x,s.walker._feetY,p.z])};
/** Until the page may open, and what is so then. */
function opens(s,m){let t=0;while(!m.tried)s.frame(m);while(!m.ready&&t<9){s.frame(m);t+=1/60}assert(m.ready,'he never stands');assert(m.shot,'he is not seen');assert.deepEqual(near(s).map(f=>f.id),[],'somebody at his heels when the page opens');s.run(m,.2);return t}
const whole=(s,m,why)=>{for(const part of ['feet','belt'])assert.equal(seen(s,m,part),1,why+': '+part);assert.deepEqual(near(s).map(f=>f.id),[],why+': somebody at his heels')};

test('at every stall that sells clothes his feet and his belt are free when the page opens, and nobody within a metre and a half of him is drawn',()=>{
  assert.equal(stalls.length,8);
  for(const id of stalls){
    // Where a journey sets him down; at two of them that is between the counter and the next man's table. And a boy goes everywhere with him.
    const probe=stallAt(id),[x,z]=[probe.walker.worldPos.x,probe.walker.worldPos.z],l=Math.hypot(x-probe.she.x,z-probe.she.z),boy={id:'boy',x:x+(x-probe.she.x)/l*.6,z:z+(z-probe.she.z)/l*.6,post:{story:true},look:{age:'child'}};
    const s=stallAt(id,{people:[boy]}),m=s.mirror(),t=opens(s,m);whole(s,m,id);assert(t<2.8,id+' keeps him waiting '+t.toFixed(1)+' s');
    s.run(m,2);whole(s,m,id+', two seconds later');assert(m.shot.she,id+': she who sells is beside him in the picture');assert.equal(s.she.shown,true);
    assert(Math.hypot(s.walker.worldPos.x-x,s.walker.worldPos.z-z)<3,id+': farther than a few steps');
  }
});
test('and wherever a buyer may stand before them',()=>{
  let n=0,far=0,cut=0;for(const id of stalls){const b=stallAt(id);
    for(let x=-3.4;x<=3.4;x+=.85)for(let z=-3.4;z<=3.4;z+=.85){
      const d=Math.hypot(x-b.she.x,z-b.she.z),y=b.ground(x,z),r=b.world.resolveCapsule(x,z,y,.42,1.72,null);if(d>3.6||d<1||Math.hypot(r.x-x,r.z-z)>.01||Math.abs(y-b.walker._feetY)>.4)continue;
      const s=stallAt(id,{he:[x,z]}),m=s.mirror();opens(s,m);whole(s,m,id+' from '+x.toFixed(2)+' '+z.toFixed(2));n++;far=Math.max(far,Math.hypot(s.walker.worldPos.x-x,s.walker.worldPos.z-z));if(m.found.cut)cut++;
      assert.equal(s.walker.stepping,false);assert.equal(s.walker.laden,null);assert.deepEqual([...s.hero.locks],['life']);
    }}
  assert(n>200,n+' places');assert(far<3);assert(cut<n*.1,'he goes on his own feet nearly everywhere: '+cut+' of '+n+' without');
});
test('he goes there on his feet, evenly and not fast, and turns to nothing while he walks; whoever closes the page on the way has him back at once',()=>{
  const s=stallAt('battos'),m=s.mirror(),p=s.walker.worldPos;while(!m.tried)s.frame(m);assert(m.goes,'he walks');assert.equal(s.walker.stepping,true);assert.equal(s.hero.locks.size,0);assert.equal(m.ready,false);assert.equal(m.look,null);
  let at=[p.x,p.z],fast=0,stood=0;while(m.goes){s.frame(m);const v=Math.hypot(p.x-at[0],p.z-at[1])*60;fast=Math.max(fast,v);if(v<.05)stood++;at=[p.x,p.z]}assert(fast>.8&&fast<1.4,'metres a second: '+fast);assert(stood<24);
  assert.equal(s.walker.stepping,false);assert.deepEqual([...s.hero.locks],['life']);
  // Closed in the middle of the way: the keys are his, and the story's lock is not put back.
  const c=stallAt('battos'),k=c.mirror(),old=()=>false;c.walker.laden=old;while(!k.tried)c.frame(k);for(let i=0;i<20;i++)c.frame(k);assert(k.goes);k.end();assert.equal(c.walker.stepping,false);assert.equal(c.walker.laden,old,'what he carries keeps its say');assert.equal(c.hero.locks.size,0);
  // Stuck behind something that nobody knew of he gives up, and the page opens all the same.
  const d=stallAt('battos'),q=d.mirror();while(!q.tried)d.frame(q);d.world.resolveCapsule=(x,z)=>({x:d.walker.worldPos.x,z:d.walker.worldPos.z,hitCount:1});let t=0;while(q.goes&&t<9){d.frame(q);t+=1/60}assert(t<5,'he gives up after '+t);
});
test('without movement in the picture he stands there at once; and before his own chest he stays where he is, if he can be seen there',()=>{
  const s=stallAt('melitta'),m=s.mirror();s.walker.reducedMotion=true;while(!m.tried)s.frame(m);assert.equal(m.goes,null);s.frame(m);whole(s,m,'calm');
  const o=stallAt('theano'),k=o.mirror({seller:null}),p=o.walker.worldPos,at=[p.x,p.z];while(!k.tried)o.frame(k);assert.equal(k.goes,null);assert.deepEqual([p.x,p.z],at);
});
test('who keeps his place close to him fades out, is there again when he is far enough away or the page is closed, and she who sells is never left out',()=>{
  const at=(x,z,o={})=>({x,z,y:0,shown:true,look:{},post:{story:true},...o}),boy=at(0,.6),she=at(1,0),far=at(1.7,0),goes=at(-.9,0,{post:{}}),gone=at(.2,.2,{shown:false}),folk=[boy,she,far,goes,gone],r=new Room({host:{folk}}),M=[0,.9,0];
  r.alone(M,.1,she);r.alone(M,.1,she);assert.equal(boy.shown,true);assert(boy.thin<1&&boy.thin>0,'he does not vanish at once');for(let i=0;i<4;i++)r.alone(M,.1,she);
  assert.deepEqual(folk.map(f=>f.shown),[false,true,true,true,false]);
  // Who has been asked aside is given the time for it; then he is left out too.
  for(let i=0;i<5;i++)r.alone(M,.1,she,true);assert.equal(goes.shown,false);assert.equal(far.shown,true);
  // Two steps behind him, but between his legs as the lens sees it; nearer to the lens than he; and those who are in nobody's way.
  const E=[0,1.2,-3.6],back=at(.1,2.4),front=at(.9,-2.4),aside=at(1.3,2.4),passes=at(0,2.6,{walker:true}),beyond=at(0,3.9),q=new Room({host:{folk:[back,front,aside,passes,beyond]}});
  for(let i=0;i<5;i++)q.alone(M,.1,she,true,E);assert.deepEqual(q.folk.map(f=>f.shown),[false,false,true,true,true]);q.end();assert(q.folk.every(f=>f.shown));
  // He walks out, and the lens before him: only who is before him is left out, and who was hidden beside him is there again.
  const by=at(.8,.2),wide=at(2.2,-2.4),beside=at(1.6,-.2),boys=at(1.6,-.7),before=at(.5,-1.8),o=new Room({host:{folk:[by,wide,beside,boys,before]}});for(let i=0;i<5;i++)o.alone(M,.1,she,true,E);assert.deepEqual(o.folk.map(f=>f.shown),[false,true,true,false,false]);
  o.alone(M,.1,she,true,E,0);assert.deepEqual(o.folk.map(f=>f.shown),[true,true,true,true,false]);
  // Who goes aside unseen is seen again when he stands, with his feet under him, and not in the middle of a step.
  const unseen=at(0,1,{feet:[{x:0,z:1}],move:{}}),s=new Room({host:{folk:[unseen]}});s.alone(M,1,she,true);assert.equal(unseen.shown,false);
  s.out.set(unseen,{x:0,z:2.6,home:[0,1],there:false});unseen.z=2.2;s.alone(M,.1,she);assert.equal(unseen.shown,false);
  unseen.z=2.6;s.update(.1);s.alone(M,.1,she);assert.equal(unseen.shown,true);assert.equal(unseen.move,null);assert.equal(unseen.feet,null);
  boy.z=2;r.alone(M,.1,she,true);assert.equal(boy.shown,true);assert.equal(boy.thin,0,'he comes softly');boy.z=1.6;r.alone(M,.1,she,true);assert.equal(boy.shown,true,'and not again at the first step');
  boy.z=1;for(let i=0;i<5;i++)r.alone(M,.1,she,true);assert.equal(boy.shown,false);r.end();assert.deepEqual(folk.map(f=>f.shown),[true,true,true,true,false],'who was not there before is not there now');
});
test('the lens opens and closes by how bright he is himself: cream never goes white, a dark place grows lighter, and by night nothing is made day',()=>{
  // How the picture answers to the exposure: measured on him before Melitta's stall.
  const picture=(wool,skin)=>k=>({wool:Math.min(.98,wool*k**.8),skin:Math.min(.98,skin*k**1.1)}),run=(k,look,day)=>{for(let i=0;i<14;i++)k=eased(k,look(k),day);return k};
  const sun=picture(.68,.36);let k=run(1,sun,true);assert(k<.9&&k>.5);assert(sun(k).wool<WOOL*1.1&&sun(k).skin<SKIN*1.1,'burnt: '+JSON.stringify(sun(k)));
  k=run(1.95,picture(.49,.21),true);assert(k<1.15,'under the awning the sun lies on him all the same: '+k);
  assert.equal(run(1,picture(.49,.20),true),1,'as in the street');
  const wall=picture(.05,.04);k=run(1,wall,true);assert(k>1.3&&k<=1.95);assert(wall(k).skin<=.16);assert.equal(run(1,wall,false),1,'the night stays night');
  // No skin in the picture, and brown wool: that says nothing about how dark it is.
  assert.equal(eased(1,{skin:0,wool:.10},true),1);assert.equal(eased(.55,{skin:0,wool:.10},true),.55);assert(eased(1,{skin:0,wool:.8},true)<.85);
  // By night the engine's sunDir is the moon, high up.
  const moon={sunDir:{y:.7},skyState:{sun:{altitudeDeg:-30}}};assert(sunUp(moon)<0);assert(sunUp({sunDir:{y:.7},skyState:{sun:{altitudeDeg:40}}})>.6);assert.equal(sunUp({sunDir:{y:.3}}),.3);
  assert.equal(eased(1.2,null),1.2);assert.equal(bright({walker:{}}),null);
});
test('the exposure is handed from page to page, comes back to that of the game without a jump when the lens goes, and at once after a jump or before a scene',()=>{
  const s=stallAt('battos'),set=[];s.walker.engine.post={setExposure:k=>set.push(k)};const m=s.mirror();opens(s,m);m.wish=.6;s.run(m,3);assert(Math.abs(set.at(-1)-.6)<.02);
  // From the counter to the fitting: the next one goes on from there, and the first has no say any more.
  m.end();const n=s.mirror();assert.equal(n.fill,m.fill);opens(s,n);m._light(1);assert(set.at(-1)<.75);n.wish=.6;s.run(n,2);
  // The sun leaves him for a second while he turns: the picture does not pump.
  n.wish=.75;s.run(n,1);assert(n.fill<.67,'it pumps: '+n.fill);n.wish=.6;s.run(n,1.5);
  // While he goes out and the lens goes before him it stays as it is; then back.
  n.end({walks:{}});assert(n.stays>0);s.run(n,1);assert(Math.abs(set.at(-1)-.6)<.02,'outside too');n.stays=0;n.k.go(0,1.6);let was=set.at(-1),t=0;while(!n.done&&t++<400){s.frame(n);assert(Math.abs(set.at(-1)-was)<.04,'it jumps');was=set.at(-1)}assert.equal(n.done,true);assert.equal(set.at(-1),1);
  const o=s.mirror();opens(s,o);o.wish=.6;s.run(o,2);s.hero.talks.length=0;Mirror.tend();assert.equal(set.at(-1),1);
});
test('the page is closed and the lens still before him: nobody comes back into the picture nearer to it than he, and then all are there again',()=>{
  for(const walks of [{lead:null},{lead:{a:0,r:3.6},x:0,z:1,far:0}]){
    const s=stallAt('battos'),m=s.mirror();opens(s,m);const E=m.E,M=m.M,on=k=>({x:M[0]+(E[0]-M[0])*k,z:M[2]+(E[2]-M[2])*k}),big={id:'big',...on(.6),y:M[1]-.9,shown:true,look:{age:'adult'},post:{story:true}};s.folk.push(big);
    s.run(m,.5);assert.equal(big.shown,false,'while the page is open');if(walks.lead){walks.x=Math.sin(m.shot.a);walks.z=Math.cos(m.shot.a)}m.end({walks});let n=0;while(m.stays>.1){s.frame(m);n++;assert.equal(big.shown,false,'after '+(4-m.stays).toFixed(1)+' s')}
    assert(n>200);s.run(m,.3);assert(s.folk.every(f=>f.shown!==false));
  }
});
test('with a staff in his hand he does not pull at his tunic: it would stand there by itself',()=>{
  const said=[],hands=on=>Object.assign(Object.create(Hands.prototype),{body:{wardrobe:{on}},sweep:{on:false},_phase(n,o){said.push(n)}});
  hands({hand:'s-staff'}).answer('tunic');hands({hand:null}).answer('tunic');hands({hand:'s-staff'})._smooths('pulls',{from:.12});hands({})._smooths('pulls',{from:.12});assert.deepEqual(said,['nod','straight','nod','pulls']);
});

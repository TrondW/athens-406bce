// The gates close at dusk and open at first light (src/life/gates/). All
// thirteen turn, nothing passes a shut one, nobody is ever inside a leaf, and
// whoever is on the wrong side always has a way.
import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {gates as all,gateOf,cityside,haltsCart} from '../src/city/gate-leaves.js';
import {HISTORIC_GATES} from '../src/city/athens_master_plan.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {Turning,CLOSING,inWay,swept} from '../src/life/gates/turn.js';
import {circle,scene,ways,price,company,nightOf,clean,fresh,trusted,hearth} from '../src/life/gates/scene.js';
import {guards,late,lesson,his,gateNames,slept} from '../src/life/gates/words.js';
import {farewell} from '../src/life/people/strip.js';
import {gates as plugin} from '../src/life/gates/index.js';
import {DAWN,dusk,shut} from '../src/life/hud/gates.js';
import {walks} from '../src/game/talk-script.js';
import {quests as story} from '../src/game/story-acts.js';
import {all as packs} from '../src/game/packs.js';
import {lifeHost} from './support/life-host.mjs';
import {on,off} from '../src/game/bus.js';
let world;before(async()=>{({world}=await prepareWorld())});
const FPS=1/60,run=(t,sec,me,each)=>{for(let i=0;i<sec/FPS;i++){t.update(FPS,typeof me==='function'?me():me);each?.(i)}};
const away={x:1e5,z:1e5};
// A body of a man pushed straight through, along u. True if he comes out on the other side.
function through(g,u,way,r=.3){
  let [x,z]=g.world(u,way>0?-2.6:g.openings[0].reach+3);const step=.06;
  for(let i=0;i<260;i++){x+=way*g.sin*step;z+=way*g.cos*step;const y=heightAt(x,z),h=world.resolveCapsule(x,z,y,r,1.7);x=h.x;z=h.z;const v=g.local(x,z)[1];if(way>0?v>g.openings[0].reach+2.4:v<-2)return true}
  return false;
}
test('thirteen gates, and the two leaves of each passage meet in the middle',()=>{
  assert.equal(all.length,13);assert.deepEqual(all.map(g=>g.openings.length).sort(),[...Array(12).fill(1),2]);
  for(const g of all)for(const o of g.openings){
    const [a,b]=o.leaves,gap=(b.x-b.length)-(a.x+a.length);assert.ok(gap>=0&&gap<.06,g.id+' '+gap);assert.ok(a.way===1&&b.way===-1);
    assert.ok(cityside(...g.world(o.mid,o.z+o.reach+2)),g.id);assert.ok(!cityside(...g.world(o.mid,o.z-2.5)),g.id);
  }
});
test('every gate shuts in about six seconds, bars itself, and opens again',()=>{
  const t=new Turning();
  for(const g of all){
    t.set(g,true,true);let most=0,was=g.leaves.map(l=>l.angle);
    run(t,CLOSING+1.2,away,()=>{for(const [i,l] of g.leaves.entries()){most=Math.max(most,Math.abs(l.angle-was[i])/FPS*l.length);was[i]=l.angle}});
    assert.ok(g.leaves.every(l=>l.p===1&&l.solid),g.id);assert.ok(most<2.6,'the edge moves at '+most.toFixed(2)+' m/s');
    run(t,2,away);assert.ok(g.openings.every(o=>o.bar===1)&&!t.busy.size,g.id);
    t.set(g,false,true);run(t,.5,away);assert.ok(g.leaves.every(l=>l.p===1),'first the bar');run(t,8,away);assert.ok(g.leaves.every(l=>l.p===0&&!l.solid)&&g.openings.every(o=>o.bar===0)&&!t.busy.size,g.id);
    // Far away, or after a night's sleep: at once.
    t.set(g,true,false);run(t,.1,away);assert.ok(g.leaves.every(l=>l.p===1&&l.solid)&&!t.busy.size,g.id);t.set(g,false,false);run(t,.1,away);
    assert.ok(g.leaves.every(l=>l.p===0));
  }
});
test('everybody passes an open gate and nothing passes a shut one',()=>{
  const t=new Turning();
  for(const g of all){
    const tracks=g.openings.flatMap(o=>[-.8,-.3,0,.3,.8].map(k=>o.mid+k*((o.b-o.a)/2-.55)));
    // In the court of the Dipylon and at some gates props stand about: at least the middle lines are free.
    const free=way=>tracks.filter(u=>through(g,u,way)).length;assert.ok(free(1)>=3&&free(-1)>=3,g.id+' open '+free(1)+' '+free(-1));
    t.set(g,true,false);run(t,.05,away);
    for(let u=-g.width/2-1;u<=g.width/2+1;u+=.23)for(const way of [1,-1])assert.ok(!through(g,u,way,.2),g.id+' at '+u.toFixed(2)+(way>0?' in':' out'));
    t.reset();
  }
});
test('a leaf waits for whoever is in its way, and helps him on to the side he came from',()=>{
  for(const from of [-1,1])for(const g of all){
    const t=new Turning(),o=g.openings[0],me={r:.3,move(dx,dz){this.x+=dx;this.z+=dz;this.pushed=Math.max(this.pushed??0,Math.hypot(dx,dz)/FPS)}},put=v=>{[me.x,me.z]=g.world(o.mid+.4,v)};
    put(from<0?-3:o.z+o.reach+2);t.set(g,true,true);t.update(FPS,me);put(o.z+o.reach*.5);
    run(t,20,me,()=>{const [u,v]=g.local(me.x,me.z);for(const l of g.leaves)if(l.p>0&&l.p<1){const a=Math.abs(l.angle),d=Math.hypot(u-l.x,v-l.z),at=Math.atan2((u-l.x)*l.way,v-l.z);assert.ok(d>l.length+.2||Math.abs(at-a)*d>.25,g.id+' a leaf through him')}});
    const v=g.local(me.x,me.z)[1];assert.ok(from<0?v<o.z-.3:v>o.z+o.reach,g.id+' stands at '+v);assert.ok(me.pushed<1.2);assert.ok(g.leaves.every(l=>l.p===1),g.id);t.reset();
  }
  // Whoever walks is not pushed, and gets through before it goes on.
  const g=gateOf('piraeus'),t=new Turning(),me={r:.3,move(){assert.fail('he walks by himself')}};let v=-4;t.set(g,true,true);
  run(t,6,()=>{v+=2.4*FPS;[me.x,me.z]=g.world(.5,Math.min(v,9));if(v>9)me.move=()=>{};return me});run(t,8,me);assert.ok(g.leaves.every(l=>l.solid));t.reset();
});
test('it opens for one man, on the side where he does not stand, and shuts behind him',()=>{
  for(const g of all){
    const t=new Turning(),o=g.openings.at(-1);t.set(g,true,false);run(t,.05,away);
    const me={r:.3,move(dx,dz){this.x+=dx;this.z+=dz}};[me.x,me.z]=g.world(o.mid-.1,o.z+1.1);
    t.let(g,o,o.mid-.1);run(t,9,me,()=>{const l=g.ajar,[u,v]=g.local(me.x,me.z);if(l.p<1&&l.p>0)assert.ok(!swept(l,u,v,.1),g.id)});
    assert.equal(g.ajar.p,0);assert.ok(!g.ajar.solid&&o.leaves.some(l=>l.solid));
    const u=g.ajar.x+g.ajar.way*g.ajar.length*.55;assert.ok(through(g,u,1,.3)&&through(g,u,-1,.3),g.id);
    t.unlet(g);run(t,9,away);assert.ok(g.leaves.every(l=>l.solid));t.reset();
  }
});
test('carts halt before a gate that is closing, and one that is in it goes on',()=>{
  const g=gateOf('piraeus'),o=g.openings[0],[x,z]=g.world(0,-6.2),[a,b]=g.world(0,-1);assert.ok(!haltsCart(x,z,g.sin,g.cos));g.shut=true;
  assert.ok(haltsCart(x,z,g.sin,g.cos));assert.ok(!haltsCart(x,z,-g.sin,-g.cos),'one that leaves');assert.ok(!haltsCart(a,b,g.sin,g.cos));assert.ok(g.cart>0);g.shut=false;g.cart=0;assert.ok(o);
});
test('the townspeople stop where the leaves cannot reach them, and whoever is between them walks out',()=>{
  // One who asks as folk-life.js does: a step is taken where nothing stands in the way.
  const walk=(g,u,v,way)=>{for(let i=0;i<200;i++){const [x,z]=g.world(u,v+way*.05);world.crowd={x,z};const h=world.resolveCapsule(x,z,heightAt(x,z),.27,1.6);world.crowd=null;if(h.hitCount)return v;v+=way*.05}return v};
  for(const g of all){const t=new Turning(),o=g.openings[0],u=o.mid+.3,far=o.z+o.reach;t.set(g,true,true);
    const a=walk(g,u,far+4,-1),b=walk(g,u,-5,1);assert.ok(!inWay(o,u,a)&&a<far+4,g.id+' from the city '+a);assert.ok(!inWay(o,u,b)&&b>-5,g.id+' from the country '+b);
    assert.ok(walk(g,u,o.z+1,1)>far+.5,g.id+' out to the city');assert.ok(walk(g,u,o.z+1,-1)<o.z-.6,g.id+' out to the country');t.reset();}
});

// ---- the talk ----
const lines=o=>typeof o==='string'?[o]:o&&typeof o==='object'?Object.values(o).flatMap(lines):[];
test('the words are short, plain and there are enough of them',()=>{
  for(const s of lines([guards,late,his,gateNames]))assert.ok(s.length<150&&!/[—']|undefined|okay|\bminutes?\b/.test(s),s);
  assert.ok(late.length>=8);assert.equal(new Set(late.map(l=>l.id)).size,late.length);
  assert.ok(lesson.text.split(/\s+/).length<=70);assert.ok(lesson.source&&packs.lessons.get('gate-keys')===lesson);
  assert.deepEqual(Object.keys(gateNames).sort(),HISTORIC_GATES.map(g=>g.id).sort());
  for(const g of Object.values(guards))for(const q of g.quiz)assert.equal(q.length,4);
});
test('whatever he says to a guard, he gets in, waits, or goes away; every way ends',()=>{
  for(const gate of ['dipylon','piraeus','acharnian','koile'])for(const obols of [0,3,40])for(const rank of [0,300])for(const barred of [false,true]){
    const {life}=lifeHost({plugins:[plugin]});life.begin();life.s.obols=obols;life.s.name={hill:rank};const own=JSON.stringify(life.s);
    let ends=new Set(),out=null;const make=()=>{life.host.state.life=JSON.parse(own);out=null;return scene(life,gate,{hour:21,slot:life.s.slot,barred,through:h=>out=h,wait:()=>out='wait'})};
    const w=ways(life,gate,{hour:21,slot:life.s.slot,barred});assert.deepEqual(w.slice(-2),['wait','leave']);assert.ok(w.length<=5);
    // Each walk of the talk plays a scene of its own.
    const first=make();for(const path of walks(first)){assert.ok(path.said.length<16);ends.add(path.said.at(-1).text)}
    assert.ok(ends.size>=(rank?3:3),gate);
  }
});
test('a coin pays for in and out of one night; it is dearer later and for a man who was caught twice',()=>{
  const {life}=lifeHost({plugins:[plugin]});life.begin();life.s.obols=20;const slot=life.s.slot,me=life.mine('gates');
  assert.equal(price(me,'other',dusk(slot)+.1,slot),2);assert.equal(price(me,'other',(dusk(slot)+4.2)%24,slot),4);me.caught.other=2;assert.equal(price(me,'other',dusk(slot)+.1,slot),3);
  assert.ok(!ways(life,'koile',{hour:21,slot}).includes('ask'),'he is not asked again');me.caught={};
  me.pass={night:slot,gate:'koile'};assert.deepEqual(ways(life,'koile',{hour:22,slot}),['pass']);assert.deepEqual(ways(life,'koile',{hour:5,slot:slot+1}),['pass'],'the same night');assert.ok(!ways(life,'koile',{hour:21,slot:slot+1}).includes('pass'));
  assert.equal(nightOf(2,slot),slot);assert.equal(nightOf(4.5,slot+1),slot);
  life.flags.gatefriend=true;assert.ok(trusted(life,'dipylon')&&!trusted(life,'piraeus'));
  assert.deepEqual(clean({pass:{night:'x'},late:['fish','no'],free:{a:'b',b:2}}),{...fresh(),late:['fish'],free:{b:2}});
});
test('ten nights in the gate yard, ten different pairs',()=>{const me=fresh(),seen=new Set();for(let n=0;n<late.length;n++)seen.add(company(me,n).id);assert.equal(seen.size,late.length);assert.ok(company(me,99))});

// ---- in the game ----
const near=g=>g.world(g.openings[0].mid,g.openings[0].z+2.5);
test('at dusk the horn, at night the guard, at first light an open gate',()=>{
  const g=gateOf('piraeus'),[x,z]=near(g),{host,life,said,offers}=lifeHost({plugins:[plugin],lessons:packs.lessons,at:{x,z}}),heard=[],hear=d=>heard.push(d.text);on('life:gate',hear);
  life.begin();const end=dusk(life.s.slot),go=(h,sec=.25)=>{host.setHour(h);life.update(sec);life.notice({...host.pos,hour:host.hour()})},live=sec=>{for(let i=0;i<sec*60;i++)life.update(1/60)};
  for(let h=end-1;h<end;h+=.05)go(h);assert.deepEqual(heard,['Last call at the gates.']);assert.ok(!g.shut&&!offers().length);
  go(end+.01);assert.ok(g.shut);[host.pos.x,host.pos.z]=g.world(0,g.openings[0].z+g.openings[0].reach+1.6);live(12);go(end+.1);assert.ok(g.leaves.every(l=>l.p===1)&&g.openings[0].bar===1);assert.ok(life.s.lessons.includes('gate-keys'));
  assert.ok(!offers().length||offers()[0].id==='gate:piraeus');[host.pos.x,host.pos.z]=near(g);go(end+.12);assert.equal(offers()[0].text,'Speak to the guard');assert.equal(offers()[0].more[0].text,'Wait until first light');
  // Paid, he goes through, and it shuts behind him.
  life.mine('gates').pass={night:life.s.slot,gate:'piraeus'};offers()[0].act();assert.ok(said.at(-1).includes(guards.piraeus.pass.slice(0,8)));live(9);assert.equal(g.ajar.p,0);
  [host.pos.x,host.pos.z]=g.world(0,-4);go(end+.2);live(10);assert.ok(!g.ajar&&g.leaves.every(l=>l.p===1),'shut behind him');
  [host.pos.x,host.pos.z]=g.world(0,-14);go(end+.22);[host.pos.x,host.pos.z]=g.world(0,-4);go(end+.24);assert.ok(g.ajar,'it opens again for him that night');
  go(4.5);go(DAWN+.1);live(10);assert.ok(!g.shut&&g.leaves.every(l=>l.p===0&&!l.solid));life.stop();off('life:gate',hear);
});
test('Gentle: he is let through with a remark. Nothing: the gates stay open',()=>{
  const g=gateOf('acharnian'),[x,z]=near(g),{host,life,said,offers}=lifeHost({plugins:[plugin],at:{x,z}});life.begin();host.settings.pressure='off';const go=h=>{host.setHour(h);life.update(.1);life.notice({...host.pos,hour:h});for(let i=0;i<900;i++)life.update(1/60)};
  go(22);assert.ok(!g.shut);assert.equal(plugin.bars([0,-3000],life),null);host.settings.pressure='gentle';[host.pos.x,host.pos.z]=g.world(0,g.openings[0].z+g.openings[0].reach+1.6);go(22.1);assert.ok(g.shut);[host.pos.x,host.pos.z]=near(g);go(22.12);offers()[0].act();assert.ok(said.at(-1).startsWith('“Shut.'));assert.ok(g.ajar);life.stop();assert.ok(all.every(g=>!g.shut));
});
test('no step of any errand is out of reach at night, and none waits for an hour behind a shut gate without a word',()=>{
  const {host,life}=lifeHost({plugins:[plugin]});life.begin();const list=[];
  for(const q of [...story,...packs.quests]){let was=null;
    for(const s of q.steps){const p=s.at??s.options?.[0]?.at;if(!p||s.jump||s.auto==='ride'){was=p??null;continue}const now=cityside(p[0],p[1]);
      if(was&&cityside(was[0],was[1])!==now){
        list.push(q.id+'/'+s.id);
        // From where the last step left him, at midnight: a gate to go to, on his own side, and there always waiting.
        host.pos.x=was[0];host.pos.z=was[1];host.setHour(23.9);const w=plugin.bars(p,life);assert.ok(w&&cityside(...w.at)===cityside(was[0],was[1]),q.id+'/'+s.id);
        assert.ok(ways(life,w.id,{hour:23.9,slot:life.s.slot,barred:true}).includes('wait'));
        if(s.hour!=null&&!s.meanwhile)for(let m=0;m<12;m++)assert.ok(!shut(s.hour,m*6),q.id+'/'+s.id+' at '+s.hour);
        if(q.days)assert.ok(q.days>=1);
      }
      was=p;
    }}
  assert.ok(list.length>=12,list.join(' '));host.setHour(12);assert.equal(plugin.bars([0,-3000],life),null);life.stop();
});
test('round the fire each of the three is seen from the front, all three at the beginning, and no lens stands in a wall or in a lap',()=>{
  const ids=['lykos','g-late-a','g-late-b'],off=a=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));let seen=0,wanted=0;
  for(const out of [1.3,1.75])for(const a0 of [0,1,2,3,4,5])for(const [b,c] of [[2.1,-2.1],[1.6,-2.4],[2.9,1.2]])for(const wall of [null,2.6,2.0]){
    const fx=100,fz=-50,p=a=>[fx+Math.sin(a0+a)*out,fz+Math.cos(a0+a)*out],[x,z]=p(0),spot={x,z,fx,fz,seats:[p(b),p(c)]};
    // A house wall on the far side of the fire, seen from him, or none.
    const depth=(x,z)=>-((x-fx)*Math.sin(a0)+(z-fz)*Math.cos(a0)),clear=(x,z,r)=>wall===null||depth(x,z)<wall-r,open=(a,b)=>{const d=depth(b.x,b.z),e=depth(a.x,a.z);return wall===null||d<wall?1:(wall-e)/(d-e)};
    const R=hearth(spot,{clear,open}),head=id=>({x:R.places[id].at[0],y:.82,z:R.places[id].at[1],yaw:R.places[id].yaw}),talk={game:{cast:{ground:()=>0}},_eyes:head};
    assert.equal(R.begins,'ground');assert.ok(Math.hypot(R.lykos[0]-x,R.lykos[1]-z)<.01,'he sits where there is room');
    for(const id of ids){wanted++;if(!R.faces[id])continue;seen++;const f=R.view(id,talk),h=head(id);
      assert.ok(clear(f.eye.x,f.eye.z,.2),'in the wall');for(const o of ids){const q=head(o);assert.ok(Math.hypot(q.x-f.eye.x,q.z-f.eye.z)>.7,id+' from the lap of '+o)}
      assert.ok(off(Math.atan2(f.eye.x-h.x,f.eye.z-h.z)-h.yaw)<1,id+' is seen from behind');assert.ok(f.fov>=20&&f.fov<=36)}
    const w=R.view('two',talk),ax=w.aim.x-w.eye.x,az=w.aim.z-w.eye.z,half=Math.tan(w.fov*Math.PI/360)*1.6;assert.ok(clear(w.eye.x,w.eye.z,.2));
    for(const id of ids){const h=head(id),x=h.x-w.eye.x,z=h.z-w.eye.z,l=Math.hypot(ax,az),deep=(x*ax+z*az)/l,side=(x*az-z*ax)/l;assert.ok(deep>.6&&Math.abs(side/deep)<half,id+' is not in the first picture')}
  }
  assert.ok(seen/wanted>.9,'faces: '+seen+' of '+wanted);
});
test('without a fire nobody talks of one, and at night nobody says good day',()=>{
  assert.match(slept[0],/fire/);for(const t of slept.slice(1))assert.doesNotMatch(t,/fire/);
  assert.doesNotMatch(JSON.stringify([late,Object.values(guards).map(g=>g.bye)]),/fire/);
  const at=h=>farewell({host:{hour:()=>h}});assert.equal(at(10),'Good day.');assert.equal(at(22),'Good night.');assert.equal(at(2),'Good night.');assert.equal(farewell({host:{}}),'Good day.');
});
test('for three latecomers there is room on the ground, or nobody sits down at all',()=>{
  const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),three=s=>[[s.x,s.z],...s.seats],F=[40,-20];
  const apart=s=>{const [a,b,c]=three(s);return Math.min(gap(a,b),gap(b,c),gap(a,c))};
  assert.ok(apart(circle(F))>1.8,'they sit well apart where there is room');
  // Half of it a wall: then closer together, and nobody in it.
  const half=circle(F,{clear:(x,z,r=.4)=>z>F[1]-r*.2});assert.ok(half);assert.ok(apart(half)>=1);for(const [,z] of three(half))assert.ok(z>F[1]-.1);
  // Something stands between the middle and one side: nobody sits behind it.
  const board=circle(F,{open:a=>a.x<F[0]?0:1});assert.ok(board);assert.ok(apart(board)>=1);for(const [x] of three(board))assert.ok(x>=F[0]-1e-9,'behind the notice-board');
  // The edge of a road, a step higher: all of them on the same side of it.
  const step=circle(F,{ground:x=>x>F[0]+.6?.4:0});assert.ok(three(step).every(([x])=>x<=F[0]+.6));
  assert.equal(circle(F,{clear:(x,z)=>gap([x,z],[F[0]+1.3,F[1]])<.5}),null,'one place is not enough for three');
});
test('beside a notice-board all of them see the fire and each other, and the first picture shows them all',()=>{
  const F=[10,5],cut=(a,b,c,d)=>{const s=(p,q,r)=>Math.sign((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]));return s(a,b,c)!==s(a,b,d)&&s(c,d,a)!==s(c,d,b)};
  for(let i=0;i<16;i++)for(const [far,turn] of [[1.5,0],[2.1,0],[2.1,.7],[2.6,.4]]){
    // The board stands so far from the fire, its face to it or a little aside.
    const a=i*Math.PI/8,m=[F[0]+Math.sin(a)*far,F[1]+Math.cos(a)*far],w=[Math.cos(a+turn)*.8,-Math.sin(a+turn)*.8],ends=[[m[0]-w[0],m[1]-w[1]],[m[0]+w[0],m[1]+w[1]]];
    const open=(p,q)=>cut([p.x,p.z],[q.x,q.z],...ends)?.5:1,near=(x,z)=>{const t=Math.max(-1,Math.min(1,((x-m[0])*w[0]+(z-m[1])*w[1])/.64));return Math.hypot(x-m[0]-w[0]*t,z-m[1]-w[1]*t)},clear=(x,z,r=.4)=>near(x,z)>r+.1;
    const s=circle(F,{out:1.75,clear,open});assert.ok(s,'no room beside a board');const R=hearth(s,{clear,open}),n=i+'/'+far,P=['lykos','g-late-a','g-late-b','mikon'].map(id=>R.places[id]?.at);
    for(const [j,p] of P.entries())if(p){assert.equal(open({x:p[0],z:p[1]},{x:F[0],z:F[1]}),1,n);for(const q of P.slice(j+1))if(q)assert.equal(open({x:p[0],z:p[1]},{x:q[0],z:q[1]}),1,n+': one sits behind the board')}
    const e=R.view('two',{game:{cast:{ground:()=>0}},_eyes:id=>({x:R.places[id].at[0],y:.82,z:R.places[id].at[1]})}).eye;for(const p of P)if(p)assert.equal(open({x:e.x,z:e.z},{x:p[0],z:p[1]}),1,n+': the board stands before one of them');
  }
});

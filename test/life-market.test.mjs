// Prices, sellers, bargaining, bad coin and the pages of the market.
import test from 'node:test';
import assert from 'node:assert/strict';
import {goods} from '../src/life/goods.js';
import {slot,START} from '../src/life/calendar.js';
import {priceAt,takings,glut,ease,lot,events,siege,coming,group} from '../src/life/market/prices.js';
import {sellers,byId,tables,stock,open,faultsOf,BEST} from '../src/life/market/sellers.js';
import {begin,argue,walk,worth,kinds,FLOOR,CEIL,better} from '../src/life/market/haggle.js';
import {strike,tray,among,SINCE,agio,inCopper} from '../src/life/market/coins.js';
import {mark,marked} from '../src/life/market/marks.js';
import {Prices} from '../src/life/market/state.js';
import market from '../src/life/market/index.js';
import {stall} from '../src/life/market/stall-page.js';
import {satchel} from '../src/life/market/satchel-page.js';
import {Coins,grade} from '../src/life/market/works/coins.js';
import {people} from '../src/life/people/index.js';
import {markup,order} from '../src/life/people/standing.js';
import {die,dies,flan,shine} from '../src/life/market/metal.js';
import {counterCheeks,stripedStalls,agoraCounters,counterObstacles,stripedObstacles} from '../src/city/market-pitches.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import * as pack from '../src/game/pack-market.js';
import {faults,Quests} from '../src/game/quests.js';
import {walks} from '../src/game/talk-script.js';
import {all,clashes} from '../src/game/packs.js';
import {quests as story} from '../src/game/story-acts.js';
import {fresh} from '../src/game/save.js';
import {lifeHost} from './support/life-host.mjs';
import {prepareWorld} from '../tools/city-geometry.mjs';
globalThis.document??={activeElement:null};
const END=slot('Skirophorion',1,1),host=(o={})=>{const x=lifeHost({plugins:[market],lessons:all.lessons,...o});x.life.begin();return x};
const buttons=page=>page.el.all(k=>k.tag==='button'&&!k.props.disabled),press=(page,re)=>{const b=buttons(page).find(b=>re.test(b.text+' '+(b.props['aria-label']??'')));assert.ok(b,'no button '+re+' among '+buttons(page).map(b=>b.text).join(' | '));b.click();return b};

test('every thing has a drawing, a unit and a word, and every seller sells what exists',()=>{
  for(const [id,g] of Object.entries(goods)){assert.ok(marked(id)&&(mark(id).includes('<svg')||/^bad/.test(id)),id);assert.ok(g.name&&g.greek&&g.unit&&g.text&&g.price>=0&&g.weight>=0,id);assert.doesNotMatch(g.text,/[—!']/)}
  assert.ok(sellers.length>=18&&sellers.length<=25,sellers.length+' sellers');assert.equal(byId.size,sellers.length);
  for(const s of sellers){
    for(const id of Object.keys(s.sells))assert.ok(goods[id],s.id+' '+id);for(const [id,r] of Object.entries(s.buys))assert.ok(goods[id]&&r<=BEST,s.id+' '+id);
    assert.ok(s.greet.length>=2&&s.talk.length===3&&s.regular&&s.yes&&s.no&&s.hurt,s.id);assert.ok(s.hours[0]<s.hours[1]);assert.ok(s.patience>=2&&s.patience<=5);
    for(const k of [...s.likes,...s.sore])assert.ok(kinds[k],s.id+' '+k);
    for(const t of [...s.greet,...s.talk,s.regular,s.yes,s.no,s.hurt])assert.doesNotMatch(t,/[—!']/,t);
  }
  // Everything he needs to eat and build can be had somewhere.
  for(const id of ['barley','bread','oil','brick','tiles','timber','lime','nails','hen','goat','cutting','cloak','basket','stool','chest'])assert.ok(sellers.some(s=>s.sells[id]),id);
  for(const id of Object.keys(group))assert.ok(goods[id],id);for(const e of events)for(const id of Object.keys(e.goods))assert.ok(goods[id],e.id+' '+id);for(const id of Object.keys(faultsOf))assert.ok(goods[id],id);
});
test('prices breathe with season, news and siege, and are the same whenever one asks',()=>{
  for(const id of Object.keys(goods))for(let s=START;s<END;s++){const p=priceAt(id,s);assert.ok(p===0&&!goods[id].price||p>=.5&&p<=goods[id].price*5,id+' '+s+' '+p);assert.equal(p,priceAt(id,s))}
  const summer=priceAt('barley',START),winter=priceAt('barley',slot('Gamelion',1)),hunger=priceAt('barley',slot('Elaphebolion',1,1));
  assert.ok(winter>=summer*1.4&&hunger>=summer*4,[summer,winter,hunger].join());assert.ok(!siege(slot('Boedromion',30,1))&&siege(slot('Maimakterion',1,1)));
  assert.ok(priceAt('cloak',slot('Gamelion',12,1))<priceAt('cloak',START)*.7,'in a siege nobody buys cloaks');assert.ok(priceAt('wheat',START,{place:'port'})<priceAt('wheat',START));
  assert.ok(events.filter(e=>e.soon).every(e=>coming(e.from-1).includes(e)));
});
test('the second identical load brings a third less, and it takes days to be forgotten',()=>{
  for(const id of ['saltfish','papyrus','oil','barley']){const n=lot(id),a=takings(id,n*4,60,{ratio:1,sold:{}}),one=takings(id,n*3,60,{ratio:1}),q={[id]:n};assert.ok(a>one);const x=priceAt(id,60)*n;assert.ok(Math.abs(takings(id,n,60,{ratio:1,sold:q})-x*2/3)<=1,id);assert.equal(glut(id,n),2/3)}
  let n=12,d=0;while(n){n=ease(n);d++}assert.ok(d>=3&&d<=6);
});
test('nobody can buy from one man and sell to the next at a gain in the same place on the same day',()=>{
  const {life,host:h}=host();h.setHour(9);
  for(let s=START;s<END;s+=1){life.s.slot=s;for(const hour of [9,14]){h.setHour(hour);for(const place of ['city','port'])for(const id of Object.keys(goods)){
    const here=sellers.filter(x=>(x.place??'city')===place&&open(x,hour)),buy=here.filter(x=>x.sells[id]),take=here.filter(x=>x.buys[id]);
    for(const b of buy)for(const t of take)for(const n of [1,2,lot(id)]){const cost=b.deals==='fixed'?life.market.cost(b,id,n):Math.ceil(life.market.cost(b,id,n)*FLOOR-1e-6),got=Math.floor(life.market.give(t,id,n)*CEIL+1e-6);
      // Flowers and fish at closing time are cheap because nobody takes them any more.
      if(life.market.late(b,id))continue;assert.ok(got<=cost,`${id} ${s} ${b.id}->${t.id} ${n}: ${cost} -> ${got}`)}}}}
});
test('bargaining takes three to five exchanges, has a floor, and always leaves the fair price',()=>{
  for(const s of sellers)for(const mode of ['buy','sell'])for(const fair of [6,24,120]){
    const g=begin({fair,seller:s,skill:4,mode});assert.ok(mode==='buy'?g.ask>fair:g.ask<fair);let n=0;
    for(const k of [...s.likes,'quiet','plain','harbour','rival'])if(!g.over){argue(g,k);n++}
    assert.ok(n>=2&&n<=7,s.id+' '+n);assert.ok(mode==='buy'?g.ask>=Math.floor(fair*FLOOR):g.ask<=Math.ceil(fair*CEIL),s.id+' '+g.ask);assert.ok(better(g)||fair<=24,s.id+' '+mode+' '+fair+' '+g.ask);
    // Only grumbling does not beat the fair price.
    const p=begin({fair:120,seller:s,skill:0,mode});for(let i=0;i<6;i++)argue(p,'plain');assert.ok(!better(p),s.id+' gives in to grumbling');
  }
  const g=begin({fair:30,seller:byId.get('kittos')});argue(g,'quiet');const was=g.ask;assert.equal(walk(g).how,'called');assert.ok(g.ask<was);assert.equal(walk(g).how,'gone');assert.ok(g.left);assert.ok(!worth(begin({fair:3,seller:byId.get('kittos')})));
});
test('bad coin comes with the winter, and the scales are never wrong about it',()=>{
  for(let i=0;i<300;i++){assert.equal(among(60,SINCE-1,'x',i),null);const b=strike('a'+i,'bad'),g=strike('b'+i,'good'),f=strike('c'+i,'foreign');assert.ok(b.grams<14.7&&g.grams>16.6&&f.grams>16.6);assert.ok(!g.edge&&!f.edge&&b.ring!=='long'&&f.style===1)}
  const n=Array.from({length:400},(_,i)=>among(60,SINCE+3,'x',i)).filter(Boolean).length;assert.ok(n>50&&n<200,n);
  for(let i=0;i<40;i++){const t=tray('t'+i);assert.equal(t.length,12);assert.ok(t.filter(c=>c.kind==='bad').length>=3&&t.some(c=>c.kind==='foreign')&&t.some(c=>c.kind==='good'))}
  assert.ok(grade(12,12,40)===1&&grade(12,12,300)>.8&&grade(6,12,40)<.55&&grade(12,12,900,true)===1);
});
test('coppers are taken in the city and not at the harbour, and changing them is no way to grow rich',()=>{
  const {life}=host(),M=life.market;life.s.slot=SINCE+2;life.give({obols:48});M.mine.copper=30;assert.equal(M.silver,18);
  assert.ok(M.canPay(byId.get('plangon'),40)&&!M.canPay(byId.get('parmenon'),24));
  M.buy(byId.get('kallisto'),'barley',2,8);assert.equal(M.copper,22);life.purse.pay(30,'rent');assert.equal(M.copper,10);
  for(let s=SINCE;s<END;s++){life.s.slot=s;assert.ok(BEST*CEIL*(1+(1-inCopper(s))*agio(s))<1,'a circle through silver and copper at '+s);
    life.s.obols=600;M.mine.copper=0;for(let i=0;i<6;i++){M.change('copper',300);M.change('silver',999)}assert.ok(life.purse.obols<=600)}
});
test('a counter can be used from the first press to the last',()=>{
  const {life,host:h,go,offers}=host();life.give({obols:90});const s=byId.get('smikros');go(s.at[0],s.at[1]+2);h.setHour(9);
  assert.match(offers()[0].text,/Buy/);offers()[0].act();press(life.screen,/Put it away/);assert.ok(life.mine('market').owl&&life.s.lessons.includes('m-owl'));
  let p=life.screen;press(p,/Jug,/);press(p,/^Pay/);assert.equal(life.satchel.count('jug'),1);assert.equal(life.purse.obols,87);press(p,/Back to/);
  press(p,/The usual/);assert.equal(life.satchel.count('jug'),2);press(p,/Back to/);
  press(p,/Water jar/);const plus=()=>p.el.find(k=>k.cls?.includes('plus'));plus().click();plus().click();assert.equal(p.view().n,3);press(p,/Talk about/);let n=0;while(!p.view().g.over&&!p.view().g.left&&n++<9){const b=p.el.find(k=>k.cls?.includes('argue'));b.kids[0].click()}
  assert.ok(n>=2);press(p,/^Pay|usual price/);assert.ok(life.satchel.count('jar')>=1);
  // and the other way round
  press(p,/Back to/);press(p,/gives/);press(p,/^Take/);assert.ok(life.mine('market').glut.city);life.close();
  h.setHour(22);const o=offers()[0];assert.match(o.text,/empty/);o.act();assert.match(h.said.at(-1),/packs up/);
});
test('every seller’s page opens on every kind of day, and so does the satchel',()=>{
  const {life,host:h,go}=host();life.give({obols:400,goods:{cup:2,oil:1,fish:1,badowl:1},stash:{barley:3}});life.mine('market').owl=true;h.state.items.push('ring','m-cord');
  for(const s of [START,SINCE+3,slot('Anthesterion',12,1)])for(const m of sellers){life.s.slot=s;h.setHour(m.hours[0]+1);go(m.at[0],m.at[1]);const p=stall(life,m);
    for(const id of Object.keys(m.sells))if(life.market.left(m,id)){p.choose(id,'buy');assert.ok(p.el.text.length>40);assert.doesNotMatch(p.el.text,/undefined|NaN|null/)}life.close()}
  const p=satchel(life);assert.doesNotMatch(p.el.text,/undefined|NaN/);press(p,/^ *Fish|Small fish/);press(p,/^Eat/);assert.ok(!life.satchel.has('fish'));press(p,/Black cup/);press(p,/Who wants/);assert.match(p.el.text,/Smikros/);press(p,/^Back/);press(p,/Put one down/);assert.equal(life.satchel.count('cup'),1);
  press(p,/A cord with/);assert.match(p.el.text,/Not for sale/);life.close();
});
test('a short measure can be proved, and a false coin that is passed on comes back as a story',()=>{
  const {life,host:h,go,offers}=host();life.give({obols:200});life.mine('market').owl=true;const M=life.market,s=byId.get('kallisto');h.setHour(9);
  while(!(life.s.slot*7+s.id.length*3)%4===1||((life.s.slot*7+s.id.length*3)%4!==1))life.s.slot++;
  M.buy(s,'barley',2,4);assert.equal(M.mine.pinch.length,1);go(...tables.bronze.at);offers()[0].act();press(life.screen,/Pour/);assert.ok(M.mine.pinch[0].sure);life.close();
  assert.ok(M.arguments(s,'beans',1,'buy').some(([k])=>k==='proof'));go(...tables.officers.at);offers()[0].act();press(life.screen,/Report/);assert.equal(M.mine.pinch.length,0);assert.ok(M.cold(s));life.close();
  life.s.slot=SINCE+2;life.satchel.add('badowl',1);const o=byId.get('oil')??byId.get('moschion');let ok=false;for(let i=0;i<20&&!ok;i++)ok=M.pass(o,'badowl');assert.ok(ok);const name=life.name.of('market');life.dawn();life.dawn();life.dawn();
  assert.ok(life.name.of('market')<name);assert.ok(life.s.news.some(n=>n.id.startsWith('badcoin')));assert.match(M.hello(o),/false|bronze/i);
});
test('the tester’s tray is played with keys, pad and fingers, and pays once a day',()=>{
  const {life}=host();let score;const w=new Coins(life,{seed:'x'},s=>score=s);w.begin();
  for(let i=0;i<12;i++){w.key({code:'KeyE',preventDefault(){}});w.act('weigh');w.act({good:'keep',bad:'cut',foreign:'back'}[w.now.kind]);for(let t=0;t<30;t++)w.update(.1)}
  assert.ok(score>.95,score);const v=new Coins(life,{seed:'x'},s=>score=s);v.begin();v.pad('close_modal');assert.equal(score,null);
});
test('the seven matters can be asked for, refused, finished by every way, and say what is known',()=>{
  assert.deepEqual(clashes(),[]);assert.deepEqual(faults(pack.quests,pack.scenes),[]);assert.equal(pack.asks.length,pack.quests.length);
  for(const [id,s] of Object.entries(pack.scenes)){for(const w of walks(s))for(const b of w.said)if(b.who)assert.ok(s.who.includes(b.who)&&(b.who==='lykos'||pack.people[b.who]),id+' '+b.who);assert.ok(pack.cast.some(c=>c.id===s.who[0]),id+' has nobody there')}
  for(const a of pack.asks){const ends=[...walks(pack.scenes[a.scene])].map(w=>w.flags[a.flag]);assert.ok(ends.includes('no')&&ends.some(e=>e!=='no'),a.scene)}
  for(const q of pack.quests){assert.ok(pack.lessons[q.lesson]&&pack.evidence[q.id].known.length&&pack.evidence[q.id].ours,q.id);assert.ok(q.steps.at(-1).note);for(const s of q.steps)for(const i of [s.gives??[],s.item??[]].flat())assert.ok(pack.things[i]&&pack.drawings[i],i)}
  for(const [k,l] of Object.entries(pack.lessons)){assert.ok(l.text.split(/\s+/).length<=70,k);assert.ok(['attested','inferred','disputed'].includes(l.sure)&&l.source)}
  const words=o=>typeof o==='string'?[o]:o&&typeof o==='object'?Object.values(o).flatMap(words):[];
  for(const t of words([pack.scenes,pack.quests,pack.echoes,pack.lessons,pack.evidence]))assert.ok(!/[—!']|undefined/.test(t)&&t.length<=330,t);
  for(const q of pack.quests)for(let n=0;n<3;n++){
    const x=lifeHost({plugins:[market],quests:[...story,...pack.quests],lessons:all.lessons});x.life.begin();x.life.s.slot=SINCE;x.life.give({obols:60});const Q=x.quests,st=x.state,ask=pack.asks.find(a=>a.side===q.id),yes=[...walks(pack.scenes[ask.scene])].map(w=>w.flags).filter(f=>f[ask.flag]!=='no');
    Object.assign(st.flags,yes[n%yes.length]);assert.ok(Q.start(q.id));let guard=0;
    while(!Q.done(q.id)){assert.ok(guard++<30,q.id+' stuck');const s=Q.step(q);if(s.do==='talk'){const w=[...walks(pack.scenes[s.scene],st.flags)];Object.assign(st.flags,(w[n]??w[0]).flags);Q.did('talk',s.scene)}else if(s.do==='life')assert.ok(Q.tick({x:0,z:0,hour:9}),q.id+'/'+s.id);else assert.ok(Q.did(s.do,s.work??s.thing,s.work?1:undefined),q.id+'/'+s.id)}
    assert.deepEqual(st.items,[],q.id+' leaves things');assert.ok(x.life.s.lessons.includes(q.lesson));
    // Three people speak of it later.
    const flag=Object.keys(st.flags).find(k=>pack.echoes.some(e=>e.flag===k));assert.ok(flag,q.id);assert.ok(pack.echoes.filter(e=>e.flag===flag&&(!e.is||e.is===st.flags[flag])).length>=3,q.id+' '+st.flags[flag]);
  }
});
test('what the market remembers survives a save, and a broken one does no harm',()=>{
  for(const bad of [null,'x',[],{glut:3,seen:{cup:{smikros:'x'}},down:[{id:'cup'}],passed:[null],bad:['x'],day:{smikros:null},usual:{smikros:['gold',1]}}])assert.doesNotThrow(()=>{const s=Prices.clean(bad);assert.deepEqual(s.bad,[]);assert.deepEqual(s.down,[])});
  const {life}=host();life.give({obols:99});const M=life.market;M.visit(byId.get('smikros'));M.buy(byId.get('smikros'),'cup',2,4);M.sell(byId.get('nannion'),'cup',1,1);M.mine.usual.smikros=['cup',2];const j=JSON.parse(JSON.stringify(M.mine));assert.deepEqual(Prices.clean(j),j);
});
test('every seller and everybody in the seven matters stands on open ground and can be reached',async()=>{
  const {world}=await prepareWorld(),hit=(x,z,r)=>{const y=heightAt(x,z);return world.resolveCapsule(x,z,y,r,1.75,null).hitCount},wrong=[];
  const reach=(id,[x,z])=>{for(let i=0;i<60;i++){const a=i*2.39996,r=.7+2.4*(i/60);if(!hit(x+Math.cos(a)*r,z+Math.sin(a)*r,.35))return}wrong.push(id+' cannot be reached')};
  for(const c of pack.cast){if(!sellers.some(s=>'m-'+s.id===c.id)&&!/stephanos|leukon|officer/.test(c.id)&&hit(...c.at,.2))wrong.push(c.id+' stands in something');reach(c.id,c.at)}
  for(const [id,p] of Object.entries(pack.spots))reach(id,p);reach('bronze',tables.bronze.at);assert.deepEqual(wrong,[]);
});

test('how he stands moves the first word and nothing else; who is not wanted gets a thumb in the measure',()=>{
  const seller={patience:4,likes:[],sore:[]},at=k=>begin({fair:40,seller,manner:markup(k)});
  assert.ok(at('great').ask<at('liked').ask&&at('liked').ask<at('known').ask&&at('known').ask<at('cold').ask);
  for(const k of order){assert.equal(at(k).end,at('known').end);assert.equal(at(k).fair,40);assert.ok(at(k).ask>40&&at(k).ask<40*1.6)}
  const x=lifeHost({plugins:[market,people],lessons:all.lessons}),{life}=x;life.begin();life.mine('market').owl=true;life.give({obols:200});const M=life.market,s=[...byId.values()].find(s=>s.sells.barley&&s.place!=='port');
  assert.ok(s);assert.ok(!M.spite(s));life.name.add('market',70);assert.equal(M.standing(s),'great');let p=stall(life,s);p.choose('barley','buy');for(let i=0;i<6;i++)p.inner.find(k=>k.cls?.includes('plus')).click();press(p,/Talk about/);assert.match(p.inner.text,/For you|because it is you|took something off/);life.close();
  const was=people.standing;try{people.standing=()=>'cold';while(!M.spite(s))life.s.slot++;p=stall(life,s);p.choose('barley','buy');press(p,/^Pay/);assert.match(p.inner.text,/thumb on the inside/);assert.equal(M.mine.pinch.length,1);const had=life.purse.obols;press(p,/Show me the measure/);assert.ok(life.purse.obols>had&&!M.mine.pinch.length);assert.doesNotMatch(p.inner.text,/thumb on the inside/)}finally{people.standing=was}
});
test('coins are struck: every die has relief, a plated coin shows red, a cut goes deep, small ones are cheap',()=>{
  for(const k of dies){const H=die(k).H;let top=0;for(const v of H)top=Math.max(top,v);assert.ok(top>.2&&top<.6&&!H.some(Number.isNaN),k)}
  const red=c=>flan('owl',88,c).T.reduce((n,t)=>n+(t===2||t===3),0);assert.equal(red({seed:1}),0);assert.ok(red({seed:1,edge:true})>150);assert.ok(red({seed:1,cut:true,kind:'bad'})>100);assert.equal(red({seed:1,cut:true}),0);
  const f=flan('head',88,{seed:3}),sum=l=>shine(f,new Uint8ClampedArray(88*88*4),...l).reduce((a,b)=>a+b,0);assert.notEqual(sum([-.6,-.6]),sum([.6,.2]));
  assert.deepEqual([...flan('owl',44,{seed:9}).O],[...flan('owl',44,{seed:9}).O]);
});

test('boards have cheeks: nobody sticks between a front post and the board',()=>{
  assert.equal(counterCheeks.length,(stripedStalls.length+agoraCounters.length)*6);
  const world=new AthensCollisionWorld();world.populateStreetObstacles({marketStalls:[...counterObstacles,...stripedObstacles],cheeks:counterCheeks});
  for(const s of stripedStalls)for(const i of [-1,1]){
    const c=Math.cos(s.ry),n=Math.sin(s.ry),v=.12+s.d*.52*.45+.39,p=u=>[s.x+c*u+n*v,s.z-n*u+c*v];let [x,z]=p(0);const [a,b]=p(i*(s.w/2+1.5));
    for(let k=0;k<300;k++){const d=Math.hypot(a-x,b-z);if(d<.8)break;const r=world.resolveCapsule(x+(a-x)/d*.03,z+(b-z)/d*.03,heightAt(x,z),.38);x=r.x;z=r.z}
    assert.ok(Math.hypot(a-x,b-z)<.8,s.x+' '+i);
  }
});

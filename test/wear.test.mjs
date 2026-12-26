// His clothes in his life (src/life/wear): owned, tried on, paid for, worn, washed, dyed, given, pledged, kept
// through old saves; and what the street says about them. The numbers of what he earns are in wear-pace.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {lifeHost} from './support/life-host.mjs';
import {wear as plugin,gifts,deals,wets,WOOL,RETURNED} from '../src/life/wear/index.js';
import {wear,byId,START,GIVEN,PICTURE,places} from '../src/life/wear/catalogue.js';
import {Wardrobe,GOODS,folded,inSeason} from '../src/life/wear/state.js';
import {dealers,sellerOf,stockOf,railOf,promised,askOf,spotOf,says,spoken,thinks} from '../src/life/wear/shops.js';
import {garment} from '../src/life/wear/drawings.js';
import {lessons} from '../src/life/wear/lessons.js';
import {impression,wearLines} from '../src/life/wear/words.js';
import {parse,choose,lines} from '../src/life/people/rules.js';
import {fitting} from '../src/life/wear/fitting.js';
import {clothes,BARE} from '../src/life/wear/wardrobe-page.js';
import home from '../src/life/home/index.js';
import {fresh} from '../src/game/save.js';
import {stall} from '../src/life/market/stall-page.js';
import {satchel} from '../src/life/market/satchel-page.js';
import {sellers,byId as stalls} from '../src/life/market/sellers.js';
import {byId as folk} from '../src/life/people/neighbours.js';
import market from '../src/life/market/index.js';
import {dues} from '../src/life/dues/index.js';
import {packs} from '../src/game/packs.js';
import {all} from '../src/game/packs.js';
import {slot} from '../src/life/calendar.js';
import {goods} from '../src/life/goods.js';
import {canDraw} from '../src/game/hero-wear.js';
import {due,tell} from '../src/life/wear/moment.js';

globalThis.document??={activeElement:null};
const start=(o={})=>{const x=lifeHost({plugins:[market,plugin,...o.more??[]],lessons:new Map(Object.entries(lessons)),...o});x.life.begin();x.host.setHour(10);if(o.slot)x.life.s.slot=o.slot;x.life.s.obols=o.obols??300;return {...x,W:x.life.wear}};
const press=(page,t)=>{const b=page.el.find(k=>k.tag==='button'&&!k.props.disabled&&((k.props['aria-label']??'').startsWith(t)||k.text.trim().startsWith(t)));assert.ok(b,'no button '+t+' in: '+page.el.all(k=>k.tag==='button').map(b=>b.props['aria-label']??b.text).join(' | '));b.click()};

test('he starts in the brown sack with a cord and nothing over it, and owns no more than that',()=>{
  const {W}=start();assert.deepEqual(W.on,START);assert.equal(W.on.tunic,'t-sack');assert.equal(W.on.mantle,null);assert.equal(W.on.hand,null);
  for(const id of GIVEN)assert.ok(W.owns(id),id);assert.equal(W.list().length,GIVEN.length);
});
test('everything can be had: from somebody who stands somewhere, or as a gift that names the giver',()=>{
  for(const w of wear){
    for(const f of w.from){const s=sellerOf(f);assert.ok(s,w.id+' from '+f);assert.ok(s.place==='port'||stalls.has(f)||spotOf(f,10),f+' stands nowhere');// By seller and kind of piece: Dexias once told him to walk to the corner in a belt.
      const l=spoken(f,w.place);assert.ok(l&&l.hold.length>=2&&l.try.length>=2&&l.off.length>=1&&l.keep.length>=2,f+' has nothing to say about a thing for the '+w.place);assert.equal(says(f,w.place,'keep',3),l.keep[1]);assert.ok(askOf(w,s,8)>0)}
    if(w.gift)assert.ok(gifts.some(g=>g.id===w.id)||w.id==='m-lent'||packs.some(p=>p.quests?.some(q=>q.reward?.garment===w.id)),w.id+' is never given');
    if(!GIVEN.includes(w.id))assert.ok(thinks[w.id]||w.words,w.id);
    assert.ok(w.known&&['attested','inferred','ours'].includes(w.known[0])&&w.known[1].length>20,w.id+' has no note');
    const svg=garment(w.id,{dust:.6,wear:.7,mends:3,salt:.4});assert.match(svg,/^<svg[^>]*viewBox/);assert.ok(!/NaN|undefined/.test(svg),w.id);
  }
  for(const g of gifts)assert.ok(byId.has(g.id)&&(g.feast||all.quests.some(q=>q.id===g.done)||['goat','bier'].includes(g.done)),g.id);
  assert.ok(!stockOf('sostratos',START_SUMMER,start().W).some(w=>w.id==='m-winter'),'the winter cloak is not sold in summer');
});
const START_SUMMER=8;
test('at a stall: look, try on, take off, pay; the first good piece is remembered',()=>{
  const {life,W}=start(),p=fitting(life,sellerOf('melitta'));assert.equal(life.screen,p);
  p.choose('t-cream');assert.deepEqual(W.on,START,'looking changes nothing');press(p,'Try it on');assert.equal(W.shown.tunic,'t-cream');assert.equal(W.on.tunic,'t-sack','trying on is not owning');
  press(p,'Take it off');assert.equal(W.shown.tunic,'t-sack');press(p,'Try it on');const had=life.purse.obols;press(p,'Keep it on');
  assert.ok(W.owns('t-cream'));assert.equal(W.on.tunic,'t-cream');assert.equal(had-life.purse.obols,askOf(byId.get('t-cream'),sellerOf('melitta'),life.s.slot));assert.equal(W.mine.first,'t-cream');
  assert.match(p.el.text,/He rowed in it/);assert.ok(W.owns('t-sack'),'nobody throws the sack away');
  assert.ok(!stockOf('melitta',life.s.slot,W).some(w=>w.id==='t-cream'));
  const morning=life.dawn();assert.ok(morning.some(r=>/a sleeve on his arm/.test(r.text)));assert.ok(!life.dawn().some(r=>/a sleeve on his arm/.test(r.text)),'once');
});
test('what he had on goes into the satchel: a pair in the plural, and nothing if he had nothing on there',()=>{
  const buy=({life},s,id,word)=>{const p=fitting(life,sellerOf(s));p.choose(id);press(p,'Try');press(p,word);const said=p.el.text;life.close();return said},a=start(),b=start();
  assert.match(a.W.on.feet,/^f-(?!bare)/);assert.match(buy(a,'dexias','f-laced','Keep them on'),/The old ones go into the satchel/);
  assert.match(buy(a,'dexias','b-leather','Keep it on'),/The old one goes into the satchel/);
  b.W.put('f-bare');assert.doesNotMatch(buy(b,'dexias','f-laced','Keep them on'),/The old one/);
});
test('what is promised to somebody else may be tried on, and not bought',()=>{
  const {life,W}=start({slot:8,obols:900}),r=railOf('melitta',8,W).filter(w=>promised(w,8));assert.ok(r.some(w=>w.id==='m-madder'),'the red cloak hangs there from the first day');const p=fitting(life,sellerOf('melitta'));p.choose('m-madder');assert.match(p.el.text,/spoken for/);press(p,'Try it on');assert.equal(W.shown.mantle,'m-madder');
  assert.ok(!p.el.find(k=>k.tag==='button'&&/^(Buy|Keep|Pay|Talk)/.test(k.text)));p.pay(1);assert.ok(!W.owns('m-madder'));press(p,'Take it off');
});
test('closing the page while he has something on that is not paid takes it off again',()=>{
  const {life,W}=start(),p=fitting(life,sellerOf('melitta'));p.choose('t-sea');press(p,'Try it on');assert.equal(W.shown.tunic,'t-sea');life.close();assert.equal(W.shown.tunic,'t-sack');assert.ok(!W.owns('t-sea'));
});
test('who has no money may hold it up, try it and turn it over, and hears what is missing',()=>{
  const {life,W}=start({obols:20}),p=fitting(life,sellerOf('melitta'));p.choose('t-cream');press(p,'Try it on');assert.ok(!p.el.find(k=>k.tag==='button'&&!k.props.disabled&&/Keep it on/.test(k.text)));assert.match(p.el.text,/That leaves/);press(p,'Turn it over');p.pay(1e3);assert.ok(!W.owns('t-cream'));assert.equal(life.purse.obols,20);
});
test('he talks about the price as at any other counter, and a flaw that he has found helps',()=>{
  const {life,W}=start({slot:slot('Gamelion',12)}),s=sellerOf('sostratos'),p=fitting(life,s),usual=askOf(byId.get('m-old'),s,life.s.slot);p.choose('m-old');press(p,'Turn it over');press(p,'Talk about the price');
  const before=p.view().g.ask;for(let i=0;i<3&&!p.view().g.over;i++){const b=p.el.find(k=>k.cls?.includes('argue'))?.kids[0];b?.click()}
  const g=p.view().g;assert.ok(g.ask<=before);p.settle(g.ask);assert.ok(W.owns('m-old'));assert.ok(g.ask<=usual*1.35);
  // The price of one cloak is talked about once a day.
  assert.ok(life.market.day(s).no['bargain:m-old']);
});
test('every dealer can be asked at every season, and every page of theirs can be read to the end',()=>{
  for(const at of [8,20,30,45,60,80])for(const id of [...dealers,'theano','hagne']){
    const {life,W}=start({slot:at,obols:2000}),s=sellerOf(id),p=fitting(life,s),n=stockOf(id,at,W);
    for(const w of n){p.choose(w.id);assert.ok(p.el.text.length>40);press(p,'Turn ');p.leave()}
    const buys=n.filter(w=>!promised(w,at));if(buys[0]){p.choose(buys[0].id);p.pay(1);assert.ok(W.owns(buys[0].id),buys[0].id);assert.equal(W.on[buys[0].place],buys[0].id)}life.close();
  }
});
test('dust, rain, a day on the road; shaken out, washed in two days, darned, dyed over',()=>{
  const {life,W}=start();W.get('t-cream','');W.put('t-cream');W.get('m-old','');W.put('m-old');const q=W.piece('t-cream');for(let i=0;i<6;i++)life.dawn();assert.ok(q.dust>.25&&q.wear>.03);assert.ok(W.condition('t-cream'));
  const d=q.dust;assert.ok(W.shake('t-cream'));assert.ok(q.dust<d);assert.ok(!W.shake('t-cream'),'once a day');
  assert.ok(W.send('t-cream','fuller'));assert.equal(W.on.tunic,'t-sack');assert.ok(!W.has('t-cream'));assert.match(W.condition('t-cream'),/fuller/);W.put('t-cream');assert.equal(W.on.tunic,'t-sack','it is not here');
  life.dawn();const r=life.dawn();assert.ok(r.some(e=>/fuller’s boy/.test(e.text)));assert.equal(W.on.tunic,'t-cream','he puts it on again');assert.ok(q.dust<.1);
  assert.ok(W.send('t-cream','hagne',{colour:0x93402f}));life.dawn();life.dawn();assert.equal(q.colour,0x93402f);assert.equal(W.states['t-cream'].colour,0x93402f);
  q.wear=.7;W.darn(q);assert.ok(q.wear<.45);assert.match(W.condition('t-cream'),/Darned once/);
  for(let i=0;i<200;i++)life.dawn();for(const id of W.list().map(w=>w.id)){const p=W.piece(id);assert.ok(p.dust<=.9&&p.wear<=.95,id)}assert.ok(W.owns('t-cream')&&W.owns('m-old'),'nothing falls to pieces for good');
});
test('he is never without a tunic, whatever is taken off, sold or sent away',()=>{
  const {W}=start();W.put({tunic:null});assert.equal(W.on.tunic,'t-sack');W.get('t-sea','');W.put('t-sea');W.lose('t-sea');assert.equal(W.on.tunic,'t-sack');assert.ok(!W.lose('t-sack'));
  assert.ok(!W.send('t-sack','fuller'),'the only one he has');W.get('t-work','');assert.ok(W.send('t-sack','fuller'));assert.equal(W.on.tunic,'t-work');assert.ok(!W.send('t-work','fuller'));assert.ok(byId.get(W.on.tunic));
});
test('gifts come after a piece of the story, one in a morning, and only once',()=>{
  const {life,W,host}=start(),done=new Set();host.quests={done:id=>done.has(id),active:()=>[],begin(){}};life.dawn();const had=W.list().length;done.add('goat').add('bier');
  assert.ok(life.dawn().some(r=>/teeth marks lower down/.test(r.text)));assert.ok(W.owns('s-karion'));assert.equal(W.on.hand,null,'he picks it up himself');assert.ok(life.dawn().some(r=>/Myrto.*getting on my nerves/.test(r.text)));assert.ok(W.owns('b-myrto'));assert.ok(W.list().length>=had+2);
  W.lose('s-karion');life.dawn();assert.ok(!W.owns('s-karion'),'once');
  life.give({garment:'m-hagne'},'The water comes down');assert.equal(W.on.mantle,'m-hagne');
  assert.equal(folded(byId.get('m-lent')),null,'what is lent cannot be sold');
});
// His life out of a save and back into it, as a page that is loaded again does it.
const reload=x=>{const raw=JSON.parse(JSON.stringify(x.life.s.plug));x.life.stop();x.life.s.plug=raw;x.life.start();return x.W=x.life.wear};
const days=(life,n)=>{const out=[];for(let i=0;i<n;i++){life.s.slot++;out.push(...life.dawn())}return out};
test('the brown sack at the fuller’s: he folds and gives away nothing that he would stand naked without, and says so',()=>{
  const x=start({obols:900}),{life,W}=x;W.get('t-cream','from Melitta');W.put('t-cream');W.piece('t-sack').dust=.6;
  let p=fitting(life,sellerOf('hagne'));press(p,'Send something to the fuller');press(p,'Brown sack');life.close();assert.equal(life.purse.obols,897);assert.ok(!W.has('t-sack'));
  p=clothes(life);press(p,'Cream tunic');press(p,'Fold it up');assert.equal(W.on.tunic,'t-cream');assert.ok(!W.lies('t-cream'),'it is on him, not in the satchel');assert.equal(life.satchel.count('tunic'),0);assert.ok(p.el.text.includes(BARE));life.close();
  assert.equal(W.lose('t-cream'),false);assert.ok(W.owns('t-cream'));assert.equal(W.send('t-cream','fuller'),false);assert.ok(W.has('t-cream'));
  // With a third one at hand he puts that one on, out of the satchel too.
  W.get('t-work','from Theano');assert.equal(W.fold('t-cream'),true);assert.equal(W.on.tunic,'t-work');assert.equal(W.fold('t-work'),true);assert.equal(W.on.tunic,'t-cream');assert.ok(!W.lies('t-cream')&&W.lies('t-work'));
  assert.ok(W.lose('t-cream'));assert.equal(W.on.tunic,'t-work');assert.ok(!W.lies('t-work'));
  assert.ok(days(life,2).some(e=>/fuller’s boy.*brown sack/.test(e.text)));assert.ok(W.piece('t-sack').dust<.1);assert.equal(W.on.tunic,'t-work');assert.equal(W.fold('t-work'),true);assert.equal(W.on.tunic,'t-sack','now it is here again');
});
test('what is away stays away in a save, the sack too, and he never comes out of one in something that is not here',()=>{
  const x=start(),{life}=x;let W=x.W;W.get('t-cream','');W.put('t-cream');W.piece('t-sack').dust=.6;assert.ok(W.send('t-sack','fuller'));
  const away=JSON.stringify(W.mine.away);W=reload(x);assert.equal(JSON.stringify(W.mine.away),away);assert.equal(W.on.tunic,'t-cream');assert.ok(!W.has('t-sack'));
  assert.ok(days(life,2).some(e=>/fuller’s boy/.test(e.text)));assert.equal(W.piece('t-sack').dust,0);assert.equal(W.on.tunic,'t-cream');
  // Saves of the days when he could sell the tunic off his own back: folded and yet on him, or gone and yet on him, or nothing here at all.
  const back=f=>{const r=JSON.parse(JSON.stringify(W.mine));r.away={'t-sack':{back:99,who:'fuller'}};f(r);const s=Wardrobe.clean(r);assert.ok(s.own[s.on.tunic]&&!s.away[s.on.tunic]&&!s.own[s.on.tunic].folded);return s};
  let s=back(r=>{r.own['t-cream'].folded=true});assert.equal(s.on.tunic,'t-cream');assert.ok(s.away['t-sack']);
  s=back(r=>{delete r.own['t-cream']});assert.equal(s.on.tunic,'t-sack');
  s=back(r=>{r.away['t-cream']={back:99,who:'fuller'}});assert.equal(s.on.tunic,'t-sack');assert.ok(s.away['t-cream']);
});
test('what he had on when he gave it away he puts on again, after a save too, but never over something better',()=>{
  for(const again of [false,true])for(const id of ['t-cream','m-madder']){
    const x=start(),place=byId.get(id).place;let W=x.W;W.get(id,'');W.put(id);assert.ok(W.send(id,'fuller'));if(again)W=reload(x);assert.equal(W.on[place],START[place]);days(x.life,2);assert.equal(W.on[place],id,id+(again?' after a save':''))}
  // The save of before that: it was written down that he had it on, and not what he took instead.
  {const x=start();x.W.get('t-cream','');x.W.put('t-cream');x.W.send('t-cream','fuller');delete x.W.mine.away['t-cream'].instead;const W=reload(x);days(x.life,2);assert.equal(W.on.tunic,'t-cream')}
  for(const again of [false,true])for(const [old,better] of [['t-work','t-cream'],['m-old','m-madder']]){
    const x=start(),place=byId.get(old).place;let W=x.W;W.get(old,'');W.put(old);W.send(old,'fuller');W.get(better,'');W.put(better);if(again)W=reload(x);days(x.life,2);assert.equal(W.on[place],better);assert.ok(W.has(old),'it hangs with the others')}
  // What he had not on is hung up. And two in the wash one after the other: he ends in the one that he had on first.
  {const {life,W}=start();W.get('m-old','');W.send('m-old','fuller');days(life,2);assert.equal(W.on.mantle,null)}
  {const {life,W}=start();W.get('t-work','');W.get('t-cream','');W.put('t-cream');W.send('t-cream','fuller');assert.equal(W.on.tunic,'t-sack');W.send('t-sack','fuller',{days:3});assert.equal(W.on.tunic,'t-work');days(life,2);assert.equal(W.on.tunic,'t-cream');days(life,2);assert.equal(W.on.tunic,'t-cream')}
});
test('the cloak for the court: lent by Pamphilos while the trial goes on, there when the poet comes, and given back at his door',()=>{
  const at=(step,done=[],f=()=>{})=>{const state=fresh();state.step=step;state.done=done;state.flags['b2:cloak']='lent';const x=start({quests:all.quests,state,slot:60});x.W.get('m-old','');x.W.put('m-old');f(x.W);x.look=()=>x.life.notice({x:0,z:0,hour:10});x.look();return x};
  const x=at({'b2-court':1}),{life,W,quests,said}=x;assert.equal(W.on.mantle,'m-lent');assert.match(W.piece('m-lent').how,/Pamphilos/);
  while(!quests.done('b2-court')){const s=quests.step('b2-court');if(s.id==='trial')life.flags['b2:verdict']='won';quests.advance('b2-court')}
  x.look();assert.ok(W.has('m-lent'));quests.state.done.push('b2-temple');quests.state.step['b3-money']=0;x.look();assert.ok(W.has('m-lent'),'“I’ve still got his cloak”');quests.advance('b3-money');x.look();assert.ok(W.has('m-lent'),'on the way there');
  assert.equal(quests.step('b3-money').id,'father');
  // As the talk begins he has his own on: he cannot hand over what hangs round him. The other one he still has with him.
  W.ownMantle();assert.equal(W.on.mantle,'m-old');assert.ok(W.has('m-lent'));W.ownMantle();assert.equal(W.on.mantle,'m-old');
  quests.advance('b3-money');life.screen={};x.look();assert.ok(W.has('m-lent'),'not behind an open page');life.screen=null;x.look();
  assert.ok(!W.owns('m-lent'));assert.equal(W.on.mantle,'m-old','his own again');assert.equal(said.filter(t=>t===RETURNED).length,1);x.look();assert.ok(!W.owns('m-lent'));assert.equal(said.filter(t=>t===RETURNED).length,1,'once');
  // Saves from after the trial never get it; those that have it still give it back when it is time, and from whom it was is put right.
  for(const [step,done] of [[{'b2-temple':2},['b2-court']],[{'b3-money':1},['b2-court','b2-temple']],[{'b4-x':0},['b2-court','b2-temple','b3-money']]]){const o=at(step,done);assert.equal(o.W.on.mantle,'m-old');assert.ok(!o.W.owns('m-lent'))}
  const had=W=>{W.get('m-lent','lent by Theodoros');W.put('m-lent');W.mine.told.lent=60};
  {const o=at({'b2-temple':2},['b2-court'],had),W=reload(o);assert.match(W.piece('m-lent').how,/Pamphilos/);assert.equal(W.on.mantle,'m-lent')}
  {const o=at({},['b2-court','b2-temple','b3-money'],had);assert.ok(!o.W.owns('m-lent'));assert.equal(o.W.on.mantle,'m-old');assert.ok(o.said.includes(RETURNED))}
  // At the fuller's when it is wanted: the scene shows him hand it over, so it is gone.
  {const o=at({'b2-temple':2},['b2-court'],had);o.W.send('m-lent','fuller');o.quests.state.done.push('b2-temple','b3-money');o.look();assert.ok(!o.W.owns('m-lent')&&o.said.includes(RETURNED),'the scene has shown him hand it over');days(o.life,2);o.look();assert.ok(!o.W.owns('m-lent'));assert.equal(o.said.filter(t=>t===RETURNED).length,1)}
});
test('the second-hand cloak for the house: who pays 48 obols for it has a cloak, and once',()=>{
  const svg=globalThis.document.createElementNS;globalThis.document.createElementNS??=()=>({setAttribute(){},append(){},appendChild(){},style:{},children:[]});
  const buys=(f=()=>{})=>{const x=start({more:[home],obols:600,slot:20});Object.assign(x.life.mine('home'),{stage:3,choice:'one'});f(x.W);home.open(x.life);const el=x.life.screen.el;press({el},'What is in it');press({el},'Have a second-hand cloak');x.life.close();assert.equal(x.life.purse.obols,552);assert.ok(home.has(x.life,'cloak'));return x};
  let x=buys(),W=x.W;assert.ok(W.has('m-old'));assert.equal(W.piece('m-old').how,'from the peg');W.put('m-old');assert.equal(W.on.mantle,'m-old');W=reload(x);assert.equal(W.on.mantle,'m-old');
  W.lose('m-old');W=reload(x);assert.ok(!W.owns('m-old'),'sold is sold');
  // He has had one before, and sold it.
  assert.ok(buys(W=>{W.get('m-old','from Sostratos');W.mine.met['m-old']=4;W.lose('m-old')}).W.has('m-old'));
  // A save that paid and was only shown it.
  x=buys();W=x.W;delete W.mine.own['m-old'];delete W.mine.told.peg;W=reload(x);assert.ok(W.has('m-old'));W.lose('m-old');W=reload(x);assert.ok(!W.owns('m-old'));
  // And one that has worn it and sold it since.
  x=buys();W=x.W;delete W.mine.own['m-old'];delete W.mine.told.peg;W.mine.met['m-old']=3;W=reload(x);assert.ok(!W.owns('m-old'));
  if(!svg)delete globalThis.document.createElementNS;
});
test('who has bought a belt and a staff before is given his presents all the same, and the giver sees it',()=>{
  const {life,W,host}=start(),done=new Set(['goat','bier']);W.get('s-staff','from Kydon');W.get('b-woven','from Kleiso');host.quests={done:id=>done.has(id),active:()=>[],begin(){}};
  assert.ok(life.dawn().some(r=>/from a shop.*I cut this one myself/.test(r.text)));assert.ok(life.dawn().some(r=>/I’d started this before you did/.test(r.text)));assert.ok(W.owns('s-karion')&&W.owns('b-myrto')&&W.owns('s-staff')&&W.owns('b-woven'));
  // No gift hangs on a stall, and none is ever sold.
  for(const g of gifts){const w=byId.get(g.id);if(w.gift){assert.deepEqual(w.from,[]);assert.equal(folded(w),null)}}
  W.put({...PICTURE,belt:'b-myrto',hand:'s-karion'});for(const id of Object.values(PICTURE))W.get(id,'');W.put({...PICTURE,belt:'b-myrto',hand:'s-karion'});assert.ok(W.tokens().includes('picture'),'given counts like bought');
});
test('who has no tunic but the sack is given a plain one in book two, whatever else he has bought; who has another one is not',()=>{
  const at=(done,f=()=>{})=>{const o=start(),d=new Set(done);o.host.quests={done:id=>d.has(id),active:()=>[],begin(){}};f(o);return {...o,d,said:()=>o.life.dawn().some(r=>/It was my brother’s.*He was wider/.test(r.text))}};
  const before=['goat','bier','b2-wall','b2-fire','b2-claim','b2-bench'],o=at(before);for(let i=0;i<5;i++)assert.ok(!o.said());assert.equal(o.W.on.tunic,'t-sack');assert.ok(o.W.owns('b-myrto')&&o.W.owns('s-karion'));
  o.d.add('b2-table');assert.ok(o.said(),'the morning after');assert.equal(o.W.on.tunic,'t-brother','he has it on: he never opens the page of his clothes');assert.ok(o.W.owns('t-sack'));assert.ok(!o.said(),'once');
  const w=byId.get('t-brother');assert.equal(folded(w),null,'it is not for sale');assert.ok(!o.W.fold('t-brother'));assert.equal(w.price,0);assert.equal(w.make.border,null);
  // A save from later on: the next morning. And back again out of the save.
  assert.ok(at([...before,'b2-table','b2-court','b2-temple'],o=>{for(const g of gifts)if(g.id!=='t-brother')o.W.mine.told['gift:'+g.id]=1}).said());
  const back=Wardrobe.clean(JSON.parse(JSON.stringify(o.W.mine)));assert.equal(back.on.tunic,'t-brother');assert.ok(back.own['t-brother']);
  for(const [how,f] of Object.entries({
    'a belt, shoes, a hat and a mantle':o=>{for(const id of ['b-woven','f-laced','h-petasos','m-madder'])o.W.get(id,'from a shop');o.W.mine.told.bought=3},'a tunic, sold again':o=>{o.W.get('t-cream','from Melitta');o.W.lose('t-cream')}})){
    const o=at([...before,'b2-table'],f);let n=0;for(let i=0;i<6;i++)n+=o.said();assert.equal(n,1,how);assert.equal(o.W.on.tunic,'t-brother',how)}
  for(const [how,f] of Object.entries({'the cream tunic':o=>o.W.get('t-cream','from Melitta'),'the working tunic':o=>o.W.get('t-work','from Theano'),
    'a plain one that lies in the satchel':o=>o.life.satchel.add('tunic',1,{force:true}),'a plain one at home':o=>o.life.stash.add('tunic',1,{force:true})})){const o=at([...before,'b2-table'],f);for(let i=0;i<6;i++)assert.ok(!o.said(),how);assert.ok(!o.W.owns('t-brother'),how)}
});
test('every piece that he can put by comes back out of the satchel as the same piece: dust, darns, colour and giver',()=>{
  const {life,W}=start({obols:900});let n=0;
  for(const w of wear){
    const g=folded(w);if(!g){W.get(w.id,'');assert.equal(W.fold(w.id),false,w.id);continue}
    n++;W.get(w.id,'from somebody');Object.assign(W.piece(w.id),{dust:.33,wear:.41,mends:4,salt:.2,colour:0x123456,dyed:'hagne'});W.put(w.id);const was={...W.piece(w.id)},count=life.satchel.count(g),weight=life.satchel.weight;
    assert.equal(W.fold(w.id),true);assert.notEqual(W.on[w.place],w.id);assert.equal(life.satchel.count(g),count+1);assert.ok(life.satchel.weight>weight);assert.ok(life.wants.goods({[g]:1}));assert.deepEqual(life.s.goods,{},'it is no goods');
    const saved=Wardrobe.clean(JSON.parse(JSON.stringify(life.s.plug.wear)));assert.ok(saved.own[w.id].folded);
    const p=satchel(life),b=p.el.find(k=>k.tag==='button'&&k.cls.includes('cloth-of-his'));assert.equal(b.props['aria-label'],w.name,'under its own name');b.click();press(p,w.place==='feet'?'Put them on':'Put it on');
    assert.equal(W.on[w.place],w.id);assert.deepEqual(W.piece(w.id),was,w.id);assert.equal(life.satchel.count(g),count);assert.equal(life.satchel.weight,weight);W.put({...START});life.close();W.lose(w.id);
  }
  assert.ok(n>=11,String(n));
});
test('a plain cloak of the market is a plain cloak when he puts it on, never the red one',()=>{
  const {life,W}=start();life.satchel.add('cloak',2);let p=satchel(life);p.el.find(k=>k.tag==='button'&&k.cls.includes('lies')).click();press(p,'Put it on');assert.equal(W.on.mantle,'m-plain');assert.ok(!W.owns('m-madder'));assert.equal(life.satchel.count('cloak'),1);
  for(const [g,id] of Object.entries(GOODS)){assert.ok(byId.get(id).price<=goods[g].price*1.2,id+' is worth more than the '+g+' that it was');assert.equal(folded(byId.get(id)),g)}
});
test('what he has put by is sold or given by name: that one goes, and no other',()=>{
  const {life,W}=start({obols:0}),s=stalls.get('sostratos');W.get('m-madder','');W.get('m-white','');W.get('m-old','');W.piece('m-old').wear=.9;for(const id of ['m-madder','m-white','m-old'])W.fold(id);life.satchel.add('cloak',1);
  const p=stall(life,s),his=()=>life.screen.el.all(k=>k.cls?.includes('peg')&&k.props['aria-label']?.startsWith('Madder'));press(p,'Madder mantle, ');press(p,'Take ');assert.ok(!W.owns('m-madder'));assert.ok(W.owns('m-white')&&W.owns('m-old'));assert.equal(life.satchel.plain('cloak'),1);assert.ok(life.purse.obols>50);void his;
  assert.ok(W.worth('m-old')<1&&W.worth('m-old')>.3,'a worn one brings less');
  // Whoever wants "a cloak" gets the goods first, and then the plainest of his own.
  assert.ok(life.satchel.take('cloak',1));assert.ok(W.owns('m-white'));assert.ok(life.satchel.take('cloak',1));assert.ok(!W.owns('m-white'));assert.ok(!life.satchel.has('cloak'));assert.ok(life.satchel.has('oldcloak'));
  assert.equal(life.satchel.move(life.stash,'oldcloak',1),0,'into the chest of the goods it does not go: his clothes are in the other half');
});
test('what a neighbour asks for can be bought in the book in which he asks, clothes too',()=>{
  const {life,W}=start({obols:900,slot:START_SUMMER});
  for(const n of folk.values()){const b=n.matter?.bring;if(b)for(const [g,k] of Object.entries(b)){const from=sellers.filter(s=>s.sells[g]);assert.ok(goods[g],g);if(GOODS[g]){assert.ok(from.length,g);const got=from.some(s=>{const p=stall(life,s),c=p.el.all(e=>e.cls?.includes('ware')&&!e.props.disabled&&e.props['aria-label']?.startsWith(goods[g].name+','));if(!c.length)return false;c[0].click();press(p,'Pay ');return life.satchel.has(g,k)});assert.ok(got,n.name+' waits for '+g);assert.ok(life.satchel.take(g,k))}}}
  assert.ok([...folk.values()].some(n=>n.matter?.bring?.cloak),'the ferryman still waits for his cloak');
});
test('what cannot be seen on him is not sold to him, and nobody speaks of it',()=>{
  const {life,W}=start({obols:2000,slot:40});for(const w of wear.filter(w=>!canDraw(w.id))){for(const f of w.from){assert.ok(promised(w,40),w.id);const p=fitting(life,sellerOf(f),{pick:w.id});if(p.view().pick===w.id){assert.ok(!p.el.find(k=>k.tag==='button'&&/^(Buy|Try|Keep|Pay|Talk)/.test(k.text)),w.id);p.pay(1);p.tryOn()}assert.ok(!W.owns(w.id));life.close()}
    W.get(w.id,'an old save');W.put(w.id);const t=W.tokens();assert.ok(!t.includes(w.id)&&!t.some(k=>k.startsWith('new-')),w.id);const seen=impression(W,life);W.put({...START});assert.equal(seen,impression(W,life))}
});
test('three moments, each once: the first good tunic, the first good mantle, and the day it is all on him',()=>{
  const {W}=start(),get=id=>{W.get(id,'');W.put(id);const k=due(W,id);if(k)tell(W,k,id);return k};
  assert.equal(get('t-work'),null);assert.equal(get('t-sea'),'tunic');assert.equal(get('t-cream'),null,'the second one is only a second one');assert.equal(get('m-old'),null);assert.equal(get('m-madder'),'mantle');assert.equal(get('m-white'),null);
  assert.equal(get('f-laced'),null);W.put('m-madder');assert.equal(get('b-woven'),null);assert.equal(get('s-staff'),'whole');assert.equal(get('b-leather'),null);W.put('b-woven');assert.equal(due(W,'b-woven'),null);assert.equal(W.mine.first,'t-sea');
  const all=start().W;for(const id of Object.values(PICTURE))all.get(id,'');all.put({...PICTURE});const k=due(all,'m-madder');assert.equal(k,'whole');tell(all,k,'m-madder');all.get('m-white','');all.put('m-white');assert.equal(due(all,'m-white'),null,'what the biggest one holds is not told again');
});
test('a belt has words of its own when it wears out',()=>{const {W}=start();for(const id of ['b-leather','b-woven','b-cord']){W.get(id,'');const q=W.piece(id);for(const v of [.5,.8]){q.wear=v;assert.ok(W.condition(id)&&!/left one|soles|shoulder/.test(W.condition(id)),id+': '+W.condition(id))}}});
test('old saves: a cloak in the satchel becomes the cloak on his shoulders, once, and nothing is lost',()=>{
  const x=lifeHost({plugins:[market,plugin]}),{life}=x;life.stop();life.s.open=true;life.s.goods={cloak:2,shoes:1};life.s.stash={tunic:1};delete life.s.plug.wear;life.start();const W=life.wear;
  // What it cost him then buys him the same now: a plain good cloak and a plain tunic, not the red one.
  assert.equal(W.on.mantle,'m-plain');assert.equal(W.on.feet,'f-laced');assert.equal(W.on.tunic,'t-plain');assert.equal(life.satchel.count('cloak'),1,'the second one is still goods');
  life.stop();life.start();assert.equal(life.satchel.count('cloak'),1,'once');
  for(const bad of [null,7,[],{own:{gone:{at:'x'},'t-cream':{dust:9,wear:-1,mends:1e9,colour:'red'}},on:{tunic:'m-madder',feet:'t-cream',head:4},away:{'t-sack':{back:3},'t-cream':{back:1e9,who:'nobody'}},met:7,first:'nope',rain:'wet'}]){
    const s=Wardrobe.clean(bad);assert.ok(byId.get(s.on.tunic)?.place==='tunic');for(const p of places)assert.ok(s.on[p]===null||s.own[s.on[p]]);for(const q of Object.values(s.own))assert.ok(q.dust>=0&&q.dust<=1&&q.mends<=40)}
  assert.deepEqual(Wardrobe.clean(JSON.parse(JSON.stringify(life.s.plug.wear))),life.s.plug.wear,'what is saved comes back as it was');
});
test('the satchel and the chest: put on, take off, leave the staff at home, fold up to sell, and put on out of the satchel',()=>{
  const {life,W}=start();W.get('m-old','from Theano');W.get('s-staff','a gift');W.put('s-staff');let p=satchel(life);press(p,'What he wears');p=life.screen;
  press(p,byId.get('m-old').name);assert.equal(W.on.mantle,'m-old');press(p,byId.get('s-staff').name);press(p,'Leave it at home');assert.equal(W.on.hand,null);
  press(p,byId.get('m-old').name);
  if(W.on.mantle!=='m-old')press(p,byId.get('m-old').name);press(p,'Fold it up');assert.ok(W.owns('m-old')&&W.lies('m-old')&&W.on.mantle===null);assert.equal(life.satchel.count('oldcloak'),1);
  press(p,'What he carries');p=life.screen;const e=p.el.find(k=>k.tag==='button'&&k.cls.includes('lies'));assert.equal(e.props['aria-label'],'Second-hand cloak');e.click();press(p,'Put it on');assert.equal(W.on.mantle,'m-old');assert.equal(life.satchel.count('oldcloak'),0);
  const c=clothes(life,{home:true});press(c,byId.get('f-bare').name);assert.equal(W.on.feet,'f-bare');
});
test('the stalls show garments where the goods lay, and still buy what he brings',()=>{
  const {life,W}=start(),p=stall(life,stalls.get('sostratos'));const pegs=p.el.all(k=>k.cls?.includes('peg'));assert.ok(p.el.all(k=>k.cls?.includes('ware')).some(k=>/^Worn cloak/.test(k.props['aria-label'])),'and plain ones for somebody else');assert.equal(pegs.length,railOf('sostratos',life.s.slot,W).length);pegs[0].click();assert.notEqual(life.screen,p);assert.ok(life.screen.view().pick);
  life.satchel.add('cloak',1);const q=stall(life,stalls.get('sostratos'));assert.ok(q.el.all(k=>k.cls?.includes('his')).length,'he buys a cloak');
  for(const g of Object.keys(GOODS))assert.ok(sellers.some(s=>s.buys[g]),g);
  assert.ok(deals(life,'theano').length&&!deals(life,'kallisto').length);
});
test('Theano lends on what he has: his cloak comes off his shoulders, or it is the blanket',()=>{
  const x=start({more:[dues],obols:5}),{life,W}=x,D=life.mine('dues');D.now={id:'wood',n:30,due:life.s.slot+2};
  const {pledge}=W;assert.equal(typeof pledge,'function');assert.equal(W.pledge(),'blanket');W.mine.pledge=null;W.get('m-madder','');W.put('m-madder');assert.equal(W.pledge(),'cloak');D.pawn={n:20,at:life.s.slot};assert.equal(W.on.mantle,null);assert.ok(!W.has('m-madder'));assert.match(W.condition('m-madder'),/Theano/);D.pawn=null;assert.ok(W.has('m-madder'));
});
test('the street: every word of it is said to somebody, in its moment, and never when nothing is to be seen',()=>{
  const mine=parse(wearLines);assert.ok(mine.length>70);assert.ok(mine.every(l=>lines.some(m=>m.id===l.id)));
  const known=new Set([...wear.map(w=>w.id),'picture','wet','new-mantle','new-tunic','new-feet','new-belt','wreath-late','feast-sack','sack','bare-winter','bare','cold','staff','dusty','patched']);
  for(const l of mine){for(const k of ['wear','new'])for(const v of l.when[k]??[])assert.ok(known.has(v),v);assert.ok(l.text.length<=190,l.text);assert.ok(!/[“"']/.test(l.text.replace(/’/g,'')),l.text)}
  const ctx=t=>({kind:'potter',sex:'men',wear:t,new:t}),say=t=>choose('greet',ctx(t),{roll:()=>.3});assert.ok(say(['new-mantle','m-old']).when.new,'news first');assert.equal(say(['new-tunic','t-cream']).when.new[0],'new-tunic');
  assert.ok(!mine.some(l=>choose('greet',{kind:'potter',sex:'men'},{roll:()=>.5})?.id===l.id));
});
test('what one sees of him, in one line, for everything he can have on',()=>{
  const {life,W}=start();const seen=new Set();for(const w of wear){W.get(w.id,'');W.put(w.id);const t=impression(W,life);assert.ok(t.length>12&&t.length<100);seen.add(t)}
  W.put({...PICTURE});for(const q of Object.values(W.mine.own))q.dust=0;assert.match(impression(W,life),/strangers ask the way/);assert.ok(W.tokens().includes('picture'));assert.ok(seen.size>=6);
});
test('the lessons have sources, and the neighbours who sell are there',()=>{
  for(const l of Object.values(lessons))assert.ok(l.title&&l.source&&['attested','inferred','disputed'].includes(l.sure)&&l.text.split(/\s+/).length<=75,l.title+' '+l.text.split(/\s+/).length);assert.ok(folk.has('theano')&&folk.has('hagne'));
});

test('a piece from the peg is dry on a wet man, the rain gets into it slowly, and the river into all that he has on',()=>{
  const {W}=start(),rain=.012;for(let i=0;i<400;i++)wets(W,{rain});assert.equal(W.damps.get('t-sack'),WOOL.most,'never as wet as in the river');
  W.get('t-cream','');W.try({tunic:'t-cream'});assert.equal(W.damps.get('t-cream')??0,0);
  for(let i=0;i<240;i++)wets(W,{rain,shop:true});assert.equal(W.damps.get('t-cream')??0,0,'a minute at the stall');W.put('t-cream');W.try(null);
  for(let i=0;i<40;i++)wets(W,{rain});assert.ok(W.damps.get('t-cream')<.13,'ten seconds in the rain');
  W.swam=new Set(Object.values(W.shown));wets(W,{river:1,dries:.004});assert.equal(W.damps.get('t-cream'),1);W.put({tunic:'t-sack'});W.damps.clear();wets(W,{river:.9,dries:.004});assert.equal(W.damps.get('t-sack')??0,0,'dry clothes after the swim');
  W.swam=null;W.damps.set('t-sack',.01);for(let i=0;i<4;i++)wets(W,{dries:.004});assert.equal(W.damps.has('t-sack'),false,'dry again');
});

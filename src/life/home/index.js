// The house next door: a ruin beside Myrto's that he buys in parts and makes into a
// home over his year. This plugin keeps how far it stands, what lies in it, who
// lives there; draws the page of the house and the end of every day; and tells
// world/home-plot.js what to show.
//
// For other areas: const home=life.byId.get('home')
//   home.stage(life)            0 ruin … 7 house with a men's room
//   home.has(life,'lamp')       is a thing (things.js) in the house?
//   home.put(life,'wreath')     give him one. In quests: reward:{thing:'wreath'}
//   home.lives(life,'mikon')    does somebody live there?
//   home.at                     the gate in the city; home.spot(x,z) other places
//   wants: home:3  building:true  thing:'lamp'  lives:'mikon'  deed:true
//   gives: hands:2  thing:'cup'  lives:'mikon'
// Flags in the save: 'home:stage' (number), 'home:choice' (workshop, kiln or
// stall), 'home:deed' (parts or work: how he pays for
// the ground; unset while it isn't his), 'home:paid' (true: no more parts), 'home:hegeso' (home, sold or kept).
import {clothes} from '../wear/wardrobe-page.js';
import {open} from '../screen.js';
import {goods} from '../goods.js';
import {say,short} from '../money.js';
import {PER,date} from '../calendar.js';
import {homeAt,HOME,homeYaw,onPlot} from '../../world/home-site.js';
import {stages,LAST,PARTS,PART,need,cost,worth,household,person} from './stages.js';
import {things,thingById} from './things.js';
if(globalThis.document?.head&&!document.querySelector('link[data-home]')){const l=document.createElement('link');l.rel='stylesheet';l.dataset.home='';l.href=new URL('./home.css',import.meta.url).href;document.head.appendChild(l)}
import {night,day0,cleanDay,heardOf} from './night.js';
import {on,off} from '../../game/bus.js';
import {warm} from '../../game/story-kiln.js';
import {shut} from '../hud/gates.js';

const mine=life=>life.mine('home');
const choices=['workshop','kiln','stall'];
export const fresh=()=>({stage:0,choice:'',building:false,hands:0,hired:0,worked:0,things:[],people:[],guests:0,parts:0,days:0,today:day0()});
export function clean(raw){
  const s=fresh(),whole=(v,a,b,d)=>Number.isInteger(v)&&v>=a&&v<=b?v:d,ids=(l,ok)=>Array.isArray(l)?[...new Set(l.filter(x=>ok(x)))]:[];
  return {...s,stage:whole(raw.stage,0,LAST,0),choice:choices.includes(raw.choice)?raw.choice:'',building:raw.building===true&&raw.stage<LAST,hands:whole(raw.hands,0,40,0),hired:whole(raw.hired,-1,1e5,0),worked:whole(raw.worked,-1,1e5,0),
    things:ids(raw.things,x=>thingById.has(x)),people:ids(raw.people,x=>!!person(x)).slice(0,4),guests:whole(raw.guests,0,1e5,0),parts:whole(raw.parts,0,PARTS,0),days:whole(raw.days,0,1e5,0),today:cleanDay(raw.today)};
}
export const spot=(x,z)=>homeAt(x,z);
const gate=homeAt(0,.75),hearthAt=n=>n>=2?homeAt(5.1,-6.4):homeAt(4.2,-6.4),bedAt=n=>n>=2?homeAt(6.4,-7.35):homeAt(6.2,-7.0),chestAt=n=>n>=2?homeAt(5.2,-7.5):homeAt(6.2,-5.6);
const dark=h=>h>=19.5||h<4.5;
// Where he gets up, on which edge he sits, and the corners by the door from which one sees him, the bed, the lamp and the light (src/game/hero-bed.js).
export function bedside(stage,couch){
  const at=(x,y,z)=>{const [a,b]=homeAt(x,z);return [a,HOME.level+y,b]};
  return {stand:homeAt(6.54,-7.28),seat:homeAt(couch?6.99:6.92,-7.28),high:couch?.53:null,floor:HOME.level,yaw:homeYaw(-Math.PI/2),door:homeAt(4.2,-6.4),aim:at(6.62,.98,-7.42),
    lens:[at(4.76,2.0,-5.0),at(4.9,2.0,-5.3),at(4.8,1.95,-7.9),at(7.5,2.0,-5.0)]};
}
/** The bed he sleeps in, in a room; null in the ruin, where he lies in the yard. */
const bedOf=life=>mine(life).stage>=2?bedside(mine(life).stage,has(life,'kline')):null;
/** To bed: he sits down first, seen from the corner, and then comes what comes. */
const toBed=(life,then)=>{const b=bedOf(life);if(!b||!life.host.hero?.rest?.(b,{then}))then()};
const inn=[-585.4,-676.2],stoa=[-363,-482];
const has=(life,id)=>mine(life).things.includes(id),owns=life=>!!life.flags['home:deed'];

// The house in the city is put up by world/home-plot.js, after the first picture.
const finished={stage:LAST,choice:'kiln',placed:['lamp','herm','wreath','kline','vase','waterjar','cushions']};
function plotOf(life){const p=life.host.engine?.homePlot??null;if(p!==home.plot){home.plot=p}return p}
function sync(life){
  const s=mine(life);life.flags['home:stage']=s.stage;if(s.choice)life.flags['home:choice']=s.choice;
  plotOf(life)?.show({stage:s.stage,choice:s.choice||'workshop',placed:s.things,building:!!s.building});
}
/** What is missing of the goods for a stage, counting the yard and the satchel. */
export function missing(life,n,choice){
  const out={};for(const [id,k] of Object.entries(need(n,choice).goods??{})){const m=k-life.stash.count(id)-life.satchel.count(id);if(m>0)out[id]=m}return out;
}
const list=load=>{const a=Object.entries(load).map(([id,n])=>n+' × '+goods[id].name.toLowerCase());return a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0]??''};
export function begin(life,choice=''){
  const s=mine(life),n=s.stage+1;if(n>LAST||s.building||!owns(life))return false;
  if(n===4){if(!choices.includes(choice))return false}else choice=s.choice;
  const w=need(n,choice),less=missing(life,n,choice),price=worth(less)+(w.obols??0);
  if(!life.purse.pay(price,w.task))return false;
  for(const [id,k] of Object.entries(w.goods??{})){let left=k-(less[id]??0);const a=Math.min(left,life.stash.count(id));if(a)life.stash.take(id,a,{quiet:true});left-=a;if(left)life.satchel.take(id,left,{quiet:true})}
  s.building=true;s.hands=0;if(n===4)s.choice=choice;sync(life);life.tell('home',{kind:'begun',stage:n});return true;
}
export function lend(life,n=1,why=''){const s=mine(life);if(!s.building)return false;s.hands=Math.min(40,s.hands+n);life.tell('home',{kind:'hands',by:n,why});return true}
function hire(life){const s=mine(life);if(!s.building||s.hired===life.s.slot+1||!life.purse.pay(5,'A labourer for the house'))return false;s.hired=life.s.slot+1;return lend(life,1,'hired')}
function ready(life){const s=mine(life);return s.building&&s.hands>=need(s.stage+1,s.choice).hands}
/** Up to three neighbours come of their own accord, by his name in the Kerameikos. */
export const neighbours=life=>{const n=life.name.of('potters');return n>=50?3:n>=25?2:n>=8?1:0};

function put(life,id){const s=mine(life),t=thingById.get(id);if(!t||s.things.includes(id))return false;s.things.push(id);if(id==='cloak')life.wear?.peg(true);sync(life);life.tell('home',{kind:'thing',id});return true}
function join(life,id){const s=mine(life),p=person(id);if(!p||s.people.includes(id)||s.people.length>=4)return false;s.people.push(id);life.name.add('potters',3,p.name+' lives in his house.');life.tell('home',{kind:'person',id});return true}
export function mayJoin(life,p){
  if(mine(life).people.includes(p.id)||mine(life).stage<p.stage||mine(life).people.length>=4)return false;
  if(p.flag&&life.flags[p.flag[0]]!==p.flag[1])return false;if(p.done&&!life.host.quests?.done(p.done))return false;
  return !p.name_least||Object.entries(p.name_least).every(([c,n])=>life.name.of(c)>=n);
}

// ---- the page of the house ----
const picture=[
  'M10 78V64l8-3 5 5 9-8 7 9 8-4v15z M92 78V58l7 4 8-9 6 7 9-3v21z M58 78c2-13-5-16-3-28M55 56c-14-2-13-14-3-16 2-12 17-10 17 0 10 3 6 15-6 15',
  'M8 78V56h48v22M74 78V56h58v22M56 78V52h18v26M84 56l5-13 30 4 5 9',
  'M8 78V56h48v22M74 78V56h12M56 78V52h18v26M86 78V42l22-11 24 11v36zM102 78V56h12v22',
];
const drawn=(n,choice,h)=>{
  // The street side, line by line; what comes next is dotted.
  const ns='http://www.w3.org/2000/svg';if(typeof document==='undefined')return h('i');
  const el=document.createElementNS(ns,'svg');el.setAttribute('viewBox','0 0 140 84');el.setAttribute('aria-hidden','true');
  const path=(d,cls)=>{const p=document.createElementNS(ns,'path');p.setAttribute('d',d);if(cls)p.setAttribute('class',cls);el.append(p)};
  path('M2 78h136','ground');
  const layers=[[1,3,'M34 56V40l-6-6M34 46l7-7M22 40c-6-12 6-20 13-14 9-6 19 4 12 12-4 8-20 8-25 2'],[3,9,'M61 78v-9h9v9M60 69h11'],[4,9,choice==='kiln'?'M10 56c0-16 18-16 18 0M17 43v-5h4v5':choice==='stall'?'M4 56V44l20-8 20 8v12M14 78V62h16v16':'M4 56V44l20-8 20 8v12M12 70V58h22v12zM10 70h26'],[5,9,'M86 42V22l23-10 23 10v20M96 34v-9h8v9zM114 34v-9h8v9z'],[6,9,'M42 56c4-6 8-1 12-5 3 5 8 0 12 4M46 51c-2-5 4-7 5-3M60 50c0-5 6-5 6-1'],[7,9,'M78 78V60h4v18M77 60h6M80 60v-6M78 52h4']];
  if(n===0)path(picture[0]);else path(picture[Math.min(2,n)]);
  if(n===0)path(picture[1],'next');if(n===1)path(picture[2],'next');
  for(const [k,,d] of layers){if(n>=k)path(d);else if(k===n+1)path(d,'next')}
  return el;
};
function page(life,view='house'){
  const h=life.host.h,s=mine(life);let p=null,pick=s.choice||'workshop';
  const go=v=>{view=v;p.fill(...body())};
  const tabs=()=>h('nav.home-tabs',{'aria-label':'The house'},...[['house','The house'],['things','What is in it'],['people','Who lives here'],['chest','The chest']].map(([id,name])=>h('button'+(view===id?'.on':''),{onclick:()=>go(id),'aria-current':view===id?'page':null},name)));
  const next=()=>{
    const n=s.stage+1;if(n>LAST)return h('section.home-next',null,h('h3',null,'It is finished'),h('p',null,'There’s nothing left to build. The fig tree keeps dropping its leaves in the well, so there’ll always be something to do.'));
    const w=need(n,pick),less=missing(life,n,pick),buy=worth(less),price=buy+(w.obols??0),who=neighbours(life);
    if(!owns(life))return h('section.home-next',null,h('h3',null,'It isn’t yours to build on'),h('p',null,'The ground belongs to a man called Nikostratos. His uncle used to live here. He comes by most mornings and has a look at it.'));
    if(s.building)return h('section.home-next',null,h('small',null,'Being built'),h('h3',null,w.task),
      h('p.hands',{role:'img','aria-label':Math.min(s.hands,w.hands)+' of '+w.hands+' days of work done'},...Array.from({length:w.hands},(_,i)=>h('i'+(i<s.hands?'.did':'')))),
      h('p',null,s.hands>=w.hands?'The work’s done. It’ll be standing by morning.':(w.hands-s.hands)+(w.hands-s.hands===1?' day':' days')+' of work left. '+(who?['','A neighbour comes','Two neighbours come','Three neighbours come'][who]+' to help, while you’re asleep.':'Nobody’s coming to help yet. They don’t know you well enough.')),
      s.hands<w.hands&&h('div.home-row',null,
        ...(w.work??[]).filter(k=>life.works[k]).slice(0,2).map(k=>h('button.do',{disabled:s.worked===life.s.slot+1,onclick:()=>handwork(life,k)},s.worked===life.s.slot+1?'You’ve done enough for today':{brick:'Lay bricks',tiles:'Set the tiles',well:'Dig',ridge:'Raise the beam'}[k])),
        !(w.work??[]).length&&h('button.do',{disabled:s.worked===life.s.slot+1,onclick:()=>{s.worked=life.s.slot+1;lend(life,1,'his own hands');life.skill.did('body',.5);life.close();life.host.card([{text:'He works until the sun’s nearly down. Then he steps back and has a look at it. It’s beginning to look like something.'}],()=>life.host.setHour(Math.min(21,Math.max(life.host.hour()+3,12))))}},s.worked===life.s.slot+1?'You’ve done enough for today':'Work on it for some hours'),
        h('button.quiet',{disabled:s.hired===life.s.slot+1||!life.purse.can(5),onclick:()=>{hire(life);p.fill(...body())}},s.hired===life.s.slot+1?'The labourer’s at work':'Hire a labourer, 5 obols')),
      s.hands<w.hands&&h('p.soft',null,'Or choose “Build at home” as your work for the days between, before you sleep.'));
    return h('section.home-next',null,h('small',null,'What comes next'),h('h3',null,w.task),
      w.choices&&h('div.home-choice',{role:'radiogroup','aria-label':'What to build'},...Object.entries(w.choices).map(([id,c])=>h('button'+(pick===id?'.on':''),{role:'radio','aria-checked':String(pick===id),onclick:()=>{pick=id;p.fill(...body())}},h('b',null,c.name[0].toUpperCase()+c.name.slice(1)),h('span',null,c.text)))),
      h('table.home-needs',null,h('tbody',null,...Object.entries(w.goods??{}).map(([id,k])=>{const got=k-(less[id]??0);return h('tr'+(got>=k?'.got':''),null,h('th',{scope:'row'},goods[id].name),h('td',null,got>=k?'All '+k+' are here':got?got+' of '+k+' are here':k+' needed'),h('td.sum',null,got>=k?'':short((k-got)*goods[id].price)))}),
        w.obols?h('tr',null,h('th',{scope:'row'},'Craftsmen, rope, nails'),h('td',null,''),h('td.sum',null,short(w.obols))):null)),
      h('p',null,h('b',null,'Hands: '),w.hands+' days of work. '+w.help),h('p',null,h('b',null,'It gives you: '),w.opens),
      h('div.home-row',null,h('button.do',{disabled:!life.purse.can(price),onclick:()=>{if(begin(life,pick)){life.host.sound?.('act');p.fill(...body())}}},price?'Begin, for '+say(price):'Begin'),!life.purse.can(price)&&h('p.soft',null,'You have '+say(life.purse.obols)+'. What you carry here yourself, you don’t have to buy.')));
  };
  const ground=()=>{const d=life.s.debts.find(x=>x.id==='plot'),left=s.parts*(PART[life.flags['home:deed']]??0);if(!owns(life))return null;if(!d)return h('p.home-rent',null,left?'The ground: this month’s part is paid. '+say(left)+' still to come.':'The ground’s paid for. It’s yours.');
    return h('p.home-rent',null,'The ground: '+say(d.obols)+' to Nikostratos, due '+(d.due-life.s.slot<=0?'today':'on the old and new day')+(left?', and '+say(left)+' after that':'')+'. ',h('button.quiet',{disabled:!life.purse.can(d.obols),onclick:()=>{life.settle('plot');p.fill(...body())}},'Pay this part'))};
  const house=()=>[h('div.home-now',null,h('figure',null,drawn(s.stage,s.choice||pick,h)),h('div',null,h('h3',null,stages[s.stage].name),h('p',null,stages[s.stage].stands||need(4,s.choice).stands),s.stage>4&&h('p.soft',null,need(4,s.choice).stands),ground())),next()];
  const inside=()=>{
    const here=things.filter(t=>s.things.includes(t.id)),room=things.filter(t=>!s.things.includes(t.id)&&t.obols&&s.stage>=t.stage),later=things.filter(t=>!s.things.includes(t.id)&&s.stage<t.stage).length;
    return [h('h3',null,here.length?'In the house':'There’s nothing in it yet'),h('ul.home-things',null,...here.map(t=>h('li',null,h('b',null,t.name[0].toUpperCase()+t.name.slice(1)),h('span',null,t.mark)))),
      room.length>0&&h('h3',null,'It has a place for'),h('ul.home-things.buy',null,...room.map(t=>h('li',null,h('b',null,t.name[0].toUpperCase()+t.name.slice(1)),h('span',null,'From '+t.from+'.'),h('button.do',{disabled:!life.purse.can(t.obols),onclick:()=>{if(life.purse.pay(t.obols,t.name)){put(life,t.id);life.host.sound?.('note');p.fill(...body())}},'aria-label':'Have '+t.name+' brought, '+say(t.obols)},'Have it brought, '+short(t.obols))))),
      later>0&&h('p.soft',null,s.stage<2?'It needs a roof first. Everything else would only get wet.':'There’s no more room. You’d have to build on.')];
  };
  const people=()=>{
    const live=household.filter(x=>s.people.includes(x.id)),may=household.filter(x=>mayJoin(life,x));
    return [h('h3',null,live.length?'At your table':'You live alone'),!live.length&&h('p',null,'There’s only you and the fig tree.'),h('ul.home-people',null,...live.map(x=>h('li',null,h('b',null,x.name),h('span',null,x.does+' Sleeps in '+x.corner+'.')))),
      ...may.map(x=>h('section.home-ask',null,h('h3',null,x.name+' could live here'),h('p',null,x.why),h('p.soft',null,'One more to feed. '+x.does),h('button.do',{onclick:()=>{join(life,x.id);life.host.sound?.('choose');p.fill(...body())}},'There’s room'))),
      live.length+may.length<4&&h('p.soft',null,'There’s room for four people at most.')];
  };
  const chest=()=>{
    const move=(a,b,id,n)=>{a.move(b,id,n);life.host.sound?.('next');p.fill(...body())};
    const column=(name,load,other,way)=>{const rows=Object.entries(load.all).filter(([id])=>goods[id]);return h('section',null,h('h3',null,name),h('p.soft',null,Math.round(load.weight*10)/10+' of '+load.limit+' kilos'),
      rows.length?h('ul',null,...rows.map(([id,n])=>h('li',null,h('span',null,h('b',null,goods[id].name),' '+n),h('button',{onclick:()=>move(load,other,id,1),disabled:!other.fits(id,1),'aria-label':'One '+goods[id].name+' '+way},'One'),h('button',{onclick:()=>move(load,other,id,n),disabled:!other.fits(id,1),'aria-label':'All '+goods[id].name+' '+way},'All')))):h('p',null,'Empty.'))};
    if(s.stage<1)return [h('p',null,'You’ll need a wall first, to stand it against.')];
    const all=(a,b)=>{for(const [id,n] of Object.entries({...a.all}))if(goods[id])a.move(b,id,n);p.fill(...body())};
    return [h('div.home-row',null,life.wear?h('button.do',{onclick:()=>clothes(life,{home:true})},'His clothes'):null,h('button.do',{onclick:()=>all(life.satchel,life.stash)},'Put everything away'),h('button.quiet',{onclick:()=>{for(const [id,n] of Object.entries({...life.stash.all}))if(goods[id]?.feeds)life.stash.move(life.satchel,id,n>2?2:n);p.fill(...body())}},'Take food for the way')),
      h('div.home-chest',null,column('In the satchel',life.satchel,life.stash,'into the chest'),column('In the chest',life.stash,life.satchel,'into the satchel'))];
  };
  const body=()=>[tabs(),...({house,things:inside,people,chest}[view])()].filter(Boolean);
  p=open(life,{title:s.stage?'The house next door':'The ruin next door',small:date(life.s.slot).day+' '+date(life.s.slot).month.name,kind:'home',body:body(),first:()=>life.screen?.el.querySelector('.home-tabs .on')});
  return p;
}
function handwork(life,k){
  const s=mine(life);
  life.work(k,{people:s.people,neighbours:neighbours(life)},score=>{
    if(score===null)return;s.worked=life.s.slot+1;lend(life,score>.72?3:2,k);life.skill.did(k==='well'||k==='ridge'?'body':'stone',score);if(score>.72)life.name.add('stone',2,'Good work on his own wall.','house');
    life.host.setHour(Math.min(21,life.host.hour()+2));const w=need(s.stage+1,s.choice);
    life.host.card([{text:s.hands>=w.hands?'That’s the last of it. It only has to dry overnight.':score>.72?'It’s good and straight. The neighbours have been over to look at it.':'It’ll hold. The lime’ll cover up the worst of it.'}],()=>{});
  });
}

// ---- at the hearth ----
const dishes=[
  {id:'cake',name:'Barley cake with olives',takes:{barley:1,olives:1},feeds:6,text:'Kneaded with oil and eaten warm. It’ll keep him going all day.'},
  {id:'porridge',name:'Barley porridge',takes:{barley:1},feeds:5,text:'It isn’t much to look at, but everybody grew up on it.'},
  {id:'fish',name:'Fish on the coals',takes:{fish:1,oil:1},feeds:3,text:'With oil and salt, and wrapped in a fig leaf.'},
  {id:'lentils',name:'Bread, cheese and onions',takes:{bread:1,cheese:1,onions:1},feeds:5,text:'There’s nothing to cook. He only has to lay the table.'},
  {id:'wheat',name:'White bread',takes:{wheat:1},feeds:6,text:'That’s for when somebody’s coming.'},
];
const inHouse=(life,id)=>life.stash.count(id)+life.satchel.count(id);
const canCook=(life,d)=>Object.entries(d.takes).every(([id,n])=>inHouse(life,id)>=n);
export function cook(life,id){
  const d=dishes.find(x=>x.id===id);if(!d||!canCook(life,d))return false;
  for(const [g,n] of Object.entries(d.takes))if(!life.stash.take(g,n,{quiet:true}))life.satchel.take(g,n,{quiet:true});
  // Cooked food goes further: what is left stands covered by the hearth.
  life.s.fed=1;life.s.bites=(life.s.bites??0)+d.feeds;life.tell('ate',{id,home:true});return true;
}
function hearth(life){
  const h=life.host.h,s=mine(life);let p;
  const body=()=>[h('p',null,life.s.bites>=1?'There’s still something in the pot.':'The pot’s empty. The fire’s lit.'),h('ul.home-things.buy',null,...dishes.map(d=>h('li',null,h('b',null,d.name),h('span',null,d.text+' '+list(d.takes)+'.'),h('button.do',{disabled:!canCook(life,d),onclick:()=>{cook(life,d.id);p.fill(...body())},'aria-label':'Cook '+d.name},canCook(life,d)?'Cook it':'Not in the house')))),
    s.stage>=3&&h('section.home-ask',null,h('h3',null,'Ask somebody in'),h('p',null,'You’ll need a jug of wine and something to eat. People remember who’s had them round.'),h('button.do',{disabled:s.guests===life.s.slot+1||!inHouse(life,'wine')||!dishes.some(d=>canCook(life,d)),onclick:()=>guests(life)},s.guests===life.s.slot+1?'They were here today':inHouse(life,'wine')?'Send word round':'There’s no wine in the house'))];
  p=open(life,{title:s.stage>=2?'The hearth':'A ring of stones',small:'What there is to eat',kind:'home',body:body()});
}
function guests(life){
  const s=mine(life),d=dishes.find(x=>canCook(life,x));if(!d)return;cook(life,d.id);life.stash.take('wine',1,{quiet:true})||life.satchel.take('wine',1,{quiet:true});s.guests=life.s.slot+1;
  const well=s.stage>=7;life.name.add('potters',well?8:5,'He asks people in.');if(well){life.name.add('hill',4,'They dined in his house.');life.name.add('market',3,'They dined in his house.')}
  life.close();life.host.card([{text:well?'They all find a couch without too much arguing. Somebody sings the first line of a song, and the next man has to know how it goes on, and he doesn’t.':'The smith comes, and Myrto, and a man that nobody can remember inviting. They finish the jug, and the smith goes home to get another.'},{text:'When they’ve all gone, the yard’s very quiet. There are cups everywhere.'}],()=>life.host.setHour(Math.max(21,life.host.hour())));
}

// ---- sleeping ----
export function rest(life,where){
  const places={home:{home:true,text:'He slept under his own roof.'},yard:{home:true,text:'He slept in his own yard, under the awning.'},kiln:{text:'He slept up against Myrto’s kiln. It kept his back warm.'},neighbour:{text:'He slept up against the neighbour’s kiln. Nobody sent him away.'},inn:{text:'He slept at the inn by the wall, nine to a room, and somebody had the blanket.',obols:2},stoa:{text:'He slept in the stoa, with his arm through the strap of his bag. It was warm enough until midnight.'}};
  const w=places[where];if(!w||w.obols&&!life.purse.can(w.obols))return false;if(life.host.night?.(w))return true;night(life,{...w,where});return true;
}

let ears=null,visited=-1;
// What the evening's page tells of the day comes over the bus.
function hear(life){
  if(ears){for(const [k,f] of ears)off(k,f);ears=null}if(!life)return;
  const today=(k,f)=>d=>{if(life.on)f(mine(life).today,d,life)};
  ears=[...Object.entries(heardOf).map(([k,f])=>['life:'+k,today(k,f)]),['life:day',d=>{if(!life.on||!d.report)return;if(!d.quiet)night.after(life,d);mine(life).today=day0(life)}]];
  for(const [k,f] of ears)on(k,f);
}
export const home={
  id:'home',order:30,was:null,fresh,clean,at:gate,spot,plot:null,
  /** Where he stands in the morning: [x,z,yaw,pitch]: before his bed with the door in his eyes, or, without a room, looking into the court. */
  wakes:life=>{const b=life&&bedOf(life);if(b)return [...b.stand,Math.atan2(b.stand[0]-b.door[0],b.stand[1]-b.door[1]),-.04];return home.porch()},
  /** He sits on his bed when the page of the morning goes. */
  risen(life){const b=bedOf(life),hero=life.host.hero;if(b)hero?.rest?.(b,{seated:true})},
  porch:()=>[...homeAt(1.7,-4.6),Math.atan2(homeAt(1.7,-4.6)[0]-homeAt(-2.4,-8)[0],homeAt(1.7,-4.6)[1]-homeAt(-2.4,-8)[1]),-.04],
  stage:life=>mine(life).stage,has,put,lives:(life,id)=>mine(life).people.includes(id),lend,open:page,sleep:rest,cost,
  start(life){
    sync(life);visited=-1;
    hear(false);hear(life);
  },
  stop(){hear(false);home.plot?.show(finished);home.plot=null},
  // Built a little in every frame; faster while he sleeps and sees none of it.
  update(dt,life){if(home.plot)home.plot.pace=night.open?9:2.5;else if(life.host.engine?.homePlot)sync(life)},
  notice(p,life){
    const w=mine(life).today,q=home.was;if(q){const d=Math.hypot(p.x-q.x,p.z-q.z);if(d<12)w.walked+=d;q.x=p.x;q.z=p.z}else home.was={x:p.x,z:p.z};
        const near=onPlot(p.x,p.z,1),s=mine(life);
    // Who lives here says something when he comes in; once a day each.
    if(near&&s.people.length&&visited!==life.s.slot&&!life.busy){visited=life.s.slot;const x=person(s.people[life.s.slot%s.people.length]);life.host.aside?.(x.name+': “'+x.says[life.s.slot%x.says.length]+'”',6)}
  },
  offers(see,life){
    if(!life.open)return;const s=mine(life),h=life.host.hour(),open_=life.host.quests?.done('hinge')||owns(life)||s.stage>0;
    if(open_){
      if(s.stage<1)see(gate,2.6,()=>({id:'home:look',text:owns(life)?'Look over the ruin':'Look into the ruin',name:'',act:()=>page(life)}));
      else{
        const sleepy={text:'Sleep until morning',bed:true,skips:true,act:()=>rest(life,s.stage>=2?'home':'yard')},lies={...sleepy,act:()=>toBed(life,sleepy.act)};
        see(hearthAt(s.stage),1.7,()=>({id:'home:hearth',text:'Cook and eat',name:'',act:()=>hearth(life),more:[{text:'The house',act:()=>page(life)}]}));
        see(bedAt(s.stage),1.25,()=>({id:'home:bed',...lies,name:'',more:[{text:'Rest an hour',skips:true,act:()=>toBed(life,()=>life.host.card([{text:'He lies down for a bit. He only meant to close his eyes.'}],()=>life.host.setHour(life.host.hour()+1)))}]}));
        see(chestAt(s.stage),1.2,()=>({id:'home:chest',text:'Open the chest',name:'',act:()=>page(life,'chest')}));
        see(homeAt(0,-1.6),2.4,()=>({id:'home:gate',text:dark(h)?'Sleep until morning':'The house',name:'',bed:dark(h),skips:dark(h),act:dark(h)?sleepy.act:()=>page(life),more:dark(h)?[{text:'The house',act:()=>page(life)}]:[sleepy]}));
      }
    }
    // Once the gates are shut, whoever has his bed outside needs one inside.
    if((dark(h)||shut(h,life.s.slot))&&s.stage<1){
      const k=warm(life.host.quests);see(k.at,3.4,()=>({id:'sleep:kiln',text:k.text,name:'',bed:true,skips:true,act:()=>rest(life,k.where)}));
      see(stoa,6,()=>({id:'sleep:stoa',text:'Sleep in the stoa',name:'',bed:true,skips:true,act:()=>rest(life,'stoa')}));
    }
    if(dark(h))see(inn,3.2,()=>({id:'sleep:inn',text:life.purse.can(2)?'Sleep at the inn, 2 obols':'The inn wants 2 obols',name:'',bed:true,skips:true,act:()=>rest(life,'inn')}));
  },
  dawn(life,report){
    const s=mine(life),now=date(life.s.slot);
    if(s.building){
      const own=life.s.job==='build'?2:0,came=neighbours(life);s.hands=Math.min(40,s.hands+own+came);
      if(came)report.push({kind:'home',text:['','A neighbour','Two neighbours','Three neighbours'][came]+' worked on the house with him.'});
      if(ready(life)){s.stage++;s.building=false;s.hands=0;life.name.add('potters',4,stages[s.stage].name+' next to Myrto’s.');report.unshift({kind:'home',text:stages[s.stage].name+(/ and /.test(stages[s.stage].name)?' stand. ':' stands. ')+(stages[s.stage].stands||need(4,s.choice).stands)});life.tell('home',{kind:'stands',stage:s.stage});if(life.s.job==='build')life.s.job=null}
    }
    if(s.stage)s.days++;
    // The garden feeds the table; the workshop earns a little without him.
    if(s.stage>=6)life.stash.add('onions',2,{quiet:true}),life.stash.add('cheese',1,{quiet:true});
    if(s.stage>=6&&now.newMoon)life.stash.add('honey',1,{quiet:true});
    const earns=need(4,s.choice).earns;if(s.stage>=4&&earns&&s.choice){life.purse.earn(earns,s.choice==='kiln'?'Myrto’s share for the kiln':'Sold over the hatch');report.push({kind:'work',text:(s.choice==='kiln'?'Myrto fired in your kiln: ':'Sold over the hatch: ')+say(earns)+'.',obols:earns})}
    if(s.parts>0&&now.newMoon)partDue(life);
    if(owns(life)&&!s.parts&&!life.s.debts.some(d=>d.id==='plot')&&!life.flags['home:paid']){life.flags['home:paid']=true;life.name.add('potters',6,'He has paid for his ground.');report.push({kind:'home',text:'The ground’s paid for, every obol of it. Nikostratos has said so in front of three witnesses.'});life.tell('home',{kind:'paid'})}
    sync(life);
  },
  wants:{home:(n,life)=>mine(life).stage>=n,thing:(id,life)=>has(life,id),lives:(id,life)=>mine(life).people.includes(id),deed:(v,life)=>owns(life)===!!v,building:(v,life)=>mine(life).building===!!v},
  gives:{thing:(id,life)=>put(life,id),hands:(n,life)=>lend(life,n,'a favour'),lives:(id,life)=>join(life,id),ground:(v,life)=>{mine(life).parts=PARTS;partDue(life)}},
  mouths:life=>mine(life).people.length,store:life=>[0,60,160,160,200,300,300,300][mine(life).stage]+(has(life,'chest')?40:0)+(has(life,'pithos')?200:0),
  jobs:[{id:'build',name:'Build at home',days:'Building at home',who:'The house',wage:0,skill:'stone',circle:'potters',want:{building:true},text:'He’ll get two days’ work done on the house each time. There’s no pay in it, but it’s his own wall.'},
    {id:'stable',name:'At Pamphilos’ stable',days:'He mucked out, carried water and rode Korax to the olive trees',who:'Pamphilos',skill:'land',circle:'hill',want:{done:'horse'},text:'It’s water and straw and a horse that bites. The pay’s small, and Pamphilos corrects his Greek.'}],
  asIf(act,life){
    // An act begun from the menu finds the house as an ordinary year would have left it.
    const s=mine(life),n=act>5?3:act>4?2:act>3?1:0;Object.assign(s,fresh(),{stage:n});if(n){life.flags['home:deed']='parts';s.parts=act>5?6:act>4?7:8;if(n>1)Object.assign(s,{things:['mat','lamp'],people:['mikon']})}
  },
  keys:{KeyH:life=>{if(!life.open||mine(life).stage<1&&!owns(life))return false;page(life)}},
};
// One part of the price more. What was not paid last month stays on top of it.
function partDue(life){
  const s=mine(life);if(!(s.parts>0))return;const n=PART[life.flags['home:deed']]??PART.parts,old=life.s.debts.find(d=>d.id==='plot');s.parts--;
  if(old){old.obols+=n;old.told=false}else life.owe({id:'plot',to:'Nikostratos',obols:n,why:'The ground next to Myrto’s',circle:'potters'});
}
export default home;
export {HOME};

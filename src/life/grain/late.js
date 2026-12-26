// Three things to want when the house stands and the purse is full. Each costs
// a great deal, and each can be seen afterwards.
//   ship    silver lent on Nauson's ship: a quarter more if she comes home, and
//           nothing at all if she does not. He is told how likely that is, and
//           the odds are even: in the long run nobody grows rich by it.
//   gift    a stone on the Acropolis with his name in it, for anybody to read.
//   bowls   four neighbours in the hungry winter, fed out of his own jar.
// And in the siege nobody pays for work what he paid before.
// The sums are ours and stand in one table (`sums`). Attested are the loan and
// its danger (Demosthenes 35.10-13, later), gifts of a tenth or of first fruits
// by potters, a washerwoman (IG I³ 794) and others, and
// that many died of hunger that winter (Xenophon, Hellenika 2.2.11, 2.2.21).
import {slot as at,span,date} from '../calendar.js';
import {homeAt} from '../../world/home-site.js';
import {open} from '../screen.js';
import {say} from '../money.js';
import {goods} from '../goods.js';
import {supply} from '../market/prices.js';
const SIEGE=at('Maimakterion',1,1),PEACE=at('Mounichion',18,1),LOST=at('Boedromion',6,1);
export const sums={stakes:[120,300,600],voyage:6,
  summer:{more:1/4,lost:1/5},late:{more:1/3,lost:1/4},     // even odds: (1+more)*(1-lost)=1
  gifts:{plaque:60,basin:300,pillar:900},carving:3,siegePay:.4};
const besieged=s=>s>=SIEGE&&s<PEACE,roll=n=>{let a=Math.imul(n*53+19,2654435761)>>>0;a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);return((a^a>>>14)>>>0)/4294967296};
export const spots={archias:[-7265,2965],gift:[-94,-27],bowls:homeAt(9.3,1.5)};
const mine=life=>life.mine('late'),done=(life,q)=>!!life.host.quests?.done?.(q);

// ---- the ship ----
/** The terms today, or null: the sea is open from spring to autumn, and nobody lends on a ship that would come home to a lost fleet. */
export function terms(s){const m=((Math.floor(s/6)%12)+12)%12;if(!(m>=9||m<=2)||s>=LOST-sums.voyage&&s<PEACE)return null;return {...(m===2?sums.late:sums.summer),late:m===2,back:s+sums.voyage}}
export const comes=(s,t)=>roll(s*7+3)>=t.lost;
const odds={5:'One in five',4:'This late in the year it’s one in four'};
function lend(life,n){const s=life.s.slot,t=terms(s),m=mine(life);if(!t||m.ship||!life.purse.pay(n,'Lent on Nauson’s ship'))return false;m.ship={out:s,back:t.back,obols:n,gets:Math.round(n*(1+t.more)),home:comes(s,t)};life.host.save?.();return true}
export {lend};
function harbour(life){
  const h=life.host.h,m=mine(life),t=terms(life.s.slot),done=()=>life.close();if(!t)return;
  const l=t.late?'a third':'a quarter',body=[h('p.days-text',null,'“It’s the same as always,” says Archias. “She goes up to the Pontos, and she’s home in a month. '+(l[0].toUpperCase()+l.slice(1))+' on top, if she comes in. If she goes down, nobody owes anybody anything.”'),h('p.days-text',null,'“And how often do they go down?” “'+odds[t.late?4:5]+'. I’ve been counting for thirty years. If anybody tells you anything else, he’s got a ship to sell.”')];
  const buttons=sums.stakes.map(n=>h('button.days-way',{disabled:!life.purse.can(n),onclick:()=>{if(lend(life,n)){done();life.host.aside('“'+say(n)+',” says Archias, and he presses his ring into the wax. “Now you’ll be looking at the weather every morning, like me.”',7)}}},'Put in '+say(n),h('small',null,say(Math.round(n*(1+t.more)))+' if she comes home')));
  open(life,{title:'A share in the ship',small:'Archias, who lends money on ships',kind:'days',body:[...body,h('div.days-ways',null,...buttons)]});
}
function landed(life,report){
  const m=mine(life),x=m.ship;if(!x||life.s.slot<x.back)return;m.ship=null;m.trips++;
  if(x.home){life.purse.earn(x.gets,'Nauson’s ship came home');report.push({kind:'work',text:'Nauson’s ship is in! Archias has sent '+say(x.gets)+' round.',obols:x.gets});if(x.obols>=300&&!m.grain){m.grain=true;life.name.add('harbour',3,'His silver brought grain home.')}life.hear({id:'late:ship:'+x.out,text:'There’s wheat on the quay, and it came in on the Partridge. They say one of the potters had money in her.',until:life.s.slot+2,from:'the harbour'})}
  else{m.lost++;report.push({kind:'late',text:'Nauson’s ship went down off the Bosporos. He and the crew got ashore, hanging on to the mast. The '+say(x.obols)+' he put in are gone.'});if(m.lost===1)life.name.add('harbour',4,'He lost silver at sea, and he didn’t make a fuss.')}
}

// ---- the stone ----
export const gifts=[
  {id:'plaque',name:'A painted clay plaque on a post',text:'It’s two hands high, with a potter at his wheel. It won’t last for ever, out in the rain.',gods:2},
  {id:'basin',name:'A marble basin on a foot',text:'It’s for the water at the entrance. The doves will be in it as well.',gods:5},
  {id:'pillar',name:'A marble pillar with a bronze owl',text:'It’s as tall as a man. You’ll be able to see it from the gate.',gods:8}];
// Attic letters of the time before Eukleides: E for η, O for ω, ΧΣ for ξ, and H for the breath.
const HEAD=['ΛΥΚΟΣ','ΑΝΕΘΕΚΕΝ','ΤΑΘΕΝΑΙΑΙ'];
export const lines=[
  {id:'tenth',name:'A tenth of what his hands have earned',greek:['ΔΕΚΑΤΕΝ'],read:'“Lykos set me up for Athena: a tenth.”'},
  {id:'vow',name:'As he had vowed',greek:['ΕΥΧΣΑΜΕΝΟΣ'],read:'“Lykos set me up for Athena, as he had vowed.”'},
  {id:'mates',name:'For those who rowed with him',greek:['ΗΥΠΕΡΤΟΝ','ΣΥΝΝΑΥΤΟΝ'],read:'“Lykos set me up for Athena, for those who rowed with him.”'}];
export const words=g=>[...HEAD,...lines.find(l=>l.id===g.line).greek];
export function order(life,kind,line){const m=mine(life),n=sums.gifts[kind];if(m.gift||!n||!lines.some(l=>l.id===line)||!life.purse.pay(n,'A gift for the goddess'))return false;m.gift={kind,line,from:life.s.slot+sums.carving};life.name.add('gods',gifts.find(g=>g.id===kind).gods,'A stone with his name, on the rock.');life.host.save?.();return true}
export const standing=life=>{const g=mine(life).gift;return g&&life.s.slot>=g.from?g:null};
function rock(life,kind=null){
  const h=life.host.h,m=mine(life);
  if(!kind)return open(life,{title:'Room for a stone',small:'On the Acropolis',kind:'days',body:[h('p.days-text',null,'It isn’t only kings and generals up here. There’s a stone from a washerwoman, and one from a potter, and one from a fisherman, all with their names on. And there’s a bit of rock with nothing on it.'),h('div.days-ways',null,...gifts.map(g=>h('button.days-way',{disabled:!life.purse.can(sums.gifts[g.id]),onclick:()=>rock(life,g.id)},g.name+', '+say(sums.gifts[g.id]),h('small',null,g.text))))]});
  open(life,{title:'What shall it say?',small:'Under the name',kind:'days',body:[h('p.days-text',null,'“Lykos set me up for Athena.” There’s room for one more line.'),h('div.days-ways',null,...lines.map(l=>h('button.days-way',{onclick:()=>{if(order(life,kind,l.id)){life.close();life.host.aside('Euthydikos measures the rock with his thumb. “Give me three days,” he says. “And don’t come and watch, it makes me nervous.”',7)}}},l.name)))]});
}

// ---- the bowls ----
export const hungry=[
  {id:'philte',name:'Philte',called:'a girl with two bowls',who:{seed:6121,sex:'women',age:'child',cloth:0x9c6b4a,cap:false},here:'One of them’s for her mother, who can’t get up. She says so straight away, in case anybody thinks she’s greedy.',
    full:'“Mother’s up again,” says Philte. “She says I’ve grown out of my dress and it’s your fault. And I’m to say thank you.”',some:'“You gave us some, sometimes,” says Philte. “I always took it home first. I didn’t eat hers. I only licked it.”',none:'Philte’s only got one bowl with her now. She sees him, and crosses over to the other side of the street.'},
  {id:'aristeas',name:'Aristeas',called:'an old man who is only passing',who:{seed:6152,sex:'men',age:'elder',dress:'himation',cloth:0x8d8672},here:'He says he’s just passing. He’s passed four times this morning. He’s got the bowl behind his back.',
    full:'“I walked up to my daughter’s this morning,” says Aristeas. “And back again. She didn’t believe it. I had to go in and sit down so that she could look at me.”',some:'“I’m still here,” says Aristeas. “I’m not what I was. But I’m here, thank you.”',none:''},
  {id:'habron',name:'Habron',called:'a rower with one good arm',who:{seed:6187,sex:'men',age:'adult',dress:'tunic',cloth:0x77684f},here:'He came home without his ship. He offers to carry something for it. Then he remembers about his arm.',
    full:'“I’ve got a boat,” says Habron. “Well, I’ve got a third of one. You’ll be getting a fish off me every new moon. No, you will.”',some:'“I kept count of those bowls,” says Habron. “I don’t mean there weren’t enough. I just wanted you to know that I know.”',none:'“You’d got six of your own to feed,” says Habron. “I know. It’s all right.” He doesn’t stop to talk.'},
  {id:'simo',name:'Simo',called:'a midwife who has stopped working',who:{seed:6214,sex:'women',age:'elder',cloth:0x5d6a72,cap:true},here:'Nobody’s having any babies, she says, not since the autumn. So nobody’s paying her.',
    full:'“Seven this month,” says Simo. “They’re all coming at once, now there’s bread. One of them’s called Lykos. That was my idea. The mother wanted Demetrios.”',some:'“You opened your door,” says Simo. “Not always. But I knocked at a lot of doors that winter, and I know which ones opened.”',none:'Simo says good day to him, and walks on.'}];
export const START=SIEGE+2,DAYS=PEACE-START;
/** How they come through it: full, some, none. */
export const share=(life,id)=>{const n=(mine(life).bowls[id]??0)/DAYS;return n>=.6?'full':n>=.2?'some':'none'};
export const alive=(life,id)=>life.s.slot<PEACE-12||id!=='aristeas'||(mine(life).bowls.aristeas??0)/DAYS>=.2;
const jar=life=>Object.entries(life.stash.all).reduce((n,[id,k])=>n+(goods[id]?.feeds??0)*k,0);
export const cost=life=>{const n=span(life.s.slot);return {days:n,obols:Math.max(1,Math.ceil(n*life.price('bread')/2))}};
const today=life=>{const m=mine(life);if(m.day!==life.s.slot){m.day=life.s.slot;m.fed=[]}return m};
export function fill(life,id,how='jar'){
  const m=today(life),c=cost(life);if(!besieged(life.s.slot)||life.s.slot<START||m.fed.includes(id)||!hungry.some(p=>p.id===id)||!alive(life,id))return false;
  if(how==='jar'){if(jar(life)<c.days)return false;life.feed(life.stash,c.days)}else if(!supply(life.s.slot)||!life.purse.pay(c.obols,'Bread for the neighbours'))return false;
  m.fed.push(id);m.bowls[id]=(m.bowls[id]??0)+1;life.host.save?.();return true;
}
export const coming=life=>{const s=life.s.slot;return done(life,'w-store')&&s>=START&&s<PEACE?hungry.filter(p=>alive(life,p.id)):s>=PEACE&&s<PEACE+24&&done(life,'w-walls')?hungry.filter(p=>alive(life,p.id)):[]};
function bowls(life){
  const h=life.host.h,m=today(life),c=cost(life),have=jar(life),rows=coming(life).map(p=>{const got=m.fed.includes(p.id),ok=have>=c.days,buy=!ok&&supply(life.s.slot)>0&&life.purse.can(c.obols);
    return h('button.days-way',{disabled:got||!ok&&!buy,onclick:()=>{if(fill(life,p.id,ok?'jar':'silver'))bowls(life)}},got?p.name+' has some':ok?'Fill the bowl for '+p.name:'Buy bread for '+p.name+', '+say(c.obols),h('small',null,got?'Until the next day that you see.':p.here))});
  open(life,{title:'Bowls',small:'In the street, in the hungry winter',kind:'days',body:[h('p.days-text',null,'They’re standing a little way up the street, as if they’d just happened to meet there. To fill one bowl until the next day that you see takes '+c.days+(c.days>1?' measures':' measure')+' out of the jar. You’ve got '+Math.floor(have)+' in there, and your own people are eating from it too.'),h('p.days-text',null,'The others in the street give them something as well, when they can. It won’t be enough for everybody.'),h('div.days-ways',null,...rows)]});
}
function thanks(life){for(const p of hungry){const m=mine(life);if(m.said.includes(p.id)||!alive(life,p.id))continue;m.said.push(p.id);const k=share(life,p.id);life.host.aside(p[k],8);if(k!=='none')life.name.add('potters',k==='full'?3:1,p.name+' hasn’t forgotten.');life.host.save?.();return}
  }
let stage=null,loading=false;const shut=()=>{stage?.end();stage=null;loading=false};
const busy=(life,[x,z],r)=>{const Q=life.host.quests;return !!Q?.active?.().some(q=>{const a=Q.step(q)?.at;return Array.isArray(a)&&Number.isFinite(a[0])&&Math.hypot(a[0]-x,a[1]-z)<r})};
/** What is to be seen at this moment: which place, and who or what is there. */
export function scene(life,p){
  const near=(s,r)=>Math.hypot(p.x-s[0],p.z-s[1])<r,h=p.hour;
  if(near(spots.gift,stage?.id==='gift'?170:140)){const g=standing(life);if(g)return {id:'gift',g}}
  if(near(spots.archias,90)&&done(life,'g-ship')&&h>=7&&h<18.5&&terms(life.s.slot)&&!busy(life,spots.archias,60))return {id:'archias'};
  if(near(spots.bowls,75)&&h>=7&&h<19.5&&!busy(life,spots.bowls,5)){const who=coming(life);if(who.length)return {id:'bowls',who}}
  return null;
}
export const late={
  id:'late',fresh:()=>({ship:null,trips:0,lost:0,grain:false,gift:null,bowls:{},said:[],day:-1,fed:[]}),
  clean(r){
    const f=late.fresh();if(!r||typeof r!=='object')return f;const n=(v,d=0)=>Number.isFinite(v)?Math.max(-1,Math.round(v)):d,x=r.ship,g=r.gift,known=hungry.map(p=>p.id);
    if(x&&['out','back','obols','gets'].every(k=>Number.isFinite(x[k])))f.ship={out:x.out,back:x.back,obols:x.obols,gets:Math.min(x.gets,x.obols*2),home:!!x.home};
    if(g&&sums.gifts[g.kind]&&lines.some(l=>l.id===g.line)&&Number.isFinite(g.from))f.gift={kind:g.kind,line:g.line,from:g.from};
    for(const id of known)if(r.bowls?.[id]>0)f.bowls[id]=n(r.bowls[id]);const list=v=>Array.isArray(v)?v.filter(id=>known.includes(id)):[];
    return Object.assign(f,{trips:n(r.trips),lost:n(r.lost),grain:!!r.grain,day:n(r.day,-1),said:list(r.said),fed:list(r.fed)});
  },
  /** What a piece of work or a day's work brings now. */
  paid:(n,life)=>n>0&&besieged(life.s.slot)?Math.max(1,Math.round(n*sums.siegePay)):n,
  dawn(life,report){
    landed(life,report);const m=mine(life),s=life.s.slot;if(m.gift&&s===m.gift.from)report.push({kind:'home',text:'Your stone’s up on the Acropolis. Euthydikos has painted the letters red, so that you can read them from the path.'});
    if(s===PEACE-12&&done(life,'w-store')&&!alive(life,'aristeas'))report.push({kind:'late',text:'Aristeas hasn’t been past for some days. They carried him out this morning, before it got light. His bowl was on the shelf. He’d washed it.'});
  },
  offers(see,life){
    if(!life.open)return;const h=life.host.hour(),s=life.s.slot,m=mine(life);
    if(done(life,'g-ship')&&h>=7&&h<18.5&&terms(s)&&!busy(life,spots.archias,60))see(spots.archias,3.4,()=>({id:'late:ship',text:'Talk',name:'to Archias about a share',act:()=>m.ship?life.host.aside('“She’s still out,” says Archias, “and your '+say(m.ship.obols)+' with her. No, I haven’t heard anything. You asked me yesterday.”',6):harbour(life)}));
    if(done(life,'g-ship')&&h>=6&&h<20){const g=m.gift;if(!g)see(spots.gift,2.6,()=>({id:'late:gift',text:'Look at the free place',name:'',act:()=>rock(life)}));else if(standing(life))see(spots.gift,3,()=>({id:'late:read',text:'Read the letters',name:'',act:()=>life.host.card([{title:words(g).join(' '),text:lines.find(l=>l.id===g.line).read}])}))}
    if(h>=7&&h<19.5&&coming(life).length&&!busy(life,spots.bowls,5)){if(s<PEACE)see(spots.bowls,4,()=>({id:'late:bowls',text:'Look at who is standing there',name:'',act:()=>bowls(life)}));else if(hungry.some(p=>!m.said.includes(p.id)&&alive(life,p.id)))see(spots.bowls,4,()=>({id:'late:thanks',text:'Talk',name:'to the neighbours',act:()=>thanks(life)}))}
  },
  notice(p,life){
    if(!life.host.engine)return;const w=scene(life,p),key=w&&w.id+(w.who?w.who.map(x=>x.id).join():'');
    if(stage&&stage.key!==key)shut();if(!w){loading=false;return}
    if(!stage&&!loading){loading=true;import('./late-stage.js').then(L=>{if(loading&&life.on)stage=new L.Show(life,{...w,key})}).catch(e=>console.warn('[late]',e))}
  },
  update(dt){stage?.update(dt)},start(){shut()},stop(){shut()},
};
export {PEACE,SIEGE,LOST};

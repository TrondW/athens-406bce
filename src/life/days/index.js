// The year: which feast it is, and what small thing happens today. A feast is
// told a lived day ahead and in the morning; nothing is lost by missing one.
// The place asks once he is near it; what is only seen is said in passing.
import {date,slot as slotOf,season} from '../calendar.js';
import {open} from '../screen.js';
import {festivals,walkPlace} from './festivals.js';
import {deck,places} from './deck.js';
export {festivals,deck,places};
const SIEGE=slotOf('Maimakterion',1,1),PEACE=slotOf('Mounichion',18,1),LOST=slotOf('Boedromion',6,1);
export const besieged=s=>s>=SIEGE&&s<PEACE;
const roll=(s,k)=>{let a=Math.imul(s*31+k*17+7,2654435761)>>>0;a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);return((a^a>>>14)>>>0)/4294967296};
const within=([a,b],h)=>h>=a&&h<b,seasonNo=s=>{let n=0;for(let i=1;i<=s;i++)if(season(i)!==season(i-1))n++;return n};
export const feasts=s=>{const d=date(s);return festivals.filter(f=>f.on[0]===d.month.name&&f.on[1]===d.day&&!(f.from&&s<slotOf(...f.from))&&!(f.not==='siege'&&besieged(s)))};
/** What could happen on this lived day; seen: {id: the slot it was drawn on}. */
export function possible(s,seen={},meets=()=>true){
  const now=season(s),n=seasonNo(s);
  return deck.filter(c=>(!c.in||c.in.includes(now))&&(c.siege===undefined||c.siege===besieged(s))&&(!c.from||s>=slotOf(...c.from))&&(!c.to||s<slotOf(...c.to))&&!(seen[c.id]!==undefined&&(seasonNo(seen[c.id])===n||s-seen[c.id]<12))&&(!c.want||meets(c.want)));
}
export function draw(s,seen,meets){
  const out=[],n=feasts(s).length||besieged(s)||possible(s,seen,meets).length<16?1:roll(s,3)<.45?2:1;
  for(let k=0;k<n;k++){const from=possible(s,seen,meets).filter(c=>!out.some(o=>o.at===c.at));if(!from.length)break;
    // What has never happened comes first, then what is longest ago.
    // What belongs to one summer or one winter of the city’s own story does not wait for that.
    const now=from.filter(c=>c.first&&seen[c.id]===undefined);if(now.length)from.splice(0,from.length,...now);
    from.sort((a,b)=>(seen[a.id]??-1)-(seen[b.id]??-1));const old=seen[from[0].id]??-1,best=from.filter(c=>(seen[c.id]??-1)===old),c=best[Math.floor(roll(s,k)*best.length)];out.push(c);seen[c.id]=s}
  return out;
}
/** Where a feast can be walked into: day, hours, place, how near he must be. stage.js has the rest. */
export const where=[{id:'jugs',on:['Anthesterion',12],hours:[8,23],at:festivals.find(f=>f.id==='jugs').at,r:75},{id:'race',on:['Hekatombaion',24],hours:[17,23],at:[-684,-766],r:120},{id:'ring',on:['Elaphebolion',12],hours:[7,18],at:[-348.6,-468.1],r:85}];
const titles={lane:'In the street',lane3:'In the street',dip:'At the double gate',agora:'In the Agora',heroes:'Under the ten heroes',altar:'By the altar',quay:'At the harbour',hill:'On the hill',gate:'At the Piraeus Gate'};
const mine=life=>life.mine('days');
const today=life=>{const m=mine(life),s=life.s.slot;if(m.day!==s){m.day=s;m.done=[];m.cards=draw(s,m.seen,w=>life.meets(w)).map(c=>c.id)}return m};
const byId=new Map(deck.map(c=>[c.id,c]));
/** What stands today, for the page and the tests: feasts and happenings not yet answered. */
export function standing(life){const m=today(life);return [...feasts(life.s.slot),...m.cards.map(id=>byId.get(id))].filter(x=>x&&!m.done.includes(x.id))}
function answer(life,x,a,score){
  const m=today(life);if(m.done.includes(x.id))return null;if(a.want&&!life.meets(a.want))return null;
  if(a.cost&&!life.satchel.take(a.cost,1)&&!life.stash.take(a.cost,1))return null;
  m.done.push(x.id);if(x.on){m.kept[x.id]=(m.kept[x.id]??0)+1}life.give(a.give,x.name??'',x.on?'feast':'happening');life.tell('days',{id:x.id,feast:!!x.on,score});life.host.save?.();return a.say;
}
export {answer};
/** Every way of taking part: the answers, the place in the procession, the contest. */
export function ways(life,x){
  const list=[...(x.ask??[])];if(x.place){const w=walkPlace(life.name.rank,!!life.flags['home:deed']);list.unshift({text:'Walk with them',...w})}return list;
}
export function page(life,x){
  const h=life.host.h,text=[...(x.lost&&life.s.slot>=LOST&&life.s.slot<PEACE?[x.lost]:[x.text].flat())],done=()=>{life.close()};
  const say=t=>{leaf.fill(h('p.days-text',null,t),x.source&&h('p.days-source',null,x.source),h('button.do',{onclick:done},'Go on'));leaf.shown?.()};
  const poor=a=>a.want?.obols?'He does not have it.':a.cost?'He has none.':'He would have to learn it first.';
  const buttons=ways(life,x).map(a=>{const can=!a.want||life.meets(a.want);return h('button.days-way',{disabled:!can,onclick:()=>{const t=answer(life,x,a);if(t)say(t)}},a.text,!can&&h('small',null,poor(a)))});
  if(x.work)buttons.unshift(h('button.days-way.do',{onclick:()=>{life.close();life.work(x.work.name,{},score=>{if(score===null)return;const good=score>=.6;const t=answer(life,x,{say:good?x.work.good:x.work.poor,give:good?x.work.give:{name:{[Object.keys(x.work.give.name)[0]]:2}}},score);if(t)life.host.aside(t,8)})}},x.work.text));
  const leaf=open(life,{title:x.name??titles[Object.keys(places).find(k=>places[k]===x.at)]??'In the street',small:life.date.day+' '+life.date.month.name,kind:'days',body:[...text.map(t=>h('p.days-text',null,t)),h('div.days-ways',null,...buttons)]});return leaf;
}
export const days={
  id:'days',fresh:()=>({seen:{},kept:{},day:-1,cards:[],done:[]}),
  clean:r=>r&&typeof r==='object'?{seen:Object.fromEntries(Object.entries(r.seen??{}).filter(([k,v])=>byId.has(k)&&Number.isFinite(v))),kept:{...r.kept},day:Number.isFinite(r.day)?r.day:-1,cards:(Array.isArray(r.cards)?r.cards:[]).filter(id=>byId.has(id)),done:Array.isArray(r.done)?r.done.map(String):[]}:null,
  dawn(life,report){
    const s=life.s.slot;today(life);const now=feasts(s),next=feasts(s+1);
    for(const f of now)report.push({kind:'feast',text:f.name+'. '+f.eve});
    if(!now.length&&next.length)report.push({kind:'feast',text:'Soon: '+next.map(f=>f.name.toLowerCase()).join(', and ')+'.',waits:true});
    for(const f of next)life.hear({id:'feast:'+f.id+':'+(s+1),text:f.eve,until:s+1,from:'the street'});
  },
  // Four times a second: what is only seen is said when he comes by, if nothing else is speaking.
  notice(p,life){
    this._stage(p,life);if(!life.open||life.busy)return;const m=today(life);if(!m.cards.length)return;if(life.host.busy?.())return;
    for(const id of m.cards){const c=byId.get(id);if(!c||c.ask||m.done.includes(id)||Math.hypot(p.x-c.at[0],p.z-c.at[1])>(c.r??9)||!within(c.hours,p.hour))continue;
      if(life.t-(this.said??-99)<20)return;this.said=life.t;m.done.push(id);life.host.aside(c.text,7);life.tell('days',{id});return}
  },
  offers(see,life){
    if(!life.open)return;const h=life.host.hour();
    for(const x of standing(life)){if(!x.ask&&!x.work&&!x.place||!within(x.hours,h))continue;
      see(x.at,x.on?6:4.5,()=>({id:'days:'+x.id,text:x.on?'Join in':'See what is going on',name:x.on?x.name:'',act:()=>page(life,x)}))}
  },
  start(){this.said=-99;this.stop()},
  // Three of the feasts can be walked into (stage.js). On every other day this is one look at the calendar.
  _stage(p,life){
    if(!life.host.engine)return;const s=life.s.slot;if(this.slot!==s){this.slot=s;const d=date(s);this.on=life.open&&!besieged(s)?where.find(w=>w.on[0]===d.month.name&&w.on[1]===d.day)??null:null}
    const w=this.on,near=w&&within(w.hours,p.hour)&&Math.hypot(p.x-w.at[0],p.z-w.at[1])<w.r*(this.stage||this.building?1.25:1);
    // From one feast to another without a day between them, as after a long sleep: the old one goes first.
    if((this.stage||this.building)&&this.shows!==(w?.id??null)){this.stage?.end();this.stage=null;this.building=false}
    if(near&&!this.stage&&!this.building){this.building=true;const id=this.shows=w.id;import('./stage.js').then(m=>{if(this.building&&!this.stage&&this.shows===id&&life.on)this.stage=new m.Stage(life,w.id)}).catch(e=>console.warn('[days] the feast',e))}
    else if(!near&&(this.stage||this.building))this.stop();
  },
  update(dt){this.stage?.update(dt)},
  stop(){this.stage?.end();this.stage=null;this.building=false;this.slot=undefined},
};
export const works={'d-torch':()=>import('./works/torch.js').then(m=>m.default),'d-boat':()=>import('./works/boat.js').then(m=>m.default)};

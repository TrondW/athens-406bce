// What is due: one small thing at a time, on a named day, to somebody he likes
// (threads.js); the larder of the hungry winter (winter.js); and the next date
// that matters (dates.js). The rules are the fair ones of the design notes:
// told two lived days ahead, seen beside the person, at least two ways out,
// one of which costs only pride, and a way back afterwards.
//
// life.pressure: 'gentle' gives twice the time and asks for less, 'off' asks
// for nothing. In the siege the winter itself is the thread.
import {goods} from '../goods.js';
import {say} from '../money.js';
import {date} from '../calendar.js';
import {open} from '../screen.js';
import {underway} from '../nights.js';
import {on,off} from '../../game/bus.js';
import {siege} from '../market/prices.js';
import {neighbours,anchorAt} from '../people/neighbours.js';
import {inside,dusk} from '../hud/gates.js';
import {threads,byId,pawn} from './threads.js';
/** What lies with Theano: his cloak, or his blanket as long as he owns none (life/wear/state.js). */
const pledge=life=>life.wear?.pawned??'cloak',as=(text,it)=>it==='cloak'?text:text.replaceAll('cloak',it);
import {nextDate,theDay} from './dates.js';
import * as winter from './winter.js';
export {nextDate};
const EVERY=5,DAYS=2,STAYS=6,AGAIN=24,HOURS=3;
export const stoa=[-363,-482],kiln=[-645.2,-819.4];
const settled=life=>{const Q=life.host.quests;return !Q?.byId?.has('hinge')||Q.done('hinge')}; // the first night at Myrto's is over
const mine=life=>life.mine('dues'),folk=new Map(neighbours.map(n=>[n.id,n]));
const fill=(t,life,x,n=x.n)=>t.replaceAll('{day}',theDay(x.due,life.s.slot)).replaceAll('{n}',say(n));
/** Where the person of a thread is at this hour, and where the thing stands that it is about. */
export function place(t,hour){
  const a=t.at?hour>=t.hours[0]&&hour<t.hours[1]?t.at:null:(k=>k&&[k[2],k[3]])(anchorAt(folk.get(t.who),hour)),base=t.at??folk.get(t.who).at[0].slice(2,4),side=t.side??[1.3,.6];
  return {at:a,thing:[base[0]+side[0],base[1]+side[1]]};
}
const food=life=>['satchel','stash'].reduce((n,k)=>n+Object.entries(life[k].all).reduce((m,[id,c])=>m+(goods[id]?.feeds??0)*c,0),0);
/** What Myrto and the others ask for: they can guess what is in his purse, and ask for a little more than that. Whoever is building is asked for less. */
export function sum(t,life){
  const [lo,most]=t.silver,hi=life.flags['home:deed']?Math.min(most,48):most,k=life.pressure==='gentle'?.6:1;return Math.max(12,Math.round(Math.min(hi,Math.max(lo,life.purse.obols*(t.back?1:.4)+(t.back?20:0)))*k/6)*6);
}
/** The next one: what has never been asked first, then what is longest ago. */
export function choose(life,m){
  const s=life.s.slot;return threads.filter(t=>(m.was[t.id]===undefined||s-m.was[t.id]>=AGAIN)&&(!t.want||life.meets(t.want))).sort((a,b)=>(m.was[a.id]??-1)-(m.was[b.id]??-1))[0]??null;
}
export function begin(life,t,report=[]){
  const m=mine(life),s=life.s.slot;m.now={id:t.id,due:s+DAYS*(life.pressure==='gentle'?2:1),n:t.silver?sum(t,life):t.food?Math.ceil(t.food*(life.pressure==='gentle'?.6:1)):1,said:s,delay:false,worked:-1,missed:false};m.was[t.id]=s;
  report.unshift({kind:'due',text:fill(t.tell,life,m.now)});return m.now;
}
const close=(life,m,end)=>{const x=m.now;m.done={id:x.id,end,slot:life.s.slot};m.now=null;m.next=life.s.slot+EVERY-DAYS;life.host.save?.()};
/** What there is to do about it. Each returns what is said, or null. */
export const ways={
  can(life,x=mine(life).now){const t=byId.get(x?.id);return !!t&&(t.silver?life.purse.can(x.n):t.food?food(life)>=x.n:mine(life).pot||life.satchel.has(t.goods)||life.stash.has(t.goods))},
  pay(life){
    const m=mine(life),x=m.now,t=byId.get(x?.id);if(!t||!ways.can(life))return null;const late=x.missed;let text=late?t.later:t.pay;
    if(t.silver){if(!life.purse.pay(x.n,t.title+', '+t.name))return null;if(t.back)m.back.push({id:t.id,n:Math.round(x.n*t.back[0]),at:life.s.slot+(life.flags['home:deed']?2:t.back[1])})}
    else if(t.food){const left=life.feed(life.satchel,x.n);if(left)life.feed(life.stash,left)}
    else if(m.pot)m.pot=false;else{if(!life.satchel.take(t.goods,1))life.stash.take(t.goods,1);text=late?t.later:t.bought}
    life.name.add(t.circle,late?2:4,late?'Late, but he came: '+t.title+'.':t.title+', on the day.');close(life,m,late?'later':'paid');return text;
  },
  /** Three hours of his day are worth a third of it. */
  canWork:life=>{const x=mine(life).now,t=byId.get(x?.id);return !!t?.work&&x.worked!==life.s.slot&&life.host.hour()<=17},
  work(life){
    const m=mine(life),x=m.now,t=byId.get(x?.id);if(!ways.canWork(life))return null;x.whole??=x.n;x.worked=life.s.slot;x.n=Math.max(0,x.n-Math.ceil(x.whole/3));
    if(x.n===0){life.name.add(t.circle,3,t.title+', worked off.');close(life,m,x.missed?'later':'paid')}life.host.save?.();return t.work;
  },
  canDelay:life=>{const x=mine(life).now;return !!x&&!x.delay&&!x.missed},
  delay(life){const m=mine(life),x=m.now,t=byId.get(x?.id);if(!ways.canDelay(life))return null;x.delay=true;x.due+=2;life.name.add(t.circle,-1,'Asked '+t.name+' for two more days.');life.host.save?.();return t.delay},
  pawn(life){const m=mine(life),x=m.now;if(m.pawn||!x||!byId.get(x.id).silver||life.purse.can(x.n))return null;const n=Math.min(pawn.most,x.n);const it=life.wear?life.wear.pledge():'cloak';m.pawn={n,at:life.s.slot};life.purse.earn(n,'The '+it+', with Theano');life.host.save?.();return as(pawn.give,it)},
  price:life=>{const p=mine(life).pawn;return p?Math.ceil(p.n*(1+pawn.more)):0},
  redeem(life){const m=mine(life);if(!m.pawn||!life.purse.pay(ways.price(life),'The '+pledge(life)+', back from Theano'))return null;m.pawn=null;life.wear?.show();life.host.save?.();return pawn.back},
};
function page(life){
  const h=life.host.h,m=mine(life),x=m.now,t=byId.get(x?.id);if(!t)return;let leaf;
  const said=text=>{if(!text)return;leaf.fill(h('p.days-text',null,text),h('button.do',{onclick:()=>life.close()},'Go on'));leaf.shown?.()};
  const row=(text,small,can,act,main)=>h('button.days-way'+(main?'.do':''),{disabled:!can,onclick:act},text,small&&h('small',null,small));
  const can=ways.can(life),have=t.silver?'He has '+(life.purse.obols?say(life.purse.obols):'nothing')+'.':t.food?'He has food for '+Math.floor(food(life))+(Math.floor(food(life))===1?' day.':' days.'):'He hasn’t got one yet.';
  leaf=open(life,{title:t.title,small:t.name+', '+(x.missed?'the day’s gone by':'for '+theDay(x.due,life.s.slot)),kind:'days',body:[
    h('p.days-text',null,x.missed?t.missed:fill(t.more,life,x)),h('div.days-ways',null,
      row(t.silver?'Give '+t.name+' '+say(x.n):t.food?'Give him food for '+x.n+' days':'Hand over the jug',can?null:have,can,()=>said(ways.pay(life)),can),
      t.work&&row('Work some of it off',ways.canWork(life)?'Three hours, for a third of it':x.worked===life.s.slot?'He’s done that once today.':'It’s too late in the day.',ways.canWork(life),()=>{const text=ways.work(life);if(!text)return;life.close();life.host.card([{text}],()=>life.host.setHour(life.host.hour()+HOURS))}),
      !x.missed&&row('Ask for two more days',x.delay?'He’s asked once already.':'It’s embarrassing, but it doesn’t cost anything.',ways.canDelay(life),()=>said(ways.delay(life))),
      t.silver&&!can&&!m.pawn&&h('p.days-text',null,'Theano, under the cloaks in the Agora, lends on a cloak'+(life.wear&&!life.wear.best()?', or on the blanket of a man who has no cloak.':'.')))]});
  return leaf;
}
/** For the page Now: what it is about, where, and until when. */
export function owed(life){
  const x=mine(life).now,t=byId.get(x?.id);if(!t)return null;const p=place(t,life.host.hour());
  return {title:t.title,task:(t.silver?say(x.n)+' for '+t.name:t.food?'Food for '+x.n+' days, for '+t.name:'A jug, for '+t.name)+(x.missed?'. The day’s gone by, but it isn’t too late.':', by '+theDay(x.due,life.s.slot)+'.'),where:t.where,at:p.at??p.thing};
}
let stage=null,loading=false,ears=[];
const clear=()=>{stage?.end();stage=null;loading=false};
export const dues={
  id:'dues',place,ways,page,
  fresh:()=>({now:null,done:null,next:-1,was:{},back:[],pawn:null,pot:false,told:0,winter:winter.fresh()}),
  clean(r){
    const f=dues.fresh();if(!r||typeof r!=='object')return f;const n=(v,d=0,top=2000)=>Number.isFinite(v)?Math.max(-1,Math.min(top,Math.round(v))):d,x=r.now;
    if(byId.has(x?.id)&&Number.isFinite(x.due)&&x.n>0){f.now={id:x.id,due:n(x.due),n:n(x.n),said:n(x.said),delay:!!x.delay,worked:n(x.worked,-1),missed:!!x.missed};if(x.whole>0)f.now.whole=n(x.whole)}
    if(byId.has(r.done?.id)&&['paid','later','missed'].includes(r.done.end))f.done={id:r.done.id,end:r.done.end,slot:n(r.done.slot)};
    f.next=n(r.next,-1);for(const [k,v] of Object.entries(r.was??{}))if(byId.has(k)&&Number.isFinite(v))f.was[k]=n(v);
    f.back=(Array.isArray(r.back)?r.back:[]).filter(b=>byId.has(b?.id)&&b.n>0&&Number.isFinite(b.at)).slice(0,6).map(b=>({id:b.id,n:n(b.n),at:n(b.at)}));
    if(r.pawn?.n>0)f.pawn={n:n(r.pawn.n,0,pawn.most),at:n(r.pawn.at)};f.pot=r.pot===true;f.told=n(r.told);f.winter=winter.clean(r.winter);return f;
  },
  start(life){clear();ears.forEach(([k,f])=>off(k,f));const f=d=>{const x=mine(life).now;if(x&&byId.get(x.id).piece===d.id&&d.score>=.4)mine(life).pot=true};on('life:made',f);ears=[['life:made',f]]},
  stop(){clear();ears.forEach(([k,f])=>off(k,f));ears=[]},
  /** The date of what is due, for dates.js. */
  date(life){const x=mine(life).now;if(!x||x.missed)return null;const o=owed(life),t=byId.get(x.id);return {slot:x.due,text:'By {d}: '+(t.silver?say(x.n)+' for '+t.name+'.':t.food?'food for '+t.name+'.':'a jug for '+t.name+'.'),at:o.at}},
  /** For the line "Somebody" on the page Now. */
  strand(life){const x=mine(life).now,t=byId.get(x?.id);if(!t||life.pressure==='off')return null;const o=owed(life);return {title:t.name+' is waiting for '+(t.silver?say(x.n):t.food?'food for '+x.n+' days':'a jug'),text:(x.missed?'The day’s gone by, but it isn’t too late. ':'By '+theDay(x.due,life.s.slot)+'. ')+t.where,at:o.at,who:t.who}},
  table:(need,life,mouths,days)=>winter.table(life,mine(life).winter,mouths,days),
  finds:winter.toBuy,
  shares:(short,life,report)=>winter.bowl(life,mine(life).winter,short,report),
  dawn(life,report){
    const m=mine(life),s=life.s.slot;
    for(const b of m.back.filter(b=>b.at<=s)){life.purse.earn(b.n,'Back from '+byId.get(b.id).name);report.push({kind:'work',text:byId.get(b.id).home.replaceAll('{n}',say(b.n)),obols:b.n})}m.back=m.back.filter(b=>b.at>s);
    if(m.done&&m.done.end==='paid'&&m.done.slot===s-1)report.unshift({kind:'home',text:byId.get(m.done.id).paid});
    if(m.pawn&&(s-m.pawn.at)%3===1)report.push({kind:'due',text:as([9,10,11,0,1,2,3].includes(date(s).month.month%12)?pawn.cold:pawn.mild,pledge(life))});
    const x=m.now,t=byId.get(x?.id);
    if(x&&!x.missed&&s>x.due){x.missed=true;x.lost=s;if(life.pressure==='full')life.name.add(t.circle,-3,t.name+' waited.');report.unshift({kind:'late',text:t.missed})}
    else if(x?.missed&&s-x.due>STAYS){report.push({kind:'late',text:t.name+' doesn’t talk about it any more.'});close(life,m,'missed')}
    else if(x&&x.due===s+1)report.unshift({kind:'due',waits:true,text:'It’s the next day that he sees: '+owed(life).task});
    else if(x&&x.due===s)report.unshift({kind:'due',waits:true,text:'Today: '+owed(life).task});
    else if(!x&&life.open&&settled(life)&&life.pressure!=='off'&&!siege(s)&&s>=m.next&&!life.s.debts.some(d=>d.due-s<2)){if(m.next<0)m.next=s;const k=choose(life,m);if(k)begin(life,k,report)}
    if(life.pressure==='off'&&m.now)m.now=null;
    winter.dawn(life,m.winter,report);
  },
  notice(p,life){
    if(!life.open)return;const m=mine(life);
    // The gates: whoever has his only bed outside is told in time, on the first two evenings, and where else one can lie down.
    if(m.told<2&&(life.byId.get('home')?.stage?.(life)??0)<1&&life.pressure!=='off'&&settled(life)&&!underway(life.host.quests)){
      const k=dusk(life.s.slot),within=inside(p.x,p.z);
      if(within&&!life.busy&&(life.host.idle?.()??true)){
        if(m.told<1&&p.hour>=k-1.7&&p.hour<k){m.told=1;life.host.aside('“We shut when it gets dark!” Daikrates is shouting from the gate. “If you sleep outside, go now! If you get stuck in here, there’s the stoa at the Agora! It’s dry, and it’s free!”',9)}
        else if(p.hour>=k||p.hour<4){m.told=2;life.host.wayTo?.(stoa,'The gates are shut, and Myrto’s kiln is outside. He can sleep in the stoa at the Agora.')}
      }
    }
    const x=m.now??(m.done&&life.s.slot-m.done.slot<4?m.done:null),t=byId.get(x?.id),q=t&&place(t,p.hour).thing,d=q?Math.hypot(p.x-q[0],p.z-q[1]):1e9,state=m.now?m.now.missed?'missed':'open':m.done?.end;
    if(stage&&(d>90||stage.id!==t?.id||stage.state!==state))clear();
    if(!stage&&!loading&&d<70&&life.host.engine){loading=true;import('./things.js').then(k=>{if(loading&&life.on)stage=new k.Stage(life,t.id,state,q);loading=false}).catch(e=>{console.warn('[dues]',e)})}
  },
  offers(see,life){
    if(!life.open)return;const m=mine(life),h=life.host.hour(),t=byId.get(m.now?.id);
    if(t&&life.pressure!=='off'){const k=place(t,h);if(k.at){const a=t.at?k.thing:k.at;see(a,t.at?2.2:3,()=>({id:'dues:'+t.id,text:'Talk',name:'to '+t.name+' about '+t.title[0].toLowerCase()+t.title.slice(1),act:()=>page(life)}),.1)}}
    const b=anchorAt(folk.get(pawn.who),h);
    if(b){const at=[b[2]+1.2,b[3]+.4];
      if(m.pawn)see(at,2.4,()=>({id:'dues:redeem',text:life.purse.can(ways.price(life))?'Buy back the '+pledge(life)+', '+say(ways.price(life)):'The '+pledge(life)+' costs '+say(ways.price(life)),name:'',act:()=>{const x=ways.redeem(life);if(x)life.host.aside(x,7)}}));
      else if(t?.silver&&!life.purse.can(m.now.n))see(at,2.4,()=>({id:'dues:pawn',text:'Pledge the '+(life.wear&&!life.wear.best()?'blanket':'cloak')+' for '+say(Math.min(pawn.most,m.now.n)),name:'with Theano',act:()=>{const x=ways.pawn(life);if(x)life.host.aside(x,8)}}));
    }
    winter.offers(see,life,m.winter);
  },
};

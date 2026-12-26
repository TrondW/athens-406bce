// "Now", the page everybody opens: what is he in the middle of? The errand he
// follows, and under it always three lines: his house, his work, one person.
// Each comes from something that is in the save. Where nothing is due there is
// one honest sentence and nothing to press.
import {say} from '../money.js';
import {goods} from '../goods.js';
import {sellers} from '../market/sellers.js';
import {homeAt} from '../../world/home-site.js';
import {stages,LAST,need,worth,household} from '../home/stages.js';
import {missing,neighbours as helpers,mayJoin} from '../home/index.js';
import {places} from '../trades/places.js';
import {season,isOpen,pay,PAID} from '../trades/index.js';
import {neighbours,byId} from '../people/neighbours.js';
import {doors} from '../people/standing.js';
import {from,until,whereNow} from './marks.js';
import {picture} from './picture.js';
const gate=homeAt(0,.75),first=t=>t.split(/(?<=[.?!])\s/)[0],up=t=>t[0].toUpperCase()+t.slice(1),low=t=>t[0].toLowerCase()+t.slice(1);
const and=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l.at(-1):l[0]??'';
const strand=(id,name,title,text,mark=null,art=null)=>({id,name,title,text:text.replace(/\s+/g,' ').trim(),mark,art});
const day=['','one day','two days','three days','four days','five days','six days','seven days','eight days'];

export function house(life,knows=()=>false){
  const S=(t,x,m=true,o={})=>strand('house','The house',t,x,m?{id:'home',kind:'home',...(life.flags['home:deed']?{name:'His house',line:'Beside Myrto’s, in the potters’ lane.'}:{name:'The ruin beside Myrto’s',line:'In the potters’ lane. It belongs to somebody.'}),at:gate}:null,['house',{stage:s.stage,building:s.building,...o}]),s={stage:0,people:[],...life.mine('home')};
  if(!life.open)return S('He has none','All he owns is what he’s wearing. Even the bag isn’t his.',false);
  if(!life.flags['home:deed']){
    const Q=life.host.quests,q=Q?.active?.().some(q=>q.id==='h-ruin');
    return q||knows(...gate)?S('The ruin beside Myrto’s','It’s got a fig tree in it, and no roof. Somebody owns it, and he might sell.'):S('He has none yet','He sleeps wherever there’s room.',false);
  }
  const plot=life.s.debts.find(d=>d.id==='plot'&&d.due-life.s.slot<2),rent=plot?' For the ground, '+say(plot.obols)+(plot.due<life.s.slot?' is overdue.':plot.due===life.s.slot?' is due today.':' is due tomorrow.'):'';
  if(s.stage>=LAST){
    const p=household.find(p=>mayJoin(life,p));if(p)return S('There is room for '+p.name,first(p.why)+rent);
    return S('It is finished','There’s always something to mend, but it’s finished.'+(s.people.length?' '+and(s.people.map(id=>household.find(p=>p.id===id)?.name).filter(Boolean))+(s.people.length>1?' live':' lives')+' there with him.':'')+rent);
  }
  const n=s.stage+1,who=helpers(life),help=['Nobody’s helping yet. They don’t know him well enough.','One of the neighbours is helping.','Two of the neighbours are helping.','Three of the neighbours are helping.'][who];
  if(s.building){const w=need(n,s.choice),left=w.hands-s.hands;
    return left<=0?S(w.task,'The work’s done. It’ll be up by morning.'+rent):S(w.task,'Begun. '+up(day[left]??left+' days')+' of work left. '+(s.worked!==life.s.slot+1?'He can do a day’s worth of it himself today. ':'He’s done his share for today. ')+(who?help:'')+rent)}
  // A place to work: three things it could be, and he has not said which.
  const pick=n===4&&!s.choice?Object.keys(stages[4].choices).sort((a,b)=>bill(life,4,a)-bill(life,4,b))[0]:s.choice,w=need(n,pick),less=missing(life,n,pick),price=worth(less)+(w.obols??0),has=life.purse.obols;
  const ids=Object.keys(less).sort((a,b)=>goods[b].price*less[b]-goods[a].price*less[a]),what=ids.length?'Missing: '+and(ids.slice(0,3).map(id=>goods[id].name.toLowerCase()))+(ids.length>3?', and more':'')+'. ':'Everything he needs is in the yard. ';
  const cost=!price?'It won’t cost any more. ':has>=price?'It’ll cost '+say(price)+', and he’s got that. ':say(price-has)+' more and he can begin. ',from=has<price&&sellers.find(x=>x.id==='teisias'&&ids.some(id=>x.sells[id]));
  return S(w.task,(n===4&&!s.choice?'A workshop, a kiln or a stall for Korax. The cheapest is '+stages[4].choices[pick].name+'. ':'')+what+up(cost)+help+(from&&n!==4?' '+from.name+' sells '+low(from.what)+'.':'')+rent);
}
const bill=(life,n,c)=>worth(missing(life,n,c))+(need(n,c).obols??0);

export function work(life,knows=()=>false){
  const at=life.host.at?.()??{x:0,z:0},S=(t,x,p=null,m=p)=>strand('work','Work',t,x,m&&{id:'work-'+m.id,kind:'seller',name:m.name+', work',at:m.at,line:m.wants+', for pay.'},[p?.id??'nobody',{}]);
  if(!life.open)return S('None yet','He has to get up to the city first.');
  const m={did:{},day:{},...life.mine('trades')},h=life.host.hour(),paid=m.day.slot===life.s.slot?m.day.paid:[],job=life.jobs.get(life.s.job),far=p=>Math.hypot(p.at[0]-at.x,p.at[1]-at.z);
  const known=places.filter(p=>season(p,life)&&(m.did[p.id]?.n||life.flags['vouch:'+p.id]||knows(...p.at)||Math.hypot(p.at[0]-gate[0],p.at[1]-gate[1])<140));
  const worth=p=>(p.job?.id===life.s.job?3000:0)+Math.min(m.did[p.id]?.good??0,5)*200-far(p),best=l=>l.sort((a,b)=>worth(b)-worth(a))[0],soon=best(known.filter(p=>!(h>=20&&p.id==='kiln')))??null;
  const between=job?' On the days between: '+low(job.days??job.name)+'.':'';
  if(!known.length)return S('Nobody has asked for him','If somebody’s got work, they’ll say so. It’s worth asking.'+between);
  if(paid.length>=PAID)return S('Enough for today','He’s been paid for two jobs today, and nobody pays for a third.'+between);
  const free=known.filter(p=>!paid.includes(p.id)),l=p=>life.skill.level(p.skill),fee=p=>'Up to '+say(life.paid(pay(p,l(p),1)))+' for a piece.'+(paid.length?' He can do one more today.':'')+between;
  const now=best(free.filter(p=>isOpen(p,life)));if(now)return S(now.name+' has work '+(now.hours[1]>24?'all night':until(now.hours[1])),up(now.wants)+', '+low(now.trade)+'. '+fee(now),now);
  const later=best(free.filter(p=>h<p.hours[0]));if(later)return S(later.name+' has work '+from(later.hours[0]),up(later.wants)+', '+low(later.trade)+'. '+fee(later),later);
  return S('Nobody pays at this hour',(soon??known[0]).name+' has work again tomorrow, '+from((soon??known[0]).hours[0])+'.'+between,soon,null);
}

const plain=t=>t&&!/\b(I|my|me)\b/.test(t)?' '+t:'';
const about=life=>{const h=life.host.hour();return (t,x,n=null,at=null)=>strand('person','Somebody',t,x,n?{id:'nb-'+n.id,kind:'person',name:n.name,at:whereNow(n,h).at,line:whereNow(n,h).line}:at&&{id:'errand-of',kind:'person',name:t,at,line:x},n||at?['person',{sex:n?.look.sex,age:n?.look.age}]:['nobody',{}])};
/** Everybody who waits for him, the most pressing first: {weight, who: the neighbour or null, errand: of a story, make()}. */
export function callers(life){
  const own=life.mine('people'),slot=life.s.slot,h=life.host.hour(),Q=life.host.quests,all=[],S=about(life);
  const put=(weight,n,title,text)=>all.push({weight,who:n.id,make:()=>S(title,(text.trim()+' '+whereNow(n,h).line).trim(),n)});
  const v=own?.door?.now,d=v?.slot===slot&&doors.find(d=>d.id===v.id);if(d&&byId.has(d.who))put(90,byId.get(d.who),byId.get(d.who).name+' was at the door',d.text.replace(/^[^.?!]*[.?!]\s*/,''));
  // Whoever waits for something on a named day (dues/) comes before all others.
  const due=life.byId?.get('dues')?.strand?.(life);if(due)all.push({weight:95,who:byId.has(due.who)?due.who:null,body:due.who,make:()=>S(due.title,due.text,null,due.at)});
  for(const n of neighbours){
    const me=own?.nb?.[n.id],m=n.matter;if(!me)continue;const her=n.look.sex==='women'?'her':'him',age=slot-me.at;
    if(m&&me.m==='said')put(80,n,'He’s got an answer for '+n.name,plain(m.note));
    else if(m&&me.m==='yes'&&m.bring&&Object.entries(m.bring).every(([id,k])=>life.satchel.has(id,k)))put(78,n,n.name+' is waiting for something, and he’s got it with him',plain(m.note));
    else if(m&&me.m==='yes'){const to=m.to&&byId.get(m.to);put(60+Math.min(age,9),to||n,to?'He promised '+n.name+' to see '+to.name:'He promised '+n.name,plain(m.note))}
    else if(m&&me.m==='lent')put(age>=m.lend.days?76:20,n,n.name+' owes him '+say(m.lend.back),age>=m.lend.days?'It’s time to ask for it back.':'It isn’t due yet.');
    else if(m&&!me.m&&me.met>=0)put(40+Math.min(me.n,5),n,'Something is the matter with '+n.name,'He hasn’t asked '+her+' yet.');
    else if(me.met>=0&&me.met<slot&&me.news<(n.news?.length??0))put(30-Math.min(slot-me.met,9),n,n.name+' has news','');
  }
  // Somebody in another of his stories who waits to be spoken to.
  for(const q of Q?.active?.()??[]){const s=Q.step(q);if(q!==Q.tracked&&s?.do==='talk'&&s.at){const w=life.host.story?.facing?.(s);all.push({weight:70,who:null,errand:true,make:()=>({...S(w?'He has to see '+w.name:s.task,(w?s.task+'. ':'')+(s.where??q.tale??q.title+'.'),null,s.at),...(w&&{art:['person',{sex:w.look?.sex,age:w.look?.age}]})})})}}
  return all.sort((a,b)=>b.weight-a.weight);
}
export function person(life){
  const S=about(life),slot=life.s.slot;if(!life.open)return S('Nobody','Nobody in the city knows he’s alive.');
  const b=callers(life)[0];if(b)return b.make();
  const news=life.s.news.filter(n=>n.at>=slot-1).at(-1);if(news)return S('Something is going round',news.text);
  return S('Nobody is waiting for him','He could go round and say good day to people.');
}
export const strands=(life,knows=(x,z)=>!!life.host.xp?.map?.memory?.knows?.(x,z))=>[house(life,knows),work(life,knows),person(life)];

/** Mark it on the map and in the compass. m: a mark, or {quest} for an errand. */
export function find(life,m){
  const {xp,story,quests:Q}=life.host;if(!xp)return;const q=m.quest&&Q.byId.get(m.quest),s=q&&Q.step(q);
  if(q)Q.track(q.id);xp.closeMenu();const at=m.at??s?.at;if(at&&s?.do!=='trail'&&s?.do!=='catch')story?.wayTo?.(at,'',s||null);
  xp.map.open?.();if(q)xp.map.showErrand?.(q.id);else xp.map.showMark?.(m);
}
/** The three lines as they stand on the page. */
export function strandList(life){
  const {h,xp}=life.host,list=strands(life),pictures=[];
  const el=h('ul.strands',null,...list.map(t=>{const c=h('canvas',{'aria-hidden':'true'});pictures.push([c,t.art]);
    return h('li',null,c,h('div',null,h('small',null,t.name),h('h3',null,t.title),h('p',null,t.text)),t.mark&&xp&&h('button',{'aria-label':'Find it: '+t.mark.name,onclick:()=>find(life,t.mark)},'Find it'))}));
  picture(pictures);return el;
}

// The pages of the Journal that belong to nobody else: what he is doing now,
// his accounts, the month, the lessons. Where another part of his life brings
// a page with the same id, that one is shown instead of the plain one here.
import {between} from '../between.js';
import {nextDate} from '../dues/dates.js';
import {say,short} from '../money.js';
import {pile} from './coins.js';
import {date,months,sayDate,PER} from '../calendar.js';
import {inMonth} from './festivals.js';
import {moonOf,dayLine} from './moon.js';
import {strandList,find} from './now.js';
const n=(x,one,many)=>x+' '+(x===1?one:many);
const count=['no','one','two','three','four','five','six'];

/** After a break: what happened last, where he stands, what is next. Three sentences. */
export function lastTime(life){
  const Q=life.host.quests,s=life.host.state,out=[];
  const said=s.notes.map(id=>{const [q,step]=id.split('/');return Q.byId.get(q)?.steps.find(v=>v.id===step)?.note}).filter(Boolean);
  if(said.length)out.push(said.at(-1));
  if(life.open){const d=life.s.debts.reduce((k,x)=>k+x.obols,0);out.push('It was '+sayDate(life.s.slot)+', and he had '+(life.purse.obols?say(life.purse.obols):'nothing')+' in his purse'+(d?' and owed '+say(d):'')+'.')}
  const q=Q.tracked,t=q&&Q.step(q);if(t)out.push(q.title+': '+t.task[0].toLowerCase()+t.task.slice(1)+'.');
  return out;
}
/** When a debt is due, in words. */
export const dueIn=(due,slot)=>{const k=due-slot;return k<0?'overdue':k===0?'due today':k===1?'due tomorrow':'due on '+sayDate(due)};

const thread=(life,q,now)=>{
  const {h,xp,story}=life.host,Q=life.host.quests,t=Q.step(q),again=()=>xp?.openMenu('now');
  return h('article.thread'+(now?'.now':''),null,h('small',null,q.title),h('h3',null,t.task),t.where&&h('p',null,t.where),q.tale&&h('p.tale',null,q.tale),
    q.days&&h('p.tale',null,daysLeft(life,q)),
    h('div.choices',null,!now&&h('button',{onclick:()=>{Q.track(q.id);again()}},'Do this next'),t.at&&xp&&h('button',{'aria-label':'Find it: '+t.task,onclick:()=>find(life,{quest:q.id})},'Find it'),
      t.skip&&story&&h('button',{onclick:()=>story.skipRoad()},'Let the road pass'),q.side&&h('button',{onclick:()=>{Q.drop(q.id);again()}},'Leave it for now')));
};
const daysLeft=(life,q)=>{const left=q.days-(life.s.slot-(life.s.since[q.id]??life.s.slot));return left<=0?'Today is the last day for it.':'He has '+(count[left]??left)+(left===1?' more day':' more days')+' for it.'};

export function now(life){
  const {h,xp,story}=life.host,Q=life.host.quests,s=life.host.state,first=Q.tracked,free=!first&&story?.resting,rest=Q.active().filter(q=>q!==first),out=[];
  out.push(h('p.lead',null,life.open?dayLine(life.date)+'. '+(life.purse.obols?'He has '+say(life.purse.obols)+'.':'The purse is empty.'):'Late summer, 406 BCE.'));
  if(first)out.push(thread(life,first,true));
  else if(free)out.push(h('article.thread.now',null,h('small',null,free.title),h('h3',null,free.task),h('p',null,free.where),
    free.at&&xp&&h('div.choices',null,h('button',{'aria-label':'Find it: '+free.task,onclick:()=>find(life,{id:'rest',kind:'errand',name:free.task,at:free.at,line:free.where})},'Find it'))));
  else out.push(h('article.thread.now',null,h('h3',null,'The city is open'),h('p',null,'He is in the middle of nothing in particular.')));
  out.push(strandList(life));
  // What is due to somebody and the ground rent stand in the three lines above; here the next date besides them.
  if(life.open)out.push(h('p.next-date',null,nextDate(life,false).text));
  const due=life.s.debts.filter(d=>d.id!=='plot'&&d.due-life.s.slot<2);
  if(due.length)out.push(h('h3',null,'To be paid'),h('ul.plain-list',null,due.map(d=>h('li',null,say(d.obols)+' to '+d.to+', '+dueIn(d.due,life.s.slot)+'.'))));
  const keep=s.items.filter(i=>story?.things?.[i]);
  if(keep.length)out.push(h('h3',null,'What he carries for others'),h('div.bag',null,keep.map(i=>{const f=h('figure',null);f.innerHTML=story.pictures[i]??'';f.append(h('figcaption',null,h('strong',null,story.things[i].name),h('span',null,story.things[i].text)));return f})));
  // What else he has begun, folded away: this page is no list of duties.
  if(rest.length)out.push(h('details.later',null,h('summary',null,'Other things he has begun: '+(count[rest.length]??rest.length)),...rest.map(q=>thread(life,q,false))));
  return out;
}

export function accounts(life){
  const {h}=life.host,s=life.s,out=[],b=between(life);
  out.push(h('div.purse-now',null,s.obols?pile(h,s.obols,12):'',h('p',null,s.obols?say(s.obols):'The purse is empty.')));
  out.push(h('p',null,'On the days between: '+(b.job?b.job.days??b.job.name:'odd jobs')+(b.wage?', '+say(b.wage)+' a day.':'.')));
  out.push(h('h3',null,'What he owes'));
  out.push(s.debts.length?h('ul.ledger',null,s.debts.slice().sort((a,b)=>a.due-b.due).map(d=>h('li',null,h('span',null,'To '+d.to+(d.why?'. '+d.why:'')),h('b',null,short(d.obols)),h('small',null,dueIn(d.due,s.slot)+(d.late?', late '+(d.late===1?'once':n(d.late,'time','times')):''))))):h('p',null,'Nothing, to nobody.'));
  if(s.accounts.length){
    out.push(h('h3',null,'In and out'));let day=null,list=null;
    for(const [slot,by,why] of s.accounts.slice().reverse()){
      if(slot!==day){day=slot;list=h('ul.ledger');out.push(h('h4',null,sayDate(slot)),list)}
      list.append(h('li',null,h('span',null,why||(by>0?'Received':'Paid')),h('b'+(by>0?'.in':''),null,(by>0?'in ':'out ')+short(by<0?-by:by))));
    }
  }
  out.push(h('p.note',null,'Six obols are a drachma, and people call the big coin of four an owl. A skilled man on the Acropolis was paid a drachma a day.'));
  return out;
}

// The moon of each of the six days that are played: months begin with the new
// moon, so the day of the month says how much of it is lit.
const moon=(h,day,today)=>{
  const {lit,grows:waxing}=moonOf(day),r=15,k=(1-2*lit)*r,el=h('span.moon'+(today?'.today':''));
  const path=lit<.02?'':`<path d="M20 5A15 15 0 0 ${waxing?1:0} 20 35A${Math.abs(k).toFixed(1)} 15 0 0 ${(k>0)===waxing?0:1} 20 5z" fill="var(--white)"/>`;
  el.innerHTML=`<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="var(--olive-up)" stroke="var(--steel)" stroke-width="1.3"/>${path}</svg>`;return el;
};
export function calendar(life){
  const {h}=life.host,slot=life.s.slot,out=[],m=Math.floor(slot/PER);
  for(const k of [m,m+1]){
    const d=date(k*PER),feasts=inMonth(d.month.name),debts=life.s.debts.filter(x=>Math.floor(x.due/PER)===k);
    out.push(h('h3',null,d.month.name,h('span.greek',{lang:'el'},d.month.greek),h('small',null,'near '+d.month.near+', '+d.bce+' BCE')));
    if(k===m)out.push(h('ol.month',null,Array.from({length:PER},(_,i)=>{const x=date(k*PER+i),today=x.slot===slot;return h('li'+(today?'.today':x.slot<slot?'.past':''),today?{'aria-current':'date'}:null,moon(h,x.day,today),h('b',null,x.day),h('span',null,today?'Today':i===0?'New moon':i===2?'Nearly full':i===5?'Old and new':''))})));
    const rows=[...feasts.map(f=>({day:f.day,name:f.name,text:f.text+(f.sure==='near'?' The day is worked out, not recorded.':'')})),...debts.map(x=>({day:30,name:say(x.obols)+' to '+x.to,text:'To be paid on the old and new day.',due:true}))].sort((a,b)=>a.day-b.day);
    out.push(rows.length?h('ul.feasts',null,rows.map(r=>h('li'+(r.due?'.due':''),null,h('b',null,r.day),h('div',null,h('strong',null,r.name),h('span',null,r.text))))):h('p',null,'No great feast that we know of.'));
  }
  out.push(h('p.note',null,'A month begins with the new moon. Interest and debts fall due on its last day, the old and new. He lives six days of every month himself; the others go by in his work.'));
  return out;
}

export function lessons(life){
  const {h}=life.host,mine=life.s.lessons.map(id=>life.lessons.get(id)).filter(Boolean).reverse();
  if(!mine.length)return [h('p.lead',null,'Nothing yet. What he learns by doing it is written here, with the ancient source for it.')];
  const mark={known:'known',attested:'known',likely:'inferred',inferred:'inferred',ours:'invented',invented:'invented'},word={known:'Known',inferred:'Argued',invented:'Ours'};
  return mine.map(l=>{const k=mark[l.sure]??'known';return h('article.lesson',null,h('i.mark.'+k,{role:'img','aria-label':word[k]}),h('div',null,h('h3',null,l.title),h('p',null,l.text),h('small',null,word[k]+'. '+(l.source??''))))});
}
// What he has found in the city, quarter by quarter; a name opens the map there.
function city(life){
  const {h}=life.host;
  const xp=life.host.xp;if(!xp?.found)return [h('p',null,'He has not looked round yet.')];
  const found=(xp.places??[]).filter(p=>xp.found.has(p.id)),by=new Map();for(const p of found)by.set(p.area,[...(by.get(p.area)??[]),p]);
  if(!found.length)return [h('p',null,'He has not looked round yet.')];
  return [h('p',null,'He has stood before '+n(found.length,'place','places')+' of the city. Each has a label that can be read again.'),
    ...[...by].flatMap(([area,all])=>[h('h3',null,area),h('ul.found-list',null,all.map(p=>h('li',null,h('button',{onclick:()=>{xp.closeMenu();xp.map.setOpen(true);xp.map.select(p,true)}},p.name,h('span',{lang:'el'},p.greek??'')))))])];
}
export const pages=[
  {id:'now',name:'Now',order:10,make:now},
  {id:'people',name:'People',order:20,plain:true,make:life=>life.host.story?.pagePeople?.()??[]},
  {id:'heard',name:'What I have heard',order:30,plain:true,make:life=>life.host.story?.pageHeard?.()??[]},
  {id:'city',name:'The city',order:40,plain:true,make:city},
  {id:'accounts',name:'Accounts',order:60,make:accounts,open:life=>life.open||life.purse.obols>0},
  {id:'calendar',name:'The month',order:65,make:calendar,open:life=>life.open},
  {id:'lessons',name:'Lessons',order:70,make:lessons},
  {id:'story',name:'The story so far',order:90,make:life=>life.host.story?.pageStory?.()??[],open:life=>!!life.host.story},
];
/** One book out of what everybody brings: each id once, a page of somebody else before a plain one. */
export function book(life){
  const by=new Map();
  for(const p of life.pages()){if(p.open&&!p.open(life))continue;const old=by.get(p.id);if(!old||old.plain&&!p.plain)by.set(p.id,p)}
  return [...by.values()].sort((a,b)=>(a.order??50)-(b.order??50));
}
export {months};

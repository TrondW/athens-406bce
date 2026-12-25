// What he has to do now: where it is, and whom it is about. One answer for the big map, the small one,
// the compass (src/ui) and the sign over a head (src/ui/signs.js).
//
// A step of a story says where it happens, and people walk about. So a mark goes with the person as long
// as he is there, and falls back on the place that the step names. Some steps leave the place to be found
// by ear, by landmarks or by asking. There the sheet is shaded all round, and no point is given away.
//
//   {id, name, title, line, at:[x,z], now, quest, step,
//    who     id of the living person (story-cast.js), or null       called  how he is called in a sentence
//    things  [[x,z]…] what he has to put his hand to, or null       go      a place to walk to, with its reach
//    area    metres round `at` in which it has to be looked for     own     the mark on the map that this one stands for}
import {all} from './packs.js';
import {cast as mainCast,spots} from './story-acts.js';
import {hillScenes} from './story-speech.js';
import {homeAt} from '../world/home-site.js';
import {sellers} from '../life/market/sellers.js';
import {byId as neighbours} from '../life/people/neighbours.js';
import {places} from '../life/trades/places.js';
import {callers,house} from '../life/hud/now.js';
import {hoursOf,whereNow} from '../life/hud/marks.js';
import {season} from '../life/trades/index.js';
import {say} from '../life/money.js';
const scenes={...hillScenes,...all.scenes},roster=[...mainCast,...all.cast],gate=homeAt(0,.75);

/** Steps that do not say where, and are not meant to: how far round it he has to look. */
export const sought={'hinge/listen':18,'horse/door':75,'ribbons/busy':32,'flute/simias':26,'cloaks/friend':32,'goat/seek':70,'stump/one':45,'stump/two':45,
  'school/boy':45,'hides/find':90,'hides/stone':36,'token/bench':14,'b-child/owl':110,'b-child/mother':45,'b-jar/hedyle':60,'w-watch/rope':14};
/** Steps in which the hands do something, and it is somebody's: he stands beside it. */
export const beside={'ribbons/queue':'philinna','m-eranos/own':'m-nikon','m-eranos/bring':'m-nikon','m-bank/tablet':'m-stephanos','m-cloak/back':'m-praxo','m-tester/tray':'m-leukon','m-tester/owl':'m-leukon',
  'm-bell/fall':'m-gryllion','g-ship/pay':'g-nauson','h-door/pay':'hegeso','b3-boy/echo':'glaukias'};
/** Goods that a step sends him to buy: who has them, and is nearest to where he stands. */
const seller=(want,p)=>{const id=Object.keys({...want?.goods,...want?.any})[0];return id?sellers.filter(s=>s.sells[id]).sort((a,b)=>Math.hypot(a.at[0]-p.x,a.at[1]-p.z)-Math.hypot(b.at[0]-p.x,b.at[1]-p.z))[0]??null:null};
const xz=a=>[a[0],a[1]],mid=l=>[0,1].map(i=>l.reduce((t,a)=>t+a[i],0)/l.length);
// The middle of the shaded ground is not the spot: always the same way beside it, by the letters of the step.
const aside=(at,r,id)=>{let n=7;for(const c of id)n=n*31+c.charCodeAt(0)>>>0;const a=n%628/100;return [at[0]+Math.cos(a)*r*.42,at[1]+Math.sin(a)*r*.42]};

/** Where somebody is now, or null: his body, wherever it has walked; else the place he will be put. */
export function whereIs(G,id){
  if(!id)return null;
  if(G.cast?.has(id)&&!G._between(id)){const h=G.cast.head(id);if(h?.x!=null)return [h.x,h.z]}
  const c=G._entry?.(id);return c&&!c.roams&&c.at?xz(c.at):null;
}
/** Whom this step leads him to. */
export function whom(G,q,s){
  if(s.do==='catch'||s.do==='trail')return s.who;
  if(s.do!=='talk')return beside[q.id+'/'+s.id]??null;
  const sc=scenes[s.scene];if(!sc||sc.place)return null;
  const who=sc.who.filter(n=>n!=='lykos');if(!who.length)return null;
  // The first of a scene is the one it is about; the others only stand by.
  return sc.who[0]==='lykos'?null:who[0];
}
export function stepMark(G,q,s=G.quests.step(q)){
  const id=q.id+'/'+s.id,me=G.xp?.walker?.worldPos??{x:0,z:0},who=whom(G,q,s),m={id:'errand-'+q.id,kind:'errand',quest:q.id,step:s,name:s.task,title:q.title,line:s.where??q.tale??'',at:null,who,called:who?G._called(who):'',things:null,go:0,area:0,now:false,own:null};
  // The boy is at his heels everywhere. Where a step has its own ground, the ground is meant, and the boy only there.
  const ground=Array.isArray(s.near)?s.near:null,there=!ground||Math.hypot(ground[0]-me.x,ground[1]-me.z)<14,lives=who&&there?whereIs(G,who):null;
  if(who&&(!there||!lives||G._absent?.(q)))m.who=null;
  m.at=lives??(ground?xz(ground):s.at?xz(s.at):null);
  if(!m.at){
    const x=seller(s.want,me);
    if(x){m.at=xz(x.at);m.own='shop-'+x.id;m.called=x.name;m.line+=' '+x.name+' has some. '+hoursOf(x.hours)+'.';if(G.cast?.has('m-'+x.id)){m.who='m-'+x.id;m.at=whereIs(G,m.who)??m.at}}
    else if(/^h-/.test(q.id)){m.at=gate.slice();m.things=[m.at]}
  }
  if(!who&&!m.things){
    if(s.among)m.things=s.among.filter((_,i)=>!G.heard?.has(i));
    else if(s.do==='choose')m.things=s.options.map(o=>o.at);
    else if(['find','carry','work'].includes(s.do)||s.do==='wait'&&s.pass||s.do==='life')m.things=m.at&&!m.own?[m.at]:null;
    else if(s.do==='go')m.go=s.r??5;
    // Two or three ways to do it, and he may take any: the nearest is the mark, the others stand beside it (errand-map.js).
    if(s.do==='choose')m.at=m.things.reduce((a,b)=>Math.hypot(b[0]-me.x,b[1]-me.z)<Math.hypot(a[0]-me.x,a[1]-me.z)?b:a);
  }
  const r=sought[id];if(r&&m.at){m.area=r;m.spot=s.at??m.at;m.at=aside(s.among?mid(s.among):m.spot,r,id)}
  if(m.at&&G._gate?.(m.at))m.line=(m.line+' The gate is shut until first light.').trim();
  return m;
}
/** Between two acts nothing is asked of him; what he can do then, and where. */
function restMark(G){
  const r=G.resting;if(!r)return null;const porch=r.at&&!r.ask,who=!porch&&G.cast?.has('myrto')?'myrto':null,at=whereIs(G,who)??r.at??xz(spots.kilnside);
  return {id:'errand-rest',kind:'errand',name:r.task,title:r.title,line:r.where,at,who,called:who?G._called(who):'',things:porch?[at]:null,go:0,area:0,now:true,own:null};
}
/** What waits for him outside the stories: something due, a promise, a debt, his work, his house. */
export function own(G,knows=()=>false){
  const life=G.life,out=[],slot=life?.s?.slot;if(!life?.open)return out;
  const put=(id,name,title,line,at,more={})=>at&&!out.some(o=>o.own&&o.own===more.own)&&out.push({id:'matter-'+id,kind:'errand',name,title,line,at:xz(at),who:null,called:'',things:null,go:0,area:0,now:false,own:null,weight:0,...more});
  for(const c of callers(life)){
    if(c.weight<60||c.errand)continue;const n=c.who&&neighbours.get(c.who),body=['p-'+c.who,c.body].find(id=>id&&G.cast?.has(id)),x=c.make();if(!x.mark)continue;
    const at=whereIs(G,body)??x.mark.at;
    put(c.who??c.body??'due',x.title,n?.name??x.name,x.text,at,{who:body??null,called:n?.name??'',own:n?'nb-'+n.id:null,weight:c.weight});
  }
  for(const d of life.s.debts??[]){
    if(d.due-slot>1)continue;const n=[...neighbours.values()].find(n=>n.name===d.to),x=n?null:sellers.find(x=>x.name===d.to||x.id===d.id)??roster.find(c=>c.id==='m-'+d.id),at=d.id==='plot'?gate:n?whereNow(n,life.host.hour()).at:x?.at;
    put('debt-'+d.id,say(d.obols)+' to '+d.to,'Owed',(d.why?d.why+'. ':'')+(d.due<slot?'It is late.':d.due===slot?'It is due today.':'It is due tomorrow.')+(d.id==='plot'?' He can pay it at his gate.':''),at,{own:n?'nb-'+n.id:null,called:d.to,weight:d.due<=slot?74:62});
  }
  const p=places.find(p=>p.job?.id===life.s.job&&season(p,life));
  if(p)put('job',p.job.days??p.job.name,p.name,p.trade+'. '+hoursOf(p.hours)+'.',p.at,{own:'work-'+p.id,called:p.name,weight:20});
  if(life.flags['home:deed']){const x=house(life,knows);if(x.mark&&(life.mine('home')?.stage??0)<7)put('house',x.title,'His house',x.text,x.mark.at,{kind:'home',own:'home',weight:10})}
  return out.sort((a,b)=>b.weight-a.weight);
}
/** The one thing that comes first: the errand he follows, else the evening that is his, else whoever has waited longest. */
export function first(G){
  const q=G.quests?.tracked;if(q){const m=stepMark(G,q);m.now=true;return m}
  const r=restMark(G);if(r)return r;
  const m=own(G).find(m=>m.weight>=60);if(m)m.now=true;return m??null;
}
/** Everything that is open, the first thing first. */
export function matters(G){
  const m=first(G),out=m?.at?[m]:[],q=G.quests?.tracked;
  for(const x of G.quests?.active()??[])if(x!==q){const s=stepMark(G,x);if(s.at)out.push(s)}
  for(const x of own(G))if(x.id!==m?.id)out.push(x);
  return out;
}
/** The same mark, a moment later: people have walked on. Costs next to nothing. */
export function follow(G,m){if(m?.who&&!m.area){const a=G.cast?.has(m.who)&&!G._between(m.who)?G.cast.head(m.who):null;if(a?.x!=null){m.at[0]=a.x;m.at[1]=a.z}}return m}
const kept=new WeakMap();
/** The same list for whoever looks often, the small map, the compass and the signs: made anew when a step is done, and
 *  otherwise twice a second. In between the people in it only walk on. */
export function current(G){
  const t=performance.now(),q=G.quests?.tracked,key=q?q.id+G.state.step[q.id]:'',k=kept.get(G);
  if(k&&k.key===key&&t<k.until){for(const m of k.list)follow(G,m);return k.list}
  const list=matters(G);kept.set(G,{key,until:t+450,list});return list;
}

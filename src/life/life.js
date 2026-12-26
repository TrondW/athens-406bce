// Lykos' life in the city: what he owns, whom he knows, which day it is. This
// file joins the small parts and knows nothing about the page or the city
// beyond its host (see host.js for the real one, desk.js for the light page,
// test/support/life-host.mjs for the tests).
//
// A plugin is one area of that life, in its own folder:
//   {id, fresh(), clean(raw), start(life), stop(life), update(dt,life),
//    notice(p,life)          four times a second while he walks; p {x,z,hour}
//    offers(see,life)        see([x,z],reach,()=>({id,text,name,act,more:[{text,act}]}))
//    dawn(life,report)       a new day; report.push({kind,text}) for the morning card
//    wants:{key:(value,life)=>bool}      more things a quest step can wait for
//    gives:{key:(value,life,why)=>{}}    more things a reward can give
//    pages:[{id,name,order,make:life=>[elements]}]   pages of the journal
//    keys:{KeyI:life=>{}}     keys while he walks
//    jobs:[{id,name,days,who,skill,circle,want,text,made,work}]   work for the days between two lived days. What it
//                             brings is reckoned in between.js; wage:0 is work that pays nothing (his own house).
//                             made: 'The pot he threw'. work: the piece of handwork that belongs to it
//    mouths(life), carry(life), store(life), price(id,life)   more people at the table, kilos, prices
//    paid(n,life)             what a wage or a piece brings in these days
//    table(need,life,mouths,days)  food for so many mouths that comes from somewhere else than his own larder
//    finds(life,mouths,days)  how much food silver finds until the next day, or null for enough
//    shares(short,life,report)  what neighbours put on his step when that is not enough
//    asIf(act,life)}          when an act is begun from the menu
// Its own saved state is life.mine(id): plain data, kept in the save.
import {emit} from '../game/bus.js';
import {Purse,say} from './money.js';
import {Load} from './satchel.js';
import {Name,Skill} from './name.js';
import {goods} from './goods.js';
import {date,span,paceOf,PER,slot as slotOf} from './calendar.js';
import {fresh,clean} from './state.js';
import {underway} from './nights.js';
import {between,keep,told as inTheMorning,LEARNS,DOZES,BEGUN} from './between.js';

/** An hour of the city's day takes this many seconds of walking. */
export const HOUR=90;
const lengths={short:.66,normal:1,long:1.5,still:1e9};
export const WAKES=6.4;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export class Life{
  constructor(host,{plugins=[],lessons=new Map(),works={}}={}){
    this.host=host;this.plugins=plugins;this.byId=new Map(plugins.map(p=>[p.id,p]));this.lessons=lessons;this.works=works;
    this.on=false;this.t=0;this.screen=null;this.job=null;this.asked=new Map();
    const told=(kind,d)=>this.tell(kind,d),self=this;
    // The parts hold on to a state that may be exchanged when another game is begun.
    const state=new Proxy({},{get:(_,k)=>self.s[k],set:(_,k,v)=>{self.s[k]=v;return true}});
    this.purse=new Purse(state,told,()=>this.s.slot);
    this.name=new Name(state,told);this.skill=new Skill(state,told);
    this.satchel=new Load(()=>this.s.goods,()=>this.canCarry,told,'satchel');
    this.stash=new Load(()=>this.s.stash,()=>this.canStore,told,'home');
    this.wants={
      obols:n=>this.purse.can(n),goods:o=>Object.entries(o).every(([id,n])=>this.satchel.has(id,n)),
      any:o=>Object.entries(o).every(([id,n])=>this.satchel.count(id)+this.stash.count(id)>=n),stash:o=>Object.entries(o).every(([id,n])=>this.stash.has(id,n)),
      name:o=>Object.entries(o).every(([c,n])=>c==='sum'?this.name.sum>=n:c==='rank'?this.name.rank>=n:this.name.of(c)>=n),
      skill:o=>Object.entries(o).every(([c,n])=>this.skill.level(c)>=n),
      day:n=>this.s.slot>=(Array.isArray(n)?slotOf(...n):n),before:n=>this.s.slot<(Array.isArray(n)?slotOf(...n):n),hours:([a,b])=>{const h=this.host.hour();return a<=b?h>=a&&h<b:h>=a||h<b},
      lesson:id=>this.s.lessons.includes(id),known:o=>typeof o==='string'?!!this.s.book[o]:Object.entries(o).every(([p,n])=>Object.keys(this.s.book).filter(k=>k.startsWith(p+'/')).length>=n),
      fed:n=>this.s.fed>=n,flag:o=>Object.entries(o).every(([k,v])=>Array.isArray(v)?v.includes(this.flags[k]):this.flags[k]===v),done:id=>[id].flat().every(q=>this.host.quests?.done(q)),
      not:w=>!this.meets(w),either:a=>a.some(w=>this.meets(w)),
    };
    this.gives={
      obols:(n,why)=>n>=0?this.purse.earn(n,why):this.purse.pay(Math.min(-n,this.purse.obols),why),
      goods:o=>{for(const [id,n] of Object.entries(o))n>0?this.satchel.add(id,n,{force:true}):this.satchel.take(id,Math.min(-n,this.satchel.count(id)))},
      stash:o=>{for(const [id,n] of Object.entries(o))n>0?this.stash.add(id,n,{force:true}):this.stash.take(id,Math.min(-n,this.stash.count(id)))},
      name:(o,why,kind)=>{for(const [c,n] of Object.entries(o))this.name.add(c,n,why,kind)},
      skill:o=>{for(const [c,n] of Object.entries(o))this.skill.did(c,.6,n)},
      lesson:id=>this.learn(id),news:x=>this.hear(x),tip:x=>this.tip(x),gift:text=>this.tell('gift',{text}),flag:o=>Object.assign(this.flags,o),debt:d=>this.owe(d),fed:n=>{this.s.fed=clamp(n,0,1)},
    };
    this.jobs=new Map(plugins.flatMap(p=>p.jobs??[]).map(j=>[j.id,j]));
    for(const p of plugins){Object.assign(this.wants,p.wants&&Object.fromEntries(Object.entries(p.wants).map(([k,f])=>[k,v=>f(v,this)])));Object.assign(this.gives,p.gives&&Object.fromEntries(Object.entries(p.gives).map(([k,f])=>[k,(v,why)=>f(v,this,why)])))}
  }

  // ---- state ----
  get s(){return this.host.state.life??=fresh()}
  get flags(){return this.host.state.flags}
  mine(id){const p=this.byId.get(id),all=this.s.plug;if(!all[id])all[id]=p?.fresh?.()??{};return all[id]}
  get open(){return this.s.open}
  get date(){return date(this.s.slot)}
  get canCarry(){return 12+Object.entries(this.s.goods).reduce((w,[id])=>w+(goods[id]?.carries??0),0)+this._sum('carry')}
  get canStore(){return 60+this._sum('store')}
  /** Everybody who eats at his table. */
  get mouths(){return 1+this._sum('mouths')}
  _sum(f){return this.plugins.reduce((n,p)=>n+(p[f]?+this._safe(p,f,this)||0:0),0)}
  /** What a thing costs today. */
  price(id){for(const p of this.plugins){const n=p.price?.(id,this);if(n!=null)return n}return goods[id]?.price??0}
  /** full, gentle or off: chosen in the settings, at any time. */
  get pressure(){return this.host.settings?.pressure??'full'}
  tell(kind,d={}){emit('life:'+kind,d);emit('life',{kind,...d})}

  // ---- beginning and ending ----
  start(){
    for(const p of this.plugins){const own=this.s.plug[p.id];if(own&&p.clean)this.s.plug[p.id]=p.clean(own)??p.fresh?.()??{}}
    this.on=true;this.last=null;for(const p of this.plugins)this._safe(p,'start',this);
    this.host.season?.(this.date);
  }
  stop(){this.close();this.job?.end?.();this.job=null;for(const p of this.plugins)this._safe(p,'stop',this);this.on=false}
  /** From now on days are counted and money is money. */
  begin(){if(this.s.open)return;this.s.open=true;this.tell('open');this.host.season?.(this.date)}
  /** An act begun from the menu: as if the earlier ones had been lived. */
  asIf(act){
    const s=this.s;Object.assign(s,fresh());if(act<2)return;
    s.open=true;s.obols=act>3?66:48;s.slot=act>5?slotOf('Maimakterion',12):act>4?slotOf('Pyanopsion',30):act>3?slotOf('Pyanopsion',24):act>2?slotOf('Boedromion',12):s.slot;
    for(const p of this.plugins)this._safe(p,'asIf',act,this);
  }
  /** The calendar never runs behind the story. */
  notBefore(slot){if(this.s.slot<slot){this.s.slot=slot;this.host.season?.(this.date);this.tell('day',{slot})}}
  _safe(p,f,...a){try{return p[f]?.(...a)}catch(e){console.error('[life] '+p.id+'.'+f,e)}}

  // ---- time ----
  update(dt){
    if(!this.on)return;this.t+=dt;
    this.job?.update?.(dt);this.screen?.update?.(dt);
    for(const p of this.plugins)if(p.update)this._safe(p,'update',dt,this);
    if(this.open)this._clock(this.host.hour());
    // The night's errand is over, its last card has been read: now the day turns.
    if(this.s.turn&&!this.busy&&!underway(this.host.quests)&&(this.host.idle?.()??true))this.dawn();
  }
  // A day begins at four in the morning, however the hours have gone by. Whoever is out on
  // an errand of the night finishes that first; a whole day later it turns all the same.
  _clock(h){
    const s=this.s,was=this.last??s.hour;this.last=s.hour=h;if(was==null)return;
    const gone=(h-was+24)%24;if(gone>21||gone===0)return; // a small step back is not a day
    if(!(was<4&&was+gone>=4||was+gone>=28))return;
    if(!this.s.turn&&underway(this.host.quests)){this.s.turn=true;this.host.save?.()}else{const owed=this.s.turn;this.dawn();this.s.turn=owed}
  }
  /** He has slept: it is morning, and one day has turned, whatever the clock said when he lay down.
      Only between four and the time he gets up has the new day begun already. */
  wake(hour=WAKES){
    const h=this.host.hour();this._clock(h);const begun=h>=4&&h<hour&&!this.s.turn;
    this.host.setHour(hour);this.last=this.s.hour=hour;if(!begun)this.dawn();
  }
  /** The hours of the city that pass in dt seconds of walking: more of them in the light of a short winter day, fewer in its night. */
  pace(dt){return dt/(HOUR*(lengths[this.host.settings?.day]??1))*paceOf(this.s.slot,this.host.hour())}
  dawn({quiet=false}={}){
    const s=this.s,report=[];s.turn=false;this._reckon(report);s.slot++;
    for(const d of s.debts)if(!d.told&&d.due-s.slot===1){d.told=true;report.push({kind:'debt',text:say(d.obols)+' to '+d.to+' tomorrow, on the old and new day.',waits:true})}
    for(const d of [...s.debts])if(s.slot>d.due)this._late(d,report);
    const Q=this.host.quests;for(const q of Q?.active?.()??[])if(q.days&&s.slot-(s.since[q.id]??s.slot)>q.days&&!this.flags[q.id+':late']){Q.late(q.id);report.push({kind:'late',text:q.lateSay??'Too late: '+q.title+'.'})}
    for(const p of this.plugins)this._safe(p,'dawn',this,report);
    s.news=s.news.filter(n=>!n.until||n.until>=s.slot);
    this.host.season?.(this.date);this.tell('day',{slot:s.slot,date:this.date,report,quiet});
    this.host.quests?.begin?.();this.host.save?.();return report;
  }
  /** What work brings now: in a hungry winter nobody pays what he paid before. */
  paid(n){for(const p of this.plugins)if(p.paid)n=p.paid(n,this);return n}
  /** A piece from his hands: the best one of the day sets the wage until the next (between.js). */
  made(id,score){this.tell('made',{id,score});return keep(this,id,score)}
  /** Play the day, live the week: the days until the next one we see are paid by what he made today, and eaten through. */
  _reckon(report){
    const s=this.s,days=span(s.slot),b=between(this),job=b.job;
    if(days>1){
      const got=b.sum,hands=b.made||b.job?.wage===0;if(got)this.purse.earn(got,job?.name??'Odd jobs');
      if(job?.skill&&(hands||this.skill.of(job.skill)<BEGUN))this.skill.did(job.skill,b.made?.score??.2,hands?LEARNS:DOZES);
      if(job?.circle)this.name.add(job.circle,hands?1.5:.3,job.name,'job');
      report.push({kind:'work',text:inTheMorning(b),obols:got,odd:!job});
    }
    const mouths=this.mouths,need=mouths*days,given=Math.min(need,this.plugins.reduce((n,p)=>n+(p.table&&this._safe(p,'table',need,this,mouths,days)||0),0));let short=this.feed(this.stash,Math.ceil(need-given-1e-6));if(short)short=this.feed(this.satchel,short);
    // What the larder does not hold is bought, as long as there is money.
    const each=Math.max(.5,this.price('bread')/2),found=this.plugins.reduce((n,p)=>Math.min(n,p.finds?this._safe(p,'finds',this,mouths,days)??Infinity:Infinity),Infinity),buy=Math.min(short,found,Math.floor(this.purse.obols/each)),cost=Math.ceil(buy*each);
    if(buy&&this.purse.pay(Math.min(cost,this.purse.obols),'Bread')){short-=buy;report.push({kind:'food',text:'Bread for '+(mouths>1?['','','two','three','four','five','six'][mouths]??mouths:'the days')+': '+say(cost)+'.',obols:-cost})}
    if(short>0)for(const p of this.plugins)if(p.shares)short-=this._safe(p,'shares',short,this,report)||0;
    s.fed=short<=0?1:clamp(1-short/need,0,1);if(short>0)report.push({kind:'hunger',text:short>need/2?'There was hardly anything to eat.':'He didn’t get enough to eat on the days between.'});
    for(const load of [this.stash,this.satchel])for(const [id,n] of Object.entries({...load.all}))if(goods[id]?.keeps&&goods[id].keeps<days){load.take(id,n,{quiet:true});report.push({kind:'spoilt',text:goods[id].name+': gone off.'})}
  }
  /** Days that are not lived one by one: told in a card. */
  pass(days,text,{hour=7,then}={}){
    let over=false;const go=()=>{if(over)return;over=true;for(let i=0;i<days;i++)this.dawn({quiet:i<days-1});this.last=null;this.s.hour=hour;this.host.setHour(hour)};
    this.host.card([{text}],()=>{go();then?.()},go);
  }
  /** Sleep where he is until morning. home: his own roof. */
  sleep({home=false,hour=WAKES,text='He slept.'}={}){
    this.s.slept=home?'home':'out';
    // The night goes by in the dark, before the card is lifted, so that he wakes to the sky of the new day.
    let over=false;const wake=()=>{if(over)return;over=true;if(underway(this.host.quests))this.host.setHour(hour);else this.wake(hour)};this.host.card([{text}],wake,wake);
  }

  // ---- food ----
  /** Eat something out of the satchel. */
  eat(id){
    const g=goods[id];if(!g?.feeds||!this.satchel.take(id,1))return false;
    // A bag of meal is not eaten at once: what is left goes back in smaller measure.
    this.s.fed=1;this.s.bites=(this.s.bites??0)+g.feeds-1;this.tell('ate',{id});return true;
  }
  /** One day's food for this many mouths out of a load. Returns the mouths that went hungry. */
  feed(load,mouths=1){
    let need=mouths,s=this.s;const spare=Math.min(s.bites??0,need);need-=spare;s.bites=(s.bites??0)-spare;
    const larder=Object.keys(load.all).filter(id=>goods[id]?.feeds).sort((a,b)=>(goods[a].keeps??99)-(goods[b].keeps??99)||goods[a].price/goods[a].feeds-goods[b].price/goods[b].feeds);
    for(const id of larder)while(need>0&&load.take(id,1,{quiet:true})){const f=goods[id].feeds;if(f>=need){s.bites+=f-need;need=0}else need-=f}
    return need;
  }

  // ---- debts: due on the old and new day ----
  /** {id,to,obols,due (slot), why, circle} */
  owe(d){const due=d.due??(Math.floor(this.s.slot/PER)+(this.date.index>2?2:1))*PER-1;this.s.debts=this.s.debts.filter(x=>x.id!==d.id);this.s.debts.push({circle:'market',...d,due});this.tell('debt',{id:d.id,obols:d.obols,due})}
  settle(id,obols=null){
    const d=this.s.debts.find(x=>x.id===id);if(!d)return false;const n=Math.min(d.obols,obols??d.obols);
    if(!this.purse.pay(n,d.why??'To '+d.to))return false;d.obols-=n;
    if(d.obols<=0){this.s.debts=this.s.debts.filter(x=>x!==d);if(!d.late)this.name.add(d.circle,3,'Paid '+d.to+' on the day.');this.tell('paid',{id})}return true;
  }
  _late(d,report){
    d.late=(d.late??0)+1;const more=this.pressure==='full'?Math.max(1,Math.round(d.obols*.1)):0;d.obols+=more;d.due+=PER;d.told=false;
    if(this.pressure==='full')this.name.add(d.circle,-4*d.late,'Did not pay '+d.to+' on the day.');report.push({kind:'late',text:'The old and new day has gone by. '+d.to+' wants '+say(d.obols)+' now.',waits:true});this.tell('late',{id:d.id,times:d.late});
  }

  // ---- what is known ----
  /** A lesson from a mission: {title,text,source,sure}. Told once, kept in the journal. */
  learn(id){if(!this.lessons.has(id)||this.s.lessons.includes(id))return false;this.s.lessons.push(id);this.tell('lesson',{id,...this.lessons.get(id)});return true}
  /** Something noticed at a monument: "parthenon/frieze". */
  note(id,extra={}){const first=!this.s.book[id];if(first)this.s.book[id]=this.s.slot;this.tell('noted',{id,first,...extra});return first}
  /** What people are talking about. {id,text,until?,from?} */
  hear(n){if(typeof n==='string')n={id:n,text:n};if(this.s.news.some(x=>x.id===n.id))return false;this.s.news.push({at:this.s.slot,...n});this.tell('news',n);return true}
  tip(t){if(typeof t==='string')t={id:t,text:t};if(this.s.tips.some(x=>x.id===t.id))return false;this.s.tips.push(t);this.tell('tip',t);return true}

  // ---- wants and gives: the words quests are written in ----
  meets(want){return !want||Object.entries(want).every(([k,v])=>{const f=this.wants[k];if(!f){console.warn('[life] nobody knows what it is to want '+k);return false}return !!f(v)})}
  give(reward,why='',kind=null){if(!reward)return;for(const [k,v] of Object.entries(reward)){const f=this.gives[k];if(f)f(v,reward.why??why,kind);else console.warn('[life] nobody can give '+k)}}

  // ---- while he walks ----
  notice(p){if(!this.on)return;for(const x of this.plugins)if(x.notice)this._safe(x,'notice',p,this)}
  offers(see){if(!this.on||this.busy)return;for(const p of this.plugins)if(p.offers)this._safe(p,'offers',see,this)}
  key(code){if(!this.on||this.busy)return false;for(const p of this.plugins){const f=p.keys?.[code];if(f&&f(this)!==false)return true}return false}
  pages(){return this.plugins.flatMap(p=>p.pages??[]).sort((a,b)=>(a.order??50)-(b.order??50))}

  // ---- what holds the screen ----
  get busy(){return !!(this.screen||this.job)}
  /** A page over the city. page: {el, key(e), pad(act), update(dt), closed()}; see screen.js. */
  show(page){this.close();this.screen=page;this.host.hold('life');this.host.root.append(page.el);page.shown?.();return page}
  close(){const p=this.screen;if(!p)return;this.screen=null;p.el.remove();p.closed?.();if(!this.job)this.host.free('life')}
  /** A piece of work for the hands. done(score 0..1, detail), or done(null) if he gave up. */
  async work(name,opts={},done=()=>{}){
    if(this.job)return;const load=this.works[name];if(!load){console.warn('[life] no such work: '+name);return done(null)}
    this.close();this.host.hold('life');this.job={wait:true};let over=false;
    const end=(score,detail)=>{if(over)return;over=true;const j=this.job;this.job=null;
      // Handwork in the story is handwork.
      if(opts.step&&score!==null)for(const x of this.jobs.values())if(x.work===name)this.made(x.id,detail?.helped?.5:score);
      j?.gone?.();this.host.free('life');this.tell('worked',{name,score});done(score,detail)};
    try{const Work=await load();if(!this.on)return end(null);this.job=new Work(this,opts,end);this.job.begin?.()}catch(e){console.error('[life] '+name,e);end(null)}
  }
  input(e){if(this.job?.key)this.job.key(e);else if(this.screen?.key)this.screen.key(e);else if(e.code==='Escape')this.close();return true}
  /** way: up, down, left or right, with map_next and map_prev. */
  pad(act,way){if(this.job?.pad)this.job.pad(act,way);else if(this.screen?.pad)this.screen.pad(act,way);else if(act==='close_modal')this.close();return true}
}
export {clean as cleanLife,fresh as freshLife};

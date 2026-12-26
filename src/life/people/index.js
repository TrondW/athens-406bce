// The people of the city, as somebody one can talk to.
//   crowd        anybody within reach is greeted with E; a second E asks
//   forty        neighbours with names, places, a want and a memory
//   gossip       what he did goes round at night, and comes back changed
//   standing     how they greet him, what they charge, who comes to the door
//   trespass     whoever drops into a courtyard hears about it
//
// For other plugins: life.byId.get('people') has
//   fair(goodId, life)       what a seller asks, as a share of the price
//   standing(circle, life)   'cold' | 'new' | 'known' | 'liked' | 'great'
//   did(id, life)            a deed from deeds.js has been seen
// Wants for quests: {met:n} so many neighbours met; {asking:'flag'} not
// refused today. Everything runs four times a second or less; the only thing
// done each frame is to keep the one he speaks to from walking off.
import {outdoors} from '../../living/outdoors.js';
import {on,off} from '../../game/bus.js';
import {places} from '../../data/places.js';
import {neighbours,byId,body,anchorAt} from './neighbours.js';
import {choose,hear,prune,hash} from './rules.js';
import {timeOf} from './when.js';
import {deals} from '../wear/index.js';
import {identity,keyOf,seedOf,plate} from './who.js';
import {deeds,deedOf,fresh as freshDeeds} from './deeds.js';
import {night,witness} from './gossip.js';
import {standing as stand,markup,room,cross,atDoor,knows} from './standing.js';
import {meeting,mine} from './meeting.js';
import {Bodies} from './bodies.js';
import {Ahead,NEAR as AHEAD} from './ahead.js';
import {farewell,strip} from './strip.js';
import {make as page} from './page.js';
import {scenes} from '../../game/pack-people.js';

// He greets strangers when he has time for it: not on the run, not where an
// errand waits, and one at a time. In passing only whoever he looks at.
const REACH=2.7,RUNS=4,STROLLS=1.7,PLAIN=.42,ERRAND=6,SETTLE=.3,STAYS=.8,ties=Object.fromEntries(neighbours.map(n=>[n.id,n.ties]));
const circleOf={potter:'potters',baker:'potters',spinner:'potters',water:'potters',maid:'potters',wife:'potters',widow:'potters',servant:'potters',child:'potters',mason:'stone',porter:'harbour',rower:'harbour',foreigner:'harbour',seller:'market',metic:'market',
  farmer:'land',drover:'land',elder:'hill',juror:'hill',gentleman:'hill',youth:'hill',tutor:'hill',archer:'hill',guard:'hill',priestess:'gods'};
export const quarter=(x,z)=>x<-5000?'pir':x>300?'ili':z<-600&&x<-440?'ker':x<-440&&z>-600?'mel':'ago';
const fresh=()=>({heard:{},met:{},nb:{},know:{},deeds:{},no:{},door:{now:null,had:{}},yards:{}});
const clean=raw=>{const f=fresh();for(const k in f)if(raw?.[k]&&typeof raw[k]==='object'&&!Array.isArray(raw[k]))f[k]=raw[k];f.door.had??={};f.door.now??=null;
  for(const k in f.know)if(!byId.has(k)||!Array.isArray(f.know[k]))delete f.know[k];else f.know[k]=f.know[k].filter(x=>x&&deedOf.has(x.d));for(const k in f.nb)if(!byId.has(k))delete f.nb[k];for(const k in f.deeds)if(!deedOf.has(k))delete f.deeds[k];return f};

class Street{
  constructor(life,plugin){
    this.life=life;this.plugin=plugin;this.bodies=new Bodies(life);this.bodies.who=id=>scenes[id]?.who[0];
    this.t=0;this.quietTill=8;this.near=[];this.tired=[];this.with=null;this.asked=new Set();this.greeted=new Set();this.yard=null;this.known=new Map();this.checked=-9;this.was={x:0,z:0,t:-9};this.speed=0;this.pick=null;this.busyHere=false;this.until=null;this.last=0;
    this.trespassed=d=>this.trespass(d);this.lateFor=()=>plugin.did('late',life);
    on('trespass',this.trespassed);on('life:late',this.lateFor);
  }
  get own(){return this.life.mine('people')}
  get host(){return this.life.host}
  stop(){this.ahead?.stop();off('trespass',this.trespassed);off('life:late',this.lateFor);this.bodies.cast?.remove&&this.bodies.clear();this.el?.remove();const f=this.folk;if(f)f.again=null}
  get folk(){return globalThis.__FOLK?.life}
  roll=()=>Math.random();

  // ---- words ----
  /** One line over the street, in the same place as the voices that pass by. Nothing else is said meanwhile. */
  speak(name,line,rest=26){
    const v=this.host.xp?.street,sec=Math.max(3.6,line.length*.072),el=v?.el??(this.el??=(e=>{this.host.root?.append?.(e);return e})(this.host.h('p.people-voice',{'aria-live':'polite'})));
    if(v){v.until=v.now()+sec;v.rest=v.until+rest;el.classList.remove('out','told')}else this.until=this.t+sec;
    this.quietTill=this.t+sec+rest;el.hidden=false;el.replaceChildren(...(name?[this.host.h('small',null,name)]:[]),'“'+line+'”');this.said={name,line,at:this.t};
    return line;
  }
  get quiet(){const v=this.host.xp?.street;return this.t>=this.quietTill&&(!v||v.until===null&&v.now()>=v.rest-20)}
  place(x,z){const at=[];for(const p of places)if(p.at&&Math.hypot(p.at[0]-x,p.at[1]-z)<Math.max(26,(p.r??20)*1.15))at.push(p.id);return at}
  context(p,who){
    const life=this.life,h=this.host,s=life.s,own=this.own,pos=h.at(),hour=h.hour(),kind=who.kind,circle=circleOf[kind]??'potters',st=this.plugin.standing(circle,life),items=h.state.items??[],m=own.met[who.key];
    const mode=h.xp?.weather?.mode,season=timeOf(s.slot,hour),sky=mode==='rain'?'rain':mode==='mist'?'mist':outdoors.wind>1.55?'wind':season.season==='summer'&&hour>11&&hour<16?'hot':outdoors.cold>.62?'cold':null;
    const beside=id=>{const c=h.cast?.has?.(id)&&h.cast.head?.(id);return c&&Math.hypot(c.x-pos.x,c.z-pos.z)<7},horse=h.hero?.horse;
    const did=[];for(const id in own.deeds){const d=own.deeds[id],ago=s.slot-d.at;if(ago>=1&&ago<=6&&d.n<3)did.push(id)}
    const worn=life.wear?.tokens({hour,wet:Math.max(life.wear.wet??0,h.hero?.swim?.s?.wet??0),feast:!!season.fest});
    return {...season,wear:worn,new:worn,kind,at:this.place(pos.x,pos.z),q:quarter(pos.x,pos.z),sky,due:season.due,sex:p?.look?.sex,named:knows(life.name.rank,m&&m.s<s.slot?m.n:0),stand:st,him:who.him&&(life.name.rank>0||!!m||did.length>0),known:m&&m.s<s.slot?(m.n>3?'2':'1'):null,did,
      has:Object.keys(s.goods).filter(g=>s.goods[g]>0),carries:['hydria','wood','pot'].filter(k=>items.some(i=>i.toLowerCase().includes(k))),with:[beside('mikon')&&'mikon',horse?.out&&Math.hypot((horse.x??1e9)-pos.x,(horse.z??1e9)-pos.z)<9&&'horse'].filter(Boolean)};
  }
  line(topic,p,who,own=null){
    const slot=this.life.s.slot,o=this.own,ctx=this.context(p,who),l=choose(topic,ctx,{heard:o.heard,slot,tired:topic==='greet'?this.tired:[],own});if(!l)return null;
    hear(o.heard,l,slot);if(l.when.did){const d=o.deeds[l.when.did[0]];if(d)d.n++}return l.text;
  }

  // ---- the crowd ----
  who(p){
    const key=keyOf(p);let w=this.known.get(key);if(w)return w;
    const x=p.x,z=p.z,q=quarter(x,z),at=this.place(x,z);
    w=identity(p,{port:q==='pir',agora:at.includes('agora'),gate:at.includes('dipylon')||at.includes('sacred-gate'),shrine:false});
    // Whoever has been met stays what he was, even if he has put down his basket.
    const m=this.own.met[key];if(m?.k&&m.k!==w.kind)w={...identity(p,{},m.k),name:m.nm,from:m.fr};
    this.known.set(key,w);if(this.known.size>400)this.known.delete(this.known.keys().next().value);return w;
  }
  heed(p,sec){p.heed=sec;p.answers=true;if(p.with&&!p.with.gone){p.with.heed=sec}for(const m of p.mates??[])if(m.with===p&&!m.gone)m.eyes=0}
  greet(p){
    const who=this.who(p),own=this.own,s=this.life.s.slot,m=own.met[who.key];
    const text=this.line('greet',p,who)??'Good day.';
    // An answer to his own key does not wait for the name of a place to fade.
    const sign=this.host.xp?.arrival;if(sign&&!sign.hidden)sign.classList.add('out');
    this.heed(p,7);this.with={p,who,until:this.t+7};this.speak(plate(who,m?.kn),text);
    if(m){if(m.s!==s)m.n++;m.s=s}else{const keep=Object.entries(own.met);if(keep.length>=90)for(const [k] of keep.sort((a,b)=>a[1].s-b[1].s).slice(0,10))delete own.met[k];
      own.met[who.key]={s,n:1,k:who.kind,nm:who.name,fr:who.from,x:Math.round(p.x),z:Math.round(p.z),h:Math.round(this.host.hour()*10)/10,seed:p.post?0:seedOf(p)}}
    this.host.hero?.hands?.(m?.n>2?'greet':'nod',[],{to:p,again:true});this.refresh(p);
  }
  /** The questions. They stand in one place and can be asked in any order. */
  scene(p,who){
    const own=this.own,asked=new Set(),m=()=>own.met[who.key],x=t=>['x',t],name=()=>plate(who,m()?.kn);
    const topics=[['news','What’s new?'],['self','And you?'],['place','What’s this place?'],['work','Is there any work?'],['way','Which way should I go?']];
    const self=()=>{const r=m(),i=(r.f??0),known=r.kn;r.kn=1;r.f=i+1;this.names.x=name();
      const fact=who.facts[i];if(!fact)return this.line('more',p,who)??'You know it all already.';hear(own.heard,fact,this.life.s.slot);
      return (known?'':(who.kind==='wife'?'I’m the '+who.from+'. ':who.name+', '+who.from+'. '))+fact.text};
    // A question only somebody can put who has looked closely at the city (life/book).
    const own1=this.life.byId?.get('book')?.ask?.(this.life,who);
    const menu=()=>{
      const o=own1&&!asked.has('book')?[{say:own1.say,value:'book',then:()=>{asked.add('book');own1.done();return [...own1.then,menu()]}}]:[];for(const [id,say] of topics){if(o.length>3||asked.has(id))continue;
        o.push({say,value:id,then:()=>{asked.add(id);const t=id==='self'?self():this.line(id,p,who)??(asked.size>2&&this.line('more',p,who))??'I couldn’t tell you.';return [x(t||'I couldn’t tell you.'),...(asked.size<5?[menu()]:[])]}})}
      o.push({say:farewell(this.life),value:'end',then:[]});return {choose:'people:say',options:o};
    };
    return {who:['x','lykos'],beats:[x(this.said?.line??'Good day.'),menu()]};
  }
  talk(p,who){
    const own=this.own;this.names={x:plate(who,own.met[who.key]?.kn),lykos:'Lykos'};this.holding=p;
    this.hush();
    strip(this.life,this.scene(p,who),{names:this.names,with:p,done:()=>{this.holding=null;p.heed=Math.min(p.heed,.5);this.with=null;const bye=this.line('bye',p,who);if(bye)this.speak(plate(who,own.met[who.key]?.kn),bye,16)}});
  }
  hush(){const v=this.host.xp?.street;if(v?.el){v.until=null;v.el.classList.add('out')}if(this.el){this.el.hidden=true;this.until=null}}

  // ---- the forty ----
  meet(n){
    const life=this.life,own=this.own,b=body(n.id),scene=meeting(n.id,life,own),first=mine(own,n.id).met<0,done=()=>{for(const k in life.flags)if(k.startsWith('people:'))delete life.flags[k];scene.seen();this.bodies.settle(n.id);if(first)life.name.add(n.circle,.8);this.quietTill=this.t+12;life.host.save?.()};
    const T=this.host.story?.talk;this.hush();if(T?.play)T.play('people:'+n.id,scene,done);
    else strip(life,scene,{names:{[b]:n.name,lykos:'Lykos',...Object.fromEntries(neighbours.map(o=>[body(o.id),o.name]))},done});
  }

  // ---- over the wall ----
  trespass({x,z,house}={}){
    const p=this.host.at?.()??{x,z};x??=p.x;z??=p.z;const own=this.own,key=String(house??Math.round(x/12)+'.'+Math.round(z/12)).slice(0,60),slot=this.life.s.slot,y=own.yards[key]??={at:slot,n:0,ok:0,x:Math.round(x*10)/10,z:Math.round(z*10)/10};
    // Dropping twice from the same wall in one minute is one visit.
    if(this.yard?.key===key&&this.t-this.yard.t<30)return;
    y.n++;y.at=slot;y.ok=0;this.yard={key,x,z,t:this.t,shrugged:false};
    const l=choose('yard',{kind:'householder',again:y.n>1},{heard:own.heard,slot});if(l)hear(own.heard,l,slot);this.speak('From the house',l?.text??'Who’s there?',10);
    this.plugin.did('yard',this.life,this.closest(x,z,2));this.life.name.add(this.circleAt(x,z),y.n>1?-4:-2,'Came over a wall');
    const all=Object.entries(own.yards);if(all.length>40)delete own.yards[all.sort((a,b)=>a[1].at-b[1].at)[0][0]];
  }
  circleAt(x,z){return {ker:'potters',ago:'market',mel:'hill',pir:'harbour',ili:'land'}[quarter(x,z)]}
  closest(x,z,k){return neighbours.map(n=>[n.id,Math.hypot(n.at[0][2]-x,n.at[0][3]-z)]).sort((a,b)=>a[1]-b[1]).slice(0,k).map(a=>a[0])}
  answer(key){
    const own=this.own,y=own.yards[key],slot=this.life.s.slot,say=t=>{const l=choose(t,{kind:'householder'},{heard:own.heard,slot});if(l)hear(own.heard,l,slot);return ['x',l?.text??'All right.']};
    const good=(topic,n)=>()=>{y.ok=1;this.life.name.add(this.circleAt(y.x,y.z),n,'Put it right');delete own.deeds.yard;for(const id in own.know)own.know[id]=own.know[id].filter(f=>f.d!=='yard');this.plugin.did('yard-mended',this.life,this.closest(y.x,y.z,1));this.yard=null;return [say(topic)]};
    this.hush();strip(this.life,{who:['x','lykos'],beats:[['x','Well?'],{choose:'people:yard',options:[{say:'I’m sorry. I should have knocked.',value:'sorry',then:good('yard-sorry',2)},{say:'I was on the roof, and there was no way down.',value:'why',then:good('yard-why',1.5)},{say:'Let me put it right.',value:'help',then:good('yard-help',3)},
      {say:'(Shrug.)',value:'shrug',then:()=>{if(this.yard)this.yard.shrugged=true;return [say('yard-shrug')]}}]}]},{names:{x:'From the house',lykos:'Lykos'}});
  }

  // ---- while he walks ----
  refresh(p){const c=this.near.find(c=>c.p===p);if(c)c.offer=this.offerFor(p,c.who)}
  offerFor(p,who){
    const name='to '+(this.own.met[who.key]?.kn?plate(who,1).replace(/,.*/,''):who.call);
    return this.with?.p===p?{id:'ask:'+who.key,text:'Ask',name:name.slice(3).replace(/^a /,'the ').replace(/^an /,'the '),act:()=>this.talk(p,who)}:{light:true,id:'greet:'+who.key,text:'Say good day',name,act:()=>this.greet(p)};
  }
  notice(p){
    const own=this.own,life=this.life,s=life.s,held=life.busy||this.host.story?.holds?.size;
    if(this.folk&&!this.folkSet){this.folkSet=true;this.folk.again=(x,z,all)=>this.returning(x,z,all)}
    if(this.t-this.checked>2){this.checked=this.t;this.record()}
    this.pace(p);if(held)return;
    const e=this.errand();this.busyHere=!!e&&Math.hypot(e[0]-p.x,e[1]-p.z)<ERRAND;
    this.bodies.notice(p);
    // Who somebody is takes a moment to work out: two strangers at a time, the others next time.
    let asks=2;const knows=o=>this.known.has(keyOf(o))||asks-->0;
    if(this.yard&&(this.t-this.yard.t>60||Math.hypot(p.x-this.yard.x,p.z-this.yard.z)>45))this.yard=null;
    const near=[];let best=null,bd=1e9,hail=null;
    for(const o of this.host.folk){
      const dx=o.x-p.x,dz=o.z-p.z;if(dx>12||dx<-12||dz>12||dz<-12||o.gone||!o.shown||!o.look||o.post?.story||o.resident||o.mount||o.base==='sleep')continue;
      const d=Math.hypot(dx,dz);if(d<4.5&&near.length<12)near.push(o);if(d>2.5&&d<8&&d<bd){best=o;bd=d}
      if(o.marked!==s.slot&&d<11&&(o.walker?d>5:d<2.6)&&knows(o))this.manners(o,d);
    }
    this.near=near.filter(o=>this.near.some(c=>c.p===o)||knows(o)).map(o=>{const c=this.near.find(c=>c.p===o);if(c)return c;const who=this.who(o);return {p:o,who,offer:this.offerFor(o,who)}});
    // Speaking to somebody ends when he walks away from them.
    if(this.with&&(this.t>this.with.until||this.with.p.gone||Math.hypot(this.with.p.x-p.x,this.with.p.z-p.z)>4.5)){const o=this.with.p;o.heed=Math.min(o.heed??0,.3);this.with=null;this.refresh(o)}
    this.forty=[];for(const [id] of this.bodies.now){const h=this.bodies.spot(id),d=Math.hypot(h.x-p.x,h.z-p.z);if(d<9){const n=byId.get(id);this.forty.push({n,x:h.x,z:h.z});if(d>3&&own.nb[id]?.met>=0&&own.nb[id].met<s.slot&&own.nb[id].h!==s.slot&&!this.asked.has(id+s.slot))hail=n}}
    this.warm(p,e);
    if(this.with||!this.quiet)return;
    // Whoever likes him calls out. At most once a day each.
    if(hail&&hail.hail&&['liked','great'].includes(this.plugin.standing(hail.circle,life))){this.asked.add(hail.id+s.slot);own.nb[hail.id].h=s.slot;return this.speak(hail.name,hail.hail,30)}
    if(best&&best.look.age!=='child'&&this.t>(this.barkAt??20)){this.barkAt=this.t+55+40*Math.random();const who=this.who(best),t=this.line('bark',best,who,this.host.hero?.horse?.ridden?l=>!/walking/.test(l.text):null);if(t){best.watching='visitor';best.eyes=3;this.speak(plate(who,own.met[who.key]?.kn),t,30)}}
  }
  errand(){const g=this.host.story,Q=this.host.quests;if(g?.errandAt)return g.errandAt();const s=Q?.tracked&&Q.step(Q.tracked);return Array.isArray(s?.at)?s.at:null}
  /** Without a word: they make room on the bench for him, or go over to the other side. */
  manners(o,d){
    if(o.marked===this.life.s.slot)return;
    if(o.walker&&!o.with&&d<11&&d>5){o.marked=this.life.s.slot;if(cross(this.plugin.standing(circleOf[this.who(o).kind]??'potters',this.life))&&o.s){const half=Math.max(.35,o.s.width/2-.75);o.home=o.toLane=Math.max(-half,Math.min(half,(o.lane>0?-1:1)*half*.8))}}
    else if(o.seat&&o.post&&!o.step&&d<2.6){
      o.marked=this.life.s.slot;if(!room(this.plugin.standing(circleOf[this.who(o).kind]??'potters',this.life))||Math.abs(this.host.ground(o.x,o.z)-o.y)>.04)return;
      o.watching='visitor';o.eyes=2.5;const X=Math.cos(o.yaw),Z=-Math.sin(o.yaw);
      for(const k of [1,-1]){const x=o.x+X*k*.3,z=o.z+Z*k*.3;if(!this.host.folk.some(q=>q!==o&&Math.hypot(q.x-x,q.z-z)<.62)&&this.bodies.free(x,z,.2)){o.step=[x,z];break}}
    }
  }
  /** Somebody he has greeted on his way comes by again at the same hour, in the same street. */
  returning(x,z,all){
    const s=this.life.s.slot,h=this.host.hour();
    for(const k in this.own.met){const m=this.own.met[k];if(!m.seed||m.s>=s||Math.abs(m.x-x)>45||Math.abs(m.z-z)>45||Math.abs(m.h-h)>1.5||this.asked.has(k+s))continue;if(all.some(p=>p.n===m.seed))continue;this.asked.add(k+s);return m.seed}
    return null;
  }
  record(){
    const life=this.life,own=this.own,flags=life.flags,Q=this.host.quests,s=life.s.slot;
    for(const d of freshDeeds(flags,id=>!!Q?.done?.(id),{has:id=>!!own.deeds[id]}))this.plugin.did(d.id,life);
    for(const f of this.plugin.asks)if(flags[f]==='no'&&own.no[f]===undefined)own.no[f]=s;
    for(const id of this.host.state.met??[])if(id.startsWith('p-')&&byId.has(id.slice(2))){const m=mine(own,id.slice(2));if(m.met<0)m.met=s}
  }
  /** Whoever he may soon talk to: the picture that the talk will need is made ready on the way there. */
  warm(p,e){
    const engine=this.host.engine;if(!engine?.renderer?.initTexture)return;
    const a=this.ahead??=new Ahead(engine);if(a.busy)return;
    if(e&&Math.hypot(e[0]-p.x,e[1]-p.z)<AHEAD&&a.come(e[0],e[1]))return;
    for(const [id] of this.bodies.now){const h=this.bodies.spot(id);if(Math.hypot(h.x-p.x,h.z-p.z)<AHEAD&&a.come(h.x,h.z))return}
  }
  /** How fast he goes, from where he was; a jump across the map is no speed. */
  pace(p){
    const dt=this.t-this.was.t;if(dt<.05)return;
    const v=Math.hypot(p.x-this.was.x,p.z-this.was.z)/dt;this.speed=v>14?0:v;this.was.x=p.x;this.was.z=p.z;this.was.t=this.t;
  }
  /** The one of the crowd whom he could greet now, or null. */
  one(){
    // Nor while a line of the story is being told: the answer would have no place.
    if(this.busyHere||this.speed>RUNS||this.host.story?.asideFor>0)return this.pick=null;
    if(this.with)return this.near.find(c=>c.p===this.with.p)??null;
    if(!this.near.length)return this.pick=null;
    const p=this.host.at(),l=this.host.look?.()??p,n=Math.hypot(l.x,l.z)||1,wide=this.speed<STROLLS?.87:PLAIN,old=this.pick;let best=null,bs=1e9,held=1e9;
    for(const c of this.near){
      if(c.p.gone)continue;const dx=c.p.x-p.x,dz=c.p.z-p.z,r=Math.hypot(dx,dz);if(r>REACH*1.18)continue;
      const off=r<.05?0:Math.acos(Math.max(-1,Math.min(1,(dx*l.x+dz*l.z)/(r*n)))),s=r/REACH*.7+off*.9;
      if(c===old?.c&&(off<wide+.3||r<1.4))held=s;
      if(r<=REACH&&(off<=wide||r<1.2&&this.speed<STROLLS)&&s<bs){best=c;bs=s}
    }
    if(held<1e9&&(best===old.c||!best||this.t-old.t<STAYS||bs+.4>(held+.4)*.75))best=old.c;
    if(!best)return this.pick=null;
    if(best!==old?.c)this.pick={c:best,t:this.t};
    // Somebody who only goes by is gone before the words are read.
    return this.t-this.pick.t>=(this.speed<.4?0:SETTLE)-1e-6?best:null;
  }
  offers(see){
    if(this.yard&&!this.yard.shrugged)see([this.yard.x,this.yard.z],9,()=>this.yard.offer??={id:'yard',text:'Answer',name:'the man of the house',act:()=>this.answer(this.yard.key)});
    else for(const k in this.own.yards){const y=this.own.yards[k];if(!y.ok&&this.life.s.slot-y.at<6)see([y.x,y.z],8,()=>({id:'yard:'+k,text:'Call over the wall',name:'and say something',act:()=>this.answer(k)}))}
    for(const {n,x,z} of this.forty??[])this.speed<=RUNS&&see([x,z],this.busyHere?1.8:3.4,()=>({id:'meet:'+n.id,text:'Talk',name:'to '+(this.own.nb[n.id]?.met>=0?n.name:n.called),act:()=>this.meet(n),more:deals(this.life,n.id)}));
    const c=this.one();if(c)see([c.p.x,c.p.z],REACH,()=>c.offer);
  }
  update(dt){
    this.t+=dt;this.ahead?.step();if(this.holding){this.holding.heed=.5;this.with&&(this.with.until=this.t+1)}
    if(this.until!==null&&this.t>this.until){this.until=null;if(this.el)this.el.hidden=true}
  }
}

export const people={
  id:'people',fresh,clean,street:null,asks:new Set(),
  start(life){
    if(typeof document!=='undefined'&&document.head)for(const [id,u] of [['life-css','../life.css'],['people-css','./people.css']])if(!document.getElementById(id)&&![...document.styleSheets].some(s=>s.href?.includes(u.split('/').at(-1)))){const l=document.createElement('link');l.id=id;l.rel='stylesheet';l.href=new URL(u,import.meta.url).href;document.head.append(l)}
    this.street?.stop();this.street=new Street(life,this);
  },
  stop(){this.street?.stop();this.street=null},
  update(dt){this.street?.update(dt)},
  notice(p){this.street?.notice(p)},
  offers(see){this.street?.offers(see)},
  /** A deed that somebody has seen. by: who, if not those of the deed. */
  did(id,life,by){
    const d=deedOf.get(id),own=life.mine('people');if(!d)return false;own.deeds[id]={at:life.s.slot,n:0};witness(own.know,d,life.s.slot,by??d.by);return true;
  },
  standing(circle,life){
    const own=life.mine('people'),s=life.s.slot;let deed=null;
    for(const id in own.deeds){const g=deedOf.get(id)?.good,at=own.deeds[id].at;if(g&&(!deed||at>=deed.at))deed={good:g,at,ago:s-at}}
    return stand({of:life.name.of(circle),rank:life.name.rank,deed,late:life.s.debts.reduce((n,d)=>Math.max(n,d.late??0),0)});
  },
  fair(good,life){
    let k=markup(this.standing('market',life));const own=life.mine('people');
    for(const n of neighbours){const f=n.matter?.price?.[good];if(f&&own.nb[n.id]?.m==='done')k*=f}
    return Math.round(k*100)/100;
  },
  dawn(life,report){
    const own=life.mine('people'),slot=life.s.slot;
    night(own.know,{slot,ties});prune(own.heard,slot);
    for(const f in own.no)if(own.no[f]<slot){if(life.flags[f]==='no')delete life.flags[f];delete own.no[f]}
    for(const id in own.yards)if(slot-own.yards[id].at>18)delete own.yards[id];
    const roll=(Math.imul(slot+3,2654435761)>>>0)/4294967296,d=atDoor({slot,rank:life.name.rank,of:c=>life.name.of(c),had:own.door.had,roll});own.door.now=null;
    if(d){const n=byId.get(d.who);own.door.now={id:d.id,slot};own.door.had[d.id]=slot;report?.push({kind:'door',text:d.text+' '+n.name+' is '+n.at[0][7]+'.'})}
  },
  wants:{met:(n,life)=>{const nb=life.mine('people').nb;return Object.values(nb).filter(m=>m.met>=0).length>=n},asking:(flag,life)=>{people.asks.add(flag);return life.mine('people').no[flag]!==life.s.slot}},
  pages:[{id:'people',name:'People',order:30,make:life=>page(life,life.mine('people'),c=>people.standing(c,life))}],
};
export default people;
export {anchorAt};

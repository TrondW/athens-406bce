// What it costs to walk through people and over jars. Somebody who is pushed
// says so, now and then; whoever does it all day is talked about. A broken jar
// belonged to somebody: he can pay, help to clear up, promise, or walk on.
// Now and then something lay in it. Which jar held what is settled by the jar
// and the day (world/jars/fate.js) and kept in the save, so that nothing is
// gained by coming back. The jars themselves are world/jars/jars.js. All OURS.
import {on,off} from '../../game/bus.js';
import {cue} from '../hud/cues.js';
import {strip} from '../people/strip.js';
import {plate} from '../people/who.js';
import {say as sum} from '../money.js';
import {hidden} from '../../world/jars/fate.js';

const REST=9,RUDE=4,FINDS=2,AGAIN=30,ASK=75,DUE=6,GONE=14,SEES=9;
export const fresh=()=>({day:-1,rude:0,told:false,finds:0,broke:{},took:{},owed:[],ring:null,once:[]});
const num=v=>Number.isFinite(v)?v:null;
export function clean(raw){
  const f=fresh();if(!raw||typeof raw!=='object')return f;f.day=num(raw.day)??-1;f.rude=Math.max(0,num(raw.rude)??0);f.told=!!raw.told;f.finds=Math.max(0,num(raw.finds)??0);
  for(const k of ['broke','took'])if(raw[k]&&typeof raw[k]==='object'&&!Array.isArray(raw[k]))for(const [id,v] of Object.entries(raw[k]).slice(-400))if(id.length<40&&num(v)!==null)f[k][id]=v;
  if(Array.isArray(raw.owed))f.owed=raw.owed.filter(o=>o&&num(o.x)!==null&&num(o.z)!==null&&num(o.obols)>0&&num(o.slot)!==null).slice(-12).map(o=>({x:o.x,z:o.z,obols:Math.min(30,o.obols),slot:o.slot,late:!!o.late,who:String(o.who??'').slice(0,60)}));
  const r=raw.ring;if(r&&num(r.x)!==null&&num(r.z)!==null&&num(r.slot)!==null)f.ring={x:r.x,z:r.z,slot:r.slot};
  if(Array.isArray(raw.once))f.once=raw.once.filter(s=>typeof s==='string').slice(0,20);return f;
}
const names={olives:'the olives',figs:'the figs',knucklebone:'the knucklebone',weight:'the loom weight',ribbon:'the ribbon',scrap:'the sherd',obol:'the obol',ring:'the ring'};
const good={weight:'loomweight'};
const told={
  olives:'Under the sherds a heap of olives, still clean. He ties them into his cloak.',
  figs:'A string of figs. Somebody had hidden them from somebody.',
  knucklebone:'A knucklebone. Some child has been looking for it since spring.',
  weight:'A loom weight. There’s a warp in this street that hangs crooked.',
  ribbon:'A ribbon, rolled up small. Nobody rolls a ribbon like that who wants to forget it.',
  scrap:'A sherd with writing on it.',
  obol:'An obol. The jar had been saving.',
  ring:'A bronze ring, worn thin. Somebody will be asking for it.',
};
/** What people scratch into sherds: a list, a message, a grudge. Made up for the game. */
export const scraps=['“Two obols to Simon, for the strap.”','“Bring the saw. Leave your brother.”','“The key is where it was.” It doesn’t say where that was.','“Glauke, I waited by the fountain. So did your aunt.”','“Barley 3, oil 1, nails.” The nails are crossed out.','“Whoever reads this owes me a cup.”'];
const beast={mouse:'A mouse had that jar to itself. It’s moving.',lizard:'A lizard, and gone. It had only been in the shade.'};
/** What the owner says first: his own words for one jar, and for more. */
const loss={one:['That was my jar.','That jar was my mother’s. She didn’t like it either. But it was hers.','It stood there for eleven years. Then you came.','I heard that. I hoped it was next door.'],many:['That was all of them. I only wanted to see whether you’d stop.','One, I’d have said nothing. Well, I’d have said something.']};
const tip=['It’s still whole. You’re luckier than I am. Set it up again, will you?','Jars stand. That’s all they do. Let them.','It didn’t break. Don’t look so pleased.'];
const pick=(list,n)=>list[Math.abs(Math.floor(n))%list.length];

class Knocks{
  constructor(life,plugin){
    this.life=life;this.plugin=plugin;this.t=0;this.last=-99;this.matter=null;this.lying=null;this.J=null;
    this.ears={bump:e=>this.bumped(e),jar:e=>this.jar(e),clack:e=>this.clack(e)};for(const k in this.ears)on(k,this.ears[k]);
  }
  stop(){for(const k in this.ears)off(k,this.ears[k]);if(this.J){this.J.inside=null;this.J.changed=null}}
  get own(){const o=this.life.mine('knocks'),s=this.life.s.slot;if(o.day!==s){o.day=s;o.rude=0;o.told=false;o.finds=0}return o}
  get host(){return this.life.host}
  get street(){return this.life.byId.get('people')?.street}
  /** May somebody speak? hard: at once, unless the story is speaking. */
  free(hard){
    const s=this.street,h=this.host;if(!s||this.life.busy||h.story?.holds?.size||h.story?.asideFor>0||s.with||this.t-this.last<REST)return false;
    return hard?!(s.said&&s.t-s.said.at<4):s.quiet;
  }
  speak(name,text,rest=10){if(!text)return false;this.last=this.t;this.street.speak(name,text,rest);return true}

  // ---- people ----
  bumped({p,force}){
    if(p)cue(this.host.audio,'jostle',{hard:{brush:.45,walk:.8,run:1.15}[force]??.6});
    const own=this.own,s=this.street;if(!p||!s)return;
    own.rude+={brush:.1,walk:.5,run:1}[force]??0;
    // Those who have a name and a story of their own are spoken with in their own way.
    if(p.resident||p.post?.story||p.mount||p.base==='sleep'||!p.look)return;
    const rude=own.rude>=RUDE,odds={brush:.18,walk:.45,run:1}[force]??0;
    if(rude&&!own.told){
      own.told=true;const at=this.host.at(),l=this.life;l.byId.get('people').did('shoves',l,s.closest(at.x,at.z,1));l.name.add(s.circleAt(at.x,at.z),-1,'Walked into people');
    }
    if(Math.random()>odds||!this.free(force==='run'))return;
    const who=s.who(p),text=(rude&&s.line('rude',p,who))||s.line({brush:'brush',walk:'push',run:'ran'}[force],p,who);
    if(text)this.speak(plate(who,s.own.met[who.key]?.kn),text);
  }

  // ---- jars ----
  /** Somebody who has seen it, grown up and near. */
  witness(x,z){
    let best=null,d=SEES;for(const o of this.host.folk){if(o.gone||!o.shown||!o.look||o.look.age==='child'||o.resident||o.post?.story||o.mount||o.base==='sleep'||o.kind==='archer')continue;const r=Math.hypot(o.x-x,o.z-z);if(r<d){d=r;best=o}}return best;
  }
  /** Each sound is that of the whole movement, not of one knock: a rocking jar is heard once, and once when it lies. */
  clack({x,y,z,loud,kind,fell}){
    const T=this.t,at=[x,y??0,z],rate={pot:1.25,jar:1,amphora:.88}[kind]??1,hard=.35+.85*loud;
    if(!fell){if(T-(this.rocked??-9)>.85){this.rocked=T;cue(this.host.audio,'jar-rock',{at,rate,hard})}return}
    if(T-(this.fallen??-9)>1.1){this.fallen=T;cue(this.host.audio,'jar-fall',{at,rate,hard})}else if(loud>.3)cue(this.host.audio,'clay',{at,hard:hard*.7});
  }
  jar(e){
    const own=this.own;
    if(e.what==='lodger'){if(!own.once.includes(e.thing)){own.once.push(e.thing);this.host.aside?.(beast[e.thing],4)}return}
    if(e.what==='over'){this.lying={key:e.key,x:e.x,z:e.z,t:this.t,said:false,kind:e.kind};if(e.ran)cue(this.host.audio,'jar-roll',{at:[e.x,e.y,e.z]});return}
    if(e.what!=='broken')return;
    cue(this.host.audio,e.kind==='pot'?'jar-break-small':'jar-break-large',{at:[e.x,e.y,e.z],rate:e.kind==='amphora'?.92:1});if(e.holds==='water'||e.holds==='wine')cue(this.host.audio,'water');
    if(this.lying?.key===e.key)this.lying=null;
    const m=this.matter;if(m&&this.t-m.t<6&&Math.hypot(m.x-e.x,m.z-e.z)<6){m.n++;m.obols+=e.worth;m.t=this.t;return}
    if(m)this.leave(m);
    this.matter={x:e.x,z:e.z,n:1,obols:e.worth,t:this.t,at:this.t,said:false,seen:null,name:'',h:Math.round(Math.abs(e.x*7+e.z*3))};
  }
  /** A moment later: does anybody say something? */
  react(m){
    m.said=true;const p=this.witness(m.x,m.z),s=this.street;if(!p){m.seen=false;return}
    m.seen=true;m.p=p;p.heed=Math.max(p.heed??0,6);
    // Whose jar it was: hers or his who stood by it, or, with nobody so near, now and then somebody's in the house behind.
    const door=m.h%2===0&&Math.hypot(p.x-m.x,p.z-m.z)>5;m.name=door||!s?'From the house':plate(s.who(p),s.own.met[s.who(p).key]?.kn);m.line=pick(m.n>1?loss.many:loss.one,m.h/2);
    if(this.free(true)||s&&!this.life.busy&&!(this.host.story?.asideFor>0))this.speak(m.name,m.line,6);
  }
  worth(m){return Math.min(12,m.obols)}
  answer(m){
    const life=this.life,own=this.own,s=this.street,cost=this.worth(m),half=Math.max(1,Math.floor(cost/2)),circle=s?.circleAt(m.x,m.z)??'potters',x=t=>['x',t];s?.hush?.();
    const pay=(n,line)=>()=>{if(!life.purse.pay(n,'a broken jar'))return this.owe(m,n,[x('With that? Then bring it when you’ve got it.')]);life.name.add(circle,.5,'Paid for a jar');this.done(m);return [x(line)]};
    const beats=[x(m.line??'That was my jar.'),{choose:'people:jar',options:[
      {say:'What did it cost? ('+sum(cost)+')',value:'pay',then:pay(cost,m.n>1?'That’s right. I’ll buy uglier ones, then it’ll hurt less.':'That’s right. I’ll say that it was the cat.')},
      {say:'Let me clear it up, and I’ll pay for the clay. ('+sum(half)+')',value:'help',then:()=>{if(!life.purse.can(half))return this.owe(m,half,[x('Clear up, then. The rest can wait. I know where it stood.')]);life.purse.pay(half,'a broken jar');life.name.add(circle,1,'Cleared up after himself');this.sweep(m);this.done(m);return [x('Mind your fingers. The small ones go under the wall, with the others.')]}},
      {say:'I’ll bring it to you.',value:'owe',then:()=>this.owe(m,cost,[x('I’ll be here. I live here.')])},
      {say:'(Walk on.)',value:'end',then:()=>{this.away(m);return [x('That’s how it is, then.')]}},
    ]}];
    m.open=true;strip(life,{who:['x','lykos'],beats},{names:{x:m.name,lykos:'Lykos'},with:m.p,done:()=>{m.open=false;if(this.matter===m)this.owe(m,cost);life.host.save?.()}});
  }
  sweep(m){this.J?.clear?.(m.x,m.z,3.4);this.host.hero?.play?.('pickup')}
  done(m){if(this.matter===m)this.matter=null;m.over=true}
  owe(m,n,then=null){if(!m.over){this.own.owed.push({x:Math.round(m.x*10)/10,z:Math.round(m.z*10)/10,obols:n,slot:this.life.s.slot,late:false,who:m.name});if(this.own.owed.length>12)this.own.owed.shift()}this.done(m);return then}
  away(m){const c=this.street?.circleAt(m.x,m.z)??'potters';this.owe(m,this.worth(m));this.life.name.add(c,-1.5,'Broke a jar and walked on')}
  /** He has gone off without a word. Seen, it is a debt; unseen, it is his own affair. */
  leave(m){if(m.over)return;if(m.seen)this.owe(m,this.worth(m));else this.done(m)}

  // ---- what lay in it ----
  /** May this jar give something? Once in a long while, and no more than two in a day. */
  inside(key,kind,under){const own=this.own,s=this.life.s.slot;if(own.took[key]!==undefined&&s-own.took[key]<AGAIN||own.finds+(this.J?.finds.length??0)>=FINDS)return null;return hidden(kind,key,s,{under})}
  take(f){
    const own=this.own,life=this.life;if(!this.J?.take(f))return false;own.took[f.key]=life.s.slot;own.finds++;
    let text=told[f.thing];if(f.thing==='obol'){life.purse.earn(1,'found in a jar');cue(this.host.audio,'coin-found')}else{life.satchel.add(good[f.thing]??f.thing,1,{force:true});cue(this.host.audio,f.thing==='ring'?'metal':f.thing==='ribbon'?'cloth':'pebble')}
    if(f.thing==='scrap')text+=' '+pick(scraps,life.s.slot*7+Math.round(f.x));if(f.thing==='ring')own.ring={x:Math.round(f.x),z:Math.round(f.z),slot:life.s.slot};
    this.host.aside?.(text,5.5);this.host.hero?.play?.('pickup');this.host.save?.();return true;
  }
  /** Whoever has lost the ring asks for it from the next day on, there where it was. */
  asks(){const r=this.own.ring;return r&&this.life.satchel.has('ring')&&r.slot<this.life.s.slot&&(h=>h>7&&h<18.5)(this.host.hour())?r:null}
  ring(){
    const life=this.life,own=this.own,x=t=>['x',t],s=this.street,r=own.ring,c=s?.circleAt(r.x,r.z)??'potters',gone=()=>{life.satchel.take('ring');own.ring=null};s?.hush?.();
    strip(life,{who:['x','lykos'],beats:[x('You haven’t seen a ring, have you? Bronze, thin on one side. I’ve had the whole street on its knees.'),{choose:'people:ring',options:[
      {say:'This one?',value:'give',then:()=>{gone();life.name.add(c,2,'Gave back a ring');life.satchel.add('figs',1,{force:true});return [x('That’s it. Where was it? No, don’t say. I put it in the jar myself, so that I’d not lose it.'),{pause:.6,say:'She gives him a string of figs. There’s no arguing with her.'}]}},
      {say:'What is it worth to you?',value:'ask',then:()=>{gone();life.purse.earn(2,'for a ring that was found');life.name.add(c,-.5,'Asked money for a ring');return [x('Two obols. My husband paid less for it. Here.')]}},
      {say:'No.',value:'no',then:()=>{own.ring.slot=life.s.slot+3;return [x('If you do, it’s the blue door. Everybody knows it by now.')]}},
    ]}]},{names:{x:'A woman at her door',lykos:'Lykos'},done:()=>life.host.save?.()});
  }

  // ---- as he walks ----
  offers(see){
    const m=this.matter,own=this.own,life=this.life,J=this.J;
    for(const f of J?.finds??[])see([f.x,f.z],2,()=>({id:'find:'+f.key,text:'Take',name:names[f.thing],act:()=>this.take(f)}),.1);
    if(m?.said&&!m.open){
      if(m.seen)see([m.x,m.z],7,()=>({id:'jar',text:'Answer',name:'about the jar',act:()=>this.answer(m)}),.95,3); // before any chat with whoever stands nearer
      else{const n=this.worth(m);if(life.purse.can(n))see([m.x,m.z],3,()=>({light:true,id:'jar:leave',text:'Leave '+sum(n),name:'where it stood',act:()=>{if(life.purse.pay(n,'a jar that nobody saw')){life.name.add(this.street?.circleAt(m.x,m.z)??'potters',.4,'Paid for a jar nobody saw him break');this.done(m);this.host.aside?.('Nobody saw it. The coin on the step says it all the same.',4.5)}}}))}
    }
    const l=this.lying;if(l&&J&&!m)see([l.x,l.z],2.2,()=>({light:true,id:'right:'+l.key,text:'Set up',name:l.kind==='pot'?'the pot again':l.kind==='amphora'?'the amphora again':'the jar again',act:()=>{if(J.right(l.key)){this.lying=null;this.host.hero?.play?.('pickup')}}}));
    for(const o of own.owed)see([o.x,o.z],4.5,()=>({id:'jar:pay',text:'Pay for the jar',name:sum(o.obols),act:()=>this.settle(o)}));
    const r=this.asks();if(r&&!m)see([r.x,r.z],5,()=>({id:'ring',text:'Talk',name:'to a woman at her door',act:()=>this.ring()}));
  }
  settle(o){
    const own=this.own,l=this.life;if(!l.purse.pay(o.obols,'a broken jar'))return this.host.aside?.('He hasn’t got '+sum(o.obols)+'. The jar will go on being broken.',4);
    own.owed=own.owed.filter(x=>x!==o);if(!o.late)l.name.add(this.street?.circleAt(o.x,o.z)??'potters',.5,'Paid for a jar');this.speak('From the house','I’d given you up. I’d nearly bought a new one.',8);l.host.save?.();
  }
  attach(){
    const J=globalThis.__JARS??null;if(J===this.J)return;this.J=J;if(!J)return;const own=this.own;J.changed=null;J.keep(own.broke);J.dawn(this.life.s.slot,{anew:true}); // the street of this story, not of the one before
    J.inside=(k,kind,under)=>this.inside(k,kind,under);J.changed=()=>this.host.save?.();
  }
  update(dt){
    this.t+=dt;if((this.look=(this.look??0)-dt)>0)return;this.look=.25;this.attach();const J=this.J,p=this.host.at();
    if(J&&J.day!==this.life.s.slot){this.matter&&this.leave(this.matter);this.lying=null;J.dawn(this.life.s.slot)}
    const m=this.matter;if(m){if(!m.said&&this.t-m.t>1.3)this.react(m);else if(m.said&&!m.open&&(this.t-m.at>ASK||Math.hypot(m.x-p.x,m.z-p.z)>28))this.leave(m)}
    const l=this.lying;if(l){if(!l.said&&this.t-l.t>1.8){l.said=true;const w=this.witness(l.x,l.z);if(w&&this.free(false)&&Math.random()<.5){const s=this.street,who=s.who(w);this.speak(plate(who,s.own.met[who.key]?.kn),pick(tip,this.t*3))}}if(this.t-l.t>90||Math.hypot(l.x-p.x,l.z-p.z)>14)this.lying=null}
  }
  dawn(){
    const own=this.own,s=this.life.s.slot;for(const k in own.took)if(s-own.took[k]>=AGAIN)delete own.took[k];
    for(const o of own.owed)if(!o.late&&s-o.slot>=DUE){o.late=true;this.life.name.add(this.street?.circleAt(o.x,o.z)??'potters',-2,'Broke a jar and never paid')}
    own.owed=own.owed.filter(o=>s-o.slot<GONE*2);if(own.ring&&s-own.ring.slot>GONE*2)own.ring=null;
  }
}
export const knocks={
  id:'knocks',fresh,clean,now:null,
  start(life){this.now?.stop();this.now=new Knocks(life,this)},stop(){this.now?.stop();this.now=null},
  update(dt){this.now?.update(dt)},offers(see){this.now?.offers(see)},dawn(){this.now?.dawn()},
};
export default knocks;

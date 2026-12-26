// The story, played in the city. This file joins the quest engine, the words,
// the cast and the talking camera to the visitor's interface. It is loaded
// only when somebody chooses the story, so it costs an ordinary visit nothing.
import {CHASE} from '../geo/zea-beach.js';
import {landing} from '../living/beach-folk.js';
import {Unseen} from './story-unseen.js';
import {h} from '../ui/experience.js';
import {session} from '../core/session.js';
import {placeById,places} from '../data/places.js';
import {Quests,holds} from './quests.js';
import {load,save,fresh,erase} from './save.js';
import {screen} from '../life/hud/priority.js';
import {OURS} from '../life/hud/choose.js';
import {emit,on} from './bus.js';
import {scruple,behind} from './hero-ledges.js';
import {Himself} from './story-himself.js';
import {Talk} from './talk.js';
import {StoryCast} from './story-cast.js';
import {showDay} from '../world/seasons.js';
import {quests as list,acts,cast as mainCast,spots,evidence,later} from './story-acts.js';
import {people as mainPeople,things as mainThings,asides,hinges,slab} from './story-text.js';
import {hillScenes} from './story-speech.js';
import * as side from './story-side.js';
import {current,stepMark} from './story-marks.js';
import {Signs} from '../ui/signs.js';
import {all,stepAside} from './packs.js';
import {Life} from '../life/life.js';
import {plugins,works} from '../life/plugins.js';
import {storyHost} from '../life/host.js';
import {date,START} from '../life/calendar.js';
import {actDay,rests,lived,between,allowed,tooLight,SETTLE} from './story-rest.js';
import {voices} from './story-voices.js';
import {Props} from './story-props.js';
import {play as soundOf,sea,singing} from './story-sounds.js';
import {cue} from '../life/hud/cues.js';
import {drawings} from './story-drawings.js';
import {ColdKiln,Kindling,fired} from './story-kiln.js';
import {Trailing} from './story-trail.js';
import {free} from './talk-free.js';
import {inWords} from '../ui/map-memory.js';
import {say as directions} from './story-way.js';
import {Trail} from '../ui/wayfinder.js';
import {keep as keepStory} from '../ui/saves.js';
import {templeLamp,templeRope} from '../core/temple-rope.js';
import {spots as cella} from './pack-cella.js';
const main=new Set(list.map(q=>q.id));
const names={...mainPeople,...all.people},things={...mainThings,...all.things},scenes={...hillScenes,...all.scenes},roster=[...mainCast,...all.cast],pictures={...drawings,...all.drawings};
// Said once, by those who remember: the main story’s, and those of the packs.
const afterwards=[...later,...all.later];
// The month in which an act is played: his life's calendar never runs behind it.
const clock=x=>{const m=Math.round(x*60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// How far a talk of an errand reaches, and how far apart the people of one scene may stand.
const REACH=5,SCENE=12;
// An hour of the day passes in six minutes of walking.
const pace=1/360;

export class Story{
  constructor(xp){
    this.xp=xp;this.names=names;this.things=things;this.pictures=pictures;this.on=false;this.state=load();this.holds=new Set();this.t=0;this.saveIn=5;this.clockIn=0;this.asideFor=0;
    const w=xp.walker;
    this.cast=globalThis.__CAST??new StoryCast({ground:(x,z)=>w._groundYAt(x,z),player:()=>w.worldPos,facing:()=>w.yaw});
    this.props=new Props(this);this.signs=new Signs(xp);
    this.css=document.querySelector('link[data-story]')??document.head.appendChild(Object.assign(document.createElement('link'),{rel:'stylesheet',href:new URL('../ui/story.css',import.meta.url).href}));
    this.css.dataset.story='';
    this.asideEl=h('p.aside',{hidden:true,role:'status'});
    this.cardEl=h('section.card',{hidden:true,onclick:()=>this.nextCard()});
    this.reader=h('section.reader',{hidden:true,role:'dialog'});
    xp.root.append(this.asideEl,this.cardEl,this.reader);
    this.talk=new Talk(this);this.himself=new Himself(this);
    this.life=new Life(storyHost(this),{plugins,works,lessons:all.lessons});
    // His hand on an altar or a grave: he takes it back, and once a day he says why.
    on('barred',e=>{const says=this.on&&!this.holds.size&&(scruple(e.holy,this.life.s?.slot??0,this.state.flags)??behind(e.why,this.state.flags));if(says)this.aside(says,3.5)});
    // In the sea: each of these once in a life.
    on('swim',e=>{if(!this.on||this.holds.size)return;const boy=this.cast.people?.get('mikon');if(e.what==='in'){this.swam=this.t;this._once('swims',asides.swims,5)}else if(e.what==='far')this._once('far',asides.far,5);else if(e.what==='tired')this._once('arms',asides.arms,5);else if(e.what==='out'&&boy?.follow&&boy.water&&this.t-(this.swam??1e9)>12)this._once('goat',asides.goat,6)});
    // He has slept, and it is another day.
    on('life:day',d=>{if(this.on&&this.state.flags.rest&&!d.quiet&&this.life.s.slept)this.onward=true});
    this._engine();
  }
  _engine(){this.quests=new Quests([...list,...all.quests],this.state,(event,d)=>this._told(event,d),want=>this.life.meets(want),q=>!main.has(q.id)||q.act<=this.state.act)}
  // The third-person hero belongs to another module and may not be there.
  get hero(){return globalThis.__GAME?.hero??null}

  // ---- beginning, resuming, leaving ----
  begin(n=1,{read=0}={}){
    const act=acts.find(a=>a.n===n)??acts[0];this.state=fresh();
    // An act played by itself starts as if the earlier ones had been played.
    this.state.done=list.filter(q=>q.act<n).map(q=>q.id);this.state.items=n>2?['coins','knucklebone']:n>1?['coins','ring','strigil','foot','knucklebone']:[];
    if(n>1)Object.assign(this.state.flags,{zea:'silent',way:'cart',whose:'own',street:'front'});
    if(n>2)Object.assign(this.state.flags,{sneer:'spoke',theodoros:'both',sosias:'hinge',simias:'name'});
    if(n>4)Object.assign(this.state.flags,{cousin:'yes',told:'told'});
    if(n>5)Object.assign(this.state.flags,{zea:'truth',stand:'up',said:'all'});
    this.state.act=act.n;this.state.begun=true;if(n>1)this.life.asIf(n);this._engine();this.quests.begin();this._on();
    this._act(act,{read,start:act.start??this.arrive});
  }
  resume(){
    // A save from before there was a life in the city: it begins now, as if it had always been there.
    const s=this.state,a=s.at;if(s.done.includes('ashore')&&!s.life?.open)this.life.asIf(Math.max(2,s.act));
    this._engine();this.quests.begin();this._on();
    this._date(acts.find(a=>a.n===s.act));if(s.hour!=null)this.xp.setTime(s.hour);
    this.xp.travel(a?[a.x,a.z,a.yaw,0]:this.arrive);
    if(!this.state.flags.rest)this.closing=between(list,this.state);
    if(s.act===1&&!this.quests.done('ashore'))this._bringShore();// the ships and the mist of the first morning belong to every return to it
    this.showTask(true);
  }
  get arrive(){return [...spots.arrive,Math.atan2(spots.arrive[0]-spots.gate[0],spots.arrive[1]-spots.gate[1]),.03]}
  _on(){
    const xp=this.xp;this.on=true;xp.story.tracking=false;xp._told=true;xp.endWalk?.();document.body.classList.add('in-story');
    this.life.stop();this.life.start();this.kiln??=new ColdKiln(xp.engine,xp.audio);
    this._people();
  }
  leave(){this.save();this.life.stop();this.on=false;this.signs?.hide();this.cast.clear();this.shore?.stop();this.shore=this.unseen=null;this.sideLife?.clear();this.sideLife=null;this._stage(true);this._date();this.xp.setTime(this.xp.getHour());this.embers?.();this.kiln?.update(0,false);this.props.clear();this.way=null;document.body.classList.remove('in-story')}
  save(){
    if(!this.on||this.holds.size)return;const w=this.xp.walker,s=this.state;
    s.at={x:+w.worldPos.x.toFixed(2),z:+w.worldPos.z.toFixed(2),yaw:+wrap(w.yaw).toFixed(3)};s.hour=+this.xp.getHour().toFixed(3);save(s);
  }
  erase(){erase();this.state=fresh();this._engine()}

  // While anything here holds the screen, the walker stands still.
  busy(why){this.xp.about?.hide?.();if(this.asideFor>0){this.asideFor=0;this.asideEl.hidden=true;document.body.classList.remove('narrating')}{const v=this.xp.street;if(v&&v.until!==null&&v.el){v.until=null;v.el.classList.add('out')}}this.holds.add(why);this.xp.walker.suspendInput();this.xp.mode='game';this.hero?.lock?.(why)}
  // Names of places stay out of the first scene.
  get hush(){return this.on&&this.t<(this.quietTill??0)||this.on&&!this.quests.done('ashore')&&this.xp.walker.worldPos.x<-6500}
  free(why){this.freed=this.t;this.holds.delete(why);if(!this.holds.size)this.himself.leave();this.hero?.release?.(why);if(!this.holds.size&&this.xp.mode==='game')this.xp.mode=null;this.xp.walker.suspendInput()}

  // ---- what the engine says ----
  // The light runs on to the wanted hour, never back.
  // The clock only runs forward. When it is dark and the next errand wants
  // daylight, he sleeps first.
  // In the story itself the light may run on by an hour or two. More than that
  // is his own time: he chooses to wait, or does something else first.
  // `late`: any hour of the evening after it will do as well.
  _past(h){return (this.xp.getHour()-h+24)%24<6}
  _toward(h,quest,late){
    if(late&&this._past(h))return;
    const now=this.xp.getHour();if(quest&&main.has(quest.id)&&quest.act>1){if(((h-now+24)%24)<=3)this.xp.goHour(h);return}if(((h-now+24)%24)<12)return this.xp.goHour(h);
    if(h>6&&h<18.5&&(now>18.8||now<5))this.tired=true;
  }
  _sleepNow(){
    this.tired=false;this.busy('card');this.xp.hourGoal=null;
    this.cards([{text:'It was dark by then. He slept in a porch, with the bag under his knees.'},{text:'In the morning he went on.'}],()=>this.showTask(true),()=>this.xp.setTime(7.6));
  }
  _told(event,{quest,step}={}){
    if(event==='step'&&this.on!==undefined){
      emit('quest',{id:quest.id,state:'step:'+step.id});
      // What comes to find him at an hour of its own does not hurry the day while he is busy with something else.
      if(step.hour!=null&&this.on&&step.do!=='wait'&&!step.comes&&(!step.there||this.quests?.tracked===quest))this._toward(step.hour,quest,step.late);
      // The way he was told led to the last place, not to this one.
      this.asked=this.way=this.trail=this.searching=null;
      if(this.quests?.tracked===quest||!this.quests)this.fresh=true;
    }
    if(event==='step'&&step.id==='morning'||event==='done'&&quest.id==='hinge')this.embers?.();
    // Korax goes back to his place by the stable, once Lykos is off his back.
    if(event==='did'&&step.id==='back'&&quest.id==='horse')this.homing=true;
    if(event==='did'&&step.leap)this.leapTo=step.leap;
    // Those who were before him have what they came for.
    if(event==='did'&&step.id==='queue')[1,2,3].forEach((n,i)=>this.cast.has('customer-'+n)&&this.cast.walk('customer-'+n,[[-391-i*.6,-526+i*3],[-380,-534+i*4]],{pace:1+.1*i}));
    if(event==='begin')this.life.s.since[quest.id]=this.life.s.slot;
    if(event==='did'&&step.reward)this.life.give(step.reward,quest.title);
    if(event==='did'&&step.lesson)this.life.learn(step.lesson);
    // Money is money from the clerk's hand on; days are counted once he is in the city.
    if(event==='done'&&quest.id==='ashore'){this.life.begin();this.life.notBefore(actDay[2])}
    if(event==='done'){this.life.give(quest.reward,quest.title);if(quest.lesson)this.life.learn(quest.lesson)}
    if(event==='late')this.life.give(quest.late,quest.title);
    // A chapter of his later life opens and closes with a few words in the dark.
    if(this.on&&(event==='begin'&&quest.open||event==='done'&&quest.close))(this.chapters??=[]).push(event==='begin'?quest.open:quest.close);
    if(event==='done')this.fresh=true;
    if(event==='begin')emit('quest',{id:quest.id,state:'begin'});
    if(event==='did'&&step.note&&this.on)this.sound('note');
    if(event==='track'||event==='drop'){this.fresh=true;if(this.asked?.s)this.asked=this.way=this.trail=this.searching=null}
    if(event==='done'){
      emit('quest',{id:quest.id,state:'done'});this.way=null;
      if(!quest.side&&list.every(q=>q.act!==quest.act||q.id===quest.id||this.state.done.includes(q.id)))this.closing=quest.act;
    }
    this.dirty=true;
  }
  met(id){if(id!=='lykos'&&!/^(g-late|searcher|rower|sosias|theodoros|timon|sannion|boat|big)/.test(id)&&!this.state.met.includes(id))this.state.met.push(id)}
  sound(kind){cue(this.xp.audio,kind)}

  // ---- an act opens: dark, a few lines, then the place ----
  _act(act,{read=0,start,before=[],slept}){
    this.state.act=act.n;delete this.state.flags.rest;if(!this.state.acts.includes(act.n))this.state.acts.push(act.n);
    emit('act',{n:act.n});this._date(act);this._stage(true);this.xp.setTime(act.hour);this.xp.hourGoal=null;this._sameDay();
    this.busy('card');this.cast.clear();
    // Nobody begins an act on horseback: Korax is back at the stable.
    {const o=this.hero?.horse;if(o&&(o.out||o.ridden||o.busy)){o.away();o.home=null;this.props?.up.delete('horse')}}
    if(start){this.xp.travel(start);this.xp.veil.hidden=true}
    this.quests.begin();this._people();
    const lines=[...before,...(slept?[{text:slept}]:[]),...act.open.slice(read>4200||slept?1:0)];
    landing.on=act.n===1;
    if(act.n===1){this.quiet=sea(this.xp.audio);this._bringShore()}
    this.cards([...lines,{title:act.name,small:act.label??'Act '+['One','Two','Three','Four','Five'][act.n-1],foot:act.place+' · '+act.when}],()=>{
      if(act.n===1)this._arriveZea();else this.showTask(true);
      this.save();
    });
  }
  // The two lights that the city keeps for hearths are borrowed for a lamp, so
  // that no new light has to be made. A lamp is a light, a flame and a place.
  lampAt(id,at){(this.lamps??=new Map()).set(id,at);this.unlit=false}
  _lamps(){
    const n=this.lamps?.size;if(!n&&this.unlit!==false)return;
    if(!this.pool){this.pool=[];this.xp.engine.worldRoot.traverse(o=>{if(o.isPointLight&&!o.castShadow&&o.distance===7.4)this.pool.push(o)})}
    const all=[...(this.lamps?.values()??[])],h=this.xp.getHour(),night=h<6.2||h>17.4?1:0;
    this.pool.forEach((l,i)=>{const a=all[i];if(!a){if(!this.unlit)l.intensity=0;return}l.position.set(a[0],a[1],a[2]);l.color.setHex(0xffac66);l.intensity=night*.75*(a[3]??1)*(1+.05*Math.sin(this.t*9+i)+.035*Math.sin(this.t*21.7+i*2))});
    if(!n)this.unlit=true;
  }
  // The calendar of his life never runs behind the act, and the sky follows the
  // calendar. Before he has a life in the city it is the day he comes ashore.
  _date(act){
    if(!this.on)return this.xp._year?.(); // his own time of year, behind the veil
    if(act?.n<7&&this.life?.open)this.life.notBefore(actDay[act.n]??0);
    this.newDay(this.life?.open?this.life.date:date(START));
  }
  /** Another day has come. Its sky and its land are put up when nothing of the city can be seen, never in a running picture. */
  newDay(d){this.nextDay=d;this._turn()}
  // A card and the veil hide the city at once, the page of his sleep when it has come up.
  _turn(dt=0){
    const x=this.xp,over=(e,cls)=>!!e&&!e.hidden&&!e.classList.contains(cls),page=this.life?.screen?.el;
    this.hid=page?.matches?.('.asleep,.morning')?(this.hid??0)+dt:0;
    if(!over(this.cardEl,'lift')&&!over(x.veil,'lift')&&!(this.hid>.5))return;
    const d=this.nextDay;this.nextDay=null;this._sky(d);
  }
  _sky(d){
    if(showDay(this.xp.engine,d))this.turned=true;
  }
  // What has to be there for a while and is not a person: singing behind the
  // walls, the rope, the Assembly, the bier.
  _stage(clear=false){
    const p=this.xp.walker.worldPos,at=(q,a,b)=>{const Q=this.quests.byId.get(q),i=this.state.step[q],n=id=>Q.steps.findIndex(s=>s.id===id);return !clear&&this.state.act===Q.act&&!this.quests.done(q)&&i>=n(a)&&i<=n(b)};
    const near=(a,r)=>Math.hypot(a[0]-p.x,a[1]-p.z)<r;
    const have=(key,want,make,end)=>{if(want&&!this[key])this[key]=make();else if(!want&&this[key]){end(this[key]);this[key]=null}};
    const start=(key,file,name,...more)=>()=>{const wait={end(){this.gone=true},update(){}};import(file).then(m=>{if(!wait.gone&&this[key]===wait)this[key]=new m[name](this,...more)}).catch(e=>console.warn('[story] '+key,e));return wait};
    have('sung',(at('cousin','home','sing')||at('fifty','door','door'))&&!near(spots.server,60),()=>singing(this.xp.audio),f=>f());
    have('rope',at('hill','up','up')&&near([-400,-370],190),start('rope','./story-rope.js','Rope'),r=>r.end());
    have('assembly',at('hill','up','trial')&&(near(spots.place,170)||!!this.assembly&&near(spots.place,220)),start('assembly','./story-assembly.js','Assembly'),a=>a.end());
    // The fire goes through the city in his hands, and into the kiln (book two).
    // Before her kiln they still glow, until the talk begins.
    const carry=this.state.items.includes('b2coal')&&!this.kindling&&['walk','walkS','light'].includes(this.quests.step('b2-fire')?.id)?this.quests.step('b2-fire'):null;
    have('ember',!clear&&!!carry&&!this.leapTo,start('ember','./story-ember.js','Ember',carry),e=>e.end());
    if(this.kindling&&(clear||!this.talk.open&&this.quests.step('b2-fire')?.id!=='light'&&!near(this.kiln.at,40))){this.kindling.end();this.kindling=null}
    have('bier',at('bier','walk','ledge')&&near(spots.bier,120),start('bier','./story-bier.js','Procession',!at('bier','walk','walk')),b=>b.end());
  }
  view(kind,talk){
    if(talk.round)return talk.round.view(kind,talk);
    if(talk.scene.bench){
      // Two people side by side with a wall behind them: the lens stays in front.
      const {at:b,near:[nu,no]=[.62,1.15]}=spots.benches[talk.scene.bench],c=Math.cos(b[2]),s=Math.sin(b[2]),L=talk._eyes('lykos'),P=talk._eyes(talk.partner),from=(p,u,o,y)=>({x:p.x+c*u+s*o,y:p.y+y,z:p.z-s*u+c*o}),m={x:(L.x+P.x)/2,y:(L.y+P.y)/2,z:(L.z+P.z)/2};
      if(!Number.isFinite(m.x+m.y))return null;
      const f={two:[from(m,-.3,2.5,.06),from(m,0,0,-.17),m,36],wide:[from(m,-2.3,4.3,.35),from(m,.35,0,-.35),m,40],over:[from(L,1.02,.52,.12),from(P,0,0,-.08),P,38],[talk.partner]:[from(P,nu,no,.02),from(P,.05,0,-.07),P,36],lykos:[from(L,-nu,no,.0),from(L,-.05,0,-.07),L,36]}[kind];
      return f?{eye:f[0],aim:f[1],focus:f[2],fov:f[3],soft:kind!=='wide'}:null;
    }
    const own=this.assembly?.view?.(kind,talk.scene.place);if(own)return own;
    if(kind==='altar'&&talk.scene.altar){const [x,z]=spots.altar,y=this.cast.ground(x,z),focus={x:x+1.2,y:y+1.05,z:z-.25};return {eye:{x:x+2.6,y:y+1.45,z:z-3.9},aim:{x:x+.75,y:y+1.02,z:z-.1},focus,fov:36}}
    return null;
  }
  /** Straw and coals in the mouth of Myrto's kiln: 1 laid, 2 alight. */
  kindle(n){
    const first=!this.kindling;(this.kindling??=new Kindling(this)).set(n);this.laid='b2coal';if(!first)return;
    // Straw, twigs, coals: that was before the picture begins. In it the coals lie in the kiln, and the bowl stands empty at its mouth.
    this.ember?.end();this.ember=null;this.kindling.empty(this.hero);this._inHand();
  }
  /** done: when the city comes back. dark: before that, while nothing of it can be seen. */
  cards(cards,done,dark){if(this.xp.loadingEl)this.xp.loadingEl.style.display='none';this.deck=cards;this.deckDone=done;this.deckDark=dark;this.cardT=0;this.cardEl.hidden=false;this.cardEl.classList.remove('lift');this._card()}
  _card(){
    const c=this.deck[0];this.cardT=0;
    if(c.count){
      // Somebody counts strokes in the dark, and stops.
      this.counted=0;this.cardFor=c.count.length+1.3;this.cardEl.replaceChildren(h('div.card-in.count',null,h('p',null,'\u00a0')),h('p.card-foot',null,this.xp.touch.on?'Tap to go on':'Press any key to go on'));return;
    }
    this.cardFor=c.title?2.9:Math.max(3.4,c.text.length*(this.state.act===1?.043:.062));
    this.cardEl.replaceChildren(h('div.card-in',null,c.small&&h('small',null,c.small),c.title?h('h2',null,c.title):h('p',null,c.text),c.foot&&h('small',null,c.foot)),
      h('p.card-foot',null,this.xp.touch.on?'Tap to go on':'Press any key to go on'));
    if(c.title)this.sound('act');
  }
  nextCard(){
    if(this.cardEl.hidden||this.lifting||this.cardT<.35)return;
    this.deck.shift();
    if(this.deck.length)return this._card();
    // The city must be drawn before the dark is lifted.
    this.lifting=true;this.cardT=0;this.cardEl.replaceChildren();
    const f=this.deckDark;this.deckDark=null;f?.();
  }
  // The beach is put up behind the cards, and looked at from every place where he will soon stand.
  _bringShore(){
    const xp=this.xp,e=xp.engine,here=()=>this.on&&this.state.act===1&&!this.quests.done('ashore');
    if(this.shore||this.bringing)return;this.unseen=null;
    this.bringing=import('./story-shore.js').then(m=>{if(!here())return;
      this.shore=new m.Shore(this);if(this.cardEl.hidden||this.cardEl.classList.contains('lift')||!e?.camera)return;
      const film=k=>()=>{const o=xp._ownLens(),f=this.openShot,far=[o.eye[0]+o.d.x*30,o.eye[1]+o.d.y*30,o.eye[2]+o.d.z*30],m=(a,b)=>a.map((v,i)=>v+(b[i]-v)*k);return {eye:m(f.eye,o.eye),aim:m(f.aim,far),fov:f.fov+(o.fov-f.fov)*k}};
      const g=(x,z)=>xp.walker._groundYAt(x,z),look=(x,z,u,v,fov=60,near=0)=>()=>({eye:[x,g(x,z)+1.9,z],aim:[u,g(u,v)+1.4,v],fov,near});
      this.unseen=new Unseen([film(0),film(.35),film(.7),film(1),
        look(-6664,3870,-6700,3868),look(-6663,3868,-6663,3830),look(-6658,3862,-6647,3868),look(-6654,3856,-6645,3848),
        look(-6647,3852,-6645,3848,34,2.2),look(-6648,3850,-6620,3870,40,2.5),look(-6645,3853,-6628,3850),look(-6636,3861,-6632,3877),look(-6630,3852,-6590,3850)],
        {place:(a,b,f)=>xp._place(a,b,f),// His own body comes last of all. Seen from behind him, or not at all: never from inside his head.
         waiting:()=>(e.lateShaders?.stats.waiting??0)+(xp.settings.view!=='first'&&xp.walker.callHero&&xp.walker.showAvatar!==false&&!xp.walker.hero?.ready?1:0),
         soft:v=>{const u=e.post?.uniforms;if(!u?.focusBlend)return;u.focusBlend.value=v?.near?1:0;if(v?.near)u.focusDistance.value=v.near;if(u.inspectionLens)u.inspectionLens.value=v?.near?.05:0}});
    }).catch(e=>console.warn('[story] the ships could not be brought in',e)).finally(()=>{this.bringing=null});
  }
  _cards(dt){
    this.cardT+=dt;
    const c=!this.lifting&&this.deck[0]?.count,n=c&&Math.min(c.length,Math.floor(this.cardT)+1);
    if(c&&n!==this.counted){this.counted=n;const p=this.cardEl.querySelector('p');p.textContent=c[n-1];p.classList.remove('beat');void p.offsetWidth;p.classList.add('beat');soundOf(this.xp.audio,'oar')}
    else if(c&&n===c.length&&this.cardT>c.length+.5&&!this.stopped){this.stopped=true;soundOf(this.xp.audio,'breath')}
    if(!this.lifting){if(this.cardT>this.cardFor)this.nextCard();return}
    // Until the place has been drawn unseen, the card stays, and something on it moves.
    const seen=this.unseen?this.unseen.done:!this.bringing||this.cardT>9;
    if(!seen&&this.cardT>.7&&!this.cardEl.firstChild)this.cardEl.replaceChildren(h('div.card-wait',{role:'status','aria-label':'One moment'},h('i'),h('i'),h('i')));
    const ready=seen&&(session.near||this.cardT>9)&&(this.cast.life||this.cardT>4)&&(!this.turned||(this.xp.engine.atticSky?.clouds?.settled??true)||this.cardT>4);
    if(ready&&!this.cardEl.classList.contains('lift')&&this.cardT>.4){this.cardEl.classList.add('lift');this.cardT=100;this.turned=false;if(this.unseen){this.unseen.soft(null);this.unseen=null}this.free('card');this.quiet?.();this.quiet=null;const f=this.deckDone;this.deckDone=null;f?.()}
    if(this.cardT>101.6){this.cardEl.hidden=true;this.lifting=false}
  }

  // ---- the first morning ----
  _arriveZea(){
    this.busy('arrive');this.film={t:0,length:this.xp.settings.motion==='off'?1.5:5};
    this._bringShore();
  }
  _film(dt){
    const f=this.film,xp=this.xp;f.t+=dt;
    const u=Math.min(1,f.t/f.length),k=u*u*u*(u*(u*6-15)+10),still=xp.settings.motion==='off';
    const {eye,d,fov}=xp._ownLens(),m=(a,b)=>a+(b-a)*(still?1:k);
    const from=this.openShot,at=[m(from.eye[0],eye[0]),m(from.eye[1],eye[1]),m(from.eye[2],eye[2])];
    const far=[eye[0]+d.x*30,eye[1]+d.y*30,eye[2]+d.z*30];
    xp._place(at,[m(from.aim[0],far[0]),m(from.aim[1],far[1]),m(from.aim[2],far[2])],m(from.fov,fov));
    if(f.t>=f.length){this.film=null;this.free('arrive');xp._teach('move');this.showTask(true);}
  }
  openShot={eye:[-6638,4.6,3856],aim:[-6700,.6,3884],fov:42};

  // ---- each frame ----
  update(dt){
    if(!this.on)return;
    this._lamps(dt);if(this.nextDay)this._turn(dt);
    this.t+=dt;if(this.hands||this.sherds||this.life.job)this.handsAt=this.t;this.life.update(dt);this.cast.update?.(dt);this.shore?.update(dt);this.chase&&this._chase(dt);this.watch&&this._watch(dt);this.trailing?.update(dt);this.rope?.update(dt);this.assembly?.update(dt);this.bier?.update(dt);this.night?.update(dt);this.sideLife?.update(dt);
    if(!this.cardEl.hidden)this._cards(dt);
    this.unseen?.update();
    if(this.film&&this.cardT>=100)this._film(dt);
    if(this.talk.open&&!this.ride)this.talk.update(dt);
    this.kiln?.update(dt,!fired(this.quests,this.kindling?.n));this.kindling?.update(dt);this.ember?.update(dt);if(this.hint>0&&(this.hint-=dt)<=0)this.aside(asides.swears,6);
    this.himself.update();this.ride?.update(dt);this.hands?.update(dt);this.vigil&&this._vigil(dt);
    if(this.asideFor>0&&(this.asideFor-=dt)<=0){this.asideEl.classList.add('out');setTimeout(()=>{if(!(this.asideFor>0))document.body.classList.remove('narrating')},700)}
    if(this.dirty){this.dirty=false;this._people()}
    // Taken up again in the middle of the ride: Korax is there as before.
    if(this.state.flags.mounted&&!this.homing&&this.t>(this.fetchAt??2)&&/^(ride|back)$/.test(this.quests.step('horse')?.id)){this.fetchAt=this.t+1;const o=this.hero?.horse;
      // Taken up again far from the stable, he has neither place nor body yet.
      if(o&&!this.holds.size){if(!o.home)o.expect?.(spots.korax[0],spots.korax[1],2.6,'Korax');if(!o.body){this.bodiless=(this.bodiless??0)+1;o.load?.().catch(()=>{})}else if(!o.out)this.hero.mount('korax')}}
    if(this.homing){const o=this.hero?.horse;if(!o?.home)this.homing=false;else if(o.ridden){if(this.t>(this.downAt??0)){this.downAt=this.t+3;o.dismount()}}else if(o.sendHome())this.homing=false}
    if(this.holds.size||this.xp.modal||this.xp.map.isOpen||!this.xp.walker.active)return;
    if(this.tired)return this._sleepNow();
    if(this.fresh){this.fresh=false;this.showTask(true)}
    // Day passes while he walks.
    if((this.clockIn-=dt)<=0){this.clockIn=4;if(this.xp.hourGoal==null&&!this.quests.byId.get('ashore')?.steps.slice(0,7).includes(this.quests.step('ashore')))this.xp.setTime((this.xp.getHour()+(this.life.open?this.life.pace(4):4*pace))%24)}
    if((this.saveIn-=dt)<=0){this.saveIn=5;this.save()}
  }
  // The street's voices: the time played, and when each was last heard, are in the save.
  played(d=0){const f=this.state.flags;return f.played=+((f.played??0)+d).toFixed(2)}
  heardBefore(){return new Map(Object.entries(this.state.flags).filter(([k])=>k.startsWith('v:')).map(([k,t])=>[k.slice(2),t]))}
  overheard(v,t,late){this.state.flags['v:'+v.id]=Math.round(t);for(const k of ['voice:'+v.id,...(late?['late:'+v.id]:[])])if(!this.state.seen.includes(k))this.state.seen.push(k)}
  near(a,r){const p=this.xp.walker.worldPos;return Math.hypot(a[0]-p.x,a[1]-p.z)<r}
  // A cut to somewhere else, with a line in the dark.
  _leap(j){
    if(!j.card){ // straight on, behind the veil
      const o=this.hero?.horse;if(j.fetch){if(o?.out||o?.ridden)o.away();this.fetchAt=0}
      this.xp.hourGoal=null;this.xp.travel(j.to);if(j.hour!=null)this.xp.setTime(j.hour);if(j.later)this.xp.setTime(Math.min(this.xp.getHour()+j.later,23));return this.showTask(true);
    }
    this.busy('card');if(j.fetch){const o=this.hero?.horse;if(o?.out||o?.ridden)o.away();this.fetchAt=0}this.xp.hourGoal=null;
    this.cards([{text:j.card}],()=>{
      // The boy stands on the side away from the horse.
      const o=this.hero?.horse,p=this.xp.walker.worldPos;
      if(o?.out&&o.body&&o.near<5&&this.cast.has('mikon')){const dx=p.x-o.x,dz=p.z-o.z,l=Math.hypot(dx,dz)||1;this.cast.place('mikon',{x:p.x+dx/l*1.5,z:p.z+dz/l*1.5,yaw:Math.atan2(-dx,-dz),clip:'idle'})}
      if(j.sound)soundOf(this.xp.audio,j.sound);
      this.showTask(true)});
    if(j.to){this.xp.travel(j.to);this.xp.veil.hidden=true}if(j.hour!=null&&!(j.late&&this._past(j.hour)))this.xp.setTime(j.hour);
  }
  // Four times a second, from the interface.
  notice(){
    if(!this.on||this.holds.size)return;
    if(this.leapTo){const j=this.leapTo;this.leapTo=null;return this._leap(j)}
    if(this.chapters?.length){const c=this.chapters.shift();this.busy('card');return this.cards(c.slice(),()=>this.showTask(true))}
    const p=this.xp.walker.worldPos;
    if(this.hero?.body)this.bag(/^(chase|bag)$/.test(this.quests.step('ashore')?.id)?'taken':'back');
    this._side();this.props.update();this._inHand();this._stage();this._mikon();this._roam();if((this.facesIn=(this.facesIn??0)-1)<0){this.facesIn=8;this._faces()}this._moves(p);
    for(const q of this.quests.active()){const s=this.quests.step(q);if(s.now&&(s.auto==='water'||s.now==='anywhere'||this.near(s.at,6))&&!(s.do==='talk'&&scenes[s.scene].place&&!this.assembly?.enter))return s.do==='talk'?this._talk(s.scene,()=>this.quests.did('talk',s.scene)):this._do(s);if(s.do==='trail'&&this.trailing?.step!==s)this.trailing=new Trailing(this,s,q.id);if(s.jump&&!this.state.seen.includes('leap:'+q.id+'/'+s.id)&&Math.hypot(s.at[0]-p.x,s.at[1]-p.z)>60){this.state.seen.push('leap:'+q.id+'/'+s.id);return this._leap(s.jump)}
      // Hours that go by without him walking anywhere are told, not shown as a rushing sun.
      const gap=s.meanwhile&&(s.there||!main.has(q.id)||this.near(s.at,30))?(s.hour-this.xp.getHour()+24)%24:0;if((s.there?q===this.quests.tracked&&(gap>1.5&&gap<14||gap>21):gap>1.5&&gap<14)&&!this.state.seen.includes('hours:'+q.id+'/'+s.id)){this.state.seen.push('hours:'+q.id+'/'+s.id);return this._leap({card:s.meanwhile,hour:gap<14?s.hour:null,to:s.there,sound:s.sound})}
      // The gates are shut from dusk to first light. Whoever has to go through them for somebody is told when to come.
      // He decides himself: wait (dawnFor), talk to the guard, or do something else first (src/life/gates/).
      this._shut(q,s,p)}
    {const o=this.hero?.horse;if(o)o.eager=this.quests.step('horse')?.do==='ride';this.quests.tick({x:p.x,z:p.z,hour:this.xp.getHour(),dt:.25,led:s=>s.lead==='goat'?!!this.sideLife?.led(s):!o||this.bodiless>60||o.ridden||this.quests.step('horse')?.id!=='ride'&&(o.state==='led'||!!o.body&&!!o.out&&o.near<9)})}
    if(this.restIn&&this.t>this.restIn){this.restIn=0;this.showTask(true);const r=this.resting;if(r?.says&&this._boy&&this.cast.has('mikon'))this._once('rest-'+this.state.flags.rest,r.says,8)}
    if(this.onward){this.onward=false;if(this.state.flags.rest)return this._onward()}
    if(!this.closing&&this._hail(p))return;
    for(const q of this.quests.active()){const s=this._absent(q);if(s&&this.near(s.at,9))this._once('absent:'+q.id,s.absent,8)}
    if(this.closing&&!this.holds.size){const n=this.closing;this.closing=0;this._close(n)}
    // A quest that waits for a day or for something in his life may have become possible.
    if((this.beginIn=(this.beginIn??0)-1)<0){this.beginIn=12;this.quests.begin()}
    this.life.notice({x:p.x,z:p.z,hour:this.xp.getHour()});
    this._way();this._words(p);
  }
  // A shut gate lies between him and what is wanted next. He is told once a night, when he is near the gate or near the place.
  _shut(q,s,p){
    if(q!==this.quests.tracked)return;const w=this._gate(s.at);if(!w)return;
    const key='shut:'+q.id+'/'+s.id,f=this.state.flags,slot=this.life.s.slot;if(f[key]===slot||f[key]===slot-1&&this.xp.getHour()<6)return;
    if(!(Math.hypot(w.at[0]-p.x,w.at[1]-p.z)<16||Math.hypot(s.at[0]-p.x,s.at[1]-p.z)<30))return;
    // Nobody loses a day because of a gate he could not know about.
    if(f[key]===undefined&&q.days&&this.life.s.since[q.id]!==undefined)this.life.s.since[q.id]++;
    f[key]=slot;this.aside('“Not now. It’s shut. Come at first light.” Or talk to the guard.',6);
  }
  /** The gate he has to go to first, if a shut one lies in the way to this place. */
  _gate(at){return this.life.byId?.get('gates')?.bars?.(at,this.life)??null}
  /** The step he follows, if it lies behind a shut gate. */
  barred(){const q=this.quests.tracked,s=q&&this.quests.step(q);return s?.at&&this._gate(s.at)?s:null}
  /** He waits for the morning, in the words of the step. */
  dawnFor(s){this._leap({card:s.night,hour:6})}
  /** A gate has opened or shut: the way that was told is told again. */
  again(){if(this.sought&&(this.asked||this.trail)&&!this.holds.size){this.searchFor(this.sought)}}
  // An act is over. The evening, or the day, is his: _onward goes on when he has
  // slept, or has asked Myrto.
  _close(n){
    const next=acts.find(a=>a.n===n+1);
    if(rests[n]){this.state.flags.rest=n;this.life.s.slept='';this.restIn=this.t+5;return this.save()}
    if(next)return this._act(next,{start:next.start});
    this.busy('card');
    this.cards([{text:'Not long after, the Athenians regretted it. They voted to prosecute the men who had misled them.'},{text:'The man on the meal tub is not mentioned again.'},{title:'The Meal Tub',small:'Athens, 406 BCE',foot:'What is attested, and what is ours, is in the Journal. The city stays open.'}],()=>{this.quietTill=this.t+20;this.save();this.xp._teach?.('map')});
  }

  _onward({asked=false,slept}={}){
    const n=this.state.flags.rest,next=acts.find(a=>a.n===n+1);if(!next)return;delete this.state.flags.rest;this.restIn=0;
    const day=n>1?lived(this.life,Math.max(actDay[next.n],this.life.s.slot+(asked?1:0))):null;
    this._act(next,{start:next.start,slept,before:[...(asked?[{text:rests[n].ask}]:[]),...(day?[{text:day}]:[])]});
  }
  /** The clock has been set, and no day has gone by. */
  _sameDay(){this.life.s.turn=false;this.life.last=this.life.s.hour=this.xp.getHour()}
  /** The first night in the city: he sleeps where he likes, and the next morning is the next act. */
  _firstNight(w){if(this.state.flags.rest!==1)return false;if(w.obols&&!this.life.purse.pay(w.obols,'A night at the inn'))return false;this._onward({slept:w.text});return true}
  /** The step whose man is not there yet, if there is one. */
  _absent(q){const s=this.quests.step(q);if(!s?.comes)return null;const h=this.xp.getHour();return h>=s.comes[0]&&h<s.comes[1]?null:s}

  // ---- the people of this moment ----
  _wanted(c){
    const s=this.state,q=c.with&&this.quests.byId.get(c.with[0]);
    if(c.only&&!holds(s.flags,c.only))return false;
    if(c.want&&!this.life.meets(c.want))return false;
    if(c.comes&&this.quests.step(c.comes[0])?.id===c.comes[1]&&this._absent(c.comes[0]))return false;
    if(c.after&&this.quests.done(c.after))return true;
    // Whoever works out of doors goes home for the night, unless he is waiting for Lykos.
    if(c.task&&this.dark&&s.step[c.task]===undefined)return false;
    if(c.act)return s.act>=c.act&&(s.act<=(c.until??9)||!!c.task&&s.step[c.task]!==undefined);
    // Who comes `after` something is not here before it.
    if(!q)return !c.after;
    const i=s.step[q.id];if(i===undefined||this.quests.done(q.id))return false;
    const at=id=>q.steps.findIndex(x=>x.id===id);return i>=at(c.with[1])&&i<=at(c.with[2]);
  }
  // The faces of this scene and the next are made before anybody needs them.
  _faces(){
    const ids=new Set(this._boy?['mikon']:[]);
    for(const q of this.quests.active()){const i=this.state.step[q.id];for(const s of q.steps.slice(i,i+3))for(const n of scenes[s.scene]?.who??[])ids.add(n)}
    this.readied??=new Set();const more=[...ids].filter(n=>n!=='lykos'&&!this.readied.has(n));
    if(more.length&&this.cast.life){for(const n of more)this.readied.add(n);this.cast.prepare?.(more)}
  }
  // A scene that is under way comes before his ordinary place, and the scene of the errand he follows before any other.
  _entry(id){
    let e=null,most=-1;const now=this.quests.tracked?.id;
    for(const c of roster){if(c.id!==id||!this._wanted(c))continue;const n=!c.with||this.state.step[c.with[0]]===undefined?0:c.with[0]===now?2:1;if(n>=most){most=n;e=c}}
    return e;
  }
  _people(){
    // The rope in the old temple is down for him who fills the lamp, and never goes up behind his back.
    templeRope.set(this.quests.done('cella-lamp')||this.state.step['cella-lamp']!==undefined||templeRope.open&&this.near(cella.lamp,7.5));
    // On the day it was filled the lamp burns higher.
    const f=this.state.flags,today=this.state.life?.slot??0;if(this.quests.step('cella-lamp')?.id==='end')f['cella:filled']??=today;templeLamp.set(f['cella:filled']===today);
    this.at??=new Map();this.moving=[];
    const now=stepAside(new Map([...new Set(roster.map(c=>c.id))].map(id=>[id,this._entry(id)])),c=>c.task&&this.state.step[c.task]!==undefined);
    for(const [id,c] of now){
      if(this.talk?.open&&this.talk.people?.includes(id))continue;
      const here=this.cast.has(id);
      if(c?.roams){this.at.delete(id);continue}
      if(c&&!here)this._put(c);
      else if(!c&&here&&this.at.has(id))this.moving.push([id,null]);
      else if(c&&this.at.get(id)!==c){
        // Who has walked here with him is there already: she stays where she stands.
        const f=this.cast.people?.get(id)?.follow&&this.cast.head(id);
        if(f&&Math.hypot(f.x-c.at[0],f.z-c.at[1])<9){this.at.set(id,c);this.cast.stay(id)}else this.moving.push([id,c]);
      }
    }
  }
  _put(c){this.at.set(c.id,c);this.cast.remove(c.id);this.cast.place(c.id,{x:c.at[0],z:c.at[1],y:c.y??null,yaw:c.yaw,clip:c.clip,who:names[c.id].who,things:c.things??[]})}
  // Still standing where the last step left him, not yet where this one finds him.
  _between(id){return !!this.moving?.some(m=>m[0]===id)}
  // Nobody appears or vanishes while he is looking.
  _moves(p){
    if(!this.moving?.length)return;const d=this.xp.walker.lookDir,l=Math.hypot(d.x,d.z)||1;
    const seen=(x,z,far)=>{const dx=x-p.x,dz=z-p.z,r=Math.hypot(dx,dz)||1;return r<far&&(dx*d.x+dz*d.z)/l/r>.35};
    // After a jump across the map the picture is still dark: then anybody may move.
    const dark=!this.xp.veil.hidden&&!this.xp.veil.classList.contains('lift');this.waited=this.waited??new Map();
    this.moving=this.moving.filter(([id,c])=>{
      const h=this.cast.head(id),w=this.waited.get(c)??this.t;if(c)this.waited.set(c,w);
      if(!dark&&!(c&&this.t-w>4&&!seen(h.x,h.z,38))&&(seen(h.x,h.z,38)||c&&seen(...c.at,24)))return true;
      this.waited.delete(c);if(c)this._put(c);else{this.cast.remove(id);this.at.delete(id)}return false;
    });
  }
  restore(id){
    if(id==='mikon'){this.cast.clip(id,'idle');return}
    const c=this.at?.get(id);if(!c||!this.cast.has(id))return;
    this.cast.clip(id,c.clip);const s=this.cast.people?.get(id);if(s)s.turnTo=c.yaw;
  }

  // ---- the boy ----
  get _boy(){const q=this.quests,i=this.state.step.ashore;return q.done('ashore')||i>=q.byId.get('ashore').steps.findIndex(s=>s.id==='women')}
  // Inside the Assembly there is no boy to ask.
  get _inside(){return this.quests.byId.get('hill')&&!this.quests.done('hill')&&['seat','herald','stand','speech','stranger','trial'].includes(this.quests.step('hill')?.id)}
  _mikon(){
    // After a reload, pick the scene up where it was.
    const step=!this.quests.done('ashore')&&this.quests.step('ashore')?.id;
    if(step==='chase'&&!this.chase)return this.startChase();
    if(step==='bag'&&!this.cast.has('mikon'))this.cast.place('mikon',{x:spots.caught[0],z:spots.caught[1],yaw:-1.6,clip:'standBag',who:names.mikon.who,things:['bag'],ghost:true});
    if(!this._boy||this.chase)return;
    // A step may want him alone (`alone`): then the boy is at home, and comes back afterwards.
    if(this.quests.active().some(q=>this.quests.step(q)?.alone)){if(this.cast.has('mikon'))this.cast.remove('mikon');return}
    if(!this.cast.has('mikon')){const w=this.xp.walker,p=w.worldPos,y=w.yaw;this.cast.place('mikon',{x:p.x+Math.sin(y)*2.2+Math.cos(y),z:p.z+Math.cos(y)*2.2-Math.sin(y),yaw:y+Math.PI,clip:'idle',who:names.mikon.who,ghost:true})}
    // Boys do not sit in the Assembly. He waits outside with the woman.
    if(this._inside){
      if(!this.boyWaits){this.boyWaits=true;this._once('waits',asides.waits,7);this.cast.stay?.('mikon');const [x,z]=spots.zeaHill;this.cast.place('mikon',{x:x+1.1,z:z+.9,yaw:-1.9,clip:'idle',who:names.mikon.who,ghost:true})}
      return;
    }
    this.boyWaits=false;
    // No boy runs beside a gallop. He stays where he is until Lykos is down again.
    {const o=this.hero?.horse;if(o?.ridden){const h=this.cast.head('mikon'),p=this.xp.walker.worldPos;if(o.speed>3.4||Math.hypot(h.x-p.x,h.z-p.z)>12)return this.cast.stay?.('mikon')}}
    this.cast.follow?.('mikon',2.5);
  }
  // The side tasks are asked for by people who are always there; what goes with
  // him on the way (a goat, a full jar) is only loaded when it is wanted.
  _side(){
    const h=this.xp.getHour(),dark=h<5.4||h>20.4;if(dark!==this.dark||(h|0)!==this.hourOf){this.dark=dark;this.hourOf=h|0;this.dirty=true}
    const on=side.quests.some(q=>this.state.step[q.id]!==undefined);
    if(on&&!this.sideLife&&!this.sideWait){this.sideWait=true;import('./story-work.js').then(m=>{if(this.on)this.sideLife=new m.SideLife(this)}).catch(e=>console.warn('[story] side',e)).finally(()=>this.sideWait=false)}
  }
  _asks(see){
    if(this.state.act<2||this.state.items.includes('hydria'))return;
    // Whom an errand sends him to speaks of the errand first. After a “not now” nobody asks again on the same day.
    const busy=new Set(this.quests.active().map(q=>this.quests.step(q)).filter(t=>t?.do==='talk').flatMap(t=>scenes[t.scene]?.who??[])),today=this.state.life?.slot??0;
    for(const a of all.asks){if(busy.has(a.who)||this.state.flags[a.flag]==='no'&&this.state.flags['asked:'+a.side]===today||a.near&&!this.near(a.near,a.near[2]))continue;if(this.quests.done(a.side)||this.state.step[a.side]!==undefined||!this.quests.open(this.quests.byId.get(a.side))||a.want&&!this.life.meets(a.want)||!this.cast.has(a.who)||this._between(a.who))continue;const p=this.cast.head(a.who);if(!this.near([p.x,p.z],3.6)||!this._open(a.who,a.scene))continue;
      see([p.x,p.z],3.4,()=>({id:'talk:'+a.scene,text:'Talk',name:'to '+this._called(a.who),act:()=>this._talk(a.scene,()=>{const f=this.state.flags;if(f[a.flag]&&f[a.flag]!=='no'){this.quests.start(a.side);this.quests.track(a.side)}else f['asked:'+a.side]=this.state.life?.slot??0})}))}
  }
  // Myrto goes with him behind the bier, and Glyke behind her jar.
  _roam(){for(const id of ['myrto','glyke'])this._roams(id)}
  _roams(id){
    const c=this._entry(id);if(!c?.roams)return;
    if(!this.cast.has(id)){const p=this.xp.walker.worldPos,y=this.xp.walker.yaw;this.cast.place(id,{x:p.x-Math.cos(y)*1.5,z:p.z+Math.sin(y)*1.5,yaw:y+Math.PI,clip:'idle',who:names[id].who,ghost:true})}
    this.cast.follow?.(id,2.9);
  }
  // One bag. down: at his feet. taken: the boy has it. back: on his shoulder.
  bag(where){
    const h=this.hero,body=h?.body;if(this.bagAt===where)return;this.bagAt=where;body?.wear?.(where==='back');
    this.bagDown?.removeFromParent();this.bagDown=null;
    if(where==='down'&&body?.parts?.bag){
      const p=this.xp.walker,a=h.heading??p.yaw+Math.PI,s=Math.sin(a),c=Math.cos(a),x=p.worldPos.x+c*.50+s*.16,z=p.worldPos.z-s*.50+c*.16,m=this.bagDown=body.parts.bag.clone();
      m.visible=true;m.position.set(x,this.cast.ground(x,z)+.175,z);m.rotation.set(-.42,a+.5,.10,'YXZ');m.scale.setScalar(body.height??1);this.xp.engine.addWorld(m);
    }
    if(where==='back'&&this.cast.people?.get('mikon')?.things?.includes('bag')){const s=this.cast.people.get('mikon'),q=this.cast.head('mikon');this.cast.remove('mikon');this.cast.place('mikon',{x:q.x??s.x,z:q.z??s.z,yaw:q.yaw??s.yaw,clip:'idle',who:names.mikon.who,ghost:true});if(this.talk.open)this.cast.look('mikon','lykos')}
  }
  startChase(){
    this.bag('taken');
    this.cast.remove('mikon');this.cast.place('mikon',{x:-6647.4,z:3849.3,yaw:.4,clip:'standBag',who:names.mikon.who,things:['bag'],ghost:true});
    this.busy('film');this.watch={t:0,length:this.xp.settings.motion==='off'?1.2:3.4,eye:null};this.talk.light(true);
    this.chase={points:[...CHASE,spots.caught],t:0};this.aside(asides.chase,4);
  }
  // A moment to see him: low, near, and the bag on his back.
  _watch(dt){
    const f=this.watch,m=this.cast.head('mikon'),xp=this.xp;f.t+=dt;if(m.x==null)return;
    // The lens runs ahead of him, on the side of the sea.
    const a=m.yaw-.55,want=[m.x+Math.sin(a)*2.5,m.z+Math.cos(a)*2.5],k=f.eye?1-Math.exp(-5*dt):1;f.eye??=want.slice();f.eye=f.eye.map((v,i)=>v+(want[i]-v)*k);
    const y=Math.max(xp.walker._groundYAt(...f.eye)+.75,m.y-.12),u=xp.engine.post?.uniforms,far=Math.hypot(m.x-f.eye[0],m.z-f.eye[1]);this.talk._lamp(dt);
    xp._place([f.eye[0],y,f.eye[1]],[m.x,m.y-.22,m.z],40);
    if(u?.focusBlend){u.focusDistance.value=Math.max(.5,far);u.focusBlend.value=1;if(u.inspectionLens)u.inspectionLens.value=.04}
    if(f.t>f.length){
      this.watch=null;this.talk.light(false);const w=xp.walker;w.yaw=Math.atan2(w.worldPos.x-m.x,w.worldPos.z-m.z);if(u?.focusBlend){u.focusBlend.value=0;if(u.inspectionLens)u.inspectionLens.value=0}
      const c=xp.engine.camera;c.fov=xp.walker._currentFov=xp.walker.baseFov;c.updateProjectionMatrix();this.free('film');
    }
  }
  _chase(dt){
    const c=this.chase,p=this.xp.walker.worldPos,m=this.cast.head('mikon');if(m.x==null)return;
    c.t+=dt;const d=Math.hypot(m.x-p.x,m.z-p.z);
    if(!c.points.length&&!c.end){c.end=true;this.cast.look('mikon','player');this.aside(asides.stopped,4)}
    // One run from end to end. He is quick while somebody is at his heels, slows
    // to look back when he has got too far ahead, and is tired at the end.
    if(!c.sent&&c.points.length){c.sent=true;this.cast.walk('mikon',c.points,{pace:3.7,then:()=>{c.points=[]}})}
    const run=this.cast.people?.get('mikon')?.path,left=run?.points.length??0,spent=left<=4;
    if(run&&!this.watch){
      const want=spent?(d<10?3.1:1.5):d<2.6?7:d<5?4.6:d<11?3.6:d<16?2.3:1;c.pace=(c.pace??3.7)+(want-(c.pace??3.7))*(1-Math.exp(-3.5*dt));run.pace=c.pace;
      const back=d>11;if(back!==c.back){c.back=back;this.cast.look('mikon',back?'player':null)}
    }
    if(this.holds.size||c.t<1.2)return;
    if(d<(c.end?2.6:spent?1.5:0)){this.cast.stay('mikon');const s=this.cast.people?.get('mikon');if(s){s.path=null;if(s.p){s.x=s.p.x;s.z=s.p.z}}const at=this.cast.head('mikon');this.cast.remove('mikon');this.cast.place('mikon',{x:at.x,z:at.z,yaw:at.yaw,clip:'standBag',who:names.mikon.who,things:['bag'],ghost:true});this.chase=null;this.quests.did('catch','mikon');this._talk('mikon-bag',()=>this.quests.did('talk','mikon-bag'))}
  }
  // Some people do not wait to be spoken to.
  _hail(p){
    // An errand that has its own hour finds it as he comes near.
    for(const q of this.quests.active()){const s=this.quests.step(q);if(s.hour!=null&&s.do==='talk'&&s.at&&!s.comes&&this.hourFor!==s&&(!s.there||q===this.quests.tracked)&&Math.hypot(s.at[0]-p.x,s.at[1]-p.z)<90){this.hourFor=s;this._toward(s.hour,q,s.late)}}
    if(this.t-(this.freed??-9)<1.1)return false;
    for(const q of this.quests.active()){
      const s=this.quests.step(q);if(s.do!=='talk'||!s.hail)continue;
      if(s.hour!=null&&this.xp.hourGoal!=null)continue;
      const who=scenes[s.scene].who[0];if(!this.cast.has(who)||this.moving?.some(m=>m[0]===who))continue;
      const at=Array.isArray(s.near)?s.near:(o=>[o.x,o.z])(this.cast.head(who));
      if(Math.hypot(at[0]-p.x,at[1]-p.z)<s.hail){
        // A call goes over a wall, a conversation does not.
        if(!Array.isArray(s.near)&&!this._open(who,s.scene)){if(this.called!==s){this.called=s;this.cast.look(who,'player');this.aside(asides.round,4)}continue}
        this._talk(s.scene,()=>this.quests.did('talk',s.scene));return true}
    }
    return false;
  }

  /** Can he talk with somebody from where he stands? A free line from face to face and at the height of the belt
   *  (over a counter, not over a wall), and a free way to within reach. Asked four times a second at most. */
  _open(who,scene){
    if(scene&&(scenes[scene]?.place||scenes[scene]?.altar))return true;
    const k=this.opens??=new Map(),old=k.get(who);if(old&&this.t-old.t<.25)return old.is;
    const a=this.cast.head(who),w=this.xp.walker,p=w.worldPos,is=a.x==null||!!this.cast.people?.get(who)?.follow||free({collision:this.xp.collision,ground:(x,z)=>w._groundYAt(x,z),clear:(a,b)=>this.xp.wayfinder?.clear?.(a,b)??true},[p.x,w._feetY??p.y-1.62,p.z],[a.x,a.z]);
    k.set(who,{t:this.t,is});return is;
  }

  // ---- what can be done here ----
  // see(at,reach,make,bias) is asked by the one chooser of the page (src/life/hud/choose.js).
  /** Who opens this talk just now: of all who belong to the scene and stand where it is played, the nearest.
   *  free: only somebody he can really speak to from here. Null while the first of them is still on the way. */
  _opener(s,free=false){
    const who=scenes[s.scene]?.who;if(!who||!this.cast.has(who[0])||this._between(who[0]))return null;
    const p=this.xp.walker.worldPos,a=this.cast.head(who[0]);let best=null,near=free?REACH:1e9;
    for(const n of who){
      if(n==='lykos'||!this.cast.has(n)||this._between(n))continue;const h=this.cast.head(n);
      // The boy goes everywhere with him: he counts only where the scene is.
      if(n!==who[0]&&Math.hypot(h.x-a.x,h.z-a.z)>SCENE)continue;
      const d=Math.hypot(h.x-p.x,h.z-p.z);if(d<near&&(!free||this._open(n,s.scene))){near=d;best=n}
    }
    return best;
  }
  /** Between two acts nothing is asked of him. What he can do then, and where: the porch, or Myrto if she is about. */
  get resting(){
    const n=this.state.flags.rest,r=!this.restIn&&!this.quests.tracked?rests[n]:null;if(!r)return null;
    const m=r.ask&&this.cast.has('myrto')?this.cast.head('myrto'):null;return {...r,at:n===1?spots.porch:m?[m.x,m.z]:null};
  }
  /** The first thing he has to do now, with its place and its person (story-marks.js), or null. */
  get mark(){const m=current(this)[0];return m?.now?m:null}
  /** All that is open, the first thing first. */
  marks(){return current(this)}
  /** Where the person or thing of the errand he follows is, or null. */
  errandAt(){
    const q=this.quests.tracked,s=q&&this.quests.step(q);if(!s)return null;
    if(s.do==='talk'){const who=this._opener(s);if(who){const p=this.cast.head(who);return [p.x,p.z]}}
    return Array.isArray(s.at)?s.at:null;
  }
  offers(raw){
    // From the saddle nobody is spoken to: Space gets him down first.
    if(!this.on||this.holds.size||this.hero?.horse?.ridden||this.t-(this.freed??-1)<.4)return;
    const evenings=this.quests.active().map(q=>this.quests.step(q)).filter(s=>s.evening),since=this.t-(this.handsAt??-99);
    const give=(at,reach,make,bias,round)=>raw(at,reach,()=>allowed(make(),at,evenings,since),bias,round);
    const see=(at,reach,make,bias=.35,round)=>give(at,reach,make,bias,round);
    for(const q of this.quests.active()){
      const s=this.quests.step(q);
      if(s.do==='talk'){const who=Array.isArray(s.near)?this.near(s.near,8)?this._opener(s):null:this._opener(s,true);
        if(who){const p=this.cast.head(who);see([p.x,p.z],REACH,()=>({id:'talk:'+s.scene,text:'Talk',name:'to '+this._called(who),errand:q===this.quests.tracked,skips:tooLight(s,this.xp.getHour()),act:()=>this._byNight(s,()=>this._talk(s.scene,()=>this.quests.did('talk',s.scene)))}),.35,q===this.quests.tracked?OURS:undefined)}}
      else if(s.among)s.among.forEach((at,i)=>!this.heard?.has(i)&&see(at,2.8,()=>({id:s.thing+i,text:s.prompt,name:'',act:()=>this._listen(s,i)})));
      else if(s.do==='find'||s.do==='carry')see(s.at,s.thing==='herm'?3.4:2.9,()=>({id:s.thing,text:s.prompt,name:'',act:()=>this._do(s)}));
      else if(s.do==='work')see(s.at,s.reach??3,()=>({id:'work:'+s.work,text:s.prompt,name:'',act:()=>this.life.work(s.work,{...s.with,step:s,quest:q},score=>{if(score===null)return;if(!this.quests.did('work',s.work,score))this.aside(s.again??'Not good enough. Once more.',4)})}));
      // bare: the same for a man without a cloak (life/wear).
      else if(s.do==='choose')for(const o of s.options)see(o.at,3.1,()=>({id:s.key+':'+o.value,text:o.bare&&!this.life.wear?.on.mantle?o.bare:o.prompt,name:'',act:()=>{this.sound('choose');this.quests.did('choose',s.key,o.value)}}));
      else if(s.do==='wait'&&s.pass)see(s.at,3.4,()=>({id:'wait',text:s.prompt,name:'',skips:true,act:()=>this._sit(s)}));
    }
    for(const q of this.quests.active()){const s=this._absent(q),h=this.xp.getHour();if(s&&h>4.5&&h<s.comes[0])see(s.at,6,()=>({id:'wait:'+q.id,text:s.prompt,name:'',skips:true,act:()=>this._leap({card:s.waits,hour:s.hour})}))}
    const rest=rests[this.state.flags.rest];
    if(rest?.ask&&this.cast.has('myrto')&&!this._between('myrto')){const m=this.cast.head('myrto');give([m.x,m.z],3.4,()=>({id:'rest:ask',text:'Ask whether anything is new',name:'',act:()=>this._onward({asked:true})}),.2)}
    if(this.state.flags.rest===1&&this.xp.getHour()>=16)see(spots.porch,6,()=>({id:'rest:porch',text:'Sleep in the porch',name:'',skips:true,act:()=>this._onward()}));
    this._asks((a,r,m)=>give(a,r,m,.2));
    // Nobody asked him to do this.
    if(this.quests.step('hill')?.id==='down'&&!this.state.flags.vow)see(spots.altar,3.3,()=>({id:'vow',text:'Pour from the jug',name:'',act:()=>this._talk('vow',()=>{this.state.flags.vow=true;this.save()})}));
    for(const o of afterwards){
      if(o.during&&!(this.state.step[o.during]>=0))continue;
      if(o.want&&!this.life.meets(o.want))continue;
      const n=this.state.done.filter(id=>this.quests.byId.get(id).act===o.act).length;
      if(this.state.act<o.act||(typeof o.after==='number'?n<o.after:!this.quests.done(o.after))||this.state.seen.includes(o.scene)||!this.cast.has(o.who))continue;
      const p=this.cast.head(o.who);if(!this.near([p.x,p.z],3.4)||!this._open(o.who,o.scene))continue;give([p.x,p.z],3.2,()=>({id:'talk:'+o.scene,text:'Talk',name:'to '+this._called(o.who),act:()=>this._talk(o.scene,()=>this.state.seen.push(o.scene))}),.15);
    }
    // What his own life offers comes after what somebody is waiting for.
    this.life.offers((a,r,m,b=0)=>give(a,r,m,.05+b));
  }
  // Names are for people he has met.
  /** Whom a step of a story leads him to: {name, look}, or nothing. */
  facing(s){const w=scenes[s?.scene]?.who?.find(n=>n!=='lykos'&&names[n]);return w?{name:this._called(w),look:names[w].who}:null}
  _called(id){return this.state.met.includes(id)?names[id].name.replace(/,.*/,'').replace(/^(A|His|Somebody|The|Clerk|Carter|Guard|Doorkeeper)\b/,m=>m==='A'?'a':'the '+m.toLowerCase()):
    {'zea-woman':'the woman',clerk:'the clerk',mikon:'the boy',carter:'the carter',guard:'the guard',myrto:'the woman at the door',doorkeeper:'the doorkeeper',pamphilos:'the old man',philinna:'the ribbon-seller',simias:'the man counting',kerdon:'the mason',baker:'the woman with the loaves',bencher:'the man with the stick',shipwatch:'the man by the rope',runner:'the boy under the trees','cloak-1':'the man in the good cloak',friend:'the tired man',eukles:'the pilot',samian:'the Samian',manes:'the oarsman',nikarete:'the woman with the jar','black-1':'the woman in black',hired:'the man at the end',server:'the man at the door',sokrates:'the old man',neighbour:'the man who made room','cloak-2':'his friend',sneerer:'the loud man',stick:'the man with the stick',herald:'the herald',stranger:'the stranger',passer:'the woman on her way home',euryptolemos:'the man on the platform',menekles:'the other speaker',diomedon:'the general'}[id]??names[id]?.called??'them'}
  // Whoever is to speak is there. Talking to nobody would put him, and the camera, nowhere.
  _present(sc){
    const p=this.xp.walker.worldPos,y=this.xp.walker.yaw,first=sc.partner!==undefined?sc.partner:sc.who.find(n=>n!=='lykos');
    for(const n of sc.who){if(n==='lykos'||this.cast.has(n))continue;const e=this._entry(n);
      if(e&&!e.roams)this._put(e);else if(n===first&&!sc.place&&!sc.altar&&sc.who[0]!=='lykos')this.cast.place(n,{x:p.x-Math.sin(y)*1.4,z:p.z-Math.cos(y)*1.4,yaw:y,clip:'idle',who:names[n].who,ghost:true})}
  }
  _talk(scene,done){this.himself.call(()=>this._plays(scene,done))}
  /** Something of the life in the city that is played like a scene of the story: people round a fire (src/life/gates/). */
  fireside(scene,done){this.himself.call(()=>this.talk.play('fireside',scene,done))}
  _plays(scene,done){if(scene==='b3-father')this.life.wear?.ownMantle?.();this._present(scenes[scene]);this.talk.play(scene,scenes[scene],()=>{done?.();if(scene==='one-name')this.props.carve();if(scene==='zea-clerk'&&this.quests.step('ashore')?.id==='chase')this.startChase()})}
  // A night is a night: whoever comes back to it by day finds it dark, and is told so.
  _byNight(s,go){
    // Two who sit down on the ground do it in the dark between, whatever the hour.
    const late=!tooLight(s,this.xp.getHour());if(late&&!(s.dark&&spots.benches[scenes[s.scene]?.bench]?.partner))return go();
    this.busy('card');if(!late)this.xp.hourGoal=null;this.cards([{text:s.dark}],go);if(!late)this.xp.setTime(s.hour);
  }
  /** E was pressed and there was nothing: while the hands are still settling, they go on settling. */
  pressed(){if(this.t-(this.handsAt??-99)<SETTLE)this.handsAt=this.t}
  _do(s){
    const done=()=>this.quests.did(s.do,s.thing);
    if(s.work)return this._hands(s.work,done);
    if(s.auto==='ride')return this._ride(done);
    if(s.auto==='sort')return this._sort(done);
    if(s.auto==='read')return this.read({title:slab.title,lines:[...slab.lines,...(this.state.flags.simias==='name'?[slab.one]:[])],note:slab.note},done);
    if(s.thing==='ledge'){done();this.props.up.get('slab')&&(this.props.up.get('slab').bone.visible=true);return this.sound('note')}
    if(s.thing==='knock'){const rap=()=>soundOf(this.xp.audio,'knock');if(this.hero?.hands?.('knock',[],{taken:rap,again:true}))this.freed=this.t+2.2;else{rap();this.freed=this.t+1.2}done();const e=this._entry('myrto');if(e)this._put(e);return}
    if(s.auto==='water')return this._water(done);
    if(s.auto==='fire'||s.auto==='flute')return this._hands(s.auto,done);
    if(s.scene==='ribbon-tied')return this._hands('bow',()=>{this.props.tie();this._talk(s.scene,done)});
    if(s.thing==='korax')return this._talk(s.scene,()=>this._halter(done));
    if(s.scene)return this._talk(s.scene,done);
    this.hero?.play?.('take');this.sound('choose');done();
    this._inHand();
    if(s.thing==='stack')soundOf(this.xp.audio,'vent');if(s.thing==='woodpile')soundOf(this.xp.audio,'wood');
  }
  // What he carries in his hand is what is in his keeping, after a reload too. While he tries on clothes it lies on the counter.
  _inHand(){
    const o=this.hero;if(!o?.hold||!o.body)return;const i=this.state.items;if(this.laid&&!i.includes(this.laid))this.laid=null;const clay=this.quests.step('cloaks')?.id==='two'&&this.near(spots.cloaks,60),want=o.horse?.ridden||o.dresses?null:['hydria','wood','pot'].find(n=>i.includes(n)&&this.laid!==n)??(i.includes('b2coal')&&this.laid!=='b2coal'?'coals':clay?'lump':i.includes('c-oil')||this.quests.step('cella-lamp')?.id==='end'?'oil':null);
    if((o.held?.id??null)!==want&&this.asking!==want){this.asking=want;Promise.resolve(o.hold(want)).finally(()=>this.asking=undefined)}
  }
  _listen(s,i){
    soundOf(this.xp.audio,'hinge'+(i===1?1:i?2:0));const o=hinges[[0,1,2][i]];this.aside(o.text,5);(this.heard??=new Set()).add(i);
    if(!o.right&&this.heard.size===hinges.filter(h=>!h.right).length)this.hint=5.2;
    if(o.right){this.hint=0;this.freed=this.t+.9;this.quests.did('find',s.thing);const e=this._entry('myrto');if(e)this._put(e)}
  }
  // Until there is a horse to ride (hero.mount), the ride is told, not shown.
  _halter(done){
    this.state.flags.mounted=!!this.hero?.mount?.('korax');done();
    if(this.state.flags.mounted)return;
    this.busy('card');this.xp.hourGoal=null;
    this.cards([{text:'Down the hill to the west, and out at the Piraeus Gate. A walk. Then not a walk.'},{text:'He came off twice. The second time, Korax waited for him.'}],()=>{this.xp.setTime(17.2);const w=this.xp.walker;this.xp.travel([-766,-519,Math.atan2(-766-spots.chairs[0],-519-spots.chairs[1]),0]);this.showTask(true)});
  }
  _hands(kind,done){
    this.busy('hands');if(/^[A-Z]/.test(kind))return this.himself.call(()=>this._works(kind,done));this._works(kind,done);
  }
  _works(kind,done){
    import(/^[A-Z]/.test(kind)?'./story-work.js':'./story-hands.js').then(m=>{this.hands=new m[kind==='fire'?'Fire':kind==='flute'?'Flutes':kind==='bow'?'Bow':kind](this,()=>{this.hands=null;this.free('hands');done()})})
      .catch(e=>{console.warn('[story] '+kind,e);this.free('hands');done()});
  }

  // Two rows of sherds.
  _sort(done){
    this.busy('sort');
    import('./story-sherds.js').then(m=>{this.sherds=new m.Sherds(this,()=>{this.sherds=null;this.free('sort');done()})}).catch(e=>{console.warn('[story] sherds',e);this.free('sort');done()});
  }
  // The night on the plank.
  _water(done){
    this.busy('water');const w=this.xp.walker,back=[w.worldPos.x,w.worldPos.z,w.yaw,0];
    const end=()=>{this.night=null;this.free('water');done();this.xp.setTime(6.6);this.xp.travel(back)};
    import('./story-water.js').then(m=>{this.night=new m.Night(this,end)}).catch(e=>{console.warn('[story] water',e);end()});
  }

  // ---- reading something cut in stone ----
  read(page,done){
    this.busy('read');this.readDone=done;this.asideEl.hidden=true;document.body.classList.remove('narrating');
    this.reader.replaceChildren(h('div.stone',null,h('h2',null,page.title),...page.lines.map(t=>h('p',null,t))),h('p.reader-note',null,page.note),
      h('button',{onclick:()=>this._readOn()},!this.xp.touch.on&&h('kbd',null,this.xp.walker.activeInputDevice==='gamepad'?'A':'E'),'Go on'));
    this.reader.hidden=false;this.reader.querySelector('button').focus({preventScroll:true});this.readAt=this.t;
  }
  _readOn(){if(this.t-this.readAt<.3)return;this.reader.hidden=true;this.free('read');const f=this.readDone;this.readDone=null;f?.()}

  // ---- the cart, and the kiln fire ----
  _ride(done){
    this.busy('ride');
    import('./story-ride.js').then(({Ride})=>{this.ride=new Ride(this,()=>{this.ride=null;this.free('ride');done();this.xp.travel(this.arrive);this.showTask(true)})})
      .catch(e=>{console.warn('[story] the ride could not start',e);this.free('ride');done();this.xp.travel(this.arrive)});
  }
  // He sits down on the ground and the hours pass. The lens stands off to one
  // side, where there is room for it.
  _sit(s){this.busy('vigil');this.himself.call(()=>this._sits(s))}
  _sits(s){
    const w=this.xp.walker,p=w.worldPos,y=w._feetY;
    const back=Math.atan2(p.x-s.at[0],p.z-s.at[1]),me=[p.x,p.z];let eye=null;
    const room=(x,z)=>Math.abs(w._groundYAt(x,z)-y)<.9&&!w.collisionWorld?.resolveCapsule(x,z,w._groundYAt(x,z),.45,1.5,null).hitCount&&this.xp.wayfinder.clear(me,[x,z]);
    for(const r of [3.7,3.1,2.5,2.0]){for(const a of [.75,-.75,.35,-.35,1.2,-1.2,0,1.8,-1.8,2.5,-2.5]){const x=p.x+Math.sin(back+a)*r,z=p.z+Math.cos(back+a)*r;if(room(x,z)){eye=[x,w._groundYAt(x,z)+1.05,z];break}}if(eye)break}
    if(eye){if(this.hero){this.hero.away=!this.hero.plays?.(this.cast);const film={eye:{x:eye[0],y:eye[1],z:eye[2]},fov:46};this.hero.film=()=>film}this.cast.place('lykos',{x:p.x,z:p.z,y,yaw:back,clip:'ground',who:names.lykos.who,ghost:true});this.cast.clearView({x:eye[0],y:eye[1],z:eye[2]},{x:p.x,y:y+.7,z:p.z},['lykos']);this.clearNear({x:eye[0],z:eye[2]},{x:p.x,z:p.z},['lykos','mikon'])}
    // The boy sits down too, and before morning he lies down.
    const boy=this._boy&&this.cast.has('mikon')&&eye;
    // Beside him as the lens sees it: not hidden behind him, not under the lens.
    const apart=([,x,z])=>{const dx=p.x-eye[0],dz=p.z-eye[2],l=Math.hypot(dx,dz)||1,deep=((x-p.x)*dx+(z-p.z)*dz)/l;return Math.abs((x-p.x)*dz-(z-p.z)*dx)/l-(deep<-.35?1:0)};
    if(boy){this.cast.stay?.('mikon');for(const [a,x,z] of [1.5,-1.5,2.1,-2.1,2.8].map(a=>[a,p.x+Math.sin(back+a)*1.15,p.z+Math.cos(back+a)*1.15]).sort((m,n)=>apart(n)-apart(m))){if(room(x,z)){this.cast.place('mikon',{x,z,yaw:back-Math.sign(a)*.35,clip:'ground',who:names.mikon.who,ghost:true});this.cast.look('mikon',null);break}}}
    this.vigil={boy,t:0,from:this.xp.getHour(),to:s.hour,at:s.at,one:s.one,eye:eye??[p.x,p.y-.45,p.z],me:eye?[p.x,y+.72,p.z]:null};
  }
  _vigil(dt){
    const v=this.vigil,n=this.xp.settings.motion==='off'?3:13;v.t+=dt;const u=Math.min(1,v.t/n),k=u*u*(3-2*u);
    const c=this.xp.walker._groundYAt(...v.at)+1;
    this.xp.setTime((v.from+((v.to-v.from+24)%24)*k)%24);
    if(v.one)this._sameDay();
    if(v.boy&&u>.42)this.cast.clip('mikon','sleep');
    // From the man slowly up to the sky behind him.
    this.xp._place(v.eye,v.me?[v.me[0],v.me[1]+(v.boy?.3:.55)*k,v.me[2]]:[v.at[0],c+.5*k,v.at[1]],v.me?46:50-6*k);
    if(u>=1){this.vigil=null;if(v.me){this.cast.showAll();this.hero?.plays?.(null);this.cast.remove('lykos');if(this.hero){this.hero.away=false;this.hero.film=null}}if(v.boy)this.cast.clip('mikon','idle');this.xp.engine.camera.fov=this.xp.walker.baseFov;this.xp.engine.camera.updateProjectionMatrix();this.free('vigil')}
  }
  // Whoever of the town stands between the lens and them, or looms at its side.
  clearNear(eye,focus,keep){
    const c=this.cast,dx=focus.x-eye.x,dz=focus.z-eye.z,far=Math.hypot(dx,dz)||1,mine=new Set(keep.map(n=>c.people.get(n)?.p));
    for(const p of c.life?.people??[]){
      if(mine.has(p)||!p.shown)continue;const x=p.x-eye.x,z=p.z-eye.z,r=Math.hypot(x,z);
      if(r<1.4||r<far+.9&&(x*dx+z*dz)/(r*far||1)>.6){p.shown=false;(c.hidden??=[]).push(p)}
    }
  }
  // Let the long road pass.
  skipRoad(){
    const q=this.quests.tracked,s=q&&this.quests.step(q);if(!s?.skip)return;
    this.xp.closeMenu();this.xp.setTime(17.9);this.xp.travel(this.arrive);
  }

  // ---- the task, and the way ----
  showTask(again=false){
    const q=this.quests.tracked,s=q&&this.quests.step(q);
    if(!s){const r=this.restIn?null:rests[this.state.flags.rest];if(r)emit('thread',{id:'rest/'+this.state.flags.rest,title:r.title,task:r.task+'.'});return}
    if(!again&&this.shownTask===q.id+s.id)return;this.shownTask=q.id+s.id;
    // One line that comes and goes (src/life/hud). Looking about shows it again.
    emit('thread',{id:q.id+'/'+s.id,title:q.title,task:s.task});
  }
  aside(text,sec=5){this.xp.map.hearOf?.(text);{const a=this.xp.arrival;if(a&&!a.hidden)a.classList.add('out')}this.asideEl.textContent=text;this.asideEl.hidden=false;this.asideEl.classList.remove('out');this.asideFor=sec;document.body.classList.add('narrating')}
  _once(id,text,sec){if(!this.xp.arrival.hidden||screen.lull)return;if(this.state.seen.includes('aside:'+id))return;this.state.seen.push('aside:'+id);this.aside(text,sec)}
  _words({x,z}){
    const near=(a,r)=>Math.hypot(a[0]-x,a[1]-z)<r,road=this.quests.step('ashore')?.id==='road';
    if(road&&x>-6400&&near([-5100,1930],60))this._once('wall',asides.wall);
    if(road&&near(spots.between,80))this._once('halfway',asides.halfway);
    if(this.sung&&this.quests.step('cousin')?.id==='home')this._once('sing-1',asides['sing-1'],6);
    if(this.quests.step('fifty')?.id==='door'){if(near([-540,-640],80))this._once('sing-2',asides['sing-2'],6);if(near(spots.server,75))this._once('lamps',asides.lamps,6)}
    if(this.rope?.sides&&this.t-(this.ropeAt??=this.t)>3)this._once('rope',asides.rope,6.5);
    if(this.quests.step('hill')?.id==='up'&&near([-459,-300],45))this._once('goers',asides.goers,6);
    if(this.quests.step('hill')?.id==='down'&&!this.state.flags.vow&&near(spots.altar,72)&&this.cast.has('mikon')){if(!this.state.seen.includes('aside:jug')){const [ax,az]=spots.altar;this.cast.look('mikon',{x:ax,z:az,y:this.cast.ground(ax,az)+.8})}this._once('jug',asides.jug,7)}
    if(this.quests.step('hill')?.id==='down'&&near(spots.altar,11))this._once('altar',asides.altar,6);
    if(this.quests.step('bier')?.id==='names')this._once('chests',asides.chests,6);
    if(this.quests.step('hinge')?.id==='listen'&&near(spots.lane,13))this._once('lane',asides.lane);
    // What is left of the great feast: the owls on their poles, the robe on the wall.
    if(this.state.act>1&&this._boy&&this.cast.has('mikon')){
      if(near(spots.owl,8))this._once('owl',asides.owl,7);
      if(near(spots.robe,5))this._once('robe',asides.robe,7);
    }
  }
  // Ask whoever is nearest. With nobody about, he goes by what he remembers.
  ask(){
    if(!this.on||this.holds.size)return false;
    const q=this.quests.tracked,s=q&&this.quests.step(q);if(!s){const r=this.resting;if(r?.at&&!this.near(r.at,9))this.wayTo(r.at,r.where);else if(r)this.aside(r.where,6);return !!r}if(!s.at){const a=stepMark(this,q,s).at;if(a&&!this.near(a,9))this.wayTo(a,s.where??s.task,s);else this.aside(s.where??s.task,5);return true}
    // Asked once is asked: an impatient second time does not begin again.
    if(this.asked?.s===s&&(this.searching||this.t-this.asked.t<3))return true;
    const w=this.xp.walker,me=w.worldPos;
    let who=null,near=this._boy&&!this._inside?0:4.5;for(const p of this.cast.life?.people??[]){const d=Math.hypot(p.x-me.x,p.z-me.z);if(d<near&&!p.post?.story){near=d;who=p}}
    const boy=this._boy&&!this._inside&&this.cast.has('mikon');
    // Somebody who walks is not a place.
    if(s.do==='trail'&&this.trailing&&this.cast.has(s.who)){this.asked={who:null,said:true,s,t:this.t,until:this.t+60};this.trail=this.searching=null;this.aside(boy?'“There. '+s.where+'”':s.where,5);return true}
    if(who){who.watching='visitor';who.eyes=6;who.wait=0}
    if(who)this.life.byId.get('herms')?.asked?.(this.life,s.at);
    this.asked={who:who??(boy?{mikon:true}:null),s,t:this.t,until:this.t+Math.max(75,.6*Math.hypot(s.at[0]-this.xp.walker.worldPos.x,s.at[1]-this.xp.walker.worldPos.z))};this.searchFor(s.at);
    if(this.gate){this.aside((boy||who?'“It’s shut until first light. ':'Shut until first light. ')+(boy||who?'You can talk to the guard, at '+this.gate.name+'.”':'There is a guard at '+this.gate.name+'.'),6);if(this.asked)this.asked.said=true;return true}
    if(Math.hypot(s.at[0]-me.x,s.at[1]-me.z)<25)this.aside(s.where??s.task,6);
    else if(boy)this.aside(s.says??s.where?'“'+(s.says??s.where)+'”':'Mikon thinks.',4.5);
    else if(!who)this.aside(s.where??'I know this way.',7);
    else this.aside('“Which way?”',2.5);
    return true;
  }
  // A way asked of the map.
  wayTo(at,line,s=null){
    if(!this.on||this.holds.size)return;const w=this.xp.walker.worldPos;this.asked={who:null,said:true,...(s&&{s,t:this.t}),until:this.t+Math.max(240,.8*Math.hypot(at[0]-w.x,at[1]-w.z))};this.searchFor(at);if(line)this.aside(line,5);
  }
  // On foot to somewhere he knows. The time it takes is gone.
  walkTo(place,minutes,{by='foot',cost=0}={}){
    if(!this.on||this.holds.size)return;
    if(this.chase||this.trailing||this.quests.step('ashore')){this.wayTo(place.at,'Not now. There is something to do here first.');return}
    if(cost&&!this.life.purse.pay(cost,by==='boat'?'The ferryman':'The carter'))return this.aside('He has not got the fare.',4);
    this.asked=null;this._leap({to:place.view,hour:(this.xp.getHour()+minutes/60)%24,card:place.name+'. '+({cart:'On the back of a cart, with his legs hanging down.',boat:'By boat, close along the shore.'}[by]??inWords(minutes))});
  }
  searchFor(at){
    // The way to somewhere behind a shut gate ends at the gate.
    this.sought=at;this.gate=this._gate(at);if(this.gate)at=this.gate.at;
    const f=this.xp.wayfinder,me=this.xp.walker.worldPos,d=Math.hypot(at[0]-me.x,at[1]-me.z);
    // A long way is asked in pieces, as it would be.
    const k=Math.min(1,1100/d),goal=[me.x+(at[0]-me.x)*k,me.z+(at[1]-me.z)*k];
    f.cell=d<180?1:2;this.searching=f.search([me.x,me.z],goal,{near:k<1?45:0});this.goal=at;this.askedAt=[me.x,me.z];
  }
  search(){
    if(!this.searching)return;const until=performance.now()+6;
    try{do{const r=this.searching.next();if(r.done){
      this.searching=null;const pts=r.value;this.trail=pts?.length>1?new Trail(pts):null;const a=this.asked;
      if(a?.who&&!a.said){a.said=true;const w=this.xp.walker.worldPos;this.aside('“'+directions(pts,this.goal,[w.x,w.z],places,a.s)+'”',9)}
      if(pts?.length>1&&a?.s)this.xp.map.told?.(a.s.task,pts);
      return}
    }while(performance.now()<until)}catch(e){console.warn('[story] route',e);this.searching=null}
  }
  _way(){
    // With the guide line on, the way to what is wanted next is always known.
    if(this.xp.settings.guide&&!this.asked){const q=this.quests.tracked,s=q&&this.quests.step(q),at=s&&(s.at??stepMark(this,q,s).at);if(at&&s.do!=='trail'){this.asked={who:null,said:true,s,t:this.t,until:this.t+1e6};this.searchFor(at)}}
    const a=this.asked;if(!a||this.t>a.until){this.way=this.trail=null;this.asked=null;return}
    // The boy with the bag is where he is, not where the chase ends.
    if(this.chase){const h=this.cast.head('mikon');if(h.x!=null){this.way={x:h.x,z:h.z};return}}
    if(this.trailing&&this.cast.has(this.trailing.step.who)){const h=this.cast.head(this.trailing.step.who);this.way={x:h.x,z:h.z};return}
    const w=this.xp.walker.worldPos,me=[w.x,w.z],f=this.xp.wayfinder,T=this.trail,g=this.goal;
    if(this.t<(this.lookAt??0)&&this.way)return;this.lookAt=this.t+.2;
    // The farthest point of the way that can be walked to in a straight line:
    // the mark never points through a wall.
    if(T){
      const left=T.locate(w.x,w.z,14).left;
      if(left<9&&f.clear(me,g)){this.way={x:g[0],z:g[1]};return}
      for(const m of [14,9,5,2.5]){const l=T.locate(w.x,w.z,m);if(f.clear(me,[l.x,l.z])){this.way={x:l.x,z:l.z};return}}
      // He has left the way: it is told again from where he is.
      if(!this.searching&&this.t>(this.againAt??0)){this.againAt=this.t+4;a.said=true;this.searchFor(this.sought??g)}
      return;
    }
    // No way known: no mark over the roofs either. A few steps on, he tries again.
    const open=!this.searching&&f.clear(me,g);this.way=open?{x:g[0],z:g[1]}:null;
    if(!open&&!this.searching&&this.askedAt&&Math.hypot(this.askedAt[0]-w.x,this.askedAt[1]-w.z)>9)this.searchFor(this.sought??g);
  }

  // ---- input while something here holds the screen ----
  key(e){
    if(!this.cardEl.hidden&&!this.lifting){if(!e.repeat)this.nextCard();return true}
    if(this.film){if(!e.repeat&&this.film.t>1)this.film.t=Math.max(this.film.t,this.film.length-.6);return true}
    if(!this.reader.hidden){if(!e.repeat&&['KeyE','Enter','Space','Escape'].includes(e.code)){e.preventDefault();this._readOn()}return true}
    if(this.ride)return this.ride.key(e),true;
    if(this.hands)return this.hands.key(e),true;
    if(this.sherds)return this.sherds.key(e),true;
    if(this.life.busy)return this.life.input(e);
    if(this.night){if(!e.repeat)this.night.next(e.code==='Escape');return true}
    if(this.talk.open)return this.talk.key(e),true;
    if(this.watch){if(!e.repeat)this.watch.t=99;return true}
    if(this.vigil){if(!e.repeat)this.vigil.t+=2.5;return true}
    return true;
  }
  pad(act,way){
    if(!this.cardEl.hidden){this.nextCard();return true}
    if(this.film){this.film.t=Math.max(this.film.t,this.film.length-.6);return true}
    if(!this.reader.hidden){if(['map_confirm','close_modal'].includes(act))this._readOn();return true}
    if(this.ride)return this.ride.pad(act),true;
    if(this.hands)return this.hands.pad(act),true;
    if(this.sherds)return this.sherds.pad(act),true;
    if(this.life.busy)return this.life.pad(act,way);
    if(this.night)return this.night.next(act==='close_modal'),true;
    if(this.talk.open)this.talk.pad(act);
    return true;
  }

  // ---- pages of the Journal that the story brings (the book: src/life/hud/pages.js) ----
  page(){return this.pageStory()}
  pagePeople(){
    const s=this.state,ids=s.met.filter(i=>names[i]);if(!ids.length)return [h('p.lead',null,'He knows nobody here yet.')];
    return [h('p.lead',null,'Those he has spoken with, the last ones first.'),h('ul.people',null,ids.slice().reverse().map(i=>h('li',null,h('strong',null,names[i].name),(names[i].text??names[i].about)&&h('span',null,names[i].text??names[i].about))))];
  }
  pageHeard(){
    const heard=voices.filter(v=>this.state.seen.includes('voice:'+v.id)),news=this.life.s.news,tips=this.life.s.tips,out=[];
    if(news.length)out.push(h('h3',null,'What people are saying'),h('ol.notes',null,news.slice().reverse().map(n=>h('li',null,n.text,n.from&&h('small',null,' '+n.from)))));
    if(tips.length)out.push(h('h3',null,'Told to him'),h('ol.notes',null,tips.slice().reverse().map(n=>h('li',null,n.text))));
    if(heard.length)out.push(h('h3',null,'In passing'),h('ol.notes',null,heard.map(v=>h('li',null,v.note))));
    const facts=heard.filter(v=>v.fact);if(facts.length)out.push(h('details.evidence',null,h('summary',null,'What stands behind the voices of the street'),...facts.map(({who,fact:[mark,text,source]})=>h('div.fact',null,h('i.mark.'+(mark==='known'?'known':'inferred'),{role:'img','aria-label':mark}),h('div',null,h('h3',null,who+(mark==='known'?'':' ('+mark+')')),h('p',null,text),h('small',null,source)))),
      h('div.fact',null,h('i.mark.invented',{role:'img','aria-label':'invented'}),h('div',null,h('h3',null,'Ours'),h('p',null,'Everything that people say in the street.')))));
    return out.length?out:[h('p.lead',null,'Nothing yet. People talk; he only has to walk slowly.')];
  }
  pageStory(){
    const s=this.state,Q=this.quests,out=[],text=id=>{const [q,step]=id.split('/');return Q.byId.get(q)?.steps.find(v=>v.id===step)?.note};
    const now=acts.find(a=>a.n===s.act)??acts[0];
    out.push(h('p.lead',null,'The Meal Tub. '+(now.label??'Act '+now.n)+', '+now.name+'.'));
    const notes=s.notes.map(text).filter(Boolean);
    if(notes.length)out.push(h('ol.notes',null,notes.map(t=>h('li',null,t))));
    out.push(h('h3',null,'What is attested, and what is ours'),
      h('p',null,'A man told the Athenian Assembly in 406 BCE that he had been saved on a meal tub, and that the drowning had told him to say who left them there. Xenophon, Hellenika 1.7.11. He gives no name, and this is the only time he mentions him. Everything else about Lykos is our invention.'));
    for(const [head,e] of [...s.acts.map(n=>[(n>5?'Afterwards':'Act '+n)+', '+acts[n-1]?.name,evidence[n]]),...all.quests.filter(q=>Q.done(q.id)).map(q=>[(q.side?'On the way: ':'')+q.title,all.evidence[q.id]])]){if(!e)continue;
      out.push(h('details.evidence',null,h('summary',null,head),...e.known.map(([a,b,c])=>h('div.fact',null,h('i.mark.known',{role:'img','aria-label':'known'}),h('div',null,h('h3',null,a),h('p',null,b),h('small',null,c)))),
        h('div.fact',null,h('i.mark.invented',{role:'img','aria-label':'invented'}),h('div',null,h('h3',null,'Ours'),h('p',null,e.ours)))))}
    return out;
  }
  actsPage(){
    const go=n=>{const xp=this.xp;xp.menu.hidden=true;document.body.classList.remove('in-menu');if(xp.under==='title'||xp.mode==='title'){xp._leaveTitle()}xp.under=null;xp.mode=null;keepStory();this.shore?.stop();this.shore=this.unseen=null;this.begin(n)};
    return h('div',null,h('h3',null,'Play an act'),h('div.walks',null,acts.map(a=>h('button.walk',{onclick:()=>go(a.n)},h('strong',null,a.label?a.name:'Act '+a.n+'. '+a.name),h('span',null,a.open.filter(o=>o.text).at(-1).text),h('small',null,a.place+' · '+a.when)))),
      this.state.begun&&h('p.note',null,'Beginning from here starts another story. The one you are in is kept, if one of the three places is free.'));
  }
}

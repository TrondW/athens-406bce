// A conversation as a short film: the picture narrows, the camera takes the
// two people, then one, then the other, and the words come line by line.
// The script (talk-script.js) says what; this file only shows it.
import {spots} from './story-acts.js';
import * as THREE from 'three/webgpu';
import {h} from '../ui/experience.js';
import {Script} from './talk-script.js';
import {emit} from './bus.js';
import {UNDER} from './hero-moods.js';
import {BEFORE} from './hero-scene.js';
import {Pour} from './story-pour.js';
import {fillOf} from './hero-fade.js';
import {project,shows} from './talk-view.js';
import {rounds} from '../life/grain/rounds.js';
import {drawings,marks} from './story-drawings.js';
// How a face may feel while a line is said: worry, knit, smile, lids.
const moods={sad:{worry:.95,knit:.10,smile:0,lids:.16},warm:{worry:.25,knit:0,smile:.62,lids:.05},stern:{worry:.05,knit:.75,smile:0,lids:.04},afraid:{worry:1,knit:.35,smile:0,lids:0},tired:{worry:.55,knit:.10,smile:0,lids:.34},wry:{worry:.15,knit:-.1,smile:.38,lids:.14},merry:{worry:0,knit:0,smile:1,lids:.20},asleep:{worry:.10,knit:0,smile:.06,lids:1}};
/** Metres from the lens to the nearest head, whoever's it is. The slow push afterwards takes five centimetres of it. */
export const SPACE=.58;
/** And on its way there it passes nobody nearer than this. */
const PASS=.42;
const mix=(a,b,t)=>a+(b-a)*t,ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

/** How long a moment without words lasts. What is told in it stays until it has been read, sixteen letters in a second, and the picture has been looked at as well. */
export const silence=({pause,say})=>say?Math.max(pause+say.length*.035,.8+say.length/16):pause;
export class Talk{
  constructor(game){
    this.game=game;this.scene=null;
    this.whoEl=h('p.talk-who');this.lineEl=h('p.talk-line',{'aria-live':'polite'});
    this.options=h('div.talk-options',{role:'group','aria-label':'What to say'});
    this.thing=h('figure.talk-thing',{hidden:true});
    this.foot=h('p.talk-foot');
    this.box=h('div.talk-words',null,this.whoEl,this.lineEl,this.options);
    this.el=h('section.talk',{hidden:true,role:'dialog','aria-label':'Conversation',onclick:e=>{if(!e.target.closest('button'))this.next()}},h('i.talk-bar'),h('i.talk-bar.low'),this.thing,this.box,this.foot);
    game.xp.root.append(this.el);
    this.eye=new THREE.Vector3();this.aim=new THREE.Vector3();
  }
  get open(){return this.scene!==null}
  /** The face of the hero (hero-acting.js). */
  get own(){return this.game.hero?.body?.face?.act}

  play(id,scene,done){
    const g=this.game,xp=g.xp,w=xp.walker,{names}=g;g.assembly?.enter?.(scene.place);
    this.id=id;this.scene=scene;this.people=scene.who;this.done=done;this.script=new Script(scene,g.state.flags);this.script.onset=()=>g.props?.update?.();this.first=true;this.thing.hidden=true;
    this.eyeWas=null;this.side=0;this.lean=0;this.turns=0;this.clips={};this.t=0;this.sinceCut=0;this.frame=null;this.later=null;this.mended=false;this.lost=0;
    xp.closeLabel();xp.arrival.hidden=true;g.busy('talk');
    this.partner=scene.partner!==undefined?scene.partner:scene.who.find(n=>n!=='lykos')??null;
    // Where the hero stands: at a talking distance, on the side he came from.
    const me=w.worldPos,ground=(x,z)=>w._groundYAt(x,z);let x=me.x,z=me.z,yaw=w.yaw+Math.PI;
    this.light(true);const round=this.round=typeof scene.round==='object'?scene.round:rounds[scene.round]??null;
    for(const n of scene.who)g.cast.stay?.(n);if(scene.bench||round?.places.mikon)g.cast.stay?.('mikon');
    if(scene.who[0]==='lykos'&&this.partner&&!scene.altar){
      // His own moment, with somebody beside him.
      const c=Math.cos(yaw),s=Math.sin(yaw);
      g.cast.place(this.partner,{x:x+c*1.05-s*.2,z:z-s*1.05-c*.2,yaw:yaw-.35,clip:'idle',who:names[this.partner].who,ghost:true});g.cast.look(this.partner,'lykos');
    }else if(this.partner&&!scene.place&&!scene.altar&&!round){
      const o=g.cast.head(this.partner);let dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz);if(d<.05){dx=Math.sin(o.yaw);dz=Math.cos(o.yaw);d=1}
      // He stops in front of people, not behind their goods.
      const place=g.at?.get(this.partner);this.lean=place?.side??0;
      if(place){const f=place.yaw,a=Math.atan2(dx,dz),off=Math.atan2(Math.sin(a-f),Math.cos(a-f));if(Math.abs(off)>.8){const t=f+Math.sign(off)*.8;d=1.35;dx=Math.sin(t)*d;dz=Math.cos(t)*d}}
      const want=Math.max(1.15,Math.min(1.5,d));x=o.x+dx/d*want;z=o.z+dz/d*want;
      yaw=Math.atan2(o.x-x,o.z-z);g.cast.turn(this.partner,x,z,0);g.cast.look(this.partner,'lykos');
      g.hero?.faceTo?.(o.x,o.z);
    }
    // Somebody who does not talk, but is talked to.
    this.target=null;
    if(scene.target==='horse'){const own=g.hero?.horse,[hx,hz,a]=own?.out&&own.body&&Math.hypot(own.x-spots.korax[0],own.z-spots.korax[1])<8?[own.x,own.z,own.yaw]:[...spots.korax.slice(0,2),2.6];this.target={x:hx+Math.sin(a)*1.05,z:hz+Math.cos(a)*1.05,y:ground(hx,hz)+1.62,yaw:a};
      x=this.target.x+Math.sin(a+.35)*1.25;z=this.target.z+Math.cos(a+.35)*1.25;yaw=Math.atan2(this.target.x-x,this.target.z-z)}
    // Two chairs side by side, each turned a little toward the other.
    this.seated=new Map((scene.seated??[]).map(n=>[n,'sit']));
    if(scene.seated){[x,z]=spots.chair2;yaw=-2.1;
      // Until he is asked to, he stands in front of it: he himself so near that he only has to sit down.
      const d=g.hero?.leads?BEFORE:.62;x+=Math.sin(yaw)*d;z+=Math.cos(yaw)*d;const p=g.cast.people?.get(this.partner);if(p)p.turnTo=-.8}
    // A bench out of doors: he sits down beside somebody.
    if(scene.bench){const b=spots.benches[scene.bench];[x,z,yaw]=b.lykos;if(b.boy&&!scene.who.includes('mikon')&&(g.cast.has('mikon')||b.partner&&g._boy)){g.cast.place('mikon',{x:b.boy[0],z:b.boy[1],yaw:b.boy[2],clip:b.boyClip??'squat',who:names.mikon.who,ghost:true});if(b.boyClip)g.cast.look('mikon',null)}this.seated.set(this.partner,b.clip??'sit').set('lykos',b.clip??'sit');
      // On the ground nobody waits for him in his place: both sit down there.
      if(b.partner){const [u,v,a]=b.partner;g.cast.place(this.partner,{x:u,z:v,yaw:a,clip:b.clip,who:names[this.partner].who});const s=g.cast.people?.get(this.partner);if(s)s.turnTo=null;g.cast.look(this.partner,'lykos')}}
    // A round of people on benches: they sit and stand where the cast has put them, each in his own way. He stands before his place until he is told to sit down.
    if(round){[x,z,yaw]=round.before(g.hero?.leads?BEFORE:.62);if(round.begins)this.seated.set('lykos',round.begins);
      for(const [n,p] of Object.entries(round.places)){if(n==='lykos'||!g.cast.has(n))continue;if(p.clip!=='idle')this.seated.set(n,p.clip);if(n!=='mikon')g.cast.place(n,{x:p.at[0],z:p.at[1],yaw:p.yaw,clip:p.clip});else g.cast.place('mikon',{who:names.mikon.who,...round.boy(ground)})}}
    // The hill: everybody is where the Assembly has put him.
    if(g.assembly?.sitting)for(const [n,c] of g.assembly.sitting)this.seated.set(n,c);
    if(scene.place&&g.assembly){[x,z,yaw]=g.assembly.spot(scene.place);if(scene.place==='seat')this.seated.set('lykos','ground')}
    this.pour=null;if(scene.altar){this.pour=new Pour(g);[x,z,yaw]=this.pour.spot;const [ax,az,ay]=spots.passer;g.cast.place('passer',{x:ax,z:az,yaw:ay,clip:'idle',who:names.passer.who,ghost:true})}
    // Scenes that have their own marks on the ground: [x, z, yaw].
    if(scene.marks)for(const [n,m] of Object.entries(scene.marks)){
      if(n==='lykos')[x,z,yaw]=m;else if(g.cast.has(n))g.cast.place(n,{x:m[0],z:m[1],yaw:m[2],clip:'idle',who:names[n].who});
    }
    // The boy, when he is the third, stands between them on the far side.
    if(this.partner&&this.partner!=='mikon'&&scene.who.includes('mikon')&&g.cast.has('mikon')&&!scene.place&&!round&&!scene.marks?.mikon){
      const o=g.cast.head(this.partner),y=ground(x,z)+1.6,A={x,y,z,yaw},B={x:o.x,y,z:o.z,yaw:yaw+Math.PI},s=this.side=this.lean||this._openSide(A,B),l=Math.hypot(o.x-x,o.z-z)||1,px=-(o.z-z)/l*s,pz=(o.x-x)/l*s,mx=(x+o.x)/2-px*.8,mz=(z+o.z)/2-pz*.8;
      g.cast.place('mikon',{x:mx,z:mz,yaw:Math.atan2(px,pz),clip:'idle',who:names.mikon.who,ghost:true});g.cast.look('mikon',this.partner);
    }
    // Where the scene wants him is where he stands, body and all.
    if(!scene.place&&!scene.bench&&!scene.altar&&!scene.seated&&!round)this._stand(x,z,yaw,true);
    if(this.target)g.hero?.faceTo?.(this.target.x,this.target.z);
    this.spot={x,z};this.sure=this.met=false;
    // He plays it himself (hero-scene.js). Where he has no body, or is not seen, one of the townspeople plays him.
    const moved=!!(scene.place||scene.bench||scene.altar||scene.seated||round),bare=!g.hero?.visible;if(moved&&g.hero)g.hero.away=!g.hero.plays?.(g.cast);
    if(bare||moved)g.cast.place('lykos',{x,z,y:this.pour?.y??g.assembly?.height?.(scene.place)??ground(x,z),yaw,clip:this.pour?'libate':this.seated.get('lykos')??'idle',who:names.lykos.who,ghost:true});
    g.cast.look('lykos',this.partner??this.target);
    {const n=this.partner,t=this.target;this.own?.feel(null);this.own?.base(scene.mood??UNDER[id]??null);if(g.hero)g.hero.film=()=>this.frame;this.own?.look(n?()=>{const o=g.cast.head(n);return o?.x==null||!Number.isFinite(o.y)?null:o}:t?()=>t:null)}
    this.el.hidden=false;this.el.classList.remove('closing');document.body.classList.add('talking');
    emit('talk',{who:this.partner??'lykos',id,on:true});
    this._foot();this._beat(this.script.next());
  }
  _foot(){
    const xp=this.game.xp,pad=xp.walker.activeInputDevice==='gamepad',touch=xp.touch.on,k=t=>h('kbd',null,t);
    this.foot.replaceChildren(...(touch?[h('button',{onclick:()=>this.skip()},'Skip')]:[k(pad?'A':'E'),'Go on',h('span'),k(pad?'B':'Esc'),'Skip']));
  }

  // ---- one beat ----
  _beat(b){
    if(!b)return this.close();
    const g=this.game,names=g.names;this.beat=b;this.t=0;this.mended=false;this.lost=0;
    this.options.replaceChildren();this.options.hidden=true;
    if(this.pour&&b.shot!=='altar'){const at=this.pour.end();this.pour=null;if(at)this.spot={x:at[0],z:at[1]}}
    if(b.sit){this.seated.set(b.sit,'sit');if(b.sit==='lykos'&&(this.scene.seated||this.round)){const [x,z,yaw]=this.round?.lykos??[...spots.chair2,-2.1];g.cast.place('lykos',{x,z,yaw,clip:'sit',who:names.lykos.who,ghost:true});this.spot={x,z}}
      // Somebody who gets up from where he stood and sits down with the others.
      const p=this.round?.later[b.sit];if(p&&g.cast.has(b.sit))g.cast.place(b.sit,{x:p.at[0],z:p.at[1],yaw:p.yaw,clip:p.clip})}
    if(b.bag)g.bag?.(b.bag);if(b.fire)g.kindle?.(b.fire);
    if(b.crowd)g.life?.byId?.get('sets')?.stir?.(b.crowd);
    if(b.stage)g.assembly?.stage?.(b.stage);if(b.kind==='line')g.assembly?.speaks?.(b.who);
    for(const [id,point] of Object.entries(b.look??{}))g.cast.look(id,point);
    for(const [id,clip] of Object.entries(b.clip&&typeof b.clip==='object'?b.clip:{})){if(this.round)clip==='idle'?this.seated.delete(id):this.seated.set(id,clip);this._clip(id,clip)}
    if(b.thing!==undefined||b.kind==='line'){
      const t=b.thing&&g.things[b.thing];this.thing.hidden=!t;
      if(t){this.thing.innerHTML=(this.game.pictures??drawings)[b.thing]??'';this.thing.append(h('figcaption',null,t.name))}
    }
    // Moods last until the scene ends or another takes their place.
    const feel=typeof b.feel==='string'?{[b.who??'lykos']:b.feel}:b.feel;
    for(const [id,m] of Object.entries(feel??{})){(this.felt??=new Set()).add(id);g.cast.feel?.(id,m?moods[m]:null);if(id==='lykos')this.own?.feel(m??null)}
    if(b.kind==='line'){
      const who=names[b.who];
      this.whoEl.textContent=this.scene.names?.[b.who]??who?.name??'';this.lineEl.textContent=b.text;this.lineEl.classList.remove('stage');
      this._again(this.box);
      if(this.saying)g.cast.hush?.(this.saying);g.cast.say?.(this.saying=b.who,b.text);
      // The hero himself, when it is he who stands there and not one of the townspeople in his place.
      if(b.who==='lykos')this.own?.say(b.text);else{this.own?.hush();this.own?.hears(b.text,typeof feel?.[b.who]==='string'?feel[b.who]:null)}
      this._clip(b.who,'talk');
      for(const o of this.scene.who)if(o!==b.who){this._clip(o,'listen');if(o!=='lykos'||b.who!==this.partner)g.cast.look(o,b.who)}
      g.met(b.who);
      this.wait=Infinity;this.shoot(b.shot??(this.first?'two':this.shot==='over'&&b.who===this.partner?'over':b.who!=='lykos'&&b.who===this.partner&&this.turns++%2?'over':b.who));
    }else if(b.kind==='pause'){
      this.whoEl.textContent='';this.lineEl.textContent=b.say??'';this.lineEl.classList.toggle('stage',!!b.say);if(b.say)this._again(this.box);
      for(const o of this.scene.who)if(!b.clip?.[o])this._clip(o,'idle');
      this.wait=silence(b);this.shoot(b.shot??this.shot??'two');
    }else{
      this.whoEl.textContent=names.lykos.name;this.lineEl.textContent='';this.wait=Infinity;
      for(const o of this.scene.who)this._clip(o,'idle');
      const rows=!!b.rows;this.options.classList.toggle('rows',rows);this.box.classList.toggle('wide',rows);
      const make=(o,i)=>{const e=h('button'+(['silent','end'].includes(o.value)?'.silent':''),{onclick:e=>{e.stopPropagation();this.pick(i)}},!g.xp.touch.on&&h('kbd',null,String(i+1)),h('span',null,o.say));if(o.draw)e.insertAdjacentHTML('beforeend',marks(o.draw));e.style.order=i;return e};
      this.options.replaceChildren(...(rows?[['saw','Saw'],['told','Was told'],[undefined,'']].map(([row,title])=>h('div'+(row?'':'.last'),null,title&&h('small',null,title),...b.options.map((o,i)=>o.row===row&&make(o,i)).filter(Boolean))):b.options.map(make)));
      this.buttons=[...this.options.querySelectorAll('button')];
      this.options.hidden=false;this.buttons[0].focus({preventScroll:true});this._again(this.box);
      this.shoot(b.shot??'lykos');
    }
    this.first=false;
    this.foot.classList.toggle('off',b.kind==='choice');
  }
  _again(el){el.classList.remove('in');void el.offsetWidth;el.classList.add('in')}
  _clip(id,name){
    if(id==='lykos'&&this.pour)return; // until the next cut he has the dish in his hand (story-pour.js)
    // On the hill the far people keep their own attitudes.
    if(this.scene.place&&id!=='lykos'&&!this.seated.has(id)&&name!=='talk')name='idle';
    if(this.game.cast.people?.get(id)?.things?.includes('bag'))name='standBag';
    if(this.seated?.has(id)&&!/^ground/.test(name))name=this.round&&name==='talk'&&this.seated.get(id)==='sit'?'sitTalk':this.seated.get(id);this.game.cast.clip(id,name);if(id==='lykos')this.game.hero?.play?.(name)}
  next(){
    if(!this.open||this.beat?.kind==='choice'||this.t<Math.max(.22,this.beat?.hold??0))return;
    this.game.sound('next');this._beat(this.script.next());
  }
  pick(i){if(this.beat?.kind!=='choice'||!this.beat.options[i])return;this.game.sound('choose');this._beat(this.script.choose(i))}
  skip(){if(this.open)this._beat(this.script.skip())}
  close(){
    const g=this.game,xp=g.xp,w=xp.walker,done=this.done,id=this.id;
    this._halt();this.light(false);this.pour?.end();this.pour=null;this.left=this.scene;this.scene=null;this.beat=null;this.el.hidden=true;document.body.classList.remove('talking');
    for(const n of this.felt??[])g.cast.feel?.(n,null);this.felt=null;if(this.saying)g.cast.hush?.(this.saying);this.own?.hush();this.own?.feel(null);this.own?.base(null);this.own?.look(null);if(g.hero)g.hero.film=null;
    this._apart();g.cast.showAll();g.hero?.plays?.(null);g.cast.remove('lykos');if(g.hero)g.hero.away=false;if(this.left?.altar){const [x,z]=spots.passer;g.cast.clip('passer','idle');g.cast.walk('passer',[[x+3,z+6],[x+14,z+15]],{pace:1.1,then:()=>g.cast.remove('passer')})}
    for(const n of this.people??[])if(n!=='lykos'){g.cast.look(n,null);g.restore(n)}
    // The boy who sat gets up.
    if(this.round){const m=g.cast.has('mikon')&&this.round.leaves();if(m)g.cast.place('mikon',{who:g.names.mikon.who,...m});this.round=null}
    // She who sat on the ground is back in her own place when the dark lifts.
    if(spots.benches[this.left?.bench]?.partner){const n=this.partner,e=g._entry?.(n)??g.at?.get(n);if(Array.isArray(e?.at))g.cast.place(n,{x:e.at[0],z:e.at[1],yaw:e.yaw??0,clip:e.clip,who:g.names[n].who});g.restore('mikon')}
    this._sharp();
    // Back into the hero's eyes, still facing the other person.
    const c=xp.engine.camera;c.fov=w._currentFov=w.baseFov;c.updateProjectionMatrix();
    g.free('talk');emit('talk',{who:this.partner??'lykos',id,on:false});done?.();
    // Nobody is seen jumping up from the ground, or going out like a lamp: the dark comes down for a moment.
    if(spots.benches[this.left?.bench]?.partner||this.left?.dark)xp.travel?.([w.worldPos.x,w.worldPos.z,w.yaw,w.pitch??0]);
  }

  // ---- the camera ----
  shoot(kind){
    const g=this.game,all=this.scene.who,own=g.view(kind,this);
    if(own){this.shot=kind;this.sinceCut=0;this.upright=innerWidth/innerHeight<.9;this.fixed=true;if(this.upright)own.fov=Math.min(62,own.fov*1.5);this.frame=own;this.later=null;const alone=spots.benches[this.scene.bench]?.alone;this._apart(kind==='wide'&&!alone?null:own.eye,own.focus,alone);g.cast.clearView(own.eye,own.focus,all,[]);this._empty(own.focus,alone);g.assembly?.clear?.(own.eye,own.focus);return}
    this.fixed=false;
    if(!['two','over','wide','rock','herm'].includes(kind)&&!all.includes(kind))kind='two';
    if(!this.partner&&!(this.target&&['over','two'].includes(kind))&&!['wide','rock','herm'].includes(kind))kind='lykos';
    // After a look at something else they turn to each other.
    if(this.scene.marks&&kind!=='rock'&&!this.met&&this.partner){this.met=true;const a=g.cast.head('lykos'),b=g.cast.head(this.partner);if(a.x!=null){g.cast.turn('lykos',b.x,b.z,0);g.cast.turn(this.partner,a.x,a.z,0)}}
    this.shot=kind;const since=this.sinceCut,had=this.frame;this.sinceCut=0;this.upright=innerWidth/innerHeight<.9;
    // While he is still on his way both are seen. The close picture waits until he stands there.
    // Nor is the lens sent elsewhere while it still comes from the walk: it arrives first.
    this.later=null;if(had&&this._comes&&this.partner){this.later=kind;this.sinceCut=since;return}
    if(this.pace&&this.partner&&(kind==='over'||all.includes(kind))){this.later=kind;kind='two'}
    // Two people do not fit side by side on an upright phone.
    if(kind==='two'&&this.upright&&this.partner)kind='over';
    const S=this._eyes('lykos'),A=S.x==null||Number.isNaN(S.y)?{...g.xp.walker.worldPos}:{...S},step=this.pace,other=kind!=='lykos'&&all.includes(kind)&&g.cast.has(kind)?kind:this.partner,B=other?this._eyes(other):this.target??{x:A.x+Math.sin(A.yaw),y:A.y,z:A.z+Math.cos(A.yaw),yaw:A.yaw+Math.PI};
    // While he is still on his way the picture is made for the place he goes to.
    if(step){const p=g.xp.walker.worldPos;A.x+=step.x+step.dx-p.x;A.z+=step.z+step.dz-p.z}
    if(kind==='rock')return this.frame=this._rock(A);
    if(kind==='herm'){ // the ribbon, close, with the face above it
      const [x,z]=spots.herm,y=g.xp.walker._groundYAt(x,z);g.cast.clearView({x:x+.8,y:y+1.4,z:z+2.4},{x,y:y+1.3,z},[]);
      return this.frame={eye:{x:x+.95,y:y+1.5,z:z+2.8},aim:{x:x+.14,y:y+1.3,z},focus:{x,y:y+1.3,z:z+.15},fov:39};
    }
    if(!this.side)this.side=this.lean||this._openSide(A,B);
    // The wanted shot, if the face it is for is really in it; else the two of them; else, from further off, everybody.
    let f=this._try(kind,A,B);
    if(!f.seen)for(const k of [this.partner||this.target?'two':null,'wide'])if(k&&k!==kind){const o=this._try(k,A,B);if(o.seen){f=o;kind=k;break}}
    // No picture has him in it. Then it stays the view one walks with, if that shows him.
    if(!f.seen&&g.hero?.visible&&!g.hero.away&&!g.hero.scene){this.frame=null;this._apart(null);g.cast.showAll();this._sharp();return}
    this.frame=f.frame;this.kind=kind;
    // The same picture again is no cut: it goes on.
    if(had&&['eye','aim'].every(k=>Math.hypot(had[k].x-f.frame[k].x,had[k].y-f.frame[k].y,had[k].z-f.frame[k].z)<.08)&&Math.abs(had.fov-f.frame.fov)<.5){this.frame=had;this.sinceCut=since}
    this._apart(kind==='wide'&&!this.scene.seated?null:this.frame.eye,this.frame.focus);g.cast.clearView(this.frame.eye,this.frame.focus,all,[A,B]);if(this.scene.seated)g.clearNear(this.frame.eye,this.frame.focus,all);g.assembly?.clear?.(this.frame.eye,this.frame.focus);
  }
  // One kind of shot, from either side and from nearer by, until the lens stands in the clear.
  // Leaves are not in the way of anybody's feet, but they are in the way of a face: they are asked too.
  _try(kind,A,B){
    const g=this.game,side=this.side,round=[];let best=-99,out=null;
    // With three or more, one of them may stand just where the lens would: then it goes round the face, further to the side.
    if(this.scene.who.length>2&&kind!=='over'&&kind!=='wide')for(const turn of kind==='two'?[.4,-.4,.8,-.8]:[.45,.9,-.3,1.3])round.push([kind,side,1,turn],[kind,-side,1,turn]);
    for(const [k,on,near,turn=0] of [[kind,side,1],[kind,-side,1],...round,[kind==='wide'&&(this.partner||this.target)?'two':kind,side,1],[kind,side,.72],[kind,-side,.72],[kind,side,.52]]){
      const f=this._frame(k,on,A,B,turn);if(near<1){for(const a of ['x','y','z'])f.eye[a]=f.aim[a]+(f.eye[a]-f.aim[a])*near;f.fov=Math.min(62,f.fov/Math.sqrt(near))}
      const open=this._reach(f.aim,f.eye),green=this._leaves(f),good=open>.72?1:open;
      if(open<1){const q=Math.max(.3,open*.94);for(const a of ['x','y','z'])f.eye[a]=f.aim[a]+(f.eye[a]-f.aim[a])*q;f.fov=Math.min(62,f.fov/Math.sqrt(q))}
      const low=g.xp.walker._groundYAt(f.eye.x,f.eye.z)+.35;if(f.eye.y<low&&low-f.eye.y<2)f.eye.y=low;
      const seen=this._seen(f,k,A,B),back=round.length&&k===kind&&kind!=='two'&&this._before(f,kind==='lykos'?A:B,A,B),score=good-1.6*green-(back?.5:0)-.05*(1-near)-.1*Math.abs(turn)-(seen?0:9)-(this._crowd(f,A,B)<SPACE?30:0);
      if(score>best){best=score;out={frame:f,seen,kind:k}}
      if(seen&&open>.72&&green<.05&&!back)break;
    }
    return out;
  }
  /** Are the faces this shot is for in it, with nothing before them? */
  _seen(f,kind,A,B,slack=0){
    const both=kind==='two'||kind==='wide',heads=kind==='lykos'?[A]:both?(this.partner||this.target?[A,B]:[A]):[B],aspect=innerWidth/innerHeight;
    // Nobody's head is the place for a lens. And whoever else belongs to the scene can stand in the way as well.
    if(this._crowd(f,A,B)<SPACE-slack)return false;
    const others=this._heads(A,B).filter(o=>!heads.some(h=>Math.hypot(h.x-o.x,h.z-o.z)<.3));
    return heads.every(h=>shows(f,h,{aspect,others,slack,reach:(a,b)=>this.game.xp.collision.raycastCameraArm(a.x,a.y,a.z,b.x,b.y,b.z,.04)}));
  }
  /** The eyes of everybody in the scene: he himself, the one before him, and whoever else is there. */
  _heads(A,B){return [A,B,...this.scene.who.filter(n=>n!=='lykos'&&this.game.cast.has(n)).map(n=>this._eyes(n))].filter(h=>h&&Number.isFinite(h.x+h.y+h.z))}
  /** Would the lens go through somebody's head on its straight way from a to b? Whoever it starts from does not count. */
  meets(a,b){
    const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=x*x+y*y+z*z;
    return !!this.people&&l>1e-6&&this.people.filter(n=>this.game.cast.has(n)).some(n=>{
      const h=this._eyes(n),s=((h.x-a.x)*x+(h.y-a.y)*y+(h.z-a.z)*z)/l,k=Math.min(1,s);
      return k>0&&Math.hypot(a.x-h.x,a.y-h.y,a.z-h.z)>PASS&&Math.hypot(a.x+x*k-h.x,a.y+y*k-h.y,a.z+z*k-h.z)<PASS});
  }
  /** Does somebody stand between lens and face with head or shoulder in the picture? */
  _before(f,face,A,B){
    const wide=innerWidth/innerHeight,far=project(f,face,wide)[2]*.8,up=Math.tan(f.fov*Math.PI/360);
    return this._heads(A,B).some(h=>{const [x,y,deep]=project(f,h,wide),t=up*deep;return deep>.05&&deep<far&&Math.abs(x)-.24/(t*wide)<1&&y-.28/t<1&&y+.12/t>-1});
  }
  /** How near the lens stands to the nearest head, in metres. */
  _crowd(f,A,B){return Math.min(9,...this._heads(A,B).map(h=>Math.hypot(h.x-f.eye.x,h.y+.02-f.eye.y,h.z-f.eye.z)))}
  /** Is the lens still on its way from the walk into the first picture? */
  get _comes(){const l=this.game.xp.lens;return !!l&&l.u<1}
  /** Four times a second: is whoever speaks still in his picture? Somebody walks, or turns. Mended once in a line, not to and fro. */
  _watch(dt){
    if(this.fixed||this.pace||this._comes||this.mended||!this.frame||!this.kind||['rock','herm'].includes(this.shot))return;
    if((this.lost+=dt)<.25)return;this.lost=0;
    const S=this._eyes('lykos'),A=S.x==null||Number.isNaN(S.y)?this.game.xp.walker.worldPos:S,k=this.kind,o=k!=='lykos'&&this.scene.who.includes(k)?k:this.partner,B=o?this._eyes(o):this.target;
    if(!B||this._seen(this.frame,k,A,B,.12))return;this.mended=true;this.shoot(this.shot);
  }
  /** Nobody else within so many metres, of the town or of the story: they have the yard to themselves. */
  _empty(at,r){
    const c=this.game.cast;if(!r)return;const mine=new Set([...this.scene.who,'lykos','mikon'].map(id=>c.people?.get(id)?.p));
    for(const p of c.life?.people??[])if(!mine.has(p)&&p.shown&&Math.hypot(p.x-at.x,p.z-at.z)<r){p.shown=false;(c.hidden??=[]).push(p)}
  }
  _sharp(){const u=this.game.xp.engine.post?.uniforms;if(u?.focusBlend){u.focusBlend.value=0;if(u.inspectionLens)u.inspectionLens.value=0}}
  // Two steps to the place he speaks from, while the picture changes. If
  // something solid is there, he stays where he is.
  _stand(x,z,yaw,walk=false){
    const g=this.game,w=g.xp.walker,p=w.worldPos,o=g.hero;if(!o?.visible||Math.hypot(x-p.x,z-p.z)<.3)return;
    const y=w._groundYAt(x,z);if(Math.abs(y-w._feetY)>.7||w.collisionWorld?.resolveCapsule(x,z,y,w.playerRadius,w.playerHeight,null).hitCount)return;
    // A step or two he takes on his own feet, if the way is clear.
    const d=Math.hypot(x-p.x,z-p.z),clear=k=>!w.collisionWorld?.resolveCapsule(p.x+(x-p.x)*k,p.z+(z-p.z)*k,y,w.playerRadius,w.playerHeight,null).hitCount;
    if(walk&&d<1.8&&w.velocity&&g.xp.settings.motion!=='off'&&[.25,.5,.75].every(clear)){o.face=yaw;this.pace={x:p.x,z:p.z,dx:x-p.x,dz:z-p.z,d,t:0,T:Math.max(.5,d*1.5/1.25)};return}
    p.x=x;p.z=z;w._feetY=y;p.y=y+w.eyeHeight;w.velocity?.set(0,0,0);
    o.motion?.place?.(x,y,z,yaw,(a,b)=>w._groundYAt(a,b));o.heading=o.face=yaw;o._x=x;o._z=z;o.body?.reset?.(); // no jump to be recovered from
  }
  // Companions who are not part of a talk stay out of the lens.
  // alone: nobody else within so many metres, seen or not.
  _apart(a,b,alone=0){
    for(const p of this.gone??[])p.shown=true;this.gone=[];if(!a)return;
    const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1,far=Math.sqrt(l);
    for(const p of this.game.cast.extras??[]){const id=p.id.slice(6);if(this.people.includes(id)||this.game.assembly?.sitting?.has(id)||id==='mikon'&&spots.benches[this.scene?.bench]?.partner)continue;
      const mx=p.x-a.x,mz=p.z-a.z,r=Math.hypot(mx,mz),t=Math.max(0,Math.min(1,(mx*dx+mz*dz)/l));
      if(Math.hypot(p.x-b.x,p.z-b.z)<alone||r<1.2||r<far+.6&&(mx*dx+mz*dz)/(r*far||1)>.72||Math.hypot(a.x+dx*t-p.x,a.z+dz*t-p.z)<.5){p.shown=false;this.gone.push(p)}}
  }
  // Where the eyes really are: the recorded pose, sitting or standing,
  // leaning or straight, so that no head is ever cut by the frame.
  _eyes(id){
    const g=this.game,h=g.cast.head(id),p=g.cast.people?.get(id)?.p,S=p&&g.cast.folk?.sexes[p.look.sex],d=S?.texture?.image?.data;
    if(!d||!S.defines?.EYE_Y)return h;
    const k=S.clips[p.act]??S.clips.idle,row=k.row+Math.floor(k.frames*.5),at=4*(row*S.texture.image.width+3*S.rig.index.Head),ey=+S.defines.EYE_Y,ez=+S.defines.EYE_Z;
    const q=[0,1,2].map(r=>(d[at+4*r+1]*ey+d[at+4*r+2]*ez+d[at+4*r+3])*p.look.tall),s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    return {x:p.x+c*q[0]+s*q[2],y:p.y+q[1],z:p.z-s*q[0]+c*q[2],yaw:p.yaw};
  }
  // From behind him, to the Acropolis. He stands in the right of the frame.
  _rock(A){
    const to={x:-30,y:172,z:-20},d=Math.hypot(to.x-A.x,to.z-A.z),ux=(to.x-A.x)/d,uz=(to.z-A.z)/d;
    const c=this.spot,n=this.upright?.35:1.15,y=A.y-.12;
    return {eye:{x:c.x-ux*3.4+uz*n,y,z:c.z-uz*3.4-ux*n},aim:{x:c.x+ux*400,y:y+400*(to.y-y)/d-9,z:c.z+uz*400},focus:to,fov:this.upright?44:31};
  }
  // A white sheet held up, as it were: more of the sky's light in the shadows.
  light(on){
    if(on){this.lamp=0;this.lampOn=true;import('../living/folk.js').then(m=>{this.fill=m.talkFill})}
    else{this.lampOn=false;this.fill?.value.set(0,0,0,1)}
  }
  _lamp(dt){
    if(!this.lampOn||!this.fill)return;
    this.lamp=Math.min(1,this.lamp+dt*1.6);
    // A stop and a half under the sun, warm; never quite out, even at night.
    const sun=this.game.xp.engine.sunLight,h=this.game.xp.getHour(),k=this.lamp*Math.max(h>5.6&&h<18.6?.36:.9,(sun?.intensity??3)*.29)*(this.game.names[this.partner]?.who.sex==='women'?.6:1);
    // By a real lamp he needs less of it, and that little is the lamp's colour.
    const lit=this.game.lamps?.size&&(h<6.2||h>17.4);
    if(lit)this.fill.value.set(k*.30,k*.17,k*.075,-(this.lampSide??1));else this.fill.value.set(k*1.08,k*.93,k*.76,-(this.lampSide??1));
  }
  // One frame of those steps, soft at both ends. The walker is held: his speed is given to him here.
  _pace(dt){
    const a=this.pace;if(!a)return;const w=this.game.xp.walker,p=w.worldPos;a.t=Math.min(a.T,a.t+dt);
    const u=a.t/a.T,k=u*u*(3-2*u),v=6*u*(1-u)/a.T,held=Math.max(.2,1-14*dt);
    p.x=a.x+a.dx*k;p.z=a.z+a.dz*k;w._feetY=w._groundYAt(p.x,p.z);p.y=w._feetY+w.eyeHeight;
    w.velocity.set(a.dx*v/held,0,a.dz*v/held);w.meant=a.d*v;if(u>=1)this._halt();
  }
  _halt(){if(!this.pace)return;this.pace=null;const w=this.game.xp.walker;w.velocity.set(0,0,0);w.meant=0}
  // The share of a picture that near leaves would take, 0 to 1.
  _leaves(f){
    const o=this.game.xp.engine?.floatingOrigin;if(!o?.worldToLocalXZ)return 0;
    const c=this.scout??=new THREE.PerspectiveCamera(40,1,.1,50);c.fov=f.fov;c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();
    const [x,z]=o.worldToLocalXZ(f.eye.x,f.eye.z),[u,v]=o.worldToLocalXZ(f.aim.x,f.aim.z);c.position.set(x,f.eye.y,z);c.lookAt(u,f.aim.y,v);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();
    return fillOf(c);
  }
  _reach(a,b){return this.game.xp.collision.raycastCameraArm(a.x,a.y,a.z,b.x,b.y,b.z,.16)}
  _openSide(A,B){
    const try2=s=>{const f=this._frame('two',s,A,B),c=this._frame('lykos',s,A,B);return this._reach(f.aim,f.eye)*2+this._reach(c.aim,c.eye)-2*this._leaves(f)-this._leaves(c)};
    const l=try2(1),r=try2(-1);
    // With both sides open, keep the light on the faces.
    if(Math.abs(l-r)<.3){const a=(this.game.xp.getHour()-6)/12*Math.PI,s=-(B.z-A.z)*Math.cos(a)+(B.x-A.x)*Math.sin(a);if(Math.abs(s)>.15)return s>0?1:-1}
    return l>=r?1:-1;
  }
  /** turn: so many radians further round the face (or round the two of them) than usual. */
  _frame(kind,side,A,B,turn=0){
    const dx=B.x-A.x,dz=B.z-A.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,px=-uz*side,pz=ux*side,narrow=innerWidth/innerHeight<.9;
    const v=(x,y,z)=>({x,y,z});
    if(kind==='two'||kind==='wide'){
      // A tall man and a child, or one sitting: step back, and keep a hand's
      // breadth of air over the higher head.
      const high=Math.max(A.y,B.y),gap=Math.abs(A.y-B.y),r=(kind==='wide'?5.4:1.5+d*.75+gap*1.1)*(narrow?1.7:1);
      const m=v((A.x+B.x)/2,Math.max((A.y+B.y)/2-.16,high+.27-r*.27),(A.z+B.z)/2);
      const on=Math.cos(turn),by=.22+Math.sin(turn);
      return {eye:v(m.x+(px*on-ux*by)*r,m.y+(kind==='wide'?.55:.04),m.z+(pz*on-uz*by)*r),aim:v(m.x,m.y-(kind==='wide'?.42:.02),m.z),focus:m,fov:kind==='wide'?38:33};
    }
    const mine=kind==='lykos',S=mine?A:B,sx=mine?ux:-ux,sz=mine?uz:-uz;
    if(kind==='over'){
      // He shifts his weight from one leg to the other, and his head goes a hand's breadth with it: so much room there has to be between it and the other's face.
      const f=v(B.x,B.y-.05,B.z),o=narrow?.46:.70,t=narrow?.1:.20,k=narrow?.72:.58;
      return {eye:v(A.x-ux*k+px*o,Math.max(A.y,B.y)+.03,A.z-uz*k+pz*o),aim:v(f.x-px*t,f.y-.07,f.z-pz*t),focus:f,fov:37};
    }
    const alone=!this.partner,r=alone?1.7:1.32,a=(alone?.7:.42)+turn,c=Math.cos(a),s=Math.sin(a),f=v(S.x,S.y-.075,S.z);
    // A little off centre, looking into the empty half of the frame.
    const ex=S.x+(sx*c+px*s)*r,ez=S.z+(sz*c+pz*s)*r,shift=narrow?0:.13;
    return {eye:v(ex,S.y+.02,ez),aim:v(f.x+sx*shift*.9,f.y-(narrow?.09:.055),f.z+sz*shift*.9),focus:f,fov:narrow?42:34};
  }
  update(dt){
    if(!this.open)return;
    this.t+=dt;this.sinceCut+=dt;this._pace(dt);this.pour?.update(dt);
    // He has arrived. For the last moment of a pause the picture is not changed any more.
    if(this.later&&!this.pace&&!this._comes){const k=this.later;this.later=null;if(this.wait-this.t>1.1)this.shoot(k);else this.shot=k}
    this._watch(dt);
    // The next picture is taken at once: without it one picture of the city would come from behind him.
    if(this.t>this.wait){this._beat(this.script.next());if(!this.open)return}
    if(this.upright!==(innerWidth/innerHeight<.9))this.shoot(this.shot);
    // Bodies appear a frame after they are placed. Then the frame is taken again.
    if(!this.sure&&this.people.every(n=>!this.game.cast.has(n)||!this.game.cast.people||this.game.cast.people.get(n)?.p)){this.sure=true;this.side=0;this.frame=null;this.shoot(this.shot)}
    const f=this.frame,xp=this.game.xp;this._lamp(dt);if(!f)return;
    // The frame breathes: a slow push that nobody should notice.
    const k=xp.settings.motion==='off'?0:.035*ease(Math.min(1,this.sinceCut/9));
    const e=this.eye.set(mix(f.eye.x,f.aim.x,k),mix(f.eye.y,f.aim.y,k),mix(f.eye.z,f.aim.z,k));
    xp._place([e.x,e.y,e.z],[f.aim.x,f.aim.y,f.aim.z],f.fov);
    const u=xp.engine.post?.uniforms;
    if(u?.focusBlend){u.focusDistance.value=Math.max(.3,Math.hypot(e.x-f.focus.x,e.y-f.focus.y,e.z-f.focus.z));const soft=this.fixed?!!f.soft:!['wide','rock','herm'].includes(this.shot)&&this.kind!=='wide';u.focusBlend.value=soft?1:0;if(u.inspectionLens)u.inspectionLens.value=soft?.05:0}
  }

  // ---- input ----
  key(e){
    const c=e.code;if(e.repeat)return;
    if(this.beat?.kind==='choice'){
      const n=/^(?:Digit|Numpad)([1-9])$/.exec(c)?.[1];
      if(n)this.pick(n-1);
      else if(['ArrowDown','ArrowRight','KeyS','KeyD','Tab'].includes(c)&&!(c==='Tab'&&e.shiftKey))this.move(1);
      else if(['ArrowUp','ArrowLeft','KeyW','KeyA','Tab'].includes(c))this.move(-1);
      else if(['Enter','Space','KeyE'].includes(c))this.confirm();
      else return;
    }else if(['KeyE','Space','Enter','ArrowRight','KeyF'].includes(c))this.next();
    else if(c==='Escape')this.skip();
    else return;
    e.preventDefault();
  }
  move(n){const b=this.buttons;b[(b.indexOf(document.activeElement)+n+b.length)%b.length]?.focus()}
  confirm(){const b=this.buttons,i=b.indexOf(document.activeElement);this.pick(Math.max(0,i))}
  pad(act){
    if(this.beat?.kind==='choice'){if(act==='map_next')this.move(1);else if(act==='map_prev')this.move(-1);else if(act==='map_confirm')this.confirm()}
    else if(act==='map_confirm'||act==='map_next')this.next();
    else if(act==='close_modal')this.skip();
  }
}

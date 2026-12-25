// What can be done here. Everything that E can mean is weighed in one place:
// the people of the story, what his own life offers, a horse, a door, an
// object, a seat, a view, a label. One of them is named on the screen, and E
// does it. E held, or R, opens the few other things that are possible.
// Below that, three quiet things themselves: looking at a view, sitting down
// while the day goes by, and looking closely at an object.
import {thumb} from './thumb.js';
import {h} from './experience.js';
import {keyName,meaning} from '../game/hero-controls.js';
import {screen} from '../life/hud/priority.js';
import {Chooser,others} from '../life/hud/choose.js';
import {cue} from '../life/hud/cues.js';
import {outlooks,outlookById} from '../data/outlooks.js';
import {objects} from '../data/objects.js';
import {publicPlaces,siteThings} from '../city/public-places.js';
import {summitSeats} from '../world/summit-votives.js';
import {seatFrame,seatLevels,seats as rows} from '../arch/kolonos-benches.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {heightAt} from '../world/athens_heightfield.js';
const plain=name=>name.replace(/^(The|A|An) /,m=>m.toLowerCase()),cap=t=>t[0].toUpperCase()+t.slice(1);
const doorName=n=>!n?'the door':/^(the|a) /i.test(n)?plain(n):'the door';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const yawOf=degrees=>-degrees*Math.PI/180;
const clock=x=>{const m=Math.round(x*60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};

// Every bench a visitor can use, with the way it faces.
let benches;
export function seats(){
  if(benches)return benches;
  const out=[...publicPlaces().benches.map(b=>[b.x,b.z,b.yaw]),...siteThings().filter(o=>o.trade==='siteBench').map(b=>[b.x,b.z,b.yaw]),
    ...summitSeats.map(b=>[b.x,b.z,b.ry??0])];
  // The stone rows below the temple of Hephaistos look over the square.
  const f=seatFrame(MONUMENTS_406BCE.hephaisteion),level=seatLevels(heightAt,f),yaw=Math.atan2(-f.up[0],-f.up[1]);
  for(let row=1;row<rows.rows;row++)for(let s=3;s<rows.length-2;s+=3.6)out.push([...f.at(s,row*rows.spacing),yaw,level(row,s)+.77]);
  return benches=out.map(([x,z,yaw,eye])=>({x,z,yaw,eye}));
}

const HOLD=.34;
// Let go of every key, but keep the mouse where it is.
const drop=w=>{if(w._dropKeys)w._dropKeys();else w.suspendInput();w.velocity?.set?.(0,0,0)};
// Somebody on the other side of a house wall is nobody to talk to. Whoever the
// story sends him to is never held back by this: better a word through a wall
// than an errand that cannot go on.
const PEOPLE=/^(greet|ask|meet|book|dues|tour):/;
export function walled(xp,o,at){
  if(o.errand||!PEOPLE.test(o.id)||!xp.collision?.raycastCameraArm)return false;
  const {x,y,z}=xp.walker.worldPos,dx=at[0]-x,dz=at[1]-z,d=Math.hypot(dx,dz);if(d<1.1)return false;
  // From his eyes toward the other's, and stopped short of him: he may lean on a wall himself.
  const k=(d-.6)/d;return xp.collision.raycastCameraArm(x,y,z,x+dx*k,y,z+dz*k,.04)<.985;
}
export class Moments{
  constructor(xp){
    this.xp=xp;this.near=null;this.view=null;this.seat=null;this.object=null;this.chooser=new Chooser();this.held=null;this.still=0;
    this.prompt=h('button.prompt',{hidden:true});
    // A finger that stays down asks for the other things, as a held key does.
    const off=thumb(this.prompt,()=>this.act(),{wait:()=>this.near?.more?.length>0,held:()=>this.choose(),ms:HOLD*1000});
    // A window that is left lets go of everything, and does nothing by it.
    addEventListener('blur',()=>{this.held=this.early=null;off();this.prompt.classList.remove('down')});
    this.nothing=h('i.nothing',{hidden:true,'aria-hidden':'true'});
    this.options=h('div.choice',{hidden:true,role:'menu','aria-label':'What else can be done'});
    this.words=h('div.view-words',{hidden:true,role:'status'});
    this.dayClock=h('div.day-clock',{hidden:true});
    xp.root.append(this.prompt,this.nothing,this.options,this.words,this.dayClock);
    // The list of benches is made behind the title, not at his first step.
    if(typeof document!=='undefined')(globalThis.requestIdleCallback??(f=>setTimeout(f,400)))(()=>{try{seats();this._warm=true}catch{}});
    // The walker asks here first. A door is still its own affair.
    const w=xp.walker,own=w.interact?.bind(w);if(own)w.interact=()=>{
      if(this.press())return;
      // The walker remembers a press too. One memory is enough, or a door would open and shut again.
      own();if(w._actBufferTimer>0)w._actBufferTimer=0;else this.early=null;
    };
  }

  // ---- what E means ----
  _gather(){
    const xp=this.xp,w=xp.walker,{x,z}=w.worldPos,d=w.lookDir,c=this.chooser;c.look(x,z,d.x,d.z);
    // The horse and the ladder both speak through the man: each is a thing of its own here.
    const his=w.hero?.offer,horse=his&&w.hero.horse?.offer===his;
    if(his)c.put(horse?{id:'horse',kind:'horse',text:his,name:'',act:()=>w.hero.act()}:{id:'climb',kind:'climb',sign:'ladder',text:his,name:'',act:()=>w.hero.act()},/ stand$/.test(his)?1.1:.45);
    if(w.hero?.horse?.ridden)return;
    xp.game?.offers((at,r,make,bias,round)=>c.see(at,r,()=>{const o=make();if(!o||walled(xp,o,at))return null;o.kind='game';return o},bias,round));
    if(!xp.game?.on)xp.herms?.offers((at,r,make,bias)=>c.see(at,r,()=>({...make(),kind:'game'}),bias));
    const learning=!xp.hint.hidden;
    // At arm's length the hand goes to the stone; its older card is for a look from further off.
    const hand=xp.herms?.within(x,z);
    for(const o of objects)if(!(hand&&o.id==='herm'))c.see(o.at,o.reach,()=>({id:'object:'+o.id,kind:'object',text:'Look closely',title:o.name,name:'',act:()=>this.openObject(o)}));
    if(!learning)for(const b of seats())if(Math.abs(b.x-x)<2.8&&Math.abs(b.z-z)<2.8)c.see([b.x,b.z],2.3,()=>({id:'seat:'+b.x+b.z,kind:'seat',text:'Sit down',name:'',act:()=>this.sit(b)}),-.15);
    if(!learning)for(const o of outlooks){const r=Math.hypot(o.at[0]-x,o.at[1]-z);if(r<o.r)c.put({id:'view:'+o.id,kind:'view',text:'Look at the view',name:'',act:()=>this.show(o)},1.5)}
    const t=this.target=w.getLookTarget();
    if(t?.kind==='door'&&t.dist<3.4)c.put({id:'door:'+t.id,kind:'door',text:t.isOpen?'Close':'Open',name:doorName(t.name),act:()=>this._door()},.25+t.dist/3.4*.6);
    // A name on the screen, or a long look at something, brings its label within reach.
    const p=this._label();if(p&&(!xp.arrival.hidden||this.still>1.6&&t?.kind==='landmark'))c.put(this._reading(p),2);
  }
  // While the name of a place is on the screen, its label is the one meant.
  // None on his own ground, and none for what a wall hides from him.
  _label(){const t=this.target,xp=this.xp;if(xp._own?.())return null;const p=!xp.arrival.hidden&&!xp.arrival.classList.contains('out')&&xp.near||(t?.kind==='landmark'&&xp.labelFor(t))||xp.near;return p&&(!xp.sees||xp.sees(p))?p:null}
  _reading(p){return {id:'label',kind:'label',text:'Read the label',title:p.name,name:'',act:()=>this.xp.openLabel(p)}}
  _door(){const w=this.xp.walker;this.passing=true;try{w._onInteract?.(w.worldPos,w.lookDir)}finally{this.passing=false}}
  // Some eight times a second while he walks.
  notice(){
    const xp=this.xp,w=xp.walker,v=w.velocity;
    this.still=v&&Math.hypot(v.x,v.z)>.25?0:this.still+.1;
    if(this.object||this.seat||this.choosing||xp.labelPlace)this.near=this.chooser.now=null;
    else{this._gather();this.near=this.chooser.pick(xp.t)}
    // Pressed a moment too early: it counts now.
    if(this.early!=null&&this.near){const ok=xp.t-this.early<=.12;this.early=null;if(ok)return void this.press()}
    if(xp.touch.on&&this.prompt.parentNode!==xp.touch.pad)xp.touch.pad.append(this.prompt);
    const n=screen.lull?null:this.near,dev=w.activeInputDevice==='gamepad'?'g':'k',key=n?n.id+n.text+n.name+(n.title??'')+dev+xp.touch.on:null;
    if(key===this.key)return;const other=this.key===null;this.key=key;
    if(!n){this.prompt.classList.add('gone');return}
    this.prompt.hidden=false;this.prompt.classList.remove('gone');
    this.prompt.replaceChildren(...[!xp.touch.on&&h('kbd',null,keyName(dev==='g'?'X':'E')),n.sign&&h('i.sign.'+n.sign,{'aria-hidden':'true'}),h('strong',null,n.text+(n.name?' '+n.name:'')),n.title&&h(n.kind==='label'?'span.place':'span',null,n.title),n.more?.length&&h('i.more',{'aria-label':'Hold for more'})].filter(Boolean));
    if(other&&!document.body.classList.contains('still')){this.prompt.classList.remove('in');void this.prompt.offsetWidth;this.prompt.classList.add('in')}
  }
  /** E went down. Things with more to them wait to see whether it is held. */
  press(){
    if(this.passing)return false;
    if(this.xp.t-(this.shut??-1)<.3)return true;
    if(this.view)return false;
    if(this.xp.labelPlace||this.object){this.xp.closeLabel();this.closeObject();return true}
    if(this.seat){this.stand();return true}
    // What is on the screen is what E does. With nothing there, he looks again at once.
    if(!this.near){this._gather();this.near=this.chooser.pick(this.xp.t)}
    const n=this.near;if(!n){this.early=this.xp.t;this.xp.game?.pressed?.();return false}
    if(n.more?.length&&this.xp.settings.holds!=='toggle'){this.held={t:0};this.prompt.classList.add('down');cue(this.xp.audio,'touch');return true}
    return this.act();
  }
  /** Heard, but there is nothing here: a short line that closes. */
  _nothing(){const e=this.nothing;e.hidden=false;e.classList.remove('in');void e.offsetWidth;e.classList.add('in');this.xp.walker.knock?.(0,.07,18)}
  _down(){const w=this.xp.walker;return w._codes?.has('KeyE')||w._codes?.has('KeyF')||!!w._prevPadButtons?.[w.pads?.act]}
  act(){
    const n=this.near;this.held=null;
    if(this.object)return this.closeObject(),true;
    if(!n)return false;
    this.prompt.hidden=true;this.prompt.classList.remove('down');this.key=null;this.near=this.chooser.now=null;
    cue(this.xp.audio,n.kind==='door'?'wood':'touch');this.xp.walker.knock?.(0,.22,28);
    n.act();return true;
  }

  /** In words, for looking about. */
  reachable(){const n=this.near;return [n&&n.text+(n.name?' '+n.name:'')+(n.title?': '+n.title:''),...others(n,this.chooser.within).map(o=>o.text)].filter(Boolean)}

  // ---- the other things ----
  /** R, or E held: at most five, to choose with keys, stick or finger. */
  choose(){
    const xp=this.xp;this.held=null;this.prompt.classList.remove('down');xp.coach?.did('more');if(xp.modal||xp.map.isOpen||!xp.walker.active||xp.walker.hero?.horse?.ridden)return false;
    if(!this.near)this._gather();
    const first=this.near,p=this._label(),g=xp.game;
    const list=others(first,this.chooser.within,[g?.on&&g.quests.tracked&&{text:g._boy&&!g._inside?'Ask Mikon the way':'Ask somebody the way',act:()=>g.ask()},g?.on&&g.quests.tracked&&g.quests.step(g.quests.tracked)?.skip&&{text:'Let the long road pass',act:()=>g.skipRoad()},p&&!xp.labelPlace&&this._reading(p)]);
    if(!list.length)return false;
    this.choosing=list;this.chosen=0;this.back=null;xp.mode='choice';drop(xp.walker);
    this.options.replaceChildren(h('small',null,first?.title??(first?.name?cap(first.name.replace(/^to /,'')):'Here')),...list.map((o,i)=>h('button',{role:'menuitem',onclick:()=>this.take(i),onpointerenter:()=>this._mark(i)},!xp.touch.on&&xp.walker.activeInputDevice!=='gamepad'&&h('kbd',null,i+1),o.text)));
    this.options.hidden=false;this.prompt.hidden=true;this.key=null;this._mark(0);cue(xp.audio,'cloth');return true;
  }
  _mark(i){const all=[...this.options.querySelectorAll('button')];this.chosen=(i+all.length)%all.length;all.forEach((b,k)=>b.classList.toggle('on',k===this.chosen));all[this.chosen].focus({preventScroll:true})}
  endChoice(){if(!this.choosing)return;this.choosing=null;this.shut=this.xp.t;this.options.hidden=true;if(this.xp.mode==='choice')this.xp.mode=null;document.activeElement?.blur?.();drop(this.xp.walker)}
  take(i){const o=this.choosing?.[i];if(!o)return;this.endChoice();cue(this.xp.audio,'touch');this.xp.walker.knock?.(0,.22,28);o.act()}
  choiceKey(e){
    const c=meaning(e.code),n=/^Digit([1-5])$/.exec(c)?.[1];if(e.repeat&&!/^Arrow/.test(c))return true;e.preventDefault?.();
    if(n)this.take(n-1);else if(c==='ArrowDown'||c==='KeyS'||c==='Tab')this._mark(this.chosen+1);else if(c==='ArrowUp'||c==='KeyW')this._mark(this.chosen-1);
    else if(['Enter','Space','KeyE'].includes(c))this.take(this.chosen);else if(['Escape','KeyR','KeyQ'].includes(c))this.endChoice();
    return true;
  }
  choicePad(act){if(act==='map_next')this._mark(this.chosen+1);else if(act==='map_prev')this._mark(this.chosen-1);else if(act==='map_confirm')this.take(this.chosen);else if(act==='close_modal'||act==='menu')this.endChoice();return true}

  // ---- a view, with moving light ----
  show(o,done){
    const xp=this.xp,w=xp.walker;
    if(typeof o==='string')o=outlookById.get(o);
    if(!o)return done?.();
    this.start={yaw:w.yaw,pitch:w.pitch};
    const near=Math.hypot(w.worldPos.x-o.at[0],w.worldPos.z-o.at[1])<o.r+2;
    xp.closeLabel();this.closeObject();
    const [[b0,p0]]=o.gaze;
    if(!near||done){xp.travel([...o.at,yawOf(b0),p0*Math.PI/180]);xp.setTime(o.hours[0]);this.cut=true}else this.cut=false;
    this.view=o;this.done=done;this.t=0;this.said=-1;this.from=xp.getHour();
    xp.mode='view';this.words.hidden=false;this.words.replaceChildren();
    xp.audio.pluck?.(1);
  }
  _view(dt){
    const o=this.view,xp=this.xp,w=xp.walker,still=xp.settings.motion==='off';
    if(xp.veil.hidden||xp.veil.classList.contains('lift'))this.t+=dt;
    const n=o.seconds,lead=this.cut?0:3.2,t=Math.max(0,this.t-lead),u=still?1:ease(t/n),[[b0,p0],[b1,p1]]=o.gaze;
    let yaw=yawOf(mix(b0,b1,u)),pitch=mix(p0,p1,u)*Math.PI/180,fov=mix(o.fov[0],o.fov[1],still?.5:u),rise=(still?0:ease(t/n*1.2))*o.rise;
    if(lead&&!still){ // turn from where the visitor was looking
      const k=ease(this.t/lead);yaw=this.start.yaw+wrap(yaw-this.start.yaw)*k;pitch=mix(this.start.pitch,pitch,k);fov=mix(w.baseFov,fov,k);
    }
    const span=((o.hours[1]-o.hours[0])+24)%24,to=o.hours[0];
    // From another hour the light comes round before the glide begins.
    if(!this.cut&&this.t<lead){const gap=((to-this.from+36)%24)-12;xp.setTime((this.from+gap*ease(this.t/lead)+24)%24)}
    else if(t<n+.2)xp.setTime((to+span*Math.min(1,t/n))%24);
    const y=w.worldPos.y+rise,c=Math.cos(pitch),x=w.worldPos.x,z=w.worldPos.z;
    xp._place([x,y,z],[x-Math.sin(yaw)*c*50,y+Math.sin(pitch)*50,z-Math.cos(yaw)*c*50],fov);
    w.yaw=yaw;w.pitch=pitch;
    const line=t>n*.52?1:t>1.2?0:-1;
    if(line!==this.said){this.said=line;if(line>=0)this.words.replaceChildren(h('p',null,o.words[line]),line?h('small',null,xp.touch.on?'Tap to go on':'Press any key to go on'):'')}
  }
  endView(){
    if(!this.view||this.t<.8)return;
    const xp=this.xp,done=this.done;this.view=this.done=null;this.words.hidden=true;xp.mode=null;
    const c=xp.engine.camera;c.fov=xp.walker.baseFov;c.updateProjectionMatrix();
    xp.walker._currentFov=xp.walker.baseFov;xp.here=null;this.key=null;done?.();
  }

  // ---- a seat ----
  sit(b){
    const xp=this.xp,w=xp.walker,c=Math.sin(b.yaw),s=Math.cos(b.yaw);
    this.seat={x:b.x+c*.1,z:b.z+s*.1,y:b.eye??w._groundYAt(b.x+c*.7,b.z+s*.7)+1.18,rate:0,hour:xp.getHour(),t:0,from:{x:w.worldPos.x,z:w.worldPos.z}};
    // Face the way the bench faces, or the open side if it stands at a wall.
    const yaw=Math.atan2(-c,-s);w.yaw=yaw;w.pitch=.02;
    this.dayClock.hidden=false;this.prompt.hidden=true;xp.audio.pluck?.(2);
  }
  stand(){if(!this.seat)return;this.seat=null;this.dayClock.hidden=true;this.key=null}
  _seat(dt){
    const s=this.seat,xp=this.xp,w=xp.walker;s.t+=dt;
    if(Math.hypot(w.worldPos.x-s.from.x,w.worldPos.z-s.from.z)>.25||!w.active)return this.stand();
    if(xp.modal||xp.map.isOpen||xp.story.open)return;
    // An hour of the day passes in about five seconds.
    s.rate+=(.2-s.rate)*Math.min(1,dt*.5);s.hour=(s.hour+s.rate*dt)%24;xp.setTime(s.hour);
    const o=xp.engine.floatingOrigin,c=xp.engine.camera,[x,z]=o.worldToLocalXZ(s.x,s.z),k=ease(s.t/.9);
    c.position.set(mix(c.position.x,x,k),mix(c.position.y,s.y,k),mix(c.position.z,z,k));
    const text=clock(s.hour);if(this.dayClock.dataset.t!==text){this.dayClock.dataset.t=text;this.dayClock.replaceChildren(h('strong',null,text),h('span',null,xp.touch.on?'Walk on to get up':'Take a step to get up'))}
  }

  // ---- an object ----
  openObject(o){
    const xp=this.xp,w=xp.walker,row=(name,text)=>h('div.about',null,h('h3',null,name),h('p',null,text));
    xp.closeLabel();xp.closeMenu();this.object=o;this.prompt.hidden=true;this.seen??=new Set();this.seen.add(o.id);
    const list=h('ul',null,...o.links.map(([t,u])=>h('li',null,h('a',{href:u,target:'_blank',rel:'noopener'},t))),...(o.cite??[]).map(t=>h('li',null,t)));
    xp.label.replaceChildren(h('header',null,h('h2',null,o.name),h('p.date',null,o.date)),row('What it is',o.is),row('What you see here',o.here),row('Where it is now',o.now),
      list.childElementCount?h('details',null,h('summary',null,'Sources'),list):'',
      h('footer',null,h('button',{onclick:()=>this.closeObject()},!xp.touch.on&&h('kbd',null,keyName(w.activeInputDevice==='gamepad'?'X':'E')),'Close')));
    xp.label.hidden=false;xp.label.scrollTop=0;xp.root.classList.add('reading-label');xp.arrival.hidden=true;w.releasePointerLock();
    // Turn to it, a little to one side so that the label does not hide it.
    const dx=o.at[0]-w.worldPos.x,dz=o.at[1]-w.worldPos.z,r=Math.max(.8,Math.hypot(dx,dz)),wide=innerWidth>820;
    const top=w._groundYAt(o.at[0],o.at[1]),eye=w.worldPos.y,ground=Number.isFinite(top)&&Math.abs(top-eye)<6?Math.min(top,eye-1.2):eye-1.6;
    const fov=o.fov??Math.max(24,Math.min(w.baseFov,2.6*Math.atan(Math.max(1.1,o.h*.75)/r)*57.3)),aspect=innerWidth/innerHeight,half=Math.atan(Math.tan(fov*Math.PI/360)*aspect);
    const covered=wide?xp.label.offsetWidth/innerWidth:0,side=Math.atan(Math.tan(half)*covered);
    this.turn={yaw:w.yaw,pitch:w.pitch,toYaw:Math.atan2(-dx,-dz)-side,toPitch:Math.atan2(ground+o.h-eye,r)-(wide?0:fov*.0052),fov:w._currentFov??w.baseFov,toFov:fov,t:0,last:null};
  }
  _object(dt){
    const xp=this.xp,w=xp.walker,o=this.object,q=this.turn;q.t+=dt;
    if(Math.hypot(o.at[0]-w.worldPos.x,o.at[1]-w.worldPos.z)>o.reach*1.5+3)return this.closeObject();
    const k=xp.settings.motion==='off'?1:ease(q.t/1.5);
    if(q.last&&(Math.abs(wrap(w.yaw-q.last[0]))>.004||Math.abs(w.pitch-q.last[1])>.004||Math.hypot(w.velocity.x,w.velocity.z)>.6))q.free=true;
    if(!q.free&&q.t<1.9){w.yaw=q.yaw+wrap(q.toYaw-q.yaw)*k;w.pitch=mix(q.pitch,q.toPitch,k);q.last=[w.yaw,w.pitch]}
    const c=xp.engine.camera;c.fov=mix(q.fov,q.toFov,k);c.updateProjectionMatrix();
  }
  closeObject(){
    if(!this.object)return false;
    this.object=null;this.key=null;const xp=this.xp,w=xp.walker,c=xp.engine.camera;xp.label.hidden=true;xp.root.classList.remove('reading-label');
    this.back={fov:c.fov,t:0};w.keys.clear?.();return true;
  }

  // Called each frame after the walker has placed the camera.
  update(dt){
    if(this.early!=null){if(this.xp.t-this.early>.12){this.early=null;this._nothing()}else if(!this.xp.modal&&!this.near){this._gather();if(this.chooser.pick(this.xp.t))this.notice()}}
    if(this.held){if(!this._down())this.act();else if((this.held.t+=dt)>HOLD)this.choose()||this.act()}
    if(this.view)return this._view(dt);
    if(this.seat)this._seat(dt);
    if(this.object)this._object(dt);
    else if(this.back){
      const b=this.back,c=this.xp.engine.camera,w=this.xp.walker;b.t+=dt;const k=ease(b.t/.6);
      c.fov=mix(b.fov,w._currentFov??w.baseFov,k);c.updateProjectionMatrix();if(k>=1)this.back=null;
    }
  }
}

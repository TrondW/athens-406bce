// Hints, for somebody who does not do the thing by himself. Whoever walks is
// never told how to walk. Eight words at the most, one at a time, and at most
// one new idea in ten minutes. What was done once is not taught again, in any
// later visit either.
import {h} from './h.js';
import {keyName} from '../game/hero-controls.js';
import {may,survey} from '../life/hud/priority.js';
import {on as hear} from '../game/bus.js';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),NEW=600,NEWS=new Set(['about','more','map','climb','satchel']);
export const words={
  move:{k:['W','A','S','D'],key:'walks',pad:'Left stick walks',touch:'Left thumb walks'},
  look:{key:'The mouse looks. Click first',pad:'Right stick looks',touch:'Right thumb looks'},
  run:{k:['Shift'],key:'runs',pad:['LB','runs'],touch:'Push further to run'},
  jump:{k:['Space'],key:'gets him over it',pad:['A','gets him over it'],touch:'Jump gets him over it'},
  ask:{k:['Z'],key:'asks the way',pad:['▲','asks the way'],touch:'Look about, and he can ask the way'},
  pass:{k:['R'],key:'and the long road can pass',pad:['▼','and the long road can pass'],touch:'Hold to let the road pass'},
  about:{k:['Q'],key:'held: look about you',pad:['RB','held: look about you'],touch:'Look about names what you see'},
  more:{k:['E'],key:'held: what else is possible',pad:['X','held: what else is possible'],touch:'Hold it for more'},
  climb:{k:['Space'],key:'pulls him up',pad:['A','pulls him up'],touch:'Jump pulls him up'},
  satchel:{k:['I'],key:'opens his satchel',pad:['◀','opens his satchel'],touch:'The satchel is at the top'},
  map:{k:['N'],key:'opens his map',pad:['Start','opens his map'],touch:'The map is at the top'},
};
export class Coach{
  constructor(xp){this.xp=xp;this.now=null;this.t=0;this.from=null;this.last=-NEW;this.stuck=0;this.best=Infinity;this.still=0;this.turned=0;this.many=0;this.wants=null;
    hear('climb',()=>this.did('climb'));hear('satchel',()=>this.did('satchel'));
    // The first thing he pays for goes into the satchel; that is the moment to say where it is.
    hear('life:coin',d=>{if(d?.by<0&&!this.has('satchel'))this.wants={id:'satchel',until:this.xp.t+90}})}
  has(id){return !!this.xp.settings.taught?.[id]}
  did(id){if(this.now?.id===id)this.end();if(this.has(id))return;const x=this.xp;x.set('taught',{...x.settings.taught,[id]:true})}
  begin(){const w=this.xp.walker;this.from={x:w.worldPos.x,z:w.worldPos.z,yaw:w.yaw,t:this.xp.t};this.last=Math.max(this.last,this.xp.t-NEW+120)}
  show(){
    const n=this.now,x=this.xp;if(!n)return;const w=words[n.id],pad=x.walker.activeInputDevice==='gamepad',touch=x.touch.on;
    const kbd=k=>h('kbd',null,keyName(k));
    x.hint.replaceChildren(...(touch?[w.touch]:pad?[].concat(w.pad).map((t,i,a)=>a.length>1&&!i?kbd(t):t):[...(w.k??[]).map(kbd),w.key]));x.hint.hidden=false;
  }
  /** Something of more weight has come up. The lesson goes, and is said again another time. */
  rest(){const id=this.now.id;this.end();if(this.offered===id)this.offered=null;if(NEWS.has(id)){const s={...this.xp.settings.taught};delete s[id];this.xp.set('taught',s);this.last=Math.min(this.last,this.xp.t-NEW+30)}}
  /** From the hero: is there something before him that he can pull himself up by? Rare enough to ask twice a second. */
  wall(){const e=this.xp.walker.hero;try{const l=e?._before?.();return !!l?.kind&&!l.barred}catch{return false}}
  end(){this.now=null;this.xp.hint.hidden=true}
  /** From elsewhere (climbing): a hint for what stands before him, once, if nothing else is said. */
  offer(id){
    const x=this.xp;if(!words[id]||this.now||this.has(id)||this.offered===id||!x.settings.hints||x.t-this.last<NEW||!may('lesson',survey(x),id==='climb'))return false;
    this.offered=id;this.last=x.t;this.say(id);return true;
  }
  say(id){this.now={id,t:this.xp.t};this.show()}
  // Four times a second while he walks.
  notice(){
    const x=this.xp,w=x.walker,f=this.from,p=w.worldPos,t=x.t;if(!x.visiting||!f)return;
    if(!x.settings.hints){if(this.now)this.end();return}
    const speed=Math.hypot(w.velocity.x,w.velocity.z),far=Math.hypot(p.x-f.x,p.z-f.z),g=x.game?.on?x.game:null;
    this.turned+=Math.abs(wrap(w.yaw-(this.yaw??w.yaw)));this.yaw=w.yaw;this.still=speed>.3?0:this.still+.25;
    if(far>3)this.did('move');if(this.turned>.9)this.did('look');if(speed>4.6)this.did('run');if(x.map.isOpen)this.did('map');if(x.about.on)this.did('about');
    // One voice at a time.
    const on=survey(x);
    if(this.now){if(on.whole||on.line||on.note||on.arrival||on.chase&&this.now.id!=='run')this.rest();else if(t-this.now.t>9)this.end();else if(this.now.id==='climb'&&!this.wall())this.rest();return}
    if(on.whole||on.line||on.note||on.arrival||on.voice)return;
    const age=t-f.t;
    if(!this.has('move')&&this.still>=6)return this.say('move');
    if(this.has('move')&&!this.has('look')&&age>16&&this.saidLook!==f){this.saidLook=f;return this.say('look')}
    if(g?.chase&&!g.watch&&!this.has('run')&&(this.running=(this.running??0)+.25)>2.5&&!this.saidRun){this.saidRun=true;return this.say('run')}
    // Is he getting nearer to what is wanted? If not, for a good minute: somebody can be asked.
    const q=g?.quests.tracked,s=q&&g.quests.step(q);
    if(s!==this.step){this.step=s;this.best=Infinity;this.stuck=0}
    if(s?.at&&!g.way){const d=Math.hypot(s.at[0]-p.x,s.at[1]-p.z);if(d<this.best-2){this.best=d;this.stuck=0}else this.stuck+=.25;
      if(this.stuck>65&&t-(this.askedAt??-999)>180){this.askedAt=t;this.stuck=0;return this.say('ask')}}
    if(s?.skip&&far>40&&!this.has('more')&&this.passed!==s){this.passed=s;return this.say('pass')}
    // New ideas, seldom, and never while he runs after somebody.
    if(g?.chase)return;
    if(this.wants){if(t>this.wants.until||this.has(this.wants.id))this.wants=null;else if(this.offer(this.wants.id)){this.wants=null;return}}
    if(t-this.last<NEW)return;
    // A wall that he can get up, right in front of him, and he has stopped at it.
    if(!this.has('climb')&&this.still>=.5&&this.still<4&&this.wall())return void this.offer('climb');
    if(on.prompt&&!x.moments.near?.more?.length)return;
    const next=id=>{this.last=t;this.say(id);x.set('taught',{...x.settings.taught,[id]:true})};
    if(!this.has('about'))return next('about');
    if(!this.has('more')&&x.moments.near?.more?.length)return next('more');
    if(!this.has('map')&&(!g||g.quests.done('ashore')))return next('map');
  }
}

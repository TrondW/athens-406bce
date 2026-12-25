// The herms, for the story and for whoever walks freely: greeting one, the
// small card with what is cut into it, and going back to it from the map.
// The page has one of these (xp.herms); the plug-in beside it (index.js)
// speaks for it in his life.
import {h} from '../../ui/h.js';
import {cue} from '../hud/cues.js';
import {herms} from '../../data/herms.js';
import {hermById,GREET,box,greet,met,near,tell,called,cap} from './found.js';
import {plan,words,why,arrived,Trip} from './going.js';
import {closed} from '../gates/index.js';
const SLICE=5,SHOWN=7,READ=16,SEEN=3,FACE=1.74; // seconds he and the stone are seen together; the height of its face
const sheet=()=>{if(!globalThis.document?.head||document.querySelector('link[data-herms]'))return;const l=document.createElement('link');l.rel='stylesheet';l.dataset.herms='';l.href=new URL('./herms.css',import.meta.url).href;document.head.append(l)};
const GIFTS={fig:'Somebody has left a fig at his foot.',coin:'Half an obol lies at his foot.'};
const marks={attested:'Known.',inferred:'Argued.','game choice':'Ours.'};
export class Herms{
  constructor(xp){this.xp=xp;this.free=null;this.card=null;this.left=0;this.trip=null;this.thinking=null;this.found=null;sheet()}
  get life(){const g=this.xp.game;return g?.on?g.life:null}
  get own(){const l=this.life;return l?.byId.has('herms')?l.mine('herms'):(this.free??=box()).own}
  save(){if(this.life)this.life.host.save?.();else this.free?.save()}
  met(id){return met(this.own,id)}
  slot(){return this.life?.s.slot??0}

  // ---- in the street ----
  /** What can be done at the stone. see(at,reach,make,bias) */
  offers(see,more=()=>[]){
    if(this.trip)return;const p=this.xp.walker?.worldPos,o=p&&near(p.x,p.z,GREET+.6);if(!o)return;const at=[o.x+Math.sin(o.yaw)*.3,o.z+Math.cos(o.yaw)*.3];
    if(!this.met(o.id))see(at,GREET,()=>({id:'herm:'+o.id,text:'Greet',name:'Hermes',act:()=>this.greet(o)}),.8);
    else see(at,GREET,()=>({id:'herm:'+o.id,text:'Read',name:'the herm',more:more(o),act:()=>this.read(o)}),-.2);
  }
  /** Is there a stone within reach of his hand? */
  within(x,z){return !!near(x,z,GREET)}
  greet(o){
    const gift=this.life?.byId.get('herms')?.touched?.(this.life,o),first=greet(this.own,o.id,this.slot());this.xp.walker?.hero?.play?.('reach');
    cue(this.xp.audio,'pebble');cue(this.xp.audio,'leaves');
    this._card(o,[first?'Now on your map.':'',GIFTS[gift?.kind]??''].filter(Boolean).join(' '),SHOWN);if(this.xp.map)this.xp.map.dirty=true;this.save();this.onGreet?.(o,first);return first;
  }
  read(o){const gift=this.life?.byId.get('herms')?.touched?.(this.life,o);greet(this.own,o.id,this.slot());cue(this.xp.audio,'touch');this._card(o,GIFTS[gift?.kind]??'',READ,true);this.save();this.onGreet?.(o,false)}
  tell(id){if(tell(this.own,id)){this.save();return true}return false}
  _card(o,foot,long,all=false){
    this.sight?.end();this.sight=null;this.wish={o,t:0};
    const el=this.card??=this.xp.root.appendChild(h('div.herm-card',{hidden:true,role:'status'}));this.at=[o.x,o.z];this.left=long;
    el.replaceChildren(h('header',null,h('h2',null,cap(o.name)),h('small',{lang:'el'},o.greek)),h('p.cut',null,o.saying),...(all?[h('p',null,o.note),h('p.from',null,(marks[o.mark]??'')+' '+o.source+'.')]:[]),...(foot?[h('p.from',null,foot)]:[]));
    el.hidden=false;el.classList.remove('in');void el.offsetWidth;el.classList.add('in');
  }
  _rest(){if(this.card){this.card.hidden=true;this.card.classList.remove('in')}this.left=0}

  /** He and the stone side by side for a while. If he is still on his feet, as soon as he stands. */
  _regard(dt){
    const w=this.xp.walker,wish=this.wish;
    if(this.sight&&(this.sight.over||(this.seen+=dt)>SEEN||!(this.left>0))){this.sight.end();this.sight=null}
    if(!wish)return;
    if((wish.t+=dt)>1.2||this.trip||!(this.left>0)){this.wish=null;return}
    if(w?.axes?.some(v=>v)||(w?.hero?.now??9)>.15)return;
    const {o}=wish;this.wish=null;this.seen=0;this.sight=w.hero.regard?.({x:o.x,y:w._groundYAt(o.x,o.z)+FACE,z:o.z})??null;
  }

  /** The first herm he comes near in the story: one line, once in all his visits. */
  teach(p){
    const x=this.xp,g=x.game;if(x.coach?.has('herm')||!x.settings.hints||!g?.quests.done('ashore')||this.trip||g.chase||g.asideEl&&!g.asideEl.hidden)return;
    const o=near(p.x,p.z,7);if(!o||this.met(o.id))return;x.coach?.did('herm');g.aside('A herm. Greet it, and you will find your way back here from the map.',7);
  }
  /** One line on the sheet, the first time it is opened with a herm on it. */
  lesson(){const c=this.xp.coach;if(!c||c.has('hermMap')||!this.xp.settings.hints||!Object.keys(this.own.met).length)return '';c.did('hermMap');return 'Choose a herm on the sheet, and '+(this.life?'he goes':'you go')+' back to it on foot.'}
  /** Something said a little later, when the first answer has been heard. */
  saying(text){this.later={text,t:7}}

  // ---- on the map ----
  /** The signs for the sheet, the nearest first. */
  signs(){
    const p=this.xp.walker?.worldPos??{x:0,z:0},own=this.own,d=o=>Math.hypot(o.x-p.x,o.z-p.z);
    return herms.filter(o=>met(own,o.id)||own.told.includes(o.id)).sort((a,b)=>d(a)-d(b)).map(o=>{const told=!met(own,o.id);return {id:'herm-'+o.id,kind:'herm',herm:o,told,name:cap(o.name),greek:o.greek,at:[o.x,o.z],line:told?'There is said to be a herm here.':o.saying}});
  }
  /** Why not, or null. */
  why(o){return this.trip?'You are on your way.':why(this.xp,[o.x,o.z])}
  /** The way to a herm: the plan if it is ready, else null, and then onplan() is called. */
  plan(o){
    const p=this.xp.walker.worldPos,hour=this.xp.getHour(),f=this.found;
    if(f&&f.h===o&&Math.hypot(f.pts[0][0]-p.x,f.pts[0][1]-p.z)<3&&Math.abs(f.from-hour)<.05)return f;
    if(this.thinking?.o!==o){this.found=null;const life=this.life;this.thinking={o,work:plan({from:[p.x,p.z],hour,h:o,own:this.own,shut:q=>!!life&&closed(life,q),quests:this.xp.game?.on?this.xp.game.quests:null})}}
    return null;
  }
  words(p){return words(p,!!this.life&&!!this.xp.game.hero?.horse?.ridden)}
  _think(all=false){
    const t=this.thinking;if(!t)return;const end=performance.now()+SLICE;
    do{const r=t.work.next();if(r.done){this.found=r.value;this.thinking=null;this.onplan?.(r.value);return}}while(all||performance.now()<end);
  }
  /** Off he goes. False if he cannot. */
  go(o){
    if(this.why(o)||!this.met(o.id))return false;
    if(!this.plan(o))this._think(true);const p=this.found;if(!p||p.here)return false;
    cue(this.xp.audio,'cloth');this._rest();this.trip=new Trip(this.xp,p,{done:t=>this._there(t)});return true;
  }
  _there(t){
    const xp=this.xp,p=t.p,g=this.life&&xp.game;this.trip=null;this.found=null;this.last={held:t.held,ready:t.ready,halts:t.unseen?.halts,hours:p.hours,to:p.to.id??p.name};
    xp.map.setOpen(false);const line=arrived(p);
    if(g){const w=xp.walker.worldPos;g.life.notice?.({x:w.x,z:w.z,hour:xp.getHour()});if(line)g.aside?.(line,5)}else if(line)xp.toast?.(line,4);
    this.save();this.onThere?.(p);
  }
  /** Every frame, whether the map is open or not. */
  update(dt){
    if(this.thinking)this._think();
    if(this.trip)this.trip.update(dt);
    this._regard(dt);
    if(this.later&&(this.later.t-=dt)<=0){const g=this.xp.game,w=this.later;if(!g?.on||w.t<-20)this.later=null;else if(!g.holds?.size&&(!g.asideEl||g.asideEl.hidden)){this.later=null;g.aside(w.text,5)}}
    if(this.left>0){const p=this.xp.walker.worldPos;if((this.left-=dt)<=0||Math.hypot(p.x-this.at[0],p.z-this.at[1])>9)this._rest()}
  }
}
export {called};

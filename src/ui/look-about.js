// Q held, or Alt while he stands still: he looks about him. The names of what
// is near and far, the hour as a sun over a line, the day, what he is doing
// and what can be done here. Let go, and the view is empty again.
import {h} from './h.js';
import {visitable} from '../data/places.js';
import {heightAt} from '../world/athens_heightfield.js';
import {keyName} from '../game/hero-controls.js';
import {pile} from '../life/hud/coins.js';
import {say} from '../life/money.js';
import {moonOf,dayLine} from '../life/hud/moon.js';
import {touch} from '../life/hud/priority.js';
import {cue} from '../life/hud/cues.js';
import {night,oliveUp} from './look.js';
import {shown} from './papyrus.js';
import {distance} from './errand-map.js';
const HOLD=.22,PLACES=9,PEOPLE=5;
/** The parts of the day as people named them: nobody in the city counted hours. */
export const hourWords=x=>x<3.5?'Deep night':x<5?'Cock-crow':x<6.6?'First light':x<9?'Early':x<11.2?'When the market is full':x<12?'Before noon':x<13?'Noon':x<15.2?'After noon':x<17.4?'Late in the day':x<19?'Toward sunset':x<20.6?'Lamp-lighting':'Night';
/** Where the sun or the moon stands on its line: u from left to right, v above it. */
export function sunAt(hour,rise=5.6,set=18.7){
  const day=hour>=rise&&hour<=set,from=day?rise:set,long=day?set-rise:24-(set-rise),u=((hour-from+24)%24)/long;
  return {day,u,v:Math.sin(u*Math.PI)};
}
const walk=m=>m<70?'close by':m<160?'a minute away':Math.round(m*1.33/75)<60?Math.round(m*1.33/75)+' minutes on foot':'over an hour on foot';

export class LookAbout{
  constructor(xp){
    this.xp=xp;this.on=false;this.pressed=null;this.again=0;
    this.names=h('div.names');this.pool=Array.from({length:PLACES+PEOPLE},()=>{const el=h('span.name-far',{hidden:true},h('b'),h('i'));this.names.append(el);return {el,b:el.firstChild,i:el.lastChild,p:null}});
    this.sun=h('i.sun');this.when=h('p');this.day=h('small');
    this.doing=h('div.doing');this.here=h('div.here');
    this.el=h('div.about-you',{hidden:true},this.names,this.horizon=h('div.horizon',null,h('div.sky',null,this.sun),this.when,this.day),this.doing,this.here);
    xp.root.append(this.el);
    // Tapped, Q goes on doing what it did: past his other shoulder. So the
    // walker does not hear it; the choice between the two is made here.
    const mine=e=>e.code==='KeyQ'&&!e.metaKey&&!e.ctrlKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName);
    addEventListener('keydown',e=>{if(!mine(e)||!this._free())return;e.stopImmediatePropagation();if(!e.repeat)this._press()},true);
    addEventListener('keyup',e=>{if(mine(e)&&this.pressed){e.stopImmediatePropagation();this._release()}},true);
    addEventListener('blur',()=>{this.pressed=null;if(xp.settings.holds!=='toggle')this.hide()});
  }
  // Not while a scene, a page or a work has the screen: that comes before looking about.
  _free(){const x=this.xp,g=x.game?.on?x.game:null;return x.walker.active&&!x.modal&&!x.map.isOpen&&!x.story?.open&&!(g&&(g.life?.busy||g.talk?.open||g.holds?.size))}
  _press(){if(this.xp.settings.holds==='toggle')return this.toggle();this.pressed={t:0}}
  _release(){const p=this.pressed;this.pressed=null;if(this.on)this.hide();else if(p&&this.xp.walker.thirdPerson)this.xp.walker._shoulderSide*=-1}
  toggle(){this.on?this.hide():this.show()}
  show(){if(this.on||!this._free())return;this.on=true;this.el.hidden=false;this.xp.root.classList.add('about');this.again=0;this._choose();this._room();cue(this.xp.audio,'cloth')}
  // How low the hour and the day reach. Asked once when he begins to look, not in every frame.
  _room(){const b=this.horizon?.getBoundingClientRect?.();this.low=b?.height?b.bottom+8:118}
  hide(){if(!this.on)return;this.on=false;this.el.hidden=true;this.xp.root.classList.remove('about')}

  update(dt){
    const w=this.xp.walker,v=w.velocity,pad=!!w._prevPadButtons?.[w.lookPad];
    // The button on the gamepad, and Alt while he stands.
    if(pad!==!!this.padWas){this.padWas=pad;if(pad)this._press();else if(this.pressed)this._release()}
    const alt=!!w._codes?.has('AltLeft')&&this._free()&&Math.hypot(v?.x??0,v?.z??0)<.2;
    if(alt!==!!this.altWas){this.altWas=alt;if(alt)this.pressed={t:-.1,alt:true};else if(this.pressed?.alt){this.pressed=null;this.hide()}}
    if(this.pressed&&!this.on&&(this.pressed.t+=dt)>HOLD)this.show();
    if(!this.on)return;
    if(!this._free())return this.hide();
    if((this.again-=dt)<=0)this._choose();
    this._put(dt);
  }
  // Twice a second: which names, and the words.
  _choose(){
    this.again=.5;const xp=this.xp,w=xp.walker,{x,z}=w.worldPos,d=w.lookDir,l=Math.hypot(d.x,d.z)||1,g=xp.game?.on?xp.game:null,life=g?.life;
    const seen=[];
    for(const p of visitable){
      const dx=p.at[0]-x,dz=p.at[1]-z,r=Math.hypot(dx,dz);if(r<6||r>5200||(dx*d.x+dz*d.z)/l/r<.45||!xp.map.heard?.(p))continue;
      seen.push({name:p.name,far:walk(r),x:p.at[0],z:p.at[1],up:Math.min(16,5+r*.02),r,rank:r*(xp.map.wellKnown?.(p)?.45:1)});
    }
    seen.sort((a,b)=>a.rank-b.rank);const list=seen.slice(0,PLACES);
    if(g)for(const [id,s] of g.cast.people??[]){
      if(!s.p||id==='lykos')continue;const r=Math.hypot(s.p.x-x,s.p.z-z);if(r>32||r<.5)continue;
      const who=g._called(id),t=typeof who==='string'?who:who?.name;if(t)list.push({name:t[0].toUpperCase()+t.slice(1),far:'',x:s.p.x,z:s.p.z,y:s.p.y+2.05,r,person:true});
      if(list.length>=PLACES+PEOPLE)break;
    }
    // Each name keeps its own place in the pool, so that none changes hands while he looks.
    const left=new Map(list.map(p=>[p.name,p])),idle=[];
    for(const o of this.pool){const p=o.p&&left.get(o.p.name);if(p){left.delete(p.name);p.y??=o.p.y;this._fill(o,p)}else idle.push(o)}
    for(const p of left.values())this._fill(idle.shift(),p);
    for(const o of idle)if(o.p){o.p=null;o.el.hidden=true;o.lift=null}
    const hour=xp.getHour(),sun=sunAt(hour),date=life?.open?life.date:null;
    this.sun.className='sun'+(sun.day?'':' moon');this.sun.style.left=(sun.u*100).toFixed(1)+'%';this.sun.style.bottom=(sun.v*100).toFixed(1)+'%';
    if(!sun.day){const m=moonOf(date?.day??12),off=(m.grows?1:-1)*(1-m.lit)*15;this.sun.style.boxShadow=`inset ${(-off).toFixed(1)}px 0 ${oliveUp},0 0 0 1.5px ${night}`}else this.sun.style.boxShadow='';
    this.when.textContent=hourWords(hour);this.day.textContent=date?dayLine(date):'Late summer, 406 BCE';
    const q=g?.quests.tracked,s=q&&g.quests.step(q),now=g?.mark,purse=life&&(life.open||life.purse.obols>0)?life.purse.obols:null;
    this.doing.replaceChildren(...[s&&h('small',null,q.title),(s||now)&&h('p',null,s?.task??now.name),now&&h('span.far',null,distance(now,w.worldPos)),s?.where&&h('span',null,s.where),
      purse!==null&&h('div.purse',null,purse?pile(h,purse,7):'',h('span',null,purse?say(purse):'The purse is empty.')),
      life?.open&&life.s.fed<.5&&h('span',null,'He is hungry.')].filter(Boolean));
    const pad=w.activeInputDevice==='gamepad',can=xp.moments?.reachable()??[];
    this.here.replaceChildren(...(can.length?[h('small',null,'Here'),...can.slice(0,4).map(t=>h('p',null,t))]:[]),
      ...(xp.touch.on?[]:[h('span',null,h('kbd',null,keyName('N')),'Map ',h('kbd',null,pad?'▶':keyName('J')),'Journal ',g&&h('kbd',null,pad?'▲':keyName('Z')),g&&(g._boy&&!g._inside?'Ask Mikon':'Ask the way'))]));
  }
  _fill(o,p){
    if(!o)return;p.y??=Math.max(heightAt(p.x,p.z),0)+p.up;
    if(o.el.hidden)o.el.hidden=false;if(o.b.textContent!==p.name)o.b.textContent=p.name;if(o.i.textContent!==p.far)o.i.textContent=p.far;
    if(!!o.person!==!!p.person){o.person=!!p.person;o.el.classList.toggle('person',o.person)}if(o.p?.name!==p.name||o.size!==this.xp.settings.text){o.wide=null;o.size=this.xp.settings.text}o.p=p;
  }
  // How wide the words are, measured once each and without asking the page.
  _wide(p){
    const k=this.xp.settings.text,key=p.name+'|'+p.far+'|'+k+this.xp.settings.font+shown().tall,m=this.widths??=new Map();let w=m.get(key);
    if(w==null){const g=this.pen??=document.createElement('canvas').getContext('2d');const T=shown(),read=16*k*T.tall+'px '+T.read;g.font=p.person?read:'600 '+18*k+'px '+T.name;w=g.measureText(p.name).width*1.02+(p.person?16:20);g.font=read;if(p.far)w=Math.max(w,g.measureText(p.far).width*1.02+20);if(m.size>300)m.clear();m.set(key,w)}
    return w;
  }
  // Every frame: where they stand in the picture. Names that would lie on each
  // other are lifted clear; the lift glides, so that nothing jumps.
  _put(dt){
    const c=this.xp.engine.camera,o=this.xp.engine.floatingOrigin,v=this.v??=c.position.clone(),W=innerWidth,H=innerHeight,kept=this.kept??=[],size=this.xp.settings.text,top=this.low??118;let n=0;
    c.updateMatrixWorld();const ease=1-Math.exp(-dt*11);
    // People first, then places (LOOK in life/hud/priority.js). A name is tried against where
    // the others really stand in this frame, so also while they glide nothing lies on anything.
    for(let turn=0;turn<2;turn++)for(const q of this.pool){
      const p=q.p;if(!p||!!p.person!==!turn)continue;const [x,z]=o.worldToLocalXZ(p.x,p.z);v.set(x,p.y,z).project(c);
      const a=kept[n]??={u:0,y:0,w:0,t:0};a.w=q.wide??=this._wide(p);a.t=(p.far?46:22)*size;a.u=(v.x+1)*W/2;
      const own=Math.max(top+a.t/2,Math.min(H*.7,(1-v.y)*H/2));a.y=own;let out=v.z>1||a.u<a.w/2+8||a.u>W-a.w/2-8;
      if(!out)for(let k=0;k<n;k++)if(touch(kept[k],a)){a.y=kept[k].y-(kept[k].t+a.t)/2-5;k=-1;if(a.y-a.t/2<top-1){out=true;break}}
      if(!out){
        const lift=q.lift==null?own-a.y:q.lift+(own-a.y-q.lift)*ease,there=a.y;a.y=own-lift;
        for(let k=0;k<n;k++)if(touch(kept[k],a,1)){a.y=there;break}
        q.lift=own-a.y;n++;
      }else q.lift=null;
      if(q.out!==out){q.out=out;q.el.style.opacity=out?'0':'1'}
      if(out)continue;
      const put=`translate3d(${a.u.toFixed(1)}px,${a.y.toFixed(1)}px,0) translate(-50%,-50%)`;if(put!==q.put)q.el.style.transform=q.put=put;
    }
  }
}

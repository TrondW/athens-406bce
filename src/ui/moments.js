// Three quiet things to do: look at a view, sit down and let the day go by,
// and look closely at an object. The visitor's interface owns one of these
// and asks it each quarter second what is within reach.
import {h} from './experience.js';
import {outlooks,outlookById} from '../data/outlooks.js';
import {objects} from '../data/objects.js';
import {publicPlaces,siteThings} from '../city/public-places.js';
import {summitSeats} from '../world/summit-votives.js';
import {seatFrame,seatLevels,seats as rows} from '../arch/kolonos-benches.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {heightAt} from '../world/athens_heightfield.js';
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

export class Moments{
  constructor(xp){
    this.xp=xp;this.near=null;this.view=null;this.seat=null;this.object=null;
    this.prompt=h('button.prompt',{hidden:true,onclick:()=>this.act()});
    this.words=h('div.view-words',{hidden:true,role:'status'});
    this.dayClock=h('div.day-clock',{hidden:true});
    xp.root.append(this.prompt,this.words,this.dayClock);
  }
  // What could be done here: a thing in front of the eyes comes first.
  notice(){
    const xp=this.xp,w=xp.walker,{x,z}=w.worldPos,d=w.lookDir,l=Math.hypot(d.x,d.z)||1;let best=null,score=9;
    const offer=xp.game?.offer();
    if(offer)best={kind:'game',o:offer,text:offer.text,name:offer.name};
    else if(!this.object&&!this.seat){
      for(const o of objects){
        const dx=o.at[0]-x,dz=o.at[1]-z,r=Math.hypot(dx,dz);if(r>o.reach)continue;
        const off=Math.acos(Math.max(-1,Math.min(1,(dx*d.x+dz*d.z)/l/(r||1))));if(off>.62&&r>1.2)continue;
        const s=r/o.reach+off*1.6;if(s<score){score=s;best={kind:'object',o,text:'Look closely',name:o.name}}
      }
      const learning=!xp.hint.hidden;
      if(!best&&!learning)for(const b of seats()){
        const dx=b.x-x,dz=b.z-z,r=Math.hypot(dx,dz);if(r>2.3)continue;
        best={kind:'seat',o:b,text:'Sit down',name:'and let the day go by'};break;
      }
      if(!best&&!learning)for(const o of outlooks)if(Math.hypot(o.at[0]-x,o.at[1]-z)<o.r){best={kind:'view',o,text:'Look',name:o.name};break}
    }
    if(xp.touch.on&&this.prompt.parentNode!==xp.touch.pad)xp.touch.pad.append(this.prompt);
    const key=best&&best.kind+(best.o.id??best.o.x);
    if(key===this.key)return;this.key=key;this.near=best;
    this.prompt.hidden=!best;
    if(best)this.prompt.replaceChildren(...[!xp.touch.on&&h('kbd',null,best.kind==='game'?w.activeInputDevice==='gamepad'?'X':'E':w.activeInputDevice==='gamepad'?'▲':'X'),h('strong',null,best.text),h('span',null,best.name)].filter(Boolean));
  }
  act(){
    const n=this.near;
    if(this.object)return this.closeObject(),true;
    if(!n)return false;
    this.prompt.hidden=true;this.key=null;
    if(n.kind==='game'){this.near=null;return n.o.act(),true}
    if(n.kind==='object')this.openObject(n.o);else if(n.kind==='seat')this.sit(n.o);else this.show(n.o);
    return true;
  }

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
      h('footer',null,h('button',{onclick:()=>this.closeObject()},h('kbd',null,'X'),'Close')));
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
    if(this.view)return this._view(dt);
    if(this.seat)this._seat(dt);
    if(this.object)this._object(dt);
    else if(this.back){
      const b=this.back,c=this.xp.engine.camera,w=this.xp.walker;b.t+=dt;const k=ease(b.t/.6);
      c.fov=mix(b.fov,w._currentFov??w.baseFov,k);c.updateProjectionMatrix();if(k>=1)this.back=null;
    }
  }
}

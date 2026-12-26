// Named people of the story, standing among the townspeople and drawn with
// them, so they cost no extra draws. The interface is the one agreed for
// src/living/cast.js (place, remove, look, clip); when that exists and has
// put itself at window.__CAST, story-mode.js uses it instead.
import {makeLook} from '../living/folk-wardrobe.js';
import {lykosLook} from '../living/lykos.js';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const NEAR=125,FAR=150;

export class StoryCast{
  constructor({town=()=>globalThis.__FOLK,ground,player,facing}){
    Object.assign(this,{town,ground,player,facing});this.people=new Map();this.extras=new Set();
  }
  get folk(){return this.town()?.folk}
  get life(){return this.town()?.life}
  // who: see folk-wardrobe.js. ghost: drawn, but nobody bumps into them.
  place(id,{x,z,y=null,yaw=0,clip='idle',who={},things=[],ghost=false}){
    const old=this.people.get(id);
    if(old){Object.assign(old,{x,z,yaw,fixedY:y});if(old.p)Object.assign(old.p,{x,z,y:y??this.ground(x,z),yaw});this.clip(id,clip);return old}
    const s={id,x,z,yaw,fixedY:y,want:clip,who,things,ghost,p:null,path:null,watch:null};
    this.people.set(id,s);return s;
  }
  has(id){return this.people.has(id)}
  remove(id){const s=this.people.get(id);if(!s)return;this._drop(s);this.people.delete(id)}
  clear(){for(const id of [...this.people.keys()])this.remove(id)}
  // point: {x,y,z}, 'player', another id, or null.
  look(id,point){const s=this.people.get(id);if(s)s.watch=point}
  clip(id,name){
    const s=this.people.get(id);if(!s||s.want===name)return;s.want=name;
    if(s.p)this._act(s.p,name);
  }
  // Walk a line of points, then call back.
  walk(id,points,{pace=1.15,then}={}){const s=this.people.get(id);if(s){s.path={points:points.slice(),pace,then}}}
  // Go where the player goes, a few steps behind, along the same ground.
  follow(id,gap=2.4){const s=this.people.get(id);if(s&&!s.follow){s.follow={gap,trail:[]};s.path=null}}
  stay(id){const s=this.people.get(id);if(s?.follow){s.follow=null;s.path=null;if(s.p){s.x=s.p.x;s.z=s.p.z;s.p.rate=1;this._act(s.p,'idle')}}}
  _follow(s,p,dt,eye){
    const f=s.follow,t=f.trail,last=t.at(-1);
    if(!last||Math.hypot(last[0]-eye.x,last[1]-eye.z)>.45)t.push([eye.x,eye.z]);
    const d=Math.hypot(p.x-eye.x,p.z-eye.z);
    if(d>26){ // the player was carried somewhere else
      const y=this.facing?.()??0;p.x=s.x=eye.x+Math.sin(y)*2.2+Math.cos(y)*.8;p.z=s.z=eye.z+Math.cos(y)*2.2-Math.sin(y)*.8;p.y=this.ground(p.x,p.z);f.trail=[[eye.x,eye.z]];s.path=null;return;
    }
    while(t.length>1&&Math.hypot(t[0][0]-p.x,t[0][1]-p.z)<.5)t.shift();
    if(d>f.gap&&t.length){s.path??={points:[t.shift()],pace:1};s.path.pace=Math.min(7.2,.9+(d-f.gap)*1.5);if(s.path.points.length<2&&t.length>1)s.path.points.push(t.shift())}
    else if(s.path){s.path=null;p.rate=1;this._act(p,'idle')}
    if(!s.path)s.watch='player';
  }
  // The height of the eyes above the feet, for cameras.
  head(id){
    const s=this.people.get(id),l=s?.p?.look,tall=l?.tall??1,c=s?.want;
    return {x:s?.p?.x??s?.x,z:s?.p?.z??s?.z,y:(s?.p?.y??s?.fixedY??this.ground(s?.x,s?.z))+(c==='sit'?1.31:c==='squat'?.85:1.62)*tall,yaw:s?.p?.yaw??s?.yaw??0};
  }
  turn(id,x,z,k=1){
    const s=this.people.get(id);if(!s)return;const yaw=Math.atan2(x-(s.p?.x??s.x),z-(s.p?.z??s.z));
    if(k>=1){s.yaw=yaw;if(s.p)s.p.yaw=yaw}else s.turnTo=yaw;
  }

  _act(p,act){
    const clips=this.folk.sexes[p.look.sex].clips;if(!clips[act])act='idle';
    if(p.act===act)return;p.was=p.act;p.wasTime=p.time;p.mix=1;p.act=p.base=act;p.time=.3+(p.id.length*1.7)%2;
    p.sit=act==='sit'?1:0;p.seat=act==='sit';
  }
  _raise(s){
    const folk=this.folk,life=this.life;if(!folk||!life)return;
    const look=s.id==='lykos'?lykosLook(folk):makeLook(folk,{seed:7,...s.who}),act=folk.sexes[look.sex].clips[s.want]?s.want:'idle';
    const p=s.p={id:'story:'+s.id,look,x:s.x,z:s.z,y:s.fixedY??this.ground(s.x,s.z),yaw:s.yaw,shown:this.played!==s.id,act,was:act,base:act,time:1+(s.id.length*3.1)%4,wasTime:0,mix:0,walk:0,phase:0,
      pitch:0,lean:0,twist:0,gaze:0,sit:act==='sit'?1:0,seat:act==='sit',rest:0,wantGaze:0,wantPitch:0,eyes:0,watching:null,post:{talk:false,story:true},
      things:[...look.things,...s.things.map(t=>folk.thing(t,look.sex)).filter(Boolean)]};
    if(s.ghost){
      this.extras.add(p);
      if(!life.withStory){const all=life.everyone,extras=this.extras;life.withStory=true;life.everyone=eye=>{const list=all(eye);if(list.length>900)list.unshift(...extras);else for(const e of extras)list.push(e);return list}}  // a full theatre reaches the limit of folk.js: his own people first
    }else{
      // Whoever already stands on the spot makes room.
      for(const o of life.people)if(!o.walker&&!o.post?.story&&Math.hypot(o.x-p.x,o.z-p.z)<1.05)o.gone=true;
      life.people.push(p);
    }
  }
  _drop(s){if(!s.p)return;s.p.gone=true;this.extras.delete(s.p);s.p=null}

  update(dt){
    if(!this.life)return;
    dt=Math.min(dt,.1);const eye=this.player();
    for(const s of this.people.values()){
      // Whoever follows him comes along when he is carried across the map.
      if(s.follow&&!s.p&&Math.hypot(s.x-eye.x,s.z-eye.z)>26){const y=this.facing?.()??0;s.x=eye.x+Math.sin(y)*2.2+Math.cos(y)*.8;s.z=eye.z+Math.cos(y)*2.2-Math.sin(y)*.8;s.fixedY=null;s.follow.trail=[]}
      const d=Math.hypot(s.x-eye.x,s.z-eye.z);
      if(!s.p){if(d<NEAR)this._raise(s);if(!s.p)continue}
      else if(d>FAR&&!s.path){this._drop(s);continue}
      const p=s.p;
      if(s.follow)this._follow(s,p,dt,eye);
      if(s.path)this._walk(s,p,dt);
      else if(s.turnTo!=null){const a=wrap(s.turnTo-p.yaw),k=clamp(a,-2.4*dt,2.4*dt);p.yaw=wrap(p.yaw+k);s.yaw=p.yaw;if(Math.abs(a)<.02)s.turnTo=null}
      this._gaze(s,p,eye);
      if(s.ghost)this._still(p,dt);
    }
  }
  _gaze(s,p,eye){
    let w=s.watch;if(!w)return;
    if(w==='player')w=eye;
    else if(typeof w==='string'){const o=this.people.get(w)?.p;if(!o)return;w={x:o.x,z:o.z,y:o.y+(o.seat?1.25:1.62)*o.look.tall}}
    // The recorded movement may hold the head down or aside. Look past that,
    // so that eyes meet eyes.
    const S=this.folk.sexes[p.look.sex],k=S.clips[p.act]??S.clips.idle,u=p.time/k.seconds,row=k.row+Math.floor((k.loop?u-Math.floor(u):clamp(u,0,.999))*k.frames),d=S.texture.image.data;
    const at=4*(row*S.texture.image.width+3*S.rig.index.Head)+2,turn=clamp(Math.atan2(d[at],d[at+8]),-.9,.9),down=clamp(-Math.asin(clamp(d[at+4],-1,1)),-.6,.6);
    const n=Math.max(.6,Math.hypot(w.x-p.x,w.z-p.z)),mine=p.y+(p.seat?1.18:1.62)*p.look.tall,a=Math.atan2(w.x-p.x,w.z-p.z)-turn*.9,b=clamp(Math.atan2(mine-w.y,n)-down*.85,-.6,.6);
    p.watching={x:p.x+Math.sin(a)*n,z:p.z+Math.cos(a)*n,y:mine-Math.tan(b)*n-1.62,look:{tall:1}};
    p.eyes=1;
  }
  // The townspeople's own clock does this for everyone else.
  _still(p,dt){
    const c=this.folk.sexes[p.look.sex].clips[p.act];p.time+=dt;
    if(p.mix>0){p.wasTime+=dt;p.mix=Math.max(0,p.mix-dt/.5)}
    if(!c.loop&&p.time>c.seconds-.55){p.was=p.act;p.wasTime=p.time;p.mix=1;p.time=.02}
    const o=p.watching;let a=0,b=0;
    if(o&&o!=='visitor'){a=clamp(wrap(Math.atan2(o.x-p.x,o.z-p.z)-p.yaw),-1.2,1.2);b=clamp(Math.atan2(p.y-o.y+1.62*(p.look.tall-(o.look?.tall??1)),Math.max(.5,Math.hypot(o.x-p.x,o.z-p.z))),-.4,.5)}
    const k=1-Math.exp(-4*dt);p.wantGaze+=(a-p.wantGaze)*k;p.wantPitch+=(b-p.wantPitch)*k;p.twist=p.wantGaze*.26;p.gaze=p.wantGaze-p.twist;p.pitch=p.wantPitch;
  }
  _walk(s,p,dt){
    const {points,pace}=s.path,[x,z]=points[0],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),sex=this.folk.sexes[p.look.sex],run=pace>2.7&&sex.clips.run?'run':'walk';
    if(d<Math.max(.25,pace*.09)){
      points.shift();
      if(!points.length&&s.follow){s.path=null;return}
      if(!points.length){const then=s.path.then;s.path=null;p.rate=1;s.x=p.x;s.z=p.z;s.yaw=p.yaw;this._act(p,s.want==='walk'?'idle':s.want);if(p.act===run)this._act(p,'idle');then?.()}
      return;
    }
    const turn=wrap(Math.atan2(dx,dz)-p.yaw);p.yaw=wrap(p.yaw+clamp(turn*(4+pace),-2.6-pace,2.6+pace)*dt);
    const step=Math.min(d,pace*Math.max(.15,Math.cos(Math.min(1.4,Math.abs(turn))))*dt),clip=sex.clips[run];
    if(p.act!==run){p.was=p.act;p.wasTime=p.time;p.mix=1;p.act=run;p.rate=0}
    p.x+=Math.sin(p.yaw)*step;p.z+=Math.cos(p.yaw)*step;s.x=p.x;s.z=p.z;
    const y=this.ground(p.x,p.z);p.y+=clamp(y-p.y,-1.6*dt,1.6*dt);
    // The feet keep time with the ground; the crowd's clock adds nothing to a walk.
    p.time=(p.time+step/((run==='run'?sex.runSpeed??2.9:sex.speed)*p.look.tall))%clip.seconds;p.phase=p.time/clip.seconds;
  }
  // Nobody may stand between the lens and the person speaking.
  clearView(a,b,keep=[],near=[]){
    this.showAll();const life=this.life;if(!life)return;
    const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1,mine=new Set(keep.map(id=>this.people.get(id)?.p));this.hidden=[];
    for(const p of life.people){
      if(mine.has(p))continue;const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/l,0,1);
      if(Math.hypot(a.x+dx*t-p.x,a.z+dz*t-p.z)<(t<.15?1.0:.55)||near.some(n=>Math.hypot(n.x-p.x,n.z-p.z)<1.35)){p.shown=false;this.hidden.push(p)}
    }
  }
  showAll(){for(const p of this.hidden??[])p.shown=true;this.hidden=[]}
}

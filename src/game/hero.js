// Lykos, the visitor's own man in the city. This file joins the walking
// controller, the body, its movement and the camera, and offers game.hero.
// It is loaded after the first picture and never holds it up.
import {Vector3,Mesh,Quaternion} from 'three';
import {emit} from './bus.js';
import {HeroMotion} from './hero-motion.js';
import {FollowCamera} from './hero-camera.js';
import {SPEEDS,clamp,mix,smooth,wrap,running,uphill} from './hero-gait.js';
import {gestures} from './hero-gestures.js';
import {lookFrom,lookAway,watchLeaves} from './hero-fade.js';
import {Horse,WAITS} from './horse.js';
import {climbable} from './hero-ledges.js';
import {choose,loadMoves,over} from './hero-moves.js';

const ease=(k,dt)=>1-Math.exp(-k*dt);

export class Hero{
  constructor(walker,{collision=walker.collisionWorld}={}){
    this.kind='foot';this.walker=walker;this.world=collision;this.camera=new FollowCamera();
    this.locks=new Set();this.breath=1;this.winded=false;this.heading=0;this.now=0;this.grade=0;this.face=null;this.held=null;
    this.position={x:0,y:0,z:0};this.ms=0;this.vault=null;this.looked=9;this.room=9;this.side=0;this.squeeze=0;this.time=0;this.pass=0;
    walker.hero=this;
  }
  // ---- what the rest of the game uses ----
  get view(){return this.walker.thirdPerson?'third':'first'}
  setView(v){this.walker.setThirdPerson(v==='third');return this.view}
  get speed(){return this.vault?2:Math.hypot(this.walker.velocity.x,this.walker.velocity.z)}
  get yaw(){return this.leads?this.motion.yaw:this.walker.yaw+Math.PI}
  lock(reason='game'){this.locks.add(reason);this.walker._jumpBufferTimer=0}
  release(reason='game'){this.locks.delete(reason)}
  get locked(){return this.locks.size>0}
  faceTo(x,z){const p=this.walker.worldPos;this.face=Math.atan2(x-p.x,z-p.z)}
  /** Returns seconds, or 0 if there is no such gesture. */
  play(name){const g=gestures[name];if(!g||!this.motion)return 0;this.gesture={draw:g.draw,t:0,time:g.time,w:0};this.motion.act=name;return g.time}
  async hold(id){
    if(this.held){this.held.mesh.removeFromParent();this.held=null}
    if(!id||!this.body)return !id;
    const {load,hand}=await import('../living/film-loads.js'),{goodsMaterial}=await import('../world/house-fronts.js');
    if(!hand[id])return false;
    const mesh=new Mesh(load('hand',id),this.goods??=goodsMaterial());mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.userData.castShadow=true;mesh.name='hero-held';
    this.body.root.add(mesh);this.held={id,mesh};return true;
  }
  /** Get on a horse outside the walls, or take his rein inside. False if he is not here yet: then tell it, or wait. */
  mount(id){const k=this.horse;if(!k)return false;if(!k.body){k.load().catch(()=>{});return false}if(id)k.name=id[0].toUpperCase()+id.slice(1);return k.mount()}
  dismount(){return this.horse?.dismount()??false}
  /** Words for what E would do now, or null. */
  get offer(){return this.horse?.offer??null}
  /** E was pressed. True if it was for him. */
  act(){return this.horse?.act()??false}

  // ---- body ----
  /** group: where the city's own coordinates apply. */
  embody(body,group){
    this.body=body;this.motion=new HeroMotion(body.pose,body.clips,{scale:body.height,onStep:(side,speed,p)=>this._step(side,speed,p)});
    group.add(body.root);body.root.visible=false;this.appear();
    loadMoves().then(v=>this.learn(v)).catch(()=>{}); // without them he moves by hero-motion.js alone
  }
  learn(moves){this.moves=moves;this.motion.learn(moves)}
  get visible(){return !!this.body?.root.visible}
  get leads(){return !!this.motion&&this.walker.thirdPerson}
  appear(){
    if(!this.motion)return;
    const w=this.walker,p=w.worldPos;this.heading=w.yaw+Math.PI;this.now=0;this._drop();this.vault=null;this.face=null;
    this.motion.place(p.x,w._feetY,p.z,this.heading,(x,z)=>w._groundYAt(x,z));this.body.reset();this.camera.reset();
  }
  _step(side,speed,p){
    if(!this.leads||speed<.12)return;
    const w=this.walker,surface=w._surfaceTypeAt(p.x,p.z);
    emit('step',{surface,foot:side==='L'?'left':'right',speed});w._onFootstep?.(surface,speed>3.4,false);
  }

  // ---- movement ----
  /** want: {x,z direction, amount 0..1, run, sprint, walk, analog}. Returns the velocity for this frame. */
  steer(dt,want){
    if(this.horse?.ridden)return this.horse.steer(dt,want);
    const w=this.walker,out=this._v??={x:0,z:0},free=!this.locked;
    let amount=free?want.amount:0,top=0;
    if(amount>.05){
      top=w.isCrouching?SPEEDS.crouch:want.sprint?SPEEDS.sprint:want.run?SPEEDS.run:want.walk?SPEEDS.stroll:want.analog?mix(.7,SPEEDS.brisk,smooth(amount,.1,.95)):SPEEDS.brisk;
      if(want.slow)top=Math.min(top,want.slow);
      this.face=null;
    }
    // Breath lasts nine seconds of sprinting and comes back in seven.
    const now=Math.hypot(w.velocity.x,w.velocity.z);
    if(now>5.2)this.breath=Math.max(0,this.breath-dt/9);else this.breath=Math.min(1,this.breath+dt/(now>3?14:7));
    if(this.breath<=0)this.winded=true;else if(this.breath>.35)this.winded=false;
    if(this.winded)top=Math.min(top,SPEEDS.run*.9);
    // Leading: away from the horse only as far as the rope lets him.
    if(this.horse?.state==='led'){const k=this.horse,p=w.worldPos;if((p.x-k.x)*want.x+(p.z-k.z)*want.z>0)top*=k.rope}
    const x=w.worldPos.x,z=w.worldPos.z,sin=Math.sin(this.heading),cos=Math.cos(this.heading),up=(w._groundYAt(x+sin*.7,z+cos*.7)-w._groundYAt(x-sin*.5,z-cos*.5))/1.2;
    this.grade+=(clamp(up,-.8,.8)-this.grade)*ease(5,dt);top*=uphill(this.grade,top);
    if(!w._isGrounded){ // little can be changed in the air
      this._drop();
      const vx=w.velocity.x+(want.x*Math.max(top,now)-w.velocity.x)*(amount>.05?ease(1.6,dt):0),vz=w.velocity.z+(want.z*Math.max(top,now)-w.velocity.z)*(amount>.05?ease(1.6,dt):0);
      out.x=vx;out.z=vz;return out;
    }
    if(now>.05)this.heading=Math.atan2(w.velocity.x,w.velocity.z);
    if(amount<=.05||now<.05&&!this.cut)this.cut=null;
    if(amount>.05){
      let goal=Math.atan2(want.x,want.z);
      if(now<.35&&!this.cut)this.heading=goal;
      goal+=this._give(dt,goal,now);top=Math.min(top,this.room);
      if(this._recorded(dt,out,now,top,goal,want))return out;
      const gap=wrap(goal-this.heading),wide=Math.abs(gap);
      if(this.cut||wide>1.2&&now>1)return this._turnAbout(dt,goal,top,now,out);
      // The faster he goes the wider he turns.
      const rate=now<2?9:mix(6.5,3.4,smooth(now,2,6.5));
      top*=1-.45*smooth(wide,.5,2.1);
      this.heading+=clamp(gap,-rate*dt,rate*dt);
      // Until he faces that way he only shifts his weight, yet fast enough (over .22 m/s) for the body to start turning.
      if(now<.8)top=Math.max(Math.min(top,.3),top*mix(.12,1,smooth(Math.cos(wrap(goal-this.motion.yaw)),.2,.9)));
    }
    else if(this._recorded(dt,out,now,0,null,want))return out;
    const rate=top>now?mix(5.2,3.6,smooth(now,2,6)):amount>.05?6.5:mix(6.5,9,smooth(now,1.5,5)),speed=now+clamp(top-now,-rate*dt,rate*dt);
    out.x=Math.sin(this.heading)*speed;out.z=Math.cos(this.heading)*speed;return out;
  }

  /**
   * Setting off, and stopping from a run, go by the recorded moves: the weight
   * drops and he pushes off the new way. True if one is under way. Anything it cannot do (steps, a crowd, a thing in the way)
   * is left to the code after it. goal: where to, or null for standing still.
   */
  _recorded(dt,out,now,top,goal,want){
    const w=this.walker,m=this.motion;if(!this.moves||!this.leads)return false;
    const open=!w.isCrouching&&!this.vault&&this.face===null&&Math.abs(this.grade)<.14&&this.room>2.2&&this.horse?.state!=='led';
    let p=m.move;
    // They were recorded on level ground.
    const flat=(yaw,far)=>{const o=w.worldPos,y=w._feetY,a=Math.sin(yaw),b=Math.cos(yaw);for(let d=.35;d<=far;d+=.35)if(Math.abs(w._groundYAt(o.x+a*d,o.z+b*d)-y)>.05+.10*d)return false;return true};
    if(p){
      // What he wants has changed, or something is in the way.
      this.stuck=this.now<.45*now&&now>.8?(this.stuck??0)+dt:0;
      const off=goal===null?0:Math.abs(wrap(goal-p.goal));
      if(!open||this.stuck>.12||!flat(goal??this.heading,Math.min(2.6,p.reach+.3))||p.done||(goal===null)!==(p.act==='stop')||off>.8){this._drop();p=null}
      else if(goal!==null){const d=clamp(wrap(goal-p.goal),-5*dt,5*dt);p.goal+=d;p.turn+=d}
    }
    if(!p){
      if(!open||this.now<.6*now&&now>1)return false;
      const kind=v=>v<1.95?'walk':v<3.4?'jog':'run',yaw=m.yaw;let ask=null;
      if(goal===null){if(now>1.1&&m.cut<.15&&Math.abs(wrap(this.heading-yaw))<.4)ask={act:'stop',kind:kind(now),phase:m.phase}}
      else if(now<.12&&!m.moving&&top>1.2)ask={act:'start',kind:kind(top),gap:wrap(goal-yaw)};
      if(!ask||!(p=choose(this.moves,this.body.pose,ask)))return false;
      p.from(yaw,now,this.heading);if(!flat(goal??this.heading,Math.min(2.6,p.reach+.4))||now>1&&!flat(this.heading,.3*now+.35))return false;
      p.goal=goal??yaw;m.move=p;this.cut=null;
    }
    p.step(dt,top,out);const v=Math.hypot(out.x,out.z);if(v>.05)this.heading=Math.atan2(out.x,out.z);return true;
  }
  _drop(){if(this.motion?.move)this.motion.move=null}

  /**
   * Suddenly the other way, at speed: he sets a foot down ahead, sinks over it
   * and pushes himself off to the new side. The push is even, so his speed goes
   * over from the old to the new in a straight line, and the body turns as far
   * as the push has come. He may think better of it at any moment.
   */
  _turnAbout(dt,goal,top,now,out){
    const v=this.walker.velocity,m=this.motion,c=this.cut??={from:m.yaw,aim:goal,side:0,all:0,time:0,speed:now};
    // Another way again: the turn begins anew from where he faces now.
    if(Math.abs(wrap(goal-c.aim))>.7){c.from=m.yaw;c.aim=goal;c.side=c.all=c.time=0;c.speed=Math.max(now,c.speed*.7)}
    const dx=Math.sin(goal)*top-v.x,dz=Math.cos(goal)*top-v.z,left=Math.hypot(dx,dz)||1e-6,push=mix(9.5,13.5,smooth(c.speed,2,5));c.all=Math.max(c.all,left);c.time+=dt;
    // Right about he turns away from the foot that lands next; else the short way.
    let turn=wrap(goal-c.from);c.side||=Math.abs(turn)>2.7?-m.nextFoot:Math.sign(turn);if(turn*c.side<-.9)turn+=2*Math.PI*c.side;
    const k=Math.min(1,push*dt/left),u=clamp(1-(left-push*dt)/c.all);
    c.goal=c.from+turn;c.yaw=c.from+turn*mix(u,smooth(u),.5);
    out.x=v.x+dx*k;out.z=v.z+dz*k;
    if(k===1||c.time>1.4||Math.abs(wrap(Math.atan2(out.x,out.z)-goal))<.35&&Math.hypot(out.x,out.z)>.8*top)this.cut=null;
    return out;
  }

  // ---- among people ----
  /** Everyone within two metres and a half, in his own axes: ahead, side (left is +). */
  /** Where he is, for the people about him; with the horse's line if there is a horse. */
  get presence(){const p=this.walker.worldPos,o=this._here??={};o.x=p.x;o.y=p.y;o.z=p.z;o.horse=this.horse?.path??null;return o}
  _company(yaw){
    const p=this.walker.worldPos,s=Math.sin(yaw),c=Math.cos(yaw),out=[];
    for(const o of this.world?._collect(p.x-2.5,p.x+2.5,p.z-2.5,p.z+2.5)??[])if(o.tag==='person'){const dx=o.cx-p.x,dz=o.cz-p.z,d=Math.hypot(dx,dz);if(d<2.5)out.push({d,ahead:dx*s+dz*c,side:dx*c-dz*s,r:o.radius})}
    return out;
  }
  /** He slows, and goes a little to one side of whoever stands in the way. Returns the turn. */
  _give(dt,goal,now){
    const reach=1.1+.42*now;let turn=0,room=9,near=0;
    for(const o of this._company(goal)){
      if(o.d<1.9)near++;
      if(o.ahead<.1||o.ahead>reach||Math.abs(o.side)>.72+o.r-.24)continue;
      const close=1-o.ahead/reach,mid=1-smooth(Math.abs(o.side),.3,.72);
      if(!this.pass||Math.abs(o.side)>.25)this.pass=o.side>0?-1:1;
      if(this.time-(this.felt??-1)>.15){ // is there a wall on that side?
        this.felt=this.time;const p=this.walker.worldPos,s=Math.sin(goal),c=Math.cos(goal),free=k=>!this.world.resolveCapsule(p.x+s*.5+c*k*.6,p.z+c*.5-s*k*.6,this.walker._feetY,.28,1.6).hitCount;
        if(!free(this.pass)&&free(-this.pass))this.pass=-this.pass;
      }
      turn=clamp(turn+this.pass*(.25+.75*close)*mid,-.85,.85);room=Math.min(room,mix(.75,3.2,smooth(o.ahead-o.r,.35,reach)+(1-mid)*.5));
    }
    if(!turn)this.pass=0;if(near>2)room=Math.min(room,mix(2.6,1.35,smooth(near,2,6)));
    this.room+=(room-this.room)*ease(room<this.room?9:3,dt);this.side+=(turn-this.side)*ease(7,dt);return this.side;
  }
  /** The shoulder next to someone goes back, and he takes less room. */
  _shoulder(dt){
    let want=0;
    for(const o of this._company(this.motion.yaw))if(o.ahead>-.35&&o.ahead<1.05&&Math.abs(o.side)<1.0){const k=(1-smooth(o.d,.62,1.15))*Math.sign(o.side||1);if(Math.abs(k)>Math.abs(want))want=k}
    this.squeeze+=(want-this.squeeze)*ease(6,dt);this.motion.shoulder=this.squeeze;this.walker.playerRadius=.42-.13*Math.abs(this.squeeze);
  }

  // ---- over a wall, onto a ledge ----
  /** Something between knee and chest in front of him, or null. {barred:true} if it is there and he must leave it alone. */
  findLedge(){
    const w=this.walker,p=w.worldPos,y=w._feetY,yaw=this.now>.5||this.walker.velocity.lengthSq()>.2?this.heading:this.motion.yaw,sx=Math.sin(yaw),sz=Math.cos(yaw),reach=.62+.16*this.speed;
    const list=this.world?._collect(p.x-2.6,p.x+2.6,p.z-2.6,p.z+2.6).slice()??[];
    const top=(x,z)=>{
      let t=w._groundYAt(x,z),who=null;
      for(const c of list)if(!c.isPassable?.()&&c.minY<y+.6&&c.maxY>t&&!/^(person|horse)/.test(c.tag??'')&&within(c,x,z,0)){t=c.maxY;who=c}
      return [t,who];
    };
    let d0=0;for(let d=.20;d<=reach;d+=.05)if(top(p.x+sx*d,p.z+sz*d)[0]-y>.40){d0=d;break}
    if(!d0)return null;
    const [t,who]=top(p.x+sx*(d0+.04),p.z+sz*(d0+.04)),high=t-y;if(high>1.06)return null;
    if(who&&!climbable(who))return {barred:true};
    // How deep is it, and is there room beyond?
    let depth=0;while(depth<1.4&&top(p.x+sx*(d0+depth+.05),p.z+sz*(d0+depth+.05))[0]>t-.25)depth+=.05;
    for(let d=0;d<depth;d+=.1)if(top(p.x+sx*(d0+d),p.z+sz*(d0+d))[0]>t+.22)return null;
    const edge={x:p.x+sx*d0,y:t,z:p.z+sz*d0},free=(d,h)=>!this.world?.resolveCapsule(p.x+sx*d,p.z+sz*d,h,w.playerRadius*.8,1.6).hitCount;
    const land=d0+depth+.48,ground=w._groundYAt(p.x+sx*land,p.z+sz*land);
    // Never up on a wall behind which the ground falls away.
    for(const d of [.12,.48,.9])if(depth<1.4&&y-w._groundYAt(p.x+sx*(d0+depth+d),p.z+sz*(d0+depth+d))>.6)return {barred:true};
    const deep=depth>.62;
    if(!deep&&y-ground<.6&&ground-y<.4&&free(land,ground+.02))return {over:true,edge,yaw,top:t,x:p.x+sx*land,z:p.z+sz*land,y:ground,mid:d0+depth/2,length:land,time:clamp(.98-.05*this.speed+.1*high,.62,1.05)};
    const on=d0+Math.min(.42,Math.max(.12,depth*.6));
    if(depth>.28&&free(on,t+.02))return {over:false,edge,yaw,top:t,who,x:p.x+sx*on,z:p.z+sz*on,y:t,length:on,time:clamp(.55+.42*high-.03*this.speed,.55,1.0)};
    return null;
  }
  /** Jump was pressed. True if something else than a jump happens. */
  leap(){
    if(this.locked)return true;
    if(this.horse?.ridden){this.horse.dismount();return true}
    if(!this.leads||this.vault||!this.walker._isGrounded)return false;
    const l=this.findLedge();if(!l){emit('jump',{});return false}
    if(l.barred)return true; // nor does he hop up on it
    const p=this.walker.worldPos;this.vault={...l,u:0,sx:p.x,sy:this.walker._feetY,sz:p.z,speed:this.speed};this._drop();this.motion.feet.forEach(f=>{f.was=f.mode;f.mode='air'});emit('jump',{over:l.over,height:l.top-this.walker._feetY});
    if(l.over)this._swing(l,p);return true;
  }
  /** Over a wall on the run: one hand on it, the legs past at the side. From standing he climbs it as below. */
  _swing(l,p){
    const m=this.motion,{speed}=this.vault,d=Math.hypot(l.edge.x-p.x,l.edge.z-p.z),depth=2*(l.mid-d),yaw=l.yaw,far=l.length+.16;
    if(!this.moves||speed<.6||d<.4||Math.abs(wrap(yaw-m.yaw))>.6||this.world?.resolveCapsule(p.x+Math.sin(yaw)*far,p.z+Math.cos(yaw)*far,l.y+.02,this.walker.playerRadius*.8,1.6).hitCount)return;
    const move=over(this.moves,this.body.pose,{gap:wrap(yaw-m.yaw),phase:m.phase,speed,d,depth,high:l.top-this.walker._feetY});if(!move)return;
    m.move=move.from(m.yaw,speed);this.vault.move=move;move.top=l.top;this.vault.gone=0;for(const f of m.feet)f.anew=true;
    for(const f of m.feet)f.mode=f.was??'swing';
  }
  /** While he climbs, the hands and not the capsule decide where he is. */
  carry(dt){
    if(this.horse?.carry(dt))return true;
    const v=this.vault;if(!v)return false;
    const w=this.walker;
    if(v.move){
      // The way of the recorded move along the line to the wall; down or up to the ground beyond on the way over.
      const o=v.move.step(dt,0,this._w??={x:0,z:0}),s=Math.hypot(o.x,o.z);v.gone+=s*dt;v.u=v.move.t/v.move.move.time;
      const x=v.sx+Math.sin(v.yaw)*v.gone,z=v.sz+Math.cos(v.yaw)*v.gone,y=mix(v.sy,v.y,smooth(v.gone,v.mid,v.length));
      w.velocity.set(Math.sin(v.yaw)*s,0,Math.cos(v.yaw)*s);w.worldPos.set(x,y+w.eyeHeight,z);w._feetY=y;w._velY=0;w._isGrounded=true;this.heading=v.yaw;
      if(v.move.done||v.move.t>.93&&v.speed>3&&!this.locked){this.vault=null;this._drop();this.landed(.04)}
      return true;
    }
    v.u=Math.min(1,v.u+dt/v.time);const {u}=v;
    const go=v.over?mix(u,smooth(u),.45):smooth(u,.10,1),up=v.top+.03;
    let y;
    if(v.over)y=u<.5?mix(v.sy,up,Math.sin(Math.PI/2*smooth(u,.02,.5))):mix(up,v.y,Math.pow((u-.5)/.5,1.7));
    else y=mix(v.sy,up,smooth(u,.06,.80))+(v.y-up)*smooth(u,.8,1);
    const x=mix(v.sx,v.x,go),z=mix(v.sz,v.z,go);
    w.velocity.set(0,0,0);w.worldPos.set(x,y+w.eyeHeight,z);w._feetY=y;w._velY=0;w._isGrounded=true;this.heading=v.yaw;
    if(u>=1){
      if(v.who)w.perch=v.who;this.vault=null;
      const s=v.over?Math.min(v.speed,4.6)*.8:Math.min(v.speed,1.2);w.velocity.set(Math.sin(v.yaw)*s,0,Math.cos(v.yaw)*s);this.landed(v.over?.45:.06);
    }
    return true;
  }
  landed(height){
    if(!this.leads)return;
    this.motion.land(height);const w=this.walker,surface=w._surfaceTypeAt(w.worldPos.x,w.worldPos.z);
    emit('land',{height});w._onFootstep?.(surface,height>.4,true);
  }

  // ---- every frame, after the capsule has moved ----
  frame(dt){
    const w=this.walker,t0=performance.now(),p=w.worldPos,m=this.motion,b=this.body;this.looked+=dt;this.time+=dt;const riding=this.horse?.ridden||this.horse?.busy&&this.horse.stage==='leap';if(riding){this.squeeze=0;w.playerRadius=this.horse.girth(dt)}else if(dt>0)this._shoulder(dt);
    if(this._yaw!==w.yaw||this._pitch!==w.pitch){if(!this._own)this.looked=0;this._yaw=w.yaw;this._pitch=w.pitch}
    // The real speed, not the wished one, moves the legs.
    const moved=this._x===undefined?0:Math.hypot(p.x-this._x,p.z-this._z),real=dt>0?moved/dt:0,given=Math.hypot(w.velocity.x,w.velocity.z);
    const k=moved>3?0:given>.01?Math.min(1,real/given):0;this._x=p.x;this._z=p.z;
    if(moved>3)this.appear();
    const vx=w.velocity.x*k,vz=w.velocity.z*k;this.now=Math.hypot(vx,vz);
    const wading=smooth(w.seaLevel-w._feetY,.25,1.1);
    this._alone(dt,riding);
    if(this.gesture){
      const g=this.gesture;g.t+=dt;g.w=smooth(g.t,0,.28)*(1-smooth(g.t,g.time-.35,g.time));m.gesture=(pose)=>g.draw(pose,g.t/g.time,g.w,m);m.talking+=((g.draw===gestures.talk.draw||g.draw===gestures.listen.draw?g.w:0)-m.talking)*ease(8,dt);
      if(g.idle&&(this.now>.15||this.locked)&&g.t<g.time-.35)g.t=g.time-.35;
      if(g.t>=g.time||this.now>2){this.gesture=null;m.gesture=null;m.talking=0}
    }
    m.effort+=((clamp((1-this.breath)*1.1)*(1-.5*running(this.now)))-m.effort)*ease(2,dt);
    this.horse?.tick(dt);const ramp=riding?w._feetY:this._ramp(dt,vx,vz);
    if(riding)m.ride(dt,this.horse,[w.yaw+Math.PI,w.pitch]);
    else m.update(dt,{x:p.x,y:w._feetY,ramp,z:p.z,vx,vz,vy:w._velY,grounded:w._isGrounded,crouch:w.isCrouching,grade:this.grade,cut:this.cut,face:this.vault?this.vault.yaw:this.face,vault:this.vault,
      ground:(x,z)=>w._groundYAt(x,z),look:[w.yaw+Math.PI,w.pitch],wading});
    if(this.held)this._carryItem();
    if(this.horse?.state==='led')m.leadHand(this.horse);
    b.follow(dt,m);b.pose.write();
    b.root.position.set(m.x,m.y+.0095*b.height,m.z);b.root.rotation.y=m.yaw;this.horse?.hands();
    Object.assign(this.position,{x:p.x,y:w._feetY,z:p.z});

    const inside=w.getInteriorFloorY?.(p.x,p.z),high=riding?this.horse.u:0,nag=this.horse,o=this.camera.update(dt,{x:p.x,y:w._feetY+.62*high,ramp:ramp+.62*high,z:p.z,yaw:w.yaw,pitch:w.pitch,vx,vz,speed:this.now,crouch:m.crouch,height:b.height,world:this.world,
      ground:(x,z)=>w._groundYAt(x,z),ceiling:inside==null?null:inside+2.5,looked:this.looked,baseFov:w.baseFov,reduced:w.reducedMotion,align:this.align!==false&&w._recenterTargetYaw===null,
      ride:high?{u:high,v:nag.speed,a:nag.pace.a,spin:nag.spin,yaw:nag.yaw,tilt:nag.gait.tilt,dodge:nag.dodge??0,wide:w.engine.camera.aspect}:null});
    w.yaw+=o.push;w.pitch+=o.lift??0;this._yaw=w.yaw;this._pitch=w.pitch;
    const {engine}=w,[lx,lz]=engine.floatingOrigin.worldToLocalXZ(o.x,o.z),y=Math.max(o.y,w.seaLevel+.32);
    engine.camera.position.set(lx,y,lz);w.lookDir.set(o.dx,o.dy,o.dz);w.controls.target.set(lx+o.dx*8,y+o.dy*8,lz+o.dz*8);engine.camera.lookAt(w.controls.target);
    if(Math.abs(engine.camera.fov-o.fov)>.01){engine.camera.fov=w._currentFov=o.fov;engine.camera.updateProjectionMatrix()}
    // Pressed against a wall the lens is inside his head. Then he is not drawn.
    const [hx,hz]=engine.floatingOrigin.worldToLocalXZ(p.x,p.z);lookFrom(engine.camera.position,hx,w._feetY,hz,dt);watchLeaves(engine.camera,dt);
    b.root.visible=!this.away&&w.active&&Math.hypot(o.x-p.x,o.y-w._feetY-.62*high-1.55*b.height,o.z-p.z)>.62;
    this.ms+=(performance.now()-t0-this.ms)*.05;
  }
  /**
   * The height of the way under him: the mean of the ground over a stretch of a
   * good step before and behind him. Hips and camera go up a flight of
   * stairs on this line, as up a ramp, while the feet take the steps.
   */
  _ramp(dt,vx,vz){
    const w=this.walker,p=w.worldPos,y=w._feetY,v=Math.hypot(vx,vz);
    this.stairs=(this.stairs??0)+((v>.3&&w._isGrounded&&!this.vault?1:0)-(this.stairs??0))*ease(6,dt);
    if(this.stairs<.01)return y;
    if(v>.3){this.along??=[0,1];this.along[0]=vx/v;this.along[1]=vz/v}
    const [ax,az]=this.along??[0,1];let sum=0,all=0;
    for(const s of [-1,1]){
      let last=y;
      for(let i=1;i<=6;i++){
        const d=i*.13,g=w._groundYAt(p.x+ax*d*s,p.z+az*d*s),k=1-d/.91;
        // A wall, a drop or the edge of a terrace is not on his way.
        if(Math.abs(g-last)<.24)last=g;else if(Math.abs(g-last)>.45){sum+=last*k*(7-i);all+=k*(7-i);break}else last=g;
        sum+=last*k;all+=k;
      }
    }
    return y+((sum+y)/(all+1)-y)*this.stairs;
  }
  /**
   * Left standing he does something small now and then: looks about, settles
   * the strap of the bag, at midday wipes his brow. Any step ends it.
   */
  _alone(dt,riding){
    const free=!riding&&this.now<.05&&!this.gesture&&!this.held&&!this.locked&&this.face===null&&!this.vault&&this.motion.talking<.05&&!this.horse?.busy&&!this.walker.isCrouching&&this.walker._isGrounded;
    if(!free||this.looked<1){this.waits=free?Math.max(3,this.waits??7):7;return}
    if((this.waits=(this.waits??7)-dt)>0)return;
    const n=this.idles=(this.idles??0)+1,hour=this.walker.engine.dateSpec?.localSolarHour??9,hot=hour>11&&hour<15.5;
    const name=this.horse?.state==='led'?'about':(hot?['brow','about','bag']:['about','bag'])[(n-1)%(hot?3:2)];
    this.play(name);this.gesture.idle=true;this.waits=9+5*((n*.618)%1);
  }
  _carryItem(){
    const {mesh}=this.held,{pose}=this.body;pose.grip('R',.8);pose.hold('R',mesh.position);mesh.position.y-=.012;mesh.quaternion.copy(pose.Q('Pelvis')).multiply(_q.copy(pose.list[pose.at.Pelvis].Q0).invert());
  }
  /** When he is not drawn the horse still is. */
  apart(dt){if(this.horse){if(this.horse.ridden)this.horse.dismount(true);this.horse.tick(dt)}}
  hide(){if(this.body)this.body.root.visible=false;lookAway();this.walker.playerRadius=.42}
}
const _q=new Quaternion();
export const within=(c,x,z,pad=0)=>{
  const dx=x-c.cx,dz=z-c.cz;if(c.kind==='cyl')return dx*dx+dz*dz<=(c.radius+pad)**2;
  return Math.abs(dx*c.cosR-dz*c.sinR)<=c.halfW+pad&&Math.abs(dx*c.sinR+dz*c.cosR)<=c.halfD+pad;
};

/** Fetch and dress him, long before there is a city to stand in. */
let files=null,loading=null;
export function heroFiles(){return files??=import('./hero-body.js').then(m=>m.loadHeroBody()).catch(e=>{files=null;throw e})}

/** Put him into the running city. Safe to call twice; after a failure the next call tries again. */
export function loadHero({walker=globalThis.__WALKER,engine=globalThis.__ATHENS}={}){
  return loading??=(async()=>{
    const body=await heroFiles(),hero=new Hero(walker),game=globalThis.game??={};game.hero=hero;globalThis.__GAME??=game;
    hero.embody(body,engine.worldRoot);
    engine.movers?.add(visit=>{if(body.root.visible)visit('hero',hero.position.x,hero.position.y+.9,hero.position.z,.6,1.8)});
    // Shaders are made ready before he is first seen.
    // With the city's own light: a program for the bare materials would never be used.
    const parts=[];body.root.traverse(o=>{if(o.isMesh)parts.push(o)});
    if(engine.linkMeshes)try{await Promise.race([engine.linkMeshes(parts),new Promise(r=>setTimeout(r,15000))])}catch(e){console.warn('[hero] shaders',e)}
    else{body.root.visible=true;try{await Promise.race([engine.renderer.compileAsync?.(body.root,engine.camera,engine.scene),new Promise(r=>setTimeout(r,4000))])}catch{}}
    body.root.visible=!!hero.leads;
    hero.horse=new Horse(hero,engine.worldRoot);hero.horse.put(WAITS.x,WAITS.z,WAITS.yaw);
    engine.movers?.add(visit=>{const k=hero.horse;if(k.visible)visit('horse',k.x,k.gait.y+.8,k.z,1.2,1.7)});
    hero.ready=true;walker.heroArrived?.();
    globalThis.dispatchEvent?.(new Event('athens:hero'));
    return hero;
  })().catch(e=>{loading=null;throw e});
}
void Vector3;

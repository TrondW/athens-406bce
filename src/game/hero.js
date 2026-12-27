// Lykos, the visitor's own man in the city. This file joins the walking
// controller, the body, its movement and the camera, and offers game.hero.
// It is loaded after the first picture and never holds it up.
import {Vector3,Mesh,Quaternion} from 'three';
import {emit} from './bus.js';
import {smallGrips,cupEdges} from './hero-small-grips.js';
import {balanceDrop} from './hero-drop.js';
import {pressRing,pushDoor,ringGap,seatRing} from './hero-door-reach.js';
import {wallStep,leanOnWall} from './hero-wall-step.js';
import {HeroMotion,REACHUP} from './hero-motion.js';
import {FollowCamera,freeView} from './hero-camera.js';
import {Exchange,partner,stone} from './hero-talk.js';
import {Bedside} from './hero-bed.js';
import {SPEEDS,clamp,mix,smooth,wrap,running,uphill} from './hero-gait.js';
import {gestures,embrace} from './hero-gestures.js';
import {lookFrom,lookAway,watchLeaves} from './hero-fade.js';
import {bothHands,carryBoth} from './hero-carry.js';
import {Horse,WAITS} from './horse.js';
import {climbable,whose} from './hero-ledges.js';
import {inspectHands,swingHands,releaseStride} from './hero-handcraft.js';
import {clearHands} from './hero-hand-contact.js';
import {givesWay} from './hero-walls.js';
import {findHold} from './hero-climb.js';
import {Climb} from './hero-climb-body.js';
import {OnLadder,ladderAt} from './hero-ladder.js';
import {choose,loadMoves,over} from './hero-moves.js';
import {Swim} from './hero-swim.js';
import {HeroJolt} from './hero-jolt.js';
import {HeroScene} from './hero-scene.js';
import {light} from '../ui/fit.js';
import {windAt} from './hero-parts.js';
import {ALL,LADEN} from '../core/gl-movers.js';

const ease=(k,dt)=>1-Math.exp(-k*dt);
const HARD=13.5; // m/s2, the most his legs give
const GRIP=30,FADE=45,KEEP=12; // how fast a push grows, how fast it may fade at the end of a change of speed, and how firmly a speed is kept, a second

export class Hero{
  constructor(walker,{collision=walker.collisionWorld}={}){
    this.kind='foot';this.walker=walker;this.world=collision;this.camera=new FollowCamera();
    this.locks=new Set();this.breath=1;this.winded=false;this.heading=0;this.now=0;this.grade=0;this.face=null;this.held=null;
    this.position={x:0,y:0,z:0};this.ms=0;this.vault=null;this.looked=9;this.room=9;this.side=0;this.squeeze=0;this.time=0;this.pass=0;
    this.talks=[];this.bed=null;this.force={x:0,z:0};this.going=[0,0];this.aim=null; // what pushes him, m/s2, and the way he wants to go
    this.swim=new Swim(this);walker.hero=this;
  }
  // ---- what the rest of the game uses ----
  pushDoor(entry){return pushDoor(this,entry)}
  get view(){return this.walker.thirdPerson?'third':'first'}
  setView(v){this.walker.setThirdPerson(v==='third');return this.view}
  get speed(){return this.vault?this.vault.ladder||this.vault.climb?.resting?0:2:Math.hypot(this.walker.velocity.x,this.walker.velocity.z)}
  get yaw(){return this.leads?this.motion.yaw:this.walker.yaw+Math.PI}
  lock(reason='game'){this.locks.add(reason);this.walker._jumpBufferTimer=0}
  release(reason='game'){this.locks.delete(reason)}
  get locked(){return this.locks.size>0}
  faceTo(x,z){const p=this.walker.worldPos;this.face=Math.atan2(x-p.x,z-p.z)}
  /** V, or the wheel: in a small room the view is in his eyes by itself. Then it shows him for as long as he is there, and the next time his eyes. True if that was it. */
  other(){if(this.leads&&this.bed?.at>.5){this.bed.end();return true}return this.leads&&this.camera.other()}
  /**
   * He talks with somebody: he and the other turn to each other, and the lens steps aside so that both are seen (hero-talk.js).
   * who: somebody of the crowd, or the name of one of the cast. Returns {says('me'|'them'), end()}, or null.
   */
  converse(host,who){
    const o=this.motion&&partner(host,who);if(!o)return null;
    for(const t of this.talks)t.end();const t=new Exchange(this,o);this.talks.push(t);return t;
  }
  /** He greets a stone at {x,y,z}, its face: the lens steps aside as in a talk, until he moves or looks. Returns {end()}, or null. */
  regard(at){
    if(!this.motion||!this.leads||this.horse?.ridden||this.bed||this.vault||this.talks.some(t=>!t.over))return null;const t=new Exchange(this,stone(at));this.talks.push(t);return t;
  }
  /** He lies down here, or (seated) has slept here: see hero-bed.js. then() is called when he sits. False if this is not for him: first person, or on a horse. */
  rest(place,{seated=false,then=null}={}){
    if(!this.leads||!this.motion||this.horse?.ridden||this.vault||this.held)return false;const p=this.walker.worldPos;if(Math.hypot(p.x-place.stand[0],p.z-place.stand[1])>2.2)return false;
    if(this.bed&&!this.bed.done)this.bed.end(true);for(const t of this.talks)t.end();this.bed=new Bedside(this,place,{seated,then});return true;
  }
  /**
   * A scene of the story in which he sits, pours or works: he does what the `lykos` of this cast does, in his place (hero-scene.js). null: it is over.
   * works: he puts the bag down for it. False if he cannot, in first person or on a horse: then a townsman has to play him, as before.
   */
  plays(cast,{works=false}={}){
    const s=this.scene;if(s&&s.cast!==cast){this.scene=null;s.end()}
    if(!cast||!this.leads||this.horse?.ridden||this.vault||this.swim.on)return false;
    if(!this.scene){if(this.bed&&!this.bed.done)this.bed.end(true);for(const t of this.talks)t.end();this.gesture=null;this.motion.gesture=null;this.scene=new HeroScene(this,cast,{works})}return true;
  }
  /** Returns seconds, or 0 if there is no such gesture. */
  play(name){const g=gestures[name];if(!g||!this.motion)return 0;this.gesture={name,draw:g.draw,t:0,time:g.time,w:0};this.motion.act=name;return g.time}
  inspect(){
    if(this.gesture&&!this.gesture.idle||this.doorReach||!this.embodied||this.held||this.practice?.weight||this.vault||this.locked||this.now>.45)return false;
    if(this.inspection)this.inspection.done=true;
    else {this.waits=9;this.inspection={time:0,release:0,done:false}}
    return true;
  }
  async hold(id){
    if(this.held){this.held.mesh.removeFromParent();this.held=null}
    if(!id||!this.body)return !id;
    const {load,hand,both}=await import('../living/film-loads.js'),{goodsMaterial}=await import('../world/house-fronts.js');
    if(!hand[id]&&!both[id])return false;
    const mesh=new Mesh(load(hand[id]?'hand':'both',id),this.goods??=goodsMaterial());mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.userData.castShadow=true;mesh.name='hero-held';mesh.userData.load=id;
    this.body.root.add(mesh);this.held={id,mesh};return true;
  }
  /** Get on a horse outside the walls, or take his rein inside. False if he is not here yet: then tell it, or wait. */
  mount(id){const k=this.horse;if(!k)return false;if(!k.body){k.load().catch(()=>{});return false}if(id)k.name=id[0].toUpperCase()+id.slice(1);return k.mount()}
  dismount(){return this.horse?.dismount()??false}
  /** Words for what E would do now, or null. */
  get offer(){return this.horse?.offer??this._words()}
  /** E was pressed. True if it was for him. */
  act(){return this.horse?.act()||this._reach()}

  // ---- body ----
  /** group: where the city's own coordinates apply. */
  embody(body,group){
    this.body=body;this.motion=new HeroMotion(body.pose,body.clips,{scale:body.height,onStep:(side,speed,p)=>this._step(side,speed,p)});
    this.motion.jolt=new HeroJolt(this);this.motion.wind={x:0,z:0};
    this.motion.breathes=()=>body.face?.act?.breath??null; // one breath for mouth, breast and stoop
    group.add(body.root);body.root.visible=false;this.appear();
    loadMoves().then(v=>this.learn(v)).catch(()=>{}); // without them he moves by hero-motion.js alone
  }
  learn(moves){this.moves=moves;this.motion.learn(moves)}
  get visible(){return !!this.body?.root.visible}
  /** Does the lens look at him, and not out of his eyes? Then V, or the button on a touch screen, goes into them. */
  get seen(){return this.walker.thirdPerson&&this.leads&&(!this.camera.inEyes||this.bed?.at>.5)}
  get embodied(){
    const w=this.walker;
    return !!(this.motion&&w.eyeBody&&w.active&&!w.guided&&!w.thirdPerson);
  }
  get leads(){return !!this.motion&&(this.walker.thirdPerson||this.embodied)}
  // Take the horizon directly from input. Only the small translations of the
  // walking camera reach the lens. The offset stays inside the capsule.
  _eyes(dt,ramp){
    const w=this.walker,p=w.worldPos,h=w._head;
    // Let the lens ride the same line through the treads as the hips.
    // Only the ground height is filtered. A jump, a turn and the player's
    // crouch stay on their own clocks, and landing is still felt once.
    const foot=w._feetY;
    // Follow the legs through the bend instead of taking the initial
    // exponential drop of the collision viewpoint. Automatic clearance
    // under a low lintel still takes precedence.
    const stature=mix(w.standEyeHeight,w.crouchEyeHeight,clamp(this.motion.crouch));
    const eye=w.duck>.04?Math.min(stature,w.eyeHeight):stature;
    let level=foot;
    if(w._isGrounded&&!this.vault&&!this.swim.on&&Number.isFinite(ramp)){
      const before=this.eyeFloor;
      if(before!=null&&Math.abs(foot-before)<.38){
        const speed=Math.min(4,this.now);
        const aim=ramp+clamp(this.grade*speed*.074,-.115,.115);
        const rate=15+Math.max(0,speed-2)*4;
        const delta=before-aim,carry=this.eyeRise+rate*delta,damp=Math.exp(-rate*dt);
        level=aim+(delta+carry*dt)*damp;
        this.eyeRise=(this.eyeRise-carry*rate*dt)*damp;
      }else this.eyeRise=0;
      this.eyeFloor=level;
    }else this.eyeFloor=null;
    const down=smooth(-w.pitch,.28,1.21);
    const m=this.motion,chest=m.pose.P('Spine2'),a=m.yaw-w.yaw-Math.PI;
    const lean=(chest.z*Math.cos(a)-chest.x*Math.sin(a))*m.scale;
    const reach=Math.min(w.playerRadius-.085,.115+down*(.116+clamp(lean,0,.095)));
    const lift=m.jolt?.lift,load=lift?.now||lift?.off;
    const task=this.gesture?.name;
    const stooping=task==='pickup'||task==='take'||task==='fetch'||task==='drink'||task==='pay';
    const bow=(stooping||load&&!load.quick)&&!w.reducedMotion?clamp(1.57-m.pose.P('Head').y,0,.48):0;
    this.eyeBow=(this.eyeBow??0)+(bow-(this.eyeBow??0))*ease(16,dt);
    const nod=this.eyeBow*down*clamp((1.29+w.pitch)*2,0,.78);
    const drop=m.jolt?.drop;
    // Keep the horizon level. Share part of the knee compression with
    // the lens, overlapping the first few centimetres of impact response.
    const dip=drop&&drop.t<.68&&!w.reducedMotion&&!this.vault&&!this.swim.on?
      .235*drop.hard*smooth(drop.t,0,.152)*(1-smooth(drop.t,.152,.66)):0;
    const pitch=w.pitch-nod,cos=Math.cos(pitch);
    const run=w.reducedMotion?0:smooth(this.now,1.85,6.5);
    this.eyeFov=((this.eyeFov??66)-66-4*run)*Math.exp(-9*dt)+66+4*run;
    return {x:p.x+h.x-reach*Math.sin(w.yaw),y:level+eye+h.y-h.stairs-this.eyeBow-dip,z:p.z+h.z-reach*Math.cos(w.yaw),
      dx:-Math.sin(w.yaw)*cos,dy:Math.sin(pitch),dz:-Math.cos(w.yaw)*cos,cut:0,fov:this.eyeFov};
  }
  /** The way he looks when he is set down here: as he was told, but never at a wall in front of his nose. */
  clearView(x,y,z,yaw){return freeView(this.world,x,y+1.5,z,yaw)}
  /** cut: the picture begins anew, and the lens may choose its side. */
  appear(cut=true){
    if(!this.motion)return;
    const w=this.walker,p=w.worldPos;this.heading=w.yaw+Math.PI;this.now=0;this._drop();this.vault=null;this.bed?.end(true);this.bed=null;this.face=this.aim=null;this.force.x=this.force.z=0;for(const t of this.talks)t.end();this.talks.length=0;
    const j=this.motion.jolt;j?.drop?.forget();j?.lift?.forget();
    this.motion.place(p.x,w._feetY,p.z,this.heading,(x,z)=>w._groundYAt(x,z));this.body.reset();this.doorReach=null;this.wallStep=null;this.eyeFloor=null;this.camera.reset(cut);this.swim.reset();if(this.scene)this.scene.fresh=true;
  }
  _step(side,speed,p){
    if(!this.leads||speed<.12||this.swim.on)return;
    const w=this.walker,surface=w._surfaceTypeAt(p.x,p.z);if(surface==='water')this.swim.sea?.tread(p.x,p.z,speed,this.swim.s.depth);
    emit('step',{surface,foot:side==='L'?'left':'right',speed});w._onFootstep?.(surface,speed>3.4,false);
  }

  // ---- movement ----
  /** want: {x,z direction, amount 0..1, run, sprint, walk, analog}. Returns the velocity for this frame. */
  steer(dt,want){
    const w=this.walker,out=this._v??={x:0,z:0,mx:0,mz:0},free=!this.locked;out.mx=out.mz=undefined; // mx,mz: the mean over this step, where he goes on his own feet
    if(this.horse?.ridden)return this.horse.steer(dt,want);
    // On his way to a wall he was asked to climb: he keeps to it, unless he is sent elsewhere.
    if(this.soon>0&&free){const {go}=this;if(!(want.amount>.05)){go.run=this.now>2.4;want=go}else if(want.x*go.x+want.z*go.z<.5)this.soon=0}
    if(this.swim.step(dt,free?want:null))return this.swim.steer(dt,want,out);
    let amount=free?want.amount:0,top=0;
    if(amount>.05){
      top=w.isCrouching?SPEEDS.crouch:want.sprint?SPEEDS.sprint:want.run?SPEEDS.run:want.walk?SPEEDS.stroll:want.analog?mix(.7,SPEEDS.brisk,smooth(amount,.1,.95)):SPEEDS.brisk;
      if(this.embodied&&!w.isCrouching){
        // Stay in a walking gait on the keyboard. Keep the analogue jog,
        // and shorten steps crossing sideways or backing away from a wall.
        if(!want.sprint&&!want.run&&!want.walk&&!want.analog)top=1.80;
        const forward=-want.x*Math.sin(w.yaw)-want.z*Math.cos(w.yaw);
        top=Math.min(top,1.42+.56*smooth(forward,-1,0)+4.52*smooth(forward,0,.86));
      }
      if(want.slow&&!this.swim.s.depth)top=Math.min(top,want.slow);
      if(w.duck>.1)top=Math.min(top,mix(SPEEDS.sprint,SPEEDS.crouch,smooth(w.duck,.1,1))); // bent low nobody runs
      top=this.swim.walk(top,Math.atan2(want.x,want.z));this.face=null;
    }
    // Breath lasts nine seconds of sprinting and comes back in seven.
    const now=Math.hypot(w.velocity.x,w.velocity.z);
    if(now>5.2)this.breath=Math.max(0,this.breath-dt/9);else this.breath=Math.min(1,this.breath+dt/(now>3?14:7));
    if(this.breath<=0)this.winded=true;else if(this.breath>.35)this.winded=false;
    if(this.winded)top=Math.min(top,SPEEDS.run*.9);
    // Leading: away from the horse only as far as the rope lets him.
    if(this.horse?.state==='led'){const k=this.horse,p=w.worldPos;if((p.x-k.x)*want.x+(p.z-k.z)*want.z>0)top*=k.rope}
    const x=w.worldPos.x,z=w.worldPos.z,sin=Math.sin(this.heading),cos=Math.cos(this.heading),up=(w._groundYAt(x+sin*.7,z+cos*.7)-w._groundYAt(x-sin*.5,z-cos*.5))/1.2;
    // Running down steps he takes an eighth less than down a slope, and is that slow already where they begin: not on the level before them.
    const m=this.motion,c=m?.coming,near=m?.rush&&(!c||(c.x-x)*c.dx+(c.z-z)*c.dz<.55);this.stepped=(this.stepped??0)+((near?1:0)-(this.stepped??0))*ease(near?9:2.5,dt);
    this.wish=top;this.grade+=(clamp(up,-.8,.8)-this.grade)*ease(!near&&this.stepped>.05?2:5,dt);top*=uphill(this.grade,top)*(1-.14*this.stepped);
    if(!w._isGrounded){ // little can be changed in the air
      this._drop();this.aim=null;this.force.x=this.force.z=0;
      const vx=w.velocity.x+(want.x*Math.max(top,now)-w.velocity.x)*(amount>.05?ease(1.6,dt):0),vz=w.velocity.z+(want.z*Math.max(top,now)-w.velocity.z)*(amount>.05?ease(1.6,dt):0);
      out.x=vx;out.z=vz;return out;
    }
    if(now>.05)this.heading=Math.atan2(w.velocity.x,w.velocity.z);
    if(amount>.05){
      let goal=Math.atan2(want.x,want.z);if(now<.35)this.heading=goal;
      goal+=this._give(dt,goal,now);top=Math.min(top,this.room);this.going[0]=Math.sin(goal)*top;this.going[1]=Math.cos(goal)*top;
      const way=givesWay(this.world,x,z,w._feetY,this.going[0],this.going[1],w.playerRadius);
      if(way.x!==this.going[0]||way.z!==this.going[1]){top=Math.hypot(way.x,way.z);if(top>.08)goal=Math.atan2(way.x,way.z);else top=0}
      this.aim=goal;
      if(this._recorded(dt,out,now,top,goal,want))return out;
      return this._push(dt,goal,top,out);
    }
    this.aim=null;this.going[0]=this.going[1]=0;
    return this._recorded(dt,out,now,0,null,want)?out:this._push(dt,0,0,out);
  }
  /**
   * He is not steered, he pushes himself off the ground: his speed goes over to
   * the wished one by a force that legs can give, and the force itself grows and
   * fades within a tenth of a second. So the faster he goes the wider he turns,
   * at a corner he is slower, right about he brakes and sets off again, and all
   * angles between go by the same rule. Worked out in even small steps: a slow
   * machine gives the same way as a fast one.
   */
  _push(dt,goal,top,out){
    const v=this.walker.velocity,F=this.force,n=Math.max(1,Math.ceil(dt*120-1e-6)),h=dt/n,soft=1-Math.exp(-GRIP*h);let mx=0,mz=0;
    // He must face that way before he can stride out.
    const ready=top?smooth(Math.cos(wrap(goal-(this.motion?.yaw??goal))),-.6,.62):1;let vx=v.x,vz=v.z;
    // Who runs plants his foot harder in a turn than who walks.
    const hurry=smooth(top,2.6,4.4);
    // The view may have been turned a little further since the last step: the way he wants goes over to the new one evenly.
    const bend=top&&this.sought!=null?wrap(goal-this.sought):0,even=Math.abs(bend)<.5?bend:0;this.sought=top?goal:null;
    for(let i=0;i<n;i++){
      const way=goal-even*(1-(i+.5)/n),x=Math.sin(way)*top,z=Math.cos(way)*top;
      const ex=x-vx,ez=z-vz,l=Math.hypot(ex,ez),s=Math.hypot(vx,vz),along=s>.3?(ex*vx+ez*vz)/(l*s||1):1;
      // Speeding up straight ahead is less than what he can do against or across his way.
      let most=top?mix(mix(7.6+2.2*hurry,10.8+2.2*hurry,smooth(s,1.2,4.5)),mix(7.6+2*hurry,5.4,smooth(s,2,6)),smooth(along,.3,.95)):mix(5.2,8.6,smooth(s,1.6,5));
      if(ready<1)most*=mix(mix(.24,1,ready),1,smooth(s,.5,1.4));
      const k=l>1e-6?Math.min(most,Math.sqrt(2*FADE*l),KEEP*l)/l:0;
      F.x+=(ex*k-F.x)*soft;F.z+=(ez*k-F.z)*soft;
      const ux=vx,uz=vz;vx+=F.x*h;vz+=F.z*h;mx+=(ux+vx)/2;mz+=(uz+vz)/2;
      if(!top&&(vx*ux+vz*uz<=0||Math.hypot(vx,vz)<.012)){vx=vz=F.x=F.z=0;break}
    }
    out.x=vx;out.z=vz;out.mx=mx/n;out.mz=mz/n;return out;
  }

  /**
   * Setting off, and stopping from a run, go by the recorded moves: the weight
   * drops and he pushes off the new way. True if one is under way. Anything it cannot do (steps, a crowd, a thing in the way)
   * is left to the code after it. goal: where to, or null for standing still.
   */
  _recorded(dt,out,now,top,goal,want){
    const w=this.walker,m=this.motion;if(!this.moves||!this.leads)return false;
    const open=(!this.embodied||goal===null||Math.abs(wrap(goal-m.yaw))<.65)&&!w.isCrouching&&!this.vault&&this.face===null&&Math.abs(this.grade)<.14&&this.room>2.2&&this.horse?.state!=='led';
    let p=m.move;
    // They were recorded on level ground.
    const flat=(yaw,far)=>{const o=w.worldPos,y=w._feetY,a=Math.sin(yaw),b=Math.cos(yaw);for(let d=.35;d<=far;d+=.35)if(Math.abs(w._groundYAt(o.x+a*d,o.z+b*d)-y)>.05+.10*d)return false;return true};
    if(p){
      // What he wants has changed, or something is in the way.
      this.stuck=this.now<.45*now&&now>.8?(this.stuck??0)+dt:0;
      const off=goal===null?0:Math.abs(wrap(goal-p.goal));
      if(!open||this.stuck>.12||!flat(goal??this.heading,Math.min(2.6,p.reach+.3))||p.done||p.act==='start'&&top<.9||(goal===null)!==(p.act==='stop')||off>.8){this._drop();p=null}
      else if(goal!==null){const d=clamp(wrap(goal-p.goal),-5*dt,5*dt);p.goal+=d;p.turn+=d}
    }
    if(!p){
      if(!open||this.now<.6*now&&now>1)return false;
      const kind=v=>v<1.95?'walk':v<3.4?'jog':'run',yaw=m.yaw;let ask=null;
      if(goal===null){if(now>1.1&&m.cut<.15&&Math.abs(wrap(this.heading-yaw))<.4)ask={act:'stop',kind:kind(now),phase:m.phase}}
      else if(now<.12&&!m.moving&&top>1.2&&!m.feet.some(f=>f.mode==='step'&&(f.flew||f.goal&&Math.hypot(f.goal.x-f.P.x,f.goal.z-f.P.z)>.10)))ask={act:'start',kind:top<2.7?'walk':'run',gap:wrap(goal-yaw),top};
      if(!ask||!(p=choose(this.moves,this.body.pose,ask)))return false;
      p.from(yaw,now,this.heading);if(!flat(goal??this.heading,Math.min(2.6,p.reach+.4))||now>1&&!flat(this.heading,.3*now+.35))return false;
      p.goal=goal??yaw;m.move=p;
    }
    const {last}=p;p.step(dt,top,out);this._follow(dt,out,last??w.velocity);(p.last??={x:0,z:0});p.last.x=out.wx;p.last.z=out.wz;if(Math.hypot(out.x,out.z)>.05)this.heading=Math.atan2(out.x,out.z);return true;
  }
  /**
   * The recorded way, gone by his own legs: they push and brake no harder than
   * HARD, and the push itself grows and fades. The recording was made at one
   * speed; at another its first tenth of a second would throw him about.
   */
  _follow(dt,out,last){
    const F=this.force,v=this.walker.velocity,n=Math.max(1,Math.ceil(dt*240-1e-6)),h=dt/n,soft=1-Math.exp(-120*h),ax=(out.x-last.x)/dt,az=(out.z-last.z)/dt;let vx=v.x,vz=v.z,mx=0,mz=0;out.wx=out.x;out.wz=out.z;
    for(let i=0;i<n;i++){
      const u=(i+.5)/n,ex=last.x+(out.x-last.x)*u-vx,ez=last.z+(out.z-last.z)*u-vz;let gx=ax+ex*18,gz=az+ez*18;const l=Math.hypot(gx,gz);if(l>HARD){gx*=HARD/l;gz*=HARD/l}
      F.x+=(gx-F.x)*soft;F.z+=(gz-F.z)*soft;const ux=vx,uz=vz;vx+=F.x*h;vz+=F.z*h;mx+=(ux+vx)/2;mz+=(uz+vz)/2;
    }
    out.x=vx;out.z=vz;out.mx=mx/n;out.mz=mz/n;
  }
  _drop(){if(this.motion?.move)this.motion.move=null}

  // ---- among people ----
  /** Everyone within two metres and a half, in his own axes: ahead, side (left is +). */
  /** Where he is, for the people about him; with the horse's line if there is a horse. */
  get presence(){const p=this.walker.worldPos,o=this._here??={};o.x=p.x;o.y=p.y;o.z=p.z;o.horse=this.horse?.path??null;o.r=this.walker.playerRadius;o.busy=!!(this.locked||this.talks.length);return o}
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
      turn=clamp(turn+this.pass*(.10+.30*close)*mid,-.34,.34);room=Math.min(room,mix(1.7,5.2,smooth(o.ahead-o.r,.35,reach)+(1-mid)*.5)); // he goes a little aside; who is sent straight at somebody pushes him (jostle.js)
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
  findLedge(yaw=this._way()){
    const w=this.walker,p=w.worldPos,y=w._feetY,sx=Math.sin(yaw),sz=Math.cos(yaw),reach=.62+.16*this.speed;
    const list=this.world?._collect(p.x-2.6,p.x+2.6,p.z-2.6,p.z+2.6).slice()??[];
    const top=(x,z)=>{
      let t=w._groundYAt(x,z),who=null;
      for(const c of list)if(!c.isPassable?.()&&c.minY<y+.6&&c.maxY>t&&!/^(person|horse)/.test(c.tag??'')&&within(c,x,z,0)){t=c.maxY;who=c}
      return [t,who];
    };
    const least=this.speed<.8?.35:.40; // from a stand a leap does not carry him onto what is higher than that
    let d0=0;for(let d=.20;d<=reach;d+=.05)if(top(p.x+sx*d,p.z+sz*d)[0]-y>least){d0=d;break}
    if(!d0)return null;
    const [t,who]=top(p.x+sx*(d0+.04),p.z+sz*(d0+.04)),high=t-y;if(high>1.06)return null;
    if(who&&!climbable(who))return {barred:true,tag:who.tag,holy:whose(who)};
    // How deep is it, and is there room beyond?
    let depth=0;while(depth<1.4&&top(p.x+sx*(d0+depth+.05),p.z+sz*(d0+depth+.05))[0]>t-.25)depth+=.05;
    for(let d=0;d<depth;d+=.1)if(top(p.x+sx*(d0+d),p.z+sz*(d0+d))[0]>t+.22)return null;
    const edge={x:p.x+sx*d0,y:t,z:p.z+sz*d0},free=(d,h)=>!this.world?.resolveCapsule(p.x+sx*d,p.z+sz*d,h,w.playerRadius*.8,1.6).hitCount;
    const land=d0+depth+.48,ground=w._groundYAt(p.x+sx*land,p.z+sz*land);
    // Never up on a wall behind which the ground falls away.
    for(const d of [.12,.48,.9])if(depth<1.4&&y-w._groundYAt(p.x+sx*(d0+depth+d),p.z+sz*(d0+depth+d))>.6)return {barred:true,why:'deep'};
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
    if(this.swim.on)return this.swim.out(true);
    if(this._reach(true))return true;
    const l=this._before();
    if(!l){ // asked for a stride too early he goes on to the wall and up it from there
      const far=this.speed>1.2?this._hold(.40*this.speed):null;if(far&&!far.barred){this.soon=.7;this.go={x:Math.sin(far.yaw),z:Math.cos(far.yaw),amount:1};return true}
      this.wallStep=wallStep(this);
      emit('jump',{});return false;
    }
    if(l.barred){this._refuse(l);return true} // nor does he hop up on it
    if(l.kind){this._climb(l);return true}
    const p=this.walker.worldPos;this.vault={...l,u:0,sx:p.x,sy:this.walker._feetY,sz:p.z,speed:this.speed};this._drop();this.motion.feet.forEach(f=>{f.was=f.mode;f.mode='air'});emit('jump',{over:l.over,height:l.top-this.walker._feetY});
    if(l.over)this._swing(l,p);return true;
  }
  _way(){return this.now>.5||this.walker.velocity.lengthSq()>.2?this.heading:this.motion.yaw}
  /**
   * The ways he may mean, the likeliest first: where he goes or stands, where the
   * key points, and, when he stands, where the visitor looks. A body that slides
   * along a trunk or a wall has turned away from the very thing he is before.
   */
  _ways(){
    const w=this.walker,[right=0,on=0]=w.axes??[],sn=Math.sin(w.yaw),cs=Math.cos(w.yaw),out=[this._way()],add=a=>{if(Number.isFinite(a)&&Math.abs(wrap(a-this.motion.yaw))<1.75&&out.every(b=>Math.abs(wrap(a-b))>.2))out.push(a)};
    if(Math.hypot(right,on)>.4)add(Math.atan2(-sn*on+cs*right,-cs*on-sn*right));if(this.speed<1.6)add(w.yaw+Math.PI);return out;
  }
  /** What stands before him that he can get over or up on. A thing he must leave alone counts only where there is nothing better. */
  _before(){let no=null;for(const yaw of this._ways()){const l=this.findLedge(yaw)??this._hold(0,yaw);if(l&&!l.barred)return l;no??=l}return no}
  _hold(ahead=0,yaw=this._way()){return findHold(this.walker,this.world,yaw,this.speed,ahead)}
  /** He looks at it, lifts a hand, and leaves it. */
  _refuse(l){if(this.gesture?.draw!==gestures.barred.draw&&this.now<2)this.play('barred');emit('barred',{why:l.why??'rule',tag:l.tag??null,holy:l.holy??null})}
  /** Up with both hands: hero-climb.js knows the way, hero-climb-body.js draws it. */
  _climb(l){
    const w=this.walker,p=w.worldPos,v=w.velocity;this.gesture=null;this.motion.gesture=null;this.motion.talking=0;if(w.isCrouching)w.isCrouching=false;w.perch=null;
    this.vault={climb:new Climb(this.motion,l,[v.x,v.z],{x:p.x,y:w._feetY,z:p.z}),yaw:l.yaw,l};this._drop();
    this.motion.crouch=0;this.motion.ducks?.set(); // he comes up out of his crouch in the climb; left as it was it was still there at the end, and his hips dropped by 25 cm
    emit('climb',{kind:l.kind,height:l.high,tag:l.tag});
  }
  /** The next moment of a climb. The capsule follows his hips. */
  _climbing(dt){
    const w=this.walker,{climb:c,l}=this.vault,[right,on]=w.axes,sn=Math.sin(w.yaw),cs=Math.cos(w.yaw),into=(-sn*on+cs*right)*c.fx+(-cs*on-sn*right)*c.fz;
    if(c.resting){ // up in the tree: any wish to go is the wish to go down, once the keys that brought him up are free
      const ask=!this.locked&&Math.hypot(right,on)>.4,duck=w._jumpBufferTimer>0||w.isCrouching;if(!c.up){c.up=true;emit('climbed',{height:l.high})}
      if(!ask)c.free=true;w._jumpBufferTimer=0;w.isCrouching=false;if(ask&&c.free||duck)this._down(c);
    }
    // Pulled back before his weight is up, or told to duck, he lets go.
    if(!c.back&&!c.resting&&c.t<c.way.quit&&(w.isCrouching||into<-.5&&c.t>.12)){w.isCrouching=false;this.vault=null;w._isGrounded=false;w._coyoteTimer=0;w._velY=Math.min(0,c.root.vy);w.velocity.set(-c.fx*.7,0,-c.fz*.7);c.loose(this.motion);emit('climb:off',{});return false}
    const r=c.step(dt,this.embodied&&w._codes?.has('Space'));w.velocity.set(r.vx,0,r.vz);w.worldPos.set(r.x,r.y+w.eyeHeight,r.z);w._feetY=r.y;w._velY=0;w._isGrounded=true;this.heading=l.yaw;
    const {fall}=c.way;if(fall&&!c.down&&c.t>=fall.touch){c.down=true;const height=fall.drop+.05;emit('land',{height});w._onFootstep?.(w._surfaceTypeAt(r.x,r.z),height>.4,true);if(l.yard)emit('trespass',{x:r.x,z:r.z,house:l.yard})}
    if(!c.done)return true;
    this.vault=null;this._drop();const s=fall?fall.speed[1]:0,ahead=fall?.back??0,y=c.back?c.y0:l.y;w._feetY=y;w.worldPos.set(r.x+c.fx*ahead,y+w.eyeHeight,r.z+c.fz*ahead);w.velocity.set(c.fx*s,0,c.fz*s);
    if(l.kind==='up'&&l.who&&Math.abs(l.who.maxY-l.y)<.06)w.perch=l.who;c.leave(this.motion,(x,z)=>w._groundYAt(x,z));emit(c.back?'climb:off':'climbed',{height:l.high});return true;
  }
  // ---- ladders ----
  /** The ladder within his reach, or null. facing: only one he looks at. */
  _ladder(facing=false){
    const w=this.walker;if(!this.leads||this.locked||this.vault||!w._isGrounded||this.horse?.ridden||this.horse?.busy||this.horse?.state==='led')return null;
    return ladderAt(w.worldPos.x,w.worldPos.z,w._feetY,facing?this.motion.yaw:null);
  }
  /** Down from a tree, to where the trunk leaves him room to stand. */
  _down(c){const at=this._at??=new Vector3(),w=this.walker;c.descend(b=>{c.place(0,b,.03,at);return !this.world?.resolveCapsule(at.x,at.z,at.y,w.playerRadius+.01,1.6).hitCount})}
  _words(){
    const c=this.vault?.ladder;if(c)return c.mode==='go'&&c.auto!==-1?'Climb down':null;
    if(this.vault)return this.vault.climb?.resting?'Climb down':null;
    if(this.swim.on)return this.swim.out(false)?'Climb out':null;
    const l=this._ladder();return l?l.from==='top'?'Climb down the ladder':'Climb the ladder':null;
  }
  /** E, or the jump in front of a ladder. True if there was one. */
  _reach(facing=false){
    const c=this.vault?.ladder;if(c){if(facing)return false;c.auto=-1;return true}
    if(this.vault){if(facing||!this.vault.climb?.resting)return false;this._down(this.vault.climb);return true}
    if(this.swim.on)return !facing&&this.swim.out(true);
    const f=this._ladder(facing);if(!f)return false;
    const w=this.walker,p=w.worldPos,v=w.velocity;this.gesture=null;this.motion.gesture=null;this.motion.talking=0;w.isCrouching=false;w.perch=null;this.soon=0;
    this.vault={ladder:new OnLadder(this.motion,f.l,f.from,[v.x,v.z],{x:p.x,y:w._feetY,z:p.z}),yaw:f.l.yaw,l:f.l};
    if(Math.abs(wrap(w.yaw+Math.PI-f.l.yaw))>.9)w.turnView?.(f.l.yaw-Math.PI); // else the wall would come between him and the view
    this._drop();emit('ladder',{on:true,from:f.from});return true;
  }
  /** Ahead is up and back is down, however the view is turned. */
  _rungs(dt){
    const w=this.walker,{ladder:c,l}=this.vault,ask=this.locked?0:w.axes[1];
    if(w._jumpBufferTimer>0||w.isCrouching){ // near the ground he jumps off, higher up he climbs down
      w._jumpBufferTimer=0;w.isCrouching=false;
      if(c.low){this.vault=null;w._isGrounded=false;w._coyoteTimer=0;w._velY=Math.min(0,c.root.vy);w.velocity.set(-c.fx*.9,0,-c.fz*.9);c.loose(this.motion);emit('ladder',{on:false});return false}
      c.auto=-1;
    }
    const at=this._at??=new Vector3(),r=c.step(dt,ask>.3?1:ask<-.3?-1:0,w.hurry,(a,b,y)=>{c.place(a,b,y,at);return !this.world?.resolveCapsule(at.x,at.z,at.y+.03,w.playerRadius*.75,1.6).hitCount});
    w.velocity.set(r.vx,0,r.vz);w.worldPos.set(r.x,r.y+w.eyeHeight,r.z);w._feetY=r.y;w._velY=0;w._isGrounded=true;this.heading=c.l.yaw;
    const n=Math.round(c.p-.35);if(c.mode==='go'&&n!==c.trod){if(c.trod!==null){emit('step',{surface:'wood',foot:n&1?'left':'right',speed:.8});w._onFootstep?.('wood',false,false)}c.trod=n}
    if(!c.done)return true;
    const y=c.done==='roof'?l.top:l.base;this.vault=null;w._feetY=y;w.worldPos.y=y+w.eyeHeight;w.velocity.set(0,0,0);
    if(y>w._groundYAt(r.x,r.z)+.05)w.perch=this.world?._collect(r.x-.1,r.x+.1,r.z-.1,r.z+.1).find(o=>Math.abs(o.maxY-y)<.12&&within(o,r.x,r.z,.05))??null;
    c.leave(this.motion,(x,z)=>w._groundYAt(x,z));emit('ladder',{on:false,at:c.done});return true;
  }
  _go(x,z){const g=this._gone??=[0,0];g[0]=x;g[1]=z;return g}
  /** The wall he has come over, for the camera, until he is well away from it. */
  _behind(){
    const c=this.vault?.climb;if(c?.wall)this.crossed=c.wall;const W=this.crossed;if(!W)return null;
    const p=this.walker.worldPos,b=(p.x-W.x)*W.fx+(p.z-W.z)*W.fz;if(!c&&(b<-.3||Math.hypot(p.x-W.x,p.z-W.z)>6))this.crossed=null;return this.crossed;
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
    if(this.swim.carry(dt))return true;
    if(this.horse?.carry(dt))return true;
    if(this.bed?.carry(dt))return true;
    if(this.soon>0&&!this.vault){
      this.soon-=dt;const l=this.leads&&!this.locked&&this.walker._isGrounded&&this.speed>.3?this._hold():(this.soon=0,null);
      if(l){this.soon=0;l.barred?this._refuse(l):this._climb(l)}
    }
    const v=this.vault;if(!v)return false;
    const w=this.walker;
    if(v.climb)return this._climbing(dt);
    if(v.ladder)return this._rungs(dt);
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
    if(!this.leads||this.swim.plunge(height))return;
    this.motion.land(height);const w=this.walker,surface=w._surfaceTypeAt(w.worldPos.x,w.worldPos.z);
    emit('land',{height});w._onFootstep?.(surface,height>.4,true);
  }

  // ---- every frame, after the capsule has moved ----
  frame(dt){
    const w=this.walker,t0=performance.now(),p=w.worldPos,m=this.motion,b=this.body;this.looked+=dt;this.time+=dt;const riding=this.horse?.ridden||this.horse?.busy&&this.horse.stage==='leap';if(riding){this.squeeze=0;w.playerRadius=this.horse.girth(dt)}else if(dt>0)this._shoulder(dt);
    if(this._yaw!==w.yaw||this._pitch!==w.pitch){if(!this._own)this.looked=0;this._yaw=w.yaw;this._pitch=w.pitch}
    // The view comes round behind him by the length of this picture, as he goes by it. By that of the last one the lens would saw from side to side.
    {const c=this.camera;if(!this.embodied&&(c.push||c.lift)){w.yaw+=c.push*dt;w.pitch+=c.lift*dt;this._yaw=w.yaw;this._pitch=w.pitch}}
    // The real speed, not the wished one, moves the legs.
    const moved=this._x===undefined?0:Math.hypot(p.x-this._x,p.z-this._z),real=dt>0?moved/dt:0,given=w.meant??Math.hypot(w.velocity.x,w.velocity.z);
    const k=moved>3?0:given>.01?Math.min(1,real/given):0;this._x=p.x;this._z=p.z;
    if(moved>3)this.appear();
    const vx=w.velocity.x*k,vz=w.velocity.z*k;this.now=Math.hypot(vx,vz);
    const wading=smooth(w.seaLevel-w._feetY,.25,1.1);
    this._alone(dt,riding);let look=[w.yaw+Math.PI,w.pitch];
    if(this.talks.length){this.talks=this.talks.filter(t=>!t.done);const t=this.talks.at(-1);if(t&&!riding){t.body(dt);look=t.look??look}}
    if(this.gesture){
      const g=this.gesture;g.t+=dt;const ends=g.ends??g.time;g.w=smooth(g.t,0,.28)*(1-smooth(g.t,ends-(g.ends&&!g.falls?.6:.35),ends));m.letsGo=g.falls?clamp(1-(ends-g.t)/.6):null;m.gesture=(pose)=>g.draw(pose,g.t/g.time,g.w,m);m.talking+=((g.draw===gestures.talk.draw||g.draw===gestures.listen.draw?g.w:0)-m.talking)*ease(8,dt);
      // Fade a fidget from its current pose before the hand seats on
      // the ring. Fast-forwarding to the tail would snap the forearm.
      if(g.idle&&this.doorReach){
        g.w*=1-smooth(this.doorReach.elapsed,0,.19);
      }else if(g.idle&&!g.ends&&(this.now>.15||this.locked)&&g.t<g.time-.35)g.t=g.time-.35;
      if(g.t>=ends||this.now>2||(g.idle&&this.doorReach?.elapsed>=.19)){this.gesture=null;m.gesture=null;m.talking=0}
    }
    m.effort+=((clamp((1-this.breath)*1.1)*(1-.5*running(this.now)))-m.effort)*ease(2,dt);
    this.horse?.tick(dt);const ramp=riding?w._feetY:this._ramp(dt,vx,vz);
    const plays=!riding&&this.scene?.on?this.scene:null;
    if(riding)m.ride(dt,this.horse,[w.yaw+Math.PI,w.pitch]);
    else if(plays)plays.draw(m,dt);
    else if(this.vault?.climb||this.vault?.ladder)(this.vault.climb??this.vault.ladder).draw(m,dt);
    else if(!this.bed?.draw(m,dt))m.update(dt,{x:p.x,y:w._feetY,ramp,z:p.z,vx,vz,vy:w._velY,grounded:w._isGrounded,crouch:w.isCrouching?1:w.duck,grade:this.grade,wish:this.wish,viewHeld:this.embodied&&!this.swim.on,aim:w.lastCollision?.hitCount&&this.now>.25?null:this.aim,face:this.vault?this.vault.yaw:this.face??(this.embodied&&!this.swim.on?w.yaw+Math.PI:null),vault:this.vault,held:this.held?.id,deep:Math.max(0,w.seaLevel-w._feetY),
      ground:this._treads??=(x,z)=>this._tread(x,z),look,wading});
    if(!riding&&!plays)this.swim.draw(dt,m);
    if(this.embodied&&!plays&&!riding)swingHands(this,dt);else this.eyeFloor=null;
    if(this.wallStep)leanOnWall(this,dt);
    if(this.held)this._carryItem();
    if(this.horse?.state==='led')m.leadHand(this.horse);
    // The air reaches him in the open. blows: the strength of the weather, once the city has one.
    if(this.indoors){m.wind.x=m.wind.z=0}else windAt(m.wind,this.airs=(this.airs??0)+dt,this.blows?.value??1);
    b.follow(dt,m);if(plays)plays.rest(m);else if(!riding){balanceDrop(this);smallGrips(this)}inspectHands(this,dt);this.practice?.update(dt);pressRing(this,dt);
    // A recorded arm can exceed the wrist stops before the first hand
    // marker. Garments can also turn a forearm after the initial solve.
    if(this.embodied&&this.vault&&!this.vault.ladder){
      for(const side of ['L','R']){
        m.pose.spare(side);m.pose.share(side);
      }
    }
    if(!plays&&!riding)releaseStride(this,dt);
    m.hands(dt);cupEdges(this);
    if(this.gesture?.piece)m.jolt.props.groundPiece(this);
    if(this.gesture?.name==='drink'&&this.gesture.t>.82&&this.gesture.t<3.1)this.wetHands=Math.min(1,(this.wetHands||0)+dt*7);
    else if(this.wetHands)this.wetHands=Math.max(0,this.wetHands-dt/6);
    b.parts?.hands?.userData?.wetHands?.(this.wetHands||0);
    this.practice?.contact?.(m.pose);
    if(!riding&&!plays&&!this.doorReach&&!this.practice?.weight&&!this.vault&&!this.held&&!this.swim.on&&!this.dresses&&!this.locked&&(w._isGrounded||this.wallStep)&&this.horse?.state!=='led')clearHands(m,this.world,this.wallStep);
    if(this.doorReach)seatRing(this);
    b.pose.write();if(this.doorReach)ringGap(this);this.practice?.afterWrite?.(m.pose);
    b.root.position.set(m.x,m.y+.0095*b.height,m.z);b.root.rotation.y=m.yaw;this.horse?.hands();
    const at=Object.assign(this.position,plays?{x:m.x,y:m.y,z:m.z}:{x:p.x,y:w._feetY,z:p.z});

    const inside=w.getInteriorFloorY?.(p.x,p.z);this.indoors=inside!=null;const high=riding?this.horse.u:0,nag=this.horse;const eyes=this.embodied&&!plays&&!riding;let o=eyes?this._eyes(dt,ramp):this.camera.update(dt,{x:p.x,y:w._feetY+.62*high,ramp:ramp+.62*high,z:p.z,yaw:w.yaw,pitch:w.pitch,vx,vz,speed:this.now,goal:riding||this.vault?null:w.wish,go:this.vault?.climb||this.vault?.ladder?this._go(vx,vz):this.now>.3&&!riding&&!this.vault?this.going:null,wall:this._behind(),descent:m.descent,crouch:m.crouch,height:b.height,world:this.world,
      ground:(x,z)=>w._groundYAt(x,z),ceiling:inside==null?null:inside+2.5,eye:w.eyeHeight,whole:!!(this.vault||this.soon>0),looked:this.looked,zoom:clamp(w._desiredArmDist/3.2,.55,1.65),baseFov:w.baseFov,reduced:w.reducedMotion,align:this.align!==false&&w._recenterTargetYaw===null,
      ride:high?{u:high,v:nag.speed,a:nag.pace.a,spin:nag.spin,yaw:nag.yaw,tilt:nag.gait.tilt,dodge:nag.dodge??0}:null,aspect:w.engine.camera.aspect});
    w.yaw+=o.cut;this._yaw=w.yaw;this._pitch=w.pitch;
    let aside=0;const mid=[p.x,p.z];if(this.bed){o=this.bed.lens(dt,o);aside=this.bed.at;if(this.bed.done){this.bed=null;aside=0}}
    for(const t of this.talks){o=t.lens(dt,o,inside==null?null:inside+2.5);if(t.at>aside){aside=t.at;mid[0]=mix(p.x,t.M[0],aside);mid[1]=mix(p.z,t.M[2],aside)}}
    const {engine}=w,[lx,lz]=engine.floatingOrigin.worldToLocalXZ(o.x,o.z),y=Math.max(o.y,w.seaLevel+.32);
    engine.camera.position.set(lx,y,lz);w.lookDir.set(o.dx,o.dy,o.dz);w.controls.target.set(lx+o.dx*8,y+o.dy*8,lz+o.dz*8);engine.camera.lookAt(w.controls.target);
    if(Math.abs(engine.camera.fov-o.fov)>.01){engine.camera.fov=w._currentFov=o.fov;engine.camera.updateProjectionMatrix()}
    // Pressed against a wall the lens is inside his head. Then he is not drawn.
    const [hx,hz]=engine.floatingOrigin.worldToLocalXZ(...mid);lookFrom(engine.camera.position,hx,w._feetY,hz,dt);watchLeaves(engine.camera,dt);
    // On the way into his eyes he is gone before the lens is there: thinned out, not cut off.
    const e=this.camera.eyes.x*(1-aside),keep=plays||eyes?1:Math.min(1-smooth(e,.25,.7),smooth(Math.hypot(o.x-p.x,o.y-w._feetY-.62*high-1.55*b.height,o.z-p.z),.55,.85));
    if(b.keep){
      b.keep.value=keep;
      if(b.keep.view){
        // During a vault the tunic overtakes the eyes. The arms pass
        // lasts until the torso settles back below the camera.
        if(this.vault||this.swim.on)this.closeAction=.19;
        else this.closeAction=Math.max(0,(this.closeAction??0)-dt);
        const mode=eyes&&aside<.5&&!this.film?.()?(this.vault?3:w.eyeBody==='arms'||this.closeAction>0?2:1):0;
        // In a squeeze the eye has to stay inside the narrow capsule.
        // Keep the neckline behind it without moving feet or world contacts.
        const setback=mode===1?smooth(-w.pitch,.42,1.12)*(.115+.095*Math.abs(this.squeeze)+.465*m.crouch)+
          .56*smooth(this.eyeBow??0,.03,.40):0;
        // At a drop the feet can straddle two different treads. Locate
        // the chest from the actual pose, not a fixed depth below the eye.
        const sink=mode===1?clamp(o.y-m.y-m.pose.P('Spine2').y*m.scale-.51,0,.37):0;
        b.keep.setback.value.set(setback*Math.sin(w.yaw),0,setback*Math.cos(w.yaw),sink);
        b.keep.view.value=mode;b.keep.head.value=mode?0:keep;b.keep.dress.value=mode>=2?0:keep;
      }
    }
    b.root.visible=!this.away&&w.active&&keep>.02&&!b.bare;
    // In a talk of the story the picture is taken from elsewhere: talk.js says from where.
    const c=this.film?.();if(c)b.see?.(Math.hypot(c.eye.x-at.x,c.eye.y-at.y-1.55*b.height,c.eye.z-at.z),c.fov,dt);
    else b.see?.(Math.hypot(o.x-p.x,o.y-w._feetY-.62*high-1.55*b.height,o.z-p.z),o.fov,dt);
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
   * The ground as his feet see it. What rises before him in one jump, higher than he can step, is a wall and no ground: in the run he set his
   * foot on top of it, higher than his hip. On a flight of stairs as high a place is reached by many small ones: halved five times, the way there ends at the largest.
   */
  _tread(x,z){
    const w=this.walker,p=w.worldPos,y=w._feetY,g=w._groundYAt(x,z);if(g-y<=REACHUP+.02||!w._isGrounded)return g;
    let a=0,b=1,ya=y,yb=g;for(let i=0;i<5;i++){const m=(a+b)/2,h=w._groundYAt(p.x+(x-p.x)*m,p.z+(z-p.z)*m);if(h-ya>yb-h){b=m;yb=h}else{a=m;ya=h}}
    return yb-ya>REACHUP-.10?y:g;
  }
  /**
   * Left standing he does something small now and then: looks about, settles
   * the strap of the bag, at midday wipes his brow. Any step ends it.
   */
  _alone(dt,riding){
    const free=!riding&&!this.doorReach&&!this.bed&&this.now<.05&&!this.gesture&&!this.held&&!this.locked&&this.face===null&&!this.vault&&this.motion.talking<.05&&!this.horse?.busy&&!this.walker.isCrouching&&this.walker._isGrounded&&!this.swim.on;
    if(!free||this.looked<1){this.waits=free?Math.max(3,this.waits??7):7;return}
    if((this.waits=(this.waits??7)-dt)>0)return;
    const n=this.idles=(this.idles??0)+1,hour=this.walker.engine.dateSpec?.localSolarHour??9,hot=hour>11&&hour<15.5;
    const name=this.horse?.state==='led'?'about':(hot?['brow','about','bag']:['about','bag'])[(n-1)%(hot?3:2)];
    this.play(name);this.gesture.idle=true;this.waits=9+5*((n*.618)%1);
  }
  _carryItem(){
    const {mesh,id}=this.held,{pose}=this.body;if(bothHands[id])return carryBoth(pose,mesh,this.bending);
    if(id==='pot'){if(!this.gesture)embrace(pose,mesh.position);mesh.quaternion.copy(pose.Q('Spine2')).multiply(_q.copy(pose.list[pose.at.Spine2].Q0).invert());return}
    pose.grip('R',.8);pose.hold('R',mesh.position);mesh.position.y-=.012;mesh.quaternion.copy(pose.Q('Pelvis')).multiply(_q.copy(pose.list[pose.at.Pelvis].Q0).invert());
  }
  /** When he is not drawn the horse still is. */
  apart(dt){this.scene?.aside();this.talks=this.talks.filter(t=>!t.over);this.talks.at(-1)?.turn(dt);if(this.horse){if(this.horse.ridden)this.horse.dismount(true);this.horse.tick(dt)}}
  hide(){if(this.body)this.body.root.visible=false;lookAway();this.walker.playerRadius=.42}
}
const _q=new Quaternion();
export const within=(c,x,z,pad=0)=>{
  const dx=x-c.cx,dz=z-c.cz;if(c.kind==='cyl')return dx*dx+dz*dz<=(c.radius+pad)**2;
  return Math.abs(dx*c.cosR-dz*c.sinR)<=c.halfW+pad&&Math.abs(dx*c.sinR+dz*c.cosR)<=c.halfD+pad;
};

/** Fetch and dress him, long before there is a city to stand in. */
let files=null,loading=null;
export function heroFiles(){return files??=import('./hero-body.js').then(m=>m.loadHeroBody({level:light()?'light':'full'})).catch(e=>{files=null;throw e})}

/** Put him into the running city. Safe to call twice; after a failure the next call tries again. */
export function loadHero({walker=globalThis.__WALKER,engine=globalThis.__ATHENS}={}){
  return loading??=(async()=>{
    const body=await heroFiles(),hero=new Hero(walker),game=globalThis.game??={};game.hero=hero;globalThis.__GAME??=game;
    hero.embody(body,engine.worldRoot);
    // All he wears has a number of its own in the picture, so the ground and the walls about him are never taken for him. What he takes into his hand may have none.
    const bare=()=>{let n=ALL;body.root.traverseVisible(o=>{if(o.isMesh&&[o.material].flat().some(m=>m.isMeshStandardMaterial&&!m.transparent&&!m.userData.ownNormal))n=LADEN});return n};
    engine.movers?.add(visit=>{if(body.root.visible)visit('hero',hero.position.x,hero.position.y,hero.position.z,.6,1.95,bare())});
    engine.movers?.limbs?.(()=>{const l=body.limbs();if(l){l.at=hero.position;l.bare=bare()}return l});
    // Shaders are made ready before he is first seen.
    // With the city's own light: a program for the bare materials would never be used.
    const parts=[];body.root.traverse(o=>{if(o.isMesh)parts.push(o)});
    if(engine.linkMeshes)try{await Promise.race([engine.linkMeshes(parts),new Promise(r=>setTimeout(r,15000))])}catch(e){console.warn('[hero] shaders',e)}
    else{body.root.visible=true;try{await Promise.race([engine.renderer.compileAsync?.(body.root,engine.camera,engine.scene),new Promise(r=>setTimeout(r,4000))])}catch{}}
    // What he puts on later is made ready the same way before it is seen (hero-body.js, change).
    body.link=async l=>{if(engine.linkMeshes)await Promise.race([engine.linkMeshes(l),new Promise(r=>setTimeout(r,8000))])};
    body.root.visible=!!hero.leads;
    import('../core/weather_system.js').then(m=>{hero.blows=m.WEATHER_UNIFORMS.windStrength}).catch(()=>{});
    hero.horse=new Horse(hero,engine.worldRoot);hero.horse.put(WAITS.x,WAITS.z,WAITS.yaw);
    engine.movers?.add(visit=>{const k=hero.horse;if(k.visible)visit('horse',k.x,k.gait.y,k.z,1.2,2.6,ALL)});
    hero.ready=true;walker.heroArrived?.();
    globalThis.dispatchEvent?.(new Event('athens:hero'));
    return hero;
  })().catch(e=>{loading=null;throw e});
}
void Vector3;

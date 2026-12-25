// The horse as something to lead, get on, ride and get down from. Few men in
// Athens owned one; the thousand cavalrymen did, and they exercised outside the
// walls, on the Academy road, by the sea and at the hippodrome (Xenophon,
// Hipparchikos 1.18-20, 3). So inside the walls and through a gate he is led.
// Mounting is a leap with a hand in the mane (On Horsemanship 7.1-2), from
// either side, as Xenophon asks of a good rider (7.3).
import {beside} from './beside.js';
import {emit} from './bus.js';
import {HorseGait,Pace,gaits,order,SIZE} from './horse-gait.js';
import {clamp,mix,smooth,wrap} from './hero-gait.js';
import {HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,isInsideThemistocleanWall} from '../city/athens_master_plan.js';

const ease=(k,dt)=>1-Math.exp(-k*dt);
const gateAt=HISTORIC_GATES.map(g=>({x:THEMISTOCLEAN_WALL_RING[g.idx][0],z:THEMISTOCLEAN_WALL_RING[g.idx][1],r:g.width/2+11}));
/** Where a cavalryman's horse waits: on the edge of the road to the Academy, outside the Dipylon. */
export const WAITS={x:-757,z:-864,yaw:-2.55};
const SIDE=.60,ALONG=.12; // where he stands before the leap, in metres from the horse's middle
const FORE=.35; // he turns about his forehand, so far before his middle: the croup swings round it

/** 'ride' outside, 'lead' inside the walls and at a gate. */
export function groundFor(x,z){
  if(gateAt.some(g=>Math.hypot(x-g.x,z-g.z)<g.r))return 'lead';
  return isInsideThemistocleanWall(x,z)?'lead':'ride';
}

export class Horse{
  constructor(hero,group){
    this.hero=hero;this.group=group;this.state='none';this.name='the horse';this.body=null;this.gait=new HorseGait({onHoof:(f,gait)=>this._hoof(f,gait),onLift:f=>this._kick(f,true)});this.pace=new Pace();
    this.x=this.z=this.yaw=0;this.want=0;this.speed=0;this.spin=0;this.u=0;this.look={turn:0,up:0};this.time=0;this.trail=[];this.seenShift=null;this.side=1;this.cylinders=[0,1].map(()=>({kind:'cyl',cx:0,cz:0,radius:.31,minY:0,maxY:1.5,tag:'horse',blocksCamera:false,isPassable:null}));
    this.hero.world?.addDynamicProvider?.(()=>this.state==='stand'&&this.visible?this.cylinders:[]);
  }
  get visible(){return !!this.body?.root.visible}
  get ridden(){return this.state==='ridden'}
  get busy(){return this.state==='mounting'||this.state==='dismounting'}
  _ground(x,z){return this.hero.walker._groundYAt(x,z)}
  /** What he treads on. The city calls every road paved; outside the walls they were beaten earth and gravel (docs/ROAD_EVIDENCE.md). */
  _under(x,z){const s=this.hero.walker._surfaceTypeAt(x,z);return s==='stone'&&groundFor(x,z)==='ride'?'gravel':s}
  _hoof(f,gait){if(this.state==='none')return;f.ground=this._under(f.X,f.Z);emit('hoof',{surface:f.ground,gait,x:f.X,z:f.Z,fore:f.fore,speed:this.gait.speed});this._kick(f)}
  _kick(f,off=false){if(!this.dust||!f.ground||this.state==='none')return;const g=this.gait;this.dust.kick({x:f.X,y:f.Y,z:f.Z,s:Math.sin(g.yaw),c:Math.cos(g.yaw),v:Math.abs(g.speed),ground:f.ground,off,brake:g.check})}
  /** Fetch the body. Asked for when he comes near, never at the start. */
  load(){return this.loading??=Promise.all([import('./horse-body.js').then(m=>m.horseFiles()),import('./horse-dust.js')]).then(([b,{Dust}])=>{this.body=b;b.root.visible=false;this.group.add(b.root);this.dust=new Dust();this.group.add(this.dust.mesh);if(this.state!=='none')this._show();return this}).catch(e=>{this.loading=null;throw e})}
  _show(){this.gait.place(this.x,this.z,this.yaw,(x,z)=>this._ground(x,z));this.body.root.visible=true}
  /** Stand him somewhere. */
  put(x,z,yaw,name){
    if(this.busy||this.ridden)return false;
    if(name)this.name=name;this.x=x;this.z=z;this.yaw=yaw;this.speed=this.spin=0;this.state='stand';if(this.body)this._show();return true;
  }
  /**
   * For the story: he stands here and nobody may take him until mount() is
   * called. If he is out with Lykos already, that stays as it is.
   */
  expect(x,z,yaw,name){
    const same=!!name&&this.name===name,taken=this.busy||this.ridden||this.state==='led';
    if(name)this.name=name;this.home={x,z,yaw};if(this.out)return true;
    // Lykos has this very horse already: then he is out with him, and no second one is wanted.
    if(taken)return this.out=same;
    this.kept=true;this.put(x,z,yaw);return true;
  }
  /** The errand is done: he goes back to his place by himself and is kept there. */
  sendHome(){
    if(!this.home||this.busy||this.ridden)return false;
    this.out=false;this.kept=true;
    if(this.visible&&Math.hypot(this.home.x-this.x,this.home.z-this.z)<40){this.state='home';this.late=0}else{this.state='stand';this.put(this.home.x,this.home.z,this.home.yaw)}
    return true;
  }
  /** The story no longer needs him there. A horse that was handed over stays with Lykos. */
  unexpect(x=this.home?.x,z=this.home?.z){if(this.kept&&this.home?.x===x&&this.home.z===z&&!this.ridden&&this.state!=='led'){this.kept=false;this.home=null;this.away()}}
  _goHome(dt){
    const o=this.home,dx=o.x-this.x,dz=o.z-this.z,d=Math.hypot(dx,dz);this.late+=dt;
    if(this.late>45&&this.near>12){this.put(o.x,o.z,o.yaw);return 0}
    const there=d<.35,gap=wrap((there?o.yaw:Math.atan2(dx,dz))-this.yaw);
    if(there&&Math.abs(gap)<.06){this.state='stand';this.spin=0;this._cylinders();return 0}
    const spin=clamp(gap*1.8,-.75,.75);this.spin+=clamp(spin-this.spin,-2*dt,2*dt);this.yaw=wrap(this.yaw+this.spin*dt);
    const way=this._way(dt,this.yaw,this.speed),want=there?0:Math.min(way.top,Math.abs(gap)>.9?.25:Math.min(1.25,.3+d));this.speed+=clamp(want-this.speed,-2*dt,1.2*dt);
    return this._step(dt);
  }
  away(){this.out=this.kept=false;if(this.ridden)this.dismount(true);this.state='none';if(this.body)this.body.root.visible=false;this.hero.motion&&(this.hero.motion.lead=null)}

  // ---- what can be done here ----
  get near(){const p=this.hero.walker.worldPos;return Math.hypot(p.x-this.x,p.z-this.z)}
  get offer(){
    const h=this.hero;if(!this.visible||this.busy||this.ridden||this.kept||!h.motion||h.walker.guided||h.locked||h.vault||h.walker.isCrouching)return null;
    if(this.state==='aside'||this.near>(this.state==='led'?4.2:1.9))return null;
    const zone=groundFor(this.x,this.z);
    return zone==='ride'?`Get on ${this.name}`:this.state==='led'?`Let ${this.name} stand`:`Lead ${this.name}`;
  }
  act(){
    if(this.ridden)return true;
    const o=this.offer;if(!o)return false;
    if(!this.hero.leads){this.hero.walker.setThirdPerson(true);if(!this.hero.leads)return false}
    if(o.startsWith('Get on'))this._approach();else if(this.state==='led')this._stand();else this._take();
    return true;
  }
  // ---- standing by himself ----
  /**
   * Let go of, he stands and is solid. Between him and a wall the man must keep
   * a way out: where there is none the horse first steps back or on.
   */
  _stand(){
    const at=[0,-.7,-1.3,-1.9,-2.6,.8,1.6,-3.4].find(k=>this._berth(k)&&this._wayOut(k));
    if(at===undefined){emit('notice',{text:`There is no room for ${this.name} to stand here.`});return false}
    if(at){this.state='aside';this.left=at}else{this.state='stand';this.speed=0;this._cylinders()}
    return true;
  }
  /** Is the ground free all the way to a place k metres on along his own line? */
  _berth(k){
    if(!k)return true;
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw),y=this.gait.y,world=this.hero.world;
    for(let d=.35;d<Math.abs(k)+.35;d+=.35){
      const e=(Math.min(d,Math.abs(k))+.85)*Math.sign(k),x=this.x+s*e,z=this.z+c*e;
      if(Math.abs(this._ground(x,z)-y)>.4||world?.resolveCapsule(x,z,this._ground(x,z),.34,1.5).hitCount)return false;
    }
    return true;
  }
  /** Can the man walk off with the horse standing k metres on? Looked for step by step on a small chart. */
  _wayOut(k){
    const {walker:w,world}=this.hero,p=w.worldPos,s=Math.sin(this.yaw),c=Math.cos(this.yaw),r=w.playerRadius??.28,cell=.25,seen=new Set(['0,0']),todo=[[0,0,w._feetY]];
    const horse=(x,z)=>{const l=clamp((x-this.x)*s+(z-this.z)*c-k,-.42,.42)+k;return Math.hypot(x-this.x-s*l,z-this.z-c*l)};
    for(let i=0;i<todo.length&&i<700;i++){
      const [a,b,y]=todo[i],x=p.x+a*cell,z=p.z+b*cell;if(Math.hypot(a,b)*cell>2.6&&horse(x,z)>1.1)return true;
      for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const n=[a+u,b+v],id=n.join();if(seen.has(id)||Math.hypot(...n)*cell>4.5)continue;seen.add(id);
        const X=p.x+n[0]*cell,Z=p.z+n[1]*cell,g=this._ground(X,Z),d=horse(X,Z);
        // Out of the horse's side he may step, not further in.
        if(Math.abs(g-y)>.4||d<.31+r+.03&&d<=horse(x,z)||world?.resolveCapsule(X,Z,g,r,1.6).hitCount)continue;
        todo.push([...n,g]);
      }
    }
    return false;
  }
  _aside(dt){
    const v=clamp(this.left*2,-.65,.65),d=Math.abs(v*dt)>Math.abs(this.left)?this.left:v*dt,s=Math.sin(this.yaw),c=Math.cos(this.yaw);
    this.left-=d;this.x+=s*d;this.z+=c*d;
    if(Math.abs(this.left)<.02){this.left=0;this.state='led';this._stand()}
    return dt>0?Math.abs(d)/dt:0;
  }
  _take(){this.state='led';this.trail=[];this.want=0;emit('lead',{id:this.name})}
  /** From the story or from E. Inside the walls he is led; outside he is ridden. */
  mount(){
    const h=this.hero;if(!this.body||!h.motion||this.busy)return false;
    if(this.ridden)return true;
    if(!h.walker.thirdPerson)h.walker.setThirdPerson(true);if(!h.leads)return false;
    this.out=!!this.home;this.kept=false;if(this.state==='home')this.state='stand';
    if(this.state==='none'||this.near>9){const p=h.walker.worldPos,a=h.motion.yaw;this.state='none';this.put(p.x+Math.sin(a)*1.7,p.z+Math.cos(a)*1.7,a+1.2)
      // Not through a rail or a wall: then beside him, where there is room.
      const {x,z,yaw}=this,s=Math.sin(yaw),c=Math.cos(yaw);if([-.85,0,.85].some(k=>h.world?.resolveCapsule(x+s*k,z+c*k,this._ground(x,z),.4,1.5).hitCount))this._brought(p);
    }
    if(groundFor(this.x,this.z)==='ride')this._approach();else this._take();
    return true;
  }

  // ---- up and down ----
  _spot(k){const s=Math.sin(this.yaw),c=Math.cos(this.yaw);return {x:this.x+c*SIDE*k+s*ALONG,z:this.z-s*SIDE*k+c*ALONG}}
  _free(k){const p=this._spot(k),w=this.hero.walker;return !w.collisionWorld?.resolveCapsule(p.x,p.z,w._feetY,.24,1.6).hitCount&&Math.abs(this._ground(p.x,p.z)-this.gait.y)<.4}
  _approach(){
    const p=this.hero.walker.worldPos,dx=p.x-this.x,dz=p.z-this.z;this.side=dx*Math.cos(this.yaw)-dz*Math.sin(this.yaw)>=0?1:-1;
    this.state='mounting';this.stage='walk';this.waited=0;this.speed=0;if(!this._free(this.side)&&this._free(-this.side))this.side=-this.side;
  }
  /** Moves him while he gets on or off. True while it does. */
  carry(dt){
    if(!this.busy)return false;
    const h=this.hero,w=h.walker,p=w.worldPos;
    if(this.stage==='walk'){
      const s=this._spot(this.side),dx=s.x-p.x,dz=s.z-p.z,d=Math.hypot(dx,dz);this.waited+=dt;
      if(d>.05&&this.waited<3.5){
        // Round the horse's head, not through him.
        const s1=Math.sin(this.yaw),c1=Math.cos(this.yaw),lx=(p.x-this.x)*c1-(p.z-this.z)*s1,lz=(p.x-this.x)*s1+(p.z-this.z)*c1;let tx=dx,tz=dz;
        if(lx*this.side<.45&&lz>-1.0&&d>.6){const hx=this.side*.7,hz=1.35;tx=this.x+c1*hx+s1*hz-p.x;tz=this.z-s1*hx+c1*hz-p.z}
        const n=Math.hypot(tx,tz)||1,v=Math.min(1.5,d*4+.15,h.speed+4*dt+.05);w.velocity.set(tx/n*v,0,tz/n*v);p.x+=tx/n*v*dt;p.z+=tz/n*v*dt;w._feetY+=(this._ground(p.x,p.z)-w._feetY)*ease(14,dt);p.y=w._feetY+w.eyeHeight;w._isGrounded=true;w._velY=0;
        h.face=d<.5?this.yaw:null;return true;
      }
      w.velocity.set(0,0,0);h.face=this.yaw;
      if(Math.abs(wrap(h.motion.yaw-this.yaw))>.12&&this.waited<4.2)return true;
      this.stage='leap';this.u=0;emit('jump',{over:false,height:1.1});
    }
    const up=this.state==='mounting';this.u=clamp(this.u+(up?dt/1.75:-dt/1.25));
    // The capsule goes with him, so the lens does too.
    const s=this._spot(this.side),e=smooth(this.u,.18,.85);p.x=mix(s.x,this.x,e);p.z=mix(s.z,this.z,e);w._feetY=this._ground(p.x,p.z);p.y=w._feetY+w.eyeHeight;w.velocity.set(0,0,0);w._velY=0;w._isGrounded=true;
    if(up&&this.u>=1){this.state='ridden';this.want=0;h.kind='horse';w.isCrouching=false;this.seenShift=w._shiftAt;this.seenAlt=w._altAt;this.held=this.dodge=0;this.reined=false;emit('mount',{id:this.name})}
    if(!up&&this.u<=0){
      this.state=this.lead?'led':'stand';this.trail=[];h.kind='foot';h.face=null;h.motion.place(p.x,w._feetY,p.z,this.yaw,(x,z)=>this._ground(x,z));h.heading=this.yaw;h.body.reset();this._cylinders();h.landed(.35);emit('dismount',{id:this.name});
      if(this.lead)emit('notice',{text:`On foot through the gate. He leads ${this.name}.`});this.lead=false;
    }
    return true;
  }
  dismount(now=false,lead=false){
    if(!this.ridden)return false;
    // Nobody gets down from a moving horse: first he is pulled up.
    if(!now&&Math.abs(this.speed)>.12)return this.halting=true;
    this.halting=false;
    const near=this._free(1),far=this._free(-1);
    if(!near&&!far&&!now&&!lead){emit('notice',{text:'There is no room to get down here.'});return false}
    this.lead=lead;this.side=near||!far?1:-1;this.state='dismounting';this.stage='leap';this.u=1;this.speed=0;
    if(now){this.u=.0001;this.carry(1)}
    return true;
  }

  // ---- in the saddle there is none ----
  _faster(){this.want=Math.min(order.length-1,this.want+1)}
  _slower(){this.want=Math.max(0,this.want-1);this.held_=14}
  /** Where he likes to run (eager, set by the story) he takes up the next gait by himself, and after some seconds of open gallop he lets go. */
  _runs(dt,on){
    this.held_=Math.max(0,(this.held_??0)-dt);const v=gaits[order[this.want]].speed;
    this.ripe=this.eager&&on&&!this.held_&&this.want<order.length-1&&this.speed>v*.93?(this.ripe??0)+dt:0;
    if(this.ripe>1.6){this.ripe=0;this._faster()}
    const go=this.eager&&on&&this.speed>gaits.gallop.speed*.94;this.let=clamp((this.let??0)+(go?dt/9:-dt/1.5));return 2.2*smooth(this.let,0,1);
  }
  /** The rider's wish becomes the horse's own movement. Same signature as Hero.steer. */
  steer(dt,want){
    const h=this.hero,w=h.walker,out=h._v??={x:0,z:0},amount=h.locked?0:want.amount;
    // Each press of Shift is one gait more, each press of Alt one less.
    // A press that comes a moment before the way is given still counts.
    if(w._shiftAt!==this.seenShift){this.seenShift=w._shiftAt;this.asked=(this.asked??0)+1;this.askedFor=.4}
    if(this.asked&&(this.askedFor-=dt)<0)this.asked=0;
    if(this.asked&&amount>.05){for(;this.asked>0;this.asked--)this._faster()}
    else if(want.run&&!this.ran&&!w._codes.has('ShiftLeft')&&!w._codes.has('ShiftRight')){this._faster();this.held=0}
    if(want.run&&w.touchMove?.run&&(this.held=(this.held||0)+dt)>1.8){this._faster();this.held=0}
    if(!want.run&&this.ran&&w.touchMove)this.want=0;
    if(w._altAt!==this.seenAlt){this.seenAlt=w._altAt;this._slower()}this.ran=want.run;
    // brake: how hard he must be pulled up, from 0 to 1. need: for a speed v within d metres.
    w.isCrouching=false;let top=0,brake=0,goal=this.yaw,zone=groundFor(w.worldPos.x,w.worldPos.z);const need=(v,d)=>{brake=Math.max(brake,clamp(((this.speed**2-v*v)/(2*Math.max(.4,d))-2)/3))};
    // The hand taken straight back while he goes away from the lens reins him in on his line. If it stays there he steps
    // back, half a second after he has come to stand; with Alt at once. Only a new wish turns him round.
    const back=amount>.05&&Math.cos(Math.atan2(want.x,want.z)-w.yaw)>.7&&Math.cos(this.yaw-w.yaw)<-.45;
    if(!back)this.reined=false;else if(this.speed>1.2||w._codes?.has('AltLeft'))this.reined=true;
    this.stood=this.reined&&this.speed<.03?(this.stood??0)+dt:0;
    if(this.reined){brake=1;if(this.speed<.4)this.want=0;if((this.stood>.5||w._codes?.has('AltLeft')&&this.stood>0)&&this._behind(dt))top=-.75}
    else if(amount>.05){
      goal=Math.atan2(want.x,want.z);const more=this._runs(dt,Math.abs(wrap(goal-this.yaw))<.5);top=gaits[order[this.want]].speed*(this.want?1:mix(.55,1.12,amount))+(this.want===order.length-1?more:0);
      // Straight on after a turn by key: he goes on where he is heading, and the view comes round to him, not he to the view.
      const own=wrap(this.yaw-goal);if(Math.abs(wrap(goal-w.yaw-Math.PI))<.1&&Math.abs(own)<.9&&h.align!==false)goal+=own*.9*smooth(h.looked,1.1,1.8)*(1-(this.dodge??0));
    }
    else if(this.speed<.4)this.want=0;
    const now=this.speed,p=w.worldPos;
    // A gate ahead: he comes back to a walk, halts and gets down.
    for(const g of gateAt){const d=Math.hypot(p.x-g.x,p.z-g.z),into=Math.cos(wrap(Math.atan2(g.x-p.x,g.z-p.z)-this.yaw));if(d<g.r+16+Math.max(0,now-6)*3&&into>.3){this.want=0;top=Math.min(top,gaits.walk.speed);need(gaits.walk.speed,d-g.r)}}
    if(zone==='lead'){top=0;brake=1;if(Math.abs(now)<.12){h.kind='horse';this.dismount(false,true)}}
    if(this.halting){top=0;brake=1;this.want=0;if(Math.abs(now)<.12){this.dismount();if(!this.ridden){out.x=out.z=0;return out}}}
    // Among people a walk, by the way that leaves them most room.
    let turn=0;
    if(top>0||now>1){
      const past=this._skirt(dt,goal,now);goal+=past;if(Math.abs(past)>1.1)top=Math.min(top,gaits.walk.speed);const way=this._way(dt,goal,now);turn=way.turn;top=Math.min(top,way.top);if(way.shut<99)need(0,way.shut);
      // While he goes round something the way he was sent on stays the rider's: neither the view nor the course forgets it.
      const off=smooth(Math.abs(past+turn),.04,.18);this.dodge=(this.dodge??0)+(off-(this.dodge??0))*ease(off>(this.dodge??0)?9:1.1,dt);
      // In time, and no harder than he must; and he does not speed up towards somebody he would soon have to slow down for.
      const by=(v,d)=>{top=Math.min(top,Math.sqrt(v*v+5*Math.max(0,d)));if(d<now*2.5)top=Math.min(top,Math.max(v,now));need(v,d)};
      // Through a crowd he walks; behind it he takes up the gait again that the rider asked for.
      for(const [v,d] of way.by)by(v,d);if(way.crowd<99)by(gaits.walk.speed,way.crowd-2.5);
    }
    // He will not go up a bank or down a drop.
    if(Math.abs(wrap(goal-this.yaw))<1.2)for(const [v,d] of this._bank(dt,now)){top=Math.min(top,Math.sqrt(v*v+5*Math.max(0,d-.8)));need(v,d-.8)}
    top=Math.min(top,mix(12,1.2,smooth(w.seaLevel-w._feetY,.3,.9)));if(w.seaLevel-w._feetY>.55)top*=h.swim?.shut(goal,w.seaLevel-w._feetY,.98)??1; // he stays where he can stand
    // A wall across his way: he refuses it, in time and gathered.
    // A wall ahead: he is pulled up evenly and stands with his nose before it.
    if(top>0||now>1.2){const left=this._wall(dt,goal+turn,now)-1.7;if(left<80){const a=now*now/(2*Math.max(.12,left));if(left<.15)top=0;else if(a>1.4||left<1.2)top=Math.min(top,Math.max(.5,now-a*.44));if(top<now)need(0,left)}}
    const gap=wrap(goal+turn-this.yaw),wide=Math.abs(gap);
    if(wide>1.5){top=Math.min(top,1.1);if(wide>2.2&&now>2)brake=1}else if(wide>.7)top=Math.min(top,mix(gaits.canter.speed,3.3,smooth(wide,.7,1.5)));
    // Far round he turns on the spot, and goes when his nose is nearly there.
    if(top>0&&now<1.7&&wide>1)top=Math.min(top,mix(1.1,0,smooth(wide,1,1.6)));
    const most=mix(mix(mix(1.5,1.15,smooth(now,.2,1.5)),.72,smooth(now,1.5,6.3)),.5,smooth(now,6.3,9.5)),spin=amount>.05&&!this.reined||top>0?clamp(gap*2.4,-most,most):0,shy=this._swings(this.spin||spin);
    this.spin+=shy?clamp(-this.spin,-7*dt,7*dt):clamp(spin-this.spin,-2.8*dt,2.8*dt);
    this.yaw=wrap(this.yaw+this.spin*dt);
    if(this.pace.v!==now){this.pace.v=now;if(now<.05)this.pace.a=0}
    this.speed=this.pace.update(dt,{top,hard:brake});
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw),swing=this.spin*this._hub();h.heading=this.yaw;out.x=s*this.speed-c*swing;out.z=c*this.speed+s*swing;return out;
  }
  /** Metres to a wall, a bank or a drop on the bow he will ride to the way he is sent; 99 if there is none as far as he needs to pull up. */
  _wall(dt,goal,now){
    if((this.peers=(this.peers??0)-dt)>0&&this.walled!==undefined){if(this.walled<90)this.walled-=now*dt;return this.walled}
    this.peers=.1;this.walled=99;const world=this.hero.world;if(!world)return 99;
    const far=2.1+now*.35+now*now/6.5,step=.35,bow=Math.min(1.2,.95*step/Math.max(.6,now));let {x,z,yaw}=this,y=this.gait.y;
    for(let d=step;d<far;d+=step){
      yaw+=clamp(wrap(goal-yaw),-bow,bow);x+=Math.sin(yaw)*step;z+=Math.cos(yaw)*step;const g=this._ground(x,z);if(Math.abs(g-y)>.55)return this.walled=d;y=g;
      const q=world.resolveCapsule(x,z,g,.34,1.5);if(q?.hitCount&&!/person/.test(q.hitTag??''))return this.walled=d;
    }
    return 99;
  }
  /** Room to step back: firm ground, no wall, nobody at his tail. */
  _behind(dt){
    if((this.peek=(this.peek??0)-dt)>0)return this.clear;
    this.peek=.12;this.clear=true;const s=Math.sin(this.yaw),c=Math.cos(this.yaw),y=this.gait.y;
    for(let d=.95;d<1.8&&this.clear;d+=.27){const x=this.x-s*d,z=this.z-c*d,g=this._ground(x,z);if(Math.abs(g-y)>.35||this.hero.world?.resolveCapsule(x,z,g,.36,1.5).hitCount)this.clear=false}
    return this.clear;
  }
  /** Banks and drops ahead, as far as he needs to pull up: [speed he may have there, metres to it]. */
  _bank(dt,now){
    if((this.looks=(this.looks??0)-dt)>0&&this.banks){for(const b of this.banks)b[1]-=now*dt;return this.banks}
    this.looks=.1;const s=Math.sin(this.yaw),c=Math.cos(this.yaw),far=1.15+now*.35+now*now/9,out=[],p=this.hero.walker.worldPos,at=[],n=Math.ceil(far/.55);
    for(let i=0;i<=n;i++)at.push(this._ground(p.x+s*far*i/n,p.z+c*far*i/n));
    // Over a metre and three quarters, about the length of his trunk: 32 in 100 he walks, 50 he refuses.
    const l=far/n,w=Math.min(n,Math.max(1,Math.round(1.7/l))),L=w*l;let slow=false;
    for(let i=0;i+w<=n;i++){const a=Math.abs(at[i+w]-at[i]);if(a>.5*L+.25){out.push([0,i*l+L*.5]);break}if(!slow&&a>.32*L+.18){slow=true;out.push([1.2,i*l+L*.5])}}
    return this.banks=out;
  }
  /** People near him: where they stand and, from the last look, where they are going. */
  _people(dt){
    const was=this.seen??new Map(),now=this.seen=new Map(),out=[],R=Math.max(11,3+this.speed*1.7);
    const see=(who,x,y,z,r=.27)=>{
      if(Math.abs(y-this.gait.y)>2.2||Math.hypot(x-this.x,z-this.z)>R)return;
      const p=was.get(who)??{x,z,vx:0,vz:0};
      if(dt>0&&Math.hypot(x-p.x,z-p.z)<.4){const k=ease(6,dt);p.vx+=((x-p.x)/dt-p.vx)*k;p.vz+=((z-p.z)/dt-p.vz)*k}else p.vx=p.vz=0;
      p.x=x;p.z=z;p.r=r;now.set(who,p);out.push(p);
    };
    const world=this.hero.world;
    if(world?.peopleNear)world.peopleNear(this.x,this.z,R,see);
    else for(const o of world?._collect(this.x-R,this.x+R,this.z-R,this.z+R)??[])if(o.tag?.startsWith('person'))see(o,o.cx,o.minY,o.cz,o.radius);
    return out;
  }
  /**
   * A post or the corner of a grave in his line: a horse goes round it. By a
   * little at once; along a whole wall only when it has brought him to a halt,
   * and then on the same side until the way is open again.
   */
  _skirt(dt,goal,now){
    const world=this.hero.world;if(!world)return 0;
    this.balk=now<.25?(this.balk??0)+dt:Math.max(0,(this.balk??0)-dt*.4);
    if((this.probe=(this.probe??0)-dt)<=0){
      this.probe=.12;const far=2.6+now*.8,y=this.gait.y,r=Math.min(.5,(this.wide??.62)-.03);
      const clear=(a,far)=>{const s=Math.sin(a),c=Math.cos(a);let at=y;for(let d=.45;d<far;d+=.3){const x=this.x+s*d,z=this.z+c*d,g=this._ground(x,z),q=world.resolveCapsule(x,z,g,r,1.5);if(Math.abs(g-at)>.4||q?.hitCount&&!/person/.test(q.hitTag??''))return d;at=g}return far};
      // Round it only where it ends: aslant to a long wall the way is no more open than straight on, it is only longer to the stone.
      const side=Math.sign(this.skirt??0),D=clear(goal,far),open=a=>{const l=Math.max(far,Math.min(far*1.7,D/Math.max(.2,Math.cos(a-goal))*1.2+1));return clear(a,l)>=l};let best=0;
      if(D<far){
        const most=this.balk>1.5||Math.abs(this.skirt??0)>2.2?2.7:this.balk>.5||Math.abs(this.skirt??0)>.9?2.2:.8;best=null;
        for(let a=.2;a<=most&&best===null;a+=.2)for(const k of side?[side]:[Math.sign(wrap(this.yaw-goal))||1,-(Math.sign(wrap(this.yaw-goal))||1)])if(open(goal+a*k)){best=a*k;break}
        // Nothing on this side: the next look goes to the other.
        if(best===null)best=side&&this.balk>1.2?-side*.01:0;
      }
      this.skirt=best;
    }
    return this.skirt??0;
  }
  /**
   * How wide he takes himself with a rider up. Between two graves where he has
   * come to a halt he makes himself narrow, as wide as `_skirt` looks for a way;
   * and he is not wide again before there is room.
   */
  girth(dt){
    const wide=.62,thin=.44,now=this.wide??wide;
    if((this.balk??0)>.5)this.wide=Math.max(thin,now-.5*dt);
    else if(now<wide){const next=Math.min(wide,now+.4*dt),p=this.hero.walker.worldPos;if(!this.hero.world?.resolveCapsule(p.x,p.z,this.gait.y,next+.04,1.5).hitCount)this.wide=next}
    return this.wide??wide;
  }
  /** Air between his sides and a person, with his middle at x,z and his nose along s,c. */
  static gap(x,z,s,c,p,px=p.x,pz=p.z){const dx=px-x,dz=pz-z,on=dx*s+dz*c,l=clamp(on,-.95,1.05);return Math.hypot(dx-s*l,dz-c*l)-.36-p.r}
  /** Turning on, would he swing his head or his croup into somebody? */
  /** How far before his middle he turns: at a stand about his shoulders, going on about his middle, so that the hind hooves follow the fore; and about his middle too where his croup would swing into somebody. */
  _hub(){
    let room=1;if(this.seen)for(const p of this.seen.values())room=Math.min(room,smooth(Math.hypot(p.x-this.x,p.z-this.z),2,3.4));
    return FORE*(1-smooth(Math.abs(this.speed),.3,1.4))*room;
  }
  _swings(spin){
    if(!spin||!this.seen?.size)return false;
    const a=this.yaw+Math.sign(spin)*(.10+spin*spin/14),s=Math.sin(this.yaw),c=Math.cos(this.yaw),S=Math.sin(a),C=Math.cos(a),k=this._hub(),X=this.x+k*(s-S),Z=this.z+k*(c-C);
    for(const p of this.seen.values())if(Math.hypot(p.x-this.x,p.z-this.z)<2.6){const g=Horse.gap(X,Z,S,C,p,p.x+p.vx*.35,p.z+p.vz*.35);if(g<.16&&g<Horse.gap(this.x,this.z,s,c,p)-.004)return true}
    return false;
  }
  /** The way through people nearest to the wished one, and how far it is open. */
  _way(dt,goal,now){
    const people=this._people(dt),far=2.4+now*1.7,lane=[],by=[],run=this.eager,most=gaits.gallop.speed+(run?2.2:0);let close=0,crowd=99;
    // How fast he may go by somebody depends on the room there will be between them: a trot at a metre and a half, a canter at two, a gallop at four.
    for(const p of people){
      let on=0,room=9;const dx=p.x-this.x,dz=p.z-this.z,t=Math.min(1.6,Math.hypot(dx,dz)/Math.max(now,1.5));
      for(const a of [goal,this.yaw]){const s=Math.sin(a),c=Math.cos(a),l=dx*s+dz*c+Math.min(0,p.vx*s+p.vz*c)*.8;if(a===goal)on=l;room=Math.min(room,Math.abs(dx*c-dz*s),Math.abs(dx*c-dz*s+(p.vx*c-p.vz*s)*t))}
      if(on>0&&room<4.2){if(room<(run?1.4:3.2))lane.push(on);by.push([mix(mix(gaits.trot.speed,gaits.canter.speed,run?smooth(room,.8,1.2):smooth(room,1.4,2.1)),most,run?smooth(room,1.2,2):smooth(room,2.4,4.2)),on-2])}
      if(Math.hypot(dx,dz)<5.5)close++;
    }
    // Three within seven metres of his way are a crowd, or many close by on any side: there he walks.
    lane.sort((a,b)=>a-b);for(let i=0;i+2<lane.length&&crowd===99;i++)if(lane[i+2]-lane[i]<7)crowd=lane[i];if(close>3)crowd=Math.min(crowd,3);
    this.crowded=crowd<99?3:lane.length;let best=null;
    if(people.length){
      // The faster he goes the more air he wants before him.
      const v=Math.max(now,.9),wall=this.hero.world,feet=this.gait.y,air=.16+.05*Math.max(0,now-3.5);
      for(const turn of [0,.18,-.18,.36,-.36,.56,-.56,.8,-.8,1.05,-1.05]){
        const a=goal+turn;let open=far,least=9,x=this.x,z=this.z,yaw=this.yaw;
        for(let d=0;d<far;d+=.4){
          // He cannot turn on the spot: bend towards the way.
          yaw+=clamp(wrap(a-yaw),-.42,.42);const s=Math.sin(yaw),c=Math.cos(yaw);x+=s*.4;z+=c*.4;const t=Math.min(1.6,(d+.4)/v);
          // Behind somebody who walks across, never close before him: his next steps are taken ground.
          for(const p of people){
            const px=p.x+p.vx*t,pz=p.z+p.vz*t;let g=Horse.gap(x,z,s,c,p,px,pz);if(p.vx*p.vx+p.vz*p.vz>.2)g=Math.min(g,Horse.gap(x,z,s,c,p,px+p.vx*.9,pz+p.vz*.9));
            if(g<least)least=g;if(g<air&&d<open)open=d;
          }
          if(open===far&&(d>.7&&d<1.2||d>1.9&&d<2.4)&&wall.resolveCapsule(x,z,feet,.42,1.5).hitCount)open=d;
          if(open<far)break;
        }
        const cost=Math.abs(turn)*.9+Math.abs(turn-(this.turned??0))*.35+(far-open)/far*3.2+smooth(.55,.16,Math.min(least,.55))*.5;
        if(!best||cost<best.cost-1e-6)best={turn,open,least,cost};
      }
    }
    this.turned=(this.turned??0)+((best?.turn??0)-(this.turned??0))*ease(5,dt);
    let top=12,shut=99;if(best&&best.open<far){top=Math.min(top,Math.max(0,best.open-.45)*1.1);shut=best.open-.6}
    // Somebody already beside him: no faster than one would step past.
    for(const p of people){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),on=(p.x-this.x)*s+(p.z-this.z)*c,g=Horse.gap(this.x,this.z,s,c,p);if(on>.6&&on<1.9&&g<.14){top=0;shut=0}else if(on>-.6&&g<.35)top=Math.min(top,.9)}
    return {turn:this.turned,top,shut,by,crowd};
  }
  /** What walkers must know: a horse is coming, on this line. */
  get path(){
    if(!this.visible||this.state==='none')return null;
    const o=this._path??={};o.x=this.x;o.z=this.z;o.y=this.gait.y;o.fx=Math.sin(this.yaw);o.fz=Math.cos(this.yaw);o.far=this.state==='stand'?1.6:3.4+Math.min(5.5,this.speed*2.4)+Math.max(0,this.speed-4)*1.3;
    // Let go on the open road he is heard from far off, and people go right to the verge.
    o.wide=this.eager&&this.ridden&&this.speed>5?3:0;if(o.wide)o.far=14+this.speed*2.8;return o;
  }

  // ---- every frame ----
  tick(dt){
    this.time+=dt;const h=this.hero,w=h.walker,p=w.worldPos;
    if(this.state==='none'||!w.active&&!this.ridden)return this._sleep();
    // A step longer than any man's: he was carried there.
    const hop=this.last?Math.hypot(p.x-this.last[0],p.z-this.last[1]):0;this.last=[p.x,p.z];
    if(this.state==='led'&&!this.busy&&(hop>6||this.near>26)&&!this._brought(p)){this.state='stand';this._cylinders();emit('notice',{text:`${this.name[0].toUpperCase()+this.name.slice(1)} could not come here. He waits where you left him.`})}
    const d=this.near;if(!this.body){if(d<170&&h.ready)this.load().catch(e=>console.warn('[horse]',e));return}
    if(d>220)return this._sleep();
    this.body.root.visible=true;
    let v=0;
    if(this.ridden){
      // Where the capsule got to, he is. What held it up held him up.
      const gone=Math.hypot(p.x-this.x,p.z-this.z);if(gone>3)return this._jumped();
      const real=dt>0?gone/dt:0;if(real<this.speed*.6)this.pace.v=this.speed=Math.max(real,this.speed-6*dt);else if(real<-this.speed*.4)this.pace.v=this.speed=Math.min(0,this.speed+4*dt);
      this.x=p.x;this.z=p.z;v=real;
    }else if(this.state==='led'){v=this._follow(dt,p);if(this.state==='led')this._apart(dt,p)}else if(this.state==='home')v=this._goHome(dt);else if(this.state==='aside')v=this._aside(dt);
    else{this.spin*=1-ease(6,dt)}
    this.v=(this.v??0)+(v-(this.v??0))*ease(12,dt);
    this.gait.update(dt,{x:this.x,z:this.z,yaw:this.yaw,gait:this.ridden?this.pace.gait:this.pace.follow(dt,this.v),push:this.ridden?this.pace.push:null,coil:this.ridden?this.pace.coil:0,ground:(x,z)=>this._ground(x,z)});
    // He looks at whoever comes, now and then somewhere else.
    if((this.glance=(this.glance??0)-dt)<0){this.glance=2+3*((this.time*7.31)%1);this.aim=[((this.time*3.17)%1-.5)*.9,((this.time*5.3)%1-.4)*.22]}
    let [a,b]=this.aim;if(this.state==='stand'&&d<4){const g=wrap(Math.atan2(p.x-this.x,p.z-this.z)-this.yaw);if(Math.abs(g)<2){a=clamp(g,-1,1)*.8;b=0}}
    if(this.v>.3){a*=.25;b*=.3}
    this.look.turn+=(a-this.look.turn)*ease(2,dt);this.look.up+=(b-this.look.up)*ease(2,dt);
    this.body.pose(this.gait,dt,this.look);this.dust?.step(dt,w.engine?.sunDir);
    if(this.state==='stand'||this.state==='home'||this.state==='aside'){this._cylinders();this.body.rein([this._own(.10,1.02,.30),this._own(-.10,1.02,.30)],.035)}
  }
  _sleep(){if(this.body)this.body.root.visible=false}
  _own(x,y,z){const v=this.body.withers.clone();v.set(x,y+this.gait.body.y,z);return v}
  _cylinders(){const s=Math.sin(this.yaw),c=Math.cos(this.yaw);this.cylinders.forEach((o,i)=>{const k=i?.42:-.42;o.cx=this.x+s*k;o.cz=this.z+c*k;o.minY=this.gait.y;o.maxY=this.gait.y+1.45})}
  /** The visitor travelled. A ridden horse comes along if the place is outside the walls. */
  _jumped(){
    const p=this.hero.walker.worldPos;
    if(groundFor(p.x,p.z)==='ride'){this.x=p.x;this.z=p.z;this.yaw=this.hero.walker.yaw+Math.PI;this.speed=0;this.gait.place(this.x,this.z,this.yaw,(x,z)=>this._ground(x,z));return}
    this.state='stand';this.hero.kind='foot';this.hero.appear(false);emit('dismount',{id:this.name});
  }
  /** Lykos was carried across the map with the halter in his hand: Korax comes along. False: no horse may stand there. */
  _brought(p){
    if(this._ground(p.x,p.z)>118&&p.x>-200&&p.x<110)return false;
    const h=this.hero,world=h.world,yaw=h.walker.yaw+Math.PI,s=Math.sin(yaw),c=Math.cos(yaw),feet=h.walker._feetY;
    const open=(x,z,r)=>{const y=this._ground(x,z);return Math.abs(y-feet)<.6&&!world?.resolveCapsule(x,z,y,r,1.5).hitCount};
    // Nose, girth and croup need room.
    const at=beside({x:p.x,z:p.z,yaw:h.walker.yaw,radius:.45,gap:1.9,free:(x,z,r)=>r<.3?open(x,z,r):[-.85,0,.85].every(k=>open(x+s*k,z+c*k,r))});
    if(!at)return false;
    [this.x,this.z]=at;this.yaw=yaw;this.speed=this.spin=this.hung=0;this.trail=[];this.gait.place(this.x,this.z,yaw,(x,z)=>this._ground(x,z));return true;
  }
  _follow(dt,p){
    const t=this.trail,d=this.near;
    if(d>14||this._ground(p.x,p.z)>118&&p.x>-200&&p.x<110){this.state='stand';this._cylinders();emit('notice',{text:d>14?'He has let go of the horse.':`${this.name[0].toUpperCase()+this.name.slice(1)} stays below. No horses on the Acropolis.`});return 0}
    if(!t.length||Math.hypot(p.x-t[0][0],p.z-t[0][1])>.2){t.unshift([p.x,p.z]);if(t.length>90)t.pop()}
    // He keeps his head by the leader's right shoulder.
    const m=this.hero.motion?.yaw??this.hero.walker.yaw+Math.PI,back=t[Math.min(t.length-1,8)],a=t.length>3?Math.atan2(p.x-back[0],p.z-back[1]):m,gx=p.x-Math.sin(a)*1.05-Math.cos(a)*.66,gz=p.z-Math.cos(a)*1.05+Math.sin(a)*.66;
    const dx=gx-this.x,dz=gz-this.z,ahead=dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw),lead=Math.hypot(this.hero.walker.velocity.x,this.hero.walker.velocity.z);
    const aimX=p.x-Math.cos(a)*.66+Math.sin(a)*.9-this.x,aimZ=p.z+Math.sin(a)*.66+Math.cos(a)*.9-this.z,gap=wrap(Math.atan2(aimX,aimZ)-this.yaw);
    let want=lead<.1&&ahead<.45?0:clamp(lead+ahead*1.3,0,4.2);if(Math.abs(gap)>1)want=Math.min(want,.9);
    // Led through a crowd he waits for whoever is at his nose.
    const asked=want>0;if(asked)want=Math.min(want,this._way(dt,this.yaw,this.speed).top);
    // Left behind at a corner: in the leader's own footsteps, which are known to be good.
    let turn=gap,at=0,best=1e9;
    if(this.behind=d>(this.behind?1.9:2.3)){
      for(let i=0;i<t.length;i++){const e=Math.hypot(t[i][0]-this.x,t[i][1]-this.z);if(e<best){best=e;at=i}}
      const to=t[Math.max(0,at-4)],dx=to[0]-this.x,dz=to[1]-this.z,l=Math.hypot(dx,dz)||1,a=Math.atan2(dx,dz);turn=wrap(a-this.yaw);
      // The distance calls him, wherever he looks. Only somebody in the way keeps him.
      want=clamp(d-1.2,.6,4.2);if(Math.abs(turn)>1.2)want=.5;
      for(const p of asked?this.seen.values():this._people(dt))if((p.x-this.x)*dx+(p.z-this.z)*dz>0&&Horse.gap(this.x+dx/l*.35,this.z+dz/l*.35,dx/l,dz/l,p)<.1)want=0;
      this.hung=want>0&&(this.went??0)<.2?(this.hung??0)+dt:Math.max(0,(this.hung??0)-dt*.5);
      // Hanging all the same: he is drawn through where the man went.
      if(this.hung>.8&&best<2.4&&Math.abs(this._ground(to[0],to[1])-this._ground(this.x,this.z))<.75){const v=Math.min(1.1,want);this.yaw=wrap(this.yaw+clamp(turn,-1.5*dt,1.5*dt));this.speed=v;this.x+=dx/l*Math.min(l,v*dt);this.z+=dz/l*Math.min(l,v*dt);return v}
    }else this.hung=0;
    this.speed+=clamp(want-this.speed,-3.5*dt,2.6*dt);const spin=this.speed>.08?clamp(turn*2.2,-1.5,1.5):0;this.spin+=clamp(spin-this.spin,-5*dt,5*dt);this.yaw=wrap(this.yaw+this.spin*dt);
    return this.went=this._step(dt);
  }
  /**
   * Pressed together by a wall, each keeps his own room. The horse swings nose
   * or croup out of the stone, then steps aside from the man; where he
   * cannot, the man gives way.
   */
  _apart(dt,p){
    const world=this.hero.world;if(!world||dt<=0||this.hung>.8)return;
    let s=Math.sin(this.yaw),c=Math.cos(this.yaw),mx=0,mz=0,spin=0;
    for(const k of [.8,-.72]){
      const x=this.x+s*k,z=this.z+c*k,q=world.resolveCapsule(x,z,this.gait.y+.25,.27,1.1);
      if(!q?.hitCount||/person/.test(q.hitTag??''))continue;
      const dx=q.x-x,dz=q.z-z;if(Math.hypot(dx,dz)>.7)continue;mx+=dx*.5;mz+=dz*.5;spin+=(dx*c-dz*s)/k;
    }
    this.yaw=wrap(this.yaw+clamp(spin*6,-1.3,1.3)*dt);
    s=Math.sin(this.yaw);c=Math.cos(this.yaw);
    const dx=p.x-this.x,dz=p.z-this.z,l=clamp(dx*s+dz*c,-.95,1.0);let nx=dx-s*l,nz=dz-c*l;const d=Math.hypot(nx,nz)||1e-3,over=.60-d;nx/=d;nz/=d;
    if(over>0){mx-=nx*over;mz-=nz*over}
    const m=Math.hypot(mx,mz);if(m<.004)return;
    const v=Math.min(m*9,1.3)*dt/m,X=this.x+mx*v,Z=this.z+mz*v,q=world.resolveCapsule(X,Z,this.gait.y,.34,1.5),free=Math.abs(this._ground(X,Z)-this._ground(this.x,this.z))<.3;
    if(free){this.x=q?.hitCount?q.x:X;this.z=q?.hitCount?q.z:Z}
    if(over>.02){
      const w=this.hero.walker,go=Math.min(over*6,.8)*dt,g=world.resolveCapsule(p.x+nx*go,p.z+nz*go,w._feetY,w.playerRadius,1.6),x=g?.hitCount?g.x:p.x+nx*go,z=g?.hitCount?g.z:p.z+nz*go;
      if(Math.abs(this._ground(x,z)-w._feetY)<.25){p.x=x;p.z=z}
    }
  }
  /** How freely the man can walk on: the rope is about three metres long. */
  get rope(){return this.state==='led'?1-smooth(this.near,2.4,3.3):1}
  /** On his own feet: forward at his speed, round what stands in the way. */
  _step(dt){
    if(dt<=0)return 0;
    const here=this._ground(this.x,this.z);let x=this.x,z=this.z;
    // Steps and slopes, but no terrace wall and no drop: along it, or not at all.
    for(const turn of [0,.7,-.7,1.3,-1.3]){
      const a=this.yaw+turn,l=this.speed*dt*Math.cos(turn),X=this.x+Math.sin(a)*l,Z=this.z+Math.cos(a)*l,n=.55;
      if(Math.abs(this._ground(X,Z)-here)>.34||Math.abs(this._ground(X+Math.sin(a)*n,Z+Math.cos(a)*n)-here)>.62)continue;
      x=X;z=Z;break;
    }
    const q=this.hero.world?.resolveCapsule(x,z,this.gait.y,.36,1.5);if(q?.hitCount&&!/person/.test(q.hitTag??'')&&Math.abs(this._ground(q.x,q.z)-here)<.4){x=q.x;z=q.z}
    const v=Math.hypot(x-this.x,z-this.z)/dt;this.x=x;this.z=z;return v;
  }
  /** After his body is posed: reins into his hands. */
  hands(){
    const h=this.hero,m=h.motion,b=this.body;if(!b||!this.visible)return;
    if(this.state==='led'||this.ridden||this.busy&&this.u>.75){
      const inv=b.root.quaternion.clone().invert(),grab=s=>{const v=h.body.pose.hold(s,this._own(0,0,0)).multiplyScalar(m.scale),c=Math.cos(m.yaw),n=Math.sin(m.yaw);return v.set(v.x*c+v.z*n+m.x-b.root.position.x,v.y+m.y-b.root.position.y,v.z*c-v.x*n+m.z-b.root.position.z).applyQuaternion(inv).divideScalar(SIZE)};
      b.rein(this.state==='led'?[grab('R')]:[grab('L'),grab('R')],this.state==='led'?.10:.05);
    }else if(this.busy)b.rein([this._own(.10,1.02,.30),this._own(-.10,1.02,.30)],.035);
  }
}

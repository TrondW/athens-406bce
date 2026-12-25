// What a visitor hears from where he stands. Sounds belong to places, people,
// animals and trees; this file decides ten times a second which of them carry
// to the ear, how loud, how dull, from where, and in what kind of space.
//
// Made sounds and recordings alike come from src/sound (voices, places, rooms).
// Never more than LIMIT channels at once, nearest and loudest first. A channel
// is one filter, one level, one direction and one feed to the room.
import {emitters as placed,gather,hearths,spaces,dark} from '../sound/places.js';
import {hallAt} from '../sound/halls.js';
import {findFires} from './night-lights.js';
import {rooms} from '../sound/rooms.js';
import {voices} from '../sound/voices.js';
import {Bed,piece} from '../sound/weave.js';
import {ANCIENT_STREAMS} from '../city/athens_master_plan.js';
import {on,off} from '../game/bus.js';
const h=Math.hypot,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),level=db=>10**(db/20);
export const LIMIT=32,SMALL=18,SHOTS=5,FIRES=4;                          // five are kept back for steps and single sounds
export {placed as emitters};
const ease=(p,v,t,s)=>p.setTargetAtTime(v,t,s);
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
/** Loudness lost on the way: 6 dB for each doubling beyond three metres. */
export const lost=(d,near=0)=>-20*Math.log10(Math.max(1.2,Math.max(0,d-near)+(near?3:0))/3);
/** Air and dust take the top off far sounds. */
export const dull=d=>18000/(1+d/55);

// Which way a sound lies, in words, for the written descriptions.
export function direction(ahead,right){
  const a=Math.atan2(right,ahead),k=Math.abs(a);
  return k<.5?'ahead':k>2.6?'behind you':a>0?(k>1.9?'behind you, right':'to the right'):(k>1.9?'behind you, left':'to the left');
}
/** What the walls round the listener make of a sound. d: ten distances round him. */
export function enclosure(d,{roof=false,temple=false,high=false}={}){
  if(temple)return 'temple';if(roof)return 'room';
  const n=d.length,half=n/2;let lane=0,close=0,mid=0;
  for(let i=0;i<n;i++){if(d[i]<16)close++;if(d[i]<27)mid++;if(i<half&&d[i]+d[i+half]<9)lane++}
  // Near walls on both sides but not all round: a lane, however near its far ends seem.
  return lane>=2&&lane<half?'lane':close>=n-1?'court':mid>=n*.4?'square':high?'hill':'open';
}
/** The wind of a late summer day: still at dawn, the sea breeze after noon. */
export const breeze=hour=>.22+.62*Math.exp(-(((hour-15.2)/3.6)**2));
export function gust(t){const a=Math.sin(t*.21)+.8*Math.sin(t*.093+1.3)+.55*Math.sin(t*.37+4.1)+.35*Math.sin(t*.83+.4)+.2*Math.sin(t*1.9);return clamp(.5+a*.24,0,1)}
// How a chorus of insects swells and sinks: never on one beat. -1..1
const sway=(t,k,s)=>Math.sin(t/s*6.283+k*9.1)*.6+Math.sin(t/(s*.37)*6.283+k*3.7)*.4;
const kinds=[[2,'cypress'],[.76,'plane'],[.5,'olive'],[0,'pine']];

class Channel{
  constructor(s,e,y,t){
    const c=s.ctx;this.s=s;this.e=e;this.y=y;this.low=c.createBiquadFilter();this.low.type='lowpass';this.low.frequency.value=9000;this.low.Q.value=.4;
    this.gain=c.createGain();this.gain.gain.value=0;this.pan=c.createPanner();const p=this.pan;p.panningModel=s.simple?'equalpower':'HRTF';p.distanceModel='linear';p.rolloffFactor=0;
    this.send=c.createGain();this.send.gain.value=0;
    this.low.connect(this.gain);this.gain.connect(p);p.connect(s.audio._bus(e.group));this.gain.connect(this.send);this.send.connect(s.audio._send?.(e.group)??s.roomIn);
    this.next=t+(e.way==='loop'?0:rand(.05,Math.min(4,e.every?.[1]??2)*.6));this.wall=0;this.off=0;this.fresh=true;this.sources=new Set();
  }
  place(ahead,right,up,t,quick){
    const p=this.pan,s=quick?.001:.06;if(p.positionX){if(this.fresh){p.positionX.value=right;p.positionY.value=up;p.positionZ.value=-ahead}else{ease(p.positionX,right,t,s);ease(p.positionY,up,t,s);ease(p.positionZ,-ahead,t,s)}}else p.setPosition(right,up,-ahead);
    this.fresh=false;
  }
  /** One take at `at`. Returns its length, or 0 when nothing is ready yet. */
  hit(id,at,{db=0,rate=1,only=null,long=0,rise=.3,fall=.5}={}){
    const b=this.s.bank.get(id,this.rank??5,only);if(!b)return 0;const c=this.s.ctx;
    if(long){
      const n=piece(c,b.buffer,this.low,{at,long,rise,fall,gain:level(db-b.loud),rate});b.playing=(b.playing??0)+1;this.sources.add(n);n.onended=()=>{b.playing--;this.sources.delete(n);n.off()};this.source=n;return long;
    }
    const n=c.createBufferSource(),g=c.createGain();n.buffer=b.buffer;n.playbackRate.value=rate;g.gain.value=level(db-b.loud);n.connect(g);g.connect(this.low);
    b.playing=(b.playing??0)+1;this.sources.add(n);n.onended=()=>{b.playing--;this.sources.delete(n);n.disconnect();g.disconnect()};
    n.start(at);this.source=n;return b.buffer.duration/rate;
  }
  /** Fade, then let go. */
  leave(t,s=.25){ease(this.gain.gain,0,t,s);this.off=t+s*6;for(const n of this.sources)try{n.stop(this.off)}catch{}}
  drop(){for(const n of this.sources)try{n.stop()}catch{};this.low.disconnect();this.gain.disconnect();this.pan.disconnect();this.send.disconnect()}
}
// How a place plays. Each answers with the seconds until it wants to go on.
const ways={
  once(c,e,t){const id=pick(e.say),n=c.hit(id,t,{db:rand(-2.5,1),rate:rand(.95,1.05)});return n?n+rand(...e.every):.25},
  // Several workers, each with a beat of his own, stopping when it suits him.
  team(c,e,t){
    c.men??=Array.from({length:e.team},()=>({at:t+rand(0,2),left:0,beat:rand(...e.beat),db:rand(-4,0),rate:rand(.92,1.08)}));let soon=1e9;
    for(const m of c.men){
      while(m.at<t+.32){
        if(m.left<=0){m.left=Math.round(rand(4,15));m.beat=rand(...e.beat)}
        if(!c.hit(e.say[0],Math.max(t,m.at),{db:m.db+rand(-3,.5),rate:m.rate*rand(.985,1.015)}))return .25;
        m.at=Math.max(t,m.at)+m.beat*rand(.94,1.07);if(--m.left<=0)m.at+=rand(...e.every);
      }
      soon=Math.min(soon,m.at-t);
    }
    return Math.max(.1,soon-.15);
  },
  bout(c,e,t){let at=t;for(let i=0,k=Math.round(rand(...e.bout));i<k;i++){const n=c.hit(pick(e.say),at,{db:rand(-5,1),rate:rand(.94,1.06)});if(!n)return .25;at+=rand(.12,.6)*Math.max(.3,n)}return at-t+rand(...e.every)},
  // One calls, and before long another answers from somewhere else.
  call(c,e,t){
    let at=t;c.pitch??=rand(.86,1.14);c.own??=Math.floor(Math.random()*9);
    for(let i=0,k=Math.round(rand(...e.bout));i<k;i++){const n=c.hit(e.say[0],at,{db:rand(-3,0),rate:c.pitch*rand(.97,1.03),only:c.own%voices[e.say[0]].n});if(!n)return .25;at+=n+rand(.08,.5)}
    for(const o of c.s.live.values())if(o!==c&&o.e.tribe===e.tribe&&!o.off&&Math.random()<.6)o.next=Math.min(o.next,at+rand(.4,3.2));
    return at-t+rand(...e.every);
  },
  // A galley: six pulls to a phrase of the pipe, then the men rest.
  crew(c,e,t){
    if(!c.pulls||c.pulls<=0)c.pulls=Math.round(rand(5,9));
    const n=c.hit('stroke',t,{db:-4});if(!n||!c.s.bank.get('oars'))return .3;for(let k=0;k<3;k++)c.hit('oars',t+.44+k*2.2,{db:rand(-1.5,.5),rate:rand(.96,1.04)});
    return --c.pulls>0?6.6:6.6+rand(...e.every);
  },
  // Goes on for ever: pieces laid over each other (src/sound/weave.js).
  loop(c,e,t){const long=rand(4.5,9),x=c.source?1.6:.2,n=c.hit(pick(e.say),t,{long,rise:x,fall:1.6,rate:rand(.97,1.03)*(e.rate??1)});return n?long-1.6:.2},
  // Goes on for a while, then rests: a cicada, a quern, a wheel.
  spell(c,e,t){const long=rand(...(e.spell??[8,34])),[rise,fall]=e.edge??[.35,.5],n=c.hit(pick(e.say),t,{long,rise,fall,rate:(c.pitch??=rand(.95,1.05))*rand(.99,1.01),db:rand(-2.5,.5)});return n?long+rand(...(e.every??[3,12])):.2},
  // People who talk with each other take turns; he who has spoken waits for an answer.
  turn(c,e,t){
    const all=c.s.circles,o=all.get(e.circle)??all.set(e.circle,{free:0,who:null}).get(e.circle);if(o.free>t+.05)return o.free-t+rand(.05,.5);
    if(o.who===e.id&&Math.random()<.7){o.who=null;return rand(.5,1.6)}
    const laugh=e.laugh&&Math.random()<.09,id=laugh?e.laugh:e.say[0],v=voices[id],k=v.persons,m=k?v.n/k:1,turn=k&&!laugh?(c.said=((c.said??Math.floor(Math.random()*m))+1+Math.floor(Math.random()*(m-1)))%m):0,only=k&&!laugh?e.own%k+k*turn:null,n=c.hit(id,t,{db:rand(-3,1),rate:e.pitch*rand(.985,1.015),only});if(!n)return .25;
    o.free=t+n*rand(.86,1.02)+(Math.random()<.25?rand(.6,2.4):.1);o.who=e.id;return n+rand(.6,4);
  },
};

export class Soundscape{
  constructor(audio,ground){
    this.audio=audio;this.ground=ground;this.ctx=audio.ctx;this.bank=audio.bank;this.now=[];this.live=new Map();this.beds={};this.simple=audio.simple;
    this.roomIn=audio.desk?.back??this.ctx.createGain();this.halls=new Map();this.rays=new Array(10).fill(99);this.ray=0;this.turn=0;this.kind='open';this.want='open';this.held=0;
    this.trees=[];this.treesAt=null;this.hushed=new Map();this.extra=new Map();this.forced={};this.cells=null;this.last=null;this.speed=0;this.steps=new Map();this.rain=0;this.cost=[];this.crowdAt=0;this.circles=new Map();this.limit=audio.simple?SMALL:LIMIT;this.waves=0;
    this.act=0;this.offs=[['act',d=>{this.act=d?.n??0}]];for(const [n,f] of this.offs)on(n,f);
  }
  // ---- things others may add: a flock, a burning kiln, a cart ----
  add(e){this.extra.set(e.id,{group:'voices',reach:60,db:-28,when:()=>true,way:'once',every:[2,8],...e})}
  remove(id){this.extra.delete(id)}
  /** Hold a sound that is all round, e.g. ('assembly',-24). null ends it. */
  hold(id,db){if(db===null)delete this.forced[id];else this.forced[id]=db}

  _bed(id,group,o){return this.beds[id]??=new Bed(this.audio,id,group,o)}
  /** File every sound under each cell of 64 m that it can reach, a little at a time. */
  *_file(){
    const cells=new Map(),c=64,w=this.audio.world,root=w?.fires?.root;let n=0,list=yield* gather();
    // Every fire that burns in the city, once. An oven imagined behind a door
    // gives way where a real one is drawn.
    if(root){
      this.fires=hearths(yield* findFires(root,{rooms:true,skip:w.fires.skip}));
      list=[...list.filter(e=>!e.fire||!this.fires.some(f=>h(f.at[0]-e.at[0],f.at[1]-e.at[1])<4)),...this.fires];
    }
    for(const e of list){
      if(e.people&&!this.audio.people||e.animals&&!this.audio.animals)continue;const r=e.reach;if(++n%20===0)yield;
      for(let i=Math.floor((e.at[0]-r)/c);i<=Math.floor((e.at[0]+r)/c);i++)for(let j=Math.floor((e.at[1]-r)/c);j<=Math.floor((e.at[1]+r)/c);j++){const k=i*4096+j;(cells.get(k)??cells.set(k,[]).get(k)).push(e)}
    }
    this.cells=cells;
  }
  _near(x,z){
    if(!this.cells){this.filing??=this._file();const until=performance.now()+(this.audio.offline?1e9:.6);while(performance.now()<until&&!this.filing.next().done);if(!this.cells)return []}
    return this.cells.get(Math.floor(x/64)*4096+Math.floor(z/64))??[];
  }
  /** Which trees stand near, from the crowns the plants keep for their shadows. */
  _crowns(x,z){
    if(!this.crowns){this.crowns=[];this.audio.world?.monuments?.traverse?.(o=>{if(o.userData?.crowns)this.crowns.push(o.userData.crowns)})}
    const near=new Map();for(const c of this.crowns)for(let i=0;i<c.length;i+=7)if(Math.abs(c[i]-x)<32&&Math.abs(c[i+2]-z)<32){const k=c[i+4]/c[i+3];near.set(Math.round(c[i]*2)+','+Math.round(c[i+2]*2),kinds.find(q=>k>=q[0])[1])}
    return near;
  }
  _trees(x,z){
    const w=this.audio.world?.collision;if(!w?._collect||this.treesAt&&h(x-this.treesAt[0],z-this.treesAt[1])<5)return;
    this.treesAt=[x,z];this.trees=[];const crown=this._crowns(x,z);
    for(const c of w._collect(x-30,x+30,z-30,z+30))if(c.tag==='tree'){const d=h(c.cx-x,c.cz-z);if(d<30)this.trees.push({x:c.cx,z:c.cz,y:c.minY+4.2,kind:crown.get(Math.round(c.cx*2)+','+Math.round(c.cz*2))??'olive',u:hash(c.cx,c.cz)})}
  }
  _clear(ox,oy,oz,x,y,z){const w=this.audio.world?.collision;return w?.raycastCameraArm?w.raycastCameraArm(ox,oy,oz,x,y,z,.05):1}
  _hall(t){
    if(this.kind!==this.shown){
      const go=buffer=>{
        if(this.shown===this.kind)return;let a=this.halls.get(this.kind);
        if(!a){const c=this.ctx,v=c.createConvolver(),g=c.createGain();v.normalize=false;v.buffer=buffer;g.gain.value=0;this.roomIn.connect(v);v.connect(g);g.connect(this.audio._masterGain);this.halls.set(this.kind,a={v,g})}
        a.off=0;this.shown=this.kind;const now=this.ctx.currentTime;for(const [id,o] of this.halls){const on=id===this.kind;ease(o.g.gain,on?level(rooms[id].wet):0,now,on?.35:.5);if(!on)o.off||=now+4}
      };
      this.bank.room(this.kind,go);
    }
    for(const [id,o] of this.halls)if(o.off&&t>o.off&&id!==this.shown){this.roomIn.disconnect(o.v);o.v.disconnect();o.g.disconnect();this.halls.delete(id)}
  }
  _moving(pos,t,dt,hour,rain){
    // Things that move or belong to someone near by.
    const out=[],a=this.audio,x=pos.x,z=pos.z,feet=pos.y-1.6;
    if(a.animals&&rain<.15){
      const heat=clamp((hour-6.6)/1.2,0,1)*clamp((19.4-hour)/.5,0,1);
      if(heat>.05){let n=0;for(const q of this.trees)q.d=h(q.x-x,q.z-z);this.trees.sort((p,q)=>p.d-q.d);
        for(const q of this.trees){if(q.u>.42*heat+.08||q.kind==='cypress')continue;const k='cicada/'+Math.round(q.x*4)+','+Math.round(q.z*4);
          // He falls silent when somebody comes under his tree.
          if(q.d<4.2&&this.speed>.35)this.hushed.set(k,t+rand(11,34));const s=this.hushed.get(k);if(s>t){this.live.get(k)?.leave(t,.012);this.live.get(k)&&this._gone(k);continue}if(s)this.hushed.delete(k);
          this.steady??=new Map();let e=this.steady.get(k);if(!e){e={id:k,text:'A cicada in the '+(q.kind==='pine'?'pine':q.kind==='plane'?'plane tree':'olive tree'),group:'ambience',at:[q.x,q.z,0],y:q.y,reach:30,db:-38,way:'spell',spell:[9,46],every:[4,22],edge:[.25,.4],say:[q.u<.09?'cicada-large':'cicada'],slow:1.6};this.steady.set(k,e)}
          out.push(e);if(++n>=5)break}
      }
      if(this.hushed.size>60)for(const [k,s] of this.hushed)if(s<t)this.hushed.delete(k);
      if(this.steady?.size>90)this.steady.clear();
      if(dark(hour)||hour>19.7){let n=0;for(const q of this.trees){if(q.u<.55)continue;const k='night/'+Math.round(q.x*4);if(h(q.x-x,q.z-z)<3&&this.speed>.35){this.hushed.set(k,t+rand(8,25))}if(this.hushed.get(k)>t)continue;
        out.push({id:k,text:'A tree cricket',group:'ambience',at:[q.x,q.z,0],y:q.y-1.5,reach:26,db:-37,way:'spell',spell:[5,24],every:[2,14],say:[q.u<.8?'tree-cricket':'field-cricket'],slow:.8});if(++n>=3)break}}
      // Birds overhead and about the eaves. Each phrase comes from somewhere else.
      const near=this.shore!==null&&this.shore<260,rock=pos.y>112&&h(x,z)<260,town=x>-960&&x<820&&z>-1050&&z<720,cool=hour<10||hour>16.5,leaf=this.leaf,bees=hour>7&&hour<18&&!!leaf&&leaf.olive+leaf.pine+leaf.plane>.15;
      if(hour>5.3&&hour<19.8)for(const [id,text,db,r,up,every] of [['swallows','Swallows',-35,34,13,cool?[2,9]:[6,26]],near?['gull','Gulls',-31,46,16,[4,19]]:['sparrows','Sparrows',-35,15,4,cool?[1.2,8]:[4,20]],town?['turtle-dove','A turtle dove',-37,38,6,[14,50]]:['lark','A crested lark',-35,42,5,[5,24]],
        rock?['jackdaw','Jackdaws',-33,40,15,[3,16]]:['swifts','Swifts',-37,44,22,hour>17||hour<8?[4,22]:[30,110]],['bee','A bee',bees?-46:-99,2.4,.2,[30,110]]]){
        if(db<-90)continue;const o=this.rovers??={};let e=o[id];if(!e||t>e.move){const u=Math.random()*6.283,d=r*rand(.5,1.3);e=o[id]={id:'rover/'+id,text,group:'ambience',at:[x+Math.cos(u)*d,z+Math.sin(u)*d,0],y:pos.y+up*rand(.5,1.4),reach:r*2.4,db,way:'once',say:[id],every,move:t+rand(6,16)}}out.push(e)}
      // Scops owls keep time with each other all night from May to September.
      if(dark(hour)&&rain<.1)for(const [i,ang] of [.7,3.9].entries()){const k=Math.round(x/160),m=Math.round(z/160);out.push({id:`scops/${i}/${k},${m}`,text:'A scops owl',group:'ambience',at:[k*160+Math.cos(ang)*70,m*160+Math.sin(ang)*70,0],y:pos.y+7,reach:230,db:-24+i*-2,way:'once',say:['scops-owl'],every:[2.3+i*.4,2.9+i*.4]})}
    }
    // The nearest reach of the two rivers.
    let bx=0,bz=0,bd=90;for(const s of [ANCIENT_STREAMS.eridanos,ANCIENT_STREAMS.ilissos])for(let i=0;i<s.pts.length-1;i++){const [p,q]=s.pts[i],[u,w]=s.pts[i+1],vx=u-p,vz=w-q,k=clamp(((x-p)*vx+(z-q)*vz)/(vx*vx+vz*vz||1),0,1),cx=p+vx*k,cz=q+vz*k,d=h(x-cx,z-cz);if(d<bd){bd=d;bx=cx;bz=cz}}
    this.water=bd;if(bd<80){const e=this.brook??={id:'stream',text:'Running water',group:'ambience',at:[0,0,0],reach:82,near:1.5,db:-31,way:'loop',say:['stream']};e.at[0]=bx;e.at[1]=bz;e.y=this.brookY=this.brookY===undefined||t>(this.brookT??0)?(this.brookT=t+2,this.ground(bx,bz)):this.brookY;out.push(e)}
    if(a.people){
      const folk=(a.world?.folk?.()??globalThis.window?.__FOLK)?.life?.people;
      if(folk){
        const walkers=[];let speakers=0,talk=0;
        for(const p of folk){const dx=p.x-x,dz=p.z-z,d=dx*dx+dz*dz;if(d>1100)continue;if(d<900)talk++;
          if(p.walker&&p.speed>.25&&d<150)walkers.push([d,p]);
          const w=p.act==='chisel'?['Chiselling stone','chisel','team',-29]:p.act==='wheel'?['A potter’s wheel','wheel','loop',-33]:p.act==='pound'?['Pestle and mortar','mortar','team',-31]:p.act==='sweep'?['Sweeping','sweep','bout',-34]:null;
          if(w&&p.shown!==false)out.push(p._work??={id:'work/'+p.id,text:w[0],group:'voices',at:[p.x,p.z,0],y:p.y+.8,reach:32,db:w[3],way:w[2]==='loop'?'spell':w[2],spell:[14,50],say:[w[1]],team:1,beat:w[1]==='chisel'?[.24,.36]:[.5,.68],bout:[2,5],every:[1,5]});
          if(p.act==='talk'&&d<520&&speakers<7){speakers++;const child=p.look?.age==='child',woman=p.look?.sex==='women',e=p._voice??={id:'talk/'+p.id,text:'People talking',group:'voices',at:[0,0,0],reach:26,db:-26,near:.1,way:'turn',say:[child?'talk-child':woman?'talk-woman':'talk-man'],laugh:child?null:woman?'laugh-woman':'laugh-man',own:Math.floor(hash(p.x*3.1,p.z*1.7)*997),pitch:.94+.12*hash(p.z,p.x),every:[.1,1.1]};e.circle=Math.round(p.x/4.5)+','+Math.round(p.z/4.5);e.at[0]=p.x;e.at[1]=p.z;e.y=p.y+1.5;out.push(e)}
        }
        this.crowd=talk;walkers.sort((p,q)=>p[0]-q[0]);
        for(const [d,p] of walkers.slice(0,3)){const s=p._steps??={gone:rand(0,.7),side:0};s.gone+=p.speed*dt;if(s.gone>.68){s.gone%=.68;s.side^=1;this.step(p.x,p.y,p.z,{speed:p.speed,bare:p.look?.shod===false,db:-43,own:false,right:!!s.side})}}
      }
      const carts=a.world?.traffic?.getDynamicColliders?.();
      if(carts)for(let i=0;i<carts.length;i++){const c=carts[i],d=h(c.cx-x,c.cz-z);if(d>75)continue;
        const m=(this.carts??=[])[i]??={x:c.cx,z:c.cz,v:0,e:{id:'cart/'+i,text:'An ox cart',group:'voices',at:[0,0,0],reach:72,near:1,db:-29,way:'loop',say:['cart']},gone:0},v=h(c.cx-m.x,c.cz-m.z)/Math.max(.05,dt);m.v+=(Math.min(3,v)-m.v)*.3;m.x=c.cx;m.z=c.cz;
        m.e.at[0]=c.cx;m.e.at[1]=c.cz;m.e.y=c.minY+.6;m.e.db=-29+20*Math.log10(clamp(m.v/1.3,.02,1.3));m.e.rate=clamp(.75+m.v*.2,.7,1.2);if(m.v>.12){out.push(m.e);m.gone+=m.v*dt;if(d<26&&m.gone>.62){m.gone%=.62;this.shot('hoof-stone',c.cx,c.minY+.3,c.cz,{db:-34,rate:rand(.72,.85),group:'voices'})}}}
    }
    // Hearths of the rooms that are furnished only while someone is near.
    for(const r of a.world?.rooms?.()??[])if(r.fire){const p=r.fire;out.push(r.crackle??={id:'room-hearth/'+r.spec.name,text:'A fire crackling',group:'ambience',fire:true,at:[p.x,p.z,0],y:p.y,reach:13,db:-35,way:'loop',say:['fire']})}
    for(const e of this.extra.values()){const p=typeof e.at==='function'?e.at():e.at;if(!p)continue;e.where=p;if(e.when(hour))out.push(e)}
    return out;
  }
  /** What is underfoot. The city knows paving, floors, water and the rest. */
  surface(kind,x,z){
    if(kind==='water'||kind==='wood'||kind==='sand'||kind==='gravel'||kind==='grass'||kind==='stubble')return kind;
    if(kind==='clay')return 'dirt';
    if(kind==='interior')return this.temple?'stone':'dirt';                 // house floors were beaten earth
    if(kind!=='dirt'&&kind!=='earth')return 'stone';
    const sea=this.audio.coast?.(x,z);if(sea!==null&&sea!==undefined&&sea<26)return h(x+6890,z-3840)<420?'gravel':'sand';
    if(h(x+345,z+425)<95)return 'gravel';                                   // the square was laid with gravel (Agora XIV, 19)
    if(this.water<16)return 'grass';
    const out=x<-960||x>820||z<-1050||z>720;return out&&hash(Math.floor(x/28),Math.floor(z/28))>.45?'stubble':'dirt';
  }
  /** One foot. Heavier and brighter with speed; no take twice running. */
  step(x,y,z,{kind=null,speed=1.4,bare=false,db=-34,own=true,right=false}={}){
    const s=this.surface(kind??(this.audio.surfaceAt?.(x,z,y)||'stone'),x,z),run=speed>2.9,k=bare&&['stone','dirt','wood'].includes(s)?`step-${s}-bare`:`step-${s}-${run?'run':'walk'}`,up=clamp((speed-1.3)*1.7,-5,6);
    this.shot(k,x,y,z,{db:db+up+rand(-2,1.2),rate:rand(.94,1.06)*(right?1.012:.99),tone:rand(6500,15000)*(run?1.15:1),group:'steps',side:own?(right?.16:-.16):null,rank:own?0:3});
  }
  /** A single sound at a point, for steps, hooves, landings. */
  shot(id,x,y,z,{db=-30,rate=1,tone=20000,group='steps',side=null,rank=2,delay=0,only=null,free=false}={}){
    const b=this.bank.get(id,rank,only);if(!b||!this.pos)return false;if(!free&&(this.shots??0)>=(rank===0?SHOTS:SHOTS-2))return false;
    const c=this.ctx,t=c.currentTime+delay,n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),p=this.audio._createPanner(),w=c.createGain(),dx=x-this.pos.x,dz=z-this.pos.z,d=h(dx,dz);
    n.buffer=b.buffer;n.playbackRate.value=rate;f.type='lowpass';f.Q.value=.4;f.frequency.value=Math.min(tone,dull(d));const lev=side===null?db+lost(d):db;g.gain.value=level(lev-b.loud);
    p.pan.value=side??clamp((-dx*this.fz+dz*this.fx)/Math.max(1,d)*.8,-.8,.8);w.gain.value=.6+d/14;
    n.connect(f);f.connect(g);g.connect(p);p.connect(this.audio._bus(group));g.connect(w);w.connect(this.audio._send?.(group)??this.roomIn);
    if(!free)this.shots=(this.shots??0)+1;b.playing=(b.playing??0)+1;n.onended=()=>{if(!free)this.shots--;b.playing--;n.disconnect();f.disconnect();g.disconnect();p.disconnect();w.disconnect()};n.start(t);return true;
  }
  _gone(k){const c=this.live.get(k);if(c){this.live.delete(k);(this.fading??=[]).push(c)}}

  update(pos,dir,{inside=false,temple=false,hour=12,coast=null,rain=0,high=0}={}){
    const hall=temple||high>8?null:hallAt(pos.x,pos.z);   // over the roof is not indoors
    if(hall?.shut){inside=true;temple=hall.kind==='temple'}
    const ctx=this.ctx,t=ctx.currentTime,l=h(dir.x,dir.z)||1,fx=this.fx=dir.x/l,fz=this.fz=dir.z/l,began=globalThis.performance?.now?.()??0;
    const dt=this.last?clamp(t-this.last.t,.02,.5):.1;this.speed=this.last?h(pos.x-this.last.x,pos.z-this.last.z)/dt:0;const leap=this.last&&this.speed>60;this.last={x:pos.x,z:pos.z,t};this.pos={x:pos.x,y:pos.y,z:pos.z};this.temple=temple;this.rain=rain;
    if(leap){for(const k of [...this.live.keys()]){this.live.get(k).leave(t,.12);this._gone(k)}this.rays.fill(99);this.rovers={};this.treesAt=null}
    this.now=this.now.filter(n=>n.until>t);
    if(this.fading?.length)this.fading=this.fading.filter(c=>{if(t<c.off)return true;c.drop();return false});
    this._trees(pos.x,pos.z);

    // The space: one look round in each of ten directions, one a tick.
    const ang=this.ray/10*6.2832,cx=Math.cos(ang),cz=Math.sin(ang);this.rays[this.ray]=this._clear(pos.x,pos.y,pos.z,pos.x+cx*30,pos.y+.1,pos.z+cz*30)*30;if(this.rays[this.ray]>=29.9)this.rays[this.ray]=99;this.ray=(this.ray+1)%10;
    const known=hall?.kind??spaces.find(s=>h(s[0]-pos.x,s[1]-pos.z)<s[2])?.[3],kind=known??enclosure(this.rays,{roof:inside&&!temple,temple,high:high>12||pos.y>118});
    if(kind!==this.want){this.want=kind;this.held=0}else if(++this.held===6||leap||!this.shown)this.kind=kind;
    this._hall(t);

    // What carries here.
    this.shore=coast;if(this.circles.size>80)this.circles.clear();const list=[],moving=this._moving(pos,t,dt,hour,rain);this._air(pos,t,{inside,temple,hour,coast,rain,high});
    const near=this._near(pos.x,pos.z),consider=(e,isMoving)=>{
      const p=e.where??e.at,dx=p[0]-pos.x,dz=p[1]-pos.z,d=h(dx,dz);if(d>e.reach||!isMoving&&(!e.when(hour)||rain>.55&&e.people&&!e.muffle&&!inside))return;
      const c=this.live.get(e.id),wall=Math.max(e.muffle??0,c?.wall??(inside&&!e.fire?.6:0)),busy=e.busy&&this.crowd!==undefined?clamp((this.crowd-26)*.12,-5,2):0;
      let loud=e.db+lost(d,e.near??0)-wall*9+busy;loud+=20*Math.log10(clamp((1-d/e.reach)*3,.02,1));
      if(loud>-66)list.push({e,c,d,dx,dz,loud:loud+(c?2.5:0),wall,real:loud});
    };
    for(const e of near)consider(e,false);for(const e of moving)consider(e,true);
    list.sort((a,b)=>b.loud-a.loud);
    // Of many fires the ear picks out the nearest.
    {let n=0;for(let i=0;i<list.length;i++)if(list[i].e.fire&&++n>FIRES)list.splice(i--,1)}
    const kept=new Set(),room=this.limit-SHOTS-2*Object.values(this.beds).filter(b=>b.gain).length,many=Math.min(list.length,room);
    // One who fades out keeps a newcomer waiting. He takes no room from those who are heard: else each one that goes pushes out the next.
    let look=null;
    for(let i=0;i<many;i++){
      const {e,d,dx,dz,real}=list[i];let c=list[i].c;if(!c&&this.live.size+(this.fading?.length??0)>=room)continue;kept.add(e.id);
      if(!c){const p=e.where??e.at;c=new Channel(this,e,e.y??this.ground(p[0],p[1])+p[2],t);c.rank=clamp(4+d/40-(e.db+27)/6,1,9);c.seen=-1;this.live.set(e.id,c)}
      if(e.y!==undefined)c.y=e.y;const ahead=dx*fx+dz*fz,right=-dx*fz+dz*fx;
      c.place(ahead,right,c.y-pos.y,t);const wall=Math.max(e.muffle??0,c.wall);
      ease(c.gain.gain,level(real),t,c.source||!e.slow?.12:e.slow);ease(c.low.frequency,Math.max(320,dull(d)*(1-wall*.88)*(inside&&!temple&&!e.muffle&&!e.fire?.6:1)),t,.15);ease(c.send.gain,(.55+d/16)*(1+wall*.4),t,.2);
      if(e.rate&&c.source?.playbackRate)ease(c.source.playbackRate,e.rate,t,.3);
      if(d<70&&(!look||c.seen<look.c.seen))look={c,e,dx,dz};
      if(t+.02>=c.next){
        const wait=ways[e.way??'once'](c,e,t+.04);c.next=t+wait;
        if(wait>.31||e.way==='team'){this.now=this.now.filter(o=>o.text!==e.text);this.now.push({text:e.text+', '+direction(ahead,right),until:t+Math.min(wait,7),d:d-real})}
      }
      if(e.way==='loop'&&c.source){const o=this.now.find(o=>o.text.startsWith(e.text));if(o)o.until=t+1.5;else this.now.push({text:e.text+', '+direction(ahead,right),until:t+1.5,d:d-real})}
    }
    // Is there a wall between? One channel is looked at each tick.
    if(look){const {c,dx,dz}=look;c.seen=t;const u=this._clear(pos.x,pos.y,pos.z,pos.x+dx,c.y,pos.z+dz);const far=h(dx,dz);
      // A fire may burn in the same room, and its own altar or oven is no wall before it.
      c.wall+=((c.e.fire?u<.88&&(1-u)*far>2.5?1:0:inside?.6:u<.88?1:0)-c.wall)*(c.wall||u<.88?.6:1)}
    for(const [k,c] of this.live)if(!kept.has(k)){c.leave(t);this._gone(k)}

    const ms=(globalThis.performance?.now?.()??0)-began;this.cost.push(ms);if(this.cost.length>600)this.cost.shift();
  }
  _air(pos,t,{inside,temple,hour,coast,rain,high}){
    const g=gust(t+pos.x*.004),b=breeze(hour)*(1+rain*.5),blow=clamp(b*(.45+.95*g),0,1.3),in_=inside?1:0,shut=this.kind==='lane'||this.kind==='court'?4:0,tone=inside?750:20000,a=this.audio,near=q=>this.trees.reduce((s,o)=>s+(o.kind===q?1/(1+(h(o.x-pos.x,o.z-pos.z)/7)**2):0),0);
    const lift=clamp((pos.y-85)/85,0,1),fade=clamp(1-(high-90)/380,.25,1);
    // In a calm there is no wind to hear; a gust comes, passes and leaves quiet behind it.
    this._bed('wind','ambience',{wide:.6}).set(-60+21*blow+lift*5-shut*.9-in_*16+20*Math.log10(fade),t,.5,inside?700:1100+3200*blow);
    if(!this.leaf||t>this.leafT){this.leafT=t+1;this.leaf={olive:near('olive')+near('cypress')*.4,plane:near('plane'),pine:near('pine')}}
    for(const [k,id,base] of [['olive','olive-leaves',-47],['plane','plane-leaves',-46],['pine','pine-needles',-43]]){const n=this.leaf[k];this._bed(id,'ambience',{wide:.7}).set(n<.06?-99:base+17*blow+10*Math.log10(Math.min(3,n))-in_*13,t,.45,tone)}
    this._bed('reeds','ambience').set(this.water<22?-45+15*blow-this.water*.5-in_*13:-99,t,.45,tone);
    const wild=this.kind==='open'||this.kind==='hill';this._bed('dry-grass','ambience').set(wild&&!inside&&high<20?-52+17*blow:-99,t,.7,tone);
    if(a.animals){
      const warm=clamp((hour-6.6)/3,0,1)*clamp((19.4-hour)/.7,0,1)*(1-clamp(rain*4,0,1)),green=this.leaf.olive+this.leaf.pine*1.5+this.leaf.plane;
      this._bed('cicadas','ambience',{wide:.85,cross:2.6}).set(warm<.03||high>140?-99:-52+20*Math.log10(warm)+Math.min(8,3.2*Math.log2(1+green*2))+(wild?2:0)-shut*.6-in_*14+5*sway(t,1,47),t,1.2,inside?2200:7600);
      const night=clamp((hour<12?5.6-hour:hour-19.6)/.8,0,1)*(1-clamp(rain*4,0,1));this._bed('crickets','ambience',{wide:.85,cross:2.6}).set(night<.03||high>140?-99:-48+20*Math.log10(night)+(wild?4:0)-shut-in_*14+4.5*sway(t,2,38),t,1.4,inside?2200:7000);
    }
    const shore=coast===null||coast===undefined?-99:-26+20*Math.log10(clamp(1-coast/330,.001,1))-coast*.045-in_*12-high*.03,harbour=h(pos.x+6890,pos.z-3840)<430||h(pos.x+5850,pos.z-3780)<260||h(pos.x+7760,pos.z-3060)<620;
    this._bed('surf','ambience',{wide:.8,cross:3}).set(shore-(harbour?17:9),t,.9,Math.max(500,3600-(coast??0)*12)*(inside?.3:1));this._bed('sea-hulls','ambience').set(harbour&&coast<70?-34-coast*.16-in_*12:-99,t,.7,tone);
    // The waves come one by one. In a harbour they are small and slow.
    if(shore>-58&&t>this.waves){
      const small=harbour?1:0,ok=this.shot('wave',pos.x,pos.y,pos.z,{db:shore+(small?-7:-1)+rand(-5,2),rate:rand(.86,1.08)*(small?1.12:1),tone:Math.max(700,(small?5200:11000)-coast*34)*(inside?.25:1),group:'ambience',side:rand(-.62,.62),rank:3,free:true});
      this.waves=ok?t+rand(2.6,small?8.5:6.2)*(Math.random()<.16?1.7:1):t+.3;
    }
    const wet=rain>.02?20*Math.log10(rain):-99;this._bed('rain-earth','ambience',{wide:.85}).set(wet<-40?-99:-29+wet-in_*22,t,.5,inside?500:14000);
    const roofs=inside||['lane','court','stoa'].includes(this.kind);this._bed('rain-tiles','ambience',{wide:.7}).set(wet<-40||!roofs?-99:(inside?-32:-32)+wet,t,.6,temple?2600:inside?1700:15000);
    this._bed('gutter','ambience',{wide:.4}).set(wet<-12||this.kind!=='lane'&&this.kind!=='court'?-99:-35+wet,t,.8,tone);this._bed('rain-awning','ambience',{wide:.4}).set(wet<-30||h(pos.x+345,pos.z+430)>90?-99:-34+wet,t,.8,tone);
    if(rain>.45){this.bolt??=t+rand(8,30);if(t>this.bolt){const u=Math.random()*6.283;if(this.shot('thunder',pos.x+Math.cos(u)*3,pos.y,pos.z+Math.sin(u)*3,{db:rand(-29,-22)-in_*5,tone:inside?260:900,group:'ambience',rate:rand(.85,1.1)}))this.bolt=t+rand(24,80);this.now.push({text:'Thunder far off',until:t+6,d:0})}}else this.bolt=null;
    // The hill on the day of the Assembly. Story code may also call hold().
    const hill=this.act===5&&h(pos.x+790,pos.z-60)<260;if(a.people)this._bed('assembly','voices',{wide:.8,rank:2}).set(this.forced.assembly??(hill?-27:-99),t,1);
    for(const id of Object.keys(this.forced))if(id!=='assembly')this._bed('held/'+id,'ambience');
    for(const id of Object.keys(this.beds))if(id.startsWith('held/')){const o=this.beds[id];o.id=id.slice(5);o.set(this.forced[o.id]??-99,t,1)}
  }
  describe(){return [...new Map(this.now.sort((a,b)=>a.d-b.d).map(n=>[n.text,n])).values()].slice(0,3).map(n=>n.text)}
  /** For tests and the listening page. */
  count(){return this.live.size+(this.fading?.length??0)+Object.values(this.beds).filter(b=>b.gain).length*2+(this.shots??0)}
  close(){for(const [n,f] of this.offs)off(n,f);for(const c of this.live.values())c.drop();for(const b of Object.values(this.beds))b.stop();for(const o of this.halls.values())o.v.disconnect();this.live.clear()}
}

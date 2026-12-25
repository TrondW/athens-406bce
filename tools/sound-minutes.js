// Typical minutes of the game as a player hears them, rendered offline by the
// real engine: tools/sound-minutes.mjs writes them as sound files.
// The city itself is not loaded. Its places, stalls, wells and doors are the
// real ones (src/sound/places.js); walls, trees and people round the listener
// are simple stand-ins, the same for every version that is compared.
import {emit} from '/src/game/bus.js';
const rate=48000,TICK=768/rate;                                   // 62.5 pictures a second
const load=async()=>({
  engine:(await import('/src/core/athens_audio.js')).AthensAudioEngine,take:(await import('/src/sound/render.js')).take,room:(await import('/src/sound/rooms.js')).room,
  story:await import('/src/game/story-sounds.js'),cues:await import('/src/life/hud/cues.js'),works:await import('/src/life/trades/works/sound.js'),
  sets:await import('/src/life/sets/sound.js'),crowd:await import('/src/life/sets/crowd.js'),market:await import('/src/life/market/parts.js'),gates:await import('/src/life/gates/index.js'),
  bus:await import('/src/game/bus.js'),emitters:(await import('/src/sound/places.js')).emitters,
});
let kit;const store=new Map();
const mull=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// ---- the stand-in world ----
const cross=(ax,az,bx,bz,w)=>{const [cx,cz,dx,dz]=w,rx=bx-ax,rz=bz-az,sx=dx-cx,sz=dz-cz,d=rx*sz-rz*sx;if(Math.abs(d)<1e-9)return 1;const u=((cx-ax)*sz-(cz-az)*sx)/d,v=((cx-ax)*rz-(cz-az)*rx)/d;return u>=0&&u<=1&&v>=0&&v<=1?u:1};
function world({walls=[],trees=[],people=[],carts=[],rooms=[]},y){
  return {people,carts,collision:{raycastCameraArm:(ax,ay,az,bx,by,bz)=>walls.reduce((m,w)=>by>y+(w[4]??1e9)?m:Math.min(m,cross(ax,az,bx,bz,w)),1),
      _collect:(x0,x1,z0,z1)=>trees.filter(t=>t[0]>=x0&&t[0]<=x1&&t[1]>=z0&&t[1]<=z1).map(t=>({tag:'tree',cx:t[0],cz:t[1],minY:y+(t[2]??0)}))},
    folk:()=>({life:{people}}),traffic:{getDynamicColliders:()=>carts},rooms:()=>rooms,monuments:{traverse(){}},fires:null};
}
const box=(x0,z0,x1,z1,h)=>[[x0,z0,x1,z0,h],[x1,z0,x1,z1,h],[x1,z1,x0,z1,h],[x0,z1,x0,z0,h]];
const lane=(x,z0,z1,w=3.2,h=6)=>[[x-w/2,z0,x-w/2,z1,h],[x+w/2,z0,x+w/2,z1,h]];
function crowd(r,cx,cz,n,spread,{talk=.4,walk=.35,y=0}={}){
  return Array.from({length:n},(_,i)=>{const a=r()*6.283,d=2.5+spread*Math.sqrt(r()),u=r();
    return {id:'p'+i,x:cx+Math.cos(a)*d,z:cz+Math.sin(a)*d,y,yaw:r()*6.28,shown:true,walker:u<walk,speed:u<walk?1+r()*.5:0,act:u<walk?'walk':u<walk+talk?'talk':'stand',look:{sex:r()<.78?'men':'women',age:r()<.1?'child':'adult',shod:r()<.6}}});
}
const stroll=(people,dt)=>{for(const p of people)if(p.walker&&p.speed){p.x+=Math.sin(p.yaw)*p.speed*dt;p.z+=Math.cos(p.yaw)*p.speed*dt;if(Math.random()<dt*.15)p.yaw+=(Math.random()-.5)*2}};
/** Somebody on his feet: sends one event for each foot that comes down, as hero.js does. */
const strides={1.5:.72,2.4:1.02,4.6:1.62,6.5:2.05};
class Feet{
  constructor(a){this.a=a;this.gone=.3;this.n=0;this.falls=[]}
  go(pos,dir,speed,surface,dt,t){
    pos.x+=dir.x*speed*dt;pos.z+=dir.z*speed*dt;if(speed<.12)return;const long=strides[speed]??(.45+speed*.25);this.gone+=speed*dt;
    if(this.gone>=long){this.gone-=long;this.n++;this.falls.push(t);emit('step',{surface,foot:this.n%2?'left':'right',speed});this.a.playFootstep(surface,speed>3.4,false)}
  }
}
// ---- the minutes ----
const G=(x,z)=>x<-6000?1.2:x>-260&&x<140&&Math.abs(z)<110?152:60;     // sea level, the rock, the town
const north={x:0,y:0,z:-1};
export const minutes={
  'landing-at-zea':{text:'Landing at Zea, first light',seconds:60,hour:5.9,at:[-6660,3874],coast:p=>Math.max(1,(p.x+6664)*.8+4),
    make:r=>({people:crowd(r,-6648,3866,9,8,{talk:.5,walk:.2})}),begin(s){s.first=kit.story.firstLight(s.a)},
    tick(s,t,dt){s.first?.update(dt,Math.max(0,Math.min(1,1-(s.pos.x+6664)/34)));if(t>18&&t<40)s.feet.go(s.pos,{x:1,z:-.3},1.5,'sand',dt,t)}},
  'grounds-walking':{text:'Walking: sand, gravel, paving, planks, earth, grass, shallow water; ten seconds each',seconds:70,hour:10,at:[-700,-900],make:()=>({}),
    tick(s,t,dt){s.feet.go(s.pos,{x:0,z:-1},2.4,['sand','gravel','stone','wood','dirt','grass','water'][Math.min(6,t/10|0)],dt,t)}},
  'grounds-running':{text:'Running: paving, gravel, earth, sprint on paving, slowing down; a jump at the end',seconds:44,hour:10,at:[-700,-900],make:()=>({}),
    tick(s,t,dt){const v=t<30?4.6:t<38?6.5:t<40?1.5:0;s.feet.go(s.pos,{x:0,z:-1},v,t<10?'stone':t<20?'gravel':t<30?'dirt':'stone',dt,t);if(t>41&&!s.j){s.j=1;emit('jump',{})}if(t>41.6&&!s.l){s.l=1;emit('land',{height:.5,surface:'stone'})}}},
  'agora-noon':{text:'The Agora at noon, standing, then walking through',seconds:60,hour:12,at:[-338,-440],make:r=>({people:crowd(r,-338,-440,46,24),trees:[[-352,-431],[-329,-455],[-361,-449]]}),
    tick(s,t,dt){stroll(s.world.people,dt);if(t>25)s.feet.go(s.pos,{x:.8,z:.6},t<50?2.4:0,'dirt',dt,t)}},
  'quiet-lane':{text:'A quiet lane in the afternoon',seconds:60,hour:16.6,at:[-250,120],make:r=>({walls:lane(-250,60,190),trees:[[-256,112],[-244,128],[-257,140]],people:[]}),
    tick(s,t,dt){s.feet.go(s.pos,{x:0,z:-1},t>8&&t<40?1.5:0,'stone',dt,t)}},
  'night':{text:'Night in the town, late summer',seconds:60,hour:22.6,at:[-420,-60],make:()=>({walls:lane(-420,-110,10,5),trees:[[-431,-70],[-412,-50],[-428,-48],[-409,-81]]}),
    tick(s,t,dt){s.feet.go(s.pos,{x:0,z:-1},t>20&&t<36?1.5:0,'stone',dt,t)}},
  'inside-a-house':{text:'Inside a house by the hearth, someone at the loom; a door',seconds:45,hour:17.5,at:[-300,60],inside:true,make:r=>({walls:box(-303,57,-297,63.5),rooms:[{spec:{name:'home'},fire:{x:-301,y:.5,z:58.4}}],people:[{id:'w',x:-298.6,z:60,y:0,shown:true,act:'talk',look:{sex:'women',age:'adult'},speed:0}]}),
    tick(s,t,dt){if(t>4&&!s.d){s.d=1;s.a.playDoorSound(true)}if(t>9&&t<14)s.feet.go(s.pos,{x:Math.sin(t*2),z:Math.cos(t*2)},1.5,'interior',dt,t);if(t>36&&!s.e){s.e=1;s.a.playDoorSound(false)}}},
  'the-gate':{text:'Out through the gate, a cart passing; the horn, and the gate shuts',seconds:50,hour:18.2,at:[-689,-735],make:r=>({walls:lane(-689,-760,-745,7,9),people:crowd(r,-689,-752,12,12,{talk:.4,walk:.4}),carts:[{cx:-686,cz:-790,minY:60}]}),
    tick(s,t,dt){stroll(s.world.people,dt);s.feet.go(s.pos,{x:0,z:-1},t<26?1.5:0,'stone',dt,t);const c=s.world.carts[0];c.cz+=1.2*dt;for(const [at,f] of [[27,'call'],[33,'groan'],[38.5,'thud']])if(t>at&&!s[f]){s[f]=1;gate(s.a,f)}}},
  'a-talk':{text:'Talking with somebody in the square; the talk begins at 10 s and ends at 40 s',seconds:50,hour:11,at:[-338,-440],make:r=>({people:crowd(r,-338,-440,46,24)}),
    tick(s,t,dt){stroll(s.world.people,dt);if(t>10&&!s.on){s.on=1;emit('talk',{on:true,who:'x'})}for(const k of [13,17,22,28,34])if(t>k&&!s['k'+k]){s['k'+k]=1;menu(s.a,k===28?'choose':'next');kit.cues.cue(s.a,'touch')}if(t>40&&!s.off){s.off=1;emit('talk',{on:false,who:'x'})}}},
  'market-haggling':{text:'Haggling at a stall: words, coins, a coin tried on stone, goods put down',seconds:45,hour:10.5,at:[-331,-438],make:r=>({people:crowd(r,-331,-438,34,18)}),
    tick(s,t,dt){stroll(s.world.people,dt);const at=(k,f)=>{if(t>k&&!s['h'+k]){s['h'+k]=1;f()}},c=(n,o)=>kit.cues.cue(s.a,n,o);at(3,()=>c('papyrus'));at(6,()=>menu(s.a,'next'));at(9,()=>menu(s.a,'choose'));at(12,()=>kit.market.ring({host:{audio:s.a}},'long'));at(16,()=>kit.market.ring({host:{audio:s.a}},'dull'));at(20,()=>kit.cues.count(s.a,{drachma:3,obol:4}));at(25,()=>c('clay'));at(28,()=>c('cloth'));at(31,()=>c('wood'));at(34,()=>c('metal'));at(38,()=>kit.cues.count(s.a,{owl:1,half:2}))}},
  'a-workshop':{text:'Work with the hands: bronze, chisel, wheel, loom, loaves, press',seconds:62,hour:9.5,at:[-600,150],make:()=>({walls:box(-606,146,-595,155)}),
    tick(s,t,dt){const w=(n,k)=>kit.works.play(s.a,n,k),every=(from,to,gap,f)=>{if(t>=from&&t<to){const i=Math.floor((t-from)/gap);if(s['e'+from]!==i){s['e'+from]=i;f(i)}}};
      every(1,10,.62,i=>w('bronze',i/14));every(11,18,.34,i=>w(i%5===4?'chip':'tick',i%3/3));if(t>19&&!s.g){s.g=kit.works.going(s.a,{low:420,q:.8})}if(s.g&&t>19&&t<30)s.g.set(.05+.03*Math.sin(t),380+120*Math.sin(t*.7));if(t>30&&!s.h){s.h=1;s.g.stop()}
      every(31,40,1.05,i=>w('shed',i%4));every(41,46,.9,i=>w(['peel','loaf'][i%2]));every(47,54,1.4,i=>w(['creak','spill','drip','sack','pebble'][i%5]));every(55,58,1.5,i=>w(['crack','hiss'][i]));if(t>59&&!s.z){s.z=1;w('good')}}},
  'riding':{text:'On horseback: walk, trot, canter, gallop, stop',seconds:52,hour:9,at:[-900,-1200],make:()=>({trees:[[-908,-1215],[-890,-1240]]}),
    tick(s,t,dt){if(t>1&&!s.m){s.m=1;emit('mount',{})}const g=t<4?null:t<14?['walk',1.7,[0,.25,.5,.75],1.05]:t<24?['trot',3.6,[0,.02,.5,.52],.74]:t<34?['canter',6.4,[0,.27,.30,.55],.62]:t<44?['gallop',11,[0,.1,.42,.52],.46]:null;
      if(g){const [gait,v,beats,T]=g;s.pos.z-=v*dt;s.ph=(s.ph??0)+dt/T;const u=s.ph%1,was=s.u??0;for(const b of beats)if(was<=u?was<b&&u>=b:was<b||u>=b)emit('hoof',{surface:t<14?'stone':'dirt',gait,speed:v,fore:true});s.u=u}if(t>47&&!s.x){s.x=1;emit('dismount',{})}}},
  'rain-and-wind':{text:'Rain comes on over the town, with wind',seconds:60,hour:15,at:[-250,120],rain:t=>Math.max(0,Math.min(.9,(t-6)/22)),make:()=>({walls:lane(-250,60,190),trees:[[-256,112],[-244,128]]}),tick(s,t,dt){s.feet.go(s.pos,{x:0,z:-1},t>30&&t<44?2.4:0,'stone',dt,t)}},
  'open-hill-wind':{text:'On the open hill in the sea breeze',seconds:50,hour:15,at:[-790,90],make:()=>({trees:[[-797,82],[-780,98]]}),tick(s,t,dt){}},
  'temple':{text:'Inside the temple of Hephaistos: steps on marble',seconds:36,hour:11,at:[-464,-457],temple:true,inside:true,make:()=>({walls:box(-469,-464,-459,-449)}),
    tick(s,t,dt){s.feet.go(s.pos,{x:Math.sin(t*.9),z:Math.cos(t*.9)},t>4&&t<26?1.5:0,'interior',dt,t)}},
  'map-and-journal':{text:'Opening the map, moving about in it, closing it; the notebook; small touches',seconds:30,hour:16.6,at:[-250,120],make:()=>({walls:lane(-250,60,190)}),
    tick(s,t){const at=(k,f)=>{if(t>k&&!s['h'+k]){s['h'+k]=1;f()}},c=(n,o)=>kit.cues.cue(s.a,n,o);at(2,()=>c('papyrus'));at(5,()=>c('touch'));at(6,()=>c('touch'));at(8,()=>c('pen'));at(11,()=>c('cloth'));at(14,()=>c('papyrus'));at(16,()=>menu(s.a,'next'));at(17,()=>menu(s.a,'next'));at(18,()=>menu(s.a,'choose'));at(20,()=>menu(s.a,'note'));at(22,()=>menu(s.a,'act'));at(25,()=>c('pebble'));at(27,()=>c('bell'))}},
  'title-and-first-act':{text:'The title: the dark beach, the first act and its music',seconds:40,hour:5.5,at:[-6660,3874],coast:()=>5,make:()=>({}),tick(s,t){if(!s.q){s.q=1;s.end=kit.story.sea(s.a);emit('act',{n:1})}if(t>30&&!s.r){s.r=1;s.end()}}},
  'scenes':{text:'Story scenes: jurors murmur and laugh, a pebble in the jar, singing behind walls, a knock, three hinges, an oar, a stamp and a clap',seconds:70,hour:21.5,at:[-420,-60],make:()=>({walls:lane(-420,-110,10,5)}),
    tick(s,t){const at=(k,f)=>{if(t>k&&!s['h'+k]){s['h'+k]=1;f()}},p=n=>kit.story.play(s.a,n);at(1,()=>{s.c=kit.story.crowd(s.a);s.c.level(.2)});at(10,()=>{s.c.level(.42);kit.crowd.laughter(s.a)});at(13,()=>s.c.level(.2));at(18,()=>s.c.stop());for(let i=0;i<5;i++)at(20+i*.7,()=>kit.crowd.pebble(s.a,i%2>0));
      at(25,()=>{s.s=kit.story.singing(s.a)});at(43,()=>s.s());at(47,()=>p('knock'));at(50,()=>p('hinge0'));at(52,()=>p('hinge1'));at(55,()=>p('hinge2'));at(57,()=>p('oar'));at(59.5,()=>p('hand'));at(61,()=>p('squelch'));at(62,()=>p('snap'));for(let i=0;i<4;i++)at(64+i*.6,()=>kit.sets.sound(s.a,i%2?'clap':'stamp'));at(67,()=>kit.sets.sound(s.a,'pipe',{hz:294,long:.4}));at(67.5,()=>kit.sets.sound(s.a,'pipe',{hz:330,long:.6}))}},
  'music':{text:'The music of the game, piece after piece',seconds:160,hour:3,at:[-2000,-3000],make:()=>({}),only:true,
    tick(s,t){const m=s.a.music;['theme-lykos','theme-lykos-pipe','theme-sea','theme-sea-lyre','promise','card','wander','night','house','sorrow'].forEach((id,i)=>{if(t>.5+i*15.4&&!s['m'+i]){s['m'+i]=1;m.cue(id,.1)}})}},
  'two-minutes-square':{text:'Standing still in the square for two minutes and a half',seconds:150,hour:11,at:[-338,-440],make:r=>({people:[],trees:[[-352,-431],[-329,-455]]}),tick(){}},
  'two-minutes-field':{text:'Standing still outside the town in the afternoon for two minutes and a half',seconds:150,hour:15,at:[-1500,-1700],make:()=>({trees:[[-1506,-1707],[-1490,-1712],[-1512,-1690]]}),tick(){}},
  'two-minutes-shore':{text:'Standing still by the sea for two minutes and a half',seconds:150,hour:10,at:[-6100,4400],coast:()=>6,make:()=>({}),tick(){}},
};
// A step in the story's menus: a lyre string in the older version, wax and silver now.
function menu(a,kind){if(kit.cues.names.includes(kind))kit.cues.cue(a,kind);else a.pluck({next:0,choose:2,note:4,act:1}[kind])}
// The gate's sounds are private to its file in the older version: they are reached through its class.
function gate(a,what){const g=kit.gates;if(g[what])return g[what](a,1);
  const live=x=>x,c=a.ctx,tone=({at=0,long,hz,to=hz,loud,cut=900,type='sawtooth',rise=.07})=>{const t=c.currentTime+at,o=c.createOscillator(),f=c.createBiquadFilter(),v=c.createGain();o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.linearRampToValueAtTime(to,t+long);f.type='lowpass';f.frequency.value=cut;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(loud,t+rise);v.gain.setValueAtTime(loud,t+long*.6);v.gain.exponentialRampToValueAtTime(.0001,t+long);o.connect(f).connect(v).connect(a._masterGain);o.start(t);o.stop(t+long+.03)};
  if(what==='call')for(const [at,long,hz] of [[0,.9,174],[1.0,2.1,233]])for(const [m,v] of [[1,.055],[1.005,.04],[2,.012]])tone({at,long,hz:hz*m,loud:v,cut:1400});
  if(what==='groan'){for(let i=0;i<4;i++)tone({at:.2+i*1.15+.2*Math.random(),long:.8,hz:62+9*i%23,to:71+7*i%19,loud:.03,cut:420,rise:.2});kit.cues.cue(a,'wood')}
  if(what==='thud'){tone({long:.32,hz:88,to:46,loud:.17,cut:260,type:'triangle',rise:.006});kit.cues.cue(a,'wood')}}

export async function render(id,{seed=7,extra=null}={}){
  kit??=await load();const m=(extra??minutes)[id],r=mull(seed),random=Math.random,later=setTimeout,clear=clearTimeout;let clock=0,timers=[],tn=1;
  const ctx=new OfflineAudioContext(2,Math.round(m.seconds*rate),rate),a=new kit.engine();Math.random=mull(seed*77+3);
  globalThis.setTimeout=(f,ms=0)=>{timers.push({n:++tn,f,at:clock+ms/1000});return tn};globalThis.clearTimeout=n=>{timers=timers.filter(t=>t.n!==n)};
  try{
    a.sync=(vid,i,hall,sr)=>{const k=hall?'room/'+hall:vid+'/'+i;if(!store.has(k))store.set(k,hall?kit.room(hall,sr):kit.take(vid,i));const x=store.get(k);return {...x,chans:x.chans.map(c=>c.slice())}};a.offline=true;
    const y=G(...m.at),w=world(m.make(r),y),pos={x:m.at[0],z:m.at[1]};for(const p of w.people)p.y+=y;pos.y=y+1.65;
    a.ground=G;a.coast=()=>m.coast?m.coast(pos):null;a.surfaceAt=()=>'stone';a.world=w;
    Object.defineProperty(ctx,'state',{get:()=>'running'});a._initGraph(ctx.destination);
    const s={a,pos,world:w,t:0};s.feet=new Feet(a);m.begin?.(s);const cost=[];let most=0,rooms=new Set(),last=-1;const N=Math.floor(m.seconds/TICK)-1;
    const go=t=>{clock=t;for(const q of timers.filter(q=>q.at<=t)){timers.splice(timers.indexOf(q),1);q.f()}
      const b=performance.now();m.tick(s,t,TICK,kit);if(!m.only&&t-last>=.0999){last=t;a.update(pos,north,{insideInterior:!!m.inside,insideTemple:!!m.temple,solarHour:m.hour,rainIntensity:m.rain?.(t)??0,altitudeAboveGround:1.7})}else if(m.only)a.music.update(t);else a.frame?.(t);
      cost.push(performance.now()-b);if(a._scape){most=Math.max(most,a._scape.count());rooms.add(a._scape.kind)}};
    a.update(pos,north,{insideInterior:!!m.inside,insideTemple:!!m.temple,solarHour:m.hour,altitudeAboveGround:1.7});
    for(let i=1;i<N;i++){const at=i*768/rate;ctx.suspend(at).then(()=>{go(at);return ctx.resume()})}
    const b=await ctx.startRendering();a._scape?.close();a.music?.close?.();a.close?.();
    const L=b.getChannelData(0),R=b.getChannelData(1),pcm=new Float32Array(L.length*2);for(let i=0;i<L.length;i++){pcm[i*2]=L[i];pcm[i*2+1]=R[i]}
    const u8=new Uint8Array(pcm.buffer);let o='';for(let i=0;i<u8.length;i+=0x8000)o+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));
    cost.sort((p,q)=>p-q);const mean=cost.reduce((p,q)=>p+q,0)/cost.length;
    return {pcm:btoa(o),rate,most,rooms:[...rooms],falls:s.feet.falls,heard:a.describe?.(),bytes:a.bank.bytes,errors:a.bank.stats.errors,cost:{mean,p99:cost[cost.length*.99|0],max:cost.at(-1)}};
  }finally{Math.random=random;globalThis.setTimeout=later;globalThis.clearTimeout=clear}
}
export const list=()=>Object.entries(minutes).map(([id,m])=>({id,text:m.text,seconds:m.seconds}));

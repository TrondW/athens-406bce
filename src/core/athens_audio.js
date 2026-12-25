// The sound of the city: his own body, small sounds of the hand, and the way
// out to the speakers. What is heard from where is decided in soundscape.js;
// groups, ducking and the limiter are in src/sound/desk.js; how each sound is
// made is in the rest of src/sound. docs/SOUND.md says how to use it. Nothing is downloaded. Nothing plays before the visitor has
// touched a key or the screen, and no sound is worked out before the first
// picture has been drawn. tools/sounds.html plays every voice by name.
import {Soundscape,lost,dull} from './soundscape.js';
import {Bank} from '../sound/bank.js';
import {Desk,ceiling} from '../sound/desk.js';
import {Bed} from '../sound/weave.js';
import {voices} from '../sound/voices.js';
import {Music} from '../game/music.js';
import {on} from '../game/bus.js';

// At the usual volume (.8) everything is lifted 5 dB over the levels in
// src/sound/places.js: true distances leave a city rather quiet for speakers.
const MASTER=2.22;
// The rooms have their echoes from here too; see soundscape.js.
const GAITS={halt:-36,walk:-32,trot:-29,canter:-27,gallop:-25};

function noiseBuffer(ctx,seconds,pink){
  const n=Math.floor(ctx.sampleRate*seconds),b=ctx.createBuffer(1,n,ctx.sampleRate),x=b.getChannelData(0);let p=0,q=0,r=0;
  for(let i=0;i<n;i++){const w=Math.random()*2-1;if(pink){p=.99765*p+w*.099046;q=.963*q+w*.2965164;r=.57*r+w*1.0526913;x[i]=(p+q+r+w*.1848)*.12}else x[i]=w}
  const m=Math.min(2048,n>>3);for(let i=0;i<m;i++){const t=i/m;x[n-m+i]=x[n-m+i]*(1-t)+x[i]*t}
  return b;
}

export class AthensAudioEngine{
  constructor({people=true,animals=true}={}){
    this.people=people;this.animals=animals;this.ctx=null;
    this.supported=typeof window!=='undefined'&&Boolean(window.AudioContext||window.webkitAudioContext);
    this.initialized=false;this.muted=false;this.masterVolume=MASTER*.8;this._onMuteChange=null;this._lastUpdateMs=0;
    this._masterGain=null;this._pinkBuf=null;this._whiteBuf=null;this._scape=null;this.bank=null;this.music=null;
    // Set by the city: ground height, distance to the sea, what is underfoot,
    // and {collision, monuments, traffic, folk()} for walls, trees, carts and people.
    this.ground=null;this.coast=null;this.surfaceAt=null;this.world=null;
    this.mix={ambience:1,voices:1,steps:1,music:1};this.desk=null;this._told=-9;this._long=new Set();this._small=0;this.breathless=0;
    this._listen();this._bindUnlockGestures();
  }
  /** Where a sound goes in: its group on the desk. _send is the same group's way to the room. */
  _bus(name){return this.desk.bus(name)}
  _send(name){return this.desk.send(name)}
  setMix({master=1,...mix}){
    this.masterVolume=MASTER*master;Object.assign(this.mix,mix);if(!this.initialized||!this.ctx)return;
    if(!this.muted)this._masterGain.gain.setTargetAtTime(this.masterVolume,this.ctx.currentTime,.045);this.desk?.set();
  }
  /** What can be heard from a particular place just now, in words. */
  describe(){return this.muted?'':(this._scape?.describe()??[]).join('   ·   ')}
  onMuteChange(cb){this._onMuteChange=cb}
  get isMuted(){return this.muted}
  get ready(){return this.initialized&&!!this.ctx&&!this.muted&&(this.offline||this.ctx.state==='running')}

  _bindUnlockGestures(){
    if(!this.supported||!window.addEventListener)return;
    const names=['pointerdown','keydown','touchstart'],unlock=()=>{
      if(!this.initialized)this._initGraph();
      this._wake();
      if(this.ctx?.state==='running'||!this.supported)for(const n of names)window.removeEventListener(n,unlock,true);
    };
    for(const n of names)window.addEventListener(n,unlock,{capture:true,passive:true});
    // A page nobody sees makes no sound.
    globalThis.document?.addEventListener?.('visibilitychange',()=>{if(!this.initialized||this.offline||this.held)return;if(document.hidden)this.ctx.suspend?.().catch(()=>{});else this._wake()});
  }
  /** Opening the sound device can hold the page up. Done while the city loads,
   *  it is silent until the first key or click wakes it. */
  prepare(){if(!this.initialized)this._initGraph();if(this.initialized&&!this.offline)setTimeout(()=>this._interface(),2500)}
  /** Run again, unless the sound is off or nobody sees the page. */
  _wake(){if(this.ctx?.state==='suspended'&&!this.muted&&!(globalThis.document?.hidden&&!this.held&&!this.offline))this.ctx.resume?.().catch(()=>{})}
  _createPanner(){
    if(typeof this.ctx.createStereoPanner==='function')return this.ctx.createStereoPanner();
    const g=this.ctx.createGain();g.pan={value:0,setTargetAtTime(){}};return g;
  }
  // A review can render the same graph into an isolated stream.
  // Only normal play connects to the speakers.
  _initGraph(output=null){
    if(this.initialized||!this.supported)return;
    try{
      const Ctx=window.AudioContext||window.webkitAudioContext,ctx=this.ctx=output?.context??new Ctx();this.held=!!output;
      this._masterGain=ctx.createGain();this._masterGain.gain.value=this.muted?0:this.masterVolume;
      ceiling(ctx,this._masterGain,output??ctx.destination);this.desk=new Desk(ctx,this._masterGain,this.mix);
      // A telephone gets plain left and right and fewer channels.
      this.simple??=!output&&!!globalThis.matchMedia?.('(pointer:coarse)')?.matches;
      // Noise for the wind of a gallop, and for scenes that shape their own.
      this._pinkBuf=noiseBuffer(ctx,4,true);this._whiteBuf=noiseBuffer(ctx,2,false);
      this.bank=new Bank(ctx,{sync:this.sync??null,...(this.simple?{budget:18e6}:{})});this.music=new Music(this);
      if(this.ground)this._scape=new Soundscape(this,this.ground);
      this.initialized=true;
    }catch(e){console.warn('No sound:',e);this.supported=false;this.ctx=null}
  }
  setMuted(muted){
    this.muted=Boolean(muted);
    if(this.initialized&&this.ctx){
      const now=this.ctx.currentTime,g=this._masterGain.gain;this._wake();
      g.cancelScheduledValues(now);g.setTargetAtTime(this.muted?0:this.masterVolume,now,.045);
      clearTimeout(this._sleep);if(this.muted&&!this.held)this._sleep=setTimeout(()=>{if(this.muted)this.ctx.suspend?.().catch(()=>{})},500);
    }
    this._onMuteChange?.(this.muted);
  }
  toggleMute(){
    if(!this.initialized&&this.supported){this._initGraph();this._wake()}
    this.setMuted(!this.muted);return this.muted;
  }

  /** Called every frame; does its work ten times a second. */
  update(worldPos,lookDir,{insideInterior=false,insideTemple=false,solarHour=12,altitudeAboveGround=1.7,rainIntensity=0}={}){
    if(!this.ready)return;
    // tools/sound-levels.js renders offline and sets the pace itself.
    const ms=performance.now();if(!this.offline&&ms-this._lastUpdateMs<95)return;this._lastUpdateMs=ms;
    if(!this._warm){
      this._warm=true;for(const id of ['step-stone-walk','step-dirt-walk'])for(let i=0;i<4;i++)this.bank.ask(id,i,0,true);
      this._interface();for(const id of ['step-stone-run','cloth','satchel','land','jump','door-open','door-close'])for(let i=0;i<2;i++)this.bank.ask(id,i,2,true);
    }
    const t=this.ctx.currentTime;
    this._scape?.update(worldPos,lookDir,{inside:insideInterior,temple:insideTemple,hour:solarHour,rain:rainIntensity,high:Math.max(0,altitudeAboveGround-2),coast:this.coast?.(worldPos.x,worldPos.z)??null});
    this.music.update(t,{hour:solarHour});for(const l of this._long)l.tick?.(t);
    if(this.riding&&t>(this.snortAt??=t+12)){this.snortAt=t+18+Math.random()*40;this._near('snort',-30)}
  }

  // ---- the hero ----
  _near(id,db,o={}){const p=this._scape?.pos;if(p)return this._scape.shot(id,p.x,p.y-1,p.z,{db,side:o.side??0,rank:0,...o})}
  _listen(){
    const live=f=>d=>{if(this.ready&&this._scape?.pos)f(d??{})};
    // {surface, foot:'left'|'right', speed, bare}
    on('step',live(({surface,foot,speed=1.4,bare=false})=>{
      this._told=this.ctx.currentTime;const p=this._scape.pos;this._scape.step(p.x,p.y-1.65,p.z,{kind:surface,speed,bare,right:foot==='right'});
      this._body(speed);
      // Winded after a long run: heard once he slows.
      const t=this.ctx.currentTime;if(speed>4){
        // He breathes with his feet: in on two, out on two, deeper the longer he runs.
        this.ran=(this.ran??0)+1;if(this.ran>9&&this.ran%2===0){const k=this.puffs=(this.puffs??0)+1;this._near('breath-run',-46+Math.min(9,(this.ran-9)*.22)+(speed>5.6?2:0)-(k%2?1.5:0),{only:k%2?1+2*Math.floor(Math.random()*3):2*Math.floor(Math.random()*4),free:true,delay:.05})}
      }else if((this.ran??0)>20){this.ran=0;for(let i=0;i<4;i++)this._near('breath',-34-i*2.6,{delay:.25+i*1.3,rate:.95+i*.02,free:true})}else this.ran=Math.max(0,(this.ran??0)-1);
    }));
    // Hands and feet on a wall, a tree, a ladder.
    on('climb',live(({height=2})=>{this._near('grip',-32);const n=Math.min(7,Math.round(height*1.6));for(let i=0;i<n;i++)this._near(i%2?'grip':'scuff',-34+Math.random()*3-1.5,{delay:.3+i*.42+Math.random()*.08,side:i%2?.14:-.14,free:true})}));
    on('climbed',live(()=>{this._near('cloth-near',-33);this._near('land',-40,{delay:.12})}));
    on('climb:off',live(()=>this._near('scuff',-32)));
    on('ladder',live(d=>{this._near('wood',-35);this._near('grip',-36,{delay:.12})}));
    on('satchel',live(()=>{this.thing('satchel',{db:-33,group:'steps'});this.thing('cloth-near',{db:-37,group:'steps',delay:.1})}));
    on('talk',d=>this.desk?.duck('talk',!!d?.on));
    on('land',live(({height=.3,surface})=>{this._told=this.ctx.currentTime;this._near('land',Math.min(-23,-35+height*8));const p=this._scape.pos;this._scape.step(p.x,p.y-1.65,p.z,{kind:surface,speed:3.2,db:-31})}));
    on('jump',live(d=>this._near(d.over?'vault':'jump',-32)));
    // One event for each hoof that comes down: {surface, gait}
    on('hoof',live(({surface,gait='walk',speed=0})=>{
      this._rush(speed);
      this.riding=true;this._told=this.ctx.currentTime;const p=this._scape.pos,s=this._scape.surface(surface,p.x,p.z),n=this.hoofs=(this.hoofs??0)+1;
      this._near(s==='stone'?'hoof-stone':'hoof-earth',(GAITS[gait]??-31)+Math.random()*3-2,{side:n%2?.2:-.2,rate:.93+Math.random()*.14});if(n%4===1)this._near('harness',-42+(gait==='walk'?0:4));
    }));
    on('mount',live(()=>{this.riding=true;this._near('vault',-32);this._near('harness',-34,{delay:.35})}));
    on('dismount',live(()=>{this._rush(0);this.riding=false;this._near('harness',-35);this._near('land',-32,{delay:.4})}));
  }
  /** Tunic and satchel, never quite together with the foot. */
  _body(speed){
    const n=this.pace=(this.pace??0)+1,run=speed>3;
    if(n%2===0||run)this._near('cloth',-46+Math.min(9,speed*1.7)+Math.random()*3-1.5,{rate:.88+Math.random()*.27,delay:.03+Math.random()*.06,free:true});
    if(run?n%2===1:n%2===1&&Math.random()<.6)this._near('satchel',(run?-39:-46)+Math.random()*4-2,{rate:.9+Math.random()*.2,side:.22,delay:.07+Math.random()*.05,free:true});
  }
  /** The wind of his own speed in a rider's ears. It dies away by itself when no more hooves are heard. */
  _rush(v){
    const k=Math.max(0,Math.min(1,(v-5.2)/6.4)),c=this.ctx,t=c.currentTime;if(!k&&!this.rush)return;
    if(!this.rush){
      const s=c.createBufferSource(),f=c.createBiquadFilter(),h=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),d=c.createGain();
      s.buffer=this._pinkBuf;s.loop=true;f.type='lowpass';f.Q.value=.6;f.frequency.value=500;h.type='highpass';h.frequency.value=190;g.gain.value=0;l.frequency.value=.31;d.gain.value=130;
      l.connect(d).connect(f.frequency);s.connect(h).connect(f).connect(g).connect(this._bus('ambience'));s.start();l.start();this.rush={g:g.gain,f:f.frequency};
    }
    const {g,f}=this.rush;g.cancelScheduledValues(t);g.setTargetAtTime(.21*k**1.4,t,.45);g.setTargetAtTime(0,t+.6,.5);f.setTargetAtTime(650+1900*k,t,.5);
  }
  /** One sound by name, close by: 'pots', 'coins', 'whinny'. db as in src/sound/places.js. */
  play(id,{db=-28,at=null}={}){return this.thing(id,{db,at,group:'voices'})}
  /**
   * One small sound, now. Any voice of src/sound/voices.js. True if the name is known and there is sound at all.
   *   db     loudness (LUFS of the loudest 400 ms) where he stands, or three metres from `at`
   *   at     [x,y,z] in the city, else at hand       side   -1 left … 1 right, without `at`
   *   group  see desk.js       wet  how much goes to the room        delay  seconds
   *   hz     the note wanted, for voices that are one note (`note` in voices.js); long: seconds until it is let go
   */
  thing(id,{db=-30,rate=1,at=null,side=0,group='things',wet=.7,delay=0,tone=20000,hz=0,long=0,only=null,late=.2,got=null}={}){
    const v=Object.hasOwn(voices,id)?voices[id]:null;if(!this.ready||!v)return false;if(this._small>=24)return true;
    const c=this.ctx,p=this._scape?.pos,t0=c.currentTime+delay;let pan=side,cut=tone,lev=db;
    if(at&&p){const dx=at[0]-p.x,dz=at[2]-p.z,d=Math.hypot(dx,dz),s=this._scape;lev+=lost(d);if(d>70)return true;cut=Math.min(cut,dull(d));pan=Math.max(-.85,Math.min(.85,(-dx*s.fz+dz*s.fx)/Math.max(1,d)*.85));wet*=1+d/12;
      if(d>1.5&&s._clear(p.x,p.y,p.z,at[0],Math.max(at[1],p.y-.9),at[2])<.86){lev-=8;cut=Math.min(cut,1100)}}
    const go=b=>{
      const t=Math.max(t0,c.currentTime),n=c.createBufferSource(),g=c.createGain(),o=this._createPanner();let last=g;n.buffer=b.buffer;n.playbackRate.value=hz&&v.note?hz/v.note:rate;g.gain.value=10**((lev-b.loud)/20);o.pan.value=pan;n.connect(g);
      if(cut<18000){const f=c.createBiquadFilter();f.type='lowpass';f.Q.value=.4;f.frequency.value=cut;g.connect(f);last=f}
      last.connect(o);o.connect(this._bus(group));let w=null;if(wet&&group!=='interface'){w=c.createGain();w.gain.value=wet;last.connect(w);w.connect(this._send(group))}
      this._small++;b.playing=(b.playing??0)+1;n.onended=()=>{this._small--;b.playing--;n.disconnect();g.disconnect();last.disconnect();o.disconnect();w?.disconnect()};n.start(t);
      if(long&&v.note){g.gain.setTargetAtTime(0,t+long,.05);n.stop(t+long+.4)}
      got?.(n,g,t);
    };
    const b=this.bank.get(id,0,only);if(b)go(b);else this.bank.when(id,go,late+delay);return true;
  }
  /** Is there a voice of this name? */
  has(id){return !!voices[id]}
  /** A sound that goes on until it is stopped: {set(db,{tone,tc}), stop(seconds)}. db -99 is silence. */
  sustain(id,{group='things',wide=.5,db=-99,tone=20000,wet=.4,rate=1}={}){
    if(!this.initialized||!this.ctx||!voices[id])return {set(){},stop(){}};   // the first click may still be on its way
   
    const bed=new Bed(this,id,group,{wide,wet,rate,rank:1}),l={db,tone,tc:.25,tick:t=>{bed.set(l.db,t,l.tc,l.tone);if(l.over&&(!bed.gain||t>l.over)){bed.stop();this._long.delete(l)}}};this._long.add(l);if(this.ready)l.tick(this.ctx.currentTime);this._pulse();
    return {set:(db,{tone=l.tone,tc=l.tc}={})=>{if(!l.over)Object.assign(l,{db,tone,tc})},stop:(s=.5)=>{l.over??=this.ctx.currentTime+s*4+.2;l.db=-99;l.tc=s/2}};
  }
  /** The same kind of sound again and again, each time another take: {stop(seconds)}. gap: seconds between, below zero if they may overlap. */
  again(id,{gap=[1,4],spread=0,side=0,...o}={}){
    if(!this.initialized||!this.ctx||!voices[id])return {stop(){}};let next=0;const on=new Set(),rand=(a,b)=>a+Math.random()*(b-a);
    const l={tick:t=>{if(l.over){if(t>l.over)this._long.delete(l);return}if(t<next)return;next=t+1;this.thing(id,{...o,db:o.db-Math.random()*spread,side:side*(Math.random()*2-1),got:(n,g,at)=>{next=at+n.buffer.duration+rand(...gap);on.add(g);n.addEventListener('ended',()=>on.delete(g))}})}};
    this._long.add(l);if(this.ready)l.tick(this.ctx.currentTime);this._pulse();
    return {stop:(s=1)=>{const t=this.ctx.currentTime;l.over??=t+.1;for(const g of on)g.gain.setTargetAtTime(0,t,s/3)}};
  }
  // While a page or a card stands still the city does not call update(); what goes on must go on.
  _pulse(){
    if(this._pulsing||this.offline)return;
    this._pulsing=setInterval(()=>{if(!this._long.size){clearInterval(this._pulsing);this._pulsing=null;return}if(this.ready&&performance.now()-this._lastUpdateMs>400){const t=this.ctx.currentTime;for(const l of this._long)l.tick(t);this.music?.update(t)}},250);
  }
  _interface(){if(this.shown||!this.bank)return;this.shown=true;for(const id of ['touch','ui-next','ui-choose','ui-note','papyrus','papyrus-close','pen','cloth-near','coin'])for(let i=0;i<2;i++)this.bank.ask(id,i,1,true)}
  // Seven gut strings; the song uses five of them.
  pluck(string){const n=[0,3,4,5,6,7][string];if(n)this.thing('string-'+n,{db:-28,group:'music',wet:.8})}
  /** The first-person walker reports here; the hero reports through the bus. */
  playFootstep(surfaceType='stone',isSprinting=false,isLanding=false){
    if(!this.ready||!this._scape?.pos||this.ctx.currentTime-this._told<.05)return;
    const p=this._scape.pos;this.right=!this.right;if(isLanding)this._near('land',-31);
    this._scape.step(p.x,p.y-1.65,p.z,{kind:surfaceType,speed:isSprinting?4.4:1.5,right:this.right});
  }
  playDoorSound(isOpening=true,source='interact'){if(this.ready&&this._scape?.pos)this._near(isOpening?'door-open':'door-close',source==='interact'?-28:-34)}
}

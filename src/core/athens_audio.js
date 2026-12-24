// The sound of the city: the way out to the speakers, volumes, steps and doors.
// What is heard from where is decided in soundscape.js; how each sound is made
// is in src/sound. Nothing is downloaded. Nothing plays before the visitor has
// touched a key or the screen, and no sound is worked out before the first
// picture has been drawn. tools/sounds.html plays every voice by name.
import {Soundscape} from './soundscape.js';
import {Bank} from '../sound/bank.js';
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
    this.mix={ambience:1,voices:1,steps:1,music:1};this._buses={};this._told=-9;
    this._listen();this._bindUnlockGestures();
  }
  _bus(name){
    if(!this._buses[name]){const g=this._buses[name]=this.ctx.createGain();g.gain.value=this.mix[name]??1;g.connect(this._masterGain)}
    return this._buses[name];
  }
  setMix({master=1,...mix}){
    this.masterVolume=MASTER*master;Object.assign(this.mix,mix);if(!this.initialized||!this.ctx)return;
    const now=this.ctx.currentTime;if(!this.muted)this._masterGain.gain.setTargetAtTime(this.masterVolume,now,.045);
    for(const [name,bus] of Object.entries(this._buses))bus.gain.setTargetAtTime(this.mix[name]??1,now,.045);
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
  prepare(){if(!this.initialized)this._initGraph()}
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
      // Holds back a rare pile-up. The browser adds about 4.6 dB of make-up
      // gain for these settings, which is taken off again.
      const limit=ctx.createDynamicsCompressor(),out=ctx.createGain();
      limit.threshold.value=-7;limit.knee.value=4;limit.ratio.value=20;limit.attack.value=.002;limit.release.value=.12;out.gain.value=.59;
      this._masterGain.connect(limit);limit.connect(out);out.connect(output??ctx.destination);
      // Small scene sounds (src/game/story-sounds.js) draw on these.
      this._pinkBuf=noiseBuffer(ctx,4,true);this._whiteBuf=noiseBuffer(ctx,2,false);
      this.bank=new Bank(ctx,{sync:this.sync??null});this.music=new Music(this);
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
      for(const n of [3,4,5,6,7])this.bank.ask('string-'+n,0,1,true);for(const id of ['step-stone-run','cloth','land','jump','door-open','door-close'])for(let i=0;i<2;i++)this.bank.ask(id,i,2,true);
    }
    const t=this.ctx.currentTime;
    this._scape?.update(worldPos,lookDir,{inside:insideInterior,temple:insideTemple,hour:solarHour,rain:rainIntensity,high:Math.max(0,altitudeAboveGround-2),coast:this.coast?.(worldPos.x,worldPos.z)??null});
    this.music.update(t);
    if(this.riding&&t>(this.snortAt??=t+12)){this.snortAt=t+18+Math.random()*40;this._near('snort',-30)}
  }

  // ---- the hero ----
  _near(id,db,o={}){const p=this._scape?.pos;if(p)return this._scape.shot(id,p.x,p.y-1,p.z,{db,side:o.side??0,rank:0,...o})}
  _listen(){
    const live=f=>d=>{if(this.ready&&this._scape?.pos)f(d??{})};
    // {surface, foot:'left'|'right', speed, bare}
    on('step',live(({surface,foot,speed=1.4,bare=false})=>{
      this._told=this.ctx.currentTime;const p=this._scape.pos;this._scape.step(p.x,p.y-1.65,p.z,{kind:surface,speed,bare,right:foot==='right'});
      this.pace=(this.pace??0)+1;if(this.pace%2===0||speed>3)this._near('cloth',-45+Math.min(9,speed*1.7),{rate:.9+Math.random()*.25});
      // Winded after a long run: heard once he slows.
      const t=this.ctx.currentTime;if(speed>4.4)this.ran=(this.ran??0)+1;else if((this.ran??0)>22){this.ran=0;for(let i=0;i<4;i++)this._near('breath',-33-i*2.2,{delay:.25+i*1.25,rate:.95+i*.02})}else if(speed<2&&t%3<.5)this.ran=0;
    }));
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
  /** The wind of his own speed in a rider's ears. It dies away by itself when no more hooves are heard. */
  _rush(v){
    const k=Math.max(0,Math.min(1,(v-5.2)/6.4)),c=this.ctx,t=c.currentTime;if(!k&&!this.rush)return;
    if(!this.rush){
      const s=c.createBufferSource(),f=c.createBiquadFilter(),h=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),d=c.createGain();
      s.buffer=this._pinkBuf;s.loop=true;f.type='lowpass';f.Q.value=.6;f.frequency.value=500;h.type='highpass';h.frequency.value=110;g.gain.value=0;l.frequency.value=.31;d.gain.value=130;
      l.connect(d).connect(f.frequency);s.connect(h).connect(f).connect(g).connect(this._bus('ambience'));s.start();l.start();this.rush={g:g.gain,f:f.frequency};
    }
    const {g,f}=this.rush;g.cancelScheduledValues(t);g.setTargetAtTime(.30*k**1.4,t,.45);g.setTargetAtTime(0,t+.6,.5);f.setTargetAtTime(420+1500*k,t,.5);
  }
  /** One sound by name, close by: 'pots', 'coins', 'whinny'. db as in src/sound/places.js. */
  play(id,{db=-28,at=null}={}){if(!this.ready||!this._scape)return false;return at?this._scape.shot(id,at[0],at[1],at[2],{db,group:'voices'}):this._near(id,db,{group:'voices'})}
  // Seven gut strings; the interface uses five of them.
  pluck(string){
    const n=[0,3,4,5,6,7][string];if(!n||!this.ready)return;const b=this.bank.get('string-'+n,0);if(!b)return;
    const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=b.buffer;g.gain.value=10**((-30-b.loud)/20);s.connect(g);g.connect(this._bus('music'));s.onended=()=>{s.disconnect();g.disconnect()};s.start();
  }
  /** The first-person walker reports here; the hero reports through the bus. */
  playFootstep(surfaceType='stone',isSprinting=false,isLanding=false){
    if(!this.ready||!this._scape?.pos||this.ctx.currentTime-this._told<.05)return;
    const p=this._scape.pos;this.right=!this.right;if(isLanding)this._near('land',-31);
    this._scape.step(p.x,p.y-1.65,p.z,{kind:surfaceType,speed:isSprinting?4.4:1.5,right:this.right});
  }
  playDoorSound(isOpening=true,source='interact'){if(this.ready)this._near(isOpening?'door-open':'door-close',source==='interact'?-28:-34)}
}

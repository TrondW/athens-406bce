// Sounds that go on: wind, rain, a fire, a crowd. Nothing is played round and
// round. Pieces of a few seconds, begun anywhere in one of the takes and at
// slightly different speeds, are laid over each other, one fading as the next
// comes up, so that the same second is never heard twice in the same company.
const rand=(a,b)=>a+Math.random()*(b-a),level=db=>10**(db/20),N=24;
const UP=Float32Array.from({length:N},(_,i)=>Math.sin(i/(N-1)*Math.PI/2));
const curve=(g,down)=>UP.map((_,i)=>UP[down?N-1-i:i]*g);
/** One piece of a buffer that closes on itself, with equal-power ends. Returns its source. */
export function piece(ctx,buffer,to,{at,long,rise,fall,gain=1,rate=1}){
  const n=ctx.createBufferSource(),g=ctx.createGain();n.buffer=buffer;n.loop=true;n.playbackRate.value=rate;g.gain.value=0;
  g.gain.setValueCurveAtTime(curve(gain,false),at,rise);g.gain.setValueCurveAtTime(curve(gain,true),at+Math.max(rise+.01,long-fall),fall);
  n.connect(g);g.connect(to);n.start(at,Math.random()*buffer.duration);n.stop(at+Math.max(long,rise+.01+fall)+.03);n.off=()=>{n.disconnect();g.disconnect()};return n;
}
/** One endless stream of pieces. tick() must be called now and then; it looks a second ahead. */
export class Weave{
  constructor(bank,ctx,id,to,{rate=1,long=[4.5,9],cross=2,rank=4}={}){Object.assign(this,{bank,ctx,id,to,rate,long,cross,rank});this.next=0;this.sources=new Set()}
  tick(t){
    if(this.next&&t<this.next-1)return true;const b=this.bank.get(this.id,this.rank);if(!b)return this.next>0;
    const first=!this.next,at=first?t+.02:Math.max(t+.02,this.next),long=Math.min(rand(...this.long),b.buffer.duration*.8),x=Math.min(this.cross,long*.42);
    const n=piece(this.ctx,b.buffer,this.to,{at,long,rise:first?Math.min(.25,x):x,fall:x,gain:level(-b.loud),rate:this.rate*rand(.955,1.045)});
    b.playing=(b.playing??0)+1;this.sources.add(n);n.onended=()=>{b.playing--;this.sources.delete(n);n.off()};this.next=at+Math.max(.5,long-x);return true;
  }
  stop(){for(const n of this.sources)try{n.stop()}catch{}this.next=0}
}
/** A sound that is all round: two streams of the same thing, left and right, through one filter and one level. */
export class Bed{
  constructor(audio,id,group,{wide=.75,rate=1,rank=4,long,cross,wet=0}={}){Object.assign(this,{audio,id,group,wide,rate,rank,long,cross,wet,db:-99})}
  set(db,t,tc=.35,tone=20000){
    const c=this.audio.ctx;
    if(db<-62){if(this.gain){this.gain.gain.setTargetAtTime(0,t,tc);this.quiet??=t;for(const w of this.weaves)w.tick(t);if(t>this.quiet+Math.max(2.5,tc*7))this.stop()}this.db=-99;return}
    if(!this.gain){
      if(!this.audio.bank.get(this.id,this.rank))return;
      this.low=c.createBiquadFilter();this.low.type='lowpass';this.low.Q.value=.4;this.low.frequency.value=tone;this.gain=c.createGain();this.gain.gain.value=0;
      this.pans=[-1,1].map(side=>{const p=this.audio._createPanner();p.pan.value=side*this.wide;p.connect(this.low);return p});
      this.weaves=this.pans.map((p,i)=>new Weave(this.audio.bank,c,this.id,p,{rate:this.rate*(1+(i?1:-1)*.011),rank:this.rank,...(this.long?{long:this.long}:{}),...(this.cross?{cross:this.cross}:{})}));
      this.low.connect(this.gain);this.gain.connect(this.audio._bus(this.group));
      if(this.wet&&this.audio._send){this.back=c.createGain();this.back.gain.value=this.wet;this.gain.connect(this.back);this.back.connect(this.audio._send(this.group))}
    }
    this.quiet=null;this.db=db;for(const w of this.weaves)w.tick(t);this.gain.gain.setTargetAtTime(level(db-3),t,tc);this.low.frequency.setTargetAtTime(tone,t,tc);
  }
  stop(){if(!this.gain)return;for(const w of this.weaves)w.stop();for(const n of [this.gain,this.low,this.back,...this.pans])n?.disconnect();this.gain=this.back=this.weaves=null;this.quiet=null}
}

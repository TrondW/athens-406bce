// The mixing desk. Every sound of the game comes in on one of seven groups;
// each group has its own way to the room (the echo), so that turning a group
// down also turns down what the walls give back. Under talk the city steps
// back. At the end stands a limiter with a soft ceiling: nothing clips.
//
//   ambience   wind, water, insects, birds, fire      voices  people and beasts, their work
//   steps      his feet, cloth, breath, hooves        things  what the hand touches, falls, breaks
//   music      lyre, pipes, drum                      interface  tablet, silver, papyrus (no echo)
export const GROUPS={ambience:'ambience',voices:'voices',steps:'steps',things:'voices',music:'music',interface:null};   // which slider moves it
// What steps back while somebody speaks to him, and while music sounds; in dB.
export const DUCK={talk:{ambience:-5,voices:-8,things:-2,steps:-4,music:-70},music:{ambience:-2.5,voices:-3}};
const gainOf=db=>10**(db/20);
export class Desk{
  constructor(ctx,out,mix){Object.assign(this,{ctx,out,mix});this.dry={};this.wet={};this.back=ctx.createGain();this.ducks=new Set()}
  level(name){let db=0;for(const d of this.ducks)db=Math.min(db,DUCK[d]?.[name]??0);const s=GROUPS[name]===undefined?name:GROUPS[name];return (s?this.mix[s]??1:1)*gainOf(db)}
  bus(name){return this.dry[name]??=this._gain(name,this.out)}
  send(name){return this.wet[name]??=this._gain(name,this.back)}
  _gain(name,to){const g=this.ctx.createGain();g.gain.value=this.level(name);g.connect(to);return g}
  set(tc=.045){const t=this.ctx.currentTime;for(const all of [this.dry,this.wet])for(const [name,g] of Object.entries(all))g.gain.setTargetAtTime(this.level(name),t,tc)}
  duck(why,on){if(this.ducks.has(why)===!!on)return;this.ducks[on?'add':'delete'](why);this.set(on?.18:.7)}
}
/** Limiter and soft ceiling between the master and the speakers. */
export function ceiling(ctx,into,out){
  const low=ctx.createBiquadFilter(),limit=ctx.createDynamicsCompressor(),back=ctx.createGain();
  low.type='highpass';low.frequency.value=32;low.Q.value=.6;
  // The browser adds about 5 dB of make-up gain for these settings, which is taken off again.
  limit.threshold.value=-9;limit.knee.value=6;limit.ratio.value=20;limit.attack.value=.002;limit.release.value=.16;back.gain.value=.578;
  into.connect(low);low.connect(limit);limit.connect(back);
  if(!ctx.createWaveShaper){back.connect(out);return}
  const s=ctx.createWaveShaper(),n=2049,c=new Float32Array(n),knee=.78,top=.93;for(let i=0;i<n;i++){const x=i/(n-1)*2-1,a=Math.abs(x);c[i]=Math.sign(x)*(a<knee?a:knee+(top-knee)*Math.tanh((a-knee)/(top-knee)))}
  s.curve=c;back.connect(s);s.connect(out);
}

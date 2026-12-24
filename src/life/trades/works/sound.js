// What the hands hear. Short sounds are made by the small instruments of
// src/game/story-sounds.js; a wheel, a fire or a stream goes on until it stops.
import {out,noise,tone} from '../../../game/story-sounds.js';
const R=Math.random;
const recipes={
  tick:(a,k=1)=>{tone(a,{from:1900+300*k,to:1300,length:.05,gain:.05,type:'triangle'});noise(a,{length:.04,gain:.07,low:4200,high:1800})},
  chip:a=>{noise(a,{length:.12,gain:.13,low:3200});tone(a,{from:520,to:210,length:.12,gain:.07,type:'triangle'})},
  // A hammer on bronze: the harder the metal has become, the higher it sings.
  bronze:(a,k=0)=>{const f=430+520*k;for(const [m,g,l] of [[1,.10,.9],[2.41,.05,.55],[3.9,.03,.3]])tone(a,{from:f*m,to:f*m*.995,length:l*(.5+.6*k),gain:g});noise(a,{length:.03,gain:.10,low:3000})},
  dull:a=>{tone(a,{from:190,to:120,length:.12,gain:.14,type:'triangle'});noise(a,{length:.06,gain:.06,low:900})},
  hiss:a=>noise(a,{length:1.1,gain:.10,low:6000,high:2200,attack:.02}),
  oar:a=>{tone(a,{from:150,to:92,length:.14,gain:.16,type:'triangle'});noise(a,{at:.05,length:.7,gain:.07,low:620,glide:300,attack:.12})},
  off:a=>{tone(a,{from:240,to:120,length:.16,gain:.15,type:'triangle'});noise(a,{length:.4,gain:.09,low:1500,glide:600})},
  // The piper gives the stroke: two reeds, a little apart.
  pipe:(a,k=0)=>{const f=[392,440,349,523][k%4];for(const m of [1,1.006])tone(a,{from:f*m,to:f*m*.99,length:.26,gain:.022,type:'sawtooth',wobble:5});tone(a,{from:f/2,to:f/2,length:.24,gain:.02,type:'square'})},
  step:a=>{tone(a,{from:120,to:72,length:.08,gain:.10,type:'triangle'});noise(a,{length:.05,gain:.03,low:800})},
  sack:a=>{noise(a,{length:.32,gain:.13,low:700,glide:260,attack:.01});tone(a,{from:96,to:58,length:.2,gain:.14})},
  pebble:a=>{for(const t of [0,.07,.12])tone(a,{at:t,from:1250+R()*300,to:900,length:.04,gain:.05*(1-t*4),type:'triangle'})},
  spill:a=>noise(a,{length:.9,gain:.09,low:4600,high:900,attack:.05}),
  wood:a=>{for(let i=0;i<4;i++)noise(a,{at:.04+i*.08,length:.05,gain:.10,low:1500});noise(a,{at:.3,length:1.4,gain:.05,low:620,attack:.4})},
  green:a=>{noise(a,{length:1.7,gain:.08,low:3800,high:1100,attack:.2});for(let i=0;i<3;i++)noise(a,{at:.3+i*.28,length:.04,gain:.10,low:2400})},
  vent:a=>{tone(a,{from:104,to:70,length:.2,gain:.18,type:'triangle'});noise(a,{at:.06,length:.7,gain:.04,low:360,attack:.2})},
  crack:a=>{noise(a,{length:.05,gain:.2,low:4200});tone(a,{from:900,to:300,length:.07,gain:.09,type:'triangle'})},
  creak:a=>{noise(a,{length:.8,gain:.05,low:300,q:5,glide:200,attack:.1});tone(a,{from:150,to:122,length:.7,gain:.03,type:'sawtooth',wobble:22})},
  drip:a=>tone(a,{from:620+R()*200,to:980,length:.07,gain:.04}),
  dip:a=>noise(a,{length:.35,gain:.07,low:1300,glide:600,attack:.03}),
  cut:a=>noise(a,{length:.5,gain:.06,low:2300,q:3,glide:900,attack:.05}),
  brush:a=>noise(a,{length:.35,gain:.035,low:3300,q:2.4,glide:2100,attack:.1}),
  // Four sheds of the loom, four notes, and the sword that beats the weft up.
  shed:(a,k=0)=>{const f=[196,247,294,370][k%4]*(k>3?2:1);tone(a,{from:f,to:f,length:.5,gain:.09,type:'triangle'});tone(a,{from:f*2,to:f*2,length:.25,gain:.03});tone(a,{at:.14,from:130,to:88,length:.1,gain:.10,type:'triangle'});noise(a,{at:.14,length:.09,gain:.07,low:1100})},
  loaf:a=>{for(let i=0;i<3;i++)noise(a,{at:i*.05,length:.04,gain:.07,low:2600,high:700})},
  peel:a=>noise(a,{length:.25,gain:.06,low:900,glide:1600,attack:.04}),
  good:a=>{tone(a,{from:294,to:294,length:.9,gain:.05,type:'triangle'});tone(a,{at:.16,from:440,to:440,length:1.1,gain:.045,type:'triangle'})},
  end:a=>tone(a,{from:220,to:220,length:.8,gain:.05,type:'triangle'}),
};
export function play(audio,name,k){const a=out(audio);if(!a)return;try{recipes[name]?.(a,k)}catch{}}
/** A sound that goes on: a wheel, a fire, a stream. set(gain, frequency) at any time. */
export function going(audio,{low=600,q=.8,pink=true}={}){
  const a=out(audio);if(!a)return {set(){},stop(){}};
  const c=a.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=pink?a._pinkBuf:a._whiteBuf;s.loop=true;f.type=q>2?'bandpass':'lowpass';f.Q.value=q;f.frequency.value=low;g.gain.value=0;s.connect(f).connect(g).connect(a._masterGain);s.start();
  return {set(k,hz=low){g.gain.setTargetAtTime(k,c.currentTime,.12);f.frequency.setTargetAtTime(hz,c.currentTime,.12)},stop(){try{g.gain.setTargetAtTime(0,c.currentTime,.15);s.stop(c.currentTime+1)}catch{}}};
}

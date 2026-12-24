// Small sounds that belong to one scene: a hinge, a hand on marble, oars and
// timber in the dark, a kiln. Made in the browser from noise and a few
// partials, through the visitor's own volume settings.
const out=audio=>audio?.ctx?.state==='running'&&!audio.isMuted?audio:null;
function noise(audio,{at=0,length=.3,gain=.1,low=0,high=0,q=.7,attack=.01,glide=null}){
  const c=audio.ctx,t=c.currentTime+at,s=c.createBufferSource(),g=c.createGain();s.buffer=audio._whiteBuf;s.loop=true;
  let n=s;
  if(high){const f=c.createBiquadFilter();f.type='highpass';f.frequency.value=high;n.connect(f);n=f}
  if(low){const f=c.createBiquadFilter();f.type=q>2?'bandpass':'lowpass';f.Q.value=q;f.frequency.setValueAtTime(low,t);if(glide)f.frequency.linearRampToValueAtTime(glide,t+length);n.connect(f);n=f}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+length);
  n.connect(g).connect(audio._masterGain);s.start(t,Math.random()*1.5);s.stop(t+length+.05);
}
function tone(audio,{at=0,length=.3,gain=.05,from=200,to=from,type='sine',wobble=0}){
  const c=audio.ctx,t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=type;
  o.frequency.setValueAtTime(from,t);
  if(wobble)for(let i=1;i<=12;i++)o.frequency.linearRampToValueAtTime(from+(to-from)*i/12+(Math.random()-.5)*wobble,t+length*i/12);
  else o.frequency.exponentialRampToValueAtTime(to,t+length);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+length);
  o.connect(g).connect(audio._masterGain);o.start(t);o.stop(t+length+.05);
}
const recipes={
  // wood on wood, and the water after it
  oar:a=>{tone(a,{from:150,to:92,length:.16,gain:.20,type:'triangle'});noise(a,{length:.09,gain:.10,low:900});noise(a,{at:.16,length:1.0,gain:.055,low:520,glide:260,attack:.28})},
  breath:a=>{noise(a,{length:.7,gain:.035,low:1500,q:2.4,glide:900,attack:.3})},
  // three knocks on a plank door
  knock:a=>{for(let i=0;i<3;i++){tone(a,{at:i*.24,from:170,to:98,length:.13,gain:.22,type:'triangle'});noise(a,{at:i*.24,length:.05,gain:.09,low:1100})}},
  hinge0:a=>{noise(a,{length:.5,gain:.02,low:420,attack:.15});tone(a,{at:.5,from:120,to:80,length:.12,gain:.08})},
  hinge1:a=>{noise(a,{length:.8,gain:.07,low:310,q:5,glide:190,attack:.1});tone(a,{from:182,to:138,length:.75,gain:.035,type:'sawtooth',wobble:26});tone(a,{at:1.05,from:128,to:58,length:.22,gain:.24,type:'triangle'});noise(a,{at:1.05,length:.12,gain:.13,low:700})},
  hinge2:a=>tone(a,{from:760,to:1130,length:.55,gain:.014,type:'sawtooth',wobble:90}),
  hand:a=>noise(a,{length:.65,gain:.05,low:2500,q:3,glide:1700,attack:.12}),
  handdeep:a=>{noise(a,{length:.85,gain:.055,low:1900,q:3,glide:760,attack:.12});tone(a,{at:.34,from:96,to:84,length:.4,gain:.03})},
  wood:a=>{for(let i=0;i<4;i++)noise(a,{at:.05+i*.09+Math.random()*.05,length:.05,gain:.10,low:1600});noise(a,{at:.3,length:1.6,gain:.05,low:620,attack:.5})},
  // Chaff leaving a basket; a bucket going under; must between the toes; a dry stick.
  toss:a=>{noise(a,{length:.55,gain:.075,low:5200,high:1400,attack:.08});noise(a,{at:.42,length:.35,gain:.05,low:2600})},
  gust:a=>noise(a,{length:2.4,gain:.075,low:700,glide:1300,attack:1.0}),
  dip:a=>{tone(a,{from:210,to:78,length:.22,gain:.13});noise(a,{at:.08,length:.9,gain:.06,low:900,glide:380,attack:.1})},
  pourin:a=>{noise(a,{length:1.5,gain:.07,low:1500,q:2.2,glide:2300,attack:.2});for(let i=0;i<6;i++)tone(a,{at:.15+i*.2+Math.random()*.06,from:340+i*36,to:460+i*44,length:.09,gain:.03})},
  slop:a=>{noise(a,{length:.32,gain:.08,low:1200,glide:500,attack:.03})},
  squelch:a=>{noise(a,{length:.20,gain:.10,low:520,glide:230,attack:.03});tone(a,{at:.02,from:130,to:66,length:.13,gain:.07})},
  snap:a=>{noise(a,{length:.05,gain:.12,low:3200});noise(a,{at:.06,length:.22,gain:.05,low:1800})},
  vent:a=>{tone(a,{from:104,to:70,length:.2,gain:.18,type:'triangle'});noise(a,{at:.06,length:.7,gain:.04,low:360,attack:.2})},
};
export function play(audio,name){const a=out(audio);if(!a)return;try{recipes[name]?.(a)}catch{}}
/** A goat, some way off to one side. side: -1 left to 1 right. */
export function bleat(audio,side=0,gain=.1){
  const a=out(audio);if(!a)return;const c=a.ctx,t=c.currentTime,o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),d=c.createGain(),p=c.createStereoPanner(),long=.75+Math.random()*.35;
  o.type='sawtooth';o.frequency.setValueAtTime(330,t);o.frequency.linearRampToValueAtTime(395,t+.12);o.frequency.linearRampToValueAtTime(300,t+long);
  f.type='bandpass';f.frequency.value=1150;f.Q.value=1.3;l.frequency.value=9.5;d.gain.value=gain*.55;p.pan.value=Math.max(-1,Math.min(1,side));
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.07);g.gain.setValueAtTime(gain,t+long-.2);g.gain.linearRampToValueAtTime(0,t+long);l.connect(d).connect(g.gain);
  d.gain.setValueAtTime(gain*.55,t+long-.2);d.gain.linearRampToValueAtTime(0,t+long);o.connect(f).connect(g).connect(p).connect(a._masterGain);o.start(t);l.start(t);o.stop(t+long+.05);l.stop(t+long+.05);
}
/** The beach in the dark, under the first card. Returns a way to end it. */
export function sea(audio){
  const a=out(audio);if(!a)return ()=>{};
  const c=a.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),d=c.createGain();
  s.buffer=a._pinkBuf;s.loop=true;f.type='lowpass';f.frequency.value=420;g.gain.value=.12;l.frequency.value=.13;d.gain.value=.06;
  l.connect(d).connect(g.gain);s.connect(f).connect(g).connect(a._masterGain);s.start();l.start();
  return ()=>{try{g.gain.setTargetAtTime(0,c.currentTime,1.4);s.stop(c.currentTime+7);l.stop(c.currentTime+7)}catch{}};
}

// A hill full of men: a murmur that never quite stops, and what it becomes.
// Noise shaped by the vowels a great many throats make at once.
export function crowd(audio){
  const a=out(audio);if(!a)return {level(){},stop(){}};
  const c=a.ctx,all=c.createGain(),top=c.createBiquadFilter();all.gain.value=0;top.type='lowpass';top.frequency.value=1500;top.connect(all).connect(a._masterGain);const made=[];
  for(const [f,q,g,rate] of [[240,1.6,.55,.21],[430,2.2,.62,.34],[690,3.0,.40,.47],[1120,3.2,.22,.61],[1750,2.4,.07,.83]]){
    const s=c.createBufferSource(),b=c.createBiquadFilter(),v=c.createGain(),l=c.createOscillator(),d=c.createGain();
    s.buffer=a._pinkBuf;s.loop=true;s.playbackRate.value=.86+rate*.2;b.type='bandpass';b.frequency.value=f;b.Q.value=q;v.gain.value=g;l.frequency.value=rate;d.gain.value=g*.34;
    l.connect(d).connect(v.gain);s.connect(b).connect(v).connect(top);s.start(0,Math.random());l.start();made.push(s,l);
  }
  return {level(k){const t=c.currentTime;all.gain.setTargetAtTime(k*.95,t,k>.3?.55:.8);top.frequency.setTargetAtTime(900+2600*Math.min(1,k*1.5),t,.5)},
    stop(){try{all.gain.setTargetAtTime(0,c.currentTime,.8);made.forEach(n=>n.stop(c.currentTime+5))}catch{}}};
}
// Singing behind other people's walls: a few voices in one slow line, an
// octave apart as men and children sing. The tune is ours.
const line=[[0,2],[2,1],[3,1],[5,2],[3,1],[2,1],[0,2],[-2,1],[0,3],[null,1.5]];
export function singing(audio){
  const a=out(audio);if(!a)return ()=>{};
  const c=a.ctx,all=c.createGain(),wall=c.createBiquadFilter();wall.type='lowpass';wall.frequency.value=720;all.gain.value=0;all.gain.setTargetAtTime(.16,c.currentTime,2.5);all.connect(wall).connect(a._masterGain);
  const voices=[[146.8,1],[147.9,.8],[145.9,.7],[293.4,.45],[294.9,.35]].map(([base,g],i)=>{const o=c.createOscillator(),f=c.createBiquadFilter(),v=c.createGain(),w=c.createOscillator(),d=c.createGain();
    o.type='sawtooth';f.type='bandpass';f.frequency.value=i>2?760:560;f.Q.value=1.1;v.gain.value=0;w.frequency.value=4.6+i*.31;d.gain.value=base*.006;w.connect(d).connect(o.frequency);o.connect(f).connect(v).connect(all);o.start();w.start();return {o,w,v,base,g,late:.03+.04*i}});
  let k=0,at=c.currentTime+.4,timer=0;const beat=.62;
  const put=()=>{while(at<c.currentTime+1.6){const [n,l]=line[k++%line.length];for(const v of voices){const t=at+v.late;if(n===null)v.v.gain.setTargetAtTime(0,t,.12);else{v.o.frequency.setTargetAtTime(v.base*2**(n/12),t,.035);v.v.gain.setTargetAtTime(v.g*.3,t,.09);v.v.gain.setTargetAtTime(v.g*.17,t+l*beat*.75,.12)}}at+=l*beat}timer=setTimeout(put,500)};put();
  return ()=>{clearTimeout(timer);try{all.gain.setTargetAtTime(0,c.currentTime,1.2);for(const v of voices){v.o.stop(c.currentTime+6);v.w.stop(c.currentTime+6)}}catch{}};
}

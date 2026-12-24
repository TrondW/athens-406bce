// A pair of pipes, a boy's voice, a stamp and a clap. The tunes are ours.
const out=a=>a?.ctx?.state==='running'&&!a.isMuted&&a._masterGain?a:null;
/** kind: pipe, voice, stamp, clap, drink, trumpet */
export function sound(audio,kind,{hz=220,long=.25,gain=1,at=0}={}){
  const a=out(audio);if(!a)return;const c=a.ctx,t=c.currentTime+at,g=c.createGain();g.connect(a._masterGain);
  const osc=(type,f,v,to=f)=>{const o=c.createOscillator(),x=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to!==f)o.frequency.exponentialRampToValueAtTime(to,t+long);x.gain.value=v;o.connect(x);o.start(t);o.stop(t+long+.2);return [o,x]};
  const env=(peak,rise,end=long)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak*gain,t+rise);g.gain.setValueAtTime(peak*gain*.8,t+Math.max(rise,end*.7));g.gain.exponentialRampToValueAtTime(.0001,t+end+.06)};
  if(kind==='stamp'||kind==='clap'){
    const s=c.createBufferSource(),f=c.createBiquadFilter();s.buffer=a._whiteBuf;f.type=kind==='clap'?'bandpass':'lowpass';f.frequency.value=kind==='clap'?1500:210;f.Q.value=kind==='clap'?1.1:.8;s.connect(f).connect(g);env(kind==='clap'?.16:.30,.004,.10);s.start(t,Math.random());s.stop(t+.2);
    if(kind==='stamp')osc('sine',92,.5,54)[1].connect(g);return;
  }
  if(kind==='drink'){osc('sine',240,.3,170)[1].connect(g);env(.10,.02,.12);return}
  if(kind==='voice'){const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=1050;f.Q.value=.8;f.connect(g);for(const [k,v] of [[1,.7],[2,.35],[3,.14]]){const [o,x]=osc('triangle',hz*k,v);const l=c.createOscillator(),d=c.createGain();l.frequency.value=5.4;d.gain.value=hz*k*.007;l.connect(d).connect(o.frequency);l.start(t);l.stop(t+long+.2);x.connect(f)}env(.17,.05);return}
  const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=kind==='trumpet'?900:1300;f.Q.value=.7;f.connect(g);for(const [k,v] of kind==='trumpet'?[[1,.6],[1.004,.5]]:[[1,.42],[1.006,.36],[.5,.2]])osc('sawtooth',hz*k,v)[1].connect(f);env(kind==='trumpet'?.13:.075,.025);
}

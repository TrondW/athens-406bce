// Measure what a visitor hears, in the open city, without speakers:
//   node tools/ui-shots.mjs . shots/sound --q '&walk=1' file:tools/sound-levels.js
// Every place is rendered offline for 24 s as the visitor would hear it, by the
// same engine and the same voices, with the city's walls, trees and people.
// Loudness follows ITU-R BS.1770 (K weighting, gated); "loudest" is the
// loudest 400 ms. "most" counts the channels at the fullest moment.
const {AthensAudioEngine}=await import('/src/core/athens_audio.js'),{take}=await import('/src/sound/render.js'),{room}=await import('/src/sound/rooms.js'),{weigh}=await import('/src/sound/dsp.js'),{placeById}=await import('/src/data/places.js'),{voices}=await import('/src/sound/voices.js');
const rate=48000,live=__AUDIO,ground=live.ground,store=new Map();
const sync=(id,i,hall,sr)=>{const k=hall??id+'/'+i;if(!store.has(k))store.set(k,hall?room(hall,sr):take(id,i));return store.get(k)};
const db=p=>p>1e-12?-.691+10*Math.log10(p):-120,one=v=>+v.toFixed(1);
function measure(b,skip=2){
  const from=Math.floor(skip*rate),ch=[0,1].map(i=>b.getChannelData(i).slice(from)),w=ch.map(c=>weigh(c,rate)),n=.4*rate|0,blocks=[];let peak=0,at=0;
  for(const c of ch)for(let i=0;i<c.length;i++){const s=Math.abs(c[i]);if(s>peak){peak=s;at=i/rate+skip}}
  for(let i=0;i+n<=w[0].length;i+=n>>2){let e=0;for(const c of w)for(let k=i;k<i+n;k++)e+=c[k]*c[k];blocks.push(e/n)}
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length,first=blocks.filter(p=>db(p)>-70),gate=first.length?db(mean(first))-10:0,kept=first.filter(p=>db(p)>gate);
  const quiet=blocks.slice().sort((a,b)=>a-b)[blocks.length/10|0];
  return {lufs:kept.length?one(db(mean(kept))):-99,loudest:one(db(Math.max(...blocks))),quietest:one(db(quiet)),peak:one(20*Math.log10(peak||1e-6)),at:one(at)};
}
async function render(seconds,step){
  const ctx=new OfflineAudioContext(2,seconds*rate,rate),a=new AthensAudioEngine();a.sync=sync;a.offline=true;a.ground=ground;a.coast=live.coast;a.surfaceAt=live.surfaceAt;a.world=live.world;
  a._initGraph(ctx.destination);const got=[],get=a.bank.get;a.bank.get=function(id,...o){got.push([ctx.currentTime,id]);return get.call(this,id,...o)};let most=0;const ms=[],go=t=>{const s=performance.now();step(a,t);ms.push(performance.now()-s);most=Math.max(most,a._scape.count())};
  for(let t=.1;t<seconds-.05;t+=.1)ctx.suspend(Math.round(t*rate/128)*128/rate).then(()=>{go(ctx.currentTime);return ctx.resume()});
  go(0);const b=await ctx.startRendering(),kind=a._scape.kind,heard=a.describe();a._scape.close();a.music.close();return {b,most,kind,heard,got};
}
const spots=globalThis.__spots??[['dipylon',17.6],['twelve-gods',10],['royal-stoa',9],['stoa-poikile',11],['hephaisteion',7],['theatre',11],['tripods',16],['propylaea',12],['parthenon',12],['erechtheion',23],['street-tombs',21],['ilissos',21],['mounichia',6],['kantharos',9],['zea',10],['twelve-gods',15,.8]];
const out={places:{}};let kept={};
for(const [id,hour,rain=0] of spots){
  const p=placeById.get(id);if(!p?.view)continue;const [x,z,yaw]=p.view,pos={x,y:ground(x,z)+1.7,z},dir={x:-Math.sin(yaw),y:0,z:-Math.cos(yaw)};
  const r=await render(24,a=>a.update(pos,dir,{solarHour:hour,rainIntensity:rain}));out.places[id+' '+hour+(rain?' rain':'')]={...measure(r.b),most:r.most,room:r.kind,heard:r.heard};{const m=out.places[id+' '+hour+(rain?' rain':'')];m.with=[...new Set(r.got.filter(g=>g[0]>m.at-.9&&g[0]<=m.at).map(g=>g[1]))].join(' ')}
}
{ // A run through the square, then a leap to the Acropolis at nightfall.
  let s=0;const r=await render(26,(a,t)=>{const [x,z]=t<14?[-440+t*5,-440]:[-60,-45],hour=t<20?10:22;a.update({x,y:ground(x,z)+1.7,z},{x:1,y:0,z:0},{solarHour:hour});if(t<14&&t-s>.33){s=t;a.playFootstep('stone',true)}});out.places['running, then the Acropolis']={...measure(r.b),most:r.most}}
return out;

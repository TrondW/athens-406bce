// The small sounds of things: silver, cloth, papyrus, wood, clay. Made in the
// browser from noise and a few partials, through the visitor's own volume.
// Each begins at once and is over before the hand has left the thing.
const live=a=>a?.ctx?.state==='running'&&!a.isMuted&&a._whiteBuf?a:null;
function rub(a,{at=0,long=.08,loud=.05,low=0,high=0,band=0,q=1,rise=.004}){
  const c=a.ctx,t=c.currentTime+at,s=c.createBufferSource(),g=c.createGain();s.buffer=a._whiteBuf;let n=s;
  for(const [type,hz] of [['highpass',high],['lowpass',low],['bandpass',band]])if(hz){const f=c.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=type==='bandpass'?q:.7;n.connect(f);n=f}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(loud,t+rise);g.gain.exponentialRampToValueAtTime(.0001,t+long);
  n.connect(g).connect(a._masterGain);s.start(t,Math.random()*1.5);s.stop(t+long+.02);
}
function ring(a,{at=0,long=.1,loud=.03,hz=400,to=hz,type='sine'}){
  const c=a.ctx,t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(hz,t);if(to!==hz)o.frequency.exponentialRampToValueAtTime(to,t+long);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(loud,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+long);o.connect(g).connect(a._masterGain);o.start(t);o.stop(t+long+.02);
}
// Silver is small and bright, and no two pieces are cut alike.
const silver=(a,at=0,big=1)=>{const k=(.94+Math.random()*.12)/Math.sqrt(big);for(const [hz,loud,long] of [[2870,.030,.095],[4310,.022,.07],[6230,.012,.045]])ring(a,{at,hz:hz*k,loud:loud*(.8+big*.2),long:long*(.8+big*.25)});rub(a,{at,long:.012,loud:.04,high:3000})};
const sounds={
  touch:a=>{rub(a,{long:.045,loud:.035,band:900,q:1.1});ring(a,{hz:190,to:120,long:.05,loud:.035,type:'triangle'})},
  coin:(a,o)=>silver(a,o?.at,o?.big),
  cloth:a=>rub(a,{long:.13,loud:.030,band:1500,q:.8,rise:.035}),
  papyrus:a=>{for(let i=0;i<4;i++)rub(a,{at:i*.021+Math.random()*.008,long:.03,loud:.030+Math.random()*.02,band:3000+Math.random()*1700,q:1.6})},
  pen:a=>{for(let i=0;i<3;i++)rub(a,{at:i*.055,long:.045,loud:.016,band:4200+i*300,q:3,rise:.012})},
  wood:a=>{ring(a,{hz:165,to:96,long:.09,loud:.12,type:'triangle'});rub(a,{long:.03,loud:.06,low:1200})},
  clay:a=>{ring(a,{hz:610,to:560,long:.085,loud:.05});ring(a,{hz:1430,long:.05,loud:.022});rub(a,{long:.018,loud:.05,band:2100})},
  metal:a=>{ring(a,{hz:1240,long:.1,loud:.03});ring(a,{hz:3380,long:.06,loud:.014})},
  // The watch goes round the wall with a hand bell.
  bell:a=>{for(let i=0;i<3;i++)for(const [hz,loud,long] of [[1180,.020,.7],[2790,.011,.45],[4420,.006,.25]])ring(a,{at:i*.42,hz,loud,long})},
  // For a closer look at the city (life/book): water in a cup, a stone let fall, a door, a flame.
  water:a=>{for(let i=0;i<9;i++){const hz=520+Math.random()*760;ring(a,{at:i*.05+Math.random()*.03,hz,to:hz*1.45,long:.05+Math.random()*.03,loud:.014+Math.random()*.010})}rub(a,{long:.5,loud:.012,band:1800,q:.6,rise:.12})},
  // A dry wreath that a hand has touched.
  leaves:a=>{for(let i=0;i<5;i++)rub(a,{at:.06+i*.05+Math.random()*.03,long:.06,loud:.010+Math.random()*.008,band:4600+Math.random()*2200,q:.9,rise:.015})},
  pebble:a=>{for(const [at,loud] of [[0,.07],[.11,.04],[.17,.02]]){ring(a,{at,hz:1750+Math.random()*300,long:.03,loud:loud*.5});rub(a,{at,long:.014,loud,band:2600})}},
  creak:a=>{for(let i=0;i<11;i++)ring(a,{at:i*.034+Math.random()*.012,hz:210+i*9,to:170,long:.026,loud:.022,type:'triangle'})},
  door:a=>{sounds.creak(a);ring(a,{at:.42,hz:120,to:62,long:.14,loud:.13,type:'triangle'});rub(a,{at:.42,long:.05,loud:.07,low:700})},
  fire:a=>{rub(a,{long:.5,loud:.020,low:900,rise:.1});for(let i=0;i<5;i++)rub(a,{at:Math.random()*.42,long:.012,loud:.04,high:2200})},
};
export const names=Object.keys(sounds);
export function cue(audio,name,o){const a=live(audio);if(!a)return false;try{sounds[name]?.(a,o)}catch{return false}return true}
/** Coins counted into the palm: one sound a coin, the whole sum in under 1.2 seconds. Returns the moments. */
export function count(audio,coins,tick=()=>{},wait=(f,ms)=>setTimeout(f,ms)){
  const all=[];for(const [k,big] of [['owl',2.4],['drachma',1.6],['half',1.2],['obol',1]])for(let i=0;i<(coins[k]??0);i++)all.push(big);
  const n=Math.min(all.length,9),gap=Math.min(.13,1.1/Math.max(1,n)),at=[];
  for(let i=0;i<n;i++){at.push(i*gap);cue(audio,'coin',{at:i*gap,big:all[i]});wait(()=>tick(),i*gap*1000)}
  return at;
}
/** What a thing sounds like when it is put down. */
export const matter=(id,kind)=>/^(jug|jar|cup|painted|lamp|oil|wine|honey|clay|olives)$/.test(id)?'clay':/^(wood|timber|basket|chest|bed|table|stool)/.test(id)?'wood':/^(chisel|knife)/.test(id)?'metal':/^(wool|cloak|ribbon|net|blanket)/.test(id)?'cloth':kind==='ware'?'clay':kind==='tool'?'wood':'cloth';

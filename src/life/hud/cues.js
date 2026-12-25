// The small sounds of things: silver, cloth, papyrus, wood, clay, water. The
// sounds themselves are made in src/sound/things.js; here stands how loud each
// one is and to which group of the mixing desk it belongs. docs/SOUND.md.
//
//   cue(audio,name)                     at hand, now
//   cue(audio,name,{at:.2})             after so many seconds
//   cue(audio,name,{at:[x,y,z]})        at a place in the city (far off: softer, duller, to its side)
//   cue(audio,name,{hard:.5,side:-.4})  half as hard, a little to the left
//
// Returns true if something will be heard. A name nobody knows is silence.
const page='interface',hand='things';
// name: [voice, loudness, group]
const sounds={
  // the interface: a wax tablet, struck silver, papyrus
  touch:['touch',-37,page],next:['ui-next',-36,page],choose:['ui-choose',-33,page],note:['ui-note',-32,page],act:['ui-act',-30,page],
  papyrus:['papyrus',-33,page],close:['papyrus-close',-34,page],pen:['pen',-37,page],coin:['coin',-31,page],
  // in the hand
  cloth:['cloth-near',-35,hand],wood:['wood',-29,hand],clay:['clay',-30,hand],metal:['metal',-32,hand],bell:['hand-bell',-31,hand],water:['water-cup',-31,hand],leaves:['leaves',-36,hand],
  pebble:['pebble',-31,hand],creak:['creak',-33,hand],door:['door-small',-28,hand],fire:['small-fire',-32,hand],
  // his body and other people's
  splash:['splash',-26,hand],wade:['wade',-31,hand],stroke:['stroke-water',-29,hand],jostle:['jostle',-28,hand],
  // jars that rock, fall, roll, break
  'jar-rock':['jar-rock',-31,hand],'jar-fall':['jar-fall',-26,hand],'jar-roll':['jar-roll',-31,hand],'jar-break-small':['jar-break-small',-25,hand],'jar-break-large':['jar-break-large',-22,hand],
  'coin-found':['coin-found',-29,hand],
};
export const names=Object.keys(sounds);
export function cue(audio,name,{at=0,big=1,hard=1,side=0,rate=1}={}){
  const s=Object.hasOwn(sounds,name)?sounds[name]:null;if(!s||!audio?.thing||!(hard>0))return false;let [id,db,group]=s;
  if(name==='coin'&&big>1.4){id='coin-big';db+=big>2?1:0}
  return !!audio.thing(id,{db:db+20*Math.log10(Math.min(1.5,hard)),group,side,rate,...(Array.isArray(at)?{at}:{delay:at})});
}
/** Coins counted into the palm: one sound a coin, the whole sum in under 1.2 seconds. Returns the moments. */
export function count(audio,coins,tick=()=>{},wait=(f,ms)=>setTimeout(f,ms)){
  const all=[];for(const [k,big] of [['owl',2.4],['drachma',1.6],['half',1.2],['obol',1]])for(let i=0;i<(coins[k]??0);i++)all.push(big);
  const n=Math.min(all.length,9),gap=Math.min(.13,1.1/Math.max(1,n)),at=[];
  for(let i=0;i<n;i++){at.push(i*gap);cue(audio,'coin',{at:i*gap,big:all[i]});wait(()=>tick(),i*gap*1000)}
  return at;
}
/** What a thing sounds like when it is put down. */
export const matter=(id,kind)=>/^(jug|jar|cup|painted|lamp|oil|wine|honey|clay|olives)$/.test(id)?'clay':/^(wood|timber|basket|chest|bed|table|stool)/.test(id)?'wood':/^(chisel|knife)/.test(id)?'metal':/^(wool|cloak|ribbon|net|blanket)/.test(id)?'cloth':kind==='ware'?'clay':kind==='tool'?'wood':'cloth';

// What the hands hear at work. The sounds are made in src/sound; a wheel, a
// fire or a stream goes on until it stops.
// name: [voice, loudness, more(k)]
const recipes={
  tick:['tick',-32,k=>({rate:.9+.2*(k??.5)})],chip:['chip',-27],
  // A hammer on bronze: the harder the metal has become, the higher it sings.
  bronze:['beaten-bronze',-26,(k=0)=>({rate:(430+520*k)/560})],
  dull:['dull',-28],hiss:['quench',-27],oar:['oar',-27],off:['oar-off',-26],
  // The piper gives the stroke.
  pipe:['pipe-note',-31,(k=0)=>({hz:[392,440,349,523][k%4],long:.24})],
  step:['step-wood-walk',-31],sack:['sack',-26],pebble:['pebble',-31],spill:['grain',-28],wood:['logs',-27],green:['green-wood',-28],vent:['vent',-27],crack:['crack',-26],creak:['creak',-31],
  drip:['drip',-34],dip:['slop',-31],cut:['cut-clay',-32],brush:['brush',-36],
  // Four sheds of the loom, four notes, and the sword that beats the weft up.
  shed:['warp-note',-29,(k=0)=>({hz:[196,247,294,370][k%4]*(k>3?2:1)})],
  loaf:['loaf',-30],peel:['peel',-31],good:['string-4',-30],end:['string-1',-31],
};
export function play(audio,name,k){
  const r=Object.hasOwn(recipes,name)?recipes[name]:null;if(!r||!audio?.thing)return;audio.thing(r[0],{db:r[1],...r[2]?.(k)});
  if(name==='shed')audio.thing('weft',{db:-30,delay:.14});if(name==='good')audio.thing('string-7',{db:-31,delay:.17});
}
// What goes on, by what it is; `low` only tells the old kinds apart.
const kinds={kiln:[-15,9],wheel:[-13,20],slip:[-9,3.4],trickle:[-9,4]};
/** A sound that goes on: a wheel, a fire, a stream. set(strength 0 to about .2, brightness in hertz) at any time. */
export function going(audio,{low=600,pink=true,id=!pink?low===1500?'slip':'trickle':low<220?'wheel':low<600?'kiln':'trickle'}={}){
  if(!audio?.sustain)return {set(){},stop(){}};
  const [db,open]=kinds[id]??[-13,8],s=audio.sustain(id,{group:'things',wide:.3,wet:.5});
  return {set(k,hz=low){s.set(k>.0012?db+20*Math.log10(k):-99,{tone:Math.min(16000,hz*open),tc:.12})},stop(){s.stop(.2)}};
}

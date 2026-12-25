// Small sounds that belong to one scene: a hinge, a hand on marble, oars and
// timber in the dark, a kiln. How they are made is in src/sound; here stands
// how loud they are and how they follow each other.
const rand=(a,b)=>a+Math.random()*(b-a);
// name: [voice, loudness]
const recipes={
  oar:['oar',-26],breath:['breath',-36],knock:['knock',-25],hinge0:['hinge0',-33],hinge1:['hinge1',-26],hinge2:['hinge2',-36],hand:['hand',-33],handdeep:['handdeep',-32],wood:['logs',-27],
  // Chaff leaving a basket; a bucket going under; must between the toes; a dry stick.
  toss:['toss',-29],gust:['gust',-28],dip:['bucket',-27],pourin:['pour-in',-29],slop:['slop',-30],squelch:['squelch',-28],snap:['snap',-28],vent:['vent',-27],
};
export function play(audio,name){const r=Object.hasOwn(recipes,name)?recipes[name]:null;if(r)audio?.thing?.(r[0],{db:r[1]})}
/** A goat, some way off to one side. side: -1 left to 1 right. */
export function bleat(audio,side=0,gain=.1){if(gain>0)audio?.thing?.('goat',{db:-27+20*Math.log10(gain/.1),side:Math.max(-1,Math.min(1,side))*.85,tone:2400+42000*gain,wet:1})}
/** The beach in the dark, under the first card. Returns a way to end it. */
export function sea(audio){
  if(!audio?.sustain)return ()=>{};
  const far=audio.sustain('surf',{group:'ambience',wide:.85,db:-37,tone:1500}),near=audio.again('wave',{group:'ambience',db:-29,spread:4,side:.6,tone:4200,gap:[-1.6,1.4],late:4});
  return ()=>{far.stop(3);near.stop(2.5)};
}
// First light at Zea. Small waves on shingle, gulls, an axe far off, and
// somebody who calls the same name again and again and gets no answer.
// near: 0 far from the water, 1 at its edge. Returns {update,stop}.
export function firstLight(audio){
  let t=0,wave=.6,gull=2.5,axe=7,call=5.5,on=true;const say=(id,o)=>audio.thing(id,{group:'ambience',late:1.5,...o});
  return {
    update(dt,near=1){
      if(!on||!audio?.ready||!audio.thing)return;t+=dt;
      if(t>wave){wave=t+rand(3.2,6.4);say('wave',{db:-37+9*near+rand(-4,1.5),side:rand(-.6,.6),rate:rand(.88,1.08),tone:1800+7500*near})}
      if(t>gull){gull=t+rand(4,12);say('gull',{db:rand(-41,-34),side:rand(-.8,.8),rate:rand(.94,1.06),tone:rand(3500,7000),wet:1.2})}
      if(t>axe){axe=t+rand(9,18);for(let i=0,n=2+Math.floor(Math.random()*4),at=0;i<n;i++){say('axe',{db:-39+rand(-2,1),side:.6,tone:2600,wet:1.3,delay:at,group:'voices'});at+=rand(.86,1.06)}}
      if(t>call){call=t+rand(10.5,14);say('caller',{db:-35,side:-.45,tone:2700,wet:1.6,group:'voices'})}
    },
    stop(){on=false}
  };
}
// A hill full of men: a murmur that never quite stops, and what it becomes.
// Really many throats: src/sound/people.js. k: 0 silence, .1 low talk, .6 a roar.
export function crowd(audio){
  if(!audio?.sustain)return {level(){},stop(){}};
  const men=audio.sustain('assembly',{group:'voices',wide:.8}),close=audio.sustain('benches',{group:'voices',wide:.5});let was=0;
  return {
    level(k){const db=k>.004?-14.5+20*Math.log10(k):-99,tone=1500+9000*Math.min(1,k*1.6),tc=k>.3?.45:.8;men.set(db,{tone,tc});close.set(k>.05?db-6:-99,{tone:tone*1.2,tc});if(k>=.5&&was<.5)audio.thing('roar',{group:'voices',db:Math.min(-22,db),late:.6});was=k},
    stop(){men.stop(.9);close.stop(.9)}
  };
}
/** Singing behind other people's walls, some way off. Returns a way to end it. */
export function singing(audio){
  if(!audio?.again)return ()=>{};
  const a=audio.again('singing',{group:'voices',db:-33,side:.35,tone:950,wet:1.4,gap:[.8,3.6],late:4});return ()=>a.stop(1.2);
}

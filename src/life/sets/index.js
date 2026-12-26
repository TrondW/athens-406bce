// The set pieces of books two and three, put up when the story comes near and
// taken away behind it: the jury on its benches, the men in the street, the
// line with the buckets, the old temple on fire, the chorus in the theatre.
// The city's plan, plots and days stay as they are.
import {court,courtYaw,benches} from '../court/place.js';
import {blocks} from '../court/stone.js';
import {homeAt,homeYaw} from '../../world/home-site.js';
import {theatre} from '../../game/pack-three.js';
import {around,neighbours} from '../grain/meeting.js';
import {around as queue,waiting} from '../grain/queue.js';
import {around as barber,waiting as shaved} from '../grain/shave.js';
import {around as comedy,audience,moods as house,loud as noise,glad} from '../grain/play.js';
export const setWorks={
  Court:()=>import('../court/work.js').then(m=>m.default),
  ...Object.fromEntries([['Chain','chain'],['Steps','steps'],['Costumes','costumes'],['Jugs','jugs']].map(([k,f])=>[k,()=>import('./'+f+'.js').then(m=>m.default)])),
};
const grain=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
export const stage=(x,z)=>{const c=Math.cos(theatre.yaw),s=Math.sin(theatre.yaw);return [theatre.x+x*c+z*s,theatre.z-x*s+z*c]};
const PIT=61.1;   // the floor of the court
const row=(pts,gap)=>{const out=[];let rest=0;for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],l=Math.hypot(c-a,d-b);for(let s=rest;s<l;s+=gap)out.push([a+(c-a)*s/l,b+(d-b)*s/l,Math.atan2(c-a,d-b)]);rest=(gap-(l-rest)%gap)%gap}return out};
/** Where the buckets go: from the Klepsydra round the foot of the rock to the ramp, and over the top to the fire. */
export const lines={spring:[[-174.5,-77],[-179,-72],[-184,-67],[-188,-61],[-190,-55]],top:[[-78,-44.2],[-66,-44.2],[-55.6,-43.6]]};
/** Twenty-four in the dancing-place: three rows, and the place that is left for him. */
export const dancers=(()=>{const out=[];for(let r=0;r<3;r++)for(let i=0;i<8;i++){const own=r===1&&i===2;out.push({u:(i-3.5)*1.25,v:2.8-r*1.7,own,late:r===1&&i===3})}return out})();
const line=(list,seed)=>list.map(([x,z,yaw],i)=>({x:x+(grain(i,seed)-.5)*.3,z:z+(grain(i,seed+1)-.5)*.3,yaw:yaw+(i%2?1:-1)*(1.1+.5*grain(i,seed+2)),act:i%3===1?'pour':i%3?'draw':'handUp',who:{sex:i%5===3?'women':'men',dress:'tunic',age:'adult'},things:i%2?['hand-bucket']:[]}));
const busy={line:(m,r)=>[m.i%3===1?'pour':r<.5?'draw':'treadHips',0],still:(m,r)=>[r<.5?'idle':'hip',0]};
const crowds={
  court:{quest:'b2-court',from:'cloak',to:'lost',at:court(9,9),r:95,clear:[...court(9,8),10.5],sound:.05,mood:'murmur',
    plan:()=>benches().map(([x,z,up,yaw],i)=>({x,z,y:PIT+up,yaw,act:'sit'})).filter((_,i)=>grain(i,3)<.97)},
  street:{quest:'b3-steps',from:'count',to:'speech',at:homeAt(0,2),r:80,sound:0,mood:'still',clear:[...homeAt(-1,1.6),7.5],
    plan:()=>{const out=[];for(let r=0;r<2;r++)for(let i=0;i<7;i++){const u=-5.5+i*1.55,v=.8+r*1.5;if(r?i===3:i===0)continue;const [x,z]=homeAt(u,v);out.push({x,z,yaw:homeYaw(Math.PI/2),act:'idle',who:{sex:'men',dress:'tunic',age:'adult'},things:[]})}return out}},
  // Benches across a lane: nobody comes through it until they are gone.
  benches:{quest:'w-meet',from:'bench',to:'dusk',at:around.at,r:60,sound:0,mood:'still',clear:[...around.at,4],plan:()=>[]},
  meeting:{quest:'w-meet',from:'meet',to:'in',at:around.at,r:70,sound:0,mood:'here',clear:[...around.at,around.r],plan:neighbours},
  // The same for the winter: the benches while it gets dark, and then the whole street on them.
  rows:{quest:'w-frogs',from:'dusk',to:'dusk',at:comedy.at,r:60,sound:0,mood:'still',clear:[...comedy.at,5.2],plan:()=>[]},
  play:{quest:'w-frogs',from:'play',to:'play',at:comedy.at,r:70,sound:noise.here,mood:'here',clear:[...comedy.at,comedy.r],plan:audience},
  queue:{quest:'g-rumour',from:'dear',to:'dear',at:queue.at,r:80,sound:.03,mood:'here',clear:[...queue.at,queue.r],plan:waiting},
  barber:{quest:'w-word',from:'news',to:'chair',at:barber.at,r:80,sound:0,mood:'here',clear:[...barber.at,barber.r],plan:shaved},
  spring:{quest:'b2-temple',from:'spring',to:'up',at:[-181,-67],r:130,sound:.10,mood:'line',plan:()=>line(row(lines.spring,1.55),21)},
  top:{quest:'b2-temple',from:'spring',to:'last',at:[-66,-42],r:210,sound:.20,mood:'line',plan:()=>line(row(lines.top,1.6),31).filter(a=>Math.hypot(a.x+62,a.z+39)>1.6)},
  dawn:{quest:'b2-temple',from:'dawn',to:'dawn',at:[-66,-34],r:120,sound:.04,mood:'rest',
    plan:()=>Array.from({length:26},(_,i)=>{const a=grain(i,5)*6.28,r=4+7*Math.sqrt(grain(i,6)),x=-70+Math.cos(a)*r*1.5,z=-35+Math.sin(a)*r*.6;return {x,z,yaw:Math.atan2(-46-x,-44-z)+(grain(i,7)-.5),act:'ground',who:{sex:i%4===1?'women':'men',dress:'tunic',age:'adult'},things:[]}}).filter(a=>Math.hypot(a.x+60,a.z+33)>2.4&&Math.hypot(a.x+58,a.z+31.5)>2.2)},
  chorus:{quest:'b3-lenaia',from:'go',to:'place',at:stage(0,3),r:110,sound:0,mood:'stand',clear:[...stage(0,1),6.0],
    plan:()=>dancers.filter(d=>!d.own).map(d=>{const [x,z]=stage(d.u,d.v);return {x,z,y:null,yaw:theatre.yaw,act:'idle',who:{sex:'men',dress:'tunic',age:'adult',cloth:0xd9cba6,border:0x6b4a34},things:[],late:d.late}})},
};
const moods={
  benches:{},rows:{},play:house,meeting:{here:m=>[m.a.act,0]},queue:{here:m=>[m.a.act,0]},barber:{here:m=>[m.a.act,0]},
  street:busy,spring:busy,top:busy,dawn:{rest:(m,r)=>[r<.8?'ground':'groundHand',0]},
  chorus:{stand:()=>['idle',0],dance:(m,r)=>['tread',0],open:()=>['folded',0],close:()=>['folded',0]},
};
export const sets={
  id:'sets',up:new Map(),blaze:null,
  /** The occasion that is standing now, if it is. */
  crowd(id){return this.up.get(id)??null},
  /** Something in a talk that all of them hear: they laugh, or nobody does. */
  stir(mood){
    const c=this.up.get('play');if(!c||!house[mood])return;c.set(mood,mood==='laugh'?.45:.9);c.hear(noise[mood]);c.glad=glad[mood]??0;
    if(mood==='laugh')import('./crowd.js').then(m=>m.laughter(this.life?.host.audio)).catch(()=>{});
  },
  start(life){this.life=life;this.stop();
    // The two stones in the court are ground to stand on, not air.
    {const w=life.host.xp?.walker;if(life.host.world&&w)w.treads=blocks(PIT)}
    const G=life.host.world&&life.host.ground,y=G?G(...stage(0,4)):0,at=(x,h,z)=>{const [a,b]=stage(x,z);return [a,y+h,b]};
    // Seen from the dancing-place the seats rise on the side of v, the stage stands on the other.
    this.views={wide:[at(.4,3.2,-8.5),at(0,3.4,14),58,.01],seats:[at(0,2.2,3.4),at(3,5.4,18),44,2.6],line:[at(-7.4,1.7,4.6),at(1.6,1.0,.8),46,2.8],gull:[at(1.2,1.6,-4.4),at(-1.5,8.5,16),50,3.0],front:[at(4.2,1.6,5.6),at(-1.0,1.3,.6),46,3.0],gap:[at(-1.9,2.6,5.6),at(-1.9,.9,.8),44,3.2]}},
  stop(){for(const c of this.up.values())c.end();this.up.clear();this.blaze?.show(null);this.things?.clear();const w=this.life?.host.xp?.walker;if(w)w.treads=null},
  notice(p,life){
    if(!life.host.world)return;const Q=life.host.quests;
    for(const [id,d] of Object.entries(crowds)){
      const q=Q.byId?.get(d.quest),s=q&&Q.state.step[q.id]!==undefined&&!Q.done(q.id)?Q.step(q):null,i=s?q.steps.indexOf(s):-1,on=i>=0&&i>=q.steps.findIndex(x=>x.id===d.from)&&i<=q.steps.findIndex(x=>x.id===d.to),near=Math.hypot(p.x-d.at[0],p.z-d.at[1])<d.r*(this.up.has(id)?1.25:1);
      if(on&&near&&!this.up.has(id)&&!this.making){this.making=id;import('./crowd.js').then(({Crowd,jury})=>{if(this.making!==id||!life.on)return;const c=new Crowd(life.host,{id:'set-'+id,plan:d.plan(),moods:id==='court'?jury:moods[id],sound:d.sound,clear:d.clear});c.set(d.mood);this.up.set(id,c)}).catch(e=>console.error('[sets]',e)).finally(()=>{this.making=null})}
      else if((!on||!near)&&this.up.has(id)){this.up.get(id).end();this.up.delete(id)}
    }
    // Small things that belong to one step: the heap, the board, the table, four bowls.
    if(this.things||!this.loading){if(!this.things){this.loading=true;import('./things.js').then(({Things})=>{this.things=new Things(life.host)}).catch(e=>console.error('[sets] things',e))}else this.things.notice(p,Q)}
    // The fire is lit when he wakes, and gone when the night is over.
    const q=Q.byId?.get('b2-temple'),s=q&&Q.state.step[q.id]!==undefined&&!Q.done(q.id)?Q.step(q)?.id:null,k=!s?null:s==='dawn'?2:['wind','last'].includes(s)?1:Q.state.step[q.id]===0&&life.host.hour()>5&&life.host.hour()<22?null:0;
    if(k!==(this.fire??null)){this.fire=k;if(k!==null&&!this.blaze&&!this.lighting){this.lighting=true;import('./blaze.js').then(({Blaze})=>{if(life.on){this.blaze=new Blaze(life.host);this.blaze.show(this.fire)}}).catch(e=>console.error('[sets] fire',e)).finally(()=>{this.lighting=false})}else this.blaze?.show(k)}
    // That night does not end before the fire does.
    if(s&&!['wake','dawn'].includes(s)){const h=life.host.hour();if(h>3.4&&h<9)life.host.setHour(3.2)}
  },
  update(dt,life){for(const c of this.up.values())c.update(dt);if(this.blaze?.on){const w=life.host.xp?.walker?.worldPos;if(w)this.blaze.update(dt,w)}},
  /** The people in the theatre belong to the town. For the play they do what a full house does. */
  seats(mood){
    const all=this.life?.host.folk??[],[x,z]=stage(0,8);if(!this.sound&&mood!=='end')import('../../game/story-sounds.js').then(m=>{if(this.loud!==undefined)this.sound=m.crowd(this.life.host.audio);this.sound?.level(this.loud)});
    this.loud={still:.03,laugh:.34,warm:.26}[mood]??0;this.sound?.level(this.loud);if(mood==='end'){this.sound?.stop();this.sound=null;this.loud=undefined}
    if(mood==='laugh')import('./crowd.js').then(m=>m.laughter(this.life.host.audio));
    for(const [i,p] of all.entries()){if(!p.post?.show||Math.hypot(p.x-x,p.z-z)>60||!/^sit/.test(p.act))continue;const r=grain(i,this.loud*9+1),act=mood==='laugh'?(r<.5?'sitCheer':r<.8?'sitLean':'sitTalk'):mood==='warm'?(r<.45?'sitCheer':'sitLean'):r<.4?'sit':r<.7?'sitClasp':'sitChin';if(act!==p.act){p.was=p.act;p.wasTime=p.time;p.act=act;p.time=r*4;p.mix=1}p.fidget=4+9*r}
  },
};

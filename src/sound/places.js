// Where sounds live. Fixed ones stand beside what makes them: the stalls,
// wells, stables and doors of src/city/public-places.js, the workshops, the
// harbours. Who stands behind which door is invented (conjectural).
//
//   at     x, z, height above ground      reach  metres at which it is dropped
//   db     loudness three metres away, LUFS over the loudest 400 ms.
//          Talk is -27: nothing is set by ear, everything by this scale.
//   say    voices from voices.js          every  seconds of rest between phrases
//   when   hour → may it sound            muffle 0..1, already behind a wall
//   way    how it is played, see soundscape.js: once (default), loop, team, bout,
//          crew, call, spell (for a while, then rest), turn (people in talk)
import {publicPlaces} from '../city/public-places.js';
import {cityPlan} from '../city/city-plan.js';
import {ATTIC_PORTS} from '../geo/attic-coast.js';
import {dice} from './dsp.js';

export const day=x=>x>6.5&&x<18.8,early=x=>x>4&&x<8.5,evening=x=>x>16.5&&x<21,dark=x=>x<5||x>20.2,light=x=>x>5.4&&x<20,cool=x=>x>5&&x<10.5||x>16.5&&x<19.6;
const people={group:'voices',people:true},beasts={group:'voices',animals:true},wild={group:'ambience',animals:true};

const known=[
  // Smiths worked round the Hephaisteion (Agora XIV, 188-191).
  {id:'bronze',text:'Hammering on bronze',...people,at:[-497,-425,1],reach:130,db:-26,when:day,say:['bronze'],way:'team',team:2,beat:[.36,.52],every:[2,8]},
  {id:'bronze-2',text:'Hammering on bronze',...people,at:[-512,-398,1],reach:120,db:-28,when:day,say:['bronze'],way:'team',team:1,beat:[.5,.7],every:[4,14]},
  // Marble workers south-west of the square (Young, Hesperia 20, 1951).
  {id:'marble',text:'Chisels on marble',...people,at:[-489,-203,1],reach:85,db:-27,when:day,say:['chisel'],way:'team',team:3,beat:[.17,.25],every:[1,5]},
  {id:'marble-2',text:'Chisels on marble',...people,at:[-497,-214,1],reach:80,db:-29,when:day,say:['chisel'],way:'team',team:2,beat:[.2,.3],every:[2,7]},
  // Work on the Erechtheion went on until 406 (IG I3 474-479).
  {id:'erechtheion-masons',text:'Fluting a column',...people,at:[-13.6,-57.9,1.4],reach:75,db:-29,when:day,say:['chisel'],way:'team',team:2,beat:[.24,.34],every:[3,12]},
  {id:'shipwright',text:'Mallets on ship’s timber',...people,at:[-6675,3838,2],reach:190,db:-25,when:day,say:['mallet'],way:'team',team:3,beat:[.5,.75],every:[1.5,6]},
  {id:'ship-saw',text:'A saw in ship’s timber',...people,at:[-6690,3822,1.4],reach:80,db:-30,when:day,say:['saw'],every:[2,11]},
  {id:'seller',text:'A stallholder calling',...people,at:[-331,-441,1.6],reach:85,db:-25,when:day,say:['hawker'],every:[8,22]},
  {id:'seller-2',text:'A stallholder calling',...people,at:[-309,-409,1.6],reach:85,db:-26,when:day,say:['hawker'],every:[11,30]},
  {id:'agora-crowd',text:'The crowd in the square',...people,at:[-345,-440,1.6],reach:210,db:-31,near:26,when:day,say:['market'],way:'loop',busy:true},
  {id:'tripods-talk',text:'People talking',...people,at:[214,54,1.5],reach:40,db:-28,when:day,say:['talk-man','talk-woman'],every:[1,5]},
  {id:'money',text:'Coins on a table',...people,at:[-338,-452,1],reach:16,db:-33,when:day,say:['coins'],every:[3,14]},
  {id:'aulos',text:'A double pipe, rehearsing',...people,at:[165,128,3],reach:170,db:-28,when:x=>x>8&&x<18.5,say:['piper'],every:[9,30]},
  {id:'chorus',text:'A chorus practising',...people,at:[152,121,1.6],reach:190,db:-26,when:x=>x>8.5&&x<12||x>16&&x<18.5,say:['chorus'],every:[7,20]},
  {id:'lyre',text:'Someone tuning a lyre',...people,at:[236,46,1.2],reach:50,db:-30,when:x=>x>9&&x<21,say:['tuning'],every:[5,18]},
  // Beside the tethered kids of src/living/market-goats.js.
  ...[[-360,-473.6,.6],[215.5,59.3,.6]].flatMap((at,i)=>[
    {id:'goats-'+i,text:'Goat bells',...beasts,at,reach:60,db:-32,when:x=>x>6&&x<19.5,say:['bell'],way:'bout',bout:[1,4],every:[1.5,6]},
    {id:'kids-'+i,text:'A kid bleating',...beasts,at,reach:60,db:-31,when:x=>x>6&&x<19.5,say:['goat'],every:[7,26]}]),
  {id:'doves',text:'Doves',...wild,at:[-465,-456,9],reach:75,db:-33,when:light,say:['doves'],every:[3,12]},
  {id:'doves-2',text:'Doves',...wild,at:[-8,-12,12],reach:75,db:-34,when:light,say:['doves','doves','wings'],every:[5,18]},
  // The little owl of the coins nested on the rock.
  {id:'owl',text:'A little owl',...wild,at:[-52,-52,7],reach:270,db:-27,when:dark,say:['little-owl'],every:[7,22]},
  {id:'frogs',text:'Frogs in the reeds',...wild,at:[596,474,.2],reach:130,db:-28,when:x=>x>18.8||x<5.4,say:['frogs'],way:'bout',bout:[1,3],every:[.6,5]},
  {id:'frogs-2',text:'Frogs in the reeds',...wild,at:[-1035,-1010,.2],reach:110,db:-30,when:x=>x>18.8||x<5.4,say:['frogs'],way:'bout',bout:[1,3],every:[1,7]},
  // Water under stone.
  {id:'enneakrounos',text:'Water from the spouts',...wild,animals:false,at:[-255.84,-275.25,1],reach:48,db:-29,when:()=>true,say:['fountain'],way:'loop'},
  {id:'klepsydra',text:'Water dripping in the spring house',...wild,animals:false,at:[-183,-86,-1],reach:26,db:-32,when:()=>true,say:['drip'],every:[.5,2.6]},
];
/** Places that the walls around the listener cannot tell us about: x, z, radius, room.
 *  The great buildings are in halls.js. */
export const spaces=[
  [-183,-86,5,'cistern'],[95,130,60,'hill'],[-790,60,60,'hill'],[-335,-430,70,'square'],
];
const oneOf=(r,rows)=>{let u=r();for(const x of rows)if((u-=x[0])<0)return x;return null};

/** The fires that stand in the city (findFires in night-lights.js) as sounds. Flames and
 *  coals of one altar or kiln are one fire to the ear. An oil lamp makes no sound. */
export function hearths(fires,near=3.5){
  const heaps=[];
  for(const f of fires.filter(f=>f.power>.5).sort((a,b)=>b.power-a.power)){
    const o=heaps.find(o=>Math.hypot(o.x-f.x,o.z-f.z)<near&&Math.abs(o.y-f.y)<3);
    if(o)o.sum+=f.power*.3;else heaps.push({x:f.x,y:f.y,z:f.z,sum:f.power});
  }
  return heaps.map(({x,y,z,sum})=>{const k=Math.min(3,sum);
    return {id:'hearth/'+Math.round(x*2)+','+Math.round(z*2)+','+Math.round(y),text:'A fire crackling',group:'ambience',fire:true,at:[x,z,0],y,reach:11+1.4*k,db:-36+10*Math.log10(k),when:()=>true,say:['fire'],way:'loop'}});
}

let cached;
/** All of them at once, for tests and tools. */
export function emitters(){if(!cached){const g=gather();while(!g.next().done);}return cached}
/** The same in small helpings, so that no frame has to wait for four thousand doors. */
export function* gather(){
  if(cached)return cached;
  const out=known.slice(),p=publicPlaces(),plan=cityPlan(),mid=l=>[l.reduce((s,o)=>s+o.x,0)/l.length,l.reduce((s,o)=>s+o.z,0)/l.length];
  const by=(list,key)=>{const m=new Map();for(const o of list)(m.get(o[key])??m.set(o[key],[]).get(o[key])).push(o);return m};
  for(const [id,list] of by(p.stalls,'place')){
    const [x,z]=mid(list),r=dice('market'+id);
    out.push({id:'market-'+id,text:'A small market',...people,at:[x,z,1.5],reach:75,near:9,db:-32,when:day,say:['murmur'],way:'loop',busy:true});
    for(const [i,o] of [r.of(list),r.of(list)].entries())out.push({id:`call-${id}-${i}`,text:'A stallholder calling',...people,at:[o.x,o.z,1.6],reach:70,db:-26,when:day,say:['hawker'],every:[10,34]});
    for(const o of list.filter(o=>['potter','lamps','birdCages'].includes(o.trade)).filter((_,i)=>i%5===0))
      out.push(o.trade==='birdCages'?{id:`cage-${id}-${o.x|0}-${o.z|0}`,text:'Birds in a cage',...wild,at:[o.x,o.z,1.2],reach:26,db:-34,when:light,say:['sparrows'],every:[1,5]}:
        {id:`ware-${id}-${o.x|0}-${o.z|0}`,text:'Pots set down',...people,at:[o.x,o.z,1],reach:18,db:-33,when:day,say:['pots'],every:[4,18]});
  }
  plan.squares.filter(s=>s.use==='well').forEach((s,i)=>{
    const x=s.polygon.reduce((a,p)=>a+p[0],0)/s.polygon.length,z=s.polygon.reduce((a,p)=>a+p[1],0)/s.polygon.length;
    out.push({id:'well-'+i,text:'Drawing water at the well',...people,at:[x,z,1],reach:42,db:-30,when:cool,say:['windlass','pour'],every:[3,14]},
      {id:'well-talk-'+i,text:'Women talking at the well',...people,at:[x+1.5,z+1,1.5],reach:34,db:-29,when:cool,say:['talk-woman','talk-woman','laugh-woman'],every:[1.5,8]});
  });
  p.stables.forEach((s,i)=>out.push({id:'stable-'+i,text:'A donkey braying',...beasts,at:[s.x,s.z,1.2],reach:240,db:-26,when:x=>x>5&&x<20,say:['donkey'],every:[60,190]},
    {id:'stable-ox-'+i,text:'An ox lowing',...beasts,at:[s.x+2,s.z,1.2],reach:120,db:-29,when:x=>x>5&&x<20,say:['ox','snort'],every:[25,80]},
    {id:'stable-hens-'+i,text:'Hens',...beasts,at:[s.x-2,s.z,.4],reach:38,db:-32,when:light,say:['hens'],every:[2,10]}));
  for(const c of p.crafts){const id=`${c.trade}-${c.x|0}-${c.z|0}`;
    if(c.trade==='pigs')out.push({id,text:'Pigs',...beasts,at:[c.x,c.z,.5],reach:36,db:-30,when:light,say:['pigs'],every:[2,11]});
    else if(c.trade==='wrestling')out.push({id,text:'Wrestlers on the sand',...people,at:[c.x,c.z,1],reach:40,db:-30,when:x=>x>7&&x<11.5||x>16&&x<19,say:['land','step-sand-run','talk-man'],every:[1.5,6]});
    else if(c.trade==='barber'||c.trade==='wineShop')out.push({id,text:'Talk at the '+(c.trade==='barber'?'barber’s':'wine shop'),...people,at:[c.x,c.z,1.4],reach:32,db:-29,when:c.trade==='barber'?day:x=>x>10&&x<21.5,say:['talk-man','talk-man','laugh-man'],every:[1.5,7]})}
  yield;p.gardens.forEach((g,i)=>{if(dice('bees'+i)()<.11)out.push({id:'bees-'+i,text:'Bees',...wild,at:[g.x,g.z,.5],reach:13,db:-38,when:x=>x>7.5&&x<18.5,say:['bees'],way:'loop'})});
  // Behind the house doors.
  for(const [i,d] of p.doors.entries()){
    if(i%60===0)yield;
    const r=dice('door/'+i),back=2.6,x=d.x-Math.sin(d.yaw)*back,z=d.z-Math.cos(d.yaw)*back,put=(id,text,o)=>out.push({id:id+'-'+i,text,at:[x,z,2],muffle:.45,...o});
    const k=oneOf(r,[[.030,'quern'],[.036,'loom'],[.016,'baby'],[.020,'song'],[.032,'hens'],[.026,'pots'],[.026,'talk'],[.018,'children'],[.018,'fire'],[.018,'dog'],[.013,'cock'],[.010,'mortar']])?.[1];
    if(k==='quern')put(k,'Grain on the quern',{...people,reach:24,db:-32,when:x=>x>4.6&&x<9||x>15.5&&x<18.5,say:['quern'],way:'spell',spell:[12,45],every:[4,20],edge:[.05,.25]});
    else if(k==='loom')put(k,'A loom',{...people,reach:24,db:-32,when:x=>x>8&&x<18.5,say:['loom'],every:[.3,1.6]});
    else if(k==='baby')put(k,'A baby crying',{...people,reach:44,db:-28,when:()=>true,say:['baby'],every:[9,70]});
    else if(k==='song')put(k,'A woman humming',{...people,reach:26,db:-32,when:x=>x>7&&x<20.5,say:['work-song'],every:[3,20]});
    else if(k==='hens')put(k,'Hens in a yard',{...beasts,reach:30,db:-33,when:light,say:['hens'],every:[2,12]});
    else if(k==='pots')put(k,'Someone moving pots',{...people,reach:20,db:-34,when:x=>x>5.5&&x<21,say:['pots','pour'],every:[5,25]});
    else if(k==='talk')put(k,'Voices in a house',{...people,reach:28,db:-31,when:x=>x>6&&x<22.5,say:r()<.5?['talk-man','talk-woman']:['talk-woman','talk-child','laugh-woman'],every:[1,8]});
    else if(k==='children')put(k,'Children playing',{...people,reach:44,db:-28,when:x=>x>7&&x<12.5||x>16&&x<20,say:['children'],every:[2,14]});
    else if(k==='fire')put(k,'An oven burning',{...people,fire:true,reach:15,db:-35,when:x=>x>4&&x<8||x>16&&x<19.5,say:['fire'],way:'loop'});
    else if(k==='mortar')put(k,'Pestle and mortar',{...people,reach:24,db:-31,when:x=>x>9&&x<12||x>16&&x<19,say:['mortar'],way:'team',team:1,beat:[.5,.7],every:[2,9]});
    else if(k==='dog')put(k,'A dog barking',{...beasts,muffle:.2,reach:240,db:-24,when:dark,say:['dog'],way:'call',tribe:'dogs',bout:[2,6],every:[35,160]});
    else if(k==='cock')put(k,'A cock crowing',{...beasts,muffle:.1,reach:300,db:-25,when:x=>x>3.9&&x<7.6,say:['cock'],way:'call',tribe:'cocks',bout:[1,1],every:[18,75]});
  }
  // Galleys at practice: strokes and the piper who keeps them, then rest.
  const oars=(id,x,z,text)=>out.push({id,text,...people,at:[x,z,1.5],reach:460,near:10,db:-24,when:x=>x>6.5&&x<18.8,say:['stroke','oars'],way:'crew',every:[70,200]});
  oars('crew-zea',ATTIC_PORTS.zea.mouth[0],ATTIC_PORTS.zea.mouth[1]+40,'Oars, and the piper who keeps the stroke');
  oars('crew-mounichia',ATTIC_PORTS.mounichia.mouth[0]+60,ATTIC_PORTS.mounichia.mouth[1]+60,'Oars, and the piper who keeps the stroke');
  for(const id of ['zea','mounichia','kantharos']){const [x,z]=ATTIC_PORTS[id].viewpoint;out.push({id:'rope-'+id,text:'Ropes and timber creaking',...wild,animals:false,at:[x+9,z+7,2],reach:60,db:-34,when:()=>true,say:['rope'],every:[2,10]})}
  return cached=out;
}

// People at work on the land outside the walls: the first days of the vintage
// beside the road to Piraeus, and an olive orchard weeks before its harvest.
//
// Read in translation (theoi.com, Perseus), all but the vases: pickers, treaders and a drying floor side
// by side (Odyssey 7.122-126); the boy who sings the Linos song to a lyre
// among them, baskets carried along the one path (Iliad 18.561-572); grapes laid
// out in the sun for ten days before the wine is drawn (Hesiod, Works and Days
// 611-614); from memory only:
// treaders who hold on to ropes or a pole, and a man who treads in a basket on
// a spouted tray, on Attic black-figure vases; hoeing round olives between the
// ploughings. A speaker has heard that many citizen women went out to the grape
// picking when times were bad (Demosthenes 57.45, read): 406 was such a time.
// Conjectural: who these people are, how many, and where each one stands. The
// places themselves come from the plans of the two plots, never from here.
import {vintagePoint,floor,trays,jars,drying,lane,workers,vines,platform} from '../world/vintage-plan.js';
import {grovePoint,cistern,press,breaches,ploughed,greatGrove,groveLocal} from '../world/great-grove-plan.js';
import {ANCIENT_ROADS} from '../city/athens_master_plan.js';
import {RNG} from '../core/rng.js';

/** A spot on a plot, and the way somebody there faces: toward (u1,v1). */
const spot=(point,u,v,u1,v1)=>{const [x,z]=point(u,v),[a,b]=point(u1,v1);return {x,z,yaw:Math.atan2(a-x,b-z)}};
const V=(u,v,u1,v1)=>spot(vintagePoint,u,v,u1,v1),G=(u,v,u1,v1)=>spot(grovePoint,u,v,u1,v1);
const via=(point,...list)=>list.map(([u,v])=>point(u,v));
// Work clothes: wool as it grew on the sheep, light to dark, and old dyes that the sun has eaten.
const wool=[0xd9cfb6,0x9a8f80,0xc7b48f,0xa7705a,0xe2dac6,0x8b939a,0xb99a68,0x7c6a55,0xcfc3a6,0xa0a184],edging=[0x5b2333,0x3f4a55,0x4c3420,0xd8ccb0,0x7a4a30];
let turnOf=0;
const hand=(sex,age,more={})=>{const n=turnOf++;return {sex,age,cloth:wool[n*3%wool.length],border:edging[n%edging.length],...(sex==='women'?{cap:true}:{dress:'tunic',bare:true}),...more}};
const straw={wears:['strawHat']},felt={wears:['pilos']};
const post=(when,people)=>({x:people[0].x,z:people[0].z,when,talk:false,people});
const lone=(when,m)=>post(when,[m]);

export function vintagePosts(){
  turnOf=0;
  const out=[],rng=new RNG('field-work/vintage'),fruit=vines().filter(v=>v.fruit),used=new Set();
  const crew=[hand('men','adult',straw),hand('women','adult',straw),hand('men','youth'),hand('men','elder',straw),hand('women','adult'),hand('men','adult',felt),
    hand('women','elder',straw),hand('men','youth',straw),hand('men','adult',straw),hand('women','adult',straw)];
  // A picker works along a row from vine to vine and then walks back.
  for(const [i,w] of workers.filter(w=>w.role==='picker').entries()){
    const row=fruit.filter(v=>!used.has(v)&&Math.abs(v.v-w.v)<1.5).sort((a,b)=>Math.abs(a.u-w.u)-Math.abs(b.u-w.u)).slice(0,4).sort((a,b)=>a.u-b.u);
    if(!row.length)continue;row.forEach(v=>used.add(v));
    const side=i%2?1:-1,stops=row.map(v=>({...V(v.u,v.v+side*.66,v.u,v.v),act:'pick',things:['hook','bunch','groundBasket'],wait:[26+rng.range(0,14),60],take:['hand-basket']}));
    // Once in a while the back needs a rest.
    if(i%3===0)stops.push({...V(row[0].u-.5,row[0].v+side*.95,floor.u,floor.v),act:'hip',things:[],wait:[7,14]});
    out.push(lone('work',{...stops[0],who:crew[i%crew.length],round:stops,pace:rng.range(.62,.80)}));
  }
  // Two on the floor, each with a hand on one of the ropes that hang there.
  const reach=.42,rope=[[-.15,-.7],[-.15,.5]].map(([a,b])=>[floor.u+a,floor.v+b]);
  out.push(post('work',[
    {...V(rope[0][0]-reach,rope[0][1],rope[0][0],rope[0][1]),act:'tread',who:hand('men','adult',{shod:false}),trusted:true,lift:.62},
    {...V(rope[1][0]+reach,rope[1][1],rope[1][0],rope[1][1]),act:'tread',who:hand('men','youth',{shod:false}),trusted:true,lift:.62}]));
  // One in the basket on the tray, fists on the hips.
  const turn=.35,tu=trays.u-.12*Math.cos(turn),tv=trays.v+.12*Math.sin(turn);
  out.push(lone('work',{...V(tu,tv,floor.u,floor.v),act:'treadHips',who:hand('men','youth',{shod:false}),trusted:true,lift:.80}));
  // Full baskets go down the lane to the floor and come back empty.
  const edge=lane-1.1,down=[[edge,56],[edge,31],[86,28.6]],up=[...down].reverse();
  for(const [i,who] of [hand('men','adult'),hand('men','youth',straw)].entries()){
    const v=60+i*5,u=lane-3.2+i*6.4,load={...V(u,v,u+(i?4:-4),v),act:'standR',things:['groundBasket'],wait:[14,26],gait:'shoulder',take:['shoulderBasket'],via:via(vintagePoint,[edge+i*2.2,v],...down.map(([a,b])=>[a+(a===edge?i*2.2:0),b]))};
    const tip={...V(floor.u-.6+i*.9,floor.v+2.35,floor.u-.6+i*.9,floor.v),act:'tip',things:['tipBasket'],wait:[6,6.5],gait:'walk',take:['hand-basket'],via:via(vintagePoint,...up.map(([a,b])=>[a+(a===edge?i*2.2:0),b]),[edge+i*2.2,v])};
    out.push(lone('work',{...load,who,round:[load,tip],pace:.86}));
  }
  // Must from the tank to the jars under the reed roof.
  {const tank={...V(floor.u+4.75,floor.v+.45,floor.u+3.15,floor.v+.45),act:'turnOver',things:[],wait:[8,12],gait:'shoulder',take:['amphora']},
    fill={...V(jars.u-1.3,jars.v-.95,jars.u-1.3,jars.v),act:'pour',things:['tipJar'],wait:[6,6.4],gait:'walk',take:['hand-jug']};
    out.push(lone('work',{...tank,who:hand('men','adult',{shod:false}),round:[tank,fill],pace:.8}))}
  // The mats are gone over, bunch by bunch.
  for(const [i,who] of [hand('women','elder',straw),hand('women','adult')].entries()){
    const a=drying.u[0]+4+i*9,v=(drying.v[0]+drying.v[1])/2,stops=[0,1,2,3].map(k=>({...V(a+k*1.6,v+(i?.4:-.4),a+k*1.6,v+(i?4:-4)),act:k===2?'hip':'turnOver',things:[],wait:k===2?[6,11]:[18,34]}));
    out.push(lone('work',{...stops[0],who,round:stops,pace:.6}));
  }
  // The old master in the shade of the jar roof, and the boy with the lyre.
  out.push(lone('rest',{...V(jars.u+2.6,jars.v-1.0,floor.u,floor.v),act:'lean',who:{sex:'men',age:'elder',dress:'himation'},things:['staff']}));
  const boy=workers.find(w=>w.role==='boy with a lyre'),watch=workers.find(w=>w.role==='watcher');
  out.push(lone('work',{...V(boy.u,boy.v,floor.u+4,floor.v),act:'lyre',sit:true,trusted:true,who:{sex:'men',age:'youth',dress:'tunic'},things:['stool','lyre']}));
  out.push(lone('work',{...V(watch.u,watch.v,platform.u,60),act:'peer',trusted:true,lift:watch.raised,who:hand('men','youth',straw)}));
  // A boy and a mule with panniers between the rows and the yard.
  {const top={...V(lane+.4,66,lane+.4,40),act:'stand',things:[],wait:[24,40]},yard={...V(lane-.6,31,lane-.6,20),act:'hip',things:[],wait:[24,40]};
    top.via=via(vintagePoint,[lane+.4,50]);yard.via=via(vintagePoint,[lane-2,29.5],[lane+.6,28.6],[lane+.9,34],[lane+.4,60]);
    out.push(lone('work',{...yard,who:hand('men','youth',straw),round:[yard,top],pace:.74,herd:['pack']}))}
  // Noon: water goes round in the shade, and somebody sleeps behind the jars.
  out.push(post('noon',[
    {...V(jars.u-3.0,jars.v+1.9,jars.u-1.8,jars.v+2.5),act:'drink',who:hand('men','adult',straw),things:['cup']},
    {...V(jars.u-1.7,jars.v+1.8,jars.u-3,jars.v+2.0),act:'stand',who:hand('women','adult'),things:['hand-jug']},
    {...V(jars.u-2.2,jars.v+3.2,jars.u-2.3,jars.v+1.8),act:'idle',who:hand('men','elder')}]));
  out.push(lone('noon',{...V(jars.u+.9,jars.v+2.0,jars.u+4,jars.v+2.1),act:'sleep',trusted:true,who:hand('men','adult'),things:['faceHat']}));
  return out;
}

export function orchardPosts(){
  turnOf=4;
  const out=[],trees=greatGrove().trees.filter(t=>t.orchard&&t.kind!=='stump').map(t=>{const [u,v]=groveLocal(t.x,t.z);return {...t,u,v}});
  // Hoeing the circle round a tree, a step at a time.
  const crew=[hand('men','adult',straw),hand('men','elder',felt),hand('men','youth',straw)];
  for(const [i,p] of ploughed.entries()){
    const mid=lane+(i===0?-22:26),t=trees.filter(t=>Math.abs(t.v-p.v)<6).sort((a,b)=>Math.abs(a.u-mid)-Math.abs(b.u-mid))[0];if(!t)continue;
    const stops=[0,1,2,3].map(k=>{const a=1.1*k+i*1.7,r=2.0;return {...G(t.u+Math.cos(a)*r,t.v+Math.sin(a)*r,t.u,t.v),act:k===3?'standR':'hoe',things:['mattock'],wait:k===3?[6,12]:[26,48],take:['mattock']}});
    for(const s of stops)if(s.act!=='hoe')s.things=[];
    out.push(lone('work',{...stops[0],who:crew[i%3],round:stops,pace:.6}));
  }
  // The gap in the wall nearest the way in is being closed.
  {const [u,v]=breaches[0],s=u<lane?1:-1;
    out.push(post('work',[{...G(u+s*1.5,v+.92,u+s*1.5,v),act:'setStone',who:hand('men','adult'),things:['fieldStone','stoneHeap'],trusted:true},
      {...G(u+s*3.3,v+1.5,u+s*1.5,v+.3),act:'hip',who:hand('men','youth',straw)}]))}
  // Water at the cistern: one draws, one waits.
  out.push(post('work',[{...G(cistern.u-.1,cistern.v+1.24,cistern.u-.1,cistern.v),act:'draw',who:hand('men','adult',straw),things:['wellRope'],trusted:true},
    {...G(cistern.u+1.7,cistern.v+1.7,cistern.u,cistern.v+1),act:'standR',who:hand('women','adult'),things:['hand-jug']}]));
  // The owner and his tenant look at the press before it is wanted.
  out.push({...post('rest',[{...G(press.u+press.w/2+2.6,press.v-.6,press.u+press.w/2+3.6,press.v+.1),act:'lean',who:{sex:'men',age:'elder',dress:'himation'},things:['staff']},
    {...G(press.u+press.w/2+3.8,press.v+.2,press.u+press.w/2+2.6,press.v-.5),act:'idle',who:hand('men','adult',felt)}]),talk:true});
  {const t=trees.filter(t=>!t.sacred&&Math.abs(t.v-cistern.v)>5).sort((a,b)=>Math.hypot(a.u-cistern.u,a.v-cistern.v)-Math.hypot(b.u-cistern.u,b.v-cistern.v))[0];
    if(t)out.push(lone('noon',{...G(t.u+1.5,t.v+.5,t.u+4,t.v+1),act:'sleep',trusted:true,who:hand('men','adult'),things:['faceHat']}))}
  return out;
}
/** A mule train outside the Dipylon: up the road, a halt before the gate, out again. */
export function trainPosts(){
  const road=Object.values(ANCIENT_ROADS).find(r=>r.pts[0][0]===-678&&r.pts[1][0]<-678&&r.width>12)?.pts;if(!road)return [];
  const [a,b]=road,l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=[(b[0]-a[0])/l,(b[1]-a[1])/l],on=(d,s)=>[a[0]+t[0]*d-t[1]*s,a[1]+t[1]*d+t[0]*s];
  const near={...spot((d,s)=>on(d,s),52,3.4,20,3.4),act:'hip',things:[],wait:[45,80],via:via(on,[46,3.2],[44,0],[46,-3.2],[52,-3.6])},far={...spot((d,s)=>on(d,s),150,-3.6,190,-3.6),act:'standR',things:[],wait:[8,16],via:via(on,[156,-3.2],[158,0],[156,3.2],[150,3.4])};
  return [lone('work',{...near,who:hand('men','adult',felt),round:[near,far],pace:.88,herd:['mule','pack','mule']}),
    post('work',[{...spot((d,s)=>on(d,s),50.4,5.3,52,3.6),act:'idle',who:hand('men','elder',straw)}])];
}
// The grapes are cut and trodden from mid September to the first rains.
export const fieldPosts=()=>[...vintagePosts().map(g=>({...g,days:[244,284]})),...orchardPosts(),...trainPosts()];

/** A flock on the open slope below the Pnyx, towards the city, and dogs in the shade: only where the ground is free. */
export function hillBeasts(){
  const r=new RNG('field-work/hill goats'),out=[];
  for(let i=0;i<11;i++){const a=i*2.4,d=3+3.6*Math.sqrt(i);out.push([i%4===1?'goat_standing':'goat_grazing',-534+Math.cos(a)*d+r.range(-1,1),-27+Math.sin(a)*d+r.range(-1,1),r.range(-2.2,.6)])}
  return out;
}

/** Animals that stay put: [id,x,z,yaw]. The goat is outside the wall, where it may look at the vines. */
export function fieldBeasts(){
  const w=workers.find(w=>w.role==='donkey with panniers'),at=(id,s)=>[id,s.x,s.z,s.yaw];
  return [at('donkey_laden',V(w.u+.6,w.v,w.u+.6,w.v-5)),at('goat_grazing',V(47,3.6,42,6)),at('goat_standing',V(44.4,2.6,42,9)),
    at('dog_resting',V(jars.u+3.3,jars.v+.95,jars.u,jars.v+3)),[...at('donkey_standing',G(cistern.u-3.6,cistern.v+.6,cistern.u-2.5,cistern.v+.2)),17,{lies:true}],at('dog_resting',G(press.u+press.w/2+.9,press.v-2.6,press.u+8,press.v))];
}

// The Klepsydra spring house and the Paved Court below the north-west corner of
// the Acropolis, about 460 BCE. A. W. Parsons, "Klepsydra and the Paved Court of
// the Pythion", Hesperia 12 (1943), pp. 191-267. Page notes and what is ours:
// docs/coordination/KLEPSYDRA-EVIDENCE-20261222.md.
// Plan positions are read off fig. 30, whose scale gives 69.5 units to a metre.
// The place on the hill comes from fig. 36, fitted to the base of Agrippa's
// monument, the temple of Nike, the north-west building and the three caves.
const unit=69.5,q=(x,y)=>[x/unit,y/unit];
export const origin=[-177.48,-84.96];
// Ground at the two entrances. The report gives no height above the sea.
export const level=114.5;
export const heights={
  platform:level-2.28,               // eight low steps down (p. 220, fig. 33)
  court:level-2.25,                  // p. 226
  basin:level-2.28-4.19,             // 7.925 m below the coping (p. 212)
  water:level-2.28-.9,               // the ancient line, above today's (p. 223, figs. 32-35)
  parapet:.9,coping:.35,              // orthostates just under 0.90 m (p. 222)
};
const turn=Math.atan2(90,622),C=Math.cos(turn),S=Math.sin(turn),corner=q(576,1413);
export const turnSpring=turn;
// Spring house frame: e runs east and s south from the inner corner by the stair.
export const spring=(e,s)=>[corner[0]+e*C+s*S,corner[1]-e*S+s*C];
export const inSpring=(u,v)=>{const a=u-corner[0],b=v-corner[1];return [a*C-b*S,a*S+b*C]};
export const house={
  platform:{e:[0,2.23],s:[0,5.72]},landing:{e:[2.23,4.25],s:[-.85,1.33]},
  basin:{e:[2.23,4.5],s:[1.4,5.72]},
  stair:{e:[.3,2.55],s:[-.85,0],risers:8},
  north:{e:[-4.2,4.8],s:[-2.35,-.85]},
  west:{e:[-.6,0],s:[0,6.1]},       // set back in its three upper courses
  parapet:{e:[-1.6,-1.1],s:[0,6.1]},
  terrace:{e:[-3.05,-.6],s:[-.85,6.1]},
  posts:[[-.28,.9],[-.32,2.54],[-.33,4.2],[1.18,-1.14],[2.87,-1.14]],
  beams:[2.42,4.42],inlets:[2.1,4.28,5.0,5.5],
};
export const court={
  northWall:{from:q(270,960),to:q(1427,328),thick:2},
  eastWall:{from:q(1427,328),to:q(1769,1032),thick:.95},
  westLine:[q(270,960),q(98,1313)],
  // The first and the last riser, north end then south end.
  steps:{top:[q(410,1037),q(328,1287)],foot:[q(545,965),q(478,1268)],count:7},
  floor:[q(545,965),q(1405,501),q(1702,1103),q(1290,1240),q(905,1290),q(478,1268)],
  // The paving runs in under the foot of the cliff.
  paving:[q(545,965),q(1405,501),q(1725,1150),q(1300,1290),q(905,1335),q(478,1268)],
  threshold:[q(270,960),q(410,1037),q(328,1290),q(98,1313)],
  socket:q(893,1192),
};
// Ground opened in the drawn terrain, in two convex pieces on the plan.
export const openings=[
  [q(270,960),q(1427,328),[22.6,4.5],[28.2,11.2],[30.9,14.8],[27.6,19.6],[15.0,22.2],[7.0,19.8]],
  [q(270,960),[8.5,14.0],[15.0,20.6],[14.9,29.0],[1.9,30.0],[-2.6,23.0],[.2,17.0]],
];
export const world=([u,v])=>[u+origin[0],v+origin[1]];
export const klepsydraHoles=()=>openings.map(p=>p.map(world));
// Paving, stairs and rock floor, where nothing may grow.
export const klepsydraGround=()=>[
  [q(270,960),q(1427,328),q(1769,1032),q(1290,1300),q(893,1400),spring(4.6,6.2),spring(-3.1,6.2),spring(-3.1,-1)].map(world)];

export const within=(p,u,v)=>{
  let sign=0;
  for(let i=0;i<p.length;i++){
    const [a,b]=p[i],[c,d]=p[(i+1)%p.length],k=(c-a)*(v-b)-(d-b)*(u-a);
    if(Math.abs(k)<1e-9)continue;
    if(sign&&k>0!==sign>0)return false;
    sign=k;
  }
  return true;
};
export const riser=i=>[0,1].map(k=>court.steps.top[k].map((c,j)=>c+(court.steps.foot[k][j]-c)*i/(court.steps.count-1)));
const past=([a,b],u,v)=>(b[0]-a[0])*(v-a[1])-(b[1]-a[1])*(u-a[0])<=0;
const box=(r,e,s,pad=0)=>e>=r.e[0]-pad&&e<=r.e[1]+pad&&s>=r.s[0]-pad&&s<=r.s[1]+pad;

// The floor under a walker, or null where the hill itself carries.
export function klepsydraFloor(x,z){
  const u=x-origin[0],v=z-origin[1];
  if(u<-1||u>27||v<3||v>27)return null;
  const [e,s]=inSpring(u,v),{stair}=house;
  if(box(stair,e,s)){
    const run=(stair.e[1]-stair.e[0])/(stair.risers-1);
    return level-(Math.min(stair.risers-1,Math.floor((e-stair.e[0])/run))+1)*2.28/stair.risers;
  }
  if(box(house.platform,e,s)||box(house.landing,e,s)||box(house.basin,e,s))return heights.platform;
  if(box(house.terrace,e,s)||e>=-.6&&e<=.3&&s>=-.85&&s<0)return level;
  if(within(court.floor,u,v)||within([...riser(0),...riser(6).toReversed()],u,v)){
    let k=0;
    while(k<court.steps.count&&past(riser(k),u,v))k++;
    return level-k*2.25/court.steps.count;
  }
  if(within(court.threshold,u,v))return level;
  return null;
}
// Metres from the opened ground, zero inside it.
export function klepsydraDistance(x,z){
  const u=x-origin[0],v=z-origin[1];let best=Infinity;
  for(const p of openings){
    if(within(p,u,v))return 0;
    p.forEach(([a,b],i)=>{const [c,d]=p[(i+1)%p.length],l=(c-a)**2+(d-b)**2,t=Math.max(0,Math.min(1,((u-a)*(c-a)+(v-b)*(d-b))/l));
      best=Math.min(best,Math.hypot(u-a-(c-a)*t,v-b-(d-b)*t))});
  }
  return best;
}

// Old fields along the roads outside the wall: low walls of cleared stone, heaps
// where the plough turned stones up, and a footpath from the road to a shade
// tree or a lean-to. wayside-land.js builds them; hill-herbs.js sows the weeds.
//
// Read: Solon's distances for trees, five feet from a neighbour, nine for olive
// and fig (Plutarch, Solon 23). Conjectural: every field, wall, heap and path.
import {distToPolylineWithTangent,queryNearestRoad} from '../city/athens_master_plan.js';
import {RNG} from '../core/rng.js';

// [middle x, z, yaw, length, depth]. Yaw follows the nearest road.
const seats=[
  ['northeast',460,-1020,.719,62,40,'fig'],['melitides',-940,660,-1.543,62,40,'hut'],['eriai',-610,-950,2.1,62,40,'almond'],
  ['south-gate',-110,570,-1.853,62,40,'fig'],['lyceum',610,-410,.229,62,40,'hut'],['ilissos',720,220,-1.499,62,40,'pear'],
  ['peiraic',-1050,-500,-2.955,62,40,'fig'],['phaleron',130,580,-2.128,62,40,'pear'],['acharnai',190,-1120,1.736,62,40,'hut'],
  ['itonian',410,480,-.95,62,40,'almond'],['olympieion',620,130,.313,62,40,'fig'],['sacred-way',-830,-740,2.729,62,40,'pear'],
  ['diomeia',520,-310,.03,62,40,'hut'],
];
export const fieldPoint=({at:[x,z],c,s},u,v)=>[x+c*u+s*v,z-s*u+c*v];
export const fieldLocal=({at:[a,b],c,s},x,z)=>[c*(x-a)-s*(z-b),s*(x-a)+c*(z-b)];
export const fields=seats.map(([id,x,z,yaw,w,d,end])=>{
  const f={id,at:[x,z],yaw,w,d,end,c:Math.cos(yaw),s:Math.sin(yaw)},r=new RNG('wayside/'+id),road=v=>queryNearestRoad(...fieldPoint(f,0,v)).dist;
  // v points away from the road.
  if(road(d/2)<road(-d/2)){f.yaw+=Math.PI;f.c=-f.c;f.s=-f.s}
  const U=w/2-3,V=d/2-3,g=f.gate=r.range(-.55,.35)*U,near=queryNearestRoad(...fieldPoint(f,g,-V)),gap=near.clearance;
  f.goal=[g+r.range(10,16),V-6.5];
  // The path leaves the road, passes the gap in the front wall and bends to the goal.
  f.path=[[g-2.5,-V-gap-.4],[g-.6,-V-1.5],[g+.4,-V+5],[g+3.5,-2],[f.goal[0]-2.6,f.goal[1]-1.4]];
  f.walls=[[[-U,-V],[g-1.6,-V]],[[g+1.6,-V],[U*r.range(.5,1),-V]],[[-U,-V],[-U,V]],[[-U,V],[U*r.range(.2,.9),V]]];
  if(r.chance(.6))f.walls.push([[U,V*r.range(-.4,.1)],[U,V]]);
  f.breaches=f.walls.flatMap(([[a,b],[p,q]])=>Math.hypot(p-a,q-b)>16?[[a+(p-a)*r.range(.25,.8),b+(q-b)*r.range(.25,.8)]]:[]).map(([u,v],i)=>[u,v,i]);
  f.heaps=[[-U+3.2,V-3,r.range(1.5,2.1)],[U-3,-V*r.range(.1,.7),r.range(1.1,1.7)],[g+r.range(4,7),-V+2.2,r.range(.8,1.2)]];
  return f;
});
const line=f=>f.world??=f.path.map(([u,v])=>fieldPoint(f,u,v));
export const onFieldPath=(f,x,z,pad=0)=>distToPolylineWithTangent(x,z,line(f)).dist<.55+pad;
/** The field whose wall, heap, path or shelter stands here. */
export function onFieldWork(x,z,pad=0){
  for(const f of fields){
    if(Math.abs(x-f.at[0])+Math.abs(z-f.at[1])>95)continue;
    if(onFieldPath(f,x,z,pad))return f;
    const [u,v]=fieldLocal(f,x,z);
    if(Math.abs(u)>f.w/2+pad||Math.abs(v)>f.d/2+pad)continue;
    if(f.heaps.some(([a,b,r])=>Math.hypot(u-a,v-b)<r+pad)||f.end==='hut'&&Math.hypot(u-f.goal[0],v-f.goal[1])<2.6+pad)return f;
    if(f.walls.some(([a,b])=>distToPolylineWithTangent(u,v,[a,b]).dist<.38+pad))return f;
  }
}
export const waysideSward=(x,z)=>onFieldWork(x,z,.05)?0:undefined;
/** Shade trees, set by athens_flora.js. */
export const waysideTrees=()=>fields.filter(f=>f.end!=='hut').map((f,i)=>{const [x,z]=fieldPoint(f,...f.goal);return {x,z,kind:f.end,scale:.92+.05*(i%4)}});
/** Capers on the heaps, squill and dry weeds in their lee. */
export function waysideTufts(){
  const out=[];
  for(const f of fields){const r=new RNG('wayside tufts/'+f.id);for(const [u,v,s] of f.heaps)for(let i=0;i<7;i++){const a=r.range(0,6.283),d=s*(i<2?r.range(.5,.8):r.range(1.05,1.5)),[x,z]=fieldPoint(f,u+d*Math.cos(a),v+d*Math.sin(a));out.push({x,z,kind:i<2?'caper':r.pick(['squill','fennel','thistle']),yaw:a,size:i<2?r.range(1.1,1.6):r.range(.8,1.15),lift:i<2?.62*s*(1-(d/s)**2):0})}}
  return out;
}

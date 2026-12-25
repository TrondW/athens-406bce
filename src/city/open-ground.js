// The open strips between the houses, each with a use: where they stand, what is
// solid in them, the paths people wear to them, their trees, people and animals.
// The spots are found by tools/open-ground.mjs and are conjectural.
import {openGround} from '../data/open-ground.js';
import {atticaGround} from '../world/attica-ground.js';
import {openSizes,openSolids,openTrees} from '../world/open-ground-kit.js';

/** How far such a place, leaned as public-places.js leans it, stands off the ground at the worst point of its floor. */
export function offGround({x,z,yaw,w,d}){
  const g=(a,b)=>atticaGround(x+a,z+b),c=Math.cos(yaw),s=Math.sin(yaw),p=(g(1.5,0)-g(-1.5,0))/3,q=(g(0,1.5)-g(0,-1.5))/3,h=g(0,0);let worst=0;
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const u=w*i/3,v=d*j/3,a=c*u+s*v,b=c*v-s*u;worst=Math.max(worst,Math.abs(h+p*a+q*b-g(a,b)))}
  return worst;
}
const at=(o,u,v)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return [o.x+c*u+s*v,o.z-s*u+c*v]};
const small=new Set(['wood','hives','play','dump']);
let places;
export const openPlaces=()=>places??=openGround.flatMap((row,i)=>{if(!row)return [];const [use,x,z,yaw,a,b]=row;
  const [w,d]=openSizes[use],kind=`open/${use}/${i%2}`;
  return [{id:'open-ground-'+i,use,x,z,yaw,w,d,v:i%2,i,kind,light:kind+'/far',turn:small.has(use)?14:20,near:small.has(use)?46:68,lean:1,...a!==undefined&&{way:[a,b]}}];
});
/** Solid parts as boxes: a fence is a fence, not the whole plot. */
export const openGroundSolids=()=>openPlaces().flatMap(o=>openSolids[o.use](o.v).map(([u,v,w,d,h],j)=>{const [x,z]=at(o,u,v);return {id:o.id+'-'+j,x,z,yaw:o.yaw,w,d,h}}));
/** Trodden ground, [x, z, radius]: the place itself and the path to it from the street. */
export function openGroundWear(){
  const out=[];
  for(const o of openPlaces()){
    const r=o.use==='garden'||o.use==='orchard'?1.6:Math.min(o.w,o.d)+.9,n=Math.max(1,Math.round(o.w/o.d));
    for(let i=0;i<n;i++)out.push([...at(o,n>1?(i-(n-1)/2)*2*o.w/n:0,o.use==='garden'||o.use==='orchard'?o.d+.6:0),r]);
    if(!o.way)continue;
    const [a,b]=at(o,o.use==='garden'?2.15:0,o.d+.3),l=Math.hypot(o.way[0]-a,o.way[1]-b),k=Math.ceil(l/1.1);
    // Feet do not go quite straight.
    for(let i=0;i<=k;i++){const t=i/k,s=.5*Math.sin(t*Math.PI)*Math.sin(o.i*1.7),q=l||1;out.push([a+(o.way[0]-a)*t+(o.way[1]-b)/q*s,b+(o.way[1]-b)*t-(o.way[0]-a)/q*s,1.15])}
  }
  return out;
}
/** Fruit trees of the small orchards: library species, set in their watering rings. */
export const openGroundTrees=()=>openPlaces().filter(o=>o.use==='orchard').flatMap(o=>openTrees[o.v].map(([u,v],j)=>{const [x,z]=at(o,u,v);return {x,z,kind:j?'pomegranate':'fig',seed:o.id+'/'+j}}));

const who=(sex,age,more={})=>({sex,age,...more}),slave={dress:'tunic',bare:true};
const man=(o,u,v,a,b,act,look,things=[])=>{const [x,z]=at(o,u,v),[p,q]=at(o,a,b);return {x,z,yaw:Math.atan2(p-x,q-z),act,who:look,things,room:.25}};
const people={
  play:o=>[...[0,1,2].slice(0,2+o.i%2).map(i=>{const a=.5+i*2.1;return man(o,.62*Math.sin(a),.1+.62*Math.cos(a),0,.1,'squat',who(i===1&&o.i%3===0?'women':'men','child',{dress:'tunic'}),i?[]:['bones'])}),
    ...o.i%3===1?[man(o,1.1,-.35,0,.2,'hip',who('men','youth',{dress:'tunic'}))]:[]],
  washing:o=>o.i%3?[man(o,.3,1.45,.3,.8,'knead',who('women','adult',{cap:true})),...o.i%2?[man(o,1.3,.15,2.1,.6,'standR',who('women','youth'),['hand-basket'])]:[]]:[],
  building:o=>o.i%3?[man(o,.35,1.35,.35,.5,'chisel',who('men','adult',{...slave,wears:['pilos']}),['mallet','chisel']),...o.i%2?[man(o,-.7,1.9,.3,.9,'hip',who('men','youth',slave))]:[]]:[],
  garden:o=>o.i%3?[man(o,2.2,1.6,1.1,1.0,'hoe',who('men',o.i%2?'adult':'elder',{...slave,wears:['strawHat']}),['mattock'])]:[],
  drying:o=>o.i%2?[man(o,.3,.55,-1.4,-1.2,'standR',who('men','youth',slave))]:[],
  pen:o=>o.i%4===1?[man(o,.4,3.5,.3,0,'lean',who('men','youth',{...slave,wears:['strawHat']}),['staff'])]:[],
};
/** Who is at work there. The persons and their number are conjectural. */
export const openGroundPosts=()=>openPlaces().flatMap(o=>{
  const list=people[o.use]?.(o)??[];if(!list.length)return [];
  return [{x:list[0].x,z:list[0].z,when:o.use==='play'?'rest':'work',talk:false,people:list}];
});
/** Animals that stay there: goats in a pen, a dog by the rubbish. */
export const openGroundBeasts=()=>openPlaces().flatMap(o=>{
  const put=(id,u,v,yaw,more={})=>[id,...at(o,u,v),o.yaw+yaw,o.i*3.1+u,more];
  if(o.use==='pen')return [put('goat_standing',-1.2,.2,.8),put('goat_grazing',.6,.9,-1.7),put('goat_grazing',-2.3,1.2,2.4),...o.i%2?[put('goat_standing',2.2,.6,-2.6,{lies:true})]:[]];
  if(o.use==='dump'&&o.i%3)return [put(o.i%2?'dog_standing':'dog_resting',1.5,.95,-2.2)];
  return [];
});

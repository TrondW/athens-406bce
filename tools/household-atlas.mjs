// Produce inspectable neighbourhood relationships separately from the
// archaeological register. A shop pitch is not an excavated address.
import {serviceGroups,serviceRoutes} from './household-routes.mjs';
import * as routes from '../src/city/residential-paths.js';
import {frontagePlan} from '../src/city/frontage-life.js';
import {lifePlacement} from '../src/city/household-life.js';
import {addHouseholdWater} from '../src/city/household-water.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {Group} from 'three/webgpu';

export const roleText={
  home:['Courtyard household','Domestic access takes priority. Visitors stop at a threshold before the inner court.'],
  well:['Water court','Leave standing room at the well and a route back to neighbouring homes with filled jars. The supply is hypothetical.'],
  shrine:['Local shrine','Residents need standing space for offerings, a clear approach and room to pass without entering the enclosure.'],
  pottery:['Pottery work','Proximity to a firing yard lets unfired pots travel a short distance. Drying needs open space away from foot traffic.'],
  smith:['Metalworking','The industrial quarter offers workshop neighbours and access to water. Fuel, heat and slag need separation from food preparation.'],
  leather:['Leather goods','Cutting and stitching suit a light workshop. Tanning and its water demands would require separate evidence.'],
  stone:['Stonework','A workshop among stoneworkers can share delivery space and labour. Masonry waste needs room at the yard margin.'],
  grain:['Grain seller','Sacks and measures can reach the lane without entering the family court. Keep the stock dry and off the road.'],
  bread:['Bread seller','An oven, a water source and a customer-facing threshold support the sale of bread.'],
  produce:['Produce seller','A street entrance gives customers short access to perishable stock. Leave a clear passage for carrying baskets.'],
  wine:['Wine seller','Jars need sheltered storage behind a street-facing counter and a clear route for carriers.'],
  textiles:['Textile work','Fibre preparation and weaving can share protected domestic space. A street counter is optional.'],
  retail:['Small shop','A street-facing room can serve customers without opening the private court. Its merchandise is unknown.'],
  oven:['Household oven','A household shares a small oven and a fuel store. There is no assumed public counter.'],
};
export const activityText={food:'Food preparation',bake:'Hand grinding',play:'Child’s toy',study:'Writing exercise',
  weave:'Loom work',worship:'Household offering',pot:'Child’s commode',store:'Water storage',wash:'Basin and water jar',draw:'Court well'};
export function householdAtlas(layout){
  const {lots}=layout;
  const key=([x,z])=>x.toFixed(3)+','+z.toFixed(3),lengths=new Map();
  function join(p,n){
    const id=key(p);
    lengths.set(id,Math.min(n,lengths.get(id)??Infinity));
  }
  routes.routedCenters.forEach((p,i)=>join(p,routes.routeLengths[i]));
  routes.directCenters.forEach((p,i)=>join(p,routes.directLengths?.[i]??0));
  const blocked=new Set(routes.blockedCenters.map(key)),gaps=new Set(routes.unservedCenters.map(key));
  const counters=new Set(frontagePlan(lots,{...layout,atticaGround}).map(item=>item.id));
  const fixtures=new Set();
  const group=new Group();
  addHouseholdWater(group,lots,{atticaGround,accepted:fixtures});
  for(const m of group.children){m.geometry.dispose();m.material.dispose()}
  const network={},walking=serviceRoutes(lots,layout,network);
  const approaches=new Map(routes.plotAccess.map(a=>[key(a.center),a]));
  const services=serviceGroups.map(
    roles=>lots.flatMap((l,i)=>roles.includes(l.role)?[i]:[]));
  function nearest(h,ids){
    let index=-1,min=Infinity;
    for(const i of ids){
      const b=lots[i].house;
      const d=(h.x-b.x)**2+(h.z-b.z)**2;
      if(d<min){min=d;index=i}
    }
    return [index,Math.round(Math.sqrt(min))];
  }
  // Context within sight of each plot. This records proximity only.
  const neighbors=lots.map(({house:h},i)=>{
    const list=[];
    for(let j=0;j<lots.length;j++){
      if(i===j)continue;
      const b=lots[j].house,ds=(h.x-b.x)**2+(h.z-b.z)**2;
      if(ds<=28**2)list.push([j,Math.round(Math.sqrt(ds))]);
    }
    return list.sort((a,b)=>a[1]-b[1]).slice(0,4);
  });
  return {roleText,activityText,network,neighbors,parcels:lots.map((l,i)=>{
    const {id,house:h,role,district,activity,water,access}=l;
    const k=key([h.x,h.z]),approach=approaches.get(k);
    const route=blocked.has(k)?-2:gaps.has(k)?-1:lengths.get(k)??null;
    return [id,district,role,Math.round(l.area),access.street,access.gap==null?null:Math.round(access.gap),
      access.public,route,activity&&lifePlacement(l,atticaGround)?activity:fixtures.has(id)?water:null,
      counters.has(id),services.map(list=>nearest(h,list)),Math.round(l.kiln),approach?.type,approach?.reason,walking[i],k];
  })};
}

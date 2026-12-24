// The house as plain arrays, to hand from the worker to the page: every mesh with
// its name, its arrays, its bounds, and the few marks that the city reads.

/** low: heights of the soil around the plot, as home-plot.js took them ('x,z' → height). */
export function packHome(raise,plan,low={}){
  const ground=(x,z)=>low[x.toFixed(2)+','+z.toFixed(2)]??0,g=raise({...plan,ground,bare:true});let step;do step=g.next();while(!step.done);
  const root=step.value,meshes=[],send=new Set();
  const list=a=>{if(!a)return null;send.add(a.array.buffer);return [a.array,a.itemSize,a.normalized]};
  root.traverse(o=>{
    if(!o.isMesh)return;const q=o.geometry;q.computeBoundingSphere();const {center:c,radius}=q.boundingSphere,data={};
    for(const [k,v] of Object.entries(o.userData))if(v===null||typeof v!=='object'&&typeof v!=='function')data[k]=v;
    meshes.push({name:o.name,fit:o.parent!==root,data,cast:o.castShadow,receive:o.receiveShadow,levels:q.userData.levels??null,sphere:[c.x,c.y,c.z,radius],index:list(q.index),attributes:Object.fromEntries(Object.entries(q.attributes).map(([k,a])=>[k,list(a)]))});
  });
  return {parts:{meshes,pebbles:root.userData.pebbles??[],herm:root.userData.herm??null,goods:root.userData.goods??[]},send:[...send]};
}
/** Where terrace() asks for the soil. */
export function soilAround(raise,ground){const low={};const g=raise({stage:0,bare:true,ground:(x,z)=>low[x.toFixed(2)+','+z.toFixed(2)]=ground(x,z)});g.next();return low}

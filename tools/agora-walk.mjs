// Static clearance and line-of-sight audit. Does not exercise dynamic
// characters, browser rendering, interior pathfinding or sound.
import {prepareWorld} from './city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {northHouses,housePoint,northBases,buildNorthBlock} from '../src/city/areopagus-block.js';
import {quarterApproaches} from '../src/city/agora-layout.js';
import {densifyPolyline} from '../src/city/road-sections.js';
import {Raycaster,Vector3} from 'three/webgpu';
const {world}=await prepareWorld();
const ground=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
const block=buildNorthBlock(heightAt);block.updateMatrixWorld(true);
const probe=([x,z])=>{
  const y=ground(x,z),p=world.resolveCapsule(x,z,y);
  return {gap:Math.hypot(x-p.x,z-p.z),tag:p.hitTag};
};
for(const [i,{id,floorY}] of northBases(heightAt).entries()){
  const {rect:[x,z,u,v],door,court:[a,b,c,d]}=northHouses[i];
  const edge=x===0?x:u,sign=x===0?-1:1;
  const pos=(t,w=door)=>housePoint(edge+sign*t,w);
  const walk=Array.from({length:Math.round((door+4)*10)+1},(_,j)=>pos(1.5,-4+.1*j));
  const blocked=walk.filter(p=>probe(p).gap>.02);
  const doorPoint=pos(1.5),[p,q]=doorPoint,[m,n]=pos(0);
  const eye=ground(p,q)+1.59;
  const ray=new Raycaster(new Vector3(p,eye,q),new Vector3(m-p,0,n-q).normalize(),0,2);
  const sight=ray.intersectObject(block,true)[0];
  let trespass=0,first=null,court=Infinity,interior=Infinity;
  for(let t=2.8;t>.02;t-=.02)if(probe(pos(t)).gap>.02){first??=t;trespass++}
  for(let s=x+.32;s<u-.32;s+=.10)for(let t=z+.32;t<v-.32;t+=.10){
    const delta=floorY-ground(...housePoint(s,t));
    interior=Math.min(interior,delta);
    if(s>=a&&s<=c&&t>=b&&t<=d)court=Math.min(court,delta);
  }
  const stairTop=floorY+.065,outer=ground(...pos(1.27));
  console.log(id,'door side x,z',doorPoint.map(x=>x.toFixed(2)),'lane hits',blocked.length,'of',walk.length,
    'first stop m',first?.toFixed(2),'eye',sight?.object.name,sight?.distance.toFixed(2),
    'rise', (stairTop-outer).toFixed(2),'min court / room floor clearance',court.toFixed(2),interior.toFixed(2));
}
for(const [i,street] of quarterApproaches.entries()){
  const pts=densifyPolyline(street.pts,.25),bad=pts.filter(p=>probe(p).gap>.02);
  if(bad.length)console.log('Industry and Agora path',i,bad.length,'of',pts.length,'hits',probe(bad[0]).tag,bad[0],bad.at(-1));
}

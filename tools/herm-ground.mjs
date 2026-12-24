// The ground a herm of src/data/herms.js may stand on, and how much room there is before it.
//   node tools/herm-ground.mjs            every row of the table with what stands against it
//   node tools/herm-ground.mjs wishes.json  the best free spots near [{id,x,z,r?,face?,open?}]
// test/herms-city.test.mjs reads the same rules.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {Texture,TextureLoader} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareWorld} from './city-geometry.mjs';
import {gameSpots} from './kept-clear.mjs';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {crossesFootprint} from '../pipeline/narrow-passages.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {ANCIENT_ROADS,roadTrace,roadWidthAt,distToPolylineWithTangent as near,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING} from '../src/city/athens_master_plan.js';
import {cityPlan} from '../src/city/city-plan.js';
import {residentialPaths} from '../src/city/residential-paths.js';
import {outworkClearance,outworksPlan} from '../src/city/outworks.js';
import {kerameikosLife} from '../src/city/kerameikos-life.js';
import {festivalSolids} from '../src/world/athena-festival.js';
import {lushSites} from '../src/city/lush-streets.js';
import {blossoms} from '../src/city/public-places.js';
import {cityGardens} from '../src/world/city-gardens.js';
import {gardenTrees} from '../src/world/garden-plan.js';
import {grandTrees} from '../src/city/grand-garden-plan.js';
import {PORT_STREETS} from '../src/geo/port-layout.js';
import {townObstacles,townRuns} from '../src/geo/port-town.js';

export const ARRIVE=1.5,STEP=.36;
const read=u=>fs.readFileSync(new URL('..'+u,import.meta.url));
/** The solid world with everything the browser adds to it: props, stalls, trunks, work at the gates, the port. */
async function solidWorld(){
  const {loadDoorwayHerm}=await import('../src/streaming/doorway-herm.js'),fetch=globalThis.fetch;
  try{globalThis.fetch=async u=>new Response(read(String(u)));await loadDoorwayHerm()}finally{globalThis.fetch=fetch}
  const loader=new GLTFLoader().register(()=>({name:'textureHandles',loadTexture:async()=>new Texture()}));
  TextureLoader.prototype.load=()=>new Texture();
  GLTFLoader.prototype.loadAsync=async u=>{const b=read(u);return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')};
  GLTFLoader.prototype.load=function(u,ok,_,fail){this.loadAsync(u).then(ok,fail)};
  const {world,houses}=await prepareWorld({animals:true}),population={people:false,animals:true};
  const {buildAthensRoadsAndWaterworks}=await import('../src/city/athens_roads.js'),{buildAthensLivingProps}=await import('../src/city/athens_living_props.js'),{buildAthensCrowds}=await import('../src/living/crowds.js');
  const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks()),livingProps=offlineMonument(()=>buildAthensLivingProps(roads,population));
  world.populateStreetObstacles(buildAthensCrowds(null,{roads,livingProps},population).group.userData.streetObstacleColliders);
  const {buildAtticaFlora,waitForFloraModels}=await import('../src/world/athens_flora.js'),{buildAtticaCoreGeometry}=await import('../src/world/athens_terrain_mesh.js'),{terrainSurface}=await import('../src/world/ground-dressing.js');
  const flora=offlineMonument(()=>buildAtticaFlora(terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt)));
  await waitForFloraModels();world.populateTreeTrunks(flora.userData.treeColliders);
  const ground=(x,z)=>atticaGround(x,z,heightAt),free=outworkClearance(world,ground);kerameikosLife(world,ground,free);
  for(const o of outworksPlan(free)){const y=ground(o.x,o.z);world.addOBB({cx:o.x,cz:o.z,halfW:o.w-.12,halfD:o.d-.12,rotY:o.yaw,minY:y-.6,maxY:y+Math.max(.3,o.h),tag:'outwork:'+o.kind})}
  for(const o of festivalSolids()){const y=ground(o.x,o.z);world.addCylinder({cx:o.x,cz:o.z,radius:o.r,minY:y-.4,maxY:y+o.h,tag:'prop:hanging-pole'})}
  townObstacles(world);
  return {world,ground,houses};
}
export async function hermGround(){
  const {world,ground}=await solidWorld(),spots=(await gameSpots()).filter(p=>p.from!=='data/herms.js');
  const lanes=[...ANCIENT_ROADS.map(r=>({id:r.id,pts:roadTrace(r),width:(x,z)=>roadWidthAt(r,x,z)})),...cityPlan().streets.map(s=>({id:s.name??'street',pts:s.pts,width:()=>s.width})),
    ...PORT_STREETS.map(s=>({id:s.id,pts:s.pts,width:()=>s.width})),...townRuns().map(s=>({id:s.id,pts:[s.origin,[s.origin[0]+s.u[0]*s.length,s.origin[1]+s.u[1]*s.length]],width:()=>s.width}))];
  /** The street he stands on: metres from its kerb (negative on it) and the way to its middle. */
  function street(x,z){
    let best={kerb:1e9};
    for(const l of lanes)for(let i=1;i<l.pts.length;i++){
      const [a,b]=l.pts[i-1],u=l.pts[i][0]-a,v=l.pts[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1))),p=a+u*t,q=b+v*t,d=Math.hypot(x-p,z-q);
      if(d-12>best.kerb)continue;const kerb=d-l.width(p,q)/2;if(kerb<best.kerb)best={kerb,id:l.id,yaw:Math.atan2(p-x,q-z),d,x:p,z:q};
    }
    return best;
  }
  const plants=[...lushSites(heightAt),...cityGardens(heightAt,()=>false).trees.filter(t=>!t.strip),...gardenTrees(),...grandTrees(heightAt),...blossoms()].filter(t=>Number.isFinite(t.x+t.z)).map(t=>[t.x,t.z]);
  const paths=residentialPaths.flatMap(({pts})=>pts.slice(1).map((b,i)=>[...pts[i],...b]));
  const hit=(x,z,r=.34)=>{const y=ground(x,z),h=world.resolveCapsule(x,z,y,r,1.72);return h.hitCount?h.hitTag??'solid':null};
  /** What is wrong with a herm here, in words; an empty list where all is well. `own` = its stone is in the world already. */
  function faults({x,z,yaw,own=false,open=false}){
    const out=[],s=street(x,z),fx=Math.sin(yaw),fz=Math.cos(yaw),y=ground(x,z);
    if(!open&&s.kerb<.3)out.push(`on the carriageway of ${s.id} (${s.kerb.toFixed(2)})`);
    if(!own){const h=hit(x,z,.46);if(h)out.push('its foot is on '+h)}
    for(const d of [ARRIVE,ARRIVE+.8,ARRIVE+1.6]){const h=hit(x+fx*d,z+fz*d,STEP);if(h){out.push(`${d.toFixed(1)} m before it: ${h}`);break}}
    // Nothing may stand between him and his stone, nor hide it: a wall's face is nearer than its middle.
    for(const side of [-.25,0,.25])for(let d=.8;d<ARRIVE&&!out.wall;d+=.1){const h=hit(x+fx*d+fz*side,z+fz*d-fx*side,.08);if(h&&h!=='prop:herm-pedestal'){out.push('between him and the stone: '+h);out.wall=true}}
    if(Math.abs(ground(x+fx*ARRIVE,z+fz*ARRIVE)-y)>.45)out.push('no level ground before it');
    const box={cx:x,cz:z,rotY:yaw,halfW:.4,halfD:.4};
    if(paths.some(p=>Math.min(p[0],p[2])<x+3&&Math.max(p[0],p[2])>x-3&&Math.min(p[1],p[3])<z+3&&Math.max(p[1],p[3])>z-3&&crossesFootprint(...p,box,.34)))out.push('on the way to a door');
    const g=HISTORIC_GATES.find(g=>{const [a,b]=THEMISTOCLEAN_WALL_RING[g.idx];return Math.hypot(a-x,b-z)<9});if(g)out.push('in the passage of '+g.id);
    if(!own){const p=spots.find(p=>Math.hypot(p.x-x,p.z-z)<1.3);if(p)out.push(`${p.from} sets something at ${p.x},${p.z}`)}
    const plant=plants.find(([a,b])=>Math.hypot(a-x,b-z)<.8||Math.hypot(a-x-fx*ARRIVE,b-z-fz*ARRIVE)<.8);if(plant)out.push('a plant at '+plant.map(v=>v.toFixed(1)));
    return out;
  }
  return {world,ground,street,faults,hit,spots};
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  const g=await hermGround(),f=v=>+v.toFixed(2);
  if(process.argv[2]){
    for(const w of JSON.parse(fs.readFileSync(process.argv[2],'utf8'))){
      const ok=[],why={};
      for(let r=0;r<=(w.r??30)&&ok.length<60;r+=.7)for(let k=0;k<Math.max(1,Math.round(r*6));k++){
        const a=k*2*Math.PI/Math.max(1,Math.round(r*6)),x=w.x+r*Math.cos(a),z=w.z+r*Math.sin(a),s=g.street(x,z);
        if(!w.open&&(s.kerb<.35||s.kerb>(w.far??2.6)))continue;
        if(!w.own&&w.r===0){}
        const yaw=w.yaw??(w.face?Math.atan2(w.face[0]-x,w.face[1]-z):s.yaw),bad=g.faults({x,z,yaw,open:w.open,own:w.own});
        if(bad.length){const b=bad[0].replace(/[-\d.]+/g,'#');why[b]=(why[b]??0)+1;continue}
        ok.push({x:f(x),z:f(z),yaw:f(yaw),kerb:f(s.kerb),st:s.id,off:f(r)});
      }
      const pick=[];for(const o of ok.sort((a,b)=>a.off+3*Math.abs(a.kerb-.8)-b.off-3*Math.abs(b.kerb-.8)))if(!pick.some(p=>Math.hypot(p.x-o.x,p.z-o.z)<5)&&pick.length<3)pick.push(o);
      console.log(w.id,pick.length?pick.map(o=>`[${o.x},${o.z}] yaw ${o.yaw} kerb ${o.kerb} ${o.st}`).join(' | '):'NONE '+JSON.stringify(why));
    }
  }else{
    const {herms}=await import('../src/data/herms.js');
    for(const h of herms){const bad=g.faults({...h,own:true,open:h.look==='court'}),s=g.street(h.x,h.z);console.log(h.id,h.stands,'kerb',f(s.kerb),s.id,bad.join('; ')||'good')}
  }
  process.exit(0);
}

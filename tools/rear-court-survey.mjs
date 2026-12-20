// Read the installed model. Never rebake layout or assign a public route.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {PerspectiveCamera,Mesh,MeshBasicMaterial,Vector3,DoubleSide,Raycaster} from 'three';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {buildSteppedTerracePlatformGeo} from '../src/city/terrace-masonry.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {routedLandings,residentialPaths,plotAccess} from '../src/city/residential-paths.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {followGateRoute} from './west-gates-route.js';

export const archive=JSON.parse(readFileSync(new URL('../docs/coordination/evidence/rear-court-8190-20261218.json',import.meta.url)));
const {house:h,rear,court,profile}=archive;
const c=Math.cos(h.rotY),s=Math.sin(h.rotY);
export const world=(x,z)=>[h.x+c*x*h.scaleX+s*z*h.scaleZ,h.z-s*x*h.scaleX+c*z*h.scaleZ];
export const left=-4.32,first=-2.72,second=-.80,right=.80;
export const start=-7.10,end=-5.60;

function hashes(files){
  return Object.fromEntries(files.map(file=>[file,
    createHash('sha256').update(readFileSync(new URL('../'+file,import.meta.url))).digest('hex')]));
}

async function survey(){
  const digests=hashes(['src/city/athens_neighborhoods.js','src/city/terrace-masonry.js','src/city/residential-paths.js','src/world/attica-ground.js']);
  await cityLayout(false);
  const l=prepareNeighborhoodPlan(),a=l.lots.find(t=>t.id==='lot--2152-3035'),h=a.house,s=Math.sin(h.rotY),c=Math.cos(h.rotY);
  const world=(x,z)=>[h.x+c*x*h.scaleX+s*z*h.scaleZ,h.z-s*x*h.scaleX+c*z*h.scaleZ];
  const local=(x,z)=>[((x-h.x)*c-(z-h.z)*s)/h.scaleX,((x-h.x)*s+(z-h.z)*c)/h.scaleZ];
  const land=l.landings[8190],terrace=l.basementSpots.find(b=>b.x===h.x&&b.z===h.z);
  const model=l.archetypes[a.arch],material=new MeshBasicMaterial({side:DoubleSide});
  const meshes=Object.fromEntries(Object.entries({...model,deck:buildSteppedTerracePlatformGeo(terrace)}).filter(([,v])=>v).map(([k,v])=>[k,new Mesh(v,material)]));
  function hit(layer,pos,dir){
    const axis=dir.findIndex(v=>v!==0);
    const ray=new Raycaster(new Vector3(...pos),new Vector3(...dir));
    return ray.intersectObject(meshes[layer])[0]?.point.getComponent(axis)??null;
  }
  function door(x,z,sign){
    const edge=[x,1.5,z+sign*.03];
    const jambs=[-1,1].map(t=>hit('wood',edge,[t,0,0]));
    const sill=hit('socle',[x,1.30,z+sign*.12],[0,-1,0]);
    const lintel=hit('wood',edge,[0,1,0]);
    const from=[x,1.5,z+sign*1.5],forward=[0,0,-sign];
    return {x,z,jambs,sill,lintel,frameWidthM:(jambs[1]-jambs[0])*h.scaleX,frameHeightM:(lintel-sill)*h.scaleY,
      firstFaceZ:Object.fromEntries(['wood','recess','wall'].map(k=>[k,hit(k,from,forward)]))};
  }
  const rear=door(-3.52,-8.5,-1),court=door(0,-4.15,1);
  function sample([x,z]){
    const coords=world(x,z),ground=atticaGround(...coords);
    const top=hit('deck',[x*h.scaleX/terrace.scaleX,1,z*h.scaleZ/terrace.scaleZ],[0,-1,0]);
    const deck=top===null?null:terrace.y+top*terrace.scaleY;
    return {localXZ:[x,z],worldXZ:coords,ground,deck};
  }
  const same=o=>o.x===h.x&&o.z===h.z;
  const baseline={digests,id:a.id,arch:a.arch,house:h,land,access:plotAccess.find(t=>t.center[0]===h.x&&t.center[1]===h.z),
    externalPath:residentialPaths[routedLandings.indexOf(8190)].pts,terrace,
    colliders:l.houseColliders.filter(t=>Math.hypot(t.cx-h.x,t.cz-h.z)<12),
    goods:l.terraceItems.filter(t=>t.support&&same(t.support)).map(t=>({kind:t.kind,localXZ:local(t.x,t.z),radius:t.radius})),
    neighbors:l.lots.filter(t=>t!==a&&Math.hypot(t.house.x-h.x,t.house.z-h.z)<32).map(t=>({id:t.id,role:t.role,arch:t.arch,localXZ:local(t.house.x,t.house.z),centerDistanceM:Math.hypot(t.house.x-h.x,t.house.z-h.z)})).sort((a,b)=>a.centerDistanceM-b.centerDistanceM),
    rear,court,
    depthM:(court.z-rear.z)*h.scaleZ,offsetM:(court.x-rear.x)*h.scaleX,
    profile:[local(land.x,land.z),[-3.52,-8.5],[-3.52,-6.35],[0,-6.35],[0,-4.15],[0,-2],[0,0]].map(sample)};
  return baseline;
}

export function proposal(){
  const model=new AthensCollisionWorld();
  function box(x0,z0,x1,z1){
    const [cx,cz]=world((x1+x0)/2,(z1+z0)/2);
    model.addOBB({cx,cz,halfW:(x1-x0)*h.scaleX/2,halfD:(z1-z0)*h.scaleZ/2,rotY:h.rotY,tag:'study'});
  }
  box(-8,rear.z,left,court.z);
  box(right,rear.z,8,court.z);
  box(first,rear.z,right,start);
  box(left,end,second,court.z);
  for(const [door,x0,x1] of [[rear,left,first],[court,second,right]]){
    box(x0,door.z-.16,door.jambs[0],door.z+.16);
    box(door.jambs[1],door.z-.16,x1,door.z+.16);
  }
  return model;
}

class Walker extends StreetWalkerController {_bindEvents(){}}
export function roundTrip(radius,hz,stroll,trace=null,runtime=null){
  const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}};
  // Only the hypothetical study substitutes a level floor and simple returns.
  const walker=new Walker(engine,{target:new Vector3()},{collisionWorld:runtime?.city??proposal(),getWalkableY:runtime?.floor??(()=>profile[1].deck),showAvatar:false});
  walker.playerRadius=radius;
  const points=runtime?.route??profile.slice(0,-1).reverse().map(p=>p.worldXZ);
  const {advance,record}=followGateRoute(walker,points,.04);
  if(stroll)walker.keys.add('alt');
  for(let i=0;i<25*hz;i++){
    walker.update(1/hz);
    if(trace){
      const {x,z}=walker.worldPos;
      trace.push([((x-h.x)*c-(z-h.z)*s)/h.scaleX,((x-h.x)*s+(z-h.z)*c)/h.scaleZ,!!walker.lastCollision.hitTag]);
    }
    if(advance())break;
  }
  return record;
}

function trials(runtime=null){
  const results=[];
  for(const stroll of [true,false])for(const hz of [30,60,90])for(const radius of [.42,.54]){
    const trace=radius===.54&&hz===60?[]:undefined;
    const {spawn,ticks,turn,moved,air,finish,contacts,step}=roundTrip(radius,hz,stroll,trace,runtime);
    results.push({stroll,hz,radius,spawn,ticks,turn,moved,air,finish,hits:Object.values(contacts).reduce((n,p)=>n+p.hits,0),step,trace});
  }
  return results;
}

// Load only built residential geometry and the engine's corresponding floor
// sampler. Keep the passing code path distinct from the generic closed plan.
export async function installed(){
  const {Texture,TextureLoader}=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {offlineMonument}=await import('../pipeline/monument-models.mjs');
  const {buildAthensNeighborhoods}=await import('../src/city/athens_neighborhoods.js');
  const {buildAthensCrowds}=await import('../src/living/crowds.js');
  const {courtRoute}=await import('../src/city/kollytos-court.js');
  await cityLayout(false);
  const {fetch}=globalThis,texture=TextureLoader.prototype.load,loader=GLTFLoader.prototype.load;
  let neighborhoods;
  try{
    TextureLoader.prototype.load=()=>new Texture();
    GLTFLoader.prototype.load=()=>{};
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    neighborhoods=offlineMonument(()=>buildAthensNeighborhoods().group);
  }finally{
    TextureLoader.prototype.load=texture;
    GLTFLoader.prototype.load=loader;
    globalThis.fetch=fetch;
  }
  neighborhoods.updateMatrixWorld(true);
  const {walkableHeightAt:floor}=buildAthensCrowds(null,{neighborhoods},{people:false,animals:false});
  const city=new AthensCollisionWorld();
  city.populateNeighborhoodHouses(neighborhoods.userData.houseColliders);
  const parts=[];
  const material=new MeshBasicMaterial({side:DoubleSide});
  neighborhoods.traverse(obj=>{
    if(obj.name?.endsWith(':kollytos')&&obj.name.startsWith('neighborhoods:arch3-')){
      const m=new Mesh(obj.geometry,material);
      m.name=obj.name;
      parts.push(m);
    }
  });
  if(!parts.length)throw Error('Missing single-house variant');
  const doors=[rear,court].map(d=>{
    const sign=d===rear?-1:1;
    const face=new Raycaster(new Vector3(d.x,1.5,d.z+sign*1.20),new Vector3(0,0,-sign));
    const first=face.intersectObjects(parts)[0];
    let minHalf=Infinity,minZ,minY,minPart;
    // Both sides, including battens and the open leaves behind the jambs.
    for(let i=0;i<=100;i++){
      const z=d.z+sign*(.18-i*.01);
      for(const y of [.91,1.30,1.34,1.51,2.2,2.3])for(const side of [-1,1]){
        const ray=new Raycaster(new Vector3(d.x,y,z),new Vector3(side,0,0));
        const hit=ray.intersectObjects(parts)[0];
        if(hit&&hit.distance*h.scaleX<minHalf){
          minHalf=hit.distance*h.scaleX;minZ=z;minY=y;minPart=hit.object.name;
        }
      }
    }
    const [u,v]=world(d.x,d.z);
    const halfCollider=[-1,1].map(side=>{
      let safe=0,blocked=1;
      for(let i=0;i<22;i++){
        const test=(safe+blocked)/2;
        const [x,z]=world(d.x+side*test/h.scaleX,d.z-sign*.15);
        if(city.resolveCapsule(x,z,floor(x,z),.54,1.72).hitCount)blocked=test;
        else safe=test;
      }
      return safe;
    });
    return {doorX:d.x,firstFace:first?.object.name,firstZ:first?.point.z,floor:floor(u,v),
      minHalf,minZ,minY,minPart,loadedSideAllowance:halfCollider};
  });
  const route=courtRoute.map(p=>world(...p)).concat([[archive.land.x,archive.land.z]]);
  const runtime={city,floor,route};
  const source=['src/city/athens_neighborhoods.js','src/city/kollytos-court.js','src/core/collision_world.js',
    'src/core/walker_controller.js','src/living/crowds.js','tools/west-gates-route.js'];
  return {digests:hashes(source),doors,route,levels:route.map(p=>floor(...p)),runs:trials(runtime)};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.includes('--plan'))console.log(plan(archive));
  else{
    let data;
    if(process.argv.includes('--installed')){
      const {log}=console;
      try{console.log=console.error;data=await installed()}finally{console.log=log}
    }else data=process.argv.includes('--trials')?trials():await survey();
    console.log(JSON.stringify(data,(_,v)=>typeof v==='number'?+v.toFixed(7):v,2));
  }
}

function plan(data) {
  const {house:h,rear,court,profile,depthM,offsetM}=data;
  const out=['<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1030" viewBox="0 0 1440 1030"><rect width="1440" height="1030" fill="#f8f5eb"/><g font-family="Helvetica, sans-serif" fill="#203b3b">'];
  const label=(x,y,size,txt,fill='#203b3b',weight=400)=>out.push(`<text x="${x}" y="${y}" font-weight="${weight}" fill="${fill}" font-size="${size}">${txt}</text>`);
  const line=(x,y,u,v,col,width)=>out.push(`<path d="M${x} ${y}L${u} ${v}" fill="none" stroke="${col}" stroke-width="${width}"/>`);
  const green='#146e64',red='#a43f28',ink='#203b3b';
  label(50,44,19,'SERVICES     /     SOUTH KOLLYTOS     /     REAR ENTRANCE 8190   ·   18 DEC 2026    ·    MODEL STUDY',green,700);
  label(48,104,49,'From the rear landing to a private court',ink,700);
  label(50,144,23,'lot--2152-3035   ·   Detail in the local house frame   ·   Summer 406 BCE reconstruction   ·   Hypothetical household');
  const px=78;
  for(const study of [false,true]){
    const left=study?757:50;
    const X=x=>left+310+(x+1.65)*px*h.scaleX,Z=z=>284+(z+8.5)*px*h.scaleZ;
    const box=(x0,z0,x1,z1,color)=>out.push(`<rect x="${X(x0)}" y="${Z(z0)}" width="${X(x1)-X(x0)}" height="${Z(z1)-Z(z0)}" fill="${color}"/>`);
    label(left,198,27,study?'02    Screened entry study':'01    Existing walls   /   700d3fad',ink,700);
    label(left,232,20,study?'One possible private passage':'One collision box across the entire house',study?green:red);
    box(-6,-8.5,2.8,-4.15,'#d7c8ab');
    box(-6,-4.15,-5.335,-2.2,'#d7c8ab');
    if(study){
      box(-4.32,-8.5,-2.72,-5.60,'#f8f5eb');
      box(-4.32,-7.10,.8,-5.60,'#f8f5eb');
      box(-.8,-7.10,.8,-4.15,'#f8f5eb');
      for(const d of [rear,court]){
        const side=d===rear?1:-1;
        box(d.x-.8,Math.min(d.z,d.z+.36*side),d.jambs[0],Math.max(d.z,d.z+.36*side),ink);
        box(d.jambs[1],Math.min(d.z,d.z+.36*side),d.x+.8,Math.max(d.z,d.z+.36*side),ink);
      }
      const path=profile.slice(1,6).map(p=>p.localXZ).map(([x,z])=>[X(x),Z(z)]).join(' ');
      out.push(`<polyline points="${path}" fill="none" stroke="#2b9481" stroke-opacity=".24" stroke-width="${1.08*px}" stroke-linejoin="round"/><polyline points="${path}" fill="none" stroke="${green}" stroke-width="4"/>`);
      for(const [x,z] of [[-2.72,-7.1],[-.8,-5.6]]) out.push(`<circle cx="${X(x)}" cy="${Z(z)}" r="7" fill="${red}"/>`);
      label(X(-2.32),Z(-7.74),19,'Screen return',red,700);
      label(X(-4.92),Z(-4.77),19,'Screen return',red,700);
      label(X(-4.77),Z(-2.84),20,'1.08 m carrying width',green,700);
    }else{
      for(const d of [rear,court]){
        line(X(d.jambs[0]),Z(d.z),X(d.jambs[1]),Z(d.z),red,12);
      }
      const x=X(1.75);
      line(x,Z(rear.z),x,Z(court.z),ink,2);
      for(const z of [rear.z,court.z])line(x-10,Z(z),x+10,Z(z),ink,2);
      label(X(-4.65),Z(-7.86),20,'Rear frame   '+rear.frameWidthM.toFixed(3)+' m',red,700);
      label(X(-4.65),Z(-6.35),27,'Solid wing   '+depthM.toFixed(3)+' m',ink,700);
      label(X(-4.65),Z(-5.9),20,'Door axes offset   '+offsetM.toFixed(3)+' m');
      label(X(-2.8),Z(-4.63),20,'Court frame   '+court.frameWidthM.toFixed(3)+' m',red,700);
      label(X(-4.77),Z(-2.84),20,'Private court',ink,700);
    }
    label(X(-4.37),Z(-8.78),18,'Rear side');
    line(left+467,816,left+467+px*2,816,ink,4);
    for(let i=0;i<=2;i++)line(left+467+px*i,809,left+467+px*i,823,ink,3);
    label(left+521,799,18,'2 m');
  }
  line(50,858,1380,858,'#b9b5a4',2);
  label(50,902,23,'At the rear jambs the centred load leaves 61 mm on each side. Both door leaves would have to open.',ink,700);
  label(50,945,21,'The red corners prevent a direct view between the two frames. The shaded path assumes a round load and square turns.');
  label(50,981,21,'House geometry and a design proposal only. A real resident walk, door operation and field review remain due.');
  return out.join('')+'</g></svg>';
}

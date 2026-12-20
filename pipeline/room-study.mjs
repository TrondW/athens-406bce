// node pipeline/facade-study.mjs --rooms [scene-id] [--check]
// Walk the same ordered, people-free route as city-review, one house at a time.
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {
  Color, DefaultLoadingManager, Group, Matrix4, Mesh, MeshBasicMaterial,
  PlaneGeometry, Vector3,
} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {computeAthensSkyState, DEFAULT_DATE_406BCE} from '../src/geo/ephemeris.js';
import {AthensInteriorStreamer, HERO_ENTERABLE_BUILDINGS, buildEnterableShell} from '../src/streaming/interior_streamer.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {locations, roomCamera} from '../tools/city-scenes.mjs';
import {press,atelier,wheel} from '../src/streaming/workshop-layout.js';
import {board} from '../src/streaming/bakery-board.js';
import {studyDirectory} from './study-directory.mjs';

// Run GLTFLoader's normal transform, material and instancing pipeline, with
// local assets only. Preserve encoded texture bytes for Blender to decode.
// These adapters live only for the command-line export, never in the renderer.
async function withLocalProps(root,run){
  const {fetch,self,createImageBitmap,ProgressEvent}=globalThis;
  globalThis.self={URL};
  globalThis.ProgressEvent=class extends Event {
    constructor(name,data){super(name);Object.assign(this,data)}
  };
  globalThis.createImageBitmap=async blob=>({bytes:Buffer.from(await blob.arrayBuffer()),type:blob.type});
  DefaultLoadingManager.setURLModifier(url=>url.startsWith('/')?'file://'+url:url);
  globalThis.fetch=async req=>{
    let path=typeof req==='string'?req:req.url;
    if(path.startsWith('blob:nodedata:'))return fetch(path);
    if(path.startsWith('file://'))path=new URL(path).pathname;
    if(!/^\/external_assets\/pbr\/models\/props\/[\w-]+\.(glb|json)$/.test(path))
      throw Error('Unexpected room asset '+path);
    return new Response(readFileSync(join(root,path)));
  };
  try{await run()}
  finally{
    Object.assign(globalThis,{fetch,self,createImageBitmap,ProgressEvent});
    DefaultLoadingManager.setURLModifier(undefined);
  }
}

// Keep authored solids. Lighting cards, projected stains and other alpha
// planes would block sunlight a second time when ray traced as opaque quads.
const overlay=/Decal|wetGreySlipWheel|Card|Shadow|Streak|Bounce|SunPatch|SunSlash|SunPool|Shaft|Wisp|StainPatch|Grime|Halo|TrafficPath|WetRing|Plaque|Pool|Shade|Patch|FloorStreaks|Graf\d|Inscription|FlourDust|AshSpill|UpperSoot|FlueSoot|VineSwag|PigmentStains|SlipDrips/;
function collect(room,group,local,surfaces){
  group.updateMatrixWorld(true);
  group.traverseVisible(mesh=>{
    if(!mesh.isMesh)return;
    const m=mesh.material;
    if(overlay.test(m?.name))return;
    if(!m?.name)throw Error('Unhandled mesh in '+room+' · '+mesh.name);
    const transform=new Matrix4().multiplyMatrices(local,mesh.matrixWorld);
    const g=mesh.isInstancedMesh?mergeGeometries(Array.from({length:mesh.count},(_,i)=>{
      const pose=new Matrix4();
      mesh.getMatrixAt(i,pose);
      return mesh.geometry.clone().applyMatrix4(pose.premultiply(transform));
    })):mesh.geometry.clone().applyMatrix4(transform);
    if(!g.attributes.normal)g.computeVertexNormals();
    surfaces.push({m,g,receiver:mesh.userData.roomContact});
  });
}

export function roomShots(scene,spec,shell,local){
  const shots=scene.views.map(v=>{
    const [x,z,yaw,pitch]=roomCamera({...spec,depth:spec.d,landingDepth:shell.stairPlan.landingDepth},v.id);
    const eye=new Vector3(x,shell.floorY+1.68,z).applyMatrix4(local);
    const aim=eye.clone().add(new Vector3(-Math.sin(yaw),Math.tan(pitch),-Math.cos(yaw)).transformDirection(local));
    return {id:v.id,eye:eye.toArray(),aim:aim.toArray(),vfov:56};
  });
  // Use the clear side of the press lever and keep the sculptor's camera
  // out of the north-west column. The reverse angle is for this study only.
  const eye=spec.archetype==='olive_press'?[3.68,1.68,-.2]:
    spec.archetype==='sculptor_atelier'?[-3.56,1.68,-.84]:[-2.84,1.68,-1.39];
  shots.push({id:'reverse',eye,aim:[.33,1.13,2.39],vfov:46});
  return shots;
}

// Separate close studies keep the three navigation views comparable. Each
// camera looks at one working surface in the local frame of the open room.
export function roomDetail(spec){
  const back=-spec.d/2;
  const [eye,aim,vfov]={
    'choragos-house-south':[[.92,1.53,back+2.17],[-.21,.86,back+.94],38],
    'house-of-nikias':[[-1.82,1.22,back+2.36],[-2.62,1.14,back+.26],53],
    'weavers-house':[[1.3,1.35,back+3.1],[0,1.39,back+1.18],45],
    'pottery-of-euphronios':[[wheel.x+.62,1.23,wheel.z+.77],[wheel.x,wheel.top+.13,wheel.z],34],
    'tripods-kapeleion':[[-2.66,1.48,back+3.64],[-1.57,.88,back+1.88],49],
    'bakery-of-kriton':[[board.x-.99,1.59,board.z+.32],[board.x,board.y+.045,board.z+.036],38],
    'olive-press-house':[[.95,1.23,press.z+1.24],[0,.799,press.z],40],
    'sculptors-atelier':[[.54,1.33,atelier.z+1.22],[-.027,1.12,atelier.z],40],
  }[spec.id];
  return {id:'detail',eye,aim,vfov,focus:new Vector3(...eye).distanceTo(new Vector3(...aim))};
}

async function roomScene(scene,spec,contactOnly=false){
  const mats=new Proxy({},{get:(t,name)=>t[name]??=name.startsWith('get')
    ?()=>mats[name.slice(3)]:new MeshBasicMaterial({name})});
  const shell=buildEnterableShell(spec,mats,{geometryOnly:true});
  const entry={spec,shell,floorY:shell.floorY};
  // The actual door and cache methods also attach procedural furniture and
  // mount the async props. Skip only browser canvas materials and boot work.
  const streamer=Object.assign(Object.create(AthensInteriorStreamer.prototype),{
    entries:[entry],cache:new Map(),maxCached:1,root:new Group(),_tick:0,mats,people:false,
  });
  streamer.setDoorOpen(spec.id,true,true);
  await streamer.waitForAssets();
  const interior=streamer.cache.get(spec.id);
  shell.group.updateMatrixWorld(true);
  const local=shell.group.matrixWorld.clone().invert(),surfaces=[];
  collect(spec.id,shell.group,local,surfaces);
  collect(spec.id,interior.group,local,surfaces);
  if(contactOnly)return surfaces;

  // The open door needs a real horizon, paving height and the opposing
  // elevations for reflected light. No floating ground plane on the terraces.
  for(const other of HERO_ENTERABLE_BUILDINGS){
    if(spec===other||Math.hypot(other.x-spec.x,other.z-spec.z)>29)continue;
    collect(other.id,buildEnterableShell(other,mats,{geometryOnly:true}).group,local,surfaces);
  }
  const ground=new PlaneGeometry(90,90,180,180).rotateX(-Math.PI/2).translate(spec.x,0,spec.z);
  const pos=ground.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,heightAt(pos.getX(i),pos.getZ(i)));
  ground.computeVertexNormals();
  collect('terrain',new Mesh(ground,mats.earth),local,surfaces);
  const sky=computeAthensSkyState({...DEFAULT_DATE_406BCE,localSolarHour:scene.views[0].hour});
  const sun=new Vector3(...sky.sun.dir).transformDirection(local);
  const shots=[...roomShots(scene,spec,shell,local),roomDetail(spec)];
  const meta={room:spec.id,width:spec.w,windows:shell.openings,front:spec.d/2,stair:shell.stairPlan.mode,floorY:shell.floorY,
    court:['andron_courtyard','weaver_oikia','sculptor_atelier'].includes(spec.archetype),
    hour:scene.views[0].hour,sun:sun.toArray(),shots,
    hearth:interior.hearthWorld.clone().applyMatrix4(local).toArray(),
    hearthColor:new Color(interior.hearthColor).toArray(),intensity:interior.hearthIntensity};
  return {meta,surfaces};
}

// Reuse the local GLB loader and the exact mounted furniture in the study.
export async function visitFurnishedRooms(root,visit){
  await withLocalProps(root,async()=>{
    for(const spec of HERO_ENTERABLE_BUILDINGS)await visit(spec,await roomScene(null,spec,true));
  });
}

function writeScene(temp,{meta,surfaces}){
  const images=new Map();
  const entries=surfaces.map(({m,g},i)=>{
    const {position,normal,uv}=g.attributes;
    const index=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:position.count},(_,k)=>k);
    const blocks=[position.array,normal.array,index];
    const entry={name:m.name,vertices:position.count,faces:index.length/3};
    if(!Number.isInteger(entry.faces)||position.count!==normal.count||
      !position.array.every(Number.isFinite)||!normal.array.every(Number.isFinite)||index.some(n=>n>=position.count))
      throw Error('Invalid room surface '+m.name);
    if(m.map?.image){
      const image=m.map.image;
      if(!uv||uv.count!==position.count||!uv.array.every(Number.isFinite)||!image.bytes?.length)throw Error('Missing prop texture coordinates or data for '+m.name);
      if(!images.has(image)){
        const file='prop-'+images.size+(image.type==='image/png'?'.png':'.jpg');
        writeFileSync(join(temp,file),image.bytes);
        images.set(image,file);
      }
      entry.image=images.get(image);
      entry.tint=m.color.toArray();
      blocks.push(uv.array);
    }
    if(m.name==='atticRedFigure'&&uv){
      entry.slip=true;
      blocks.push(uv.array);
    }
    writeFileSync(join(temp,i+'.bin'),Buffer.concat(blocks.map(v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength))));
    return entry;
  });
  if(!images.size&&!['olive-press-house','sculptors-atelier'].includes(meta.room))throw Error('Room has no scanned furnishings · '+meta.room);
  writeFileSync(join(temp,'parts.json'),JSON.stringify({...meta,entries}));
  console.log(meta.room,meta.stair,entries.reduce((n,e)=>n+e.faces,0),'triangles',images.size,'scans');
}

export async function studyRooms(root,blender,args){
  const ids=args.filter(v=>!['--rooms','--check'].includes(v));
  const rooms=locations.filter(scene=>scene.views[0].room);
  if(ids.length>1||ids.length&&!rooms.some(scene=>scene.id===ids[0]))
    throw Error('Use --rooms with an optional room ID and --check. Baking and prize mode are separate.');
  const failures=[];
  await withLocalProps(root,async()=>{
    for(const scene of rooms){
      if(ids.length&&ids[0]!==scene.id)continue;
      const spec=HERO_ENTERABLE_BUILDINGS.find(s=>s.id===scene.id);
      const temp=mkdtempSync(join(tmpdir(),'athens-room-'));
      try{
        writeScene(temp,await roomScene(scene,spec));
        if(args.includes('--check'))continue;
        const folder=studyDirectory(join(root,'out/city-loop/rooms'),spec.id);
        execFileSync(blender,['-b','-t','8','--factory-startup','--disable-autoexec','--python-exit-code','1',
          '--python',join(root,'pipeline/facade_study.py'),'--',temp,folder,'--rooms'],{stdio:'inherit'});
      }catch(error){
        if(error.signal||error.code==='ENOENT')throw error;
        failures.push(scene.id);
        console.error(scene.id,error);
      }finally{rmSync(temp,{recursive:true,force:true})}
    }
  });
  if(failures.length)throw Error('Incomplete room studies · '+failures.join(', '));
}

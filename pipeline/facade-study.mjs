// Export the same elevation and receiver order as the runtime. Exclude
// opening door leaves and detached props from the permanent transfer.
import {studyDirectory} from './study-directory.mjs';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {MeshBasicMaterial} from 'three/webgpu';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {HERO_ENTERABLE_BUILDINGS,buildEnterableShell} from '../src/streaming/interior_streamer.js';
import {prizeParts} from '../src/city/athens_roads.js';
import {facadeGrid,surfaceKey} from '../src/streaming/facade-light.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const original=globalThis.fetch;
try{
  globalThis.fetch=async path=>{
    if(!/^\/external_assets\/terrain\/[a-zA-Z0-9_.-]+$/.test(path))throw Error('Unknown elevation file');
    return new Response(readFileSync(join(root,path)));
  };
  await loadAthensTerrain();
}finally{globalThis.fetch=original}
const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
if(process.argv.includes('--rooms')){
  const {studyRooms}=await import('./room-study.mjs');
  await studyRooms(root,blender,process.argv.slice(2));
}else studyFacade();

function studyFacade(){
  const spec=HERO_ENTERABLE_BUILDINGS.find(s=>s.id==='choragos-house-south');
  const mats=new Proxy({},{get:(target,name)=>target[name]??=new MeshBasicMaterial({name})});
  const {group}=buildEnterableShell(spec,mats,{geometryOnly:true});
  const label=process.env.STUDY || 'threshold';
  if(!/^[a-z0-9-]{1,40}$/.test(label))throw Error('Invalid study name');
  const prize=process.argv.includes('--prize');
  const temp=mkdtempSync(join(tmpdir(),'athens-shell-'));
  try {
    const entries=[];
    const folder=process.argv.includes('--check')?null:studyDirectory(join(root,'out',prize?'prize':'choragos'),label);
    const meshes=prize?prizeParts().map((geometry,i)=>({
      geometry,isMesh:true,material:{name:['pentelic','trim','bronze','gold'][i]},
    })):group.children;
    for(const child of meshes){
      if(!child.isMesh||child.isInstancedMesh)continue;
      const name=child.material.name;
      const receiver=['pentelic','trim','limewash','limestone','palePoros','marbleTrim'].includes(name);
      if(!receiver&&!['gold','cedar','darkTimber','terracottaRoof','terracottaPot','woolThrow','bronze','wroughtIron','flagstone'].includes(name))continue;
      const g=receiver&&!prize?facadeGrid(child.geometry,spec.d/2):child.geometry;
      const {position,normal}=g.attributes;
      const index=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:position.count},(_,k)=>k);
      const blocks=[position.array,normal.array,index];
      writeFileSync(join(temp,entries.length+'.bin'),Buffer.concat(blocks.map(v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength))));
      entries.push({name,vertices:position.count,faces:index.length/3,key:receiver?surfaceKey(g):null});
    }
    writeFileSync(join(temp,'parts.json'),JSON.stringify({entries,front:spec.d/2}));
    console.log(entries.filter(e=>e.key!=null));
    if(!process.argv.includes('--check'))execFileSync(blender,['-b','--factory-startup','--disable-autoexec','--python-exit-code','1','--python',join(root,'pipeline/facade_study.py'),'--',temp,folder,...process.argv.slice(2)],{stdio:'inherit'});
  } finally {rmSync(temp,{recursive:true,force:true})}
}

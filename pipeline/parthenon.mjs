import {castPosition,readCast} from '../src/arch/parthenon-cast.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFigures} from '../src/arch/parthenon-relief.js';
import {summitPoint,westYaw} from '../src/world/parthenon-axis.js';
// Export the actual local meshes, including instanced shaft matrices and
// the game's two different pediment compositions, without a WebGPU context.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {parthenon as p,chamberLamps,buildParthenon,approaches} from '../src/arch/parthenon.js';
import {buildParthenonPediments,pedimentCasts} from '../src/world/athens_sculptures.js';
import {addDoricPolychromyBands} from '../src/world/athens_monuments.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=path.join(root,'out/parthenon');
fs.mkdirSync(output,{recursive:true});
const get=globalThis.fetch;
try {
  globalThis.fetch=async url=>new Response(fs.readFileSync(path.join(root,url)));
  await loadAthensTerrain();
} finally { globalThis.fetch=get; }
const site=(x,z)=>heightAt(...summitPoint(x,z));
const offsets=[-.5,0,.5];
const y=Math.max(site(0,0)+1.55,...offsets.flatMap(x=>offsets.map(z=>site((p.W+4)*x,(p.L+4)*z)+.45)));
const profile=approaches(y,heightAt);
const B=buildParthenon(profile);
const meshes=[],chunks=[];
let cursor=0;
function array(a){
  const segment=[cursor,a.length];
  const bytes=Buffer.from(a.buffer,a.byteOffset,a.byteLength);
  chunks.push(bytes);cursor+=bytes.length;
  return segment;
}
function emit(label,material,g,instances=[new T.Matrix4()]){
  const pos=g.attributes.position;
  if(!g.attributes.normal)g.computeVertexNormals();
  const indices=g.index?new Uint32Array(g.index.array):Uint32Array.from({length:pos.count},(_,i)=>i);
  meshes.push({label,material,verts:array(pos.array),normals:array(g.attributes.normal.array),
    tris:array(indices),instances:instances.map(m=>m.toArray())});
  if(label==='tiles')meshes.at(-1).stoneFinish=array(g.attributes.aux.array);
}
for(const [key,mb] of Object.entries(B.mb)) if(!mb.empty)emit(key,key==='dressed'?'marble':key,mb.geometry());
for(const [key,part] of B.inst)emit(key,part.matKey,part.geometry,part.matrices);
const mat=name=>Object.assign(new T.MeshBasicMaterial(),{name});
const statue=readCast(fs.readFileSync(path.join(root,'src/data/parthenon-cast.bin')));
emit('East chamber · Athena','cast',statue,[new T.Matrix4().makeTranslation(...castPosition)]);
meshes.at(-1).finish=array(statue.attributes.finish.array);
const scans={};
for(const [key,name] of Object.entries(pedimentCasts)){
  const bytes=fs.readFileSync(path.join(root,'external_assets/scans',name+'.glb'));
  const model=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  model.scene.traverse(o=>{if(o.isMesh)scans[key]=o.geometry});
}
const ped=buildParthenonPediments({scans,blue:mat('blue'),marbles:['parian','ochre','redstone'].map(mat)});
ped.position.set(0,0,0);ped.rotation.set(0,0,0);
const colors={stoaBlue:'blue',stoaRed:'madder',eggAndDart:'ochre',weatheredGilt:'gold',parian:'parian',gold:'gold',bronze:'bronze'};
const materials=Object.fromEntries(Object.entries(colors).map(([key,value])=>[key,mat(value)]));
const file=path.join(root,'src/data/parthenon-relief.bin');
const figures=fs.existsSync(file)?readFigures(fs.readFileSync(file)):null;
addDoricPolychromyBands(ped,p.W,p.L,p.colH,8,17,13.5,{materials,figures,emblems:false});
ped.updateMatrixWorld(true);
ped.traverse(obj=>{
  if(!obj.isMesh)return;
  const list=obj.isInstancedMesh ? Array.from({length:obj.count},(_,i)=>{
    const m=new T.Matrix4();obj.getMatrixAt(i,m);return obj.matrixWorld.clone().multiply(m);
  }):[obj.matrixWorld];
  emit(obj.name||'frieze',obj.material.name,obj.geometry,list);
});
const ground=new T.PlaneGeometry(160,220,160,220).rotateX(-Math.PI/2);
const a=ground.attributes.position;
for(let i=0;i<a.count;i++)a.setY(i,site(a.getX(i),a.getZ(i))-y);
ground.computeVertexNormals();emit('Forecourt','paving',ground);
// Nonuniform distant terrain. Keep the fitted forecourt separate, starting
// this ring just inside its edges to prevent gaps on the horizon.
const ridge=new T.PlaneGeometry(2,2,384,384).rotateX(-Math.PI/2);
const b=ridge.attributes.position;
const spacing=n=>Math.sign(n)*34*(Math.exp(Math.abs(n)*6.045)-1);
for(let i=0;i<b.count;i++){
  const x=spacing(b.getX(i)),z=spacing(b.getZ(i));
  b.setXYZ(i,x,site(x,z)-y-.24,z);
}
ridge.computeVertexNormals();
emit('Attica','distance',ridge);
const views={};
const round=process.argv[2] || 'portico';
if(!/^[a-z0-9-]+$/.test(round))throw Error('Invalid camera round');
const report=path.join(root,'out/city-review/parthenon',round,'capture.json');
if(fs.existsSync(report)){
  const {frames,scene}=JSON.parse(fs.readFileSync(report));
  if(scene!=='parthenon')throw Error('Use a Parthenon review');
  const toLocal=new T.Matrix4().makeRotationY(westYaw+Math.PI);
  const [x,z]=summitPoint(0,0);
  toLocal.setPosition(x,y,z).invert();
  for(const frame of frames){
    const M=new T.Matrix4().compose(new T.Vector3(...frame.eye),
      new T.Quaternion(...frame.direction),new T.Vector3(1,1,1));
    const sun=new T.Vector3(...frame.sun).transformDirection(toLocal);
    views[frame.id]={matrix:toLocal.clone().multiply(M).toArray(),sun:sun.toArray(),fov:frame.fov,hour:frame.hour};
  }
}
fs.writeFileSync(path.join(output,'stone.bin'),Buffer.concat(chunks));
fs.writeFileSync(path.join(output,'stone.json'),JSON.stringify({y,meshes,profile,views,chamberLamps}));
console.log('Exported',meshes.length,'meshes at',y,'m.',Math.round(cursor/1e6),'MB');

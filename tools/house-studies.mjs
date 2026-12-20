// Blender diagnostic export of the site models. Use scene meshes and the
// rendered terrain grid, leaving dynamic shading, city context and LOD out.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import * as T from 'three/webgpu';
import {buildIndustrial} from '../src/city/industrial-houses.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildNorthBlock,housePoint} from '../src/city/areopagus-block.js';
import {buildZ,zPoint} from '../src/city/kerameikos-z.js';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const output='out/reconstruction/house-studies';
mkdirSync(output,{recursive:true});
mkdirSync('docs/visual-review/houses',{recursive:true});
const fetch=globalThis.fetch;
try{
  globalThis.fetch=async path=>new Response(readFileSync('.'+path));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
const entries=[];
for(const [id,build,[ox,oz]] of [
  ['industrial',buildIndustrial,[-468,-199]],
  ['areopagus',buildNorthBlock,housePoint(11,11.5)],
  ['kerameikos',buildZ,zPoint(2.85,1.42)],
]){
  const oy=heightAt(ox,oz);
  const ground=new T.PlaneGeometry(72,72,144,144).rotateX(-Math.PI*.5).translate(ox,0,oz);
  const pos=ground.attributes.position;
  for(let j=0;j<pos.count;j++)pos.setY(j,soil(pos.getX(j),pos.getZ(j)));
  const scene=new T.Group();
  scene.add(build(heightAt),new T.Mesh(ground,new T.MeshStandardNodeMaterial({color:0xc5b79e})));
  scene.updateMatrixWorld(true);
  scene.traverse(m=>{
    if(!m.isMesh)return;
    const g=m.geometry.clone().applyMatrix4(m.matrixWorld).translate(-ox,-oy,-oz).rotateX(Math.PI/2);
    const n=g.attributes.position.count, rgb=m.material.color.toArray();
    const color=g.attributes.color?.array??new Float32Array(n*3).fill(1);
    for(let j=0;j<color.length;j++)color[j]*=rgb[j%3];
    const index=Uint32Array.from(g.index?.array??Array.from({length:n},(_,j)=>j));
    const data=[g.attributes.position.array,color,index];
    const i=entries.length;
    writeFileSync(output+'/'+i+'.bin',Buffer.concat(data.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))));
    entries.push({id,n,i,name:m.material.name});
  });
}
writeFileSync(output+'/parts.json',JSON.stringify(entries));
execFileSync(process.env.BLENDER||'blender',['-b','--factory-startup','--python-exit-code','1','--python','tools/house-studies.py'],{stdio:'inherit'});

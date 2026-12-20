// Reproducible diagnostic renders. The comparison models remain off-map.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Group,Mesh,PlaneGeometry,MeshStandardMaterial} from 'three/webgpu';
import {buildHillSites} from '../src/city/hill-sites.js';
import {householdLifeModel} from '../src/city/household-life.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {sectionPair,rockChambers,antaioSection} from './hill-sections.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const dir='out/reconstruction/western';
mkdirSync(dir,{recursive:true});
mkdirSync('docs/visual-review/hills',{recursive:true});
const {fetch}=globalThis;
try{
  globalThis.fetch=async path=>new Response(readFileSync('.'+path));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const views=[],sites=buildHillSites(heightAt);
function study(name,obj,[x,y,z],camera,width,aspect,soil=null){
  const scene=new Group();
  scene.add(obj);
  const base=new PlaneGeometry(width*2,width*2,80,80).rotateX(-Math.PI*.5).translate(x,0,z);
  const pos=base.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,soil?soil(pos.getX(i),pos.getZ(i)):0);
  scene.add(new Mesh(base,new MeshStandardMaterial({color:soil?0xb9aa8e:0xe1dccf})));
  scene.updateMatrixWorld(true);
  const parts=[];
  scene.traverse(m=>{
    if(!m.isMesh)return;
    const g=m.geometry.clone().applyMatrix4(m.matrixWorld).translate(-x,-y,-z).rotateX(Math.PI/2);
    const n=g.attributes.position.count, rgb=m.material.color.toArray();
    const color=g.attributes.color?.array??new Float32Array(n*3).fill(1);
    for(let j=0;j<color.length;j++)color[j]*=rgb[j%3];
    const index=Uint32Array.from(g.index?.array??Array.from({length:n},(_,j)=>j));
    const data=[g.attributes.position.array,color,index];
    const file=name+'-'+parts.length+'.bin';
    writeFileSync(dir+'/'+file,Buffer.concat(data.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))));
    parts.push({n,file});
  });
  views.push({name,camera,width,aspect,parts});
}
function location(id,keys,x,z,camera,width,aspect){
  const group=new Group();
  for(const k of keys)group.add(sites.getObjectByName('hills-'+k));
  study(id,group,[x,heightAt(x,z)+1.5,z],camera,width,aspect,heightAt);
}
location('kollytos',['kollytos-triangle','kollytos-small'],-478,-1,[6,-19,31],37,1.35);
location('west-pnyx',['pnyx-west'],-770,17,[-31,-22,33],36,1.34);
location('koile',['koile-frontages'],-762,280,[-9,17,9],21,1.62);
study('muses',rockChambers(),[0,.65,-.98],[2,-17,24],19,1.36,()=>-.619);
study('burnouf',sectionPair(),[0,.22,0],[0,-5,25],23.8,1.98,()=>-.529);
study("antaiou",antaioSection(),[0,.52,0],[4,-13,12],14.4,1.37,()=>-.4);
const table=new Group();
for(const [k,x,z] of [['study',-1.18,-.62],['weave',0,-.67],['worship',1.18,-.62],['play',-1.18,.61],['bake',0,.61],['food',1.18,.61]]){
  const obj=householdLifeModel(k);
  obj.position.set(x,0,z);
  table.add(obj);
}
study('court-tools',table,[0,.59,0],[-.6,-6,4.8],4.39,1.23);
writeFileSync(dir+'/views.json',JSON.stringify(views));
const mac='/Applications/Blender.app/Contents/MacOS/Blender';
execFileSync(process.env.BLENDER||(existsSync(mac)?mac:'blender'),
  ['-b','--factory-startup','--python-exit-code','1','--python','tools/hill-studies.py'],{stdio:'inherit'});

// Export the actual standing bind pose including live facial hair, fitted
// cloth and painted masks. Preserve vertex order for the visibility bake.
import {studyDirectory} from './study-directory.mjs';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {BufferGeometry,BufferAttribute} from 'three/webgpu';
import {readVisibility,refinePortrait} from '../src/living/portrait.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const myrto=process.argv.includes('--myrto');
const character=myrto?'myrto':'copyist';
const filename='external_assets/scans/citizens/'+(myrto?'hero_woman_hebe':'hero_demosthenes')+'.glb';
const file=readFileSync(join(root,filename)), bin=28+file.readUInt32LE(12);
const doc=JSON.parse(file.toString('utf8',20,bin-8));
if(doc.nodes.length!==1||doc.nodes[0].matrix||doc.nodes[0].rotation||doc.nodes[0].scale||doc.nodes[0].translation)
  throw Error('Expected identity transform on the character');
function attribute(index,width){
  const a=doc.accessors[index], b=doc.bufferViews[a.bufferView];
  const Type=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];
  if(!Type||b.byteStride&&b.byteStride!==width*Type.BYTES_PER_ELEMENT)throw Error('Unknown vertex format');
  return new BufferAttribute(new Type(file.buffer,file.byteOffset+bin+(b.byteOffset||0)+(a.byteOffset||0),a.count*width).slice(),width);
}
const parts=doc.meshes[0].primitives.map(p=>{
  const g=new BufferGeometry();
  g.setIndex(attribute(p.indices,1));
  g.setAttribute('position',attribute(p.attributes.POSITION,3));
  g.setAttribute('normal',attribute(p.attributes.NORMAL,3));
  g.setAttribute('uv',attribute(p.attributes.TEXCOORD_0,2));
  g.computeBoundingBox();
  return {geometry:g,slotName:doc.materials[p.material].name,rawMaterial:{userData:{}}};
});
const source=path=>Uint8Array.from(readFileSync(join(root,'src/data',path+'.bin'))).buffer;
refinePortrait(parts,filename,readVisibility(source('portrait_light')),
  myrto&&process.argv.includes('--original') ? null : source(character),null,
  myrto||process.argv.includes('--original')?null:source('copyist_hand'));
if(!process.argv.includes('--original')&&!parts.find(p=>p.slotName==='mat_hair').rawMaterial.userData.portrait.combed)throw Error('Stale haircut');
const label=process.env.STUDY || 'tailoring';
if(!/^[a-z0-9-]{1,40}$/.test(label))throw Error('Invalid study name');
const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
const temp=mkdtempSync(join(tmpdir(),'athens-portrait-'));
try {
  const folder=studyDirectory(join(root,'out',character),label);
  const entries=[];
  for(const {geometry:g,slotName:name} of parts){
    const {position,normal,color,uv}=g.attributes;
    const mask=color?.array??new Float32Array(position.count*3);
    const blocks=[position.array,normal.array,mask,uv.array,Uint32Array.from(g.index.array)];
    writeFileSync(join(temp,name+'.bin'),Buffer.concat(blocks.map(v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength))));
    entries.push([name,position.count,g.index.count/3]);
  }
  writeFileSync(join(temp,'parts.json'),JSON.stringify(entries));
  execFileSync(blender,['-b','--factory-startup','--disable-autoexec','--python-exit-code','1','--python',join(root,'pipeline/portrait_study.py'),'--',temp,folder,...process.argv.slice(2)],{stdio:'inherit'});
} finally {rmSync(temp,{recursive:true,force:true})}

// Send the same posed bodies and facial masks as the street renderer to
// Blender. The runtime narrows each stance and re-centres the ankles.
import {BufferGeometry,BufferAttribute} from 'three/webgpu';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {refinePortrait} from '../src/living/portrait.js';

const root=fileURLToPath(new URL('../',import.meta.url));
export function standingParts(key,{contact,grip}={}){
  const path=join(root,'external_assets/scans/citizens',key+'.glb');
  const file=readFileSync(path),start=28+file.readUInt32LE(12);
  const doc=JSON.parse(file.toString('utf8',20,start-8));
  if(doc.nodes.length!==1||Object.keys(doc.nodes[0]).some(k=>!['mesh','name'].includes(k)))throw Error('Expected identity node '+key);
  function read(index){
    const a=doc.accessors[index],view=doc.bufferViews[a.bufferView];
    const Type=({5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array})[a.componentType];
    const width=({VEC2:2,VEC3:3,VEC4:4,SCALAR:1})[a.type];
    if(!Type||!width||view.buffer!==0||view.byteStride||a.sparse)throw Error('Unknown layout '+key);
    const values=new Type(file.buffer,file.byteOffset+start+(view.byteOffset||0)+(a.byteOffset||0),a.count*width);
    return new BufferAttribute(values.slice(),width,!!a.normalized);
  }
  const parts=doc.meshes[0].primitives.map(p=>{
    const geometry=new BufferGeometry().setIndex(read(p.indices));
    for(const [name,source] of [['position','POSITION'],['normal','NORMAL'],['uv','TEXCOORD_0']])
      geometry.setAttribute(name,read(p.attributes[source]));
    const color=read(p.attributes.COLOR_0);
    const c=new BufferAttribute(new Float32Array(color.count*3),3);
    for(let i=0;i<c.count;i++)c.setXYZ(i,color.getX(i),color.getY(i),color.getZ(i));
    geometry.setAttribute('color',c);
    geometry.computeBoundingBox();
    return {slotName:doc.materials[p.material].name,rawMaterial:{userData:{}},geometry};
  });
  const floor=Math.min(...parts.map(p=>p.geometry.boundingBox.min.y));
  if(Math.abs(floor)>.0005)for(const p of parts)p.geometry.translate(0,-floor,0);
  refinePortrait(parts,path,null,null,contact,grip);
  return parts;
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
  const temp=mkdtempSync(join(tmpdir(),'athens-crowd-'));
  try {
    const inputs=[];
    for(const id of ['demosthenes','sophocles','philosopher','elder_staff','woman_chiton','woman_cloak','woman_peplos']){
      const key='citizen_'+id;
      const parts=standingParts(key);
      for(const {geometry:g,slotName:slot} of parts){
        if(!['mat_skin','mat_beard','mat_hair','mat_leather'].includes(slot))continue;
        const {position,normal,uv,color}=g.attributes;
        const data=[position.array,normal.array,color.array,uv.array,Uint32Array.from(g.index.array)];
        writeFileSync(join(temp,key+'-'+slot+'.bin'),Buffer.concat(data.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))));
        inputs.push([key,slot,position.count,g.index.count/3]);
      }
    }
    writeFileSync(join(temp,'actors.json'),JSON.stringify(inputs));
    execFileSync(blender,['-b','--factory-startup','--disable-autoexec','--python-exit-code','1','-P',
      join(root,'pipeline/seated_detail.py'),'--','standing',temp],{stdio:'inherit'});
  }finally{rmSync(temp,{recursive:true,force:true});}
}

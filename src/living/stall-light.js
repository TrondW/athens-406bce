// Coefficients represent the proportion of a cosine-weighted hemisphere
// occupied by open sky, paving, plaster and timber. Blender traces these
// without a sun. The live sky and sun determine the incoming light.
import * as T from 'three/webgpu';
import { attribute, smoothstep, vec3, vec4, dot, clamp, uniform, mix, select, frontFacing, normalView, diffuseColor } from 'three/tsl';
import { gardenWeights,readGardenSun,readGardenReturn } from './garden-sun.js';
import { SKY_UNIFORMS as sky } from '../core/webgpu_sky.js';

class StallLight extends T.PhysicalLightingModel {
  constructor(shade,transfer,tissue){
    super();
    this.shade=shade;
    this.transfer=transfer;
    this.tissue=tissue;
  }

  direct(light,builder){
    if(this.shade && light.lightNode?.light?.isDirectionalLight){
      // The shadow map still handles passing people and the awning. The
      // local field resolves gaps much smaller than a shadow map texel.
      // Keep some transmitted light through the thin, moving petals.
      let incoming=light.lightColor.mul(this.shade.mul(.78).oneMinus());
      if(this.tissue){
        // Split the incident flux between reflection and transmission.
        // normalView already follows the visible side of a DoubleSide mesh.
        const behind=clamp(dot(normalView,light.lightDirection).negate(),0,1);
        light.reflectedLight.directDiffuse.addAssign(incoming.mul(behind).mul(this.tissue)
          .mul(diffuseColor.rgb).mul(1/Math.PI));
        incoming=incoming.mul(this.tissue.oneMinus());
      }
      return super.direct({...light,lightColor:incoming},builder);
    }
    return super.direct(light,builder);
  }

  indirectDiffuse(builder){
    const transfer=this.transfer;
    const daylight=smoothstep(-.04,.49,sky.sunDir.y).mul(sky.dayFactor);
    const skyLight=vec3(.54,.66,.84).mul(transfer.x);
    const path=sky.groundColor.mul(4.1).mul(transfer.y);
    // The west-facing plaster catches sun in the afternoon.
    const west=smoothstep(-.3,.75,sky.sunDir.x.negate());
    const wall=vec3(.97,.86,.68).mul(west.mul(1.16).add(.34)).mul(transfer.z);
    const timber=vec3(.47,.235,.105).mul(transfer.w);
    // The city probe already contains the open plaza, limestone and sky.
    // Limit that distant fill to the directions that see past the stand.
    // Keep a small floor for light scattered through cloth and petals.
    // Local reflections use their own visibility, and sunlight still
    // comes from the shadow maps at the current time of day.
    const outside=clamp(transfer.x.add(transfer.y),0,1);
    const shelter=outside.mul(.76).add(.24);
    const {irradiance,iblIrradiance}=builder.context;
    irradiance.mulAssign(shelter);
    iblIrradiance.mulAssign(shelter);
    irradiance.addAssign(skyLight.add(path).add(wall).add(timber).mul(daylight));
    if(this.tissue){
      // Some sky returns from neighbouring blades even when the short
      // rays end on foliage. Recover a fraction where the two fields
      // see a dense bouquet under the awning. Fruit stays opaque.
      const blocked=clamp(dot(transfer,vec4(1)),0,1).oneMinus();
      const shade=west.oneMinus().mul(daylight);
      irradiance.addAssign(vec3(.85,1.15,.64).mul(this.tissue).mul(blocked).mul(shade).mul(3.2));
    }
    super.indirectDiffuse(builder);
  }
}

// WebGPU guarantees eight vertex buffers. Four visibility fields occupy
// one 16-byte stride, leaving room for position, normal, color and motion.
export function packGardenLight(g){
  const names=['dawnShade','duskShade','transfer','reverseTransfer'];
  const n=g.attributes.position.count;
  const data=new T.InterleavedBuffer(new Uint8Array(n*16),16);
  for(const [i,name] of names.entries()){
    const src=g.attributes[name].array;
    for(let j=0;j<n;j++){
      const offset=j*16+i*4;
      for(let k=0;k<4;k++)data.array[offset+k]=src[j*4+k];
    }
    g.setAttribute(name,new T.InterleavedBufferAttribute(data,4,i*4,true));
  }
}

export function applyStallLight(meshes,bytes,garden,reverse) {
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const header=4*(1+meshes.length);
  if(meshes.length!==5 || bytes.length<header || view.getUint32(0)!==0x534b5932)throw Error('Invalid sky transfer');
  let expected=header;
  for(const [i,mesh] of meshes.entries()){
    const count=mesh.geometry.attributes.position.count;
    if(view.getUint32(4+4*i,true)!==count)throw Error('Stale sky transfer for '+mesh.name);
    expected+=count*4;
  }
  if(expected!==bytes.length)throw Error('Truncated sky transfer');
  // Both baskets use the same weave but different rotations and neighbours.
  // Share every immutable buffer. The irradiance attribute is local to each.
  const reed=meshes[3].geometry;
  if(meshes[4].geometry===reed){
    const copy=new T.BufferGeometry();
    for(const [key,attr] of Object.entries(reed.attributes))copy.setAttribute(key,attr);
    copy.setIndex(reed.index);
    copy.boundingSphere=reed.boundingSphere?.clone()??null;
    copy.boundingBox=reed.boundingBox?.clone()??null;
    meshes[4].geometry=copy;
  }
  let shade=null;
  if(garden){
    const weights=gardenWeights(readGardenSun(meshes[1].geometry,garden));
    const early=uniform(new T.Vector4()).onRenderUpdate(()=>weights(sky.sunDir.value)[0]);
    const late=uniform(new T.Vector4()).onRenderUpdate(()=>weights(sky.sunDir.value)[1]);
    shade=dot(attribute('dawnShade','vec4'),early).add(dot(attribute('duskShade','vec4'),late));
  }
  let tissue=null;
  if(shade && reverse){
    try{
      readGardenReturn(meshes[1].geometry,reverse);
      tissue=attribute('tissue','float');
    }catch(error){console.warn('Using single-sided flower transfer',error)}
  }
  let offset=header;
  for(const mesh of meshes){
    const end=offset+4*mesh.geometry.attributes.position.count;
    mesh.geometry.setAttribute('transfer',new T.Uint8BufferAttribute(bytes.subarray(offset,end),4,true));
    let transfer=attribute('transfer','vec4');
    const botanical=mesh===meshes[1];
    if(botanical && tissue){
      packGardenLight(mesh.geometry);
      // Keep fruit, seeds and stems opaque even when viewed from inside.
      const weight=select(frontFacing,tissue,select(tissue.greaterThan(0),tissue.oneMinus(),0));
      transfer=mix(transfer,attribute('reverseTransfer','vec4'),weight);
    }
    // The open fraction also attenuates uniform environment fill where
    // reeds cross or the fruit touch. The deck has its own contact map.
    if(mesh!==meshes[2]){
      const open=clamp(dot(transfer,vec4(1)),0,1);
      mesh.material.aoNode=open.mul(mesh===meshes[0]?.50:.72).add(mesh===meshes[0]?.50:.28);
    }
    mesh.material.setupLightingModel=()=>new StallLight(botanical?shade:null,transfer,botanical?tissue:null);
    mesh.material.needsUpdate=true;
    offset=end;
  }
}

export async function loadStallLight(meshes) {
  const optional=url=>fetch(url).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  const [response,garden,reverse]=await Promise.all([
    fetch(new URL('../data/market_transfer.bin',import.meta.url)),
    optional(new URL('../data/garden-sun.bin',import.meta.url)),
    optional(new URL('../data/garden-return.bin',import.meta.url))
  ]);
  if(!response.ok)throw Error('Missing sky transfer');
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(garden){
    try{return applyStallLight(meshes,bytes,new Uint8Array(garden),reverse&&new Uint8Array(reverse))}
    catch(error){console.warn('Using ambient transfer without flower contact',error)}
  }
  applyStallLight(meshes,bytes);
}

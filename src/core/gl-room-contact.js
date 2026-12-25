import {BufferAttribute,DataTexture,RedFormat,LinearFilter,LinearMipmapLinearFilter} from 'three';
import {roleOf} from './roles.js';

// A centimetre-scale shadow below a pot or bench must stay put when the
// camera turns, the origin shifts or the room streams back into view.
export function decodeRoomContacts(bytes){
  const size=new DataView(bytes).getUint32(0,true);
  if(size>65536||size+4>bytes.byteLength)throw Error('Invalid floor contact header');
  const {version,samples,entries}=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)));
  if(version!==1||samples!==768||!Array.isArray(entries)||!entries.length)throw Error('Unknown floor contact layout');
  let offset=4+size;
  const maps=new Map();
  for(const {receiver,w,h,dx,dz,x0,z0} of entries){
    if(typeof receiver!=='string'||maps.has(receiver)||!(dx>0&&dz>0)||
        ![w,h].every(n=>Number.isInteger(n)&&n>0&&n<=2048)||offset+w*h>bytes.byteLength)
      throw Error('Invalid floor contact entry');
    const texture=new DataTexture(new Uint8Array(bytes,offset,w*h),w,h,RedFormat);
    texture.name='Floor visibility '+receiver;
    texture.channel=2;
    texture.magFilter=LinearFilter;
    texture.minFilter=LinearMipmapLinearFilter;
    texture.generateMipmaps=true;
    texture.needsUpdate=true;
    if(receiver==='agora'&&(!Number.isFinite(x0)||!Number.isFinite(z0)))
      throw Error('Missing market bounds');
    maps.set(receiver,{texture,dx,dz,x0,z0});
    offset+=w*h;
  }
  if(offset!==bytes.byteLength)throw Error('Unexpected floor contact data');
  return maps;
}

/** The maps, filled when `ready` says so. */
export function roomContactMaps(){
  const maps=new Map();
  return Object.assign(maps,{ready:loadRoomContacts().then(come=>{for(const [name,entry] of come)maps.set(name,entry)})});
}
export async function loadRoomContacts(){
  const layers=await Promise.all([
    new URL('../data/irradiance/rooms.bin',import.meta.url),
    new URL('../data/irradiance/agora.bin',import.meta.url),
  ].map(async url=>{
    const response=await fetch(url);
    if(!response.ok)throw Error('Missing ground contacts. Run npm run bake:rooms and npm run bake:market.');
    return decodeRoomContacts(await response.arrayBuffer());
  }));
  return new Map([...layers[0],...layers[1]]);
}

// Road positions are already authored in city metres. Mapping these,
// rather than modelView positions, keeps contacts fixed across rebases.
// Only the ground should inherit this layer of indirect shading.
export function marketContact(maps,mesh){
  const entry=maps?.get('agora');
  if(!entry||mesh.isInstancedMesh||roleOf(mesh).contact!=='agora')return;
  const g=mesh.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  const {texture,x0,z0,dx,dz}=entry;
  if(max.x<x0||min.x>x0+dx||max.z<z0||min.z>z0+dz)return;
  if(!g.attributes.uv2){
    const p=g.attributes.position,uv=new BufferAttribute(new Float32Array(p.count*2),2);
    for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-x0)/dx,(p.getZ(i)-z0)/dz);
    g.setAttribute('uv2',uv);
  }
  return texture;
}

// Use a separate UV channel. The mosaic uses V towards the back wall,
// while the bake enumerates rows towards the door.
export function floorContact(maps,mesh){
  const entry=maps?.get(mesh.userData?.roomContact);
  if(!entry)return;
  const g=mesh.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  const dx=max.x-min.x,dz=max.z-min.z;
  if(Math.abs(entry.dx-dx)>.001||Math.abs(entry.dz-dz)>.001)return;
  const p=g.attributes.position;
  if(!g.attributes.uv2){
    const uv=new BufferAttribute(new Float32Array(2*p.count),2);
    for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-min.x)/dx,(p.getZ(i)-min.z)/dz);
    g.setAttribute('uv2',uv);
  }
  return entry.texture;
}

// Split boards have continuous long grain across their bevels. One draw
// includes legs, end rails, battens and wooden pins. The contact map uses
// a separate projection in table coordinates, independent of the wood UVs.
import * as T from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getPbrSet } from '../materials/pbr_textures.js';
import {declareRole} from '../core/roles.js';

export const tableSpec={x:222.43,z:59.97,w:1.32,d:.52,h:.91,columns:256,rows:100};

export function timberStand(group,floor,fence,supports=[]){
  const {x,z,w,d,h}=tableSpec;
  const top=floor(x,z)+h, parts=[];
  function wood(g,dx,dy,dz,axis,offset,pigment){
    const {position:p,normal:n,uv}=g.attributes;
    const colors=new Float32Array(p.count*3), coord=new Float32Array(p.count*2);
    const tint=new T.Color(pigment), c=new T.Color();
    for(let i=0;i<p.count;i++){
      const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);
      const along=[X,Y,Z][axis], end=Math.abs([n.getX(i),n.getY(i),n.getZ(i)][axis]);
      const across=axis===0?Z+Y:axis===1?X-Z:X+Y;
      uv.setXY(i,offset+across*.64,.49+along*.63+offset*.13);
      const edge=1-Math.max(Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i)));
      c.copy(tint).multiplyScalar((1-.36*end)*(1+edge*.58)).toArray(colors,i*3);
      coord[i*2]=.5+(X+dx)/w;
      coord[i*2+1]=dy+Y>=-.006?.5+(Z+dz)/d:0;
    }
    g.setAttribute('uv1',new T.BufferAttribute(coord,2));
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    parts.push(g.translate(dx,dy,dz));
  }
  for(let j=0;j<5;j++){
    const depth=d*.2-.0026;
    wood(new RoundedBoxGeometry(w+.007*Math.sin(4*j),.058,depth,3,.0038),
      .003*Math.cos(j*1.71),-.029,(j-2)*d*.2,0,[.411,.16,.713,.285,.863][j],
      [0xd9a178,0xe3ae80,0xc7956c,0xdba679,0xe4b685][j]);
  }
  for(const dx of [-w*.41,w*.41]){
    wood(new RoundedBoxGeometry(.082,.052,d-.013,2,.003),dx,-.084,0,2,.57,0xc29370);
    for(const dz of [-d*.41,d*.41]){
      const bottom=floor(x+dx,z+dz)-.09-top;
      wood(new RoundedBoxGeometry(.067,-bottom-.11,.066,2,.003),
        dx,(bottom-.11)/2,dz,1,.45+dx*.4+dz*.2,0xb68966);
      fence(x+dx,z+dz,.108,h);
      const pin=new T.CylinderGeometry(.007,.007,.061,11).toNonIndexed();
      wood(pin,dx,-.029,dz,1,.33,0x906440);
    }
  }
  for(const dz of [-d*.41,d*.41]){
    wood(new RoundedBoxGeometry(w*.82-.067,.073,.038,2,.0025),0,-.145,dz,0,.64+dz,0xb4865e);
  }
  const tableCount=parts.reduce((n,g)=>n+g.attributes.position.count,0);
  for(const pole of supports)parts.push(pole.translate(-x,-top,-z));
  const mat=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:1});
  const mesh=new T.Mesh(mergeGeometries(parts,false),mat);
  mesh.name='Tripods:wood';declareRole(mesh,{front:'opening'});
  mesh.userData.tableCount=tableCount;
  mesh.position.set(x,top,z);
  mesh.userData.noMerge=true;
  mesh.userData.streetDetailMaxDist=112;
  mesh.receiveShadow=mesh.castShadow=true;
  group.add(mesh);
  if(typeof window!=='undefined' && typeof window.Image==='function'){
    const {map,normalMap,roughnessMap}=getPbrSet('rough_wood');
    Object.assign(mat,{map,normalMap,roughnessMap});
    mat.normalScale.setScalar(.53);
  }
  return mesh;
}

export function contactMap(bytes){
  const {columns,rows}=tableSpec;
  if(bytes.length!==columns*rows)throw Error('Wrong dimensions for market contact map');
  const tex=new T.DataTexture(bytes,columns,rows,T.RedFormat);
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;
  tex.channel=1;
  tex.needsUpdate=true;
  return tex;
}

export async function loadContact(stand){
  const response=await fetch(new URL('../data/market_contact.bin',import.meta.url));
  if(!response.ok)throw Error('Missing tabletop ambient visibility');
  stand.material.aoMap=contactMap(new Uint8Array(await response.arrayBuffer()));
  stand.material.needsUpdate=true;
}

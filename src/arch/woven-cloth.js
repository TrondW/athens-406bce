import {BufferAttribute,DataTexture,RepeatWrapping,LinearMipmapLinearFilter,
  MeshStandardMaterial,DoubleSide} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';

// A strip of plain weave, periodically wrapped along both thread axes.
export function plainWeave(){
  const n=128,bytes=new Uint8Array(4*n*n),rnd=mulberry32(406067);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(x+y*n)*4;
    const warp=Math.sin(Math.PI*x/4),weft=Math.sin(Math.PI*y/4);
    const knot=warp*weft;
    const shade=200+37*knot+17*rnd()-19*Math.abs(Math.cos(x*Math.PI/2));
    bytes[i]=bytes[i+1]=bytes[i+2]=shade;
    bytes[i+3]=255;
  }
  const map=new DataTexture(bytes,n,n);
  map.wrapS=map.wrapT=RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

// Surface auxiliary coordinates are distances on the flat cloth in metres.
// Keep thread spacing fixed as the hanging or stuffing distorts the fabric.
export function wovenMaterial(geometry,color,weave){
  const aux=geometry.attributes.aux,uv=new Float32Array(aux.count*2);
  for(let i=0;i<aux.count;i++){
    uv[i*2]=aux.getX(i)*14;
    uv[i*2+1]=aux.getY(i)*14;
  }
  geometry.setAttribute('uv',new BufferAttribute(uv,2));
  geometry.deleteAttribute('aux');
  return new MeshStandardMaterial({color,roughness:.91,side:DoubleSide,
    map:weave,bumpMap:weave,bumpScale:.0012});
}

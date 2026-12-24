// Static canopy shelter and soil contact. The actual sun direction and
// cast shadows stay live. Terrain and trees share unrebased local metres.
import {DataTexture,RedFormat,LinearFilter,LinearMipMapLinearFilter} from 'three/webgpu';

export const groveSpan=2304;
let map;

export function groveTexture(){
  if(!map){
    const size=3072;
    map=new DataTexture(new Uint8Array(size*size),size,size,RedFormat);
    map.name='Attica · ground shelter';
    map.minFilter=LinearMipMapLinearFilter;
    map.magFilter=LinearFilter;
    map.generateMipmaps=true;
    map.needsUpdate=true;
  }
  return map;
}

// Brush in metres. Keep a black gutter around the tile so the untouched
// hinterland samples open sky with ClampToEdge. Retain the strongest
// contribution in overlapping thickets to avoid dark bands.
export function shelter(data,size,span,stands){
  data.fill(0);
  const scale=size/span;
  for(const [spots,radius,amount] of stands){
    for(const spot of spots){
      const x=spot.x*scale+size*.5-.5,z=spot.z*scale+size*.5-.5;
      const a=Math.max(1.3,scale*radius*spot.sx);
      const b=Math.max(1.3,scale*radius*(spot.sz??spot.sx)*.84);
      const limit=Math.max(a,b);
      const lowX=Math.max(1,Math.ceil(x-limit)),highX=Math.min(size-2,Math.floor(x+limit));
      const lowZ=Math.max(1,Math.ceil(z-limit)),highZ=Math.min(size-2,Math.floor(z+limit));
      const ca=Math.cos(spot.yaw),sa=Math.sin(spot.yaw);
      for(let j=lowZ;j<=highZ;j++)for(let i=lowX;i<=highX;i++){
        const u=(ca*(i-x)-sa*(j-z))/a,v=(sa*(i-x)+ca*(j-z))/b;
        const falloff=1-u*u-v*v;
        if(falloff<=0)continue;
        const ground=falloff*falloff;
        const root=Math.max(0,1-((i-x)**2+(j-z)**2)/1.75);
        const strength=amount*(.54*ground+.46*root);
        const k=j*size+i;
        data[k]=Math.max(data[k],Math.round(255*strength));
      }
    }
  }
}

// Every planted crown, also those outside the map. green-ground.js reads them.
let planted=[];
export const treeStands=()=>planted;
export function plantGroves(stands){
  planted=stands;
  const tex=groveTexture();
  shelter(tex.image.data,tex.image.width,groveSpan,stands);
  tex.needsUpdate=true;
}

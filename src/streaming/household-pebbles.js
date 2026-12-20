// Two conjectural pavements for the musician's court and the weaving
// workshop. Both are laid directly into the raised floor's existing UVs.
// Their relief and colour share exactly the same stones. Contact lighting
// remains on the separate room bake, including after a cache remount.
import {DataTexture,LinearFilter,LinearMipmapLinearFilter,MeshStandardMaterial,RedFormat,
  SRGBColorSpace} from 'three/webgpu';

const slate=[56,59,60],blue=[64,86,95],red=[145,77,55],honey=[177,136,80];
const pale=[220,208,179],flint=[183,174,151];

function pigment(musician,x,z,w,d){
  const a=w/2-Math.abs(x),b=d/2-Math.abs(z);
  const margin=Math.min(a,b),run=a<b?z:x;
  if(musician){
    // A running wave in the border. Leave the centre free between two
    // diamonds so the rehearsal table does not cover a central picture.
    if(margin<.09)return flint;
    if(margin<.157||margin>.498&&margin<.563)return slate;
    if(margin<.498){
      const turn=run*13.5,crest=(margin-.325)*6;
      const h=crest+.58*Math.sin(turn+crest*1.27);
      return h<-.15?blue:h<.13?honey:pale;
    }
    if(margin>.621&&margin<.662)return red;
    const k=Math.abs(Math.abs(x)-2.35)+Math.abs(z);
    if(k<.12)return honey;
    if(k<.25||k>.62&&k<.69)return slate;
    if(k<.42)return blue;
    if(k>.48&&k<.53)return red;
    return pale;
  }
  // A narrow stepped border following the lozenges on the warp.
  if(margin<.066)return flint;
  if(margin<.114||margin>.352&&margin<.394)return red;
  if(margin>.43&&margin<.459)return slate;
  if(margin<.352){
    const pitch=.288;
    const lozenge=Math.abs(run-pitch*Math.round(run/pitch))+.98*Math.abs(margin-.229);
    return lozenge<.05?red:lozenge<.105?pale:lozenge<.141?slate:honey;
  }
  return flint;
}

export function householdPebbles(w,d,seed){
  const musician=seed===2;
  const nx=Math.round(w*31),ny=Math.round(d*31);
  const width=nx*5,height=ny*5;
  const rgba=new Uint8Array(4*width*height),relief=new Uint8Array(width*height);
  let state=seed+406;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  // Fill the interstices with lime, then seat each cobble at its own
  // angle, retaining the higher surface where their rounded edges meet.
  for(let i=0;i<relief.length;i++){
    const v=128+18*rand();
    rgba[i*4]=v+12;rgba[i*4+1]=v;rgba[i*4+2]=v-14;rgba[i*4+3]=255;
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const u=(i+.5)*5+.84*(rand()-.5)+(j%2-.5)*1.65,v=(j+.5)*5+1.41*(rand()-.5);
    const x=w*(u/width-.5),z=d*(v/height-.5);
    const color=pigment(musician,x,z,w,d);
    const tone=.87+.22*rand()+.028*Math.sin(x*4-z*11)+.035*Math.cos(x*1.57+z*2);
    const angle=rand()*Math.PI,c=Math.cos(angle),s=Math.sin(angle);
    const dx=2.28+.64*rand(),dz=2.03+.53*rand();
    for(let b=Math.max(0,j*5-2);b<Math.min(height,j*5+7);b++)
      for(let a=Math.max(0,i*5-2);a<Math.min(width,i*5+7);a++){
        const du=a+.5-u,dv=b+.5-v;
        const h=1-((du*c+dv*s)/dx)**2-((du*s-dv*c)/dz)**2;
        if(h<=0)continue;
        const k=b*width+a,bulge=Math.sqrt(h);
        if(relief[k]>bulge*225)continue;
        relief[k]=bulge*225;
        const light=tone*(.85+.15*bulge),warmth=rand()*8-4;
        rgba[4*k]=Math.min(255,color[0]*light+warmth);
        rgba[4*k+1]=color[1]*light;
        rgba[4*k+2]=color[2]*light-warmth;
      }
  }
  const map=new DataTexture(rgba,width,height),bumpMap=new DataTexture(relief,width,height,RedFormat);
  map.colorSpace=SRGBColorSpace;
  for(const t of [map,bumpMap]){
    t.generateMipmaps=true;
    t.minFilter=LinearMipmapLinearFilter;
    t.magFilter=LinearFilter;
    t.anisotropy=4;
    t.needsUpdate=true;
  }
  return new MeshStandardMaterial({name:musician?'choragos:wave-pavement':'weaver:lozenge-pavement',
    roughness:.89,bumpScale:.0024,map,bumpMap});
}

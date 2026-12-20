import {BufferGeometry,DataTexture,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,
  MeshStandardNodeMaterial,RedFormat,RGBAFormat,SRGBColorSpace} from 'three/webgpu';
import {RNG} from '../core/rng.js';

// The liquid touches the inside of the vessel at y=0. A shallow
// meniscus bends the reflected highlight up the last few millimetres.
export function liquidSurface(radius,segments){
  const xyz=[0,-.0016,0],uv=[.5,.5],faces=[];
  for(const [inset,y] of [[.006,-.0016],[.002,-.0014],[.0007,-.00086],[0,0]]){
    const r=radius-inset,base=xyz.length/3;
    for(let j=0;j<segments;j++){
      const a=j*2*Math.PI/segments,x=r*Math.sin(a),z=r*Math.cos(a);
      xyz.push(x,y,z);
      uv.push(.5+.5*x/radius,.5+.5*z/radius);
      const i=base+j,k=base+(j+1)%segments;
      if(base===1)faces.push(0,i,k);
      else faces.push(i-segments,i,k,k,k-segments,i-segments);
    }
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

function texture(pixels,width,format=RedFormat){
  const map=new DataTexture(new Uint8Array(pixels.buffer),width,width,format);
  if(format===RGBAFormat)map.colorSpace=SRGBColorSpace;
  map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// The disturbance starts beside the rope where it enters the water.
// Use relief alone so the glints follow the sky and the viewing angle.
export function wellWater(){
  const w=160,relief=new Uint8ClampedArray(w*w);
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const x=.574*((i+.5)/w-.5),z=.574*((j+.5)/w-.5);
    const d=Math.hypot(x-.175,z-.159);
    const wave=Math.cos(133*d+.6*Math.sin(x*13))*Math.exp(-8*d);
    relief[i+j*w]=128+91*wave+7*Math.sin(62*x+3*Math.sin(26*z));
  }
  return new MeshStandardNodeMaterial({name:'Well water',color:0x132f36,roughness:.105,
    bumpMap:texture(relief,w),bumpScale:.0013});
}

// The cooking pot contains a pulse stew. Build its colour and relief
// together so that the liquid, split lentils and leaves catch the warm
// light at their own angles and can still share a single draw.
export function lentilStew(){
  const w=256,rand=new RNG(1607);
  const rgb=new Uint8ClampedArray(4*w*w),relief=new Uint8ClampedArray(w*w);
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const k=i+j*w,u=i/w-.5,v=j/w-.5;
    const ripple=Math.sin(77*u+3*Math.cos(21*v))+.5*Math.sin(81*v+19*u);
    const grain=rand.range(-1,1);
    const edge=Math.min(1,Math.pow(2*Math.hypot(u,v),7));
    const tone=grain*6+ripple*4-36*edge+Math.sin(35*v+2*Math.cos(9*u))*8;
    rgb.set([123+tone,74+tone*.79,34+tone*.54,255],4*k);
    relief[k]=102+grain*6+ripple*5;
  }
  for(let j=0;j<650;j++){
    const herb=j>=607;
    const [u,v]=rand.disk(),x=w*(.5+.459*u),z=w*(.5+.459*v);
    const a=rand.range(0,Math.PI),c=Math.cos(a),s=Math.sin(a);
    const r=herb?rand.range(3,7):rand.range(1.7,3.5);
    const width=herb?rand.range(.21,.37):rand.range(.57,1);
    const tone=herb?[93,99,41]:rand.pick([[181,132,58],[159,103,51],[118,94,46],[154,120,68]]);
    const lift=rand.range(.27,.98);
    for(let y=Math.ceil(z-r);y<=z+r;y++)for(let i=Math.ceil(x-r);i<=x+r;i++){
      const dx=i-x,dz=y-z;
      const d=Math.hypot(c*dx-s*dz,(s*dx+c*dz)/width)/r;
      if(d>=1)continue;
      const k=i+w*y,h=Math.sqrt(1-d*d)*lift;
      for(let b=0;b<3;b++)rgb[4*k+b]+=(tone[b]-rgb[4*k+b])*lift-27*(1-h);
      relief[k]=79+149*h;
    }
  }
  return new MeshStandardNodeMaterial({name:'Lentil stew',map:texture(rgb,w,RGBAFormat),
    roughness:.38,bumpMap:texture(relief,w),bumpScale:.0021});
}

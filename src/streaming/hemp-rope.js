import {DataTexture,LinearFilter,LinearMipmapLinearFilter,MeshStandardNodeMaterial,RepeatWrapping,SRGBColorSpace} from 'three/webgpu';

// Three strands pass the same point in one full turn. The chart repeats
// along the length every third of a turn, and once round the cord.
export function laidHemp(){
  const w=64,h=96,pixels=new Uint8ClampedArray(w*h*4),tau=Math.PI*2;
  let seed=305;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=tau*(x+.5)/w,v=tau*(y+.5)/h,k=4*(x+y*w);
    const grit=((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5;
    const seam=3*v-u+.075*Math.sin(2*u+v)+.031*Math.cos(6*u+4*v);
    const crown=.5+.5*Math.cos(seam);
    const yarn=Math.sin(23*v+3*u+.83*Math.sin(5*v-u))+.46*Math.cos(34*v+5*u);
    const tone=8+12*crown-49*(1-crown)**4+5*yarn+19*grit;
    pixels[k]=143+tone;pixels[k+1]=116+.85*tone;pixels[k+2]=80+.66*tone;pixels[k+3]=255;
  }
  const map=new DataTexture(new Uint8Array(pixels.buffer),w,h);
  map.colorSpace=SRGBColorSpace;
  map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;
  map.wrapS=map.wrapT=RepeatWrapping;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return new MeshStandardNodeMaterial({map,bumpMap:map,bumpScale:.0024,roughness:.95});
}

export function ropeCharts(parts){
  for(const g of parts){
    const uv=g.attributes.uv,p=g.parameters;
    if(!uv)continue;
    let repeat=0;
    if(g.type==='TorusGeometry')repeat=p.radius*p.arc/(4.4*p.tube);
    if(g.type==='TubeGeometry'&&p.radius<.04)repeat=p.path.getLength()/(4.4*p.radius);
    if(repeat){
      if(p.closed||g.type==='TorusGeometry')repeat=Math.max(1,Math.round(repeat));
      for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*repeat);
    }else{
      // Flat sandal straps and small fasteners share this draw. Keep
      // their plain colour instead of wrapping the braid across them.
      for(let j=0;j<uv.count;j++)uv.setXY(j,.8,.5);
    }
  }
  return parts;
}

// Quarry blanks dressed on the bedding planes, left rough on the four
// standing faces. Small tool scars break the arrises without lifting a stack.
import {BufferGeometry,Float32BufferAttribute} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';

export function quarryBlank(width,height,depth,x,y,z,seed){
  const rng=mulberry32(seed),points=[];
  const w=width/2,d=depth/2,h=height/2;
  const sides=[[w,d],[-w,d],[-w,-d],[w,-d]];
  const rings=[-h,-h+.025,-h*.43,h*.2,h-.034,h].map((b,j)=>{
    const edge=j===0||j===5,ring=[];
    for(let i=0;i<4;i++){
      const [a,c]=sides[i],[u,v]=sides[(i+1)%4];
      for(let k=0;k<6;k++){
        const t=(k+rng()*.36)/6;
        const inset=(edge?.019:.002)+rng()**3*(edge?.031:.014);
        const cut=(p,q)=>p===q?p-Math.sign(p)*inset:(p+t*(q-p))*(edge?.92:.975);
        ring.push([cut(a,u),b+(edge?0:(rng()-.5)*.021),cut(c,v)]);
      }
    }
    return ring;
  });
  const tri=(a,b,c)=>points.push(...a,...b,...c);
  for(let j=0;j<rings.length;j++){
    const ring=rings[j],next=rings[j+1];
    for(let k=0;k<ring.length;k++){
      const l=(k+1)%ring.length;
      if(j===0)tri([0,-h,0],ring[k],ring[l]);
      if(next){
        tri(ring[k],next[k],next[l]);
        tri(ring[k],next[l],ring[l]);
      }else tri([0,h,0],ring[l],ring[k]);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(points,3));
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(points.length/3*2),2));
  g.computeVertexNormals();
  return g.translate(x,y,z);
}

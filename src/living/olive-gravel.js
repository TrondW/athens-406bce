// Fractured limestone gathers in the lee of the roots. Low clusters of
// angular chips follow the slope and thin out at the travelled edge.
// This detail shares the existing stationary Tripods draw.
import {BufferGeometry,Float32BufferAttribute,Color} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';

export function oliveGravel(ground,rests){
  const random=mulberry32(5411),positions=[],colours=[];
  const shades=[0xa69b82,0x95856a,0xab9878,0x867459,0xbbac94,0x796552];
  const accepted=[];
  const triangle=(a,b,c,tint,amount)=>{
    positions.push(...a,...b,...c);
    for(let i=0;i<3;i++)colours.push(tint.r*amount,tint.g*amount,tint.b*amount);
  };
  for(let cluster=0;cluster<22;cluster++){
    const bearing=cluster*2.39996+random()*.36;
    const distance=.48+random()**2*1.03;
    const u=Math.cos(bearing),v=Math.sin(bearing);
    for(let j=0;j<13;j++){
      const reach=distance+random()*.51,across=(random()-.5)*(.15+j*.025);
      const x=215.74+u*reach-v*across,z=60.39+v*reach+u*across;
      const size=j===0 ? .044+random()*.035 : .009+random()**3*.029;
      if(Math.hypot(x-215.74,z-60.39)>1.94||x>=217.2)continue;
      if(rests.some(([a,b,,scale])=>Math.hypot(a-x,b-z)<scale*.69+size))continue;
      if(accepted.some(p=>(p.x-x)**2+(p.z-z)**2<(p.size+size)**2))continue;
      const y=ground(x,z),height=size*(.3+.35*random());
      const a=random()*Math.PI*2,aspect=.47+random()*.44;
      const n=5+Math.floor(random()*3),skirt=[],top=[];
      const tint=new Color(shades[Math.floor(random()*shades.length)]);
      for(let k=0;k<n;k++){
        const angle=(k+random()*.37)*2*Math.PI/n;
        const r=size*(.8+.2*random()),l=r*Math.sin(angle),w=r*aspect*Math.cos(angle);
        const dx=l*Math.cos(a)-w*Math.sin(a),dz=l*Math.sin(a)+w*Math.cos(a);
        const base=ground(x+dx,z+dz);
        if(Math.abs(base-y)>size*.45)break;
        skirt.push([x+dx,base-Math.min(.003,.15*size),z+dz]);
        const bevel=.45+random()*.32;
        top.push([x+dx*bevel,y+(base-y)*bevel+height*(.55+.39*random()),z+dz*bevel]);
      }
      if(skirt.length!==n)continue;
      accepted.push({x,z,size});
      const peak=[x,y+height,z];
      for(let k=0;k<n;k++){
        const next=(k+1)%n;
        triangle(top[k],top[next],peak,tint,.85+.24*random());
        triangle(skirt[k],skirt[next],top[next],tint,.54);
        triangle(skirt[k],top[next],top[k],tint,.7);
      }
    }
  }
  if(!positions.length)return null;
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colours,3));
  geometry.setAttribute('uv',new Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
  geometry.computeVertexNormals();
  return geometry;
}

import {standable} from './ground.js';
import {BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {getPbrSet} from '../materials/pbr_textures.js';

// A shallow, conjectural ford below Agrai. Interpolate the actual water
// ribbon across the reach so each individual stone clears the current.
export const FORD_X=560.12;
function crossing(water){
  const {position:p}=water.geometry.attributes;
  const x=FORD_X;
  const middle=i=>(p.getX(i)+p.getX(i+1))*.5;
  let k=0;
  while(k+3<p.count&&middle(k+2)>x)k+=2;
  const dx=p.getX(k)-p.getX(k+1),dz=p.getZ(k)-p.getZ(k+1);
  const width=Math.hypot(dx,dz),c=dz/width,s=dx/width;
  const z=(p.getZ(k)+p.getZ(k+1))*.5-(x-middle(k))*s/c;
  return (u,v)=>{
    let i=k;
    const X=x+u*c;
    if(X>middle(i))i-=2;
    if(X<middle(i+2))i+=2;
    const t=(X-middle(i))/(middle(i+2)-middle(i)),r=.5-v/width;
    const a=p.getY(i+1),b=p.getY(i+2);
    const y=t+r<=1?p.getY(i)*(1-t-r)+a*r+b*t:
      p.getY(i+3)*(t+r-1)+a*(1-t)+b*(1-r);
    return [X+v*s,y,z-u*s+v*c];
  };
}

export function ilissosFord(water,soil){
  const point=crossing(water),rng=mulberry32(406083);
  const p=[],uv=[],color=[],index=[];
  function add(x,y,z,a){
    const i=p.length/3;
    p.push(x,y,z);
    uv.push(x*.39,z*.39);
    color.push(1.06*a,.98*a,.88*a);
    return i;
  }

  // The submerged gravel tapers into the bed on both sides. Small
  // stones in the gaps keep the footing close to the water surface.
  const across=[-1.9,-1.06,-.67,-.35,0,.35,.67,1.06,1.9];
  for(let j=0;j<=40;j++){
    const v=(j-20)*.245;
    for(let i=0;i<across.length;i++){
      const u=across[i]*(.86+.28*rng());
      const [x,y,z]=point(u,v);
      const edge=Math.max(0,Math.min(1,(Math.abs(u)-.64)/.84));
      const end=Math.max(0,Math.min(1,(Math.abs(v)-3.96)/.94));
      const wet=y-.009-.012*rng();
      const below=soil(x,z)-.09;
      const k=add(x,wet+(below-wet)*Math.max(edge,end),z,.44+.22*rng());
      if(i&&j){
        const a=k-across.length;
        index.push(a-1,k-1,k,a-1,k,a);
      }
    }
  }
  // Flat crowns with individual worn shoulders and a wet dark band.
  // The narrower ends point into the current at different angles.
  function stone(u,v,w,d,h,n){
    const [cx,waterline,cz]=point(u,v);
    const skew=(rng()-.5)*.34,tint=.86+rng()*.33;
    const top=waterline+h,base=p.length/3;
    for(let i=0;i<n;i++){
      const a=(i+.26*rng())*2*Math.PI/n;
      const du=w*(.91+.17*rng())*Math.cos(a);
      const dv=d*(.9+.15*rng())*Math.sin(a)+skew*du;
      const [x,,z]=point(u+du,v+dv);
      const ring=(r,y,t)=>add(cx+(x-cx)*r,y,cz+(z-cz)*r,t*tint);
      ring(1.02,Math.min(soil(x,z)-.12,waterline-.14),.29);
      ring(1,waterline+.003,.47);
      ring(.81,top-.015-rng()*.006,.83);
      ring(.55,top-.005+rng()*.007,.98);
      const b=base+4*i,next=base+4*((i+1)%n);
      for(let j=0;j<3;j++)index.push(b+j,b+j+1,next+j,next+j,b+j+1,next+j+1);
      index.push(b+3,base+4*n,next+3);
    }
    add(cx,top+.004,cz,tint);
  }
  for(let j=-5;j<=5;j++){
    const u=Math.sin(j*1.4)*.08+.08*(rng()-.5),v=j*.69+.032*(rng()-.5);
    stone(u,v,.41+.13*rng(),.316+.046*rng(),.043+.018*rng(),13);
    for(const side of [-1,1]){
      if(rng()<.33)continue;
      stone(side*(.62+.15*rng()),v+.27*(rng()-.5),.093+.076*rng(),.076+.064*rng(),.026+.019*rng(),8);
    }
  }
  const g=new BufferGeometry();
  for(const [name,values,n] of [['position',p,3],['color',color,3],['uv',uv,2]])
    g.setAttribute(name,new Float32BufferAttribute(values,n));
  g.setIndex(index);
  g.computeVertexNormals();
  const {map,normalMap}=getPbrSet('gravel_floor');
  const m=new MeshStandardMaterial({map,normalMap,vertexColors:true,roughness:.67});
  m.name='ilissos-washed-limestone';
  m.normalScale.setScalar(.44);
  const ford=new Mesh(g,m);
  ford.name='phaedrus-ilissos-stepping-stones';
  standable(ford);
  ford.receiveShadow=true;
  return ford;
}

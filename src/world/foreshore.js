// The tide leaves broken ribbons of shingle and bleached sticks. Use
// the visible sea-bed triangles, including just below the water surface.
// Everything here is shallow enough to step over.
import {BufferGeometry,Float32BufferAttribute,Color} from 'three';
import {RNG} from '../core/rng.js';
import {atticaGround} from './attica-ground.js';
import {TILE} from './ground-dressing-plan.js';

const stones=[0x8f8170,0x776348,0xcab790,0xe2d6b8,0x53504a,0x978875,0x775041];
const timber=[0x654631,0xb29975,0x736349];

export function tideline({ix,iz,x,z,seed},ground=atticaGround){
  if(Math.max(Math.abs(x),Math.abs(z))<1800||Math.abs(ground(x,z))>3)return;
  const rng=new RNG('tideline '+[ix,iz,seed]),pos=[],rgb=[],index=[];
  const color=new Color();
  // Close each rim a little below the actual face. Dark stone undersides
  // and slightly off-centre crowns give each cluster its own silhouette.
  function piece(u,v,angle,length,width,h,stick){
    const c=Math.cos(angle),s=Math.sin(angle),row=pos.length/3;
    color.set(rng.pick(stick?timber:stones));
    function vertex(a,b,y,k){
      const dx=u+a*c-b*s,dz=v+a*s+b*c;
      pos.push(dx,ground(x+dx,z+dz)+y,dz);
      rgb.push(color.r*k,color.g*k,color.b*k);
    }
    const sides=stick?4:7;
    for(let i=0;i<sides;i++){
      const t=(i+(stick ? .5 : 0))*Math.PI*2/sides;
      const a=length*Math.cos(t)*rng.range(.78,1.15);
      const b=-width*Math.sin(t)*rng.range(.8,1.1);
      vertex(a,b,-.015,.18);
      vertex(a*.86,b*.86,h*rng.range(.47,.82),rng.range(.64,.97));
      const j=row+i*2,k=row+(i+1)%sides*2;
      index.push(j,k,j+1,k,k+1,j+1,j+1,k+1,row+sides*2);
    }
    vertex(length*rng.range(-.21,.21),width*.1,h,1.17);
  }
  for(let j=0;j<22;j++){
    const u=rng.range(-TILE/2,TILE/2),v=rng.range(-TILE/2,TILE/2);
    const a=x+u,b=z+v,y=ground(a,b);
    if(!(y>-.065&&y<.53)||y>.2&&rng.chance(.67))continue;
    const dx=ground(a+.5,b)-ground(a-.5,b),dz=ground(a,b+.5)-ground(a,b-.5);
    if(Math.hypot(dx,dz)>.14)continue;
    const t=Math.atan2(dx,-dz)+rng.range(-.55,.55);
    const r=rng.range(.09,.32),n=rng.int(5,17);
    for(let i=0;i<n;i++){
      const along=rng.gauss(0,.85),across=rng.gauss(0,.29);
      const w=r*rng.range(.58,.89)/(1+.42*i);
      piece(u+along*Math.cos(t)-across*Math.sin(t),v+along*Math.sin(t)+across*Math.cos(t),
        t+rng.range(-1,1),w,w*rng.range(.39,.86),w*rng.range(.24,.69),false);
    }
    if(y>.01&&rng.chance(.26)){
      piece(u,v,t,rng.range(.45,1.26),.062,.073,true);
      piece(u,v,t+.53,.29,.025,.045,true);
    }
  }
  if(!pos.length)return;
  const geo=new BufferGeometry().setIndex(index);
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

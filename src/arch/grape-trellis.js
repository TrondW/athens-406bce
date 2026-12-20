// Timber shade at the wine terraces. Keep the post footprint and the
// shared texture of the Kerameikos vines. The joinery and growth are scenic.
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {MeshBuilder,boxC,tube} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {mulberry32} from '../core/rng.js';

// Leave the nearest two market booths, the west stair of the Odeion
// and the flank of the temple clear. Shorter spans use the same height.
export const festivalArbors=[
  {x:63.84,z:124,ry:.24},{x:69.04,z:134.56,ry:.35},
  {x:123.68,z:124.32,ry:-.22},{x:130.84,z:138.16,ry:.19,span:.89},
  {x:138.76,z:152.16,ry:-.18},{x:119.12,z:155.36,ry:.13,span:.76},
];

export function grapeTrellis({festival=false}={}){
  const wood=new MeshBuilder(),rand=mulberry32(festival?406612:4061842);
  const xPost=festival?2.852:2.5,zPost=festival?1.936:1.7;
  const rafterPitch=festival?.7:.8,outer=festival?4:3;
  const end=festival?2.975:2.6,steps=festival?34:26;
  const points=[],uv=[],tints=[],indices=[];
  // The map's petiole starts at (.5,0). Fix that point to a cane and
  // bend each side of the midrib. The tip droops independently.
  function sprig([x,y,z],yaw,tilt,length){
    const base=points.length/3;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const spread=.86+.29*rand(),fold=.099+.14*rand(),sag=.095+.16*rand();
    const light=.76+.43*rand(),warm=.89+.24*rand();
    for(let j=0;j<=2;j++)for(let k=0;k<=2;k++){
      const t=j*.5,u=(k-1)*.5;
      const along=length*t*Math.cos(tilt),across=length*u*spread;
      const h=length*(t*Math.sin(tilt)-sag*t*t-Math.abs(u)*fold);
      points.push(x+c*along-s*across,y+h,z+s*along+c*across);
      uv.push(k*.5,t);
      const tone=light*(.69+.31*t);
      tints.push(tone*warm,tone,tone*(2-warm));
      const n=base+j*3+k;
      if(j&&k)indices.push(n-4,n-3,n,n-4,n,n-1);
    }
  }
  function stem(curve,start,end,steps){
    tube(wood,(t,out)=>{
      const p=curve(t);
      out[0]=p[0];out[1]=p[1];out[2]=p[2];
    },t=>start+(end-start)*t,steps,5);
  }
  function runner(x,side){
    return [x,3.378+.036*Math.sin(x*Math.PI/rafterPitch),
      side*((festival?2.111:1.843)+.027*Math.sin(x*2.78+side))];
  }
  for(const side of [-1,1]){
    if(festival)boxC(wood,0,3.15,side*zPost,6.9,.20,.20,.008);
    else boxC(wood,0,3.18,side*zPost,5.6,.16,.16,.007);
    for(const sx of [-1,1]){
      if(festival)boxC(wood,sx*xPost,1.125,side*zPost,.24,4.05,.24,.009);
      else boxC(wood,sx*xPost,1.2,side*zPost,.18,4.10,.18,.008);
      wood.push().translate(sx*(xPost-.33),festival?2.793:2.829,side*zPost).rotateZ(sx*Math.PI/4);
      boxC(wood,0,0,0,.123,.798,.115,.007);
      wood.pop();
      const [x,y,z]=runner(sx*end,side);
      const root=t=>{
        const angle=8.83*(1-t)*sx*side;
        const c=Math.cos(angle),s=Math.sin(angle);
        const dx=x-sx*xPost,dz=z-side*zPost;
        const u=dx*c-dz*s,v=dx*s+dz*c;
        // Wind tight about each arris of the square corner post.
        const reach=festival&&t<1?(.155-.014*t)/Math.max(Math.abs(u),Math.abs(v)):1;
        return [sx*xPost+u*reach,(y+.85)*t-.85,side*zPost+v*reach];
      };
      stem(root,.044,.023,16);
      for(let i=8;i<16;i++){
        const p=root(i/16);
        const a=Math.atan2(p[2]-side*zPost,p[0]-sx*xPost);
        sprig(p,a+rand()-.5,.29+rand()*.7,.26+.182*rand());
        if(i>10)sprig(p,a-rand()*1.3,.28+rand()*.89,.31+.19*rand());
      }
    }
    const main=t=>runner(end*(t*2-1),side);
    stem(main,.024,.024,steps);
    for(let i=0;i<=steps;i++){
      const p=main(i/steps);
      const a=side*Math.PI*.5;
      if(rand()>.19)sprig(p,a+1.8*(rand()-.5),-.26-1.14*rand(),.38+.44*rand());
      sprig(p,a+3.1*(rand()-.5),.17+.55*rand(),.377+.27*rand());
      // Short hanging shoots between the larger vine runners. Attach
      // every petiole at a node along its own curved woody stalk.
      if(festival&&i%6===2){
        const drop=.4+rand()*.31,bend=.2*rand()-.1;
        const shoot=t=>[p[0]+bend*t+.067*Math.sin(7*t),p[1]-drop*t,p[2]+side*.145*Math.sin(2.7*t)];
        stem(shoot,.012,.004,5);
        for(let k=1;k<=5;k++)sprig(shoot(k/5),a+(k%2?1:-1)*(.66+.61*rand()),
          .08-.76*rand(),.24+.17*rand());
      }
    }
  }
  if(festival)for(let i=-2;i<=2;i++)boxC(wood,0,3.39,i*.8,6.7,.08,.08,.004);
  for(let j=-outer;j<=outer;j++){
    const x=j*rafterPitch;
    if(festival)boxC(wood,x,3.29,0,.11,.14,5,.006);
    else boxC(wood,x,3.30,0,.10,.12,3.9,.006);
    const a=runner(x,-1),b=runner(x,1);
    const cane=t=>{
      const lift=Math.sin(t*Math.PI);
      return [x+.121*lift*Math.cos(16*t+j),a[1]+lift*(.113+.106*Math.sin(12*t-j)),a[2]+(b[2]-a[2])*t];
    };
    stem(cane,.018,.013,13);
    for(let i=0;i<=13;i++)for(let k=0;k<3;k++){
      const yaw=i*2.37+j*1.62+k*2.094+1.13*rand();
      const edge=Math.abs(j)===outer&&Math.cos(yaw)*j>1.9;
      const tilt=edge?-.25-1.06*rand():.005+.91*rand();
      sprig(cane(i/13),yaw,tilt,.42+.34*rand());
    }
  }
  const frame=wood.geometry(),foliage=new BufferGeometry();
  ensureStoneUV(frame);
  foliage.setAttribute('position',new Float32BufferAttribute(points,3));
  foliage.setAttribute('uv',new Float32BufferAttribute(uv,2));
  foliage.setAttribute('color',new Float32BufferAttribute(tints,3));
  foliage.setIndex(indices);
  foliage.computeVertexNormals();
  return {frame,foliage};
}

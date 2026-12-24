// Low retaining walls between neighbouring terraces: poros in level courses on
// a footing in the ground. The top course is cut to the slope of the bank, so
// the coping runs down unbroken, and a square post closes an open end.
import {Mesh} from 'three/webgpu';
import {MeshBuilder,boxC,quadOut} from './geom.js';
import {stoneGeometry} from './civic-stone.js';
import {mulberry32} from '../core/rng.js';

export const terraceWallWidth=.56;
const course=.42,cap=.17;
// A block from z0 to z1 whose top falls from ya to yb.
function wedge(b,w,z0,z1,y0,ya,yb,aux){
  const x=w/2,q=(p,dir)=>quadOut(b,...p,dir,aux);
  for(const s of [-1,1])q([[s*x,y0,z0],[s*x,y0,z1],[s*x,yb,z1],[s*x,ya,z0]],[s,0,0]);
  q([[-x,ya,z0],[x,ya,z0],[x,yb,z1],[-x,yb,z1]],[0,1,0]);
  q([[-x,y0,z0],[x,y0,z0],[x,ya,z0],[-x,ya,z0]],[0,0,-1]);
  q([[-x,y0,z1],[x,y0,z1],[x,yb,z1],[-x,yb,z1]],[0,0,1]);
}
export function terraceWallMesh(parent,walls,material,name='Agora:terrace-walls'){
  const b=new MeshBuilder(),rnd=mulberry32(406811),tone=()=>[0,0,.93+.12*rnd(),0];
  const c=Math.cos(parent.rotation.y),s=Math.sin(parent.rotation.y);
  for(const {x,z,yaw,length,foot,a,b:e,last,posts=last?[1]:[]} of walls){
    const dx=x-parent.position.x,dz=z-parent.position.z,h=length/2;
    b.push().translate(dx*c-dz*s,-parent.position.y,dx*s+dz*c).rotateY(yaw-parent.rotation.y);
    const line=q=>a+(e-a)*(q+h)/length-cap;
    // The packing behind the faces keeps every joint shut.
    wedge(b,terraceWallWidth-.11,-h,h,foot,line(-h),line(h),[0,0,.72,0]);
    for(let j=Math.floor(foot/course);j*course<line(-h);j++){
      const y0=Math.max(foot,j*course),y1=(j+1)*course,cut=(j%2?.3:.68)*length-h;
      for(const [p,q] of [[-h,cut],[cut,h]]){
        const ya=Math.min(y1,line(p)),yb=Math.min(y1,line(q));
        if(ya<=y0+.03)continue;
        if(ya===y1&&yb===y1)boxC(b,(rnd()-.5)*.012,(y0+y1)/2,(p+q)/2,terraceWallWidth-.06,y1-y0-.004,q-p-.004,.012,tone());
        else wedge(b,terraceWallWidth-.06,p+.002,q-.002,y0,ya,Math.max(yb,y0),tone());
      }
    }
    // The coping: one long slab to a length, laid on the rake.
    const w=(terraceWallWidth+.08)/2,t=tone(),u=.022,yt=q=>line(q)+cap,p=-h+.002,q=h-.002;
    for(const k of [-1,1]){
      quadOut(b,[k*w,line(p),p],[k*w,line(q),q],[k*w,yt(q)-u,q],[k*w,yt(p)-u,p],[k,0,0],t);
      quadOut(b,[k*w,yt(p)-u,p],[k*w,yt(q)-u,q],[k*(w-u),yt(q),q],[k*(w-u),yt(p),p],[k,1,0],t);
      quadOut(b,[k*w,line(p),p],[k*w,line(q),q],[0,line(q),q],[0,line(p),p],[0,-1,0],t);
      quadOut(b,[-w,line(k*h),k*(h-.002)],[w,line(k*h),k*(h-.002)],[w-u,yt(k*h),k*(h-.002)],[u-w,yt(k*h),k*(h-.002)],[0,0,k],t);
    }
    quadOut(b,[u-w,yt(p),p],[w-u,yt(p),p],[w-u,yt(q),q],[u-w,yt(q),q],[0,1,0],t);
    for(const k of posts){
      const top=(k>0?e:a)+.13;
      for(let y=foot;y<top-.2;y+=course)boxC(b,0,y+Math.min(course,top-.2-y)/2,k*(h+.31),.66,Math.min(course,top-.2-y)-.003,.66,.014,tone());
      boxC(b,0,top-.1,k*(h+.31),.76,.20,.76,.024,tone());
    }
    b.pop();
  }
  const m=new Mesh(stoneGeometry(b),material);
  m.name=name;m.castShadow=m.receiveShadow=true;m.userData.noMerge=true;m.userData.walkable=false;
  return m;
}

// Giant reed, Arundo donax: a stand of jointed canes with long blades that
// arch and hang to the leeward side, and a few new plumes. Aristophanes has
// "white reed" at the Academy (Clouds 1006). Vertex colours, one draw a stand.
import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three';
import {RNG} from '../core/rng.js';
import {linear,species} from './species.js';

export function reedStand(seed=1,canes=15){
  const r=new RNG('reed/'+seed),pos=[],nor=[],col=[],idx=[],up=new Vector3(0,1,0);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),{leaf,cane,plume}=species.reed;
  const strip=(points,width,tone,bend)=>{
    const first=pos.length/3;
    points.forEach((p,i)=>{
      const t=i/(points.length-1),d=(points[i+1]??p).clone().sub(points[i-1]??p).normalize();
      const side=new Vector3().crossVectors(d,up);if(side.lengthSq()<1e-4)side.set(1,0,0);side.normalize();
      const w=width*(bend?Math.sin(Math.PI*Math.min(1,.16+.84*t))**.6:1-.45*t);
      for(const q of [-1,1]){
        pos.push(p.x+side.x*w*q,p.y+side.y*w*q,p.z+side.z*w*q);
        const n=new Vector3().crossVectors(side,d).addScaledVector(up,.8).normalize();nor.push(n.x,n.y,n.z);
        col.push(...tone(t));
      }
      if(i){const k=first+2*i;idx.push(k-2,k-1,k,k-1,k+1,k)}
    });
  };
  for(let k=0;k<canes;k++){
    const [a,b]=r.disk(),x=a*.42,z=b*.42,h=r.range(2.1,3.7)*(1-.18*Math.hypot(a,b)),lean=r.range(.05,.22),turn=Math.atan2(b,a)+r.range(-.6,.6);
    const at=t=>new Vector3(x+Math.cos(turn)*lean*h*t*t,h*t-.12,z+Math.sin(turn)*lean*h*t*t);
    const green=linear(r.pick(cane)),old=r.chance(.2),dry=linear(plume);
    strip([0,.34,.68,1].map(at),.016,t=>mix(old?dry:green,dry,.25*(1-t)).map(v=>v*(.45+.55*Math.min(1,t*2.2))));
    // A second face at right angles keeps each cane round from every side.
    const c=at(0),q=pos.length/3;for(let i=0;i<=3;i++){const p=at(i/3);const w=.014*(1-.4*i/3);pos.push(p.x,p.y,p.z-w,p.x,p.y,p.z+w);nor.push(.6,.8,0,.6,.8,0);for(let e=0;e<2;e++)col.push(...green.map(v=>v*(.5+.5*Math.min(1,i/1.5))));if(i){const n=q+2*i;idx.push(n-2,n-1,n,n-1,n+1,n)}}
    const n=r.int(8,11);
    for(let i=0;i<n;i++){
      const t=.22+.76*i/n,o=at(t),dir=turn+(i%2?1.15:-1.15)+r.range(-.5,.5),len=r.range(.42,.72)*(1-.3*Math.abs(t-.6)),tone=linear(r.pick(leaf)),tip=r.chance(.3)?dry:tone,g=r.range(.8,1.15);
      strip([0,.33,.66,1].map(u=>new Vector3(o.x+Math.cos(dir)*len*u,o.y+len*(.62*u-.98*u*u),o.z+Math.sin(dir)*len*u)),.021,u=>mix(tone,tip,u*u*.8).map(v=>v*g*(.62+.38*t)),true);
    }
    if(h>3&&r.chance(.5)){
      const o=at(1);
      for(let i=0;i<7;i++){const d=r.range(0,6.28),w=r.range(.05,.12);strip([0,.5,1].map(u=>new Vector3(o.x+Math.cos(d)*w*u,o.y+.36*u-.06*u*u*i/7,o.z+Math.sin(d)*w*u)),.026,()=>dry.map(v=>v*r.range(.85,1.1)),true)}
    }
  }
  const g=new BufferGeometry();
  for(const [name,data] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(name,new Float32BufferAttribute(data,3));
  g.setIndex(idx);
  return g;
}

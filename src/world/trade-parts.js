// Parts that several of the trades share: a jar, a stool, letters by the brush.
// They stand apart from trade-kit.js because the worker that shapes the small
// things cannot load modules that import each other (core/module-worker.js).
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {atticStroke} from '../arch/attic-lettering.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],clay=[.46,.20,.093];
export function jar(k,x,z,h,c=clay,y=0,tip=0){
  const r=h*.27;
  k.turn([[0,0],[r*.42,0],[r*.5,h*.04],[r*.95,h*.36],[r,h*.55],[r*.62,h*.76],[r*.36,h*.84],[r*.38,h*.95],[r*.5,h],[r*.4,h],[r*.28,h*.86]],c,[x,y,z],[tip,0,0],12);
  for(const s of [-1,1])k.cord([[x+s*r*.36,y+h*.92,z],[x+s*r*.92,y+h*.88,z],[x+s*r*.86,y+h*.66,z]],h*.022,c,6,4);
}
export function stool(k,x,z){
  k.box(.38,.035,.32,pale,[x,.42,z]);
  for(const s of [-1,1])for(const e of [-1,1])k.rod([x+s*.19,0,z+e*.15],[x+s*.13,.42,z+e*.11],.018,wood);
}
// Letters set in rows with a fine brush: one flat stroke each, never quite even.
export function brushed(lines,x0,y0,size,rng){
  const p=[],n=[];
  lines.forEach((line,j)=>[...line].forEach((c,i)=>{
    const path=c!==' '&&atticStroke(c);if(!path)return;
    const x=x0+(i+rng.range(-.06,.06))*size*1.12,y=y0-(j+rng.range(-.05,.05))*size*1.62,tilt=rng.range(-.05,.05),w=size*rng.range(.055,.078);
    const at=q=>{const u=(q[0]-1)/8*size*.80,v=(q[1]-1)/8*size;return [x+u-v*tilt,y+v]};
    for(const s of path.split(' '))for(let k=2;k<s.length;k+=2){
      const a=at(s.slice(k-2,k)),b=at(s.slice(k,k+2)),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,e=(b[0]-a[0])/l*w*.7,f=(b[1]-a[1])/l*w*.7,u=-(b[1]-a[1])/l*w,v=(b[0]-a[0])/l*w;
      const [A,B,C,D]=[[a[0]-e-u,a[1]-f-v],[b[0]+e-u,b[1]+f-v],[b[0]+e+u,b[1]+f+v],[a[0]-e+u,a[1]-f+v]];
      for(const [X,Y] of [A,B,C,A,C,D]){p.push(X,Y,0);n.push(0,0,1)}
    }
  }));
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('normal',new Float32BufferAttribute(n,3));
  return g;
}

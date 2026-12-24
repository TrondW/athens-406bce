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
// A cloth thrown over a line, in folds: from `x` on, W wide, H down in front,
// a little less behind. `line` gives the height of the line at x; it hangs at `z`.
export function hungCloth(k,{x,z,W,H,colour,seed,line,far=false}){
  const cols=far?5:14,rows=far?[-1,0,1]:[-1,-.45,0,.10,.5,1],waves=2.1+W*2.2+.5*Math.sin(seed),short=.80+.12*Math.sin(seed*1.7);
  const fold=(u,d)=>{const s=u*waves*2*Math.PI+seed+.5*Math.sin(u*5+seed*2);return .055*Math.pow(d,.7)*(Math.sin(s)+.38*Math.sin(s*1.83+seed*3+d))*(.72+.28*Math.sin(u*7+seed))};
  const at=(u,t)=>{const d=Math.abs(t),h=t<0?H*short:H,q=fold(u,d);
    return [x+W*(.5+(u-.5)*(1-.07*Math.sin(Math.PI*Math.min(1,d*1.2))))+.25*q,line(x+W*u)+.012-h*d-.018*d*d*Math.sin(u*Math.PI),z+.024*Math.tanh(t*14)+q]};
  const p=[],n=[],uv=[],shade=[],put=(u,t)=>{
    const e=.004,a=at(u-e,t),b=at(u+e,t),c=at(u,Math.max(-1,t-e)),d=at(u,Math.min(1,t+e)),U=b.map((q,i)=>q-a[i]),V=d.map((q,i)=>q-c[i]);
    const m=[V[1]*U[2]-V[2]*U[1],V[2]*U[0]-V[0]*U[2],V[0]*U[1]-V[1]*U[0]],l=Math.hypot(...m)||1;
    p.push(...at(u,t));n.push(...m.map(q=>q/l));uv.push(u*W,t*H);shade.push(1+Math.sign(t||1)*3.2*fold(u,Math.abs(t)))};
  for(let j=1;j<rows.length;j++)for(let i=0;i<cols;i++){const [a,b]=[i/cols,(i+1)/cols],[c,d]=[rows[j-1],rows[j]];for(const q of [[a,c],[a,d],[b,c],[b,c],[a,d],[b,d]])put(...q)}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('normal',new Float32BufferAttribute(n,3));
  const {uv:grain,color}=k.add(g,colour).attributes;grain.array.set(uv);shade.forEach((q,i)=>{for(let j=0;j<3;j++)color.array[3*i+j]*=q});
}

// The herms of src/data/herms.js, made to be looked at from one metre: a step with a hollow trodden into it, a square
// pillar whose arrises the weather has softened, two arm blocks, the saying cut in the old Attic letters and filled with
// red, oil that ran down and dried. The head is a carved piece of its own (world/small-places.js); the garland is stone-herm.js.
// Form: [Plato], Hipparchos 228d-229b; IG I³ 1023 (letters on the front and one flank); arm sockets as on Agora S 2452.
// Colours on such stones are attested in general, their tones here are ours. Below the waist the pillar is left plain.
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {MeshBuilder} from './geom.js';
import {carveLetters,pitch,lead} from './attic-lettering.js';
import {mulberry32} from '../core/rng.js';

// w, d: half width and depth at the foot; taper toward the top; r: how round the arrises are; step: its half sizes and height.
const make=o=>({...o,foot:[o.w,o.d],arm:[o.w*(1-o.taper)+.085,o.top-.19,.05,.055]});
export const herms={
  street:make({w:.165,d:.150,top:1.56,taper:.13,r:.010,step:[.36,.35,.17],face:1.13,letters:.70}),
  road:make({w:.190,d:.170,top:1.66,taper:.11,r:.012,step:[.42,.40,.20],face:1.17,letters:.74}),
  old:make({w:.180,d:.170,top:1.44,taper:.17,r:.030,step:[.36,.36,.13],face:1.13,letters:.72}),
};
export const kindOf=look=>look==='road'?'road':look==='old'||look==='mended'?'old':'street';
/** Where the head sits. */
export const seatOf=look=>({y:herms[kindOf(look)].top,scale:herms[kindOf(look)].face});

const mix=(a,b,t)=>a+(b-a)*t,step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
// Points round a square of half sizes w, d with corners of radius r, beginning at the left of the front, facing +z.
function outline(w,d,r,n,arc){
  const out=[],line=(a,b,k)=>{for(let i=0;i<k;i++)out.push([mix(a[0],b[0],i/k),mix(a[1],b[1],i/k)])};
  const bend=(x,z,from)=>{for(let i=0;i<arc;i++){const a=from+Math.PI/2*i/arc;out.push([x+r*Math.sin(a),z+r*Math.cos(a)])}};
  line([-w+r,d],[w-r,d],n);bend(w-r,d-r,0);line([w,d-r],[w,-d+r],n>>1);bend(w-r,-d+r,Math.PI/2);
  line([w-r,-d],[-w+r,-d],n>>2||1);bend(-w+r,-d+r,Math.PI);line([-w,-d+r],[-w,d-r],n>>1);bend(-w+r,d-r,Math.PI*1.5);
  return out;
}
/** One stone. `cut` and `side` are its words; `far` gives the plain form without them. */
export function hermStone(look,{cut='',side='',seed=1,far=false}={}){
  const T=herms[kindOf(look)],rnd=mulberry32(40611+seed*977),P=[],C=[],I=[];
  const [sw,sd,sh]=T.step,H=T.top-sh,n=far?2:20,arc=far?1:4,aged=kindOf(look)==='old'?1:look==='road'?.5:.25;
  const p1=rnd()*9,p2=rnd()*9,p3=rnd()*9,wave=(x,y,z)=>Math.sin(x*21+p1+3*Math.sin(y*5+p2))*Math.sin(y*13+p2+2*Math.sin(z*17))*Math.sin(z*19+p3);
  // Three threads of oil from the brow of the stone, and where they end.
  const threads=[0,1,2].map(()=>({x:(rnd()-.5)*T.w*1.5,w:.007+.009*rnd(),end:T.top*(.25+.5*rnd()),wander:rnd()*6}));
  function tone(x,y,z){
    const grain=1+.035*wave(x*2.7,y*2.3,z*2.7)+.03*wave(x*.7,y*.8,z*.7);let c=y<=sh+.001?[.55*grain,.505*grain,.42*grain]:[.70*grain,.645*grain,.545*grain];   // the step is common stone
    const down=(r,g,b,k)=>{c=[c[0]*mix(1,r,k),c[1]*mix(1,g,k),c[2]*mix(1,b,k)]};
    down(.70,.60,.47,.75*(1-step(-.02,.17+.05*wave(x*3,0,z*3),y)));                       // splashed earth
    down(.82,.80,.70,aged*.8*step(.15,.75,wave(x*.9+3,y*.6,z*.9)+.35));                   // grey skin of an old stone
    if(far)return c;
    if(y>sh+.01&&z>0)for(const t of threads){
      const k=(1-step(t.w*.5,t.w*1.5,Math.abs(x-t.x-.006*Math.sin(y*11+t.wander))))*step(t.end-.02,t.end+.10,y);down(.60,.47,.29,.62*k)}
    if(y<=sh+.02&&z>0){const u=(x-.03)/.15,v=(z-(T.d+.075))/.085;down(.50,.38,.24,.80*(1-step(.55,1.15,Math.hypot(u,v)+.22*wave(x*2,1,z*2))));   // the pool on the step
      if(z>sd-.02)down(.55,.42,.27,.7*(1-step(.02,.05,Math.abs(x-.05)))*step(sh-.13,sh,y))}
    return c;
  }
  const put=(x,y,z)=>{P.push(x,y,z);C.push(...tone(x,y,z));return P.length/3-1};
  // The field of the words on the front and on the left flank: its rows of letters in ranks, and where it begins and ends.
  const high=T.top-.60,wall=(flank,y)=>(flank?T.w:T.d)*(1-T.taper*(y-sh)/H);
  const field=(text,flank)=>{if(!text||far)return null;const s=T.letters,cols=Math.min([...text].length,Math.floor(((flank?T.d:T.w)*.93-T.r*2-.004)*2/(pitch*s))),lines=Math.ceil([...text].length/cols);
    return {text,flank,s,cols,lo:high-lines*lead*s,half:cols*pitch*s/2}};
  const fields=[field(cut,false),field(side,true)].filter(Boolean),calm=y=>fields.length?step(0,.03,Math.max(y-high,Math.min(...fields.map(f=>f.lo))-y)):1;
  // Rings [height, w, d, r]; every ring has the same number of points.
  function loft(rings,{shift,close=true,open=[]}={}){
    let last=null,ring;
    for(const [y,w,d,r] of rings){
      ring=outline(w,d,r,n,arc).map(([x,z])=>put(...(shift?shift(x,y,z):[x,y,z])));
      if(last)for(let i=0,m=ring.length;i<m;i++){const j=(i+1)%m,f=open.find(f=>(f.flank?i>=n+arc&&i<n+arc+(n>>1):i<n)&&y<high+1e-6&&y>f.lo+1e-6);if(f)continue;I.push(last[i],last[j],ring[j],last[i],ring[j],ring[i])}
      last=ring;
    }
    if(close){const y=rings.at(-1)[0],mid=put(0,y,0);for(let i=0,m=ring.length;i<m;i++)I.push(ring[i],ring[(i+1)%m],mid)}
  }
  // The step: old edges, and a shallow hollow in front where knees and hands have been.
  const worn=(x,y,z)=>{const k=y>sh-.03&&z>0?Math.exp(-((x-.04)**2)/.022-((z-sd)**2)/.016):0;return [x*(1+.006*wave(1,y,z)),y-k*(.016+.012*aged),z-k*.008]};
  const inner=t=>[mix(sw-.022,T.w*.96,t),mix(sd-.022,T.d*.96,t)];
  loft([[-.75,sw,sd,.03],[.0,sw,sd,.03],[sh*.5,sw,sd,.03],[sh-.022,sw,sd,.03],[sh-.007,sw-.007,sd-.007,.028],[sh,sw-.022,sd-.022,.026],
    ...(far?[1]:[.18,.36,.54,.72,.88,1]).map(t=>[sh,...inner(t),.02])],{shift:far?null:worn,close:false});
  // The pillar.
  const rows=far?2:44,rings=[],slack=.0016+.0030*aged;
  const steps=Array.from({length:rows+1},(_,i)=>i/rows).filter(t=>!fields.length||[high,...fields.map(f=>f.lo)].every(y=>Math.abs(t*H+sh-y)>.008));
  if(fields.length)steps.push(...[high,...fields.map(f=>f.lo)].map(y=>(y-sh)/H));
  for(const t of [...new Set(steps)].sort((a,b)=>a-b)){const k=1-T.taper*t;rings.push([t===0?sh-.004:t===1?T.top-.008:sh+t*H,T.w*k,T.d*k,T.r*(1+.6*aged*(1-t))])}
  const kt=1-T.taper;rings.push([T.top-.003,T.w*kt-.005,T.d*kt-.005,T.r],[T.top,T.w*kt-.016,T.d*kt-.016,T.r]);
  // Knocks along the arrises of the older stones.
  const knocks=Array.from({length:far?0:Math.round(2+7*aged)},()=>({y:sh+.1+rnd()*(H-.35),s:rnd()<.5?-1:1,r:.02+.035*rnd(),k:.006+.014*rnd()*aged}));
  loft(rings,{open:fields,shift:far?null:(x,y,z)=>{const still=calm(y),e=still*slack*wave(x*1.3,y*1.1,z*1.3);let a=x*(1+e/T.w),b=z*(1+e/T.d);
    const w=T.w*(1-T.taper*(y-sh)/H),d=T.d*(1-T.taper*(y-sh)/H);
    if(z>0&&Math.abs(x)>w-.045&&z>d-.045)for(const q of knocks)if(Math.sign(x)===q.s){const f=still*q.k*Math.exp(-((y-q.y)**2)/(q.r*q.r));a-=q.s*f;b-=f}
    return [a,y,b]}});
  // Arm blocks, let into the flanks; the ends are a little rubbed.
  const [tip,ay,ah,az]=T.arm;
  for(const s of [-1,1]){
    const inn=T.w*(1-T.taper)*.8,ringOf=(x,k)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>put(s*x,ay+a*ah*k,b*az*k)),A=ringOf(inn,1),B=ringOf(tip-.007,1),D=ringOf(tip,.86);
    const quad=(a,b,c,d)=>s>0?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d);
    for(const [U,V] of [[A,B],[B,D]])for(let i=0;i<4;i++){const j=(i+1)%4;quad(U[i],V[i],V[j],U[j])}
    quad(D[0],D[3],D[2],D[1]);
  }
  const flat=new BufferGeometry();flat.setAttribute('position',new Float32BufferAttribute(P,3));flat.setAttribute('color',new Float32BufferAttribute(C,3));flat.setIndex(I);
  let g=soften(flat);
  if(!far){
    // Near the words the stone turns to the light exactly as they do; further off it goes its own way again.
    const P=g.attributes.position,N=g.attributes.normal;
    for(const {flank,lo} of fields){const tilt=(flank?T.w:T.d)*T.taper/H,l=Math.hypot(1,tilt),q=flank?[1/l,tilt/l,0]:[0,tilt/l,1/l];
      for(let i=0;i<P.count;i++){const n=[N.getX(i),N.getY(i),N.getZ(i)],y=P.getY(i);if(y<=sh+.001||n[0]*q[0]+n[1]*q[1]+n[2]*q[2]<.93)continue;
        const k=1-step(0,.16,Math.max(y-high,lo-y));if(k>0){const m=n.map((v,j)=>mix(v,q[j],k)),e=Math.hypot(...m);N.setXYZ(i,m[0]/e,m[1]/e,m[2]/e)}}}
    const parts=[g];
    for(const {text,flank,s,cols,lo,half} of fields){
      const m=new MeshBuilder(),dyed=[],on=(x,y,e=0)=>{const o=wall(flank,y)+e;return flank?[o,y,-x]:[x,y,o]},tilt=(flank?T.w:T.d)*T.taper/H,plain=flank?[1,tilt,0]:[0,tilt,1];
      carveLetters(m,[...text],mulberry32(seed*31+(flank?7:3)),dyed,0,0,cols);
      const b=m.geometry(),q=b.attributes.position.array,N=b.attributes.normal.array,col=new Float32Array(q.length);
      for(let i=0;i<q.length/3;i++){
        const at=on(q[i*3]*s,high+q[i*3+1]*s,q[i*3+2]*s),nx=N[i*3],nz=N[i*3+2],ny=N[i*3+1]+tilt*nz;q.set(at,i*3);N.set(flank?[nz,ny,-nx]:[nx,ny,nz],i*3);
        const t=tone(...at),left=.45+.55*step(-.25,.2,wave(at[0]*2,at[1]*2,seed+at[2]));col.set(dyed[i]?[mix(t[0]*.5,.36,left),mix(t[1]*.45,.042,left),mix(t[2]*.4,.025,left)]:t,i*3);
      }
      b.setAttribute('color',new Float32BufferAttribute(col,3));
      // The stone left and right of the letters, and after the last of them, in one plane with the pillar.
      const p=[],c=[],nn=[],ix=[],patch=(x0,x1,y0,y1)=>{const k=8,l=Math.max(1,Math.ceil((x1(y0)-x0(y0))/.03)),from=p.length/3;
        for(let j=0;j<=k;j++)for(let i=0;i<=l;i++){const y=mix(y0,y1,j/k),at=on(mix(x0(y),x1(y),i/l),y);p.push(...at);c.push(...tone(...at));nn.push(...plain)}
        for(let j=0;j<k;j++)for(let i=0;i<l;i++){const a=from+j*(l+1)+i,d=a+l+1;ix.push(a,a+1,d+1,a,d+1,d)}};
      const rand=y=>{const t=(y-sh)/H;return (flank?T.d:T.w)*(1-T.taper*t)-T.r*(1+.6*aged*(1-t))},rest=[...text].length%cols;
      patch(y=>-rand(y),()=>-half,lo,high);patch(()=>half,rand,lo,high);if(rest)patch(()=>-half+rest*pitch*s,()=>half,lo,lo+lead*s);
      const e=new BufferGeometry();for(const [k,v] of [['position',p],['normal',nn],['color',c]])e.setAttribute(k,new Float32BufferAttribute(v,3));e.setIndex(ix);parts.push(b,e);
    }
    g=join(parts);
  }
  g.computeBoundingSphere();return g;
}
// Smooth over gentle bends, sharp over the others: corners are split where faces turn by more than 40 degrees.
function soften(g){
  const p=g.attributes.position.array,c=g.attributes.color.array,ix=g.index.array,F=ix.length/3,fn=new Float32Array(F*3),at=new Map();
  for(let f=0;f<F;f++){const [a,b,d]=[ix[f*3]*3,ix[f*3+1]*3,ix[f*3+2]*3],u=[0,1,2].map(k=>p[b+k]-p[a+k]),v=[0,1,2].map(k=>p[d+k]-p[a+k]);
    fn.set([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],f*3);for(let k=0;k<3;k++){const i=ix[f*3+k];if(!at.has(i))at.set(i,[]);at.get(i).push(f)}}
  const P=[],N=[],C=[],I=[],seen=new Map();
  for(let f=0;f<F;f++){const a=[fn[f*3],fn[f*3+1],fn[f*3+2]],la=Math.hypot(...a);if(la<1e-12)continue;
    for(let k=0;k<3;k++){const i=ix[f*3+k],s=[0,0,0];
      for(const q of at.get(i)){const b=[fn[q*3],fn[q*3+1],fn[q*3+2]],lb=Math.hypot(...b);if(lb&&(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(la*lb)>.766)for(let j=0;j<3;j++)s[j]+=b[j]}
      const l=Math.hypot(...s)||1,key=i+','+s.map(v=>Math.round(v/l*50)).join();let id=seen.get(key);
      if(id===undefined){id=P.length/3;P.push(p[i*3],p[i*3+1],p[i*3+2]);N.push(s[0]/l,s[1]/l,s[2]/l);C.push(c[i*3],c[i*3+1],c[i*3+2]);seen.set(key,id)}I.push(id)}}
  const o=new BufferGeometry();o.setAttribute('position',new Float32BufferAttribute(P,3));o.setAttribute('normal',new Float32BufferAttribute(N,3));o.setAttribute('color',new Float32BufferAttribute(C,3));o.setIndex(I);return o;
}
function join(list){
  const out={position:[],normal:[],color:[]},I=[];let from=0;
  for(const g of list){for(const k in out)for(const v of g.attributes[k].array)out[k].push(v);const n=g.attributes.position.count;for(let i=0,m=(g.index??{count:n}).count;i<m;i++)I.push(from+(g.index?g.index.getX(i):i));from+=n}
  const o=new BufferGeometry();for(const k in out)o.setAttribute(k,new Float32BufferAttribute(out[k],3));o.setIndex(I);return o;
}

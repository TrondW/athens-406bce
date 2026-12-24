// Fine short hairs along the edge of a head of hair. Locks alone end in a hard
// line, like a cap; real hair thins out over a finger's breadth and grows out
// of the skin. The places come from the painted hairline of the head itself.
import * as T from 'three';

const seeded=s=>()=>{s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s);return((s^s>>>14)>>>0)/4294967296},smooth=T.MathUtils.smoothstep;
/**
 * hair: the locks, head: the skin below, grown(u,v): 0 to 1, how much hair is painted there.
 * Returns the locks with the fine hairs added. eye: the middle between the eyes.
 */
export function hairline(hair,head,grown,{count=300,woman=false,eye,joint,seed=7}){
  const rnd=seeded(seed*7919+13),P=head.attributes.position,U=head.attributes.uv,N=head.attributes.normal,ix=head.index.array,area=[];
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();let sum=0;
  for(let i=0;i<ix.length;i+=3){
    a.fromBufferAttribute(P,ix[i]);b.fromBufferAttribute(P,ix[i+1]);c.fromBufferAttribute(P,ix[i+2]);
    // Eyes, mouth and ears hold no hairline.
    const face=a.z>eye.z-.01&&a.y<eye.y+.028&&Math.abs(a.x)<.052;
    const ear=Math.abs(a.x)>.0665&&a.y<eye.y+.022&&a.y>eye.y-.07&&a.z<eye.z-.075;
    sum+=face||ear||a.y<eye.y-.11?0:b.sub(a).cross(c.sub(a)).length();area.push(sum);
  }
  const out={position:[],normal:[],uv:[],tangent:[],shade:[],bi:[],bw:[],trim:[],turn:[]},index=[],first=hair.attributes.position.count;
  const at=new T.Vector3(),up=new T.Vector3(),along=new T.Vector3(),side=new T.Vector3(),drift=new T.Vector3();let made=0;
  for(let tries=0;tries<count*60&&made<count;tries++){
    const q=rnd()*sum;let lo=0,hi=area.length-1;while(lo<hi){const m=lo+hi>>1;if(area[m]<q)lo=m+1;else hi=m}
    let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v}const w=[1-u-v,u,v],corner=[ix[3*lo],ix[3*lo+1],ix[3*lo+2]];
    const mix=(A,k)=>corner.reduce((s,i,j)=>s+w[j]*A.getComponent(i,k),0),g=grown(mix(U,0),mix(U,1));
    if(g<.10||g>.72)continue;
    at.set(mix(P,0),mix(P,1),mix(P,2));up.set(mix(N,0),mix(N,1),mix(N,2)).normalize();
    const y=at.y-eye.y,z=at.z-eye.z,front=smooth(z,-.075,-.03)*smooth(y,.02,.05),low=1-smooth(y,-.05,.0);
    // Women's hair is drawn back to the knot; a man's falls as it was cut.
    if(woman)along.set(at.x*2.2,.45*front-.12,-1);
    else along.set(at.x*(3+3*rnd())*front+(rnd()-.5)*.8,.62*front-1.0*(1-front)-.3*low,-.75+.35*(rnd()-.5));
    along.add(drift.set(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(woman?.34:.75)).addScaledVector(up,-along.dot(up)).normalize();
    const long=(woman?.020+.026*rnd():.012+.017*rnd())*(1-.4*low),wide=.0075+.0065*rnd(),steps=4,strip=rnd()<.6?[.757,.868]:[.882,.993],flip=rnd()<.5,start=first+out.trim.length;
    const shade=[175+70*rnd(),255*rnd()],rise=(woman?.0022:.0045)+.0025*rnd();
    for(let s=0;s<=steps;s++){
      const t=s/steps;side.copy(along).cross(up).normalize();
      for(const k of [-.5,.5]){
        out.position.push(at.x+up.x*.0006+side.x*k*wide,at.y+up.y*.0006+side.y*k*wide,at.z+up.z*.0006+side.z*k*wide);
        out.normal.push(up.x,up.y,up.z);out.uv.push(strip[(k<0)!==flip?0:1],.05+.90*t);out.tangent.push(along.x,along.y,along.z,1);
        out.shade.push(...shade);out.bi.push(joint,0,0,0);out.bw.push(1,0,0,0);out.trim.push(0);out.turn.push(1,1);
      }
      if(s<steps){const o=start+2*s;index.push(o,o+1,o+2,o+1,o+3,o+2)}
      // The skull curves away under the hair; keep to it, a little above.
      drift.set(at.x,at.y-eye.y-.035,at.z-eye.z+.085).normalize();
      at.addScaledVector(along,long/steps).addScaledVector(drift,rise*Math.cos(t*2.2)/steps*2-long*long*.9/steps);
      up.lerp(drift,.35).normalize();along.addScaledVector(up,-along.dot(up)).normalize();
    }
    made++;
  }
  return grow(hair,out,index);
}
/** The hair with more points and triangles behind it. */
function grow(hair,out,index){
  const g=new T.BufferGeometry(),A=hair.attributes;
  for(const [k,extra] of Object.entries(out)){
    const q=A[k];if(!q)continue;const n=q.itemSize,all=k==='bw'?new Float32Array(q.count*n+extra.length):new q.array.constructor(q.count*n+extra.length);
    if(k==='bw')for(let i=0;i<q.count*n;i++)all[i]=q.getComponent(Math.floor(i/n),i%n);else all.set(q.array.subarray(0,q.count*n));
    all.set(extra,q.count*n);g.setAttribute(k,new T.BufferAttribute(all,n,k==='shade'));
  }
  g.setIndex(new T.BufferAttribute(Uint32Array.from([...hair.index.array,...index]),1));g.boundingSphere=hair.boundingSphere;
  return g;
}

/**
 * The mass of hair under the locks: a closed dark layer, so that neither sky nor scalp shows between them.
 * It follows half their depth over the skull and sinks below the skin where they end.
 * skin(dir): metres from the centre to the skin. open(dir): true where nothing may lie, as over an ear.
 * A shade of 0 tells hair-light.js that this layer is solid.
 */
export function underHair(hair,{centre,skin,joint,rows=30,cols=52,share=.55,open=()=>false}){
  const P=hair.attributes.position,bins=Array.from({length:(rows+1)*cols},()=>[]),d=new T.Vector3(),wrap=j=>(j%cols+cols)%cols;
  const dir=(i,j)=>{const a=i/rows*Math.PI,b=j/cols*2*Math.PI;return d.set(Math.sin(a)*Math.sin(b),Math.cos(a),Math.sin(a)*Math.cos(b))};
  for(let n=0;n<P.count;n++){
    d.fromBufferAttribute(P,n).sub(centre);const r=d.length();d.divideScalar(r);
    const i=Math.round(Math.acos(Math.max(-1,Math.min(1,d.y)))/Math.PI*rows),j=Math.round((Math.atan2(d.x,d.z)/(2*Math.PI)+1)*cols),h=r-skin(d);
    for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])if(i+a>=0&&i+a<=rows)bins[(i+a)*cols+wrap(j+b)].push(h);
  }
  let high=bins.map((b,k)=>{if(b.length<10||open(dir(Math.floor(k/cols),k%cols)))return -.010;b.sort((x,y)=>x-y);return b[Math.floor(b.length*.6)]*share-.0015});
  // Between two cells the lower one rules, so the edge stays under the locks.
  const low=high.map((h,k)=>{const i=Math.floor(k/cols),j=k%cols;let m=h;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(i+a>=0&&i+a<=rows)m=Math.min(m,high[(i+a)*cols+wrap(j+b)]+.006);return m});
  high=low.map((h,k)=>{const i=Math.floor(k/cols),j=k%cols;let s=h*2,w=2;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(i+a>=0&&i+a<=rows){s+=low[(i+a)*cols+wrap(j+b)];w++}return s/w});
  for(const i of [0,rows]){const m=high.slice(i*cols,(i+1)*cols).reduce((s,h)=>s+h,0)/cols;for(let j=0;j<cols;j++)high[i*cols+j]=m}
  const out={position:[],normal:[],uv:[],tangent:[],shade:[],bi:[],bw:[],trim:[],turn:[]},index=[],first=P.count,q=new T.Vector3(),along=new T.Vector3(),at=new Map();
  const put=(i,j)=>{
    const key=i*cols+wrap(j);if(at.has(key))return at.get(key);
    dir(i,j);const r=skin(d)+Math.min(.022,high[key]);q.copy(d).multiplyScalar(r).add(centre);along.set(0,-.25,-1).addScaledVector(d,.25*d.y+d.z).normalize();
    out.position.push(q.x,q.y,q.z);out.normal.push(d.x,d.y,d.z);out.uv.push(.03+.40*((j*3%cols)/cols),.55+.35*(i%4)/4);out.tangent.push(along.x,along.y,along.z,1);
    out.shade.push(0,128);out.bi.push(joint,0,0,0);out.bw.push(1,0,0,0);out.trim.push(0);out.turn.push(1,1);
    at.set(key,first+at.size);return first+at.size-1;
  };
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const k=[i*cols+j,i*cols+wrap(j+1),(i+1)*cols+j,(i+1)*cols+wrap(j+1)];if(!k.some(n=>high[n]>0))continue;
    const [a,b,c,e]=[put(i,j),put(i,j+1),put(i+1,j),put(i+1,j+1)];if(i>0)index.push(a,c,b);if(i<rows-1)index.push(b,c,e);
  }
  return grow(hair,out,index);
}

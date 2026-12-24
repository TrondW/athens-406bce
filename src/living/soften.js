// Smooths a part of a scanned body, gives it finer triangles, lays its eyes level.
import * as T from 'three';
/** Move the points of each welded place towards the mean of its neighbours. */
export function soften(g,weight,rounds){
  const p=g.attributes.position,ids=new Map(),of=new Int32Array(p.count),at=[];
  for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*5e3)).join();let j=ids.get(k);if(j===undefined){j=at.length;ids.set(k,j);at.push([p.getX(i),p.getY(i),p.getZ(i)])}of[i]=j}
  const near=at.map(()=>new Set()),x=g.index.array;
  for(let i=0;i<x.length;i+=3)for(let k=0;k<3;k++){const a=of[x[i+k]],b=of[x[i+(k+1)%3]];if(a!==b){near[a].add(b);near[b].add(a)}}
  const w=at.map(weight);
  for(let r=0;r<rounds;r++){const was=at.map(v=>[...v]);at.forEach((v,j)=>{if(!w[j]||!near[j].size)return;for(let k=0;k<3;k++){let s=0;for(const o of near[j])s+=was[o][k];v[k]+=(s/near[j].size-v[k])*w[j]}})}
  for(let i=0;i<p.count;i++)p.setXYZ(i,...at[of[i]]);
  // One normal for each place, or the seams of the skin show as edges.
  g.computeVertexNormals();const q=g.attributes.normal,sum=at.map(()=>[0,0,0]);
  for(let i=0;i<q.count;i++){const v=sum[of[i]];v[0]+=q.getX(i);v[1]+=q.getY(i);v[2]+=q.getZ(i)}
  for(let i=0;i<q.count;i++){const v=sum[of[i]],l=Math.hypot(...v)||1;q.setXYZ(i,v[0]/l,v[1]/l,v[2]/l)}
}

/**
 * Split the edges whose two ends lie where inside() holds, and set each new
 * point on the curve that the normals ask for (Phong tessellation, Boubekeur
 * and Alexa 2008): a round outline instead of corners. Normals must agree over
 * the seams, as soften() leaves them; then no crack can open.
 */
export function refine(g,inside){
  const names=Object.keys(g.attributes),A=Object.fromEntries(names.map(n=>[n,[...g.attributes[n].array]])),size=Object.fromEntries(names.map(n=>[n,g.attributes[n].itemSize]));
  const at=(n,i)=>A[n].slice(i*size[n],(i+1)*size[n]),made=new Map(),x=g.index.array,out=[];let count=g.attributes.position.count;
  const take=Array.from({length:count},(_,i)=>inside(at('position',i)));
  const mid=(a,b)=>{
    if(!take[a]||!take[b])return -1;const k=a<b?a*1e6+b:b*1e6+a;let j=made.get(k);if(j!==undefined)return j;
    const p=at('position',a),q=at('position',b),n=at('normal',a),m=at('normal',b),h=[0,1,2].map(i=>(p[i]+q[i])/2);
    const u=h.reduce((s,v,i)=>s+(v-p[i])*n[i],0),w=h.reduce((s,v,i)=>s+(v-q[i])*m[i],0);
    for(const name of names){const e=at(name,a),f=at(name,b);let r=e.map((v,i)=>(v+f[i])/2);
      if(name==='position')r=r.map((v,i)=>v-.75*(u*n[i]+w*m[i])/2);if(name==='normal'){const l=Math.hypot(...r)||1;r=r.map(v=>v/l)}A[name].push(...r)}
    made.set(k,j=count++);return j;
  };
  for(let i=0;i<x.length;i+=3){
    let t=[x[i],x[i+1],x[i+2]],e=[mid(t[0],t[1]),mid(t[1],t[2]),mid(t[2],t[0])];const n=e.filter(v=>v>=0).length;
    if(n===3)out.push(t[0],e[0],e[2],e[0],t[1],e[1],e[2],e[1],t[2],e[0],e[1],e[2]);
    // All three ends inside give three new points; two ends inside give one.
    else if(n===1){const k=e.findIndex(v=>v>=0),a=t[k],b=t[(k+1)%3],c=t[(k+2)%3];out.push(a,e[k],c,e[k],b,c)}
    else out.push(...t);
  }
  for(const n of names)g.setAttribute(n,new g.attributes[n].constructor(new Float32Array(A[n]),size[n]));g.setIndex(out);return g;
}

/** Lay the picture of both eyes level, looking out to the side and a little forward. */
export function level(g,ahead=.35){
  const p=g.attributes.position,uv=g.attributes.uv,at=[0,1].map(()=>new T.Vector3()),n=[0,0],v=new T.Vector3();let mid=0;
  for(let i=0;i<p.count;i++)mid+=p.getX(i)/p.count;
  const which=i=>+(p.getX(i)<mid);for(let i=0;i<p.count;i++){const k=which(i);at[k].add(v.fromBufferAttribute(p,i));n[k]++}at.forEach((c,k)=>c.divideScalar(n[k]||1));
  const frame=at.map((c,k)=>{
    let R=0;for(let i=0;i<p.count;i++)if(which(i)===k)R=Math.max(R,v.fromBufferAttribute(p,i).distanceTo(c));
    const out=c.clone().sub(at[1-k]).setY(0).normalize();out.z+=ahead;out.normalize();const side=new T.Vector3(0,1,0).cross(out).normalize();return {c,R:R||1,out,side,up:new T.Vector3().crossVectors(out,side)};
  });
  level.last=frame;
  for(let i=0;i<p.count;i++){const f=frame[which(i)];v.fromBufferAttribute(p,i).sub(f.c);const far=v.dot(f.out)<-.2*f.R?4:1,s=.31/(.80*f.R)*far;uv.setXY(i,.5+v.dot(f.side)*s,.5+v.dot(f.up)*s)}
}

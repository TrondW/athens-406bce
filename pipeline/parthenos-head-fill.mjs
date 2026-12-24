// Second step for assets/sculpture/parthenos-head-face.bin: closes the hole the cloak's cut left under the chin.
// Run once from the repository root after pipeline/parthenos_head.py: node pipeline/parthenos-head-fill.mjs
import {readFileSync,writeFileSync} from 'node:fs';
const F='assets/sculpture/parthenos-head-face.bin',b=readFileSync(F),n=b.readUInt32LE(4),m=b.readUInt32LE(8),P=[],K=[],A=[],T=[];
for(let i=0,o=12;i<n;i++,o+=8){P.push([b.readInt16LE(o)/3000,b.readInt16LE(o+2)/3000,b.readInt16LE(o+4)/3000]);K.push(b[o+6]);A.push(b[o+7])}
for(let i=0,o=12+8*n;i<3*m;i++,o+=4)T.push(b.readUInt32LE(o));
const e=new Set();for(let i=0;i<T.length;i+=3)for(let j=0;j<3;j++)e.add(T[i+j]*1e6+T[i+(j+1)%3]);
const next=new Map();for(const k of e){const a=Math.floor(k/1e6),c=k%1e6;if(!e.has(c*1e6+a))next.set(c,a)}
const seen=new Set();for(const s of next.keys()){if(seen.has(s))continue;const L=[];let a=s;while(a!==undefined&&!seen.has(a)){seen.add(a);L.push(a);a=next.get(a)}
  const c=[0,1,2].map(k=>L.reduce((q,i)=>q+P[i][k],0)/L.length);console.log(L.length,c.map(v=>v.toFixed(3)).join(' '));
  if(L.length<8||L.length>140||Math.abs(c[0])>.2||c[1]>-.4||c[1]<-.7||c[2]<-.35)continue;
  // Rings toward the middle, relaxed: the skin of the chin drawn over the gap.
  const N=L.length,R=6,ids=[L];const out=[0,-.55,.83];
  for(let r=1;r<=R;r++){const t=r/(R+1),row=[];for(const i of L){row.push(P.length);P.push(P[i].map((v,k)=>v+(c[k]-v)*t+out[k]*.020*Math.sin(t*Math.PI/2)));K.push(100);A.push(A[i])}ids.push(row)}
  const mid=P.length;P.push(c.map((v,k)=>v+out[k]*.020));K.push(100);A.push(Math.round(L.reduce((q,i)=>q+A[i],0)/N));
  for(let r=0;r<R;r++)for(let i=0;i<N;i++){const j=(i+1)%N;T.push(ids[r][i],ids[r][j],ids[r+1][j],ids[r][i],ids[r+1][j],ids[r+1][i])}
  for(let i=0;i<N;i++)T.push(ids[R][i],ids[R][(i+1)%N],mid);
  const nb=new Map(ids.slice(1).flat().concat(mid).map(i=>[i,new Set()]));for(let i=0;i<T.length;i+=3)for(let j=0;j<3;j++)for(let k=0;k<3;k++)if(j!==k)nb.get(T[i+j])?.add(T[i+k]);
  for(let it=0;it<60;it++)for(const [i,s] of nb){const q=[0,0,0];for(const j of s)for(let k=0;k<3;k++)q[k]+=P[j][k]/s.size;P[i]=P[i].map((v,k)=>v*.4+q[k]*.6+out[k]*.00022)}
}
const o=Buffer.alloc(12+8*P.length+4*T.length);b.copy(o,0,0,4);o.writeUInt32LE(P.length,4);o.writeUInt32LE(T.length/3,8);P.forEach((p,i)=>{for(let k=0;k<3;k++)o.writeInt16LE(Math.round(p[k]*3000),12+8*i+2*k);o[18+8*i]=K[i];o[19+8*i]=A[i]});T.forEach((v,i)=>o.writeUInt32LE(v,12+8*P.length+4*i));writeFileSync(F,o);console.log(P.length,T.length/3);

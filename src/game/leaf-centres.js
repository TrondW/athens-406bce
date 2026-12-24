// Which leaf each corner of a plant belongs to: the pieces whose triangles
// share edges, as long as they are small, or a single card. Long pieces are
// stems. Plain lists in and out, so that a worker can do it (leaf-worker.js).
/** position: x,y,z for each corner. index: three corners for each face, or null.
 *  Gives back the middle of the leaf and 0 for each corner (a stem: 1), a sample of the leaves, and how far they reach. */
export function* centres(position,index,most=.45,card=2.4){
  const n=position.length/3,at=index?i=>index[i]:i=>i,m=Math.floor((index?index.length:n)/3);
  const weld=new Int32Array(n),same=new Map(),up=Int32Array.from({length:m},(_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},edges=new Map();
  for(let i=0;i<n;i++){if(i%2048===2047)yield;const k=Math.round(position[3*i]*5e3)+','+Math.round(position[3*i+1]*5e3)+','+Math.round(position[3*i+2]*5e3),j=same.get(k);if(j===undefined)same.set(k,weld[i]=i);else weld[i]=j}
  for(let t=0;t<m;t++){
    if(t%1024===1023)yield;
    for(let e=0;e<3;e++){const a=weld[at(3*t+e)],b=weld[at(3*t+(e+1)%3)];if(a===b)continue;const k=Math.min(a,b)*n+Math.max(a,b),o=edges.get(k);if(o===undefined)edges.set(k,t);else up[find(t)]=find(o)}
  }
  const box=new Map(),of=new Int32Array(n).fill(-1);
  for(let t=0;t<m;t++){
    if(t%2048===2047)yield;const r=find(t);let b=box.get(r);if(!b)box.set(r,b=[1e9,1e9,1e9,-1e9,-1e9,-1e9,0]);b[6]++;
    for(let e=0;e<3;e++){const i=at(3*t+e),X=position[3*i],Y=position[3*i+1],Z=position[3*i+2];of[i]=r;if(X<b[0])b[0]=X;if(Y<b[1])b[1]=Y;if(Z<b[2])b[2]=Z;if(X>b[3])b[3]=X;if(Y>b[4])b[4]=Y;if(Z>b[5])b[5]=Z}
  }
  yield;const out=new Float32Array(4*n),leaves=[];
  for(const b of box.values()){const size=Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2]),leaf=size<(b[6]<=4?card:most);b[7]=leaf?0:1;if(leaf&&size>.02)leaves.push([(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2,size/2])}
  for(let i=0;i<n;i++){const b=box.get(of[i]);if(!b){out[4*i+3]=1;continue}out[4*i]=(b[0]+b[3])/2;out[4*i+1]=(b[1]+b[4])/2;out[4*i+2]=(b[2]+b[5])/2;out[4*i+3]=b[7]}
  // A sample of the leaves is enough to see how much of the picture they take.
  const step=Math.max(1,Math.ceil(leaves.length/240));
  return {at:out,leaves:leaves.filter((_,i)=>i%step===0).map(l=>[l[0],l[1],l[2],l[3]*Math.sqrt(step)]),reach:leaves.reduce((r,l)=>Math.max(r,Math.hypot(l[0],l[1],l[2])+l[3]),0)};
}

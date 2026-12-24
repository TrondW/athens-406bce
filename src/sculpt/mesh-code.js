// Reads meshes pressed as a walk over their skin (pipeline/reliefs/meshcode.py; both walk the same way, so keep them alike).
// Every triangle hangs on an edge that is already there. 0 brings a new point, 1…40 counts outward along the ring of open
// edges to a known one (odd ahead, even behind), 254 tells one outright, 255 says that nothing hangs on this edge.
// Where faces meet in an edge one point has several corners; marks tell which: 0 the edge's or the latest, 1 a new one.
const NEW=0,BORDER=255,FAR=254,MOST=40;
export function readWalk(body,at,{points,verts,index:length,walk:[steps,far,marks]}){
  const index=new (verts>65535?Uint32Array:Uint16Array)(length),lead=new Uint32Array(points*3),home=new Uint32Array(verts),near=new Uint32Array(verts*2),twin=new Int32Array(verts).fill(-1);
  const N=length+3,made=()=>new Int32Array(N),x=made(),y=made(),o=made(),kx=made(),ky=made(),ko=made(),pr=made(),nx=made(),chain=made(),stack=made(),open=new Uint8Array(N);
  const latest=new Int32Array(points).fill(-1),older=new Int32Array(verts).fill(-1);
  let bits=6;while(1<<bits<length)bits++;const head=new Int32Array(1<<bits).fill(-1),slot=(a,b)=>Math.imul(Math.imul(a,73856093)^Math.imul(b,19349663),-1640531535)>>>32-bits;
  let edges=0,deep=0,out=0,top=0,count=0,step=at,told=0;const lo=at+steps,mid=lo+far,hi=mid+far;let mark=hi+far;const end=mark+marks;
  const tell=()=>{const v=top-1-(body[lo+told]|body[mid+told]<<8|body[hi+told]<<16);told++;return v};
  const point=(a,b,c)=>{const i=top*3;lead[i]=a;lead[i+1]=b;lead[i+2]=c;return top++};
  const edge=(a,b,c,A,B,C)=>{const e=edges++;x[e]=a;y[e]=b;o[e]=c;kx[e]=A;ky[e]=B;ko[e]=C;pr[e]=nx[e]=e;open[e]=1;stack[deep++]=e;return e};
  const link=(a,b)=>{nx[a]=b;pr[b]=a},shut=e=>{open[e]=0;const a=pr[e],b=nx[e];nx[a]=b;pr[b]=a};
  const settle=e=>{   // is the other side there already? then both are done with
    for(let g=head[slot(y[e],x[e])];g>=0;g=chain[g])if(open[g]&&x[g]===y[e]&&y[g]===x[e]){shut(g);shut(e);return}
    const h=slot(x[e],y[e]);chain[e]=head[h];head[h]=e;
  };
  const corner=(p,hint,a,b)=>{
    let k=-1;
    if(latest[p]>=0){
      const m=body[mark++];
      if(m!==1){let left=m?m-1:0;if(hint>=0&&left--===0)k=hint;else for(k=latest[p];k>=0;k=older[k])if(k!==hint&&left--===0)break}
    }
    if(k<0){k=count++;home[k]=p;near[k*2]=a;near[k*2+1]=b;twin[k]=latest[p];older[k]=latest[p];latest[p]=k}
    else if(latest[p]!==k){let q=latest[p];while(older[q]!==k)q=older[q];older[q]=older[k];older[k]=latest[p];latest[p]=k}
    return k;
  };
  while(out<length){
    while(deep&&!open[stack[deep-1]])deep--;
    if(!deep){
      const k=Math.max(top-1,0),a=body[step++]===NEW?point(k,k,k):tell(),b=body[step++]===NEW?point(a,a,a):tell(),c=body[step++]===NEW?point(a,b,a):tell();
      const z=Math.max(count-1,0),A=corner(a,-1,z,z),B=corner(b,-1,A,A),C=corner(c,-1,A,B);index[out++]=A;index[out++]=B;index[out++]=C;
      const r=edge(b,a,c,B,A,C),s=edge(a,c,b,A,C,B),t=edge(c,b,a,C,B,A);link(r,s);link(s,t);link(t,r);settle(r);settle(s);settle(t);continue;
    }
    const e=stack[--deep],op=body[step++];if(op===BORDER){shut(e);continue}
    const a=x[e],b=y[e];let c,hit=-1,ahead=false;
    if(op===NEW)c=point(a,b,o[e]);else if(op===FAR)c=tell();
    else{ahead=(op&1)===1;hit=e;for(let i=op+1>>1;i>0;i--)hit=ahead?nx[hit]:pr[hit];c=ahead?y[hit]:x[hit]}
    const A=corner(a,kx[e],count-1,count-1),B=corner(b,ky[e],A,A),C=corner(c,-1,A,B);index[out++]=A;index[out++]=B;index[out++]=C;
    const r=edge(a,c,b,A,C,B),s=edge(c,b,a,C,B,A);let p=pr[e],n=nx[e];open[e]=0;if(p===e){p=s;n=r}
    link(p,r);link(r,s);link(s,n);
    if(hit>=0){const u=ahead?hit:pr[hit],v=ahead?nx[hit]:hit;link(r,v);link(u,s)}
    settle(r);settle(s);
  }
  if(top!==points||count!==verts||step!==lo||mark!==end)throw Error('a mesh was read out of step');
  return {index,lead,home,near,twin,at:end};
}
// The place of every point, one axis: told from the far corner of the square that the last two triangles make.
export function readPlace(body,at,points,lead){
  const v=new Int32Array(points);
  for(let i=0,r=0;i<points;i++,r+=3){const q=body[at+i]|body[at+points+i]<<8,d=(q>>1)^-(q&1);v[i]=i?v[lead[r]]+v[lead[r+1]]-v[lead[r+2]]+d:d}
  return v;
}
// One number per corner. mean: between the ends of the edge it hangs on; twin: the same, but a further corner is like its twin; like: as the first end, or its twin.
export function readChannel(body,at,verts,{near,twin},how,wide=false){
  const v=new Int32Array(verts);
  for(let i=0;i<verts;i++){
    const g=!i?0:how!=='mean'&&twin[i]>=0?v[twin[i]]:how==='like'?v[near[i*2]]:v[near[i*2]]+v[near[i*2+1]]>>1;
    if(wide){const q=body[at+i]|body[at+verts+i]<<8;v[i]=g+((q>>1)^-(q&1))}else v[i]=g+body[at+i]&255;
  }
  return v;
}
// A slope folded onto a square, two numbers from 0 to 254, back to three of a signed byte each.
export function unfold(a,b,out,at){
  let x=a/127-1,y=b/127-1;const z=1-Math.abs(x)-Math.abs(y);
  if(z<0){const u=x;x=(1-Math.abs(y))*(u>=0?1:-1);y=(1-Math.abs(u))*(y>=0?1:-1)}
  const l=127/Math.hypot(x,y,z);out[at]=Math.round(x*l);out[at+1]=Math.round(y*l);out[at+2]=Math.round(z*l);
}

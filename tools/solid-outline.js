// Outlines of the solid parts of a square of ground, from a picture of it seen
// from above. For tools/bake-solids.mjs and its test. No drawing, no page.

/** Close joints and cracks, drop crumbs, fill small gaps: `field` is n×n of 0 and 1. */
export function tidy(field,n,{crumb=10,gap=64}={}){
  const at=(f,i,j)=>f[Math.min(n-1,Math.max(0,j))*n+Math.min(n-1,Math.max(0,i))];
  const pass=(f,want)=>{// one step wider (1) or narrower (0), first along the rows, then across
    const a=new Uint8Array(n*n),b=new Uint8Array(n*n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;a[k]=f[k]===want||at(f,i-1,j)===want||at(f,i+1,j)===want?want:1-want}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;b[k]=a[k]===want||at(a,i,j-1)===want||at(a,i,j+1)===want?want:1-want}
    return b;
  };
  const out=pass(pass(field,1),0),seen=new Uint8Array(n*n),stack=new Int32Array(n*n);
  for(let k0=0;k0<n*n;k0++){
    if(seen[k0])continue;
    const kind=out[k0];let top=0,size=0;stack[top++]=k0;seen[k0]=1;const from=size;const list=[];
    while(top){
      const k=stack[--top],i=k%n;size++;if(list.length<=gap)list.push(k);
      if(i>0&&!seen[k-1]&&out[k-1]===kind){seen[k-1]=1;stack[top++]=k-1}
      if(i<n-1&&!seen[k+1]&&out[k+1]===kind){seen[k+1]=1;stack[top++]=k+1}
      if(k>=n&&!seen[k-n]&&out[k-n]===kind){seen[k-n]=1;stack[top++]=k-n}
      if(k<n*(n-1)&&!seen[k+n]&&out[k+n]===kind){seen[k+n]=1;stack[top++]=k+n}
    }
    if(size-from<(kind?crumb:gap))for(const k of list)out[k]=1-kind;
  }
  return out;
}

/** Closed lines round everything solid, [x,z,x,z,…] in cells from the corner. `level` below a half draws them a little outside. */
export function trace(field,n,level=.38){
  // The square goes on for three cells beyond its edges, so that what is cut there leaves no seam.
  const E=3,m=n+2*E+2,f=new Float32Array(m*m),at=(i,j)=>field[Math.min(n-1,Math.max(0,j))*n+Math.min(n-1,Math.max(0,i))];
  // Smoothed over the neighbours, so that a slanting edge is no staircase.
  const w=[.06,.24,.40,.24,.06],row=new Float32Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){let s=0;for(let q=-2;q<=2;q++)s+=w[q+2]*at(i+q,j);row[j*n+i]=s}
  const soft=new Float32Array(n*n),held=v=>Math.min(n-1,Math.max(0,v));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){let s=0;for(let q=-2;q<=2;q++)s+=w[q+2]*row[held(j+q)*n+i];soft[j*n+i]=s}
  for(let j=-E;j<n+E;j++)for(let i=-E;i<n+E;i++)f[(j+E+1)*m+i+E+1]=soft[held(j)*n+held(i)];
  const next=new Int32Array(2*m*m).fill(-1),H=(i,j)=>2*(j*m+i),V=(i,j)=>2*(j*m+i)+1,starts=[];
  for(let j=0;j<m-1;j++)for(let i=0;i<m-1;i++){
    const a=f[j*m+i]>level,b=f[j*m+i+1]>level,c=f[(j+1)*m+i+1]>level,d=f[(j+1)*m+i]>level,s=a|b<<1|c<<2|d<<3;if(s===0||s===15)continue;
    const N=H(i,j),E=V(i+1,j),S=H(i,j+1),W=V(i,j),go=(p,q)=>{next[p]=q;starts.push(p)};
    if(s===1)go(N,W);else if(s===2)go(E,N);else if(s===3)go(E,W);else if(s===4)go(S,E);else if(s===6)go(S,N);else if(s===7)go(S,W);
    else if(s===8)go(W,S);else if(s===9)go(N,S);else if(s===11)go(E,S);else if(s===12)go(W,E);else if(s===13)go(N,E);else if(s===14)go(W,N);
    else if(s===5){go(N,W);go(S,E)}else{go(E,N);go(W,S)}
  }
  const point=e=>{const k=e>>1,i=k%m,j=(k-i)/m,a=f[k],b=e&1?f[k+m]:f[k+1],t=(level-a)/(b-a);return e&1?[i-E-.5,j-E-.5+t]:[i-E-.5+t,j-E-.5]};
  const rings=[];
  for(const s of starts){if(next[s]<0)continue;const r=[];let e=s;while(next[e]>=0){const p=point(e);r.push(p[0],p[1]);const q=next[e];next[e]=-1;e=q}if(r.length>=6)rings.push(r)}
  return rings;
}

/** Fewer points: `slack(x,z)` says how far the line may stray there. */
export function simplify(ring,slack){
  const n=ring.length/2,X=k=>ring[2*(k%n)],Z=k=>ring[2*(k%n)+1];let far=0,best=0;
  for(let k=1;k<n;k++){const d=(X(k)-X(0))**2+(Z(k)-Z(0))**2;if(d>best){best=d;far=k}}
  // Begin at a real corner: the point farthest from the farthest one.
  let start=far;best=0;for(let k=0;k<n;k++){const d=(X(k)-X(far))**2+(Z(k)-Z(far))**2;if(d>best){best=d;start=k}}
  if(start>far)[start,far]=[far,start];
  const keep=[],run=(a,b)=>{
    const ax=X(a),az=Z(a),dx=X(b)-ax,dz=Z(b)-az,l=dx*dx+dz*dz||1e-9;let worst=1,at=-1;
    for(let k=a+1;k<b;k++){const px=X(k)-ax,pz=Z(k)-az,t=Math.min(1,Math.max(0,(px*dx+pz*dz)/l)),d=Math.hypot(px-t*dx,pz-t*dz)/slack(X(k),Z(k));if(d>worst){worst=d;at=k}}
    if(at<0)return;run(a,at);keep.push(at);run(at,b);
  };
  keep.push(start);run(start,far);keep.push(far);run(far,start+n);
  return keep.flatMap(k=>[X(k),Z(k)]);
}
export const area=r=>{let s=0;for(let k=0,n=r.length;k<n;k+=2)s+=r[k]*r[(k+3)%n]-r[(k+2)%n]*r[k+1];return s/2};
export const inside=(rings,x,z)=>{let s=false;for(const r of rings)for(let k=0,n=r.length;k<n;k+=2){const a=r[k+1],b=r[(k+3)%n];if(a>z!==b>z&&r[k]+(z-a)*(r[(k+2)%n]-r[k])/(b-a)>x)s=!s}return s};

/** Everything together: the lines in whole steps. They stray a cell at most, and what has fewer than `least` cells is left out. */
export function outline(field,n,{steps=2,slack=1,least=12}={}){
  const out=[];
  for(const r of trace(tidy(field,n),n)){
    const s=simplify(r,()=>slack).map(v=>Math.round(v*steps)),t=[];
    for(let k=0;k<s.length;k+=2)if(!t.length||s[k]!==t.at(-2)||s[k+1]!==t.at(-1))t.push(s[k],s[k+1]);
    while(t.length>2&&t[0]===t.at(-2)&&t[1]===t.at(-1))t.length-=2;
    if(t.length<6||Math.abs(area(t))<least*steps*steps)continue;
    out.push(t);
  }
  return out;
}

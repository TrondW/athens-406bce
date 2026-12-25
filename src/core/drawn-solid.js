// What of a drawn thing stands in a man's way. A stall is a board and four posts under an awning, not a block:
// he may stand under the awning, and must not walk through the post. Read off the model itself, so that both agree.

const CELL=.08,FOOT=.2,DUCK=1.38,HEAD=1.78,BIN=.06; // metres: he steps over FOOT, ducks under DUCK, stands under HEAD
/**
 * The solid parts of a geometry that stands on y=0, as boxes in its own frame: [u, v, half width, half depth, from, to].
 * `girth` is half his width: gaps he cannot enter are closed, so that no shoulder catches in them.
 * Parts that begin above DUCK hang over him. What he stands on (`floors`, from drawnFloors) is no obstacle, nor is its edge.
 */
export function drawnSolids(geometry,{girth=.4,most=14,floors=[]}={}){
  const P=geometry.attributes.position,I=geometry.index,N=I?I.count:P.count,at=k=>I?I.getX(k):k;let x0=9e9,x1=-9e9,z0=9e9,z1=-9e9;
  const tri=[];
  for(let k=0;k<N;k+=3){
    const t=[at(k),at(k+1),at(k+2)].map(i=>[P.getX(i),P.getY(i),P.getZ(i)]),lo=Math.min(t[0][1],t[1][1],t[2][1]),hi=Math.max(t[0][1],t[1][1],t[2][1]);
    if(hi<FOOT||lo>HEAD+.02)continue;tri.push(t);for(const p of t){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2])}
  }
  if(!tri.length)return [];
  const pad=Math.ceil((2*girth+.1)/CELL),nx=Math.ceil((x1-x0)/CELL)+2*pad+1,nz=Math.ceil((z1-z0)/CELL)+2*pad+1,X0=x0-pad*CELL,Z0=z0-pad*CELL,bits=new Uint32Array(nx*nz);
  const cell=(x,z)=>Math.floor((z-Z0)/CELL)*nx+Math.floor((x-X0)/CELL);
  for(const [a,b,c] of tri){
    const e=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),n=Math.max(1,Math.ceil(Math.max(e(a,b),e(b,c),e(c,a))/.035));
    for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){
      const u=i/n,v=j/n,w=1-u-v,y=a[1]*w+b[1]*u+c[1]*v;if(y<FOOT||y>HEAD)continue;
      bits[cell(a[0]*w+b[0]*u+c[0]*v,a[2]*w+b[2]*u+c[2]*v)]|=1<<Math.floor((y-FOOT)/BIN);
    }
  }
  for(const [u,v,w,d,top] of floors)for(let j=Math.floor((v-d-Z0)/CELL)-1;j<=Math.floor((v+d-Z0)/CELL)+1;j++)for(let i=Math.floor((u-w-X0)/CELL)-1;i<=Math.floor((u+w-X0)/CELL)+1;i++)
    if(i>=0&&j>=0&&i<nx&&j<nz)bits[j*nx+i]=bits[j*nx+i]>>>Math.max(0,Math.ceil(top/BIN))<<Math.max(0,Math.ceil(top/BIN));
  const low=(1<<Math.ceil((DUCK-FOOT)/BIN))-1,hard=new Uint8Array(nx*nz),over=new Uint8Array(nx*nz);
  for(let i=0;i<bits.length;i++){if(bits[i]&low)hard[i]=1;else if(bits[i])over[i]=1}
  // Beside a post or a board a few points alone are not something overhead.
  for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(over[k]&&(hard[k-1]||hard[k+1]||hard[k-nx]||hard[k+nx]||hard[k-nx-1]||hard[k-nx+1]||hard[k+nx-1]||hard[k+nx+1]))over[k]=0}
  // Where his middle may be, coming from outside; everything his width does not reach from there is closed to him.
  const near=(set,r)=>{const out=new Uint8Array(nx*nz),k=Math.ceil(r/CELL);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)if(set[j*nx+i])for(let b=-k;b<=k;b++)for(let a=-k;a<=k;a++){
    const p=i+a,q=j+b;if(p<0||q<0||p>=nx||q>=nz)continue;if(Math.hypot(a,b)*CELL<=r+1e-6)out[q*nx+p]=1}return out};
  const barred=near(hard,girth),free=new Uint8Array(nx*nz),todo=[0];free[0]=1;
  while(todo.length){const c=todo.pop(),i=c%nx,j=(c-i)/nx;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=i+a,q=j+b,k=q*nx+p;if(p<0||q<0||p>=nx||q>=nz||free[k]||barred[k])continue;free[k]=1;todo.push(k)}}
  const open=near(free,girth+.01),solid=new Uint8Array(nx*nz);for(let i=0;i<solid.length;i++)solid[i]=hard[i]||!open[i]?1:0;
  const parts=[],cover=(set,must,lofty)=>{
    const left=set.slice(),due=must.slice();
    for(let n=0;n<most;n++){
      if(!due.some(Boolean))break;
      // The largest rectangle still uncovered.
      const h=new Int32Array(nx);let best=0,box=null;
      for(let j=0;j<nz;j++){const stack=[];for(let i=0;i<=nx;i++){if(i<nx)h[i]=left[j*nx+i]?h[i]+1:0;const H=i<nx?h[i]:0;let from=i;while(stack.length&&stack.at(-1)[1]>=H){const [s,t]=stack.pop(),area=t*(i-s);if(area>best){best=area;box=[s,j-t+1,i-1,j]}from=s}if(i<nx)stack.push([from,H])}}
      if(!box)break;const [a,b,c,d]=box;let y0=HEAD,y1=0,any=false;
      for(let j=b;j<=d;j++)for(let i=a;i<=c;i++){const k=j*nx+i;left[k]=0;if(due[k])any=true;due[k]=0;const m=bits[k];if(!m||(lofty?!over[k]:!hard[k]))continue;for(let q=0;q<27;q++)if(m&(1<<q)){const y=FOOT+q*BIN;if(lofty||y<DUCK||y-y1<.3){y0=Math.min(y0,y);y1=Math.max(y1,y+BIN)}}}
      // What was drawn in the neighbouring cell too counts as covered: a stone's round edge needs no box of its own.
      if(any)for(let j=Math.max(0,b-1);j<=Math.min(nz-1,d+1);j++)for(let i=Math.max(0,a-1);i<=Math.min(nx-1,c+1);i++)if((c-a+1)*(d-b+1)>3)due[j*nx+i]=0;
      if(any)parts.push([X0+(a+c+1)*CELL/2,Z0+(b+d+1)*CELL/2,(c-a+1)*CELL/2,(d-b+1)*CELL/2,lofty?y0:0,Math.max(y1,y0+.05)].map(v=>+v.toFixed(3)));
    }
  };
  cover(solid,hard,false);cover(over,over,true);return parts;
}

const GRID=.1,TALL=.64,TREAD=.36; // metres: higher than TALL no floor of a small building lies, and no step is higher than TREAD
/**
 * The floors and steps of a small building that stands on y=0, as level rectangles in its own frame: [u, v, half width, half depth, top].
 * Benches, chests and the bases of statues are none: a floor has room for several people, and steps lead up to it.
 */
export function drawnFloors(geometry,{room=3,most=10}={}){
  const P=geometry.attributes.position,I=geometry.index,N=I?I.count:P.count,at=k=>I?I.getX(k):k,tri=[];let x0=9e9,x1=-9e9,z0=9e9,z1=-9e9;
  for(let k=0;k<N;k+=3){
    const [a,b,c]=[at(k),at(k+1),at(k+2)].map(i=>[P.getX(i),P.getY(i),P.getZ(i)]),hi=Math.max(a[1],b[1],c[1]);if(hi>TALL||hi<.03)continue;
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],ny=u[2]*v[0]-u[0]*v[2],l=Math.hypot(u[1]*v[2]-u[2]*v[1],ny,u[0]*v[1]-u[1]*v[0]);if(!(ny>.95*l))continue;
    tri.push([a,b,c]);for(const p of [a,b,c]){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2])}
  }
  if(!tri.length||(x1-x0)*(z1-z0)<room)return [];
  const nx=Math.ceil((x1-x0)/GRID)+1,nz=Math.ceil((z1-z0)/GRID)+1,top=new Float32Array(nx*nz);
  for(const [a,b,c] of tri){ // a cell belongs to a face over its middle
    const area=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);if(Math.abs(area)<1e-9)continue;
    const i0=Math.floor((Math.min(a[0],b[0],c[0])-x0)/GRID),i1=Math.floor((Math.max(a[0],b[0],c[0])-x0)/GRID),j0=Math.floor((Math.min(a[2],b[2],c[2])-z0)/GRID),j1=Math.floor((Math.max(a[2],b[2],c[2])-z0)/GRID);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=x0+(i+.5)*GRID,z=z0+(j+.5)*GRID,v=((b[0]-x)*(c[2]-z)-(c[0]-x)*(b[2]-z))/area,w=((c[0]-x)*(a[2]-z)-(a[0]-x)*(c[2]-z))/area;
      if(v<-.02||w<-.02||v+w>1.02)continue;const y=v*a[1]+w*b[1]+(1-v-w)*c[1],k=j*nx+i;if(y>top[k])top[k]=y}
  }
  // The joints between slabs belong to the slabs.
  const whole=top.slice();for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i,a=Math.min(top[k-1],top[k+1]),b=Math.min(top[k-nx],top[k+nx]);whole[k]=Math.max(top[k],Math.max(a,b)<top[k]+.35?Math.max(a,b):0)}
  // What hangs together and has room.
  const seen=new Uint8Array(nx*nz),out=[];
  for(let s=0;s<seen.length;s++){
    if(seen[s]||!whole[s]||whole[s]>TREAD)continue;const cells=[s];seen[s]=1;let a=nx,b=0,c=nz,d=0;
    for(let q=0;q<cells.length;q++){const k=cells[q],i=k%nx,j=(k-i)/nx;a=Math.min(a,i);b=Math.max(b,i);c=Math.min(c,j);d=Math.max(d,j);
      for(const [p,r] of [[1,0],[-1,0],[0,1],[0,-1]]){const m=(j+r)*nx+i+p;if(i+p<0||j+r<0||i+p>=nx||j+r>=nz||seen[m]||!whole[m]||Math.abs(whole[m]-whole[k])>TREAD)continue;seen[m]=1;cells.push(m)}}
    if(cells.length*GRID*GRID<room||Math.min(b-a,d-c)*GRID<1)continue;
    const levels=new Map();for(const k of cells){const l=Math.round(whole[k]/.03);levels.set(l,[...levels.get(l)??[],k])}
    for(const [,own] of levels){
      const left=new Uint8Array(nx*nz);for(const k of own)left[k]=1;
      for(let n=0;n<most;n++){
        const h=new Int32Array(nx);let best=0,box=null;
        for(let j=0;j<nz;j++){const stack=[];for(let i=0;i<=nx;i++){if(i<nx)h[i]=left[j*nx+i]?h[i]+1:0;const H=i<nx?h[i]:0;let from=i;while(stack.length&&stack.at(-1)[1]>=H){const [q,t]=stack.pop(),wide=t*(i-q);if(wide>best&&Math.min(t,i-q)>1){best=wide;box=[q,j-t+1,i-1,j]}from=q}if(i<nx)stack.push([from,H])}}
        if(!box||best*GRID*GRID<.16)break;const [e,f,g,l]=box;let sum=0;for(let j=f;j<=l;j++)for(let i=e;i<=g;i++){sum+=whole[j*nx+i];left[j*nx+i]=0}
        out.push([x0+(e+g+1)*GRID/2,z0+(f+l+1)*GRID/2,(g-e+1)*GRID/2,(l-f+1)*GRID/2,sum/best].map(v=>+v.toFixed(3)));
      }
    }
  }
  return out;
}

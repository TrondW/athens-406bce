// Every drawn leaf and bough of the planted trees against the triangles of what
// is built. Knows nothing of src/world/tree-room.js, whose work it judges.
export function bvhOf(tris){ // tris: Float32Array 9 per triangle
  const n=tris.length/9,order=Uint32Array.from({length:n},(_,i)=>i),cen=new Float32Array(n*3),nodes=[];
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)cen[3*i+k]=(tris[9*i+k]+tris[9*i+3+k]+tris[9*i+6+k])/3;
  const boxes=[];
  const make=(a,b)=>{
    const id=nodes.length;const box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
    for(let i=a;i<b;i++){const t=order[i]*9;for(let v=0;v<9;v+=3)for(let k=0;k<3;k++){const x=tris[t+v+k];if(x<box[k])box[k]=x;if(x>box[3+k])box[3+k]=x}}
    nodes.push({box,a,b,l:-1,r:-1});
    if(b-a>6){let ax=0;for(let k=1;k<3;k++)if(box[3+k]-box[k]>box[3+ax]-box[ax])ax=k;
      const s=order.subarray(a,b),sorted=Uint32Array.from(s).sort((i,j)=>cen[3*i+ax]-cen[3*j+ax]);s.set(sorted);const m=(a+b)>>1;nodes[id].l=make(a,m);nodes[id].r=make(m,b)}
    return id;
  };if(n)make(0,n);
  const B=new Float32Array(nodes.length*6),K=new Int32Array(nodes.length*4);nodes.forEach((q,i)=>{B.set(q.box,i*6);K.set([q.a,q.b,q.l,q.r],i*4)});
  return {tris,order,B,K,n};
}
function seg(ax,ay,az,bx,by,bz,T,o){ // segment against triangle T[o..o+8]
  const e1x=T[o+3]-T[o],e1y=T[o+4]-T[o+1],e1z=T[o+5]-T[o+2],e2x=T[o+6]-T[o],e2y=T[o+7]-T[o+1],e2z=T[o+8]-T[o+2],dx=bx-ax,dy=by-ay,dz=bz-az;
  const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(Math.abs(det)<1e-12)return false;
  const inv=1/det,sx=ax-T[o],sy=ay-T[o+1],sz=az-T[o+2],u=(sx*px+sy*py+sz*pz)*inv;if(u<0||u>1)return false;
  const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=(dx*qx+dy*qy+dz*qz)*inv;if(v<0||u+v>1)return false;
  const t=(e2x*qx+e2y*qy+e2z*qz)*inv;return t>=0&&t<=1;
}
const cross=(T,o,Q)=>seg(T[o],T[o+1],T[o+2],T[o+3],T[o+4],T[o+5],Q,0)||seg(T[o+3],T[o+4],T[o+5],T[o+6],T[o+7],T[o+8],Q,0)||seg(T[o+6],T[o+7],T[o+8],T[o],T[o+1],T[o+2],Q,0)||
  seg(Q[0],Q[1],Q[2],Q[3],Q[4],Q[5],T,o)||seg(Q[3],Q[4],Q[5],Q[6],Q[7],Q[8],T,o)||seg(Q[6],Q[7],Q[8],Q[0],Q[1],Q[2],T,o);
const stack=new Int32Array(128);
export function query(b,Q,hit){
  if(!b.n)return;const lx=Math.min(Q[0],Q[3],Q[6]),ly=Math.min(Q[1],Q[4],Q[7]),lz=Math.min(Q[2],Q[5],Q[8]),hx=Math.max(Q[0],Q[3],Q[6]),hy=Math.max(Q[1],Q[4],Q[7]),hz=Math.max(Q[2],Q[5],Q[8]);
  let s=0;stack[s++]=0;const {B,K,order,tris}=b;
  while(s){const i=stack[--s],o=i*6;if(B[o]>hx||B[o+3]<lx||B[o+1]>hy||B[o+4]<ly||B[o+2]>hz||B[o+5]<lz)continue;
    const k=i*4;if(K[k+2]>=0){stack[s++]=K[k+2];stack[s++]=K[k+3];continue}
    for(let j=K[k];j<K[k+1];j++){const t=order[j];if(cross(tris,t*9,Q))hit(t)}}
}
const shapes=new Map();
function shapeOf(g,leaf){
  if(shapes.has(g))return shapes.get(g);
  const p=g.attributes.position,ix=g.index,n=(ix?ix.count:p.count)/3,tris=new Float32Array(n*9),at=(t,k)=>ix?ix.getX(3*t+k):3*t+k;
  for(let t=0;t<n;t++)for(let k=0;k<3;k++){const i=at(t,k);tris[9*t+3*k]=p.getX(i);tris[9*t+3*k+1]=p.getY(i);tris[9*t+3*k+2]=p.getZ(i)}
  let card=null,cards=0;
  if(leaf){const up=Int32Array.from({length:p.count},(_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
    for(let t=0;t<n;t++){const a=find(at(t,0));up[find(at(t,1))]=a;up[find(at(t,2))]=find(a)}
    const ids=new Map();card=new Int32Array(n);for(let t=0;t<n;t++){const r=find(at(t,0));if(!ids.has(r))ids.set(r,ids.size);card[t]=ids.get(r)}cards=ids.size;
  }
  const box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<tris.length;i++){const k=i%3;if(tris[i]<box[k])box[k]=tris[i];if(tris[i]>box[3+k])box[3+k]=tris[i]}
  const s={bvh:bvhOf(tris),card,cards,box};shapes.set(g,s);return s;
}
/** Every tree and shrub that is drawn: its wood and its leaves at the root. */
export function treesOf(flora,three,{shrubs=true}={}){
  const by=new Map(),m=new three.Matrix4();
  flora.updateMatrixWorld(true);
  flora.traverse(o=>{
    if(!o.isInstancedMesh)return;const a=/^(attica-[a-z-]+?(?:-\d+-hero)?)-(foliage|bark)-(.*)$/.exec(o.name);if(!a)return;
    const [,kind,part,tag]=a;if(/lod|-lod/.test(tag))return;if(!shrubs&&/shrub|fern|lavender/.test(kind))return;if(/fern|lavender|grass|flower/.test(kind))return;
    const arr=o.userData.allMatrices??o.instanceMatrix.array;
    for(let i=0;i<o.count;i++){const e=arr.subarray(i*16,i*16+16),key=kind+'/'+e[12].toFixed(3)+'/'+e[14].toFixed(3);
      let t=by.get(key);if(!t)by.set(key,t={kind:kind.replace('attica-',''),x:e[12],y:e[13],z:e[14],m:e,parts:[]});
      t.parts.push({leaf:part==='foliage',g:o.geometry,m:e})}
  });
  return [...by.values()];
}
/** `built` gives batches [name, Float32Array of nine numbers per triangle]. Notes on each tree what stands in it. */
export function measure(trees,{built,ground,three}){
  const cells=new Map(),C=2,key=(i,j)=>(i+4000)*8192+(j+4000);
  const inv=new three.Matrix4();
  for(const t of trees){
    t.lo=[1e9,1e9,1e9];t.hi=[-1e9,-1e9,-1e9];t.base=ground(t.x,t.z);t.hits={};t.wood=0;t.leafCards=new Set();t.cards=0;t.roofs=null;
    for(const p of t.parts){const s=p.s=shapeOf(p.g,p.leaf);t.cards+=s.cards;inv.fromArray(p.m).invert();p.i=Float64Array.from(inv.elements);p.off=t.cards-s.cards;
      for(let c=0;c<8;c++){const q=[s.box[c&1?3:0],s.box[c&2?4:1],s.box[c&4?5:2]];for(let k=0;k<3;k++){const w=p.m[k]*q[0]+p.m[4+k]*q[1]+p.m[8+k]*q[2]+p.m[12+k];if(w<t.lo[k])t.lo[k]=w;if(w>t.hi[k])t.hi[k]=w}}}
    t.lo[1]=Math.max(t.lo[1],t.base+.12);
    for(let i=Math.floor(t.lo[0]/C);i<=Math.floor(t.hi[0]/C);i++)for(let j=Math.floor(t.lo[2]/C);j<=Math.floor(t.hi[2]/C);j++){const k=key(i,j);let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push(t)}
  }
  const Q=new Float64Array(9);let stamp=0;
  for(const t of trees)t.stamp=0;
  for(const [name,P] of built){const n=P.length/9;
    for(let i=0;i<n;i++){const o=i*9;
      const lx=Math.min(P[o],P[o+3],P[o+6]),hx=Math.max(P[o],P[o+3],P[o+6]),lz=Math.min(P[o+2],P[o+5],P[o+8]),hz=Math.max(P[o+2],P[o+5],P[o+8]);
      const i0=Math.floor(lx/C),i1=Math.floor(hx/C),j0=Math.floor(lz/C),j1=Math.floor(hz/C);if((i1-i0)*(j1-j0)>4000)continue;
      stamp++;let ly,hy;
      for(let a=i0;a<=i1;a++)for(let b=j0;b<=j1;b++){const l=cells.get(key(a,b));if(!l)continue;ly??=Math.min(P[o+1],P[o+4],P[o+7]);hy??=Math.max(P[o+1],P[o+4],P[o+7]);
        for(const t of l){if(t.stamp===stamp)continue;t.stamp=stamp;
          // A roof, awning or ceiling over the root.
          if(hy>t.base+1.2&&lx<=t.x&&hx>=t.x&&lz<=t.z&&hz>=t.z){
            const d=(P[o+5]-P[o+8])*(P[o]-P[o+6])+(P[o+6]-P[o+3])*(P[o+2]-P[o+8]);
            if(Math.abs(d)>1e-6){const u=((P[o+5]-P[o+8])*(t.x-P[o+6])+(P[o+6]-P[o+3])*(t.z-P[o+8]))/d,v=((P[o+8]-P[o+2])*(t.x-P[o+6])+(P[o]-P[o+6])*(t.z-P[o+8]))/d;
              if(u>=0&&v>=0&&u+v<=1){const y=u*P[o+1]+v*P[o+4]+(1-u-v)*P[o+7];if(y>t.base+1.2)(t.roofs??={})[name]=+(y-t.base).toFixed(2)}}
          }
          if(lx>t.hi[0]||hx<t.lo[0]||lz>t.hi[2]||hz<t.lo[2]||ly>t.hi[1]||hy<t.lo[1])continue;
          for(const p of t.parts){const e=p.i;for(let k=0;k<9;k+=3){const x=P[o+k],y=P[o+k+1],z=P[o+k+2];Q[k]=e[0]*x+e[4]*y+e[8]*z+e[12];Q[k+1]=e[1]*x+e[5]*y+e[9]*z+e[13];Q[k+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}
            query(p.s.bvh,Q,h=>{
              if(p.leaf){const c=p.off+p.s.card[h];if(!t.leafCards.has(c)||!t.hits[name]){t.leafCards.add(c);const r=t.hits[name]??=[0,0];r[1]++}}
              else{const T=p.s.bvh.tris,k=h*9,m=p.m,y=m[1]*(T[k]+T[k+3]+T[k+6])/3+m[5]*(T[k+1]+T[k+4]+T[k+7])/3+m[9]*(T[k+2]+T[k+5]+T[k+8])/3+m[13];if(y<t.base+.12)return;t.wood++;const r=t.hits[name]??=[0,0];r[0]++}
            })}
        }}
    }
  }
  return trees;
}
/** Houses of the city and of the port and the walls of the yards, as triangles in the world. */
export function* houseTriangles({layout,port,seat,walls,wallTop,ground,heightAt},three){
  const m=new three.Matrix4(),q=new three.Quaternion(),up=new three.Vector3(0,1,0),v=new three.Vector3();
  const flat=g=>{const p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count,out=new Float32Array(n*3);for(let i=0;i<n;i++){v.fromBufferAttribute(p,ix?ix.getX(i):i);out.set([v.x,v.y,v.z],i*3)}return out};
  const shapes=layout.archetypes.map(h=>[['wall',flat(h.wall)],['roof',flat(h.roof)]]);
  function* put(arch,x,y,z,yaw,sx,sy,sz,where){
    const e=m.compose(new three.Vector3(x,y,z),q.setFromAxisAngle(up,yaw),new three.Vector3(sx,sy,sz)).elements;
    for(const [part,p] of shapes[arch]){const o=new Float32Array(p.length);for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++)o[i+k]=e[k]*p[i]+e[4+k]*p[i+1]+e[8+k]*p[i+2]+e[12+k];yield [where+' '+part,o]}
  }
  for(const [arch,list] of layout.placements.entries())for(const p of list)yield* put(arch,p.x,p.y,p.z,p.rotY,p.scaleX,p.scaleY,p.scaleZ,'house');
  for(const p of port){const o=seat(p,layout.archetypes[p.arch].wall,ground);yield* put(p.arch,o.x,o.y,o.z,p.yaw,o.sx,o.sy,o.sz,'port house')}
  for(const w of walls){
    if(w.gone)continue;const top=wallTop(heightAt,w),n=Math.max(1,Math.ceil(w.length/2)),out=[];
    for(let i=0;i<n;i++){const at=t=>[w.a[0]+(w.c[0]-w.a[0])*t/w.length,w.a[1]+(w.c[1]-w.a[1])*t/w.length],s=i*w.length/n,t=(i+1)*w.length/n,[x,z]=at(s),[u,b]=at(t),h=top(s),k=top(t);
      out.push(x,h-3,z,u,k-3,b,u,k,b,x,h-3,z,u,k,b,x,h,z)}
    yield ['yard wall',Float32Array.from(out)];
  }
}

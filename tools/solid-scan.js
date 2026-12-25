// Reads, in the running page, what is really drawn near a place: the height of
// the soil and of every solid thing lying on it, seen from above, and every
// plant that comes through it. tools/solid-page.js counts and draws with it.
// It never looks at the plan of the city.
import * as T from 'three';
import {finishOf} from '../src/materials/finish.js';
import {roleOf,within} from '../src/core/roles.js';
import {allPlacements} from '../src/world/tree-batches.js';

// What a blade cannot be stopped by, or what is no part of the ground.
const LOOSE=new Set(['bark','ember','decal','bird','plume','smoke','rain','wick','flame','dust','shadow','recess','cloth','pottery','basic']);
const SOFT=new Set(['earth','road','street']);
// Field stones laid down round the walker. They report themselves (layStone in solid-ground.js) and are not baked.
const STREWN=/^(loose-stones:|dry-field-limestone)/;
/** soil, solid, plant or nothing (null). */
export function kindOf(o){
  const m=[o.material].flat()[0];if(!m||o.userData.noAudit)return null;
  const r=roleOf(o),f=finishOf(m,o)??{},name=o.name+' '+(o.parent?.name??'')+' '+m.name;
  if(o.isSkinnedMesh||m.userData?.citizen||r.moves||r.water||f.water||r.staff||m.isShaderMaterial||m.isSpriteMaterial||m.visible===false||m.colorWrite===false)return null;
  if(/^attic-sward/.test(o.name)||/^front-wear$/.test(m.name))return null;
  // The silt of the low stream, the earth banks of the brook, and the beds of the planes.
  if(/plane-tree-beds|low-water banks|brook banks/.test(o.name))return 'soil';
  if(f.kind==='leaf'||m.userData?.groundFlora||/stubble|litter|grain|oats|hedges|vines|thistle|garden-crop|outwork-garden|fallen|leaves|straw|hay|wildflower|small-kit-plants|flower|grass|foliage|herb/i.test(name)&&!/marble|stone|gravel|olive-leaf/i.test(name))return 'plant';
  if(r.ground)return r.ground==='outcrop'&&!/meadow-patch/.test(o.name)?'solid':'soil';
  if(LOOSE.has(f.kind)||r.fires||r.moves)return null;
  // Flags stay flags, even if their colour is called road earth.
  if(f.kind==='paving')return 'solid';
  if(f.variant==='streetStone'&&(r.look==='bed'||r.look==='squares'))return 'soil';
  if(f.variant==='precinctFill'||SOFT.has(f.kind)||f.kind==='mapped'&&/earth|gravel|sand|soil/i.test(name)||/gravel bars|earth/i.test(m.name))return 'soil';
  return 'solid';
}

// What stands still is sorted into squares of 64 m once, and not gone through again for every square of the city.
const B=64,bins=new WeakMap(),rounds=new WeakMap(),faces=new WeakMap();
// each(visit) calls visit(k,x0,x1,z0,z1) for every thing; what is wider than some squares is always asked.
function sorted(each){
  let i0=1e9,i1=-1e9,j0=1e9,j1=-1e9,n=0;const wide=[],f=v=>Math.floor(v/B),far=(a,b,c,d)=>b-a>5*B||d-c>5*B;
  each((k,a,b,c,d)=>{if(far(a,b,c,d)){wide.push(k);return}i0=Math.min(i0,f(a));i1=Math.max(i1,f(b));j0=Math.min(j0,f(c));j1=Math.max(j1,f(d))});
  if(i1<i0)return {wide,W:0,H:0};
  const W=i1-i0+1,H=j1-j0+1,first=new Uint32Array(W*H+1);
  const over=(run)=>each((k,a,b,c,d)=>{if(!far(a,b,c,d))for(let i=f(a);i<=f(b);i++)for(let j=f(c);j<=f(d);j++)run((j-j0)*W+i-i0,k)});
  over(q=>first[q+1]++);for(let q=0;q<W*H;q++)first[q+1]+=first[q];
  const list=new Uint32Array(first[W*H]),at=first.slice();over((q,k)=>{list[at[q]++]=k});
  return {wide,i0,j0,W,H,first,list};
}
function gather({wide,i0,j0,W,H,first,list},x0,z0,size){
  const out=[...wide];let squares=0;
  for(let i=Math.floor(x0/B);i*B<x0+size;i++)for(let j=Math.floor(z0/B);j*B<z0+size;j++){
    const a=i-i0,b=j-j0;if(a<0||b<0||a>=W||b>=H)continue;squares++;for(let q=first[b*W+a];q<first[b*W+a+1];q++)out.push(list[q]);
  }
  return squares>1?[...new Set(out)]:out;
}
const mark=(o,list,base)=>list.length+' '+(allPlacements.has(o)?'':o.count+' '+o.instanceMatrix.version+' ')+base.elements.slice(12,15).map(v=>v.toFixed(2));
function circles(o,list,count,base,ball){
  const id=mark(o,list,base),was=rounds.get(o);if(was?.id===id)return was;
  const c=new Float32Array(2*count),r=new Float32Array(count),m=new T.Matrix4(),s=new T.Sphere();
  for(let i=0;i<count;i++){s.copy(ball).applyMatrix4(m.fromArray(list,16*i).premultiply(base));c[2*i]=s.center.x;c[2*i+1]=s.center.z;r[i]=s.radius}
  const now={id,c,r};rounds.set(o,now);return now;
}
function inBins(c,r,count,o,x0,z0,size){
  const {id}=rounds.get(o);let b=bins.get(o);
  if(b?.id!==id){
    b={id,map:sorted(visit=>{for(let k=0;k<count;k++){const x=c[2*k],z=c[2*k+1],s=r[k];if(s>0)visit(k,x-s,x+s,z-s,z+s)}})};
    bins.set(o,b);
  }
  return gather(b.map,x0,z0,size);
}
function trianglesIn(o,p,ix,m,from,to,x0,z0,size){
  const id=[p.version,from,to,...m.elements].join();let b=faces.get(o);
  if(b?.id!==id){
    const e=m.elements,n=p.count,X=new Float32Array(n),Z=new Float32Array(n);
    for(let k=0;k<n;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k);X[k]=e[0]*x+e[4]*y+e[8]*z+e[12];Z[k]=e[2]*x+e[6]*y+e[10]*z+e[14]}
    b={id,map:sorted(visit=>{for(let k=from;k+2<to;k+=3){
      const u=ix?ix.getX(k):k,v=ix?ix.getX(k+1):k+1,w=ix?ix.getX(k+2):k+2;
      visit(k,Math.min(X[u],X[v],X[w]),Math.max(X[u],X[v],X[w]),Math.min(Z[u],Z[v],Z[w]),Math.max(Z[u],Z[v],Z[w]));
    }})};
    faces.set(o,b);
  }
  return gather(b.map,x0,z0,size);
}
const kinds=new WeakMap();
function kept(o){const k=kinds.get(o);if(k&&k[0]===o.material)return k[1];const v=carried(o)?null:kindOf(o);kinds.set(o,[o.material,v]);return v}

export class Scan{
  /** A square of `size` metres with its corner at x0,z0, `cell` metres a pixel. */
  constructor(root,x0,z0,size,cell=.1){
    Object.assign(this,{root,x0,z0,size,cell,n:Math.round(size/cell)});
    const N=this.n*this.n;
    this.soil=new Float32Array(N).fill(-1e4);this.top=new Float32Array(N).fill(-1e4);this.by=new Uint16Array(N);this.low=new Float32Array(N).fill(1e4);this.within=new Uint16Array(N);this.names=[''];this.earth=new Uint16Array(N);this.fixed=new Uint8Array(N);
    this.meshes={soil:[],solid:[],plant:[]};
    const box=new T.Box3(),off=root.position;
    root.updateMatrixWorld();
    root.traverseVisible(o=>{
      if(!o.isMesh||!o.geometry?.attributes.position)return;
      const kind=kept(o);if(!kind)return;
      if(!o.isInstancedMesh){
        if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
        box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).translate(off.clone().negate());
        if(box.max.x<x0||box.min.x>x0+size||box.max.z<z0||box.min.z>z0+size)return;
      }
      this.meshes[kind].push(o);
    });
  }
  /** Calls each(positions,index,matrix,from,to,i) for every copy that may touch the square. */
  copies(o,each){
    const g=o.geometry,p=g.attributes.position,ix=g.index,base=new T.Matrix4().makeTranslation(-this.root.position.x,-this.root.position.y,-this.root.position.z).multiply(o.matrixWorld);
    const total=ix?ix.count:p.count,from=g.drawRange.start,to=Math.min(total,from+g.drawRange.count),{x0,z0,size}=this;
    if(!o.isInstancedMesh)return each(p,ix,base,from,to,0,to-from>9000?trianglesIn(o,p,ix,base,from,to,x0,z0,size):null);
    if(!g.boundingSphere)g.computeBoundingSphere();
    const all=allPlacements.get(o),list=all?.matrices??o.instanceMatrix.array,count=all?.count??o.count,m=new T.Matrix4();
    const {c,r}=circles(o,list,count,base,g.boundingSphere),ids=count>400?inBins(c,r,count,o,x0,z0,size):null,n=ids?ids.length:count;
    for(let q=0;q<n;q++){
      const i=ids?ids[q]:q,x=c[2*i],z=c[2*i+1],s=r[i];
      if(!(s>0)||x+s<x0||x-s>x0+size||z+s<z0||z-s>z0+size)continue;
      each(p,ix,m.fromArray(list,16*i).premultiply(base),from,to,i,null);
    }
  }
  faces(o,put){
    const {x0,z0,cell,n}=this;
    this.copies(o,(p,ix,m,from,to,_,some)=>{
      const e=m.elements,turn=Math.sign(m.determinant()),P=(k,out)=>{const x=p.getX(k),y=p.getY(k),z=p.getZ(k);out[0]=(e[0]*x+e[4]*y+e[8]*z+e[12]-x0)/cell;out[1]=e[1]*x+e[5]*y+e[9]*z+e[13];out[2]=(e[2]*x+e[6]*y+e[10]*z+e[14]-z0)/cell};
      const a=[0,0,0],b=[0,0,0],c=[0,0,0];
      for(let q=0,k=some?some[0]:from;some?q<some.length:k+2<to;k=some?some[++q]:k+3){
        P(ix?ix.getX(k):k,a);P(ix?ix.getX(k+1):k+1,b);P(ix?ix.getX(k+2):k+2,c);
        const lx=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),hx=Math.min(n-1,Math.floor(Math.max(a[0],b[0],c[0])-.5));if(lx>hx)continue;
        const lz=Math.max(0,Math.ceil(Math.min(a[2],b[2],c[2])-.5)),hz=Math.min(n-1,Math.floor(Math.max(a[2],b[2],c[2])-.5));if(lz>hz)continue;
        const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],det=ux*vz-vx*uz;if(Math.abs(det)<1e-9)continue;
        for(let j=lz;j<=hz;j++)for(let i=lx;i<=hx;i++){
          const px=i+.5-a[0],pz=j+.5-a[2],u=(px*vz-vx*pz)/det,v=(ux*pz-px*uz)/det;
          if(u<-1e-6||v<-1e-6||u+v>1.000001)continue;
          put(j*n+i,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]),turn*det<0);
        }
      }
    });
  }
  /** Soil first, then the highest solid face up to `reach` above it. */
  ground(reach=.6,wall=14){
    this.reach=reach;
    for(const o of this.meshes.soil){const id=this.id(o);this.faces(o,(k,y)=>{if(y>this.soil[k]&&(this.soil[k]<-9e3||y<this.soil[k]+1.2)){this.soil[k]=y;this.earth[k]=id}})}
    for(const o of this.meshes.solid){
      const id=this.id(o),fixed=STREWN.test(o.name)?0:1;
      this.faces(o,(k,y,up)=>{
        // Under some temples and stoas the soil is cut out. What stands there is solid.
        const s=this.soil[k];if(s<-9e3)this.fixed[k]|=fixed;if(!(s>-9e3&&y>s-.004))return;
        if(y<s+reach){this.fixed[k]|=fixed;if(y>this.top[k]){this.top[k]=y;this.by[k]=id}}
        // Whoever leaves the ground through the upper side of something was inside it.
        if(y<this.low[k]){this.low[k]=y;this.within[k]=up&&fixed&&y<s+wall?id:0}
      });
    }
    return this;
  }
  id(o){
    const m=[o.material].flat()[0],q=x=>x.replace(/[\d.,]+/g,'#');let name=q(o.name);for(let p=o.parent,i=0;p&&i<2&&p!==this.root;p=p.parent)if(p.name){name=q(p.name)+'/'+name;i++}
    name+=' ['+q(m.name)+']';let k=this.names.indexOf(name);if(k<0)k=this.names.push(name)-1;return k;
  }
  at(x,z){const i=Math.floor((x-this.x0)/this.cell),j=Math.floor((z-this.z0)/this.cell);return i<0||j<0||i>=this.n||j>=this.n?-1:j*this.n+i}
  /** Plants whose stem goes through a solid face: one entry a copy, or a square decimetre of a merged mesh. */
  plants(){
    const out=[];
    for(const o of this.meshes.plant){
      const id=this.id(o);
      this.copies(o,(p,ix,m,from,to,i,some)=>{
        const e=m.elements,g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
        if(o.isInstancedMesh){
          // The foot of a copy is its own origin, or the middle of its lowest part.
          const y0=g.boundingBox.min.y,yb=y0>-.5&&y0<.3?Math.max(0,y0):y0,x=e[4]*yb+e[12],y=e[5]*yb+e[13],z=e[6]*yb+e[14],k=this.at(x,z);if(k<0)return;
          const high=e[5]*g.boundingBox.max.y+e[13];
          if(this.top[k]>-9e3&&y<this.top[k]+.08&&high>this.top[k]+.02)out.push([id,this.by[k],x,z,this.top[k]-this.soil[k]]);
          return;
        }
        const seen=new Set(),v=k=>{const x=p.getX(k),y=p.getY(k),z=p.getZ(k);return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]};
        for(let q=0,k=some?some[0]:from;some?q<some.length:k+2<to;k=some?some[++q]:k+3){
          const f=[0,1,2].map(q=>v(ix?ix.getX(k+q):k+q));let lo=null,up=false;
          for(const [x,y,z] of f){const c=this.at(x,z);if(c<0||this.top[c]<-9e3)continue;const d=y-this.top[c];if(d<.012&&d>-.5)lo=c;if(d>.02)up=true}
          if(lo!==null&&up&&!seen.has(lo)){seen.add(lo);out.push([id,this.by[lo],this.x0+(lo%this.n+.5)*this.cell,this.z0+(Math.floor(lo/this.n)+.5)*this.cell,this.top[lo]-this.soil[lo]])}
        }
      });
    }
    return out;
  }
}
// Loads, goods and people's gear come and go with their owners.
function carried(o){for(let q=o;q;q=q.parent){if(q.userData?.role?.moves)return true;if(/^(athens-)?(crowds?|living-traffic|citizens|folk|people)/i.test(q.name))return true}return false}

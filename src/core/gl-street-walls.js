// Only full plaster panels qualify. A property's collision footprint can
// include a courtyard, an open shop or the gap between the wings.
import {BackSide,DoubleSide,Frustum,Matrix4,Sphere,Vector3} from 'three';
import {roleOf} from './roles.js';
import {SWAY} from './steady-view.js';

function rectangles(g){
  const p=g.attributes.position;
  if(g.index||g.groups.length||g.drawRange.start||g.drawRange.count!==Infinity)return [];
  const quads=[];
  for(let i=0;i+5<p.count;i+=3){
    const a=new Vector3().fromBufferAttribute(p,i);
    const b=new Vector3().fromBufferAttribute(p,i+1);
    const c=new Vector3().fromBufferAttribute(p,i+2);
    // The house builder emits [a,b,c] [b,d,c]. The two edges at a
    // must be perpendicular and align with the local wall and up axes.
    const d=new Vector3().fromBufferAttribute(p,i+4);
    if(!b.equals(new Vector3().fromBufferAttribute(p,i+3))||
       !c.equals(new Vector3().fromBufferAttribute(p,i+5)))continue;
    const u=b.clone().sub(a),v=c.clone().sub(a);
    if(d.distanceToSquared(a.clone().add(u).add(v))>1e-10)continue;
    const h=u.y?u:v,w=u.y?v:u;
    if(h.x||h.z||w.y||(w.x&&w.z)||Math.abs(h.y)<1.8||w.lengthSq()<4)continue;
    const halfW=w.length()/2,n=new Vector3().crossVectors(u,v).normalize();
    quads.push({mid:a.lerp(d,.5),n,halfH:Math.abs(h.y)/2,halfW});
    i+=3;
  }
  return quads;
}

// Rendering may split the curtain into independent tiles. Read
// the final triangles, so neither a gate nor a tile cut can become a wall.
// Use only the common vertical interval of consecutive coplanar faces.
function curtainRectangles(g){
  const p=g.attributes.position,index=g.index,count=index?.count??p.count;
  const at=i=>index?index.getX(i):i;
  const point=i=>new Vector3().fromBufferAttribute(p,at(i));
  const next=new Map(),ends=new Map(),result=[];
  const key=a=>a.x+','+a.y+','+a.z;
  for(let i=0;i+5<count;i+=3){
    if(p.getY(at(i+2))-p.getY(at(i+1))<7)continue;
    const a=point(i),b=point(i+1),c=point(i+2),d=point(i+5);
    if(!a.equals(point(i+3))||!c.equals(point(i+4))||
       c.x!==b.x||c.z!==b.z||d.x!==a.x||d.z!==a.z||d.y-a.y<7)continue;
    // The horizontal normal follows the actual winding of [a,b,c].
    const n=new Vector3(a.z-b.z,0,b.x-a.x);
    if(n.lengthSq()<1)continue;
    const first=key(a),last=key(b);
    next.set(first,{a,b,n:n.normalize(),bottom:Math.max(a.y,b.y),top:Math.min(c.y,d.y),last});
    ends.set(last,next.get(first));
    i+=3;
  }
  for(const [first,start] of next){
    // The terminal cap may meet the opposite side. Stop at the
    // corner and retain the established winding of each return.
    if(ends.get(first)?.n.dot(start.n)>.99999)continue;
    let face=start;
    while(face){
      const {a,n}=face;
      let {b,bottom,top}=face;
      next.delete(key(a));
      while((face=next.get(face.last))){
        const v=face.b.clone().sub(a);
        const low=Math.max(bottom,face.bottom),high=Math.min(top,face.top);
        if(n.dot(face.n)<.99999||Math.abs(n.dot(v))>.0003||
           v.lengthSq()>14400||high-low<7.5)break;
        next.delete(key(face.a));
        b=face.b;bottom=low;top=high;
      }
      if(top<=bottom)continue;
      const halfW=Math.hypot(a.x-b.x,a.z-b.z)/2;
      const mid=new Vector3((a.x+b.x)/2,(top+bottom)/2,(a.z+b.z)/2);
      result.push({mid,n,halfW,halfH:(top-bottom)/2});
    }
  }
  return result;
}

const step=32;
const sector=(x,z)=>x+z*65536;
export function streetPanels(root){
  if(!root.traverse)return;
  const poses=new Map(),models=new WeakMap(),matrix=new Matrix4(),local=new Matrix4();
  root.updateWorldMatrix(true,false);
  const inverse=root.matrixWorld.clone().invert();
  const curtains=[],districts=[];
  root.traverse(mesh=>{
    if(mesh.isMesh&&!mesh.isInstancedMesh&&roleOf(mesh).occluder==='cityWall'&&
       !mesh.isSkinnedMesh&&!mesh.morphTargetInfluences){
      const g=mesh.geometry;
      const panels=curtainRectangles(g);
      if(panels.length){
        const {index,attributes:{position}}=g,version=position.version,iv=index?.version;
        const valid=()=>{
          let parent=mesh.parent;
          while(parent&&parent!==root)parent=parent.parent;
          return parent===root&&mesh.geometry===g&&g.attributes.position===position&&g.index===index&&
            index?.version===iv&&position.version===version&&!g.groups.length&&!mesh.material.wireframe&&
            !g.drawRange.start&&g.drawRange.count===Infinity&&mesh.matrixWorld.equals(root.matrixWorld);
        };
        curtains.push({mesh,panels,valid,x:0,y:0,z:0,c:1,s:0,sx:1,sy:1,sz:1});
      }
      return;
    }
    if(!mesh.isInstancedMesh||!mesh.userData.isNeighborhoodFull||
       roleOf(mesh).part!=='wall')return;
    const g=mesh.geometry;
    if(!models.has(g))models.set(g,rectangles(g));
    const panels=models.get(g);
    if(!panels.length)return;
    mesh.updateWorldMatrix(true,false);
    local.multiplyMatrices(inverse,mesh.matrixWorld);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      matrix.premultiply(local);
      const m=matrix.elements,x=m[12],y=m[13],z=m[14];
      const sx=Math.hypot(m[0],m[2]),sz=Math.hypot(m[8],m[10]);
      // Reject tilted, mirrored, sheared or degenerate houses.
      if(m[1]||m[4]||m[6]||m[9]||m[5]<=0||!(sx*sz>0))continue;
      const c=m[0]/sx,s=m[8]/sz;
      if(Math.abs(c-m[10]/sz)>1e-6||Math.abs(s+m[2]/sx)>1e-6)continue;
      const key=sector(Math.floor(x/step),Math.floor(z/step));
      if(!poses.has(key))poses.set(key,[]);
      poses.get(key).push({x,y,z,c,s,sx,sy:m[5],sz,mesh,panels});
    }
  });
  if(!poses.size&&!curtains.length)return;
  const bound=new Sphere(),clip=new Matrix4(),view=new Frustum(),eye=new Vector3();
  const candidates=[],pool=[],order=[];
  let revision=0;
  function begin(camera){
    candidates.length=0;
    eye.setFromMatrixPosition(camera.matrixWorld);
    const x=eye.x-root.position.x,z=eye.z-root.position.z;
    const gx=Math.floor(x/step),gz=Math.floor(z/step);
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    view.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
    districts.length=0;
    if(curtains.length&&root.matrixWorld.equals(local.makeTranslation(root.position)))
      districts.push(curtains);
    for(let j=gz-1;j<=gz+1;j++)for(let i=gx-1;i<=gx+1;i++){
      const district=poses.get(sector(i,j));
      if(district)districts.push(district);
    }
    for(const district of districts){
      houses: for(const house of district){
        const {mesh,panels,c,s,sx,sy,sz}=house;
        if(!camera.layers.test(mesh.layers))continue;
        if(house.valid){
          if(!house.valid())continue;
        }else if((house.x-x)**2+(house.z-z)**2>step*step)continue;
        for(let o=mesh;o;o=o.parent)if(!o.visible)continue houses;
        const m=mesh.material;
        if(!m.visible||m.transparent||!m.depthWrite||m.alphaTest||m.alphaHash||m.clippingPlanes?.length)continue;
        for(const panel of panels){
          const {mid,n}=panel;
          const dx=house.x-x+c*sx*mid.x+s*sz*mid.z;
          const dz=house.z-z-s*sx*mid.x+c*sz*mid.z;
          const y=house.y+root.position.y-eye.y+sy*mid.y;
          let nx=c*n.x+s*n.z,nz=c*n.z-s*n.x;
          const facing=dx*nx+dz*nz,len=Math.abs(facing);
          if(house.valid){
            if(len<2||dx*dx+dz*dz>(280+panel.halfW)**2)continue;
          }else if(len<.55||len>28)continue;
          if((m.side!==DoubleSide&&(m.side===BackSide?facing<0:facing>0)))continue;
          if(facing<0){nx=-nx;nz=-nz}
          // Holds for an eye that has gone up to twice SWAY from here, and a little up or down.
          const halfW=panel.halfW*(n.x?sz:sx)-.09-2*SWAY, halfH=panel.halfH*sy-.09-.2;
          if(halfW<=0||halfH<=0)continue;
          bound.center.set(dx+eye.x,y+eye.y,dz+eye.z);
          bound.radius=Math.hypot(halfW,halfH)+.15;
          if(!view.intersectsSphere(bound))continue;
          const index=candidates.length;
          const t=pool[index]??={};
          const h=dx*nz-dz*nx;
          t.nx=nx;t.nz=nz;t.len=len;t.panel=panel;t.house=house;
          t.lo=(h-halfW)/len;t.hi=(h+halfW)/len;
          t.bottom=(y-halfH)/len;t.top=(y+halfH)/len;
          t.l=Math.hypot(t.lo,1);t.r=Math.hypot(t.hi,1);
          t.b=Math.hypot(t.bottom,1);t.t=Math.hypot(t.top,1);
          t.weight=halfW*halfH*len/(dx*dx+dz*dz+y*y)**1.5;
          candidates.push(t);
        }
      }
    }
    candidates.sort((a,b)=>b.weight-a.weight);
    if(candidates.length>8)candidates.length=8;
    if(order.length!==2*candidates.length)revision++;
    order.length=2*candidates.length;
    for(let i=0;i<candidates.length;i++){
      const t=candidates[i];
      if(order[2*i]!==t.house||order[2*i+1]!==t.panel)revision++;
      order[2*i]=t.house;order[2*i+1]=t.panel;
    }
    return candidates.length>0;
  }
  // Signed distances to all five planes. A grazing sphere, even one
  // touching just the upper corner of a wall, remains in the draw.
  function occluded(local,world){
    bound.copy(local).applyMatrix4(world);
    const p=bound.center,r=bound.radius+.06;
    const x=p.x-eye.x,y=p.y-eye.y,z=p.z-eye.z;
    for(const t of candidates){
      const d=x*t.nx+z*t.nz;
      if(d<=t.len+r||y<t.bottom*d+r*t.b||y>t.top*d-r*t.t)continue;
      const h=x*t.nz-z*t.nx;
      if(h>t.lo*d+r*t.l&&h<t.hi*d-r*t.r)return true;
    }
    return false;
  }
  return {begin,occluded,get revision(){return revision}};
}

// House woodwork as it is drawn from across the town. Rafter tails, balusters
// and door furniture are narrower than a pixel there. Doors, shutters, beams
// and floors stay exactly as they are.
import {BufferAttribute,BufferGeometry,InstancedMesh} from 'three/webgpu';

// The switch comes at 118 m or more. A pixel covers about 9 cm there with a
// 60 degree view 1440 wide.
const narrow=.14;

export function farWoodwork(geometry,limit=narrow){
  const {position}=geometry.attributes,index=geometry.index;
  const n=index?.count??position.count,at=index?i=>index.getX(i):i=>i;
  const parent=Uint32Array.from({length:position.count},(_,i)=>i);
  const find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i};
  // Pieces are merged without shared corners, so weld by place first.
  const corners=new Map();
  for(let i=0;i<position.count;i++){
    const key=[position.getX(i),position.getY(i),position.getZ(i)].map(v=>Math.round(v*2e3)).join();
    if(corners.has(key))parent[find(i)]=find(corners.get(key));else corners.set(key,i);
  }
  for(let i=0;i<n;i+=3){const a=find(at(i));for(const j of [1,2])parent[find(at(i+j))]=a}
  // The narrow way across a piece: its area over its length, whatever way it
  // is turned. A beam 10 cm square comes out near .1.
  const pieces=new Map();
  for(let i=0;i<position.count;i++){
    const id=find(i);let p=pieces.get(id);
    if(!p)pieces.set(id,p={lo:[1e9,1e9,1e9],hi:[-1e9,-1e9,-1e9],area:0});
    for(let k=0;k<3;k++){const v=position.array[i*3+k];p.lo[k]=Math.min(p.lo[k],v);p.hi[k]=Math.max(p.hi[k],v)}
  }
  const p=(i,k)=>position.array[at(i)*3+k];
  for(let i=0;i<n;i+=3){
    const u=[0,1,2].map(k=>p(i+1,k)-p(i,k)),v=[0,1,2].map(k=>p(i+2,k)-p(i,k));
    pieces.get(find(at(i))).area+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;
  }
  const wide=new Set();
  for(const [id,{lo,hi,area}] of pieces){
    const length=Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]);
    // A closed bar shows a quarter of its surface from the side.
    if(area/4/Math.max(length,1e-6)>limit)wide.add(id);
  }
  const keep=[];
  for(let i=0;i<n;i+=3)if(wide.has(find(at(i))))keep.push(at(i),at(i+1),at(i+2));
  if(keep.length>n*.75||!keep.length)return null;
  // Own compact buffers: the renderer reads whole attributes.
  const used=[...new Set(keep)].sort((a,b)=>a-b),place=new Map(used.map((v,i)=>[v,i])),far=new BufferGeometry();
  for(const [name,a] of Object.entries(geometry.attributes)){
    const out=new a.array.constructor(used.length*a.itemSize);
    used.forEach((v,i)=>{for(let k=0;k<a.itemSize;k++)out[i*a.itemSize+k]=a.array[v*a.itemSize+k]});
    far.setAttribute(name,new BufferAttribute(out,a.itemSize,a.normalized));
  }
  far.setIndex(keep.map(v=>place.get(v)));
  far.computeBoundingBox();far.computeBoundingSphere();
  return far;
}

// The same houses with the far geometry. Each house switches at its own
// distance, the same one for both, so it is drawn once and never by neither.
export function distantTwin(mesh,geometry){
  const far=new InstancedMesh(geometry,mesh.material,mesh.count);
  far.instanceMatrix.array.set(mesh.instanceMatrix.array);
  if(mesh.instanceColor)far.instanceColor=mesh.instanceColor.clone();
  far.name=mesh.name+'-far';far.castShadow=false;far.receiveShadow=mesh.receiveShadow;
  // One sphere for both: the streamer must take them in and out together.
  far.boundingBox=mesh.boundingBox?.clone()??null;far.boundingSphere=mesh.boundingSphere.clone();
  far.matrixAutoUpdate=mesh.matrixAutoUpdate;
  far.userData={...mesh.userData,treeTier:'far'};mesh.userData.treeTier='near';
  return far;
}

// Does a mesh stand, wholly or partly, in one of the rooms that have a daylight of their own (cella-light.js)?
// Only then does its material carry the program for it. The rooms take up a few hundred square metres of the city,
// and the graphics card pays for that program on every pixel of a surface that carries it, lit by it or not.
import {Box3,Matrix4,Sphere,StaticDrawUsage,Vector3} from 'three';
import {roomBoxes} from './cella-light.js';
import {roleOf} from './roles.js';
import {allPlacements} from '../world/tree-batches.js';

const m=new Matrix4(),at=new Matrix4(),p=new Vector3(),box=new Box3(),ball=new Sphere(),edge=.05;
// A room as the turn into its own metres and its box there.
const rooms=(ground,origin)=>roomBoxes(ground).filter(r=>r.lo.every(Number.isFinite)&&Math.abs(r.x)<1e5).map(({x,z,c,s,lo,hi})=>({
  into:new Matrix4().set(c,0,-s,-c*x+s*z, 0,1,0,0, s,0,c,-s*x-c*z, 0,0,0,1).multiply(new Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z)),
  box:new Box3(new Vector3(...lo),new Vector3(...hi)).expandByScalar(edge)}));

// Whether the box round any triangle of g meets the room. m brings its vertices into the room's metres.
function meets(g,m,room){
  const v=g.attributes.position,ix=g.index,n=ix?ix.count:v.count;
  for(let i=0;i+2<n;i+=3){
    box.makeEmpty();
    for(let k=0;k<3;k++)box.expandByPoint(p.fromBufferAttribute(v,ix?ix.getX(i+k):i+k).applyMatrix4(m));
    if(box.intersectsBox(room))return true;
  }
  return false;
}
const round=g=>{if(!g.boundingBox)g.computeBoundingBox();return g.boundingBox};

export function createRoomReach(ground,origin){
  let list,known=0;
  return function reaches(mesh){
    // Whatever walks can walk in.
    if(mesh.isSkinnedMesh||mesh.isBatchedMesh||mesh.morphTargetInfluences||roleOf(mesh).moves)return true;
    const g=mesh.geometry;
    if(!g?.attributes?.position||g.isInstancedBufferGeometry)return true;
    // Rooms are named while the city is built, so ask again when there are more.
    const now=roomBoxes(ground).length;
    if(!list||now!==known){known=now;list=rooms(ground,origin)}
    mesh.updateWorldMatrix(true,false);
    const own=round(g);
    if(mesh.isInstancedMesh){
      // A thinned batch shows some of its copies at a time; its full list says where they stand.
      const full=allPlacements.get(mesh),count=full?.count??mesh.count;
      // Copies laid out anew as the visitor walks can turn up anywhere.
      if(!full&&(mesh.instanceMatrix.usage!==StaticDrawUsage||!count))return true;
      ball.copy(own.getBoundingSphere(ball));const {x,y,z}=ball.center,r=ball.radius;
      for(const room of list){
        m.multiplyMatrices(room.into,mesh.matrixWorld);
        for(let i=0;i<count;i++){
          full?at.fromArray(full.matrices,16*i):mesh.getMatrixAt(i,at);at.premultiply(m);
          const reach=r*at.getMaxScaleOnAxis();
          if(room.box.distanceToPoint(p.set(x,y,z).applyMatrix4(at))<=reach&&room.box.intersectsBox(box.copy(own).applyMatrix4(at)))return true;
        }
      }
      return false;
    }
    for(const room of list){
      m.multiplyMatrices(room.into,mesh.matrixWorld);
      if(room.box.intersectsBox(box.copy(own).applyMatrix4(m))&&meets(g,m,room.box))return true;
    }
    return false;
  };
}

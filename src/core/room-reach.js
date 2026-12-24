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
        // Nearly every copy stands far from every room. A sphere that is certainly too large tells it from a dozen products.
        const list=full?.matrices??mesh.instanceMatrix.array,e=m.elements,wide=1.01*r*Math.hypot(e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10])+.01,{min,max}=room.box;
        for(let i=0;i<count;i++){
          const k=16*i,a=list[k],b=list[k+1],c=list[k+2],d=list[k+4],f=list[k+5],g=list[k+6],h=list[k+8],j=list[k+9],l=list[k+10];
          const X=a*x+d*y+h*z+list[k+12],Y=b*x+f*y+j*z+list[k+13],Z=c*x+g*y+l*z+list[k+14];
          const u=e[0]*X+e[4]*Y+e[8]*Z+e[12],v=e[1]*X+e[5]*Y+e[9]*Z+e[13],w=e[2]*X+e[6]*Y+e[10]*Z+e[14];
          const U=Math.max(min.x-u,0,u-max.x),V=Math.max(min.y-v,0,v-max.y),W=Math.max(min.z-w,0,w-max.z);
          if(U*U+V*V+W*W>wide*wide*(a*a+b*b+c*c+d*d+f*f+g*g+h*h+j*j+l*l))continue;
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

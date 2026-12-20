// Conservative eye-only visibility outside the Parthenon. Work in the
// temple frame so that the planes follow both the yaw and floating origin.
import {Box3,Frustum,Matrix4,Vector3} from 'three';
import {parthenon,partitionZ,plan} from '../arch/parthenon.js';
import {shaftSource} from '../arch/temple-distance.js';

// A convex block hides the intersection of its front half-spaces (past
// the face nearest the eye) and the planes from the eye through its
// silhouette edges. For each such edge exactly one adjacent face faces
// the eye. Allocate the planes once, including the three-face corner case.
function shadowOf(box,eye){
  const {min,max}=box,planes=Array.from({length:9},()=>({}));
  const n=new Vector3();
  let count=0;
  function add(offset){
    const plane=planes[count++];
    plane.x=n.x;plane.y=n.y;plane.z=n.z;plane.offset=offset;
    plane.ax=Math.abs(n.x);plane.ay=Math.abs(n.y);plane.az=Math.abs(n.z);
  }
  function face(a,b,c){
    const sign=eye[a]<min[a]?1:eye[a]>max[a]?-1:0;
    if(!sign)return;
    const length=sign*((sign>0?min[a]:max[a])-eye[a]);
    n.set(0,0,0)[a]=sign;
    add(length);
    edge(a,b,length,sign);
    edge(a,c,length,sign);
  }
  function edge(a,b,length,sign){
    if(eye[b]>=min[b]){
      n.set(0,0,0)[a]=sign*(eye[b]-min[b]);
      n[b]=length;
      add(0);
    }
    if(eye[b]<=max[b]){
      n.set(0,0,0)[a]=sign*(max[b]-eye[b]);
      n[b]=-length;
      add(0);
    }
  }
  function begin(clearance){
    count=0;
    if(box.distanceToPoint(eye)<=clearance)return;
    face('x','y','z');
    face('y','x','z');
    face('z','x','y');
  }
  function covers(x,y,z,rx,ry,rz){
    for(let i=0;i<count;i++){
      const p=planes[i];
      if(p.x*x+p.y*y+p.z*z<=p.offset+p.ax*rx+p.ay*ry+p.az*rz)return false;
    }
    return count>0;
  }
  return {begin,covers};
}

// The peristyle shafts lean inwards and each square abacus has its own
// rotation. Enclose every transformed corner relative to the exact sphere
// centre used by the static placement selector, including the inclination.
function shaftExtent(mesh){
  const g=mesh.geometry,m=new Matrix4(),box=new Box3(),p=new Vector3();
  if(!g.boundingBox)g.computeBoundingBox();
  if(!g.boundingSphere)g.computeBoundingSphere();
  const extent=new Vector3();
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    box.copy(g.boundingBox).applyMatrix4(m);
    p.copy(g.boundingSphere.center).applyMatrix4(m);
    extent.max(box.max.sub(p)).max(p.sub(box.min));
  }
  return extent.addScalar(.10);
}

export function cellaMask(temple,eye,otherWalls){
  const shell=temple.getObjectByName('Parthenon:interior');
  if(!shell?.isMesh||shell.parent!==temple||!shell.geometry.attributes.position?.count)return;
  const geometry=shell.geometry,position=geometry.attributes.position,version=position.version;
  const {cw,t,z0,z1,floorY,W,L}=plan;
  const inner=cw/2-t-.08;
  // No ray entering the windowless nave can emerge through the same
  // planar doorway. The solid partition blocks the opposite doorway.
  // Only apply this argument to targets wholly outside the building.
  const core=new Box3(new Vector3(-inner,floorY+.08,z0+t+.08),new Vector3(inner,10.09,z1-t-.08));
  const nave=shadowOf(core,eye);
  const base=-parthenon.steps*parthenon.stepH;
  const width=W/2+parthenon.steps*parthenon.tread;
  const length=L/2+parthenon.steps*parthenon.tread;
  // Stay within the continuous foundation and the top step's core. Do
  // not bridge the fine gaps between individual stone courses.
  const footing=shadowOf(new Box3(new Vector3(-width,base-parthenon.foundation+.10,-length),
    new Vector3(width,base-.10,length)),eye);
  const slab=shadowOf(new Box3(new Vector3(-W/2+.3,-parthenon.stepH+.03,-L/2+.3),
    new Vector3(W/2-.3,-.05,L/2-.3)),eye);
  const view=new Frustum(),clip=new Matrix4(),box=new Box3(),slice=new Vector3(),columns=new WeakMap();
  const corner=new Vector3();
  let active=false,entry=0;
  function portal(clearance){
    const side=eye.z>0?1:-1,z=side*eye.z;
    const door=side>0?core.max.z:-core.min.z;
    const porch=side*(side>0?plan.zPorchF:plan.zPorchB)+plan.D*.6-.06;
    core.min.y=floorY+.08;
    if(Math.abs(eye.x)>inner-clearance||eye.y<=floorY+clearance||eye.y>=core.max.y-clearance||
       z<door-clearance)return 0;
    // A descending ray which misses the chamber may already have struck
    // the porch. At the door plane, the intervals covered by the porch
    // slab and the upper step must overlap before we join their shadows.
    // Both extend across the entire width of this axial view.
    const length=z-door;
    if(length>clearance&&z-length*(eye.y-(floorY-.012))/(eye.y+.10)<porch){
      const edge=L/2-.35;
      core.min.y=z>edge?eye.y-(eye.y+.10)*length/(z-edge):base-parthenon.foundation;
    }
    if(z>porch-clearance)return 0;
    // In the jamb the eye is not yet indoors. Prove that the complete
    // widened lens leads into the room or down into the continuous bed
    // underfoot. Project past the near plane, even for a tilted camera.
    const depth=Math.max(length,clearance+.08);
    clip.invert();
    for(let x=-1;x<=1;x+=2)for(let y=-1;y<=1;y+=2){
      corner.set(x,y,.5).applyMatrix4(clip).sub(eye);
      if(side*corner.z>=0)return 0;
      const k=-side*depth/corner.z;
      if(!(Math.abs(eye.x+k*corner.x)<inner&&eye.y+k*corner.y<core.max.y))return 0;
    }
    return side;
  }
  function begin(camera,clearance){
    active=shell.visible&&shell.parent===temple&&shell.matrixWorld.equals(temple.matrixWorld)&&
      shell.geometry===geometry&&geometry.attributes.position===position&&position.version===version&&
      shell.material.visible&&!shell.material.transparent&&camera.layers.test(shell.layers)&&
      Math.abs(eye.x)<120&&Math.abs(eye.z)<150&&Math.abs(eye.y)<60;
    if(!active)return false;
    // Static instance selection is cached across subpixel lens jitter.
    // Enlarge the side planes as well as padding every physical bound.
    clip.copy(camera.projectionMatrix);
    // Scale the entire projected X and Y coordinates, including any
    // lens shift, around the centre of the actual render target.
    for(let i=0;i<16;i+=4){
      clip.elements[i]*=.98;
      clip.elements[i+1]*=.98;
    }
    clip.multiply(camera.matrixWorldInverse).multiply(temple.matrixWorld);
    view.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
    entry=portal(clearance);
    // Even the near-plane corners must start outside the actual walls,
    // including in the tall space above the eastern column tiers.
    const exterior=Math.abs(eye.x)>cw/2+clearance||eye.z<z0-clearance||eye.z>z1+clearance;
    nave.begin(exterior?clearance:Infinity);
    footing.begin(clearance);
    slab.begin(clearance);
    return true;
  }
  function covered(p,rx,ry=rx,rz=rx){
    const x=p.x-eye.x,y=p.y-eye.y,z=p.z-eye.z;
    return ((Math.abs(p.x)>cw/2+rx||p.z+rz<z0||p.z-rz>z1||p.y+ry<0||p.y-ry>14)&&
      nave.covers(x,y,z,rx,ry,rz))||footing.covers(x,y,z,rx,ry,rz)||slab.covers(x,y,z,rx,ry,rz);
  }
  for(const name of ['columns','porchColumns']){
    const mesh=temple.getObjectByName('Parthenon:'+name);
    if(!mesh?.isInstancedMesh||mesh.parent!==temple||mesh.count!==mesh.instanceMatrix.count)continue;
    const extent=shaftExtent(mesh),source=shaftSource(mesh.geometry);
    columns.set(mesh,{occluded(local,world){
      if(!active||!temple.matrixWorld.equals(world)||shaftSource(mesh.geometry)!==source)
        return otherWalls(local,world);
      const p=local.center;
      // At the threshold the full view is confined between the eye,
      // the side walls and the partition. Keep any shaft crossing it.
      if(entry&&(Math.abs(p.x)-extent.x>inner||entry*(p.z-eye.z)>extent.z||
         entry*(p.z-partitionZ)<-extent.z))return true;
      box.min.copy(p).sub(extent);
      box.max.copy(p).add(extent);
      if(!view.intersectsBox(box)||covered(p,extent.x,extent.y,extent.z)||otherWalls(local,world))return true;
      // From the lower western steps the podium can hide the foot of a
      // shaft while the cella covers its head. Test every intervening
      // slab, keeping the whole column if even one slab could show.
      if(eye.y>base)return false;
      const h=extent.y/8;
      slice.copy(p);
      for(let i=-7;i<=7;i+=2){
        slice.y=p.y+h*i;
        if(!covered(slice,extent.x,h,extent.z))return false;
      }
      return true;
    }});
  }
  return {begin,covered,columns,view,get entry(){return entry}};
}

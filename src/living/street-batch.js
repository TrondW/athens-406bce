// Keep simulation order independent of draw order. Removing a hidden
// walker from one draw must not swap their costume, gesture or identity
// when they walk back into view, even if simulation is throttled.
import {Sphere} from 'three/webgpu';

// Test the actor's full envelope, its projection onto nearby water, and
// its shadow on the road. Pad along the sun direction only. A circular
// guard band needlessly upgrades people standing behind the camera.
export function showsStreetActor(view,x,y,z,sun){
  const reach=sun.y>.08?2.6/sun.y:0;
  for(const plane of view.planes){
    const n=plane.normal;
    const center=n.x*x+n.y*(y+1.06)+n.z*z+plane.constant;
    const extent=1.02*Math.sqrt(n.x*n.x+n.z*n.z)+1.32*Math.abs(n.y);
    const shadow=-reach*n.dot(sun);
    const reflected=-3.6*n.y;
    if(center+extent+Math.max(0,shadow,reflected)<0)return false;
  }
  return true;
}

export class StreetBatch {
  constructor(mesh,motion,colors){
    this.mesh=mesh;
    this.motion=motion;
    this.poses=new Float32Array(mesh.instanceMatrix.array.length);
    this.strides=motion.array.slice();
    this.palette=colors.map(attribute=>({attribute,source:attribute.array.slice()}));
    this.order=new Int32Array(mesh.instanceMatrix.count).fill(-1);
    this.bounds=new Sphere();
    this.active=new Sphere();
    // The streamer needs the entire path even when a district turns its
    // back to the camera. The renderer only needs today's occupants.
    if(mesh.boundingSphere)mesh.userData.streamingSphere??=mesh.boundingSphere.clone();
    this.changed=true;
    mesh.userData.streetActors=true;
  }

  draw(frustum,shadowReach=0,sun=null){
    const {mesh,motion,poses,strides,order,bounds,active}=this;
    active.makeEmpty();
    const transforms=mesh.instanceMatrix.array;
    let count=0, paletteChanged=false;
    for(let i=0;i<order.length;i++){
      const start=i*16;
      // Zero scale marks either a near-clip exclusion or an actor
      // already submitted at full detail by a different pool.
      if(!poses[start+5])continue;
      const x=poses[start+12],y=poses[start+13],z=poses[start+14];
      bounds.center.set(x,y+.96,z);
      if(frustum){
        if(sun){
          if(!showsStreetActor(frustum,x,y,z,sun))continue;
        }else{
          bounds.radius=1.72+shadowReach;
          if(!frustum.intersectsSphere(bounds))continue;
        }
      }
      bounds.radius=1.72;
      active.union(bounds);
      const moved=order[count]!==i;
      if(moved){
        for(const {attribute,source} of this.palette)
          for(let k=0;k<3;k++)attribute.array[count*3+k]=source[i*3+k];
        order[count]=i;
        paletteChanged=true;
      }
      if(moved||this.changed){
        for(let k=0;k<16;k++)transforms[16*count+k]=poses[start+k];
        for(let k=0;k<4;k++)motion.array[4*count+k]=strides[4*i+k];
      }
      count++;
    }
    mesh.count=count;
    if(mesh.userData.streamingSphere)mesh.boundingSphere=active;
    const parts=mesh.userData._pbrSiblings;
    if(parts)for(const other of parts){
      other.count=count;
      other.userData.streetActors=true;
      if(mesh.userData.streamingSphere){
        other.userData.streamingSphere=mesh.userData.streamingSphere;
        other.boundingSphere=active;
      }
    }
    if(paletteChanged)for(const {attribute} of this.palette)attribute.needsUpdate=true;
    // Slots after 'count' may have stale transforms. Force a fresh copy
    // when those slots are reused, even if an actor retained its index.
    order.fill(-1,count);
    if(count&&(paletteChanged||this.changed)){
      mesh.instanceMatrix.needsUpdate=true;
      motion.needsUpdate=true;
    }
    this.changed=false;
  }
}

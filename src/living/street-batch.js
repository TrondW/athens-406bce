// Keep simulation order independent of draw order. Removing a hidden
// walker from one draw must not swap their costume, gesture or identity
// when they walk back into view, even if simulation is throttled.
import {Sphere} from 'three/webgpu';

export class StreetBatch {
  constructor(mesh,motion,colors){
    this.mesh=mesh;
    this.motion=motion;
    this.poses=new Float32Array(mesh.instanceMatrix.array.length);
    this.strides=motion.array.slice();
    this.palette=colors.map(attribute=>({attribute,source:attribute.array.slice()}));
    this.order=new Int32Array(mesh.instanceMatrix.count).fill(-1);
    this.bounds=new Sphere();
    this.changed=true;
    mesh.userData.streetActors=true;
  }

  draw(frustum,shadowReach=0){
    const {mesh,motion,poses,strides,order,bounds}=this;
    const transforms=mesh.instanceMatrix.array;
    let count=0, paletteChanged=false;
    for(let i=0;i<order.length;i++){
      const start=i*16;
      // Zero scale marks either a near-clip exclusion or an actor
      // already submitted at full detail by a different pool.
      if(!poses[start+5])continue;
      if(frustum){
        bounds.center.set(poses[start+12],poses[start+13]+.96,poses[start+14]);
        bounds.radius=1.72+shadowReach;
        if(!frustum.intersectsSphere(bounds))continue;
      }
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
    const parts=mesh.userData._pbrSiblings;
    if(parts)for(const other of parts){
      other.count=count;
      other.userData.streetActors=true;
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

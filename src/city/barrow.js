import {Matrix4,Quaternion,Raycaster,Vector3} from 'three/webgpu';

// The Dromos apron and the Melite streets cross older roads and grass.
// Their actual grades vary across an axle, even on the same triangle.
export function parkingSurface(roads,soil){
  const faces=['road-panathenaic_way','road-demosion_sema','road-sacred_way',
    'road-west_melite_street','road-street_of_marble_workers',
    'athens-road-moss-verges','athens-road-junction-aprons',
    'agora-perimeter-paving','athens-stone-road-curbs']
    .map(name=>roads?.getObjectByName(name)).filter(Boolean);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1);
  return (x,z)=>{
    const y=soil(x,z);
    ray.ray.origin.set(x,y+1,z);
    return ray.intersectObjects(faces,true)[0]?.point.y??y;
  };
}

// Lowest vertex on the 18-segment iron tyre, relative to the axle-frame
// origin. The wooden leg ends are level with that origin.
const sole=.37-(.375+.015)*Math.cos(Math.PI/18);
export const barrowContacts=[[-.56,sole,0],[.56,sole,0],[-.35,0,.56],[.35,0,.56]];
const up=new Vector3(0,1,0);
export function barrowPose({x,z,ry},ground){
  const p=new Vector3(x,ground(x,z),z);
  const yaw=new Quaternion().setFromAxisAngle(up,ry);
  const q=yaw.clone();
  const matrix=new Matrix4();
  const unit=new Vector3(1,1,1);
  // Reproject the four contacts after each tilt. Prioritize axle contact
  // and seat the front legs just into the road, even at a triangle edge.
  for(let i=0;i<5;i++){
    const [a,b,c,d]=barrowContacts.map(point=>{
      const v=new Vector3(...point).applyQuaternion(q);
      return ground(x+v.x,z+v.z)-v.y;
    });
    p.y=(a+b)/2-.003;
    const normal=new Vector3((a-b)/1.12,1,((a+b)-(c+d))/1.12);
    q.multiply(new Quaternion().setFromUnitVectors(up,normal.normalize())).normalize();
  }
  return matrix.compose(p,q,unit);
}

export function barrowCargo(pose,x,z,yaw,sc){
  const position=new Vector3(x,.53,z).applyMatrix4(pose);
  const quaternion=new Quaternion().setFromRotationMatrix(pose)
    .multiply(new Quaternion().setFromAxisAngle(up,yaw));
  return {...position,quaternion,sc};
}

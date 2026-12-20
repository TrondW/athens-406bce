// The draft ox is a standing scan. Fit four independent hoof controls
// once, on the shared geometry. Shadow, reflection and main passes all
// consume the same relative morphs, with separate weights per wagon.
import {Box3,Float32BufferAttribute,MathUtils,Quaternion,Sphere,Vector3} from 'three/webgpu';

const {smoothstep,clamp}=MathUtils;
const stride=.94,stance=.59;
const phases=[0,.5,.75,.25];

export function fitOxLegs(geometry){
  const {position:p,normal:n}=geometry.attributes;
  const soles=phases.map(()=>new Box3());
  const mid=new Box3(),point=new Vector3();
  for(let i=0;i<p.count;i++)if(p.getY(i)<.025)mid.expandByPoint(point.fromBufferAttribute(p,i));
  if(mid.isEmpty())return;
  const split=mid.getCenter(point).z;
  const leg=(x,z)=>Number(x>0)+2*Number(z>split);
  for(let i=0;i<p.count;i++){
    if(p.getY(i)<.025)soles[leg(p.getX(i),p.getZ(i))].expandByPoint(point.fromBufferAttribute(p,i));
  }
  if(soles.some(s=>s.isEmpty()))return;
  function shapes(){
    return Array.from({length:12},(_,j)=>{
      const a=new Float32BufferAttribute(new Float32Array(3*p.count),3);
      a.name='hoof-'+Math.floor(j/3)+'-'+'xyz'[j%3];
      return a;
    });
  }
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const pos=geometry.morphAttributes.position=shapes();
  const norm=geometry.morphAttributes.normal=shapes();
  geometry.morphTargetsRelative=true;
  // The tail and the loose skin under the brisket fall between the
  // legs. Keep them, the abdomen, and the upper shoulder in bind pose.
  function weight(x,y,z){
    const collar=smoothstep(y,.245,.45);
    const lateral=smoothstep(Math.abs(x),.028,.108+.08*collar);
    const fore=smoothstep(Math.abs(z-split),.034,.29+.125*collar);
    // A nearly linear shin, easing into the shoulder or haunch.
    const t=clamp((y-.075)/.545,0,1);
    return (1-t)**2*(1+t)*lateral*fore;
  }
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=weight(x,y,z);
    if(!w)continue;
    const base=3*leg(x,z);
    // Cofactor of a displacement along each axis. This bends the scan
    // normals with the limb without changing the original seam normals.
    const d=.001;
    const dx=(weight(x+d,y,z)-weight(x-d,y,z))/(2*d);
    const dy=(weight(x,y+d,z)-weight(x,y-d,z))/(2*d);
    const dz=(weight(x,y,z+d)-weight(x,y,z-d))/(2*d);
    const a=n.getX(i),b=n.getY(i),c=n.getZ(i);
    // Fore knees come forward in swing while the hocks flex back.
    const fold=h=>smoothstep(h,.16,.295)*(1-smoothstep(h,.295,.50))*(z>split ? .83 : -.61);
    const bend=fold(y),slope=w*(fold(y+d)-fold(y-d))/(2*d);
    pos[base].setX(i,w);
    pos[base+1].setXYZ(i,0,w,w*bend);
    pos[base+2].setZ(i,w);
    norm[base].setXYZ(i,0,dx*b-dy*a,dx*c-dz*a);
    norm[base+1].setXYZ(i,dy*a-dx*b+bend*(dz*a-dx*c),bend*(dz*b-dy*c)-slope*c,dy*c-dz*b);
    norm[base+2].setXYZ(i,dz*a-dx*c,dz*b-dy*c,0);
  }
  // Morph coefficients are signed distances. Include outward and rearward
  // extension in the bounds even at the edge of the view frustum.
  geometry.boundingBox.expandByScalar(.36);
  geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new Sphere());
  return soles.map(box=>{
    const centre=box.getCenter(new Vector3());
    centre.y=box.min.y;
    return centre;
  });
}

// All points use the city's metre coordinates before the floating-origin
// shift. The stride clock follows the yoke including at the turning circle.
export function oxStride(mesh,soles,ground,phase,scale){
  const prev=new Vector3(),centre=new Vector3(),direction=new Vector3(0,0,1);
  const local=new Vector3(),rest=new Vector3(),target=new Vector3(),inv=new Quaternion();
  const planted=phases.map(()=>new Vector3());
  let ready=false;
  return function update(root,speed){
    const weights=mesh.morphTargetInfluences;
    centre.set(0,0,2.72).applyQuaternion(root.quaternion).add(root.position);
    const distance=ready?centre.distanceTo(prev):0;
    if(distance>1e-5){
      direction.lerp(local.subVectors(centre,prev).normalize(),1-Math.exp(-distance*11)).normalize();
    }else if(!ready)direction.set(0,0,1).applyQuaternion(root.quaternion);
    prev.copy(centre);
    inv.copy(root.quaternion).invert();
    local.copy(direction).applyQuaternion(inv);
    // Take shorter side steps as the shafts pivot around a stopped axle.
    const span=stride/(1+1.45*local.x**2);
    const advance=distance/span;
    phase=(phase+advance)%1;
    const moving=smoothstep(speed,.005,.58);
    for(let i=0;i<4;i++){
      const t=(phase+phases[i])%1;
      // Hold a planted hoof fixed in the street as the shafts turn.
      // During swing ease it towards the following contact point.
      const swing=Math.max(0,(t-stance)/(1-stance));
      const lift=.094*Math.sin(Math.PI*swing)**2*moving;
      rest.copy(soles[i]).multiplyScalar(scale);
      rest.z+=2.72;
      target.copy(rest).applyQuaternion(root.quaternion).add(root.position);
      if(!ready||t<advance){
        const anchor=planted[i].copy(target).addScaledVector(direction,(stance*.5-t)*span);
        anchor.y=ground(anchor.x,anchor.z,'wheel')-.003;
      }
      target.addScaledVector(direction,(1+stance*.5-t)*span);
      target.lerp(planted[i],1-smoothstep(swing,0,1));
      target.sub(root.position).applyQuaternion(inv).sub(rest);
      target.x=clamp(target.x,-.135,.135)*moving;
      target.y=clamp(target.y,-.15,.21)*moving;
      target.z=clamp(target.z,-.32,.32)*moving;
      target.add(rest).applyQuaternion(root.quaternion).add(root.position);
      target.y=ground(target.x,target.z,'wheel')+lift-.003;
      target.sub(root.position).applyQuaternion(inv).sub(rest).divideScalar(scale);
      weights[3*i]=target.x;
      weights[3*i+1]=clamp(target.y,-.15,.21);
      weights[3*i+2]=target.z;
    }
    ready=true;
    return phase;
  };
}

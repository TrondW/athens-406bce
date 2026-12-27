// The walking capsule stops his chest. During a stride or while bracing,
// the fingers can still be ahead of it. Fold the elbow, keeping the hand
// facing the same way. A hand holding a prop or bearing his weight on a
// climb has a different constraint and stays under that action's control.
import {Quaternion,Vector3} from 'three';

const target=new Vector3(),pole=new Vector3(),rotation=new Quaternion(),tip=new Vector3();
const sides=['L','R'];
const clamp=(x,r)=>Math.max(-r,Math.min(r,x));

export function clearHands(m,world,glide=null){
  const {pose,scale:k,yaw}=m;
  if(!world?._collect||!pose?.fingers?.length)return;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const nearby=world._collect(m.x-1,m.x+1,m.z-1,m.z+1);
  for(const side of sides){
    const name=side+'_Hand',hand=pose.list[pose.at[name]],h=hand.P;
    const x=m.x+k*(h.x*c+h.z*s),z=m.z+k*(h.z*c-h.x*s),y=m.y+k*h.y;
    const {places,holds,lent}=pose[side+'hand'];
    if(holds||lent)continue;
    let dx=0,dz=0;
    rotation.copy(hand.Q0).invert().premultiply(hand.Q);
    for(const ob of nearby){
      if(ob.maxY<y-.23||ob.minY>y+.23||ob.tag?.startsWith('person')||ob.tag?.startsWith('resident:'))continue;
      const a=x-ob.cx,b=z-ob.cz;
      let nx,nz,d;
      if(ob.kind==='cyl'){
        if(Math.abs(a)>ob.radius+.23||Math.abs(b)>ob.radius+.23)continue;
        const r=Math.hypot(a,b);
        if(r<1e-6)continue;
        nx=a/r;nz=b/r;d=r-ob.radius;
      }else{
        const u=a*ob.cosR-b*ob.sinR,v=a*ob.sinR+b*ob.cosR;
        if(Math.abs(u)>ob.halfW+.23||Math.abs(v)>ob.halfD+.23)continue;
        let i=u-clamp(u,ob.halfW),j=v-clamp(v,ob.halfD);
        d=Math.hypot(i,j);
        if(d>1e-6){i/=d;j/=d}
        else{
          const du=Math.abs(u)-ob.halfW,dv=Math.abs(v)-ob.halfD;
          i=du>dv?Math.sign(u)||1:0;j=i?0:Math.sign(v)||1;d=Math.max(du,dv);
        }
        nx=i*ob.cosR+j*ob.sinR;nz=j*ob.cosR-i*ob.sinR;
      }
      if(d>.23||d<-.12||ob.isPassable?.())continue;
      // Project the wrist, knuckles and tips onto the local contact plane.
      const ix=nx*c-nz*s,iz=nx*s+nz*c;
      let reach=y>ob.minY-.03&&y<ob.maxY+.03 ? .032 : -Infinity;
      // settle() has already measured all 15 joints and the five tips,
      // in metres from the wrist in its rest orientation.
      for(let i=0;i<places.length;i+=3){
        tip.fromArray(places,i).applyQuaternion(rotation);
        const Y=y+k*tip.y;
        if(Y<ob.minY-.012||Y>ob.maxY+.012)continue;
        const pad=i>=45 ? (glide?.side===side&&glide.wall===ob ? .006 : .009) : i%9===0 ? .019 : .012;
        reach=Math.max(reach,k*(pad-tip.x*ix-tip.z*iz));
      }
      // A light knock lands on a knuckle. A flat push lands on the
      // pads. Their loaded profiles are thinner than a passing fist.
      const intent=m.gesture&&m.jolt?.hero?.embodied?m.act:null;
      // The leaf box protects the projecting fittings. At the wooden
      // stile the actual surface is 15.5 mm farther away.
      const timber=ob.tag?.startsWith('door:') ? .0155 : 0;
      const contact=intent==='knock'&&side==='R' ? .008+timber : intent==='push' ? .0035 : 0;
      // Unload the fingertips before the wrist rolls back into the run.
      if(glide?.side===side&&glide.wall===ob&&glide.t>.325&&glide.t<.515){
        reach+=.038*Math.sin(Math.PI*(glide.t-.325)/.19)**2;
      }
      const push=(reach-d-contact)/k-dx*ix-dz*iz;
      if(push>0){dx+=ix*push;dz+=iz*push}
    }
    if(dx*dx+dz*dz<1e-10)continue;
    const upper=side+'_UpperArm',fore=side+'_Forearm';
    target.set(dx,0,dz).clampLength(0,.14).add(h);
    pole.subVectors(pose.P(fore),pose.P(upper));
    rotation.copy(hand.Q);
    pose.limb(upper,fore,name,target,pole);
    pose.setQ(name,rotation);
  }
}

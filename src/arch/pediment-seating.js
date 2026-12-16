// The horizontal shelf is only about .90 m deep. A tall seated figure
// can fit in profile where its legs would project in a frontal pose.
// See Rhys Carpenter, Hesperia, “The Lost Statues”, p. 13. These placements are interpretive.
import {Euler,Matrix4,Quaternion,Vector3} from 'three';

export function pedimentSlots(layout) {
  // Spread the row out towards the corners. Preserve the order from the
  // seeded composition, since it controls both pose and painted finish.
  const ordered=layout.slice().sort((a,b)=>a.u-b.u);
  const slots=new Map();
  for(const [i,f] of ordered.entries()){
    const left=ordered[i-1]?.u??f.u-.94;
    const right=ordered[i+1]?.u??f.u+.94;
    const start=1.14*(f.u+left)/2;
    const stop=1.14*(f.u+right)/2;
    slots.set(f,{centre:f.u?(start+stop)/2:0,width:stop-start});
  }
  return slots;
}

// Use actual vertices. A tilted ankle, a bent knee and a plinth under a
// museum cast can all have different lowest points at the same scale.
export function seatPedimentFigure(g,{pose,slot,sign},{half,slope,depth,back,yBase}){
  const {centre,width}=slot;
  const direction=Math.sign(pose.u);
  const rest=pose.yaw||0,roll=pose.roll||0;
  const cs=Math.cos(roll),sn=Math.sin(roll);
  const p=g.attributes.position;
  const angles=direction&&!pose.team?[rest,0,...[.35,.69,1,1.25,1.43,Math.PI/2].map(t=>-direction*t)]:[0];
  let bottom=Infinity;
  for(let i=0;i<p.count;i++)bottom=Math.min(bottom,sn*p.getX(i)+cs*p.getY(i));

  // Fit against both slopes and the blue backing. Hands and folds may
  // project slightly beyond the lip. The supporting feet must stay inside.
  let best;
  const relief=.90;
  for(const yaw of angles){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity,toe=-Infinity;
    let left=-Infinity,right=-Infinity;
    for(let i=0;i<p.count;i++){
      const X=p.getX(i),Y=p.getY(i),Z=relief*p.getZ(i);
      const u=cs*X-sn*Y,x=c*u+s*Z,y=sn*X+cs*Y-bottom,z=-s*u+c*Z;
      x0=Math.min(x0,x);x1=Math.max(x1,x);
      z0=Math.min(z0,z);z1=Math.max(z1,z);
      left=Math.max(left,y-slope*x);right=Math.max(right,y+slope*x);
      if(y<.115)toe=Math.max(toe,z);
    }
    const dx=direction?(x0+x1)/2:0;
    const scale=Math.min(pose.s*1.02,(width+.11)/(x1-x0),
      (depth+.10)/(z1-z0),(depth-.06)/(toe-z0),
      ((half-centre)*slope-.028)/(right-slope*dx),
      ((half+centre)*slope-.028)/(left+slope*dx));
    // Prefer the original twist where two poses fill the same area.
    const value=scale*(1-.06*Math.abs(yaw-rest));
    if(!best||best.value<value){
      const z=Math.max(.042-z0*scale,Math.min(pose.z,depth-.018-toe*scale,depth+.142-z1*scale));
      best={x:centre-scale*dx,z,yaw,scale,value};
    }
  }
  const {x,z,yaw,scale:k}=best;
  const pos=new Vector3(sign*x,yBase-bottom*k,sign*(back+z));
  const turn=new Quaternion().setFromEuler(new Euler(0,yaw+(sign<0?Math.PI:0),roll,'YXZ'));
  return new Matrix4().compose(pos,turn,new Vector3(k,k,k*relief));
}

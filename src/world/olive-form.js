import {Curve,Vector3} from 'three/webgpu';
// The axes are the centres of the actual wood rings. Start each child
// on a segment of the mesh, never on a chord through the whole curve.
export function station(axis,t){
  const f=t*(axis.length-1),i=Math.min(Math.floor(f),axis.length-2);
  return axis[i].clone().lerp(axis[i+1],f-i);
}

// Sculpture in the local frame of the bed. The west walk looks along +Z.
// Control points pull the wood towards them. The curve only passes through
// its ends, so a change in direction is spread over several growth rings.
class BranchCurve extends Curve {
  constructor(points){
    super();
    this.p=[points[0],points[0],...points,points.at(-1),points.at(-1)];
    this.arcLengthDivisions=12*points.length;
  }
  getPoint(t,out=new Vector3()){
    const p=this.p,h=t*(p.length-3),i=Math.min(Math.floor(h),p.length-4),f=h-i,g=1-f;
    return out.copy(p[i]).multiplyScalar(g**3)
      .addScaledVector(p[i+1],4-6*f*f+3*f**3)
      .addScaledVector(p[i+2],4-6*g*g+3*g**3)
      .addScaledVector(p[i+3],f**3).multiplyScalar(1/6);
  }
}

// Fraction of the bole, basal radius, and the path toward the light.
// The lower arms spread under their own weight. One turns up early,
// the other runs out nearly level and returns in front of the trunk.
// These are interpretations. The court and all nine roots stay fixed.
const limbs=[
  [.59,.204,[-.29,1.91,.02],[-.69,2.35,.16],[-1.18,2.37,.37],
    [-1.70,2.24,.23],[-2.02,2.40,.01],[-2.05,2.84,-.10],[-2.42,3.03,.09]],
  [.76,.158,[.45,2.17,.04],[.60,2.61,.52],[.38,2.93,.93],
    [.60,3.09,1.42],[1.24,3.14,1.55],[1.52,3.52,1.54],[1.89,3.61,1.72]],
  [1,.226,[.43,2.43,-.11],[.48,2.71,-.06],[.24,3.02,-.16],
    [.18,3.37,-.43],[.49,3.66,-.69],[1.04,3.81,-.52],[1.23,4.12,-.24],[1.13,4.43,-.04]],
  [.705,.176,[.084,2.22,-.35],[-.41,2.51,-.63],[-.94,2.44,-1.03],
    [-1.26,2.87,-1.23],[-1.14,3.27,-1.54],[-1.27,3.52,-1.66],[-1.70,3.67,-1.55]],
  [.48,.227,[.20,1.70,-.30],[.60,2.08,-.54],[1.08,2.28,-.82],
    [1.53,2.21,-.88],[1.97,2.39,-.67],[2.14,2.89,-.59],[2.45,3.04,-.84]],
  [.68,.183,[.19,1.99,.22],[-.06,2.08,.72],[-.52,2.22,.97],
    [-.66,2.69,1.32],[-.54,2.85,1.62],[-.81,2.94,2.04],[-1.15,3.12,2.11]]
];

export function courtLimbs(bole){
  return limbs.map(([level,r,...knots])=>{
    const points=[station(bole,level),...knots.map(p=>new Vector3(...p))];
    return {points,r,leader:level===1};
  });
}

// A narrow fork first draws along its supporting branch before turning
// out. The lateral offsets are correlated along a single bough, so the
// end of one sweep flows into the next. Limit the pull on short spurs.
export function sideGrowth(axis,t,bud,phase){
  const start=station(axis,t);
  const delta=bud.clone().sub(start),d=delta.length();
  // Work in the plane normal to the new branch. A steep bud or a bud
  // pointing back along its parent must still progress at each station.
  const forward=delta.clone().normalize();
  const tangent=station(axis,Math.min(t+.045,1)).sub(station(axis,t-.045)).normalize().projectOnPlane(forward);
  const down=new Vector3(0,-1,0).projectOnPlane(forward);
  const across=new Vector3(-delta.z,0,delta.x).normalize();
  const arc=Math.min(.4,d*.19);
  const bow=arc*(.85+.39*Math.cos(phase));
  const lean=Math.sin(phase);
  const skew=arc*(.41*Math.sign(lean)+.6*lean);
  const point=(f,carry,side,drop)=>start.clone().addScaledVector(delta,f)
    .addScaledVector(tangent,carry*arc).addScaledVector(across,side*skew)
    .addScaledVector(down,drop*bow);
  return [start,point(.17,.88,.16,.03),point(.36,.72,.9,.47),
    point(.58,.21,.37,1.05),point(.80,0,-.45,.7),bud];
}

export function growthCurve(points){return new BranchCurve(points);}

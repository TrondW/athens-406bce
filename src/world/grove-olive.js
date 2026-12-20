// Retain the two planting frames and their names for distant trunks and
// collision data. The same axes now support the generated olive sprays.
// The low split and the two leaders follow the sections used by distantTrunk.
// Each later axis starts inside an earlier one and grows into a cluster of
// leaf sprays. Coordinates include the radius at each bend, in metres.
import {BufferGeometry,CatmullRomCurve3,Float32BufferAttribute,Quaternion,Vector3} from 'three/webgpu';

const searsia=[
  [[0,-1.25,0,.49],[-.03,.22,-.03,.42],[-.13,.85,-.23,.304],[-.26,1.32,.04,.255],
    [-.19,1.81,.49,.194],[-.29,2.39,.84,.147],[-.38,3.15,1.54,.081],[-.57,3.91,1.88,.019]],
  [[-.12,.68,-.18,.222],[-.08,1.17,-.59,.215],[-.17,1.79,-.81,.174],[.05,2.25,-1.18,.125],
    [.18,2.98,-1.77,.078],[.22,4.22,-1.66,.014]],
  [[-.22,1.26,.01,.167],[-.56,1.72,-.09,.149],[-1.31,2.13,-.19,.107],[-1.72,2.30,-.48,.07],[-2.37,2.42,-.55,.016]],
  [[-.19,1.75,.45,.139],[.54,2.07,.47,.119],[1.32,2.18,.68,.081],[1.95,2.57,.78,.046],[2.41,2.83,.03,.015]],
  [[-.13,1.87,-.88,.13],[.53,2.27,-.94,.12],[.97,2.57,-1.16,.093],[1.35,3.64,-1.6,.068],[1.73,4.57,-1.83,.018]],
  [[-.25,2.16,.64,.103],[.25,2.35,1.08,.082],[.55,2.84,1.53,.068],[1.45,3.80,1.77,.014]],
  [[-.35,2.85,1.26,.079],[-.17,3.19,1.06,.052],[-.24,3.9,.88,.01]],
  [[-.16,1.9,-.88,.087],[-.68,2.36,-1.49,.064],[-1.28,2.65,-1.93,.012]],
  [[-.54,1.72,-.09,.113],[-.77,2.44,.26,.075],[-1.66,3.74,.05,.012]],
  [[.97,2.57,-1.16,.081],[1.55,2.92,-1.08,.059],[2.4,3.06,-1.1,.012]],
  [[-.29,2.39,.84,.091],[-.43,2.94,.36,.076],[-.74,3.94,.69,.016]],
  [[1.32,2.18,.68,.068],[1.41,2.86,.86,.048],[1.51,3.61,1.08,.011]],
  [[.25,2.35,1.08,.068],[.28,2.48,1.99,.047],[.04,3.32,2.42,.012]],
  [[-.27,2.33,.8,.081],[-.24,2.77,.02,.059],[-.08,3.42,-.35,.013]],
];

const island=[
  [[0,-1.25,0,.49],[.05,.28,.02,.435],[.04,.70,.04,.34],[.006,1.25,.35,.287],
    [.24,1.96,.68,.215],[.14,2.77,1.05,.146],[.32,3.42,1.41,.08],[.18,4.12,1.95,.017]],
  [[.04,.59,.04,.235],[-.246,1.05,.186,.228],[-.64,1.72,.25,.194],[-1.04,2.21,.08,.145],
    [-1.35,2.98,.19,.115],[-1.23,3.73,.44,.074],[-1.48,4.73,.19,.016]],
  [[.145,1.63,.51,.158],[.36,2.07,1.4,.144],[.88,2.69,1.88,.115],[1.72,3.3,2.43,.087],[2.25,3.83,3.03,.013]],
  [[.006,1.25,.35,.145],[-.34,1.89,1.05,.129],[-.41,2.42,1.78,.107],[-1.13,2.96,2.19,.07],[-1.5,3.51,2.04,.012]],
  [[.24,1.96,.68,.15],[.88,2.28,.46,.124],[1.19,2.97,.12,.085],[1.19,4.18,-.3,.016]],
  [[-.64,1.72,.25,.146],[-.44,2.37,-.41,.126],[-.75,3.19,-.73,.096],[-1.26,3.73,-.92,.066],[-1.53,4.69,-1.13,.018]],
  [[-.44,2.37,-.41,.092],[.21,3.44,-1.06,.068],[.14,4.44,-1.33,.018]],
  [[-.41,2.42,1.78,.086],[-.17,2.9,2.74,.063],[-.02,3.66,2.68,.022]],
  [[.88,2.28,.46,.084],[1.85,2.75,1,.064],[2.08,3.46,1.41,.015]],
  [[1.19,2.97,.12,.079],[1.31,3.24,-.78,.061],[1.47,3.75,-1.03,.011]],
  [[-1.35,2.98,.19,.093],[-1.66,3.64,-.54,.069],[-2.15,4.31,-1.49,.015]],
  [[1.72,3.3,2.43,.078],[1.6,3.92,3.36,.065],[1.59,4.94,3.61,.014]],
  [[-1.13,2.96,2.19,.056],[-.93,3.53,2.75,.054],[-.68,4.47,2.83,.014]],
  [[.14,2.77,1.05,.103],[.29,3.43,.23,.079],[.14,4.19,.02,.014]],
];

// The fitted wood and the walking clearance solver share the same
// centres and radii. Interpolate the same chords as the emitted rings,
// including the bends between the hand-set control points.
const subdivisions=i=>i===0?4:i<6?3:2;
export function oliveScaffold(species){
  const axes=species==='attica-olives-island'?island:searsia;
  return axes.map((points,k)=>{
    const curve=new CatmullRomCurve3(points.map(p=>new Vector3().fromArray(p)));
    const step=subdivisions(k),n=(points.length-1)*step;
    return Array.from({length:n+1},(_,i)=>{
      const j=Math.min(Math.floor(i/step),points.length-2),f=i/step-j;
      return {centre:curve.getPoint(i/n),radius:points[j][3]*(1-f)+points[j+1][3]*f};
    });
  });
}

// The bark scans have thousands of separate islands and many open faces.
// Loft each curved limb as a closed surface. A single longitudinal chart
// follows the transported frame around a bend. UV seams share normals.
export function groveOliveWood(species,age='bearing'){
  const large=species==='attica-olives-island';
  const axes=large?island:searsia;
  const shoots=[];
  const positions=[],uv=[],shade=[],triangles=[],seams=[];
  const {cos,sin,PI}=Math;
  function limb(points,sides,subdiv,seed,branch=false){
    const curve=new CatmullRomCurve3(points.map(p=>new Vector3().fromArray(p)));
    const count=(points.length-1)*subdiv,start=positions.length/3;
    let last,axis,run=0;
    const rotate=new Quaternion(),u=new Vector3(1,0,0),v=new Vector3(),at=new Vector3();
    const repeats=Math.max(1,Math.round(2*PI*points[0][3]/1.39));
    const vertex=(point,s,t,value)=>{
      positions.push(point.x,point.y,point.z);
      uv.push(s,t);
      shade.push(value,value,value);
    };
    const foot=curve.getPoint(0);
    const centres=[];
    for(let i=0;i<=count;i++){
      const t=i/count,centre=curve.getPoint(t),dir=curve.getTangent(t);
      if(branch)centres.push(centre);
      if(i){
        run+=centre.distanceTo(last);
        u.applyQuaternion(rotate.setFromUnitVectors(axis,dir));
      }else if(Math.abs(dir.x)>.8)u.set(0,0,1);
      v.crossVectors(dir,u).normalize();
      u.crossVectors(v,dir).normalize();
      axis=dir;
      last=centre;
      const j=Math.min(Math.floor(i/subdiv),points.length-2),f=i/subdiv-j;
      const size=(1-f)*points[j][3]+f*points[j+1][3];
      // Younger wood has a smoother skin and lighter upper scaffolding.
      // Keep the foot and fork sizes stable for the paired distant model.
      const radius=size*(age==='young'?1-.22*Math.min(1,Math.max(0,centre.y-1.4)):1);
      const ring=positions.length/3;
      const occlusion=.69+.31*Math.min(1,Math.max(0,(centre.y-.2)*1.36));
      for(let k=0;k<=sides;k++){
        const a=2*PI*(k%sides)/sides;
        const relief=age==='young'?.43:age==='veteran'?1.18:1;
        const ridge=relief*(.084*sin(a*3+run*1.6+seed)+.054*cos(a*5-run*1.31-seed)+.043*sin(a*7+run*2.04+seed));
        const r=radius*(1+ridge*Math.min(1,radius*6));
        at.copy(centre).addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a));
        vertex(at,seed+k*repeats/sides,seed*.3+run*.71,occlusion*(1+ridge*.89));
        if(i&&k){
          const a=ring+k-1,b=a-sides-1;
          triangles.push(b,b+1,a,b+1,a+1,a);
        }
      }
      seams.push(ring,ring+sides);
    }
    if(branch)shoots.push(centres);
    const tip=positions.length/3;
    vertex(last,.5,1,1);
    vertex(foot,.5,0,.72);
    for(let k=0;k<sides;k++){
      const end=tip-sides-1+k;
      triangles.push(tip,end,end+1,tip+1,start+k+1,start+k);
    }
  }
  axes.forEach((axis,i)=>limb(axis,i===0?24:i===1?16:i<6?11:7,subdivisions(i),i*.716,true));
  // Bury the heel in the trunk at this height. The first species leans
  // 22 cm between its foot and the fork, enough to expose a centred cap.
  const [x,,z]=axes[0][1],[hx,hy,hz]=axes[0][2];
  for(let i=0;i<7;i++){
    const a=i*2*PI/7+.1*cos(i*5)+(large ? .78 : .18);
    const len=1+.13*sin(i*2.4),width=.115+.026*sin(i*4.9);
    const root=(r,y,w,turn=0,t=0)=>[x+t*(hx-x)+r*cos(a+turn),y,z+t*(hz-z)+r*sin(a+turn),w];
    limb([root(.042,hy,width*.72,0,1),root(.235,.5+.056*cos(i*4),width*1.21,0,.48),
      root(.51,.26+.04*sin(i),width,-.14),root(len*.81,.062,.058,.07),root(len,-.43,.022,.16)],8,2,i*2.61);
  }
  const g=new BufferGeometry();
  g.userData.longitudinalBark=true;
  g.userData.oliveAxes=shoots;
  g.userData.oliveAge=age;
  for(const [name,values,size] of [['position',positions,3],['uv',uv,2],['color',shade,3]])
    g.setAttribute(name,new Float32BufferAttribute(values,size));
  g.setIndex(triangles);
  g.computeVertexNormals();
  const n=g.attributes.normal,avg=new Vector3(),other=new Vector3();
  for(let i=0;i<seams.length;i+=2){
    const a=seams[i],b=seams[i+1];
    avg.fromBufferAttribute(n,a).add(other.fromBufferAttribute(n,b)).normalize();
    n.setXYZ(a,avg.x,avg.y,avg.z);
    n.setXYZ(b,avg.x,avg.y,avg.z);
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

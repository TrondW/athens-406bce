// Retain the two planting frames and their names for distant trunks and
// collision data. The same axes now support the generated olive sprays.
// The low split and the two leaders follow the sections used by distantTrunk.
// Each later axis starts inside an earlier one and grows into a cluster of
// leaf sprays. Coordinates include the radius at each bend, in metres.
import {Box3,BufferGeometry,CatmullRomCurve3,Float32BufferAttribute,Quaternion,Vector3} from 'three/webgpu';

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
//
// Where two limbs meet they are one wood: both surfaces swell into a common
// fillet with common normals, and the younger limb takes up the bark of the
// older one where it leaves it, at the same height and the same grain.
const {cos,sin,PI,min,max}=Math,TAU=2*PI,PULL=.2;
export function groveOliveWood(species,age='bearing'){
  const large=species==='attica-olives-island';
  const axes=large?island:searsia;
  const limbs=[],reliefs=age==='young'?.43:age==='veteran'?1.18:1;
  const ridgeAt=(l,a,run)=>reliefs*(.084*sin(a*3+run*1.6+l.grain)+.054*cos(a*5-run*1.31-l.grain)+.043*sin(a*7+run*2.04+l.grain));
  function limb(points,sides,subdiv,grain,branch=false){
    const curve=new CatmullRomCurve3(points.map(p=>new Vector3().fromArray(p)));
    // Leaves and the clearance solver know every `fine`th ring.
    const fine=branch&&limbs.length>0&&limbs.length<6?2:1,count=(points.length-1)*subdiv*fine,rings=[];
    let last,axis,run=0;
    const rotate=new Quaternion(),u=new Vector3(1,0,0),v=new Vector3();
    for(let i=0;i<=count;i++){
      const t=i/count,centre=curve.getPoint(t),dir=curve.getTangent(t);
      if(i){
        run+=centre.distanceTo(last);
        u.applyQuaternion(rotate.setFromUnitVectors(axis,dir));
      }else if(Math.abs(dir.x)>.8)u.set(0,0,1);
      v.crossVectors(dir,u).normalize();
      u.crossVectors(v,dir).normalize();
      axis=dir;
      last=centre;
      const s=i/(subdiv*fine),j=min(Math.floor(s),points.length-2),f=s-j;
      const size=(1-f)*points[j][3]+f*points[j+1][3];
      // Younger wood has a smoother skin and lighter upper scaffolding.
      // Keep the foot and fork sizes stable for the paired distant model.
      const radius=size*(age==='young'?1-.22*min(1,max(0,centre.y-1.4)):1);
      rings.push({centre,run,radius,u:u.clone(),v:v.clone(),dir:dir.clone()});
    }
    limbs.push({rings,sides,grain,branch,fine,across:grain,along:grain*.3,seams:[],repeats:max(1,Math.round(TAU*points[0][3]/1.39)),
      box:new Box3().setFromPoints(rings.map(r=>r.centre)).expandByScalar(max(...rings.map(r=>r.radius))*1.25)});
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

  // Where does a point lie beside a limb? Distance to its bark, the way out
  // of it, and the place on its chart.
  const seg=new Vector3(),rel=new Vector3(),mid=new Vector3();
  function beside(l,q){
    let best=null,near=1e9;
    for(let i=1;i<l.rings.length;i++){
      const a=l.rings[i-1],b=l.rings[i];
      seg.subVectors(b.centre,a.centre);rel.subVectors(q,a.centre);
      const f=min(1,max(0,rel.dot(seg)/seg.lengthSq())),d=rel.addScaledVector(seg,-f).length()-(a.radius+f*(b.radius-a.radius));
      if(d<near){near=d;best=[a,b,f]}
    }
    const [a,b,f]=best,mix=(m,n)=>m+f*(n-m);
    mid.lerpVectors(a.centre,b.centre,f);
    const out=new Vector3().subVectors(q,mid),length=out.length();
    const side=out.x*mix(a.u.x,b.u.x)+out.y*mix(a.u.y,b.u.y)+out.z*mix(a.u.z,b.u.z),face=out.x*mix(a.v.x,b.v.x)+out.y*mix(a.v.y,b.v.y)+out.z*mix(a.v.z,b.v.z);
    const angle=Math.atan2(face,side),run=mix(a.run,b.run),radius=mix(a.radius,b.radius);
    return {dir:a.dir,out:out.divideScalar(length||1),angle,run,radius,gap:length-radius*(1+ridgeAt(l,angle,run)*min(1,radius*6))};
  }
  for(const [k,l] of limbs.entries()){
    if(!k)continue;
    // Follow the limb out of the older wood and take over its chart there.
    let host=null,leave=null;
    for(const r of l.rings){
      let deepest=null;
      for(const h of limbs.slice(0,l.branch?k:1)){
        if(!h.box.containsPoint(r.centre))continue;
        const b=beside(h,r.centre);if(b.gap<0&&(!deepest||b.gap<deepest.gap))deepest={...b,h};
      }
      if(!deepest)break;
      host=deepest;leave=r;
    }
    if(!host)continue;
    const mine=Math.atan2(host.out.dot(leave.v),host.out.dot(leave.u));
    // A root runs down where the trunk runs up: its chart is turned about, or the
    // two would cancel out between them and smear.
    const older=beside(host.h,leave.centre).dir,sense=l.sense=older.dot(leave.dir)<0?-1:1;
    l.across=host.h.across+host.angle/TAU*host.h.repeats-sense*mine/TAU*l.repeats;
    l.along=host.h.along+(host.run-sense*leave.run)*.71;
    // The seam of its own chart lies on the side that looks into the older wood.
    l.host=host.h;l.turn=mine+PI;
  }

  const positions=[],uv=[],shade=[],triangles=[],bent=[];
  const at=new Vector3(),skin=new Vector3(),wide=new Box3();
  const vertex=(point,s,t,value,way=null)=>{
    positions.push(point.x,point.y,point.z);
    uv.push(s,t);
    shade.push(value,value,value);
    bent.push(way);
  };
  for(const l of limbs){
    const {rings,sides}=l,start=positions.length/3,others=limbs.filter(o=>o!==l&&o.box.intersectsBox(l.box));
    for(const [i,{centre,run,radius,u,v}] of rings.entries()){
      const ring=positions.length/3;
      const occlusion=.69+.31*min(1,max(0,(centre.y-.2)*1.36));
      let drift=0;
      for(let k=0;k<=sides;k++){
        const a=TAU*(k%sides)/sides+(l.turn??0);
        const ridge=ridgeAt(l,a,run),r=radius*(1+ridge*min(1,radius*6));
        skin.set(0,0,0).addScaledVector(u,cos(a)).addScaledVector(v,sin(a));
        at.copy(centre).addScaledVector(skin,r);
        // The end rings keep their size: there the leaf sprays sit.
        let swell=0,way=null,crease=1;
        if(i&&i<rings.length-1)for(const o of others){
          if(!wide.copy(o.box).expandByScalar(.12).containsPoint(at))continue;
          const b=beside(o,at),reach=min(.27,1.05*min(radius,b.radius));
          if(!(Math.abs(b.gap)<reach))continue;
          const h=b.gap>0?(1-b.gap/reach)**2:1+b.gap/reach,grown=reach*h/4;
          if(grown>swell){swell=grown;way=[b.out,.5*h];crease=1-.24*h}
        }
        if(way){
          skin.multiplyScalar(1-way[1]).addScaledVector(way[0],way[1]).normalize();
          at.addScaledVector(skin,swell*(1.25+.28*sin(a*5+run*23+l.grain)));
        }
        // Close to the older limb the bark lies on that one's chart, so that where the
        // two skins cross, the same crack runs on in both. Away from it the limb
        // gradually takes to its own.
        const sense=l.sense??1;let s=l.across+sense*(k/sides+(l.turn??0)/TAU)*l.repeats,t=l.along+sense*run*.71;
        if(l.host){
          const b=beside(l.host,at),far=max(.16,1.7*radius),f=min(1,max(0,(b.gap-.03)/far)),keep=1-f*f*(3-2*f);
          if(keep>0){
            // Only as far as the bark can give over that way: a longer pull draws
            // its cracks out into bands round the limb.
            let d=l.host.across+b.angle/TAU*l.host.repeats-s;d-=Math.round(d-drift);drift=d;
            const e=l.host.along+(l.host.sense??1)*b.run*.71-t,pull=keep*min(1,PULL*far/max(.001,Math.hypot(1.39*d,e/.71)));
            s+=pull*d;t+=pull*e;
          }
        }
        vertex(at,s,t,occlusion*(1+ridge*.89)*crease,way&&[skin.clone(),1.4*way[1]]);
        if(i&&k){
          const a=ring+k-1,b=a-sides-1;
          triangles.push(b,b+1,a,b+1,a+1,a);
        }
      }
      l.seams.push(ring,ring+sides);
    }
    const tip=positions.length/3;
    vertex(rings.at(-1).centre,uv.at(-2*sides-1),uv.at(-1)+.05,1);
    vertex(rings[0].centre,uv[2*start]+.5/sides,uv[2*start+1]-.05,.72);
    for(let k=0;k<sides;k++){
      const end=tip-sides-1+k;
      triangles.push(tip,end,end+1,tip+1,start+k+1,start+k);
    }
  }
  const g=new BufferGeometry();
  g.userData.longitudinalBark=true;
  g.userData.oliveAxes=limbs.filter(l=>l.branch).map(l=>l.rings.filter((_,i)=>i%l.fine===0).map(r=>r.centre));
  g.userData.oliveAge=age;
  for(const [name,values,size] of [['position',positions,3],['uv',uv,2],['color',shade,3]])
    g.setAttribute(name,new Float32BufferAttribute(values,size));
  g.setIndex(triangles);
  g.computeVertexNormals();
  const n=g.attributes.normal,avg=new Vector3(),other=new Vector3();
  const seams=limbs.flatMap(l=>l.seams);
  for(let i=0;i<seams.length;i+=2){
    const a=seams[i],b=seams[i+1];
    avg.fromBufferAttribute(n,a).add(other.fromBufferAttribute(n,b)).normalize();
    n.setXYZ(a,avg.x,avg.y,avg.z);
    n.setXYZ(b,avg.x,avg.y,avg.z);
  }
  // In the fillet both limbs show the same face to the light.
  for(const [i,q] of bent.entries()){
    if(!q)continue;
    avg.fromBufferAttribute(n,i).lerp(q[0],q[1]).normalize();
    n.setXYZ(i,avg.x,avg.y,avg.z);
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

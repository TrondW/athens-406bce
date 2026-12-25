// The simplified bark and the foliage arrive as separate GLB primitives.
// Match the wood to the actual crown, keeping the roots on the planting
// location. A bounding-box midpoint includes outstretched branches.
import { BufferGeometry, Float32BufferAttribute, BufferAttribute, Quaternion, Vector3 } from 'three/webgpu';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

// Low stems, forks and visible limbs taken from horizontal sections of
// the local scans, in metres. The crown centre can be over a metre away
// from the stem. Keep the bend below the first leaves at both distances.
// Each ring is [x,y,z,radius], followed by an endpoint for each lateral.
const stems={
  'attica-olives-searsia':{
    spine:[[-.03,.29,-.03,.42],[-.13,.86,-.23,.29],[-.38,3.15,1.54,.07]],
    arms:[[.18,2.98,-1.77,.235]]
  },
  'attica-olives-island':{
    spine:[[.05,.30,.02,.435],[.04,.70,.04,.34],[.32,3.42,1.41,.08]],
    arms:[[-1.35,2.98,.19,.25]]
  },
  'attica-planes-a':{
    spine:[[.04,1.10,-.05,.30],[.44,3.08,.52,.245],[.03,6.94,2.52,.065]],
    arms:[[2.34,6.57,-.85,.19]]
  },
  'attica-planes-b':{
    spine:[[-.08,1.16,-.04,.256],[.01,2.73,-.54,.205],[1.68,5.95,-1.48,.065]],
    arms:[[-1.72,5.86,-1.08,.17]]
  },
  'attica-stone-pines':{
    spine:[[.24,.04,.03,.295],[.29,.53,.04,.162],[.82,5.75,.18,.123],[.94,8.39,.29,.058]],
    arms:[[3.70,8.06,.14,.145],[.70,8.01,-2.54,.133]]
  },
  'attica-cypresses':{
    // Allow for the four-sided silhouette at sub-pixel stem widths.
    spine:[[.085,.42,.045,.205],[0,6.8,.06,.059]],
    arms:[]
  }
};

// The pine scan includes a separate buried sleeve and six tubular
// roots. Their open ends cleared the bark by up to 25 cm, forming a
// dark polygonal plinth above the soil. Sink the sleeve into the flare
// and taper each root into the measured centre of the trunk. Preserve
// the original tip depth for steep slopes and all of the scanned bark.
export function seatPineRoots(geo,parts){
  const p=geo.attributes.position,centre=new Vector3(),point=new Vector3();
  for(const part of parts){
    const sleeve=part.length===30;
    if(!sleeve&&part.length!==32)continue;
    if(!part.some(i=>p.getY(i)<-1.1))continue;
    const sides=sleeve?10:8;
    function ring(start){
      centre.set(0,0,0);
      for(let i=start;i<start+sides;i++)centre.add(point.fromBufferAttribute(p,part[i]));
      return centre.divideScalar(sides);
    }
    function fit(start,x,y,z,scale){
      ring(start);
      for(let i=start;i<start+sides;i++){
        const k=part[i];
        point.fromBufferAttribute(p,k).sub(centre).multiplyScalar(scale);
        p.setXYZ(k,x+point.x,y+point.y,z+point.z);
      }
    }
    if(sleeve){
      fit(10,.212,-.35,.038,.43);
      fit(20,.271,.145,.04,.274);
    }else{
      const tip=ring(24);
      const angle=Math.atan2(tip.z-.04,tip.x-.27);
      const u=Math.cos(angle),v=Math.sin(angle);
      const slope=.032*Math.sin(4*angle);
      fit(0,.276,.475+slope,.047,.31);
      fit(8,.27+.265*u,.19+slope,.04+.265*v,.44);
      fit(16,.27+.634*u,-.192,.04+.634*v,.65);
    }
  }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}

// The two plane scans each have a pair of free twigs below the canopy.
// Seat their first rings in the closest fork. Keep the small end of the
// twig inside its original leaves. Measurements are in scan coordinates.
const planeForks={
  'attica-planes-a':[
    [[.73,4.51,-1.44],[1.03,3.81,.105],[.75,4.11,-.87]],
    [[1.45,4.52,-.92],[1.16,4.16,.065],[1.43,4.37,-.64]]
  ],
  'attica-planes-b':[
    [[-.79,4.03,.36],[-.52,3.40,-.66],[-.73,3.82,.11]],
    [[-1.76,4.12,.62],[-.62,3.72,-.71],[-1.53,3.97,.13]]
  ]
};

export function seatPlaneTwigs({attributes:{position,normal}},parts,species){
  const paths=planeForks[species];
  if(!paths)return;
  const p=new Vector3(),rotation=new Quaternion();
  for(const twig of parts){
    // Four successive five-sided rings, in order from base to tip.
    if(twig.length!==20)continue;
    const [base,elbow,neck]=[0,5,10].map(start=>{
      const centre=new Vector3();
      for(let i=start;i<start+5;i++)centre.add(p.fromBufferAttribute(position,twig[i]));
      return centre.multiplyScalar(.2);
    });
    const path=paths.find(([point])=>base.distanceToSquared(p.fromArray(point))<.003);
    if(!path)continue;
    const fork=new Vector3(...path[1]),bend=new Vector3(...path[2]);
    for(const [start,from,to,up,aim,width] of [
      [0,base,fork,elbow,bend,1.74],[5,elbow,bend,neck,neck,1.55]
    ]){
      rotation.setFromUnitVectors(up.clone().sub(from).normalize(),aim.clone().sub(to).normalize());
      for(let i=start;i<start+5;i++){
        const j=twig[i];
        p.fromBufferAttribute(position,j).sub(from).applyQuaternion(rotation).multiplyScalar(width).add(to);
        position.setXYZ(j,p.x,p.y,p.z);
        p.fromBufferAttribute(normal,j).applyQuaternion(rotation);
        normal.setXYZ(j,p.x,p.y,p.z);
      }
    }
  }
}

// A few outer sprays in the broadleaf scans have a gap wider than
// their visible leaves on every side. Find small, disconnected groups
// in 3D and tuck them into the nearest continuous bough. Translating
// the entire group preserves its folds, pigment and relative spacing.
export function nestBroadleafSprays(position,parts,plane){
  const gap=plane?.53:.47;
  const point=new Vector3();
  const shoots=parts.map(part=>{
    const lo=new Vector3(Infinity,Infinity,Infinity),hi=new Vector3(-Infinity,-Infinity,-Infinity);
    for(const i of part){
      point.fromBufferAttribute(position,i);
      lo.min(point);hi.max(point);
    }
    return {part,centre:lo.lerp(hi,.5)};
  }).sort((a,b)=>a.centre.x-b.centre.x);
  const parent=shoots.map((_,i)=>i);
  function root(i){
    while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}
    return i;
  }
  for(let i=0;i<shoots.length;i++){
    const a=shoots[i].centre;
    for(let j=i-1;j>=0;j--){
      const b=shoots[j].centre;
      if(a.x-b.x>gap)break;
      if(a.distanceToSquared(b)<gap*gap)parent[root(i)]=root(j);
    }
  }
  const clusters=new Map();
  shoots.forEach((shoot,i)=>{
    const key=root(i);
    if(!clusters.has(key))clusters.set(key,[]);
    clusters.get(key).push(shoot);
  });
  const branches=[...clusters.values()].filter(group=>group.length>3).flat();
  for(const group of clusters.values()){
    if(group.length>3)continue;
    let distance=Infinity;
    for(const {centre} of group)for(const branch of branches){
      const d=centre.distanceToSquared(branch.centre);
      if(d<distance){
        distance=d;
        point.subVectors(branch.centre,centre);
      }
    }
    if(distance>1)continue;
    point.multiplyScalar(1-.14/Math.sqrt(distance));
    for(const {part} of group)for(const i of part){
      position.setXYZ(i,position.getX(i)+point.x,position.getY(i)+point.y,position.getZ(i)+point.z);
    }
  }
}

export function distantTrunk(bark, crown, species) {
  const pos=[], uv=[], normals=[], index=[];
  const height=crown.max.y-crown.min.y;
  const rx=(crown.max.x-crown.min.x)/2, rz=(crown.max.z-crown.min.z)/2;
  const wide=(rx+rz)/2;
  const cx=crown.min.x+rx, cz=crown.min.z+rz;
  const cypress=height>wide*2.4;
  const r=cypress ? .23 : Math.min(.53, .235+.045*wide);
  const base=[0,Math.min(-.95,bark.min.y),0];
  const fork=[cx*.25+.077,Math.max(.86,crown.min.y*.68),cz*.25-.053];
  const tip=[cx,crown.min.y+height*.49,cz];

  function loft(points,radii,sides,phase) {
    const first=pos.length/3;
    for(let j=0;j<points.length;j++) {
      const [x,y,z]=points[j];
      const before=points[Math.max(j-1,0)],after=points[Math.min(j+1,points.length-1)];
      const deltaY=after[1]-before[1];
      const slope=(radii[Math.max(0,j-1)]-radii[Math.min(j+1,radii.length-1)])/deltaY;
      for(let i=0;i<=sides;i++){
        const theta=2*Math.PI*i/sides+phase;
        const u=Math.cos(theta),v=Math.sin(theta);
        const ny=slope-(u*(after[0]-before[0])+v*(after[2]-before[2]))/deltaY;
        const n=Math.hypot(1,ny);
        pos.push(x+u*radii[j],y,z+v*radii[j]);
        normals.push(u/n,ny/n,v/n);
        uv.push(i/sides,y*.38);
        if(j&&i) {
          const a=first+(j-1)*(sides+1)+i-1,b=a+1,c=a+sides+1,d=c+1;
          index.push(a,d,b,a,c,d);
        }
      }
    }
  }
  const stem=stems[species];
  if(stem){
    const {spine,arms}=stem;
    const foot=Math.min(.52,spine[0][3]*1.42);
    loft([base,...spine],[foot,...spine.map(p=>p[3])],4,.47);
    for(const arm of arms){
      const junction=spine.at(-2);
      const phase=Math.atan2(arm[2]-junction[2],arm[0]-junction[0]);
      loft([junction,arm],[arm[3],arm[3]*.24],3,phase);
    }
  }else if(cypress)loft([base,tip],[r,.08],6,0);
  else {
    loft([base,fork,tip],[r,r*.56,r*.17],5,.2);
    // The outer sprays need visible support under the open parasol of
    // a pine. Forks climb into, rather than stopping at, the lower leaves.
    for(const angle of [.84,3.47]){
      const bough=[cx+rx*.44*Math.cos(angle),crown.min.y+height*.34,cz+rz*.44*Math.sin(angle)];
      loft([fork,bough],[r*.43,r*.092],3,angle);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new Float32BufferAttribute(normals,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(index);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

// Keep one fixed index buffer for secondary bark at all viewing distances.
// The root flare, silhouette extrema and bark seams are retained. Reuse
// the original attributes so branch colour, UVs and gusts stay in register.
// Neither the hero trees nor the shadow-casting canopy pass through here.
const ready = MeshoptSimplifier.supported && MeshoptSimplifier.ready.then(()=>true,()=>false);

export async function secondaryBark(geometry) {
  const {position,normal}=geometry.attributes;
  if(!(await ready)||!geometry.index||geometry.index.count<3000||
    !(position.array instanceof Float32Array)||!(normal?.array instanceof Float32Array))return geometry;
  try {
    const keep=new Uint8Array(position.count);
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox;
    for(let i=0;i<keep.length;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(y<=1.5||x===min.x||x===max.x||y===max.y||z===min.z||z===max.z)keep[i]=1;
    }
    const indices=geometry.index.array;
    // The lofted olives have a continuous cylindrical chart. Using only
    // normals can collapse three successive bends onto a single U,
    // stretching one column of the bark plate across the whole face.
    const chart=geometry.userData.longitudinalBark&&geometry.attributes.uv;
    const detail=chart||normal;
    // Three corners on one column of the chart would smear it over a face. That
    // happens to a single sliver at some weights and not at the next.
    const smeared=list=>{
      if(!chart)return false;
      for(let i=0;i<list.length;i+=3){
        const a=chart.getX(list[i]),b=chart.getX(list[i+1]),c=chart.getX(list[i+2]);
        if(Math.max(a,b,c)-Math.min(a,b,c)<=.001)return true;
      }
      return false;
    };
    let simplified=null;
    for(const weight of chart?[.75,.9,1.1,.6,1.3,.5,1.6,2]:[0]){
      const [list,error]=MeshoptSimplifier.simplifyWithAttributes(
        indices,position.array,3,detail.array,detail.itemSize,chart?[weight,weight]:[.003,.003,.003],keep,
        3*Math.floor(indices.length*.32/3),.012,['ErrorAbsolute']);
      if(!list.length||list.length>=indices.length||error>.0121||smeared(list))continue;
      simplified=list;break;
    }
    if(!simplified)return geometry;
    const result=new BufferGeometry();
    for(const [key,attribute] of Object.entries(geometry.attributes))result.setAttribute(key,attribute);
    result.setIndex(new BufferAttribute(simplified,1));
    result.boundingBox=geometry.boundingBox.clone();
    if(geometry.boundingSphere)result.boundingSphere=geometry.boundingSphere.clone();
    return result;
  } catch(error) {
    console.warn('Using the original tree bark',error);
    return geometry;
  }
}

// Interpretive stonework for the upper sanctuary. Keep the surveyed
// centres and the walking surfaces in summit-paving.js.
import {Matrix4,ShapeUtils,Vector2,Vector3} from 'three';
import {MeshBuilder,box,triOut} from './geom.js';
import {mouldedBlock} from '../sculpt/props.js';
import {mitres} from '../city/peripatos-route.js';
import {porosHalfWidth} from './promachos-podium.js';

export function summitPlatform({w,d}){
  const bed=new MeshBuilder(),steps=new MeshBuilder();
  function course(m,width,depth,lo,hi,rows){
    const dz=depth/rows.length;
    for(const [r,count] of rows.entries()){
      const z=-depth/2+dz*r,dx=width/count;
      for(let i=0;i<count;i++){
        const x=-width/2+dx*i;
        box(m,[x,lo,z],[x+dx,hi,z+dz],.004);
      }
    }
  }
  // The buried footing carries a header course. Stagger its joints
  // with the marble above, without introducing gaps at the beds.
  box(bed,[-w/2-.10,-1.68,-d/2-.10],[w/2+.10,-.22,d/2+.10]);
  course(bed,w+.24,d+.24,-.22,.12,[4,3,4]);
  course(steps,w-.55,d-.55,.12,.42,[3,4,3]);
  steps.merge(mouldedBlock([
    [.047,.42],[.047,.446],[.039,.452],[.023,.458],[.006,.469],
    [0,.478],[0,.649],[.006,.658],[.016,.665],[.03,.67],
    [.034,.68],[.047,.685],[.047,.724],[.041,.73],
  ],(w-1.25)/2-.047,(d-1.25)/2-.047));
  return {bed:bed.geometry(),steps:steps.geometry()};
}

// A corner in the way requires trapezoidal flags. The two triangles
// retain the same block coordinates for grime, wear and the quarry
// tint. Only their outer edges have a bevel. There is no diagonal seam.
function halfFlag(){
  const m=new MeshBuilder();
  const a=[-.496,0,-.496],b=[.496,0,-.496],c=[.496,0,.496];
  m.triP(a,c,b);
  const p=[-.5,-.006,-.5],q=[.5,-.006,-.5],r=[.5,-.006,.5];
  m.quadP(a,b,q,p);
  m.quadP(b,c,r,q);
  for(const [u,v] of [[p,q],[q,r]]){
    m.quadP(u,v,[v[0],-.78,v[2]],[u[0],-.78,u[2]]);
  }
  return m.geometry();
}

function triangleFrame(a,b,c,centre,sign){
  const x=b.clone().sub(a).multiplyScalar(sign);
  const z=c.clone().sub(b).multiplyScalar(sign);
  const y=z.clone().cross(x).normalize();
  return new Matrix4().makeBasis(x,y,z).setPosition(centre);
}

// Both profiles are measured above the living rock. The invert must
// stay above the terrain triangles and below the dressed lips.
function stoneStrip(outline){
  const m=new MeshBuilder();
  const ends=ShapeUtils.triangulateShape(outline.map(([d,y])=>new Vector2(d,y)),[]);
  return {
    add(point,l,r,side){
      const ring=t=>outline.map(([d,h])=>point(t,side+d,h).toArray());
      const a=ring(l),b=ring(r);
      const dx=b[0][0]-a[0][0],dz=b[0][2]-a[0][2];
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length;
        m.quadP(a[i],a[j],b[j],b[i]);
      }
      for(const [i,j,k] of ends){
        triOut(m,a[i],a[j],a[k],[-dx,0,-dz]);
        triOut(m,b[i],b[j],b[k],[dx,0,dz]);
      }
    },
    geometry:()=>m.geometry(),
  };
}

export function processionalWay(spine,court,ground){
  // Share the bisector cuts between all three lanes, channels and kerbs.
  const sections=mitres(spine,0).map(([x,z,nx,nz])=>({x,z,nx,nz}));
  const kerb=stoneStrip([
    [-.237,-.69],[-.237,.169],[-.221,.186],[-.207,.19],
    [.217,.19],[.237,.171],[.237,-.69],
  ]);
  const gutter=stoneStrip([
    [-.155,-.6],[-.155,.141],[-.148,.149],[-.119,.149],
    [-.109,.141],[-.085,.107],[-.062,.091],[-.03,.079],[0,.076],
    [.03,.079],[.062,.091],[.085,.107],[.109,.141],[.119,.149],
    [.148,.149],[.155,.141],[.155,-.6],
  ]);
  const first=halfFlag(),second=first.clone().rotateY(Math.PI);
  const left=[],right=[],centres=[],bed=new MeshBuilder();
  function flag(p,q,u,v){
    const centre=p.clone().lerp(u,.5);
    left.push(triangleFrame(p,q,u,centre,1));
    right.push(triangleFrame(u,v,p,centre,-1));
    centres.push(centre);
  }
  // A closed bedding surface below the narrow joints keeps feet from
  // dropping to the underlying rock between adjacent instances.
  function slab(point,x0,x1,z0,z1,h){
    bed.quadP(point(x0,z0,h).toArray(),point(x0,z1,h).toArray(),
      point(x1,z1,h).toArray(),point(x1,z0,h).toArray());
  }
  // The Promachos court occupies a square of seven 2.60 m bays.
  // Terminate the procession against the two oblique paving edges.
  const ps=Math.sin(court.yaw),pc=Math.cos(court.yaw);
  const across=({x,z})=>(x-court.x)*ps+(z-court.z)*pc;
  const edge=9.1;
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i];
    const entering=Math.abs(across(b))<edge,leaving=Math.abs(across(a))<edge;
    if(entering&&leaving)continue;
    function end(side,start){
      const p={x:a.x+side*a.nx,z:a.z+side*a.nz};
      const q={x:b.x+side*b.nx,z:b.z+side*b.nz};
      if(start&&!leaving)return p;
      if(!start&&!entering)return q;
      const cut=Math.sign(across(start?q:p))*edge;
      const t=(cut-across(p))/(across(q)-across(p));
      return {x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t};
    }
    const from=end(0,true),to=end(0,false);
    const span=Math.hypot(to.x-from.x,to.z-from.z);
    const rows=Math.max(1,Math.round(span/2.2));
    const point=(t,side,h=.25)=>{
      const p=end(side,true),q=end(side,false);
      const x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t;
      return new Vector3(x,ground(x,z)+h,z);
    };
    for(let k=0;k<rows;k++){
      const l=k/rows+.002/span,r=(k+1)/rows-.002/span;
      for(const lane of [-2.2,0,2.2]){
        flag(point(l,lane-1.098),point(r,lane-1.098),
          point(r,lane+1.098),point(l,lane+1.098));
        slab(point,k/rows,(k+1)/rows,lane-1.10,lane+1.10,.231);
      }
      for(const side of [-1,1]){
        gutter.add(point,l,r,side*3.46);
        kerb.add(point,l,r,side*3.86);
        slab(point,k/rows,(k+1)/rows,side*3.46-.16,side*3.46+.16,.058);
        slab(point,k/rows,(k+1)/rows,side*3.86-.24,side*3.86+.24,.164);
      }
    }
  }

  // Cut the square to the actual poros edge. The transverse dressings
  // meet in alternate directions at the corners of the inner ring.
  function courtPoint(u,v,h=.11){
    const x=court.x+pc*u+ps*v,z=court.z-ps*u+pc*v;
    return new Vector3(x,ground(x,z)+h,z);
  }
  function apron(x0,x1,z0,z1){
    flag(courtPoint(x0+.002,z0+.002),courtPoint(x1-.002,z0+.002),
      courtPoint(x1-.002,z1-.002),courtPoint(x0+.002,z1-.002));
    slab(courtPoint,x0,x1,z0,z1,.092);
  }
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    if(Math.abs(i)<=1&&Math.abs(j)<=1)continue;
    apron(2.6*i-1.3,2.6*i+1.3,2.6*j-1.3,2.6*j+1.3);
  }
  const h=porosHalfWidth;
  for(const sign of [-1,1]){
    const lo=sign===1?h:-3.9,hi=sign===1?3.9:-h;
    for(let j=0;j<3;j++){
      apron(2.6*j-3.9,2.6*j-1.3,lo,hi);
      apron(lo,hi,h*(2*j/3-1),h*(2*(j+1)/3-1));
    }
  }
  return {first,second,left,right,centres,bed:bed.geometry(),
    kerb:kerb.geometry(),gutter:gutter.geometry()};
}

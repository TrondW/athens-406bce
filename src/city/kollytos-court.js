// One inferred household, not a numbered excavation. See
// docs/coordination/KOLLYTOS-COURT.md and docs/DOMESTIC_MATERIALS.md.
import {MeshBuilder} from '../arch/geom.js';
import {paint,paintedMesh} from './household-objects.js';
import {householdLifeModel} from './household-life.js';

export const courtId='lot--2152-3035';
export const courtFloor=.719;
export const quern=[-4.36,-1.42];
export const courtRoute=[[-3.05,-1.42],[0,-1.42],[0,-6.35],[-3.52,-6.35],[-3.52,-8.5]];

// Local rectangles [left, right, back, front, bottom, top]. The same
// two returns that carry the upper wing screen the court from passers-by.
const rear=[
  [-8,-4.32,-8.5,-4.15,.60,3.16],
  [-4.32,-.80,-5.60,-4.15,.60,3.16],
  [-2.72,.80,-8.5,-7.10,.60,3.16],
  [.80,8,-8.5,-4.15,.60,3.16],
  [-8,8,-8.5,-4.15,3.16,8],
];
export function courtPoint(p,u,v){
  const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
  return [p.x+c*u*p.scaleX+s*v*p.scaleZ,p.z-s*u*p.scaleX+c*v*p.scaleZ];
}

export function courtBlocks(p){
  const [u,v]=quern;
  const blocks=[...rear,
    [-8,8,5.25,8.5,.6,5.2],[-8,-5.335,-4.30,5.40,.6,5.1],[5.335,8,-4.30,5.40,.6,5.1],
    [-3.522,-3.092,.335,.765,.68,3.34],
    [u-.55/p.scaleX,u+.55/p.scaleX,v-.55/p.scaleZ,v+.55/p.scaleZ,.70,1.11]
  ];
  for(const [x,z,d,w,h] of [[-3.52,-8.5,-1,1.40,2.24],[0,-4.15,1,1.55,2.35]]){
    for(const side of [-1,1]){
      const j=x+side*(w/2+.02);
      blocks.push([j-.055,j+.055,z+d*.08-.08,z+d*.08+.08,.725,.74+h]);
      const leaf=x+side*(w/2+.003);
      blocks.push([leaf-.058,leaf+.058,z-d*w*.25-w*.25,z-d*w*.25+w*.25,.725,.72+h]);
    }
    blocks.push([x-w/2-.22,x+w/2+.22,z+d*.11-.12,z+d*.11+.12,.69+h,3.16]);
  }
  return blocks.map(([l,r,b,f,y,t])=>{
    const [cx,cz]=courtPoint(p,(l+r)/2,(b+f)/2);
    return {cx,cz,halfW:(r-l)*p.scaleX/2,halfD:(f-b)*p.scaleZ/2,rotY:p.rotY,
      minY:p.y+y*p.scaleY,maxY:p.y+t*p.scaleY};
  });
}

export function fitRearWing(walls,socles,wood,box){
  for(const [l,r,b,f,y,t] of rear){
    walls.push(box(r-l,t-y,f-b,(l+r)/2,(t+y)/2,(b+f)/2));
  }
  // Low rubble beds on the four passage walls. Extend each bed slightly
  // beyond its plaster and keep the street sill free.
  for(const [l,r,b,f] of rear.slice(0,4)){
    socles.push(box(r-l+.034,.20,f-b-.012,(l+r)/2,.793,(b+f)/2));
    socles.at(-1).userData.houseCourses=[0];
  }
  // Narrow boards spanning the cross passage beneath the upper room.
  for(let j=0;j<17;j++){
    const u=-4.32+(j+.5)*5.12/17;
    wood.push(box(5.12/17-.005,.055,1.54,u,3.14,-6.35));
  }
}

export function openLeaves(wood,box,x,z,s,w,h){
  // Each half folds back against its own reveal. Allow the uneven joint
  // at the sill, place battens on the inside, and seat pivots in the stone.
  for(const side of [-1,1]){
    const u=x+side*(w/2+.003),height=h-.088,depth=w/2-.04;
    for(let j=0;j<4;j++)wood.push(box(.055,height,depth/4-.004,u,.742+height/2,z-s*(.022+(j+.5)*depth/4)));
    for(const f of [.26,.72]){
      const v=z-s*(.022+depth/2);
      wood.push(box(.03,.087,depth-.016,u-side*.04,.742+f*height,v));
    }
    wood.push(box(.061,h-.03,.065,u,.725+(h-.03)/2,z-s*.035));
  }
}

export function dressCourt(root,p){
  // A continuous rolled-earth finish with a slightly lighter tread.
  // Clip at the threshold. The raised stone itself supplies the last step.
  const m=new MeshBuilder();
  function panel(x0,x1,z0,z1){
    const n=Math.ceil((x1-x0)*3),k=Math.ceil((z1-z0)*3),rows=[];
    for(let j=0;j<=k;j++){
      const row=[];
      for(let i=0;i<=n;i++){
        const x=x0+i*(x1-x0)/n,z=z0+j*(z1-z0)/k;
        let d=Infinity;
        for(let t=1;t<courtRoute.length;t++){
          const [a,b]=courtRoute[t-1],[c,e]=courtRoute[t];
          const q=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(e-b))/((c-a)**2+(e-b)**2)));
          d=Math.min(d,Math.hypot(x-a-q*(c-a),z-b-q*(e-b)));
        }
        const gain=.94+.12*Math.exp(-2*d*d)+.035*Math.sin(x*3+z*5)+.032*Math.sin(34*x-z*23);
        row.push(m.v(x,courtFloor,z,0,1,0,paint(0xb59470,gain)));
        if(i&&j)m.q(rows[j-1][i-1],row[i-1],row[i],rows[j-1][i]);
      }
      rows.push(row);
    }
  }
  panel(-5.35,5.35,-4.15,5.26);
  panel(-4.34,.82,-8.5,-4.15);
  const finish=paintedMesh(m,'neighborhoods:kollytos-clay');
  finish.position.set(p.x,p.y,p.z);
  finish.rotation.y=p.rotY;
  finish.scale.set(p.scaleX,p.scaleY,p.scaleZ);
  finish.userData.walkable=true;finish.userData.tread='clay';
  finish.castShadow=false;
  root.add(finish);
  // Keep portable objects at their actual model scale, under the cloth
  // awning and off the route between the rear entrance and the open court.
  const tools=householdLifeModel('bake'),[x,z]=courtPoint(p,...quern);
  tools.name='neighborhoods:kollytos-quern';
  tools.position.set(x,p.y+p.scaleY*courtFloor,z);
  tools.rotation.y=p.rotY+Math.PI/2;
  tools.userData.streetDetailMaxDist=35;
  root.add(tools);
}

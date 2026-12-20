// Site-local metres. The orchestra opens toward +Z, south-southeast.
// Shared by the DEM sculpt, collision, optional spectators and meshes.
const bowlCenterZ=4,aStart=Math.PI*.06,aEnd=Math.PI*.94,tierSpan=aEnd-aStart;
const aisleFracs=[.14,.32,.50,.68,.86];
const half=.18*tierSpan,cos=Math.cos(half);
const axes=aisleFracs.map(f=>aStart+f*tierSpan);
const halfStair=.705,orchestraY=.225;

// The side approaches and stage share the inner edge of the retaining
// wall. The collision boxes also use these dimensions.
export const dionysosTerrace=Object.freeze({
  half:16.8,front:10.5,rear:26.25,base:-6,sideThickness:.41,endOverlap:.17,
});

// Radius is measured on the mitre between two straight banks. At a
// bank's midpoint each course is nearer the orchestra by a factor cos(h).
export function dionysosSeatingPlan(){
  const tiers=[];
  let r=11.55,y=.76;
  function add(idx,kind,depth){
    if(idx)y+=.635;
    tiers.push({idx,kind,rInner:r,rMid:r+depth/2,depth,seatTopY:y,yTop:y-(idx ? .15 : .18)});
    r+=depth;
  }
  add(0,'proedria',.96);
  for(let i=1;i<=7;i++)add(i,'lower',.99);
  const diazoma={rInner:r,rMid:r+.68,rOuter:r+1.36,yFloor:y,parapetTopY:y};
  r=diazoma.rOuter;
  for(let i=9;i<=17;i++)add(i,'upper',.99);
  const rows=tiers.slice();
  rows.splice(8,0,{idx:8,kind:'landing',rInner:diazoma.rInner,
    rMid:diazoma.rMid,depth:1.36,seatTopY:diazoma.yFloor});
  // Leave room on the far side of the last tread for a full stride
  // before the capsule meets the rail.
  rows.push({idx:18,kind:'landing',rInner:r,rMid:r+.45,depth:.9,seatTopY:y});
  r+=.9;
  // Keep optional spectator placement in the same coordinate frame as
  // the seating. An observer sits 26 cm forward of the old radial centre.
  const bankScale=a=>{
    const mid=a<axes[1]?axes[0]:a<axes[3]?axes[2]:axes[4];
    return cos/Math.cos(a-mid);
  };
  const curvOff=(a,i)=>{
    const r=rows[i].rMid-(rows[i].kind==='landing'?0:.26);
    return r*(bankScale(a)-1);
  };
  // The second of three treads is centred on the row in each bank.
  // Measure the aisle margin in metres so the first rows retain room
  // for a shoulder even where the flights converge.
  const stairRadius=(a,tier)=>tier.rMid*bankScale(a);
  const seatFits=(a,tier)=>{
    const r=(tier.rMid-.26)*bankScale(a);
    return axes.every(axis=>Math.abs(r*Math.sin(a-axis))>halfStair+.27);
  };
  // A plain timber handrail follows each exposed drop. Endpoints include
  // the rail height. Collision uses the same plan and footprint as the mesh.
  const rails=[];
  function point(a,radius,level,inset=0){
    return [radius*Math.cos(a)+inset*Math.sin(a),level+.91,
      bowlCenterZ-radius*Math.sin(a)+inset*Math.cos(a)];
  }
  function rail(start,end,terminal=false){
    const [x,y,z]=start,dx=end[0]-x,dz=end[2]-z;
    rails.push({terminal,x:x+dx/2,z:z+dz/2,length:Math.hypot(dx,dz),
      yaw:Math.atan2(-dz,dx),from:y,to:end[1]});
  }
  const ends=[axes[0]-half,axes[1],axes[3],axes[4]+half];
  const rim=ends.map(a=>point(a,r-.124,y));
  for(let i=0;i<3;i++)rail(rim[i],rim[i+1],i===2);
  for(const i of [0,3]){
    const edge=(radius,level)=>point(ends[i],radius,level,i===0?-.123:.123);
    const lo=edge(rows[1].rInner+.09,rows[1].seatTopY);
    const mid=edge(rows[7].rMid,rows[7].seatTopY);
    const high=edge(diazoma.rOuter,diazoma.yFloor);
    rail(lo,mid);
    rail(mid,high);
    rail(high,rim[i]);
  }
  return {rails,aStart,aEnd,tierSpan,bowlCenterZ,aisleFracs,curvOff,stairRadius,seatFits,tiers,diazoma,rows,
    rimR:r,rimY:y,axes,cos,halfStair,orchestraY,half};
}

// Perpendicular run from the orchestra centre to the nearest of the
// three seating banks. Coarse terrain triangles need a small flat apron
// beyond the stone seats before they can rise under the wooden trestles.
const axisX=Math.cos(axes[0]),axisZ=Math.sin(axes[0]);
export function dionysosSlopeHeight(x,z){
  const uphill=bowlCenterZ-z;
  const run=Math.max(uphill,Math.abs(x)*axisX+uphill*axisZ);
  return Math.min(9.55,Math.max(0,run-14.15)*.801);
}

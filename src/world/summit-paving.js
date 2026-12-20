// Both the slab instances and the sparse growth in their joints use this
// layout. All coordinates stay in metres relative to the Acropolis origin.
import {Quaternion,Vector3} from 'three';
import {MONUMENTS_406BCE as monuments} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {courtBlock} from '../city/court-courses.js';
import {distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {summitLocal,westBay} from './parthenon-axis.js';
import {courtBounds} from './summit-contact.js';
import {heightAt as terrain,normalAt as terrainNormal} from './athens_heightfield.js';

export const westCourt=(x,z)=>x>=-116 && x<=-35 && z>=-29 && z<=3;
export const northCourt=(x,z,pad=0)=>x>=-112+pad && x<=-40-pad && z>=-48+pad && z<=-36-pad;
export const votivePlatforms=[
  {x:-40,z:-41,w:4,d:2.8,yaw:-.04},
  {x:10,z:-41.5,w:4.4,d:3,yaw:-.10},
];
export const spine=[
  [-131,-24],[-116,-26],[-102,-29],[-86,-34],[-68,-34],[-48,-32],
  [-26,-34],[-4,-36],[18,-34],[34,-22],[36,-6],
];
export const rockStepFlights=[
  // Keep the substructure footprints clear of fixtures and growth.
  // The first two runs lie entirely under the dressed paving.
  {x0:-124,z0:-25,dx:.98,dz:-.18,count:7,w:6.4,covered:true},
  {x0:-78,z0:-34,dx:1,dz:.02,count:5,w:6.8,covered:true},
  {x0:-56,z0:-21,dx:.92,dz:.38,count:6,w:4.8},
];
const distanceToWay=(x,z)=>distToPolylineWithTangent(x,z,spine).dist;
export const [promX,promZ]=monuments.athena_promachos.enu;
export const promYaw=bearingToRotY(monuments.athena_promachos.bearingDeg);
const pc=Math.cos(promYaw),ps=Math.sin(promYaw);
export function inPromachosCourt(x,z,pad=.35){
  const dx=x-promX,dz=z-promZ;
  return Math.abs(dx*pc-dz*ps)<9.1+pad && Math.abs(dx*ps+dz*pc)<9.1+pad;
}

export const courtSink=.345;
export function* summitCourses(contact,heightAt=terrain,normalAt=terrainNormal){
  const p=monuments.parthenon;
  yield* courses(p,0,48,-16,16,-p.L*.5-3.25+.90,westCourt);
  // The belt south of the Erechtheion is on its negative local X side.
  for(const slab of courses(monuments.erechtheion,5,57,-18,-2,.90,northCourt)){
    if(fitsEdge(slab,northCourt,contact?.image,heightAt,normalAt))yield slab;
  }
  // The rotated west grid runs out along the Brauron approach. Finish
  // each row as far as the curb allows, after the established two courts
  // so the weathering sequence of all existing stones stays unchanged.
  for(const slab of courses(p,27,48,17,20,-p.L*.5-3.25+.90,westCourt)){
    if(fitsEdge(slab,westCourt,contact?.image,heightAt,normalAt))yield slab;
  }
}

// The projection is built from low sculpture courses before batching. Keep
// the faces of new stones away from their footprints, including the curved
// exedra. Check all covered texels, so even a thin stele is picked up.
function coversFooting({data,width,height},x,z,rx,rz){
  const u=width/courtBounds.width,v=height/courtBounds.depth;
  const i0=Math.floor((x-rx-courtBounds.x)*u),i1=Math.floor((x+rx-courtBounds.x)*u);
  const j0=Math.floor((z-rz-courtBounds.z)*v),j1=Math.floor((z+rz-courtBounds.z)*v);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(data[j*width+i]>30)return true;
  return false;
}

function fitsEdge(slab,inBounds,image,heightAt,normalAt){
  const {x,z,width,depth,yaw}=slab;
  const c=Math.cos(yaw),s=Math.sin(yaw),radius=.5*Math.hypot(width,depth)+.08;
  // Measure clearance to the outside of the curb and drainage channels,
  // including the lateral displacement of the lip on the slope.
  if(distanceToWay(x,z)<4.15+radius||inPromachosCourt(x,z,radius))return false;
  if(votivePlatforms.some(p=>Math.abs(x-p.x)<p.w*.5+.2+radius && Math.abs(z-p.z)<p.d*.5+.2+radius))return false;
  const n=new Vector3(...normalAt(x,z,2.5)).normalize();
  if(n.y<.988)return false;
  const slope=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),n);
  const base=heightAt(x,z)-courtSink;
  let rx=0,rz=0;
  for(const u of [-width*.5,width*.5])for(const v of [-depth*.5,depth*.5]){
    const lip=new Vector3(u*c+v*s,.39,v*c-u*s).applyQuaternion(slope);
    const clearance=base+lip.y-heightAt(x+lip.x,z+lip.z);
    if(!inBounds(x+lip.x,z+lip.z,.02)||clearance<.032||clearance>.074)return false;
    rx=Math.max(rx,Math.abs(lip.x));
    rz=Math.max(rz,Math.abs(lip.z));
  }
  return !image||!coversFooting(image,x,z,rx+.06,rz+.06);
}

function* courses(spec,start,stop,first,last,zBase,inBounds){
  const yaw=bearingToRotY(spec.bearingDeg),c=Math.cos(yaw),s=Math.sin(yaw);
  for(let row=start;row<stop;row++){
    const lz=zBase-(row+.5)*1.80;
    for(let col=first;col<=last;col++){
      // Keep border exclusions at the nominal centres, before the cut.
      const lx=col*2.40+(row&1)*1.20;
      const wx=spec.enu[0]+lx*c+lz*s,wz=spec.enu[1]-lx*s+lz*c;
      if(!inBounds(wx,wz)||distanceToWay(wx,wz)<4.15||inPromachosCourt(wx,wz,.15))continue;
      const block=courtBlock(row,col);
      const x=block.x-1.20,z=zBase+block.z;
      yield {...block,x:spec.enu[0]+x*c+z*s,z:spec.enu[1]-x*s+z*c,yaw,row,col};
    }
  }
}

// The top of a slab moves a few centimetres sideways on a slope. Rotate
// the bearing at each end of a joint exactly as pushSlab rotates the stone.
// The half-turn changes only the chipped corners, not the bed axes.
export function courtGrowth(seeds,heightAt,normalAt,blocked){
  const up=new Vector3(0,1,0),tufts=[];
  function clear(x,z){
    if(distanceToWay(x,z)<4.8||inPromachosCourt(x,z,.75)||blocked(x,z))return false;
    if(Math.abs(summitLocal(x,z)[0]-westBay)<2.8)return false;
    // Flora is seeded before the sculpture contact map exists. Keep growth
    // clear of the exedra and the honorific column beside the east platform.
    if(northCourt(x,z)&&(x>-50||Math.hypot(x+74,z+44)<4))return false;
    return !rockStepFlights.some(({x0,z0,dx,dz,count,w})=>{
      const norm=Math.hypot(dx,dz),along=((x-x0)*dx+(z-z0)*dz)/norm;
      const across=Math.abs((x-x0)*dz-(z-z0)*dx)/norm;
      return along>-.8 && along<.85*(count-1)*norm+.8 && across<w*.5+.4;
    });
  }
  function edge({x,z,width,yaw},side){
    const slope=new Quaternion().setFromUnitVectors(up,new Vector3(...normalAt(x,z,2.5)).normalize());
    const point=new Vector3(side*width*.5,.39,0).applyAxisAngle(up,yaw).applyQuaternion(slope);
    point.add(new Vector3(x,heightAt(x,z)-courtSink,z));
    return {point,along:new Vector3(0,0,1).applyAxisAngle(up,yaw).applyQuaternion(slope)};
  }
  const slabs=[...summitCourses(null,heightAt,normalAt)],joints=[];
  let previous;
  for(const slab of slabs){
    if(previous && slab.yaw===previous.yaw && slab.row===previous.row && slab.col===previous.col+1){
      const left=edge(previous,1),right=edge(slab,-1);
      if(left.point.distanceTo(right.point)<.018){
        const center=left.point.lerp(right.point,.5);
        const along=left.along.add(right.along).normalize();
        joints.push({center,along,end:slab.depth*.5-.28});
      }
    }
    previous=slab;
  }
  for(const seed of seeds){
    // Bare soil beyond the apron supports the full untrimmed plant.
    if(!slabs.some(s=>(s.x-seed.x)**2+(s.z-seed.z)**2<2.7**2)){
      if(clear(seed.x,seed.z))tufts.push(seed);
      continue;
    }
    let best=1.6**2,root;
    for(const {center,along,end} of joints){
      const dx=seed.x-center.x,dz=seed.z-center.z;
      if(dx*dx+dz*dz>9)continue;
      const t=Math.max(-end,Math.min(end,(dx*along.x+dz*along.z)/(1-along.y*along.y)));
      const point=center.clone().addScaledVector(along,t);
      const {x,z}=point, distance=(x-seed.x)**2+(z-seed.z)**2;
      if(distance>=best||!clear(x,z))continue;
      if(tufts.some(p=>(p.x-x)**2+(p.z-z)**2<.64))continue;
      // The scan spans 1.8 m along X. A few narrow shoots confined to the
      // bevel replace the full roadside clump. Seat the roots in the joint.
      root={...seed,x,y:point.y-.009,z,yaw:Math.atan2(-along.z,along.x),
        tiltX:0,tiltZ:Math.asin(along.y),sx:seed.sx*.26,sy:seed.sy*.345,sz:.021};
      best=distance;
    }
    if(root)tufts.push(root);
  }
  return tufts;
}

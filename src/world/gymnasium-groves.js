// The two routes predate the schools of Plato and Aristotle. Trees are
// grouped for shade, not a proposal for the limits of either gymnasium.
import {declareRole} from '../core/roles.js';
import {DoubleSide,Group,InstancedMesh,MeshStandardMaterial,Object3D} from 'three/webgpu';
import {ANCIENT_ROADS,queryNearestRoad} from '../city/athens_master_plan.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {basinGroves} from './basin-groves.js';
import {atticaGround} from './attica-ground.js';
import {academyRunnel,academyTrees,tombPlanes} from './academy-grove.js';
import {siteTrees} from '../city/lost-sites.js';
import {townTrees} from '../geo/port-town.js';
import {RNG} from '../core/rng.js';
import {oatTussock} from './street-flora.js';
import {filterStaticInstances} from './tree-batches.js';

// Distance along one straight reach outside the gate, then offset
// perpendicular to it. Retain gaps at the towers and all tomb precincts.
const grounds=[
  {route:'lyceum_road',segment:10,start:8,end:186,
    thickets:[[13,-15],[22,12],[37,-11],[50,18],[63,11],[75,-13],[87,19],
      [99,-11],[112,12],[123,-18],[138,12],[153,-12],[166,14],[179,-12]]},
  {route:'demosion_sema',segment:0,start:59,end:208,
    // Leave the two rows of memorials and their entrances clear.
    thickets:[[119,-46],[133,44],[155,-40],[161,49],[178,-44],[197,41]]},
];
function localFrame(route,segment){
  const road=ANCIENT_ROADS.find(r=>r.id===route);
  const [x,z]=road.pts[segment],[u,v]=road.pts[segment+1];
  const length=Math.hypot(u-x,v-z),a=(u-x)/length,b=(v-z)/length;
  return {road,point:(d,o)=>[x+a*d-b*o,z+b*d+a*o]};
}

export function gymnasiumPlanting(surface){
  const trees=[],shrubs=[];
  for(const {route,segment,thickets} of grounds){
    const rnd=new RNG('406-groves-'+route);
    const grove=new RNG('olive-crowns/'+route);
    const {point}=localFrame(route,segment);
    for(const [distance,offset] of thickets){
      const count=rnd.int(2,4);
      for(let i=0;i<count;i++){
        const side=offset+Math.sign(offset)*(i===0?0:rnd.range(3,11));
        const [x,z]=point(distance+(i===0?0:rnd.range(-10,10)),side);
        if(trees.some(t=>Math.hypot(t.x-x,t.z-z)<5.6)||touchesBurialPlot(x,z,3.5))continue;
        // Preserve the footprint and understory draw stream. The first
        // tree of each cluster can use either mature olive silhouette.
        const kind=i===0?grove.pick(['oliveA','oliveB']):rnd.pick(['oliveB','plane','oliveA']);
        const sc=rnd.range(.83,1.20),tint=rnd.range(.83,1.04);
        // Use the same depth of root flare as the adjoining photogrammetry.
        trees.push({route,kind,shade:i===0,x,y:surface(x,z)-.32,z,yaw:rnd.range(0,2*Math.PI),
          tiltX:rnd.range(-.048,.048),tiltZ:rnd.range(-.048,.048),
          sx:sc*rnd.range(.84,1.10),sy:sc,sz:sc*rnd.range(.94,1.13),cr:tint,cg:tint*1.03,cb:tint*.96});
        const angle=rnd.range(0,Math.PI*2);
        for(let j=0;j<3;j++){
          const a=angle+j*.86,d=rnd.range(1.54,3.24);
          const u=x+d*Math.cos(a),v=z+d*Math.sin(a),s=rnd.range(.48,1.08);
          shrubs.push({route,x:u,y:surface(u,v)-.065,z:v,yaw:a,tiltX:0,tiltZ:0,
            sx:s,sy:s*rnd.range(.62,.94),sz:s*.94,cr:tint*1.03,cg:tint,cb:tint*.86});
        }
      }
    }
  }
  // Shade trees of the sanctuaries and exercise grounds, set out one by one.
  for(const {x,z,kind,site} of [...siteTrees(),...townTrees()]){
    const rnd=new RNG('sanctuary-tree/'+trees.length),sc=rnd.range(.86,1.16)*(kind==='plane'?1:.82),tint=rnd.range(.86,1.04);
    trees.push({route:site,kind,shade:false,x,y:surface(x,z)-.3,z,yaw:rnd.range(0,2*Math.PI),tiltX:rnd.range(-.03,.03),tiltZ:rnd.range(-.03,.03),
      sx:sc*rnd.range(.88,1.08),sy:sc,sz:sc*rnd.range(.94,1.1),cr:tint,cg:tint*1.03,cb:tint*.96});
  }
  const outer=basinGroves(surface),grove=academyTrees([...trees,...outer.trees]);
  const tombs=tombPlanes(trees);
  [...grove,...tombs].forEach(({x,z,kind,scale},i)=>{
    const rnd=new RNG('academy-tree/'+i),tint=rnd.range(.86,1.04),sc=scale*(kind==='plane'?1:.92);
    trees.push({route:i<grove.length?'academy':'tomb road',kind,shade:false,x,y:surface(x,z)-.3,z,yaw:rnd.range(0,2*Math.PI),tiltX:rnd.range(-.03,.03),tiltZ:rnd.range(-.03,.03),
      sx:sc*rnd.range(.9,1.1),sy:sc,sz:sc*rnd.range(.94,1.1),cr:tint,cg:tint*1.03,cb:tint*.96});
    // Laurel and myrtle at some feet.
    if(i<grove.length&&rnd.chance(.45)){const a=rnd.range(0,6.283),u=x+2.1*Math.cos(a),v=z+2.1*Math.sin(a),s=rnd.range(.6,1.1);
      shrubs.push({route:'academy',x:u,y:surface(u,v)-.065,z:v,yaw:a,tiltX:0,tiltZ:0,sx:s,sy:s*rnd.range(.65,.95),sz:s*.94,cr:tint,cg:tint*1.04,cb:tint*.9})}
  });
  trees.push(...outer.trees);
  shrubs.push(...outer.shrubs);
  // Neither planting nor its seedlings stand in a road.
  for(let i=shrubs.length-1;i>=0;i--)if(queryNearestRoad(shrubs[i].x,shrubs[i].z).clearance<2.2)shrubs.splice(i,1);
  return {trees,shrubs};
}

// Patchy, dry seed-heads against the kerbs. Batch by road. Keep the
// plant origins under the visible terrain and inside the gravel margin.
export function suburbanVerge(surface){
  const group=new Group(),geo=oatTussock(true),transform=new Object3D();
  const mat=new MeshStandardMaterial({vertexColors:true,roughness:.91,side:DoubleSide});
  mat.name='wild-oat-straw';
  mat.userData.groundFlora=true;
  for(const {route,segment,start,end} of grounds){
    const rnd=new RNG('406-verge-'+route),poses=[];
    const {point,road}=localFrame(route,segment);
    for(const side of [-1,1]){
      let distance=start;
      while(distance<end){
        const clump=rnd.int(3,7);
        const width=rnd.range(.13,1.01),scale=rnd.range(.49,1.03);
        for(let i=0;i<clump;i++){
          const lateral=road.width/2+1.18+width+rnd.range(-.1,.35);
          const [x,z]=point(distance+i*rnd.range(.21,.55),side*lateral);
          if(touchesBurialPlot(x,z,.66))continue;
          const y=surface(x,z),s=scale*rnd.range(.67,1.14);
          transform.position.set(x,y-.024,z);
          transform.rotation.set(rnd.range(-.07,.07),rnd.range(0,Math.PI*2),rnd.range(-.07,.07));
          transform.scale.set(s,s*rnd.range(.68,1.12),s);
          transform.updateMatrix();
          poses.push(transform.matrix.clone());
        }
        distance+=rnd.range(3.2,11.5);
      }
    }
    const mesh=new InstancedMesh(geo,mat,poses.length);
    mesh.name=route+'-verge-oats';
    declareRole(mesh,{front:'none',...(route==='demosion_sema'?{mirrored:false}:{})});
    mesh.receiveShadow=true;
    mesh.userData.castShadow=false;
    mesh.userData.streetDetailMaxDist=125;
    poses.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.computeBoundingSphere();
    filterStaticInstances(mesh,.15,false,58);
    group.add(mesh);
  }
  // The drawn country ground is coarser than the survey. Lay the kerbs in it.
  group.add(academyRunnel((x,z)=>atticaGround(x,z,surface)));
  return group;
}

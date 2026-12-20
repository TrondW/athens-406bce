// The two routes predate the schools of Plato and Aristotle. Trees are
// grouped for shade, not a proposal for the limits of either gymnasium.
import {DoubleSide,Group,InstancedMesh,MeshStandardMaterial,Object3D} from 'three/webgpu';
import {ANCIENT_ROADS} from '../city/athens_master_plan.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {basinGroves} from './basin-groves.js';
import {RNG} from '../core/rng.js';
import {oatTussock} from './street-flora.js';
import {filterStaticInstances} from './tree-batches.js';

// Distance along the first outward reach from the gate, then offset
// perpendicular to it. Retain gaps at the towers and all tomb precincts.
const grounds=[
  {route:'lyceum_road',segment:2,start:18,end:260,
    thickets:[[23,-15],[32,11],[48,-8.7],[61,18],[78,8.8],[89,-12],[103,19],
      [116,-8.2],[132,10],[143,-18],[166,12],[198,-10],[223,14],[248,-10]]},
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
  const outer=basinGroves(surface);
  trees.push(...outer.trees);
  shrubs.push(...outer.shrubs);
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
    mesh.receiveShadow=true;
    mesh.userData.castShadow=false;
    mesh.userData.streetDetailMaxDist=125;
    poses.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.computeBoundingSphere();
    filterStaticInstances(mesh,.15,false,58);
    group.add(mesh);
  }
  return group;
}

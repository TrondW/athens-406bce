// Interpretation of field margins in the basin. Follow the outward
// roads first, then scatter small isolated stands on the gentler ground.
// Use the same olive and plane scans and trunk colliders as the city.
import {ANCIENT_ROADS,LONG_WALLS,distToPolylineWithTangent,queryNearestRoad,
  isCivicOrWaterExcluded} from '../city/athens_master_plan.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {nearFieldPath} from '../city/field-paths.js';
import {nearTilledLand} from './tilled-land.js';
import {RNG} from '../core/rng.js';

const paths=[
  'piraeus_highway','peiraic_road','acharnian_road','lyceum_road',
  'phaleron_road','olympieion_road','demosion_sema','sacred_way',
];
const walls=Object.values(LONG_WALLS);

export function basinGroves(surface){
  const trees=[],shrubs=[];
  function stand(x0,z0,angle,rng,route){
    const count=rng.int(2,5),fertile=rng.chance(.22),size=rng.range(.83,1.09);
    const tx=Math.cos(angle),tz=Math.sin(angle);
    for(let i=0;i<count;i++){
      const along=i===0?0:rng.range(-16,16),out=i===0?0:rng.range(-9,9);
      const x=x0+tx*along-tz*out,z=z0+tz*along+tx*out;
      const extent=Math.max(Math.abs(x),Math.abs(z));
      if(extent<1115||extent>4090||isCivicOrWaterExcluded(x,z,4)||nearFieldPath(x,z,4))continue;
      if(touchesBurialPlot(x,z,4)||queryNearestRoad(x,z).clearance<6||walls.some(w=>distToPolylineWithTangent(x,z,w).dist<13))continue;
      if(trees.some(t=>(x-t.x)**2+(z-t.z)**2<6.25**2))continue;
      const y=surface(x,z);
      if(!Number.isFinite(y)||y<2)continue;
      const slope=Math.hypot(surface(x+1,z)-surface(x-1,z),surface(x,z+1)-surface(x,z-1))*.5;
      if(!(slope<.30))continue;
      const kind=fertile&&i===0?'plane':rng.pick(['oliveA','oliveB']);
      const sc=size*rng.range(.79,1.19),tint=rng.range(.82,1.09);
      trees.push({route,kind,shade:false,x,z,y:y-.32,yaw:rng.range(0,Math.PI*2),
        tiltX:rng.range(-.057,.057),tiltZ:rng.range(-.057,.057),sx:sc*rng.range(.87,1.12),
        sy:sc,sz:sc*rng.range(.92,1.09),cr:tint,cg:tint*1.03,cb:tint*.95});
      // A broken understorey on the sheltered side of selected trees.
      if(i!==0||!rng.chance(.61))continue;
      const s=rng.range(.62,1.27),u=x+tz*2.04,v=z-tx*2.04;
      shrubs.push({route,x:u,y:surface(u,v)-.069,z:v,yaw:angle,tiltX:0,tiltZ:0,
        sx:s,sy:s*rng.range(.59,.87),sz:s*.87,cr:tint*1.08,cg:tint,cb:tint*.91});
    }
  }
  for(const route of paths){
    const rng=new RNG('Attic verge / '+route);
    const {pts,interurban}=ANCIENT_ROADS.find(r=>r.id===route);
    const first=interurban?1:pts.length-1;
    for(let i=first;i<pts.length;i++){
      const [x,z]=pts[i-1],[a,b]=pts[i];
      const len=Math.hypot(a-x,b-z),angle=Math.atan2(b-z,a-x);
      const tx=(a-x)/len,tz=(b-z)/len;
      for(let d=13+rng.range(0,34);d<len;d+=rng.range(38,107)){
        const offset=rng.sign()*rng.range(11,33);
        stand(x+d*tx-tz*offset,z+d*tz+tx*offset,angle,rng,route);
      }
      if(!interurban){
        // Frame the change from kerbed road to open land. Keep the
        // sightline along the road clear through both of these groves.
        for(const side of [-1,1])stand(a+tx*13-tz*side*14,b+tz*13+tx*side*14,angle,rng,route);
      }
    }
  }
  const rng=new RNG('Attic basin / field margins');
  for(let i=0;i<288;i++){
    const x=rng.range(-4000,4000),z=rng.range(-4000,4000);
    if(Math.max(Math.abs(x),Math.abs(z))<1690)continue;
    stand(x,z,rng.range(0,Math.PI*2),rng,'basin');
  }
  // The planted orchards stand here now. Drop, so that no other draw changes.
  return {trees:trees.filter(t=>!nearTilledLand(t.x,t.z)),shrubs:shrubs.filter(t=>!nearTilledLand(t.x,t.z))};
}

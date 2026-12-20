import {RNG} from '../core/rng.js';
import {ANCIENT_STREAMS,CIVIC_EXCLUSIONS,LONG_WALLS,THEMISTOCLEAN_WALL_RING,
  distToPolylineWithTangent,isInsideThemistocleanWall} from '../city/athens_master_plan.js';
import {agraiAbutment} from '../city/agrai.js';
import {insideWorkshop} from '../city/kiln-plots.js';
import {clearSacredWayPlants} from '../city/sacred-way.js';
import {clearCampPlants} from '../city/long-wall-camp.js';
import {agraiApproach,isInsideKerameikosFarmOrKilns,nearItonianOffering} from './field-reserves.js';

const {ilissos,eridanos}=ANCIENT_STREAMS;
const distance=(x,z,pts)=>distToPolylineWithTangent(x,z,pts).dist;

// Taller growth survives in the shelter of scrub and where shrubs trap
// seed downhill of trees. Give each root its own seed so that transplanting
// one tree in a street cannot change the distribution in a distant field.
export function groveUnderstory(trees,shrubs,soil,clearGround){
  const fields=new Map(),brush=[];
  function seed({x,z},tree){
    // Only mature trees shelter summer growth beyond the city fields.
    // Their rooted stands keep a mid-distance silhouette behind the
    // travelling stubble tiles without seeding every outlying shrub.
    const extent=Math.max(Math.abs(x),Math.abs(z));
    if(extent>(tree?3910:1075))return;
    const rng=new RNG('grove/'+x+'/'+z);
    const river=distance(x,z,ilissos.pts),wash=distance(x,z,eridanos.pts);
    // The Eridanos and the burial district cut across the wall trace.
    // Keep existing canal shrubs on either side of the gate, tested
    // against the built wall sections and the actual path footprints.
    const canal=!tree&&wash<16&&x< -650;
    if(!canal&&isInsideThemistocleanWall(x,z))return;
    const moist=river<54||wash<36;
    if(!canal&&!rng.chance(moist ? .94 : tree ? .65 : .73))return;
    // Keep the wall margin, ditches and clear paths as continuous strips.
    if((!canal&&distToPolylineWithTangent(x,z,THEMISTOCLEAN_WALL_RING,true).dist<19)||
       distance(x,z,LONG_WALLS.north)<17||distance(x,z,LONG_WALLS.south)<17)return;
    const exclusions=CIVIC_EXCLUSIONS.filter(p=>Math.abs(x-p.cx)<p.rx+14&&Math.abs(z-p.cz)<p.rz+14);
    function free(u,v){
      if(isInsideKerameikosFarmOrKilns(u,v,2.5)||insideWorkshop(u,v,1)||
         agraiAbutment(u,v,1)||agraiApproach(u,v)||nearItonianOffering(u,v,.9))return false;
      if(exclusions.some(p=>((u-p.cx)/(p.rx+1))**2+((v-p.cz)/(p.rz+1))**2<1))return false;
      if(wash<25&&distance(u,v,eridanos.pts)<(canal?5.3:7))return false;
      if(river<29){
        const d=distance(u,v,ilissos.pts);
        if(d<6.7||(u>470&&u<670&&Math.abs(d-13)<2))return false;
      }
      return true;
    }
    const dx=soil(x-.65,z)-soil(x+.65,z),dz=soil(x,z-.65)-soil(x,z+.65);
    const slope=Math.hypot(dx,dz)/1.3;
    if(!(slope<.47))return;
    const angle=slope>.073?Math.atan2(dz,dx)+rng.range(-.9,.9):rng.random()*Math.PI*2;
    const c=Math.cos(angle),s=Math.sin(angle),reach=rng.range(1.7,4.6);
    const vigor=rng.range(.71,1.37),placeBush=tree&&rng.chance(moist ? .83 : .56);
    const count=tree?rng.int(11,24):rng.int(6,15);
    const green=moist&&rng.chance(.69);
    const tint=green?rng.pick([0x78803f,0x96994e,0x878842]):
      rng.pick([0xc3a460,0xbca35d,0xb59853,0x928340,0xa18a4d]);
    // Each patch follows a bent strip with gaps and a lower fringe.
    const bend=rng.range(-1.2,1.2),side=rng.sign();
    for(let i=0;i<count;i++){
      const woody=placeBush&&(i===0||(i===1&&vigor>1.09));
      const t=woody?(i ? .80 : .22):rng.random()**1.3;
      const across=bend*t*t+side*(i%4===0?-.61:.35)+rng.range(-.86,.86);
      const along=(tree ? .94 : .44)+reach*t+rng.range(-.29,.29);
      const u=x+c*along-s*across,v=z+s*along+c*across;
      if(!free(u,v))continue;
      const y=soil(u,v);
      if(!Number.isFinite(y)||y<=0)continue;
      const yaw=rng.random()*Math.PI*2;
      const size=vigor*rng.range(.74,1.28)*(1-.38*t);
      if(woody){
        const w=.84*size;
        brush.push({x:u,z:v,y:y-.08*w,yaw,sx:w,sy:w*rng.range(.55,1.13),
          sz:w*rng.range(.71,1.26),cr:rng.range(.86,1.14),cg:rng.range(.83,1.1),cb:green?1:.83});
      }else{
        const key=Math.floor(u/224)+'-'+Math.floor(v/224);
        if(!fields.has(key))fields.set(key,[]);
        fields.get(key).push({x:u,y,z:v,yaw,tint,size:size*1.44,
          rise:size*rng.range(.89,1.56),gain:rng.range(.73,1.2),wind:.09});
      }
    }
  }
  for(const group of trees)for(const spot of group)seed(spot,true);
  for(const group of shrubs)for(const spot of group)seed(spot,false);
  // On the exposed banks summer growth also follows the old wash
  // lines above the river. Broken runs climb from the floodplain up
  // to the dry pasture between the widely spaced umbrella pines.
  const drift=new RNG('Ilissos high water');
  for(let i=1;i<5;i++){
    const [x,z]=ilissos.pts[i],[u,v]=ilissos.pts[i+1];
    const length=Math.hypot(u-x,v-z),c=(u-x)/length,s=(v-z)/length;
    for(const sign of [-1,1])for(let d=drift.range(1,7);d<length;d+=drift.range(5,16)){
      const offset=sign*(8+drift.random()**1.6*68);
      const run=drift.int(1,4);
      for(let j=0;j<run;j++){
        const a=d+j*drift.range(1.4,3.2),b=offset+drift.range(-2.2,2.2);
        seed({x:x+a*c-b*s,z:z+a*s+b*c},j===0&&drift.chance(.55));
      }
    }
  }
  function trim(batch,radius){
    clearSacredWayPlants(batch);
    clearCampPlants(batch,radius);
    clearGround(batch,radius,false);
  }
  trim(brush,.82);
  for(const field of fields.values())trim(field,.41);
  return {brush,fields};
}

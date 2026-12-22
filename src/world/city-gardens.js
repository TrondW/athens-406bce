// Patches of open earth between the houses. Use the solved roof, stair,
// wall and lane envelopes, including those over otherwise level soil.
import {RNG} from '../core/rng.js';
import {ANCIENT_ROADS,THEMISTOCLEAN_WALL_RING,distToPolylineWithTangent,roadTrace,roadWidthAt,
  isCivicOrWaterExcluded,isInsideThemistocleanWall} from '../city/athens_master_plan.js';
import {slopeReserve} from '../city/peripatos-route.js';
import {insideWorkshop} from '../city/kiln-plots.js';
import {overlapsStoa} from './stoa-clearance.js';
import {plantingClearance} from './house-clearance.js';
import {heightAt,normalAt,slopeAt} from './athens_heightfield.js';
import {prepareNeighborhoodPlan} from '../city/athens_neighborhoods.js';
import {publicWells} from '../city/civic-fixtures.js';
import {gardenTone,gardenReach,tendingChance} from './garden-season.js';
import {gardenCarry} from './garden-carry.js';
import {publicPlaces} from '../city/public-places.js';

const turn=2*Math.PI;
// Keep the shoulder of Mouseion open towards the Acropolis. For the
// first twenty metres even the low olive crowns reach the skyline.
const mouseionView=[[-465,389],[-330,276]];
const mouseionDescent=[[-465,389],[-450,376]];
// The lane index uses rectangles. End caps can project beyond them at
// a dead end or a junction, so reserve those circles for turning.
const roadEnds=ANCIENT_ROADS.flatMap(road=>{
  const path=roadTrace(road);
  return [path[0],path.at(-1)].map(([x,z])=>({x,z,r2:(roadWidthAt(road,x,z)/2+5)**2}));
});

export function cityGardens(soil,excluded){
  const vacant=plantingClearance(),trees=[],sites=[];
  // Allow for the spread of the whole patch around protected ground.
  // Individual stems are checked against the small plots again below.
  function open(x,z){
    return isInsideThemistocleanWall(x,z)&&vacant(x,z,.66)&&
      !slopeReserve(x,z,4)&&!isCivicOrWaterExcluded(x,z,5)&&
      !roadEnds.some(p=>(x-p.x)**2+(z-p.z)**2<p.r2)&&
      !insideWorkshop(x,z,5)&&!overlapsStoa(x,z,5)&&!excluded(x,z)&&
      distToPolylineWithTangent(x,z,THEMISTOCLEAN_WALL_RING,true).dist>10;
  }
  // Walled orchards in rows, and shade trees on the small squares.
  for(const [i,p] of publicPlaces().trees.entries()){
    const {x,z}=p,rng=new RNG('orchard/'+i),size=p.young?.62:1,width=size*rng.range(.42,.56),height=size*rng.range(.62,.86);
    // Leave the view from the Mouseion open, as below.
    if(excluded(x,z)||!vacant(x,z,1.1,true)||distToPolylineWithTangent(x,z,mouseionView).dist<16)continue;
    trees.push({kind:rng.chance(.3)?'oliveB':'oliveA',x,z,y:soil(x,z)-.19-slopeAt(x,z)*.47,yaw:rng.random()*turn,
      scale:width,sx:width,sy:height,sz:width*rng.range(.85,1),detailReach:Math.max(78,100*height),
      cr:rng.range(.9,1.09),cg:rng.range(1.19,1.46),cb:rng.range(.83,1.09)});
  }
  const sample=new RNG('Athenian garden plots');
  for(let i=0;i<27000;i++){
    const x=sample.range(-945,700),z=sample.range(-875,665);
    if(!open(x,z))continue;
    const grade=slopeAt(x,z);
    if(grade>.36)continue;
    const seed='garden/'+i;
    sites.push({x,z,seed});
    const rng=new RNG(seed+'/olive');
    if(grade>.19||!rng.chance(.31))continue;
    if(distToPolylineWithTangent(x,z,mouseionDescent).dist<4.5)continue;
    // Keep the older clearance for the second planted olive habit.
    const island=rng.chance(.32),width=rng.range(.41,island?.52:.67);
    if(!vacant(x,z,.27+width*(island?5.2:3.65)))continue;
    const height=rng.range(.6,.93);
    trees.push({kind:island?'oliveB':'oliveA',x,z,y:soil(x,z)-.19-grade*.47,
      yaw:rng.random()*turn,scale:width,sx:width,sy:height,sz:width*rng.range(.79,.99),
      detailReach:Math.max(78,100*height),
      cr:rng.range(.9,1.09),cg:rng.range(1.19,1.46),cb:rng.range(.83,1.09)});
  }

  // Apply this after transplanting mature trees so a patch follows its
  // shade. The shaded ground is greener and deeper than the outer fringe.
  function understory(stands,clearGround,fields){
    const brush=[],lavender=[],capers=[];
    // The same neighbourhood fountains as householdPlan, plus the
    // public draw wells. A household water jar is not a water source.
    const layout=prepareNeighborhoodPlan(),carry=gardenCarry(layout,stands);
    const sources=[...publicWells,...layout.placements[11]];
    function tending(x,z,draw){
      let d2=gardenReach*gardenReach,source;
      for(const p of sources){
        const q=(x-p.x)**2+(z-p.z)**2;
        if(q<d2){d2=q;source=p;}
      }
      if(!source)return 0;
      const [nx,ny,nz]=normalAt(x,z);
      const chance=tendingChance(Math.sqrt(d2),Math.hypot(nx,nz)/ny,
        heightAt(x,z)-heightAt(source.x,source.z));
      return draw<chance&&carry(source,x,z).reason!=='clear'?0:chance;
    }
    function patch(x,z,seed,shade){
      // In the shelter of a crown favour the north half of its drip
      // line. Keep a few south-facing outliers and turn open plots freely.
      const rng=new RNG(seed),a=shade?rng.range(-3.58,.44):rng.random()*turn,c=Math.cos(a),s=Math.sin(a);
      const reach=rng.range(1.07,2.19),bend=rng.range(-.77,.77);
      // Retain the seeded plant forms and caper sites. Tall stems can
      // stand dry in August. Their height no longer predicts greenness.
      const vigor=rng.range(.79,1.18),tall=shade||rng.chance(.64);
      const draw=rng.random();
      const {tint,kind}=gardenTone(shade,draw,shade?0:tending(x,z,draw));
      const dry=kind==='straw';
      const bushes=rng.chance(shade?.82:.72)?rng.int(1,3):0;
      const herbs=!shade&&rng.chance(.19);
      const grass=[];
      const count=bushes+(shade?rng.int(15,26):rng.int(7,13));
      for(let i=0;i<count;i++){
        const woody=i<bushes;
        const [u,v]=i===0?[0,0]:rng.disk();
        const along=shade?1.9+u*.88-.65*v*v:u*reach;
        const across=v*(shade?reach:1.15)+bend*u*u;
        const px=x+c*along-s*across,pz=z+s*along+c*across;
        const size=vigor*(1-.39*(u*u+v*v)),yaw=rng.random()*turn;
        const y=soil(px,pz);
        if(!Number.isFinite(y)||y<=0)continue;
        if(woody){
          const w=size*rng.range(.93,1.46)*(herbs?.77:1);
          const gain=rng.range(.88,1.19);
          // A spreading caper can stay in leaf on sunny dry stone.
          // Restrict the new plant to some exposed, uncultivated gaps.
          if(!tall&&!herbs&&i===0&&gain<.98){
            capers.push({x:px,z:pz,y,yaw,size:Math.min(1.15,w),rise:size,
              tint:0xf3ffd9,gain,wind:0});
            continue;
          }
          (herbs?lavender:brush).push({x:px,z:pz,y:y-.08*w,yaw,
            sx:w,sy:w*rng.range(.65,shade?1.23:1.05),sz:w*rng.range(.72,1.03),
            cr:gain*(dry?1.03:.88),cg:gain*(herbs?1.14:dry?1.21:1.38),cb:gain*(herbs?1.09:.84)});
        }else{
          grass.push({x:px,z:pz,y,yaw,tint,wind:.1*bend,gain:rng.range(.77,1.21),
            size:size*rng.range(1.16,1.83),rise:size*rng.range(.62,tall?1.37:1.02)});
        }
      }
      // Clip a handful of stems at a time, before combining patches.
      clearGround(grass,.6,false);
      for(const p of grass){
        const key=Math.floor(p.x/224)+'-'+Math.floor(p.z/224);
        if(!fields.has(key))fields.set(key,[]);
        fields.get(key).push(p);
      }
    }
    for(const {x,z,seed} of sites)patch(x,z,seed,false);
    for(const stand of stands)for(const {x,z} of stand){
      if(open(x,z)&&slopeAt(x,z)<.37)patch(x,z,'canopy/'+x+'/'+z,true);
    }
    // Clip instead of moving stems onto another parcel. Keep the same
    // meadow cells and paired near/distant shrub batches as open Attica.
    clearGround(brush,1.35,false);
    clearGround(lavender,.92,false);
    return {brush,lavender,capers};
  }
  return {trees,understory};
}

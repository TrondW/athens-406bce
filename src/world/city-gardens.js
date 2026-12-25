// Patches of open earth between the houses. Use the solved roof, stair,
// wall and lane envelopes, including those over otherwise level soil.
import {whole} from '../core/in-steps.js';
import {RNG} from '../core/rng.js';
import {ANCIENT_ROADS,THEMISTOCLEAN_WALL_RING,distToPolylineWithTangent,roadTrace,roadWidthAt,
  isCivicOrWaterExcluded,isInsideThemistocleanWall} from '../city/athens_master_plan.js';
import {slopeReserve} from '../city/peripatos-route.js';
import {grandShade} from '../city/grand-plots.js';
import {insideWorkshop} from '../city/kiln-plots.js';
import {overlapsStoa} from './stoa-clearance.js';
import {plantingClearance} from './house-clearance.js';
import {heightAt,normalAt,slopeAt} from './athens_heightfield.js';
import {prepareNeighborhoodPlan} from '../city/athens_neighborhoods.js';
import {publicWells} from '../city/civic-fixtures.js';
import {greenness} from './green-ground.js';
import {gardenTone,gardenReach,tendingChance} from './garden-season.js';
import {gardenCarry} from './garden-carry.js';
import {gardenAt} from './garden-plan.js';
import {publicPlaces} from '../city/public-places.js';
import {cityPlan,contains} from '../city/city-plan.js';
import {orchardKind,waitingTrees} from './shade-planting.js';
import {openGroundTrees,openPlaces} from '../city/open-ground.js';
import {placeAt} from '../city/place-index.js';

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

// The planted trees by wells and gates, for the benches in their shade.
export const restingTrees=[];

/** Is a trunk here before the front of a house, or in the way out of its back
 *  door? A yard tree stands behind the house or beside it, never between the
 *  street and the wall with its door and windows. */
export function hidesFront(){
  const grid=new Map(),cell=16,key=(x,z)=>(Math.floor(x/cell)+4e4)*8e4+Math.floor(z/cell)+4e4;
  for(const l of prepareNeighborhoodPlan().landings){const k=key(l.x,l.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(l)}
  return (x,z,crown=0,deep=7)=>{
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const l of grid.get(key(x+i*cell,z+j*cell))??[]){
      const s=Math.sin(l.rotY),c=Math.cos(l.rotY),out=(x-l.x)*s+(z-l.z)*c,along=Math.abs((x-l.x)*c-(z-l.z)*s);
      if(out>-1.4&&out<deep&&along<(l.front?4.2:1.2)+crown*.6)return true;
    }
    return false;
  };
}
export function* gardenSteps(soil,excluded){
  yield;
  restingTrees.length=0;
  const blocked=hidesFront();
  yield;
  const vacant=plantingClearance(),trees=[],sites=[];
  // Allow for the spread of the whole patch around protected ground.
  // Individual stems are checked against the small plots again below.
  function open(x,z){
    return isInsideThemistocleanWall(x,z)&&!gardenAt(x,z,3.2)&&vacant(x,z,.66)&&
      !slopeReserve(x,z,4)&&!isCivicOrWaterExcluded(x,z,5)&&
      !roadEnds.some(p=>(x-p.x)**2+(z-p.z)**2<p.r2)&&
      !insideWorkshop(x,z,5)&&!overlapsStoa(x,z,5)&&!excluded(x,z)&&
      distToPolylineWithTangent(x,z,THEMISTOCLEAN_WALL_RING,true).dist>10;
  }
  // Walled orchards in rows, and shade trees on the small squares.
  yield;
  for(const [i,p] of publicPlaces().trees.entries()){
    const {x,z}=p,rng=new RNG('orchard/'+i),size=p.young?.62:1,width=size*rng.range(.42,.56),height=size*rng.range(.62,.86);
    // Leave the view from the Mouseion open, as below.
    yield;
    if(excluded(x,z)||grandShade(x,z)||gardenAt(x,z,2)||!vacant(x,z,1.1,true)||blocked(x,z)||distToPolylineWithTangent(x,z,mouseionView).dist<16)continue;
    const olive=rng.chance(.3)?'oliveB':'oliveA',kind=orchardKind(p,i);
    if(kind!=='olive'){
      // Grown to the size of a tended tree of that species, not of the olive.
      const s=p.young?rng.range(.55,.7):kind==='plane'||kind==='elm'?rng.range(.56,.70):rng.range(.78,1.02);
      trees.push({kind,x,z,y:soil(x,z)-.12-slopeAt(x,z)*.4,yaw:rng.random()*turn,scale:s,sx:s*rng.range(.88,1.04),sy:s,sz:s*rng.range(.86,1.04),
        cr:rng.range(.93,1.07),cg:rng.range(.97,1.07),cb:rng.range(.9,1.03)});
      continue;
    }
    trees.push({kind:olive,x,z,y:soil(x,z)-.19-slopeAt(x,z)*.47,yaw:rng.random()*turn,
      scale:width,sx:width,sy:height,sz:width*rng.range(.85,1),detailReach:Math.max(60,80*height),
      cr:rng.range(.9,1.09),cg:rng.range(1.19,1.46),cb:rng.range(.83,1.09)});
  }
  for(const {x,z,kind,id,scale:s} of waitingTrees([...publicWells,...prepareNeighborhoodPlan().placements[11]],(x,z)=>
    !excluded(x,z)&&!grandShade(x,z)&&vacant(x,z,1.3,true)&&!blocked(x,z,.5)&&!insideWorkshop(x,z,3)&&!overlapsStoa(x,z,3)&&!isCivicOrWaterExcluded(x,z,1)&&slopeAt(x,z)<.3&&
    distToPolylineWithTangent(x,z,THEMISTOCLEAN_WALL_RING,true).dist>7&&!trees.some(t=>Math.hypot(t.x-x,t.z-z)<5))){
    yield;
    const rng=new RNG('waiting/'+id);
    trees.push({kind,x,z,y:soil(x,z)-.12-slopeAt(x,z)*.45,yaw:rng.random()*turn,scale:s,sx:s*rng.range(.92,1.06),sy:s,sz:s*rng.range(.9,1.06),
      cr:rng.range(.94,1.06),cg:rng.range(.97,1.05),cb:rng.range(.9,1.02)});
    restingTrees.push(trees.at(-1));
  }
  // A fig, an olive or a fruit tree in the yards that no house covers. The
  // species are those of the walled orchards; every spot is conjectural.
  for(const b of cityPlan().blocks)if(!b.open){
    const rng=new RNG('yard tree/'+b.id),xs=b.polygon.map(p=>p[0]),zs=b.polygon.map(p=>p[1]),want=rng.int(3,5);
    let set=0;
    // The roomiest corners first: an old fig or elm there, small fruit trees
    // where the walls stand close. No crown is wider than the room it has.
    for(const room of [3.7,2.6,1.6])for(let i=0;i<34&&set<want;i++){
      const x=rng.range(Math.min(...xs),Math.max(...xs)),z=rng.range(Math.min(...zs),Math.max(...zs)),h=rng.random();
      if(!contains(b.polygon,[x,z])||excluded(x,z)||gardenAt(x,z,2)||!vacant(x,z,room,true)||blocked(x,z,room)||!open(x,z)||slopeAt(x,z)>.3||
        distToPolylineWithTangent(x,z,mouseionView).dist<16||trees.some(t=>Math.hypot(t.x-x,t.z-z)<(room>3?6.2:4.4)))continue;
      const kind=room>3?(h<.50?'fig':h<.70?'elm':h<.86?'pear':'almond'):h<.46?'fig':h<.60?'pomegranate':h<.74?'laurel':h<.86?'almond':'quince';
      const s=kind==='elm'?rng.range(.62,.80):room>3?rng.range(1.10,1.34):room>2?rng.range(1.02,1.26):rng.range(.80,1);
      trees.push({kind,x,z,y:soil(x,z)-.12-slopeAt(x,z)*.45,yaw:rng.random()*turn,scale:s,sx:s*rng.range(.92,1.06),sy:s*(room>3?.92:1),sz:s*rng.range(.9,1.06),
        cr:rng.range(.94,1.06),cg:rng.range(.97,1.07),cb:rng.range(.9,1.03),yard:true});
      set++;
    }
  }
  // Figs and pomegranates behind the low walls on the open strips. They come
  // after every older tree and draw from their own numbers, so none of those moves.
  yield;
  for(const {x,z,kind,seed} of openGroundTrees()){
    const rng=new RNG(seed),s=kind==='fig'?rng.range(.86,1.08):rng.range(.92,1.16);if(excluded(x,z))continue;
    trees.push({kind,x,z,y:soil(x,z)-.12-slopeAt(x,z)*.45,yaw:rng.random()*turn,scale:s,sx:s*rng.range(.92,1.06),sy:s,sz:s*rng.range(.9,1.06),
      cr:rng.range(.94,1.06),cg:rng.range(.97,1.07),cb:rng.range(.9,1.03),yard:true,strip:true});
  }
  const strips=placeAt(openPlaces().map(o=>({...o,w:o.w+1.2,d:o.d+1.2}))),sample=new RNG('Athenian garden plots');
  for(let i=0;i<27000;i++){
    const x=sample.range(-945,700),z=sample.range(-875,665);
    if(!open(x,z))continue;
    const grade=slopeAt(x,z);
    if(grade>.36)continue;
    const seed='garden/'+i;
    if(!strips(x,z))sites.push({x,z,seed});
    const rng=new RNG(seed+'/olive');
    if(grade>.19||!rng.chance(.31))continue;
    yield;
    if(distToPolylineWithTangent(x,z,mouseionDescent).dist<4.5)continue;
    // Keep the older clearance for the second planted olive habit.
    const island=rng.chance(.32),width=rng.range(.41,island?.52:.67);
    if(grandShade(x,z)||!vacant(x,z,.27+width*(island?5.2:3.65)))continue;
    const height=rng.range(.6,.93);
    trees.push({kind:island?'oliveB':'oliveA',x,z,y:soil(x,z)-.19-grade*.47,
      yaw:rng.random()*turn,scale:width,sx:width,sy:height,sz:width*rng.range(.79,.99),
      detailReach:Math.max(60,80*height),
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
      const {tint,kind}=gardenTone(shade,draw,shade?0:Math.max(tending(x,z,draw),.9*greenness(x,z)));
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
/** The same at one go. */
export function cityGardens(...how){return whole(()=>gardenSteps(...how))}

// Local checks against the installed court. The pot is a dimensional bound.
// No collision settings in the game or household assignments are changed.
import assert from 'node:assert/strict';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3,Group} from 'three';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {addHouseholdWater,householdWaterModel,courtWaterPads} from '../src/city/household-water.js';
import {hashString,mulberry32} from '../src/core/rng.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {servicePath} from './household-routes.mjs';
import {followGateRoute} from './west-gates-route.js';
import {pedestrianLine} from './pedestrian-line.mjs';

const wellId='lot-2311-1601',washId='lot-2133-2102';
export function courtStudy(layout){
  const {house:h,arch}=layout.lots.find(p=>p.id===wellId);
  assert.equal(arch,11);
  const model=layout.archetypes[arch];
  const surfaces=Object.fromEntries(['socle','recess','wood'].map(k=>
    [k,new Mesh(model[k],new MeshBasicMaterial({side:DoubleSide}))]));
  // Raycast in template coordinates, then convert to world metres.
  function sample(key,x,z,y,sign){
    const ray=new Raycaster(new Vector3(x,y,z),new Vector3(0,sign,0));
    const hit=ray.intersectObject(surfaces[key],false)[0];
    assert.ok(hit,'Missing '+key+' at '+[x,z]);
    return hit.point.y*h.scaleY+h.y;
  }
  const floor=sample('socle',2.05,2.25,1,-1),water=sample('recess',2.05,2.25,1,-1);
  const lip=sample('socle',2.05,2.86,1.9,-1);
  const axle=sample('wood',2.268,2.25,1.9,1);
  // Sample the 14-sided throat around the existing line. The axle and
  // hanging rope are separate timber components, outside this wall test.
  const pot=householdWaterModel('wash').geometry.attributes.position;
  let radius=0,top=0,base=Infinity,n=0;
  for(let i=0;i<pot.count;i++){
    const x=pot.getX(i),z=pot.getZ(i),y=pot.getY(i);
    // Below 40 cm the wash stand is entirely left of x=.10. Include
    // the whole jar, even if an oversized handle fails the width test.
    if(x>.10&&y<.40){
      radius=Math.max(radius,Math.hypot(x-.343,z-.105));top=Math.max(y,top);
      base=Math.min(y,base);n++;
    }
  }
  const height=top-base;
  const line=[2.05+.063,2.25+.119];
  const radial=[];
  for(let i=0;i<112;i++){
    const a=i*Math.PI/56;
    const d=new Vector3(Math.sin(a)/h.scaleX,0,Math.cos(a)/h.scaleZ).normalize();
    const hit=new Raycaster(new Vector3(line[0],1.3,line[1]),d).intersectObject(surfaces.socle,false)[0];
    assert.ok(hit);
    radial.push(Math.hypot((hit.point.x-line[0])*h.scaleX,(hit.point.z-line[1])*h.scaleZ));
  }
  const accepted=new Set();
  addHouseholdWater(new Group(),layout.lots,{atticaGround,accepted});
  const home=layout.lots.find(q=>q.id===washId);
  assert.equal(home.water,'wash');
  assert.ok(accepted.has(washId));
  const rng=mulberry32(hashString('household-water/'+washId));
  const pads=courtWaterPads[home.arch],pad=pads[Math.floor(rng()*pads.length)];
  const {x:doorX,y:doorY}=home.spec.frontDoors[0];
  const wing=new Mesh(layout.archetypes[home.arch].wall,new MeshBasicMaterial({side:DoubleSide}));
  // Look from inside the court to the street and back. A closed wing
  // is a physical limit even when the plotted door and basin line up.
  const faces=[-1,1].map(sign=>{
    const ray=new Raycaster(new Vector3(doorX,doorY+1,sign<0?9:0),new Vector3(0,0,sign));
    return ray.intersectObject(wing,false)[0]?.point.z;
  });
  const closedDepth=(faces[0]-faces[1])*home.house.scaleZ;
  return {wellId,washId,pad,faces,closedDepth,floor,water,lip,axle,radius,height,n,throat:Math.min(...radial),
    minimumMargin:Math.min(...radial)-radius,overhead:axle-lip-height,depth:water-floor};
}

export function walkWater({walker,traffic,read,print,signature}){
  const {parcels,network}=JSON.parse(read('/docs/Reconstruction.html').toString().split('id="data">')[1].split('</script>')[0]).scene.life;
  const layout=prepareNeighborhoodPlan(),study=courtStudy(layout);
  const {house:h}=layout.lots.find(l=>l.id===wellId);
  const landing=layout.landings.find(p=>p.plotX===h.x&&p.plotZ===h.z&&p.front);
  const well=layout.houseColliders.flatMap(b=>b.fixtures??[]).find(b=>b.tag==='court:well'&&Math.hypot(b.cx-h.x,b.cz-h.z)<5);
  const stair=layout.stairTiers.find(t=>t.nSteps===6).placements.find(p=>Math.hypot(p.x-h.x,p.z-h.z)<7);
  const c=Math.cos(h.rotY),s=Math.sin(h.rotY);
  const face=[h.x+s*4*h.scaleZ,h.z+c*4*h.scaleZ],goal=[well.cx+s*(well.halfD+.65),well.cz+c*(well.halfD+.65)];
  const inside=[[landing.x,landing.z],[stair.x,stair.z],face,goal];
  const j=parcels.findIndex(p=>p[0]===wellId);
  const customers=parcels.filter(p=>p[14][0][0]===j).map(p=>p[0]);
  const sample=[washId,'lot-2800-432','lot-2436-634','lot-2452-339','lot-2515-494','lot-2702-291','lot-2723-617','lot-2385-829'];
  const home=layout.lots.find(p=>p.id===washId).house;
  const front=layout.landings.find(p=>p.plotX===home.x&&p.plotZ===home.z&&p.front);
  const first=layout.stairTiers.find(t=>t.nSteps===3).placements.find(p=>
    p.rotY===home.rotY&&Math.hypot(p.x-front.x,p.z-front.z)<1);
  // Leave clearance for the closed door when turning with the wider test.
  const outside=[[first.x+.75*Math.sin(first.rotY),first.z+.75*Math.cos(first.rotY)],[front.x,front.z]];
  const startRadius=walker.playerRadius;
  const wide=Math.ceil((.31+study.radius)*100)/100;
  print({study,customers:customers.length,outside,inside,wide,rig:signature('/tools/water-journey.mjs')});
  let tick=0;
  try{
    for(const id of sample)for(const radius of [startRadius,wide]){
      assert.ok(customers.includes(id));
      const i=parcels.findIndex(p=>p[0]===id),line=pedestrianLine(servicePath(network,i,0));
      assert.deepEqual(line.at(-1),[231.75,167.75]);
      walker.keys.clear();walker.playerRadius=radius;
      const {record,advance,targets}=followGateRoute(walker,[...(id===washId?outside:[]),...line,...inside],.08);
      walker.keys.add('alt');
      let since=0,last=Infinity,previous=0;
      for(let t=0;t<45000;t++){
        walker.update(1/60);traffic?.update(++tick/60,1/60,walker.worldPos,walker.active);
        if(advance())break;
        const d=Math.hypot(walker.worldPos.x-targets[0][0],walker.worldPos.z-targets[0][1]);
        if(previous!==targets.length||d<last-.01){last=d;since=t;previous=targets.length}
        if(t-since>480)break;
      }
      const {ticks,spawn,turn,finish,step,contacts,air,moved}=record;
      const stopped=targets.length?{at:[walker.worldPos.x,walker.worldPos.z],goal:targets[0]}:null;
      print({id,radius,ticks,spawn,turn,finish,step,contacts,air,moved,stopped});
    }
  }finally{walker.keys.clear();walker.playerRadius=startRadius}
  print({tick});
}

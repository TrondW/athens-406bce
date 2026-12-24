// A separate geographic study for summer 406. Never place this over the
// walking town. The placement evidence is in docs/FORTIFICATION_SURVEY.md
// and data/survey/roads.json. The clearances and heights are hypotheses.
import {declareFinish} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {fortificationRing as ring,fortificationGates as gates,fortificationControls,
  longWallJunctions as joints} from '../geo/fortification-survey.js';
import {corridors} from '../geo/port-roads.js';
import {channelCuts} from '../geo/wall-channels.js';
import {heightAt,ilissosLevel} from '../world/athens_heightfield.js';
import {atticaGround} from '../world/attica-ground.js';
import {coveredChannel,eridanosBed,openChannel} from '../world/eridanos-bed.js';
import {seatIlissos} from '../world/ilissos-bed.js';
import {createRiverWaterMaterial} from '../core/webgpu_water.js';
import {stoneFaces,coreWidth} from './kerameikos-stone.js';
import {hashString,mulberry32} from '../core/rng.js';
import {fieldWidths} from './field-paths.js';
import {cartOffset} from './cart-routes.js';
import survey from '../../data/survey/roads.json' with {type:'json'};
import {ANCIENT_ROADS,ANCIENT_STREAMS} from './athens_master_plan.js';

const direction=([x,z],[a,b])=>{
  const length=Math.hypot(a-x,b-z);
  return [(a-x)/length,(b-z)/length];
};
// Local u along curtain, v into city. Court walls parallel the final road
// approach. Leave a straight throat even where a road bends just outside.
function frame([x,z],[tx,tz]){
  const point=(u,v)=>[x+u*tx-v*tz,z+u*tz+v*tx];
  return {point,tx,tz,rotY:-Math.atan2(tz,tx)};
}
export const surveyGateFrames=gates.map(g=>{
  const i=g.idx,p=g.point;
  const [a,b]=direction(ring.at(i-1),p),[c,d]=direction(p,ring[(i+1)%ring.length]);
  const axis=direction([0,0],[a+c,b+d]);
  return {...g,origin:p,...frame(p,axis)};
});
const byId=Object.fromEntries(surveyGateFrames.map(f=>[f.id,f]));
const at=(gate,v,u=0)=>byId[gate].point(u,v);

// The first returns are topographic estimates. The western suburb must stay
// inside the curtain. Further down use exactly the shared Tavros ties, port
// entrances and 183 m offset. The Phaleric line is indicated by a low base.
export const surveyLongWalls={
  north:[joints.north,[-1400,0],...corridors.north.slice(2)],
  south:[joints.south,[-1270,584],[-1660,785],...corridors.south.slice(3)],
  phaleric:[joints.phaleric,...corridors.phaleric.slice(1)],
};

function road(id,name,width,gate,inside,outside,finds,confidence='medium'){
  const depth=gate==='dipylon'?28:gate==='sacred'?17:14;
  const gatePts=[at(gate,-12),byId[gate].origin,at(gate,depth)];
  // Keep both of the Thriasian Gate passages available. Follow one
  // passage on the principal line and add its neighbour separately.
  if(gate==='dipylon')gatePts.splice(2,0,at(gate,10,3.4),at(gate,23,3.4));
  return {id,name,width,gate,confidence,finds,pts:[...inside,...gatePts.reverse(),...outside]};
}
const way=[-384,-530],kollytos=[-390,135],crossing=[-201,-257.5];
// Local bends from the 3D monument clearances at the Mint and Basileios.
// Do not import the old Dipylon, outer approach or summit ascent.
const procession=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way').pts;
const core=procession.slice(procession.findIndex(([x])=>x===-465),
  1+procession.findIndex(([x,z])=>x===-195&&z===-147)).reverse();
const fragments=[
  [10,'Vourvachi',3],[13,'Vyronos',2.95],[15,'Weiler diagonal',5.5],
  [44,'Pnyx foot ascent',1.1],[45,'Northeast assembly approach',1.8],
  [48,'Nymphs saddle',2.45],[73,'North market approach',5],
  [76,'Karytsi',3.2],[83,'Commercial street',5.2],
  [86,'Aqueduct street',4.5],[87,'Apollodorou',3.4],[95,'Kotzia diagonal',4.6],
].map(([n,name,width])=>{
  const id='roads-f'+String(n).padStart(3,'0');
  const f=survey.find(s=>s.id===id);
  return {id,name,width,pts:f.geometry,confidence:'medium',finds:[id],fragment:true,
    uncertainty:f.uncertainty};
});
export const surveyRoads=[
  road('panathenaic_way','Panathenaic Way and Academy avenue',8.4,'dipylon',
    [[-235,-45],[-215,-120],...core,[-585,-699]],
    [[-714,-848],[-800,-991],[-870,-1121],[-1110,-1455],[-1410,-1877],[-1731,-2275]],
    ['roads-f062','roads-academy']),
  road('sacred_way','Sacred Way',5.5,'sacred',
    [[-502,-556],[-564,-590],[-620,-630],[-672,-682]],
    // Keep to the southern bank throughout the cemetery. The unknown
    // crossing farther west depends on the model's return of the stream.
    [[-779,-765],[-817,-787],[-919,-845],[-1087,-906],[-1180,-944],[-1580,-1190],[-2280,-1525],[-2880,-1820]],
    ['roads-f058']),
  road('kolonos_hippios','Approach to Kolonos Hippios',4.1,'eriai',
    [way,[-384,-544],[-382,-564],[-419,-653],[-476,-761]],
    [[-598,-980],[-882,-1420],[-1174,-1770]],['roads-f065']),
  road('acharnian_road','Aiolou and the road to Acharnai',4.6,'acharnian',
    [],[[166,-1090],[158,-1138],[117,-1194],[83,-1246],[-222,-1800]],['roads-f094']),
  {id:'aiolou',name:'Aiolou alignment?',width:3.8,confidence:'low',finds:['roads-f093'],
    pts:[[98,-844],[113,-899],[130,-965],at('acharnian',14)]},
  road('dragatsaniou','Dragatsaniou approach?',3.6,'northeast',
    [[36,-722],[176,-779],[297,-834]],[[512,-1033],[765,-1306]],['roads-f075'],'low'),
  road('lyceum_road','Eastern approach toward the Lyceum?',5.4,'diochares',
    [[-207,-490],[-75,-475],[117,-449],[258,-409],[398,-386]],
    [[565,-373],[754,-417],[990,-399],[1345,-301]],['roads-f078','roads-f080'],'low'),
  road('olympieion_road','Old civic centre to Olympieion',4.8,'olympieion',
    [[285,47],[376,93],[468,147],[532,168]],[[655,160],[713,181],[823,247]],['roads-f005']),
  road('iosif_ton_rogon','Iosif ton Rogon approach?',4.1,'itonian',
    [[245,310],[307,367],[376,404]],[[445,474],[480,497]],['roads-f009'],'low'),
  road('phaleron_road','Phalirou to the coast',5.2,'phaleric',
    [[244,286],[238,365],[221,445]],[[178,619],[127,742],[-180,1240],[-580,1920],
      [-1100,2620],[-1620,3230],[-2370,3940],[-2770,4170]],['roads-f011'],'low'),
  road('erechtheiou','Erechtheiou approach',4.6,'south',
    [[-181,301],[-155,365],[-137,426]],[[-128,540],[-182,726]],['roads-f037']),
  road('melitides_pass','Upper southwest pass?',3.7,'melitides',
    [[-601.6,133.5],[-688.8,188.2],[-780.6,267.5],[-868.7,337.7],[-945.6,374.1]],
    [[-967,617],[-961,829]],['hills-koile-high'],'low'),
  road('koile_road','Koile and protected road to Piraeus',5.8,'koile',
    [kollytos,[-482,155],[-571.1,177.6],[-685.4,188.7],[-801.1,185.2],[-864.2,197.4],
      [-927,203.4],[-987.5,225.1],[-1048.4,253],[-1110,310]],
    [[-1250,475],[-1390,507],...corridors.protected.slice(1)],['roads-f038']),
  road('peiraic_road','Peiraic Gate and outer road to Piraeus',6,'piraeus',
    [[-445,-315],[-506,-331],[-607,-354],[-692,-385],[-727,-398],[-833,-438]],
    [[-1100,-462],[-1350,-194],...corridors.external],['roads-f049']),
  {id:'south_road',name:'South Road',width:6,pts:[[-388,-284],[-366,-284],[-352.97,-285.6],
    [-330.84,-281.5],[-306.26,-276.94],[-271.36,-270.47],[-253,-263],[-236,-258.5],[-221.8,-258],crossing],
    confidence:'medium',finds:['roads-f085']},
  {id:'west_road',name:'West Road and Marble Workers',width:3.8,pts:[[-366,-521],[-370,-497],[-382,-451],
    // Over the covered drain and down its east side, then round the Tholos yard.
    [-383,-425],[-381,-405],[-380.4,-392],[-382,-378],[-383.5,-366],[-388.5,-363.1],[-393,-362.6],[-398,-361.7],[-409,-357.6],[-419.5,-353.4],[-426.4,-344.6],[-433.6,-337.6],[-437.6,-320.6],[-445,-315],[-456,-284],[-469,-273],[-486,-269],
    [-489,-236],[-488,-225],[-478,-219],[-477,-211]],confidence:'medium',finds:['roads-f064','roads-f047']},
  {id:'areopagus_road',name:'Areopagus and Kollytos',width:4,pts:[[-388,-284],[-388,-264],
    [-392,-251],[-407,-224],[-432,-183],[-474,-114],[-509,-64],[-525,-35],[-494,-11],[-466,16],
    [-427,60],[-395,82],kollytos],confidence:'medium',finds:['roads-f042','roads-f041']},
  {id:'south_traverse',name:'South slope traverse',width:3.8,pts:[kollytos,[-304,164],[-241,180],
    [-110,200],[18,210],[68,206]],confidence:'medium',finds:['roads-f027']},
  ...fragments,
];

// The existing walk continues 177 m past the final plan vertex. Start
// at the last actual field cross-section, tangent to it. The intervening
// track is interpolated. The two western points are common to both modes.
// See the Line 3 rescue report in docs/FORTIFICATION_SURVEY.md.
function outerSacredWay(){
  const way=ANCIENT_ROADS.find(r=>r.id==='sacred_way');
  const field=[],widths=fieldWidths(field,way);
  const start=field.at(-1),[tx,tz]=direction(field.at(-2),start);
  const survey=surveyRoads.find(r=>r.id===way.id);
  return {id:'eleonas-approach',name:'Sacred Way toward Eleonas',confidence:'medium',
    width:survey.width,entryWidth:2*widths.at(-1),finds:survey.finds,
    // The short three-metre deflection at the olive avoids moving a
    // seeded tree in the walking world. It has no archaeological weight.
    pts:[start,[start[0]+28*tx,start[1]+28*tz],[-1750,-1250],survey.pts.at(-2),
      [-2693,-1725],[-2740,-1751.1666667],survey.pts.at(-1)],
    sources:['https://chronique.efa.gr/?id=2191&r=report','https://topostext.org/place/380237XEle']};
}
export const sacredWayExtension=outerSacredWay();

// Keep plant filtering local to the survey. Split long stretches into
// short spans for the root and ground-cover searches. Each cell receives
// every segment within the largest transplant search radius (6 m).
let surveyPlanting;
function plantingIndex(){
  const buckets=new Map(),cell=x=>Math.floor(x/48);
  function route(pts,width,extra=0){
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],n=Math.ceil(distance(a,b)/40);
      const dx=(b[0]-a[0])/n,dz=(b[1]-a[1])/n;
      for(let j=0;j<n;j++){
        const x=a[0]+j*dx,z=a[1]+j*dz,r=width/2+extra,limit=r+6;
        const item={x,z,dx,dz,r,length:dx*dx+dz*dz};
        const x1=cell(Math.max(x,x+dx)+limit),z1=cell(Math.max(z,z+dz)+limit);
        for(let u=cell(Math.min(x,x+dx)-limit);u<=x1;u++){
          for(let v=cell(Math.min(z,z+dz)-limit);v<=z1;v++){
            const key=u+v*2048;
            if(!buckets.has(key))buckets.set(key,[]);
            buckets.get(key).push(item);
          }
        }
      }
    }
  }
  route([...ring,ring[0]],3.05,1.4);
  for(const line of Object.values(surveyLongWalls))route(line,2.8,1.4);
  for(const g of surveyGateFrames){
    const court=g.id==='dipylon'?20:g.id==='sacred'?12:g.major?8:2;
    route([g.origin,g.point(0,court)],g.width,8.5);
  }
  for(const r of surveyRoads){
    if(r.gate==='dipylon'){
      const n=r.pts.indexOf(byId.dipylon.origin);
      route(r.pts.slice(0,n+1),r.width,.3);
      route(r.pts.slice(n),18,.3);
    }else route(r.pts,r.width,.3);
  }
  return (x,z,padding)=>{
    const list=buckets.get(cell(x)+cell(z)*2048);
    if(!list)return false;
    for(const s of list){
      const a=x-s.x,b=z-s.z;
      const t=Math.max(0,Math.min(1,(a*s.dx+b*s.dz)/s.length));
      if((a-t*s.dx)**2+(b-t*s.dz)**2<(s.r+padding)**2)return true;
    }
    return false;
  };
}
export function reserveSurveyCorridors(x,z,padding=.88){
  surveyPlanting??=plantingIndex();
  return surveyPlanting(x,z,padding);
}

export function buildSacredWayExtension(soil=heightAt,original){
  const station=original?.geometry.attributes.roadStation;
  const phase=station?.getY(station.count-1)??0;
  const mesh=drapeRoad(sacredWayExtension,(x,z)=>atticaGround(x,z,soil),phase);
  if(original?.material){
    mesh.material.dispose();
    mesh.material=original.material;
  }
  mesh.name='road-'+sacredWayExtension.id;
  mesh.userData.alignment='Interpolated between the existing field path and the Eleonas excavation locality';
  mesh.userData.sources=sacredWayExtension.sources;
  return mesh;
}
// An independent survey group. Visibility and collision selection belong
// to the caller so neither legacy households nor ordinary gate colliders
// can silently reappear in the study.
export function buildSurveyFortifications(soil=heightAt){
  return constructStudy(soil);
}

// This scene still displays the monuments, summit furnishings and ports.
// Their registered solids share a population pass with several objects
// deliberately left out of this geographic study. Filter at insertion
// without mutating the shared walker's static or dynamic providers.
function studySolids(world,colliders){
  if(world.populateMonumentsAndProps){
    const view=Object.create(world);
    for(const method of ['addOBB','addCylinder'])view[method]=shape=>{
      if(/^(monument|port|acropolis):/.test(shape.tag))world[method](shape);
    };
    view.populateMonumentsAndProps({animals:false});
  }
  for(const ob of colliders)world.addOBB(ob);
}

const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v);
// Aggregate by texture and district for both renderers. A gentle vertical
// shade gradient, explicit face blocks and a recessed core give different
// readings at ground level and at the scale of the whole circuit.
function masonry(root){
  const mats={},batches=new Map();
  const geo=new T.BoxGeometry();
  const pos=geo.attributes.position;
  const shade=[];
  for(let i=0;i<pos.count;i++){
    const tone=pos.getY(i)>0?1:.78;
    shade.push(tone,tone,tone);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(shade,3));
  const matrix=new T.Matrix4(),pigment=new T.Color();
  const material=name=>{
    if(!mats[name]){
      const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.91});
      m.name=name;
      mats[name]=m;
    }
    return mats[name];
  };
  function block(f,u,v,width,depth,bottom,top,kind,tint,scale=1,slope=0){
    const [cx,cz]=f.point(u,v),h=top-bottom;
    if(!(width>0&&depth>0&&h>0))throw Error('Invalid survey wall section');
    const key=kind+'-'+Math.floor(cx/500)+'-'+Math.floor(cz/500);
    let batch=batches.get(key);
    if(!batch)batches.set(key,batch={kind,items:[]});
    // Preserve vertical joints while the top follows the bed of the walk.
    matrix.set(f.tx*width,0,-f.tz*depth,cx,
               slope*width,h,0,(top+bottom)/2,
               f.tz*width,0,f.tx*depth,cz,
               0,0,0,1);
    pigment.setHex(tint).multiplyScalar(scale);
    batch.items.push([matrix.clone(),pigment.clone()]);
  }
  function flush(){
    for(const [key,{kind,items}] of batches){
      const mesh=new T.InstancedMesh(geo,material(kind),items.length);
      mesh.name='survey:'+key;
      mesh.castShadow=mesh.receiveShadow=true;
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
      root.add(mesh);
    }
    batches.clear();
  }
  return {block,flush,material};
}

function constructStudy(soil){
  const root=new T.Group();
  root.name='Athens · 406 BCE geographic study';
  const ground=(x,z)=>{
    const y=atticaGround(x,z,soil);
    return Number.isFinite(y)?y:heightAt(x,z);
  };
  const rand=mulberry32(479406);
  const tint=()=>.94+rand()*.10;
  const {block,flush,material}=masonry(root);
  const clay='survey-mudbrick-plaster',stone='themistoclean-wall-socle-pbr',timber='survey-timber';
  const plaster=0xd3b997,coping=0xb79772;
  const faceMaterial=material('stone:poros');
  faceMaterial.color.setHex(0xc5b598);
  const colliders=[],channels=[],beds=[];
  function solid(f,u,v,width,depth,minY,maxY,tag){
    const [cx,cz]=f.point(u,v);
    colliders.push({cx,cz,halfW:width/2,halfD:depth/2,minY,maxY,rotY:f.rotY,tag:'survey:'+tag});
  }
  function range(f,u,v,w,d){
    let low=Infinity,high=-Infinity;
    for(const du of [-w/2,0,w/2])for(const dv of [-d/2,0,d/2]){
      const y=ground(...f.point(u+du,v+dv));
      low=Math.min(low,y);high=Math.max(high,y);
    }
    return {low,high};
  }
  function faceMesh(faces,id){
    const m=faces.finish('survey-'+id,faceMaterial);
    if(m.geometry.attributes.position.count){
      m.name='survey:dressed-stone-'+id;
      root.add(m);
    }else m.geometry.dispose();
  }
  // Wide plinth, two facings with rubble in between. Work in short
  // horizontal beds, stepping on slopes, rather than pitching the blocks.
  function curtain(f,start,end,which,faces,uncertain){
    const city=which==='city',baseOnly=which==='phaleric';
    const depth=city?2.94:2.66;
    const n=Math.max(1,Math.ceil((end-start)/(city?4.6:7)));
    const step=(end-start)/n;
    for(let i=0;i<n;i++){
      const u=start+(i+.5)*step;
      const {low,high}=range(f,u,0,step,depth);
      const cap=Math.max(high+.32,Math.round(((high+low)/2+(baseOnly?.56:1.37))/.16)*.16);
      const bottom=low-.52;
      const y0=ground(...f.point(u-step/2,0)),y1=ground(...f.point(u+step/2,0));
      const slope=(y1-y0)/step;
      const top=(y0+y1)/2+(city?5.87:5.39);
      const blockDepth=faces?coreWidth(depth):depth;
      block(f,u,0,step+.012,blockDepth,bottom,cap,stone,faces?0x776653:0xb7a894,tint());
      if(faces){
        const edge=(s,d)=>{const [x,z]=f.point(s,0);return {x,z,y:low,d}};
        faces.curtain([edge(u-step/2,0),edge(u+step/2,step)],depth/2,{top:cap-low});
      }
      if(!baseOnly){
        const outer=which==='north'?1:-1;
        const d=outer*(depth*.5-.49);
        const coat=uncertain?0xc5b496:plaster;
        block(f,u,0,step+.01,depth-.16,cap-.03-Math.abs(slope*step/2),top,clay,coat,tint(),slope);
        block(f,u,0,step+.025,depth-.11,top-.12,top+.02,clay,coping,.94,slope);
        block(f,u,d,step+.01,.72,top-.02,top+.69,clay,coat,tint(),slope);
        const count=Math.max(1,Math.round(step/2.38));
        for(let j=0;j<count;j++){
          const shift=step*((j+.5)/count-.5);
          const head=top+slope*shift+.62,w=step/count*.57;
          block(f,u+shift,d,w,.69,head,head+.97,clay,coat,tint());
          block(f,u+shift,d,w+.06,.73,head+.92,head+1.02,clay,coping,.96);
        }
      }
      const tag='curtain-'+which;
      solid(f,u,0,step+.01,depth,bottom,baseOnly?cap:top+1.75+Math.abs(slope*step/2),tag);
      beds.push({which,at:f.point(u,0),bottom,cap,high,low});
    }
  }
  function curtainLine(which,pts){
    const city=which==='city';
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],length=distance(a,b);
      const f=frame(a,direction(a,b));
      const from=city&&surveyGateFrames.find(g=>g.idx===i-1);
      const to=city&&surveyGateFrames.find(g=>g.idx===i%ring.length);
      const pad=g=>g.width/2+1.6;
      const start=from?pad(from):i===1&&!city?0:-.47;
      const end=to?length-pad(to):length+.47;
      const cuts=channelCuts(a,f.tx,f.tz,length,city?3:2.8);
      channels.push(...cuts);
      const faces=city?stoneFaces(i*271):null;
      const uncertain=city&&[fortificationControls[i-1],fortificationControls[i%ring.length]].some(c=>c.kind==='conjecture');
      let cursor=start;
      for(const c of cuts){
        if(c.start>cursor+.1)curtain(f,cursor,Math.min(c.start,end),which,faces,uncertain);
        cursor=Math.max(cursor,c.end);
      }
      if(end>cursor+.1)curtain(f,cursor,end,which,faces,uncertain);
      if(faces)faceMesh(faces,'curtain-'+i);
    }
  }
  curtainLine('city',[...ring,ring[0]]);
  for(const [name,line] of Object.entries(surveyLongWalls))curtainLine(name,line);

  for(const g of surveyGateFrames){
    const {id,width}=g,half=width/2;
    const paired=id==='dipylon',wet=id==='sacred';
    const provisional=g.confidence==='low';
    const forecourt=paired?20:wet?12:['piraeus','south','olympieion'].includes(id)?8:0;
    const tower=paired?7:wet?4.6:g.major?6.1:4.9;
    const faces=stoneFaces(7993+g.idx);
    const tag='gate-'+id;
    // The northern flank of the Sacred Gate stops at the Eridanos.
    // Its buttress is deliberately smaller than the other one.
    const base=ground(...g.origin);
    const support=(u,v,w,d,rise,keep)=>{
      const {low,high}=range(g,u,v,w,d);
      const cap=high+(provisional?.73:1.4),top=high+rise;
      const h=low-.43;
      block(g,u,v,coreWidth(w),coreWidth(d),h,cap,stone,0x837058);
      faces.plinth(u,w/2,d/2,0,cap-h,(a,b)=>g.point(a,b+v),h);
      if(!provisional){
        block(g,u,v,w-.19,d-.19,cap-.04,top,clay,plaster,tint());
        block(g,u,v,w+.07,d+.07,top-.15,top+.03,clay,coping);
        if(keep){
          for(const sign of [-1,1]){
            const span=w-.19,returns=d-1.37;
            block(g,u,v+sign*(d/2-.39),span,.59,top,top+.72,clay,plaster);
            block(g,u+sign*(w/2-.39),v,.59,returns,top,top+.72,clay,plaster);
            // The end merlons return around the corners. Keep the
            // side runs clear of the faces already closing each corner.
            const bays=Math.max(3,Math.round(w/2)),merlon=span/bays*.58;
            for(let j=0;j<bays;j++){
              const shift=(j/(bays-1)-.5)*(span-merlon);
              block(g,u+shift,v+sign*(d/2-.39),merlon,.59,top+.72,top+1.54,clay,plaster,tint());
              if(j&&j<bays-1)block(g,u+sign*(w/2-.39),v+shift,.59,merlon,top+.72,top+1.54,clay,plaster,tint());
            }
          }
          for(const offset of [-.22,.22]){
            block(g,u+offset*w,v-d/2+.072,.20,.074,top-2.28,top-1.15,timber,0x34251a);
            block(g,u+offset*w,v-d/2+.061,.38,.13,top-1.17,top-1.03,timber,0x795037);
          }
        }
      }
      solid(g,u,v,w,d,h,provisional?cap:top+1.55,tag);
    };
    for(const sign of [-1,1]){
      const w=wet&&sign>0?3.7:tower;
      const offset=sign*(half+.34+w/2);
      support(offset,paired&&sign<0?-1.35:0,w,w,paired?9.1:7.5,true);
      if(forecourt){
        support(sign*(half+1.32),forecourt/2,1.9,forecourt,5.95,false);
        if(paired)support(offset,forecourt,w,w,8.45,true);
      }
    }
    if(!provisional){
      const v=forecourt||.5;
      const h=Math.max(base,...[-half,0,half].map(u=>ground(...g.point(u,v))))+4.3;
      // Timber lintels, jamb linings and open, planked leaves on the
      // city side. Two lanes straddle a single pier at the Thriasian Gate.
      if(paired)support(0,v,1.05,1.75,h-ground(...g.point(0,v))+.18,false);
      for(const sign of [-1,1]){
        const u=sign*(half+.24),foot=ground(...g.point(u,v));
        block(g,u,v,.61,.78,foot-.2,h+.2,timber,0x7e5736);
        const leaf=Math.min(3.55,half-.42),planks=Math.ceil(leaf/.28);
        for(let k=0;k<planks;k++){
          const at=v-(k+.5)*leaf/planks;
          const y=ground(...g.point(u,at));
          block(g,u,at,.17,leaf/planks-.012,y+.07,h-.13,timber,0x8c603e,.81+rand()*.24);
        }
        for(const dy of [.6,2.1,3.5])block(g,u-sign*.096,v-leaf/2,.083,leaf,foot+dy,foot+dy+.145,timber,0x60422a);
        solid(g,u,v-leaf/2,.61,leaf+.5,foot-1,h,tag);
      }
      for(const dz of [-.52,0,.52])block(g,0,v+dz,width+1.22,.5,h,h+.43,timber,0x755139);
      block(g,0,v,width+1.08,1.56,h+.43,h+1.62,clay,plaster);
      block(g,0,v,width+1.26,1.7,h+1.62,h+1.78,clay,coping);
      solid(g,0,v,width+1.2,1.7,h,h+1.78,tag);
    }
    faceMesh(faces,id);
  }
  flush();
  const roads=new T.Group();
  roads.name='Survey · road corridors';
  for(const r of surveyRoads)roads.add(drapeRoad(r,ground));
  root.add(roads);
  surveyStreams(root,ground);
  root.userData={study:'Geographic comparison, summer 406 BCE',gates,roads:surveyRoads,channels,beds,
    colliders,populateCollision:world=>studySolids(world,colliders)};
  return root;
}

// Use one common section at each bend. Blend the transverse bearings on
// either side so the inside shoulder of a tight turn never doubles back.
function roadSections(r,river=false){
  const gate=byId[r.gate];
  // The route goes around the central pier. The beaten court underneath
  // covers both portals and is one surface, not two intersecting strips.
  const path=r.gate==='dipylon'?r.pts.filter(([x,z])=>{
    const v=(z-gate.origin[1])*gate.tx-(x-gate.origin[0])*gate.tz;
    return v<=0||v>=27;
  }):r.pts;
  const axes=path.slice(1).map((p,i)=>direction(path[i],p));
  const bearings=path.map((_,i)=>{
    if(!i)return axes[0];
    if(i===axes.length)return axes.at(-1);
    const [x,z]=axes[i-1],[a,b]=axes[i];
    return direction([0,0],[x+a,z+b]);
  });
  const rows=[],cuts=[];
  let station=0;
  for(let i=0;i<axes.length;i++){
    const a=path[i],b=path[i+1],len=distance(a,b);
    const [tx,tz]=axes[i],reach=Math.min(len/2,r.width*1.25);
    const far=Math.min(Math.hypot(...a),Math.hypot(...b))>1350;
    const count=Math.ceil(len/(far?2.1:.79));
    if(!river)for(const c of channelCuts(a,tx,tz,len,r.width)){
      if(c.river==='eridanos'&&coveredChannel(c.point[0]))continue;
      cuts.push({...c,start:station+c.start,end:station+c.end});
    }
    for(let j=i?1:0;j<=count;j++){
      const u=j*len/count,t=Math.min(u,len-u)/reach;
      const [vx,vz]=bearings[u<len/2?i:i+1];
      const [dx,dz]=t>=1?axes[i]:direction([0,0],[vx+(tx-vx)*t,vz+(tz-vz)*t]);
      rows.push({x:a[0]+tx*u,z:a[1]+tz*u,tx:dx,tz:dz,s:station+u});
    }
    station+=len;
  }
  return {rows,cuts};
}

// Bring both verges below the ground and close all exposed ends down
// into the soil, including the banks at open water. Two ruts on the
// surviving Koile section are 0.70 m either side of the centre line.
export function drapeRoad(r,ground,phase=hashString(r.id)/4294967296*25.6){
  const raw=[],indices=[],color=[],uv=[],stations=[],carts=[];
  const hinted=r.confidence==='low'&&!r.renderContinuous,koile=r.gate==='koile';
  const sand=new T.Color(hinted?0x87b8ac:r.fragment?0xcbb897:0xd5bd98);
  const edge=new T.Color(hinted?0x718e80:0x9e9166);
  const pigment=new T.Color();
  const {rows,cuts}=roadSections(r);
  const offsets=koile?[-1,-.91,-.55,-.32,-.265,-.241,-.217,0,.217,.241,.265,.32,.55,.91,1]:
    hinted?[-1,-.88,0,.88,1]:[-1,-.93,-.66,-.45,-.23,0,.23,.45,.66,.93,1];
  const w=offsets.length;
  const ends=[];
  let active=false;
  for(let i=0;i<rows.length;i++){
    const {x,z,tx,tz,s}=rows[i];
    let width=hinted?Math.min(1.6,r.width):r.width;
    if(r.gate==='dipylon'){
      const gate=byId.dipylon,d=distance(gate.origin,[x,z]);
      width=z<gate.origin[1]?11.9+Math.max(0,Math.min(6,(d-6)*.17)):Math.max(8.4,11.9-Math.max(0,d-27)*.15);
    }
    // The Mint corner and the Poros Building constrain the shoulders.
    if(r.id==='south_road')width-=.84*Math.max(0,1-Math.abs(x+246)/10);
    if(r.id==='west_road')width-=Math.min(1,Math.max(0,(z+257)/16))
      // The passage between the Tholos yard and the first boundary stone.
      +Math.max(0,1-Math.hypot(x+394,z+362.4)/9);
    if(r.entryWidth){
      const t=Math.min(s/38,1);
      width=r.entryWidth+(width-r.entryWidth)*t*t*(3-2*t);
    }
    const tracks=koile&&x<-573&&x>-1047;
    const rough=.083*Math.sin(s*.31)+.043*Math.sin(.67*s+.7);
    const base=raw.length/3;
    for(const k of offsets){
      const lateral=k*(width/2+rough*k*k*Math.min(1,width/2));
      const a=x-tz*lateral,b=z+tx*lateral;
      const rut=tracks&&Math.abs(k)===.241;
      const ramp=r.entryWidth?Math.min(1,s/1.5):1;
      const h=Math.abs(k)===1?-.17:((hinted?.06:.029)+.018*(1-k*k)-(rut?.023:0))*ramp;
      raw.push(a,ground(a,b)+h,b);
      const u=.5+.88*lateral/width;
      uv.push(u,s*.1);
      stations.push(lateral,s+phase);
      carts.push(cartOffset(r,u,width));
      pigment.copy(sand).lerp(edge,k**6).multiplyScalar((rut?.68:1)*(.969+.03*Math.sin(s*.56+k*5)));
      color.push(pigment.r,pigment.g,pigment.b);
    }
    const end=rows[i+1]?.s;
    const visible=end!==undefined&&!(hinted&&s%12>7)&&
      !cuts.some(c=>end>=c.start&&s<=c.end);
    if(visible!==active)ends.push(base);
    active=visible;
    if(!visible)continue;
    for(let k=0;k<w-1;k++){
      const l=base+k;
      indices.push(l,l+1,l+w,l+w,l+1,l+w+1);
    }
  }
  const walkableTriangles=indices.length/3;
  for(const end of ends){
    const lower=raw.length/3;
    for(let j=0;j<w;j++){
      const p=end+j;
      raw.push(raw[3*p],raw[3*p+1]-.26,raw[3*p+2]);
      uv.push(uv[2*p],uv[2*p+1]);
      stations.push(stations[2*p],stations[2*p+1]);
      carts.push(carts[p]);
      color.push(edge.r,edge.g,edge.b);
      if(j)indices.push(p-1,p,lower+j-1,p,lower+j,lower+j-1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(raw,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('roadStation',new T.Float32BufferAttribute(stations,2));
  geometry.setAttribute('cartOffset',new T.Float32BufferAttribute(carts,1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-2});
  mat.name=hinted?'study alignment':'athens-road-packed-earth';
  const mesh=new T.Mesh(geometry,mat);
  mesh.name=(hinted?'survey:hypothesis-':'road-survey-')+r.id;
  mesh.userData={castShadow:false,finds:r.finds,walkable:!hinted,mode:hinted?'hypothesis':'surface',
    walkableTriangles:hinted?0:walkableTriangles,sections:rows.length,columns:w,cuts};
  mesh.receiveShadow=true;
  return mesh;
}

// The basin builder stops at the edge of Athens. Keep the urban water
// levels used by the walk, without reinstating its road bridges, props,
// stream walls or reflectors. Low gravel shoulders join the water to
// the terrain on both sides. They imply no particular bank construction.
function surveyStreams(root,ground){
  const gravel=declareFinish(new T.MeshStandardMaterial({name:'survey-riverbank',vertexColors:true,roughness:.96}),{kind:'earth',color:0x68533e});
  for(const name of ['eridanos','ilissos']){
    const stream=ANCIENT_STREAMS[name],eri=name==='eridanos';
    const water=createRiverWaterMaterial({mode:name});
    const lines=eri?openChannel([stream.pts]):[stream.pts];
    const stage=eridanosBed().stage;
    for(const pts of lines){
      const {rows}=roadSections({...stream,pts},true);
      const wet=[],uv=[],tri=[];
      function add(pos,uv,tri,material,colors){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        g.setIndex(tri);
        if(!eri&&!colors)seatIlissos(g,ilissosLevel,ground);
        g.computeVertexNormals();
        const mesh=new T.Mesh(g,material);
        mesh.name='survey:'+name+(colors?'-bank':'-water');
        mesh.userData={walkable:false,castShadow:false};
        mesh.receiveShadow=!!colors;
        root.add(mesh);
        return g.attributes.position;
      }
      const half=stream.width/2;
      for(const {x,z,tx,tz,s} of rows){
        const base=wet.length/3;
        for(const side of [-1,1]){
          wet.push(x-tz*half*side,eri?stage(x):0,z+tx*half*side);
          uv.push(side<0?0:1,s*.1);
        }
        if(base)tri.push(base-2,base-1,base,base,base-1,base+1);
      }
      const surface=add(wet,uv,tri,water);
      const banks=[],st=[],colors=[],faces=[];
      for(let i=0;i<rows.length;i++){
        const {x,z,tx,tz,s}=rows[i],level=surface.getY(i*2);
        for(const side of [-1,1]){
          const start=banks.length/3;
          for(const [u,dy,tone] of [[-.24,-.085,.34],[.04,.035,.57],[.4,.1,.83],[1.08,null,1]]){
            const a=x-tz*(half+u)*side,b=z+tx*(half+u)*side;
            const y=dy===null?ground(a,b)-.16:level+dy;
            banks.push(a,y,b);
            st.push(u,s*.4);
            const tint=tone*(1+.075*Math.sin(s*1.46+side));
            colors.push(.47*tint,.407*tint,.306*tint);
          }
          if(i)for(let j=start;j<start+3;j++){
            if(side>0)faces.push(j-8,j-7,j,j,j-7,j+1);
            else faces.push(j-8,j,j-7,j,j+1,j-7);
          }
        }
      }
      add(banks,st,faces,gravel,colors);
    }
  }
}

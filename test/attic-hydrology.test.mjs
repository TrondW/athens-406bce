// Independent registration and physical meshes. Do not snap probes to
// the model's nearest road/river, or reuse its shoreline distance field.
// Sources for the external coordinates and limits are in HYDROLOGY.md.
import assert from 'node:assert/strict';
import {test,before} from 'node:test';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3,Texture,TextureLoader} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {buildAtticaFlora} from '../src/world/athens_flora.js';
import {buildAthensLivingTraffic} from '../src/living/living_traffic.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaTerrainGroup} from '../src/world/athens_terrain_mesh.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildSurveyFortifications,buildSacredWayExtension,sacredWayExtension} from '../src/city/survey-fortifications.js';
import {buildAthensFortifications} from '../src/city/themistoclean_wall.js';
import {buildPhaleronApproach,phaleronApproach} from '../src/city/phaleron-approach.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildAsclepieion} from '../src/world/athens_monuments.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {ATTIC_RIVERS,ATTIC_SPRINGS} from '../src/geo/attic-waters.js';
import {ATTIC_PORTS,ATTIC_COAST_CONTROLS,PORT_GATES} from '../src/geo/attic-coast.js';

// WGS84 Earth-centred Cartesian coordinates, height 0 on the ellipsoid.
// Project onto tangent east and *south* at the Parthenon. This retains
// second-order terms omitted in the project's linearized local projection.
const rad=Math.PI/180,lat0=37.9715*rad,lon0=23.7267*rad;
function xyz(lat,lon){
  const e2=.0066943799901413165,n=6378137/Math.sqrt(1-e2*Math.sin(lat)**2);
  return [n*Math.cos(lat)*Math.cos(lon),n*Math.cos(lat)*Math.sin(lon),n*(1-e2)*Math.sin(lat)];
}
function tangent(lat,lon){
  const o=xyz(lat0,lon0),[x,y,z]=xyz(lat*rad,lon*rad).map((v,i)=>v-o[i]);
  return [y*Math.cos(lon0)-x*Math.sin(lon0),
    Math.sin(lat0)*(x*Math.cos(lon0)+y*Math.sin(lon0))-z*Math.cos(lat0)];
}
const d=([x,z],[a,b])=>Math.hypot(x-a,z-b);
function distance(p,edges){
  let best=Infinity;
  for(const [[x,z],[u,v]] of edges){
    const dx=u-x,dz=v-z,a=p[0]-x,b=p[1]-z;
    const t=Math.min(1,Math.max(0,(dx*a+dz*b)/(dx*dx+dz*dz)||0));
    best=Math.min(best,(a-dx*t)**2+(b-dz*t)**2);
  }
  return Math.sqrt(best);
}
const segments=pts=>pts.slice(1).map((p,i)=>[pts[i],p]);
function intersects(a,b,c,d){
  for(const i of [0,1]){
    if(Math.max(a[i],b[i])<Math.min(c[i],d[i])||Math.max(c[i],d[i])<Math.min(a[i],b[i]))return false;
  }
  const side=([x,z],[u,v],[s,h])=>(u-x)*(h-z)-(v-z)*(s-x);
  return side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0;
}
function meshes(group,pattern){
  const result=[];
  group.traverse(m=>{if(m.isMesh&&pattern.test(m.name))result.push(m)});
  assert.ok(result.length,'missing '+pattern);
  return result;
}
function triangles(mesh,visit){
  const {attributes:{position:p},index}=mesh.geometry,points=[new Vector3(),new Vector3(),new Vector3()];
  for(let i=0;i<(index?.count??p.count);i+=3){
    for(let j=0;j<3;j++)points[j].fromBufferAttribute(p,index?index.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld);
    visit(points);
  }
}
function contour(tiles,h){
  const edges=[];
  for(const m of tiles)triangles(m,points=>{
    const [a,b,c]=points;
    if(Math.max(a.y,b.y,c.y)<h||Math.min(a.y,b.y,c.y)>=h)return;
    const hits=[];
    for(let i=0;i<3;i++){
      const u=points[i],v=points[(i+1)%3];
      if((u.y<h)===(v.y<h))continue;
      const t=(h-u.y)/(v.y-u.y);
      hits.push([u.x+t*(v.x-u.x),u.z+t*(v.z-u.z)]);
    }
    edges.push(hits);
  });
  return edges;
}
function surface(list,[x,z]){
  return new Raycaster(new Vector3(x,2000,z),new Vector3(0,-1,0)).intersectObjects(list,false)[0]?.point.y;
}
// Horizontal distance to a filled, indexed or expanded triangle. Preserve
// dry breaks and portal cuts, even where unused vertices remain in buffers.
function gap(list,point){
  if(surface(list,point)!==undefined)return 0;
  let best=Infinity;
  for(const mesh of list)triangles(mesh,pts=>{
    const [x,z]=point,[a,b,c]=pts;
    if(x+best<Math.min(a.x,b.x,c.x)||x-best>Math.max(a.x,b.x,c.x)||
       z+best<Math.min(a.z,b.z,c.z)||z-best>Math.max(a.z,b.z,c.z))return;
    for(let i=0;i<3;i++){
      const u=pts[i],v=pts[(i+1)%3];
      const dx=v.x-u.x,dz=v.z-u.z;
      const t=Math.min(1,Math.max(0,(dx*(x-u.x)+dz*(z-u.z))/(dx*dx+dz*dz)||0));
      best=Math.min(best,Math.hypot(x-u.x-dx*t,z-u.z-dz*t));
    }
  });
  return best;
}

let terrain,land,sea,shore,city,survey,ask,curtains,soil;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    terrain=buildAtticaTerrainGroup();
    soil=terrainSurface(terrain.getObjectByName('terrain-core-2400m-0').geometry.attributes.position,heightAt);
    city=buildAthensRoadsAndWaterworks();
    city.add(buildSacredWayExtension(soil,city.getObjectByName('road-sacred_way')));
    city.add(buildPhaleronApproach(soil,city.getObjectByName('road-itonian_road')));
    curtains=buildAthensFortifications(soil);
    survey=buildSurveyFortifications((x,z)=>atticaGround(x,z,soil));
    ask=buildAsclepieion();
    for(const g of [terrain,city,survey,ask,curtains])g.updateMatrixWorld(true);
    land=meshes(terrain,/^terrain-(core-2400m|macro-30km)-/);
    sea=meshes(terrain,/^saronic-gulf-sea$/);
    shore=contour(land,surface(sea,[-6900,3840]));
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});
// Guardrails for changes to a reconstruction. Bounds deliberately differ
// for a surveyed riverbed, a precinct locator and an inferred mouth.
const coastalTies=[
  ['kantharos',37.942,23.642,30],
  ['zea',37.9384,23.6504,40],
  ['mounichia',37.938,23.658,65],
  ['delta',37.93362,23.69362,60],
  ['phaleron',37.9373,23.7062,1300],
  ['cityGate',37.9475,23.6512,750],
  ['eetioneia',37.9465,23.6344,160],
  ['zeus',37.9351,23.6508,85],
  ['grotto',37.93616,23.65285,85],
  ['artemis',37.9356,23.6592,90],
  ['kastella',37.94065,23.65589,440],
  ['koumoundourou',37.9344,23.65745,55],
  ['kolias',37.8945,23.717,110],
];
const diagnostic=(t,label,...numbers)=>t.diagnostic(label+' (m) '+numbers.map(x=>x?.toFixed(3)??'missing').join(', '));
test('external WGS84 sites lie on the correct side of the rendered shore',t=>{
  assert.ok(shore.length>100);
  for(const [id,lat,lon,limit] of coastalTies){
    const q=tangent(lat,lon),project=ATTIC_COAST_CONTROLS[id].point;
    const drift=d(q,project),inland=distance(q,shore);
    diagnostic(t,id+' projection difference and distance to sea',drift,inland);
    assert.ok(drift<5,id+' geographic point misplaced');
    assert.ok(surface(land,q)>surface(sea,q)&&inland<limit,id+' coastal fit');
    if(id==='phaleron')assert.ok(inland>800,'the deme point is well inland');
    if(id==='cityGate')assert.ok(d(q,PORT_GATES.asty)<6);
    if(id==='kastella')assert.ok(surface(land,q)>78&&inland>300,'Mounichia hill');
  }
});

test('both modes share three distinct deep basins, an open roadstead and dry port arrivals',t=>{
  const normal=new AthensCollisionWorld(),study=new AthensCollisionWorld();
  normal.populateMonumentsAndProps({animals:false});
  normal.populateFortificationWalls();
  survey.userData.populateCollision(study);
  for(const [id,{center,mouth,viewpoint}] of Object.entries(ATTIC_PORTS)){
    const basin=surface(land,center),throat=surface(land,mouth),bank=surface(land,viewpoint);
    diagnostic(t,id+' bottom, approach and bank elevations',basin,throat,bank);
    assert.ok(basin< -3&&throat< -2&&bank>0);
    for(const p of [center,mouth])assert.ok(Math.abs(surface(sea,p))<.0001);
    // The direct line between the two probes must stay inside a single
    // basin even at the narrow mouth. Detect any isolated dry shoal.
    assert.ok(!shore.some(([a,b])=>intersects(center,mouth,a,b)),id+' approach crossed a bank');
    const [x,z]=viewpoint;
    for(const w of [normal,study])assert.equal(w.resolveCapsule(x,z,bank,.4).hitTag,null,id);
  }
  for(const [id,key] of [['piraeus_highway','middle'],['peiraic_road','asty']]){
    const gate=PORT_GATES[key],alt=key==='middle'?'koile_road':id;
    const a=gap(meshes(city,new RegExp('^road-'+id+'$')),gate);
    const b=gap(meshes(survey,new RegExp('^road-survey-'+alt+'$')),gate);
    diagnostic(t,id+' road to port gate, city and survey',a,b);
    assert.ok(a<.01&&b<.01);
    for(const w of [normal,study])assert.equal(w.resolveCapsule(...gate,surface(land,gate),.4).hitTag,null);
  }
  // Without a separator the two naval harbours would collapse into one.
  for(const q of [[-7210,3500],[-6195,3500]])assert.ok(surface(land,q)>5);
  // Check the open Gulf due south of the centre of Phaleron.
  for(const q of [[-3440,4750],[-3440,5300],[-3440,6000]])assert.ok(surface(land,q)<-1);
});

const channel=(river,study)=>study?meshes(survey,new RegExp('^survey:'+river+'-water$')):
  meshes(city,new RegExp('^stream-'+river+'(?:-|$)'));
test('actual urban water faces match between modes at Kerameikos, the Agora and Agrai',t=>{
  const probes=[
    ['Kerameikos bank','eridanos',tangent(37.97840,23.71820),1],
    ['Sacred Gate road','eridanos',tangent(37.978060,23.718560),20],
    ['Monastiraki','eridanos',[-68,-523],1],
    ['Painted Stoa','eridanos',[-350,-540],35],
    ['Agrai locality','ilissos',tangent(37.968,23.734),50],
    ['Agia Fotini vicinity','ilissos',tangent(37.967249,23.732812),10],
  ];
  for(const [label,river,q,limit] of probes){
    const a=channel(river,false),b=channel(river,true);
    const planned=distance(q,segments(ATTIC_RIVERS[river].pts));
    const cityGap=gap(a,q),studyGap=gap(b,q);
    diagnostic(t,label+' centreline, city wet face, survey wet face',planned,cityGap,studyGap);
    assert.ok(planned<limit&&cityGap<limit&&studyGap<limit,label);
    assert.ok(Math.abs(cityGap-studyGap)<.4,label+' modes diverge');
    if(label==='Painted Stoa')assert.ok(planned<4&&cityGap>25,'covered reach');
    if(label==='Kerameikos bank'||label==='Monastiraki'){
      const h=surface(a,q),other=surface(b,q),bed=surface(land,q);
      assert.ok(Math.abs(h-other)<.015&&h>bed&&other>bed,label+' water stage');
    }
  }
  // The Agrai locator lies off the channel. Test water and bed separately
  // at the nearest actual channel station to avoid treating dry land as wet.
  const target=tangent(37.968,23.734);
  const q=ATTIC_RIVERS.ilissos.pts.reduce((p,v)=>d(target,v)<d(target,p)?v:p);
  const h=surface(channel('ilissos',false),q),other=surface(channel('ilissos',true),q);
  diagnostic(t,'Agrai nearest station bed, city, survey',surface(land,q),h,other);
  assert.ok(h>surface(land,q)&&other>surface(land,q)&&Math.abs(h-other)<.1);
});

test('the spring register distinguishes location controls, headwaters and the actual draw basin',t=>{
  const coord=id=>{
    const c=ATTIC_SPRINGS.find(r=>r.id===id);
    return [c.x,c.z];
  };
  const kle=tangent(37.972070,23.725120),askSite=tangent(37.9708,23.7268);
  // The basin follows the excavator's plan. The gazetteer point is on the cave of Pan.
  assert.ok(Math.abs(d(kle,coord('klepsydra'))-26)<2);
  assert.ok(d(tangent(37.967249,23.732812),coord('kallirrhoe'))<.8);
  const draw=meshes(ask,/^Asclepieion:draw-basin$/),center=new Vector3();
  draw[0].getWorldPosition(center);
  const actual=[center.x,center.z],marker=coord('asklepieion-spring');
  diagnostic(t,'Asklepieion basin origin to marker and precinct locator',d(actual,marker),d(actual,askSite));
  assert.ok(d(actual,marker)<.25&&d(actual,askSite)<50);
  assert.ok(surface(draw,marker)>surface(land,marker));
  assert.ok(d(coord('lykabettos-water'),ATTIC_RIVERS.eridanos.pts[0])<1);
  for(const [id,point,q] of [
    ['kaisariani-branch',coord('hymettos-spring'),tangent(37.960924,23.797932)],
    ['ilissos-upper',ATTIC_RIVERS.ilissos.pts[0],tangent(37.985637,23.801936)],
    ['eridanos-upper',coord('lykabettos-water'),[1280,-990]],
  ]){
    const gravel=gap(meshes(terrain,new RegExp('^attic-'+id+'-gravel$')),q);
    diagnostic(t,id+' projected source difference and exposed bed distance',d(point,q),gravel);
    assert.ok(d(point,q)<5&&gravel<30,id);
  }
});

test('Eleonas bridge reach, seasonal road cuts and both delta mouths have physical support',t=>{
  const ele=tangent(37.9879,23.694);
  const bed=gap(meshes(terrain,/^attic-kephisos-.*-gravel$/),ele);
  const pool=gap(meshes(terrain,/^attic-kephisos-.*-water$/),ele);
  const way=gap(meshes(city,/^road-(sacred_way|eleonas-approach)$/),ele);
  const studyWay=gap(meshes(survey,/^road-survey-sacred_way$/),ele);
  diagnostic(t,'Eleonas gravel, open pool, city road and survey road',bed,pool,way,studyWay);
  assert.ok(distance(ele,segments(ATTIC_RIVERS.kephisos.pts))<1);
  assert.ok(bed<12&&pool>5&&studyWay<20&&way<20);
  assert.ok(Math.abs(way-studyWay)<.4,'modes diverge at Eleonas');
  for(const id of ['kephisos','ilissos']){
    const p=ATTIC_RIVERS[id].pts.at(-1),h=surface(land,p);
    const edge=distance(p,shore),bed=gap(meshes(terrain,new RegExp('^attic-'+id+'-lower-gravel$')),p);
    diagnostic(t,id+' mouth to mesh shoreline, elevation and gravel offset',edge,h,bed);
    assert.ok(edge<8&&Math.abs(h)<.15&&bed<8,id+' mouth no longer meets strand');
  }
  for(const mesh of meshes(survey,/^road-survey-(koile_road|peiraic_road)$/)){
    const cuts=mesh.userData.cuts;
    assert.deepEqual(cuts.map(c=>c.river).sort(),['eridanos','kephisos']);
    for(const c of cuts){
      const water=meshes(terrain,new RegExp('^attic-'+c.river+'-lower-water$'));
      assert.ok(gap(water,c.point)>5&&gap([mesh],c.point)>1&&surface(land,c.point)>0);
    }
  }
});

// Retain the locations that failed independent review. Do not identify
// crossings from the same cut list used by the city geometry and solids.
test('the riverbeds are open in the built curtains at all seven crossing sites',t=>{
  const cityCuts=[
    ['eridanos','city',441.084,-647.028],
    ['eridanos','city',-712.713,-744.810],
    ['eridanos','north',-2473.133,964.767],
    ['kephisos','north',-3591.689,1428.075],
    ['eridanos','south',-2636.517,1230.517],
    ['kephisos','south',-3676.945,1661.461],
    ['ilissos','phaleric',-1235.613,1782.890],
  ];
  const normal=new AthensCollisionWorld(),study=new AthensCollisionWorld();
  normal.populateFortificationWalls();
  survey.userData.populateCollision(study);
  const studyWall=[];
  survey.traverse(o=>{
    if(o.isMesh&&/^(survey-mudbrick-plaster|themistoclean-wall-socle-pbr|survey-timber|stone:poros)$/.test(o.material.name))studyWall.push(o);
  });
  assert.ok(studyWall.length>0);
  const candidates=[...survey.userData.channels];
  assert.equal(candidates.length,7);
  for(const [river,which,x,z] of cityCuts){
    const q=[x,z],line=ATTIC_RIVERS[river].pts;
    assert.ok(distance(q,segments(line))<.01,'review probe strayed off '+river);
    const nearby=candidates.filter(s=>s.river===river).sort((a,b)=>d(a.point,q)-d(b.point,q))[0];
    assert.ok(nearby&&d(nearby.point,q)<125,river+' study crossing');
    candidates.splice(candidates.indexOf(nearby),1);
    const wall=curtains.getObjectByName(which==='city'?'themistoclean-city-wall':'long-wall-'+which);
    const cityWall=meshes(wall,/.*/);
    for(const [point,walls,world] of [[q,cityWall,normal],[nearby.point,studyWall,study]]){
      const [px,pz]=point;
      const h=atticaGround(px,pz,soil);
      assert.equal(surface(walls,point),undefined,'wall over '+point);
      for(const [a,b] of [[0,0],[-.85,0],[.85,0],[0,-.85],[0,.85]]){
        assert.equal(world.resolveCapsule(px+a,pz+b,h,.4).hitTag,null,river+' at '+point);
      }
    }
    diagnostic(t,which+' '+river+' city to study crossing',d(nearby.point,q));
  }
});

test('the hypothetical coastal walk branches on land beyond the existing Ilissos crossing',t=>{
  const q=ATTIC_PORTS.phaleron.viewpoint;
  const branch=meshes(city,/^road-phaleron-approach$/)[0];
  const parent=meshes(city,/^road-phaleron_road$/);
  const study=meshes(survey,/^survey:hypothesis-phaleron_road$/);
  const join=phaleronApproach.pts[0];
  diagnostic(t,'Phaleron arrival to old city road, footpath and dashed study',gap(parent,q),gap([branch],q),gap(study,q));
  assert.equal(branch.material,parent[0].material);
  assert.equal(branch.userData.mode,'hypothesis');
  assert.equal(branch.userData.confidence,'low');
  assert.equal(branch.userData.cuts.length,0);
  assert.ok(branch.userData.walkable&&!study[0].userData.walkable);
  assert.ok(gap(parent,join)<.05&&gap([branch],join)<.05&&gap([branch],q)<.05);
  const {columns,sections}=branch.userData;
  const p=branch.geometry.attributes.position;
  let minH=Infinity,minRise=Infinity,maxRise=-Infinity;
  for(let i=0;i<sections;i++){
    const k=i*columns+Math.floor(columns/2),x=p.getX(k),z=p.getZ(k);
    const h=atticaGround(x,z,soil),rise=p.getY(k)-h;
    minH=Math.min(minH,h);
    minRise=Math.min(minRise,rise);
    maxRise=Math.max(maxRise,rise);
  }
  diagnostic(t,'footpath minimum terrain, minimum and maximum centre rise',minH,minRise,maxRise);
  assert.ok(minH>.5&&minRise>-.01&&maxRise<.06);
  const deck=[144.15,684.56],ford=[152.74,679.92];
  const cityLevel=surface(channel('ilissos',false),deck);
  const studyLevel=surface(channel('ilissos',true),ford);
  const bridge=city.getObjectByName('athens-stream-bridges');
  const raised=surface(meshes(bridge,/.*/),deck);
  diagnostic(t,'Ilissos city deck over water, study water above ground',raised-cityLevel,studyLevel-surface(land,ford));
  assert.ok(raised>cityLevel&&studyLevel>surface(land,ford));
});

test('two-way ground probes clear both inferred links with the runtime trunks and moving carts',async t=>{
  const {world}=await prepareWorld();
  // Only synchronous placements are needed. Do not issue browser image
  // requests while generating the trunk cylinders or the moving ox carts.
  t.mock.method(GLTFLoader.prototype,'load',()=>{});
  t.mock.method(TextureLoader.prototype,'load',()=>new Texture());
  const plant=offlineMonument(()=>buildAtticaFlora(soil));
  world.populateTreeTrunks(plant.userData.treeColliders);
  const ground=(x,z)=>atticaGround(x,z,soil);
  const birds=new Uint8Array(readFileSync(new URL('../src/data/rock-dove.bin',import.meta.url))).buffer;
  const traffic=offlineMonument(()=>buildAthensLivingTraffic({},ground,birds));
  world.addDynamicProvider(traffic.getDynamicColliders);
  assert.ok(traffic.cartCount>0);
  let time=0;
  for(const r of [phaleronApproach,sacredWayExtension]){
    const points=r.pts.slice();
    let maxGrade=0,samples=0;
    for(let direction=0;direction<2;direction++){
      for(const [[x,z],[a,b]] of segments(points)){
        const length=Math.hypot(a-x,b-z),n=Math.ceil(length/.12);
        let last=ground(x,z);
        for(let j=0;j<=n;j++){
          const px=x+(a-x)*j/n,pz=z+(b-z)*j/n,h=ground(px,pz);
          maxGrade=Math.max(maxGrade,Math.abs(h-last)*n/length);
          last=h;
          time+=.075;
          traffic.update(time,.075);
          samples++;
          assert.ok(h>0);
          for(const offset of [0,-.42,.42]){
            const u=px-(b-z)*offset/length,v=pz+(a-x)*offset/length;
            const hit=world.resolveCapsule(u,v,ground(u,v),.4,1.72);
            if(hit.hitTag)assert.fail([r.id,direction,u,v,hit.hitTag].join(' '));
          }
        }
      }
      points.reverse();
    }
    t.diagnostic(r.id+' · '+samples+' time steps, maximum sampled grade '+maxGrade.toFixed(3));
    assert.ok(maxGrade<.24);
  }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DoubleSide,Group,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three/webgpu';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {directCenters,directPoints,residentialPaths,routedCenters} from '../src/city/residential-paths.js';
import {hewnHouseGeometry,distantHouseGeometry} from '../src/city/hewn-house.js';
import {clayCourses} from '../src/city/house-tiles.js';
import {lowerCourtFinish} from '../src/city/court-runoff.js';
import {addHouseholdWater} from '../src/city/household-water.js';
import {evidence,needs,optional} from './support/evidence.mjs';

const sky=evidence('court-sky.mjs');
const {openSky}=await optional(sky);
const fetch=globalThis.fetch;
try{
  globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const plan=prepareNeighborhoodPlan();
const lot=plan.lots.find(l=>l.id==='lot--2273--7542'),p=lot.house;
const floor=lowerCourtFinish(plan.lots,atticaGround);
floor.updateMatrixWorld();
const world=(x,y,z)=>new Vector3(x,y,z).applyMatrix4(floor.matrixWorld);
const material=new MeshBasicMaterial({side:DoubleSide});
const house=plan.archetypes[lot.arch];
const finish={seed:lot.arch,quality:1,far:true};
const near=hewnHouseGeometry(house.socle,finish);
const plaster=hewnHouseGeometry(house.wall,{...finish,plaster:true});
const tiles=clayCourses(house.roof,406+lot.arch);
const shells=[false,true].map(far=>
  [far?distantHouseGeometry(near):near,far?distantHouseGeometry(plaster):plaster,
   house.roof,house.wood,house.recess,house.vine,house.cloth,far?null:tiles].filter(Boolean).map(g=>{
    const mesh=new Mesh(g,material);
    mesh.applyMatrix4(floor.matrixWorld);
    mesh.updateMatrixWorld();
    return mesh;
  }));
const down=new Vector3(0,-1,0);
function top(meshes,x,z,y=2){
  return new Raycaster(world(x,y,z),down,0,12).intersectObjects(meshes,false)[0];
}

test('only the selected empty court gets a finish, outside the vessel count',()=>{
  const twin=plan.lots.find(l=>l.arch===12&&l.id!==lot.id&&l.role==='home');
  assert.equal(twin.arch,12);
  const root=new Group(),accepted=new Set();
  assert.equal(addHouseholdWater(root,[twin,lot],{atticaGround,accepted}),0);
  assert.equal(accepted.size,0);
  assert.equal(root.children.length,1);
  assert.equal(root.children[0].userData.lotId,lot.id);
  for(const change of [{activity:'play'},{water:'draw'},{role:'shop'},{arch:4},
    {access:{...lot.access,public:false}},{house:{...p,x:p.x+.1}}]){
    assert.equal(lowerCourtFinish([{...lot,...change}],atticaGround),undefined);
  }
  assert.equal(lowerCourtFinish([lot],()=>p.y+.72*p.scaleY),undefined);
  assert.equal(lowerCourtFinish([twin],atticaGround),undefined);
});

test('near clay and the structural eave have distinct drip edges and open-sky areas',needs(sky),t=>{
  const edges=[];
  for(const [level,shell] of shells.entries()){
    const hit=z=>top([floor,...shell],3.35,z,11);
    const detailed=level===0,material=detailed?tiles:house.roof;
    const last=detailed?-1.20:-1.26;
    assert.equal(hit(last).object.geometry,material);
    assert.equal(hit(last+.005).object,floor);
    // At the original probe, the main roof has ended but the clay has not.
    assert.equal(hit(-1.25).object.geometry,detailed?tiles:floor.geometry);
    assert.ok(Math.abs(hit(-1.25).point.y-(detailed?75.521:69.156))<.001);
    let covered=last,open=last+.005;
    for(let i=0;i<12;i++){
      const z=(covered+open)/2;
      if(hit(z).object===floor)open=z;
      else covered=z;
    }
    edges.push(covered);
    // Repeat the independent reader's grid, then use clipped intervals
    // so overlap of the balcony and roof cannot be counted twice.
    const grid=openSky(shell,p,78,134);
    assert.equal(grid.open,detailed?7443:7526);
    const area=openSky(shell,p,4096).area;
    assert.ok(Math.abs(area-openSky(shell,p,2048).area)<.005);
    assert.ok(Math.abs(area-(detailed?16.50:16.66))<.01);
    t.diagnostic(`${detailed?'near':'structural'} Z ${covered.toFixed(5)}, ${grid.open}/10452 grid points, ${area.toFixed(3)} m² exposed`);
  }
  assert.ok(Math.abs((edges[0]-edges[1])*p.scaleZ-.05987)<.0001);
});

test('an inward roof face sheds into a continuously falling court above the foundation and terrain',()=>{
  const {attributes:{position:v,normal:n},index}=floor.geometry;
  assert.ok(v.array.every(Number.isFinite)&&n.array.every(Number.isFinite));
  const vertices=Array.from({length:v.count},(_,i)=>world(v.getX(i),v.getY(i),v.getZ(i)));
  const downhill=new Set();
  let litres=0;
  const lip=world(3.35,.753,.37).y;
  for(let i=0;i<index.count;i+=3){
    const ids=[0,1,2].map(j=>index.getX(i+j));
    const [a,b,c]=ids.map(j=>vertices[j]);
    const area=((b.z-a.z)*(c.x-a.x)-(c.z-a.z)*(b.x-a.x))/2;
    assert.ok(area>0);
    if(Math.max(a.y,b.y,c.y)<lip+1e-6)litres+=area*(lip-(a.y+b.y+c.y)/3)*1000;
    for(const j of ids)if(ids.some(k=>vertices[k].y<vertices[j].y-1e-6))downhill.add(j);
  }
  assert.ok(litres>9&&litres<9.3);
  assert.deepEqual(vertices.filter((_,i)=>!downhill.has(i)),[vertices[0]]);
  for(const point of vertices)assert.ok(point.y>atticaGround(point.x,point.z));
  const outside=world(5.28,0,.37);
  assert.ok(atticaGround(outside.x,outside.z)<vertices[0].y-.4);
  for(const [level,shell] of shells.entries()){
    const surfaces=[floor,...shell];
    let y=Infinity;
    for(let i=0;i<=16;i++){
      const hit=top(surfaces,3.35,-3.32+i*2.05/16,11);
      assert.ok(hit.object.geometry===house.roof||hit.object.geometry===tiles);
      assert.ok(hit.point.y<y);
      y=hit.point.y;
    }
    // Cover tiles extend past the main roof. Start the run on the
    // first exposed point of the 5 mm profile for each detail level.
    const start=level===0?-1.195:-1.255;
    for(let i=0;i<=40;i++){
      const hit=top(surfaces,3.35,start+i*(.37-start)/40,11);
      assert.equal(hit.object,floor);
      assert.ok(hit.point.y<y);
      y=hit.point.y;
    }
    assert.ok(Math.abs(y-vertices[0].y)<1e-5);
    for(let i=0;i<66;i++){
      const x=-2.08+.1*i;
      const base=top(shell,x,.37),hit=top(surfaces,x,.37);
      assert.equal(hit.object,floor);
      assert.equal(base.object,shell[0]);
      assert.ok(hit.point.y>base.point.y+.005);
    }
  }
});

test('the street stays screened and a clear working strip reaches the low point on the court side only',()=>{
  const sill=world(-2,.725,6.5);
  // An added route to the opposite face must not change the check.
  const samePlot=([x,z])=>x===p.x&&z===p.z;
  const starts=routedCenters.flatMap((c,i)=>samePlot(c)?[residentialPaths[i].pts[0]]:[]);
  directCenters.forEach((c,i)=>{if(samePlot(c))starts.push(directPoints[i])});
  const front=starts.find(([x,z])=>Math.hypot(x-sill.x,z-sill.z)<.6);
  assert.ok(front,'a routed or direct arrival beside the front sill');
  const [x,z]=front,sight=new Vector3(x,atticaGround(x,z)+1.58,z);
  assert.ok(sill.y>atticaGround(x,z)&&sill.y-atticaGround(x,z)<.18);
  const collider=plan.houseColliders.find(b=>b.cx===p.x&&b.cz===p.z);
  assert.ok(collider&&collider.halfD>=6.3*p.scaleZ);
  for(const shell of shells){
    for(const h of [.71,1.25,2.35]){
      const to=world(3.35,h,.37).sub(sight);
      const line=new Raycaster(sight,to.clone().normalize(),0,to.length());
      assert.ok(line.intersectObject(shell[1]).length>0);
    }
    // Do not infer a route through the opaque front room. Start inside
    // the court. Test the strip at centre and at both sides of the body.
    for(let j=0;j<=16;j++)for(const dx of [-.42,0,.42])for(const dz of [-.42,0,.42]){
      const x=.1+2.42*j/16+dx/p.scaleX,z=1.75-1.38*j/16+dz/p.scaleZ;
      const hit=top([floor,...shell],x,z);
      assert.equal(hit.object,floor);
      const rise=new Raycaster(hit.point,new Vector3(0,1,0),.001,1.85);
      assert.equal(rise.intersectObjects(shell,false).length,0);
    }
    const stand=top([floor],2.52,.37).point;
    const target=top([floor],3.35-.41,.37).point;
    assert.ok(stand.distanceTo(target)<.40);
  }
});

import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,DoubleSide,Matrix4,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {
  kydathenaionTextiles,textileLanding,airingYard,airingTable,airingSite,
  benchSite,breadStand,bench,householdResidents,
} from '../src/city/kydathenaion.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {ANCIENT_ROADS,roadWidthAt,queryRoadReserve,isParcelExcluded} from '../src/city/athens_master_plan.js';
import {streetSegments} from '../src/city/house-approaches.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {districtFinish} from '../pipeline/district-views.mjs';

const group=kydathenaionTextiles();
group.updateMatrixWorld(true);
let layout;

before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    layout=buildAthensNeighborhoods({layoutOnly:true});
  }finally{
    if(fetch===undefined)delete globalThis.fetch;
    else globalThis.fetch=fetch;
  }
});

test('the spinning basket stands on a real tread and clears the central 1.1 metres',()=>{
  const {stairTiers}=layout;
  const tier=stairTiers.find(t=>t.placements.some(p=>Math.hypot(p.x-textileLanding.x,p.z-textileLanding.z)<.0001));
  assert.ok(tier);
  const a=tier.placements.find(p=>Math.hypot(p.x-textileLanding.x,p.z-textileLanding.z)<.0001);
  for(const [key,value] of Object.entries(textileLanding))
    assert.ok(Math.abs(a[key]-value)<.0001,key);
  const mesh=group.getObjectByName('Kydathenaion:wicker-kalathos');
  const model=new Matrix4();
  mesh.getMatrixAt(0,model);
  const box=new Box3(),basket=mesh.geometry.attributes.position;
  for(let i=0;i<basket.count;i++)
    box.expandByPoint(new Vector3().fromBufferAttribute(basket,i).applyMatrix4(model));
  assert.ok(box.min.x>.55 && box.max.x<.83);
  const treads=tier.geometry(),pos=treads.attributes.position;
  const center=box.getCenter(new Vector3());
  const mat=new Matrix4().makeScale(a.scaleX,a.scaleY,1);
  const ground=new Box3();
  for(let i=0;i<pos.count;i++){
    const v=new Vector3().fromBufferAttribute(pos,i).applyMatrix4(mat);
    if(Math.abs(v.y-box.min.y)<.0001&&Math.abs(v.x)<.831)ground.expandByPoint(v);
  }
  assert.ok(ground.containsPoint(new Vector3(center.x,ground.min.y,center.z)));
  assert.ok(box.min.z>ground.min.z && box.max.z<ground.max.z);
});

test('the rail and textiles stay against the house on the landward side of the lane',()=>{
  const segments=streetSegments(ANCIENT_ROADS);
  const point=new Vector3();
  for(const mesh of group.children){
    if(mesh.isInstancedMesh)continue;
    const pos=mesh.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i);
      assert.ok(point.z<-.83);
      if(mesh.material.map)assert.ok(point.x>-.57);
      point.applyMatrix4(mesh.matrixWorld);
      const {x,z}=point;
      for(const r of segments){
        if(x<r.minX||x>r.maxX||z<r.minZ||z>r.maxZ)continue;
        const t=Math.max(0,Math.min(1,((x-r.x)*r.dx+(z-r.z)*r.dz)*r.inv));
        const d=Math.hypot(x-r.x-t*r.dx,z-r.z-t*r.dz);
        assert.ok(d>roadWidthAt(r.road,x,z)/2+.04);
      }
    }
  }
});

test('the three rail brackets penetrate the house facade by 1 to 3 cm',()=>{
  const {placements,archetypes}=layout;
  const a=placements[12].find(o=>Math.hypot(o.x-244.4,o.z+328.6)<2);
  const wall=new Mesh(archetypes[12].socle,new MeshBasicMaterial({side:DoubleSide}));
  wall.position.set(a.x,a.y,a.z);
  wall.rotation.y=a.rotY;
  wall.scale.set(a.scaleX,a.scaleY,a.scaleZ);
  wall.updateMatrixWorld(true);
  const rail=group.getObjectByName('Kydathenaion:timber-rail');
  const inward=new Vector3(-1,0,0).transformDirection(group.matrixWorld);
  for(const u of [1.305,2.865,4.217]){
    const eye=group.localToWorld(new Vector3(0,-.25,.35-u));
    const ray=new Raycaster(eye,inward,0,1);
    const face=ray.intersectObject(wall)[0];
    const contacts=ray.intersectObject(rail);
    const penetration=contacts.at(-1)?.distance-face?.distance;
    assert.ok(penetration>.01 && penetration<.03,'bracket at '+u+' bears '+penetration+' m');
  }
});

test('six flights keep the full road and an extra 30 cm clear at the edge',()=>{
  const {stairTiers}=layout;
  const segments=streetSegments(ANCIENT_ROADS);
  for(const [x,z] of [[-202,-600],[-209,-600],[248,-333],[-269,-666],[-188,-590],[-174,-588]]){
    const near=o=>Math.hypot(o.x-x,o.z-z)<2;
    const tier=stairTiers.find(t=>t.placements.some(near));
    const p=tier.placements.find(near);
    const matrix=new Matrix4().makeRotationY(p.rotY)
      .scale(new Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
    const pos=tier.geometry().attributes.position;
    const point=new Vector3();
    let margin=Infinity;
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(matrix);
      for(const r of segments){
        const dx=point.x-r.x,dz=point.z-r.z;
        const t=Math.max(0,Math.min(1,(dx*r.dx+dz*r.dz)*r.inv));
        const d=Math.hypot(dx-t*r.dx,dz-t*r.dz);
        if(d<10)margin=Math.min(margin,d-roadWidthAt(r.road,point.x,point.z)/2);
      }
    }
    assert.ok(margin>.30 && margin<2.0,'flight at '+x+', '+z+' has '+margin+' m to the edge');
  }
});

test('the entire Skambonidai through lane clears the houses, their terrace edges and stairs',()=>{
  const {archetypes,placements,terraces,stairTiers}=layout;
  const road=ANCIENT_ROADS.find(r=>r.id==='north_ring_street');
  const [[ax,az],[bx,bz]]=road.pts.slice(1,3);
  const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
  const distance=({x,z})=>((z-az)*dx-(x-ax)*dz)/length;
  const near=p=>p.x>ax-15&&p.x<bx+15&&Math.abs(distance(p))<16;
  const point=new Vector3();
  let samples=0;
  function check(p,g){
    const pos=g.attributes.position;
    const matrix=new Matrix4().makeRotationY(p.rotY)
      .scale(new Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
    const side=Math.sign(distance(p));
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(matrix);
      if(point.x<ax||point.x>bx||point.y<p.y-2.5)continue;
      const margin=side*distance(point)-roadWidthAt(road,point.x,point.z)/2;
      assert.ok(margin>.30,'street clearance at '+point.x+', '+point.z+' is '+margin);
      samples++;
    }
  }
  for(const [i,list] of placements.entries())for(const p of list.filter(near)){
    check(p,archetypes[i].wall);
    check(p,archetypes[i].socle);
  }
  for(const tier of [terraces,...stairTiers]){
    const mesh=tier.geometry();
    for(const p of tier.placements.filter(near))check(p,mesh);
  }
  assert.ok(samples>1000);
});

test('all four pieces receive their intended materials in the offline street view',()=>{
  assert.deepEqual(group.children.map(districtFinish),['cedar','madderCloth','linenSack','hempRope']);
});

test('the eastern courts leave a 2.4 m through lane between terraces and stair cheeks',()=>{
  const {archetypes,placements,terraces,stairTiers}=layout;
  const plots=[],point=new Vector3();
  const distance=({x,z})=>(z-55-.36*(x-285))/Math.hypot(1,.36);
  const near=p=>Math.hypot(p.x-285,p.z-55)<38;
  const inside=p=>Math.hypot(p.x-285,p.z-55)<23;
  function plan(p,parts){
    const b=new Box3(),matrix=new Matrix4().makeRotationY(p.rotY)
      .scale(new Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
    for(const g of parts){
      if(!g?.isBufferGeometry)continue;
      g.computeBoundingBox();
      b.union(g.boundingBox);
    }
    const corners=[];
    for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z]){
      point.set(x,0,z).applyMatrix4(matrix);
      if(inside(p)){
        assert.ok(Math.sign(distance(p))*distance(point)>1.2);
        assert.ok(queryRoadReserve(point.x,point.z).clearance>34);
        assert.ok(!isParcelExcluded(point.x,point.z,1));
      }
      corners.push(point.clone());
    }
    return {p,corners};
  }
  for(const [i,list] of placements.entries())for(const p of list.filter(near))
    plots.push(plan(p,Object.values(archetypes[i])));
  assert.equal(plots.filter(({p})=>inside(p)).length,4);
  const nearest=p=>Math.min(...plots.map(({p:q})=>Math.hypot(p.x-q.x,p.z-q.z)));
  for(const t of [terraces,...stairTiers]){
    const g=t.geometry();
    for(const p of t.placements.filter(near)){
      const plot=plots.find(({p:q})=>Math.hypot(p.x-q.x,p.z-q.z)===nearest(p));
      plot.corners.push(...plan(p,[g]).corners);
    }
  }
  // Test separating axes on envelope corners, including projecting roofs.
  for(const a of plots.filter(({p})=>inside(p)))for(const b of plots){
    if(a===b)continue;
    const axes=[a.p.rotY,b.p.rotY,a.p.rotY+Math.PI/2,b.p.rotY+Math.PI/2];
    const gap=angle=>{
      const projection=({x,z})=>x*Math.cos(angle)-z*Math.sin(angle);
      const u=a.corners.map(projection),v=b.corners.map(projection);
      return Math.max(Math.min(...u)-Math.max(...v),Math.min(...v)-Math.max(...u));
    };
    assert.ok(Math.max(...axes.map(gap))>1.5,'clear to '+b.p.x+', '+b.p.z);
  }
});

test('the skeins turn under the rail without crossing and all five wet ends touch the board',()=>{
  const timber=new MeshBasicMaterial();
  const yard=airingYard(heightAt,timber);
  const {index,attributes:{position}}=yard.getObjectByName('Kydathenaion:ochre').geometry;
  // An edge crossing the loop spans roughly the full 10 cm diameter.
  for(let i=0;i<index.count;i++){
    const a=index.getX(i),b=index.getX(i%3===2?i-2:i+1);
    assert.ok(Math.abs(position.getZ(a)-position.getZ(b))<.05);
  }
  const {position:threads,uv}=yard.getObjectByName('Kydathenaion:madder').geometry.attributes;
  const rail=yard.getObjectByName('Kydathenaion:airing-rail');
  const down=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.022);
  const contacts=new Set();
  let strand=0,previousU=-1;
  for(let i=0;i<threads.count;i++){
    const point=down.ray.origin.fromBufferAttribute(threads,i);
    if(point.z<airingTable.z+.21)continue;
    // The weave runs along each strand and restarts at the next one.
    if(uv.getX(i)<previousU)strand++;
    previousU=uv.getX(i);
    assert.ok(point.y>=airingTable.y-.001);
    if(point.y>airingTable.y+.001)continue;
    point.y+=.01;
    const top=down.intersectObject(rail)[0];
    if(!top||Math.abs(top.point.y-airingTable.y)>.001)continue;
    contacts.add(strand);
  }
  assert.deepEqual([...contacts],[0,1,2,3,4]);
});

test('the household work areas and residents keep lanes and stair approaches open',()=>{
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  const hit=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z)+.11).hitTag;
  const plots=[...layout.houseColliders,...layout.stairBases,...layout.hillsideBases];
  function clear(x,z,r){
    assert.ok(queryRoadReserve(x,z).clearance>r,'road at '+x+', '+z);
    for(const {cx,cz,halfW:w,halfD:d,rotY:a} of plots){
      if(Math.abs(cx-x)>w+d+r||Math.abs(cz-z)>w+d+r)continue;
      const u=Math.abs((x-cx)*Math.cos(a)-(z-cz)*Math.sin(a));
      const v=Math.abs((x-cx)*Math.sin(a)+(z-cz)*Math.cos(a));
      assert.ok(Math.hypot(Math.max(0,u-w),Math.max(0,v-d))>r,'house at '+cx+', '+cz);
    }
  }
  for(const [site,tag] of [[airingSite,'prop:airing-rail'],[benchSite,'prop:bread-stand']]){
    assert.equal(hit(site.x,site.z),tag);
    const c=Math.cos(site.rotY),s=Math.sin(site.rotY);
    for(const u of [-1,0,1])for(const v of [-1,0,1]){
      const x=u*(site===airingSite?1.78:bench.w*.5);
      const z=site===airingSite?.39+.79*v:bench.d*.5*v;
      clear(site.x+x*c+z*s,site.z-x*s+z*c,1.2);
    }
  }
  const {spinner,dyer,customer,householder}=householdResidents;
  for(const pair of [[spinner,dyer],[customer,householder]]){
    for(const person of pair){
      const other=pair.find(q=>q!==person);
      const {x,z,yaw}=person;
      clear(x,z,1.55);
      assert.ok(Math.cos(yaw-Math.atan2(other.x-x,other.z-z))>.91);
      for(let i=0;i<24;i++){
        const a=Math.PI*i/12;
        assert.equal(hit(x+.81*Math.sin(a),z+.81*Math.cos(a)),null);
      }
    }
  }
});

test('the spinning basket, dye basin, bread, figs and water jar bear on their supports',()=>{
  const timber=new MeshBasicMaterial();
  for(const [build,expected,items] of [
    [airingYard,airingTable.y,['basin','spun-wool']],
    [breadStand,bench.y,['loaves','basket','water']],
  ]){
    const yard=build(heightAt,timber);
    const wood=yard.children.find(m=>m.material===timber);
    assert.ok(wood.castShadow);
    const board=new Mesh(wood.geometry,timber);
    for(const name of items){
      const mesh=yard.children.find(m=>m.name.endsWith(':'+name));
      assert.ok(mesh.castShadow&&mesh.receiveShadow,name);
      const matrix=new Matrix4(),p=mesh.geometry.attributes.position;
      if(mesh.isInstancedMesh)mesh.getMatrixAt(0,matrix);
      const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.032);
      const point=new Vector3();
      let seated=0;
      for(let i=0;i<p.count;i++){
        point.fromBufferAttribute(p,i).applyMatrix4(matrix);
        assert.ok(point.y>=expected-.001,name+' intersects the board');
        if(Math.abs(point.y-expected)>.001)continue;
        ray.ray.origin.copy(point);
        ray.ray.origin.y+=.017;
        const top=ray.intersectObject(board)[0];
        if(top&&Math.abs(top.point.y-expected)<.001)seated++;
      }
      assert.ok(seated>=10,name+' lacks direct support');
    }
    const figs=yard.getObjectByName('Skambonidai:figs');
    if(figs){
      const basket=yard.getObjectByName('Skambonidai:basket');
      figs.geometry.computeBoundingBox();
      basket.geometry.computeBoundingBox();
      const a=figs.geometry.boundingBox,b=basket.geometry.boundingBox;
      assert.ok(a.min.y<b.max.y&&a.max.y>b.max.y&&a.min.x>b.min.x&&a.max.x<b.max.x);
    }
  }
});

test('the trestle drag marks follow the grade at each foot without casting a second shadow',()=>{
  const soil=(x,z)=>77+.13*x-.041*z,stand=breadStand(soil,new MeshBasicMaterial());
  const marks=stand.getObjectByName('Skambonidai:trestle-scuffs');
  assert.ok(marks.receiveShadow&&!marks.userData.castShadow&&!marks.material.depthWrite);
  const {position,color}=marks.geometry.attributes;
  assert.equal(color.itemSize,4);
  const toes=[-1,1].flatMap(s=>[-1,1].map(t=>[s*(bench.w/2-.156),t*(bench.d/2-.129)]));
  const touches=new Set();
  stand.updateMatrixWorld(true);
  for(let i=0;i<position.count;i++){
    const p=new Vector3().fromBufferAttribute(position,i);
    if(color.getW(i)>.4)toes.forEach(([x,z],j)=>{
      if(Math.hypot(p.x-x,p.z-z)<.05)touches.add(j);
    });
    p.applyMatrix4(marks.matrixWorld);
    const above=p.y-soil(p.x,p.z);
    assert.ok(above>-.003&&above<.021);
  }
  assert.equal(touches.size,4);
});

test('bread stand traffic wears a broken path to the steps and curb while leaving the wall edges quiet',()=>{
  const stand=breadStand(atticaGround,new MeshBasicMaterial());
  stand.updateMatrixWorld(true);
  const marks=stand.getObjectByName('Skambonidai:trestle-scuffs');
  const {position,color,normal}=marks.geometry.attributes;
  const p=new Vector3(),ray=new Raycaster(p,new Vector3(0,-1,0));
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(marks.matrixWorld);
    assert.ok(queryRoadReserve(p.x,p.z).clearance>.2);
    assert.ok(normal.getY(i)>0);
    const gap=p.y-atticaGround(p.x,p.z);
    assert.ok(gap>-.003&&gap<.02);
  }
  function wear(x,z){
    p.set(benchSite.x+x,80,benchSite.z+z);
    let worn=0;
    for(const hit of ray.intersectObject(marks,false)){
      const {a,b,c}=hit.face,f=hit.barycoord;
      const strength=f.x*color.getW(a)+f.y*color.getW(b)+f.z*color.getW(c);
      worn+=strength*(1-worn);
    }
    return worn;
  }
  const passage=wear(-5.05,1.36);
  assert.ok(passage>.11&&passage<.34);
  assert.ok(wear(-8.25,1.43)>passage&&wear(-1.17,.46)>passage);
  assert.ok(wear(-3.37,1.16)>.14&&wear(-1.52,2.48)>.11);
  for(const x of [-3.2,-5,-6.7])assert.equal(wear(x,-.53),0);
});

test('the north market flight has worn lips and a bevel on each exposed cheek',()=>{
  const tier=layout.stairTiers.find(t=>t.placements.some(p=>Math.hypot(p.x+202,p.z+601)<1));
  const {position:p,normal:n,color}=tier.geometry().attributes;
  const corners=new Set(),bed=new Set();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i);
    if(Math.abs(x)>1&&n.getY(i)>.5&&n.getZ(i)>.35)corners.add(Math.sign(x));
    if(Math.abs(x)>1&&color.getX(i)<.45)bed.add(Math.sign(x));
  }
  assert.equal(corners.size,2);
  assert.equal(bed.size,2);
  assert.ok(p.count/3<1250);
});

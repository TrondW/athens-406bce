import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {addMeliteFrontages,houseFittings,addWorkshopTables} from '../src/city/melite-frontages.js';
import {doorLeaf,shutterJoinery} from '../src/city/house-shutters.js';
import {meliteStreet,workshopStore} from '../src/city/marble-workers.js';
import {fitStreetJars} from '../src/city/street-jars.js';
import {ANCIENT_ROADS,distToPolylineWithTangent,roadWidthAt} from '../src/city/athens_master_plan.js';
import {classifyFinish} from '../src/materials/gl-finish.js';

const archetypes=buildHouseArchetypes();

function build(create){
  const {document,Image}=globalThis;
  const g=new T.Group();
  try{
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    create(g);
    return g;
  }finally{
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
}
function backToLocal(mesh,transform){
  const p=mesh.geometry.attributes.position,inv=transform.clone().invert();
  return Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(inv));
}

test('Melite socles stop against the actual doors, including offset rear entrances',()=>{
  for(const arch of [2,9]){
    const {openings,beds}=houseFittings(archetypes[arch]);
    assert.equal(beds.length,6);
    const doors=openings.filter(o=>!o.isWindow);
    assert.equal(doors.length,2);
    assert.ok(openings.filter(o=>o.isWindow).length>=5);
    for(const door of doors){
      const face=beds.filter(b=>Math.abs(b.a-door.a)<.001);
      assert.equal(face.length,2);
      for(const b of face)assert.ok(Math.abs(b.x-door.x)>(b.w+door.w)*.5);
    }
  }
});

test('the fittings inherit street bearing and all three dimensions without changing parcel data',()=>{
  const p={x:-197,y:71,z:-215,rotY:.37,scaleX:1.12,scaleY:1.04,scaleZ:.91};
  const transform=new T.Matrix4().makeRotationY(p.rotY)
    .scale(new T.Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
  const placements=archetypes.map((_,i)=>i===9?[Object.freeze(p)]:[]);
  const make=()=>build(g=>addMeliteFrontages(g,archetypes,placements));
  const a=make(),b=make();
  const fixed=a.children.filter(m=>m.name!=='neighborhoods:rush-screens');
  assert.ok(fixed.length>=3&&fixed.length<=5);
  assert.ok(a.children.length-fixed.length<=1);
  for(const mesh of a.children){
    const positions=mesh.geometry.attributes.position.array;
    assert.ok(positions.every(Number.isFinite));
    assert.deepEqual(positions,b.getObjectByName(mesh.name).geometry.attributes.position.array);
  }
  const iron=a.getObjectByName('Melite:iron:frontage-4');
  const door=houseFittings(archetypes[9]).openings.find(o=>!o.isWindow&&o.z>8);
  const studs=backToLocal(iron,transform).filter(p=>p.z>8.3&&p.y>1.2&&p.y<1.6);
  assert.ok(studs.length>32);
  for(const pt of studs){
    assert.ok(Math.abs(pt.x)<door.w/2);
    assert.ok(Math.abs(pt.y-door.y-door.h*.28)<.018);
    assert.ok(Math.abs(pt.z-door.z-.123)<.012);
  }
});

test('the workshop ledge sits below the side shutter with an unobstructed sill',()=>{
  const placements=archetypes.map((_,i)=>i===2?
    [{x:-647,y:78,z:-278,rotY:0,scaleX:1,scaleY:1,scaleZ:1}]:[]);
  const root=build(g=>addMeliteFrontages(g,archetypes,placements));
  const p=new T.Matrix4().makeTranslation(-647,78,-278);
  const vessels=backToLocal(root.getObjectByName('Melite:pottery:frontage-0'),p)
    .filter(v=>v.x>4.83&&v.z<-3&&v.y<1.92);
  const box=new T.Box3().setFromPoints(vessels);
  assert.ok(vessels.length>900);
  const opening=houseFittings(archetypes[2]).openings.find(b=>Math.sin(b.a)>.99&&b.z<-3);
  assert.ok(Math.abs(box.min.y-(opening.y-.55))<.001);
  assert.ok(box.min.x>4.86&&box.max.x<5.29);
  assert.ok(box.min.z>-4.775&&box.max.z<-3.025);
  assert.ok(box.max.y<1.75);
});

test('table wares sit on the 2.75 m counter and the renderer uses ceramic and metal finishes',()=>{
  const mat=new T.Matrix4().makeRotationY(-1.2).scale(new T.Vector3(1.08,.96,1.09))
    .setPosition(-427,65,-345);
  const g=build(root=>addWorkshopTables(root,[mat,new T.Matrix4().makeTranslation(-452,72,-298)]));
  const pots=g.getObjectByName('Melite:pottery:counter');
  const points=backToLocal(pots,mat);
  assert.ok(points.length>3000);
  assert.equal(classifyFinish(pots.material,pots),'pottery');
  const studs=g.getObjectByName('Melite:iron:counter');
  assert.equal(classifyFinish(studs.material,studs),'bronze');
  const box=new T.Box3().setFromPoints(points);
  assert.ok(Math.abs(box.min.y-.93)<.0001);
  assert.ok(box.min.x>=-1.375&&box.max.x<=1.375);
  assert.ok(box.min.z>=-.25&&box.max.z<=.61);
  assert.ok(box.max.y<1.65);
  const stone=g.getObjectByName('Melite:marble:counter');
  const pieces=backToLocal(stone,new T.Matrix4().makeTranslation(-452,72,-298));
  const limits=new T.Box3().setFromPoints(pieces);
  assert.ok(Math.abs(limits.min.y-.93)<.0001&&limits.max.y>1.39);
  assert.ok(limits.min.x>=-1.375&&limits.max.x<=1.375);
  assert.ok(limits.min.z>=-.25&&limits.max.z<=.61);
});

test('Melite stores mix proportions and firings without disturbing the footings',()=>{
  const slope=(x,z)=>60-.05*(x+460)+.02*(z+300);
  for(const stop of [0,1]){
    const items=workshopStore(1,stop).map(p=>({...p,sc:.84}));
    fitStreetJars('street_of_marble_workers',1,stop,1.3,items.slice(0,1),items.slice(1),slope);
    assert.equal(new Set(items.map(p=>p.firing.join())).size,4);
    const heights=items.map(p=>p.height);
    assert.ok(Math.max(...heights)>1.8*Math.min(...heights));
    assert.ok(items.some(p=>p.sc>p.height*1.2)&&items.some(p=>p.height>p.sc*1.2));
    for(const {x,y,z} of items)assert.ok(Math.abs(slope(x,z)-y-.008)<1e-6);
  }
});

test('loose workshop vessels, herms and arbor posts clear the widened street and adjoining lanes',()=>{
  function check(x,z,radius){
    for(const r of ANCIENT_ROADS){
      const d=distToPolylineWithTangent(x,z,r.pts).dist;
      assert.ok(d>=roadWidthAt(r,x,z)*.5+radius,[r.id,x,z]);
    }
  }
  for(const [x,z] of meliteStreet.herms)check(x,z,.55);
  const {x,z,ry}=meliteStreet.arbor;
  for(const u of [-2.5,2.5])for(const v of [-1.7,1.7]){
    check(x+u*Math.cos(ry)+v*Math.sin(ry),z-u*Math.sin(ry)+v*Math.cos(ry),.28);
  }
  for(let s=0;s<5;s++)for(let k=0;k<(s===0?1:2);k++){
    const pots=workshopStore(s,k);
    assert.equal(pots.length,4);
    for(const [i,{x,z}] of pots.entries()){
      check(x,z,.38);
      for(const other of pots.slice(0,i))assert.ok(Math.hypot(x-other.x,z-other.z)>.53);
    }
  }
});

test('the open sills have timber under the bowls, with no door lintel or closed leaf in the way',()=>{
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  let count=0;
  for(const house of archetypes){
    const wood=new T.Mesh(house.wood,material);
    for(const b of houseFittings(house).openings.filter(o=>o.isWindow&&o.y>1.62)){
      const c=Math.cos(b.a),s=Math.sin(b.a);
      const local=(x,y,z)=>new T.Vector3(b.x+c*x+s*z,b.y+y,b.z-s*x+c*z);
      for(const x of [-.22,0,.22])for(const z of [.043,.18,.262]){
        const ray=new T.Raycaster(local(x,.11,z),new T.Vector3(0,-1,0),0,.18);
        const hit=ray.intersectObject(wood)[0];
        assert.ok(hit&&Math.abs(hit.distance-.103)<.0001);
      }
      for(const x of [-.2,0,.2])for(const y of [.024,.075]){
        const ray=new T.Raycaster(local(x,y,.022),new T.Vector3(s,0,c),0,.249);
        assert.equal(ray.intersectObject(wood).length,0);
      }
      count++;
    }
  }
  assert.ok(count>120);
});

test('market window linings taper into the recess from both jambs',()=>{
  const placements=archetypes.map(()=>[]);
  const p={x:-186.22,y:65.92,z:-584.71,rotY:-.10,scaleX:.85,scaleY:1.05,scaleZ:.64};
  placements[4].push(p);
  const root=build(g=>addMeliteFrontages(g,archetypes,placements));
  const timber=root.children.find(m=>m.name.startsWith('Melite:timber:frontage'));
  const house=new T.Matrix4().makeRotationY(p.rotY)
    .scale(new T.Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
  const b=houseFittings(archetypes[4]).openings.find(o=>o.isWindow&&o.y>4&&Math.sin(o.a)<-.99);
  const frame=house.multiply(new T.Matrix4().makeRotationY(b.a).setPosition(b.x,b.y,b.z));
  const inverse=frame.clone().invert(),direction=new T.Vector3(0,0,-1).transformDirection(frame);
  for(const sign of [-1,1]){
    const depths=[.05,.039,.028].map(inset=>{
      const start=new T.Vector3(sign*(b.w/2-inset),b.h*.61,.14).applyMatrix4(frame);
      const hit=new T.Raycaster(start,direction,0,.2).intersectObject(timber,false)[0];
      return hit.point.applyMatrix4(inverse).z;
    });
    assert.ok(depths[0]>.001&&depths[0]<.025);
    assert.ok(depths[1]>.045&&depths[1]<.10);
    assert.ok(depths[2]>.11&&depths[2]<.13);
  }
});

test('the general residential streets share two short-range batches of sill details',()=>{
  const placements=archetypes.map((_,i)=>Array.from({length:40},(_,j)=>({
    x:350+i*20,y:78,z:200+j*20,rotY:i*.73,scaleX:1.1,scaleY:.94,scaleZ:.98,
  })));
  const root=build(g=>addMeliteFrontages(g,archetypes,placements));
  assert.equal(root.children.filter(m=>m.name.startsWith('neighborhoods:sill-')).length,2);
  for(const [name,kind] of [['linen','cloth'],['pottery','pottery']]){
    const mesh=root.getObjectByName('neighborhoods:sill-'+name);
    assert.equal(classifyFinish(mesh.material,mesh),kind);
    assert.ok(mesh.isInstancedMesh&&mesh.userData.filteredTrees);
    assert.ok(mesh.count>70&&mesh.count<200);
    assert.ok(mesh.geometry.index.count/3<700);
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    assert.ok(mesh.userData.streetDetailMaxDist<=45);
  }
});

test('the rings and eight studs of every door fit on the wood, including the narrow side wickets',()=>{
  const placements=archetypes.map((_,i)=>[{
    x:370+i*20,y:48,z:219,rotY:i*.64,scaleX:1.09,scaleY:.96,scaleZ:.93,
  }]);
  let frames;
  const root=build(g=>{frames=addMeliteFrontages(g,archetypes,placements)});
  const types={house:0,wicket:0,villa:0},mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  const frame=new T.Matrix4(),local=new T.Matrix4(),v=new T.Vector3();
  for(const [i,doors] of frames.entries()){
    if(!doors.length)continue;
    const p=placements[i][0],original=new T.Mesh(archetypes[i].wood,mat);
    const boards=new T.Mesh(shutterJoinery(archetypes[i],doors),mat);
    const inverse=new T.Matrix4().makeRotationY(p.rotY)
      .scale(new T.Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z).invert();
    for(const b of doors){
      const {kind,width,rail,lower,face}=doorLeaf(b);
      const hardware=root.getObjectByName('neighborhoods:door-ironwork-'+kind);
      assert.equal(classifyFinish(hardware.material,hardware),'bronze');
      assert.ok(hardware.userData.filteredTrees&&!hardware.castShadow);
      hardware.getMatrixAt(types[kind]++,frame);
      local.multiplyMatrices(inverse,frame);
      assert.ok(v.setFromMatrixPosition(local).distanceTo(new T.Vector3(b.x,b.y,b.z))<.0001);
      const c=Math.cos(b.a),s=Math.sin(b.a);
      const depth=(x,y,meshes)=>{
        const ray=new T.Raycaster(new T.Vector3(b.x+c*x+.22*s,b.y+y,b.z-s*x+.22*c),
          new T.Vector3(-s,0,-c),0,.25);
        return .22-ray.intersectObjects(meshes)[0].distance;
      };
      for(const t of [lower,.72])for(const f of [-.36,-.11,.11,.36])
        assert.ok(Math.abs(depth(f*width,t*b.h,[original,boards])-rail)<.0001);
      // The hanging ring stays connected to the plate on the first
      // board away from the central stile and inside both cross rails.
      const sign=kind==='wicket'?-1:1;
      const x=sign*width*.132,y=b.h*.48;
      assert.ok(Math.abs(depth(x,y,[original])-face)<.0001);
      assert.ok(Math.abs(depth(x,y,[boards])-face-.011)<.0001);
      const mesh=new T.Mesh(hardware.geometry,mat);
      mesh.matrixAutoUpdate=false;
      mesh.matrixWorld.copy(local);
      for(const t of [lower,.72])for(const f of [-.36,-.11,.11,.36])
        assert.ok(Math.abs(depth(f*width,t*b.h,[mesh])-rail-.0195)<.0002);
    }
  }
  for(const [type,count] of Object.entries(types)){
    const mesh=root.getObjectByName('neighborhoods:door-ironwork-'+type);
    assert.ok(count>0&&count===mesh.count);
    assert.ok(mesh.geometry.index.count/3<600);
  }
});

test('partial rush screens hang from open lintels and leave each sill clear',()=>{
  const placements=archetypes.map((_,arch)=>Array.from({length:12},(_,k)=>({
    x:410+arch*31,y:78,z:220+k*29,rotY:arch*.74,scaleX:.88,scaleY:1.08,scaleZ:1.12
  })));
  const windows=archetypes.map(h=>houseFittings(h).openings.filter(o=>o.isWindow));
  const root=build(g=>addMeliteFrontages(g,archetypes,placements));
  const mesh=root.getObjectByName('neighborhoods:rush-screens');
  assert.ok(mesh.isInstancedMesh&&mesh.userData.filteredTrees&&mesh.count>110);
  assert.equal(classifyFinish(mesh.material,mesh),'cloth');
  assert.ok(mesh.geometry.index.count/3<150);
  const m=new T.Matrix4(),frame=new T.Matrix4(),v=new T.Vector3(),size=new T.Vector3();
  const timber=archetypes.map(h=>new T.Mesh(h.wood,new T.MeshBasicMaterial({side:T.DoubleSide})));
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),0,.12);
  mesh.geometry.computeBoundingBox();
  const {min,max}=mesh.geometry.boundingBox;
  const drops=new Set(),tints=new Set();
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    v.setFromMatrixPosition(m);
    const a=Math.round((v.x-410)/31),k=Math.round((v.z-220)/29),p=placements[a][k];
    frame.makeRotationY(p.rotY).scale(size.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
    m.premultiply(frame.invert());
    v.setFromMatrixPosition(m);
    const b=windows[a].find(o=>Math.hypot(o.x-v.x,o.y+o.h-v.y,o.z-v.z)<.001);
    assert.ok(b,'open shutter at '+[a,k]);
    size.setFromMatrixScale(m);
    assert.ok(size.x*(max.x-min.x)<b.w-.05);
    assert.ok(-min.y*size.y<b.h-.08);
    assert.ok(min.z>.005&&max.z<.095);
    for(const x of [-.43,.43]){
      ray.ray.origin.set(x,-.07,.04).applyMatrix4(m);
      const lintel=ray.intersectObject(timber[a])[0];
      assert.ok(lintel&&Math.abs(lintel.point.y-b.y-b.h+.008)<.0001);
    }
    drops.add(Math.round(100*size.y/b.h));
    const tone=new T.Color();
    mesh.getColorAt(i,tone);
    tints.add(tone.getHex());
  }
  assert.ok(drops.size>26&&tints.size>4);
});

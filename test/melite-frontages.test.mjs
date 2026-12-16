import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {addMeliteFrontages,houseFittings,addWorkshopTables} from '../src/city/melite-frontages.js';
import {meliteStreet,workshopStore} from '../src/city/marble-workers.js';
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
  assert.ok(a.children.length>=3&&a.children.length<=5);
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

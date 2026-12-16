import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {maidenGeometry,offlineMonument} from '../pipeline/monument-models.mjs';
import {buildErechtheion} from '../src/world/athens_monuments.js';
import {erechtheionBase,erechtheionPlan,maidenHeight} from '../src/arch/erechtheion-plan.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {selectLocation} from '../tools/city-scenes.mjs';

const {world}=await prepareWorld();
const caryatidScan=await maidenGeometry();
const hall=offlineMonument(()=>buildErechtheion({caryatidScan}));
hall.updateMatrixWorld(true);
const plan=erechtheionPlan();
const base=hall.position.y;
const walk=buildAthensCrowds(null,{monuments:hall},{people:false}).walkableHeightAt;
const near=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,a+' should be '+b);
const at=(x,y,z)=>hall.localToWorld(new Vector3(x,y,z));
const first=(p,q)=>new Raycaster(p,q.clone().sub(p).normalize()).intersectObject(hall)[0];

test('the north, east and west gables expose the painted field without a projecting relief',()=>{
  const fields=hall.getObjectsByProperty('name','roof-pediment-tympanum-blue');
  assert.equal(fields.length,2);
  let checked=0;
  for(const field of fields){
    field.geometry.computeBoundingBox();
    const {max}=field.geometry.boundingBox;
    const ends=field.parent.rotation.y?[1]:[-1,1];
    for(const end of ends){
      const probe=offset=>field.localToWorld(new Vector3(.018,.47*max.y,end*(max.z+offset)));
      const hit=first(probe(.2),probe(-.1));
      assert.equal(hit.object.name,field.name);
      near(hit.distance,.2);
      checked++;
    }
  }
  assert.equal(checked,3);
});

test('the six scanned supports bear on a single slab in opposing groups of three',()=>{
  const bounds=mesh=>{
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix);
  };
  const {south}=plan;
  const caps=bounds(hall.getObjectByName('erechtheion:caryatid-capitals'));
  const underside=hall.getObjectByName('erechtheion:caryatid-soffit');
  const beamY=bounds(underside).min.y+underside.parent.position.y;
  near(caps.max.y,beamY);
  const west=hall.getObjectsByProperty('name','erechtheion:caryatid-west');
  const east=hall.getObjectsByProperty('name','erechtheion:caryatid-east');
  assert.equal(west.length,3);
  assert.equal(east.length,3);
  for(const m of [...east,...west]){
    const b=bounds(m);
    near(b.min.y,south.top);
    near(b.max.y,beamY-south.capital);
    near(b.max.y-b.min.y,maidenHeight);
    assert.ok(b.max.y>caps.min.y);
    const {x,z}=m.position;
    const support=first(at(x,beamY-.005,z),at(x,beamY+.02,z));
    assert.equal(support.object,underside);
  }
  const knee=m=>{
    const p=m.geometry.attributes.position;
    let left=0,right=0;
    for(let i=0;i<p.count;i++){
      if(p.getY(i)<.64||p.getY(i)>.82)continue;
      if(p.getX(i)>0)left=Math.max(left,p.getZ(i));
      else right=Math.max(right,p.getZ(i));
    }
    return left-right;
  };
  assert.ok(knee(west[0])>.06 && knee(east[0])<-.06);
  const a=west[0].geometry.index,b=east[0].geometry.index;
  for(let i=0;i<a.count;i+=3){
    assert.equal(a.getX(i),b.getX(i+1));
    assert.equal(a.getX(i+1),b.getX(i));
    assert.equal(a.getX(i+2),b.getX(i+2));
  }
});

test('east and north orders stand on separate levels and collide at their true axes',()=>{
  near(base,erechtheionBase(heightAt));
  const n=plan.north;
  near(n.floor-2*.30,-3*.19-3.24);
  for(const [side,axes,floor,height] of [['north',n.columns,n.floor,n.height],['east',plan.east,0,6.58]]){
    const columns=hall.getObjectsByProperty('name','erechtheion:'+side+'-column');
    assert.equal(columns.length,6);
    for(const [i,[x,z]] of axes.entries()){
      const column=columns[i];
      near(column.position.x,x);
      near(column.position.z,z);
      column.geometry.computeBoundingBox();
      near(column.geometry.boundingBox.min.y+column.position.y,floor);
      near(column.geometry.boundingBox.max.y+column.position.y,floor+height);
      const p=at(x,floor,z);
      near(walk(p.x,p.z),p.y);
      assert.equal(world.resolveCapsule(p.x+.05,p.z,p.y).hitTag,'monument:erechtheion-col');
    }
  }
});

test('walk from the gate, around the olive and through the passage without a step or invisible barrier',()=>{
  const {court,north}=plan;
  const path=[[0,court.gate],[2.6,-18.2],[2.6,north.passage],[6.5,north.passage],
    [6.5,-9.76],[9.5,-9.76],[9.5,-4.07]];
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i];
    for(let j=0;j<=50;j++){
      const p=at(x+(u-x)*j/50,north.floor,z+(v-z)*j/50);
      near(walk(p.x,p.z),p.y);
      const resolved=world.resolveCapsule(p.x,p.z,p.y);
      assert.equal(resolved.hitTag,null);
    }
  }
  const wall=at(5.01,north.floor,north.passage+1.10);
  assert.equal(world.resolveCapsule(wall.x,wall.z,wall.y).hitTag,'monument:erechtheion');
});

test('the centre rays land on the actual sculptures, olive, grille and north colonnade',()=>{
  const targets={porch:'erechtheion:caryatid-east',v015:'erechtheion:caryatid-west',
    v016:'erechtheion:north-column',olive:'Pandroseion:sacred-olive',
    gateway:'Pandroseion:sacred-olive',screen:'erechtheion:west-grille'};
  for(const v of selectLocation('erechtheion').views){
    let eye,aim;
    if(v.walk){
      const [x,z,yaw,pitch]=v.walk;
      const floor=walk(x,z);
      assert.equal(world.resolveCapsule(x,z,floor).hitTag,null);
      eye=new Vector3(x,floor+1.68,z);
      aim=eye.clone().add(new Vector3(-Math.sin(yaw),Math.tan(pitch),-Math.cos(yaw)));
    }else{
      const [x,z]=v.posXZ,[u,w]=v.targetXZ;
      eye=new Vector3(x,heightAt(x,z)+v.dy,z);
      aim=new Vector3(u,heightAt(u,w)+v.tdy,w);
    }
    assert.equal(first(eye,aim)?.object.name,targets[v.id],v.id);
  }
});

test('east, south and west approaches rise in walkable steps and the retaining faces stop entry',()=>{
  for(const [x,z,u,v] of [[0,17,0,7.5],[-18,-4,-10.7,-4],[-18,-8,-9,-8],[0,-32,0,-18]]){
    let previous;
    for(let i=0;i<=160;i++){
      const p=at(x+(u-x)*i/160,0,z+(v-z)*i/160);
      const h=walk(p.x,p.z);
      if(i>0)assert.ok(Math.abs(h-previous)<.2,'abrupt change of '+(h-previous)+' at '+[x,z,u,v,i]);
      assert.equal(world.resolveCapsule(p.x,p.z,h).hitTag,null);
      previous=h;
    }
  }
  for(const [x,z] of [[12.45,-7],[-7,-9.43]]){
    const p=at(x,0,z);
    assert.equal(world.resolveCapsule(p.x,p.z,walk(p.x,p.z)).hitTag,'monument:erechtheion-terrace');
  }
});

test('the open coffer, tiled slope and grating share a vertical sightline above the north recess',()=>{
  const {north:n}=plan,{x,z}=n.well;
  const up=new Vector3(0,1,0),down=new Vector3(0,-1,0);
  const trace=(hall,p,d)=>new Raycaster(p,d).intersectObject(hall)[0];
  for(const a of [-.35,0,.35])for(const b of [-.35,0,.35]){
    const eye=at(x+a,n.floor+1.2,z+b);
    assert.equal(trace(hall,eye,up),undefined);
  }
  const well=at(x,n.floor+1,z);
  assert.equal(trace(hall,well,down).object.name,'erechtheion:north-grate');
  const through=trace(hall,at(x+.05,n.floor+1,z+.05),down);
  assert.equal(through.object.name,'erechtheion:north-recess');
  near(through.point.y,base+n.floor-.113);
  assert.ok(heightAt(through.point.x,through.point.z)<through.point.y);
  assert.equal(world.resolveCapsule(well.x,well.z,base+n.floor).hitTag,'monument:erechtheion-well');
  const neighbour=at(x,n.floor+1,z-(n.d-1.33)/5);
  assert.equal(trace(hall,neighbour,up).object.name,'erechtheion:north-coffer-lids');
  const compare=offlineMonument(()=>buildErechtheion({caryatidScan,northOpening:false}));
  compare.updateMatrixWorld(true);
  assert.equal(trace(compare,well,up).object.name,'erechtheion:north-coffer-lids');
  near(trace(compare,well,down).point.y,base+n.floor);
  assert.equal(compare.getObjectByName('erechtheion:north-wellhead'),undefined);
});

test('both north door rings have a hollow centre and a solid lower arc',()=>{
  const {north:n}=plan;
  const rings=hall.getObjectByName('erechtheion:north-fittings');
  const direction=at(-1,0,0).sub(at(0,0,0)).normalize();
  for(const sign of [-1,1]){
    const hit=y=>new Raycaster(at(n.wall+.7,n.floor+y,n.z+sign*.24),direction,.05,.45)
      .intersectObject(rings)[0];
    assert.equal(hit(1.44-.083),undefined);
    assert.ok(hit(1.44-.166));
  }
});

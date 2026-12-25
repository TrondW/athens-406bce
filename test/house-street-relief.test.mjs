import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {houseFittings} from '../src/city/melite-frontages.js';
import {ivyPiers,addHouseIvy} from '../src/city/house-ivy.js';
import {addHouseTrim} from '../src/city/house-trim.js';
import {classifyFinish} from '../src/materials/gl-finish.js';
import {selectForGL} from '../src/world/tree-batches.js';

const houses=buildHouseArchetypes();
const material=new T.MeshBasicMaterial({side:T.DoubleSide});
const masonry=houses.map(h=>new T.Mesh(h.socle,material));
const wood=houses.map(h=>new T.Mesh(h.wood,material));
const plaster=houses.map(h=>new T.Mesh(h.wall,material));
const doors=houses.map(h=>houseFittings(h).openings.filter(b=>!b.isWindow));
const placements=houses.map((_,i)=>Array.from({length:16},(_,j)=>Object.freeze({
  x:i*40-340,y:41+j,z:j*40-300,rotY:i*.7+j*.11,scaleX:.89+i*.01,scaleY:.86+.02*j,scaleZ:1.12-j*.013,
})));
function makeGroup(){
  const group=new T.Group();
  addHouseIvy(group,houses,placements);
  addHouseTrim(group,houses,placements,doors);
  return group;
}
const scene=makeGroup();

test('ivy roots enter the stone cap and runners are backed by plaster clear of openings',()=>{
  const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.11);
  const back=new T.Raycaster(new T.Vector3(),new T.Vector3(),0,.16);
  let spots=0;
  for(const [i,house] of houses.entries()){
    for(const b of ivyPiers(house)){
      const s=Math.sin(b.a),c=Math.cos(b.a);
      down.ray.origin.set(b.x+.066*s,b.y+.07,b.z+.066*c);
      const [bed]=down.intersectObject(masonry[i]);
      assert.ok(bed&&Math.abs(bed.distance-.07)<.001,'unseated root on house '+i);
      back.ray.direction.set(-s,0,-c);
      for(const u of [-.84,.84])for(const v of [.11,b.height]){
        back.ray.origin.set(b.x+.12*s+u*c,b.y+v,b.z+.12*c-u*s);
        const [wall]=back.intersectObject(plaster[i]);
        assert.ok(wall&&Math.abs(wall.distance-.12)<.001,'exposed edge of house '+i);
      }
      const {position:r}=house.recess.attributes;
      for(let j=0;j+5<r.count;j+=6){
        const x=(r.getX(j)+r.getX(j+2))*.5-b.x,z=(r.getZ(j)+r.getZ(j+2))*.5-b.z;
        if(Math.abs(x*s+z*c)>.2)continue;
        const width=Math.hypot(r.getX(j)-r.getX(j+2),r.getZ(j)-r.getZ(j+2));
        assert.ok(Math.abs(x*c-z*s)>width+.86,'opening on '+i);
      }
      spots++;
    }
  }
  assert.ok(spots>125);
});

test('the slots and pegged joints seat on the plaster and timber after scaling',()=>{
  const local=new T.Matrix4(),inverse=new T.Matrix4(),scale=new T.Vector3(),origin=new T.Vector3();
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(),0,.25);
  assert.equal(scene.getObjectByName('neighborhoods:pediment'),undefined);
  for(const kind of ['air-slots','lintel-pegs','gate-pegs']){
    const mesh=scene.getObjectByName('neighborhoods:'+kind);
    assert.equal(classifyFinish(mesh.material,mesh),kind==='air-slots'?'stone':'wood');
    assert.ok(mesh.count>=16);
    for(let k=0;k<mesh.count;k++){
      mesh.getMatrixAt(k,local);
      origin.setFromMatrixPosition(local);
      const i=Math.round((origin.x+340)/40),p=placements[i][Math.round((origin.z+300)/40)];
      inverse.makeRotationY(p.rotY).scale(scale.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z).invert();
      local.premultiply(inverse);
      const slot=kind==='air-slots';
      const points=slot?[-.13,.13]:[-1,0,1];
      for(const x of points){
        ray.ray.origin.set(x,slot?.22:0,.145).applyMatrix4(local);
        ray.ray.direction.set(0,0,-1).transformDirection(local);
        const [hit]=ray.intersectObject((slot?plaster:wood)[i]);
        assert.ok(hit&&Math.abs(hit.distance-.145)<.0001,'unseated '+kind+' on '+i);
      }
    }
  }
});

test('the street batches are repeatable, nondegenerate and culled beyond the street',()=>{
  const other=makeGroup(),triangle=new T.Triangle();
  assert.equal(scene.children.length,7);
  const camera=new T.PerspectiveCamera(65,1.77,.12,1500);
  camera.position.set(0,400,0);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  for(const mesh of scene.children){
    const twin=other.getObjectByName(mesh.name);
    assert.ok(mesh.userData.filteredTrees&&mesh.receiveShadow&&!mesh.castShadow);
    assert.deepEqual(mesh.instanceMatrix.array,twin.instanceMatrix.array);
    assert.deepEqual(mesh.instanceColor.array,twin.instanceColor.array);
    const {index,attributes:{position:p,color}}=mesh.geometry;
    const plant=mesh.name.includes('ivy');
    if(plant)assert.equal(classifyFinish(mesh.material,mesh),'leaf');
    assert.ok(color.count===p.count&&color.array.every(Number.isFinite));
    // Leaves of natural size close by, a light form past fifteen metres.
    assert.ok(index.count/3<(!plant?600:mesh.userData.treeTier==='far'?2000:11500),mesh.name+" "+index.count/3);
    for(let i=0;i<index.count;i+=3){
      triangle.setFromAttributeAndIndices(p,index.getX(i),index.getX(i+1),index.getX(i+2));
      assert.ok(triangle.getArea()>1e-8,mesh.name+' triangle '+i/3);
    }
    selectForGL(mesh,camera,null);
    assert.equal(mesh.count,0);
  }
});

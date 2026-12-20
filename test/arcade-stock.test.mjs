import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,MeshBasicMaterial,Matrix4,Vector3,Raycaster,DoubleSide} from 'three/webgpu';
import {addArcadeStock} from '../src/city/arcade-stock.js';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {classifyFinish} from '../src/materials/gl-finish.js';

const shop=buildHouseArchetypes()[8];
const red={x:-469.619,y:61.42226,z:-301.124,rotY:1.62794,scaleX:1.0691,scaleY:1.05981,scaleZ:.8451};
const plots=Array.from({length:40},(_,i)=>Object.freeze({...red,x:red.x+21*i}));
const group=new Group();
addArcadeStock(group,plots);
const timber=group.getObjectByName('neighborhoods:arcade-timber-0');
const mat=new MeshBasicMaterial({side:DoubleSide});

test('all fitted shop parts follow the parcel and use per-instance distance culling',()=>{
  assert.equal(group.children.length,8);
  for(const [type,kind] of [['timber','wood'],['pottery','pottery'],['porch','pottery'],['linen','cloth']]){
    const used=new Set();
    for(const m of group.children.filter(m=>type==='pottery'?/pottery-\d/.test(m.name):m.name.includes(type))){
      assert.ok(m.userData.filteredTrees&&m.userData.streetDetailMaxDist<=55);
      assert.equal(classifyFinish(m.material,m),kind);
      const {attributes,index}=m.geometry;
      assert.ok(index.count/3<8000);
      for(const attr of Object.values(attributes))assert.ok(attr.array.every(Number.isFinite));
      const pose=new Matrix4();
      for(let k=0;k<m.count;k++){
        m.getMatrixAt(k,pose);
        const p=plots.find(p=>Math.abs(p.x-pose.elements[12])<.001);
        assert.ok(p&&!used.has(p));
        const expected=new Matrix4().makeRotationY(p.rotY)
          .scale(new Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
        assert.ok(pose.elements.every((n,i)=>Math.abs(n-expected.elements[i])<.0001));
        used.add(p);
      }
    }
    assert.equal(used.size,plots.length);
  }
});

test('goods stand on the cap, shelf and trestle inside the existing house collider',()=>{
  const wood=new Mesh(timber.geometry,mat),floor=new Mesh(shop.socle,mat);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.028);
  shop.wall.computeBoundingBox();
  assert.ok(shop.wall.boundingBox.containsBox(timber.geometry.boundingBox));
  for(const x of [2.57-.73,2.57+.73])for(const z of [4.09,4.56]){
    ray.ray.origin.set(x,.608,z);
    assert.ok(Math.abs(ray.intersectObject(floor)[0].point.y-.6)<.001);
  }
  ray.ray.origin.set(-1.836,1.553,3.32);
  assert.ok(Math.abs(ray.intersectObject(new Mesh(shop.wood,mat))[0].point.y-1.54)<.001);
  for(const m of group.children.filter(m=>/pottery-\d/.test(m.name))){
    assert.ok(shop.wall.boundingBox.containsBox(m.geometry.boundingBox));
    const p=m.geometry.attributes.position;
    for(const y of [1.315,1.608,2.5]){
      let samples=0;
      for(let i=0;i<p.count;i++){
        if(Math.abs(p.getY(i)-y)>.0001)continue;
        ray.ray.origin.set(p.getX(i),y+.01,p.getZ(i));
        if([4.2015,4.4485,3.172,3.492].some(z=>Math.abs(z-p.getZ(i))<.01))continue;
        const hit=ray.intersectObject(wood)[0];
        assert.ok(hit&&Math.abs(hit.point.y-y)<.001,'base unsupported at '+ray.ray.origin.toArray());
        samples++;
      }
      assert.ok(samples>32);
    }
  }
});

test('the cloth is fixed to the actual plate, with headroom on the shortest scaled porch',()=>{
  const beam=new Mesh(shop.wood,mat);
  for(const m of group.children.filter(m=>m.name.includes('linen'))){
    const {min,max}=m.geometry.boundingBox;
    assert.ok((min.y-.62)*.86>1.93&&max.z<7.34);
    const p=m.geometry.attributes.position;
    let n=0;
    for(let i=0;i<p.count;i++)if(Math.abs(p.getZ(i)-7.174)<.00001&&p.getY(i)>3.60){
      const ray=new Raycaster(new Vector3(p.getX(i),p.getY(i),7.20),new Vector3(0,0,-1),0,.03);
      assert.ok(ray.intersectObject(beam).length);
      n++;
    }
    assert.ok(n>=48);
  }
});

test('the two arcaded porch vessels are bedded on the plinth and clear the central stair',()=>{
  const mesh=group.getObjectByName('neighborhoods:arcade-pottery-porch');
  const p=mesh.geometry.attributes.position;
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.03);
  const plinth=new Mesh(shop.socle,mat);
  let feet=0;
  for(let i=0;i<p.count;i++){
    assert.ok(Math.abs(p.getX(i))>2.5);
    const [x,z,k]=p.getX(i)<0?[-3.06,5.76,1.15]:[2.856,5.82,1.22];
    assert.ok(Math.hypot(p.getX(i)-x,p.getZ(i)-z)<.22*k);
    if(p.getY(i)>.60001)continue;
    ray.ray.origin.set(p.getX(i),.61,p.getZ(i));
    assert.ok(Math.abs(ray.intersectObject(plinth)[0].point.y-p.getY(i))<.0001);
    feet++;
  }
  assert.ok(feet>=56);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Color,InstancedMesh,Matrix4,MeshBasicMaterial,PerspectiveCamera,Vector3} from 'three/webgpu';
import {wallFootprints,wallMargin} from '../src/city/wall-margin.js';
import {filterStaticInstances,selectForGL} from '../src/world/tree-batches.js';
import {bankAprons} from '../src/city/road-sections.js';
import {drawApproaches,originX,originZ,planSpan,planSide} from '../src/city/house-approaches.js';
import {gateCarts} from '../src/city/barrow.js';
import {ANCIENT_STREAMS,ANCIENT_ROADS,distToPolylineWithTangent,roadWidthAt,
  HISTORIC_GATES,THEMISTOCLEAN_WALL_RING as ring} from '../src/city/athens_master_plan.js';

test('the sorted planting strip matches a full scan after turns and rebasing',()=>{
  // The geometry centre is offset from the root, as on a bent flower stem.
  const g=new BoxGeometry(.6,.4,.7).translate(1.7,.2,0),m=new Matrix4();
  const eye=new PerspectiveCamera(65,1.6,.1,100);
  function batch(sorted){
    const mesh=new InstancedMesh(g,new MeshBasicMaterial(),512);
    mesh.userData.sortedByX=sorted;
    for(let i=0;i<mesh.count;i++){
      mesh.setMatrixAt(i,m.makeTranslation(.6*(i-256),0,(i%17)-8));
      mesh.setColorAt(i,new Color(i,0,0));
    }
    filterStaticInstances(mesh,.09,false,23);
    return mesh;
  }
  const sorted=batch(true),reference=batch(false);
  for(const [x,yaw,shift,rotation] of [[-58,Math.PI/2,0,0],[68,-Math.PI/2,-512,0],[153,.38,0,0],
    [0,1.17,-512,.31],[202,.79,0,0],[32,-.55,512,0]]){
    eye.position.set(x+shift,1.7,1);
    eye.rotation.set(-.12,yaw,0,'YXZ');
    eye.updateMatrixWorld();
    for(const mesh of [sorted,reference]){
      mesh.position.x=shift;
      mesh.rotation.y=rotation;
      mesh.updateMatrixWorld();
      selectForGL(mesh,eye,null);
    }
    assert.equal(sorted.count,reference.count);
    for(const key of ['instanceMatrix','instanceColor']){
      const end=sorted[key].itemSize*sorted.count;
      assert.deepEqual(sorted[key].array.subarray(0,end),reference[key].array.subarray(0,end));
    }
  }
});

test('wall contact shades both curtain edges and leaves the gate mouths open',()=>{
  const bounds=[...wallFootprints()],n=2560,span=2560;
  const data=new Uint8Array(2*n*n);
  drawApproaches(data,n,span,-1536,-1280,bounds,[],[]);
  const sampled=([x,z])=>data[2*(Math.floor(1536+x)+n*Math.floor(1280+z))];
  for(const [i,[x,z]] of ring.entries()){
    const [u,v]=ring[(i+1)%ring.length],len=Math.hypot(u-x,v-z);
    for(const side of [-1,1]){
      const x1=(x+u)/2-side*1.52*(v-z)/len,z1=(z+v)/2+side*1.52*(u-x)/len;
      assert.ok(sampled([x1,z1])>135);
    }
  }
  for(const g of HISTORIC_GATES)assert.equal(sampled(ring[g.idx]),0,g.id);
});

test('the gate wagons shelter the axle, both tyres and the rest, clearing the raised shafts',()=>{
  const n=planSide,data=new Uint8Array(2*n*n);
  drawApproaches(data,n,planSpan,originX,originZ,[...wallFootprints()],[],[]);
  let count=0;
  for(const {major,id,idx} of HISTORIC_GATES)if(major){
    for(const {x,z,rotY} of gateCarts(id,...ring[idx])){
      const c=Math.cos(rotY),s=Math.sin(rotY);
      function exposure(u,v){
        const i=Math.floor((x+c*u+s*v-originX)*n/planSpan);
        const j=Math.floor((z-s*u+c*v-originZ)*n/planSpan);
        return data[2*(i+n*j)];
      }
      const bed=exposure(0,0);
      assert.ok(bed>80&&bed<140);
      for(const w of [-.94,.94])assert.ok(exposure(w,0)>bed);
      assert.ok(exposure(0,1.72)>90);
      assert.equal(exposure(0,3.38),0);
      count++;
    }
  }
  assert.equal(count,18);
});

test('dry margins follow the rendered hill, clearing every road and water edge',()=>{
  const slope=(x,z)=>72+.033*x-.021*z;
  const g=wallMargin(slope),m=new Matrix4(),p=new Vector3();
  const passages=[...ANCIENT_ROADS,...bankAprons];
  assert.equal(g.children.length,3);
  for(const batch of g.children){
    assert.ok(batch.count>3200&&batch.count<7600&&batch.userData.filteredTrees);
    const c=batch.geometry.attributes.color;
    assert.ok(c?.count===batch.geometry.attributes.position.count&&c.array.every(Number.isFinite));
    assert.equal(batch.castShadow,false);
    assert.ok(batch.userData.streetDetailMaxDist<80);
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,m);
      const {x,y,z}=p.setFromMatrixPosition(m);
      const burial=slope(x,z)-y;
      assert.ok(burial>0&&burial<.06);
      for(const road of passages){
        const distance=distToPolylineWithTangent(x,z,road.pts).dist;
        assert.ok(distance-roadWidthAt(road,x,z)/2>.55);
      }
      for(const stream of Object.values(ANCIENT_STREAMS)){
        const distance=distToPolylineWithTangent(x,z,stream.pts).dist;
        assert.ok(distance-stream.width/2>1.5);
      }
    }
  }
});

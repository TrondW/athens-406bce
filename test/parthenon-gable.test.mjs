import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { parthenon } from '../src/arch/parthenon.js';
import { peripteralTemple } from '../src/arch/temple.js';
import { parthenonBands } from '../pipeline/parthenon-bands.mjs';

const temple = peripteralTemple(parthenon);
const { half, az, fA, ovE, yTop, yRidge, pitch, D } = temple.info.anchors;
const stone = new Mesh(temple.mb.marble.geometry(), new MeshBasicMaterial());
const front = az + fA + ovE;
const slope = Math.tan(pitch);
const signs = [-1, 1];

function fromGable(end, x, y, depth = 0.05) {
  const origin = new Vector3(x, y, end * (front + 0.5));
  const ray = new Raycaster(origin, new Vector3(0, 0, -end), 0, 0.5 + depth);
  return ray.intersectObject(stone, false);
}

test('every roof corner has one exposed stone face, with an upright return', () => {
  for (const end of signs) for (const side of signs) {
    // The end of the horizontal course formerly sat in exactly the same
    // plane as the rake. The overlapping fronts rendered black in Cycles.
    for (const inset of [0.07, 0.29, 0.56]) {
      const hits = fromGable(end, side * (half - inset), yTop + 0.45);
      assert.equal(hits.length, 1);
      assert.ok(Math.abs(hits[0].point.z - end * front) < 1e-5);
    }
    const origin = new Vector3(side * (half + 1), yTop + 0.45, end * (front - 0.4));
    const ray = new Raycaster(origin, new Vector3(-side, 0, 0), 0, 1.05);
    const hits = ray.intersectObject(stone, false);
    assert.equal(hits.length, 1);
    assert.ok(Math.abs(hits[0].point.x - side * half) < 1e-5);
    // The toe closes the small triangle below the sloping course.
    const foot = fromGable(end, side * (half - 0.48), yTop + 0.06);
    assert.equal(foot.length, 1);
    assert.ok(Math.abs(foot[0].point.z) < front);
  }
});

test('both ridges meet throughout the depth of the stone and its moulding', () => {
  for (const end of signs) for (const side of signs) {
    for (const h of [-0.48, -0.18, 0.295]) {
      const hits = fromGable(end, side * 0.033, yRidge + h);
      assert.equal(hits.length, 1);
      assert.ok(hits[0].face.normal.z * end > 0.9);
    }
    // A shortened tympanum used to leave an opening behind the figures.
    const inset = 3.7;
    const backing = fromGable(end, side * (half - inset), yTop + inset * slope - 0.07, 1.1);
    assert.equal(backing.length, 1);
    assert.ok(Math.abs(Math.abs(backing[0].point.z) - (az + fA - 0.07 * D)) < 1e-5);
  }
});

test('the painted bands end plumb at the same eave and ridge as the marble', () => {
  const trim = parthenonBands().getObjectByName('doric:raking-sima-madder');
  const points = trim.geometry.attributes.position;
  const joints = new Set();
  for (let i = 0; i < points.count; i++) {
    const x = Math.abs(points.getX(i)), end = Math.sign(points.getZ(i));
    assert.ok(x < 1e-5 || Math.abs(x - half) < 1e-5);
    const base = yTop + (half - x) * slope;
    const height = (points.getY(i) - base) * Math.cos(pitch) / D;
    assert.ok(Math.abs(height - 0.392) < 1e-5 || Math.abs(height - 0.4976) < 1e-5);
    joints.add([end, Math.round(points.getX(i))].join('/'));
  }
  assert.equal(joints.size, 6);
});

test('all 51 sculptural groups sit on the shelf clear of the backing and raking cornice, including after scan substitution',async()=>{
  const {Matrix4}=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {readFileSync}=await import('node:fs');
  const {buildParthenonPediments,pedimentCasts}=await import('../src/world/athens_sculptures.js');
  const scans={};
  for(const [type,id] of Object.entries(pedimentCasts)){
    const bytes=readFileSync(new URL('../external_assets/scans/'+id+'.glb',import.meta.url));
    const scene=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    scans[type]=scene.scene.getObjectByProperty('isMesh',true).geometry;
  }
  const mat=stone.material,pose=new Matrix4(),v=new Vector3();
  const rear=az+fA-.07*D+.03,lip=front-.02*D;
  for(const replacement of [null,scans]){
    const group=buildParthenonPediments({blue:mat,marbles:[mat,mat,mat],scans:replacement});
    const reins=group.getObjectByName('parthenon-chariots:bronze-reins');
    const lines=reins.geometry.attributes.position;
    assert.equal(lines.count,8*11*7);
    assert.ok(lines.array.every(Number.isFinite));
    for(const [driver,pair,side] of [['helios','dawn',-1],['selene','dusk',1]]){
      const driverMesh=group.getObjectByName('parthenon-ped:'+driver+'|0');
      driverMesh.getMatrixAt(0,pose);
      const hand=driverMesh.geometry.userData.hand.clone().applyMatrix4(pose);
      assert.equal(Math.sign(hand.x),side);
      const horses=group.getObjectByName('parthenon-ped:'+pair+'|0');
      assert.equal(horses.count,2);
      for(let k=0;k<horses.count;k++){
        horses.getMatrixAt(k,pose);
        for(const [j,bit] of horses.geometry.userData.bits.entries()){
          const end=bit.clone().applyMatrix4(pose);
          const start=((side<0?0:4)+k*2+j)*11*7;
          assert.ok(end.x>hand.x&&end.z>rear);
          assert.ok(v.fromBufferAttribute(lines,start).distanceTo(hand)<.010);
          assert.ok(v.fromBufferAttribute(lines,start+70).distanceTo(end)<.010);
        }
      }
    }
    let count=0;
    for(const mesh of group.children){
      if(!mesh.isInstancedMesh)continue;
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,pose);
        assert.ok(pose.determinant()>0);
        let min=Infinity,back=Infinity,toe=0,ceiling=Infinity;
        for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j).applyMatrix4(pose);
          const h=v.y-yTop;
          min=Math.min(min,h);
          back=Math.min(back,Math.abs(v.z));
          ceiling=Math.min(ceiling,(half-Math.abs(v.x))*slope-h);
          if(h<.045)toe=Math.max(toe,Math.abs(v.z));
        }
        assert.ok(Math.abs(min)<.00001,mesh.name+' base '+min);
        assert.ok(back>=rear+.01,mesh.name+' behind blue field');
        assert.ok(toe>0&&toe<=lip-.015,mesh.name+' beyond shelf');
        assert.ok(ceiling>=.025,mesh.name+' at cornice');
        count++;
      }
    }
    assert.equal(count,51);
  }
});

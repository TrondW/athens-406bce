import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { parthenon, plan } from '../src/arch/parthenon.js';
import { gableField, peripteralTemple } from '../src/arch/temple.js';
import { parthenonBands } from '../pipeline/parthenon-bands.mjs';

const temple = peripteralTemple({ ...parthenon, plan });
const { half, az, fA, ovE, yTop, yRidge, pitch, simaH } = temple.info.anchors;
const field = gableField(plan);
const stone = new Mesh(temple.mb.marble.geometry(), new MeshBasicMaterial());
const front = az + fA + ovE;
const slope = Math.tan(pitch);
const signs = [-1, 1];

function fromGable(end, x, y, depth = 0.04) {
  const origin = new Vector3(x, y, end * (front + 0.5));
  const ray = new Raycaster(origin, new Vector3(0, 0, -end), 0, 0.5 + depth);
  return ray.intersectObject(stone, false);
}

test('every roof corner has one exposed stone face, with an upright return', () => {
  for (const end of signs) for (const side of signs) {
    // The end of the horizontal course formerly sat in exactly the same
    // plane as the rake. The overlapping fronts rendered black in Cycles.
    // The lowest stone of the rake runs out to a point there.
    for (const inset of [0.29, 0.56, 1.2]) {
      const hits = fromGable(end, side * (half - inset), yTop + inset * slope / 2);
      assert.equal(hits.length, 1);
      assert.ok(Math.abs(hits[0].point.z - end * front) < 1e-5);
    }
    // On the long side the block of the lion stands 13 mm before the end of the rake.
    const origin = new Vector3(side * (half + 1), yTop + 0.05, end * (front - 0.4));
    const ray = new Raycaster(origin, new Vector3(-side, 0, 0), 0, 1.05);
    const hits = ray.intersectObject(stone, false);
    assert.ok(Math.abs(hits[0].point.x * side - half - 0.013) < 1e-5);
    assert.ok(hits.slice(1).every(hit => hit.point.x * side < half + 0.0002));
    // The gutter stands on the sloping course, its foot a little back.
    const foot = fromGable(end, side * (half - 0.48), yTop + 0.48 * slope + 0.05);
    assert.equal(foot.length, 1);
    assert.ok(Math.abs(foot[0].point.z) < front);
  }
});

test('both ridges meet throughout the depth of the stone and its moulding', () => {
  for (const end of signs) for (const side of signs) {
    for (const h of [-0.48, -0.18, 0.19]) {
      const hits = fromGable(end, side * 0.033, yRidge + h);
      assert.equal(hits.length, 1);
      assert.ok(hits[0].face.normal.z * end > 0.9);
    }
    // A shortened tympanum used to leave an opening behind the figures.
    const x = half - 3.7, under = yTop + (field.half - x) * slope;
    const backing = fromGable(end, side * x, under - 0.07, 1.1);
    assert.equal(backing.length, 1);
    assert.ok(Math.abs(Math.abs(backing[0].point.z) - field.back) < 1e-5);
    assert.ok(Math.abs(Math.abs(fromGable(end, side * x, under + 0.03)[0].point.z) - front) < 1e-5);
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
    const height = (points.getY(i) - base) * Math.cos(pitch) / simaH;
    assert.ok(Math.abs(height - 0.30) < 1e-5 || Math.abs(height - 0.74) < 1e-5);
    joints.add([end, Math.round(points.getX(i))].join('/'));
  }
  assert.equal(joints.size, 6);
});

test('all instanced figures sit on the shelf clear of the backing and raking cornice, including after scan substitution',async()=>{
  const {Matrix4}=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {readFileSync}=await import('node:fs');
  const {buildParthenonPediments,pedimentCasts}=await import('../src/world/athens_sculptures.js');
  const {easternGods}=await import('../src/arch/gable-gods.js');
  const scans={};
  for(const [type,id] of Object.entries(pedimentCasts)){
    const bytes=readFileSync(new URL('../external_assets/scans/'+id+'.glb',import.meta.url));
    const scene=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    scans[type]=scene.scene.getObjectByProperty('isMesh',true).geometry;
  }
  const mat=stone.material,pose=new Matrix4(),v=new Vector3();
  const rear=field.back+.03,lip=front-.04;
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
    const {westernGods}=await import('../src/sculpt/gable-west.js');
    const rows=[easternGods.map(g=>[g.left,g.right]),westernGods.map(([,,from,to])=>[from,to])];
    for(const mesh of group.children){
      if(!mesh.isInstancedMesh)continue;
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,pose);
        assert.ok(pose.determinant()>0);
        let min=Infinity,back=Infinity,toe=0,ceiling=Infinity,lo=Infinity,hi=-Infinity;
        for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j).applyMatrix4(pose);
          const h=v.y-yTop;
          min=Math.min(min,h);lo=Math.min(lo,v.x);hi=Math.max(hi,v.x);
          back=Math.min(back,Math.abs(v.z));
          ceiling=Math.min(ceiling,(field.half-Math.abs(v.x))*slope-h);
          if(h<.045)toe=Math.max(toe,Math.abs(v.z));
        }
        assert.ok(Math.abs(min)<.00001,mesh.name+' base '+min);
        assert.ok(back>=rear+.01,mesh.name+' behind blue field');
        assert.ok(toe>0&&toe<=lip-.015,mesh.name+' beyond shelf');
        assert.ok(ceiling>=.025,mesh.name+' at cornice');
        assert.ok(ceiling<.20*(field.half-Math.abs(lo+hi)/2)*slope+.05,mesh.name+' stands low under the cornice '+ceiling);
        rows[v.z>0?0:1].push(v.z>0?[lo,hi]:[-hi,-lo]);
      }
    }
    // The gable was full from corner to corner: no empty place, whoever has been carved and whoever still has a substitute.
    for(const [k,row] of rows.entries()){
      let edge=-13.5;
      for(const [from,to] of row.sort((a,b)=>a[0]-b[0])){assert.ok(from-edge<(Math.abs(from)>10?.75:.25)||edge===-13.5&&from<-12,(k?'west':'east')+' empty from '+edge+' to '+from);edge=Math.max(edge,to)}
      assert.ok(edge>12,'the row ends at '+edge);
    }
  }
});

test('the birth of Athena: the gods stand on the shelf, clear of wall and cornice, and touch each other',async()=>{
  const {readFileSync}=await import('node:fs');
  const {readCast}=await import('../src/sculpt/gallery.js');
  const {easternGods}=await import('../src/arch/gable-gods.js');
  const spans=[];
  for(const {figure:name,x,left,right} of easternGods){
    if(!name.startsWith('gable-'))continue;
    const b=readFileSync(new URL('../assets/sculpture/'+name+'.bin',import.meta.url));
    const p=readCast(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))[0].geometry.attributes.position;
    let floor=Infinity,rear=Infinity,toe=0,out=0,room=Infinity,lo=Infinity,hi=-Infinity;
    for(let i=0;i<p.count;i++){
      const [u,y,z]=[p.getX(i)+x,p.getY(i),p.getZ(i)];
      floor=Math.min(floor,y);rear=Math.min(rear,z);out=Math.max(out,z);if(y<.045)toe=Math.max(toe,z);
      room=Math.min(room,(field.half-Math.abs(u))*slope-y);lo=Math.min(lo,u);hi=Math.max(hi,u);
    }
    const flies=name==='gable-nike';
    assert.ok(flies?floor>1.5:Math.abs(floor)<.03,name+' floor '+floor);
    assert.ok(rear>=.03,name+' behind the blue field '+rear);
    assert.ok(toe<=field.depth-.015,name+' beyond the shelf '+toe);
    assert.ok(out<=field.depth+.16,name+' leans out '+out);
    assert.ok(room>=.03,name+' at the cornice '+room);
    assert.ok(Math.abs(lo-left)<.03&&Math.abs(hi-right)<.03,name+' takes '+lo+' to '+hi);
    spans.push([lo,hi,name]);
  }
  // A group and not a row of single pieces: each reaches into the space of the next.
  for(let i=1;i<spans.length;i++)assert.ok(spans[i][0]<spans[i-1][1]+.05||spans[i-1][1]<-6||spans[i][0]>6||spans[i][0]-spans[i-1][1]>.5,spans[i][2]+' stands apart '+(spans[i][0]-spans[i-1][1]));
});

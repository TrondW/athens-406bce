import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import * as T from 'three/webgpu';
import {readSeats,seatDetail} from '../src/living/seated-detail.js';

const data=readFileSync(new URL('../src/data/seated-distance.bin',import.meta.url));
const seats=readSeats(data);
test('distant spectators use complete poses, valid indices and the source UV and color domains',()=>{
  assert.ok(seats.size>=8);
  const sources=new Set();
  for(const [key,{vertices,faces,geometry:g}] of seats){
    const [name,slot]=key.split('/');
    sources.add(name);
    assert.ok(!/chiton|himation/.test(slot));
    // Source scans live outside Git. Also verify the original mesh
    // signature when the asset library is installed on this machine.
    const url=new URL('../external_assets/scans/citizens/'+name+'.glb',import.meta.url);
    if(existsSync(url)){
      const glb=readFileSync(url);
      const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
      const part=doc.meshes[0].primitives.find(p=>doc.materials[p.material].name===slot);
      assert.equal(doc.accessors[part.attributes.POSITION].count,vertices);
      assert.equal(doc.accessors[part.indices].count,3*faces);
    }
    assert.ok(g.index.count/3<faces);
    const {position:p,normal:n,uv,color}=g.attributes;
    for(const a of [n,uv,color])assert.equal(a.count,p.count);
    assert.ok(g.boundingBox.min.y>-.026 && g.boundingBox.max.y<1.65);
    for(let i=0;i<p.count;i++)assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<.001,key);
  }
  assert.equal(sources.size,4);
  assert.throws(()=>readSeats(data.subarray(0,-2)));
  assert.throws(()=>readSeats(Buffer.concat([data,Buffer.alloc(1)])));
  const bad=Buffer.from(data);bad.writeUInt16LE(65535,bad.length-2);
  assert.throws(()=>readSeats(bad));
});

test('a close seat restores the full batch, a long lens holds detail, and clothing and motion stay aligned',()=>{
  const key='citizen_seated_man';
  const {vertices,faces}=seats.get(key+'/mat_skin');
  const source=new T.BufferGeometry();
  source.setAttribute('position',new T.BufferAttribute(new Float32Array(vertices*3),3));
  source.setIndex(new T.BufferAttribute(new Uint16Array(faces*3),1));
  const motion=new T.InstancedBufferAttribute(new Float32Array(8),4);
  source.setAttribute('aCitMotion',motion);
  const cloth=new T.BoxGeometry();
  const master=new T.InstancedMesh(cloth,new T.MeshBasicMaterial(),2);
  const skin=new T.InstancedMesh(source,new T.MeshBasicMaterial(),2);
  skin.name='citizens:theatre-seated_man:mat_skin';
  master.userData._pbrSiblings=[skin];
  master.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,0));
  master.setMatrixAt(1,new T.Matrix4().makeTranslation(0,0,-34));
  const select=seatDetail(master,seats,key);
  const camera=new T.PerspectiveCamera(50,16/9);
  const place=(z,height=810)=>select(0,0,z,camera,height);
  place(52);
  assert.notEqual(skin.geometry,source);
  assert.equal(skin.geometry.attributes.aCitMotion,motion);
  assert.equal(master.geometry,cloth);
  place(29);
  assert.notEqual(skin.geometry,source);
  place(12);
  assert.equal(skin.geometry,source);
  place(29);
  assert.equal(skin.geometry,source);
  place(52,2160);
  assert.equal(skin.geometry,source);
  place(52);
  camera.zoom=3;camera.updateProjectionMatrix();
  place(52);
  assert.equal(skin.geometry,source);
});

test('near and distant spectators keep their own skin, motion and clothing through a zoom and turn',()=>{
  const key='citizen_seated_man',row=seats.get(key+'/mat_skin'),n=25;
  const group=new T.Group(),cloth=new T.BoxGeometry(),material=new T.MeshBasicMaterial();
  const master=new T.InstancedMesh(cloth,material,n);
  master.name='citizens:theatre-seated_man';
  for(let i=0;i<n;i++)master.setMatrixAt(i,new T.Matrix4().makeTranslation(i/100,0,i%3===0?-8:-44));
  master.computeBoundingSphere();
  const full=new T.BufferGeometry();
  full.setAttribute('position',new T.BufferAttribute(new Float32Array(3*row.vertices),3));
  full.setIndex(new T.BufferAttribute(new Uint16Array(3*row.faces),1));
  const skin=new T.InstancedMesh(full,material,n);
  skin.name=master.name+':mat_skin';
  skin.instanceMatrix=master.instanceMatrix;
  skin.boundingSphere=master.boundingSphere;
  skin.userData.streetDetailMaxDist=185;
  const motion=new T.InstancedBufferAttribute(new Float32Array(n*4),4);
  const dye=new T.InstancedBufferAttribute(new Float32Array(n*3),3);
  for(let i=0;i<n;i++){motion.setW(i,.25+i);dye.setX(i,i+.5)}
  full.setAttribute('aCitMotion',motion);full.setAttribute('aCitSkin',dye);
  group.add(master,skin);
  const audience=[master,skin];
  master.userData._pbrSiblings=[skin];
  const camera=new T.PerspectiveCamera(50,16/9);
  const choose=seatDetail(master,seats,key,audience);
  assert.equal(audience.length,3);
  const back=audience[2];
  assert.equal(back.count,0);
  assert.equal(back.parent,group);
  assert.equal(back.material,skin.material);
  assert.equal(back.userData.streetDetailMaxDist,185);
  const verify=(z,nearCount)=>{
    choose(0,0,z,camera,810);
    assert.equal(master.geometry,cloth);
    assert.equal(master.count,n);
    assert.equal(skin.count+back.count,n);
    let near=0;
    const found=new Set();
    for(const m of [skin,back]){
      if(m.geometry.index===full.index)near+=m.count;
      else assert.equal(m.geometry.index,row.geometry.index);
      for(let j=0;j<m.count;j++){
        const i=Math.round(m.instanceMatrix.array[16*j+12]*100);
        assert.equal(m.geometry.attributes.aCitMotion.getW(j),motion.getW(i));
        assert.equal(m.geometry.attributes.aCitSkin.getX(j),dye.getX(i));
        if(nearCount===9)assert.equal(m.geometry.index===full.index,i%3===0);
        found.add(i);
      }
    }
    assert.equal(near,nearCount);
    assert.equal(found.size,n);
  };
  verify(0,9);
  const version=back.instanceMatrix.version;
  verify(0,9);
  assert.equal(back.instanceMatrix.version,version);
  motion.setW(7,-1);motion.needsUpdate=true;
  dye.setX(3,.125);dye.needsUpdate=true;
  verify(0,9);
  assert.ok(back.instanceMatrix.version>version);
  // Move the distant row through 57, 63, 57 and 52 projected pixels.
  // The near row stays full even when the camera is past it.
  verify(-21,9);
  verify(-23,n);
  verify(-21,n);
  verify(-19,9);
  camera.zoom=3;camera.updateProjectionMatrix();
  verify(0,n);
  assert.equal(skin.instanceMatrix,master.instanceMatrix);
  camera.zoom=1;camera.updateProjectionMatrix();
  verify(80,0);
  assert.equal(skin.instanceMatrix,master.instanceMatrix);
  camera.rotateY(Math.PI);camera.updateMatrixWorld();
  verify(0,n);
  camera.rotateY(-Math.PI);camera.updateMatrixWorld();
  verify(0,9);
});

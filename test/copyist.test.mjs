import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BoxGeometry,BufferGeometry,Float32BufferAttribute,Vector3} from 'three/webgpu';
import {copyistRoll,fitGrip} from '../src/living/papyrus.js';
import {fitCut,readCut} from '../src/living/copyist.js';
import {beardMask} from '../src/living/groom.js';
import {applyFitting} from '../src/living/portrait.js';
import {tailor} from '../src/living/drape.js';
import {crc32} from 'node:zlib';

test('both hands use the fitted scan and a bad last vertex cannot partially deform it',()=>{
  const file=readFileSync(new URL('../src/data/copyist_hand.bin',import.meta.url));
  const fit=Uint8Array.from(file).buffer,signature=file.readUInt32LE(4);
  const skin=new BufferGeometry();
  for(const name of ['position','normal'])skin.setAttribute(name,
    new Float32BufferAttribute(new Float32Array(14517*3),3));
  assert.throws(()=>fitGrip(skin,fit,signature+1));
  assert.throws(()=>fitGrip(skin,fit.slice(0,-1),signature));
  const damaged=fit.slice(0);
  new DataView(damaged).setUint16(damaged.byteLength-11,65535,true);
  assert.throws(()=>fitGrip(skin,damaged,signature));
  assert.ok(skin.attributes.position.array.every(x=>x===0));
  fitGrip(skin,fit,signature);
  const {position,normal}=skin.attributes;
  const v=new Vector3();
  let changed=0;
  for(let i=0;i<position.count;i++){
    const size=v.fromBufferAttribute(normal,i).length();
    if(!size)continue;
    assert.ok(Math.abs(size-1)<.008);
    assert.ok(v.fromBufferAttribute(position,i).length()<.064);
    changed++;
  }
  assert.equal(changed,file.readUInt32LE(8));
});

test('the roll and spindle share a single axis in the copyist’s hand',()=>{
  const center=new Vector3(-.11864,.99376,.319);
  const axis=new Vector3(-.04261,.44518,.89443).normalize();
  for(const wood of [false,true]){
    const g=copyistRoll(wood);
    const {position,normal,uv,color}=g.attributes;
    assert.ok(g.index.array.every(i=>i<position.count));
    assert.ok([normal,uv,color].every(a=>a.count===position.count&&a.array.every(Number.isFinite)));
    const v=new Vector3();
    let radius=0,reach=0;
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).sub(center);
      const t=v.dot(axis);
      reach=Math.max(reach,Math.abs(t));
      radius=Math.max(radius,v.addScaledVector(axis,-t).length());
    }
    assert.ok(Math.abs(radius-(wood?.0107:.033))<1e-6);
    assert.ok(Math.abs(reach-(wood?.1525:.1275))<1e-6);
  }
});

test('Blender waves are tied to the right scalp and stay registered to the eyes',()=>{
  const data=readFileSync(new URL('../src/data/copyist.bin',import.meta.url));
  const bytes=Uint8Array.from(data).buffer, signature=data.readUInt32LE(4);
  assert.throws(()=>readCut(bytes,0));
  assert.throws(()=>readCut(bytes.slice(0,-2),signature));
  const bad=bytes.slice(0);
  new DataView(bad).setUint16(bad.byteLength-2,65535,true);
  assert.throws(()=>readCut(bad,signature));
  const cut=readCut(bytes,signature);
  const cap=new BoxGeometry(.13,.11,.17);
  const rig={eye:[-.045,1.613,.037]};
  const mesh=fitCut(cap,rig,cut), {position,normal,color}=mesh.attributes;
  assert.equal(position.count,cut.count+cap.attributes.position.count);
  assert.equal(mesh.index.count,cap.index.count+cut.indices.length);
  for(let i=cap.attributes.position.count;i<position.count;i++){
    assert.ok(Math.abs(position.getX(i)-rig.eye[0])<.11);
    assert.ok(Math.abs(position.getY(i)-rig.eye[1])<.15);
    assert.ok(Math.abs(position.getZ(i)-rig.eye[2])<.21);
    assert.equal(color.getZ(i),1);
    assert.ok(Math.abs(1-Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i)))<.009);
  }
});

test('facial hair leaves the mouth and eye sockets clear and shades the chin',()=>{
  for(const x of [-.015,0,.015]) assert.equal(beardMask(x,-.068,.015),0);
  assert.equal(beardMask(.031,0,.015),0);
  assert.ok(beardMask(.018,-.10,.015)>.9);
  const samples=Array.from({length:16},(_,i)=>beardMask(.04,-i*.005,-.004));
  assert.ok(samples.filter(s=>s>.02&&s<.98).length>=3);
});


for(const [actor,model] of [['copyist','hero_demosthenes'],['myrto','hero_woman_hebe']])
test(actor+' costume visibility matches the current cloth and rejects a displaced garment',()=>{
  const bytes=readFileSync(new URL('../src/data/'+actor+'_contact.bin',import.meta.url));
  const cloth=tailor(model);
  const offset=12+bytes.readUInt32LE(8);
  const {position,color}=cloth.attributes;
  assert.equal(bytes.readUInt32LE(offset),crc32(new Uint8Array(position.array.buffer)));
  assert.equal(bytes.readUInt32LE(offset+4),position.count);
  const dummy=new BoxGeometry();
  dummy.setAttribute('color',new Float32BufferAttribute(new Float32Array(dummy.attributes.position.count*3).fill(1),3));
  const substitute=Buffer.alloc(12+dummy.attributes.position.count);
  substitute.write('FIT1');
  substitute.writeUInt32LE(crc32(new Uint8Array(dummy.attributes.position.array.buffer)),4);
  substitute.writeUInt32LE(dummy.attributes.position.count,8);
  const contact=Uint8Array.from(Buffer.concat([substitute,bytes.subarray(offset)])).buffer;
  const wrong=cloth.clone().translate(.001,0,0);
  assert.throws(()=>applyFitting(contact,dummy,wrong));
  assert.equal(dummy.attributes.color.getX(0),1);
  const before=color.array.slice();
  applyFitting(contact,dummy,cloth);
  assert.ok(color.array.some((v,i)=>i%3===0&&v<before[i]-.1));
  assert.ok(color.array.every((v,i)=>i%3===0?v<=before[i]:v===before[i]));
});

test('bronze fasteners stay on separate triangles from the cloth and gilded thread',()=>{
  for(const id of ['hero_demosthenes','hero_woman_hebe','hero_sophocles','hero_philosopher','hero_woman_chiton']){
    const g=tailor(id);
    const {color,position}=g.attributes;
    let pins=0, cloth=0;
    for(let j=0;j<g.index.count;j+=3){
      const a=g.index.getX(j), b=g.index.getX(j+1), c=g.index.getX(j+2);
      const metal=color.getZ(a)>4.5;
      assert.equal(metal,color.getZ(b)>4.5);
      assert.equal(metal,color.getZ(c)>4.5);
      if(metal&&position.getY(a)>1.2)pins++;
      if(!metal)cloth++;
    }
    assert.ok(pins>400&&cloth>5000,id);
  }
});

test('Myrto wears a continuous woven fillet over her parted waves',()=>{
  const bytes=readFileSync(new URL('../src/data/myrto.bin',import.meta.url));
  const data=Uint8Array.from(bytes).buffer,hash=bytes.readUInt32LE(4);
  const cut=readCut(data,hash);
  assert.ok(cut.band>1000&&cut.count>cut.band);
  const cap=new BoxGeometry(.13,.11,.17);
  const g=fitCut(cap,{eye:[0,1.517,0]},cut);
  const {color,position}=g.attributes, start=position.count-cut.count+cut.band;
  const last=position.count-1;
  assert.ok(Array.from(cut.indices).includes(cut.count-1));
  assert.ok(color.getY(start)===1&&color.getY(last)===1);
  for(let i=start;i<=last;i++){
    assert.ok(color.getY(i)===1||color.getY(i)===2);
    assert.ok(color.getZ(i)===0);
    assert.ok(position.getY(i)>1.50&&position.getY(i)<1.616);
  }
  assert.equal(color.getZ(start-1),1);
  const bad=data.slice(0);
  new DataView(bad).setUint32(bad.byteLength-4,cut.count+1,true);
  assert.throws(()=>readCut(bad,hash));
});

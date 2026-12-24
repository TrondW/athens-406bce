// The new hands and feet: their data, the clean cut where they meet the body, and their place in the fine sun map.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {readLimbs,stump,forearms,alongForearm} from '../src/living/limbs.js';
import {NearShade} from '../src/living/near-shade.js';

const read=n=>{const b=readFileSync(new URL(`../generated/people/limbs-${n}.bin`,import.meta.url));return readLimbs(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
for(const name of ['man_a','woman_a'])test(`${name}: two hands, two feet, twenty nails, on the crowd's own joints`,()=>{
  const {a,bones,planes}=read(name),n=a.position.length/3;
  assert.equal(planes.length,4);assert.ok(a.index.length/3<=11500,`${a.index.length/3} triangles`);
  let top=0;for(const i of a.index)top=Math.max(top,i);assert.ok(top<n);
  const nails=new Map(),low=[0,0],used=new Set();
  for(let i=0;i<n;i++){
    let sum=0,most=0,bone='';for(let k=0;k<4;k++){const w=a.weights[4*i+k];sum+=w;if(w)used.add(bones[a.joints[4*i+k]]);if(w>most){most=w;bone=bones[a.joints[4*i+k]]}}
    assert.ok(Math.abs(sum-65535)<8,`weights ${sum}`);
    const [x,y]=[a.position[3*i],a.position[3*i+1]].map(v=>v*2/32767);if(y<.3)low[+(x>0)]=Math.min(low[+(x>0)],y);
    if(a.digit[4*i]/255*8-3>.2)nails.set(bone,(nails.get(bone)??0)+1);
  }
  for(const b of used)assert.match(b,/^[LR]_(Hand|Forearm|Finger[0-4][12]?|Foot|Toe0|Calf)$/);
  for(const s of 'LR'){
    for(let f=0;f<5;f++)assert.ok([...nails.keys()].some(b=>b.startsWith(`${s}_Finger${f}`)),`${s} finger ${f} has no nail`);
    assert.ok([...nails.keys()].some(b=>b===`${s}_Toe0`),`${s} toes have no nails`);
  }
  assert.ok(low.every(y=>y>-.006),`a sole under the ground: ${low}`);
});

const tube=()=>{const g=new T.CylinderGeometry(.03,.03,.4,16,12,true),n=g.attributes.position.count;g.setAttribute('bi',new T.BufferAttribute(new Uint8Array(4*n).map((_,i)=>i%4===0?3:0),4));g.setAttribute('bw',new T.BufferAttribute(new Float32Array(4*n).map((_,i)=>i%4===0?1:0),4));return g};
test('body and limb are cut along one plane and share a narrow band',()=>{
  const plane=[[0,1,0,.013,0,0,0,.5,.0075]],arm=stump(tube(),plane),hand=stump(tube(),plane,true),area=g=>{let s=0;const a=new T.Vector3(),b=a.clone(),c=a.clone(),p=g.attributes.position,q=g.index.array;for(let i=0;i<q.length;i+=3){a.fromBufferAttribute(p,q[i]);b.fromBufferAttribute(p,q[i+1]).sub(a);c.fromBufferAttribute(p,q[i+2]).sub(a);s+=b.cross(c).length()/2}return s};
  const ends=g=>{let lo=9,hi=-9;for(const i of g.index.array){const y=g.attributes.position.getY(i);lo=Math.min(lo,y);hi=Math.max(hi,y)}return [lo,hi]};
  assert.ok(Math.abs(ends(arm)[0]-.013)<1e-6);assert.ok(Math.abs(ends(hand)[1]-.0205)<1e-6);
  // Nothing is lost and nothing doubled but the band.
  const whole=area(tube()),band=whole*.0075/.4;assert.ok(Math.abs(area(arm)+area(hand)-whole-band)<1e-6*whole+1e-8);
  for(const g of [arm,hand])for(let i=0;i<g.attributes.bw.count;i++){let s=0;for(let k=0;k<4;k++)s+=g.attributes.bw.getComponent(i,k);assert.ok(Math.abs(s-1)<1e-5)}
});

test('a raised arm and its hand stand in the fine sun map, legs and feet do not',()=>{
  const near=new NearShade(),pose=new T.MeshBasicMaterial();pose.userData.pose=1;
  near.use(()=>new T.MeshBasicMaterial(),g=>g);
  // One triangle each: chest, forearm, thigh; then hand and foot. x and y as the body rests.
  const shape=list=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(list.flatMap(([x,y])=>[x,y,0,x+.01,y,0,x,y+.01,0])),3));g.setIndex(list.flatMap((_,i)=>[3*i,3*i+1,3*i+2]));return new T.Mesh(g,pose)};
  const body=near.twin({key:'body-men',levels:[shape([[.05,1.35],[.45,1.08],[.10,.60]])]});
  assert.deepEqual([...body.geometry.index.array],[0,1,2,3,4,5]);
  const fine=shape([[.70,.90],[.70,.91],[.13,.04]]),plain=shape([[.70,.90],[.13,.04]]),hands=near.twin({key:'limbs-men',levels:[fine,plain]});
  assert.deepEqual([...hands.geometry.index.array],[0,1,2]);
  const cloth=near.twin({key:'tunic',levels:[shape([[.05,1.35],[.45,1.08]])]});assert.deepEqual([...cloth.geometry.index.array],[0,1,2]);
});

test('a turned hand turns the forearm with it and the wrist keeps its girth',()=>{
  // Two arms along x, elbow at .3, wrist at .55; the left hand lies turned by 170 degrees and a little bent.
  const at=x=>new T.Matrix4().makeTranslation(x,1,0),rig={index:{L_Forearm:0,L_Hand:1,R_Forearm:2,R_Hand:3},rest:[at(.3),at(.55),at(-.3),at(-.55)],columns:4};
  const lift=new T.Matrix4().makeRotationZ(.5),turn=170*Math.PI/180,wrist=new T.Matrix4().makeTranslation(.55,1,0).multiply(new T.Matrix4().makeRotationY(.2)).multiply(new T.Matrix4().makeRotationX(turn)).multiply(new T.Matrix4().makeTranslation(-.55,-1,0));
  const joints=[lift,lift.clone().multiply(wrist),lift,lift],data=new Float32Array(4*12);
  joints.forEach((m,b)=>{const e=m.elements;for(let r=0;r<3;r++)for(let c=0;c<4;c++)data[12*b+4*r+c]=e[4*c+r]});
  const texture=new T.DataTexture(data,12,1,T.RGBAFormat,T.FloatType),out=forearms({texture,rows:1,width:12,clips:{}},rig),W=out.texture.image.data;
  assert.equal(out.width,24);assert.equal(out.texture.image.width,24);assert.deepEqual([...W.subarray(0,48)],[...data]);
  const joint=b=>{const o=12*b;return new T.Matrix4().set(...W.subarray(o,o+12),0,0,0,1)};
  // The right hand is not turned: its two joints follow the forearm.
  for(const b of [6,7])joint(b).elements.forEach((v,i)=>assert.ok(Math.abs(v-lift.elements[i])<1e-5));
  const arm=new T.CylinderGeometry(.027,.027,.25,12,20,true).rotateZ(Math.PI/2).translate(.425,1,0),n=arm.attributes.position.count;
  const plain=new T.BufferAttribute(new Uint8Array(4*n),4),w=new Float32Array(4*n);
  for(let i=0;i<n;i++){const t=(arm.attributes.position.getX(i)-.3)/.25,h=T.MathUtils.smoothstep(t,.8,1)*.5;plain.setComponent(i,1,1);w[4*i]=1-h;w[4*i+1]=h}
  arm.setAttribute('bi',plain);arm.setAttribute('bw',new T.BufferAttribute(w,4));
  const girth=()=>{
    const p=new T.Vector3(),v=new T.Vector3(),rings=new Map();
    for(let i=0;i<n;i++){v.set(0,0,0);let sum=0;for(let k=0;k<4;k++){const q=arm.attributes.bw.getComponent(i,k);sum+=q;if(q)v.addScaledVector(p.fromBufferAttribute(arm.attributes.position,i).applyMatrix4(joint(arm.attributes.bi.getComponent(i,k))),q)}
      assert.ok(Math.abs(sum-1)<1e-5);const x=Math.round(arm.attributes.position.getX(i)*1e4);rings.has(x)?rings.get(x).push(v.clone()):rings.set(x,[v.clone()])}
    return Math.min(...[...rings.values()].map(r=>{const c=r.reduce((s,q)=>s.add(q),new T.Vector3()).divideScalar(r.length);return Math.max(...r.map(q=>q.distanceTo(c)))}))/.027;
  };
  const before=girth();alongForearm(arm,rig);const after=girth();
  assert.ok(before<.3,`the old wrist kept ${before}`);assert.ok(after>.68,`the new arm keeps ${after}`);
  // A second call changes nothing.
  const once=[...arm.attributes.bw.array];alongForearm(arm,rig);assert.deepEqual([...arm.attributes.bw.array],once);
});

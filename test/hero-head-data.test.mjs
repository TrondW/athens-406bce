import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {readHeroHead,headGeometry,headRegion,heroFace,eyeGeometry,growth,lidLines,slimNeck,NECK} from '../src/game/hero-head-data.js';

const file=readFileSync(new URL('../generated/people/hero-head.bin',import.meta.url)),H=readHeroHead(file.buffer.slice(file.byteOffset,file.byteOffset+file.length));
const at=(p,i)=>new T.Vector3().fromArray(p,3*i),sides=['Left','Right'];
const names=[...['eyeBlink','eyeSquint','eyeWide','eyeLookDown','eyeLookUp','eyeLookIn','eyeLookOut','browDown','browOuterUp','cheekSquint','noseSneer','mouthSmile','mouthFrown','mouthDimple','mouthStretch','mouthPress','mouthLowerDown','mouthUpperUp','mouth','jaw'].flatMap(n=>sides.map(s=>n+s)),
  'browInnerUp','jawOpen','jawForward','mouthClose','mouthFunnel','mouthPucker','mouthRollLower','mouthRollUpper','mouthShrugLower','mouthShrugUpper','cheekPuff','tongueOut'];

test('three meshes over one list of points, within their budgets',()=>{
  // Hair, stubble and body are made on these points: from round 3 on their number is fixed. Who changes it makes hero-hair.bin and hero-body.bin anew in the same step.
  assert.equal(H.points,20154);
  assert.ok(file.length<3e6,'the file is '+file.length);
  const {near,middle,light}=H.tier;assert.ok(near.triangles>=25000&&near.triangles<=40000,String(near.triangles));assert.ok(middle.triangles<12000);assert.ok(light.triangles<3000);
  assert.ok(light.points<middle.points&&middle.points<near.points&&near.points===H.points&&H.points<65536);
  for(const t of H.tiers){
    // Since round 4 the middle one draws the good teeth of the near one, which stand in one run at the end of the list: `beyond`. Its own points had no biting edges, and at four metres he spoke with stumps.
    const g=headGeometry(H,t.name),i=g.index.array,[from,to]=t.beyond??[0,0];assert.equal(g.attributes.position.count,t.beyond?to:t.points);assert.ok(i.every(k=>k<t.points||k>=from&&k<to));assert.equal(!!t.beyond,t.name==='middle');
    assert.ok(g.attributes.position.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite));
    const eye=(H.eyes[0].centre[1]+H.eyes[1].centre[1])/2;g.computeBoundingBox();assert.ok(Math.abs(eye-1.686)<.002);assert.ok(g.boundingBox.max.y>eye+.10&&g.boundingBox.max.y<eye+.13);
  }
});
test('under the jaw the neck runs straight down before it opens to the shoulders; jaw, chin and the rim under the clothes stay as made, and the normals follow',()=>{
  const near=new Set(H.a.index.subarray(H.tier.near.parts[0].start,H.tier.near.parts[0].start+H.tier.near.parts[0].count)),as=i=>[0,1,2].map(k=>H.a.position[3*i+k]/32767*H.scale.position+H.origin[k]);let moved=0,most=0;
  for(const i of near){const o=as(i),p=at(H.position,i),by=Math.hypot(o[0]-p.x,o[1]-p.y,o[2]-p.z);most=Math.max(most,by);if(by>1e-6)moved++;
    if(o[1]<NECK.from[0]||o[1]>NECK.to[1]||o[2]>NECK.front[1])assert.ok(by<1e-6,'a point outside the neck moved: '+o);assert.ok(Math.abs(p.x)<=Math.abs(o[0])+1e-6)}
  for(const i of H.loops.rim)assert.ok(H.position[3*i+1]<NECK.from[0]);
  assert.ok(moved>300,moved+' points');assert.ok(most>.004&&most<.008,'most '+most);
  // A cylinder of radius 6 cm: after the narrowing its normals must be those of the narrowed surface.
  const f=(a,y)=>[.06*Math.sin(a),y,.06*Math.cos(a)-.05],P=(a,y)=>{const p=new Float32Array(f(a,y)),n=new Float32Array([Math.sin(a),0,Math.cos(a)]);slimNeck(p,n,1);return [new T.Vector3(...p),new T.Vector3(...n)]};
  for(const y of [1.515,1.53,1.56,1.60,1.61])for(const a of [.6,1.2,1.9,2.6]){const h=1e-3,[,n]=P(a,y),u=P(a+h,y)[0].sub(P(a-h,y)[0]),v=P(a,y+h)[0].sub(P(a,y-h)[0]);assert.ok(u.cross(v).normalize().dot(n)>.9995||u.negate().dot(n)>.9995,`normal at ${y}, ${a}`)}
});
test('the lightest mesh has no mouth, but no hole in its place either',()=>{
  const {start,count}=H.tier.light.parts[0],p=H.a.position,id=new Map(),of=i=>{const k=[0,1,2].map(c=>p[3*i+c]).join();if(!id.has(k))id.set(k,i);return id.get(k)},edges=new Set();
  for(let i=start;i<start+count;i+=3)for(let k=0;k<3;k++)edges.add(of(H.a.index[i+k])+','+of(H.a.index[i+(k+1)%3]));
  const lip=at(H.position,H.marks.mouthCornerL);let open=0;for(const e of edges){const [a,b]=e.split(',');if(a!==b&&!edges.has(b+','+a)&&at(H.position,+a).distanceTo(lip)<.075&&Math.abs(H.position[3*a+1]-lip.y)<.03)open++}
  assert.equal(open,0,open+' open edges between the lips');
});
test('the skin is one closed sheet: open only at the rim under the cloth and deep behind the eyeballs',()=>{
  const g=headGeometry(H),p=g.attributes.position.array,part=H.tier.near.parts[0],id=new Map(),of=i=>{const k=[0,1,2].map(c=>Math.round(p[3*i+c]*1e6)).join();if(!id.has(k))id.set(k,i);return id.get(k)},edges=new Map();
  for(let i=0;i<part.count;i+=3)for(let k=0;k<3;k++){const a=of(g.index.array[i+k]),b=of(g.index.array[i+(k+1)%3]);if(a===b)continue;const e=a<b?a+','+b:b+','+a;edges.set(e,(edges.get(e)??0)+1)}
  let rim=0,socket=0;
  for(const [e,n] of edges)if(n===1){const v=at(p,+e.split(',')[0]),behind=H.eyes.some(o=>v.distanceTo(new T.Vector3().fromArray(o.centre))<.035&&v.z<o.centre[2]+.012);if(behind)socket++;else{assert.ok(v.y<1.53,`an open edge at ${v.toArray().map(x=>x.toFixed(3))}`);rim++}}
  assert.ok(rim>60&&socket>20);assert.equal(H.loops.rim.length,new Set(H.loops.rim).size);assert.ok(H.loops.rim.length>50);
});
test('weights sum to one and hang on joints the skeleton has; the jaw can hang on MJaw',()=>{
  const {skinWeight:w,skinIndex:k}=H.a;for(let i=0;i<H.points;i++){assert.equal(w[4*i]+w[4*i+1]+w[4*i+2]+w[4*i+3],255);assert.ok(k[4*i]<H.bones.length)}
  const joints=['Pelvis','Spine2','Neck','Head','MJaw','L_Clavicle','R_Clavicle'],g=headGeometry(H,'near',joints,{jawJoint:true}),q=g.attributes,sum=i=>[0,1,2,3].reduce((s,c)=>s+q.skinWeight.array[4*i+c],0),share=(i,n)=>[0,1,2,3].reduce((s,c)=>s+(joints[q.skinIndex.array[4*i+c]]===n?q.skinWeight.array[4*i+c]:0),0);
  for(let i=0;i<H.points;i++)assert.equal(sum(i),255);
  assert.ok(share(H.marks.labiomental,'MJaw')>240,'the chin');assert.ok(share(H.marks.tip,'Head')===255,'the nose');assert.ok(share(H.marks.lowerLip,'MJaw')>240);assert.ok(share(H.marks.cupidDip,'MJaw')<10);
  assert.throws(()=>headGeometry(H,'near',['Head']));
});
test('the 52 names, each of them moving something in the near and the middle mesh',()=>{
  assert.deepEqual([...H.shapes.filter(s=>!s.between).map(s=>s.name)].sort(),[...names].sort());
  for(const tier of ['near','middle']){
    const g=headGeometry(H,tier),f=heroFace(H,g),rest=g.attributes.position.array.slice();
    for(const n of names){assert.ok(f.set({[n]:1}));let far=0;const p=g.attributes.position.array;for(let i=0;i<p.length;i++)far=Math.max(far,Math.abs(p[i]-rest[i]));assert.ok(far>.0006&&far<.04,`${n} in ${tier}: ${far}`);f.set({[n]:0})}
    assert.deepEqual(g.attributes.position.array,rest,'the face comes back to rest exactly');
  }
  const f=heroFace(H,headGeometry(H,'light'));assert.ok(f.set({jawOpen:1}));assert.equal(f.set({jawOpen:1}),false);assert.throws(()=>f.set({grin:1}));
});
test('lids lie on the eyeballs, open and shut, and shut they meet',()=>{
  const g=headGeometry(H),f=heroFace(H,g),p=g.attributes.position.array;
  for(const [e,s] of [[H.eyes[0],'L'],[H.eyes[1],'R']]){
    const c=new T.Vector3().fromArray(e.centre),up=H.loops['lidUp'+s],low=H.loops['lidLow'+s],gap=()=>Math.max(...up.slice(3,8).map(i=>Math.min(...low.map(k=>Math.abs(p[3*i+1]-p[3*k+1])+Math.abs(p[3*i]-p[3*k])*.2))));
    assert.ok(e.r>.0115&&e.r<.0135,'the ball has a man\'s size');assert.ok(gap()>.007,'open '+gap());
    for(const w of [0,.25,.5,.75,1]){f.set({eyeBlinkLeft:w,eyeBlinkRight:w});for(const i of [...up,...low])assert.ok(at(p,i).distanceTo(c)>e.r-.0002,`${s} ${w}: a lid point ${(1e3*(at(p,i).distanceTo(c)-e.r)).toFixed(2)} mm in the ball`);
      // The clear front of the eye stands out by a millimetre; a lid passing over it stays before it.
      if(w)for(const i of up.slice(3,8))if(Math.abs(p[3*i+1]-c.y)<.004)assert.ok(at(p,i).distanceTo(c)>e.r+.0007,`${s} ${w}: ${(1e3*(at(p,i).distanceTo(c)-e.r)).toFixed(2)}`)}
    assert.ok(gap()<.0025,'shut '+gap());f.set({eyeBlinkLeft:0,eyeBlinkRight:0});
  }
  // Measured from the ball's own middle: the white at r, the clear front up to 1.2 mm before it.
  const b=eyeGeometry(H).attributes.position,v=new T.Vector3(),r=H.eyes[0].r;for(let i=0;i<b.count;i++){const l=v.fromBufferAttribute(b,i).length();assert.ok(l>r-1e-5&&l<r+.0012,String(l))}
});
test('the jaw opens the mouth and mouthClose shuts it again',()=>{
  const g=headGeometry(H),f=heroFace(H,g),p=g.attributes.position.array,y=n=>p[3*H.marks[n]+1],gap=()=>y('cupidDip')-y('lowerLip'),rest=gap();
  f.set({jawOpen:1});const open=gap();assert.ok(open-rest>.012,'opens '+(open-rest));f.set({mouthClose:1});assert.ok(gap()-rest<.25*(open-rest),'closes to '+(gap()-rest));
});
test('one flat layout in the unit square, regions where they belong, hair along the skin',()=>{
  assert.ok(H.a.uv.every(v=>v>=0&&v<=65535));const y=n=>H.position[3*H.marks[n]+1],mean=name=>{const r=headRegion(H,name).array,c=new T.Vector3();let w=0;for(let i=0;i<H.points;i++){c.addScaledVector(at(H.position,i),r[i]);w+=r[i]}assert.ok(w>1000,name);return c.multiplyScalar(1/w)};
  assert.ok(mean('scalp').y>y('earTopL')&&mean('beard').y<y('subnasale')&&mean('brow').y>H.eyes[0].centre[1]+.008&&Math.abs(mean('lip').y-y('stomion'))<.004);
  for(const n of ['tip','earLobeL','earLobeR','stomion'])assert.ok(H.a.scalp[H.marks[n]]<20&&H.a.beard[H.marks[n]]<130,n);
  const v=new T.Vector3();let off=0,n=0;for(let i=0;i<H.points;i++)if(H.a.scalp[i]>128||H.a.beard[i]>128){growth(H,i,v);n++;if(Math.abs(v.dot(at(H.normal,i)))>.12)off++}assert.ok(off/n<.02,`${off} of ${n} stand off the skin`);
  assert.ok(growth(H,H.marks.labiomental,v).y<-.5,'the beard grows down');
});
test('an expression writes whole places: what others have laid over a point goes at its first touch and is not added to',()=>{
  const g=headGeometry(H,'near'),face=heroFace(H,g),p=g.attributes.position.array,clean=headGeometry(H,'near'),one=heroFace(H,clean);
  one.set({jawOpen:.3});for(let i=0;i<H.points;i++)p[3*i]+=.004;face.set({jawOpen:.3});
  const q=clean.attributes.position.array,s=H.shape.jawOpen;for(let r=s.start;r<s.start+s.count;r++){const i=H.a.dAt[r];assert.equal(p[3*i],q[3*i])}
});

// The shut lid is drawn from this measure: the dark row of the lashes at 0, the fold of the lid above it.
test('the shut lids: the edge of the lid lies on the line of the lashes from corner to corner, the fold a centimetre above it, and the cheek nowhere near',()=>{
  const L=lidLines(H),skin=H.tier.near.parts[0],seen=new Set(H.a.index.subarray(skin.start,skin.start+skin.count));assert.equal(L.length,2*H.points);assert.ok(L.every(Number.isFinite));
  for(const s of ['L','R']){
    const ring=[...H.loops['lidRing'+s]],across=ring.map(i=>L[2*i+1]);for(const i of ring)assert.ok(Math.abs(L[2*i])<.7,s+' '+L[2*i]);assert.ok(Math.min(...across)<-.98&&Math.max(...across)>.98);
    for(const i of H.loops['crease'+s])assert.ok(L[2*i]>6&&L[2*i]<11.5,s+' fold '+L[2*i]);
  }
  // Nobody else may think that he lies on that line: a black stroke once ran down beside the nose.
  const p=H.position;let n=0;for(const i of seen)if(Math.abs(L[2*i])<1&&Math.abs(L[2*i+1])<.9){const d=Math.min(...H.eyes.map(e=>Math.hypot(p[3*i]-e.centre[0],p[3*i+1]-e.centre[1],p[3*i+2]-e.centre[2])));assert.ok(d<.0185,'a point '+(1000*d).toFixed(1)+' mm from the ball on the line of the lashes');n++}assert.ok(n>200,n+'');
  // Between two neighbours the measure never turns over: a line of the wrong place would be drawn in that triangle.
  let turned=0;for(let i=skin.start;i<skin.start+skin.count;i+=3){const q=[0,1,2].map(k=>H.a.index[i+k]),h=q.map(k=>L[2*k]);if(Math.max(...h)>50&&Math.min(...h)<-50&&q.every(k=>p[3*k+2]>.06&&Math.abs(L[2*k+1])<1.3))turned++}assert.equal(turned,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createLiveFronts} from '../src/world/live-fronts.js';

// One street: a long plastered wall facing south, with two doors in it.
function street(){
  const root=new T.Group(),lime=new T.MeshStandardMaterial(),wood=new T.MeshStandardMaterial();
  lime.name='athens-house-plaster';wood.name='athens-house-wood';
  const wall=new T.Mesh(new T.BoxGeometry(60,3.4,4),lime);wall.name='house-wall';wall.position.set(130,51.7,98);root.add(wall);
  for(const x of [118,141]){const d=new T.Mesh(new T.BoxGeometry(1.3,2.2,.12),wood);d.name='house-door';d.position.set(x,51.1,100.02);root.add(d)}
  return root;
}
function walk(stops,houses=[],walkableHeightAt=()=>50){
  const root=street(),cylinders=[];
  const fronts=createLiveFronts({houses,root,heightAt:()=>50,walkableHeightAt,collisionWorld:{addCylinder:c=>cylinders.push(c)}});
  fronts.finishSurvey();
  for(const [x,z] of stops)for(let i=0;i<400;i++)fronts.update(x,z);
  const goods=fronts.group.children.find(m=>m.isBatchedMesh),M=new T.Matrix4(),at=[];
  for(let i=0;i<goods.instanceCount;i++){goods.getMatrixAt(i,M);at.push([+M.elements[12].toFixed(3),+M.elements[13].toFixed(3),+M.elements[14].toFixed(3)])}
  return {fronts,at,cylinders,goods};
}

test('goods stand against the wall and leave both doorways clear',()=>{
  const {at,cylinders}=walk([[130,106]]);
  assert.ok(at.length>8,'only '+at.length);
  assert.ok(cylinders.length>2);
  for(const [x,,z] of at){
    const off=Math.max(Math.abs(x-130)-30,Math.abs(z-98)-2);
    assert.ok(off>-.05&&off<.6,`${x},${z} is ${off} m off the wall`);
  }
  for(const c of cylinders)for(const x of [118,141])assert.ok(Math.hypot(c.cx-x,c.cz-100.4)>c.radius+.62,'blocks the door at '+x);
});

test('what hangs on a peg hangs from it, and what stands at a wall stands on the ground',async()=>{
  const {standing,hung}=await import('../src/world/house-front-kit.js'),{modelBook}=await import('../src/world/house-fronts.js'),model=modelBook();
  assert.deepEqual(Object.keys(hung).filter(n=>n in standing),[],'a name on both lists gives the standing thing at the height of the peg');
  for(const [list,low,high] of [[standing,-.12,.02],[hung,-1.4,-.10]])for(const n in list)for(let seed=0;seed<3;seed++){
    const g=model(n,seed);g.computeBoundingBox();const y=g.boundingBox.min.y;assert.ok(y>=low&&y<=high,`${n} ${seed}: its lowest point lies at ${y.toFixed(2)}`)}
  for(const n in hung){const g=model(n,0);assert.ok(g.boundingBox.max.y<.35,`${n} reaches ${g.boundingBox.max.y.toFixed(2)} above its peg`)}
});
test('nothing stands on the treads of a flight along the wall, but a landing carries goods like the ground',()=>{
  // Up to the east from 122 to 134 in treads of .8 m, each a hand high; then a landing.
  const n=x=>Math.max(0,Math.min(15,Math.floor((x-122)/.8))),steps=(x,z)=>50+(z<101.6?n(x)*.18:0);
  const {cylinders}=walk([[130,106]],[],steps);
  const on=cylinders.filter(c=>c.cx>122.8&&c.cx<133.6);assert.deepEqual(on.map(c=>[c.cx,c.minY]),[]);
  assert.ok(cylinders.some(c=>c.cx<122||c.cx>134),'the rest of the street has its goods');assert.ok(walk([[130,106]]).cylinders.some(c=>c.cx>122.4&&c.cx<133.6),'and so has this wall without the flight');
});
test('the same walk lays out the same street',()=>{
  assert.deepEqual(walk([[130,106]]).at,walk([[130,106]]).at);
});

test('a yard is laid out once, hidden far away and shown again unchanged',()=>{
  const {fronts,goods,at}=walk([[130,106]]);
  const visible=()=>goods.instanceCount,near=visible();
  assert.ok(near>8);
  fronts.update(600,600);assert.equal(visible(),0);
  for(let i=0;i<20;i++)fronts.update(130,106);
  assert.equal(visible(),near);assert.equal(goods.instanceCount,at.length);
});

test('an ordinary house front is broken up by doors, shops and windows, never twice alike side by side',()=>{
  const house={cx:130,cz:98,halfW:30,halfD:2,rotY:0};
  const {fronts,cylinders}=walk([[130,106]],[house]),M=new T.Matrix4();
  const parts=fronts.group.children.find(m=>m.name==='front:parts'),doors=fronts.group.children.find(m=>m.name==='front:openings');
  assert.ok(parts.instanceCount>=9,'only '+parts.instanceCount);
  assert.ok(doors.count>=5,'only '+doors.count+' openings');
  const at=[];for(let i=0;i<parts.instanceCount;i++){parts.getMatrixAt(i,M);if(M.elements[14]>99.9)at.push([M.elements[12],parts.getGeometryIdAt(i)])}
  at.sort((a,b)=>a[0]-b[0]);for(let i=1;i<at.length;i++)assert.notEqual(at[i][1],at[i-1][1],'two alike at '+at[i][0]);
  for(const x of [118,141])for(const c of cylinders)assert.ok(Math.hypot(c.cx-x,c.cz-100.4)>c.radius+.62,'blocks the door at '+x);
  // Without a house behind it the wall keeps its own openings.
  assert.equal(walk([[130,106]]).fronts.group.children.find(m=>m.name==='front:parts').instanceCount,0);
});

test('every part of a street front has room in the batch, with its lighter shape for the sun',async()=>{
  const {fronts,frontPart}=await import('../src/world/street-front-kit.js'),{shadeForm}=await import('../src/core/shade-form.js');
  let corners=0;
  for(const [name,f] of Object.entries(fronts))for(let v=0;v<f.versions;v++){const {geometry:g}=frontPart(name,v);corners+=g.attributes.position.count+shadeForm(g).attributes.position.count}
  assert.ok(corners<380000,corners);
});

test('no image hangs on a wall before its niche is there',async()=>{
  const {smallSites}=await import('../src/sculpt/small-things.js');
  const houses=[{cx:130,cz:98,halfW:30,halfD:2,rotY:0}];let niches=0;
  for(const shift of [0,40,80,120]){
    const root=street();root.children.forEach(m=>{m.position.x+=shift});
    const fronts=createLiveFronts({houses:houses.map(h=>({...h,cx:h.cx+shift})),root,heightAt:()=>50,walkableHeightAt:()=>50,collisionWorld:{addCylinder(){}}});
    fronts.finishSurvey();const before=smallSites().length;
    for(let i=0;i<500;i++){
      // The first view is dressed at once; from afar each step does a little.
      fronts.update(i?130+shift:900,106);const shown=fronts.partList().filter(p=>p.name==='shrine');niches=Math.max(niches,shown.length);
      for(const s of smallSites().slice(before))if(Math.abs(s.y-51)<.4)assert.ok(shown.some(p=>Math.hypot(p.x-s.x,p.z-s.z)<.2),`step ${i}: ${s.name} at ${s.x.toFixed(1)},${s.z.toFixed(1)} without a niche`);
    }
  }
  assert.ok(niches>0,'no niche was laid, so nothing was tested');
});

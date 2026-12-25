// Loose stones, beams and jars lie on the ground as it is drawn, even where the slope bends (B278).
// The stones of older monuments in the city wall fill their course (B279).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {fetch}=globalThis;globalThis.fetch=async p=>new Response(readFileSync(new URL('..'+p,import.meta.url)));
const {loadAthensTerrain}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();globalThis.fetch=fetch;
const {Mesh,Vector3}=await import('three');
const {atticaGround}=await import('../src/world/attica-ground.js'),{openPlaces}=await import('../src/city/open-ground.js'),{placeShape}=await import('../src/city/place-shapes.js');
const {floorGap,pieces,settled}=await import('../src/world/settle.js'),{stoneFaces,courseBed,stoneBed}=await import('../src/city/kerameikos-stone.js');
const {wallCells}=await import('../src/city/outworks.js'),{outworkModel,spoliaWidth}=await import('../src/world/outworks-kit.js');

const leaned=(o,g)=>{const h=(u,v)=>atticaGround(o.x+u,o.z+v),m=new Mesh(g),n=new Vector3((h(-1.5,0)-h(1.5,0))*o.lean,3,(h(0,-1.5)-h(0,1.5))*o.lean).normalize();
  m.position.set(o.x,h(0,0),o.z);m.quaternion.setFromUnitVectors(new Vector3(0,1,0),n);m.rotateY(o.yaw);return m};
test('no stone, jar or beam of an open place floats over the bend of a slope or sinks into it',()=>{
  const shapes=new Map(),bad=[];let before=0;
  for(const o of openPlaces().filter(o=>/play|wood|dump|building/.test(o.use))){
    if(!shapes.has(o.kind))shapes.set(o.kind,placeShape(o.kind));
    const g=shapes.get(o.kind),{of,box}=pieces(g),mesh=leaned(o,g),gap=floorGap(mesh,atticaGround),own=settled(g,mesh,atticaGround),low=new Float32Array(box.length).fill(1e9);
    assert.equal(own.attributes.position.count,g.attributes.position.count);
    for(let i=0;i<of.length;i++)low[of[i]]=Math.min(low[of[i]],own.attributes.position.getY(i));
    // How high each small piece now stands over the soil, against how high it was made to stand.
    for(const [i,[x0,x1,z0,z1,y]] of box.entries())if(Math.max(x1-x0,z1-z0)<.7){const h=gap((x0+x1)/2,(z0+z1)/2);before=Math.max(before,Math.abs(h));if(Math.abs(low[i]-h-y)>.14)bad.push(o.id+' '+(low[i]-h-y).toFixed(2))}
  }
  assert.ok(before>.2,'the ground does bend');assert.deepEqual(bad,[]);
});
test('a reused stone fills its course: above the soil, below the brick, its neighbours cut to fit',()=>{
  const stations=Array.from({length:81},(_,i)=>({x:400+i*6.4*.8,z:-800+i*6.4*.6,y:90.2+.03*i,d:i*6.4})),half=2.4,{cells,spolia}=wallCells([{stations,half,nx:-.6,nz:.8,towers:[]}]);
  assert.ok(spolia.length>4,spolia.length+'');
  const olds=cells.flatMap(c=>c.old.map(o=>({...o,c})));assert.equal(olds.length,spolia.length);
  for(const [i,o] of olds.entries()){
    const s=spolia[i],{part}=o.c,at=u=>part[0].y+(part.at(-1).y-part[0].y)*u/(part.at(-1).d-part[0].d),y=o.row*courseBed;
    assert.ok(y>Math.max(at(o.from),at(o.to))+.03&&y+courseBed<Math.min(at(o.from),at(o.to))+stoneBed);
    assert.ok(Math.abs(s.y-y-courseBed/2)<1e-9&&Math.abs(o.to-o.from-spoliaWidth[+s.kind.at(-1)])<1e-9);
    // No block of the course is laid behind it.
    const f=stoneFaces(o.c.seed,{square:true});f.steps(part,half+.05,{old:o.c.old});const p=f.finish('near',null).geometry.attributes.position,n=[-.6,.8].map(v=>v*Math.sign((s.x-part[0].x)*-.6+(s.z-part[0].z)*.8));
    for(let k=0;k<p.count;k++){const dx=p.getX(k)-s.x,dz=p.getZ(k)-s.z,along=Math.abs(dx*.8+dz*.6),out=dx*n[0]+dz*n[1];if(along<(o.to-o.from)/2-.05&&Math.abs(out)<.06)assert.ok(Math.abs(p.getY(k)-s.y)>courseBed/2-.03,'a block behind '+s.kind)}
  }
  for(const [i,a] of spolia.entries())for(const b of spolia.slice(i+1))assert.ok(a.kind!==b.kind||Math.hypot(a.x-b.x,a.z-b.z)>60);
  for(let k=0;k<4;k++){const g=outworkModel('spolia'+k,0);g.computeBoundingBox();assert.ok(g.boundingBox.max.z<.012&&g.boundingBox.max.y<=.341&&g.boundingBox.min.y>=-.341,'spolia'+k)}
});

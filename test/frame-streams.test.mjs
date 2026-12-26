import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrameStreams} from '../src/streaming/frame-streams.js';
import {buildPlannedQuarters} from '../src/city/planned-quarter.js';

test('yard walls built near the walker match the full build, and are freed behind',()=>{
  const ground=(x,z)=>x*.02-z*.01,streamed=buildPlannedQuarters(ground,{stream:true}),full=buildPlannedQuarters(ground);
  const near=root=>{const out=[];root.traverse(o=>{if(o.isMesh&&o.userData.selfStreamed)out.push(o)});return out};
  const source=streamed.userData.stream,streams=createFrameStreams();
  assert.ok(source,'the quarters offer a stream');
  assert.equal(near(streamed).length,0,'no fine wall is built before anyone is near');
  streams.add(source);
  const {x,z}=source.cells[Math.floor(source.cells.length/2)];
  streams.update(x,z,Infinity);
  const built=near(streamed);
  assert.ok(built.length>0&&streams.pending===0,'an unlimited step finishes the neighbourhood');
  // The same triangles in the same places as the build without streaming.
  const sum=mesh=>mesh.parent.name.replace(':tiles','')+'|'+mesh.geometry.attributes.position.count+'|'+
    mesh.geometry.attributes.position.array.reduce((n,v)=>n+v,0).toFixed(2);
  const whole=new Set();full.traverse(o=>{if(o.isMesh)whole.add(sum(o))});
  for(const mesh of built)assert.ok(whole.has(sum(mesh)),sum(mesh));
  streams.update(x+5000,z,Infinity);
  assert.equal(near(streamed).length,0,'walls left behind are freed');
});

test('far patches of yard wall draw the same corners as their cells, and never twice',()=>{
  const root=buildPlannedQuarters((x,z)=>x*.02-z*.01,{stream:true}),s=root.userData.stream;
  assert.ok(s.quilts.length>10);
  const q=s.quilts[0],at=q.mesh.geometry.attributes.position,c=q.cells.at(-1),p=c.plain.geometry.attributes.position;
  assert.equal(at.count,q.cells.reduce((n,c)=>n+c.plain.geometry.attributes.position.count,0));
  assert.ok(Math.abs(at.getX(at.count-1)+q.mesh.position.x-p.getX(p.count-1)-c.group.position.x)<.001);
  const near=s.cells[Math.floor(s.cells.length/2)];
  for(const [x,z] of [[near.x,near.z],[near.x+5000,near.z],[near.x,near.z]]){
    s.show(x,near.y,z);
    for(const {mesh,cells} of s.quilts)for(const c of cells)assert.notEqual(c.plain.visible,mesh.visible);
  }
  assert.ok(near.plain.visible);
});

test('the plain wall stands until every part of the fine one can be drawn',()=>{
  const root=buildPlannedQuarters((x,z)=>x*.02-z*.01,{stream:true}),s=root.userData.stream,streams=createFrameStreams();
  streams.add(s);
  const c=s.cells[Math.floor(s.cells.length/2)],ready=new Set();
  s.drawable=m=>ready.has(m);
  streams.update(c.x,c.z,Infinity);
  assert.ok(c.made.length>1,'plaster and stone are separate meshes');
  for(let n=0;n<c.made.length;n++){
    s.show(c.x,c.y,c.z);
    assert.ok(c.plain.visible,n+' of '+c.made.length+' parts ready');
    // What waits is offered to the renderer, what is ready does not stand inside the plain wall.
    for(const m of c.made)assert.equal(m.visible,!ready.has(m));
    ready.add(c.made[n]);
  }
  s.show(c.x,c.y,c.z);
  assert.equal(c.plain.visible,false);
  assert.ok(c.made.every(m=>m.visible),'the whole wall comes in one picture');
  streams.update(c.x+5000,c.z,Infinity);
  assert.ok(c.plain.visible&&!c.fit,'and has to wait again when it is built anew');
});

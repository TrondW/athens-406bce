// The day the Long Walls come down: one gap in one place, steps that a mason
// could stand on, the rest of the wall as it was, and everything back afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bays,footing,cut,steps,ledge,place,across,solid,S,file} from '../src/life/grain/gap.js';
import {spots as F} from '../src/game/pack-four.js';
import {spots as W} from '../src/game/pack-five.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
await prepareWorld();const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='getImageData'||k==='createImageData'?(x,y,w=x,h=y)=>({data:new Uint8ClampedArray(4*w*h),width:w,height:h}):/create\w+Gradient/.test(k)?()=>({addColorStop(){}}):()=>({width:1}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document??={createElement:()=>({width:1,height:1,getContext:()=>ctx,addEventListener(){}}),activeElement:null};globalThis.Image??=class{addEventListener(){}};
const walls=await (async()=>{const {buildAthensFortifications}=await import('../src/city/themistoclean_wall.js');const g=buildAthensFortifications();return g.getObjectByName('long-wall-south').children.filter(m=>/^long-wall-south:/.test(m.name)&&cut(m.geometry))})(); // the corner blocks of the towers stay as they are
test('the wall is cut in steps, and only there',()=>{
  for(const [d,v] of [[0,0],[95,-3],[120,8]]){const [a,b]=across(...place(d,v));assert.ok(Math.abs(a-d)<1e-6&&Math.abs(b-v)<1e-6)}
  for(let i=1;i<steps.length;i++){assert.equal(steps[i][0],steps[i-1][1]);assert.ok(steps[i][2]<steps[i-1][2]&&steps[i][3]>steps[i-1][3],'no course hangs over the one below it')}
  assert.ok(steps.at(-1)[2]>bays[0]+.3&&steps.at(-1)[3]<bays[1]-.3,'the cut ends inside its own two bays');assert.ok(steps[0][3]-steps[0][2]>7,'one can walk through');assert.ok(ledge.to-ledge.from>2);
  assert.equal(walls.length,3);const foot=footing(walls.map(m=>m.geometry));assert.ok(foot(90)>50&&Math.abs(foot(90)-foot(120))<3);
  for(const m of walls){
    const g=m.geometry,before=g.index?g.index.count:g.attributes.position.count,r=cut(g,foot);assert.ok(r,m.name);assert.equal(r.rest.index.count+r.cutting*3,before);
    for(const k of Object.keys(g.attributes)){assert.equal(r.rest.attributes[k],g.attributes[k],'the lists are shared');assert.equal(r.ends.attributes[k].array.constructor,g.attributes[k].array.constructor)}
    const p=r.ends.attributes.position,c=new T.Vector3();let n=0;
    for(let i=0;i<p.count;i+=3){c.set(0,0,0);for(let k=0;k<3;k++)c.add(new T.Vector3().fromBufferAttribute(p,i+k));c.divideScalar(3);const [d]=across(c.x,c.z),h=c.y-foot(d),s=steps.find(s=>h>=s[0]-.01&&h<=s[1]+.01);assert.ok(d<=s[2]+.01||d>=s[3]-.01,m.name+' leaves nothing in the gap');n++}
    assert.ok(n>8);
    const q=r.rest.attributes.position,I=r.rest.index;for(let i=0;i<I.count;i++){const [d,v]=across(q.getX(I.getX(i)),q.getZ(I.getX(i)));assert.ok(!(d>bays[0]+.1&&d<bays[1]-.1&&Math.abs(v)<4&&Math.abs(across(q.getX(I.getX(i-i%3)),q.getZ(I.getX(i-i%3)))[0]-105)<14.9))}
  }
});
test('nobody works, plays or walks inside what still stands',()=>{
  assert.deepEqual(W.wall,place(...S.work));assert.ok(across(...F.mend)[1]<-2.4,'he mends the piece that he will take down');
  const free=([d,v],r=.3)=>{for(const [a,b,h] of solid)assert.ok(d<a-r||d>b+r||Math.abs(v)>h+r,d+','+v)};
  for(const k of ['look','work','talk','piper','spartan'])free(S[k]);for(let i=0;i<file.length;i++){const a=file[i],b=file[(i+1)%file.length];for(let u=0;u<1;u+=.1)free([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u])}
});

test('the breach stands for its day, and nothing of it is left behind',async()=>{
  const {Breach,people}=await import('../src/life/grain/breach.js'),{AthensCollisionWorld:CollisionWorld}=await import('../src/core/collision_world.js');
  const root=new T.Group();for(const m of walls)root.add(m);const w=new CollisionWorld();w.populateFortificationWalls();
  const hit=(d,v)=>{const [x,z]=place(d,v);return w._collect(x-3,x+3,z-3,z+3).some(c=>{if(c.kind!=='obb'||c.isPassable?.())return false;const a=x-c.cx,b=z-c.cz,u=a*c.cosR-b*c.sinR,q=a*c.sinR+b*c.cosR;return Math.abs(u)<c.halfW&&Math.abs(q)<c.halfD})};
  const list=people();assert.ok(list.length<=30,list.length+' people');const host={world:root,collision:w,ground:()=>0,audio:null,cast:null},life={host,on:true};
  const was=[86,92,97,105,112,118,124].map(d=>hit(d,0));assert.deepEqual(was,Array(7).fill(true));
  for(let round=0;round<2;round++){
    const b=new Breach(life);await b.done;assert.ok(b.open);
    assert.deepEqual([86,92,97,105,112,118,124].map(d=>hit(d,0)),[true,true,true,false,true,true,true],'one walks through the gap and nowhere else');
    assert.equal(walls.filter(m=>m.visible).length,0);let tris=0,draws=0;root.traverse(o=>{if(o.isMesh&&o.visible&&!/^long/.test(o.name)){draws++;tris+=o.geometry.attributes.position.count/3*(o.count??1)}});assert.ok(draws<=3&&tris<60000,draws+' draws, '+tris);console.log('triangles',tris);
    b.update(.016);b.end();assert.deepEqual([86,92,97,105,112,118,124].map(d=>hit(d,0)),was);assert.ok(walls.every(m=>m.visible&&Object.keys(m.geometry.attributes).length>=3));assert.equal(root.children.length,walls.length);
  }
});

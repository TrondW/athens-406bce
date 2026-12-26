// The head of hero-head.js on the body of hero-skin.js, put together as in the game but without pictures.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {T,dressed} from './support/hero-rig.mjs';
import {readHeroHead} from '../src/game/hero-head-data.js';

const {body,motion}=await dressed(),{head,eyes}=body.parts,g=head.geometry,p=g.attributes.position;
const file=readFileSync(new URL('../generated/people/hero-head.bin',import.meta.url)),H=readHeroHead(file.buffer.slice(file.byteOffset,file.byteOffset+file.length));
motion.place(0,0,0,0,()=>0);body.reset();
const frame=()=>{motion.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,grounded:true,vy:0,ground:()=>0,look:[0,0]});body.follow(1/60,motion);body.pose.write();body.root.updateMatrixWorld(true);body.root.traverse(m=>m.skeleton?.update())};
/** Point i of a skinned mesh as it is drawn. */
const drawn=(m,i,v=new T.Vector3())=>m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld);

test('the rim of the new skin lies on the skin of the body, standing and with the head turned and bent',()=>{
  const old=[];body.root.traverse(m=>{if(m.isSkinnedMesh&&(m===body.parts.body))old.push(m)});assert.ok(old.length,'there is no body');
  const joint=body.root.getObjectByName('Bip01_Head')??body.root.getObjectByName('Head');assert.ok(joint);
  for(const turn of [0,.5]){
    frame();joint.rotateX(turn);joint.rotateZ(turn*.6);body.root.updateMatrixWorld(true);body.root.traverse(m=>m.skeleton?.update());
    const faces=[];for(const m of old){const ix=m.geometry.index.array,at=new Map(),of=i=>{if(!at.has(i))at.set(i,drawn(m,i));return at.get(i)};for(let i=0;i<ix.length;i+=3)faces.push(new T.Triangle(of(ix[i]),of(ix[i+1]),of(ix[i+2])))}
    // His own body (hero-skin.js, meet) takes its edge from the head: there is no gap anywhere, on the shoulders either.
    const v=new T.Vector3(),w=new T.Vector3();let bare=0,shoulder=0,seen=0;
    for(const i of H.loops.rim){drawn(head,i,v);let near=9;for(const f of faces)near=Math.min(near,f.closestPointToPoint(v,w).distanceTo(v));if(Math.abs(H.position[3*i])<.13){bare=Math.max(bare,near);seen++}else shoulder=Math.max(shoulder,near)}
    assert.ok(seen>15);assert.ok(bare<.004,`turn ${turn}: a gap of ${(bare*1000).toFixed(1)} mm where it is seen`);assert.ok(shoulder<.004,`turn ${turn}: ${(shoulder*1000).toFixed(1)} mm on the shoulder`);
  }
});
test('face.set moves the face at the next picture, and hold wins over it',()=>{
  const all=v=>Object.fromEntries(body.face.names.map(n=>[n,v]));
  body.face.hold=all(0);frame();const rest=p.array.slice(),far=()=>{let m=0;for(let i=0;i<rest.length;i++)m=Math.max(m,Math.abs(p.array[i]-rest[i]));return m};
  body.face.hold={...all(0),jawOpen:1};frame();assert.ok(far()>.01,'the jaw: '+far());
  // Blinking, gaze and the mouth in speech belong to hero-acting.js, which sets them at every picture; a smile is anybody's.
  body.face.hold=null;body.face.set({mouthSmileLeft:1,mouthSmileRight:1});frame();assert.ok(far()>.004,'the smile: '+far());
  body.face.set({mouthSmileLeft:0,mouthSmileRight:0});body.face.hold=all(0);frame();assert.ok(far()<1e-5,'back at rest: '+far());body.face.hold=null;
});
test('farther away there is less of him to draw',()=>{
  // The index of the eyes holds two versions since the second round (the round balls and, for far off, two caps); what counts is what is drawn.
  const at=[],ball=[];for(const metres of [1,4,20]){for(let i=0;i<4;i++)body.see(metres,45,1);at.push(g.drawRange.count/3);ball.push(eyes.geometry.drawRange.count/3)}
  assert.ok(at[0]>at[1]&&at[1]>at[2],at.join(' '));assert.ok(at[0]<42000&&at[2]<3200,at.join(' '));assert.ok(ball[0]<2500&&ball[1]===ball[0]&&ball[2]<100,ball.join(' '));
});
test('from nine metres on his face stands still at rest, however he left',()=>{
  const {face}=body,chin=H.loops.lipsLowerL[0],lips=[...Array(H.tier.light.points).keys()].filter(i=>Math.hypot(...[0,1,2].map(k=>H.position[3*i+k]-H.position[3*chin+k]))<.012);assert.ok(lips.length>2);
  const low=()=>lips.reduce((s,i)=>s+p.array[3*i+1],0)/lips.length;
  face.hold=null;face.set(Object.fromEntries(face.names.map(n=>[n,0])));body.see(1.2,56,1);frame();const rest=low();
  face.set({jawOpen:.8});frame();assert.ok(rest-low()>.004,'near, the jaw goes down: '+(rest-low()));
  body.see(20,56,1);assert.ok(Math.abs(rest-low())<5e-4,'far off it is shut: '+(rest-low()));
  body.see(1.2,56,1);frame();assert.ok(rest-low()>.004,'and near again he speaks on');face.set({jawOpen:0});frame();
});

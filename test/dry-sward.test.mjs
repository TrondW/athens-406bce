import {atBrook,brookLine} from '../src/world/eridanos-bed.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {grassChart,createGrassField,tiled,N,CELL,RADIUS} from '../src/plants/grass-field.js';
import {grassGround} from '../src/plants/grass-ground.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS} from '../src/city/athens_master_plan.js';
import {onSeason,seasonNow,setSeason} from '../src/world/green-ground.js';
import {Frustum,Group,InstancedBufferGeometry,Matrix4,Mesh,MeshBasicMaterial,PerspectiveCamera,Sphere,Vector3} from 'three';

test('the sward chart follows the eye and never leaves grass from another place',()=>{
  const chart=grassChart((x,z,out)=>{out[0]=x*.1;out[1]=.5;out[3]=1});
  const settle=(x,z)=>{let k=0;do chart.update(x,z,50);while(!chart.settled&&k++<900);assert.ok(chart.settled)};
  settle(0,0);
  for(const [x,z] of [[1.1,-3.2],[-20,44],[50,-30]]){
    const cell=chart.at(x,z);
    assert.ok(cell&&Math.abs(cell[0]-(Math.floor(x/CELL)+.5)*CELL*.1)<1e-5);
  }
  assert.equal(chart.at(RADIUS*3,0),null);
  settle(40,0);
  assert.ok(chart.at(40+RADIUS-4,0));
  assert.equal(chart.at(-RADIUS+4,0),null);
  chart.update(4000,900,0);
  // A long jump clears the old ground at once.
  assert.equal(chart.at(40,0),null);
  assert.equal(chart.data.length,4*N*N);
});

test('a new season renews the grass at the walker without a bare moment',()=>{
  const chart=grassChart((x,z,out)=>{out[0]=5;out[1]=.5;out[2]=.4*seasonNow();out[3]=1});
  const settle=()=>{let k=0;do chart.update(0,0,50);while(!chart.settled&&k++<900)};
  settle();assert.ok(Math.abs(chart.at(1,1)[2]-.4)<1e-6);
  const stop=onSeason(()=>chart.refresh());
  setSeason(1.5);
  assert.equal(seasonNow(),1.5);assert.ok(!chart.settled);
  assert.ok(Math.abs(chart.at(1,1)[2]-.4)<1e-6);
  settle();
  for(const [x,z] of [[1,1],[-30,22],[50,3]])assert.ok(Math.abs(chart.at(x,z)[2]-.6)<1e-6);
  stop();setSeason(1);assert.ok(chart.settled);
});

test('roads and stream beds stay bare',()=>{
  const sample=grassGround({soil:()=>20,heightAt:()=>20,walkableHeightAt:()=>20,vacant:()=>true});
  const at=(x,z)=>{const out=[0,0,0,0];sample(x,z,out);return out[1]};
  let field=0;
  for(const r of ANCIENT_ROADS)for(const [x,z] of r.pts)assert.equal(at(x,z),0,r.id);
  // Outside the walls the Eridanos swings beside the line of the plan; its bed is bare where it really runs.
  for(const s of Object.values(ANCIENT_STREAMS))for(const [x,z] of s.pts)if(s!==ANCIENT_STREAMS.eridanos||!atBrook(x))assert.equal(at(x,z),0);
  for(const x of [560,600,700,900,1100,-810,-900,-1000,-1100])for(const q of [-.9,0,.9]){const p=brookLine(x);assert.equal(at(p.x+p.nx*q,p.z+p.nz*q),0,'brook at '+x)}
  for(let i=0;i<400;i++)field+=at(-1100+(i%20)*3,-1000+Math.floor(i/20)*3)>.3;
  assert.ok(field>250,field+' of 400 field points');
});

test('the tall rings and the cropped turf share one chart and stay inside a fixed budget',()=>{
  const root=new Group(),origin={value:new Vector3()};
  const field=createGrassField({root,origin,sample:(x,z,out)=>{out[1]=1;out[3]=1}});
  const camera={position:new Vector3(0,1.6,0)};
  for(let i=0;i<400&&!field.chart.settled;i++)field.update(camera,i/60,1/60,()=>0);
  field.update(camera,9,1/60,()=>0);
  let calls=0,tris=0;
  for(const c of field.tiles)if(c.on){calls++;tris+=c.n*c.g.index.count/3}
  assert.ok(field.group.children.length===7&&field.group.children.every(m=>m.visible),'one object a ring');
  // Full cover on every side. The turf lies in many small tiles, of which the
  // camera sees about a third, and thin ground
  // draws only the tufts that stand.
  assert.ok(calls>20&&calls<=290,calls+' chunks');
  assert.ok(tris<6e6,tris+' triangles before culling');
  camera.position.y=200;field.update(camera,9,1/60,()=>0);
  assert.equal(field.group.visible,false);
});

test('one object draws all the tiles of its ring that the camera sees, the nearest first',()=>{
  const root=new Group(),origin={value:new Vector3()};root.position.set(-512,0,-512);root.updateMatrixWorld(true);
  const mesh=new Mesh(new InstancedBufferGeometry(),new MeshBasicMaterial());mesh.geometry.setIndex([0,1,2]);mesh.geometry.boundingSphere=new Sphere(new Vector3(5,0,5),7.2);root.add(mesh);
  const tiles=[];for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)tiles.push({x:512+a*10,y:2,z:512+b*10,n:10+a+7*(b+3),on:!(a===1&&b===-2)});
  tiled(mesh,tiles);
  const camera=new PerspectiveCamera(50,16/9,.1,300);camera.position.set(3,3.6,3);camera.rotation.y=.4;camera.updateMatrixWorld();
  const map={modelViewMatrix:{addr:'view',cache:[1]},modelMatrix:{addr:'world',cache:[1]}},drawn=[];let view,world;
  const gl={TRIANGLES:4,UNSIGNED_INT:1,UNSIGNED_SHORT:2,uniformMatrix4fv:(at,_,m)=>{if(at==='view')view=[...m];else world=[...m]},drawElementsInstanced:(mode,n,type,at,k)=>drawn.push({view,world,k})};
  const renderer={getContext:()=>gl,info:{update(){}},properties:{get:()=>({currentProgram:{getUniforms:()=>({map})}})}};
  mesh.onBeforeRender(renderer,null,camera,mesh.geometry);
  drawn.push({world:[...mesh.matrixWorld.elements],k:mesh.geometry.instanceCount,view:new Matrix4().multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld).elements});
  mesh.onAfterRender(renderer,null,camera,mesh.geometry,mesh.material);
  // By hand: every tile whose ball touches the picture, each once.
  const eye=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const want=tiles.filter(t=>t.on&&eye.intersectsSphere(new Sphere(new Vector3(t.x-507,2,t.z-507),7.2)));
  assert.ok(want.length>8&&want.length<40);assert.deepEqual(drawn.map(d=>d.k).sort(),want.map(t=>t.n).sort());
  for(const d of drawn){
    const t=tiles.find(t=>t.n===d.k&&t.x-512===d.world[12]&&t.z-512===d.world[14]);assert.ok(t);
    const v=new Matrix4().multiplyMatrices(camera.matrixWorldInverse,new Matrix4().makeTranslation(t.x-512,2,t.z-512)).elements;
    for(let i=0;i<16;i++)assert.ok(Math.abs(v[i]-d.view[i])<1e-4);
  }
  const far=drawn.map(d=>Math.hypot(d.world[12]+5-3,d.world[14]+5-3));for(let i=1;i<far.length;i++)assert.ok(far[i]>=far[i-1]-1e-6);
  assert.ok(Number.isNaN(map.modelViewMatrix.cache[0])&&Number.isNaN(map.modelMatrix.cache[0]),'the renderer sets its own again');
});

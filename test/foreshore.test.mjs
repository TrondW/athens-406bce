import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ShaderLib,Texture,Vector3} from 'three';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {tideline} from '../src/world/foreshore.js';
import {landscape} from '../src/core/gl-engine.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}

function tile(ix,iz){
  return {ix,iz,x:ix*20+10,z:iz*20+10,seed:406};
}

test('shingle follows the actual shore faces, returns intact and skips inland and open water',()=>{
  assert.equal(tideline(tile(-11,4),()=>0),undefined);
  // Cross the Phaleric strand between the Ilissos and Kephisos.
  assert.equal(tideline(tile(-167,202)),undefined);
  assert.equal(tideline(tile(-167,199),()=>14),undefined);
  const job=tile(-167,199);
  const geo=tideline(job);
  assert.ok(geo.index.count>900&&geo.index.count<21000);
  const {position,normal,color}=geo.attributes;
  assert.deepEqual(tideline(job).attributes.position.array,position.array);
  assert.ok(geo.index.array.every(i=>i<position.count));
  assert.equal(color.count,position.count);
  let feet=0,submerged=0,crowns=0;
  for(let i=0;i<position.count;i++){
    const y=position.getY(i);
    const height=y-atticaGround(job.x+position.getX(i),job.z+position.getZ(i));
    assert.ok(Number.isFinite(normal.getY(i))&&height<.21);
    if(height<0){
      assert.ok(Math.abs(height+.015)<.00001);
      feet++;
    }
    if(y<0)submerged++;
    if(height>.07&&y>0){
      crowns++;
      assert.ok(normal.getY(i)>0);
    }
  }
  assert.ok(feet>250&&submerged>50&&crowns>5);
});

test('the moving edge shares the landscape clock and stays in world metres',()=>{
  const terrain=landscape({earth:new Texture(),stone:new Texture()},{value:new Vector3()},
    {map:new Texture(),armMap:new Texture()},new Texture());
  const shader={...ShaderLib.standard,uniforms:{}};
  terrain.onBeforeCompile(shader);
  assert.equal(shader.uniforms.arTide,terrain.userData.tideClock);
  assert.match(shader.fragmentShader,/pos=cameraPosition-arRoot-vViewPosition/);
  assert.match(shader.fragmentShader,/pulse=sin\(arTide/);
  assert.match(shader.fragmentShader,/roughnessFactor=mix\(roughnessFactor,.165,swash\)/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Mesh} from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {buildErechtheion} from '../src/world/athens_monuments.js';
import {Bands,bandRows} from '../src/arch/ornament-bands.js';
import {maidenGeometry,offlineMonument} from '../pipeline/monument-models.mjs';

test('the ceilings of all three Erechtheion porches keep blue lids and gilt flowers, near and far',async()=>{
  const {convert}=createGLFinishes({pbr:null});
  const caryatidScan=await maidenGeometry();
  const hall=offlineMonument(()=>buildErechtheion({caryatidScan}));
  const bands=hall.getObjectsByProperty('name','erechtheion:ornament-bands');
  const [gold,blue]=['gold','blue'].map(k=>new Bands().tone(k,.1,.02));
  const near=(uv,i,[a,b])=>Math.abs(uv.getY(i)-b)<.02&&Math.abs(uv.getX(i)-a)<.06;
  let painted=0,gilt=0;
  for(const mesh of bands){
    // The colours of the sheet reach the screen, dimmed only by how deep a point lies.
    const gl=convert(mesh.material,mesh),{uv,normal}=mesh.geometry.attributes;
    assert.equal(gl.color.getHex(),0xffffff);
    assert.ok(gl.vertexColors);
    const [top,rows]=bandRows.heaven;
    let sky=false,gilded=false;
    for(let i=0;i<uv.count;i++){
      const row=(1-uv.getY(i))*2560;
      if(normal.getY(i)<-.99&&(row>top&&row<top+rows||near(uv,i,blue)))sky=true;
      if(near(uv,i,gold))gilded=true;
    }
    painted+=sky;gilt+=sky&&gilded;
  }
  // Three porches, each in three forms.
  assert.equal(painted,9);
  assert.ok(gilt>=6);
});

test('red pigment names match whole words and remain distinct from weathering',()=>{
  const {convert}=createGLFinishes({pbr:null});
  for(const [name,expected] of [
    ['weathered-egyptian-blue',0x2c5b96],['weathered-madder-red',0x9b3a2a],
    ['stoa-egyptian-blue',0x214b84],['stoa-madder-red',0x8a2c20],
    ['weathered-egg-and-dart',0xba9465],['cinnabar_red',0x9e4837],
    ['weathered-blue',0x526b80],['weathered-red',0x9e4837],['ochre_gold',0xb58a46]
  ]){
    const m=new Mesh(new BoxGeometry(),new MeshStandardNodeMaterial({name:'poly:'+name}));
    assert.equal(convert(m.material,m).color.getHex(),expected,name);
  }
});

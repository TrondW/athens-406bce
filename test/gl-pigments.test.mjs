import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Mesh} from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {buildErechtheion} from '../src/world/athens_monuments.js';
import {maidenGeometry,offlineMonument} from '../pipeline/monument-models.mjs';

test('both Erechtheion ceilings retain blue panels, ochre frames and gilt stars in WebGL',async()=>{
  const {convert}=createGLFinishes({pbr:null});
  const caryatidScan=await maidenGeometry();
  const hall=offlineMonument(()=>buildErechtheion({caryatidScan}));
  for(const [part,color] of [
    ['north-coffer-lids',0x26415c],['north-coffer-borders',0xb68b4a],
    ['caryatid-coffer-lids',0x26415c],['caryatid-coffer-ochre',0xb68b4a],
    ['caryatid-coffer-stars',0xd0a856]
  ]){
    const m=hall.getObjectByName('erechtheion:'+part);
    assert.ok(m,part);
    const gl=convert(m.material,m);
    assert.equal(gl.color.getHex(),color,part);
    if(part.endsWith('stars'))assert.equal(gl.metalness,.84);
  }
});

test('red pigment names match whole words and remain distinct from weathering',()=>{
  const {convert}=createGLFinishes({pbr:null});
  for(const [name,expected] of [
    ['weathered-egyptian-blue',0x345573],['weathered-madder-red',0x8b4236],
    ['stoa-egyptian-blue',0x162f4e],['stoa-madder-red',0x6a221a],
    ['weathered-egg-and-dart',0xba9465],['cinnabar_red',0x9e4837],
    ['weathered-blue',0x526b80],['weathered-red',0x9e4837],['ochre_gold',0xb58a46]
  ]){
    const m=new Mesh(new BoxGeometry(),new MeshStandardNodeMaterial({name:'poly:'+name}));
    assert.equal(convert(m.material,m).color.getHex(),expected,name);
  }
});

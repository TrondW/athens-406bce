import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {unpackGeometries} from '../src/core/cache.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {pottersModel,pottersModels} from '../src/world/potters-kit.js';
import {kerameikosLife,kerameikosPosts} from '../src/city/kerameikos-life.js';
import {outworkClearance,outworksPlan} from '../src/city/outworks.js';
import {buildGateFires,gateTorches} from '../src/city/gate-fires.js';
import {MeshBasicMaterial} from 'three';

let free;
before(async()=>{
  // The wider ground asks for its own file later, so leave this in place.
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
  free=outworkClearance(null,atticaGround);
});

test('the grave marbles unpack, stand on their bases and carry paint',()=>{
  const file=readFileSync(new URL('../generated/grave-marbles-v1.bin',import.meta.url));
  const marbles=unpackGeometries(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength));
  const list=Object.entries(marbles.geometries??marbles);
  assert.equal(list.length,7);
  for(const [name,g] of list){
    g.computeBoundingBox();
    assert.ok(g.attributes.color,name);
    assert.ok(g.boundingBox.min.y>-.12&&g.boundingBox.max.y<1.4,name);
  }
});

test('the potters, the funeral and the gate things have places and finite shapes',()=>{
  const {plan,sites}=kerameikosLife(null,atticaGround,free);
  const kinds=new Set(plan.map(o=>o.kind));
  for(const k of ['prothesis','speaker','waterQueue','gateAltar','yard:painters','yard:basins','yard:wedging','yard:packed'])assert.ok(kinds.has(k),k);
  for(const o of sites)assert.ok(Number.isFinite(o.x+o.z+o.yaw)&&o.far<=220,o.kind);
  for(const k of Object.keys(pottersModels)){
    const p=pottersModel(k).attributes.position;
    assert.ok(p.array.every(Number.isFinite)&&p.count/3<60000,k);
  }
  for(const post of kerameikosPosts(plan))assert.ok(post.people.length&&post.people.every(p=>Number.isFinite(p.x+p.z+p.yaw)));
});

test('each gate carries four torches and every watch fire has a flame in one mesh',()=>{
  const plan=outworksPlan(free);
  assert.equal(gateTorches(atticaGround).length,13*4);
  const fires=buildGateFires({ground:atticaGround,plan,material:new MeshBasicMaterial()});
  const lit=fires.userData.lit;
  assert.equal(lit.children.length,1);
  assert.equal(lit.children[0].geometry.attributes.position.count/3,52+plan.filter(o=>o.kind==='watchfire').length);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import * as T from 'three/webgpu';
import {standingParts} from '../pipeline/standing-detail.mjs';
import {standingDetail} from '../src/living/seated-detail.js';
import {distantDrape} from '../src/living/standing-drape.js';

const names=['sophocles','demosthenes','philosopher','elder_staff','woman_chiton','woman_cloak','woman_peplos'];
const scans=names.every(k=>existsSync(new URL('../external_assets/scans/citizens/citizen_'+k+'.glb',import.meta.url)));
const get=name=>standingParts('citizen_'+name).find(p=>/^mat_(chiton|himation)$/.test(p.slotName));
function boundaries(g){
  const count=g.attributes.position.count,idx=g.index.array;
  const edges=new Set();
  for(let i=0;i<idx.length;i+=3)for(let j=0;j<3;j++){
    const a=idx[i+j],b=idx[i+(j+1)%3];
    const key=Math.min(a,b)*count+Math.max(a,b);
    if(edges.has(key))edges.delete(key);
    else edges.add(key);
  }
  return edges;
}

test('distant street garments retain open seams, hems, shoulders and all original attributes',{skip:!scans},async()=>{
  let original=0,distant=0;
  for(const name of names){
    const {geometry:full}=get(name);
    const tier=await distantDrape(full);
    assert.ok(tier,name);
    for(const [field,a] of Object.entries(full.attributes))assert.equal(tier.attributes[field],a);
    assert.equal(tier.boundingBox,full.boundingBox);
    assert.equal(tier.boundingSphere,full.boundingSphere);
    assert.deepEqual(boundaries(full),boundaries(tier),name+' seam');
    const keep=new Set(tier.index.array),p=full.attributes.position;
    const {min,max}=full.boundingBox;
    for(let i=0;i<p.count;i++){
      if(p.getY(i)<min.y+.132||p.getY(i)>max.y-.125)assert.ok(keep.has(i),name+' hem or shoulder');
    }
    for(const i of keep)assert.ok(i<p.count);
    original+=full.index.count;distant+=tier.index.count;
  }
  assert.ok(distant<original*.65);
});

test('a single near figure restores every coat and preserves the moving dye stream',{skip:!scans},async()=>{
  const {geometry:g,slotName}=get('woman_cloak');
  const shade=new T.InstancedBufferAttribute(new Float32Array(6).fill(.3),3);
  g.setAttribute('aCitChiton',shade);
  const master=new T.InstancedMesh(g,new T.MeshStandardMaterial(),2);
  master.material.userData.citizen={slotName};
  const rows=new Map([['citizen_woman_cloak/mat_skin',{}]]);
  const camera=new T.PerspectiveCamera(56,16/9);
  const choose=standingDetail(master,rows,'citizen_woman_cloak',Int32Array.of(0,1));
  const tier=await distantDrape(g);
  await new Promise(resolve=>setImmediate(resolve));
  function place(distance){
    master.setMatrixAt(1,new T.Matrix4().makeTranslation(1,0,-distance));
    choose(0,0,0,camera,810);
  }
  master.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,-185));
  place(153);
  assert.equal(master.geometry.index,tier.index);
  assert.equal(master.geometry.attributes.aCitChiton,shade);
  place(90);
  assert.equal(master.geometry.index,tier.index);
  place(45);
  assert.equal(master.geometry,g);
  place(90);
  assert.equal(master.geometry,g);
  place(140);
  assert.equal(master.geometry.index,tier.index);
  camera.zoom=2;camera.updateProjectionMatrix();
  place(140);
  assert.equal(master.geometry,g);
});

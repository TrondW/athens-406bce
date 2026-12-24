// How many meshes and materials of the city are still judged by their names. The numbers in
// tools/render-roles.json may fall, never rise: a new maker declares what it makes
// (declareRole in src/core/roles.js, declareFinish in src/materials/finish.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {BoxGeometry,Mesh,MeshStandardMaterial} from 'three';
import {carryRole,declareRole,explainRole,roleKey,roleOf} from '../src/core/roles.js';
import {declareFinish,explainFinish,finishOf} from '../src/materials/finish.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

const mesh=(name='')=>Object.assign(new Mesh(new BoxGeometry(),new MeshStandardMaterial()),{name});

test('a declaration outranks the name and survives cloning, renaming and merging',()=>{
  const roof=declareRole(mesh('neighborhoods:arch3-wall:x'),{part:'roof'});
  assert.equal(roleOf(roof).part,'roof');
  const copy=roof.clone();copy.name='renamed';
  assert.equal(roleOf(copy).part,'roof');
  const merged=mesh('merged');carryRole(roof,merged);
  assert.equal(roleOf(merged).part,'roof');
  assert.notEqual(roleKey(roof),roleKey(mesh('a')));
  assert.throws(()=>declareRole(mesh(),{part:'chimney'}));
  const bronze=declareFinish(new MeshStandardMaterial({name:'cedar-timber'}),{kind:'bronze'});
  assert.equal(finishOf(bronze.clone()).kind,'bronze');
  assert.throws(()=>declareFinish(new MeshStandardMaterial(),{kind:'cheese'}));
});

test('no more of the city is judged by name than before',async()=>{
  const context=new Proxy({},{get:(_,k)=>k==='data'?new Uint8ClampedArray(4):()=>context});
  const element=()=>({getContext:()=>context,style:{},addEventListener(){},setAttribute(){},toDataURL:()=>''});
  const offline=build=>offlineMonument(()=>{globalThis.document={createElement:element,createElementNS:element};return build()});
  // Photographs and scans never arrive here.
  globalThis.Request=class {};globalThis.fetch=()=>new Promise(()=>{});
  const [{buildAthensNeighborhoods},{buildAthensRoadsAndWaterworks},{buildAthensFortifications},{buildAthensLivingProps},{buildAthens406BCEMonuments}]=
    await Promise.all(['city/athens_neighborhoods','city/athens_roads','city/themistoclean_wall','city/athens_living_props','world/athens_monuments'].map(f=>import('../src/'+f+'.js')));
  const houses=offline(()=>buildAthensNeighborhoods()),roads=offline(()=>buildAthensRoadsAndWaterworks());
  const roots=[houses.isObject3D?houses:Object.values(houses).find(o=>o?.isObject3D),roads,
    offline(()=>buildAthensFortifications()),offline(()=>buildAthensLivingProps(roads)),offline(()=>buildAthens406BCEMonuments())];
  const open=async(file,make)=>{let root;const build=(await import('../src/world/'+file+'.js'))[make];
    // Some builders work in short steps; take them all.
    offline(()=>{const made=build({engine:{addWorld(g){root=g}},ground:()=>40,collisionWorld:null});if(typeof made?.next==='function')while(!made.next().done);});assert.ok(root,file);return root};
  roots.push(await open('great-grove','growGreatGrove'),await open('vintage','growVintage'));
  const names={meshes:[],materials:[]},seen=new Set();let count=0;
  for(const root of roots)root.traverse(m=>{
    if(!m.isMesh)return;
    count++;
    if(explainRole(m).by==='name')names.meshes.push(m.name);
    for(const x of [].concat(m.material))if(!seen.has(x)){seen.add(x);if(explainFinish(x,m).by==='name')names.materials.push(x.name||m.name+' (unnamed)')}
  });
  assert.ok(count>5000,'the city was built: '+count);
  const {offline:budget}=JSON.parse(readFileSync(new URL('../tools/render-roles.json',import.meta.url)));
  for(const k of ['meshes','materials'])assert.ok(names[k].length<=budget[k],`${names[k].length} ${k} judged by name, ${budget[k]} allowed: ${names[k].slice(0,12).join(', ')}`);
});

// The count above sees only what goes through roleOf and finishOf. This one finds renderer
// code that reads a name for itself. Lines listed under "direct" are still to be converted.
test('the renderer reads no more names on its own than before',()=>{
  const root=new URL('../',import.meta.url),{direct}=JSON.parse(readFileSync(new URL('tools/render-roles.json',root)));
  const reads=/\.test\(\(?[\w.?]*\.name\b|\.name\??\.(?:startsWith|includes|match)\(|\b(?:o|m|q|mesh|source|material|parent)\??\.name\s*===\s*['"]/;
  const dressing=['house-fronts.js','live-fronts.js'];
  for(const folder of ['src/core/','src/materials/','src/world/'])for(const f of folder==='src/world/'?dressing:readdirSync(new URL(folder,root))){
    // pbr_textures.js asks a set of textures for its name, not an object.
    if(!f.endsWith('.js')||f==='name-fallback.js'||f==='pbr_textures.js')continue;
    const found=readFileSync(new URL(folder+f,root),'utf8').split('\n').filter(l=>reads.test(l));
    assert.ok(found.length<=(direct[folder+f]??0),`${folder+f} judges by name: ${found.map(l=>l.trim().slice(0,120)).join(' | ')}`);
  }
});

test('olive leaves declare their pale underside',()=>{
  const leaf=declareFinish(new MeshStandardMaterial({name:'renamed'}),{kind:'leaf',silver:true});
  assert.equal(finishOf(leaf.clone()).silver,true);
  assert.equal(finishOf(new MeshStandardMaterial({name:'attica-olives-island-fol-3'})).silver,true);
});

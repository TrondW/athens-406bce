import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {species} from '../src/plants/species.js';
import {library,placement,plantFiles} from '../src/plants/library.js';
import {plants,uses} from '../tools/plant-library.mjs';

const src=f=>new URL('../src/'+f,import.meta.url),{live,users}=uses();

test('every plant the city draws is in the library, and every entry is in use',()=>{
  const ids=new Set(plants().map(p=>p.id));
  for(const id of Object.keys(library))assert.ok(ids.has(id),id+' has no row in plant-library.psv');
  for(const f of plantFiles){
    assert.ok(existsSync(src(f)),f);
    if(f!=='plants/library.js')assert.ok(users[f]?.size,f+' is not used by the city');
  }
  // A new file that makes something botanical must join the library, or be named as placement.
  // Bread and barley cake are food of sculpt/household.js. The fruit beside them is not.
  const known=new Set([...plantFiles,...placement]);
  const plant=/^(?:export )?(?:async )?function (\w*(?:Ivy|ivy|Vine|vine(?!yard)|Grape|grape|Olive|olive(?!Gate|Curb)|Fern|Shrub|shrub|Bush|Oat|oat(?=T)|Barley|barley(?!Cake)|Sedge|Rush(?!Screens)|Loosestrife|Vitex|Herb|herb|Flower|flower|Blossom|blossom|Stubble|stubble|Garland|garland|Wreath|Onion|onion)\w*)/gm;
  const strays=live.filter(f=>!known.has(f)).flatMap(f=>[...readFileSync(src(f),'utf8').matchAll(plant)].map(m=>f+': '+m[1]));
  assert.deepEqual(strays,[]);
});

test('rooms take their fruit, herbs and garlands from the library',()=>{
  const rooms={
    'plants/table-fruit.js':['city/kitchen-goods.js','city/banquet.js','city/home-fittings.js','city/grand-pieces.js'],
    'plants/garlands.js':['city/banquet.js','city/home-fittings.js','city/grand-pieces.js','city/grand-house.js'],
  };
  for(const [file,list] of Object.entries(rooms))for(const room of list)assert.ok(users[file].has(room),room+' does not use '+file);
});

// Plants with more than one model must follow the shared colours. Build them
// again after changing one species and compare.
test('one change to a species reaches every model of it',async()=>{
  const shared=['vine','ivy','olive','pomegranate','fig','rose','oleander','myrtle','oats','garlic','flower-swags'];
  const {fork}=await import('node:child_process');
  const run=change=>new Promise((done,fail)=>{
    const child=fork(new URL('./fixtures/plant-digest.mjs',import.meta.url),[JSON.stringify(shared),change?'change':''],{stdio:['ignore','ignore','inherit','ipc']});
    child.once('message',done);child.once('error',fail);child.once('exit',c=>c&&fail(Error('exit '+c)));
  });
  const [before,after]=await Promise.all([run(false),run(true)]);
  assert.ok(Object.keys(before).length>=18);
  // The painted curtains need a canvas. The study page checks those.
  const same=Object.keys(before).filter(k=>before[k]===after[k]);
  assert.deepEqual(same,[]);
});
test('leaf ranges and outlines are complete',()=>{
  for(const [id,s] of Object.entries(species)){
    if(s.leaf)assert.ok(s.leaf.length>1&&s.leaf.every(c=>Number.isInteger(c)&&c>=0&&c<=0xffffff),id);
    if(s.outline){assert.deepEqual(s.outline[0],[0,0],id);assert.ok(s.outline.some(([x,y])=>x===0&&y===1),id+' has no tip')}
  }
});

test('embedded forms identify live builders without adding to the plant allowlist',()=>{
  const scopes=new Set(plantFiles),seen=new Set();
  const forms=Object.values(library).flat().filter(f=>f.embedded);
  assert.ok(forms.length);
  for(const {file,embedded} of forms){
    assert.ok(!scopes.has(file),file+' should stay with its scene owner');
    assert.ok(live.includes(file)&&users[file]?.size,file);
    const code=readFileSync(src(file),'utf8');
    if(embedded==='makeBotanicalCardTexture'){
      assert.match(code,/\bconst makeBotanicalCardTexture\s*=\s*\(kind\)\s*=>/);
    }else assert.match(code,new RegExp('\\bfunction\\s+'+embedded+'\\s*\\('),file+' / '+embedded);
    seen.add(embedded);
  }
  for(const fn of ['arborFruit','floorBasket','sedge','rosette','tussock','sheaf','sprig','wreath','spray','brokenReeds']){
    assert.ok(seen.has(fn),fn);
  }
});

test('the two texture makers cover every ground card requested in the city',()=>{
  const file='world/athens_flora.js';
  const source=readFileSync(src(file),'utf8');
  const calls=[...source.matchAll(/spawnCrossedCardSpecies\(root,\s*\{[^}]*?(?:\{[^}]*?\}[^}]*?)?kind:\s*'([^']+)'/g)];
  const tufts=[...source.matchAll(/makeBotanicalCardTexture\('([^']+)'\)/g)];
  assert.equal(calls.length,4);
  assert.equal(tufts.length,3);
  for(const [fn,list] of [['createGroundBotanicalAtlas',calls],['makeBotanicalCardTexture',tufts]]){
    const registered=Object.values(library).flat().filter(f=>f.file===file&&f.embedded===fn);
    assert.deepEqual(registered.map(f=>f.kind).sort(),list.map(m=>m[1]).sort());
  }
  const liveForms=library['flower-swags'].map(f=>f.embedded);
  assert.ok(liveForms.includes('buildIconicCivicAndSacredLandmarks'));
  assert.ok(!liveForms.includes('buildAgoraPlazaEdgeAndSanctuaryProps'));
});

test('festival and market studies reuse the live meshes at their original offsets',async()=>{
  const {grapeTrellis}=await import('../src/arch/grape-trellis.js');
  const {arborFruit}=await import('../src/arch/dionysos-court.js');
  const {brokenReeds,floorBasket}=await import('../src/city/flower-dressing.js');
  const {mulberry32}=await import('../src/core/rng.js');
  const {harvest}=await import('../src/city/market-wares.js');
  function equalGeometry(study,scene){
    assert.deepEqual(Object.keys(study.attributes),Object.keys(scene.attributes));
    for(const [attr,data] of Object.entries(scene.attributes)){
      assert.equal(study.attributes[attr].itemSize,data.itemSize);
      assert.deepEqual(study.attributes[attr].array,data.array);
    }
    assert.deepEqual(study.index?.array,scene.index?.array);
  }
  const {frame,foliage}=grapeTrellis({festival:true});
  const [wood,leaves,fruit]=await library.vine.find(f=>f.embedded==='arborFruit').make();
  equalGeometry(wood[0],frame);
  equalGeometry(leaves[0],foliage);
  assert.equal(leaves[1].alphaTest,.35);
  assert.ok(leaves[1].map?.isTexture);
  equalGeometry(fruit[0],arborFruit());
  const rng=mulberry32(406927);
  for(const kind of ['olive','fig']){
    const {basket,crop}=floorBasket({x:0,z:0,ry:0,figs:kind==='fig',tipped:true},()=>0,rng);
    const [vessel,produce]=await library[kind].find(f=>f.embedded==='floorBasket').make();
    equalGeometry(vessel[0],basket);
    equalGeometry(produce[0],crop);
    assert.equal(produce[1].color,harvest[kind]);
    for(const g of [vessel[0],produce[0]]){
      g.computeBoundingBox();
      assert.ok(Math.abs(g.boundingBox.min.y+.001)<1e-6);
    }
  }
  const [bits]=await library['packing-straw'][0].make();
  equalGeometry(bits,brokenReeds(0,0,()=>0,.8,.7,.15));
});

test('study specimens include both generated olive habits, the sanctuary tree and split herb draws',async()=>{
  const {oliveStand}=await import('../src/world/olive-stand.js');
  for(const [habit,frame] of [['drooping','searsia'],['spreading','island']]){
    const model=library.olive.find(f=>f.form==='grove-olive-'+habit);
    const [[wood],[crown,surface]]=await model.make({includeRoots:true});
    const [bark,leaf]=oliveStand('attica-olives-'+frame,[{oliveStage:'bearing'}],[]);
    assert.deepEqual(wood.attributes.position.array,bark.geometry.attributes.position.array);
    assert.deepEqual(crown.attributes.position.array,leaf.geometry.attributes.position.array);
    assert.deepEqual(surface.map.image.data,leaf.material.map.image.data);
    assert.equal(surface.alphaTest,leaf.material.alphaTest);
    const [[cut],[leaves]]=await model.make();
    assert.deepEqual(leaves.attributes.position.array,leaf.geometry.attributes.position.array);
    assert.deepEqual(Object.keys(cut.attributes),Object.keys(wood.attributes));
    const p=wood.attributes.position,q=cut.attributes.position;
    const expected=new Set(),actual=new Set();
    for(let i=0;i<p.count;i++)if(p.getY(i)>=0)expected.add([p.getX(i),p.getY(i),p.getZ(i)].join());
    let faces=0,contact=0;
    for(let i=0;i<wood.index.count;i+=3){
      const high=[0,1,2].map(k=>p.getY(wood.index.getX(i+k))).filter(y=>y>=0).length;
      faces+=high===2?2:high?1:0;
    }
    for(let i=0;i<q.count;i++){
      assert.ok(q.getY(i)>=0);
      if(q.getY(i)===0)contact++;
      else actual.add([q.getX(i),q.getY(i),q.getZ(i)].join());
    }
    assert.deepEqual(actual,expected);
    assert.ok(contact>0);
    assert.equal(cut.index.count,3*faces);
    for(const a of Object.values(cut.attributes))assert.ok(a.count===q.count&&a.array.every(Number.isFinite));
  }
  const tree=await library['sacred-olive'][0].make();
  assert.ok(tree.attributes.position.count>1000);
  const verge=await library.verge[0].make();
  assert.ok(verge.attributes.position.count>100);
  const [[stems],[petals]]=await library.wildflowers[0].make();
  for(const g of [tree,verge,stems,petals]){
    assert.equal(g.attributes.color.count,g.attributes.position.count);
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  }
});

test('the street olive, its litter and the water cuttings use the right forms',async()=>{
  const {streetOlive,sacredOlive,oliveBed}=await import('../src/world/sacred_olive.js');
  const {votiveCuttings}=await import('../src/living/market-garden.js');
  const floor=()=>0,tree=streetOlive(floor);
  const street=await library.olive.find(f=>f.form==='Tripods street tree').make();
  const sacred=await library['sacred-olive'][0].make();
  for(const [clip,raw,sy,dy] of [
    [street,tree.geometry,tree.scale.y,tree.position.y],
    [sacred,sacredOlive(0,0,()=>.4825).geometry,1,-.4825],
  ]){
    clip.computeBoundingBox();
    raw.computeBoundingBox();
    assert.equal(clip.boundingBox.min.y,0);
    assert.ok(Math.abs(clip.boundingBox.max.y-raw.boundingBox.max.y*sy-dy)<1e-6);
    assert.ok(clip.index.count>0);
    for(const a of Object.values(clip.attributes))assert.ok(a.array.every(Number.isFinite));
    assert.equal(clip.attributes.color.count,clip.attributes.position.count);
  }
  const positions=[];
  oliveBed({blade(a,b,c,d){
    for(const p of [a,b,c,a,c,d])positions.push(p.x-tree.position.x,p.y,p.z-tree.position.z);
  }},tree,floor);
  const litter=await library.verge.find(f=>f.form==='fallen leaves and grass at the street olive').make();
  assert.deepEqual(litter.attributes.position.array,new Float32Array(positions));
  const stems=await library['votive-cuttings'][0].make();
  const live=votiveCuttings(floor).geometry;
  assert.deepEqual(stems.attributes.position.array,live.attributes.position.array);
  assert.deepEqual(stems.attributes.color.array,live.attributes.color.array);
  assert.deepEqual(stems.index.array,live.index.array);
});

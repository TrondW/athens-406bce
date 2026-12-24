// No leaf of any plant is larger than nature allows (src/plants/leaf-size.js),
// on any form that a walker can have within six metres.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {greatestLeaf,greatestScale,paintedLeaf,solidLeaves,LEAF_SPREAD} from '../src/plants/leaf-size.js';
import {treeForms,climbSprays} from '../src/plants/tree-forms.js';
import {climbing,closeVine} from '../src/plants/climbers.js';
import {blade} from '../src/plants/leaf-atlas.js';
import {blades,vineShoot} from '../src/plants/leaf-blades.js';
import {library} from '../src/plants/library.js';
import {species} from '../src/plants/species.js';
import {lushSites} from '../src/city/lush-streets.js';
import {arborSheets,courtSites} from '../src/city/court-green.js';

const span=line=>{let m=0;for(const k of [0,1]){const v=line.map(p=>p[k]);m=Math.max(m,Math.max(...v)-Math.min(...v))}return m};
const SLACK=1.03,CARD=1.2;

test('the painted leaves of every tree stay natural on the largest tree of their kind',()=>{
  for(const [name,f] of Object.entries(treeForms)){
    const kind=name.startsWith('plane')?'plane':name==='stone-pine'?'pine':name,scale=greatestScale[kind]??greatestScale[name];
    assert.ok(scale&&greatestLeaf[kind],name+' has no row');
    const size=paintedLeaf(f.spray,blade)*f.card*CARD*scale;
    assert.ok(size<=greatestLeaf[kind]*SLACK,`${name} ${size.toFixed(3)} m`);
    // Nor are they shrunk to a haze.
    assert.ok(size>greatestLeaf[kind]*.8,`${name} only ${size.toFixed(3)} m`);
  }
});

test('nor do the climbers, however far a wall, rope or arbour stretches them',()=>{
  let widest={};
  for(const s of lushSites(()=>0)){const k=s.kind;widest[k]=Math.max(widest[k]??1,s.scale,(s.wide??1)*s.scale)}
  for(const a of courtSites().arbors)for(const [,,u,v] of arborSheets(a)){assert.ok(u<=1.2&&v<=1.2);widest.vine=Math.max(widest.vine,u*1.1,v*1.1)}
  for(const [kind,c] of Object.entries(climbing)){
    // Mallow and arbour sprays are up to 1.15 and 1.1 of the card; the arbour's is counted above.
    const plan=kind==='mallow'?1.15:1,card=c.card*CARD*plan*Math.min(1.35,widest[kind]??1.2);
    let leaf;
    if(kind==='vine'||kind==='ivy'){leaf=0;for(const k of [0,1,2])for(const q of vineShoot(k,kind).leaves)leaf=Math.max(leaf,q.len*span(blades[q.name].shape().line))}
    else leaf=paintedLeaf(climbSprays[kind],blade);
    assert.ok((widest[kind]??0)<1.35,kind+' is stretched '+widest[kind]);
    assert.ok(leaf*card<=greatestLeaf[kind]*1.08,`${kind} ${(leaf*card).toFixed(3)} m`);
  }
  assert.ok(closeVine('gobelet').index.count/3<26000&&closeVine('gobelet',0,true).index.count/3<8500);
});

test('the modelled wall plants and arbours keep to the table',async()=>{
  const {most}=await import('../src/world/blossom.js'),house=await import('../src/city/house-vines.js'),wall=await import('../src/city/house-ivy.js');
  for(const kind of ['ivy','vine','bindweed']){const f=species[kind],o=f.wallOutline??f.outline??f.arrow,w=most[kind]*span(o.map(([x,t])=>[x*.88,t]));assert.ok(w<=greatestLeaf[kind]*SLACK,kind+' '+w)}
  for(const kind of ['rose','pea'])assert.ok(most[kind]<=greatestLeaf[kind],kind);
  assert.ok(house.LEAF*span(house.outline)<=greatestLeaf.vine*SLACK);
  // The ivy of a tall front is drawn 1.95 times as large.
  assert.ok(wall.PALM*1.95*span(wall.LOBES.map(i=>species.ivy.outline[i]))<=greatestLeaf.ivy*1.12);
  // A card of the shared shoot is 87 cm at most; its blades are a part of it.
  const map=readFileSync(new URL('../src/city/vineyard.js',import.meta.url),'utf8');
  const part=+map.match(/s\*1\.02,\.026,(\.\d+)\)/)[1];
  assert.ok(part*.87*span(species.vine.outline)<=greatestLeaf.vine*SLACK);
  assert.ok(LEAF_SPREAD[1]<1.1);
});

// Pieces that are more than one leaf, or none: whole blades of grass, a cushion's
// shoots, green fruit, a pair of myrtle leaves on their twig, a jar with its plant.
const not=new Map(Object.entries({cucumber:/./,scrub:/./,reed:/./,rush:/./,smilo:/./,oats:/./,mat:/./,thyme:/./,fennel:/./,sage:/./,'votive-cuttings':/./,
  olive:/bough on the herms/,'door-pots':/./,'pot-herbs':/./,'bottle-gourd':/./,myrtle:/garland/,pomegranate:/basket/,fig:/basket/,
  vine:/arbour|wall|roof|trellis|canes|bunch|fruit/,ivy:/wall|crown/,rose:/climber|wall|roof/,pea:/./,bindweed:/./}));
test('of the olive bough on the herms only the stem is longer than a leaf',async()=>{
  const {garland}=await import('../src/world/herms.js');
  const [stem,...leaves]=solidLeaves(garland('old',false)).filter(([a,b])=>b>a*.12&&b>.006);
  assert.ok(stem[0]>.3&&leaves.length>60,leaves.length+' leaves');
  assert.ok(leaves.every(([long])=>long<=greatestLeaf.olive),'a leaf of '+leaves[0]);
});
test('and so do all other models in the library that are seen from close by',async()=>{
  let seen=0;
  for(const [id,forms] of Object.entries(library))for(const f of forms){
    if(!f.make||/distant|far/.test(f.form??'')||not.get(id)?.test(f.form??''))continue;
    let made;try{made=await f.make()}catch{continue} // needs a page or a file from the server
    const parts=Array.isArray(made)?made.map(p=>Array.isArray(p)?p:[p]):[[made]];
    for(const [g,m] of parts){
      if(!g?.attributes?.color||m?.map||m?.alphaTest)continue;
      const leaves=solidLeaves(g).filter(([a,b])=>b>a*.12&&b>.006);
      if(!leaves.length)continue;
      const most=greatestLeaf[id]??.12;seen++;
      if(process.env.LIST&&leaves[0][0]>most*1.09){console.log(id,f.form,leaves[0]);continue}
      assert.ok(leaves[0][0]<=most*1.09,`${id}, ${f.form}: a leaf of ${leaves[0][0].toFixed(3)} m, ${most} allowed`);
    }
  }
  assert.ok(seen>12,seen+' models looked at');
});

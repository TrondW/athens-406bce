import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {agoraCover,squareDepth,summitCover,wallDistance} from '../src/world/civic-ground.js';
import {createCivicGrowth,planCivicTile,species,TILE} from '../src/world/civic-growth.js';
import {createSmallKit,findClear,objects,pitches,smallKitSite} from '../src/world/small-kit.js';
import {marketPaths} from '../src/city/road-sections.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {distanceToWay} from '../src/world/summit-paving.js';
import {Group,PerspectiveCamera} from 'three';

const previous=globalThis.fetch;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=previous}

const middles=path=>path.slice(1).map(([x,z],i)=>[(x+path[i][0])/2,(z+path[i][1])/2]);
test('walked lines stay bare while unwalked ground carries growth',()=>{
  const inside=([x,z])=>x>-440&&x<-260&&z>-550&&z<-290;
  const way=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way').pts;
  for(const [x,z] of [...middles(way),...marketPaths.flatMap(p=>middles(p.pts))].filter(inside))
    assert.ok(agoraCover(x,z)[0]<.35,'grass across the path at '+[x,z]);
  let grown=0,n=0;
  for(let x=-430;x<-270;x+=3)for(let z=-540;z<-300;z+=3){n++;grown+=agoraCover(x,z)[0]>.35}
  assert.ok(grown/n>.04&&grown/n<.5,'share grown '+grown/n);
  let weeds=0,m=0;
  for(let x=-390;x<-260;x+=2)for(let z=-500;z<-300;z+=2)if(squareDepth(x,z)>8){m++;weeds+=agoraCover(x,z)[0]>.35}
  assert.ok(m>1500&&weeds/m<.09,'weeds in the swept square '+weeds/m);
  // Nor does grass hold the middle of the sanctuary on the rock.
  for(let x=-60;x<40;x+=2)for(let z=-52;z<-20;z+=2)assert.ok(summitCover(x,z)[0]<=.31,'grass on the summit at '+[x,z]);
  for(let x=-170;x<90;x+=5)for(let z=-90;z<70;z+=5)for(const v of summitCover(x,z))assert.ok(v>=0&&v<=1);
});

test('plants are repeatable, stay out of walls and use known species',()=>{
  let count=0;
  for(const [i,j] of [[-26,-30],[-25,-22],[-2,-2],[1,2]]){
    const plants=planCivicTile(i,j);
    assert.deepEqual(plants,planCivicTile(i,j));
    count+=plants.length;
    for(const p of plants){
      assert.ok(species[p.kind],p.kind);
      assert.ok(wallDistance(p.x,p.z)>-.3);
      assert.ok(Math.floor(p.x/TILE)-i<=1&&Math.floor(p.z/TILE)-j<=1);
    }
  }
  assert.ok(count>200);
  for(const [name,[shape]] of Object.entries(species)){
    const {position,normal,color}=shape().attributes;
    // Dry fennel carries every ray of its umbels, and is drawn only within thirteen metres; beyond that its far form stands there (B223).
    assert.ok(position.count<(name==='fennel'?4600:2600)&&position.count===normal.count&&color.count===normal.count,name);
    assert.ok([...position.array,...normal.array].every(Number.isFinite),name);
  }
});

const onWay=(x,z)=>distanceToWay(x,z)<2.4;
test('nothing grows up through the trodden way',()=>{
  const root=new Group(),camera=new PerspectiveCamera(60,1.8,.1,500);
  const floor=(x,z)=>heightAt(x,z)+(onWay(x,z)?.055:0);
  const growth=createCivicGrowth({root,soil:heightAt,heightAt,walkableHeightAt:floor});
  camera.position.set(-60,heightAt(-60,-10)+1.7,-10);
  camera.updateMatrixWorld();
  for(let i=0;i<4000;i++)growth.update(camera);
  let n=0;
  for(const list of growth.tiles.values())for(const p of list){n++;assert.ok(!onWay(p.x,p.z),p.kind+' at '+[p.x,p.z])}
  assert.ok(n>300);
  growth.dispose();
  assert.equal(root.children.length,0);
});

test('every pitch is sound geometry and finds level, open ground',()=>{
  const used=new Set();
  for(const site of pitches){
    for(const [shape] of site[5]){assert.ok(objects[shape],shape);used.add(shape)}
    const g=smallKitSite(site);
    g.computeBoundingBox();
    assert.ok([...g.attributes.position.array].every(Number.isFinite)&&g.attributes.color,site[0]);
    assert.ok(g.boundingBox.min.y>-.03&&g.boundingBox.max.y<1.75,site[0]+' stands on the ground');
    assert.ok(Math.max(-g.boundingBox.min.x,g.boundingBox.max.x,-g.boundingBox.min.z,g.boundingBox.max.z)<site[3]+.35,site[0]+' keeps to its plot');
  }
  assert.equal(used.size,Object.keys(objects).length);
  const blocked={resolveCapsule:x=>({hitCount:x>-340?1:0,hitTag:'stall'}),addCylinder(){}};
  const [x]=findClear(['t',-338,-434,1.2],{soil:()=>50,walkableHeightAt:()=>50,collisionWorld:blocked});
  assert.ok(x<=-340);
  assert.equal(findClear(['t',0,0,1],{soil:()=>50,walkableHeightAt:()=>50.4}),null);
  const group=createSmallKit({root:new Group(),soil:heightAt,walkableHeightAt:heightAt});
  assert.equal(group.children.length,pitches.length);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {gifts,giftFootprints,oldTempleBlocks,readGifts,tributeStones} from '../src/world/summit-gifts.js';
import {distanceToWay} from '../src/world/summit-paving.js';
import {agoraGround,planeBeds,startingPosts} from '../src/world/agora-ground.js';

const previous=globalThis.fetch;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=previous}

// Corners of an oriented plan, and the usual separating-axis test.
const corners=({pos:[x,z],rot,halfW,halfD})=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>
  [x+i*halfW*Math.cos(rot)+j*halfD*Math.sin(rot),z-i*halfW*Math.sin(rot)+j*halfD*Math.cos(rot)]);
function apart(a,b){
  const p=corners(a),q=corners(b);
  return [a.rot,a.rot+Math.PI/2,b.rot,b.rot+Math.PI/2].some(t=>{
    const on=list=>list.map(([x,z])=>x*Math.cos(t)-z*Math.sin(t)),u=on(p),v=on(q);
    return Math.max(...u)<Math.min(...v)||Math.max(...v)<Math.min(...u);
  });
}
test('gifts keep off the processional way and each other',()=>{
  const all=[...giftFootprints()];
  assert.ok(all.length>=gifts.length+tributeStones.length);
  for(const [i,a] of all.entries()){
    for(const [x,z] of corners(a))assert.ok(distanceToWay(x,z)>0,'on the way: '+a.pos);
    for(const b of all.slice(i+1))assert.ok(apart(a,b),a.pos+' meets '+b.pos);
  }
});
test('blocks of the old temple lie almost level with a low edge all round',()=>{
  const blocks=oldTempleBlocks(heightAt);
  assert.ok(blocks.length>100);
  for(const {x,y,z,yaw,len,w,tilt:[a,b]} of blocks){
    assert.ok(Math.abs(a)<=.0176*len&&Math.abs(b)<=.0176*w,'tilted at '+[x,z]);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    for(const p of [-1,1])for(const q of [-1,1]){
      const out=y+a*p+b*q-heightAt(x+c*p*len/2+s*q*w/2,z-s*p*len/2+c*q*w/2);
      assert.ok(out>0&&out<.13,'edge '+out);
    }
  }
});
test('every gift has a near and a lighter far figure in the baked file',()=>{
  const file=readFileSync(new URL('../src/data/summit-gifts.bin',import.meta.url));
  const models=readGifts(file.buffer.slice(file.byteOffset,file.byteOffset+file.length));
  let far=0;
  for(const name of [...gifts.map(o=>o.model??o.name),'zeusOx']){
    const {near,far:light}=models[name],count=g=>g.index.count/3;
    assert.ok(count(near)<22000&&count(light)<count(near)*.4,name);
    near.computeBoundingBox();
    // Theseus's boulder is set into its base.
    const low=near.boundingBox.min.y;
    assert.ok(low<.02&&low>(name==='rock'?-.40:-.02),name+' stands on its base '+low);
    far+=count(light);
  }
  assert.ok(far<30000,'far figures '+far);
});
test('wet earth and straw keep to the ground and to a small budget',async()=>{
  const {createSpillGround,strawAt,wetPlaces}=await import('../src/world/spill-ground.js'),{Group}=await import('three');
  const {publicPlaces}=await import('../src/city/public-places.js');
  const spill=createSpillGround({root:new Group(),ground:heightAt}),[water,straw]=spill.group.children;
  assert.ok(wetPlaces().length>20&&water.geometry.index.count/3<20000);
  const p=water.geometry.attributes.position;
  for(let i=0;i<p.count;i+=7){const d=p.getY(i)-heightAt(p.getX(i),p.getZ(i));assert.ok(d>.005&&d<.07,'spill at '+d)}
  const [stable]=publicPlaces().stables;
  spill.update({position:{x:stable.x,z:stable.z}});
  assert.ok(straw.visible&&straw.count>=strawAt(stable,heightAt,0).length);
  spill.update({position:{x:stable.x+4000,z:stable.z}});
  assert.ok(!straw.visible&&!water.visible);
});
test('starting posts cross the way and plane beds stay small',()=>{
  const {posts,beds}=agoraGround(heightAt);
  assert.equal(startingPosts.length,5);
  assert.equal(beds.length,planeBeds.length);
  const count=g=>(g.index?.count??g.attributes.position.count)/3;
  assert.ok(count(posts)+beds.reduce((n,g)=>n+count(g),0)<20000);   // the banks of the beds die away without an edge to see
  for(const g of beds){const n=g.attributes.normal;let up=0;for(let i=0;i<n.count;i++)up+=n.getY(i)>0;assert.ok(up/n.count>.98)}
});

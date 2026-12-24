// The light in the depth of the porches, traced again for the sun and sky that are seen (pipeline/bake-porch-light.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {DataUtils} from 'three';
import {decodeRegion} from '../src/core/irradiance-data.js';
import {layPorches} from '../src/core/gl-irradiance.js';

const read=n=>{const b=readFileSync(new URL('../src/data/irradiance/'+n,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
const receipt=JSON.parse(readFileSync(new URL('../src/data/irradiance/porches.json',import.meta.url)));
const agora=()=>decodeRegion(read('agora-bounce.bin'));
const luma=(p,at)=>[.2126,.7152,.0722].reduce((s,w,c)=>s+w*DataUtils.fromHalfFloat(p[at+c]),0);

test('the light of the porches lies on the probes it was traced for and leaves all others alone',()=>{
  const old=agora(),now=layPorches(agora(),read('porches.bin')),bytes=read('porches.bin'),count=new Uint32Array(bytes,0,4)[1],set=new Set();
  assert.equal(createHash('sha256').update(new Uint8Array(bytes)).digest('hex'),receipt.asset);
  assert.deepEqual([old.nx,old.ny,old.nz],receipt.grid);
  for(let at=16;at<bytes.byteLength;at+=28)set.add(new Uint32Array(bytes,at,1)[0]);
  assert.equal(set.size,count);
  let brighter=0;
  for(let i=0;i<old.nx*old.ny*old.nz;i++){
    // The fourth number of every colour is the height of the ground: it stays.
    for(let k=0;k<4;k++)assert.equal(now.probes[16*i+4*k+3],old.probes[16*i+4*k+3]);
    if(!set.has(i)){for(let k=0;k<16;k++)assert.equal(now.probes[16*i+k],old.probes[16*i+k]);continue}
    for(let k=0;k<16;k++)assert.ok(Number.isFinite(DataUtils.fromHalfFloat(now.probes[16*i+k])));
    const l=luma(now.probes,16*i);assert.ok(l>=0&&l<1.5,'probe '+i+' '+l);brighter+=l>luma(old.probes,16*i);
  }
  assert.ok(brighter>.6*count,brighter+' of '+count+' are lighter');
});

test('the back wall of the Painted Stoa gets what an exact trace gives it, and enough to read the pictures by',()=>{
  const wall=receipt.porches.find(p=>p.porch==='stoa_poikile').check,mean=k=>wall.reduce((s,r)=>s+r[k],0)/wall.length;
  assert.ok(mean('after')>1.7*mean('before'));
  assert.ok(Math.abs(mean('after')/mean('traced')-1)<.25,mean('after')+' '+mean('traced'));
});

test('the walls of the Royal Stoa and of every part of the Stoa of Zeus get what an exact trace gives them',()=>{
  const at=(id,pick=()=>true)=>receipt.porches.find(p=>p.porch===id).check.filter(pick),mean=(rows,k)=>rows.reduce((s,r)=>s+r[k],0)/rows.length;
  const zeus=pick=>at('stoa_zeus',pick);
  // The Royal Stoa is low and shallow: 39 probes for its whole room, so the fit runs up to two fifths above the trace.
  for(const [name,rows,gain,off=.35] of [['royal',at('royal_stoa'),1.1,.4],['royal, foot of the wall',at('royal_stoa',r=>r.y<1),1.3,.4],['hall of Zeus',zeus(r=>Math.abs(r.u)<12),1.7],
    ['its left wing',zeus(r=>r.way==='along'),1.6],['its right wing',zeus(r=>r.way==='-along'),1.6]]){
    assert.ok(rows.length>2,name);
    assert.ok(mean(rows,'after')>gain*mean(rows,'before'),name+' is lighter: '+mean(rows,'before')+' '+mean(rows,'after'));
    assert.ok(Math.abs(mean(rows,'after')/mean(rows,'traced')-1)<off,name+' '+mean(rows,'after')+' '+mean(rows,'traced'));
  }
});

test('a file for another grid is refused',()=>{
  const b=read('porches.bin');new Uint32Array(b,0,4)[2]++;assert.throws(()=>layPorches(agora(),b),/Invalid porch light/);
});

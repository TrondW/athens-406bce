import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loomWarp,loomWeb,shedRod} from '../src/streaming/loom.js';

test('the loom rod clears every thread and separates the two banks below the web',()=>{
  const banks=new Set();
  for(const {knot:[,y,z],ends} of loomWarp(0))for(const [,u,v] of ends){
    const distance=((u-y)*(shedRod.z-z)-(v-z)*(shedRod.y-y))/Math.hypot(u-y,v-z);
    assert.ok(Math.abs(distance)>shedRod.radius+.0021);
    assert.ok(y<shedRod.y && shedRod.y+shedRod.radius<u);
    banks.add(Math.sign(distance));
  }
  assert.equal(banks.size,2);
});

test('the patterned web has continuous joins, a taut lower edge and a roll over the beam',()=>{
  const edges=new Map();
  let rear=false,crest=false;
  const web=loomWeb(0);
  assert.equal(Object.keys(web).length,3);
  for(const geometry of Object.values(web)){
    const p=geometry.attributes.position;
    assert.ok(p.count>0 && p.array.every(Number.isFinite));
    const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].join(',');
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),z=p.getZ(i);
      if(y<.945)assert.ok(Math.abs(z-.02)<.001);
      if(y>2.67)crest=true;
      if(z<-.06)rear=true;
      const a=key(i),b=key(i%3===2?i-2:i+1);
      const edge=a<b?a+'|'+b:b+'|'+a;
      edges.set(edge,(edges.get(edge)??0)+1);
    }
  }
  assert.ok(rear&&crest);
  for(const [edge,n] of edges){
    if(n===2)continue;
    assert.equal(n,1);
    const [[x,y,z],[u,v,w]]=edge.split('|').map(s=>s.split(',').map(Number));
    // Only the selvages, the unfinished edge and the tucked end are open.
    assert.ok((x===u&&Math.abs(x)>1.129)||(y===v&&(y<.941||(z===w&&Math.hypot(y-2.6,z)<.065&&y<2.55))));
  }
});

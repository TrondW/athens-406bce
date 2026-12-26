import test from 'node:test';
import assert from 'node:assert/strict';
import {COURT_FLOOR,OPEN,courtSites,farArbor} from '../src/city/court-green.js';
import {solvedLayout} from '../src/city/athens_neighborhoods.js';
import {climberShape} from '../src/plants/climbers.js';

test('the courts named here are open to the sky',()=>{
  const {archetypes}=solvedLayout();
  for(const [arch,[x0,x1,z0,z1]] of Object.entries(OPEN)){
    const a=archetypes[arch];
    for(const part of ['wall','roof','cloth']){
      const g=a[part];if(!g)continue;
      const p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count;
      for(let t=0;t<n;t+=3){
        const v=[0,1,2].map(k=>{const i=ix?ix.getX(t+k):t+k;return [p.getX(i),p.getY(i),p.getZ(i)]});
        if(Math.max(...v.map(q=>q[1]))<1.2)continue;
        // The middle of a triangle over the court would be a roof on it.
        const [x,,z]=[0,1,2].map(k=>(v[0][k]+v[1][k]+v[2][k])/3);
        assert.ok(!(x>x0+.3&&x<x1-.3&&z>z0+.3&&z<z1-.3),`type ${arch}: ${part} over its court at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
    }
  }
});
test('two courts in three are green and the rest stay clear',()=>{
  const {trees,arbors,pots,layout}=courtSites(),courts=Object.keys(OPEN).reduce((n,k)=>n+layout.placements[k].length,0),roofs=arbors.filter(a=>a.roof).length,share=(trees.length+arbors.length-roofs)/courts;
  console.log('courts',courts,'trees',trees.length,'arbours',arbors.length,'on roofs',roofs,'pots',pots.length);
  assert.ok(share>.5&&share<.76,share.toFixed(2));
  for(const o of [...trees,...arbors])assert.ok(Number.isFinite(o.x+o.y+o.z));
  assert.ok(Object.values(OPEN).every(r=>r[1]-r[0]>1.9&&r[3]-r[2]>1.7)&&COURT_FLOOR>.7);
});
test('an arbour is light from afar and stands at head height',()=>{
  const {near}=climberShape('vine','arbor',0),far=farArbor();
  assert.ok(near.index.count/3<900&&far.index.count/3<80,`${near.index.count/3} ${far.index.count/3}`);
  assert.ok(far.boundingBox.max.y>2.2&&far.boundingBox.max.y<3.2);
});

test('an arbour seen from afar still stands on its posts',()=>{
  const g=farArbor(),p=g.attributes.position,feet=new Set();
  for(let i=0;i<p.count;i++)if(p.getY(i)<0)feet.add(Math.sign(p.getX(i))+','+Math.sign(p.getZ(i)));
  assert.equal(feet.size,4,'one foot at every corner');
  assert.ok(g.index.count/3<=80,'and it stays light');
});

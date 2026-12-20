import {test} from 'node:test';
import assert from 'node:assert/strict';
import {enuToWGS84} from '../src/geo/enu.js';
import {
  fortificationRing as ring,fortificationControls as controls,fortificationGates as gates,
  fortificationAlternates as excluded,fortificationFit,fortificationRegistration,longWallJunctions
} from '../src/geo/fortification-survey.js';

const byID=id=>controls.find(c=>c.id===id);
const length=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const side=([x,z],[u,v],[a,b])=>(u-x)*(b-z)-(v-z)*(a-x);
test('wall registration is in WGS84 east and south, with withheld control localities',()=>{
  const checks=fortificationFit.checks;
  const held=checks.filter(c=>!c.fit);
  assert.equal(held.length,5);
  assert.equal(checks.length-held.length,6);
  assert.ok(Math.max(...held.map(c=>c.error))<12);
  assert.ok(Math.max(...checks.map(c=>c.error))<14);
  assert.ok(Math.abs(Math.hypot(fortificationFit.a,fortificationFit.b)-1.734)<.005);
  assert.ok(fortificationFit.a>0&&Math.abs(fortificationFit.b)<.03);
  assert.ok(length(byID('acharnian').point,[176,-1054])<1);
  assert.ok(length(byID('itonian').point,[416,433])<1);
  for(const {id,lat,lon} of fortificationRegistration){
    const p=enuToWGS84(...byID(id).point);
    assert.ok(Math.abs(p.lat-lat)<1e-8&&Math.abs(p.lon-lon)<1e-8);
  }
});
test('clockwise, non-self-intersecting course, with no duplicated closing vertex',()=>{
  let metres=0,area=0;
  assert.equal(new Set(controls.map(c=>c.id)).size,ring.length);
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    assert.ok(length(a,b)>20);
    metres+=length(a,b);
    area+=side([0,0],a,b)/2;
    assert.ok(controls[i].locator&&controls[i].uncertainty>0&&controls[i].sources.length>1);
    for(let j=i+2;j<ring.length;j++){
      if(!i&&j===ring.length-1)continue;
      const c=ring[j],d=ring[(j+1)%ring.length];
      assert.ok(side(a,b,c)*side(a,b,d)>0||side(c,d,a)*side(c,d,b)>0,'crossing '+i+' and '+j);
    }
  }
  // Detect a coordinate-system or perimeter rescale before publishing the map.
  assert.ok(Math.abs(metres-6116.35)<.1);
  assert.ok(Math.abs(area/1e4-231.885)<.01);
});
test('gates are separate from excluded phases, western pass hypotheses and later cross-wall',()=>{
  assert.deepEqual(gates.map(c=>c.id),['dipylon','eriai','acharnian','northeast','diochares',
    'olympieion','itonian','phaleric','south','melitides','koile','piraeus','sacred']);
  for(const g of gates){
    assert.equal(g.point,ring[g.idx]);
    assert.ok(g.width>0&&g.widthBasis==='model clearance'&&g.type&&g.period&&g.note);
    assert.ok(g.url.startsWith('https://')&&g.uncertainty>=20);
  }
  assert.ok(excluded.some(g=>g.id==='diomeian')&&excluded.some(g=>g.id==='ridge'));
  assert.ok(!gates.some(g=>excluded.some(e=>e.id===g.id)));
  for(const [id,p] of Object.entries(longWallJunctions))assert.equal(byID(id+'-junction').point,p);
  const west=['phaleric-junction','melitides','south-junction','koile','north-junction','piraeus'].map(id=>byID(id).idx);
  assert.deepEqual(west,[...west].sort((a,b)=>a-b));
  assert.ok(length(byID('koile').point,byID('melitides').point)>210);
  assert.ok(length(byID('sacred').point,byID('dipylon').point)>65);
});

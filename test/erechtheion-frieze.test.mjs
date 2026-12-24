import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {Group} from 'three';
import {bandWidth,erechtheionOrder,intervals,pinFigures,strips} from '../src/sculpt/friezes.js';

const folder=new URL('../assets/reliefs/',import.meta.url),list=JSON.parse(readFileSync(new URL('friezes.json',folder),'utf8'));

test('every strip of the frieze is carved, as wide as the wall expects it',()=>{
  for(const [name,width] of Object.entries(strips)){
    const s=list['frieze-'+name];assert.ok(s,name+' is on the common picture');
    assert.ok(Math.abs(s.size[0]-width)<.002,`${name} ${s.size[0]} m`);
    assert.ok(s.size[1]<=.581,'no higher than the dark band');
    assert.ok(s.size[3]<.01,'no pale block behind the figures from afar');
    for(const part of ['.bin','-colour.ktx2','-normal.ktx2'])assert.ok(existsSync(new URL(`frieze-${name}${part}`,folder)),name+part);
    const bytes=['.bin','-colour.ktx2','-normal.ktx2'].reduce((n,p)=>n+statSync(new URL(`frieze-${name}${p}`,folder)).size,0);
    assert.ok(bytes<900e3,`${name} ${Math.round(bytes/1e3)} KB`);
  }
});

test('no strip is seen twice on one side, and the groups crowd and part without two equal intervals side by side',()=>{
  const length={east:11,south:22.71,west:11,north:22.71,porchNorth:10.38,porchEast:5.79,porchWest:6.77};
  for(const [side,names] of Object.entries(erechtheionOrder)){
    assert.equal(new Set(names).size,names.length,side);
    const free=length[side]-bandWidth(names)*(side.startsWith('porch')?.975:1)-.08,gaps=intervals(names.length,free);
    assert.ok(Math.abs(gaps.reduce((s,v)=>s+v,0)-free)<1e-9,side+' fills its wall');
    assert.ok(Math.min(...gaps)>=-.1101,`${side}: laps by ${Math.min(...gaps).toFixed(2)} m`);
    assert.ok(Math.max(...gaps)<.70,`${side}: ${Math.max(...gaps).toFixed(2)} m empty`);
    for(let i=1;i<gaps.length;i++)assert.ok(Math.abs(gaps[i]-gaps[i-1])>.02,side+' keeps an even beat');
  }
});

test('figures stand on their own side, in order from left to right for the eye',()=>{
  const parent=new Group(),names=['king','women'];
  const south=pinFigures({parent,names,x:-5.5,y:7,z:0,ry:-Math.PI/2,length:4});
  assert.ok(south.every(s=>s.x<=-5.5+1e-9&&s.x>-5.52),'on the wall, one group a little before the other');
  // Whoever looks north at the south side has the west at his left hand: +z is east here.
  assert.ok(south[0].z<south[1].z);
  assert.ok(south.every(s=>s.cast===false));
  assert.throws(()=>pinFigures({parent,names,x:0,y:0,z:0,ry:0,length:2}),/do not fit/);
});

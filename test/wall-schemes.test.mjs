// Painted walls of houses: the schemes, what every converted house receives, and
// the figures that hang in a band of Kallias' rooms.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {hung,kinds,layout,names,patterns,rowOf,schemes,schemeFor,sideOf,table,WIDE} from '../src/city/wall-schemes.js';
import {paintHouse,wallFaces,wallPaint} from '../src/city/room-paint.js';
import {roomFaces,standingPlots} from '../src/city/grand-plots.js';
import pictures,{SHEET,BYTES} from '../src/data/wall-pictures.js';
import {buildQuarters} from '../src/city/agora-quarters.js';
import {buildIndustrial} from '../src/city/industrial-houses.js';

const kallias=standingPlots.find(p=>p.id==='melite-kallias'),heights=n=>[...new Set(roomFaces(kallias).filter(f=>schemeFor({house:kallias.id,room:f.room})===n).map(f=>+(f.high-f.foot).toFixed(2)))].filter(h=>h>2);

test('every scheme climbs from floor to roof in every room it may stand in',()=>{
  for(const n of names){
    // A wall of its own has to fit its own room only.
    const s=schemes[n],high=n==='gable'?[1]:s.colour==='own'?heights(n):s.rank>3?[3,3.4,4.4]:[2.4,2.8,3.4];
    assert.ok(2*s.bands.length+1<=WIDE,n+' has too many bands');
    for(const h of high){
      let last=0;for(const b of layout(n,h)){assert.ok(b.to>last-1e-9,`${n} at ${h} m: ${b.to} after ${last}`);last=b.to;assert.ok(kinds.includes(b.kind??'plain'));if(b.kind==='pattern')assert.ok(patterns.includes(b.row),n+' '+b.row)}
      assert.ok(Math.abs(last-h)<1e-9||last>=h,n);
    }
  }
  const t=table();assert.equal(t.data.length,4*t.width*t.height);assert.ok(t.data.every(Number.isFinite));
});

test('rank, colour and forbidden pigments decide, and a house does not repeat itself',()=>{
  const used=new Set(),got=[0,1,2,3].map(i=>schemeFor({house:'x',room:'r'+i,rank:2,used}));
  assert.equal(new Set(got).size,4);assert.ok(got.every(n=>schemes[n].rank===2));
  for(let rank=1;rank<5;rank++)for(const room of 'abcdefgh'){
    const s=schemes[schemeFor({house:'east-z2',room,rank,without:['red','deep','rose']})];
    assert.ok(!s.bands.some(b=>['red','deep','rose'].includes(b.c)||(b.inks??[]).some(c=>['red','deep','rose'].includes(c))));
  }
  assert.equal(schemes[schemeFor({house:'y',room:'court',rank:1,colour:'yard'})].air,1);
});

test('faces end at corners and leave doors open',()=>{
  const walls=[{a:[0,0],b:[4,0],half:.2,top:3},{a:[4,0],b:[4,3],half:.2,top:3},{a:[4,3],b:[0,3],half:.2,top:3,openings:[[2,1,2.1]]},{a:[0,3],b:[0,0],half:.2,top:3}];
  const inside=(u,v)=>u>0&&u<4&&v>0&&v<3?{id:'one',rank:2}:null,faces=wallFaces(walls,()=>0,inside);
  assert.equal(faces.length,4);
  for(const f of faces){const L=Math.hypot(f.b[0]-f.a[0],f.b[1]-f.a[1]);assert.ok(Math.abs(L-(Math.abs(f.n[0])>.5?2.6:3.6))<.02,'length '+L);
    // Left to right as seen from the room.
    assert.ok((f.b[0]-f.a[0])*f.n[1]-(f.b[1]-f.a[1])*f.n[0]>0)}
  assert.equal(faces.filter(f=>f.openings.length).length,1);
  const mesh=paintHouse('test-house',walls,()=>0,inside);assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  // Nothing is painted across the doorway.
  const {position:p,normal:n}=mesh.geometry.attributes;for(let i=0;i<p.count;i+=3){const m=k=>(p.array[3*i+k]+p.array[3*i+3+k]+p.array[3*i+6+k])/3;if(n.getZ(i)<-.9&&m(1)<1.9)assert.ok(Math.abs(m(0)-2)>.4)}
});

test('every room one can enter has a painted wall',()=>{
  const seen=new Map();
  for(const g of [buildQuarters(()=>0),buildIndustrial(()=>0)])g.traverse(o=>{
    if(!o.name.endsWith(':fittings:paint'))return;const w=o.geometry.attributes.wall;assert.ok(w,o.name+' still has the old coat');
    const rows=new Set();for(let i=0;i<w.count;i++)rows.add(w.getW(i));seen.set(o.name,rows.size);
    for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite),o.name);
  });
  assert.ok(seen.size>=8,'houses: '+seen.size);
});

test('figures fit the walls of Kallias',()=>{
  assert.ok(existsSync(new URL(`../assets/paintings/${SHEET}.ktx2`,import.meta.url)));assert.ok(BYTES>1e6&&BYTES<14e6);
  const p=kallias;
  for(const [room,sides] of Object.entries(hung['melite-kallias']))for(const [side,list] of Object.entries(sides)){
    const face=roomFaces(p).filter(f=>f.room===room&&sideOf(f.n)===side).sort((a,b)=>b.length-a.length)[0];assert.ok(face,room+' '+side);
    for(const [name,from] of list){
      const parts=pictures[name];if(!parts){assert.fail(name+' is not painted')}
      let at=0;for(const [a,b,l,r,t,f] of parts){assert.ok(Math.abs(a-at)<1e-3);at=b;assert.ok(l<r&&t<f&&r<=1&&f<=1)}
      assert.ok(from+at<=face.length+.03,`${name} is longer than its wall: ${from+at} / ${face.length}`);
    }
  }
  const dining=wallPaint('t',roomFaces(p).filter(f=>f.room==='dining').map(f=>({...f,high:f.high-f.foot})),{house:p.id});
  assert.ok(dining.userData.figures);assert.ok(rowOf('torchbearer')>0);
});

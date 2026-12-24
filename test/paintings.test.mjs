// The painted boards and walls: what is hung exists, fits its sheet and stays within the memory set aside for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import list from '../src/data/paintings.js';
import {BUDGET,frames,paintings,row} from '../src/world/paintings.js';
import {cityPictures} from '../src/city/pictures.js';

const file=n=>fileURLToPath(new URL('../assets/paintings/'+n+'.ktx2',import.meta.url));
const sheetsIn=g=>{const s=new Set();g.traverse(o=>{if(o.isMesh&&o.material.name.startsWith('Painting · '))s.add(o.material.name.slice(11))});return [...s]};
const bytes=l=>l.reduce((n,s)=>n+list.sheets[s].bytes,0);

test('every sheet is there, in the size the list gives, and holds only pictures of the list',()=>{
  const used=new Set(Object.values(list.pictures).flatMap(p=>p.parts.map(q=>q[0])));
  assert.deepEqual([...used].sort(),Object.keys(list.sheets).sort());
  for(const [name,s] of Object.entries(list.sheets)){
    const b=fs.readFileSync(file(name)),w=b.readUInt32LE(20),h=b.readUInt32LE(24);
    assert.equal(b.subarray(1,7).toString('latin1'),'KTX 20',name);assert.ok(w%4===0&&h%4===0&&Math.max(w,h)<=4096,`${name} ${w} x ${h}`);
    assert.ok(Math.abs(s.bytes/(w*h*2/3)-1)<.01,name+' takes '+s.bytes);
  }
});

test('every picture also lies on the small sheet, in its own proportions, and no two overlap there',()=>{
  const b=fs.readFileSync(file('small')),W=b.readUInt32LE(20),H=b.readUInt32LE(24),l=Object.entries(list.pictures);
  assert.ok(Math.abs(list.small.bytes/(W*H*2/3)-1)<.01);
  for(const [name,p] of l){
    const [u0,v0,u1,v1]=p.small??[];assert.ok(u0>=0&&v0>=0&&u1<=1&&v1<=1&&u1>u0&&v1>v0,name);
    const w=(u1-u0)*W,h=(v1-v0)*H;assert.ok(Math.abs(w/h/(p.w/p.h)-1)<.12,name+' '+w+' x '+h);
    for(const [n2,q] of l)if(n2!==name)assert.ok(q.small[0]>=u1||q.small[2]<=u0||q.small[1]>=v1||q.small[3]<=v0,name+' on '+n2);
  }
});

test('the parts of a picture meet without gap or overlap and lie on their sheet',()=>{
  for(const [name,p] of Object.entries(list.pictures)){
    let x=0;for(const [,u0,v0,u1,v1,a,b] of p.parts){assert.ok(Math.abs(a-x)<1e-5&&b>a,name);x=b;assert.ok(u0>=0&&u1<=1.00001&&u1>u0&&v0>=0&&v1<=1.00001&&v1>v0,name)}
    assert.ok(Math.abs(x-1)<1e-5,name);
  }
});

test('the pictures of the heroes’ halls hang in the city and no place asks for more than its share',()=>{
  const g=cityPictures(()=>0),places=g.children.map(c=>c.name);
  for(const n of ['lost-theseion','lost-anakeion'])assert.ok(places.includes('pictures:'+n),n);
  for(const c of g.children){const s=sheetsIn(c);assert.ok(s.length&&bytes(s)<BUDGET*.4,c.name+' '+bytes(s))}
  const stoa=sheetsIn(paintings(['oinoe','amazons','troy','marathon'].map((name,i)=>({name,at:[i*9,0,0]}))));assert.ok(bytes(stoa)<BUDGET*.4,'Painted Stoa '+bytes(stoa));
});

test('a row of pictures reads from left to right and faces the room',()=>{
  // The east wall of a room, seen from its middle: left is north.
  const l=row(['diomedes','orestes'],[3,-4],[3,4],1.9);
  assert.ok(l[0].at[2]<l[1].at[2]&&l.every(p=>p.at[0]<3));
  const n=[Math.sin(l[0].turn),Math.cos(l[0].turn)];assert.ok(n[0]<-.999&&Math.abs(n[1])<1e-6);
  const f=frames(l);f.geometry.computeBoundingBox();const b=f.geometry.boundingBox;assert.ok(b.max.x<=3.001&&b.min.z>-4&&b.max.z<4);
});

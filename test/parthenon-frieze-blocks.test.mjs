import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {BoxGeometry,Group} from 'three';
import {buildParthenonIonicFrieze,friezeBlocks,friezeFinds,friezeSeat,layBlocks} from '../src/arch/parthenon-frieze.js';
import {plan} from '../src/arch/parthenon.js';
import {isCut} from '../src/data/relief-cut.js';
import {lists,readRelief,reliefLevel} from '../src/sculpt/relief-library.js';

const folder=new URL('../assets/reliefs/',import.meta.url),list=JSON.parse(readFileSync(new URL('parthenon.json',folder),'utf8'));

test('every carved block is there, as wide as its place and as high as its course',()=>{
  assert.ok(lists.includes('parthenon'),'the library reads the list of the Parthenon');
  let all=0,card=0;
  for(const {name,w,size} of [friezeBlocks,friezeFinds].flatMap(o=>Object.values(o).flat())){
    const s=list[name];assert.ok(s,name+' is on the common picture');assert.ok(isCut(name),name+' may be shown');assert.ok(s.one,name+' is painted as one stone: the page does not wear the paint again');
    assert.ok(Math.abs(s.size[0]-w)<.004,`${name} ${s.size[0]} m, expected ${w}`);
    assert.ok(s.size[1]<=1.03,`${name} ${s.size[1]} m high`);
    let bytes=0;
    for(const part of ['.bin','-colour.ktx2','-normal.ktx2']){
      const f=new URL(name+part,folder);assert.ok(existsSync(f),name+part);bytes+=statSync(f).size;
      if(part!=='.bin'){const t=readFileSync(f);card+=t.readUInt32LE(20)*t.readUInt32LE(24)*4/3}
    }
    assert.ok(bytes<(.3+(size>3?1.45:.45)*w)*1e6,`${name} ${Math.round(bytes/1e3)} KB`);all+=bytes;
  }
  assert.ok(all<24e6,`${Math.round(all/1e3)} KB for the carved blocks`);assert.ok(card<36e6,`${(card/1e6).toFixed(1)} MB on the card`);
});

test('the blocks of a side touch each other and end at the corners, in order for the eye',()=>{
  const seat=friezeSeat(plan),parent=new Group();
  const east=layBlocks(parent,'east',seat),b=friezeBlocks.east,wide=2*seat.x/b.reduce((n,q)=>n+q.w,0);
  assert.ok(Math.abs(wide-1)<.001,'no figure is stretched');
  let edge=-seat.x;
  east.forEach((s,i)=>{assert.ok(Math.abs(s.x-b[i].w*wide/2-edge)<1e-9,s.name);edge+=b[i].w*wide;assert.ok(Math.abs(s.z-seat.z)<1e-9);assert.equal(s.y,seat.foot)});
  assert.ok(Math.abs(edge-seat.x)<1e-9);
  assert.throws(()=>layBlocks(new Group(),'east',{...seat,x:seat.x+.2}),/do not fit/);
});

test('block V: every fold is shape to 25 m, a light mesh after that, and a millimetre of stone to each point of the slope',async()=>{
  const b=friezeBlocks.east[4],f=readFileSync(new URL(b.name+'.bin',folder)),{levels,w,h}=await readRelief(f.buffer.slice(f.byteOffset,f.byteOffset+f.length));
  assert.equal(b.name,'pf-e5');assert.ok(Math.abs(w-4.42)<.001&&Math.abs(h-1.02)<.001);
  const [near,middle]=levels.map(l=>l.index.count/3);assert.ok(near<=125000&&near>60000,`${near} triangles near`);assert.ok(middle<=12000,`${middle} triangles in the middle`);
  assert.equal(reliefLevel(25,b.size),0);assert.equal(reliefLevel(26,b.size),1);assert.equal(reliefLevel(80,b.size),1);
  const t=readFileSync(new URL(b.name+'-normal.ktx2',folder));assert.ok(b.w/t.readUInt32LE(20)<.00105,`${(b.w/t.readUInt32LE(20)*1e3).toFixed(2)} mm to a point`);
});

test('West II stands beside the north corner, and no cast stands in its place',()=>{
  const parent=new Group(),group=buildParthenonIonicFrieze(parent,plan,Array.from({length:9},()=>new BoxGeometry(1,1,1)));
  const [f]=friezeFinds.west,seat=friezeSeat(plan),mesh=group.getObjectByName('Parthenon:frieze-west'),p=mesh.geometry.attributes.position;
  const a=f.at-seat.x,b=a+f.w;let left=false,right=false;
  for(let i=0;i<p.count;i++){const x=p.getX(i);assert.ok(x<=a+1e-6||x>=b-1e-6,`a cast at ${x}`);left||=x<a;right||=x>b}
  assert.ok(right);assert.ok(b<seat.x);
});

import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';
import {seats,seatFrame,seatLevels,seatDistance,buildKolonosBenches} from '../src/arch/kolonos-benches.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

const temple=sites.hephaisteion,frame=seatFrame(temple);
let group,top,walk;
before(async()=>{
  const {fetch}=globalThis;
  globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
  try{await loadAthensTerrain()}finally{globalThis.fetch=fetch}
  group=buildKolonosBenches(atticaGround,new T.MeshStandardMaterial(),temple);
  const root=new T.Group();
  root.add(group);
  root.updateMatrixWorld(true);
  top=seatLevels(atticaGround,frame);
  walk=buildAthensCrowds(null,{monuments:root},{people:false}).walkableHeightAt;
});

test('four rows of about forty metres keep the excavated spacing and face the square',()=>{
  assert.equal(seats.rows,4);
  assert.ok(seats.length>38&&seats.length<40);
  assert.ok(seats.spacing>=1.55&&seats.spacing<=1.6);
  assert.ok(seats.show>=.25&&seats.show<=.3);
  // Uphill is west, towards the temple.
  assert.ok(frame.up[0]<-.9&&frame.north[1]<-.9);
  const [s,e]=frame.local(...frame.at(12,3));
  assert.ok(Math.abs(s-12)<1e-9&&Math.abs(e-3)<1e-9);
});

test('no soil lies over a seat and each row is one step above the last',()=>{
  for(let row=0;row<4;row++)for(let s=.4;s<seats.to(row);s+=.4)for(const e of [-.25,0,.25]){
    const [x,z]=frame.at(s,row*seats.spacing+e),y=top(row,s);
    assert.ok(atticaGround(x,z)<y-.02,'soil over row '+[row,s.toFixed(1),(atticaGround(x,z)-y).toFixed(2)]);
  }
  for(let row=1;row<4;row++)assert.ok(Math.abs(top(row,9)-top(row-1,9)-seats.show)<1e-9);
});

test('a visitor can climb the rows from the square and walk along each one',()=>{
  for(const s of [1,3,12,21,27]){
    let last=null;
    for(let e=-2;e<7.4;e+=.1){
      const y=walk(...frame.at(s,e));
      if(last!==null)assert.ok(Math.abs(y-last)<.42,'step at '+[s,e.toFixed(1),(y-last).toFixed(2)]);
      last=y;
    }
  }
  for(let row=0;row<4;row++)assert.ok(Math.abs(walk(...frame.at(10,row*seats.spacing))-top(row,10))<.02,'row '+row);
});

test('the top row ends about four metres short of the old hall, as recorded',()=>{
  const m=sites.old_bouleuterion_metroon,a=bearingToRotY(m.bearingDeg),c=Math.cos(a),s=Math.sin(a);
  let north=-Infinity;
  for(const i of [-1,1])for(const j of [-1,1]){
    const u=i*m.W/2,v=j*m.L/2,[along,up]=frame.local(m.enu[0]+u*c+v*s,m.enu[1]-u*s+v*c);
    if(up>-8)north=Math.max(north,along);
  }
  assert.ok(-north>3&&-north<4.6,'gap '+-north);
});

test('the seats stay clear of the halls and the Stoa of Zeus',()=>{
  for(const key of ['stoa_zeus','old_bouleuterion_metroon','new_bouleuterion']){
    const m=sites[key],a=bearingToRotY(m.bearingDeg),c=Math.cos(a),s=Math.sin(a);
    for(let i=-1;i<=1;i+=.05)for(let j=-1;j<=1;j+=.05){
      const u=i*m.W/2,v=j*(m.L??m.D)/2;
      assert.ok(seatDistance(frame,m.enu[0]+u*c+v*s,m.enu[1]-u*s+v*c)>.8,key);
    }
  }
});

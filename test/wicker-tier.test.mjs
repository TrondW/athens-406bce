import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BufferGeometry,DirectionalLight,Line3,Mesh,PerspectiveCamera,Uint8BufferAttribute,Vector3} from 'three';
import {prepareGLBatch,createBatchPass} from '../src/core/gl-batches.js';
import {readReeds} from '../src/living/reeds.js';
import {reducedSheet,wickerTier} from '../src/living/surface-tier.js';

const reeds=readFileSync(new URL('../src/data/market_reeds.bin',import.meta.url));

test('all basket crossings and twisted rims survive at distance with the original winding',()=>{
  const g=readReeds(reeds),far=reducedSheet(g),ix=far.index.array;
  assert.ok(far.index.count<.65*g.index.count);
  const p=g.attributes.position,edge=new Line3(),v=new Vector3(),foot=new Vector3();
  let cursor=0,base=0;
  // 32 stakes, 16 woven bands and the pairs of twisted upper and lower rims.
  for(let tube=0;tube<52;tube++){
    const rows=tube<32?13:tube<48?128:tube<50?174:252;
    const end=base+(rows-1)*6;
    let from=base;
    for(;;){
      assert.equal(ix[cursor],from);
      const to=ix[cursor+1],closed=to===base;
      if(closed)assert.ok(tube>=32&&from===end);
      else assert.ok(to>from&&to<=end&&(to-from)%6===0);
      if(tube>=48&&!closed)assert.equal(to,from+6);
      for(let j=0;j<6;j++){
        const k=(j+1)%6;
        assert.deepEqual(Array.from(ix.subarray(cursor,cursor+6)),
          [from+j,to+j,to+k,from+j,to+k,from+k]);
        cursor+=6;
        edge.start.fromBufferAttribute(p,from+j);
        edge.end.fromBufferAttribute(p,to+j);
        for(let skipped=from+6;skipped<to;skipped+=6){
          // Every even station of each band passes over or under a stake.
          if(tube>=32)assert.equal((skipped-base)%12,6);
          v.fromBufferAttribute(p,skipped+j);
          assert.ok(edge.closestPointToPoint(v,true,foot).distanceTo(v)<=.0019);
        }
      }
      if(closed||tube<32&&to===end)break;
      from=to;
    }
    base=end+6;
  }
  assert.equal(cursor,ix.length);
  assert.equal(base,p.count);
  const unknown=g.clone();
  unknown.index.array[256]++;
  wickerTier(unknown);
  assert.equal(reducedSheet(unknown),null);
});

test('two baskets retain separate baked lighting, full closeups and the reflected mesh',()=>{
  const eye=new PerspectiveCamera(56,16/9,.1,200),sun=new DirectionalLight();
  const pass=createBatchPass(sun,eye);
  const renderer={domElement:{height:810},shadowMap:{enabled:true}};
  const full=readReeds(reeds),other=new BufferGeometry();
  other.setIndex(full.index);
  for(const [key,a] of Object.entries(full.attributes))other.setAttribute(key,a);
  for(const [i,geometry] of [full,other].entries()){
    const attr=new Uint8BufferAttribute(new Uint8Array(geometry.attributes.position.count*4).fill(i+5),4,true);
    geometry.setAttribute('transfer',attr);
    const m=new Mesh(geometry);m.name='Tripods:reeds';m.castShadow=true;
    m.position.x=i*.48-.24;m.updateMatrixWorld();
    prepareGLBatch(m);pass.solids.push(m);
  }
  const inspect=(z,far,camera=eye)=>{
    camera.position.z=z;camera.updateMatrixWorld();
    pass.beforeRender(renderer,null,camera);
    for(const [i,m] of pass.solids.entries()){
      const g=i?other:full;
      assert.ok(m.visible);
      assert.equal(m.geometry.index,far?reducedSheet(full).index:g.index);
      for(const [key,a] of Object.entries(g.attributes))assert.equal(m.geometry.attributes[key],a);
    }
    pass.restore();
    assert.equal(pass.solids[0].geometry,full);
    assert.equal(pass.solids[1].geometry,other);
  };
  inspect(1,false);
  inspect(5,true);
  inspect(5,false,eye.clone());
  inspect(3.8,true);
  inspect(3,false);
  inspect(3.8,false);
  inspect(5,true);
  renderer.domElement.height=1620;
  inspect(5,false);
  renderer.domElement.height=810;
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(4096);
  inspect(5,false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three/webgpu';
import {gardenMesh} from '../src/living/market-garden.js';
import {gardenWeights,readGardenSun,readGardenReturn} from '../src/living/garden-sun.js';
import {computeAthensSkyState,DEFAULT_DATE_406BCE} from '../src/geo/ephemeris.js';

const baked=readFileSync(new URL('../src/data/garden-sun.bin',import.meta.url));
const hour=localSolarHour=>new Vector3(...computeAthensSkyState({...DEFAULT_DATE_406BCE,localSolarHour}).sun.dir);

test('flower shadows follow the moving sun, interpolate across noon and fade beyond the summer path',()=>{
  const g=gardenMesh(97.84,96.91).geometry;
  const directions=readGardenSun(g,baked);
  const weight=gardenWeights(directions);
  const w=v=>weight(v).flatMap(t=>t.toArray());
  for(const [i,h] of [7,9,10.5,12,13.5,15.25,16.5,18].entries()){
    const values=w(hour(h));
    assert.ok(values[i]>.9999);
    assert.ok(values.every(n=>n>=0&&n<=1));
  }
  const midday=w(directions[3].clone().lerp(directions[4],.5).normalize());
  assert.ok(Math.abs(midday[3]-.5)<1e-6&&Math.abs(midday[4]-.5)<1e-6);
  for(const h of [0,1,21])assert.equal(w(hour(h)).reduce((a,b)=>a+b),0);
  let previous=w(hour(7));
  for(let minute=421;minute<1080;minute++){
    const current=w(hour(minute/60));
    assert.ok(current.every((n,i)=>Math.abs(n-previous[i])<.025));
    assert.ok(Math.abs(current.reduce((a,b)=>a+b)-1)<1e-5);
    previous=current;
  }
});

test('directions and occlusion fields belong to the original planting with unchanged indices',()=>{
  const g=gardenMesh(.91,0).geometry;
  readGardenSun(g,baked);
  const {dawnShade,duskShade,position}=g.attributes;
  for(const a of [dawnShade,duskShade]){
    assert.equal(a.count,position.count);
    assert.equal(a.normalized,true);
    assert.ok(a.array.some(v=>v===0)&&a.array.some(v=>v===255));
  }
  assert.ok(dawnShade.array.some((n,i)=>Math.abs(n-duskShade.array[i])>180));
  assert.throws(()=>readGardenSun(g,baked.subarray(0,-1)));
  const broken=Buffer.from(baked);broken.writeFloatLE(NaN,12);
  assert.throws(()=>readGardenSun(g,broken));
  g.index.array[2]++;
  assert.throws(()=>readGardenSun(g,baked));
});

test('only leaves and petals receive a second hemisphere and old masks fail closed',()=>{
  const g=gardenMesh(97.84,96.91).geometry;
  const bytes=readFileSync(new URL('../src/data/garden-return.bin',import.meta.url));
  readGardenReturn(g,bytes);
  const {tissue,reverseTransfer:back,position}=g.attributes;
  assert.ok(back.normalized && back.count===position.count && tissue.count===position.count);
  let visible=0,solid=0;
  for(let i=0;i<position.count;i++){
    const t=tissue.getX(i);
    const total=back.getX(i)+back.getY(i)+back.getZ(i)+back.getW(i);
    assert.ok(total<=1.008 && t>=0 && t<=.35);
    if(!t){assert.equal(total,0);solid++}
    else if(total>.1)visible++;
  }
  assert.ok(visible>5000 && solid>5000);
  assert.throws(()=>readGardenReturn(g,bytes.subarray(1)));
  tissue.setX(0,.24);
  assert.throws(()=>readGardenReturn(g,bytes));
});

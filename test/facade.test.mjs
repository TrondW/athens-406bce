import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BoxGeometry,Vector3} from 'three/webgpu';
import {facadeGrid,facadeValues,surfaceKey,readFrontLight} from '../src/streaming/facade-light.js';
import {animalBase} from '../src/city/athens_living_props.js';
import {prizeParts} from "../src/city/athens_roads.js";

test('only neutral interior vertices can move without invalidating the street transfer',()=>{
  const reference=new BoxGeometry(.22,.20,.24).translate(0,.10,-.78).toNonIndexed();
  const field=new Uint8Array(2*reference.attributes.position.count).fill(255);
  const lookup=new Map([[surfaceKey(reference),field]]);
  const old=()=>({reference,front:0});
  const moved=reference.clone().translate(.2,0,-.12);
  assert.equal(facadeValues(moved,lookup,old),field);
  assert.equal(facadeValues(reference.clone().translate(0,0,.72),lookup,old),undefined);
  field[5]=246;
  assert.equal(facadeValues(moved,lookup,old),undefined);
  assert.equal(facadeValues(reference,lookup,old),field);
});

test('the plaster grid preserves the winding, UVs, bounds and surface area of the original box',()=>{
  const source=new BoxGeometry(4,2,.4).translate(0,1,5).toNonIndexed();
  const g=facadeGrid(source,5.2);
  assert.ok(g.index.count>source.attributes.position.count);
  const {position,normal,uv}=g.attributes;
  let area=0;
  const pt=i=>new Vector3().fromBufferAttribute(position,i);
  for(let i=0;i<g.index.count;i+=3){
    const [a,b,c]=g.index.array.subarray(i,i+3);
    const cross=pt(b).sub(pt(a)).cross(pt(c).sub(pt(a)));
    assert.ok(cross.dot(new Vector3().fromBufferAttribute(normal,a))>0);
    area+=cross.length()*.5;
  }
  assert.ok(Math.abs(area-20.8)<.0001);
  assert.ok(uv.array.every(x=>x>=0&&x<=1));
  g.computeBoundingBox();source.computeBoundingBox();
  assert.ok(source.boundingBox.equals(g.boundingBox));
  assert.notEqual(surfaceKey(g),surfaceKey(g.clone().translate(.003,0,0)));
});

test('the house contains distinct indirect light and short contact data',()=>{
  const buffer=Uint8Array.from(readFileSync(new URL('../src/data/choragos.bin',import.meta.url))).buffer;
  const values=readFrontLight(buffer);
  assert.equal(values.size,5);
  assert.ok([...values.values()].some(arr=>arr.some((v,i)=>i%2===1&&v+25<arr[i-1])));
  assert.throws(()=>readFrontLight(buffer.slice(0,-1)));
});

test('a resting cat uses the local cobbles and larger animals clear the uphill side',()=>{
  const point={x:0,z:0,yOff:-.004},sample=(x,z)=>90+x*.2;
  assert.equal(animalBase({...point,compact:true},sample),90-.004);
  assert.ok(animalBase(point,sample)>90.055);
  assert.equal(animalBase({...point,y:100},sample),100);
});

test('the street dedication matches its two Blender fields and the raised lyre shades the slab',()=>{
  const file=readFileSync(new URL('../src/data/prize.bin',import.meta.url));
  const fields=readFrontLight(Uint8Array.from(file).buffer);
  const slabs=prizeParts().slice(0,2);
  assert.equal(fields.size,slabs.length);
  for(const g of slabs){
    const values=fields.get(surfaceKey(g));
    assert.equal(values?.length,2*g.attributes.position.count);
    assert.ok(values.every((c,i)=>i%2===0||c<=values[i-1]));
  }
  const stone=slabs[0],contact=fields.get(surfaceKey(stone));
  const {position:p,normal:n}=stone.attributes;
  const behind=[],bare=[];
  for(let i=0;i<p.count;i++){
    if(n.getZ(i)>-.99||Math.abs(p.getZ(i)+.70)>.001)continue;
    const x=Math.abs(p.getX(i)),y=p.getY(i);
    if(x<.115&&Math.abs(y-1.29)<.061)behind.push(contact[i*2]);
    if(x<.165&&Math.abs(y-1.97)<.035)bare.push(contact[i*2]);
  }
  const mean=s=>s.reduce((a,b)=>a+b,0)/s.length;
  assert.ok(behind.length>50&&bare.length>45);
  assert.ok(mean(behind)+30<mean(bare));
});

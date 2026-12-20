import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,BoxGeometry,Raycaster,SRGBColorSpace,Vector3} from 'three';
import {firedClay,loomWeightFinish,storageJar,kilnWasters,sherd} from '../src/streaming/fired-clay.js';
import {press} from '../src/streaming/workshop-layout.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

test('the broken neck and curved kiln sherds rest on the floor with closed fracture edges',()=>{
  const {terra,clay,char}=kilnWasters();
  for(const g of [...terra,...clay,...char]){
    g.computeBoundingBox();
    assert.ok(Math.abs(g.boundingBox.min.y)<1e-6);
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
  }
  for(let i=0;i<8;i++){
    const g=sherd(41+i,.067+.029*(i%3),.7);
    g.computeBoundingBox();
    assert.ok(Math.abs(g.boundingBox.min.y)<1e-6);
    assert.ok(g.boundingBox.max.y>.01);
    const p=g.attributes.position,ind=g.index.array,edge=new Map();
    const key=i=>new Vector3().fromBufferAttribute(p,i).toArray().map(v=>Math.round(v*1e6)).join(',');
    for(let j=0;j<ind.length;j+=3)for(let k=0;k<3;k++){
      const id=[key(ind[j+k]),key(ind[j+(k+1)%3])].sort().join('/');
      edge.set(id,(edge.get(id)??0)+1);
    }
    for(const count of edge.values())assert.equal(count,2);
  }
});

test('fired vessels preserve their throwing marks and pigment across both renderers',()=>{
  const source=firedClay();
  const {convert}=createGLFinishes({pbr:()=>assert.fail('pottery should not request a roof tile atlas')});
  const gl=convert(source,new Mesh(new BoxGeometry(),source));
  assert.equal(gl.map,source.map);
  assert.equal(gl.map.colorSpace,SRGBColorSpace);
  assert.equal(gl.color.getHex(),0xffffff);
  assert.equal(gl.bumpMap,source.bumpMap);
  assert.equal(gl.bumpScale,source.bumpScale);
  const {width:w,height:h,data:p}=gl.bumpMap.image;
  let across=0,rise=0,seam=0;
  for(let y=1;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    const step=Math.abs(p[i]-p[y*w+(x+1)%w]);
    across+=step;
    rise+=Math.abs(p[i]-p[i-w]);
    if(x===w-1)seam+=step;
  }
  assert.ok(rise>1.25*across&&seam*w<1.2*across);
});

test('oil jars have a hollow neck, a level seat for their covers, and smooth lathe joins',()=>{
  const sample=(m,x,z)=>new Raycaster(new Vector3(x,2,z),new Vector3(0,-1,0)).intersectObject(m)[0].point.y;
  for(const [x,z,scale] of press.jars){
    const jar=storageJar(x,0,z,scale),mesh=new Mesh(jar);
    jar.computeBoundingBox();
    assert.equal(jar.boundingBox.min.y,0);
    const {normal,uv}=jar.attributes,n=jar.parameters.points.length;
    for(let i=0;i<n;i++){
      const j=normal.count-n+i;
      const a=new Vector3().fromBufferAttribute(normal,i);
      const b=new Vector3().fromBufferAttribute(normal,j);
      assert.ok(a.distanceTo(b)<.00001);
      assert.ok(Math.abs(uv.getX(j)-uv.getX(i)-1)<.00001);
    }
    assert.ok(sample(mesh,x+.03,z)<.1);
    for(let i=0;i<21;i++){
      const r=.275*scale,a=i*2*Math.PI/21;
      const top=sample(mesh,x+r*Math.cos(a),z+r*Math.sin(a));
      assert.ok(Math.abs(top-1.09*scale)<.0001);
    }
  }
});

test('the five press jars share one sheet with plain ceramics and carry three firings into the necks',()=>{
  const source=firedClay();
  const {width,height,data}=source.map.image;
  const gl=createGLFinishes({pbr:null}).convert(source,new Mesh(storageJar(0,0,0,1),source));
  assert.equal(gl.map,source.map);
  assert.equal(gl.map.repeat.y,gl.bumpMap.repeat.y);
  assert.equal(gl.map.repeat.y*height,384);
  const tints=new Map();
  for(const [x,z,s] of press.jars){
    const jar=storageJar(x,0,z,s),{uv}=jar.attributes,p=jar.parameters.points;
    const row=i=>Math.floor(uv.getY(i)*gl.map.repeat.y*height);
    const average=(i,c)=>{
      let sum=0;
      for(let u=0;u<width;u++)sum+=data[(row(i)*width+u)*4+c];
      return sum/width;
    };
    assert.ok(row(0)>384&&row(p.length-1)<height);
    for(let i=1;i<p.length;i++)assert.ok(row(i)>=row(i-1));
    // The lowest point inside is much darker than the exposed shoulder.
    const shoulder=p.findIndex(v=>v.y>.7);
    assert.ok(average(p.length-1,0)<average(shoulder,0)*.35);
    tints.set(row(0),average(shoulder,1));
  }
  const green=[...tints.values()].sort((a,b)=>a-b);
  assert.equal(green.length,3);
  assert.ok(green[1]-green[0]>10&&green[2]-green[1]>10);
});

test('the loom weights share the plain buff clay with no ridges or interior blackening',async()=>{
  const {nikiasLoom}=await import('../src/streaming/nikias-loom.js');
  const {weights}=nikiasLoom(1.06);
  const source=firedClay(),{width,height,data}=source.map.image;
  const phases=new Set();
  for(const [i,g] of weights.entries()){
    const {position,uv}=g.attributes,shape=position.array.slice();
    loomWeightFinish(g,i);
    assert.deepEqual(position.array,shape);
    phases.add(uv.getX(0)%1);
    for(let k=0;k<uv.count;k++){
      const row=Math.floor(height*source.map.repeat.y*uv.getY(k));
      assert.ok(row>384&&row<height);
      let sum=0;
      for(let u=0;u<width;u++)sum+=data[4*(row*width+u)+1];
      assert.ok(sum/width>109);
    }
  }
  assert.equal(phases.size,weights.length);
});

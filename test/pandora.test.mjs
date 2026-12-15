import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Mesh,Raycaster,Triangle,Vector3} from 'three';
import {pandoraRelief} from '../src/arch/pandora.js';
import {readFigures} from '../src/arch/parthenon-relief.js';

const source=readFileSync(new URL('../src/data/parthenon-relief.bin',import.meta.url));
const figures=readFigures(source);
const relief=pandoraRelief(figures);

test('both inlays fit the pedestal and key into the same face',()=>{
  assert.deepEqual(Object.keys(relief).sort(),['gold','ivory']);
  let triangles=0;
  for(const g of Object.values(relief)){
    assert.ok(g.isBufferGeometry);
    const {position,normal}=g.attributes;
    const index=g.index.array;
    assert.equal(normal.count,position.count);
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(normal.array.every(Number.isFinite));
    assert.ok(index.every(i=>i<position.count));
    assert.equal(index.length%3,0);
    const triangle=new Triangle();
    for(let i=0;i<index.length;i+=3){
      triangle.setFromAttributeAndIndices(position,index[i],index[i+1],index[i+2]);
      assert.ok(triangle.getArea()>0);
    }
    triangles+=index.length/3;
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    assert.ok(min.x>=-7.505/2 && max.x<=7.505/2);
    assert.ok(min.y>=-.375 && max.y<=.375);
    assert.ok(min.z<0 && min.z>-.005 && max.z>.09 && max.z<=.110);
  }
  assert.ok(triangles<=30000);
});

test('the veil, face and horse groups are visible from in front of the dais',()=>{
  const meshes=Object.entries(relief).map(([name,g])=>Object.assign(new Mesh(g),{name}));
  function inlay(x,y){
    const ray=new Raycaster(new Vector3(x,y,.2),new Vector3(0,0,-1),0,.2);
    return ray.intersectObjects(meshes)[0]?.object.name;
  }
  assert.equal(inlay(0,.259),'ivory');
  assert.equal(inlay(0,-.10),'gold');
  assert.equal(inlay(-.23,.03),'gold');
  assert.equal(inlay(0,.33),'gold');
  assert.equal(inlay(.234,.086),'gold');
  assert.equal(inlay(-3.56,-.25),'gold');
  assert.equal(inlay(-3.19,-.082),'ivory');
  assert.equal(inlay(3.52,-.05),'ivory');
});

test('rebuilding the pedestal preserves the shared metope casts and their winding',()=>{
  const rebuilt=pandoraRelief(figures);
  const original=readFigures(source);
  for(const [i,g] of figures.entries()){
    assert.deepEqual(g.attributes.position.array,original[i].attributes.position.array);
    assert.deepEqual(g.index.array,original[i].index.array);
    assert.equal(g.attributes.normal,undefined);
  }
  for(const key of Object.keys(relief)){
    const a=relief[key],b=rebuilt[key];
    assert.deepEqual(a.attributes.position.array,b.attributes.position.array);
    assert.deepEqual(a.attributes.normal.array,b.attributes.normal.array);
    assert.deepEqual(a.index.array,b.index.array);
  }
});

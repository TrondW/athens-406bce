import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3, Matrix4 } from 'three';
import { erechtheionWest } from '../src/arch/erechtheion.js';
import { MONUMENTS_406BCE as sites } from '../src/data/monuments_406bce.js';

const {W, colH} = sites.erechtheion;
const g = erechtheionWest(W-1.2, colH, {});
g.updateMatrixWorld(true);
function fromWest(x,y) {
  return new Raycaster(new Vector3(x,y,-2),new Vector3(0,0,1)).intersectObject(g)[0];
}
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-5, x+' should equal '+y);

test('the four west Ionic bases have bearings and the capitals reach the beam',()=>{
  const row = g.getObjectByName('erechtheion:west-ionic-columns');
  assert.equal(row.count,4);
  row.geometry.computeBoundingBox();
  for(let i=0; i<row.count; ++i) {
    const m = new Matrix4();
    row.getMatrixAt(i,m);
    const x=m.elements[12];
    near(x,1.97*(i-1.5));
    near(m.elements[13]+row.geometry.boundingBox.max.y,colH);
    near(m.elements[13]+row.geometry.boundingBox.min.y,colH-5.61);
    const cap = fromWest(x,5);
    assert.equal(cap.object,row);
    assert.ok(cap.point.z<-.25);
    const bearing = fromWest(x,colH-5.61-.022);
    assert.equal(bearing.object.name,'erechtheion:west-parapet');
    assert.ok(bearing.point.z<-.423);
  }
});

test('all five spaces have a two-metre parapet and see-through grille above it',()=>{
  const sill=colH-5.61+2;
  for (const x of [-3.94,-1.97,0,1.97,3.94]) {
    const lower = fromWest(x,sill-.2);
    assert.equal(lower.object.name,'erechtheion:west-parapet');
    near(lower.point.z,0);
    const depth = new Map();
    for(let k=-15;k<=15;k++){
      const hit=fromWest(x+k*.01,sill+1.7);
      depth.set(hit.object.name,hit.point.z);
    }
    assert.ok(depth.get('erechtheion:west-grille')<.13);
    assert.ok(depth.get('erechtheion:west-recess')>2.5);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Mesh,Raycaster,Vector3} from 'three';
import {boundaryStone,markerStone,publicStones,statueBase} from '../src/arch/summit-dedications.js';
import {atticStroke} from '../src/arch/attic-lettering.js';

test('every public stone has rows of old Attic letters, and worn ones cannot be read as words',()=>{
  for(const [id,rows] of Object.entries(publicStones)){
    assert.ok(rows.length>=3&&rows.length<=13,id+' '+rows.length);
    for(const row of rows){
      assert.ok(row.length&&row.length<=15,id+' '+row);
      for(const letter of row)assert.ok(/[0-7 ]/.test(letter)||atticStroke(letter),id+' has no '+letter);
    }
  }
  assert.equal(publicStones.antiochis.join('').slice(0,26),'ΕΔΟΧΣΕΝΤΕΙΒΟΛΕΙΚΑΙΤΟΙΔΕΜΟΙ');
});
test('the rows are cut into one unbroken face, red in the grooves',()=>{
  for(const [id,rows] of Object.entries(publicStones)){
    const cluster=id==='gift',g=markerStone(cluster,rows),plain=markerStone(cluster),{position:p,color:c}=g.attributes;
    for(const k of ['x','y','z']){
      assert.ok(Math.abs(g.boundingBox.min[k]-plain.boundingBox.min[k])<1e-6);
      assert.ok(Math.abs(g.boundingBox.max[k]-plain.boundingBox.max[k])<1e-6);
    }
    assert.ok(g.index.count/3<13000,id+' '+g.index.count/3);
    assert.ok([...p.array,...c.array,...g.attributes.normal.array].every(Number.isFinite),id);
    let red=0;for(let i=0;i<c.count;i++)if(c.getX(i)>3*c.getY(i))red++;
    assert.ok(red>300,id);
    const mesh=new Mesh(g),ray=new Raycaster(new Vector3(),new Vector3(0,0,-1));let cuts=0;
    for(let i=0;i<500;i++){
      ray.ray.origin.set(.55*((i*.618)%1-.5)+.00013,1.0+.9*((i*.377)%1),1);
      const [hit]=ray.intersectObject(mesh);assert.ok(hit,id);
      assert.ok(hit.point.z<.112&&hit.point.z>.09,id+' '+hit.point.toArray());
      if(hit.face.normal.z<.99)cuts++;
    }
    assert.ok(cuts>5,id+' '+cuts);
  }
  assert.ok(boundaryStone(['ΗΟΡΟΣ','ΠΥΚΝΟΣ'],{half:.34,face:.15,y0:.23,y1:1.85}).index.count>600);
  assert.ok(statueBase({w:1.55,d:1.55,h:1.6},'eleutherios').index.count>statueBase({w:1.55,d:1.55,h:1.6},'other').index.count);
});
test('no typeface is left on the stones of the historical city',()=>{
  const src=readFileSync(new URL('../src/world/athens_sculptures.js',import.meta.url),'utf8');
  for(const line of src.split('\n'))if(/= .*makeGreekInscriptionPlaqueMaterial\(/.test(line))assert.match(line,/fantasy \?/);
  assert.doesNotMatch(readFileSync(new URL('../src/world/athens_monuments.js',import.meta.url),'utf8'),/fillText/);
});

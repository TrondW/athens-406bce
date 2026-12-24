import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Matrix4,MeshBasicMaterial,Vector3} from 'three';
import {reflectedCast,buildParthenonPediments} from '../src/world/athens_sculptures.js';
import {districtFinish} from '../pipeline/district-views.mjs';

test('reflected sculptural casts retain outward normals without modifying their shared source',()=>{
  for(const source of [new BoxGeometry(),new BoxGeometry().toNonIndexed()]){
    source.translate(3,1,0);
    const original=source.attributes.position.array.slice();
    const g=reflectedCast(source);
    assert.equal(g,reflectedCast(source));
    assert.deepEqual(source.attributes.position.array,original);
    assert.notEqual(source.attributes.position,g.attributes.position);
    for(let i=0;i<g.index.count;i+=3){
      const [a,b,c]=[i,i+1,i+2].map(j=>new Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(j)));
      const normal=new Vector3().fromBufferAttribute(g.attributes.normal,g.index.getX(i));
      assert.ok(a.x<0);
      assert.ok(b.sub(a).cross(c.sub(a)).dot(normal)>0);
    }
  }
});

test('both pediments keep mirrored and unmirrored sculpture in positive scale draw calls',()=>{
  const stone=new MeshBasicMaterial(),matrix=new Matrix4();
  const group=buildParthenonPediments({blue:stone,marbles:[stone,stone,stone]});
  let ordinary=0,mirrored=0;
  for(const mesh of group.children){
    if(!mesh.isInstancedMesh)continue;
    assert.equal(districtFinish(mesh),'marbleTrim');
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      assert.ok(matrix.determinant()>0);
      if(mesh.name.endsWith('|reflected'))mirrored++;else ordinary++;
    }
  }
  assert.ok(mirrored+ordinary>=20);   // the carved gods of both gables are statues of their own; parthenon-gable proves that no place is empty
  assert.ok(mirrored>0&&ordinary>0);
});

test('Cycles keeps the gold and ivory weights and the white marble roof',()=>{
  const finish=(name,g)=>districtFinish({name:'Parthenon:'+name,geometry:g,material:{name:'stone:bronze'}});
  assert.equal(finish('east-Athena',{attributes:{finish:{itemSize:2}}}),'cultFigure');
  assert.equal(finish('east-Athena'),'gold');
  assert.equal(finish('roof'),'marbleTrim');
  assert.equal(finish('tiles'),'marbleTrim');
});

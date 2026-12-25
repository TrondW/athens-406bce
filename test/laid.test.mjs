// Earth swept over the edge of a road is see-through. It belongs to the ground: it must be painted before the feet that
// stand in it, or it lies over them and they shimmer at every step.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AdditiveBlending,BoxGeometry,Mesh,MeshStandardMaterial,SkinnedMesh} from 'three';
import {inTurn,lies} from '../src/core/gl-laid.js';
import {declareRole} from '../src/core/roles.js';

const box=new BoxGeometry(),soil={transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-4};
const put=(m,order=0,role=null,Kind=Mesh)=>{const o=new Kind(box,m);o.renderOrder=order;if(role)declareRole(o,role);inTurn(o);return o};

test('soil and stains come after the landscape and before whoever stands on it',()=>{
  const verge=put(new MeshStandardMaterial(soil),1),damp=put(new MeshStandardMaterial(soil),2),house=put(new MeshStandardMaterial());
  const man=put(new MeshStandardMaterial(),0,{whole:true,feet:true}),goat=put(new MeshStandardMaterial(),0,{moves:'animal'}),hero=put(new MeshStandardMaterial(),0,null,SkinnedMesh),door=put(new MeshStandardMaterial(),0,{moves:'door'});
  assert.equal(verge.material.laid,true);
  assert.ok(verge.renderOrder>6,'the landscape and the sea are drawn at 4 to 6');
  assert.ok(damp.renderOrder>verge.renderOrder,'their own order stays');
  for(const o of [man,goat,hero])assert.ok(o.renderOrder>damp.renderOrder&&o.renderOrder<9000,'before the rain and the sky');
  for(const o of [house,door])assert.equal(o.renderOrder,0);
});

test('water, light and glass are still painted last',()=>{
  for(const m of [{transparent:true},{...soil,blending:AdditiveBlending},{polygonOffset:true}]){
    const o=put(new MeshStandardMaterial(m),3);assert.ok(!lies(o.material)&&!o.material.laid);assert.equal(o.renderOrder,3);
  }
});

test('a second look changes nothing',()=>{const o=put(new MeshStandardMaterial(soil),2),was=o.renderOrder;inTurn(o);assert.equal(o.renderOrder,was)});

test('the renderer files such a layer with the solid things',()=>{
  const three=readFileSync(new URL('../src/vendor/three.module.js',import.meta.url),'utf8');
  assert.match(three,/material\.transparent === true && material\.laid !== true \) \{\s+transparent\.push/);
});

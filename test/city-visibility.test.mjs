import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,InstancedMesh,Matrix4,PerspectiveCamera,MeshStandardMaterial,Color,Texture,ShaderLib} from 'three';
import {treeBatches,selectForGL} from '../src/world/tree-batches.js';
import {landscape} from '../src/core/gl-engine.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

test('each root keeps exactly one trunk and one crown across tier changes and rebasing',()=>{
  const eye=new PerspectiveCamera(70,1.77,.05,2000);
  const roots=[26,110,120,127,131,135,200,610];
  function batch(tier,canopy){
    const shape=new BoxGeometry(2,3,2).translate(0,canopy?6:1.5,0);
    const mesh=new InstancedMesh(shape,new MeshStandardMaterial(),roots.length);
    mesh.userData.treeTier=tier;
    roots.forEach((z,i)=>{
      mesh.setMatrixAt(i,new Matrix4().makeTranslation(0,0,-z));
      mesh.setColorAt(i,new Color(i/8,.1,.2));
    });
    return treeBatches(mesh)[0];
  }
  const trunk=[batch('near',false),batch('far',false)];
  const crown=[batch('near',true),batch('far',true)];
  const select=(mesh,shift)=>{
    mesh.position.x=shift;mesh.updateMatrixWorld();
    selectForGL(mesh,eye,null);
    const out=[];
    for(let i=0;i<mesh.count;i++){
      const z=-mesh.instanceMatrix.array[16*i+14];
      assert.equal(mesh.instanceColor.array[i*3],roots.indexOf(z)/8);
      out.push(z);
    }
    return out;
  };
  for(const z of [0,10,80,600,3,0]){
    let last;
    for(const shift of [0,512]){
      eye.position.set(shift,2,z);eye.updateMatrixWorld();
      const rows=trunk.map(m=>select(m,shift));
      assert.deepEqual(rows,crown.map(m=>select(m,shift)));
      assert.deepEqual(rows.flat().sort((a,b)=>a-b),roots);
      if(last)assert.deepEqual(rows,last);
      if(z===0){assert.ok(rows[0].includes(110));assert.ok(rows[1].includes(135))}
      if(z===600)assert.equal(rows[0].length,0);
      last=rows;
    }
  }
});

test('steep slopes share rebased limestone colour and cavity maps with the relief',()=>{
  const textures={earth:new Texture(),stone:new Texture()};
  const set={map:new Texture(),armMap:new Texture()};
  const g=landscape(textures,{value:null},set,new Texture());
  const s={...ShaderLib.standard,uniforms:{}};
  g.onBeforeCompile(s);
  assert.equal(s.uniforms.arCliff.value,set.map);
  assert.equal(s.uniforms.arCracks.value,set.armMap);
  assert.match(s.fragmentShader,/rockRelief/);
  assert.match(s.fragmentShader,/arRoot-vViewPosition/);
});

test('Dionysus gets worn stone underfoot with the path to the cistern',()=>{
  const {convert}=createGLFinishes({textures:{earth:new Texture()}});
  const source=new MeshStandardMaterial({name:'v6-sanctuary-dionysus-multi-zone-plaza'});
  const mat=convert(source,{isMesh:true,geometry:new BoxGeometry()});
  const s={...ShaderLib.standard,uniforms:{}};
  mat.onBeforeCompile(s);
  assert.match(s.fragmentShader,/#define AF_FESTIVAL_COURT/);
  assert.match(s.fragmentShader,/#define AF_GRAVEL/);
  assert.doesNotMatch(s.vertexShader,/attribute float cartOffset/);
});

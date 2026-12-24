import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,InstancedMesh,Matrix4,PerspectiveCamera,MeshStandardMaterial,Color,Texture,ShaderLib} from 'three';
import {treeBatches,selectForGL} from '../src/world/tree-batches.js';
import {prepareGLBatch} from '../src/core/gl-batches.js';
import {landscape} from '../src/core/gl-engine.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

test('each root keeps exactly one trunk and one crown across tier changes and rebasing',()=>{
  const eye=new PerspectiveCamera(70,1.77,.05,2000);
  const roots=[26,78,88,91,94,99,200,610];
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
      if(z===0){assert.ok(rows[0].includes(78));assert.ok(rows[1].includes(99))}
      if(z===600)assert.equal(rows[0].length,0);
      last=rows;
    }
  }
});

test('young olives change detail before the mature grove and after the shadow limit',()=>{
  const eye=new PerspectiveCamera(60,1.6,.05,500);
  const tiers=['near','far'].map(treeTier=>{
    const m=new InstancedMesh(new BoxGeometry(),new MeshStandardMaterial(),2);
    m.userData.treeTier=treeTier;
    m.setMatrixAt(0,new Matrix4().makeTranslation(-2,0,-100));
    m.setMatrixAt(1,new Matrix4().makeTranslation(2,0,-100));
    return treeBatches(m,1,[{detailReach:60},{}])[0];
  });
  for(const [distance,near] of [[58,2],[78,1],[100,0],[45,2]]){
    eye.position.z=distance-100;
    eye.updateMatrixWorld();
    for(const m of tiers)selectForGL(m,eye,null);
    assert.deepEqual(tiers.map(m=>m.count),[near,2-near]);
    if(near===1)assert.deepEqual(tiers.map(m=>m.instanceMatrix.array[12]),[2,-2]);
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
  assert.match(s.fragmentShader,/float fold=textureLod\(arKarst,p\*\.053,5\.\)/);
  assert.match(s.fragmentShader,/float bed=[^;]+\(fold-\.3\)/);
  assert.match(s.fragmentShader,/rockRelief/);
  assert.match(s.fragmentShader,/arRoot-vViewPosition/);
  assert.match(s.fragmentShader,/rangeM\*column/);
  assert.match(s.fragmentShader,/exp\(-airDepth\*mix/);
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

test('Vessels, steps, columns, towers and shelter batches select placements for each eye and the sun independently',()=>{
  const eye=new PerspectiveCamera(64,1,.1,400);
  const sun=eye.clone();
  sun.rotation.y=Math.PI;sun.updateMatrixWorld();
  for(const kind of ['kerameikos-lekythos','kerameikos-lekythos-trim','kerameikos-stele','entry-stairs-12step','entry-stairs-contour','Hephaisteion:columns','South Stoa I:exterior-columns','tower','shelter']){
    const g=new BoxGeometry(1,1,1,16,16,16);
    const m=new InstancedMesh(g,new MeshStandardMaterial(),4);
    m.userData.staticPlacements=kind==='tower'||kind==='shelter';
    m.name=m.userData.staticPlacements?'':kind.includes(':')?kind:'neighborhoods:'+kind+':q1_1';
    const depths=[18,-295,85,-15];
    depths.forEach((z,i)=>m.setMatrixAt(i,new Matrix4().makeTranslation(0,0,z)));
    m.castShadow=kind==='kerameikos-stele'||kind==='tower';
    prepareGLBatch(m);
    const list=(view,shadow)=>{
      selectForGL(m,view,shadow);
      return Array.from({length:m.count},(_,i)=>m.instanceMatrix.array[16*i+14]);
    };
    assert.deepEqual(list(eye,null),[-295,-15]);
    assert.deepEqual(list(sun,null),[18,85]);
    // What the sun sees lies first, so that its map draws those copies alone.
    assert.deepEqual(list(eye,sun),m.castShadow?[18,85,-295,-15]:[-295,-15]);
    if(m.castShadow){
      const drawn=(when,camera)=>{m[when]({isWebGLRenderer:true},m,eye,camera);return m.count};
      assert.equal(drawn('onBeforeShadow',sun),2);assert.equal(drawn('onAfterShadow',sun),4);
      assert.equal(drawn('onBeforeShadow',eye),4,'another light draws every copy');
    }
    assert.deepEqual(list(eye,null),[-295,-15]);
  }
});

test('a rejected grove does not displace another street or change its species',async()=>{
  const {plantPatch}=await import('../src/world/athens_flora.js');
  const {RNG}=await import('../src/core/rng.js');
  const rng=new RNG(406),first=rng.next;
  const grove=(x,z,n)=>plantPatch(rng,'grove',x,z,()=>Array.from({length:n},()=>rng.next()));
  const a=grove(19,-8,24);
  grove(-23,0,11);
  assert.deepEqual(grove(19,-8,24),a);
  assert.notDeepEqual(grove(-19,8,24),a);
  assert.throws(()=>plantPatch(rng,'courtyard',20,65,()=>{throw Error('missing ground')}));
  assert.equal(rng.next,first);
  assert.equal(rng.random(),new RNG(406).random());
});

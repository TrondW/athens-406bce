import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { uniform } from 'three/tsl';
import { createCitizenPbrPartMaterial } from '../src/living/crowds.js';
import { buildFestival } from '../src/living/festival.js';
import { tailor } from '../src/living/drape.js';
import { hydriaGeometry, goatMaterial } from '../src/living/market.js';
import { lightFacade,surfaceKey } from '../src/streaming/facade-light.js';
import { dressedPoros } from '../src/materials/marble.js';
import { sacredOlive } from '../src/world/sacred_olive.js';

// Exercise Three's WGSL code generation without requiring the external scans
// or a GPU. Browser testing is still needed for compilation and shading.
test('the animated portrait, lyre performance and olive generate WGSL', () => {
  const renderer = new T.WebGPURenderer({ canvas: { width: 900, height: 550, style: {}, addEventListener() {} } });
  renderer.backend.device = { limits: { maxUniformBufferBindingSize: 65536 } };
  renderer.hasFeature = renderer.hasCompatibility = () => false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera();
  const build = mesh => {
    const builder = renderer.backend.createNodeBuilder(mesh, renderer);
    builder.camera = camera;
    builder.scene = scene;
    builder.build();
    assert.match(builder.vertexShader, /@vertex/);
    assert.match(builder.fragmentShader, /@fragment/);
    for (const text of [builder.vertexShader, builder.fragmentShader]) {
      assert.doesNotMatch(text, /\b(?:undefined|NaN|Infinity)\b/, mesh.material.name);
    }
  };

  // Supply only the browser placeholders needed by the stone texture loader.
  // The actual asset downloads and sampling are exercised in the city review.
  const doc = globalThis.document, img = globalThis.Image;
  try {
    globalThis.document = {createElement: () => ({getContext: () => null})};
    globalThis.Image = class {};
    const wall = new T.BoxGeometry(3, 2, 0.5);
    const material = dressedPoros();
    build(new T.Mesh(wall, material));
    wall.setAttribute('archCoord', new T.Float32BufferAttribute(new Float32Array(wall.attributes.position.count * 4), 4));
    build(new T.Mesh(wall, material));
  } finally {
    if (doc === undefined) delete globalThis.document;
    else globalThis.document = doc;
    if (img === undefined) delete globalThis.Image;
    else globalThis.Image = img;
  }
  const source = new T.MeshStandardMaterial({ map: new T.DataTexture() });
  source.userData.portrait = {
    hero: true, tailored: true, longDrape: true, eye: [0, 1.55, .08], spacing: .031, lip: -.055,
    side: [1, 0, 0], up: [0, 1, 0], front: [0, 0, 1],
  };
  const geometry = new T.BoxGeometry();
  const colors = new Float32Array(geometry.attributes.position.count * 3).fill(1);
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  const motionNode = uniform(new T.Vector4(-1, .61, 1, 0));
  for (const slot of ['skin', 'eyes', 'beard', 'brows', 'hair', 'chiton', 'himation']) {
    const material = createCitizenPbrPartMaterial(source, 'mat_' + slot, {
      motionNode, playerPhase: slot === 'chiton' ? uniform(.2) : null,
    });
    assert.ok(material.positionNode);
    build(new T.InstancedMesh(geometry, material, 2));
  }
  source.userData.portrait.combed=true;
  source.userData.portrait.fillet=true;
  build(new T.InstancedMesh(geometry,createCitizenPbrPartMaterial(source,'mat_hair',{motionNode}),2));
  source.userData.portrait.groomed=true;
  const gazeNode=uniform(new T.Vector3(.24,.08,.75));
  for(const slot of ['mat_skin','mat_prop_papyrus','mat_prop_wood']){
    const material=createCitizenPbrPartMaterial(source,slot,{motionNode,gazeNode});
    assert.ok(material.positionNode);
    build(new T.InstancedMesh(geometry,material,2));
  }
  const stone=new T.MeshStandardNodeMaterial({map:new T.DataTexture()});
  const frontage=new T.Mesh(geometry.clone(),stone);
  const grid=geometry.clone();
  lightFacade(frontage,grid,new Map([[surfaceKey(grid),new Uint8Array(2*grid.attributes.position.count).fill(220)]]));
  assert.notEqual(frontage.material,stone);
  assert.equal(stone.colorNode,null);
  build(frontage);
  const festival = buildFestival(() => 0, { addCylinder() {} });
  festival.group.traverse(obj => { if (obj.isMesh) build(obj); });
  build(sacredOlive(0, 0));
  const goat=geometry.clone();
  goat.setAttribute('coatRoughness',new T.Float32BufferAttribute(new Float32Array(goat.attributes.position.count).fill(.87),1));
  build(new T.Mesh(goat,goatMaterial()));
});

test('measured jar and all five fittings have finite positions and valid indices',()=>{
  const jar=hydriaGeometry();
  jar.computeBoundingBox();
  assert.ok(Math.abs(jar.boundingBox.max.y-.4249)<.001);
  const fits=['demosthenes','sophocles','philosopher','woman_hebe','woman_chiton'];
  for (const g of [jar,...fits.map(name=>tailor('hero_'+name))]){
    const n=g.attributes.position.count;
    assert.ok(g.index.array.every(x=>x<n));
    for (const a of Object.values(g.attributes)){
      assert.equal(a.count,n);
      assert.ok(a.array.every(Number.isFinite));
    }
  }
  assert.equal(tailor('unsupported'),null);
});

test('street walkers slow and turn at both ends without teleporting', async () => {
  const {streetStep} = await import('../src/living/crowds.js');
  const pre={road:{pts:[[0,0],[10,0]]},cum:[0,10],total:10};
  for (const dir of [-1,1]) {
    const a={pre,u:.5,dir,speed:.1};
    for (const t of [5,15]) {
      const l=streetStep(a,t-.01), r=streetStep(a,t+.01), mid=streetStep(a,t);
      assert.ok(Math.abs(l.x-r.x)<.01);
      assert.ok(Math.cos(l.yaw-r.yaw)>.98);
      assert.equal(mid.stride,0);
      assert.ok(mid.x===0 || mid.x===10);
    }
    assert.ok(Math.abs(Math.sin(streetStep(a,0).yaw)-dir)<1e-4);
    assert.ok(Math.abs(Math.sin(streetStep(a,10).yaw)+dir)<1e-4);
  }
});

test('the complete flower material generates both sides of the lit WebGPU shader', async()=>{
  const {readFileSync}=await import('node:fs');
  const {readReeds}=await import('../src/living/reeds.js');
  const {applyStallLight}=await import('../src/living/stall-light.js');
  const data=name=>readFileSync(new URL('../src/data/'+name+'.bin',import.meta.url));
  const {group}=buildFestival(()=>0,{addCylinder(){}},readReeds(data('market_reeds')));
  const garden=group.getObjectByName('Tripods:market-garden');
  const targets=[new T.Mesh(hydriaGeometry(),new T.MeshStandardNodeMaterial()),
    garden,group.getObjectByName('Tripods:wood'),...group.children.filter(m=>m.name==='Tripods:reeds')];
  applyStallLight(targets,data('market_transfer'),data('garden-sun'),data('garden-return'));
  const renderer=new T.WebGPURenderer({canvas:{width:1440,height:810,style:{},addEventListener(){}}});
  renderer.backend.device={limits:{maxUniformBufferBindingSize:65536}};
  renderer.hasFeature=renderer.hasCompatibility=()=>false;
  const builder=renderer.backend.createNodeBuilder(garden,renderer);
  builder.camera=new T.PerspectiveCamera();
  builder.scene=new T.Scene();
  builder.lightsNode=new T.LightsNode().setLights([new T.DirectionalLight(),new T.AmbientLight()]);
  builder.build();
  assert.match(builder.fragmentShader,/front_facing/);
  assert.match(builder.fragmentShader,/dpdx/);
  assert.match(builder.fragmentShader,/dpdy/);
  assert.match(builder.fragmentShader,/fwidth/);
  for(const shader of [builder.vertexShader,builder.fragmentShader]){
    assert.doesNotMatch(shader,/\b(?:undefined|NaN|Infinity)\b/);
  }
  const {blade,tissue}=garden.geometry.attributes;
  assert.equal(blade.count,tissue.count);
  let petals=0,leaves=0;
  for(let i=0;i<blade.count;i++)if(tissue.getX(i)){
    const x=blade.getX(i),t=blade.getY(i);
    assert.ok(t>=0 && t<=1);
    if(x>=3 && x<=5)leaves++;
    else if(x>=-1 && x<=1)petals++;
    else assert.fail('Missing coordinates on a translucent surface');
  }
  assert.ok(leaves>5000 && petals>5000);
});

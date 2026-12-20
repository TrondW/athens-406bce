import test, {before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {buildVineyard} from '../src/city/vineyard.js';
import {createGrapeVineLeafMaterial} from '../src/city/athens_living_props.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {heightAt, loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const core = new T.Mesh();
core.name = 'terrain-core-2400m-0';
let roads, garden;
before(async () => {
  const {fetch,document,Image} = globalThis;
  try {
    globalThis.fetch = async path => new Response(readFileSync(new URL('..'+path, import.meta.url)));
    await loadAthensTerrain();
    globalThis.document = {createElement: () => ({getContext: () => null})};
    globalThis.Image = class {};
    roads = buildAthensRoadsAndWaterworks();
    core.geometry = buildAtticaCoreGeometry();
    new T.Group().add(core, roads).updateMatrixWorld();
    garden = buildVineyard(roads);
  } finally {
    globalThis.fetch = fetch;
    if (document === undefined) delete globalThis.document; else globalThis.document = document;
    if (Image === undefined) delete globalThis.Image; else globalThis.Image = Image;
  }
});

test('theatre trellises cut out the same vine silhouette in WebGPU and WebGL',()=>{
  const source=createGrapeVineLeafMaterial();
  const cards=new T.InstancedMesh(new T.PlaneGeometry(.58,.58),source,6);
  const gl=createGLFinishes({pbr:null}).convert(source,cards);
  assert.equal(source.map,garden.getObjectByName('Kerameikos:vine-leaves').material.map);
  assert.equal(source.colorNode,null);
  assert.equal(source.opacityNode,null);
  assert.equal(gl.userData.glFinish,'leaf');
  assert.equal(gl.map,source.map);
  assert.equal(gl.alphaTest,source.alphaTest);
  assert.ok(gl.alphaTest>0&&gl.alphaTest<1);
  assert.equal(gl.side,T.DoubleSide);
  assert.equal(gl.color.getHex(),source.color.getHex());
  const {width:w,height:h,data}=gl.map.image;
  const visible=i=>data[i*4+3]>255*gl.alphaTest;
  for(const i of [0,w-1,w*(h-1),w*h-1])assert.ok(!visible(i));
  let coverage=0;
  for(let i=0;i<w*h;i++)if(visible(i))coverage++;
  assert.ok(coverage>.18*w*h&&coverage<.35*w*h);
});

test('the two vineyard plots are repeatable and stay within the old trellis budget', () => {
  const repeat = buildVineyard(roads);
  let triangles = 0;
  assert.equal(garden.children.length, 4);
  for (const batch of garden.children) {
    assert.ok(batch.isInstancedMesh);
    const other = repeat.getObjectByName(batch.name);
    assert.deepEqual(batch.instanceMatrix.array, other.instanceMatrix.array);
    assert.deepEqual(batch.instanceColor.array, other.instanceColor.array);
    assert.ok(batch.instanceMatrix.array.every(Number.isFinite));
    triangles += (batch.geometry.index ?? batch.geometry.attributes.position).count * batch.count / 3;
  }
  assert.ok(triangles <= 117424);
  const leaves = garden.getObjectByName('Kerameikos:vine-leaves');
  assert.deepEqual(garden.getObjectByName('Kerameikos:vine-roots').material.map.image.data,
    repeat.getObjectByName('Kerameikos:vine-roots').material.map.image.data);
  const finishes = createGLFinishes();
  const material = finishes.convert(leaves.material, leaves);
  assert.equal(material.map, leaves.material.map);
  assert.ok(material.alphaTest > 0 && leaves.castShadow);
  const alpha = material.map.image.data.filter((_, i) => i%4 === 3);
  assert.ok(alpha.includes(0) && alpha.includes(255));
  assert.ok(new Set(leaves.instanceColor.array).size > 1000);
  finishes.dispose();
});

test('the disturbed soil receives light, darkens at each stake and dissolves into the aisles',()=>{
  const roots=garden.getObjectByName('Kerameikos:vine-roots');
  const finishes=createGLFinishes(),material=finishes.convert(roots.material,roots);
  assert.ok(material.isMeshStandardMaterial&&material.transparent&&roots.receiveShadow);
  assert.equal(material.depthWrite,false);
  assert.ok(roots.renderOrder>roads.getObjectByName('kerameikos-vineyard-loam-main').renderOrder);
  assert.ok(new Set(roots.instanceColor.array).size>roots.count);
  const {width,height,data}=material.map.image;
  const centre=4*((height/2)*width+width/2);
  assert.ok(data[centre+3]>220&&data[centre]<74);
  let broken=0,stones=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=4*(y*width+x);
    if(x===0||y===0||x===width-1||y===height-1)assert.equal(data[i+3],0);
    if(data[i+3]>40&&data[i+3]<160)broken++;
    if(data[i+3]>95&&data[i]>140)stones++;
  }
  assert.ok(broken>width*height*.1&&stones>100);
  finishes.dispose();
});

test('stakes penetrate the rendered ground and root contacts follow the individual slopes', () => {
  const soil = terrainSurface(core.geometry.attributes.position, heightAt);
  const patches = ['outer-meadow-patch','vineyard-loam-main','vineyard-loam-west']
    .map(name => roads.getObjectByName('kerameikos-'+name));
  const roots = garden.getObjectByName('Kerameikos:vine-roots');
  const canes = garden.getObjectByName('Kerameikos:canes');
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0,-1,0));
  const m = new T.Matrix4(), stakes = [];
  for (let i = 0; i < canes.count; i++) {
    canes.getMatrixAt(i,m);
    const foot = new T.Vector3(0,-.5,0).applyMatrix4(m);
    if (m.elements[5] > 1.25) stakes.push(foot);
  }
  assert.equal(stakes.length, roots.count);
  const positions = [];
  for (let i = 0; i < roots.count; i++) {
    roots.getMatrixAt(i,m);
    const p = new T.Vector3().setFromMatrixPosition(m);
    positions.push(p);
    ray.ray.origin.set(p.x, p.y+1, p.z);
    const hit = ray.intersectObjects(patches)[0];
    const y = Math.max(soil(p.x,p.z), hit?.point.y ?? -Infinity);
    assert.ok(Math.abs(p.y-y-.009) < .0002);
    const foot = stakes[i];
    assert.ok(Math.hypot(foot.x-p.x, foot.z-p.z) < .002);
    assert.ok(y-foot.y > .18 && y-foot.y < .22);
    assert.ok(Math.hypot(p.x+650,p.z+842) > 11.7);
    assert.ok(Math.hypot(p.x+666,p.z+848) > 8.3);
  }
  assert.ok(positions.filter(p => p.x < -750).length > 30);
  assert.ok(positions.filter(p => p.x > -750).length > 200);
  const spacings = positions.flatMap((p,i) => positions.slice(i+1).map(q => p.distanceTo(q)));
  assert.ok(Math.min(...spacings) > 1.8);
});

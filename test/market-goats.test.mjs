import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {buildAthensRoadsAndWaterworks, tripodsGround} from '../src/city/athens_roads.js';
import {createMarketGoats} from '../src/living/market-goats.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const url=new URL('../external_assets/market/kid.glb',import.meta.url);
const options={skip:!existsSync(url)&&'Local goat scan is unavailable'};
let geometry;
if(!options.skip){
  const bytes=readFileSync(url);
  const scan=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  geometry=scan.scene.getObjectByProperty('isMesh',true).geometry;
}

test('both street goats rest on the actual Tripods surface through their full turn',options,async()=>{
  const p=geometry.attributes.position;
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{ globalThis.fetch=fetch; }
  const roads=buildAthensRoadsAndWaterworks(null,{tripodsSurfaceOnly:true});
  const ground=tripodsGround(roads,buildAtticaCoreGeometry().attributes.position);
  const goats=createMarketGoats(geometry,()=>0,ground).filter(k=>k.position.x>0);
  assert.equal(goats.length,2);
  const v=new T.Vector3();
  for(const goat of goats){
    goat.updateMatrixWorld();
    for(const t of [0,2.5,9.5]){
      goat.userData.poseAt(t);
      let count=0;
      for(let i=0;i<p.count;i++)if(p.getY(i)<.003){
        goat.getVertexPosition(i,v).applyMatrix4(goat.matrixWorld);
        const gap=v.y-ground(v.x,v.z);
        assert.ok(gap>=-.009&&gap<=.001,'resting contact '+gap);
        count++;
      }
      assert.ok(count>100);
    }
  }
});

test('the animated goats share one geometry but turn independently without stretching either horn',options,()=>{
  const p=geometry.attributes.position;
  const [a,b]=createMarketGoats(geometry,()=>0);
  assert.equal(a.geometry,b.geometry);
  assert.equal(createGLFinishes().convert(a.material,a).vertexColors,true);
  const vertices=[];
  for(let i=0;i<p.count;i++)if(p.getY(i)>.69)vertices.push(i);
  assert.ok(vertices.length>50);
  const v=new T.Vector3(),u=new T.Vector3(),anchor=new T.Vector3().fromBufferAttribute(p,vertices[0]);
  let travel=0;
  for(const t of [0,1.5,2.8,5,8,17]){
    a.userData.poseAt(t);
    b.userData.poseAt(t);
    assert.notDeepEqual(a.morphTargetInfluences,b.morphTargetInfluences);
    a.getVertexPosition(vertices[0],u);
    travel=Math.max(travel,anchor.distanceTo(u));
    for(const i of vertices){
      const expected=v.fromBufferAttribute(p,i).distanceTo(anchor);
      const actual=a.getVertexPosition(i,v).distanceTo(u);
      assert.ok(Math.abs(actual-expected)<1e-6);
    }
  }
  assert.ok(travel>.005);
});

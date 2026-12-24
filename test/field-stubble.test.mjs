import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Matrix4,PerspectiveCamera,ShaderLib,Texture,Vector3} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {createGroundDressing,terrainSurface} from '../src/world/ground-dressing.js';
import {planStubble,buildGroundTile,TILE} from '../src/world/ground-dressing-plan.js';
import {fieldStubble} from '../src/world/field-stubble.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {isInsideKerameikosFarmOrKilns} from '../src/world/field-reserves.js';
import {plantingClearance} from '../src/world/house-clearance.js';
import {selectForGL} from '../src/world/tree-batches.js';
import {queryNearestRoad,ANCIENT_STREAMS,isInsideThemistocleanWall,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {agraiAbutment} from '../src/city/agrai.js';
import {touchesBurialPlot} from '../src/city/kerameikos-plots.js';
import {insideWorkshop} from '../src/city/kiln-plots.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {landscape} from '../src/core/gl-engine.js';
import {createDaylight} from '../src/core/gl-daylight.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const surface=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
const vacant=plantingClearance();
const tile=(ix,iz)=>({ix,iz,x:TILE*(ix+.5),z:TILE*(iz+.5),seed:406,key:ix+','+iz});

test('beach grass starts above the wet shingle along the shallow shore',()=>{
  const grass=fieldStubble(surface,vacant),pose=new Matrix4();
  let wet=0,dry=0;
  // The Phaleric strand between the two seasonal river mouths.
  for(let ix=-169;ix<=-165;ix++)for(let iz=197;iz<=201;iz++){
    const site=tile(ix,iz),roots=planStubble(site);
    for(let j=0;j<roots.length;j+=8){
      const y=atticaGround(roots[j],roots[j+1],surface);
      if(y>0&&y<.06)wet++;
    }
    const mesh=grass.plant(roots,site);
    if(!mesh)continue;
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,pose);
      assert.ok(pose.elements[13]>.24);
      dry++;
    }
    mesh.dispose();
  }
  assert.ok(wet>0&&dry>0,`wet ${wet}, dry ${dry}`);
  grass.dispose();
});

test('seeded verge roots have exactly one tile and are buried in the rendered hill outside protected ground',()=>{
  const grass=fieldStubble(surface,vacant),point=new Vector3(),pose=new Matrix4();
  assert.equal(planStubble(tile(11,1)).length,0);
  const roots=new Set();
  for(const [i,j] of [[40,-8],[-50,-30],[7,33],[30,21],[39,21],[-36,-42]]){
    let count=0;
    for(const ii of [i,i+1])for(const jj of [j,j+1]){
      const site=tile(ii,jj),plan=planStubble(site);
      assert.deepEqual(plan,planStubble(site));
      const mesh=grass.plant(plan,site);
      if(!mesh)continue;
      const p=mesh.geometry.attributes.position;
      for(let n=0;n<mesh.count;n++){
        mesh.getMatrixAt(n,pose);
        const x=site.x+pose.elements[12],z=site.z+pose.elements[14];
        assert.ok(x>=ii*TILE&&x<(ii+1)*TILE&&z>=jj*TILE&&z<(jj+1)*TILE);
        assert.ok(!roots.has(x+','+z));
        roots.add(x+','+z);
        assert.ok(vacant(x,z,.43)&&!isInsideThemistocleanWall(x,z));
        assert.ok(queryNearestRoad(x,z).clearance>1.3);
        assert.ok(!agraiAbutment(x,z,1)&&!touchesBurialPlot(x,z,.71));
        assert.ok(!(x>752&&x<795&&z>424&&z<448));
        assert.ok(!isInsideKerameikosFarmOrKilns(x,z,2.5)&&!insideWorkshop(x,z,.5));
        for(const river of Object.values(ANCIENT_STREAMS))
          assert.ok(distToPolylineWithTangent(x,z,river.pts).dist>river.width/2+2);
        assert.ok(Math.abs(pose.elements[13]-surface(x,z))<.0001);
        for(let k=0;k<p.count;k++)if(p.getY(k)<0){
          point.fromBufferAttribute(p,k).applyMatrix4(pose);
          assert.ok(point.y<surface(point.x+site.x,point.z+site.z));
        }
        count++;
      }
      mesh.dispose();
    }
    assert.ok(count>100,[i,j,count].join(' '));
  }
  grass.dispose();
});

test('compact each field to the visible stems, keeping identical colour and position through a rebase',()=>{
  const grass=fieldStubble(surface,vacant),eye=new PerspectiveCamera(41,16/9,.05,3500);
  const meshes=[];
  for(let i=38;i<=42;i++)for(let j=-10;j<=-6;j++){
    const site=tile(i,j);
    const mesh=grass.plant(planStubble(site),site);
    if(mesh)meshes.push(mesh);
  }
  function view(shift){
    eye.position.set(819-shift,surface(819,-156.2)+2.25,-156.2);
    eye.lookAt(700-shift,surface(700,-145)+6.8,-145);
    eye.updateMatrixWorld();
    let triangles=0,draws=0;
    const rows=[];
    for(const mesh of meshes){
      mesh.position.x-=shift;
      mesh.updateMatrixWorld();
      selectForGL(mesh,eye,null);
      mesh.position.x+=shift;
      if(!mesh.count)continue;
      assert.ok(mesh.userData.filteredTrees&&!mesh.castShadow);
      triangles+=mesh.count*mesh.geometry.index.count/3;
      draws++;
      rows.push([mesh.name,mesh.instanceMatrix.array.slice(0,mesh.count*16),mesh.instanceColor.array.slice(0,mesh.count*3)]);
    }
    assert.ok(triangles>1000&&triangles<30000&&draws<=6,[triangles,draws].join(' '));
    return rows;
  }
  assert.deepEqual(view(0),view(512));
  for(const mesh of meshes)mesh.dispose();
  grass.dispose();
});

test('stubble shares one shape, releases instance buffers on travel, and retains a separate wind shader',t=>{
  const previous=globalThis.Worker,queue=[];
  globalThis.Worker=class {
    postMessage(job){queue.push(()=>this.onmessage({data:buildGroundTile(job)}))}
    terminate(){}
  };
  t.after(()=>{if(previous)globalThis.Worker=previous;else delete globalThis.Worker});
  const root=new Group(),stream=createGroundDressing({root,heightAt:()=>70,vacant});
  stream.update(819,-156);
  while(queue.length)queue.shift()();
  const fields=root.children[0].children.filter(m=>m.isInstancedMesh);
  assert.ok(fields.length>2);
  const {geometry,material}=fields[0];
  let rings=0,shapes=0;
  for(const field of fields){
    assert.equal(field.geometry,geometry);
    assert.equal(field.material,material);
    field.addEventListener('dispose',()=>rings++);
  }
  geometry.addEventListener('dispose',()=>shapes++);
  const finishes=createGLFinishes();
  const shader={...ShaderLib.standard,uniforms:{}};
  const meadow=finishes.convert(material,fields[0]);
  createDaylight({value:new Vector3()}).attach(meadow);
  meadow.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/afRoot.xz-afOrigin.xz/);
  assert.match(shader.vertexShader,/smoothstep\(12\.,20\.,distance\(afRoot,cameraPosition\)\)/);
  assert.match(shader.fragmentShader,/normal\*=faceDirection/);
  const src=shader.fragmentShader;
  const sun=src.indexOf('getDirectionalLightInfo(');
  const cloud=src.indexOf('directLight.color*=mix(acTransmission(');
  const shadow=src.indexOf('getShadow( directionalShadowMap');
  const thin=src.indexOf('float afToward=');
  assert.ok(sun>0&&sun<cloud&&cloud<shadow&&shadow<thin&&thin<src.indexOf('RE_Direct(',sun));
  finishes.dispose();
  stream.update(222,48);
  assert.equal(rings,fields.length);
  assert.equal(shapes,0);
  stream.dispose();
  assert.equal(shapes,1);
});

test('the landscape layers six scans from one colour and one relief array in a rebased tangent frame',()=>{
  const ground=new Texture(),relief=new Texture();
  const land=landscape({stone:new Texture(),earth:new Texture(),ground,relief},{value:new Vector3()},
    {map:new Texture(),armMap:new Texture()},new Texture());
  const shader={...ShaderLib.standard,uniforms:{}};
  land.onBeforeCompile(shader);
  assert.equal(shader.uniforms.arGround.value,ground);
  assert.equal(shader.uniforms.arRelief.value,relief);
  assert.match(shader.fragmentShader,/uniform mediump sampler2DArray arGround,arRelief/);
  // Worn earth is looked up a little aside, by the height of its stones.
  for(const name of ['vec2 gdAt=p;','gdTop=gdSoil(gdAt,','gdBreak(p,'])assert.ok(shader.fragmentShader.includes(name),name);
  for(let layer=0;layer<6;layer++)assert.ok(shader.fragmentShader.includes('gdTake('+layer+'.,'),'scan '+layer);
  assert.match(shader.fragmentShader,/detail-normal\*dot\(normal,detail\)/);
});

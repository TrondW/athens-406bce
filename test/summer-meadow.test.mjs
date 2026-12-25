import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brookside} from '../src/world/eridanos-bed.js';
import {readFileSync} from 'node:fs';
import {BufferAttribute,Matrix4,PerspectiveCamera,Vector3} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaBasinGeometry,buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {ANCIENT_STREAMS,queryNearestRoad,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {touchesBurialPlot} from '../src/city/kerameikos-plots.js';
import {agraiAbutment} from '../src/city/agrai.js';
import {campRow} from '../src/city/long-wall-camp.js';
import {summerMeadows} from '../src/world/summer-meadow.js';
import {selectForGL} from '../src/world/tree-batches.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
const patch=buildAtticaBasinGeometry().attributes.position.array.subarray(385**2*3,385**2*3+129**2*3);
const basin=terrainSurface(new BufferAttribute(patch,3),heightAt);

test('all meadow roots sit in the rendered hillside and clear the roads, bridges and burial plots',()=>{
  const group=summerMeadows(soil);
  const point=new Vector3(),matrix=new Matrix4();
  const {ilissos,eridanos}=ANCIENT_STREAMS;
  let tris=0;
  assert.equal(group.children.length,8);
  for(const field of group.children){
    const {geometry,material}=field;
    assert.equal(group.children[0].geometry,geometry);
    assert.equal(group.children[0].material,material);
    assert.ok(field.userData.filteredTrees&&material.userData.groundFlora&&!field.castShadow);
    // Vineyard and pasture leave the Itonian verge a strip.
    assert.ok(field.count>(field.name==='meadow-itonian'?80:500)&&field.count<4000);
    tris+=geometry.index.count/3*field.count;
    const p=geometry.attributes.position;
    for(let i=0;i<field.count;i++){
      field.getMatrixAt(i,matrix);
      const [x,y,z]=matrix.elements.slice(12,15);
      const surface=x<-1171.875?basin:(a,b)=>brookside(a,b,soil(a,b));
      assert.ok(Math.abs(y-surface(x,z))<.0001,[field.name,x,z,y-surface(x,z)].join(' '));
      if(field.name==='meadow-long-walls'){
        for(const tent of campRow)assert.ok(Math.hypot(x-tent.x,z-tent.z)>5.39*tent.scale);
      }
      const nearest=queryNearestRoad(x,z);
      assert.ok(nearest.clearance>1.3,[field.name,x,z,nearest.road.id,nearest.clearance].join(' '));
      for(const river of [ilissos,eridanos])
        assert.ok(distToPolylineWithTangent(x,z,river.pts).dist>river.width/2+1.5);
      assert.ok(!agraiAbutment(x,z,.7));
      if(x<-600&&z<-600)assert.ok(!touchesBurialPlot(x,z,.65));
      for(let j=0;j<p.count;j++)if(p.getY(j)<0){
        point.fromBufferAttribute(p,j).applyMatrix4(matrix);
        assert.ok(point.y<surface(point.x,point.z));
      }
    }
  }
  assert.ok(tris<1e6);
});

test('a low verge clears both the Ilissos podium and the stair approach',()=>{
  const grass=summerMeadows(soil).getObjectByName('meadow-agrai');
  const {enu:[x,z],W,L,bearingDeg}=MONUMENTS_406BCE.artemis_agrotera;
  const yaw=bearingToRotY(bearingDeg),c=Math.cos(yaw),s=Math.sin(yaw);
  const matrix=new Matrix4(),point=new Vector3(),p=grass.geometry.attributes.position;
  const seen=[0,0];
  for(let i=0;i<grass.count;i++){
    grass.getMatrixAt(i,matrix);
    const dx=matrix.elements[12]-x,dz=matrix.elements[14]-z;
    if(dx*dx+dz*dz>14**2)continue;
    seen[dx*c-dz*s<0?0:1]++;
    for(let j=0;j<p.count;j++){
      point.fromBufferAttribute(p,j).applyMatrix4(matrix);
      const u=Math.abs((point.x-x)*c-(point.z-z)*s),v=(point.x-x)*s+(point.z-z)*c;
      assert.ok(u>W/2+2.5||Math.abs(v)>L/2+2.5);
      if(v>0)assert.ok(u>3);
    }
  }
  assert.ok(seen.every(count=>count>35));
});

test('meadows are repeatable and do not submit blades beyond the camera range',()=>{
  const first=summerMeadows(soil),second=summerMeadows(soil);
  const camera=new PerspectiveCamera(55,16/9,.05,3500);
  camera.updateMatrixWorld();
  for(const [i,field] of first.children.entries()){
    assert.deepEqual(field.instanceMatrix.array,second.children[i].instanceMatrix.array);
    assert.deepEqual(field.instanceColor.array,second.children[i].instanceColor.array);
    selectForGL(field,camera,null);
    assert.equal(field.count,0);
  }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Vector3,Raycaster} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {gymnasiumPlanting,suburbanVerge} from '../src/world/gymnasium-groves.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,distToPolylineWithTangent,queryRoadReserve} from '../src/city/athens_master_plan.js';
import {touchesBurialPlot} from '../src/city/kerameikos-plots.js';
import {prepareWorld,sightline} from '../tools/city-geometry.mjs';
import {selectLocation} from '../tools/city-scenes.mjs';

const {world}=await prepareWorld();
const surface=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
const planting=gymnasiumPlanting(surface);
const verges=suburbanVerge(heightAt);
const road=id=>ANCIENT_ROADS.find(r=>r.id===id);

test('the two planted approaches are reproducible and avoid the road and grave precincts',()=>{
  const {trees,shrubs}=planting;
  assert.deepEqual(gymnasiumPlanting(surface),planting);
  for(const route of ['lyceum_road','demosion_sema']){
    const near=trees.filter(t=>t.route===route);
    assert.ok(near.length>=10);
    assert.ok(near.some(t=>t.shade));
    for(const tree of near){
      const {x,y,z}=tree;
      assert.ok(queryRoadReserve(x,z).clearance>5);
      assert.equal(touchesBurialPlot(x,z,3.5),false);
      assert.equal(world.resolveCapsule(x,z,y+.32,.52).hitTag,null);
      assert.ok(y<surface(x,z)&&y>surface(x,z)-.4);
      for(const other of near)if(other!==tree)assert.ok(Math.hypot(x-other.x,z-other.z)>=5.6);
    }
  }
  for(const {x,y,z} of shrubs){
    assert.ok(y<surface(x,z)&&y>surface(x,z)-.1);
    assert.ok(queryRoadReserve(x,z).clearance>2);
  }
});

test('every oat cluster crosses the visible terrain without touching the kerbs',()=>{
  const transform=new Matrix4(),point=new Vector3();
  for(const id of ['lyceum_road','demosion_sema']){
    const path=road(id),mesh=verges.getObjectByName(id+'-verge-oats');
    const vertex=mesh.geometry.attributes.position;
    assert.ok(mesh.count>100);
    assert.equal(mesh.userData.filteredTrees,true);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,transform);
      let lowest=Infinity,highest=-Infinity;
      for(let j=0;j<vertex.count;j++){
        point.fromBufferAttribute(vertex,j).applyMatrix4(transform);
        const {x,y,z}=point,relative=y-surface(x,z);
        lowest=Math.min(lowest,relative);
        highest=Math.max(highest,relative);
        assert.ok(distToPolylineWithTangent(x,z,path.pts).dist>path.width/2+.64);
      }
      assert.ok(lowest<0&&highest>.04);
    }
  }
});

test('the Dromos view faces out of Athens and the Lyceum view includes the gate within the study',()=>{
  for(const [location,id,path,gate] of [['academy','v052','demosion_sema',0],['lyceum','v090','lyceum_road',2]]){
    const view=selectLocation(location).views.find(v=>v.id===id);
    const r=road(path),[x,z]=view.posXZ,[u,v]=view.targetXZ,[a,b]=r.pts[gate];
    assert.ok(distToPolylineWithTangent(x,z,r.pts).dist<r.width/2);
    assert.ok(sightline(view).clearance>1);
    assert.ok(Math.hypot(x-a,z-b)<150);
    if(location==='academy')assert.ok(Math.hypot(u-a,v-b)>Math.hypot(x-a,z-b));
    else assert.deepEqual([u,v],[a,b]);
    for(let i=0;i<=100;i++){
      const p=x+(u-x)*i/100,q=z+(v-z)*i/100;
      assert.equal(world.resolveCapsule(p,q,heightAt(p,q)).hitTag,null);
    }
  }
});

test('the meadow and the intersecting paths stay below the Academy road',()=>{
  const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks());
  roads.updateMatrixWorld();
  const track=roads.getObjectByName('road-demosion_sema');
  const surround=roads.getObjectByName('agora-perimeter-paving');
  const [[x,z],[u,v]]=road('demosion_sema').pts;
  const len=Math.hypot(u-x,v-z),a=(u-x)/len,b=(v-z)/len;
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(let d=15;d<=185;d+=3){
    for(const offset of [-7.5,-5,0,5,7.5]){
      const X=x+a*d-b*offset,Z=z+b*d+a*offset;
      ray.ray.origin.set(X,heightAt(X,Z)+3,Z);
      const lane=ray.intersectObject(track)[0],patch=ray.intersectObject(surround)[0];
      assert.ok(lane.point.y>patch.point.y,'intersecting terrain at '+X+','+Z);
    }
  }
});

test('the Eridanos views start on the bank with a clear central sightline',()=>{
  for(const view of selectLocation('academy').views.filter(v=>v.id==='v053'||v.id==='v054')){
    const [x,z]=view.posXZ,[u,v]=view.targetXZ;
    const stream=ANCIENT_STREAMS.eridanos;
    const distance=distToPolylineWithTangent(x,z,stream.pts).dist;
    assert.ok(distance>stream.width/2+1&&distance<6);
    assert.ok(sightline(view).clearance>1);
    for(let t=0;t<1;t+=.01){
      const p=x+(u-x)*t,q=z+(v-z)*t;
      assert.equal(world.resolveCapsule(p,q,heightAt(x,z)+.3,.10,.2).hitTag,null);
    }
  }
});

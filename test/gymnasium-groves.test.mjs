import {atticaGround} from '../src/world/attica-ground.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Vector3,Raycaster} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {gymnasiumPlanting,suburbanVerge} from '../src/world/gymnasium-groves.js';
import {clearChannelRoots} from '../src/world/athens_flora.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,distToPolylineWithTangent,queryRoadReserve,queryNearestRoad} from '../src/city/athens_master_plan.js';
import {touchesBurialPlot} from '../src/city/kerameikos-plots.js';
import {prepareWorld,sightline} from '../tools/city-geometry.mjs';
import {selectLocation} from '../tools/city-scenes.mjs';

const {world}=await prepareWorld();
const surface=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
const planting=gymnasiumPlanting(surface);
const verges=suburbanVerge(heightAt);
const road=id=>ANCIENT_ROADS.find(r=>r.id===id);

test('the Eridanos clears submerged planes and keeps the old planting on dry land',()=>{
  const left={x:-772,z:-738},right={x:-748,z:-714},old={x:-752,z:-728};
  // Newly aligned channel by the Sacred Gate, between two control points.
  const inChannel={x:-750,z:-767};
  assert.ok(distToPolylineWithTangent(inChannel.x,inChannel.z,ANCIENT_STREAMS.eridanos.pts).dist<1);
  const trees=[left,inChannel,old,right];
  for(const stream of [ANCIENT_STREAMS.eridanos,ANCIENT_STREAMS.ilissos]){
    for(const [x,z] of stream.pts)trees.push({x,z});
  }
  clearChannelRoots(trees);
  assert.deepEqual(trees,[left,old,right]);
});

test('the two planted approaches are reproducible and avoid the road and grave precincts',()=>{
  const {trees,shrubs}=planting;
  assert.deepEqual(gymnasiumPlanting(surface),planting);
  for(const route of ['lyceum_road','demosion_sema']){
    const near=trees.filter(t=>t.route===route);
    assert.ok(near.length>=10);
    assert.equal(new Set(near.filter(t=>t.shade).map(t=>t.kind)).size,2);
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
    assert.ok(queryNearestRoad(x,z).clearance>2);
  }
});

test('every oat cluster crosses the visible terrain without touching the kerbs',()=>{
  const transform=new Matrix4(),point=new Vector3();
  for(const id of ['lyceum_road','demosion_sema']){
    const path=road(id),mesh=verges.getObjectByName(id+'-verge-oats');
    const vertex=mesh.geometry.attributes.position;
    assert.ok(mesh.count>100);
    assert.equal(mesh.userData.filteredTrees,true);
    const finish=createGLFinishes().convert(mesh.material,mesh);
    assert.equal(finish.userData.glFinish,'leaf');
    assert.ok(finish.vertexColors);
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
  for(const [location,id,path,gate] of [['academy','v052','demosion_sema',0],['lyceum','v090','lyceum_road',9]]){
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

test('the meadow stays beneath the Academy road and the Sacred Way',()=>{
  const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks());
  roads.updateMatrixWorld();
  const track=roads.getObjectByName('road-demosion_sema');
  const surround=roads.getObjectByName('agora-perimeter-paving');
  const edging=surround.children.find(m=>m.material?.name==='athens-road-kerb-pbr');
  const p=edging.geometry.attributes.position;
  let border=0;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    if(x>0)continue;
    const line=[[-755,-710],[-718,-746],[-692,-774]];
    const distance=distToPolylineWithTangent(x,z,line).dist;
    assert.ok(Math.abs(distance-4.1)<.35);
    assert.ok(distToPolylineWithTangent(x,z,road('sacred_way').pts).dist>5);
    assert.ok(distToPolylineWithTangent(x,z,ANCIENT_STREAMS.eridanos.pts).dist>3.5);
    assert.ok(!touchesBurialPlot(x,z,.3));
    border++;
  }
  assert.ok(border>50);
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
  // The road to Eleusis crosses the south-west corner of the meadow.
  // A negative slope factor can pull grass across the carriageway at
  // eye level even when the paving is physically above the patch.
  const sacred=roads.getObjectByName('road-sacred_way');
  const grass=roads.getObjectByName('kerameikos-outer-meadow-patch');
  assert.equal(grass.material.polygonOffsetFactor,0);
  const [,,[x0,z0],[x1,z1]]=road('sacred_way').pts;
  const length=Math.hypot(x1-x0,z1-z0),dx=(x1-x0)/length,dz=(z1-z0)/length;
  for(let d=62;d<=100;d+=2)for(const offset of [-3.5,0,3.5]){
    const X=x0+dx*d-dz*offset,Z=z0+dz*d+dx*offset;
    ray.ray.origin.set(X,heightAt(X,Z)+3,Z);
    const lane=ray.intersectObject(sacred)[0],patch=ray.intersectObject(grass)[0];
    assert.ok(lane.point.y>patch.point.y+.018,'exposed meadow at '+X+','+Z);
  }
  // The meadow lies on both banks of the Eridanos and never across it.
  let banks=0;
  const {pts:bed,width}=ANCIENT_STREAMS.eridanos;
  for(let i=1;i<bed.length;i++){
    const [a,b]=bed[i-1],[c,e]=bed[i],l=Math.hypot(c-a,e-b);
    for(let s=0;s<l;s+=3)for(const o of [-22,-14,-10,-7,-.5*width-2,-.5*width,0,.5*width,.5*width+2,7,10,14,22]){
      const X=a+(c-a)*s/l-(e-b)*o/l,Z=b+(e-b)*s/l+(c-a)*o/l;
      ray.ray.origin.set(X,heightAt(X,Z)+3,Z);
      const hit=ray.intersectObject(grass)[0];
      if(Math.abs(o)>10)banks+=!!hit;
      if(Math.abs(o)<=.5*width)assert.ok(!hit,'meadow over the stream at '+X+','+Z);
      // Beside it no blade hangs above the dug bank.
      if(hit)assert.ok(hit.point.y<atticaGround(X,Z)+.12,'meadow in the air at '+X+','+Z);
    }
  }
  assert.ok(banks>10,'no meadow beside the stream: '+banks);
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

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Matrix4,Mesh,Raycaster,Vector3} from 'three';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {SHOTS,cameras} from '../tools/city-views.mjs';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {upperDedications,votiveColumns} from '../src/city/choregic-sites.js';
import {residentialPaths,directPoints} from '../src/city/residential-paths.js';
import {crossesFootprint} from '../pipeline/narrow-passages.mjs';
import {buildAthensRoadsAndWaterworks,tripodSites} from '../src/city/athens_roads.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {ANCIENT_ROADS,roadWidthAt,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {buildStreetOfTheTripodsChoregicMonuments,buildTallVotiveColumns} from '../src/world/athens_sculptures.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {statueSites} from '../src/sculpt/gallery.js';
import {footing} from './support/statue-feet.mjs';
import {AthensCollisionWorld} from '../src/core/collision_world.js';

const {world}=await prepareWorld();
const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
function placements(group){
  const bySite=new Map();
  for(const m of group.children){
    assert.ok(m.castShadow&&m.receiveShadow);
    const box=new Box3().setFromBufferAttribute(m.geometry.attributes.position);
    for(let i=0;i<m.count;i++){
      const pose=new Matrix4();
      m.getMatrixAt(i,pose);
      const {x,z}=new Vector3().setFromMatrixPosition(pose);
      const key=[x,z].join();
      if(!bySite.has(key))bySite.set(key,[]);
      bySite.get(key).push({box:box.clone().applyMatrix4(pose),m,pose,x,z});
    }
  }
  bySite.group=group;
  return bySite;
}

function verifyFoot({pose,box},half){
  const p=new Vector3();
  for(const u of [-half,0,half])for(const v of [-half,0,half]){
    p.set(u,0,v).applyMatrix4(pose);
    const terrain=soil(p.x,p.z);
    assert.ok(box.min.y<terrain-.3,'exposed underside at '+[p.x,p.z]);
    assert.ok(p.y>terrain-.06&&p.y<terrain+1.2,'buried step or tall base at '+[p.x,p.z]);
  }
}

test('all 14 votive crowns rest on a capital above a buried, rotated footing',()=>{
  const columns=placements(offlineMonument(buildTallVotiveColumns));
  assert.equal(columns.size,14);
  assert.equal(columns.size,votiveColumns.length);
  for(const site of votiveColumns){
    const pieces=columns.get([Math.fround(site.x),Math.fround(site.z)].join());
    const [shaft,crown]=pieces;
    verifyFoot(shaft,1.10);
    if(site.crown==='tripod'){
      assert.equal(pieces.length,2);assert.ok(crown.m.name.endsWith('tripods'));
      assert.ok(Math.abs(shaft.box.max.y-crown.box.min.y)<.00005);continue;
    }
    assert.equal(pieces.length,1);
    const cast=statueSites().find(s=>s.x===site.x&&s.z===site.z),{gap,held}=footing(cast,columns.group);
    assert.ok(Math.abs(cast.y-shaft.box.max.y)<.00005&&gap<.001&&held===1,cast.figure);
  }
});

test('the upper prizes sit on continuous stone, with recessed letters and an open space between columns',()=>{
  const group=offlineMonument(buildStreetOfTheTripodsChoregicMonuments);
  const sites=placements(group),plaques=group.getObjectByName('tripodes:choregic-plaques');
  const ink=plaques.geometry.attributes.color,points=plaques.geometry.attributes.position;
  let dark=0;
  for(let i=0;i<ink.count;i++)if(ink.getX(i)<.15){
    assert.ok(points.getZ(i)<.039);
    dark++;
  }
  assert.ok(dark>180);
  assert.equal(group.children.length,6);
  for(const [i,site] of upperDedications.entries()){
    const canopy=site.kind==='shrine';
    const [base,stone,bronze]=sites.get([Math.fround(site.x),Math.fround(site.z)].join());
    verifyFoot(base,canopy?2.1:1.4);
    assert.ok(base.box.max.y-stone.box.min.y>.005&&base.box.max.y-stone.box.min.y<.015);
    assert.ok(Math.abs(stone.box.max.y-bronze.box.min.y)<.00005);
    const relative=stone.pose.clone().invert(),plaque=new Matrix4();
    plaques.getMatrixAt(i,plaque);
    const face=new Vector3().setFromMatrixPosition(relative.multiply(plaque));
    const mesh=new Mesh(stone.m.geometry);
    const cut=new Raycaster(new Vector3(.037,face.y,2),new Vector3(0,0,-1));
    const wall=cut.intersectObject(mesh,false)[0];
    assert.ok(wall.point.z>face.z-.04&&wall.point.z<face.z-.025);
    if(canopy){
      cut.ray.origin.y=1.68;
      assert.equal(cut.intersectObject(mesh,false).length,0);
      cut.ray.origin.x=1.1;
      assert.ok(cut.intersectObject(mesh,false)[0].point.z>1.25);
    }
  }
});

test('the player and walkers avoid 66 fitted plinths outside houses, stalls and roads',()=>{
  const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks());
  const {group}=buildAthensCrowds(null,{roads},{people:false});
  const {herms,marketStalls,stoneObstacles}=group.userData.streetObstacleColliders;
  // Exercise the same complete paths the player uses. A kerb setback by
  // itself cannot keep these fittings off the last metres to a side lane.
  const markers=stoneObstacles.filter(o=>o.tag==='prop:road-horos');
  assert.ok(markers.length>0);
  const fixtures=markers.concat(herms.map(([cx,cz,pad,kind,rotY,half])=>{
    if(['pedestal','column','shrine','tripod'].includes(kind))
      return {cx,cz,rotY,halfW:half,halfD:half,tag:kind};
    return {cx,cz,r:Math.min(1.15,Math.max(.45,pad*.42)),tag:'herm'};
  }));
  const check=([x,z],[u,v],label)=>{
    const dx=u-x,dz=v-z,dd=dx*dx+dz*dz;
    for(const o of fixtures){
      if(o.cx<Math.min(x,u)-4||o.cx>Math.max(x,u)+4||
         o.cz<Math.min(z,v)-4||o.cz>Math.max(z,v)+4)continue;
      const t=dd?Math.min(1,Math.max(0,((o.cx-x)*dx+(o.cz-z)*dz)/dd)):0;
      const blocked=o.r?Math.hypot(x+t*dx-o.cx,z+t*dz-o.cz)<o.r+.42:
        crossesFootprint(x,z,u,v,o,.42);
      assert.ok(!blocked, label+' at '+[x,z]+' to '+[u,v]+' meets '+o.tag+' at '+[o.cx,o.cz]);
    }
  };
  for(const [i,{pts}] of residentialPaths.entries())for(let j=1;j<pts.length;j++)
    check(pts[j-1],pts[j],'residential trace '+i);
  for(const [i,p] of directPoints.entries())check(p,p,'direct entrance '+i);
  const fitted=h=>['pedestal','column','shrine','tripod'].includes(h[3]);
  const stones=herms.filter(fitted);
  const plots=[...tripodSites(),...upperDedications,...votiveColumns];
  assert.equal(stones.length,66);
  assert.equal(stones.length,plots.length);
  const solid=new AthensCollisionWorld();
  solid.populateStreetObstacles({herms:stones});
  world.populateStreetObstacles({marketStalls,herms:herms.filter(h=>!fitted(h))});
  const peripatos=['road-peripatos-sacred-walkway','peripatos-analemmata-walls','peripatos-stone-stair-flights']
    .map(name=>roads.getObjectByName(name));
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const [i,[x,z,pad,kind,yaw,half]] of stones.entries()){
    const site=plots[i];
    assert.equal(x,site.x);
    assert.equal(z,site.z);
    assert.equal(yaw,site.yaw??site.rotY);
    assert.ok(pad>Math.SQRT2*half+.36);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
      const a=x+half*(j*c+k*s)/2,b=z+half*(k*c-j*s)/2;
      assert.equal(solid.resolveCapsule(a,b,heightAt(a,b),.10).hitTag,'monument:'+kind);
      const blocker=world.resolveCapsule(a,b,heightAt(a,b),.34).hitTag;
      if(!site.prize||blocker!=='rehearsal:pottery')assert.equal(blocker,null,'overlap at '+[x,z]);
      for(const r of ANCIENT_ROADS)
        assert.ok(distToPolylineWithTangent(a,b,r.pts).dist>roadWidthAt(r,a,b)/2+.16,r.id+' at '+[a,b]);
      if(x>140&&x<210&&z>54&&z<100){
        ray.ray.origin.set(a,heightAt(a,b)+3,b);
        assert.equal(ray.intersectObjects(peripatos,false).length,0,'upper walkway at '+[a,b]);
      }
    }
  }
  for(const [x,z] of [...SHOTS.map(s=>s.posXZ),...Object.values(cameras)])
    assert.ok(!solid.resolveCapsule(x,z,heightAt(x,z)).hitTag?.startsWith('monument:'),'camera '+[x,z]);
});

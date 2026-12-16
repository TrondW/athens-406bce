import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Mesh,Vector3,Raycaster,Matrix4} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildKerameikosTombs} from '../src/city/athens_neighborhoods.js';
import {generatedKerameikosPlots,touchesGeneratedPlot} from '../src/city/kerameikos-plots.js';
import {burialPlots,roadsidePlots,roadsideMarkers,plotGeometry,roadsideAltars,touchesBurialPlot,kerameikosFurnishings} from '../src/city/kerameikos-plots.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,THEMISTOCLEAN_WALL_RING,distToPolylineWithTangent,roadWidthAt} from '../src/city/athens_master_plan.js';

let geometries;
before(async()=>{
  const {fetch}=globalThis;
  try {
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch;}
  geometries=plotGeometry(heightAt);
});

test('the generated tombs leave the riverbanks, wall passage and Sacred Way clear',()=>{
  const group=offlineMonument(buildKerameikosTombs);
  const seen=new Set(),m=new Matrix4(),v=new Vector3();
  const plots=generatedKerameikosPlots();
  const road=ANCIENT_ROADS.find(r=>r.id==='sacred_way');
  const river=ANCIENT_STREAMS.eridanos;
  group.traverse(mesh=>{
    if(!mesh.name.startsWith('neighborhoods:kerameikos-perib:'))return;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      const [x,,z]=v.setFromMatrixPosition(m).toArray();
      const plot=plots.find(p=>Math.hypot(p.x-x,p.z-z)<.001);
      assert.ok(plot);
      seen.add(plot);
      assert.ok(touchesGeneratedPlot(x,z));
      if(distToPolylineWithTangent(x,z,river.pts).dist>10)continue;
      // Sample each edge of the widest buried course in world space.
      for(const sign of [-1,1])for(let k=-24;k<=24;k++)for(const [u,w] of [[sign,k/24],[k/24,sign]]){
        v.set(u*3.2,0,w*2.2).applyMatrix4(m);
        assert.ok(touchesGeneratedPlot(v.x,v.z,.001));
        const gap=distToPolylineWithTangent(v.x,v.z,river.pts).dist-river.width*.5-.93;
        assert.ok(gap>.55,'bank clearance '+gap+' m at '+[v.x,v.z]);
        assert.ok(distToPolylineWithTangent(v.x,v.z,THEMISTOCLEAN_WALL_RING,true).dist>2.1);
        assert.ok(distToPolylineWithTangent(v.x,v.z,road.pts).dist>road.width/2+.5);
      }
    }
  });
  assert.equal(seen.size,505);
  for(const [x,z] of [[-751.93,-729.75],[-734.51,-722.13]])assert.equal(touchesGeneratedPlot(x,z,.5),false);
  for(const [x,z] of [[-750,-735],[-790,-749]])assert.ok(touchesGeneratedPlot(x,z));
});

test('the full public road clears every burial platform, marker and enclosure',()=>{
  const road=ANCIENT_ROADS.find(r=>r.id==='demosion_sema');
  function clear(x,z,r=0){
    const gap=distToPolylineWithTangent(x,z,road.pts).dist-roadWidthAt(road,x,z)/2-r;
    assert.ok(gap>.5,'clearance '+gap+' m at '+[x,z]);
  }
  for(const [x,z] of roadsideAltars)clear(x,z,1.02);
  for(const [x,z] of roadsideMarkers)clear(x,z,.70);
  for(const {x,z,rotY} of roadsidePlots){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    for(const u of [-3.75,3.75])for(const v of [-2.45,2.45])clear(x+u*c+v*s,z-u*s+v*c);
  }
  for(const g of geometries){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)clear(p.getX(i),p.getZ(i));
  }
});

test('furnishings clear the road, graves and walking area at both ends of the Dipylon',()=>{
  const {benches,basins,carts,stall,herms,jars}=kerameikosFurnishings;
  function clear(id,[x,z],r){
    const road=ANCIENT_ROADS.find(r=>r.id===id);
    const gap=distToPolylineWithTangent(x,z,road.pts).dist-roadWidthAt(road,x,z)/2-r;
    assert.ok(gap>.35,'clearance '+gap+' m at '+[x,z]);
    assert.equal(touchesBurialPlot(x,z,r),false);
    for(const [u,v] of [...roadsideMarkers,...roadsideAltars])assert.ok(Math.hypot(u-x,v-z)>r+1);
  }
  for(const h of herms)clear('panathenaic_way',h.pos,.6);
  clear('panathenaic_way',jars,2);
  for(const b of benches)clear('demosion_sema',b,1.2);
  for(const b of basins)clear('demosion_sema',b,.57);
  for(const {x,z} of carts)clear('demosion_sema',[x,z],2.1);
  clear('demosion_sema',[stall.x,stall.z],2.5);
});

test('burial beds follow the ground and every enclosure leaves a walkable opening',()=>{
  const [wall,cap,bed]=geometries.map(g=>new Mesh(g));
  const p=bed.geometry.attributes.position;
  for(let i=0;i<p.count;i++)
    assert.ok(Math.abs(p.getY(i)-heightAt(p.getX(i),p.getZ(i))-.045)<.001);
  for(const {cx,cz,ry,d} of burialPlots){
    const c=Math.cos(ry),s=Math.sin(ry);
    for(const u of [-2,-1,0,1,2]){
      const x=cx+u*c+d/2*s,z=cz-u*s+d/2*c;
      const ray=new Raycaster(new Vector3(x,heightAt(x,z)+2,z),new Vector3(0,-1,0));
      const hits=ray.intersectObjects([wall,cap]);
      if(Math.abs(u)<=1)assert.equal(hits.length,0);
      else{
        assert.equal(hits[0]?.object,cap);
        assert.ok(hits.some(hit=>hit.object===wall));
      }
    }
  }
});

test('the orchard boundary cannot cross a grave or its doorway',()=>{
  for(const {cx,cz,ry,d} of burialPlots){
    assert.ok(touchesBurialPlot(cx,cz,1.9));
    const v=d/2+1.4;
    assert.ok(touchesBurialPlot(cx+Math.sin(ry)*v,cz+Math.cos(ry)*v,1.9));
  }
  for(const {x,z} of roadsidePlots)assert.ok(touchesBurialPlot(x,z,1.9));
  assert.equal(touchesBurialPlot(-668,-885,1.9),false);
});

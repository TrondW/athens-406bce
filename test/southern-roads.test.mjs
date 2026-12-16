import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaBasinGeometry,buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {terrainTiles} from '../src/world/terrain-tiles.js';
import {southernShoulders} from '../src/world/southern-shoulders.js';
import {ANCIENT_ROADS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {SHOTS} from '../tools/city-views.mjs';

let core,basin,soil,roads,houses;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    roads=buildAthensRoadsAndWaterworks();
    roads.updateMatrixWorld(true);
    houses=buildAthensNeighborhoods({layoutOnly:true}).houseColliders;
    basin=buildAtticaBasinGeometry();
    core=buildAtticaCoreGeometry();
    soil=terrainSurface(core.attributes.position,heightAt);
  }finally{
    Object.assign(globalThis,{fetch,document,Image});
  }
});

test('Mouseion is an eye-height view above the rooftops, facing the Acropolis',()=>{
  const view=SHOTS.find(v=>v.id===91);
  const [x,z]=view.posXZ,[cx,cz]=view.targetXZ;
  const [tx,tz]=MONUMENTS_406BCE.parthenon.enu;
  const y=soil(x,z)+view.dy,ty=heightAt(tx,tz)+6;
  assert.equal(view.dy,1.68);
  const camera=new T.PerspectiveCamera(view.fov,16/9,.1,1400);
  camera.position.set(x,y,z);
  camera.lookAt(cx,heightAt(cx,cz)+view.tdy,cz);
  camera.updateMatrixWorld();
  const target=new T.Vector3(tx,ty,tz).project(camera);
  assert.ok(Math.abs(target.x)<.36&&Math.abs(target.y)<.8);
  for(let t=0;t<.79;t+=.002){
    const a=x+(tx-x)*t,b=z+(tz-z)*t,h=y+(ty-y)*t;
    assert.ok(h>soil(a,b)+1);
    for(const box of houses){
      if(h>box.maxY+1.25)continue;
      const dx=a-box.cx,dz=b-box.cz,c=Math.cos(box.rotY),s=Math.sin(box.rotY);
      assert.ok(Math.abs(c*dx-s*dz)>box.halfW+.65||Math.abs(s*dx+c*dz)>box.halfD+.65);
    }
  }
});

test('the refined Long Walls faces appear once in the tiled world and meet the original basin',()=>{
  const p=basin.attributes.position,n=385**2;
  const tiles=terrainTiles(new T.Mesh(basin),384);
  const point=new T.Vector3();
  assert.equal(tiles.reduce((sum,t)=>sum+t.geometry.index.count,0),basin.index.count);
  let refined=0;
  for(const {geometry:g} of tiles){
    assert.equal(g.attributes.position,p);
    for(const i of g.index.array)if(i>=n){
      assert.ok(g.boundingBox.containsPoint(point.fromBufferAttribute(p,i)));
      refined++;
    }
  }
  assert.equal(refined,6*128**2);
  // The eastern edge is tucked under the city core. All three remaining
  // sides must match the edge of each adjoining 78.125 m face.
  const coarse=terrainSurface(new T.BufferAttribute(p.array.subarray(0,n*3),3),heightAt);
  for(let i=0;i<=128;i++)for(const j of [n+i,n+i*129,n+128*129+i]){
    assert.ok(Math.abs(p.getY(j)-coarse(p.getX(j),p.getZ(j)))<.00001);
  }
});

test('the highway stays exposed across the basin seam, from shoulder to shoulder',()=>{
  const highway=roads.getObjectByName('road-piraeus_highway');
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,25);
  const ground=terrainSurface(new T.BufferAttribute(basin.attributes.position.array.subarray(385**2*3),3),heightAt);
  for(let x=-1150;x>=-1780;x-=2){
    const center=x>-1200?187+(x+1200)*.37:x>-1300?187+(x+1200)*.2:x>-1380?160+(x+1380)*.0875:160+(-x-1380)*.8;
    for(const z of [center-3.8,center,center+3.8]){
      ray.ray.origin.set(x,heightAt(x,z)+15,z);
      const h=ray.intersectObject(highway)[0].point.y;
      const earth=Math.max(x>=-1200?soil(x,z):-Infinity,x<=-1171.875?ground(x,z):-Infinity);
      assert.ok(h>earth+.03&&h<earth+.3,x+' '+z+' road height '+(h-earth));
    }
  }
});

test('southern rock and grass follow the hillside and clear the road and stair edges',()=>{
  const group=southernShoulders(soil);
  const macro=terrainSurface(new T.BufferAttribute(basin.attributes.position.array.subarray(385**2*3),3),heightAt);
  let triangles=0;
  assert.equal(group.children.length,9);
  for(const {name,geometry:g} of group.children){
    const route=name.startsWith('itonian')?'itonian_road':name.startsWith('long-walls')?'piraeus_highway':null;
    const road=ANCIENT_ROADS.find(r=>r.id===route),p=g.attributes.position;
    assert.ok(p.count>100);
    triangles+=g.index.count/3;
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
    let roots=0;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      if(road)assert.ok(distToPolylineWithTangent(x,z,road.pts).dist>road.width/2+.85);
      const lift=p.getY(i)-(x<-1200?macro(x,z):soil(x,z));
      if(lift<0)roots++;
      if(!name.includes('scree')&&i%5<2)assert.ok(lift<.001,'airborne root '+name);
    }
    assert.ok(roots>p.count*.35);
  }
  assert.ok(triangles<110000);
});

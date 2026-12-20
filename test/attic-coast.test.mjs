import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ATTIC_PORTS,ATTIC_CHANNELS,ATTIC_MOLES,ATTIC_COAST_CONTROLS,ATTIC_WALK_LIMITS,
  ATTIC_SHORES,ATTIC_RIVER_MOUTHS,PORT_WALL_ENDS,PORT_GATES,coastDistance} from '../src/geo/attic-coast.js';
import {portObstacles,portSurface,PORT_VESSELS} from '../src/geo/port-layout.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {basinSurface} from '../src/world/athens_terrain_mesh.js';
import {PORT_FEATURES,buildPortModel} from '../src/world/port-model.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {classifyFinish} from '../src/materials/gl-finish.js';
import {buildSeaBathymetryTexture} from '../src/core/webgpu_water.js';
import {CAMERA_BOOKMARKS} from '../src/data/monuments_406bce.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const d=([x,z],[a,b])=>Math.hypot(x-a,z-b);
function samples(line,fn){
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[a,b]=line[i],n=Math.ceil(d(line[i],line[i-1])/2);
    for(let j=0;j<=n;j++)fn([x+(a-x)*j/n,z+(b-z)*j/n]);
  }
}
const world=new AthensCollisionWorld();
portObstacles(world);

test('Attic coast is continuous, registered to ENU and matches terrain signs throughout Attica',()=>{
  for(const line of ATTIC_SHORES){
    for(const point of line)assert.ok(Math.abs(coastDistance(...point))<1e-7);
    samples(line,p=>assert.ok(Math.abs(coastDistance(...p))<1e-7));
  }
  for(const [name,c] of Object.entries(ATTIC_COAST_CONTROLS)){
    assert.match(c.source,/^https:/);
    assert.ok(coastDistance(...c.point)>0,name);
  }
  for(const p of Object.values(ATTIC_RIVER_MOUTHS))assert.equal(Math.abs(coastDistance(...p)),0);
  for(let z=-15000;z<=15000;z+=78.125)for(let x=-15000;x<=15000;x+=78.125){
    assert.ok(Math.sign(heightAt(x,z))===Math.sign(coastDistance(x,z)));
  }
  assert.ok(d(ATTIC_COAST_CONTROLS.cityGate.point,PORT_GATES.asty)<4);
  assert.ok(Math.abs(d(PORT_WALL_ENDS.north,PORT_WALL_ENDS.south)-183)<1);
  assert.ok(Math.abs(d(PORT_GATES.asty,PORT_GATES.middle)-100)<1);
  for(const p of [...Object.values(PORT_WALL_ENDS),...Object.values(PORT_GATES)])assert.ok(basinSurface(...p)>0);
});

test('harbour approaches stay open past submerged mole toes and departures are on dry ground',()=>{
  const {west,east,north,south}=ATTIC_WALK_LIMITS;
  for(const [name,{center,mouth,viewpoint}] of Object.entries(ATTIC_PORTS)){
    const [x,z]=viewpoint;
    assert.ok(x>west&&x<east&&z>north&&z<south);
    assert.ok(coastDistance(x,z)>1&&basinSurface(x,z)>0,name);
    assert.equal(world.resolveCapsule(x,z,portSurface(x,z,basinSurface)??basinSurface(x,z)).hitTag,null,name);
    assert.ok(basinSurface(...center)<-3&&basinSurface(...mouth)<-2);
    const points=[];
    for(const line of ATTIC_MOLES[name]??[]){
      assert.ok(basinSurface(...line[0])>0&&basinSurface(...line.at(-1))<0);
      samples(line,p=>points.push(p));
    }
    samples(ATTIC_CHANNELS[name],p=>{
      assert.ok(coastDistance(...p)< -49&&basinSurface(...p)< -3,name);
      assert.ok(points.every(q=>d(p,q)>20),name);
      assert.ok(PORT_VESSELS.every(v=>d(p,v.point)>22),name);
    });
  }
  for(const {id,pos:[x,y,z]} of CAMERA_BOOKMARKS.filter(b=>b.id>=10&&b.id<=13)){
    assert.ok(y>basinSurface(x,z)+5,id+' below the terrain');
  }
});

test('coastal depth texture keeps Phaleron shallows and narrow navigable entrances wet',()=>{
  const n=385,texture=buildSeaBathymetryTexture(heightAt,{size:n});
  const {data}=texture.image;
  let shallow=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i-192)*78.125,z=(j-192)*78.125;
    if(x< -8600||x> -2400||z<2400||z>4700)continue;
    const h=heightAt(x,z);
    if(x> -3850&&z<4100&&h<-.05&&h> -1.4)shallow++;
    assert.equal(data[4*(j*n+i)+1],Math.round(255*Math.min(1,Math.max(0,-h/18))));
  }
  assert.ok(shallow>0);
  texture.dispose();
});

test('fitted slips clear terrain and have a walkable rise, occupied columns and open work lanes',()=>{
  for(const f of PORT_FEATURES.filter(f=>f.kind==='shipsheds')){
    const c=Math.cos(f.yaw),s=Math.sin(f.yaw);
    const point=(u,v)=>[f.shore[0]+u*c+v*s,f.shore[1]-u*s+v*c];
    for(let k=0;k<f.count;k++){
      const axis=6.48*(k+.5)-f.span/2;
      assert.equal(world.resolveCapsule(...point(axis-3.24,0),.32).hitTag,'port:'+f.id);
      for(const u of [axis,axis-1.75,axis+1.75])for(let v=-43;v<12;v++){
        const p=point(u,v),h=basinSurface(...p),top=portSurface(...p,basinSurface);
        assert.ok(Math.abs(h+v/12)<.11,f.id+' bedding');
        assert.ok(top>h&&top-h<.4);
        assert.equal(world.resolveCapsule(...p,top,.42).hitTag,null);
      }
    }
  }
});

test('harbour architecture and ships use bounded, finite, culled batches and grounded features',()=>{
  const port=buildPortModel(basinSurface);
  let count=0,triangles=0,vessels=0;
  assert.equal(new Set(PORT_FEATURES.map(f=>f.id)).size,PORT_FEATURES.length);
  for(const group of port.children){
    for(const id of group.userData.features){
      const f=PORT_FEATURES.find(f=>f.id===id);
      assert.equal(f.port,group.name);
      assert.ok(f.width&&f.pts.every(p=>p.every(Number.isFinite)));
      assert.match(f.source,/^https:/);
      assert.equal(f.confidence,'inferred');
    }
    for(const {type,x,z,L,yaw} of group.userData.vessels){
      vessels++;
      const draft=type==='merchant'?1.4:type==='trireme'?1:.45;
      for(const k of [-.5,0,.5])assert.ok(basinSurface(x+k*L*Math.sin(yaw),z+k*L*Math.cos(yaw))< -draft,type);
      assert.equal(world.resolveCapsule(x,z,-1.31).hitTag,'port:'+type);
    }
    for(const mesh of group.children){
      count++;
      const g=mesh.geometry,{position:p,color,normal,uv}=g.attributes;
      assert.notEqual(classifyFinish(mesh.material,mesh),'plain');
      assert.ok(mesh.frustumCulled&&g.boundingSphere.radius<1200);
      assert.ok([p,color,normal,uv].every(a=>a.count===p.count&&a.array.every(Number.isFinite)));
      assert.ok(g.index.array.every(i=>i<p.count));
      triangles+=g.index.count/3;
    }
  }
  assert.equal(vessels,PORT_VESSELS.length);
  assert.ok(vessels>=10&&count<=36&&triangles<180000);
});

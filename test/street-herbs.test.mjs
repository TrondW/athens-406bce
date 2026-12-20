import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Matrix4,PerspectiveCamera,ShaderLib,Vector3} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {createGroundDressing,seatGroundTile,springVerge,terrainSurface} from '../src/world/ground-dressing.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {buildGroundTile,TILE} from '../src/world/ground-dressing-plan.js';
import {plantingClearance} from '../src/world/house-clearance.js';
import {DIPYLON,isCivicOrWaterExcluded,isInsideThemistocleanWall,queryNearestRoad} from '../src/city/athens_master_plan.js';
import {selectForGL} from '../src/world/tree-batches.js';
import {alleyPlanting} from '../src/city/alley-planting.js';
import {terraceMargins} from '../src/city/house-margins.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
const open=plantingClearance();
const samples={soil,heightAt,walkableHeightAt:heightAt};
const tile=(ix,iz)=>({ix,iz,key:ix+','+iz,seed:406,x:(ix+.5)*TILE,z:(iz+.5)*TILE,edges:true,stubble:true});

test('the north side of a wall shelters more grass, including on rotated houses',()=>{
  const chart={width:64,data:new Uint8Array(8192)};
  for(const rotY of [0,Math.PI/2,Math.PI]){
    const plots=[];
    for(let i=0;i<16;i++)for(let j=0;j<16;j++)
      plots.push({cx:20+i*22,cz:166+j*22,halfW:4,halfD:5,rotY});
    const {grass}=terraceMargins([],plots,[],chart,()=>50);
    let north=0,south=0;
    for(const {z} of grass){
      const centre=166+22*Math.round((z-166)/22);
      if(z<centre)north++;
      else south++;
    }
    assert.ok(north>1.2*south&&south>500,[rotY,north,south].join(' '));
  }
});

test('opposite walls reserve a continuous walked strip for both grass layers',()=>{
  const options=tile(-8,27),{x,z}=options;
  const angle=.37,c=Math.cos(angle),s=Math.sin(angle);
  const wall=u=>({cx:x+c*u,cz:z-s*u,rotY:angle,halfW:4,halfD:6});
  const footings=[wall(-5.2),wall(5.2)];
  const room=alleyPlanting(footings);
  assert.equal(room(x,z),0);
  assert.ok(room(x+c,z-s)>.16);
  assert.equal(alleyPlanting([wall(-5.2),wall(-5.25)])(x,z),Infinity);
  const patches=buildGroundTile({...options,footings});
  for(const roots of [patches.spring,patches.stubble]){
    assert.ok(roots.length>0);
    for(let i=0;i<roots.length;i+=8){
      const dx=roots[i]-x,dz=roots[i+1]-z;
      if(Math.abs(dx*s+dz*c)<6)assert.ok(Math.abs(dx*c-dz*s)>.6);
    }
  }
});

test('the low Dipylon drain and both coping stones exclude roots and overhanging blades',()=>{
  const {outlet}=DIPYLON;
  const site=(x,z,r)=>open(...DIPYLON.point(outlet.x+x,outlet.z+z),r);
  for(const u of [-1.28,-1.1,-.37,.54])for(const v of [-.018,.67,.959])
    assert.equal(site(u,v,0),false);
  assert.equal(site(-1.34,.66,.45),false);
  assert.equal(site(-.9,1.33,.52),false);
  assert.equal(site(-.58,1.66,.56),true);
});

test('street grass groups follow the terrain and stay outside curbs, stairs and civic sites',()=>{
  const grass=springVerge(samples,open),pose=new Matrix4(),root=new Vector3();
  let shared;
  for(const [x,z] of [[242,-95],[-445,-315],[-210,-595],[-535,-114],[240,-340],[-235,315],[-270,-313]]){
    const meshes=[],locations=new Set();
    let near=0;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      const t=tile(Math.floor(x/TILE)+a,Math.floor(z/TILE)+b);
      const {spring}=buildGroundTile(t);
      const mesh=grass.plant(spring,t);
      if(!mesh)continue;
      meshes.push(mesh);
      shared??=mesh.geometry;
      assert.equal(mesh.geometry,shared);
      assert.ok(mesh.material.userData.meadowWind);
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,pose);
        const u=t.x+pose.elements[12],v=t.z+pose.elements[14],spread=Math.hypot(pose.elements[0],pose.elements[2]);
        assert.equal(Math.floor(u/TILE),t.ix);
        assert.equal(Math.floor(v/TILE),t.iz);
        assert.ok(!locations.has(u+','+v));
        locations.add(u+','+v);
        assert.ok(isInsideThemistocleanWall(u,v)&&!isCivicOrWaterExcluded(u,v));
        assert.ok(queryNearestRoad(u,v).clearance>.36+.44*spread);
        assert.ok(open(u,v,.44*spread-.0001));
        assert.ok(mesh.instanceColor.getY(i)>mesh.instanceColor.getX(i));
        assert.ok(Math.abs(soil(u,v)-pose.elements[13])<1e-4);
        if(Math.hypot(u-x,v-z)<15)near++;
        for(let k=0;k<p.count;k++)if(p.getY(k)<0){
          root.fromBufferAttribute(p,k).applyMatrix4(pose);
          assert.ok(root.y<soil(root.x+t.x,root.z+t.z));
        }
      }
      mesh.updateMatrixWorld();
    }
    assert.ok(near>90,[x,z,near].join(' '));
    const eye=new PerspectiveCamera(48,16/9,.05,2500);
    eye.position.set(x,heightAt(x,z)+1.64,z);
    for(const dir of [0,1.57,3.14,4.71]){
      eye.rotation.y=dir;
      eye.updateMatrixWorld();
      let tris=0,calls=0;
      for(const m of meshes){
        selectForGL(m,eye,null);
        if(!m.count)continue;
        calls++;
        tris+=m.count*m.geometry.index.count/3;
      }
      assert.ok(tris<20000&&calls<=6,[x,z,dir,tris,calls].join(' '));
    }
    for(const m of meshes)m.dispose();
  }
  grass.dispose();
});

test('flowering crowns retain canopy normals when the drift is compacted around an obstacle',()=>{
  const t=tile(-23,-16),data=buildGroundTile(t),flat=()=>68;
  const {anchors,firstHerb}=data;
  assert.ok(firstHerb>1&&anchors.length/3>firstHerb+1);
  const blocked=new Set([anchors[0],anchors[3*firstHerb]]);
  const g=seatGroundTile(data,{soil:flat,surface:flat,heightAt:flat,walkableHeightAt:flat,
    swept:x=>blocked.has(x)},t.x,t.z);
  const {position:p,color:c,normal:n}=g.attributes;
  const [stones,plants]=g.groups;
  assert.equal(stones.start,0);
  assert.equal(stones.count,plants.start);
  assert.equal(plants.materialIndex,1);
  assert.equal(plants.count+plants.start,p.count);
  let petals=0;
  for(let i=plants.start;i<p.count;i++){
    assert.ok(n.getY(i)>.23);
    if(c.getX(i)>c.getY(i)||c.getZ(i)>c.getY(i))petals++;
  }
  assert.ok(petals>10);
  g.dispose();
});

test('a swept landing, raised step or permanent obstacle keeps the whole plant off the stone',()=>{
  const t=tile(-11,-30),{spring}=buildGroundTile(t);
  function count(extra){
    const grass=springVerge({...samples,...extra},open),mesh=grass.plant(spring,t);
    const n=mesh?.count??0;
    mesh?.dispose();
    grass.dispose();
    return n;
  }
  const normal=count({});
  assert.ok(normal>0);
  assert.equal(count({swept:()=>true}),0);
  assert.equal(count({walkableHeightAt:(x,z)=>heightAt(x,z)+.08}),0);
  assert.equal(count({collisionWorld:{resolveCapsule:()=>({hitCount:1})}}),0);
  assert.equal(count({collisionWorld:{resolveCapsule:()=>({hitCount:1,hitTag:'traffic:cart'})}}),normal);
});

test('street tufts and flowering crowns stream with the wind shader and release on travel',t=>{
  const previous=globalThis.Worker,queue=[];
  globalThis.Worker=class {
    postMessage(job){queue.push(()=>this.onmessage({data:buildGroundTile(job)}))}
    terminate(){}
  };
  t.after(()=>{if(previous)globalThis.Worker=previous;else delete globalThis.Worker});
  const root=new Group(),verge=new Group(),gl=createGLFinishes();
  verge.name='athens-road-moss-verges';
  root.add(verge);
  const stream=createGroundDressing({root,heightAt:()=>70,vacant:()=>true});
  stream.update(-445,-315);
  while(queue.length)queue.shift()();
  const patches=root.getObjectByName('roadside-drifts').children;
  const tufts=patches.filter(m=>m.name.startsWith('street-grass-'));
  const flowers=patches.find(m=>m.name.startsWith('roadside-')&&m.geometry.groups.length);
  assert.ok(tufts.length>1&&flowers);
  function shader(mesh,source){
    const s={...ShaderLib.standard,uniforms:{}};
    gl.convert(source,mesh).onBeforeCompile(s);
    return s;
  }
  assert.match(shader(tufts[0],tufts[0].material).vertexShader,/afGust/);
  assert.match(shader(flowers,flowers.material[1]).fragmentShader,/normal\*=faceDirection/);
  let released=0,shapes=0;
  for(const tuft of tufts)tuft.addEventListener('dispose',()=>released++);
  tufts[0].geometry.addEventListener('dispose',()=>shapes++);
  stream.update(230,30);
  assert.equal(released,tufts.length);
  assert.equal(shapes,0);
  stream.dispose();
  gl.dispose();
  assert.equal(shapes,1);
});

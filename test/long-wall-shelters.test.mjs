import {basinSampler} from '../src/world/harbour-terrain.js';
import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Matrix4,Mesh,Raycaster,MeshStandardMaterial,DoubleSide,PerspectiveCamera,BufferAttribute} from 'three/webgpu';
import {campRow,campPoint,campSites,cookSite,clearCampPlants} from '../src/city/long-wall-camp.js';
import {buildAthensFortifications} from '../src/city/themistoclean_wall.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {ANCIENT_ROADS,LONG_WALLS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaBasinGeometry,buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {SHOTS} from '../tools/city-views.mjs';
import {campNearSites} from '../src/city/camp-dwellings.js';
import {campDwelling,campFar,campKinds} from '../src/world/camp-kit.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const world=new AthensCollisionWorld();
let camp,far,ground,south,surface,houses,work;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    const walls=buildAthensFortifications();
    walls.updateMatrixWorld(true);
    work=walls.getObjectByName('long-walls:roadside-work');
    camp=walls.getObjectByName('long-walls:households');
    south=walls.getObjectByName('long-wall-south');
    far=walls.getObjectByName('long-walls-refugee-shelters');
    const basin=buildAtticaBasinGeometry();
    ground=basinSampler(basin,heightAt);
    const core=terrainSurface(buildAtticaCoreGeometry().attributes.position,ground);
    surface=(x,z)=>Math.max(Math.abs(x),Math.abs(z))<1171.875?core(x,z):Math.max(core(x,z),ground(x,z));
    houses=buildAthensNeighborhoods({layoutOnly:true}).houseColliders;
    world.populateMonumentsAndProps();
    world.populateFortificationWalls();
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

test('360 households live in four kinds of dwelling, one light mesh each from afar',()=>{
  const dwellings=far.getObjectByName('long-walls:dwellings'),{sites}=dwellings.userData;
  assert.equal(campSites().inner+campRow.length,360);
  assert.equal(new Set(sites.map(o=>o.kind)).size,4);
  let drawn=0,triangles=0;
  const m=new Matrix4();
  for(const mesh of dwellings.children){
    assert.ok(mesh.castShadow&&mesh.userData.filteredTrees);
    drawn+=mesh.count;triangles+=mesh.count*mesh.geometry.attributes.position.count/3;
  }
  assert.equal(drawn,sites.length);
  assert.ok(dwellings.children.length<130&&triangles<300000,dwellings.children.length+' '+triangles);
  for(const o of sites){
    o.far.getMatrixAt(o.index,m);
    assert.ok(Math.hypot(m.elements[12]-o.x,m.elements[14]-o.z)<.01);
    assert.ok(campRow.every(p=>Math.hypot(p.x-o.x,p.z-o.z)>7));
  }
  // Near the walker the full household replaces the light one, and back.
  const o=sites[0],near=campNearSites().find(s=>s.x===o.x&&s.z===o.z),shown=near.show(new MeshStandardMaterial());
  o.far.getMatrixAt(o.index,m);assert.equal(m.elements[0],0);assert.equal(shown.mesh.children.length,2);
  near.hide();o.far.getMatrixAt(o.index,m);assert.ok(m.elements.every((v,i)=>v===Math.fround(o.tent.matrix.elements[i])));
});

test('tent hems, posts, grain jars, hearths and cooking stands meet the soil across Attica',()=>{
  const m=new Matrix4(),v=new Vector3();
  for(const obj of [...far.children.slice(0,2),...far.getObjectByName('long-walls:dwellings').children]){
    const p=obj.geometry.attributes.position;
    let contacts=0;
    for(let i=0;i<obj.count;i++){
      obj.getMatrixAt(i,m);
      for(let j=0;j<p.count;j++){
        // Jars and washing beyond the plot follow its slope, not the soil.
        if(p.getY(j)>.01||Math.abs(p.getX(j))>2.3)continue;
        const {x,y,z}=v.fromBufferAttribute(p,j).applyMatrix4(m);
        const gap=y-surface(x,z);
        assert.ok(gap<-.005&&gap>-.30,obj.name+' '+[p.getX(j),p.getY(j),p.getZ(j),gap].map(n=>n.toFixed(3)));
        contacts++;
      }
    }
    assert.ok(contacts>=3*obj.count);
  }
});

test('families leave a clear entrance and keep off the road and out of the houses',()=>{
  const {tents,fires,outer,inner}=campSites();
  assert.equal(outer,257);
  assert.equal(inner-outer,90);
  assert.ok(tents.length-inner>40,'and more on the open land farther in');
  assert.equal(fires.length,48);
  const highway=ANCIENT_ROADS.find(r=>r.id==='piraeus_highway');
  const planted=[...tents,...fires,...campRow,{x:0,z:0}];
  clearCampPlants(planted,1.2);
  assert.deepEqual(planted,[{x:0,z:0}]);
  for(const t of [...tents,...fires]){
    const fire=fires.includes(t);
    const {x,z,scale}=t,r=fire?1.2:4.4*scale;
    assert.ok(distToPolylineWithTangent(x,z,highway.pts).dist>=(fire?14:15));
    for(const p of tents)if(p!==t)assert.ok(Math.hypot(x-p.x,z-p.z)>r+4.4*p.scale);
    for(const h of houses){
      const u=x-h.cx,v=z-h.cz;
      if(Math.abs(u)>h.halfW+h.halfD+r||Math.abs(v)>h.halfW+h.halfD+r)continue;
      const c=Math.cos(h.rotY),s=Math.sin(h.rotY);
      const a=Math.max(0,Math.abs(u*c-v*s)-h.halfW);
      const b=Math.max(0,Math.abs(u*s+v*c)-h.halfD);
      assert.ok(Math.hypot(a,b)>r);
    }
    if(fire){
      assert.equal(world.resolveCapsule(x,z,surface(x,z)).hitTag,'camp:hearth');
      continue;
    }
    const door=campPoint(t,0,2.3*scale);
    assert.equal(world.resolveCapsule(...door,surface(...door)).hitTag,null);
    const wall=campPoint(t,2.1*scale,0);
    assert.equal(world.resolveCapsule(...wall,surface(...wall)).hitTag,'camp:fabric');
    // The cloth parts before the lens, so the lens may stand behind it instead of in his head.
    const y=surface(x,z)+1.5,far=campPoint(t,3.4*scale,0);
    assert.equal(world.raycastCameraArm(x,y,z,far[0],y,far[1],.2),1,'the lens passes the canvas at '+[x,z]);
  }
});

test('every dwelling has a clear door, sound cloth and the shared woven map',()=>{
  const ray=new Raycaster(new Vector3(.2,1.35,3.2),new Vector3(0,0,-1),0,1.6),solid=new MeshStandardMaterial({side:DoubleSide});
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  for(const kind of campKinds){
    const {cloth,things}=campDwelling(kind),light=campFar(kind);
    for(const g of [cloth,things,light]){
      assert.equal(ray.intersectObject(new Mesh(g,solid)).length,0,kind+' door');
      for(const v of Object.values(g.attributes))assert.ok(v.array.every(Number.isFinite),kind);
    }
    assert.ok(things.attributes.position.count/3+cloth.index.count/3<24000,kind);
    assert.ok(light.attributes.position.count/3<900,kind);
    // Cloth on the roof faces the sky.
    const p=cloth.attributes.position,n=cloth.attributes.normal;let up=0,down=0;
    for(let i=0;i<p.count;i++)if(p.getY(i)>1.9)n.getY(i)>0?up++:down++;
    if(up+down>40)assert.ok(up>down,kind);
  }
  const mesh=far.getObjectByName('long-walls:dwellings').children[0],finishes=createGLFinishes({pbr:null});
  const cloth=finishes.convert(mesh.material,mesh);
  assert.ok(cloth.map?.isDataTexture&&cloth.vertexColors);
  assert.equal(cloth.map.image,camp.getObjectByName('long-walls:linen').material.map.image);
  finishes.dispose();
});

test('the canvas hems follow the actual sloping basin triangles and clear both road and wall',()=>{
  const highway=ANCIENT_ROADS.find(r=>r.id==='piraeus_highway');
  const p=new Vector3();
  let triangles=0,buried=0;
  for(const m of camp.children){
    const g=m.geometry;
    triangles+=g.index.count/3;
    const {position,uv}=g.attributes;
    assert.equal(position.count,uv.count);
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
    if(m.name!=='long-walls:linen')continue;
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);
      const lift=p.y-ground(p.x,p.z);
      assert.ok(lift>-.085);
      if(lift<.09){
        assert.ok(lift<-.05,'loose hem at '+p.toArray());
        buried++;
      }
      assert.ok(distToPolylineWithTangent(p.x,p.z,highway.pts).dist>15);
      assert.ok(distToPolylineWithTangent(p.x,p.z,LONG_WALLS.south).dist>2);
    }
  }
  // Two skirts of twelve panels, two five-panel door flaps and eight
  // panels across the back meet the ground at two corners apiece.
  assert.equal(buried,2*(24+10+8)*campRow.length);
  assert.ok(triangles<14500&&camp.children.length===4);
});

test('a walker can pass the front poles, but cannot step through the canvas',()=>{
  for(const p of campRow){
    for(let i=0;i<=25;i++){
      const q=campPoint(p,0,i*.19);
      assert.equal(world.resolveCapsule(...q,ground(...q)).hitTag,null);
    }
    for(const side of [-1,1]){
      const q=campPoint(p,side*p.half,0);
      assert.equal(world.resolveCapsule(...q,ground(...q)).hitTag,'camp:fabric');
    }
  }
});

test('swept earth banks lie against the canvas with a gap across each doorway',()=>{
  const earth=far.getObjectByName('long-walls:packed-earth');
  assert.ok(earth.receiveShadow&&!earth.castShadow);
  assert.ok(earth.geometry.index.count/3<5200);
  const {position,normal,color}=earth.geometry.attributes,p=new Vector3();
  assert.equal(color.count,position.count);
  let buried=0;
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(earth.matrixWorld);
    const gap=p.y-ground(p.x,p.z);
    assert.ok(gap>-.04&&gap<.18);
    if(gap<0)buried++;
    assert.ok(Math.abs(p.fromBufferAttribute(normal,i).length()-1)<1e-5);
  }
  assert.ok(buried>1000);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.5);
  for(const site of campRow){
    const height=(u,v)=>{
      const [x,z]=campPoint(site,u,v),soil=ground(x,z);
      ray.ray.origin.set(x,soil+.25,z);
      return ray.intersectObject(earth)[0]?.point.y-soil;
    };
    assert.ok(Number.isNaN(height(0,site.depth)));
    for(const side of [-1,1])assert.ok(height(side*(site.half+.035),0)>.004);
  }
});

test('the shared kitchen sits on the basin, clears the tents and blocks the tripod only',()=>{
  const kitchen=far.getObjectByName('long-walls:common-hearth');
  const {x,z}=cookSite,g=kitchen.geometry,p=g.attributes.position;
  assert.ok(kitchen.receiveShadow&&kitchen.castShadow);
  assert.ok(g.index.count/3<3600);
  assert.equal(g.attributes.color.count,p.count);
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  const occupied=[{x,z},{x:0,z:0}];
  clearCampPlants(occupied,0);
  assert.deepEqual(occupied,[{x:0,z:0}]);
  assert.equal(world.resolveCapsule(x,z,surface(x,z)).hitTag,'camp:hearth');
  assert.ok(campRow.every(t=>Math.hypot(t.x-x,t.z-z)>6));
  const point=new Vector3();
  let contacts=0;
  for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i).applyMatrix4(kitchen.matrixWorld);
    const lift=point.y-ground(point.x,point.z);
    assert.ok(lift>-.12&&lift<2);
    if(lift<-.008)contacts++;
  }
  assert.ok(contacts>220);
  for(let i=0;i<12;i++){
    const [a,b]=campPoint(cookSite,1.55*Math.cos(i*Math.PI/6),1.55*Math.sin(i*Math.PI/6));
    assert.equal(world.resolveCapsule(a,b,ground(a,b)).hitTag,null);
  }
});

test('camp cloth, poles, hearths and stands cast shadows and only the inner fire reflects ember light',()=>{
  const hearth=far.getObjectByName('long-walls:common-hearth');
  for(const m of [hearth,...camp.children,far.children[0],far.children[1]])
    assert.ok(m.castShadow&&m.userData.castShadow);
  const finishes=createGLFinishes({pbr:null});
  const material=finishes.convert(hearth.material,hearth);
  assert.ok(material.emissiveMap?.isDataTexture&&material.emissive.r>1);
  const {position:p,uv}=hearth.geometry.attributes;
  let hot=0,bounce=0;
  for(let i=0;i<p.count;i++){
    const d=Math.hypot(p.getX(i),p.getY(i)-.159,p.getZ(i));
    const light=(uv.getX(i)-.25)*2;
    if(d>.74)assert.equal(light,0);
    if(d<.24&&light>.3)hot++;
    if(d>.24&&light>.01)bounce++;
  }
  assert.ok(hot>100&&bounce>80);
  finishes.dispose();
});

test('the exposed ends of the ridge poles, spars and stakes are solid wood',()=>{
  const wood=camp.getObjectByName('long-walls:wood'),ray=new Raycaster();
  ray.far=.07;
  function check(x,y,z,nx,ny,nz){
    ray.ray.origin.set(x+.05*nx,y+.05*ny,z+.05*nz);
    ray.ray.direction.set(-nx,-ny,-nz);
    const hit=ray.intersectObject(wood)[0];
    assert.ok(hit&&Math.abs(hit.distance-.05)<.0001,'open timber end at '+[x,y,z]);
    assert.ok(hit.face.normal.dot(ray.ray.direction)<-.999);
  }
  for(const p of campRow){
    const y=ground(p.x,p.z),c=Math.cos(p.rotY),s=Math.sin(p.rotY);
    for(const sign of [-1,1]){
      const [x,z]=campPoint(p,.007,sign*(p.depth+.19));
      check(x,y+p.peak,z,sign*s,0,sign*c);
      if(p.shade){
        const [u,v]=campPoint(p,p.shade*(p.half+1.34),sign*1.2);
        check(u,y+p.eave+.37,v,sign*s,0,sign*c);
      }
      for(const side of [-1,1]){
        const [a,b]=campPoint(p,side*(p.half+.74),sign*(p.depth+.41));
        check(a,ground(a,b)+.112,b,0,1,0);
      }
    }
  }
});

test('canvas drape and dust colours are continuous across each sewn panel',()=>{
  const mesh=camp.getObjectByName('long-walls:linen');
  const {position,normal,color}=mesh.geometry.attributes;
  const corners=new Map();
  let continuous=0;
  for(let i=0;i<position.count;i++){
    const key=new Vector3().fromBufferAttribute(position,i).toArray().join(',');
    const n=new Vector3().fromBufferAttribute(normal,i);
    const c=new Vector3().fromBufferAttribute(color,i);
    assert.ok(Math.abs(n.length()-1)<1e-5);
    if(!corners.has(key))corners.set(key,{n,c});
    else{
      const prev=corners.get(key);
      // Distinct sheets meeting at a ridge retain a sharp crease.
      if(n.dot(prev.n)<.9)continue;
      assert.ok(n.distanceTo(prev.n)<1e-5);
      assert.ok(c.distanceTo(prev.c)<1e-5);
      continuous++;
    }
  }
  assert.ok(continuous>6000);
});

test('awnings share their full inner seam with the roof and keep their thread pattern in GL',()=>{
  const mesh=camp.getObjectByName('long-walls:linen');
  const {position}=mesh.geometry.attributes,point=new Vector3();
  const finishes=createGLFinishes({pbr:null});
  const linen=finishes.convert(mesh.material,mesh);
  assert.ok(linen.map?.isDataTexture&&linen.vertexColors);
  assert.equal(linen.bumpMap,linen.map);
  assert.ok(linen.map.generateMipmaps);
  const {width,height,data}=linen.map.image;
  for(let y=0;y<height;y++){
    const row=data.subarray(4*y*width,4*(y+1)*width);
    assert.ok(Math.min(...row.slice(4*(width/2-2),4*(width/2+3)))<157);
  }
  finishes.dispose();
  for(const {shade,half,depth,...p} of campRow){
    if(!shade)continue;
    for(let j=0;j<=4;j++){
      const [x,z]=campPoint(p,shade*half*.75,depth*(j/4-.5));
      const line=[];
      for(let i=0;i<position.count;i++){
        point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
        if(Math.hypot(x-point.x,z-point.z)<1e-4)line.push(point.y);
      }
      // Four roof panels plus one or two panels of the projecting awning.
      assert.equal(line.length,j===0||j===4?5:6);
      assert.ok(Math.max(...line)-Math.min(...line)<1e-5);
    }
  }
});

test('the Long Walls view is clear at the eye and frames a foreground shelter',()=>{
  const shot=SHOTS.find(s=>s.id===92);
  const [x,z]=shot.posXZ,[u,v]=shot.targetXZ;
  const camera=new PerspectiveCamera(shot.fov,16/9,.1,3500);
  camera.position.set(x,heightAt(x,z)+shot.dy,z);
  camera.lookAt(u,heightAt(u,v)+shot.tdy,v);
  camera.updateMatrixWorld();
  assert.equal(world.resolveCapsule(x,z,ground(x,z)).hitTag,null);
  const close=campRow.filter(p=>{
    const center=new Vector3(p.x,ground(p.x,p.z)+p.eave,p.z);
    const d=center.distanceTo(camera.position);
    const q=center.project(camera);
    return d<20&&q.z>0&&Math.abs(q.x)<.8&&Math.abs(q.y)<.8;
  });
  assert.equal(close.length,1);
  const ray=new Raycaster(camera.position,camera.getWorldDirection(new Vector3()));
  const [hit]=ray.intersectObject(camp,true);
  assert.ok(hit.distance>8&&hit.distance<42);
  // Grazing views once saw the sky through the joins under the inner
  // overhang and the stringcourse. Below the first stone a ray meets,
  // the wall must stay closed right down to the lower courses.
  const wallAt=(u,v)=>{
    ray.setFromCamera({x:(u+.5)/720-1,y:1-(v+.5)/405},camera);
    const [face]=ray.intersectObject(south,true);
    return face&&face.distance<45?face:null;
  };
  let columns=0;
  for(let u=20;u<500;u+=52){
    let v=0;
    while(v<400&&!wallAt(u,v))v+=8;
    // Leave out the last stones, where this length of wall is cut.
    if(v>=400||!wallAt(u-14,v+90)||!wallAt(u+14,v+90))continue;
    columns++;
    // The openings between the battlements come first.
    for(const end=v+130,start=v+45;v<end;v+=.75)if(v>start)assert.ok(wallAt(u,v),'sky through the wall at '+[u,v]);
  }
  assert.ok(columns>=5,'columns on the wall '+columns);
});

test('harvest and haulage stay on their own verges and out of both carriageways',()=>{
  const roads=ANCIENT_ROADS.filter(r=>r.id==='peiraic_road'||r.id==='piraeus_highway');
  const contact=[0,0],v=new Vector3();
  let triangles=0;
  assert.ok(work.children.length>=6&&work.children.length<=10);
  for(const mesh of work.children){
    const {position,color,normal}=mesh.geometry.attributes;
    assert.ok(mesh.castShadow&&mesh.receiveShadow);
    assert.equal(position.count,color.count);
    assert.ok(color.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
    triangles+=mesh.geometry.index.count/3;
    for(let i=0;i<position.count;i++){
      const {x,y,z}=v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      const h=y-ground(x,z);
      assert.ok(h>-.16&&h<3);
      for(const [j,r] of roads.entries()){
        const gap=distToPolylineWithTangent(x,z,r.pts).dist-r.width/2;
        assert.ok(gap>1.5);
        if(gap<12&&h<-.01)contact[j]++;
      }
    }
  }
  assert.ok(contact.every(n=>n>300));
  assert.ok(triangles<30000);
});
test('boards and reeds of the huts part for the camera with a surface of their own',async()=>{
  const {kitMaterial,freshKit}=await import('../src/world/sanctuary-surface.js'),{partBefore}=await import('../src/game/hero-fade.js');
  // What the city adds to the shared surface must not come along: added twice it does not compile.
  const shared=kitMaterial(),was=shared.onBeforeCompile;shared.onBeforeCompile=()=>{throw new Error('the lights of the shared one')};
  const own=partBefore(freshKit());shared.onBeforeCompile=was;
  assert.notEqual(own,shared);assert.equal(own.userData.keepShader,true);assert.match(own.customProgramCacheKey(),/kit-surface.*veil/);assert.notEqual(own.customProgramCacheKey(),shared.customProgramCacheKey());
  const shader={uniforms:{},vertexShader:'#include <common>\nvoid main() {\n#include <begin_vertex>\n}',fragmentShader:'#include <common>\nvoid main() {\n#include <color_fragment>\n}'};
  own.onBeforeCompile(shader,null);assert.equal(shader.fragmentShader.split('partVeil();').length,2);
  const src=readFileSync(new URL('../src/city/camp-dwellings.js',import.meta.url),'utf8');assert.match(src,/\[things,campTimber\(\)\]/);
});

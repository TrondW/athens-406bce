import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ShaderLib} from 'three';
import * as T from 'three/webgpu';
import {buildAthensFortifications} from '../src/city/themistoclean_wall.js';
import {HISTORIC_GATES,ANCIENT_ROADS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {attachBouncedLight} from '../src/core/gl-irradiance.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';

let root,ring;
const samples=[];
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    root=buildAthensFortifications();
    ring=root.getObjectByName('themistoclean-city-wall');
    const find=(name,instanced=false,shadow=true)=>ring.children.find(m=>m.isMesh&&!!m.isInstancedMesh===instanced&&
      m.material.name.includes(name)&&m.castShadow===shadow);
    samples.push(find('wall-socle'),find('wall-mudbrick'),find('gate-ashlar'),find('gate-ashlar',true),find('wall-terracotta',false,false));
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

test('tower chambers admit light on all four sides and their projecting feet block the walk',()=>{
  const tower=samples[3],body=new T.Mesh(tower.geometry);
  const ray=(x,z,dx,dz)=>new T.Raycaster(new T.Vector3(x,13,z),new T.Vector3(dx,0,dz),0,9);
  for(const side of [-1,1]){
    for(const x of [-1.45,1.45])assert.equal(ray(x,-4*side,0,side).intersectObject(body).length,0);
    assert.equal(ray(-4*side,0,side,0).intersectObject(body).length,0);
    assert.ok(ray(0,-4*side,0,side).intersectObject(body).length);
  }
  const world=new AthensCollisionWorld(),matrix=new T.Matrix4();
  world.populateFortificationWalls();
  for(let i=0;i<tower.count;i++){
    tower.getMatrixAt(i,matrix);
    for(const side of [-1,1]){
      const {x,z}=new T.Vector3(0,0,side*3.25).applyMatrix4(matrix);
      assert.equal(world.resolveCapsule(x,z,heightAt(x,z)+.18).hitTag,'tower:wall:themistoclean');
    }
  }
});

test('the Itonian offering sits in the bank, off the stair and within its collision footprint',()=>{
  const roadside=root.getObjectByName('itonian:wayside-offering');
  const {x,z}=roadside.position,world=new AthensCollisionWorld();
  const road=ANCIENT_ROADS.find(r=>r.id==='itonian_road');
  const {tx,tz,dist}=distToPolylineWithTangent(x,z,road.pts);
  assert.ok(dist>road.width/2+1.5);
  world.populateMonumentsAndProps();
  assert.equal(world.resolveCapsule(x,z,atticaGround(x,z)).hitTag,'prop:itonian-offering');
  const cx=x-dist*tz,cz=z+dist*tx;
  assert.equal(world.resolveCapsule(cx,cz,atticaGround(cx,cz)).hitTag,null);
  roadside.updateMatrixWorld(true);
  const point=new T.Vector3();
  let embedded=0,triangles=0;
  for(const m of roadside.children){
    const p=m.geometry.attributes.position;
    assert.equal(m.geometry.attributes.color.count,p.count);
    triangles+=m.geometry.index.count/3;
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
      assert.ok(Math.hypot(point.x-x,point.z-z)<.88);
      if(p.getY(i)>-.45)continue;
      assert.ok(point.y<atticaGround(point.x,point.z)-.05);
      embedded++;
    }
  }
  assert.ok(embedded>=8&&triangles<1100);
});

test('the four wall runs retain one compact exposure field per masonry vertex through batching',()=>{
  const runs=new Set();
  root.traverse(m=>{
    if(!m.isMesh)return;
    const {position:p,wallProfile:profile}=m.geometry.attributes;
    if(!/themistoclean-(?:wall-socle|gate-ashlar|wall-mudbrick)-pbr/.test(m.material.name)){
      assert.equal(profile,undefined);
      return;
    }
    assert.equal(profile.count,p.count,m.name);
    assert.equal(profile.itemSize,4);
    assert.equal(profile.normalized,true);
    assert.equal(profile.array.byteLength,4*p.count);
    if(m.isInstancedMesh)return;
    runs.add(m.parent.name);
    // Sample both curtain faces, footings and transformed gate pieces.
    for(let i=0;i<p.count;i+=13){
      const above=p.getY(i)-atticaGround(p.getX(i),p.getZ(i),heightAt);
      const decoded=profile.getX(i)*24-8;
      assert.ok(Math.abs(decoded-Math.min(16,Math.max(-8,above)))<=12/255+1e-5,m.name);
    }
  });
  assert.equal(runs.size,4);
  assert.deepEqual(ring.userData.gateAudit.map(g=>g.id).sort(),HISTORIC_GATES.map(g=>g.id).sort());
});

test('the curtain distinguishes the wall foot and overhang from the short parapet faces',()=>{
  const [stone,mudbrick,gate,tower]=samples;
  assert.ok(stone.geometry.attributes.wallProfile.array.some((v,i)=>i%4===0&&v<85));
  const p=mudbrick.geometry.attributes.wallProfile;
  let foot=false,cap=false,short=false;
  for(let i=0;i<p.count;i++){
    const rise=p.getY(i)*24,drop=p.getZ(i)*24;
    if(rise===0&&drop>6)foot=true;
    if(drop===0&&rise>6)cap=true;
    if(rise+drop<1)short=true;
  }
  assert.ok(foot&&cap&&short);
  for(const m of [tower,gate]){
    const q=m.geometry.attributes.wallProfile;
    assert.ok(q.array.some((v,i)=>i%4===1&&v>(m===tower?150:24)));
    assert.ok(q.array.some((v,i)=>i%4===3&&v===0));
    assert.ok(q.array.some((v,i)=>i%4===3&&v===255));
  }
});

test('WebGL keeps terrain contact and oriented joints on masonry only, including the instanced towers',()=>{
  const texture=()=>new T.Texture();
  const {convert}=createGLFinishes({textures:{stone:texture(),plaster:texture()},
    pbr:()=>({map:texture(),armMap:texture()})});
  // The fitted blocks carry real bevels and a quarry tint. A second
  // rectangular joint pattern would run straight across the wedges.
  const fitted=ring.getObjectByName('Kerameikos:limestone-curtain-77');
  const facade=convert(fitted.material,fitted);
  const stone={...ShaderLib.standard,uniforms:{}};
  facade.onBeforeCompile(stone);
  assert.equal(facade.vertexColors,true);
  assert.doesNotMatch(stone.fragmentShader,/#define AF_FORT/);
  const styles=[13,14,15,15,16];
  const ready=new Set();
  for(const [i,m] of samples.entries()){
    const mat=convert(m.material,m);
    const shader={...ShaderLib.standard,uniforms:{}};
    if(!ready.has(mat)){
      attachBouncedLight(mat,{});
      ready.add(mat);
    }
    mat.onBeforeCompile(shader);
    assert.equal(shader.uniforms.afStyle.value,styles[i]);
    assert.match(shader.fragmentShader,/agBounce\(enu,N\)/);
    if(i===4){
      assert.doesNotMatch(shader.fragmentShader,/#define AF_FORT/);
      assert.doesNotMatch(shader.fragmentShader,/afFaceSun/);
    }else{
      assert.match(shader.vertexShader,/attribute vec4 wallProfile/);
      assert.match(shader.fragmentShader,/#define AF_FORT/);
      assert.match(shader.fragmentShader,/vec2\(N.z,-N.x\)/);
      assert.match(shader.fragmentShader,/afJoint\(run,w/);
      assert.match(shader.fragmentShader,/afFaceSun=max\(0\.,dot\(nonPerturbedNormal,directLight.direction\)\)/);
      assert.match(shader.fragmentShader,/directLight.color\*=min\(1\.,2\.\*afFaceSun\/afPitSun\)/);
    }
  }
});

test('WebGPU builds the gate, tower, coping and both curtain finishes from real wall meshes',()=>{
  const renderer=new T.WebGPURenderer({canvas:{width:720,height:405,style:{},addEventListener(){}}});
  renderer.backend.device={limits:{maxUniformBufferBindingSize:65536}};
  renderer.hasFeature=renderer.hasCompatibility=()=>false;
  const facing=ring.getObjectByName('Kerameikos:limestone-curtain-0');
  const shelter=root.getObjectByName('long-walls-refugee-shelters').children[0];
  for(const m of [...samples,facing,shelter]){
    const b=renderer.backend.createNodeBuilder(m,renderer);
    b.camera=new T.PerspectiveCamera();
    b.scene=new T.Scene();
    b.build();
    assert.match(b.fragmentShader,/@fragment/);
    assert.equal(b.vertexShader.includes('wallProfile'),!!m.geometry.attributes.wallProfile);
    assert.doesNotMatch(b.vertexShader+b.fragmentShader,/\b(?:undefined|NaN|Infinity)\b/);
  }
});

test('the Kerameikos bed is filled by seeded trimmed masonry, wedges and occasional reused blocks',async()=>{
  const {courseBlocks,stoneBed}=await import('../src/city/kerameikos-stone.js');
  for(const length of [8.22,11.22,58.71,178.32]){
    const blocks=courseBlocks(length,-.43,stoneBed,406);
    assert.deepEqual(blocks,courseBlocks(length,-.43,stoneBed,406));
    let area=0;
    for(const {outline,kind,depth} of blocks){
      assert.ok(depth>0&&depth<.035);
      assert.equal(outline.length===3,kind==='wedge');
      const u=outline.reduce((a,p)=>a+p[0],0)/outline.length;
      const v=outline.reduce((a,p)=>a+p[1],0)/outline.length;
      for(let i=0;i<outline.length;i++){
        const [x,y]=outline[i],[X,Y]=outline[(i+1)%outline.length];
        const triangle=((X-x)*(v-y)-(Y-y)*(u-x))/2;
        assert.ok(triangle>0,'inverted face');
        area+=triangle;
      }
    }
    assert.ok(Math.abs(area-length*(stoneBed+.43))<1e-8);
  }
});

test('Kerameikos facings follow the gate footings and court returns, leaving the upper wall clear',async()=>{
  const {stoneBed}=await import('../src/city/kerameikos-stone.js');
  const {THEMISTOCLEAN_WALL_RING:pts,gatePlan,gateCourt}=await import('../src/city/athens_master_plan.js');
  const sections=ring.children.filter(m=>m.name.startsWith('Kerameikos:limestone-'));
  assert.equal(sections.length,5);
  let triangles=0;
  for(const m of sections){
    const {limestone,wedge,poros}=m.userData.masonry;
    assert.ok(limestone>wedge&&wedge>0&&poros>0);
    const {position:p,normal:n,color}=m.geometry.attributes;
    triangles+=m.geometry.index.count/3;
    assert.equal(color.count,p.count);
    assert.equal(m.geometry.attributes.uv.count,p.count);
    assert.equal(m.material.vertexColors,true);
    assert.equal(m.material.name,'stone:limestone');
    assert.ok(n.array.every(Number.isFinite));
    const name=m.name.split('-').at(-1);
    let check,facing=0;
    if(m.name.includes('plinths')){
      const gate=HISTORIC_GATES.find(g=>g.id===name);
      const {tw,td,offset}=gatePlan(gate);
      const [x,z]=pts[gate.idx],[a,b]=pts[(gate.idx+1)%pts.length];
      const length=Math.hypot(a-x,b-z),tx=(a-x)/length,tz=(b-z)/length;
      const court=gateCourt(gate);
      const returns=court.map(({a,b,width})=>{
        const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
        const start=court.some(s=>s.b===a) ? .76 : .036;
        const end=court.some(s=>s.a===b) ? .76 : .036;
        return (X,Z)=>{
          const u=((X-a[0])*dx+(Z-a[1])*dz)/len;
          const d=Math.abs((X-a[0])*dz-(Z-a[1])*dx)/len;
          return u>=-start&&u<=len+end&&d<=width*.5+.011;
        };
      });
      check=(X,Z,Y)=>{
        if(Math.abs(Math.abs((X-x)*tx+(Z-z)*tz)-offset)<=tw/2+.811&&
           Math.abs((X-x)*tz-(Z-z)*tx)<=td/2+.811)return true;
        const rise=Y-heightAt(X,Z);
        facing++;
        return rise>-.49&&rise<1.45&&returns.some(inside=>inside(X,Z));
      };
    }else{
      const i=Number(name),[x,z]=pts[i],[a,b]=pts[(i+1)%pts.length];
      const len=Math.hypot(a-x,b-z);
      check=(X,Z)=>Math.abs((X-x)*(b-z)-(Z-z)*(a-x))/len<=1.891;
    }
    for(let j=0;j<p.count;j++)assert.ok(check(p.getX(j),p.getZ(j),p.getY(j)),m.name);
    if(m.name.includes('plinths'))assert.ok(facing>1000);
  }
  assert.ok(triangles<60000);
  assert.ok(stoneBed>1.70&&stoneBed<2);
  assert.equal(root.getObjectByName('long-wall-north').children.some(m=>m.name.startsWith('Kerameikos:')),false);
});

test('a sloping gallery bears the deck at the joists, dresses the rim and keeps the cap rolls raised',async()=>{
  const {galleryFinish,beamSpacing}=await import('../src/city/kerameikos-walk.js');
  const stations=[0,1,2].map(i=>({x:3+i*3.2,y:66+.27*i,z:-4-2.4*i,d:10+4*i}));
  const top=10.64;
  const finish=galleryFinish(stations,1.6,top,[]);
  finish.saddle(14,1.98,-1.36,2.78);
  const {timber,tiles,stone}=finish.finish();
  function profile(g){
    const {position:p,normal:n,uv}=g.attributes;
    assert.equal(p.count,n.count);assert.equal(uv.count,p.count);
    assert.ok(p.array.every(Number.isFinite));
    return Array.from({length:p.count},(_,i)=>{
      const x=p.getX(i)-3,z=p.getZ(i)+4,s=.8*x-.6*z;
      return {s,v:.6*x+.8*z,h:p.getY(i)-66-.27*s/4-top};
    });
  }
  const boards=profile(timber);
  assert.ok(boards.every(({h,v})=>h>-.25&&h<-.15&&v>1.58&&v<2.73));
  for(const x of [beamSpacing,beamSpacing*2]){
    assert.ok(boards.some(p=>Math.abs(p.s-x+.006)<.001));
    assert.ok(boards.some(p=>Math.abs(p.s-x-.006)<.001));
  }
  assert.ok(profile(stone).every(({h,v})=>v>1.17&&v<1.73&&h<.45&&h>.30));
  const clay=profile(tiles);
  assert.ok(clay.every(p=>Math.abs(p.s-4)<1.15&&Math.abs(p.v+1.36)<.56));
  assert.ok(Math.abs(Math.max(...clay.map(p=>p.h))-3.12)<.001);
});

test('the interior wall study has eye-height clearance on the actual gallery',async()=>{
  const {SHOTS}=await import('../tools/city-views.mjs');
  const {posXZ:[x,z],dy}=SHOTS.find(s=>s.id===42);
  const eye=new T.Vector3(x,heightAt(x,z)+dy,z);
  const down=new T.Raycaster(eye,new T.Vector3(0,-1,0),0,2.1);
  ring.updateMatrixWorld(true);
  const hits=down.intersectObject(ring,true);
  assert.ok(hits.length);
  assert.match(hits[0].object.material.name,/timber/);
  assert.ok(hits[0].distance>1.45&&hits[0].distance<1.96,hits[0].distance);
});

test('curtain visibility keeps the gateways open and rejects only objects behind opaque brick',async()=>{
  const {SHOTS}=await import('../tools/city-views.mjs');
  const {streetPanels}=await import('../src/core/gl-street-walls.js');
  const {sectionGeometry}=await import('../src/core/gl-sections.js');
  const root=new T.Group(),source=samples[1];
  const wall=new T.Mesh(source.geometry,source.material.clone());
  wall.name=source.name;
  root.add(wall);
  const pass=streetPanels(root);
  const cells=sectionGeometry(wall.geometry,32).map(g=>new T.Mesh(g,wall.material));
  const ray=new T.Raycaster(),sphere=new T.Sphere(),centre=sphere.center;
  const eye=new T.PerspectiveCamera(48,16/9,.12,20000);
  let count=0;
  for(const id of [41,43,45,46,47,48,57,59]){
    const {posXZ:[x,z],dy,targetXZ:[a,b],tdy,fov}=SHOTS.find(s=>s.id===id);
    eye.position.set(x,heightAt(x,z)+dy,z);
    eye.lookAt(a,heightAt(a,b)+tdy,b);
    eye.fov=fov;
    eye.updateProjectionMatrix();
    eye.updateMatrixWorld();
    pass.begin(eye);
    for(let i=-18;i<=18;i++)for(let j=-8;j<=8;j++){
      ray.setFromCamera({x:i/18,y:j/10},eye);
      const hit=ray.intersectObjects(cells,false)[0];
      for(const d of [62,160,470]){
        ray.ray.at(d,centre);
        sphere.radius=.007*d;
        if(!pass.occluded(sphere,root.matrixWorld))continue;
        assert.ok(hit&&hit.distance<d-sphere.radius,'visible opening on '+id+' at '+[i,j,d]);
        count++;
      }
    }
  }
  assert.ok(count>500);
});

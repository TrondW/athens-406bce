import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {shorePlan} from '../src/world/ilissos-shore.js';
import {Group,Matrix4,Raycaster,Vector3} from 'three/webgpu';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {buildIlissosTemple} from '../src/world/athens_monuments.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks,streamBankSections} from '../src/city/athens_roads.js';
import {sanctuaryStairs} from '../src/city/agrai-ascent.js';
import {agoraSurface} from '../src/city/procession-dressing.js';
import {cartPath,sampleRoadAt,seatMovingCart,tireRadius} from '../src/living/cart-motion.js';
import {CART_ROUTES,HALF_TRACK} from '../src/city/cart-routes.js';
import {agraiCrossing,agraiAbutment,ilissosCrossings} from '../src/city/agrai.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {partitionStreets,sectionBounds} from '../src/core/gl-sections.js';

let roads,plan,walk,temple;
const world=new AthensCollisionWorld();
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
    temple=buildIlissosTemple();
    temple.updateMatrixWorld(true);
    plan=agraiCrossing(heightAt);
    walk=buildAthensCrowds(null,{roads,monuments:temple},{people:false}).walkableHeightAt;
    world.populateMonumentsAndProps();
    world.populateFortificationWalls();
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

test('the sanctuary road, its steps and both traffic lanes skirt the Ilissos temple',()=>{
  const road=ANCIENT_ROADS.find(r=>r.id==='olympieion_road');
  const {lane}=CART_ROUTES.find(r=>r.roadId===road.id);
  const point=new Vector3(),inverse=temple.matrixWorld.clone().invert();
  for(const name of ['road-olympieion_road','athens-steep-road-stairs-mesh']){
    const mesh=roads.getObjectByName(name);
    const toTemple=new Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
    const vertices=mesh.geometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
      point.fromBufferAttribute(vertices,i).applyMatrix4(toTemple);
      const front=point.z>0&&Math.abs(point.x)<2.8?13:8.4;
      assert.ok(Math.abs(point.x)>5||Math.abs(point.z)>front,name);
    }
  }
  // Sample the same ground a walker uses, including the temple platform.
  // The former straight route jumped 2.3 m at its back wall.
  for(const offset of [-lane,0,lane])for(let i=1;i<road.pts.length;i++){
    const [a,b]=road.pts[i-1],[c,d]=road.pts[i];
    const dx=c-a,dz=d-b,len=Math.hypot(dx,dz),n=Math.ceil(len/.08);
    let last;
    for(let j=0;j<=n;j++){
      const x=a+dx*j/n-dz/len*offset,z=b+dz*j/n+dx/len*offset;
      if(x<735||x>828)continue;
      const h=walk(x,z);
      assert.equal(world.resolveCapsule(x,z,h).hitCount,0);
      if(last!==undefined)assert.ok(Math.abs(h-last)<.21);
      last=h;
    }
  }
});

test('sanctuary stairs clear the road surface and leave both wheel tracks on gravel',()=>{
  const road=ANCIENT_ROADS.find(r=>r.id==='olympieion_road');
  const {lane}=CART_ROUTES.find(r=>r.roadId===road.id);
  const surface=id=>agoraSurface(roads,atticaGround,['road-'+id,'athens-stone-road-curbs','athens-road-moss-verges']);
  const floor=surface(road.id),lower=surface('delphinion_road');
  const audit={steps:0,flights:0,minTread:Infinity,minRiser:Infinity,maxTread:0,maxRiser:0};
  const runs=[road,ANCIENT_ROADS.find(r=>r.id==='delphinion_road')].flatMap(r=>sanctuaryStairs(roads,r,audit).map(g=>[g,r===road?floor:lower]));
  assert.equal(audit.flights,4);
  assert.ok(audit.steps>90&&audit.minTread>.31);
  assert.ok(audit.minRiser>=.17&&audit.maxRiser<=.20);
  for(const [g,floor] of runs){
    const {position:p,normal}=g.attributes;
    const at=i=>new Vector3().fromBufferAttribute(p,i);
    // Each dressed stone contributes a top and four bevelled sides.
    for(let i=0;i<p.count;i+=54){
      assert.ok(normal.getY(i)>.99);
      for(const a of [.006,.5,.994])for(const b of [.01,.5,.99]){
        const {x,y,z}=at(i).lerp(at(i+1),a).lerp(at(i+5).lerp(at(i+2),a),b);
        const lift=y-floor(x,z);
        assert.ok(lift>0&&lift<.21,'tread contact at '+[x,z,lift]);
        assert.ok(Math.abs(walk(x,z)-y)<.015,'footing at '+[x,z]);
      }
    }
  }
  for(const offset of [-1.6,-.85,0,lane-HALF_TRACK,lane,lane+HALF_TRACK]){
    for(let i=2;i<=9;i++){
      const [x,z]=road.pts[i-1],[u,v]=road.pts[i];
      const len=Math.hypot(u-x,v-z),tx=(u-x)/len,tz=(v-z)/len;
      let last;
      for(let s=i===3?len-8:0;s<len;s+=.045){
        const a=x+s*tx-tz*offset,b=z+s*tz+tx*offset,y=walk(a,b);
        if(last!==undefined)assert.ok(Math.abs(y-last)<(offset<0?.21:.06),'rise at '+[a,b]);
        last=y;
      }
    }
  }
});

test('both wheel rims stay on the road around the sanctuary ascent and Olympieion descent',()=>{
  const road=ANCIENT_ROADS.find(r=>r.id==='olympieion_road');
  const {lane}=CART_ROUTES.find(r=>r.roadId===road.id);
  const path=cartPath(road),cart=new Group(),point=new Vector3();
  for(const dir of [-1,1])for(const [start,end] of [[231,265],[614,680]]){
    const last=new Map();
    for(let s=start;s<end;s+=.055){
      const {x,z,tx,tz}=sampleRoadAt(path,s/path.total);
      seatMovingCart(cart,x-tz*lane,z+tx*lane,dir*tx,dir*tz,walk);
      cart.updateMatrix();
      for(const w of [-HALF_TRACK,HALF_TRACK]){
        point.set(w,.56,.05).applyMatrix4(cart.matrix);
        if(last.has(w))assert.ok(last.get(w).distanceTo(point)<.094,'wheel jump at '+s);
        last.set(w,point.clone());
        let low=Infinity;
        for(let j=-8;j<=8;j++){
          const a=j*.1;
          point.set(w,.56-tireRadius*Math.cos(a),.05+tireRadius*Math.sin(a)).applyMatrix4(cart.matrix);
          low=Math.min(low,point.y-walk(point.x,point.z,'wheel'));
        }
        assert.ok(low>-.02&&low<.01,'wheel clearance '+low+' at '+s);
      }
    }
  }
});

function surface(name,u,v){
  const [x,z]=plan.point(u,v);
  const ray=new Raycaster(new Vector3(x,plan.y+4,z),new Vector3(0,-1,0));
  return ray.intersectObject(roads.getObjectByName(name))[0].point.y;
}

test('timber joists meet the stone seats above the channel',()=>{
  for(const u of [-1.12,-.56,0,.56,1.12]){
    for(const side of [-1,1]){
      const v=side*(plan.span-.22);
      const timber=surface('agrai:trestle',u,v);
      assert.ok(Math.abs(timber-(plan.y-.095))<.001);
      assert.ok(Math.abs(timber-surface('agrai:abutments',u,v)-.272)<.013);
    }
    for(let i=-10;i<=10;i++){
      const v=i*plan.bank*.095;
      const deck=surface('agrai:deck',u,v);
      assert.ok(deck-surface('stream-ilissos',u,v)>.5);
      assert.ok(Math.abs(deck-plan.y)<.016);
    }
  }
});

test('both staircases and the full span are passable with solid edges',()=>{
  for(const u of [-.74,-.22,0,.22,.74]){
    let last;
    for(let i=-325;i<=325;i++){
      const v=i*.04,p=plan.point(u,v),feet=walk(...p);
      if(last!==undefined)assert.ok(Math.abs(feet-last)<.19,'rise at '+[u,v]);
      last=feet;
      if(Math.abs(v)<plan.span)assert.ok(Math.abs(feet-plan.y)<.016);
      if(Math.abs(i)===325)assert.ok(Math.abs(feet-heightAt(...p))<.015);
      assert.equal(world.resolveCapsule(...p,feet).hitTag,null);
    }
  }
  for(const u of [-1.15,1.15])for(const v of [-plan.span-.65,0,plan.span+.65]){
    const p=plan.point(u,v),feet=walk(...p);
    assert.equal(world.resolveCapsule(...p,feet).hitTag,v?'bridge:agrai-step':'bridge:agrai-handrail');
  }
});

test('the abutments stay free of boulders and reed clumps',()=>{
  for(const {x,z,r} of streamBankSections().boulderPlaced)assert.ok(!agraiAbutment(x,z,r));
  const reeds=roads.getObjectByName('athens-riparian-reeds'),pose=new Matrix4();
  for(let i=0;i<reeds.count;i++){
    reeds.getMatrixAt(i,pose);
    assert.ok(!agraiAbutment(pose.elements[12],pose.elements[14],.46));
  }
});

test('the Ilissos flows downhill on level cross sections above the actual riverbed',()=>{
  const p=roads.getObjectByName('stream-ilissos').geometry.attributes.position;
  assert.ok(p.count>1200);
  for(let i=0;i<p.count;i+=2){
    assert.equal(p.getY(i),p.getY(i+1));
    if(i)assert.ok(p.getY(i)<p.getY(i-2));
    if(i+2===p.count)continue;
    // Use both triangles, including the diagonal. A grade check only
    // at the two banks misses high spots in the middle of the channel.
    for(let j=0;j<4;j++)for(let k=0;k<=16;k++){
      const t=j/4,u=k/16;
      const sample=f=>t+u<=1?f(i)*(1-t-u)+f(i+1)*u+f(i+2)*t:
        f(i+1)*(1-t)+f(i+2)*(1-u)+f(i+3)*(t+u-1);
      const x=sample(q=>p.getX(q)),z=sample(q=>p.getZ(q));
      const h=sample(q=>p.getY(q));
      assert.ok(h>atticaGround(x,z),'exposed bed at '+[x,z]);
    }
  }
});

test('the Itonian and sanctuary roads carry both lanes over the open river',()=>{
  const decks=roads.getObjectByName('ilissos-road-decks');
  const water=roads.getObjectByName('stream-ilissos');
  const down=new Raycaster(undefined,new Vector3(0,-1,0));
  const up=new Raycaster(undefined,new Vector3(0,1,0));
  assert.ok(decks.userData.walkable&&decks.material.map&&decks.material.normalMap);
  assert.equal(ilissosCrossings.length,2);
  for(const {road,point,skew,bank,ramps} of ilissosCrossings){
    const route=ANCIENT_ROADS.find(r=>r.id===road);
    const end=bank+.9;
    for(const lane of [-2.6,-1.6,0,1.6,2.6]){
      let last;
      for(let i=-Math.ceil((ramps[0]+end+1)*20);i<=(ramps[1]+end+1)*20;i++){
        const v=.05*i,[x,z]=point(lane*Math.hypot(1,skew)+skew*v,v);
        const y=walk(x,z);
        assert.ok(distToPolylineWithTangent(x,z,route.pts).dist<route.width/2);
        assert.equal(world.resolveCapsule(x,z,y).hitCount,0);
        if(last!==undefined)assert.ok(Math.abs(y-last)<.05,'step at '+[road,lane,v]);
        last=y;
        if(i%5||Math.abs(v)>bank-.15)continue;
        down.ray.origin.set(x,y+2,z);
        const floor=down.intersectObject(decks)[0].point.y;
        assert.ok(Math.abs(y-floor)<.02);
        up.ray.origin.copy(down.intersectObject(water)[0].point);
        assert.ok(up.intersectObject(decks)[0].distance>.55);
      }
    }
  }
});

test('arching sedges leave room for the limestone on both banks',()=>{
  const stones=streamBankSections().boulderPlaced.filter(b=>b.z>0&&b.x>470&&b.x<670);
  const tufts=shorePlan(atticaGround).flatMap(cell=>cell.tufts);
  assert.ok(stones.length>120);
  assert.equal(tufts.length,892);
  for(const {x,z,size} of tufts){
    // A third of the spread remains low enough to enter a stone at
    // the base of the fan even when the root itself clears the face.
    for(const b of stones)assert.ok(Math.hypot(x-b.x,z-b.z)>b.r+size/3,'stone at '+[x,z]);
  }
});

test('the sedge ribbons start in the bank and carry summer colour to the tips',()=>{
  const reeds=roads.getObjectByName('athens-riparian-reeds');
  const mesh=reeds.geometry,{position:p,uv,color}=mesh.attributes;
  const mat=createGLFinishes().convert(reeds.material,reeds);
  assert.ok(mat.vertexColors);
  assert.equal(mat.userData.glFinish,'leaf');
  assert.equal(p.count,color.count);
  assert.ok(mesh.index.count/3<=120);
  const pose=new Matrix4(),v=new Vector3(),tips=new Set();
  for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(mesh.attributes.normal,j);
    assert.ok(v.y>.6&&Math.abs(v.length()-1)<1e-6);
  }
  for(let i=0;i<reeds.count;i++){
    reeds.getMatrixAt(i,pose);
    for(let j=0;j<p.count;j++){
      const t=uv.getY(j);
      if(t!==0&&t!==1)continue;
      v.fromBufferAttribute(p,j).applyMatrix4(pose);
      const lift=v.y-atticaGround(v.x,v.z);
      if(t===0)assert.ok(lift<-.01);
      else {
        assert.ok(lift>0);
        tips.add(color.getX(j));
      }
    }
  }
  assert.ok(tips.size>=12);
});

test('bank visibility bounds contain every triangle, including the split Ilissos reach',()=>{
  const bank=roads.getObjectByName('athens-stream-embankments');
  const copy=bank.clone(false),point=new Vector3();
  const gl=createGLFinishes();
  let expected=0,checked=0;
  for(const m of bank.children){
    if(m.isInstancedMesh||m.geometry.userData.dressedBank){
      assert.equal(m.userData.occlusionTriangles,undefined);
      continue;
    }
    const {color,position}=m.geometry.attributes;
    assert.ok(gl.convert(m.material,m).vertexColors);
    assert.equal(color.count,position.count);
    assert.ok(color.normalized&&color.array instanceof Uint8Array);
    assert.ok(m.userData.occlusionTriangles>0);
    copy.add(m.clone(false));
    expected+=m.geometry.attributes.position.count;
  }
  partitionStreets(copy);
  assert.ok(copy.children.some(m=>m.geometry.index));
  for(const m of copy.children){
    const g=m.geometry,p=g.attributes.position,index=g.index,n=index?.count??p.count;
    const span=m.userData.occlusionTriangles;
    const parts=sectionBounds(g,span);
    if(n>span*3)assert.ok(parts.length>1);
    for(let i=0;i<n;i++){
      const sphere=parts.length?parts[Math.floor(i/(3*span))]:g.boundingSphere;
      point.fromBufferAttribute(p,index?index.getX(i):i);
      assert.ok(sphere.distanceToPoint(point)<1e-6);
      checked++;
    }
  }
  assert.equal(checked,expected);
});

test('the gravel edges and smooth boulders meet both ends of the valley',()=>{
  let edges=0,rocks=0;
  for(const mesh of roads.getObjectsByProperty('name','ilissos-gravel-margin')){
    const p=mesh.geometry.attributes.position;
    for(let i=5;i<p.count;i+=6){
      const x=p.getX(i),z=p.getZ(i);
      if(Math.max(x,z)<1135)continue;
      assert.ok(Math.abs(p.getY(i)-atticaGround(x,z)+.073)<.001);
      edges++;
    }
  }
  const bank=roads.getObjectByName('athens-stream-embankments');
  for(const m of bank.children){
    const g=m.geometry;
    if(m.isInstancedMesh||g.userData.dressedBank)continue;
    const {position:p,normal:n}=g.attributes;
    if(Math.max(p.getX(0),p.getZ(0))<1000)continue;
    const v=new Vector3();
    for(let i=0;i<p.count;i+=540){
      let low=Infinity,high=-Infinity;
      const smooth=new Map();
      for(let j=i;j<i+540;j++){
        const key=v.fromBufferAttribute(p,j).toArray().join();
        const y=v.y-atticaGround(v.x,v.z);
        low=Math.min(low,y);
        high=Math.max(high,y);
        v.fromBufferAttribute(n,j);
        if(smooth.has(key))assert.ok(smooth.get(key).dot(v)>.999);
        else smooth.set(key,v.clone());
      }
      assert.ok(low<0&&high>0);
      rocks++;
    }
  }
  assert.ok(rocks>80&&edges>100);
});

test('gravel covers the full channel width at all four transitions to the outer basin',()=>{
  const bars=roads.getObjectsByProperty('name','river-gravel-bar');
  assert.equal(bars.length,4);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  function height(x,z){
    ray.ray.origin.set(x,200,z);
    return ray.intersectObjects(bars,false)[0]?.point.y;
  }
  for(const [name,start] of [['ilissos',true],['ilissos',false],['eridanos-east',true],['eridanos-west',false]]){
    const g=roads.getObjectByName('stream-'+name).geometry;
    const p=g.attributes.position;
    const at=i=>new Vector3().fromBufferAttribute(p,i);
    const a=at(start?0:p.count-(g.index?2:4));
    const b=at(start?1:p.count-(g.index?1:2));
    for(let k=0;k<=96;k++){
      const {x,y,z}=a.clone().lerp(b,k/96);
      const h=height(x,z);
      assert.ok(h-y>.055&&h-y<.36);
      if(k>=18&&k<=78)assert.ok(Math.abs(walk(x,z)-h)<.04);
    }
  }
  const pose=new Matrix4(),v=new Vector3();
  for(const mesh of roads.getObjectsByProperty('name','bar-sedges')){
    const {position:p,uv}=mesh.geometry.attributes;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,pose);
      for(let j=0;j<p.count;j++){
        const t=uv.getY(j);
        if(t!==0&&t!==1)continue;
        v.fromBufferAttribute(p,j).applyMatrix4(pose);
        const floor=Math.max(atticaGround(v.x,v.z),height(v.x,v.z)??-Infinity);
        assert.ok(t===0?v.y<floor:v.y>floor);
      }
    }
  }
});

test('footfalls rise to the gravel bars and carts stay clear of the river bend',()=>{
  const carts=ANCIENT_ROADS.filter(r=>CART_ROUTES.some(route=>route.roadId===r.id));
  const clear=(x,z)=>carts.every(r=>distToPolylineWithTangent(x,z,r.pts).dist>r.width*.5+10);
  assert.ok(clear(plan.x,plan.z));
  let checked=0;
  for(const mesh of roads.getObjectsByProperty('name','ilissos-gravel-margin')){
    const p=mesh.geometry.attributes.position;
    for(let i=3;i<p.count;i+=24){
      const x=p.getX(i),z=p.getZ(i);
      if(x<482||x>626)continue;
      assert.ok(clear(x,z));
      assert.ok(Math.abs(walk(x,z)-p.getY(i))<.025);
      const dx=x-p.getX(i-3),dz=z-p.getZ(i-3),stride=.04/Math.hypot(dx,dz);
      let last;
      for(let j=-60;j<=65;j++){
        const feet=walk(x+j*dx*stride,z+j*dz*stride);
        if(last!==undefined)assert.ok(Math.abs(feet-last)<.12,'shore at '+[x,z,j]);
        last=feet;
      }
      checked++;
    }
  }
  assert.ok(checked>80);
});

test('the GL gravel changes from damp shingle to matte soil without a second draw',()=>{
  const mesh=roads.getObjectByName('ilissos-gravel-margin');
  const mat=createGLFinishes().convert(mesh.material,mesh);
  const ramp=mat.roughnessMap;
  assert.equal(ramp.channel,1);
  const {position,uv1,color}=mesh.geometry.attributes;
  assert.ok(mat.vertexColors&&mat.alphaHash&&!mat.transparent);
  assert.equal(color.itemSize,4);
  assert.equal(uv1.count,position.count);
  const roughness=i=>{
    const j=Math.floor(uv1.getX(i)*ramp.image.width);
    return ramp.image.data[4*j+1]*mat.roughness/255;
  };
  for(let i=0;i<position.count;i+=6){
    assert.equal(color.getW(i+3),1);
    assert.ok(color.getW(i+4)>0&&color.getW(i+4)<.5);
    assert.equal(color.getW(i+5),0);
    assert.ok(roughness(i+1)<.65);
    assert.ok(roughness(i+4)>.89);
    for(let k=1;k<6;k++)assert.ok(roughness(i+k)>roughness(i+k-1));
  }
});

test('bank sedges grow through the gravel without floating above the dry soil',()=>{
  const banks=roads.getObjectsByProperty('name','ilissos-gravel-margin');
  const pose=new Matrix4(),point=new Vector3(),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  let clumps=0;
  for(const mesh of roads.getObjectsByProperty('name','ilissos-bank-sedges')){
    const {position,uv}=mesh.geometry.attributes;
    assert.ok(mesh.userData.filteredTrees&&!mesh.castShadow);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,pose);
      const [x,,z]=pose.elements.slice(12,15);
      assert.ok(!agraiAbutment(x,z,.26)&&Math.abs(x-560.12)>3.5);
      clumps++;
      for(let j=0;j<position.count;j++){
        const t=uv.getY(j);
        if(t!==0&&t!==1)continue;
        point.fromBufferAttribute(position,j).applyMatrix4(pose);
        const soil=atticaGround(point.x,point.z);
        if(t===0)assert.ok(point.y<soil);
        else if(i%13===0){
          ray.ray.origin.set(point.x,200,point.z);
          const top=ray.intersectObjects(banks,false)[0]?.point.y??-Infinity;
          assert.ok(point.y>Math.max(soil,top));
        }
      }
    }
  }
  assert.ok(clumps>150&&clumps<440);
});

test('water-worn stones share a rounded crown and darken into the bank',()=>{
  const bars=roads.getObjectsByProperty('name','ilissos-wet-shingle');
  assert.ok(bars.length>1);
  let triangles=0;
  for(const bar of bars){
    assert.equal(bar.geometry,bars[0].geometry);
    assert.ok(bar.userData.staticPlacements&&bar.instanceColor);
    triangles+=bar.count*bar.geometry.index.count/3;
  }
  assert.ok(triangles<100000);
  const {geometry,material}=bars[0];
  const mat=createGLFinishes().convert(material,bars[0]);
  assert.ok(mat.vertexColors&&mat.roughness<.7);
  const {position:p,color,normal}=geometry.attributes;
  assert.equal(p.count,color.count);
  for(let i=0;i<p.count-1;i+=3){
    assert.ok(p.getY(i)<0&&p.getY(i+1)>0&&p.getY(i+2)>p.getY(i+1));
    assert.ok(color.getX(i)<color.getX(i+1));
    assert.ok(normal.getY(i+2)>.38);
  }
  assert.ok(normal.getY(p.count-1)>.94);
});

test('the stepping stones follow both sides of the sloping Ilissos ribbon and remain passable',()=>{
  const ford=roads.getObjectByName('phaedrus-ilissos-stepping-stones');
  const water=roads.getObjectByName('stream-ilissos');
  assert.equal(ford.parent.name,'athens-stream-bridges');
  assert.ok(ford.material.map&&ford.material.normalMap&&ford.material.vertexColors);
  const g=ford.geometry;
  assert.ok(g.index.count/3<3000);
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),p=g.attributes.position;
  for(let i=0;i<g.index.count;i+=3){
    a.fromBufferAttribute(p,g.index.getX(i));
    b.fromBufferAttribute(p,g.index.getX(i+1));
    c.fromBufferAttribute(p,g.index.getX(i+2));
    assert.ok(b.sub(a).cross(c.sub(a)).y>0);
  }
  const [[x1,z1],[x0,z0]]=ANCIENT_STREAMS.ilissos.pts.slice(2,4);
  const slope=(z1-z0)/(x1-x0),centre=560.12,along=1/Math.hypot(1,slope);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const u of [-.12,0,.12]){
    let last;
    for(let i=-220;i<=220;i++){
      const v=i*.025;
      const x=centre+along*(u-slope*v),z=z0+slope*(centre-x0)+along*(u*slope+v);
      const feet=walk(x,z);
      if(last!==undefined)assert.ok(Math.abs(feet-last)<.09,'step at '+[x,z]);
      last=feet;
      if(Math.abs(v)>3.46)continue;
      ray.ray.origin.set(x,80,z);
      const level=ray.intersectObject(water)[0].point.y;
      const tread=ray.intersectObject(ford)[0].point.y;
      assert.ok(feet-level>-.027&&feet-level<.088);
      assert.ok(tread-level>-.026&&tread-level<.08);
      if(Math.abs(v/.69-Math.round(v/.69))<.02){
        assert.ok(tread-level>.025);
        assert.ok(Math.abs(feet-tread)<.018);
      }
    }
  }
});

test('the timber keeps its PBR maps within five draws for the bridge',()=>{
  const deck=roads.getObjectByName('agrai:deck');
  const mat=createGLFinishes().convert(deck.material,deck);
  assert.ok(mat.map&&mat.normalMap&&mat.roughnessMap);
  let triangles=0,draws=0;
  for(const name of ['agrai:walk','agrai:frame']){
    roads.getObjectByName(name).traverse(m=>{
      if(!m.isMesh)return;
      draws++;
      const geo=m.geometry;
      triangles+=(geo.index?.count??geo.attributes.position.count)/3;
      assert.equal(geo.attributes.uv.count,geo.attributes.position.count);
      assert.equal(!!m.userData.walkable,name==='agrai:walk');
    });
  }
  assert.equal(draws,5);
  assert.ok(triangles<10500);
});

test('each Agrai board has its own lengthwise grain and the braces retain a usable texture chart',()=>{
  let boards=0;
  for(const name of ['agrai:deck','agrai:trestle']){
    const {attributes:{position:p,uv},index}=roads.getObjectByName(name).geometry;
    for(let i=0;i<index.count;i+=3){
      const [a,b,c]=[0,1,2].map(k=>index.getX(i+k));
      const du=k=>uv.getX(k)-uv.getX(a),dv=k=>uv.getY(k)-uv.getY(a);
      assert.ok(Math.abs(du(b)*dv(c)-du(c)*dv(b))>1e-8);
      if(name!=='agrai:deck'||[a,b,c].some(k=>p.getY(k)<-.0001))continue;
      for(const k of [b,c]){
        assert.ok(Math.abs(dv(k)-.61*(p.getX(k)-p.getX(a)))<1e-5);
        assert.ok(Math.abs(du(k)-.76*(p.getZ(k)-p.getZ(a)))<1e-5);
      }
      boards++;
    }
  }
  assert.equal(boards,72);
});

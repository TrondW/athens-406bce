import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Mesh,PerspectiveCamera,PlaneGeometry,Raycaster,Triangle,Vector3} from 'three';
import {buildPericleanTheatreOfDionysus,getTheatreTierLayout} from '../src/world/athens_monuments.js';
import {buildDionysosAuditorium} from '../src/arch/dionysos-auditorium.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {standable} from '../src/world/ground.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {FloatingOrigin} from '../src/geo/enu.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {classifyFinish,createGLFinishes} from '../src/materials/gl-finish.js';
import {selectLocation} from '../tools/city-scenes.mjs';
import {SHOTS} from '../tools/city-views.mjs';

let theatre,walk,ground;
const world=new AthensCollisionWorld(),plan=getTheatreTierLayout();
const at=(x,z)=>theatre.localToWorld(new Vector3(x,0,z));
const point=(a,r,u=0)=>at(Math.cos(a)*r+u*Math.sin(a),
  plan.bowlCenterZ-Math.sin(a)*r+u*Math.cos(a));
const level=p=>walk(p.x,p.z)-p.y;
const hit=(p,y)=>world.resolveCapsule(p.x,p.z,p.y+y).hitTag;

before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    theatre=buildPericleanTheatreOfDionysus();
    theatre.updateMatrixWorld(true);
    world.populateMonumentsAndProps();
    walk=buildAthensCrowds(null,{monuments:theatre},{people:false}).walkableHeightAt;
    ground=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  }finally{
    for(const [key,value] of Object.entries({fetch,document,Image})){
      if(value===undefined)delete globalThis[key];
      else globalThis[key]=value;
    }
  }
});

test('all five aisles climb from the orchestra to the final row with no hidden steps',()=>{
  for(const [i,a] of plan.axes.entries()){
    for(const u of [-.55,-.3,-.015,0,.015,.3,.55]){
      const end=plan.rows.at(-1).rInner;
      const stop=i%2 ? end-Math.abs(u)*Math.tan(plan.half) : end*plan.cos;
      let previous=plan.orchestraY;
      for(let r=9;r<stop;r+=.065){
        const p=point(a,r,u),y=level(p);
        assert.ok(y>previous-.01 && y<previous+.215,'aisle '+i+' at '+r+' m');
        assert.ok(y+p.y-ground(p.x,p.z)>.02);
        assert.equal(hit(p,y),null);
        previous=y;
      }
      assert.ok(Math.abs(previous-plan.rimY)<.01);
    }
  }
});

test('the crosswalk continues across all six blocks and meets the wing rails',()=>{
  for(let k=0;k<=500;k++){
    const a=plan.aStart+k/500*plan.tierSpan;
    const p=point(a,plan.diazoma.rMid+plan.curvOff(a,8));
    assert.ok(Math.abs(level(p)-plan.diazoma.yFloor)<.01);
    assert.equal(hit(p,plan.diazoma.yFloor),null);
  }
  for(const rail of plan.rails)
    assert.equal(hit(at(rail.x,rail.z),(rail.from+rail.to)/2-.91),'monument:theatre-rail');
});

test('optional spectator positions land on the actual straight seats in every row',()=>{
  for(const row of plan.tiers)for(const f of [.08,.23,.41,.59,.77,.92]){
    const a=plan.aStart+f*plan.tierSpan;
    const p=point(a,row.rMid+plan.curvOff(a,row.idx)-.26);
    assert.ok(Math.abs(level(p)-row.seatTopY)<.012,'tier '+row.idx+' at '+f);
  }
});

test('the footboards meet their peg heads, joint battens and bearers on both sides of all three banks',()=>{
  const names=['pins','frame','repair'];
  const [pins,frame,repair]=names.map(name=>new Mesh(theatre.getObjectByName('theatre:ikria-'+name).geometry));
  const ray=new Raycaster();
  ray.far=.24;
  for(const a of [plan.axes[0],plan.axes[2],plan.axes[4]]){
    const s=Math.sin(a),c=Math.cos(a);
    for(const row of plan.tiers.slice(1))for(const sign of [-1,1]){
      const x=sign*(plan.halfStair+.09),front=row.rInner*plan.cos;
      const seat=(depth,y)=>new Vector3(x*s+(front+depth)*c,row.seatTopY-y,
        plan.bowlCenterZ+x*c-(front+depth)*s);
      ray.set(seat(-.06,.309),new Vector3(c,0,-s));
      const peg=ray.intersectObject(pins)[0];
      const wood=ray.intersectObjects([frame,repair]);
      assert.ok(Math.abs(peg?.distance-.063)<.0001,'peg stands proud');
      assert.ok(Math.abs(wood[0]?.distance-.066)<.0001,'board receives peg');
      assert.ok(wood.some(hit=>Math.abs(hit.distance-.113)<.0001),'batten enters board');
      ray.set(seat(.091,.4),new Vector3(0,1,0));
      const back=ray.intersectObject(frame);
      assert.ok(back.some(hit=>Math.abs(hit.distance-.007)<.0001),'batten foot');
      assert.ok(back.some(hit=>Math.abs(hit.distance-.198)<.0001),'bearer meets batten');
    }
  }
});

test('a shoulder clears each stair edge and standing figures use the centre tread',()=>{
  const stairs=theatre.getObjectByName('theatre:ikria-stairs');
  const down=new Vector3(0,-1,0);
  for(const tier of plan.tiers){
    for(const axis of plan.axes){
      for(const offset of [-.011,0,.011]){
        const a=axis+offset;
        assert.equal(plan.seatFits(a,tier),false);
        const r=plan.stairRadius(a,tier);
        const previous=plan.rows[tier.idx-1]?.seatTopY??plan.orchestraY;
        const y=previous+(tier.seatTopY-previous)*2/3;
        assert.ok(Math.abs(level(point(a,r))-y)<.01);
        // Test the edges of the sole against the mesh. A 10 cm lookup
        // cell in the footstep cache can straddle the riser.
        for(const toe of [-.11,.11]){
          const foot=point(a,r+toe);
          foot.y+=y+.33;
          const hit=new Raycaster(foot,down,0,.4).intersectObject(stairs)[0];
          assert.ok(Math.abs(hit?.distance-.33)<.01);
        }
      }
    }
    for(let f=.04;f<.97;f+=.007){
      const a=plan.aStart+plan.tierSpan*f;
      if(!plan.seatFits(a,tier))continue;
      const r=tier.rMid+plan.curvOff(a,tier.idx)-.26;
      for(const axis of plan.axes)
        assert.ok(Math.abs(r*Math.sin(a-axis))>=plan.halfStair+.26);
    }
  }
});

class Walker extends StreetWalkerController { _bindEvents() {} }
const rig=()=>new Walker({
  camera:new PerspectiveCamera(),floatingOrigin:new FloatingOrigin(),setViewMode(){},
},{target:new Vector3()},{getWalkableY:walk,collisionWorld:world,showAvatar:false});

test('at film and display rates a walker reaches the back rail via all five flights',()=>{
  for(const hz of [24,60])for(const a of plan.axes){
    const w=rig(),start=point(a,8),end=point(a,plan.rimR);
    w.enterAt(start.x,start.z,Math.atan2(start.x-end.x,start.z-end.z),0);
    w.keys.add('w');
    for(let k=0;k<hz*7;k++){
      w.update(1/hz);
      if(w.lastCollision.hitTag)break;
    }
    assert.equal(w.lastCollision.hitTag,'monument:theatre-rail');
    assert.ok(Math.abs(w._feetY-theatre.position.y-plan.rimY)<.01);
  }
});

test('the auditorium walk starts on the crosswalk with a clear view of the stage',()=>{
  const w=rig();
  w.enterAt(...selectLocation('theatre').views.find(v=>v.id==='auditorium').walk);
  assert.ok(Math.abs(w._feetY-theatre.position.y-plan.diazoma.yFloor)<.01);
  const ray=new Raycaster(w.worldPos,w.lookDir,0,50);
  const first=ray.intersectObject(theatre,true)[0];
  assert.ok(first?.object.name.startsWith('theatre:skene-'),first?.object.name);
  assert.ok(first.distance>20);
});

test('the theatre overview sees the playing floor beyond the skene and frames all three banks',()=>{
  const {posXZ:[x,z],dy,targetXZ:[u,v],tdy,fov}=SHOTS.find(s=>s.id===4);
  const camera=new PerspectiveCamera(fov,16/9,.1,1400);
  camera.position.set(x,heightAt(x,z)+dy,z);
  camera.lookAt(u,heightAt(u,v)+tdy,v);
  camera.updateMatrixWorld();
  for(const a of [-8,0,8])for(const b of [1,4,8,10]){
    const q=at(a,b);
    q.y+=plan.orchestraY;
    const cast=new Raycaster(camera.position,q.sub(camera.position).normalize());
    assert.equal(cast.intersectObject(theatre,true)[0]?.object.name,'theatre:orchestra');
  }
  for(const r of plan.rails){
    const q=at(r.x,r.z);
    q.y+=(r.from+r.to)/2;
    q.project(camera);
    assert.ok(Math.abs(q.x)<.95&&Math.abs(q.y)<.95);
  }
});

test('the polygonal orchestra clears the coarse terrain triangles across its interior',()=>{
  const orchestra=theatre.getObjectByName('theatre:orchestra');
  assert.equal(orchestra.material,theatre.getObjectByName('theatre:skene-earth').material);
  assert.equal(classifyFinish(orchestra.material,orchestra),'earth');
  const g=orchestra.geometry;
  const {position,normal}=g.attributes;
  let faces=0;
  for(let i=0;i<g.index.count;i+=3){
    const ia=g.index.getX(i);
    // The flat orchestra is a fan from the centre. Sloping entrance
    // strips in the same earth batch deliberately sink into the hill.
    if(normal.getY(ia)<.99 || Math.abs(position.getX(ia))>.01)continue;
    const ib=g.index.getX(i+1),ic=g.index.getX(i+2);
    faces++;
    for(let u=0;u<=50;u++)for(let v=0;v<=50-u;v++){
      const mix=f=>(f(ia)*(50-u-v)+f(ib)*u+f(ic)*v)/50;
      const q=at(mix(j=>position.getX(j)),mix(j=>position.getZ(j)));
      assert.ok(q.y+plan.orchestraY-ground(q.x,q.z)>.02);
    }
  }
  assert.equal(faces,8);
  for(const x of [-9,0,9])for(let z=3.4;z<=11;z+=.09){
    const y=level(at(x,z));
    assert.ok(y>.18 && y<.23);
  }
});

test('both side entrances climb onto the orchestra without a lip or a hollow',()=>{
  for(const sign of [-1,1])for(const z of [3.6,4,4.5,5,5.6,6.4,7,7.7,8.5,9.2,10.2]){
    let previous=level(at(sign*10.5,z));
    for(let x=10.5;x<=22.8;x+=.045){
      const p=at(x*sign,z),y=level(p);
      assert.ok(Math.abs(y-previous)<.16,'step at '+x*sign+', '+z);
      assert.ok(p.y+y-ground(p.x,p.z)>-.038,'ground at '+x*sign+', '+z);
      assert.equal(hit(p,y),null);
      previous=y;
    }
  }
});

test('compacted earth follows both entrances and fades without a seam onto the open floor',()=>{
  const floor=theatre.getObjectByName('theatre:orchestra'),stage=theatre.getObjectByName('theatre:skene-earth');
  const gl=createGLFinishes();
  const earth=gl.convert(floor.material,floor);
  assert.ok(earth.vertexColors);
  assert.equal(earth,gl.convert(stage.material,stage));
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  function tint(x,z,mesh=floor){
    ray.ray.origin.copy(at(x,z)).y+=12;
    const {face,barycoord}=ray.intersectObject(mesh)[0];
    return Triangle.getInterpolatedAttribute(mesh.geometry.attributes.color,face.a,face.b,face.c,barycoord,new Vector3());
  }
  const neutral=new Vector3(1,1,1);
  assert.ok(tint(0,plan.bowlCenterZ).distanceTo(neutral)<1e-5);
  for(const sign of [-1,1]){
    for(const [x,z] of [[14,6.1],[16,6.45],[18,7],[20,7.7],[22,8.4]]){
      const track=tint(sign*x,z);
      assert.ok(track.y<tint(sign*x,z-2).y-.09);
      assert.ok(track.y<tint(sign*x,z+2).y-.09);
      assert.ok(track.x>track.z);
    }
    for(const z of [3.95,5.6,8.7]){
      const edge=11.36+.155*(9.1-z)/6;
      assert.ok(tint(sign*(edge-.01),z).distanceTo(tint(sign*(edge+.01),z))<.001);
    }
    for(const x of [7,12,15.6]){
      assert.ok(tint(sign*x,10.49).distanceTo(tint(sign*x,10.54,stage))<.004);
    }
  }
  gl.dispose();
});

test('the earth on both approaches has continuous shading up to the flat orchestra',()=>{
  const {position,normal}=theatre.getObjectByName('theatre:orchestra').geometry.attributes;
  const normals=new Map(),counts=[0,0];
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    if(Math.abs(x)<11.3||normal.getY(i)===0)continue; // keep the vertical cut sharp
    const n=new Vector3().fromBufferAttribute(normal,i);
    assert.ok(n.y>0&&Math.abs(n.length()-1)<1e-5);
    const key=x+','+y+','+z,previous=normals.get(key);
    if(previous){
      assert.ok(n.distanceTo(previous)<1e-6,'lighting seam at '+key);
      counts[Number(x>0)]++;
    }else normals.set(key,n);
    if(Math.abs(x)<11.6&&z>3.5&&z<10.5)assert.ok(n.y>.9999);
  }
  assert.ok(counts.every(n=>n>1000));
});

test('the uphill edges of both entrances clear the actual ridge between mesh vertices',()=>{
  const g=theatre.getObjectByName('theatre:orchestra').geometry;
  const v=i=>new Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i));
  const sides=new Set();
  for(let i=0;i<g.index.count;i+=3){
    const a=v(i),b=v(i+1),c=v(i+2);
    // Omit the vertical cut around the orchestra itself.
    const inside=[a,b,c].every(p=>p.y>=0&&Math.abs(p.x)>=11.3&&Math.abs(p.x)<=23.5&&p.z>=3&&p.z<=10.5);
    const east=[a,b,c].every(p=>p.x>=23.5&&p.x<=26&&p.z>=8&&p.z<=13.4);
    if(!inside&&!east)continue;
    sides.add(Math.sign(a.x));
    const ab=b.sub(a),ac=c.sub(a);
    assert.ok(new Vector3().crossVectors(ab,ac).normalize().y>.78);
    for(let j=0;j<=10;j++)for(let k=0;k+j<=10;k++){
      const q=a.clone().addScaledVector(ab,j/10).addScaledVector(ac,k/10);
      const p=at(q.x,q.z);
      assert.ok(p.y+q.y-ground(p.x,p.z)>.02);
    }
  }
  assert.equal(sides.size,2);
});

test('the three lower faces of the stage terrace block access through the masonry',()=>{
  for(const [x,z] of [[-16.83,19],[16.83,19],[0,26.3],[-11,26.3],[11,26.3]]){
    const p=at(x,z);
    assert.equal(hit(p,ground(p.x,p.z)-p.y),'monument:theatre-retaining');
    assert.equal(hit(p,.19),null);
  }
});

test('the walker includes the beaten-earth festival court on the sanctuary approach',()=>{
  const court=standable(new Mesh(new PlaneGeometry(2,2).rotateX(-Math.PI/2)));
  court.name='v6-sanctuary-dionysus-beaten-earth-court';
  court.position.set(99,heightAt(99,136)+.09,136);
  const {walkableHeightAt}=buildAthensCrowds(null,{livingProps:court},{people:false});
  assert.ok(Math.abs(walkableHeightAt(99,136)-court.position.y)<.001);
});

test('bake and renderer share all nine batches, with trestles buried below the drawn surface',()=>{
  const {mb}=buildDionysosAuditorium(heightAt);
  let buried=0;
  for(const [key,b] of Object.entries(mb)){
    const name=key==='earth'?'orchestra':key==='stone'?'stone-proedria':'ikria-'+key;
    const mesh=theatre.getObjectByName('theatre:'+name);
    const {position,normal}=mesh.geometry.attributes;
    assert.deepEqual(position.array,b.P.array,key);
    assert.ok(position.array.every(Number.isFinite),key);
    if(mesh.userData.walkable)assert.ok(mesh.userData.noMerge);
    for(let i=0;i<position.count;i++){
      const point=at(position.getX(i),position.getZ(i));
      const y=point.y+position.getY(i);
      const shoulder=key==='earth' && Math.abs(position.getX(i))>11.3 && position.getZ(i)>=1;
      if(mesh.userData.walkable && normal.getY(i)>.78 && !shoulder)
        assert.ok(y-ground(point.x,point.z)>.02,key);
      // Only the side vertices remain on the posts. Their end caps are
      // buried in the hill or inside the bearers.
      if(key==='frame' && Math.abs(normal.getY(i))<.01 && y<heightAt(point.x,point.z)-.48){
        assert.ok(y<ground(point.x,point.z)-.05);
        buried++;
      }
    }
  }
  assert.ok(buried>2000);
});

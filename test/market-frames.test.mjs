import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import * as T from 'three/webgpu';
import {linenRoof,rigStalls,guyPoints,potteryBench,skyphos,handledAmphora,potteryStock,cupPositions} from '../src/city/market-frames.js';
import {marketPitches,marketObstacles,stallBearings,marketAnimals,wayMarkers,agoraCounters,counterObstacles} from '../src/city/market-pitches.js';
import {ANCIENT_ROADS,distToPolylineWithTangent,roadWidthAt} from '../src/city/athens_master_plan.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {basketFill,harvest,marketLamp,onCounter} from '../src/city/market-wares.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const near=(a,b,tolerance=.0001)=>assert.ok(Math.abs(a-b)<tolerance,a+' should be near '+b);
const {stalls}=marketPitches();
const agora=stalls.filter(s=>s.x>-410&&s.x<-240);

test('the roof cloth rests on the actual beams and has loose hems below them',()=>{
  const {convert}=createGLFinishes();
  for(const [i,[w,d,rear,front]] of stallBearings.entries()){
    const g=linenRoof(i),p=g.getAttribute('position');
    const mat=new T.MeshStandardNodeMaterial({vertexColors:true,side:T.DoubleSide});
    mat.name='agora-woven-canopy-sss-tsl';
    const mesh=new T.InstancedMesh(g,mat,1);
    assert.ok(convert(mat,mesh).vertexColors);
    assert.ok(g.index.count/3<3300);
    for(const attribute of Object.values(g.attributes))assert.ok(attribute.array.every(Number.isFinite));
    const meshPoints=Array.from({length:p.count},(_,k)=>new T.Vector3().fromBufferAttribute(p,k));
    for(const sign of [-1,1])for(const [z,y] of [[d*.5,front],[-d*.5,rear]]){
      const joint=new T.Vector3(sign*w*.5,y-.02,z);
      assert.ok(meshPoints.some(q=>q.distanceTo(joint)<1e-5));
    }
    const hem=meshPoints.filter(q=>q.z>d/2+.06&&q.y<front-.15);
    assert.ok(hem.length>30&&Math.max(...hem.map(q=>q.z))-Math.min(...hem.map(q=>q.z))>.03);
    assert.ok(meshPoints.every(q=>q.y>1.93));
  }
});

test('market guys meet both the fitted posts and their own pegs on sloping ground',()=>{
  const ground=(x,z)=>55-.046*x+.07*z;
  const samples=agora.map(s=>({...s,y:ground(s.x,s.z)}));
  const rig=rigStalls(samples,ground,null);
  const lines=rig.getObjectByName('agora-canopy-guys'),stakes=rig.getObjectByName('agora-peg-timber');
  const matrix=new T.Matrix4();
  assert.equal(lines.count,4*samples.length);
  for(const [i,{top,foot}] of samples.flatMap(s=>guyPoints(s,ground)).entries()){
    lines.getMatrixAt(i,matrix);
    const low=new T.Vector3(0,-.5,0).applyMatrix4(matrix);
    assert.ok(new T.Vector3(0,.5,0).applyMatrix4(matrix).distanceTo(top)<.0001);
    near(low.y,ground(low.x,low.z)+.078);
    stakes.getMatrixAt(i,matrix);
    const peg=new T.Vector3().setFromMatrixPosition(matrix);
    near(peg.x,foot.x); near(peg.z,foot.z);
    assert.ok(low.y<peg.y+.16&&foot.y>peg.y-.16);
  }
});

function sourceBounds(asset,height,radius){
  const url=new URL('../external_assets/pbr/models/props/'+asset+'.glb',import.meta.url);
  // Scans are local only. Use their measured extents in an asset-free checkout.
  if(!existsSync(url))return {height,radius};
  const bytes=readFileSync(url);
  const model=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  const bounds=model.accessors[model.meshes[0].primitives[0].attributes.POSITION];
  return {height:bounds.max[1]-bounds.min[1],radius:Math.max(bounds.max[0],-bounds.min[0],bounds.max[2],-bounds.min[2])};
}

test('the pottery shelves and inspection table support every vessel with vertical clearance',()=>{
  const geo=potteryBench(),bench=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const above=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0));
  const below=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  const vase=sourceBounds('ceramic_vase_02',.762,.281),planter=sourceBounds('planter_pot_clay',.421,.253);
  const inventory={ceramicVase2:vase,ceramicVase3:vase,antiqueVases:vase,
    smallVases:planter,ceramicVase4:planter,jugs:sourceBounds('brass_vase_04',.420,.102),
    ceramicPot:sourceBounds('ceramic_pot',.485,.424),cup:{height:.076,radius:.072}};
  const items=[...potteryStock,...cupPositions.map(p=>['cup',...p,1])];
  for(const [name,x,y,z,sc] of items){
    if(!y)continue;
    const {height,radius}=inventory[name];
    for(const u of [-.018,.018]){
      below.ray.origin.set(x+u,y+.012,z+.009);
      const face=below.intersectObject(bench)[0];
      assert.ok(face,'missing support at '+[x,y,z]);
      near(face.point.y,y,.005);
    }
    above.ray.origin.set(x,y+.002,z);
    const hit=above.intersectObject(bench)[0];
    if(hit)assert.ok(hit.distance>height*sc*1.08+.008,'insufficient headroom for '+name);
    if(y===.61||y===1.23)assert.ok(Math.min(Math.abs(x),1.85-Math.abs(x))>radius*sc*1.08+.05);
  }
  for(const g of [skyphos(),handledAmphora()]){
    g.computeBoundingBox();
    near(g.boundingBox.min.y,0);
    assert.ok(g.index.count/3<1600);
  }
  const cup=skyphos();
  cup.computeBoundingBox();
  near(cup.boundingBox.max.y,.076);
  near(cup.boundingBox.max.x-cup.boundingBox.min.x,.14,.004);
});

test('keep the eastern pottery shop solid with an open aisle and keep markers and livestock off the Way',()=>{
  const pot=agora.find(s=>Math.hypot(s.x+332.18,s.z+401.24)<.1);
  assert.equal(pot.type,0);
  const world=new AthensCollisionWorld();
  world.populateStreetObstacles({marketStalls:marketObstacles(agora)});
  const at=(u,v)=>{
    const c=Math.cos(pot.rotY),s=Math.sin(pot.rotY);
    return world.resolveCapsule(pot.x+c*u+s*v,pot.z-s*u+c*v,0).hitTag;
  };
  for(const [u,v] of [[.25,.65],[-1.78,.15],[0,-1.24],[-2.3,1.65]])assert.equal(at(u,v),'prop:market-stall');
  assert.equal(at(0,-.39),null);
  const way=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
  for(const {x,z} of [...wayMarkers,...Object.values(marketAnimals)]){
    assert.ok(distToPolylineWithTangent(x,z,way.pts).dist>roadWidthAt(way,x,z)/2+.5);
  }
});


test('scaled district stands carry small wares above the board and leave the Way clear',()=>{
  const ground=(x,z)=>51+.025*x-.02*z;
  const way=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
  for(const stand of agoraCounters){
    const {x,z,ry,sc}=stand;
    const item=onCounter(stand,ground,.42,.31,-.45,.9);
    near(item.y,ground(x,z)+sc*.91);
    near(item.sc,sc*.9);
    near((item.x-x)*Math.cos(ry)-(item.z-z)*Math.sin(ry),.42*sc);
    near((item.x-x)*Math.sin(ry)+(item.z-z)*Math.cos(ry),.31*sc);
  }
  assert.equal(counterObstacles.length,agoraCounters.length*5);
  for(const {x,z,w,d} of counterObstacles){
    assert.ok(distToPolylineWithTangent(x,z,way.pts).dist>roadWidthAt(way,x,z)/2+Math.hypot(w,d)/2);
  }
  const lamp=marketLamp();
  lamp.computeBoundingBox();
  near(lamp.boundingBox.min.y,0);
  const size=lamp.boundingBox.getSize(new T.Vector3());
  near(size.x,.09,.002); near(size.y,.023); near(size.z,.11,.002);
});

test('market produce stays inside the wicker lip, with separate deterministic silhouettes',()=>{
  for(const food of Object.keys(harvest)){
    const g=basketFill(food),p=g.attributes.position;
    assert.deepEqual(basketFill(food).attributes.position.array,p.array);
    assert.ok(g.index.count/3<10500);
    let top=0;
    for(let i=0;i<p.count;i++){
      assert.ok(Math.hypot(p.getX(i),p.getZ(i))<.263);
      assert.ok(p.getY(i)>.41);
      top=Math.max(top,p.getY(i));
    }
    assert.ok(top>.57&&top<.72);
    assert.ok(g.getAttribute('color').array.every(Number.isFinite));
  }
});
